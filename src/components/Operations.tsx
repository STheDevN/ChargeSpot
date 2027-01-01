import { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { supabase as db } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { ChargingStation } from "@/types/station";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { Link } from "react-router-dom";

function useAction() {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: async (fn: () => Promise<unknown>) => {
      await fn();
    },
    onSuccess: () => {
      cache.invalidateQueries();
      toast({ title: "Saved" });
    },
    onError: (e) =>
      toast({
        title: "Could not save",
        description: e.message,
        variant: "destructive",
      }),
  });
}
export function DocumentLink({ path }: { path: string }) {
  const [url, set] = useState("");
  if (url)
    return (
      <a className="underline" href={url} target="_blank" rel="noreferrer">
        Open private document
      </a>
    );
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={async () => {
        const { data, error } = await db.storage
          .from("application_documents")
          .createSignedUrl(path, 120);
        if (error)
          return toast({ title: error.message, variant: "destructive" });
        set(data.signedUrl);
        setTimeout(() => set(""), 110000);
      }}
    >
      Request document
    </Button>
  );
}
export function StationEditor({
  station: s,
}: {
  station?: Tables<"stations">;
}) {
  const [open, set] = useState(false);
  const action = useAction();
  const { data: units, error } = useQuery({
    enabled: open && !!s,
    queryKey: ["units", s?.id],
    queryFn: async () =>
      (
        await db
          .from("evses")
          .select("*,connectors(*)")
          .eq("station_id", s.id)
          .throwOnError()
      ).data,
  });
  return (
    <Dialog open={open} onOpenChange={set}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          {s ? "Edit & manage chargers" : "Add station"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] overflow-auto">
        <DialogTitle>{s?.name || "New station"}</DialogTitle>
        <form
          className="grid grid-cols-2 gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            const str = (k: string) => String(d.get(k)).trim();
            const values = {
              name: str("name"),
              address: str("address"),
              city: str("city"),
              state: str("state"),
              district: str("district"),
              taluka: str("taluka"),
              opening_hours: str("opening_hours"),
              lat: Number(str("lat")),
              lng: Number(str("lng")),
              organization_id: str("organization_id") || null,
            };
            if (!values.name || !values.address || !values.city)
              return toast({ title: "Enter a name, address and city" });
            action.mutate(async () => {
              await (
                s
                  ? db.from("stations").update(values).eq("id", s.id)
                  : db.from("stations").insert(values)
              )
                .select()
                .single()
                .throwOnError();
              set(false);
            });
          }}
        >
          {(
            [
              "name",
              "address",
              "city",
              "state",
              "district",
              "taluka",
              "lat",
              "lng",
              "opening_hours",
              "organization_id",
            ] as const
          ).map((k) => (
            <label key={k} className="capitalize">
              {k.replace("_", " ")}
              <Input
                name={k}
                defaultValue={s?.[k] ?? ""}
                required={["name", "address", "city", "lat", "lng"].includes(k)}
                type={["lat", "lng"].includes(k) ? "number" : "text"}
                step="any"
              />
            </label>
          ))}
          <Button disabled={action.isPending}>Save station</Button>
        </form>
        {error && <p>{error.message}</p>}
        {s && (
          <>
            <h3>Charging units</h3>
            <Button
              onClick={() =>
                action.mutate(async () => {
                  await db
                    .from("evses")
                    .insert({
                      station_id: s.id,
                      display_name: "Unit " + (units.length + 1),
                    })
                    .throwOnError();
                })
              }
              disabled={!units || action.isPending}
            >
              Add unit
            </Button>
            {units?.map((u) => (
              <section key={u.id} className="space-y-3 border-t py-3">
                <strong>{u.display_name || u.id}</strong>
                {u.connectors.map((c) => (
                  <div className="flex gap-2 items-center" key={c.id}>
                    {c.connector_type} {c.power_kw} kW
                    <select
                      className="bg-background"
                      value={c.status}
                      onChange={(e) => {
                        const status = e.target.value as typeof c.status;
                        action.mutate(async () => {
                          await db
                            .from("connectors")
                            .update({
                              status,
                              last_status_at: new Date().toISOString(),
                            })
                            .eq("id", c.id)
                            .select()
                            .single()
                            .throwOnError();
                        });
                      }}
                    >
                      {Array.from(
                        new Set([
                          c.status,
                          "available",
                          "occupied",
                          "charging",
                          "unavailable",
                          "faulted",
                          "unknown",
                        ]),
                      ).map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (confirm("Remove connector?"))
                          action.mutate(async () => {
                            await db
                              .from("connectors")
                              .delete()
                              .eq("id", c.id)
                              .select()
                              .single()
                              .throwOnError();
                          });
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const d = new FormData(e.currentTarget);
                    action.mutate(async () => {
                      await db
                        .from("connectors")
                        .insert({
                          evse_id: u.id,
                          connector_type: String(d.get("plug")),
                          power_kw: Number(d.get("power")),
                          current_type: d.get("current") === "AC" ? "AC" : "DC",
                          connector_no:
                            Math.max(
                              0,
                              ...u.connectors.map((c) => c.connector_no || 0),
                            ) + 1,
                        })
                        .throwOnError();
                    });
                  }}
                >
                  <Input required name="plug" placeholder="Plug type" />
                  <Input
                    required
                    type="number"
                    min=".1"
                    step=".1"
                    name="power"
                    placeholder="kW"
                  />
                  <select className="bg-background" name="current">
                    <option>AC</option>
                    <option>DC</option>
                  </select>
                  <Button disabled={action.isPending}>Add plug</Button>
                </form>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (confirm("Remove unit and all its connectors?"))
                      action.mutate(async () => {
                        await db
                          .from("evses")
                          .delete()
                          .eq("id", u.id)
                          .select()
                          .single()
                          .throwOnError();
                      });
                  }}
                >
                  Remove unit
                </Button>
              </section>
            ))}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
export function StationActions({
  station: s,
  uid,
}: {
  station: ChargingStation;
  uid: string;
}) {
  const action = useAction();
  const fav = useQuery({
    queryKey: ["saved", uid, s.id],
    queryFn: async () =>
      (
        await db
          .from("favorites")
          .select()
          .eq("user_id", uid)
          .eq("station_id", s.id)
          .maybeSingle()
          .throwOnError()
      ).data,
  });
  const ports = s.evses
    .flatMap((e) => e.connectors)
    .filter((c) => !["faulted", "unavailable"].includes(c.status));
  return (
    <section className="space-y-3">
      <Button
        variant="outline"
        disabled={fav.isLoading || action.isPending}
        onClick={() =>
          action.mutate(async () => {
            if (fav.data)
              await db
                .from("favorites")
                .delete()
                .eq("user_id", uid)
                .eq("station_id", s.id)
                .throwOnError();
            else
              await db
                .from("favorites")
                .insert({ station_id: s.id, user_id: uid, label: s.name })
                .throwOnError();
          })
        }
      >
        {fav.data ? "Remove from saved" : "Save station"}
      </Button>
      {!s.sourceUrl && ports.length > 0 && (
        <details>
          <summary className="cursor-pointer">Reserve a connector</summary>
          <p className="text-sm">
            Local time · App calendar only. Confirm physical access with the
            operator.
          </p>
          <form
            className="flex flex-wrap gap-2 py-3"
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              action.mutate(async () => {
                await db
                  .rpc("reserve", {
                    port: String(d.get("port")),
                    minutes: Number(d.get("minutes")),
                    at_time: new Date(String(d.get("start"))).toISOString(),
                  })
                  .throwOnError();
              });
            }}
          >
            <select
              name="port"
              aria-label="Connector"
              className="bg-background"
            >
              {ports.map((p, i) => (
                <option key={p.id} value={p.id}>
                  {i + 1} · {p.connector_type} {p.power_kw} kW
                </option>
              ))}
            </select>
            <input
              className="bg-background"
              type="datetime-local"
              required
              name="start"
              aria-label="Start time"
            />
            <select
              name="minutes"
              className="bg-background"
              aria-label="Duration"
            >
              {[15, 30, 45, 60, 90, 120].map((m) => (
                <option key={m} value={m}>
                  {m} min
                </option>
              ))}
            </select>
            <Button disabled={action.isPending}>Reserve</Button>
          </form>
        </details>
      )}
    </section>
  );
}
export function Trips({ uid }: { uid: string }) {
  const action = useAction();
  const { data, error } = useQuery({
    queryKey: ["trips", uid],
    queryFn: async () =>
      Promise.all([
        db
          .from("notifications")
          .select()
          .eq("user_id", uid)
          .order("created_at", { ascending: false })
          .throwOnError(),
        db.from("favorites").select().eq("user_id", uid).throwOnError(),
        db
          .from("reservations")
          .select()
          .eq("user_id", uid)
          .order("starts", { ascending: false })
          .throwOnError(),
        db
          .from("stations")
          .select("id,name,evses(connectors(id,connector_type))")
          .throwOnError(),
      ]),
  });
  if (!data) return <p>{error?.message || "Loading trips…"}</p>;
  return (
    <div className="space-y-4">
      <h2 className="font-bold">Updates</h2>
      {data[0].data.map((n) => (
        <p key={n.id}>{n.message}</p>
      ))}
      <h2 className="font-bold">Saved stations</h2>
      {data[1].data.map((f) => (
        <Link
          key={f.station_id}
          className="block underline"
          to={"/stations/" + f.station_id}
        >
          {f.label}
        </Link>
      ))}
      <h2 className="font-bold">Reservations</h2>
      {data[2].data.map((r) => (
        <div key={r.id} className="flex flex-wrap gap-3 items-center">
          {data[3].data.find((s) =>
            s.evses.some((e) =>
              e.connectors.some((c) => c.id === r.connector_id),
            ),
          )?.name || "Station"}{" "}
          · {new Date(r.starts).toLocaleString()} –{" "}
          {new Date(r.ends).toLocaleTimeString()}{" "}
          {r.cancelled
            ? "Cancelled"
            : Date.parse(r.starts) > Date.now() && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={action.isPending}
                  onClick={() =>
                    action.mutate(async () => {
                      await db
                        .rpc("cancel_slot", { slot: r.id })
                        .throwOnError();
                    })
                  }
                >
                  Cancel
                </Button>
              )}
        </div>
      ))}
    </div>
  );
}

export function Billing({ uid }: { uid: string }) {
  const billing = import.meta.env.VITE_BILLING === "true";
  const { data, error } = useQuery({
    queryKey: ["billing", uid],
    queryFn: async () =>
      Promise.all([
        db
          .from("sessions_ev")
          .select()
          .eq("user_id", uid)
          .order("started", { ascending: false })
          .throwOnError(),
        db.rpc("performance").throwOnError(),
        db
          .from("memberships")
          .select()
          .eq("user_id", uid)
          .maybeSingle()
          .throwOnError(),
      ]),
  });
  const pay = useMutation({
    mutationFn: async (input: { id?: number; plan?: boolean }) => {
      const token = (await db.auth.getSession()).data.session?.access_token;
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
      });
      if (!res.ok) throw Error("Checkout unavailable");
      const { url } = await res.json();
      if (new URL(url).origin !== "https://checkout.stripe.com")
        throw Error("Unexpected payment destination");
      location.assign(url);
    },
  });
  if (!data) return <p>{error?.message || "Loading history…"}</p>;
  return (
    <section className="space-y-3">
      <h2 className="font-bold">Charging history</h2>
      {billing &&
        (data[2].data?.active ? (
          <p>Member discount active</p>
        ) : (
          <Button
            disabled={pay.isPending}
            onClick={() => pay.mutate({ plan: true })}
          >
            View subscription · Save 10% on charging
          </Button>
        ))}
      {pay.error?.message}
      {data[0].data.map((s) => (
        <article key={s.id} className="border rounded p-3">
          {new Date(s.started).toLocaleString()} ·{" "}
          {s.ended
            ? (s.meter_stop - s.meter_start) / 1000 +
              " kWh · ₹" +
              (s.amount / 100).toFixed(2)
            : "Charging"}{" "}
          {s.refunded
            ? "Refunded"
            : s.paid
              ? "Paid"
              : billing &&
                s.amount > 0 && (
                  <Button
                    disabled={pay.isPending}
                    onClick={() => pay.mutate({ id: s.id })}
                  >
                    Pay
                  </Button>
                )}{" "}
          {s.invoice && (
            <a className="underline" href={s.invoice}>
              Invoice
            </a>
          )}
        </article>
      ))}
      {!!data[1].data.length && (
        <h2 className="font-bold">Partner operations</h2>
      )}
      {data[1].data.map((p, i) => (
        <article key={i}>
          <strong>{p.site}</strong> · {p.visits} sessions · {p.kwh ?? 0} kWh · ₹
          {p.revenue ?? 0} collected · ₹{p.commission ?? 0} commission ·{" "}
          {p.faults} fault reports this week{" "}
          {p.faults >= 3 && "· Inspect equipment"}
        </article>
      ))}
    </section>
  );
}

export function EditApplication({
  app,
}: {
  app: Tables<"host_applications"> | Tables<"enterprise_onboarding_requests">;
}) {
  const action = useAction();
  if (!["draft", "submitted"].includes(app.status)) return null;
  return (
    <details>
      <summary className="cursor-pointer">Edit contact details</summary>
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const changes = {
            contact_name: String(data.get("contact_name")),
            contact_email: String(data.get("contact_email")),
            contact_phone: String(data.get("contact_phone")),
            status: "submitted" as const,
          };
          action.mutate(async () => {
            if ("site_name" in app)
              await db
                .from("host_applications")
                .update(changes)
                .eq("id", app.id)
                .select()
                .single()
                .throwOnError();
            else
              await db
                .from("enterprise_onboarding_requests")
                .update(changes)
                .eq("id", app.id)
                .select()
                .single()
                .throwOnError();
          });
        }}
      >
        {(["contact_name", "contact_phone", "contact_email"] as const).map(
          (k) => (
            <label key={k}>
              {k.replace("_", " ")}
              <Input
                required
                name={k}
                type={k === "contact_email" ? "email" : "text"}
                defaultValue={app[k] || ""}
              />
            </label>
          ),
        )}
        <Button disabled={action.isPending}>Update and submit</Button>
      </form>
    </details>
  );
}

export function SlotEstimate({ port }: { port: string }) {
  const { data } = useQuery({
    queryKey: ["busy", port],
    refetchInterval: 60000,
    queryFn: async () =>
      Promise.all([
        db.rpc("busy_until", { port }).throwOnError(),
        db.rpc("wait_minutes", { port }).throwOnError(),
      ]),
  });
  if (!data) return null;
  const [booking, estimate] = data;
  return (
    <>
      {booking.data && (
        <p className="text-xs">
          Current booking ends {new Date(booking.data).toLocaleTimeString()}
        </p>
      )}
      {estimate.data && (
        <p className="text-xs">
          Estimated remaining charge time ~{estimate.data} min based on past
          sessions
        </p>
      )}
    </>
  );
}
