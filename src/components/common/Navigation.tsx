import React from 'react';
import {
  LayoutDashboard,
  Footprints,
  Sparkles,
  CalendarDays,
  Trophy,
  HeartPulse,
  Tag,
} from 'lucide-react';

export type NavTab = 'dashboard' | 'activities' | 'coach' | 'planner' | 'goal' | 'recovery' | 'gear';

interface NavigationProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
}

export const Navigation: React.FC<NavigationProps> = ({ activeTab, onTabChange }) => {
  const tabs: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dash', icon: LayoutDashboard },
    { id: 'activities', label: 'Runs', icon: Footprints },
    { id: 'coach', label: 'Coach', icon: Sparkles },
    { id: 'planner', label: 'Plan', icon: CalendarDays },
    { id: 'goal', label: '1:50 HM', icon: Trophy },
    { id: 'recovery', label: 'Recovery', icon: HeartPulse },
    { id: 'gear', label: 'Shoes', icon: Tag },
  ];

  return (
    <>
      {/* Mobile Bottom Navigation (Sticky Bar) */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0B0C0E]/95 backdrop-blur-lg border-t border-zinc-800/90 px-1 py-1.5 safe-area-pb">
        <div className="flex items-center justify-around">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex flex-col items-center justify-center py-1 px-1.5 rounded-xl transition ${
                  isActive
                    ? 'text-[#CCFF00] font-bold'
                    : 'text-zinc-400 hover:text-zinc-200 font-medium'
                }`}
              >
                <div className={`relative p-1 rounded-lg ${isActive ? 'bg-[#CCFF00]/10' : ''}`}>
                  <Icon className="w-4 h-4" />
                  {isActive && (
                    <span className="absolute -bottom-0.5 left-1/2 transform -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#CCFF00]" />
                  )}
                </div>
                <span className="text-[9px] mt-0.5 tracking-tight">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Desktop / Tablet Sub-Header Navigation Bar */}
      <div className="hidden sm:block border-b border-zinc-800/70 bg-[#0F1218]/60 backdrop-blur-sm sticky top-[61px] z-20">
        <div className="max-w-5xl mx-auto px-6 flex items-center gap-2 overflow-x-auto py-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  isActive
                    ? 'bg-[#CCFF00] text-black shadow-md shadow-[#CCFF00]/10'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>
                  {tab.id === 'goal'
                    ? 'Half-Marathon (1:50)'
                    : tab.id === 'coach'
                    ? 'Adaptive Coach'
                    : tab.id === 'gear'
                    ? 'Shoes & Gear'
                    : tab.label === 'Runs'
                    ? 'Activities'
                    : tab.label === 'Plan'
                    ? 'Weekly Planner'
                    : tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};
