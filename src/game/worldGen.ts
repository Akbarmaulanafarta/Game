import {
  BIOME_LIST,
  BONFIRE_MAX_FUEL,
  CAMPFIRE_MAX_FUEL,
  MONSTER_DEFS,
  TILE_SIZE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './constants';
import { createRng, fbm2D } from './noise';
import {
  TileType,
  type Animal,
  type AnimalKind,
  type BiomeType,
  type Critter,
  type Monster,
  type MonsterKind,
  type NpcState,
  type ObjectType,
  type WorldData,
  type WorldObject,
} from './types';

function makeObject(
  id: number,
  type: ObjectType,
  tx: number,
  ty: number,
  variant: number,
  regrowDay?: number,
  chestId?: string
): WorldObject {
  const isTree = type === 'oak_tree' || type === 'pine_tree';
  const isRock = type === 'rock' || type === 'ore_rock' || type === 'iron_rock' || type === 'coal_rock';
  const isGate = type === 'wooden_gate' || type === 'stone_gate';
  const solid =
    isTree ||
    isRock ||
    isGate ||
    type === 'berry_bush' ||
    type === 'log' ||
    type === 'campfire' ||
    type === 'large_bonfire' ||
    type === 'shrine' ||
    type === 'signpost' ||
    type === 'treasure_chest' ||
    type === 'chest' ||
    type === 'workbench' ||
    type === 'furnace' ||
    type === 'cooking_station' ||
    type === 'wooden_house' ||
    type === 'stone_house' ||
    type === 'abandoned_house' ||
    type === 'livestock_barn' ||
    type === 'wooden_fence' ||
    type === 'wooden_wall' ||
    type === 'stone_wall' ||
    type === 'watchtower' ||
    type === 'bench' ||
    type === 'lamp' ||
    type === 'ruin_pillar';

  const maxHp =
    type === 'oak_tree' || type === 'pine_tree'
      ? 6
      : type === 'ore_rock'
        ? 8
        : type === 'iron_rock' || type === 'coal_rock'
          ? 7
          : type === 'rock' || type === 'log'
            ? 5
            : type === 'stone_wall'
              ? 160
              : type === 'stone_gate'
                ? 140
                : type === 'watchtower'
                  ? 120
                  : type === 'wooden_wall'
                    ? 80
                    : type === 'wooden_gate'
                      ? 70
                      : type === 'wooden_fence'
                        ? 50
                        : type === 'stone_house'
                          ? 360
                          : type === 'wooden_house' || type === 'livestock_barn'
                            ? 220
                            : type === 'abandoned_house'
                              ? 180
                              : type === 'defensive_spikes' || type === 'bench'
                                ? 40
                                : 2;

  return {
    id,
    type,
    tx,
    ty,
    variant,
    hp: maxHp,
    maxHp,
    solid,
    hasFruit:
      type === 'berry_bush'
        ? regrowDay === undefined
        : type === 'oak_tree' && variant === 2
          ? regrowDay === undefined
          : undefined,
    opened: type === 'treasure_chest' ? false : undefined,
    isOpen: isGate ? false : undefined,
    fuel:
      type === 'campfire'
        ? CAMPFIRE_MAX_FUEL
        : type === 'large_bonfire'
          ? BONFIRE_MAX_FUEL
          : undefined,
    maxFuel:
      type === 'campfire'
        ? CAMPFIRE_MAX_FUEL
        : type === 'large_bonfire'
          ? BONFIRE_MAX_FUEL
          : undefined,
    shakeTimer: 0,
    flashTimer: 0,
    regrowDay,
    chestId,
  };
}

export function placeWorldObject(
  world: WorldData,
  type: ObjectType,
  tx: number,
  ty: number,
  variant = 0,
  regrowDay?: number,
  chestId?: string
): WorldObject | null {
  if (tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) return null;
  const idx = ty * world.width + tx;
  if (world.objectGrid[idx] !== -1) return null;
  const obj = makeObject(world.nextObjectId++, type, tx, ty, variant, regrowDay, chestId);
  world.objects.push(obj);
  world.objectGrid[idx] = obj.id;
  return obj;
}

export function removeWorldObject(world: WorldData, id: number): WorldObject | null {
  const i = world.objects.findIndex((o) => o.id === id);
  if (i === -1) return null;
  const [removed] = world.objects.splice(i, 1);
  world.objectGrid[removed.ty * world.width + removed.tx] = -1;
  return removed;
}

export function isWaterTile(tile: number): boolean {
  return tile === TileType.WATER || tile === TileType.DEEP_WATER;
}

export function biomeAt(world: WorldData, tx: number, ty: number): BiomeType {
  if (tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) return 'meadow';
  return BIOME_LIST[world.biomes[ty * world.width + tx]] ?? 'meadow';
}

export function generateWorld(seed: number): WorldData {
  const rng = createRng(seed);
  const w = WORLD_WIDTH;
  const h = WORLD_HEIGHT;
  const tiles = new Uint8Array(w * h);
  const tileVariants = new Uint8Array(w * h);
  const biomes = new Uint8Array(w * h);
  const objectGrid = new Int32Array(w * h).fill(-1);

  const cx = Math.floor(w / 2);
  const cy = Math.floor(h / 2);

  const riverFreq = 0.062;
  const riverPhase = rng() * Math.PI * 2;
  const riverBaseX = cx + 15;

  // Four broad serene lakes across the expanded valley
  const lakes = [
    { x: cx - 34, y: cy + 28, rx: 12, ry: 8.5 },
    { x: cx + 40, y: cy + 28, rx: 10.5, ry: 8 },
    { x: cx - 42, y: cy - 8, rx: 8.5, ry: 6.5 },
    { x: cx + 10, y: cy + 44, rx: 10, ry: 6 },
  ];

  // Major landmarks spread across the massive 384×384 world for true long-range exploration
  const ruinsX = cx - 42;
  const ruinsY = cy - 38;
  const mtnX = cx + 44;
  const mtnY = cy - 38;
  const caveX = cx + 68;
  const caveY = cy - 68;
  const secret1X = cx - 52;
  const secret1Y = cy + 44;
  const secret2X = cx + 52;
  const secret2Y = cy + 10;

  // Outer expansion biomes & legendary landmarks
  const ancientForestX = cx - 122;
  const ancientForestY = cy - 94;
  const frozenTundraX = cx - 118;
  const frozenTundraY = cy - 134;
  const snowMtnX = cx + 88;
  const snowMtnY = cy - 124;
  const dragonNestX = cx + 124;
  const dragonNestY = cy - 104;
  const dragonTerritoryX = cx + 128;
  const dragonTerritoryY = cy + 120;
  const desertX = cx + 104;
  const desertY = cy + 78;
  const swampX = cx - 86;
  const swampY = cy + 108;
  const darkForestX = cx - 134;
  const darkForestY = cy + 118;
  const crystalForestX = cx + 118;
  const crystalForestY = cy - 8;
  const goblinFortX = cx - 108;
  const goblinFortY = cy + 72;
  const abandonedCastleX = cx + 8;
  const abandonedCastleY = cy - 130;
  const forgottenVillageX = cx - 124;
  const forgottenVillageY = cy + 10;
  const dungeonX = cx + 22;
  const dungeonY = cy + 126;
  const battlefieldX = cx + 96;
  const battlefieldY = cy - 58;
  const mysteriousTowerX = cx - 72;
  const mysteriousTowerY = cy - 38;

  const bIdx = (b: BiomeType) => BIOME_LIST.indexOf(b);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const elev = fbm2D(x * 0.036, y * 0.036, seed + 17, 4);
      const moist = fbm2D(x * 0.044, y * 0.044, seed + 881, 3);
      const temp = fbm2D(x * 0.022, y * 0.022, seed + 1307, 3);
      const blend = fbm2D(x * 0.12, y * 0.12, seed + 313, 2);
      const detail = rng();
      const edgeDist = Math.min(x, y, w - 1 - x, h - 1 - y);
      const distCenter = Math.hypot(x - cx, y - cy);

      let tile = TileType.GRASS;
      let biome: BiomeType = 'meadow';

      const dSecret1 = Math.hypot(x - secret1X, y - secret1Y) + (blend - 0.5) * 4;
      const dSecret2 = Math.hypot(x - secret2X, y - secret2Y) + (blend - 0.5) * 4;
      const dCave = Math.hypot(x - caveX, y - caveY) + (elev - 0.5) * 7;
      const dMtn = Math.hypot(x - mtnX, y - mtnY) + (elev - 0.5) * 8;
      const dRuins = Math.hypot(x - ruinsX, y - ruinsY) + (moist - 0.5) * 6;

      // Outer epic biome distance fields
      const dVolcanic = Math.hypot(x - dragonNestX, y - dragonNestY) + (elev - 0.5) * 14;
      const dDragonTerr = Math.hypot(x - dragonTerritoryX, y - dragonTerritoryY) + (elev - 0.5) * 14;
      const dFrozen = Math.hypot(x - frozenTundraX, y - frozenTundraY) + (temp - 0.5) * 16;
      const dSnowMtn = Math.hypot(x - snowMtnX, y - snowMtnY) + (elev - 0.5) * 14;
      const dDesert = Math.hypot(x - desertX, y - desertY) + (moist - 0.5) * 16;
      const dSwamp = Math.hypot(x - swampX, y - swampY) + (moist - 0.5) * 14;
      const dDarkForest = Math.hypot(x - darkForestX, y - darkForestY) + (blend - 0.5) * 10;
      const dAncientForest = Math.hypot(x - ancientForestX, y - ancientForestY) + (moist - 0.5) * 12;
      const dCrystalForest = Math.hypot(x - crystalForestX, y - crystalForestY) + (blend - 0.5) * 12;

      if (edgeDist < 3) {
        tile = TileType.DEEP_WATER;
        biome = 'lake';
      } else if (edgeDist < 6) {
        tile = TileType.WATER;
        biome = 'lake';
      } else if (edgeDist < 8 + elev * 2.4) {
        tile = TileType.SAND;
        biome = 'lake';
      } else if (dSecret1 < 8.5 || dSecret2 < 8) {
        tile = blend > 0.58 ? TileType.RUINS_FLOOR : TileType.MEADOW_GRASS;
        biome = 'secret';
      } else if (dCave < 15) {
        tile = TileType.CAVE_FLOOR;
        biome = 'cave';
      } else if (dVolcanic < 38) {
        biome = 'volcanic';
        if (dVolcanic < 11 && elev > 0.54 && blend > 0.58) tile = TileType.LAVA;
        else tile = dVolcanic < 24 || blend > 0.42 ? TileType.VOLCANIC_ROCK : TileType.DRAGON_GROUND;
      } else if (dDragonTerr < 40) {
        biome = 'dragon_territory';
        if (dDragonTerr < 13 && elev > 0.62 && blend > 0.64) tile = TileType.LAVA;
        else tile = blend > 0.35 ? TileType.DRAGON_GROUND : TileType.VOLCANIC_ROCK;
      } else if (dFrozen < 44) {
        biome = 'frozen_tundra';
        tile = dFrozen < 34 || blend > 0.38 ? TileType.SNOW : TileType.MOUNTAIN;
      } else if (dSnowMtn < 36) {
        biome = 'snow_mountains';
        tile = elev > 0.56 || blend > 0.54 ? TileType.SNOW : TileType.MOUNTAIN;
      } else if (dDesert < 48) {
        biome = 'desert';
        tile = dDesert < 42 || blend > 0.4 ? TileType.DESERT_SAND : TileType.SAND;
      } else if (dSwamp < 46) {
        biome = 'swamp';
        tile = dSwamp < 36 && moist > 0.56 && blend > 0.62 ? TileType.WATER : TileType.SWAMP_MUD;
      } else if (dDarkForest < 40) {
        biome = 'dark_forest';
        tile = dDarkForest < 32 || blend > 0.38 ? TileType.DARK_FLOOR : TileType.FOREST_FLOOR;
      } else if (dAncientForest < 42) {
        biome = 'ancient_forest';
        tile = blend > 0.32 ? TileType.FOREST_FLOOR : TileType.DARK_FLOOR;
      } else if (dCrystalForest < 34) {
        biome = 'crystal_forest';
        tile = dCrystalForest < 24 || blend > 0.42 ? TileType.CRYSTAL_FLOOR : TileType.MEADOW_GRASS;
      } else if (dMtn < 26) {
        tile = dMtn < 20 ? TileType.MOUNTAIN : blend > 0.5 ? TileType.MOUNTAIN : TileType.FOREST_FLOOR;
        biome = 'mountain';
      } else if (dRuins < 17) {
        tile = dRuins < 11 ? TileType.RUINS_FLOOR : blend > 0.45 ? TileType.FOREST_FLOOR : TileType.GRASS;
        biome = 'ruins';
      } else if (distCenter > 56 && moist > 0.60) {
        tile = TileType.FOREST_FLOOR;
        biome = 'dense_forest';
      } else if (moist > 0.54 + (blend - 0.5) * 0.08) {
        tile = TileType.FOREST_FLOOR;
        biome = 'forest';
      } else if (moist < 0.43 + (blend - 0.5) * 0.08) {
        tile = TileType.MEADOW_GRASS;
        biome = 'meadow';
      } else {
        tile = TileType.GRASS;
        biome = 'meadow';
      }

      // Stamp special landmark stone floors
      if (Math.hypot(x - abandonedCastleX, y - abandonedCastleY) < 10) {
        tile = TileType.STONE_FLOOR;
        biome = 'ruins';
      } else if (Math.hypot(x - forgottenVillageX, y - forgottenVillageY) < 10) {
        tile = blend > 0.4 ? TileType.DIRT : TileType.RUINS_FLOOR;
        biome = 'ruins';
      } else if (Math.hypot(x - dungeonX, y - dungeonY) < 11) {
        tile = TileType.CAVE_FLOOR;
        biome = 'cave';
      } else if (Math.hypot(x - battlefieldX, y - battlefieldY) < 12) {
        tile = blend > 0.55 ? TileType.DRAGON_GROUND : TileType.DIRT;
      } else if (Math.hypot(x - mysteriousTowerX, y - mysteriousTowerY) < 8) {
        tile = TileType.CRYSTAL_FLOOR;
        biome = 'crystal_forest';
      } else if (Math.hypot(x - goblinFortX, y - goblinFortY) < 11) {
        tile = blend > 0.45 ? TileType.DIRT : TileType.MOUNTAIN;
        biome = 'snow_mountains';
      }

      // Winding wide river running north-south near central valley
      const riverCenter =
        riverBaseX + Math.sin(y * riverFreq + riverPhase) * 10 + Math.cos(y * 0.025) * 4.5;
      const rDist = Math.abs(x - riverCenter);
      if (y > 42 && y < h - 42 && biome !== 'volcanic' && biome !== 'dragon_territory') {
        if (rDist < 3.1) {
          tile = rDist < 1.3 ? TileType.DEEP_WATER : TileType.WATER;
          biome = 'river';
        } else if (rDist < 4.7 && !isWaterTile(tile) && biome !== 'mountain' && biome !== 'cave') {
          tile = rDist < 4.0 || blend > 0.5 ? TileType.SAND : tile;
          biome = 'river';
        }
      }

      // Broad organic lakes
      for (const lake of lakes) {
        const d =
          Math.hypot((x - lake.x) / lake.rx, (y - lake.y) / lake.ry) + (elev - 0.5) * 0.36;
        if (d < 0.86) {
          tile = d < 0.52 ? TileType.DEEP_WATER : TileType.WATER;
          biome = 'lake';
        } else if (d < 1.07 && !isWaterTile(tile)) {
          tile = TileType.SAND;
          biome = 'lake';
        }
      }

      tiles[idx] = tile;
      tileVariants[idx] = Math.floor(detail * 4);
      biomes[idx] = bIdx(biome);
    }
  }

  // Starter plaza clearing
  for (let y = cy - 8; y <= cy + 8; y++) {
    for (let x = cx - 8; x <= cx + 8; x++) {
      const dist = Math.hypot(x - cx, y - cy);
      if (dist <= 7.2) {
        const idx = y * w + x;
        tiles[idx] = dist < 3.0 ? TileType.DIRT : TileType.MEADOW_GRASS;
        biomes[idx] = bIdx('meadow');
      }
    }
  }

  // North & south dirt roads + two wooden river bridges
  for (const bridgeY of [cy, cy - 22]) {
    const startX = cx + 2;
    const endX = cx + 34;
    for (let x = startX; x <= endX; x++) {
      for (let dy = -1; dy <= 0; dy++) {
        const ty = bridgeY + dy;
        if (ty < 4 || ty >= h - 4) continue;
        const idx = ty * w + x;
        if (isWaterTile(tiles[idx])) tiles[idx] = TileType.BRIDGE;
        else if (bridgeY === cy && x < cx + 28) tiles[idx] = TileType.DIRT;
      }
    }
  }

  // Trails toward Ancient Ruins & Hidden Sanctuary
  for (let i = 0; i < 38; i++) {
    const tx = cx - i;
    const ty = cy - Math.floor(i * 0.85);
    const idx = ty * w + tx;
    if (!isWaterTile(tiles[idx])) tiles[idx] = TileType.DIRT;
  }
  for (let i = 0; i < 28; i++) {
    const tx = cx - Math.floor(i * 0.9);
    const ty = cy + Math.floor(i * 0.8);
    const idx = ty * w + tx;
    if (!isWaterTile(tiles[idx])) tiles[idx] = TileType.DIRT;
  }

  const world: WorldData = {
    seed,
    width: w,
    height: h,
    tiles,
    tileVariants,
    biomes,
    objects: [],
    objectGrid,
    spawnX: (cx + 0.5) * TILE_SIZE,
    spawnY: (cy + 0.8) * TILE_SIZE,
    nextObjectId: 1,
    landmarks: [
      { id: 'camp', tx: cx, ty: cy, label: 'Camp', color: '#ffae2b', biome: 'meadow', discovered: true, description: 'Starter campfire and Elaria crossroads.' },
      { id: 'bridge', tx: cx + 15, ty: cy, label: 'River Bridge', color: '#c48f58', biome: 'river', discovered: true, description: 'Eastward crossing to Elaria Village.' },
      { id: 'ancient_ruins', kind: 'ancient_ruins', tx: ruinsX, ty: ruinsY, label: 'Ancient Ruins', color: '#5ef0ed', biome: 'ruins', discovered: false, description: 'Crumbling pillars guarded by spirits and the Ruin Guardian.' },
      { id: 'cave', kind: 'cave', tx: caveX, ty: caveY, label: 'Deepgloam Caverns', color: '#9ea8b0', biome: 'cave', discovered: false, description: 'Underground cavern rich in iron, coal, and cave goblins.' },
      { id: 'secret_sanctuary', kind: 'secret_sanctuary', tx: secret1X, ty: secret1Y, label: 'Hidden Sanctuary', color: '#a8e667', biome: 'secret', discovered: false, description: 'Quiet grove with ancient shrines and treasures.' },
      { id: 'crystal_hollow', tx: secret2X, ty: secret2Y, label: 'Crystal Hollow', color: '#6ec6ff', biome: 'crystal_forest', discovered: false, description: 'Glistening crystal deposit near the eastern shore.' },
      { id: 'abandoned_castle', kind: 'abandoned_castle', tx: abandonedCastleX, ty: abandonedCastleY, label: 'Abandoned Castle', color: '#d4dbe0', biome: 'ruins', discovered: false, description: 'Shattered royal fortress holding forgotten relics.' },
      { id: 'forgotten_village', kind: 'forgotten_village', tx: forgottenVillageX, ty: forgottenVillageY, label: 'Forgotten Village', color: '#d4b483', biome: 'ruins', discovered: false, description: 'Overgrown settlement abandoned during ancient wars.' },
      { id: 'underground_dungeon', kind: 'underground_dungeon', tx: dungeonX, ty: dungeonY, label: 'Underground Dungeon', color: '#b59cff', biome: 'cave', discovered: false, description: 'Deep stone labyrinth frequented by adventurers.' },
      { id: 'goblin_fortress', kind: 'goblin_fortress', tx: goblinFortX, ty: goblinFortY, label: 'Ironcrag Fortress', color: '#78e05a', biome: 'snow_mountains', discovered: false, description: 'Fortified goblin stronghold of Warlord Skar.' },
      { id: 'dragon_nest', kind: 'dragon_nest', tx: dragonNestX, ty: dragonNestY, label: 'Caldera Dragon Nest', color: '#ff6d3d', biome: 'volcanic', discovered: false, description: 'Scorched crater ruled by Ignis the Caldera King.' },
      { id: 'ancient_battlefield', kind: 'ancient_battlefield', tx: battlefieldX, ty: battlefieldY, label: 'Ancient Battlefield', color: '#f0946c', biome: 'dragon_territory', discovered: false, description: 'War-scarred plain littered with iron, bone, and relics.' },
      { id: 'mysterious_tower', kind: 'mysterious_tower', tx: mysteriousTowerX, ty: mysteriousTowerY, label: 'Mysterious Tower', color: '#80e5ff', biome: 'crystal_forest', discovered: false, description: 'Arcane spire humming with crystal energy.' },
      { id: 'swamp_marsh', tx: swampX, ty: swampY, label: 'Rawa Becek', color: '#7ea358', biome: 'swamp', discovered: false, description: 'Rawa berlumpur penuh Tar Belerang, Lumut Rawa, dan Rumah Terbengkalai.' },
    ],
  };

  // Starter camp landmarks
  placeWorldObject(world, 'campfire', cx + 1, cy - 1, 0);
  placeWorldObject(world, 'torch', cx - 3, cy - 1, 0);
  placeWorldObject(world, 'bench', cx + 2, cy + 1, 0);
  placeWorldObject(world, 'signpost', cx + 4, cy - 2, 0);
  placeWorldObject(world, 'workbench', cx - 2, cy - 2, 0);
  placeWorldObject(world, 'shrine', cx - 10, cy - 7, 0);

  // Friendly starter resources near camp (including apple tree!)
  placeWorldObject(world, 'berry_bush', cx - 5, cy + 2, 0);
  placeWorldObject(world, 'berry_bush', cx + 5, cy + 3, 0);
  placeWorldObject(world, 'oak_tree', cx - 6, cy - 3, 2);
  placeWorldObject(world, 'rock', cx + 6, cy - 4, 1);
  placeWorldObject(world, 'iron_rock', cx + 8, cy - 4, 0);
  placeWorldObject(world, 'ore_rock', cx - 7, cy + 5, 0);
  placeWorldObject(world, 'log', cx - 4, cy + 5, 0);
  placeWorldObject(world, 'wildflower', cx + 3, cy + 3, 0);
  placeWorldObject(world, 'wildflower', cx - 2, cy + 4, 1);

  // Place landmark ruins, shrines, pillars & treasure chests across the world
  const stampPillars = (lx: number, ly: number, r = 4) => {
    for (const [dx, dy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
      placeWorldObject(world, 'ruin_pillar', lx + dx, ly + dy, 0);
    }
  };
  stampPillars(ruinsX, ruinsY, 4);
  stampPillars(abandonedCastleX, abandonedCastleY, 6);
  stampPillars(forgottenVillageX, forgottenVillageY, 5);
  stampPillars(dungeonX, dungeonY, 4);
  stampPillars(battlefieldX, battlefieldY, 5);
  stampPillars(mysteriousTowerX, mysteriousTowerY, 3);
  placeWorldObject(world, 'shrine', mysteriousTowerX, mysteriousTowerY - 2, 0);
  placeWorldObject(world, 'shrine', secret1X - 2, secret1Y - 1, 0);
  placeWorldObject(world, 'shrine', abandonedCastleX, abandonedCastleY - 2, 0);
  placeWorldObject(world, 'treasure_chest', ruinsX, ruinsY, 0);
  placeWorldObject(world, 'treasure_chest', caveX, caveY, 0);
  placeWorldObject(world, 'treasure_chest', secret1X, secret1Y, 0);
  placeWorldObject(world, 'treasure_chest', secret2X, secret2Y, 0);
  placeWorldObject(world, 'treasure_chest', abandonedCastleX, abandonedCastleY, 0);
  placeWorldObject(world, 'treasure_chest', forgottenVillageX, forgottenVillageY, 0);
  placeWorldObject(world, 'treasure_chest', dungeonX, dungeonY, 0);
  placeWorldObject(world, 'treasure_chest', battlefieldX, battlefieldY, 0);
  placeWorldObject(world, 'treasure_chest', mysteriousTowerX, mysteriousTowerY, 0);
  placeWorldObject(world, 'treasure_chest', dragonNestX + 3, dragonNestY + 2, 0);
  placeWorldObject(world, 'treasure_chest', goblinFortX + 3, goblinFortY + 2, 0);
  placeWorldObject(world, 'treasure_chest', cx - 22, cy + 16, 0);
  placeWorldObject(world, 'treasure_chest', cx + 28, cy + 18, 0);

  // Place enterable Abandoned Houses (primarily inside Rawa Becek & outer borders)
  const abandonedSpots: [number, number][] = [
    [swampX - 10, swampY - 6],
    [swampX + 12, swampY + 8],
    [swampX - 3, swampY + 18],
    [swampX + 6, swampY - 14],
    [forgottenVillageX + 8, forgottenVillageY + 12],
    [darkForestX + 14, darkForestY - 18],
    [cx - 30, cy + 52],
    [cx + 68, cy + 56],
  ];
  for (const [ax, ay] of abandonedSpots) {
    if (ax > 10 && ay > 10 && ax < w - 10 && ay < h - 10) {
      const idx = ay * w + ax;
      if (isWaterTile(world.tiles[idx])) world.tiles[idx] = TileType.SWAMP_MUD;
      world.objectGrid[idx] = -1;
      const ah = placeWorldObject(world, 'abandoned_house', ax, ay, 0);
      if (ah) ah.locked = true;
      // Ensure walkable doorway tile south of abandoned house
      const southIdx = (ay + 1) * w + ax;
      if (isWaterTile(world.tiles[southIdx])) world.tiles[southIdx] = TileType.DIRT;
    }
  }

  // Populate procedural biome resources (lean density on far regions so 384×384 stays fast!)
  for (let y = 7; y < h - 7; y++) {
    for (let x = 7; x < w - 7; x++) {
      const idx = y * w + x;
      if (objectGrid[idx] !== -1) continue;
      if (Math.hypot(x - cx, y - cy) < 8.5) continue;
      const tile = tiles[idx];
      if (tile === TileType.DIRT || tile === TileType.BRIDGE || tile === TileType.LAVA) continue;
      if (Math.hypot(x - ruinsX, y - ruinsY) < 2.8) continue;
      if (Math.hypot(x - caveX, y - caveY) < 2.8) continue;
      if (Math.hypot(x - secret1X, y - secret1Y) < 3.0) continue;
      if (Math.hypot(x - secret2X, y - secret2Y) < 2.6) continue;
      if (Math.hypot(x - goblinFortX, y - goblinFortY) < 6.5) continue;
      if (Math.hypot(x - dragonNestX, y - dragonNestY) < 6.5) continue;
      if (Math.hypot(x - dragonTerritoryX, y - dragonTerritoryY) < 5.5) continue;
      if (Math.hypot(x - abandonedCastleX, y - abandonedCastleY) < 4.0) continue;
      if (Math.hypot(x - forgottenVillageX, y - forgottenVillageY) < 4.0) continue;
      if (Math.hypot(x - dungeonX, y - dungeonY) < 3.8) continue;
      if (Math.hypot(x - mysteriousTowerX, y - mysteriousTowerY) < 3.2) continue;

      const biome = BIOME_LIST[biomes[idx]];
      const r = rng();
      const densityMul = Math.hypot(x - cx, y - cy) > 105 ? 0.52 : 0.78;
      if (r > 0.36 * densityMul && tile !== TileType.WATER) continue;

      if (tile === TileType.WATER) {
        if (r < 0.032) placeWorldObject(world, 'lilypad', x, y, r < 0.015 ? 1 : 0);
        else if (r < 0.056) placeWorldObject(world, 'reed', x, y, 0);
        continue;
      }
      if (tile === TileType.DEEP_WATER) continue;

      if (biome === 'secret') {
        if (r < 0.06) placeWorldObject(world, 'ore_rock', x, y, 1);
        else if (r < 0.12) placeWorldObject(world, 'wildflower', x, y, Math.floor(rng() * 4));
        else if (r < 0.16) placeWorldObject(world, 'oak_tree', x, y, 2);
      } else if (biome === 'snow_mountains' || biome === 'frozen_tundra' || tile === TileType.SNOW) {
        if (r < 0.05) placeWorldObject(world, 'pine_tree', x, y, 1);
        else if (r < 0.085) placeWorldObject(world, 'rock', x, y, 0);
        else if (r < 0.115) placeWorldObject(world, 'iron_rock', x, y, 1);
        else if (r < 0.135) placeWorldObject(world, 'coal_rock', x, y, 0);
      } else if (biome === 'desert' || tile === TileType.DESERT_SAND) {
        if (r < 0.025) placeWorldObject(world, 'rock', x, y, 1);
        else if (r < 0.04) placeWorldObject(world, 'ore_rock', x, y, 0);
        else if (r < 0.052) placeWorldObject(world, 'ruin_pillar', x, y, 0);
      } else if (biome === 'swamp' || tile === TileType.SWAMP_MUD) {
        if (r < 0.065) placeWorldObject(world, 'oak_tree', x, y, 0);
        else if (r < 0.105) placeWorldObject(world, 'mushroom', x, y, 1);
        else if (r < 0.145) placeWorldObject(world, 'fiber_tuft', x, y, 0);
        else if (r < 0.165) placeWorldObject(world, 'log', x, y, 0);
      } else if (biome === 'volcanic' || biome === 'dragon_territory' || tile === TileType.VOLCANIC_ROCK || tile === TileType.DRAGON_GROUND) {
        if (r < 0.04) placeWorldObject(world, 'coal_rock', x, y, 1);
        else if (r < 0.075) placeWorldObject(world, 'iron_rock', x, y, 0);
        else if (r < 0.105) placeWorldObject(world, 'ore_rock', x, y, 1);
        else if (r < 0.125) placeWorldObject(world, 'rock', x, y, 1);
      } else if (biome === 'crystal_forest' || tile === TileType.CRYSTAL_FLOOR) {
        if (r < 0.07) placeWorldObject(world, 'ore_rock', x, y, 1);
        else if (r < 0.125) placeWorldObject(world, 'pine_tree', x, y, 1);
        else if (r < 0.16) placeWorldObject(world, 'wildflower', x, y, 3);
      } else if (biome === 'dark_forest' || biome === 'ancient_forest' || tile === TileType.DARK_FLOOR) {
        if (r < 0.14) placeWorldObject(world, rng() > 0.35 ? 'pine_tree' : 'oak_tree', x, y, Math.floor(rng() * 2));
        else if (r < 0.18) placeWorldObject(world, 'mushroom', x, y, 1);
        else if (r < 0.21) placeWorldObject(world, 'log', x, y, 0);
      } else if (tile === TileType.CAVE_FLOOR) {
        if (r < 0.055) placeWorldObject(world, 'ore_rock', x, y, Math.floor(rng() * 2));
        else if (r < 0.11) placeWorldObject(world, 'iron_rock', x, y, Math.floor(rng() * 2));
        else if (r < 0.15) placeWorldObject(world, 'coal_rock', x, y, Math.floor(rng() * 2));
        else if (r < 0.18) placeWorldObject(world, 'mushroom', x, y, 0);
      } else if (tile === TileType.MOUNTAIN) {
        if (r < 0.07) placeWorldObject(world, 'rock', x, y, Math.floor(rng() * 2));
        else if (r < 0.11) placeWorldObject(world, 'iron_rock', x, y, Math.floor(rng() * 2));
        else if (r < 0.14) placeWorldObject(world, 'coal_rock', x, y, Math.floor(rng() * 2));
        else if (r < 0.165) placeWorldObject(world, 'ore_rock', x, y, 0);
        else if (r < 0.19) placeWorldObject(world, 'pine_tree', x, y, 1);
      } else if (tile === TileType.RUINS_FLOOR) {
        if (r < 0.03) placeWorldObject(world, 'ruin_pillar', x, y, 0);
        else if (r < 0.065) placeWorldObject(world, 'ore_rock', x, y, 1);
        else if (r < 0.095) placeWorldObject(world, 'wildflower', x, y, 2);
      } else if (tile === TileType.FOREST_FLOOR) {
        if (r < 0.13) placeWorldObject(world, rng() > 0.42 ? 'pine_tree' : 'oak_tree', x, y, rng() > 0.8 ? 2 : Math.floor(rng() * 2));
        else if (r < 0.16) placeWorldObject(world, 'mushroom', x, y, rng() > 0.5 ? 0 : 1);
        else if (r < 0.18) placeWorldObject(world, 'log', x, y, 0);
        else if (r < 0.205) placeWorldObject(world, 'berry_bush', x, y, 0);
        else if (r < 0.235) placeWorldObject(world, 'fiber_tuft', x, y, Math.floor(rng() * 2));
      } else if (tile === TileType.MEADOW_GRASS) {
        if (r < 0.032) placeWorldObject(world, 'oak_tree', x, y, rng() > 0.55 ? 2 : 0);
        else if (r < 0.06) placeWorldObject(world, 'berry_bush', x, y, 0);
        else if (r < 0.11) placeWorldObject(world, 'wildflower', x, y, Math.floor(rng() * 4));
        else if (r < 0.15) placeWorldObject(world, 'fiber_tuft', x, y, Math.floor(rng() * 2));
        else if (r < 0.17) placeWorldObject(world, 'rock', x, y, 0);
      } else if (tile === TileType.GRASS) {
        if (r < 0.05) placeWorldObject(world, rng() > 0.65 ? 'pine_tree' : 'oak_tree', x, y, Math.floor(rng() * 2));
        else if (r < 0.075) placeWorldObject(world, 'rock', x, y, Math.floor(rng() * 2));
        else if (r < 0.095) placeWorldObject(world, 'iron_rock', x, y, 0);
        else if (r < 0.115) placeWorldObject(world, 'berry_bush', x, y, 0);
        else if (r < 0.15) placeWorldObject(world, 'fiber_tuft', x, y, 0);
      } else if (tile === TileType.SAND) {
        if (r < 0.018) placeWorldObject(world, 'rock', x, y, 0);
      }
    }
  }

  return world;
}

export function spawnCritters(world: WorldData): Critter[] {
  const rng = createRng(world.seed + 999);
  const critters: Critter[] = [];
  const bfColors = ['#ffe97d', '#ffb3cf', '#8ad9ff', '#ffffff'];
  const leafColors = ['#7ac756', '#d6a442', '#d9763c', '#5ca34b'];

  // Daytime butterflies (meadows & grasslands)
  for (let i = 0; i < 28; i++) {
    const tx = 8 + Math.floor(rng() * (world.width - 16));
    const ty = 8 + Math.floor(rng() * (world.height - 16));
    if (isWaterTile(world.tiles[ty * world.width + tx])) continue;
    critters.push({
      kind: 'butterfly',
      x: (tx + 0.5) * TILE_SIZE,
      y: (ty + 0.5) * TILE_SIZE,
      vx: (rng() - 0.5) * 18,
      vy: (rng() - 0.5) * 18,
      timer: 1 + rng() * 3,
      phase: rng() * Math.PI * 2,
      perchTimer: 0,
      color: bfColors[i % bfColors.length],
    });
  }

  // Dragonflies near river/lake shores
  let dragonflies = 0;
  for (let attempt = 0; attempt < 90 && dragonflies < 14; attempt++) {
    const tx = 8 + Math.floor(rng() * (world.width - 16));
    const ty = 8 + Math.floor(rng() * (world.height - 16));
    if (!isWaterTile(world.tiles[ty * world.width + tx])) continue;
    critters.push({
      kind: 'dragonfly',
      x: (tx + 0.5) * TILE_SIZE,
      y: (ty + 0.5) * TILE_SIZE,
      vx: (rng() - 0.5) * 28,
      vy: (rng() - 0.5) * 28,
      timer: 0.8 + rng() * 1.8,
      phase: rng() * Math.PI * 2,
      perchTimer: 0,
      color: dragonflies % 2 === 0 ? '#5ce1e6' : '#8affc1',
    });
    dragonflies++;
  }

  // Clustered night fireflies (Green, Golden, Blue, and rare Magical!)
  const ffMeta: { variant: 'green' | 'golden' | 'blue' | 'magical'; color: string }[] = [
    { variant: 'green', color: '#b4ff6e' },
    { variant: 'golden', color: '#ffe66d' },
    { variant: 'blue', color: '#7ee0ff' },
    { variant: 'magical', color: '#e69cff' },
  ];
  const clusters = 12;
  for (let cl = 0; cl < clusters; cl++) {
    const cx = 10 + Math.floor(rng() * (world.width - 20));
    const cy = 10 + Math.floor(rng() * (world.height - 20));
    if (isWaterTile(world.tiles[cy * world.width + cx])) continue;
    const isMagical = cl === clusters - 1;
    const pick = isMagical ? ffMeta[3] : ffMeta[cl % 3];
    const count = isMagical ? 3 : 4;
    for (let j = 0; j < count; j++) {
      const ox = (rng() - 0.5) * 3.5;
      const oy = (rng() - 0.5) * 3.5;
      critters.push({
        kind: 'firefly',
        variant: pick.variant,
        x: (cx + ox) * TILE_SIZE,
        y: (cy + oy) * TILE_SIZE,
        vx: (rng() - 0.5) * 10,
        vy: (rng() - 0.5) * 10,
        timer: 1.2 + rng() * 3.2,
        phase: rng() * Math.PI * 2,
        perchTimer: 0,
        color: pick.color,
      });
    }
  }

  for (let i = 0; i < 18; i++) {
    const tx = 8 + Math.floor(rng() * (world.width - 16));
    const ty = 8 + Math.floor(rng() * (world.height - 16));
    critters.push({
      kind: 'leaf',
      x: (tx + 0.5) * TILE_SIZE,
      y: (ty + 0.5) * TILE_SIZE,
      vx: 10 + rng() * 14,
      vy: 8 + rng() * 10,
      timer: 2 + rng() * 5,
      phase: rng() * Math.PI * 2,
      color: leafColors[i % leafColors.length],
    });
  }
  for (let i = 0; i < 10; i++) {
    const tx = 10 + Math.floor(rng() * (world.width - 20));
    const ty = 10 + Math.floor(rng() * (world.height - 20));
    critters.push({
      kind: 'bird',
      x: (tx + 0.5) * TILE_SIZE,
      y: (ty + 0.5) * TILE_SIZE,
      vx: (rng() > 0.5 ? 1 : -1) * (24 + rng() * 18),
      vy: (rng() - 0.5) * 10,
      timer: 2 + rng() * 4,
      phase: rng() * Math.PI * 2,
      color: '#4a6070',
    });
  }
  return critters;
}

export function spawnAnimals(world: WorldData): Animal[] {
  const rng = createRng(world.seed + 7777);
  const animals: Animal[] = [];
  let nextId = 1;

  const trySpawn = (
    kind: AnimalKind,
    count: number,
    hp: number,
    colors: string[],
    biomes: BiomeType[],
    variant: 'normal' | 'swamp' | 'exotic' = 'normal'
  ) => {
    let spawned = 0;
    for (let attempt = 0; attempt < 360 && spawned < count; attempt++) {
      const tx = 10 + Math.floor(rng() * (world.width - 20));
      const ty = 10 + Math.floor(rng() * (world.height - 20));
      const idx = ty * world.width + tx;
      if (isWaterTile(world.tiles[idx]) || world.objectGrid[idx] !== -1) continue;
      if (!biomes.includes(biomeAt(world, tx, ty))) continue;
      animals.push({
        id: nextId++,
        kind,
        x: (tx + 0.5) * TILE_SIZE,
        y: (ty + 0.5) * TILE_SIZE,
        vx: 0,
        vy: 0,
        hp,
        maxHp: hp,
        hurtTimer: 0,
        fleeTimer: 0,
        aiTimer: 1 + rng() * 3,
        phase: rng() * Math.PI * 2,
        color: colors[spawned % colors.length],
        hunger: 75 + rng() * 25,
        thirst: 75 + rng() * 25,
        state: kind === 'anaconda' ? 'ambush' : 'wander',
        breedCooldown: 45 + rng() * 60,
        variant,
      });
      spawned++;
    }
  };

  trySpawn('rabbit', 20, 18, ['#e8dfd1', '#b89f82'], ['meadow', 'secret', 'dense_forest', 'snow_mountains', 'frozen_tundra']);
  trySpawn('chicken', 16, 18, ['#f5f0e6', '#d9a466'], ['meadow', 'forest', 'dense_forest'], 'normal');
  trySpawn('wild_cow', 12, 48, ['#f0ebe1', '#c79f79'], ['meadow', 'forest', 'dense_forest'], 'normal');
  trySpawn('wild_sheep', 12, 32, ['#ece8df', '#d4cdc0'], ['meadow', 'forest', 'dense_forest'], 'normal');
  // Hardy swamp-adapted livestock variants near Rawa Becek
  trySpawn('chicken', 5, 22, ['#7c9475', '#8fa382'], ['swamp'], 'swamp');
  trySpawn('wild_cow', 4, 58, ['#5a695c', '#687366'], ['swamp'], 'swamp');
  trySpawn('wild_sheep', 4, 38, ['#88968a', '#96a194'], ['swamp'], 'swamp');
  trySpawn('deer', 16, 38, ['#9e6e43', '#b88352'], ['meadow', 'forest', 'dense_forest', 'ancient_forest', 'crystal_forest', 'secret', 'snow_mountains']);
  trySpawn('wild_snake', 10, 22, ['#5c7d3b', '#4d6b34'], ['meadow', 'forest', 'dense_forest', 'swamp']);
  trySpawn('anaconda', 8, 65, ['#486631', '#3b572d'], ['swamp', 'forest', 'dense_forest', 'ancient_forest']);
  return animals;
}

export function spawnInitialMonsters(world: WorldData): Monster[] {
  const rng = createRng(world.seed + 4444);
  const monsters: Monster[] = [];
  let nextId = 1;

  const trySpawn = (kind: MonsterKind, count: number) => {
    const def = MONSTER_DEFS[kind];
    let spawned = 0;
    for (let attempt = 0; attempt < 350 && spawned < count; attempt++) {
      const tx = 10 + Math.floor(rng() * (world.width - 20));
      const ty = 10 + Math.floor(rng() * (world.height - 20));
      const idx = ty * world.width + tx;
      if (isWaterTile(world.tiles[idx]) || world.objectGrid[idx] !== -1) continue;
      if (
        Math.hypot((tx + 0.5) * TILE_SIZE - world.spawnX, (ty + 0.5) * TILE_SIZE - world.spawnY) <
        13 * TILE_SIZE
      ) {
        continue;
      }
      const b = biomeAt(world, tx, ty);
      if (!def.biomes.includes(b)) continue;
      monsters.push({
        id: nextId++,
        kind,
        x: (tx + 0.5) * TILE_SIZE,
        y: (ty + 0.5) * TILE_SIZE,
        homeX: (tx + 0.5) * TILE_SIZE,
        homeY: (ty + 0.5) * TILE_SIZE,
        vx: 0,
        vy: 0,
        hp: def.maxHp,
        maxHp: def.maxHp,
        dir: 'down',
        attackCooldown: 0,
        hurtTimer: 0,
        aiTimer: 1 + rng() * 2,
        phase: rng() * Math.PI * 2,
        aggro: false,
      });
      spawned++;
    }
  };

  trySpawn('slime', 12);
  trySpawn('wild_boar', 9);
  trySpawn('forest_wolf', 8);
  trySpawn('bear', 5);
  trySpawn('skeleton', 8);
  trySpawn('forest_spirit', 5);
  trySpawn('ruin_guardian', 1);
  return monsters;
}

export function createStarterNpc(world: WorldData): NpcState {
  const x = world.spawnX - TILE_SIZE * 2.2;
  const y = world.spawnY + TILE_SIZE * 0.4;
  return {
    id: 'elder_rowan',
    name: 'Elder Rowan',
    x,
    y,
    homeX: x,
    homeY: y,
    targetX: x,
    targetY: y,
    dir: 'right',
    waitTimer: 2,
    animTime: 0,
    dialogue:
      'Welcome to Elaria! Visit the village east of camp to trade and build homes, swim or dive in deep lakes for pearls, and keep fires lit at night—The Stalker fears strong light!',
  };
}
