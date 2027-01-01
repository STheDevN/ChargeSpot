import { type Feature, fromOSM, osm } from "./osm";
import type { ChargingStation } from "@/types/station";
import { mapOCMToStation, fetchExternalStations } from "./openchargemap";
import { km } from "./stations";

export type Bounds = [number, number, number, number];
type Table = Record<string, string>;
type Index = {
  total: number;
  tiles: Record<string, number>;
  counts: Record<string, number>;
  Countries: Table;
  Operators: Table;
  Providers: Table;
  ConnectionTypes: Table;
  CurrentTypes: Table;
  UsageTypes: Table;
  StatusTypes: Table;
};
type RecordRow = [
  number,
  number,
  number,
  string,
  string,
  string,
  string,
  string,
  string,
  number,
  number,
  number,
  string,
  number,
  string,
  [number, number, number, number][],
];
export type Place = [string, string, number, number, number];
const memory = new Map<string, Promise<unknown>>();
async function read<T>(name: string, folder = "catalog"): Promise<T> {
  const key = folder + "/" + name;
  if (!memory.has(key)) {
    if (memory.size >= 24) memory.delete(memory.keys().next().value);
    memory.set(
      key,
      fetch("/" + key + ".gz")
        .then(async (res) => {
          if (!res.ok) throw Error("Station directory unavailable");
          const bytes = await res.arrayBuffer();
          const stream = new Blob([bytes]).stream();
          const body =
            new Uint8Array(bytes)[0] === 31
              ? stream.pipeThrough(new DecompressionStream("gzip"))
              : stream;
          return new Response(body).json();
        })
        .catch((err) => {
          memory.delete(key);
          throw err;
        }),
    );
  }
  return memory.get(key) as Promise<T>;
}
export const catalog = () => read<Index>("index");
export const places = () => read<Place[]>("places");
export const normalize = (s: string) =>
  s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().trim();
export function inside(
  [south, west, north, east]: Bounds,
  lat: number,
  lng: number,
) {
  const offset = (((lng - west) % 360) + 360) % 360;
  return lat >= south && lat <= north && offset <= east - west;
}
export function cells([south, west, north, east]: Bounds) {
  if (north - south > 4 || east - west > 5) return [];
  const keys: string[] = [];
  for (let y = Math.floor(south); y <= north; y++)
    for (let x = Math.floor(west); x <= east; x++)
      keys.push(y + "_" + (((((x + 180) % 360) + 360) % 360) - 180));
  return keys;
}
export function decode(row: RecordRow, index: Index): ChargingStation {
  const [
    ID,
    Latitude,
    Longitude,
    iso,
    Title,
    AddressLine1,
    Town,
    StateOrProvince,
    Postcode,
    op,
    access,
    status,
    date,
    provider,
    cost,
    plugs,
  ] = row;
  const site = mapOCMToStation({
    ID,
    AddressInfo: {
      Latitude,
      Longitude,
      Title,
      AddressLine1,
      Town,
      StateOrProvince,
      Postcode,
      Country: { Title: index.Countries[iso] || iso },
    },
    UsageCost: cost,
    Connections: plugs.map(([type, PowerKW, current, Quantity]) => ({
      ConnectionType: { Title: index.ConnectionTypes[type] },
      PowerKW,
      CurrentType: { Title: index.CurrentTypes[current] },
      Quantity,
    })),
  });
  return {
    ...site,
    access_type: [1, 4, 5, 7].includes(access)
      ? "public"
      : [2, 3, 6].includes(access)
        ? "private"
        : "restricted",
    accessLabel: index.UsageTypes[access] || "Access unknown",
    network: op > 1 ? index.Operators[op] : undefined,
    checked: date,
    provider: index.Providers[provider],
    operational: index.StatusTypes[status],
    is_active: ![30, 100].includes(status),
  };
}
export async function area(bounds: Bounds) {
  const index = await catalog();
  const keys = cells(bounds).filter((k) => index.tiles[k]);
  const rows = await Promise.all(keys.map((k) => read<RecordRow[]>(k)));
  return rows
    .flat()
    .filter((r) => inside(bounds, r[1], r[2]))
    .map((r) => decode(r, index));
}
export async function detail(id: string) {
  if (!/^ocm-\d+$/.test(id)) return null;
  const n = Number(id.slice(4));
  if (import.meta.env.VITE_OCM_API_KEY) {
    const latest = await fetchExternalStations(
      null,
      null,
      null,
      null,
      String(n),
    ).catch(() => []);
    if (latest.length) return latest.find((s) => s.id === id) ?? null;
  }
  const key = (await read<Table>("id" + Math.floor(n / 5000)))[n];
  if (!key) return null;
  const row = (await read<RecordRow[]>(key)).find((r) => r[0] === n);
  return row ? decode(row, await catalog()) : null;
}
export function merge(...sources: ChargingStation[][]) {
  const ids = new Set<string>(),
    groups = new Map<string, ChargingStation[]>();
  const result: ChargingStation[] = [];
  for (const s of sources.flat()) {
    if (ids.has(s.id)) continue;
    ids.add(s.id);
    const name = normalize(s.name).replace(/[^\p{L}\p{N}]/gu, "");
    const group = groups.get(name) ?? [];
    if (
      name.length >= 5 &&
      group.some(
        (other) =>
          other.source_type !== s.source_type &&
          km([s.lat, s.lng], other) < 0.025,
      )
    )
      continue;
    group.push(s);
    groups.set(name, group);
    result.push(s);
  }
  return result;
}

type GeoPlace = [...Place, string];
export const cityPrefix = (q: string) =>
  /^[a-z]$/.test(q[0]) ? q.charCodeAt(0) : 0;
export const cities = (key: number) => read<GeoPlace[]>(String(key), "places");
export const osmIndex = () =>
  read<{ tiles: Record<string, number>; total: number }>("index", "osm");
export async function osmArea(bounds: Bounds) {
  const index = await osmIndex();
  const parts = await Promise.all(
    cells(bounds)
      .filter((k) => index.tiles[k])
      .map((k) => read<Feature[]>(k, "osm")),
  );
  return parts
    .flat()
    .filter((p) => inside(bounds, p.lat, p.lon))
    .map(fromOSM);
}
export async function osmDetail(id: string) {
  if (!/^osm-(node|way|relation)-\d+$/.test(id)) return null;
  const key = (
    await read<Table>("id" + (Number(id.split("-")[2]) % 128), "osm").catch(
      () => null,
    )
  )?.[id];
  if (key) {
    const f = (await read<Feature[]>(key, "osm")).find(
      (p) => "osm-" + p.type + "-" + p.id === id,
    );
    if (f) return fromOSM(f);
  }
  return (await osm(null, id))[0] ?? null;
}
