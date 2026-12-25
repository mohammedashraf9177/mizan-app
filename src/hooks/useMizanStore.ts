import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppSettings,
  DayEntry,
  DEFAULT_SETTINGS,
  SaveStatus,
  createEmptyDayEntry,
} from '../types/mizan';
import { getTodayKey } from '../utils/dates';
import { checkAndTriggerWebReminder } from '../services/reminders';
import {
  buildBackupPayload,
  mergeEntriesLastWriteWins,
  parseAndValidateBackup,
  storageAdapter,
} from '../services/storage';
import { getCloudSyncAdapter } from '../services/syncAdapter';

const WRITE_DEBOUNCE_MS = 250;

export function useMizanStore() {
  const [entries, setEntries] = useState<Record<string, DayEntry>>({});
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const dirtyEntriesRef = useRef<Map<string, DayEntry>>(new Map());
  const dirtySettingsRef = useRef<AppSettings | null>(null);
  const debounceTimerRef = useRef<number | null>(null);
  const entriesRef = useRef(entries);
  const settingsRef = useRef(settings);
  const notifiedSlotsRef = useRef<Set<string>>(new Set());

  entriesRef.current = entries;
  settingsRef.current = settings;

  const flushPendingWrites = useCallback(async () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    const pendingEntries = Array.from(dirtyEntriesRef.current.values());
    const pendingSettings = dirtySettingsRef.current;

    dirtyEntriesRef.current.clear();
    dirtySettingsRef.current = null;

    if (pendingEntries.length > 0) {
      await storageAdapter.saveEntries(pendingEntries);
    }
    if (pendingSettings) {
      await storageAdapter.saveSettings(pendingSettings);
    }

    const adapter = getCloudSyncAdapter();
    if (
      adapter.isConfigured &&
      settingsRef.current.cloudSyncEnabled &&
      navigator.onLine &&
      pendingEntries.length > 0
    ) {
      try {
        const ok = await adapter.pushEntries(pendingEntries);
        if (ok) {
          setLastSyncedAt(new Date().toISOString());
        }
      } catch {
        // Stay gracefully local-saved offline
      }
    }
  }, []);

  const scheduleFlush = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      void flushPendingWrites();
    }, WRITE_DEBOUNCE_MS);
  }, [flushPendingWrites]);

  // Initial local-first hydration
  useEffect(() => {
    let active = true;
    void storageAdapter.loadAll().then((loaded) => {
      if (!active) return;
      setSettings(loaded.settings);
      setEntries(loaded.entries);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Track connectivity for accurate Local Saved / Synced / Offline status
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Guarantee zero lost edits when app moves to background or closes
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        void flushPendingWrites();
      }
    };
    const onPageHide = () => {
      void flushPendingWrites();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      void flushPendingWrites();
    };
  }, [flushPendingWrites]);

  // Optional best-effort Azkar reminder polling (never blocks core app)
  useEffect(() => {
    if (!hydrated || !settings.reminders.enabled) return;
    const interval = window.setInterval(() => {
      const todayEntry = entriesRef.current[getTodayKey()];
      checkAndTriggerWebReminder(
        settingsRef.current.reminders,
        notifiedSlotsRef.current,
        Boolean(todayEntry?.morningAzkar),
        Boolean(todayEntry?.eveningAzkar)
      );
    }, 30000);
    return () => window.clearInterval(interval);
  }, [hydrated, settings.reminders.enabled]);

  /**
   * Instant optimistic update for a single Gregorian YYYY-MM-DD key.
   * Overwrites the canonical record for that date and stamps `updatedAt`.
   */
  const updateDayEntry = useCallback(
    (dateKey: string, updater: (current: DayEntry) => DayEntry) => {
      setEntries((prev) => {
        const current = prev[dateKey] ?? createEmptyDayEntry(dateKey);
        const updated: DayEntry = {
          ...updater(current),
          date: dateKey,
          updatedAt: new Date().toISOString(),
        };
        dirtyEntriesRef.current.set(dateKey, updated);
        return {
          ...prev,
          [dateKey]: updated,
        };
      });
      scheduleFlush();
    },
    [scheduleFlush]
  );

  const updateSettings = useCallback(
    (updater: (current: AppSettings) => AppSettings) => {
      setSettings((prev) => {
        const updated: AppSettings = {
          ...updater(prev),
          updatedAt: new Date().toISOString(),
        };
        dirtySettingsRef.current = updated;
        return updated;
      });
      scheduleFlush();
    },
    [scheduleFlush]
  );

  const exportBackupJson = useCallback(async (): Promise<{ filename: string; content: string }> => {
    await flushPendingWrites();
    const payload = buildBackupPayload(settingsRef.current, entriesRef.current);
    return {
      filename: `mizan-backup-${getTodayKey()}.json`,
      content: JSON.stringify(payload, null, 2),
    };
  }, [flushPendingWrites]);

  const importBackupJson = useCallback(
    async (jsonText: string, mode: 'merge' | 'replace'): Promise<{ entryCount: number }> => {
      await flushPendingWrites();
      const parsed = parseAndValidateBackup(jsonText);

      const nextEntries =
        mode === 'replace'
          ? parsed.entries
          : mergeEntriesLastWriteWins(entriesRef.current, parsed.entries);

      const nextSettings =
        mode === 'replace'
          ? parsed.settings
          : Date.parse(parsed.settings.updatedAt) > Date.parse(settingsRef.current.updatedAt)
            ? parsed.settings
            : settingsRef.current;

      setEntries(nextEntries);
      setSettings(nextSettings);
      await storageAdapter.replaceAll(nextSettings, nextEntries);
      return { entryCount: parsed.entryCount };
    },
    [flushPendingWrites]
  );

  const clearAllData = useCallback(async () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    dirtyEntriesRef.current.clear();
    dirtySettingsRef.current = null;

    const currentTheme = settingsRef.current.theme;
    const resetSettings: AppSettings = {
      ...DEFAULT_SETTINGS,
      theme: currentTheme,
      updatedAt: new Date().toISOString(),
    };

    setEntries({});
    setSettings(resetSettings);
    await storageAdapter.clearAll();
    await storageAdapter.saveSettings(resetSettings);
    setLastSyncedAt(null);
  }, []);

  const triggerManualSync = useCallback(async () => {
    await flushPendingWrites();
    const adapter = getCloudSyncAdapter();
    if (!adapter.isConfigured) {
      setSyncMessage('Cloud sync is not configured in this build. Data is saved locally.');
      return;
    }
    if (!navigator.onLine) {
      setSyncMessage('You are offline. Changes remain safely saved on this device.');
      return;
    }
    try {
      const result = await adapter.syncAll(entriesRef.current, settingsRef.current);
      if (result.synced) {
        if (result.mergedEntries) setEntries(result.mergedEntries);
        if (result.remoteSettings) setSettings(result.remoteSettings);
        if (result.mergedEntries && result.remoteSettings) {
          await storageAdapter.replaceAll(result.remoteSettings, result.mergedEntries);
        }
        setLastSyncedAt(new Date().toISOString());
        setSyncMessage('Synced across devices.');
      } else {
        setSyncMessage(result.reason ?? 'Could not sync right now.');
      }
    } catch {
      setSyncMessage('Sync failed. Local data is unaffected.');
    }
  }, [flushPendingWrites]);

  const adapter = getCloudSyncAdapter();
  const saveStatus: SaveStatus = !isOnline
    ? 'offline'
    : adapter.isConfigured && settings.cloudSyncEnabled && lastSyncedAt
      ? 'synced'
      : 'saved';

  return {
    entries,
    settings,
    hydrated,
    saveStatus,
    isOnline,
    syncAdapterConfigured: adapter.isConfigured,
    syncAdapterName: adapter.displayName,
    syncMessage,
    clearSyncMessage: () => setSyncMessage(null),
    updateDayEntry,
    updateSettings,
    exportBackupJson,
    importBackupJson,
    clearAllData,
    triggerManualSync,
    flushPendingWrites,
  };
}
