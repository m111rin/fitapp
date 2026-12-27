import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Collection } from './types';

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

/** Mirrors supabase/migrations. */
export interface Database {
  public: {
    Tables: {
      entries: {
        Row: { user_id: string; collection: Collection; id: string; data: Json; updated_at: string };
        Insert: { user_id?: string; collection: Collection; id: string; data: Json; updated_at?: string };
        Update: { data?: Json };
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: {
      merge_entry: { Args: { p_collection: Collection; p_id: string; p_patch: Json }; Returns: undefined };
    };
  };
}

export const supabase: SupabaseClient<Database> = createClient<Database>(
  import.meta.env.VITE_SUPABASE_URL ?? '',
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '',
  { auth: { storageKey: 'tb-auth', detectSessionInUrl: false } },
);
