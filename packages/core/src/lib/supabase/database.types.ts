// Generated from the database schema with `supabase gen types typescript` (public schema).
// Regenerate after every migration that changes the public schema:
//   npx supabase gen types typescript --local --schema public > apps/web/src/lib/supabase/database.types.ts
// The generic helper types at the end were trimmed to the ones the app uses.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      institutions: {
        Row: {
          country_code: string;
          created_at: string;
          default_locale: string;
          id: string;
          kind: Database["public"]["Enums"]["institution_kind"];
          name: string;
          slug: string;
          status: Database["public"]["Enums"]["institution_status"];
          timezone: string;
          updated_at: string;
        };
        Insert: {
          country_code: string;
          created_at?: string;
          default_locale?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["institution_kind"];
          name: string;
          slug: string;
          status?: Database["public"]["Enums"]["institution_status"];
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          country_code?: string;
          created_at?: string;
          default_locale?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["institution_kind"];
          name?: string;
          slug?: string;
          status?: Database["public"]["Enums"]["institution_status"];
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      invitations: {
        Row: {
          accepted_at: string | null;
          accepted_by: string | null;
          created_at: string;
          email: string;
          expires_at: string;
          id: string;
          institution_id: string;
          invited_by: string | null;
          revoked_at: string | null;
          revoked_by: string | null;
          role: Database["public"]["Enums"]["member_role"];
          token_hash: string;
          updated_at: string;
        };
        Insert: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          email: string;
          expires_at: string;
          id?: string;
          institution_id: string;
          invited_by?: string | null;
          revoked_at?: string | null;
          revoked_by?: string | null;
          role: Database["public"]["Enums"]["member_role"];
          token_hash: string;
          updated_at?: string;
        };
        Update: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          email?: string;
          expires_at?: string;
          id?: string;
          institution_id?: string;
          invited_by?: string | null;
          revoked_at?: string | null;
          revoked_by?: string | null;
          role?: Database["public"]["Enums"]["member_role"];
          token_hash?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "invitations_accepted_by_fkey";
            columns: ["accepted_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invitations_institution_id_fkey";
            columns: ["institution_id"];
            isOneToOne: false;
            referencedRelation: "institutions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invitations_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invitations_revoked_by_fkey";
            columns: ["revoked_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      memberships: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          institution_id: string;
          role: Database["public"]["Enums"]["member_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          institution_id: string;
          role: Database["public"]["Enums"]["member_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          institution_id?: string;
          role?: Database["public"]["Enums"]["member_role"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "memberships_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "memberships_institution_id_fkey";
            columns: ["institution_id"];
            isOneToOne: false;
            referencedRelation: "institutions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "memberships_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string;
          id: string;
          locale: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          display_name?: string;
          id: string;
          locale?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          id?: string;
          locale?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_invitation: {
        Args: { p_token: string };
        Returns: {
          created_at: string;
          created_by: string | null;
          id: string;
          institution_id: string;
          role: Database["public"]["Enums"]["member_role"];
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "memberships";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_institution: {
        Args: {
          p_country_code: string;
          p_default_locale?: string;
          p_kind?: Database["public"]["Enums"]["institution_kind"];
          p_name: string;
          p_slug: string;
          p_timezone?: string;
        };
        Returns: {
          country_code: string;
          created_at: string;
          default_locale: string;
          id: string;
          kind: Database["public"]["Enums"]["institution_kind"];
          name: string;
          slug: string;
          status: Database["public"]["Enums"]["institution_status"];
          timezone: string;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "institutions";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_invitation: {
        Args: {
          p_email: string;
          p_expires_in_days?: number;
          p_institution_id: string;
          p_role: Database["public"]["Enums"]["member_role"];
        };
        Returns: {
          expires_at: string;
          invitation_id: string;
          token: string;
        }[];
      };
      is_slug_available: {
        Args: { p_slug: string };
        Returns: boolean;
      };
      my_home_institution: {
        Args: never;
        Returns: {
          id: string;
          name: string;
          slug: string;
        }[];
      };
      session_is_active: { Args: never; Returns: boolean };
      set_last_institution: {
        Args: { p_institution_id: string };
        Returns: undefined;
      };
      revoke_invitation: {
        Args: { p_invitation_id: string };
        Returns: undefined;
      };
    };
    Enums: {
      institution_kind: "school" | "college" | "university" | "other";
      institution_status: "active" | "suspended";
      member_role: "owner" | "admin" | "teacher" | "parent" | "student";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];

export const Constants = {
  public: {
    Enums: {
      institution_kind: ["school", "college", "university", "other"],
      institution_status: ["active", "suspended"],
      member_role: ["owner", "admin", "teacher", "parent", "student"],
    },
  },
} as const;
