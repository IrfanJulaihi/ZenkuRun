import React, { useState } from 'react';
import { RecoveryCheckIn, SorenessArea } from '../../types/recovery';
import { calculateReadinessScore } from '../../utils/calculations';
import { HeartPulse, Moon, Zap, Activity as ActivityIcon, CheckCircle2, Trash2 } from 'lucide-react';
import { BodyMuscleMap } from './BodyMuscleMap';

interface RecoveryCheckInViewProps {
  checkIns: RecoveryCheckIn[];
  todayCheckIn: RecoveryCheckIn | null;
  onSaveCheckIn: (data: Omit<RecoveryCheckIn, 'id' | 'createdAt' | 'readinessScore'>) => Promise<any>;
  onDeleteCheckIn: (id: string) => Promise<any>;
}

const MUSCLE_AREAS: { id: SorenessArea; label: string }[] = [
  { id: 'calves', label: 'Calves / Achilles' },
  { id: 'hamstrings', label: 'Hamstrings' },
  { id: 'quads', label: 'Quadriceps' },
  { id: 'glutes', label: 'Glutes / Piriformis' },
  { id: 'shins_ankles', label: 'Shins / Ankles' },
  { id: 'lower_back', label: 'Lower Back' },
  { id: 'hips', label: 'Hips / IT Band' },
  { id: 'feet', label: 'Plantar / Feet' },
  { id: 'none', label: 'No Soreness (Fresh)' },
];

export const RecoveryCheckInView: React.FC<RecoveryCheckInViewProps> = ({
  checkIns,
  todayCheckIn,
  onSaveCheckIn,
  onDeleteCheckIn,
}) => {
  const [sleepHours, setSleepHours] = useState<number>(todayCheckIn ? todayCheckIn.sleepHours : 7.5);
  const [sleepQuality, setSleepQuality] = useState<number>(todayCheckIn ? todayCheckIn.sleepQuality : 4);
  const [muscleSoreness, setMuscleSoreness] = useState<number>(todayCheckIn ? todayCheckIn.muscleSoreness : 3);
  const [sorenessAreas, setSorenessAreas] = useState<SorenessArea[]>(
    todayCheckIn ? todayCheckIn.sorenessAreas : ['none']
  );
  const [energyLevel, setEnergyLevel] = useState<number>(todayCheckIn ? todayCheckIn.energyLevel : 7);
  const [mentalReadiness, setMentalReadiness] = useState<number>(todayCheckIn ? todayCheckIn.mentalReadiness : 8);
  const [restingHeartRate, setRestingHeartRate] = useState<string>(
    todayCheckIn && todayCheckIn.restingHeartRate ? todayCheckIn.restingHeartRate.toString() : ''
  );
  const [notes, setNotes] = useState<string>(todayCheckIn?.notes || '');
  const [isSaved, setIsSaved] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Live Readiness Calculation
  const liveReadiness = calculateReadinessScore({
    sleepHours,
    sleepQuality,
    muscleSoreness,
    energyLevel,
    mentalReadiness,
    sorenessAreasCount: sorenessAreas.includes('none') ? 0 : sorenessAreas.length,
  });

  const toggleSorenessArea = (area: SorenessArea) => {
    if (area === 'none') {
      setSorenessAreas(['none']);
      return;
    }
    const filtered = sorenessAreas.filter((a) => a !== 'none');
    if (filtered.includes(area)) {
      const next = filtered.filter((a) => a !== area);
      setSorenessAreas(next.length > 0 ? next : ['none']);
    } else {
      setSorenessAreas([...filtered, area]);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const todayDate = new Date().toISOString().split('T')[0];
      await onSaveCheckIn({
        date: todayDate,
        sleepHours,
        sleepQuality,
        muscleSoreness,
        sorenessAreas,
        energyLevel,
        mentalReadiness,
        restingHeartRate: restingHeartRate ? parseInt(restingHeartRate, 10) : undefined,
        notes: notes.trim() || undefined,
      });
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getReadinessColor = (score: number) => {
    if (score >= 80) return 'text-[#CCFF00] border-[#CCFF00] bg-[#CCFF00]/10';
    if (score >= 60) return 'text-amber-400 border-amber-400 bg-amber-400/10';
    return 'text-rose-400 border-rose-500 bg-rose-500/10';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
          <HeartPulse className="w-6 h-6 text-[#CCFF00]" />
          Recovery & Soreness Check-in
        </h2>
        <p className="text-xs text-zinc-400">
          Daily wellness data feeds Coach Zenku's adaptive training prescriptions and prevents overtraining.
        </p>
      </div>

      {/* Main Check-in Card */}
      <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xl">
        <form onSubmit={handleSave} className="space-y-6">
          {/* Readiness Score Ring Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#090B0E] border border-zinc-800">
            <div className="flex items-center gap-4">
              <div
                className={`w-16 h-16 rounded-2xl border-2 flex flex-col items-center justify-center font-black ${getReadinessColor(
                  liveReadiness
                )}`}
              >
                <span className="text-2xl font-mono leading-none">{liveReadiness}</span>
                <span className="text-[10px] uppercase font-sans font-semibold tracking-tighter opacity-80">
                  Score
                </span>
              </div>
              <div>
                <span className="text-xs uppercase font-bold text-zinc-400 tracking-wider">
                  Today's Training Readiness
                </span>
                <h4 className="text-base sm:text-lg font-bold text-white">
                  {liveReadiness >= 80
                    ? 'Superb Freshness — Ready for Hard Workout'
                    : liveReadiness >= 60
                    ? 'Moderate Readiness — Easy or Steady Run'
                    : 'Fatigued — Active Recovery or Rest Advised'}
                </h4>
              </div>
            </div>

            {todayCheckIn && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[#CCFF00] bg-[#CCFF00]/10 px-3 py-1 rounded-full font-semibold border border-[#CCFF00]/20 self-start sm:self-auto">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Updated Today
              </span>
            )}
          </div>

          {/* Section 1: Sleep */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
              <Moon className="w-4 h-4 text-sky-400" />
              Sleep Quality & Duration
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Sleep Hours */}
              <div className="p-3 bg-[#181D26] border border-zinc-800 rounded-xl">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-semibold text-zinc-300">Sleep Duration</span>
                  <span className="text-sm font-black font-mono text-[#CCFF00]">{sleepHours} hrs</span>
                </div>
                <input
                  type="range"
                  min="4"
                  max="12"
                  step="0.5"
                  value={sleepHours}
                  onChange={(e) => setSleepHours(parseFloat(e.target.value))}
                  className="w-full accent-[#CCFF00] h-1.5 bg-zinc-700 rounded-lg cursor-pointer"
                />
              </div>

              {/* Sleep Quality */}
              <div className="p-3 bg-[#181D26] border border-zinc-800 rounded-xl">
                <span className="block text-xs font-semibold text-zinc-300 mb-2">Sleep Restfulness</span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setSleepQuality(star)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition ${
                        sleepQuality >= star
                          ? 'bg-[#CCFF00] text-black'
                          : 'bg-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {star}★
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Soreness & Body Area Mapping */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <ActivityIcon className="w-4 h-4 text-rose-400" />
                Muscle Soreness Level (1-10)
              </h4>
              <span className="text-xs font-mono font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded">
                Level {muscleSoreness}/10
              </span>
            </div>

            <div className="p-3 bg-[#181D26] border border-zinc-800 rounded-xl">
              <input
                type="range"
                min="1"
                max="10"
                value={muscleSoreness}
                onChange={(e) => setMuscleSoreness(parseInt(e.target.value, 10))}
                className="w-full accent-rose-500 h-1.5 bg-zinc-700 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-zinc-400 mt-1">
                <span>1 - Completely Fresh</span>
                <span>5 - Noticeable Tightness</span>
                <span>10 - Severe Soreness</span>
              </div>
            </div>

            {/* Interactive Anatomical Muscle Map Picture */}
            <BodyMuscleMap
              selectedAreas={sorenessAreas}
              onToggleArea={toggleSorenessArea}
            />

            {/* Targeted Soreness Tags */}
            <div>
              <span className="block text-xs font-semibold text-zinc-300 mb-2">
                Selected Muscle Groups (Tap to toggle)
              </span>
              <div className="flex flex-wrap gap-2">
                {MUSCLE_AREAS.map((area) => {
                  const isSelected = sorenessAreas.includes(area.id);
                  return (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => toggleSorenessArea(area.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                        isSelected
                          ? area.id === 'none'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50'
                            : 'bg-rose-500/20 text-rose-300 border border-rose-500/50 shadow-sm'
                          : 'bg-[#181D26] text-zinc-400 border border-zinc-800 hover:text-white'
                      }`}
                    >
                      {area.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Section 3: Energy, Mental Readiness & Resting Heart Rate */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 bg-[#181D26] border border-zinc-800 rounded-xl">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-semibold text-zinc-300 flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-[#CCFF00]" />
                  Energy Level
                </span>
                <span className="text-xs font-mono font-bold text-[#CCFF00]">{energyLevel}/10</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                value={energyLevel}
                onChange={(e) => setEnergyLevel(parseInt(e.target.value, 10))}
                className="w-full accent-[#CCFF00] h-1.5 bg-zinc-700 rounded-lg cursor-pointer"
              />
            </div>

            <div className="p-3 bg-[#181D26] border border-zinc-800 rounded-xl">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-semibold text-zinc-300">Mental Motivation</span>
                <span className="text-xs font-mono font-bold text-[#CCFF00]">{mentalReadiness}/10</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                value={mentalReadiness}
                onChange={(e) => setMentalReadiness(parseInt(e.target.value, 10))}
                className="w-full accent-[#CCFF00] h-1.5 bg-zinc-700 rounded-lg cursor-pointer"
              />
            </div>

            <div className="p-3 bg-[#181D26] border border-zinc-800 rounded-xl">
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Resting Heart Rate (bpm)
              </label>
              <input
                type="number"
                placeholder="e.g. 52"
                min="35"
                max="120"
                value={restingHeartRate}
                onChange={(e) => setRestingHeartRate(e.target.value)}
                className="w-full bg-[#12151B] border border-zinc-700/80 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-[#CCFF00] font-mono"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Recovery Notes (Hydration, leg heavy feelings, massage...)
            </label>
            <input
              type="text"
              placeholder="e.g. Legs feel tight after yesterday's tempo run, hydrated well."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
            />
          </div>

          {/* Submit Button */}
          <div className="flex items-center justify-between pt-2">
            {isSaved && (
              <span className="text-xs text-[#CCFF00] flex items-center gap-1 font-semibold animate-pulse">
                <CheckCircle2 className="w-4 h-4" />
                Readiness score recorded!
              </span>
            )}
            <div className="ml-auto">
              <button
                type="submit"
                disabled={isSubmitting}
                className="bg-[#CCFF00] hover:bg-[#d5ff2c] text-black text-xs sm:text-sm font-bold px-6 py-2.5 rounded-xl shadow-lg shadow-[#CCFF00]/20 transition disabled:opacity-50"
              >
                {isSubmitting ? 'Recording...' : 'Save Daily Check-in'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Past Check-ins History */}
      {checkIns.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Past Check-ins Log ({checkIns.length})
          </h3>
          <div className="space-y-2">
            {checkIns.slice(0, 5).map((item) => (
              <div
                key={item.id}
                className="bg-[#12151B] border border-zinc-800 rounded-xl p-3 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold font-mono text-xs ${getReadinessColor(
                      item.readinessScore
                    )}`}
                  >
                    {item.readinessScore}
                  </span>
                  <div>
                    <span className="font-semibold text-white block">{item.date}</span>
                    <span className="text-[11px] text-zinc-400">
                      Sleep: {item.sleepHours}h • Soreness: {item.muscleSoreness}/10
                      {item.sorenessAreas.length > 0 && !item.sorenessAreas.includes('none') && (
                        <span> • {item.sorenessAreas.join(', ')}</span>
                      )}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => onDeleteCheckIn(item.id)}
                  className="p-1.5 text-zinc-500 hover:text-rose-400 transition"
                  title="Delete check-in"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
