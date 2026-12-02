import { useState, useEffect, useCallback, useMemo } from 'react';
import { PlannedWorkout, WeeklyPlan } from '../types/planner';
import type { Activity } from '../types/activity';
import { getCurrentWeekMonday, getLatestRunsByDay, plannerService } from '../services/plannerService';

export function usePlanner(activities: Activity[]) {
  const [plan, setPlan] = useState<WeeklyPlan | null>(null);
  const [loading, setLoading] = useState(true);

  const loadPlan = useCallback(async () => {
    try {
      setLoading(true);
      const currentPlan = await plannerService.getWeeklyPlan();
      setPlan(currentPlan);
    } catch (e) {
      console.error('Failed to load weekly plan', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlan();
  }, [loadPlan]);

  const toggleComplete = async (workoutId: string) => {
    const updated = await plannerService.toggleWorkoutCompletion(workoutId);
    setPlan(updated);
  };

  const updateWorkout = async (workoutId: string, updates: Partial<PlannedWorkout>) => {
    const updated = await plannerService.updateWorkout(workoutId, updates);
    setPlan(updated);
  };

  const resetPreset = async (preset: 'hm_150' | 'base_building' | 'taper_recovery') => {
    const updated = await plannerService.resetToPreset(preset);
    setPlan(updated);
  };

  const applyTodayChange: typeof plannerService.applyTodayChange = async (...args) => {
    const updated = await plannerService.applyTodayChange(...args);
    setPlan(updated);
    return updated;
  };

  const applyWeekAdjustment: typeof plannerService.applyWeekAdjustment = async (adjustment) => {
    const updated = await plannerService.applyWeekAdjustment(adjustment);
    setPlan(updated);
    return updated;
  };

  const calendarPlan = useMemo(() => {
    if (!plan || plan.weekStartDate !== getCurrentWeekMonday()) return plan;

    const runs = getLatestRunsByDay(activities);
    return {
      ...plan,
      workouts: plan.workouts.map((workout) => {
        const run = runs.get(workout.dayIndex);
        return run
          ? { ...workout, isCompleted: true, completedActivityId: run.id, loggedRun: run }
          : workout;
      }),
    };
  }, [activities, plan]);

  return {
    applyTodayChange,
    applyWeekAdjustment,
    plan: calendarPlan,
    loading,
    toggleComplete,
    updateWorkout,
    resetPreset,
    reload: loadPlan,
  };
}
