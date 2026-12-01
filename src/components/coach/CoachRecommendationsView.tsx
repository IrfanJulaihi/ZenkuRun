import React, { useState } from 'react';
import type { CoachingRecommendation } from '../../services/coachEngine';
import type { WorkoutType, Activity } from '../../types/activity';
import type { RecoveryCheckIn } from '../../types/recovery';
import type { WeeklyPlan } from '../../types/planner';
import type { HalfMarathonGoal } from '../../types/goal';
import type { RunningShoe } from '../../types/gear';
import { WORKOUT_TYPES } from '../../utils/constants';
import { Sparkles, AlertTriangle, ShieldCheck, ArrowRight, Zap, Target, Calendar, BookOpen, ChevronDown, ChevronUp, MessageSquare } from 'lucide-react';
import { CoachChatBox, type CoachChatBoxProps } from './CoachChatBox';
import { NavTab } from '../common/Navigation';

interface CoachRecommendationsViewProps {
  recommendation: CoachingRecommendation;
  activities: Activity[];
  latestRecovery: RecoveryCheckIn | null;
  weeklyPlan: WeeklyPlan | null;
  onApplyTodayChange: CoachChatBoxProps['onApplyTodayChange'];
  hmGoal: HalfMarathonGoal;
  shoes: RunningShoe[];
  onOpenLogModal: () => void;
  onNavigateToRecovery: () => void;
  onNavigateTab: (tab: NavTab) => void;
}

export const CoachRecommendationsView: React.FC<CoachRecommendationsViewProps> = ({
  recommendation,
  activities,
  latestRecovery,
  weeklyPlan,
  onApplyTodayChange,
  hmGoal,
  shoes,
  onOpenLogModal,
  onNavigateToRecovery,
  onNavigateTab,
}) => {
  const [showSources, setShowSources] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'prescription' | 'chat'>('prescription');

  const typeInfo =
    recommendation.workoutType !== 'rest'
      ? WORKOUT_TYPES[recommendation.workoutType as WorkoutType]
      : null;

  return (
    <div className="space-y-6">
      {/* Header with Sub-tabs: Prescription vs Live AI Chat */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00] uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              AI Training Engine & Chat
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Adaptive Coach Zenku
          </h2>
          <p className="text-xs text-zinc-400">
            Daily prescriptions calibrated by your Acute:Chronic Workload Ratio, muscle soreness, and 1:50 Half-Marathon target.
          </p>
        </div>

        {/* View Switcher: Prescription vs Interactive Chat */}
        <div className="flex items-center gap-1 bg-[#12151B] p-1 rounded-xl border border-zinc-800 self-start sm:self-auto">
          <button
            onClick={() => setActiveSubTab('prescription')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition flex items-center gap-1.5 ${
              activeSubTab === 'prescription'
                ? 'bg-[#CCFF00] text-black shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Prescription</span>
          </button>
          <button
            onClick={() => setActiveSubTab('chat')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition flex items-center gap-1.5 ${
              activeSubTab === 'chat'
                ? 'bg-[#CCFF00] text-black shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Ask Coach AI</span>
          </button>
        </div>
      </div>

      {/* Render Chatbox View if selected */}
      {activeSubTab === 'chat' && (
        <CoachChatBox
          activities={activities}
          latestRecovery={latestRecovery}
          coachRecommendation={recommendation}
          weeklyPlan={weeklyPlan}
          onApplyTodayChange={onApplyTodayChange}
          hmGoal={hmGoal}
          shoes={shoes}
          onNavigateTab={onNavigateTab}
        />
      )}

      {/* Render Classic Prescription View if selected */}
      {activeSubTab === 'prescription' && (
        <>
      {/* Acute:Chronic Workload & Fatigue Status */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* ACWR Meter */}
        <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-4 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider block">
            ACWR Workload Ratio
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black font-mono text-[#CCFF00]">
              {recommendation.acwrRatio}
            </span>
            <span className="text-xs text-zinc-400 font-mono">
              (7d / 28d avg)
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-2">
            {recommendation.acwrRatio > 1.3
              ? 'Elevated acute spike — risk of overuse'
              : recommendation.acwrRatio >= 0.8
              ? 'Sweet spot (0.8 - 1.3) for safe adaptation'
              : 'Under-reaching — room to build volume'}
          </p>
        </div>

        {/* Fatigue Status */}
        <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-4 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider block">
            Physiological Status
          </span>
          <div className="flex items-center gap-2 mt-1">
            {recommendation.fatigueStatus === 'high_fatigue' || recommendation.fatigueStatus === 'overreaching' ? (
              <AlertTriangle className="w-5 h-5 text-rose-400" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-[#CCFF00]" />
            )}
            <span className="text-base font-bold text-white">
              {recommendation.fatigueLabel}
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-2">
            Readiness check-in: <strong className="text-white font-mono">{recommendation.recoveryReadiness}%</strong>
          </p>
        </div>

        {/* 7-Day vs Chronic Volume */}
        <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-4 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider block">
            Acute 7-Day Load
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black font-mono text-white">
              {recommendation.acuteLoadKm.toFixed(1)} <span className="text-xs font-normal text-zinc-400">km</span>
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-2">
            Chronic baseline: <strong className="text-zinc-200 font-mono">{recommendation.chronicWeeklyAvgKm.toFixed(1)} km/wk</strong>
          </p>
        </div>
      </div>

      {/* Primary Workout Prescription Card */}
      <div className="bg-gradient-to-br from-[#12151B] to-[#181D26] border-2 border-[#CCFF00]/30 rounded-2xl p-5 sm:p-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-[#CCFF00]/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#CCFF00] text-black uppercase tracking-wider">
              Today's Prescription
            </span>
            {typeInfo && (
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${typeInfo.badgeBg} ${typeInfo.badgeText}`}
              >
                {typeInfo.label}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-xs font-mono text-[#CCFF00] bg-black/40 px-2.5 py-1 rounded-lg border border-zinc-800">
            <Calendar className="w-3.5 h-3.5 text-[#CCFF00]" />
            <span>
              {new Date().toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
          </div>
        </div>

        <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight mb-2">
          {recommendation.title}
        </h3>

        <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed mb-4">
          {recommendation.rationale}
        </p>

        {/* Prescription Target Stats */}
        {recommendation.workoutType !== 'rest' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#090B0E]/80 border border-zinc-800 rounded-xl p-3.5 mb-5">
            {recommendation.recommendedDistanceKm && (
              <div>
                <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block flex items-center gap-1">
                  <Target className="w-3 h-3 text-[#CCFF00]" /> Target Distance
                </span>
                <span className="text-lg font-black text-white font-mono">
                  {recommendation.recommendedDistanceKm} <span className="text-xs text-zinc-400 font-sans">km</span>
                </span>
              </div>
            )}

            {recommendation.targetPaceFormatted && (
              <div>
                <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block flex items-center gap-1">
                  <Zap className="w-3 h-3 text-[#CCFF00]" /> Target Pace
                </span>
                <span className="text-lg font-black text-[#CCFF00] font-mono">
                  {recommendation.targetPaceFormatted}
                </span>
              </div>
            )}

            {recommendation.recommendedDurationMinutes && (
              <div>
                <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block">
                  Est. Duration
                </span>
                <span className="text-lg font-bold text-zinc-200 font-mono">
                  ~{recommendation.recommendedDurationMinutes} mins
                </span>
              </div>
            )}
          </div>
        )}

        {/* Tactical Key Focus Points */}
        <div className="space-y-2 mb-6">
          <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider block">
            Coach Execution Points
          </span>
          <div className="space-y-1.5">
            {recommendation.keyFocusTips.map((tip, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-zinc-300">
                <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00] mt-1.5 shrink-0" />
                <span>{tip}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Action Button */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {recommendation.workoutType !== 'rest' ? (
            <button
              onClick={onOpenLogModal}
              className="w-full sm:w-auto bg-[#CCFF00] hover:bg-[#d6ff31] text-black font-bold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-lg shadow-[#CCFF00]/20 transition flex items-center justify-center gap-2"
            >
              <span>Execute & Log Workout</span>
              <ArrowRight className="w-4 h-4 stroke-[3]" />
            </button>
          ) : (
            <button
              onClick={onNavigateToRecovery}
              className="w-full sm:w-auto bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-xl transition flex items-center justify-center gap-2"
            >
              <span>Log Recovery & Soreness</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Scientific Methodology & Sources Section */}
      <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-5 shadow-xl">
        <button
          onClick={() => setShowSources(!showSources)}
          className="w-full flex items-center justify-between text-left group"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#CCFF00]/10 border border-[#CCFF00]/20 text-[#CCFF00]">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white group-hover:text-[#CCFF00] transition">
                Scientific Sources & Coaching Algorithm
              </h4>
              <p className="text-[11px] text-zinc-400">
                Where Coach Zenku's prescriptions, load calculations, and pacing science originate from
              </p>
            </div>
          </div>
          <div className="text-zinc-500 group-hover:text-white transition">
            {showSources ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </div>
        </button>

        {showSources && (
          <div className="mt-4 pt-4 border-t border-zinc-800/80 space-y-4 text-xs text-zinc-300">
            {/* Source 1 */}
            <div className="bg-[#090B0E] p-3.5 rounded-xl border border-zinc-800 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#CCFF00] text-xs">
                  1. Acute:Chronic Workload Ratio (ACWR) Model
                </span>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-400">
                  Injury Prevention
                </span>
              </div>
              <p className="text-zinc-400 text-[11px] leading-relaxed">
                <strong>Primary Research:</strong> Dr. Tim Gabbett, <em>British Journal of Sports Medicine (BJSM, 2016)</em>:
                "The training—injury prevention paradox: should athletes be training smarter and harder?"
              </p>
              <p className="text-zinc-300 text-[11px] leading-relaxed">
                <strong>How Zenku uses it:</strong> Compares your 7-day fatigue load against your 28-day chronic fitness baseline.
                The algorithm automatically downscales volume or prescribes active recovery whenever your ACWR ratio exceeds <strong className="text-rose-400">1.35 – 1.50</strong> (the injury danger zone).
              </p>
            </div>

            {/* Source 2 */}
            <div className="bg-[#090B0E] p-3.5 rounded-xl border border-zinc-800 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#CCFF00] text-xs">
                  2. 80/20 Polarized & Threshold Training Physiology
                </span>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-400">
                  Aerobic Capacity
                </span>
              </div>
              <p className="text-zinc-400 text-[11px] leading-relaxed">
                <strong>Primary Research:</strong> Dr. Stephen Seiler (University of Agder, Norway) & Matt Fitzgerald (<em>80/20 Running</em>, 2014).
              </p>
              <p className="text-zinc-300 text-[11px] leading-relaxed">
                <strong>How Zenku uses it:</strong> 80% of weekly volume is restricted to <strong className="text-rose-400">Zone 2 Heart Rate (135–148 bpm)</strong> to trigger mitochondrial biogenesis and capillary growth without accumulating deep autonomic fatigue. The remaining 20% targets <strong className="text-[#CCFF00]">Lactate Threshold (Zone 4)</strong> and <strong className="text-amber-400">VO2 Max (Zone 5)</strong>.
              </p>
            </div>

            {/* Source 3 */}
            <div className="bg-[#090B0E] p-3.5 rounded-xl border border-zinc-800 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#CCFF00] text-xs">
                  3. Peter Riegel Endurance Race Predictor Formula
                </span>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-400">
                  Target Math
                </span>
              </div>
              <p className="text-zinc-400 text-[11px] leading-relaxed">
                <strong>Primary Research:</strong> Peter Riegel, <em>Runner's World</em> (1977 / 1981): <code className="text-[#CCFF00] font-mono">T2 = T1 × (D2 / D1)^1.06</code>.
              </p>
              <p className="text-zinc-300 text-[11px] leading-relaxed">
                <strong>How Zenku uses it:</strong> Calculates your projected Half-Marathon finish time and paces based on your genuine recent 5K, 10K, or longest run benchmarks, calibrating your required <strong className="text-[#CCFF00]">5:13 /km</strong> split milestones.
              </p>
            </div>

            {/* Source 4 */}
            <div className="bg-[#090B0E] p-3.5 rounded-xl border border-zinc-800 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#CCFF00] text-xs">
                  4. Hooper-Mackinnon Subjective Recovery & Muscle Biomarkers
                </span>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-400">
                  Daily Check-in
                </span>
              </div>
              <p className="text-zinc-400 text-[11px] leading-relaxed">
                <strong>Primary Research:</strong> Hooper & Mackinnon (1995), <em>Journal of Sports Sciences</em>: Validated subjective sleep quality, muscle soreness, and psychological fatigue indices against plasma creatine kinase.
              </p>
              <p className="text-zinc-300 text-[11px] leading-relaxed">
                <strong>How Zenku uses it:</strong> Daily check-in inputs (sleep hours, soreness rating 1–10, resting HR) adjust workout intensity in real time. If targeted muscle soreness is high (e.g. calves or hamstrings), explosive interval workouts are safely downgraded to recovery flush runs.
              </p>
            </div>
          </div>
        )}
      </div>
        </>
      )}
    </div>
  );
};
