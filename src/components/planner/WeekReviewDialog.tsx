import { useState } from 'react';
import type { Activity } from '../../types/activity';
import type { HalfMarathonGoal } from '../../types/goal';
import type { WeeklyPlan } from '../../types/planner';
import { reviewTrainingWeek, type WeekAdjustment } from '../../services/plannerService';
import { formatDistance } from '../../utils/formatters';
import { Modal } from '../common/Modal';

interface WeekReviewDialogProps {
  plan: WeeklyPlan;
  activities: Activity[];
  goal: HalfMarathonGoal;
  onApply: (adjustment: WeekAdjustment) => Promise<WeeklyPlan>;
  onClose: () => void;
}

export function WeekReviewDialog({ plan, activities, goal, onApply, onClose }: WeekReviewDialogProps) {
  const { plannedKm, loggedKm, completedSessions, adjustment } = reviewTrainingWeek(plan, activities);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [error, setError] = useState('');

  const apply = async () => {
    if (!adjustment || status !== 'idle') return;
    setStatus('saving');
    try {
      await onApply(adjustment);
      setStatus('saved');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Couldn’t update the Weekly Planner.');
      setStatus('error');
    }
  };

  return (
    <Modal isOpen title="Review my week" onClose={onClose}>
      <dl className="grid grid-cols-2 gap-3 rounded-xl bg-zinc-900 p-4 text-sm">
        <div><dt className="text-zinc-400">Logged distance</dt><dd>{formatDistance(loggedKm)} km</dd></div>
        <div><dt className="text-zinc-400">Planned distance</dt><dd>{formatDistance(plannedKm)} km</dd></div>
        <div><dt className="text-zinc-400">Sessions completed</dt><dd>{completedSessions} / {plan.workouts.length}</dd></div>
        <div><dt className="text-zinc-400">Half-marathon readiness</dt><dd>{goal.readinessPercentage}%</dd></div>
      </dl>
      {adjustment && status !== 'saved' && (
        <section className="space-y-2 rounded-xl border border-zinc-700 p-4 text-sm">
          <h4 className="font-bold text-white">Tomorrow: {adjustment.workout.title} → Rest &amp; Recovery</h4>
          <p>Today’s demanding run was followed by another demanding session in the plan. A rest day gives you more time to recover before the next workout.</p>
          <p>Planned distance goes from {formatDistance(plannedKm)} km to {formatDistance(plannedKm - (adjustment.workout.targetDistanceKm ?? 0))} km.</p>
        </section>
      )}
      {!adjustment && status === 'idle' && <p className="text-sm text-zinc-400">Coach has no schedule change to suggest for tomorrow.</p>}
      {status === 'saved' && <p role="status" className="text-sm text-emerald-300">Recovery day saved to your Weekly Planner.</p>}
      {status === 'error' && <p role="alert" className="text-sm text-amber-300">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-lg bg-zinc-800 px-4 py-2 text-sm">
          {adjustment && status === 'idle' ? 'Keep plan' : 'Done'}
        </button>
        {adjustment && (status === 'idle' || status === 'saving') && (
          <button type="button" onClick={apply} disabled={status === 'saving'} className="rounded-lg bg-[#CCFF00] px-4 py-2 text-sm font-bold text-black disabled:opacity-60">
            {status === 'saving' ? 'Saving…' : 'Apply change'}
          </button>
        )}
      </div>
    </Modal>
  );
}
