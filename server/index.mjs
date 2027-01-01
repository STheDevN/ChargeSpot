import { createClient } from "@supabase/supabase-js";
import { createServer } from "node:http";
import Stripe from "stripe";
import { WebSocketServer } from "ws";
import { randomUUID } from "node:crypto";
import { statuses, rate, portFor } from "./protocol.mjs";
const env = process.env,
  db = createClient(env.SUPABASE_URL, env.SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  }),
  stripe = env.STRIPE_KEY ? new Stripe(env.STRIPE_KEY) : null;
const devices = JSON.parse(env.DEVICES || "{}"),
  tags = JSON.parse(env.TAGS || "{}"),
  clients = new Map();
const now = () => new Date().toISOString();
const value = async (q) => (await q.throwOnError()).data;
async function webhook(body, sig) {
  const event = stripe.webhooks.constructEvent(body, sig, env.WEBHOOK_SECRET);
  const o = event.data.object;
  if (
    event.type === "checkout.session.completed" &&
    o.payment_status === "paid" &&
    o.mode === "payment" &&
    o.metadata.ev
  ) {
    const invoice = o.invoice
      ? await stripe.invoices.retrieve(o.invoice)
      : null;
    await value(
      db
        .from("sessions_ev")
        .update({
          paid: true,
          payment: o.payment_intent,
          invoice: invoice?.hosted_invoice_url,
        })
        .eq("id", Number(o.metadata.ev))
        .eq("user_id", o.client_reference_id)
        .eq("amount", o.amount_total)
        .select()
        .single(),
    );
  }
  if (event.type === "charge.refunded" && o.refunded)
    await value(
      db
        .from("sessions_ev")
        .update({ refunded: true })
        .eq("payment", o.payment_intent)
        .select()
        .single(),
    );
  if (event.type.startsWith("customer.subscription.") && o.metadata.driver) {
    const latest = await stripe.subscriptions.retrieve(o.id);
    await value(
      db
        .from("memberships")
        .upsert({
          subscription: o.id,
          user_id: o.metadata.driver,
          active: ["active", "trialing"].includes(latest.status),
        }),
    );
  }
}
const server = createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json");
  const send = (code, data) => {
    res.writeHead(code);
    res.end(JSON.stringify(data));
  };
  try {
    if (req.method !== "POST") return send(405, {});
    const chunks = [];
    let size = 0;
    for await (const b of req) {
      size += b.length;
      if (size > 524288) return send(413, {});
      chunks.push(b);
    }
    const body = Buffer.concat(chunks);
    if (req.url === "/api/stripe") {
      await webhook(body, req.headers["stripe-signature"]);
      return send(200, { received: true });
    }
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return send(401, {});
    const {
      data: { user },
    } = await db.auth.getUser(token);
    if (!user) return send(401, {});
    const input = JSON.parse(body),
      uid = user.id;
    if (req.url === "/api/command" || req.url === "/api/refund") {
      if (!(await value(db.rpc("is_admin", { _user_id: uid }))))
        return send(403, {});
      if (req.url === "/api/refund") {
        const s = await value(
          db
            .from("sessions_ev")
            .select()
            .eq("id", input.id)
            .eq("paid", true)
            .eq("refunded", false)
            .single(),
        );
        await stripe.refunds.create(
          { payment_intent: s.payment },
          { idempotencyKey: "refund-" + s.payment },
        );
        return send(200, { requested: true });
      }
      const ws = clients.get(input.device);
      if (!ws || ws.readyState !== 1) return send(409, { error: "Offline" });
      const plug = portFor(devices[input.device], input.port);
      const id = randomUUID();
      if (input.action === "start" && Object.hasOwn(tags, input.tag)) {
        ws.send(
          JSON.stringify([
            2,
            id,
            "RemoteStartTransaction",
            { connectorId: input.port, idTag: input.tag },
          ]),
        );
      } else if (input.action === "stop") {
        const live = await value(
          db
            .from("sessions_ev")
            .select("id")
            .eq("connector_id", plug)
            .is("ended", null)
            .single(),
        );
        ws.send(
          JSON.stringify([
            2,
            id,
            "RemoteStopTransaction",
            { transactionId: live.id },
          ]),
        );
      } else return send(400, {});
      return send(202, { queued: id });
    }
    if (req.url !== "/api/checkout" || !stripe) return send(404, {});
    const base = {
      client_reference_id: uid,
      success_url: env.APP_URL + "/dashboard",
      cancel_url: env.APP_URL + "/dashboard",
    };
    let checkout;
    if (input.plan) {
      const m = await value(
        db.from("memberships").select().eq("user_id", uid).maybeSingle(),
      );
      if (m?.active) return send(409, {});
      checkout = await stripe.checkout.sessions.create(
        {
          ...base,
          mode: "subscription",
          subscription_data: { metadata: { driver: uid } },
          line_items: [{ price: env.PLAN_PRICE, quantity: 1 }],
        },
        {
          idempotencyKey:
            "plan-" + uid + "-" + Math.floor(Date.now() / 86400000),
        },
      );
    } else {
      const row = await value(
        db
          .from("sessions_ev")
          .select()
          .eq("id", input.id)
          .eq("user_id", uid)
          .eq("paid", false)
          .gt("amount", 0)
          .single(),
      );
      checkout = await stripe.checkout.sessions.create(
        {
          ...base,
          mode: "payment",
          invoice_creation: { enabled: true },
          metadata: { ev: String(row.id) },
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: "inr",
                unit_amount: row.amount,
                product_data: { name: "Charging session " + row.id },
              },
            },
          ],
        },
        { idempotencyKey: "ev-" + row.id },
      );
    }
    send(200, { url: checkout.url });
  } catch (e) {
    console.error(e.message);
    send(400, { error: "Request failed" });
  }
});
const sockets = new WebSocketServer({
  noServer: true,
  maxPayload: 65536,
  handleProtocols: (p) => p.has("ocpp1.6") && "ocpp1.6",
});
server.on("upgrade", (req, socket, head) => {
  const id = req.url.match(/^\/ocpp\/([a-zA-Z0-9_-]+)$/)?.[1];
  if (
    !id ||
    !Object.hasOwn(devices, id) ||
    !devices[id].password ||
    req.headers.authorization !==
      "Basic " +
        Buffer.from(id + ":" + devices[id].password).toString("base64") ||
    !req.headers["sec-websocket-protocol"]?.split(/,\s*/).includes("ocpp1.6")
  )
    return socket.destroy();
  sockets.handleUpgrade(req, socket, head, (ws) => {
    clients.get(id)?.close();
    clients.set(id, ws);
    ws.on("error", () => ws.close());
    ws.on("close", () => {
      if (clients.get(id) === ws) clients.delete(id);
    });
    let chain = Promise.resolve();
    ws.on("message", (raw) => {
      chain = chain
        .then(async () => {
          const [kind, key, op, p] = JSON.parse(raw);
          if (kind !== 2) return;
          try {
            const result = await handle(id, op, p);
            ws.send(JSON.stringify([3, key, result]));
          } catch (e) {
            console.error(op, e.message);
            ws.send(
              JSON.stringify([4, key, "InternalError", "Command failed", {}]),
            );
          }
        })
        .catch(() => ws.close(1007));
    });
  });
});
async function handle(id, op, p) {
  const device = devices[id],
    uid = Object.hasOwn(tags, p.idTag) ? tags[p.idTag] : null;
  if (["BootNotification", "Heartbeat"].includes(op)) {
    await value(
      db
        .from("charger_devices")
        .update({ last_heartbeat_at: now(), connectivity_status: "online" })
        .eq("charge_point_id", id)
        .select()
        .single(),
    );
    return {
      currentTime: now(),
      ...(op === "BootNotification"
        ? { status: "Accepted", interval: 60 }
        : {}),
    };
  }
  if (op === "StatusNotification") {
    const ports =
      p.connectorId === 0
        ? Object.values(device.ports)
        : [portFor(device, p.connectorId)];
    await value(
      db
        .from("connectors")
        .update({
          status: statuses[p.status] || "unknown",
          last_status_at: now(),
        })
        .in("id", ports),
    );
    return {};
  }
  if (op === "Authorize")
    return { idTagInfo: { status: uid ? "Accepted" : "Invalid" } };
  if (op === "StartTransaction") {
    if (!uid) return { transactionId: 0, idTagInfo: { status: "Invalid" } };
    const connector_id = portFor(device, p.connectorId);
    const m = await value(
      db.from("memberships").select().eq("user_id", uid).maybeSingle(),
    );
    const session = await value(
      db
        .from("sessions_ev")
        .insert({
          user_id: uid,
          connector_id,
          meter_start: p.meterStart,
          rate: rate(device, m?.active, new Date().getUTCHours()),
          fee_percent: device.commission ?? 0,
        })
        .select()
        .single(),
    );
    return { transactionId: session.id, idTagInfo: { status: "Accepted" } };
  }
  if (op === "StopTransaction") {
    await value(
      db
        .from("sessions_ev")
        .update({ meter_stop: p.meterStop, ended: now() })
        .eq("id", p.transactionId)
        .is("ended", null)
        .in("connector_id", Object.values(device.ports))
        .select()
        .single(),
    );
    return {};
  }
  throw Error("Unsupported operation");
}
async function refresh() {
  await value(
    db
      .from("charger_devices")
      .update({ connectivity_status: "offline" })
      .lt("last_heartbeat_at", new Date(Date.now() - 180000).toISOString()),
  );
  if (!env.OCPI_LOCATIONS) return;
  const map = JSON.parse(env.OCPI_MAP || "{}");
  const response = await fetch(env.OCPI_LOCATIONS, {
    headers: { Authorization: "Token " + env.OCPI_TOKEN },
    signal: AbortSignal.timeout(15000),
    redirect: "error",
  });
  const result = await response.json();
  if (!response.ok || result.status_code !== 1000)
    throw Error("OCPI sync failed");
  for (const site of result.data)
    for (const unit of site.evses ?? []) {
      const ids = map[site.id + "/" + unit.uid];
      if (ids?.length)
        await value(
          db
            .from("connectors")
            .update({
              status: statuses[unit.status] || "unknown",
              last_status_at: now(),
            })
            .in("id", ids),
        );
    }
}
setInterval(() => refresh().catch((e) => console.error(e.message)), 60000);
server.listen(Number(env.PORT || 8787), "127.0.0.1");

// A configured relay receives application decisions and handles consent and channel preferences.
async function deliver() {
  const batch = await value(
    db
      .from("notifications")
      .select()
      .is("delivered_at", null)
      .order("created_at")
      .limit(25),
  );
  for (const item of batch) {
    const res = await fetch(env.NOTIFY_URL, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + env.NOTIFY_TOKEN,
        "Idempotency-Key": item.id,
      },
      body: JSON.stringify(item),
    });
    if (res.ok)
      await value(
        db
          .from("notifications")
          .update({ delivered_at: now() })
          .eq("id", item.id),
      );
  }
}
if (env.NOTIFY_URL && env.NOTIFY_TOKEN) {
  const poll = async () => {
    try {
      await deliver();
    } catch (e) {
      console.error(e.message);
    } finally {
      setTimeout(poll, 60000);
    }
  };
  poll();
}
