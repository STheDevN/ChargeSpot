import { type ChargingStation, type EVSE, type Connector } from "@/types/station";

// OpenChargeMap API Integration
// Requires VITE_OCM_API_KEY in .env
export async function fetchExternalStations(
  swLat: number | null = null,
  swLng: number | null = null,
  neLat: number | null = null,
  neLng: number | null = null
): Promise<ChargingStation[]> {
  // Use the API key from environment variables, or throw a helpful error if missing
  const apiKey = import.meta.env.VITE_OCM_API_KEY;
  
  if (!apiKey) {
    console.warn("OpenChargeMap API key (VITE_OCM_API_KEY) is missing. External stations will not load.");
    return [];
  }

  // If bounding box isn't provided, fallback to India generic bounding box
  const boundingbox = (swLat && swLng && neLat && neLng)
    ? `(${neLat},${swLng}),(${swLat},${neLng})`
    : `(37.6,68.7),(8.4,97.25)`;

  const url = `https://api.openchargemap.io/v3/poi/?output=json` +
    `&boundingbox=${boundingbox}` +
    `&maxresults=500` +
    `&verbose=false` +
    `&compact=true` + // Use compact to reduce payload size
    `&key=${apiKey}`;

  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      if (response.status === 403) {
        console.error("OpenChargeMap API key is invalid or restricted.");
      }
      throw new Error(`OpenChargeMap API error: ${response.status}`);
    }

    const contentType = response.headers.get("content-type");
    if (!contentType || !contentType.includes("application/json")) {
       console.error("OpenChargeMap API returned non-JSON. The API key might be missing or invalid.");
       return [];
    }

    const data = await response.json();
    return (data || []).map(mapOCMToStation);
  } catch (error) {
    console.error("Failed to fetch charging stations from OpenChargeMap:", error);
    return [];
  }
}

function mapOCMToStation(station: any): ChargingStation {
  const addr = station.AddressInfo || {};
  const connections = station.Connections || [];

  const connectors: Connector[] = connections.map((conn: any, index: number) => ({
    id: `conn-ocm-${station.ID}-${index}`,
    evse_id: `evse-ocm-${station.ID}`,
    connector_no: index + 1,
    connector_type: conn.ConnectionType?.Title || "Unknown",
    power_kw: conn.PowerKW || 22,
    current_type: conn.CurrentType?.Title?.includes("DC") ? "DC" : "AC",
    status: "unknown",
    pricing_display: station.UsageCost || "Unknown",
    last_status_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }));

  // If no connections are listed, add a generic fallback
  if (connectors.length === 0) {
    connectors.push({
      id: `conn-ocm-${station.ID}-gen`,
      evse_id: `evse-ocm-${station.ID}`,
      connector_no: 1,
      connector_type: "Unknown / Variable",
      power_kw: 22,
      current_type: "AC",
      status: "unknown",
      pricing_display: "Unknown",
      last_status_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  const evses: EVSE[] = [
    {
      id: `evse-ocm-${station.ID}`,
      station_id: `ocm-${station.ID}`,
      external_evse_id: station.UUID,
      display_name: "Charging Unit",
      floor_level: null,
      parking_bay_label: null,
      status: "unknown",
      source_system: "openchargemap",
      ocpp_charge_point_id: null,
      last_seen_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      connectors: connectors,
    }
  ];

  return {
    id: `ocm-${station.ID}`,
    organization_id: null,
    created_by: null,
    name: addr.Title || "Public Charging Station",
    address: [addr.AddressLine1, addr.AddressLine2].filter(Boolean).join(", ") || "Unknown Address",
    city: addr.Town || "Unknown City",
    state: addr.StateOrProvince || null,
    district: null,
    taluka: null,
    country: addr.Country?.Title || "India",
    pincode: addr.Postcode || null,
    lat: addr.Latitude,
    lng: addr.Longitude,
    access_type: station.UsageType?.IsAccessKeyRequired ? "private" : "public",
    location_type: "other",
    source_type: "openchargemap",
    amenities: [],
    instructions: station.GeneralComments || null,
    is_published: true,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    evses: evses,
    // UI specific mock fields for visual consistency
    rating: 4.5,
    reviewCount: Math.floor(Math.random() * 50) + 1,
    image: "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=600&h=400&fit=crop",
    openHours: "24/7",
  };
}
