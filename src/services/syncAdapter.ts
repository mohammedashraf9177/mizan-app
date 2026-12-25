import { AppSettings, DayEntry } from '../types/mizan';
import { mergeEntriesLastWriteWins } from './storage';

export interface SyncResult {
  synced: boolean;
  mergedEntries?: Record<string, DayEntry>;
  remoteSettings?: AppSettings;
  reason?: string;
}

/**
 * Clean, swappable cloud sync interface.
 * Default build runs purely local-first via DisabledLocalSyncAdapter.
 * To enable cloud sync in a self-hosted APK build, inject a FirebaseAuth + Firestore
 * implementation that uses last-write-wins by ISO `updatedAt`.
 */
export interface CloudSyncAdapter {
  readonly id: string;
  readonly isConfigured: boolean;
  readonly displayName: string;
  syncAll(
    localEntries: Record<string, DayEntry>,
    localSettings: AppSettings
  ): Promise<SyncResult>;
  pushEntries(entries: DayEntry[]): Promise<boolean>;
}

/**
 * Default zero-dependency adapter when Firebase is not configured.
 * Guarantees the app operates offline-first with zero errors or fake states.
 */
class DisabledLocalSyncAdapter implements CloudSyncAdapter {
  readonly id = 'local-only';
  readonly isConfigured = false;
  readonly displayName = 'Local-only storage';

  async syncAll(): Promise<SyncResult> {
    return {
      synced: false,
      reason: 'Cloud sync is not configured in this build. Data stays on this device.',
    };
  }

  async pushEntries(): Promise<boolean> {
    return false;
  }
}

/**
 * Optional Firebase Firestore sync adapter blueprint.
 * Supply real Firebase Auth/Firestore client functions in a Capacitor fork
 * if cross-device sync is desired. Uses deterministic last-write-wins merging.
 */
export interface FirebaseBridgeConfig {
  getCurrentUserId: () => string | null;
  fetchEntries: (userId: string) => Promise<Record<string, DayEntry>>;
  writeEntries: (userId: string, entries: DayEntry[]) => Promise<void>;
  fetchSettings: (userId: string) => Promise<AppSettings | null>;
  writeSettings: (userId: string, settings: AppSettings) => Promise<void>;
}

export function createFirebaseSyncAdapter(bridge: FirebaseBridgeConfig): CloudSyncAdapter {
  return {
    id: 'firebase-firestore',
    isConfigured: true,
    displayName: 'Firebase Cloud Sync',
    async syncAll(localEntries, localSettings) {
      const uid = bridge.getCurrentUserId();
      if (!uid) {
        return { synced: false, reason: 'Sign in required for cloud sync.' };
      }

      const [remoteEntries, remoteSettings] = await Promise.all([
        bridge.fetchEntries(uid),
        bridge.fetchSettings(uid),
      ]);

      const merged = mergeEntriesLastWriteWins(localEntries, remoteEntries);

      // Push any entries where local is newer or absent remotely
      const toPush: DayEntry[] = [];
      for (const [dateKey, entry] of Object.entries(merged)) {
        const remote = remoteEntries[dateKey];
        const remoteTs = remote ? Date.parse(remote.updatedAt) || 0 : -1;
        const localTs = Date.parse(entry.updatedAt) || 0;
        if (!remote || localTs > remoteTs) {
          toPush.push(entry);
        }
      }

      if (toPush.length > 0) {
        await bridge.writeEntries(uid, toPush);
      }

      let winnerSettings = localSettings;
      if (remoteSettings) {
        const rTs = Date.parse(remoteSettings.updatedAt) || 0;
        const lTs = Date.parse(localSettings.updatedAt) || 0;
        if (rTs > lTs) {
          winnerSettings = remoteSettings;
        } else if (lTs > rTs) {
          await bridge.writeSettings(uid, localSettings);
        }
      } else {
        await bridge.writeSettings(uid, localSettings);
      }

      return {
        synced: true,
        mergedEntries: merged,
        remoteSettings: winnerSettings,
      };
    },
    async pushEntries(entries) {
      const uid = bridge.getCurrentUserId();
      if (!uid || entries.length === 0) return false;
      await bridge.writeEntries(uid, entries);
      return true;
    },
  };
}

let activeAdapter: CloudSyncAdapter = new DisabledLocalSyncAdapter();

export function getCloudSyncAdapter(): CloudSyncAdapter {
  return activeAdapter;
}

export function registerCloudSyncAdapter(adapter: CloudSyncAdapter): void {
  activeAdapter = adapter;
}
