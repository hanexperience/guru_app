/**
 * This file contains the auto-generated types for your database tables.
 * You can generate this file using the Supabase CLI:
 * supabase gen types typescript --project-id YOUR_PROJECT_ID > supabase/functions/pantry-manager/types.ts
 *
 * For now, I've created a minimal version based on the columns we're using.
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      predicted_groceries: {
        Row: {
          id: number;
          user_id: string;
          item_name: string;
          category: string | null;
          last_purchased: string; // date string
          estimated_next_purchase: string | null; // date string
          user_set_expiration_date: string | null; // date string
          image_url: string | null;
          source: string | null;
          // ... add other columns from your table as needed
        };
        Insert: {
          user_id: string;
          item_name: string;
          category?: string | null;
          last_purchased: string;
          user_set_expiration_date?: string | null;
          source?: string | null;
          // ... other columns
        };
        Update: {
          user_set_expiration_date?: string | null;
          // ... other columns
        };
      };
      // ... add other tables if your function needs them
    };
    Views: {
      [_ in never]: never
    };
    Functions: {
      [_ in never]: never
    };
    Enums: {
      [_ in never]: never
    };
    CompositeTypes: {
      [_ in never]: never
    };
  };
};
