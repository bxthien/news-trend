'use client';

import React, { useState, useEffect, useMemo, useTransition, useDeferredValue } from 'react';
import { useRouter } from 'next/navigation';
import { Tabs, Radio, Empty } from 'antd';
import {
  FireOutlined,
  CompassOutlined,
  BookOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { Article, GitHubRepo, MorningBrief } from '@/lib/supabase/types';
import ArticleCard from './ArticleCard';
import GitHubRepoCard from './GitHubRepoCard';
import MorningBriefHero from './MorningBriefHero';
import Navbar from './Navbar';
import MobileBottomNav from './MobileBottomNav';

export interface FeedViewProps {
  initialArticles?: Article[];
  initialRepos?: GitHubRepo[];
  initialBrief?: MorningBrief | null;
  isDemo?: boolean;
}

export type FeedTab =
  | 'all'
  | 'tech'
  | 'markets'
  | 'world'
  | 'repos'
  | 'bookmarks'
  | 'briefing';

export type TimeframeFilter = 'all' | 'today' | '24h';

const BOOKMARKS_STORAGE_KEY = 'morningpulse_bookmarks';
const READ_ARTICLES_STORAGE_KEY = 'morningpulse_read_articles';

export const FeedView: React.FC<FeedViewProps> = ({
  initialArticles = [],
  initialRepos = [],
  initialBrief = null,
  isDemo = false,
}) => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<FeedTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [timeframe, setTimeframe] = useState<TimeframeFilter>('all');
  const [bookmarks, setBookmarks] = useState<Set<string>>(new Set());
  const [readOverrides, setReadOverrides] = useState<Record<string, boolean>>({});
  const [isPending, startTransition] = useTransition();

  // Helper to evaluate read state considering user overrides
  const getArticleReadState = (article: Article) => {
    return article.id in readOverrides ? readOverrides[article.id] : Boolean(article.is_read);
  };

  // Synchronize bookmarks and read states with LocalStorage
  useEffect(() => {
    try {
      const storedBookmarks = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
      if (storedBookmarks) {
        const parsed = JSON.parse(storedBookmarks);
        if (Array.isArray(parsed)) {
          setBookmarks(new Set(parsed));
        }
      }
      const storedReads = localStorage.getItem(READ_ARTICLES_STORAGE_KEY);
      if (storedReads) {
        const parsed = JSON.parse(storedReads);
        if (Array.isArray(parsed)) {
          const overrides: Record<string, boolean> = {};
          parsed.forEach((id: string) => {
            overrides[id] = true;
          });
          setReadOverrides(overrides);
        } else if (parsed && typeof parsed === 'object') {
          setReadOverrides(parsed);
        }
      }
    } catch {
      // LocalStorage access might fail in restricted environments
    }
  }, []);

  const handleToggleBookmark = (id: string) => {
    const next = new Set(bookmarks);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setBookmarks(next);
    try {
      localStorage.setItem(
        BOOKMARKS_STORAGE_KEY,
        JSON.stringify(Array.from(next))
      );
    } catch {
      // Safe ignore
    }
  };

  const handleMarkRead = (id: string) => {
    const article = initialArticles.find((a) => a.id === id);
    const currentRead = id in readOverrides ? readOverrides[id] : Boolean(article?.is_read);
    const nextOverrides: Record<string, boolean> = {
      ...readOverrides,
      [id]: !currentRead,
    };
    setReadOverrides(nextOverrides);
    try {
      localStorage.setItem(
        READ_ARTICLES_STORAGE_KEY,
        JSON.stringify(nextOverrides)
      );
    } catch {
      // Safe ignore
    }
  };

  const handleRefresh = () => {
    startTransition(() => {
      try {
        router?.refresh();
      } catch {
        if (typeof window !== 'undefined') {
          window.location.reload();
        }
      }
    });
  };

  // Filter articles based on activeTab, searchQuery, and timeframe
  const filteredArticles = useMemo(() => {
    return initialArticles.filter((article) => {
      // 1. Timeframe filter
      if (timeframe === '24h') {
        const publishedTime = new Date(article.published_at).getTime();
        const diffMs = Date.now() - publishedTime;
        if (Number.isNaN(diffMs) || diffMs > 24 * 60 * 60 * 1000) {
          return false;
        }
      } else if (timeframe === 'today') {
        const publishedDate = new Date(article.published_at);
        const today = new Date();
        const isSameDay =
          publishedDate.getDate() === today.getDate() &&
          publishedDate.getMonth() === today.getMonth() &&
          publishedDate.getFullYear() === today.getFullYear();
        if (!isSameDay) {
          return false;
        }
      }

      // 2. Category filter
      if (activeTab === 'tech') {
        const cat = (article.category || '').toLowerCase();
        if (!cat.includes('tech') && !cat.includes('ai') && !cat.includes('công nghệ')) {
          return false;
        }
      } else if (activeTab === 'markets') {
        const cat = (article.category || '').toLowerCase();
        if (!cat.includes('market') && !cat.includes('finance') && !cat.includes('thị trường')) {
          return false;
        }
      } else if (activeTab === 'world') {
        const cat = (article.category || '').toLowerCase();
        if (!cat.includes('world') && !cat.includes('geo') && !cat.includes('thế giới')) {
          return false;
        }
      } else if (activeTab === 'bookmarks') {
        if (!bookmarks.has(article.id)) {
          return false;
        }
      }

      // 3. Search query filter
      if (deferredSearchQuery.trim()) {
        const q = deferredSearchQuery.trim().toLowerCase();
        const titleMatch = (article.title || '').toLowerCase().includes(q);
        const excerptMatch = (article.excerpt || '').toLowerCase().includes(q);
        const summaryMatch = (article.ai_summary || '').toLowerCase().includes(q);
        const sourceMatch = (article.source || '').toLowerCase().includes(q);
        if (!titleMatch && !excerptMatch && !summaryMatch && !sourceMatch) {
          return false;
        }
      }

      return true;
    });
  }, [initialArticles, activeTab, timeframe, deferredSearchQuery, bookmarks]);

  // Filter repos based on searchQuery and activeTab
  const filteredRepos = useMemo(() => {
    return initialRepos.filter((repo) => {
      if (activeTab === 'bookmarks') {
        if (!bookmarks.has(repo.id)) {
          return false;
        }
      }

      if (deferredSearchQuery.trim()) {
        const q = deferredSearchQuery.trim().toLowerCase();
        const nameMatch = (repo.repo_name || '').toLowerCase().includes(q);
        const descMatch = (repo.description || '').toLowerCase().includes(q);
        const vibeMatch = (repo.ai_vibe_note || '').toLowerCase().includes(q);
        const langMatch = (repo.language || '').toLowerCase().includes(q);
        const tagMatch = (repo.vibe_tags || []).some((t) =>
          t.toLowerCase().includes(q)
        );
        if (!nameMatch && !descMatch && !vibeMatch && !langMatch && !tagMatch) {
          return false;
        }
      }

      return true;
    });
  }, [initialRepos, activeTab, deferredSearchQuery, bookmarks]);

  const tabItems = [
    { key: 'all', label: 'Tất cả' },
    { key: 'tech', label: 'Công nghệ & AI' },
    { key: 'markets', label: 'Thị trường' },
    { key: 'world', label: 'Thế giới' },
    { key: 'repos', label: 'GitHub Trending' },
    { key: 'bookmarks', label: 'Đã lưu' },
  ];

  const isSavedTab = activeTab === 'bookmarks';
  const showArticles = activeTab !== 'repos' && activeTab !== 'briefing' && !isSavedTab;
  const showRepos = activeTab === 'repos';
  const isBriefingTab = activeTab === 'briefing';

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 flex flex-col">
      {/* Desktop Sticky Navbar */}
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onRefresh={handleRefresh}
        isRefreshing={isPending}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-24 md:pb-12">
        {/* Demo Mode Notification Banner */}
        {isDemo && (
          <div
            role="status"
            className="mb-4 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs sm:text-sm flex items-center justify-between shadow-xs transition-colors"
          >
            <span>
              💡 Đang hiển thị dữ liệu mẫu (Demo Mode) — Thêm Supabase & Gemini API keys vào .env.local để kích hoạt dữ liệu cào tự động.
            </span>
          </div>
        )}

        {/* Mobile Search Bar (< md) */}
        <div className="md:hidden mb-4">
          <input
            type="search"
            placeholder="Tìm kiếm tin tức, AI summary..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 text-gray-900 dark:text-gray-100 placeholder-gray-400"
          />
        </div>

        {/* Morning Briefing Hero (Prominently rendered) */}
        {(activeTab === 'all' || isBriefingTab) && (
          <MorningBriefHero brief={initialBrief} onRefresh={handleRefresh} />
        )}

        {/* Navigation & Filter Bar */}
        {!isBriefingTab && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5 pb-2 border-b border-gray-200 dark:border-gray-800">
            {/* Category Tabs */}
            <div className="overflow-x-auto no-scrollbar">
              <Tabs
                activeKey={activeTab}
                onChange={(key) => setActiveTab(key as FeedTab)}
                items={tabItems}
                className="font-medium"
              />
            </div>

            {/* Timeframe Selector (Only for article feeds when articles are present) */}
            {activeTab !== 'repos' && initialArticles.length > 0 && (
              <div className="flex items-center gap-2 self-start sm:self-center">
                <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                  Thời gian:
                </span>
                <Radio.Group
                  value={timeframe}
                  onChange={(e) => setTimeframe(e.target.value as TimeframeFilter)}
                  size="small"
                  optionType="button"
                  buttonStyle="solid"
                >
                  <Radio.Button value="all">Tất cả</Radio.Button>
                  <Radio.Button value="today">Hôm nay</Radio.Button>
                  <Radio.Button value="24h">24h qua</Radio.Button>
                </Radio.Group>
              </div>
            )}
          </div>
        )}

        {/* Saved Items View (Bookmarks) */}
        {isSavedTab && (
          <div>
            {filteredArticles.length === 0 && filteredRepos.length === 0 ? (
              <div className="py-12 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 text-center my-4 p-8">
                <Empty
                  description={
                    <span className="text-gray-500 dark:text-gray-400 text-sm">
                      {searchQuery
                        ? `Không tìm thấy bài viết hoặc repository nào phù hợp với từ khóa "${searchQuery}".`
                        : 'Chưa có bài viết hoặc repository nào được lưu vào danh sách Bookmark.'}
                    </span>
                  }
                />
              </div>
            ) : (
              <div className="space-y-8">
                {filteredArticles.length > 0 && (
                  <div>
                    <h3 className="text-base font-bold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                      <BookOutlined className="text-blue-500" />
                      <span>Bài viết đã lưu ({filteredArticles.length})</span>
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredArticles.map((article) => (
                        <ArticleCard
                          key={article.id}
                          article={{
                            ...article,
                            is_read: getArticleReadState(article),
                          }}
                          isBookmarked={bookmarks.has(article.id)}
                          onToggleBookmark={handleToggleBookmark}
                          onMarkRead={handleMarkRead}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {filteredRepos.length > 0 && (
                  <div>
                    <h3 className="text-base font-bold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                      <FireOutlined className="text-amber-500" />
                      <span>Repositories đã lưu ({filteredRepos.length})</span>
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredRepos.map((repo) => (
                        <GitHubRepoCard
                          key={repo.id}
                          repo={repo}
                          isBookmarked={bookmarks.has(repo.id)}
                          onToggleBookmark={handleToggleBookmark}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Regular Articles Feed */}
        {showArticles && (
          <div>
            {filteredArticles.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredArticles.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={{
                      ...article,
                      is_read: getArticleReadState(article),
                    }}
                    isBookmarked={bookmarks.has(article.id)}
                    onToggleBookmark={handleToggleBookmark}
                    onMarkRead={handleMarkRead}
                  />
                ))}
              </div>
            ) : (
              <div className="py-12 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 text-center my-4 p-8">
                <Empty
                  description={
                    <span className="text-gray-500 dark:text-gray-400 text-sm">
                      {searchQuery
                        ? `Không tìm thấy bài viết nào phù hợp với từ khóa "${searchQuery}".`
                        : 'Hiện tại chưa có bài viết nào trong danh mục này.'}
                    </span>
                  }
                />
              </div>
            )}
          </div>
        )}

        {/* GitHub Trending View */}
        {showRepos && (
          <div>
            {filteredRepos.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredRepos.map((repo) => (
                  <GitHubRepoCard
                    key={repo.id}
                    repo={repo}
                    isBookmarked={bookmarks.has(repo.id)}
                    onToggleBookmark={handleToggleBookmark}
                  />
                ))}
              </div>
            ) : (
              <div className="py-12 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 text-center my-4 p-8">
                <Empty
                  description={
                    <span className="text-gray-500 dark:text-gray-400 text-sm">
                      {searchQuery
                        ? `Không tìm thấy repository nào phù hợp với từ khóa "${searchQuery}".`
                        : 'Chưa có repository trending nào.'}
                    </span>
                  }
                />
              </div>
            )}
          </div>
        )}

        {/* Briefing Tab Focused View */}
        {isBriefingTab && !initialBrief && (
          <div className="py-12 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 text-center my-4 p-8">
            <Empty description="Chưa có bản tin sáng nào được tạo hôm nay." />
          </div>
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation */}
      <MobileBottomNav
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab as FeedTab)}
        savedCount={bookmarks.size}
      />
    </div>
  );
};

export default FeedView;
