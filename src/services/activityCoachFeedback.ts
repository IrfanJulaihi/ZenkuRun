import { Activity } from '../types/activity';

export interface ActivityCoachInsight {
  headline: string;
  feedback: string;
  immediateAction: string;
  nextPreparation: string;
  suggestedNextType: 'rest' | 'recovery' | 'easy' | 'tempo' | 'long_run';
  suggestedNextLabel: string;
}

/**
 * Intelligent Coach Zenku Post-Activity Feedback Generator
 * Evaluates metrics (distance, pace, heart rate, cadence, RPE) and analyzes runner notes
 * to provide tailored coaching feedback, injury prevention advice, and next session preparation.
 */
export function generateActivityCoachInsight(activity: Activity): ActivityCoachInsight {
  const notesLower = (activity.notes || '').toLowerCase();
  const paceSeconds = activity.distanceKm > 0 ? activity.durationSeconds / activity.distanceKm : 0;
  const isCrampOrTight =
    notesLower.includes('cramp') ||
    notesLower.includes('tight') ||
    notesLower.includes('sore') ||
    notesLower.includes('stiff') ||
    notesLower.includes('pain') ||
    notesLower.includes('ache');

  const isReturnFromBreak =
    notesLower.includes('week') ||
    notesLower.includes('break') ||
    notesLower.includes('back') ||
    notesLower.includes('rest') ||
    notesLower.includes('stop') ||
    notesLower.includes('return');

  const isHighDistance = activity.distanceKm >= 10;
  const isLowCadence = activity.cadence && activity.cadence < 155;
  const isElevatedHR = activity.avgHeartRate && activity.avgHeartRate >= 155;

  // Case 1: Cramping / Muscle fatigue after a layoff (e.g. User's specific scenario)
  if (isCrampOrTight && isReturnFromBreak) {
    return {
      headline: 'Post-Run Cramping & Volume Caution',
      feedback: `Logging ${activity.distanceKm} km after a training break is a bold return, but jumping straight past 8–10 km frequently triggers neuromuscular fatigue and electrolyte cramping. Your aerobic system held steady, but soft tissues and calf muscles need re-acclimatization.`,
      immediateAction: 'Replenish electrolytes immediately (sodium + magnesium + potassium). Do gentle active mobility and elevate your legs for 15 minutes. Avoid aggressive deep foam rolling while muscles are actively spasming.',
      nextPreparation: 'Tomorrow: Full Rest or 20-min gentle mobility walk. Do NOT do speedwork or hard hills. Plan a light 3–4 km easy recovery flush in 48 hours.',
      suggestedNextType: 'rest',
      suggestedNextLabel: 'Next: Rest & Electrolyte Recovery',
    };
  }

  // Case 2: Cramping / Tightness reported without break
  if (isCrampOrTight) {
    return {
      headline: 'Neuromuscular Fatigue & Hydration Alert',
      feedback: `Muscle cramping at kilometer ${activity.distanceKm.toFixed(1)} indicates acute muscular fatigue or dehydration/mineral imbalance. ${
        isLowCadence ? `Your cadence was ${activity.cadence} spm—low cadence increases ground contact time, placing heavier eccentric braking loads on calves.` : ''
      }`,
      immediateAction: 'Drink 500ml of water with electrolytes. Perform light static calf, quad, and hamstring stretches once cooled down.',
      nextPreparation: 'Schedule an active recovery day or foam rolling session next. Aim for a slightly quicker stride rate (160–165 spm) on your next outing to reduce muscle pounding.',
      suggestedNextType: 'recovery',
      suggestedNextLabel: 'Next: 20-min Foam Roll & Flush',
    };
  }

  // Case 3: High volume Long Run (14+ km)
  if (activity.distanceKm >= 14 || activity.workoutType === 'long_run') {
    return {
      headline: 'Substantial Aerobic Stamina Deposited',
      feedback: `Outstanding endurance session. Completing ${activity.distanceKm} km develops mitochondrial density and mental grit essential for your 1:50 half-marathon target.`,
      immediateAction: 'Consume 25–30g of protein within 45 minutes along with complex carbohydrates to replenish depleted muscle glycogen.',
      nextPreparation: 'Tomorrow must be active recovery (Zone 1 shakeout or complete rest). Keep your heart rate strictly below 135 bpm to allow connective tissue remodeling.',
      suggestedNextType: 'recovery',
      suggestedNextLabel: 'Next: Active Recovery / Easy Shakeout',
    };
  }

  // Case 4: Fast Threshold / Tempo or Intervals
  if (activity.workoutType === 'tempo' || activity.workoutType === 'interval') {
    return {
      headline: 'Lactate Threshold Adaptation Logged',
      feedback: `High-quality stimulus at ${activity.effort}/10 effort. Teaching your body to clear lactate at speed directly builds the foundation for holding 5:13 /km on race day.`,
      immediateAction: '10 minutes of gentle cool-down walking and dynamic hip openers to flush metabolic byproducts.',
      nextPreparation: 'Follow this hard workout with a 48-hour recovery window. Your next run should be conversational Zone 2 base miles.',
      suggestedNextType: 'easy',
      suggestedNextLabel: 'Next: Conversational Aerobic Base',
    };
  }

  // Case 5: 10k Return without explicit cramp notes
  if (isReturnFromBreak && isHighDistance) {
    return {
      headline: 'Solid Volume Return',
      feedback: `Great to see you back on the road with ${activity.distanceKm} km. Monitor your Achilles and shin splint sensations closely over the next 24 hours.`,
      immediateAction: 'Hydrate well and stretch hip flexors and calves.',
      nextPreparation: 'Keep your next 2 sessions under 6 km to allow joint and tendon stiffness to adapt progressively.',
      suggestedNextType: 'easy',
      suggestedNextLabel: 'Next: 5 km Light Aerobic Jog',
    };
  }

  // Default: Standard Positive Aerobic Feedback
  return {
    headline: 'Aerobic Base Maintained',
    feedback: `Consistent ${activity.distanceKm} km logged at ${activity.effort}/10 effort. Every controlled aerobic workout builds the capillary network that powers your 1:50 Half-Marathon finish.`,
    immediateAction: 'Refuel and log your recovery score in the daily check-in.',
    nextPreparation: 'Review your weekly plan to see whether your next session is a threshold tempo or a steady endurance build.',
    suggestedNextType: 'easy',
    suggestedNextLabel: 'Next: Scheduled Plan Session',
  };
}
