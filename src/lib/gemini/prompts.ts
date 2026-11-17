import type { RawArticle, RawRepo } from '../ingestion/types';

export interface SummarizeArticleItem {
  id: string;
  title: string;
  excerpt?: string | null;
  category?: string;
}

export interface VibeRepoItem {
  name: string;
  description?: string | null;
}

/**
 * Builds prompt for batch article summarization into 1-2 Vietnamese bullet points.
 */
export function buildBatchSummaryPrompt(articles: SummarizeArticleItem[]): string {
  const articlesList = articles
    .map(
      (a, index) =>
        `[Bài viết ${index + 1}] ID: "${a.id}" | Chuyên mục: "${a.category || 'Chung'}"\nTiêu đề: ${a.title}\nNội dung sơ bộ: ${a.excerpt || 'Không có mô tả chi tiết'}`
    )
    .join('\n\n');

  return `Bạn là một biên tập viên tin tức công nghệ và tài chính chuyên nghiệp. Nhiệm vụ của bạn là đọc danh sách các bài viết bên dưới và tóm tắt từng bài thành 1-2 gạch đầu dòng (bullet point bắt đầu bằng dấu •) bằng tiếng Việt.

Yêu cầu tóm tắt:
1. Ngắn gọn, súc tích, tập trung vào sự kiện cốt lõi, dữ liệu số hoặc tác động thực tế của tin tức.
2. Viết bằng tiếng Việt tự nhiên, chuẩn xác thuật ngữ kỹ thuật/tài chính.
3. Mỗi bài viết có định dạng: "• [Điểm tin chính]\n• [Hệ quả hoặc chi tiết bổ sung (nếu cần)]".
4. BẮT BUỘC trả về định dạng JSON hợp lệ duy nhất tuân theo cấu trúc sau (không kèm văn bản ngoài JSON):
{
  "summaries": [
    {
      "id": "chuỗi ID bài viết tương ứng",
      "ai_summary": "• Nội dung tóm tắt bằng tiếng Việt..."
    }
  ]
}

Danh sách bài viết cần tóm tắt:
${articlesList}`;
}

/**
 * Builds prompt for generating a 1-sentence vibe note for GitHub repos in Vietnamese.
 */
export function buildVibeRepoNotesPrompt(repos: VibeRepoItem[]): string {
  const reposList = repos
    .map(
      (r, index) =>
        `[Repo ${index + 1}] Tên: "${r.name}"\nMô tả: ${r.description || 'Không có mô tả chi tiết'}`
    )
    .join('\n\n');

  return `Bạn là một chuyên gia kỹ sư phần mềm cao cấp am hiểu sâu sắc về phong trào vibe-coding, developer tooling và AI automation.
Nhiệm vụ của bạn là đánh giá các repository mã nguồn mở trên GitHub dưới đây và tạo 1 câu ghi chú (vibe note) bằng tiếng Việt cho mỗi repo.

Yêu cầu:
1. Giải thích chính xác trong ĐÚNG 1 CÂU bằng tiếng Việt về tiện ích thực tế của dự án đối với quy trình làm việc (workflow) hoặc tự động hóa của lập trình viên.
2. Câu văn hiện đại, trực diện, nêu bật giá trị cốt lõi (ví dụ: công cụ này giúp developer làm gì nhanh hơn, tự động hóa cái gì).
3. BẮT BUỘC trả về định dạng JSON hợp lệ duy nhất tuân theo cấu trúc sau (không kèm văn bản ngoài JSON):
{
  "repo_notes": [
    {
      "name": "tên repo tương ứng",
      "ai_vibe_note": "Một câu tiếng Việt nêu bật tiện ích thực tế..."
    }
  ]
}

Danh sách repository:
${reposList}`;
}

/**
 * Builds prompt for synthesizing the 3-minute executive morning brief.
 */
export function buildMorningBriefPrompt(
  topArticles: RawArticle[],
  topRepos: RawRepo[]
): string {
  const articlesText = topArticles
    .slice(0, 10)
    .map(
      (a, i) =>
        `${i + 1}. [${a.source} | ${a.category}] ${a.title}: ${a.excerpt || ''}`
    )
    .join('\n');

  const reposText = topRepos
    .slice(0, 5)
    .map(
      (r, i) =>
        `${i + 1}. ${r.repo_name} (⭐ ${r.stars_today} hôm nay): ${r.description || ''} [Ngôn ngữ: ${r.language || 'N/A'}]`
    )
    .join('\n');

  return `Bạn là Giám đốc Thông tin (Chief Information Officer) và trợ lý tin tức thông minh cá nhân.
Nhiệm vụ của bạn là tổng hợp "Bản Tin Sáng 3 Phút" (3-minute executive morning brief) dành cho một kỹ sư phần mềm / nhà đầu tư công nghệ bận rộn.

Yêu cầu nội dung:
1. Tổng hợp thông tin từ danh sách tin tức và repository thịnh hành hôm nay bên dưới.
2. Bản tin markdown phải có định dạng chuẩn:
# ☕ Bản Tin Sáng 3 Phút

## 📌 Điểm Tin Nổi Bật
(3-4 bullet points nổi bật nhất trong ngày, bắt đầu bằng •)

## 📊 Nhịp Đập Thị Trường & Công Nghệ
(1-2 đoạn văn ngắn súc tích phân tích xu hướng thị trường, crypto, AI hoặc bước chuyển động công nghệ đáng lưu ý)

## 🚀 Xu Hướng Lập Trình (Vibe Coding)
(Điểm qua 2-3 dự án GitHub nổi bật nhất từ danh sách và lý do nhà phát triển nên quan tâm)

3. Cung cấp mảng \`key_takeaways\` gồm 3-4 chuỗi gạch đầu dòng ngắn gọn (mỗi chuỗi là 1 insight cốt lõi).
4. Cung cấp mảng \`top_repo_ids\` gồm 2-3 tên repo nổi bật nhất được chọn lọc từ danh sách.

BẮT BUỘC trả về định dạng JSON hợp lệ duy nhất tuân theo schema:
{
  "markdown": "# ☕ Bản Tin Sáng 3 Phút\\n...",
  "key_takeaways": [
    "Điểm tin 1...",
    "Điểm tin 2...",
    "Điểm tin 3..."
  ],
  "top_repo_ids": ["repo/name1", "repo/name2"]
}

--- TIN TỨC HÔM NAY ---
${articlesText || 'Không có tin tức mới.'}

--- GITHUB TRENDING HÔM NAY ---
${reposText || 'Không có repository mới.'}`;
}
