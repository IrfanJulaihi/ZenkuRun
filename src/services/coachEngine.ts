import { Activity, WorkoutType } from '../types/activity';
import { RecoveryCheckIn } from '../types/recovery';
import { HM_TARGET_PACE_SECONDS } from '../utils/constants';
import { formatPaceFromSeconds } from '../utils/formatters';

export type FatigueStatus = 'fresh' | 'optimal' | 'moderate_fatigue' | 'high_fatigue' | 'overreaching';

export interface CoachingRecommendation {
  title: string;
  workoutType: WorkoutType | 'rest';
  recommendedDistanceKm?: number;
  recommendedDurationMinutes?: number;
  targetPaceFormatted?: string;
  rationale: string;
  fatigueStatus: FatigueStatus;
  fatigueLabel: string;
  recoveryReadiness: number; // 0-100
  acuteLoadKm: number; // 7-day load
  chronicWeeklyAvgKm: number; // 28-day weekly average
  acwrRatio: number; // Acute:Chronic Workload Ratio
  keyFocusTips: string[];
}

/**
 * Adaptive Training Recommendation Engine (Coach Zenku)
 * Analyzes:
 * 1. Acute:Chronic Workload Ratio (ACWR) - injury prevention & overtraining detection
 * 2. Recent workout fatigue (did they do intervals/long run within 24-48h?)
 * 3. Latest Recovery and Soreness check-in (sleep, muscle soreness, targeted areas)
 * 4. Half-Marathon Sub-1:50 Goal requirements (5:13 /km pacing, threshold volume)
 */
export function generateAdaptiveRecommendation(
  activities: Activity[],
  latestRecovery: RecoveryCheckIn | null
): CoachingRecommendation {
  const now = new Date();
  const oneDayMs = 24 * 60 * 60 * 1000;

  // Calculate 7-day mileage (Acute load)
  const sevenDaysAgo = new Date(now.getTime() - 7 * oneDayMs);
  const acuteActivities = activities.filter((a) => new Date(a.date) >= sevenDaysAgo);
  const acuteLoadKm = acuteActivities.reduce((sum, a) => sum + a.distanceKm, 0);

  // Calculate 28-day mileage (Chronic load)
  const twentyEightDaysAgo = new Date(now.getTime() - 28 * oneDayMs);
  const chronicActivities = activities.filter((a) => new Date(a.date) >= twentyEightDaysAgo);
  const chronicTotalKm = chronicActivities.reduce((sum, a) => sum + a.distanceKm, 0);
  const chronicWeeklyAvgKm = chronicTotalKm > 0 ? chronicTotalKm / 4 : acuteLoadKm > 0 ? acuteLoadKm : 15;

  // Acute to Chronic Workload Ratio
  const acwrRatio = chronicWeeklyAvgKm > 0 ? parseFloat((acuteLoadKm / chronicWeeklyAvgKm).toFixed(2)) : 1.0;

  // Recovery & readiness score
  const readiness = latestRecovery ? latestRecovery.readinessScore : 80;
  const isHighSoreness = latestRecovery ? latestRecovery.muscleSoreness >= 7 : false;
  const soreAreas = latestRecovery ? latestRecovery.sorenessAreas : [];

  // Recent activity check (last 48 hours)
  const fortyEightHoursAgo = new Date(now.getTime() - 2 * oneDayMs);
  const recentRuns = activities.filter((a) => new Date(a.date) >= fortyEightHoursAgo);
  const ranYesterdayOrToday = recentRuns.length > 0;
  const lastRun = activities[0]; // newest run

  // Determine Fatigue Status
  let fatigueStatus: FatigueStatus = 'optimal';
  let fatigueLabel = 'Optimal Training Zone';

  if (readiness < 45 || acwrRatio > 1.5 || isHighSoreness) {
    fatigueStatus = 'high_fatigue';
    fatigueLabel = 'High Fatigue / Caution';
  } else if (acwrRatio > 1.35) {
    fatigueStatus = 'overreaching';
    fatigueLabel = 'Elevated Load (Overreaching)';
  } else if (readiness < 65 || acwrRatio > 1.15) {
    fatigueStatus = 'moderate_fatigue';
    fatigueLabel = 'Moderate Fatigue';
  } else if (readiness >= 85 && acwrRatio <= 1.0) {
    fatigueStatus = 'fresh';
    fatigueLabel = 'Superb Freshness & Readiness';
  }

  // Handle zero activity case (Welcome guidance)
  if (activities.length === 0) {
    return {
      title: 'Baseline Assessment Run',
      workoutType: 'easy',
      recommendedDistanceKm: 5.0,
      recommendedDurationMinutes: 30,
      targetPaceFormatted: '6:00 /km',
      rationale:
        'Welcome to ZenkuRun! Log your first easy conversational run so Coach Zenku can calibrate your personalized pacing zones and readiness baseline.',
      fatigueStatus: 'fresh',
      fatigueLabel: 'Fresh & Calibrated',
      recoveryReadiness: readiness,
      acuteLoadKm: 0,
      chronicWeeklyAvgKm: 0,
      acwrRatio: 1.0,
      keyFocusTips: [
        'Keep heart rate comfortable in Zone 2 (you should be able to speak full sentences).',
        'Focus on light, quick cadence (aim for 170-175 steps per minute).',
        'Record how your muscles feel afterwards in the Recovery Check-in.',
      ],
    };
  }

  // If High Fatigue or severe muscle soreness -> Recommend Rest or Light Recovery
  if (fatigueStatus === 'high_fatigue' || isHighSoreness) {
    return {
      title: 'Rest & Deep Tissue Recovery',
      workoutType: 'rest',
      rationale: `Readiness is currently ${readiness}% with elevated soreness (${soreAreas.join(', ') || 'overall body fatigue'}). An active rest day preserves adaptations and prevents soft tissue overuse injuries.`,
      fatigueStatus,
      fatigueLabel,
      recoveryReadiness: readiness,
      acuteLoadKm,
      chronicWeeklyAvgKm,
      acwrRatio,
      keyFocusTips: [
        'Perform 15-20 minutes of light foam rolling on calves and hip flexors.',
        'Prioritize 8+ hours of sleep and electrolyte-rich hydration.',
        'Gentle walking or yoga is encouraged, but avoid high impact running today.',
      ],
    };
  }

  // If yesterday was a hard workout (Intervals, Tempo, Long Run > 14km) -> Recovery Run or Easy Aerobic
  const wasHardYesterday =
    lastRun &&
    (lastRun.workoutType === 'interval' ||
      lastRun.workoutType === 'tempo' ||
      lastRun.workoutType === 'race' ||
      lastRun.distanceKm >= 14 ||
      lastRun.effort >= 8);

  if (wasHardYesterday) {
    return {
      title: 'Aerobic Recovery Flush',
      workoutType: 'recovery',
      recommendedDistanceKm: 4.5,
      recommendedDurationMinutes: 28,
      targetPaceFormatted: '6:15 - 6:30 /km',
      rationale:
        'Following your high-intensity session, today calls for low-stress aerobic movement to flush metabolic byproducts and maintain aerobic capillaries without taxing your nervous system.',
      fatigueStatus,
      fatigueLabel,
      recoveryReadiness: readiness,
      acuteLoadKm,
      chronicWeeklyAvgKm,
      acwrRatio,
      keyFocusTips: [
        'Run strictly conversational. If your breathing deepens, drop the pace.',
        'Keep stride length compact with zero pounding on heels.',
        'Check in on calf and hamstring tightness post-run.',
      ],
    };
  }

  // If Athlete is Fresh & Ready -> Prescribe Sub-1:50 HM Specific Quality Workout
  if (readiness >= 75 && (fatigueStatus === 'fresh' || fatigueStatus === 'optimal')) {
    // Check if they need Tempo or Long run
    const tempoWorkoutsThisWeek = acuteActivities.filter((a) => a.workoutType === 'tempo');
    
    if (tempoWorkoutsThisWeek.length === 0) {
      // Prescribe HM Goal Pace Tempo (Target: 5:10 - 5:15 /km)
      return {
        title: 'Target HM Threshold Tempo',
        workoutType: 'tempo',
        recommendedDistanceKm: 8.0,
        recommendedDurationMinutes: 42,
        targetPaceFormatted: '5:08 - 5:13 /km',
        rationale:
          'Your readiness score is primed (80+). To hit 1:50:00 in the half-marathon, your body must adapt to holding 5:13 /km comfortably at lactate threshold.',
        fatigueStatus,
        fatigueLabel,
        recoveryReadiness: readiness,
        acuteLoadKm,
        chronicWeeklyAvgKm,
        acwrRatio,
        keyFocusTips: [
          'Warm up with 1.5 km easy jogging, then settle directly into 5:10 /km.',
          'Focus on relaxed shoulders, rhythmic belly breathing (2:2 pattern).',
          'Cool down with 1.5 km gentle jog and dynamic calf stretches.',
        ],
      };
    } else {
      // Prescribe Aerobic Stamina Run
      return {
        title: 'Endurance Progression Run',
        workoutType: 'long_run',
        recommendedDistanceKm: 14.0,
        recommendedDurationMinutes: 78,
        targetPaceFormatted: '5:35 /km progression',
        rationale:
          'Your threshold work is logged for the cycle. Now build sustained cardiovascular endurance to ensure no late-race wall at kilometer 16.',
        fatigueStatus,
        fatigueLabel,
        recoveryReadiness: readiness,
        acuteLoadKm,
        chronicWeeklyAvgKm,
        acwrRatio,
        keyFocusTips: [
          'Start very controlled at 5:50 /km for the first 8 kilometers.',
          'Progressively drop pace to 5:25 /km for kilometers 9 to 13.',
          'Practice your race-day mid-run fueling strategy at kilometer 8.',
        ],
      };
    }
  }

  // Default: Standard Base Aerobic Run
  return {
    title: 'Zone 2 Base Aerobic Run',
    workoutType: 'easy',
    recommendedDistanceKm: 6.5,
    recommendedDurationMinutes: 38,
    targetPaceFormatted: '5:50 - 6:05 /km',
    rationale:
      'Steady aerobic mileage develops mitochondrial density and builds an injury-resistant musculoskeletal base for your half-marathon goal.',
    fatigueStatus,
    fatigueLabel,
    recoveryReadiness: readiness,
    acuteLoadKm,
    chronicWeeklyAvgKm,
    acwrRatio,
    keyFocusTips: [
      'Maintain an easy rhythm with a tall athletic posture.',
      'Finish with 4 x 20-second relaxed accelerations (strides) to keep neuromuscular snap.',
    ],
  };
}
