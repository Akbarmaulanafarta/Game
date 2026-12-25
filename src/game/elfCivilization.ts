import { TILE_SIZE } from './constants';
import {
  TileType,
  type ElfCaptive,
  type ElfCivilizationState,
  type ElfCompanion,
  type ElfDiplomacyStatus,
  type ElfSettlement,
  type InterFactionStance,
  type Villager,
  type WorldData,
} from './types';

export type ElfStructureKind =
  | 'dark_wall'
  | 'dark_gate'
  | 'elf_house'
  | 'black_market'
  | 'prison'
  | 'barracks'
  | 'leader_palace'
  | 'guard_post'
  | 'trading_hall'
  | 'altar'
  | 'high_wall'
  | 'high_gate';

export interface ElfStructure {
  kind: ElfStructureKind;
  dx: number;
  dy: number;
  colW: number;
  colH: number;
  colOy?: number;
  solid: boolean;
}

export interface ElfSettlementLayout {
  radiusTiles: number;
  structures: ElfStructure[];
  stations: {
    palace: { dx: number; dy: number };
    market: { dx: number; dy: number };
    blackMarket: { dx: number; dy: number } | null;
    prison: { dx: number; dy: number } | null;
    barracks: { dx: number; dy: number };
    gate: { dx: number; dy: number };
    guardPost: { dx: number; dy: number };
    plaza: { dx: number; dy: number };
  };
}

function clampTile(v: number, max: number): number {
  return Math.max(20, Math.min(max - 20, Math.round(v)));
}

export function elfScoreToDiplomacy(score: number, currentlyAtWar: boolean): ElfDiplomacyStatus {
  if (currentlyAtWar && score < -15) return 'at_war';
  if (score >= 65) return 'allied';
  if (score >= 30) return 'friendly';
  if (score >= -10) return 'neutral';
  if (score >= -40) return 'tense';
  return 'hostile';
}

/**
 * Creates deterministic High Elf and Dark Elf settlements far away from
 * both Elaria Village (center) and Goblin camps. Never regenerated on chunk load!
 */
export function createInitialElfCivilization(
  worldWidth: number,
  worldHeight: number,
  _seed: number
): ElfCivilizationState {
  const cx = Math.floor(worldWidth / 2);
  const cy = Math.floor(worldHeight / 2);
  const scale = Math.min(worldWidth, worldHeight) / 384;

  const settlements: ElfSettlement[] = [
    {
      id: 'dark_elf_obsidian',
      name: 'Obsidian Citadel',
      faction: 'dark_elf',
      biome: 'dark_forest',
      leaderName: 'Archon Malakor',
      leaderTitle: 'Lord of Chains',
      culture: 'Dark spires, shadow silk trade, iron prisons & cunning raids',
      population: 22,
      soldiers: 10,
      gold: 420,
      defense: 64,
      territoryRadius: 24,
      mapTx: clampTile(cx + 132 * scale, worldWidth),
      mapTy: clampTile(cy - 118 * scale, worldHeight),
      relationScore: -52,
      diplomacy: 'hostile',
      warCooldownDays: 0,
      discovered: false,
      hasBlackMarket: true,
      hasPrison: true,
      raidCooldownDays: 2,
    },
    {
      id: 'dark_elf_umbravale',
      name: 'Umbravale Keep',
      faction: 'dark_elf',
      biome: 'swamp',
      leaderName: 'Matriarch Vexia',
      leaderTitle: 'Mistress of Shadows',
      culture: 'Night-stalking slavers, poison alchemy & black market auctions',
      population: 18,
      soldiers: 8,
      gold: 360,
      defense: 54,
      territoryRadius: 20,
      mapTx: clampTile(cx - 138 * scale, worldWidth),
      mapTy: clampTile(cy + 128 * scale, worldHeight),
      relationScore: -44,
      diplomacy: 'hostile',
      warCooldownDays: 0,
      discovered: false,
      hasBlackMarket: true,
      hasPrison: true,
      raidCooldownDays: 3,
    },
    {
      id: 'high_elf_sylvanor',
      name: 'Sylvanor Spire',
      faction: 'high_elf',
      biome: 'ancient_forest',
      leaderName: 'High Lady Elenya',
      leaderTitle: 'Keeper of Dawn',
      culture: 'Ivory spires, crystal weaving, peaceful trade & righteous wardens',
      population: 20,
      soldiers: 7,
      gold: 480,
      defense: 58,
      territoryRadius: 22,
      mapTx: clampTile(cx - 136 * scale, worldWidth),
      mapTy: clampTile(cy - 122 * scale, worldHeight),
      relationScore: 36,
      diplomacy: 'friendly',
      warCooldownDays: 0,
      discovered: false,
      hasBlackMarket: false,
      hasPrison: false,
      raidCooldownDays: 99,
    },
    {
      id: 'high_elf_aethelgard',
      name: 'Aethelgard Grove',
      faction: 'high_elf',
      biome: 'meadow',
      leaderName: 'Archmage Thalion',
      leaderTitle: 'Warden of Accord',
      culture: 'Starlight healers, diplomats & defenders of free peoples',
      population: 16,
      soldiers: 6,
      gold: 390,
      defense: 50,
      territoryRadius: 18,
      mapTx: clampTile(cx + 138 * scale, worldWidth),
      mapTy: clampTile(cy + 126 * scale, worldHeight),
      relationScore: 30,
      diplomacy: 'friendly',
      warCooldownDays: 0,
      discovered: false,
      hasBlackMarket: false,
      hasPrison: false,
      raidCooldownDays: 99,
    },
  ];

  return {
    settlements,
    captives: [],
    companions: [],
    relations: {
      darkElf_village: 'hostile',
      darkElf_goblin: 'cooperative',
      darkElf_highElf: 'hostile',
      highElf_village: 'cooperative',
    },
    activeRaidSettlementId: null,
    lastRaidDay: 0,
    totalAbductions: 0,
    worldThreatLevel: 12,
    coalitionFormed: false,
    villageDefenseBoost: 0,
    evacuationActive: false,
    leaderPleaActive: false,
  };
}

export function normalizeElfCivilizationState(
  raw: Partial<ElfCivilizationState> | undefined,
  worldWidth: number,
  worldHeight: number,
  seed: number
): ElfCivilizationState {
  const base = createInitialElfCivilization(worldWidth, worldHeight, seed);
  if (!raw || !Array.isArray(raw.settlements) || raw.settlements.length === 0) {
    return base;
  }
  // Ensure all canonical settlements exist while preserving saved dynamic state
  const byId = new Map<string, ElfSettlement>();
  for (const s of raw.settlements) {
    if (s && typeof s.id === 'string') byId.set(s.id, { ...s });
  }
  const merged = base.settlements.map((def) => {
    const saved = byId.get(def.id);
    return saved ? { ...def, ...saved } : def;
  });

  // Safety filter: NEVER allow non-adult captives in slave/prison state
  const safeCaptives: ElfCaptive[] = Array.isArray(raw.captives)
    ? raw.captives
        .filter((c) => c && (c.ageStage === 'adult' || c.ageStage === 'elder'))
        .map((c) => ({ ...c }))
    : [];

  return {
    settlements: merged,
    captives: safeCaptives,
    companions: Array.isArray(raw.companions) ? raw.companions.map((c) => ({ ...c })) : [],
    relations: {
      darkElf_village: raw.relations?.darkElf_village ?? base.relations.darkElf_village,
      darkElf_goblin: raw.relations?.darkElf_goblin ?? base.relations.darkElf_goblin,
      darkElf_highElf: raw.relations?.darkElf_highElf ?? base.relations.darkElf_highElf,
      highElf_village: raw.relations?.highElf_village ?? base.relations.highElf_village,
    },
    activeRaidSettlementId: raw.activeRaidSettlementId ?? null,
    lastRaidDay: raw.lastRaidDay ?? 0,
    totalAbductions: raw.totalAbductions ?? 0,
    worldThreatLevel: Math.max(0, Math.min(100, raw.worldThreatLevel ?? 12)),
    coalitionFormed: Boolean(raw.coalitionFormed),
    villageDefenseBoost: Math.max(0, Math.min(2, raw.villageDefenseBoost ?? 0)),
    evacuationActive: Boolean(raw.evacuationActive),
    leaderPleaActive: Boolean(raw.leaderPleaActive),
  };
}

function buildWallRing(
  rx: number,
  ry: number,
  gateHalfW: number,
  wallKind: 'dark_wall' | 'high_wall',
  gateKind: 'dark_gate' | 'high_gate'
): ElfStructure[] {
  const out: ElfStructure[] = [];
  for (let x = -rx; x <= rx; x += 32) {
    out.push({ kind: wallKind, dx: x, dy: -ry, colW: 30, colH: 12, solid: true });
  }
  for (let x = -rx; x <= rx; x += 32) {
    if (Math.abs(x) < gateHalfW) continue;
    out.push({ kind: wallKind, dx: x, dy: ry, colW: 30, colH: 12, solid: true });
  }
  out.push({ kind: gateKind, dx: 0, dy: ry, colW: 0, colH: 0, solid: false });
  for (let y = -ry + 32; y <= ry - 32; y += 32) {
    out.push({ kind: wallKind, dx: -rx, dy: y, colW: 12, colH: 30, solid: true });
    out.push({ kind: wallKind, dx: rx, dy: y, colW: 12, colH: 30, solid: true });
  }
  return out;
}

const elfLayoutCache = new Map<string, ElfSettlementLayout>();

export function getCachedElfLayout(settlement: ElfSettlement): ElfSettlementLayout {
  const key = `${settlement.id}|${settlement.faction}`;
  const cached = elfLayoutCache.get(key);
  if (cached) return cached;

  let layout: ElfSettlementLayout;
  if (settlement.faction === 'dark_elf') {
    const rx = 208;
    const ry = 166;
    layout = {
      radiusTiles: 9,
      structures: [
        ...buildWallRing(rx, ry, 44, 'dark_wall', 'dark_gate'),
        // Leader Palace (north center)
        { kind: 'leader_palace', dx: 0, dy: -104, colW: 88, colH: 42, colOy: -6, solid: true },
        // Guard Posts flanking gate & corners
        { kind: 'guard_post', dx: -rx + 18, dy: -ry + 18, colW: 34, colH: 26, solid: true },
        { kind: 'guard_post', dx: rx - 18, dy: -ry + 18, colW: 34, colH: 26, solid: true },
        { kind: 'guard_post', dx: -64, dy: ry - 26, colW: 30, colH: 22, solid: true },
        { kind: 'guard_post', dx: 64, dy: ry - 26, colW: 30, colH: 22, solid: true },
        // Elf Houses
        { kind: 'elf_house', dx: -132, dy: -76, colW: 48, colH: 30, colOy: -2, solid: true },
        { kind: 'elf_house', dx: 132, dy: -76, colW: 48, colH: 30, colOy: -2, solid: true },
        { kind: 'elf_house', dx: -136, dy: 8, colW: 48, colH: 30, colOy: -2, solid: true },
        // Barracks
        { kind: 'barracks', dx: 126, dy: 12, colW: 60, colH: 34, colOy: -2, solid: true },
        // Black Market (west plaza) & Regular Trading Hall (east lower)
        { kind: 'black_market', dx: -86, dy: 82, colW: 56, colH: 28, solid: true },
        { kind: 'trading_hall', dx: 108, dy: 86, colW: 52, colH: 28, solid: true },
        // Iron Prison (east courtyard)
        { kind: 'prison', dx: 66, dy: -32, colW: 54, colH: 30, solid: true },
        // Dark Obsidian Altar (center)
        { kind: 'altar', dx: 0, dy: -2, colW: 26, colH: 16, solid: true },
      ],
      stations: {
        palace: { dx: 0, dy: -66 },
        market: { dx: 100, dy: 112 },
        blackMarket: { dx: -86, dy: 108 },
        prison: { dx: 66, dy: 2 },
        barracks: { dx: 106, dy: 42 },
        gate: { dx: 0, dy: ry - 20 },
        guardPost: { dx: -64, dy: ry - 52 },
        plaza: { dx: 0, dy: 28 },
      },
    };
  } else {
    const rx = 192;
    const ry = 152;
    layout = {
      radiusTiles: 8,
      structures: [
        ...buildWallRing(rx, ry, 44, 'high_wall', 'high_gate'),
        { kind: 'leader_palace', dx: 0, dy: -92, colW: 84, colH: 40, colOy: -6, solid: true },
        { kind: 'guard_post', dx: -rx + 18, dy: -ry + 18, colW: 32, colH: 24, solid: true },
        { kind: 'guard_post', dx: rx - 18, dy: -ry + 18, colW: 32, colH: 24, solid: true },
        { kind: 'elf_house', dx: -118, dy: -62, colW: 48, colH: 30, solid: true },
        { kind: 'elf_house', dx: 118, dy: -62, colW: 48, colH: 30, solid: true },
        { kind: 'elf_house', dx: -120, dy: 24, colW: 48, colH: 30, solid: true },
        { kind: 'barracks', dx: 116, dy: 24, colW: 54, colH: 30, solid: true },
        { kind: 'trading_hall', dx: -68, dy: 76, colW: 54, colH: 28, solid: true },
        { kind: 'altar', dx: 0, dy: 2, colW: 24, colH: 14, solid: true },
      ],
      stations: {
        palace: { dx: 0, dy: -56 },
        market: { dx: -68, dy: 102 },
        blackMarket: null,
        prison: null,
        barracks: { dx: 98, dy: 52 },
        gate: { dx: 0, dy: ry - 20 },
        guardPost: { dx: 52, dy: ry - 48 },
        plaza: { dx: 0, dy: 28 },
      },
    };
  }

  elfLayoutCache.set(key, layout);
  return layout;
}

/**
 * Prepares solid terrain for Elf settlements ONCE during world init/load.
 * Zero regeneration occurs when chunks stream in/out.
 */
export function clearElfSettlementTerrain(
  world: WorldData,
  elfCiv: ElfCivilizationState
): boolean {
  if (!elfCiv.settlements.length) return false;
  let removedAny = false;
  const w = world.width;
  const h = world.height;
  const removeIds = new Set<number>();

  for (let si = 0; si < elfCiv.settlements.length; si++) {
    const s = elfCiv.settlements[si];
    const layout = getCachedElfLayout(s);
    const rx = layout.radiusTiles;
    const ry = Math.max(6, layout.radiusTiles - 1);
    const minX = Math.max(2, s.mapTx - rx);
    const maxX = Math.min(w - 3, s.mapTx + rx);
    const minY = Math.max(2, s.mapTy - ry);
    const maxY = Math.min(h - 3, s.mapTy + ry + 2);
    const groundTile = s.faction === 'dark_elf' ? TileType.CAVE_FLOOR : TileType.GRASS;
    const pathTile = s.faction === 'dark_elf' ? TileType.RUINS_FLOOR : TileType.STONE_FLOOR;

    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        const dx = (tx - s.mapTx) / rx;
        const dy = (ty - s.mapTy) / ry;
        const inFootprint = dx * dx + dy * dy <= 1.08;
        const isGateRoad = Math.abs(tx - s.mapTx) <= 1 && ty >= s.mapTy && ty <= maxY;
        const isPlaza = Math.abs(tx - s.mapTx) <= 2 && Math.abs(ty - s.mapTy) <= 2;
        if (!inFootprint && !isGateRoad) continue;

        const idx = ty * w + tx;
        const cur = world.tiles[idx];
        if (cur === TileType.DEEP_WATER || cur === TileType.WATER || cur === TileType.LAVA) {
          world.tiles[idx] = groundTile;
        } else if (isPlaza || isGateRoad) {
          world.tiles[idx] = pathTile;
        } else if (Math.abs(dx) < 0.8 && Math.abs(dy) < 0.8) {
          world.tiles[idx] = groundTile;
        }

        const objId = world.objectGrid[idx];
        if (objId !== -1) {
          removeIds.add(objId);
          world.objectGrid[idx] = -1;
          removedAny = true;
        }
      }
    }
  }

  if (removedAny && removeIds.size > 0) {
    let write = 0;
    for (let i = 0; i < world.objects.length; i++) {
      const obj = world.objects[i];
      if (!removeIds.has(obj.id)) world.objects[write++] = obj;
    }
    world.objects.length = write;
  }
  return removedAny;
}

export function isElfStructureBlocked(
  elfCiv: ElfCivilizationState | undefined,
  left: number,
  top: number,
  right: number,
  bottom: number
): boolean {
  if (!elfCiv) return false;
  const cxP = (left + right) * 0.5;
  const cyP = (top + bottom) * 0.5;
  const SKIP_SQ = 280 * 280;

  for (let i = 0; i < elfCiv.settlements.length; i++) {
    const s = elfCiv.settlements[i];
    const tx = (s.mapTx + 0.5) * TILE_SIZE;
    const ty = (s.mapTy + 0.5) * TILE_SIZE;
    const dx = cxP - tx;
    const dy = cyP - ty;
    if (dx * dx + dy * dy > SKIP_SQ) continue;

    const layout = getCachedElfLayout(s);
    for (let si = 0; si < layout.structures.length; si++) {
      const st = layout.structures[si];
      if (!st.solid) continue;
      const sx = tx + st.dx;
      const sy = ty + st.dy + (st.colOy ?? 0);
      const hw = st.colW * 0.5;
      const hh = st.colH * 0.5;
      if (left < sx + hw && right > sx - hw && top < sy + hh && bottom > sy - hh) {
        return true;
      }
    }
  }
  return false;
}

/**
 * STRICT INVARIANT: Only adult/elder NPCs may ever be targeted for capture or slave trade.
 * Children and infants are NEVER eligible under any circumstance.
 */
export function isEligibleAdultVictim(v: Villager): boolean {
  if (v.lifeStage === 'child' || v.lifeStage === 'infant') return false;
  if (typeof v.ageDays === 'number' && v.ageDays < 12) return false;
  if (v.profession === 'guard') return false;
  if (v.marriedToPlayer) return false;
  return true;
}

/**
 * Selects the lone adult villager farthest from any living village guard.
 */
export function selectLoneAdultTarget(
  villagers: Villager[],
  abductedIds: Set<string>
): Villager | null {
  const guards = villagers.filter((v) => v.profession === 'guard' && !abductedIds.has(v.id));
  let best: Villager | null = null;
  let bestGuardDistSq = -1;

  for (let i = 0; i < villagers.length; i++) {
    const v = villagers[i];
    if (abductedIds.has(v.id)) continue;
    if (!isEligibleAdultVictim(v)) continue;
    let nearestGuardSq = Infinity;
    for (let gi = 0; gi < guards.length; gi++) {
      const g = guards[gi];
      const dx = v.x - g.x;
      const dy = v.y - g.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < nearestGuardSq) nearestGuardSq = dSq;
    }
    if (nearestGuardSq > bestGuardDistSq) {
      bestGuardDistSq = nearestGuardSq;
      best = v;
    }
  }
  return best;
}

export function applyFamilyGrief(villagers: Villager[], victim: Villager): number {
  let affected = 0;
  for (const v of villagers) {
    if (v.id === victim.id) continue;
    const isParent = Boolean(victim.parentIds?.includes(v.id));
    const isChild = Boolean(victim.childrenIds?.includes(v.id));
    const sameHome = victim.homeBuildingId !== null && v.homeBuildingId === victim.homeBuildingId;
    if (isParent || isChild || sameHome) {
      const isAngry = v.personalityTrait === 'independent' || v.personalityTrait === 'traditional';
      v.emotionalState = isAngry ? 'angry' : 'sad';
      v.griefNote = isAngry
        ? `${victim.name} diculik Dark Elf! Aku akan membalas—tolong bebaskan dia!`
        : `${victim.name} diculik Dark Elf... tolong selamatkan keluargaku!`;
      v.griefTimer = 180;
      affected++;
    }
  }
  return affected;
}

export function clearFamilyGriefForVillager(villagers: Villager[], villagerName: string): void {
  for (const v of villagers) {
    if (v.griefNote && v.griefNote.includes(villagerName)) {
      v.emotionalState = 'normal';
      v.griefNote = undefined;
      v.griefTimer = 0;
    }
  }
}

export function updateWorldReactions(elfCiv: ElfCivilizationState): {
  coalitionJustFormed: boolean;
  pleaJustActivated: boolean;
} {
  const prevCoalition = elfCiv.coalitionFormed;
  const prevPlea = elfCiv.leaderPleaActive;

  elfCiv.worldThreatLevel = Math.min(
    100,
    Math.max(0, 12 + elfCiv.totalAbductions * 22 + elfCiv.captives.filter((c) => c.status === 'imprisoned' || c.status === 'for_sale').length * 10)
  );
  elfCiv.villageDefenseBoost = elfCiv.totalAbductions >= 3 ? 2 : elfCiv.totalAbductions >= 1 ? 1 : 0;
  elfCiv.evacuationActive = elfCiv.worldThreatLevel >= 45;
  elfCiv.leaderPleaActive = elfCiv.totalAbductions >= 1 && elfCiv.captives.some((c) => c.status === 'imprisoned' || c.status === 'for_sale');

  if (elfCiv.totalAbductions >= 2 && !elfCiv.coalitionFormed) {
    elfCiv.coalitionFormed = true;
    elfCiv.relations.highElf_village = 'allied';
    elfCiv.relations.darkElf_highElf = 'at_war';
    for (const s of elfCiv.settlements) {
      if (s.faction === 'high_elf' && s.diplomacy !== 'at_war') {
        s.relationScore = Math.max(s.relationScore, 68);
        s.diplomacy = 'allied';
      }
    }
  }

  return {
    coalitionJustFormed: !prevCoalition && elfCiv.coalitionFormed,
    pleaJustActivated: !prevPlea && elfCiv.leaderPleaActive,
  };
}

export function captureAdultVillager(
  elfCiv: ElfCivilizationState,
  settlementId: string,
  victim: Villager,
  villagers: Villager[],
  day: number,
  fromSettlement = 'Elaria Village'
): ElfCaptive | null {
  if (!isEligibleAdultVictim(victim)) return null;
  const settlement = elfCiv.settlements.find((s) => s.id === settlementId && s.faction === 'dark_elf');
  if (!settlement) return null;
  const already = elfCiv.captives.some(
    (c) => c.villagerId === victim.id && (c.status === 'imprisoned' || c.status === 'for_sale')
  );
  if (already) return null;

  const captive: ElfCaptive = {
    id: `ecap_${day}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    villagerId: victim.id,
    villagerName: victim.name,
    ageStage: victim.lifeStage === 'elder' ? 'elder' : 'adult',
    fromSettlement,
    elfSettlementId: settlement.id,
    marketPrice: 120 + day * 8,
    dayCaptured: day,
    clueFound: false,
    status: 'for_sale',
    familyNote: `${victim.name} ditawan di penjara & pasar gelap ${settlement.name}.`,
  };
  elfCiv.captives.unshift(captive);
  elfCiv.totalAbductions += 1;
  applyFamilyGrief(villagers, victim);
  updateWorldReactions(elfCiv);
  return captive;
}

export function resolveElfCaptiveRescue(
  elfCiv: ElfCivilizationState,
  captiveId: string,
  method: 'infiltrate' | 'negotiate' | 'assault',
  destination: 'return_village' | 'join_party',
  day: number,
  opts?: { playerCoins?: number; playerStamina?: number; highElfAllied?: boolean; forceSuccess?: boolean }
): {
  ok: boolean;
  message: string;
  goldCost: number;
  staminaCost: number;
  hpCost: number;
  highElfRepDelta: number;
  darkElfRepDelta: number;
  villageRepDelta: number;
  companion?: ElfCompanion;
  freedVillagerId?: string;
  freedVillagerName?: string;
} {
  const cap = elfCiv.captives.find(
    (c) => c.id === captiveId && (c.status === 'imprisoned' || c.status === 'for_sale')
  );
  if (!cap) {
    return {
      ok: false,
      message: 'Tahanan tidak ditemukan atau sudah dibebaskan.',
      goldCost: 0,
      staminaCost: 0,
      hpCost: 0,
      highElfRepDelta: 0,
      darkElfRepDelta: 0,
      villageRepDelta: 0,
    };
  }
  const settlement = elfCiv.settlements.find((s) => s.id === cap.elfSettlementId);
  const coins = opts?.playerCoins ?? 9999;
  const stamina = opts?.playerStamina ?? 100;

  let goldCost = 0;
  let staminaCost = 0;
  let hpCost = 0;
  let highElfRepDelta = 10;
  let darkElfRepDelta = 0;
  let villageRepDelta = 16;

  if (method === 'negotiate') {
    const discount = opts?.highElfAllied || (settlement && settlement.relationScore >= -10) ? 0.72 : 1;
    goldCost = Math.round(cap.marketPrice * discount);
    if (coins < goldCost) {
      return {
        ok: false,
        message: `Butuh ${goldCost}g untuk menebus/bernegosiasi membebaskan ${cap.villagerName}.`,
        goldCost: 0,
        staminaCost: 0,
        hpCost: 0,
        highElfRepDelta: 0,
        darkElfRepDelta: 0,
        villageRepDelta: 0,
      };
    }
    darkElfRepDelta = 8;
    villageRepDelta = 12;
  } else if (method === 'infiltrate') {
    staminaCost = 22;
    if (stamina < staminaCost) {
      return {
        ok: false,
        message: 'Stamina terlalu rendah untuk menyusup ke penjara Dark Elf.',
        goldCost: 0,
        staminaCost: 0,
        hpCost: 0,
        highElfRepDelta: 0,
        darkElfRepDelta: 0,
        villageRepDelta: 0,
      };
    }
    const stealthRoll = opts?.forceSuccess ? 0 : Math.random();
    if (stealthRoll > 0.78) {
      hpCost = 10;
      darkElfRepDelta = -12;
      return {
        ok: false,
        message: `Infiltrasi ketahuan penjaga ${settlement?.name ?? 'Dark Elf'}! (-10 HP) Coba lagi atau gunakan pertempuran.`,
        goldCost: 0,
        staminaCost,
        hpCost,
        highElfRepDelta: 0,
        darkElfRepDelta,
        villageRepDelta: 0,
      };
    }
    darkElfRepDelta = -14;
    highElfRepDelta = 14;
  } else {
    // assault
    staminaCost = 26;
    hpCost = 16;
    darkElfRepDelta = -24;
    highElfRepDelta = 18;
    villageRepDelta = 22;
  }

  cap.status = destination === 'join_party' ? 'rescued_party' : 'rescued_village';
  if (settlement) {
    settlement.relationScore = Math.max(-100, Math.min(100, settlement.relationScore + darkElfRepDelta));
    settlement.diplomacy = elfScoreToDiplomacy(settlement.relationScore, settlement.diplomacy === 'at_war');
    if (method === 'assault') {
      settlement.soldiers = Math.max(2, settlement.soldiers - 2);
      settlement.defense = Math.max(20, settlement.defense - 6);
    }
  }

  let companion: ElfCompanion | undefined;
  if (destination === 'join_party') {
    const roles: ElfCompanion['role'][] = ['scout', 'guardian', 'medic'];
    companion = {
      id: `comp_${cap.id}`,
      name: cap.villagerName,
      fromSettlement: cap.fromSettlement,
      role: roles[elfCiv.companions.length % roles.length],
      joinedDay: day,
      hp: 85,
      maxHp: 85,
    };
    elfCiv.companions.push(companion);
  }

  updateWorldReactions(elfCiv);

  return {
    ok: true,
    message:
      destination === 'join_party'
        ? `${cap.villagerName} berhasil dibebaskan & bergabung dengan kelompokmu!`
        : `${cap.villagerName} berhasil dibebaskan & kembali ke ${cap.fromSettlement}!`,
    goldCost,
    staminaCost,
    hpCost,
    highElfRepDelta,
    darkElfRepDelta,
    villageRepDelta,
    companion,
    freedVillagerId: cap.villagerId,
    freedVillagerName: cap.villagerName,
  };
}

export function adjustElfDiplomacy(
  elfCiv: ElfCivilizationState,
  settlementId: string,
  action: 'trade' | 'aid' | 'alliance' | 'peace' | 'war'
): { ok: boolean; message: string; goldCost: number; highElfRep: number; darkElfRep: number } {
  const s = elfCiv.settlements.find((x) => x.id === settlementId);
  if (!s) return { ok: false, message: 'Permukiman Elf tidak ditemukan.', goldCost: 0, highElfRep: 0, darkElfRep: 0 };

  const isDark = s.faction === 'dark_elf';
  if (action === 'trade') {
    s.relationScore = Math.min(100, s.relationScore + 10);
    s.gold += 25;
    s.diplomacy = elfScoreToDiplomacy(s.relationScore, s.diplomacy === 'at_war');
    return {
      ok: true,
      message: `Perdagangan selesai dengan ${s.name} (${s.diplomacy}).`,
      goldCost: 25,
      highElfRep: isDark ? -4 : 8,
      darkElfRep: isDark ? 10 : -2,
    };
  }
  if (action === 'aid') {
    s.relationScore = Math.min(100, s.relationScore + 18);
    s.gold += 40;
    s.diplomacy = elfScoreToDiplomacy(s.relationScore, false);
    if (!isDark) elfCiv.relations.highElf_village = 'allied';
    return {
      ok: true,
      message: `Bantuan dikirim ke ${s.name}! Hubungan membaik (${s.diplomacy}).`,
      goldCost: 40,
      highElfRep: isDark ? -6 : 14,
      darkElfRep: isDark ? 16 : -4,
    };
  }
  if (action === 'alliance') {
    if (s.relationScore <= 50) {
      return {
        ok: false,
        message: `${s.name} butuh diplomasi di atas 50 untuk berkoalisi (saat ini ${s.relationScore}).`,
        goldCost: 0,
        highElfRep: 0,
        darkElfRep: 0,
      };
    }
    s.relationScore = Math.min(100, s.relationScore + 25);
    s.diplomacy = 'allied';
    if (isDark) {
      elfCiv.relations.darkElf_village = 'allied';
    } else {
      elfCiv.relations.highElf_village = 'allied';
    }
    return {
      ok: true,
      message: `Aliansi resmi terbentuk dengan ${s.name}!`,
      goldCost: 60,
      highElfRep: isDark ? -12 : 18,
      darkElfRep: isDark ? 22 : -8,
    };
  }
  if (action === 'peace') {
    s.relationScore = Math.max(-10, s.relationScore + 32);
    s.diplomacy = elfScoreToDiplomacy(s.relationScore, false);
    s.warCooldownDays = 5;
    if (isDark) elfCiv.relations.darkElf_village = 'tense';
    else elfCiv.relations.highElf_village = 'neutral';
    return {
      ok: true,
      message: `Perjanjian damai ditandatangani dengan ${s.name}!`,
      goldCost: 50,
      highElfRep: isDark ? 4 : 12,
      darkElfRep: isDark ? 14 : 0,
    };
  }
  // war
  s.relationScore = Math.max(-100, s.relationScore - 48);
  s.diplomacy = 'at_war';
  s.warCooldownDays = 5;
  if (isDark) elfCiv.relations.darkElf_village = 'at_war';
  else elfCiv.relations.highElf_village = 'at_war';
  return {
    ok: true,
    message: `Perang dinyatakan terhadap ${s.name}!`,
    goldCost: 0,
    highElfRep: isDark ? 10 : -24,
    darkElfRep: isDark ? -28 : 8,
  };
}

export function advanceElfCivilizationDay(
  elfCiv: ElfCivilizationState,
  day: number,
  villagers: Villager[],
  abductedIds: Set<string>,
  goblinHostileCount: number
): {
  raidSettlementId: string | null;
  coalitionFormed: boolean;
  pleaActivated: boolean;
  highElfAidSent: boolean;
  externalCaptive: ElfCaptive | null;
} {
  let raidSettlementId: string | null = null;
  let highElfAidSent = false;
  let externalCaptive: ElfCaptive | null = null;

  for (const s of elfCiv.settlements) {
    if (s.warCooldownDays > 0) s.warCooldownDays -= 1;
    if (s.raidCooldownDays > 0) s.raidCooldownDays -= 1;
    s.gold += Math.round(s.population * 1.4);
    if (s.soldiers < (s.faction === 'dark_elf' ? 14 : 10) && day % 3 === 0) {
      s.soldiers += 1;
      s.defense += 1;
    }
    if (s.diplomacy === 'at_war' && s.warCooldownDays <= 0) {
      s.relationScore = Math.max(s.relationScore, -24);
      s.diplomacy = 'tense';
    }
  }

  // Dynamic Goblin <-> Dark Elf cooperation based on goblin hostility
  const nextDarkGoblin: InterFactionStance = goblinHostileCount >= 2 ? 'allied' : goblinHostileCount >= 1 ? 'cooperative' : 'neutral';
  elfCiv.relations.darkElf_goblin = nextDarkGoblin;

  // Periodic slave market captive from distant adult civilizations so the black market feels alive
  const activePrisoners = elfCiv.captives.filter((c) => c.status === 'imprisoned' || c.status === 'for_sale');
  if (day >= 2 && activePrisoners.length < 3 && Math.random() < 0.32) {
    const darkHostile = elfCiv.settlements.filter((s) => s.faction === 'dark_elf' && s.diplomacy !== 'allied');
    if (darkHostile.length > 0) {
      const targetSettlement = darkHostile[day % darkHostile.length];
      const names = ['Arin', 'Kael', 'Mila', 'Doran', 'Sera', 'Varek', 'Nia'];
      const origins = ['Greenfield', 'Ironhold', 'Riverdale', 'Oakwood', 'Stonewatch'];
      const name = names[(day + Math.floor(Math.random() * names.length)) % names.length];
      if (!activePrisoners.some((c) => c.villagerName === name)) {
        externalCaptive = {
          id: `ecap_ext_${day}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
          villagerName: name,
          ageStage: 'adult',
          fromSettlement: origins[day % origins.length],
          elfSettlementId: targetSettlement.id,
          marketPrice: 110 + day * 7,
          dayCaptured: day,
          clueFound: false,
          status: 'for_sale',
          familyNote: `${name} (dewasa dari ${origins[day % origins.length]}) ditahan di ${targetSettlement.name}.`,
        };
        elfCiv.captives.unshift(externalCaptive);
      }
    }
  }

  // High Elf aid check if village is threatened
  if ((elfCiv.coalitionFormed || elfCiv.worldThreatLevel >= 35) && elfCiv.relations.highElf_village !== 'hostile' && elfCiv.relations.highElf_village !== 'at_war') {
    highElfAidSent = day % 2 === 0;
  }

  // Schedule a Dark Elf night stealth raid candidate (actual raid spawns at night!)
  const hasLoneAdult = Boolean(selectLoneAdultTarget(villagers, abductedIds));
  if (
    !elfCiv.activeRaidSettlementId &&
    hasLoneAdult &&
    day >= 2 &&
    day - elfCiv.lastRaidDay >= 2
  ) {
    const hostileDark = elfCiv.settlements.find(
      (s) =>
        s.faction === 'dark_elf' &&
        s.diplomacy !== 'allied' &&
        s.diplomacy !== 'friendly' &&
        s.relationScore < 50 &&
        s.raidCooldownDays <= 0
    );
    if (hostileDark && Math.random() < (nextDarkGoblin === 'allied' ? 0.55 : 0.4)) {
      raidSettlementId = hostileDark.id;
    }
  }

  const reactions = updateWorldReactions(elfCiv);
  return {
    raidSettlementId,
    coalitionFormed: reactions.coalitionJustFormed,
    pleaActivated: reactions.pleaJustActivated,
    highElfAidSent,
    externalCaptive,
  };
}
