import { useState, useEffect, useCallback, useMemo } from 'react';
import { Activity, ActivityFilter } from '../types/activity';
import { activityService } from '../services/activityService';
import { getWeeklyStats, WeeklyStats } from '../utils/calculations';

export function useActivities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ActivityFilter>({
    workoutType: 'all',
    searchQuery: '',
    sortBy: 'date_desc',
    dateRange: 'all',
  });

  const loadActivities = useCallback(async () => {
    try {
      setLoading(true);
      const data = await activityService.getActivities();
      setActivities(data);
    } catch (e) {
      console.error('Failed to load activities', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const addActivity = async (item: Omit<Activity, 'id' | 'createdAt' | 'updatedAt'>) => {
    const created = await activityService.createActivity(item);
    setActivities((prev) => [created, ...prev]);
    return created;
  };

  const updateActivity = async (id: string, updates: Partial<Omit<Activity, 'id' | 'createdAt'>>) => {
    const updated = await activityService.updateActivity(id, updates);
    setActivities((prev) => prev.map((a) => (a.id === id ? updated : a)));
    return updated;
  };

  const deleteActivity = async (id: string) => {
    const success = await activityService.deleteActivity(id);
    if (success) {
      setActivities((prev) => prev.filter((a) => a.id !== id));
    }
    return success;
  };

  // Filtered & sorted activities
  const filteredActivities = useMemo(() => {
    let result = [...activities];

    // Workout type filter
    if (filter.workoutType && filter.workoutType !== 'all') {
      result = result.filter((a) => a.workoutType === filter.workoutType);
    }

    // Search query
    if (filter.searchQuery && filter.searchQuery.trim() !== '') {
      const q = filter.searchQuery.toLowerCase();
      result = result.filter(
        (a) =>
          (a.notes && a.notes.toLowerCase().includes(q)) ||
          a.workoutType.toLowerCase().includes(q) ||
          (a.terrain && a.terrain.toLowerCase().includes(q))
      );
    }

    // Date range filter
    if (filter.dateRange && filter.dateRange !== 'all') {
      const now = Date.now();
      const days = filter.dateRange === '7d' ? 7 : filter.dateRange === '30d' ? 30 : 90;
      const cutoff = now - days * 24 * 60 * 60 * 1000;
      result = result.filter((a) => new Date(a.date).getTime() >= cutoff);
    }

    // Sorting
    result.sort((a, b) => {
      if (filter.sortBy === 'date_asc') {
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      }
      if (filter.sortBy === 'distance_desc') {
        return b.distanceKm - a.distanceKm;
      }
      if (filter.sortBy === 'pace_fastest') {
        const paceA = a.durationSeconds / (a.distanceKm || 1);
        const paceB = b.durationSeconds / (b.distanceKm || 1);
        return paceA - paceB;
      }
      // default: date_desc
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

    return result;
  }, [activities, filter]);

  // Weekly stats
  const weeklyStats: WeeklyStats = useMemo(() => {
    return getWeeklyStats(activities);
  }, [activities]);

  return {
    activities,
    filteredActivities,
    loading,
    filter,
    setFilter,
    addActivity,
    updateActivity,
    deleteActivity,
    reload: loadActivities,
    weeklyStats,
  };
}
