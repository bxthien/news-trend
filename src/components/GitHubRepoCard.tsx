'use client';

import React from 'react';
import { Tag, Button, Tooltip } from 'antd';
import {
  GithubOutlined,
  StarFilled,
  StarOutlined,
  FireFilled,
  RobotOutlined,
  LinkOutlined,
} from '@ant-design/icons';
import { GitHubRepo } from '@/lib/supabase/types';

export interface GitHubRepoCardProps {
  repo: GitHubRepo;
  isBookmarked?: boolean;
  onToggleBookmark?: (id: string) => void;
}

/**
 * Format star counts (e.g. 12450 -> "12,450" or "12.5k")
 */
function formatStars(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return count.toLocaleString();
}

export const GitHubRepoCard: React.FC<GitHubRepoCardProps> = ({
  repo,
  isBookmarked = false,
  onToggleBookmark,
}) => {
  // Extract owner from repo_name (e.g. "microsoft/agent-framework" -> "microsoft")
  const ownerName = repo.repo_name.includes('/')
    ? repo.repo_name.split('/')[0]
    : null;

  return (
    <article
      data-testid={`github-repo-card-${repo.id}`}
      className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition-all duration-200"
    >
      <div>
        {/* Header: Repo link, Owner avatar or icon, and +X stars today badge */}
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            {ownerName ? (
              <img
                src={`https://github.com/${ownerName}.png?size=48`}
                alt={ownerName}
                className="w-6 h-6 rounded-full flex-shrink-0 bg-gray-100"
                onError={(e) => {
                  // Fallback if avatar fails to load
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : (
              <GithubOutlined className="text-xl text-gray-700 dark:text-gray-300 flex-shrink-0" />
            )}
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 truncate mb-0">
              <a
                href={repo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                {repo.repo_name}
              </a>
            </h3>
          </div>

          {/* High-visibility green badge for daily star velocity */}
          <div className="flex-shrink-0 bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold text-xs px-2.5 py-1 rounded-full border border-emerald-300 dark:border-emerald-700 inline-flex items-center gap-1 shadow-sm">
            <FireFilled className="text-emerald-600 dark:text-emerald-400 text-xs" />
            <span>+{repo.stars_today} stars today</span>
          </div>
        </div>

        {/* Stats Row: Total Stars & Primary Language */}
        <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 mb-2.5">
          <span className="flex items-center gap-1 font-medium text-gray-700 dark:text-gray-300">
            <StarFilled className="text-amber-400 text-sm" />
            <span>★ {repo.stars.toLocaleString()} ({formatStars(repo.stars)})</span>
          </span>
          {repo.language && (
            <Tag color="cyan" className="m-0 text-xs font-normal">
              {repo.language}
            </Tag>
          )}
        </div>

        {/* Description */}
        {repo.description && (
          <p className="text-sm text-gray-600 dark:text-gray-400 my-2 line-clamp-2 leading-relaxed">
            {repo.description}
          </p>
        )}

        {/* AI Vibe Note Highlight Callout */}
        {repo.ai_vibe_note && (
          <div className="bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/50 rounded-lg p-3 my-2 text-sm text-gray-800 dark:text-gray-200">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 mb-1 uppercase tracking-wide">
              <RobotOutlined className="text-blue-600 dark:text-blue-400" />
              <span>AI Vibe Note — Giá trị workflow</span>
            </div>
            <p className="mb-0 text-xs sm:text-sm leading-relaxed font-normal">
              {repo.ai_vibe_note}
            </p>
          </div>
        )}

        {/* Vibe Tags */}
        {repo.vibe_tags && repo.vibe_tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {repo.vibe_tags.map((tag) => (
              <Tag
                key={tag}
                className="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300 border-none text-xs m-0"
              >
                {tag}
              </Tag>
            ))}
          </div>
        )}
      </div>

      {/* Quick Action Bar */}
      <div className="flex items-center justify-between pt-3 mt-3 border-t border-gray-100 dark:border-gray-800/80">
        <Tooltip title={isBookmarked ? 'Bỏ lưu repository' : 'Lưu repository'}>
          <Button
            type="text"
            size="small"
            shape="circle"
            aria-label={isBookmarked ? 'Bỏ lưu repository (Bookmark)' : 'Lưu repository (Bookmark)'}
            onClick={() => onToggleBookmark?.(repo.id)}
            icon={
              isBookmarked ? (
                <StarFilled className="text-amber-500 text-base" />
              ) : (
                <StarOutlined className="text-gray-400 hover:text-amber-500 text-base" />
              )
            }
          />
        </Tooltip>

        <Tooltip title="Xem repository trên GitHub">
          <a
            href={repo.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Xem trên GitHub"
            className="text-gray-400 hover:text-blue-500 dark:text-gray-500 dark:hover:text-blue-400 p-1.5 inline-flex items-center transition-colors"
          >
            <LinkOutlined className="text-base" />
          </a>
        </Tooltip>
      </div>
    </article>
  );
};

export default GitHubRepoCard;
