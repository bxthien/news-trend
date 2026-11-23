'use client';

import React, { useState } from 'react';
import { Button, Tag } from 'antd';
import {
  CoffeeOutlined,
  ReloadOutlined,
  UpOutlined,
  DownOutlined,
  FireFilled,
  RobotOutlined,
  CheckCircleTwoTone,
  ThunderboltFilled,
} from '@ant-design/icons';
import { MorningBrief, TopRepoBriefItem } from '@/lib/supabase/types';

export interface MorningBriefHeroProps {
  brief: MorningBrief | null;
  onRefresh?: () => void;
}

/**
 * Format ISO or YYYY-MM-DD date into DD/MM/YYYY
 */
function formatBriefDate(dateStr: string): string {
  try {
    if (Number.isNaN(new Date(dateStr).getTime())) {
      return dateStr;
    }
    const parts = dateStr.split('-');
    if (parts.length === 3 && parts[0].length === 4 && parts[1].length === 2 && parts[2].length === 2) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return dateStr;
  }
}

export const MorningBriefHero: React.FC<MorningBriefHeroProps> = ({
  brief,
  onRefresh,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  // If no brief is available yet
  if (!brief) {
    return (
      <div className="bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-yellow-500/10 border border-amber-200/80 dark:border-amber-800/50 rounded-2xl p-5 sm:p-6 mb-6 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center text-amber-700 dark:text-amber-400">
              <CoffeeOutlined className="text-xl" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-0.5">
                Morning Briefing
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-0">
                Chưa có bản tin sáng cho ngày hôm nay.
              </p>
            </div>
          </div>
          {onRefresh && (
            <Button
              icon={<ReloadOutlined />}
              onClick={onRefresh}
              className="font-medium"
            >
              Làm mới
            </Button>
          )}
        </div>
      </div>
    );
  }

  // Parse top_repos if serialized as string or array
  let topRepos: TopRepoBriefItem[] = [];
  if (brief.top_repos) {
    if (Array.isArray(brief.top_repos)) {
      topRepos = brief.top_repos as TopRepoBriefItem[];
    } else if (typeof brief.top_repos === 'string') {
      try {
        topRepos = JSON.parse(brief.top_repos);
      } catch {
        topRepos = [];
      }
    }
  }

  const spotlightRepos = topRepos.slice(0, 2);
  const formattedDate = formatBriefDate(brief.date);

  return (
    <section className="bg-gradient-to-br from-amber-50/90 via-orange-50/60 to-amber-100/50 dark:from-amber-950/20 dark:via-gray-900 dark:to-gray-900 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-5 sm:p-6 shadow-sm mb-6 transition-all duration-300">
      {/* Top Bar: Title, Date, Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-sm">
            <CoffeeOutlined className="text-xl" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100 mb-0">
                Điểm tin sáng 3 phút
              </h2>
              <Tag color="orange" className="font-semibold text-xs m-0">
                {formattedDate}
              </Tag>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-0">
              Tổng hợp nhanh tin tức toàn cầu & các repo vibe-coding nổi bật
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && (
            <Button
              size="middle"
              icon={<ReloadOutlined />}
              onClick={onRefresh}
              className="font-medium"
            >
              Làm mới
            </Button>
          )}
          <Button
            size="middle"
            onClick={() => setIsCollapsed(!isCollapsed)}
            icon={isCollapsed ? <DownOutlined /> : <UpOutlined />}
            className="font-medium"
          >
            {isCollapsed ? 'Mở rộng' : 'Thu gọn'}
          </Button>
        </div>
      </div>

      {/* Collapsed state teaser */}
      {isCollapsed ? (
        <div className="mt-3 pt-3 border-t border-amber-200/60 dark:border-amber-800/40 text-xs sm:text-sm text-gray-600 dark:text-gray-400 flex items-center justify-between">
          <span>
            ☕ {brief.key_takeaways?.length || 0} điểm tin cốt lõi • {spotlightRepos.length} repo vibe-coding tiêu điểm
          </span>
          <span className="italic text-xs text-gray-500">Nhấn &quot;Mở rộng&quot; để xem đầy đủ</span>
        </div>
      ) : (
        <div className="mt-4 pt-4 border-t border-amber-200/60 dark:border-amber-800/40 space-y-5">
          {/* Section 1: Key Takeaways */}
          {brief.key_takeaways && brief.key_takeaways.length > 0 && (
            <div>
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300 flex items-center gap-1.5 mb-2.5">
                <ThunderboltFilled className="text-amber-600 dark:text-amber-400" />
                <span>Tiêu điểm toàn cầu & Công nghệ</span>
              </h3>
              <ul className="space-y-2 list-none pl-0 mb-0">
                {brief.key_takeaways.map((takeaway, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm sm:text-base text-gray-800 dark:text-gray-200 leading-relaxed"
                  >
                    <CheckCircleTwoTone
                      twoToneColor="#f59e0b"
                      className="text-base mt-0.5 flex-shrink-0"
                    />
                    <span>{takeaway}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Section 2: Vibe Coding Spotlight Repos */}
          {spotlightRepos.length > 0 && (
            <div>
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-blue-900 dark:text-blue-300 flex items-center gap-1.5 mb-2.5">
                <RobotOutlined className="text-blue-600 dark:text-blue-400" />
                <span>🚀 Vibe Coding Spotlight — 2 Repos Tiêu Điểm</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {spotlightRepos.map((item, idx) => {
                  const repoUrl =
                    item.url || `https://github.com/${item.repo_name}`;
                  return (
                    <div
                      key={item.repo_name || idx}
                      className="bg-white/90 dark:bg-gray-800/90 border border-amber-200/80 dark:border-gray-700 rounded-xl p-3.5 shadow-sm hover:shadow transition-shadow flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <a
                            href={repoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold text-sm sm:text-base text-gray-900 dark:text-gray-100 hover:text-blue-600 dark:hover:text-blue-400 truncate"
                          >
                            {item.repo_name}
                          </a>
                          {item.stars_today !== undefined && (
                            <span className="flex-shrink-0 bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold text-xs px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-700 inline-flex items-center gap-1">
                              <FireFilled className="text-emerald-600 dark:text-emerald-400 text-xs" />
                              <span>+{item.stars_today}</span>
                            </span>
                          )}
                        </div>
                        {item.ai_vibe_note && (
                          <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 mb-0 leading-relaxed font-normal">
                            💡 {item.ai_vibe_note}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default MorningBriefHero;
