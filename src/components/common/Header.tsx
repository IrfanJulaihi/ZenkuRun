import React from 'react';
import { Activity as ActivityIcon, Plus, BatteryCharging, Zap, Cloud, RefreshCw, CheckCircle2, AlertCircle, WifiOff } from 'lucide-react';
import { APP_NAME, APP_CREATOR } from '../../utils/constants';
import { RecoveryCheckIn } from '../../types/recovery';
import { SyncState } from '../../services/d1SyncService';

interface HeaderProps {
  onOpenLogModal: () => void;
  latestRecovery: RecoveryCheckIn | null;
  onNavigateToRecovery: () => void;
  onSyncD1?: () => void;
  isSyncing?: boolean;
  syncState?: SyncState;
  syncMessage?: string;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenLogModal,
  latestRecovery,
  onNavigateToRecovery,
  onSyncD1,
  isSyncing = false,
  syncState = 'idle',
  syncMessage,
}) => {
  const readiness = latestRecovery ? latestRecovery.readinessScore : null;

  const getReadinessBadge = () => {
    if (readiness === null) {
      return (
        <button
          onClick={onNavigateToRecovery}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 border border-zinc-700/60 transition"
        >
          <BatteryCharging className="w-3.5 h-3.5 text-[#CCFF00]" />
          <span>Check-in</span>
        </button>
      );
    }

    let color = 'text-[#CCFF00] border-[#CCFF00]/40 bg-[#CCFF00]/10';
    if (readiness < 50) {
      color = 'text-rose-400 border-rose-500/40 bg-rose-500/10';
    } else if (readiness < 75) {
      color = 'text-amber-400 border-amber-500/40 bg-amber-500/10';
    }

    return (
      <button
        onClick={onNavigateToRecovery}
        className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${color} hover:brightness-125 transition`}
        title="Today's Zenku Readiness Score"
      >
        <Zap className="w-3 h-3 fill-current" />
        <span>{readiness}% Ready</span>
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-30 backdrop-blur-md bg-[#0B0C0E]/90 border-b border-zinc-800/80 px-4 py-3 sm:px-6">
      <div className="max-w-5xl mx-auto flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#CCFF00] flex items-center justify-center text-black font-black shadow-lg shadow-[#CCFF00]/20">
            <ActivityIcon className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-lg font-black tracking-tight text-white uppercase italic">
                {APP_NAME}
              </h1>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-[#CCFF00] font-mono font-bold tracking-wider">
                V1.0
              </span>
            </div>
            <p className="text-[10px] font-medium tracking-wide text-zinc-400">
              by <span className="text-zinc-200 font-semibold">{APP_CREATOR}</span>
            </p>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Cloud Auto-Sync Live Status Pill */}
          {onSyncD1 && (
            <button
              onClick={onSyncD1}
              disabled={isSyncing || syncState === 'syncing'}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold transition border ${
                syncState === 'syncing' || isSyncing
                  ? 'bg-[#CCFF00]/10 border-[#CCFF00]/40 text-[#CCFF00]'
                  : syncState === 'synced'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : syncState === 'offline'
                  ? 'bg-zinc-800 border-zinc-700 text-zinc-400'
                  : syncState === 'error'
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700/80'
              }`}
              title={syncMessage || 'Auto-Sync Active with Cloudflare D1'}
            >
              {syncState === 'syncing' || isSyncing ? (
                <RefreshCw className="w-3.5 h-3.5 text-[#CCFF00] animate-spin" />
              ) : syncState === 'synced' ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : syncState === 'offline' ? (
                <WifiOff className="w-3.5 h-3.5 text-zinc-400" />
              ) : syncState === 'error' ? (
                <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Cloud className="w-3.5 h-3.5 text-[#CCFF00]" />
              )}
              <span className="hidden sm:inline">
                {syncState === 'syncing' || isSyncing
                  ? 'Syncing...'
                  : syncState === 'synced'
                  ? 'Cloud Synced'
                  : syncState === 'offline'
                  ? 'Offline'
                  : syncState === 'error'
                  ? 'Sync Issue'
                  : 'Cloud D1'}
              </span>
            </button>
          )}

          {getReadinessBadge()}

          <button
            onClick={onOpenLogModal}
            className="flex items-center gap-1.5 bg-[#CCFF00] hover:bg-[#d6ff33] text-black text-xs sm:text-sm font-bold px-3.5 py-1.5 rounded-xl shadow-md shadow-[#CCFF00]/15 active:scale-95 transition"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span className="hidden xs:inline">Log Run</span>
            <span className="xs:hidden">Log</span>
          </button>
        </div>
      </div>
    </header>
  );
};
