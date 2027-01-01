import { it, expect, vi } from "vitest";
import { mapOCMToStation, fetchExternalStations } from "@/lib/openchargemap";
import { mapStation, km, recommend, matches } from "@/lib/stations";
const point = {
  ID: 17,
  UsageTypeID: 1,
  AddressInfo: { Latitude: 0, Longitude: 1 },
  Connections: [{ ConnectionType: { Title: "CCS 2" } }],
};
const source = mapOCMToStation(point);
it("does not invent status, power, reviews or plugs", () => {
  expect(source.rating).toBeUndefined();
  expect(source.evses[0].connectors[0].power_kw).toBeNull();
  expect(
    mapOCMToStation({ ...point, Connections: [] }).evses[0].connectors,
  ).toHaveLength(0);
});
it("matches plug type, computes actual average, expires stale status", () => {
  const c = source.evses[0].connectors[0];
  expect(matches(c, "CCS2")).toBe(true);
  const row = mapStation({
    ...source,
    station_reviews: [{ rating: 5 }, { rating: 2 }],
    evses: [
      {
        ...source.evses[0],
        connectors: [
          { ...c, status: "available", last_status_at: "2020-01-01" },
        ],
      },
    ],
  });
  expect(row.rating).toBe(3.5);
  expect(row.evses[0].connectors[0].status).toBe("unknown");
});
it("ranks a reachable available stop and excludes unknown or distant options", () => {
  const stop = structuredClone(source);
  stop.evses[0].connectors[0].status = "available";
  const dest = { ...source, id: "end", lng: 2 };
  expect(km([0, 0], stop)).toBeCloseTo(111.195, 2);
  expect(recommend([0, 0], dest, [stop], 150)?.s.id).toBe("ocm-17");
  expect(recommend([0, 0], dest, [source], 150)).toBeUndefined();
  expect(recommend([0, 0], dest, [stop], 100)).toBeUndefined();
});
it("loads external details with the provider ID", async () => {
  vi.stubEnv("VITE_OCM_API_KEY", "test");
  const request = vi.fn(async () => Response.json([point]));
  vi.stubGlobal("fetch", request);
  try {
    expect(
      (await fetchExternalStations(null, null, null, null, "17"))[0].id,
    ).toBe("ocm-17");
    expect(request).toHaveBeenCalledWith(
      expect.stringContaining("chargepointid=17"),
    );
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});
