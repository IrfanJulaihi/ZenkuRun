import { Activity } from '../types/activity';
import { RecoveryCheckIn } from '../types/recovery';
import { CoachingRecommendation } from './coachEngine';
import { WeeklyPlan } from '../types/planner';
import { HalfMarathonGoal } from '../types/goal';
import { RunningShoe } from '../types/gear';
import { storage } from './storage';

const GEMINI_API_KEY_STORAGE = 'zenku_gemini_api_key';
const GEMINI_MODEL = 'gemini-1.5-flash';

export interface GeminiContext {
  activities: Activity[];
  latestRecovery: RecoveryCheckIn | null;
  coachRecommendation: CoachingRecommendation;
  weeklyPlan: WeeklyPlan | null;
  hmGoal: HalfMarathonGoal;
  shoes: RunningShoe[];
}

/**
 * Service to manage Gemini API Key and prompt execution
 */
export const geminiCoachService = {
  getApiKey(): string {
    return storage.get<string>(GEMINI_API_KEY_STORAGE, '');
  },

  setApiKey(key: string): void {
    storage.set(GEMINI_API_KEY_STORAGE, key.trim());
  },

  hasApiKey(): boolean {
    const key = this.getApiKey();
    return Boolean(key && key.length > 10);
  },

  /**
   * Constructs the structured sports science system prompt injected with live runner data
   */
  buildSystemPrompt(context: GeminiContext): string {
    const { activities, latestRecovery, coachRecommendation, hmGoal, shoes } = context;

    const soreAreas = latestRecovery?.sorenessAreas?.join(', ') || 'None reported';
    const recent5Runs = activities
      .slice(0, 5)
      .map(
        (a) =>
          `- ${a.date}: ${a.distanceKm} km in ${Math.round(a.durationSeconds / 60)}m (${a.workoutType}, RPE: ${a.effort}/10, HR avg: ${a.avgHeartRate || 'N/A'} bpm)`
      )
      .join('\n');

    const activeShoes = shoes
      .filter((s) => !s.isRetired)
      .map((s) => `- ${s.name}: ${s.currentMileageKm.toFixed(1)} km logged (Max: ${s.maxMileageKm} km)`)
      .join('\n');

    return `You are "Coach Zenku", an elite athletic running coach and sports physiologist for the runner using ZenkuRun.
Your coaching is grounded in sports science:
1. Dr. Tim Gabbett's Acute:Chronic Workload Ratio (ACWR) for injury prevention and load monitoring.
2. Dr. Stephen Seiler's 80/20 Polarized Training (80% Zone 2 easy running at 135-148 bpm, 20% high intensity).
3. Peter Riegel's race predictor formula. Target: Half-Marathon Sub-1:50 (goal pace: exactly 5:13 /km or 1:49:59).
4. Hooper-Mackinnon subjective recovery markers (monitoring muscle damage, sleep, resting HR).

CURRENT RUNNER REAL-TIME TELEMETRY:
- Total Runs Logged: ${activities.length}
- Acute 7-Day Load: ${coachRecommendation.acuteLoadKm.toFixed(1)} km
- Chronic Weekly Avg (28-day): ${coachRecommendation.chronicWeeklyAvgKm.toFixed(1)} km/week
- ACWR Workload Ratio: ${coachRecommendation.acwrRatio} (Status: ${coachRecommendation.fatigueLabel})
- Today's Prescription: ${coachRecommendation.title} (${coachRecommendation.workoutType}, Target: ${coachRecommendation.recommendedDistanceKm || 'N/A'} km @ ${coachRecommendation.targetPaceFormatted || 'N/A'})
- Latest Recovery Readiness: ${latestRecovery?.readinessScore ?? 80}% (Sleep: ${latestRecovery?.sleepHours ?? 7.5}h, Soreness: ${latestRecovery?.muscleSoreness ?? 2}/10, Sore Areas: ${soreAreas})
- Half-Marathon Target Goal: Sub-1:50:00 (5:13 /km). Current calculated readiness: ${hmGoal.readinessPercentage}%
- Active Shoe Gear:
${activeShoes || 'None added'}

RECENT RUNS (last 5 sessions):
${recent5Runs || 'No runs logged yet'}

COACHING STYLE INSTRUCTIONS:
- Tone: Natural, friendly, knowledgeable, and helpful.
- Primary Expertise: Running physiology, training load, pacing, recovery, and race preparation.
- General Questions: You are a full AI assistant! If the user asks ANY general question (such as greetings, coding, life advice, weather, travel, general science, jokes, or casual chat), ALWAYS answer their question directly, thoroughly, and naturally. Do NOT force a running topic or recite their running metrics unless their question is actually related to running, fitness, or health.
- Running Questions: When the runner asks about workouts, pacing, soreness, or fatigue, reference their actual numbers above.
- If their ACWR is high (>1.35) or soreness is elevated (>6/10), firmly emphasize recovery, injury prevention, and Zone 2 flushes when advising on workouts.
- Format responses cleanly with concise bullet points, bold key metrics, and markdown formatting. Keep answers actionable.`;
  },

  /**
   * Calls Google Gemini REST API with the prompt and conversation history
   */
  async generateResponse(
    userMessage: string,
    history: { sender: 'user' | 'coach'; text: string }[],
    context: GeminiContext
  ): Promise<string> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error('MISSING_API_KEY');
    }

    const systemPrompt = this.buildSystemPrompt(context);

    // Build Gemini contents payload with recent history (last 6 turns for context efficiency)
    const recentHistory = history.slice(-6);
    const contents: any[] = [];

    for (const h of recentHistory) {
      contents.push({
        role: h.sender === 'user' ? 'user' : 'model',
        parts: [{ text: h.text }],
      });
    }

    // Append current user message
    contents.push({
      role: 'user',
      parts: [{ text: userMessage }],
    });

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;

    const payload = {
      system_instruction: {
        parts: [{ text: systemPrompt }],
      },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 800,
      },
    };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorJson = await response.json().catch(() => ({}));
      const msg = errorJson.error?.message || `HTTP ${response.status}: ${response.statusText}`;
      throw new Error(`Gemini API Error: ${msg}`);
    }

    const data = await response.json();
    const candidate = data.candidates?.[0];
    const text = candidate?.content?.parts?.[0]?.text;

    if (!text) {
      throw new Error('Empty response received from Gemini.');
    }

    return text.trim();
  },
};
