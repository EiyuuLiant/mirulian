export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type WatchStatus =
  | "watching"
  | "completed"
  | "plan_to_watch"
  | "on_hold"
  | "dropped";

export type RewatchStatus = "must_rewatch" | "one_time" | "skip";

export type Verdict = "masterpiece" | "great" | "good" | "mid" | "bad";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          display_name: string | null;
          bio: string | null;
          avatar_url: string | null;
          is_public: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username: string;
          display_name?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          is_public?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          display_name?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          is_public?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      animes: {
        Row: {
          mal_id: number;
          media_type: string;
          title: string;
          title_english: string | null;
          cover_url: string | null;
          total_episodes: number | null;
          release_year: number | null;
          genres: string[];
          synopsis: string | null;
          format: string | null;
          airing_status: string | null;
          season: string | null;
          mal_score: number | null;
          cached_at: string;
        };
        Insert: {
          mal_id: number;
          media_type?: string;
          title: string;
          title_english?: string | null;
          cover_url?: string | null;
          total_episodes?: number | null;
          release_year?: number | null;
          genres?: string[];
          synopsis?: string | null;
          format?: string | null;
          airing_status?: string | null;
          season?: string | null;
          mal_score?: number | null;
          cached_at?: string;
        };
        Update: {
          mal_id?: number;
          media_type?: string;
          title?: string;
          title_english?: string | null;
          cover_url?: string | null;
          total_episodes?: number | null;
          release_year?: number | null;
          genres?: string[];
          synopsis?: string | null;
          format?: string | null;
          airing_status?: string | null;
          season?: string | null;
          mal_score?: number | null;
          cached_at?: string;
        };
        Relationships: [];
      };
      user_entries: {
        Row: {
          id: string;
          user_id: string;
          mal_id: number;
          status: WatchStatus;
          rewatch_status: RewatchStatus;
          verdict: Verdict | null;
          score: number | null;
          recap_text: string | null;
          opinion_text: string | null;
          favorite_arc: string | null;
          is_spoiler_hidden: boolean;
          is_private: boolean;
          tags: string[];
          rewatch_count: number;
          last_watched_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          mal_id: number;
          status?: WatchStatus;
          rewatch_status?: RewatchStatus;
          verdict?: Verdict | null;
          score?: number | null;
          recap_text?: string | null;
          opinion_text?: string | null;
          favorite_arc?: string | null;
          is_spoiler_hidden?: boolean;
          is_private?: boolean;
          tags?: string[];
          rewatch_count?: number;
          last_watched_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          mal_id?: number;
          status?: WatchStatus;
          rewatch_status?: RewatchStatus;
          verdict?: Verdict | null;
          score?: number | null;
          recap_text?: string | null;
          opinion_text?: string | null;
          favorite_arc?: string | null;
          is_spoiler_hidden?: boolean;
          is_private?: boolean;
          tags?: string[];
          rewatch_count?: number;
          last_watched_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_entries_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_entries_mal_id_fkey";
            columns: ["mal_id"];
            isOneToOne: false;
            referencedRelation: "animes";
            referencedColumns: ["mal_id"];
          },
        ];
      };
      rewatch_logs: {
        Row: {
          id: string;
          entry_id: string;
          user_id: string;
          watched_at: string;
          note: string | null;
        };
        Insert: {
          id?: string;
          entry_id: string;
          user_id: string;
          watched_at?: string;
          note?: string | null;
        };
        Update: {
          id?: string;
          entry_id?: string;
          user_id?: string;
          watched_at?: string;
          note?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "rewatch_logs_entry_id_fkey";
            columns: ["entry_id"];
            isOneToOne: false;
            referencedRelation: "user_entries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rewatch_logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Anime = Database["public"]["Tables"]["animes"]["Row"];
export type UserEntry = Database["public"]["Tables"]["user_entries"]["Row"];
export type RewatchLog = Database["public"]["Tables"]["rewatch_logs"]["Row"];
export type UserEntryWithAnime = UserEntry & { animes: Anime };
export type PublicAuthorProfile = Pick<
  Profile,
  "username" | "display_name" | "avatar_url" | "is_public"
>;
export type CommunityOpinionEntry = UserEntry & {
  profiles: PublicAuthorProfile;
};
export type PublicEntryWithAnimeAndLogs = UserEntryWithAnime & {
  rewatch_logs: RewatchLog[];
};
