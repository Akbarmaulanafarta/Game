import type {
  GhostCommand,
  GhostKind,
  GhostProjectile,
  GhostUnit,
  MagicState,
  Monster,
  SerializedGhostUnit,
} from './types';

export interface GhostGoblinTarget {
  id: number;
  x: number;
  y: number;
  hp: number;
  isRaider: boolean;
  disposition: string;
}

export interface GhostDef {
  kind: GhostKind;
  name: string;
  role: string;
  description: string;
  manaCost: number;
  cooldown: number;
  duration: number;
  maxHp: number;
  defense: number;
  damage: number;
  speed: number;
  range: number;
  attackCooldown: number;
  unlockMagicLevel: number;
  unlockHint: string;
  unlockBookOrArtifact?: string;
  color: string;
  accentColor: string;
}

export const GHOST_ORDER: GhostKind[] = ['soldier', 'archer', 'knight', 'mage'];

export const MAX_GHOSTS_HARD_CAP = 6;
export const MAX_GHOST_PROJECTILES = 18;

export const GHOST_DEFS: Record<GhostKind, GhostDef> = {
  soldier: {
    kind: 'soldier',
    name: 'Ghost Soldier',
    role: 'Melee Vanguard',
    description: 'Spectral sword-bearer that follows you and slashes nearby hostile monsters.',
    manaCost: 22,
    cooldown: 6,
    duration: 55,
    maxHp: 90,
    defense: 6,
    damage: 16,
    speed: 108,
    range: 34,
    attackCooldown: 0.95,
    unlockMagicLevel: 1,
    unlockHint: 'Unlocked at Magic Level 1',
    color: '#6ce8ff',
    accentColor: '#c9f9ff',
  },
  archer: {
    kind: 'archer',
    name: 'Ghost Archer',
    role: 'Ranged Marksman',
    description: 'Fires spectral energy arrows from afar while keeping a safe distance.',
    manaCost: 28,
    cooldown: 9,
    duration: 52,
    maxHp: 68,
    defense: 4,
    damage: 18,
    speed: 100,
    range: 185,
    attackCooldown: 1.25,
    unlockMagicLevel: 2,
    unlockHint: 'Reach Magic Lv.2 or find Rune of Echoes in ruins',
    unlockBookOrArtifact: 'Rune of Echoes',
    color: '#7cffb8',
    accentColor: '#d9ffe8',
  },
  knight: {
    kind: 'knight',
    name: 'Ghost Knight',
    role: 'Armored Guardian',
    description: 'Heavily armored spirit with high HP & defense that intercepts strong foes.',
    manaCost: 40,
    cooldown: 14,
    duration: 65,
    maxHp: 175,
    defense: 14,
    damage: 24,
    speed: 88,
    range: 38,
    attackCooldown: 1.15,
    unlockMagicLevel: 3,
    unlockHint: 'Reach Magic Lv.3 or defeat Ruin Guardian / Ancient Demon',
    unlockBookOrArtifact: 'Oathkeeper Sigil',
    color: '#a8a2ff',
    accentColor: '#e4e0ff',
  },
  mage: {
    kind: 'mage',
    name: 'Ghost Mage',
    role: 'Arcane Area Caster',
    description: 'Launches glowing spirit orbs that strike hostile clusters without harming allies.',
    manaCost: 48,
    cooldown: 18,
    duration: 50,
    maxHp: 78,
    defense: 5,
    damage: 22,
    speed: 94,
    range: 170,
    attackCooldown: 1.6,
    unlockMagicLevel: 4,
    unlockHint: 'Reach Magic Lv.4 or claim Spellbook of the Veil from bosses',
    unlockBookOrArtifact: 'Spellbook of the Veil',
    color: '#d988ff',
    accentColor: '#f5dcff',
  },
};

export function getMaxActiveGhosts(magicLevel: number): number {
  const lv = Math.max(1, Math.floor(magicLevel));
  if (lv <= 1) return 2;
  if (lv === 2) return 3;
  if (lv === 3) return 4;
  if (lv === 4) return 5;
  return MAX_GHOSTS_HARD_CAP;
}

export function xpForMagicLevel(level: number): number {
  return Math.round(70 + Math.pow(Math.max(1, level), 1.45) * 45);
}

export function createInitialMagicState(): MagicState {
  return {
    level: 1,
    xp: 0,
    maxManaBonus: 0,
    unlockedGhosts: ['soldier'],
    runes: [],
    books: [],
    artifacts: [],
    cooldowns: { soldier: 0, archer: 0, knight: 0, mage: 0 },
    globalCooldown: 0,
    command: 'follow',
    defendX: null,
    defendY: null,
    totalSummoned: 0,
    totalKillsByGhosts: 0,
  };
}

export function normalizeMagicState(raw: Partial<MagicState> | undefined): MagicState {
  const base = createInitialMagicState();
  if (!raw || typeof raw !== 'object') return base;

  const level =
    typeof raw.level === 'number' && Number.isFinite(raw.level)
      ? Math.max(1, Math.min(20, Math.floor(raw.level)))
      : 1;
  const xp =
    typeof raw.xp === 'number' && Number.isFinite(raw.xp) ? Math.max(0, Math.floor(raw.xp)) : 0;

  // Validate unlockedGhosts strictly — only valid GhostKind IDs and NEVER grant locked kinds without valid level/artifact!
  const validArtifacts = Array.isArray(raw.artifacts)
    ? raw.artifacts.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 64).slice(0, 24)
    : [];
  const validBooks = Array.isArray(raw.books)
    ? raw.books.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 64).slice(0, 24)
    : [];
  const validRunes = Array.isArray(raw.runes)
    ? raw.runes.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 64).slice(0, 24)
    : [];

  const unlockedSet = new Set<GhostKind>(['soldier']);
  if (Array.isArray(raw.unlockedGhosts)) {
    for (const g of raw.unlockedGhosts) {
      if (!GHOST_ORDER.includes(g)) continue;
      const def = GHOST_DEFS[g];
      const hasRelic =
        def.unlockBookOrArtifact &&
        (validArtifacts.includes(def.unlockBookOrArtifact) ||
          validBooks.includes(def.unlockBookOrArtifact) ||
          validRunes.includes(def.unlockBookOrArtifact));
      if (level >= def.unlockMagicLevel || hasRelic) {
        unlockedSet.add(g);
      }
    }
  }

  const rawCd = raw.cooldowns && typeof raw.cooldowns === 'object' ? raw.cooldowns : ({} as Record<GhostKind, number>);
  const safeCd = (k: GhostKind) => {
    const v = rawCd[k];
    return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(GHOST_DEFS[k].cooldown, v)) : 0;
  };

  const cmd: GhostCommand =
    raw.command === 'follow' || raw.command === 'defend' || raw.command === 'attack' ? raw.command : 'follow';

  return {
    level,
    xp,
    maxManaBonus:
      typeof raw.maxManaBonus === 'number' && Number.isFinite(raw.maxManaBonus)
        ? Math.max(0, Math.min(180, Math.floor(raw.maxManaBonus)))
        : (level - 1) * 15,
    unlockedGhosts: GHOST_ORDER.filter((k) => unlockedSet.has(k)),
    runes: validRunes,
    books: validBooks,
    artifacts: validArtifacts,
    cooldowns: {
      soldier: safeCd('soldier'),
      archer: safeCd('archer'),
      knight: safeCd('knight'),
      mage: safeCd('mage'),
    },
    globalCooldown:
      typeof raw.globalCooldown === 'number' && Number.isFinite(raw.globalCooldown)
        ? Math.max(0, Math.min(5, raw.globalCooldown))
        : 0,
    command: cmd,
    defendX: typeof raw.defendX === 'number' && Number.isFinite(raw.defendX) ? raw.defendX : null,
    defendY: typeof raw.defendY === 'number' && Number.isFinite(raw.defendY) ? raw.defendY : null,
    totalSummoned:
      typeof raw.totalSummoned === 'number' && Number.isFinite(raw.totalSummoned)
        ? Math.max(0, Math.floor(raw.totalSummoned))
        : 0,
    totalKillsByGhosts:
      typeof raw.totalKillsByGhosts === 'number' && Number.isFinite(raw.totalKillsByGhosts)
        ? Math.max(0, Math.floor(raw.totalKillsByGhosts))
        : 0,
  };
}

export function serializeGhosts(ghosts: GhostUnit[]): SerializedGhostUnit[] {
  const out: SerializedGhostUnit[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < ghosts.length; i++) {
    const g = ghosts[i];
    if (!g || !g.active || g.hp <= 0 || g.remainingDuration <= 0 || seen.has(g.id)) continue;
    seen.add(g.id);
    out.push({
      id: g.id,
      kind: g.kind,
      x: Math.round(g.x * 10) / 10,
      y: Math.round(g.y * 10) / 10,
      hp: Math.round(g.hp),
      maxHp: g.maxHp,
      defense: g.defense,
      damage: g.damage,
      range: g.range,
      dir: g.dir,
      remainingDuration: Math.round(g.remainingDuration * 10) / 10,
      maxDuration: g.maxDuration,
      command: g.command,
      defendX: Math.round(g.defendX),
      defendY: Math.round(g.defendY),
    });
    if (out.length >= MAX_GHOSTS_HARD_CAP) break;
  }
  return out;
}

export function normalizeActiveGhosts(raw: unknown, maxActive: number): SerializedGhostUnit[] {
  if (!Array.isArray(raw)) return [];
  const out: SerializedGhostUnit[] = [];
  const seen = new Set<string>();
  const cap = Math.min(MAX_GHOSTS_HARD_CAP, Math.max(1, maxActive));

  for (const g of raw) {
    if (!g || typeof g !== 'object') continue;
    const item = g as Partial<SerializedGhostUnit>;
    if (typeof item.id !== 'string' || !item.id || seen.has(item.id)) continue;
    if (!item.kind || !GHOST_ORDER.includes(item.kind)) continue;
    if (typeof item.remainingDuration !== 'number' || !Number.isFinite(item.remainingDuration) || item.remainingDuration <= 0) {
      continue; // Expired ghosts are cleanly pruned on load
    }
    if (typeof item.hp !== 'number' || !Number.isFinite(item.hp) || item.hp <= 0) continue;
    if (typeof item.x !== 'number' || !Number.isFinite(item.x) || typeof item.y !== 'number' || !Number.isFinite(item.y)) {
      continue;
    }
    const def = GHOST_DEFS[item.kind];
    seen.add(item.id);
    const maxHp = Math.max(def.maxHp, Math.min(400, Math.round(item.maxHp ?? def.maxHp)));
    const maxDuration = Math.max(10, Math.min(180, Math.round(item.maxDuration ?? def.duration)));
    out.push({
      id: item.id,
      kind: item.kind,
      x: item.x,
      y: item.y,
      hp: Math.max(1, Math.min(maxHp, Math.round(item.hp))),
      maxHp,
      defense: Math.max(0, Math.min(40, Math.round(item.defense ?? def.defense))),
      damage: Math.max(4, Math.min(120, Math.round(item.damage ?? def.damage))),
      range: def.range,
      dir: item.dir ?? 'down',
      remainingDuration: Math.min(maxDuration, item.remainingDuration),
      maxDuration,
      command: item.command === 'follow' || item.command === 'defend' || item.command === 'attack' ? item.command : 'follow',
      defendX: typeof item.defendX === 'number' && Number.isFinite(item.defendX) ? item.defendX : item.x,
      defendY: typeof item.defendY === 'number' && Number.isFinite(item.defendY) ? item.defendY : item.y,
    });
    if (out.length >= cap) break;
  }
  return out;
}

export function hydrateGhostUnits(serialized: SerializedGhostUnit[]): GhostUnit[] {
  return serialized.map((s) => ({
    ...s,
    vx: 0,
    vy: 0,
    attackCooldown: 0.4,
    hurtTimer: 0,
    animTime: Math.random() * 6,
    targetMonsterId: null,
    targetGoblinId: null,
    aiTimer: 0.1 + Math.random() * 0.25,
    summonAnimTimer: 0,
    active: true,
  }));
}

export function createGhostUnit(
  kind: GhostKind,
  x: number,
  y: number,
  magicLevel: number,
  command: GhostCommand,
  defendX: number,
  defendY: number
): GhostUnit {
  const def = GHOST_DEFS[kind];
  const scale = 1 + Math.max(0, magicLevel - 1) * 0.08;
  const maxHp = Math.round(def.maxHp * scale);
  const damage = Math.round(def.damage * scale);
  return {
    id: `ghost_${Date.now()}_${Math.floor(Math.random() * 99999)}`,
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: maxHp,
    maxHp,
    defense: def.defense + Math.floor((magicLevel - 1) * 0.8),
    damage,
    range: def.range,
    attackCooldown: 0.35,
    hurtTimer: 0,
    animTime: Math.random() * 3,
    dir: 'down',
    remainingDuration: def.duration,
    maxDuration: def.duration,
    command,
    defendX,
    defendY,
    targetMonsterId: null,
    targetGoblinId: null,
    aiTimer: 0.12,
    summonAnimTimer: 0.55,
    active: true,
  };
}

export function grantMagicXp(
  magic: MagicState,
  amount: number
): { leveledUp: boolean; newUnlocks: GhostKind[] } {
  if (amount <= 0) return { leveledUp: false, newUnlocks: [] };
  magic.xp += Math.round(amount);
  let leveledUp = false;
  const newUnlocks: GhostKind[] = [];

  while (magic.level < 20 && magic.xp >= xpForMagicLevel(magic.level)) {
    magic.xp -= xpForMagicLevel(magic.level);
    magic.level += 1;
    magic.maxManaBonus = (magic.level - 1) * 15;
    leveledUp = true;
    for (const k of GHOST_ORDER) {
      if (magic.level >= GHOST_DEFS[k].unlockMagicLevel && !magic.unlockedGhosts.includes(k)) {
        magic.unlockedGhosts.push(k);
        newUnlocks.push(k);
      }
    }
  }
  return { leveledUp, newUnlocks };
}

export interface GhostStalkerTarget {
  x: number;
  y: number;
  hp: number;
  active: boolean;
}

export interface GhostElfTarget {
  id: number;
  x: number;
  y: number;
  hp: number;
  isRaider: boolean;
  hostile: boolean;
}

export interface GhostDragonTarget {
  id: string;
  x: number;
  y: number;
  hp: number;
  state: string;
}

export interface GhostStepCallbacks<
  TGoblin extends GhostGoblinTarget = GhostGoblinTarget,
  TElf extends GhostElfTarget = GhostElfTarget,
  TDragon extends GhostDragonTarget = GhostDragonTarget,
> {
  onMeleeHitMonster: (m: Monster, dmg: number, gx: number, gy: number, ghost: GhostUnit) => void;
  onMeleeHitGoblin: (g: TGoblin, dmg: number, gx: number, gy: number, ghost: GhostUnit) => void;
  onMeleeHitStalker?: (dmg: number, gx: number, gy: number, ghost: GhostUnit) => void;
  onMeleeHitElf?: (e: TElf, dmg: number, gx: number, gy: number, ghost: GhostUnit) => void;
  onMeleeHitDragon?: (d: TDragon, dmg: number, gx: number, gy: number, ghost: GhostUnit) => void;
  onSpawnProjectile: (proj: GhostProjectile) => void;
  onGhostDespawn: (ghost: GhostUnit, reason: 'expired' | 'defeated') => void;
  onAttackSound: (kind: GhostKind) => void;
}

export interface GhostExtraThreats<
  TElf extends GhostElfTarget = GhostElfTarget,
  TDragon extends GhostDragonTarget = GhostDragonTarget,
> {
  stalker?: GhostStalkerTarget | null;
  elves?: TElf[];
  dragons?: TDragon[];
  lastAttackerMonsterId?: number | null;
  lastAttackerStalker?: boolean;
  lastAttackerGoblinId?: number | null;
  lastAttackerElfId?: number | null;
}

const HIGH_PRIORITY_MONSTERS = new Set<Monster['kind']>([
  'shadow_beast',
  'wendigo',
  'banshee',
  'ancient_demon',
  'ghoul',
  'ruin_guardian',
  'forest_wolf',
  'bear',
]);

/**
 * Fixed Hostile-Only Ghost Army AI stepper.
 * - Detects ALL hostile threats: Monsters, Shadow/Black Shadow (Stalker), Shadow Beast,
 *   Mythic threats, hostile/raider Goblins, hostile Dark Elf raiders, and attacking Dragons.
 * - Prioritizes threats currently attacking the player or closest high-danger enemies.
 * - Uses a leash radius so ghosts ALWAYS return to protect the player if an enemy moves too far.
 * - NEVER targets Villagers, merchants, imperial citizens, passive animals, or friendly/neutral NPCs.
 */
export function stepGhostArmy<
  TGoblin extends GhostGoblinTarget,
  TElf extends GhostElfTarget = GhostElfTarget,
  TDragon extends GhostDragonTarget = GhostDragonTarget,
>(
  ghosts: GhostUnit[],
  dt: number,
  playerX: number,
  playerY: number,
  monsters: Monster[],
  goblins: TGoblin[],
  cb: GhostStepCallbacks<TGoblin, TElf, TDragon>,
  extra?: GhostExtraThreats<TElf, TDragon>
): void {
  const MAX_SEARCH_DIST_SQ = 340 * 340;
  const MAX_LEASH_DIST_SQ = 390 * 390;
  const TELEPORT_DIST_SQ = 560 * 560;
  const stalker = extra?.stalker && extra.stalker.active && extra.stalker.hp > 0 ? extra.stalker : null;
  const elves = extra?.elves ?? [];
  const dragons = extra?.dragons ?? [];

  for (let i = ghosts.length - 1; i >= 0; i--) {
    const g = ghosts[i];
    if (!g.active) {
      ghosts.splice(i, 1);
      continue;
    }

    const def = GHOST_DEFS[g.kind];
    g.remainingDuration -= dt;
    g.animTime += dt * 4.5;
    if (g.summonAnimTimer > 0) g.summonAnimTimer = Math.max(0, g.summonAnimTimer - dt);
    if (g.hurtTimer > 0) g.hurtTimer = Math.max(0, g.hurtTimer - dt);
    if (g.attackCooldown > 0) g.attackCooldown = Math.max(0, g.attackCooldown - dt);

    if (g.remainingDuration <= 0) {
      g.active = false;
      ghosts.splice(i, 1);
      cb.onGhostDespawn(g, 'expired');
      continue;
    }
    if (g.hp <= 0) {
      g.active = false;
      ghosts.splice(i, 1);
      cb.onGhostDespawn(g, 'defeated');
      continue;
    }

    const anchorX = g.command === 'defend' ? g.defendX : playerX;
    const anchorY = g.command === 'defend' ? g.defendY : playerY;

    // Clear target & softly recall if player moved very far in follow/attack mode
    const adx = anchorX - g.x;
    const ady = anchorY - g.y;
    const anchorDistSq = adx * adx + ady * ady;
    if (g.command !== 'defend' && anchorDistSq > TELEPORT_DIST_SQ) {
      g.x = playerX + Math.cos(i * 1.4) * 34;
      g.y = playerY + Math.sin(i * 1.4) * 34;
      g.targetMonsterId = null;
      g.targetGoblinId = null;
      g.targetStalker = false;
      g.targetElfId = null;
      g.targetDragonId = null;
    }

    // Periodic threat-prioritized target acquisition
    g.aiTimer -= dt;
    if (g.aiTimer <= 0) {
      g.aiTimer = 0.25 + Math.random() * 0.14;
      const searchX = g.command === 'attack' ? g.x : anchorX;
      const searchY = g.command === 'attack' ? g.y : anchorY;
      const maxDistSq = g.command === 'defend' ? 250 * 250 : MAX_SEARCH_DIST_SQ;

      let bestScore = Infinity;
      let bestMonId: number | null = null;
      let bestGobId: number | null = null;
      let bestStalker = false;
      let bestElfId: number | null = null;
      let bestDragonId: string | null = null;

      const clearBest = () => {
        bestMonId = null;
        bestGobId = null;
        bestStalker = false;
        bestElfId = null;
        bestDragonId = null;
      };

      // 1. Check Stalker (Shadow / Black Shadow entity) — highest threat priority!
      if (stalker) {
        const dx = stalker.x - searchX;
        const dy = stalker.y - searchY;
        const dSq = dx * dx + dy * dy;
        if (dSq <= maxDistSq) {
          const score = Math.sqrt(dSq) - (extra?.lastAttackerStalker ? 160 : 105);
          if (score < bestScore) {
            bestScore = score;
            clearBest();
            bestStalker = true;
          }
        }
      }

      // 2. Hostile Monsters (prioritize aggro monsters, shadows, mythics & last attacker)
      for (let mi = 0; mi < monsters.length; mi++) {
        const m = monsters[mi];
        if (!m || m.hp <= 0) continue;
        const dx = m.x - searchX;
        const dy = m.y - searchY;
        const dSq = dx * dx + dy * dy;
        if (dSq > maxDistSq) continue;
        const dist = Math.sqrt(dSq);
        let priorityBonus = 0;
        if (extra?.lastAttackerMonsterId === m.id) priorityBonus += 150;
        if (m.aggro) priorityBonus += 85;
        if (HIGH_PRIORITY_MONSTERS.has(m.kind)) priorityBonus += 55;
        const score = dist - priorityBonus;
        if (score < bestScore) {
          bestScore = score;
          clearBest();
          bestMonId = m.id;
        }
      }

      // 3. Raider / Aggressive Goblins ONLY (strictly ignore friendly/neutral)
      for (let gi = 0; gi < goblins.length; gi++) {
        const gb = goblins[gi];
        if (!gb || gb.hp <= 0 || (!gb.isRaider && gb.disposition !== 'aggressive')) continue;
        const dx = gb.x - searchX;
        const dy = gb.y - searchY;
        const dSq = dx * dx + dy * dy;
        if (dSq > maxDistSq) continue;
        const score = Math.sqrt(dSq) - (extra?.lastAttackerGoblinId === gb.id ? 140 : gb.isRaider ? 80 : 35);
        if (score < bestScore) {
          bestScore = score;
          clearBest();
          bestGobId = gb.id;
        }
      }

      // 4. Hostile Dark Elf Raiders ONLY (strictly ignore High Elf & peaceful Elves)
      for (let ei = 0; ei < elves.length; ei++) {
        const e = elves[ei];
        if (!e || e.hp <= 0 || (!e.isRaider && !e.hostile)) continue;
        const dx = e.x - searchX;
        const dy = e.y - searchY;
        const dSq = dx * dx + dy * dy;
        if (dSq > maxDistSq) continue;
        const score = Math.sqrt(dSq) - (extra?.lastAttackerElfId === e.id ? 140 : e.isRaider ? 85 : 40);
        if (score < bestScore) {
          bestScore = score;
          clearBest();
          bestElfId = e.id;
        }
      }

      // 5. Attacking Dragons within reach
      for (let di = 0; di < dragons.length; di++) {
        const d = dragons[di];
        if (!d || d.hp <= 0 || d.state !== 'attacking') continue;
        const dx = d.x - searchX;
        const dy = d.y - searchY;
        const dSq = dx * dx + dy * dy;
        if (dSq > maxDistSq) continue;
        const score = Math.sqrt(dSq) - 95;
        if (score < bestScore) {
          bestScore = score;
          clearBest();
          bestDragonId = d.id;
        }
      }

      g.targetMonsterId = bestMonId;
      g.targetGoblinId = bestGobId;
      g.targetStalker = bestStalker;
      g.targetElfId = bestElfId;
      g.targetDragonId = bestDragonId;
    }

    // Resolve live target & apply leash check so ghosts return if enemy flees too far
    let targetX = 0;
    let targetY = 0;
    let targetMon: Monster | null = null;
    let targetGob: TGoblin | null = null;
    let targetElf: TElf | null = null;
    let targetDragon: TDragon | null = null;
    let targetIsStalker = false;

    const withinLeash = (tx: number, ty: number) => {
      if (g.command === 'attack') return true;
      const dx = tx - anchorX;
      const dy = ty - anchorY;
      return dx * dx + dy * dy <= MAX_LEASH_DIST_SQ;
    };

    if (g.targetStalker && stalker && withinLeash(stalker.x, stalker.y)) {
      targetIsStalker = true;
    } else {
      g.targetStalker = false;
    }

    if (!targetIsStalker && g.targetMonsterId !== null) {
      for (let mi = 0; mi < monsters.length; mi++) {
        const m = monsters[mi];
        if (m && m.id === g.targetMonsterId && m.hp > 0 && withinLeash(m.x, m.y)) {
          targetMon = m;
          break;
        }
      }
      if (!targetMon) g.targetMonsterId = null;
    }
    if (!targetIsStalker && !targetMon && g.targetGoblinId !== null) {
      for (let gi = 0; gi < goblins.length; gi++) {
        const gb = goblins[gi];
        if (gb && gb.id === g.targetGoblinId && gb.hp > 0 && (gb.isRaider || gb.disposition === 'aggressive') && withinLeash(gb.x, gb.y)) {
          targetGob = gb;
          break;
        }
      }
      if (!targetGob) g.targetGoblinId = null;
    }
    if (!targetIsStalker && !targetMon && !targetGob && g.targetElfId != null) {
      for (let ei = 0; ei < elves.length; ei++) {
        const e = elves[ei];
        if (e && e.id === g.targetElfId && e.hp > 0 && (e.isRaider || e.hostile) && withinLeash(e.x, e.y)) {
          targetElf = e;
          break;
        }
      }
      if (!targetElf) g.targetElfId = null;
    }
    if (!targetIsStalker && !targetMon && !targetGob && !targetElf && g.targetDragonId) {
      for (let di = 0; di < dragons.length; di++) {
        const d = dragons[di];
        if (d && d.id === g.targetDragonId && d.hp > 0 && d.state === 'attacking' && withinLeash(d.x, d.y)) {
          targetDragon = d;
          break;
        }
      }
      if (!targetDragon) g.targetDragonId = null;
    }

    const hasTarget = Boolean(targetIsStalker || targetMon || targetGob || targetElf || targetDragon);
    if (hasTarget) {
      targetX = targetIsStalker
        ? stalker!.x
        : targetMon
          ? targetMon.x
          : targetGob
            ? targetGob.x
            : targetElf
              ? targetElf.x
              : targetDragon!.x;
      targetY = targetIsStalker
        ? stalker!.y
        : targetMon
          ? targetMon.y
          : targetGob
            ? targetGob.y
            : targetElf
              ? targetElf.y
              : targetDragon!.y;
      const dx = targetX - g.x;
      const dy = targetY - g.y;
      const dist = Math.hypot(dx, dy) || 1;
      g.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';

      // Ranged units (archer & mage) keep safe spacing
      const isRanged = g.kind === 'archer' || g.kind === 'mage';
      if (dist > g.range) {
        g.vx = (dx / dist) * def.speed;
        g.vy = (dy / dist) * def.speed;
      } else if (isRanged && dist < 74) {
        g.vx = -(dx / dist) * def.speed * 0.72;
        g.vy = -(dy / dist) * def.speed * 0.72;
      } else {
        g.vx = 0;
        g.vy = 0;
      }

      if (dist <= g.range + 12 && g.attackCooldown <= 0) {
        g.attackCooldown = def.attackCooldown;
        cb.onAttackSound(g.kind);
        if (isRanged) {
          const speed = g.kind === 'archer' ? 290 : 215;
          cb.onSpawnProjectile({
            x: g.x,
            y: g.y - 10,
            vx: (dx / dist) * speed,
            vy: (dy / dist) * speed,
            damage: g.damage,
            color: g.kind === 'archer' ? '#7cffb8' : '#df8aff',
            radius: g.kind === 'archer' ? 3.5 : 5.5,
            aoeRadius: g.kind === 'mage' ? 48 : 0,
            life: g.kind === 'archer' ? 0.9 : 1.1,
            maxLife: g.kind === 'archer' ? 0.9 : 1.1,
            kind: g.kind === 'archer' ? 'arrow' : 'orb',
          });
        } else if (targetIsStalker && cb.onMeleeHitStalker) {
          cb.onMeleeHitStalker(g.damage, g.x, g.y, g);
        } else if (targetMon) {
          cb.onMeleeHitMonster(targetMon, g.damage, g.x, g.y, g);
        } else if (targetGob) {
          cb.onMeleeHitGoblin(targetGob, g.damage, g.x, g.y, g);
        } else if (targetElf && cb.onMeleeHitElf) {
          cb.onMeleeHitElf(targetElf, g.damage, g.x, g.y, g);
        } else if (targetDragon && cb.onMeleeHitDragon) {
          cb.onMeleeHitDragon(targetDragon, g.damage, g.x, g.y, g);
        }
      }
    } else {
      // Formation orbit around player (or defend anchor)
      const angle = (i / Math.max(1, ghosts.length)) * Math.PI * 2 + g.animTime * 0.08;
      const radius = g.command === 'defend' ? 28 : 40;
      const desiredX = anchorX + Math.cos(angle) * radius;
      const desiredY = anchorY + Math.sin(angle) * radius;
      const dx = desiredX - g.x;
      const dy = desiredY - g.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        const sp = Math.min(def.speed, Math.max(30, dist * 2.5));
        g.vx = (dx / dist) * sp;
        g.vy = (dy / dist) * sp;
        g.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      } else {
        g.vx = 0;
        g.vy = 0;
      }
    }

    g.x += g.vx * dt;
    g.y += g.vy * dt;
  }
}

export function drawGhostSprite(
  ctx: CanvasRenderingContext2D,
  g: GhostUnit,
  sx: number,
  sy: number,
  worldTime: number,
  lowFx: boolean
): void {
  const def = GHOST_DEFS[g.kind];
  const bob = Math.sin(worldTime * 4.2 + g.animTime) * 3;
  const x = Math.round(sx);
  const y = Math.round(sy + bob);

  // Fade near end of duration or spawn in smoothly
  const expireAlpha = g.remainingDuration < 5 ? Math.max(0.25, g.remainingDuration / 5) : 1;
  const baseAlpha = g.hurtTimer > 0 ? 1 : 0.82 * expireAlpha;

  ctx.save();

  // Summoning spectral circle animation
  if (g.summonAnimTimer > 0) {
    const p = 1 - g.summonAnimTimer / 0.55;
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = Math.max(0, (1 - p) * 0.9);
    ctx.beginPath();
    ctx.ellipse(x, Math.round(sy + 4), 10 + p * 22, 5 + p * 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Soft spectral ground glow (skipped when lowFx)
  if (!lowFx) {
    ctx.globalAlpha = 0.28 * expireAlpha;
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.ellipse(x, Math.round(sy + 5), g.kind === 'knight' ? 14 : 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = baseAlpha;
  const bodyColor = g.hurtTimer > 0 ? '#ffffff' : def.color;
  const trimColor = g.hurtTimer > 0 ? '#ffe6e6' : def.accentColor;

  // Spectral tattered cloak / tail
  ctx.fillStyle = bodyColor;
  const tailW = g.kind === 'knight' ? 18 : 14;
  ctx.fillRect(x - tailW / 2, y - 14, tailW, 14);
  ctx.fillRect(x - tailW / 2 + 2, y, 4, 4);
  ctx.fillRect(x + tailW / 2 - 6, y - 1, 4, 5);
  ctx.fillRect(x - 2, y + 1, 4, 4);

  // Armor / shoulders / robe trim
  if (g.kind === 'knight') {
    ctx.fillStyle = trimColor;
    ctx.fillRect(x - 11, y - 15, 22, 5);
    ctx.fillRect(x - 7, y - 24, 14, 10);
    // Shield
    ctx.fillStyle = '#3d338a';
    ctx.fillRect(x - 14, y - 13, 6, 12);
    ctx.fillStyle = trimColor;
    ctx.fillRect(x - 13, y - 12, 4, 10);
    // Plume
    ctx.fillStyle = '#d4b8ff';
    ctx.fillRect(x - 2, y - 29, 4, 5);
  } else if (g.kind === 'mage') {
    // Pointed spectral hood
    ctx.fillStyle = bodyColor;
    ctx.fillRect(x - 6, y - 24, 12, 10);
    ctx.fillStyle = trimColor;
    ctx.fillRect(x - 7, y - 25, 14, 3);
    ctx.fillRect(x - 4, y - 29, 8, 4);
    ctx.fillRect(x - 2, y - 32, 4, 3);
    // Floating staff + orb
    ctx.fillStyle = '#5f3b8c';
    ctx.fillRect(x + 9, y - 22, 2, 20);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 8, y - 25, 4, 4);
  } else if (g.kind === 'archer') {
    ctx.fillStyle = bodyColor;
    ctx.fillRect(x - 5, y - 23, 10, 9);
    ctx.fillStyle = trimColor;
    ctx.fillRect(x - 6, y - 24, 12, 3);
    // Energy Bow
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 8, y - 10, 7, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
  } else {
    // Soldier helm & sword
    ctx.fillStyle = bodyColor;
    ctx.fillRect(x - 5, y - 23, 10, 9);
    ctx.fillStyle = trimColor;
    ctx.fillRect(x - 6, y - 25, 12, 4);
    // Spectral Sword
    ctx.fillStyle = trimColor;
    ctx.fillRect(x + 8, y - 21, 3, 13);
    ctx.fillRect(x + 6, y - 10, 7, 2);
  }

  // Glowing spectral eyes
  ctx.fillStyle = '#0d2233';
  ctx.fillRect(x - 3, y - 19, 2, 2);
  ctx.fillRect(x + 1, y - 19, 2, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 3, y - 19, 1, 1);
  ctx.fillRect(x + 1, y - 19, 1, 1);

  ctx.restore();

  // Compact HP & duration bars
  const bw = 22;
  const by = Math.round(y - 34);
  ctx.fillStyle = 'rgba(12, 18, 28, 0.8)';
  ctx.fillRect(x - bw / 2, by, bw, 4);
  ctx.fillStyle = def.color;
  ctx.fillRect(x - bw / 2 + 1, by + 1, Math.max(0, (bw - 2) * (g.hp / g.maxHp)), 2);

  // Thin duration strip underneath
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fillRect(x - bw / 2 + 1, by + 4, Math.max(0, (bw - 2) * (g.remainingDuration / g.maxDuration)), 1);
}
