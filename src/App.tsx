import React, { useState, useMemo } from 'react';
import { useActivities } from './hooks/useActivities';
import { useRecovery } from './hooks/useRecovery';
import { usePlanner } from './hooks/usePlanner';
import { useGoalTracker } from './hooks/useGoalTracker';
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
import { Modal } from './components/common/Modal';
import { storage } from './services/storage';
import { Database, Download, Upload, ShieldCheck } from 'lucide-react';
import { SUPABASE_SQL_SCHEMA } from './services/supabaseClient';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [isDataModalOpen, setIsDataModalOpen] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  // Core Hooks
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

  const {
    checkIns,
    todayCheckIn,
    latestCheckIn,
    saveCheckIn,
    deleteCheckIn,
    reload: reloadRecovery,
  } = useRecovery();

  const {
    plan,
    toggleComplete,
    updateWorkout,
    resetPreset,
  } = usePlanner();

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
            onOpenLogModal={handleOpenNewLog}
            onEditActivity={handleEditActivity}
            onDeleteActivity={deleteActivity}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'activities' && (
          <ActivityListView
            activities={filteredActivities}
            onOpenLogModal={handleOpenNewLog}
            onEditActivity={handleEditActivity}
            onDeleteActivity={deleteActivity}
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

        {/* Footer info & Supabase Readiness */}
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
              <Database className="w-3.5 h-3.5" />
              <span>Storage & Supabase Ready</span>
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
      />

      {/* Supabase & Data Management Modal */}
      {isDataModalOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsDataModalOpen(false)}
          title="Data Architecture & Supabase Readiness"
          subtitle="Local storage V1 with clean PostgreSQL/Supabase schema."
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
                ZenkuRun begins with clean, unpolluted local storage. Every kilometer, heart rate zone, and recovery check-in reflects your authentic training.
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

            {/* Supabase Schema Viewer */}
            <div className="space-y-2">
              <span className="text-zinc-300 font-bold uppercase tracking-wider block">
                Supabase Migration SQL Ready
              </span>
              <pre className="bg-[#090B0E] p-3 rounded-xl border border-zinc-800 text-[11px] font-mono text-zinc-400 max-h-48 overflow-y-auto leading-relaxed select-all">
                {SUPABASE_SQL_SCHEMA}
              </pre>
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
    </div>
  );
}
