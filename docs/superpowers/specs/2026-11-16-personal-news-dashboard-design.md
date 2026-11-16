# Design Document: Personal Morning News & GitHub Repo Tracker Dashboard

- **Date:** 2026-11-16
- **Status:** Finalized (Incorporated Pre-Summarization)
- **Author:** Antigravity & User

---

## 1. Intent & The Why

The user is an IT engineer heavily leveraging "vibe coding", automated workflows, AI agents, and automated code review in their daily work. They need a single, personal web dashboard optimized for both **MacBook** and **Mobile** that eliminates reading friction:
1. **Morning Rush (3-Minute Fast Skim)**: At 6:00 AM, a concise AI-generated summary distilling the absolute top headlines and high-value vibe-coding/automation GitHub repos to kick off the workday.
2. **Throughout the Day (Pre-Summarized Continuous Feed)**: An always-fresh, categorized feed (Tech & AI, Financial Markets, Geopolitics/War, IT/Jobs, GitHub Trending) continuously updated hourly. **Crucially, all news items and repos are pre-summarized by AI upon ingestion**, so the user never has to wait or click a button—every card already displays an instant, high-signal 1-2 bullet TL;DR.

---

## 2. Core Functional Requirements & UX

### 2.1 The Two-Mode User Experience
1. **Mode 1: ☕ Morning Briefing (Fast Morning Routine)**:
   - Automated 6:00 AM daily briefing synthesized by Gemini 2.5 Flash.
   - Structured into:
     - **Key Takeaways**: 3-4 bullet points covering the biggest global & tech developments.
     - **Market Pulse**: Snapshot of key index/crypto moves.
     - **🚀 Vibe Coding Spotlight**: 2-3 standout repositories with 1-sentence explanations of *why it matters to your coding/automation workflow*.
2. **Mode 2: 📰 All-Day Continuous Feed (Pre-Summarized for Instant Skimming)**:
   - Fresh news updated hourly from RSS feeds and GitHub Trending.
   - Categorized tabs: `All`, `Tech & AI`, `Markets`, `Geopolitics & World`, `GitHub Repos`, and `🔖 Saved`.
   - **Pre-Generated AI Summaries**: Every article card displays:
     - Source badge & publish timestamp.
     - Original title with link.
     - **AI Quick TL;DR**: 1-2 concise bullet points highlighting the core fact/insight, generated in the background so it is instantly readable.
   - **Productivity Controls**:
     - Filter by timeframe: "All", "Today", "Past 24h".
     - Bookmark / Read Later toggle.
     - "Mark as read" visual indicator so you don't re-read old news.

### 2.2 Vibe Coding & Automation GitHub Tracking
- Dedicated tracker view for trending repositories tailored to the user's IT stack.
- Filtering by topics: `vibe-coding`, `ai-agent`, `code-review`, `automation`, `cursor`, `developer-tools`, `llm`.
- Data displayed: Repo name, owner avatar, stars count, **daily star growth (`+X stars today`)**, pre-generated AI note on *how to use it for vibe coding / automation*, language, and GitHub link.

### 2.3 Responsive Interface
- **MacBook (Desktop)**:
  - Persistent clean header or sidebar with navigation.
  - Top "Morning Briefing" hero card (collapsible once read).
  - Multi-column masonry or responsive grid for pre-summarized feed cards.
- **Mobile (Phone)**:
  - Sticky bottom navigation bar (`☕ Briefing`, `📰 Feed`, `⭐ GitHub`, `🔖 Saved`).
  - Single-column swipeable cards optimized for touch and instant skimming on the subway or morning coffee run.

---

## 3. Technology Stack & Constraints

- **Framework**: Next.js 15+ (App Router, Server Actions, TypeScript).
- **Styling**:
  - **Tailwind CSS**: For mobile-first responsive utilities, dark/light theme support, and custom layout.
  - **Ant Design (antd)**: For tabs, segmented controls, drawers, modals, tags, and icons. Configured via `@ant-design/nextjs-registry` for zero-FOUC (Flash of Unstyled Content) SSR.
- **Database & Storage**:
  - **Supabase (PostgreSQL)**:
    - `articles`: `(id, title, url, source, category, excerpt, ai_summary, published_at, is_read, created_at)`
    - `github_repos`: `(id, repo_name, url, stars, stars_today, description, ai_vibe_note, language, vibe_tags, updated_at)`
    - `morning_briefs`: `(id, date, content_markdown, key_takeaways, top_repos, created_at)`
    - `bookmarks`: `(id, item_type, item_id, created_at)`
- **AI Engine**:
  - Google Gemini API (`gemini-2.5-flash` via `@google/genai` with structured JSON output):
    1. **Batch Ingestion Pre-Summarizer**: Processes new items in batches of 10-15 per API call during hourly sync.
    2. **Daily 6:00 AM Morning Brief**: Synthesizes the morning report from top scored items.
- **Scheduling / Cron**:
  - Route Handlers `/api/cron/fetch-news` (hourly ingestion + batch pre-summarization) and `/api/cron/morning-brief` (daily 6:00 AM).
  - Protected with `CRON_SECRET` Bearer token.
  - Triggerable via Vercel Cron, Supabase `pg_cron`, or GitHub Actions cron workflow.

---

## 4. Architectural Decisions & High-Efficiency Pre-Summarization

### 4.1 Batch Pre-Summarization Pipeline
- **Problem**: Calling Gemini 100+ times individually per incoming article would hit rate limits and exceed serverless 60s timeouts.
- **Solution (Batch Structured Output)**:
  1. Ingestion inserts raw RSS items (`ai_summary` initially NULL).
  2. The cron worker immediately queries the unsummarized items:
     `SELECT id, title, excerpt, category FROM articles WHERE ai_summary IS NULL ORDER BY published_at DESC LIMIT 25;`
  3. Bundles them into 1-2 prompts sent to Gemini 2.5 Flash using Structured JSON schema:
     ```json
     {
       "summaries": [
         {"id": "...", "ai_summary": "1-2 câu tóm tắt nội dung cốt lõi"}
       ]
     }
     ```
  4. Updates the database with pre-generated summaries in a single batch.
  5. **Total latency**: Only 2-4 seconds per batch of 15 articles, using just 1-2 API calls. Fits comfortably within serverless execution limits and free-tier quotas.

### 4.2 GitHub Star Velocity & AI Vibe Notes
- Trending repos are pulled with `stars_today` directly from GitHub Trending sources.
- For top trending vibe-coding repos, Gemini adds a short 1-line "Vibe Note" (e.g. *"Công cụ CLI tự động generate pull request review bằng Claude/Gemini, tiết kiệm 80% thời gian duyệt code"*).

---

## 5. Feed Sources Catalog

| Category | Primary Sources |
|---|---|
| **Tech & AI** | Hacker News (Firebase API), TechCrunch RSS, The Verge AI RSS, Dev.to |
| **Financial Markets** | Yahoo Finance RSS, CoinDesk RSS, Cafef / VNExpress Kinh Doanh |
| **Geopolitics & World** | BBC World News RSS, Reuters / Al Jazeera English RSS |
| **GitHub Trending** | GitHub Trending + GitHub Search API (`topic:vibe-coding`, `topic:ai-agent`, `topic:code-review`, `topic:automation`) |

---

## 6. Implementation Stages (For Planning)
1. **Scaffold & Setup**: Next.js App Router, TypeScript, Tailwind CSS, Ant Design registry, Supabase client.
2. **Database & Schema**: Supabase SQL tables with `ai_summary` and `ai_vibe_note`, RLS policies, indexing.
3. **Ingestion & Batch AI Engine**: RSS/HN/GitHub parsers + Gemini Batch JSON Summarizer.
4. **Morning Briefing Generator**: 6:00 AM daily synthesis cron.
5. **UI & Responsive Views**:
   - Morning Brief Hero card.
   - Pre-summarized Feed with filters, search, read/unread state, bookmarking.
   - GitHub Trending explorer with vibe-coding notes and star velocity.
   - Mobile sticky bottom navigation & touch layout.
6. **Cron Automation & Verification**: Testing end-to-end ingestion, batch summarization, and responsive UI.
