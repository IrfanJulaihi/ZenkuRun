import { useState, useMemo, useCallback } from 'react';
import { Activity } from '../types/activity';
import { HalfMarathonGoal } from '../types/goal';
import { calculateHalfMarathonGoalStatus } from '../services/goalEngine';
import { storage, STORAGE_KEYS } from '../services/storage';

interface StoredGoalSettings {
  targetRaceDate?: string;
  notes?: string;
}

export function useGoalTracker(activities: Activity[]) {
  const loadGoal = useCallback(() => storage.get<StoredGoalSettings>(STORAGE_KEYS.GOAL_SETTINGS, {
    targetRaceDate: new Date(Date.now() + 8 * 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  }), []);
  const [goalSettings, setGoalSettings] = useState<StoredGoalSettings>(loadGoal);
  const reload = useCallback(() => setGoalSettings(loadGoal()), [loadGoal]);

  const updateRaceDate = (dateStr: string) => {
    const updated = { ...goalSettings, targetRaceDate: dateStr };
    setGoalSettings(updated);
    storage.set(STORAGE_KEYS.GOAL_SETTINGS, updated);
  };

  const goalStatus: HalfMarathonGoal = useMemo(() => {
    return calculateHalfMarathonGoalStatus(activities, goalSettings.targetRaceDate);
  }, [activities, goalSettings.targetRaceDate]);

  // Days remaining until target race
  const daysUntilRace = useMemo(() => {
    if (!goalSettings.targetRaceDate) return null;
    const target = new Date(goalSettings.targetRaceDate).getTime();
    const now = new Date().setHours(0, 0, 0, 0);
    const diff = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
    return diff;
  }, [goalSettings.targetRaceDate]);

  return {
    goalStatus,
    targetRaceDate: goalSettings.targetRaceDate,
    updateRaceDate,
    daysUntilRace,
    reload,
  };
}
