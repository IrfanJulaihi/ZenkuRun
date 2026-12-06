import { useEffect, useState } from 'react';
import { Banana, ChevronLeft, ChevronRight, Play, Pause, RotateCcw, Sparkles } from 'lucide-react';
import type { Activity } from '../../types/activity';
import { generateActivityCoachInsight } from '../../services/activityCoachFeedback';
import { WORKOUT_TYPES } from '../../utils/constants';
import { formatDistance, formatDuration, formatPace } from '../../utils/formatters';
import { parseActivityVideo } from '../../utils/activityVideo';
import { getWeekendRecap } from '../../utils/weekendRecap';
import { Modal } from '../common/Modal';
import { ActivityVideo } from './ActivityVideo';

function RunStats({ distance, duration, weightKg }: { distance: number; duration: number; weightKg: number }) {
  const calories = distance * weightKg;
  const showEnergy = Number.isFinite(calories) && calories > 0 && weightKg > 0 && distance > 0;
  // Approximate level-running energy cost: 1 kcal per kg per km.
  const bananaServings = Math.round(calories / 105 * 10) / 10;
  return (
    <dl className="grid grid-cols-3 gap-2 rounded-xl bg-[#090B0E] p-3 text-sm">
      <div><dt className="text-xs text-zinc-400">Distance</dt><dd className="mt-1 font-bold text-[#CCFF00]">{formatDistance(distance)} km</dd></div>
      <div><dt className="text-xs text-zinc-400">Time</dt><dd className="mt-1 font-bold">{formatDuration(duration)}</dd></div>
      <div><dt className="text-xs text-zinc-400">Pace</dt><dd className="mt-1 font-bold">{distance > 0 && duration > 0 ? `${formatPace(distance, duration)} /km` : '—'}</dd></div>
      {showEnergy && (
        <div className="col-span-3 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-zinc-800 pt-2">
          <dt className="text-xs text-zinc-400">Estimated calories burned</dt>
          <dd className="text-sm font-bold">{Math.round(calories).toLocaleString()} kcal</dd>
          <dd className="inline-flex items-center gap-1 text-xs text-yellow-300">
            <Banana aria-hidden="true" className="h-4 w-4" />
            {bananaServings < 0.1 ? 'Less than 0.1' : `About ${bananaServings.toLocaleString()}`} medium {bananaServings === 1 ? 'banana' : 'bananas'}
          </dd>
        </div>
      )}
    </dl>
  );
}

export function WeekendRecapDialog({ activities, onClose }: { activities: Activity[]; onClose: () => void }) {
  const [recap] = useState(() => getWeekendRecap(activities));
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [weight, setWeight] = useState('70');
  const { start, lastDay, runs, distanceKm, durationSeconds } = recap;
  const run = runs[scene];
  const insight = run ? generateActivityCoachInsight(run) : null;
  const finalRun = runs.at(-1);
  const takeaway = finalRun ? generateActivityCoachInsight(finalRun).suggestedNextLabel : null;
  const slideDuration = Math.max(6500, (insight?.feedback.trim().split(/\s+/).length ?? 0) * 330);
  const video = run?.videoUrl ? parseActivityVideo(run.videoUrl) : null;
  const timedSlide = Boolean(run && (!video || video.kind === 'link'));
  useEffect(() => {
    if (!playing || !timedSlide) return;
    const timer = window.setTimeout(() => setScene((current) => current + 1), slideDuration);
    return () => window.clearTimeout(timer);
  }, [playing, scene, slideDuration, timedSlide]);
  const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const button = 'inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-zinc-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40';

  return (
    <Modal isOpen onClose={onClose} title="Week 1 highlights" subtitle={dateFormat.formatRange(start, lastDay)} maxWidth="max-w-2xl">
      {runs.length === 0 ? (
        <p className="text-sm text-zinc-300">There are no logged runs for December 1–6.</p>
      ) : (
        <>
          <label className="flex flex-wrap items-center gap-2 text-xs text-zinc-300">
            Weight for calorie estimate (kg)
            <input type="number" min="1" step="any" inputMode="decimal" value={weight}
              onChange={(event) => setWeight(event.target.value)}
              className="w-20 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-sm text-white" />
          </label>
          {run ? (
            <section key={run.id} aria-label="Run in recap" className="space-y-3 rounded-xl border border-zinc-800 p-4">
              <header aria-live="polite">
                <p className="text-xs text-zinc-400">Run {scene + 1} of {runs.length} · {new Date(run.date).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}</p>
                <h4 className="mt-1 text-xl font-bold text-white">{(WORKOUT_TYPES[run.workoutType] ?? WORKOUT_TYPES.easy).label}</h4>
              </header>
              {run.videoUrl && <ActivityVideo url={run.videoUrl} initiallyShowPlayer autoPlay={playing} onEnded={() => setScene((current) => playing && current === scene ? current + 1 : current)} />}
              <RunStats distance={run.distanceKm} duration={run.durationSeconds} weightKg={Number(weight)} />
              {insight && (
                <aside aria-label="Coach Zenku comment" className="space-y-1 rounded-xl border border-[#CCFF00]/20 bg-[#CCFF00]/5 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#CCFF00]">
                    <Sparkles aria-hidden="true" size={14} /> Coach Zenku
                  </p>
                  <p className="text-sm font-bold text-white">{insight.headline}</p>
                  <p className="text-sm leading-relaxed text-zinc-300">{insight.feedback}</p>
                </aside>
              )}
            </section>
          ) : (
            <section aria-live="polite" className="space-y-3 rounded-xl border border-[#CCFF00]/25 p-4">
              <h4 className="text-xl font-bold text-white">Week 1 totals</h4>
              <p className="text-sm text-zinc-300">{runs.length} {runs.length === 1 ? 'run' : 'runs'} logged</p>
              <RunStats distance={distanceKm} duration={durationSeconds} weightKg={Number(weight)} />
              {takeaway && (
                <p className="text-sm text-zinc-300">
                  <strong className="text-[#CCFF00]">Coach’s note after the final run</strong>
                  <span className="mt-1 block">{takeaway}</span>
                </p>
              )}
            </section>
          )}

          <div className="flex flex-wrap justify-between gap-2">
            <button type="button" disabled={scene === 0} onClick={() => setScene(scene - 1)} className={button}>
              <ChevronLeft aria-hidden="true" size={16} /> Previous
            </button>
            {run && (
              <button type="button" onClick={() => setPlaying(!playing)} className={button}>
                {playing ? <Pause aria-hidden="true" size={16} /> : <Play aria-hidden="true" size={16} />}
                {playing ? 'Pause highlights' : 'Play highlights'}
              </button>
            )}
            {run ? (
              <button type="button" onClick={() => setScene(scene + 1)} className={button}>
                {scene === runs.length - 1 ? 'Week 1 totals' : 'Next run'} <ChevronRight aria-hidden="true" size={16} />
              </button>
            ) : (
              <button type="button" onClick={() => { setScene(0); setPlaying(false); }} className={button}>
                <RotateCcw aria-hidden="true" size={16} /> Start over
              </button>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}
