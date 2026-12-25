import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Check,
  ChevronRight,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
} from 'lucide-react';
import {
  AppSettings,
  DayEntry,
  FIXED_SLEEP_ITEMS,
  SALAH_ORDER,
  SALAH_STATUS_ORDER,
  SalahId,
  SalahStatus,
  getSalahDisplayName,
} from '../types/mizan';
import {
  formatReminderTime,
  formatShortDate,
  isFriday,
} from '../utils/dates';
import { computeDaySummary } from '../utils/metrics';

interface TodayViewProps {
  selectedDate: string;
  todayKey: string;
  entry: DayEntry;
  settings: AppSettings;
  onUpdateEntry: (dateKey: string, updater: (current: DayEntry) => DayEntry) => void;
  onUpdateSettings: (updater: (current: AppSettings) => AppSettings) => void;
  onJumpToToday: () => void;
  onOpenSettings: () => void;
}

function getStatusButtonClasses(status: SalahStatus, selected: boolean): string {
  if (!selected) {
    return 'border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] text-[var(--mz-text-secondary)] hover:border-[var(--mz-border-strong)] hover:text-[var(--mz-text)]';
  }
  switch (status) {
    case 'jamaat':
      return 'border-[var(--mz-jamaat-border)] bg-[var(--mz-jamaat-soft)] text-[var(--mz-jamaat-text)] font-medium';
    case 'within_time':
      return 'border-[var(--mz-within-border)] bg-[var(--mz-within-soft)] text-[var(--mz-within-text)] font-medium';
    case 'qaza':
      return 'border-[var(--mz-qaza-border)] bg-[var(--mz-qaza-soft)] text-[var(--mz-qaza-text)] font-medium';
    case 'missed':
      return 'border-[var(--mz-missed-border)] bg-[var(--mz-missed-soft)] text-[var(--mz-missed-text)] font-medium';
  }
}

function handleInputFocus(event: React.FocusEvent<HTMLInputElement>) {
  // Smooth scroll into view so Android IME/keyboard never obscures active numeric input
  const target = event.currentTarget;
  window.setTimeout(() => {
    target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, 180);
}

export const TodayView: React.FC<TodayViewProps> = ({
  selectedDate,
  todayKey,
  entry,
  settings,
  onUpdateEntry,
  onUpdateSettings,
  onJumpToToday,
  onOpenSettings,
}) => {
  const isPastDate = selectedDate !== todayKey;
  const friday = isFriday(selectedDate);
  const summary = computeDaySummary(entry, selectedDate, settings);

  // Local text drafts prevent cursor jumps / empty-value quirks while typing minutes or counts
  const [quranDraft, setQuranDraft] = useState(
    entry.quranMinutes !== null ? String(entry.quranMinutes) : ''
  );
  const [istighfarDraft, setIstighfarDraft] = useState(
    entry.istighfarCount !== null ? String(entry.istighfarCount) : ''
  );
  const [duroodDraft, setDuroodDraft] = useState(
    entry.fridayDuroodCount !== null ? String(entry.fridayDuroodCount) : ''
  );

  // Inline custom Before-Sleep sunnah composer
  const [addingSunnah, setAddingSunnah] = useState(false);
  const [newSunnahLabel, setNewSunnahLabel] = useState('');

  // Re-sync drafts whenever selected date or external import changes
  useEffect(() => {
    setQuranDraft(entry.quranMinutes !== null ? String(entry.quranMinutes) : '');
  }, [selectedDate, entry.quranMinutes]);

  useEffect(() => {
    setIstighfarDraft(entry.istighfarCount !== null ? String(entry.istighfarCount) : '');
  }, [selectedDate, entry.istighfarCount]);

  useEffect(() => {
    setDuroodDraft(entry.fridayDuroodCount !== null ? String(entry.fridayDuroodCount) : '');
  }, [selectedDate, entry.fridayDuroodCount]);

  const setSalahStatus = (prayerId: SalahId, nextStatus: SalahStatus) => {
    onUpdateEntry(selectedDate, (current) => ({
      ...current,
      salah: {
        ...current.salah,
        // Clicking the already selected option explicitly clears it (no cycling)
        [prayerId]: current.salah[prayerId] === nextStatus ? null : nextStatus,
      },
    }));
  };

  const handleNumericChange = (
    raw: string,
    setDraft: React.Dispatch<React.SetStateAction<string>>,
    field: 'quranMinutes' | 'istighfarCount' | 'fridayDuroodCount'
  ) => {
    const cleaned = raw.replace(/[^\d]/g, '').slice(0, 6);
    setDraft(cleaned);
    const parsed = cleaned === '' ? null : Number(cleaned);
    onUpdateEntry(selectedDate, (current) => ({
      ...current,
      [field]: parsed,
    }));
  };

  const toggleTargetCompletion = (
    field: 'istighfarCount' | 'fridayDuroodCount',
    target: number,
    isDone: boolean
  ) => {
    const nextValue = isDone ? null : target;
    onUpdateEntry(selectedDate, (current) => ({
      ...current,
      [field]: nextValue,
    }));
  };

  const handleAddCustomSunnah = (event: React.FormEvent) => {
    event.preventDefault();
    const label = newSunnahLabel.trim().slice(0, 80);
    if (!label) return;
    const id = `cs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    onUpdateSettings((current) => ({
      ...current,
      customSunnahs: [...current.customSunnahs, { id, label }],
    }));
    setNewSunnahLabel('');
    setAddingSunnah(false);
  };

  const handleRemoveCustomSunnah = (id: string) => {
    onUpdateSettings((current) => ({
      ...current,
      customSunnahs: current.customSunnahs.filter((item) => item.id !== id),
    }));
  };

  const totalSleepCore = FIXED_SLEEP_ITEMS.length;

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 pb-6 pt-4 sm:px-6 sm:pt-5">
      {/* Explicit Edit-Mode Banner when viewing/editing a past date */}
      {isPastDate && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--mz-qaza-border)] bg-[var(--mz-qaza-soft)] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5 text-[13px] text-[var(--mz-qaza-text)]">
            <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span className="truncate font-medium">
              Editing past date · {formatShortDate(selectedDate)}
            </span>
          </div>
          <button
            type="button"
            onClick={onJumpToToday}
            className="flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--mz-qaza-border)] bg-[var(--mz-surface)] px-3 text-[13px] font-medium text-[var(--mz-text)] transition-colors hover:bg-[var(--mz-surface-subtle)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Jump to Today</span>
          </button>
        </div>
      )}

      {/* Calm factual daily snapshot — unboxed typography with tabular numerals, zero streaks */}
      <section aria-label="Daily summary" className="mz-surface rounded-2xl px-4 py-3.5 sm:px-5">
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
          <div>
            <div className="text-[12px] text-[var(--mz-text-muted)]">Salah</div>
            <div className="mz-tabular mt-0.5 text-[19px] font-semibold tracking-tight text-[var(--mz-text)]">
              {summary.salahOnTime} / 5
            </div>
            <div className="text-[12px] text-[var(--mz-text-muted)]">
              {summary.missedCount > 0
                ? `${summary.missedCount} missed`
                : summary.qazaCount > 0
                  ? `${summary.qazaCount} qaza`
                  : summary.salahLogged === 0
                    ? 'Not logged'
                    : 'On time'}
            </div>
          </div>

          <div>
            <div className="text-[12px] text-[var(--mz-text-muted)]">Azkar</div>
            <div className="mz-tabular mt-0.5 text-[19px] font-semibold tracking-tight text-[var(--mz-text)]">
              {summary.azkarDone} / 2
            </div>
            <div className="text-[12px] text-[var(--mz-text-muted)]">
              {summary.azkarDone === 2
                ? 'Morning & evening'
                : summary.azkarDone === 1
                  ? entry.morningAzkar
                    ? 'Morning done'
                    : 'Evening done'
                  : 'Subah & Shaam'}
            </div>
          </div>

          <div>
            <div className="text-[12px] text-[var(--mz-text-muted)]">Quran</div>
            <div className="mz-tabular mt-0.5 text-[19px] font-semibold tracking-tight text-[var(--mz-text)]">
              {summary.quranMinutes} / {settings.quranTargetMinutes}m
            </div>
            <div className="text-[12px] text-[var(--mz-text-muted)]">
              {summary.quranDone
                ? 'Target met'
                : summary.quranMinutes > 0
                  ? 'In progress'
                  : 'Not entered'}
            </div>
          </div>

          <div>
            <div className="text-[12px] text-[var(--mz-text-muted)]">Before Sleep</div>
            <div className="mz-tabular mt-0.5 text-[19px] font-semibold tracking-tight text-[var(--mz-text)]">
              {summary.fixedSleepDone} / {totalSleepCore}
            </div>
            <div className="text-[12px] text-[var(--mz-text-muted)]">
              {summary.tahajjudDone
                ? 'Tahajjud done'
                : summary.customSleepTotal > 0
                  ? `+ ${summary.customSleepDone}/${summary.customSleepTotal} custom`
                  : 'Fixed Sunnah'}
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-column responsive grid on desktop, calm vertical stack on mobile */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left column: Salah & Tahajjud */}
        <div className="space-y-5 lg:col-span-7">
          <section aria-labelledby="heading-salah" className="mz-surface rounded-2xl p-4 sm:p-5">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h1
                id="heading-salah"
                className="text-[16px] font-semibold tracking-tight text-[var(--mz-text)]"
              >
                Salah
              </h1>
              <span className="text-[12px] text-[var(--mz-text-muted)]">
                {friday ? "Friday · Dhuhr shown as Jumu'ah" : '5 obligatory prayers'}
              </span>
            </div>

            <div className="divide-y divide-[var(--mz-border)]">
              {SALAH_ORDER.map((prayerId) => {
                const displayName = getSalahDisplayName(prayerId, friday);
                const selectedStatus = entry.salah[prayerId];

                return (
                  <div key={prayerId} className="py-3.5 first:pt-1 last:pb-1">
                    <div className="mb-2 flex items-baseline justify-between gap-2">
                      <span className="text-[15px] font-medium text-[var(--mz-text)]">
                        {displayName}
                      </span>
                      <span className="text-[12px] text-[var(--mz-text-muted)]">
                        {selectedStatus
                          ? settings.salahLabels[selectedStatus]
                          : 'Unmarked'}
                      </span>
                    </div>

                    <div
                      className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
                      role="group"
                      aria-label={`${displayName} status`}
                    >
                      {SALAH_STATUS_ORDER.map((status) => {
                        const isSelected = selectedStatus === status;
                        return (
                          <button
                            key={status}
                            type="button"
                            onClick={() => setSalahStatus(prayerId, status)}
                            aria-pressed={isSelected}
                            className={`flex min-h-[42px] items-center justify-center rounded-lg border px-2 text-[12.5px] leading-tight transition-colors duration-150 ${getStatusButtonClasses(
                              status,
                              isSelected
                            )}`}
                          >
                            <span className="truncate">{settings.salahLabels[status]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Separate subtle optional Tahajjud row — never penalized when blank */}
            <div className="mt-3 border-t border-[var(--mz-border)] pt-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[14px] font-medium text-[var(--mz-text)]">Tahajjud</div>
                  <div className="text-[12px] text-[var(--mz-text-muted)]">
                    Optional · Leave blank when not prayed
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEntry(selectedDate, (current) => ({
                      ...current,
                      tahajjud: !current.tahajjud,
                    }))
                  }
                  aria-pressed={entry.tahajjud}
                  className={`flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 text-[13px] font-medium transition-colors duration-150 ${
                    entry.tahajjud
                      ? 'border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)] text-[var(--mz-accent-text)]'
                      : 'border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] text-[var(--mz-text-secondary)] hover:border-[var(--mz-border-strong)] hover:text-[var(--mz-text)]'
                  }`}
                >
                  {entry.tahajjud && <Check className="h-3.5 w-3.5" strokeWidth={1.75} />}
                  <span>{entry.tahajjud ? 'Done' : 'Mark Done'}</span>
                </button>
              </div>
            </div>
          </section>

          {/* Separate Azkar section (NOT inside Salah rows) */}
          <section aria-labelledby="heading-azkar" className="mz-surface rounded-2xl p-4 sm:p-5">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2
                id="heading-azkar"
                className="text-[16px] font-semibold tracking-tight text-[var(--mz-text)]"
              >
                Azkar
              </h2>
              <button
                type="button"
                onClick={onOpenSettings}
                className="flex items-center gap-1 text-[12px] text-[var(--mz-text-muted)] transition-colors hover:text-[var(--mz-text)]"
              >
                <Bell className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>
                  {settings.reminders.enabled
                    ? `${formatReminderTime(settings.reminders.morningTime)} · ${formatReminderTime(settings.reminders.eveningTime)}`
                    : 'Optional reminders'}
                </span>
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateEntry(selectedDate, (current) => ({
                    ...current,
                    morningAzkar: !current.morningAzkar,
                  }))
                }
                aria-pressed={entry.morningAzkar}
                className={`flex min-h-[58px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors duration-150 ${
                  entry.morningAzkar
                    ? 'border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)]'
                    : 'border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] hover:border-[var(--mz-border-strong)]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Sun
                    className={`h-[18px] w-[18px] shrink-0 ${
                      entry.morningAzkar
                        ? 'text-[var(--mz-accent-text)]'
                        : 'text-[var(--mz-text-muted)]'
                    }`}
                    strokeWidth={1.5}
                  />
                  <div className="min-w-0">
                    <div
                      className={`truncate text-[14px] font-medium ${
                        entry.morningAzkar
                          ? 'text-[var(--mz-accent-text)]'
                          : 'text-[var(--mz-text)]'
                      }`}
                    >
                      Morning Azkar
                    </div>
                    <div className="text-[12px] text-[var(--mz-text-muted)]">Subah</div>
                  </div>
                </div>
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                    entry.morningAzkar
                      ? 'border-[var(--mz-accent)] bg-[var(--mz-accent)] text-[#FFFFFF] dark:text-[#111312]'
                      : 'border-[var(--mz-border-strong)] bg-[var(--mz-surface)]'
                  }`}
                >
                  {entry.morningAzkar && <Check className="h-3.5 w-3.5" strokeWidth={2} />}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateEntry(selectedDate, (current) => ({
                    ...current,
                    eveningAzkar: !current.eveningAzkar,
                  }))
                }
                aria-pressed={entry.eveningAzkar}
                className={`flex min-h-[58px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors duration-150 ${
                  entry.eveningAzkar
                    ? 'border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)]'
                    : 'border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] hover:border-[var(--mz-border-strong)]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Moon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      entry.eveningAzkar
                        ? 'text-[var(--mz-accent-text)]'
                        : 'text-[var(--mz-text-muted)]'
                    }`}
                    strokeWidth={1.5}
                  />
                  <div className="min-w-0">
                    <div
                      className={`truncate text-[14px] font-medium ${
                        entry.eveningAzkar
                          ? 'text-[var(--mz-accent-text)]'
                          : 'text-[var(--mz-text)]'
                      }`}
                    >
                      Evening Azkar
                    </div>
                    <div className="text-[12px] text-[var(--mz-text-muted)]">Shaam</div>
                  </div>
                </div>
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                    entry.eveningAzkar
                      ? 'border-[var(--mz-accent)] bg-[var(--mz-accent)] text-[#FFFFFF] dark:text-[#111312]'
                      : 'border-[var(--mz-border-strong)] bg-[var(--mz-surface)]'
                  }`}
                >
                  {entry.eveningAzkar && <Check className="h-3.5 w-3.5" strokeWidth={2} />}
                </span>
              </button>
            </div>
          </section>
        </div>

        {/* Right column: Quran, Istighfar, Friday Specials & Before Sleep */}
        <div className="space-y-5 lg:col-span-5">
          {/* Quran, Istighfar & Friday Specials */}
          <section
            aria-labelledby="heading-recitation"
            className="mz-surface rounded-2xl p-4 sm:p-5"
          >
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2
                id="heading-recitation"
                className="text-[16px] font-semibold tracking-tight text-[var(--mz-text)]"
              >
                {friday ? 'Quran, Istighfar & Friday' : 'Quran & Istighfar'}
              </h2>
              <span className="text-[12px] text-[var(--mz-text-muted)]">Manual entry</span>
            </div>

            <div className="divide-y divide-[var(--mz-border)]">
              {/* Friday-Only Surah Al-Kahf row right alongside Daily Quran Recitation */}
              {friday && (
                <div className="flex items-center justify-between gap-3 py-3 first:pt-1">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <BookOpen
                        className="h-4 w-4 shrink-0 text-[var(--mz-accent)]"
                        strokeWidth={1.5}
                      />
                      <span className="text-[15px] font-medium text-[var(--mz-text)]">
                        Surah Al-Kahf
                      </span>
                    </div>
                    <div className="mt-0.5 text-[12px] text-[var(--mz-text-muted)]">
                      Friday reading
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateEntry(selectedDate, (current) => ({
                        ...current,
                        fridayKahf: !current.fridayKahf,
                      }))
                    }
                    aria-pressed={entry.fridayKahf}
                    className={`flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 text-[13px] font-medium transition-colors duration-150 ${
                      entry.fridayKahf
                        ? 'border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)] text-[var(--mz-accent-text)]'
                        : 'border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] text-[var(--mz-text-secondary)] hover:border-[var(--mz-border-strong)] hover:text-[var(--mz-text)]'
                    }`}
                  >
                    {entry.fridayKahf && <Check className="h-3.5 w-3.5" strokeWidth={1.75} />}
                    <span>{entry.fridayKahf ? 'Done' : 'Not Done'}</span>
                  </button>
                </div>
              )}

              {/* Daily Quran Recitation — always visible, including Fridays */}
              <div className="py-3.5 first:pt-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <label
                      htmlFor="quran-minutes-input"
                      className="text-[15px] font-medium text-[var(--mz-text)]"
                    >
                      Daily Quran Recitation
                    </label>
                    <div className="mz-tabular mt-0.5 text-[12px] text-[var(--mz-text-muted)]">
                      Target {settings.quranTargetMinutes} min ·{' '}
                      {summary.quranDone
                        ? `Done (${summary.quranMinutes} min)`
                        : summary.quranMinutes > 0
                          ? `${summary.quranMinutes} min entered`
                          : 'Enter minutes to complete'}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <input
                      id="quran-minutes-input"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={1440}
                      placeholder="0"
                      value={quranDraft}
                      onFocus={handleInputFocus}
                      onChange={(e) =>
                        handleNumericChange(e.target.value, setQuranDraft, 'quranMinutes')
                      }
                      aria-label="Quran recitation minutes"
                      className={`mz-tabular h-[42px] w-[78px] rounded-lg border px-3 text-center text-[15px] font-medium transition-colors ${
                        summary.quranDone
                          ? 'border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)] text-[var(--mz-accent-text)]'
                          : 'border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] text-[var(--mz-text)] placeholder:text-[var(--mz-text-muted)]'
                      }`}
                    />
                    <span className="text-[13px] text-[var(--mz-text-muted)]">min</span>
                  </div>
                </div>
              </div>

              {/* Istighfar — manual entry or explicit mark-done, zero tap counter */}
              <div className="py-3.5 last:pb-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <label
                      htmlFor="istighfar-input"
                      className="text-[15px] font-medium text-[var(--mz-text)]"
                    >
                      Istighfar
                    </label>
                    <div className="mz-tabular mt-0.5 text-[12px] text-[var(--mz-text-muted)]">
                      Target {settings.istighfarTarget} ·{' '}
                      {summary.istighfarDone
                        ? `Done (${summary.istighfarCount})`
                        : summary.istighfarCount > 0
                          ? `${summary.istighfarCount} entered`
                          : 'Manual entry'}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <input
                      id="istighfar-input"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={100000}
                      placeholder="0"
                      value={istighfarDraft}
                      onFocus={handleInputFocus}
                      onChange={(e) =>
                        handleNumericChange(
                          e.target.value,
                          setIstighfarDraft,
                          'istighfarCount'
                        )
                      }
                      aria-label="Istighfar count"
                      className={`mz-tabular h-[42px] w-[78px] rounded-lg border px-2.5 text-center text-[15px] font-medium transition-colors ${
                        summary.istighfarDone
                          ? 'border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)] text-[var(--mz-accent-text)]'
                          : 'border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] text-[var(--mz-text)] placeholder:text-[var(--mz-text-muted)]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        toggleTargetCompletion(
                          'istighfarCount',
                          settings.istighfarTarget,
                          summary.istighfarDone
                        )
                      }
                      aria-pressed={summary.istighfarDone}
                      aria-label={summary.istighfarDone ? 'Clear Istighfar' : 'Mark Istighfar done'}
                      className={`flex h-[42px] min-w-[44px] items-center justify-center rounded-lg border px-3 text-[13px] font-medium transition-colors ${
                        summary.istighfarDone
                          ? 'border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)] text-[var(--mz-accent-text)]'
                          : 'border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] text-[var(--mz-text-secondary)] hover:border-[var(--mz-border-strong)] hover:text-[var(--mz-text)]'
                      }`}
                    >
                      <Check className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Friday-Only Durood — hidden Sat–Thu, manual entry/done only */}
              {friday && (
                <div className="py-3.5 last:pb-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <label
                        htmlFor="durood-input"
                        className="text-[15px] font-medium text-[var(--mz-text)]"
                      >
                        Durood
                      </label>
                      <div className="mz-tabular mt-0.5 text-[12px] text-[var(--mz-text-muted)]">
                        Friday target {settings.fridayDuroodTarget} ·{' '}
                        {summary.fridayDuroodDone
                          ? `Done (${summary.fridayDuroodCount})`
                          : summary.fridayDuroodCount > 0
                            ? `${summary.fridayDuroodCount} entered`
                            : 'Manual entry'}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <input
                        id="durood-input"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={100000}
                        placeholder="0"
                        value={duroodDraft}
                        onFocus={handleInputFocus}
                        onChange={(e) =>
                          handleNumericChange(
                            e.target.value,
                            setDuroodDraft,
                            'fridayDuroodCount'
                          )
                        }
                        aria-label="Friday Durood count"
                        className={`mz-tabular h-[42px] w-[78px] rounded-lg border px-2.5 text-center text-[15px] font-medium transition-colors ${
                          summary.fridayDuroodDone
                            ? 'border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)] text-[var(--mz-accent-text)]'
                            : 'border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] text-[var(--mz-text)] placeholder:text-[var(--mz-text-muted)]'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          toggleTargetCompletion(
                            'fridayDuroodCount',
                            settings.fridayDuroodTarget,
                            summary.fridayDuroodDone
                          )
                        }
                        aria-pressed={summary.fridayDuroodDone}
                        aria-label={summary.fridayDuroodDone ? 'Clear Durood' : 'Mark Durood done'}
                        className={`flex h-[42px] min-w-[44px] items-center justify-center rounded-lg border px-3 text-[13px] font-medium transition-colors ${
                          summary.fridayDuroodDone
                            ? 'border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)] text-[var(--mz-accent-text)]'
                            : 'border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] text-[var(--mz-text-secondary)] hover:border-[var(--mz-border-strong)] hover:text-[var(--mz-text)]'
                        }`}
                      >
                        <Check className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Before Sleep: Fixed Sunnah core + custom user additions */}
          <section aria-labelledby="heading-sleep" className="mz-surface rounded-2xl p-4 sm:p-5">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2
                id="heading-sleep"
                className="text-[16px] font-semibold tracking-tight text-[var(--mz-text)]"
              >
                Before Sleep
              </h2>
              <span className="mz-tabular text-[12px] text-[var(--mz-text-muted)]">
                {summary.fixedSleepDone} / {totalSleepCore} core
              </span>
            </div>

            <div className="divide-y divide-[var(--mz-border)]">
              {FIXED_SLEEP_ITEMS.map((item) => {
                const checked = Boolean(entry.fixedSleep[item.key]);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      onUpdateEntry(selectedDate, (current) => ({
                        ...current,
                        fixedSleep: {
                          ...current.fixedSleep,
                          [item.key]: !current.fixedSleep[item.key],
                        },
                      }))
                    }
                    aria-pressed={checked}
                    className="flex min-h-[52px] w-full items-center justify-between gap-3 py-2.5 text-left transition-colors first:pt-1"
                  >
                    <div className="min-w-0">
                      <div
                        className={`text-[14.5px] font-medium ${
                          checked ? 'text-[var(--mz-accent-text)]' : 'text-[var(--mz-text)]'
                        }`}
                      >
                        {item.title}
                      </div>
                      {item.detail && (
                        <div className="mt-0.5 text-[12px] text-[var(--mz-text-muted)]">
                          {item.detail}
                        </div>
                      )}
                    </div>

                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        checked
                          ? 'border-[var(--mz-accent)] bg-[var(--mz-accent)] text-[#FFFFFF] dark:text-[#111312]'
                          : 'border-[var(--mz-border-strong)] bg-[var(--mz-surface-subtle)]'
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5" strokeWidth={2} />}
                    </span>
                  </button>
                );
              })}

              {/* User-added personal Sunnah extras */}
              {settings.customSunnahs.map((custom) => {
                const checked = Boolean(entry.customSleep[custom.id]);
                return (
                  <div
                    key={custom.id}
                    className="flex min-h-[52px] items-center justify-between gap-2 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateEntry(selectedDate, (current) => ({
                          ...current,
                          customSleep: {
                            ...current.customSleep,
                            [custom.id]: !current.customSleep[custom.id],
                          },
                        }))
                      }
                      aria-pressed={checked}
                      className="flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-3 text-left"
                    >
                      <div className="min-w-0">
                        <div
                          className={`truncate text-[14.5px] font-medium ${
                            checked ? 'text-[var(--mz-accent-text)]' : 'text-[var(--mz-text)]'
                          }`}
                        >
                          {custom.label}
                        </div>
                        <div className="text-[11.5px] text-[var(--mz-text-muted)]">Custom</div>
                      </div>

                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          checked
                            ? 'border-[var(--mz-accent)] bg-[var(--mz-accent)] text-[#FFFFFF] dark:text-[#111312]'
                            : 'border-[var(--mz-border-strong)] bg-[var(--mz-surface-subtle)]'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" strokeWidth={2} />}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemoveCustomSunnah(custom.id)}
                      aria-label={`Remove ${custom.label}`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[var(--mz-text-muted)] transition-colors hover:bg-[var(--mz-missed-soft)] hover:text-[var(--mz-missed-text)]"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 border-t border-[var(--mz-border)] pt-3">
              {addingSunnah ? (
                <form onSubmit={handleAddCustomSunnah} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newSunnahLabel}
                    onChange={(e) => setNewSunnahLabel(e.target.value)}
                    onFocus={handleInputFocus}
                    placeholder="Personal sunnah or dua"
                    maxLength={80}
                    autoFocus
                    className="h-[42px] min-w-0 flex-1 rounded-lg border border-[var(--mz-border-strong)] bg-[var(--mz-surface-subtle)] px-3 text-[14px] text-[var(--mz-text)] placeholder:text-[var(--mz-text-muted)]"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] shrink-0 rounded-lg border border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)] px-3.5 text-[13px] font-medium text-[var(--mz-accent-text)] transition-colors hover:opacity-90"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingSunnah(false);
                      setNewSunnahLabel('');
                    }}
                    className="min-h-[42px] shrink-0 rounded-lg border border-[var(--mz-border)] px-3 text-[13px] text-[var(--mz-text-muted)] transition-colors hover:text-[var(--mz-text)]"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingSunnah(true)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--mz-border-strong)] bg-transparent text-[13.5px] font-medium text-[var(--mz-text-secondary)] transition-colors hover:bg-[var(--mz-surface-subtle)] hover:text-[var(--mz-text)]"
                >
                  <Plus className="h-4 w-4" strokeWidth={1.5} />
                  <span>Add custom sunnah</span>
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
