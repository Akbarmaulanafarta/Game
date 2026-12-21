import { MONSTER_DEFS, TILE_SIZE } from './constants';
import type {
  DragonEntity,
  EcosystemState,
  Monster,
  MonsterKind,
  MythicThreatKind,
  PanicPhase,
  PanicThreatSource,
} from './types';

export const PANIC_RECOVERY_SECONDS = 6.0;

/** Detection radii around village center (in world pixels; 1 tile = 32px) */
export const VILLAGE_MONSTER_INNER_RADIUS_PX = 250; // ~7.8 tiles (any living monster inside village core)
export const VILLAGE_MONSTER_AGGRO_RADIUS_PX = 340; // ~10.6 tiles (aggressive monster approaching village)
export const VILLAGE_MYTHIC_RADIUS_PX = 400; // ~12.5 tiles (mythic night entities)
export const VILLAGE_DARK_ENTITY_RADIUS_PX = 360; // ~11.25 tiles (The Stalker)
export const VILLAGE_RAIDER_RADIUS_PX = 420; // ~13.1 tiles (active Goblin/Dark Elf raiders)
export const VILLAGE_DRAGON_NEAR_TILES = 22; // Dragon hovering dangerously close to village
export const VILLAGE_DRAGON_ATTACK_TILES = 34; // Dragon actively sweeping toward village

export interface PanicEvalRaider {
  hp: number;
  x: number;
  y: number;
  isRaider: boolean;
  fleeing?: boolean;
  tribeId?: string;
  settlementId?: string;
  label?: string;
}

export interface PanicEvalStalker {
  active: boolean;
  hp: number;
  x: number;
  y: number;
}

export interface PanicEvalInput {
  eco: EcosystemState;
  villageCenterX: number;
  villageCenterY: number;
  monsters: Monster[];
  dragons: DragonEntity[];
  stalker: PanicEvalStalker | null;
  goblinRaiders: PanicEvalRaider[];
  darkElfRaiders: PanicEvalRaider[];
  dt: number;
  isMythicKind: (kind: MonsterKind) => kind is MythicThreatKind;
}

export interface PanicEvalResult {
  panicMode: boolean;
  phase: PanicPhase;
  reason: string;
  threatCount: number;
  threatSources: PanicThreatSource[];
  recoveryRemaining: number;
  clearedRaidTribeId: string | null;
  clearedDragonId: string | null;
  clearedDarkElfRaidId: string | null;
  changed: boolean;
}

/**
 * Pure, distance-based village threat & Panic Mode evaluator.
 * - Never panics without a real, living, nearby threat.
 * - Automatically clears stale raid / dragon disaster flags.
 * - Transitions alert -> recovering (grace timer) -> calm smoothly.
 */
export function evaluateVillagePanicState(input: PanicEvalInput): PanicEvalResult {
  const {
    eco,
    villageCenterX: vilX,
    villageCenterY: vilY,
    monsters,
    dragons,
    stalker,
    goblinRaiders,
    darkElfRaiders,
    dt,
    isMythicKind,
  } = input;

  const prevPanic = eco.panicMode;
  const prevPhase: PanicPhase = eco.panicPhase ?? (prevPanic ? 'alert' : 'calm');
  const prevRecovery = Math.max(0, eco.panicRecoveryTimer ?? 0);

  // 1. Clean up stale raid/disaster flags when raiders/dragons are gone or dead
  let clearedRaidTribeId: string | null = null;
  if (eco.activeRaidTribeId) {
    let aliveGoblinRaiders = 0;
    for (let i = 0; i < goblinRaiders.length; i++) {
      const g = goblinRaiders[i];
      if (g.isRaider && g.hp > 0 && !g.fleeing && g.tribeId === eco.activeRaidTribeId) {
        aliveGoblinRaiders++;
      }
    }
    if (aliveGoblinRaiders === 0) {
      clearedRaidTribeId = eco.activeRaidTribeId;
      eco.activeRaidTribeId = null;
    }
  }

  let clearedDarkElfRaidId: string | null = null;
  if (eco.elfCiv?.activeRaidSettlementId) {
    let aliveElfRaiders = 0;
    for (let i = 0; i < darkElfRaiders.length; i++) {
      const e = darkElfRaiders[i];
      if (e.isRaider && e.hp > 0 && !e.fleeing && e.settlementId === eco.elfCiv.activeRaidSettlementId) {
        aliveElfRaiders++;
      }
    }
    if (aliveElfRaiders === 0) {
      clearedDarkElfRaidId = eco.elfCiv.activeRaidSettlementId;
      eco.elfCiv.activeRaidSettlementId = null;
    }
  }

  let clearedDragonId: string | null = null;
  if (eco.activeDragonDisasterId) {
    const dr = dragons.find((d) => d.id === eco.activeDragonDisasterId);
    if (!dr || dr.state === 'dead' || dr.hp <= 0 || dr.state !== 'attacking') {
      clearedDragonId = eco.activeDragonDisasterId;
      eco.activeDragonDisasterId = null;
    }
  }

  // 2. Scan real living threats within reasonable village radii
  const sourcesMap = new Map<string, PanicThreatSource>();
  const addSource = (
    key: string,
    kind: PanicThreatSource['kind'],
    label: string,
    distPx: number
  ) => {
    const distTiles = Math.max(0, Math.round(distPx / TILE_SIZE));
    const existing = sourcesMap.get(key);
    if (existing) {
      existing.count += 1;
      if (distTiles < existing.distTiles) existing.distTiles = distTiles;
    } else {
      sourcesMap.set(key, { kind, label, count: 1, distTiles });
    }
  };

  const innerSq = VILLAGE_MONSTER_INNER_RADIUS_PX * VILLAGE_MONSTER_INNER_RADIUS_PX;
  const aggroSq = VILLAGE_MONSTER_AGGRO_RADIUS_PX * VILLAGE_MONSTER_AGGRO_RADIUS_PX;
  const mythicSq = VILLAGE_MYTHIC_RADIUS_PX * VILLAGE_MYTHIC_RADIUS_PX;

  for (let i = 0; i < monsters.length; i++) {
    const m = monsters[i];
    if (!m || m.hp <= 0) continue;
    const dx = m.x - vilX;
    const dy = m.y - vilY;
    const dSq = dx * dx + dy * dy;
    const mythic = isMythicKind(m.kind);

    if (mythic) {
      if (dSq <= mythicSq) {
        addSource(`mythic:${m.kind}`, 'mythic', MONSTER_DEFS[m.kind].name, Math.sqrt(dSq));
      }
    } else {
      // Regular monster counts ONLY if inside village core OR actively aggressive nearby
      if (dSq <= innerSq || (m.aggro && dSq <= aggroSq)) {
        addSource(`monster:${m.kind}`, 'monster', MONSTER_DEFS[m.kind].name, Math.sqrt(dSq));
      }
    }
  }

  // Dark Entity (The Stalker)
  if (stalker && stalker.active && stalker.hp > 0) {
    const dx = stalker.x - vilX;
    const dy = stalker.y - vilY;
    const dSq = dx * dx + dy * dy;
    if (dSq <= VILLAGE_DARK_ENTITY_RADIUS_PX * VILLAGE_DARK_ENTITY_RADIUS_PX) {
      addSource('dark_entity:stalker', 'dark_entity', 'Dark Entity (Stalker)', Math.sqrt(dSq));
    }
  }

  // Dragons
  const vilTx = vilX / TILE_SIZE;
  const vilTy = vilY / TILE_SIZE;
  for (let i = 0; i < dragons.length; i++) {
    const d = dragons[i];
    if (!d || d.state === 'dead' || d.hp <= 0) continue;
    const dTiles = Math.hypot(d.tx - vilTx, d.ty - vilTy);
    const isThreatening =
      dTiles <= VILLAGE_DRAGON_NEAR_TILES ||
      (d.state === 'attacking' && dTiles <= VILLAGE_DRAGON_ATTACK_TILES);
    if (isThreatening) {
      addSource(`dragon:${d.id}`, 'dragon', `Naga ${d.name}`, dTiles * TILE_SIZE);
    }
  }

  // Goblin raiders entering village area
  const raiderSq = VILLAGE_RAIDER_RADIUS_PX * VILLAGE_RAIDER_RADIUS_PX;
  for (let i = 0; i < goblinRaiders.length; i++) {
    const g = goblinRaiders[i];
    if (!g.isRaider || g.hp <= 0 || g.fleeing) continue;
    const dx = g.x - vilX;
    const dy = g.y - vilY;
    const dSq = dx * dx + dy * dy;
    if (dSq <= raiderSq) {
      addSource('goblin_raid', 'goblin_raid', 'Penyerang Goblin', Math.sqrt(dSq));
    }
  }

  // Dark Elf kidnappers / raiders entering village area
  for (let i = 0; i < darkElfRaiders.length; i++) {
    const e = darkElfRaiders[i];
    if (!e.isRaider || e.hp <= 0 || e.fleeing) continue;
    const dx = e.x - vilX;
    const dy = e.y - vilY;
    const dSq = dx * dx + dy * dy;
    if (dSq <= raiderSq) {
      addSource('dark_elf_raid', 'dark_elf_raid', e.label || 'Penculik Dark Elf', Math.sqrt(dSq));
    }
  }

  const threatSources = Array.from(sourcesMap.values()).sort((a, b) => a.distTiles - b.distTiles);
  let threatCount = 0;
  for (let i = 0; i < threatSources.length; i++) threatCount += threatSources[i].count;

  let phase: PanicPhase = 'calm';
  let panicMode = false;
  let recoveryRemaining = 0;
  let reason = '';

  if (threatCount > 0) {
    phase = 'alert';
    panicMode = true;
    recoveryRemaining = PANIC_RECOVERY_SECONDS;
    const summaryParts = threatSources
      .slice(0, 3)
      .map((s) => (s.count > 1 ? `${s.count} ${s.label}` : s.label));
    const joined = summaryParts.join(', ');
    reason = `Ancaman aktif di desa: ${joined}`;
    eco.panicLastThreatLabel = joined;
  } else if (prevPhase === 'alert' || (prevPhase === 'recovering' && prevRecovery > 0)) {
    const baseTimer = prevPhase === 'alert' ? PANIC_RECOVERY_SECONDS : prevRecovery;
    recoveryRemaining = Math.max(0, baseTimer - Math.max(0, dt));
    if (recoveryRemaining > 0) {
      phase = 'recovering';
      panicMode = false; // Calm alarm down immediately while villagers take a few seconds to recover
      const lastLabel = eco.panicLastThreatLabel ? ` (${eco.panicLastThreatLabel})` : '';
      reason = `Pemulihan desa${lastLabel}: penduduk sedang menenangkan diri (${Math.ceil(recoveryRemaining)}d)`;
    } else {
      phase = 'calm';
      panicMode = false;
      recoveryRemaining = 0;
      reason = '';
      eco.panicLastThreatLabel = '';
    }
  } else {
    phase = 'calm';
    panicMode = false;
    recoveryRemaining = 0;
    reason = '';
    eco.panicLastThreatLabel = '';
  }

  const changed =
    panicMode !== prevPanic ||
    phase !== prevPhase ||
    reason !== eco.panicReason ||
    Boolean(clearedRaidTribeId) ||
    Boolean(clearedDragonId) ||
    Boolean(clearedDarkElfRaidId);

  eco.panicMode = panicMode;
  eco.panicPhase = phase;
  eco.panicReason = reason;
  eco.panicRecoveryTimer = recoveryRemaining;
  eco.panicThreatSources = threatSources;

  return {
    panicMode,
    phase,
    reason,
    threatCount,
    threatSources,
    recoveryRemaining,
    clearedRaidTribeId,
    clearedDragonId,
    clearedDarkElfRaidId,
    changed,
  };
}
