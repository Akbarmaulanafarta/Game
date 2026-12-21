import { useCallback, useEffect, useState } from 'react';

export type HudPreset = 'compact' | 'standard' | 'large';

export interface HudSettings {
  preset: HudPreset;
  showMinimap: boolean;
  showStatusPanel: boolean;
  statusExpanded: boolean;
  uiScale: number; // 0.8 to 1.25
  cameraZoom: number; // 0.65 (wide zoom-out) to 1.5 (close-up), default 0.8
}

const STORAGE_KEY = 'elaria_hud_settings_v1';

function clampZoom(z: number): number {
  return Math.max(0.65, Math.min(1.5, Math.round(z * 20) / 20));
}

function getDefaultSettings(): HudSettings {
  const isSmall = typeof window !== 'undefined' && (window.innerWidth < 768 || window.innerHeight < 500);
  return {
    preset: isSmall ? 'compact' : 'standard',
    showMinimap: true,
    showStatusPanel: true,
    statusExpanded: !isSmall,
    uiScale: 1,
    cameraZoom: 0.8,
  };
}

function loadSettings(): HudSettings {
  const fallback = getDefaultSettings();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<HudSettings>;
    const preset: HudPreset =
      parsed.preset === 'compact' || parsed.preset === 'standard' || parsed.preset === 'large'
        ? parsed.preset
        : fallback.preset;
    const uiScale =
      typeof parsed.uiScale === 'number' && Number.isFinite(parsed.uiScale)
        ? Math.max(0.8, Math.min(1.25, Math.round(parsed.uiScale * 20) / 20))
        : fallback.uiScale;
    const cameraZoom =
      typeof parsed.cameraZoom === 'number' && Number.isFinite(parsed.cameraZoom)
        ? clampZoom(parsed.cameraZoom)
        : fallback.cameraZoom;
    return {
      preset,
      showMinimap: typeof parsed.showMinimap === 'boolean' ? parsed.showMinimap : fallback.showMinimap,
      showStatusPanel:
        typeof parsed.showStatusPanel === 'boolean' ? parsed.showStatusPanel : fallback.showStatusPanel,
      statusExpanded:
        typeof parsed.statusExpanded === 'boolean' ? parsed.statusExpanded : fallback.statusExpanded,
      uiScale,
      cameraZoom,
    };
  } catch {
    return fallback;
  }
}

export function useHudSettings() {
  const [settings, setSettings] = useState<HudSettings>(() => loadSettings());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<HudSettings>) => {
    setSettings((prev) => {
      const next: HudSettings = { ...prev, ...patch };
      if (patch.uiScale !== undefined) {
        next.uiScale = Math.max(0.8, Math.min(1.25, Math.round(patch.uiScale * 20) / 20));
      }
      if (patch.cameraZoom !== undefined) {
        next.cameraZoom = clampZoom(patch.cameraZoom);
      }
      return next;
    });
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(getDefaultSettings());
  }, []);

  return { settings, updateSettings, resetSettings };
}
