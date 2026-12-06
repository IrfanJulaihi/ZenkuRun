import React, { useState, useMemo, useEffect } from 'react';
import { useActivities } from './hooks/useActivities';
import { useRecovery } from './hooks/useRecovery';
import { usePlanner } from './hooks/usePlanner';
import { useGoalTracker } from './hooks/useGoalTracker';
import { useShoes } from './hooks/useShoes';
import { generateAdaptiveRecommendation } from './services/coachEngine';
import type { Activity } from './types/activity';
import { Header } from './components/common/Header';
import { Navigation, type NavTab } from './components/common/Navigation';
import { DashboardView } from './components/dashboard/DashboardView';
import { WeekendRecapDialog } from './components/activities/WeekendRecapDialog';
import { ActivityListView } from './components/activities/ActivityListView';
import { ActivityFormModal } from './components/activities/ActivityFormModal';
import { RecoveryCheckInView } from './components/recovery/RecoveryCheckInView';
import { WeekReviewDialog } from './components/planner/WeekReviewDialog';
import { WeeklyPlannerView } from './components/planner/WeeklyPlannerView';
import { HalfMarathonGoalView } from './components/goal/HalfMarathonGoalView';
import { CoachRecommendationsView } from './components/coach/CoachRecommendationsView';
import { CoachChatBox } from './components/coach/CoachChatBox';
import { GearShoesView } from './components/gear/GearShoesView';
import { InstallPwaPrompt } from './components/common/InstallPwaPrompt';
import { Modal } from './components/common/Modal';
import { storage } from './services/storage';
import { d1SyncService, SyncState } from './services/d1SyncService';
import { Database, Download, Upload, ShieldCheck, Cloud, Server, RefreshCw, CheckCircle2, ArrowUpCircle, ArrowDownCircle, MessageSquare, Bot } from 'lucide-react';
import { SUPABASE_SQL_SCHEMA } from './services/supabaseClient';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [showRunSaved, setShowRunSaved] = useState(false);
  const [isWeekendRecapOpen, setIsWeekendRecapOpen] = useState(false);
  const [isWeekReviewOpen, setIsWeekReviewOpen] = useState(false);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [isDataModalOpen, setIsDataModalOpen] = useState(false);
  const [dbTab, setDbTab] = useState<'d1' | 'supabase'>('d1');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatusMessage, setSyncStatusMessage] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<SyncState>('idle');
  const [isFloatingChatOpen, setIsFloatingChatOpen] = useState(false);

  // Subscribe to real-time Cloudflare D1 auto-sync notifications and network events
  useEffect(() => {
    const unsubscribe = d1SyncService.subscribe((state, msg) => {
      setSyncState(state);
      if (msg) {
        setSyncStatusMessage(msg);
        if (state === 'synced' || state === 'idle') {
          setTimeout(() => setSyncStatusMessage(null), 4000);
        }
      }
    });

    const handleOnline = () => {
      // Reconnected to internet, trigger auto-sync
      d1SyncService.scheduleAutoSync();
    };

    const handleOffline = () => {
      setSyncState('offline');
      setSyncStatusMessage('Offline mode — runs will sync when connection returns');
      setTimeout(() => setSyncStatusMessage(null), 5000);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial background pull on load if running on live domain
    if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      d1SyncService.pullD1ToLocal().then((res) => {
        if (res.success && (res.activitiesCount || 0) > 0) {
          reloadActivities();
          reloadRecovery();
          reloadShoes();
        }
      });
    }

    return () => {
      unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Core Activity Tracking Hook
  const {
    activities,
    filteredActivities,
    filter,
    setFilter,
    addActivity,
    updateActivity,
    deleteActivity,
    weeklyStats,
    reload: reloadActivities,
  } = useActivities();

  // Running Shoe Gear Hook (Mileage auto-calculated from logged runs)
  const {
    shoes,
    defaultShoe,
    addShoe,
    updateShoe,
    toggleRetireShoe,
    setDefaultShoe,
    deleteShoe,
    reload: reloadShoes,
  } = useShoes(activities);

  // Recovery & Soreness Hook
  const {
    checkIns,
    todayCheckIn,
    latestCheckIn,
    saveCheckIn,
    deleteCheckIn,
    reload: reloadRecovery,
  } = useRecovery();

  // Weekly Planner Hook
  const {
    plan,
    toggleComplete,
    applyTodayChange,
    applyWeekAdjustment,
    updateWorkout,
    resetPreset,
  } = usePlanner(activities);

  // 1:50 Half Marathon Goal Tracker Hook
  const {
    goalStatus,
    targetRaceDate,
    updateRaceDate,
    daysUntilRace,
  } = useGoalTracker(activities);

  // Adaptive Coach Engine computation
  const coachRecommendation = useMemo(() => {
    return generateAdaptiveRecommendation(activities, latestCheckIn);
  }, [activities, latestCheckIn]);

  const handleOpenNewLog = () => {
    setEditingActivity(null);
    setIsLogModalOpen(true);
  };

  const handleEditActivity = (activity: Activity) => {
    setEditingActivity(activity);
    setIsLogModalOpen(true);
  };

  const handleSaveActivity = async (data: Omit<Activity, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (editingActivity) {
      await updateActivity(editingActivity.id, data);
    } else {
      await addActivity(data);
      setShowRunSaved(true);
    }
    await reloadShoes();
  };

  const handleDeleteActivity = async (id: string) => {
    await deleteActivity(id);
    await reloadShoes();
  };

  // Cloudflare D1 Sync Handlers
  const handlePushToD1 = async () => {
    setIsSyncing(true);
    setSyncStatusMessage(null);
    try {
      const res = await d1SyncService.pushLocalToD1();
      setSyncStatusMessage(res.message);
      if (res.success) {
        setTimeout(() => setSyncStatusMessage(null), 5000);
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePullFromD1 = async () => {
    setIsSyncing(true);
    setSyncStatusMessage(null);
    try {
      const res = await d1SyncService.pullD1ToLocal();
      setSyncStatusMessage(res.message);
      if (res.success) {
        await reloadActivities();
        await reloadRecovery();
        await reloadShoes();
        setTimeout(() => setSyncStatusMessage(null), 5000);
      }
    } finally {
      setIsSyncing(false);
    }
  };

  // Export / Backup handler
  const handleExportData = () => {
    const jsonStr = storage.exportData();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ZenkuRun_Backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Import handler
  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      const success = storage.importData(content);
      if (success) {
        setImportStatus('Backup successfully restored! Refreshing...');
        await reloadActivities();
        await reloadRecovery();
        await reloadShoes();
        setTimeout(() => {
          setImportStatus(null);
          setIsDataModalOpen(false);
        }, 1500);
      } else {
        setImportStatus('Invalid backup file format.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-[#0B0C0E] text-[#F4F1EA] flex flex-col font-sans selection:bg-[#CCFF00] selection:text-black">
      {/* App Header with Live Auto-Sync Status */}
      <Header
        onOpenLogModal={handleOpenNewLog}
        latestRecovery={latestCheckIn}
        onNavigateToRecovery={() => setActiveTab('recovery')}
        onSyncD1={handlePushToD1}
        isSyncing={isSyncing}
        syncState={syncState}
        syncMessage={syncStatusMessage || undefined}
      />

      {/* Sync Status Banner */}
      {syncStatusMessage && (
        <div className="bg-[#12151B] border-b border-[#CCFF00]/40 px-4 py-2 text-center text-xs text-[#CCFF00] font-semibold flex items-center justify-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#CCFF00]" />
          <span>{syncStatusMessage}</span>
        </div>
      )}

      {/* Desktop / Tablet Sub-Navigation */}
      <Navigation activeTab={activeTab} onTabChange={setActiveTab} />
      {showRunSaved && plan && !isLogModalOpen && (
        <div className="mx-auto mt-3 flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 text-sm">
          <span role="status" className="text-emerald-300">Run saved</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => { setShowRunSaved(false); setIsWeekReviewOpen(true); }} className="rounded-lg bg-[#CCFF00] px-3 py-1.5 font-bold text-black">
              Review my week
            </button>
            <button type="button" onClick={() => setShowRunSaved(false)} className="rounded-lg bg-zinc-800 px-3 py-1.5 text-zinc-300">Dismiss</button>
          </div>
        </div>
      )}


      {/* Main View Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 sm:pb-12">
        {activeTab === 'dashboard' && (
          <DashboardView
            weeklyStats={weeklyStats}
            latestRecovery={latestCheckIn}
            coachRecommendation={coachRecommendation}
            goalStatus={goalStatus}
            recentActivities={activities}
            shoes={shoes}
            defaultShoe={defaultShoe}
            onOpenLogModal={handleOpenNewLog}
            onEditActivity={handleEditActivity}
            onDeleteActivity={handleDeleteActivity}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'activities' && (
          <ActivityListView
            activities={filteredActivities}
            shoes={shoes}
            onOpenLogModal={handleOpenNewLog}
            onOpenWeekendRecap={() => setIsWeekendRecapOpen(true)}
            onEditActivity={handleEditActivity}
            onDeleteActivity={handleDeleteActivity}
            filterType={filter.workoutType || 'all'}
            onFilterTypeChange={(type) => setFilter({ ...filter, workoutType: type })}
            searchQuery={filter.searchQuery || ''}
            onSearchQueryChange={(query) => setFilter({ ...filter, searchQuery: query })}
            sortBy={filter.sortBy || 'date_desc'}
            onSortByChange={(sortBy) => setFilter({ ...filter, sortBy })}
          />
        )}

        {activeTab === 'coach' && (
          <CoachRecommendationsView
            recommendation={coachRecommendation}
            activities={activities}
            latestRecovery={todayCheckIn}
            weeklyPlan={plan}
            onApplyTodayChange={applyTodayChange}
            hmGoal={goalStatus}
            shoes={shoes}
            onOpenLogModal={handleOpenNewLog}
            onNavigateToRecovery={() => setActiveTab('recovery')}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'planner' && (
          <WeeklyPlannerView
            plan={plan}
            onToggleComplete={toggleComplete}
            onUpdateWorkout={updateWorkout}
            onResetPreset={resetPreset}
            onReviewWeek={() => setIsWeekReviewOpen(true)}
          />
        )}

        {activeTab === 'goal' && (
          <HalfMarathonGoalView
            goal={goalStatus}
            targetRaceDate={targetRaceDate}
            onUpdateRaceDate={updateRaceDate}
            daysUntilRace={daysUntilRace}
            onOpenLogModal={handleOpenNewLog}
          />
        )}

        {activeTab === 'recovery' && (
          <RecoveryCheckInView
            checkIns={checkIns}
            todayCheckIn={todayCheckIn}
            onSaveCheckIn={saveCheckIn}
            onDeleteCheckIn={deleteCheckIn}
          />
        )}

        {activeTab === 'gear' && (
          <GearShoesView
            shoes={shoes}
            onAddShoe={addShoe}
            onUpdateShoe={updateShoe}
            onToggleRetireShoe={toggleRetireShoe}
            onSetDefaultShoe={setDefaultShoe}
            onDeleteShoe={deleteShoe}
          />
        )}

        {/* Footer info & Cloudflare D1 / Supabase Readiness */}
        <footer className="mt-16 pt-6 border-t border-zinc-900 flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-400 gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#CCFF00]" />
            <span>ZenkuRun • Engineered for runners by ZenKuDoZ</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsDataModalOpen(true)}
              className="text-xs text-zinc-400 hover:text-[#CCFF00] flex items-center gap-1.5 transition"
            >
              <Database className="w-3.5 h-3.5 text-[#CCFF00]" />
              <span>Cloudflare D1 & Sync</span>
            </button>
          </div>
        </footer>
      </main>

      {/* Activity Log / Edit Modal */}
      <ActivityFormModal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        onSave={handleSaveActivity}
        editingActivity={editingActivity}
        shoes={shoes}
        defaultShoeId={defaultShoe?.id || ''}
      />

      {isWeekendRecapOpen && (
        <WeekendRecapDialog activities={activities} onClose={() => setIsWeekendRecapOpen(false)} />
      )}

      {isWeekReviewOpen && plan && (
        <WeekReviewDialog plan={plan} activities={activities} goal={goalStatus}
          onApply={applyWeekAdjustment} onClose={() => setIsWeekReviewOpen(false)} />
      )}

      {/* Cloudflare D1 & Sync Management Modal */}
      {isDataModalOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsDataModalOpen(false)}
          title="Cloudflare D1 Cloud Sync"
          subtitle="Sync your browser's local activities, recovery, and shoe gear with Cloudflare D1."
          maxWidth="max-w-xl"
        >
          <div className="space-y-4 text-xs">
            {syncStatusMessage && (
              <div className="p-3 rounded-xl bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00] font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#CCFF00]" />
                <span>{syncStatusMessage}</span>
              </div>
            )}

            {/* Live 1-Click Cloudflare D1 Sync Card */}
            <div className="p-4 bg-gradient-to-br from-[#12151B] to-[#181D26] border-2 border-[#CCFF00]/30 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-white font-bold">
                  <Cloud className="w-5 h-5 text-[#CCFF00]" />
                  <span className="text-sm">Cloudflare D1 Cloud Sync</span>
                </div>
                <span className="text-[10px] uppercase font-mono font-bold text-[#CCFF00] bg-[#CCFF00]/10 px-2 py-0.5 rounded">
                  Connected
                </span>
              </div>

              <p className="text-zinc-300 text-xs leading-relaxed">
                Sync all workouts and shoe mileage between your browser's storage and your Cloudflare D1 database.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  onClick={handlePushToD1}
                  disabled={isSyncing}
                  className="flex items-center justify-center gap-2 p-3 rounded-xl bg-[#CCFF00] hover:bg-[#d6ff2b] text-black font-bold shadow-md shadow-[#CCFF00]/15 transition disabled:opacity-50"
                >
                  {isSyncing ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowUpCircle className="w-4 h-4 stroke-[2.5]" />
                  )}
                  <span>Upload Local to D1</span>
                </button>

                <button
                  onClick={handlePullFromD1}
                  disabled={isSyncing}
                  className="flex items-center justify-center gap-2 p-3 rounded-xl bg-zinc-800 hover:bg-zinc-750 text-white font-bold border border-zinc-700 transition disabled:opacity-50"
                >
                  {isSyncing ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowDownCircle className="w-4 h-4 text-[#CCFF00]" />
                  )}
                  <span>Download D1 to Browser</span>
                </button>
              </div>
            </div>

            {/* Offline & Data Policy */}
            <div className="p-3.5 bg-[#090B0E] border border-zinc-800 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-white font-bold">
                <ShieldCheck className="w-4 h-4 text-[#CCFF00]" />
                <span>Zero Data Loss Policy</span>
              </div>
              <p className="text-zinc-400 leading-relaxed">
                Runs logged offline on your phone are saved in local storage. When you reconnect or open the app, tap <strong>Upload Local to D1</strong> to back them up to the cloud!
              </p>
            </div>

            {/* Backup & Restore (JSON) */}
            <div className="space-y-2">
              <span className="text-zinc-300 font-bold uppercase tracking-wider block">
                Local JSON File Backup & Restore
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleExportData}
                  className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold transition"
                >
                  <Download className="w-4 h-4 text-[#CCFF00]" />
                  <span>Export JSON</span>
                </button>

                <label className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold cursor-pointer transition">
                  <Upload className="w-4 h-4 text-[#CCFF00]" />
                  <span>Import JSON</span>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsDataModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-black bg-[#CCFF00]"
              >
                Done
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Floating Coach Zenku AI Chat Trigger & Widget */}
      <div className="fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end">
        {isFloatingChatOpen && (
          <div className="mb-3 animate-in fade-in slide-in-from-bottom-4 duration-200">
            <CoachChatBox
              activities={activities}
              latestRecovery={todayCheckIn}
              coachRecommendation={coachRecommendation}
              weeklyPlan={plan}
              onApplyTodayChange={applyTodayChange}
              hmGoal={goalStatus}
              shoes={shoes}
              onNavigateTab={(tab) => {
                setActiveTab(tab);
                setIsFloatingChatOpen(false);
              }}
              isFloating={true}
              onClose={() => setIsFloatingChatOpen(false)}
            />
          </div>
        )}

        <button
          onClick={() => setIsFloatingChatOpen(!isFloatingChatOpen)}
          className={`group flex items-center gap-2 p-3 sm:px-4 sm:py-3 rounded-full shadow-2xl transition-all duration-300 ${
            isFloatingChatOpen
              ? 'bg-zinc-800 text-white border border-zinc-700'
              : 'bg-[#CCFF00] hover:bg-[#d5ff33] text-black shadow-[#CCFF00]/25 hover:scale-105'
          }`}
          title="Chat with Coach Zenku AI"
        >
          <div className="relative">
            <Bot className="w-5 h-5" />
            {!isFloatingChatOpen && (
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            )}
          </div>
          <span className="hidden sm:inline font-black text-xs uppercase tracking-wider">
            {isFloatingChatOpen ? 'Close Coach' : 'Ask Coach Zenku'}
          </span>
        </button>
      </div>

      {/* PWA Mobile Install Banner */}
      <InstallPwaPrompt />
    </div>
  );
}
