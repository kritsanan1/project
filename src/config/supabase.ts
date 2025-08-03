import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          created_at: string;
          updated_at: string;
          api_keys: Record<string, any>;
        };
        Insert: {
          id?: string;
          email: string;
          created_at?: string;
          updated_at?: string;
          api_keys?: Record<string, any>;
        };
        Update: {
          id?: string;
          email?: string;
          created_at?: string;
          updated_at?: string;
          api_keys?: Record<string, any>;
        };
      };
      posts: {
        Row: {
          id: string;
          user_id: string;
          platform_id: string;
          content: string;
          media_urls: string[];
          schedule: string | null;
          created_at: string;
          updated_at: string;
          ai_optimized: boolean;
          engagement_score: number | null;
          reach: number;
          impressions: number;
          clicks: number;
          team_id: string | null;
          status: 'draft' | 'scheduled' | 'published' | 'failed';
          ayrshare_post_id: string | null;
          profile_key: string | null;
          error_message: string | null;
          scheduled_for: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          platform_id: string;
          content: string;
          media_urls?: string[];
          schedule?: string | null;
          created_at?: string;
          updated_at?: string;
          ai_optimized?: boolean;
          engagement_score?: number | null;
          reach?: number;
          impressions?: number;
          clicks?: number;
          team_id?: string | null;
          status?: 'draft' | 'scheduled' | 'published' | 'failed';
          ayrshare_post_id?: string | null;
          profile_key?: string | null;
          error_message?: string | null;
          scheduled_for?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          platform_id?: string;
          content?: string;
          media_urls?: string[];
          schedule?: string | null;
          created_at?: string;
          updated_at?: string;
          ai_optimized?: boolean;
          engagement_score?: number | null;
          reach?: number;
          impressions?: number;
          clicks?: number;
          team_id?: string | null;
          status?: 'draft' | 'scheduled' | 'published' | 'failed';
          ayrshare_post_id?: string | null;
          profile_key?: string | null;
          error_message?: string | null;
          scheduled_for?: string | null;
        };
      };
      platforms: {
        Row: {
          id: string;
          name: string;
          auth_details: Record<string, any>;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          auth_details?: Record<string, any>;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          auth_details?: Record<string, any>;
          is_active?: boolean;
          created_at?: string;
        };
      };
      ai_suggestions: {
        Row: {
          id: string;
          post_id: string | null;
          user_id: string;
          suggestion_type: 'content' | 'hashtags' | 'timing' | 'optimization';
          original_content: string | null;
          suggested_content: string;
          confidence_score: number | null;
          is_applied: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          post_id?: string | null;
          user_id: string;
          suggestion_type: 'content' | 'hashtags' | 'timing' | 'optimization';
          original_content?: string | null;
          suggested_content: string;
          confidence_score?: number | null;
          is_applied?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          post_id?: string | null;
          user_id?: string;
          suggestion_type?: 'content' | 'hashtags' | 'timing' | 'optimization';
          original_content?: string | null;
          suggested_content?: string;
          confidence_score?: number | null;
          is_applied?: boolean;
          created_at?: string;
        };
      };
      post_analytics: {
        Row: {
          id: string;
          post_id: string;
          platform: string;
          engagement_rate: number | null;
          reach: number;
          impressions: number;
          likes: number;
          shares: number;
          comments: number;
          clicks: number;
          saves: number;
          last_updated: string;
        };
        Insert: {
          id?: string;
          post_id: string;
          platform: string;
          engagement_rate?: number | null;
          reach?: number;
          impressions?: number;
          likes?: number;
          shares?: number;
          comments?: number;
          clicks?: number;
          saves?: number;
          last_updated?: string;
        };
        Update: {
          id?: string;
          post_id?: string;
          platform?: string;
          engagement_rate?: number | null;
          reach?: number;
          impressions?: number;
          likes?: number;
          shares?: number;
          comments?: number;
          clicks?: number;
          saves?: number;
          last_updated?: string;
        };
      };
    };
  };
};