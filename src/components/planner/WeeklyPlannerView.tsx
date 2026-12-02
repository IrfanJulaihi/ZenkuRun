import React, { useState } from 'react';
import { CalendarPlan, PlannedWorkout } from '../../types/planner';
import { WorkoutType } from '../../types/activity';
import { formatDistance, formatDuration, formatPace } from '../../utils/formatters';
import { WORKOUT_TYPES } from '../../utils/constants';
import { CalendarDays, CheckCircle2, Circle, Edit3, RotateCcw, Target, Heart, Zap, Info } from 'lucide-react';
import { Modal } from '../common/Modal';

interface WeeklyPlannerViewProps {
  plan: CalendarPlan | null;
  onToggleComplete: (workoutId: string) => Promise<any>;
  onUpdateWorkout: (workoutId: string, updates: Partial<PlannedWorkout>) => Promise<any>;
  onReviewWeek: () => void;
  onResetPreset: (preset: 'hm_150' | 'base_building' | 'taper_recovery') => Promise<any>;
}

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const WeeklyPlannerView: React.FC<WeeklyPlannerViewProps> = ({
  plan,
  onToggleComplete,
  onUpdateWorkout,
  onResetPreset,
  onReviewWeek,
}) => {
  const [editingWorkout, setEditingWorkout] = useState<PlannedWorkout | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editDist, setEditDist] = useState('');
  const [editPace, setEditPace] = useState('');
  const [editHeartRate, setEditHeartRate] = useState('');
  const [editZone, setEditZone] = useState('');
  const [presetDropdown, setPresetDropdown] = useState(false);
  const [viewMode, setViewMode] = useState<'both' | 'pace' | 'hr'>('both');

  if (!plan) return null;

  const completedCount = plan.workouts.filter((w) => w.isCompleted).length;
  const progressPercent = Math.round((completedCount / plan.workouts.length) * 100);

  const openEditModal = (workout: PlannedWorkout) => {
    setEditingWorkout(workout);
    setEditTitle(workout.title);
    setEditDesc(workout.description);
    setEditDist(workout.targetDistanceKm?.toString() || '');
    setEditPace(workout.targetPace || '');
    setEditHeartRate(workout.targetHeartRate || '');
    setEditZone(workout.targetZone || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWorkout) return;
    await onUpdateWorkout(editingWorkout.id, {
      title: editTitle,
      description: editDesc,
      targetDistanceKm: editDist ? parseFloat(editDist) : undefined,
      targetPace: editPace || undefined,
      targetHeartRate: editHeartRate || undefined,
      targetZone: editZone || undefined,
    });
    setEditingWorkout(null);
  };

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-[#CCFF00]" />
            Weekly Training Planner
          </h2>
          <p className="text-xs text-zinc-400">
            {plan.name} • <span className="text-[#CCFF00] font-semibold">{plan.focus}</span>
          </p>
        </div>

        <button type="button" onClick={onReviewWeek} className="rounded-xl border border-[#CCFF00]/30 px-3 py-2 text-xs font-bold text-[#CCFF00]">
          Review my week
        </button>

        {/* Preset Selector */}
        <div className="relative">
          <button
            onClick={() => setPresetDropdown(!presetDropdown)}
            className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl bg-zinc-800 text-zinc-200 hover:text-white border border-zinc-700/80 transition"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#CCFF00]" />
            <span>Load Plan Preset</span>
          </button>

          {presetDropdown && (
            <div className="absolute right-0 mt-1 w-56 bg-[#161B22] border border-zinc-800 rounded-xl shadow-2xl py-1 z-30">
              <button
                onClick={() => {
                  onResetPreset('hm_150');
                  setPresetDropdown(false);
                }}
                className="w-full text-left px-3 py-2 text-xs font-medium text-white hover:bg-zinc-800 flex items-center justify-between"
              >
                <span>Sub-1:50 Half-Marathon</span>
                <span className="text-[10px] text-[#CCFF00] font-bold">Default</span>
              </button>
              <button
                onClick={() => {
                  onResetPreset('base_building');
                  setPresetDropdown(false);
                }}
                className="w-full text-left px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
              >
                Aerobic Base Building
              </button>
              <button
                onClick={() => {
                  onResetPreset('taper_recovery');
                  setPresetDropdown(false);
                }}
                className="w-full text-left px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
              >
                Race Week Taper & Peaking
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Weekly Progress Banner & Target Mode Filter */}
      <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1">
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Weekly Completion
              </span>
              <span className="text-sm font-black font-mono text-[#CCFF00]">
                {completedCount} / {plan.workouts.length} Sessions ({progressPercent}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-[#CCFF00] transition-all duration-500 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Toggle View Mode: Pace, HR, or Both */}
          <div className="flex items-center gap-1 bg-[#090B0E] p-1 rounded-xl border border-zinc-800/80 shrink-0">
            <button
              onClick={() => setViewMode('both')}
              className={`px-3 py-1.5 text-[11px] font-bold rounded-lg transition ${
                viewMode === 'both' ? 'bg-[#CCFF00] text-black shadow-md' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Both (Pace & HR)
            </button>
            <button
              onClick={() => setViewMode('pace')}
              className={`px-3 py-1.5 text-[11px] font-bold rounded-lg transition ${
                viewMode === 'pace' ? 'bg-[#CCFF00] text-black shadow-md' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Pace Target
            </button>
            <button
              onClick={() => setViewMode('hr')}
              className={`px-3 py-1.5 text-[11px] font-bold rounded-lg transition ${
                viewMode === 'hr' ? 'bg-[#CCFF00] text-black shadow-md' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Heart Rate Zone
            </button>
          </div>
        </div>

        {/* Informative Guidance Banner */}
        <div className="text-[11px] text-zinc-400 bg-black/40 rounded-xl p-3 border border-zinc-800/80 flex items-center justify-between flex-wrap gap-2">
          <span>
            💡 <strong className="text-zinc-200">How targets are prescribed:</strong> Easy & Long runs are guided by <strong className="text-rose-400">Heart Rate Zone 2 (135–148 bpm)</strong> for aerobic mitochondria. Speed & Tempo runs are anchored by <strong className="text-[#CCFF00]">Race Pace (5:05–5:13 /km)</strong> and <strong className="text-amber-400">Threshold HR (162–172 bpm)</strong>.
          </span>
          <span className="font-mono text-[10px] text-[#CCFF00] bg-[#CCFF00]/10 px-2 py-0.5 rounded border border-[#CCFF00]/20">
            HM Goal: 21.1 km @ 5:13/km (1:49:59)
          </span>
        </div>
      </div>

      {/* Days of Week Workouts List */}
      <div className="space-y-3">
        {plan.workouts.map((workout) => {
          const { loggedRun } = workout;
          const dayName = DAY_NAMES[workout.dayIndex];
          const isRest = workout.workoutType === 'rest';
          const isCrossTrain = workout.workoutType === 'cross_train';
          const typeInfo = workout.workoutType in WORKOUT_TYPES
            ? WORKOUT_TYPES[workout.workoutType as WorkoutType]
            : null;

          return (
            <div
              key={workout.id}
              className={`bg-[#12151B] border rounded-2xl p-4 transition ${
                workout.isCompleted
                  ? 'border-emerald-500/40 bg-emerald-500/5'
                  : 'border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {/* Completion Toggle */}
                  <button
                    disabled={Boolean(loggedRun)}
                    aria-label={loggedRun ? 'Completed from run log' : workout.isCompleted ? 'Mark incomplete' : 'Mark complete'}
                    onClick={() => onToggleComplete(workout.id)}
                    className="mt-0.5 text-zinc-500 hover:text-[#CCFF00] transition"
                  >
                    {workout.isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 fill-emerald-500/20" />
                    ) : (
                      <Circle className="w-5 h-5 text-zinc-600 hover:text-zinc-400" />
                    )}
                  </button>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-xs font-black uppercase text-zinc-400 tracking-wider">
                        {dayName}
                      </span>
                      {typeInfo && (
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${typeInfo.badgeBg} ${typeInfo.badgeText}`}
                        >
                          {typeInfo.label}
                        </span>
                      )}
                      {isRest && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-zinc-800 text-zinc-400">
                          Rest Day
                        </span>
                      )}
                      {isCrossTrain && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-zinc-800 text-zinc-300">
                          Cross Training
                        </span>
                      )}
                    </div>

                    {loggedRun && (
                      <div className="mb-2">
                        <h4 className="text-sm font-bold text-emerald-300">
                          Logged {WORKOUT_TYPES[loggedRun.workoutType].label}
                        </h4>
                        <p className="mt-1 text-xs text-zinc-300">
                          {formatDistance(loggedRun.distanceKm)} km · {formatDuration(loggedRun.durationSeconds)}
                          {loggedRun.distanceKm > 0 && loggedRun.durationSeconds > 0 &&
                            ` · ${formatPace(loggedRun.distanceKm, loggedRun.durationSeconds)} /km`}
                        </p>
                      </div>
                    )}

                    <h4
                      className={`text-sm sm:text-base font-bold ${
                        loggedRun ? 'text-zinc-400' : workout.isCompleted ? 'line-through text-zinc-500' : 'text-white'
                      }`}
                    >
                      {loggedRun && 'Planned · '}{workout.title}
                    </h4>

                    {workout.description && (
                      <p className="text-xs text-zinc-400 mt-1">{workout.description}</p>
                    )}

                    {/* Targets (Distance, Pace, Heart Rate) */}
                    {(workout.targetDistanceKm || workout.targetPace || workout.targetHeartRate) && (
                      <div className="flex flex-wrap items-center gap-2 mt-2.5 text-xs font-mono">
                        {workout.targetDistanceKm && (
                          <span className="flex items-center gap-1 bg-[#090B0E] px-2.5 py-1 rounded-lg border border-zinc-800 text-zinc-300">
                            <Target className="w-3 h-3 text-[#CCFF00]" />
                            {workout.targetDistanceKm} km
                          </span>
                        )}

                        {(viewMode === 'both' || viewMode === 'pace') && workout.targetPace && (
                          <span className="flex items-center gap-1 bg-[#090B0E] px-2.5 py-1 rounded-lg border border-zinc-800 text-[#CCFF00]">
                            <Zap className="w-3 h-3 text-[#CCFF00]" />
                            Pace: {workout.targetPace}
                          </span>
                        )}

                        {(viewMode === 'both' || viewMode === 'hr') && workout.targetHeartRate && (
                          <span className="flex items-center gap-1 bg-[#090B0E] px-2.5 py-1 rounded-lg border border-zinc-800 text-rose-400">
                            <Heart className="w-3 h-3 text-rose-400" />
                            HR: {workout.targetHeartRate}
                          </span>
                        )}

                        {workout.targetZone && (
                          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-400 border border-zinc-700/50">
                            {workout.targetZone}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Edit Button */}
                <button
                  onClick={() => openEditModal(workout)}
                  className="p-1.5 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded-lg transition"
                  title="Customize planned workout"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Workout Modal */}
      {editingWorkout && (
        <Modal
          isOpen={true}
          onClose={() => setEditingWorkout(null)}
          title="Customize Planned Workout"
          subtitle={`Adjust schedule for ${DAY_NAMES[editingWorkout.dayIndex]}`}
        >
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Workout Title</label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Target Distance (km)</label>
              <input
                type="number"
                step="0.1"
                placeholder="e.g. 10"
                value={editDist}
                onChange={(e) => setEditDist(e.target.value)}
                className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Target Pace (e.g. 5:13 /km)</label>
                <input
                  type="text"
                  placeholder="e.g. 5:13 /km"
                  value={editPace}
                  onChange={(e) => setEditPace(e.target.value)}
                  className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Target Heart Rate (bpm)</label>
                <input
                  type="text"
                  placeholder="e.g. 135 - 148 bpm (Zone 2)"
                  value={editHeartRate}
                  onChange={(e) => setEditHeartRate(e.target.value)}
                  className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Intensity Zone Label</label>
              <input
                type="text"
                placeholder="e.g. Zone 2 - Aerobic Base"
                value={editZone}
                onChange={(e) => setEditZone(e.target.value)}
                className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Instructions & Purpose</label>
              <textarea
                rows={2}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00] resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingWorkout(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold text-black bg-[#CCFF00]"
              >
                Save Workout
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
