import type { ChargingStation, Connector } from "@/types/station";
export function mapStation(
  s: ChargingStation & { station_reviews?: { rating: number }[] },
): ChargingStation {
  const reviews = s.station_reviews ?? [];
  const fresh = (date: string) =>
    Date.now() - Date.parse(date) < 15 * 60 * 1000;
  return {
    ...s,
    evses: s.evses.map((e) => ({
      ...e,
      status: fresh(e.last_seen_at) ? e.status : "unknown",
      connectors: e.connectors.map((c) => ({
        ...c,
        status: fresh(c.last_status_at) ? c.status : "unknown",
      })),
    })),
    rating: reviews.length
      ? Number(
          (
            reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          ).toFixed(1),
        )
      : undefined,
    reviewCount: reviews.length,
    openHours: s.opening_hours || "Hours unknown",
    image:
      "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=600&fit=crop",
  };
}
export function km([lat, lng]: number[], s: { lat: number; lng: number }) {
  const r = Math.PI / 180;
  return (
    12742 *
    Math.asin(
      Math.min(
        1,
        Math.sqrt(
          Math.sin(((s.lat - lat) * r) / 2) ** 2 +
            Math.cos(lat * r) *
              Math.cos(s.lat * r) *
              Math.sin(((s.lng - lng) * r) / 2) ** 2,
        ),
      ),
    )
  );
}
export function matches(c: Connector, t: string) {
  const normalize = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (t === "CCS2" || t === "CCS1")
    return normalize(c.connector_type)
      .replace("ccstype", "ccs")
      .includes(normalize(t));
  if (t === "Type 2" && normalize(c.connector_type).includes("ccs"))
    return false;
  if (t === "DC Fast") return c.current_type === "DC";
  if (t.startsWith("Level"))
    return (
      c.current_type === "AC" &&
      c.power_kw > 0 &&
      (t === "Level 1" ? c.power_kw <= 2.4 : c.power_kw > 2.4)
    );
  return normalize(c.connector_type).includes(normalize(t));
}
export function escapeText(t: string) {
  const el = document.createElement("span");
  el.textContent = t;
  return el.innerHTML;
}

// Conservative straight-line shortlist. Routing providers still need to verify road distance.
export function recommend(
  origin: number[],
  destination: ChargingStation,
  sites: ChargingStation[],
  range: number,
) {
  const direct = km(origin, destination);
  return sites
    .filter(
      (s) =>
        s.id !== destination.id &&
        s.access_type === "public" &&
        s.evses.some((e) => e.connectors.some((c) => c.status === "available")),
    )
    .map((s) => {
      const leg = km(origin, s),
        remaining = km([s.lat, s.lng], destination);
      return {
        s,
        leg,
        remaining,
        score: leg + remaining - direct - (s.rating ?? 0) * 0.25,
      };
    })
    .filter((r) => r.leg <= range * 0.8 && r.remaining <= range * 0.8)
    .sort((a, b) => a.score - b.score)[0];
}

export function displayAddress(site: ChargingStation) {
  const street = site.address === "Unknown Address" ? "" : site.address;
  const town = site.city === "Unknown City" ? "" : site.city;
  const coord = site.lat.toFixed(5) + ", " + site.lng.toFixed(5);
  return [street || coord, town, site.country].filter(Boolean).join(" · ");
}
