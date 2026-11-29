import React from 'react';
import { Activity } from '../../types/activity';
import { RunningShoe } from '../../types/gear';
import { RecoveryCheckIn } from '../../types/recovery';
import { WeeklyStats } from '../../utils/calculations';
import { CoachingRecommendation } from '../../services/coachEngine';
import { HalfMarathonGoal } from '../../types/goal';
import { HM_TARGET_PACE_FORMATTED } from '../../utils/constants';
import { ActivityCard } from '../activities/ActivityCard';
import {
  Flame,
  Timer,
  ArrowRight,
  Plus,
  BatteryCharging,
  Trophy,
  Footprints,
  Tag,
  Calendar,
} from 'lucide-react';
import { NavTab } from '../common/Navigation';

interface DashboardViewProps {
  weeklyStats: WeeklyStats;
  latestRecovery: RecoveryCheckIn | null;
  coachRecommendation: CoachingRecommendation;
  goalStatus: HalfMarathonGoal;
  recentActivities: Activity[];
  shoes?: RunningShoe[];
  defaultShoe?: RunningShoe | null;
  onOpenLogModal: () => void;
  onEditActivity: (activity: Activity) => void;
  onDeleteActivity: (id: string) => void;
  onNavigateTab: (tab: NavTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  weeklyStats,
  latestRecovery,
  coachRecommendation,
  goalStatus,
  recentActivities,
  shoes = [],
  defaultShoe,
  onOpenLogModal,
  onEditActivity,
  onDeleteActivity,
  onNavigateTab,
}) => {
  const readiness = latestRecovery ? latestRecovery.readinessScore : 80;

  return (
    <div className="space-y-6">
      {/* Top Banner: Readiness & Quick Action */}
      <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00] flex items-center justify-center font-black text-xl font-mono shrink-0">
            {readiness}%
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Zenku Daily Readiness
              </span>
              {latestRecovery ? (
                <span className="w-2 h-2 rounded-full bg-[#CCFF00]" />
              ) : (
                <span className="text-[10px] text-amber-400 font-semibold">(Default estimate)</span>
              )}
            </div>
            <h3 className="text-sm sm:text-base font-bold text-white">
              {readiness >= 80
                ? 'Prime Condition for Fast Running'
                : readiness >= 60
                ? 'Moderate Energy — Aerobic Session Recommended'
                : 'High Fatigue — Prioritize Recovery'}
            </h3>
          </div>
        </div>

        <button
          onClick={() => onNavigateTab('recovery')}
          className="flex items-center justify-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-xl bg-zinc-800/90 text-zinc-200 hover:text-white hover:bg-zinc-800 border border-zinc-700/60 transition self-start sm:self-auto"
        >
          <BatteryCharging className="w-3.5 h-3.5 text-[#CCFF00]" />
          <span>{latestRecovery ? 'Update Check-in' : 'Check-in Today'}</span>
        </button>
      </div>

      {/* Core Weekly Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Metric 1: Weekly Mileage */}
        <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-4 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider block">
            Weekly Distance
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl sm:text-3xl font-black text-white font-mono">
              {weeklyStats.totalDistanceKm}
            </span>
            <span className="text-xs text-[#CCFF00] font-sans font-bold">km</span>
          </div>
          <span className="text-[11px] text-zinc-400 mt-1 block">
            Target: ~38 km
          </span>
        </div>

        {/* Metric 2: Average Pace */}
        <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-4 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider block flex items-center gap-1">
            <Timer className="w-3 h-3 text-[#CCFF00]" /> Avg Pace
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl sm:text-3xl font-black text-[#CCFF00] font-mono">
              {weeklyStats.averagePaceFormatted}
            </span>
            <span className="text-xs text-zinc-400 font-sans">/km</span>
          </div>
          <span className="text-[11px] text-zinc-400 mt-1 block">
            Goal HM: {HM_TARGET_PACE_FORMATTED}
          </span>
        </div>

        {/* Metric 3: Weekly Run Count */}
        <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-4 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider block">
            Sessions
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl sm:text-3xl font-black text-white font-mono">
              {weeklyStats.runCount}
            </span>
            <span className="text-xs text-zinc-400 font-sans">runs</span>
          </div>
          <span className="text-[11px] text-zinc-400 mt-1 block">
            This current week
          </span>
        </div>

        {/* Metric 4: Streak & Longest Run */}
        <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-4 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider block flex items-center gap-1">
            <Flame className="w-3 h-3 text-orange-400" /> Active Streak
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl sm:text-3xl font-black text-orange-400 font-mono">
              {weeklyStats.streakDays}
            </span>
            <span className="text-xs text-zinc-400 font-sans">days</span>
          </div>
          <span className="text-[11px] text-zinc-400 mt-1 block font-mono">
            Longest: {weeklyStats.longestRunKm} km
          </span>
        </div>
      </div>

      {/* Adaptive Coaching Snapshot */}
      <div className="bg-[#12151B] border border-zinc-800 hover:border-[#CCFF00]/40 rounded-2xl p-5 shadow-xl transition group">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#CCFF00] text-black uppercase tracking-wider">
              Coach Zenku Recommendation
            </span>
            <div className="flex items-center gap-1 text-[11px] font-mono text-zinc-400 bg-zinc-900/80 px-2 py-0.5 rounded border border-zinc-800">
              <Calendar className="w-3 h-3 text-[#CCFF00]" />
              <span>
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('coach')}
            className="text-xs text-[#CCFF00] hover:underline flex items-center gap-1 font-semibold"
          >
            <span>Full Advice</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-lg font-black text-white tracking-tight">
              {coachRecommendation.title}
            </h4>
            <p className="text-xs text-zinc-300 mt-1 line-clamp-2">
              {coachRecommendation.rationale}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {coachRecommendation.targetPaceFormatted && (
              <div className="px-3 py-1.5 bg-[#090B0E] border border-zinc-800 rounded-xl text-center">
                <span className="text-[10px] text-zinc-400 block uppercase font-mono">Pace Target</span>
                <span className="text-sm font-bold text-[#CCFF00] font-mono">
                  {coachRecommendation.targetPaceFormatted}
                </span>
              </div>
            )}
            {coachRecommendation.recommendedDistanceKm && (
              <div className="px-3 py-1.5 bg-[#090B0E] border border-zinc-800 rounded-xl text-center">
                <span className="text-[10px] text-zinc-400 block uppercase font-mono">Distance</span>
                <span className="text-sm font-bold text-white font-mono">
                  {coachRecommendation.recommendedDistanceKm} km
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Shoe Rotation Snapshot */}
      {defaultShoe && (
        <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center text-[#CCFF00]">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                Default Running Shoe
              </span>
              <h4 className="text-sm font-bold text-white">
                {defaultShoe.name} ({defaultShoe.brand})
              </h4>
              <span className="text-xs font-mono text-zinc-300">
                {defaultShoe.currentMileageKm} / {defaultShoe.maxMileageKm} km logged
              </span>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('gear')}
            className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 font-semibold"
          >
            <span>Manage Gear</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Half-Marathon 1:50 Goal Quick Tracker */}
      <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-5 shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#CCFF00]" />
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              Half-Marathon Sub-1:50 Goal
            </h4>
          </div>
          <button
            onClick={() => onNavigateTab('goal')}
            className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 font-semibold"
          >
            <span>Pacing Splits</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 bg-[#090B0E] rounded-xl border border-zinc-850">
            <span className="text-[10px] text-zinc-400 uppercase font-mono block">Target Race Pace</span>
            <span className="text-lg font-black text-[#CCFF00] font-mono">
              5:13 <span className="text-xs text-zinc-400 font-sans">/km</span>
            </span>
          </div>

          <div className="p-3 bg-[#090B0E] rounded-xl border border-zinc-850">
            <span className="text-[10px] text-zinc-400 uppercase font-mono block">Current Readiness</span>
            <span className="text-lg font-black text-white font-mono">
              {goalStatus.readinessPercentage}%
            </span>
          </div>

          <div className="p-3 bg-[#090B0E] rounded-xl border border-zinc-850">
            <span className="text-[10px] text-zinc-400 uppercase font-mono block">Peak Long Run</span>
            <span className="text-lg font-black text-white font-mono">
              {goalStatus.longestRecentRunKm} <span className="text-xs text-zinc-400 font-sans">/ 19 km</span>
            </span>
          </div>
        </div>
      </div>

      {/* Recent Activities Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Footprints className="w-4 h-4 text-[#CCFF00]" />
            Recent Runs
          </h3>
          {recentActivities.length > 0 && (
            <button
              onClick={() => onNavigateTab('activities')}
              className="text-xs text-zinc-400 hover:text-white flex items-center gap-1"
            >
              <span>View all ({recentActivities.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {recentActivities.length === 0 ? (
          <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-8 text-center">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00] flex items-center justify-center mb-3">
              <Footprints className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-white mb-1">No activities logged yet</h4>
            <p className="text-xs text-zinc-400 max-w-sm mx-auto mb-4">
              Hit "Log Run" to record your actual distance, duration, shoe, and heart rate. Real data fuels your personalized 1:50 coaching.
            </p>
            <button
              onClick={onOpenLogModal}
              className="inline-flex items-center gap-1.5 bg-[#CCFF00] hover:bg-[#d6ff2d] text-black font-bold text-xs px-4 py-2 rounded-xl shadow-md transition"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Log Your First Run</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {recentActivities.slice(0, 3).map((activity) => (
              <ActivityCard
                key={activity.id}
                activity={activity}
                shoes={shoes}
                onEdit={onEditActivity}
                onDelete={onDeleteActivity}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
