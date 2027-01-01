import { expect, it } from "vitest";
import { cells, inside, merge } from "@/lib/catalog";
import { fromOSM } from "@/lib/osm";
import { mapOCMToStation } from "@/lib/openchargemap";
import { matches } from "@/lib/stations";
const osm = fromOSM({
  type: "node",
  id: 67,
  lat: -23.4,
  lon: 148.9,
  tags: {
    name: "Test charge",
    access: "customers",
    "socket:type2_combo": "3",
    "socket:type2_combo:output": "150 kW",
  },
});
const ocm = mapOCMToStation({
  ID: 12,
  AddressInfo: { Latitude: -23.4, Longitude: 148.9, Title: "Test Charge" },
  Connections: [{ ConnectionType: { Title: "CCS (Type 2)" } }],
});
it("prioritizes the first source for nearby name matches and retains distant sites", () => {
  expect(
    merge([ocm], [osm], [{ ...osm, id: "osm-node-88", lat: -23.5 }]).map(
      (s) => s.id,
    ),
  ).toEqual(["ocm-12", "osm-node-88"]);
});
it("normalizes connector formats and preserves access restrictions", () => {
  const c = osm.evses[0].connectors[0];
  expect(c.quantity).toBe(3);
  expect(c.power_kw).toBe(150);
  expect(c.status).toBe("unknown");
  expect(osm.access_type).toBe("restricted");
  expect(matches(ocm.evses[0].connectors[0], "CCS2")).toBe(true);
  expect(matches(ocm.evses[0].connectors[0], "Type 2")).toBe(false);
});
it("uses the correct shards at the equator, date line and low zoom", () => {
  expect(cells([-0.1, 179.8, 0.1, 180.1])).toEqual([
    "-1_179",
    "-1_-180",
    "0_179",
    "0_-180",
  ]);
  expect(inside([-0.1, 179.8, 0.1, 180.1], 0, -179.95)).toBe(true);
  expect(cells([-40, 0, 40, 20])).toEqual([]);
});
it("treats OCM public membership and notice usage types as public and detects OSM DC sockets", () => {
  expect(
    mapOCMToStation({
      ID: 91,
      UsageTypeID: 4,
      AddressInfo: { Latitude: 18.5, Longitude: 73.8, Title: "Member Public" },
    }).access_type,
  ).toBe("public");
  expect(
    mapOCMToStation({
      ID: 92,
      UsageTypeID: 7,
      AddressInfo: { Latitude: 18.5, Longitude: 73.8, Title: "Notice Public" },
    }).access_type,
  ).toBe("public");
  const gbt = fromOSM({
    type: "node",
    id: 93,
    lat: 18.5,
    lon: 73.8,
    tags: { "socket:gb_t_dc": "2", "socket:gb_t_dc:output": "60 kW" },
  });
  expect(gbt.evses[0].connectors[0].current_type).toBe("DC");
  const nacsAc = fromOSM({
    type: "node",
    id: 94,
    lat: 18.5,
    lon: 73.8,
    tags: { "socket:nacs": "1", "socket:nacs:output": "11 kW" },
  });
  expect(nacsAc.evses[0].connectors[0].current_type).toBeNull();
  const nacsDc = fromOSM({
    type: "node",
    id: 95,
    lat: 18.5,
    lon: 73.8,
    tags: { "socket:nacs": "4", "socket:nacs:output": "250 kW" },
  });
  expect(nacsDc.evses[0].connectors[0].current_type).toBe("DC");
});
