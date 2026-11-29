import { RunningShoe, ShoeFormData } from '../types/gear';
import { Activity } from '../types/activity';
import { storage, STORAGE_KEYS } from './storage';
import { d1SyncService } from './d1SyncService';

export const shoeService = {
  async getShoes(): Promise<RunningShoe[]> {
    const data = storage.get<RunningShoe[]>(STORAGE_KEYS.SHOES, []);
    return data;
  },

  async getShoeById(id: string): Promise<RunningShoe | null> {
    const shoes = await this.getShoes();
    return shoes.find((s) => s.id === id) || null;
  },

  /**
   * Calculates actual cumulative mileage for each shoe dynamically from logged activities
   */
  calculateShoeMileages(shoes: RunningShoe[], activities: Activity[]): RunningShoe[] {
    return shoes.map((shoe) => {
      const loggedKm = activities
        .filter((a) => a.shoeId === shoe.id)
        .reduce((sum, a) => sum + a.distanceKm, 0);

      const totalKm = parseFloat((shoe.initialMileageKm + loggedKm).toFixed(1));
      return {
        ...shoe,
        currentMileageKm: totalKm,
      };
    });
  },

  async createShoe(input: ShoeFormData): Promise<RunningShoe> {
    const list = await this.getShoes();

    // If marked as default, unmark others
    if (input.isDefault) {
      list.forEach((s) => (s.isDefault = false));
    }

    const newShoe: RunningShoe = {
      id: crypto.randomUUID ? crypto.randomUUID() : `shoe_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: input.name,
      brand: input.brand,
      maxMileageKm: input.maxMileageKm || 650,
      initialMileageKm: input.initialMileageKm || 0,
      currentMileageKm: input.initialMileageKm || 0,
      purchaseDate: input.purchaseDate || undefined,
      isDefault: input.isDefault,
      isRetired: false,
      imageUrl: input.imageUrl || undefined,
      notes: input.notes.trim() || undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updated = [newShoe, ...list];
    storage.set(STORAGE_KEYS.SHOES, updated);
    d1SyncService.scheduleAutoSync();
    return newShoe;
  },

  async updateShoe(id: string, updates: Partial<Omit<RunningShoe, 'id' | 'createdAt'>>): Promise<RunningShoe> {
    const list = await this.getShoes();
    const index = list.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new Error(`Shoe with id ${id} not found`);
    }

    if (updates.isDefault) {
      list.forEach((s) => {
        if (s.id !== id) s.isDefault = false;
      });
    }

    const updatedShoe: RunningShoe = {
      ...list[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    list[index] = updatedShoe;
    storage.set(STORAGE_KEYS.SHOES, list);
    d1SyncService.scheduleAutoSync();
    return updatedShoe;
  },

  async deleteShoe(id: string): Promise<boolean> {
    const list = await this.getShoes();
    const filtered = list.filter((s) => s.id !== id);
    if (filtered.length === list.length) return false;
    storage.set(STORAGE_KEYS.SHOES, filtered);
    d1SyncService.scheduleAutoSync();
    return true;
  },
};
