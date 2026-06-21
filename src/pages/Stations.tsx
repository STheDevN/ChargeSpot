import { useState, useMemo, useRef, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, MapPin, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import StationCard from "@/components/StationCard";
import StationMap from "@/components/StationMap";
import { type ChargingStation } from "@/types/station";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { fetchExternalStations } from "@/lib/openchargemap";

const chargerTypes = ["All", "Level 1", "Level 2", "DC Fast", "CCS2", "Type 2", "CHAdeMO"] as const;

// Map a DB station to the ChargingStation shape used by cards/map
function mapStation(s: any): ChargingStation {
  return {
    ...s,
    rating: 0,
    reviewCount: 0,
    openHours: "24/7",
    image: "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=600&h=400&fit=crop",
  };
}

const Stations = () => {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [typeFilter, setTypeFilter] = useState<string>("All");
  const [sortBy, setSortBy] = useState<string>("rating");

  // Selection states
  const [hoveredStationId, setHoveredStationId] = useState<string | null>(null);
  const [selectedStationId, setSelectedStationId] = useState<string | null>(null);

  // Map bounds state for dynamic API fetching (swLat, swLng, neLat, neLng)
  const [mapBounds, setMapBounds] = useState<{ swLat: number | null, swLng: number | null, neLat: number | null, neLng: number | null }>({ 
    swLat: null, swLng: null, neLat: null, neLng: null 
  });

  // Refs for scrolling the list to the selected item
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  const { data: dbStations, isLoading } = useQuery({
    queryKey: ["stations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stations")
        .select(`
          *,
          evses (
            *,
            connectors (*)
          )
        `)
        .eq("is_active", true);
      if (error) throw error;
      return (data ?? []).map(mapStation);
    },
  });

  // Fetch external OpenChargeMap stations dynamically based on map bounds
  const { data: externalStations, isLoading: isLoadingExternal } = useQuery({
    queryKey: ["external-stations", mapBounds.swLat, mapBounds.swLng, mapBounds.neLat, mapBounds.neLng],
    queryFn: () => fetchExternalStations(mapBounds.swLat, mapBounds.swLng, mapBounds.neLat, mapBounds.neLng),
    staleTime: 1000 * 60 * 10, // Cache external stations for 10 minutes
    placeholderData: keepPreviousData, // Prevent map from flashing empty while loading new areas
  });

  const isLoadingTotal = isLoading || isLoadingExternal;

  const filtered = useMemo(() => {
    // Merge database stations and external OpenChargeMap stations
    const combinedStations = [...(dbStations ?? []), ...(externalStations ?? [])];
    
    let result = combinedStations;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.address.toLowerCase().includes(q)
      );
    }
    if (typeFilter !== "All") {
      result = result.filter((s) => 
        s.evses?.some(e => 
          e.connectors?.some(c => c.connector_type?.toLowerCase().includes(typeFilter.toLowerCase()))
        )
      );
    }
    if (sortBy === "rating") {
      result = [...result].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (sortBy === "available") {
      result = [...result].sort((a, b) => {
        const bAvail = b.evses?.flatMap(e => e.connectors || []).filter(c => c.status === "available").length || 0;
        const aAvail = a.evses?.flatMap(e => e.connectors || []).filter(c => c.status === "available").length || 0;
        return bAvail - aAvail;
      });
    }
    return result;
  }, [search, typeFilter, sortBy, dbStations, externalStations]);

  // Handle map pin clicks: select station and scroll list
  const handleMarkerClick = (stationId: string) => {
    setSelectedStationId(stationId);
    
    // Scroll the list to the selected item
    const el = itemRefs.current[stationId];
    if (el && listRef.current) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleBoundsChange = useCallback((swLat: number, swLng: number, neLat: number, neLng: number) => {
    setMapBounds({ swLat, swLng, neLat, neLng });
  }, []);

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-[1600px] mx-auto w-full overflow-hidden">
      
      {/* Top Header & Filter Bar */}
      <div className="bg-background border-b z-10 px-4 py-4 shrink-0">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Find Charging Stations</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Browse and filter stations near you</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 sm:min-w-[280px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, city, or address..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-10"
              />
            </div>
            <div className="flex gap-2">
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-[130px] h-10">
                  <SelectValue placeholder="Charger Type" />
                </SelectTrigger>
                <SelectContent>
                  {chargerTypes.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[130px] h-10">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="rating">Top Rated</SelectItem>
                  <SelectItem value="available">Most Available</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Layout */}
      {isLoadingTotal ? (
        <div className="flex items-center justify-center flex-1">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
          
          {/* Left Pane: Results List */}
          <div 
            ref={listRef}
            className="w-full lg:w-[42%] flex-shrink-0 border-r border-border overflow-y-auto bg-muted/10 p-4 custom-scrollbar"
          >
            <p className="text-sm text-muted-foreground mb-4 font-medium">{filtered.length} stations found</p>
            
            {filtered.length > 0 ? (
              <div className="flex flex-col gap-4">
                {filtered.map((station) => (
                  <div 
                    key={station.id} 
                    ref={(el) => (itemRefs.current[station.id] = el)}
                  >
                    <StationCard 
                      station={station} 
                      isSelected={selectedStationId === station.id}
                      isHovered={hoveredStationId === station.id}
                      onMouseEnter={() => setHoveredStationId(station.id)}
                      onMouseLeave={() => setHoveredStationId(null)}
                      onClick={() => setSelectedStationId(station.id)}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-20 bg-background rounded-xl border border-dashed">
                <MapPin className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                <h3 className="text-lg font-medium text-foreground">No stations found</h3>
                <p className="text-muted-foreground text-sm mt-1">Try adjusting your search or filters</p>
              </div>
            )}
          </div>

          {/* Right Pane: Sticky Interactive Map */}
          <div className="hidden lg:block lg:w-[58%] flex-1 relative bg-muted/20">
            {/* Wrapper ensures it takes full height of the parent flex container */}
            <div className="absolute inset-0">
              <StationMap 
                stations={filtered} 
                hoveredStationId={hoveredStationId}
                selectedStationId={selectedStationId}
                onMarkerHover={setHoveredStationId}
                onMarkerClick={handleMarkerClick}
                onBoundsChange={handleBoundsChange}
              />
            </div>
          </div>

          {/* Mobile Map Button Overlay (optional later, currently ignoring mobile specific complex views) */}
        </div>
      )}
      
      {/* Global CSS for hiding scrollbar visually but keeping functionality if desired */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgba(156, 163, 175, 0.5);
          border-radius: 20px;
        }
      `}</style>
    </div>
  );
};

export default Stations;
