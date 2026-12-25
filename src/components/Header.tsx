import React from 'react';
import { Check, CloudOff, RefreshCw } from 'lucide-react';
import { NavTab, SaveStatus } from '../types/mizan';
import { formatHeaderDate } from '../utils/dates';
import { MizanMark } from './MizanMark';

interface HeaderProps {
  activeTab: NavTab;
  selectedDate: string;
  saveStatus: SaveStatus;
}

const SAVE_STATUS_LABEL: Record<SaveStatus, string> = {
  saved: 'Local Saved',
  synced: 'Synced',
  offline: 'Offline',
};

export const Header: React.FC<HeaderProps> = ({ activeTab, selectedDate, saveStatus }) => {
  const subtitle =
    activeTab === 'today'
      ? formatHeaderDate(selectedDate)
      : activeTab === 'history'
        ? 'History & Calendar'
        : 'Settings';

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--mz-border)] mz-chrome mz-safe-top">
      <div className="mx-auto flex h-[54px] max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <MizanMark size={26} variant="auto" />
          <div className="min-w-0 flex items-baseline gap-2.5">
            <span className="shrink-0 whitespace-nowrap text-[17px] font-semibold tracking-tight text-[var(--mz-text)]">
              Mizan
            </span>
            <span
              className="truncate text-[13px] text-[var(--mz-text-muted)]"
              title={subtitle}
            >
              {subtitle}
            </span>
          </div>
        </div>

        <div
          className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[12px] text-[var(--mz-text-muted)]"
          aria-live="polite"
        >
          {saveStatus === 'offline' ? (
            <CloudOff
              className="h-3.5 w-3.5 text-[var(--mz-qaza)]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          ) : saveStatus === 'synced' ? (
            <RefreshCw
              className="h-3.5 w-3.5 text-[var(--mz-accent)]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          ) : (
            <Check
              className="h-3.5 w-3.5 text-[var(--mz-accent)]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          )}
          <span
            className={
              saveStatus === 'offline'
                ? 'text-[var(--mz-qaza-text)]'
                : 'text-[var(--mz-text-secondary)]'
            }
          >
            {SAVE_STATUS_LABEL[saveStatus]}
          </span>
        </div>
      </div>
    </header>
  );
};
