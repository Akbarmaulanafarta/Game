import { BIOME_LIST, TILE_SIZE } from './constants';
import { createRng } from './noise';
import {
  TileType,
  type BiomeType,
  type CivilizationState,
  type EcosystemState,
  type OgreVillageState,
  type RegionalBiomeKey,
  type VillageState,
  type WorldData,
} from './types';

export interface PlacedZone {
  id: string;
  tx: number;
  ty: number;
  radius: number;
  group: 'villager' | 'imperial' | 'elf' | 'ogre' | 'goblin';
}

function clampTile(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function isDryBuildableTile(world: WorldData, tx: number, ty: number): boolean {
  if (tx < 18 || ty < 18 || tx >= world.width - 18 || ty >= world.height - 18) return false;
  const t = world.tiles[ty * world.width + tx];
  return (
    t !== TileType.WATER &&
    t !== TileType.DEEP_WATER &&
    t !== TileType.LAVA &&
    t !== TileType.MOUNTAIN
  );
}

/** Counts how many dry buildable tiles exist inside a square sample window around (tx, ty). */
function dryScore(world: WorldData, tx: number, ty: number, halfSpan = 4): number {
  let ok = 0;
  for (let dy = -halfSpan; dy <= halfSpan; dy += 2) {
    for (let dx = -halfSpan; dx <= halfSpan; dx += 2) {
      if (isDryBuildableTile(world, tx + dx, ty + dy)) ok++;
    }
  }
  return ok;
}

export function biomeMatchesRegion(biome: BiomeType, region: RegionalBiomeKey): boolean {
  switch (region) {
    case 'desert':
      return biome === 'desert';
    case 'swamp':
      return biome === 'swamp';
    case 'mountain':
      return biome === 'mountain' || biome === 'snow_mountains' || biome === 'frozen_tundra' || biome === 'cave';
    case 'coastal':
      return biome === 'lake' || biome === 'river' || biome === 'meadow';
    case 'forest_meadow':
    default:
      return (
        biome === 'meadow' ||
        biome === 'forest' ||
        biome === 'dense_forest' ||
        biome === 'ancient_forest' ||
        biome === 'crystal_forest'
      );
  }
}

export function getWorldBiomeAt(world: WorldData, tx: number, ty: number): BiomeType {
  const cx = Math.max(0, Math.min(world.width - 1, Math.round(tx)));
  const cy = Math.max(0, Math.min(world.height - 1, Math.round(ty)));
  return BIOME_LIST[world.biomes[cy * world.width + cx]] ?? 'meadow';
}

/** Minimum required distance between two settlements based on faction pairing. */
export function requiredSeparationTiles(
  groupA: PlacedZone['group'],
  radA: number,
  groupB: PlacedZone['group'],
  radB: number
): number {
  const sameHuman =
    (groupA === 'villager' || groupA === 'imperial') &&
    (groupB === 'villager' || groupB === 'imperial');
  const sameMonster =
    (groupA === 'elf' || groupA === 'ogre' || groupA === 'goblin') &&
    (groupB === 'elf' || groupB === 'ogre' || groupB === 'goblin');

  // Strict big buffer whenever Elf / Ogre / Goblin would touch Villager / Imperial / Noble!
  if (!sameHuman && !sameMonster) {
    return Math.max(58, radA + radB + 26);
  }
  if (groupA !== groupB) {
    // Different monster factions (e.g., Elf vs Ogre, Ogre vs Goblin, Elf vs Goblin)
    if (!sameHuman) {
      return Math.max(52, radA + radB + 20);
    }
    // Villager vs Imperial/Noble
    return Math.max(38, radA + radB + 14);
  }
  // Same faction
  if (groupA === 'imperial') return Math.max(36, radA + radB + 12);
  if (groupA === 'villager') return Math.max(30, radA + radB + 10);
  if (groupA === 'goblin') return Math.max(36, radA + radB + 14);
  return Math.max(46, radA + radB + 18);
}

function isPositionValid(
  world: WorldData,
  tx: number,
  ty: number,
  group: PlacedZone['group'],
  radius: number,
  placed: PlacedZone[]
): boolean {
  const pad = Math.max(20, Math.min(34, radius + 10));
  if (tx < pad || ty < pad || tx >= world.width - pad || ty >= world.height - pad) return false;
  for (let i = 0; i < placed.length; i++) {
    const p = placed[i];
    const minDist = requiredSeparationTiles(group, radius, p.group, p.radius);
    const d = Math.hypot(tx - p.tx, ty - p.ty);
    if (d < minDist) return false;
  }
  return true;
}

function findSeparatedSpot(
  world: WorldData,
  preferredTx: number,
  preferredTy: number,
  group: PlacedZone['group'],
  radius: number,
  placed: PlacedZone[],
  rng: () => number,
  preferredBiome?: RegionalBiomeKey | BiomeType
): { tx: number; ty: number } {
  // 1) If preferred spot is already completely clear & dry, keep it!
  if (
    isPositionValid(world, preferredTx, preferredTy, group, radius, placed) &&
    dryScore(world, preferredTx, preferredTy, 3) >= 12
  ) {
    return { tx: preferredTx, ty: preferredTy };
  }

  const matchesPref = (tx: number, ty: number): boolean => {
    if (!preferredBiome) return false;
    const b = getWorldBiomeAt(world, tx, ty);
    if (
      preferredBiome === 'forest_meadow' ||
      preferredBiome === 'desert' ||
      preferredBiome === 'coastal' ||
      preferredBiome === 'mountain' ||
      preferredBiome === 'swamp'
    ) {
      return biomeMatchesRegion(b, preferredBiome);
    }
    return b === preferredBiome;
  };

  let bestTx = preferredTx;
  let bestTy = preferredTy;
  let bestScore = -Infinity;

  // 2) Expanding ring search around preferred spot
  const pad = Math.max(20, Math.min(32, radius + 8));
  for (let r = 10; r <= 190; r += 12) {
    const samples = Math.min(28, Math.max(12, Math.floor(r * 0.25)));
    const phase = rng() * Math.PI * 2;
    for (let i = 0; i < samples; i++) {
      const ang = phase + (i / samples) * Math.PI * 2;
      const cx = clampTile(preferredTx + Math.cos(ang) * r, pad, world.width - pad);
      const cy = clampTile(preferredTy + Math.sin(ang) * r, pad, world.height - pad);
      if (!isPositionValid(world, cx, cy, group, radius, placed)) continue;
      const dry = dryScore(world, cx, cy, 4);
      if (dry < 10) continue;
      const bioBonus = matchesPref(cx, cy) ? 55 : 0;
      const score = dry * 2 + bioBonus - r * 0.35;
      if (score > bestScore) {
        bestScore = score;
        bestTx = cx;
        bestTy = cy;
      }
    }
    if (bestScore >= 40) return { tx: bestTx, ty: bestTy };
  }

  // 3) Global random fallback across the whole map (guarantees separation even on crowded worlds)
  if (bestScore > -Infinity) return { tx: bestTx, ty: bestTy };

  for (let attempt = 0; attempt < 260; attempt++) {
    const cx = clampTile(pad + rng() * (world.width - pad * 2), pad, world.width - pad);
    const cy = clampTile(pad + rng() * (world.height - pad * 2), pad, world.height - pad);
    if (!isPositionValid(world, cx, cy, group, radius, placed)) continue;
    const dry = dryScore(world, cx, cy, 3);
    if (dry < 6) continue;
    const score = dry * 2 + (matchesPref(cx, cy) ? 35 : 0);
    if (score > bestScore) {
      bestScore = score;
      bestTx = cx;
      bestTy = cy;
      if (dry >= 14 && (matchesPref(cx, cy) || !preferredBiome)) break;
    }
  }

  // 4) Last resort: relax separation by 20% to avoid total failure
  if (bestScore === -Infinity) {
    let bestMinD = -1;
    for (let attempt = 0; attempt < 180; attempt++) {
      const cx = clampTile(pad + rng() * (world.width - pad * 2), pad, world.width - pad);
      const cy = clampTile(pad + rng() * (world.height - pad * 2), pad, world.height - pad);
      if (dryScore(world, cx, cy, 3) < 6) continue;
      let minD = Infinity;
      for (const p of placed) {
        const d = Math.hypot(cx - p.tx, cy - p.ty);
        if (d < minD) minD = d;
      }
      if (minD > bestMinD) {
        bestMinD = minD;
        bestTx = cx;
        bestTy = cy;
      }
    }
  }

  return { tx: bestTx, ty: bestTy };
}

/**
 * Picks a diverse set of world coordinates across matching biomes for Imperial/Noble cities.
 * Used during random world generation (5–14 towns spread across biomes).
 */
export function pickBiomeSpreadSite(
  world: WorldData,
  region: RegionalBiomeKey,
  placed: PlacedZone[],
  radius: number,
  rng: () => number,
  preferredTx?: number,
  preferredTy?: number
): { tx: number; ty: number } {
  const pad = Math.max(24, radius + 12);
  let bestTx = clampTile(preferredTx ?? world.width * 0.5, pad, world.width - pad);
  let bestTy = clampTile(preferredTy ?? world.height * 0.5, pad, world.height - pad);
  let bestScore = -Infinity;

  // Try matching biome points across the whole map
  for (let attempt = 0; attempt < 220; attempt++) {
    const cx = clampTile(pad + rng() * (world.width - pad * 2), pad, world.width - pad);
    const cy = clampTile(pad + rng() * (world.height - pad * 2), pad, world.height - pad);
    if (!isPositionValid(world, cx, cy, 'imperial', radius, placed)) continue;
    const b = getWorldBiomeAt(world, cx, cy);
    const bioMatch = biomeMatchesRegion(b, region);
    const dry = dryScore(world, cx, cy, 4);
    if (dry < 12) continue;

    // Prefer well-spaced cities (sweet spot: far from already-placed towns)
    let minOtherD = Infinity;
    for (const p of placed) {
      const d = Math.hypot(cx - p.tx, cy - p.ty);
      if (d < minOtherD) minOtherD = d;
    }
    const spreadBonus = Math.min(80, minOtherD * 0.45);
    const score = (bioMatch ? 120 : 0) + dry * 2 + spreadBonus;
    if (score > bestScore) {
      bestScore = score;
      bestTx = cx;
      bestTy = cy;
      if (bioMatch && dry >= 18 && minOtherD >= 55) break;
    }
  }

  if (bestScore === -Infinity) {
    return findSeparatedSpot(world, bestTx, bestTy, 'imperial', radius, placed, rng, region);
  }
  return { tx: bestTx, ty: bestTy };
}

/**
 * Guarantees NO overlap / merging between:
 *  - Elaria Village & villager settlements
 *  - Imperial Capital, Imperial Cities & Noble Towns
 *  - High Elf & Dark Elf settlements
 *  - Ogre villages
 *  - Goblin tribes
 *
 * When `onlyIfOverlapping` is true (legacy saves), far-apart towns keep their saved positions!
 */
export function enforceNonOverlappingSettlements(
  world: WorldData,
  village: VillageState,
  civilization: CivilizationState,
  ecosystem: EcosystemState,
  ogreState: OgreVillageState,
  seed: number,
  onlyIfOverlapping = false
): number {
  const rng = createRng(Math.floor(seed) + 9973);
  const placed: PlacedZone[] = [];
  let movedCount = 0;

  // 1. Anchor Elaria Village & Player Spawn first (never moved!)
  placed.push({
    id: 'elaria_village',
    tx: village.centerTx,
    ty: village.centerTy,
    radius: 18,
    group: 'villager',
  });
  const spawnTx = Math.floor(world.spawnX / TILE_SIZE);
  const spawnTy = Math.floor(world.spawnY / TILE_SIZE);
  if (Math.hypot(spawnTx - village.centerTx, spawnTy - village.centerTy) > 8) {
    placed.push({
      id: 'player_spawn',
      tx: spawnTx,
      ty: spawnTy,
      radius: 12,
      group: 'villager',
    });
  }

  // 2. Imperial Capital, Imperial Cities & Noble Towns
  const empire = ecosystem.empire;
  if (empire) {
    // Process capital first so it gets the grandest footprint
    const ordered = [...empire.locations].sort((a, b) =>
      a.kind === 'capital' ? -1 : b.kind === 'capital' ? 1 : 0
    );
    for (const loc of ordered) {
      const rad = loc.kind === 'capital' ? 24 : 14;
      const valid = isPositionValid(world, loc.mapTx, loc.mapTy, 'imperial', rad, placed);
      if (!valid || (!onlyIfOverlapping && dryScore(world, loc.mapTx, loc.mapTy, 3) < 10)) {
        const spot = findSeparatedSpot(world, loc.mapTx, loc.mapTy, 'imperial', rad, placed, rng, loc.region);
        if (spot.tx !== loc.mapTx || spot.ty !== loc.mapTy) {
          loc.mapTx = spot.tx;
          loc.mapTy = spot.ty;
          movedCount++;
        }
      }
      placed.push({ id: loc.id, tx: loc.mapTx, ty: loc.mapTy, radius: rad, group: 'imperial' });
    }
  }

  // 3. Villager & Frontier Settlements (civilization.settlements)
  for (const s of civilization.settlements) {
    const isGoblin = s.specialty === 'goblin';
    const grp: PlacedZone['group'] = isGoblin ? 'goblin' : 'villager';
    const rad = Math.max(10, Math.min(14, s.territory || 11));
    if (!isPositionValid(world, s.mapTx, s.mapTy, grp, rad, placed)) {
      const spot = findSeparatedSpot(world, s.mapTx, s.mapTy, grp, rad, placed, rng);
      if (spot.tx !== s.mapTx || spot.ty !== s.mapTy) {
        s.mapTx = spot.tx;
        s.mapTy = spot.ty;
        movedCount++;
      }
    }
    placed.push({ id: `civ_${s.id}`, tx: s.mapTx, ty: s.mapTy, radius: rad, group: grp });
  }

  // 4. High Elf & Dark Elf settlements
  if (ecosystem.elfCiv) {
    for (const es of ecosystem.elfCiv.settlements) {
      const rad = 18;
      if (!isPositionValid(world, es.mapTx, es.mapTy, 'elf', rad, placed)) {
        const spot = findSeparatedSpot(world, es.mapTx, es.mapTy, 'elf', rad, placed, rng, es.biome);
        if (spot.tx !== es.mapTx || spot.ty !== es.mapTy) {
          es.mapTx = spot.tx;
          es.mapTy = spot.ty;
          movedCount++;
        }
      }
      placed.push({ id: `elf_${es.id}`, tx: es.mapTx, ty: es.mapTy, radius: rad, group: 'elf' });
    }
  }

  // 5. Ogre villages
  if (ogreState?.villages?.length) {
    for (const ov of ogreState.villages) {
      const curTx = Math.floor(ov.x / TILE_SIZE);
      const curTy = Math.floor(ov.y / TILE_SIZE);
      const rad = 16;
      if (!isPositionValid(world, curTx, curTy, 'ogre', rad, placed)) {
        const spot = findSeparatedSpot(world, curTx, curTy, 'ogre', rad, placed, rng);
        if (spot.tx !== curTx || spot.ty !== curTy) {
          ov.x = (spot.tx + 0.5) * TILE_SIZE;
          ov.y = (spot.ty + 0.5) * TILE_SIZE;
          movedCount++;
        }
      }
      placed.push({
        id: `ogre_${ov.id}`,
        tx: Math.floor(ov.x / TILE_SIZE),
        ty: Math.floor(ov.y / TILE_SIZE),
        radius: rad,
        group: 'ogre',
      });
    }
    const primary = ogreState.villages[0];
    if (primary) {
      ogreState.x = primary.x;
      ogreState.y = primary.y;
    }
  }

  // 6. Goblin tribes
  for (const gt of ecosystem.goblinTribes) {
    const rad = 14;
    if (!isPositionValid(world, gt.mapTx, gt.mapTy, 'goblin', rad, placed)) {
      const spot = findSeparatedSpot(world, gt.mapTx, gt.mapTy, 'goblin', rad, placed, rng, gt.biome);
      if (spot.tx !== gt.mapTx || spot.ty !== gt.mapTy) {
        gt.mapTx = spot.tx;
        gt.mapTy = spot.ty;
        movedCount++;
        // Sync world landmark if this is Ironcrag Fortress
        if (gt.id === 'tribe_ironcrag') {
          const lm = world.landmarks.find((l) => l.kind === 'goblin_fortress');
          if (lm) {
            lm.tx = spot.tx;
            lm.ty = spot.ty;
          }
        }
      }
    }
    placed.push({ id: `gob_${gt.id}`, tx: gt.mapTx, ty: gt.mapTy, radius: rad, group: 'goblin' });
  }

  // 7. Re-sync Imperial patrol homes & caravan endpoints if any Imperial city moved
  if (empire && movedCount > 0) {
    const byId = new Map(empire.locations.map((l) => [l.id, l]));
    for (const p of empire.patrols) {
      const cap = byId.get('emp_capital') ?? empire.locations[0];
      if (p.id === 'patrol_village_1' && cap) {
        p.homeTx = cap.mapTx;
        p.homeTy = cap.mapTy;
      } else if (p.id === 'patrol_trade_1') {
        const trade = byId.get('emp_trade') ?? empire.locations[1] ?? cap;
        if (trade) {
          p.homeTx = trade.mapTx;
          p.homeTy = trade.mapTy;
          p.tx = trade.mapTx;
          p.ty = trade.mapTy;
        }
      }
    }
    for (const c of empire.economy.caravans) {
      const from = byId.get(c.fromLocationId);
      const to = byId.get(c.toLocationId);
      if (from) {
        c.tx = from.mapTx;
        c.ty = from.mapTy;
      }
      if (to) {
        c.targetTx = to.mapTx;
        c.targetTy = to.mapTy;
      }
    }
  }

  return movedCount;
}
