'use client';

import React from 'react';
import { Badge } from 'antd';

export interface MobileBottomNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  savedCount?: number;
}

interface NavItem {
  key: string;
  label: string;
  icon: string;
  matcher: (activeTab: string) => boolean;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onTabChange,
  savedCount = 0,
}) => {
  const navItems: NavItem[] = [
    {
      key: 'briefing',
      label: 'Briefing',
      icon: '☕',
      matcher: (tab) => tab === 'briefing',
    },
    {
      key: 'all',
      label: 'Feed',
      icon: '📰',
      matcher: (tab) => ['all', 'tech', 'markets', 'world'].includes(tab),
    },
    {
      key: 'repos',
      label: 'GitHub',
      icon: '⭐',
      matcher: (tab) => tab === 'repos',
    },
    {
      key: 'bookmarks',
      label: 'Saved',
      icon: '🔖',
      matcher: (tab) => tab === 'bookmarks',
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/90 dark:bg-gray-900/90 backdrop-blur border-t border-gray-200 dark:border-gray-800 flex justify-around py-2 safe-area-pb shadow-lg"
    >
      {navItems.map((item) => {
        const isActive = item.matcher(activeTab);
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onTabChange(item.key)}
            className={`flex flex-col items-center justify-center flex-1 py-1 px-2 rounded-lg transition-colors focus:outline-none ${
              isActive
                ? 'text-blue-600 dark:text-blue-400 font-semibold'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            <div className="relative text-lg leading-none mb-1">
              <span>{item.icon}</span>
              {item.key === 'bookmarks' && savedCount > 0 && (
                <span className="absolute -top-1 -right-2 bg-amber-500 text-white text-[10px] font-bold px-1 rounded-full min-w-[14px] text-center leading-tight">
                  {savedCount}
                </span>
              )}
            </div>
            <span className="text-[11px] leading-tight">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

export default MobileBottomNav;
