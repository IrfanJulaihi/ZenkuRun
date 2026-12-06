export type WorkoutType =
  | 'easy'
  | 'tempo'
  | 'interval'
  | 'long_run'
  | 'recovery'
  | 'race'
  | 'hills';

export type TerrainType = 'road' | 'trail' | 'track' | 'treadmill';

export type RunFeeling = 'superb' | 'good' | 'neutral' | 'tough' | 'exhausted';

export interface Activity {
  id: string;
  date: string; // ISO string e.g. 2026-11-28T10:00:00Z
  distanceKm: number;
  durationSeconds: number;
  workoutType: WorkoutType;
  location?: string; // e.g. "Park Loop", "Stadium Track", "Home Neighborhood", "Beach Waterfront"
  videoUrl?: string | null;
  avgHeartRate?: number;
  maxHeartRate?: number;
  effort: number; // 1-10 RPE scale
  cadence?: number; // steps per minute
  terrain?: TerrainType;
  feeling?: RunFeeling;
  shoeId?: string; // ID of running shoe used
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityFormData {
  date: string;
  distanceKm: string;
  hours: string;
  minutes: string;
  seconds: string;
  workoutType: WorkoutType;
  location: string;
  videoUrl: string;
  avgHeartRate: string;
  maxHeartRate: string;
  effort: number;
  cadence: string;
  terrain: TerrainType;
  feeling: RunFeeling;
  shoeId: string;
  notes: string;
}

export interface ActivityFilter {
  workoutType?: WorkoutType | 'all';
  searchQuery?: string;
  sortBy?: 'date_desc' | 'date_asc' | 'distance_desc' | 'pace_fastest';
  dateRange?: 'all' | '7d' | '30d' | '90d';
}
