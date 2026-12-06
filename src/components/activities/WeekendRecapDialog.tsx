import { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import type { Activity } from '../../types/activity';
import { WORKOUT_TYPES } from '../../utils/constants';
import { formatDistance, formatDuration, formatPace } from '../../utils/formatters';
import { getWeekendRecap } from '../../utils/weekendRecap';
import { Modal } from '../common/Modal';
import { ActivityVideo } from './ActivityVideo';

function RunStats({ distance, duration }: { distance: number; duration: number }) {
  return (
    <dl className="grid grid-cols-3 gap-2 rounded-xl bg-[#090B0E] p-3 text-sm">
      <div><dt className="text-xs text-zinc-400">Distance</dt><dd className="mt-1 font-bold text-[#CCFF00]">{formatDistance(distance)} km</dd></div>
      <div><dt className="text-xs text-zinc-400">Time</dt><dd className="mt-1 font-bold">{formatDuration(duration)}</dd></div>
      <div><dt className="text-xs text-zinc-400">Pace</dt><dd className="mt-1 font-bold">{distance > 0 && duration > 0 ? `${formatPace(distance, duration)} /km` : '—'}</dd></div>
    </dl>
  );
}

export function WeekendRecapDialog({ activities, onClose }: { activities: Activity[]; onClose: () => void }) {
  const [recap] = useState(() => getWeekendRecap(activities));
  const [scene, setScene] = useState(0);
  const { start, sunday, runs, distanceKm, durationSeconds } = recap;
  const run = runs[scene];
  const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const button = 'inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-zinc-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40';

  return (
    <Modal isOpen onClose={onClose} title="Weekend recap" subtitle={dateFormat.formatRange(start, sunday)} maxWidth="max-w-2xl">
      {runs.length === 0 ? (
        <p className="text-sm text-zinc-300">There are no logged runs for this weekend yet.</p>
      ) : (
        <>
          {run ? (
            <section key={run.id} aria-label="Run in recap" className="space-y-3 rounded-xl border border-zinc-800 p-4">
              <header aria-live="polite">
                <p className="text-xs text-zinc-400">Run {scene + 1} of {runs.length} · {new Date(run.date).toLocaleDateString(undefined, { weekday: 'long' })}</p>
                <h4 className="mt-1 text-xl font-bold text-white">{(WORKOUT_TYPES[run.workoutType] ?? WORKOUT_TYPES.easy).label}</h4>
              </header>
              {run.videoUrl && <ActivityVideo url={run.videoUrl} initiallyShowPlayer onEnded={() => setScene((current) => current === scene ? current + 1 : current)} />}
              <RunStats distance={run.distanceKm} duration={run.durationSeconds} />
            </section>
          ) : (
            <section aria-live="polite" className="space-y-3 rounded-xl border border-[#CCFF00]/25 p-4">
              <h4 className="text-xl font-bold text-white">Weekend totals</h4>
              <p className="text-sm text-zinc-300">{runs.length} {runs.length === 1 ? 'run' : 'runs'} logged</p>
              <RunStats distance={distanceKm} duration={durationSeconds} />
            </section>
          )}

          <div className="flex flex-wrap justify-between gap-2">
            <button type="button" disabled={scene === 0} onClick={() => setScene(scene - 1)} className={button}>
              <ChevronLeft aria-hidden="true" size={16} /> Previous
            </button>
            {run ? (
              <button type="button" onClick={() => setScene(scene + 1)} className={button}>
                {scene === runs.length - 1 ? 'Weekend totals' : 'Next run'} <ChevronRight aria-hidden="true" size={16} />
              </button>
            ) : (
              <button type="button" onClick={() => setScene(0)} className={button}>
                <RotateCcw aria-hidden="true" size={16} /> Start over
              </button>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}
