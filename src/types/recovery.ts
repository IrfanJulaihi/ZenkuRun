export type SorenessArea =
  | 'calves'
  | 'hamstrings'
  | 'quads'
  | 'glutes'
  | 'shins_ankles'
  | 'lower_back'
  | 'hips'
  | 'feet'
  | 'none';

export interface RecoveryCheckIn {
  id: string;
  date: string; // YYYY-MM-DD
  sleepHours: number;
  sleepQuality: number; // 1 - 5 stars
  muscleSoreness: number; // 1 - 10 (1 = completely fresh, 10 = extreme soreness)
  sorenessAreas: SorenessArea[];
  energyLevel: number; // 1 - 10
  mentalReadiness: number; // 1 - 10
  restingHeartRate?: number; // bpm
  readinessScore: number; // calculated 0 - 100
  notes?: string;
  createdAt: string;
}

export interface RecoveryFormData {
  date: string;
  sleepHours: number;
  sleepQuality: number;
  muscleSoreness: number;
  sorenessAreas: SorenessArea[];
  energyLevel: number;
  mentalReadiness: number;
  restingHeartRate: string;
  notes: string;
}
