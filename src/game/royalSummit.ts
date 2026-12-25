import { TILE_SIZE } from './constants';
import type {
  CivilizationState,
  EcosystemState,
  EmpireState,
  OgreVillageState,
} from './types';

export type RoyalLeaderKind =
  | 'emperor'
  | 'high_elf_king'
  | 'dark_elf_king'
  | 'goblin_king'
  | 'ogre_chief'
  | 'village_leader';

export interface RoyalSummitLeader {
  key: string; // e.g., 'emp:empire', 'elf:<id>', 'gob:<id>', 'ogre:<id>', 'civ:<id>'
  kind: RoyalLeaderKind;
  name: string;
  title: string;
  factionName: string;
  diplomacyScore: number; // -100..100 (Coalition requires > 50)
  allied: boolean;
  hostile: boolean;
  wx: number;
  wy: number;
  accentColor: string;
  greeting: string;
}

/** Royal Summit happens every 10th day (Day 10, 20, 30, 40, ...). */
export function isRoyalSummitDay(day: number): boolean {
  return day >= 10 && day % 10 === 0;
}

interface LeaderDraft extends Omit<RoyalSummitLeader, 'wx' | 'wy'> {
  homeWx: number;
  homeWy: number;
}

function buildLeaderDrafts(
  empire: EmpireState,
  eco?: EcosystemState,
  civ?: CivilizationState,
  ogre?: OgreVillageState
): LeaderDraft[] {
  const cap = empire.locations.find((l) => l.kind === 'capital') ?? empire.locations[0];
  if (!cap) return [];

  const capX = (cap.mapTx + 0.5) * TILE_SIZE;
  const capY = (cap.mapTy + 0.5) * TILE_SIZE + 56;
  const list: LeaderDraft[] = [];

  // 1. Emperor / Imperial Noble
  const emperor = empire.officials.find((o) => o.role === 'emperor');
  const empAllied = empire.empireRelation > 50 && empire.villageStatus !== 'rebellious';
  list.push({
    key: 'emp:empire',
    kind: 'emperor',
    name: emperor?.name ?? 'Kaisar Elaria',
    title: 'Kaisar Kekaisaran',
    factionName: empire.name,
    diplomacyScore: Math.round(empire.empireRelation),
    allied: empAllied,
    hostile: empire.villageStatus === 'rebellious' || empire.empireRelation < 0,
    accentColor: '#eab308',
    homeWx: Math.round(capX),
    homeWy: Math.round(capY),
    greeting: empAllied
      ? 'Salam, sekutu mahkota! Jalur dagang dan koalisi kita makmur.'
      : 'Raih kepercayaan di atas 50 untuk menandatangani koalisi resmi Kekaisaran.',
  });

  // 2. High Elf & Dark Elf Kings
  for (const s of eco?.elfCiv?.settlements ?? []) {
    if (s.abandoned || s.destroyed) continue;
    const isDark = s.faction === 'dark_elf';
    const allied = s.diplomacy === 'allied';
    list.push({
      key: `elf:${s.id}`,
      kind: isDark ? 'dark_elf_king' : 'high_elf_king',
      name: s.leaderName,
      title: s.leaderTitle || (isDark ? 'Raja Dark Elf' : 'Raja High Elf'),
      factionName: s.name,
      diplomacyScore: Math.round(s.relationScore),
      allied,
      hostile: s.diplomacy === 'hostile' || s.diplomacy === 'at_war',
      accentColor: isDark ? '#a855f7' : '#2dd4bf',
      homeWx: Math.round((s.mapTx + 0.5) * TILE_SIZE),
      homeWy: Math.round((s.mapTy + 0.5) * TILE_SIZE + 36),
      greeting: allied
        ? 'Perjanjian kita abadi. Pasukan kami tidak akan mengusik desamu.'
        : isDark
          ? 'Diplomasi di atas 50 akan menghentikan penculikan dan membuka koalisi Dark Elf.'
          : 'Tunjukkan niat baik hingga diplomasi > 50 untuk bersatu dengan High Elf.',
    });
  }

  // 3. Goblin King/Chief
  for (const t of eco?.goblinTribes ?? []) {
    if (t.abandoned || t.destroyed) continue;
    const allied = t.disposition === 'friendly' && t.relationScore > 50;
    list.push({
      key: `gob:${t.id}`,
      kind: 'goblin_king',
      name: t.chiefName,
      title: 'Raja Goblin',
      factionName: t.name,
      diplomacyScore: Math.round(t.relationScore),
      allied,
      hostile: t.disposition === 'aggressive',
      accentColor: '#84cc16',
      homeWx: Math.round((t.mapTx + 0.5) * TILE_SIZE),
      homeWy: Math.round((t.mapTy + 0.5) * TILE_SIZE + 32),
      greeting: allied
        ? 'Klan kami bersekutu! Karavanmu bebas lewat.'
        : 'Buktikan hormatmu (diplomasi > 50), baru kami mau berkoalisi!',
    });
  }

  // 4. Ogre Chief/King
  for (const ov of ogre?.villages ?? []) {
    if (ov.defeated || ov.destroyed) continue;
    const allied = Boolean(!ov.hostileToEmpire && (ov.coalitionActive || ov.playerIsKing));
    list.push({
      key: `ogre:${ov.id}`,
      kind: 'ogre_chief',
      name: ov.chiefName,
      title: 'Kepala Klan Ogre',
      factionName: ov.name,
      diplomacyScore: Math.round(ov.hostileToEmpire ? Math.min(20, ov.morale - 40) : ov.morale),
      allied,
      hostile: ov.hostileToEmpire,
      accentColor: '#ef4444',
      homeWx: Math.round(ov.x),
      homeWy: Math.round(ov.y + 38),
      greeting: allied
        ? 'Klan Ogre berdiri di sampingmu dalam koalisi besi!'
        : 'Kuatkan kepercayaan klan (> 50) untuk membentuk koalisi Ogre.',
    });
  }

  // 5. Neighboring Village Leaders
  for (const cs of civ?.settlements ?? []) {
    const allied = cs.diplomacy === 'allied';
    list.push({
      key: `civ:${cs.id}`,
      kind: 'village_leader',
      name: cs.leader,
      title: `Pemimpin ${cs.name}`,
      factionName: cs.name,
      diplomacyScore: Math.round(cs.relationScore),
      allied,
      hostile: cs.diplomacy === 'hostile' || cs.diplomacy === 'at_war',
      accentColor: '#38bdf8',
      homeWx: Math.round((cs.mapTx + 0.5) * TILE_SIZE),
      homeWy: Math.round((cs.mapTy + 0.5) * TILE_SIZE + 32),
      greeting: allied
        ? `Desa ${cs.name} siap berdagang lewat karavan bersama desamu.`
        : `Tingkatkan diplomasi ${cs.name} hingga > 50 untuk koalisi & perdagangan.`,
    });
  }

  return list;
}

// Well-spaced scenic spots spread organically inside the walled Imperial Capital district (tile offsets from capital center)
const CAPITAL_SUMMIT_SPOTS: [number, number][] = [
  [0, -4.6],    // North Palace promenade
  [-3.8, -4.2], // West courtyard steps
  [3.8, -4.2],  // East courtyard steps
  [-6.8, -0.4], // Market boulevard west
  [-3.2, 1.8],  // Central fountain west
  [3.2, 1.8],   // Central fountain east
  [6.4, 0.4],   // Courthouse avenue
  [-2.6, 6.2],  // Lantern arch south-west
  [2.6, 6.8],   // Sanctuary lawn
  [6.6, 6.4],   // Gazebo garden
  [-6.2, 7.6],  // Harbor square
  [0, 8.6],     // South boulevard gate square
  [-9.6, 0.8],  // Grand bazaar lane
  [9.6, 1.2],   // East barracks edge
];

/** Builds the list of all faction kings & leaders gathered across the Imperial Capital district on Day 10, 20, 30, ... */
export function getRoyalSummitLeaders(
  day: number,
  empire?: EmpireState,
  eco?: EcosystemState,
  civ?: CivilizationState,
  ogre?: OgreVillageState
): RoyalSummitLeader[] {
  if (!isRoyalSummitDay(day) || !empire) return [];
  const cap = empire.locations.find((l) => l.kind === 'capital') ?? empire.locations[0];
  if (!cap) return [];

  const cx = (cap.mapTx + 0.5) * TILE_SIZE;
  const cy = (cap.mapTy + 0.5) * TILE_SIZE;
  const list = buildLeaderDrafts(empire, eco, civ, ogre);

  // Deterministically shuffle spot selection per summit cycle (day 10, 20, 30...) while keeping Emperor near the palace
  const cycle = Math.floor(day / 10);
  const usedSpots = new Set<number>();
  return list.map(({ homeWx: _hx, homeWy: _hy, ...item }, idx) => {
    let spotIdx = 0;
    if (item.kind === 'emperor') {
      spotIdx = 0;
    } else {
      const seed = Math.abs(Math.floor(hashKey(item.key) * 1000) + cycle * 17 + idx * 7);
      spotIdx = 1 + (seed % (CAPITAL_SUMMIT_SPOTS.length - 1));
      let guard = 0;
      while (usedSpots.has(spotIdx) && guard < CAPITAL_SUMMIT_SPOTS.length) {
        spotIdx = 1 + ((spotIdx + 1) % (CAPITAL_SUMMIT_SPOTS.length - 1));
        guard++;
      }
    }
    usedSpots.add(spotIdx);
    const [ox, oy] = CAPITAL_SUMMIT_SPOTS[spotIdx];
    // Gentle deterministic jitter so positions feel alive and natural across the capital
    const jx = (hashKey(`${item.key}_jx_${cycle}`) - 0.5) * 18;
    const jy = (hashKey(`${item.key}_jy_${cycle}`) - 0.5) * 14;
    return {
      ...item,
      wx: Math.round(cx + ox * TILE_SIZE + jx),
      wy: Math.round(cy + oy * TILE_SIZE + jy),
    };
  });
}

/**
 * Returns every faction leader's current live world position:
 * - On Royal Summit days (10, 20, 30, ...): gathered together at the Imperial Capital plaza.
 * - On normal days: standing at their own home village/settlement so players can visit them in person!
 */
export function getWorldLeaderPositions(
  day: number,
  empire?: EmpireState,
  eco?: EcosystemState,
  civ?: CivilizationState,
  ogre?: OgreVillageState
): RoyalSummitLeader[] {
  if (!empire) return [];
  if (isRoyalSummitDay(day)) {
    return getRoyalSummitLeaders(day, empire, eco, civ, ogre);
  }
  return buildLeaderDrafts(empire, eco, civ, ogre).map(({ homeWx, homeWy, ...item }) => ({
    ...item,
    wx: homeWx,
    wy: homeWy,
  }));
}

export type LeaderFacing = 'down' | 'up' | 'left' | 'right';

export interface LeaderMotionState {
  key: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  targetX: number;
  targetY: number;
  vx: number;
  vy: number;
  facing: LeaderFacing;
  walkPhase: number;
  isMoving: boolean;
  idleTimer: number;
  strollTimer: number;
  stuckTimer: number;
  lastCheckX: number;
  lastCheckY: number;
  summitMode: boolean;
  seed: number;
}

function hashKey(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h % 1000) / 1000;
}

function leaderBaseSpeed(kind: RoyalLeaderKind): number {
  switch (kind) {
    case 'ogre_chief':
      return 20;
    case 'emperor':
      return 21;
    case 'goblin_king':
      return 26;
    case 'high_elf_king':
    case 'dark_elf_king':
      return 24.5;
    default:
      return 23.5;
  }
}

/** Finds the closest unblocked world point using a spiral search so leaders never spawn or get trapped in buildings/walls. */
export function findNearestWalkable(
  wx: number,
  wy: number,
  isBlocked: (x: number, y: number) => boolean,
  maxRadius = 112
): { x: number; y: number } {
  if (!isBlocked(wx, wy)) return { x: wx, y: wy };
  for (let r = 8; r <= maxRadius; r += 8) {
    const steps = Math.max(8, Math.round((Math.PI * 2 * r) / 14));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const cx = wx + Math.cos(a) * r;
      const cy = wy + Math.sin(a) * r;
      if (!isBlocked(cx, cy)) return { x: cx, y: cy };
    }
  }
  return { x: wx, y: wy };
}

function pickWalkableWaypoint(
  st: LeaderMotionState,
  radius: number,
  minDist: number,
  isBlocked: (x: number, y: number) => boolean
): { x: number; y: number } | null {
  for (let attempt = 0; attempt < 12; attempt++) {
    const a = Math.random() * Math.PI * 2;
    const d = minDist + Math.random() * Math.max(6, radius - minDist);
    const tx = st.homeX + Math.cos(a) * d;
    const ty = st.homeY + Math.sin(a) * d * 0.85;
    if (!isBlocked(tx, ty)) {
      return { x: tx, y: ty };
    }
  }
  return null;
}

const DETOUR_ANGLES = [0, 0.52, -0.52, 1.05, -1.05, 1.57, -1.57, 2.09, -2.09];

/**
 * Steps smooth, villager-quality patrol & anti-stuck AI for every faction/village leader.
 * Leaders stroll naturally around their safe home plaza (or Imperial Capital on Summit days),
 * avoid walls/buildings/other leaders, rescue themselves if obstructed, and turn to face the player when nearby.
 */
export function stepLeaderAi(
  states: Map<string, LeaderMotionState>,
  leaders: RoyalSummitLeader[],
  dt: number,
  summitMode: boolean,
  playerX: number,
  playerY: number,
  talkingKey: string | null,
  isBlocked: (x: number, y: number) => boolean
): void {
  const safeDt = Math.max(0, Math.min(0.05, dt));
  if (safeDt <= 0) return;

  const activeKeys = new Set<string>();
  for (let i = 0; i < leaders.length; i++) {
    const l = leaders[i];
    activeKeys.add(l.key);
    let st = states.get(l.key);
    if (!st) {
      const safeHome = findNearestWalkable(l.wx, l.wy, isBlocked);
      const seed = hashKey(l.key);
      st = {
        key: l.key,
        x: safeHome.x,
        y: safeHome.y,
        homeX: safeHome.x,
        homeY: safeHome.y,
        targetX: safeHome.x,
        targetY: safeHome.y,
        vx: 0,
        vy: 0,
        facing: 'down',
        walkPhase: seed * Math.PI * 2,
        isMoving: false,
        idleTimer: 0.8 + seed * 2.2,
        strollTimer: 0,
        stuckTimer: 0,
        lastCheckX: safeHome.x,
        lastCheckY: safeHome.y,
        summitMode,
        seed,
      };
      states.set(l.key, st);
    } else if (st.summitMode !== summitMode || Math.hypot(st.homeX - l.wx, st.homeY - l.wy) > 160) {
      // Smoothly relocate anchor when switching between home village and Royal Summit (Day 10/20/30) or if settlement respawned
      const safeHome = findNearestWalkable(l.wx, l.wy, isBlocked);
      st.summitMode = summitMode;
      st.homeX = safeHome.x;
      st.homeY = safeHome.y;
      st.x = safeHome.x;
      st.y = safeHome.y;
      st.targetX = safeHome.x;
      st.targetY = safeHome.y;
      st.vx = 0;
      st.vy = 0;
      st.isMoving = false;
      st.idleTimer = 1.0 + Math.random() * 1.8;
      st.strollTimer = 0;
      st.stuckTimer = 0;
      st.lastCheckX = safeHome.x;
      st.lastCheckY = safeHome.y;
    }
  }

  // Clean up runtime state for destroyed/removed leaders
  for (const k of states.keys()) {
    if (!activeKeys.has(k)) states.delete(k);
  }

  const maxSpeedBase = summitMode ? 0.72 : 1.0;

  for (let i = 0; i < leaders.length; i++) {
    const l = leaders[i];
    const st = states.get(l.key);
    if (!st) continue;

    // Emergency escape if somehow trapped inside a newly built structure/wall
    if (isBlocked(st.x, st.y)) {
      const esc = findNearestWalkable(st.x, st.y, isBlocked, 128);
      st.x = esc.x;
      st.y = esc.y;
      st.lastCheckX = esc.x;
      st.lastCheckY = esc.y;
      st.stuckTimer = 0;
      st.targetX = esc.x;
      st.targetY = esc.y;
    }

    const pDist = Math.hypot(playerX - st.x, playerY - st.y);
    const shouldPauseForPlayer = talkingKey === l.key || pDist <= 42;
    const faceTarget = (tx: number, ty: number) => {
      const dx = tx - st.x;
      const dy = ty - st.y;
      if (Math.abs(dx) > Math.abs(dy) * 0.92) {
        st.facing = dx >= 0 ? 'right' : 'left';
      } else if (Math.abs(dy) > 0.4) {
        st.facing = dy >= 0 ? 'down' : 'up';
      }
    };

    if (shouldPauseForPlayer) {
      // Gently decelerate & turn to greet the player
      st.vx *= Math.max(0, 1 - safeDt * 12);
      st.vy *= Math.max(0, 1 - safeDt * 12);
      if (Math.hypot(st.vx, st.vy) < 1.2) {
        st.vx = 0;
        st.vy = 0;
        st.isMoving = false;
      }
      faceTarget(playerX, playerY);
      st.idleTimer = Math.max(st.idleTimer, 0.9);
      continue;
    }

    const strollRadius = summitMode ? 24 : 84;
    const minStepDist = summitMode ? 10 : 28;
    const targetSpeed = leaderBaseSpeed(l.kind) * maxSpeedBase;

    if (st.idleTimer > 0) {
      st.idleTimer -= safeDt;
      st.vx *= Math.max(0, 1 - safeDt * 10);
      st.vy *= Math.max(0, 1 - safeDt * 10);
      if (Math.hypot(st.vx, st.vy) < 1.0) {
        st.vx = 0;
        st.vy = 0;
        st.isMoving = false;
      }
      if (st.idleTimer <= 0) {
        const wp = pickWalkableWaypoint(st, strollRadius, minStepDist, isBlocked);
        if (wp) {
          st.targetX = wp.x;
          st.targetY = wp.y;
          st.strollTimer = summitMode ? 2.6 + Math.random() * 1.4 : 4.2 + Math.random() * 2.8;
          st.stuckTimer = 0;
          st.lastCheckX = st.x;
          st.lastCheckY = st.y;
        } else {
          st.idleTimer = 1.6 + Math.random() * 1.8;
        }
      }
      continue;
    }

    // Active strolling toward verified waypoint
    const toX = st.targetX - st.x;
    const toY = st.targetY - st.y;
    const dist = Math.hypot(toX, toY);
    st.strollTimer -= safeDt;

    if (dist <= 6 || st.strollTimer <= 0) {
      st.idleTimer = summitMode ? 2.8 + Math.random() * 3.0 : 1.8 + Math.random() * 3.2;
      st.strollTimer = 0;
      st.vx = 0;
      st.vy = 0;
      st.isMoving = false;
      continue;
    }

    let desX = toX / dist;
    let desY = toY / dist;

    // Soft separation from other leaders so they never clip/overlap each other
    for (let j = 0; j < leaders.length; j++) {
      if (i === j) continue;
      const other = states.get(leaders[j].key);
      if (!other) continue;
      const sx = st.x - other.x;
      const sy = st.y - other.y;
      const sd = Math.hypot(sx, sy);
      if (sd > 0.01 && sd < 26) {
        const push = ((26 - sd) / 26) * 0.85;
        desX += (sx / sd) * push;
        desY += (sy / sd) * push;
      }
    }
    const dLen = Math.hypot(desX, desY) || 1;
    desX /= dLen;
    desY /= dLen;

    // Angular detour ray sweep to glide smoothly around buildings, walls, and trees
    const baseAngle = Math.atan2(desY, desX);
    const probeDist = Math.max(8, targetSpeed * 0.35);
    let moveDirX = 0;
    let moveDirY = 0;
    let foundClear = false;
    for (let k = 0; k < DETOUR_ANGLES.length; k++) {
      const a = baseAngle + DETOUR_ANGLES[k];
      const rx = Math.cos(a);
      const ry = Math.sin(a);
      if (!isBlocked(st.x + rx * probeDist, st.y + ry * probeDist)) {
        moveDirX = rx;
        moveDirY = ry;
        foundClear = true;
        break;
      }
    }

    if (!foundClear) {
      // Surrounded temporarily — pick a new waypoint or return home cleanly
      const wp = pickWalkableWaypoint(st, strollRadius, 8, isBlocked);
      if (wp) {
        st.targetX = wp.x;
        st.targetY = wp.y;
      } else {
        st.idleTimer = 1.8;
      }
      st.vx = 0;
      st.vy = 0;
      st.isMoving = false;
      continue;
    }

    // Smooth acceleration/deceleration like real villagers
    const desiredVx = moveDirX * targetSpeed;
    const desiredVy = moveDirY * targetSpeed;
    const accel = Math.min(1, safeDt * 7.5);
    st.vx += (desiredVx - st.vx) * accel;
    st.vy += (desiredVy - st.vy) * accel;

    const nextX = st.x + st.vx * safeDt;
    const nextY = st.y + st.vy * safeDt;
    const prevX = st.x;
    const prevY = st.y;

    // Slide smoothly along walls on independent axes
    if (!isBlocked(nextX, nextY)) {
      st.x = nextX;
      st.y = nextY;
    } else if (!isBlocked(nextX, st.y)) {
      st.x = nextX;
      st.vy *= 0.2;
    } else if (!isBlocked(st.x, nextY)) {
      st.y = nextY;
      st.vx *= 0.2;
    } else {
      st.vx = 0;
      st.vy = 0;
    }

    const actualDist = Math.hypot(st.x - prevX, st.y - prevY);
    const actualSpeed = actualDist / safeDt;
    st.isMoving = actualSpeed > 2.2;
    if (st.isMoving) {
      // Sync leg stride phase to actual ground speed (zero skating/moonwalking!)
      st.walkPhase = (st.walkPhase + actualSpeed * safeDt * 0.28) % (Math.PI * 200);
      if (Math.abs(st.vx) > Math.abs(st.vy) * 0.9) {
        st.facing = st.vx >= 0 ? 'right' : 'left';
      } else if (Math.abs(st.vy) > 0.3) {
        st.facing = st.vy >= 0 ? 'down' : 'up';
      }
    }

    // Anti-stuck watchdog
    st.stuckTimer += safeDt;
    if (st.stuckTimer >= 0.55) {
      const progress = Math.hypot(st.x - st.lastCheckX, st.y - st.lastCheckY);
      if (progress < 3.5) {
        const wp = pickWalkableWaypoint(st, strollRadius, 8, isBlocked);
        if (wp) {
          st.targetX = wp.x;
          st.targetY = wp.y;
          st.strollTimer = 3.2;
        } else {
          const esc = findNearestWalkable(st.homeX, st.homeY, isBlocked);
          st.homeX = esc.x;
          st.homeY = esc.y;
          st.targetX = esc.x;
          st.targetY = esc.y;
          st.idleTimer = 1.5;
        }
      }
      st.lastCheckX = st.x;
      st.lastCheckY = st.y;
      st.stuckTimer = 0;
    }
  }
}

/**
 * Draws a distinct, realistic, villager-smooth animated pixel-art sprite for each royal/village leader:
 * - Full directional facing (down, up, left, right)
 * - Articulated alternating leg stride, boot lift, vertical body bounce & arm swing synchronized to walkPhase
 * - Flowing multi-layer royal cloak billowing behind movement direction
 * - Natural idle breathing, eye blink, and weapon/staff/scroll sway
 * - Soft dynamic shadow & subtle coalition aura
 */
export function drawRoyalLeaderSprite(
  ctx: CanvasRenderingContext2D,
  leader: RoyalSummitLeader,
  rx: number,
  ry: number,
  animTime: number,
  near: boolean,
  motion?: LeaderMotionState
): void {
  const x = Math.round(rx * 2) / 2;
  const y = Math.round(ry * 2) / 2;
  const facing: LeaderFacing = motion?.facing ?? 'down';
  const moving = Boolean(motion?.isMoving);
  const walkPhase = motion?.walkPhase ?? animTime * 2.2;
  const seed = motion?.seed ?? hashKey(leader.key);
  const scale = leader.kind === 'ogre_chief' ? 1.26 : leader.kind === 'goblin_king' ? 0.92 : 1.0;

  // Natural stride & bounce matching villager motion quality
  const stride = moving ? Math.sin(walkPhase) : 0;
  const oppStride = -stride;
  const liftL = moving ? Math.max(0, Math.cos(walkPhase)) * 2.1 : 0;
  const liftR = moving ? Math.max(0, -Math.cos(walkPhase)) * 2.1 : 0;
  const walkBob = moving ? -Math.abs(Math.sin(walkPhase)) * 1.9 : 0;
  const idleBreath = moving ? 0 : Math.sin(animTime * 2.4 + seed * 12) * 0.65;
  const bodyY = Math.round((walkBob + idleBreath) * 10) / 10;

  // Blink naturally every ~4.5 seconds while idle/walking
  const blinkCycle = (animTime + seed * 5.7) % 4.6;
  const isBlinking = blinkCycle > 4.46;

  // Subtle torso lean & flowing cloak lag trailing behind velocity
  const velX = motion?.vx ?? 0;
  const isSide = facing === 'left' || facing === 'right';
  const dirSign = facing === 'left' ? -1 : 1;
  const cloakTrailX = moving ? Math.max(-4.2, Math.min(4.2, -velX * 0.14)) : Math.sin(animTime * 2.8 + seed * 9) * 1.2;
  const cloakRipple = Math.sin(animTime * 4.4 + walkPhase * 0.8 + seed * 6) * (moving ? 2.1 : 1.1);
  const shadowSquish = moving ? 1 - Math.abs(Math.sin(walkPhase)) * 0.1 : 1;

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 9.5 * scale * shadowSquish, 3.8 * scale * shadowSquish, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle footstep dust specks while walking
  if (moving && Math.abs(Math.cos(walkPhase)) > 0.92) {
    ctx.fillStyle = 'rgba(222, 208, 180, 0.48)';
    const dustX = x + (stride > 0 ? -4 : 4) * scale;
    ctx.fillRect(Math.floor(dustX), Math.floor(y + 1), 2, 1.5);
  }

  // Subtle royal aura if allied/coalitioned
  if (leader.allied) {
    const pulse = 0.24 + 0.14 * Math.sin(animTime * 3.8 + seed * 8);
    ctx.strokeStyle = `rgba(250, 204, 21, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 11.5 * scale, 4.9 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Palette per leader kind
  const skin =
    leader.kind === 'goblin_king'
      ? '#65a30d'
      : leader.kind === 'ogre_chief'
        ? '#7f5539'
        : leader.kind === 'dark_elf_king'
          ? '#a78bfa'
          : leader.kind === 'high_elf_king'
            ? '#fde6d2'
            : '#f1c9a5';
  const cloak =
    leader.kind === 'emperor'
      ? '#991b1b'
      : leader.kind === 'high_elf_king'
        ? '#0f766e'
        : leader.kind === 'dark_elf_king'
          ? '#3b0764'
          : leader.kind === 'goblin_king'
            ? '#4d3b22'
            : leader.kind === 'ogre_chief'
              ? '#451a03'
              : '#1e40af';
  const tunic = leader.kind === 'ogre_chief' ? '#57534e' : cloak;
  const trim =
    leader.kind === 'emperor'
      ? '#facc15'
      : leader.kind === 'high_elf_king'
        ? '#a7f3d0'
        : leader.kind === 'dark_elf_king'
          ? '#e879f9'
          : leader.kind === 'goblin_king'
            ? '#bef264'
            : leader.kind === 'ogre_chief'
              ? '#d6d3d1'
              : '#fde047';
  const bootCol = '#292524';

  const drawCloak = (frontLayer: boolean) => {
    ctx.fillStyle = cloak;
    const topW = isSide ? 4.5 : 6;
    const botW = isSide ? 7.5 : 9;
    ctx.beginPath();
    ctx.moveTo(-topW, -18 + bodyY);
    ctx.lineTo(topW, -18 + bodyY);
    ctx.lineTo(botW + cloakTrailX + cloakRipple * 0.6, 0.5 + bodyY * 0.25);
    ctx.lineTo(-botW + cloakTrailX - cloakRipple * 0.3, 0.5 + bodyY * 0.25);
    ctx.closePath();
    ctx.fill();
    if (frontLayer) {
      // Gold/royal emblem visible on back of cloak when facing UP
      ctx.fillStyle = trim;
      ctx.fillRect(-1.5 + cloakTrailX * 0.35, -13 + bodyY, 3, 7);
      ctx.fillRect(-3.5 + cloakTrailX * 0.35, -11 + bodyY, 7, 1.5);
    }
    // Lower cloak trim hem
    ctx.fillStyle = trim;
    ctx.fillRect(-botW + 1 + cloakTrailX * 0.85, -1.2 + bodyY * 0.25, (botW - 1) * 2, 1.5);
  };

  const drawHeldItem = (armX: number, armY: number, tilt: number) => {
    ctx.save();
    ctx.translate(armX, armY);
    ctx.rotate(tilt);
    if (leader.kind === 'emperor') {
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-1, -13, 2, 22);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-2, -16, 4, 3.5);
    } else if (leader.kind === 'high_elf_king') {
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(-1, -15, 2, 24);
      ctx.fillStyle = '#99f6e4';
      ctx.fillRect(-2, -18, 4, 4);
    } else if (leader.kind === 'dark_elf_king') {
      ctx.fillStyle = '#581c87';
      ctx.fillRect(-1, -12, 2, 19);
      ctx.fillStyle = '#f0abfc';
      ctx.fillRect(0, -14, 1.8, 9);
    } else if (leader.kind === 'goblin_king') {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-1, -10, 2, 17);
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(-2, -13, 4, 4);
    } else if (leader.kind === 'ogre_chief') {
      ctx.fillStyle = '#57534e';
      ctx.fillRect(-2, -13, 4, 21);
      ctx.fillStyle = '#a8a29e';
      ctx.fillRect(-3, -15, 6, 5.5);
    } else {
      // Treaty scroll
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(-2, -1, 5, 4);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-2, -1, 5, 1);
    }
    ctx.restore();
  };

  // Back cloak when NOT facing UP
  if (facing !== 'up') {
    drawCloak(false);
  }

  // Animated Legs / Boots
  ctx.fillStyle = bootCol;
  if (isSide) {
    // Side-profile scissor stride!
    const frontX = stride * 4.2;
    const backX = oppStride * 4.2;
    ctx.fillRect(Math.round(backX - 1.8), Math.round(-6 - liftR + bodyY * 0.15), 3.6, 6.2);
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(Math.round(backX - 1.8), Math.round(-0.5 - liftR), 4.4 * dirSign, 1.5);
    ctx.fillStyle = bootCol;
    ctx.fillRect(Math.round(frontX - 1.8), Math.round(-6 - liftL + bodyY * 0.15), 3.6, 6.2);
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(Math.round(frontX - 1.8), Math.round(-0.5 - liftL), 4.4 * dirSign, 1.5);
  } else {
    // Front/back alternating vertical lift & step
    ctx.fillRect(-4.6, Math.round(-5.8 - liftL + stride * 1.1), 3.8, 6.2);
    ctx.fillRect(0.8, Math.round(-5.8 - liftR + oppStride * 1.1), 3.8, 6.2);
  }

  // Slight organic torso lean while walking
  ctx.save();
  if (moving && isSide) {
    ctx.translate(0, -10 + bodyY);
    ctx.rotate(dirSign * 0.065);
    ctx.translate(0, 10 - bodyY);
  }

  // Left arm (swings opposite to left leg)
  if (!isSide) {
    const lArmY = Math.round(-17 + bodyY + oppStride * 1.4);
    ctx.fillStyle = tunic;
    ctx.fillRect(-8.5, lArmY, 3, 7);
    ctx.fillStyle = skin;
    ctx.fillRect(-8.5, lArmY + 6.5, 2.8, 2.5);
  }

  // Armored / regal torso
  const bodyW = isSide ? 8 : 11.5;
  ctx.fillStyle = tunic;
  ctx.fillRect(-bodyW / 2, -18 + bodyY, bodyW, 12.8);
  ctx.fillStyle = trim;
  ctx.fillRect(-bodyW / 2, -9.8 + bodyY, bodyW, 2); // Sash / belt
  if (!isSide && facing === 'down') {
    ctx.fillRect(-1, -18 + bodyY, 2, 10.5); // Center royal stripe
  }

  // Shoulders / Pauldrons
  ctx.fillStyle = trim;
  if (isSide) {
    ctx.fillRect(-4.5, -19 + bodyY, 9, 3.6);
  } else {
    ctx.fillRect(-8, -19 + bodyY, 3.8, 3.8);
    ctx.fillRect(4.2, -19 + bodyY, 3.8, 3.8);
  }

  // Front cloak rendered over torso back when facing UP
  if (facing === 'up') {
    drawCloak(true);
  }

  // Head
  const headShiftX = isSide ? dirSign * 0.6 : 0;
  ctx.fillStyle = skin;
  ctx.fillRect(-4 + headShiftX, -27 + bodyY, 8, 8.2);

  // Pointed ears for Elf / Goblin
  if (leader.kind === 'high_elf_king' || leader.kind === 'dark_elf_king' || leader.kind === 'goblin_king') {
    if (isSide) {
      ctx.fillRect(-dirSign * 4.5 + headShiftX, -24 + bodyY, 3 * -dirSign, 2);
    } else {
      ctx.fillRect(-7, -24 + bodyY, 3, 2);
      ctx.fillRect(4, -24 + bodyY, 3, 2);
    }
  }

  // Eyes (front & side profile, with natural blinking; hidden from behind!)
  if (facing !== 'up') {
    ctx.fillStyle = leader.kind === 'dark_elf_king' ? '#f0abfc' : leader.kind === 'goblin_king' ? '#fef08a' : '#1c1917';
    if (isSide) {
      const ex = facing === 'right' ? 1.5 + headShiftX : -3.2 + headShiftX;
      ctx.fillRect(ex, isBlinking ? -22 + bodyY : -23 + bodyY, 1.6, isBlinking ? 0.8 : 2);
    } else {
      const eyeH = isBlinking ? 0.8 : 2;
      const eyeY = isBlinking ? -22 + bodyY : -23 + bodyY;
      ctx.fillRect(-2.4, eyeY, 1.5, eyeH);
      ctx.fillRect(0.9, eyeY, 1.5, eyeH);
    }
  }

  // Hair / Crown / Horns per leader archetype
  if (leader.kind === 'emperor') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-5 + headShiftX, -30 + bodyY, 10, 3);
    ctx.fillRect(-4 + headShiftX, -32 + bodyY, 2, 2);
    ctx.fillRect(-1 + headShiftX, -33 + bodyY, 2, 3);
    ctx.fillRect(2 + headShiftX, -32 + bodyY, 2, 2);
  } else if (leader.kind === 'high_elf_king') {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-5 + headShiftX, -28.5 + bodyY, 10, 4.2);
    ctx.fillRect(-5.8 + headShiftX, -24.5 + bodyY, 2.2, facing === 'up' ? 11 : 8.5);
    ctx.fillRect(3.6 + headShiftX, -24.5 + bodyY, 2.2, facing === 'up' ? 11 : 8.5);
    ctx.fillStyle = '#2dd4bf';
    ctx.fillRect(-4.2 + headShiftX, -31.2 + bodyY, 8.4, 2);
  } else if (leader.kind === 'dark_elf_king') {
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(-5 + headShiftX, -29 + bodyY, 10, 3.2);
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(-5 + headShiftX, -33.2 + bodyY, 2, 4.2);
    ctx.fillRect(3 + headShiftX, -33.2 + bodyY, 2, 4.2);
  } else if (leader.kind === 'goblin_king') {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-5 + headShiftX, -30 + bodyY, 10, 3);
    ctx.fillRect(-3 + headShiftX, -32 + bodyY, 2, 2);
    ctx.fillRect(1 + headShiftX, -32 + bodyY, 2, 2);
  } else if (leader.kind === 'ogre_chief') {
    ctx.fillStyle = '#f5f5f4';
    ctx.fillRect(-6 + headShiftX, -32.2 + bodyY, 2, 6);
    ctx.fillRect(4 + headShiftX, -32.2 + bodyY, 2, 6);
  } else {
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(-5 + headShiftX, -30 + bodyY, 10, 4);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-5 + headShiftX, -27 + bodyY, 10, 1.5);
  }

  // Right / Weapon arm (swings smoothly with walk stride!)
  const rArmX = isSide ? stride * 2.8 : 6.2;
  const rArmY = Math.round(-16.5 + bodyY + (isSide ? Math.abs(stride) * 0.8 : stride * 1.4));
  ctx.fillStyle = tunic;
  ctx.fillRect(rArmX - 0.5, rArmY, 3, 7);
  ctx.fillStyle = skin;
  ctx.fillRect(rArmX - 0.3, rArmY + 6.5, 2.8, 2.5);
  const itemTilt = moving
    ? stride * 0.16 + (isSide ? dirSign * 0.08 : 0)
    : Math.sin(animTime * 1.9 + seed * 7) * 0.04;
  drawHeldItem(rArmX + 1.2, rArmY + 6.8, itemTilt);

  ctx.restore(); // torso lean
  ctx.restore(); // leader transform

  // Floating status badge when coalition is ready (>50) or near player
  if (near || (!leader.allied && leader.diplomacyScore > 50)) {
    const labelBob = Math.round(Math.sin(animTime * 3.8 + seed * 10) * 1.2);
    ctx.font = 'bold 7px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    const labelY = Math.floor(y - 36 * scale + bodyY + labelBob);
    const label = leader.allied ? `★ ${leader.name}` : leader.diplomacyScore > 50 ? `! ${leader.name}` : leader.name;
    ctx.fillStyle = '#120b09';
    ctx.fillText(label, x + 1, labelY + 1);
    ctx.fillStyle = leader.allied ? '#fde047' : leader.diplomacyScore > 50 ? '#6ee7b7' : '#ffffff';
    ctx.fillText(label, x, labelY);
    if (near) {
      ctx.font = '6px "DM Sans", sans-serif';
      ctx.fillStyle = '#120b09';
      ctx.fillText(`${leader.title} · Diplo ${leader.diplomacyScore}`, x + 1, labelY + 8);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(`${leader.title} · Diplo ${leader.diplomacyScore}`, x, labelY + 7);
    }
  }
}
