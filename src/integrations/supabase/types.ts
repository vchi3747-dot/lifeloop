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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      bill_settlements: {
        Row: {
          amount: number
          couple_id: string
          created_at: string
          created_by: string
          from_label: string
          id: string
          note: string | null
          settled_on: string
          to_label: string
        }
        Insert: {
          amount: number
          couple_id: string
          created_at?: string
          created_by: string
          from_label: string
          id?: string
          note?: string | null
          settled_on?: string
          to_label: string
        }
        Update: {
          amount?: number
          couple_id?: string
          created_at?: string
          created_by?: string
          from_label?: string
          id?: string
          note?: string | null
          settled_on?: string
          to_label?: string
        }
        Relationships: []
      }
      bills: {
        Row: {
          amount: number
          couple_id: string
          created_at: string
          created_by: string
          due_day: number | null
          id: string
          paid_by_label: string
          share_a: number | null
          share_b: number | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          amount: number
          couple_id: string
          created_at?: string
          created_by: string
          due_day?: number | null
          id?: string
          paid_by_label?: string
          share_a?: number | null
          share_b?: number | null
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          amount?: number
          couple_id?: string
          created_at?: string
          created_by?: string
          due_day?: number | null
          id?: string
          paid_by_label?: string
          share_a?: number | null
          share_b?: number | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bills_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      budgets: {
        Row: {
          category: string
          couple_id: string
          created_at: string
          created_by: string
          id: string
          period: string
          planned: number
          spent: number
          subcategory: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          category: string
          couple_id: string
          created_at?: string
          created_by: string
          id?: string
          period?: string
          planned: number
          spent?: number
          subcategory?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          category?: string
          couple_id?: string
          created_at?: string
          created_by?: string
          id?: string
          period?: string
          planned?: number
          spent?: number
          subcategory?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "budgets_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_members: {
        Row: {
          couple_id: string
          joined_at: string
          last_seen_at: string
          role: Database["public"]["Enums"]["member_role"]
          user_id: string
        }
        Insert: {
          couple_id: string
          joined_at?: string
          last_seen_at?: string
          role?: Database["public"]["Enums"]["member_role"]
          user_id: string
        }
        Update: {
          couple_id?: string
          joined_at?: string
          last_seen_at?: string
          role?: Database["public"]["Enums"]["member_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_members_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      couples: {
        Row: {
          created_at: string
          created_by: string
          encrypted_key: string | null
          encryption_salt: string | null
          id: string
          invite_code: string | null
          invite_expires_at: string | null
          relation_started_on: string | null
          status: Database["public"]["Enums"]["couple_status"]
        }
        Insert: {
          created_at?: string
          created_by: string
          encrypted_key?: string | null
          encryption_salt?: string | null
          id?: string
          invite_code?: string | null
          invite_expires_at?: string | null
          relation_started_on?: string | null
          status?: Database["public"]["Enums"]["couple_status"]
        }
        Update: {
          created_at?: string
          created_by?: string
          encrypted_key?: string | null
          encryption_salt?: string | null
          id?: string
          invite_code?: string | null
          invite_expires_at?: string | null
          relation_started_on?: string | null
          status?: Database["public"]["Enums"]["couple_status"]
        }
        Relationships: []
      }
      emergency_funds: {
        Row: {
          amount: number
          claim_date: string | null
          couple_id: string
          created_at: string
          created_by: string
          holder: string | null
          holder_label: string | null
          id: string
          kind: string
          note: string | null
          policy_number: string | null
          target: number | null
          updated_at: string
          updated_by: string | null
          where_held: string | null
          withdraw_days: number | null
        }
        Insert: {
          amount?: number
          claim_date?: string | null
          couple_id: string
          created_at?: string
          created_by: string
          holder?: string | null
          holder_label?: string | null
          id?: string
          kind?: string
          note?: string | null
          policy_number?: string | null
          target?: number | null
          updated_at?: string
          updated_by?: string | null
          where_held?: string | null
          withdraw_days?: number | null
        }
        Update: {
          amount?: number
          claim_date?: string | null
          couple_id?: string
          created_at?: string
          created_by?: string
          holder?: string | null
          holder_label?: string | null
          id?: string
          kind?: string
          note?: string | null
          policy_number?: string | null
          target?: number | null
          updated_at?: string
          updated_by?: string | null
          where_held?: string | null
          withdraw_days?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "emergency_funds_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      emis: {
        Row: {
          couple_id: string
          created_at: string
          created_by: string
          frequency: string
          id: string
          monthly: number
          next_due: string | null
          owner: string | null
          owner_label: string | null
          remaining_months: number | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          couple_id: string
          created_at?: string
          created_by: string
          frequency?: string
          id?: string
          monthly: number
          next_due?: string | null
          owner?: string | null
          owner_label?: string | null
          remaining_months?: number | null
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          couple_id?: string
          created_at?: string
          created_by?: string
          frequency?: string
          id?: string
          monthly?: number
          next_due?: string | null
          owner?: string | null
          owner_label?: string | null
          remaining_months?: number | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "emis_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          couple_id: string
          created_at: string
          created_by: string
          description: string | null
          event_date: string
          id: string
          location: string | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          couple_id: string
          created_at?: string
          created_by: string
          description?: string | null
          event_date: string
          id?: string
          location?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          couple_id?: string
          created_at?: string
          created_by?: string
          description?: string | null
          event_date?: string
          id?: string
          location?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_categories: {
        Row: {
          couple_id: string
          created_at: string
          created_by: string
          id: string
          name: string
        }
        Insert: {
          couple_id: string
          created_at?: string
          created_by: string
          id?: string
          name: string
        }
        Update: {
          couple_id?: string
          created_at?: string
          created_by?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          category: string
          category_id: string | null
          couple_id: string
          subcategory: string | null
          created_at: string
          created_by: string
          id: string
          is_income: boolean
          item_name: string | null
          notes: string | null
          paid_by: string | null
          paid_by_label: string | null
          spent_on: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          amount: number
          category: string
          category_id?: string | null
          couple_id: string
          subcategory?: string | null
          created_at?: string
          created_by: string
          id?: string
          is_income?: boolean
          item_name?: string | null
          notes?: string | null
          paid_by?: string | null
          paid_by_label?: string | null
          spent_on?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          amount?: number
          category?: string
          category_id?: string | null
          couple_id?: string
          created_at?: string
          created_by?: string
          id?: string
          is_income?: boolean
          item_name?: string | null
          notes?: string | null
          paid_by?: string | null
          paid_by_label?: string | null
          spent_on?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      habits: {
        Row: {
          assigned_to: string | null
          completions: Json
          couple_id: string
          created_at: string
          created_by: string
          id: string
          name: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          assigned_to?: string | null
          completions?: Json
          couple_id: string
          created_at?: string
          created_by: string
          id?: string
          name: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          assigned_to?: string | null
          completions?: Json
          couple_id?: string
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "habits_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      
      messages: {
        Row: {
          body: string
          couple_id: string
          created_at: string
          id: string
          sender_id: string
        }
        Insert: {
          body: string
          couple_id: string
          created_at?: string
          id?: string
          sender_id: string
        }
        Update: {
          body?: string
          couple_id?: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Relationships: []
      }
      notes: {
        Row: {
          body: string
          couple_id: string
          created_at: string
          created_by: string
          id: string
          title: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          body: string
          couple_id: string
          created_at?: string
          created_by: string
          id?: string
          title?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string
          couple_id?: string
          created_at?: string
          created_by?: string
          id?: string
          title?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notes_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          action: string
          actor_id: string
          couple_id: string
          created_at: string
          entity: string
          entity_id: string | null
          id: string
          message: string | null
          read_by: string[]
        }
        Insert: {
          action: string
          actor_id: string
          couple_id: string
          created_at?: string
          entity: string
          entity_id?: string | null
          id?: string
          message?: string | null
          read_by?: string[]
        }
        Update: {
          action?: string
          actor_id?: string
          couple_id?: string
          created_at?: string
          entity?: string
          entity_id?: string | null
          id?: string
          message?: string | null
          read_by?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "notifications_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          chat_status: string | null
          couple_id: string | null
          created_at: string
          dob: string | null
          gender: Database["public"]["Enums"]["gender"] | null
          id: string
          name: string | null
          onboarded_at: string | null
          partner_label: Database["public"]["Enums"]["partner_label"] | null
          partner_name: string | null
          phone: string | null
          relationship_status:
            | Database["public"]["Enums"]["relationship_status"]
            | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          chat_status?: string | null
          couple_id?: string | null
          created_at?: string
          dob?: string | null
          gender?: Database["public"]["Enums"]["gender"] | null
          id: string
          name?: string | null
          onboarded_at?: string | null
          partner_label?: Database["public"]["Enums"]["partner_label"] | null
          partner_name?: string | null
          phone?: string | null
          relationship_status?:
            | Database["public"]["Enums"]["relationship_status"]
            | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          chat_status?: string | null
          couple_id?: string | null
          created_at?: string
          dob?: string | null
          gender?: Database["public"]["Enums"]["gender"] | null
          id?: string
          name?: string | null
          onboarded_at?: string | null
          partner_label?: Database["public"]["Enums"]["partner_label"] | null
          partner_name?: string | null
          phone?: string | null
          relationship_status?:
            | Database["public"]["Enums"]["relationship_status"]
            | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      reminders: {
        Row: {
          couple_id: string
          created_at: string
          created_by: string
          done: boolean
          due_date: string
          id: string
          lead_days: number
          owner_label: string | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          couple_id: string
          created_at?: string
          created_by: string
          done?: boolean
          due_date: string
          id?: string
          lead_days?: number
          owner_label?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          couple_id?: string
          created_at?: string
          created_by?: string
          done?: boolean
          due_date?: string
          id?: string
          lead_days?: number
          owner_label?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      tasks: {
        Row: {
          assigned_to: string | null
          couple_id: string
          created_at: string
          created_by: string
          details: string | null
          done: boolean
          due_date: string | null
          eta: string | null
          id: string
          owner_label: string | null
          priority: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          assigned_to?: string | null
          couple_id: string
          created_at?: string
          created_by: string
          details?: string | null
          done?: boolean
          due_date?: string | null
          eta?: string | null
          id?: string
          owner_label?: string | null
          priority?: string
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          assigned_to?: string | null
          couple_id?: string
          created_at?: string
          created_by?: string
          details?: string | null
          done?: boolean
          due_date?: string | null
          eta?: string | null
          id?: string
          owner_label?: string | null
          priority?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tasks_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      vault_items: {
        Row: {
          category: string | null
          couple_id: string
          created_at: string
          created_by: string
          id: string
          label: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        Insert: {
          category?: string | null
          couple_id: string
          created_at?: string
          created_by: string
          id?: string
          label: string
          updated_at?: string
          updated_by?: string | null
          value: string
        }
        Update: {
          category?: string | null
          couple_id?: string
          created_at?: string
          created_by?: string
          id?: string
          label?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "vault_items_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      wishlist_items: {
        Row: {
          couple_id: string
          created_at: string
          created_by: string
          details: string | null
          done: boolean
          due_date: string | null
          finances_arranged: boolean
          for_whom: string | null
          id: string
          is_product: boolean
          notes: string | null
          owner_label: string | null
          price: number | null
          priority: string
          saved: number
          title: string
          updated_at: string
          updated_by: string | null
          url: string | null
        }
        Insert: {
          couple_id: string
          created_at?: string
          created_by: string
          details?: string | null
          done?: boolean
          due_date?: string | null
          finances_arranged?: boolean
          for_whom?: string | null
          id?: string
          is_product?: boolean
          notes?: string | null
          owner_label?: string | null
          price?: number | null
          priority?: string
          saved?: number
          title: string
          updated_at?: string
          updated_by?: string | null
          url?: string | null
        }
        Update: {
          couple_id?: string
          created_at?: string
          created_by?: string
          details?: string | null
          done?: boolean
          due_date?: string | null
          finances_arranged?: boolean
          for_whom?: string | null
          id?: string
          is_product?: boolean
          notes?: string | null
          owner_label?: string | null
          price?: number | null
          priority?: string
          saved?: number
          title?: string
          updated_at?: string
          updated_by?: string | null
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wishlist_items_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_user_couple_id: { Args: never; Returns: string }
      is_couple_member: { Args: { _couple_id: string }; Returns: boolean }
    }
    Enums: {
      couple_status: "pending" | "active"
      gender: "male" | "female" | "other" | "prefer_not_to_say"
      member_role: "initiator" | "partner"
      partner_label: "spouse" | "girlfriend" | "boyfriend" | "partner"
      relationship_status: "married" | "unmarried"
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
      couple_status: ["pending", "active"],
      gender: ["male", "female", "other", "prefer_not_to_say"],
      member_role: ["initiator", "partner"],
      partner_label: ["spouse", "girlfriend", "boyfriend", "partner"],
      relationship_status: ["married", "unmarried"],
    },
  },
} as const
