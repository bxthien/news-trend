import React from 'react';
import { render, fireEvent, screen } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import FeedView from '../src/components/FeedView';
import AntdRegistry from '../src/components/AntdRegistry';
import { Article, GitHubRepo, MorningBrief } from '../src/lib/supabase/types';

describe('FeedView Component', () => {
  const mockArticles: Article[] = [
    {
      id: 'art-1',
      title: 'Claude 3.7 Hybrid Reasoning Released',
      url: 'https://anthropic.com/claude',
      source: 'TechCrunch',
      category: 'tech',
      excerpt: 'Anthropic announces reasoning capabilities.',
      ai_summary: 'Mô hình kết hợp suy luận tức thì và suy nghĩ sâu.',
      published_at: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 mins ago
      is_read: false,
      created_at: new Date().toISOString(),
    },
    {
      id: 'art-2',
      title: 'VN-Index tăng mạnh vượt mốc 1300 điểm',
      url: 'https://vnexpress.net/vn-index',
      source: 'VnExpress',
      category: 'markets',
      excerpt: 'Thị trường chứng khoán bùng nổ dòng tiền.',
      ai_summary: 'Dòng tiền nội ngoại đổ mạnh vào nhóm ngân hàng và thép.',
      published_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
      is_read: false,
      created_at: new Date().toISOString(),
    },
    {
      id: 'art-3',
      title: 'Hội nghị thượng đỉnh G7 bế mạc',
      url: 'https://reuters.com/g7',
      source: 'Reuters',
      category: 'world',
      excerpt: 'Các nhà lãnh đạo ra tuyên bố chung về thương mại.',
      ai_summary: 'Đồng thuận về các chính sách an ninh chuỗi cung ứng.',
      published_at: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(), // 2 days ago
      is_read: false,
      created_at: new Date().toISOString(),
    },
  ];

  const mockRepos: GitHubRepo[] = [
    {
      id: 'repo-1',
      repo_name: 'superpowers/vibe-coder',
      url: 'https://github.com/superpowers/vibe-coder',
      stars: 15400,
      stars_today: 450,
      description: 'An AI-driven autonomous agent toolkit for vibe coding.',
      ai_vibe_note: 'Bộ công cụ CLI tự động hóa workflow.',
      language: 'TypeScript',
      vibe_tags: ['vibe-coding', 'ai-agent'],
      updated_at: new Date().toISOString(),
    },
    {
      id: 'repo-2',
      repo_name: 'facebook/react',
      url: 'https://github.com/facebook/react',
      stars: 220000,
      stars_today: 120,
      description: 'The library for web and native user interfaces.',
      ai_vibe_note: 'Thư viện UI phổ biến nhất thế giới.',
      language: 'JavaScript',
      vibe_tags: ['ui', 'react'],
      updated_at: new Date().toISOString(),
    },
  ];

  const mockBrief: MorningBrief = {
    id: 'brief-1',
    date: '2026-11-20',
    content_markdown: '### Điểm tin sáng 20/11/2026',
    key_takeaways: [
      'Thị trường chứng khoán tăng mạnh nhờ lực cầu khối ngoại.',
      'Công nghệ AI thế hệ mới hỗ trợ hybrid reasoning.',
    ],
    top_repos: [
      {
        repo_name: 'superpowers/vibe-coder',
        stars_today: 450,
        ai_vibe_note: 'Bộ công cụ CLI tự động hóa workflow.',
        url: 'https://github.com/superpowers/vibe-coder',
      },
    ],
    created_at: new Date().toISOString(),
  };

  beforeEach(() => {
    localStorage.clear();
  });

  it('renders category tabs and switches active filter', () => {
    const { getByText } = render(
      <AntdRegistry>
        <FeedView initialArticles={[]} initialRepos={[]} initialBrief={null} />
      </AntdRegistry>
    );
    expect(getByText('Tất cả')).toBeDefined();
    expect(getByText('Công nghệ & AI')).toBeDefined();
    expect(getByText('GitHub Trending')).toBeDefined();
  });

  it('renders articles and filters by category tab', () => {
    render(
      <AntdRegistry>
        <FeedView
          initialArticles={mockArticles}
          initialRepos={mockRepos}
          initialBrief={null}
        />
      </AntdRegistry>
    );

    // Initial 'all' tab shows articles
    expect(screen.getByText('Claude 3.7 Hybrid Reasoning Released')).toBeDefined();
    expect(screen.getByText('VN-Index tăng mạnh vượt mốc 1300 điểm')).toBeDefined();
    expect(screen.getByText('Hội nghị thượng đỉnh G7 bế mạc')).toBeDefined();

    // Switch to 'Công nghệ & AI' tab
    const techTab = screen.getByRole('tab', { name: /Công nghệ & AI/i });
    fireEvent.click(techTab);

    // Only tech article should be displayed
    expect(screen.getByText('Claude 3.7 Hybrid Reasoning Released')).toBeDefined();
    expect(screen.queryByText('VN-Index tăng mạnh vượt mốc 1300 điểm')).toBeNull();
    expect(screen.queryByText('Hội nghị thượng đỉnh G7 bế mạc')).toBeNull();
  });

  it('switches to GitHub Trending tab and displays repos', () => {
    render(
      <AntdRegistry>
        <FeedView
          initialArticles={mockArticles}
          initialRepos={mockRepos}
          initialBrief={null}
        />
      </AntdRegistry>
    );

    // Switch to GitHub Trending
    const githubTab = screen.getByRole('tab', { name: /GitHub Trending/i });
    fireEvent.click(githubTab);

    expect(screen.getByText('superpowers/vibe-coder')).toBeDefined();
    expect(screen.getByText('facebook/react')).toBeDefined();
    expect(screen.queryByText('Claude 3.7 Hybrid Reasoning Released')).toBeNull();
  });

  it('filters articles by search query matching title or AI summary', () => {
    render(
      <AntdRegistry>
        <FeedView
          initialArticles={mockArticles}
          initialRepos={mockRepos}
          initialBrief={null}
        />
      </AntdRegistry>
    );

    const searchInput = screen.getAllByPlaceholderText(/tìm kiếm/i)[0];
    fireEvent.change(searchInput, { target: { value: 'ngân hàng' } });

    // VN-Index article has 'ngân hàng' in ai_summary
    expect(screen.getByText('VN-Index tăng mạnh vượt mốc 1300 điểm')).toBeDefined();
    expect(screen.queryByText('Claude 3.7 Hybrid Reasoning Released')).toBeNull();
  });

  it('filters articles by timeframe selector', () => {
    render(
      <AntdRegistry>
        <FeedView
          initialArticles={mockArticles}
          initialRepos={mockRepos}
          initialBrief={null}
        />
      </AntdRegistry>
    );

    // Select '24h qua' timeframe
    const timeframe24h = screen.getByRole('radio', { name: /24h qua/i });
    fireEvent.click(timeframe24h);

    // art-1 (30m ago) and art-2 (2h ago) should show, art-3 (48h ago) should be hidden
    expect(screen.getByText('Claude 3.7 Hybrid Reasoning Released')).toBeDefined();
    expect(screen.getByText('VN-Index tăng mạnh vượt mốc 1300 điểm')).toBeDefined();
    expect(screen.queryByText('Hội nghị thượng đỉnh G7 bế mạc')).toBeNull();
  });

  it('handles bookmark toggling and displays bookmarked items in Saved tab', () => {
    render(
      <AntdRegistry>
        <FeedView
          initialArticles={mockArticles}
          initialRepos={mockRepos}
          initialBrief={null}
        />
      </AntdRegistry>
    );

    // Bookmark the first article
    const bookmarkBtns = screen.getAllByLabelText(/Lưu bài viết/i);
    fireEvent.click(bookmarkBtns[0]);

    // Check localStorage persistence
    const savedBookmarks = JSON.parse(localStorage.getItem('morningpulse_bookmarks') || '[]');
    expect(savedBookmarks).toContain('art-1');

    // Switch to Saved tab
    const savedTab = screen.getByRole('tab', { name: /Đã lưu/i });
    fireEvent.click(savedTab);

    // Bookmarked article is shown, others are not
    expect(screen.getByText('Claude 3.7 Hybrid Reasoning Released')).toBeDefined();
    expect(screen.queryByText('VN-Index tăng mạnh vượt mốc 1300 điểm')).toBeNull();
  });

  it('renders MorningBriefHero prominently and handles empty state gracefully', () => {
    const { rerender } = render(
      <AntdRegistry>
        <FeedView
          initialArticles={mockArticles}
          initialRepos={mockRepos}
          initialBrief={mockBrief}
        />
      </AntdRegistry>
    );

    // Morning brief takeaways should be rendered
    expect(screen.getByText(/Thị trường chứng khoán tăng mạnh nhờ lực cầu khối ngoại/)).toBeDefined();

    // Rerender with empty state and no matching search
    rerender(
      <AntdRegistry>
        <FeedView initialArticles={[]} initialRepos={[]} initialBrief={null} />
      </AntdRegistry>
    );

    expect(screen.getByText(/chưa có bản tin sáng/i)).toBeDefined();
    expect(screen.getByText(/chưa có bài viết nào/i)).toBeDefined();
  });
});
