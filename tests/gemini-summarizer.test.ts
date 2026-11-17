import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockGenerateContent = vi.fn();

vi.mock('@google/genai', () => {
  return {
    GoogleGenAI: class {
      options: { apiKey: string };
      models: { generateContent: typeof mockGenerateContent };
      constructor(options: { apiKey: string }) {
        this.options = options;
        this.models = {
          generateContent: mockGenerateContent,
        };
      }
    },
  };
});

import {
  parseBatchSummaryResponse,
  parseVibeRepoNotesResponse,
  batchSummarizeArticles,
  generateVibeRepoNotes,
  generateMorningBrief,
} from '../src/lib/gemini/client';
import {
  buildBatchSummaryPrompt,
  buildVibeRepoNotesPrompt,
  buildMorningBriefPrompt,
} from '../src/lib/gemini/prompts';
import type { RawArticle, RawRepo } from '../src/lib/ingestion/types';

describe('Gemini Prompts Generator', () => {
  it('buildBatchSummaryPrompt includes Vietnamese instructions and articles', () => {
    const prompt = buildBatchSummaryPrompt([
      { id: 'art-1', title: 'OpenAI ra mắt GPT-5', excerpt: 'Mô hình AI mới thông minh hơn.', category: 'tech' }
    ]);
    expect(prompt).toContain('tiếng Việt');
    expect(prompt).toContain('art-1');
    expect(prompt).toContain('OpenAI ra mắt GPT-5');
    expect(prompt).toContain('summaries');
  });

  it('buildVibeRepoNotesPrompt instructs 1-sentence utility for developer workflow', () => {
    const prompt = buildVibeRepoNotesPrompt([
      { name: 'astral-sh/uv', description: 'Extremely fast Python package installer' }
    ]);
    expect(prompt).toContain('tiếng Việt');
    expect(prompt).toContain('astral-sh/uv');
    expect(prompt).toContain('repo_notes');
  });

  it('buildMorningBriefPrompt requests 3-minute executive brief structure', () => {
    const articles: RawArticle[] = [
      {
        title: 'Thị trường chứng khoán phục hồi',
        url: 'https://example.com/market',
        source: 'VnExpress',
        category: 'markets',
        excerpt: 'VN-Index tăng 15 điểm.',
        published_at: new Date().toISOString()
      }
    ];
    const repos: RawRepo[] = [
      {
        repo_name: 'shadcn/ui',
        url: 'https://github.com/shadcn/ui',
        stars: 70000,
        stars_today: 150,
        description: 'Reusable components built using Radix UI and Tailwind CSS.',
        language: 'TypeScript',
        vibe_tags: ['ui', 'tailwind']
      }
    ];
    const prompt = buildMorningBriefPrompt(articles, repos);
    expect(prompt).toContain('Bản Tin Sáng 3 Phút');
    expect(prompt).toContain('key_takeaways');
    expect(prompt).toContain('shadcn/ui');
  });
});

describe('Gemini Response Parsers', () => {
  describe('parseBatchSummaryResponse', () => {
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

    it('handles markdown code block wrappers gracefully', () => {
      const wrappedJson = '```json\n{"summaries": [{"id": "item-3", "ai_summary": "• Tin tức công nghệ mới."}]}\n```';
      const parsed = parseBatchSummaryResponse(wrappedJson);
      expect(parsed['item-3']).toBe('• Tin tức công nghệ mới.');
    });

    it('parses direct root array summaries correctly', () => {
      const mockJson = JSON.stringify([
        { id: 'item-array-1', ai_summary: '• Tóm tắt trực tiếp từ mảng gốc.' }
      ]);
      const parsed = parseBatchSummaryResponse(mockJson);
      expect(parsed['item-array-1']).toBe('• Tóm tắt trực tiếp từ mảng gốc.');
    });

    it('handles surrounding commentary before and after JSON', () => {
      const textWithCommentary = `Dưới đây là tóm tắt JSON của bạn:
{
  "summaries": [
    { "id": "item-commentary", "ai_summary": "• Nội dung trích xuất thành công." }
  ]
}
Hy vọng kết quả giúp ích cho bạn!`;
      const parsed = parseBatchSummaryResponse(textWithCommentary);
      expect(parsed['item-commentary']).toBe('• Nội dung trích xuất thành công.');
    });

    it('handles invalid or empty JSON safely without throwing', () => {
      expect(parseBatchSummaryResponse('invalid json')).toEqual({});
      expect(parseBatchSummaryResponse('')).toEqual({});
      expect(parseBatchSummaryResponse('{"foo": "bar"}')).toEqual({});
    });
  });

  describe('parseVibeRepoNotesResponse', () => {
    it('parses structured JSON vibe notes response correctly', () => {
      const mockJson = JSON.stringify({
        repo_notes: [
          { name: 'user/tool', ai_vibe_note: 'Công cụ CLI tự động hóa quy trình test code cho developer.' }
        ]
      });
      const parsed = parseVibeRepoNotesResponse(mockJson);
      expect(parsed['user/tool']).toBe('Công cụ CLI tự động hóa quy trình test code cho developer.');
    });

    it('parses direct root array repo notes correctly', () => {
      const mockJson = JSON.stringify([
        { name: 'direct/repo', ai_vibe_note: 'Ghi chú trực tiếp từ root array.' }
      ]);
      const parsed = parseVibeRepoNotesResponse(mockJson);
      expect(parsed['direct/repo']).toBe('Ghi chú trực tiếp từ root array.');
    });

    it('handles markdown code block wrappers gracefully', () => {
      const wrappedJson = '```json\n{"repo_notes": [{"name": "org/repo", "ai_vibe_note": "Framework tối ưu hiệu năng."}]}\n```';
      const parsed = parseVibeRepoNotesResponse(wrappedJson);
      expect(parsed['org/repo']).toBe('Framework tối ưu hiệu năng.');
    });

    it('handles invalid or empty JSON safely without throwing', () => {
      expect(parseVibeRepoNotesResponse('invalid json')).toEqual({});
      expect(parseVibeRepoNotesResponse('')).toEqual({});
      expect(parseVibeRepoNotesResponse('{}')).toEqual({});
    });
  });
});

describe('Gemini Summarizer Service & Offline Resilience', () => {
  const originalApiKey = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    delete process.env.GEMINI_API_KEY;
    mockGenerateContent.mockReset();
  });

  afterEach(() => {
    if (originalApiKey !== undefined) {
      process.env.GEMINI_API_KEY = originalApiKey;
    } else {
      delete process.env.GEMINI_API_KEY;
    }
  });

  describe('batchSummarizeArticles', () => {
    it('returns empty record for empty array', async () => {
      const result = await batchSummarizeArticles([]);
      expect(result).toEqual({});
    });

    it('generates fallback bullet summaries when GEMINI_API_KEY is missing', async () => {
      const articles = [
        {
          id: 'art-1',
          title: 'Claude 3.7 Sonnet Ra Mắt',
          excerpt: 'Anthropic giới thiệu mô hình kết hợp suy nghĩ nhanh và chậm.',
          category: 'tech'
        },
        {
          id: 'art-2',
          title: 'Bitcoin Vượt Ngưỡng Kỷ Lục',
          excerpt: '',
          category: 'markets'
        }
      ];

      const result = await batchSummarizeArticles(articles);
      expect(result['art-1']).toBeDefined();
      expect(result['art-1']).toContain('Anthropic');
      expect(result['art-1'].startsWith('•')).toBe(true);

      expect(result['art-2']).toBeDefined();
      expect(result['art-2']).toContain('Bitcoin');
      expect(result['art-2'].startsWith('•')).toBe(true);
    });

    it('chunks requests into batches of at most 15 items and calls Gemini when API key is set', async () => {
      process.env.GEMINI_API_KEY = 'mock-key';
      mockGenerateContent.mockImplementation(async ({ contents }: { contents: string }) => {
        // Return structured summaries based on IDs found in contents
        const idMatches = [...contents.matchAll(/ID: "(id-\d+)"/g)].map((m) => m[1]);
        return {
          text: JSON.stringify({
            summaries: idMatches.map((id) => ({
              id,
              ai_summary: `• Tóm tắt AI cho ${id}`,
            })),
          }),
        };
      });

      // 22 articles -> should trigger 2 calls (batch of 15, then batch of 7)
      const articles = Array.from({ length: 22 }, (_, i) => ({
        id: `id-${i}`,
        title: `Tiêu đề bài viết số ${i}`,
        excerpt: `Nội dung tóm tắt sơ bộ của bài viết số ${i}`,
        category: 'tech'
      }));

      const result = await batchSummarizeArticles(articles);
      expect(mockGenerateContent).toHaveBeenCalledTimes(2);
      expect(Object.keys(result)).toHaveLength(22);
      expect(result['id-0']).toBe('• Tóm tắt AI cho id-0');
      expect(result['id-21']).toBe('• Tóm tắt AI cho id-21');
    });

    it('truncates long excerpt in fallback summary to around 200 characters', async () => {
      const longExcerpt = 'A'.repeat(300);
      const articles = [
        {
          id: 'art-long',
          title: 'Bài viết có trích đoạn rất dài',
          excerpt: longExcerpt,
          category: 'tech'
        }
      ];

      const result = await batchSummarizeArticles(articles);
      expect(result['art-long']).toBeDefined();
      // "• " (2 chars) + 197 chars + "..." (3 chars) = 202 chars
      expect(result['art-long'].length).toBeLessThanOrEqual(205);
      expect(result['art-long'].endsWith('...')).toBe(true);
    });

    it('passes abortSignal to generateContent config for timeout protection', async () => {
      process.env.GEMINI_API_KEY = 'mock-key';
      mockGenerateContent.mockResolvedValue({
        text: JSON.stringify({ summaries: [{ id: 'art-signal', ai_summary: '• Có signal' }] })
      });

      await batchSummarizeArticles([
        { id: 'art-signal', title: 'Test Signal', excerpt: 'Kiểm tra timeout signal', category: 'tech' }
      ]);

      expect(mockGenerateContent).toHaveBeenCalledWith(
        expect.objectContaining({
          config: expect.objectContaining({
            abortSignal: expect.any(Object)
          })
        })
      );
    });

    it('falls back gracefully to excerpt summaries when Gemini API throws error', async () => {
      process.env.GEMINI_API_KEY = 'mock-key';
      mockGenerateContent.mockRejectedValue(new Error('Rate limit 429'));

      const articles = [
        {
          id: 'art-error',
          title: 'Tin tức lỗi',
          excerpt: 'Nội dung dự phòng khi API gặp sự cố.',
          category: 'tech'
        }
      ];

      const result = await batchSummarizeArticles(articles);
      expect(result['art-error']).toBe('• Nội dung dự phòng khi API gặp sự cố.');
    });
  });

  describe('generateVibeRepoNotes', () => {
    it('returns empty record for empty repos array', async () => {
      const result = await generateVibeRepoNotes([]);
      expect(result).toEqual({});
    });

    it('generates fallback vibe notes when GEMINI_API_KEY is missing', async () => {
      const repos = [
        {
          name: 'facebook/react',
          description: 'The library for web and native user interfaces'
        },
        {
          name: 'empty/repo',
          description: ''
        }
      ];

      const result = await generateVibeRepoNotes(repos);
      expect(result['facebook/react']).toBeDefined();
      expect(result['facebook/react']).toContain('facebook/react');
      expect(result['empty/repo']).toBeDefined();
    });

    it('calls Gemini and parses repo vibe notes when API key is set', async () => {
      process.env.GEMINI_API_KEY = 'mock-key';
      mockGenerateContent.mockResolvedValue({
        text: JSON.stringify({
          repo_notes: [
            {
              name: 'astral-sh/uv',
              ai_vibe_note: 'Công cụ quản lý gói Python siêu nhanh thay thế pip và poetry.'
            }
          ]
        })
      });

      const repos = [
        {
          name: 'astral-sh/uv',
          description: 'Fast Python package installer'
        }
      ];

      const result = await generateVibeRepoNotes(repos);
      expect(mockGenerateContent).toHaveBeenCalledTimes(1);
      expect(result['astral-sh/uv']).toBe('Công cụ quản lý gói Python siêu nhanh thay thế pip và poetry.');
    });

    it('falls back gracefully when Gemini API throws error', async () => {
      process.env.GEMINI_API_KEY = 'mock-key';
      mockGenerateContent.mockRejectedValue(new Error('API quota exhausted'));

      const repos = [
        {
          name: 'org/fallback-repo',
          description: 'Mô tả repo dự phòng'
        }
      ];

      const result = await generateVibeRepoNotes(repos);
      expect(result['org/fallback-repo']).toContain('Mô tả repo dự phòng');
    });
  });

  describe('generateMorningBrief', () => {
    const topArticles: RawArticle[] = [
      {
        title: 'Google DeepMind Công Bố Đột Phá AI Mới',
        url: 'https://example.com/deepmind',
        source: 'TechCrunch',
        category: 'tech',
        excerpt: 'Nghiên cứu mới đạt giải thưởng khoa học.',
        published_at: new Date().toISOString()
      }
    ];

    const topRepos: RawRepo[] = [
      {
        repo_name: 'microsoft/vscode',
        url: 'https://github.com/microsoft/vscode',
        stars: 160000,
        stars_today: 120,
        description: 'Visual Studio Code',
        language: 'TypeScript',
        vibe_tags: ['editor']
      }
    ];

    it('generates fallback morning brief markdown and takeaways when GEMINI_API_KEY is missing', async () => {
      const brief = await generateMorningBrief(topArticles, topRepos);
      expect(brief.markdown).toContain('# ☕ Bản Tin Sáng 3 Phút');
      expect(brief.markdown).toContain('Google DeepMind');
      expect(brief.key_takeaways.length).toBeGreaterThan(0);
      expect(brief.top_repo_ids).toContain('microsoft/vscode');
    });

    it('synthesizes executive morning brief via Gemini when API key is set', async () => {
      process.env.GEMINI_API_KEY = 'mock-key';
      mockGenerateContent.mockResolvedValue({
        text: JSON.stringify({
          markdown: '# ☕ Bản Tin Sáng 3 Phút\n\n## 📌 Điểm Tin Nổi Bật\n• Tin 1 từ Gemini AI',
          key_takeaways: ['Điểm tin quan trọng 1', 'Điểm tin quan trọng 2'],
          top_repo_ids: ['microsoft/vscode']
        })
      });

      const brief = await generateMorningBrief(topArticles, topRepos);
      expect(mockGenerateContent).toHaveBeenCalledTimes(1);
      expect(brief.markdown).toContain('Tin 1 từ Gemini AI');
      expect(brief.key_takeaways).toEqual(['Điểm tin quan trọng 1', 'Điểm tin quan trọng 2']);
      expect(brief.top_repo_ids).toEqual(['microsoft/vscode']);
    });

    it('falls back gracefully when Gemini API throws error', async () => {
      process.env.GEMINI_API_KEY = 'mock-key';
      mockGenerateContent.mockRejectedValue(new Error('Internal server error'));

      const brief = await generateMorningBrief(topArticles, topRepos);
      expect(brief.markdown).toContain('# ☕ Bản Tin Sáng 3 Phút');
      expect(brief.key_takeaways.length).toBeGreaterThan(0);
      expect(brief.top_repo_ids).toContain('microsoft/vscode');
    });
  });
});
