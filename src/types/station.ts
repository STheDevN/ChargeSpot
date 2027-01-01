import { Database } from "@/integrations/supabase/types";

type StationRow = Database["public"]["Tables"]["stations"]["Row"];
type EVSERow = Database["public"]["Tables"]["evses"]["Row"];
type ConnectorRow = Database["public"]["Tables"]["connectors"]["Row"];

export type Connector = ConnectorRow & { quantity?: number };

export interface EVSE extends EVSERow {
  connectors: Connector[];
}

export interface ChargingStation extends Omit<StationRow, "source_type"> {
  evses: EVSE[];
  source_type: StationRow["source_type"] | "openchargemap" | "openstreetmap";
  network?: string;
  provider?: string;
  checked?: string;
  accessLabel?: string;
  operational?: string;
  sourceUrl?: string;
  rating?: number;
  reviewCount?: number;
  image?: string;
  openHours?: string;
}
