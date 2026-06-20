import { type ChargingStation, type EVSE, type Connector } from "@/types/station";

const OVERPASS_API_URL = "https://overpass-api.de/api/interpreter";

// Query for charging stations in India (bounding box around India for a broad search)
// We limit to 100 to avoid overloading the browser map
const INDIA_BBOX = "8.4,68.7,37.6,97.25";

export async function fetchExternalStations(): Promise<ChargingStation[]> {
  try {
    // Overpass QL to find nodes with amenity=charging_station within the bounding box
    const query = `
      [out:json][timeout:25];
      node["amenity"="charging_station"](${INDIA_BBOX});
      out 100;
    `;

    const response = await fetch(OVERPASS_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: `data=${encodeURIComponent(query)}`,
    });

    if (!response.ok) {
      throw new Error(`Overpass API error: ${response.status}`);
    }

    const data = await response.json();
    return (data.elements || []).map(mapOSMNodeToStation);
  } catch (error) {
    console.error("Failed to fetch external stations from OSM:", error);
    return [];
  }
}

function mapOSMNodeToStation(node: any): ChargingStation {
  const tags = node.tags || {};
  
  // Try to determine connector types from OSM tags
  const connectors: Connector[] = [];
  
  if (tags["socket:type2"] || tags["socket:type2_combo"]) {
    connectors.push({
      id: `conn-${node.id}-1`,
      evse_id: `evse-${node.id}`,
      connector_no: 1,
      connector_type: tags["socket:type2_combo"] ? "CCS2" : "Type 2",
      power_kw: parseFloat(tags["socket:type2:output"] || tags["capacity"] || "22"),
      current_type: tags["socket:type2_combo"] ? "DC" : "AC",
      status: "unknown",
      pricing_display: tags["fee"] === "yes" ? "Paid" : "Free",
      last_status_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  // If no specific sockets found, add a generic one based on generic capacity tag
  if (connectors.length === 0) {
    connectors.push({
      id: `conn-${node.id}-gen`,
      evse_id: `evse-${node.id}`,
      connector_no: 1,
      connector_type: "Unknown / Variable",
      power_kw: parseFloat(tags["capacity"] || "11"),
      current_type: "AC",
      status: "unknown",
      pricing_display: tags["fee"] === "yes" ? "Paid" : "Unknown",
      last_status_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  const evses: EVSE[] = [
    {
      id: `evse-${node.id}`,
      station_id: `osm-${node.id}`,
      external_evse_id: node.id.toString(),
      display_name: "Charger Point 1",
      floor_level: null,
      parking_bay_label: null,
      status: "unknown",
      source_system: "partner_api",
      ocpp_charge_point_id: null,
      last_seen_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      connectors: connectors,
    }
  ];

  return {
    id: `osm-${node.id}`,
    organization_id: null,
    created_by: null,
    name: tags.name || tags.operator || "Public Charging Station",
    address: [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(" ") || "Unknown Address",
    city: tags["addr:city"] || "Unknown City",
    state: tags["addr:state"] || null,
    district: tags["addr:district"] || null,
    taluka: null,
    country: tags["addr:country"] || "India",
    pincode: tags["addr:postcode"] || null,
    lat: node.lat,
    lng: node.lon,
    access_type: tags.access === "private" ? "private" : "public",
    location_type: "other",
    source_type: "partner_api",
    amenities: [],
    instructions: tags.description || null,
    is_published: true,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    evses: evses,
    // UI specific
    rating: tags.rating ? parseFloat(tags.rating) : 4.5,
    reviewCount: Math.floor(Math.random() * 50) + 1,
    image: "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=600&h=400&fit=crop",
    openHours: tags.opening_hours || "24/7",
  };
}
