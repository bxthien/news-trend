export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Article = {
  id: string;
  title: string;
  url: string;
  source: string;
  category: string;
  excerpt: string | null;
  ai_summary: string | null;
  published_at: string;
  is_read: boolean;
  created_at: string;
};

export type GitHubRepo = {
  id: string;
  repo_name: string;
  url: string;
  stars: number;
  stars_today: number;
  description: string | null;
  ai_vibe_note: string | null;
  language: string | null;
  vibe_tags: string[];
  updated_at: string;
};

export type TopRepoBriefItem = {
  repo_name: string;
  stars_today?: number;
  ai_vibe_note?: string;
  url?: string;
  [key: string]: unknown;
};

export type MorningBrief = {
  id: string;
  date: string;
  content_markdown: string;
  key_takeaways: string[];
  top_repos: TopRepoBriefItem[] | Json;
  created_at: string;
};

export type Bookmark = {
  id: string;
  item_type: 'article' | 'repo';
  item_id: string;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      articles: {
        Row: Article;
        Insert: {
          id?: string;
          title: string;
          url: string;
          source: string;
          category: string;
          excerpt?: string | null;
          ai_summary?: string | null;
          published_at: string;
          is_read?: boolean;
          created_at?: string;
        };
        Update: Partial<Article>;
        Relationships: [];
      };
      github_repos: {
        Row: GitHubRepo;
        Insert: {
          id?: string;
          repo_name: string;
          url: string;
          stars?: number;
          stars_today?: number;
          description?: string | null;
          ai_vibe_note?: string | null;
          language?: string | null;
          vibe_tags?: string[];
          updated_at?: string;
        };
        Update: Partial<GitHubRepo>;
        Relationships: [];
      };
      morning_briefs: {
        Row: MorningBrief;
        Insert: {
          id?: string;
          date: string;
          content_markdown: string;
          key_takeaways?: string[];
          top_repos?: TopRepoBriefItem[] | Json;
          created_at?: string;
        };
        Update: Partial<MorningBrief>;
        Relationships: [];
      };
      bookmarks: {
        Row: Bookmark;
        Insert: {
          id?: string;
          item_type: 'article' | 'repo';
          item_id: string;
          created_at?: string;
        };
        Update: Partial<Bookmark>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
};
