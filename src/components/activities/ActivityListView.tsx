import React, { useState } from 'react';
import { Activity, WorkoutType } from '../../types/activity';
import { RunningShoe } from '../../types/gear';
import { ActivityCard } from './ActivityCard';
import { WORKOUT_TYPES } from '../../utils/constants';
import { Search, Plus, Footprints, Film } from 'lucide-react';

interface ActivityListViewProps {
  activities: Activity[];
  shoes?: RunningShoe[];
  onOpenLogModal: () => void;
  onOpenWeekendRecap: () => void;
  onEditActivity: (activity: Activity) => void;
  onDeleteActivity: (id: string) => void;
  filterType: WorkoutType | 'all';
  onFilterTypeChange: (type: WorkoutType | 'all') => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  sortBy: string;
  onSortByChange: (sort: any) => void;
}

export const ActivityListView: React.FC<ActivityListViewProps> = ({
  activities,
  shoes = [],
  onOpenLogModal,
  onOpenWeekendRecap,
  onEditActivity,
  onDeleteActivity,
  filterType,
  onFilterTypeChange,
  searchQuery,
  onSearchQueryChange,
  sortBy,
  onSortByChange,
}) => {
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const confirmDelete = (id: string) => {
    setDeleteConfirmId(id);
  };

  const handleConfirmedDelete = () => {
    if (deleteConfirmId) {
      onDeleteActivity(deleteConfirmId);
      setDeleteConfirmId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Footprints className="w-6 h-6 text-[#CCFF00]" />
            Activity History
          </h2>
          <p className="text-xs text-zinc-400">
            {activities.length} {activities.length === 1 ? 'activity' : 'activities'} recorded
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onOpenWeekendRecap}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-3 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800">
            <Film className="h-4 w-4" aria-hidden="true" /> Week 1 highlights
          </button>
          <button type="button" onClick={onOpenLogModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#CCFF00] px-3 py-2.5 text-xs font-bold text-black">
            <Plus className="h-4 w-4" aria-hidden="true" /> Log run
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {/* Search */}
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search notes, workout types, terrain..."
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            className="w-full bg-[#12151B] border border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#CCFF00]"
          />
        </div>

        {/* Sort */}
        <div>
          <select
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value)}
            className="w-full bg-[#12151B] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
          >
            <option value="date_desc">Newest First</option>
            <option value="date_asc">Oldest First</option>
            <option value="distance_desc">Longest Distance</option>
            <option value="pace_fastest">Fastest Pace</option>
          </select>
        </div>
      </div>

      {/* Workout Type Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
        <button
          onClick={() => onFilterTypeChange('all')}
          className={`px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition ${
            filterType === 'all'
              ? 'bg-[#CCFF00] text-black font-bold'
              : 'bg-[#12151B] text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          All Runs
        </button>
        {(Object.keys(WORKOUT_TYPES) as WorkoutType[]).map((type) => (
          <button
            key={type}
            onClick={() => onFilterTypeChange(type)}
            className={`px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition ${
              filterType === type
                ? 'bg-[#CCFF00] text-black font-bold'
                : 'bg-[#12151B] text-zinc-400 hover:text-white border border-zinc-800'
            }`}
          >
            {WORKOUT_TYPES[type].label}
          </button>
        ))}
      </div>

      {/* Activities List */}
      {activities.length === 0 ? (
        <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-8 sm:p-12 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00] flex items-center justify-center mb-4">
            <Footprints className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">No activities recorded yet</h3>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto mb-6">
            ZenkuRun keeps your raw athletic data clean. Log your first run to start receiving personalized coaching and tracking your 1:50 half-marathon progress.
          </p>
          <button
            onClick={onOpenLogModal}
            className="inline-flex items-center gap-2 bg-[#CCFF00] hover:bg-[#d8ff37] text-black font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-lg shadow-[#CCFF00]/20 transition"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Record First Workout</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {activities.map((act) => (
            <ActivityCard
              key={act.id}
              activity={act}
              shoes={shoes}
              onEdit={onEditActivity}
              onDelete={confirmDelete}
            />
          ))}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-5 max-w-sm w-full space-y-4">
            <h4 className="text-base font-bold text-white">Delete Activity?</h4>
            <p className="text-xs text-zinc-400">
              This workout will be permanently removed from your history and training load calculations. This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-800 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmedDelete}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 transition"
              >
                Delete Workout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
