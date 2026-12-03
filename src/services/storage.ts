/**
 * Local Storage Persistence Layer with Supabase & Cloudflare D1 ready signatures
 */

const STORAGE_KEYS = {
  ACTIVITIES: 'zenkurun_activities_v1',
  RECOVERY: 'zenkurun_recovery_v1',
  WEEKLY_PLAN: 'zenkurun_weekly_plan_v1',
  SHOES: 'zenkurun_shoes_v1',
  USER_PROFILE: 'zenkurun_profile_v1',
  GOAL_SETTINGS: 'zenkurun_goal_v1',
  SYNC_CONFLICTS: 'zenkurun_sync_conflicts_v2',
};

export const storage = {
  get<T>(key: string, defaultValue: T): T {
    try {
      const item = localStorage.getItem(key);
      if (item === null) return defaultValue;
      return JSON.parse(item);
    } catch (error) {
      console.warn(`Error reading localStorage key "${key}":`, error);
      return defaultValue;
    }
  },

  set<T>(key: string, value: T, notify = true): boolean {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      if (notify && key !== STORAGE_KEYS.SYNC_CONFLICTS && Object.values(STORAGE_KEYS).includes(key)) {
        window.dispatchEvent(new Event('zenkurun-local-change'));
      }
      return true;
    } catch (error) {
      console.error(`Error saving to localStorage key "${key}":`, error);
      return false;
    }
  },

  remove(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error(`Error removing localStorage key "${key}":`, error);
    }
  },

  clearAll(): void {
    try {
      Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
    } catch (error) {
      console.error('Error clearing app storage:', error);
    }
  },

  exportData(): string {
    const data = {
      activities: storage.get(STORAGE_KEYS.ACTIVITIES, []),
      recovery: storage.get(STORAGE_KEYS.RECOVERY, []),
      shoes: storage.get(STORAGE_KEYS.SHOES, []),
      weeklyPlan: storage.get(STORAGE_KEYS.WEEKLY_PLAN, null),
      goalSettings: storage.get(STORAGE_KEYS.GOAL_SETTINGS, null),
      syncConflicts: storage.get(STORAGE_KEYS.SYNC_CONFLICTS, []),
      exportedAt: new Date().toISOString(),
      app: 'ZenkuRun by ZenKuDoZ',
    };
    return JSON.stringify(data, null, 2);
  },

  importData(jsonString: string): boolean {
    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed || typeof parsed !== 'object' ||
          ![parsed.activities, parsed.recovery, parsed.shoes].some(Array.isArray)) return false;
      const importMissing = (key: string, incoming: unknown, identity: string) => {
        if (!Array.isArray(incoming)) return true;
        const local = storage.get<Record<string, unknown>[]>(key, []);
        const ids = new Set(local.map(row => row[identity]));
        const added = incoming.filter(row => {
          if (!row || typeof row[identity] !== 'string' || ids.has(row[identity])) return false;
          ids.add(row[identity]); return true;
        });
        return !added.length || storage.set(key, [...local, ...added]);
      };
      // Manual file backups are a recovery path, not a whole-cloud replacement operation.
      if (!importMissing(STORAGE_KEYS.ACTIVITIES, parsed.activities, 'id') ||
          !importMissing(STORAGE_KEYS.RECOVERY, parsed.recovery, 'date') ||
          !importMissing(STORAGE_KEYS.SHOES, parsed.shoes, 'id')) return false;
      if (parsed.weeklyPlan && !storage.get(STORAGE_KEYS.WEEKLY_PLAN, null) &&
          !storage.set(STORAGE_KEYS.WEEKLY_PLAN, parsed.weeklyPlan)) return false;
      if (parsed.goalSettings && !storage.get(STORAGE_KEYS.GOAL_SETTINGS, null) &&
          !storage.set(STORAGE_KEYS.GOAL_SETTINGS, parsed.goalSettings)) return false;
      return true;
    } catch (e) {
      console.error('Failed to import backup data:', e);
      return false;
    }
  },
};

export { STORAGE_KEYS };
