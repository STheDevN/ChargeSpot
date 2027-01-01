import { basemap } from "@/lib/basemap";
import { escapeText } from "@/lib/stations";
import { useEffect, useRef } from "react";
import L from "leaflet";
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

const defaultIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

interface AppLocation {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle: string;
  status: string;
}

export default function AdminApplicationMap({
  locations,
}: {
  locations: AppLocation[];
}) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current).setView([18.5204, 73.8567], 5); // Default wide view (India/Pune region)

    basemap(map);

    markersRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const markers = markersRef.current;
    if (!map || !markers) return;

    markers.clearLayers();

    const validLocations = locations.filter(
      (loc) => Number.isFinite(loc.lat) && Number.isFinite(loc.lng),
    );

    if (validLocations.length === 0) return;

    validLocations.forEach((loc) => {
      L.marker([loc.lat, loc.lng], { icon: defaultIcon })
        .bindPopup(
          `<div style="min-width:150px">
            <strong style="font-size:13px">${escapeText(loc.title)}</strong>
            <p style="font-size:11px;color:#666;margin:4px 0">${escapeText(loc.subtitle)}</p>
            <span style="font-size:10px;text-transform:uppercase;background:#e2e8f0;padding:2px 6px;border-radius:4px;">${escapeText(loc.status)}</span>
          </div>`,
        )
        .addTo(markers);
    });

    const bounds = L.latLngBounds(validLocations.map((l) => [l.lat, l.lng]));
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
  }, [locations]);

  return (
    <div className="rounded-xl overflow-hidden border border-border h-[400px] w-full bg-muted/20 relative">
      <div ref={containerRef} className="absolute inset-0 z-0" />
      {locations.filter(
        (l) => typeof l.lat === "number" && typeof l.lng === "number",
      ).length === 0 && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/50 backdrop-blur-sm">
          <p className="text-muted-foreground font-medium">
            No valid location coordinates found.
          </p>
        </div>
      )}
    </div>
  );
}
