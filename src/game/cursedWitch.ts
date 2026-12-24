import { BIOME_LIST, TILE_SIZE } from './constants';
import type {
  CivilizationState,
  Direction,
  EmpireState,
  ImperialPatrolUnit,
  ItemId,
  TileType,
  VillageState,
  WorldData,
} from './types';
import { isWaterTile } from './worldGen';
import {
  NPC_WALK_PHASE_SPEED,
  moveSmoothWithSteering,
  resolveFacing4,
  sampleNpcWalkBob,
  sampleNpcWalkStep,
} from './walkAnim';
import { drawSingleNameLabel } from './npcIdentity';

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * factor)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export type CursedWitchStage = 'child' | 'adult' | 'elder' | 'dead';
export type CursedWitchMode =
  | 'forest'
  | 'black_market'
  | 'village_disguise'
  | 'capital_disguise'
  | 'hunting';

export interface WitchTradeOffer {
  itemId: ItemId;
  price: number;
  label: string;
  desc: string;
  accent: string;
}

export const WITCH_TRADE_OFFERS: WitchTradeOffer[] = [
  {
    itemId: 'curse_ward_elixir',
    price: 95,
    label: 'Eliksir Penolak Kutukan',
    desc: 'HP +55 & perlindungan dari kutukan/racun 45 dtk.',
    accent: '#c0d6ff',
  },
  {
    itemId: 'shadow_veil_potion',
    price: 110,
    label: 'Ramuan Selubung Bayangan',
    desc: 'Stealth kabut ungu 18 dtk & Stamina +45.',
    accent: '#b77aff',
  },
  {
    itemId: 'witch_brew_tonic',
    price: 75,
    label: 'Tonik Seduhan Penyihir',
    desc: 'Pulihkan HP +70, Stamina +60 & Haus +35.',
    accent: '#7fe896',
  },
  {
    itemId: 'frostbane_vial',
    price: 120,
    label: 'Botol Api Dingin',
    desc: 'HP +35 & boost serangan mistis 40 dtk.',
    accent: '#63d5ff',
  },
  {
    itemId: 'elder_mending_draught',
    price: 140,
    label: 'Ramuan Pemulih Sepuh',
    desc: 'Pemulihan besar HP, Stamina, Lapar & Haus.',
    accent: '#ffd36b',
  },
  {
    itemId: 'amethyst_mana_flask',
    price: 130,
    label: 'Labu Kecubung Abadi',
    desc: 'HP +40, boost kecepatan & serangan 45 dtk.',
    accent: '#e082ff',
  },
];

export interface CursedWitch {
  id: string;
  name: string;
  disguiseName: string;
  stage: CursedWitchStage;
  birthDay: number;
  ageDays: number;
  x: number;
  y: number;
  homeHutId: string | null;
  parentId: string | null;
  partnerId: string | null;
  partnerName?: string;
  hasChild: boolean; // strictly max 1 child
  childId: string | null;
  disguised: boolean;
  mode: CursedWitchMode;
  hp: number;
  maxHp: number;
  empowered: boolean;
  empoweredKills: number;
  attackCd: number;
  throwAnimTimer: number;
  smokeCd: number;
  smokeTimer: number;
  facing: Direction;
  walkPhase: number;
  isMoving: boolean;
  targetX: number;
  targetY: number;
  decisionTimer: number;
  aggroToPlayer: boolean;
  speechText?: string;
  speechTimer?: number;
  modeTimer: number;
}

export interface WitchHut {
  id: string;
  ownerWitchId: string;
  tx: number;
  ty: number;
  x: number;
  y: number;
  interiorId: string;
  abandoned: boolean;
  createdDay: number;
  abandonedDay?: number;
}

export interface WitchPotionProjectile {
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  t: number;
  duration: number;
  damage: number;
  kind: 'curse' | 'empower_curse';
  ownerWitchId: string;
  targetKind: 'player' | 'hero' | 'emperor' | 'patrol' | 'villager';
  targetId?: string;
}

export interface CursedWitchState {
  witches: CursedWitch[];
  huts: WitchHut[];
  projectiles: WitchPotionProjectile[];
  emperorKilledDay?: number | null;
  emperorCrisisActive?: boolean;
  emperorCrisisUntilDay?: number | null;
  seeded: boolean;
  nextSeq: number;
}

const LEGACY_WITCH_NAMES = new Set([
  'Morganna',
  'Vespera',
  'Selene',
  'Nyxara',
  'Calista',
  'Ravina',
  'Malvina',
  'Zephira',
  'Drusilla',
  'Lyraia',
]);

// Ordinary random village names — blends naturally with regular villagers
const WITCH_NAMES = [
  'Sari',
  'Wulan',
  'Rani',
  'Dewi',
  'Nadia',
  'Tari',
  'Mila',
  'Laras',
  'Sinta',
  'Intan',
  'Ayu',
  'Rima',
  'Tia',
  'Nisa',
  'Lestari',
  'Putri',
  'Klara',
  'Vina',
  'Elin',
  'Sasa',
];

const DISGUISE_NAMES = [
  'Ani',
  'Rina',
  'Dina',
  'Lia',
  'Nina',
  'Maya',
  'Mira',
  'Vera',
  'Citra',
  'Tania',
  'Cinta',
  'Alya',
  'Nela',
  'Zara',
  'Ina',
  'Caca',
];

export function createInitialCursedWitchState(): CursedWitchState {
  return {
    witches: [],
    huts: [],
    projectiles: [],
    emperorKilledDay: null,
    emperorCrisisActive: false,
    emperorCrisisUntilDay: null,
    seeded: false,
    nextSeq: 1,
  };
}

export function normalizeCursedWitchState(raw?: Partial<CursedWitchState> | null): CursedWitchState {
  const base = createInitialCursedWitchState();
  if (!raw || typeof raw !== 'object') return base;
  const witches = Array.isArray(raw.witches)
    ? raw.witches.map((w, idx) => {
        if (!w || !LEGACY_WITCH_NAMES.has(w.name)) return w;
        const hash = idx + w.id.length * 7;
        return {
          ...w,
          name: WITCH_NAMES[hash % WITCH_NAMES.length],
          disguiseName: DISGUISE_NAMES[(hash + 3) % DISGUISE_NAMES.length],
        };
      })
    : [];
  return {
    witches,
    huts: Array.isArray(raw.huts) ? raw.huts : [],
    projectiles: Array.isArray(raw.projectiles) ? raw.projectiles : [],
    emperorKilledDay: raw.emperorKilledDay ?? null,
    emperorCrisisActive: Boolean(raw.emperorCrisisActive),
    emperorCrisisUntilDay: raw.emperorCrisisUntilDay ?? null,
    seeded: Boolean(raw.seeded),
    nextSeq: typeof raw.nextSeq === 'number' && Number.isFinite(raw.nextSeq) ? raw.nextSeq : 1,
  };
}

function isForestBiome(world: WorldData, tx: number, ty: number): boolean {
  if (tx < 6 || ty < 6 || tx >= world.width - 6 || ty >= world.height - 6) return false;
  const idx = ty * world.width + tx;
  const tile = world.tiles[idx];
  if (isWaterTile(tile) || tile === (12 as TileType) || tile === (11 as TileType)) return false;
  const biomeCode = world.biomes?.[idx];
  const biome = typeof biomeCode === 'number' ? BIOME_LIST[biomeCode] : undefined;
  return (
    biome === 'forest' ||
    biome === 'dense_forest' ||
    biome === 'ancient_forest' ||
    biome === 'dark_forest' ||
    biome === 'crystal_forest'
  );
}

export function pickDeepForestHutSite(
  world: WorldData,
  avoidCenters: { tx: number; ty: number; minDist: number }[],
  existingHuts: WitchHut[],
  seedSalt: number
): { tx: number; ty: number } | null {
  const w = world.width;
  const h = world.height;
  let s = (Math.floor(world.seed) ^ Math.imul(seedSalt + 1, 2654435761)) >>> 0;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // Strict pass: forest tile far from every village, city, noble town, and existing witch hut
  for (let attempt = 0; attempt < 260; attempt++) {
    const tx = 8 + Math.floor(rand() * (w - 16));
    const ty = 8 + Math.floor(rand() * (h - 16));
    if (!isForestBiome(world, tx, ty)) continue;
    let blocked = false;
    for (let i = 0; i < avoidCenters.length; i++) {
      const a = avoidCenters[i];
      if (Math.hypot(tx - a.tx, ty - a.ty) < a.minDist) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;
    for (let i = 0; i < existingHuts.length; i++) {
      if (Math.hypot(tx - existingHuts[i].tx, ty - existingHuts[i].ty) < 16) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;
    return { tx, ty };
  }

  // Fallback pass: slightly relaxed distance (still deep forest away from towns)
  for (let attempt = 0; attempt < 200; attempt++) {
    const tx = 8 + Math.floor(rand() * (w - 16));
    const ty = 8 + Math.floor(rand() * (h - 16));
    if (!isForestBiome(world, tx, ty)) continue;
    let blocked = false;
    for (let i = 0; i < avoidCenters.length; i++) {
      const a = avoidCenters[i];
      if (Math.hypot(tx - a.tx, ty - a.ty) < Math.max(12, a.minDist * 0.65)) {
        blocked = true;
        break;
      }
    }
    if (!blocked) return { tx, ty };
  }

  return null;
}

export function buildWitchAvoidCenters(
  village: VillageState,
  civ: CivilizationState,
  empire: EmpireState | undefined
): { tx: number; ty: number; minDist: number }[] {
  const out: { tx: number; ty: number; minDist: number }[] = [
    { tx: village.centerTx, ty: village.centerTy, minDist: 26 },
  ];
  for (let i = 0; i < civ.settlements.length; i++) {
    const s = civ.settlements[i];
    out.push({ tx: s.mapTx, ty: s.mapTy, minDist: 22 });
  }
  if (empire) {
    for (let i = 0; i < empire.locations.length; i++) {
      const l = empire.locations[i];
      out.push({ tx: l.mapTx, ty: l.mapTy, minDist: l.kind === 'capital' ? 32 : 24 });
    }
  }
  return out;
}

function createWitchHut(
  state: CursedWitchState,
  ownerWitchId: string,
  tx: number,
  ty: number,
  day: number
): WitchHut {
  const id = `whut_${state.nextSeq++}`;
  const interiorId = `witch_int_${id}`;
  const hut: WitchHut = {
    id,
    ownerWitchId,
    tx,
    ty,
    x: (tx + 0.5) * TILE_SIZE,
    y: (ty + 0.5) * TILE_SIZE,
    interiorId,
    abandoned: false,
    createdDay: day,
  };
  state.huts.push(hut);
  return hut;
}

function createWitchEntity(
  state: CursedWitchState,
  opts: {
    stage: CursedWitchStage;
    birthDay: number;
    day: number;
    x: number;
    y: number;
    homeHutId: string | null;
    parentId?: string | null;
  }
): CursedWitch {
  const seq = state.nextSeq++;
  const name = WITCH_NAMES[seq % WITCH_NAMES.length];
  const disguiseName = DISGUISE_NAMES[seq % DISGUISE_NAMES.length];
  const isAdult = opts.stage === 'adult';
  const maxHp = opts.stage === 'elder' ? 140 : opts.stage === 'child' ? 60 : 120;
  const w: CursedWitch = {
    id: `witch_${seq}`,
    name,
    disguiseName,
    stage: opts.stage,
    birthDay: opts.birthDay,
    ageDays: Math.max(0, opts.day - opts.birthDay),
    x: opts.x,
    y: opts.y,
    homeHutId: opts.homeHutId,
    parentId: opts.parentId ?? null,
    partnerId: null,
    hasChild: false,
    childId: null,
    disguised: false,
    mode: isAdult ? 'forest' : opts.stage === 'elder' ? 'village_disguise' : 'forest',
    hp: maxHp,
    maxHp,
    empowered: false,
    empoweredKills: 0,
    attackCd: 1.5,
    throwAnimTimer: 0,
    smokeCd: 0,
    smokeTimer: 0,
    facing: 'down',
    walkPhase: 0,
    isMoving: false,
    targetX: opts.x,
    targetY: opts.y,
    decisionTimer: 1.5,
    aggroToPlayer: false,
    modeTimer: 26,
  };
  state.witches.push(w);
  return w;
}

export function ensureCursedWitchSeeded(
  state: CursedWitchState,
  world: WorldData,
  village: VillageState,
  civ: CivilizationState,
  empire: EmpireState | undefined,
  day: number,
  onHutCreated?: (hut: WitchHut) => void
): void {
  if (state.seeded && state.witches.length > 0) return;
  state.seeded = true;
  const avoid = buildWitchAvoidCenters(village, civ, empire);
  const site1 = pickDeepForestHutSite(world, avoid, state.huts, 11);
  if (site1) {
    const adult = createWitchEntity(state, {
      stage: 'adult',
      birthDay: Math.max(1, day - 2),
      day,
      x: (site1.tx + 0.5) * TILE_SIZE,
      y: (site1.ty + 1.2) * TILE_SIZE,
      homeHutId: null,
    });
    const hut1 = createWitchHut(state, adult.id, site1.tx, site1.ty, day);
    adult.homeHutId = hut1.id;
    onHutCreated?.(hut1);

    // Seed 1 child living at the forest hut (cannot be killed while child!)
    const child = createWitchEntity(state, {
      stage: 'child',
      birthDay: day,
      day,
      x: hut1.x + 18,
      y: hut1.y + 20,
      homeHutId: hut1.id,
      parentId: adult.id,
    });
    adult.hasChild = true;
    adult.childId = child.id;
  }

  // Also seed 1 peaceful Elder witch near Elaria so players can discover potion trading!
  const elder = createWitchEntity(state, {
    stage: 'elder',
    birthDay: day - 4,
    day,
    x: (village.centerTx + 3.2) * TILE_SIZE,
    y: (village.centerTy + 2.8) * TILE_SIZE,
    homeHutId: null,
  });
  elder.mode = 'village_disguise';
  elder.disguised = false; // unmistakable wise elder witch offering potion trade
  elder.speechText = 'Ramuan langka untuk pengelana...';
  elder.speechTimer = 4.5;
}

export interface WitchDayTickResult {
  notices: string[];
  newHuts: WitchHut[];
  abandonedHuts: WitchHut[];
  emperorRestored: boolean;
}

/**
 * Runs the strict 5-day Cursed Witch lifecycle:
 * - Day 0-1: child (anak-anak, invulnerable)
 * - Day 2-3: adult (dewasa, leaves home, seeks normal villager partner, max 1 child, builds forest hut, vulnerable)
 * - Day 4: elder (tua, peaceful in village, invulnerable, trades new potions)
 * - Day 5+: dead (meninggal, forest hut becomes abandoned ruined witch hut)
 */
export function advanceCursedWitchDay(
  state: CursedWitchState,
  day: number,
  world: WorldData,
  village: VillageState,
  civ: CivilizationState,
  empire: EmpireState | undefined
): WitchDayTickResult {
  const notices: string[] = [];
  const newHuts: WitchHut[] = [];
  const abandonedHuts: WitchHut[] = [];
  let emperorRestored = false;

  // Check if Emperor assassination economic crisis ends after 1 day
  if (
    state.emperorCrisisActive &&
    state.emperorCrisisUntilDay != null &&
    day >= state.emperorCrisisUntilDay
  ) {
    state.emperorCrisisActive = false;
    state.emperorCrisisUntilDay = null;
    emperorRestored = true;
    notices.push('Raja Baru Kekaisaran telah dinobatkan! Ekonomi kembali aman & stabil.');
  }

  const avoid = buildWitchAvoidCenters(village, civ, empire);

  for (let i = state.witches.length - 1; i >= 0; i--) {
    const w = state.witches[i];
    if (w.stage === 'dead') continue;
    w.ageDays = Math.max(0, day - w.birthDay);

    if (w.ageDays <= 1) {
      w.stage = 'child';
      w.disguised = false;
    } else if (w.ageDays === 2 || w.ageDays === 3) {
      const becameAdult = w.stage === 'child';
      w.stage = 'adult';
      if (becameAdult) {
        w.maxHp = w.empowered ? 360 : 120;
        w.hp = w.maxHp;
        // Leave parent home and build own forest hut far from villages & empire
        const site = pickDeepForestHutSite(world, avoid, state.huts, 37 + i * 19 + day);
        if (site) {
          const hut = createWitchHut(state, w.id, site.tx, site.ty, day);
          w.homeHutId = hut.id;
          w.x = hut.x;
          w.y = hut.y + TILE_SIZE * 0.9;
          newHuts.push(hut);
          notices.push(`Penyihir Kutukan dewasa (${w.name}) meninggalkan rumah dan membangun pondok baru di dalam hutan.`);
        }
      }

      // Adult seeks a normal villager partner & has strictly 1 cursed witch child!
      if (!w.partnerId && village.villagers.length > 0) {
        const normalPool = village.villagers.filter(
          (v) => v.lifeStage === 'adult' && !v.marriedToPlayer && !v.deathRecorded && v.profession !== 'guard'
        );
        if (normalPool.length > 0) {
          const partner = normalPool[Math.floor(Math.random() * normalPool.length)];
          w.partnerId = partner.id;
          w.partnerName = partner.name;
        }
      }
      if (w.partnerId && !w.hasChild && w.homeHutId) {
        const hut = state.huts.find((h) => h.id === w.homeHutId && !h.abandoned);
        if (hut) {
          const child = createWitchEntity(state, {
            stage: 'child',
            birthDay: day,
            day,
            x: hut.x + 14,
            y: hut.y + 18,
            homeHutId: hut.id,
            parentId: w.id,
          });
          w.hasChild = true;
          w.childId = child.id;
          notices.push(`Seorang anak Penyihir Kutukan (${child.name}) lahir di pondok hutan.`);
        }
      }
    } else if (w.ageDays === 4) {
      if (w.stage !== 'elder') {
        w.stage = 'elder';
        w.disguised = false;
        w.aggroToPlayer = false;
        w.empowered = false;
        w.mode = 'village_disguise';
        w.x = (village.centerTx + 2.6 + (i % 3) * 0.9) * TILE_SIZE;
        w.y = (village.centerTy + 2.4 + (i % 2) * 0.8) * TILE_SIZE;
        w.targetX = w.x;
        w.targetY = w.y;
        w.maxHp = 140;
        w.hp = w.maxHp;
        w.speechText = 'Aku kini damai... butuh ramuan langka?';
        w.speechTimer = 5;
        notices.push(`Penyihir Kutukan ${w.name} kini menua di desa. Ia menjadi damai & mau berdagang ramuan langka!`);
      }
    } else if (w.ageDays >= 5) {
      w.stage = 'dead';
      w.aggroToPlayer = false;
      if (w.homeHutId) {
        const hut = state.huts.find((h) => h.id === w.homeHutId);
        if (hut && !hut.abandoned) {
          hut.abandoned = true;
          hut.abandonedDay = day;
          abandonedHuts.push(hut);
          notices.push(`Penyihir ${w.name} meninggal dunia. Pondok hutannya kini terbengkalai & dipenuhi ramuan usang.`);
        }
      }
    }
  }

  return { notices, newHuts, abandonedHuts, emperorRestored };
}

export interface WitchDamageResult {
  blocked: boolean;
  reason?: string;
  killed: boolean;
  vanished: boolean;
  oldX?: number;
  oldY?: number;
  newX?: number;
  newY?: number;
}

export function performWitchPurpleSmokeVanish(
  w: CursedWitch,
  avoidX: number,
  avoidY: number,
  isSolidAt?: (wx: number, wy: number) => boolean
): { oldX: number; oldY: number; newX: number; newY: number } {
  const oldX = w.x;
  const oldY = w.y;
  const baseAng = Math.atan2(w.y - avoidY, w.x - avoidX);
  let nx = w.x;
  let ny = w.y;
  for (let a = 0; a < 10; a++) {
    const ang = baseAng + (a === 0 ? 0 : (Math.random() - 0.5) * Math.PI * 1.4);
    const dist = 92 + Math.random() * 58;
    const cx = w.x + Math.cos(ang) * dist;
    const cy = w.y + Math.sin(ang) * dist;
    if (!isSolidAt || !isSolidAt(cx, cy)) {
      nx = cx;
      ny = cy;
      break;
    }
  }
  w.x = nx;
  w.y = ny;
  w.smokeTimer = 0.55;
  w.smokeCd = 5.5;
  w.disguised = false; // reveals true witch form when attacked!
  return { oldX, oldY, newX: nx, newY: ny };
}

export function damageCursedWitch(
  w: CursedWitch,
  dmg: number,
  attackerX: number,
  attackerY: number,
  fromPlayer: boolean,
  isSolidAt?: (wx: number, wy: number) => boolean
): WitchDamageResult {
  if (w.stage === 'dead') return { blocked: true, killed: false, vanished: false };
  if (fromPlayer && (w.stage === 'child' || w.stage === 'elder')) {
    return {
      blocked: true,
      reason:
        w.stage === 'child'
          ? 'Tidak bisa menyerang anak penyihir!'
          : 'Penyihir tua sudah damai dan tidak bisa dilukai.',
      killed: false,
      vanished: false,
    };
  }
  w.disguised = false;
  if (fromPlayer) w.aggroToPlayer = true;
  w.hp = Math.max(0, w.hp - dmg);
  if (w.hp <= 0) {
    w.stage = 'dead';
    return { blocked: false, killed: true, vanished: false, oldX: w.x, oldY: w.y };
  }
  let vanished = false;
  let oldX = w.x;
  let oldY = w.y;
  let newX = w.x;
  let newY = w.y;
  if (w.smokeCd <= 0) {
    const v = performWitchPurpleSmokeVanish(w, attackerX, attackerY, isSolidAt);
    vanished = true;
    oldX = v.oldX;
    oldY = v.oldY;
    newX = v.newX;
    newY = v.newY;
  }
  return { blocked: false, killed: false, vanished, oldX, oldY, newX, newY };
}

export interface WitchStepCallbacks {
  isSolidAt?: (wx: number, wy: number) => boolean;
  onSmoke: (oldX: number, oldY: number, newX: number, newY: number) => void;
  onThrowPotion: (w: CursedWitch, tx: number, ty: number) => void;
  onHitPlayer: (dmg: number, w: CursedWitch) => void;
  onHeroKilled: (w: CursedWitch) => void;
  onEmperorKilled: (w: CursedWitch) => void;
  onPatrolKilled: (w: CursedWitch, patrol: ImperialPatrolUnit) => void;
  onWitchDied: (w: CursedWitch) => void;
  blackMarketPos?: { x: number; y: number } | null;
}

export function stepCursedWitches(
  state: CursedWitchState,
  dt: number,
  playerX: number,
  playerY: number,
  village: VillageState,
  civ: CivilizationState,
  empire: EmpireState | undefined,
  cb: WitchStepCallbacks
): void {
  const safeDt = dt > 0 ? (dt > 0.05 ? 0.05 : dt) : 0;
  if (safeDt <= 0) return;

  // Step thrown potion projectiles
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.t += safeDt / Math.max(0.18, p.duration);
    const f = Math.min(1, p.t);
    const arc = Math.sin(f * Math.PI) * 28;
    p.x = p.startX + (p.targetX - p.startX) * f;
    p.y = p.startY + (p.targetY - p.startY) * f - arc;

    if (p.t >= 1) {
      const owner = state.witches.find((w) => w.id === p.ownerWitchId);
      if (p.targetKind === 'player') {
        if (Math.hypot(playerX - p.targetX, playerY - p.targetY) <= 34 && owner) {
          cb.onHitPlayer(p.damage, owner);
        }
      } else if (p.targetKind === 'hero' && civ.npcHero?.active && owner) {
        const hero = civ.npcHero.active;
        if (Math.hypot(hero.x - p.targetX, hero.y - p.targetY) <= 46) {
          hero.hp = Math.max(0, (hero.hp ?? 140) - p.damage);
          if (hero.hp <= 0) {
            civ.npcHero.active = null;
            owner.empowered = true;
            owner.maxHp = 380;
            owner.hp = owner.maxHp;
            owner.empoweredKills += 1;
            cb.onHeroKilled(owner);
          }
        }
      } else if (p.targetKind === 'patrol' && empire && owner) {
        const pat = empire.patrols.find((pt) => pt.id === p.targetId);
        if (pat && Math.hypot((pat.tx + 0.5) * TILE_SIZE - p.targetX, (pat.ty + 0.5) * TILE_SIZE - p.targetY) <= 42) {
          if (owner.empowered || Math.random() < 0.35) {
            cb.onPatrolKilled(owner, pat);
          }
        }
      }
      state.projectiles.splice(i, 1);
    }
  }

  for (let i = 0; i < state.witches.length; i++) {
    const w = state.witches[i];
    if (w.stage === 'dead') continue;
    if (w.smokeTimer > 0) w.smokeTimer = Math.max(0, w.smokeTimer - safeDt);
    if (w.smokeCd > 0) w.smokeCd = Math.max(0, w.smokeCd - safeDt);
    if (w.attackCd > 0) w.attackCd = Math.max(0, w.attackCd - safeDt);
    if (w.throwAnimTimer > 0) w.throwAnimTimer = Math.max(0, w.throwAnimTimer - safeDt);
    if (w.speechTimer && w.speechTimer > 0) {
      w.speechTimer -= safeDt;
      if (w.speechTimer <= 0) w.speechText = undefined;
    }

    const hut = w.homeHutId ? state.huts.find((h) => h.id === w.homeHutId) : undefined;
    const distPlayer = Math.hypot(playerX - w.x, playerY - w.y);

    // Elder witch stays peaceful in the village trading potions
    if (w.stage === 'elder') {
      w.disguised = false;
      w.aggroToPlayer = false;
      w.decisionTimer -= safeDt;
      if (w.decisionTimer <= 0) {
        w.decisionTimer = 5 + Math.random() * 5;
        const cx = (village.centerTx + 2.5) * TILE_SIZE;
        const cy = (village.centerTy + 2.2) * TILE_SIZE;
        const a = Math.random() * Math.PI * 2;
        const r = 18 + Math.random() * 52;
        w.targetX = cx + Math.cos(a) * r;
        w.targetY = cy + Math.sin(a) * r;
      }
    } else if (w.stage === 'child') {
      // Child stays safe near parent hut
      w.disguised = false;
      w.decisionTimer -= safeDt;
      if (w.decisionTimer <= 0) {
        w.decisionTimer = 3.5 + Math.random() * 3.5;
        const anchorX = hut ? hut.x : w.x;
        const anchorY = hut ? hut.y + 18 : w.y;
        const a = Math.random() * Math.PI * 2;
        const r = 16 + Math.random() * 44;
        w.targetX = anchorX + Math.cos(a) * r;
        w.targetY = anchorY + Math.sin(a) * r;
      }
    } else {
      // Adult witch: rotates between forest hut, black market, village disguise, capital disguise, and hunting!
      w.modeTimer -= safeDt;
      if (w.modeTimer <= 0 && !w.aggroToPlayer) {
        const roll = Math.random();
        if (roll < 0.25 && cb.blackMarketPos) {
          w.mode = 'black_market';
          w.disguised = false;
          w.targetX = cb.blackMarketPos.x + (Math.random() - 0.5) * 44;
          w.targetY = cb.blackMarketPos.y + 20 + (Math.random() - 0.5) * 28;
          w.modeTimer = 32;
        } else if (roll < 0.48) {
          w.mode = 'village_disguise';
          w.disguised = true;
          w.targetX = (village.centerTx + (Math.random() - 0.5) * 8) * TILE_SIZE;
          w.targetY = (village.centerTy + (Math.random() - 0.5) * 6) * TILE_SIZE;
          w.modeTimer = 34;
        } else if (roll < 0.72 && empire) {
          const cap = empire.locations.find((l) => l.kind === 'capital') ?? empire.locations[0];
          if (cap) {
            w.mode = 'capital_disguise';
            w.disguised = true;
            w.targetX = (cap.mapTx + (Math.random() - 0.5) * 8) * TILE_SIZE;
            w.targetY = (cap.mapTy + (Math.random() - 0.5) * 8) * TILE_SIZE;
            w.modeTimer = 38;
          }
        } else {
          w.mode = 'forest';
          w.disguised = false;
          if (hut) {
            w.targetX = hut.x + (Math.random() - 0.5) * 72;
            w.targetY = hut.y + 24 + (Math.random() - 0.5) * 56;
          }
          w.modeTimer = 28;
        }
      }

      // Priority target 1: Active Hero (if near or hunting)
      const hero = civ.npcHero?.active;
      const heroDist = hero ? Math.hypot(hero.x - w.x, hero.y - w.y) : Infinity;
      // Priority target 2: Aggroed Player
      const canThrow = w.attackCd <= 0;
      const dmg = w.empowered ? 36 : 15;

      if (hero && heroDist < 240 && !w.disguised) {
        w.targetX = hero.x;
        w.targetY = hero.y;
        if (heroDist < 195 && canThrow) {
          w.attackCd = w.empowered ? 1.5 : 2.6;
          w.throwAnimTimer = 0.62;
          w.facing = resolveFacing4(hero.x - w.x, hero.y - w.y, w.facing);
          cb.onThrowPotion(w, hero.x, hero.y);
          state.projectiles.push({
            x: w.x,
            y: w.y - 16,
            startX: w.x,
            startY: w.y - 16,
            targetX: hero.x,
            targetY: hero.y - 6,
            t: 0,
            duration: 0.55,
            damage: w.empowered ? 48 : 26,
            kind: w.empowered ? 'empower_curse' : 'curse',
            ownerWitchId: w.id,
            targetKind: 'hero',
          });
        }
      } else if (w.aggroToPlayer && distPlayer < 280) {
        if (distPlayer > 120) {
          w.targetX = playerX;
          w.targetY = playerY;
        }
        if (distPlayer < 220 && canThrow) {
          w.attackCd = w.empowered ? 1.6 : 2.8;
          w.throwAnimTimer = 0.62;
          w.facing = resolveFacing4(playerX - w.x, playerY - w.y, w.facing);
          cb.onThrowPotion(w, playerX, playerY);
          state.projectiles.push({
            x: w.x,
            y: w.y - 16,
            startX: w.x,
            startY: w.y - 16,
            targetX: playerX,
            targetY: playerY - 4,
            t: 0,
            duration: 0.55,
            damage: dmg,
            kind: w.empowered ? 'empower_curse' : 'curse',
            ownerWitchId: w.id,
            targetKind: 'player',
          });
        }
      } else if (empire && !w.disguised && empire.patrols.length > 0) {
        // Imperial patrols hate cursed witches; empowered witches fight back and kill patrols!
        let nearPat: ImperialPatrolUnit | null = null;
        let bestPd = 155;
        for (let pi = 0; pi < empire.patrols.length; pi++) {
          const p = empire.patrols[pi];
          const pd = Math.hypot((p.tx + 0.5) * TILE_SIZE - w.x, (p.ty + 0.5) * TILE_SIZE - w.y);
          if (pd < bestPd) {
            bestPd = pd;
            nearPat = p;
          }
        }
        if (nearPat) {
          const px = (nearPat.tx + 0.5) * TILE_SIZE;
          const py = (nearPat.ty + 0.5) * TILE_SIZE;
          if (canThrow) {
            w.attackCd = w.empowered ? 1.3 : 2.6;
            w.throwAnimTimer = 0.62;
            w.facing = resolveFacing4(px - w.x, py - w.y, w.facing);
            cb.onThrowPotion(w, px, py);
            state.projectiles.push({
              x: w.x,
              y: w.y - 16,
              startX: w.x,
              startY: w.y - 16,
              targetX: px,
              targetY: py - 6,
              t: 0,
              duration: 0.5,
              damage: w.empowered ? 60 : 18,
              kind: w.empowered ? 'empower_curse' : 'curse',
              ownerWitchId: w.id,
              targetKind: 'patrol',
              targetId: nearPat.id,
            });
          }
          // Non-empowered witch takes patrol hits and vanishes with purple smoke!
          if (!w.empowered && bestPd < 70 && w.smokeCd <= 0) {
            const v = performWitchPurpleSmokeVanish(w, px, py, cb.isSolidAt);
            cb.onSmoke(v.oldX, v.oldY, v.newX, v.newY);
            w.hp = Math.max(0, w.hp - 14);
            if (w.hp <= 0) {
              w.stage = 'dead';
              cb.onWitchDied(w);
              continue;
            }
          }
        }
      }

      // Rare offscreen Emperor assassination attempt when disguised inside Imperial Capital!
      if (
        w.mode === 'capital_disguise' &&
        empire &&
        !state.emperorCrisisActive &&
        Math.random() < safeDt * 0.0022
      ) {
        w.disguised = false;
        cb.onEmperorKilled(w);
      }

      // Small wander inside current zone
      w.decisionTimer -= safeDt;
      if (w.decisionTimer <= 0 && !w.aggroToPlayer) {
        w.decisionTimer = 4 + Math.random() * 4;
        if (w.mode === 'forest' && hut) {
          const a = Math.random() * Math.PI * 2;
          const r = 22 + Math.random() * 68;
          w.targetX = hut.x + Math.cos(a) * r;
          w.targetY = hut.y + 24 + Math.sin(a) * r;
        }
      }
    }

    // Smooth villager-like locomotion (only move within ~920px of player to save mobile CPU!)
    if (distPlayer <= 920) {
      const dx = w.targetX - w.x;
      const dy = w.targetY - w.y;
      const d = Math.hypot(dx, dy);
      if (d > 10) {
        const speed = w.stage === 'child' ? 30 : w.empowered ? 54 : 39;
        const prevX = w.x;
        const prevY = w.y;
        if (cb.isSolidAt) {
          moveSmoothWithSteering(w, w.targetX, w.targetY, speed, safeDt, {
            isSolidAt: cb.isSolidAt,
            lookAhead: 18,
          });
        } else {
          const step = Math.min(d, speed * safeDt);
          w.x += (dx / d) * step;
          w.y += (dy / d) * step;
        }
        const mdx = w.x - prevX;
        const mdy = w.y - prevY;
        if (mdx * mdx + mdy * mdy > 0.04) {
          w.isMoving = true;
          w.facing = resolveFacing4(mdx, mdy, w.facing);
          w.walkPhase = (w.walkPhase + safeDt * NPC_WALK_PHASE_SPEED) % (Math.PI * 200);
        } else {
          w.isMoving = false;
        }
      } else {
        w.isMoving = false;
      }
    } else {
      w.isMoving = false;
    }
  }
}

export function drawCursedWitchSprite(
  ctx: CanvasRenderingContext2D,
  w: CursedWitch,
  rx: number,
  ry: number,
  animTime: number,
  showLabel: boolean
): void {
  if (w.stage === 'dead') return;
  const x = Math.floor(rx);
  const y = Math.floor(ry);
  const isChild = w.stage === 'child';
  const isElder = w.stage === 'elder';
  const facingLeft = w.facing === 'left';
  const facingUp = w.facing === 'up';
  const facingSide = w.facing === 'left' || w.facing === 'right';
  const faceDir = facingLeft ? -1 : 1;

  // Deterministic id phase offset so witches don't breathe/blink in lockstep
  const phaseOff = (w.id.charCodeAt(w.id.length - 1) || 0) * 1.17;
  const phase = w.walkPhase + phaseOff;
  const step = sampleNpcWalkStep(phase, w.isMoving);
  const baseBob = sampleNpcWalkBob(phase, w.isMoving);

  // Subtle realistic idle / motion nuances per life stage
  const breathe = !w.isMoving && Math.sin(animTime * 2.1 + phaseOff) > 0.65 ? -1 : 0;
  const childHop = isChild && !w.isMoving && Math.sin(animTime * 2.7 + phaseOff) > 0.9 ? -1 : 0;
  const childBounce = isChild && w.isMoving && step !== 0 ? -1 : 0;

  // Multi-phase potion throwing animation (wind-up -> whip forward release -> follow-through)
  const isThrowing = w.throwAnimTimer > 0 && !w.disguised && !isElder && !isChild;
  const throwDuration = 0.62;
  const throwProgress = isThrowing ? 1 - Math.max(0, Math.min(1, w.throwAnimTimer / throwDuration)) : 0;
  let throwLeanX = 0;
  let throwBodyDip = 0;
  if (isThrowing) {
    if (throwProgress < 0.34) {
      // Wind-up: lean slightly back and coil
      throwLeanX = -faceDir;
      throwBodyDip = 1;
    } else if (throwProgress < 0.62) {
      // Release whip: lunge forward
      throwLeanX = faceDir;
      throwBodyDip = 0;
    } else {
      // Follow-through
      throwLeanX = 0;
      throwBodyDip = 0;
    }
  }

  // Calm idle flask-inspecting animation for adult witch (not throwing, not moving, not disguised)
  const swirlCycle = (animTime * 0.32 + phaseOff) % 1;
  const isBrewIdle = !w.isMoving && !isThrowing && !w.disguised && !isChild && !isElder && swirlCycle > 0.62 && swirlCycle < 0.92;

  // Exact villager pixel dimensions & palette (matches drawUnifiedVillagerSprite 1:1!)
  const outline = '#3b281d';
  const bodyW = isChild ? 9 : 11;
  const halfBW = bodyW >> 1;
  const bodyH = isChild ? 9 : 11;
  const headW = isChild ? 9 : 11;
  const headH = isChild ? 8 : 9;
  const halfHW = headW >> 1;

  // Slight natural stoop for peaceful elder (keeps exact footY anchor)
  const elderStoop = isElder ? 1 : 0;
  const bob = baseBob + childBounce + childHop + (w.smokeTimer > 0 ? 1 : 0);
  const legTop = y - 5 + bob;
  const bodyTop = legTop - bodyH + 1 + throwBodyDip + (isElder ? 0 : 0);
  const headTopPx = bodyTop - headH + 1 + breathe + elderStoop;
  const torsoX = x + throwLeanX;

  ctx.save();
  if (w.smokeTimer > 0) {
    const fade = Math.max(0.28, 1 - w.smokeTimer * 1.15);
    ctx.globalAlpha = fade;
  }

  // Subtle violet power aura when empowered after defeating a Hero
  if (w.empowered && !w.disguised && !isElder) {
    const pulse = 0.20 + Math.sin(animTime * 5.2 + phaseOff) * 0.08;
    ctx.fillStyle = `rgba(168, 85, 247, ${pulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(x, y - 10, 12, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 1. Exact villager chamfered contact shadow (planted cleanly at footY)
  ctx.fillStyle = 'rgba(24, 30, 26, 0.30)';
  const shW = isChild ? 11 : 13;
  const shX = x - (shW >> 1);
  ctx.fillRect(shX + 1, y - 2, shW - 2, 4);
  ctx.fillRect(shX, y - 1, shW, 2);

  // Subtle purple smoke rings under feet when vanishing
  if (w.smokeTimer > 0) {
    const s = (1 - w.smokeTimer / 0.55) * 9;
    ctx.fillStyle = 'rgba(182, 114, 245, 0.45)';
    ctx.fillRect(x - Math.round(6 + s), y - 5, 4, 4);
    ctx.fillRect(x + Math.round(2 + s * 0.8), y - 8, 4, 4);
    ctx.fillRect(x - 3, y - 14 - Math.round(s * 0.6), 5, 4);
  }

  // 2. Animated villager legs & shaded leather boots
  const pantsCol = w.disguised ? '#4f3b2e' : isElder ? '#4a434f' : '#35263d';
  const pantsDk = shadeHex(pantsCol, 0.76);
  const lOff = step > 0 ? -1 : 0;
  const rOff = step < 0 ? -1 : 0;
  ctx.fillStyle = outline;
  ctx.fillRect(x - 4, legTop + lOff, 4, 5);
  ctx.fillRect(x + 0, legTop + rOff, 4, 5);
  ctx.fillStyle = pantsCol;
  ctx.fillRect(x - 3, legTop + lOff, 2, 3);
  ctx.fillStyle = pantsDk;
  ctx.fillRect(x + 1, legTop + rOff, 2, 3);
  ctx.fillStyle = '#5e3d24';
  ctx.fillRect(x - 3, legTop + 3 + lOff, 3, 2);
  ctx.fillStyle = '#472d1a';
  ctx.fillRect(x + 1, legTop + 3 + rOff, 3, 2);

  // Color palette per stage (warm, cohesive with Elaria villagers!)
  const skinColor = w.disguised
    ? '#e8c4a0'
    : isElder
      ? '#d9b89c' // warm natural elder skin
      : isChild
        ? '#edd0b6'
        : '#e2c2b2'; // subtle fair-rosy villager skin
  const tunicColor = w.disguised
    ? '#4c7a5f'
    : isElder
      ? '#6b5a73' // soft muted plum-slate dress
      : isChild
        ? '#7d4a6e' // warm berry-plum tunic for child
        : '#4e2d5e'; // deep tailored plum cloak/dress
  const accentColor = w.disguised
    ? '#d9b86c'
    : isElder
      ? '#e2d6c3' // warm cream shawl trim
      : isChild
        ? '#e5b887'
        : '#b789d4';
  const hairColor = w.disguised
    ? '#4a3022'
    : isElder
      ? '#cfd4dc' // soft silver-grey elder hair
      : isChild
        ? '#3f2930'
        : '#2b1e2e';

  // Soft rear hem / cloak sway when walking
  if (!w.disguised && !isChild && w.isMoving && step !== 0) {
    const swayX = step > 0 ? 1 : -1;
    ctx.fillStyle = shadeHex(tunicColor, 0.72);
    ctx.fillRect(torsoX - halfBW + swayX, bodyTop + bodyH - 2, bodyW, 2);
  }

  // 3. Arms swinging naturally beside torso (or clasped/swirling/throwing!)
  const armCol = shadeHex(tunicColor, 0.88);
  if (!facingSide && !isThrowing && !isBrewIdle) {
    if (isElder) {
      // Peaceful elder: relaxed warm posture with hands resting softly near waist (NO staff!)
      const claspBob = breathe;
      ctx.fillStyle = outline;
      ctx.fillRect(torsoX - halfBW - 2, bodyTop + 2 + claspBob, 2, 6);
      ctx.fillRect(torsoX + halfBW, bodyTop + 2 + claspBob, 2, 6);
      ctx.fillStyle = armCol;
      ctx.fillRect(torsoX - halfBW - 1, bodyTop + 2 + claspBob, 1, 4);
      ctx.fillRect(torsoX + halfBW, bodyTop + 2 + claspBob, 1, 4);
    } else {
      ctx.fillStyle = outline;
      ctx.fillRect(torsoX - halfBW - 3, bodyTop + 1 + rOff, 3, 7);
      ctx.fillRect(torsoX + halfBW, bodyTop + 1 + lOff, 3, 7);
      ctx.fillStyle = armCol;
      ctx.fillRect(torsoX - halfBW - 2, bodyTop + 2 + rOff, 2, 4);
      ctx.fillRect(torsoX + halfBW, bodyTop + 2 + lOff, 2, 4);
      ctx.fillStyle = skinColor;
      ctx.fillRect(torsoX - halfBW - 2, bodyTop + 5 + rOff, 2, 2);
      ctx.fillRect(torsoX + halfBW, bodyTop + 5 + lOff, 2, 2);
    }
  } else if (isThrowing && !facingSide) {
    // Non-throwing arm extends down-outward for balance
    ctx.fillStyle = outline;
    ctx.fillRect(torsoX - faceDir * (halfBW + 2), bodyTop + 2, 2, 6);
    ctx.fillStyle = skinColor;
    ctx.fillRect(torsoX - faceDir * (halfBW + 2), bodyTop + 6, 2, 2);
  }

  // 4. Outlined tunic / dress with chamfered rounded silhouette & cel shading
  const tunicHi = shadeHex(tunicColor, 1.18);
  const tunicDk = shadeHex(tunicColor, 0.78);
  ctx.fillStyle = outline;
  ctx.fillRect(torsoX - halfBW, bodyTop - 1, bodyW, bodyH + 2);
  ctx.fillRect(torsoX - halfBW - 1, bodyTop, bodyW + 2, bodyH);
  ctx.fillStyle = tunicColor;
  ctx.fillRect(torsoX - halfBW, bodyTop, bodyW, bodyH);

  // Left sunlit highlight & right cel shadow fold (matches ordinary villager shading)
  ctx.fillStyle = tunicHi;
  ctx.fillRect(torsoX - halfBW + 1, bodyTop + 1, 3, Math.max(2, bodyH - 4));
  ctx.fillStyle = tunicDk;
  ctx.fillRect(torsoX + halfBW - 3, bodyTop + 1, 2, Math.max(2, bodyH - 4));

  if (w.disguised) {
    // Ordinary villager apron & belt
    ctx.fillStyle = '#54351f';
    ctx.fillRect(torsoX - halfBW, bodyTop + bodyH - 4, bodyW, 2);
    ctx.fillStyle = accentColor;
    ctx.fillRect(torsoX - 1, bodyTop + bodyH - 4, 2, 2);
  } else if (isElder) {
    // Cozy woven shawl draped over shoulders + cream apron fold + clasped hands in front (NO staff!)
    ctx.fillStyle = '#e2d6c3';
    ctx.fillRect(torsoX - halfBW, bodyTop, bodyW, 3);
    ctx.fillRect(torsoX - 4, bodyTop + 2, 2, 3);
    ctx.fillRect(torsoX + 2, bodyTop + 2, 2, 3);
    ctx.fillStyle = '#c4b49c';
    ctx.fillRect(torsoX - halfBW, bodyTop + 2, bodyW, 1);
    ctx.fillStyle = '#4e3f54';
    ctx.fillRect(torsoX - halfBW, bodyTop + bodyH - 4, bodyW, 2);
    // Warm cream apron panel
    ctx.fillStyle = '#ede3d2';
    ctx.fillRect(torsoX - 2, bodyTop + 5, 4, bodyH - 5);
    if (!facingUp) {
      // Clasped peaceful hands gently resting at waist
      ctx.fillStyle = skinColor;
      ctx.fillRect(torsoX - 2, bodyTop + 4 + breathe, 4, 2);
    }
  } else if (isChild) {
    // Child cute cream pinafore apron & soft collar
    ctx.fillStyle = '#eadfd0';
    ctx.fillRect(torsoX - 2, bodyTop + 2, 4, bodyH - 3);
    ctx.fillRect(torsoX - 3, bodyTop, 6, 1);
    ctx.fillStyle = '#54351f';
    ctx.fillRect(torsoX - halfBW, bodyTop + bodyH - 3, bodyW, 1);
    ctx.fillStyle = accentColor;
    ctx.fillRect(torsoX - 1, bodyTop + bodyH - 3, 2, 1);
  } else {
    // Adult witch layered dress bodice, belt & tiny hip potion pouch
    ctx.fillStyle = '#331d3d';
    ctx.fillRect(torsoX - 2, bodyTop + 1, 4, bodyH - 1);
    ctx.fillStyle = '#54351f';
    ctx.fillRect(torsoX - halfBW, bodyTop + bodyH - 4, bodyW, 2);
    ctx.fillStyle = accentColor;
    ctx.fillRect(torsoX - 1, bodyTop + bodyH - 4, 2, 2);
    // Small glowing corked vial hanging from belt
    const vialSide = facingLeft ? -halfBW + 1 : halfBW - 3;
    ctx.fillStyle = '#2d1c36';
    ctx.fillRect(torsoX + vialSide, bodyTop + bodyH - 3, 2, 3);
    ctx.fillStyle = w.empowered ? '#ff6bff' : '#95f5b0';
    ctx.fillRect(torsoX + vialSide, bodyTop + bodyH - 2, 2, 2);
  }

  // 5. Chamfered rounded pixel-art head + warm jaw shade (EXACT villager face!)
  const headX = torsoX;
  ctx.fillStyle = outline;
  ctx.fillRect(headX - halfHW, headTopPx - 1, headW, headH + 2);
  ctx.fillRect(headX - halfHW - 1, headTopPx, headW + 2, headH);
  ctx.fillStyle = skinColor;
  ctx.fillRect(headX - halfHW, headTopPx, headW, headH);
  ctx.fillStyle = shadeHex(skinColor, 0.87);
  ctx.fillRect(headX - halfHW + 1, headTopPx + headH - 2, headW - 2, 2);

  // 6. Hair & tasteful headwear per age stage (same crisp villager style!)
  const hairHi = shadeHex(hairColor, 1.24);
  const hairDk = shadeHex(hairColor, 0.72);

  if (facingUp) {
    ctx.fillStyle = outline;
    ctx.fillRect(headX - halfHW, headTopPx - 2, headW, headH + 1);
    ctx.fillStyle = hairColor;
    ctx.fillRect(headX - halfHW, headTopPx - 1, headW, headH - 1);
    ctx.fillStyle = hairDk;
    ctx.fillRect(headX - halfHW, headTopPx + headH - 3, headW, 2);
    if (!w.disguised && isElder) {
      // Soft headscarf tied back with silver bun peeking below
      ctx.fillStyle = '#dfd4c4';
      ctx.fillRect(headX - halfHW, headTopPx - 1, headW, 5);
      ctx.fillStyle = '#b9bdc7';
      ctx.fillRect(headX - 2, headTopPx + 4, 4, 3);
    } else if (!w.disguised && isChild) {
      ctx.fillStyle = '#5c3452';
      ctx.fillRect(headX - halfHW, headTopPx - 1, headW, 5);
    } else if (!isChild) {
      ctx.fillStyle = hairColor;
      ctx.fillRect(headX - halfHW, headTopPx + headH - 2, headW, 4);
    }
  } else if (w.disguised) {
    // Ordinary brown villager hair
    ctx.fillStyle = outline;
    ctx.fillRect(headX - halfHW, headTopPx - 2, headW, 5);
    ctx.fillStyle = hairColor;
    ctx.fillRect(headX - halfHW, headTopPx - 1, headW, 4);
    ctx.fillStyle = hairHi;
    ctx.fillRect(headX - halfHW + 1, headTopPx - 1, 4, 2);
    ctx.fillStyle = hairColor;
    ctx.fillRect(headX - halfHW - 1, headTopPx + 2, 2, 5);
    ctx.fillRect(headX + halfHW - 1, headTopPx + 2, 2, 5);
  } else if (isElder) {
    // Peaceful elder: silver hair with warm braided bun + modest cream kerchief (NO witch hat, NO staff!)
    ctx.fillStyle = outline;
    ctx.fillRect(headX - halfHW, headTopPx - 2, headW, 4);
    ctx.fillStyle = hairColor;
    ctx.fillRect(headX - halfHW, headTopPx - 1, headW, 3);
    ctx.fillStyle = '#eef1f6';
    ctx.fillRect(headX - halfHW + 1, headTopPx - 1, 4, 1);
    // Soft side hair framing face
    ctx.fillStyle = hairColor;
    ctx.fillRect(headX - halfHW - 1, headTopPx + 2, 2, 4);
    ctx.fillRect(headX + halfHW - 1, headTopPx + 2, 2, 4);
    // Modest folded elder headscarf resting neatly across crown
    ctx.fillStyle = '#6c5a70';
    ctx.fillRect(headX - halfHW - 1, headTopPx - 2, headW + 2, 2);
    ctx.fillStyle = '#e5dac7';
    ctx.fillRect(headX - halfHW, headTopPx - 2, headW, 1);
    // Small silver hair bun at back/top side
    ctx.fillStyle = '#b9bfc9';
    ctx.fillRect(headX + (facingLeft ? 4 : -6), headTopPx + 1, 2, 3);
  } else if (isChild) {
    // Child witch: neat bob hair + cozy berry-plum hood framing head
    ctx.fillStyle = outline;
    ctx.fillRect(headX - halfHW, headTopPx - 2, headW, 4);
    ctx.fillStyle = hairColor;
    ctx.fillRect(headX - halfHW, headTopPx - 1, headW, 3);
    ctx.fillStyle = '#5c3452';
    ctx.fillRect(headX - halfHW - 1, headTopPx - 2, headW + 2, 3);
    ctx.fillRect(headX - halfHW - 1, headTopPx + 1, 2, 4);
    ctx.fillRect(headX + halfHW - 1, headTopPx + 1, 2, 4);
    ctx.fillStyle = '#995c85';
    ctx.fillRect(headX - halfHW + 1, headTopPx - 2, 4, 1);
  } else {
    // Adult witch: flowing dark hair + tasteful fitted villager-width pointed hat
    ctx.fillStyle = hairColor;
    ctx.fillRect(headX - halfHW - 1, headTopPx + 2, 2, 8);
    ctx.fillRect(headX + halfHW - 1, headTopPx + 2, 2, 8);
    // Brim matches farmer straw hat width nicely (16px wide) so silhouette feels native
    ctx.fillStyle = outline;
    ctx.fillRect(headX - 8, headTopPx, 16, 3);
    ctx.fillStyle = '#382045';
    ctx.fillRect(headX - 7, headTopPx + 1, 14, 1);
    // Crown & curved tip swaying softly with movement
    const tipSway = w.isMoving ? (step > 0 ? 1 : step < 0 ? -1 : 0) : 0;
    ctx.fillStyle = outline;
    ctx.fillRect(headX - 5, headTopPx - 3, 10, 4);
    ctx.fillRect(headX - 3 + tipSway, headTopPx - 6, 6, 3);
    ctx.fillStyle = '#472859';
    ctx.fillRect(headX - 4, headTopPx - 2, 8, 3);
    ctx.fillRect(headX - 2 + tipSway, headTopPx - 5, 4, 3);
    ctx.fillStyle = w.empowered ? '#e879f9' : '#9c6bc2';
    ctx.fillRect(headX - 4, headTopPx - 1, 8, 1);
  }

  // 7. Expressive villager eyes, blink & rosy cheeks (EXACT villager face layout!)
  if (!facingUp) {
    const eyeY = headTopPx + Math.floor(headH * 0.52);
    const blinkCycle = (animTime * 0.28 + phaseOff) % 1;
    const isBlinking = !isThrowing && blinkCycle > 0.96;
    const eyeCol =
      !w.disguised && w.empowered && !isElder && !isChild
        ? '#7e22ce'
        : '#2c1e16';

    if (facingSide) {
      const ex = facingLeft ? headX - 3 : headX + 2;
      if (isBlinking) {
        ctx.fillStyle = '#4a3022';
        ctx.fillRect(ex, eyeY + 1, 2, 1);
      } else {
        ctx.fillStyle = eyeCol;
        ctx.fillRect(ex, eyeY, 2, 2);
        ctx.fillStyle = !w.disguised && w.empowered ? '#f5d0fe' : '#fffdf5';
        ctx.fillRect(facingLeft ? ex : ex + 1, eyeY, 1, 1);
      }
      ctx.fillStyle = 'rgba(224, 128, 122, 0.30)';
      ctx.fillRect(facingLeft ? ex - 1 : ex + 2, eyeY + 2, 1, 1);
    } else {
      if (isBlinking) {
        ctx.fillStyle = '#4a3022';
        ctx.fillRect(headX - 3, eyeY + 1, 2, 1);
        ctx.fillRect(headX + 2, eyeY + 1, 2, 1);
      } else {
        ctx.fillStyle = eyeCol;
        ctx.fillRect(headX - 3, eyeY, 2, 2);
        ctx.fillRect(headX + 2, eyeY, 2, 2);
        ctx.fillStyle = !w.disguised && w.empowered ? '#f5d0fe' : '#fffdf5';
        ctx.fillRect(headX - 3, eyeY, 1, 1);
        ctx.fillRect(headX + 2, eyeY, 1, 1);
      }
      // Rosy cheeks (matches regular villagers!)
      ctx.fillStyle = 'rgba(224, 128, 122, 0.34)';
      ctx.fillRect(headX - 4, eyeY + 2, 2, 1);
      ctx.fillRect(headX + 3, eyeY + 2, 2, 1);
      // Warm soft smile/glasses wrinkle hint for peaceful elder
      if (isElder && !w.disguised) {
        ctx.fillStyle = '#9e7c66';
        ctx.fillRect(headX - 1, eyeY + 3, 2, 1);
      }
    }
  }

  // 8. Multi-phase potion throwing arm & glowing swirling flask!
  if (isThrowing) {
    let handX = torsoX + faceDir * 6;
    let handY = bodyTop + 2;
    let showFlask = true;
    if (throwProgress < 0.34) {
      // Wind-up: raise flask behind/above shoulder
      const t = throwProgress / 0.34;
      handX = torsoX - faceDir * Math.round(4 + t * 2);
      handY = bodyTop + 1 - Math.round(t * 7);
    } else if (throwProgress < 0.62) {
      // Whip overhead & forward
      const t = (throwProgress - 0.34) / 0.28;
      handX = torsoX + Math.round((-faceDir * 6 + faceDir * 14) * t);
      handY = bodyTop - 6 + Math.round(Math.sin(t * Math.PI) * -4 + t * 6);
      showFlask = t < 0.55;
    } else {
      // Follow-through arm return
      const t = (throwProgress - 0.62) / 0.38;
      handX = torsoX + Math.round(faceDir * (8 - t * 3));
      handY = bodyTop + Math.round(t * 4);
      showFlask = false;
    }

    // Arm sleeve & hand
    ctx.fillStyle = outline;
    ctx.fillRect(handX - 1, handY, 3, 4);
    ctx.fillStyle = armCol;
    ctx.fillRect(handX, handY + 1, 2, 2);
    ctx.fillStyle = skinColor;
    ctx.fillRect(handX - 1, handY - 1, 2, 2);

    if (showFlask) {
      // Corked glowing flask held in hand
      ctx.fillStyle = outline;
      ctx.fillRect(handX - 2, handY - 5, 5, 5);
      ctx.fillStyle = w.empowered ? '#ff6bff' : '#a855f7';
      ctx.fillRect(handX - 1, handY - 4, 3, 3);
      ctx.fillStyle = '#9ef0a9';
      ctx.fillRect(handX - 1, handY - 4, 2, 1);
      ctx.fillStyle = '#c49a6c';
      ctx.fillRect(handX, handY - 6, 1, 1);
    } else if (throwProgress < 0.78) {
      // Release burst sparkle droplets
      const sp = Math.round((throwProgress - 0.45) * 14);
      ctx.fillStyle = '#e9d5ff';
      ctx.fillRect(handX + faceDir * sp, handY - 3 - Math.floor(sp * 0.4), 2, 2);
      ctx.fillStyle = '#86efac';
      ctx.fillRect(handX + faceDir * (sp - 2), handY - 1, 1, 1);
    }
  } else if (isBrewIdle) {
    // Calm idle animation: gently swirling a small potion vial at chest height with rising bubble!
    const sway = Math.round(Math.sin(animTime * 9) * 1);
    const vx = torsoX + faceDir * 5 + sway;
    const vy = bodyTop + 2;
    ctx.fillStyle = outline;
    ctx.fillRect(vx - 1, vy, 3, 4);
    ctx.fillStyle = '#b76ef5';
    ctx.fillRect(vx, vy + 1, 1, 2);
    ctx.fillStyle = '#9ef0a9';
    ctx.fillRect(vx, vy + 1, 1, 1);
    // Tiny rising vapor bubble
    const bRise = Math.floor(((animTime * 10) % 5));
    ctx.fillStyle = 'rgba(216, 180, 254, 0.75)';
    ctx.fillRect(vx, vy - 1 - bRise, 1, 1);
  }

  ctx.restore();

  // Optional subtle speech bubble (same style as regular villagers)
  if (w.speechText && w.speechTimer && w.speechTimer > 0) {
    const text = w.speechText.length > 28 ? w.speechText.slice(0, 28) : w.speechText;
    ctx.save();
    ctx.font = '6px sans-serif';
    const bw = Math.min(116, Math.ceil(ctx.measureText(text).width) + 8);
    const bx = Math.floor(x - bw / 2);
    const by = headTopPx - 18;
    ctx.fillStyle = 'rgba(255, 250, 235, 0.94)';
    ctx.fillRect(bx, by, bw, 11);
    ctx.strokeStyle = '#4a311f';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bw, 11);
    ctx.fillStyle = '#24140d';
    ctx.textAlign = 'center';
    ctx.fillText(text, x, by + 8);
    ctx.restore();
  } else if (showLabel) {
    // Ordinary crisp 6px villager name label (same size & look as regular villagers!)
    const displayName = w.disguised ? w.disguiseName : w.name;
    const labelY = y - (isChild ? 26 : 30);
    drawSingleNameLabel(ctx, displayName, x, labelY, '#f0f8ff', 6);
  }

  // Subtle compact HP bar only when damaged adult witch is fighting
  if (w.stage === 'adult' && w.hp < w.maxHp && !w.disguised) {
    const bw = 20;
    const bx = x - Math.floor(bw / 2);
    const by = headTopPx - 9;
    ctx.fillStyle = '#2a1829';
    ctx.fillRect(bx, by, bw, 3);
    ctx.fillStyle = w.empowered ? '#e879f9' : '#a855f7';
    ctx.fillRect(bx + 1, by + 1, Math.max(1, Math.round((bw - 2) * (w.hp / w.maxHp))), 1);
  }
}

export function drawWitchProjectiles(
  ctx: CanvasRenderingContext2D,
  state: CursedWitchState,
  animTime: number
): void {
  for (let i = 0; i < state.projectiles.length; i++) {
    const p = state.projectiles[i];
    const x = Math.floor(p.x);
    const y = Math.floor(p.y);
    const f = Math.min(1, p.t);

    // Ground shadow following arc
    const sx = Math.floor(p.startX + (p.targetX - p.startX) * f);
    const sy = Math.floor(p.startY + (p.targetY - p.startY) * f + 14);
    ctx.fillStyle = 'rgba(20,8,28,0.28)';
    ctx.fillRect(sx - 3, sy, 6, 2);

    // Trailing glowing potion droplets along the curved throw path
    for (let tr = 1; tr <= 3; tr++) {
      const tf = Math.max(0, f - tr * 0.08);
      const tArc = Math.sin(tf * Math.PI) * 28;
      const tx = Math.floor(p.startX + (p.targetX - p.startX) * tf);
      const ty = Math.floor(p.startY + (p.targetY - p.startY) * tf - tArc);
      ctx.fillStyle =
        tr === 1
          ? p.kind === 'empower_curse'
            ? 'rgba(240,171,252,0.65)'
            : 'rgba(192,132,252,0.62)'
          : 'rgba(134,239,172,0.38)';
      ctx.fillRect(tx - 1, ty - 1, tr === 1 ? 3 : 2, tr === 1 ? 3 : 2);
    }

    // Soft outer glow
    ctx.fillStyle = p.kind === 'empower_curse' ? 'rgba(232,121,249,0.36)' : 'rgba(168,85,247,0.30)';
    ctx.beginPath();
    ctx.arc(x, y, 6 + Math.sin(animTime * 18) * 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Rotating corked glass potion flask
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.t * Math.PI * 5);
    ctx.fillStyle = '#3b281d';
    ctx.fillRect(-3, -2, 6, 5);
    ctx.fillStyle = p.kind === 'empower_curse' ? '#ff6bff' : '#a855f7';
    ctx.fillRect(-2, -1, 4, 3);
    ctx.fillStyle = '#9ef0a9';
    ctx.fillRect(-1, -1, 2, 1);
    ctx.fillStyle = '#d4a373';
    ctx.fillRect(-1, -4, 2, 2);
    ctx.restore();
  }
}

/**
 * Draws the Cursed Witch's deep-forest hut exterior.
 * Transforms into a weathered, overgrown, abandoned ruined hut when `hut.abandoned === true`.
 */
export function drawWitchHutExterior(
  ctx: CanvasRenderingContext2D,
  hut: WitchHut,
  animTime: number,
  isNight: boolean
): void {
  const x = Math.floor(hut.x);
  const y = Math.floor(hut.y);
  const ab = hut.abandoned;

  // Ground shadow
  ctx.fillStyle = 'rgba(12,10,16,0.36)';
  ctx.fillRect(x - 30, y + 6, 60, 14);

  // Mossy stone foundation
  ctx.fillStyle = '#1c1720';
  ctx.fillRect(x - 27, y - 2, 54, 14);
  ctx.fillStyle = ab ? '#4a4743' : '#574e5c';
  ctx.fillRect(x - 25, y, 50, 11);

  // Timber walls (dark plum/ash when abandoned)
  ctx.fillStyle = '#1b1121';
  ctx.fillRect(x - 25, y - 26, 50, 27);
  ctx.fillStyle = ab ? '#4a3d42' : '#5a4361';
  ctx.fillRect(x - 23, y - 24, 46, 24);
  // Wood plank lines
  ctx.fillStyle = ab ? '#332b2d' : '#402e47';
  ctx.fillRect(x - 23, y - 16, 46, 1);
  ctx.fillRect(x - 23, y - 8, 46, 1);

  // Wooden door
  ctx.fillStyle = '#1a1014';
  ctx.fillRect(x - 7, y - 13, 14, 24);
  ctx.fillStyle = ab ? '#3d2f2b' : '#59372a';
  ctx.fillRect(x - 5, y - 11, 10, 22);
  ctx.fillStyle = '#d4a64a';
  ctx.fillRect(x + 2, y - 1, 2, 2);
  if (ab) {
    // Diagonal wooden plank boarding up the abandoned hut door
    ctx.fillStyle = '#6b533e';
    ctx.fillRect(x - 7, y - 5, 14, 3);
  }

  // Glowing purple potion window (dark/cracked when abandoned)
  const wx = x + 11;
  const wy = y - 16;
  ctx.fillStyle = '#1a1014';
  ctx.fillRect(wx - 1, wy - 1, 10, 10);
  if (ab) {
    ctx.fillStyle = '#2a2730';
    ctx.fillRect(wx, wy, 8, 8);
    ctx.fillStyle = '#18141a';
    ctx.fillRect(wx + 3, wy + 1, 1, 6); // crack
  } else {
    ctx.fillStyle = isNight ? '#d88cff' : '#a855f7';
    ctx.fillRect(wx, wy, 8, 8);
    ctx.fillStyle = '#f3d1ff';
    ctx.fillRect(wx + 1, wy + 1, 3, 2);
  }

  // Crooked pointed shingled witch roof
  ctx.fillStyle = '#160d1c';
  ctx.fillRect(x - 32, y - 28, 64, 6);
  ctx.fillRect(x - 27, y - 35, 54, 8);
  ctx.fillRect(x - 20, y - 42, 40, 8);
  ctx.fillRect(x - 11, y - 49, 22, 8);
  ctx.fillRect(x - 3, y - 56, 8, 8);
  const roofCol = ab ? '#3c363e' : '#4a2159';
  const roofLit = ab ? '#524b50' : '#6f3285';
  ctx.fillStyle = roofCol;
  ctx.fillRect(x - 30, y - 27, 60, 4);
  ctx.fillRect(x - 25, y - 34, 50, 7);
  ctx.fillRect(x - 18, y - 41, 36, 7);
  ctx.fillRect(x - 9, y - 48, 18, 7);
  ctx.fillRect(x - 1, y - 55, 5, 7);
  ctx.fillStyle = roofLit;
  ctx.fillRect(x - 24, y - 34, 18, 2);
  ctx.fillRect(x - 17, y - 41, 14, 2);
  // Moss / overgrowth patches on roof
  ctx.fillStyle = ab ? '#445e38' : '#3d6334';
  ctx.fillRect(x - 22, y - 29, 8, 3);
  ctx.fillRect(x + 12, y - 34, 9, 3);
  if (ab) {
    ctx.fillRect(x - 6, y - 43, 10, 4);
    ctx.fillRect(x + 16, y - 24, 6, 12); // hanging vines
  }

  // Outdoor bubbling cauldron beside doorstep (tipped/dry if abandoned)
  const cx = x - 18;
  const cy = y + 6;
  ctx.fillStyle = '#18141c';
  ctx.fillRect(cx - 5, cy - 5, 10, 7);
  ctx.fillStyle = '#36323d';
  ctx.fillRect(cx - 4, cy - 4, 8, 5);
  if (!ab) {
    ctx.fillStyle = Math.sin(animTime * 4) > 0 ? '#7dffb3' : '#b74dff';
    ctx.fillRect(cx - 3, cy - 5, 6, 2);
    // Subtle violet smoke rising from chimney
    const t = (animTime * 0.7) % 1;
    ctx.fillStyle = `rgba(176, 124, 224, ${(0.38 * (1 - t)).toFixed(2)})`;
    ctx.fillRect(x + 14 + Math.round(Math.sin(animTime * 2) * 3), y - 50 - Math.round(t * 22), 5, 4);
  }
}
