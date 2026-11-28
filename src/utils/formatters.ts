/**
 * Formatting utilities for ZenkuRun
 */

// Format seconds into "mm:ss" or "hh:mm:ss"
export function formatDuration(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0 || isNaN(totalSeconds)) return '00:00';
  
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);

  const pad = (n: number) => n.toString().padStart(2, '0');

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

// Format seconds into human readable e.g. "1h 45m" or "42m 15s"
export function formatDurationHuman(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0 || isNaN(totalSeconds)) return '0m';
  
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);

  if (hours > 0) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
}

// Calculate pace in seconds per kilometer
export function calculatePaceSeconds(distanceKm: number, durationSeconds: number): number {
  if (!distanceKm || distanceKm <= 0 || !durationSeconds || durationSeconds <= 0) return 0;
  return durationSeconds / distanceKm;
}

// Format pace into "m:ss /km" (e.g. "5:13 /km")
export function formatPace(distanceKm: number, durationSeconds: number): string {
  const paceSeconds = calculatePaceSeconds(distanceKm, durationSeconds);
  if (!paceSeconds || paceSeconds <= 0) return '--:--';
  return formatPaceFromSeconds(paceSeconds);
}

// Format pace from raw seconds per km
export function formatPaceFromSeconds(paceSeconds: number): string {
  if (!paceSeconds || paceSeconds <= 0 || !isFinite(paceSeconds)) return '--:--';
  
  const minutes = Math.floor(paceSeconds / 60);
  const seconds = Math.round(paceSeconds % 60);
  
  if (minutes > 30) return '>30:00'; // unreasonable slow / walked

  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${minutes}:${pad(seconds)}`;
}

// Calculate speed in km/h
export function calculateSpeedKmh(distanceKm: number, durationSeconds: number): number {
  if (!distanceKm || distanceKm <= 0 || !durationSeconds || durationSeconds <= 0) return 0;
  const hours = durationSeconds / 3600;
  return parseFloat((distanceKm / hours).toFixed(1));
}

// Format distance e.g. "12.45 km"
export function formatDistance(distanceKm: number): string {
  if (!distanceKm || distanceKm <= 0 || isNaN(distanceKm)) return '0.00';
  return distanceKm.toFixed(2);
}

// Format dates e.g. "Sat, Nov 28" or "Today at 7:30 AM"
export function formatActivityDate(isoDateString: string): string {
  if (!isoDateString) return '';
  try {
    const d = new Date(isoDateString);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    
    const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    if (isToday) {
      return `Today, ${timeStr}`;
    }

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) {
      return `Yesterday, ${timeStr}`;
    }

    return d.toLocaleDateString([], {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }) + `, ${timeStr}`;
  } catch {
    return isoDateString;
  }
}

// Format short date for charts/chips e.g. "Nov 28"
export function formatShortDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return dateStr;
  }
}
