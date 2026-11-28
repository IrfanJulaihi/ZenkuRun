import React, { useState } from 'react';
import { HalfMarathonGoal } from '../../types/goal';
import { HM_TARGET_PACE_FORMATTED } from '../../utils/constants';
import { formatDuration, formatPaceFromSeconds } from '../../utils/formatters';
import { getSplitMilestones } from '../../services/goalEngine';
import { Trophy, Calendar, CheckCircle2, Flame, Award, ChevronRight } from 'lucide-react';

interface HalfMarathonGoalViewProps {
  goal: HalfMarathonGoal;
  targetRaceDate?: string;
  onUpdateRaceDate: (date: string) => void;
  daysUntilRace: number | null;
  onOpenLogModal: () => void;
}

export const HalfMarathonGoalView: React.FC<HalfMarathonGoalViewProps> = ({
  goal,
  targetRaceDate,
  onUpdateRaceDate,
  daysUntilRace,
  onOpenLogModal,
}) => {
  const [isEditingDate, setIsEditingDate] = useState(false);
  const splits = getSplitMilestones();

  const projectedTimeFormatted = goal.projectedFinishTimeSeconds
    ? formatDuration(goal.projectedFinishTimeSeconds)
    : '--:--:--';

  const projectedPaceFormatted = goal.projectedPaceSecondsPerKm
    ? formatPaceFromSeconds(goal.projectedPaceSecondsPerKm)
    : '--:--';

  const isSub150OnPace =
    goal.projectedFinishTimeSeconds && goal.projectedFinishTimeSeconds <= goal.targetTimeSeconds;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00] uppercase tracking-wider">
            Official Mission Target
          </span>
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
          <Trophy className="w-6 h-6 text-[#CCFF00]" />
          Half-Marathon Sub-1:50 Tracker
        </h2>
        <p className="text-xs text-zinc-400">
          Target: 21.0975 km in 1:50:00 • Required Pace:{' '}
          <span className="text-[#CCFF00] font-bold font-mono">{HM_TARGET_PACE_FORMATTED} /km</span>
        </p>
      </div>

      {/* Target Race Countdown & Projected Finish Card */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Card 1: Race Day Countdown */}
        <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-5 shadow-xl relative overflow-hidden">
          <div className="flex justify-between items-start mb-3">
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider block">
                Target Race Countdown
              </span>
              <h3 className="text-3xl font-black text-white font-mono mt-1">
                {daysUntilRace !== null && daysUntilRace >= 0 ? `${daysUntilRace} Days` : 'Race Set'}
              </h3>
            </div>
            <button
              onClick={() => setIsEditingDate(!isEditingDate)}
              className="p-1.5 rounded-lg bg-zinc-800/80 text-zinc-300 hover:text-white transition"
              title="Change race date"
            >
              <Calendar className="w-4 h-4 text-[#CCFF00]" />
            </button>
          </div>

          {isEditingDate ? (
            <div className="mt-2 space-y-2">
              <input
                type="date"
                value={targetRaceDate || ''}
                onChange={(e) => onUpdateRaceDate(e.target.value)}
                className="w-full bg-[#181D26] border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
              />
              <button
                onClick={() => setIsEditingDate(false)}
                className="text-[11px] font-bold text-[#CCFF00] hover:underline"
              >
                Done
              </button>
            </div>
          ) : (
            <p className="text-xs text-zinc-400">
              Target Date:{' '}
              <span className="text-zinc-200 font-semibold">
                {targetRaceDate ? new Date(targetRaceDate).toLocaleDateString() : 'Not configured'}
              </span>
            </p>
          )}

          <div className="mt-4 pt-3 border-t border-zinc-800/70 flex items-center justify-between text-xs">
            <span className="text-zinc-400">Peak Long Run Ready</span>
            <span className="text-white font-mono font-bold">
              {goal.longestRecentRunKm} / 19.0 km
            </span>
          </div>
        </div>

        {/* Card 2: Projected Time vs Target */}
        <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-5 shadow-xl">
          <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider block">
            Riegel Projected Finish
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <h3 className="text-3xl font-black font-mono text-[#CCFF00]">
              {projectedTimeFormatted}
            </h3>
            <span className="text-xs text-zinc-400">
              Target: <strong className="text-white">01:50:00</strong>
            </span>
          </div>

          <p className="text-xs text-zinc-400 mt-2">
            Projected Pace: <strong className="text-zinc-200 font-mono">{projectedPaceFormatted} /km</strong>
          </p>

          <div className="mt-4 pt-3 border-t border-zinc-800/70">
            {isSub150OnPace ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/30">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Currently On Pace for Sub-1:50!
              </span>
            ) : goal.projectedFinishTimeSeconds ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/30">
                <Flame className="w-3.5 h-3.5" />
                Gap to 1:50: +{Math.round((goal.projectedFinishTimeSeconds - 6600) / 60)} mins
              </span>
            ) : (
              <span className="text-xs text-zinc-400">
                Log threshold runs (4+ km) to calibrate Riegel race time predictor.
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 4 Pillars of Half-Marathon Readiness */}
      <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-[#CCFF00]" />
              Readiness Pillars (Sub-1:50 Standards)
            </h3>
            <p className="text-xs text-zinc-400">
              Composite score: <strong className="text-[#CCFF00] font-mono">{goal.readinessPercentage}%</strong>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          {/* Pillar 1: Endurance Base */}
          <div className="p-3.5 bg-[#090B0E] border border-zinc-850 rounded-xl space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-zinc-300">1. Aerobic Base Volume</span>
              <span className="font-mono font-bold text-[#CCFF00]">{goal.pillars.enduranceBase}%</span>
            </div>
            <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#CCFF00] rounded-full transition-all duration-500"
                style={{ width: `${goal.pillars.enduranceBase}%` }}
              />
            </div>
            <p className="text-[11px] text-zinc-400">
              Avg: {goal.avgWeeklyMileageKm} km / week (Standard: 38+ km)
            </p>
          </div>

          {/* Pillar 2: Threshold Speed */}
          <div className="p-3.5 bg-[#090B0E] border border-zinc-850 rounded-xl space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-zinc-300">2. Lactate Threshold Pace</span>
              <span className="font-mono font-bold text-[#CCFF00]">{goal.pillars.thresholdSpeed}%</span>
            </div>
            <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#CCFF00] rounded-full transition-all duration-500"
                style={{ width: `${goal.pillars.thresholdSpeed}%` }}
              />
            </div>
            <p className="text-[11px] text-zinc-400">
              Pacing required: 5:13 /km sustained for 21.1 km
            </p>
          </div>

          {/* Pillar 3: Long Run Stamina */}
          <div className="p-3.5 bg-[#090B0E] border border-zinc-850 rounded-xl space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-zinc-300">3. Long Run Stamina</span>
              <span className="font-mono font-bold text-[#CCFF00]">{goal.pillars.longRunStamina}%</span>
            </div>
            <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#CCFF00] rounded-full transition-all duration-500"
                style={{ width: `${goal.pillars.longRunStamina}%` }}
              />
            </div>
            <p className="text-[11px] text-zinc-400">
              Longest logged: {goal.longestRecentRunKm} km (Benchmark: 19 km)
            </p>
          </div>

          {/* Pillar 4: Recovery & Consistency */}
          <div className="p-3.5 bg-[#090B0E] border border-zinc-850 rounded-xl space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-zinc-300">4. Consistency & Recovery</span>
              <span className="font-mono font-bold text-[#CCFF00]">{goal.pillars.recoveryConsistency}%</span>
            </div>
            <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#CCFF00] rounded-full transition-all duration-500"
                style={{ width: `${goal.pillars.recoveryConsistency}%` }}
              />
            </div>
            <p className="text-[11px] text-zinc-400">
              3-4 quality sessions per week with recovery check-ins
            </p>
          </div>
        </div>
      </div>

      {/* Target Race Split Milestones Table */}
      <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            Sub-1:50 Race Day Pacing Strategy
          </h3>
          <p className="text-xs text-zinc-400">
            Even-split discipline: Hold 5:13 /km consistently across every 5K checkpoint.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400 font-semibold uppercase text-[10px]">
                <th className="py-2.5 px-3">Milestone</th>
                <th className="py-2.5 px-3">Pace</th>
                <th className="py-2.5 px-3">Cumulative Time</th>
                <th className="py-2.5 px-3">Tactical Coaching Advice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 font-mono">
              {splits.map((split) => (
                <tr key={split.km} className="hover:bg-zinc-800/30 transition font-sans">
                  <td className="py-3 px-3 font-bold text-white whitespace-nowrap">
                    {split.label}
                  </td>
                  <td className="py-3 px-3 font-mono text-[#CCFF00] whitespace-nowrap">
                    {split.targetPaceFormatted}
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-white whitespace-nowrap">
                    {split.targetSplitTime}
                  </td>
                  <td className="py-3 px-3 text-xs text-zinc-300 italic min-w-[200px]">
                    "{split.coachingTip}"
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
