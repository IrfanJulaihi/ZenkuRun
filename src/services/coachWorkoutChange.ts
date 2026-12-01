import type { PlannedWorkout, WeeklyPlan } from '../types/planner';
import type { CoachingRecommendation } from './coachEngine';
import { getCurrentWeekMonday } from './plannerService';

const alternatives = [
  {
    match: /\beasy (?:run|jog)\b|^(?:an? )?easy[?.!]*$/i,
    title: 'Easy Run',
    workoutType: 'easy',
    minutes: 30,
    description: 'Run at a conversational effort.',
    effect: 'A conversational run builds aerobic fitness. Replacing a harder session removes its speed or threshold work and usually reduces fatigue.',
  },
  {
    match: /\b(?:recovery run|recovery jog|light jog)\b/i,
    title: 'Recovery Run',
    workoutType: 'recovery',
    minutes: 20,
    description: 'Keep the jog relaxed and comfortable.',
    effect: 'A short, gentle jog keeps you moving with less training stimulus than a longer or harder run. It still adds some impact and fatigue.',
  },
  {
    match: /\b(?:rest|day off)\b/i,
    title: 'Rest Day',
    workoutType: 'rest',
    minutes: undefined,
    description: 'Take the day off structured training.',
    effect: 'Rest gives you more time to recover and removes today’s planned training stimulus.',
  },
  {
    match: /\b(?:cross[ -]?train\w*|cycl\w*|swim\w*|walk\w*)\b/i,
    title: 'Easy Cross-Training',
    workoutType: 'cross_train',
    minutes: 25,
    description: 'Choose comfortable low-impact activity such as walking, cycling, or swimming.',
    effect: 'Easy cross-training keeps you moving with less running impact. It provides less practice for running pace and endurance.',
  },
  {
    match: /\btempo\b/i,
    title: 'Tempo Run',
    workoutType: 'tempo',
    minutes: 30,
    description: 'Include an easy warm-up and cool-down around controlled tempo work.',
    effect: 'Tempo running trains sustained faster efforts and generally adds more fatigue than an easy run of the same duration.',
  },
  {
    match: /\bintervals?\b/i,
    title: 'Intervals',
    workoutType: 'interval',
    minutes: 30,
    description: 'Alternate faster efforts with easy recovery, including a warm-up and cool-down.',
    effect: 'Intervals provide a speed stimulus and usually call for more recovery than easy running.',
  },
  {
    match: /\b(?:long run|endurance run)\b/i,
    title: 'Long Run',
    workoutType: 'long_run',
    minutes: undefined,
    description: 'Keep the effort conversational and set a duration in the Weekly Planner based on your recent long runs.',
    effect: 'A long run builds endurance. Its effect on fatigue and weekly mileage depends on the duration and distance you choose.',
  },
  {
    match: /\bhills?\b/i,
    title: 'Hill Session',
    workoutType: 'hills',
    minutes: 30,
    description: 'Warm up easily, run controlled uphill efforts, and recover between efforts.',
    effect: 'Uphill work develops running strength and can add calf and leg fatigue compared with an easy flat run.',
  },
  {
    match: /\brace\b/i,
    title: 'Race',
    workoutType: 'race',
    minutes: undefined,
    description: 'Add your event distance and time target in the Weekly Planner.',
    effect: 'Race effort can require additional recovery. The effect depends on the event distance and how hard you run.',
  },
] as const;

const suggestions = alternatives.map(({ title }) => `Change today to ${title}`);

export interface TodayWorkoutChange {
  planId: string;
  original: PlannedWorkout;
  updates: Partial<PlannedWorkout>;
}

export function previewTodayChange(text: string, plan: WeeklyPlan | null, coach: CoachingRecommendation) {
  const today = /\b(?:today(?:['’]s)?|this (?:run|workout|session))\b/i.test(text);
  if (!today || !/\b(?:change|switch|swap|replace|instead|skip|move|what if|can i|could i)\b/i.test(text) ||
      /\b(?:tomorrow|yesterday|next week)\b/i.test(text)) return;

  const target = text.split(/\s+to\s+/i).at(-1) ?? text;
  const matches = alternatives.filter(({ match }) => match.test(target));
  const option = matches.length === 1 ? matches[0] : undefined;
  const dayIndex = (new Date().getDay() + 6) % 7;
  const original = plan?.workouts.find((workout) => workout.dayIndex === dayIndex);
  if (!plan || plan.weekStartDate !== getCurrentWeekMonday() || !original) {
    return { text: 'I couldn’t find today’s workout. Open the Weekly Planner to check your current plan.' };
  }
  if (original.isCompleted) return { text: 'Today’s workout is already marked complete.' };
  if (!option) {
    return { text: 'Which workout would you like to preview for today?', suggestedQuestions: suggestions };
  }

  const minutes = option.minutes && Math.min(option.minutes, original.targetDurationMinutes ?? option.minutes);
  const distance = original.targetDistanceKm;
  const addedWorkout = original.workoutType === 'rest' && option.workoutType !== 'rest'
    ? 'Compared with the original rest day, this adds activity and reduces time for recovery.'
    : '';
  const mileage = distance
    ? option.workoutType === 'rest' || option.workoutType === 'cross_train'
      ? `This removes ${distance} km from your scheduled running mileage this week.`
      : `Today’s ${distance} km target will be cleared. Set a new distance in the Weekly Planner if you want it counted toward planned mileage.`
    : 'Today’s original workout has no distance target.';
  const recovery = coach.workoutType === 'rest' && option.workoutType !== 'rest'
    ? 'Your current coach recommendation is rest. Keep that in mind when choosing today’s workout.'
    : '';
  const change: TodayWorkoutChange = {
    planId: plan.id,
    original,
    updates: {
      title: option.title,
      workoutType: option.workoutType,
      description: option.description,
      targetDurationMinutes: minutes,
      targetDistanceKm: undefined,
      targetPace: undefined,
      targetHeartRate: undefined,
      targetZone: undefined,
    },
  };
  const before = original.targetDurationMinutes ? ` (${original.targetDurationMinutes} min)` : '';
  const after = minutes ? ` (${minutes} min)` : '';
  return {
    text: [
      `**Today’s workout:** ${original.title}${before} → ${option.title}${after}.`,
      option.description,
      `**Expected impact:** ${option.effect} ${mileage}`,
      addedWorkout,
      recovery,
      'Your training history updates when you log an activity.',
    ].filter(Boolean).join('\n\n'),
    change,
  };
}
