import { useState, useEffect, useCallback, useMemo } from 'react';
import { RunningShoe, ShoeFormData } from '../types/gear';
import { Activity } from '../types/activity';
import { shoeService } from '../services/shoeService';

export function useShoes(activities: Activity[]) {
  const [rawShoes, setRawShoes] = useState<RunningShoe[]>([]);
  const [loading, setLoading] = useState(true);

  const loadShoes = useCallback(async () => {
    try {
      setLoading(true);
      const data = await shoeService.getShoes();
      setRawShoes(data);
    } catch (e) {
      console.error('Failed to load shoes', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadShoes();
  }, [loadShoes]);

  // Compute live cumulative mileage based on activities
  const shoes = useMemo(() => {
    return shoeService.calculateShoeMileages(rawShoes, activities);
  }, [rawShoes, activities]);

  const defaultShoe = useMemo(() => {
    return shoes.find((s) => s.isDefault && !s.isRetired) || shoes.find((s) => !s.isRetired) || null;
  }, [shoes]);

  const addShoe = async (data: ShoeFormData) => {
    const created = await shoeService.createShoe(data);
    await loadShoes();
    return created;
  };

  const updateShoe = async (id: string, updates: Partial<Omit<RunningShoe, 'id' | 'createdAt'>>) => {
    const updated = await shoeService.updateShoe(id, updates);
    await loadShoes();
    return updated;
  };

  const toggleRetireShoe = async (id: string) => {
    const shoe = rawShoes.find((s) => s.id === id);
    if (!shoe) return;
    await shoeService.updateShoe(id, { isRetired: !shoe.isRetired });
    await loadShoes();
  };

  const setDefaultShoe = async (id: string) => {
    await shoeService.updateShoe(id, { isDefault: true });
    await loadShoes();
  };

  const deleteShoe = async (id: string) => {
    const success = await shoeService.deleteShoe(id);
    if (success) {
      await loadShoes();
    }
    return success;
  };

  return {
    shoes,
    defaultShoe,
    loading,
    addShoe,
    updateShoe,
    toggleRetireShoe,
    setDefaultShoe,
    deleteShoe,
    reload: loadShoes,
  };
}
