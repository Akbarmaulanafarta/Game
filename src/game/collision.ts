import { TILE_SIZE } from './constants';
import type { ObjectType, TargetInfo, WorldObject } from './types';

export interface AABB {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface ColliderOffset {
  ox: number;
  oy: number;
  w: number;
  h: number;
}

/**
 * Per-object physical collision boxes in pixels relative to the object's tile top-left (tx*32, ty*32).
 * `null` means completely non-solid (player walks smoothly through it).
 * Tree colliders only cover the trunk/base — canopies and fruit are never solid.
 */
export const OBJECT_COLLIDERS: Record<ObjectType, ColliderOffset | null> = {
  // Trees: trunk base ONLY (canopy overhang is completely walkable)
  oak_tree: { ox: 10, oy: 12, w: 12, h: 10 },
  pine_tree: { ox: 10, oy: 13, w: 12, h: 10 },
  elder_tree: { ox: 7, oy: 11, w: 18, h: 12 },
  mob_tree: { ox: 9, oy: 12, w: 14, h: 11 },
  spirit_tree: { ox: 9, oy: 12, w: 14, h: 10 },

  // Non-solid plants, bushes & decorations
  berry_bush: null,
  herb_bush: null,
  fiber_tuft: null,
  wildflower: null,
  moon_flower: null,
  tropical_orchid: null,
  mushroom: null,
  lilypad: null,
  reed: null,
  defensive_spikes: null,
  underwater_kelp: null,
  underwater_coral: null,
  underwater_pearl: null,

  // Rocks & logs (tight lower footprint)
  rock: { ox: 6, oy: 12, w: 20, h: 14 },
  ore_rock: { ox: 6, oy: 12, w: 20, h: 14 },
  iron_rock: { ox: 6, oy: 12, w: 20, h: 14 },
  coal_rock: { ox: 6, oy: 12, w: 20, h: 14 },
  log: { ox: 4, oy: 15, w: 24, h: 10 },

  // Interactive props & furniture
  bench: { ox: 4, oy: 13, w: 24, h: 10 },
  chest: { ox: 5, oy: 13, w: 22, h: 12 },
  treasure_chest: { ox: 5, oy: 13, w: 22, h: 12 },
  sunken_chest: { ox: 5, oy: 13, w: 22, h: 12 },
  campfire: { ox: 7, oy: 13, w: 18, h: 11 },
  large_bonfire: { ox: 3, oy: 11, w: 26, h: 15 },
  workbench: { ox: 3, oy: 12, w: 26, h: 15 },
  furnace: { ox: 4, oy: 12, w: 24, h: 15 },
  cooking_station: { ox: 4, oy: 12, w: 24, h: 15 },
  lamp: { ox: 12, oy: 20, w: 8, h: 7 },
  torch: { ox: 12, oy: 20, w: 8, h: 7 },
  signpost: { ox: 12, oy: 19, w: 8, h: 8 },
  shrine: { ox: 5, oy: 10, w: 22, h: 16 },
  ruin_pillar: { ox: 8, oy: 13, w: 16, h: 14 },

  // Buildings, walls, fences & gates
  wooden_house: { ox: -8, oy: -4, w: 48, h: 28 },
  stone_house: { ox: -8, oy: -4, w: 48, h: 28 },
  abandoned_house: { ox: -8, oy: -4, w: 48, h: 28 },
  livestock_barn: { ox: -12, oy: -6, w: 56, h: 32 },
  watchtower: { ox: 5, oy: 10, w: 22, h: 18 },
  wooden_fence: { ox: 2, oy: 15, w: 28, h: 8 },
  wooden_wall: { ox: 0, oy: 10, w: 32, h: 16 },
  stone_wall: { ox: 0, oy: 10, w: 32, h: 16 },
  wooden_gate: { ox: 0, oy: 10, w: 32, h: 16 },
  stone_gate: { ox: 0, oy: 10, w: 32, h: 16 },
};

/** Player foot collider half-extents (13×8 px centered at player.x, player.y). */
export const PLAYER_COLLIDER_HALF_W = 6.5;
export const PLAYER_COLLIDER_HALF_H = 4;

export function getPlayerCollider(x: number, y: number): AABB {
  return {
    left: x - PLAYER_COLLIDER_HALF_W,
    top: y - PLAYER_COLLIDER_HALF_H,
    right: x + PLAYER_COLLIDER_HALF_W,
    bottom: y + PLAYER_COLLIDER_HALF_H,
  };
}

export function getObjectCollider(obj: WorldObject): AABB | null {
  if ((obj.type === 'wooden_gate' || obj.type === 'stone_gate') && obj.isOpen) {
    return null;
  }
  const offset = OBJECT_COLLIDERS[obj.type];
  if (!offset) return null;
  const baseX = obj.tx * TILE_SIZE;
  const baseY = obj.ty * TILE_SIZE;
  return {
    left: baseX + offset.ox,
    top: baseY + offset.oy,
    right: baseX + offset.ox + offset.w,
    bottom: baseY + offset.oy + offset.h,
  };
}

export function aabbOverlap(a: AABB, b: AABB): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/** Generous, natural world-pixel interaction radii per object type (separate from collision). */
export function getObjectInteractRadius(type: ObjectType): number {
  switch (type) {
    case 'wooden_house':
    case 'stone_house':
    case 'abandoned_house':
    case 'livestock_barn':
    case 'watchtower':
      return 68;
    case 'oak_tree':
    case 'pine_tree':
    case 'elder_tree':
    case 'mob_tree':
    case 'spirit_tree':
    case 'large_bonfire':
      return 50;
    case 'workbench':
    case 'furnace':
    case 'cooking_station':
    case 'campfire':
    case 'shrine':
    case 'chest':
    case 'treasure_chest':
    case 'wooden_gate':
    case 'stone_gate':
    case 'bench':
      return 48;
    case 'rock':
    case 'ore_rock':
    case 'iron_rock':
    case 'coal_rock':
    case 'log':
    case 'berry_bush':
    case 'herb_bush':
    case 'signpost':
      return 44;
    case 'wildflower':
    case 'moon_flower':
    case 'tropical_orchid':
    case 'mushroom':
    case 'fiber_tuft':
      return 40;
    default:
      return 42;
  }
}

/**
 * Concise contextual label shown right above the USE button.
 */
export function getShortActionLabel(action: TargetInfo['actionType'], fullLabel?: string | null): string {
  switch (action) {
    case 'npc':
    case 'official':
    case 'scholar_npc':
      return 'Bicara';
    case 'villager':
      return 'Dagang';
    case 'chest':
    case 'treasure':
    case 'gate':
      return fullLabel?.startsWith('Close') || fullLabel?.startsWith('Tutup') ? 'Tutup' : 'Buka';
    case 'bench_stand':
      return 'Berdiri';
    case 'sit':
      return fullLabel === 'Stand Up' || fullLabel === 'Berdiri' ? 'Berdiri' : 'Duduk';
    case 'pick_fruit':
    case 'harvest':
      return 'Panen';
    case 'forage':
    case 'collect_drop':
      return 'Ambil';
    case 'mine':
      return 'Tambang';
    case 'chop':
      return 'Tebang';
    case 'plant':
      return 'Tanam';
    case 'water':
      return 'Siram';
    case 'fertilize':
      return 'Pupuk';
    case 'till':
      return 'Cangkul';
    case 'place':
      return 'Bangun';
    case 'station':
      return fullLabel?.includes('Cook') || fullLabel?.includes('Masak')
        ? 'Masak'
        : fullLabel?.includes('Furnace') || fullLabel?.includes('Tungku')
          ? 'Lebur'
          : 'Rakit';
    case 'fuel':
      return 'Isi Api';
    case 'rest':
      return 'Rehat';
    case 'sleep':
      return 'Tidur';
    case 'read':
      return 'Baca';
    case 'repair':
      return 'Perbaiki';
    case 'watchtower':
      return fullLabel?.includes('Exit') || fullLabel?.includes('Turun') ? 'Turun' : 'Pantau';
    case 'dive':
      return 'Selam';
    case 'fish':
      return 'Pancing';
    case 'drink':
      return 'Minum';
    case 'attack':
      return 'Serang';
    case 'eat':
      return 'Makan';
    case 'enter_door':
      return 'Masuk';
    case 'exit_door':
      return 'Keluar';
    case 'sleep_bed':
      return 'Tidur';
    case 'interior_chest':
      return 'Buka';
    case 'loot_tool_rack':
      return 'Periksa';
    case 'repair_building':
      return 'Perbaiki';
    case 'world_npc':
      return 'Bicara';
    case 'capital_shop':
      return fullLabel?.startsWith('Beli') ? 'Beli' : 'Toko';
    case 'black_market':
      return 'Dagang';
    case 'village_landmark':
      return fullLabel?.includes('Teh')
        ? 'Teh'
        : fullLabel?.includes('Lonceng')
          ? 'Jam'
          : fullLabel?.includes('Mancur')
            ? 'Minum'
            : 'Papan';
    case 'white_mythic':
      return 'Terima';
    case 'cursed_witch_trade':
      return 'Dagang';
    case 'cursed_witch_hut':
      return 'Masuk';
    case 'swamp_trap_pickup':
      return 'Angkat';
    case 'toggle_lamp':
      return fullLabel?.toLowerCase().includes('nyalakan') || fullLabel?.toLowerCase().includes('light') ? 'Nyalakan' : 'Redupkan';
    default:
      return 'Pakai';
  }
}

/**
 * Lower number = higher contextual priority when multiple objects are within range.
 */
export function getTargetPriorityTier(action: TargetInfo['actionType']): number {
  switch (action) {
    case 'bench_stand':
      return 0;
    case 'npc':
    case 'official':
    case 'scholar_npc':
    case 'villager':
    case 'world_npc':
    case 'capital_shop':
    case 'black_market':
    case 'white_mythic':
    case 'cursed_witch_trade':
    case 'royal_leader':
      return 1;
    case 'chest':
    case 'treasure':
    case 'gate':
    case 'sit':
    case 'station':
    case 'fuel':
    case 'rest':
    case 'sleep':
    case 'village_landmark':
    case 'watchtower':
    case 'read':
    case 'repair':
    case 'enter_door':
    case 'cursed_witch_hut':
    case 'swamp_trap_pickup':
    case 'loot_tool_rack':
    case 'toggle_lamp':
      return 2;
    case 'pick_fruit':
      return 3;
    case 'collect_drop':
      return 4;
    case 'harvest':
      return 4;
    case 'forage':
    case 'mine':
    case 'chop':
      return 5;
    case 'water':
    case 'plant':
    case 'fertilize':
      return 6;
    case 'dive':
    case 'drink':
    case 'fish':
      return 7;
    case 'till':
      return 8;
    case 'attack':
      return 9;
    case 'place':
      return 2;
    case 'eat':
      return 10;
    case 'exit_door':
    case 'sleep_bed':
    case 'interior_chest':
    case 'repair_building':
      return 2;
    default:
      return 9;
  }
}
