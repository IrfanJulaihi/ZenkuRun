import { Activity } from '../types/activity';
import { HalfMarathonGoal, SplitMilestone } from '../types/goal';
import { HM_150_SPLITS, HM_TARGET_DISTANCE_KM, HM_TARGET_PACE_SECONDS, HM_TARGET_TIME_SECONDS } from '../utils/constants';

/**
 * Half-Marathon Sub-1:50 Goal Engine
 * Target: 21.0975 km in 1:50:00 (5:13 min/km)
 * Calculates readiness based on 4 athletic pillars:
 * 1. Endurance Base: Weekly mileage accumulation (Target: 35+ km/week)
 * 2. Threshold Speed: Recent pace capabilities compared to 5:13 /km
 * 3. Long Run Stamina: Longest run compared to 18-20 km
 * 4. Recovery & Consistency: Run frequency and active streak
 */
export function calculateHalfMarathonGoalStatus(
  activities: Activity[],
  targetRaceDate?: string
): HalfMarathonGoal {
  if (!activities || activities.length === 0) {
    return {
      targetDistanceKm: HM_TARGET_DISTANCE_KM,
      targetTimeSeconds: HM_TARGET_TIME_SECONDS,
      targetPaceSecondsPerKm: HM_TARGET_PACE_SECONDS,
      targetRaceDate,
      projectedFinishTimeSeconds: undefined,
      projectedPaceSecondsPerKm: undefined,
      readinessPercentage: 0,
      pillars: {
        enduranceBase: 0,
        thresholdSpeed: 0,
        longRunStamina: 0,
        recoveryConsistency: 0,
      },
      longestRecentRunKm: 0,
      avgWeeklyMileageKm: 0,
    };
  }

  // 1. Longest run
  const longestRecentRunKm = activities.reduce((max, a) => Math.max(max, a.distanceKm), 0);
  // Half marathon readiness requires a 18-20km long run
  const longRunStamina = Math.min(100, Math.round((longestRecentRunKm / 19.0) * 100));

  // 2. Weekly volume over last 28 days
  const twentyEightDaysAgo = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000);
  const recentActivities = activities.filter((a) => new Date(a.date) >= twentyEightDaysAgo);
  const totalVolumeKm = recentActivities.reduce((sum, a) => sum + a.distanceKm, 0);
  const avgWeeklyMileageKm = parseFloat((totalVolumeKm / 4).toFixed(1));
  // 40 km/week is solid 100% target for 1:50 half
  const enduranceBase = Math.min(100, Math.round((avgWeeklyMileageKm / 38.0) * 100));

  // 3. Speed & Threshold capability
  // Find fastest pace for any run >= 4 km
  const paceCandidates = activities
    .filter((a) => a.distanceKm >= 4 && a.durationSeconds > 0)
    .map((a) => ({
      distanceKm: a.distanceKm,
      paceSeconds: a.durationSeconds / a.distanceKm,
      durationSeconds: a.durationSeconds,
    }));

  let thresholdSpeed = 40;
  let projectedFinishTimeSeconds: number | undefined = undefined;
  let projectedPaceSecondsPerKm: number | undefined = undefined;

  if (paceCandidates.length > 0) {
    // Sort by fastest pace
    paceCandidates.sort((a, b) => a.paceSeconds - b.paceSeconds);
    const bestEffort = paceCandidates[0];

    // Riegel's race prediction formula: T2 = T1 * (D2 / D1)^1.06
    const riegelTime = bestEffort.durationSeconds * Math.pow(HM_TARGET_DISTANCE_KM / bestEffort.distanceKm, 1.06);
    projectedFinishTimeSeconds = Math.round(riegelTime);
    projectedPaceSecondsPerKm = projectedFinishTimeSeconds / HM_TARGET_DISTANCE_KM;

    // Threshold score compares projected time against 1:50:00 (6600s)
    if (projectedFinishTimeSeconds <= HM_TARGET_TIME_SECONDS) {
      // Faster than 1:50!
      thresholdSpeed = Math.min(100, 90 + Math.round(((HM_TARGET_TIME_SECONDS - projectedFinishTimeSeconds) / 600) * 10));
    } else {
      const secondsBehind = projectedFinishTimeSeconds - HM_TARGET_TIME_SECONDS;
      thresholdSpeed = Math.max(15, Math.min(90, Math.round(100 - (secondsBehind / 1200) * 80)));
    }
  }

  // 4. Consistency score
  // Check how many runs in the last 28 days (target: 12-16 runs = 3-4 runs/week)
  const runsCount = recentActivities.length;
  const recoveryConsistency = Math.min(100, Math.round((runsCount / 14) * 100));

  // Overall readiness composite
  const readinessPercentage = Math.min(
    100,
    Math.round(
      enduranceBase * 0.3 +
        thresholdSpeed * 0.3 +
        longRunStamina * 0.25 +
        recoveryConsistency * 0.15
    )
  );

  return {
    targetDistanceKm: HM_TARGET_DISTANCE_KM,
    targetTimeSeconds: HM_TARGET_TIME_SECONDS,
    targetPaceSecondsPerKm: HM_TARGET_PACE_SECONDS,
    targetRaceDate,
    projectedFinishTimeSeconds,
    projectedPaceSecondsPerKm,
    readinessPercentage,
    pillars: {
      enduranceBase,
      thresholdSpeed,
      longRunStamina,
      recoveryConsistency,
    },
    longestRecentRunKm: parseFloat(longestRecentRunKm.toFixed(2)),
    avgWeeklyMileageKm,
  };
}

export function getSplitMilestones(): SplitMilestone[] {
  return HM_150_SPLITS;
}
