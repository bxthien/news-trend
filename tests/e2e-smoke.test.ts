import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getInitialDashboardData,
  MOCK_ARTICLES,
  MOCK_REPOS,
  MOCK_BRIEF,
} from '../src/lib/mock-data';
import Home from '../src/app/page';
import { seedMockData } from '../scripts/seed-mock-data';
import * as serverDb from '../src/lib/supabase/server';

describe('Dashboard Data Hydration & Smoke Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_KEY;
    vi.restoreAllMocks();
  });

  it('provides complete mock data bundle for immediate local preview', () => {
    const data = getInitialDashboardData();
    expect(data.articles.length).toBeGreaterThan(0);
    expect(data.repos.length).toBeGreaterThan(0);
    expect(data.brief).not.toBeNull();
    expect(data.isDemo).toBe(true);

    // Check Vietnamese AI summaries on every article
    for (const article of data.articles) {
      expect(article.ai_summary).toBeDefined();
      expect(typeof article.ai_summary).toBe('string');
      expect((article.ai_summary as string).length).toBeGreaterThan(10);
      expect((article.ai_summary as string).includes('•')).toBe(true);
    }

    // Check categories coverage: Tech, Markets, World
    const categories = new Set(data.articles.map((a) => a.category));
    expect(categories.has('tech')).toBe(true);
    expect(categories.has('markets')).toBe(true);
    expect(categories.has('world')).toBe(true);

    // Check vibe-coding repos
    const repoNames = data.repos.map((r) => r.repo_name);
    expect(repoNames.some((name) => name.includes('agent-review-cli'))).toBe(true);
    expect(repoNames.some((name) => name.includes('cursor-auto-rules'))).toBe(true);
    expect(repoNames.some((name) => name.includes('vibe-coder-kit'))).toBe(true);

    for (const repo of data.repos) {
      expect(repo.stars_today).toBeGreaterThan(0);
      expect(repo.ai_vibe_note).toBeDefined();
      expect(typeof repo.ai_vibe_note).toBe('string');
      expect(repo.vibe_tags.length).toBeGreaterThan(0);
    }

    // Check brief integrity
    expect(data.brief?.content_markdown).toBeDefined();
    expect(data.brief?.key_takeaways?.length).toBeGreaterThan(0);
    expect(Array.isArray(data.brief?.top_repos)).toBe(true);
  });

  it('renders page component smoothly in Demo Mode when Supabase is unconfigured', async () => {
    const pageJsx = await Home();
    render(pageJsx);

    // Demo notification banner should be visible
    expect(
      screen.getByText(/Đang hiển thị dữ liệu mẫu \(Demo Mode\)/i)
    ).toBeDefined();

    // Verify key elements from mock data are displayed
    expect(screen.getByText(MOCK_ARTICLES[0].title)).toBeDefined();
    expect(screen.getByText(MOCK_BRIEF.key_takeaways[0])).toBeDefined();
  });

  it('renders live data without Demo banner when Supabase returns valid records', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-key';

    const mockLiveArticle = {
      id: 'live-art-1',
      title: 'Live Supabase Article Realtime Headline',
      url: 'https://example.com/live',
      source: 'Reuters',
      category: 'tech',
      excerpt: 'Live excerpt from database.',
      ai_summary: '• Live summary fetched from Supabase.',
      published_at: new Date().toISOString(),
      is_read: false,
      created_at: new Date().toISOString(),
    };

    const mockSupabaseClient = {
      from: vi.fn((table: string) => {
        if (table === 'articles') {
          return {
            select: vi.fn().mockReturnThis(),
            order: vi.fn().mockReturnThis(),
            limit: vi.fn().mockResolvedValue({ data: [mockLiveArticle], error: null }),
          };
        }
        if (table === 'github_repos') {
          return {
            select: vi.fn().mockReturnThis(),
            order: vi.fn().mockReturnThis(),
            limit: vi.fn().mockResolvedValue({ data: [MOCK_REPOS[0]], error: null }),
          };
        }
        if (table === 'morning_briefs') {
          return {
            select: vi.fn().mockReturnThis(),
            order: vi.fn().mockReturnThis(),
            limit: vi.fn().mockReturnThis(),
            maybeSingle: vi.fn().mockResolvedValue({ data: MOCK_BRIEF, error: null }),
          };
        }
        return {
          select: vi.fn().mockReturnThis(),
          order: vi.fn().mockReturnThis(),
          limit: vi.fn().mockResolvedValue({ data: [], error: null }),
        };
      }),
    };

    vi.spyOn(serverDb, 'createSupabaseServerClient').mockReturnValue(
      mockSupabaseClient as unknown as ReturnType<typeof serverDb.createSupabaseServerClient>
    );

    const pageJsx = await Home();
    render(pageJsx);

    // Live article title must be rendered
    expect(screen.getByText('Live Supabase Article Realtime Headline')).toBeDefined();

    // Demo notification banner should NOT be present
    expect(screen.queryByText(/Đang hiển thị dữ liệu mẫu \(Demo Mode\)/i)).toBeNull();
  });

  it('logs console warning when Supabase live query returns errors and falls back to demo mode', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-key';

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const mockSupabaseClient = {
      from: vi.fn((table: string) => ({
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn(() => ({
          maybeSingle: vi.fn().mockResolvedValue({
            data: null,
            error: { message: `permission denied for table ${table}` },
          }),
          then: (resolve: (val: any) => void) =>
            resolve({
              data: null,
              error: { message: `permission denied for table ${table}` },
            }),
        })),
      })),
    };

    vi.spyOn(serverDb, 'createSupabaseServerClient').mockReturnValue(
      mockSupabaseClient as unknown as ReturnType<typeof serverDb.createSupabaseServerClient>
    );

    const pageJsx = await Home();
    render(pageJsx);

    expect(warnSpy).toHaveBeenCalledWith(
      '[Page] Supabase articles error:',
      expect.objectContaining({ message: 'permission denied for table articles' })
    );

    // Should fall back to demo mode
    expect(
      screen.getByText(/Đang hiển thị dữ liệu mẫu \(Demo Mode\)/i)
    ).toBeDefined();
  });

  it('seeds mock data into Supabase via seedMockData script successfully', async () => {
    const mockUpsert = vi.fn().mockResolvedValue({ data: null, error: null });
    const mockClient = {
      from: vi.fn().mockReturnValue({
        upsert: mockUpsert,
      }),
    };

    const result = await seedMockData(mockClient as unknown as any);

    expect(result.success).toBe(true);
    expect(result.articlesCount).toBe(MOCK_ARTICLES.length);
    expect(result.reposCount).toBe(MOCK_REPOS.length);
    expect(result.briefDate).toBe(MOCK_BRIEF.date);

    // Check that from() was called for articles, github_repos, morning_briefs
    expect(mockClient.from).toHaveBeenCalledWith('articles');
    expect(mockClient.from).toHaveBeenCalledWith('github_repos');
    expect(mockClient.from).toHaveBeenCalledWith('morning_briefs');
  });

  it('throws descriptive error if Supabase upsert fails during seeding', async () => {
    const mockClient = {
      from: vi.fn().mockReturnValue({
        upsert: vi.fn().mockResolvedValue({
          data: null,
          error: { message: 'Network connection refused' },
        }),
      }),
    };

    await expect(seedMockData(mockClient as unknown as any)).rejects.toThrow(
      /Failed to seed articles: Network connection refused/
    );
  });
});
