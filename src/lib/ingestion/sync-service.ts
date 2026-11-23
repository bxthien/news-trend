import 'server-only';
import { SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseServerClient } from '../supabase/server';
import type { Database } from '../supabase/types';
import type { RawArticle, RawRepo } from './types';
import { fetchRssFeed } from './rss-parser';
import { fetchHackerNewsTop } from './hn-parser';
import { fetchGitHubTrendingRepos } from './github-trending';
import { batchSummarizeArticles, generateVibeRepoNotes } from '../gemini/client';

export interface FeedSourceConfig {
  url: string;
  source: string;
  category: 'tech' | 'markets' | 'world';
}

/**
 * Curated primary RSS feed sources across Tech, Markets, and World news.
 */
export const DEFAULT_FEED_SOURCES: FeedSourceConfig[] = [
  // Tech
  {
    url: 'https://techcrunch.com/feed/',
    source: 'TechCrunch',
    category: 'tech',
  },
  {
    url: 'https://www.theverge.com/rss/index.xml',
    source: 'The Verge',
    category: 'tech',
  },
  {
    url: 'https://feeds.arstechnica.com/arstechnica/index',
    source: 'Ars Technica',
    category: 'tech',
  },
  // Markets
  {
    url: 'https://www.cnbc.com/id/10000664/device/rss/rss.html',
    source: 'CNBC Finance',
    category: 'markets',
  },
  {
    url: 'https://www.coindesk.com/arc/outboundfeeds/rss/',
    source: 'CoinDesk',
    category: 'markets',
  },
  {
    url: 'https://feeds.content.dowjones.io/public/rss/mw_topstories',
    source: 'MarketWatch',
    category: 'markets',
  },
  // World
  {
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    source: 'BBC News',
    category: 'world',
  },
  {
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml',
    source: 'New York Times',
    category: 'world',
  },
];

export interface SyncOptions {
  batchSummarize?: boolean;
  supabaseClient?: SupabaseClient<Database>;
  feedSources?: FeedSourceConfig[];
  hnLimit?: number;
}

export interface SyncResult {
  articlesFetched: number;
  articlesInserted: number;
  articlesSummarized: number;
  reposFetched: number;
  reposInserted: number;
  errors: string[];
}

/**
 * Orchestrates background ingestion across RSS feeds, Hacker News, and GitHub trending.
 * Upserts content into Supabase and performs pre-summarization via Gemini.
 * Resilient against offline/missing credentials or individual feed failures.
 */
export async function syncAllFeeds(options?: SyncOptions): Promise<SyncResult> {
  const errors: string[] = [];
  const feedSources = options?.feedSources || DEFAULT_FEED_SOURCES;
  const hnLimit = options?.hnLimit ?? 30;
  const shouldBatchSummarize = options?.batchSummarize !== false;

  let supabase: SupabaseClient<Database> | null = null;
  try {
    supabase = options?.supabaseClient || createSupabaseServerClient();
  } catch (err) {
    const errorMsg = `Supabase initialization error: ${err instanceof Error ? err.message : String(err)}`;
    console.warn(`[sync-service] ${errorMsg}`);
    errors.push(errorMsg);
  }

  // 1. Fetch all feeds concurrently with Promise.allSettled
  const feedPromises: Promise<RawArticle[]>[] = feedSources.map((feed) =>
    fetchRssFeed(feed.url, feed.source, feed.category)
  );

  const hnPromise = fetchHackerNewsTop(hnLimit);
  const githubPromise = fetchGitHubTrendingRepos();

  const [feedResults, hnResult, githubResult] = await Promise.all([
    Promise.allSettled(feedPromises),
    Promise.allSettled([hnPromise]),
    Promise.allSettled([githubPromise]),
  ]);

  const allArticles: RawArticle[] = [];
  for (let i = 0; i < feedResults.length; i++) {
    const res = feedResults[i];
    const sourceInfo = feedSources[i];
    if (res.status === 'fulfilled') {
      allArticles.push(...res.value);
    } else {
      const msg = `Failed to fetch RSS from ${sourceInfo.source}: ${res.reason}`;
      console.error(`[sync-service] ${msg}`);
      errors.push(msg);
    }
  }

  if (hnResult[0].status === 'fulfilled') {
    allArticles.push(...hnResult[0].value);
  } else {
    const msg = `Failed to fetch Hacker News: ${hnResult[0].reason}`;
    console.error(`[sync-service] ${msg}`);
    errors.push(msg);
  }

  const allRepos: RawRepo[] = [];
  if (githubResult[0].status === 'fulfilled') {
    allRepos.push(...githubResult[0].value);
  } else {
    const msg = `Failed to fetch GitHub trending repos: ${githubResult[0].reason}`;
    console.error(`[sync-service] ${msg}`);
    errors.push(msg);
  }

  // Deduplicate articles by URL (keeping first seen)
  const uniqueArticlesMap = new Map<string, RawArticle>();
  for (const article of allArticles) {
    if (article.url && article.url.trim().length > 0 && !uniqueArticlesMap.has(article.url)) {
      uniqueArticlesMap.set(article.url, article);
    }
  }
  const uniqueArticles = Array.from(uniqueArticlesMap.values());

  // Deduplicate repos by repo_name
  const uniqueReposMap = new Map<string, RawRepo>();
  for (const repo of allRepos) {
    if (repo.repo_name && repo.repo_name.trim().length > 0 && !uniqueReposMap.has(repo.repo_name)) {
      uniqueReposMap.set(repo.repo_name, repo);
    }
  }
  const uniqueRepos = Array.from(uniqueReposMap.values());

  let articlesInserted = 0;
  let reposInserted = 0;
  let articlesSummarized = 0;

  // If Supabase is unavailable, return collected stats with safe error report
  if (!supabase) {
    return {
      articlesFetched: uniqueArticles.length,
      articlesInserted: 0,
      articlesSummarized: 0,
      reposFetched: uniqueRepos.length,
      reposInserted: 0,
      errors,
    };
  }

  // 2. Upsert articles into Supabase
  if (uniqueArticles.length > 0) {
    try {
      const articleRows = uniqueArticles.map((a) => ({
        title: a.title,
        url: a.url,
        source: a.source,
        category: a.category,
        excerpt: a.excerpt || null,
        published_at: a.published_at,
      }));

      // Upsert in batches of 50 to avoid payload size issues
      const CHUNK_SIZE = 50;
      for (let i = 0; i < articleRows.length; i += CHUNK_SIZE) {
        const chunk = articleRows.slice(i, i + CHUNK_SIZE);
        const { error: upsertErr } = await supabase
          .from('articles')
          .upsert(chunk, { onConflict: 'url', ignoreDuplicates: true });

        if (upsertErr) {
          const msg = `Failed to upsert articles chunk: ${upsertErr.message}`;
          console.error(`[sync-service] ${msg}`);
          errors.push(msg);
        } else {
          articlesInserted += chunk.length;
        }
      }
    } catch (err) {
      const msg = `Exception upserting articles: ${err instanceof Error ? err.message : String(err)}`;
      console.error(`[sync-service] ${msg}`);
      errors.push(msg);
    }
  }

  // 3. Upsert GitHub repos into Supabase
  if (uniqueRepos.length > 0) {
    try {
      const repoRows = uniqueRepos.map((r) => ({
        repo_name: r.repo_name,
        url: r.url,
        stars: r.stars,
        stars_today: r.stars_today,
        description: r.description || null,
        language: r.language || 'Unknown',
        vibe_tags: r.vibe_tags || [],
        updated_at: new Date().toISOString(),
      }));

      const { error: repoErr } = await supabase
        .from('github_repos')
        .upsert(repoRows, { onConflict: 'repo_name', ignoreDuplicates: false });

      if (repoErr) {
        const msg = `Failed to upsert github_repos: ${repoErr.message}`;
        console.error(`[sync-service] ${msg}`);
        errors.push(msg);
      } else {
        reposInserted += repoRows.length;
      }
    } catch (err) {
      const msg = `Exception upserting github_repos: ${err instanceof Error ? err.message : String(err)}`;
      console.error(`[sync-service] ${msg}`);
      errors.push(msg);
    }
  }

  // 4. Summarize unsummarized articles using Gemini batch summarizer
  if (shouldBatchSummarize) {
    try {
      const { data: unsummarized, error: queryErr } = await supabase
        .from('articles')
        .select('id, title, excerpt, category')
        .is('ai_summary', null)
        .order('published_at', { ascending: false })
        .limit(25);

      if (queryErr) {
        const msg = `Failed to query unsummarized articles: ${queryErr.message}`;
        console.error(`[sync-service] ${msg}`);
        errors.push(msg);
      } else if (unsummarized && unsummarized.length > 0) {
        const summaries = await batchSummarizeArticles(unsummarized);
        const updateEntries = Object.entries(summaries);

        // Throttle updates in chunks of 5 to avoid connection limits
        const UPDATE_CHUNK_SIZE = 5;
        for (let i = 0; i < updateEntries.length; i += UPDATE_CHUNK_SIZE) {
          const slice = updateEntries.slice(i, i + UPDATE_CHUNK_SIZE);
          const updatePromises = slice.map(([id, ai_summary]) =>
            supabase!.from('articles').update({ ai_summary }).eq('id', id)
          );

          const updateResults = await Promise.allSettled(updatePromises);
          for (let j = 0; j < updateResults.length; j++) {
            const res = updateResults[j];
            const [id] = slice[j];
            if (res.status === 'fulfilled') {
              if (res.value && res.value.error) {
                const msg = `Failed to update ai_summary for article ${id}: ${res.value.error.message}`;
                console.error(`[sync-service] ${msg}`);
                errors.push(msg);
              } else {
                articlesSummarized++;
              }
            } else {
              const msg = `Failed to update ai_summary for article ${id}: ${res.reason}`;
              console.error(`[sync-service] ${msg}`);
              errors.push(msg);
            }
          }
        }
      }
    } catch (err) {
      const msg = `Exception during article summarization: ${err instanceof Error ? err.message : String(err)}`;
      console.error(`[sync-service] ${msg}`);
      errors.push(msg);
    }
  }

  // 5. Annotate new GitHub repos without vibe notes
  try {
    const { data: unannotatedRepos, error: repoQueryErr } = await supabase
      .from('github_repos')
      .select('id, repo_name, description')
      .is('ai_vibe_note', null)
      .limit(15);

    if (repoQueryErr) {
      const msg = `Failed to query unannotated github_repos: ${repoQueryErr.message}`;
      console.error(`[sync-service] ${msg}`);
      errors.push(msg);
    } else if (unannotatedRepos && unannotatedRepos.length > 0) {
      const vibeItems = unannotatedRepos.map((r) => ({
        name: r.repo_name,
        description: r.description,
      }));
      const vibeNotes = await generateVibeRepoNotes(vibeItems);
      const vibeEntries = Object.entries(vibeNotes);

      // Throttle updates in chunks of 5 to avoid connection limits
        const VIBE_CHUNK_SIZE = 5;
        for (let i = 0; i < vibeEntries.length; i += VIBE_CHUNK_SIZE) {
          const slice = vibeEntries.slice(i, i + VIBE_CHUNK_SIZE);
          const vibePromises = slice.map(([name, ai_vibe_note]) =>
            supabase!.from('github_repos').update({ ai_vibe_note }).eq('repo_name', name)
          );

          const vibeResults = await Promise.allSettled(vibePromises);
          for (let j = 0; j < vibeResults.length; j++) {
            const res = vibeResults[j];
            const [name] = slice[j];
            if (res.status === 'fulfilled') {
              if (res.value && res.value.error) {
                const msg = `Failed to update ai_vibe_note for repo ${name}: ${res.value.error.message}`;
                console.error(`[sync-service] ${msg}`);
                errors.push(msg);
              }
            } else {
              const msg = `Failed to update ai_vibe_note for repo ${name}: ${res.reason}`;
              console.error(`[sync-service] ${msg}`);
              errors.push(msg);
            }
          }
        }
    }
  } catch (err) {
    const msg = `Exception generating vibe repo notes: ${err instanceof Error ? err.message : String(err)}`;
    console.error(`[sync-service] ${msg}`);
    errors.push(msg);
  }

  return {
    articlesFetched: uniqueArticles.length,
    articlesInserted,
    articlesSummarized,
    reposFetched: uniqueRepos.length,
    reposInserted,
    errors,
  };
}
