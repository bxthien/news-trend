import { Article, GitHubRepo, MorningBrief } from '@/lib/supabase/types';

export const MOCK_ARTICLES: Article[] = [
  {
    id: '10000000-0000-0000-0000-000000000001',
    title: 'Claude 3.7 Sonnet & Hybrid Reasoning ra mắt: Bước ngoặt kết hợp tốc độ và tư duy sâu',
    url: 'https://techcrunch.com/2026/02/24/anthropic-claude-3-7-sonnet-hybrid-reasoning',
    source: 'TechCrunch',
    category: 'tech',
    excerpt: 'Anthropic chính thức ra mắt mô hình Claude 3.7 Sonnet với kiến trúc hybrid reasoning độc đáo, cho phép người dùng kiểm soát thời lượng suy luận.',
    ai_summary: '• Anthropic công bố Claude 3.7 Sonnet kết hợp phản hồi tức thì và suy nghĩ sâu (hybrid reasoning) trong một mô hình duy nhất.\n• Điểm chuẩn lập trình SWE-bench vượt trội, xử lý các agentic workflows phức tạp mà không bị lặp suy nghĩ.\n• Hỗ trợ tích hợp sâu vào Claude Code CLI và các môi trường phát triển hiện đại.',
    published_at: new Date(Date.now() - 45 * 60 * 1000).toISOString(), // 45m ago
    is_read: false,
    created_at: new Date().toISOString(),
  },
  {
    id: '10000000-0000-0000-0000-000000000002',
    title: 'OpenAI ra mắt Deep Research: Tự động hóa tổng hợp báo cáo chuyên sâu đa nguồn',
    url: 'https://venturebeat.com/ai/openai-deep-research-autonomous-agent-launch',
    source: 'VentureBeat',
    category: 'tech',
    excerpt: 'Công cụ Deep Research mới của OpenAI có khả năng duyệt qua hàng trăm tài liệu và dữ liệu web đa nguồn để tạo báo cáo chi tiết như một chuyên viên phân tích.',
    ai_summary: '• Agent AI tự động lướt web, tổng hợp hàng trăm nguồn dữ liệu và xuất tài liệu phân tích hoàn chỉnh trong vài chục phút.\n• Tối ưu cho chuyên viên phân tích tài chính, tư vấn chiến lược và nhà nghiên cứu công nghệ.\n• Bước tiến lớn trong việc chuyển dịch từ chatbot hội thoại sang Autonomous Deep Workflows.',
    published_at: new Date(Date.now() - 90 * 60 * 1000).toISOString(), // 1.5h ago
    is_read: false,
    created_at: new Date().toISOString(),
  },
  {
    id: '10000000-0000-0000-0000-000000000003',
    title: 'Làn sóng "Vibe Coding" định hình lại văn hóa lập trình của kỹ sư phần mềm năm 2026',
    url: 'https://news.ycombinator.com/item?id=43128900',
    source: 'Hacker News',
    category: 'tech',
    excerpt: 'Khái niệm Vibe Coding do Andrej Karpathy khởi xướng đang chuyển đổi cách các kỹ sư xây dựng sản phẩm từ gõ từng dòng lệnh sang điều phối agent.',
    ai_summary: '• Kỹ sư chuyển trọng tâm từ gõ cú pháp sang viết system prompt, test suite và review kiến trúc hệ thống.\n• Các công cụ Cursor, Cline và CLI agents tăng tốc độ bàn giao tính năng gấp 3-5 lần.\n• Thách thức lớn nhất là kiểm soát nợ kỹ thuật và đảm bảo chất lượng kiểm thử tự động (TDD).',
    published_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(), // 3h ago
    is_read: false,
    created_at: new Date().toISOString(),
  },
  {
    id: '10000000-0000-0000-0000-000000000004',
    title: 'VN-Index vượt ngưỡng 1.320 điểm nhờ lực đẩy mạnh từ nhóm cổ phiếu công nghệ và bán dẫn',
    url: 'https://vnexpress.net/kinh-doanh/chung-khoan/vn-index-vuot-1320-diem-nganh-cong-nghe-bung-no-4819200.html',
    source: 'VnExpress',
    category: 'markets',
    excerpt: 'Dòng tiền nội và khối ngoại đồng loạt đổ vào nhóm cổ phiếu công nghệ, viễn thông và xuất khẩu, đưa VN-Index chạm đỉnh mới trong năm.',
    ai_summary: '• Thanh khoản thị trường bùng nổ vượt 28.000 tỷ đồng với khối ngoại mua ròng trở lại sau nhiều tuần bán ròng.\n• Nhóm cổ phiếu công nghệ, FPT và bán dẫn dẫn dắt đà tăng điểm của toàn bộ thị trường.\n• Các chuyên gia khuyến nghị tập trung vào các doanh nghiệp có mức tăng trưởng doanh thu quý vững chắc.',
    published_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), // 4h ago
    is_read: false,
    created_at: new Date().toISOString(),
  },
  {
    id: '10000000-0000-0000-0000-000000000005',
    title: 'Cục Dự trữ Liên bang Mỹ (Fed) phát tín hiệu điều chỉnh lãi suất khi lạm phát hạ nhiệt',
    url: 'https://bloomberg.com/news/articles/2026-02-24/fed-rate-signals-pce-cooling',
    source: 'Bloomberg',
    category: 'markets',
    excerpt: 'Chủ tịch Cục Dự trữ Liên bang khẳng định các chỉ số lạm phát PCE đang tiếp tục hướng về mức mục tiêu 2% bền vững.',
    ai_summary: '• Lạm phát lõi PCE tháng mới nhất hạ nhiệt tốt hơn kỳ vọng, củng cố kỳ vọng cắt giảm lãi suất trong kỳ họp tới.\n• Lợi suất trái phiếu kho bạc kỳ hạn 10 năm của Mỹ giảm xuống đáy 5 tháng, hỗ trợ đà phục hồi của chứng khoán toàn cầu.\n• Thị trường Phố Wall đồng loạt tăng điểm trên cả S&P 500, Nasdaq và Dow Jones.',
    published_at: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6h ago
    is_read: false,
    created_at: new Date().toISOString(),
  },
  {
    id: '10000000-0000-0000-0000-000000000006',
    title: 'Giá vàng thế giới duy trì mức cao kỷ lục khi ngân hàng trung ương các nước tiếp tục mua ròng',
    url: 'https://reuters.com/markets/commodities/gold-near-record-highs-central-banks-buying-2026',
    source: 'Reuters',
    category: 'markets',
    excerpt: 'Báo cáo từ Hội đồng Vàng Thế giới cho thấy nhu cầu dự trữ vàng của các ngân hàng trung ương tiếp tục ở mức kỷ lục trong quý đầu năm.',
    ai_summary: '• Lực cầu mua ròng vàng vật chất của các ngân hàng trung ương châu Á và Đông Âu giữ vững mức cao lịch sử.\n• Xu hướng phi đô la hóa và phòng ngừa rủi ro nợ công thúc đẩy các tổ chức tài chính lớn tích trữ vàng.\n• Các quỹ ETF vàng toàn cầu ghi nhận tuần thứ tư liên tiếp có dòng vốn chảy vào ròng.',
    published_at: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(), // 8h ago
    is_read: false,
    created_at: new Date().toISOString(),
  },
  {
    id: '10000000-0000-0000-0000-000000000007',
    title: 'Liên minh châu Âu thông qua gói tài trợ 43 tỷ Euro phát triển hành lang bán dẫn thế hệ mới',
    url: 'https://ft.com/content/eu-approves-43bn-euro-semiconductor-corridor-act',
    source: 'Financial Times',
    category: 'world',
    excerpt: 'Gói tài trợ nhằm mục tiêu củng cố năng lực tự chủ sản xuất vi mạch dưới 2nm và chuỗi cung ứng bán dẫn tiên tiến cho toàn châu Âu.',
    ai_summary: '• EU chính thức phê duyệt ngân sách 43 tỷ Euro xây dựng các nhà máy bán dẫn siêu nhỏ dưới 2nm.\n• Tăng cường hợp tác công nghệ với các đối tác chiến lược tại châu Á và Bắc Mỹ.\n• Đặt mục tiêu nâng thị phần sản xuất bán dẫn châu Âu lên mức 20% toàn cầu vào năm 2030.',
    published_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(), // 12h ago
    is_read: false,
    created_at: new Date().toISOString(),
  },
  {
    id: '10000000-0000-0000-0000-000000000008',
    title: 'Hội nghị thượng đỉnh khí hậu đạt thỏa thuận bước ngoặt về quỹ chuyển đổi năng lượng sạch',
    url: 'https://bbc.com/news/world-climate-summit-clean-energy-transition-accord',
    source: 'BBC News',
    category: 'world',
    excerpt: 'Hơn 120 quốc gia đã cùng ký kết cam kết tài chính hỗ trợ các nước đang phát triển tăng tốc triển khai hạ tầng năng lượng tái tạo.',
    ai_summary: '• Cam kết ngân quỹ chuyển đổi năng lượng sạch 100 tỷ USD hàng năm cho các thị trường mới nổi.\n• Ưu tiên tài trợ các dự án điện gió ngoài khơi, năng lượng mặt trời tích hợp hệ thống lưu trữ pin BESS.\n• Thỏa thuận đặt ra hạn chót cụ thể cho việc giảm dần các nhà máy nhiệt điện than truyền thống.',
    published_at: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(), // 18h ago
    is_read: false,
    created_at: new Date().toISOString(),
  },
];

export const MOCK_REPOS: GitHubRepo[] = [
  {
    id: '20000000-0000-0000-0000-000000000001',
    repo_name: 'superpowers/agent-review-cli',
    url: 'https://github.com/superpowers/agent-review-cli',
    stars: 3420,
    stars_today: 142,
    description: 'Autonomous multi-model AI agent CLI for automated pull request reviews, security audits, and architectural linting.',
    ai_vibe_note: 'Agent CLI tự động phân tích diff PR, kiểm tra quy tắc bảo mật và đưa ra gợi ý code inline chuẩn chỉnh theo phong cách senior engineer.',
    language: 'TypeScript',
    vibe_tags: ['vibe-coding', 'ai-agent', 'code-review', 'cli', 'automation'],
    updated_at: new Date().toISOString(),
  },
  {
    id: '20000000-0000-0000-0000-000000000002',
    repo_name: 'cursor-community/cursor-auto-rules',
    url: 'https://github.com/cursor-community/cursor-auto-rules',
    stars: 6850,
    stars_today: 215,
    description: 'Curated repository of production-ready .cursorrules and agent system instructions for modern web and backend stacks.',
    ai_vibe_note: 'Tuyển tập bộ luật cursorrules chuẩn chỉ cho Next.js, FastAPI, Rust giúp LLM sinh code chuẩn ngay lần đầu mà không sinh code rác.',
    language: 'Markdown',
    vibe_tags: ['vibe-coding', 'cursorrules', 'developer-tools', 'prompts'],
    updated_at: new Date().toISOString(),
  },
  {
    id: '20000000-0000-0000-0000-000000000003',
    repo_name: 'antigravity-labs/vibe-coder-kit',
    url: 'https://github.com/antigravity-labs/vibe-coder-kit',
    stars: 2190,
    stars_today: 85,
    description: 'Full-stack templates and MCP server integrations designed specifically for agentic vibe-coding workflows.',
    ai_vibe_note: 'Bộ khung dự án tối ưu sẵn cho AI pair-programming với MCP servers, strict types và cơ chế auto-linting cực kỳ mượt mà.',
    language: 'TypeScript',
    vibe_tags: ['vibe-coding', 'mcp-server', 'nextjs', 'productivity'],
    updated_at: new Date().toISOString(),
  },
  {
    id: '20000000-0000-0000-0000-000000000004',
    repo_name: 'shadcn/ui-agent-components',
    url: 'https://github.com/shadcn/ui-agent-components',
    stars: 9410,
    stars_today: 118,
    description: 'Headless React components optimized for LLM token efficiency and predictable JSX generation.',
    ai_vibe_note: 'Bộ component UI siêu gọn gàng, giảm 40% số token khi AI render giao diện web phức tạp mà vẫn giữ styling hiện đại.',
    language: 'TypeScript',
    vibe_tags: ['react', 'ui-components', 'tailwindcss', 'design-system'],
    updated_at: new Date().toISOString(),
  },
];

export const MOCK_BRIEF: MorningBrief = {
  id: '30000000-0000-0000-0000-000000000001',
  date: new Date().toISOString().split('T')[0],
  content_markdown: `### 🌅 Điểm tin sáng: Công nghệ AI tăng tốc & Thị trường duy trì sắc xanh

Chào buổi sáng! Dưới đây là bức tranh toàn cảnh 3 phút tổng hợp những diễn biến nổi bật nhất đầu ngày:

#### 1. Đột phá Trí tuệ Nhân tạo & Vibe Coding
Anthropic chính thức ra mắt **Claude 3.7 Sonnet** hỗ trợ cơ chế suy luận lai (hybrid reasoning), cho phép lập trình viên chuyển đổi linh hoạt giữa phản hồi nhanh và tư duy nhiều bước. Trong khi đó, xu hướng **Vibe Coding** tiếp tục thống trị với sự bùng nổ của các công cụ agentic review như \`agent-review-cli\` và bộ quy tắc \`.cursorrules\`.

#### 2. Nhịp đập Tài chính & Thị trường
Chỉ số **VN-Index** tiếp tục chuỗi phiên hưng phấn, vượt mốc 1.320 điểm với thanh khoản cao nhờ dòng vốn ngoại mua ròng nhóm công nghệ và bán dẫn. Trên trường quốc tế, Phố Wall đón nhận tín hiệu tích cực khi chỉ số lạm phát PCE Mỹ hạ nhiệt, mở đường cho lộ trình nới lỏng chính sách tiền tệ.

#### 3. Bức tranh Toàn cầu
Liên minh châu Âu thông qua gói tài trợ 43 tỷ Euro củng cố năng lực tự chủ chuỗi cung ứng bán dẫn thế hệ mới dưới 2nm, song song với thỏa thuận COP hỗ trợ chuyển dịch năng lượng sạch cho các nền kinh tế mới nổi.`,
  key_takeaways: [
    'Claude 3.7 Sonnet mở ra kỷ nguyên Hybrid Reasoning kết hợp tư duy nhanh và sâu.',
    'Phong trào Vibe Coding bùng nổ với các repo agentic CLI và automation rules.',
    'VN-Index bứt phá mốc 1.320 điểm dẫn dắt bởi nhóm công nghệ và dòng tiền ngoại.',
    'Thị trường thế giới đón nhận tín hiệu lạm phát hạ nhiệt từ Cục Dự trữ Liên bang Mỹ.',
  ],
  top_repos: [
    {
      repo_name: 'cursor-community/cursor-auto-rules',
      stars_today: 215,
      ai_vibe_note: 'Tuyển tập bộ luật cursorrules chuẩn chỉ cho Next.js, FastAPI, Rust giúp LLM sinh code chuẩn.',
      url: 'https://github.com/cursor-community/cursor-auto-rules',
    },
    {
      repo_name: 'superpowers/agent-review-cli',
      stars_today: 142,
      ai_vibe_note: 'CLI agent tự động phân tích diff PR, kiểm tra bảo mật và đưa ra gợi ý code inline.',
      url: 'https://github.com/superpowers/agent-review-cli',
    },
    {
      repo_name: 'antigravity-labs/vibe-coder-kit',
      stars_today: 85,
      ai_vibe_note: 'Bộ khung dự án tối ưu sẵn cho AI pair-programming với MCP servers và auto-linting.',
      url: 'https://github.com/antigravity-labs/vibe-coder-kit',
    },
  ],
  created_at: new Date().toISOString(),
};

export function getInitialDashboardData(): {
  articles: Article[];
  repos: GitHubRepo[];
  brief: MorningBrief | null;
  isDemo: boolean;
} {
  return {
    articles: MOCK_ARTICLES,
    repos: MOCK_REPOS,
    brief: MOCK_BRIEF,
    isDemo: true,
  };
}
