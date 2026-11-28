export interface SplitMilestone {
  km: number;
  label: string;
  targetCumulativeSeconds: number;
  targetPaceFormatted: string;
  targetSplitTime: string;
  coachingTip: string;
}

export interface HalfMarathonGoal {
  targetDistanceKm: 21.0975;
  targetTimeSeconds: 6600; // 1:50:00 (110 mins)
  targetPaceSecondsPerKm: number; // ~312.8 sec/km (5:13)
  targetRaceDate?: string;
  
  // Current performance projections
  projectedFinishTimeSeconds?: number;
  projectedPaceSecondsPerKm?: number;
  readinessPercentage: number; // 0-100
  
  // 4 Readiness Pillars
  pillars: {
    enduranceBase: number; // 0-100
    thresholdSpeed: number; // 0-100
    longRunStamina: number; // 0-100
    recoveryConsistency: number; // 0-100
  };
  
  longestRecentRunKm: number;
  avgWeeklyMileageKm: number;
}
