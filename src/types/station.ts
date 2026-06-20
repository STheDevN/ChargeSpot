import { Database } from "@/integrations/supabase/types";

type StationRow = Database["public"]["Tables"]["stations"]["Row"];
type EVSERow = Database["public"]["Tables"]["evses"]["Row"];
type ConnectorRow = Database["public"]["Tables"]["connectors"]["Row"];

export interface Connector extends ConnectorRow {}

export interface EVSE extends EVSERow {
  connectors: Connector[];
}

export interface ChargingStation extends StationRow {
  evses: EVSE[];
  // Additional UI fields for mocked/presentation purposes
  rating?: number;
  reviewCount?: number;
  image?: string;
  openHours?: string;
}
