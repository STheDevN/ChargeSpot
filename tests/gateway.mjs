import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { once } from "node:events";
import assert from "node:assert/strict";
import WebSocket from "ws";
const events = [];
const api = createServer(async (req, res) => {
  let raw = "";
  for await (const c of req) raw += c;
  if (raw) events.push(JSON.parse(raw));
  res.setHeader("Content-Type", "application/json");
  res.end(req.url.includes("memberships") ? "[]" : '{"id":41}');
});
api.listen(0, "127.0.0.1");
await once(api, "listening");
const child = spawn(process.execPath, ["server/index.mjs"], {
  env: {
    PORT: "18786",
    SUPABASE_URL: "http://127.0.0.1:" + api.address().port,
    SERVICE_ROLE_KEY: "localfake",
    DEVICES: JSON.stringify({
      local: { password: "test", ports: { 1: "plug" }, rate: 1200 },
    }),
    TAGS: '{"test":"user"}',
  },
  stdio: "inherit",
});
try {
  let res;
  for (let i = 0; i < 50 && !res; i++) {
    await new Promise((r) => setTimeout(r, 100));
    res = await fetch("http://127.0.0.1:18786/api/command", {
      method: "POST",
    }).catch(() => null);
  }
  assert.equal(res?.status, 401);
  const ws = new WebSocket(
    "ws://local:test@127.0.0.1:18786/ocpp/local",
    "ocpp1.6",
  );
  await once(ws, "open");
  async function call(op, body) {
    ws.send(JSON.stringify([2, op, op, body]));
    const [raw] = await once(ws, "message", {
      signal: AbortSignal.timeout(3000),
    });
    const [kind, key, result] = JSON.parse(raw);
    assert.equal(kind, 3);
    assert.equal(key, op);
    return result;
  }
  assert.equal((await call("BootNotification", {})).status, "Accepted");
  await call("Heartbeat", {});
  await call("StatusNotification", { connectorId: 1, status: "Available" });
  assert.equal(events.at(-1).status, "available");
  assert.equal(
    (await call("Authorize", { idTag: "unregistered" })).idTagInfo.status,
    "Invalid",
  );
  assert.equal(
    (
      await call("StartTransaction", {
        idTag: "test",
        meterStart: 10,
        connectorId: 1,
      })
    ).transactionId,
    41,
  );
  assert.equal(events.at(-1).rate, 1200);
  await call("StopTransaction", { transactionId: 41, meterStop: 200 });
  assert.equal(events.at(-1).meter_stop, 200);
  ws.close();
  console.log("Simulated OCPP session passed");
} finally {
  child.kill();
  api.closeAllConnections();
  api.close();
}
