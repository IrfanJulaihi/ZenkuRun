import { WorkoutType } from '../types/activity';
import { SplitMilestone } from '../types/goal';
import { PlannedWorkout } from '../types/planner';

// Brand Information
export const APP_NAME = 'ZenkuRun';
export const APP_CREATOR = 'ZenKuDoZ';
export const APP_TAGLINE = 'Adaptive Running & Half-Marathon Coach';

// Target Half-Marathon Settings: 1h 50m (110 mins)
export const HM_TARGET_DISTANCE_KM = 21.0975;
export const HM_TARGET_TIME_SECONDS = 6600; // 1:50:00
export const HM_TARGET_PACE_SECONDS = HM_TARGET_TIME_SECONDS / HM_TARGET_DISTANCE_KM; // 312.83s = 5:13 /km
export const HM_TARGET_PACE_FORMATTED = '5:13';

// Workout Types Info
export const WORKOUT_TYPES: Record<
  WorkoutType,
  { label: string; description: string; color: string; badgeBg: string; badgeText: string }
> = {
  easy: {
    label: 'Easy Run',
    description: 'Conversational aerobic base building pace (Zone 2)',
    color: '#38BDF8',
    badgeBg: 'bg-sky-500/10 border-sky-500/30',
    badgeText: 'text-sky-400',
  },
  tempo: {
    label: 'Tempo / Threshold',
    description: 'Comfortably hard sustained effort at lactate threshold (~5:05 - 5:15 /km)',
    color: '#CCFF00',
    badgeBg: 'bg-[#CCFF00]/10 border-[#CCFF00]/30',
    badgeText: 'text-[#CCFF00]',
  },
  interval: {
    label: 'Interval / Speed',
    description: 'High-intensity repeats targeting VO2 Max and turnover',
    color: '#F43F5E',
    badgeBg: 'bg-rose-500/10 border-rose-500/30',
    badgeText: 'text-rose-400',
  },
  long_run: {
    label: 'Long Run',
    description: 'Weekly endurance builder (12 - 21+ km for half-marathon readiness)',
    color: '#A855F7',
    badgeBg: 'bg-purple-500/10 border-purple-500/30',
    badgeText: 'text-purple-400',
  },
  recovery: {
    label: 'Recovery Run',
    description: 'Very gentle shakeout flush to stimulate blood flow without fatigue',
    color: '#10B981',
    badgeBg: 'bg-emerald-500/10 border-emerald-500/30',
    badgeText: 'text-emerald-400',
  },
  race: {
    label: 'Race / Time Trial',
    description: 'All-out race simulation or official race effort',
    color: '#EAB308',
    badgeBg: 'bg-amber-500/10 border-amber-500/30',
    badgeText: 'text-amber-400',
  },
  hills: {
    label: 'Hill Repeats',
    description: 'Resistance training disguised as running for leg power & cadence',
    color: '#F97316',
    badgeBg: 'bg-orange-500/10 border-orange-500/30',
    badgeText: 'text-orange-400',
  },
};

// Popular Running Location Presets
export const POPULAR_RUNNING_LOCATIONS = [
  'City Park Loop',
  'Waterfront Promenade',
  'Stadium Athletic Track',
  'Home Neighborhood',
  'Trail / Nature Reserve',
  'Bridge / Riverbank Path',
  'Gym / Indoor Treadmill',
  'Lake Perimeter Loop',
  'Hill Climb Route',
  'Race Day Course',
];

// Half Marathon Target 1:50 Split Milestones
export const HM_150_SPLITS: SplitMilestone[] = [
  {
    km: 5,
    label: '5K Checkpoint',
    targetCumulativeSeconds: 1564, // 26m 04s
    targetPaceFormatted: '5:13 /km',
    targetSplitTime: '00:26:04',
    coachingTip: 'Do not sprint off the line! Hold back the adrenaline and settle into 5:13.',
  },
  {
    km: 10,
    label: '10K Milestone',
    targetCumulativeSeconds: 3128, // 52m 08s
    targetPaceFormatted: '5:13 /km',
    targetSplitTime: '00:52:08',
    coachingTip: 'Cruising rhythm. Fuel with an energy gel and sip electrolyte fluid.',
  },
  {
    km: 15,
    label: '15K Crux Zone',
    targetCumulativeSeconds: 4692, // 1h 18m 12s
    targetPaceFormatted: '5:13 /km',
    targetSplitTime: '01:18:12',
    coachingTip: 'Mind game begins here. Stay relaxed in shoulders, drive arms, hold target cadence.',
  },
  {
    km: 20,
    label: '20K Home Stretch',
    targetCumulativeSeconds: 6256, // 1h 44m 16s
    targetPaceFormatted: '5:13 /km',
    targetSplitTime: '01:44:16',
    coachingTip: 'Final 1.1km push! Empty the tank and drive through the finishing funnel.',
  },
  {
    km: 21.1,
    label: 'Finish (21.1 km)',
    targetCumulativeSeconds: 6600, // 1h 50m 00s
    targetPaceFormatted: '5:13 /km',
    targetSplitTime: '01:50:00',
    coachingTip: 'Target Achieved: Sub-1:50 Half-Marathon Club! Outstanding grit.',
  },
];

// Default Half Marathon 1:50 Template for Weekly Planner
export const DEFAULT_HM_PLAN_WORKOUTS: PlannedWorkout[] = [
  {
    id: 'plan-mon',
    dayIndex: 0,
    title: 'Active Mobility & Rest',
    workoutType: 'rest',
    targetHeartRate: '< 110 bpm (Rest / Recovery)',
    targetZone: 'Zone 1 Recovery',
    description: 'Foam rolling, hip openers, gentle core work or complete rest.',
    isCompleted: false,
  },
  {
    id: 'plan-tue',
    dayIndex: 1,
    title: 'Lactate Threshold Tempo',
    workoutType: 'tempo',
    targetDistanceKm: 8,
    targetDurationMinutes: 42,
    targetPace: '5:05 - 5:12 /km',
    targetHeartRate: '162 - 172 bpm (85-90% HRmax)',
    targetZone: 'Zone 4 - Lactate Threshold',
    description: '2km warmup, 4km @ 5:05-5:12 /km race pace effort, 2km cooldown.',
    isCompleted: false,
  },
  {
    id: 'plan-wed',
    dayIndex: 2,
    title: 'Aerobic Base Easy Run',
    workoutType: 'easy',
    targetDistanceKm: 7,
    targetDurationMinutes: 42,
    targetPace: '5:55 - 6:15 /km',
    targetHeartRate: '135 - 148 bpm (65-75% HRmax)',
    targetZone: 'Zone 2 - Aerobic Base',
    description: 'Conversational pace in Zone 2 to build mitochondrial density and capillary beds.',
    isCompleted: false,
  },
  {
    id: 'plan-thu',
    dayIndex: 3,
    title: 'Cross Training / Rest',
    workoutType: 'cross_train',
    targetHeartRate: '115 - 130 bpm (Low Impact)',
    targetZone: 'Zone 1-2 Cross Training',
    description: 'Cycling, swimming, or full recovery day to manage musculoskeletal fatigue.',
    isCompleted: false,
  },
  {
    id: 'plan-fri',
    dayIndex: 4,
    title: 'Speed Repeats (VO2 Max)',
    workoutType: 'interval',
    targetDistanceKm: 6.5,
    targetDurationMinutes: 36,
    targetPace: '4:40 - 4:50 /km',
    targetHeartRate: '172 - 185 bpm (90-95% HRmax)',
    targetZone: 'Zone 5 - VO2 Max',
    description: '1.5km warmup, 5 x 800m @ 4:45 with 90s jog recovery, 1km cooldown.',
    isCompleted: false,
  },
  {
    id: 'plan-sat',
    dayIndex: 5,
    title: 'Shakeout & Strides',
    workoutType: 'recovery',
    targetDistanceKm: 4,
    targetDurationMinutes: 25,
    targetPace: '6:15 - 6:30 /km',
    targetHeartRate: '< 135 bpm (< 65% HRmax)',
    targetZone: 'Zone 1 - Active Flush',
    description: 'Light easy jog with 4 x 20-second relaxed accelerations (strides).',
    isCompleted: false,
  },
  {
    id: 'plan-sun',
    dayIndex: 6,
    title: 'Progression Long Run',
    workoutType: 'long_run',
    targetDistanceKm: 16,
    targetDurationMinutes: 90,
    targetPace: '5:35 /km avg (5:45 → 5:13)',
    targetHeartRate: '140 - 165 bpm (Zone 2 → Zone 3)',
    targetZone: 'Zone 2 to Sub-Threshold',
    description: 'Build mental stamina. First 12km easy aerobic (5:45), final 4km locked at HM goal pace (5:13).',
    isCompleted: false,
  },
];
