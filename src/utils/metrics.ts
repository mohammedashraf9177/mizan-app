import {
  AppSettings,
  DayEntry,
  FIXED_SLEEP_ITEMS,
  SALAH_ORDER,
  SalahStatus,
} from '../types/mizan';
import { getDaysInMonth, getMonthKey, isFriday } from './dates';

export type DayCalendarState = 'none' | 'complete' | 'partial' | 'missed';

export interface DaySummary {
  hasAnyEntry: boolean;
  isFridayDay: boolean;
  salahLogged: number; // 0..5
  salahOnTime: number; // jamaat + within_time
  jamaatCount: number;
  withinTimeCount: number;
  qazaCount: number;
  missedCount: number;
  tahajjudDone: boolean; // optional; never counts as missed
  azkarDone: number; // 0..2
  quranDone: boolean;
  quranMinutes: number;
  istighfarDone: boolean;
  istighfarCount: number;
  fridayKahfDone: boolean;
  fridayDuroodDone: boolean;
  fridayDuroodCount: number;
  fixedSleepDone: number; // 0..5
  customSleepDone: number;
  customSleepTotal: number;
  calendarState: DayCalendarState;
}

export function isQuranDone(entry: DayEntry, settings: AppSettings): boolean {
  const minutes = entry.quranMinutes ?? 0;
  return minutes >= Math.max(1, settings.quranTargetMinutes);
}

export function isIstighfarDone(entry: DayEntry, settings: AppSettings): boolean {
  const count = entry.istighfarCount ?? 0;
  return count >= Math.max(1, settings.istighfarTarget);
}

export function isFridayDuroodDone(entry: DayEntry, settings: AppSettings): boolean {
  const count = entry.fridayDuroodCount ?? 0;
  return count >= Math.max(1, settings.fridayDuroodTarget);
}

export function hasRecordedActivity(entry: DayEntry | undefined, dateKey: string): boolean {
  if (!entry) return false;
  const friday = isFriday(dateKey);

  if (SALAH_ORDER.some((id) => entry.salah[id] !== null)) return true;
  if (entry.tahajjud) return true;
  if (entry.morningAzkar || entry.eveningAzkar) return true;
  if (entry.quranMinutes !== null && entry.quranMinutes > 0) return true;
  if (entry.istighfarCount !== null && entry.istighfarCount > 0) return true;
  if (friday && entry.fridayKahf) return true;
  if (friday && entry.fridayDuroodCount !== null && entry.fridayDuroodCount > 0) return true;
  if (FIXED_SLEEP_ITEMS.some((item) => entry.fixedSleep[item.key])) return true;
  if (Object.values(entry.customSleep).some(Boolean)) return true;

  return false;
}

export function computeDaySummary(
  entry: DayEntry | undefined,
  dateKey: string,
  settings: AppSettings
): DaySummary {
  const friday = isFriday(dateKey);
  if (!entry) {
    return {
      hasAnyEntry: false,
      isFridayDay: friday,
      salahLogged: 0,
      salahOnTime: 0,
      jamaatCount: 0,
      withinTimeCount: 0,
      qazaCount: 0,
      missedCount: 0,
      tahajjudDone: false,
      azkarDone: 0,
      quranDone: false,
      quranMinutes: 0,
      istighfarDone: false,
      istighfarCount: 0,
      fridayKahfDone: false,
      fridayDuroodDone: false,
      fridayDuroodCount: 0,
      fixedSleepDone: 0,
      customSleepDone: 0,
      customSleepTotal: settings.customSunnahs.length,
      calendarState: 'none',
    };
  }

  let jamaatCount = 0;
  let withinTimeCount = 0;
  let qazaCount = 0;
  let missedCount = 0;

  for (const id of SALAH_ORDER) {
    const status: SalahStatus | null = entry.salah[id];
    if (status === 'jamaat') jamaatCount += 1;
    else if (status === 'within_time') withinTimeCount += 1;
    else if (status === 'qaza') qazaCount += 1;
    else if (status === 'missed') missedCount += 1;
  }

  const salahLogged = jamaatCount + withinTimeCount + qazaCount + missedCount;
  const salahOnTime = jamaatCount + withinTimeCount;
  const azkarDone = (entry.morningAzkar ? 1 : 0) + (entry.eveningAzkar ? 1 : 0);
  const quranDone = isQuranDone(entry, settings);
  const istighfarDone = isIstighfarDone(entry, settings);
  const fridayKahfDone = friday && entry.fridayKahf;
  const fridayDuroodDone = friday && isFridayDuroodDone(entry, settings);
  const fixedSleepDone = FIXED_SLEEP_ITEMS.reduce(
    (sum, item) => sum + (entry.fixedSleep[item.key] ? 1 : 0),
    0
  );
  const customSleepTotal = settings.customSunnahs.length;
  const customSleepDone = settings.customSunnahs.reduce(
    (sum, item) => sum + (entry.customSleep[item.id] ? 1 : 0),
    0
  );

  const hasAny = hasRecordedActivity(entry, dateKey);

  // Calendar dot-matrix state (never penalized by blank Tahajjud!)
  let calendarState: DayCalendarState = 'none';
  if (hasAny) {
    if (missedCount > 0) {
      calendarState = 'missed';
    } else {
      const coreComplete =
        salahOnTime === 5 &&
        azkarDone === 2 &&
        quranDone &&
        istighfarDone &&
        fixedSleepDone === FIXED_SLEEP_ITEMS.length &&
        (!friday || (fridayKahfDone && fridayDuroodDone));

      calendarState = coreComplete ? 'complete' : 'partial';
    }
  }

  return {
    hasAnyEntry: hasAny,
    isFridayDay: friday,
    salahLogged,
    salahOnTime,
    jamaatCount,
    withinTimeCount,
    qazaCount,
    missedCount,
    tahajjudDone: Boolean(entry.tahajjud),
    azkarDone,
    quranDone,
    quranMinutes: entry.quranMinutes ?? 0,
    istighfarDone,
    istighfarCount: entry.istighfarCount ?? 0,
    fridayKahfDone,
    fridayDuroodDone,
    fridayDuroodCount: entry.fridayDuroodCount ?? 0,
    fixedSleepDone,
    customSleepDone,
    customSleepTotal,
    calendarState,
  };
}

export interface MonthlySummary {
  monthKey: string;
  daysInMonth: number;
  daysLogged: number;
  completeDays: number;
  jamaat: number;
  withinTime: number;
  qaza: number;
  missed: number;
  tahajjudDays: number; // optional count only; never compared as a missed rate
  quranDaysMet: number;
}

/**
 * Pure factual monthly rollup from canonical date-keyed map.
 * No streak counters, no scores, no gamification.
 */
export function computeMonthlySummary(
  entries: Record<string, DayEntry>,
  year: number,
  monthIndex: number,
  settings: AppSettings
): MonthlySummary {
  const monthKey = getMonthKey(year, monthIndex);
  const prefix = `${monthKey}-`;
  const daysInMonth = getDaysInMonth(year, monthIndex);

  let daysLogged = 0;
  let completeDays = 0;
  let jamaat = 0;
  let withinTime = 0;
  let qaza = 0;
  let missed = 0;
  let tahajjudDays = 0;
  let quranDaysMet = 0;

  for (const [dateKey, entry] of Object.entries(entries)) {
    if (!dateKey.startsWith(prefix)) continue;
    const summary = computeDaySummary(entry, dateKey, settings);
    if (!summary.hasAnyEntry) continue;

    daysLogged += 1;
    if (summary.calendarState === 'complete') completeDays += 1;
    jamaat += summary.jamaatCount;
    withinTime += summary.withinTimeCount;
    qaza += summary.qazaCount;
    missed += summary.missedCount;
    if (summary.tahajjudDone) tahajjudDays += 1;
    if (summary.quranDone) quranDaysMet += 1;
  }

  return {
    monthKey,
    daysInMonth,
    daysLogged,
    completeDays,
    jamaat,
    withinTime,
    qaza,
    missed,
    tahajjudDays,
    quranDaysMet,
  };
}
