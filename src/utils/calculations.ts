import { Activity } from '../types/activity';
import { RecoveryCheckIn } from '../types/recovery';

export interface WeeklyStats {
  totalDistanceKm: number;
  totalDurationSeconds: number;
  averagePaceSeconds: number;
  averagePaceFormatted: string;
  runCount: number;
  longestRunKm: number;
  avgHeartRate: number;
  streakDays: number;
}

/**
 * Calculates current week's statistics (Monday to Sunday)
 */
export function getWeeklyStats(activities: Activity[], referenceDate: Date = new Date()): WeeklyStats {
  if (!activities || activities.length === 0) {
    return {
      totalDistanceKm: 0,
      totalDurationSeconds: 0,
      averagePaceSeconds: 0,
      averagePaceFormatted: '--:--',
      runCount: 0,
      longestRunKm: 0,
      avgHeartRate: 0,
      streakDays: 0,
    };
  }

  // Determine current week's start (Monday) and end (Sunday)
  const ref = new Date(referenceDate);
  const currentDay = ref.getDay(); // 0 is Sunday, 1 is Monday
  const distanceToMonday = (currentDay + 6) % 7;
  
  const startOfWeek = new Date(ref);
  startOfWeek.setDate(ref.getDate() - distanceToMonday);
  startOfWeek.setHours(0, 0, 0, 0);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 7);

  const weekActivities = activities.filter((act) => {
    const actDate = new Date(act.date);
    return actDate >= startOfWeek && actDate < endOfWeek;
  });

  const totalDistanceKm = weekActivities.reduce((acc, curr) => acc + curr.distanceKm, 0);
  const totalDurationSeconds = weekActivities.reduce((acc, curr) => acc + curr.durationSeconds, 0);
  const runCount = weekActivities.length;

  let averagePaceSeconds = 0;
  let averagePaceFormatted = '--:--';
  if (totalDistanceKm > 0 && totalDurationSeconds > 0) {
    averagePaceSeconds = totalDurationSeconds / totalDistanceKm;
    const mins = Math.floor(averagePaceSeconds / 60);
    const secs = Math.round(averagePaceSeconds % 60);
    averagePaceFormatted = `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  const longestRunKm = weekActivities.reduce((max, curr) => Math.max(max, curr.distanceKm), 0);

  const hrActivities = weekActivities.filter((a) => a.avgHeartRate && a.avgHeartRate > 0);
  const avgHeartRate =
    hrActivities.length > 0
      ? Math.round(hrActivities.reduce((sum, a) => sum + (a.avgHeartRate || 0), 0) / hrActivities.length)
      : 0;

  const streakDays = calculateActiveStreak(activities);

  return {
    totalDistanceKm: parseFloat(totalDistanceKm.toFixed(2)),
    totalDurationSeconds,
    averagePaceSeconds,
    averagePaceFormatted,
    runCount,
    longestRunKm: parseFloat(longestRunKm.toFixed(2)),
    avgHeartRate,
    streakDays,
  };
}

/**
 * Calculates current running streak in days
 */
export function calculateActiveStreak(activities: Activity[]): number {
  if (!activities || activities.length === 0) return 0;

  const datesWithRuns = new Set(
    activities.map((a) => {
      const d = new Date(a.date);
      return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
    })
  );

  let streak = 0;
  const cursor = new Date();
  
  // Check if ran today; if not, check if ran yesterday to allow continuation
  const todayStr = `${cursor.getFullYear()}-${(cursor.getMonth() + 1).toString().padStart(2, '0')}-${cursor.getDate().toString().padStart(2, '0')}`;
  
  if (!datesWithRuns.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (true) {
    const dateStr = `${cursor.getFullYear()}-${(cursor.getMonth() + 1).toString().padStart(2, '0')}-${cursor.getDate().toString().padStart(2, '0')}`;
    if (datesWithRuns.has(dateStr)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

/**
 * Calculates Zenku Readiness Score (0 - 100)
 * Weighted algorithm based on:
 * - Sleep hours & quality (35%)
 * - Muscle soreness & targeted areas (35%)
 * - Energy & mental state (30%)
 */
export function calculateReadinessScore(data: {
  sleepHours: number;
  sleepQuality: number; // 1-5
  muscleSoreness: number; // 1-10
  energyLevel: number; // 1-10
  mentalReadiness: number; // 1-10
  sorenessAreasCount: number;
}): number {
  // 1. Sleep score (optimal 7.5 - 9 hrs)
  let sleepScore = 0;
  if (data.sleepHours >= 7.5 && data.sleepHours <= 9.5) {
    sleepScore = 100;
  } else if (data.sleepHours >= 6.5) {
    sleepScore = 80;
  } else if (data.sleepHours >= 5.0) {
    sleepScore = 55;
  } else {
    sleepScore = 30;
  }
  const sleepQualityFactor = (data.sleepQuality / 5) * 100;
  const totalSleepComp = sleepScore * 0.5 + sleepQualityFactor * 0.5;

  // 2. Soreness penalty (1 = fresh, 10 = crippled)
  const freshnessFromSoreness = Math.max(0, 100 - (data.muscleSoreness - 1) * 11);
  const areasPenalty = Math.min(25, data.sorenessAreasCount * 5);
  const totalSorenessComp = Math.max(0, freshnessFromSoreness - areasPenalty);

  // 3. Energy & mental readiness (1-10)
  const totalEnergyComp = ((data.energyLevel + data.mentalReadiness) / 20) * 100;

  const rawScore = totalSleepComp * 0.35 + totalSorenessComp * 0.35 + totalEnergyComp * 0.3;
  return Math.max(10, Math.min(100, Math.round(rawScore)));
}
