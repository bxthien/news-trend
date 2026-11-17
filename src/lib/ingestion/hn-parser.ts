import { stripHtml } from './rss-parser';
import type { RawArticle } from './types';

interface HNItem {
  id: number;
  deleted?: boolean;
  type?: string;
  by?: string;
  time?: number;
  text?: string;
  dead?: boolean;
  parent?: number;
  poll?: number;
  kids?: number[];
  url?: string;
  score?: number;
  title?: string;
  parts?: number[];
  descendants?: number;
}

const HN_BASE_URL = 'https://hacker-news.firebaseio.com/v0';

/**
 * Fetches top stories from Hacker News Firebase REST API.
 * Maps stories to standard RawArticle format with score and comments count.
 * Resilient against network or item fetch failures.
 */
export async function fetchHackerNewsTop(
  limit: number = 30,
  timeoutMs: number = 8000
): Promise<RawArticle[]> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const topStoriesRes = await fetch(`${HN_BASE_URL}/topstories.json`, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'PersonalNewsDashboard/1.0 (HN Ingestion)',
      },
    });

    if (!topStoriesRes.ok) {
      console.error(`[hn-parser] Failed to fetch HN top stories: ${topStoriesRes.status} ${topStoriesRes.statusText}`);
      return [];
    }

    const storyIds: number[] = await topStoriesRes.json();
    if (!Array.isArray(storyIds)) {
      return [];
    }

    const safeLimit = Math.min(Math.max(Number.isFinite(limit) ? Math.floor(limit) : 30, 1), 50);
    const targetIds = storyIds.slice(0, safeLimit);

    const itemPromises = targetIds.map(async (id) => {
      try {
        const itemRes = await fetch(`${HN_BASE_URL}/item/${id}.json`, {
          signal: controller.signal,
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'PersonalNewsDashboard/1.0 (HN Ingestion)',
          },
        });
        if (!itemRes.ok) return null;
        return (await itemRes.json()) as HNItem;
      } catch {
        return null;
      }
    });

    const settled = await Promise.allSettled(itemPromises);
    const articles: RawArticle[] = [];

    for (const res of settled) {
      if (res.status !== 'fulfilled' || !res.value) continue;
      const item = res.value;

      if (item.deleted || item.dead) continue;

      const title = stripHtml(item.title || 'Untitled');
      const url = item.url && item.url.trim().length > 0
        ? item.url.trim()
        : `https://news.ycombinator.com/item?id=${item.id}`;

      const score = item.score ?? 0;
      const comments = item.descendants ?? 0;
      let excerpt = `${score} points | ${comments} comments`;
      if (item.text) {
        const cleanBody = stripHtml(item.text);
        if (cleanBody) {
          excerpt += ` - ${cleanBody.slice(0, 200)}`;
        }
      }

      const published_at = item.time
        ? new Date(item.time * 1000).toISOString()
        : new Date().toISOString();

      articles.push({
        title,
        url,
        source: 'Hacker News',
        category: 'tech',
        excerpt,
        published_at,
      });
    }

    return articles;
  } catch (err) {
    console.error('[hn-parser] Error fetching Hacker News top stories:', err);
    return [];
  } finally {
    clearTimeout(timeoutId);
  }
}
