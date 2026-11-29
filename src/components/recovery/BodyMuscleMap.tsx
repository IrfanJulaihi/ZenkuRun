import React from 'react';
import { SorenessArea } from '../../types/recovery';

interface BodyMuscleMapProps {
  selectedAreas: SorenessArea[];
  onToggleArea: (area: SorenessArea) => void;
}

export const BodyMuscleMap: React.FC<BodyMuscleMapProps> = ({
  selectedAreas,
  onToggleArea,
}) => {
  const isSelected = (area: SorenessArea) => selectedAreas.includes(area);

  const getFill = (area: SorenessArea) => {
    return isSelected(area) ? '#F43F5E' : '#272F3D'; // Rose-500 if sore, Slate/Zinc-800 if normal
  };

  const getStroke = (area: SorenessArea) => {
    return isSelected(area) ? '#FB7185' : '#3F4A5C';
  };

  return (
    <div className="bg-[#090B0E] border border-zinc-800/90 rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <span className="text-xs font-bold text-white uppercase tracking-wider block">
            Anatomical Muscle Map
          </span>
          <span className="text-[11px] text-zinc-400">
            Tap directly on muscle groups to highlight areas of soreness/fatigue
          </span>
        </div>
        <div className="flex items-center gap-3 text-[10px] font-mono">
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#272F3D] border border-[#3F4A5C]" />
            <span className="text-zinc-400">Fresh</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F43F5E] shadow-sm shadow-rose-500/50" />
            <span className="text-rose-400 font-bold">Sore / Cramp</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
        {/* Front View (Quads, Shins/Ankles, Hips, Feet) */}
        <div className="flex flex-col items-center bg-[#10141D] rounded-xl p-3 border border-zinc-850">
          <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2 font-mono">
            Front (Anterior)
          </span>

          <svg
            viewBox="0 0 160 280"
            className="w-36 h-64 drop-shadow-md select-none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Head & Neck */}
            <circle cx="80" cy="22" r="14" fill="#1C222E" stroke="#374151" strokeWidth="1.5" />
            <path d="M76 36 L84 36 L85 45 L75 45 Z" fill="#1C222E" />

            {/* Torso */}
            <path
              d="M60 46 L100 46 L95 90 L65 90 Z"
              fill="#1C222E"
              stroke="#2E3747"
              strokeWidth="1.5"
            />

            {/* Arms (Resting) */}
            <path d="M57 48 L46 85 L42 120" stroke="#1C222E" strokeWidth="7" strokeLinecap="round" />
            <path d="M103 48 L114 85 L118 120" stroke="#1C222E" strokeWidth="7" strokeLinecap="round" />

            {/* Hips / IT Band (Interactive) */}
            <g onClick={() => onToggleArea('hips')} className="cursor-pointer group">
              <path
                d="M64 91 L96 91 L98 112 L62 112 Z"
                fill={getFill('hips')}
                stroke={getStroke('hips')}
                strokeWidth="1.5"
                className="transition-all hover:brightness-125"
              />
              <title>Hips / IT Band</title>
            </g>

            {/* Quadriceps Left & Right (Interactive) */}
            <g onClick={() => onToggleArea('quads')} className="cursor-pointer group">
              {/* Left Quad */}
              <path
                d="M63 115 L78 115 L76 168 L60 168 Z"
                fill={getFill('quads')}
                stroke={getStroke('quads')}
                strokeWidth="1.5"
                rx="3"
                className="transition-all hover:brightness-125"
              />
              {/* Right Quad */}
              <path
                d="M82 115 L97 115 L100 168 L84 168 Z"
                fill={getFill('quads')}
                stroke={getStroke('quads')}
                strokeWidth="1.5"
                rx="3"
                className="transition-all hover:brightness-125"
              />
              <title>Quadriceps (Front Thighs)</title>
            </g>

            {/* Knee Joints */}
            <circle cx="68" cy="174" r="4.5" fill="#1E2533" />
            <circle cx="92" cy="174" r="4.5" fill="#1E2533" />

            {/* Shins & Ankles Left & Right (Interactive) */}
            <g onClick={() => onToggleArea('shins_ankles')} className="cursor-pointer group">
              {/* Left Shin */}
              <path
                d="M62 181 L74 181 L72 238 L62 238 Z"
                fill={getFill('shins_ankles')}
                stroke={getStroke('shins_ankles')}
                strokeWidth="1.5"
                className="transition-all hover:brightness-125"
              />
              {/* Right Shin */}
              <path
                d="M86 181 L98 181 L98 238 L88 238 Z"
                fill={getFill('shins_ankles')}
                stroke={getStroke('shins_ankles')}
                strokeWidth="1.5"
                className="transition-all hover:brightness-125"
              />
              <title>Shins / Anterior Tibialis / Ankles</title>
            </g>

            {/* Feet (Interactive) */}
            <g onClick={() => onToggleArea('feet')} className="cursor-pointer group">
              <path
                d="M58 242 L72 242 L74 256 L54 256 Z"
                fill={getFill('feet')}
                stroke={getStroke('feet')}
                strokeWidth="1.5"
                className="transition-all hover:brightness-125"
              />
              <path
                d="M88 242 L102 242 L106 256 L86 256 Z"
                fill={getFill('feet')}
                stroke={getStroke('feet')}
                strokeWidth="1.5"
                className="transition-all hover:brightness-125"
              />
              <title>Plantar Fascia / Feet</title>
            </g>
          </svg>
        </div>

        {/* Back View (Hamstrings, Calves/Achilles, Glutes, Lower Back) */}
        <div className="flex flex-col items-center bg-[#10141D] rounded-xl p-3 border border-zinc-850">
          <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2 font-mono">
            Back (Posterior)
          </span>

          <svg
            viewBox="0 0 160 280"
            className="w-36 h-64 drop-shadow-md select-none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Head & Neck */}
            <circle cx="80" cy="22" r="14" fill="#1C222E" stroke="#374151" strokeWidth="1.5" />
            <path d="M76 36 L84 36 L85 45 L75 45 Z" fill="#1C222E" />

            {/* Upper Back */}
            <path d="M60 46 L100 46 L96 74 L64 74 Z" fill="#1C222E" stroke="#2E3747" strokeWidth="1.5" />

            {/* Lower Back / Lumbar (Interactive) */}
            <g onClick={() => onToggleArea('lower_back')} className="cursor-pointer group">
              <path
                d="M64 75 L96 75 L94 94 L66 94 Z"
                fill={getFill('lower_back')}
                stroke={getStroke('lower_back')}
                strokeWidth="1.5"
                className="transition-all hover:brightness-125"
              />
              <title>Lower Back (Lumbar)</title>
            </g>

            {/* Arms (Back) */}
            <path d="M57 48 L46 85 L42 120" stroke="#1C222E" strokeWidth="7" strokeLinecap="round" />
            <path d="M103 48 L114 85 L118 120" stroke="#1C222E" strokeWidth="7" strokeLinecap="round" />

            {/* Glutes (Interactive) */}
            <g onClick={() => onToggleArea('glutes')} className="cursor-pointer group">
              <path
                d="M62 95 Q80 100 98 95 L97 116 Q80 122 63 116 Z"
                fill={getFill('glutes')}
                stroke={getStroke('glutes')}
                strokeWidth="1.5"
                className="transition-all hover:brightness-125"
              />
              <title>Glutes (Gluteus Maximus & Piriformis)</title>
            </g>

            {/* Hamstrings Left & Right (Interactive) */}
            <g onClick={() => onToggleArea('hamstrings')} className="cursor-pointer group">
              {/* Left Hamstring */}
              <path
                d="M63 118 L78 118 L76 168 L61 168 Z"
                fill={getFill('hamstrings')}
                stroke={getStroke('hamstrings')}
                strokeWidth="1.5"
                className="transition-all hover:brightness-125"
              />
              {/* Right Hamstring */}
              <path
                d="M82 118 L97 118 L99 168 L84 168 Z"
                fill={getFill('hamstrings')}
                stroke={getStroke('hamstrings')}
                strokeWidth="1.5"
                className="transition-all hover:brightness-125"
              />
              <title>Hamstrings (Biceps Femoris)</title>
            </g>

            {/* Knee Back */}
            <circle cx="68" cy="174" r="4.5" fill="#1E2533" />
            <circle cx="92" cy="174" r="4.5" fill="#1E2533" />

            {/* Calves & Achilles (Interactive - Key for runners!) */}
            <g onClick={() => onToggleArea('calves')} className="cursor-pointer group">
              {/* Left Calf & Achilles */}
              <path
                d="M59 181 C64 195 64 210 63 238 L73 238 C75 210 77 195 75 181 Z"
                fill={getFill('calves')}
                stroke={getStroke('calves')}
                strokeWidth="1.8"
                className="transition-all hover:brightness-125"
              />
              {/* Right Calf & Achilles */}
              <path
                d="M85 181 C83 195 85 210 87 238 L97 238 C96 210 96 195 101 181 Z"
                fill={getFill('calves')}
                stroke={getStroke('calves')}
                strokeWidth="1.8"
                className="transition-all hover:brightness-125"
              />
              <title>Calves (Gastrocnemius, Soleus & Achilles)</title>
            </g>

            {/* Heels */}
            <ellipse cx="68" cy="245" rx="5" ry="3" fill="#1E2533" />
            <ellipse cx="92" cy="245" rx="5" ry="3" fill="#1E2533" />
          </svg>
        </div>
      </div>
    </div>
  );
};
