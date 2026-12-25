import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Edit3 } from 'lucide-react';
import {
  AppSettings,
  DayEntry,
  FIXED_SLEEP_ITEMS,
  SALAH_ORDER,
  SalahStatus,
  getSalahDisplayName,
} from '../types/mizan';
import {
  buildMonthGrid,
  formatHeaderDate,
  formatMonthYear,
  isFriday,
  isFutureDate,
  parseDateKey,
} from '../utils/dates';
import { computeDaySummary, computeMonthlySummary } from '../utils/metrics';

interface HistoryViewProps {
  entries: Record<string, DayEntry>;
  settings: AppSettings;
  todayKey: string;
  selectedDate: string;
  onSelectDateToEdit: (dateKey: string) => void;
}

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

function getSalahDotColor(status: SalahStatus | null): string {
  switch (status) {
    case 'jamaat':
      return 'bg-[var(--mz-jamaat)]';
    case 'within_time':
      return 'bg-[var(--mz-within)]';
    case 'qaza':
      return 'bg-[var(--mz-qaza)]';
    case 'missed':
      return 'bg-[var(--mz-missed)]';
    default:
      return 'bg-[var(--mz-border-strong)] opacity-45';
  }
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  entries,
  settings,
  todayKey,
  selectedDate,
  onSelectDateToEdit,
}) => {
  const initialDate = parseDateKey(selectedDate);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [inspectedDate, setInspectedDate] = useState(selectedDate);

  const todayDateObj = parseDateKey(todayKey);
  const isCurrentMonth =
    viewYear === todayDateObj.getFullYear() && viewMonth === todayDateObj.getMonth();

  const cells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const monthly = useMemo(
    () => computeMonthlySummary(entries, viewYear, viewMonth, settings),
    [entries, viewYear, viewMonth, settings]
  );

  const inspectedEntry = entries[inspectedDate];
  const inspectedSummary = computeDaySummary(inspectedEntry, inspectedDate, settings);
  const inspectedFriday = isFriday(inspectedDate);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (isCurrentMonth) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToCurrentMonth = () => {
    setViewYear(todayDateObj.getFullYear());
    setViewMonth(todayDateObj.getMonth());
    setInspectedDate(todayKey);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 pb-6 pt-4 sm:px-6 sm:pt-5">
      {/* Factual monthly summary strip — NO streaks, NO fire icons, NO gamification */}
      <section aria-label="Monthly overview" className="mz-surface rounded-2xl px-4 py-3.5 sm:px-5">
        <div className="grid grid-cols-3 gap-x-4 gap-y-3 sm:grid-cols-6">
          <div>
            <div className="text-[12px] text-[var(--mz-text-muted)]">Days Logged</div>
            <div className="mz-tabular mt-0.5 text-[18px] font-semibold text-[var(--mz-text)]">
              {monthly.daysLogged}
            </div>
          </div>
          <div>
            <div className="text-[12px] text-[var(--mz-text-muted)]">
              {settings.salahLabels.jamaat}
            </div>
            <div className="mz-tabular mt-0.5 text-[18px] font-semibold text-[var(--mz-jamaat-text)]">
              {monthly.jamaat}
            </div>
          </div>
          <div>
            <div className="text-[12px] text-[var(--mz-text-muted)]">
              {settings.salahLabels.within_time}
            </div>
            <div className="mz-tabular mt-0.5 text-[18px] font-semibold text-[var(--mz-within-text)]">
              {monthly.withinTime}
            </div>
          </div>
          <div>
            <div className="text-[12px] text-[var(--mz-text-muted)]">
              {settings.salahLabels.qaza}
            </div>
            <div className="mz-tabular mt-0.5 text-[18px] font-semibold text-[var(--mz-qaza-text)]">
              {monthly.qaza}
            </div>
          </div>
          <div>
            <div className="text-[12px] text-[var(--mz-text-muted)]">
              {settings.salahLabels.missed}
            </div>
            <div className="mz-tabular mt-0.5 text-[18px] font-semibold text-[var(--mz-missed-text)]">
              {monthly.missed}
            </div>
          </div>
          <div>
            <div className="text-[12px] text-[var(--mz-text-muted)]">Tahajjud</div>
            <div className="mz-tabular mt-0.5 text-[18px] font-semibold text-[var(--mz-text)]">
              {monthly.tahajjudDays}
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Calendar / dot-matrix panel */}
        <section
          aria-label="Monthly dot-matrix calendar"
          className="mz-surface rounded-2xl p-4 sm:p-5 lg:col-span-7"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <h1 className="text-[17px] font-semibold tracking-tight text-[var(--mz-text)]">
              {formatMonthYear(viewYear, viewMonth)}
            </h1>

            <div className="flex items-center gap-1.5">
              {!isCurrentMonth && (
                <button
                  type="button"
                  onClick={goToCurrentMonth}
                  className="min-h-[38px] rounded-lg border border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] px-3 text-[12.5px] font-medium text-[var(--mz-text-secondary)] transition-colors hover:text-[var(--mz-text)]"
                >
                  Today
                </button>
              )}
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Previous month"
                className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] text-[var(--mz-text-secondary)] transition-colors hover:text-[var(--mz-text)]"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                disabled={isCurrentMonth}
                aria-label="Next month"
                className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] text-[var(--mz-text-secondary)] transition-colors hover:text-[var(--mz-text)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="mb-2 grid grid-cols-7 text-center">
            {WEEKDAY_LABELS.map((day) => (
              <div
                key={day}
                className="py-1 text-[11.5px] font-medium text-[var(--mz-text-muted)]"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((cell) => {
              const future = isFutureDate(cell.dateKey, todayKey);
              const isToday = cell.dateKey === todayKey;
              const isSelected = cell.dateKey === inspectedDate;
              const entry = entries[cell.dateKey];
              const summary = computeDaySummary(entry, cell.dateKey, settings);

              let cellSurface =
                'border-transparent bg-[var(--mz-surface-subtle)]/55 text-[var(--mz-text-secondary)]';
              if (summary.calendarState === 'complete') {
                cellSurface =
                  'border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)] text-[var(--mz-accent-text)]';
              } else if (summary.calendarState === 'missed') {
                cellSurface =
                  'border-[var(--mz-missed-border)] bg-[var(--mz-missed-soft)] text-[var(--mz-missed-text)]';
              } else if (summary.calendarState === 'partial') {
                cellSurface =
                  'border-[var(--mz-border-strong)] bg-[var(--mz-surface-subtle)] text-[var(--mz-text)]';
              }

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  disabled={future}
                  onClick={() => {
                    if (!cell.inCurrentMonth) {
                      const d = parseDateKey(cell.dateKey);
                      setViewYear(d.getFullYear());
                      setViewMonth(d.getMonth());
                    }
                    setInspectedDate(cell.dateKey);
                  }}
                  aria-label={`${formatHeaderDate(cell.dateKey)} — ${
                    summary.calendarState === 'complete'
                      ? 'Complete'
                      : summary.calendarState === 'missed'
                        ? `${summary.missedCount} missed`
                        : summary.calendarState === 'partial'
                          ? 'Partial entry'
                          : 'No entry'
                  }`}
                  aria-pressed={isSelected}
                  className={`relative flex min-h-[50px] flex-col items-center justify-between rounded-xl border px-1 py-1.5 transition-colors duration-150 sm:min-h-[56px] ${cellSurface} ${
                    !cell.inCurrentMonth ? 'opacity-40' : ''
                  } ${future ? 'cursor-not-allowed opacity-25' : 'hover:border-[var(--mz-border-strong)]'} ${
                    isSelected
                      ? 'ring-2 ring-[var(--mz-accent)] ring-offset-1 ring-offset-[var(--mz-surface)]'
                      : ''
                  }`}
                >
                  <span
                    className={`mz-tabular text-[13px] leading-none ${
                      isToday ? 'font-semibold underline decoration-[var(--mz-accent)] underline-offset-4' : 'font-medium'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>

                  {/* 5-dot Salah matrix at a glance */}
                  <div className="mt-1.5 flex items-center gap-[3px]" aria-hidden="true">
                    {SALAH_ORDER.map((id) => (
                      <span
                        key={id}
                        className={`h-[4px] w-[4px] rounded-full ${getSalahDotColor(
                          entry?.salah[id] ?? null
                        )}`}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quiet non-pill legend */}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--mz-border)] pt-3 text-[12px] text-[var(--mz-text-muted)]">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)]" />
              Complete
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-[var(--mz-border-strong)] bg-[var(--mz-surface-subtle)]" />
              Partial
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-[var(--mz-missed-border)] bg-[var(--mz-missed-soft)]" />
              Missed Salah
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[var(--mz-surface-subtle)] opacity-60" />
              No Entry
            </span>
          </div>
        </section>

        {/* Selected day detail panel */}
        <section
          aria-label="Selected day details"
          className="mz-surface rounded-2xl p-4 sm:p-5 lg:col-span-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-[12px] text-[var(--mz-text-muted)]">
                {inspectedDate === todayKey ? 'Today' : 'Selected date'}
              </div>
              <h2 className="mt-0.5 text-[16px] font-semibold tracking-tight text-[var(--mz-text)]">
                {formatHeaderDate(inspectedDate)}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onSelectDateToEdit(inspectedDate)}
              className="flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)] px-3.5 text-[13px] font-medium text-[var(--mz-accent-text)] transition-colors hover:opacity-90"
            >
              <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{inspectedDate === todayKey ? 'Open Today' : 'Edit Date'}</span>
            </button>
          </div>

          <div className="mt-4 space-y-3.5 border-t border-[var(--mz-border)] pt-4">
            {/* Salah breakdown */}
            <div>
              <div className="mb-2 text-[12px] font-medium text-[var(--mz-text-muted)]">
                Salah
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {SALAH_ORDER.map((id) => {
                  const status = inspectedEntry?.salah[id] ?? null;
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between text-[13.5px]"
                    >
                      <span className="text-[var(--mz-text)]">
                        {getSalahDisplayName(id, inspectedFriday)}
                      </span>
                      <span
                        className={`flex items-center gap-1.5 text-[13px] ${
                          status === 'jamaat'
                            ? 'text-[var(--mz-jamaat-text)]'
                            : status === 'within_time'
                              ? 'text-[var(--mz-within-text)]'
                              : status === 'qaza'
                                ? 'text-[var(--mz-qaza-text)]'
                                : status === 'missed'
                                  ? 'text-[var(--mz-missed-text)]'
                                  : 'text-[var(--mz-text-muted)]'
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${getSalahDotColor(status)}`}
                          aria-hidden="true"
                        />
                        {status ? settings.salahLabels[status] : 'Unmarked'}
                      </span>
                    </div>
                  );
                })}
                {inspectedSummary.tahajjudDone && (
                  <div className="flex items-center justify-between pt-1 text-[13.5px]">
                    <span className="text-[var(--mz-text-secondary)]">Tahajjud</span>
                    <span className="text-[13px] text-[var(--mz-accent-text)]">Done</span>
                  </div>
                )}
              </div>
            </div>

            {/* Other daily records */}
            <div className="space-y-1.5 border-t border-[var(--mz-border)] pt-3 text-[13.5px]">
              <div className="flex items-center justify-between">
                <span className="text-[var(--mz-text-secondary)]">Azkar</span>
                <span className="mz-tabular text-[var(--mz-text)]">
                  {inspectedSummary.azkarDone} / 2
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--mz-text-secondary)]">Quran Recitation</span>
                <span className="mz-tabular text-[var(--mz-text)]">
                  {inspectedSummary.quranMinutes} / {settings.quranTargetMinutes} min
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--mz-text-secondary)]">Istighfar</span>
                <span className="mz-tabular text-[var(--mz-text)]">
                  {inspectedSummary.istighfarCount} / {settings.istighfarTarget}
                </span>
              </div>
              {inspectedFriday && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--mz-text-secondary)]">Surah Al-Kahf</span>
                    <span className="text-[var(--mz-text)]">
                      {inspectedSummary.fridayKahfDone ? 'Done' : 'Not Done'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--mz-text-secondary)]">Durood</span>
                    <span className="mz-tabular text-[var(--mz-text)]">
                      {inspectedSummary.fridayDuroodCount} / {settings.fridayDuroodTarget}
                    </span>
                  </div>
                </>
              )}
              <div className="flex items-center justify-between">
                <span className="text-[var(--mz-text-secondary)]">Before Sleep</span>
                <span className="mz-tabular text-[var(--mz-text)]">
                  {inspectedSummary.fixedSleepDone} / {FIXED_SLEEP_ITEMS.length}
                  {inspectedSummary.customSleepTotal > 0
                    ? ` (+${inspectedSummary.customSleepDone}/${inspectedSummary.customSleepTotal})`
                    : ''}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
