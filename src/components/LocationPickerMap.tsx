import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Button } from "@/components/ui/button";
import { Navigation } from "lucide-react";

// Fix default marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

interface LocationPickerMapProps {
  onLocationSelect: (lat: number, lng: number) => void;
  defaultLat?: number;
  defaultLng?: number;
}

export default function LocationPickerMap({ onLocationSelect, defaultLat, defaultLng }: LocationPickerMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialPos: [number, number] = defaultLat && defaultLng 
      ? [defaultLat, defaultLng] 
      : [18.5204, 73.8567]; // default to Pune

    const map = L.map(containerRef.current).setView(initialPos, 13);
    
    L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      maxZoom: 20
    }).addTo(map);

    mapRef.current = map;

    if (defaultLat && defaultLng) {
      markerRef.current = L.marker([defaultLat, defaultLng], { draggable: true }).addTo(map);
      markerRef.current.on('dragend', () => {
        const pos = markerRef.current!.getLatLng();
        onLocationSelect(pos.lat, pos.lng);
      });
    }

    map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      if (!markerRef.current) {
        markerRef.current = L.marker([lat, lng], { draggable: true }).addTo(map);
        markerRef.current.on('dragend', () => {
          const pos = markerRef.current!.getLatLng();
          onLocationSelect(pos.lat, pos.lng);
        });
      } else {
        markerRef.current.setLatLng([lat, lng]);
      }
      onLocationSelect(lat, lng);
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [defaultLat, defaultLng, onLocationSelect]);

  const handleLocate = () => {
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        if (mapRef.current) {
          mapRef.current.setView([lat, lng], 16);
          if (!markerRef.current) {
            markerRef.current = L.marker([lat, lng], { draggable: true }).addTo(mapRef.current);
            markerRef.current.on('dragend', () => {
              const p = markerRef.current!.getLatLng();
              onLocationSelect(p.lat, p.lng);
            });
          } else {
            markerRef.current.setLatLng([lat, lng]);
          }
          onLocationSelect(lat, lng);
        }
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true }
    );
  };

  return (
    <div className="relative rounded-xl overflow-hidden border border-border h-[300px] w-full">
      <div className="absolute top-3 right-3 z-[1000]">
        <Button 
          type="button" 
          size="sm" 
          variant="secondary" 
          onClick={handleLocate} 
          disabled={locating} 
          className="shadow-lg"
        >
          <Navigation className="h-4 w-4 mr-1" />
          {locating ? "Locating..." : "Use Current Location"}
        </Button>
      </div>
      <div className="absolute top-3 left-3 z-[1000] pointer-events-none">
        <div className="bg-background/90 backdrop-blur-sm px-3 py-1.5 rounded-md text-xs font-medium shadow-sm border">
          Click map to drop a pin
        </div>
      </div>
      <div ref={containerRef} className="h-full w-full z-0" />
    </div>
  );
}
