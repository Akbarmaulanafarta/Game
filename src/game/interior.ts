import { TILE_SIZE, VILLAGE_BUILDING_DEFS } from './constants';
import {
  type BedQuality,
  type ChildState,
  type FactionId,
  type FurnitureKind,
  type HouseInterior,
  type InteriorCulture,
  type InteriorFurniture,
  type InteriorSocialTier,
  type ItemId,
  type PlayerAppearance,
  type PlayerHouseType,
  type PlayerState,
  type SettlementNpcEntity,
  type VillageBuilding,
  type Villager,
} from './types';
import { drawChildSprite, drawPlayerSprite } from './sprites';
import { drawSingleNameLabel } from './npcIdentity';
import { drawLivestockBarnInteriorExtras } from './livestockBarn';
import type { BarnAnimal, BarnMetaState } from './types';

let cachedFireplaceGlow: HTMLCanvasElement | null = null;
function getFireplaceGlowCanvas(): HTMLCanvasElement {
  if (cachedFireplaceGlow) return cachedFireplaceGlow;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const gctx = c.getContext('2d')!;
  const g = gctx.createRadialGradient(128, 128, 6, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,175,75,0.28)');
  g.addColorStop(1, 'rgba(255,140,40,0)');
  gctx.fillStyle = g;
  gctx.fillRect(0, 0, 256, 256);
  cachedFireplaceGlow = c;
  return c;
}

export const FURNITURE_ITEM_TO_KIND: Partial<Record<ItemId, FurnitureKind>> = {
  bed_simple_kit: 'bed_simple',
  bed_comfortable_kit: 'bed_comfortable',
  bed_luxury_kit: 'bed_luxury',
  table_kit: 'table',
  chair_kit: 'chair',
  bench_kit: 'chair',
  bookshelf_kit: 'bookshelf',
  rug_kit: 'rug',
  decoration_kit: 'decoration',
  chest_kit: 'chest',
  workbench_kit: 'workbench',
  cooking_kit: 'cooking_station',
  furnace_kit: 'fireplace',
  lamp_kit: 'lamp',
  torch_kit: 'lamp',
};

export function isPlayerHouseInterior(interior: HouseInterior | null | undefined): boolean {
  if (!interior || interior.isLivestockBarn || interior.isPrisonCell || interior.isAbandoned) return false;
  return interior.ownerType === 'player' || interior.ownerId === 'player' || interior.id.startsWith('player_h_');
}

export function isBedKind(kind: FurnitureKind): boolean {
  return kind === 'bed_simple' || kind === 'bed_comfortable' || kind === 'bed_luxury';
}

export function getBedQuality(kind: FurnitureKind): BedQuality {
  if (kind === 'bed_luxury') return 'luxury';
  if (kind === 'bed_comfortable') return 'comfortable';
  return 'simple';
}

export function getBedRecovery(quality: BedQuality): {
  label: string;
  hpPct: number;
  staminaPct: number;
  hungerBonus: number;
} {
  if (quality === 'luxury') {
    return { label: 'Luxury Bed', hpPct: 100, staminaPct: 100, hungerBonus: 18 };
  }
  if (quality === 'comfortable') {
    return { label: 'Comfortable Bed', hpPct: 90, staminaPct: 90, hungerBonus: 8 };
  }
  if (quality === 'abandoned') {
    return { label: 'Kasur Tua', hpPct: 55, staminaPct: 80, hungerBonus: 0 };
  }
  return { label: 'Simple Bed', hpPct: 75, staminaPct: 75, hungerBonus: 0 };
}

export function isFurnitureSolid(kind: FurnitureKind): boolean {
  return kind !== 'rug';
}

export function getDoorTile(interior: HouseInterior): { tx: number; ty: number } {
  return {
    tx: Math.floor(interior.roomW / 2),
    ty: interior.roomH - 1,
  };
}

export function getFurnitureLabel(kind: FurnitureKind): string {
  switch (kind) {
    case 'bed_simple':
      return 'Simple Bed';
    case 'bed_comfortable':
      return 'Comfortable Bed';
    case 'bed_luxury':
      return 'Luxury Bed';
    case 'table':
      return 'Oak Table';
    case 'chair':
      return 'Wooden Chair';
    case 'chest':
      return 'Storage Chest';
    case 'bookshelf':
      return 'Bookshelf';
    case 'fireplace':
      return 'Fireplace';
    case 'decoration':
      return 'Flower Vase';
    case 'rug':
      return 'Woven Rug';
    case 'workbench':
      return 'Workbench';
    case 'cooking_station':
      return 'Cooking Station';
    case 'lamp':
      return 'Lampu / Obor';
    case 'banner':
      return 'Spanduk Budaya';
    case 'tool_rack':
      return 'Rak Alat Tua';
  }
}

export function isEnterableVillageBuilding(type: VillageBuilding['type']): boolean {
  return type !== 'well' && type !== 'market' && type !== 'storage' && type !== 'guard_tower';
}

export function createVillageInterior(
  building: VillageBuilding,
  owner: Villager | null
): HouseInterior {
  const id = `village_b_${building.id}`;
  const roomW = building.type === 'community_hall' ? 13 : 11;
  const roomH = building.type === 'community_hall' ? 9 : 8;
  const defLabel = VILLAGE_BUILDING_DEFS[building.type].label;
  const name = owner ? `${owner.name}'s ${defLabel}` : defLabel;
  const chestId = `vchest_${building.id}`;

  const isStone =
    building.type === 'stone_house' ||
    building.type === 'blacksmith_house' ||
    building.type === 'blacksmith_workshop' ||
    building.type === 'guard_house';

  const furniture: InteriorFurniture[] = [
    { id: `${id}_rug`, kind: 'rug', tx: Math.floor(roomW / 2), ty: Math.floor(roomH / 2), ownedByVillage: true },
    { id: `${id}_fp`, kind: 'fireplace', tx: Math.floor(roomW / 2), ty: 1, ownedByVillage: true },
    { id: `${id}_bed`, kind: building.type === 'merchant_house' ? 'bed_comfortable' : 'bed_simple', tx: 2, ty: 2, ownedByVillage: true },
    { id: `${id}_chest`, kind: 'chest', tx: roomW - 2, ty: 2, ownedByVillage: true, chestId },
    { id: `${id}_tbl`, kind: 'table', tx: Math.floor(roomW / 2), ty: Math.floor(roomH / 2), ownedByVillage: true },
    { id: `${id}_ch1`, kind: 'chair', tx: Math.floor(roomW / 2) - 1, ty: Math.floor(roomH / 2), ownedByVillage: true },
    { id: `${id}_ch2`, kind: 'chair', tx: Math.floor(roomW / 2) + 1, ty: Math.floor(roomH / 2), ownedByVillage: true },
    { id: `${id}_bs`, kind: 'bookshelf', tx: 1, ty: 1, ownedByVillage: true },
    { id: `${id}_dec`, kind: 'decoration', tx: roomW - 3, ty: 1, ownedByVillage: true },
  ];

  if (building.type === 'blacksmith_workshop' || building.type === 'blacksmith_house') {
    furniture.push({ id: `${id}_wb`, kind: 'workbench', tx: 2, ty: roomH - 3, ownedByVillage: true });
  } else if (building.type === 'farmer_house' || building.type === 'small_house' || building.type === 'community_hall') {
    furniture.push({ id: `${id}_ck`, kind: 'cooking_station', tx: roomW - 2, ty: roomH - 3, ownedByVillage: true });
  }
  if (building.type === 'merchant_house' || building.type === 'community_hall') {
    furniture.push({ id: `${id}_bs2`, kind: 'bookshelf', tx: roomW - 2, ty: 1, ownedByVillage: true });
  }
  furniture.push({ id: `${id}_lamp`, kind: 'lamp', tx: 3, ty: 1, ownedByVillage: true, lit: true });
  furniture.push({ id: `${id}_lamp2`, kind: 'lamp', tx: roomW - 4, ty: roomH - 3, ownedByVillage: true, lit: true });

  return {
    id,
    name,
    ownerType: 'village',
    ownerId: owner?.id ?? null,
    buildingId: building.id,
    houseType: building.type,
    outdoorTx: building.tx,
    outdoorTy: building.ty,
    roomW,
    roomH,
    level: 1,
    furniture,
    floorTint: isStone ? '#8a857f' : '#a87d52',
    wallTint: isStone ? '#676468' : '#7b5539',
    culture: 'villager',
    socialTier: building.type === 'merchant_house' ? 'merchant' : building.type === 'blacksmith_workshop' ? 'artisan' : 'common',
    faction: 'village',
    lampLit: true,
    isTrespassRestricted: building.type !== 'community_hall' && building.type !== 'blacksmith_workshop',
    ownerName: owner?.name,
  };
}

const CULTURE_PALETTES: Record<
  InteriorCulture,
  { floor: string; wall: string; rugA: string; rugB: string; trim: string; lampGlow: string; winDay: string; winNight: string }
> = {
  villager: {
    floor: '#a87d52',
    wall: '#7b5539',
    rugA: '#7d4448',
    rugB: '#a85a5e',
    trim: '#e6c57a',
    lampGlow: '#ffd46e',
    winDay: '#8ed2f2',
    winNight: '#1b2747',
  },
  high_elf: {
    floor: '#d8d4c8',
    wall: '#6d8a74',
    rugA: '#2d6a56',
    rugB: '#53a588',
    trim: '#f4e4a1',
    lampGlow: '#9fffe0',
    winDay: '#c6f6ff',
    winNight: '#28466e',
  },
  dark_elf: {
    floor: '#3f384a',
    wall: '#2c2238',
    rugA: '#54224f',
    rugB: '#7d3877',
    trim: '#c9a3f2',
    lampGlow: '#cf8cff',
    winDay: '#7f6d99',
    winNight: '#1a0f2b',
  },
  goblin: {
    floor: '#6b5842',
    wall: '#4d3b2c',
    rugA: '#694227',
    rugB: '#875736',
    trim: '#c79a58',
    lampGlow: '#ff9c42',
    winDay: '#91876a',
    winNight: '#241a13',
  },
  imperial: {
    floor: '#b5aa99',
    wall: '#6f5f58',
    rugA: '#8f242c',
    rugB: '#b8353f',
    trim: '#f5d25c',
    lampGlow: '#ffe07d',
    winDay: '#99d6f5',
    winNight: '#1c2a54',
  },
  kingdom: {
    floor: '#999288',
    wall: '#525f73',
    rugA: '#2d4b82',
    rugB: '#4a6da8',
    trim: '#f0cc6b',
    lampGlow: '#ffd870',
    winDay: '#9ed2f0',
    winNight: '#192647',
  },
  abandoned: {
    floor: '#574e42',
    wall: '#3b372e',
    rugA: '#3d4732',
    rugB: '#4f5e41',
    trim: '#7d8a6d',
    lampGlow: '#a9cf80',
    winDay: '#6d7a64',
    winNight: '#121a16',
  },
  witch: {
    floor: '#3b2d42',
    wall: '#2b1e33',
    rugA: '#4c1d57',
    rugB: '#7a2c8a',
    trim: '#c084fc',
    lampGlow: '#d896ff',
    winDay: '#7f4ca3',
    winNight: '#28113b',
  },
  witch_abandoned: {
    floor: '#363038',
    wall: '#252126',
    rugA: '#352b38',
    rugB: '#443a47',
    trim: '#6b656e',
    lampGlow: '#7ca376',
    winDay: '#49454f',
    winNight: '#110f14',
  },
};

export function createCulturalInterior(opts: {
  id: string;
  name: string;
  culture: InteriorCulture;
  socialTier: InteriorSocialTier;
  faction: FactionId;
  settlementId: string;
  houseType: string;
  outdoorTx: number;
  outdoorTy: number;
  exitWorldX: number;
  exitWorldY: number;
  ownerName: string;
  isRestricted: boolean;
  initialLampLit: boolean;
}): HouseInterior {
  const isGrand = opts.socialTier === 'royal' || opts.socialTier === 'noble';
  const roomW = isGrand ? 13 : opts.socialTier === 'merchant' ? 12 : 11;
  const roomH = isGrand ? 9 : 8;
  const pal = CULTURE_PALETTES[opts.culture];
  const chestId = `cchest_${opts.id}`;
  const bedKind: FurnitureKind =
    opts.socialTier === 'royal' || opts.socialTier === 'noble'
      ? 'bed_luxury'
      : opts.socialTier === 'merchant' || opts.culture === 'high_elf'
        ? 'bed_comfortable'
        : 'bed_simple';

  const cx = Math.floor(roomW / 2);
  const cy = Math.floor(roomH / 2);

  const furniture: InteriorFurniture[] = [
    { id: `${opts.id}_rug`, kind: 'rug', tx: cx, ty: cy, ownedByVillage: true },
    { id: `${opts.id}_fp`, kind: 'fireplace', tx: cx, ty: 1, ownedByVillage: true, lit: opts.initialLampLit },
    { id: `${opts.id}_bed`, kind: bedKind, tx: 2, ty: 2, ownedByVillage: true },
    { id: `${opts.id}_chest`, kind: 'chest', tx: roomW - 2, ty: 2, ownedByVillage: true, chestId },
    { id: `${opts.id}_tbl`, kind: 'table', tx: cx, ty: cy, ownedByVillage: true },
    { id: `${opts.id}_ch1`, kind: 'chair', tx: cx - 1, ty: cy, ownedByVillage: true },
    { id: `${opts.id}_ch2`, kind: 'chair', tx: cx + 1, ty: cy, ownedByVillage: true },
    { id: `${opts.id}_cook`, kind: 'cooking_station', tx: roomW - 2, ty: roomH - 3, ownedByVillage: true },
    { id: `${opts.id}_lamp1`, kind: 'lamp', tx: 3, ty: 1, ownedByVillage: true, lit: opts.initialLampLit },
    { id: `${opts.id}_lamp2`, kind: 'lamp', tx: roomW - 4, ty: roomH - 3, ownedByVillage: true, lit: opts.initialLampLit },
    { id: `${opts.id}_ban`, kind: 'banner', tx: roomW - 3, ty: 1, ownedByVillage: true },
    { id: `${opts.id}_dec`, kind: 'decoration', tx: 2, ty: roomH - 3, ownedByVillage: true },
  ];

  if (opts.socialTier === 'artisan' || opts.houseType === 'workshop' || opts.houseType === 'barracks') {
    furniture.push({ id: `${opts.id}_wb`, kind: 'workbench', tx: 1, ty: 3, ownedByVillage: true });
  } else {
    furniture.push({ id: `${opts.id}_bs`, kind: 'bookshelf', tx: 1, ty: 1, ownedByVillage: true });
  }
  if (isGrand) {
    furniture.push({ id: `${opts.id}_bs2`, kind: 'bookshelf', tx: roomW - 2, ty: 1, ownedByVillage: true });
    furniture.push({ id: `${opts.id}_ban2`, kind: 'banner', tx: 2, ty: 1, ownedByVillage: true });
  }

  return {
    id: opts.id,
    name: opts.name,
    ownerType: 'npc',
    ownerId: opts.settlementId,
    settlementId: opts.settlementId,
    houseType: opts.houseType,
    outdoorTx: opts.outdoorTx,
    outdoorTy: opts.outdoorTy,
    exitWorldX: opts.exitWorldX,
    exitWorldY: opts.exitWorldY,
    roomW,
    roomH,
    level: isGrand ? 3 : opts.socialTier === 'merchant' ? 2 : 1,
    furniture,
    floorTint: pal.floor,
    wallTint: pal.wall,
    culture: opts.culture,
    socialTier: opts.socialTier,
    faction: opts.faction,
    lampLit: opts.initialLampLit,
    isTrespassRestricted: opts.isRestricted,
    ownerName: opts.ownerName,
  };
}

export function createPlayerHouseInterior(
  id: string,
  houseType: PlayerHouseType,
  outdoorTx: number,
  outdoorTy: number
): HouseInterior {
  const isLarge = houseType === 'stone_house' || houseType === 'large_house' || houseType === 'farmhouse';
  const roomW = isLarge ? 13 : 11;
  const roomH = isLarge ? 9 : 8;
  const isStone = houseType === 'stone_house';
  const chestId = `pchest_${id}`;
  const label =
    houseType === 'stone_house'
      ? 'My Stone House'
      : houseType === 'large_house'
        ? 'My Large House'
        : houseType === 'farmhouse'
          ? 'My Farmhouse'
          : 'My Wooden House';

  const furniture: InteriorFurniture[] = [
    { id: `${id}_rug`, kind: 'rug', tx: Math.floor(roomW / 2), ty: Math.floor(roomH / 2), ownedByVillage: false },
    { id: `${id}_fp`, kind: 'fireplace', tx: Math.floor(roomW / 2), ty: 1, ownedByVillage: false },
    { id: `${id}_bed`, kind: isLarge ? 'bed_comfortable' : 'bed_simple', tx: 2, ty: 2, ownedByVillage: false },
    { id: `${id}_chest`, kind: 'chest', tx: roomW - 2, ty: 2, ownedByVillage: false, chestId },
    { id: `${id}_tbl`, kind: 'table', tx: Math.floor(roomW / 2), ty: Math.floor(roomH / 2), ownedByVillage: false },
    { id: `${id}_ch1`, kind: 'chair', tx: Math.floor(roomW / 2) - 1, ty: Math.floor(roomH / 2), ownedByVillage: false },
    { id: `${id}_dec`, kind: 'decoration', tx: roomW - 3, ty: 1, ownedByVillage: false },
  ];

  return {
    id,
    name: label,
    ownerType: 'player',
    ownerId: 'player',
    houseType,
    outdoorTx,
    outdoorTy,
    roomW,
    roomH,
    level: isLarge ? 2 : 1,
    furniture,
    floorTint: isStone ? '#8c8a86' : '#b28454',
    wallTint: isStone ? '#666770' : '#855c3c',
  };
}

export function createAbandonedHouseInterior(
  id: string,
  outdoorTx: number,
  outdoorTy: number
): HouseInterior {
  const roomW = 11;
  const roomH = 8;
  const chestId = `abchest_${outdoorTx}_${outdoorTy}`;
  const furniture: InteriorFurniture[] = [
    { id: `${id}_rug`, kind: 'rug', tx: 5, ty: 4, ownedByVillage: false, broken: true, tilt: -0.04 },
    {
      id: `${id}_bed`,
      kind: 'bed_simple',
      tx: 2,
      ty: 2,
      ownedByVillage: false,
      bedType: 'abandoned',
      isAbandonedBed: true,
    },
    { id: `${id}_chest_locked`, kind: 'chest', tx: roomW - 2, ty: 2, ownedByVillage: true, chestId, locked: true },
    { id: `${id}_tbl`, kind: 'table', tx: 5, ty: 4, ownedByVillage: false, broken: true, tilt: -0.09 },
    { id: `${id}_ch1`, kind: 'chair', tx: 4, ty: 4, ownedByVillage: false, broken: true, tilt: 0.24 },
    { id: `${id}_bs`, kind: 'bookshelf', tx: 1, ty: 1, ownedByVillage: false, broken: true, tilt: 0.04 },
    { id: `${id}_rack`, kind: 'tool_rack', tx: 3, ty: 2, ownedByVillage: true, looted: false },
    { id: `${id}_fp`, kind: 'fireplace', tx: 5, ty: 1, ownedByVillage: false, lit: false },
    { id: `${id}_lamp`, kind: 'lamp', tx: 3, ty: 1, ownedByVillage: false, lit: false },
    { id: `${id}_dec`, kind: 'decoration', tx: roomW - 3, ty: 5, ownedByVillage: false, broken: true, tilt: -0.18 },
  ];

  return {
    id,
    name: 'Rumah Terbengkalai',
    ownerType: 'npc',
    ownerId: null,
    houseType: 'abandoned_house',
    interiorType: 'abandoned',
    outdoorTx,
    outdoorTy,
    roomW,
    roomH,
    level: 1,
    furniture,
    floorTint: '#4a4136',
    wallTint: '#312c24',
    culture: 'abandoned',
    socialTier: 'common',
    lampLit: false,
    isTrespassRestricted: false,
    isAbandoned: true,
  };
}

export function createWitchHutInterior(
  id: string,
  outdoorTx: number,
  outdoorTy: number,
  ownerName = 'Penyihir Kutukan',
  abandoned = false
): HouseInterior {
  const roomW = 11;
  const roomH = 8;
  const chestId = `wchest_${outdoorTx}_${outdoorTy}`;
  const furniture: InteriorFurniture[] = [
    { id: `${id}_rug`, kind: 'rug', tx: 5, ty: 4, ownedByVillage: false, broken: abandoned, tilt: abandoned ? -0.05 : 0 },
    { id: `${id}_cauldron`, kind: 'cooking_station', tx: 5, ty: 3, ownedByVillage: false, broken: abandoned, tilt: abandoned ? 0.18 : 0 },
    { id: `${id}_tbl1`, kind: 'table', tx: 3, ty: 4, ownedByVillage: false, broken: abandoned, tilt: abandoned ? -0.14 : 0 },
    { id: `${id}_tbl2`, kind: 'table', tx: 7, ty: 4, ownedByVillage: false, broken: abandoned, tilt: abandoned ? 0.12 : 0 },
    { id: `${id}_bs1`, kind: 'bookshelf', tx: 2, ty: 1, ownedByVillage: false, broken: abandoned, tilt: abandoned ? -0.08 : 0 },
    { id: `${id}_bs2`, kind: 'bookshelf', tx: 8, ty: 1, ownedByVillage: false, broken: abandoned, tilt: abandoned ? 0.1 : 0 },
    { id: `${id}_rack`, kind: 'tool_rack', tx: 1, ty: 3, ownedByVillage: !abandoned, looted: false },
    { id: `${id}_ch1`, kind: 'chair', tx: 4, ty: 5, ownedByVillage: false, broken: abandoned, tilt: abandoned ? 0.34 : 0 },
    { id: `${id}_bed`, kind: 'bed_simple', tx: 9, ty: 5, ownedByVillage: false, bedType: abandoned ? 'abandoned' : 'normal', isAbandonedBed: abandoned },
    { id: `${id}_chest`, kind: 'chest', tx: 9, ty: 2, ownedByVillage: !abandoned, chestId, locked: !abandoned },
    { id: `${id}_lamp1`, kind: 'lamp', tx: 4, ty: 1, ownedByVillage: false, lit: !abandoned },
    { id: `${id}_lamp2`, kind: 'lamp', tx: 6, ty: 1, ownedByVillage: false, lit: !abandoned },
    { id: `${id}_fp`, kind: 'fireplace', tx: 5, ty: 1, ownedByVillage: false, lit: !abandoned },
    { id: `${id}_dec`, kind: 'decoration', tx: 2, ty: 5, ownedByVillage: false, broken: abandoned, tilt: abandoned ? -0.22 : 0 },
  ];

  return {
    id,
    name: abandoned ? 'Rumah Penyihir Terbengkalai' : `Pondok Ramuan ${ownerName}`,
    ownerType: 'npc',
    ownerId: null,
    ownerName,
    houseType: abandoned ? 'witch_hut_abandoned' : 'witch_hut',
    interiorType: abandoned ? 'witch_abandoned' : 'witch',
    outdoorTx,
    outdoorTy,
    roomW,
    roomH,
    level: 1,
    furniture,
    floorTint: abandoned ? '#363038' : '#3b2d42',
    wallTint: abandoned ? '#252126' : '#2b1e33',
    culture: abandoned ? 'witch_abandoned' : 'witch',
    socialTier: 'common',
    lampLit: !abandoned,
    isTrespassRestricted: false,
    isAbandoned: abandoned,
  };
}

export function convertWitchHutInteriorToAbandoned(intr: HouseInterior): void {
  intr.name = 'Rumah Penyihir Terbengkalai';
  intr.houseType = 'witch_hut_abandoned';
  intr.interiorType = 'witch_abandoned';
  intr.culture = 'witch_abandoned';
  intr.floorTint = '#363038';
  intr.wallTint = '#252126';
  intr.lampLit = false;
  intr.isAbandoned = true;
  for (let i = 0; i < intr.furniture.length; i++) {
    const f = intr.furniture[i];
    if (f.kind === 'lamp' || f.kind === 'fireplace') {
      f.lit = false;
    } else if (f.kind === 'chest') {
      f.locked = false;
      f.ownedByVillage = false;
    } else if (f.kind === 'bed_simple') {
      f.bedType = 'abandoned';
      f.isAbandonedBed = true;
    } else {
      f.broken = true;
      f.tilt = (i % 2 === 0 ? 1 : -1) * (0.08 + ((i * 7) % 16) * 0.012);
    }
  }
}

export function createLivestockBarnInterior(
  id: string,
  outdoorTx: number,
  outdoorTy: number
): HouseInterior {
  const roomW = 12;
  const roomH = 9;
  const furniture: InteriorFurniture[] = [
    { id: `${id}_lamp_l`, kind: 'lamp', tx: 1, ty: 1, ownedByVillage: true, lit: true },
    { id: `${id}_lamp_r`, kind: 'lamp', tx: roomW - 2, ty: 1, ownedByVillage: true, lit: true },
  ];

  return {
    id,
    name: 'Bangunan Ternak',
    ownerType: 'player',
    ownerId: 'player',
    houseType: 'livestock_barn',
    outdoorTx,
    outdoorTy,
    roomW,
    roomH,
    level: 1,
    furniture,
    floorTint: '#7a5a3a',
    wallTint: '#6e231c',
    culture: 'villager',
    socialTier: 'common',
    lampLit: true,
    isTrespassRestricted: false,
    isLivestockBarn: true,
  };
}

export function createImperialCastleInterior(
  id: string,
  outdoorTx: number,
  outdoorTy: number
): HouseInterior {
  const roomW = 14;
  const roomH = 10;
  const furniture: InteriorFurniture[] = [
    { id: `${id}_lamp_1`, kind: 'lamp', tx: 3, ty: 1, ownedByVillage: true, lit: true },
    { id: `${id}_lamp_2`, kind: 'lamp', tx: 10, ty: 1, ownedByVillage: true, lit: true },
    { id: `${id}_lamp_3`, kind: 'lamp', tx: 4, ty: 6, ownedByVillage: true, lit: true },
    { id: `${id}_lamp_4`, kind: 'lamp', tx: 9, ty: 6, ownedByVillage: true, lit: true },
    { id: `${id}_table_l`, kind: 'table', tx: 2, ty: 4, ownedByVillage: true },
    { id: `${id}_table_r`, kind: 'table', tx: 11, ty: 4, ownedByVillage: true },
    { id: `${id}_chest_royal`, kind: 'chest', tx: 11, ty: 2, chestId: `${id}_royal_vault`, ownedByVillage: true },
  ];
  return {
    id,
    name: 'Istana Aurelia — Aula Takhta',
    ownerType: 'village',
    ownerId: 'emp_capital',
    houseType: 'imperial_castle',
    outdoorTx,
    outdoorTy,
    roomW,
    roomH,
    level: 3,
    furniture,
    floorTint: '#c8bea8',
    wallTint: '#594b3b',
    culture: 'imperial',
    socialTier: 'royal',
    lampLit: true,
    isTrespassRestricted: false,
    interiorType: 'castle',
  };
}

export function createImperialPrisonInterior(
  id: string,
  outdoorTx: number,
  outdoorTy: number
): HouseInterior {
  const roomW = 12;
  const roomH = 9;
  const furniture: InteriorFurniture[] = [
    { id: `${id}_bed_c1`, kind: 'bed_simple', tx: 1, ty: 2, ownedByVillage: true },
    { id: `${id}_bed_c2`, kind: 'bed_simple', tx: 9, ty: 2, ownedByVillage: true },
    { id: `${id}_desk_w`, kind: 'table', tx: 5, ty: 5, ownedByVillage: true },
    { id: `${id}_lamp_p1`, kind: 'lamp', tx: 3, ty: 1, ownedByVillage: true, lit: true },
    { id: `${id}_lamp_p2`, kind: 'lamp', tx: 8, ty: 1, ownedByVillage: true, lit: true },
  ];
  return {
    id,
    name: 'Penjara Kekaisaran — Blok Sel',
    ownerType: 'village',
    ownerId: 'emp_capital',
    houseType: 'imperial_prison',
    outdoorTx,
    outdoorTy,
    roomW,
    roomH,
    level: 1,
    furniture,
    floorTint: '#484f59',
    wallTint: '#2b3038',
    culture: 'imperial',
    socialTier: 'common',
    lampLit: true,
    isTrespassRestricted: false,
    interiorType: 'prison',
  };
}

export function applyPlayerHouseUpgradeDecorations(interior: HouseInterior): void {
  if (!isPlayerHouseInterior(interior) || interior.level < 2) return;
  const cx = Math.floor(interior.roomW / 2);
  const cy = Math.floor(interior.roomH / 2);
  const hasId = (id: string) => interior.furniture.some((f) => f.id === id);
  const isOccupied = (tx: number, ty: number) =>
    interior.furniture.some((f) => f.kind !== 'rug' && f.tx === tx && f.ty === ty);
  const tryAdd = (item: InteriorFurniture, fallbacks?: [number, number][]) => {
    if (hasId(item.id)) return;
    const spots: [number, number][] = [[item.tx, item.ty], ...(fallbacks ?? [])];
    for (const [sx, sy] of spots) {
      if (sx < 1 || sx >= interior.roomW - 1 || sy < 1 || sy >= interior.roomH - 1) continue;
      if (sy === interior.roomH - 1 && sx === cx) continue; // Keep door clear
      if (!isOccupied(sx, sy)) {
        interior.furniture.push({ ...item, tx: sx, ty: sy });
        return;
      }
    }
  };

  // Level 2: cozy upgraded furnishings (second chair, bookshelf, warm lamp, potted plant, wall banner)
  tryAdd(
    { id: `${interior.id}_upg_ch2`, kind: 'chair', tx: cx + 1, ty: cy, ownedByVillage: false },
    [[cx - 1, cy + 1], [cx + 1, cy - 1]]
  );
  tryAdd(
    { id: `${interior.id}_upg_bs1`, kind: 'bookshelf', tx: 1, ty: 1, ownedByVillage: false },
    [[1, 2], [2, 1]]
  );
  tryAdd(
    { id: `${interior.id}_upg_lamp1`, kind: 'lamp', tx: 3, ty: 1, ownedByVillage: false, lit: true },
    [[4, 1], [1, 3]]
  );
  tryAdd(
    { id: `${interior.id}_upg_plant1`, kind: 'decoration', tx: 1, ty: interior.roomH - 3, ownedByVillage: false },
    [[2, interior.roomH - 2], [1, interior.roomH - 2]]
  );
  tryAdd(
    { id: `${interior.id}_upg_ban1`, kind: 'banner', tx: interior.roomW - 3, ty: 1, ownedByVillage: false },
    [[interior.roomW - 4, 1]]
  );

  // Level 3: grand residence additions (extra bookshelf, warm corner lamp, second potted plant, twin banner)
  if (interior.level >= 3) {
    tryAdd(
      { id: `${interior.id}_upg_bs2`, kind: 'bookshelf', tx: interior.roomW - 2, ty: 1, ownedByVillage: false },
      [[interior.roomW - 2, 3], [interior.roomW - 3, 2]]
    );
    tryAdd(
      { id: `${interior.id}_upg_lamp2`, kind: 'lamp', tx: interior.roomW - 2, ty: interior.roomH - 3, ownedByVillage: false, lit: true },
      [[interior.roomW - 2, interior.roomH - 2], [interior.roomW - 3, interior.roomH - 2]]
    );
    tryAdd(
      { id: `${interior.id}_upg_plant2`, kind: 'decoration', tx: interior.roomW - 3, ty: interior.roomH - 3, ownedByVillage: false },
      [[interior.roomW - 4, interior.roomH - 2], [2, interior.roomH - 3]]
    );
    tryAdd(
      { id: `${interior.id}_upg_ban2`, kind: 'banner', tx: 2, ty: 1, ownedByVillage: false },
      [[4, 1]]
    );
    if (!interior.furniture.some((f) => f.kind === 'rug')) {
      interior.furniture.push({ id: `${interior.id}_rug`, kind: 'rug', tx: cx, ty: cy, ownedByVillage: false });
    }
  }
  if (interior.lampLit === undefined) interior.lampLit = true;
}

export function expandPlayerInterior(interior: HouseInterior): boolean {
  if (interior.ownerType !== 'player' && !isPlayerHouseInterior(interior)) return false;
  if (interior.level >= 3) return false;
  interior.level += 1;
  interior.roomW = Math.min(15, interior.roomW + 2);
  interior.roomH = Math.min(11, interior.roomH + 1);
  // Shift fireplace & starter center rug to stay centered cleanly in expanded room
  const cx = Math.floor(interior.roomW / 2);
  const cy = Math.floor(interior.roomH / 2);
  const fp = interior.furniture.find((f) => f.kind === 'fireplace');
  if (fp) fp.tx = cx;
  const starterRug = interior.furniture.find((f) => f.id === `${interior.id}_rug` && f.kind === 'rug');
  if (starterRug) {
    starterRug.tx = cx;
    starterRug.ty = cy;
  }
  // Automatically add progressive interior decorations for player houses (idempotent, never overrides player items)
  applyPlayerHouseUpgradeDecorations(interior);
  return true;
}

export function findInteriorOrigin(
  canvasW: number,
  canvasH: number,
  interior: HouseInterior
): { ox: number; oy: number; scale: number } {
  const roomPxW = interior.roomW * TILE_SIZE;
  const roomPxH = interior.roomH * TILE_SIZE;
  const scale = Math.max(1.2, Math.min(2.2, Math.min((canvasW * 0.88) / roomPxW, (canvasH * 0.78) / roomPxH)));
  const ox = Math.floor((canvasW - roomPxW * scale) / 2);
  const oy = Math.floor((canvasH - roomPxH * scale) / 2);
  return { ox, oy, scale };
}

function drawFurniturePiece(
  ctx: CanvasRenderingContext2D,
  f: InteriorFurniture,
  animTime: number,
  isNight: boolean,
  alpha = 1,
  culture: InteriorCulture = 'villager',
  roomLampLit = true
): void {
  const x = f.tx * TILE_SIZE;
  const y = f.ty * TILE_SIZE;
  const pal = CULTURE_PALETTES[culture];
  const isOldBed = Boolean(f.isAbandonedBed || f.bedType === 'abandoned' || (culture === 'abandoned' && isBedKind(f.kind)));
  ctx.save();
  ctx.globalAlpha = alpha;
  if (f.tilt) {
    const cx = x + TILE_SIZE * 0.5;
    const cy = y + TILE_SIZE * 0.5;
    ctx.translate(cx, cy);
    ctx.rotate(f.tilt);
    ctx.translate(-cx, -cy);
  }

  switch (f.kind) {
    case 'rug': {
      ctx.fillStyle = culture === 'abandoned' ? '#4a3d33' : f.ownedByVillage ? pal.rugA : '#3d6f8a';
      ctx.fillRect(x - 16, y - 10, TILE_SIZE * 2, TILE_SIZE * 1.65);
      ctx.strokeStyle = culture === 'abandoned' ? '#635346' : pal.trim;
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 12, y - 6, TILE_SIZE * 2 - 8, TILE_SIZE * 1.65 - 8);
      ctx.fillStyle = culture === 'abandoned' ? '#3a3029' : f.ownedByVillage ? pal.rugB : '#5390ad';
      ctx.fillRect(x - 4, y + 2, TILE_SIZE * 2 - 24, TILE_SIZE * 1.65 - 24);
      if (f.broken) {
        ctx.fillStyle = 'rgba(20,16,12,0.55)';
        ctx.fillRect(x + 28, y + 18, 16, 12);
        ctx.fillRect(x - 14, y - 8, 9, 7);
      }
      break;
    }
    case 'bed_simple':
    case 'bed_comfortable':
    case 'bed_luxury': {
      const quilt = isOldBed
        ? '#5b5646'
        : f.kind === 'bed_luxury'
          ? '#8c2d5e'
          : f.kind === 'bed_comfortable'
            ? '#3d6fa8'
            : '#8a5d42';
      const trim = isOldBed
        ? '#877f6a'
        : f.kind === 'bed_luxury'
          ? '#f5cf6e'
          : f.kind === 'bed_comfortable'
            ? '#9fd0ff'
            : '#c99b6a';
      // Frame
      ctx.fillStyle = isOldBed ? '#362417' : '#4a2f1d';
      ctx.fillRect(x + 2, y + 2, 28, 30);
      ctx.fillStyle = isOldBed ? '#523b28' : f.kind === 'bed_luxury' ? '#e8bf5a' : '#7a5032';
      ctx.fillRect(x + 3, y + 1, 26, 6);
      // Pillow
      ctx.fillStyle = isOldBed ? '#c7beaa' : '#f5eee0';
      ctx.fillRect(x + 5, y + 6, 22, 8);
      ctx.fillStyle = isOldBed ? '#9e947f' : '#ded4be';
      ctx.fillRect(x + 5, y + 12, 22, 2);
      // Blanket
      ctx.fillStyle = quilt;
      ctx.fillRect(x + 4, y + 14, 24, 15);
      ctx.fillStyle = trim;
      ctx.fillRect(x + 4, y + 14, 24, 3);
      if (isOldBed) {
        // Stitched patch so player recognizes it as an old emergency bed
        ctx.fillStyle = '#6f5c43';
        ctx.fillRect(x + 8, y + 20, 7, 6);
        ctx.fillStyle = '#40362a';
        ctx.fillRect(x + 20, y + 23, 5, 4);
      } else if (f.kind === 'bed_luxury') {
        ctx.fillStyle = '#ffe58a';
        ctx.fillRect(x + 14, y + 20, 4, 4);
      }
      break;
    }
    case 'table': {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x + 2, y + 22, 28, 6);
      ctx.fillStyle = f.broken ? '#40291a' : '#5c3b24';
      ctx.fillRect(x + 4, y + 16, 4, 12);
      ctx.fillRect(x + 24, y + 16, 4, f.broken ? 9 : 12);
      ctx.fillStyle = f.broken ? '#6b4d32' : '#9c6b42';
      ctx.fillRect(x + 1, y + 6, 30, 14);
      ctx.fillStyle = f.broken ? '#7e5c3d' : '#b88354';
      ctx.fillRect(x + 3, y + 8, 26, 9);
      if (f.broken) {
        ctx.fillStyle = '#241810';
        ctx.fillRect(x + 12, y + 7, 2, 12);
        ctx.fillRect(x + 14, y + 13, 6, 2);
      }
      break;
    }
    case 'chair': {
      ctx.fillStyle = f.broken ? '#382417' : '#4f321e';
      ctx.fillRect(x + 9, y + 6, 14, 10);
      ctx.fillStyle = f.broken ? '#5e4129' : '#8f5e39';
      ctx.fillRect(x + 10, y + 7, 12, 7);
      ctx.fillStyle = f.broken ? '#4f3520' : '#734828';
      ctx.fillRect(x + 8, y + 16, 16, 7);
      ctx.fillStyle = '#382417';
      ctx.fillRect(x + 9, y + 23, 3, 5);
      if (!f.broken) ctx.fillRect(x + 20, y + 23, 3, 5);
      else ctx.fillRect(x + 20, y + 23, 3, 2);
      break;
    }
    case 'chest': {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x + 4, y + 23, 24, 6);
      ctx.fillStyle = f.ownedByVillage ? '#5e3c2c' : '#734a26';
      ctx.fillRect(x + 4, y + 10, 24, 16);
      ctx.fillStyle = f.ownedByVillage ? '#916044' : '#a8703b';
      ctx.fillRect(x + 5, y + 11, 22, 6);
      if (f.opened) {
        // Open chest lid (already looted once)
        ctx.fillStyle = '#4f321e';
        ctx.fillRect(x + 4, y + 6, 24, 6);
        ctx.fillStyle = '#734a26';
        ctx.fillRect(x + 5, y + 7, 22, 4);
        ctx.fillStyle = '#241812';
        ctx.fillRect(x + 6, y + 12, 20, 5);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x + 14, y + 16, 4, 3);
      } else if (f.locked) {
        // Heavy iron padlock indicator for locked abandoned-house chests
        ctx.fillStyle = '#475569';
        ctx.fillRect(x + 4, y + 16, 24, 2);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x + 12, y + 13, 8, 8);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + 15, y + 16, 2, 3);
      } else {
        ctx.fillStyle = f.ownedByVillage ? '#d9a441' : '#e0b34c';
        ctx.fillRect(x + 4, y + 16, 24, 2);
        ctx.fillRect(x + 14, y + 15, 4, 5);
      }
      break;
    }
    case 'bookshelf': {
      ctx.fillStyle = '#4f331f';
      ctx.fillRect(x + 2, y - 6, 28, 34);
      ctx.fillStyle = '#734c2f';
      ctx.fillRect(x + 4, y - 4, 24, 30);
      const bookCols = ['#b8423c', '#3f7ea6', '#5e964b', '#d9a441', '#7a4b75'];
      for (let row = 0; row < 3; row++) {
        ctx.fillStyle = '#3d2515';
        ctx.fillRect(x + 5, y - 1 + row * 9, 22, 7);
        for (let b = 0; b < 5; b++) {
          ctx.fillStyle = bookCols[(row * 2 + b) % bookCols.length];
          ctx.fillRect(x + 6 + b * 4, y - 1 + row * 9, 3, 6 + (b % 2));
        }
      }
      break;
    }
    case 'fireplace': {
      ctx.fillStyle = '#575352';
      ctx.fillRect(x - 2, y - 10, 36, 34);
      ctx.fillStyle = '#736f6c';
      ctx.fillRect(x, y - 8, 32, 8);
      ctx.fillStyle = '#241b1a';
      ctx.fillRect(x + 6, y + 4, 20, 18);
      const flick = Math.sin(animTime * 9) * 2;
      ctx.fillStyle = '#e8612c';
      ctx.fillRect(x + 9, y + 10 - flick * 0.4, 14, 11 + flick * 0.4);
      ctx.fillStyle = '#ffd24d';
      ctx.fillRect(x + 12, y + 13, 8, 8);
      if (alpha >= 0.99) {
        const glowR = isNight ? 110 : 75;
        ctx.drawImage(getFireplaceGlowCanvas(), x + 16 - glowR, y + 16 - glowR, glowR * 2, glowR * 2);
      }
      break;
    }
    case 'decoration': {
      if (f.broken) {
        // Broken terracotta pot & small debris pile
        ctx.fillStyle = '#4a3222';
        ctx.fillRect(x + 8, y + 18, 9, 6);
        ctx.fillRect(x + 18, y + 20, 6, 5);
        ctx.fillStyle = '#6b4730';
        ctx.fillRect(x + 10, y + 16, 5, 3);
        ctx.fillStyle = '#3b4a2f';
        ctx.fillRect(x + 14, y + 15, 3, 6);
        ctx.fillStyle = '#6b6457';
        ctx.fillRect(x + 6, y + 22, 4, 3);
        ctx.fillRect(x + 21, y + 23, 3, 2);
      } else {
        ctx.fillStyle = '#6d472c';
        ctx.fillRect(x + 10, y + 14, 12, 12);
        ctx.fillStyle = '#9c6844';
        ctx.fillRect(x + 9, y + 12, 14, 3);
        ctx.fillStyle = '#4f9c4e';
        ctx.fillRect(x + 13, y + 6, 2, 7);
        ctx.fillRect(x + 17, y + 5, 2, 8);
        ctx.fillStyle = '#f26a7f';
        ctx.fillRect(x + 11, y + 3, 5, 5);
        ctx.fillStyle = '#ffd859';
        ctx.fillRect(x + 16, y + 2, 5, 5);
      }
      break;
    }
    case 'workbench': {
      ctx.fillStyle = '#5c3b22';
      ctx.fillRect(x + 2, y + 8, 28, 18);
      ctx.fillStyle = '#a87544';
      ctx.fillRect(x + 2, y + 6, 28, 8);
      ctx.fillStyle = '#8b939c';
      ctx.fillRect(x + 6, y + 8, 8, 3);
      ctx.fillStyle = '#d9b56a';
      ctx.fillRect(x + 18, y + 8, 7, 4);
      break;
    }
    case 'cooking_station': {
      ctx.fillStyle = '#4d4847';
      ctx.fillRect(x + 2, y + 8, 28, 19);
      ctx.fillStyle = '#736c69';
      ctx.fillRect(x + 3, y + 6, 26, 7);
      ctx.fillStyle = '#241c1b';
      ctx.fillRect(x + 8, y + 8, 16, 6);
      ctx.fillStyle = '#f27d2e';
      ctx.fillRect(x + 10, y + 10, 12, 3);
      break;
    }
    case 'lamp': {
      const lit = (f.lit ?? roomLampLit) && roomLampLit;
      // Stand / lantern post
      ctx.fillStyle = '#3b281a';
      ctx.fillRect(x + 13, y + 12, 6, 16);
      ctx.fillStyle = '#5c3f26';
      ctx.fillRect(x + 10, y + 25, 12, 3);
      // Lantern frame
      ctx.fillStyle = culture === 'high_elf' ? '#dce8e0' : culture === 'imperial' ? '#d4b04c' : '#2f2926';
      ctx.fillRect(x + 9, y + 2, 14, 12);
      ctx.fillStyle = lit ? pal.lampGlow : '#4a4e57';
      ctx.fillRect(x + 11, y + 4, 10, 8);
      if (lit) {
        const flick = Math.sin(animTime * 7 + f.tx) * 6;
        const glowR = (isNight ? 96 : 54) + flick * 0.4;
        ctx.save();
        ctx.globalAlpha = alpha * (isNight ? 0.55 : 0.25);
        ctx.drawImage(getFireplaceGlowCanvas(), x + 16 - glowR, y + 8 - glowR, glowR * 2, glowR * 2);
        ctx.restore();
      }
      break;
    }
    case 'banner': {
      ctx.fillStyle = '#4f3822';
      ctx.fillRect(x + 5, y - 4, 22, 3);
      ctx.fillStyle = pal.rugA;
      ctx.fillRect(x + 7, y - 1, 18, 22);
      ctx.fillStyle = pal.trim;
      ctx.fillRect(x + 13, y + 4, 6, 10);
      ctx.fillStyle = pal.rugA;
      ctx.fillRect(x + 7, y + 21, 6, 4);
      ctx.fillRect(x + 19, y + 21, 6, 4);
      break;
    }
    case 'tool_rack': {
      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(x + 2, y + 24, 28, 6);
      // Weathered wooden rack frame
      ctx.fillStyle = '#3b2618';
      ctx.fillRect(x + 3, y + 2, 26, 24);
      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(x + 5, y + 4, 22, 20);
      // Horizontal crossbar & pegs
      ctx.fillStyle = '#3b2618';
      ctx.fillRect(x + 5, y + 9, 22, 3);
      ctx.fillRect(x + 5, y + 17, 22, 3);
      ctx.fillStyle = '#7c5c3e';
      ctx.fillRect(x + 8, y + 9, 2, 2);
      ctx.fillRect(x + 15, y + 9, 2, 2);
      ctx.fillRect(x + 22, y + 9, 2, 2);
      if (!f.looted) {
        // Hanging rusty iron tools & coiled strap (gleam cue)
        ctx.fillStyle = '#8b4a2b';
        ctx.fillRect(x + 7, y + 11, 3, 12);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x + 6, y + 11, 6, 4);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(x + 14, y + 11, 4, 10);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(x + 21, y + 11, 3, 9);
        // Subtle glint dot so players notice unlooted rack
        const pulse = Math.sin(animTime * 4) > 0.25;
        if (pulse) {
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(x + 9, y + 11, 2, 2);
          ctx.fillRect(x + 21, y + 12, 2, 2);
        }
      } else {
        // Dusty cobweb / empty rack indicator
        ctx.fillStyle = 'rgba(203,213,225,0.28)';
        ctx.fillRect(x + 6, y + 5, 5, 2);
        ctx.fillRect(x + 6, y + 7, 3, 2);
      }
      break;
    }
  }
  ctx.restore();
}

const abandonedRoomCache = new Map<string, HTMLCanvasElement>();

function drawCobweb(ctx: CanvasRenderingContext2D, x: number, y: number, flipX: number, size: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX, 1);
  ctx.strokeStyle = 'rgba(218, 222, 228, 0.36)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size, 0);
  ctx.moveTo(0, 0);
  ctx.lineTo(0, size);
  ctx.moveTo(0, 0);
  ctx.lineTo(size * 0.72, size * 0.72);
  ctx.moveTo(size * 0.4, 0);
  ctx.quadraticCurveTo(size * 0.35, size * 0.35, 0, size * 0.4);
  ctx.moveTo(size * 0.78, 0);
  ctx.quadraticCurveTo(size * 0.62, size * 0.62, 0, size * 0.78);
  ctx.stroke();
  ctx.restore();
}

function getAbandonedRoomStaticCanvas(roomW: number, roomH: number, isNight: boolean, pal: (typeof CULTURE_PALETTES)[InteriorCulture]): HTMLCanvasElement {
  const key = `${roomW}x${roomH}_${isNight ? 'n' : 'd'}`;
  const cached = abandonedRoomCache.get(key);
  if (cached) return cached;
  const w = roomW * TILE_SIZE;
  const h = roomH * TILE_SIZE;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) return c;

  // Dull worn wooden floor with broken/missing plank holes
  const midDoor = Math.floor(roomW / 2);
  for (let ty = 1; ty < roomH; ty++) {
    for (let tx = 0; tx < roomW; tx++) {
      const px = tx * TILE_SIZE;
      const py = ty * TILE_SIZE;
      const isEdge = tx === 0 || tx === roomW - 1 || ty === roomH - 1;
      if (isEdge && !(ty === roomH - 1 && tx === midDoor)) {
        g.fillStyle = '#312c24';
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        g.fillStyle = 'rgba(0,0,0,0.32)';
        g.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 4);
        // Subtle moss patches along damp edge walls
        if ((tx + ty * 3) % 4 === 0) {
          g.fillStyle = 'rgba(66, 86, 52, 0.38)';
          g.fillRect(px + 6, py + 8, 9, 5);
          g.fillRect(px + 10, py + 13, 6, 4);
        }
      } else {
        const hash = Math.abs(Math.imul(tx + 7, 374761393) ^ Math.imul(ty + 13, 668265263)) % 100;
        g.fillStyle = hash < 35 ? '#453c31' : hash < 70 ? '#4d4337' : '#3f372d';
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        // Plank seams & vertical stagger
        g.fillStyle = 'rgba(18,14,10,0.45)';
        g.fillRect(px, py + 10, TILE_SIZE, 1);
        g.fillRect(px, py + 21, TILE_SIZE, 1);
        g.fillRect(px, py + 31, TILE_SIZE, 1);
        g.fillRect(px + ((tx * 11 + ty * 7) % 24) + 3, py, 1, 10);
        g.fillRect(px + ((tx * 17 + ty * 5) % 24) + 2, py + 11, 1, 10);
        // Damp stain on select tiles
        if (hash > 82) {
          g.fillStyle = 'rgba(28, 34, 24, 0.28)';
          g.fillRect(px + 4, py + 6, 16, 12);
          g.fillRect(px + 12, py + 16, 10, 6);
        }
        // Broken / missing plank gap exposing dark subfloor
        if ((tx === 7 && ty === 3) || (tx === 2 && ty === 5) || (tx === 8 && ty === 6) || (tx === 4 && ty === 6)) {
          g.fillStyle = '#1c1612';
          g.fillRect(px + 5, py + 11, 18, 9);
          g.fillStyle = '#2d251d';
          g.fillRect(px + 11, py + 11, 2, 9);
          g.fillStyle = '#5e5242';
          g.fillRect(px + 4, py + 10, 6, 1);
          g.fillRect(px + 18, py + 20, 6, 1);
        }
      }
    }
  }

  // Cracked & mossy north wall
  g.fillStyle = '#2f2b23';
  g.fillRect(0, 0, w, TILE_SIZE + 4);
  g.fillStyle = 'rgba(0,0,0,0.38)';
  g.fillRect(0, TILE_SIZE, w, 5);
  g.fillStyle = 'rgba(255,255,255,0.05)';
  g.fillRect(0, 0, w, 3);
  // Damp vertical streaks & moss
  for (let x = 22; x < w - 20; x += 48) {
    g.fillStyle = 'rgba(24, 30, 20, 0.34)';
    g.fillRect(x, 6, 8, 22);
    g.fillStyle = 'rgba(62, 82, 48, 0.36)';
    g.fillRect(x - 2, TILE_SIZE - 9, 12, 8);
  }
  // Wall cracks
  g.fillStyle = 'rgba(12, 10, 8, 0.58)';
  g.fillRect(1.5 * TILE_SIZE, 8, 2, 14);
  g.fillRect(1.5 * TILE_SIZE + 2, 18, 5, 2);
  g.fillRect(4.3 * TILE_SIZE, 5, 2, 11);
  g.fillRect(4.3 * TILE_SIZE - 4, 14, 5, 2);
  g.fillRect(7.1 * TILE_SIZE, 10, 2, 16);
  g.fillRect(7.1 * TILE_SIZE + 2, 20, 4, 2);

  // Broken north windows
  const winXs = [2.5 * TILE_SIZE, (roomW - 3.5) * TILE_SIZE];
  for (let wi = 0; wi < winXs.length; wi++) {
    const wx = winXs[wi];
    g.fillStyle = '#261b12';
    g.fillRect(wx, 6, 30, 22);
    g.fillStyle = isNight ? pal.winNight : pal.winDay;
    g.fillRect(wx + 3, 9, 24, 16);
    // Jagged broken glass shards
    g.fillStyle = isNight ? '#0a0e16' : '#1b2024';
    g.beginPath();
    g.moveTo(wx + 3, 9);
    g.lineTo(wx + 15, 9);
    g.lineTo(wx + 10, 17);
    g.lineTo(wx + 3, 21);
    g.closePath();
    g.fill();
    // Crooked mullion
    g.fillStyle = '#261b12';
    g.fillRect(wx + 14, 9, 2, 16);
    g.fillRect(wx + 3, 16, 24, 2);
    g.fillStyle = 'rgba(220,225,230,0.45)';
    g.fillRect(wx + 17, 11, 2, 2);
    g.fillRect(wx + 22, 21, 3, 2);
    drawCobweb(g, wx + 29, 7, -1, 12);
  }

  // Cobwebs in corners & above old tool rack (tx=3)
  drawCobweb(g, 0, TILE_SIZE + 2, 1, 22);
  drawCobweb(g, w, TILE_SIZE + 2, -1, 22);
  drawCobweb(g, 0, h - TILE_SIZE, 1, 18);
  drawCobweb(g, w, h - TILE_SIZE, -1, 18);
  drawCobweb(g, 3 * TILE_SIZE + 2, TILE_SIZE + 2, 1, 16);
  drawCobweb(g, 4 * TILE_SIZE - 2, TILE_SIZE + 2, -1, 14);

  // Small dust & rubble piles
  const rubbleSpots: [number, number][] = [
    [1.2 * TILE_SIZE, 6.2 * TILE_SIZE],
    [8.8 * TILE_SIZE, 2.4 * TILE_SIZE],
    [6.6 * TILE_SIZE, 5.7 * TILE_SIZE],
    [9.1 * TILE_SIZE, 6.1 * TILE_SIZE],
  ];
  for (const [rx, ry] of rubbleSpots) {
    g.fillStyle = 'rgba(130, 118, 98, 0.25)';
    g.fillRect(rx - 4, ry, 18, 8);
    g.fillStyle = '#5c554b';
    g.fillRect(rx, ry + 1, 5, 4);
    g.fillRect(rx + 6, ry + 3, 4, 3);
    g.fillStyle = '#403a32';
    g.fillRect(rx + 2, ry + 4, 3, 2);
  }

  abandonedRoomCache.set(key, c);
  return c;
}

const specialRoomCache = new Map<string, HTMLCanvasElement>();
const normalRoomCache = new Map<string, HTMLCanvasElement>();

function drawWallPainting(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  variant: 'forest' | 'sunset',
  frameColor: string
): void {
  const rx = Math.floor(x);
  const ry = Math.floor(y);
  g.fillStyle = frameColor;
  g.fillRect(rx, ry, w, h);
  g.fillStyle = variant === 'sunset' ? '#f2a154' : '#7ac0e8';
  g.fillRect(rx + 2, ry + 2, w - 4, h - 4);
  if (variant === 'sunset') {
    g.fillStyle = '#ffe58f';
    g.fillRect(rx + Math.floor(w / 2) - 2, ry + 4, 4, 4);
    g.fillStyle = '#734a3a';
    g.fillRect(rx + 2, ry + h - 6, w - 4, 4);
    g.fillStyle = '#c45b47';
    g.fillRect(rx + 2, ry + h - 9, w - 4, 3);
  } else {
    g.fillStyle = '#3f8a48';
    g.fillRect(rx + 2, ry + h - 7, w - 4, 5);
    g.fillStyle = '#265c32';
    g.fillRect(rx + 4, ry + 5, 4, 7);
    g.fillRect(rx + w - 9, ry + 6, 4, 6);
  }
}

function getNormalRoomStaticCanvas(
  roomW: number,
  roomH: number,
  floorTint: string,
  wallTint: string,
  culture: InteriorCulture,
  level: number,
  isNight: boolean,
  isPlayerHome: boolean
): HTMLCanvasElement {
  const pal = CULTURE_PALETTES[culture];
  const lvTier = isPlayerHome ? Math.max(1, Math.min(3, level)) : 1;
  const key = `${roomW}x${roomH}:${floorTint}:${wallTint}:${culture}:${lvTier}:${isNight ? 'n' : 'd'}:${isPlayerHome ? 'p' : 'o'}`;
  const cached = normalRoomCache.get(key);
  if (cached) return cached;

  if (normalRoomCache.size > 24) {
    const firstKey = normalRoomCache.keys().next().value;
    if (firstKey !== undefined) normalRoomCache.delete(firstKey);
  }

  const wPx = roomW * TILE_SIZE;
  const hPx = roomH * TILE_SIZE;
  const c = document.createElement('canvas');
  c.width = wPx;
  c.height = hPx;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  const midDoor = Math.floor(roomW / 2);

  // Floor tiles
  for (let ty = 1; ty < roomH; ty++) {
    for (let tx = 0; tx < roomW; tx++) {
      const px = tx * TILE_SIZE;
      const py = ty * TILE_SIZE;
      const isEdge = tx === 0 || tx === roomW - 1 || ty === roomH - 1;
      if (isEdge && !(ty === roomH - 1 && tx === midDoor)) {
        g.fillStyle = wallTint;
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        g.fillStyle = 'rgba(0,0,0,0.22)';
        g.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 4);
      } else {
        const alt = (tx + ty) % 2 === 0;
        g.fillStyle = floorTint;
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        g.fillStyle = alt ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        g.fillStyle = 'rgba(0,0,0,0.12)';
        g.fillRect(px, py + 15, TILE_SIZE, 1);
        g.fillRect(px, py + 31, TILE_SIZE, 1);
      }
    }
  }

  // Upgrade floor trim, cozy runner carpet & hearth apron (pre-baked into cache!)
  if (isPlayerHome && lvTier >= 2) {
    const padX = TILE_SIZE + 4;
    const padY = TILE_SIZE + 6;
    const innerW = wPx - TILE_SIZE * 2 - 8;
    const innerH = hPx - TILE_SIZE * 2 - 10;
    g.strokeStyle = lvTier >= 3 ? 'rgba(242, 204, 107, 0.35)' : 'rgba(84, 52, 28, 0.32)';
    g.lineWidth = 2;
    g.strokeRect(padX, padY, innerW, innerH);
    // Warm woven carpet runner from entry door up toward center
    const rx = midDoor * TILE_SIZE + 4;
    const runnerTop = Math.floor(roomH / 2) * TILE_SIZE + 12;
    const runnerH = (roomH - 1) * TILE_SIZE - runnerTop;
    if (runnerH > 6) {
      g.fillStyle = lvTier >= 3 ? '#8c2832' : '#436e82';
      g.fillRect(rx, runnerTop, TILE_SIZE - 8, runnerH);
      g.fillStyle = lvTier >= 3 ? '#f0c858' : '#d6c192';
      g.fillRect(rx + 2, runnerTop, 2, runnerH);
      g.fillRect(rx + TILE_SIZE - 12, runnerTop, 2, runnerH);
    }
  }
  if (isPlayerHome && lvTier >= 3) {
    // Ornate stone hearthstone apron centered below fireplace
    const hx = midDoor * TILE_SIZE - 8;
    const hy = TILE_SIZE + 4;
    g.fillStyle = '#5c5855';
    g.fillRect(hx, hy, TILE_SIZE + 16, 22);
    g.fillStyle = '#87817c';
    g.fillRect(hx + 2, hy + 2, TILE_SIZE + 12, 18);
    g.fillStyle = '#d4b04c';
    g.fillRect(hx, hy + 20, TILE_SIZE + 16, 2);
  }

  // North Wall + Baseboard / Wainscoting
  g.fillStyle = wallTint;
  g.fillRect(0, 0, wPx, TILE_SIZE + 4);
  if (isPlayerHome && lvTier >= 2) {
    g.fillStyle = 'rgba(42, 24, 14, 0.34)';
    g.fillRect(0, TILE_SIZE - 8, wPx, 12);
    g.fillStyle = lvTier >= 3 ? '#d4b04c' : '#a87d4c';
    g.fillRect(0, TILE_SIZE - 9, wPx, 2);
  }
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(0, TILE_SIZE, wPx, 5);
  g.fillStyle = 'rgba(255,255,255,0.08)';
  g.fillRect(0, 0, wPx, 4);

  // Two cultural windows on north wall
  const winXs = [2.5 * TILE_SIZE, (roomW - 3.5) * TILE_SIZE];
  for (const wx of winXs) {
    g.fillStyle = culture === 'imperial' ? '#d4b04c' : culture === 'high_elf' ? '#e8ede8' : lvTier >= 3 ? '#c9a04c' : '#3d281a';
    g.fillRect(Math.floor(wx), 6, 30, 22);
    g.fillStyle = isNight ? pal.winNight : pal.winDay;
    g.fillRect(Math.floor(wx) + 3, 9, 24, 16);
    g.fillStyle = culture === 'goblin' ? '#2e2218' : '#3d281a';
    g.fillRect(Math.floor(wx) + 14, 9, 2, 16);
    g.fillRect(Math.floor(wx) + 3, 16, 24, 2);
    if (isNight) {
      g.fillStyle = pal.lampGlow;
      g.fillRect(Math.floor(wx) + 20, 12, 2, 2);
    }
  }

  // Framed wall paintings unlocked on upgrade (cached once in room static canvas!)
  if (isPlayerHome && lvTier >= 2) {
    drawWallPainting(g, (midDoor - 1.6) * TILE_SIZE, 8, 22, 16, 'forest', '#543822');
  }
  if (isPlayerHome && lvTier >= 3) {
    drawWallPainting(g, (midDoor + 1.9) * TILE_SIZE, 8, 22, 16, 'sunset', '#d4b04c');
  }

  normalRoomCache.set(key, c);
  return c;
}

function getCastleStaticCanvas(roomW: number, roomH: number, isNight: boolean): HTMLCanvasElement {
  const key = `castle:${roomW}x${roomH}:${isNight ? 'n' : 'd'}`;
  const cached = specialRoomCache.get(key);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = roomW * TILE_SIZE;
  c.height = roomH * TILE_SIZE;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  const wPx = c.width;
  const hPx = c.height;

  // Checkerboard polished marble floor
  for (let ty = 1; ty < roomH; ty++) {
    for (let tx = 0; tx < roomW; tx++) {
      const px = tx * TILE_SIZE;
      const py = ty * TILE_SIZE;
      const isEdge = tx === 0 || tx === roomW - 1 || ty === roomH - 1;
      if (isEdge && !(ty === roomH - 1 && tx === Math.floor(roomW / 2))) {
        g.fillStyle = '#4f4134';
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        g.fillStyle = '#d4b04c';
        g.fillRect(px, py + 2, TILE_SIZE, 2);
      } else {
        const alt = (tx + ty) % 2 === 0;
        g.fillStyle = alt ? '#e4dcc9' : '#c9bda4';
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        g.fillStyle = 'rgba(255,255,255,0.14)';
        g.fillRect(px + 2, py + 2, 10, 4);
      }
    }
  }

  // Grand North Wall with gilded arches & stained glass windows
  g.fillStyle = '#5a4736';
  g.fillRect(0, 0, wPx, TILE_SIZE + 8);
  g.fillStyle = '#d4b04c';
  g.fillRect(0, TILE_SIZE + 4, wPx, 3);
  g.fillRect(0, 2, wPx, 2);
  for (const wx of [2 * TILE_SIZE, (roomW - 3) * TILE_SIZE, Math.floor(roomW / 2 - 0.5) * TILE_SIZE]) {
    g.fillStyle = '#d4b04c';
    g.fillRect(wx - 2, 6, 36, 26);
    g.fillStyle = isNight ? '#1e2c52' : '#7ac0e8';
    g.fillRect(wx + 2, 9, 28, 20);
    g.fillStyle = '#ffe58f';
    g.fillRect(wx + 14, 9, 4, 20);
    g.fillRect(wx + 2, 18, 28, 3);
  }

  // Royal Crimson Carpet Runner leading up to Throne Dais
  const midX = Math.floor(roomW / 2) * TILE_SIZE;
  g.fillStyle = '#8b1e24';
  g.fillRect(midX - 24, TILE_SIZE + 14, 48, hPx - TILE_SIZE * 2 - 14);
  g.fillStyle = '#f2c961';
  g.fillRect(midX - 24, TILE_SIZE + 14, 3, hPx - TILE_SIZE * 2 - 14);
  g.fillRect(midX + 21, TILE_SIZE + 14, 3, hPx - TILE_SIZE * 2 - 14);
  g.fillRect(midX - 20, TILE_SIZE + 14, 40, 2);

  // Elevated Golden Throne Dais
  g.fillStyle = '#735a42';
  g.fillRect(midX - 42, TILE_SIZE + 6, 84, 34);
  g.fillStyle = '#d4b04c';
  g.fillRect(midX - 42, TILE_SIZE + 6, 84, 3);
  g.fillRect(midX - 18, TILE_SIZE + 2, 36, 28);
  g.fillStyle = '#a31f27';
  g.fillRect(midX - 14, TILE_SIZE + 6, 28, 20);
  g.fillStyle = '#ffe58f';
  g.fillRect(midX - 6, TILE_SIZE + 2, 12, 5);

  // Side Royal Banners & Marble Columns
  for (const bx of [1.6 * TILE_SIZE, (roomW - 2.6) * TILE_SIZE]) {
    g.fillStyle = '#8b1e24';
    g.fillRect(bx, TILE_SIZE + 8, 20, 34);
    g.fillStyle = '#f2c961';
    g.fillRect(bx + 8, TILE_SIZE + 14, 4, 16);
    g.fillRect(bx + 4, TILE_SIZE + 18, 12, 4);
  }
  for (const [cx, cy] of [
    [3.5 * TILE_SIZE, 3.2 * TILE_SIZE],
    [(roomW - 4.5) * TILE_SIZE, 3.2 * TILE_SIZE],
    [3.5 * TILE_SIZE, 6.2 * TILE_SIZE],
    [(roomW - 4.5) * TILE_SIZE, 6.2 * TILE_SIZE],
  ]) {
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(cx + 2, cy + 20, 24, 8);
    g.fillStyle = '#d8d0bc';
    g.fillRect(cx + 4, cy - 12, 20, 34);
    g.fillStyle = '#f2ebdb';
    g.fillRect(cx + 6, cy - 10, 6, 30);
    g.fillStyle = '#d4b04c';
    g.fillRect(cx + 2, cy - 14, 24, 5);
    g.fillRect(cx + 2, cy + 18, 24, 5);
  }

  specialRoomCache.set(key, c);
  return c;
}

function getPrisonStaticCanvas(roomW: number, roomH: number, isNight: boolean): HTMLCanvasElement {
  const key = `prison:${roomW}x${roomH}:${isNight ? 'n' : 'd'}`;
  const cached = specialRoomCache.get(key);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = roomW * TILE_SIZE;
  c.height = roomH * TILE_SIZE;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  const wPx = c.width;

  // Cold rough flagstone floor
  for (let ty = 1; ty < roomH; ty++) {
    for (let tx = 0; tx < roomW; tx++) {
      const px = tx * TILE_SIZE;
      const py = ty * TILE_SIZE;
      const isEdge = tx === 0 || tx === roomW - 1 || ty === roomH - 1;
      if (isEdge && !(ty === roomH - 1 && tx === Math.floor(roomW / 2))) {
        g.fillStyle = '#252a31';
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        g.fillStyle = '#181c21';
        g.fillRect(px, py + 14, TILE_SIZE, 2);
      } else {
        const alt = (tx + ty) % 2 === 0;
        g.fillStyle = alt ? '#4d5561' : '#404752';
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        g.fillStyle = 'rgba(0,0,0,0.22)';
        g.fillRect(px, py + 15, TILE_SIZE, 1);
        g.fillRect(px + 15, py, 1, 16);
      }
    }
  }

  // Heavy Stone North Wall with Iron-Barred High Windows
  g.fillStyle = '#262b33';
  g.fillRect(0, 0, wPx, TILE_SIZE + 6);
  g.fillStyle = '#191d22';
  g.fillRect(0, TILE_SIZE + 2, wPx, 4);
  for (const wx of [1.5 * TILE_SIZE, (roomW - 2.5) * TILE_SIZE]) {
    g.fillStyle = '#14171c';
    g.fillRect(wx, 8, 28, 18);
    g.fillStyle = isNight ? '#1b263b' : '#647d96';
    g.fillRect(wx + 2, 10, 24, 14);
    g.fillStyle = '#14171c';
    g.fillRect(wx + 8, 10, 2, 14);
    g.fillRect(wx + 16, 10, 2, 14);
    g.fillRect(wx + 2, 16, 24, 2);
  }

  // Separate Left & Right Iron-Barred Cell Wings
  const drawCellWing = (startTx: number, endTx: number) => {
    const x1 = startTx * TILE_SIZE;
    const w = (endTx - startTx + 1) * TILE_SIZE;
    const yBar = 3.5 * TILE_SIZE;
    g.fillStyle = 'rgba(0,0,0,0.24)';
    g.fillRect(x1, TILE_SIZE + 6, w, yBar - TILE_SIZE);
    // Horizontal iron rails
    g.fillStyle = '#1f2329';
    g.fillRect(x1, yBar, w, 5);
    g.fillRect(x1, yBar + 16, w, 4);
    // Vertical iron bars
    for (let bx = x1 + 4; bx < x1 + w; bx += 12) {
      g.fillStyle = '#606a78';
      g.fillRect(bx, yBar - 28, 3, 48);
      g.fillStyle = '#1b1f24';
      g.fillRect(bx + 3, yBar - 28, 1, 48);
    }
    // Cell floor drain grate
    g.fillStyle = '#1e2228';
    g.fillRect(x1 + 26, 2.2 * TILE_SIZE, 16, 10);
    g.fillStyle = '#383e47';
    g.fillRect(x1 + 28, 2.2 * TILE_SIZE + 2, 2, 6);
    g.fillRect(x1 + 33, 2.2 * TILE_SIZE + 2, 2, 6);
    g.fillRect(x1 + 38, 2.2 * TILE_SIZE + 2, 2, 6);
  };
  drawCellWing(1, 3);
  drawCellWing(roomW - 4, roomW - 2);

  // Guard Inspection Corridor Mat
  g.fillStyle = '#5c4b3b';
  g.fillRect(Math.floor(roomW / 2) * TILE_SIZE - 16, 5.2 * TILE_SIZE, 32, 3 * TILE_SIZE - 6);

  specialRoomCache.set(key, c);
  return c;
}

export function renderHouseInterior(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  interior: HouseInterior,
  player: PlayerState,
  spouse: Villager | null,
  children: ChildState[],
  animTime: number,
  isNight: boolean,
  selectedTile: { tx: number; ty: number; valid: boolean; previewKind?: FurnitureKind } | null,
  doorHighlight: boolean,
  sleepFade: number,
  playerRenderX?: number,
  playerRenderY?: number,
  dpr = 1,
  ownerNpc?: SettlementNpcEntity | null,
  barnAnimals?: BarnAnimal[],
  barnMeta?: BarnMetaState
): void {
  // Deep cozy outer backdrop
  ctx.fillStyle = '#181312';
  ctx.fillRect(0, 0, canvasW, canvasH);

  const isAbandonedRoom =
    interior.interiorType === 'abandoned' || Boolean(interior.isAbandoned) || interior.culture === 'abandoned';
  const culture: InteriorCulture = isAbandonedRoom ? 'abandoned' : (interior.culture ?? 'villager');
  const pal = CULTURE_PALETTES[culture];
  const lampLit = interior.lampLit ?? true;

  const { ox, oy, scale } = findInteriorOrigin(canvasW, canvasH, interior);
  const roomWpx = interior.roomW * TILE_SIZE;
  const roomHpx = interior.roomH * TILE_SIZE;

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  // Outer wall border shadow
  ctx.fillStyle = '#0d0908';
  ctx.fillRect(-10, -10, roomWpx + 20, roomHpx + 20);

  const isCastleRoom = interior.interiorType === 'castle';
  const isPrisonRoom = interior.interiorType === 'prison';
  if (isCastleRoom) {
    ctx.drawImage(getCastleStaticCanvas(interior.roomW, interior.roomH, isNight), 0, 0);
  } else if (isPrisonRoom) {
    ctx.drawImage(getPrisonStaticCanvas(interior.roomW, interior.roomH, isNight), 0, 0);
  } else if (isAbandonedRoom) {
    // Ultra-lightweight single drawImage blit from cached offscreen abandoned room base
    ctx.drawImage(getAbandonedRoomStaticCanvas(interior.roomW, interior.roomH, isNight, pal), 0, 0);
  } else {
    // Cached static room floor, walls, windows & upgrade decorations (single blit — high FPS!)
    ctx.drawImage(
      getNormalRoomStaticCanvas(
        interior.roomW,
        interior.roomH,
        interior.floorTint,
        interior.wallTint,
        culture,
        interior.level,
        isNight,
        isPlayerHouseInterior(interior)
      ),
      0,
      0
    );
  }

  const isWitchRoom = interior.interiorType === 'witch' || interior.interiorType === 'witch_abandoned';
  const isWitchAbandoned = interior.interiorType === 'witch_abandoned';
  if (isWitchRoom) {
    // Arcane chalk circle under the potion cauldron & ambient alchemy glow or ruined puddles
    const cx = Math.floor(roomWpx * 0.5);
    const cy = Math.floor(roomHpx * 0.52);
    ctx.save();
    if (isWitchAbandoned) {
      // Spilled broken potion puddles & cobwebs in corners
      ctx.fillStyle = 'rgba(72, 130, 78, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx - 28, cy + 16, 26, 12, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(110, 62, 126, 0.28)';
      ctx.beginPath();
      ctx.ellipse(cx + 34, cy + 8, 22, 10, 0.3, 0, Math.PI * 2);
      ctx.fill();
      // Broken glass shards
      ctx.fillStyle = '#a3b1b8';
      ctx.fillRect(cx - 38, cy + 12, 3, 2);
      ctx.fillRect(cx - 18, cy + 20, 2, 2);
      ctx.fillRect(cx + 26, cy + 10, 3, 2);
      // Corner cobwebs
      ctx.strokeStyle = 'rgba(200, 198, 210, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 18); ctx.lineTo(28, 0);
      ctx.moveTo(0, 34); ctx.lineTo(44, 0);
      ctx.moveTo(roomWpx, 18); ctx.lineTo(roomWpx - 28, 0);
      ctx.moveTo(roomWpx, 34); ctx.lineTo(roomWpx - 44, 0);
      ctx.stroke();
    } else {
      // Active glowing arcane alchemy circle on wooden floor
      ctx.strokeStyle = `rgba(192, 132, 252, ${(0.34 + Math.sin(animTime * 2.5) * 0.1).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46, 24, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(168, 85, 247, 0.12)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 44, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      // Floating toxic/arcane potion bubbles above the cauldron
      for (let b = 0; b < 3; b++) {
        const bt = (animTime * 0.9 + b * 0.33) % 1;
        const bx = cx + Math.sin(animTime * 3 + b * 2.1) * 7;
        const by = cy - 18 - bt * 26;
        ctx.fillStyle = b % 2 === 0 ? `rgba(125,255,179,${(1 - bt).toFixed(2)})` : `rgba(216,140,255,${(1 - bt).toFixed(2)})`;
        ctx.fillRect(Math.floor(bx), Math.floor(by), 3, 3);
      }
    }
    ctx.restore();
  }

  // Exit doorway & mat
  const door = getDoorTile(interior);
  const dx = door.tx * TILE_SIZE;
  const dy = door.ty * TILE_SIZE;
  ctx.fillStyle = doorHighlight ? '#8f5e32' : '#5e3d24';
  ctx.fillRect(dx, dy, TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = doorHighlight ? '#f5cf6e' : '#a84f3f';
  ctx.fillRect(dx + 4, dy + 6, TILE_SIZE - 8, 16);
  ctx.fillStyle = '#f2e8cf';
  ctx.fillRect(dx + 12, dy + 24, 8, 3);
  ctx.fillRect(dx + 14, dy + 27, 4, 2);

  // Rugs rendered first under everything
  for (const f of interior.furniture) {
    if (f.kind === 'rug') drawFurniturePiece(ctx, f, animTime, isNight, 1, culture, lampLit);
  }

  // Tile selection highlight + furniture ghost preview
  if (selectedTile) {
    const sx = selectedTile.tx * TILE_SIZE;
    const sy = selectedTile.ty * TILE_SIZE;
    ctx.strokeStyle = selectedTile.valid ? '#73f079' : '#f25a5a';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx + 2, sy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    if (selectedTile.previewKind) {
      drawFurniturePiece(
        ctx,
        {
          id: 'ghost',
          kind: selectedTile.previewKind,
          tx: selectedTile.tx,
          ty: selectedTile.ty,
          ownedByVillage: false,
        },
        animTime,
        isNight,
        0.58
      );
    }
  }

  // Sortable drawables: furniture, player, spouse, children
  const drawables: { y: number; draw: () => void }[] = [];

  for (const f of interior.furniture) {
    if (f.kind === 'rug') continue;
    drawables.push({
      y: f.ty * TILE_SIZE + (f.kind === 'fireplace' ? 8 : 20),
      draw: () => drawFurniturePiece(ctx, f, animTime, isNight, 1, culture, lampLit),
    });
  }

  // Render NPC homeowner inside their home when appropriate
  if (ownerNpc) {
    const oxNpc = (interior.roomW - 3.2) * TILE_SIZE;
    const oyNpc = 4.2 * TILE_SIZE;
    drawables.push({
      y: oyNpc,
      draw: () => {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(oxNpc - 6, oyNpc + 3, 12, 4);
        ctx.fillStyle = ownerNpc.tunicColor;
        ctx.fillRect(oxNpc - 5, oyNpc - 12, 10, 14);
        ctx.fillStyle = ownerNpc.skinColor;
        ctx.fillRect(oxNpc - 4, oyNpc - 20, 8, 8);
        ctx.fillStyle = ownerNpc.hairColor;
        ctx.fillRect(oxNpc - 4, oyNpc - 21, 8, 3);
        drawSingleNameLabel(ctx, ownerNpc.name, Math.round(oxNpc), Math.round(oyNpc) - 26, '#ffe9a8', 6);
        if (isNight) {
          ctx.font = 'bold 6px "Silkscreen", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#b8e0ff';
          ctx.fillText('zZ', Math.round(oxNpc) + 8, Math.round(oyNpc) - 20 - Math.round((animTime * 4) % 5));
        }
      },
    });
  }

  if (spouse) {
    drawables.push({
      y: spouse.y,
      draw: () => {
        drawPlayerSprite(
          ctx,
          spouse.x,
          spouse.y,
          spouse.dir,
          spouse.animTime,
          false,
          spouse.appearance,
          0,
          'hand',
          1,
          false
        );
        drawSingleNameLabel(ctx, spouse.name, Math.round(spouse.x), Math.round(spouse.y) - 30, '#ffd1dc', 6);
      },
    });
  }

  for (const c of children) {
    drawables.push({
      y: c.y,
      draw: () => drawChildSprite(ctx, c, animTime),
    });
  }

  const pX = Math.floor(playerRenderX ?? player.x);
  const pY = Math.floor(playerRenderY ?? player.y);
  drawables.push({
    y: player.sitting ? pY + 2 : pY,
    draw: () =>
      drawPlayerSprite(
        ctx,
        pX,
        pY,
        player.dir,
        player.animTime,
        player.moving,
        player.appearance,
        player.swingTimer > 0 ? player.swingTimer / player.swingDuration : 0,
        player.swingKind,
        1,
        player.sitting,
        false,
        false,
        true
      ),
  });

  if (interior.isLivestockBarn) {
    drawLivestockBarnInteriorExtras(ctx, interior.roomW, interior.roomH, barnAnimals ?? [], animTime, barnMeta);
  }

  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Dynamic night interior dimming driven by lamp state!
  if (isNight) {
    ctx.fillStyle = lampLit ? 'rgba(18, 22, 48, 0.16)' : 'rgba(8, 12, 32, 0.62)';
    ctx.fillRect(0, 0, roomWpx, roomHpx);
  } else if (!lampLit) {
    ctx.fillStyle = 'rgba(16, 18, 28, 0.08)';
    ctx.fillRect(0, 0, roomWpx, roomHpx);
  }

  // Dim gloomy lighting & drifting dust motes for abandoned interiors (zero blur)
  if (isAbandonedRoom) {
    ctx.fillStyle = isNight ? 'rgba(8, 10, 18, 0.24)' : 'rgba(18, 20, 18, 0.22)';
    ctx.fillRect(0, 0, roomWpx, roomHpx);
    ctx.fillStyle = 'rgba(226, 214, 190, 0.36)';
    for (let i = 0; i < 6; i++) {
      const mx = ((i * 53 + animTime * (4 + (i % 3))) % (roomWpx - 40)) + 20;
      const my = ((i * 37 + Math.sin(animTime * 0.9 + i) * 14 + roomHpx) % (roomHpx - 44)) + 24;
      ctx.fillRect(Math.round(mx), Math.round(my), 2, 2);
    }
  }

  ctx.restore();

  // Sleep transition fade
  if (sleepFade > 0) {
    ctx.fillStyle = `rgba(10, 12, 22, ${Math.min(1, sleepFade)})`;
    ctx.fillRect(0, 0, canvasW, canvasH);
  }
}

export function makeDefaultChildAppearance(
  p1: PlayerAppearance,
  p2: PlayerAppearance,
  seed: number
): PlayerAppearance {
  return {
    skin: seed % 2 === 0 ? p1.skin : p2.skin,
    hairStyle: seed % 2 === 0 ? 'bob' : 'short',
    hairColor: seed % 2 === 0 ? p2.hairColor : p1.hairColor,
    shirtColor: seed % 2 === 0 ? '#e6788e' : '#57a8d9',
    pantsColor: p1.pantsColor,
  };
}
