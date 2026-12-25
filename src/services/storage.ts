import {
  APP_IDENTITY,
  AppSettings,
  BackupPayload,
  CustomSunnah,
  DayEntry,
  DEFAULT_SALAH_LABELS,
  DEFAULT_SETTINGS,
  FIXED_SLEEP_ITEMS,
  SALAH_ORDER,
  SalahStatus,
  createEmptyDayEntry,
} from '../types/mizan';
import { isValidDateKey } from '../utils/dates';

const DB_NAME = 'mizan_db';
const DB_VERSION = 1;
const STORE_ENTRIES = 'entries';
const STORE_META = 'meta';
const SETTINGS_KEY = 'app_settings';

// Fast synchronous mirror used for zero-flash theme boot & IndexedDB fallback
export const LS_SETTINGS_KEY = 'mizan_settings_v1';
const LS_ENTRIES_KEY = 'mizan_entries_v1';

const VALID_SALAH_STATUSES = new Set<SalahStatus>([
  'jamaat',
  'within_time',
  'qaza',
  'missed',
]);

function normalizePositiveInt(value: unknown, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 1) return fallback;
  return Math.round(Math.min(num, 100000));
}

function normalizeOptionalCount(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(Math.min(num, 100000));
}

function normalizeTimeString(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  return /^\d{2}:\d{2}$/.test(value) ? value : fallback;
}

export function normalizeSettings(raw: unknown): AppSettings {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const labelsRaw =
    input.salahLabels && typeof input.salahLabels === 'object'
      ? (input.salahLabels as Record<string, unknown>)
      : {};
  const remindersRaw =
    input.reminders && typeof input.reminders === 'object'
      ? (input.reminders as Record<string, unknown>)
      : {};

  const customSunnahs: CustomSunnah[] = [];
  const seenIds = new Set<string>();
  if (Array.isArray(input.customSunnahs)) {
    for (const item of input.customSunnahs) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : '';
      const label =
        typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim().slice(0, 80) : '';
      if (!id || !label || seenIds.has(id)) continue;
      seenIds.add(id);
      customSunnahs.push({ id, label });
    }
  }

  return {
    theme: input.theme === 'light' ? 'light' : 'dark',
    quranTargetMinutes: normalizePositiveInt(
      input.quranTargetMinutes,
      DEFAULT_SETTINGS.quranTargetMinutes
    ),
    istighfarTarget: normalizePositiveInt(
      input.istighfarTarget,
      DEFAULT_SETTINGS.istighfarTarget
    ),
    fridayDuroodTarget: normalizePositiveInt(
      input.fridayDuroodTarget,
      DEFAULT_SETTINGS.fridayDuroodTarget
    ),
    salahLabels: {
      jamaat:
        typeof labelsRaw.jamaat === 'string' && labelsRaw.jamaat.trim()
          ? labelsRaw.jamaat.trim().slice(0, 20)
          : DEFAULT_SALAH_LABELS.jamaat,
      within_time:
        typeof labelsRaw.within_time === 'string' && labelsRaw.within_time.trim()
          ? labelsRaw.within_time.trim().slice(0, 20)
          : DEFAULT_SALAH_LABELS.within_time,
      qaza:
        typeof labelsRaw.qaza === 'string' && labelsRaw.qaza.trim()
          ? labelsRaw.qaza.trim().slice(0, 20)
          : DEFAULT_SALAH_LABELS.qaza,
      missed:
        typeof labelsRaw.missed === 'string' && labelsRaw.missed.trim()
          ? labelsRaw.missed.trim().slice(0, 20)
          : DEFAULT_SALAH_LABELS.missed,
    },
    customSunnahs,
    reminders: {
      enabled: Boolean(remindersRaw.enabled),
      morningTime: normalizeTimeString(
        remindersRaw.morningTime,
        DEFAULT_SETTINGS.reminders.morningTime
      ),
      eveningTime: normalizeTimeString(
        remindersRaw.eveningTime,
        DEFAULT_SETTINGS.reminders.eveningTime
      ),
    },
    cloudSyncEnabled: Boolean(input.cloudSyncEnabled),
    updatedAt:
      typeof input.updatedAt === 'string' && !Number.isNaN(Date.parse(input.updatedAt))
        ? input.updatedAt
        : DEFAULT_SETTINGS.updatedAt,
  };
}

export function normalizeDayEntry(dateKey: string, raw: unknown): DayEntry | null {
  if (!isValidDateKey(dateKey)) return null;
  const base = createEmptyDayEntry(dateKey);
  if (!raw || typeof raw !== 'object') return base;

  const input = raw as Record<string, unknown>;
  const salahRaw =
    input.salah && typeof input.salah === 'object'
      ? (input.salah as Record<string, unknown>)
      : {};
  for (const id of SALAH_ORDER) {
    const val = salahRaw[id];
    base.salah[id] =
      typeof val === 'string' && VALID_SALAH_STATUSES.has(val as SalahStatus)
        ? (val as SalahStatus)
        : null;
  }

  base.tahajjud = Boolean(input.tahajjud);
  base.morningAzkar = Boolean(input.morningAzkar);
  base.eveningAzkar = Boolean(input.eveningAzkar);
  base.quranMinutes = normalizeOptionalCount(input.quranMinutes);
  base.istighfarCount = normalizeOptionalCount(input.istighfarCount);
  base.fridayKahf = Boolean(input.fridayKahf);
  base.fridayDuroodCount = normalizeOptionalCount(input.fridayDuroodCount);

  const sleepRaw =
    input.fixedSleep && typeof input.fixedSleep === 'object'
      ? (input.fixedSleep as Record<string, unknown>)
      : {};
  for (const item of FIXED_SLEEP_ITEMS) {
    base.fixedSleep[item.key] = Boolean(sleepRaw[item.key]);
  }

  if (input.customSleep && typeof input.customSleep === 'object') {
    const customRaw = input.customSleep as Record<string, unknown>;
    for (const [k, v] of Object.entries(customRaw)) {
      if (v) base.customSleep[k] = true;
    }
  }

  base.updatedAt =
    typeof input.updatedAt === 'string' && !Number.isNaN(Date.parse(input.updatedAt))
      ? input.updatedAt
      : new Date().toISOString();

  return base;
}

/**
 * Deterministic last-write-wins merge keyed by YYYY-MM-DD.
 * Uses ISO timestamp comparison via Date.parse.
 */
export function mergeEntriesLastWriteWins(
  local: Record<string, DayEntry>,
  incoming: Record<string, DayEntry>
): Record<string, DayEntry> {
  const merged: Record<string, DayEntry> = { ...local };
  for (const [dateKey, remoteEntry] of Object.entries(incoming)) {
    if (!isValidDateKey(dateKey)) continue;
    const localEntry = merged[dateKey];
    if (!localEntry) {
      merged[dateKey] = remoteEntry;
      continue;
    }
    const localTs = Date.parse(localEntry.updatedAt) || 0;
    const remoteTs = Date.parse(remoteEntry.updatedAt) || 0;
    if (remoteTs >= localTs) {
      merged[dateKey] = remoteEntry;
    }
  }
  return merged;
}

export interface LocalStorageAdapter {
  loadAll(): Promise<{ settings: AppSettings; entries: Record<string, DayEntry> }>;
  saveEntries(entries: DayEntry[]): Promise<void>;
  saveSettings(settings: AppSettings): Promise<void>;
  replaceAll(settings: AppSettings, entries: Record<string, DayEntry>): Promise<void>;
  clearAll(): Promise<void>;
}

function openIndexedDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_ENTRIES)) {
        db.createObjectStore(STORE_ENTRIES, { keyPath: 'date' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
  });
}

function readLocalStorageFallback(): {
  settings: AppSettings;
  entries: Record<string, DayEntry>;
} {
  let settings = normalizeSettings(DEFAULT_SETTINGS);
  const entries: Record<string, DayEntry> = {};

  try {
    const rawSettings = localStorage.getItem(LS_SETTINGS_KEY);
    if (rawSettings) {
      settings = normalizeSettings(JSON.parse(rawSettings));
    }
  } catch {
    // keep defaults
  }

  try {
    const rawEntries = localStorage.getItem(LS_ENTRIES_KEY);
    if (rawEntries) {
      const parsed = JSON.parse(rawEntries) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          const normalized = normalizeDayEntry(k, v);
          if (normalized) entries[k] = normalized;
        }
      }
    }
  } catch {
    // keep empty
  }

  return { settings, entries };
}

function mirrorSettingsToLocalStorage(settings: AppSettings): void {
  try {
    localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore quota errors
  }
}

function mirrorEntriesToLocalStorage(entries: Record<string, DayEntry>): void {
  try {
    localStorage.setItem(LS_ENTRIES_KEY, JSON.stringify(entries));
  } catch {
    // ignore quota errors
  }
}

class IndexedDBStorageAdapter implements LocalStorageAdapter {
  private dbPromise: Promise<IDBDatabase> | null = null;
  private memoryEntries: Record<string, DayEntry> = {};

  private async getDb(): Promise<IDBDatabase | null> {
    try {
      if (!this.dbPromise) {
        this.dbPromise = openIndexedDB();
      }
      return await this.dbPromise;
    } catch {
      return null;
    }
  }

  async loadAll(): Promise<{ settings: AppSettings; entries: Record<string, DayEntry> }> {
    const fallback = readLocalStorageFallback();
    const db = await this.getDb();
    if (!db) {
      this.memoryEntries = { ...fallback.entries };
      return fallback;
    }

    try {
      const [idbSettings, idbEntries] = await Promise.all([
        new Promise<unknown>((resolve, reject) => {
          const tx = db.transaction(STORE_META, 'readonly');
          const req = tx.objectStore(STORE_META).get(SETTINGS_KEY);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        }),
        new Promise<unknown[]>((resolve, reject) => {
          const tx = db.transaction(STORE_ENTRIES, 'readonly');
          const req = tx.objectStore(STORE_ENTRIES).getAll();
          req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
          req.onerror = () => reject(req.error);
        }),
      ]);

      const settings = idbSettings ? normalizeSettings(idbSettings) : fallback.settings;
      const entries: Record<string, DayEntry> = {};

      for (const item of idbEntries) {
        if (!item || typeof item !== 'object') continue;
        const dateKey = (item as Record<string, unknown>).date;
        if (typeof dateKey !== 'string') continue;
        const normalized = normalizeDayEntry(dateKey, item);
        if (normalized) entries[dateKey] = normalized;
      }

      // If IndexedDB is empty but localStorage has data, merge smoothly
      const merged =
        Object.keys(entries).length === 0 && Object.keys(fallback.entries).length > 0
          ? fallback.entries
          : mergeEntriesLastWriteWins(fallback.entries, entries);

      this.memoryEntries = { ...merged };
      mirrorSettingsToLocalStorage(settings);
      return { settings, entries: merged };
    } catch {
      this.memoryEntries = { ...fallback.entries };
      return fallback;
    }
  }

  async saveEntries(entries: DayEntry[]): Promise<void> {
    if (entries.length === 0) return;

    for (const entry of entries) {
      this.memoryEntries[entry.date] = entry;
    }

    const db = await this.getDb();
    if (!db) {
      mirrorEntriesToLocalStorage(this.memoryEntries);
      return;
    }

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ENTRIES, 'readwrite');
      const store = tx.objectStore(STORE_ENTRIES);
      for (const entry of entries) {
        store.put(entry);
      }
      tx.oncomplete = () => {
        mirrorEntriesToLocalStorage(this.memoryEntries);
        resolve();
      };
      tx.onerror = () => reject(tx.error ?? new Error('Failed saving entries'));
    }).catch(() => {
      mirrorEntriesToLocalStorage(this.memoryEntries);
    });
  }

  async saveSettings(settings: AppSettings): Promise<void> {
    mirrorSettingsToLocalStorage(settings);
    const db = await this.getDb();
    if (!db) return;

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put(settings, SETTINGS_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed saving settings'));
    }).catch(() => {
      // localStorage mirror already holds latest settings
    });
  }

  async replaceAll(settings: AppSettings, entries: Record<string, DayEntry>): Promise<void> {
    this.memoryEntries = { ...entries };
    mirrorSettingsToLocalStorage(settings);
    mirrorEntriesToLocalStorage(entries);

    const db = await this.getDb();
    if (!db) return;

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_META, STORE_ENTRIES], 'readwrite');
      tx.objectStore(STORE_META).put(settings, SETTINGS_KEY);
      const entryStore = tx.objectStore(STORE_ENTRIES);
      entryStore.clear();
      for (const entry of Object.values(entries)) {
        entryStore.put(entry);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed replacing data'));
    }).catch(() => {
      // fallback mirror already written
    });
  }

  async clearAll(): Promise<void> {
    this.memoryEntries = {};
    try {
      localStorage.removeItem(LS_ENTRIES_KEY);
      localStorage.removeItem(LS_SETTINGS_KEY);
    } catch {
      // ignore
    }

    const db = await this.getDb();
    if (!db) return;

    await new Promise<void>((resolve) => {
      const tx = db.transaction([STORE_META, STORE_ENTRIES], 'readwrite');
      tx.objectStore(STORE_META).clear();
      tx.objectStore(STORE_ENTRIES).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }
}

export const storageAdapter: LocalStorageAdapter = new IndexedDBStorageAdapter();

export function buildBackupPayload(
  settings: AppSettings,
  entries: Record<string, DayEntry>
): BackupPayload {
  return {
    app: 'Mizan',
    bundleId: APP_IDENTITY.bundleId,
    schemaVersion: APP_IDENTITY.schemaVersion,
    exportedAt: new Date().toISOString(),
    settings,
    entries,
  };
}

export function parseAndValidateBackup(jsonText: string): {
  settings: AppSettings;
  entries: Record<string, DayEntry>;
  entryCount: number;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup structure.');
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.app !== 'Mizan' && !obj.entries) {
    throw new Error('This file does not appear to be a Mizan backup.');
  }

  const settings = normalizeSettings(obj.settings);
  const rawEntries = obj.entries;
  const entries: Record<string, DayEntry> = {};

  if (rawEntries && typeof rawEntries === 'object' && !Array.isArray(rawEntries)) {
    for (const [dateKey, value] of Object.entries(rawEntries as Record<string, unknown>)) {
      const normalized = normalizeDayEntry(dateKey, value);
      if (normalized) entries[dateKey] = normalized;
    }
  } else {
    throw new Error('Backup file is missing valid daily records.');
  }

  return {
    settings,
    entries,
    entryCount: Object.keys(entries).length,
  };
}
