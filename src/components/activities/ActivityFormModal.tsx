import { parseActivityVideo } from '../../utils/activityVideo';
import React, { useState, useEffect } from 'react';
import { Activity, ActivityFormData, TerrainType, WorkoutType, RunFeeling } from '../../types/activity';
import { RunningShoe } from '../../types/gear';
import { WORKOUT_TYPES, POPULAR_RUNNING_LOCATIONS } from '../../utils/constants';
import { calculatePaceSeconds, calculateSpeedKmh, formatPaceFromSeconds } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { Timer, Zap, Heart, Compass, Smile, Gauge, Tag, MapPin } from 'lucide-react';

interface ActivityFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Omit<Activity, 'id' | 'createdAt' | 'updatedAt'>) => Promise<any>;
  editingActivity?: Activity | null;
  shoes?: RunningShoe[];
  defaultShoeId?: string;
}

export const ActivityFormModal: React.FC<ActivityFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingActivity,
  shoes = [],
  defaultShoeId = '',
}) => {
  const [formData, setFormData] = useState<ActivityFormData>({
    date: new Date().toISOString().slice(0, 16),
    distanceKm: '',
    hours: '0',
    minutes: '30',
    seconds: '00',
    workoutType: 'easy',
    location: '',
    videoUrl: '',
    avgHeartRate: '',
    maxHeartRate: '',
    effort: 5,
    cadence: '',
    terrain: 'road',
    feeling: 'good',
    shoeId: defaultShoeId,
    notes: '',
  });

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingActivity) {
      const d = new Date(editingActivity.date);
      // Format as local YYYY-MM-DDTHH:MM
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const hours = String(d.getHours()).padStart(2, '0');
      const minutes = String(d.getMinutes()).padStart(2, '0');
      const dateLocal = `${year}-${month}-${day}T${hours}:${minutes}`;

      const totalSec = editingActivity.durationSeconds;
      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;

      setFormData({
        date: dateLocal,
        distanceKm: editingActivity.distanceKm.toString(),
        hours: h.toString(),
        minutes: m.toString().padStart(2, '0'),
        seconds: s.toString().padStart(2, '0'),
        workoutType: editingActivity.workoutType,
        location: editingActivity.location || '',
        videoUrl: editingActivity.videoUrl || '',
        avgHeartRate: editingActivity.avgHeartRate ? editingActivity.avgHeartRate.toString() : '',
        maxHeartRate: editingActivity.maxHeartRate ? editingActivity.maxHeartRate.toString() : '',
        effort: editingActivity.effort,
        cadence: editingActivity.cadence ? editingActivity.cadence.toString() : '',
        terrain: editingActivity.terrain || 'road',
        feeling: editingActivity.feeling || 'good',
        shoeId: editingActivity.shoeId || '',
        notes: editingActivity.notes || '',
      });
    } else {
      // Default new run
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const dateLocal = `${year}-${month}-${day}T${hours}:${minutes}`;

      setFormData({
        date: dateLocal,
        distanceKm: '',
        hours: '0',
        minutes: '30',
        seconds: '00',
        workoutType: 'easy',
        location: '',
        videoUrl: '',
        avgHeartRate: '',
        maxHeartRate: '',
        effort: 5,
        cadence: '172',
        terrain: 'road',
        feeling: 'good',
        shoeId: defaultShoeId,
        notes: '',
      });
    }
    setError(null);
  }, [editingActivity, isOpen, defaultShoeId]);

  // Live Pace & Speed Calculation
  const distNum = parseFloat(formData.distanceKm) || 0;
  const totalSeconds =
    (parseInt(formData.hours) || 0) * 3600 +
    (parseInt(formData.minutes) || 0) * 60 +
    (parseInt(formData.seconds) || 0);

  const paceSec = distNum > 0 && totalSeconds > 0 ? calculatePaceSeconds(distNum, totalSeconds) : 0;
  const livePaceFormatted = paceSec > 0 ? formatPaceFromSeconds(paceSec) : '--:--';
  const liveSpeedKmh = distNum > 0 && totalSeconds > 0 ? calculateSpeedKmh(distNum, totalSeconds) : 0;

  const getEffortLabel = (effort: number) => {
    switch (effort) {
      case 1:
      case 2:
        return 'Very Light (Active recovery / Warmup)';
      case 3:
      case 4:
        return 'Easy Conversational (Aerobic Zone 2)';
      case 5:
      case 6:
        return 'Moderate / Marathon Effort (Zone 3)';
      case 7:
      case 8:
        return 'Hard / Half-Marathon Threshold (Zone 4)';
      case 9:
      case 10:
        return 'Maximum Effort / 5K Sprint (VO2 Max)';
      default:
        return 'Moderate';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!distNum || distNum <= 0) {
      setError('Please enter a valid distance greater than 0.');
      return;
    }
    if (totalSeconds <= 0) {
      setError('Please enter a valid duration.');
      return;
    }

    const enteredVideo = formData.videoUrl.trim();
    const video = enteredVideo ? parseActivityVideo(enteredVideo) : null;
    if (enteredVideo && !video) {
      setError('Enter a valid HTTPS link for your run video.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const payload = {
        date: new Date(formData.date).toISOString(),
        distanceKm: parseFloat(distNum.toFixed(2)),
        durationSeconds: totalSeconds,
        workoutType: formData.workoutType,
        location: formData.location.trim() || undefined,
        videoUrl: video?.url ?? null,
        avgHeartRate: formData.avgHeartRate ? parseInt(formData.avgHeartRate, 10) : undefined,
        maxHeartRate: formData.maxHeartRate ? parseInt(formData.maxHeartRate, 10) : undefined,
        effort: formData.effort,
        cadence: formData.cadence ? parseInt(formData.cadence, 10) : undefined,
        terrain: formData.terrain,
        feeling: formData.feeling,
        shoeId: formData.shoeId || undefined,
        notes: formData.notes.trim() || undefined,
      };

      await onSave(payload);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save activity.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingActivity ? 'Edit Activity' : 'Log Running Activity'}
      subtitle="Track your workouts with real metrics for personalized coaching."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium">
            {error}
          </div>
        )}

        {/* Live Metrics Header Bar */}
        <div className="p-3.5 rounded-xl bg-[#090B0E] border border-zinc-800 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-semibold block">
              Calculated Pace
            </span>
            <span className="text-xl font-black text-[#CCFF00] font-mono">
              {livePaceFormatted} <span className="text-xs text-zinc-400 font-sans">/km</span>
            </span>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-semibold block">
              Speed
            </span>
            <span className="text-sm font-bold text-white font-mono">
              {liveSpeedKmh} <span className="text-xs text-zinc-400 font-sans">km/h</span>
            </span>
          </div>
        </div>

        {/* Date and Workout Type */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Date & Time</label>
            <input
              type="datetime-local"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-[#CCFF00]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Workout Type</label>
            <select
              value={formData.workoutType}
              onChange={(e) => setFormData({ ...formData, workoutType: e.target.value as WorkoutType })}
              className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-[#CCFF00]"
            >
              {(Object.keys(WORKOUT_TYPES) as WorkoutType[]).map((type) => (
                <option key={type} value={type}>
                  {WORKOUT_TYPES[type].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Distance & Duration Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Distance */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Distance (<span className="text-[#CCFF00]">km</span>) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.1"
              max="150"
              placeholder="e.g. 10.50"
              value={formData.distanceKm}
              onChange={(e) => setFormData({ ...formData, distanceKm: e.target.value })}
              className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-base font-bold text-white focus:outline-none focus:border-[#CCFF00] font-mono"
              required
            />
          </div>

          {/* Duration */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1 flex items-center gap-1">
              <Timer className="w-3.5 h-3.5 text-zinc-400" />
              Duration (HH : MM : SS) *
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              <input
                type="number"
                min="0"
                max="24"
                placeholder="0"
                value={formData.hours}
                onChange={(e) => setFormData({ ...formData, hours: e.target.value })}
                className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-2 py-2 text-center text-sm font-bold text-white focus:outline-none focus:border-[#CCFF00] font-mono"
              />
              <input
                type="number"
                min="0"
                max="59"
                placeholder="00"
                value={formData.minutes}
                onChange={(e) => setFormData({ ...formData, minutes: e.target.value })}
                className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-2 py-2 text-center text-sm font-bold text-white focus:outline-none focus:border-[#CCFF00] font-mono"
                required
              />
              <input
                type="number"
                min="0"
                max="59"
                placeholder="00"
                value={formData.seconds}
                onChange={(e) => setFormData({ ...formData, seconds: e.target.value })}
                className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-2 py-2 text-center text-sm font-bold text-white focus:outline-none focus:border-[#CCFF00] font-mono"
              />
            </div>
          </div>
        </div>

        {/* Shoe Gear Selector */}
        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1 flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-[#CCFF00]" />
            Running Shoes / Gear
          </label>
          <select
            value={formData.shoeId}
            onChange={(e) => setFormData({ ...formData, shoeId: e.target.value })}
            className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-[#CCFF00]"
          >
            <option value="">No shoe selected</option>
            {shoes.map((shoe) => (
              <option key={shoe.id} value={shoe.id}>
                {shoe.name} ({shoe.brand}) — {shoe.currentMileageKm} km
              </option>
            ))}
          </select>
        </div>

        {/* Effort RPE Slider */}
        <div className="p-3 bg-[#181D26]/70 border border-zinc-800 rounded-xl space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-[#CCFF00]" />
              Effort Level (RPE 1-10)
            </label>
            <span className="text-xs font-black text-[#CCFF00] px-2 py-0.5 rounded bg-black/60 font-mono">
              {formData.effort} / 10
            </span>
          </div>
          <input
            type="range"
            min="1"
            max="10"
            value={formData.effort}
            onChange={(e) => setFormData({ ...formData, effort: parseInt(e.target.value, 10) })}
            className="w-full accent-[#CCFF00] h-1.5 bg-zinc-700 rounded-lg cursor-pointer"
          />
          <p className="text-[11px] text-zinc-400">{getEffortLabel(formData.effort)}</p>
        </div>

        {/* Biometrics: Heart Rate & Cadence */}
        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-300 mb-1 flex items-center gap-1">
              <Heart className="w-3 h-3 text-rose-400" />
              Avg HR (bpm)
            </label>
            <input
              type="number"
              min="40"
              max="240"
              placeholder="e.g. 152"
              value={formData.avgHeartRate}
              onChange={(e) => setFormData({ ...formData, avgHeartRate: e.target.value })}
              className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-2.5 py-1.5 text-xs sm:text-sm text-white focus:outline-none focus:border-[#CCFF00] font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Max HR (bpm)</label>
            <input
              type="number"
              min="60"
              max="240"
              placeholder="e.g. 176"
              value={formData.maxHeartRate}
              onChange={(e) => setFormData({ ...formData, maxHeartRate: e.target.value })}
              className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-2.5 py-1.5 text-xs sm:text-sm text-white focus:outline-none focus:border-[#CCFF00] font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-300 mb-1 flex items-center gap-1">
              <Zap className="w-3 h-3 text-[#CCFF00]" />
              Cadence (spm)
            </label>
            <input
              type="number"
              min="100"
              max="230"
              placeholder="e.g. 174"
              value={formData.cadence}
              onChange={(e) => setFormData({ ...formData, cadence: e.target.value })}
              className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-2.5 py-1.5 text-xs sm:text-sm text-white focus:outline-none focus:border-[#CCFF00] font-mono"
            />
          </div>
        </div>

        {/* Terrain & Perceived Feeling */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-300 mb-1 flex items-center gap-1">
              <Compass className="w-3 h-3 text-sky-400" />
              Terrain
            </label>
            <select
              value={formData.terrain}
              onChange={(e) => setFormData({ ...formData, terrain: e.target.value as TerrainType })}
              className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
            >
              <option value="road">Road / Pavement</option>
              <option value="trail">Trail / Forest</option>
              <option value="track">Synthetic Track</option>
              <option value="treadmill">Treadmill</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-300 mb-1 flex items-center gap-1">
              <Smile className="w-3 h-3 text-emerald-400" />
              Feeling
            </label>
            <select
              value={formData.feeling}
              onChange={(e) => setFormData({ ...formData, feeling: e.target.value as RunFeeling })}
              className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
            >
              <option value="superb">Superb (Flying)</option>
              <option value="good">Good (Strong & Smooth)</option>
              <option value="neutral">Neutral (Standard)</option>
              <option value="tough">Tough (Heavy legs)</option>
              <option value="exhausted">Exhausted (Struggled)</option>
            </select>
          </div>
        </div>

        {/* Place / Route Location Selector */}
        <label className="block text-xs font-semibold text-zinc-300">
          Run video link <span className="font-normal text-zinc-400">(optional)</span>
          <input type="url" placeholder="YouTube, Google Drive, or video file URL"
            value={formData.videoUrl}
            onChange={(event) => setFormData({ ...formData, videoUrl: event.target.value })}
            className="mt-1 block w-full rounded-xl border border-zinc-700 bg-[#181D26] px-3 py-2 text-xs text-white focus:border-[#CCFF00] focus:outline-none"
          />
        </label>

        <div>
          <label className="block text-[11px] font-semibold text-zinc-300 mb-1 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#CCFF00]" />
              Running Location / Route
            </span>
            <span className="text-[10px] text-zinc-400 font-normal">Optional</span>
          </label>

          <input
            type="text"
            placeholder="Type or select a route (e.g. Waterfront Park Loop, Stadium Track)..."
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
          />

          {/* Location Quick Selection Chips */}
          <div className="flex flex-wrap gap-1.5 mt-2">
            {POPULAR_RUNNING_LOCATIONS.map((loc) => {
              const isSelected = formData.location === loc;
              return (
                <button
                  type="button"
                  key={loc}
                  onClick={() => setFormData({ ...formData, location: isSelected ? '' : loc })}
                  className={`text-[10px] px-2 py-0.5 rounded-lg border transition ${
                    isSelected
                      ? 'bg-[#CCFF00]/15 border-[#CCFF00] text-[#CCFF00] font-bold'
                      : 'bg-zinc-800/80 border-zinc-700/60 text-zinc-400 hover:text-white hover:border-zinc-600'
                  }`}
                >
                  {loc}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1">
            Workout Notes & Reflections
          </label>
          <textarea
            rows={2}
            placeholder="Weather, nutrition, pacing strategy, course notes..."
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00] resize-none"
          />
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-800/80 hover:bg-zinc-800 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2 rounded-xl text-xs font-bold text-black bg-[#CCFF00] hover:bg-[#d4ff24] shadow-md shadow-[#CCFF00]/20 transition disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : editingActivity ? 'Save Changes' : 'Log Activity'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
