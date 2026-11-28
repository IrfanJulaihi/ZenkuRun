import React from 'react';
import { Activity } from '../../types/activity';
import { RunningShoe } from '../../types/gear';
import { WORKOUT_TYPES } from '../../utils/constants';
import {
  formatActivityDate,
  formatDistance,
  formatDurationHuman,
  formatPace,
} from '../../utils/formatters';
import { Heart, Timer, Zap, Edit2, Trash2, Gauge, Compass, Tag } from 'lucide-react';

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
  const typeInfo = WORKOUT_TYPES[activity.workoutType] || WORKOUT_TYPES.easy;
  const pace = formatPace(activity.distanceKm, activity.durationSeconds);
  const duration = formatDurationHuman(activity.durationSeconds);
  const dateFormatted = formatActivityDate(activity.date);

  const shoeUsed = activity.shoeId ? shoes.find((s) => s.id === activity.shoeId) : null;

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

      {/* Date */}
      <p className="text-xs text-zinc-400 mb-3">{dateFormatted}</p>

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
        <div className="pt-1 text-xs space-y-1.5 border-t border-zinc-800/50">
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
            <p className="text-zinc-300 text-xs italic bg-zinc-800/40 p-2 rounded-lg line-clamp-2">
              "{activity.notes}"
            </p>
          )}
        </div>
      )}
    </div>
  );
};
