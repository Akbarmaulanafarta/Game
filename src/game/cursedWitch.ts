import { TILE_SIZE } from './constants';
import type {
  CivilizationState,
  Direction,
  EmpirePatrol,
  EmpireState,
  ItemId,
  TileType,
  VillageState,
  WorldData,
} from './types';
import { isWaterTile } from './worldGen';
import { NPC_WALK_PHASE_SPEED, moveSmoothWithSteering, resolveFacing4 } from './walkAnim';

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

const WITCH_NAMES = [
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
];

const DISGUISE_NAMES = [
  'Rani',
  'Siti',
  'Wulan',
  'Tari',
  'Nadia',
  'Dewi',
  'Intan',
  'Laras',
  'Bintang',
  'Kirana',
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
  return {
    witches: Array.isArray(raw.witches) ? raw.witches : [],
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
  const biome = world.biomes?.[idx];
  return biome === 'forest';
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
    out.push({ tx: s.tx, ty: s.ty, minDist: 22 });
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
  onPatrolKilled: (w: CursedWitch, patrol: EmpirePatrol) => void;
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
            civ.npcHero.active = undefined;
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
          w.throwAnimTimer = 0.45;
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
          w.throwAnimTimer = 0.45;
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
        let nearPat: EmpirePatrol | null = null;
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
            w.throwAnimTimer = 0.45;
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
  const scale = isChild ? 0.78 : 1.0;
  const stride = w.isMoving ? Math.sin(w.walkPhase * 1.4) : 0;
  const legA = Math.round(stride * 2.2);
  const bob = w.isMoving ? Math.round(-Math.abs(Math.sin(w.walkPhase * 1.4)) * 1.1) : Math.round(Math.sin(animTime * 2.2) > 0.7 ? -1 : 0);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (w.smokeTimer > 0) {
    ctx.globalAlpha = Math.max(0.25, 1 - w.smokeTimer * 1.2);
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(15,8,20,0.34)';
  ctx.fillRect(-6, -1, 12, 4);

  // Dark violet aura when empowered after killing a Hero!
  if (w.empowered && !w.disguised) {
    const pulse = 0.24 + Math.sin(animTime * 6) * 0.08;
    ctx.fillStyle = `rgba(168, 85, 247, ${pulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, -10, 15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legs
  ctx.fillStyle = '#24161a';
  ctx.fillRect(-3, -5 + Math.max(0, legA), 2, 5);
  ctx.fillRect(1, -5 + Math.max(0, -legA), 2, 5);

  if (w.disguised) {
    // Normal villager disguise!
    ctx.fillStyle = '#241612';
    ctx.fillRect(-5, -14 + bob, 10, 10);
    ctx.fillStyle = '#4c7a5f'; // ordinary green-sage tunic
    ctx.fillRect(-4, -13 + bob, 8, 8);
    ctx.fillStyle = '#e8c4a0'; // warm skin
    ctx.fillRect(-3, -20 + bob, 6, 7);
    ctx.fillStyle = '#4a3022'; // brown hair
    ctx.fillRect(-4, -22 + bob, 8, 4);
    ctx.fillStyle = '#1e1612';
    ctx.fillRect(-2, -18 + bob, 1, 1);
    ctx.fillRect(1, -18 + bob, 1, 1);
  } else {
    // True Cursed Witch appearance: plum cloak, lavender skin, glowing violet eyes, pointed hat
    const robeMain = isElder ? '#4a3b52' : '#3c1e4a';
    const robeTrim = isElder ? '#a393ad' : '#9c4dc9';
    ctx.fillStyle = '#1b0f21';
    ctx.fillRect(-6, -15 + bob, 12, 11);
    ctx.fillStyle = robeMain;
    ctx.fillRect(-5, -14 + bob, 10, 9);
    ctx.fillStyle = robeTrim;
    ctx.fillRect(-1, -14 + bob, 2, 9);
    ctx.fillRect(-5, -6 + bob, 10, 1);

    // Pale lavender face
    ctx.fillStyle = '#1b0f21';
    ctx.fillRect(-4, -21 + bob, 8, 7);
    ctx.fillStyle = isElder ? '#cfc1d4' : '#d6c3df';
    ctx.fillRect(-3, -20 + bob, 6, 5);
    // Glowing violet eyes
    ctx.fillStyle = w.empowered ? '#ff6bff' : isElder ? '#c9a6f0' : '#b74dff';
    ctx.fillRect(-2, -18 + bob, 1, 1);
    ctx.fillRect(1, -18 + bob, 1, 1);

    if (!isChild) {
      // Iconic wide-brimmed pointed witch hat
      ctx.fillStyle = '#1b0f21';
      ctx.fillRect(-8, -22 + bob, 16, 3);
      ctx.fillStyle = '#2d1638';
      ctx.fillRect(-7, -21 + bob, 14, 2);
      ctx.fillRect(-4, -25 + bob, 8, 4);
      ctx.fillRect(-2, -28 + bob, 5, 3);
      ctx.fillRect(0, -30 + bob, 3, 2);
      // Amethyst hat band
      ctx.fillStyle = isElder ? '#d8b4fe' : '#a855f7';
      ctx.fillRect(-4, -23 + bob, 8, 1);
    } else {
      // Child witch small dark hood
      ctx.fillStyle = '#2d1638';
      ctx.fillRect(-4, -22 + bob, 8, 3);
    }

    // Throwing potion arm animation!
    if (w.throwAnimTimer > 0) {
      const p = 1 - Math.max(0, Math.min(1, w.throwAnimTimer / 0.45));
      const armDir = w.facing === 'left' ? -1 : 1;
      const armY = -17 + bob - Math.round(Math.sin(p * Math.PI) * 5);
      ctx.fillStyle = '#d6c3df';
      ctx.fillRect(armDir * 5, armY, 2, 4);
      // Glowing violet/green flask raised in hand
      ctx.fillStyle = w.empowered ? '#ff55ff' : '#a855f7';
      ctx.fillRect(armDir * 6 - 1, armY - 3, 4, 4);
      ctx.fillStyle = '#7dffb3';
      ctx.fillRect(armDir * 6, armY - 2, 2, 2);
    } else if (isElder) {
      // Peaceful elder carries a gnarled wooden herb staff with tiny lantern crystal
      ctx.fillStyle = '#5a3a22';
      ctx.fillRect(6, -19 + bob, 2, 18);
      ctx.fillStyle = '#d8b4fe';
      ctx.fillRect(5, -21 + bob, 4, 3);
    }
  }

  ctx.restore();

  // Compact floating label when near player
  if (showLabel) {
    const label = w.disguised
      ? w.disguiseName
      : w.stage === 'child'
        ? `${w.name} (Anak Penyihir)`
        : w.stage === 'elder'
          ? `${w.name} (Penyihir Sepuh · Dagang)`
          : w.empowered
            ? `${w.name} (Terkutuk Perkasa)`
            : `${w.name} (Penyihir)`;
    ctx.save();
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    const tw = Math.ceil(ctx.measureText(label).width) + 6;
    const ly = y - (isChild ? 26 : 36);
    ctx.fillStyle = 'rgba(18, 10, 22, 0.78)';
    ctx.fillRect(x - Math.floor(tw / 2), ly - 8, tw, 11);
    ctx.fillStyle = w.disguised ? '#e2e8f0' : w.stage === 'elder' ? '#f5d0fe' : w.empowered ? '#ff80ff' : '#c084fc';
    ctx.fillText(label, x, ly);
    ctx.restore();
  }

  // HP bar for damaged adult witch
  if (w.stage === 'adult' && w.hp < w.maxHp && !w.disguised) {
    const bw = 24;
    const bx = x - Math.floor(bw / 2);
    const by = y - 34;
    ctx.fillStyle = '#1b0f21';
    ctx.fillRect(bx, by, bw, 4);
    ctx.fillStyle = w.empowered ? '#ff55ff' : '#a855f7';
    ctx.fillRect(bx + 1, by + 1, Math.max(1, Math.round((bw - 2) * (w.hp / w.maxHp))), 2);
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
    // Ground shadow
    const sx = Math.floor(p.startX + (p.targetX - p.startX) * Math.min(1, p.t));
    const sy = Math.floor(p.startY + (p.targetY - p.startY) * Math.min(1, p.t) + 12);
    ctx.fillStyle = 'rgba(20,8,28,0.28)';
    ctx.fillRect(sx - 3, sy, 6, 2);

    // Spinning glowing potion flask
    ctx.fillStyle = p.kind === 'empower_curse' ? 'rgba(232,121,249,0.45)' : 'rgba(168,85,247,0.38)';
    ctx.beginPath();
    ctx.arc(x, y, 7 + Math.sin(animTime * 18) * 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b0f21';
    ctx.fillRect(x - 3, y - 3, 6, 6);
    ctx.fillStyle = p.kind === 'empower_curse' ? '#ff6bff' : '#a855f7';
    ctx.fillRect(x - 2, y - 2, 4, 4);
    ctx.fillStyle = '#9ef0a9';
    ctx.fillRect(x - 1, y - 4, 2, 2);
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
