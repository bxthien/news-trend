import type { RawRepo } from './types';

export const DEFAULT_VIBE_KEYWORDS = [
  'vibe-coding',
  'ai-agent',
  'code-review',
  'automation',
  'cursor',
  'copilot',
  'llm',
  'developer-tools',
];

interface RawInputRepo {
  repo_name?: string;
  name?: string;
  full_name?: string;
  url?: string;
  html_url?: string;
  stars?: number;
  stargazers_count?: number;
  stars_today?: number;
  description?: string | null;
  language?: string | null;
  topics?: string[];
  vibe_tags?: string[];
  [key: string]: unknown;
}

function escapeRegex(str: string): string {
  return str.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
}

/**
 * Checks if a string or array of topics matches any vibe-coding keywords.
 * Returns array of matched normalized vibe tags.
 */
function extractVibeTags(repo: RawInputRepo, keywords: string[]): string[] {
  const matched = new Set<string>();
  const topics = (repo.topics || []).map((t) => t.toLowerCase());
  const existingTags = (repo.vibe_tags || []).map((t) => t.toLowerCase());
  const name = (repo.repo_name || repo.full_name || repo.name || '').toLowerCase();
  const desc = (repo.description || '').toLowerCase();

  for (const tag of existingTags) {
    matched.add(tag);
  }

  const allKeywords = Array.from(new Set([...keywords, ...DEFAULT_VIBE_KEYWORDS]));

  for (const kw of allKeywords) {
    const kwNormalized = kw.toLowerCase();
    const kwSpaced = kwNormalized.replace(/-/g, ' ');

    // 1. Check topics
    const topicMatch = topics.find(
      (t) => t === kwNormalized || t.replace(/-/g, ' ') === kwSpaced
    );
    if (topicMatch) {
      matched.add(kwNormalized);
      continue;
    }

    const escapedNormalized = escapeRegex(kwNormalized);
    const escapedSpaced = escapeRegex(kwSpaced);

    // 2. Check repo name with boundaries to prevent partial word matches
    const nameRegex = new RegExp(
      `(^|[^a-z0-9])(${escapedNormalized}|${escapedSpaced})([^a-z0-9]|$)`,
      'i'
    );
    if (nameRegex.test(name)) {
      matched.add(kwNormalized);
      continue;
    }

    // 3. Check description with word boundary regex to prevent false positive substring matches
    const descRegex = new RegExp(`\\b(${escapedNormalized}|${escapedSpaced})\\b`, 'i');
    if (descRegex.test(desc)) {
      matched.add(kwNormalized);
      continue;
    }

    // 4. Also match 'automation' variations like 'automated'
    if (kwNormalized === 'automation' && /\bautomat(ed|ion|ing)\b/i.test(desc)) {
      matched.add('automation');
    }
  }

  return Array.from(matched);
}

/**
 * Filters a list of repositories for vibe-coding related keywords.
 * Ensures returned repositories have their matched vibe_tags populated.
 */
export function filterVibeCodingRepos<T extends RawInputRepo>(
  repos: T[],
  keywords: string[] = DEFAULT_VIBE_KEYWORDS
): (T & { vibe_tags: string[] })[] {
  const filtered: (T & { vibe_tags: string[] })[] = [];

  for (const repo of repos) {
    const tags = extractVibeTags(repo, keywords);
    if (tags.length > 0) {
      filtered.push({
        ...repo,
        vibe_tags: tags,
      });
    }
  }

  return filtered;
}

/**
 * Fetches trending/active vibe-coding repositories from GitHub Search API.
 * Maps and filters results into standard RawRepo format.
 * Resilient against network or rate-limit failures.
 */
export async function fetchGitHubTrendingRepos(
  topicKeywords: string[] = DEFAULT_VIBE_KEYWORDS,
  timeoutMs: number = 8000
): Promise<RawRepo[]> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const keywords = topicKeywords.length > 0 ? topicKeywords : DEFAULT_VIBE_KEYWORDS;
    const recencyDate = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
    const keywordQuery = keywords.map((k) => `"${k}"`).join(' OR ');
    const queryString = `(${keywordQuery}) pushed:>${recencyDate}`;
    const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(
      queryString
    )}&sort=stars&order=desc&per_page=30`;

    const headers: Record<string, string> = {
      Accept: 'application/vnd.github.v3+json',
      'User-Agent': 'PersonalNewsDashboard/1.0 (GitHub Ingestion)',
    };

    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }

    const res = await fetch(url, {
      signal: controller.signal,
      headers,
    });

    if (!res.ok) {
      console.error(
        `[github-trending] GitHub API returned status ${res.status}: ${res.statusText}`
      );
      return [];
    }

    const data = await res.json();
    const items: RawInputRepo[] = Array.isArray(data.items) ? data.items : [];

    const matchedRepos = filterVibeCodingRepos(items, keywords);

    return matchedRepos.map((item) => {
      const repoName =
        item.full_name || item.repo_name || item.name || 'unknown/repo';
      const repoUrl =
        item.html_url || item.url || `https://github.com/${repoName}`;
      const stars = item.stargazers_count ?? item.stars ?? 0;
      const starsToday =
        typeof item.stars_today === 'number' && !isNaN(item.stars_today)
          ? item.stars_today
          : 0;

      return {
        repo_name: repoName,
        url: repoUrl,
        stars,
        stars_today: starsToday,
        description: item.description || '',
        language: item.language || 'Unknown',
        vibe_tags: item.vibe_tags || [],
      };
    });
  } catch (err) {
    console.error('[github-trending] Failed to fetch GitHub trending repos:', err);
    return [];
  } finally {
    clearTimeout(timeoutId);
  }
}
