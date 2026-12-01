import { Activity, WorkoutType } from './activity';

export type PlanWorkoutType = WorkoutType | 'rest' | 'cross_train';

export interface PlannedWorkout {
  id: string;
  dayIndex: number; // 0 = Mon, 1 = Tue, 2 = Wed, 3 = Thu, 4 = Fri, 5 = Sat, 6 = Sun
  title: string;
  workoutType: PlanWorkoutType;
  targetDistanceKm?: number;
  targetDurationMinutes?: number;
  targetPace?: string; // e.g. "5:13 /km"
  targetHeartRate?: string; // e.g. "Zone 2 (135 - 148 bpm)" or "< 130 bpm"
  targetZone?: string; // e.g. "Zone 2 - Aerobic", "Zone 4 - Threshold"
  description: string;
  isCompleted: boolean;
  completedActivityId?: string;
}

export interface CalendarWorkout extends PlannedWorkout {
  loggedRun?: Activity;
}

export interface CalendarPlan extends WeeklyPlan {
  workouts: CalendarWorkout[];
}

export interface WeeklyPlan {
  id: string;
  weekStartDate: string; // ISO date of Monday
  name: string;
  workouts: PlannedWorkout[];
  focus: string; // e.g. "Sub-1:50 Half-Marathon Peak Week"
}
