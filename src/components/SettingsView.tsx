import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Download,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  APP_IDENTITY,
  AppSettings,
  DEFAULT_SALAH_LABELS,
  SALAH_STATUS_ORDER,
  SalahStatus,
  ThemeMode,
} from '../types/mizan';
import {
  NotificationSupportState,
  getNotificationPermissionState,
  requestOptionalNotificationPermission,
} from '../services/reminders';
import { AdaptiveIconPreview } from './MizanMark';
import { ConfirmSheet } from './ConfirmSheet';

interface SettingsViewProps {
  settings: AppSettings;
  entryCount: number;
  syncAdapterConfigured: boolean;
  syncAdapterName: string;
  syncMessage: string | null;
  onClearSyncMessage: () => void;
  onUpdateSettings: (updater: (current: AppSettings) => AppSettings) => void;
  onExportJson: () => Promise<{ filename: string; content: string }>;
  onImportJson: (jsonText: string, mode: 'merge' | 'replace') => Promise<{ entryCount: number }>;
  onClearAllData: () => Promise<void>;
  onTriggerSync: () => Promise<void>;
}

const SALAH_STATUS_DESCRIPTIONS: Record<SalahStatus, string> = {
  jamaat: 'Congregation (implies on-time)',
  within_time: 'Individual, within time',
  qaza: 'Made up after time',
  missed: 'Not prayed',
};

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  entryCount,
  syncAdapterConfigured,
  syncAdapterName,
  syncMessage,
  onClearSyncMessage,
  onUpdateSettings,
  onExportJson,
  onImportJson,
  onClearAllData,
  onTriggerSync,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pendingImportText, setPendingImportText] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [newSunnahText, setNewSunnahText] = useState('');
  const [iconMask, setIconMask] = useState<'circle' | 'squircle' | 'rounded'>('squircle');
  const [notifState, setNotifState] = useState<NotificationSupportState>(
    getNotificationPermissionState()
  );

  const [quranTargetDraft, setQuranTargetDraft] = useState(
    String(settings.quranTargetMinutes)
  );
  const [istighfarTargetDraft, setIstighfarTargetDraft] = useState(
    String(settings.istighfarTarget)
  );
  const [duroodTargetDraft, setDuroodTargetDraft] = useState(
    String(settings.fridayDuroodTarget)
  );

  useEffect(() => {
    setQuranTargetDraft(String(settings.quranTargetMinutes));
  }, [settings.quranTargetMinutes]);

  useEffect(() => {
    setIstighfarTargetDraft(String(settings.istighfarTarget));
  }, [settings.istighfarTarget]);

  useEffect(() => {
    setDuroodTargetDraft(String(settings.fridayDuroodTarget));
  }, [settings.fridayDuroodTarget]);

  useEffect(() => {
    if (!syncMessage) return;
    setFeedback({ kind: 'ok', text: syncMessage });
    onClearSyncMessage();
  }, [syncMessage, onClearSyncMessage]);

  const setTheme = (theme: ThemeMode) => {
    onUpdateSettings((current) => ({ ...current, theme }));
  };

  const scrollInputIntoView = (event: React.FocusEvent<HTMLInputElement>) => {
    const target = event.currentTarget;
    window.setTimeout(() => {
      target.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 180);
  };

  const updateTarget = (
    field: 'quranTargetMinutes' | 'istighfarTarget' | 'fridayDuroodTarget',
    raw: string,
    setDraft: React.Dispatch<React.SetStateAction<string>>
  ) => {
    const cleaned = raw.replace(/[^\d]/g, '').slice(0, 6);
    setDraft(cleaned);
    if (!cleaned) return;
    const value = Number(cleaned);
    if (value >= 1) {
      onUpdateSettings((current) => ({ ...current, [field]: value }));
    }
  };

  const commitTargetOnBlur = (
    field: 'quranTargetMinutes' | 'istighfarTarget' | 'fridayDuroodTarget',
    draft: string,
    setDraft: React.Dispatch<React.SetStateAction<string>>
  ) => {
    const value = Number(draft);
    if (!draft || !Number.isFinite(value) || value < 1) {
      setDraft(String(settings[field]));
    } else {
      setDraft(String(Math.round(value)));
    }
  };

  const updateSalahLabel = (status: SalahStatus, raw: string) => {
    onUpdateSettings((current) => ({
      ...current,
      salahLabels: {
        ...current.salahLabels,
        [status]: raw.slice(0, 20),
      },
    }));
  };

  const ensureNonEmptyLabel = (status: SalahStatus) => {
    if (!settings.salahLabels[status].trim()) {
      onUpdateSettings((current) => ({
        ...current,
        salahLabels: {
          ...current.salahLabels,
          [status]: DEFAULT_SALAH_LABELS[status],
        },
      }));
    }
  };

  const handleToggleReminders = async () => {
    const nextEnabled = !settings.reminders.enabled;
    if (nextEnabled) {
      const state = await requestOptionalNotificationPermission();
      setNotifState(state);
      onUpdateSettings((current) => ({
        ...current,
        reminders: { ...current.reminders, enabled: true },
      }));
      if (state === 'denied') {
        setFeedback({
          kind: 'ok',
          text: 'Reminder times saved. Notifications are blocked in device settings.',
        });
      } else if (state === 'unsupported') {
        setFeedback({
          kind: 'ok',
          text: 'Reminder times saved. System notifications are unavailable in this browser.',
        });
      }
    } else {
      onUpdateSettings((current) => ({
        ...current,
        reminders: { ...current.reminders, enabled: false },
      }));
    }
  };

  const handleAddCustomSunnah = (event: React.FormEvent) => {
    event.preventDefault();
    const label = newSunnahText.trim().slice(0, 80);
    if (!label) return;
    const id = `cs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    onUpdateSettings((current) => ({
      ...current,
      customSunnahs: [...current.customSunnahs, { id, label }],
    }));
    setNewSunnahText('');
  };

  const handleExport = async () => {
    try {
      const { filename, content } = await onExportJson();
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      setFeedback({ kind: 'ok', text: `Exported backup (${filename}).` });
    } catch {
      setFeedback({ kind: 'err', text: 'Could not export backup file.' });
    }
  };

  const handleFileChosen = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      setPendingImportText(text);
    } catch {
      setFeedback({ kind: 'err', text: 'Could not read the selected file.' });
    }
  };

  const runImport = async (mode: 'merge' | 'replace') => {
    if (!pendingImportText) return;
    const text = pendingImportText;
    setPendingImportText(null);
    try {
      const result = await onImportJson(text, mode);
      setFeedback({
        kind: 'ok',
        text: `Imported ${result.entryCount} daily record${result.entryCount === 1 ? '' : 's'} (${mode === 'merge' ? 'latest timestamp kept' : 'replaced local data'}).`,
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Invalid backup file.',
      });
    }
  };

  const handleConfirmClear = async () => {
    setConfirmClearOpen(false);
    await onClearAllData();
    setFeedback({ kind: 'ok', text: 'All local entries and targets have been cleared.' });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 pb-6 pt-4 sm:px-6 sm:pt-5">
      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-[13.5px] ${
            feedback.kind === 'err'
              ? 'border-[var(--mz-missed-border)] bg-[var(--mz-missed-soft)] text-[var(--mz-missed-text)]'
              : 'border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)] text-[var(--mz-accent-text)]'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="shrink-0 text-[12px] font-medium underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start">
        <div className="space-y-5">
          {/* Global Light / Dark Theme */}
          <section aria-labelledby="settings-theme" className="mz-surface rounded-2xl p-4 sm:p-5">
            <h1
              id="settings-theme"
              className="text-[16px] font-semibold tracking-tight text-[var(--mz-text)]"
            >
              Appearance
            </h1>
            <p className="mt-1 text-[13px] text-[var(--mz-text-muted)]">
              Applies uniformly across every screen, sheet, input, and calendar cell.
            </p>

            <div className="mt-3.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={settings.theme === 'dark'}
                className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 text-[14px] font-medium transition-colors ${
                  settings.theme === 'dark'
                    ? 'border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)] text-[var(--mz-accent-text)]'
                    : 'border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] text-[var(--mz-text-secondary)] hover:text-[var(--mz-text)]'
                }`}
              >
                <Moon className="h-4 w-4" strokeWidth={1.5} />
                <span>Dark</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={settings.theme === 'light'}
                className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 text-[14px] font-medium transition-colors ${
                  settings.theme === 'light'
                    ? 'border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)] text-[var(--mz-accent-text)]'
                    : 'border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] text-[var(--mz-text-secondary)] hover:text-[var(--mz-text)]'
                }`}
              >
                <Sun className="h-4 w-4" strokeWidth={1.5} />
                <span>Light</span>
              </button>
            </div>
          </section>

          {/* Daily Targets */}
          <section aria-labelledby="settings-targets" className="mz-surface rounded-2xl p-4 sm:p-5">
            <h2
              id="settings-targets"
              className="text-[16px] font-semibold tracking-tight text-[var(--mz-text)]"
            >
              Daily Targets
            </h2>
            <p className="mt-1 text-[13px] text-[var(--mz-text-muted)]">
              Manual entry only. Before Sleep core items remain fixed.
            </p>

            <div className="mt-3 divide-y divide-[var(--mz-border)]">
              <div className="flex items-center justify-between gap-3 py-3 first:pt-1">
                <label
                  htmlFor="target-quran"
                  className="text-[14px] font-medium text-[var(--mz-text)]"
                >
                  Quran Recitation (minutes)
                </label>
                <input
                  id="target-quran"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={1440}
                  value={quranTargetDraft}
                  onFocus={scrollInputIntoView}
                  onChange={(e) =>
                    updateTarget('quranTargetMinutes', e.target.value, setQuranTargetDraft)
                  }
                  onBlur={() =>
                    commitTargetOnBlur('quranTargetMinutes', quranTargetDraft, setQuranTargetDraft)
                  }
                  className="mz-tabular h-[42px] w-[88px] rounded-lg border border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] px-3 text-center text-[14px] font-medium text-[var(--mz-text)]"
                />
              </div>

              <div className="flex items-center justify-between gap-3 py-3">
                <label
                  htmlFor="target-istighfar"
                  className="text-[14px] font-medium text-[var(--mz-text)]"
                >
                  Istighfar
                </label>
                <input
                  id="target-istighfar"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={100000}
                  value={istighfarTargetDraft}
                  onFocus={scrollInputIntoView}
                  onChange={(e) =>
                    updateTarget('istighfarTarget', e.target.value, setIstighfarTargetDraft)
                  }
                  onBlur={() =>
                    commitTargetOnBlur('istighfarTarget', istighfarTargetDraft, setIstighfarTargetDraft)
                  }
                  className="mz-tabular h-[42px] w-[88px] rounded-lg border border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] px-3 text-center text-[14px] font-medium text-[var(--mz-text)]"
                />
              </div>

              <div className="flex items-center justify-between gap-3 py-3 last:pb-1">
                <label
                  htmlFor="target-durood"
                  className="text-[14px] font-medium text-[var(--mz-text)]"
                >
                  Friday Durood
                </label>
                <input
                  id="target-durood"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={100000}
                  value={duroodTargetDraft}
                  onFocus={scrollInputIntoView}
                  onChange={(e) =>
                    updateTarget('fridayDuroodTarget', e.target.value, setDuroodTargetDraft)
                  }
                  onBlur={() =>
                    commitTargetOnBlur('fridayDuroodTarget', duroodTargetDraft, setDuroodTargetDraft)
                  }
                  className="mz-tabular h-[42px] w-[88px] rounded-lg border border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] px-3 text-center text-[14px] font-medium text-[var(--mz-text)]"
                />
              </div>
            </div>
          </section>

          {/* Optional Salah Status Label Renaming */}
          <section aria-labelledby="settings-labels" className="mz-surface rounded-2xl p-4 sm:p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2
                id="settings-labels"
                className="text-[16px] font-semibold tracking-tight text-[var(--mz-text)]"
              >
                Salah Labels
              </h2>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings((current) => ({
                    ...current,
                    salahLabels: { ...DEFAULT_SALAH_LABELS },
                  }))
                }
                className="flex items-center gap-1 text-[12px] text-[var(--mz-text-muted)] transition-colors hover:text-[var(--mz-text)]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Reset defaults</span>
              </button>
            </div>
            <p className="mt-1 text-[13px] text-[var(--mz-text-muted)]">
              Rename labels while preserving the 4-state meaning.
            </p>

            <div className="mt-3 space-y-2.5">
              {SALAH_STATUS_ORDER.map((status) => (
                <div key={status} className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:items-center">
                  <div>
                    <div className="text-[13px] font-medium text-[var(--mz-text-secondary)]">
                      {DEFAULT_SALAH_LABELS[status]}
                    </div>
                    <div className="text-[11.5px] text-[var(--mz-text-muted)]">
                      {SALAH_STATUS_DESCRIPTIONS[status]}
                    </div>
                  </div>
                  <input
                    type="text"
                    value={settings.salahLabels[status]}
                    onFocus={scrollInputIntoView}
                    onChange={(e) => updateSalahLabel(status, e.target.value)}
                    onBlur={() => ensureNonEmptyLabel(status)}
                    maxLength={20}
                    aria-label={`Custom label for ${DEFAULT_SALAH_LABELS[status]}`}
                    className="h-[42px] w-full rounded-lg border border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] px-3 text-[14px] text-[var(--mz-text)]"
                  />
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-5">
          {/* Optional Azkar Reminders */}
          <section
            aria-labelledby="settings-reminders"
            className="mz-surface rounded-2xl p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="settings-reminders"
                  className="text-[16px] font-semibold tracking-tight text-[var(--mz-text)]"
                >
                  Azkar Reminders
                </h2>
                <p className="mt-0.5 text-[12.5px] text-[var(--mz-text-muted)]">
                  Optional & best-effort. Never blocks usage if turned off.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleToggleReminders()}
                aria-pressed={settings.reminders.enabled}
                className={`flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-lg border px-3.5 text-[13px] font-medium transition-colors ${
                  settings.reminders.enabled
                    ? 'border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)] text-[var(--mz-accent-text)]'
                    : 'border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] text-[var(--mz-text-secondary)]'
                }`}
              >
                <Bell className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{settings.reminders.enabled ? 'On' : 'Off'}</span>
              </button>
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="morning-reminder-time"
                  className="mb-1 block text-[12.5px] text-[var(--mz-text-secondary)]"
                >
                  Morning (after Fajr)
                </label>
                <input
                  id="morning-reminder-time"
                  type="time"
                  value={settings.reminders.morningTime}
                  onChange={(e) =>
                    onUpdateSettings((current) => ({
                      ...current,
                      reminders: { ...current.reminders, morningTime: e.target.value },
                    }))
                  }
                  className="mz-tabular h-[42px] w-full rounded-lg border border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] px-3 text-[14px] text-[var(--mz-text)]"
                />
              </div>

              <div>
                <label
                  htmlFor="evening-reminder-time"
                  className="mb-1 block text-[12.5px] text-[var(--mz-text-secondary)]"
                >
                  Evening (after Asr/Maghrib)
                </label>
                <input
                  id="evening-reminder-time"
                  type="time"
                  value={settings.reminders.eveningTime}
                  onChange={(e) =>
                    onUpdateSettings((current) => ({
                      ...current,
                      reminders: { ...current.reminders, eveningTime: e.target.value },
                    }))
                  }
                  className="mz-tabular h-[42px] w-full rounded-lg border border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] px-3 text-[14px] text-[var(--mz-text)]"
                />
              </div>
            </div>

            <div className="mt-2.5 text-[12px] text-[var(--mz-text-muted)]">
              Notification permission:{' '}
              {notifState === 'granted'
                ? 'Allowed'
                : notifState === 'denied'
                  ? 'Blocked in device settings'
                  : notifState === 'unsupported'
                    ? 'Unsupported in this environment'
                    : 'Not requested'}
            </div>
          </section>

          {/* Custom Before Sleep Sunnah Manager */}
          <section
            aria-labelledby="settings-custom-sunnah"
            className="mz-surface rounded-2xl p-4 sm:p-5"
          >
            <h2
              id="settings-custom-sunnah"
              className="text-[16px] font-semibold tracking-tight text-[var(--mz-text)]"
            >
              Custom Before-Sleep Sunnah
            </h2>
            <p className="mt-1 text-[13px] text-[var(--mz-text-muted)]">
              Add personal extras below the 5 fixed core items.
            </p>

            {settings.customSunnahs.length > 0 && (
              <div className="mt-3 divide-y divide-[var(--mz-border)]">
                {settings.customSunnahs.map((item) => (
                  <div
                    key={item.id}
                    className="flex min-h-[46px] items-center justify-between gap-2 py-1.5"
                  >
                    <span className="truncate text-[14px] text-[var(--mz-text)]">
                      {item.label}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings((current) => ({
                          ...current,
                          customSunnahs: current.customSunnahs.filter((s) => s.id !== item.id),
                        }))
                      }
                      aria-label={`Remove ${item.label}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--mz-text-muted)] hover:bg-[var(--mz-missed-soft)] hover:text-[var(--mz-missed-text)]"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddCustomSunnah} className="mt-3 flex items-center gap-2">
              <input
                type="text"
                value={newSunnahText}
                onFocus={scrollInputIntoView}
                onChange={(e) => setNewSunnahText(e.target.value)}
                placeholder="Add custom sunnah"
                maxLength={80}
                className="h-[42px] min-w-0 flex-1 rounded-lg border border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] px-3 text-[14px] text-[var(--mz-text)] placeholder:text-[var(--mz-text-muted)]"
              />
              <button
                type="submit"
                className="flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-lg border border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)] px-3.5 text-[13px] font-medium text-[var(--mz-accent-text)] hover:opacity-90"
              >
                <Plus className="h-4 w-4" strokeWidth={1.5} />
                <span>Add</span>
              </button>
            </form>
          </section>

          {/* Local-First Data, Backup & Optional Cloud Sync */}
          <section aria-labelledby="settings-data" className="mz-surface rounded-2xl p-4 sm:p-5">
            <h2
              id="settings-data"
              className="text-[16px] font-semibold tracking-tight text-[var(--mz-text)]"
            >
              Data & Backup
            </h2>
            <p className="mt-1 text-[13px] text-[var(--mz-text-muted)]">
              <span className="mz-tabular font-medium text-[var(--mz-text-secondary)]">
                {entryCount}
              </span>{' '}
              date record{entryCount === 1 ? '' : 's'} stored locally · Sync adapter:{' '}
              {syncAdapterName}
            </p>

            <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => void handleExport()}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] px-3 text-[13.5px] font-medium text-[var(--mz-text)] transition-colors hover:border-[var(--mz-border-strong)]"
              >
                <Download className="h-4 w-4" strokeWidth={1.5} />
                <span>Export JSON</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] px-3 text-[13.5px] font-medium text-[var(--mz-text)] transition-colors hover:border-[var(--mz-border-strong)]"
              >
                <Upload className="h-4 w-4" strokeWidth={1.5} />
                <span>Import JSON</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={(e) => void handleFileChosen(e)}
                className="hidden"
              />
            </div>

            <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => void onTriggerSync()}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--mz-border)] bg-transparent px-3 text-[13.5px] font-medium text-[var(--mz-text-secondary)] transition-colors hover:bg-[var(--mz-surface-subtle)] hover:text-[var(--mz-text)]"
              >
                <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
                <span>{syncAdapterConfigured ? 'Sync Now' : 'Check Sync Adapter'}</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--mz-missed-border)] bg-[var(--mz-missed-soft)] px-3 text-[13.5px] font-medium text-[var(--mz-missed-text)] transition-colors hover:opacity-90"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                <span>Clear Local Data</span>
              </button>
            </div>
          </section>

          {/* App Identity & Android Adaptive Icon Spec Preview */}
          <section
            aria-labelledby="settings-identity"
            className="mz-surface rounded-2xl p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="settings-identity"
                className="text-[16px] font-semibold tracking-tight text-[var(--mz-text)]"
              >
                App Identity
              </h2>
              <span className="text-[12px] text-[var(--mz-text-muted)]">
                {APP_IDENTITY.bundleId}
              </span>
            </div>

            <div className="mt-3.5 flex items-center gap-5">
              <div className="text-center">
                <AdaptiveIconPreview mode="dark" mask={iconMask} />
                <div className="mt-1.5 text-[11.5px] text-[var(--mz-text-muted)]">Default</div>
              </div>
              <div className="text-center">
                <AdaptiveIconPreview mode="light" mask={iconMask} />
                <div className="mt-1.5 text-[11.5px] text-[var(--mz-text-muted)]">Light alt</div>
              </div>
            </div>

            <div className="mt-3.5 flex items-center gap-1.5" role="group" aria-label="Adaptive icon mask preview">
              {(['circle', 'squircle', 'rounded'] as const).map((shape) => (
                <button
                  key={shape}
                  type="button"
                  onClick={() => setIconMask(shape)}
                  aria-pressed={iconMask === shape}
                  className={`min-h-[36px] rounded-lg border px-3 text-[12.5px] font-medium capitalize transition-colors ${
                    iconMask === shape
                      ? 'border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)] text-[var(--mz-accent-text)]'
                      : 'border-[var(--mz-border)] bg-[var(--mz-surface-subtle)] text-[var(--mz-text-secondary)]'
                  }`}
                >
                  {shape}
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* JSON Import Confirmation Sheet */}
      <ConfirmSheet
        open={pendingImportText !== null}
        title="Import backup file"
        description="Merge keeps the newest edit for each date using its updated timestamp (recommended). Replace overwrites all current local entries."
        confirmLabel="Merge (Latest Wins)"
        secondaryActionLabel="Replace All"
        onSecondaryAction={() => void runImport('replace')}
        onConfirm={() => void runImport('merge')}
        onClose={() => setPendingImportText(null)}
      />

      {/* Clear Local Data Confirmation Sheet */}
      <ConfirmSheet
        open={confirmClearOpen}
        title="Clear all local data?"
        description="This permanently removes all daily records and resets targets on this device. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Clear Data"
        destructive
        onConfirm={() => void handleConfirmClear()}
        onClose={() => setConfirmClearOpen(false)}
      />
    </div>
  );
};
