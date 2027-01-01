export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

type Table<T>={Row:T;Insert:Partial<T>;Update:Partial<T>;Relationships:[]}
export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
 sessions_ev:Table<{id:number;user_id:string;started:string;ended:string;meter_start:number;meter_stop:number;amount:number;paid:boolean;refunded:boolean;invoice:string}>
 memberships:Table<{user_id:string;active:boolean}>
      notifications:Table<{user_id:string;id:string;message:string;created_at:string}>
      inquiries:Table<{id:string;name:string;email:string;subject:string;message:string;created_at:string}>
      favorites:Table<{station_id:string;user_id:string;label:string}>
      settings:Table<{id:number;platform:string;support:string}>
      reservations:Table<{id:string;connector_id:string;user_id:string;starts:string;ends:string;cancelled:boolean}>
      audit_log:Table<{id:number;entity:string;operation:string;actor:string;created_at:string;details:Json}>
      application_documents: {
        Row: {
          created_at: string
          document_type: Database["public"]["Enums"]["document_type"]
          enterprise_request_id: string | null
          file_path: string
          host_application_id: string | null
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          document_type: Database["public"]["Enums"]["document_type"]
          enterprise_request_id?: string | null
          file_path: string
          host_application_id?: string | null
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          document_type?: Database["public"]["Enums"]["document_type"]
          enterprise_request_id?: string | null
          file_path?: string
          host_application_id?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "application_documents_enterprise_request_id_fkey"
            columns: ["enterprise_request_id"]
            isOneToOne: false
            referencedRelation: "enterprise_onboarding_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "application_documents_host_application_id_fkey"
            columns: ["host_application_id"]
            isOneToOne: false
            referencedRelation: "host_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      charger_devices: {
        Row: {
          charge_point_id: string
          connectivity_status: string
          created_at: string
          firmware_version: string | null
          id: string
          integration_type: Database["public"]["Enums"]["integration_type"]
          last_heartbeat_at: string | null
          model: string | null
          organization_id: string | null
          protocol_version:
            | Database["public"]["Enums"]["protocol_version"]
            | null
          station_id: string | null
          updated_at: string
          vendor_name: string | null
        }
        Insert: {
          charge_point_id: string
          connectivity_status?: string
          created_at?: string
          firmware_version?: string | null
          id?: string
          integration_type?: Database["public"]["Enums"]["integration_type"]
          last_heartbeat_at?: string | null
          model?: string | null
          organization_id?: string | null
          protocol_version?:
            | Database["public"]["Enums"]["protocol_version"]
            | null
          station_id?: string | null
          updated_at?: string
          vendor_name?: string | null
        }
        Update: {
          charge_point_id?: string
          connectivity_status?: string
          created_at?: string
          firmware_version?: string | null
          id?: string
          integration_type?: Database["public"]["Enums"]["integration_type"]
          last_heartbeat_at?: string | null
          model?: string | null
          organization_id?: string | null
          protocol_version?:
            | Database["public"]["Enums"]["protocol_version"]
            | null
          station_id?: string | null
          updated_at?: string
          vendor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "charger_devices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "operator_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "charger_devices_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      connector_status_events: {
        Row: {
          connector_id: string
          error_code: string | null
          id: string
          observed_at: string
          raw_payload: Json | null
          source: Database["public"]["Enums"]["integration_type"]
          status: Database["public"]["Enums"]["connector_status"]
          vendor_error_code: string | null
        }
        Insert: {
          connector_id: string
          error_code?: string | null
          id?: string
          observed_at?: string
          raw_payload?: Json | null
          source?: Database["public"]["Enums"]["integration_type"]
          status: Database["public"]["Enums"]["connector_status"]
          vendor_error_code?: string | null
        }
        Update: {
          connector_id?: string
          error_code?: string | null
          id?: string
          observed_at?: string
          raw_payload?: Json | null
          source?: Database["public"]["Enums"]["integration_type"]
          status?: Database["public"]["Enums"]["connector_status"]
          vendor_error_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "connector_status_events_connector_id_fkey"
            columns: ["connector_id"]
            isOneToOne: false
            referencedRelation: "connectors"
            referencedColumns: ["id"]
          },
        ]
      }
      connectors: {
        Row: {
          connector_no: number | null
          connector_type: string
          created_at: string
          current_type: Database["public"]["Enums"]["current_type"] | null
          evse_id: string
          id: string
          last_status_at: string | null
          power_kw: number | null
          pricing_display: string | null
          status: Database["public"]["Enums"]["connector_status"]
          updated_at: string
        }
        Insert: {
          connector_no?: number | null
          connector_type: string
          created_at?: string
          current_type?: Database["public"]["Enums"]["current_type"] | null
          evse_id: string
          id?: string
          last_status_at?: string | null
          power_kw?: number | null
          pricing_display?: string | null
          status?: Database["public"]["Enums"]["connector_status"]
          updated_at?: string
        }
        Update: {
          connector_no?: number | null
          connector_type?: string
          created_at?: string
          current_type?: Database["public"]["Enums"]["current_type"] | null
          evse_id?: string
          id?: string
          last_status_at?: string | null
          power_kw?: number | null
          pricing_display?: string | null
          status?: Database["public"]["Enums"]["connector_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "connectors_evse_id_fkey"
            columns: ["evse_id"]
            isOneToOne: false
            referencedRelation: "evses"
            referencedColumns: ["id"]
          },
        ]
      }
      enterprise_onboarding_requests: {
        Row: {
          backend_provider: string | null
          business_type: string
          charger_count: number | null
          contact_email: string | null
          contact_name: string
          contact_phone: string | null
          created_at: string
          id: string
          integration_type: Database["public"]["Enums"]["integration_type"]
          notes: string | null
          organization_id: string | null
          organization_name: string
          protocol_version:
            | Database["public"]["Enums"]["protocol_version"]
            | null
          review_notes?: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          site_count: number | null
          status: Database["public"]["Enums"]["enterprise_onboarding_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          backend_provider?: string | null
          business_type: string
          charger_count?: number | null
          contact_email?: string | null
          contact_name: string
          contact_phone?: string | null
          created_at?: string
          id?: string
          integration_type?: Database["public"]["Enums"]["integration_type"]
          notes?: string | null
          organization_id?: string | null
          organization_name: string
          protocol_version?:
            | Database["public"]["Enums"]["protocol_version"]
            | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          site_count?: number | null
          status?: Database["public"]["Enums"]["enterprise_onboarding_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          backend_provider?: string | null
          business_type?: string
          charger_count?: number | null
          contact_email?: string | null
          contact_name?: string
          contact_phone?: string | null
          created_at?: string
          id?: string
          integration_type?: Database["public"]["Enums"]["integration_type"]
          notes?: string | null
          organization_id?: string | null
          organization_name?: string
          protocol_version?:
            | Database["public"]["Enums"]["protocol_version"]
            | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          site_count?: number | null
          status?: Database["public"]["Enums"]["enterprise_onboarding_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enterprise_onboarding_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "operator_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      evses: {
        Row: {
          created_at: string
          display_name: string | null
          external_evse_id: string | null
          floor_level: string | null
          id: string
          last_seen_at: string | null
          ocpp_charge_point_id: string | null
          parking_bay_label: string | null
          source_system: Database["public"]["Enums"]["integration_type"] | null
          station_id: string
          status: Database["public"]["Enums"]["evse_status"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          external_evse_id?: string | null
          floor_level?: string | null
          id?: string
          last_seen_at?: string | null
          ocpp_charge_point_id?: string | null
          parking_bay_label?: string | null
          source_system?: Database["public"]["Enums"]["integration_type"] | null
          station_id: string
          status?: Database["public"]["Enums"]["evse_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          external_evse_id?: string | null
          floor_level?: string | null
          id?: string
          last_seen_at?: string | null
          ocpp_charge_point_id?: string | null
          parking_bay_label?: string | null
          source_system?: Database["public"]["Enums"]["integration_type"] | null
          station_id?: string
          status?: Database["public"]["Enums"]["evse_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evses_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      host_applications: {
        Row: {
          district?: string | null
          taluka?: string | null
          latitude?: number | null
          longitude?: number | null
          document_path?: string | null
          address: string
          amenities: string[] | null
          city: string
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          electricity_connection_type: string | null
          expected_daily_traffic: number | null
          feasibility_score: number | null
          highway_access: boolean | null
          id: string
          land_area_sqft: number | null
          next_step: string | null
          notes: string | null
          organization_id: string | null
          parking_slots: number | null
          pincode: string | null
          power_availability: string | null
          property_type: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          sanctioned_load_kw: number | null
          site_name: string | null
          state: string
          status: Database["public"]["Enums"]["host_application_status"]
          transformer_available: boolean | null
          updated_at: string
          user_id: string
        }
        Insert: {
          district?: string | null
          taluka?: string | null
          latitude?: number | null
          longitude?: number | null
          document_path?: string | null
          address: string
          amenities?: string[] | null
          city: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          electricity_connection_type?: string | null
          expected_daily_traffic?: number | null
          feasibility_score?: number | null
          highway_access?: boolean | null
          id?: string
          land_area_sqft?: number | null
          next_step?: string | null
          notes?: string | null
          organization_id?: string | null
          parking_slots?: number | null
          pincode?: string | null
          power_availability?: string | null
          property_type: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sanctioned_load_kw?: number | null
          site_name?: string | null
          state: string
          status?: Database["public"]["Enums"]["host_application_status"]
          transformer_available?: boolean | null
          updated_at?: string
          user_id: string
        }
        Update: {
          district?: string | null
          taluka?: string | null
          latitude?: number | null
          longitude?: number | null
          document_path?: string | null
          address?: string
          amenities?: string[] | null
          city?: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          electricity_connection_type?: string | null
          expected_daily_traffic?: number | null
          feasibility_score?: number | null
          highway_access?: boolean | null
          id?: string
          land_area_sqft?: number | null
          next_step?: string | null
          notes?: string | null
          organization_id?: string | null
          parking_slots?: number | null
          pincode?: string | null
          power_availability?: string | null
          property_type?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sanctioned_load_kw?: number | null
          site_name?: string | null
          state?: string
          status?: Database["public"]["Enums"]["host_application_status"]
          transformer_available?: boolean | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "host_applications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "operator_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      operator_organizations: {
        Row: {
          address: string | null
          city: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          country: string
          created_at: string
          id: string
          is_verified: boolean
          name: string
          org_type: Database["public"]["Enums"]["organization_type"]
          owner_user_id: string | null
          state: string | null
          updated_at: string
          website_url: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          country?: string
          created_at?: string
          id?: string
          is_verified?: boolean
          name: string
          org_type: Database["public"]["Enums"]["organization_type"]
          owner_user_id?: string | null
          state?: string | null
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          country?: string
          created_at?: string
          id?: string
          is_verified?: boolean
          name?: string
          org_type?: Database["public"]["Enums"]["organization_type"]
          owner_user_id?: string | null
          state?: string | null
          updated_at?: string
          website_url?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          city: string | null
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          state: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          city?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          state?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          city?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          state?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      station_reports: {
        Row: {
          created_at: string
          description: string | null
          id: string
          issue_type: Database["public"]["Enums"]["report_issue_type"]
          station_id: string
          status: Database["public"]["Enums"]["report_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          issue_type: Database["public"]["Enums"]["report_issue_type"]
          station_id: string
          status?: Database["public"]["Enums"]["report_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          issue_type?: Database["public"]["Enums"]["report_issue_type"]
          station_id?: string
          status?: Database["public"]["Enums"]["report_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "station_reports_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      station_reviews: {
        Row: {
          created_at: string
          id: string
          rating: number
          review_text: string | null
          station_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          rating: number
          review_text?: string | null
          station_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          rating?: number
          review_text?: string | null
          station_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "station_reviews_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      stations: {
        Row: {
          district?: string | null
          taluka?: string | null
          opening_hours?: string | null
          access_type: Database["public"]["Enums"]["station_access_type"]
          address: string
          amenities: string[] | null
          city: string
          country: string
          created_at: string
          created_by: string | null
          id: string
          instructions: string | null
          is_active: boolean
          is_published: boolean
          lat: number
          lng: number
          location_type: Database["public"]["Enums"]["station_location_type"]
          name: string
          organization_id: string | null
          pincode: string | null
          source_type: Database["public"]["Enums"]["station_source_type"]
          state: string | null
          updated_at: string
        }
        Insert: {
          district?: string | null
          taluka?: string | null
          opening_hours?: string | null
          access_type?: Database["public"]["Enums"]["station_access_type"]
          address: string
          amenities?: string[] | null
          city: string
          country?: string
          created_at?: string
          created_by?: string | null
          id?: string
          instructions?: string | null
          is_active?: boolean
          is_published?: boolean
          lat: number
          lng: number
          location_type?: Database["public"]["Enums"]["station_location_type"]
          name: string
          organization_id?: string | null
          pincode?: string | null
          source_type?: Database["public"]["Enums"]["station_source_type"]
          state?: string | null
          updated_at?: string
        }
        Update: {
          district?: string | null
          taluka?: string | null
          opening_hours?: string | null
          access_type?: Database["public"]["Enums"]["station_access_type"]
          address?: string
          amenities?: string[] | null
          city?: string
          country?: string
          created_at?: string
          created_by?: string | null
          id?: string
          instructions?: string | null
          is_active?: boolean
          is_published?: boolean
          lat?: number
          lng?: number
          location_type?: Database["public"]["Enums"]["station_location_type"]
          name?: string
          organization_id?: string | null
          pincode?: string | null
          source_type?: Database["public"]["Enums"]["station_source_type"]
          state?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "operator_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      busy_until:{Args:{port:string};Returns:string|null}
      wait_minutes:{Args:{port:string};Returns:number|null}
 performance:{Args:Record<never,never>;Returns:{site:string;visits:number;kwh:number;revenue:number;commission:number;faults:number}[]}
      reserve:{Args:{port:string;at_time:string;minutes:number};Returns:string}
      cancel_slot:{Args:{slot:string};Returns:undefined}
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      user_owns_evse: {
        Args: { _evse_id: string; _user_id: string }
        Returns: boolean
      }
      user_owns_organization: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      user_owns_station: {
        Args: { _station_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "driver" | "host" | "operator" | "admin"
      connector_status:
        | "available"
        | "preparing"
        | "charging"
        | "occupied"
        | "suspended_ev"
        | "suspended_evse"
        | "finishing"
        | "reserved"
        | "unavailable"
        | "faulted"
        | "unknown"
      current_type: "AC" | "DC"
      document_type:
        | "identity_proof"
        | "ownership_proof"
        | "electricity_bill"
        | "site_photo"
        | "layout_plan"
        | "business_document"
        | "other"
      enterprise_onboarding_status:
        | "draft"
        | "submitted"
        | "technical_review"
        | "integration_pending"
        | "metadata_validation"
        | "approved"
        | "live"
        | "rejected"
      evse_status:
        | "available"
        | "occupied"
        | "charging"
        | "unavailable"
        | "faulted"
        | "unknown"
      host_application_status:
        | "draft"
        | "submitted"
        | "under_review"
        | "site_survey"
        | "feasible"
        | "approved"
        | "rejected"
        | "installed"
        | "activated"
      integration_type: "manual" | "ocpp" | "ocpi" | "partner_api"
      organization_type:
        | "individual_host"
        | "hotel"
        | "petrol_pump"
        | "restaurant"
        | "mall"
        | "parking_operator"
        | "commercial_property"
        | "fleet"
        | "cpo"
        | "other"
      protocol_version:
        | "ocpp_1_6"
        | "ocpp_2_0_1"
        | "ocpi_2_1_1"
        | "ocpi_2_2_1"
        | "other"
      report_issue_type:
        | "offline"
        | "damaged"
        | "incorrect_location"
        | "blocked_access"
        | "occupied"
        | "pricing_issue"
        | "other"
      report_status: "open" | "resolved" | "dismissed"
      station_access_type: "public" | "private" | "restricted"
      station_location_type:
        | "hotel"
        | "petrol_pump"
        | "restaurant"
        | "mall"
        | "parking"
        | "commercial_property"
        | "fleet_depot"
        | "residential"
        | "highway_stop"
        | "other"
      station_source_type: "manual" | "ocpp" | "ocpi" | "partner_api"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["driver", "host", "operator", "admin"],
      connector_status: [
        "available",
        "preparing",
        "charging",
        "occupied",
        "suspended_ev",
        "suspended_evse",
        "finishing",
        "reserved",
        "unavailable",
        "faulted",
        "unknown",
      ],
      current_type: ["AC", "DC"],
      document_type: [
        "identity_proof",
        "ownership_proof",
        "electricity_bill",
        "site_photo",
        "layout_plan",
        "business_document",
        "other",
      ],
      enterprise_onboarding_status: [
        "draft",
        "submitted",
        "technical_review",
        "integration_pending",
        "metadata_validation",
        "approved",
        "live",
        "rejected",
      ],
      evse_status: [
        "available",
        "occupied",
        "charging",
        "unavailable",
        "faulted",
        "unknown",
      ],
      host_application_status: [
        "draft",
        "submitted",
        "under_review",
        "site_survey",
        "feasible",
        "approved",
        "rejected",
        "installed",
        "activated",
      ],
      integration_type: ["manual", "ocpp", "ocpi", "partner_api"],
      organization_type: [
        "individual_host",
        "hotel",
        "petrol_pump",
        "restaurant",
        "mall",
        "parking_operator",
        "commercial_property",
        "fleet",
        "cpo",
        "other",
      ],
      protocol_version: [
        "ocpp_1_6",
        "ocpp_2_0_1",
        "ocpi_2_1_1",
        "ocpi_2_2_1",
        "other",
      ],
      report_issue_type: [
        "offline",
        "damaged",
        "incorrect_location",
        "blocked_access",
        "occupied",
        "pricing_issue",
        "other",
      ],
      report_status: ["open", "resolved", "dismissed"],
      station_access_type: ["public", "private", "restricted"],
      station_location_type: [
        "hotel",
        "petrol_pump",
        "restaurant",
        "mall",
        "parking",
        "commercial_property",
        "fleet_depot",
        "residential",
        "highway_stop",
        "other",
      ],
      station_source_type: ["manual", "ocpp", "ocpi", "partner_api"],
    },
  },
} as const
