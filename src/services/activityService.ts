import { Activity } from '../types/activity';
import { storage, STORAGE_KEYS } from './storage';
import { d1SyncService } from './d1SyncService';

/**
 * Activity Data Service (Supabase-ready Async Interface)
 * Currently backed by LocalStorage with zero initial fabricated data.
 */
export const activityService = {
  async getActivities(): Promise<Activity[]> {
    const data = storage.get<Activity[]>(STORAGE_KEYS.ACTIVITIES, []);
    // Sort descending by date
    return [...data].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  },

  async getActivityById(id: string): Promise<Activity | null> {
    const list = await this.getActivities();
    return list.find((a) => a.id === id) || null;
  },

  async createActivity(activity: Omit<Activity, 'id' | 'createdAt' | 'updatedAt'>): Promise<Activity> {
    const list = await this.getActivities();
    const newActivity: Activity = {
      ...activity,
      id: crypto.randomUUID ? crypto.randomUUID() : `act_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updated = [newActivity, ...list];
    storage.set(STORAGE_KEYS.ACTIVITIES, updated);
    d1SyncService.scheduleAutoSync();
    return newActivity;
  },

  async updateActivity(id: string, updates: Partial<Omit<Activity, 'id' | 'createdAt'>>): Promise<Activity> {
    const list = await this.getActivities();
    const index = list.findIndex((a) => a.id === id);
    if (index === -1) {
      throw new Error(`Activity ${id} not found`);
    }

    const updatedItem: Activity = {
      ...list[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    list[index] = updatedItem;
    storage.set(STORAGE_KEYS.ACTIVITIES, list);
    d1SyncService.scheduleAutoSync();
    return updatedItem;
  },

  async deleteActivity(id: string): Promise<boolean> {
    const list = await this.getActivities();
    const filtered = list.filter((a) => a.id !== id);
    if (filtered.length === list.length) return false;
    storage.set(STORAGE_KEYS.ACTIVITIES, filtered);
    d1SyncService.scheduleAutoSync();
    return true;
  },
};
