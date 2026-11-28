import { useState, useEffect, useCallback } from 'react';
import { RecoveryCheckIn } from '../types/recovery';
import { recoveryService } from '../services/recoveryService';

export function useRecovery() {
  const [checkIns, setCheckIns] = useState<RecoveryCheckIn[]>([]);
  const [todayCheckIn, setTodayCheckIn] = useState<RecoveryCheckIn | null>(null);
  const [latestCheckIn, setLatestCheckIn] = useState<RecoveryCheckIn | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const list = await recoveryService.getCheckIns();
      const today = await recoveryService.getTodayCheckIn();
      setCheckIns(list);
      setTodayCheckIn(today);
      setLatestCheckIn(list[0] || null);
    } catch (e) {
      console.error('Failed to load recovery check-ins', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const saveCheckIn = async (
    data: Omit<RecoveryCheckIn, 'id' | 'createdAt' | 'readinessScore'>
  ) => {
    const saved = await recoveryService.saveCheckIn(data);
    await loadData();
    return saved;
  };

  const deleteCheckIn = async (id: string) => {
    const success = await recoveryService.deleteCheckIn(id);
    if (success) {
      await loadData();
    }
    return success;
  };

  return {
    checkIns,
    todayCheckIn,
    latestCheckIn,
    loading,
    saveCheckIn,
    deleteCheckIn,
    reload: loadData,
  };
}
