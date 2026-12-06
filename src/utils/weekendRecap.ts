import type { Activity } from '../types/activity';

export function getWeekendRecap(activities: Activity[], now = new Date()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (start.getDay() + 1) % 7);
  const sunday = new Date(start);
  sunday.setDate(start.getDate() + 1);
  const end = new Date(start);
  end.setDate(start.getDate() + 2);

  const runs = activities
    .filter((run) => {
      const date = new Date(run.date);
      return date >= start && date < end && date <= now;
    })
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));

  return {
    start,
    sunday,
    runs,
    distanceKm: runs.reduce((total, run) => total + run.distanceKm, 0),
    durationSeconds: runs.reduce((total, run) => total + run.durationSeconds, 0),
  };
}
