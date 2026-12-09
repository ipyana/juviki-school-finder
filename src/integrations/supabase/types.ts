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
  public: {
    Tables: {
      applications: {
        Row: {
          address: string
          child_name: string
          class_applying: string
          created_at: string
          date_of_birth: string
          email: string | null
          gender: string
          id: string
          notes: string | null
          parent_name: string
          phone: string
          previous_school: string | null
          relationship: string
          school: string
        }
        ComputedFields: never
        Insert: {
          address: string
          child_name: string
          class_applying: string
          created_at?: string
          date_of_birth: string
          email?: string | null
          gender: string
          id?: string
          notes?: string | null
          parent_name: string
          phone: string
          previous_school?: string | null
          relationship: string
          school: string
        }
        Update: {
          address?: string
          child_name?: string
          class_applying?: string
          created_at?: string
          date_of_birth?: string
          email?: string | null
          gender?: string
          id?: string
          notes?: string | null
          parent_name?: string
          phone?: string
          previous_school?: string | null
          relationship?: string
          school?: string
        }
        Relationships: []
      }
      enquiries: {
        Row: {
          created_at: string
          email: string | null
          id: string
          message: string
          parent_name: string
          phone: string
          school: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          message: string
          parent_name: string
          phone: string
          school: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          message?: string
          parent_name?: string
          phone?: string
          school?: string
        }
        Relationships: []
      }
      fee_items: {
        Row: {
          amount: number
          created_at: string
          details_en: string
          details_sw: string
          id: string
          is_published: boolean
          label_en: string
          label_sw: string
          school: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          details_en?: string
          details_sw?: string
          id?: string
          is_published?: boolean
          label_en: string
          label_sw: string
          school: string
          sort_order?: number
        }
        Update: {
          amount?: number
          created_at?: string
          details_en?: string
          details_sw?: string
          id?: string
          is_published?: boolean
          label_en?: string
          label_sw?: string
          school?: string
          sort_order?: number
        }
        Relationships: []
      }
      gallery_photos: {
        Row: {
          caption_en: string
          caption_sw: string
          created_at: string
          id: string
          is_published: boolean
          school: string
          sort_order: number
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          caption_en?: string
          caption_sw?: string
          created_at?: string
          id?: string
          is_published?: boolean
          school: string
          sort_order?: number
          storage_path: string
        }
        Update: {
          caption_en?: string
          caption_sw?: string
          created_at?: string
          id?: string
          is_published?: boolean
          school?: string
          sort_order?: number
          storage_path?: string
        }
        Relationships: []
      }
      news_posts: {
        Row: {
          body_en: string
          body_sw: string
          created_at: string
          id: string
          is_published: boolean
          published_on: string
          school: string
          title_en: string
          title_sw: string
        }
        ComputedFields: never
        Insert: {
          body_en: string
          body_sw: string
          created_at?: string
          id?: string
          is_published?: boolean
          published_on?: string
          school: string
          title_en: string
          title_sw: string
        }
        Update: {
          body_en?: string
          body_sw?: string
          created_at?: string
          id?: string
          is_published?: boolean
          published_on?: string
          school?: string
          title_en?: string
          title_sw?: string
        }
        Relationships: []
      }
      school_content: {
        Row: {
          body_en: string
          body_sw: string
          id: string
          school: string
          section: string
          title_en: string
          title_sw: string
        }
        ComputedFields: never
        Insert: {
          body_en: string
          body_sw: string
          id?: string
          school: string
          section: string
          title_en: string
          title_sw: string
        }
        Update: {
          body_en?: string
          body_sw?: string
          id?: string
          school?: string
          section?: string
          title_en?: string
          title_sw?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin"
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
  public: {
    Enums: {
      app_role: ["admin"],
    },
  },
} as const
