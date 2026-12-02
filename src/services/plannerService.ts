import type { Activity } from '../types/activity';
import { PlannedWorkout, WeeklyPlan } from '../types/planner';
import { DEFAULT_HM_PLAN_WORKOUTS } from '../utils/constants';
import { storage, STORAGE_KEYS } from './storage';
import { d1SyncService } from './d1SyncService';

/**
 * Returns the Monday of current week formatted as YYYY-MM-DD
 */
export function getCurrentWeekMonday(d = new Date()): string {
  const day = d.getDay();
  const diff = (day + 6) % 7; // Monday is index 0
  const monday = new Date(d);
  monday.setDate(d.getDate() - diff);
  return monday.toISOString().split('T')[0];
}

function getRunsThisWeek(activities: Activity[], date: Date): Activity[] {
  const monday = new Date(date);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const nextMonday = new Date(monday);
  nextMonday.setDate(nextMonday.getDate() + 7);

  return activities.filter(({ date: value }) => {
    const runDate = new Date(value);
    return runDate >= monday && runDate < nextMonday;
  });
}

export function getLatestRunsByDay(activities: Activity[], date = new Date()): Map<number, Activity> {
  const result = new Map<number, Activity>();
  for (const activity of getRunsThisWeek(activities, date)) {
    const runDate = new Date(activity.date);
    const dayIndex = (runDate.getDay() + 6) % 7;
    const previous = result.get(dayIndex);
    if (!previous || runDate.getTime() > Date.parse(previous.date) ||
        (runDate.getTime() === Date.parse(previous.date) && Date.parse(activity.updatedAt) > Date.parse(previous.updatedAt))) {
      result.set(dayIndex, activity);
    }
  }
  return result;
}

const hardWorkoutTypes = new Set(['tempo', 'interval', 'hills', 'race', 'long_run']);

export function reviewTrainingWeek(plan: WeeklyPlan, activities: Activity[], now = new Date()) {
  const runs = getRunsThisWeek(activities, now).filter((run) => Date.parse(run.date) <= now.getTime());
  const loggedByDay = getLatestRunsByDay(runs, now);
  const today = (now.getDay() + 6) % 7;
  const hardRun = runs.find((run) => new Date(run.date).toDateString() === now.toDateString() &&
    (run.effort >= 7 || hardWorkoutTypes.has(run.workoutType)));
  const tomorrow = plan.workouts.find((workout) => workout.dayIndex === today + 1);
  const plannedKm = plan.workouts.reduce((sum, workout) => sum + (workout.targetDistanceKm ?? 0), 0);
  const hasCurrentPlan = plan.weekStartDate === getCurrentWeekMonday(now);
  const adjustment = hasCurrentPlan && hardRun && tomorrow && !tomorrow.isCompleted &&
    !getLatestRunsByDay(activities, now).has(tomorrow.dayIndex) &&
    tomorrow.workoutType !== 'race' && hardWorkoutTypes.has(tomorrow.workoutType)
    ? { planId: plan.id, runId: hardRun.id, workout: tomorrow, plannedKm }
    : null;

  return {
    plannedKm,
    loggedKm: runs.reduce((sum, run) => sum + run.distanceKm, 0),
    completedSessions: plan.workouts.filter((workout) => workout.isCompleted || loggedByDay.has(workout.dayIndex)).length,
    adjustment,
  };
}

export type WeekAdjustment = NonNullable<ReturnType<typeof reviewTrainingWeek>['adjustment']>;

/**
 * Weekly Planner Service
 */
export const plannerService = {
  async getWeeklyPlan(): Promise<WeeklyPlan> {
    const mondayStr = getCurrentWeekMonday();
    const stored = storage.get<WeeklyPlan | null>(STORAGE_KEYS.WEEKLY_PLAN, null);

    // If no plan or plan is from older week, initialize with sub-1:50 HM plan
    if (!stored || stored.weekStartDate !== mondayStr) {
      const initialPlan: WeeklyPlan = {
        id: `plan_${mondayStr}`,
        weekStartDate: mondayStr,
        name: 'Half-Marathon Sub-1:50 Training',
        focus: 'Threshold & Long Run Stamina',
        workouts: DEFAULT_HM_PLAN_WORKOUTS,
      };
      storage.set(STORAGE_KEYS.WEEKLY_PLAN, initialPlan);
      return initialPlan;
    }

    return stored;
  },

  async saveWeeklyPlan(plan: WeeklyPlan): Promise<WeeklyPlan> {
    storage.set(STORAGE_KEYS.WEEKLY_PLAN, plan);
    d1SyncService.scheduleAutoSync();
    return plan;
  },

  async toggleWorkoutCompletion(workoutId: string): Promise<WeeklyPlan> {
    const plan = await this.getWeeklyPlan();
    const updatedWorkouts = plan.workouts.map((w) => {
      if (w.id === workoutId) {
        return { ...w, isCompleted: !w.isCompleted };
      }
      return w;
    });

    const updatedPlan = { ...plan, workouts: updatedWorkouts };
    storage.set(STORAGE_KEYS.WEEKLY_PLAN, updatedPlan);
    d1SyncService.scheduleAutoSync();
    return updatedPlan;
  },

  async updateWorkout(workoutId: string, updates: Partial<PlannedWorkout>): Promise<WeeklyPlan> {
    const plan = await this.getWeeklyPlan();
    const updatedWorkouts = plan.workouts.map((w) => {
      if (w.id === workoutId) {
        return { ...w, ...updates };
      }
      return w;
    });

    const updatedPlan = { ...plan, workouts: updatedWorkouts };
    storage.set(STORAGE_KEYS.WEEKLY_PLAN, updatedPlan);
    d1SyncService.scheduleAutoSync();
    return updatedPlan;
  },

  async applyTodayChange(planId: string, original: PlannedWorkout, updates: Partial<PlannedWorkout>): Promise<WeeklyPlan> {
    const plan = await this.getWeeklyPlan();
    const today = (new Date().getDay() + 6) % 7;
    const workout = plan.workouts.find((entry) => entry.id === original.id);
    const activities = storage.get<Activity[]>(STORAGE_KEYS.ACTIVITIES, []);
    if (getLatestRunsByDay(activities).has(today)) {
      throw new Error('A run is already logged for today. Check the Weekly Planner for your completed workout.');
    }
    if (plan.id !== planId || workout?.dayIndex !== today || workout.isCompleted ||
        JSON.stringify(workout) !== JSON.stringify(original)) {
      throw new Error('Today’s workout changed. Ask Coach for a fresh preview.');
    }
    return this.saveWeeklyPlan({
      ...plan,
      workouts: plan.workouts.map((entry) => entry.id === original.id ? { ...entry, ...updates } : entry),
    });
  },

  async applyWeekAdjustment(expected: WeekAdjustment): Promise<WeeklyPlan> {
    const plan = await this.getWeeklyPlan();
    const activities = storage.get<Activity[]>(STORAGE_KEYS.ACTIVITIES, []);
    const current = reviewTrainingWeek(plan, activities).adjustment;
    if (!current || current.planId !== expected.planId || current.runId !== expected.runId ||
        current.plannedKm !== expected.plannedKm || JSON.stringify(current.workout) !== JSON.stringify(expected.workout)) {
      throw new Error('Your run log or plan changed. Close this review and open it again.');
    }
    return this.saveWeeklyPlan({
      ...plan,
      workouts: plan.workouts.map((workout) => workout.id === current.workout.id ? {
        id: workout.id,
        dayIndex: workout.dayIndex,
        title: 'Rest & Recovery',
        workoutType: 'rest',
        description: 'Take a recovery day after the demanding session you logged.',
        isCompleted: false,
      } : workout),
    });
  },

  async resetToPreset(preset: 'hm_150' | 'base_building' | 'taper_recovery'): Promise<WeeklyPlan> {
    const mondayStr = getCurrentWeekMonday();
    let workouts: PlannedWorkout[] = DEFAULT_HM_PLAN_WORKOUTS;
    let name = 'Half-Marathon Sub-1:50 Training';
    let focus = 'Threshold & Long Run Stamina';

    if (preset === 'base_building') {
      name = 'Aerobic Base Building';
      focus = 'Aerobic Capacity & Injury Prevention';
      workouts = [
        { id: 'bb-1', dayIndex: 0, title: 'Rest & Mobility', workoutType: 'rest', targetHeartRate: '< 110 bpm', targetZone: 'Zone 1 Recovery', description: 'Core and stretching.', isCompleted: false },
        { id: 'bb-2', dayIndex: 1, title: 'Easy Run', workoutType: 'easy', targetDistanceKm: 6, targetDurationMinutes: 38, targetPace: '6:15 /km', targetHeartRate: '135 - 148 bpm (Zone 2)', targetZone: 'Zone 2 Aerobic', description: 'Gentle conversational run.', isCompleted: false },
        { id: 'bb-3', dayIndex: 2, title: 'Easy Run + Strides', workoutType: 'easy', targetDistanceKm: 7, targetDurationMinutes: 44, targetPace: '6:10 /km', targetHeartRate: '138 - 150 bpm', targetZone: 'Zone 2 Aerobic', description: 'Easy base run with 5 x 100m strides.', isCompleted: false },
        { id: 'bb-4', dayIndex: 3, title: 'Cross Train', workoutType: 'cross_train', targetHeartRate: '120 - 135 bpm', targetZone: 'Zone 1-2', description: 'Low-impact cycling or swimming.', isCompleted: false },
        { id: 'bb-5', dayIndex: 4, title: 'Aerobic Hill Sprints', workoutType: 'hills', targetDistanceKm: 5, targetDurationMinutes: 30, targetPace: '5:20 uphill /km', targetHeartRate: '165 - 178 bpm', targetZone: 'Zone 4-5 Power', description: 'Easy warm up with 6 x 30s hill charges.', isCompleted: false },
        { id: 'bb-6', dayIndex: 5, title: 'Active Recovery', workoutType: 'recovery', targetDistanceKm: 4, targetDurationMinutes: 26, targetPace: '6:30 /km', targetHeartRate: '< 130 bpm', targetZone: 'Zone 1 Flush', description: 'Super light recovery run.', isCompleted: false },
        { id: 'bb-7', dayIndex: 6, title: 'Steady Long Run', workoutType: 'long_run', targetDistanceKm: 12, targetDurationMinutes: 75, targetPace: '6:15 /km', targetHeartRate: '138 - 152 bpm (Zone 2)', targetZone: 'Zone 2 Base', description: 'Continuous steady aerobic volume.', isCompleted: false },
      ];
    } else if (preset === 'taper_recovery') {
      name = 'Race Week Taper & Recovery';
      focus = 'Muscle Freshness & Race Day Peaking';
      workouts = [
        { id: 'tr-1', dayIndex: 0, title: 'Complete Rest', workoutType: 'rest', targetHeartRate: '< 100 bpm', targetZone: 'Rest', description: 'Sleep and hydration focus.', isCompleted: false },
        { id: 'tr-2', dayIndex: 1, title: 'Shakeout Run', workoutType: 'easy', targetDistanceKm: 5, targetDurationMinutes: 30, targetPace: '6:00 /km', targetHeartRate: '130 - 142 bpm (Zone 2)', targetZone: 'Zone 2', description: 'Maintain leg turnover without fatigue.', isCompleted: false },
        { id: 'tr-3', dayIndex: 2, title: 'Tune-up Strides', workoutType: 'easy', targetDistanceKm: 4, targetDurationMinutes: 24, targetPace: '5:45 /km', targetHeartRate: '135 - 155 bpm', targetZone: 'Zone 2-3', description: 'Easy run with 4 relaxed race-pace strides.', isCompleted: false },
        { id: 'tr-4', dayIndex: 3, title: 'Rest & Stretch', workoutType: 'rest', targetHeartRate: '< 100 bpm', targetZone: 'Rest', description: 'Legs up, carbohydrate loading.', isCompleted: false },
        { id: 'tr-5', dayIndex: 4, title: 'Pre-Race Activation', workoutType: 'recovery', targetDistanceKm: 3, targetDurationMinutes: 18, targetPace: '6:00 /km', targetHeartRate: '< 135 bpm', targetZone: 'Zone 1-2', description: 'Loosen up legs and check race gear.', isCompleted: false },
        { id: 'tr-6', dayIndex: 5, title: 'Rest & Mental Prep', workoutType: 'rest', description: 'Review pacing strategy (5:13 /km).', isCompleted: false },
        { id: 'tr-7', dayIndex: 6, title: 'RACE DAY: Half-Marathon 21.1K', workoutType: 'race', targetDistanceKm: 21.1, targetDurationMinutes: 110, targetPace: '5:13 /km', description: 'Sub-1:50 Target! Execute the 5:13/km pacing gameplan.', isCompleted: false },
      ];
    }

    const newPlan: WeeklyPlan = {
      id: `plan_${mondayStr}`,
      weekStartDate: mondayStr,
      name,
      focus,
      workouts,
    };
    storage.set(STORAGE_KEYS.WEEKLY_PLAN, newPlan);
    return newPlan;
  },
};
