import 'server-only';
import { GoogleGenAI } from '@google/genai';
import type { RawArticle, RawRepo } from '../ingestion/types';
import {
  buildBatchSummaryPrompt,
  buildVibeRepoNotesPrompt,
  buildMorningBriefPrompt,
  type SummarizeArticleItem,
  type VibeRepoItem,
} from './prompts';

const BATCH_SIZE = 15;
const MODEL_NAME = 'gemini-2.5-flash';
const REQUEST_TIMEOUT_MS = 15000;

/**
 * Returns an instance of GoogleGenAI if GEMINI_API_KEY is configured.
 */
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

/**
 * Strips markdown code block wrappers and trims surrounding commentary from raw JSON strings.
 */
function cleanJsonString(raw: string): string {
  if (!raw) return '';
  let cleaned = raw.trim();

  // Match markdown code block ```json ... ``` or ``` ... ```
  const codeBlockMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (codeBlockMatch && codeBlockMatch[1]) {
    cleaned = codeBlockMatch[1].trim();
  } else {
    // If no markdown code block, trim any leading text before the first JSON object or array
    const firstBrace = cleaned.indexOf('{');
    const firstBracket = cleaned.indexOf('[');
    let startIdx = -1;
    if (firstBrace !== -1 && firstBracket !== -1) {
      startIdx = Math.min(firstBrace, firstBracket);
    } else if (firstBrace !== -1) {
      startIdx = firstBrace;
    } else if (firstBracket !== -1) {
      startIdx = firstBracket;
    }

    if (startIdx > 0) {
      cleaned = cleaned.substring(startIdx);
    }

    // Trim trailing commentary after the last closing brace or bracket
    const lastBrace = cleaned.lastIndexOf('}');
    const lastBracket = cleaned.lastIndexOf(']');
    const endIdx = Math.max(lastBrace, lastBracket);
    if (endIdx !== -1 && endIdx < cleaned.length - 1) {
      cleaned = cleaned.substring(0, endIdx + 1);
    }
  }

  return cleaned.trim();
}

/**
 * Parses Gemini batch summary JSON response into a Record<id, ai_summary>.
 * Supports both structured `{ summaries: [...] }` objects and direct root arrays `[...]`.
 */
export function parseBatchSummaryResponse(rawJson: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!rawJson || typeof rawJson !== 'string') return result;

  try {
    const cleaned = cleanJsonString(rawJson);
    const parsed = JSON.parse(cleaned);

    const summaries = Array.isArray(parsed)
      ? parsed
      : (parsed && Array.isArray(parsed.summaries) ? parsed.summaries : null);

    if (summaries) {
      for (const item of summaries) {
        if (item && typeof item.id === 'string' && typeof item.ai_summary === 'string') {
          result[item.id] = item.ai_summary.trim();
        }
      }
    }
  } catch {
    // Return empty record safely without throwing
  }

  return result;
}

/**
 * Parses Gemini vibe repo notes JSON response into a Record<name, ai_vibe_note>.
 * Supports both structured `{ repo_notes: [...] }` objects and direct root arrays `[...]`.
 */
export function parseVibeRepoNotesResponse(rawJson: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!rawJson || typeof rawJson !== 'string') return result;

  try {
    const cleaned = cleanJsonString(rawJson);
    const parsed = JSON.parse(cleaned);

    const repoNotes = Array.isArray(parsed)
      ? parsed
      : (parsed && Array.isArray(parsed.repo_notes) ? parsed.repo_notes : null);

    if (repoNotes) {
      for (const item of repoNotes) {
        if (item && typeof item.name === 'string' && typeof item.ai_vibe_note === 'string') {
          result[item.name] = item.ai_vibe_note.trim();
        }
      }
    }
  } catch {
    // Return empty record safely without throwing
  }

  return result;
}

/**
 * Creates a clean 1-2 sentence Vietnamese bullet point fallback from title and excerpt.
 * Truncates long excerpts to ~200 characters to ensure clean card display.
 */
function createFallbackArticleSummary(article: { title: string; excerpt?: string | null }): string {
  const text = article.excerpt && article.excerpt.trim().length > 0
    ? article.excerpt.trim()
    : article.title.trim();
  let clean = text.replace(/^[•\-\*]\s*/, '').trim();

  // Truncate to ~200 characters to prevent overflowing cards
  if (clean.length > 200) {
    clean = clean.substring(0, 197).trim() + '...';
  }

  return `• ${clean}`;
}

/**
 * Creates a clean 1-sentence Vietnamese vibe note fallback for a GitHub repository.
 */
function createFallbackVibeNote(repo: { name: string; description?: string | null }): string {
  if (repo.description && repo.description.trim().length > 0) {
    return `Dự án mã nguồn mở ${repo.name}: ${repo.description.trim()}`;
  }
  return `Khám phá dự án mã nguồn mở ${repo.name} hỗ trợ tối ưu hóa quy trình làm việc của nhà phát triển.`;
}

/**
 * Creates a fallback morning brief structure when Gemini is offline or unavailable.
 */
function createFallbackMorningBrief(
  topArticles: RawArticle[],
  topRepos: RawRepo[]
): { markdown: string; key_takeaways: string[]; top_repo_ids: string[] } {
  const takeaways: string[] = [];

  if (topArticles.length > 0) {
    for (const a of topArticles.slice(0, 4)) {
      takeaways.push(`• ${a.title}`);
    }
  } else {
    takeaways.push('• Cập nhật các chuyển động công nghệ và tài chính đáng chú ý trong ngày.');
    takeaways.push('• Khám phá các công cụ và thư viện open-source mới nhất trên GitHub Trending.');
  }

  const topRepoIds = topRepos.slice(0, 3).map((r) => r.repo_name);

  const topArticlesMarkdown = topArticles.slice(0, 5).map(
    (a) => `• **${a.title}** (${a.source}): ${a.excerpt || 'Đọc thêm để biết chi tiết.'}`
  ).join('\n');

  const topReposMarkdown = topRepos.slice(0, 3).map(
    (r) => `• **${r.repo_name}** (⭐ ${r.stars_today} hôm nay): ${r.description || 'Dự án thịnh hành trên GitHub.'}`
  ).join('\n');

  const markdown = `# ☕ Bản Tin Sáng 3 Phút

## 📌 Điểm Tin Nổi Bật
${topArticlesMarkdown || '• Chưa có tin tức mới được ghi nhận trong hôm nay.'}

## 📊 Nhịp Đập Thị Trường & Công Nghệ
Thị trường công nghệ và tài chính số tiếp tục có những chuyển động nhanh với sự phát triển của các mô hình AI và công cụ tự động hóa.

## 🚀 Xu Hướng Lập Trình (Vibe Coding)
${topReposMarkdown || '• Khám phá các repository đang được cộng đồng developer quan tâm.'}`;

  return {
    markdown,
    key_takeaways: takeaways,
    top_repo_ids: topRepoIds,
  };
}

/**
 * Pre-summarizes articles in batches of up to 15 items using Gemini 2.5 Flash.
 * Uses 15s timeout protection with AbortController.
 * Falls back gracefully to excerpt-based bullets if the API is offline or unconfigured.
 */
export async function batchSummarizeArticles(
  articles: SummarizeArticleItem[]
): Promise<Record<string, string>> {
  if (!articles || articles.length === 0) {
    return {};
  }

  const aiClient = getGeminiClient();
  const resultMap: Record<string, string> = {};

  // Process in chunks of up to BATCH_SIZE (15)
  for (let i = 0; i < articles.length; i += BATCH_SIZE) {
    const chunk = articles.slice(i, i + BATCH_SIZE);

    if (!aiClient) {
      // Offline fallback mode
      for (const item of chunk) {
        resultMap[item.id] = createFallbackArticleSummary(item);
      }
      continue;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const prompt = buildBatchSummaryPrompt(chunk);
      const response = await aiClient.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          abortSignal: controller.signal,
        },
      });

      const parsedSummaries = parseBatchSummaryResponse(response.text || '');

      for (const item of chunk) {
        resultMap[item.id] = parsedSummaries[item.id] || createFallbackArticleSummary(item);
      }
    } catch (err) {
      console.warn(`[gemini-client] Batch summarization failed for chunk of ${chunk.length} items:`, err);
      // Fallback for this chunk
      for (const item of chunk) {
        resultMap[item.id] = createFallbackArticleSummary(item);
      }
    } finally {
      clearTimeout(timeoutId);
    }
  }

  return resultMap;
}

/**
 * Generates 1-sentence vibe coding notes for GitHub repositories.
 * Uses 15s timeout protection with AbortController.
 * Falls back gracefully to description-based notes if the API is offline or unconfigured.
 */
export async function generateVibeRepoNotes(
  repos: VibeRepoItem[]
): Promise<Record<string, string>> {
  if (!repos || repos.length === 0) {
    return {};
  }

  const aiClient = getGeminiClient();
  const resultMap: Record<string, string> = {};

  if (!aiClient) {
    for (const repo of repos) {
      resultMap[repo.name] = createFallbackVibeNote(repo);
    }
    return resultMap;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const prompt = buildVibeRepoNotesPrompt(repos);
    const response = await aiClient.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        abortSignal: controller.signal,
      },
    });

    const parsedNotes = parseVibeRepoNotesResponse(response.text || '');

    for (const repo of repos) {
      resultMap[repo.name] = parsedNotes[repo.name] || createFallbackVibeNote(repo);
    }
  } catch (err) {
    console.warn('[gemini-client] Failed to generate vibe repo notes:', err);
    for (const repo of repos) {
      resultMap[repo.name] = createFallbackVibeNote(repo);
    }
  } finally {
    clearTimeout(timeoutId);
  }

  return resultMap;
}

/**
 * Synthesizes a 3-minute executive morning brief with markdown content and structured takeaways.
 * Uses 15s timeout protection with AbortController.
 * Falls back gracefully if the API is offline or unconfigured.
 */
export async function generateMorningBrief(
  topArticles: RawArticle[],
  topRepos: RawRepo[]
): Promise<{ markdown: string; key_takeaways: string[]; top_repo_ids: string[] }> {
  const fallback = createFallbackMorningBrief(topArticles, topRepos);
  const aiClient = getGeminiClient();

  if (!aiClient) {
    return fallback;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const prompt = buildMorningBriefPrompt(topArticles, topRepos);
    const response = await aiClient.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        abortSignal: controller.signal,
      },
    });

    const rawText = response.text || '';
    const cleaned = cleanJsonString(rawText);
    const parsed = JSON.parse(cleaned);

    if (parsed && typeof parsed.markdown === 'string' && parsed.markdown.trim().length > 0) {
      const takeaways = Array.isArray(parsed.key_takeaways) && parsed.key_takeaways.length > 0
        ? parsed.key_takeaways.map((t: unknown) => String(t).trim())
        : fallback.key_takeaways;

      const topRepoIds = Array.isArray(parsed.top_repo_ids) && parsed.top_repo_ids.length > 0
        ? parsed.top_repo_ids.map((id: unknown) => String(id).trim())
        : fallback.top_repo_ids;

      return {
        markdown: parsed.markdown.trim(),
        key_takeaways: takeaways,
        top_repo_ids: topRepoIds,
      };
    }

    return fallback;
  } catch (err) {
    console.warn('[gemini-client] Failed to synthesize morning brief, falling back:', err);
    return fallback;
  } finally {
    clearTimeout(timeoutId);
  }
}
