import React, { useState } from 'react';
import { Activity } from '../../types/activity';
import { RunningShoe } from '../../types/gear';
import { WORKOUT_TYPES } from '../../utils/constants';
import {
  formatActivityDate,
  formatDistance,
  formatDurationHuman,
  formatPace,
} from '../../utils/formatters';
import { ActivityVideo } from './ActivityVideo';
import { RunShareDialog } from './RunShareDialog';
import { generateActivityCoachInsight } from '../../services/activityCoachFeedback';
import {
  Heart,
  Timer,
  Zap,
  Edit2,
  Trash2,
  Gauge,
  Compass,
  Tag,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  ArrowRight,
  Droplet,
  MapPin,
  Share2,
} from 'lucide-react';

interface ActivityCardProps {
  activity: Activity;
  onEdit: (activity: Activity) => void;
  onDelete: (id: string) => void;
  shoes?: RunningShoe[];
}

export const ActivityCard: React.FC<ActivityCardProps> = ({
  activity,
  onEdit,
  onDelete,
  shoes = [],
}) => {
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isCoachExpanded, setIsCoachExpanded] = useState(true);

  const typeInfo = WORKOUT_TYPES[activity.workoutType] || WORKOUT_TYPES.easy;
  const pace = formatPace(activity.distanceKm, activity.durationSeconds);
  const duration = formatDurationHuman(activity.durationSeconds);
  const dateFormatted = formatActivityDate(activity.date);

  const shoeUsed = activity.shoeId ? shoes.find((s) => s.id === activity.shoeId) : null;
  const coachInsight = generateActivityCoachInsight(activity);

  return (
    <div className="bg-[#12151B] border border-zinc-800/80 rounded-2xl p-4 sm:p-5 shadow-lg hover:border-zinc-700/80 transition group relative">
      {/* Top Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${typeInfo.badgeBg} ${typeInfo.badgeText}`}
          >
            {typeInfo.label}
          </span>
          {activity.terrain && (
            <span className="text-[10px] text-zinc-400 capitalize flex items-center gap-1 bg-zinc-800/60 px-2 py-0.5 rounded-md">
              <Compass className="w-3 h-3 text-zinc-400" />
              {activity.terrain}
            </span>
          )}
          {activity.location && (
            <span className="text-[10px] text-zinc-300 font-medium flex items-center gap-1 bg-zinc-800/80 border border-zinc-700/60 px-2 py-0.5 rounded-md">
              <MapPin className="w-3 h-3 text-[#CCFF00]" />
              {activity.location}
            </span>
          )}
          {shoeUsed && (
            <span className="text-[10px] text-zinc-300 font-semibold flex items-center gap-1 bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00] px-2 py-0.5 rounded-md">
              <Tag className="w-3 h-3" />
              {shoeUsed.name}
            </span>
          )}
          {activity.effort && (
            <span className="text-[10px] font-mono text-zinc-300 bg-zinc-800/80 px-2 py-0.5 rounded-md flex items-center gap-1">
              <Gauge className="w-3 h-3 text-[#CCFF00]" />
              RPE {activity.effort}/10
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setIsShareOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg p-1.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800/80 hover:text-[#CCFF00]"
            aria-label="Share run stats"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Share</span>
          </button>
          <button
            onClick={() => onEdit(activity)}
            className="p-1.5 text-zinc-400 hover:text-[#CCFF00] hover:bg-zinc-800/80 rounded-lg transition"
            title="Edit activity"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(activity.id)}
            className="p-1.5 text-zinc-400 hover:text-rose-400 hover:bg-zinc-800/80 rounded-lg transition"
            title="Delete activity"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {isShareOpen && <RunShareDialog activity={activity} onClose={() => setIsShareOpen(false)} />}

      {/* Date */}
      <p className="text-xs text-zinc-400 mb-3">{dateFormatted}</p>

      {activity.videoUrl && <ActivityVideo key={activity.videoUrl} url={activity.videoUrl} />}

      {/* Core Metrics Grid */}
      <div className="grid grid-cols-3 gap-2 bg-[#090B0E]/80 border border-zinc-850 rounded-xl p-3 mb-3">
        <div>
          <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block">
            Distance
          </span>
          <span className="text-lg sm:text-xl font-black text-white font-mono">
            {formatDistance(activity.distanceKm)} <span className="text-xs font-normal text-zinc-400">km</span>
          </span>
        </div>

        <div>
          <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block flex items-center gap-1">
            <Timer className="w-3 h-3 text-[#CCFF00]" /> Pace
          </span>
          <span className="text-lg sm:text-xl font-black text-[#CCFF00] font-mono">
            {pace} <span className="text-xs font-normal text-zinc-400">/km</span>
          </span>
        </div>

        <div>
          <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block">
            Time
          </span>
          <span className="text-base sm:text-lg font-bold text-zinc-200 font-mono">
            {duration}
          </span>
        </div>
      </div>

      {/* Secondary Biometrics / Notes */}
      {(activity.avgHeartRate || activity.cadence || activity.notes) && (
        <div className="pt-1 text-xs space-y-1.5 border-t border-zinc-800/50 mb-3">
          <div className="flex items-center gap-4 text-zinc-400">
            {activity.avgHeartRate && (
              <span className="flex items-center gap-1 font-mono">
                <Heart className="w-3.5 h-3.5 text-rose-400" />
                <span className="text-zinc-200 font-semibold">{activity.avgHeartRate}</span> bpm
              </span>
            )}
            {activity.cadence && (
              <span className="flex items-center gap-1 font-mono">
                <Zap className="w-3.5 h-3.5 text-[#CCFF00]" />
                <span className="text-zinc-200 font-semibold">{activity.cadence}</span> spm
              </span>
            )}
          </div>

          {activity.notes && (
            <p className="text-zinc-300 text-xs italic bg-zinc-800/40 p-2.5 rounded-xl border border-zinc-800/60">
              "{activity.notes}"
            </p>
          )}
        </div>
      )}

      {/* Coach Zenku AI Feedback & Next Steps Prescription (Requirement) */}
      <div className="mt-3 rounded-xl bg-gradient-to-br from-[#090B0E] via-[#10141D] to-[#0A0C10] border border-[#CCFF00]/25 overflow-hidden shadow-md">
        {/* Coach Header Bar */}
        <div
          onClick={() => setIsCoachExpanded(!isCoachExpanded)}
          className="px-3 py-2.5 bg-zinc-900/60 flex items-center justify-between cursor-pointer select-none hover:bg-zinc-850 transition"
        >
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md bg-[#CCFF00]/15 border border-[#CCFF00]/40 flex items-center justify-center text-[#CCFF00]">
              <Sparkles className="w-3 h-3" />
            </div>
            <div>
              <span className="text-xs font-black tracking-tight text-white flex items-center gap-1.5">
                Coach Zenku AI Feedback
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00] font-mono">
              {coachInsight.suggestedNextLabel}
            </span>
            <button
              type="button"
              className="text-zinc-400 hover:text-white transition"
              aria-label="Toggle Coach details"
            >
              {isCoachExpanded ? (
                <ChevronUp className="w-4 h-4 text-zinc-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-zinc-400" />
              )}
            </button>
          </div>
        </div>

        {/* Coach Insight Body */}
        {isCoachExpanded && (
          <div className="p-3.5 space-y-3 text-xs border-t border-zinc-800/70">
            {/* Headline & Feedback */}
            <div>
              <h5 className="font-bold text-[#CCFF00] text-xs mb-1 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-[#CCFF00]" />
                {coachInsight.headline}
              </h5>
              <p className="text-zinc-300 text-[11px] sm:text-xs leading-relaxed">
                {coachInsight.feedback}
              </p>
            </div>

            {/* Action Grid: What to do right now vs What to prepare for next */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {/* Action 1: Immediate Recovery */}
              <div className="p-2.5 rounded-lg bg-[#141822] border border-zinc-800">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-400 mb-1">
                  <Droplet className="w-3 h-3" />
                  <span>Immediate Action Right Now</span>
                </div>
                <p className="text-[11px] text-zinc-300 leading-snug">
                  {coachInsight.immediateAction}
                </p>
              </div>

              {/* Action 2: Next Workout Preparation */}
              <div className="p-2.5 rounded-lg bg-[#141822] border border-zinc-800">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#CCFF00] mb-1">
                  <ArrowRight className="w-3 h-3" />
                  <span>How to Prepare for Next</span>
                </div>
                <p className="text-[11px] text-zinc-300 leading-snug">
                  {coachInsight.nextPreparation}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
