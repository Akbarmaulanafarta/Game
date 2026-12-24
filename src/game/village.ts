import { ITEMS, PROFESSION_SHOP_POOLS, TILE_SIZE, VILLAGE_BUILDING_DEFS } from './constants';
import {
  TileType,
  type CriminalRecord,
  type CropId,
  type FarmerGardenCell,
  type FarmerGardenPlot,
  type ItemId,
  type Monster,
  type PanicPhase,
  type PersonalityTrait,
  type PlayerAppearance,
  type VillageBuilding,
  type VillageBuildingType,
  type VillageGuardian,
  type Villager,
  type VillagerLifeStage,
  type VillagerProfession,
  type VillagerShopEntry,
  type VillageState,
  type WorldData,
  type WorldObject,
} from './types';
import { createRng } from './noise';
import { isWaterTile } from './worldGen';
import { getLocalScarcityMult } from './worldRealism';
import { moveSmoothWithSteering } from './walkAnim';
import { ensureFixedEntityId, ensureFixedEntityName } from './npcIdentity';

export const MAX_VILLAGE_POPULATION = 22;
const FARMER_GARDEN_CROPS: CropId[] = ['carrot', 'wheat', 'potato', 'tomato', 'strawberry', 'corn'];

export function createInitialCriminalRecord(): CriminalRecord {
  return {
    murders: 0,
    abductions: 0,
    enslavements: 0,
    assaults: 0,
    bounties: 0,
    wantedLevel: 0,
    lastCrimeDay: -1,
    history: [],
  };
}

export function addToSlaveStash(v: Villager, itemId: ItemId, count: number): void {
  if (!Array.isArray(v.slaveStash)) v.slaveStash = [];
  const existing = v.slaveStash.find((s) => s.itemId === itemId);
  if (existing) {
    existing.count = Math.min(99, existing.count + count);
  } else {
    v.slaveStash.push({ itemId, count: Math.min(99, count) });
  }
}

function isTileValidForGarden(world: WorldData, village: VillageState, tx: number, ty: number): boolean {
  if (tx < 3 || ty < 3 || tx >= world.width - 3 || ty >= world.height - 3) return false;
  const tile = world.tiles[ty * world.width + tx];
  if (
    tile === TileType.WATER ||
    tile === TileType.DEEP_WATER ||
    tile === TileType.LAVA ||
    tile === TileType.MOUNTAIN ||
    tile === TileType.BRIDGE ||
    tile === TileType.STONE_FLOOR ||
    tile === TileType.DIRT
  ) {
    return false;
  }
  // Never overwrite any village building footprint (or its doorway pad)
  for (let i = 0; i < village.buildings.length; i++) {
    const b = village.buildings[i];
    if (Math.abs(tx - b.tx) <= 1 && Math.abs(ty - b.ty) <= 1) return false;
  }
  const objId = world.objectGrid[ty * world.width + tx];
  if (objId !== -1) {
    const obj = world.objects.find((o) => o.id === objId);
    if (
      obj &&
      obj.type !== 'wildflower' &&
      obj.type !== 'fiber_tuft' &&
      obj.type !== 'mushroom'
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Ensures every Farmer House has a large rectangular garden plot anchored behind it.
 * Validates each tile so main roads, water, house walls, and player structures are never overwritten.
 */
export function ensureFarmerGardens(
  village: VillageState,
  world: WorldData,
  day = 1,
  onTileDirty?: (tx: number, ty: number) => void
): void {
  if (!Array.isArray(village.farmerGardens)) village.farmerGardens = [];
  const farmerHouses = village.buildings.filter((b) => b.type === 'farmer_house');
  const defaultFarmer = village.villagers.find((v) => v.profession === 'farmer');

  for (const house of farmerHouses) {
    let plot = village.farmerGardens.find((g) => g.houseBuildingId === house.id);
    const assignedFarmer =
      village.villagers.find((v) => v.profession === 'farmer' && (v.homeBuildingId === house.id || v.id === house.ownerId)) ??
      defaultFarmer;

    if (!plot) {
      const width = 6;
      const height = 5;
      // Candidate anchors: behind house (south), north, east, west
      const candidates = [
        { tx: house.tx - 2, ty: house.ty + 2 },
        { tx: house.tx - 2, ty: house.ty - 6 },
        { tx: house.tx + 2, ty: house.ty - 2 },
        { tx: house.tx - 7, ty: house.ty - 2 },
      ];
      let best = candidates[0];
      let bestValid: { dx: number; dy: number }[] = [];
      for (const c of candidates) {
        const valid: { dx: number; dy: number }[] = [];
        for (let dy = 0; dy < height; dy++) {
          for (let dx = 0; dx < width; dx++) {
            if (isTileValidForGarden(world, village, c.tx + dx, c.ty + dy)) {
              valid.push({ dx, dy });
            }
          }
        }
        if (valid.length > bestValid.length) {
          bestValid = valid;
          best = c;
        }
        if (valid.length >= width * height - 4) break;
      }

      if (bestValid.length === 0) continue;

      const cells: FarmerGardenCell[] = bestValid.map((pos, idx) => {
        const cropId = FARMER_GARDEN_CROPS[Math.floor(pos.dy) % FARMER_GARDEN_CROPS.length];
        return {
          dx: pos.dx,
          dy: pos.dy,
          cropId,
          stage: idx % 3 === 0 ? 2 : idx % 2 === 0 ? 1 : 0,
          watered: idx % 2 === 0,
          dayPlanted: day,
        };
      });

      plot = {
        id: `fgarden_${house.id}`,
        farmerId: assignedFarmer?.id ?? house.ownerId ?? 'v_2',
        houseBuildingId: house.id,
        tx: best.tx,
        ty: best.ty,
        width,
        height,
        cells,
      };
      village.farmerGardens.push(plot);
    } else if (assignedFarmer) {
      plot.farmerId = assignedFarmer.id;
    }

    // Re-sync soil tiles cleanly (safe on chunk reload & save load)
    syncFarmerGardenToWorld(plot, village, world, onTileDirty);

    // Point assigned farmer's work anchor to the center of their rectangular garden plot
    if (assignedFarmer && !assignedFarmer.marriedToPlayer && !assignedFarmer.enslavedByPlayer) {
      assignedFarmer.workX = (plot.tx + plot.width * 0.5) * TILE_SIZE;
      assignedFarmer.workY = (plot.ty + plot.height * 0.5) * TILE_SIZE;
    }
  }
}

export function syncFarmerGardenToWorld(
  plot: FarmerGardenPlot,
  village: VillageState,
  world: WorldData,
  onTileDirty?: (tx: number, ty: number) => void
): void {
  for (let i = 0; i < plot.cells.length; i++) {
    const c = plot.cells[i];
    const tx = plot.tx + c.dx;
    const ty = plot.ty + c.dy;
    if (tx < 2 || ty < 2 || tx >= world.width - 2 || ty >= world.height - 2) continue;
    const idx = ty * world.width + tx;
    const cur = world.tiles[idx];
    // Never overwrite roads, bridges, stone floors, water, mountains, or buildings
    if (
      cur === TileType.WATER ||
      cur === TileType.DEEP_WATER ||
      cur === TileType.LAVA ||
      cur === TileType.MOUNTAIN ||
      cur === TileType.BRIDGE ||
      cur === TileType.STONE_FLOOR ||
      cur === TileType.DIRT
    ) {
      continue;
    }
    let blockedByBuilding = false;
    for (let bi = 0; bi < village.buildings.length; bi++) {
      const b = village.buildings[bi];
      if (Math.abs(tx - b.tx) <= 1 && Math.abs(ty - b.ty) <= 1) {
        blockedByBuilding = true;
        break;
      }
    }
    if (blockedByBuilding) continue;

    // Clear soft ground clutter only (flowers, fiber tufts, mushrooms)
    const objId = world.objectGrid[idx];
    if (objId !== -1) {
      const oi = world.objects.findIndex((o) => o.id === objId);
      if (oi !== -1) {
        const ot = world.objects[oi].type;
        if (ot === 'wildflower' || ot === 'fiber_tuft' || ot === 'mushroom') {
          world.objectGrid[idx] = -1;
          world.objects.splice(oi, 1);
        } else {
          continue;
        }
      }
    }
    const desired = c.watered ? TileType.WATERED_SOIL : TileType.TILLED_SOIL;
    if (world.tiles[idx] !== desired) {
      world.tiles[idx] = desired;
      onTileDirty?.(tx, ty);
    }
  }
}

const VILLAGER_NAMES: Record<VillagerProfession, string[]> = {
  farmer: ['Mira', 'Toma', 'Lina'],
  blacksmith: ['Bram', 'Keld', 'Dora'],
  merchant: ['Rowan', 'Sera', 'Oren'],
  carpenter: ['Hale', 'Vero', 'Mina'],
  mason: ['Batu', 'Raka', 'Kira'],
  builder: ['Dain', 'Orla', 'Tarek'],
  fisherman: ['Niko', 'Fina', 'Jor'],
  miner: ['Garr', 'Tavi', 'Bryn'],
  guard: ['Alric', 'Rina', 'Kael'],
  cook: ['Nora', 'Hana', 'Piet'],
};

const PROFESSION_COLORS: Record<VillagerProfession, { shirt: string; pants: string; hair: string }> = {
  farmer: { shirt: '#6ea84c', pants: '#5b422f', hair: '#9c6230' },
  blacksmith: { shirt: '#4d4646', pants: '#2f2b2c', hair: '#3b2416' },
  merchant: { shirt: '#7a4b75', pants: '#4a3d36', hair: '#cfd6db' },
  carpenter: { shirt: '#c9883b', pants: '#4a3a2a', hair: '#5c3b28' },
  mason: { shirt: '#7e868f', pants: '#3b3e42', hair: '#332924' },
  builder: { shirt: '#b87639', pants: '#443d39', hair: '#3b2d22' },
  fisherman: { shirt: '#3f7ea6', pants: '#344c5c', hair: '#694e34' },
  miner: { shirt: '#5b6c7a', pants: '#3b3d42', hair: '#4a3525' },
  guard: { shirt: '#b8423c', pants: '#383d47', hair: '#2c221e' },
  cook: { shirt: '#e8dec6', pants: '#5e493b', hair: '#a56b35' },
};

const VILLAGER_PROFILES: Record<
  VillagerProfession,
  {
    personality: string;
    likes: ItemId[];
    dislikes: ItemId[];
    story: string;
    romanceable: boolean;
    questItem: ItemId;
    questCount: number;
  }
> = {
  farmer: {
    personality: 'Warm & hardworking',
    likes: ['strawberry', 'sunflower', 'apple'],
    dislikes: ['bone', 'slime_gel'],
    story: 'Grew up tending Elaria orchards and dreams of a thriving harvest square.',
    romanceable: true,
    questItem: 'carrot',
    questCount: 4,
  },
  blacksmith: {
    personality: 'Steady & loyal',
    likes: ['iron_ingot', 'coal', 'cooked_meat'],
    dislikes: ['wildflower', 'shell'],
    story: 'Forged the first village gate hinges after surviving a wolf raid.',
    romanceable: true,
    questItem: 'iron_ore',
    questCount: 4,
  },
  merchant: {
    personality: 'Shrewd & curious',
    likes: ['pearl', 'crystal', 'sunflower'],
    dislikes: ['fiber', 'stone'],
    story: 'Traveled from the southern coast to open Elaria’s trading post.',
    romanceable: true,
    questItem: 'pearl',
    questCount: 1,
  },
  carpenter: {
    personality: 'Cheerful & practical',
    likes: ['wood_plank', 'corn_bread', 'berry_juice'],
    dislikes: ['slime_gel', 'coal'],
    story: 'Tukang kayu terampil yang menebang pohon sekitar desa untuk membuat rumah kayu, perabot, dan menara jaga.',
    romanceable: true,
    questItem: 'wood_plank',
    questCount: 5,
  },
  mason: {
    personality: 'Tough & patient',
    likes: ['stone', 'iron_ore', 'cooked_meat'],
    dislikes: ['wildflower', 'slime_gel'],
    story: 'Tukang batu handal yang menambang batu dan bijih untuk membangun dinding batu, rumah batu, serta tungku desa.',
    romanceable: true,
    questItem: 'stone',
    questCount: 8,
  },
  builder: {
    personality: 'Focused & dependable',
    likes: ['stone', 'wood_plank', 'vegetable_soup'],
    dislikes: ['raw_meat', 'slime_gel'],
    story: 'Master mason leading house repairs and the Village Guardian project.',
    romanceable: true,
    questItem: 'stone',
    questCount: 8,
  },
  fisherman: {
    personality: 'Calm & patient',
    likes: ['rare_fish', 'sea_soup', 'kelp'],
    dislikes: ['bone', 'iron_ore'],
    story: 'Knows every calm cove where Golden Koi swim beneath the reeds.',
    romanceable: true,
    questItem: 'raw_fish',
    questCount: 3,
  },
  miner: {
    personality: 'Bold & outspoken',
    likes: ['crystal', 'cooked_meat', 'tonic'],
    dislikes: ['berry', 'wildflower'],
    story: 'Explored the northern caves and heard whispers of the Ruin Guardian.',
    romanceable: true,
    questItem: 'coal',
    questCount: 4,
  },
  guard: {
    personality: 'Brave & vigilant',
    likes: ['cooked_meat', 'iron_ingot', 'healing_potion'],
    dislikes: ['wildflower', 'slime_gel'],
    story: 'Swore to protect every door and villager from night predators.',
    romanceable: true,
    questItem: 'leather',
    questCount: 3,
  },
  cook: {
    personality: 'Kind & nurturing',
    likes: ['tomato', 'strawberry', 'wildflower'],
    dislikes: ['bone', 'iron_ore'],
    story: 'Believes a warm bowl of soup can mend fear after any dark night.',
    romanceable: true,
    questItem: 'berry',
    questCount: 5,
  },
};

const BUILDING_PLAN_ORDER: VillageBuildingType[] = [
  'small_house',
  'farmer_house',
  'stone_house',
  'blacksmith_workshop',
  'blacksmith_house',
  'merchant_house',
  'guard_house',
  'storage',
  'guard_tower',
  'community_hall',
];

function makeStock(profession: VillagerProfession): VillagerShopEntry[] {
  const pool = PROFESSION_SHOP_POOLS[profession];
  return pool.map((item) => {
    const def = ITEMS[item];
    const basePrice = def.buyPrice ?? Math.max(8, Math.round(def.sellPrice * 2.1));
    const count =
      def.rarity === 'epic' ? 1 : def.rarity === 'rare' ? 2 : def.category === 'seeds' ? 10 : 5;
    return { item, count, basePrice };
  });
}

function makeAppearance(profession: VillagerProfession, seed: number): PlayerAppearance {
  const c = PROFESSION_COLORS[profession];
  const skins = ['#fae0c6', '#f2c39c', '#e0a375', '#bd7b4f'];
  const styles: PlayerAppearance['hairStyle'][] = ['short', 'bob', 'long', 'spiky'];
  return {
    skin: skins[seed % skins.length],
    hairStyle: styles[seed % styles.length],
    hairColor: c.hair,
    shirtColor: c.shirt,
    pantsColor: c.pants,
  };
}

function greetingFor(profession: VillagerProfession, name: string): string {
  switch (profession) {
    case 'farmer':
      return `Morning! I'm ${name}. Fresh seeds and harvests keep Elaria fed.`;
    case 'blacksmith':
      return `Need strong steel for night survival? I forge tools, blades, and armor.`;
    case 'merchant':
      return `Rare goods move fast. Trade well or invest in our village!`;
    case 'carpenter':
      return `Aku tukang kayu desa! Saya menebang pohon & kayu tumbang lalu menjual rumah kayu, pagar, peti, serta perabot.`;
    case 'mason':
      return `Aku tukang batu desa! Saya menambang batu & bijih lalu menjual dinding batu, rumah batu, tungku, dan alat batu.`;
    case 'builder':
      return `I build and repair village homes — and help assemble our Stone Guardian!`;
    case 'fisherman':
      return `Deep lakes hold pearls and sunken wood. Watch your stamina out there!`;
    case 'miner':
      return `The mountains and caves hide iron and crystal for stronger gear.`;
    case 'guard':
      return `Stay inside the light after dusk. Touch no one's chest without asking!`;
    case 'cook':
      return `A warm bowl of kelp soup will keep your strength up on long journeys.`;
  }
}

export function createInitialGuardianProject() {
  return {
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
  };
}

export function createInitialVillage(world: WorldData): VillageState {
  const rng = createRng(world.seed + 2207);
  const spawnTx = Math.floor(world.spawnX / TILE_SIZE);
  const spawnTy = Math.floor(world.spawnY / TILE_SIZE);
  const baseAngle = rng() * Math.PI * 2;
  let cx = spawnTx + 9;
  let cy = spawnTy + 1;
  // Pick a dry land spot 9–15 tiles from spawn across seeded directions
  for (let attempt = 0; attempt < 16; attempt++) {
    const angle = baseAngle + attempt * ((Math.PI * 2) / 16);
    const dist = 10 + Math.floor(rng() * 5);
    const candX = Math.max(16, Math.min(world.width - 16, Math.round(spawnTx + Math.cos(angle) * dist)));
    const candY = Math.max(16, Math.min(world.height - 16, Math.round(spawnTy + Math.sin(angle) * dist)));
    let dryCount = 0;
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const t = world.tiles[(candY + dy) * world.width + (candX + dx)];
        if (!isWaterTile(t) && t !== TileType.LAVA && t !== TileType.MOUNTAIN) dryCount++;
      }
    }
    if (dryCount >= 42) {
      cx = candX;
      cy = candY;
      break;
    }
  }

  const buildings: VillageBuilding[] = [
    {
      id: 1,
      type: 'well',
      tx: cx,
      ty: cy,
      stage: 4,
      progress: 100,
      hp: VILLAGE_BUILDING_DEFS.well.maxHp,
      maxHp: VILLAGE_BUILDING_DEFS.well.maxHp,
      ownerId: null,
      needsWood: 4,
      needsStone: 14,
      needsPlanks: 0,
      woodDelivered: 4,
      stoneDelivered: 14,
      planksDelivered: 0,
    },
    {
      id: 2,
      type: 'market',
      tx: cx - 3,
      ty: cy - 2,
      stage: 4,
      progress: 100,
      hp: VILLAGE_BUILDING_DEFS.market.maxHp,
      maxHp: VILLAGE_BUILDING_DEFS.market.maxHp,
      ownerId: null,
      needsWood: 16,
      needsStone: 4,
      needsPlanks: 8,
      woodDelivered: 16,
      stoneDelivered: 4,
      planksDelivered: 8,
    },
    {
      id: 3,
      type: 'small_house',
      tx: cx + 3,
      ty: cy - 2,
      stage: 4,
      progress: 100,
      hp: VILLAGE_BUILDING_DEFS.small_house.maxHp,
      maxHp: VILLAGE_BUILDING_DEFS.small_house.maxHp,
      ownerId: 'v_1',
      interiorId: 'village_b_3',
      needsWood: 14,
      needsStone: 6,
      needsPlanks: 6,
      woodDelivered: 14,
      stoneDelivered: 6,
      planksDelivered: 6,
    },
    {
      id: 4,
      type: 'farmer_house',
      tx: cx + 4,
      ty: cy + 2,
      stage: 2,
      progress: 52,
      hp: VILLAGE_BUILDING_DEFS.farmer_house.maxHp,
      maxHp: VILLAGE_BUILDING_DEFS.farmer_house.maxHp,
      ownerId: 'v_2',
      needsWood: 16,
      needsStone: 6,
      needsPlanks: 8,
      woodDelivered: 12,
      stoneDelivered: 4,
      planksDelivered: 4,
    },
  ];

  for (const b of buildings) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = b.tx + dx;
        const ty = b.ty + dy;
        if (tx > 2 && ty > 2 && tx < world.width - 2 && ty < world.height - 2) {
          const idx = ty * world.width + tx;
          if (world.objectGrid[idx] !== -1) {
            const id = world.objectGrid[idx];
            world.objectGrid[idx] = -1;
            const oi = world.objects.findIndex((o) => o.id === id);
            if (oi !== -1) world.objects.splice(oi, 1);
          }
        }
      }
    }
  }

  const professions: VillagerProfession[] = [
    'merchant',
    'farmer',
    'carpenter',
    'mason',
    'builder',
    'blacksmith',
    'guard',
    'fisherman',
    'miner',
    'cook',
  ];

  const villagers: Villager[] = professions.map((prof, idx) => {
    const angle = (idx / professions.length) * Math.PI * 2;
    const wx = (cx + Math.cos(angle) * 3.2) * TILE_SIZE;
    const wy = (cy + Math.sin(angle) * 2.6) * TILE_SIZE;
    const name = VILLAGER_NAMES[prof][0];
    const profile = VILLAGER_PROFILES[prof];
    return {
      id: `v_${idx + 1}`,
      name,
      profession: prof,
      x: wx,
      y: wy,
      homeX: (cx + (idx % 2 === 0 ? 3 : -2)) * TILE_SIZE,
      homeY: (cy + (idx % 3 === 0 ? -1 : 2)) * TILE_SIZE,
      workX: wx,
      workY: wy,
      targetX: wx,
      targetY: wy,
      dir: 'down',
      animTime: idx * 0.4,
      appearance: makeAppearance(prof, idx),
      activity: prof === 'guard' ? 'patrolling' : 'working',
      activityTimer: 2 + (idx % 4),
      workAccum: 0,
      aiTimer: 0.4 + (idx % 5) * 0.2,
      gold: 80 + idx * 15,
      hunger: 90,
      trust: 20,
      personality: profile.personality,
      likes: profile.likes,
      dislikes: profile.dislikes,
      story: profile.story,
      romanceable: profile.romanceable,
      personalQuestDone: false,
      personalQuestItem: profile.questItem,
      personalQuestCount: profile.questCount,
      homeBuildingId: idx === 0 ? 3 : idx === 1 ? 4 : null,
      shopStock: makeStock(prof),
      hp: prof === 'guard' ? 160 : 85,
      maxHp: prof === 'guard' ? 160 : 85,
      attackCooldown: 0,
      angryTimer: 0,
      dialogue: greetingFor(prof, name),
    };
  });

  world.landmarks.push({
    id: 'elaria_village',
    tx: cx,
    ty: cy,
    label: 'Elaria Village',
    color: '#ffe899',
  });

  const villageState: VillageState = {
    centerTx: cx,
    centerTy: cy,
    wood: 18,
    stone: 14,
    planks: 6,
    food: 16,
    iron: 4,
    crystal: 0,
    gold: 120,
    level: 1,
    reputation: 15,
    raidActive: false,
    raidTimer: 0,
    raidWarningDay: null,
    buildings,
    villagers,
    guardians: [],
    guardianProject: createInitialGuardianProject(),
    nextBuildingId: 5,
    nextVillagerId: villagers.length + 1,
    nextGuardianId: 1,
    farmerGardens: [],
    criminalRecord: createInitialCriminalRecord(),
  };
  ensureFarmerGardens(villageState, world, 1);
  return villageState;
}

/** Upgrades older V4 saves cleanly so no field is ever undefined. */
export function normalizeVillageState(village: VillageState): void {
  if (typeof village.crystal !== 'number') village.crystal = 0;
  if (typeof village.reputation !== 'number') village.reputation = 15;
  if (village.raidWarningDay === undefined) village.raidWarningDay = null;
  if (!Array.isArray(village.guardians)) village.guardians = [];
  if (!village.guardianProject) village.guardianProject = createInitialGuardianProject();
  if (typeof village.nextGuardianId !== 'number') village.nextGuardianId = village.guardians.length + 1;
  if (!Array.isArray(village.farmerGardens)) village.farmerGardens = [];
  if (!village.criminalRecord) {
    village.criminalRecord = createInitialCriminalRecord();
  } else {
    const cr = village.criminalRecord;
    if (typeof cr.murders !== 'number') cr.murders = 0;
    if (typeof cr.abductions !== 'number') cr.abductions = 0;
    if (typeof cr.enslavements !== 'number') cr.enslavements = 0;
    if (typeof cr.assaults !== 'number') cr.assaults = 0;
    if (typeof cr.bounties !== 'number') cr.bounties = 0;
    if (typeof cr.wantedLevel !== 'number') cr.wantedLevel = 0;
    if (typeof cr.lastCrimeDay !== 'number') cr.lastCrimeDay = -1;
    if (!Array.isArray(cr.history)) cr.history = [];
  }

  for (const b of village.buildings) {
    const def = VILLAGE_BUILDING_DEFS[b.type] ?? VILLAGE_BUILDING_DEFS.small_house;
    if (typeof b.maxHp !== 'number') b.maxHp = def.maxHp;
    if (typeof b.hp !== 'number') b.hp = b.maxHp;
  }

  const traits: PersonalityTrait[] = ['accepting', 'romantic', 'traditional', 'independent'];
  const seenVillagerIds = new Set<string>();
  for (let i = 0; i < village.villagers.length; i++) {
    const v = village.villagers[i];
    const prof = v.profession in VILLAGER_PROFILES ? v.profession : 'farmer';
    const profile = VILLAGER_PROFILES[prof];
    let stableId = ensureFixedEntityId(v.id, 'villager', `${prof}_${v.homeBuildingId ?? i}_${i}`);
    if (seenVillagerIds.has(stableId)) {
      stableId = `${stableId}_${i}`;
    }
    seenVillagerIds.add(stableId);
    v.id = stableId;
    v.name = ensureFixedEntityName(v.name, stableId, 'villager');
    if (!v.personality) v.personality = profile.personality;
    if (!v.personalityTrait) v.personalityTrait = traits[i % traits.length];
    if (typeof v.affection !== 'number') v.affection = v.marriedToPlayer ? 80 : Math.min(100, v.trust);
    if (typeof v.jealousy !== 'number') v.jealousy = 0;
    if (typeof v.livesAtPlayerHome !== 'boolean') v.livesAtPlayerHome = Boolean(v.marriedToPlayer);
    if (!Array.isArray(v.likes)) v.likes = profile.likes;
    if (!Array.isArray(v.dislikes)) v.dislikes = profile.dislikes;
    if (!v.story) v.story = profile.story;
    if (typeof v.romanceable !== 'boolean') v.romanceable = profile.romanceable;
    if (!v.personalQuestItem) v.personalQuestItem = profile.questItem;
    if (typeof v.personalQuestCount !== 'number') v.personalQuestCount = profile.questCount;
    if (typeof v.angryTimer !== 'number') v.angryTimer = 0;
    if (typeof v.ageDays !== 'number') v.ageDays = 2 + (i * 2) % 6;
    if (!v.lifeStage) v.lifeStage = ageToLifeStage(v.ageDays);
    if (typeof v.retired !== 'boolean') v.retired = v.lifeStage === 'elder';
    if (typeof v.generation !== 'number') v.generation = 1;
    if (!Array.isArray(v.parentIds)) v.parentIds = [];
    if (!Array.isArray(v.childrenIds)) v.childrenIds = [];
    if (!v.villageId) v.villageId = 'elaria';
    if (v.enslavedByPlayer && !Array.isArray(v.slaveStash)) v.slaveStash = [];
    if (v.enslavedByPlayer && !v.originVillageName && v.originVillageId) {
      v.originVillageName = v.originVillageId;
    }
    if (typeof v.surrendered !== 'boolean') v.surrendered = false;
    if (typeof v.surrenderTimer !== 'number') v.surrenderTimer = 0;
    if (prof === 'farmer' || prof === 'merchant') {
      if (!Array.isArray(v.shopStock)) v.shopStock = makeStock(prof);
      const livestockItems: ItemId[] = [
        'livestock_snare',
        'livestock_chicken_seed',
        'livestock_cow_seed',
        'livestock_sheep_seed',
      ];
      for (const li of livestockItems) {
        if (!v.shopStock.some((s) => s.item === li)) {
          const def = ITEMS[li];
          const basePrice = def.buyPrice ?? Math.max(8, Math.round(def.sellPrice * 2.1));
          const count = li === 'livestock_snare' ? 5 : li === 'livestock_cow_seed' ? 2 : 4;
          v.shopStock.push({ item: li, count, basePrice });
        }
      }
    }
    const roadStormByProf: Partial<Record<VillagerProfession, ItemId[]>> = {
      merchant: ['repair_shovel', 'road_repair_kit', 'mud_boots', 'storm_cloak', 'mini_raft', 'empire_flare'],
      blacksmith: ['repair_shovel'],
      builder: ['repair_shovel', 'road_repair_kit'],
      farmer: ['mud_boots'],
      fisherman: ['mini_raft'],
      guard: ['storm_cloak', 'empire_flare'],
    };
    const extraRoadStorm = roadStormByProf[prof];
    if (extraRoadStorm && Array.isArray(v.shopStock)) {
      for (const ri of extraRoadStorm) {
        if (!v.shopStock.some((s) => s.item === ri)) {
          const def = ITEMS[ri];
          const basePrice = def.buyPrice ?? Math.max(12, Math.round(def.sellPrice * 2.0));
          const count = ri === 'road_repair_kit' ? 5 : ri === 'empire_flare' ? 3 : 2;
          v.shopStock.push({ item: ri, count, basePrice });
        }
      }
    }
  }

  // Ensure village has at least one builder if loaded from an older save
  if (!village.villagers.some((v) => v.profession === 'builder')) {
    const idx = village.nextVillagerId++;
    const wx = (village.centerTx - 2.5) * TILE_SIZE;
    const wy = (village.centerTy + 2.5) * TILE_SIZE;
    const p = VILLAGER_PROFILES.builder;
    village.villagers.push({
      id: `v_${idx}`,
      name: VILLAGER_NAMES.builder[0],
      profession: 'builder',
      x: wx,
      y: wy,
      homeX: wx,
      homeY: wy,
      workX: wx,
      workY: wy,
      targetX: wx,
      targetY: wy,
      dir: 'down',
      animTime: 0,
      appearance: makeAppearance('builder', idx),
      activity: 'working',
      activityTimer: 2,
      workAccum: 0,
      aiTimer: 1,
      gold: 90,
      hunger: 90,
      trust: 20,
      personality: p.personality,
      likes: p.likes,
      dislikes: p.dislikes,
      story: p.story,
      romanceable: p.romanceable,
      personalQuestDone: false,
      personalQuestItem: p.questItem,
      personalQuestCount: p.questCount,
      homeBuildingId: null,
      shopStock: makeStock('builder'),
      hp: 95,
      maxHp: 95,
      attackCooldown: 0,
      angryTimer: 0,
      dialogue: greetingFor('builder', VILLAGER_NAMES.builder[0]),
    });
  }

  // Ensure village has at least one mason (Tukang Batu) if loaded from an older save
  if (!village.villagers.some((v) => v.profession === 'mason')) {
    const idx = village.nextVillagerId++;
    const wx = (village.centerTx + 3.1) * TILE_SIZE;
    const wy = (village.centerTy + 2.8) * TILE_SIZE;
    const p = VILLAGER_PROFILES.mason;
    village.villagers.push({
      id: `v_${idx}`,
      name: VILLAGER_NAMES.mason[0],
      profession: 'mason',
      x: wx,
      y: wy,
      homeX: (village.centerTx + 2.5) * TILE_SIZE,
      homeY: (village.centerTy + 2.0) * TILE_SIZE,
      workX: wx,
      workY: wy,
      targetX: wx,
      targetY: wy,
      dir: 'down',
      animTime: 0.35,
      appearance: makeAppearance('mason', idx),
      activity: 'working',
      activityTimer: 2,
      workAccum: 0,
      aiTimer: 1.2,
      gold: 95,
      hunger: 90,
      trust: 22,
      personality: p.personality,
      likes: p.likes,
      dislikes: p.dislikes,
      story: p.story,
      romanceable: p.romanceable,
      personalQuestDone: false,
      personalQuestItem: p.questItem,
      personalQuestCount: p.questCount,
      homeBuildingId: null,
      shopStock: makeStock('mason'),
      hp: 95,
      maxHp: 95,
      attackCooldown: 0,
      angryTimer: 0,
      dialogue: greetingFor('mason', VILLAGER_NAMES.mason[0]),
    });
  }

  // Ensure carpenter & mason shop stock includes latest wood/stone crafted kits on legacy saves
  for (const v of village.villagers) {
    if (v.profession === 'carpenter' || v.profession === 'mason') {
      const pool = PROFESSION_SHOP_POOLS[v.profession];
      for (const itemId of pool) {
        if (!v.shopStock.some((s) => s.item === itemId)) {
          const def = ITEMS[itemId];
          if (!def) continue;
          const basePrice = def.buyPrice ?? Math.max(8, Math.round(def.sellPrice * 2.1));
          const count = def.rarity === 'epic' ? 1 : def.rarity === 'rare' ? 2 : 3;
          v.shopStock.push({ item: itemId, count, basePrice });
        }
      }
    }
  }
}

export function isVillagerTreeTarget(type: WorldObject['type']): boolean {
  return (
    type === 'oak_tree' ||
    type === 'pine_tree' ||
    type === 'elder_tree' ||
    type === 'mob_tree' ||
    type === 'spirit_tree' ||
    type === 'log'
  );
}

export function isVillagerRockTarget(type: WorldObject['type']): boolean {
  return (
    type === 'rock' ||
    type === 'iron_rock' ||
    type === 'coal_rock' ||
    type === 'ore_rock'
  );
}

function findNearestHarvestObj(
  world: WorldData,
  getObjectById: (id: number) => WorldObject | undefined,
  centerTx: number,
  centerTy: number,
  fromX: number,
  fromY: number,
  isTree: boolean,
  radiusTiles = 14
): WorldObject | null {
  const minTx = Math.max(2, centerTx - radiusTiles);
  const maxTx = Math.min(world.width - 3, centerTx + radiusTiles);
  const minTy = Math.max(2, centerTy - radiusTiles);
  const maxTy = Math.min(world.height - 3, centerTy + radiusTiles);
  let best: WorldObject | null = null;
  let bestDistSq = Infinity;
  for (let ty = minTy; ty <= maxTy; ty++) {
    const row = ty * world.width;
    for (let tx = minTx; tx <= maxTx; tx++) {
      const id = world.objectGrid[row + tx];
      if (id === -1) continue;
      const obj = getObjectById(id);
      if (!obj || obj.hp <= 0) continue;
      if (isTree ? !isVillagerTreeTarget(obj.type) : !isVillagerRockTarget(obj.type)) continue;
      const ox = (obj.tx + 0.5) * TILE_SIZE;
      const oy = (obj.ty + 0.85) * TILE_SIZE;
      const dx = ox - fromX;
      const dy = oy - fromY;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = obj;
      }
    }
  }
  return best;
}

export function ageToLifeStage(ageDays: number): VillagerLifeStage {
  if (ageDays < 2) return 'infant';
  if (ageDays < 4) return 'child';
  if (ageDays < 5) return 'teen';
  if (ageDays < 10) return 'adult';
  return 'elder';
}

export function advanceVillageDay(
  village: VillageState,
  onNews?: (title: string, detail: string) => void,
  onDeath?: (villager: Villager, cause: string) => void
): void {
  const newHeirs: Villager[] = [];
  for (let i = village.villagers.length - 1; i >= 0; i--) {
    const v = village.villagers[i];
    if (v.deathRecorded) continue;
    if (v.marriedToPlayer && v.jealousy && v.jealousy > 0) {
      v.jealousy = Math.max(0, v.jealousy - 6);
    }
    const prevStage = v.lifeStage ?? 'adult';
    const nextAge = (v.ageDays ?? 4) + 1;
    v.ageDays = nextAge;
    const isLongLived = Boolean(v.marriedToPlayer || v.enslavedByPlayer);
    const nextStage: VillagerLifeStage = isLongLived
      ? nextAge >= 18
        ? 'elder'
        : ageToLifeStage(Math.min(nextAge, 9))
      : ageToLifeStage(nextAge);
    v.lifeStage = nextStage;
    if (nextStage === 'elder' && prevStage !== 'elder') {
      v.retired = !isLongLived;
      v.appearance = { ...v.appearance, hairColor: '#cfd6db' };
      onNews?.(`${v.name} Mulai Menua`, `${v.name} telah memasuki masa tua (${nextAge} hari).`);
    } else if (nextStage !== prevStage && (nextStage === 'teen' || nextStage === 'adult')) {
      onNews?.(`${v.name} Tumbuh`, `${v.name} memasuki fase ${nextStage}.`);
    }

    // Exact lifespan rules:
    // - Player spouse & player slave: pass away at ageDays >= 20
    // - Ordinary villagers: age at 10, pass away at ageDays >= 11 and spawn next-gen heir
    const isSpouseOrSlavePass = isLongLived && nextAge >= 20;
    const isVillagerPass = !isLongLived && nextAge >= 11;
    if (isSpouseOrSlavePass) {
      v.deathRecorded = true;
      village.villagers.splice(i, 1);
      onDeath?.(
        v,
        v.marriedToPlayer
          ? 'Berpulang dengan damai di usia 20 hari'
          : 'Meninggal dengan damai di usia 20 hari'
      );
      onNews?.(
        v.marriedToPlayer ? `Duka Mendalam: ${v.name}` : `${v.name} Telah Tiada`,
        v.marriedToPlayer
          ? `Pasanganmu ${v.name} telah berpulang di usia 20 hari. Pemakaman digelar di Makam Elaria.`
          : `Budak ${v.name} telah meninggal di usia 20 hari dan dimakamkan di Makam Elaria.`
      );
      continue;
    }
    if (isVillagerPass) {
      v.deathRecorded = true;
      const heirIdx = village.nextVillagerId++;
      const heirNames = VILLAGER_NAMES[v.profession] ?? ['Aria', 'Toma', 'Mira'];
      const heirName = heirNames[heirIdx % heirNames.length];
      const profile = VILLAGER_PROFILES[v.profession];
      const traits: PersonalityTrait[] = ['accepting', 'romantic', 'traditional', 'independent'];
      const heir: Villager = {
        id: `v_${heirIdx}`,
        name: heirName,
        profession: v.profession,
        x: v.homeX,
        y: v.homeY,
        homeX: v.homeX,
        homeY: v.homeY,
        workX: v.workX,
        workY: v.workY,
        targetX: v.workX,
        targetY: v.workY,
        dir: 'down',
        animTime: 0,
        appearance: makeAppearance(v.profession, heirIdx),
        activity: v.profession === 'guard' ? 'patrolling' : 'working',
        activityTimer: 2,
        workAccum: 0,
        aiTimer: 1,
        gold: 60,
        hunger: 95,
        trust: Math.max(15, Math.round(v.trust * 0.5)),
        affection: 15,
        jealousy: 0,
        personality: profile.personality,
        personalityTrait: traits[heirIdx % traits.length],
        likes: profile.likes,
        dislikes: profile.dislikes,
        story: `Anak dari ${v.name}, meneruskan peran ${v.profession} di Desa Elaria.`,
        romanceable: profile.romanceable,
        personalQuestDone: false,
        personalQuestItem: profile.questItem,
        personalQuestCount: profile.questCount,
        ageDays: 1,
        lifeStage: 'infant',
        retired: false,
        generation: (v.generation ?? 1) + 1,
        parentIds: [v.id],
        childrenIds: [],
        villageId: v.villageId ?? 'elaria',
        homeBuildingId: v.homeBuildingId,
        shopStock: makeStock(v.profession),
        hp: v.profession === 'guard' ? 160 : 85,
        maxHp: v.profession === 'guard' ? 160 : 85,
        attackCooldown: 0,
        angryTimer: 0,
        dialogue: greetingFor(v.profession, heirName),
      };
      newHeirs.push(heir);
      village.villagers.splice(i, 1);
      onDeath?.(v, 'Wafat dengan damai di usia 11 hari');
      onNews?.(
        `Generasi Baru: ${heirName}`,
        `${v.name} berpulang di usia 11 hari. Penerusnya ${heirName} (Gen ${heir.generation}) melanjutkan peran ${v.profession}.`
      );
    }
  }
  for (const h of newHeirs) village.villagers.push(h);

  // Daily Slave Utility Production (harvesting, materials, crafting delivered into saved slaveStash!)
  for (const v of village.villagers) {
    if (!v.enslavedByPlayer) continue;
    if (!Array.isArray(v.slaveStash)) v.slaveStash = [];
    const task = v.slaveTask ?? 'farm';
    if (task === 'farm') {
      const crop: ItemId = v.profession === 'farmer' ? 'carrot' : Math.random() < 0.5 ? 'potato' : 'wheat';
      addToSlaveStash(v, crop, 2 + (Math.random() < 0.4 ? 1 : 0));
      addToSlaveStash(v, 'berry', 1);
    } else if (task === 'haul') {
      addToSlaveStash(v, 'wood', 3);
      addToSlaveStash(v, 'stone', 2);
      if (v.profession === 'miner') addToSlaveStash(v, 'iron_ore', 1);
    } else if (task === 'craft') {
      addToSlaveStash(v, 'wood_plank', 2);
      if (v.profession === 'blacksmith' || v.profession === 'builder') {
        addToSlaveStash(v, 'iron_ingot', 1);
      } else if (v.profession === 'cook') {
        addToSlaveStash(v, 'vegetable_soup', 1);
      } else {
        addToSlaveStash(v, 'rope', 1);
      }
    } else if (task === 'guard' || task === 'bodyguard') {
      village.gold += task === 'bodyguard' ? 4 : 5;
      addToSlaveStash(v, task === 'bodyguard' ? 'cooked_meat' : 'fiber', task === 'bodyguard' ? 1 : 2);
    }
    v.slaveLastWorkDay = (v.slaveLastWorkDay ?? 0) + 1;
  }

  // Advance Farmer garden crops each morning
  if (Array.isArray(village.farmerGardens)) {
    for (const plot of village.farmerGardens) {
      for (const cell of plot.cells) {
        if (cell.watered && cell.stage < 3) {
          cell.stage = Math.min(3, cell.stage + 1);
        }
        cell.watered = Math.random() < 0.3;
      }
    }
  }

  // Bounded Villager Pairing, Marriage & Reproduction (strict cap prevents lag!)
  const eligibleAdults = village.villagers.filter(
    (v) =>
      (v.lifeStage ?? 'adult') === 'adult' &&
      !v.marriedToPlayer &&
      !v.enslavedByPlayer &&
      !v.abductedByPlayer &&
      !v.spouseVillagerId &&
      !v.retired
  );
  if (eligibleAdults.length >= 2 && Math.random() < 0.22) {
    const a = eligibleAdults[0];
    const b = eligibleAdults.find((x) => x.id !== a.id);
    if (b) {
      a.spouseVillagerId = b.id;
      b.spouseVillagerId = a.id;
      onNews?.(
        `Pernikahan Warga: ${a.name} & ${b.name}`,
        `${a.name} (${a.profession}) dan ${b.name} (${b.profession}) resmi menikah di Desa Elaria.`
      );
    }
  }

  if (village.villagers.length < MAX_VILLAGE_POPULATION) {
    const handled = new Set<string>();
    for (const v of village.villagers) {
      if (village.villagers.length >= MAX_VILLAGE_POPULATION) break;
      if (!v.spouseVillagerId || handled.has(v.id)) continue;
      const partner = village.villagers.find((x) => x.id === v.spouseVillagerId);
      if (!partner || partner.abductedByPlayer) continue;
      handled.add(v.id);
      handled.add(partner.id);
      const lastDay = Math.max(v.lastChildDay ?? -99, partner.lastChildDay ?? -99);
      const curDay = v.ageDays ?? 20;
      if (curDay - lastDay >= 8 && Math.random() < 0.14) {
        const childIdx = village.nextVillagerId++;
        const prof = Math.random() < 0.5 ? v.profession : partner.profession;
        const namePool = VILLAGER_NAMES[prof] ?? ['Luma', 'Mira', 'Toma'];
        const childName = `${namePool[childIdx % namePool.length]}`;
        const profile = VILLAGER_PROFILES[prof];
        const traits: PersonalityTrait[] = ['accepting', 'romantic', 'traditional', 'independent'];
        const childId = `v_${childIdx}`;
        const child: Villager = {
          id: childId,
          name: childName,
          profession: prof,
          x: v.homeX,
          y: v.homeY,
          homeX: v.homeX,
          homeY: v.homeY,
          workX: v.workX,
          workY: v.workY,
          targetX: v.homeX,
          targetY: v.homeY,
          dir: 'down',
          animTime: 0,
          appearance: makeAppearance(prof, childIdx),
          activity: 'heading_home',
          activityTimer: 2,
          workAccum: 0,
          aiTimer: 1,
          gold: 15,
          hunger: 95,
          trust: 25,
          affection: 20,
          jealousy: 0,
          personality: profile.personality,
          personalityTrait: traits[childIdx % traits.length],
          likes: profile.likes,
          dislikes: profile.dislikes,
          story: `Anak dari ${v.name} dan ${partner.name}, lahir di Desa Elaria.`,
          romanceable: false,
          personalQuestDone: false,
          personalQuestItem: profile.questItem,
          personalQuestCount: profile.questCount,
          ageDays: 0,
          lifeStage: 'infant',
          retired: false,
          generation: Math.max(v.generation ?? 1, partner.generation ?? 1) + 1,
          parentIds: [v.id, partner.id],
          childrenIds: [],
          villageId: v.villageId ?? 'elaria',
          homeBuildingId: v.homeBuildingId,
          shopStock: makeStock(prof),
          hp: 65,
          maxHp: 65,
          attackCooldown: 0,
          angryTimer: 0,
          dialogue: `Halo! Aku anak dari ${v.name} dan ${partner.name}.`,
        };
        v.childrenIds = [...(v.childrenIds ?? []), childId];
        partner.childrenIds = [...(partner.childrenIds ?? []), childId];
        v.lastChildDay = curDay;
        partner.lastChildDay = curDay;
        village.villagers.push(child);
        onNews?.(
          `Kelahiran Baru: ${childName}`,
          `${v.name} dan ${partner.name} menyambut kelahiran anak mereka (${childName}, Gen ${child.generation}).`
        );
        break; // At most 1 village birth per day
      }
    }
  }
}

export function getDynamicPrice(
  entry: VillagerShopEntry,
  village: VillageState
): { price: number; trend: 'high' | 'low' | 'normal' } {
  const scarceBoost = entry.count <= 1 ? 1.35 : entry.count >= 8 ? 0.85 : 1;
  const levelDiscount = Math.max(0.8, 1 - (village.level - 1) * 0.04);
  const repMod =
    village.reputation >= 50
      ? 0.88
      : village.reputation >= 20
        ? 0.96
        : village.reputation < 0
          ? 1.25
          : 1;
  const localScarcity = getLocalScarcityMult(village, entry.item);
  const price = Math.max(3, Math.round(entry.basePrice * scarceBoost * levelDiscount * repMod * localScarcity));
  const combinedMod = scarceBoost * repMod * localScarcity;
  const trend = combinedMod > 1.08 ? 'high' : combinedMod < 0.92 ? 'low' : 'normal';
  return { price, trend };
}

function isRoadLikeTile(t: TileType): boolean {
  return (
    t === TileType.DIRT ||
    t === TileType.BRIDGE ||
    t === TileType.STONE_FLOOR ||
    t === TileType.RUINS_FLOOR
  );
}

export function findBuildSite(village: VillageState, world: WorldData): { tx: number; ty: number } | null {
  let bestSite: { tx: number; ty: number } | null = null;
  let bestScore = -Infinity;

  for (let r = 3; r <= 14; r++) {
    for (let attempt = 0; attempt < 24; attempt++) {
      const ang = (attempt / 24) * Math.PI * 2 + r * 0.4;
      const tx = Math.round(village.centerTx + Math.cos(ang) * r);
      const ty = Math.round(village.centerTy + Math.sin(ang) * r);
      if (tx < 8 || ty < 8 || tx >= world.width - 8 || ty >= world.height - 8) continue;

      // Building 3x3 footprint must stay dry and strictly off any road tile
      let blocked = false;
      for (let dy = -1; dy <= 1 && !blocked; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const t = world.tiles[(ty + dy) * world.width + (tx + dx)];
          if (isWaterTile(t) || t === TileType.LAVA || t === TileType.MOUNTAIN || isRoadLikeTile(t)) {
            blocked = true;
            break;
          }
        }
      }
      if (blocked) continue;
      if (world.objectGrid[ty * world.width + tx] !== -1) continue;
      if (village.buildings.some((b) => Math.hypot(b.tx - tx, b.ty - ty) < 3.4)) continue;

      // Avoid overlapping village landmarks
      if (village.landmarks?.some((lm) => Math.abs(lm.tx - tx) <= 2 && Math.abs(lm.ty - ty) <= 2)) continue;

      // Measure distance to nearest road tile so buildings line up neatly near roads!
      let minRoadDist = 99;
      for (let dy = -5; dy <= 5; dy++) {
        for (let dx = -5; dx <= 5; dx++) {
          const rx = tx + dx;
          const ry = ty + dy;
          if (rx < 1 || ry < 1 || rx >= world.width - 1 || ry >= world.height - 1) continue;
          if (isRoadLikeTile(world.tiles[ry * world.width + rx])) {
            const d = Math.hypot(dx, dy);
            if (d < minRoadDist) minRoadDist = d;
          }
        }
      }
      const roadProximityBonus = minRoadDist <= 2.6 ? 40 : minRoadDist <= 3.8 ? 28 : minRoadDist <= 5 ? 12 : 0;
      const score = roadProximityBonus - r * 1.6;
      if (score > bestScore) {
        bestScore = score;
        bestSite = { tx, ty };
      }
    }
  }
  return bestSite;
}

export function spawnExtraGuard(village: VillageState): Villager {
  const idx = village.nextVillagerId++;
  const name = VILLAGER_NAMES.guard[idx % VILLAGER_NAMES.guard.length];
  const wx = (village.centerTx + (Math.random() - 0.5) * 3) * TILE_SIZE;
  const wy = (village.centerTy + 2.5) * TILE_SIZE;
  const p = VILLAGER_PROFILES.guard;
  const g: Villager = {
    id: `v_${idx}`,
    name,
    profession: 'guard',
    x: wx,
    y: wy,
    homeX: wx,
    homeY: wy,
    workX: wx,
    workY: wy,
    targetX: wx,
    targetY: wy,
    dir: 'down',
    animTime: 0,
    appearance: makeAppearance('guard', idx),
    activity: 'patrolling',
    activityTimer: 2,
    workAccum: 0,
    aiTimer: 1,
    gold: 75,
    hunger: 90,
    trust: 20,
    personality: p.personality,
    likes: p.likes,
    dislikes: p.dislikes,
    story: p.story,
    romanceable: p.romanceable,
    personalQuestDone: false,
    personalQuestItem: p.questItem,
    personalQuestCount: p.questCount,
    homeBuildingId: null,
    shopStock: makeStock('guard'),
    hp: 165,
    maxHp: 165,
    attackCooldown: 0,
    angryTimer: 0,
    dialogue: greetingFor('guard', name),
  };
  village.villagers.push(g);
  return g;
}

export function createEnslavedVillager(
  village: VillageState,
  opts: {
    name: string;
    profession: VillagerProfession;
    originVillageId: string;
    originVillageName: string;
    x?: number;
    y?: number;
    appearance?: PlayerAppearance;
    task?: Villager['slaveTask'];
  }
): Villager {
  const idx = village.nextVillagerId++;
  const cleanName = ensureFixedEntityName(opts.name, `v_${idx}`, 'villager');
  const wx = typeof opts.x === 'number' && Number.isFinite(opts.x) ? opts.x : (village.centerTx + 0.5) * TILE_SIZE;
  const wy = typeof opts.y === 'number' && Number.isFinite(opts.y) ? opts.y : (village.centerTy + 2.2) * TILE_SIZE;
  const prof = opts.profession;
  const p = VILLAGER_PROFILES[prof];
  const isFighter = prof === 'guard';
  const v: Villager = {
    id: `v_${idx}`,
    name: cleanName,
    profession: prof,
    x: wx,
    y: wy,
    homeX: wx,
    homeY: wy,
    workX: wx,
    workY: wy,
    targetX: wx,
    targetY: wy,
    dir: 'down',
    animTime: 0,
    appearance: opts.appearance ? { ...opts.appearance } : makeAppearance(prof, idx),
    activity: isFighter ? 'patrolling' : 'working',
    activityTimer: 2,
    workAccum: 0,
    aiTimer: 1,
    gold: 25,
    hunger: 90,
    trust: 30,
    affection: 20,
    jealousy: 0,
    fearOfPlayer: 80,
    livesAtPlayerHome: true,
    personality: p.personality,
    personalityTrait: 'accepting',
    likes: p.likes,
    dislikes: p.dislikes,
    story: `Budak asal ${opts.originVillageName}.`,
    romanceable: true,
    personalQuestDone: true,
    personalQuestItem: p.questItem,
    personalQuestCount: p.questCount,
    homeBuildingId: null,
    shopStock: makeStock(prof),
    hp: isFighter ? 165 : 120,
    maxHp: isFighter ? 165 : 120,
    attackCooldown: 0,
    angryTimer: 0,
    ageDays: 4,
    lifeStage: 'adult',
    retired: false,
    generation: 1,
    parentIds: [],
    childrenIds: [],
    villageId: 'elaria',
    originVillageId: opts.originVillageId,
    originVillageName: opts.originVillageName,
    enslavedByPlayer: true,
    abductedByPlayer: false,
    slaveTask: opts.task ?? (isFighter ? 'bodyguard' : 'follow'),
    followTarget: 'player',
    slaveStash: [],
    slaveLastWorkDay: 0,
    surrendered: false,
    surrenderTimer: 0,
    dialogue: `${cleanName} (asal ${opts.originVillageName}) menunggu perintahmu. "Apa tugas hari ini, Tuan?"`,
  };
  village.villagers.push(v);
  return v;
}

export function spawnVillageGuardian(village: VillageState): VillageGuardian {
  const id = `vg_${village.nextGuardianId++}`;
  const x = (village.centerTx + (village.guardians.length % 2 === 0 ? -1.8 : 1.8)) * TILE_SIZE;
  const y = (village.centerTy + 1.5) * TILE_SIZE;
  const g: VillageGuardian = {
    id,
    name: `Sentinel ${village.guardians.length + 1}`,
    x,
    y,
    homeX: village.centerTx * TILE_SIZE,
    homeY: village.centerTy * TILE_SIZE,
    hp: 420,
    maxHp: 420,
    dir: 'down',
    animTime: 0,
    attackCooldown: 0,
    slamTimer: 0,
    slamX: x,
    slamY: y,
    hurtTimer: 0,
  };
  village.guardians.push(g);
  return g;
}

export function updateVillageSimulation(
  village: VillageState,
  world: WorldData,
  playerX: number,
  playerY: number,
  isNight: boolean,
  monsters: Monster[],
  dt: number,
  crimeAlertTimer: number,
  onBuildingComplete: (b: VillageBuilding) => void,
  onHammerSound: (wx: number, wy: number) => void,
  onGuardHitMonster: (m: Monster, damage: number) => void,
  onGuardHitPlayer: (damage: number) => void,
  onMonsterHitBuilding: (b: VillageBuilding, damage: number) => void,
  onGuardianSpawned: (g: VillageGuardian) => void,
  panicMode = false,
  panicPhase: PanicPhase = panicMode ? 'alert' : 'calm',
  extraGuardTarget = 0,
  earlyEvacuation = false,
  isPlayerKing = false,
  onGuardAngryKing?: (guard: Villager) => void,
  isSolidAt?: (x: number, y: number) => boolean,
  isStormWeather = false,
  getObjectById?: (id: number) => WorldObject | undefined,
  onVillagerHarvestHit?: (obj: WorldObject, villager: Villager) => void,
  currentDay = 0,
  onBuildingRepaired?: (b: VillageBuilding) => void,
  isWinterSeason = false
): void {
  // Plan a new building when stockpile is healthy
  const activeBuild = village.buildings.find((b) => b.stage < 4);
  if (!activeBuild && village.buildings.length < 13) {
    const nextType =
      BUILDING_PLAN_ORDER.find((t) => !village.buildings.some((b) => b.type === t)) ?? 'stone_house';
    const def = VILLAGE_BUILDING_DEFS[nextType];
    if (village.wood >= Math.floor(def.wood * 0.4) && village.stone >= Math.floor(def.stone * 0.4)) {
      const site = findBuildSite(village, world);
      if (site) {
        village.buildings.push({
          id: village.nextBuildingId++,
          type: nextType,
          tx: site.tx,
          ty: site.ty,
          stage: 0,
          progress: 0,
          hp: def.maxHp,
          maxHp: def.maxHp,
          ownerId: null,
          needsWood: def.wood,
          needsStone: def.stone,
          needsPlanks: def.planks,
          woodDelivered: 0,
          stoneDelivered: 0,
          planksDelivered: 0,
        });
      }
    }
  }

  // Guardian Project auto-progress once materials are complete
  const gp = village.guardianProject;
  if (gp.active) {
    const matsDone =
      gp.stone >= gp.needsStone &&
      gp.iron >= gp.needsIron &&
      gp.wood >= gp.needsWood &&
      gp.crystal >= gp.needsCrystal;
    if (matsDone) {
      gp.progress = Math.min(100, gp.progress + dt * 5);
      if (gp.progress >= 100) {
        gp.active = false;
        const g = spawnVillageGuardian(village);
        onGuardianSpawned(g);
        // Scale next Guardian project for village growth
        if (village.guardians.length < 3) {
          village.guardianProject = {
            active: true,
            progress: 0,
            stone: 0,
            iron: 0,
            wood: 0,
            crystal: 0,
            needsStone: 45 + village.guardians.length * 15,
            needsIron: 16 + village.guardians.length * 6,
            needsWood: 25 + village.guardians.length * 10,
            needsCrystal: 8 + village.guardians.length * 4,
          };
        }
      }
    }
  }

  // Scale guards automatically when guard_house or high level is reached
  let guardHouseDone = false;
  let damagedBuilding: VillageBuilding | undefined;
  let buildTarget: VillageBuilding | undefined;
  let completeBuildingCount = 0;
  for (let i = 0; i < village.buildings.length; i++) {
    const b = village.buildings[i];
    if (b.stage >= 4) {
      if (!b.dragonDestroyed) completeBuildingCount++;
      if (b.type === 'guard_house' && !b.dragonDestroyed) guardHouseDone = true;
      const canRepair = b.dragonDestroyed
        ? b.dragonRepairEligibleDay !== undefined && currentDay >= b.dragonRepairEligibleDay
        : b.hp < b.maxHp;
      if (!damagedBuilding && canRepair) damagedBuilding = b;
    } else if (!buildTarget) {
      buildTarget = b;
    }
  }
  const targetGuards = (guardHouseDone ? 3 : village.level >= 3 ? 2 : 1) + Math.max(0, Math.min(2, extraGuardTarget));
  let currentGuards = 0;
  for (let i = 0; i < village.villagers.length; i++) {
    if (village.villagers[i].profession === 'guard') currentGuards++;
  }
  if (currentGuards < targetGuards) {
    spawnExtraGuard(village);
  }

  // Monster damage to village buildings during raids
  if (village.raidActive && monsters.length > 0) {
    for (let mi = 0; mi < monsters.length; mi++) {
      const m = monsters[mi];
      if (m.hp <= 0 || m.attackCooldown > 0) continue;
      for (let bi = 0; bi < village.buildings.length; bi++) {
        const b = village.buildings[bi];
        if (b.stage < 4 || b.hp <= 0) continue;
        const dx = m.x - (b.tx + 0.5) * TILE_SIZE;
        const dy = m.y - (b.ty + 0.5) * TILE_SIZE;
        if (dx * dx + dy * dy < 1444) { // 38^2
          m.attackCooldown = 1.6;
          onMonsterHitBuilding(b, m.kind === 'ruin_guardian' ? 28 : 10);
          break;
        }
      }
    }
  }

  // Update Village Guardians (heavy stone-crystal sentinel with AoE shockwave!)
  for (let gi = 0; gi < village.guardians.length; gi++) {
    const g = village.guardians[gi];
    if (g.attackCooldown > 0) g.attackCooldown = Math.max(0, g.attackCooldown - dt);
    if (g.slamTimer > 0) g.slamTimer = Math.max(0, g.slamTimer - dt);
    if (g.hurtTimer > 0) g.hurtTimer = Math.max(0, g.hurtTimer - dt);

    const gdxP = g.x - playerX;
    const gdyP = g.y - playerY;
    const guardianNear = gdxP * gdxP + gdyP * gdyP < 720 * 720;

    let threat: Monster | null = null;
    if (guardianNear || village.raidActive || panicMode) {
      let bestDistSq = (panicMode ? 380 : 260) * (panicMode ? 380 : 260);
      for (let mi = 0; mi < monsters.length; mi++) {
        const m = monsters[mi];
        const dxm = m.x - g.x;
        const dym = m.y - g.y;
        const dSq = dxm * dxm + dym * dym;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          threat = m;
        }
      }
    }

    if (threat) {
      const dx = threat.x - g.x;
      const dy = threat.y - g.y;
      const d = Math.hypot(dx, dy);
      if (d > 30) {
        const sp = 34;
        g.x += (dx / d) * sp * dt;
        g.y += (dy / d) * sp * dt;
        g.animTime += dt * 0.75;
        g.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      }
      if (d <= 54 && g.attackCooldown <= 0) {
        g.attackCooldown = 2.2;
        g.slamTimer = 0.55;
        g.slamX = g.x;
        g.slamY = g.y;
        // Heavy AoE shockwave hits all nearby monsters!
        for (let mi = monsters.length - 1; mi >= 0; mi--) {
          const m = monsters[mi];
          const dxm = m.x - g.x;
          const dym = m.y - g.y;
          if (dxm * dxm + dym * dym <= 78 * 78) {
            onGuardHitMonster(m, 34 + village.level * 5);
          }
        }
      }
    } else if (guardianNear) {
      // Slow patrol around village square & regenerate slowly
      g.hp = Math.min(g.maxHp, g.hp + dt * 2.5);
      const px = g.homeX + Math.cos(g.animTime * 0.25) * 86;
      const py = g.homeY + Math.sin(g.animTime * 0.25) * 64;
      const dx = px - g.x;
      const dy = py - g.y;
      const dSq = dx * dx + dy * dy;
      if (dSq > 16) {
        const d = Math.sqrt(dSq);
        g.x += (dx / d) * 20 * dt;
        g.y += (dy / d) * 20 * dt;
        g.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      }
      g.animTime += dt * 0.55;
    } else {
      g.hp = Math.min(g.maxHp, g.hp + dt * 2.5);
    }
  }

  // Distance-tiered villager simulation with hysteresis & cooldown:
  //   Near (enter <= 520px, exit >= 600px): full AI, combat, animation & smooth movement
  //   Mid  (enter <= 1120px, exit >= 1240px): simplified throttled AI/movement
  //   Far  (> 1240px): paused from movement/AI; only updates economy production timers
  const NEAR_ENTER_SQ = 520 * 520;
  const NEAR_EXIT_SQ = 600 * 600;
  const MID_ENTER_SQ = 1120 * 1120;
  const MID_EXIT_SQ = 1240 * 1240;
  const NEAR_SQ = NEAR_EXIT_SQ;
  let aiBudgetRemaining = 3; // Cap per-frame villager retargeting spikes
  let replanBudgetRemaining = 3; // Cap per-frame stuck replanning spikes
  _villPerfReplans = 0;

  for (let vi = 0; vi < village.villagers.length; vi++) {
    const v = village.villagers[vi];
    if (v.marriedToPlayer && v.livesAtPlayerHome !== false) continue; // Spouse lives in player's house interior!
    const motPre = getVillagerMotion(v);
    if (motPre.lodCooldown > 0) motPre.lodCooldown = Math.max(0, motPre.lodCooldown - dt);
    const dpx = v.x - playerX;
    const dpy = v.y - playerY;
    const distSqToPlayer = dpx * dpx + dpy * dpy;
    if (motPre.lodCooldown <= 0) {
      let nextTier: 1 | 2 | 3 = motPre.lodTier;
      if (motPre.lodTier === 3) {
        if (distSqToPlayer <= NEAR_ENTER_SQ) nextTier = 1;
        else if (distSqToPlayer <= MID_ENTER_SQ) nextTier = 2;
      } else if (motPre.lodTier === 2) {
        if (distSqToPlayer <= NEAR_ENTER_SQ) nextTier = 1;
        else if (distSqToPlayer >= MID_EXIT_SQ) nextTier = 3;
      } else {
        if (distSqToPlayer >= MID_EXIT_SQ) nextTier = 3;
        else if (distSqToPlayer >= NEAR_EXIT_SQ) nextTier = 2;
      }
      if (nextTier !== motPre.lodTier) {
        motPre.lodTier = nextTier;
        motPre.lodCooldown = 0.65 + (vi % 4) * 0.08;
        if (nextTier === 3) {
          motPre.moving = false;
          motPre.wantsMove = false;
          motPre.stuckTimer = 0;
        }
      }
    }
    const isFollowingPlayer = Boolean(
      v.enslavedByPlayer && (v.followTarget === 'player' || v.slaveTask === 'follow')
    );
    const isOnShopDuty = Boolean(
      v.enslavedByPlayer &&
        v.slaveTask === 'shop_duty' &&
        v.assignedShopPlotId &&
        typeof v.assignedShopX === 'number' &&
        typeof v.assignedShopY === 'number'
    );
    const nearCamera = motPre.lodTier === 1 || isFollowingPlayer || isOnShopDuty;
    const midRange = motPre.lodTier <= 2 || isFollowingPlayer || isOnShopDuty;

    if (v.attackCooldown > 0) v.attackCooldown = Math.max(0, v.attackCooldown - dt);
    if (v.swingTimer && v.swingTimer > 0) v.swingTimer = Math.max(0, v.swingTimer - dt);
    if (v.angryTimer && v.angryTimer > 0) v.angryTimer = Math.max(0, v.angryTimer - dt);
    if (motPre.pushedRecentlyTimer > 0) {
      motPre.pushedRecentlyTimer = Math.max(0, motPre.pushedRecentlyTimer - dt);
    }
    const emergencyNow = Boolean(
      panicMode ||
        village.raidActive ||
        (v.panicTimer && v.panicTimer > 0) ||
        v.isEvacuating ||
        v.surrendered ||
        (v.knockbackTimer && v.knockbackTimer > 0)
    );
    if (emergencyNow && motPre.emoteTimer > 0) {
      motPre.emoteTimer = 0;
    } else if (motPre.emoteTimer > 0) {
      // Hold completely still during calm emote/animation (no steering, no waypoint advance, frozen walk-cycle)
      motPre.emoteTimer = Math.max(0, motPre.emoteTimer - dt);
      if (motPre.emoteTimer > 0) {
        v.targetX = v.x;
        v.targetY = v.y;
        motPre.prevX = v.x;
        motPre.prevY = v.y;
        motPre.wantsMove = false;
        motPre.moving = false;
        motPre.stuckTimer = 0;
        // Still let a nearby threat break out immediately in the next block? Check threat cheaply only if monsters exist:
        if (monsters.length > 0 && (nearCamera || village.raidActive || panicMode)) {
          let threatBreak = false;
          const rSq = 135 * 135;
          for (let mi = 0; mi < monsters.length; mi++) {
            const m = monsters[mi];
            if (m.hp <= 0) continue;
            const dxm = m.x - v.x;
            const dym = m.y - v.y;
            if (dxm * dxm + dym * dym < rSq) {
              threatBreak = true;
              break;
            }
          }
          if (threatBreak) {
            motPre.emoteTimer = 0;
          } else {
            v.workAccum += dt;
            continue;
          }
        } else {
          v.workAccum += dt;
          continue;
        }
      }
    }
    v.workAccum += dt;

    // Economy production tick (every ~14s daytime) — runs regardless of distance so village thrives!
    if (v.workAccum >= 14 && !isNight) {
      v.workAccum = 0;
      if (v.profession === 'farmer') {
        // Tend & harvest inside the Farmer's rectangular backyard garden plot
        const garden = village.farmerGardens?.find((g) => g.farmerId === v.id) ?? village.farmerGardens?.[0];
        if (garden && garden.cells.length > 0) {
          const ready = garden.cells.find((c) => c.stage >= 3);
          const dry = garden.cells.find((c) => !c.watered);
          const growing = garden.cells.find((c) => c.stage < 3);
          if (ready) {
            ready.stage = 0;
            ready.watered = true;
            village.food += 3;
            const entry = v.shopStock.find((s) => s.item === ready.cropId || s.item === 'carrot' || s.item === 'berry');
            if (entry && entry.count < 16) entry.count += 1;
          } else if (dry) {
            dry.watered = true;
            village.food += 1;
          } else if (growing) {
            growing.stage = Math.min(3, growing.stage + 1);
            village.food += 1;
          }
        } else {
          village.food += 2;
        }
        const entry = v.shopStock.find((s) => s.item === 'carrot' || s.item === 'berry');
        if (entry && entry.count < 14) entry.count += 1;
      } else if (v.profession === 'carpenter') {
        village.wood += 2;
        village.planks += 1;
        const entry = v.shopStock.find((s) => s.item === 'wood_plank' || s.item === 'wood');
        if (entry && entry.count < 16) entry.count += 1;
      } else if (v.profession === 'mason') {
        village.stone += 2;
        if (Math.random() < 0.25) village.iron += 1;
        const entry = v.shopStock.find((s) => s.item === 'stone' || s.item === 'stone_wall_kit');
        if (entry && entry.count < 14) entry.count += 1;
      } else if (v.profession === 'builder') {
        village.stone += 1;
        village.planks += 1;
      } else if (v.profession === 'miner') {
        village.stone += 2;
        if (Math.random() < 0.35) village.iron += 1;
        if (Math.random() < 0.08) village.crystal += 1;
      } else if (v.profession === 'blacksmith' && village.iron > 0) {
        const entry = v.shopStock.find((s) => s.item === 'iron_ingot');
        if (entry && entry.count < 10) {
          entry.count += 1;
          village.gold += 8;
        }
      } else if (v.profession === 'fisherman') {
        village.food += 1;
        const entry = v.shopStock.find((s) => s.item === 'raw_fish');
        if (entry && entry.count < 12) entry.count += 1;
      } else if (v.profession === 'cook' && village.food > 0) {
        const entry = v.shopStock.find((s) => s.item === 'cooked_fish' || s.item === 'berry_juice');
        if (entry && entry.count < 8) entry.count += 1;
      } else if (v.profession === 'merchant') {
        village.gold += 6;
        const idx = Math.floor(Math.random() * v.shopStock.length);
        const s = v.shopStock[idx];
        if (s && s.count < 8) s.count += 1;
      }
      if (village.food > 4 && Math.random() < 0.25) village.food -= 1;
    }

    // Far villagers pause detailed movement/AI until player returns (economy + indoor/outdoor sync still runs offscreen so they never pop-in when player approaches!)
    if (!midRange && !village.raidActive && !panicMode) {
      // Keep indoor/outdoor visibility cleanly synced offscreen to avoid sudden mass pop-in on approach
      const staysInForWinterOff =
        isWinterSeason &&
        v.profession !== 'guard' &&
        v.profession !== 'merchant' &&
        !v.marriedToPlayer &&
        !v.enslavedByPlayer &&
        (v.lifeStage === 'child' ||
          v.lifeStage === 'infant' ||
          v.lifeStage === 'elder' ||
          ((vi * 17 + (v.id.charCodeAt(v.id.length - 1) || 0)) % 10 < 5));
      if ((isStormWeather || staysInForWinterOff) && v.profession !== 'guard') {
        if (!v.isIndoors) {
          v.sheltered = true;
          v.shelterExitDelay = undefined;
          v.isIndoors = true;
          v.activity = 'sheltered';
          v.x = v.homeX;
          v.y = v.homeY;
          v.targetX = v.homeX;
          v.targetY = v.homeY;
        }
      } else if (isNight && v.profession !== 'guard') {
        if (!v.isIndoors) {
          v.isIndoors = true;
          v.activity = 'sleeping';
          v.x = v.homeX;
          v.y = v.homeY;
          v.targetX = v.homeX;
          v.targetY = v.homeY;
        }
      } else if (v.isIndoors) {
        // Wake smoothly offscreen right outside their home so approaching players see a living village already active
        v.sheltered = false;
        v.shelterExitDelay = undefined;
        v.isIndoors = false;
        v.activity = v.profession === 'guard' ? 'patrolling' : 'working';
        const exitX = v.homeX + ((vi % 3) - 1) * 10;
        const exitY = v.homeY + 12;
        if (!isSolidAt || !isSolidAt(exitX, exitY)) {
          v.x = exitX;
          v.y = exitY;
        }
        v.targetX = v.workX;
        v.targetY = v.workY;
        motPre.nightWalkTimer = 0;
        motPre.stuckTimer = 0;
      }

      if ((v.profession === 'builder' || v.profession === 'carpenter') && buildTarget && !isNight) {
        const matTotal = Math.max(1, buildTarget.needsWood + buildTarget.needsStone + buildTarget.needsPlanks);
        const delivered = buildTarget.woodDelivered + buildTarget.stoneDelivered + buildTarget.planksDelivered;
        if (buildTarget.progress < (delivered / matTotal) * 100) {
          buildTarget.progress = Math.min(100, buildTarget.progress + dt * 2.2);
          const newStage = buildTarget.progress >= 100 ? 4 : buildTarget.progress >= 72 ? 3 : buildTarget.progress >= 44 ? 2 : buildTarget.progress >= 18 ? 1 : 0;
          if (newStage !== buildTarget.stage) {
            buildTarget.stage = newStage;
            if (newStage === 4) {
              buildTarget.hp = buildTarget.maxHp;
              completeBuildingCount++;
              village.level = Math.min(5, 1 + Math.floor(completeBuildingCount / 2));
              onBuildingComplete(buildTarget);
            }
          }
        }
      }
      continue;
    }

    v.aiTimer -= dt;
    if (v.griefTimer && v.griefTimer > 0) {
      v.griefTimer = Math.max(0, v.griefTimer - dt);
      if (v.griefTimer <= 0 && (v.emotionalState === 'sad' || v.emotionalState === 'angry')) {
        v.emotionalState = 'normal';
        v.griefNote = undefined;
      }
    }
    const isRecovering = !panicMode && panicPhase === 'recovering';
    if (panicMode) {
      v.panicTimer = Math.max(v.panicTimer ?? 0, 2.5);
      v.isEvacuating = true;
    } else if (isRecovering) {
      v.panicTimer = Math.max(v.panicTimer ?? 0, 0.8);
      v.isEvacuating = false;
    } else if (v.panicTimer && v.panicTimer > 0) {
      v.panicTimer = Math.max(0, v.panicTimer - dt);
      v.isEvacuating = false;
    } else {
      v.isEvacuating = false;
    }

    // Check nearby LIVING threats (strictly ignores dead monsters; individual villagers don't panic the whole village)
    let threat: Monster | null = null;
    if ((nearCamera || village.raidActive || panicMode) && monsters.length > 0) {
      const baseRadius = panicMode ? 340 : 185;
      let bestSq = baseRadius * baseRadius;
      for (let mi = 0; mi < monsters.length; mi++) {
        const m = monsters[mi];
        if (m.hp <= 0) continue;
        const dxm = m.x - v.x;
        const dym = m.y - v.y;
        const dSq = dxm * dxm + dym * dym;
        // Outside global panicMode, only react to aggressive monsters or monsters very close to this villager
        if (!panicMode && !m.aggro && dSq > 135 * 135) continue;
        if (dSq < bestSq) {
          bestSq = dSq;
          threat = m;
        }
      }
    }

    // Raid/PANIC/living threat ALWAYS overrides storm sheltering so villagers never stay stuck indoors
    if ((threat || panicMode || village.raidActive) && (v.sheltered || v.activity === 'sheltered')) {
      v.sheltered = false;
      v.shelterExitDelay = undefined;
      if (v.isIndoors && v.activity === 'sheltered') v.isIndoors = false;
      if (v.activity === 'sheltered') v.activity = v.profession === 'guard' ? 'patrolling' : 'fleeing';
    }

    // Deterministic cold-weather sheltering: elders, children, infants & ~50% of regular villagers stay indoors during Winter
    const staysInForWinter =
      isWinterSeason &&
      v.profession !== 'guard' &&
      v.profession !== 'merchant' &&
      !v.marriedToPlayer &&
      !v.enslavedByPlayer &&
      (v.lifeStage === 'child' ||
        v.lifeStage === 'infant' ||
        v.lifeStage === 'elder' ||
        ((vi * 17 + (v.id.charCodeAt(v.id.length - 1) || 0)) % 10 < 5));
    const shouldShelterCold = isStormWeather || staysInForWinter;

    // Storm/Blizzard/Winter sheltering exit stagger (outside Raid/PANIC)
    if (!shouldShelterCold && !panicMode && !village.raidActive && v.sheltered) {
      if (v.shelterExitDelay === undefined || v.shelterExitDelay < 0) {
        v.shelterExitDelay = 0.6 + (vi % 7) * 0.55 + Math.random() * 1.6;
      }
      v.shelterExitDelay -= dt;
      if (v.shelterExitDelay > 0) {
        v.isIndoors = true;
        v.activity = 'sheltered';
        const motHold = getVillagerMotion(v);
        motHold.moving = false;
        motHold.wantsMove = false;
        continue;
      }
      v.sheltered = false;
      v.shelterExitDelay = undefined;
      v.isIndoors = false;
      // Golden-angle spread offset so exiting villagers never stack on a single doorway pixel
      const exitAng = (vi * 2.39996) % (Math.PI * 2);
      const exitX = v.x + Math.cos(exitAng) * 18;
      const exitY = v.y + Math.sin(exitAng) * 14 + 10;
      if (!isSolidAt || !isSolidAt(exitX, exitY)) {
        v.x = exitX;
        v.y = exitY;
      }
      const motExit = getVillagerMotion(v);
      motExit.nightWalkTimer = 0;
      motExit.stuckTimer = 0;
      v.activity = v.profession === 'guard' ? 'patrolling' : 'working';
      v.targetX = v.workX;
      v.targetY = v.workY;
      v.aiTimer = 0.5;
    }

    // Guard surrender / cowering recovery: defeated guards NEVER die permanently!
    if (v.surrendered || (v.surrenderTimer && v.surrenderTimer > 0)) {
      v.surrendered = true;
      v.surrenderTimer = Math.max(0, (v.surrenderTimer ?? 0) - dt);
      v.emotionalState = 'afraid';
      v.activity = v.surrenderTimer > 22 ? 'surrendering' : 'cowering';
      // Retreat calmly away from the player toward home/hall to hide
      const awayX = v.x - playerX;
      const awayY = v.y - playerY;
      const awayDist = Math.hypot(awayX, awayY);
      if (awayDist < 190 && awayDist > 1) {
        v.targetX = v.x + (awayX / awayDist) * 70;
        v.targetY = v.y + (awayY / awayDist) * 70;
      } else {
        v.targetX = v.homeX;
        v.targetY = v.homeY;
      }
      if (v.surrenderTimer <= 0) {
        v.surrendered = false;
        v.hp = Math.max(Math.round(v.maxHp * 0.65), v.hp);
        v.emotionalState = 'normal';
        v.activity = v.profession === 'guard' ? 'patrolling' : 'working';
      }
    } else if (isOnShopDuty && typeof v.assignedShopX === 'number' && typeof v.assignedShopY === 'number') {
      // Physically walk to assigned shop counter and stand on duty (never hijacked by wandering/sleep)
      v.isIndoors = false;
      v.activity = 'working';
      v.targetX = v.assignedShopX;
      v.targetY = v.assignedShopY;
      const dShopSq =
        (v.assignedShopX - v.x) * (v.assignedShopX - v.x) +
        (v.assignedShopY - v.y) * (v.assignedShopY - v.y);
      if (dShopSq <= 64) {
        v.x = v.assignedShopX;
        v.y = v.assignedShopY;
        v.dir = 'down';
      }
    } else if (isFollowingPlayer) {
      // Physically follow the player across the world until assigned to a shop or another task
      v.isIndoors = false;
      const ang = vi * 1.65 + 2.2;
      const goalX = playerX + Math.cos(ang) * 34;
      const goalY = playerY + Math.sin(ang) * 30;
      const dGoal = Math.hypot(goalX - v.x, goalY - v.y);
      if (dGoal > 420) {
        // Safe leash catch-up after teleports/gates
        v.x = goalX;
        v.y = goalY;
      }
      v.activity = dGoal > 16 ? 'patrolling' : 'working';
      v.targetX = goalX;
      v.targetY = goalY;
    } else {
    const guardHostileToPlayer =
      v.profession === 'guard' &&
      !threat &&
      (crimeAlertTimer > 0 || (village.criminalRecord?.wantedLevel ?? 0) > 0 || (v.angryTimer ?? 0) > 0) &&
      (village.reputation < 0 || (village.criminalRecord?.wantedLevel ?? 0) >= 2 || (v.angryTimer ?? 0) > 0) &&
      distSqToPlayer < 310 * 310;
    const guardChasingThief = !isPlayerKing && guardHostileToPlayer;
    const guardScoldingKing = isPlayerKing && guardHostileToPlayer && distSqToPlayer < 160 * 160;

    if (v.profession === 'guard' && threat) {
      v.activity = panicMode ? 'defending' : 'patrolling';
      v.targetX = threat.x;
      v.targetY = threat.y;
      const dxm = threat.x - v.x;
      const dym = threat.y - v.y;
      if (dxm * dxm + dym * dym < 30 * 30 && v.attackCooldown <= 0) {
        v.attackCooldown = panicMode ? 0.9 : 1.05;
        onGuardHitMonster(threat, (panicMode ? 20 : 16) + village.level * 2);
      }
    } else if (panicMode) {
      if (v.profession === 'guard') {
        // Guards defend the village gate/perimeter during panic!
        v.activity = 'defending';
        if (v.aiTimer <= 0) {
          v.aiTimer = 2.0;
          v.targetX = (village.centerTx + (Math.random() - 0.5) * 4) * TILE_SIZE;
          v.targetY = (village.centerTy + 4.5) * TILE_SIZE;
        }
      } else if (v.lifeStage === 'child' || v.lifeStage === 'infant') {
        // Children rush toward the nearest guard or their home
        v.activity = 'seeking_shelter';
        let bestGuardX = v.homeX;
        let bestGuardY = v.homeY;
        let bestGSq = 260 * 260;
        for (let gi = 0; gi < village.villagers.length; gi++) {
          const gv = village.villagers[gi];
          if (gv.profession !== 'guard') continue;
          const dx = gv.x - v.x;
          const dy = gv.y - v.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < bestGSq) {
            bestGSq = dSq;
            bestGuardX = gv.x;
            bestGuardY = gv.y;
          }
        }
        v.targetX = bestGuardX;
        v.targetY = bestGuardY;
      } else {
        // Flee to home — if a threat is right next to home, seek safest completed building/community hall!
        v.activity = 'seeking_shelter';
        let sx = v.homeX;
        let sy = v.homeY;
        if (threat) {
          const hdx = v.homeX - threat.x;
          const hdy = v.homeY - threat.y;
          if (hdx * hdx + hdy * hdy < 110 * 110) {
            let bestSafeScore = -1;
            for (let bi = 0; bi < village.buildings.length; bi++) {
              const b = village.buildings[bi];
              if (b.stage < 4) continue;
              const bx = (b.tx + 0.5) * TILE_SIZE;
              const by = (b.ty + 0.8) * TILE_SIZE;
              const score = (bx - threat.x) * (bx - threat.x) + (by - threat.y) * (by - threat.y);
              if (score > bestSafeScore) {
                bestSafeScore = score;
                sx = bx;
                sy = by;
              }
            }
          }
        }
        v.targetX = sx;
        v.targetY = sy;
      }
    } else if (guardScoldingKing) {
      // King is immune to village Guard attacks and arrest — verbal angry reaction only!
      v.emotionalState = 'angry';
      v.angryTimer = Math.max(v.angryTimer ?? 0, 1.8);
      v.activity = 'patrolling';
      v.targetX = v.x;
      v.targetY = v.y;
      onGuardAngryKing?.(v);
    } else if (guardChasingThief) {
      v.activity = 'chasing_thief';
      v.targetX = playerX;
      v.targetY = playerY;
      if (!isPlayerKing && distSqToPlayer < 30 * 30 && v.attackCooldown <= 0) {
        v.attackCooldown = 1.3;
        onGuardHitPlayer(8);
      }
    } else if (isRecovering) {
      // Short cautious recovery phase after threat ends: guards stay vigilant, citizens slowly emerge
      if (v.profession === 'guard') {
        v.activity = 'patrolling';
        if (v.aiTimer <= 0 && aiBudgetRemaining > 0) {
          aiBudgetRemaining--;
          v.aiTimer = 2.0;
          const a = Math.random() * Math.PI * 2;
          v.targetX = (village.centerTx + Math.cos(a) * 4.5) * TILE_SIZE;
          v.targetY = (village.centerTy + Math.sin(a) * 4.0) * TILE_SIZE;
        }
      } else {
        v.activity = 'recovering';
        v.targetX = v.homeX + (v.workX - v.homeX) * 0.3;
        v.targetY = v.homeY + (v.workY - v.homeY) * 0.3;
      }
    } else if (threat && v.profession !== 'guard') {
      v.activity = 'fleeing';
      v.panicTimer = Math.max(v.panicTimer ?? 0, 1.5);
      v.targetX = v.homeX;
      v.targetY = v.homeY;
    } else if (shouldShelterCold && v.profession !== 'guard' && v.profession !== 'merchant') {
      // Storm/Blizzard/Winter cold sheltering: head to own home (or Teahouse/Hall/center) and pause outdoor updates
      const motStorm = getVillagerMotion(v);
      let sx = v.homeX;
      let sy = v.homeY;
      if (v.homeBuildingId === null) {
        const teahouse = village.landmarks?.find((l) => l.kind === 'teahouse');
        const hall = village.buildings.find((b) => b.stage >= 4 && (b.type === 'community_hall' || b.type === 'small_house' || b.type === 'stone_house'));
        if (teahouse) {
          sx = (teahouse.tx + 0.5) * TILE_SIZE;
          sy = (teahouse.ty + 0.9) * TILE_SIZE;
        } else if (hall) {
          sx = (hall.tx + 0.5) * TILE_SIZE;
          sy = (hall.ty + 0.9) * TILE_SIZE;
        } else {
          sx = (village.centerTx + 0.5) * TILE_SIZE;
          sy = (village.centerTy + 0.5) * TILE_SIZE;
        }
      }
      const dxs = sx - v.x;
      const dys = sy - v.y;
      if (v.sheltered || dxs * dxs + dys * dys <= 32 * 32) {
        v.sheltered = true;
        v.shelterExitDelay = undefined;
        v.isIndoors = true;
        v.activity = 'sheltered';
        v.x = sx;
        v.y = sy;
        v.targetX = sx;
        v.targetY = sy;
        motStorm.nightWalkTimer = 0;
        motStorm.stuckTimer = 0;
        motStorm.moving = false;
        motStorm.wantsMove = false;
        continue;
      }
      v.activity = 'seeking_shelter';
      v.targetX = sx;
      v.targetY = sy;
      motStorm.nightWalkTimer += dt;
      if (motStorm.nightWalkTimer >= 8 || motStorm.stuckTimer >= 1.8) {
        v.sheltered = true;
        v.shelterExitDelay = undefined;
        v.isIndoors = true;
        v.activity = 'sheltered';
        v.x = sx;
        v.y = sy;
        motStorm.nightWalkTimer = 0;
        motStorm.stuckTimer = 0;
        motStorm.moving = false;
        motStorm.wantsMove = false;
        continue;
      }
    } else if (isNight || (earlyEvacuation && v.profession !== 'guard' && v.lifeStage !== 'adult')) {
      if (v.profession === 'guard') {
        v.isIndoors = false;
        v.activity = 'patrolling';
        if (v.aiTimer <= 0 && aiBudgetRemaining > 0) {
          aiBudgetRemaining--;
          v.aiTimer = 3.2 + Math.random() * 1.2;
          const a = Math.random() * Math.PI * 2;
          v.targetX = (village.centerTx + Math.cos(a) * 5.2) * TILE_SIZE;
          v.targetY = (village.centerTy + Math.sin(a) * 4.5) * TILE_SIZE;
        }
      } else {
        const motNight = getVillagerMotion(v);
        const dxh = v.homeX - v.x;
        const dyh = v.homeY - v.y;
        const distHomeSq = dxh * dxh + dyh * dyh;
        if (v.isIndoors || distHomeSq <= 32 * 32) {
          v.activity = 'sleeping';
          v.isIndoors = true;
          v.x = v.homeX;
          v.y = v.homeY;
          v.targetX = v.homeX;
          v.targetY = v.homeY;
          motNight.nightWalkTimer = 0;
          motNight.stuckTimer = 0;
          motNight.moving = false;
          motNight.wantsMove = false;
          continue;
        }
        v.activity = 'heading_home';
        v.targetX = v.homeX;
        v.targetY = v.homeY;
        motNight.nightWalkTimer += dt;
        // Fallback teleport inside home if blocked by collisions or taking too long at night
        if (motNight.nightWalkTimer >= 9 || motNight.stuckTimer >= 1.6) {
          v.x = v.homeX;
          v.y = v.homeY;
          v.activity = 'sleeping';
          v.isIndoors = true;
          motNight.nightWalkTimer = 0;
          motNight.stuckTimer = 0;
          motNight.moving = false;
          motNight.wantsMove = false;
          continue;
        }
      }
    } else {
      if (v.isIndoors) {
        v.isIndoors = false;
        const exitX = v.homeX;
        const exitY = v.homeY + 10;
        if (!isSolidAt || !isSolidAt(exitX, exitY)) {
          v.x = exitX;
          v.y = exitY;
        }
        const motMorning = getVillagerMotion(v);
        motMorning.nightWalkTimer = 0;
        motMorning.stuckTimer = 0;
        v.activity = 'working';
        v.targetX = v.workX;
        v.targetY = v.workY;
        v.aiTimer = 0.6;
      }
      // Daytime: Builder, Carpenter, Mason (or ordinary adult villager if house is dragon-ruined) repair damaged buildings FIRST!
      const isRepairCrew =
        v.profession === 'builder' ||
        v.profession === 'carpenter' ||
        (Boolean(damagedBuilding?.dragonDestroyed) &&
          (v.profession === 'mason' || v.profession === 'farmer') &&
          v.lifeStage !== 'child' &&
          v.lifeStage !== 'infant');
      if (isRepairCrew && damagedBuilding) {
        v.activity = 'repairing';
        const bx = (damagedBuilding.tx + 0.5) * TILE_SIZE;
        const by = (damagedBuilding.ty + 0.9) * TILE_SIZE;
        const offsetX = v.profession === 'builder' ? -14 : v.profession === 'mason' ? 14 : 0;
        v.targetX = bx + offsetX;
        v.targetY = by + 6;
        const dxb = v.targetX - v.x;
        const dyb = v.targetY - v.y;
        if (dxb * dxb + dyb * dyb < 42 * 42) {
          v.dir = Math.abs(bx - v.x) > Math.abs(by - v.y) ? (bx < v.x ? 'left' : 'right') : 'up';
          if ((v.swingTimer ?? 0) <= 0) {
            v.swingDuration = 0.34;
            v.swingTimer = 0.34;
            v.swingKind = 'axe';
          }
          if (damagedBuilding.dragonDestroyed) {
            damagedBuilding.dragonRepairProgress = Math.min(100, (damagedBuilding.dragonRepairProgress ?? 0) + dt * 6.5);
            damagedBuilding.hp = Math.max(1, Math.round((damagedBuilding.dragonRepairProgress / 100) * damagedBuilding.maxHp));
            if (damagedBuilding.dragonRepairProgress >= 100) {
              damagedBuilding.dragonDestroyed = false;
              damagedBuilding.destroyedByDragonKind = undefined;
              damagedBuilding.dragonRepairEligibleDay = undefined;
              damagedBuilding.dragonRepairProgress = undefined;
              damagedBuilding.hp = damagedBuilding.maxHp;
              onBuildingRepaired?.(damagedBuilding);
            }
          } else {
            damagedBuilding.hp = Math.min(damagedBuilding.maxHp, damagedBuilding.hp + dt * 7);
            if (damagedBuilding.hp >= damagedBuilding.maxHp) {
              onBuildingRepaired?.(damagedBuilding);
            }
          }
          if (v.aiTimer <= 0 && nearCamera) {
            v.aiTimer = 0.72;
            onHammerSound(bx, by);
          }
        }
      } else if ((v.profession === 'builder' || v.profession === 'carpenter') && buildTarget) {
        v.activity = 'building';
        const bx = (buildTarget.tx + 0.5) * TILE_SIZE;
        const by = (buildTarget.ty + 0.9) * TILE_SIZE;
        v.targetX = bx;
        v.targetY = by;
        const dxb = bx - v.x;
        const dyb = by - v.y;
        if (dxb * dxb + dyb * dyb < 38 * 38) {
          if (buildTarget.woodDelivered < buildTarget.needsWood && village.wood > 0) {
            const give = Math.min(2, buildTarget.needsWood - buildTarget.woodDelivered, village.wood);
            buildTarget.woodDelivered += give;
            village.wood -= give;
          }
          if (buildTarget.stoneDelivered < buildTarget.needsStone && village.stone > 0) {
            const give = Math.min(2, buildTarget.needsStone - buildTarget.stoneDelivered, village.stone);
            buildTarget.stoneDelivered += give;
            village.stone -= give;
          }
          if (buildTarget.planksDelivered < buildTarget.needsPlanks && village.planks > 0) {
            const give = Math.min(1, buildTarget.needsPlanks - buildTarget.planksDelivered, village.planks);
            buildTarget.planksDelivered += give;
            village.planks -= give;
          }
          const matTotal = Math.max(1, buildTarget.needsWood + buildTarget.needsStone + buildTarget.needsPlanks);
          const delivered = buildTarget.woodDelivered + buildTarget.stoneDelivered + buildTarget.planksDelivered;
          const matRatio = delivered / matTotal;

          if (buildTarget.progress < matRatio * 100) {
            buildTarget.progress = Math.min(100, buildTarget.progress + dt * (v.profession === 'builder' ? 6.2 : 4.6));
            const newStage =
              buildTarget.progress >= 100
                ? 4
                : buildTarget.progress >= 72
                  ? 3
                  : buildTarget.progress >= 44
                    ? 2
                    : buildTarget.progress >= 18
                      ? 1
                      : 0;
            if (newStage !== buildTarget.stage) {
              buildTarget.stage = newStage;
              if (newStage === 4) {
                buildTarget.hp = buildTarget.maxHp;
                completeBuildingCount++;
                village.level = Math.min(5, 1 + Math.floor(completeBuildingCount / 2));
                onBuildingComplete(buildTarget);
              }
            }
            if (v.aiTimer <= 0 && nearCamera) {
              v.aiTimer = 1.6;
              onHammerSound(bx, by);
            }
          }
        }
      } else if (
        (v.profession === 'carpenter' || v.profession === 'mason') &&
        getObjectById &&
        onVillagerHarvestHit &&
        !v.enslavedByPlayer
      ) {
        const isCarpenter = v.profession === 'carpenter';
        let targetObj = v.harvestTargetId ? getObjectById(v.harvestTargetId) : undefined;
        if (
          !targetObj ||
          targetObj.hp <= 0 ||
          (isCarpenter ? !isVillagerTreeTarget(targetObj.type) : !isVillagerRockTarget(targetObj.type))
        ) {
          v.harvestTargetId = undefined;
          targetObj = undefined;
          if (v.aiTimer <= 0 && aiBudgetRemaining > 0) {
            aiBudgetRemaining--;
            v.aiTimer = 2.4 + Math.random() * 1.4;
            const found = findNearestHarvestObj(
              world,
              getObjectById,
              village.centerTx,
              village.centerTy,
              v.x,
              v.y,
              isCarpenter,
              15
            );
            if (found) {
              v.harvestTargetId = found.id;
              targetObj = found;
            }
          }
        }
        if (targetObj) {
          const ox = (targetObj.tx + 0.5) * TILE_SIZE;
          const oy = (targetObj.ty + 0.85) * TILE_SIZE;
          v.targetX = ox;
          v.targetY = oy;
          const dxh = ox - v.x;
          const dyh = oy - v.y;
          const distHarvSq = dxh * dxh + dyh * dyh;
          if (distHarvSq <= 44 * 44) {
            v.activity = isCarpenter ? 'chopping' : 'mining';
            // Face the tree or rock cleanly while swinging
            if (Math.abs(dxh) > Math.abs(dyh)) {
              v.dir = dxh < 0 ? 'left' : 'right';
            } else {
              v.dir = dyh < 0 ? 'up' : 'down';
            }
            if (v.attackCooldown <= 0) {
              v.swingKind = isCarpenter ? 'axe' : 'pick';
              v.swingDuration = 0.28;
              v.swingTimer = 0.28;
              v.attackCooldown = 0.72;
              onVillagerHarvestHit(targetObj, v);
              if (targetObj.hp <= 0) {
                v.harvestTargetId = undefined;
                v.aiTimer = 1.0;
              }
            }
          } else {
            v.activity = 'working';
          }
        } else if (v.aiTimer <= 0 && aiBudgetRemaining > 0) {
          aiBudgetRemaining--;
          v.aiTimer = 3.2 + Math.random() * 2.5;
          v.activity = 'working';
          v.targetX = v.workX + (Math.random() - 0.5) * 60;
          v.targetY = v.workY + (Math.random() - 0.5) * 48;
        }
      } else if (v.aiTimer <= 0 && aiBudgetRemaining > 0) {
        aiBudgetRemaining--;
        _villPerfReplans++;
        v.aiTimer = 3.5 + Math.random() * 4;
        if (Math.random() < 0.28) {
          v.activity = 'socializing';
          v.targetX = (village.centerTx + (Math.random() - 0.5) * 3) * TILE_SIZE;
          v.targetY = (village.centerTy + (Math.random() - 0.5) * 3) * TILE_SIZE;
        } else if (v.profession === 'farmer') {
          const garden = village.farmerGardens?.find((g) => g.farmerId === v.id) ?? village.farmerGardens?.[0];
          if (garden && garden.cells.length > 0) {
            const pick = garden.cells[Math.floor(Math.random() * garden.cells.length)];
            v.activity = 'working';
            v.targetX = (garden.tx + pick.dx + 0.5) * TILE_SIZE;
            v.targetY = (garden.ty + pick.dy + 0.5) * TILE_SIZE;
          } else {
            v.activity = 'working';
            v.targetX = v.workX + (Math.random() - 0.5) * 52;
            v.targetY = v.workY + (Math.random() - 0.5) * 40;
          }
        } else {
          v.activity = 'working';
          v.targetX = v.workX + (Math.random() - 0.5) * 52;
          v.targetY = v.workY + (Math.random() - 0.5) * 40;
        }
      }
    }
    }

    const dx = v.targetX - v.x;
    const dy = v.targetY - v.y;
    const distSq = dx * dx + dy * dy;
    const mot = getVillagerMotion(v);
    mot.prevX = v.x;
    mot.prevY = v.y;
    if (v.knockbackTimer && v.knockbackTimer > 0) {
      mot.wantsMove = false;
      mot.moving = false;
      continue;
    }
    mot.wantsMove =
      distSq > (v.activity === 'chopping' || v.activity === 'mining' ? 44 * 44 : 16) &&
      !(mot.yieldTimer > 0) &&
      !((v.swingTimer ?? 0) > 0.05);
    if (mot.yieldTimer > 0) {
      mot.yieldTimer = Math.max(0, mot.yieldTimer - dt);
    }
    if (mot.wantsMove) {
      const dist = Math.sqrt(distSq);
      const ageMod = v.lifeStage === 'elder' ? 0.72 : v.lifeStage === 'child' ? 1.12 : v.lifeStage === 'infant' ? 0.6 : 1;
      const baseSp =
        v.activity === 'fleeing' || v.activity === 'seeking_shelter'
          ? 64
          : v.activity === 'chasing_thief' || v.activity === 'defending' || (v.profession === 'guard' && threat)
            ? 70
            : isFollowingPlayer
              ? dist > 120
                ? 118
                : 92
              : isOnShopDuty
                ? 68
                : 32;
      const sp = baseSp * ageMod;
      if (isSolidAt) {
        // Carpenter avoids rocks/buildings & only relaxes collider of its assigned tree/log target;
        // Mason avoids trees/logs/buildings & only relaxes collider of its assigned rock target.
        const harvestObj =
          (v.profession === 'carpenter' || v.profession === 'mason') && v.harvestTargetId && getObjectById
            ? getObjectById(v.harvestTargetId)
            : undefined;
        const hBoxMinX = harvestObj ? harvestObj.tx * TILE_SIZE - 4 : 0;
        const hBoxMaxX = harvestObj ? (harvestObj.tx + 1) * TILE_SIZE + 4 : 0;
        const hBoxMinY = harvestObj ? harvestObj.ty * TILE_SIZE - 4 : 0;
        const hBoxMaxY = harvestObj ? (harvestObj.ty + 1) * TILE_SIZE + 4 : 0;
        const solidCheck = harvestObj
          ? (sx: number, sy: number) => {
              if (sx >= hBoxMinX && sx <= hBoxMaxX && sy >= hBoxMinY && sy <= hBoxMaxY) return false;
              return isSolidAt(sx, sy);
            }
          : isSolidAt;
        moveSmoothWithSteering(v, v.targetX, v.targetY, sp, dt, {
          isSolidAt: solidCheck,
          lookAhead: 18,
        });
      } else {
        const inv = (Math.min(0.05, Math.max(0, dt)) * sp) / dist;
        v.x += dx * inv;
        v.y += dy * inv;
      }
      if (nearCamera) {
        const movedDx = v.x - mot.prevX;
        const movedDy = v.y - mot.prevY;
        const adx = movedDx < 0 ? -movedDx : movedDx;
        const ady = movedDy < 0 ? -movedDy : movedDy;
        if (adx > 0.04 || ady > 0.04) {
          const isHoriz = v.dir === 'left' || v.dir === 'right';
          if (isHoriz ? ady > adx * 1.25 : adx > ady * 1.25) {
            v.dir = isHoriz ? (movedDy < 0 ? 'up' : 'down') : (movedDx < 0 ? 'left' : 'right');
          } else if (isHoriz) {
            v.dir = movedDx < 0 ? 'left' : 'right';
          } else {
            v.dir = movedDy < 0 ? 'up' : 'down';
          }
        }
      }
    }
  }

  // Distance-culled separation steering pass: prevent villagers & guards from stacking on each other or crowding into the player
  const MIN_SEP = 22;
  const MIN_SEP_SQ = MIN_SEP * MIN_SEP;
  const MIN_PLAYER_SEP = 24;
  const MIN_PLAYER_SEP_SQ = MIN_PLAYER_SEP * MIN_PLAYER_SEP;
  const SEP_SQ = 760 * 760;
  const MAX_PUSH = Math.max(1.2, 52 * dt);
  const vCount = village.villagers.length;
  for (let i = 0; i < vCount; i++) {
    const a = village.villagers[i];
    if (a.isIndoors || a.sheltered || (a.knockbackTimer && a.knockbackTimer > 0)) continue;
    if (a.marriedToPlayer && a.livesAtPlayerHome !== false) continue;
    const dxp = a.x - playerX;
    const dyp = a.y - playerY;
    const pDistSq = dxp * dxp + dyp * dyp;
    if (!village.raidActive && pDistSq > SEP_SQ) continue;
    const ma = getVillagerMotion(a);
    const aEmoteLocked = ma.emoteTimer > 0 && !(village.raidActive || panicMode || (a.panicTimer && a.panicTimer > 0) || a.isEvacuating);
    // Soft separation from the player so villagers never overlap or cling tightly to the player sprite
    if (!aEmoteLocked && pDistSq < MIN_PLAYER_SEP_SQ) {
      let psx = dxp;
      let psy = dyp;
      let pdSq = pDistSq;
      if (pdSq < 0.01) {
        const ang = i * 2.39996;
        psx = Math.cos(ang);
        psy = Math.sin(ang);
        pdSq = 1;
      }
      const pd = Math.sqrt(pdSq);
      const pPush = Math.min(MAX_PUSH * 1.4, (MIN_PLAYER_SEP - pd) * 0.55);
      const nx = a.x + (psx / pd) * pPush;
      const ny = a.y + (psy / pd) * pPush;
      if (!isSolidAt || !isSolidAt(nx, ny)) {
        a.x = nx;
        a.y = ny;
        if (pPush >= 0.35) ma.pushedRecentlyTimer = 0.38;
      } else if (!isSolidAt(nx, a.y)) {
        a.x = nx;
        if (pPush >= 0.35) ma.pushedRecentlyTimer = 0.38;
      } else if (!isSolidAt(a.x, ny)) {
        a.y = ny;
        if (pPush >= 0.35) ma.pushedRecentlyTimer = 0.38;
      }
    }
    let sepHits = 0;
    for (let j = i + 1; j < vCount && sepHits < 10; j++) {
      const b = village.villagers[j];
      if (b.isIndoors || b.sheltered || (b.knockbackTimer && b.knockbackTimer > 0)) continue;
      if (b.marriedToPlayer && b.livesAtPlayerHome !== false) continue;
      let sx = a.x - b.x;
      let sy = a.y - b.y;
      let dSq = sx * sx + sy * sy;
      if (dSq >= MIN_SEP_SQ) continue;
      sepHits++;
      const mb = getVillagerMotion(b);
      const bEmoteLocked = mb.emoteTimer > 0 && !(village.raidActive || panicMode || (b.panicTimer && b.panicTimer > 0) || b.isEvacuating);
      if (aEmoteLocked && bEmoteLocked) continue;
      if (dSq < 0.01) {
        const ang = i * 2.39996 + j * 1.1;
        sx = Math.cos(ang);
        sy = Math.sin(ang);
        dSq = 1;
      }
      const yieldScale = ma.yieldTimer > 0 || mb.yieldTimer > 0 ? 0.35 : 0.72;
      const d = Math.sqrt(dSq);
      const invD = 1 / d;
      const rx = sx * invD;
      const ry = sy * invD;
      // Gentle sideways bias avoids head-on lane deadlocks in narrow alleys
      const sideSign = ((i + j) & 1) === 0 ? 0.24 : -0.24;
      const push = Math.min(MAX_PUSH, (MIN_SEP - d) * 0.45) * yieldScale;
      const nx = (rx - ry * sideSign) * push;
      const ny = (ry + rx * sideSign) * push;
      if (!aEmoteLocked) {
        if (!isSolidAt || !isSolidAt(a.x + nx, a.y + ny)) {
          a.x += nx;
          a.y += ny;
          if (push >= 0.35) ma.pushedRecentlyTimer = 0.38;
        } else if (!isSolidAt(a.x + nx, a.y)) {
          a.x += nx;
          if (push >= 0.35) ma.pushedRecentlyTimer = 0.38;
        } else if (!isSolidAt(a.x, a.y + ny)) {
          a.y += ny;
          if (push >= 0.35) ma.pushedRecentlyTimer = 0.38;
        }
      }
      if (!bEmoteLocked) {
        if (!isSolidAt || !isSolidAt(b.x - nx, b.y - ny)) {
          b.x -= nx;
          b.y -= ny;
          if (push >= 0.35) mb.pushedRecentlyTimer = 0.38;
        } else if (!isSolidAt(b.x - nx, b.y)) {
          b.x -= nx;
          if (push >= 0.35) mb.pushedRecentlyTimer = 0.38;
        } else if (!isSolidAt(b.x, b.y - ny)) {
          b.y -= ny;
          if (push >= 0.35) mb.pushedRecentlyTimer = 0.38;
        }
      }
    }
  }

  // Post-separation net displacement check: squared-distance fast path & capped replan budget
  const moveMin = Math.max(0.08, 7.5 * dt);
  const moveMinSq = moveMin * moveMin;
  const idleAnimDt = Math.max(0.001, dt);
  for (let i = 0; i < vCount; i++) {
    const v = village.villagers[i];
    if (v.isIndoors || (v.knockbackTimer && v.knockbackTimer > 0)) continue;
    if (v.marriedToPlayer && v.livesAtPlayerHome !== false) continue;
    const mot = getVillagerMotion(v);
    if (mot.emoteTimer > 0) {
      mot.moving = false;
      mot.wantsMove = false;
      mot.stuckTimer = 0;
      continue;
    }
    if (mot.lodTier === 3 && !village.raidActive && !panicMode) continue;
    const dxM = v.x - mot.prevX;
    const dyM = v.y - mot.prevY;
    const movedSq = dxM * dxM + dyM * dyM;
    const nearCam = (v.x - playerX) * (v.x - playerX) + (v.y - playerY) * (v.y - playerY) <= NEAR_SQ;

    if (mot.wantsMove && movedSq < moveMinSq) {
      mot.stuckTimer += dt;
      if (mot.stuckTimer >= 0.22) {
        mot.moving = false;
      }
      if (mot.stuckTimer >= 0.72 && replanBudgetRemaining > 0) {
        replanBudgetRemaining--;
        _villPerfReplans++;
        mot.stuckTimer = 0;
        if (Math.random() < 0.52) {
          mot.yieldTimer = 1.1 + Math.random() * 0.9;
        } else {
          const ang = Math.atan2(v.targetY - v.y, v.targetX - v.x) + (Math.random() < 0.5 ? 1.35 : -1.35);
          const step = 28 + Math.random() * 24;
          v.targetX = v.x + Math.cos(ang) * step;
          v.targetY = v.y + Math.sin(ang) * step;
          v.aiTimer = Math.max(v.aiTimer, 1.4);
        }
      }
    } else if (mot.wantsMove && movedSq >= moveMinSq) {
      mot.moving = true;
      mot.stuckTimer = Math.max(0, mot.stuckTimer - dt * 1.6);
      if (nearCam) {
        v.animTime +=
          idleAnimDt *
          (v.activity === 'fleeing' || v.activity === 'seeking_shelter' || v.activity === 'chasing_thief' || v.activity === 'defending'
            ? 1.35
            : 0.72);
      }
    } else {
      mot.moving = false;
      mot.stuckTimer = 0;
    }
  }
}

interface VillagerMotionState {
  prevX: number;
  prevY: number;
  stuckTimer: number;
  nightWalkTimer: number;
  yieldTimer: number;
  wantsMove: boolean;
  moving: boolean;
  lodTier: 1 | 2 | 3;
  lodCooldown: number;
  emoteTimer: number;
  pushedRecentlyTimer: number;
}

let _villPerfReplans = 0;
export function getVillageReplansPerTick(): number {
  return _villPerfReplans;
}

const _villagerMotionMap = new WeakMap<Villager, VillagerMotionState>();

function getVillagerMotion(v: Villager): VillagerMotionState {
  let m = _villagerMotionMap.get(v);
  if (!m) {
    m = {
      prevX: v.x,
      prevY: v.y,
      stuckTimer: 0,
      nightWalkTimer: 0,
      yieldTimer: 0,
      wantsMove: false,
      moving: false,
      lodTier: 3,
      lodCooldown: 0,
      emoteTimer: 0,
      pushedRecentlyTimer: 0,
    };
    _villagerMotionMap.set(v, m);
  }
  return m;
}

export function setVillagerEmoteLock(v: Villager, durationSec: number): void {
  const m = getVillagerMotion(v);
  const clamped = durationSec > 0 ? durationSec : 0;
  m.emoteTimer = clamped;
  if (clamped > 0) {
    m.wantsMove = false;
    m.moving = false;
    m.stuckTimer = 0;
    v.targetX = v.x;
    v.targetY = v.y;
  }
}

export function clearVillagerEmoteLock(v: Villager): void {
  const m = _villagerMotionMap.get(v);
  if (m) m.emoteTimer = 0;
}

export function isVillagerEmoteLocked(v: Villager): boolean {
  const m = _villagerMotionMap.get(v);
  return m ? m.emoteTimer > 0 : false;
}

export function markVillagerPushed(v: Villager, durationSec = 0.35): void {
  const m = getVillagerMotion(v);
  if (durationSec > m.pushedRecentlyTimer) m.pushedRecentlyTimer = durationSec;
}

export function isVillagerBeingPushed(v: Villager): boolean {
  const m = _villagerMotionMap.get(v);
  return m ? m.pushedRecentlyTimer > 0 : false;
}

export function isVillagerActuallyMoving(v: Villager): boolean {
  const m = _villagerMotionMap.get(v);
  return m ? m.moving && m.emoteTimer <= 0 : false;
}

export function donateToVillage(village: VillageState, item: ItemId, count: number): boolean {
  if (item === 'wood') village.wood += count;
  else if (item === 'stone') village.stone += count;
  else if (item === 'wood_plank') village.planks += count;
  else if (item === 'iron_ingot' || item === 'iron_ore') village.iron += count;
  else if (item === 'crystal') village.crystal += count;
  else if (ITEMS[item].category === 'food') village.food += count;
  else return false;

  village.reputation = Math.min(100, village.reputation + 5);
  for (const v of village.villagers) {
    v.trust = Math.min(100, v.trust + 3);
  }
  return true;
}

export function donateToGuardianProject(
  village: VillageState,
  item: ItemId,
  count: number
): boolean {
  const gp = village.guardianProject;
  if (!gp.active) return false;
  if (item === 'stone' && gp.stone < gp.needsStone) {
    gp.stone = Math.min(gp.needsStone, gp.stone + count);
  } else if ((item === 'iron_ingot' || item === 'iron_ore') && gp.iron < gp.needsIron) {
    gp.iron = Math.min(gp.needsIron, gp.iron + count);
  } else if (item === 'wood' && gp.wood < gp.needsWood) {
    gp.wood = Math.min(gp.needsWood, gp.wood + count);
  } else if (item === 'crystal' && gp.crystal < gp.needsCrystal) {
    gp.crystal = Math.min(gp.needsCrystal, gp.crystal + count);
  } else {
    return false;
  }
  village.reputation = Math.min(100, village.reputation + 6);
  return true;
}

export function repairVillageBuilding(
  village: VillageState,
  buildingId: number
): boolean {
  const b = village.buildings.find((x) => x.id === buildingId);
  if (!b || b.stage < 4 || b.hp >= b.maxHp) return false;
  b.hp = b.maxHp;
  village.reputation = Math.min(100, village.reputation + 6);
  return true;
}
