import { ReminderSettings } from '../types/mizan';
import { getTodayKey, pad2 } from '../utils/dates';

export type NotificationSupportState = 'supported' | 'unsupported' | 'denied' | 'granted' | 'default';

export function getNotificationPermissionState(): NotificationSupportState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  const perm = Notification.permission;
  if (perm === 'granted') return 'granted';
  if (perm === 'denied') return 'denied';
  return 'default';
}

export async function requestOptionalNotificationPermission(): Promise<NotificationSupportState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    if (result === 'granted') return 'granted';
    if (result === 'denied') return 'denied';
    return 'default';
  } catch {
    return 'unsupported';
  }
}

/**
 * Best-effort in-session reminder check for web/WebView preview.
 * On Android APK via Capacitor, @capacitor/local-notifications replaces this cleanly.
 * Never throws and never blocks core app usage.
 */
export function checkAndTriggerWebReminder(
  settings: ReminderSettings,
  notifiedSlots: Set<string>,
  morningDone: boolean,
  eveningDone: boolean
): void {
  if (!settings.enabled) return;
  if (getNotificationPermissionState() !== 'granted') return;

  const now = new Date();
  const currentHHMM = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
  const todayKey = getTodayKey();

  const tryNotify = (slot: 'morning' | 'evening', title: string, body: string) => {
    const key = `${todayKey}:${slot}`;
    if (notifiedSlots.has(key)) return;
    notifiedSlots.add(key);
    try {
      new Notification(title, {
        body,
        icon: '/favicon.svg',
        tag: `mizan-${slot}`,
      });
    } catch {
      // Best-effort only
    }
  };

  if (!morningDone && currentHHMM === settings.morningTime) {
    tryNotify('morning', 'Morning Azkar', 'Optional reminder for your Subah Azkar.');
  }
  if (!eveningDone && currentHHMM === settings.eveningTime) {
    tryNotify('evening', 'Evening Azkar', 'Optional reminder for your Shaam Azkar.');
  }
}
