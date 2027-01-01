import {
  type ChargingStation,
  type EVSE,
  type Connector,
} from "@/types/station";

// OpenChargeMap API Integration
// Requires VITE_OCM_API_KEY in .env
export async function fetchExternalStations(
  swLat: number | null = null,
  swLng: number | null = null,
  neLat: number | null = null,
  neLng: number | null = null,
  id?: string,
): Promise<ChargingStation[]> {
  // Use the API key from environment variables, or throw a helpful error if missing
  const apiKey = import.meta.env.VITE_OCM_API_KEY;

  if (!apiKey) {
    console.warn(
      "OpenChargeMap API key (VITE_OCM_API_KEY) is missing. External stations will not load.",
    );
    return [];
  }

  // If bounding box isn't provided, fallback to India generic bounding box
  const boundingbox = [swLat, swLng, neLat, neLng].every(Number.isFinite)
    ? `(${neLat},${swLng}),(${swLat},${neLng})`
    : `(37.6,68.7),(8.4,97.25)`;

  const url =
    `https://api.openchargemap.io/v3/poi/?output=json` +
    (id
      ? `&chargepointid=${encodeURIComponent(id)}`
      : `&boundingbox=${boundingbox}`) +
    `&opendata=true&maxresults=500` +
    `&verbose=false` +
    `&compact=false` +
    `&key=${encodeURIComponent(apiKey)}`;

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
      console.error(
        "OpenChargeMap API returned non-JSON. The API key might be missing or invalid.",
      );
      throw Error("Unexpected station response");
    }

    const data = await response.json();
    return (data as Point[])
      .filter(
        (p) =>
          ![150, 200, 210].includes(p.StatusTypeID) &&
          Number.isFinite(p.AddressInfo?.Latitude) &&
          Number.isFinite(p.AddressInfo?.Longitude),
      )
      .map(mapOCMToStation);
  } catch (error) {
    console.error(
      "Failed to fetch charging stations from OpenChargeMap:",
      error,
    );
    throw error;
  }
}

type Point = {
  ID: number;
  UUID?: string;
  AddressInfo: {
    Title?: string;
    AddressLine1?: string;
    AddressLine2?: string;
    Town?: string;
    StateOrProvince?: string;
    Country?: { Title: string };
    Postcode?: string;
    Latitude: number;
    Longitude: number;
  };
  Connections?: {
    ConnectionType?: { Title: string };
    CurrentType?: { Title: string };
    PowerKW?: number;
    Quantity?: number;
  }[];
  OperatorInfo?: { Title: string };
  DataProvider?: { Title: string };
  DateLastVerified?: string;
  StatusTypeID?: number;
  StatusType?: { Title: string };
  UsageTypeID?: number;
  UsageCost?: string;
  UsageType?: { IsAccessKeyRequired?: boolean; Title?: string };
  GeneralComments?: string;
};
export function mapOCMToStation(station: Point): ChargingStation {
  const addr = station.AddressInfo;
  const connections = station.Connections || [];

  const connectors: Connector[] = connections.map((conn, index) => ({
    id: `conn-ocm-${station.ID}-${index}`,
    evse_id: `evse-ocm-${station.ID}`,
    connector_no: index + 1,
    quantity: conn.Quantity,
    connector_type: conn.ConnectionType?.Title || "Unknown",
    power_kw: conn.PowerKW ?? null,
    current_type: conn.CurrentType?.Title?.includes("DC")
      ? "DC"
      : conn.CurrentType?.Title?.includes("AC")
        ? "AC"
        : null,
    status: "unknown",
    pricing_display: station.UsageCost || null,
    last_status_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }));

  const evses: EVSE[] = [
    {
      id: `evse-ocm-${station.ID}`,
      station_id: `ocm-${station.ID}`,
      external_evse_id: station.UUID,
      display_name: "Charging Unit",
      floor_level: null,
      parking_bay_label: null,
      status: "unknown",
      source_system: null,
      ocpp_charge_point_id: null,
      last_seen_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      connectors: connectors,
    },
  ];

  return {
    id: `ocm-${station.ID}`,
    organization_id: null,
    created_by: null,
    name: addr.Title || "Public Charging Station",
    address:
      [addr.AddressLine1, addr.AddressLine2].filter(Boolean).join(", ") ||
      "Unknown Address",
    city: addr.Town || "Unknown City",
    state: addr.StateOrProvince || null,
    district: null,
    taluka: null,
    country: addr.Country?.Title || "",
    pincode: addr.Postcode || null,
    lat: addr.Latitude,
    lng: addr.Longitude,
    access_type: [1, 4, 5, 7].includes(station.UsageTypeID)
      ? "public"
      : [2, 3, 6].includes(station.UsageTypeID)
        ? "private"
        : "restricted",
    network: station.OperatorInfo?.Title,
    accessLabel: station.UsageType?.Title || "Access unknown",
    checked: station.DateLastVerified?.slice(0, 10),
    operational: station.StatusType?.Title,
    provider: station.DataProvider?.Title,
    sourceUrl: "https://openchargemap.org/site/poi/details/" + station.ID,
    location_type: "other",
    source_type: "openchargemap",
    amenities: [],
    instructions: station.GeneralComments || null,
    is_published: true,
    is_active: ![30, 100].includes(station.StatusTypeID),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    evses: evses,
    image:
      "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=600&h=400&fit=crop",
    openHours: "Hours unknown",
  };
}
