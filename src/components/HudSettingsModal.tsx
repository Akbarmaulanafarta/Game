import {
  Backpack,
  BookOpen,
  Eye,
  EyeOff,
  Gamepad2,
  Ghost,
  Globe,
  Hammer,
  Map as MapIcon,
  Move,
  Music,
  Pause,
  RotateCcw,
  Save,
  ScrollText,
  Shield,
  Shirt,
  SlidersHorizontal,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { HudPreset, HudSettings } from '../hooks/useHudSettings';
import type { ModalTab } from '../game/engine';

interface HudSettingsModalProps {
  settings: HudSettings;
  onUpdate: (patch: Partial<HudSettings>) => void;
  onReset: () => void;
  onClose: () => void;
  showTouch: boolean;
  onToggleTouch: () => void;
  muted: boolean;
  onToggleMute: () => void;
  musicEnabled?: boolean;
  onToggleMusic?: () => void;
  lowFx: boolean;
  onToggleLowFx: () => void;
  sakuraRainEnabled?: boolean;
  onToggleSakuraRain?: () => void;
  timeSpeed: number;
  onSetTimeSpeed: (speed: number) => void;
  onOpenPanel: (tab: Exclude<ModalTab, 'none'>) => void;
  onOpenMagic: () => void;
  onOpenCatalog?: () => void;
  onOpenSave: (mode: 'save' | 'load') => void;
  onPause: () => void;
  interactionMode: 'normal' | 'move' | 'demolish';
  onSetInteractionMode: (mode: 'normal' | 'move' | 'demolish') => void;
  inInterior: boolean;
  readyQuests: number;
  ghostCount: number;
  maxGhosts: number;
  hasWorldAlert: boolean;
}

const PRESETS: { id: HudPreset; label: string; desc: string }[] = [
  { id: 'compact', label: 'Compact', desc: 'Layar paling lega' },
  { id: 'standard', label: 'Standard', desc: 'Seimbang & rapi' },
  { id: 'large', label: 'Large', desc: 'Tombol besar sentuh' },
];

export function HudSettingsModal({
  settings,
  onUpdate,
  onReset,
  onClose,
  showTouch,
  onToggleTouch,
  muted,
  onToggleMute,
  musicEnabled = true,
  onToggleMusic,
  lowFx,
  onToggleLowFx,
  sakuraRainEnabled = true,
  onToggleSakuraRain,
  timeSpeed,
  onSetTimeSpeed,
  onOpenPanel,
  onOpenMagic,
  onOpenCatalog,
  onOpenSave,
  onPause,
  interactionMode,
  onSetInteractionMode,
  inInterior,
  readyQuests,
  ghostCount,
  maxGhosts,
  hasWorldAlert,
}: HudSettingsModalProps) {
  const quickPanels: {
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
    badge?: number | string;
    active?: boolean;
  }[] = [
    { label: 'Tas', icon: <Backpack className="h-4 w-4" />, onClick: () => onOpenPanel('inventory') },
    { label: 'Status', icon: <Shield className="h-4 w-4" />, onClick: () => onOpenPanel('status') },
    { label: 'Rakit', icon: <Hammer className="h-4 w-4" />, onClick: () => onOpenPanel('crafting') },
    {
      label: 'Misi',
      icon: <ScrollText className="h-4 w-4" />,
      onClick: () => onOpenPanel('quests'),
      badge: readyQuests > 0 ? readyQuests : undefined,
    },
    { label: 'Peta', icon: <MapIcon className="h-4 w-4" />, onClick: () => onOpenPanel('map') },
    { label: 'Warga', icon: <Users className="h-4 w-4" />, onClick: () => onOpenPanel('village') },
    {
      label: 'Sihir',
      icon: <Ghost className="h-4 w-4 text-[#7052bd]" />,
      onClick: onOpenMagic,
      badge: ghostCount > 0 ? `${ghostCount}/${maxGhosts}` : undefined,
    },
    { label: 'Kostum', icon: <Shirt className="h-4 w-4" />, onClick: () => onOpenPanel('customize') },
    ...(onOpenCatalog
      ? [{ label: 'Katalog', icon: <BookOpen className="h-4 w-4 text-[#3b6e35]" />, onClick: onOpenCatalog }]
      : []),
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="parchment-panel flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#4a311f]/20 bg-[#e6cea0]/65 px-4 py-2.5">
          <div className="flex items-center gap-2 font-pixel text-xs text-[#3a2415] sm:text-sm">
            <SlidersHorizontal className="h-4 w-4" />
            <span>Menu &amp; Pengaturan HUD</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#4a311f]/25 bg-[#fbf1da] text-[#3a2415] hover:bg-[#efe0bf]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-[#3a2415]">
          {/* Quick Panel Switcher */}
          <section className="space-y-2">
            <div className="text-[11px] font-bold tracking-wide text-[#5e4129] uppercase">
              Panel Permainan
            </div>
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-3">
              {quickPanels.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    onClose();
                    p.onClick();
                  }}
                  className="relative flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg border border-[#4a311f]/20 bg-[#faf0d8] px-2 py-2 text-[11px] font-semibold text-[#3a2415] transition-colors hover:bg-[#efe0bf] active:scale-95"
                >
                  {p.icon}
                  <span className="whitespace-nowrap">{p.label}</span>
                  {p.badge !== undefined && (
                    <span className="absolute top-1 right-1 rounded bg-[#d94545] px-1 text-[9px] leading-tight font-bold text-white tabular-nums">
                      {p.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </section>

          {/* Build / Save / Pause Actions */}
          <section className="grid grid-cols-2 gap-1.5 border-t border-[#4a311f]/15 pt-3 sm:grid-cols-4">
            {!inInterior && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onSetInteractionMode(interactionMode === 'move' ? 'normal' : 'move');
                    onClose();
                  }}
                  className={`flex min-h-10 items-center justify-center gap-1.5 rounded-lg border px-2 text-[11px] font-semibold transition-colors ${
                    interactionMode === 'move'
                      ? 'border-[#215b7d] bg-[#2f6f99] text-white'
                      : 'border-[#4a311f]/20 bg-[#faf0d8] hover:bg-[#efe0bf]'
                  }`}
                >
                  <Move className="h-3.5 w-3.5" />
                  Pindah
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSetInteractionMode(interactionMode === 'demolish' ? 'normal' : 'demolish');
                    onClose();
                  }}
                  className={`flex min-h-10 items-center justify-center gap-1.5 rounded-lg border px-2 text-[11px] font-semibold transition-colors ${
                    interactionMode === 'demolish'
                      ? 'border-[#6e1c18] bg-[#a8322c] text-white'
                      : 'border-[#4a311f]/20 bg-[#faf0d8] hover:bg-[#efe0bf]'
                  }`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSave('save');
              }}
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[#4a311f]/20 bg-[#faf0d8] px-2 text-[11px] font-semibold hover:bg-[#efe0bf]"
            >
              <Save className="h-3.5 w-3.5" />
              Simpan
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onPause();
              }}
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[#4a311f]/20 bg-[#faf0d8] px-2 text-[11px] font-semibold hover:bg-[#efe0bf]"
            >
              <Pause className="h-3.5 w-3.5" />
              Jeda
            </button>
          </section>

          {/* HUD Layout Presets */}
          <section className="space-y-2 border-t border-[#4a311f]/15 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wide text-[#5e4129] uppercase">
                Mode Tampilan HUD
              </span>
              <button
                type="button"
                onClick={onReset}
                className="flex items-center gap-1 text-[10px] font-semibold text-[#6e4c30] hover:text-[#3a2415]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {PRESETS.map((p) => {
                const active = settings.preset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onUpdate({ preset: p.id })}
                    className={`flex flex-col items-center rounded-lg border px-2 py-2 text-center transition-colors ${
                      active
                        ? 'border-[#21451e] bg-[#467f3f] text-white'
                        : 'border-[#4a311f]/20 bg-[#faf0d8] text-[#3a2415] hover:bg-[#efe0bf]'
                    }`}
                  >
                    <span className="text-xs font-bold whitespace-nowrap">{p.label}</span>
                    <span className={`text-[9px] leading-tight ${active ? 'text-[#e5f7e2]' : 'text-[#6e4c30]'}`}>
                      {p.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Visibility Toggles */}
          <section className="space-y-2 border-t border-[#4a311f]/15 pt-3">
            <div className="text-[11px] font-bold tracking-wide text-[#5e4129] uppercase">
              Elemen &amp; Kontrol
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <ToggleRow
                label="Minimap"
                active={settings.showMinimap}
                icon={settings.showMinimap ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                onClick={() => onUpdate({ showMinimap: !settings.showMinimap })}
              />
              <ToggleRow
                label="Status Panel"
                active={settings.showStatusPanel}
                icon={settings.showStatusPanel ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                onClick={() => onUpdate({ showStatusPanel: !settings.showStatusPanel })}
              />
              <ToggleRow
                label="Touch Controls"
                active={showTouch}
                icon={<Gamepad2 className="h-3.5 w-3.5" />}
                onClick={onToggleTouch}
              />
              <ToggleRow
                label={muted ? 'Suara Mati' : 'Suara Aktif'}
                active={!muted}
                icon={muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                onClick={onToggleMute}
              />
              {onToggleMusic && (
                <ToggleRow
                  label={musicEnabled ? 'Musik (BGM)' : 'Musik Mati'}
                  active={musicEnabled && !muted}
                  icon={<Music className="h-3.5 w-3.5" />}
                  onClick={onToggleMusic}
                />
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-semibold text-[#4a311f]">Low-FX (Android)</span>
              <button
                type="button"
                onClick={onToggleLowFx}
                className={`rounded-md border px-3 py-1 text-[10px] font-bold ${
                  lowFx
                    ? 'border-[#21451e] bg-[#467f3f] text-white'
                    : 'border-[#4a311f]/25 bg-[#faf0d8] text-[#3a2415]'
                }`}
              >
                {lowFx ? 'ON' : 'OFF'}
              </button>
            </div>
            {onToggleSakuraRain && (
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-semibold text-[#4a311f]">Hujan Kelopak Sakura</span>
                <button
                  type="button"
                  onClick={onToggleSakuraRain}
                  className={`rounded-md border px-3 py-1 text-[10px] font-bold ${
                    sakuraRainEnabled
                      ? 'border-[#9d174d] bg-[#db2777] text-white'
                      : 'border-[#4a311f]/25 bg-[#faf0d8] text-[#3a2415]'
                  }`}
                >
                  {sakuraRainEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            )}
          </section>

          {/* Custom UI Scale */}
          <section className="space-y-1.5 border-t border-[#4a311f]/15 pt-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[#4a311f]">
              <span>Custom UI Scale</span>
              <span className="font-pixel text-[11px] tabular-nums">{Math.round(settings.uiScale * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.8}
              max={1.25}
              step={0.05}
              value={settings.uiScale}
              onChange={(e) => onUpdate({ uiScale: parseFloat(e.target.value) })}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#d9c398] accent-[#467f3f]"
            />
            <div className="flex justify-between text-[10px] text-[#6e4c30] tabular-nums">
              <span>80%</span>
              <span>100%</span>
              <span>125%</span>
            </div>
          </section>

          {/* Camera Zoom (default zoomed-out 80% for wider field of view) */}
          <section className="space-y-1.5 border-t border-[#4a311f]/15 pt-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[#4a311f]">
              <span>Zoom Kamera</span>
              <span className="font-pixel text-[11px] tabular-nums">{Math.round(settings.cameraZoom * 100)}%</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdate({ cameraZoom: Math.max(0.65, settings.cameraZoom - 0.1) })}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#4a311f]/25 bg-[#faf0d8] font-pixel text-xs hover:bg-[#efe0bf]"
                aria-label="Zoom out"
              >
                −
              </button>
              <input
                type="range"
                min={0.65}
                max={1.5}
                step={0.05}
                value={settings.cameraZoom}
                onChange={(e) => onUpdate({ cameraZoom: parseFloat(e.target.value) })}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#d9c398] accent-[#467f3f]"
              />
              <button
                type="button"
                onClick={() => onUpdate({ cameraZoom: Math.min(1.5, settings.cameraZoom + 0.1) })}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#4a311f]/25 bg-[#faf0d8] font-pixel text-xs hover:bg-[#efe0bf]"
                aria-label="Zoom in"
              >
                +
              </button>
            </div>
            <div className="flex justify-between text-[10px] text-[#6e4c30] tabular-nums">
              <span>65% (Luas)</span>
              <span>80% (Default)</span>
              <span>150% (Dekat)</span>
            </div>
          </section>

          {/* Time Speed */}
          <section className="space-y-1.5 border-t border-[#4a311f]/15 pt-3">
            <div className="text-[11px] font-bold tracking-wide text-[#5e4129] uppercase">
              Kecepatan Waktu
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[0.5, 1, 1.5, 2].map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => onSetTimeSpeed(sp)}
                  className={`rounded-md border py-1.5 font-pixel text-[10px] tabular-nums ${
                    timeSpeed === sp
                      ? 'border-[#21451e] bg-[#467f3f] text-white'
                      : 'border-[#4a311f]/20 bg-[#faf0d8] text-[#3a2415] hover:bg-[#efe0bf]'
                  }`}
                >
                  {sp}×
                </button>
              ))}
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  active,
  icon,
  onClick,
}: {
  label: string;
  active: boolean;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-10 items-center justify-between gap-2 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
        active
          ? 'border-[#21451e] bg-[#467f3f] text-white'
          : 'border-[#4a311f]/20 bg-[#faf0d8] text-[#4a311f] hover:bg-[#efe0bf]'
      }`}
    >
      <span className="flex items-center gap-1.5 truncate">
        {icon}
        <span className="truncate">{label}</span>
      </span>
      <span className="font-pixel text-[9px]">{active ? 'ON' : 'OFF'}</span>
    </button>
  );
}
