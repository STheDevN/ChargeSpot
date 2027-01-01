import { displayAddress } from "@/lib/stations";
import { connected } from "@/lib/config";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowUpRight,
  ChevronRight,
  LocateFixed,
  MapPin,
  Search,
  Zap,
} from "lucide-react";
import { Planner } from "@/components/Planner";
import StationMap from "@/components/StationMap";
import { supabase } from "@/integrations/supabase/client";
import {
  area,
  osmIndex,
  osmArea,
  cities,
  cityPrefix,
  catalog,
  cells,
  inside,
  merge,
  normalize,
  places,
  type Bounds,
  type Place,
} from "@/lib/catalog";
import { fetchExternalStations } from "@/lib/openchargemap";
import { osm } from "@/lib/osm";
import { km, mapStation, matches } from "@/lib/stations";
import type { ChargingStation } from "@/types/station";
import { Button } from "@/components/ui/button";

type View = [number, number, number];
const plugs = [
  "All",
  "CCS2",
  "Type 2",
  "CHAdeMO",
  "CCS1",
  "NACS",
  "GB/T",
  "DC Fast",
  "Level 1",
  "Level 2",
];
const empty: ChargingStation[] = [];
const initial: View = [18.5204, 73.8567, 12];
const power = (s: ChargingStation) =>
  Math.max(
    0,
    ...s.evses.flatMap((e) => e.connectors.map((c) => c.power_kw || 0)),
  );
const available = (s: ChargingStation) =>
  s.evses.some((e) => e.connectors.some((c) => c.status === "available"));
const control = "text-sm bg-background border rounded-lg py-2 px-2 max-w-full";
function Listing({
  s,
  distance,
  selected,
  choose,
}: {
  s: ChargingStation;
  distance: number;
  selected: boolean;
  choose: () => void;
}) {
  const ports = s.evses.flatMap((e) => e.connectors);
  const types = Array.from(new Set(ports.map((c) => c.connector_type))).slice(
    0,
    3,
  );
  return (
    <article
      className={
        "rounded-2xl border p-4 mb-3 transition-colors " +
        (selected
          ? "border-primary bg-primary/5"
          : "bg-card hover:border-primary/60")
      }
    >
      <button onClick={choose} className="w-full text-left">
        <div className="flex justify-between items-start gap-2">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground truncate mb-1">
              {s.network && s.name !== s.network
                ? s.network
                : s.city === "Unknown City"
                  ? "Map location"
                  : s.city}{" "}
              · {distance.toFixed(1)} km
            </p>
            <h2 className="text-lg font-semibold leading-tight break-words">
              {s.name}
            </h2>
          </div>
          {power(s) > 0 && (
            <span className="shrink-0 rounded-lg p-2 bg-primary/10 text-primary font-bold text-sm flex items-center">
              <Zap className="size-4" />
              {power(s)} kW
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground my-2 line-clamp-2">
          {displayAddress(s)}
        </p>
        <div className="flex gap-1 flex-wrap">
          {types.map((t) => (
            <span key={t} className="text-xs rounded-md bg-muted px-2 py-1">
              {t}
            </span>
          ))}
        </div>
        <p className="mt-2 text-xs">
          {available(s) ? (
            <strong className="text-primary">Available</strong>
          ) : !s.is_active ? (
            <strong className="text-orange-500">Reported unavailable</strong>
          ) : ports.some((c) => c.status !== "unknown") ? (
            "No reported free ports"
          ) : (
            "Availability unknown"
          )}{" "}
          · {s.accessLabel || s.access_type}
        </p>
      </button>
      <div className="flex gap-3 items-center mt-3 pt-3 border-t text-sm">
        <span className="text-xs text-muted-foreground mr-auto">
          {s.id.startsWith("ocm-")
            ? "Open Charge Map"
            : s.id.startsWith("osm-")
              ? "OpenStreetMap"
              : "ChargeGo"}
        </span>
        <a
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1"
          href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`}
        >
          Directions
          <ArrowUpRight className="size-4" />
        </a>
        <Link
          className="inline-flex items-center text-primary font-semibold"
          to={"/stations/" + s.id}
        >
          Details
          <ChevronRight className="size-4" />
        </Link>
      </div>
    </article>
  );
}
function start(): View {
  try {
    const v = JSON.parse(sessionStorage.getItem("lastMap") || "null");
    if (Array.isArray(v) && v.length === 3 && v.every(Number.isFinite))
      return v as View;
  } catch {
    return initial;
  }
  return initial;
}
export default function Stations() {
  const [params] = useSearchParams();
  const [focus, setFocus] = useState<View>(start);
  const [bounds, setBounds] = useState<Bounds>([
    focus[0] - 0.1,
    focus[1] - 0.15,
    focus[0] + 0.1,
    focus[1] + 0.15,
  ]);
  const [query, setQuery] = useState(params.get("q") || "");
  const [searching, setSearching] = useState(false);
  const [plug, setPlug] = useState(
    localStorage.getItem("vehiclePlug") || "All",
  );
  const [mode, setMode] = useState("All access");
  const [speed, setSpeed] = useState(0);
  const [sort, setSort] = useState("Nearest");
  const [mobile, setMobile] = useState(false);
  const [origin, setOrigin] = useState<[number, number]>();
  const [locationError, setLocationError] = useState("");
  const [selected, select] = useState<string>();
  const [limit, setLimit] = useState(30);
  const list = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const changed = useCallback((s: number, w: number, n: number, e: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setBounds((prev) =>
        prev[0] === s && prev[1] === w && prev[2] === n && prev[3] === e
          ? prev
          : [s, w, n, e],
      );
      setLimit(30);
    }, 260);
  }, []);
  const wide = !cells(bounds).length;
  const index = useQuery({
    queryKey: ["directory"],
    queryFn: catalog,
    staleTime: Infinity,
  });
  const names = useQuery({
    queryKey: ["places"],
    queryFn: places,
    enabled: query.length > 0 || searching,
    staleTime: Infinity,
  });
  const q = normalize(query);
  const prefix = cityPrefix(q);
  const towns = useQuery({
    queryKey: ["towns", prefix],
    queryFn: () => cities(prefix),
    enabled: !!q,
    staleTime: Infinity,
  });
  const placesOSM = useQuery({
    queryKey: ["osm-index"],
    queryFn: osmIndex,
    staleTime: Infinity,
  });
  const snapshot = useQuery({
    queryKey: ["osm-directory", ...bounds],
    queryFn: () => osmArea(bounds),
    enabled: !wide,
    staleTime: 120000,
    gcTime: 45000,
  });
  const overview = useMemo(() => {
    if (!wide) return undefined;
    const counts = { ...index.data?.tiles };
    for (const [k, n] of Object.entries(placesOSM.data?.tiles ?? {}))
      counts[k] = (counts[k] || 0) + n;
    return counts;
  }, [index.data, placesOSM.data, wide]);
  const choices = useMemo(() => {
    if (!index.data?.Countries) return [];
    const primary = (q ? towns.data || [] : [])
      .filter((p) => p[5].startsWith(q))
      .map((p) => p.slice(0, 5) as Place);
    const secondary = (names.data || []).filter((p) =>
      normalize(p[0]).startsWith(q),
    );
    const matches = [...primary, ...secondary];
    const exact = (p: Place) => normalize(p[0]) === q;
    const seen = new Set<string>();
    const unique: Place[] = [];
    for (const p of [
      ...matches.filter(exact),
      ...matches.filter((p) => !exact(p)),
    ]) {
      const k =
        normalize(p[0]) + p[1] + Math.round(p[2]) + "," + Math.round(p[3]);
      if (!seen.has(k)) unique.push(p);
      seen.add(k);
      if (unique.length === 7) break;
    }
    return unique;
  }, [names.data, towns.data, index.data, q]);
  const go = useCallback((p: Place) => {
    setLocationError("");
    setFocus([p[2], p[3], p[4] > 500000 ? 11 : 12]);
    setQuery("");
    setSearching(false);
    select(undefined);
    setOrigin(undefined);
    list.current?.scrollTo(0, 0);
  }, []);
  const initialQuery = useRef(params.get("q"));
  useEffect(() => {
    if (
      !towns.isFetching &&
      initialQuery.current &&
      choices.length &&
      normalize(choices[0][0]) === normalize(initialQuery.current)
    ) {
      initialQuery.current = null;
      go(choices[0]);
    }
  }, [choices, go, towns.isFetching]);
  const db = useQuery({
    queryKey: ["stations", ...bounds],
    enabled: connected && !wide,
    retry: 1,
    refetchInterval: 60000,
    queryFn: async ({ signal }) => {
      const rows: ChargingStation[] = [];
      for (let offset = 0; ; offset += 500) {
        let request = supabase
          .from("stations")
          .select("*,station_reviews(rating),evses(*,connectors(*))")
          .eq("is_active", true)
          .eq("is_published", true)
          .eq("access_type", "public")
          .gte("lat", bounds[0])
          .lte("lat", bounds[2]);
        const west = ((((bounds[1] + 180) % 360) + 360) % 360) - 180,
          east = west + bounds[3] - bounds[1];
        request =
          east <= 180
            ? request.gte("lng", west).lte("lng", east)
            : request.or("lng.gte." + west + ",lng.lte." + (east - 360));
        const { data, error } = await request
          .order("id")
          .range(offset, offset + 499)
          .abortSignal(signal);
        if (error) throw error;
        rows.push(...data.map(mapStation));
        if (data.length < 500) return rows;
      }
    },
  });
  const directory = useQuery({
    queryKey: ["area", ...bounds],
    enabled: !wide,
    queryFn: () => area(bounds),
    staleTime: 300000,
    gcTime: 45000,
  });
  const remote = useQuery({
    queryKey: ["ocm", ...bounds],
    enabled: !wide && !!import.meta.env.VITE_OCM_API_KEY,
    queryFn: () => fetchExternalStations(...bounds),
    staleTime: 600000,
    retry: false,
  });
  const [extra, setExtra] = useState<Bounds>();
  const more = useQuery({
    queryKey: ["osm", extra],
    enabled: !!extra,
    queryFn: ({ signal }) => osm(extra, undefined, signal),
    retry: false,
    staleTime: 600000,
    refetchOnWindowFocus: false,
  });
  const center = useMemo<[number, number]>(
    () => origin ?? [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2],
    [bounds, origin],
  );
  const results = useMemo(() => {
    if (wide) return empty;
    const merged = merge(
      db.data ?? empty,
      remote.data ?? empty,
      directory.data ?? empty,
      more.data ?? empty,
      snapshot.data ?? empty,
    );
    return merged
      .filter(
        (s) =>
          inside(bounds, s.lat, s.lng) &&
          (!q ||
            normalize(
              [s.name, s.address, s.city, s.network, s.pincode, s.country].join(
                " ",
              ),
            ).includes(q)) &&
          (mode === "All access" ||
            (mode === "Public only" && s.access_type === "public") ||
            (mode === "Available now" && available(s))) &&
          ((plug === "All" && speed === 0) ||
            s.evses.some((e) =>
              e.connectors.some(
                (c) =>
                  (plug === "All" || matches(c, plug)) &&
                  (!speed || c.power_kw >= speed),
              ),
            )),
      )
      .sort((a, b) =>
        sort === "Fastest"
          ? power(b) - power(a)
          : sort === "Top rated"
            ? (b.rating || 0) - (a.rating || 0)
            : km(center, a) - km(center, b),
      );
  }, [
    bounds,
    wide,
    db.data,
    remote.data,
    directory.data,
    more.data,
    snapshot.data,
    q,
    mode,
    plug,
    speed,
    sort,
    center,
  ]);
  const choose = useCallback((id: string) => {
    select(id);
    list.current?.scrollTo({ top: 0 });
  }, []);
  const pick = results.find((s) => s.id === selected);
  const shown = results.slice(0, limit);
  if (pick) {
    const prev = shown.indexOf(pick);
    if (prev >= 0) shown.splice(prev, 1);
    shown.unshift(pick);
  }
  function locate() {
    setLocationError("");
    if (!navigator.geolocation)
      return setLocationError(
        "Location is unavailable. Search by city instead.",
      );
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        setOrigin([c.latitude, c.longitude]);
        setFocus([c.latitude, c.longitude, 13]);
        setQuery("");
        setSort("Nearest");
        select(undefined);
      },
      () => setLocationError("Allow location access or search by city."),
      { timeout: 8000 },
    );
  }
  const busy =
    db.isFetching ||
    directory.isFetching ||
    remote.isFetching ||
    more.isFetching ||
    snapshot.isFetching;
  return (
    <div className="flex flex-col h-[calc(100dvh-4rem)] min-h-[540px] bg-muted/20">
      <div className="px-3 md:px-6 py-3 bg-background border-b relative z-20">
        <div className="flex gap-3 items-center flex-wrap">
          <div className="hidden xl:block mr-4">
            <h1 className="text-2xl font-bold tracking-tight">
              Find a charger
            </h1>
            <p className="text-xs text-muted-foreground">
              {(
                (index.data?.total || 0) + (placesOSM.data?.total || 0)
              ).toLocaleString()}{" "}
              source records worldwide
            </p>
          </div>
          <div className="relative flex-1 min-w-[160px]">
            <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
            <input
              aria-label="Search stations or cities"
              type="search"
              placeholder="City worldwide, local station or postcode"
              className="h-10 pl-10 pr-2 border bg-muted/40 w-full rounded-xl text-sm"
              value={query}
              onFocus={() => setSearching(true)}
              onBlur={(e) => {
                if (!e.relatedTarget?.closest("[data-cities]"))
                  setSearching(false);
              }}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearching(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") setSearching(false);
                if (e.key === "Enter" && choices[0]) go(choices[0]);
              }}
            />
            {searching && choices.length > 0 && (
              <div
                data-cities
                className="absolute top-12 left-0 w-full min-w-[250px] max-h-72 overflow-auto rounded-xl border bg-background shadow-xl p-1"
              >
                {choices.map((p) => (
                  <button
                    key={p.join("-")}
                    className="w-full text-left p-3 text-sm flex gap-2 hover:bg-muted rounded-lg"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => go(p)}
                  >
                    <MapPin className="size-4 shrink-0 text-primary" />
                    {p[0]}, {index.data?.Countries[p[1]] || p[1]}
                    <span className="ml-auto text-muted-foreground">
                      {p[1]}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <Button onClick={locate} size="sm">
            <LocateFixed className="size-4" />
            Near me
          </Button>
          <Button
            className="lg:hidden"
            variant="outline"
            size="sm"
            onClick={() => setMobile(!mobile)}
          >
            {mobile ? "List" : "Map"}
          </Button>
          <div className="hidden sm:block">
            <Planner sites={results} />
          </div>
        </div>
        <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
          <select
            className={control}
            aria-label="Plug type"
            value={plug}
            onChange={(e) => {
              setPlug(e.target.value);
              localStorage.setItem("vehiclePlug", e.target.value);
            }}
          >
            {plugs.map((p) => (
              <option key={p} value={p}>
                {p === "All" ? "All plugs" : p}
              </option>
            ))}
          </select>
          <select
            className={control}
            aria-label="Power"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          >
            {[0, 7, 22, 50, 100, 150, 250, 350].map((v) => (
              <option value={v} key={v}>
                {v ? v + "+ kW" : "Any speed"}
              </option>
            ))}
          </select>
          <select
            className={control}
            aria-label="Access"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
          >
            {["All access", "Public only", "Available now"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <select
            className={control}
            aria-label="Sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            {["Nearest", "Fastest", "Top rated"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <button
            className="text-xs whitespace-nowrap px-2 underline"
            onClick={() => {
              setPlug("All");
              localStorage.removeItem("vehiclePlug");
              setSpeed(0);
              setMode("All access");
              setSort("Nearest");
              setQuery("");
            }}
          >
            Reset
          </button>
          <button
            className="ml-auto whitespace-nowrap text-xs border rounded-lg px-3"
            disabled={more.isFetching || wide}
            onClick={() => {
              if (extra === bounds) more.refetch();
              else setExtra(bounds);
            }}
          >
            Refresh from OSM
          </button>
        </div>
        <p role="status" className="text-xs text-muted-foreground mt-1">
          {locationError ||
            (wide
              ? "Unfiltered directory totals · Zoom in for stations and filters"
              : busy
                ? "Updating map…"
                : results.length +
                  " in view · Distance from " +
                  (origin ? "your location" : "map center"))}{" "}
          {db.error && " · Local feed unavailable"}{" "}
          {directory.error && " · OCM directory unavailable"}{" "}
          {snapshot.error && " · OSM directory unavailable"}{" "}
          {more.error && " · " + more.error.message}{" "}
          {remote.error && " · OCM update unavailable"}{" "}
          {remote.data?.length === 500 && " · Zoom in for more API results"}
        </p>
      </div>
      <div className="relative flex-1 min-h-0 flex">
        <div
          ref={list}
          className={
            "overflow-auto w-full lg:w-[39%] lg:max-w-[530px] p-3 md:p-4 " +
            (mobile ? "hidden lg:block" : "")
          }
        >
          {!busy && !results.length && (
            <div className="py-10 text-center px-5">
              <h2 className="text-lg font-semibold">
                {wide
                  ? "Explore a smaller area"
                  : mode === "Available now" && !connected
                    ? "Live availability unavailable"
                    : "No matches in this view"}
              </h2>
              <p className="text-muted-foreground text-sm mt-2">
                {mode === "Available now"
                  ? connected
                    ? "No connectors have reported available status in the last 15 minutes. Bundled directory listings report unknown availability."
                    : "Bundled Open Charge Map and OpenStreetMap listings do not include live availability. Connect Supabase with operator telemetry to filter by Available now."
                  : "Try a nearby city or adjust the filters. Coverage varies by region."}
              </p>
            </div>
          )}
          {shown.map((s) => (
            <div key={s.id} id={"row-" + s.id}>
              <Listing
                s={s}
                selected={selected === s.id}
                choose={() => {
                  choose(s.id);
                  setMobile(true);
                }}
                distance={km(center, s)}
              />
            </div>
          ))}
          {limit < results.length && (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => setLimit((v) => v + 30)}
            >
              Show more stations
            </Button>
          )}
        </div>
        <div
          className={
            "absolute inset-0 z-0 lg:relative lg:inset-auto lg:flex-1 " +
            (mobile
              ? ""
              : "invisible pointer-events-none lg:visible lg:pointer-events-auto")
          }
        >
          <StationMap
            stations={results}
            overview={overview}
            focus={focus}
            selectedStationId={selected}
            onMarkerClick={choose}
            onBoundsChange={changed}
          />
          {pick && (
            <Link
              to={"/stations/" + pick.id}
              className="lg:hidden absolute z-[1000] left-3 bottom-14 right-16 rounded-xl shadow-xl p-4 bg-background border font-semibold"
            >
              {pick.name} →
            </Link>
          )}
        </div>
      </div>
      <div className="text-xs border-t py-2 px-4 bg-background text-muted-foreground">
        ©{" "}
        <a
          className="underline"
          href="/catalog/credits.txt"
          target="_blank"
          rel="noreferrer"
        >
          Open Charge Map &amp; data partners
        </a>{" "}
        ·{" "}
        <a className="underline" href="https://www.openstreetmap.org/copyright">
          OpenStreetMap contributors
        </a>{" "}
        ·{" "}
        <a className="underline" href="/places/credits.txt">
          GeoNames
        </a>
      </div>
    </div>
  );
}
