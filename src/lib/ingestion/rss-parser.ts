import Parser from 'rss-parser';
import type { RawArticle } from './types';

const parser = new Parser();

export function stripHtml(input: string): string {
  if (!input) return '';
  return input
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&rsquo;/g, "'")
    .replace(/&lsquo;/g, "'")
    .replace(/&rdquo;/g, '"')
    .replace(/&ldquo;/g, '"')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&hellip;/g, '…')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseDate(dateStr?: string): string {
  if (!dateStr) return new Date().toISOString();
  const parsed = new Date(dateStr);
  return isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

/**
 * Parses RSS XML string into standardized RawArticle array.
 * Resilient to malformed XML: returns empty array without throwing.
 */
export async function parseRssXml(
  xml: string,
  source: string,
  category: string
): Promise<RawArticle[]> {
  try {
    const feed = await parser.parseString(xml);
    const items = feed.items || [];

    return items
      .map((item) => {
        const title = stripHtml(item.title || 'Untitled');
        const link = (item.link || '').trim();
        const guid = (item.guid || '').trim();
        const url = link || (/^https?:\/\//i.test(guid) ? guid : '');
        const rawContent =
          item.contentSnippet ||
          item.summary ||
          item.content ||
          (item as unknown as Record<string, string>)['content:encoded'] ||
          item.description ||
          '';
        const excerpt = stripHtml(rawContent);
        const published_at = parseDate(item.isoDate || item.pubDate);

        return {
          title,
          url,
          source,
          category,
          excerpt,
          published_at,
        };
      })
      .filter((article) => article.url.length > 0);
  } catch (err) {
    console.error(`[rss-parser] Failed to parse RSS XML for ${source}:`, err);
    return [];
  }
}

/**
 * Fetches RSS feed from URL with timeout and parses into RawArticle array.
 * Safe against network failures and timeouts.
 */
export async function fetchRssFeed(
  url: string,
  source: string,
  category: string,
  timeoutMs: number = 8000
): Promise<RawArticle[]> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'PersonalNewsDashboard/1.0 (Feed Ingestion)',
        'Accept': 'application/rss+xml, application/atom+xml, application/xml, text/xml; q=0.9, */*; q=0.8',
      },
    });

    if (!response.ok) {
      console.error(`[rss-parser] HTTP error fetching ${url} (${source}): ${response.status} ${response.statusText}`);
      return [];
    }

    const xml = await response.text();
    return await parseRssXml(xml, source, category);
  } catch (err) {
    console.error(`[rss-parser] Error fetching RSS feed from ${url} (${source}):`, err);
    return [];
  } finally {
    clearTimeout(timeoutId);
  }
}
