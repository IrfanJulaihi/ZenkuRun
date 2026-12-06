import type { Activity } from '../types/activity';

export function getWeekendRecap(activities: Activity[]) {
  const start = new Date(2026, 11, 1);
  const lastDay = new Date(2026, 11, 6);
  const end = new Date(2026, 11, 7);

  const runs = activities
    .filter((run) => {
      const date = new Date(run.date);
      return date >= start && date < end;
    })
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));

  return {
    start,
    lastDay,
    runs,
    distanceKm: runs.reduce((total, run) => total + run.distanceKm, 0),
    durationSeconds: runs.reduce((total, run) => total + run.durationSeconds, 0),
  };
}
