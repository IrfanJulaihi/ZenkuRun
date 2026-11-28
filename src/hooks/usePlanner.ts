import { useState, useEffect, useCallback } from 'react';
import { PlannedWorkout, WeeklyPlan } from '../types/planner';
import { plannerService } from '../services/plannerService';

export function usePlanner() {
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

  return {
    plan,
    loading,
    toggleComplete,
    updateWorkout,
    resetPreset,
    reload: loadPlan,
  };
}
