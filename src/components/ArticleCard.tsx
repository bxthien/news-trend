'use client';

import React from 'react';
import { Tag, Button, Tooltip } from 'antd';
import {
  StarOutlined,
  StarFilled,
  CheckCircleOutlined,
  CheckCircleFilled,
  LinkOutlined,
  ThunderboltOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { Article } from '@/lib/supabase/types';

export interface ArticleCardProps {
  article: Article;
  isBookmarked?: boolean;
  onToggleBookmark?: (id: string) => void;
  onMarkRead?: (id: string) => void;
}

/**
 * Format timestamp into relative Vietnamese time (e.g. "15 phút trước", "2 giờ trước")
 */
function formatRelativeTime(dateString: string): string {
  try {
    const published = new Date(dateString).getTime();
    if (Number.isNaN(published)) {
      return dateString;
    }
    const now = Date.now();
    const diffMs = now - published;
    const diffSec = Math.floor(diffMs / 1000);

    if (diffSec < 60) {
      return 'vừa xong';
    }
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) {
      return `${diffMin} phút trước`;
    }
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) {
      return `${diffHours} giờ trước`;
    }
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) {
      return `${diffDays} ngày trước`;
    }

    const d = new Date(dateString);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return dateString;
  }
}

/**
 * Get category display badge configuration
 */
function getCategoryBadge(category: string): { color: string; label: string } {
  const cat = (category || '').toLowerCase();
  if (cat.includes('tech') || cat.includes('ai') || cat.includes('công nghệ')) {
    return { color: 'blue', label: 'Tech & AI' };
  }
  if (cat.includes('market') || cat.includes('finance') || cat.includes('thị trường')) {
    return { color: 'green', label: 'Markets' };
  }
  if (cat.includes('world') || cat.includes('geo') || cat.includes('thế giới')) {
    return { color: 'purple', label: 'Geopolitics & World' };
  }
  return { color: 'default', label: category };
}

export const ArticleCard: React.FC<ArticleCardProps> = ({
  article,
  isBookmarked = false,
  onToggleBookmark,
  onMarkRead,
}) => {
  const categoryInfo = getCategoryBadge(article.category);
  const relativeTime = formatRelativeTime(article.published_at);

  // Parse AI summary bullets if formatted with bullets or newlines
  const summaryBullets = article.ai_summary
    ? article.ai_summary
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
    : [];

  return (
    <article
      data-testid={`article-card-${article.id}`}
      className={`bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition-all duration-200 ${
        article.is_read ? 'opacity-60' : ''
      }`}
    >
      <div>
        {/* Header metadata: Category, Source badge, Relative time */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Tag color={categoryInfo.color} className="font-medium m-0">
              {categoryInfo.label}
            </Tag>
            <Tag className="bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border-none font-medium m-0">
              {article.source}
            </Tag>
          </div>
          <span className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1">
            <ClockCircleOutlined className="text-xs" />
            <span>{relativeTime}</span>
          </span>
        </div>

        {/* Article Title with external link */}
        <h3 className="mb-2">
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-base sm:text-lg text-gray-900 dark:text-gray-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors line-clamp-2 leading-snug"
          >
            {article.title}
          </a>
        </h3>

        {/* Pre-generated AI Summary Highlight */}
        {article.ai_summary ? (
          <div className="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-lg p-3 my-2 text-sm text-gray-800 dark:text-gray-200">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1.5 uppercase tracking-wide">
              <ThunderboltOutlined className="text-amber-600 dark:text-amber-400" />
              <span>Tóm tắt AI (TL;DR)</span>
            </div>
            <ul className="space-y-1 list-none pl-0 mb-0">
              {summaryBullets.map((bullet, idx) => (
                <li key={idx} className="leading-relaxed">
                  {bullet.startsWith('•') || bullet.startsWith('-') ? (
                    bullet
                  ) : (
                    <span>• {bullet}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ) : article.excerpt ? (
          <p className="text-sm text-gray-600 dark:text-gray-400 my-2 line-clamp-2 leading-relaxed">
            {article.excerpt}
          </p>
        ) : (
          <div className="text-xs text-gray-400 dark:text-gray-500 italic my-2">
            Chưa có tóm tắt AI cho tin tức này.
          </div>
        )}
      </div>

      {/* Quick Action Bar */}
      <div className="flex items-center justify-between pt-3 mt-2 border-t border-gray-100 dark:border-gray-800/80">
        <div className="flex items-center gap-1">
          <Tooltip title={isBookmarked ? 'Bỏ lưu' : 'Lưu bài viết'}>
            <Button
              type="text"
              size="small"
              shape="circle"
              aria-label={isBookmarked ? 'Bỏ lưu bài viết (Bookmark)' : 'Lưu bài viết (Bookmark)'}
              onClick={() => onToggleBookmark?.(article.id)}
              icon={
                isBookmarked ? (
                  <StarFilled className="text-amber-500 text-base" />
                ) : (
                  <StarOutlined className="text-gray-400 hover:text-amber-500 text-base" />
                )
              }
            />
          </Tooltip>

          <Tooltip title={article.is_read ? 'Đánh dấu chưa đọc' : 'Đánh dấu đã đọc'}>
            <Button
              type="text"
              size="small"
              shape="circle"
              aria-label={article.is_read ? 'Đánh dấu chưa đọc' : 'Đánh dấu đã đọc'}
              onClick={() => onMarkRead?.(article.id)}
              icon={
                article.is_read ? (
                  <CheckCircleFilled className="text-emerald-500 text-base" />
                ) : (
                  <CheckCircleOutlined className="text-gray-400 hover:text-emerald-500 text-base" />
                )
              }
            />
          </Tooltip>
        </div>

        <Tooltip title="Xem bài viết gốc">
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Xem bài gốc"
            className="text-gray-400 hover:text-blue-500 dark:text-gray-500 dark:hover:text-blue-400 p-1.5 inline-flex items-center transition-colors"
          >
            <LinkOutlined className="text-base" />
          </a>
        </Tooltip>
      </div>
    </article>
  );
};

export default ArticleCard;
