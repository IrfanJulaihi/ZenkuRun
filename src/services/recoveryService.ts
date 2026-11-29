import { RecoveryCheckIn } from '../types/recovery';
import { calculateReadinessScore } from '../utils/calculations';
import { storage, STORAGE_KEYS } from './storage';
import { d1SyncService } from './d1SyncService';

/**
 * Recovery Check-in Service (Supabase-ready Async Interface)
 */
export const recoveryService = {
  async getCheckIns(): Promise<RecoveryCheckIn[]> {
    const data = storage.get<RecoveryCheckIn[]>(STORAGE_KEYS.RECOVERY, []);
    return [...data].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  },

  async getLatestCheckIn(): Promise<RecoveryCheckIn | null> {
    const checkIns = await this.getCheckIns();
    return checkIns[0] || null;
  },

  async getTodayCheckIn(): Promise<RecoveryCheckIn | null> {
    const checkIns = await this.getCheckIns();
    const todayStr = new Date().toISOString().split('T')[0];
    return checkIns.find((c) => c.date === todayStr) || null;
  },

  async saveCheckIn(
    input: Omit<RecoveryCheckIn, 'id' | 'createdAt' | 'readinessScore'>
  ): Promise<RecoveryCheckIn> {
    const list = await this.getCheckIns();
    const readinessScore = calculateReadinessScore({
      sleepHours: input.sleepHours,
      sleepQuality: input.sleepQuality,
      muscleSoreness: input.muscleSoreness,
      energyLevel: input.energyLevel,
      mentalReadiness: input.mentalReadiness,
      sorenessAreasCount: input.sorenessAreas.length,
    });

    const existingIndex = list.findIndex((c) => c.date === input.date);

    if (existingIndex >= 0) {
      // Update existing check-in for the same date
      const updated: RecoveryCheckIn = {
        ...list[existingIndex],
        ...input,
        readinessScore,
      };
      list[existingIndex] = updated;
      storage.set(STORAGE_KEYS.RECOVERY, list);
      d1SyncService.scheduleAutoSync();
      return updated;
    } else {
      // Create new check-in
      const newItem: RecoveryCheckIn = {
        ...input,
        id: crypto.randomUUID ? crypto.randomUUID() : `rec_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        readinessScore,
        createdAt: new Date().toISOString(),
      };
      const updated = [newItem, ...list];
      storage.set(STORAGE_KEYS.RECOVERY, updated);
      d1SyncService.scheduleAutoSync();
      return newItem;
    }
  },

  async deleteCheckIn(id: string): Promise<boolean> {
    const list = await this.getCheckIns();
    const filtered = list.filter((c) => c.id !== id);
    if (filtered.length === list.length) return false;
    storage.set(STORAGE_KEYS.RECOVERY, filtered);
    d1SyncService.scheduleAutoSync();
    return true;
  },
};
