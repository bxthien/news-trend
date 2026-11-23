-- Enable pgcrypto extension for UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. articles table
CREATE TABLE IF NOT EXISTS articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  url TEXT UNIQUE NOT NULL,
  source TEXT NOT NULL,
  category TEXT NOT NULL,
  excerpt TEXT,
  ai_summary TEXT,
  published_at TIMESTAMPTZ NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. github_repos table
CREATE TABLE IF NOT EXISTS github_repos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  repo_name TEXT UNIQUE NOT NULL,
  url TEXT NOT NULL,
  stars INT DEFAULT 0,
  stars_today INT DEFAULT 0,
  description TEXT,
  ai_vibe_note TEXT,
  language TEXT,
  vibe_tags TEXT[] DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. morning_briefs table
CREATE TABLE IF NOT EXISTS morning_briefs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE UNIQUE NOT NULL,
  content_markdown TEXT NOT NULL,
  key_takeaways TEXT[] DEFAULT '{}',
  top_repos JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. bookmarks table
CREATE TABLE IF NOT EXISTS bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_type TEXT NOT NULL,
  item_id UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_bookmarks_item UNIQUE (item_type, item_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_articles_published_at ON articles (published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_category ON articles (category);
CREATE INDEX IF NOT EXISTS idx_articles_is_read ON articles (is_read);
CREATE INDEX IF NOT EXISTS idx_articles_source ON articles (source);
CREATE INDEX IF NOT EXISTS idx_articles_unsummarized ON articles (published_at DESC) WHERE ai_summary IS NULL;

CREATE INDEX IF NOT EXISTS idx_github_repos_stars_today ON github_repos (stars_today DESC);
CREATE INDEX IF NOT EXISTS idx_github_repos_stars ON github_repos (stars DESC);
CREATE INDEX IF NOT EXISTS idx_github_repos_unannotated ON github_repos (updated_at DESC) WHERE ai_vibe_note IS NULL;

CREATE INDEX IF NOT EXISTS idx_morning_briefs_date ON morning_briefs (date DESC);

CREATE INDEX IF NOT EXISTS idx_bookmarks_created_at ON bookmarks (created_at DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE github_repos ENABLE ROW LEVEL SECURITY;
ALTER TABLE morning_briefs ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Public read/update access
CREATE POLICY "Allow public read access on articles"
  ON articles FOR SELECT
  USING (true);

CREATE POLICY "Allow public update is_read on articles"
  ON articles FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Column-level permission restriction: Only allow updating is_read for anon/authenticated roles
REVOKE UPDATE ON articles FROM anon, authenticated;
GRANT UPDATE (is_read) ON articles TO anon, authenticated;

CREATE POLICY "Allow public read access on github_repos"
  ON github_repos FOR SELECT
  USING (true);

CREATE POLICY "Allow public read access on morning_briefs"
  ON morning_briefs FOR SELECT
  USING (true);

CREATE POLICY "Allow public all access on bookmarks"
  ON bookmarks FOR ALL
  USING (true)
  WITH CHECK (true);

-- RLS Policies: Service role full access
CREATE POLICY "Allow service_role full access on articles"
  ON articles FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow service_role full access on github_repos"
  ON github_repos FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow service_role full access on morning_briefs"
  ON morning_briefs FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow service_role full access on bookmarks"
  ON bookmarks FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
