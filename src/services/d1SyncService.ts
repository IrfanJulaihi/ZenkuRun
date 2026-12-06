import { storage, STORAGE_KEYS } from './storage';
import { Activity } from '../types/activity';
import { RecoveryCheckIn } from '../types/recovery';
import { RunningShoe } from '../types/gear';
import { WeeklyPlan } from '../types/planner';

export type SyncState = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export interface SyncResult {
  success: boolean;
  message: string;
  activitiesCount?: number;
  recoveryCount?: number;
  shoesCount?: number;
  timestamp?: string;
}

type SyncListener = (state: SyncState, message?: string) => void;

let autoSyncTimeout: any = null;
let currentSyncState: SyncState = 'idle';
const syncListeners: Set<SyncListener> = new Set();

export const d1SyncService = {
  subscribe(listener: SyncListener): () => void {
    syncListeners.add(listener);
    listener(currentSyncState);
    return () => syncListeners.delete(listener);
  },

  notify(state: SyncState, message?: string) {
    currentSyncState = state;
    syncListeners.forEach((l) => l(state, message));
  },

  getSyncState(): SyncState {
    return currentSyncState;
  },

  getLastSyncTime(): string | null {
    return localStorage.getItem('zenkurun_last_d1_sync');
  },

  /**
   * Triggers a debounced background sync (waits 800ms after last local edit)
   */
  scheduleAutoSync(): void {
    if (!navigator.onLine) {
      this.notify('offline', 'Offline (changes stored locally)');
      return;
    }

    if (autoSyncTimeout) {
      clearTimeout(autoSyncTimeout);
    }

    this.notify('idle', 'Queued for cloud sync...');

    autoSyncTimeout = setTimeout(async () => {
      this.notify('syncing', 'Syncing changes to Cloudflare D1...');
      const res = await this.pushLocalToD1();
      if (res.success) {
        this.notify('synced', `Saved to Cloud (${res.timestamp})`);
        // Reset to idle after 4 seconds
        setTimeout(() => {
          if (currentSyncState === 'synced') {
            this.notify('idle');
          }
        }, 4000);
      } else {
        this.notify('error', res.message);
      }
    }, 800);
  },

  /**
   * Pushes all LocalStorage data to the Cloudflare D1 Database via /api/sync
   */
  async pushLocalToD1(): Promise<SyncResult> {
    const activities = storage.get<Activity[]>(STORAGE_KEYS.ACTIVITIES, []);
    const recovery = storage.get<RecoveryCheckIn[]>(STORAGE_KEYS.RECOVERY, []);
    const shoes = storage.get<RunningShoe[]>(STORAGE_KEYS.SHOES, []);
    const weeklyPlan = storage.get<WeeklyPlan | null>(STORAGE_KEYS.WEEKLY_PLAN, null);

    try {
      const response = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activities,
          recovery,
          shoes,
          weeklyPlan,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}: Failed to sync to D1`);
      }

      const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      localStorage.setItem('zenkurun_last_d1_sync', new Date().toISOString());

      return {
        success: true,
        message: `Synced ${activities.length} runs, ${recovery.length} check-ins, ${shoes.length} shoes to Cloudflare D1 at ${nowStr}`,
        activitiesCount: activities.length,
        recoveryCount: recovery.length,
        shoesCount: shoes.length,
        timestamp: nowStr,
      };
    } catch (err: any) {
      console.warn('Cloudflare D1 push error:', err);
      return {
        success: false,
        message: err.message || 'Could not connect to Cloudflare D1 API.',
      };
    }
  },

  /**
   * Pulls data from Cloudflare D1 Database and merges into LocalStorage
   */
  async pullD1ToLocal(): Promise<SyncResult> {
    try {
      const response = await fetch('/api/sync', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}: Failed to fetch from D1`);
      }

      const cloudData = await response.json();

      // Merge activities (prevent duplicates by ID)
      const localActivities = storage.get<Activity[]>(STORAGE_KEYS.ACTIVITIES, []);
      const localIds = new Set(localActivities.map((a) => a.id));
      const incomingActivities: Activity[] = (cloudData.activities || []).map((db: any) => ({
        id: db.id,
        date: db.date,
        distanceKm: db.distance_km,
        durationSeconds: db.duration_seconds,
        workoutType: db.workout_type,
        location: db.location ?? undefined,
        videoUrl: db.video_url ?? null,
        avgHeartRate: db.avg_heart_rate ?? undefined,
        maxHeartRate: db.max_heart_rate ?? undefined,
        effort: db.effort,
        cadence: db.cadence ?? undefined,
        terrain: db.terrain ?? undefined,
        feeling: db.feeling ?? undefined,
        shoeId: db.shoe_id ?? undefined,
        notes: db.notes ?? undefined,
        createdAt: db.created_at,
        updatedAt: db.updated_at,
      }));

      const mergedActivities = [...localActivities];
      incomingActivities.forEach((inc) => {
        if (!localIds.has(inc.id)) {
          mergedActivities.push(inc);
        }
      });
      storage.set(STORAGE_KEYS.ACTIVITIES, mergedActivities);

      // Merge shoes
      const localShoes = storage.get<RunningShoe[]>(STORAGE_KEYS.SHOES, []);
      const localShoeIds = new Set(localShoes.map((s) => s.id));
      const incomingShoes: RunningShoe[] = (cloudData.shoes || []).map((db: any) => ({
        id: db.id,
        name: db.name,
        brand: db.brand,
        maxMileageKm: db.max_mileage_km,
        initialMileageKm: db.initial_mileage_km,
        currentMileageKm: db.initial_mileage_km,
        isDefault: Boolean(db.is_default),
        isRetired: Boolean(db.is_retired),
        imageUrl: db.image_url ?? undefined,
        purchaseDate: db.purchase_date ?? undefined,
        notes: db.notes ?? undefined,
        createdAt: db.created_at,
        updatedAt: db.updated_at,
      }));

      const mergedShoes = [...localShoes];
      incomingShoes.forEach((inc) => {
        if (!localShoeIds.has(inc.id)) {
          mergedShoes.push(inc);
        }
      });
      storage.set(STORAGE_KEYS.SHOES, mergedShoes);

      // Merge recovery
      const localRecovery = storage.get<RecoveryCheckIn[]>(STORAGE_KEYS.RECOVERY, []);
      const localRecDates = new Set(localRecovery.map((r) => r.date));
      const incomingRecovery: RecoveryCheckIn[] = (cloudData.recovery || []).map((db: any) => ({
        id: db.id,
        date: db.date,
        sleepHours: db.sleep_hours,
        sleepQuality: db.sleep_quality,
        muscleSoreness: db.muscle_soreness,
        sorenessAreas: typeof db.soreness_areas === 'string' ? JSON.parse(db.soreness_areas || '[]') : db.soreness_areas || [],
        energyLevel: db.energy_level,
        mentalReadiness: db.mental_readiness,
        restingHeartRate: db.resting_heart_rate ?? undefined,
        readinessScore: db.readiness_score,
        notes: db.notes ?? undefined,
        createdAt: db.created_at,
      }));

      const mergedRecovery = [...localRecovery];
      incomingRecovery.forEach((inc) => {
        if (!localRecDates.has(inc.date)) {
          mergedRecovery.push(inc);
        }
      });
      storage.set(STORAGE_KEYS.RECOVERY, mergedRecovery);

      // Weekly plan
      if (cloudData.weeklyPlan) {
        const dbPlan = cloudData.weeklyPlan;
        const incomingPlan: WeeklyPlan = {
          id: dbPlan.id,
          weekStartDate: dbPlan.week_start_date,
          name: dbPlan.name,
          focus: dbPlan.focus,
          workouts: typeof dbPlan.workouts === 'string' ? JSON.parse(dbPlan.workouts || '[]') : dbPlan.workouts || [],
        };
        storage.set(STORAGE_KEYS.WEEKLY_PLAN, incomingPlan);
      }

      const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      localStorage.setItem('zenkurun_last_d1_sync', new Date().toISOString());

      return {
        success: true,
        message: `Restored ${incomingActivities.length} runs, ${incomingRecovery.length} check-ins, ${incomingShoes.length} shoes from Cloudflare D1`,
        activitiesCount: incomingActivities.length,
        recoveryCount: incomingRecovery.length,
        shoesCount: incomingShoes.length,
        timestamp: nowStr,
      };
    } catch (err: any) {
      console.warn('Cloudflare D1 pull error:', err);
      return {
        success: false,
        message: err.message || 'Could not fetch from Cloudflare D1 API.',
      };
    }
  },
};
