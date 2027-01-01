import { basemap } from "@/lib/basemap";
import { escapeText } from "@/lib/stations";
import { useEffect, useRef, useState, useCallback } from "react";
import L from "leaflet";
import { Navigation } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ChargingStation } from "@/types/station";
import "leaflet/dist/leaflet.css";

// Fix default marker icons
delete (L.Icon.Default.prototype as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const greenIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const redIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const userIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// A custom highlighted icon for selected/hovered pins
const createHighlightedIcon = (
  isAvailable: boolean | null,
  isSelected: boolean,
) => {
  const colorClass =
    isAvailable === null
      ? "bg-slate-500"
      : isAvailable
        ? "bg-green-500"
        : "bg-red-500";
  const sizeClass = isSelected ? "w-8 h-8" : "w-6 h-6";
  const ringClass = isSelected
    ? "ring-4 ring-primary ring-opacity-50"
    : "ring-2 ring-white";

  return L.divIcon({
    html: `<div class="${colorClass} ${sizeClass} ${ringClass} rounded-full shadow-lg border border-white/50 transition-all duration-300 transform ${isSelected ? "scale-110 -translate-y-2" : ""} charge-pin">ϟ</div>`,
    className: "custom-div-icon",
    iconSize: isSelected ? [32, 32] : [24, 24],
    iconAnchor: isSelected ? [16, 32] : [12, 24],
    popupAnchor: [0, -28],
  });
};

function getDistance(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getRadiusForZoom(zoom: number): number {
  if (zoom >= 15) return 2;
  if (zoom >= 13) return 10;
  if (zoom >= 12) return 20;
  if (zoom >= 11) return 35;
  if (zoom >= 10) return 50;
  if (zoom >= 9) return 100;
  if (zoom >= 8) return 200;
  return Infinity;
}

interface StationMapProps {
  stations: ChargingStation[];
  /** If set, show a route line from user location to this station */
  navigateTo?: ChargingStation;
  /** Show only this single station (for detail page) */
  singleStation?: boolean;
  overview?: Record<string, number>;
  focus?: [number, number, number];

  hoveredStationId?: string | null;
  selectedStationId?: string | null;
  onMarkerClick?: (stationId: string) => void;
  onMarkerHover?: (stationId: string | null) => void;
  onBoundsChange?: (
    swLat: number,
    swLng: number,
    neLat: number,
    neLng: number,
  ) => void;
}

const StationMap = ({
  stations,
  navigateTo,
  singleStation,
  hoveredStationId,
  selectedStationId,
  onMarkerClick,
  onMarkerHover,
  onBoundsChange,
  overview,
  focus,
}: StationMapProps) => {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);
  const userLocationRef = useRef<[number, number] | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(
    null,
  );
  const [locating, setLocating] = useState(false);
  const [visibleInfo, setVisibleInfo] = useState({
    count: stations.length,
    radius: 0,
  });
  const [routeDistance, setRouteDistance] = useState<number | null>(null);

  // Track if we've set bounds so we don't snap the user's map while they are exploring
  const hasFitInitialBounds = useRef(false);

  const onBoundsChangeRef = useRef(onBoundsChange);
  useEffect(() => {
    onBoundsChangeRef.current = onBoundsChange;
  }, [onBoundsChange]);

  const addMarkers = useCallback(
    (map: L.Map, markers: L.LayerGroup, loc: [number, number] | null) => {
      markers.clearLayers();
      const zoom = map.getZoom();
      const radius =
        loc && !singleStation && !onBoundsChangeRef.current
          ? getRadiusForZoom(zoom)
          : Infinity;

      const visible =
        loc && !singleStation
          ? stations.filter(
              (s) => getDistance(loc[0], loc[1], s.lat, s.lng) <= radius,
            )
          : stations;

      setVisibleInfo({
        count: visible.length,
        radius: radius === Infinity ? 0 : radius,
      });

      if (loc) {
        L.marker(loc, { icon: userIcon })
          .bindPopup("<strong>Your Location</strong>")
          .addTo(markers);
      }

      const groups = new Map<string, ChargingStation[]>();
      for (const station of visible) {
        const p = map.project([station.lat, station.lng], zoom);
        const key =
          zoom >= 16 ||
          station.id === selectedStationId ||
          station.id === hoveredStationId
            ? station.id
            : Math.floor(p.x / 72) + ":" + Math.floor(p.y / 72);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(station);
      }
      groups.forEach((group) => {
        const station = group[0];
        if (group.length > 1) {
          const bounds = L.latLngBounds(
            group.map((s) => L.latLng(s.lat, s.lng)),
          );
          L.marker(bounds.getCenter(), {
            icon: L.divIcon({
              className: "charge-group",
              iconSize: [34, 34],
              html: String(group.length),
            }),
          })
            .addTo(markers)
            .on("click", () =>
              map.fitBounds(bounds, { maxZoom: 16, padding: [30, 30] }),
            );
          return;
        }
        const allConnectors = station.evses?.flatMap((e) => e.connectors) || [];
        const available = allConnectors.filter(
          (c) => c.status === "available",
        ).length;

        const isHovered = hoveredStationId === station.id;
        const isSelected = selectedStationId === station.id;
        const icon = createHighlightedIcon(
          allConnectors.every((c) => c.status === "unknown")
            ? null
            : available > 0,
          isHovered || isSelected,
        );

        const marker = L.marker([station.lat, station.lng], { icon }).addTo(
          markers,
        );

        if (singleStation) {
          const total = allConnectors.length;
          const statusColor = available > 0 ? "#16a34a" : "#dc2626";
          const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`;

          marker.bindPopup(
            `<div style="min-width:200px">
              <strong style="font-size:13px">${escapeText(station.name)}</strong>
              <p style="font-size:11px;color:#666;margin:4px 0">${escapeText(station.address)}, ${escapeText(station.city)}</p>
              <div style="display:flex;align-items:center;gap:8px;margin-top:6px">
                <span style="font-size:11px">⭐ ${station.rating ?? "Unrated"}</span>
                <span style="font-size:11px;font-weight:600;color:${statusColor}">${!total || allConnectors.every((c) => c.status === "unknown") ? "Status unknown" : available + " available"}</span>
              </div>
              <div style="display:flex;gap:8px;margin-top:8px">
                <a href="${googleMapsUrl}" target="_blank" rel="noopener noreferrer" style="font-size:11px;color:#16a34a;display:inline-block">Navigate 🗺️</a>
              </div>
            </div>`,
          );
        }

        // Add interaction events
        if (!singleStation) {
          marker.on("click", () => {
            onMarkerClick?.(station.id);
          });
          marker.on("mouseover", () => {
            onMarkerHover?.(station.id);
          });
          marker.on("mouseout", () => {
            onMarkerHover?.(null);
          });
        }
      });
    },
    [
      stations,
      singleStation,
      hoveredStationId,
      selectedStationId,
      onMarkerClick,
      onMarkerHover,
    ],
  );

  // Draw route line when navigateTo and userLocation are available
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (routeLineRef.current) {
      map.removeLayer(routeLineRef.current);
      routeLineRef.current = null;
      setRouteDistance(null);
    }

    if (navigateTo && userLocation) {
      const dest: [number, number] = [navigateTo.lat, navigateTo.lng];
      const line = L.polyline([userLocation, dest], {
        color: "hsl(152, 72%, 42%)",
        weight: 4,
        opacity: 0.8,
        dashArray: "10, 8",
      }).addTo(map);
      routeLineRef.current = line;

      const dist = getDistance(
        userLocation[0],
        userLocation[1],
        dest[0],
        dest[1],
      );
      setRouteDistance(Math.round(dist * 10) / 10);

      map.fitBounds(L.latLngBounds([userLocation, dest]), {
        padding: [50, 50],
      });
    }
  }, [navigateTo, userLocation]);

  const lastSelection = useRef<string | null>();
  // Center map on selected station
  useEffect(() => {
    const map = mapRef.current;
    if (!selectedStationId) lastSelection.current = null;
    if (
      !map ||
      !selectedStationId ||
      singleStation ||
      lastSelection.current === selectedStationId
    )
      return;

    const selected = stations.find((s) => s.id === selectedStationId);
    if (selected) {
      lastSelection.current = selectedStationId;
      map.setView([selected.lat, selected.lng], Math.max(14, map.getZoom()), {
        animate: true,
        duration: 0.5,
      });
    }
  }, [selectedStationId, stations, singleStation]);

  const redraw = useRef(addMarkers);
  useEffect(() => {
    redraw.current = addMarkers;
  }, [addMarkers]);
  const initial = useRef(stations[0]);
  // Initialize map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const defaultCenter: [number, number] =
      singleStation && initial.current
        ? [initial.current.lat, initial.current.lng]
        : [18.5204, 73.8567];
    const defaultZoom = singleStation ? 14 : 10;

    const map = L.map(containerRef.current, {
      minZoom: 2,
      zoomControl: false, // We will add it manually or rely on custom UI
    }).setView(defaultCenter, defaultZoom);

    L.control.zoom({ position: "bottomright" }).addTo(map);

    basemap(map);

    const markers = L.layerGroup().addTo(map);
    markersRef.current = markers;
    mapRef.current = map;

    map.on("zoomend", () => {
      redraw.current(map, markers, userLocationRef.current);
    });

    map.on("moveend", () => {
      if (onBoundsChangeRef.current) {
        const bounds = map.getBounds();
        const sw = bounds.getSouthWest();
        const ne = bounds.getNorthEast();
        onBoundsChangeRef.current(sw.lat, sw.lng, ne.lat, ne.lng);
      }
    });

    // In split view, the map container height might change when switching layouts
    const resize = setTimeout(() => {
      map.invalidateSize();
    }, 100);

    return () => {
      clearTimeout(resize);
      map.remove();
      mapRef.current = null;
    };
  }, [singleStation]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    map.on("moveend", persist);
    function persist() {
      const pos = map.getCenter();
      sessionStorage.setItem(
        "lastMap",
        JSON.stringify([pos.lat, pos.lng, map.getZoom()]),
      );
    }
    map.setView([focus[0], focus[1]], focus[2], { animate: false });
    map.fire("moveend");
    const observer = new ResizeObserver(() => map.invalidateSize());
    if (containerRef.current) observer.observe(containerRef.current);
    return () => {
      observer.disconnect();
      map.off("moveend", persist);
    };
  }, [focus]);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !overview) return;
    const layer = L.layerGroup().addTo(map);
    function draw() {
      layer.clearLayers();
      const zoom = map.getZoom();
      const bins = new Map<
        string,
        { count: number; lat: number; lng: number }
      >();
      for (const [cell, count] of Object.entries(overview)) {
        const [y, x] = cell.split("_").map(Number);
        const pos = L.latLng(y + 0.5, x + 0.5);
        const pt = map.project(pos, zoom);
        const k = Math.floor(pt.x / 66) + "," + Math.floor(pt.y / 66);
        const b = bins.get(k) ?? { lat: 0, lng: 0, count: 0 };
        b.count += count;
        b.lat += pos.lat * count;
        b.lng += pos.lng * count;
        bins.set(k, b);
      }
      for (const b of bins.values()) {
        const pos = L.latLng(b.lat / b.count, b.lng / b.count);
        if (!map.getBounds().pad(0.15).contains(pos)) continue;
        L.marker(pos, {
          icon: L.divIcon({
            className: "charge-group",
            iconSize: [46, 46],
            html: b.count.toLocaleString("en", { notation: "compact" }),
          }),
        })
          .addTo(layer)
          .on("click", () => map.setView(pos, zoom + 2));
      }
    }
    draw();
    map.on("moveend", draw);
    return () => {
      map.off("moveend", draw);
      layer.remove();
    };
  }, [overview]);
  // Update markers when stations or userLocation change
  useEffect(() => {
    userLocationRef.current = userLocation;
    const map = mapRef.current;
    const markers = markersRef.current;
    if (!map || !markers) return;

    addMarkers(map, markers, userLocation);

    // Only fit bounds initially
    if (
      !selectedStationId &&
      stations.length > 0 &&
      !onBoundsChangeRef.current &&
      !hasFitInitialBounds.current
    ) {
      if (userLocation && !singleStation) {
        const radius = getRadiusForZoom(map.getZoom());
        const visible = stations.filter(
          (s) =>
            getDistance(userLocation[0], userLocation[1], s.lat, s.lng) <=
            radius,
        );
        if (visible.length > 0) {
          const bounds = L.latLngBounds(
            visible.map((s) => [s.lat, s.lng] as [number, number]),
          );
          bounds.extend(userLocation);
          map.fitBounds(bounds, { padding: [40, 40] });
        }
      } else if (!userLocation && !singleStation) {
        const bounds = L.latLngBounds(
          stations.map((s) => [s.lat, s.lng] as [number, number]),
        );
        map.fitBounds(bounds, { padding: [40, 40] });
      }
      hasFitInitialBounds.current = true;
    }
  }, [stations, userLocation, addMarkers, singleStation, selectedStationId]);

  const attempted = useRef(false);
  const handleLocate = useCallback(() => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc: [number, number] = [
          pos.coords.latitude,
          pos.coords.longitude,
        ];
        setUserLocation(loc);
        if (!navigateTo) {
          mapRef.current?.setView(loc, singleStation ? 13 : 12);
        }
        setLocating(false);
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: true },
    );
  }, [navigateTo, singleStation]);

  useEffect(() => {
    if (navigateTo && !userLocation && !locating && !attempted.current) {
      attempted.current = true;
      handleLocate();
    }
  }, [navigateTo, handleLocate, locating, userLocation]);

  return (
    <div className="relative rounded-xl overflow-hidden border border-border h-full min-h-[400px]">
      {!focus && (
        <div className="absolute top-3 right-3 z-[1000] flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={handleLocate}
            disabled={locating}
            className="shadow-lg"
          >
            <Navigation className="h-4 w-4 mr-1" />
            {locating ? "Locating..." : "My Location"}
          </Button>
        </div>
      )}
      <div ref={containerRef} className="h-full w-full z-0 absolute inset-0" />
      <div className="absolute bottom-6 left-3 z-[1000] flex gap-2 pointer-events-none">
        {userLocation && !singleStation && (
          <Badge
            variant="secondary"
            className="shadow-lg text-xs pointer-events-auto"
          >
            {visibleInfo.radius > 0
              ? `Showing ${visibleInfo.count} stations within ${visibleInfo.radius}km`
              : `Showing all ${visibleInfo.count} stations`}
          </Badge>
        )}
        {routeDistance !== null && (
          <Badge
            variant="default"
            className="shadow-lg text-xs pointer-events-auto"
          >
            ~{routeDistance} km away (straight line)
          </Badge>
        )}
      </div>
    </div>
  );
};

export default StationMap;
