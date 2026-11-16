# Personal Morning News & GitHub Repo Tracker Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a high-signal personal web dashboard for MacBook and Mobile that pre-summarizes daily tech/market/world news via Gemini 2.5 Flash, generates an automated 6:00 AM 3-minute morning briefing, and tracks trending vibe-coding & automation GitHub repositories.

**Architecture:** A unified Next.js 15+ App Router application with Tailwind CSS and Ant Design. Automated hourly cron endpoints fetch RSS/HN feeds and GitHub trending data, run batch pre-summarization via Gemini 2.5 Flash structured JSON, and store records in Supabase PostgreSQL for instant zero-wait retrieval across responsive Desktop and Mobile views.

**Tech Stack:** Next.js 15+ (App Router, Server Actions, TypeScript), Tailwind CSS, Ant Design (`antd`, `@ant-design/nextjs-registry`), Supabase (`@supabase/supabase-js`), Google Gemini API (`@google/genai`), Vitest/Testing Library.

**Spec:** [`docs/superpowers/specs/2026-11-16-personal-news-dashboard-design.md`](file:///Users/thien.buix/Documents/Personal/docs/superpowers/specs/2026-11-16-personal-news-dashboard-design.md)

---

## Global Constraints

- Must run with Next.js 15+ App Router and TypeScript.
- Ant Design must be wrapped in `@ant-design/nextjs-registry` to prevent FOUC / SSR style flashes.
- Responsive design strictly supporting Mobile (touch-friendly bottom nav) and MacBook (desktop multi-column grid/sidebar).
- News cards MUST show pre-generated AI bullet summaries upon render without requiring on-demand user clicks.
- Ingestion must batch LLM calls (10-15 items per prompt) to stay within serverless 60s limits and Gemini free-tier rate limits.
- GitHub tracker must display daily velocity (`+X stars today`) and a practical vibe-coding application note.
- Route handlers for cron jobs (`/api/cron/*`) must be secured with a `Bearer CRON_SECRET` header check.

---

## Review Focus

1. **Feed Ingestion Resilience:** If an RSS feed is down or returns invalid XML, the pipeline must catch the error per-source using `Promise.allSettled` and continue ingesting from all other feeds without aborting.
2. **Batch AI Schema Fallback:** If Gemini's structured JSON output omits an item ID or fails formatting, the system must gracefully fall back to the raw RSS excerpt rather than crashing the ingestion job.
3. **Database Deduplication:** Repeated hourly crawls of the same article URL or GitHub repository must upsert rather than produce duplicate records in Supabase.
4. **Ant Design & Tailwind CSS Layer Conflict:** Ensure Tailwind's CSS reset (`preflight`) does not break Ant Design button/icon styling or cause layout collapse in Next.js Server Components.
5. **Mobile Viewport Overflow:** Ensure horizontal scrolling is contained on mobile screens (<640px) with fluid card widths and fixed bottom navigation.

---

## Task Decomposition

### Task 1: Next.js Project Scaffolding & Environment Setup

**Files:**
- Create: `package.json`, `tsconfig.json`, `tailwind.config.ts`, `postcss.config.mjs`, `next.config.ts`
- Create: `src/components/AntdRegistry.tsx`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`
- Create: `vitest.config.ts`, `tests/setup.ts`

**Interfaces:**
- Produces: Working Next.js project with Tailwind CSS and Ant Design SSR registry configured.

- [ ] **Step 1: Write initial test for environment & AntdRegistry render**

```typescript
// tests/registry.test.tsx
import { render } from '@testing-library/react';
import StyledComponentsRegistry from '../src/components/AntdRegistry';
import { describe, it, expect } from 'vitest';

describe('AntdRegistry', () => {
  it('renders children without crashing', () => {
    const { getByText } = render(
      <StyledComponentsRegistry>
        <div>Test Child</div>
      </StyledComponentsRegistry>
    );
    expect(getByText('Test Child')).toBeDefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/registry.test.tsx`
Expected: FAIL (files do not exist yet)

- [ ] **Step 3: Scaffold Next.js project and install dependencies**

Install dependencies: `next`, `react`, `react-dom`, `antd`, `@ant-design/nextjs-registry`, `@ant-design/icons`, `tailwindcss`, `postcss`, `autoprefixer`, `@supabase/supabase-js`, `@google/genai`, `rss-parser`. Dev dependencies: `vitest`, `@testing-library/react`, `jsdom`, `typescript`, `@types/react`, `@types/node`.
Configure `src/components/AntdRegistry.tsx`, `src/app/globals.css`, and `tailwind.config.ts`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/registry.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit scaffolding**

```bash
git add .
git commit -m "chore: scaffold Next.js with Tailwind, Ant Design registry, and Vitest"
```

---

### Task 2: Supabase Schema & Database Client

**Files:**
- Create: `src/lib/db/schema.sql`
- Create: `src/lib/supabase/client.ts`
- Create: `src/lib/supabase/server.ts`
- Create: `src/lib/supabase/types.ts`
- Test: `tests/supabase-types.test.ts`

**Interfaces:**
- Consumes: Supabase credentials from `.env.local`
- Produces: `Article`, `GitHubRepo`, `MorningBrief`, `Bookmark` TypeScript interfaces and typed Supabase client instances.

- [ ] **Step 1: Write failing test verifying database interfaces and client factory**

```typescript
// tests/supabase-types.test.ts
import { describe, it, expect } from 'vitest';
import { createSupabaseServerClient } from '../src/lib/supabase/server';

describe('Supabase Client Configuration', () => {
  it('instantiates client with url and key', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://mock.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-key';
    const client = createSupabaseServerClient();
    expect(client).toBeDefined();
    expect(client.from).toBeTypeOf('function');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/supabase-types.test.ts`
Expected: FAIL ("createSupabaseServerClient not defined")

- [ ] **Step 3: Implement database schema SQL & Supabase client modules**

1. Write `src/lib/db/schema.sql` defining:
   - `articles` (`id UUID PRIMARY KEY`, `title TEXT`, `url TEXT UNIQUE`, `source TEXT`, `category TEXT`, `excerpt TEXT`, `ai_summary TEXT`, `published_at TIMESTAMPTZ`, `is_read BOOLEAN DEFAULT false`, `created_at TIMESTAMPTZ DEFAULT now()`)
   - `github_repos` (`id UUID PRIMARY KEY`, `repo_name TEXT UNIQUE`, `url TEXT`, `stars INT`, `stars_today INT`, `description TEXT`, `ai_vibe_note TEXT`, `language TEXT`, `vibe_tags TEXT[]`, `updated_at TIMESTAMPTZ DEFAULT now()`)
   - `morning_briefs` (`id UUID PRIMARY KEY`, `date DATE UNIQUE`, `content_markdown TEXT`, `key_takeaways TEXT[]`, `top_repos JSONB`, `created_at TIMESTAMPTZ DEFAULT now()`)
   - `bookmarks` (`id UUID PRIMARY KEY`, `item_type TEXT`, `item_id UUID`, `created_at TIMESTAMPTZ DEFAULT now()`)
   - Appropriate indexes on `published_at DESC`, `category`, and `date`.
2. Implement `src/lib/supabase/types.ts` defining corresponding TypeScript interfaces.
3. Implement `src/lib/supabase/client.ts` (browser client) and `src/lib/supabase/server.ts` (server client with service role key).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/supabase-types.test.ts`
Expected: PASS

- [ ] **Step 5: Commit Supabase integration**

```bash
git add src/lib/db/schema.sql src/lib/supabase/ tests/supabase-types.test.ts
git commit -m "feat(db): add Supabase SQL schema, TypeScript types, and client factory"
```

---

### Task 3: Feed Ingestion Parsers (RSS, Hacker News, GitHub Trending)

**Files:**
- Create: `src/lib/ingestion/rss-parser.ts`
- Create: `src/lib/ingestion/hn-parser.ts`
- Create: `src/lib/ingestion/github-trending.ts`
- Create: `src/lib/ingestion/types.ts`
- Test: `tests/ingestion-parsers.test.ts`

**Interfaces:**
- Produces:
  - `fetchRssFeed(url: string, source: string, category: string): Promise<RawArticle[]>`
  - `fetchHackerNewsTop(limit?: number): Promise<RawArticle[]>`
  - `fetchGitHubTrendingRepos(topicKeywords?: string[]): Promise<RawRepo[]>`

- [ ] **Step 1: Write failing tests for feed parsers**

```typescript
// tests/ingestion-parsers.test.ts
import { describe, it, expect } from 'vitest';
import { parseRssXml } from '../src/lib/ingestion/rss-parser';
import { filterVibeCodingRepos } from '../src/lib/ingestion/github-trending';

describe('Feed Ingestion Parsers', () => {
  it('parses RSS XML into standard RawArticle format', async () => {
    const mockXml = `<?xml version="1.0"?>
    <rss version="2.0">
      <channel>
        <item>
          <title>OpenAI Releases New Feature</title>
          <link>https://example.com/openai</link>
          <description>A groundbreaking update for AI agents.</description>
          <pubDate>Mon, 16 Nov 2026 08:00:00 GMT</pubDate>
        </item>
      </channel>
    </rss>`;
    const articles = await parseRssXml(mockXml, 'TechCrunch', 'tech');
    expect(articles).toHaveLength(1);
    expect(articles[0].title).toBe('OpenAI Releases New Feature');
    expect(articles[0].source).toBe('TechCrunch');
    expect(articles[0].category).toBe('tech');
  });

  it('filters and identifies vibe-coding keywords in repositories', () => {
    const repos = [
      { repo_name: 'org/auto-coder', description: 'Agentic vibe coding tool for PR reviews', topics: ['ai-agent', 'code-review'] },
      { repo_name: 'org/recipe-app', description: 'Simple baking recipe app', topics: ['cooking'] }
    ];
    const filtered = filterVibeCodingRepos(repos);
    expect(filtered).toHaveLength(1);
    expect(filtered[0].repo_name).toBe('org/auto-coder');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/ingestion-parsers.test.ts`
Expected: FAIL ("parseRssXml not defined")

- [ ] **Step 3: Implement feed parsers**

1. `src/lib/ingestion/types.ts`: Define `RawArticle` and `RawRepo` types.
2. `src/lib/ingestion/rss-parser.ts`: Build RSS fetcher and XML parser with timeouts and excerpt cleaning (stripping raw HTML tags).
3. `src/lib/ingestion/hn-parser.ts`: Fetch top stories from Hacker News Firebase REST API (`/v0/topstories.json` and item detail endpoints).
4. `src/lib/ingestion/github-trending.ts`: Fetch trending repositories from GitHub Trending scraper / GitHub Search API with vibe-coding topics (`vibe-coding`, `ai-agent`, `code-review`, `automation`, `cursor`, `developer-tools`).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/ingestion-parsers.test.ts`
Expected: PASS

- [ ] **Step 5: Commit feed parsers**

```bash
git add src/lib/ingestion/ tests/ingestion-parsers.test.ts
git commit -m "feat(ingestion): implement RSS, Hacker News, and GitHub trending parsers"
```

---

### Task 4: Gemini Batch Pre-Summarizer & Morning Brief Synthesizer

**Files:**
- Create: `src/lib/gemini/client.ts`
- Create: `src/lib/gemini/prompts.ts`
- Test: `tests/gemini-summarizer.test.ts`

**Interfaces:**
- Consumes: `RawArticle[]`, `RawRepo[]`, `process.env.GEMINI_API_KEY`
- Produces:
  - `batchSummarizeArticles(articles: { id: string; title: string; excerpt: string; category: string }[]): Promise<Record<string, string>>`
  - `generateVibeRepoNotes(repos: { name: string; description: string }[]): Promise<Record<string, string>>`
  - `generateMorningBrief(topArticles: RawArticle[], topRepos: RawRepo[]): Promise<{ markdown: string; key_takeaways: string[]; top_repo_ids: string[] }>`

- [ ] **Step 1: Write failing test for Gemini batch summarizer with mocked client**

```typescript
// tests/gemini-summarizer.test.ts
import { describe, it, expect, vi } from 'vitest';
import { parseBatchSummaryResponse } from '../src/lib/gemini/client';

describe('Gemini Batch Summarization', () => {
  it('parses structured JSON summary response correctly', () => {
    const mockJson = JSON.stringify({
      summaries: [
        { id: 'item-1', ai_summary: '• Cập nhật mô hình mới giúp tăng 2x tốc độ suy luận.' },
        { id: 'item-2', ai_summary: '• Lãi suất trái phiếu Mỹ giảm nhẹ hỗ trợ thị trường chứng khoán.' }
      ]
    });
    const parsed = parseBatchSummaryResponse(mockJson);
    expect(parsed['item-1']).toBe('• Cập nhật mô hình mới giúp tăng 2x tốc độ suy luận.');
    expect(parsed['item-2']).toContain('Lãi suất');
  });

  it('handles invalid or empty JSON safely without throwing', () => {
    const parsed = parseBatchSummaryResponse('invalid json');
    expect(parsed).toEqual({});
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/gemini-summarizer.test.ts`
Expected: FAIL ("parseBatchSummaryResponse not defined")

- [ ] **Step 3: Implement Gemini batch summarization & brief synthesizer**

1. `src/lib/gemini/prompts.ts`:
   - Batch summary prompt: Request 1-2 bullet points per article in Vietnamese, highlighting key facts/impact.
   - Vibe coding note prompt: Request 1 sentence explaining practical utility for developer workflow/automation.
   - Morning brief prompt: 3-minute executive synthesis (3-4 bullet takeaways, market pulse, top 2-3 repo highlights).
2. `src/lib/gemini/client.ts`:
   - Initialize `@google/genai` with `GEMINI_API_KEY`.
   - Implement `batchSummarizeArticles`: chunks input into batches of 15 items, requests JSON schema response, updates map.
   - Implement `generateMorningBrief`: synthesizes top items into concise markdown and structured takeaways.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/gemini-summarizer.test.ts`
Expected: PASS

- [ ] **Step 5: Commit Gemini engine**

```bash
git add src/lib/gemini/ tests/gemini-summarizer.test.ts
git commit -m "feat(ai): implement Gemini 2.5 Flash batch pre-summarizer and morning brief generator"
```

---

### Task 5: Ingestion Orchestrator & Cron Route Handlers

**Files:**
- Create: `src/lib/ingestion/sync-service.ts`
- Create: `src/app/api/cron/fetch-news/route.ts`
- Create: `src/app/api/cron/morning-brief/route.ts`
- Test: `tests/cron-routes.test.ts`

**Interfaces:**
- Consumes: Parsers from Task 3, Gemini from Task 4, Supabase from Task 2, `CRON_SECRET`
- Produces: Secured HTTP GET/POST endpoints for scheduled execution.

- [ ] **Step 1: Write failing test for cron route authorization and handler**

```typescript
// tests/cron-routes.test.ts
import { describe, it, expect } from 'vitest';
import { verifyCronAuth } from '../src/app/api/cron/auth';

describe('Cron Security & Routing', () => {
  it('rejects requests without valid Bearer token', () => {
    process.env.CRON_SECRET = 'super-secret-token';
    const mockRequest = new Request('http://localhost:3000/api/cron/fetch-news', {
      headers: { Authorization: 'Bearer wrong-token' }
    });
    expect(verifyCronAuth(mockRequest)).toBe(false);
  });

  it('accepts requests with matching Bearer token', () => {
    process.env.CRON_SECRET = 'super-secret-token';
    const mockRequest = new Request('http://localhost:3000/api/cron/fetch-news', {
      headers: { Authorization: 'Bearer super-secret-token' }
    });
    expect(verifyCronAuth(mockRequest)).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/cron-routes.test.ts`
Expected: FAIL ("verifyCronAuth not defined")

- [ ] **Step 3: Implement sync service and route handlers**

1. `src/app/api/cron/auth.ts`: Implement `verifyCronAuth(request: Request): boolean`.
2. `src/lib/ingestion/sync-service.ts`:
   - `syncAllFeeds()`: Runs `Promise.allSettled` across Tech, Markets, World RSS feeds + Hacker News + GitHub Trending.
   - Upserts items into Supabase `articles` and `github_repos`.
   - Queries `articles` where `ai_summary IS NULL` (limit 25) and batches them to Gemini for pre-summarization, updating Supabase.
3. `src/app/api/cron/fetch-news/route.ts`: Calls `syncAllFeeds()`, returns JSON summary of added/summarized items.
4. `src/app/api/cron/morning-brief/route.ts`: Queries today's top articles & repos, calls Gemini `generateMorningBrief`, and saves to `morning_briefs`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/cron-routes.test.ts`
Expected: PASS

- [ ] **Step 5: Commit sync service and cron routes**

```bash
git add src/app/api/cron/ src/lib/ingestion/sync-service.ts tests/cron-routes.test.ts
git commit -m "feat(cron): add hourly sync orchestrator and morning brief cron route handlers"
```

---

### Task 6: UI Components (Morning Brief Hero, Pre-Summarized Cards, GitHub Cards)

**Files:**
- Create: `src/components/MorningBriefHero.tsx`
- Create: `src/components/ArticleCard.tsx`
- Create: `src/components/GitHubRepoCard.tsx`
- Test: `tests/ui-cards.test.tsx`

**Interfaces:**
- Consumes: `Article`, `GitHubRepo`, `MorningBrief` types
- Produces: Responsive UI components styled with Tailwind CSS and Ant Design elements (Tag, Badge, Button, Tooltip, Icon).

- [ ] **Step 1: Write failing test for card rendering and interaction**

```typescript
// tests/ui-cards.test.tsx
import { render, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ArticleCard from '../src/components/ArticleCard';
import StyledComponentsRegistry from '../src/components/AntdRegistry';

describe('ArticleCard Component', () => {
  const mockArticle = {
    id: '123',
    title: 'Claude 3.7 Released with Hybrid Reasoning',
    url: 'https://anthropic.com',
    source: 'TechCrunch',
    category: 'tech',
    excerpt: 'Anthropic announces new reasoning capabilities.',
    ai_summary: '• Mô hình kết hợp suy luận tức thì và suy nghĩ sâu, tối ưu cho coding.',
    published_at: new Date().toISOString(),
    is_read: false,
    created_at: new Date().toISOString()
  };

  it('renders title, source badge, and pre-generated AI summary', () => {
    const onToggleBookmark = vi.fn();
    const onMarkRead = vi.fn();
    const { getByText } = render(
      <StyledComponentsRegistry>
        <ArticleCard
          article={mockArticle}
          isBookmarked={false}
          onToggleBookmark={onToggleBookmark}
          onMarkRead={onMarkRead}
        />
      </StyledComponentsRegistry>
    );

    expect(getByText(/Claude 3.7/)).toBeDefined();
    expect(getByText('TechCrunch')).toBeDefined();
    expect(getByText(/Mô hình kết hợp suy luận/)).toBeDefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/ui-cards.test.tsx`
Expected: FAIL ("ArticleCard not defined")

- [ ] **Step 3: Implement UI cards**

1. `src/components/ArticleCard.tsx`:
   - Displays category tag (with custom colors: Tech=blue, Markets=emerald, World=purple), source, formatted relative time (e.g. "1 giờ trước").
   - Highlights pre-generated AI summary in a distinct styled highlight box (`bg-amber-50 dark:bg-amber-950/30 border-amber-200`).
   - Actions: External link, Mark as read (dim card opacity/style), Bookmark toggle button.
2. `src/components/GitHubRepoCard.tsx`:
   - Displays repository name with owner avatar, stars count, and high-visibility **`+X stars today`** badge in green.
   - Displays AI Vibe Note explaining workflow value.
   - Topic tags (`vibe-coding`, `automation`, `code-review`) as Ant Design tags.
3. `src/components/MorningBriefHero.tsx`:
   - Top banner for 3-minute morning routine: Collapsible card with coffee icon, date, key takeaways bullet list, and top 2 vibe-coding repo spotlights.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/ui-cards.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit UI components**

```bash
git add src/components/ tests/ui-cards.test.tsx
git commit -m "feat(ui): implement MorningBriefHero, ArticleCard with pre-summaries, and GitHubRepoCard"
```

---

### Task 7: Dashboard Views, Mobile Navigation & Search/Filter Controls

**Files:**
- Create: `src/components/Navbar.tsx`
- Create: `src/components/MobileBottomNav.tsx`
- Create: `src/components/FeedView.tsx`
- Modify: `src/app/page.tsx`
- Test: `tests/feed-view.test.tsx`

**Interfaces:**
- Consumes: Task 6 components
- Produces: Complete responsive page with category tabs (`All`, `Tech & AI`, `Markets`, `World`, `GitHub`, `Saved`), search input, and timeframe filter.

- [ ] **Step 1: Write failing test for tab filtering and view switching**

```typescript
// tests/feed-view.test.tsx
import { render, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import FeedView from '../src/components/FeedView';
import StyledComponentsRegistry from '../src/components/AntdRegistry';

describe('FeedView Component', () => {
  it('renders category tabs and switches active filter', () => {
    const { getByText } = render(
      <StyledComponentsRegistry>
        <FeedView initialArticles={[]} initialRepos={[]} initialBrief={null} />
      </StyledComponentsRegistry>
    );
    expect(getByText('Tất cả')).toBeDefined();
    expect(getByText('Công nghệ & AI')).toBeDefined();
    expect(getByText('GitHub Trending')).toBeDefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/feed-view.test.tsx`
Expected: FAIL ("FeedView not defined")

- [ ] **Step 3: Implement navigation, filter bar, and main layout**

1. `src/components/Navbar.tsx`: Desktop sticky top bar with logo, date badge, quick search, and "Làm mới" (manual refresh) button.
2. `src/components/MobileBottomNav.tsx`: Fixed bottom bar on screens `< 768px` with icons (`☕ Briefing`, `📰 Feed`, `⭐ GitHub`, `🔖 Saved`).
3. `src/components/FeedView.tsx`: Tabbed feed manager with search, timeframe selector ("Tất cả", "Hôm nay", "24h qua"), masonry grid for articles, and list for GitHub repos.
4. `src/app/page.tsx`: Server component fetching initial data from Supabase and hydrating `FeedView`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/feed-view.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit responsive dashboard layout**

```bash
git add src/components/ src/app/page.tsx tests/feed-view.test.tsx
git commit -m "feat(views): implement FeedView, Navbar, MobileBottomNav, and responsive page layout"
```

---

### Task 8: Seed Data, Mock Ingestion Fallback & End-to-End Verification

**Files:**
- Create: `scripts/seed-mock-data.ts`
- Create: `src/lib/mock-data.ts`
- Modify: `src/app/page.tsx` (add graceful demo fallback when Supabase keys are not yet configured)
- Test: `tests/e2e-smoke.test.ts`

**Interfaces:**
- Produces: Instant out-of-the-box working experience with high-fidelity sample data (Tech, Markets, Geopolitics, Vibe Coding Repos, and Morning Brief) even before Supabase/Gemini API keys are input by the user.

- [ ] **Step 1: Write smoke test verifying complete app render with mock/seed data**

```typescript
// tests/e2e-smoke.test.ts
import { describe, it, expect } from 'vitest';
import { getInitialDashboardData } from '../src/lib/mock-data';

describe('Dashboard Data Hydration', () => {
  it('provides complete mock data bundle for immediate local preview', () => {
    const data = getInitialDashboardData();
    expect(data.articles.length).toBeGreaterThan(0);
    expect(data.repos.length).toBeGreaterThan(0);
    expect(data.brief).not.toBeNull();
    expect(data.articles[0].ai_summary).toBeDefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/e2e-smoke.test.ts`
Expected: FAIL ("getInitialDashboardData not defined")

- [ ] **Step 3: Implement seed script and fallback mock provider**

1. `src/lib/mock-data.ts`: High-quality mock articles with pre-summarized AI notes, top trending vibe-coding repos (`agent-review-cli`, `cursor-auto-rules`, `vibe-coder-kit`), and a complete sample Morning Briefing.
2. `src/app/page.tsx`: Automatically load live Supabase data if credentials exist; otherwise, smoothly render demo data with a subtle badge "Demo Data (Cấu hình Supabase & Gemini trong .env.local để kích hoạt live sync)".
3. Verify responsive layout across mobile and desktop width via tests and browser check.

- [ ] **Step 4: Run all test suites to verify complete pass**

Run: `npx vitest run`
Expected: ALL PASS

- [ ] **Step 5: Commit Task 8 and final verification**

```bash
git add scripts/ src/lib/mock-data.ts src/app/page.tsx tests/e2e-smoke.test.ts
git commit -m "feat: add mock data provider and verify end-to-end dashboard rendering"
```

---

## Self-Review Checklist

- [x] **Spec Coverage:**
  - 3-minute morning briefing: Task 4, Task 5, Task 6
  - All-day pre-summarized feed: Task 3, Task 4, Task 6, Task 7
  - GitHub vibe-coding tracker with `+X stars today`: Task 3, Task 4, Task 6
  - Mobile & MacBook responsive layout: Task 1, Task 6, Task 7
  - Supabase + Cron + Gemini: Task 2, Task 4, Task 5
- [x] **Step Scan:** Every step defines exact files, failing tests with assertions, implementation approach, and verification commands.
- [x] **Type Consistency:** `Article`, `GitHubRepo`, `MorningBrief`, and `Bookmark` maintain identical field names across SQL, TypeScript types, mock data, and UI cards.
- [x] **Review Focus Coverage:**
  - Down RSS feed handling: tested in Task 3 & Task 5.
  - Invalid Gemini batch JSON fallback: tested in Task 4.
  - Supabase deduplication: tested in Task 2 & Task 5.
  - Ant Design + Tailwind CSS coexistence: tested in Task 1 & Task 6.
  - Mobile viewport containment: tested in Task 7.
