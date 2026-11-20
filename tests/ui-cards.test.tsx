import React from 'react';
import { render, fireEvent, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ArticleCard from '../src/components/ArticleCard';
import GitHubRepoCard from '../src/components/GitHubRepoCard';
import MorningBriefHero from '../src/components/MorningBriefHero';
import AntdRegistry from '../src/components/AntdRegistry';
import { Article, GitHubRepo, MorningBrief } from '../src/lib/supabase/types';

describe('ArticleCard Component', () => {
  const mockArticle: Article = {
    id: 'art-123',
    title: 'Claude 3.7 Released with Hybrid Reasoning',
    url: 'https://anthropic.com/claude-3-7',
    source: 'TechCrunch',
    category: 'tech',
    excerpt: 'Anthropic announces new reasoning capabilities in Claude 3.7 Sonnet.',
    ai_summary: '• Mô hình kết hợp suy luận tức thì và suy nghĩ sâu, tối ưu cho coding.\n• Benchmark vượt trội ở SWE-bench và các tác vụ agentic.',
    published_at: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 minutes ago
    is_read: false,
    created_at: new Date().toISOString(),
  };

  it('renders title, source badge, category, and pre-generated AI summary', () => {
    const onToggleBookmark = vi.fn();
    const onMarkRead = vi.fn();

    render(
      <AntdRegistry>
        <ArticleCard
          article={mockArticle}
          isBookmarked={false}
          onToggleBookmark={onToggleBookmark}
          onMarkRead={onMarkRead}
        />
      </AntdRegistry>
    );

    // Title and link
    const link = screen.getByRole('link', { name: /Claude 3.7/i });
    expect(link).toBeDefined();
    expect(link.getAttribute('href')).toBe('https://anthropic.com/claude-3-7');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toContain('noopener');

    // Source badge
    expect(screen.getByText('TechCrunch')).toBeDefined();

    // AI summary bullet points
    expect(screen.getByText(/Mô hình kết hợp suy luận/)).toBeDefined();
    expect(screen.getByText(/Benchmark vượt trội/)).toBeDefined();

    // Relative time (approx 30 mins ago)
    expect(screen.getByText(/phút trước/i)).toBeDefined();
  });

  it('handles bookmark toggle callback', () => {
    const onToggleBookmark = vi.fn();

    render(
      <AntdRegistry>
        <ArticleCard
          article={mockArticle}
          isBookmarked={false}
          onToggleBookmark={onToggleBookmark}
        />
      </AntdRegistry>
    );

    const bookmarkBtn = screen.getByLabelText(/bookmark|lưu/i);
    fireEvent.click(bookmarkBtn);

    expect(onToggleBookmark).toHaveBeenCalledTimes(1);
    expect(onToggleBookmark).toHaveBeenCalledWith('art-123');
  });

  it('handles mark-as-read callback and applies dimmed opacity when read', () => {
    const onMarkRead = vi.fn();

    const { rerender } = render(
      <AntdRegistry>
        <ArticleCard
          article={{ ...mockArticle, is_read: false }}
          onMarkRead={onMarkRead}
        />
      </AntdRegistry>
    );

    const markReadBtn = screen.getByLabelText(/đã đọc|mark read/i);
    fireEvent.click(markReadBtn);
    expect(onMarkRead).toHaveBeenCalledTimes(1);
    expect(onMarkRead).toHaveBeenCalledWith('art-123');

    // When is_read is true, card container has dimmed opacity
    rerender(
      <AntdRegistry>
        <ArticleCard
          article={{ ...mockArticle, is_read: true }}
          onMarkRead={onMarkRead}
        />
      </AntdRegistry>
    );

    const card = screen.getByTestId('article-card-art-123');
    expect(card.className).toContain('opacity-60');
  });

  it('renders fallback excerpt when ai_summary is null', () => {
    render(
      <AntdRegistry>
        <ArticleCard
          article={{ ...mockArticle, ai_summary: null }}
        />
      </AntdRegistry>
    );

    expect(screen.getByText(/Anthropic announces new reasoning capabilities/)).toBeDefined();
  });

  it('handles invalid date strings gracefully without rendering NaN', () => {
    render(
      <AntdRegistry>
        <ArticleCard
          article={{ ...mockArticle, published_at: 'invalid-date' }}
        />
      </AntdRegistry>
    );

    expect(screen.queryByText(/NaN/)).toBeNull();
    expect(screen.getByText('invalid-date')).toBeDefined();
  });
});

describe('GitHubRepoCard Component', () => {
  const mockRepo: GitHubRepo = {
    id: 'repo-456',
    repo_name: 'superpowers/vibe-coder',
    url: 'https://github.com/superpowers/vibe-coder',
    stars: 12450,
    stars_today: 342,
    description: 'An AI-driven autonomous agent toolkit for vibe coding and rapid prototyping.',
    ai_vibe_note: 'Bộ công cụ CLI tự động generate pull request review bằng Claude/Gemini, tiết kiệm 80% thời gian duyệt code.',
    language: 'TypeScript',
    vibe_tags: ['vibe-coding', 'ai-agent', 'code-review', 'automation'],
    updated_at: new Date().toISOString(),
  };

  it('renders repo name with GitHub link, stars count, and +X stars today badge', () => {
    const onToggleBookmark = vi.fn();

    render(
      <AntdRegistry>
        <GitHubRepoCard
          repo={mockRepo}
          isBookmarked={false}
          onToggleBookmark={onToggleBookmark}
        />
      </AntdRegistry>
    );

    // Repo name link
    const repoLink = screen.getByRole('link', { name: /superpowers\/vibe-coder/i });
    expect(repoLink).toBeDefined();
    expect(repoLink.getAttribute('href')).toBe('https://github.com/superpowers/vibe-coder');

    // High-visibility green badge for +X stars today
    expect(screen.getByText(/\+342\s*(stars today|sao hôm nay)/i)).toBeDefined();

    // Total stars
    expect(screen.getByText(/12[.,]?450|12\.5k/i)).toBeDefined();

    // Description
    expect(screen.getByText(/An AI-driven autonomous agent toolkit/)).toBeDefined();

    // AI Vibe Note highlight callout
    expect(screen.getByText(/Bộ công cụ CLI tự động generate pull request review/)).toBeDefined();

    // Language and topic tags
    expect(screen.getByText('TypeScript')).toBeDefined();
    expect(screen.getByText('vibe-coding')).toBeDefined();
    expect(screen.getByText('automation')).toBeDefined();
  });

  it('handles bookmark toggle for repo card', () => {
    const onToggleBookmark = vi.fn();

    render(
      <AntdRegistry>
        <GitHubRepoCard
          repo={mockRepo}
          isBookmarked={true}
          onToggleBookmark={onToggleBookmark}
        />
      </AntdRegistry>
    );

    const bookmarkBtn = screen.getByLabelText(/bookmark|lưu/i);
    fireEvent.click(bookmarkBtn);

    expect(onToggleBookmark).toHaveBeenCalledTimes(1);
    expect(onToggleBookmark).toHaveBeenCalledWith('repo-456');
  });

  it('falls back to GitHub icon when avatar image triggers error', () => {
    render(
      <AntdRegistry>
        <GitHubRepoCard repo={mockRepo} />
      </AntdRegistry>
    );

    const img = screen.getByRole('img', { name: 'superpowers' });
    fireEvent.error(img);

    expect(screen.queryByRole('img', { name: 'superpowers' })).toBeNull();
  });
});

describe('MorningBriefHero Component', () => {
  const mockBrief: MorningBrief = {
    id: 'brief-789',
    date: '2026-11-16',
    content_markdown: '### Điểm tin sáng 16/11/2026...',
    key_takeaways: [
      'Thị trường chứng khoán toàn cầu phục hồi mạnh nhờ dữ liệu lạm phát hạ nhiệt.',
      'Google DeepMind công bố thế hệ mô hình lập trình tự trị mới đạt 85% SWE-bench.',
      'Dầu thô ổn định quanh mốc 75 USD/thùng trước thềm cuộc họp OPEC+.'
    ],
    top_repos: [
      {
        repo_name: 'anthropics/anthropic-quickstarts',
        stars_today: 412,
        ai_vibe_note: 'Mẫu ứng dụng chuẩn kết hợp Claude 3.7 với function calling và streaming.',
        url: 'https://github.com/anthropics/anthropic-quickstarts'
      },
      {
        repo_name: 'microsoft/agent-framework',
        stars_today: 289,
        ai_vibe_note: 'Khung kiến trúc agent đa tác vụ tối ưu cho tự động hóa CI/CD và testing.',
        url: 'https://github.com/microsoft/agent-framework'
      }
    ],
    created_at: new Date().toISOString()
  };

  it('renders coffee icon, date, key takeaways, and top 2 vibe-coding repo spotlights', () => {
    const onRefresh = vi.fn();

    render(
      <AntdRegistry>
        <MorningBriefHero brief={mockBrief} onRefresh={onRefresh} />
      </AntdRegistry>
    );

    // Date
    expect(screen.getByText(/16\/11\/2026/)).toBeDefined();

    // Key takeaways
    expect(screen.getByText(/Thị trường chứng khoán toàn cầu phục hồi mạnh/)).toBeDefined();
    expect(screen.getByText(/Google DeepMind công bố/)).toBeDefined();
    expect(screen.getByText(/Dầu thô ổn định/)).toBeDefined();

    // Top 2 repos spotlight
    expect(screen.getByText(/anthropics\/anthropic-quickstarts/)).toBeDefined();
    expect(screen.getByText(/microsoft\/agent-framework/)).toBeDefined();
    expect(screen.getByText(/Mẫu ứng dụng chuẩn kết hợp Claude 3.7/)).toBeDefined();
  });

  it('supports collapsing and expanding the hero card', () => {
    render(
      <AntdRegistry>
        <MorningBriefHero brief={mockBrief} />
      </AntdRegistry>
    );

    // Initial state: expanded, takeaways visible
    expect(screen.getByText(/Google DeepMind công bố/)).toBeDefined();

    // Find collapse toggle button
    const toggleBtn = screen.getByRole('button', { name: /thu gọn|collapse|mở rộng|expand/i });
    fireEvent.click(toggleBtn);

    // When collapsed, detailed takeaways are hidden
    expect(screen.queryByText(/Google DeepMind công bố/)).toBeNull();

    // Click again to expand
    fireEvent.click(toggleBtn);
    expect(screen.getByText(/Google DeepMind công bố/)).toBeDefined();
  });

  it('handles refresh button click', () => {
    const onRefresh = vi.fn();

    render(
      <AntdRegistry>
        <MorningBriefHero brief={mockBrief} onRefresh={onRefresh} />
      </AntdRegistry>
    );

    const refreshBtn = screen.getByRole('button', { name: /làm mới|refresh/i });
    fireEvent.click(refreshBtn);

    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('renders graceful empty state when brief is null', () => {
    render(
      <AntdRegistry>
        <MorningBriefHero brief={null} />
      </AntdRegistry>
    );

    expect(screen.getByText(/chưa có bản tin sáng/i)).toBeDefined();
  });

  it('handles invalid date strings gracefully without rendering NaN', () => {
    render(
      <AntdRegistry>
        <MorningBriefHero brief={{ ...mockBrief, date: 'not-a-date' }} />
      </AntdRegistry>
    );

    expect(screen.queryByText(/NaN/)).toBeNull();
    expect(screen.getByText('not-a-date')).toBeDefined();
  });
});
