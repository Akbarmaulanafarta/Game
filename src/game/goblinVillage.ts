import { TILE_SIZE } from './constants';
import { TileType } from './types';
import type { GoblinDisposition, GoblinTribe, GoblinTribeKind, WorldData } from './types';

export type GoblinStructureKind =
  | 'chief_house'
  | 'goblin_hut'
  | 'watchtower'
  | 'fence'
  | 'gate'
  | 'bonfire'
  | 'totem'
  | 'food_storage'
  | 'workshop'
  | 'training_ground'
  | 'animal_pen'
  | 'market'
  | 'mine_area'
  | 'cage';

export interface GoblinStructure {
  kind: GoblinStructureKind;
  /** Offset in pixels relative to settlement center ((mapTx + 0.5) * TILE_SIZE, (mapTy + 0.5) * TILE_SIZE) */
  dx: number;
  dy: number;
  /** Footprint collision box centered at (dx, dy); null means walkable */
  colW: number;
  colH: number;
  colOy?: number;
  solid: boolean;
}

export interface GoblinSettlementLayout {
  radiusTiles: number;
  structures: GoblinStructure[];
  /** Activity stations for goblin daily life relative to center (px) */
  stations: {
    bonfire: { dx: number; dy: number };
    chief: { dx: number; dy: number };
    workshop: { dx: number; dy: number };
    training: { dx: number; dy: number };
    storage: { dx: number; dy: number };
    market: { dx: number; dy: number } | null;
    mine: { dx: number; dy: number };
    gate: { dx: number; dy: number };
    tower: { dx: number; dy: number };
    pen: { dx: number; dy: number };
  };
}

function buildFenceRing(rx: number, ry: number, gateHalfW: number): GoblinStructure[] {
  const out: GoblinStructure[] = [];
  // North wall
  for (let x = -rx; x <= rx; x += 28) {
    out.push({ kind: 'fence', dx: x, dy: -ry, colW: 26, colH: 10, solid: true });
  }
  // South wall with OPEN entrance gate!
  for (let x = -rx; x <= rx; x += 28) {
    if (Math.abs(x) < gateHalfW) continue;
    out.push({ kind: 'fence', dx: x, dy: ry, colW: 26, colH: 10, solid: true });
  }
  // Gate arch marker (walkable!)
  out.push({ kind: 'gate', dx: 0, dy: ry, colW: 0, colH: 0, solid: false });
  // West & East walls
  for (let y = -ry + 28; y <= ry - 28; y += 28) {
    out.push({ kind: 'fence', dx: -rx, dy: y, colW: 12, colH: 26, solid: true });
    out.push({ kind: 'fence', dx: rx, dy: y, colW: 12, colH: 26, solid: true });
  }
  return out;
}

/**
 * Generates deterministic, varied physical settlement layouts per goblin tribe type.
 * Every structure is anchored directly to the tribe's (mapTx, mapTy) world coordinates.
 */
export function getGoblinSettlementLayout(tribe: GoblinTribe): GoblinSettlementLayout {
  const kind: GoblinTribeKind = tribe.kind;
  const hasMarket = tribe.traders > 0;

  if (kind === 'mountain_fortress') {
    const rx = 186;
    const ry = 148;
    const structures: GoblinStructure[] = [
      ...buildFenceRing(rx, ry, 40),
      // Corner watchtowers
      { kind: 'watchtower', dx: -rx + 8, dy: -ry + 12, colW: 32, colH: 22, colOy: -2, solid: true },
      { kind: 'watchtower', dx: rx - 8, dy: -ry + 12, colW: 32, colH: 22, colOy: -2, solid: true },
      // Chief's keep
      { kind: 'chief_house', dx: 0, dy: -92, colW: 72, colH: 36, colOy: -4, solid: true },
      // Central bonfire & totem
      { kind: 'bonfire', dx: 0, dy: 0, colW: 24, colH: 14, solid: true },
      { kind: 'totem', dx: 0, dy: -26, colW: 12, colH: 10, solid: true },
      // Goblin houses
      { kind: 'goblin_hut', dx: -116, dy: -74, colW: 44, colH: 28, colOy: -2, solid: true },
      { kind: 'goblin_hut', dx: 116, dy: -74, colW: 44, colH: 28, colOy: -2, solid: true },
      { kind: 'goblin_hut', dx: -124, dy: 4, colW: 44, colH: 28, colOy: -2, solid: true },
      { kind: 'goblin_hut', dx: 124, dy: 4, colW: 44, colH: 28, colOy: -2, solid: true },
      // Workshop, Food Storage, Training, Pen, Mine, Market, Cage
      { kind: 'workshop', dx: -112, dy: 82, colW: 48, colH: 26, solid: true },
      { kind: 'food_storage', dx: 112, dy: 82, colW: 46, colH: 26, solid: true },
      { kind: 'training_ground', dx: -56, dy: 72, colW: 0, colH: 0, solid: false },
      { kind: 'animal_pen', dx: 56, dy: 74, colW: 46, colH: 28, solid: false },
      { kind: 'mine_area', dx: -146, dy: -28, colW: 24, colH: 16, solid: false },
      { kind: 'cage', dx: 64, dy: -26, colW: 28, colH: 18, solid: true },
    ];
    if (hasMarket) structures.push({ kind: 'market', dx: -64, dy: -22, colW: 36, colH: 20, solid: true });
    return {
      radiusTiles: 8,
      structures,
      stations: {
        bonfire: { dx: 0, dy: 24 },
        chief: { dx: 0, dy: -62 },
        workshop: { dx: -92, dy: 102 },
        training: { dx: -56, dy: 76 },
        storage: { dx: 98, dy: 104 },
        market: hasMarket ? { dx: -64, dy: 2 } : null,
        mine: { dx: -142, dy: -16 },
        gate: { dx: 0, dy: ry - 18 },
        tower: { dx: -rx + 28, dy: -ry + 30 },
        pen: { dx: 56, dy: 82 },
      },
    };
  }

  if (kind === 'raider_outpost') {
    const rx = 168;
    const ry = 136;
    const structures: GoblinStructure[] = [
      ...buildFenceRing(rx, ry, 38),
      { kind: 'watchtower', dx: 0, dy: -ry + 10, colW: 32, colH: 22, solid: true },
      { kind: 'watchtower', dx: rx - 14, dy: ry - 16, colW: 30, colH: 20, solid: true },
      { kind: 'chief_house', dx: -96, dy: -68, colW: 66, colH: 34, colOy: -4, solid: true },
      { kind: 'bonfire', dx: 0, dy: 2, colW: 24, colH: 14, solid: true },
      { kind: 'totem', dx: -26, dy: -18, colW: 12, colH: 10, solid: true },
      { kind: 'goblin_hut', dx: 96, dy: -66, colW: 44, colH: 28, solid: true },
      { kind: 'goblin_hut', dx: 108, dy: 12, colW: 44, colH: 28, solid: true },
      { kind: 'goblin_hut', dx: -108, dy: 14, colW: 44, colH: 28, solid: true },
      { kind: 'workshop', dx: -84, dy: 78, colW: 48, colH: 26, solid: true },
      { kind: 'training_ground', dx: 54, dy: 68, colW: 0, colH: 0, solid: false },
      { kind: 'food_storage', dx: 92, dy: 78, colW: 44, colH: 24, solid: true },
      { kind: 'animal_pen', dx: -30, dy: -74, colW: 46, colH: 28, solid: false },
      { kind: 'mine_area', dx: 132, dy: -26, colW: 24, colH: 16, solid: false },
      { kind: 'cage', dx: 52, dy: -18, colW: 28, colH: 18, solid: true },
    ];
    return {
      radiusTiles: 7,
      structures,
      stations: {
        bonfire: { dx: 0, dy: 26 },
        chief: { dx: -88, dy: -38 },
        workshop: { dx: -76, dy: 96 },
        training: { dx: 54, dy: 74 },
        storage: { dx: 86, dy: 96 },
        market: null,
        mine: { dx: 126, dy: -12 },
        gate: { dx: 0, dy: ry - 18 },
        tower: { dx: 22, dy: -ry + 28 },
        pen: { dx: -30, dy: -56 },
      },
    };
  }

  if (kind === 'swamp_village') {
    const rx = 166;
    const ry = 132;
    const structures: GoblinStructure[] = [
      ...buildFenceRing(rx, ry, 38),
      { kind: 'watchtower', dx: -rx + 12, dy: ry - 16, colW: 30, colH: 20, solid: true },
      { kind: 'chief_house', dx: 0, dy: -78, colW: 66, colH: 34, colOy: -4, solid: true },
      { kind: 'bonfire', dx: 0, dy: 4, colW: 24, colH: 14, solid: true },
      { kind: 'totem', dx: 26, dy: -18, colW: 12, colH: 10, solid: true },
      { kind: 'goblin_hut', dx: -102, dy: -62, colW: 44, colH: 28, solid: true },
      { kind: 'goblin_hut', dx: 102, dy: -62, colW: 44, colH: 28, solid: true },
      { kind: 'goblin_hut', dx: -112, dy: 20, colW: 44, colH: 28, solid: true },
      { kind: 'food_storage', dx: 104, dy: 20, colW: 46, colH: 26, solid: true },
      { kind: 'workshop', dx: -82, dy: 74, colW: 46, colH: 24, solid: true },
      { kind: 'animal_pen', dx: 82, dy: 74, colW: 46, colH: 28, solid: false },
      { kind: 'training_ground', dx: -52, dy: -12, colW: 0, colH: 0, solid: false },
      { kind: 'mine_area', dx: 128, dy: -16, colW: 24, colH: 16, solid: false },
      { kind: 'cage', dx: 56, dy: -22, colW: 28, colH: 18, solid: true },
    ];
    if (hasMarket) structures.push({ kind: 'market', dx: -44, dy: 68, colW: 36, colH: 20, solid: true });
    return {
      radiusTiles: 7,
      structures,
      stations: {
        bonfire: { dx: 0, dy: 28 },
        chief: { dx: 0, dy: -48 },
        workshop: { dx: -76, dy: 92 },
        training: { dx: -52, dy: 4 },
        storage: { dx: 96, dy: 42 },
        market: hasMarket ? { dx: -44, dy: 86 } : null,
        mine: { dx: 122, dy: -2 },
        gate: { dx: 0, dy: ry - 18 },
        tower: { dx: -rx + 28, dy: ry - 24 },
        pen: { dx: 82, dy: 82 },
      },
    };
  }

  // forest_camp & cave_settlement
  const isCave = kind === 'cave_settlement';
  const rx = isCave ? 158 : 162;
  const ry = isCave ? 128 : 132;
  const structures: GoblinStructure[] = [
    ...buildFenceRing(rx, ry, 36),
    { kind: 'watchtower', dx: rx - 14, dy: -ry + 14, colW: 30, colH: 20, solid: true },
    { kind: 'chief_house', dx: 0, dy: -74, colW: 64, colH: 34, colOy: -4, solid: true },
    { kind: 'bonfire', dx: 0, dy: 2, colW: 24, colH: 14, solid: true },
    { kind: 'totem', dx: -24, dy: -16, colW: 12, colH: 10, solid: true },
    { kind: 'goblin_hut', dx: -98, dy: -56, colW: 44, colH: 28, solid: true },
    { kind: 'goblin_hut', dx: 98, dy: -56, colW: 44, colH: 28, solid: true },
    { kind: 'goblin_hut', dx: -102, dy: 22, colW: 44, colH: 28, solid: true },
    { kind: 'food_storage', dx: 100, dy: 20, colW: 44, colH: 24, solid: true },
    { kind: 'workshop', dx: -76, dy: 74, colW: 46, colH: 24, solid: true },
    { kind: 'training_ground', dx: 52, dy: 68, colW: 0, colH: 0, solid: false },
    { kind: 'animal_pen', dx: -52, dy: -14, colW: 44, colH: 26, solid: false },
    { kind: 'mine_area', dx: isCave ? 118 : -122, dy: isCave ? -18 : -18, colW: 24, colH: 16, solid: false },
    { kind: 'cage', dx: 58, dy: -16, colW: 28, colH: 18, solid: true },
  ];
  if (hasMarket) structures.push({ kind: 'market', dx: 92, dy: 74, colW: 36, colH: 20, solid: true });
  return {
    radiusTiles: 7,
    structures,
    stations: {
      bonfire: { dx: 0, dy: 26 },
      chief: { dx: 0, dy: -46 },
      workshop: { dx: -72, dy: 92 },
      training: { dx: 52, dy: 74 },
      storage: { dx: 96, dy: 42 },
      market: hasMarket ? { dx: 92, dy: 92 } : null,
      mine: { dx: isCave ? 114 : -118, dy: -4 },
      gate: { dx: 0, dy: ry - 18 },
      tower: { dx: rx - 28, dy: -ry + 30 },
      pen: { dx: -52, dy: 4 },
    },
  };
}

// Cache layouts by tribeId + kind + traderFlag so zero allocations happen during collision/render!
const layoutCache = new Map<string, GoblinSettlementLayout>();

export function getCachedGoblinLayout(tribe: GoblinTribe): GoblinSettlementLayout {
  const key = `${tribe.id}|${tribe.kind}|${tribe.traders > 0 ? 1 : 0}`;
  let cached = layoutCache.get(key);
  if (!cached) {
    cached = getGoblinSettlementLayout(tribe);
    layoutCache.set(key, cached);
  }
  return cached;
}

/**
 * Physically prepares world terrain for every Goblin tribe:
 * clears overlapping trees/rocks/bushes/logs and replaces water/lava inside the footprint
 * with solid dirt/stone ground + entrance road so buildings never float on water or hide under trees!
 */
export function clearGoblinSettlementTerrain(
  world: WorldData,
  tribes: GoblinTribe[],
  dirtTile: TileType,
  stoneTile: TileType,
  pathTile: TileType
): boolean {
  if (!tribes.length) return false;
  let removedAny = false;
  const w = world.width;
  const h = world.height;
  const removeIds = new Set<number>();

  for (let ti = 0; ti < tribes.length; ti++) {
    const tribe = tribes[ti];
    const layout = getCachedGoblinLayout(tribe);
    const rx = layout.radiusTiles;
    const ry = Math.max(5, layout.radiusTiles - 1);
    const minX = Math.max(2, tribe.mapTx - rx);
    const maxX = Math.min(w - 3, tribe.mapTx + rx);
    const minY = Math.max(2, tribe.mapTy - ry);
    const maxY = Math.min(h - 3, tribe.mapTy + ry + 2);
    const groundTile =
      tribe.kind === 'mountain_fortress' || tribe.kind === 'cave_settlement' ? stoneTile : dirtTile;

    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        const dx = (tx - tribe.mapTx) / rx;
        const dy = (ty - tribe.mapTy) / ry;
        const inFootprint = dx * dx + dy * dy <= 1.08;
        const isGateRoad = Math.abs(tx - tribe.mapTx) <= 1 && ty >= tribe.mapTy && ty <= maxY;
        const isPlaza = Math.abs(tx - tribe.mapTx) <= 2 && Math.abs(ty - tribe.mapTy) <= 2;
        if (!inFootprint && !isGateRoad) continue;

        const idx = ty * w + tx;
        const cur = world.tiles[idx];
        // Replace deep water, water, and lava with firm ground
        if (cur === TileType.DEEP_WATER || cur === TileType.WATER || cur === TileType.LAVA) {
          world.tiles[idx] = groundTile;
        } else if (isPlaza || isGateRoad) {
          world.tiles[idx] = pathTile;
        } else if (Math.abs(dx) < 0.78 && Math.abs(dy) < 0.78 && cur !== stoneTile && cur !== pathTile) {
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
      if (!removeIds.has(obj.id)) {
        world.objects[write++] = obj;
      }
    }
    world.objects.length = write;
  }

  return removedAny;
}

/**
 * Fast AABB collision query against all solid goblin village structures (huts, chief keep,
 * watchtowers, workshops, storage, palisade walls). Exits in nanoseconds when player is far!
 */
export function isGoblinStructureBlocked(
  tribes: GoblinTribe[],
  left: number,
  top: number,
  right: number,
  bottom: number
): boolean {
  const cxP = (left + right) * 0.5;
  const cyP = (top + bottom) * 0.5;
  const SKIP_SQ = 260 * 260;

  for (let ti = 0; ti < tribes.length; ti++) {
    const tribe = tribes[ti];
    const tx = (tribe.mapTx + 0.5) * TILE_SIZE;
    const ty = (tribe.mapTy + 0.5) * TILE_SIZE;
    const dx = cxP - tx;
    const dy = cyP - ty;
    if (dx * dx + dy * dy > SKIP_SQ) continue;

    const layout = getCachedGoblinLayout(tribe);
    const list = layout.structures;
    for (let si = 0; si < list.length; si++) {
      const st = list[si];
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

export function getGoblinDispositionColor(d: GoblinDisposition): string {
  return d === 'friendly' ? '#a8ff9e' : d === 'aggressive' ? '#ff9d94' : '#ffe680';
}
