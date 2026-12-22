export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      clinic_staff: {
        Row: {
          clinic_id: string
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          clinic_id: string
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        Update: {
          clinic_id?: string
          role?: Database["public"]["Enums"]["staff_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinic_staff_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
      clinics: {
        Row: {
          address: string | null
          closes_at: string
          created_at: string
          default_consult_minutes: number
          id: string
          name: string
          opens_at: string
          queue_paused: boolean
          queue_version: number
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          closes_at?: string
          created_at?: string
          default_consult_minutes?: number
          id?: string
          name: string
          opens_at?: string
          queue_paused?: boolean
          queue_version?: number
        }
        Update: {
          address?: string | null
          closes_at?: string
          created_at?: string
          default_consult_minutes?: number
          id?: string
          name?: string
          opens_at?: string
          queue_paused?: boolean
          queue_version?: number
        }
        Relationships: []
      }
      patients: {
        Row: {
          auth_user_id: string | null
          created_at: string
          created_by: string | null
          dob: string | null
          gender: string | null
          id: string
          name: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          created_at?: string
          created_by?: string | null
          dob?: string | null
          gender?: string | null
          id?: string
          name: string
          phone?: string | null
        }
        Update: {
          auth_user_id?: string | null
          created_at?: string
          created_by?: string | null
          dob?: string | null
          gender?: string | null
          id?: string
          name?: string
          phone?: string | null
        }
        Relationships: []
      }
      tokens: {
        Row: {
          called_at: string | null
          called_by: string | null
          checked_in_at: string | null
          clinic_id: string
          created_at: string
          id: string
          patient_id: string
          queue_key: string | null
          slot_time: string | null
          status: Database["public"]["Enums"]["token_status"]
          token_date: string
          token_no: number
          type: Database["public"]["Enums"]["token_type"]
        }
        ComputedFields: never
        Insert: {
          called_at?: string | null
          called_by?: string | null
          checked_in_at?: string | null
          clinic_id: string
          created_at?: string
          id?: string
          patient_id: string
          queue_key?: never
          slot_time?: string | null
          status?: Database["public"]["Enums"]["token_status"]
          token_date?: string
          token_no: number
          type: Database["public"]["Enums"]["token_type"]
        }
        Update: {
          called_at?: string | null
          called_by?: string | null
          checked_in_at?: string | null
          clinic_id?: string
          created_at?: string
          id?: string
          patient_id?: string
          queue_key?: never
          slot_time?: string | null
          status?: Database["public"]["Enums"]["token_status"]
          token_date?: string
          token_no?: number
          type?: Database["public"]["Enums"]["token_type"]
        }
        Relationships: [
          {
            foreignKeyName: "tokens_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tokens_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      visits: {
        Row: {
          clinic_id: string
          doctor_id: string
          duration_min: number | null
          ended_at: string | null
          id: string
          notes: string | null
          patient_id: string
          started_at: string
          token_id: string
        }
        ComputedFields: never
        Insert: {
          clinic_id: string
          doctor_id: string
          duration_min?: never
          ended_at?: string | null
          id?: string
          notes?: string | null
          patient_id: string
          started_at?: string
          token_id: string
        }
        Update: {
          clinic_id?: string
          doctor_id?: string
          duration_min?: never
          ended_at?: string | null
          id?: string
          notes?: string | null
          patient_id?: string
          started_at?: string
          token_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "visits_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: true
            referencedRelation: "tokens"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      clinic_avg_consult_minutes: {
        Args: { p_clinic_id: string }
        Returns: number
      }
      create_token: {
        Args: {
          _clinic_id: string
          _patient_id?: string
          _slot_time?: string
          _type?: Database["public"]["Enums"]["token_type"]
        }
        Returns: {
          called_at: string | null
          called_by: string | null
          checked_in_at: string | null
          clinic_id: string
          created_at: string
          id: string
          patient_id: string
          queue_key: string | null
          slot_time: string | null
          status: Database["public"]["Enums"]["token_status"]
          token_date: string
          token_no: number
          type: Database["public"]["Enums"]["token_type"]
        }
        SetofOptions: {
          from: "*"
          to: "tokens"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      doctor_call_next: {
        Args: { _clinic_id: string }
        Returns: {
          called_at: string | null
          called_by: string | null
          checked_in_at: string | null
          clinic_id: string
          created_at: string
          id: string
          patient_id: string
          queue_key: string | null
          slot_time: string | null
          status: Database["public"]["Enums"]["token_status"]
          token_date: string
          token_no: number
          type: Database["public"]["Enums"]["token_type"]
        }
        SetofOptions: {
          from: "*"
          to: "tokens"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      doctor_set_break: {
        Args: { _clinic_id: string; _paused: boolean }
        Returns: {
          address: string | null
          closes_at: string
          created_at: string
          default_consult_minutes: number
          id: string
          name: string
          opens_at: string
          queue_paused: boolean
          queue_version: number
        }
        SetofOptions: {
          from: "*"
          to: "clinics"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      doctor_update_token: {
        Args: { _action: string; _notes?: string; _token_id: string }
        Returns: {
          called_at: string | null
          called_by: string | null
          checked_in_at: string | null
          clinic_id: string
          created_at: string
          id: string
          patient_id: string
          queue_key: string | null
          slot_time: string | null
          status: Database["public"]["Enums"]["token_status"]
          token_date: string
          token_no: number
          type: Database["public"]["Enums"]["token_type"]
        }
        SetofOptions: {
          from: "*"
          to: "tokens"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_available_slots: {
        Args: { _clinic_id: string }
        Returns: {
          slot: string
        }[]
      }
      is_clinic_doctor: { Args: { _clinic_id: string }; Returns: boolean }
      is_clinic_staff: { Args: { _clinic_id: string }; Returns: boolean }
      is_receptionist: { Args: Record<PropertyKey, never>; Returns: boolean }
      my_patient_id: { Args: Record<PropertyKey, never>; Returns: string }
      patient_cancel_token: {
        Args: { _token_id: string }
        Returns: {
          called_at: string | null
          called_by: string | null
          checked_in_at: string | null
          clinic_id: string
          created_at: string
          id: string
          patient_id: string
          queue_key: string | null
          slot_time: string | null
          status: Database["public"]["Enums"]["token_status"]
          token_date: string
          token_no: number
          type: Database["public"]["Enums"]["token_type"]
        }
        SetofOptions: {
          from: "*"
          to: "tokens"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      patient_queue_info: {
        Args: { p_token_id: string }
        Returns: {
          avg_minutes: number
          est_minutes: number
          people_ahead: number
        }[]
      }
      public_queue_board: { Args: { p_clinic_id: string }; Returns: Json }
      reception_update_token: {
        Args: { _action: string; _token_id: string }
        Returns: {
          called_at: string | null
          called_by: string | null
          checked_in_at: string | null
          clinic_id: string
          created_at: string
          id: string
          patient_id: string
          queue_key: string | null
          slot_time: string | null
          status: Database["public"]["Enums"]["token_status"]
          token_date: string
          token_no: number
          type: Database["public"]["Enums"]["token_type"]
        }
        SetofOptions: {
          from: "*"
          to: "tokens"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      staff_role: "receptionist" | "doctor"
      token_status:
        | "waiting"
        | "called"
        | "in_consult"
        | "done"
        | "no_show"
        | "cancelled"
      token_type: "walk_in" | "booked"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      staff_role: ["receptionist", "doctor"],
      token_status: [
        "waiting",
        "called",
        "in_consult",
        "done",
        "no_show",
        "cancelled",
      ],
      token_type: ["walk_in", "booked"],
    },
  },
} as const
