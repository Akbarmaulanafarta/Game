import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  Backpack,
  BedDouble,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  Coins,
  Compass,
  Droplets,
  Eye,
  EyeOff,
  Flame,
  Gamepad2,
  Ghost,
  Globe,
  Hammer,
  Heart,
  Home,
  Map as MapIcon,
  Maximize2,
  Menu,
  Moon,
  Move,
  Pause,
  Play,
  RotateCcw,
  Save,
  ScrollText,
  Shield,
  ShieldAlert,
  Shirt,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
  Upload,
  Utensils,
  Users,
  Volume2,
  VolumeX,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import { CustomizeModal } from './components/CustomizeModal';
import { CatalogModal } from './components/CatalogModal';
import { HudSettingsModal } from './components/HudSettingsModal';
import { LivestockBarnModal } from './components/LivestockBarnModal';
import { MagicModal } from './components/MagicModal';
import { SaveSlotsModal } from './components/SaveSlotsModal';
import { SpiritRealmModal } from './components/SpiritRealmModal';
import { TradeConfirmModal } from './components/TradeConfirmModal';
import { WorldNpcModal } from './components/WorldNpcModal';
import { CapitalShopModal } from './components/CapitalShopModal';
import { BlackMarketPanel } from './components/BlackMarketPanel';
import { NoticeBoardModal } from './components/NoticeBoardModal';
import { RoyalSummitModal } from './components/RoyalSummitModal';
import { WitchTradeModal } from './components/WitchTradeModal';
import { getWorldLeaderPositions } from './game/royalSummit';
import { createInitialMagicState } from './game/magic';
import { GameMenuModal } from './components/GameMenuModal';
import { LoadingScreen } from './components/LoadingScreen';
import { ItemIcon } from './components/PixelSprite';
import { TouchControls } from './components/TouchControls';
import { StoryIntroModal } from './components/StoryIntroModal';
import { useHudSettings } from './hooks/useHudSettings';
import { DEFAULT_APPEARANCE, HOTBAR_SIZE, ITEMS, QUESTS, formatGameTime } from './game/constants';
import {
  ENDING_SLIDES,
  STORY_CHAPTERS,
  STORY_ENDING_KEY,
  type StoryChapter,
} from './game/storyline';
import { ElariaEngine, type ModalTab } from './game/engine';
import type { HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  mode: 'TITLE',
  day: 1,
  season: 'Spring',
  weather: 'clear',
  minute: 420,
  timeString: formatGameTime(420),
  phaseLabel: 'Morning',
  isNight: false,
  timeSpeed: 1,
  lowFx: false,
  sakuraRainEnabled: true,
  stage: 'early',
  biome: 'meadow',
  inSafeZone: false,
  sitting: false,
  lookoutActive: false,
  isSwimming: false,
  inShallowWater: false,
  isDiving: false,
  oxygen: 100,
  maxOxygen: 100,
  inBoat: false,
  hasBoat: false,
  stalkerDistance: null,
  stalkerBehavior: null,
  hp: 100,
  maxHp: 100,
  stamina: 100,
  maxStamina: 100,
  hunger: 100,
  maxHunger: 100,
  thirst: 100,
  maxThirst: 100,
  defense: 0,
  coins: 60,
  waterCanCharges: 12,
  maxWaterCanCharges: 12,
  inventory: [],
  equipment: {
    weapon: null,
    axe: null,
    pickaxe: null,
    hoe: null,
    watering_can: null,
    fishing_rod: null,
    armor: null,
    offhand: null,
  },
  selectedSlot: 0,
  selectedTile: null,
  targetLabel: null,
  targetShortLabel: null,
  targetAction: null,
  canInteract: false,
  attackTargetLabel: null,
  attackTargetHpPct: null,
  canAttack: false,
  attackReady: true,
  nearbyStations: ['hand'],
  activeCraftingStation: null,
  activeInterior: null,
  sleepPrompt: null,
  family: {
    spouseId: null,
    spouseIds: [],
    marriedDay: null,
    familyProgress: 0,
    children: [],
    pendingChildName: false,
  },
  playerHouseCount: 0,
  buildModeItem: null,
  interactionMode: 'normal',
  movingBuilding: null,
  demolishPrompt: null,
  civilization: {
    settlements: [],
    reputations: { human: 20, goblin: -15, village: 15, military: 10 },
    captives: [],
    events: [],
    playerAgeDays: 0,
    playerAgingSpeed: 0.15,
    nextEventDay: 2,
    contributionScore: 0,
    heroTitle: 'Traveler',
    hasPlayerMonument: false,
  },
  mapSettings: {
    detail: 'medium',
    showVillages: true,
    showPlayer: true,
    showDiscovered: false,
  },
  fishingActive: false,
  dodgeReady: true,
  toast: null,
  banner: null,
  activity: null,
  appearance: DEFAULT_APPEARANCE,
  skills: {
    farming: { level: 1, xp: 0 },
    mining: { level: 1, xp: 0 },
    woodcutting: { level: 1, xp: 0 },
    fishing: { level: 1, xp: 0 },
    combat: { level: 1, xp: 0 },
    crafting: { level: 1, xp: 0 },
  },
  quests: {},
  achievements: {},
  journal: {
    items: [],
    crops: [],
    monsters: [],
    biomes: ['meadow'],
    fishCaught: 0,
    totalHarvested: 0,
    totalCrafted: 0,
    totalSlain: 0,
    nightsSurvived: 0,
    divesCompleted: 0,
    bossesDefeated: 0,
    stalkerSurvived: 0,
    donatedMaterials: 0,
    tradesCompleted: 0,
  },
  markers: [],
  openChestId: null,
  openChestIsVillage: false,
  chestInventory: [],
  npcDialogue: null,
  activeVillager: null,
  activeWorldNpc: null,
  activeCapitalShop: null,
  villageSummary: {
    wood: 18,
    stone: 14,
    planks: 6,
    food: 16,
    iron: 4,
    crystal: 0,
    gold: 120,
    level: 1,
    reputation: 15,
    tradeBanned: false,
    raidActive: false,
    raidWarning: false,
    buildingsTotal: 4,
    buildingsComplete: 3,
    buildingsDamaged: 0,
    activeBuilds: [],
    buildingsList: [],
    villagerCount: 9,
    guardCount: 1,
    guardianCount: 0,
    guardianProject: {
      active: true,
      progress: 0,
      stone: 0,
      iron: 0,
      wood: 0,
      crystal: 0,
      needsStone: 35,
      needsIron: 12,
      needsWood: 20,
      needsCrystal: 6,
    },
  },
  villagersList: [],
  seed: 0,
  muted: false,
  hasSave: false,
  saveStatus: 'idle',
  saveError: null,
  lastSavedAt: null,
  activeSaveSlot: 1,
  saveSlots: [],
  loadError: null,
  loadErrorSlotId: null,
  loadErrorHasBackup: false,
  worldName: 'Elaria',
  playerName: 'Traveler',
  playTimeSeconds: 0,
  pendingTrade: null,
  tradeProcessing: false,
  mana: 100,
  maxMana: 100,
  magic: createInitialMagicState(),
  activeGhosts: [],
  maxActiveGhosts: 2,
  tileX: 72,
  tileY: 72,
  worldWidth: 144,
  worldHeight: 144,
};

function WeatherIcon({ weather }: { weather: HudSnapshot['weather'] }) {
  switch (weather) {
    case 'clear':
      return <Sun className="h-3.5 w-3.5 text-[#ffd95a]" />;
    case 'cloudy':
      return <Cloud className="h-3.5 w-3.5 text-[#d4dce3]" />;
    case 'rain':
      return <CloudRain className="h-3.5 w-3.5 text-[#7cc4ff]" />;
    case 'storm':
      return <CloudLightning className="h-3.5 w-3.5 text-[#ffe16b]" />;
    case 'fog':
      return <CloudFog className="h-3.5 w-3.5 text-[#c7cfcc]" />;
    case 'snow':
      return <Snowflake className="h-3.5 w-3.5 text-[#d6f0ff]" />;
    case 'blizzard':
      return <Snowflake className="h-3.5 w-3.5 text-[#a8e0ff]" />;
  }
}

function PhaseIcon({ phase }: { phase: HudSnapshot['phaseLabel'] }) {
  switch (phase) {
    case 'Dawn':
      return <Sunrise className="h-4 w-4 text-[#ffb86c]" />;
    case 'Morning':
    case 'Afternoon':
      return <Sun className="h-4 w-4 text-[#ffd95a]" />;
    case 'Evening':
      return <Sunset className="h-4 w-4 text-[#ff9352]" />;
    case 'Night':
      return <Moon className="h-4 w-4 text-[#a9d0ff]" />;
  }
}

const SEASON_LABEL_ID: Record<HudSnapshot['season'], string> = {
  Spring: 'Semi',
  Sakura: 'Sakura',
  Summer: 'Panas',
  Autumn: 'Gugur',
  Winter: 'Dingin',
};

const WEATHER_LABEL_ID: Record<HudSnapshot['weather'], string> = {
  clear: 'Cerah',
  cloudy: 'Berawan',
  rain: 'Hujan',
  storm: 'Badai',
  fog: 'Kabut',
  snow: 'Salju',
  blizzard: 'Badai Salju',
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const hotbarScrollRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ElariaEngine | null>(null);
  const lastPointerTypeRef = useRef<string>('mouse');

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [modal, setModal] = useState<ModalTab>('none');
  const [saveModalMode, setSaveModalMode] = useState<'save' | 'load' | null>(null);
  const [showMagicModal, setShowMagicModal] = useState(false);
  const [showTeleportModal, setShowTeleportModal] = useState(false);
  const [showBarnModal, setShowBarnModal] = useState(false);
  const [barnModalTab, setBarnModalTab] = useState<'barn' | 'acquire'>('barn');
  const [barnMinimapExpanded, setBarnMinimapExpanded] = useState(false);
  const [storyOverlay, setStoryOverlay] = useState<
    | { kind: 'ending' }
    | { kind: 'chapter'; chapter: StoryChapter }
    | null
  >(null);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('elaria_bgm_v1');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [showStoryPill, setShowStoryPill] = useState(true);
  const [tpX, setTpX] = useState('72');
  const [tpY, setTpY] = useState('72');
  const [contractSkillCooldown, setContractSkillCooldown] = useState(false);
  const contractSkillLockRef = useRef(false);
  const contractSkillTimerRef = useRef<number | null>(null);
  const hasActiveDemonContract = Boolean(hud.hasDemonGodContract || hud.isContractedWithDemonGod);
  const fireContractSkill = (allowVillager: boolean) => {
    if (contractSkillLockRef.current || !hasActiveDemonContract) return;
    contractSkillLockRef.current = true;
    setContractSkillCooldown(true);
    engineRef.current?.shootMagicBolt(allowVillager);
    if (contractSkillTimerRef.current !== null) window.clearTimeout(contractSkillTimerRef.current);
    contractSkillTimerRef.current = window.setTimeout(() => {
      contractSkillLockRef.current = false;
      setContractSkillCooldown(false);
      contractSkillTimerRef.current = null;
    }, 350);
  };
  useEffect(() => {
    return () => {
      if (contractSkillTimerRef.current !== null) window.clearTimeout(contractSkillTimerRef.current);
    };
  }, []);
  const [showHudSettings, setShowHudSettings] = useState(false);
  const [showCatalog, setShowCatalog] = useState(false);
  const [childNameDraft, setChildNameDraft] = useState('');
  const { settings: hudSettings, updateSettings: updateHudSettings, resetSettings: resetHudSettings } =
    useHudSettings();
  const [showTouch, setShowTouch] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 820;
  });

  const [bootState, setBootState] = useState<{
    visible: boolean;
    progress: number;
    status: string;
  }>({
    visible: true,
    progress: 15,
    status: 'Menyiapkan antarmuka Elaria...',
  });
  const [bootError, setBootError] = useState<string | null>(null);

  const waitFrames = () =>
    new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });

  const runWithLoading = async (
    startStatus: string,
    doneStatus: string,
    task: () => void | Promise<unknown>
  ) => {
    setBootState({ visible: true, progress: 25, status: startStatus });
    await waitFrames();
    try {
      setBootState({ visible: true, progress: 65, status: startStatus });
      await waitFrames();
      await task();
      setBootState({ visible: true, progress: 100, status: doneStatus });
      await waitFrames();
      window.setTimeout(() => {
        setBootState((prev) => ({ ...prev, visible: false }));
      }, 220);
    } catch (err) {
      console.error('World transition failed:', err);
      setBootState((prev) => ({ ...prev, visible: false }));
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let engine: ElariaEngine | null = null;
    let hideTimer: number | null = null;

    const boot = async () => {
      try {
        setBootState({ visible: true, progress: 30, status: 'Menyiapkan aset & sprite...' });
        await waitFrames();
        if (cancelled) return;

        setBootState({ visible: true, progress: 55, status: 'Membangun dunia & peradaban...' });
        await waitFrames();
        if (cancelled) return;

        engine = new ElariaEngine(
          canvas,
          (snapshot) => setHud(snapshot),
          (reqModal) => setModal((prev) => (prev === reqModal ? 'none' : reqModal))
        );
        engineRef.current = engine;

        setBootState({ visible: true, progress: 85, status: 'Menstabilkan dunia & pencahayaan...' });
        engine.setCameraZoom(hudSettings.cameraZoom);
        engine.start();
        await waitFrames();
        if (cancelled) return;

        setBootState({ visible: true, progress: 100, status: 'Siap dimainkan!' });
        hideTimer = window.setTimeout(() => {
          if (!cancelled) {
            setBootState((prev) => ({ ...prev, visible: false }));
          }
        }, 280);
      } catch (err) {
        console.error('Engine boot failed:', err);
        if (!cancelled) {
          setBootError(err instanceof Error ? err.message : 'Gagal memulai mesin permainan.');
          setBootState((prev) => ({ ...prev, visible: false }));
        }
      }
    };

    void boot();

    return () => {
      cancelled = true;
      if (hideTimer !== null) window.clearTimeout(hideTimer);
      engine?.destroy();
      engineRef.current = null;
    };
  }, []);

  const barnModalOpen = Boolean(showBarnModal && hud.activeBarn && hud.mode === 'PLAYING');

  const anyOverlayOpen =
    modal !== 'none' ||
    saveModalMode !== null ||
    showMagicModal ||
    showHudSettings ||
    showCatalog ||
    barnModalOpen ||
    Boolean(hud.spiritRealm && hud.spiritRealm.modalMode !== 'none') ||
    Boolean(hud.activeWorldNpc) ||
    Boolean(hud.activeCapitalShop) ||
    Boolean(hud.activeBlackMarketSiteId) ||
    Boolean(hud.activeRoyalSummitLeaderKey) ||
    Boolean(hud.activeWitchTrade) ||
    Boolean(hud.activeNoticeBoardLandmarkId) ||
    Boolean(hud.pendingTrade) ||
    storyOverlay !== null;

  useEffect(() => {
    engineRef.current?.setModalOpen(anyOverlayOpen);
  }, [anyOverlayOpen]);

  useEffect(() => {
    engineRef.current?.setCameraZoom(hudSettings.cameraZoom);
  }, [hudSettings.cameraZoom]);

  const inBarn = Boolean(hud.activeBarn);
  const showMinimapNow = hudSettings.showMinimap && (!inBarn || barnMinimapExpanded);
  const readyBarnAnimalsCount = hud.activeBarn
    ? hud.activeBarn.animals.filter((a) => a.ready).length
    : 0;

  useEffect(() => {
    setBarnMinimapExpanded(false);
  }, [hud.activeBarn?.interiorId]);

  const lastMinimapDrawRef = useRef<{ time: number; key: string }>({ time: 0, key: '' });

  useEffect(() => {
    if (hud.mode !== 'PLAYING' || anyOverlayOpen || !showMinimapNow) return;
    const mm = minimapRef.current;
    const engine = engineRef.current;
    if (!mm || !engine) return;
    const staticKey = `${hud.mode}|${hud.seed}|${hud.day}|${hudSettings.preset}|${hud.markers.length}|${showMinimapNow}`;
    const now = performance.now();
    const prev = lastMinimapDrawRef.current;
    if (prev.key === staticKey && now - prev.time < 220) return;
    lastMinimapDrawRef.current = { time: now, key: staticKey };
    engine.renderMinimap(mm);
  }, [
    hud.mode,
    anyOverlayOpen,
    hud.tileX,
    hud.tileY,
    hud.seed,
    hud.day,
    hud.markers,
    showMinimapNow,
    hudSettings.preset,
  ]);

  useEffect(() => {
    if (hud.mode !== 'PLAYING' || anyOverlayOpen) return;
    const container = hotbarScrollRef.current;
    if (!container) return;
    const btn = container.querySelector<HTMLButtonElement>(`[data-slot-index="${hud.selectedSlot}"]`);
    if (btn) {
      btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }, [hud.selectedSlot, hud.mode, anyOverlayOpen]);

  const atlas = engineRef.current?.atlas ?? null;
  const hotbarCount = Math.max(HOTBAR_SIZE, hud.inventory.length);
  const hotbarSlots = Array.from({ length: hotbarCount }, (_, i) => hud.inventory[i] ?? null);
  const readyQuests = useMemo(
    () => QUESTS.filter((q) => !hud.quests[q.id]?.claimed && (hud.quests[q.id]?.progress ?? 0) >= q.targetCount).length,
    [hud.quests]
  );
  const activeStoryProgress = useMemo(() => {
    for (const ch of STORY_CHAPTERS) {
      const incompleteId = ch.questIds.find(
        (id) => (hud.quests[id]?.progress ?? 0) < (QUESTS.find((q) => q.id === id)?.targetCount ?? 1)
      );
      if (incompleteId) {
        const q = QUESTS.find((x) => x.id === incompleteId);
        const prog = hud.quests[incompleteId]?.progress ?? 0;
        return { chapter: ch, quest: q, progress: prog, allDone: false };
      }
    }
    return {
      chapter: STORY_CHAPTERS[STORY_CHAPTERS.length - 1],
      quest: null,
      progress: 0,
      allDone: true,
    };
  }, [hud.quests]);

  // Trigger the Immortality Revelation ending once when Bab V (q_boss) is cleared
  useEffect(() => {
    if (hud.mode !== 'PLAYING') return;
    const bossDone =
      (hud.quests.q_boss?.progress ?? 0) >=
      (QUESTS.find((q) => q.id === 'q_boss')?.targetCount ?? 1);
    if (!bossDone || storyOverlay !== null) return;
    try {
      if (window.localStorage.getItem(STORY_ENDING_KEY) === '1') return;
      window.localStorage.setItem(STORY_ENDING_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setStoryOverlay({ kind: 'ending' });
  }, [hud.mode, hud.quests.q_boss, storyOverlay]);

  const hasWorldAlert = Boolean(
    hud.ecosystem?.activeDragonDisasterId ||
      hud.ecosystem?.activeRaidTribeId ||
      hud.ecosystem?.captives.some((c) => !c.rescued) ||
      hud.ecosystem?.elfCiv?.activeRaidSettlementId ||
      hud.ecosystem?.elfCiv?.captives.some((c) => c.status === 'imprisoned' || c.status === 'for_sale') ||
      Boolean(hud.ecosystem?.blackMarket?.bountyGold) ||
      hud.ecosystem?.blackMarket?.witnesses.some((w) => !w.reported && !w.silenced) ||
      Boolean(hud.ecosystem?.empire?.law.wantedLevel) ||
      Boolean(hud.ecosystem?.empire?.law.playerPrison.jailed)
  );
  const minimapSizeCls = inBarn
    ? 'h-15 w-15 sm:h-20 sm:w-20'
    : hudSettings.preset === 'compact'
      ? 'h-19 w-19 sm:h-24 sm:w-24'
      : hudSettings.preset === 'large'
        ? 'h-24 w-24 sm:h-30 sm:w-30'
        : 'h-21 w-21 sm:h-28 sm:w-28';
  const slotSizeCls =
    hudSettings.preset === 'large'
      ? 'h-11.5 w-11.5 sm:h-12 sm:w-12'
      : hudSettings.preset === 'compact'
        ? 'h-9.5 w-9.5 sm:h-10.5 sm:w-10.5'
        : 'h-10.5 w-10.5 sm:h-11.5 sm:w-11.5';
  const topBtnSizeCls = hudSettings.preset === 'large' ? 'h-9.5 w-9.5' : 'h-8.5 w-8.5';

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#1b3120]">
      {/* Live Full-Viewport Pixel Art World Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          lastPointerTypeRef.current = e.pointerType;
        }}
        onClick={(e) => {
          if (e.target !== e.currentTarget) return;
          if (anyOverlayOpen) return;
          if (hud.mode !== 'PLAYING') return;
          const isBuildOrManage = hud.interactionMode !== 'normal' || Boolean(hud.buildModeItem);
          const isInteriorNoTarget = Boolean(hud.activeInterior && !hud.canAttack);
          const clickedBuilding =
            !hud.canAttack && Boolean(engineRef.current?.hasManageableBuildingAtClient(e.clientX, e.clientY));
          if (lastPointerTypeRef.current === 'mouse' && !isBuildOrManage && !isInteriorNoTarget && !clickedBuilding) {
            engineRef.current?.triggerAttack();
            return;
          }
          engineRef.current?.selectTileAtClient(e.clientX, e.clientY);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          if (lastPointerTypeRef.current === 'mouse' && hud.mode === 'PLAYING' && !anyOverlayOpen) {
            engineRef.current?.triggerDodge();
          }
        }}
        className="pixel-canvas block h-full w-full cursor-crosshair"
      />

      {/* Title Screen */}
      {hud.mode === 'TITLE' && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-gradient-to-b from-black/35 via-black/20 to-black/55 p-6 text-center">
          <div className="flex max-w-lg flex-col items-center gap-5">
            <div>
              <h1
                className="font-pixel text-3xl leading-tight tracking-wide text-[#fff4ce] drop-shadow-[0_4px_0_#2b1a0e] sm:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                Elaria
              </h1>
              <p className="font-pixel mt-2 text-[11px] tracking-wider text-[#e8d29c] drop-shadow-[0_2px_0_#26170c] sm:text-xs">
                Kisah Mahasiswa di Dunia Asing · Misteri &amp; Keabadian
              </p>
            </div>

            <div className="flex flex-col items-center gap-2.5 sm:flex-row">
              {hud.hasSave && (
                <button
                  type="button"
                  onClick={() =>
                    void runWithLoading(
                      'Memuat progres tersimpan...',
                      'Dunia siap dilanjutkan!',
                      () => engineRef.current?.continueGame()
                    )
                  }
                  className="leaf-button flex min-w-44 items-center justify-center gap-2 rounded-lg px-6 py-3 font-pixel text-sm whitespace-nowrap"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Lanjutkan
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  void engineRef.current?.refreshSaveSlots();
                  setSaveModalMode('load');
                }}
                className="wood-button flex min-w-40 items-center justify-center gap-2 rounded-lg px-5 py-3 font-pixel text-xs whitespace-nowrap sm:text-sm"
              >
                <Upload className="h-4 w-4" />
                Muat Save
              </button>
              <button
                type="button"
                onClick={() =>
                  void runWithLoading(
                    'Membangun dunia baru Elaria...',
                    'Selamat datang di Elaria!',
                    () => {
                      engineRef.current?.startNewGame();
                      try {
                        window.localStorage.removeItem(STORY_ENDING_KEY);
                      } catch {
                        // ignore
                      }
                    }
                  )
                }
                className={`${
                  hud.hasSave ? 'wood-button' : 'leaf-button'
                } flex min-w-44 items-center justify-center gap-2 rounded-lg px-6 py-3 font-pixel text-sm whitespace-nowrap`}
              >
                <Compass className="h-4 w-4" />
                {hud.hasSave ? 'Mulai Baru' : 'Mulai'}
              </button>
            </div>

            {hud.loadError && (
              <div className="flex max-w-md flex-col items-center gap-2 rounded-lg border-2 border-[#ff5a4f] bg-[#2c0d0c]/92 px-4 py-3 text-xs text-[#ffd7d4] shadow-xl">
                <div className="font-bold">Gagal memuat save: {hud.loadError}</div>
                <div className="flex flex-wrap justify-center gap-2">
                  {hud.loadErrorHasBackup && hud.loadErrorSlotId && (
                    <button
                      type="button"
                      onClick={() => void engineRef.current?.loadFromSlot(hud.loadErrorSlotId!, true)}
                      className="leaf-button rounded px-3 py-1.5 text-[11px] font-bold"
                    >
                      Pulihkan Backup
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSaveModalMode('load')}
                    className="wood-button rounded px-3 py-1.5 text-[11px] font-bold"
                  >
                    Pilih Slot Lain
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.clearLoadError()}
                    className="rounded border border-white/30 px-2.5 py-1 text-[11px]"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setModal('customize')}
              className="wood-button flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap"
            >
              <Shirt className="h-4 w-4" />
              Customize Traveler
            </button>

            <div className="text-xs font-medium text-[#f5ecd6]/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              WASD move · Click/Space attack · E interact · Q dodge · I bag · K craft · J quests · M map
            </div>
          </div>
        </div>
      )}

      {/* Active Gameplay HUD (hidden automatically when a large panel is open) */}
      {hud.mode === 'PLAYING' && !anyOverlayOpen && (
        <>
          {/* TOP-LEFT: Unified Compact Status Bar + Collapsible Vitals */}
          <div
            className="hud-safe-top hud-safe-left pointer-events-none fixed z-20 flex origin-top-left flex-col gap-1.5"
            style={{ transform: `scale(${hudSettings.uiScale})` }}
          >
            {/* Compact Time / Season / Day / Biome / Coins Bar */}
            <div className="wood-panel pointer-events-auto flex items-center gap-2 rounded-lg px-2.5 py-1 text-[#fdf3dc]">
              <PhaseIcon phase={hud.phaseLabel} />
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <span className="font-pixel text-[11px] tabular-nums sm:text-xs">{hud.timeString}</span>
                  <span className="text-[10px] text-[#d9bd8c]/60">·</span>
                  <span className="flex items-center gap-0.5 text-[10px] font-bold text-[#ffd666] tabular-nums sm:text-[11px]">
                    <Coins className="h-3 w-3 shrink-0" />
                    {hud.coins}
                  </span>
                  <span
                    className="flex items-center text-[#d6e8f8]"
                    title={`Cuaca: ${WEATHER_LABEL_ID[hud.weather] ?? hud.weather}`}
                  >
                    <WeatherIcon weather={hud.weather} />
                  </span>
                  {(hud.saveStatus === 'saving' || hud.saveStatus === 'failed') && (
                    <span
                      className={`ml-0.5 text-[10px] font-bold ${
                        hud.saveStatus === 'failed' ? 'text-[#ff8a80]' : 'text-[#ffe07d]'
                      }`}
                      title={hud.saveError || 'Simpan otomatis'}
                    >
                      <Save className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <div className="max-w-44 truncate text-[10px] font-medium capitalize text-[#e0c495] tabular-nums sm:max-w-60">
                  {SEASON_LABEL_ID[hud.season] ?? hud.season} · H{hud.day} · {hud.biome}
                </div>
              </div>
            </div>

            {/* Collapsible Survival Status Panel (HP, ST, MP, Hunger, Thirst) */}
            {hudSettings.showStatusPanel && (
              <div className="wood-panel pointer-events-auto w-34 rounded-lg px-2 py-1.5 sm:w-40">
                {hudSettings.statusExpanded ? (
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[9px] font-semibold text-[#e6d1ab]">
                      <span className="flex items-center gap-1 tabular-nums">
                        <Ghost className="h-2.5 w-2.5 text-[#7de8ff]" />
                        Lv.{hud.magic.level} · {hud.activeGhosts.length}/{hud.maxActiveGhosts}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateHudSettings({ statusExpanded: false })}
                        className="flex h-4 w-5 items-center justify-center rounded hover:bg-white/10"
                        aria-label="Collapse status panel"
                      >
                        <ChevronUp className="h-3 w-3 text-[#f4d3a1]" />
                      </button>
                    </div>
                    <HudBar
                      icon={<Heart className="h-2.5 w-2.5 shrink-0 fill-[#e04646] text-[#ff9494]" />}
                      val={hud.hp}
                      max={hud.maxHp}
                      gradient="from-[#ef5c5c] to-[#b82d2d]"
                    />
                    <HudBar
                      icon={<Zap className="h-2.5 w-2.5 shrink-0 fill-[#f4c644] text-[#ffe99a]" />}
                      val={hud.stamina}
                      max={hud.maxStamina}
                      gradient="from-[#6fd15e] to-[#3c8f36]"
                    />
                    <HudBar
                      icon={<Sparkles className="h-2.5 w-2.5 shrink-0 text-[#91d8ff]" />}
                      val={hud.mana}
                      max={hud.maxMana}
                      gradient="from-[#4fc3ff] to-[#6866e8]"
                    />
                    <HudBar
                      icon={<Utensils className="h-2.5 w-2.5 shrink-0 text-[#f5b056]" />}
                      val={hud.hunger}
                      max={hud.maxHunger}
                      gradient="from-[#f0a448] to-[#b86723]"
                    />
                    <HudBar
                      icon={<Droplets className="h-2.5 w-2.5 shrink-0 text-[#72ccff]" />}
                      val={hud.thirst}
                      max={hud.maxThirst}
                      gradient="from-[#5ab8f2] to-[#2871a8]"
                    />
                    {(hud.isDiving || hud.oxygen < hud.maxOxygen) && (
                      <HudBar
                        icon={<Waves className="h-2.5 w-2.5 shrink-0 text-[#8fe8ff]" />}
                        val={hud.oxygen}
                        max={hud.maxOxygen}
                        gradient="from-[#7be6ff] to-[#1e88c7]"
                      />
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => updateHudSettings({ statusExpanded: true })}
                    className="flex w-full items-center gap-1.5"
                    aria-label="Expand status panel"
                  >
                    <div className="flex flex-1 flex-col gap-1">
                      <MiniBar val={hud.hp} max={hud.maxHp} color="#e04f4f" />
                      <MiniBar val={hud.stamina} max={hud.maxStamina} color="#58b94c" />
                      <MiniBar val={hud.mana} max={hud.maxMana} color="#58a6ff" />
                    </div>
                    <span className="font-pixel text-[9px] text-[#fdf3dc] tabular-nums">{hud.hp}</span>
                    <ChevronDown className="h-3 w-3 shrink-0 text-[#f4d3a1]" />
                  </button>
                )}
              </div>
            )}

            {/* Compact 1-line Indoor / Kandang Header directly below HP/MP/Stamina */}
            {hud.activeInterior && (
              <div
                className="wood-panel pointer-events-auto flex max-w-[calc((100vw-118px)/var(--hud-scale))] flex-nowrap items-center gap-1 overflow-hidden rounded-lg px-2 py-1 text-[10px] font-bold text-[#f7e7c4] whitespace-nowrap sm:max-w-sm sm:gap-1.5 sm:text-[11px]"
                style={{ '--hud-scale': hudSettings.uiScale } as React.CSSProperties}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
              >
                <Home className="h-3 w-3 shrink-0 text-[#ffd97d]" />
                <span className="min-w-0 truncate">{hud.activeInterior.name}</span>
                {hud.activeInterior.ownerType === 'player' && hud.activeInterior.level < 3 && (
                  <>
                    <span className="shrink-0 text-[#d9bd8c]/45">|</span>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.expandActivePlayerHouse()}
                      className="shrink-0 rounded border border-[#d9a441]/85 bg-[#5c3e18] px-1.5 py-0.5 text-[9px] leading-none text-[#ffe899] active:scale-95"
                    >
                      Expand ({hud.activeInterior.level * 120}g)
                    </button>
                  </>
                )}
                <span className="shrink-0 text-[#d9bd8c]/45">|</span>
                <button
                  type="button"
                  onClick={() => engineRef.current?.exitInterior()}
                  className="shrink-0 rounded border border-[#e0d3bd]/45 bg-[#6e3b2e] px-1.5 py-0.5 text-[9px] leading-none text-white active:scale-95"
                >
                  Exit
                </button>
              </div>
            )}

            {/* Contextual Status Flags (shown strictly when active) */}
            {(hud.inSafeZone ||
              hud.invisibleShield?.active ||
              (hud.invisibleShield?.cooldown ?? 0) > 0 ||
              (!hud.activeInterior && (hud.inBoat || hud.isSwimming)) ||
              hud.villageSummary.raidActive ||
              hud.sitting ||
              hud.lookoutActive) && (
              <div className="flex flex-wrap items-center gap-1 text-[9px] font-bold">
                {hud.invisibleShield?.active && (
                  <span className="wood-panel flex items-center gap-0.5 rounded border border-[#7df9ff]/60 bg-[#0d3340]/85 px-1.5 py-0.5 text-[#a8f8ff]">
                    <Shield className="h-2.5 w-2.5 text-[#7df9ff]" />
                    Perisai {hud.invisibleShield.remaining}d · {hud.invisibleShield.hitsRemaining}/{hud.invisibleShield.maxHits}
                  </span>
                )}
                {!hud.invisibleShield?.active && (hud.invisibleShield?.cooldown ?? 0) > 0 && (
                  <span className="wood-panel flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[#b8dce8]">
                    <Sparkles className="h-2.5 w-2.5 text-[#7df9ff]/80" />
                    Relik {hud.invisibleShield!.cooldown}d
                  </span>
                )}
                {hud.villageSummary.raidActive && !hud.spiritRealm?.active && (!hud.spiritRealm || hud.spiritRealm.modalMode === 'none') && (
                  <span className="animate-pulse rounded border border-[#ff4a6b]/80 bg-[#4a1019]/90 px-1.5 py-0.5 text-[#ffb8c5]">
                    Raid!
                  </span>
                )}
                {hud.inSafeZone && (
                  <span className="wood-panel flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[#ffd68a]">
                    <Shield className="h-2.5 w-2.5 text-[#ff9f43]" />
                    Safe
                  </span>
                )}
                {!hud.activeInterior && hud.inBoat && (
                  <span className="wood-panel flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[#ffe2b3]">
                    <Anchor className="h-2.5 w-2.5" />
                    Boat
                  </span>
                )}
                {!hud.activeInterior && hud.isSwimming && (
                  <span className="wood-panel flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[#a6e3ff]">
                    <Waves className="h-2.5 w-2.5" />
                    {hud.isDiving ? 'Dive' : 'Swim'}
                  </span>
                )}
                {hud.sitting && (
                  <span className="wood-panel rounded px-1.5 py-0.5 text-[#c7f5a6]">Rest</span>
                )}
                {hud.lookoutActive && (
                  <span className="wood-panel rounded px-1.5 py-0.5 text-[#a6e3ff]">Lookout</span>
                )}
              </div>
            )}
          </div>

          {/* TOP-RIGHT: Minimal Action Strip + Proportional Minimap */}
          <div
            className="hud-safe-top hud-safe-right pointer-events-none fixed z-20 flex origin-top-right flex-col items-end gap-1.5"
            style={{ transform: `scale(${hudSettings.uiScale})` }}
          >
            <div className="pointer-events-auto flex items-center gap-1">
              {!showMinimapNow && (
                <button
                  type="button"
                  onClick={() => {
                    if (inBarn && hudSettings.showMinimap) setBarnMinimapExpanded(true);
                    else updateHudSettings({ showMinimap: true });
                  }}
                  className={`wood-button flex items-center justify-center rounded-lg ${topBtnSizeCls}`}
                  title={inBarn ? 'Tampilkan Minimap Kandang' : 'Show Minimap'}
                  aria-label={inBarn ? 'Tampilkan minimap kandang' : 'Show minimap'}
                >
                  <MapIcon className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                className={`wood-button flex items-center justify-center rounded-lg ${topBtnSizeCls}`}
                title="Sound"
                aria-label="Toggle sound"
              >
                {hud.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setShowHudSettings(true)}
                className={`wood-button relative flex items-center justify-center rounded-lg ${topBtnSizeCls}`}
                title="Menu & HUD Settings"
                aria-label="Open menu and HUD settings"
              >
                <Menu className="h-4 w-4" />
                {(readyQuests > 0 || hasWorldAlert) && (
                  <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border border-[#24160d] bg-[#ff4a6b]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.setMode('PAUSED')}
                className={`wood-button flex items-center justify-center rounded-lg ${topBtnSizeCls}`}
                title="Pause (Esc)"
                aria-label="Pause"
              >
                <Pause className="h-3.5 w-3.5" />
              </button>
            </div>

            {showMinimapNow && (
              <div className="wood-panel pointer-events-auto relative overflow-hidden rounded-lg p-1">
                <canvas
                  ref={minimapRef}
                  width={144}
                  height={144}
                  onClick={() => setModal('map')}
                  className={`pixel-canvas block cursor-pointer rounded-sm ${minimapSizeCls}`}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (inBarn) setBarnMinimapExpanded(false);
                    else updateHudSettings({ showMinimap: false });
                  }}
                  className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded bg-black/60 text-[#fdf3dc] hover:bg-black/80"
                  title={inBarn ? 'Lipat Minimap' : 'Sembunyikan Minimap'}
                  aria-label={inBarn ? 'Lipat minimap' : 'Sembunyikan minimap'}
                >
                  <EyeOff className="h-2.5 w-2.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setModal('map')}
                  className="absolute right-1.5 bottom-1.5 flex h-5 w-5 items-center justify-center rounded bg-black/60 text-[#ffe899] hover:bg-black/80"
                  title="Buka Peta Dunia (M)"
                  aria-label="Buka peta lengkap"
                >
                  <Maximize2 className="h-2.5 w-2.5" />
                </button>
              </div>
            )}
            {/* Compact quick Camera Zoom -/+ controls */}
            <div
              className="wood-panel pointer-events-auto flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[10px] font-bold text-[#fdf3dc]"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => updateHudSettings({ cameraZoom: Math.max(0.65, hudSettings.cameraZoom - 0.1) })}
                className="flex h-5 w-5 items-center justify-center rounded hover:bg-white/15 active:scale-90"
                title="Zoom Out"
                aria-label="Zoom out camera"
              >
                −
              </button>
              <span className="font-pixel text-[8px] text-[#e6d1ab] tabular-nums">
                {Math.round(hudSettings.cameraZoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => updateHudSettings({ cameraZoom: Math.min(1.5, hudSettings.cameraZoom + 0.1) })}
                className="flex h-5 w-5 items-center justify-center rounded hover:bg-white/15 active:scale-90"
                title="Zoom In"
                aria-label="Zoom in camera"
              >
                +
              </button>
            </div>
          </div>

          {/* Stalker Proximity Vignette & Alert (suppressed inside Spirit Realm / open Spirit modal) */}
          {!hud.spiritRealm?.active && (!hud.spiritRealm || hud.spiritRealm.modalMode === 'none') && hud.stalkerDistance !== null && hud.stalkerDistance < 320 && (
            <>
              <div
                className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-300"
                style={{
                  boxShadow:
                    hud.stalkerBehavior === 'telegraph'
                      ? 'inset 0 0 140px rgba(200, 28, 56, 0.72)'
                      : `inset 0 0 120px rgba(10, 6, 22, ${Math.min(0.75, Math.max(0.2, 1 - hud.stalkerDistance / 340))})`,
                }}
              />
              {hud.stalkerDistance < 210 && (
                <div className="hud-safe-top pointer-events-none fixed left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-md border border-[#ff4a6b]/70 bg-[#1c0814]/88 px-2.5 py-1 text-[10px] font-bold text-[#ffb8c5] animate-pulse">
                  <Eye className="h-3 w-3 text-[#ff4a6b]" />
                  {hud.stalkerBehavior === 'telegraph' ? 'DODGE NOW!' : 'Threat nearby'}
                </div>
              )}
            </>
          )}

          {/* Mythic / Village Panic Mode & Recovery Alert Banner (suppressed inside Spirit Realm / open Spirit modal) */}
          {!hud.spiritRealm?.active && (!hud.spiritRealm || hud.spiritRealm.modalMode === 'none') && hud.activePanicAlert && (hud.activePanicAlert.phase === 'alert' || hud.activePanicAlert.phase === 'recovering') && (
            <div
              className={`hud-safe-top pointer-events-none fixed left-1/2 z-30 flex w-72 max-w-[68vw] -translate-x-1/2 flex-col gap-0.5 rounded-lg border px-2.5 py-1.5 shadow-xl sm:w-88 ${
                hud.activePanicAlert.phase === 'alert'
                  ? 'border-[#ff4a5c] bg-[#2a0710]/92 text-[#ffe2e5]'
                  : 'border-[#e8b44c] bg-[#28200d]/90 text-[#fff0c8]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-pixel text-[9px] sm:text-[10px]">
                <span className="flex min-w-0 items-center gap-1 truncate">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#ff5c6c]" />
                  {hud.activePanicAlert.phase === 'alert' ? 'PANIC' : 'RECOVERY'}
                </span>
                <span className="shrink-0 text-[9px] tabular-nums opacity-90">
                  {hud.activePanicAlert.phase === 'alert'
                    ? `${hud.activePanicAlert.threatCount} · Def ${hud.activePanicAlert.defenseScore}`
                    : `${hud.activePanicAlert.recoveryRemaining}d`}
                </span>
              </div>
              <div className="truncate text-[9px] font-medium opacity-90">
                {hud.activePanicAlert.reason}
              </div>
            </div>
          )}

          {/* Dragon Boss / World Disaster Alert Bar (suppressed inside Spirit Realm / open Spirit modal) */}
          {!hud.spiritRealm?.active && (!hud.spiritRealm || hud.spiritRealm.modalMode === 'none') && hud.activeDragonAlert && !hud.activePanicAlert && (
            <div
              className={`hud-safe-top pointer-events-none fixed left-1/2 z-20 flex w-56 max-w-[60vw] -translate-x-1/2 flex-col gap-0.5 rounded-lg border px-2.5 py-1.5 shadow-lg sm:w-72 ${
                hud.activeDragonAlert.attackActive
                  ? 'border-[#ff574a] bg-[#2a0c0a]/90 text-[#ffd8d4]'
                  : 'border-[#f0b848] bg-[#24190d]/88 text-[#fff1c9]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-pixel text-[9px]">
                <span className="flex min-w-0 items-center gap-1 truncate">
                  <Flame className="h-3 w-3 shrink-0 text-[#ffd06b]" />
                  {hud.activeDragonAlert.name}
                </span>
                <span className="shrink-0 tabular-nums opacity-85">
                  {hud.activeDragonAlert.hp}/{hud.activeDragonAlert.maxHp}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/55">
                <div
                  className="h-full transition-[width] duration-150"
                  style={{
                    width: `${Math.max(0, Math.min(100, Math.round((hud.activeDragonAlert.hp / Math.max(1, hud.activeDragonAlert.maxHp)) * 100)))}%`,
                    backgroundColor: hud.activeDragonAlert.attackActive ? '#e84838' : '#e0a938',
                  }}
                />
              </div>
            </div>
          )}

          {/* Reward / Level-Up / Achievement Banner (compact & non-blocking; hide raid/stalker in Spirit Realm modal) */}
          {hud.banner &&
            !(
              (hud.spiritRealm?.active || (hud.spiritRealm && hud.spiritRealm.modalMode !== 'none')) &&
              (hud.banner.kind === 'raid' || hud.banner.kind === 'stalker')
            ) && (
            <div
              key={hud.banner.id}
              className={`pointer-events-none fixed top-16 left-1/2 z-[65] flex max-w-[78vw] -translate-x-1/2 flex-col items-center rounded-lg border px-4 py-1.5 text-center shadow-xl ${
                hud.banner.kind === 'stalker' || hud.banner.kind === 'raid'
                  ? 'border-[#ff4a6b] bg-[#210b15]/92 text-[#ffd8df]'
                  : hud.banner.kind === 'boss'
                    ? 'border-[#5ce1e6] bg-[#0e262b]/92 text-[#d6fbff]'
                    : 'border-[#f5c65b] bg-[#2e1e11]/92 text-[#fff4d1]'
              }`}
            >
              <div className="flex items-center gap-1 font-pixel text-[10px] sm:text-xs">
                <Sparkles className="h-3.5 w-3.5 text-[#ffe07d]" />
                <span>{hud.banner.title}</span>
              </div>
              <div className="text-[10px] opacity-90">{hud.banner.subtitle}</div>
            </div>
          )}

          {/* Slim Auto-Hiding Toast Notification */}
          {hud.toast && !hud.banner && (
            <div
              key={hud.toast.id}
              className="wood-panel pointer-events-none fixed top-16 left-1/2 z-[70] max-w-[78vw] -translate-x-1/2 truncate rounded-md px-3 py-1 text-center text-[11px] font-medium text-[#fff4d6]"
            >
              {hud.toast.text}
            </div>
          )}

          {/* Lightweight Wedding Cutscene Skip Button */}
          {hud.weddingCutscene?.active && (
            <button
              type="button"
              onClick={() => engineRef.current?.skipWeddingCutscene()}
              className="fixed bottom-20 left-1/2 z-[60] -translate-x-1/2 rounded-full border border-[#fde68a]/80 bg-[#3a1622]/90 px-4 py-1.5 text-[11px] font-bold text-[#fff4d6] shadow-lg active:scale-95"
            >
              Skip Cutscene
            </button>
          )}

          {/* Activity Progress Bar (Diving / Fishing) */}
          {hud.activity && (
            <div className="wood-panel pointer-events-none fixed bottom-18 left-1/2 z-20 flex w-44 -translate-x-1/2 flex-col gap-1 rounded-lg px-2.5 py-1.5 sm:bottom-20">
              <div className="flex justify-between font-pixel text-[9px] text-[#fff4d6]">
                <span>{hud.activity.label}</span>
                <span className="tabular-nums">{Math.round(hud.activity.progress * 100)}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1a0f08]">
                <div
                  className="h-full transition-[width] duration-75"
                  style={{ width: `${Math.round(hud.activity.progress * 100)}%`, backgroundColor: hud.activity.color }}
                />
              </div>
            </div>
          )}

          {/* Indoor header moved inside top-left column under HP/MP/Stamina to prevent portrait overlap */}

          {/* Sky Realm Escape Objective Banner */}
          {hud.skyRealmHud?.active && (
            <div className="fixed top-16 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-[#ffe899]/70 bg-[#1a3357]/92 px-3 py-1.5 text-[11px] font-bold text-[#fff8dc] shadow-lg">
              <span>Alam Dewa: Hindari Penjaga Dewa → Gerbang Pulang</span>
              <span className="rounded bg-[#2b588c] px-1.5 py-0.5 text-[10px] tabular-nums text-[#bdf8ff]">
                {hud.skyRealmHud.portalDist} px
              </span>
            </div>
          )}

          {/* 5-God Condemnation 100-Day Batch Skip Progress / Summary Overlay */}
          {hud.centurySkipHud && (hud.centurySkipHud.active || hud.centurySkipHud.summary) && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
              <div className="parchment-panel w-full max-w-md rounded-xl border-2 border-[#4a311f]/60 p-4 text-[#2e1c10] shadow-2xl">
                {hud.centurySkipHud.active ? (
                  <div className="space-y-3 text-center">
                    <h2 className="font-pixel text-sm text-[#4a1c1c]">Murka Lima Dewa...</h2>
                    <p className="text-xs text-[#5c3d24]">
                      Waktu melompat melewati 100 hari di Elaria ({hud.centurySkipHud.dayProgress}/{hud.centurySkipHud.targetDays} hari)
                    </p>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#4a311f]/20">
                      <div
                        className="h-full bg-[#8a5d10] transition-[width] duration-75"
                        style={{
                          width: `${Math.min(100, Math.round((hud.centurySkipHud.dayProgress / Math.max(1, hud.centurySkipHud.targetDays)) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                ) : hud.centurySkipHud.summary ? (
                  <div className="space-y-2.5">
                    <h2 className="font-pixel text-sm text-[#2e1c10]">{hud.centurySkipHud.summary.title}</h2>
                    <div className="text-[11px] font-bold text-[#6e4c30]">
                      Hari {hud.centurySkipHud.summary.startDay} → Hari {hud.centurySkipHud.summary.endDay}
                    </div>
                    <div className="space-y-1.5 rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-3 text-xs leading-relaxed text-[#3a2415]">
                      {hud.centurySkipHud.summary.narrativeLines.map((line, idx) => (
                        <p key={idx}>{line}</p>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold text-[#5c3d24]">
                      <div className="rounded bg-[#f3e5c3] px-2 py-1">
                        Keturunan Aktif: {hud.centurySkipHud.summary.livingDescendants}
                      </div>
                      <div className="rounded bg-[#f3e5c3] px-2 py-1">
                        Pergantian Warga: {hud.centurySkipHud.summary.villagersReplaced}
                      </div>
                      <div className="rounded bg-[#f3e5c3] px-2 py-1">
                        Makam Baru: {hud.centurySkipHud.summary.gravesAdded}
                      </div>
                      <div className="rounded bg-[#f3e5c3] px-2 py-1">
                        Patung: Mini (Tanpa Nama)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.dismissCenturySummary()}
                      className="wood-button mt-1 w-full rounded-lg py-2 text-xs font-bold"
                    >
                      Bangun di Desa
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          )}

          {/* Quick Guard Surrender Prompt when Wanted / Bounty Active */}
          {hud.surrenderGuardPrompt && (
            <button
              type="button"
              onClick={() => engineRef.current?.surrenderToGuard(hud.surrenderGuardPrompt?.guardId)}
              className="fixed bottom-32 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-lg border border-[#fcd34d]/80 bg-[#78350f]/95 px-3 py-1.5 text-[11px] font-bold text-[#fef3c7] shadow-lg active:scale-95"
            >
              <span>Menyerah ke Guard {hud.surrenderGuardPrompt.guardName}</span>
              <span className="rounded bg-[#451a03] px-1.5 py-0.5 text-[9px] text-[#fde68a]">
                Lv.{hud.surrenderGuardPrompt.wantedLevel}
              </span>
            </button>
          )}

          {/* Compact Story Objective Tracker (hidden when overlays/banners occupy top or dismissed) */}
          {hud.mode === 'PLAYING' &&
            showStoryPill &&
            !anyOverlayOpen &&
            hud.interactionMode === 'normal' &&
            !hud.selectedTile &&
            !hud.activeInterior && (
              <div className="fixed top-20 left-2 z-10 flex max-w-[66vw] items-center gap-1 rounded-lg border border-[#e8c67c]/35 bg-[#231710]/78 px-2 py-1 text-[10px] text-[#fff4d6] shadow-md backdrop-blur-xs sm:top-24 sm:left-3 sm:max-w-xs">
                <button
                  type="button"
                  onClick={() => setStoryOverlay({ kind: 'chapter', chapter: activeStoryProgress.chapter })}
                  className="flex min-w-0 flex-1 items-center gap-1.5 text-left hover:text-[#ffe39b]"
                  title="Buka bab cerita saat ini"
                >
                  <BookOpen className="h-3 w-3 shrink-0 text-[#f4c66a]" />
                  <span className="truncate font-semibold">
                    {activeStoryProgress.allDone
                      ? 'Segel Keabadian Utuh'
                      : `Bab ${activeStoryProgress.chapter.roman}: ${
                          activeStoryProgress.quest?.title.replace(/^Bab [IVX]+ · /, '') ?? activeStoryProgress.chapter.title
                        } (${activeStoryProgress.progress}/${activeStoryProgress.quest?.targetCount ?? 1})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowStoryPill(false)}
                  className="ml-0.5 rounded px-1 text-[#d9c398] hover:text-white"
                  aria-label="Sembunyikan tujuan cerita"
                >
                  ×
                </button>
              </div>
            )}

          {/* Active Move/Demolish Mode Banner */}
          {hud.interactionMode !== 'normal' && (
            <div
              className={`fixed top-26 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-lg border px-2.5 py-1 text-[10px] font-bold text-white shadow-lg ${
                hud.interactionMode === 'demolish'
                  ? 'border-[#ff8e8e] bg-[#7a201c]/90'
                  : 'border-[#7be6ff] bg-[#1c4b66]/90'
              }`}
            >
              <span>
                {hud.interactionMode === 'demolish'
                  ? 'Hapus · Ketuk bangunan'
                  : hud.movingBuilding
                    ? `Pindah ${hud.movingBuilding.label}`
                    : 'Pindah · Ketuk bangunan'}
              </span>
              <button
                type="button"
                onClick={() => engineRef.current?.setInteractionMode('normal')}
                className="rounded bg-black/35 px-1.5 py-0.5 text-[9px] hover:bg-black/55"
              >
                Selesai
              </button>
            </div>
          )}

          {/* Selected Tile Action & Build Preview Bar (isolated from canvas clicks, roomy X cancel hit-box) */}
          {hud.selectedTile && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className={`wood-panel fixed top-24 left-1/2 z-30 flex max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] text-[#fff4d6] sm:top-auto sm:bottom-20 ${
                hud.selectedTile.isBuildPreview
                  ? hud.selectedTile.valid
                    ? 'border-[#5bd464]'
                    : 'border-[#e05252]'
                  : 'border-[#f4d3a1]/45'
              }`}
            >
              <span className="max-w-36 truncate font-semibold sm:max-w-52">
                {hud.selectedTile.label ?? `Tile (${hud.selectedTile.tx},${hud.selectedTile.ty})`}
              </span>
              <button
                type="button"
                disabled={!hud.selectedTile.valid}
                onClick={(e) => {
                  e.stopPropagation();
                  engineRef.current?.confirmSelectedTile();
                }}
                className={`flex shrink-0 items-center gap-1 rounded px-2.5 py-1.5 font-pixel text-[9px] whitespace-nowrap ${
                  !hud.selectedTile.valid
                    ? 'cursor-not-allowed bg-[#5a4236] text-[#bda89c]'
                    : hud.selectedTile.isDemolishTarget
                      ? 'border border-[#ff9d9d] bg-[#a8322c] text-white'
                      : 'leaf-button'
                }`}
              >
                <Check className="h-3 w-3" />
                {hud.selectedTile.isDemolishTarget
                  ? 'HAPUS'
                  : hud.selectedTile.isMovePreview
                    ? 'PINDAH'
                    : hud.selectedTile.isBuildPreview
                      ? 'TARUH'
                      : hud.targetShortLabel ?? 'PAKAI'}
              </button>
              {(hud.selectedTile.canMoveBuilding || hud.selectedTile.canManageBuilding) && hud.interactionMode === 'normal' && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      engineRef.current?.startMoveSelected();
                    }}
                    className="flex h-7 shrink-0 items-center gap-1 rounded bg-[#2f6f99] px-2 text-[10px] font-bold whitespace-nowrap text-white hover:bg-[#3a81b0] active:scale-95"
                    title="Pindah bangunan"
                    aria-label="Pindah bangunan"
                  >
                    <Move className="h-3.5 w-3.5" />
                    <span>Pindah</span>
                  </button>
                  {hud.selectedTile.canManageBuilding && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        engineRef.current?.requestDemolishSelected();
                      }}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[#8f2e28] text-white hover:bg-[#aa3a33] active:scale-95"
                      title="Hapus bangunan"
                      aria-label="Hapus bangunan"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </>
              )}
              <span className="h-5 w-px bg-[#f4d3a1]/25" aria-hidden="true" />
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  engineRef.current?.clearSelectedTile();
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onTouchStart={(e) => e.stopPropagation()}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onMouseDown={(e) => e.stopPropagation()}
                className="ml-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#ff9d9d]/60 bg-[#7a201c]/95 text-white shadow active:scale-95"
                aria-label="Batal pilihan"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Desktop Keyboard Context Prompts (only shown when touch controls are off) */}
          {!showTouch && (hud.canAttack || (!hud.selectedTile && hud.targetLabel)) && (
            <div className="fixed bottom-19 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
              {hud.canAttack && hud.attackTargetLabel && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.triggerAttack()}
                  className="flex items-center gap-1.5 rounded-lg border border-[#ff8e80]/70 bg-[#5e1812]/90 px-2.5 py-1 text-[11px] font-semibold text-[#ffe0d9] shadow-lg transition-transform hover:scale-105 active:scale-95"
                >
                  <span className="font-pixel rounded bg-[#9e271b] px-1.5 py-0.5 text-[9px] text-[#fff0c4]">
                    Space
                  </span>
                  <span className="whitespace-nowrap">Serang {hud.attackTargetLabel}</span>
                </button>
              )}
              {!hud.selectedTile && hud.targetLabel && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.triggerInteract()}
                  className="wood-panel flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-[#fff2c2] transition-transform hover:scale-105 active:scale-95"
                >
                  <span className="font-pixel rounded bg-[#6b4829] px-1.5 py-0.5 text-[9px] text-[#ffe899]">
                    E
                  </span>
                  <span className="whitespace-nowrap">{hud.targetLabel}</span>
                </button>
              )}
            </div>
          )}

          {/* Mobile Touch Controls (joystick left, arc skills + USE + ATK right) */}
          {showTouch && (
            <TouchControls
              onVectorChange={(x, y) => engineRef.current?.setTouchVector(x, y)}
              onInteract={() => {
                if (hud.selectedTile) engineRef.current?.confirmSelectedTile();
                else engineRef.current?.triggerInteract();
              }}
              onAttack={() => engineRef.current?.triggerAttack()}
              onCancel={() => engineRef.current?.clearSelectedTile()}
              onDodge={() => engineRef.current?.triggerDodge()}
              onSprintChange={(active) => engineRef.current?.setTouchSprint(active)}
              onOpenInventory={() => setModal('inventory')}
              onOpenMagic={() => setShowMagicModal(true)}
              ghostCount={hud.activeGhosts.length}
              maxGhosts={hud.maxActiveGhosts}
              onDive={() => engineRef.current?.triggerDive()}
              onToggleBoat={() => engineRef.current?.toggleBoat()}
              inWater={!hud.activeInterior && (hud.inShallowWater || hud.isSwimming || hud.inBoat)}
              inDeepWater={!hud.activeInterior && (hud.isSwimming || hud.inBoat)}
              isDiving={!hud.activeInterior && hud.isDiving}
              hasBoat={hud.hasBoat}
              inBoat={!hud.activeInterior && hud.inBoat}
              actionLabel={hud.selectedTile?.label ?? hud.targetLabel}
              shortActionLabel={hud.selectedTile?.isBuildPreview ? 'Build' : hud.targetShortLabel}
              attackTargetLabel={hud.attackTargetLabel}
              canAttack={hud.canAttack}
              attackReady={hud.attackReady}
              canInteract={hud.selectedTile ? hud.selectedTile.valid : hud.canInteract}
              hasSelection={Boolean(hud.selectedTile)}
              isBuildPreview={Boolean(hud.selectedTile?.isBuildPreview)}
              selectionValid={hud.selectedTile ? hud.selectedTile.valid : true}
              dodgeReady={hud.dodgeReady}
              preset={hudSettings.preset}
              uiScale={hudSettings.uiScale}
              hasDemonGodContract={
                hasActiveDemonContract &&
                hud.mode === 'PLAYING' &&
                !hud.demonEndingState?.endingActive &&
                !['summoning', 'abducting', 'arena_arrival'].includes(hud.demonAbductionState ?? 'idle')
              }
              onCastMagicBolt={() => fireContractSkill(false)}
              onShootVillager={() => fireContractSkill(true)}
              contractSkillCooldown={contractSkillCooldown}
              inBarn={inBarn}
            />
          )}

          {/* Desktop Dynamic Demon God Contract Quick Skills (hidden completely when hasDemonGodContract is false) */}
          {!showTouch &&
            hasActiveDemonContract &&
            hud.mode === 'PLAYING' &&
            !hud.demonEndingState?.endingActive &&
            !['summoning', 'abducting', 'arena_arrival'].includes(hud.demonAbductionState ?? 'idle') && (
              <div
                className="hud-safe-right fixed bottom-20 z-20 flex flex-wrap items-center justify-end gap-1.5"
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  disabled={contractSkillCooldown}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    fireContractSkill(false);
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  className={`flex cursor-pointer items-center gap-1 rounded-lg border border-[#93c5fd]/80 bg-[#1e3a8a]/92 px-2.5 py-1.5 text-[10px] font-bold text-[#eff6ff] shadow-lg transition active:scale-95 ${
                    contractSkillCooldown ? 'opacity-60' : 'hover:bg-[#1d4ed8]'
                  }`}
                >
                  <span>✨</span>
                  <span className="whitespace-nowrap">Tembak Sihir</span>
                </button>
                <button
                  type="button"
                  disabled={contractSkillCooldown}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    fireContractSkill(true);
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  className={`flex cursor-pointer items-center gap-1 rounded-lg border border-[#fca5a5]/85 bg-[#7f1d1d]/95 px-2.5 py-1.5 text-[10px] font-bold text-[#fef2f2] shadow-lg transition active:scale-95 ${
                    contractSkillCooldown ? 'opacity-60' : 'hover:bg-[#b91c1c]'
                  }`}
                >
                  <span>⚡</span>
                  <span className="whitespace-nowrap">Laser Iblis</span>
                </button>
              </div>
            )}

          {/* Bottom Compact Swipeable Hotbar (z-30, safe-area padded, all slots 1..N scrollable & clickable) */}
          <div
            className="hud-safe-bottom pointer-events-auto fixed left-1/2 z-30 flex max-w-[calc((100vw-16px)/var(--hud-scale))] -translate-x-1/2 origin-bottom items-center sm:max-w-[calc(54vw/var(--hud-scale))]"
            style={
              {
                transform: `scale(${hudSettings.uiScale})`,
                '--hud-scale': hudSettings.uiScale,
              } as React.CSSProperties
            }
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="wood-panel flex max-w-full items-center gap-1 rounded-xl p-1">
              <div
                ref={hotbarScrollRef}
                className="no-scrollbar flex snap-x snap-proximity touch-pan-x items-center gap-1 overflow-x-auto overscroll-x-contain scroll-smooth px-0.5"
              >
                {hotbarSlots.map((slot, idx) => {
                  const active = hud.selectedSlot === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      data-slot-index={idx}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (idx < 0 || idx >= hotbarSlots.length) {
                          console.warn(`[Hotbar] Click index out of bounds: ${idx}`);
                          return;
                        }
                        if (active && slot) engineRef.current?.useSlot(idx);
                        else engineRef.current?.setSelectedSlot(idx);
                      }}
                      title={slot ? ITEMS[slot.item].name : `Slot ${idx + 1}`}
                      className={`relative flex shrink-0 snap-start touch-pan-x items-center justify-center rounded-lg transition-transform active:scale-95 ${slotSizeCls} ${
                        active ? 'wood-slot-active' : 'wood-slot'
                      }`}
                      aria-label={slot ? `Slot ${idx + 1}: ${ITEMS[slot.item].name}` : `Slot ${idx + 1}`}
                      aria-pressed={active}
                    >
                      <span className="font-pixel pointer-events-none absolute top-0.5 left-1 text-[7px] text-[#c7ab80]/75">
                        {idx + 1}
                      </span>
                      {slot && (
                        <>
                          <ItemIcon atlas={atlas} item={slot.item} size={hudSettings.preset === 'large' ? 28 : 24} />
                          {slot.count > 1 && (
                            <span className="font-pixel pointer-events-none absolute right-0.5 bottom-0.5 text-[8px] leading-none text-[#fff5d6] drop-shadow-[0_1px_0_#1c1108] tabular-nums">
                              {slot.count}
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Desktop / wide-screen quick panel buttons beside hotbar */}
              <div className="hidden items-center gap-1 border-l border-[#f4d3a1]/20 pl-1 sm:flex">
                <button
                  type="button"
                  onClick={() => setModal('village')}
                  className={`wood-button flex shrink-0 items-center justify-center rounded-lg ${slotSizeCls}`}
                  title="Warga Desa (V)"
                  aria-label="Buka panel desa"
                >
                  <Users className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setModal('inventory')}
                  className={`wood-button flex shrink-0 items-center justify-center rounded-lg ${slotSizeCls}`}
                  title="Tas (I)"
                  aria-label="Buka tas"
                >
                  <Backpack className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Pause Overlay */}
      {hud.mode === 'PAUSED' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="parchment-panel flex w-full max-w-xs flex-col items-center gap-3 rounded-xl p-6 text-center">
            <h2 className="font-pixel text-lg text-[#3a2415]">Dijeda</h2>
            <p className="text-xs font-medium text-[#6e4c30] tabular-nums">
              {SEASON_LABEL_ID[hud.season] ?? hud.season} · Hari {hud.day} · {hud.timeString} · Seed {hud.seed}
            </p>
            <div className="w-full rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2.5 text-left">
              <div className="mb-1.5 text-[11px] font-bold text-[#4a311f]">Kecepatan Waktu</div>
              <div className="grid grid-cols-4 gap-1">
                {[0.5, 1, 1.5, 2].map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => engineRef.current?.setTimeSpeed(sp)}
                    className={`rounded border px-2 py-1 font-pixel text-[10px] ${
                      hud.timeSpeed === sp
                        ? 'border-[#2f1c10] bg-[#4f8c46] text-white'
                        : 'border-[#4a311f]/25 bg-[#efe0bf] text-[#3a2415]'
                    }`}
                  >
                    {sp}×
                  </button>
                ))}
              </div>
              <div className="mt-2.5 flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#4a311f]">Mode Ringan (Low-FX)</span>
                <button
                  type="button"
                  onClick={() => engineRef.current?.setLowFx(!hud.lowFx)}
                  className={`rounded border px-2.5 py-1 font-pixel text-[10px] ${
                    hud.lowFx
                      ? 'border-[#2f1c10] bg-[#4f8c46] text-white'
                      : 'border-[#4a311f]/25 bg-[#efe0bf] text-[#3a2415]'
                  }`}
                >
                  {hud.lowFx ? 'AKTIF' : 'MATI'}
                </button>
              </div>
              <div className="mt-2.5">
                <div className="mb-1 flex justify-between text-[11px] font-bold text-[#4a311f]">
                  <span>Laju Penuaan</span>
                  <span className="tabular-nums">Usia +{Math.floor(hud.civilization.playerAgeDays)}h</span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {[0, 0.15, 0.5, 1].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => engineRef.current?.setPlayerAgingSpeed(sp)}
                      className={`rounded border px-1 py-1 font-pixel text-[10px] ${
                        hud.civilization.playerAgingSpeed === sp
                          ? 'border-[#2f1c10] bg-[#4f8c46] text-white'
                          : 'border-[#4a311f]/25 bg-[#efe0bf] text-[#3a2415]'
                      }`}
                    >
                      {sp}×
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-1 flex w-full flex-col gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.setMode('PLAYING')}
                className="leaf-button flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold"
              >
                <Play className="h-4 w-4 fill-current" />
                Lanjutkan
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void engineRef.current?.refreshSaveSlots();
                    setSaveModalMode('save');
                  }}
                  className="leaf-button flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold"
                >
                  <Save className="h-3.5 w-3.5" />
                  Simpan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void engineRef.current?.refreshSaveSlots();
                    setSaveModalMode('load');
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-lg border-2 border-[#234566] bg-[#3b72a6] py-2 text-xs font-bold text-white"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Muat
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowCatalog(true)}
                className="wood-button flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Katalog (Item &amp; Mob)
              </button>
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.setMode('PLAYING');
                  setShowHudSettings(true);
                }}
                className="wood-button flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Pengaturan HUD &amp; Suara
              </button>
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.setMode('PLAYING');
                  setShowMagicModal(true);
                }}
                className="flex items-center justify-center gap-2 rounded-lg border border-[#a990f0]/50 bg-[#442e7a] py-2 text-xs font-bold text-white"
              >
                <Ghost className="h-4 w-4 text-[#7de8ff]" />
                Sihir: Pasukan Hantu ({hud.activeGhosts.length}/{hud.maxActiveGhosts})
              </button>
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.setMode('PLAYING');
                  setModal('customize');
                }}
                className="wood-button flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold"
              >
                <Shirt className="h-4 w-4" />
                Kostum Pengembara
              </button>
              <button
                type="button"
                onClick={() =>
                  void runWithLoading(
                    'Membangun dunia baru Elaria...',
                    'Dunia baru siap!',
                    () => engineRef.current?.startNewGame()
                  )
                }
                className="wood-button flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold"
              >
                <RotateCcw className="h-4 w-4" />
                Dunia Baru
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compact 1-line Context Bar Inside Bangunan Ternak (above hotbar with safe gap, below touch action buttons) */}
      {hud.mode === 'PLAYING' && !anyOverlayOpen && hud.activeBarn && (
        <div
          className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+70px)] z-25 flex justify-center px-2 sm:bottom-[calc(env(safe-area-inset-bottom,0px)+80px)]"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="wood-panel no-scrollbar pointer-events-auto flex max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto overscroll-x-contain rounded-lg px-1.5 py-1 touch-pan-x whitespace-nowrap">
            <button
              type="button"
              onClick={() => {
                setBarnModalTab('barn');
                setShowBarnModal(true);
              }}
              className="flex shrink-0 cursor-pointer items-center gap-1 rounded border border-[#d9a441] bg-[#f3e2b8] px-2.5 py-1 text-[10.5px] font-bold text-[#3b210e] shadow-sm transition hover:bg-[#faeac4] active:scale-95"
            >
              <span>Kelola Ternak ({hud.activeBarn.animals.length})</span>
            </button>
            <span className="shrink-0 text-[#d9bd8c]/45">|</span>
            <button
              type="button"
              onClick={() => {
                setBarnModalTab('acquire');
                setShowBarnModal(true);
              }}
              className="flex shrink-0 cursor-pointer items-center gap-1 rounded border border-[#7c3aed]/60 bg-[#ede9fe] px-2.5 py-1 text-[10.5px] font-bold text-[#3b1d5e] shadow-sm transition hover:bg-[#ddd6fe] active:scale-95"
            >
              <span>Beli Bibit</span>
            </button>
            <span className="shrink-0 text-[#d9bd8c]/45">|</span>
            <button
              type="button"
              onClick={() => engineRef.current?.buyBarnFeedFromNpc(1)}
              className="flex shrink-0 cursor-pointer items-center gap-1 rounded border border-[#4c7c41] bg-[#e0f0d6] px-2.5 py-1 text-[10.5px] font-bold text-[#1e4618] shadow-sm transition hover:bg-[#d2ebc2] active:scale-95"
            >
              <span>Beli Pakan (10g)</span>
            </button>
            {readyBarnAnimalsCount > 0 && (
              <>
                <span className="shrink-0 text-[#d9bd8c]/45">|</span>
                <button
                  type="button"
                  onClick={() => engineRef.current?.harvestAllReadyBarnAnimals()}
                  className="flex shrink-0 cursor-pointer items-center gap-1 rounded border border-[#e09d38] bg-[#fce39d] px-2.5 py-1 text-[10.5px] font-bold text-[#4a2604] shadow-sm transition hover:bg-[#fad775] active:scale-95"
                >
                  <span>Kumpulkan Hasil ({readyBarnAnimalsCount})</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Sleep Confirmation Modal (Beds Only!) */}
      {hud.sleepPrompt && hud.mode === 'PLAYING' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="parchment-panel flex w-full max-w-xs flex-col items-center gap-3 rounded-xl p-5 text-center">
            <BedDouble className="h-8 w-8 text-[#5c3b24]" />
            <h2 className="font-pixel text-sm text-[#3a2415]">Tidur Sampai Pagi?</h2>
            <div className="text-xs font-semibold text-[#5b3d26]">
              {hud.sleepPrompt.bedLabel} · Pulihkan {hud.sleepPrompt.hpGainPct}% HP &amp; {hud.sleepPrompt.staminaGainPct}% Stamina
            </div>
            {hud.sleepPrompt.blockedReason ? (
              <div className="w-full rounded border border-[#b8423c]/60 bg-[#fde8e6] px-3 py-2 text-xs font-bold text-[#8c231c]">
                {hud.sleepPrompt.blockedReason}
              </div>
            ) : (
              <p className="text-[11px] text-[#6e4c30]">
                Menyimpan progres dan mempercepat waktu dengan aman hingga fajar (06:30).
              </p>
            )}
            <div className="flex w-full gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.cancelSleep()}
                className="wood-button flex-1 rounded-lg py-2 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={Boolean(hud.sleepPrompt.blockedReason)}
                onClick={() => engineRef.current?.confirmSleep()}
                className="leaf-button flex-1 rounded-lg py-2 text-xs font-bold disabled:opacity-50"
              >
                Tidur
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Demolition Confirmation Modal */}
      {hud.demolishPrompt && hud.mode === 'PLAYING' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="parchment-panel flex w-full max-w-xs flex-col items-center gap-3 rounded-xl p-5 text-center">
            <Trash2 className="h-8 w-8 text-[#a8322c]" />
            <h2 className="font-pixel text-sm text-[#3a2415]">Hapus {hud.demolishPrompt.label}?</h2>
            <div className="text-xs font-semibold text-[#5b3d26]">
              Kondisi: {hud.demolishPrompt.hpPct}% HP
            </div>
            {hud.demolishPrompt.refund.length > 0 && (
              <div className="w-full rounded border border-[#4a311f]/20 bg-[#faf0d8] px-3 py-2 text-xs text-[#3a2415]">
                <div className="mb-1 text-[10px] font-bold uppercase text-[#7a5a3c]">Pengembalian Bahan</div>
                <div className="flex flex-wrap justify-center gap-2">
                  {hud.demolishPrompt.refund.map((r) => (
                    <span key={r.item} className="rounded bg-[#e8d7b5] px-2 py-0.5 text-[11px] font-bold">
                      +{r.count} {ITEMS[r.item].name}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {hud.demolishPrompt.warningText && (
              <div className="w-full rounded border border-[#c98b2c]/60 bg-[#fff5d8] px-3 py-2 text-[11px] font-bold text-[#7d4c10]">
                {hud.demolishPrompt.warningText}
              </div>
            )}
            {hud.demolishPrompt.blockedReason && (
              <div className="w-full rounded border border-[#b8423c]/60 bg-[#fde8e6] px-3 py-2 text-xs font-bold text-[#8c231c]">
                {hud.demolishPrompt.blockedReason}
              </div>
            )}
            <div className="flex w-full gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.cancelDemolish()}
                className="wood-button flex-1 rounded-lg py-2 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={Boolean(hud.demolishPrompt.blockedReason)}
                onClick={() => engineRef.current?.confirmDemolish()}
                className="flex-1 rounded-lg border-2 border-[#3d120f] bg-[#b53a33] py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Name Your Child Modal */}
      {hud.family.pendingChildName && hud.mode === 'PLAYING' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
          <div className="parchment-panel flex w-full max-w-xs flex-col items-center gap-3 rounded-xl p-5 text-center">
            <Heart className="h-8 w-8 fill-[#d95b7a] text-[#a84a68]" />
            <h2 className="font-pixel text-sm text-[#3a2415]">Welcome Your Child!</h2>
            <p className="text-xs text-[#6e4c30]">Choose a name for your newborn baby.</p>
            <input
              type="text"
              value={childNameDraft}
              onChange={(e) => setChildNameDraft(e.target.value)}
              placeholder="e.g. Luma"
              maxLength={14}
              className="w-full rounded-lg border-2 border-[#5a3b24]/40 bg-[#fff9ea] px-3 py-2 text-center text-sm font-bold text-[#3a2415] outline-none"
            />
            <button
              type="button"
              onClick={() => {
                engineRef.current?.setChildName(childNameDraft);
                setChildNameDraft('');
              }}
              className="leaf-button w-full rounded-lg py-2 text-sm font-bold"
            >
              Confirm Name
            </button>
          </div>
        </div>
      )}

      {/* Character Customization Modal */}
      {modal === 'customize' && (
        <CustomizeModal
          appearance={hud.appearance}
          onChange={(next) => engineRef.current?.setAppearance(next)}
          onClose={() => setModal('none')}
        />
      )}

      {/* Unified RPG Menu Modal */}
      {modal !== 'none' && modal !== 'customize' && hud.mode !== 'TITLE' && (
        <GameMenuModal
          tab={modal}
          onTabChange={(next) => setModal(next)}
          hud={hud}
          engine={engineRef.current}
          onClose={() => {
            if (modal === 'crafting') engineRef.current?.setActiveCraftingStation(null);
            setModal('none');
          }}
          onOpenStorySlides={(kind) => setStoryOverlay({ kind })}
          onOpenChapter={(chapter) => setStoryOverlay({ kind: 'chapter', chapter })}
        />
      )}

      {/* Save / Load 3-Slot Modal (IndexedDB + Backup) */}
      {saveModalMode && (
        <SaveSlotsModal
          hud={hud}
          engine={engineRef.current}
          mode={saveModalMode}
          onClose={() => setSaveModalMode(null)}
        />
      )}

      {/* Magic: Ghost Army Summoning Modal */}
      {showMagicModal && hud.mode !== 'TITLE' && (
        <MagicModal
          hud={hud}
          engine={engineRef.current}
          onClose={() => setShowMagicModal(false)}
        />
      )}

      {/* Alam Arwah (Spirit Realm) Compact Journal Trigger (ONLY visible inside Spirit Realm) */}
      {hud.mode === 'PLAYING' && hud.spiritRealm?.active && hud.spiritRealm.modalMode === 'none' && (
        <button
          type="button"
          onClick={() => engineRef.current?.openSpiritJournal()}
          className="pointer-events-auto fixed left-1/2 top-14 z-[45] -translate-x-1/2 cursor-pointer rounded-full border border-teal-400/70 bg-[#0b1f28]/90 px-3 py-1 font-pixel text-[9px] text-teal-200 shadow-lg hover:bg-teal-900/90"
        >
          JURNAL ARWAH • {hud.spiritRealm.spiritEssence} ESS
        </button>
      )}

      {/* Alam Arwah (Spirit Realm) Modal */}
      {hud.spiritRealm && hud.spiritRealm.modalMode !== 'none' && hud.mode !== 'TITLE' && (
        <SpiritRealmModal
          hud={hud}
          engine={engineRef.current}
          onClose={(fromBackdrop) => engineRef.current?.closeSpiritModal(fromBackdrop)}
        />
      )}

      {/* Dewa Iblis Manusia (Triangle w/ 1 Eye) Choice Modal — ALWAYS on top (z-[70]) */}
      {(hud.demonGodContractState?.choiceOpen || hud.demonGodContractState?.state === 'awaiting_choice') &&
        hud.mode !== 'TITLE' &&
        !hud.demonEndingState?.endingActive && (
          <div
            className="pointer-events-auto fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="parchment-panel pointer-events-auto w-full max-w-md overflow-hidden rounded-xl border-2 border-[#7f1d1d] shadow-2xl">
              <div className="bg-gradient-to-r from-[#450a0a] via-[#7f1d1d] to-[#3b0764] px-4 py-3 text-center text-[#fef08a]">
                <div className="font-pixel text-sm tracking-wider">▲ 👁 DEWA IBLIS MANUSIA</div>
                <div className="mt-0.5 text-[10px] text-[#fecaca]">
                  Boss menunggu keputusanmu dan tidak dapat menyerang sebelum kamu memilih
                </div>
              </div>
              <div className="flex flex-col gap-2.5 p-4 text-xs text-[#342115]">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    engineRef.current?.chooseDemonGodPath('contract');
                  }}
                  className="flex cursor-pointer flex-col items-start rounded-lg border-2 border-[#7f1d1d] bg-[#fee2e2] p-3 text-left transition hover:bg-[#fecaca]"
                >
                  <span className="font-pixel text-[11px] text-[#7f1d1d]">Jalin Kontrak</span>
                  <span className="mt-1 text-[10px] text-[#5c1616]">
                    Dapatkan +50.000g, Magic & Mana maksimal, semua Pasukan Hantu terbuka, dan kebebasan menembak mob apa pun (termasuk Villager).
                  </span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    engineRef.current?.chooseDemonGodPath('fight');
                  }}
                  className="flex cursor-pointer flex-col items-start rounded-lg border-2 border-[#b45309] bg-[#fef3c7] p-3 text-left transition hover:bg-[#fde68a]"
                >
                  <span className="font-pixel text-[11px] text-[#78350f]">Lawan</span>
                  <span className="mt-1 text-[10px] text-[#6b3d10]">
                    Aktifkan Berkah 5 Dewa & keabadian sementara, lalu mulai pertarungan. Setelah boss tumbang, berkah dicabut & gelar "Setara 5 Dewa Cahaya" diberikan.
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Nearby Ghost Iblis Interaction Trigger */}
      {hud.ghostDemonNearby &&
        hud.mode === 'PLAYING' &&
        !hud.demonEndingState?.choiceOpen &&
        !hud.demonEndingState?.endingActive && (
          <button
            type="button"
            onClick={() => engineRef.current?.interactWithGhostDemon()}
            className="fixed left-1/2 bottom-24 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-lg border-2 border-[#ef4444] bg-[#18181b]/95 px-3 py-1.5 text-[11px] font-bold text-[#fecaca] shadow-lg transition hover:bg-[#450a0a]"
          >
            <Ghost className="h-3.5 w-3.5 text-[#ef4444]" />
            <span>Tanya Ghost Iblis</span>
          </button>
        )}

      {/* Ghost Iblis Fate Choice Modal ("Ya" / "No") */}
      {hud.demonEndingState?.choiceOpen && hud.mode !== 'TITLE' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-xl border-2 border-[#dc2626] bg-[#14090d] text-[#f5f5f4] shadow-2xl">
            <div className="bg-gradient-to-r from-[#09090b] via-[#450a0a] to-[#09090b] px-4 py-3 text-center">
              <div className="font-pixel text-xs tracking-wider text-[#f87171]">👁 👁 GHOST IBLIS</div>
            </div>
            <div className="flex flex-col gap-4 p-5 text-center">
              <p className="text-sm font-semibold leading-relaxed text-[#fecaca]">
                "kau benci dewa cahaya, aku bisa memberi mu petunjuk dewa itu"
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => engineRef.current?.chooseDemonEndingPath('yes')}
                  className="rounded-lg border-2 border-[#ef4444] bg-[#7f1d1d] px-4 py-2.5 font-pixel text-xs text-[#fef08a] transition hover:bg-[#991b1b]"
                >
                  Ya
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.chooseDemonEndingPath('no')}
                  className="rounded-lg border-2 border-[#cbd5e1] bg-[#1e293b] px-4 py-2.5 font-pixel text-xs text-[#f8fafc] transition hover:bg-[#334155]"
                >
                  No
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5 Gods Duel HUD (20 Contract Kills Trigger) */}
      {hud.mode === 'PLAYING' && hud.fiveGodsDuelState === 'active' && (
        <div className="fixed inset-x-0 top-3 z-[55] flex justify-center px-3 pointer-events-none">
          <div className="w-full max-w-sm rounded-xl border border-[#fde047]/80 bg-[#0d0714]/90 px-3 py-2 text-[#fefce8] shadow-2xl backdrop-blur-sm">
            <div className="flex items-center justify-between text-[10px] font-bold">
              <span className="font-pixel text-[9px] text-[#fde047]">
                5 DEWA CAHAYA ({hud.fiveGodsDuelAliveCount ?? 0}/5)
              </span>
              <span className="text-[#c084fc]">ABADI · Asap Gelap</span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-black/70">
              <div
                className="h-full bg-gradient-to-r from-[#fde047] via-[#fb7185] to-[#38bdf8] transition-all duration-150"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, Math.round(((hud.fiveGodsDuelTotalHp ?? 0) / Math.max(1, hud.fiveGodsDuelMaxHp ?? 1000)) * 100))
                  )}%`,
                }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[9px] font-bold text-[#e9d5ff]">
              <span>Energi Iblis (Perisai Duel)</span>
              <span>
                {hud.demonDuelEnergy ?? 0}/{hud.demonDuelMaxEnergy ?? 100}
              </span>
            </div>
            <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-black/70">
              <div
                className="h-full bg-gradient-to-r from-[#581c87] to-[#ef4444] transition-all duration-150"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, Math.round(((hud.demonDuelEnergy ?? 0) / Math.max(1, hud.demonDuelMaxEnergy ?? 100)) * 100))
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Global Fear / World Outcast Curse Compact Pill */}
      {hud.mode === 'PLAYING' && hud.fiveGodsDuelState === 'won' && hud.globalFearActive && (
        <div className="fixed inset-x-0 top-3 z-[40] flex justify-center px-4 pointer-events-none">
          <div className="rounded-full border border-[#ef4444]/80 bg-[#1a0505]/85 px-3.5 py-1 text-[10px] font-bold text-[#fecaca] shadow-lg backdrop-blur-sm">
            Aura Ketakutan Global · Kiamat dalam {hud.doomCountdownDays ?? 0} hari
          </div>
        </div>
      )}
      {hud.mode === 'PLAYING' && hud.worldOutcastCurse && hud.fiveGodsDuelState === 'lost' && (
        <div className="fixed inset-x-0 top-3 z-[40] flex justify-center px-4 pointer-events-none">
          <div className="rounded-full border border-[#dc2626]/90 bg-[#3b0712]/90 px-3.5 py-1 text-[10px] font-bold text-[#fee2e2] shadow-lg backdrop-blur-sm">
            Kutukan Terbuang · Semua NPC Memusuhimu
          </div>
        </div>
      )}

      {/* +5 Day Apocalyptic Doom Cutscene Skip Control */}
      {hud.mode !== 'TITLE' && !saveModalMode && hud.fiveGodsDuelState === 'doom_cutscene' && (
        <div className="fixed inset-x-0 top-3 z-[65] flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-[#f97316]/80 bg-[#1c0707]/90 px-4 py-1.5 text-[11px] font-bold text-[#fed7aa] shadow-lg backdrop-blur-sm">
            <span className="font-pixel text-[10px] tracking-wider text-[#fb923c]">
              Kiamat Elaria Berlangsung...
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                engineRef.current?.skipWorldDoomCutscene();
              }}
              className="rounded-full border border-[#fb923c]/80 bg-[#7c2d12] px-2.5 py-0.5 text-[10px] font-bold text-[#fff7ed] transition hover:bg-[#9a3412]"
            >
              Skip
            </button>
          </div>
        </div>
      )}

      {/* +5 Day Apocalyptic Doom Ending Modal with Recovery */}
      {hud.mode !== 'TITLE' && !saveModalMode && hud.fiveGodsDuelState === 'doom_ended' && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md overflow-hidden rounded-xl border-2 border-[#f97316] bg-[#160606]/95 text-[#fff7ed] shadow-2xl">
            <div className="bg-gradient-to-r from-[#450a0a] via-[#7c2d12] to-[#1f0a0a] px-4 py-3 text-center">
              <div className="font-pixel text-xs tracking-wider text-[#fb923c]">KIAMAT ELARIA</div>
              <div className="mt-1 text-[10px] text-[#fed7aa]">
                5 hari setelah jatuhnya 5 Dewa Cahaya, dunia akhirnya runtuh terbakar
              </div>
            </div>
            <div className="flex flex-col gap-3 p-5 text-center">
              <p className="rounded-lg border border-[#f97316]/40 bg-black/40 px-3 py-3 text-xs font-bold leading-relaxed text-[#ffedd5]">
                Kemenanganmu atas 5 Dewa Cahaya menghapus keseimbangan dunia. Pilih pemulihan untuk melanjutkan.
              </p>
              <button
                type="button"
                onClick={() => setSaveModalMode('load')}
                className="rounded-lg border border-[#38bdf8] bg-[#0c4a6e] px-4 py-2 text-xs font-bold text-[#e0f2fe] transition hover:bg-[#075985]"
              >
                Load Save
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.rebirthFromDemonEnding()}
                className="rounded-lg border border-[#fde047] bg-[#854d0e] px-4 py-2 text-xs font-bold text-[#fef9c3] transition hover:bg-[#a16207]"
              >
                Rebirth
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.resetCycleFromDemonEnding()}
                className="rounded-lg border border-[#f87171] bg-[#7f1d1d] px-4 py-2 text-xs font-bold text-[#fee2e2] transition hover:bg-[#991b1b]"
              >
                Reset Cycle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Contract Abduction Sequence Skip Control */}
      {hud.mode !== 'TITLE' &&
        !saveModalMode &&
        ['summoning', 'abducting', 'arena_arrival'].includes(hud.demonAbductionState ?? 'idle') && (
          <div className="fixed inset-x-0 top-3 z-[65] flex justify-center px-4 pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-[#ef4444]/80 bg-[#1a0505]/90 px-4 py-1.5 text-[11px] font-bold text-[#fecaca] shadow-lg backdrop-blur-sm">
              <span className="font-pixel text-[10px] tracking-wider text-[#f87171]">
                {hud.demonAbductionState === 'summoning' && 'Portal Dewa Iblis Terbuka...'}
                {hud.demonAbductionState === 'abducting' && 'Ditarik ke Arena...'}
                {hud.demonAbductionState === 'arena_arrival' && 'Memasuki Fase Penebusan...'}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  engineRef.current?.skipDemonAbductionCutscene();
                }}
                className="rounded-full border border-[#f87171]/80 bg-[#7f1d1d] px-2.5 py-0.5 text-[10px] font-bold text-[#fef2f2] transition hover:bg-[#991b1b]"
              >
                Skip
              </button>
            </div>
          </div>
        )}

      {/* 5 Dewa Cahaya Judgment Cutscene Skip Control (Phases A–D) */}
      {hud.demonEndingState?.endingActive &&
        hud.mode !== 'TITLE' &&
        !saveModalMode &&
        ['gods_descending', 'ghost_execution', 'white_flash', 'aftermath'].includes(
          hud.demonEndingState.endingSequenceState ?? 'idle'
        ) && (
          <div className="fixed inset-x-0 top-3 z-[60] flex justify-center px-4 pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-[#fde047]/60 bg-black/75 px-4 py-1.5 text-[11px] font-bold text-[#fef9c3] shadow-lg backdrop-blur-sm">
              <span className="font-pixel text-[10px] tracking-wider text-[#fde047]">
                {hud.demonEndingState.endingSequenceState === 'gods_descending' && '5 Dewa Turun...'}
                {hud.demonEndingState.endingSequenceState === 'ghost_execution' && 'Eksekusi Ghost Iblis...'}
                {hud.demonEndingState.endingSequenceState === 'white_flash' && 'Penghakiman Cahaya...'}
                {hud.demonEndingState.endingSequenceState === 'aftermath' && 'Kehancuran Elaria...'}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  engineRef.current?.skipDemonEndingCutscene();
                }}
                className="rounded-full border border-[#fde047]/80 bg-[#713f12]/90 px-2.5 py-0.5 text-[10px] font-bold text-[#fefce8] transition hover:bg-[#a16207]"
              >
                Skip
              </button>
            </div>
          </div>
        )}

      {/* 5 Dewa Cahaya Judgment Ending ("No" Path — Phase E) with Recovery Options */}
      {hud.demonEndingState?.endingActive &&
        (hud.demonEndingState.endingSequenceState === 'ending_dialog' ||
          (!hud.demonEndingState.endingSequenceState && hud.demonEndingState.worldDestroyed)) &&
        hud.mode !== 'TITLE' &&
        !saveModalMode && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]">
            <div className="w-full max-w-md overflow-hidden rounded-xl border-2 border-[#facc15] bg-[#120b16]/95 text-[#fefce8] shadow-2xl">
              <div className="bg-gradient-to-r from-[#450a0a] via-[#713f12] to-[#1e1b4b] px-4 py-3 text-center">
                <div className="font-pixel text-xs tracking-wider text-[#fde047]">5 DEWA CAHAYA TURUN</div>
                <div className="mt-1 text-[10px] text-[#fef9c3]">
                  Ghost Iblis dimusnahkan · Kamu membatu menjadi patung · Elaria hancur
                </div>
              </div>
              <div className="flex flex-col gap-4 p-5 text-center">
                <p className="rounded-lg border border-[#facc15]/40 bg-black/40 px-3 py-3 text-sm font-bold leading-relaxed text-[#fef08a]">
                  "{hud.demonEndingState.fiveGodsLine || 'kami sudah mencari mu dan kamu adalah masalahnya'}"
                </p>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setSaveModalMode('load')}
                    className="rounded-lg border border-[#38bdf8] bg-[#0c4a6e] px-4 py-2 text-xs font-bold text-[#e0f2fe] transition hover:bg-[#075985]"
                  >
                    Load Save
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.rebirthFromDemonEnding()}
                    className="rounded-lg border border-[#fde047] bg-[#854d0e] px-4 py-2 text-xs font-bold text-[#fef9c3] transition hover:bg-[#a16207]"
                  >
                    Rebirth
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.resetCycleFromDemonEnding()}
                    className="rounded-lg border border-[#f87171] bg-[#7f1d1d] px-4 py-2 text-xs font-bold text-[#fee2e2] transition hover:bg-[#991b1b]"
                  >
                    Reset Cycle
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      {/* Dunia Iblis Active Indicator & Glowing Return Portal Button */}
      {hud.mode === 'PLAYING' && hud.demonRealmState?.active && hud.demonRealmState.phase === 'in_realm' && (
        <div className="fixed inset-x-0 top-12 z-[40] flex justify-center px-4 pointer-events-none">
          <div className="rounded-full border border-[#ef4444]/85 bg-[#2a050b]/90 px-3.5 py-1 text-[10px] font-bold text-[#fecaca] shadow-lg backdrop-blur-sm">
            DUNIA IBLIS · Kalahkan Dewa Iblis Manusia untuk membuka Portal Keluar
          </div>
        </div>
      )}
      {hud.mode === 'PLAYING' && hud.demonRealmState?.active && hud.demonRealmState.phase === 'win_portal' && (
        <div className="fixed inset-x-0 top-12 z-[60] flex justify-center px-4 pointer-events-none">
          <button
            type="button"
            onClick={() => engineRef.current?.returnFromDemonRealm()}
            className="pointer-events-auto rounded-full border-2 border-[#7dd3fc] bg-[#0c4a6e]/95 px-5 py-2 text-xs font-bold text-[#e0f2fe] shadow-[0_0_24px_rgba(56,189,248,0.65)] transition hover:bg-[#0284c7] active:scale-95"
          >
            ✨ Kembali ke Dunia Asal (Portal Terbuka)
          </button>
        </div>
      )}
      {hud.mode !== 'TITLE' && !saveModalMode && hud.demonRealmState?.phase === 'consumed_by_smoke' && (
        <div className="fixed inset-x-0 top-3 z-[75] flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-[#dc2626]/80 bg-[#14040a]/90 px-4 py-1.5 text-[11px] font-bold text-[#fecaca] shadow-lg">
            <span>Transformasi Iblis Berlangsung...</span>
            <button
              type="button"
              onClick={() => engineRef.current?.skipDemonConsumeCutscene()}
              className="rounded-full border border-[#f87171]/80 bg-[#7f1d1d] px-2.5 py-0.5 text-[10px] font-bold text-[#fef2f2] hover:bg-[#991b1b]"
            >
              Skip
            </button>
          </div>
        </div>
      )}
      {hud.mode !== 'TITLE' && !saveModalMode && hud.demonRealmState?.phase === 'demon_ending' && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/82 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-xl border-2 border-[#dc2626] bg-[#140408]/95 text-[#fef2f2] shadow-2xl">
            <div className="bg-gradient-to-r from-[#2e050b] via-[#7f1d1d] to-[#1a0408] px-4 py-3 text-center">
              <div className="font-pixel text-xs tracking-wider text-[#f87171]">AKHIR IBLIS (GAME OVER)</div>
              <div className="mt-1 text-[10px] text-[#fecaca]">Asap hitam menelanmu di Dunia Iblis</div>
            </div>
            <div className="flex flex-col gap-3 p-5 text-center">
              <p className="rounded-lg border border-[#dc2626]/40 bg-black/45 px-3 py-3 text-xs leading-relaxed text-[#fee2e2]">
                Kekalahanmu di Dunia Iblis mengubahmu sepenuhnya menjadi Iblis abadi. Pilih jalan pemulihanmu.
              </p>
              <button
                type="button"
                onClick={() => engineRef.current?.rebirthFromDemonEnding()}
                className="rounded-lg border border-[#fde047] bg-[#854d0e] px-4 py-2.5 text-xs font-bold text-[#fef9c3] transition hover:bg-[#a16207]"
              >
                Lahir Kembali (Rebirth)
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.resetCycleFromDemonEnding()}
                className="rounded-lg border border-[#f87171] bg-[#7f1d1d] px-4 py-2.5 text-xs font-bold text-[#fee2e2] transition hover:bg-[#991b1b]"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ogre Cauldron Cooking Cutscene Skip & Recovery Modal */}
      {hud.mode !== 'TITLE' &&
        !saveModalMode &&
        hud.ogreVillageState?.cauldronCutscene.active &&
        !hud.ogreVillageState.cauldronCutscene.ended && (
          <div className="fixed inset-x-0 top-3 z-[75] flex justify-center px-4 pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-[#f97316]/80 bg-[#1c0a05]/90 px-4 py-1.5 text-[11px] font-bold text-[#fed7aa] shadow-lg">
              <span>Direbus di Kawah Desa Ogre...</span>
              <button
                type="button"
                onClick={() => engineRef.current?.skipCauldronCutscene()}
                className="rounded-full border border-[#fb923c]/80 bg-[#7c2d12] px-2.5 py-0.5 text-[10px] font-bold text-[#fff7ed] hover:bg-[#9a3412]"
              >
                Skip
              </button>
            </div>
          </div>
        )}
      {hud.mode !== 'TITLE' && !saveModalMode && hud.ogreVillageState?.cauldronCutscene.ended && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-xl border-2 border-[#f97316] bg-[#1c0a05]/95 text-[#fff7ed] shadow-2xl">
            <div className="bg-gradient-to-r from-[#431407] via-[#9a3412] to-[#1c0a05] px-4 py-3 text-center">
              <div className="font-pixel text-xs tracking-wider text-[#fdba74]">GUGUR DI KAWAH OGRE</div>
              <div className="mt-1 text-[10px] text-[#fed7aa]">Kamu direbus di kawah besi raksasa Desa Ogre</div>
            </div>
            <div className="flex flex-col gap-2.5 p-5 text-center">
              <button
                type="button"
                onClick={() => engineRef.current?.respawnFromCauldron()}
                className="rounded-lg border border-[#4ade80] bg-[#14532d] px-4 py-2.5 text-xs font-bold text-[#dcfce7] transition hover:bg-[#166534]"
              >
                Respawn
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.rebirthFromDemonEnding()}
                className="rounded-lg border border-[#fde047] bg-[#854d0e] px-4 py-2.5 text-xs font-bold text-[#fef9c3] transition hover:bg-[#a16207]"
              >
                Rebirth
              </button>
              <button
                type="button"
                onClick={() => setSaveModalMode('load')}
                className="rounded-lg border border-[#38bdf8] bg-[#0c4a6e] px-4 py-2.5 text-xs font-bold text-[#e0f2fe] transition hover:bg-[#075985]"
              >
                Load Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unlocked Free Teleportation (Kakek Penjaga Gerbang Iblis) */}
      {hud.mountainTeleportUnlocked && hud.mode === 'PLAYING' && (
        <button
          type="button"
          onClick={() => {
            setTpX(String(hud.tileX));
            setTpY(String(hud.tileY));
            setShowTeleportModal(true);
          }}
          className="wood-button fixed left-1/2 top-2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-bold text-[#7dd3fc] sm:top-3"
        >
          <Compass className="h-3.5 w-3.5" />
          <span>{hud.mountainTeleportCooldown ? `TP (${hud.mountainTeleportCooldown}s)` : 'Teleport'}</span>
        </button>
      )}
      {showTeleportModal && hud.mountainTeleportUnlocked && hud.mode !== 'TITLE' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={() => setShowTeleportModal(false)}
        >
          <div
            className="parchment-panel w-full max-w-sm overflow-hidden rounded-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#1e293b] px-4 py-2.5 text-[#e0f2fe]">
              <span className="font-pixel text-xs">Teleportasi Bebas</span>
              <button type="button" onClick={() => setShowTeleportModal(false)} aria-label="Tutup">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-col gap-2.5 p-3 text-xs text-[#342115]">
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1 text-[10px] font-bold">
                  Koordinat X (4–{hud.worldWidth - 5})
                  <input
                    type="number"
                    value={tpX}
                    onChange={(e) => setTpX(e.target.value)}
                    className="rounded border border-[#4a311f]/35 bg-white px-2 py-1 text-xs"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[10px] font-bold">
                  Koordinat Y (4–{hud.worldHeight - 5})
                  <input
                    type="number"
                    value={tpY}
                    onChange={(e) => setTpY(e.target.value)}
                    className="rounded border border-[#4a311f]/35 bg-white px-2 py-1 text-xs"
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={() => {
                  const ok = engineRef.current?.teleportToWorldTile(Number(tpX) || hud.tileX, Number(tpY) || hud.tileY);
                  if (ok) setShowTeleportModal(false);
                }}
                className="leaf-button rounded-lg px-3 py-1.5 text-xs font-bold"
              >
                Teleport Sekarang
              </button>
              <div className="flex flex-wrap gap-1.5">
                {(hud.ecosystem?.empire?.locations ?? []).slice(0, 4).map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => {
                      const ok = engineRef.current?.teleportToWorldTile(loc.mapTx, loc.mapTy);
                      if (ok) setShowTeleportModal(false);
                    }}
                    className="rounded border border-[#4a311f]/30 bg-[#f7ebd1] px-2 py-1 text-[10px] font-semibold"
                  >
                    {loc.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Livestock Barn Interior Management Modal */}
      {barnModalOpen && hud.activeBarn && (
        <LivestockBarnModal
          barn={hud.activeBarn}
          hud={hud}
          engine={engineRef.current}
          initialTab={barnModalTab}
          onClose={() => setShowBarnModal(false)}
        />
      )}

      {/* World Civilization NPC Trade / Social / Quest Modal */}
      {hud.activeWorldNpc && hud.mode !== 'TITLE' && (
        <WorldNpcModal
          data={hud.activeWorldNpc}
          playerCoins={hud.coins}
          inventory={hud.inventory}
          engine={engineRef.current}
          onClose={() => engineRef.current?.closeWorldNpc()}
        />
      )}

      {/* Physical Capital Shop Plot Modal (opened via USE at shop/signboard in Capital) */}
      {hud.activeCapitalShop && hud.mode !== 'TITLE' && (
        <CapitalShopModal
          data={hud.activeCapitalShop}
          playerCoins={hud.coins}
          atlas={atlas}
          engine={engineRef.current}
          onClose={() => engineRef.current?.closeCapitalShop()}
        />
      )}

      {/* Physical Black Market Modal (opened via USE at stall or Bandit trader) */}
      {hud.activeBlackMarketSiteId && hud.mode !== 'TITLE' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#0f0a17]/65 p-3 backdrop-blur-[1px]"
          onClick={() => engineRef.current?.closeBlackMarketSite()}
        >
          <div
            className="parchment-panel flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#4a311f]/25 bg-[#2a1d36] px-4 py-2.5 text-[#f0e6ff]">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#d8b4fe]" />
                <span className="font-pixel text-xs tracking-wide">PASAR GELAP</span>
              </div>
              <button
                type="button"
                aria-label="Tutup Pasar Gelap"
                onClick={() => engineRef.current?.closeBlackMarketSite()}
                className="rounded-md bg-white/10 p-1 text-[#f0e6ff] hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-y-auto p-3">
              <BlackMarketPanel
                hud={hud}
                engine={engineRef.current}
                initialSiteId={hud.activeBlackMarketSiteId}
              />
            </div>
          </div>
        </div>
      )}

      {/* Leader Diplomacy & Coalition Modal (home village on any day, or Royal Summit on Day 10, 20, 30, ...) */}
      {hud.activeRoyalSummitLeaderKey && hud.mode !== 'TITLE' && (() => {
        const leader = getWorldLeaderPositions(
          hud.day,
          hud.ecosystem?.empire,
          hud.ecosystem,
          hud.civilization,
          hud.ogreVillageState
        ).find((l) => l.key === hud.activeRoyalSummitLeaderKey);
        if (!leader) return null;
        return (
          <RoyalSummitModal
            leader={leader}
            playerCoins={hud.coins}
            engine={engineRef.current}
            onClose={() => engineRef.current?.closeRoyalSummitModal()}
          />
        );
      })()}

      {/* Physical Village Notice Board Modal (opened via USE at guard_post board in village) */}
      {hud.activeNoticeBoardLandmarkId && hud.mode !== 'TITLE' && (
        <NoticeBoardModal
          hud={hud}
          engine={engineRef.current}
          landmarkId={hud.activeNoticeBoardLandmarkId}
          onClose={() => engineRef.current?.closeNoticeBoard()}
        />
      )}

      {/* Elder Cursed Witch Potion Trade Modal */}
      {hud.activeWitchTrade && hud.mode !== 'TITLE' && (
        <WitchTradeModal
          open={true}
          witchName={hud.activeWitchTrade.witchName}
          playerCoins={hud.coins}
          onBuy={(offer) => engineRef.current?.buyWitchOffer(offer)}
          onClose={() => engineRef.current?.closeWitchTrade()}
        />
      )}

      {/* Atomic Buy / Sell Confirmation Modal (Always on top!) */}
      {hud.pendingTrade && hud.mode !== 'TITLE' && (
        <TradeConfirmModal
          trade={hud.pendingTrade}
          processing={hud.tradeProcessing}
          engine={engineRef.current}
        />
      )}

      {bootError && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#1c2e1e] p-6 text-center">
          <div className="parchment-panel flex max-w-sm flex-col items-center gap-3 rounded-xl p-6">
            <h2 className="font-pixel text-sm text-[#3a2415]">Gagal Memulai Game</h2>
            <p className="text-xs text-[#5c3d26]">{bootError}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="leaf-button rounded-lg px-5 py-2 text-xs font-bold"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      )}

      {/* Unified Menu & HUD Settings Modal */}
      {showHudSettings && hud.mode !== 'TITLE' && (
        <HudSettingsModal
          settings={hudSettings}
          onUpdate={updateHudSettings}
          onReset={resetHudSettings}
          onClose={() => setShowHudSettings(false)}
          showTouch={showTouch}
          onToggleTouch={() => setShowTouch((v) => !v)}
          muted={hud.muted}
          onToggleMute={() => engineRef.current?.toggleMute()}
          musicEnabled={musicEnabled}
          onToggleMusic={() => {
            const next = engineRef.current?.toggleMusic();
            if (typeof next === 'boolean') setMusicEnabled(next);
          }}
          lowFx={hud.lowFx}
          onToggleLowFx={() => engineRef.current?.setLowFx(!hud.lowFx)}
          sakuraRainEnabled={hud.sakuraRainEnabled ?? true}
          onToggleSakuraRain={() => engineRef.current?.setSakuraRainEnabled(!(hud.sakuraRainEnabled ?? true))}
          timeSpeed={hud.timeSpeed}
          onSetTimeSpeed={(sp) => engineRef.current?.setTimeSpeed(sp)}
          onOpenPanel={(tab) => setModal(tab)}
          onOpenMagic={() => setShowMagicModal(true)}
          onOpenCatalog={() => setShowCatalog(true)}
          onOpenSave={(mode) => {
            void engineRef.current?.refreshSaveSlots();
            setSaveModalMode(mode);
          }}
          onPause={() => engineRef.current?.setMode('PAUSED')}
          interactionMode={hud.interactionMode}
          onSetInteractionMode={(m) => engineRef.current?.setInteractionMode(m)}
          inInterior={Boolean(hud.activeInterior)}
          readyQuests={readyQuests}
          ghostCount={hud.activeGhosts.length}
          maxGhosts={hud.maxActiveGhosts}
          hasWorldAlert={hasWorldAlert}
        />
      )}

      {/* Lazy-rendered Catalog Modal (Items, Tools & Mobs) */}
      {showCatalog && hud.mode !== 'TITLE' && (
        <CatalogModal
          atlas={engineRef.current?.atlas ?? null}
          onClose={() => setShowCatalog(false)}
        />
      )}

      <LoadingScreen
        visible={bootState.visible}
        progress={bootState.progress}
        status={bootState.status}
      />

      {storyOverlay && (
        <StoryIntroModal
          mode={storyOverlay.kind === 'chapter' ? 'chapter' : 'slides'}
          slides={ENDING_SLIDES}
          headerLabel="Epilog · Rahasia Keabadian"
          finishLabel="Teruskan Hidup Abadi"
          chapter={storyOverlay.kind === 'chapter' ? storyOverlay.chapter : undefined}
          chapterUnlocked={
            storyOverlay.kind === 'chapter'
              ? storyOverlay.chapter.questIds.every(
                  (id) =>
                    (hud.quests[id]?.progress ?? 0) >=
                    (QUESTS.find((q) => q.id === id)?.targetCount ?? 1)
                )
              : false
          }
          chapterDoneCount={
            storyOverlay.kind === 'chapter'
              ? storyOverlay.chapter.questIds.filter(
                  (id) =>
                    (hud.quests[id]?.progress ?? 0) >=
                    (QUESTS.find((q) => q.id === id)?.targetCount ?? 1)
                ).length
              : 0
          }
          onClose={() => setStoryOverlay(null)}
        />
      )}
    </div>
  );
}

function HudBar({
  icon,
  val,
  max,
  gradient,
}: {
  icon: React.ReactNode;
  val: number;
  max: number;
  gradient: string;
}) {
  return (
    <div className="flex items-center gap-1">
      {icon}
      <div className="relative h-2 flex-1 overflow-hidden rounded-xs bg-black/55">
        <div
          className={`h-full bg-gradient-to-b ${gradient} transition-[width] duration-150`}
          style={{ width: `${Math.max(0, Math.min(100, (val / Math.max(1, max)) * 100))}%` }}
        />
      </div>
      <span className="font-pixel w-6 text-right text-[8px] text-[#fdf3dc] tabular-nums">{val}</span>
    </div>
  );
}

function MiniBar({ val, max, color }: { val: number; max: number; color: string }) {
  return (
    <div className="h-1 w-full overflow-hidden rounded-full bg-black/55">
      <div
        className="h-full transition-[width] duration-150"
        style={{ width: `${Math.max(0, Math.min(100, (val / Math.max(1, max)) * 100))}%`, backgroundColor: color }}
      />
    </div>
  );
}
