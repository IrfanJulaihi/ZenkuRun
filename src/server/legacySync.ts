import { recordKey, type SyncValue } from '../sync/protocol';

function array(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : null;
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

export function legacyRecords(cloudData: { activities: any[]; recovery: any[]; shoes: any[]; weeklyPlan: any }) {
  const activities = (cloudData.activities || []).map((db: any) => ({
    id: db.id,
    date: db.date,
    distanceKm: db.distance_km,
    durationSeconds: db.duration_seconds,
    workoutType: db.workout_type,
    location: db.location ?? undefined,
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
  const shoes = (cloudData.shoes || []).map((db: any) => ({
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
  const recovery = (cloudData.recovery || []).map((db: any) => ({
    id: db.id,
    date: db.date,
    sleepHours: db.sleep_hours,
    sleepQuality: db.sleep_quality,
    muscleSoreness: db.muscle_soreness,
    sorenessAreas: array(db.soreness_areas),
    energyLevel: db.energy_level,
    mentalReadiness: db.mental_readiness,
    restingHeartRate: db.resting_heart_rate ?? undefined,
    readinessScore: db.readiness_score,
    notes: db.notes ?? undefined,
    createdAt: db.created_at,
  }));

  const result: [string, SyncValue][] = [];
  for (const [kind, values] of [['activities', activities], ['shoes', shoes], ['recovery', recovery]] as const) {
    for (const value of values) {
      const key = recordKey(kind, value);
      if (key) result.push([key, value]);
    }
  }
  const plan = cloudData.weeklyPlan;
  if (plan) result.push(['weeklyPlan', {
    id: plan.id, weekStartDate: plan.week_start_date, name: plan.name, focus: plan.focus, workouts: array(plan.workouts),
  }]);
  return result;
}
