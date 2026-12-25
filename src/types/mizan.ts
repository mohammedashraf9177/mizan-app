export type ThemeMode = 'dark' | 'light';

export type NavTab = 'today' | 'history' | 'settings';

export type SalahId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

/**
 * 4 explicit Salah states. Never cycled by repeated taps.
 * - jamaat: prayed in congregation (implies on-time)
 * - within_time: prayed individually within the prescribed time
 * - qaza: made up after its prescribed time
 * - missed: missed / not prayed
 */
export type SalahStatus = 'jamaat' | 'within_time' | 'qaza' | 'missed';

export type SaveStatus = 'saved' | 'synced' | 'offline';

export interface SalahStatusLabels {
  jamaat: string;
  within_time: string;
  qaza: string;
  missed: string;
}

export interface CustomSunnah {
  id: string;
  label: string;
}

export interface ReminderSettings {
  enabled: boolean;
  morningTime: string; // HH:mm
  eveningTime: string; // HH:mm
}

export interface AppSettings {
  theme: ThemeMode;
  quranTargetMinutes: number;
  istighfarTarget: number;
  fridayDuroodTarget: number;
  salahLabels: SalahStatusLabels;
  customSunnahs: CustomSunnah[];
  reminders: ReminderSettings;
  cloudSyncEnabled: boolean;
  updatedAt: string;
}

export interface FixedSleepState {
  mulk: boolean;
  baqarahLastTwo: boolean;
  ayatAlKursi: boolean;
  threeQul: boolean;
  tasbihFatimah: boolean;
}

/**
 * Canonical per-date record keyed strictly by local Gregorian YYYY-MM-DD.
 * Repeated edits on the same date overwrite this record and bump updatedAt,
 * guaranteeing zero double-counting or stale aggregates.
 */
export interface DayEntry {
  date: string; // YYYY-MM-DD
  salah: Record<SalahId, SalahStatus | null>;
  tahajjud: boolean; // optional; false/unmarked never counts as missed
  morningAzkar: boolean;
  eveningAzkar: boolean;
  quranMinutes: number | null; // manual entry; done only when >= quranTargetMinutes
  istighfarCount: number | null; // manual entry or explicit mark-done (sets to target)
  fridayKahf: boolean; // relevant only on Fridays
  fridayDuroodCount: number | null; // relevant only on Fridays
  fixedSleep: FixedSleepState;
  customSleep: Record<string, boolean>; // keyed by CustomSunnah.id
  updatedAt: string; // ISO-8601 timestamp for last-write-wins sync
}

export interface BackupPayload {
  app: 'Mizan';
  bundleId: 'com.mizan.muhasabah';
  schemaVersion: 1;
  exportedAt: string;
  settings: AppSettings;
  entries: Record<string, DayEntry>;
}

export const APP_IDENTITY = {
  name: 'Mizan',
  bundleId: 'com.mizan.muhasabah',
  schemaVersion: 1,
} as const;

export const SALAH_ORDER: readonly SalahId[] = [
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
] as const;

export const SALAH_STATUS_ORDER: readonly SalahStatus[] = [
  'jamaat',
  'within_time',
  'qaza',
  'missed',
] as const;

export const DEFAULT_SALAH_LABELS: SalahStatusLabels = {
  jamaat: 'Jamaat',
  within_time: 'Within Time',
  qaza: 'Qaza',
  missed: 'Missed',
};

export const SALAH_NAMES: Record<SalahId, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

export function getSalahDisplayName(id: SalahId, friday: boolean): string {
  if (id === 'dhuhr' && friday) {
    return "Jumu'ah";
  }
  return SALAH_NAMES[id];
}

/**
 * Fixed core Before Sleep Sunnah list.
 * No count/quantity customization is permitted for these 5 items.
 */
export const FIXED_SLEEP_ITEMS: ReadonlyArray<{
  key: keyof FixedSleepState;
  title: string;
  detail?: string;
}> = [
  { key: 'mulk', title: 'Surah Al-Mulk' },
  { key: 'baqarahLastTwo', title: 'Last 2 Ayahs of Surah Al-Baqarah' },
  { key: 'ayatAlKursi', title: 'Ayat al-Kursi' },
  { key: 'threeQul', title: '3 Qul', detail: '3x each' },
  {
    key: 'tasbihFatimah',
    title: 'Tasbih-e-Fatimah',
    detail: 'SubhanAllah 33 · Alhamdulillah 33 · Allahu Akbar 34',
  },
] as const;

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  quranTargetMinutes: 10,
  istighfarTarget: 100,
  fridayDuroodTarget: 100,
  salahLabels: { ...DEFAULT_SALAH_LABELS },
  customSunnahs: [],
  reminders: {
    enabled: false,
    morningTime: '06:00',
    eveningTime: '17:30',
  },
  cloudSyncEnabled: false,
  updatedAt: new Date(0).toISOString(),
};

export function createEmptyDayEntry(dateKey: string): DayEntry {
  return {
    date: dateKey,
    salah: {
      fajr: null,
      dhuhr: null,
      asr: null,
      maghrib: null,
      isha: null,
    },
    tahajjud: false,
    morningAzkar: false,
    eveningAzkar: false,
    quranMinutes: null,
    istighfarCount: null,
    fridayKahf: false,
    fridayDuroodCount: null,
    fixedSleep: {
      mulk: false,
      baqarahLastTwo: false,
      ayatAlKursi: false,
      threeQul: false,
      tasbihFatimah: false,
    },
    customSleep: {},
    updatedAt: new Date(0).toISOString(),
  };
}
