import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { parseRssXml, fetchRssFeed } from '../src/lib/ingestion/rss-parser';
import { fetchHackerNewsTop } from '../src/lib/ingestion/hn-parser';
import { filterVibeCodingRepos, fetchGitHubTrendingRepos } from '../src/lib/ingestion/github-trending';
import type { RawArticle, RawRepo } from '../src/lib/ingestion/types';

describe('Feed Ingestion Parsers', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('RSS Parser', () => {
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
      expect(articles[0].url).toBe('https://example.com/openai');
      expect(articles[0].source).toBe('TechCrunch');
      expect(articles[0].category).toBe('tech');
      expect(articles[0].excerpt).toBe('A groundbreaking update for AI agents.');
      expect(articles[0].published_at).toBe(new Date('Mon, 16 Nov 2026 08:00:00 GMT').toISOString());
    });

    it('strips HTML tags and decodes common entities in excerpt', async () => {
      const mockXml = `<?xml version="1.0"?>
      <rss version="2.0">
        <channel>
          <item>
            <title>Rich Content Article</title>
            <link>https://example.com/rich</link>
            <description><![CDATA[<p>Here is some <b>bold</b> text &amp; a <a href="https://test.com">link</a> &apos;quote&apos; &hellip;</p>]]></description>
            <pubDate>Mon, 16 Nov 2026 09:00:00 GMT</pubDate>
          </item>
        </channel>
      </rss>`;
      const articles = await parseRssXml(mockXml, 'TechCrunch', 'tech');
      expect(articles).toHaveLength(1);
      expect(articles[0].excerpt).toBe("Here is some bold text & a link 'quote' …");
    });

    it('validates fallback guid starts with http(s) and ignores non-http guids', async () => {
      const mockXml = `<?xml version="1.0"?>
      <rss version="2.0">
        <channel>
          <item>
            <title>Valid Guid Post</title>
            <guid>https://example.com/valid-guid</guid>
            <description>Content 1</description>
          </item>
          <item>
            <title>Invalid Guid Post</title>
            <guid>tag:example.com,2026:item-1</guid>
            <description>Content 2</description>
          </item>
        </channel>
      </rss>`;
      const articles = await parseRssXml(mockXml, 'TechCrunch', 'tech');
      expect(articles).toHaveLength(1);
      expect(articles[0].title).toBe('Valid Guid Post');
      expect(articles[0].url).toBe('https://example.com/valid-guid');
    });

    it('handles malformed XML gracefully without throwing', async () => {
      const malformedXml = `<rss><channel><item><title>Broken`;
      const articles = await parseRssXml(malformedXml, 'TechCrunch', 'tech');
      expect(articles).toEqual([]);
    });

    it('fetches RSS feed and parses articles via HTTP', async () => {
      const mockXml = `<?xml version="1.0"?>
      <rss version="2.0">
        <channel>
          <item>
            <title>Live Feed Post</title>
            <link>https://example.com/live</link>
            <description>Live content</description>
            <pubDate>Mon, 16 Nov 2026 10:00:00 GMT</pubDate>
          </item>
        </channel>
      </rss>`;

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve(mockXml),
      });
      vi.stubGlobal('fetch', fetchMock);

      const articles = await fetchRssFeed('https://example.com/feed.xml', 'TechCrunch', 'tech');
      expect(fetchMock).toHaveBeenCalled();
      expect(articles).toHaveLength(1);
      expect(articles[0].title).toBe('Live Feed Post');
    });

    it('handles network failure in fetchRssFeed gracefully without throwing', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network timeout')));
      const articles = await fetchRssFeed('https://example.com/feed.xml', 'TechCrunch', 'tech');
      expect(articles).toEqual([]);
    });
  });

  describe('Hacker News Parser', () => {
    it('fetches top stories from HN Firebase API with scores and comment counts', async () => {
      const mockStoryIds = [101, 102];
      const mockStory101 = {
        id: 101,
        title: 'Show HN: My New AI Tool',
        url: 'https://github.com/example/ai-tool',
        score: 250,
        descendants: 42,
        time: 1763280000,
        type: 'story',
      };
      const mockStory102 = {
        id: 102,
        title: 'Ask HN: Best vibe coding practices in 2026?',
        score: 95,
        descendants: 18,
        time: 1763283600,
        type: 'story',
        text: 'What are your preferred workflows?',
      };

      const fetchMock = vi.fn().mockImplementation((url: string) => {
        if (url.includes('topstories.json')) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve(mockStoryIds),
          });
        }
        if (url.includes('item/101.json')) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve(mockStory101),
          });
        }
        if (url.includes('item/102.json')) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve(mockStory102),
          });
        }
        return Promise.reject(new Error('Unknown URL'));
      });
      vi.stubGlobal('fetch', fetchMock);

      const articles = await fetchHackerNewsTop(2);
      expect(articles).toHaveLength(2);
      expect(articles[0].title).toBe('Show HN: My New AI Tool');
      expect(articles[0].url).toBe('https://github.com/example/ai-tool');
      expect(articles[0].source).toBe('Hacker News');
      expect(articles[0].category).toBe('tech');
      expect(articles[0].excerpt).toContain('250 points');
      expect(articles[0].excerpt).toContain('42 comments');

      // Story 102 has no external URL, should link to HN item
      expect(articles[1].url).toBe('https://news.ycombinator.com/item?id=102');
      expect(articles[1].excerpt).toContain('95 points');
      expect(articles[1].excerpt).toContain('18 comments');
    });

    it('handles HN API failure gracefully without throwing', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('HN API error')));
      const articles = await fetchHackerNewsTop(10);
      expect(articles).toEqual([]);
    });

    it('clamps requested story limit between 1 and 50 to prevent excessive requests', async () => {
      const mockStoryIds = Array.from({ length: 60 }, (_, i) => i + 1);
      const fetchMock = vi.fn().mockImplementation((url: string) => {
        if (url.includes('topstories.json')) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve(mockStoryIds),
          });
        }
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ id: 1, title: 'Story', time: 1763280000 }),
        });
      });
      vi.stubGlobal('fetch', fetchMock);

      await fetchHackerNewsTop(100);
      // topstories.json is called once, plus clamped 50 items = 51 fetch calls
      expect(fetchMock).toHaveBeenCalledTimes(51);
    });
  });

  describe('GitHub Trending Parser', () => {
    it('filters and identifies vibe-coding keywords in repositories', () => {
      const repos = [
        { repo_name: 'org/auto-coder', description: 'Agentic vibe coding tool for PR reviews', topics: ['ai-agent', 'code-review'] },
        { repo_name: 'org/recipe-app', description: 'Simple baking recipe app', topics: ['cooking'] }
      ];
      const filtered = filterVibeCodingRepos(repos);
      expect(filtered).toHaveLength(1);
      expect(filtered[0].repo_name).toBe('org/auto-coder');
      expect(filtered[0].vibe_tags).toEqual(expect.arrayContaining(['ai-agent', 'code-review']));
    });

    it('identifies vibe-coding keywords from repo name, description, or topics', () => {
      const repos = [
        { repo_name: 'user/cursor-rules', description: 'Rules for editor', topics: [] },
        { repo_name: 'user/llm-benchmark', description: 'Testing models', topics: ['benchmark'] },
        { repo_name: 'user/random-tool', description: 'Automated workflow engine for developer-tools', topics: [] },
        { repo_name: 'user/unrelated', description: 'A database driver', topics: ['database'] }
      ];
      const filtered = filterVibeCodingRepos(repos);
      expect(filtered).toHaveLength(3);
      expect(filtered.map(r => r.repo_name)).toEqual(['user/cursor-rules', 'user/llm-benchmark', 'user/random-tool']);
    });

    it('prevents false positive substring matches with word boundaries', () => {
      const repos = [
        { repo_name: 'user/precursor-db', description: 'A chemical precursor database', topics: [] },
      ];
      const filtered = filterVibeCodingRepos(repos);
      expect(filtered).toHaveLength(0);
    });

    it('fetches trending vibe-coding repositories with recency qualifier and maps to RawRepo structure', async () => {
      const mockApiResponse = {
        items: [
          {
            full_name: 'vibecoder/agentic-ide',
            html_url: 'https://github.com/vibecoder/agentic-ide',
            stargazers_count: 3200,
            description: 'AI agent copilot for vibe coding',
            language: 'TypeScript',
            topics: ['ai-agent', 'vibe-coding', 'cursor'],
          },
          {
            full_name: 'random/standard-calculator',
            html_url: 'https://github.com/random/standard-calculator',
            stargazers_count: 50,
            description: 'A calculator',
            language: 'C++',
            topics: ['math'],
          }
        ]
      };

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockApiResponse),
      });
      vi.stubGlobal('fetch', fetchMock);

      const repos = await fetchGitHubTrendingRepos(['vibe-coding']);
      expect(fetchMock).toHaveBeenCalled();
      const calledUrl = fetchMock.mock.calls[0][0] as string;
      expect(decodeURIComponent(calledUrl)).toContain('pushed:>');

      expect(repos).toHaveLength(1);
      expect(repos[0]).toMatchObject({
        repo_name: 'vibecoder/agentic-ide',
        url: 'https://github.com/vibecoder/agentic-ide',
        stars: 3200,
        language: 'TypeScript',
      });
      expect(repos[0].stars_today).toBeGreaterThanOrEqual(0);
      expect(repos[0].vibe_tags).toEqual(expect.arrayContaining(['ai-agent', 'vibe-coding', 'cursor']));
    });

    it('handles GitHub API error gracefully without throwing', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        statusText: 'Rate limit exceeded',
      }));
      const repos = await fetchGitHubTrendingRepos();
      expect(repos).toEqual([]);
    });
  });

  describe('Type validations', () => {
    it('complies with RawArticle and RawRepo type contracts', () => {
      const article: RawArticle = {
        title: 'Article 1',
        url: 'https://example.com/1',
        source: 'RSS Feed',
        category: 'tech',
        excerpt: 'Short excerpt',
        published_at: new Date().toISOString(),
      };
      const repo: RawRepo = {
        repo_name: 'owner/repo',
        url: 'https://github.com/owner/repo',
        stars: 100,
        stars_today: 10,
        description: 'Repo desc',
        language: 'Rust',
        vibe_tags: ['copilot'],
      };
      expect(article.source).toBe('RSS Feed');
      expect(repo.stars_today).toBe(10);
    });
  });
});
