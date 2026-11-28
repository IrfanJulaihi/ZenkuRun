import { Activity } from './activity';
import { RecoveryCheckIn } from './recovery';
import { WeeklyPlan } from './planner';

/**
 * Supabase-ready Database Schema representation.
 * When switching from LocalStorage to Supabase:
 * 1. Create tables using the SQL schema provided in supabaseClient.ts
 * 2. Point storage adapters to supabase.from('activities')...
 */

export interface DbActivity {
  id: string;
  user_id?: string;
  date: string;
  distance_km: number;
  duration_seconds: number;
  workout_type: string;
  avg_heart_rate: number | null;
  max_heart_rate: number | null;
  effort: number;
  cadence: number | null;
  terrain: string | null;
  feeling: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbRecoveryCheckIn {
  id: string;
  user_id?: string;
  date: string;
  sleep_hours: number;
  sleep_quality: number;
  muscle_soreness: number;
  soreness_areas: string[];
  energy_level: number;
  mental_readiness: number;
  resting_heart_rate: number | null;
  readiness_score: number;
  notes: string | null;
  created_at: string;
}

export interface DbWeeklyPlan {
  id: string;
  user_id?: string;
  week_start_date: string;
  name: string;
  focus: string;
  workouts: string; // JSON stringified PlannedWorkout[]
  created_at: string;
  updated_at: string;
}

// Data Mappers between Local Domain Model and Supabase Database Model
export function toDbActivity(activity: Activity, userId?: string): DbActivity {
  return {
    id: activity.id,
    user_id: userId,
    date: activity.date,
    distance_km: activity.distanceKm,
    duration_seconds: activity.durationSeconds,
    workout_type: activity.workoutType,
    avg_heart_rate: activity.avgHeartRate ?? null,
    max_heart_rate: activity.maxHeartRate ?? null,
    effort: activity.effort,
    cadence: activity.cadence ?? null,
    terrain: activity.terrain ?? null,
    feeling: activity.feeling ?? null,
    notes: activity.notes ?? null,
    created_at: activity.createdAt,
    updated_at: activity.updatedAt,
  };
}

export function fromDbActivity(db: DbActivity): Activity {
  return {
    id: db.id,
    date: db.date,
    distanceKm: db.distance_km,
    durationSeconds: db.duration_seconds,
    workoutType: db.workout_type as any,
    avgHeartRate: db.avg_heart_rate ?? undefined,
    maxHeartRate: db.max_heart_rate ?? undefined,
    effort: db.effort,
    cadence: db.cadence ?? undefined,
    terrain: db.terrain as any ?? undefined,
    feeling: db.feeling as any ?? undefined,
    notes: db.notes ?? undefined,
    createdAt: db.created_at,
    updatedAt: db.updated_at,
  };
}

export function toDbRecovery(rec: RecoveryCheckIn, userId?: string): DbRecoveryCheckIn {
  return {
    id: rec.id,
    user_id: userId,
    date: rec.date,
    sleep_hours: rec.sleepHours,
    sleep_quality: rec.sleepQuality,
    muscle_soreness: rec.muscleSoreness,
    soreness_areas: rec.sorenessAreas,
    energy_level: rec.energyLevel,
    mental_readiness: rec.mentalReadiness,
    resting_heart_rate: rec.restingHeartRate ?? null,
    readiness_score: rec.readinessScore,
    notes: rec.notes ?? null,
    created_at: rec.createdAt,
  };
}

export function fromDbRecovery(db: DbRecoveryCheckIn): RecoveryCheckIn {
  return {
    id: db.id,
    date: db.date,
    sleepHours: db.sleep_hours,
    sleepQuality: db.sleep_quality,
    muscleSoreness: db.muscle_soreness,
    sorenessAreas: (db.soreness_areas || []) as any,
    energyLevel: db.energy_level,
    mentalReadiness: db.mental_readiness,
    restingHeartRate: db.resting_heart_rate ?? undefined,
    readinessScore: db.readiness_score,
    notes: db.notes ?? undefined,
    createdAt: db.created_at,
  };
}
