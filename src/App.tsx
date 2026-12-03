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
import { Database, Download, Upload, ShieldCheck, MessageSquare, Bot } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [showRunSaved, setShowRunSaved] = useState(false);
  const [isWeekReviewOpen, setIsWeekReviewOpen] = useState(false);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [isDataModalOpen, setIsDataModalOpen] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [syncStatusMessage, setSyncStatusMessage] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<SyncState>('idle');
  const [isFloatingChatOpen, setIsFloatingChatOpen] = useState(false);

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
    reload: reloadPlan,
  } = usePlanner(activities);

  // 1:50 Half Marathon Goal Tracker Hook
  const {
    goalStatus,
    targetRaceDate,
    updateRaceDate,
    daysUntilRace,
    reload: reloadGoal,
  } = useGoalTracker(activities);

  useEffect(() => {
    const unsubscribe = d1SyncService.subscribe((state, message) => {
      setSyncState(state);
      setSyncStatusMessage(message ?? null);
    });
    const stop = d1SyncService.start(() => {
      void reloadActivities();
      void reloadRecovery();
      void reloadShoes();
      void reloadPlan();
      reloadGoal();
    });
    return () => { stop(); unsubscribe(); };
  }, [reloadActivities, reloadRecovery, reloadShoes, reloadPlan, reloadGoal]);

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
        setImportStatus('Missing items imported. Existing entries were kept.');
        await reloadActivities();
        await reloadRecovery();
        await reloadShoes();
        await reloadPlan();
        reloadGoal();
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
        syncState={syncState}
        syncMessage={syncStatusMessage || undefined}
      />

      {syncState === 'error' && syncStatusMessage && (
        <div role="status" className="bg-[#12151B] border-b border-amber-400/30 px-4 py-2 text-center text-xs text-amber-300">
          {syncStatusMessage}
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
              <span>Sync & backups</span>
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

      {isWeekReviewOpen && plan && (
        <WeekReviewDialog plan={plan} activities={activities} goal={goalStatus}
          onApply={applyWeekAdjustment} onClose={() => setIsWeekReviewOpen(false)} />
      )}

      {/* Sync & backups Management Modal */}
      {isDataModalOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsDataModalOpen(false)}
          title="Sync & backups"
          subtitle="Your changes sync in the background when the private site is open."
          maxWidth="max-w-xl"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 bg-[#090B0E] border border-zinc-800 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-white font-bold">
                <ShieldCheck className="w-4 h-4 text-[#CCFF00]" />
                <span>Automatic sync</span>
              </div>
              <p role="status" className="text-zinc-300 leading-relaxed">
                {syncStatusMessage ?? 'Waiting to sync.'}
              </p>
              <p className="text-zinc-400 leading-relaxed">
                Offline edits are saved on this device and sync when you reopen the app or reconnect.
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

            {importStatus && <p role="status" className="text-zinc-300">{importStatus}</p>}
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
