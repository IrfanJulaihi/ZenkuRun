import { Activity } from '../types/activity';
import { RecoveryCheckIn } from '../types/recovery';
import { CoachingRecommendation } from './coachEngine';
import { WeeklyPlan } from '../types/planner';
import { HalfMarathonGoal } from '../types/goal';
import { RunningShoe } from '../types/gear';
import { ChatMessage } from '../types/chat';

/**
 * Coach Zenku Interactive Sports Physiology AI Chatbot
 * Answers user questions dynamically with real-time awareness of:
 * - Current weekly distance and ACWR workload ratio
 * - Latest recovery check-in and muscle soreness
 * - Sub-1:50 Half-Marathon pacing (5:13 /km target)
 * - Shoe mileage rotation
 * - Training science (Gabbett ACWR, Seiler 80/20, Riegel formula)
 */
export function generateCoachResponse(
  userText: string,
  context: {
    activities: Activity[];
    latestRecovery: RecoveryCheckIn | null;
    coachRecommendation: CoachingRecommendation;
    weeklyPlan: WeeklyPlan | null;
    hmGoal: HalfMarathonGoal;
    shoes: RunningShoe[];
  }
): ChatMessage {
  const query = userText.toLowerCase().trim();
  const id = `msg_${Date.now()}_coach`;
  const timestamp = new Date().toISOString();

  const {
    activities,
    latestRecovery,
    coachRecommendation,
    weeklyPlan,
    hmGoal,
    shoes,
  } = context;

  // 1. Soreness / Recovery inquiries
  if (query.includes('sore') || query.includes('pain') || query.includes('tight') || query.includes('hurt') || query.includes('recovery')) {
    const soreAreas = latestRecovery?.sorenessAreas || [];
    const readiness = latestRecovery?.readinessScore ?? 80;
    const areasStr = soreAreas.length > 0 ? soreAreas.map(a => a.replace('_', ' ')).join(', ') : 'no specific muscle groups marked';

    if (latestRecovery && latestRecovery.muscleSoreness >= 6) {
      return {
        id,
        sender: 'coach',
        timestamp,
        text: `I noticed in your check-in that your soreness is high (${latestRecovery.muscleSoreness}/10), affecting your **${areasStr}** with a readiness score of **${readiness}%**.\n\n` +
          `Physiological Rule (Hooper-Mackinnon biomarker): When muscle damage is high, forcing speedwork causes compensatory gait breakdown and calf/hamstring strains.\n\n` +
          `**Coach Prescription:** Today should strictly be **Active Recovery (flush jog < 130 bpm)** or 20 minutes of gentle foam rolling and mobility. Save the tempo work until readiness rebounds above 70%.`,
        suggestedQuestions: [
          'What foam rolling routine should I do?',
          'When can I run fast again?',
          'How does sleep affect my recovery?'
        ],
        actionLink: {
          tab: 'recovery',
          label: 'View Recovery & Muscle Map'
        }
      };
    }

    return {
      id,
      sender: 'coach',
      timestamp,
      text: `Your current recovery readiness is **${readiness}%** with soreness at **${latestRecovery?.muscleSoreness ?? 2}/10** (${areasStr}).\n\n` +
        `Light muscle tightness is a normal byproduct of muscular adaptation (micro-tears stimulus). Keep hydrating, sleep at least 7.5–8 hours, and ensure your warmups include dynamic leg swings and high knees before starting.`,
      suggestedQuestions: [
        'How do I test if my soreness is an injury?',
        'What should I eat post-run for recovery?',
        'Can I do an easy run today?'
      ],
      actionLink: {
        tab: 'recovery',
        label: 'Log Soreness Check-In'
      }
    };
  }

  // 2. Pace / Sub-1:50 Half-Marathon Target inquiries
  if (query.includes('pace') || query.includes('target') || query.includes('sub 1:50') || query.includes('1:50') || query.includes('half marathon') || query.includes('hm')) {
    return {
      id,
      sender: 'coach',
      timestamp,
      text: `To break **1:50:00 (1 hour 50 mins)** for the Half-Marathon (21.0975 km), your required average pace is exactly:\n\n` +
        `🎯 **5:13 /km (or 8:24 /mile)** $\\rightarrow$ **1:49:59 total time**.\n\n` +
        `**Race Execution Strategy:**\n` +
        `• **0 - 5 km:** 5:15 - 5:18 /km (avoid adrenaline spikes, let heart settle into Zone 3)\n` +
        `• **5 - 15 km:** Lock into cruise rhythm at **5:10 - 5:13 /km** (fuel gel at 7km and 14km)\n` +
        `• **15 - 21.1 km:** Empty the tank at **5:00 - 5:05 /km** if stamina holds.\n\n` +
        `Your current projected HM readiness from historical logs is **${hmGoal.readinessPercentage}%**.`,
      suggestedQuestions: [
        'How many weeks until race day?',
        'What should my long run distance be?',
        'How fast should my tempo run be?'
      ],
      actionLink: {
        tab: 'goal',
        label: 'View 1:50 Split Calculator'
      }
    };
  }

  // 3. Heart Rate / Zone 2 inquiries
  if (query.includes('heart rate') || query.includes('hr') || query.includes('zone 2') || query.includes('bpm') || query.includes('zone')) {
    return {
      id,
      sender: 'coach',
      timestamp,
      text: `Heart rate training zones in ZenkuRun are tailored according to the **Stephen Seiler 80/20 Polarized Model**:\n\n` +
        `• **Zone 1 (< 130 bpm):** Active recovery, gentle warmups, and cool-downs.\n` +
        `• **Zone 2 (135 - 148 bpm):** Aerobic base builder. You should be able to speak full sentences comfortably. Builds capillary density and mitochondrial efficiency.\n` +
        `• **Zone 3 (149 - 161 bpm):** Aerobic tempo / marathon effort. Moderate fatigue accumulation.\n` +
        `• **Zone 4 (162 - 172 bpm):** Lactate Threshold. Your half-marathon race effort (~85-90% HRmax).\n` +
        `• **Zone 5 (173 - 185+ bpm):** VO2 Max & anaerobic capacity for 400m/800m speed repeats.\n\n` +
        `*Tip: If your HR drifts above 150 bpm on easy runs, slow down by 15–20s/km. Do not sacrifice aerobic training for ego pace!*`,
      suggestedQuestions: [
        'Why does my heart rate drift during long runs?',
        'Is running in Zone 2 really beneficial?',
        'What pace should my Zone 2 be?'
      ],
      actionLink: {
        tab: 'planner',
        label: 'View Weekly HR Targets'
      }
    };
  }

  // 4. Today's Workout / What should I do today?
  if (query.includes('today') || query.includes('workout') || query.includes('schedule') || query.includes('what should i do') || query.includes('prescription')) {
    return {
      id,
      sender: 'coach',
      timestamp,
      text: `Here is your customized prescription for today based on your Acute:Chronic Workload Ratio (**${coachRecommendation.acwrRatio}**) and recovery status:\n\n` +
        `📋 **${coachRecommendation.title}**\n` +
        `• **Type:** ${coachRecommendation.workoutType.toUpperCase()}\n` +
        (coachRecommendation.recommendedDistanceKm ? `• **Distance:** ${coachRecommendation.recommendedDistanceKm} km\n` : '') +
        (coachRecommendation.targetPaceFormatted ? `• **Target Pace:** ${coachRecommendation.targetPaceFormatted}\n` : '') +
        (coachRecommendation.recommendedDurationMinutes ? `• **Est. Duration:** ~${coachRecommendation.recommendedDurationMinutes} mins\n` : '') +
        `\n**Coach Rationale:** ${coachRecommendation.rationale}`,
      suggestedQuestions: [
        'Can I do this workout on a treadmill?',
        'What if it rains today?',
        'Can I run more kilometers if I feel good?'
      ],
      actionLink: {
        tab: 'coach',
        label: 'Open Prescription View'
      }
    };
  }

  // 5. Shoes / Gear inquiry
  if (query.includes('shoe') || query.includes('gear') || query.includes('wear') || query.includes('mileage') || query.includes('carbon')) {
    const activeShoes = shoes.filter(s => !s.isRetired);
    const shoesText = activeShoes.length > 0
      ? activeShoes.map(s => `• **${s.name}**: ${s.currentMileageKm.toFixed(1)} km logged (Max recommended: ${s.maxMileageKm} km)`).join('\n')
      : 'No shoes added yet.';

    return {
      id,
      sender: 'coach',
      timestamp,
      text: `Your current shoe rotation in ZenkuRun:\n\n${shoesText}\n\n` +
        `**Shoe Rotation Science:**\n` +
        `1. **Daily Trainer (e.g. Novablast / Pegasus):** For Zone 2 easy days and long runs.\n` +
        `2. **Plated / Speed Shoe (e.g. Vaporfly / Endorphin Speed):** Reserved for Tuesday Tempo and Friday intervals to keep foam resilient.\n` +
        `*Notice:* Shoes usually begin losing midsole cushioning compression at **500 - 700 km**, increasing joint impact force by up to 25%.`,
      suggestedQuestions: [
        'How do I add a new shoe?',
        'Should I use carbon plates for easy runs?',
        'How many shoes should I rotate?'
      ],
      actionLink: {
        tab: 'gear',
        label: 'Manage Running Shoes'
      }
    };
  }

  // 6. Workload / ACWR / Overtraining
  if (query.includes('acwr') || query.includes('workload') || query.includes('overtrain') || query.includes('injury') || query.includes('fatigue')) {
    return {
      id,
      sender: 'coach',
      timestamp,
      text: `Your current **ACWR (Acute:Chronic Workload Ratio)** is **${coachRecommendation.acwrRatio}** (7-day load: ${coachRecommendation.acuteLoadKm.toFixed(1)} km vs 28-day baseline: ${coachRecommendation.chronicWeeklyAvgKm.toFixed(1)} km/wk).\n\n` +
        `**ACWR Zones (Tim Gabbett BJSM Science):**\n` +
        `• **< 0.80:** Under-training (fitness decaying)\n` +
        `• **0.80 - 1.30:** "Sweet Spot" — optimal physiological adaptation with lowest relative injury risk\n` +
        `• **1.35 - 1.50:** Elevated fatigue zone — heightened soft tissue vulnerability\n` +
        `• **> 1.50:** "Danger Zone" — high probability of overuse injury (shin splints, plantar fasciitis, tendonitis).\n\n` +
        `Your status right now: **${coachRecommendation.fatigueLabel}**.`,
      suggestedQuestions: [
        'How fast can I increase my weekly mileage?',
        'What should I do if my ACWR is above 1.5?',
        'Does cross-training count towards ACWR?'
      ],
      actionLink: {
        tab: 'coach',
        label: 'View Workload Breakdown'
      }
    };
  }

  // 7. Nutrition / Fueling inquiry
  if (query.includes('nutrition') || query.includes('gel') || query.includes('food') || query.includes('eat') || query.includes('water') || query.includes('hydration') || query.includes('caffeine')) {
    return {
      id,
      sender: 'coach',
      timestamp,
      text: `**Half-Marathon Nutrition & Hydration Strategy:**\n\n` +
        `1. **Pre-Run (2h before):** 40–60g of easy-digesting carbs (banana with oatmeal or white toast with jam + 400ml water).\n` +
        `2. **During the Run (sessions > 75 mins):**\n` +
        `   • Consume 30–45g of carbohydrate per hour (1 energy gel every 6–7 km or 35 mins).\n` +
        `   • Drink 100–150ml of water or electrolytes every 20 minutes.\n` +
        `3. **Post-Run Window (within 30 mins):**\n` +
        `   • 3:1 or 4:1 Carbohydrate-to-Protein ratio (e.g. chocolate milk, protein shake with banana, or eggs & sourdough).\n` +
        `   • Replenish lost sodium to prevent night cramps and restore plasma volume.`,
      suggestedQuestions: [
        'Do I need energy gels for a 10K run?',
        'What causes stomach cramps while running?',
        'How much water should I drink on hot days?'
      ]
    };
  }

  // 8. Default fallback with helpful coaching recommendations
  const totalRuns = activities.length;
  return {
    id,
    sender: 'coach',
    timestamp,
    text: `Hey athlete! I'm **Coach Zenku**, your AI running coach calibrated for your Sub-1:50 Half-Marathon goals and daily recovery.\n\n` +
      `I'm currently tracking your **${totalRuns} runs**, ACWR workload ratio (**${coachRecommendation.acwrRatio}**), and latest readiness score (**${latestRecovery?.readinessScore ?? 80}%**).\n\n` +
      `Ask me anything about:\n` +
      `• Today's training prescription & pacing adjustments\n` +
      `• Target 5:13 /km pacing breakdown & race splits\n` +
      `• Heart rate zones & Zone 2 aerobic efficiency\n` +
      `• Muscle soreness, DOMS & recovery tips\n` +
      `• Shoe rotation & mileage wear advice\n` +
      `• Pre-run nutrition & half-marathon fueling`,
    suggestedQuestions: [
      'What is my prescription for today?',
      'How do I run sub-1:50 for a half marathon?',
      'What heart rate zone should my easy run be in?',
      'My legs feel sore, should I run today?'
    ]
  };
}
