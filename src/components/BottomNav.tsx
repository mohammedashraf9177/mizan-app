import React from 'react';
import { CalendarDays, CheckSquare, SlidersHorizontal } from 'lucide-react';
import { NavTab } from '../types/mizan';

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  hiddenForKeyboard?: boolean;
}

const NAV_ITEMS: ReadonlyArray<{
  id: NavTab;
  label: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: 'today', label: 'Today', Icon: CheckSquare },
  { id: 'history', label: 'History', Icon: CalendarDays },
  { id: 'settings', label: 'Settings', Icon: SlidersHorizontal },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  hiddenForKeyboard = false,
}) => {
  if (hiddenForKeyboard) {
    return null;
  }

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--mz-border)] mz-chrome mz-safe-bottom"
    >
      <div className="mx-auto grid h-[58px] max-w-5xl grid-cols-3 items-stretch px-2 sm:px-6">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[44px] flex-col items-center justify-center gap-1 whitespace-nowrap px-3 text-[11px] font-medium transition-colors duration-150 ${
                isActive
                  ? 'text-[var(--mz-accent-text)]'
                  : 'text-[var(--mz-text-muted)] hover:text-[var(--mz-text)]'
              }`}
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-150 ${
                  isActive ? 'bg-[var(--mz-accent-soft)]' : 'bg-transparent'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} />
              </span>
              <span className="leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
