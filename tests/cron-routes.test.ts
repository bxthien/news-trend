import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { verifyCronAuth } from '../src/app/api/cron/auth';
import * as syncService from '../src/lib/ingestion/sync-service';
import { syncAllFeeds, DEFAULT_FEED_SOURCES } from '../src/lib/ingestion/sync-service';
import * as fetchNewsRoute from '../src/app/api/cron/fetch-news/route';
import { GET as fetchNewsGet, POST as fetchNewsPost } from '../src/app/api/cron/fetch-news/route';
import * as morningBriefRoute from '../src/app/api/cron/morning-brief/route';
import { GET as morningBriefGet, POST as morningBriefPost } from '../src/app/api/cron/morning-brief/route';
import * as rssParser from '../src/lib/ingestion/rss-parser';
import * as hnParser from '../src/lib/ingestion/hn-parser';
import * as ghParser from '../src/lib/ingestion/github-trending';
import * as geminiClient from '../src/lib/gemini/client';
import * as supabaseServer from '../src/lib/supabase/server';

describe('Cron Security & Routing', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  describe('verifyCronAuth', () => {
    it('rejects requests when CRON_SECRET is not configured in env', () => {
      delete process.env.CRON_SECRET;
      const mockRequest = new Request('http://localhost:3000/api/cron/fetch-news', {
        headers: { Authorization: 'Bearer test-secret' },
      });
      expect(verifyCronAuth(mockRequest)).toBe(false);
    });

    it('rejects requests without Authorization or x-cron-secret header', () => {
      process.env.CRON_SECRET = 'super-secret-token';
      const mockRequest = new Request('http://localhost:3000/api/cron/fetch-news');
      expect(verifyCronAuth(mockRequest)).toBe(false);
    });

    it('rejects requests without valid Bearer token', () => {
      process.env.CRON_SECRET = 'super-secret-token';
      const mockRequest = new Request('http://localhost:3000/api/cron/fetch-news', {
        headers: { Authorization: 'Bearer wrong-token' },
      });
      expect(verifyCronAuth(mockRequest)).toBe(false);
    });

    it('rejects requests with different length token in timing-safe comparison', () => {
      process.env.CRON_SECRET = 'super-secret-token';
      const mockShort = new Request('http://localhost:3000/api/cron/fetch-news', {
        headers: { Authorization: 'Bearer short' },
      });
      expect(verifyCronAuth(mockShort)).toBe(false);

      const mockLong = new Request('http://localhost:3000/api/cron/fetch-news', {
        headers: { Authorization: 'Bearer super-secret-token-extra-long' },
      });
      expect(verifyCronAuth(mockLong)).toBe(false);
    });

    it('accepts requests with matching Bearer token', () => {
      process.env.CRON_SECRET = 'super-secret-token';
      const mockRequest = new Request('http://localhost:3000/api/cron/fetch-news', {
        headers: { Authorization: 'Bearer super-secret-token' },
      });
      expect(verifyCronAuth(mockRequest)).toBe(true);
    });

    it('accepts requests with case-insensitive bearer prefix', () => {
      process.env.CRON_SECRET = 'super-secret-token';
      const mockRequest = new Request('http://localhost:3000/api/cron/fetch-news', {
        headers: { authorization: 'bearer super-secret-token' },
      });
      expect(verifyCronAuth(mockRequest)).toBe(true);
    });

    it('accepts requests with matching x-cron-secret header', () => {
      process.env.CRON_SECRET = 'super-secret-token';
      const mockRequest = new Request('http://localhost:3000/api/cron/fetch-news', {
        headers: { 'x-cron-secret': 'super-secret-token' },
      });
      expect(verifyCronAuth(mockRequest)).toBe(true);
    });

    it('rejects requests with mismatched x-cron-secret header', () => {
      process.env.CRON_SECRET = 'super-secret-token';
      const mockRequest = new Request('http://localhost:3000/api/cron/fetch-news', {
        headers: { 'x-cron-secret': 'invalid-secret' },
      });
      expect(verifyCronAuth(mockRequest)).toBe(false);
    });
  });

  describe('syncAllFeeds Orchestrator', () => {
    it('defines primary feed sources across tech, markets, and world', () => {
      expect(DEFAULT_FEED_SOURCES.length).toBeGreaterThanOrEqual(5);
      const categories = DEFAULT_FEED_SOURCES.map((f) => f.category);
      expect(categories).toContain('tech');
      expect(categories).toContain('markets');
      expect(categories).toContain('world');
    });

    it('returns graceful safe response when Supabase credentials are missing', async () => {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      delete process.env.SUPABASE_URL;
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      delete process.env.SUPABASE_SERVICE_KEY;

      const result = await syncAllFeeds();
      expect(result).toBeDefined();
      expect(result.articlesFetched).toBeGreaterThanOrEqual(0);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('Supabase');
    });

    it('orchestrates feed ingestion, deduplication, Supabase upsert, and AI summarization', async () => {
      // Mock parsers
      vi.spyOn(rssParser, 'fetchRssFeed').mockResolvedValue([
        {
          title: 'Article 1',
          url: 'https://example.com/art-1',
          source: 'TechCrunch',
          category: 'tech',
          excerpt: 'Excerpt 1',
          published_at: '2026-11-17T00:00:00.000Z',
        },
        // Duplicate article to test deduplication
        {
          title: 'Article 1 Duplicate',
          url: 'https://example.com/art-1',
          source: 'TechCrunch',
          category: 'tech',
          excerpt: 'Excerpt duplicate',
          published_at: '2026-11-17T00:00:00.000Z',
        },
      ]);

      vi.spyOn(hnParser, 'fetchHackerNewsTop').mockResolvedValue([
        {
          title: 'HN Story 1',
          url: 'https://example.com/hn-1',
          source: 'Hacker News',
          category: 'tech',
          excerpt: '100 points',
          published_at: '2026-11-17T01:00:00.000Z',
        },
      ]);

      vi.spyOn(ghParser, 'fetchGitHubTrendingRepos').mockResolvedValue([
        {
          repo_name: 'owner/vibe-tool',
          url: 'https://github.com/owner/vibe-tool',
          stars: 1200,
          stars_today: 45,
          description: 'AI code assistant',
          language: 'TypeScript',
          vibe_tags: ['cursor', 'ai-agent'],
        },
      ]);

      // Mock AI functions
      vi.spyOn(geminiClient, 'batchSummarizeArticles').mockResolvedValue({
        'art-uuid-1': '• Điểm tin tóm tắt bài viết 1',
      });
      vi.spyOn(geminiClient, 'generateVibeRepoNotes').mockResolvedValue({
        'owner/vibe-tool': 'Công cụ hỗ trợ developer viết mã nhanh bằng AI.',
      });

      // Mock Supabase client
      const upsertMock = vi.fn().mockResolvedValue({ error: null });
      const updateMock = vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ error: null }),
      });

      const mockSupabase = {
        from: vi.fn().mockImplementation((_table: string) => {
          if (_table === 'articles') {
            return {
              upsert: upsertMock,
              select: vi.fn().mockReturnValue({
                is: vi.fn().mockReturnValue({
                  order: vi.fn().mockReturnValue({
                    limit: vi.fn().mockResolvedValue({
                      data: [
                        {
                          id: 'art-uuid-1',
                          title: 'Article 1',
                          excerpt: 'Excerpt 1',
                          category: 'tech',
                        },
                      ],
                      error: null,
                    }),
                  }),
                }),
              }),
              update: updateMock,
            };
          }
          if (_table === 'github_repos') {
            return {
              upsert: upsertMock,
              select: vi.fn().mockReturnValue({
                is: vi.fn().mockReturnValue({
                  limit: vi.fn().mockResolvedValue({
                    data: [
                      {
                        id: 'repo-uuid-1',
                        repo_name: 'owner/vibe-tool',
                        description: 'AI code assistant',
                      },
                    ],
                    error: null,
                  }),
                }),
              }),
              update: updateMock,
            };
          }
          return {};
        }),
      } as unknown as ReturnType<typeof supabaseServer.createSupabaseServerClient>;

      const result = await syncAllFeeds({
        supabaseClient: mockSupabase,
        feedSources: [
          { url: 'https://example.com/rss', source: 'TechCrunch', category: 'tech' },
        ],
      });

      expect(result.articlesFetched).toBe(2); // 1 RSS + 1 HN (deduped)
      expect(result.articlesInserted).toBe(2);
      expect(result.reposFetched).toBe(1);
      expect(result.reposInserted).toBe(1);
      expect(result.articlesSummarized).toBe(1);
      expect(result.errors).toEqual([]);

      // Verify articles upsert
      expect(upsertMock).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ url: 'https://example.com/art-1' }),
          expect.objectContaining({ url: 'https://example.com/hn-1' }),
        ]),
        { onConflict: 'url', ignoreDuplicates: true }
      );

      // Verify repos upsert
      expect(upsertMock).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ repo_name: 'owner/vibe-tool' }),
        ]),
        { onConflict: 'repo_name', ignoreDuplicates: false }
      );

      // Verify AI updates
      expect(updateMock).toHaveBeenCalledWith({
        ai_summary: '• Điểm tin tóm tắt bài viết 1',
      });
      expect(updateMock).toHaveBeenCalledWith({
        ai_vibe_note: 'Công cụ hỗ trợ developer viết mã nhanh bằng AI.',
      });
    });

    it('records errors without crashing if upsert fails', async () => {
      vi.spyOn(rssParser, 'fetchRssFeed').mockResolvedValue([
        {
          title: 'Article 1',
          url: 'https://example.com/art-1',
          source: 'TechCrunch',
          category: 'tech',
          excerpt: 'Excerpt 1',
          published_at: '2026-11-17T00:00:00.000Z',
        },
      ]);
      vi.spyOn(hnParser, 'fetchHackerNewsTop').mockResolvedValue([]);
      vi.spyOn(ghParser, 'fetchGitHubTrendingRepos').mockResolvedValue([]);

      const mockSupabase = {
        from: vi.fn().mockReturnValue({
          upsert: vi.fn().mockResolvedValue({
            error: { message: 'Database connection refused' },
          }),
          select: vi.fn().mockReturnValue({
            is: vi.fn().mockReturnValue({
              order: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue({ data: null, error: null }),
              }),
              limit: vi.fn().mockResolvedValue({ data: null, error: null }),
            }),
          }),
        }),
      } as unknown as ReturnType<typeof supabaseServer.createSupabaseServerClient>;

      const result = await syncAllFeeds({
        supabaseClient: mockSupabase,
        feedSources: [{ url: 'https://example.com/feed', source: 'Test', category: 'tech' }],
        batchSummarize: false,
      });

      expect(result.articlesFetched).toBe(1);
      expect(result.articlesInserted).toBe(0);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('Database connection refused');
    });

    it('captures Supabase update errors during summarization and vibe note annotation', async () => {
      vi.spyOn(rssParser, 'fetchRssFeed').mockResolvedValue([]);
      vi.spyOn(hnParser, 'fetchHackerNewsTop').mockResolvedValue([]);
      vi.spyOn(ghParser, 'fetchGitHubTrendingRepos').mockResolvedValue([]);

      vi.spyOn(geminiClient, 'batchSummarizeArticles').mockResolvedValue({
        'art-1': '• Summary',
      });
      vi.spyOn(geminiClient, 'generateVibeRepoNotes').mockResolvedValue({
        'owner/repo': 'Vibe note',
      });

      const mockSupabase = {
        from: vi.fn().mockImplementation((table: string) => {
          if (table === 'articles') {
            return {
              upsert: vi.fn().mockResolvedValue({ error: null }),
              select: vi.fn().mockReturnValue({
                is: vi.fn().mockReturnValue({
                  order: vi.fn().mockReturnValue({
                    limit: vi.fn().mockResolvedValue({
                      data: [{ id: 'art-1', title: 'Art 1', excerpt: '', category: 'tech' }],
                      error: null,
                    }),
                  }),
                }),
              }),
              update: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({ error: { message: 'Row locked' } }),
              }),
            };
          }
          if (table === 'github_repos') {
            return {
              upsert: vi.fn().mockResolvedValue({ error: null }),
              select: vi.fn().mockReturnValue({
                is: vi.fn().mockReturnValue({
                  limit: vi.fn().mockResolvedValue({
                    data: [{ id: 'repo-1', repo_name: 'owner/repo', description: '' }],
                    error: null,
                  }),
                }),
              }),
              update: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({ error: { message: 'Repo update failed' } }),
              }),
            };
          }
          return {};
        }),
      } as unknown as ReturnType<typeof supabaseServer.createSupabaseServerClient>;

      const result = await syncAllFeeds({
        supabaseClient: mockSupabase,
        feedSources: [],
      });

      expect(result.articlesSummarized).toBe(0);
      expect(result.errors).toContain('Failed to update ai_summary for article art-1: Row locked');
      expect(result.errors).toContain('Failed to update ai_vibe_note for repo owner/repo: Repo update failed');
    });
  });

  describe('fetch-news route handler', () => {
    it('exports dynamic = "force-dynamic" and maxDuration = 60', () => {
      expect(fetchNewsRoute.dynamic).toBe('force-dynamic');
      expect(fetchNewsRoute.maxDuration).toBe(60);
    });

    it('returns 401 when unauthorized for GET and POST', async () => {
      process.env.CRON_SECRET = 'secret123';
      const unauthReq = new Request('http://localhost:3000/api/cron/fetch-news');

      const getRes = await fetchNewsGet(unauthReq);
      expect(getRes.status).toBe(401);
      const getJson = await getRes.json();
      expect(getJson.error).toBe('Unauthorized');

      const postRes = await fetchNewsPost(unauthReq);
      expect(postRes.status).toBe(401);
    });

    it('returns 200 with sync result when authorized and successful', async () => {
      process.env.CRON_SECRET = 'secret123';
      vi.spyOn(syncService, 'syncAllFeeds').mockResolvedValue({
        articlesFetched: 15,
        articlesInserted: 15,
        articlesSummarized: 5,
        reposFetched: 8,
        reposInserted: 8,
        errors: [],
      });

      const authReq = new Request('http://localhost:3000/api/cron/fetch-news', {
        headers: { Authorization: 'Bearer secret123' },
      });

      const getRes = await fetchNewsGet(authReq);
      expect(getRes.status).toBe(200);
      const data = await getRes.json();
      expect(data.success).toBe(true);
      expect(data.timestamp).toBeDefined();
      expect(data.articlesFetched).toBe(15);
      expect(data.articlesInserted).toBe(15);
      expect(data.articlesSummarized).toBe(5);
    });

    it('returns 200 with success: false when partial errors exist but items were persisted', async () => {
      process.env.CRON_SECRET = 'secret123';
      vi.spyOn(syncService, 'syncAllFeeds').mockResolvedValue({
        articlesFetched: 10,
        articlesInserted: 5,
        articlesSummarized: 0,
        reposFetched: 0,
        reposInserted: 0,
        errors: ['One feed failed'],
      });

      const authReq = new Request('http://localhost:3000/api/cron/fetch-news', {
        headers: { Authorization: 'Bearer secret123' },
      });

      const getRes = await fetchNewsGet(authReq);
      expect(getRes.status).toBe(200);
      const data = await getRes.json();
      expect(data.success).toBe(false);
      expect(data.errors).toEqual(['One feed failed']);
    });

    it('returns 500 when database persistence completely fails', async () => {
      process.env.CRON_SECRET = 'secret123';
      vi.spyOn(syncService, 'syncAllFeeds').mockResolvedValue({
        articlesFetched: 10,
        articlesInserted: 0,
        articlesSummarized: 0,
        reposFetched: 5,
        reposInserted: 0,
        errors: ['Database connection refused'],
      });

      const authReq = new Request('http://localhost:3000/api/cron/fetch-news', {
        headers: { Authorization: 'Bearer secret123' },
      });

      const getRes = await fetchNewsGet(authReq);
      expect(getRes.status).toBe(500);
      const data = await getRes.json();
      expect(data.success).toBe(false);
      expect(data.errors).toContain('Database connection refused');
    });

    it('returns 200 for POST when authorized with x-cron-secret', async () => {
      process.env.CRON_SECRET = 'secret123';
      vi.spyOn(syncService, 'syncAllFeeds').mockResolvedValue({
        articlesFetched: 10,
        articlesInserted: 10,
        articlesSummarized: 3,
        reposFetched: 5,
        reposInserted: 5,
        errors: [],
      });

      const authReq = new Request('http://localhost:3000/api/cron/fetch-news', {
        method: 'POST',
        headers: { 'x-cron-secret': 'secret123' },
      });

      const postRes = await fetchNewsPost(authReq);
      expect(postRes.status).toBe(200);
      const data = await postRes.json();
      expect(data.success).toBe(true);
      expect(data.articlesFetched).toBe(10);
    });

    it('returns 500 when syncAllFeeds throws an unexpected error', async () => {
      process.env.CRON_SECRET = 'secret123';
      vi.spyOn(syncService, 'syncAllFeeds').mockRejectedValue(new Error('Fatal ingestion crash'));

      const authReq = new Request('http://localhost:3000/api/cron/fetch-news', {
        headers: { Authorization: 'Bearer secret123' },
      });

      const getRes = await fetchNewsGet(authReq);
      expect(getRes.status).toBe(500);
      const data = await getRes.json();
      expect(data.success).toBe(false);
      expect(data.error).toBe('Fatal ingestion crash');
    });
  });

  describe('morning-brief route handler', () => {
    it('exports dynamic = "force-dynamic" and maxDuration = 60', () => {
      expect(morningBriefRoute.dynamic).toBe('force-dynamic');
      expect(morningBriefRoute.maxDuration).toBe(60);
    });

    it('returns 401 when unauthorized for GET and POST', async () => {
      process.env.CRON_SECRET = 'secret123';
      const unauthReq = new Request('http://localhost:3000/api/cron/morning-brief');

      const getRes = await morningBriefGet(unauthReq);
      expect(getRes.status).toBe(401);
      const getJson = await getRes.json();
      expect(getJson.error).toBe('Unauthorized');

      const postRes = await morningBriefPost(unauthReq);
      expect(postRes.status).toBe(401);
    });

    it('returns 500 gracefully when Supabase client fails to initialize', async () => {
      process.env.CRON_SECRET = 'secret123';
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      delete process.env.SUPABASE_URL;

      const authReq = new Request('http://localhost:3000/api/cron/morning-brief', {
        headers: { Authorization: 'Bearer secret123' },
      });

      const res = await morningBriefGet(authReq);
      expect(res.status).toBe(500);
      const data = await res.json();
      expect(data.success).toBe(false);
      expect(data.error).toContain('Supabase');
    });

    it('generates morning brief and upserts into morning_briefs table when authorized', async () => {
      process.env.CRON_SECRET = 'secret123';

      vi.spyOn(geminiClient, 'generateMorningBrief').mockResolvedValue({
        markdown: '# ☕ Bản Tin Sáng 3 Phút\n\n## 📌 Điểm Tin Nổi Bật\n• Tin 1',
        key_takeaways: ['Takeaway 1', 'Takeaway 2'],
        top_repo_ids: ['owner/vibe-tool'],
      });

      const upsertMock = vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({
            data: {
              id: 'brief-123',
              date: new Date().toISOString().slice(0, 10),
              content_markdown: '# ☕ Bản Tin Sáng 3 Phút',
              key_takeaways: ['Takeaway 1', 'Takeaway 2'],
              top_repos: [],
            },
            error: null,
          }),
        }),
      });

      const mockSupabase = {
        from: vi.fn().mockImplementation((table: string) => {
          if (table === 'articles') {
            return {
              select: vi.fn().mockReturnValue({
                order: vi.fn().mockReturnValue({
                  limit: vi.fn().mockResolvedValue({
                    data: [
                      {
                        id: 'a1',
                        title: 'Tech News 1',
                        url: 'https://example.com/1',
                        source: 'TechCrunch',
                        category: 'tech',
                        excerpt: 'Excerpt 1',
                        ai_summary: '• AI summary 1',
                        published_at: '2026-11-17T00:00:00.000Z',
                      },
                    ],
                    error: null,
                  }),
                }),
              }),
            };
          }
          if (table === 'github_repos') {
            const queryBuilder: any = {};
            queryBuilder.order = vi.fn().mockReturnValue(queryBuilder);
            queryBuilder.limit = vi.fn().mockResolvedValue({
              data: [
                {
                  id: 'r1',
                  repo_name: 'owner/vibe-tool',
                  url: 'https://github.com/owner/vibe-tool',
                  stars: 1000,
                  stars_today: 50,
                  description: 'A vibe coding tool',
                  language: 'TypeScript',
                  vibe_tags: ['cursor'],
                },
              ],
              error: null,
            });
            return {
              select: vi.fn().mockReturnValue(queryBuilder),
            };
          }
          if (table === 'morning_briefs') {
            return {
              upsert: upsertMock,
            };
          }
          return {};
        }),
      } as unknown as ReturnType<typeof supabaseServer.createSupabaseServerClient>;

      vi.spyOn(supabaseServer, 'createSupabaseServerClient').mockReturnValue(mockSupabase);

      const authReq = new Request('http://localhost:3000/api/cron/morning-brief', {
        headers: { Authorization: 'Bearer secret123' },
      });

      const res = await morningBriefGet(authReq);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.brief).toBeDefined();
      expect(data.date).toBe(new Date().toISOString().slice(0, 10));

      expect(upsertMock).toHaveBeenCalledWith(
        expect.objectContaining({
          date: new Date().toISOString().slice(0, 10),
          content_markdown: expect.stringContaining('Bản Tin Sáng 3 Phút'),
          key_takeaways: ['Takeaway 1', 'Takeaway 2'],
          top_repos: expect.arrayContaining([
            expect.objectContaining({ repo_name: 'owner/vibe-tool' }),
          ]),
        }),
        { onConflict: 'date' }
      );
    });

    it('returns 500 when upserting morning brief into Supabase fails', async () => {
      process.env.CRON_SECRET = 'secret123';

      vi.spyOn(geminiClient, 'generateMorningBrief').mockResolvedValue({
        markdown: '# ☕ Bản Tin Sáng 3 Phút',
        key_takeaways: ['Takeaway 1'],
        top_repo_ids: [],
      });

      const mockSupabase = {
        from: vi.fn().mockImplementation((table: string) => {
          if (table === 'articles') {
            return {
              select: vi.fn().mockReturnValue({
                order: vi.fn().mockReturnValue({
                  limit: vi.fn().mockResolvedValue({ data: [], error: null }),
                }),
              }),
            };
          }
          if (table === 'github_repos') {
            const queryBuilder: any = {};
            queryBuilder.order = vi.fn().mockReturnValue(queryBuilder);
            queryBuilder.limit = vi.fn().mockResolvedValue({ data: [], error: null });
            return {
              select: vi.fn().mockReturnValue(queryBuilder),
            };
          }
          if (table === 'morning_briefs') {
            return {
              upsert: vi.fn().mockReturnValue({
                select: vi.fn().mockReturnValue({
                  single: vi.fn().mockResolvedValue({
                    data: null,
                    error: { message: 'Unique constraint violation on date' },
                  }),
                }),
              }),
            };
          }
          return {};
        }),
      } as unknown as ReturnType<typeof supabaseServer.createSupabaseServerClient>;

      vi.spyOn(supabaseServer, 'createSupabaseServerClient').mockReturnValue(mockSupabase);

      const authReq = new Request('http://localhost:3000/api/cron/morning-brief', {
        headers: { Authorization: 'Bearer secret123' },
      });

      const res = await morningBriefPost(authReq);
      expect(res.status).toBe(500);
      const data = await res.json();
      expect(data.success).toBe(false);
      expect(data.error).toContain('Unique constraint violation on date');
    });
  });
});
