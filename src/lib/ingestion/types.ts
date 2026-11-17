export interface RawArticle {
  title: string;
  url: string;
  source: string;
  category: string;
  excerpt: string;
  published_at: string;
}

export interface RawRepo {
  repo_name: string;
  url: string;
  stars: number;
  stars_today: number;
  description: string;
  language: string;
  vibe_tags: string[];
}
