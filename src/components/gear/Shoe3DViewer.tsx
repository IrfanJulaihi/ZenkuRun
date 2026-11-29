import React, { useState, useRef, useEffect } from 'react';
import { Rotate3d, Play, Pause, Sparkles } from 'lucide-react';

interface Shoe3DViewerProps {
  imageUrl?: string;
  shoeName: string;
  brand: string;
  wearPercentage: number;
  heightClass?: string;
}

export const Shoe3DViewer: React.FC<Shoe3DViewerProps> = ({
  imageUrl,
  shoeName,
  brand,
  wearPercentage,
  heightClass = 'h-52',
}) => {
  const [rotateX, setRotateX] = useState(-5);
  const [rotateY, setRotateY] = useState(20);
  const [isAutoSpinning, setIsAutoSpinning] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const lastMousePos = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto 360 Turntable Animation
  useEffect(() => {
    if (!isAutoSpinning || isDragging) return;

    let animId: number;
    let lastTime = performance.now();

    const spin = (time: number) => {
      const delta = (time - lastTime) / 1000;
      lastTime = time;
      // 360 degrees every 10 seconds = 36 deg/s
      setRotateY((prev) => (prev + delta * 36) % 360);
      animId = requestAnimationFrame(spin);
    };

    animId = requestAnimationFrame(spin);
    return () => cancelAnimationFrame(animId);
  }, [isAutoSpinning, isDragging]);

  // Touch and Mouse drag interaction
  const handlePointerDown = (e: React.PointerEvent) => {
    setIsDragging(true);
    lastMousePos.current = { x: e.clientX, y: e.clientY };
    if (containerRef.current) {
      containerRef.current.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const deltaX = e.clientX - lastMousePos.current.x;
    const deltaY = e.clientY - lastMousePos.current.y;
    lastMousePos.current = { x: e.clientX, y: e.clientY };

    setRotateY((prev) => prev + deltaX * 0.8);
    setRotateX((prev) => Math.max(-45, Math.min(45, prev - deltaY * 0.5)));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    if (containerRef.current && containerRef.current.hasPointerCapture(e.pointerId)) {
      containerRef.current.releasePointerCapture(e.pointerId);
    }
  };

  // Default Athletic Sneaker SVG if no photo is uploaded
  const renderShoeGraphic = () => {
    if (imageUrl) {
      return (
        <img
          src={imageUrl}
          alt={shoeName}
          className="max-h-36 max-w-[85%] object-contain drop-shadow-[0_20px_25px_rgba(0,0,0,0.8)] filter transition-all select-none pointer-events-none"
          draggable={false}
        />
      );
    }

    return (
      <svg
        viewBox="0 0 240 120"
        className="w-48 h-24 drop-shadow-[0_15px_20px_rgba(204,255,0,0.25)] select-none pointer-events-none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outsole Carbon/Rubber */}
        <path
          d="M20 95 C 45 98, 90 98, 140 95 C 180 92, 215 90, 225 78 C 220 84, 185 105, 135 105 C 80 105, 30 102, 15 95 Z"
          fill="#1F2937"
        />
        {/* Supercritical Foam Midsole (Electric Lime Accents) */}
        <path
          d="M18 90 C 40 92, 85 92, 135 88 C 175 85, 215 80, 222 72 C 218 78, 180 94, 130 96 C 80 98, 30 96, 18 90 Z"
          fill="#CCFF00"
        />
        {/* Upper Mesh Body */}
        <path
          d="M20 88 C 30 75, 45 60, 65 52 C 85 45, 110 50, 135 48 C 150 42, 160 30, 175 28 C 185 26, 195 38, 205 52 C 215 62, 220 70, 222 72 C 190 76, 140 85, 90 88 C 50 90, 25 89, 20 88 Z"
          fill="#111827"
          stroke="#374151"
          strokeWidth="1.5"
        />
        {/* Speed Stripe Accent */}
        <path
          d="M60 68 C 95 62, 140 58, 190 45"
          stroke="#CCFF00"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Collar & Tongue */}
        <path
          d="M135 48 C 145 35, 160 28, 175 28 C 180 32, 185 42, 180 50 Z"
          fill="#1F242F"
          stroke="#4B5563"
        />
        {/* Lacing details */}
        <line x1="120" y1="52" x2="135" y2="48" stroke="#CCFF00" strokeWidth="2" />
        <line x1="130" y1="58" x2="145" y2="52" stroke="#CCFF00" strokeWidth="2" />
        <line x1="140" y1="64" x2="155" y2="56" stroke="#CCFF00" strokeWidth="2" />
      </svg>
    );
  };

  return (
    <div className="relative w-full overflow-hidden rounded-xl bg-gradient-to-b from-[#090B0E] via-[#10141D] to-[#0A0C10] border border-zinc-800/80 group">
      {/* 3D Stage / Viewport */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className={`w-full ${heightClass} flex items-center justify-center cursor-grab active:cursor-grabbing select-none relative`}
        style={{ perspective: 1000 }}
      >
        {/* Holographic Laser Pedestal */}
        <div
          className="absolute bottom-4 w-44 h-16 rounded-full border border-[#CCFF00]/30 shadow-[0_0_25px_rgba(204,255,0,0.18)] pointer-events-none transition-transform"
          style={{
            transform: `rotateX(75deg) rotateZ(${rotateY * 0.5}deg) scale(1)`,
            background:
              'radial-gradient(ellipse at center, rgba(204,255,0,0.15) 0%, rgba(204,255,0,0.02) 60%, transparent 80%)',
          }}
        />

        {/* Floating 3D Shoe Container */}
        <div
          className="relative flex items-center justify-center transition-transform duration-75 will-change-transform"
          style={{
            transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-8px)`,
            transformStyle: 'preserve-3d',
          }}
        >
          {renderShoeGraphic()}
        </div>

        {/* Interactive Drag Hint */}
        <div className="absolute top-2.5 left-3 text-[10px] text-zinc-500 font-mono flex items-center gap-1.5 pointer-events-none opacity-70 group-hover:opacity-100 transition">
          <Rotate3d className="w-3.5 h-3.5 text-[#CCFF00]" />
          <span>Drag to rotate 3D</span>
        </div>

        {/* 360 Spin Toggle Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsAutoSpinning(!isAutoSpinning);
          }}
          className={`absolute top-2.5 right-3 p-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition ${
            isAutoSpinning
              ? 'bg-[#CCFF00]/15 border-[#CCFF00]/40 text-[#CCFF00]'
              : 'bg-zinc-800/80 border-zinc-700 text-zinc-400 hover:text-white'
          }`}
          title={isAutoSpinning ? 'Pause 360° spin' : 'Start 360° turntable spin'}
        >
          {isAutoSpinning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          <span className="text-[10px] uppercase font-mono">360°</span>
        </button>

        {/* Brand Watermark */}
        <div className="absolute bottom-2 right-3 text-[9px] font-black uppercase tracking-widest text-zinc-600 pointer-events-none font-mono">
          {brand} • 3D ROTATION
        </div>
      </div>
    </div>
  );
};
