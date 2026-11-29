import React, { useState, useMemo } from 'react';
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
import { WeeklyPlannerView } from './components/planner/WeeklyPlannerView';
import { HalfMarathonGoalView } from './components/goal/HalfMarathonGoalView';
import { CoachRecommendationsView } from './components/coach/CoachRecommendationsView';
import { GearShoesView } from './components/gear/GearShoesView';
import { InstallPwaPrompt } from './components/common/InstallPwaPrompt';
import { Modal } from './components/common/Modal';
import { storage } from './services/storage';
import { Database, Download, Upload, ShieldCheck, Cloud, Server } from 'lucide-react';
import { SUPABASE_SQL_SCHEMA } from './services/supabaseClient';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [isDataModalOpen, setIsDataModalOpen] = useState(false);
  const [dbTab, setDbTab] = useState<'d1' | 'supabase'>('d1');
  const [importStatus, setImportStatus] = useState<string | null>(null);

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
    updateWorkout,
    resetPreset,
  } = usePlanner();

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
      {/* App Header */}
      <Header
        onOpenLogModal={handleOpenNewLog}
        latestRecovery={latestCheckIn}
        onNavigateToRecovery={() => setActiveTab('recovery')}
      />

      {/* Desktop / Tablet Sub-Navigation */}
      <Navigation activeTab={activeTab} onTabChange={setActiveTab} />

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
            onOpenLogModal={handleOpenNewLog}
            onNavigateToRecovery={() => setActiveTab('recovery')}
          />
        )}

        {activeTab === 'planner' && (
          <WeeklyPlannerView
            plan={plan}
            onToggleComplete={toggleComplete}
            onUpdateWorkout={updateWorkout}
            onResetPreset={resetPreset}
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
              <span>Cloudflare D1 & Supabase Ready</span>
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

      {/* Cloudflare D1 & Supabase Setup Modal */}
      {isDataModalOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsDataModalOpen(false)}
          title="Cloudflare D1 & Cloud Architecture"
          subtitle="Local storage active with seamless Cloudflare D1 and Supabase support."
          maxWidth="max-w-xl"
        >
          <div className="space-y-4 text-xs">
            {importStatus && (
              <div className="p-3 rounded-xl bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00] font-semibold">
                {importStatus}
              </div>
            )}

            <div className="p-3.5 bg-[#090B0E] border border-zinc-800 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-white font-bold">
                <ShieldCheck className="w-4 h-4 text-[#CCFF00]" />
                <span>Zero Fake Data Policy</span>
              </div>
              <p className="text-zinc-400 leading-relaxed">
                ZenkuRun operates on 100% authentic runner logs. Your shoe mileage is calculated directly from your logged activities and initial shoe mileage.
              </p>
            </div>

            {/* Backup & Restore */}
            <div className="space-y-2">
              <span className="text-zinc-300 font-bold uppercase tracking-wider block">
                Local Storage Backup & Restore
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

            {/* Cloud Database Setup Selector */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-2 border-b border-zinc-800 pb-2">
                <button
                  onClick={() => setDbTab('d1')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition ${
                    dbTab === 'd1'
                      ? 'bg-[#CCFF00] text-black'
                      : 'text-zinc-400 hover:text-white bg-zinc-800/60'
                  }`}
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span>Cloudflare D1 (Free)</span>
                </button>
                <button
                  onClick={() => setDbTab('supabase')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition ${
                    dbTab === 'supabase'
                      ? 'bg-[#CCFF00] text-black'
                      : 'text-zinc-400 hover:text-white bg-zinc-800/60'
                  }`}
                >
                  <Server className="w-3.5 h-3.5" />
                  <span>Supabase (PostgreSQL)</span>
                </button>
              </div>

              {dbTab === 'd1' ? (
                <div className="space-y-2">
                  <p className="text-zinc-300">
                    Execute this in your terminal to initialize your free Cloudflare D1 database:
                  </p>
                  <pre className="bg-[#090B0E] p-3 rounded-xl border border-zinc-800 text-[11px] font-mono text-zinc-300 select-all">
                    npx wrangler d1 create zenkurun-db{'\n'}
                    npx wrangler d1 execute zenkurun-db --file=./d1-schema.sql
                  </pre>
                  <p className="text-[11px] text-zinc-400">
                    Schema file is saved at <strong className="text-white">d1-schema.sql</strong> and bound in <strong className="text-white">wrangler.toml</strong>.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-zinc-300">Run this in your Supabase SQL editor:</p>
                  <pre className="bg-[#090B0E] p-3 rounded-xl border border-zinc-800 text-[11px] font-mono text-zinc-400 max-h-48 overflow-y-auto leading-relaxed select-all">
                    {SUPABASE_SQL_SCHEMA}
                  </pre>
                </div>
              )}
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

      {/* PWA Mobile Install Banner */}
      <InstallPwaPrompt />
    </div>
  );
}
