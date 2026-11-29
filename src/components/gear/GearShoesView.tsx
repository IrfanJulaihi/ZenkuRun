import React, { useState } from 'react';
import { RunningShoe, ShoeFormData } from '../../types/gear';
import { Plus, Tag, Trash2, CheckCircle2, RotateCcw, AlertTriangle, Image as ImageIcon, Upload, Sparkles } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Shoe3DViewer } from './Shoe3DViewer';

interface GearShoesViewProps {
  shoes: RunningShoe[];
  onAddShoe: (data: ShoeFormData) => Promise<any>;
  onUpdateShoe: (id: string, updates: Partial<RunningShoe>) => Promise<any>;
  onToggleRetireShoe: (id: string) => Promise<any>;
  onSetDefaultShoe: (id: string) => Promise<any>;
  onDeleteShoe: (id: string) => Promise<any>;
}

export const GearShoesView: React.FC<GearShoesViewProps> = ({
  shoes,
  onAddShoe,
  onUpdateShoe,
  onToggleRetireShoe,
  onSetDefaultShoe,
  onDeleteShoe,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingShoe, setEditingShoe] = useState<RunningShoe | null>(null);

  const [formData, setFormData] = useState<ShoeFormData>({
    name: '',
    brand: 'Nike',
    maxMileageKm: 650,
    initialMileageKm: 0,
    purchaseDate: new Date().toISOString().split('T')[0],
    isDefault: shoes.length === 0,
    imageUrl: '',
    notes: '',
  });

  const [filter, setFilter] = useState<'active' | 'retired' | 'all'>('active');

  const filteredShoes = shoes.filter((shoe) => {
    if (filter === 'active') return !shoe.isRetired;
    if (filter === 'retired') return shoe.isRetired;
    return true;
  });

  const openAddModal = () => {
    setEditingShoe(null);
    setFormData({
      name: '',
      brand: 'Nike',
      maxMileageKm: 650,
      initialMileageKm: 0,
      purchaseDate: new Date().toISOString().split('T')[0],
      isDefault: shoes.length === 0,
      imageUrl: '',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (shoe: RunningShoe) => {
    setEditingShoe(shoe);
    setFormData({
      name: shoe.name,
      brand: shoe.brand,
      maxMileageKm: shoe.maxMileageKm,
      initialMileageKm: shoe.initialMileageKm,
      purchaseDate: shoe.purchaseDate || '',
      isDefault: shoe.isDefault,
      imageUrl: shoe.imageUrl || '',
      notes: shoe.notes || '',
    });
    setIsModalOpen(true);
  };

  // Image Upload handler with client-side canvas compression
  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Resize to maximum 600px width/height to keep storage compact
        const maxDim = 600;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/png');
          setFormData((prev) => ({ ...prev, imageUrl: dataUrl }));
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    if (editingShoe) {
      await onUpdateShoe(editingShoe.id, {
        name: formData.name,
        brand: formData.brand,
        maxMileageKm: formData.maxMileageKm,
        initialMileageKm: formData.initialMileageKm,
        purchaseDate: formData.purchaseDate || undefined,
        isDefault: formData.isDefault,
        imageUrl: formData.imageUrl || undefined,
        notes: formData.notes.trim() || undefined,
      });
    } else {
      await onAddShoe(formData);
    }
    setIsModalOpen(false);
  };

  const getShoeWearStatus = (current: number, max: number) => {
    const ratio = current / (max || 650);
    if (ratio >= 1.0) {
      return {
        label: 'Retirement Suggested',
        color: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
        barColor: 'bg-rose-500',
        icon: AlertTriangle,
      };
    } else if (ratio >= 0.8) {
      return {
        label: 'High Mileage (Replace Soon)',
        color: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
        barColor: 'bg-amber-400',
        icon: AlertTriangle,
      };
    } else if (ratio >= 0.5) {
      return {
        label: 'Optimal Mid-Life',
        color: 'text-[#CCFF00] bg-[#CCFF00]/10 border-[#CCFF00]/30',
        barColor: 'bg-[#CCFF00]',
        icon: CheckCircle2,
      };
    }
    return {
      label: 'Fresh Condition',
      color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
      barColor: 'bg-emerald-400',
      icon: CheckCircle2,
    };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#CCFF00]/10 text-[#CCFF00] border border-[#CCFF00]/30 uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Interactive 3D Gear Showcase
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Tag className="w-6 h-6 text-[#CCFF00]" />
            Running Shoes & Gear Rotation
          </h2>
          <p className="text-xs text-zinc-400">
            Add shoe photos with 3D turntable rotation, track exact mileage accumulation, and monitor outsole life.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center justify-center gap-1.5 bg-[#CCFF00] hover:bg-[#d6ff30] text-black font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-md shadow-[#CCFF00]/15 transition"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Add New Shoe</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 text-xs">
        <button
          onClick={() => setFilter('active')}
          className={`px-3 py-1.5 rounded-xl font-semibold transition ${
            filter === 'active'
              ? 'bg-[#CCFF00] text-black'
              : 'bg-[#12151B] text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          Active Rotation ({shoes.filter((s) => !s.isRetired).length})
        </button>
        <button
          onClick={() => setFilter('retired')}
          className={`px-3 py-1.5 rounded-xl font-semibold transition ${
            filter === 'retired'
              ? 'bg-[#CCFF00] text-black'
              : 'bg-[#12151B] text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          Retired ({shoes.filter((s) => s.isRetired).length})
        </button>
        <button
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 rounded-xl font-semibold transition ${
            filter === 'all'
              ? 'bg-[#CCFF00] text-black'
              : 'bg-[#12151B] text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          All Shoes ({shoes.length})
        </button>
      </div>

      {/* Shoes List */}
      {filteredShoes.length === 0 ? (
        <div className="bg-[#12151B] border border-zinc-800 rounded-2xl p-8 sm:p-12 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00] flex items-center justify-center mb-4">
            <Tag className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">No shoes in this section</h3>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto mb-6">
            Add your daily trainer or race-day shoes with pictures and watch them spin in 3D!
          </p>
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 bg-[#CCFF00] hover:bg-[#d5ff28] text-black font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-lg shadow-[#CCFF00]/20 transition"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Add Your First Shoe</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredShoes.map((shoe) => {
            const wear = getShoeWearStatus(shoe.currentMileageKm, shoe.maxMileageKm);
            const percentage = Math.min(
              100,
              Math.round((shoe.currentMileageKm / (shoe.maxMileageKm || 650)) * 100)
            );

            return (
              <div
                key={shoe.id}
                className={`bg-[#12151B] border rounded-2xl p-4 sm:p-5 shadow-xl transition relative flex flex-col justify-between ${
                  shoe.isDefault ? 'border-[#CCFF00]/50 shadow-[#CCFF00]/5' : 'border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div>
                  {/* Top Bar */}
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                          {shoe.brand}
                        </span>
                        {shoe.isDefault && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#CCFF00] text-black uppercase">
                            Default Shoe
                          </span>
                        )}
                        {shoe.isRetired && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
                            Retired
                          </span>
                        )}
                      </div>
                      <h4 className="text-lg font-black text-white tracking-tight">{shoe.name}</h4>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(shoe)}
                        className="px-2 py-1 text-xs text-zinc-400 hover:text-white rounded-lg transition"
                        title="Edit shoe"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => onDeleteShoe(shoe.id)}
                        className="p-1.5 text-zinc-500 hover:text-rose-400 rounded-lg transition"
                        title="Delete shoe"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* 3D Rotating Interactive Viewer */}
                  <div className="my-3">
                    <Shoe3DViewer
                      imageUrl={shoe.imageUrl}
                      shoeName={shoe.name}
                      brand={shoe.brand}
                      wearPercentage={percentage}
                      heightClass="h-44"
                    />
                  </div>

                  {/* Mileage Numbers */}
                  <div className="flex items-baseline justify-between mt-2 mb-1">
                    <span className="text-2xl font-black font-mono text-white">
                      {shoe.currentMileageKm.toFixed(1)}{' '}
                      <span className="text-xs font-normal text-zinc-400 font-sans">
                        / {shoe.maxMileageKm} km
                      </span>
                    </span>
                    <span className="text-xs font-bold font-mono text-zinc-300">
                      {percentage}% worn
                    </span>
                  </div>

                  {/* Mileage Progress Bar */}
                  <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden mb-3">
                    <div
                      className={`h-full ${wear.barColor} transition-all duration-500 rounded-full`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  {/* Wear Status Chip */}
                  <div className="mb-3">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${wear.color}`}
                    >
                      <wear.icon className="w-3 h-3" />
                      {wear.label}
                    </span>
                  </div>

                  {shoe.notes && (
                    <p className="text-xs text-zinc-400 italic bg-zinc-800/40 p-2 rounded-lg mb-3">
                      "{shoe.notes}"
                    </p>
                  )}
                </div>

                {/* Bottom Card Actions */}
                <div className="pt-3 border-t border-zinc-800/70 flex items-center justify-between text-xs">
                  {!shoe.isDefault && !shoe.isRetired && (
                    <button
                      onClick={() => onSetDefaultShoe(shoe.id)}
                      className="text-zinc-400 hover:text-[#CCFF00] font-medium transition"
                    >
                      Make Default
                    </button>
                  )}
                  {shoe.isDefault && (
                    <span className="text-[#CCFF00] font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Auto-selected for runs
                    </span>
                  )}

                  <button
                    onClick={() => onToggleRetireShoe(shoe.id)}
                    className="ml-auto text-zinc-400 hover:text-white flex items-center gap-1 font-medium transition"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{shoe.isRetired ? 'Reactivate Shoe' : 'Retire Shoe'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Shoe Modal */}
      {isModalOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsModalOpen(false)}
          title={editingShoe ? 'Edit Running Shoe' : 'Add Running Shoe'}
          subtitle="Add photos and customize your 3D rotating sneaker showcase."
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Live 3D Preview inside Modal */}
            <div>
              <span className="text-xs font-semibold text-zinc-300 block mb-1.5">
                3D Live Showcase Preview
              </span>
              <Shoe3DViewer
                imageUrl={formData.imageUrl}
                shoeName={formData.name || 'Running Shoe'}
                brand={formData.brand}
                wearPercentage={0}
                heightClass="h-40"
              />
            </div>

            {/* Photo Upload & URL Options */}
            <div className="p-3 bg-[#181D26] border border-zinc-800 rounded-xl space-y-2">
              <label className="block text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#CCFF00]" />
                Shoe Picture (Upload Photo or Paste URL)
              </label>

              <div className="flex items-center gap-2">
                <label className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-xl cursor-pointer transition">
                  <Upload className="w-3.5 h-3.5 text-[#CCFF00]" />
                  <span>{formData.imageUrl ? 'Change Photo' : 'Upload Shoe Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFile}
                    className="hidden"
                  />
                </label>

                {formData.imageUrl && (
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, imageUrl: '' })}
                    className="text-xs text-rose-400 hover:text-rose-300 px-2 py-1"
                  >
                    Remove
                  </button>
                )}
              </div>

              <div>
                <input
                  type="url"
                  placeholder="Or paste image URL (e.g. https://...)"
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  className="w-full bg-[#12151B] border border-zinc-750 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Shoe Name / Model *
              </label>
              <input
                type="text"
                placeholder="e.g. Vaporfly 3, Novablast 4, Endorphin Speed 3..."
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Brand</label>
                <select
                  value={formData.brand}
                  onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                  className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                >
                  <option value="Nike">Nike</option>
                  <option value="Asics">Asics</option>
                  <option value="Saucony">Saucony</option>
                  <option value="Adidas">Adidas</option>
                  <option value="Hoka">Hoka</option>
                  <option value="Puma">Puma</option>
                  <option value="Brooks">Brooks</option>
                  <option value="New Balance">New Balance</option>
                  <option value="On Running">On Running</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Lifespan Limit (km)
                </label>
                <input
                  type="number"
                  min="200"
                  max="1500"
                  step="50"
                  value={formData.maxMileageKm}
                  onChange={(e) =>
                    setFormData({ ...formData, maxMileageKm: parseInt(e.target.value, 10) || 650 })
                  }
                  className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00] font-mono"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Initial Prior Mileage (km)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  placeholder="0"
                  value={formData.initialMileageKm}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      initialMileageKm: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00] font-mono"
                />
                <span className="text-[10px] text-zinc-500">
                  Set this if already used before adding here.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Purchase Date
                </label>
                <input
                  type="date"
                  value={formData.purchaseDate}
                  onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                  className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="defaultShoeCheck"
                checked={formData.isDefault}
                onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
                className="w-4 h-4 accent-[#CCFF00] rounded cursor-pointer"
              />
              <label htmlFor="defaultShoeCheck" className="text-xs text-zinc-300 cursor-pointer">
                Set as my default shoe for future runs
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Notes</label>
              <textarea
                rows={2}
                placeholder="Comfort, intended purpose (tempo/race/long run), cushion feel..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full bg-[#181D26] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00] resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-xs font-bold text-black bg-[#CCFF00]"
              >
                {editingShoe ? 'Save Changes' : 'Save Shoe'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
