export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      conversations: {
        Row: {
          actor: string;
          created_at: string;
          id: string;
          restaurant_id: string;
          session_id: string | null;
          table_id: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          actor: string;
          created_at?: string;
          id?: string;
          restaurant_id: string;
          session_id?: string | null;
          table_id?: string | null;
          user_id?: string | null;
        };
        Update: {
          actor?: string;
          created_at?: string;
          id?: string;
          restaurant_id?: string;
          session_id?: string | null;
          table_id?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "conversations_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "table_sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_table_id_fkey";
            columns: ["table_id"];
            isOneToOne: false;
            referencedRelation: "dining_tables";
            referencedColumns: ["id"];
          },
        ];
      };
      dining_tables: {
        Row: {
          height: number;
          id: string;
          is_active: boolean;
          number: number;
          pos_x: number;
          pos_y: number;
          qr_token: string;
          restaurant_id: string;
          seats: number;
          width: number;
        };
        ComputedFields: never;
        Insert: {
          height?: number;
          id?: string;
          is_active?: boolean;
          number: number;
          pos_x?: number;
          pos_y?: number;
          qr_token?: string;
          restaurant_id: string;
          seats?: number;
          width?: number;
        };
        Update: {
          height?: number;
          id?: string;
          is_active?: boolean;
          number?: number;
          pos_x?: number;
          pos_y?: number;
          qr_token?: string;
          restaurant_id?: string;
          seats?: number;
          width?: number;
        };
        Relationships: [
          {
            foreignKeyName: "dining_tables_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      knowledge_chunks: {
        Row: {
          content: string;
          created_at: string;
          embedding: string | null;
          id: string;
          metadata: NonNullable<Json>;
          restaurant_id: string;
          source: string;
        };
        ComputedFields: never;
        Insert: {
          content: string;
          created_at?: string;
          embedding?: string | null;
          id?: string;
          metadata?: NonNullable<Json>;
          restaurant_id: string;
          source: string;
        };
        Update: {
          content?: string;
          created_at?: string;
          embedding?: string | null;
          id?: string;
          metadata?: NonNullable<Json>;
          restaurant_id?: string;
          source?: string;
        };
        Relationships: [
          {
            foreignKeyName: "knowledge_chunks_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      menu_categories: {
        Row: {
          id: string;
          name: string;
          restaurant_id: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          name: string;
          restaurant_id: string;
          sort_order?: number;
        };
        Update: {
          id?: string;
          name?: string;
          restaurant_id?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "menu_categories_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      menu_items: {
        Row: {
          allergens: string[];
          category_id: string | null;
          created_at: string;
          description: string;
          id: string;
          image_url: string | null;
          ingredients: string[];
          is_available: boolean;
          name: string;
          price: number;
          restaurant_id: string;
        };
        ComputedFields: never;
        Insert: {
          allergens?: string[];
          category_id?: string | null;
          created_at?: string;
          description?: string;
          id?: string;
          image_url?: string | null;
          ingredients?: string[];
          is_available?: boolean;
          name: string;
          price: number;
          restaurant_id: string;
        };
        Update: {
          allergens?: string[];
          category_id?: string | null;
          created_at?: string;
          description?: string;
          id?: string;
          image_url?: string | null;
          ingredients?: string[];
          is_available?: boolean;
          name?: string;
          price?: number;
          restaurant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "menu_items_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "menu_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "menu_items_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          content: string;
          conversation_id: string;
          created_at: string;
          id: number;
          latency_ms: number | null;
          model: string | null;
          prompt_version: string | null;
          provider: string | null;
          role: string;
          tokens_in: number | null;
          tokens_out: number | null;
          tool_name: string | null;
        };
        ComputedFields: never;
        Insert: {
          content: string;
          conversation_id: string;
          created_at?: string;
          id?: never;
          latency_ms?: number | null;
          model?: string | null;
          prompt_version?: string | null;
          provider?: string | null;
          role: string;
          tokens_in?: number | null;
          tokens_out?: number | null;
          tool_name?: string | null;
        };
        Update: {
          content?: string;
          conversation_id?: string;
          created_at?: string;
          id?: never;
          latency_ms?: number | null;
          model?: string | null;
          prompt_version?: string | null;
          provider?: string | null;
          role?: string;
          tokens_in?: number | null;
          tokens_out?: number | null;
          tool_name?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
        ];
      };
      order_items: {
        Row: {
          id: string;
          menu_item_id: string;
          notes: string | null;
          order_id: string;
          quantity: number;
          restaurant_id: string;
          unit_price: number;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          menu_item_id: string;
          notes?: string | null;
          order_id: string;
          quantity: number;
          restaurant_id: string;
          unit_price: number;
        };
        Update: {
          id?: string;
          menu_item_id?: string;
          notes?: string | null;
          order_id?: string;
          quantity?: number;
          restaurant_id?: string;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_menu_item_id_fkey";
            columns: ["menu_item_id"];
            isOneToOne: false;
            referencedRelation: "menu_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          created_at: string;
          id: string;
          notes: string | null;
          restaurant_id: string;
          session_id: string | null;
          status: Database["public"]["Enums"]["order_status"];
          table_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          notes?: string | null;
          restaurant_id: string;
          session_id?: string | null;
          status?: Database["public"]["Enums"]["order_status"];
          table_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          notes?: string | null;
          restaurant_id?: string;
          session_id?: string | null;
          status?: Database["public"]["Enums"]["order_status"];
          table_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "table_sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_table_id_fkey";
            columns: ["table_id"];
            isOneToOne: false;
            referencedRelation: "dining_tables";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          full_name: string;
          id: string;
          is_active: boolean;
          restaurant_id: string;
          role: Database["public"]["Enums"]["app_role"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          full_name: string;
          id: string;
          is_active?: boolean;
          restaurant_id: string;
          role: Database["public"]["Enums"]["app_role"];
        };
        Update: {
          created_at?: string;
          full_name?: string;
          id?: string;
          is_active?: boolean;
          restaurant_id?: string;
          role?: Database["public"]["Enums"]["app_role"];
        };
        Relationships: [
          {
            foreignKeyName: "profiles_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      reservations: {
        Row: {
          area: string;
          created_at: string;
          email: string | null;
          guest_name: string;
          id: string;
          party_size: number;
          restaurant_id: string;
          starts_at: string;
          status: string;
          table_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          area?: string;
          created_at?: string;
          email?: string | null;
          guest_name: string;
          id?: string;
          party_size: number;
          restaurant_id: string;
          starts_at: string;
          status?: string;
          table_id?: string | null;
        };
        Update: {
          area?: string;
          created_at?: string;
          email?: string | null;
          guest_name?: string;
          id?: string;
          party_size?: number;
          restaurant_id?: string;
          starts_at?: string;
          status?: string;
          table_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "reservations_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservations_table_id_fkey";
            columns: ["table_id"];
            isOneToOne: false;
            referencedRelation: "dining_tables";
            referencedColumns: ["id"];
          },
        ];
      };
      restaurants: {
        Row: {
          city: string | null;
          created_at: string;
          currency: string;
          id: string;
          latitude: number | null;
          longitude: number | null;
          name: string;
          opening_hours: NonNullable<Json>;
          service_rate: number;
          slug: string;
          tax_rate: number;
          timezone: string;
        };
        ComputedFields: never;
        Insert: {
          city?: string | null;
          created_at?: string;
          currency?: string;
          id?: string;
          latitude?: number | null;
          longitude?: number | null;
          name: string;
          opening_hours?: NonNullable<Json>;
          service_rate?: number;
          slug: string;
          tax_rate?: number;
          timezone?: string;
        };
        Update: {
          city?: string | null;
          created_at?: string;
          currency?: string;
          id?: string;
          latitude?: number | null;
          longitude?: number | null;
          name?: string;
          opening_hours?: NonNullable<Json>;
          service_rate?: number;
          slug?: string;
          tax_rate?: number;
          timezone?: string;
        };
        Relationships: [];
      };
      table_sessions: {
        Row: {
          closed_at: string | null;
          id: string;
          opened_at: string;
          opened_by: string | null;
          restaurant_id: string;
          table_id: string;
        };
        ComputedFields: never;
        Insert: {
          closed_at?: string | null;
          id?: string;
          opened_at?: string;
          opened_by?: string | null;
          restaurant_id: string;
          table_id: string;
        };
        Update: {
          closed_at?: string | null;
          id?: string;
          opened_at?: string;
          opened_by?: string | null;
          restaurant_id?: string;
          table_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "table_sessions_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "table_sessions_table_id_fkey";
            columns: ["table_id"];
            isOneToOne: false;
            referencedRelation: "dining_tables";
            referencedColumns: ["id"];
          },
        ];
      };
      waiter_calls: {
        Row: {
          created_at: string;
          id: string;
          kind: string;
          resolved_at: string | null;
          restaurant_id: string;
          session_id: string | null;
          table_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          kind?: string;
          resolved_at?: string | null;
          restaurant_id: string;
          session_id?: string | null;
          table_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: string;
          resolved_at?: string | null;
          restaurant_id?: string;
          session_id?: string | null;
          table_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "waiter_calls_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "waiter_calls_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "table_sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "waiter_calls_table_id_fkey";
            columns: ["table_id"];
            isOneToOne: false;
            referencedRelation: "dining_tables";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      current_restaurant_id: { Args: Record<PropertyKey, never>; Returns: string };
      current_role_name: {
        Args: Record<PropertyKey, never>;
        Returns: Database["public"]["Enums"]["app_role"];
      };
      match_knowledge: {
        Args: { p_embedding: string; p_k?: number; p_restaurant: string };
        Returns: {
          content: string;
          id: string;
          metadata: Json;
          similarity: number;
          source: string;
        }[];
      };
    };
    Enums: {
      app_role: "admin" | "waiter" | "kitchen";
      order_status: "draft" | "pending" | "preparing" | "ready" | "served" | "cancelled";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "waiter", "kitchen"],
      order_status: ["draft", "pending", "preparing", "ready", "served", "cancelled"],
    },
  },
} as const;
