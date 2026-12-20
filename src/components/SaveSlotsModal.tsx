import { useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Ghost,
  MapPin,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ElariaEngine } from '../game/engine';
import type { HudSnapshot, SaveSlotId, SaveSlotMeta } from '../game/types';

interface SaveSlotsModalProps {
  hud: HudSnapshot;
  engine: ElariaEngine | null;
  mode: 'save' | 'load';
  onClose: () => void;
  onLoaded?: () => void;
}

const SLOT_IDS: SaveSlotId[] = [1, 2, 3];

function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}j ${m}m`;
  return `${m}m ${s % 60}d`;
}

function formatDateTime(ts: number): string {
  if (!ts) return '-';
  try {
    return new Date(ts).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return new Date(ts).toLocaleString();
  }
}

export function SaveSlotsModal({ hud, engine, mode, onClose, onLoaded }: SaveSlotsModalProps) {
  const [viewMode, setViewMode] = useState<'save' | 'load'>(mode);
  const [worldNameInput, setWorldNameInput] = useState(hud.worldName || 'Elaria');
  const [playerNameInput, setPlayerNameInput] = useState(hud.playerName || 'Traveler');
  const [busySlot, setBusySlot] = useState<SaveSlotId | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<SaveSlotId | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const slotMap = new Map<SaveSlotId, SaveSlotMeta>();
  for (const s of hud.saveSlots) slotMap.set(s.slotId, s);

  const handleSave = async (slotId: SaveSlotId) => {
    if (!engine || busySlot !== null) return;
    setBusySlot(slotId);
    setFeedback(null);
    const ok = await engine.saveToSlot(slotId, worldNameInput.trim() || 'Elaria', playerNameInput.trim() || 'Traveler');
    setBusySlot(null);
    setFeedback({
      ok,
      text: ok ? `Berhasil disimpan ke Slot ${slotId}!` : hud.saveError || 'Gagal menyimpan permainan.',
    });
  };

  const handleLoad = async (slotId: SaveSlotId, useBackup = false) => {
    if (!engine || busySlot !== null) return;
    setBusySlot(slotId);
    setFeedback(null);
    const ok = await engine.loadFromSlot(slotId, useBackup);
    setBusySlot(null);
    if (ok) {
      onLoaded?.();
      onClose();
    } else {
      setFeedback({
        ok: false,
        text: useBackup ? 'Backup slot tidak valid atau tidak tersedia.' : 'Gagal memuat slot — save lama tidak dihapus.',
      });
    }
  };

  const handleDelete = async (slotId: SaveSlotId) => {
    if (!engine || busySlot !== null) return;
    setBusySlot(slotId);
    await engine.deleteSaveSlot(slotId);
    setBusySlot(null);
    setConfirmDelete(null);
    setFeedback({ ok: true, text: `Slot ${slotId} telah dihapus.` });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="parchment-panel flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#4a311f]/25 bg-[#e6cea0]/80 px-4 py-3">
          <div className="flex items-center gap-2">
            <Save className="h-4 w-4 text-[#3a2415]" />
            <h2 className="font-pixel text-xs text-[#3a2415] sm:text-sm">
              {viewMode === 'save' ? 'Save Game' : 'Load Game'}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            {hud.mode !== 'TITLE' && (
              <button
                type="button"
                onClick={() => setViewMode('save')}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-bold ${
                  viewMode === 'save'
                    ? 'border-[#2f1c10] bg-[#4f8c46] text-white'
                    : 'border-[#4a311f]/30 bg-[#fbf1da] text-[#3a2415]'
                }`}
              >
                Save
              </button>
            )}
            <button
              type="button"
              onClick={() => setViewMode('load')}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-bold ${
                viewMode === 'load'
                  ? 'border-[#2f1c10] bg-[#3b72a6] text-white'
                  : 'border-[#4a311f]/30 bg-[#fbf1da] text-[#3a2415]'
              }`}
            >
              Load
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#4a311f]/30 bg-[#fbf1da] text-[#3a2415]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-3 sm:p-4">
          {/* Save World/Player Name Inputs */}
          {viewMode === 'save' && hud.mode !== 'TITLE' && (
            <div className="grid grid-cols-1 gap-2 rounded-lg border border-[#4a311f]/20 bg-[#fff8e8] p-2.5 sm:grid-cols-2">
              <label className="flex flex-col gap-0.5 text-[10px] font-bold text-[#5c3e26]">
                Nama Dunia
                <input
                  type="text"
                  maxLength={32}
                  value={worldNameInput}
                  onChange={(e) => setWorldNameInput(e.target.value)}
                  className="rounded border border-[#4a311f]/30 bg-white px-2 py-1.5 text-xs font-semibold text-[#2f1c10]"
                  placeholder="Elaria"
                />
              </label>
              <label className="flex flex-col gap-0.5 text-[10px] font-bold text-[#5c3e26]">
                Nama Karakter
                <input
                  type="text"
                  maxLength={24}
                  value={playerNameInput}
                  onChange={(e) => setPlayerNameInput(e.target.value)}
                  className="rounded border border-[#4a311f]/30 bg-white px-2 py-1.5 text-xs font-semibold text-[#2f1c10]"
                  placeholder="Traveler"
                />
              </label>
            </div>
          )}

          {/* Save Status Feedback */}
          {feedback && (
            <div
              className={`rounded-lg border px-3 py-2 text-xs font-bold ${
                feedback.ok
                  ? 'border-[#3d7c36] bg-[#e6f5e3] text-[#1e4d1a]'
                  : 'border-[#c4453c] bg-[#fde8e6] text-[#7a1e18]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* 3 Save Slots */}
          <div className="flex flex-col gap-2.5">
            {SLOT_IDS.map((slotId) => {
              const meta = slotMap.get(slotId);
              const isActive = hud.activeSaveSlot === slotId && hud.mode !== 'TITLE';
              const isBusy = busySlot === slotId;

              return (
                <div
                  key={slotId}
                  className={`rounded-lg border-2 p-3 ${
                    meta?.corrupted
                      ? 'border-[#c4453c] bg-[#fff0ee]'
                      : isActive
                        ? 'border-[#4f8c46] bg-[#f4fced]'
                        : 'border-[#4a311f]/25 bg-[#fff9eb]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-pixel rounded bg-[#4a311f] px-1.5 py-0.5 text-[10px] text-[#fff4d6]">
                          SLOT {slotId}
                        </span>
                        {meta ? (
                          <span className="truncate text-xs font-bold text-[#2f1c10]">
                            {meta.worldName} · {meta.playerName}
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-[#7a5b40]">Slot Kosong</span>
                        )}
                        {isActive && (
                          <span className="rounded bg-[#4f8c46]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#23541d]">
                            Aktif
                          </span>
                        )}
                        {meta?.hasBackup && (
                          <span className="rounded bg-[#3b72a6]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#244e78]">
                            Backup Ready
                          </span>
                        )}
                      </div>

                      {meta && !meta.corrupted && (
                        <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10px] text-[#543a24] sm:grid-cols-3">
                          <span>Level: <b>Lv.{meta.playerLevel}</b></span>
                          <span className="flex items-center gap-1">
                            <Sparkles className="h-3 w-3 text-[#6c4cd6]" />
                            Magic: <b>Lv.{meta.magicLevel}</b>
                          </span>
                          <span className="flex items-center gap-1">
                            <Ghost className="h-3 w-3 text-[#2f8096]" />
                            Hantu: <b>{meta.activeGhostCount}</b>
                          </span>
                          <span>
                            {meta.season} · Hari {meta.day} ({meta.timeString})
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-[#6e4c30]" />
                            Main: <b>{formatDuration(meta.playTimeSeconds)}</b>
                          </span>
                          <span className="flex items-center gap-1 truncate">
                            <MapPin className="h-3 w-3 shrink-0 text-[#8a5d10]" />
                            <span className="truncate capitalize">{meta.locationLabel}</span>
                          </span>
                          <span className="col-span-2 text-[9px] text-[#7a5b40] sm:col-span-3">
                            Disimpan: {formatDateTime(meta.lastSavedAt)} (Schema v{meta.schemaVersion})
                          </span>
                        </div>
                      )}

                      {meta?.corrupted && (
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] font-bold text-[#8c231c]">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span>{meta.error || 'Save rusak — gunakan backup jika tersedia.'}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Slot Actions */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#4a311f]/15 pt-2">
                    {viewMode === 'save' && hud.mode !== 'TITLE' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSave(slotId)}
                        className="leaf-button flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold disabled:opacity-50"
                      >
                        <Save className="h-3.5 w-3.5" />
                        {isBusy ? 'Menyimpan...' : meta ? 'Timpa Save' : 'Simpan di Sini'}
                      </button>
                    )}

                    {meta && !meta.corrupted && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleLoad(slotId, false)}
                        className="flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border-2 border-[#234566] bg-[#3b72a6] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#31608c] disabled:opacity-50"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {isBusy ? 'Memuat...' : 'Muat'}
                      </button>
                    )}

                    {meta?.hasBackup && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleLoad(slotId, true)}
                        className="wood-button flex min-h-9 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold disabled:opacity-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Backup
                      </button>
                    )}

                    {meta && (
                      confirmDelete === slotId ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(null)}
                            className="wood-button min-h-9 rounded-lg px-2.5 py-1 text-[11px] font-bold"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(slotId)}
                            className="min-h-9 rounded-lg border-2 border-[#7a1e18] bg-[#c4453c] px-2.5 py-1 text-[11px] font-bold text-white"
                          >
                            Hapus Ya
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDelete(slotId)}
                          className="flex min-h-9 items-center gap-1 rounded-lg border border-[#c4453c]/50 bg-[#fde8e6] px-2.5 py-1.5 text-[11px] font-bold text-[#8c231c] hover:bg-[#fad2ce]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
