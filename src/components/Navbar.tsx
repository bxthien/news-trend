'use client';

import React from 'react';
import { Input, Button, Tag } from 'antd';
import {
  SearchOutlined,
  ReloadOutlined,
  ThunderboltFilled,
  CalendarOutlined,
} from '@ant-design/icons';

export interface NavbarProps {
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

/**
 * Format current date in Vietnamese locale (e.g., "Thứ Năm, 20/11/2026")
 */
function getCurrentDateString(): string {
  try {
    const now = new Date();
    const days = [
      'Chủ Nhật',
      'Thứ Hai',
      'Thứ Ba',
      'Thứ Tư',
      'Thứ Năm',
      'Thứ Sáu',
      'Thứ Bảy',
    ];
    const dayName = days[now.getDay()];
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    return `${dayName}, ${day}/${month}/${year}`;
  } catch {
    return 'Hôm nay';
  }
}

export const Navbar: React.FC<NavbarProps> = ({
  searchQuery = '',
  onSearchChange,
  onRefresh,
  isRefreshing = false,
}) => {
  const dateStr = getCurrentDateString();

  return (
    <header className="hidden md:flex sticky top-0 z-40 w-full bg-white/90 dark:bg-gray-900/90 backdrop-blur border-b border-gray-200 dark:border-gray-800 transition-colors">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand & Logo */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-sm">
            <ThunderboltFilled className="text-lg" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base tracking-tight text-gray-900 dark:text-gray-100">
                MorningPulse
              </span>
              <span className="bg-blue-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">
                AI
              </span>
            </div>
            <span className="text-[11px] text-gray-400 dark:text-gray-500 font-medium">
              Daily Intelligence & Repo Radar
            </span>
          </div>
        </div>

        {/* Center: Search input with clear button */}
        <div className="flex-1 max-w-md mx-4">
          <Input
            placeholder="Tìm kiếm tin tức, chủ đề, AI summary..."
            allowClear
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            prefix={<SearchOutlined className="text-gray-400 mr-1" />}
            className="w-full rounded-lg bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700"
            size="middle"
          />
        </div>

        {/* Right side: Date Badge & Refresh Button */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <Tag
            icon={<CalendarOutlined />}
            suppressHydrationWarning
            className="hidden lg:inline-flex items-center gap-1.5 py-1 px-2.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-none font-medium text-xs m-0"
          >
            {dateStr}
          </Tag>

          {onRefresh && (
            <Button
              type="default"
              icon={<ReloadOutlined className={isRefreshing ? 'animate-spin' : ''} />}
              loading={isRefreshing}
              onClick={onRefresh}
              className="rounded-lg font-medium flex items-center gap-1.5"
            >
              Làm mới
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
