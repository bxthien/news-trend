import { describe, it, expect } from 'vitest';
import { createSupabaseServerClient } from '../src/lib/supabase/server';
import { createSupabaseBrowserClient } from '../src/lib/supabase/client';
import type { Article, GitHubRepo, MorningBrief, Bookmark, Database } from '../src/lib/supabase/types';

describe('Supabase Client Configuration', () => {
  it('instantiates client with url and key', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-key';
    const client = createSupabaseServerClient();
    expect(client).toBeDefined();
    expect(client.from).toBeTypeOf('function');
  });

  it('instantiates browser client with url and anon key', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://mock.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'mock-anon-key';
    const client = createSupabaseBrowserClient();
    expect(client).toBeDefined();
    expect(client.from).toBeTypeOf('function');
  });

  it('throws descriptive error if server credentials are missing', () => {
    const oldUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const oldKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    try {
      expect(() => createSupabaseServerClient()).toThrow(/NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required/);
    } finally {
      process.env.NEXT_PUBLIC_SUPABASE_URL = oldUrl;
      process.env.SUPABASE_SERVICE_ROLE_KEY = oldKey;
    }
  });

  it('throws descriptive error if browser credentials are missing', () => {
    const oldUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const oldKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    try {
      expect(() => createSupabaseBrowserClient()).toThrow(/NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are required/);
    } finally {
      process.env.NEXT_PUBLIC_SUPABASE_URL = oldUrl;
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = oldKey;
    }
  });

  it('validates TypeScript types structure', () => {
    const mockArticle: Article = {
      id: 'uuid-1',
      title: 'AI News',
      url: 'https://example.com/ai',
      source: 'TechCrunch',
      category: 'tech',
      excerpt: 'Sample excerpt',
      ai_summary: '• Bullet point 1\n• Bullet point 2',
      published_at: new Date().toISOString(),
      is_read: false,
      created_at: new Date().toISOString(),
    };

    const mockRepo: GitHubRepo = {
      id: 'uuid-2',
      repo_name: 'owner/vibe-repo',
      url: 'https://github.com/owner/vibe-repo',
      stars: 1200,
      stars_today: 150,
      description: 'A vibe repo',
      ai_vibe_note: 'Must have tool for vibe coding',
      language: 'TypeScript',
      vibe_tags: ['vibe-coding', 'ai'],
      updated_at: new Date().toISOString(),
    };

    const mockBrief: MorningBrief = {
      id: 'uuid-3',
      date: '2026-11-16',
      content_markdown: '# Morning Briefing',
      key_takeaways: ['Takeaway 1', 'Takeaway 2'],
      top_repos: [{ repo_name: 'owner/vibe-repo', stars_today: 150 }],
      created_at: new Date().toISOString(),
    };

    const mockBookmark: Bookmark = {
      id: 'uuid-4',
      item_type: 'article',
      item_id: 'uuid-1',
      created_at: new Date().toISOString(),
    };

    expect(mockArticle.title).toBe('AI News');
    expect(mockRepo.stars_today).toBe(150);
    expect(mockBrief.key_takeaways.length).toBe(2);
    expect(mockBookmark.item_type).toBe('article');
  });

  it('allows minimal inserts for tables with default or nullable columns', () => {
    type ArticleInsert = Database['public']['Tables']['articles']['Insert'];
    type RepoInsert = Database['public']['Tables']['github_repos']['Insert'];
    type BriefInsert = Database['public']['Tables']['morning_briefs']['Insert'];
    type BookmarkInsert = Database['public']['Tables']['bookmarks']['Insert'];

    const minimalArticle: ArticleInsert = {
      title: 'Minimal Article',
      url: 'https://minimal.com',
      source: 'Hacker News',
      category: 'tech',
      published_at: new Date().toISOString(),
    };

    const minimalRepo: RepoInsert = {
      repo_name: 'owner/minimal-repo',
      url: 'https://github.com/owner/minimal-repo',
    };

    const minimalBrief: BriefInsert = {
      date: '2026-11-17',
      content_markdown: '# Minimal Brief',
    };

    const minimalBookmark: BookmarkInsert = {
      item_type: 'repo',
      item_id: 'uuid-repo-1',
    };

    expect(minimalArticle.title).toBe('Minimal Article');
    expect(minimalRepo.repo_name).toBe('owner/minimal-repo');
    expect(minimalBrief.date).toBe('2026-11-17');
    expect(minimalBookmark.item_type).toBe('repo');
  });
});
