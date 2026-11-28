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

  set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Error saving to localStorage key "${key}":`, error);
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
      exportedAt: new Date().toISOString(),
      app: 'ZenkuRun by ZenKuDoZ',
    };
    return JSON.stringify(data, null, 2);
  },

  importData(jsonString: string): boolean {
    try {
      const parsed = JSON.parse(jsonString);
      if (Array.isArray(parsed.activities)) {
        storage.set(STORAGE_KEYS.ACTIVITIES, parsed.activities);
      }
      if (Array.isArray(parsed.recovery)) {
        storage.set(STORAGE_KEYS.RECOVERY, parsed.recovery);
      }
      if (Array.isArray(parsed.shoes)) {
        storage.set(STORAGE_KEYS.SHOES, parsed.shoes);
      }
      if (parsed.weeklyPlan) {
        storage.set(STORAGE_KEYS.WEEKLY_PLAN, parsed.weeklyPlan);
      }
      if (parsed.goalSettings) {
        storage.set(STORAGE_KEYS.GOAL_SETTINGS, parsed.goalSettings);
      }
      return true;
    } catch (e) {
      console.error('Failed to import backup data:', e);
      return false;
    }
  },
};

export { STORAGE_KEYS };
