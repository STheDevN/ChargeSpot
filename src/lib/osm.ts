import { mapOCMToStation } from "./openchargemap";
import type { Bounds } from "./catalog";
import type { ChargingStation } from "@/types/station";
export type Feature = {
  id: number;
  type: string;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags: Record<string, string>;
};
export function fromOSM(f: Feature): ChargingStation {
  const t = f.tags,
    point = f.center ?? f;
  const Connections = Object.entries(t)
    .filter(([k, v]) => /^socket:[^:]+$/.test(k) && v !== "no" && v !== "0")
    .map(([k, v]) => {
      const key = k.split(":")[1],
        raw = t[k + ":output"] || "";
      const title =
        (
          {
            type2_combo: "CCS2",
            type1_combo: "CCS1",
            type2: "Type 2",
            chademo: "CHAdeMO",
            nacs: "NACS",
            tesla_supercharger: "NACS",
            gb_t: "GB/T",
            gb_t_dc: "GB/T DC",
          } as Record<string, string>
        )[key] || key.replace(/_/g, " ");
      const powerKw = /^[\d.]+\s*kw$/i.test(raw) ? parseFloat(raw) : undefined;
      const isDc =
        /^(CCS|CHAdeMO)/i.test(title) ||
        /supercharger|dc/i.test(key) ||
        (/^(NACS|GB\/T)$/i.test(title) && (powerKw ?? 0) >= 30);
      return {
        ConnectionType: { Title: title },
        Quantity: Number(v) || undefined,
        PowerKW: powerKw,
        CurrentType: { Title: isDc ? "DC" : "" },
      };
    });
  const base = mapOCMToStation({
    ID: f.id,
    AddressInfo: {
      Latitude: point.lat,
      Longitude: point.lon,
      Title:
        t.name ||
        t.operator ||
        t.brand ||
        t["addr:street"] ||
        "Charging station",
      Town: t["addr:city"],
      AddressLine1: [t["addr:housenumber"], t["addr:street"]]
        .filter(Boolean)
        .join(" "),
      Postcode: t["addr:postcode"],
    },
    Connections,
  });
  return {
    ...base,
    country: t["addr:country"] || "",
    id: "osm-" + f.type + "-" + f.id,
    source_type: "openstreetmap",
    sourceUrl: "https://www.openstreetmap.org/" + f.type + "/" + f.id,
    provider: "OpenStreetMap contributors",
    network: t.operator || t.brand,
    accessLabel:
      (
        {
          yes: "Public",
          customers: "Customers only",
          private: "Private",
          no: "No public access",
          permissive: "Permissive access",
          destination: "Destination access",
        } as Record<string, string>
      )[t.access] ||
      t.access ||
      "Access unknown",
    access_type: t.access === "yes" ? "public" : "restricted",
    openHours: t.opening_hours || "Hours unknown",
  };
}
export async function osm(bounds: Bounds, id?: string, signal?: AbortSignal) {
  const parts = id?.match(/^osm-(node|way|relation)-(\d+)$/);
  if (id && !parts) throw Error("Unknown listing");
  if (!id && (bounds[2] - bounds[0] > 0.4 || bounds[3] - bounds[1] > 0.6))
    throw Error("Zoom in before checking OpenStreetMap");
  const query = parts
    ? parts[1] + "(" + parts[2] + ")"
    : 'nwr["amenity"="charging_station"](' + bounds.join(",") + ")";
  const url =
    import.meta.env.VITE_OVERPASS_URL ||
    "https://overpass-api.de/api/interpreter";
  const res = await fetch(
    url +
      "?" +
      new URLSearchParams({
        data: "[out:json][timeout:15];" + query + ";out center;",
      }),
    { signal: signal ?? AbortSignal.timeout(20000) },
  );
  if (!res.ok) throw Error("OpenStreetMap search unavailable");
  const data = await res.json();
  if (data.remark) throw Error(data.remark);
  return (data.elements as Feature[])
    .filter(
      (f) =>
        f.tags?.amenity === "charging_station" &&
        Number.isFinite((f.center ?? f).lat) &&
        Number.isFinite((f.center ?? f).lon),
    )
    .map(fromOSM);
}
