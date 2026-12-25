import { TILE_SIZE } from './constants';
import { biomeAt } from './worldGen';
import type { Direction, ItemId, PlayerState, WorldData } from './types';

// ============================================================
// ALAM ARWAH (SPIRIT REALM) — 120x120 CHUNKED EXPANSION MODULE
// Lightweight pixel-art rendering: offscreen 16x16 chunk caches,
// strict viewport culling, fixed particle & projectile pools,
// zero shadowBlur / zero per-frame allocations in hot loops.
// ============================================================

export type WorldId = 'overworld' | 'spirit_realm';

export type SpiritRegionId =
  | 'spirit_forest'
  | 'forgotten_village'
  | 'mirror_lake'
  | 'regret_swamp'
  | 'bone_valley'
  | 'silent_palace';

export type SpiritTile =
  | 0 // void / deep mist wall
  | 1 // spirit grass / moss
  | 2 // glowing road / cobble path
  | 3 // village stone floor
  | 4 // mirror lake water
  | 5 // toxic swamp water
  | 6 // bridge plank
  | 7 // bone valley ash
  | 8 // silent palace marble
  | 9 // ancient stone wall / cliff
  | 10 // cave tunnel floor
  | 11; // tilled spirit soil

export type SpiritMonsterKind =
  | 'wandering_spirit'
  | 'genderuwo'
  | 'banaspati'
  | 'kuntilanak'
  | 'siluman_harimau'
  | 'spirit_guardian'
  | 'bayangan_rawa'
  | 'penjaga_lentera';

export type SpiritNpcId =
  | 'forgotten_elder'
  | 'spirit_merchant'
  | 'spirit_child'
  | 'forest_guardian';

export type SpiritBossEnding = 'peace' | 'hostile' | 'ally' | null;

export type SpiritModalMode = 'none' | 'gate_ritual' | 'npc_dialog' | 'shop' | 'boss' | 'journal';

export interface SpiritDropEntry {
  item: ItemId;
  min: number;
  max: number;
  chance: number;
}

export interface SpiritMonsterDef {
  kind: SpiritMonsterKind;
  name: string;
  maxHp: number;
  damage: number;
  speed: number;
  aggroRange: number;
  attackRange: number;
  respawnSec: number;
  essenceReward: number;
  dropTable: SpiritDropEntry[];
}

export interface SpiritMonsterEntity {
  id: number;
  kind: SpiritMonsterKind;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  hp: number;
  maxHp: number;
  dir: Direction;
  alive: boolean;
  respawnTimer: number;
  attackCooldown: number;
  specialTimer: number;
  hurtTimer: number;
  vanishTimer: number;
  phase: number;
  isAlly: boolean;
}

export interface SpiritNpcEntity {
  id: SpiritNpcId;
  name: string;
  role: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  altX: number;
  altY: number;
  region: SpiritRegionId;
  robeColor: string;
  accentColor: string;
}

export interface SpiritFaunaEntity {
  id: number;
  kind: 'spirit_deer' | 'moon_rabbit' | 'shadow_fox';
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  dir: Direction;
  waitTimer: number;
  tx: number;
  ty: number;
}

export interface SpiritGatherNode {
  id: string;
  item: ItemId;
  kind: 'ghost_mushroom' | 'moonflower' | 'spirit_root' | 'blood_lotus' | 'eternal_grass' | 'spirit_crystal' | 'ruin_relic';
  tx: number;
  ty: number;
  ready: boolean;
  respawnTimer: number;
}

export interface SpiritFarmPlot {
  tx: number;
  ty: number;
  cropItem: ItemId | null;
  progress: number; // 0..1
  watered: boolean;
}

export interface SpiritProp {
  kind:
    | 'giant_tree'
    | 'ancient_house'
    | 'stone_lantern'
    | 'bone_rib'
    | 'candi_pillar'
    | 'lore_monolith'
    | 'ruin_chest'
    | 'palace_gate'
    | 'fishing_pier'
    | 'cave_arch';
  tx: number;
  ty: number;
  solid: boolean;
  id?: string;
}

export interface SpiritQuestState {
  id: string;
  npcId: SpiritNpcId;
  title: string;
  desc: string;
  progress: number;
  target: number;
  completed: boolean;
  rewarded: boolean;
  rewardText: string;
}

export interface SpiritBossState {
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  active: boolean;
  defeated: boolean;
  ending: SpiritBossEnding;
  attackCooldown: number;
  specialTimer: number;
  hurtTimer: number;
}

export interface SpiritProjectile {
  active: boolean;
  kind: 'boulder' | 'fireball' | 'spirit_orb';
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  life: number;
}

export interface SpiritParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  phase: number;
}

export interface SpiritRealmState {
  worldId: WorldId;
  returnWorldId: 'overworld';
  returnPos: { x: number; y: number } | null;
  spiritGateUnlocked: boolean;
  spiritGatePos: { tx: number; ty: number } | null;
  spiritEssence: number;
  spiritDay: number;
  spiritMinute: number;
  reputation: number;
  tigerAllyUnlocked: boolean;
  palaceUnlocked: boolean;
  discoveredZones: SpiritRegionId[];
  lootedRuins: string[];
  playerX: number;
  playerY: number;
  seed: number;
  quests: SpiritQuestState[];
  farmPlots: SpiritFarmPlot[];
  boss: SpiritBossState;
  monsters: SpiritMonsterEntity[];
  npcs: SpiritNpcEntity[];
  fauna: SpiritFaunaEntity[];
  gatherNodes: SpiritGatherNode[];
  modalMode: SpiritModalMode;
  activeNpcId: SpiritNpcId | null;
  overworldGateDropsSeeded: boolean;
}

export const SPIRIT_MAP_SIZE = 120;
export const SPIRIT_CHUNK_TILES = 16;
export const SPIRIT_GATE_RITUAL: { item: ItemId; count: number; label: string }[] = [
  { item: 'ancient_stone', count: 5, label: 'Ancient Stone' },
  { item: 'jasmine_flower', count: 3, label: 'Jasmine Flower' },
  { item: 'incense', count: 2, label: 'Incense' },
  { item: 'spirit_mustika', count: 1, label: 'Spirit Mustika' },
];

export const SPIRIT_REGION_LABELS: Record<SpiritRegionId, string> = {
  spirit_forest: 'Spirit Forest (Hutan Roh)',
  forgotten_village: 'Forgotten Village (Desa Terlupakan)',
  mirror_lake: 'Mirror Lake (Danau Cermin)',
  regret_swamp: 'Regret Swamp (Rawa Penyesalan)',
  bone_valley: 'Bone Valley (Lembah Tulang)',
  silent_palace: 'Silent Palace (Istana Sunyi)',
};

export const SPIRIT_NPC_META: Record<
  SpiritNpcId,
  { name: string; role: string; color: string; greeting: string }
> = {
  forgotten_elder: {
    name: 'Sesepuh Terlupakan',
    role: 'Penjaga Sejarah Desa',
    color: 'text-teal-200',
    greeting:
      'Jiwa dari dunia manusia jarang menembus kabut ini. Dengarkan masa lalu kami, dan kumpulkan bukti agar Istana Sunyi terbuka.',
  },
  spirit_merchant: {
    name: 'Pedagang Roh',
    role: 'Barter Spirit Essence',
    color: 'text-amber-200',
    greeting:
      'Emas manusia tak berlaku di sini. Bawa Spirit Essence, hasil panen arwah, atau pusaka dari reruntuhan.',
  },
  spirit_child: {
    name: 'Anak Roh',
    role: 'Penjelajah Hutan Roh',
    color: 'text-sky-200',
    greeting:
      'Aku mencari cahaya bulan di dekat danau... Kalau kau kuat, Siluman Harimau di timur sebenarnya bisa jadi teman kita!',
  },
  forest_guardian: {
    name: 'Penjaga Hutan Roh',
    role: 'Pengawal Gerbang Candi',
    color: 'text-emerald-200',
    greeting:
      'Hutan ini terikat janji tua. Kumpulkan bahan alam arwah dan kalahkan kegelapan agar Sang Prabu mau mendengar.',
  },
};

export const SPIRIT_SHOP_ITEMS: {
  item: ItemId;
  buyEssence?: number;
  sellEssence: number;
  desc: string;
}[] = [
  { item: 'spirit_seed_pack', buyEssence: 18, sellEssence: 6, desc: 'Benih untuk kebun Forgotten Village' },
  { item: 'incense', buyEssence: 22, sellEssence: 8, desc: 'Dupa suci ritual & penenang roh' },
  { item: 'water_ward_flask', buyEssence: 30, sellEssence: 12, desc: 'Air suci kelemahan api Banaspati' },
  { item: 'spirit_elixir', buyEssence: 55, sellEssence: 22, desc: 'Pulih +90 HP & +80 Stamina' },
  { item: 'spirit_crystal', buyEssence: 75, sellEssence: 32, desc: 'Kristal roh langka untuk senjata' },
  { item: 'ancient_spirit_key', buyEssence: 240, sellEssence: 90, desc: 'Membuka segel dalam Silent Palace' },
  { item: 'phantom_fish', sellEssence: 18, desc: 'Ikan gaib Mirror Lake' },
  { item: 'spirit_dust', sellEssence: 8, desc: 'Drop Wandering Spirit' },
  { item: 'ectoplasm', sellEssence: 14, desc: 'Energi arwah' },
  { item: 'dark_fur', sellEssence: 16, desc: 'Drop Genderuwo' },
  { item: 'ancient_claw', sellEssence: 24, desc: 'Drop Genderuwo' },
  { item: 'spirit_flame', sellEssence: 18, desc: 'Drop Banaspati' },
  { item: 'burning_core', sellEssence: 34, desc: 'Drop Banaspati' },
  { item: 'phantom_hair', sellEssence: 18, desc: 'Drop Kuntilanak' },
  { item: 'white_veil', sellEssence: 42, desc: 'Drop Kuntilanak' },
  { item: 'spirit_fang', sellEssence: 36, desc: 'Drop Siluman Harimau' },
  { item: 'guardian_pelt', sellEssence: 52, desc: 'Drop Siluman Harimau' },
  { item: 'blood_lotus', sellEssence: 30, desc: 'Bunga langka Regret Swamp' },
];

export const SPIRIT_MONSTER_DEFS: Record<SpiritMonsterKind, SpiritMonsterDef> = {
  wandering_spirit: {
    kind: 'wandering_spirit',
    name: 'Wandering Spirit',
    maxHp: 46,
    damage: 0,
    speed: 34,
    aggroRange: 170,
    attackRange: 0,
    respawnSec: 28,
    essenceReward: 8,
    dropTable: [
      { item: 'spirit_dust', min: 1, max: 2, chance: 1 },
      { item: 'ectoplasm', min: 1, max: 1, chance: 0.45 },
    ],
  },
  genderuwo: {
    kind: 'genderuwo',
    name: 'Genderuwo',
    maxHp: 135,
    damage: 16,
    speed: 44,
    aggroRange: 165,
    attackRange: 34,
    respawnSec: 45,
    essenceReward: 22,
    dropTable: [
      { item: 'dark_fur', min: 1, max: 2, chance: 0.9 },
      { item: 'ancient_claw', min: 1, max: 1, chance: 0.65 },
    ],
  },
  banaspati: {
    kind: 'banaspati',
    name: 'Banaspati',
    maxHp: 92,
    damage: 14,
    speed: 68,
    aggroRange: 210,
    attackRange: 140,
    respawnSec: 40,
    essenceReward: 24,
    dropTable: [
      { item: 'spirit_flame', min: 1, max: 2, chance: 0.95 },
      { item: 'burning_core', min: 1, max: 1, chance: 0.55 },
    ],
  },
  kuntilanak: {
    kind: 'kuntilanak',
    name: 'Kuntilanak',
    maxHp: 108,
    damage: 15,
    speed: 58,
    aggroRange: 195,
    attackRange: 36,
    respawnSec: 46,
    essenceReward: 26,
    dropTable: [
      { item: 'phantom_hair', min: 1, max: 2, chance: 0.95 },
      { item: 'white_veil', min: 1, max: 1, chance: 0.5 },
    ],
  },
  siluman_harimau: {
    kind: 'siluman_harimau',
    name: 'Siluman Harimau',
    maxHp: 165,
    damage: 20,
    speed: 74,
    aggroRange: 185,
    attackRange: 40,
    respawnSec: 60,
    essenceReward: 34,
    dropTable: [
      { item: 'spirit_fang', min: 1, max: 2, chance: 0.9 },
      { item: 'guardian_pelt', min: 1, max: 1, chance: 0.55 },
    ],
  },
  spirit_guardian: {
    kind: 'spirit_guardian',
    name: 'Spirit Guardian',
    maxHp: 280,
    damage: 24,
    speed: 52,
    aggroRange: 210,
    attackRange: 48,
    respawnSec: 95,
    essenceReward: 60,
    dropTable: [
      { item: 'ancient_spirit_key', min: 1, max: 1, chance: 1 },
      { item: 'spirit_crystal', min: 1, max: 2, chance: 0.9 },
    ],
  },
  bayangan_rawa: {
    kind: 'bayangan_rawa',
    name: 'Bayangan Rawa',
    maxHp: 118,
    damage: 17,
    speed: 36,
    aggroRange: 175,
    attackRange: 44,
    respawnSec: 42,
    essenceReward: 28,
    dropTable: [
      { item: 'ectoplasm', min: 1, max: 2, chance: 0.95 },
      { item: 'swamp_moss', min: 1, max: 2, chance: 0.7 },
      { item: 'spirit_dust', min: 1, max: 2, chance: 0.6 },
    ],
  },
  penjaga_lentera: {
    kind: 'penjaga_lentera',
    name: 'Penjaga Lentera',
    maxHp: 150,
    damage: 14,
    speed: 46,
    aggroRange: 210,
    attackRange: 165,
    respawnSec: 55,
    essenceReward: 38,
    dropTable: [
      { item: 'spirit_crystal', min: 1, max: 2, chance: 0.65 },
      { item: 'spirit_flame', min: 1, max: 2, chance: 0.85 },
      { item: 'spirit_mustika', min: 1, max: 1, chance: 0.22 },
    ],
  },
};

export interface SpiritMapData {
  size: number;
  tiles: Uint8Array;
  regions: Uint8Array;
  props: SpiritProp[];
  portalTx: number;
  portalTy: number;
  palaceGateTx: number;
  palaceGateTy: number;
  fishingSpotTx: number;
  fishingSpotTy: number;
  monolithTx: number;
  monolithTy: number;
}

const REGION_INDEX: Record<SpiritRegionId, number> = {
  spirit_forest: 0,
  forgotten_village: 1,
  mirror_lake: 2,
  regret_swamp: 3,
  bone_valley: 4,
  silent_palace: 5,
};
const INDEX_REGION: SpiritRegionId[] = [
  'spirit_forest',
  'forgotten_village',
  'mirror_lake',
  'regret_swamp',
  'bone_valley',
  'silent_palace',
];

function createDefaultQuests(): SpiritQuestState[] {
  return [
    {
      id: 'sq_elder_dust',
      npcId: 'forgotten_elder',
      title: 'Debu Kenangan',
      desc: 'Kumpulkan 3 Spirit Dust dari Spirit Forest untuk Tetua.',
      progress: 0,
      target: 3,
      completed: false,
      rewarded: false,
      rewardText: '+40 Spirit Essence & +15 Reputasi',
    },
    {
      id: 'sq_child_moon',
      npcId: 'spirit_child',
      title: 'Bunga Bulan untuk Roh Kecil',
      desc: 'Ambil 2 Moonflower dari tepi Mirror Lake.',
      progress: 0,
      target: 2,
      completed: false,
      rewarded: false,
      rewardText: '+2 Spirit Seed Pack, +25 Essence & +12 Reputasi',
    },
    {
      id: 'sq_tiger_pact',
      npcId: 'forest_guardian',
      title: 'Sumpah Siluman Harimau',
      desc: 'Kumpulkan 2 Blood Lotus dari Regret Swamp untuk menjinakkan Siluman Harimau.',
      progress: 0,
      target: 2,
      completed: false,
      rewarded: false,
      rewardText: 'Siluman Harimau jadi SEKUTU + +25 Reputasi',
    },
    {
      id: 'sq_silent_palace',
      npcId: 'forgotten_elder',
      title: 'Takhta Tanpa Nama',
      desc: 'Masuki Silent Palace dan temui Sang Prabu Tanpa Nama (Damai / Lawan / Sekutu).',
      progress: 0,
      target: 1,
      completed: false,
      rewarded: false,
      rewardText: 'Mahkota Prabu & berkah abadi dunia',
    },
  ];
}

function createInitialNpcs(): SpiritNpcEntity[] {
  return [
    {
      id: 'forgotten_elder',
      name: 'Tetua Terlupakan',
      role: 'Forgotten Elder',
      x: 56 * TILE_SIZE,
      y: 86 * TILE_SIZE,
      homeX: 56 * TILE_SIZE,
      homeY: 86 * TILE_SIZE,
      altX: 60 * TILE_SIZE,
      altY: 88 * TILE_SIZE,
      region: 'forgotten_village',
      robeColor: '#475569',
      accentColor: '#5eead4',
    },
    {
      id: 'spirit_merchant',
      name: 'Pedagang Arwah',
      role: 'Spirit Merchant',
      x: 66 * TILE_SIZE,
      y: 84 * TILE_SIZE,
      homeX: 66 * TILE_SIZE,
      homeY: 84 * TILE_SIZE,
      altX: 64 * TILE_SIZE,
      altY: 87 * TILE_SIZE,
      region: 'forgotten_village',
      robeColor: '#134e4a',
      accentColor: '#fbbf24',
    },
    {
      id: 'spirit_child',
      name: 'Arwah Kecil',
      role: 'Spirit Child',
      x: 53 * TILE_SIZE,
      y: 92 * TILE_SIZE,
      homeX: 53 * TILE_SIZE,
      homeY: 92 * TILE_SIZE,
      altX: 62 * TILE_SIZE,
      altY: 90 * TILE_SIZE,
      region: 'forgotten_village',
      robeColor: '#94a3b8',
      accentColor: '#e0f2fe',
    },
    {
      id: 'forest_guardian',
      name: 'Penjaga Rimba Roh',
      role: 'Forest Guardian',
      x: 36 * TILE_SIZE,
      y: 66 * TILE_SIZE,
      homeX: 36 * TILE_SIZE,
      homeY: 66 * TILE_SIZE,
      altX: 30 * TILE_SIZE,
      altY: 62 * TILE_SIZE,
      region: 'spirit_forest',
      robeColor: '#14532d',
      accentColor: '#67e8f9',
    },
  ];
}

function createInitialMonsters(): SpiritMonsterEntity[] {
  let id = 1;
  const make = (kind: SpiritMonsterKind, tx: number, ty: number): SpiritMonsterEntity => {
    const def = SPIRIT_MONSTER_DEFS[kind];
    return {
      id: id++,
      kind,
      x: (tx + 0.5) * TILE_SIZE,
      y: (ty + 0.5) * TILE_SIZE,
      homeX: (tx + 0.5) * TILE_SIZE,
      homeY: (ty + 0.5) * TILE_SIZE,
      hp: def.maxHp,
      maxHp: def.maxHp,
      dir: 'down',
      alive: true,
      respawnTimer: 0,
      attackCooldown: 0.4,
      specialTimer: 3 + (id % 3),
      hurtTimer: 0,
      vanishTimer: 0,
      phase: 1,
      isAlly: false,
    };
  };
  return [
    // A. Spirit Forest & gate approach
    make('wandering_spirit', 26, 78),
    make('wandering_spirit', 33, 72),
    make('wandering_spirit', 22, 62),
    make('kuntilanak', 20, 70),
    make('siluman_harimau', 38, 58),
    make('penjaga_lentera', 32, 78),
    // C. Mirror Lake edge
    make('wandering_spirit', 86, 62),
    make('kuntilanak', 94, 70),
    // D. Regret Swamp
    make('genderuwo', 20, 36),
    make('genderuwo', 30, 30),
    make('kuntilanak', 24, 42),
    make('banaspati', 34, 38),
    make('bayangan_rawa', 18, 32),
    make('bayangan_rawa', 28, 40),
    make('bayangan_rawa', 32, 34),
    // E. Bone Valley & ruins
    make('banaspati', 56, 40),
    make('banaspati', 68, 38),
    make('genderuwo', 62, 46),
    make('siluman_harimau', 74, 44),
    make('penjaga_lentera', 54, 34),
    make('penjaga_lentera', 72, 33),
    // Elite guarding Silent Palace gate
    make('spirit_guardian', 60, 29),
  ];
}

function createInitialFauna(): SpiritFaunaEntity[] {
  const list: SpiritFaunaEntity[] = [];
  const specs: { kind: SpiritFaunaEntity['kind']; tx: number; ty: number }[] = [
    { kind: 'spirit_deer', tx: 29, ty: 84 },
    { kind: 'spirit_deer', tx: 88, ty: 78 },
    { kind: 'moon_rabbit', tx: 46, ty: 86 },
    { kind: 'moon_rabbit', tx: 82, ty: 68 },
    { kind: 'shadow_fox', tx: 42, ty: 52 },
    { kind: 'shadow_fox', tx: 72, ty: 56 },
  ];
  specs.forEach((s, i) => {
    list.push({
      id: i + 1,
      kind: s.kind,
      x: (s.tx + 0.5) * TILE_SIZE,
      y: (s.ty + 0.5) * TILE_SIZE,
      homeX: (s.tx + 0.5) * TILE_SIZE,
      homeY: (s.ty + 0.5) * TILE_SIZE,
      dir: 'down',
      waitTimer: 1 + i * 0.5,
      tx: (s.tx + 0.5) * TILE_SIZE,
      ty: (s.ty + 0.5) * TILE_SIZE,
    });
  });
  return list;
}

function createInitialGatherNodes(): SpiritGatherNode[] {
  return [
    // Spirit Forest
    { id: 'gn_gm_1', item: 'ghost_mushroom', kind: 'ghost_mushroom', tx: 25, ty: 84, ready: true, respawnTimer: 0 },
    { id: 'gn_gm_2', item: 'ghost_mushroom', kind: 'ghost_mushroom', tx: 31, ty: 76, ready: true, respawnTimer: 0 },
    { id: 'gn_eg_1', item: 'eternal_grass', kind: 'eternal_grass', tx: 28, ty: 70, ready: true, respawnTimer: 0 },
    { id: 'gn_sr_1', item: 'spirit_root', kind: 'spirit_root', tx: 34, ty: 64, ready: true, respawnTimer: 0 },
    // Mirror Lake
    { id: 'gn_mf_1', item: 'moonflower', kind: 'moonflower', tx: 84, ty: 70, ready: true, respawnTimer: 0 },
    { id: 'gn_mf_2', item: 'moonflower', kind: 'moonflower', tx: 90, ty: 76, ready: true, respawnTimer: 0 },
    { id: 'gn_sc_1', item: 'spirit_crystal', kind: 'spirit_crystal', tx: 96, ty: 58, ready: true, respawnTimer: 0 },
    { id: 'gn_eg_2', item: 'eternal_grass', kind: 'eternal_grass', tx: 78, ty: 74, ready: true, respawnTimer: 0 },
    // Regret Swamp
    { id: 'gn_bl_1', item: 'blood_lotus', kind: 'blood_lotus', tx: 22, ty: 38, ready: true, respawnTimer: 0 },
    { id: 'gn_bl_2', item: 'blood_lotus', kind: 'blood_lotus', tx: 32, ty: 32, ready: true, respawnTimer: 0 },
    { id: 'gn_bl_3', item: 'blood_lotus', kind: 'blood_lotus', tx: 18, ty: 28, ready: true, respawnTimer: 0 },
    // Bone Valley & Ancient Ruins
    { id: 'gn_sc_2', item: 'spirit_crystal', kind: 'spirit_crystal', tx: 66, ty: 42, ready: true, respawnTimer: 0 },
    { id: 'gn_ruin_1', item: 'ancient_claw', kind: 'ruin_relic', tx: 54, ty: 36, ready: true, respawnTimer: 0 },
    { id: 'gn_ruin_2', item: 'spirit_mustika', kind: 'ruin_relic', tx: 70, ty: 34, ready: true, respawnTimer: 0 },
  ];
}

function createInitialFarmPlots(): SpiritFarmPlot[] {
  const plots: SpiritFarmPlot[] = [];
  for (let ty = 90; ty <= 92; ty++) {
    for (let tx = 58; tx <= 62; tx++) {
      plots.push({
        tx,
        ty,
        cropItem: null,
        progress: 0,
        watered: false,
      });
    }
  }
  return plots;
}

export function createInitialSpiritRealmState(seed = 1337): SpiritRealmState {
  return {
    worldId: 'overworld',
    returnWorldId: 'overworld',
    returnPos: null,
    spiritGateUnlocked: false,
    spiritGatePos: null,
    spiritEssence: 35,
    spiritDay: 1,
    spiritMinute: 120,
    reputation: 0,
    tigerAllyUnlocked: false,
    palaceUnlocked: false,
    discoveredZones: ['spirit_forest'],
    lootedRuins: [],
    playerX: 28.5 * TILE_SIZE,
    playerY: 82.5 * TILE_SIZE,
    seed,
    quests: createDefaultQuests(),
    farmPlots: createInitialFarmPlots(),
    boss: {
      name: 'Sang Prabu Tanpa Nama',
      x: 60.5 * TILE_SIZE,
      y: 12.5 * TILE_SIZE,
      hp: 5800,
      maxHp: 5800,
      phase: 1,
      active: true,
      defeated: false,
      ending: null,
      attackCooldown: 1.4,
      specialTimer: 4.5,
      hurtTimer: 0,
    },
    monsters: createInitialMonsters(),
    npcs: createInitialNpcs(),
    fauna: createInitialFauna(),
    gatherNodes: createInitialGatherNodes(),
    modalMode: 'none',
    activeNpcId: null,
    overworldGateDropsSeeded: false,
  };
}

export function normalizeSpiritRealmState(raw: unknown, fallbackSeed = 1337): SpiritRealmState {
  const base = createInitialSpiritRealmState(fallbackSeed);
  if (!raw || typeof raw !== 'object') return base;
  const o = raw as Record<string, unknown>;
  const rPos = o.returnPos as Record<string, unknown> | undefined;
  const gPos = o.spiritGatePos as Record<string, unknown> | undefined;
  const rawBoss = o.boss as Record<string, unknown> | undefined;
  return {
    ...base,
    worldId: o.worldId === 'spirit_realm' ? 'spirit_realm' : 'overworld',
    returnWorldId: 'overworld',
    returnPos:
      rPos && typeof rPos.x === 'number' && typeof rPos.y === 'number'
        ? { x: rPos.x, y: rPos.y }
        : null,
    spiritGateUnlocked: Boolean(o.spiritGateUnlocked),
    spiritGatePos:
      gPos && typeof gPos.tx === 'number' && typeof gPos.ty === 'number'
        ? { tx: Math.floor(gPos.tx), ty: Math.floor(gPos.ty) }
        : null,
    spiritEssence: typeof o.spiritEssence === 'number' && Number.isFinite(o.spiritEssence) ? Math.max(0, Math.floor(o.spiritEssence)) : base.spiritEssence,
    spiritDay: typeof o.spiritDay === 'number' && Number.isFinite(o.spiritDay) ? Math.max(1, Math.floor(o.spiritDay)) : 1,
    spiritMinute: typeof o.spiritMinute === 'number' && Number.isFinite(o.spiritMinute) ? Math.max(0, o.spiritMinute % 1440) : 120,
    reputation: typeof o.reputation === 'number' && Number.isFinite(o.reputation) ? Math.max(-100, Math.min(100, Math.floor(o.reputation))) : 0,
    tigerAllyUnlocked: Boolean(o.tigerAllyUnlocked),
    palaceUnlocked: Boolean(o.palaceUnlocked),
    discoveredZones: Array.isArray(o.discoveredZones)
      ? (o.discoveredZones.filter((z): z is SpiritRegionId => typeof z === 'string' && z in REGION_INDEX) as SpiritRegionId[])
      : base.discoveredZones,
    lootedRuins: Array.isArray(o.lootedRuins)
      ? o.lootedRuins.filter((s): s is string => typeof s === 'string')
      : [],
    playerX: typeof o.playerX === 'number' && Number.isFinite(o.playerX) ? o.playerX : base.playerX,
    playerY: typeof o.playerY === 'number' && Number.isFinite(o.playerY) ? o.playerY : base.playerY,
    seed: typeof o.seed === 'number' && Number.isFinite(o.seed) ? o.seed : fallbackSeed,
    quests: Array.isArray(o.quests) && o.quests.length > 0 ? (o.quests as SpiritQuestState[]) : base.quests,
    farmPlots: Array.isArray(o.farmPlots) && o.farmPlots.length > 0 ? (o.farmPlots as SpiritFarmPlot[]) : base.farmPlots,
    boss: rawBoss
      ? {
          ...base.boss,
          hp: typeof rawBoss.hp === 'number' && Number.isFinite(rawBoss.hp) ? Math.max(0, rawBoss.hp) : base.boss.hp,
          phase: rawBoss.phase === 2 || rawBoss.phase === 3 ? rawBoss.phase : 1,
          defeated: Boolean(rawBoss.defeated),
          ending:
            rawBoss.ending === 'peace' || rawBoss.ending === 'hostile' || rawBoss.ending === 'ally'
              ? rawBoss.ending
              : null,
        }
      : base.boss,
    monsters: (() => {
      if (!Array.isArray(o.monsters) || o.monsters.length === 0) return base.monsters;
      const valid: SpiritMonsterEntity[] = [];
      const seenKinds = new Set<SpiritMonsterKind>();
      let maxId = 0;
      for (const rawM of o.monsters) {
        if (!rawM || typeof rawM !== 'object') continue;
        const m = rawM as Partial<SpiritMonsterEntity>;
        if (typeof m.kind !== 'string' || !(m.kind in SPIRIT_MONSTER_DEFS)) continue;
        const def = SPIRIT_MONSTER_DEFS[m.kind as SpiritMonsterKind];
        const id = typeof m.id === 'number' && Number.isFinite(m.id) ? m.id : maxId + 1;
        if (id > maxId) maxId = id;
        seenKinds.add(def.kind);
        valid.push({
          id,
          kind: def.kind,
          x: typeof m.x === 'number' && Number.isFinite(m.x) ? m.x : 28.5 * TILE_SIZE,
          y: typeof m.y === 'number' && Number.isFinite(m.y) ? m.y : 82.5 * TILE_SIZE,
          homeX: typeof m.homeX === 'number' && Number.isFinite(m.homeX) ? m.homeX : 28.5 * TILE_SIZE,
          homeY: typeof m.homeY === 'number' && Number.isFinite(m.homeY) ? m.homeY : 82.5 * TILE_SIZE,
          hp: typeof m.hp === 'number' && Number.isFinite(m.hp) ? Math.max(0, Math.min(def.maxHp, m.hp)) : def.maxHp,
          maxHp: def.maxHp,
          dir: m.dir === 'up' || m.dir === 'left' || m.dir === 'right' ? m.dir : 'down',
          alive: typeof m.alive === 'boolean' ? m.alive : true,
          respawnTimer: typeof m.respawnTimer === 'number' && Number.isFinite(m.respawnTimer) ? Math.max(0, m.respawnTimer) : 0,
          attackCooldown: typeof m.attackCooldown === 'number' && Number.isFinite(m.attackCooldown) ? Math.max(0, m.attackCooldown) : 0.4,
          specialTimer: typeof m.specialTimer === 'number' && Number.isFinite(m.specialTimer) ? m.specialTimer : 3,
          hurtTimer: 0,
          vanishTimer: 0,
          phase: m.phase === 2 ? 2 : 1,
          isAlly: Boolean(m.isAlly),
        });
      }
      if (valid.length === 0) return base.monsters;
      // Ensure newly introduced Spirit Realm mobs spawn on older saves
      const requiredNewKinds: SpiritMonsterKind[] = ['bayangan_rawa', 'penjaga_lentera'];
      for (const req of requiredNewKinds) {
        if (!seenKinds.has(req)) {
          for (const defM of base.monsters) {
            if (defM.kind === req) {
              maxId += 1;
              valid.push({ ...defM, id: maxId });
            }
          }
        }
      }
      return valid;
    })(),
    overworldGateDropsSeeded: Boolean(o.overworldGateDropsSeeded),
    modalMode: 'none',
    activeNpcId: null,
  };
}

// ============================================================
// OVERWORLD ANCIENT SPIRIT GATE (placed inside Ancient Forest)
// ============================================================

export function findSpiritGateTileInAncientForest(world: WorldData): { tx: number; ty: number } {
  // Search deterministically for a clear Ancient Forest tile reasonably accessible from spawn
  const w = world.width;
  const h = world.height;
  const spTx = Math.floor(world.spawnX / TILE_SIZE);
  const spTy = Math.floor(world.spawnY / TILE_SIZE);
  let best: { tx: number; ty: number; d: number } | null = null;
  for (let ty = 12; ty < h - 12; ty += 2) {
    for (let tx = 12; tx < w - 12; tx += 2) {
      const b = biomeAt(world, tx, ty);
      const t = world.tiles[ty * w + tx];
      if (b !== 'ancient_forest' && b !== 'dense_forest') continue;
      if (t === 0 || t === 1 || t === 9 || t === 21) continue;
      const d = Math.hypot(tx - spTx, ty - spTy);
      if (d < 14) continue;
      if (!best || d < best.d) {
        best = { tx, ty, d };
      }
    }
  }
  if (best) return { tx: best.tx, ty: best.ty };
  return {
    tx: Math.max(12, Math.min(w - 12, spTx + 18)),
    ty: Math.max(12, Math.min(h - 12, spTy - 14)),
  };
}

export interface SpiritGateColliderBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Solid AABB boxes for the two Candi Bentar stone pillars; center opening stays walkable/interactable. */
export function getSpiritGateColliders(tx: number, ty: number): SpiritGateColliderBox[] {
  const gx = Math.floor((tx + 0.5) * TILE_SIZE);
  const gy = Math.floor((ty + 0.8) * TILE_SIZE);
  return [
    { left: gx - 30, top: gy - 22, right: gx - 12, bottom: gy + 10 },
    { left: gx + 12, top: gy - 22, right: gx + 30, bottom: gy + 10 },
  ];
}

export function isSpiritGateBlocked(
  gatePos: { tx: number; ty: number } | null | undefined,
  left: number,
  top: number,
  right: number,
  bottom: number
): boolean {
  if (!gatePos) return false;
  const boxes = getSpiritGateColliders(gatePos.tx, gatePos.ty);
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (left < b.right && right > b.left && top < b.bottom && bottom > b.top) {
      return true;
    }
  }
  return false;
}

/** Tight interaction radius (~1.38 tiles = 44px), separated from visual render distance. */
export const SPIRIT_GATE_INTERACT_RADIUS = Math.floor(TILE_SIZE * 1.38);

/** Returns true only when player stands right at the Spirit Gate threshold (and facing it when not at core). */
export function isPlayerInSpiritGateInteractZone(
  gatePos: { tx: number; ty: number } | null | undefined,
  playerX: number,
  playerY: number,
  playerDir?: Direction
): boolean {
  if (!gatePos) return false;
  const gx = Math.floor((gatePos.tx + 0.5) * TILE_SIZE);
  const gy = Math.floor((gatePos.ty + 0.8) * TILE_SIZE);
  const dx = playerX - gx;
  const dy = playerY - gy;
  const dist = Math.hypot(dx, dy);
  if (dist > SPIRIT_GATE_INTERACT_RADIUS) return false;
  if (dist > Math.floor(TILE_SIZE * 0.65) && playerDir) {
    const facingGate =
      (playerDir === 'up' && dy > 2) ||
      (playerDir === 'down' && dy < -2) ||
      (playerDir === 'left' && dx > 2) ||
      (playerDir === 'right' && dx < -2);
    if (!facingGate) return false;
  }
  return true;
}

export function drawAncientSpiritGate(
  ctx: CanvasRenderingContext2D,
  worldX: number,
  worldY: number,
  unlocked: boolean,
  animTime: number,
  lowFx: boolean,
  ritualAnimTimer = 0
): void {
  // Brief integer-floored tremor ONLY while ritual activation animation plays
  const shakeAmp = ritualAnimTimer > 0 ? Math.min(2, ritualAnimTimer * 1.5) : 0;
  const ritualShakeX = shakeAmp > 0 ? Math.floor(Math.sin(animTime * 48) * shakeAmp) : 0;
  const ritualShakeY = shakeAmp > 0 ? Math.floor(Math.cos(animTime * 41) * shakeAmp * 0.5) : 0;
  const x = Math.floor(worldX) + ritualShakeX;
  const y = Math.floor(worldY) + ritualShakeY;

  ctx.save();
  // Lock opaque pixel-crisp state so prior alpha/composite leaks can never wash out the gate
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.imageSmoothingEnabled = false;

  // Ground shadow (soft shadow strictly under altar base)
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(x, y + 10, 42, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Re-lock solid alpha/composite before drawing altar base, pillars, and carvings
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  // Wide stepped Nusantara stone altar
  ctx.fillStyle = '#1f2926';
  ctx.fillRect(x - 38, y + 1, 76, 12);
  ctx.fillStyle = '#33403c';
  ctx.fillRect(x - 36, y + 2, 72, 10);
  ctx.fillStyle = '#4f635c';
  ctx.fillRect(x - 32, y - 3, 64, 7);
  ctx.fillStyle = '#62756e';
  ctx.fillRect(x - 28, y - 3, 56, 2);

  // Carved stone Candi Bentar split gate (solid, outlined, layered stepped reliefs)
  // Left pillar
  ctx.fillStyle = '#151c1a';
  ctx.fillRect(x - 30, y - 50, 18, 50);
  ctx.fillRect(x - 27, y - 57, 14, 9);
  ctx.fillRect(x - 24, y - 63, 8, 7);
  ctx.fillStyle = '#2d3735';
  ctx.fillRect(x - 28, y - 48, 15, 48);
  ctx.fillStyle = '#4b5a56';
  ctx.fillRect(x - 26, y - 46, 11, 44);
  ctx.fillStyle = '#62756e';
  ctx.fillRect(x - 25, y - 55, 10, 8);
  ctx.fillRect(x - 23, y - 61, 6, 6);
  // Right pillar
  ctx.fillStyle = '#151c1a';
  ctx.fillRect(x + 12, y - 50, 18, 50);
  ctx.fillRect(x + 13, y - 57, 14, 9);
  ctx.fillRect(x + 16, y - 63, 8, 7);
  ctx.fillStyle = '#2d3735';
  ctx.fillRect(x + 13, y - 48, 15, 48);
  ctx.fillStyle = '#4b5a56';
  ctx.fillRect(x + 15, y - 46, 11, 44);
  ctx.fillStyle = '#62756e';
  ctx.fillRect(x + 15, y - 55, 10, 8);
  ctx.fillRect(x + 17, y - 61, 6, 6);

  // Stepped relief carvings & weathered cracks
  ctx.fillStyle = '#273330';
  for (const ry of [14, 24, 34, 42]) {
    ctx.fillRect(x - 25, y - ry, 8, 2);
    ctx.fillRect(x + 17, y - ry, 8, 2);
  }
  ctx.fillStyle = '#1e2826';
  ctx.fillRect(x - 20, y - 30, 1, 7);
  ctx.fillRect(x + 21, y - 22, 1, 6);

  // Creeping moss clusters, hanging vines & twisted roots
  ctx.fillStyle = '#22472d';
  ctx.fillRect(x - 29, y - 12, 12, 7);
  ctx.fillRect(x + 16, y - 18, 12, 7);
  ctx.fillStyle = '#3a7a4f';
  ctx.fillRect(x - 27, y - 11, 9, 4);
  ctx.fillRect(x + 17, y - 17, 8, 4);
  ctx.fillRect(x - 25, y - 48, 6, 5);
  ctx.fillRect(x + 19, y - 45, 5, 4);
  ctx.fillRect(x - 16, y - 39, 2, 8); // hanging vine
  ctx.fillRect(x + 14, y - 35, 2, 7);
  // Gnarled roots wrapping steps
  ctx.fillStyle = '#3f2a18';
  ctx.fillRect(x - 36, y - 1, 13, 5);
  ctx.fillRect(x - 33, y + 3, 10, 3);
  ctx.fillRect(x + 22, y - 2, 13, 5);
  ctx.fillRect(x + 24, y + 2, 9, 3);
  ctx.fillStyle = '#634329';
  ctx.fillRect(x - 34, y, 8, 2);
  ctx.fillRect(x + 24, y - 1, 8, 2);

  // Portal energy core ONLY (teal-blue light pulsing inside the split gap, zero shadowBlur!)
  if (unlocked) {
    const pulse = 0.72 + Math.sin(animTime * 3.4) * 0.22;
    const ripple = (animTime * 10) % 10;
    ctx.strokeStyle = `rgba(94, 234, 212, ${Math.max(0.08, 0.45 - ripple * 0.04)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(x, y - 22, 8 + ripple * 0.7, 13 + ripple * 0.9, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `rgba(13, 148, 136, ${pulse * 0.52})`;
    ctx.beginPath();
    ctx.ellipse(x, y - 22, 13, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(45, 212, 191, ${pulse * 0.8})`;
    ctx.beginPath();
    ctx.ellipse(x, y - 22, 8 + Math.sin(animTime * 5) * 1.1, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(204, 251, 241, 0.88)';
    ctx.beginPath();
    ctx.ellipse(x, y - 22, 3.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Solid glowing runes etched on pillars
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#5eead4';
    ctx.fillRect(x - 22, y - 34, 2, 3);
    ctx.fillRect(x - 22, y - 20, 2, 3);
    ctx.fillRect(x + 20, y - 34, 2, 3);
    ctx.fillRect(x + 20, y - 20, 2, 3);
    if (!lowFx) {
      for (let i = 0; i < 6; i++) {
        const ang = animTime * 1.8 + (i * Math.PI * 2) / 6;
        const px = x + Math.cos(ang) * 12;
        const py = y - 22 + Math.sin(ang) * 18;
        ctx.fillStyle = i % 2 === 0 ? '#99f6e4' : '#38bdf8';
        ctx.fillRect(Math.floor(px), Math.floor(py), 2, 2);
      }
    }
  } else {
    ctx.fillStyle = 'rgba(10, 18, 28, 0.65)';
    ctx.beginPath();
    ctx.ellipse(x, y - 22, 11, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    const glow = 0.25 + Math.sin(animTime * 2.2) * 0.16;
    ctx.strokeStyle = `rgba(56, 189, 248, ${glow})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, y - 22, 9, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(94, 234, 212, ${glow + 0.12})`;
    ctx.fillRect(x - 22, y - 34, 2, 4);
    ctx.fillRect(x + 20, y - 34, 2, 4);
  }
  ctx.restore();
}

// ============================================================
// 120x120 SPIRIT REALM MAP GENERATOR & CHUNKED OFFSCREEN CACHE
// ============================================================

export function buildSpiritRealmMap(seed: number): SpiritMapData {
  const S = SPIRIT_MAP_SIZE;
  const tiles = new Uint8Array(S * S);
  const regions = new Uint8Array(S * S);
  const props: SpiritProp[] = [];
  const setT = (tx: number, ty: number, t: SpiritTile) => {
    if (tx < 0 || ty < 0 || tx >= S || ty >= S) return;
    tiles[ty * S + tx] = t;
  };
  const fillRect = (x0: number, y0: number, x1: number, y1: number, t: SpiritTile, reg?: SpiritRegionId) => {
    const ri = reg !== undefined ? REGION_INDEX[reg] : -1;
    for (let y = Math.max(0, y0); y <= Math.min(S - 1, y1); y++) {
      for (let x = Math.max(0, x0); x <= Math.min(S - 1, x1); x++) {
        tiles[y * S + x] = t;
        if (ri >= 0) regions[y * S + x] = ri;
      }
    }
  };
  const carvePath = (x0: number, y0: number, x1: number, y1: number, width = 2, tile: SpiritTile = 2) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const cx = Math.round(x0 + (x1 - x0) * f);
      const cy = Math.round(y0 + (y1 - y0) * f);
      for (let dy = -width + 1; dy <= width - 1; dy++) {
        for (let dx = -width + 1; dx <= width - 1; dx++) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 2 || ny < 2 || nx >= S - 2 || ny >= S - 2) continue;
          const cur = tiles[ny * S + nx];
          if (cur === 4 || cur === 5) tiles[ny * S + nx] = 6; // glowing bridge!
          else tiles[ny * S + nx] = tile;
        }
      }
    }
  };

  // Base terrain + regions
  fillRect(0, 0, S - 1, S - 1, 9, 'spirit_forest');
  // A. Spirit Forest (SW)
  fillRect(6, 54, 48, 108, 1, 'spirit_forest');
  // B. Forgotten Village (South-Center)
  fillRect(46, 76, 76, 108, 3, 'forgotten_village');
  fillRect(48, 78, 74, 106, 1, 'forgotten_village');
  fillRect(52, 82, 70, 96, 3, 'forgotten_village');
  // C. Mirror Lake (East)
  fillRect(74, 52, 112, 98, 1, 'mirror_lake');
  for (let y = 56; y <= 90; y++) {
    for (let x = 82; x <= 106; x++) {
      const d = Math.hypot((x - 94) / 13, (y - 72) / 16);
      if (d <= 0.96) setT(x, y, 4);
    }
  }
  // D. Regret Swamp (NW)
  fillRect(8, 18, 44, 56, 1, 'regret_swamp');
  for (let y = 24; y <= 48; y++) {
    for (let x = 14; x <= 38; x++) {
      const n = Math.sin(x * 0.45 + seed * 0.01) * Math.cos(y * 0.38);
      if (n > 0.22) setT(x, y, 5);
    }
  }
  // E. Bone Valley (North-Center)
  fillRect(44, 28, 84, 56, 7, 'bone_valley');
  // F. Silent Palace (Far North)
  fillRect(44, 6, 76, 28, 8, 'silent_palace');
  // Palace perimeter ancient walls with open gate at x in [59..62], y = 27
  for (let x = 44; x <= 76; x++) {
    setT(x, 6, 9);
    if (x < 59 || x > 62) setT(x, 27, 9);
  }
  for (let y = 6; y <= 27; y++) {
    setT(44, y, 9);
    setT(76, y, 9);
  }

  // Spirit Farming soil patch in Forgotten Village
  fillRect(58, 90, 62, 92, 11, 'forgotten_village');

  // Main roads, bridges, cave shortcut & secret swamp trail
  carvePath(28, 82, 54, 86, 2, 2); // Spirit Forest -> Forgotten Village
  carvePath(68, 86, 84, 72, 2, 2); // Forgotten Village -> Mirror Lake
  carvePath(28, 82, 26, 52, 2, 2); // Spirit Forest -> Regret Swamp
  carvePath(28, 40, 50, 44, 2, 2); // Regret Swamp -> Bone Valley
  carvePath(82, 60, 72, 44, 2, 2); // Mirror Lake -> Bone Valley
  carvePath(60, 78, 60, 22, 2, 2); // Village -> Bone Valley -> Silent Palace
  // Secret northern cave tunnel connecting Regret Swamp directly to Silent Palace flank!
  carvePath(24, 20, 46, 16, 2, 10);

  // Decorative & landmark props
  // Giant glowing trees in Spirit Forest
  const treeCoords: [number, number][] = [
    [12, 60], [16, 74], [14, 88], [20, 96], [26, 62], [36, 78], [40, 94], [18, 62], [42, 68], [22, 86],
    [76, 88], [78, 56], [108, 62], [106, 84],
  ];
  for (const [tx, ty] of treeCoords) props.push({ kind: 'giant_tree', tx, ty, solid: true });
  // Ancient houses in Forgotten Village
  props.push({ kind: 'ancient_house', tx: 54, ty: 80, solid: true });
  props.push({ kind: 'ancient_house', tx: 66, ty: 79, solid: true });
  props.push({ kind: 'ancient_house', tx: 68, ty: 92, solid: true });
  // Stone lanterns along key junctions
  const lanterns: [number, number][] = [
    [32, 82], [48, 85], [60, 82], [72, 84], [80, 72], [60, 54], [60, 32], [58, 22], [62, 22], [56, 14], [64, 14],
  ];
  for (const [tx, ty] of lanterns) props.push({ kind: 'stone_lantern', tx, ty, solid: false });
  // Mirror Lake pier & lore monolith
  props.push({ kind: 'fishing_pier', tx: 84, ty: 71, solid: false });
  props.push({ kind: 'lore_monolith', tx: 78, ty: 64, solid: true });
  // Bone Valley giant ribs
  props.push({ kind: 'bone_rib', tx: 50, ty: 38, solid: true });
  props.push({ kind: 'bone_rib', tx: 72, ty: 36, solid: true });
  props.push({ kind: 'bone_rib', tx: 58, ty: 48, solid: true });
  // Ancient Ruins chests
  props.push({ kind: 'ruin_chest', tx: 52, ty: 34, solid: true, id: 'ruin_bone_west' });
  props.push({ kind: 'ruin_chest', tx: 74, ty: 32, solid: true, id: 'ruin_bone_east' });
  props.push({ kind: 'ruin_chest', tx: 16, ty: 24, solid: true, id: 'ruin_swamp_secret' });
  // Secret Cave arch
  props.push({ kind: 'cave_arch', tx: 24, ty: 20, solid: false });
  // Silent Palace grand pillars & locked gate
  props.push({ kind: 'candi_pillar', tx: 52, ty: 16, solid: true });
  props.push({ kind: 'candi_pillar', tx: 68, ty: 16, solid: true });
  props.push({ kind: 'palace_gate', tx: 60, ty: 27, solid: false });

  return {
    size: S,
    tiles,
    regions,
    props,
    portalTx: 28,
    portalTy: 80,
    palaceGateTx: 60,
    palaceGateTy: 27,
    fishingSpotTx: 84,
    fishingSpotTy: 71,
    monolithTx: 78,
    monolithTy: 64,
  };
}

export function getSpiritRegionAt(map: SpiritMapData, wx: number, wy: number): SpiritRegionId {
  const tx = Math.max(0, Math.min(map.size - 1, Math.floor(wx / TILE_SIZE)));
  const ty = Math.max(0, Math.min(map.size - 1, Math.floor(wy / TILE_SIZE)));
  return INDEX_REGION[map.regions[ty * map.size + tx]] ?? 'spirit_forest';
}

export function isSpiritTileBlocked(map: SpiritMapData, state: SpiritRealmState, wx: number, wy: number): boolean {
  const tx = Math.floor(wx / TILE_SIZE);
  const ty = Math.floor(wy / TILE_SIZE);
  if (tx < 1 || ty < 1 || tx >= map.size - 1 || ty >= map.size - 1) return true;
  const t = map.tiles[ty * map.size + tx];
  if (t === 0 || t === 4 || t === 9) return true;
  // Silent Palace locked seal gate blocks entry until unlocked with Ancient Spirit Key or diplomacy
  if (!state.palaceUnlocked && ty === map.palaceGateTy && tx >= 58 && tx <= 63) return true;
  // Solid stone pillars of the Spirit Realm return Candi Bentar gate
  if (isSpiritGateBlocked({ tx: map.portalTx, ty: map.portalTy }, wx - 7, wy - 7, wx + 7, wy + 7)) return true;
  return false;
}

// ============================================================
// CHUNKED OFFSCREEN CANVAS CACHE (16x16 tiles per chunk)
// ============================================================

const SPIRIT_CHUNK_PAD = 2; // 2px cross-chunk overlap margin prevents sub-pixel seam bleeding

export class SpiritChunkCache {
  private chunks = new Map<string, HTMLCanvasElement>();
  private builtThisFrame = 0;

  public reset(): void {
    this.chunks.clear();
  }

  public invalidateChunk(cx: number, cy: number): void {
    this.chunks.delete(`${cx},${cy}`);
  }

  public markTileDirty(tx: number, ty: number): void {
    const cx = Math.floor(tx / SPIRIT_CHUNK_TILES);
    const cy = Math.floor(ty / SPIRIT_CHUNK_TILES);
    this.invalidateChunk(cx, cy);
    const lx = tx - cx * SPIRIT_CHUNK_TILES;
    const ly = ty - cy * SPIRIT_CHUNK_TILES;
    if (lx === 0) this.invalidateChunk(cx - 1, cy);
    if (lx === SPIRIT_CHUNK_TILES - 1) this.invalidateChunk(cx + 1, cy);
    if (ly === 0) this.invalidateChunk(cx, cy - 1);
    if (ly === SPIRIT_CHUNK_TILES - 1) this.invalidateChunk(cx, cy + 1);
    if (lx === 0 && ly === 0) this.invalidateChunk(cx - 1, cy - 1);
    if (lx === SPIRIT_CHUNK_TILES - 1 && ly === 0) this.invalidateChunk(cx + 1, cy - 1);
    if (lx === 0 && ly === SPIRIT_CHUNK_TILES - 1) this.invalidateChunk(cx - 1, cy + 1);
    if (lx === SPIRIT_CHUNK_TILES - 1 && ly === SPIRIT_CHUNK_TILES - 1) this.invalidateChunk(cx + 1, cy + 1);
  }

  public beginFrame(): void {
    this.builtThisFrame = 0;
  }

  public getChunk(map: SpiritMapData, cx: number, cy: number): HTMLCanvasElement | null {
    const key = `${cx},${cy}`;
    const cached = this.chunks.get(key);
    if (cached) return cached;
    if (this.builtThisFrame >= 2) return null; // budget cap prevents frame spikes!
    this.builtThisFrame++;

    const pxSize = SPIRIT_CHUNK_TILES * TILE_SIZE;
    const c = document.createElement('canvas');
    c.width = pxSize + SPIRIT_CHUNK_PAD * 2;
    c.height = pxSize + SPIRIT_CHUNK_PAD * 2;
    const g = c.getContext('2d');
    if (!g) return null;
    g.imageSmoothingEnabled = false;
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';

    const S = map.size;
    const startTx = cx * SPIRIT_CHUNK_TILES;
    const startTy = cy * SPIRIT_CHUNK_TILES;
    const tileAt = (x: number, y: number): SpiritTile => {
      if (x < 0 || y < 0 || x >= S || y >= S) return 9;
      return map.tiles[y * S + x] as SpiritTile;
    };
    const regionAt = (x: number, y: number): SpiritRegionId => {
      if (x < 0 || y < 0 || x >= S || y >= S) return 'spirit_forest';
      return INDEX_REGION[map.regions[y * S + x]] ?? 'spirit_forest';
    };

    g.save();
    g.translate(SPIRIT_CHUNK_PAD, SPIRIT_CHUNK_PAD);

    // Include 1-tile cross-chunk border ring (clipped into 2px pad for seamless blitting)
    for (let ly = -1; ly <= SPIRIT_CHUNK_TILES; ly++) {
      const ty = Math.max(0, Math.min(S - 1, startTy + ly));
      for (let lx = -1; lx <= SPIRIT_CHUNK_TILES; lx++) {
        const tx = Math.max(0, Math.min(S - 1, startTx + lx));
        const t = tileAt(tx, ty);
        const r = regionAt(tx, ty);
        const px = Math.floor(lx * TILE_SIZE);
        const py = Math.floor(ly * TILE_SIZE);
        const h1 = Math.abs(Math.imul(tx + 3, 374761393) ^ Math.imul(ty + 11, 668265263)) % 100;
        const h2 = Math.abs(Math.imul(tx * 7 + 19, 2246822519) ^ Math.imul(ty * 5 + 13, 3266489917)) % 100;
        const tn = tileAt(tx, ty - 1);
        const ts = tileAt(tx, ty + 1);
        const tw = tileAt(tx - 1, ty);
        const te = tileAt(tx + 1, ty);

        if (t === 1) {
          // Organic multi-layered moss/grass base per region
          const pal =
            r === 'regret_swamp'
              ? ['#1a2924', '#21332b', '#273c32', '#17231f']
              : r === 'mirror_lake'
                ? ['#173138', '#1d3b43', '#23464f', '#13282e']
                : r === 'forgotten_village'
                  ? ['#1b2f31', '#22383a', '#294245', '#172829']
                  : ['#172c2e', '#1d3638', '#234043', '#142426'];
          g.fillStyle = h1 < 35 ? pal[0] : h1 < 75 ? pal[1] : pal[2];
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          // Organic moss patches (rounded/soft sub-rects instead of flat squares)
          g.fillStyle = h2 < 50 ? pal[3] : pal[2];
          g.fillRect(px + (h1 % 14), py + (h2 % 14), 10 + (h1 % 8), 7 + (h2 % 6));
          g.fillRect(px + ((h2 * 3) % 16), py + ((h1 * 2) % 18), 8, 5);
          // Tiny grass tufts & roots
          g.fillStyle = r === 'regret_swamp' ? '#365543' : '#2e5d5b';
          g.fillRect(px + (h1 % 24) + 2, py + (h2 % 20) + 4, 2, 4);
          g.fillRect(px + (h1 % 24) + 5, py + (h2 % 20) + 5, 2, 3);
          if (h1 > 68) {
            // Twisted surface root / pebble
            g.fillStyle = '#332920';
            g.fillRect(px + (h2 % 18), py + (h1 % 22), 7, 2);
            g.fillRect(px + (h2 % 18) + 5, py + (h1 % 22) + 2, 4, 2);
          }
          if (h2 > 80) {
            // Soft bioluminescent spore speck
            g.fillStyle = r === 'regret_swamp' ? 'rgba(132, 204, 22, 0.22)' : 'rgba(94, 234, 212, 0.2)';
            g.fillRect(px + (h1 % 24) + 3, py + (h2 % 24) + 3, 2, 2);
          }
          // Soft 4-way cross-chunk region-transition tint where neighboring Bone Valley
          if (regionAt(tx, ty + 1) === 'bone_valley') {
            g.fillStyle = 'rgba(56, 53, 64, 0.45)';
            g.fillRect(px, py + TILE_SIZE - 8, TILE_SIZE, 8);
          }
          if (regionAt(tx, ty - 1) === 'bone_valley') {
            g.fillStyle = 'rgba(56, 53, 64, 0.45)';
            g.fillRect(px, py, TILE_SIZE, 8);
          }
          if (regionAt(tx + 1, ty) === 'bone_valley') {
            g.fillStyle = 'rgba(56, 53, 64, 0.45)';
            g.fillRect(px + TILE_SIZE - 8, py, 8, TILE_SIZE);
          }
          if (regionAt(tx - 1, ty) === 'bone_valley') {
            g.fillStyle = 'rgba(56, 53, 64, 0.45)';
            g.fillRect(px, py, 8, TILE_SIZE);
          }
        } else if (t === 2) {
          // Organic spirit dirt/stone trail with irregular edges & gravel (anti-box!)
          const earthBg =
            r === 'regret_swamp' ? '#21332b' : r === 'bone_valley' ? '#302e37' : '#1b3134';
          g.fillStyle = earthBg;
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          const padN = tn === 2 || tn === 6 || tn === 3 || tn === 8 ? 0 : 4;
          const padS = ts === 2 || ts === 6 || ts === 3 || ts === 8 ? 0 : 4;
          const padW = tw === 2 || tw === 6 || tw === 3 || tw === 8 ? 0 : 4;
          const padE = te === 2 || te === 6 || te === 3 || te === 8 ? 0 : 4;
          g.fillStyle = r === 'bone_valley' ? '#494552' : '#3a4b50';
          g.fillRect(px + padW, py + padN, TILE_SIZE - padW - padE, TILE_SIZE - padN - padS);
          // Organic inner curved patches
          g.fillStyle = r === 'bone_valley' ? '#575261' : '#465b61';
          g.fillRect(px + padW + 2, py + padN + 2, Math.max(4, TILE_SIZE - padW - padE - 4), Math.max(4, TILE_SIZE - padN - padS - 4));
          // Pebbles & faint spirit-moss rim
          g.fillStyle = '#6a8287';
          g.fillRect(px + (h1 % 20) + 4, py + (h2 % 20) + 4, 3, 2);
          g.fillRect(px + (h2 % 18) + 8, py + (h1 % 16) + 8, 2, 2);
          g.fillStyle = 'rgba(153, 246, 228, 0.14)';
          g.fillRect(px + 6 + (h1 % 12), py + 6 + (h2 % 12), 5, 3);
        } else if (t === 3) {
          // Weathered Forgotten Village flagstones with cracks & creeping moss
          g.fillStyle = '#252d36';
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          g.fillStyle = (tx + ty) % 2 === 0 ? '#37424e' : '#313b47';
          g.fillRect(px + 1, py + 1, 14, 14);
          g.fillRect(px + 17, py + 1, 14, 14);
          g.fillRect(px + 1, py + 17, 14, 14);
          g.fillRect(px + 17, py + 17, 14, 14);
          g.fillStyle = '#475569';
          g.fillRect(px + 2, py + 2, 12, 3);
          g.fillRect(px + 18, py + 18, 12, 3);
          if (h1 > 62) {
            g.fillStyle = '#2e5948';
            g.fillRect(px + (h2 % 20), py + 15, 6, 3);
          }
          if (h2 > 70) {
            g.fillStyle = '#1d242c';
            g.fillRect(px + 8 + (h1 % 12), py + 4, 1, 8);
          }
        } else if (t === 4) {
          // Mirror Lake layered water with shimmering depth & soft shoreline foam
          g.fillStyle = h1 < 45 ? '#0c5266' : h1 < 80 ? '#0f6278' : '#13738c';
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          g.fillStyle = 'rgba(165, 243, 252, 0.22)';
          g.fillRect(px + (h1 % 16) + 2, py + (h2 % 18) + 4, 10, 2);
          if (h2 > 72) {
            g.fillStyle = 'rgba(224, 242, 254, 0.28)';
            g.fillRect(px + (h2 % 20) + 4, py + (h1 % 18) + 6, 6, 1);
          }
          // Shoreline edge foam/sand where adjacent to land
          g.fillStyle = 'rgba(186, 230, 253, 0.42)';
          if (tn !== 4 && tn !== 6) g.fillRect(px, py, TILE_SIZE, 3);
          if (ts !== 4 && ts !== 6) g.fillRect(px, py + TILE_SIZE - 3, TILE_SIZE, 3);
          if (tw !== 4 && tw !== 6) g.fillRect(px, py, 3, TILE_SIZE);
          if (te !== 4 && te !== 6) g.fillRect(px + TILE_SIZE - 3, py, 3, TILE_SIZE);
        } else if (t === 5) {
          // Regret Swamp murky water with violet sludge & bubbles
          g.fillStyle = h1 < 45 ? '#263826' : h1 < 78 ? '#31293b' : '#2a3d33';
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          g.fillStyle = '#3b4e38';
          g.fillRect(px + (h1 % 12), py + (h2 % 14), 14, 8);
          if (h2 > 60) {
            g.fillStyle = 'rgba(163, 230, 53, 0.34)';
            g.fillRect(px + (h2 % 20) + 2, py + (h1 % 18) + 4, 4, 4);
            g.fillStyle = '#d9f99d';
            g.fillRect(px + (h2 % 20) + 3, py + (h1 % 18) + 5, 1, 1);
          }
        } else if (t === 6) {
          // Rustic mossy wooden bridge planks
          g.fillStyle = '#38291e';
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          for (let py2 = 2; py2 < TILE_SIZE; py2 += 8) {
            g.fillStyle = (py2 + tx) % 16 === 0 ? '#6e523a' : '#5e4531';
            g.fillRect(px + 1, py + py2, TILE_SIZE - 2, 6);
            g.fillStyle = '#826347';
            g.fillRect(px + 2, py + py2, TILE_SIZE - 4, 2);
          }
          g.fillStyle = '#2d5742';
          if (h1 > 65) g.fillRect(px, py + (h2 % 20), 4, 6);
        } else if (t === 7) {
          // Bone Valley ash with fissures & bleached bone fragments
          g.fillStyle = h1 < 45 ? '#2b2832' : h1 < 80 ? '#36323e' : '#403b4a';
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          g.fillStyle = '#221f27';
          if (h1 > 58) {
            g.fillRect(px + (h2 % 16), py + 6, 10, 2);
            g.fillRect(px + (h2 % 16) + 8, py + 8, 2, 7);
          }
          if (h2 > 76) {
            g.fillStyle = '#cbd5e1';
            g.fillRect(px + (h1 % 18) + 3, py + (h2 % 18) + 5, 6, 2);
            g.fillStyle = '#94a3b8';
            g.fillRect(px + (h1 % 18) + 4, py + (h2 % 18) + 7, 3, 1);
          }
        } else if (t === 8) {
          // Silent Palace carved marble with gilded inlay & soft age cracks
          g.fillStyle = (tx + ty) % 2 === 0 ? '#2b3246' : '#242a3b';
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          g.fillStyle = '#39425a';
          g.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          g.fillStyle = 'rgba(251, 191, 36, 0.2)';
          g.fillRect(px, py, TILE_SIZE, 1);
          g.fillRect(px, py, 1, TILE_SIZE);
          if (h1 > 80) {
            g.fillStyle = 'rgba(94, 234, 212, 0.16)';
            g.fillRect(px + 12, py + 12, 8, 8);
          }
        } else if (t === 10) {
          // Cave tunnel wet slate floor with pebbles
          g.fillStyle = '#181a22';
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          g.fillStyle = '#252936';
          g.fillRect(px + 3, py + 3, 26, 26);
          g.fillStyle = '#373e52';
          g.fillRect(px + (h1 % 18) + 4, py + (h2 % 18) + 4, 4, 3);
        } else if (t === 11) {
          // Spirit Farm rich tilled soul-soil
          g.fillStyle = '#221b26';
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          for (let ry = 4; ry <= 22; ry += 9) {
            g.fillStyle = '#3a2c40';
            g.fillRect(px + 2, py + ry, TILE_SIZE - 4, 5);
            g.fillStyle = '#52405a';
            g.fillRect(px + 3, py + ry, TILE_SIZE - 6, 2);
          }
        } else {
          // Ancient layered rock cliff / mist wall
          g.fillStyle = '#0f141a';
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          g.fillStyle = '#1d252e';
          g.fillRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 7);
          g.fillStyle = '#2c3745';
          g.fillRect(px + 2, py + 2, TILE_SIZE - 4, 10);
          if (h1 > 65) {
            g.fillStyle = '#28523d';
            g.fillRect(px + 2, py + 2, 10, 4);
          }
        }
      }
    }
    g.restore();
    this.chunks.set(key, c);
    return c;
  }
}

// ============================================================
// RENDERING (WORLD-SPACE, VIEWPORT-CULLED, ZERO SHADOWBLUR)
// ============================================================

// Fixed zero-allocation pool for twilight Sakura petals inside Alam Arwah
const SPIRIT_SAKURA_POOL: {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  tone: number;
  init: boolean;
}[] = Array.from({ length: 20 }, (_, i) => ({
  x: 0,
  y: 0,
  vx: -10 - (i % 4) * 3.2,
  vy: 15 + (i % 5) * 3.8,
  size: i % 3 === 0 ? 3 : 2,
  phase: i * 1.13,
  tone: i % 3,
  init: false,
}));
let lastSpiritSakuraTime = -1;

export function resetSpiritSakuraPool(): void {
  for (let i = 0; i < SPIRIT_SAKURA_POOL.length; i++) {
    SPIRIT_SAKURA_POOL[i].init = false;
  }
  lastSpiritSakuraTime = -1;
}

export function renderSpiritRealmWorld(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  pixelScale: number,
  map: SpiritMapData,
  state: SpiritRealmState,
  cache: SpiritChunkCache,
  projectiles: SpiritProjectile[],
  particles: SpiritParticle[],
  animTime: number,
  lowFx: boolean,
  drawPlayerFn: (px: number, py: number) => void,
  shakeX = 0,
  shakeY = 0,
  sakuraActive = false,
  perfFps = 60,
  dpr = 1,
  interpPlayerX?: number,
  interpPlayerY?: number
): void {
  cache.beginFrame();
  const totalScale = Math.max(0.5, pixelScale * dpr);
  const viewWWorld = viewW / pixelScale;
  const viewHWorld = viewH / pixelScale;
  const worldPx = map.size * TILE_SIZE;
  const safeShakeX = Number.isFinite(shakeX) && Math.abs(shakeX) >= 1 ? Math.floor(shakeX) : 0;
  const safeShakeY = Number.isFinite(shakeY) && Math.abs(shakeY) >= 1 ? Math.floor(shakeY) : 0;
  const pX = interpPlayerX ?? state.playerX;
  const pY = interpPlayerY ?? state.playerY;
  const rawCamX = Math.max(0, Math.min(Math.max(0, worldPx - viewWWorld), pX - viewWWorld * 0.5));
  const rawCamY = Math.max(0, Math.min(Math.max(0, worldPx - viewHWorld), pY - viewHWorld * 0.5));
  const camX = Math.round(rawCamX * totalScale) / totalScale;
  const camY = Math.round(rawCamY * totalScale) / totalScale;
  const drawCamX = camX + safeShakeX;
  const drawCamY = camY + safeShakeY;

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#090f14';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.scale(pixelScale, pixelScale);
  ctx.translate(-drawCamX, -drawCamY);

  // 1. Render visible cached 16x16 terrain chunks with integer coords & 1px cross-chunk overlap
  const chunkPx = SPIRIT_CHUNK_TILES * TILE_SIZE;
  const maxChunkIdx = Math.ceil(map.size / SPIRIT_CHUNK_TILES) - 1;
  const minCx = Math.max(0, Math.floor(drawCamX / chunkPx));
  const maxCx = Math.min(maxChunkIdx, Math.floor((drawCamX + viewWWorld) / chunkPx));
  const minCy = Math.max(0, Math.floor(drawCamY / chunkPx));
  const maxCy = Math.min(maxChunkIdx, Math.floor((drawCamY + viewHWorld) / chunkPx));
  for (let cy = minCy; cy <= maxCy; cy++) {
    for (let cx = minCx; cx <= maxCx; cx++) {
      const ch = cache.getChunk(map, cx, cy);
      if (ch) {
        const destX = Math.floor(cx * chunkPx);
        const destY = Math.floor(cy * chunkPx);
        const destW = Math.floor(cx < maxChunkIdx ? chunkPx + 1 : chunkPx);
        const destH = Math.floor(cy < maxChunkIdx ? chunkPx + 1 : chunkPx);
        ctx.drawImage(ch, SPIRIT_CHUNK_PAD, SPIRIT_CHUNK_PAD, destW, destH, destX, destY, destW, destH);
      }
    }
  }

  // 2. Farm plots
  for (let i = 0; i < state.farmPlots.length; i++) {
    const fp = state.farmPlots[i];
    const fx = Math.floor(fp.tx * TILE_SIZE);
    const fy = Math.floor(fp.ty * TILE_SIZE);
    if (fx < drawCamX - 40 || fx > drawCamX + viewWWorld + 40 || fy < drawCamY - 40 || fy > drawCamY + viewHWorld + 40) continue;
    ctx.fillStyle = fp.watered ? '#243c44' : '#352a38';
    ctx.fillRect(fx + 2, fy + 2, 28, 28);
    if (fp.cropItem) {
      const h = Math.floor(4 + fp.progress * 14);
      ctx.fillStyle = fp.progress >= 1 ? '#5eead4' : '#2dd4bf';
      ctx.fillRect(fx + 14, fy + 22 - h, 4, h);
      if (fp.progress >= 1) {
        ctx.fillStyle = fp.cropItem === 'blood_lotus' ? '#fb7185' : '#ccfbf1';
        ctx.fillRect(fx + 11, fy + 20 - h, 10, 6);
      }
    }
  }

  // 3. Return Spirit Gate portal in Spirit Forest (integer pixel-locked, opaque)
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.imageSmoothingEnabled = false;
  drawAncientSpiritGate(
    ctx,
    Math.floor((map.portalTx + 0.5) * TILE_SIZE),
    Math.floor((map.portalTy + 0.8) * TILE_SIZE),
    true,
    animTime,
    lowFx,
    0
  );
  ctx.restore();

  // 4. Viewport-culled static props
  for (let i = 0; i < map.props.length; i++) {
    const p = map.props[i];
    const px = Math.floor((p.tx + 0.5) * TILE_SIZE);
    const py = Math.floor((p.ty + 0.5) * TILE_SIZE);
    if (px < drawCamX - 80 || px > drawCamX + viewWWorld + 80 || py < drawCamY - 90 || py > drawCamY + viewHWorld + 80) continue;
    drawSpiritProp(ctx, p, px, py, state, animTime);
  }

  // 5. Gatherable flora & relic nodes
  for (let i = 0; i < state.gatherNodes.length; i++) {
    const n = state.gatherNodes[i];
    if (!n.ready) continue;
    const nx = Math.floor((n.tx + 0.5) * TILE_SIZE);
    const ny = Math.floor((n.ty + 0.5) * TILE_SIZE);
    if (nx < drawCamX - 30 || nx > drawCamX + viewWWorld + 30 || ny < drawCamY - 30 || ny > drawCamY + viewHWorld + 30) continue;
    const bob = Math.floor(Math.sin(animTime * 2.5 + i) * 1.5);
    if (n.kind === 'blood_lotus') {
      ctx.fillStyle = '#be123c';
      ctx.fillRect(nx - 6, ny - 4 + bob, 12, 7);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(nx - 4, ny - 6 + bob, 8, 5);
    } else if (n.kind === 'spirit_crystal') {
      ctx.fillStyle = '#0891b2';
      ctx.fillRect(nx - 4, ny - 10, 8, 12);
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(nx - 2, ny - 12, 4, 8);
    } else if (n.kind === 'moonflower') {
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(nx - 5, ny - 6 + bob, 10, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(nx - 2, ny - 5 + bob, 4, 4);
    } else if (n.kind === 'ghost_mushroom') {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(nx - 2, ny - 2, 4, 6);
      ctx.fillStyle = '#5eead4';
      ctx.fillRect(nx - 6, ny - 7, 12, 5);
    } else if (n.kind === 'ruin_relic') {
      ctx.fillStyle = '#d97706';
      ctx.fillRect(nx - 6, ny - 6, 12, 10);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(nx - 2, ny - 2, 4, 4);
    } else {
      ctx.fillStyle = '#34d399';
      ctx.fillRect(nx - 4, ny - 8, 3, 10);
      ctx.fillRect(nx + 1, ny - 6, 3, 8);
    }
  }

  // 6. Spirit Fauna (outlined & shaded pixel art, solid layer lock)
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < state.fauna.length; i++) {
    const f = state.fauna[i];
    const fx = Math.floor(f.x);
    const fy = Math.floor(f.y);
    if (fx < drawCamX - 30 || fx > drawCamX + viewWWorld + 30 || fy < drawCamY - 30 || fy > drawCamY + viewHWorld + 30) continue;
    const bob = Math.floor(Math.sin(animTime * 3.1 + i * 1.3) * 1.1);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(fx - 7, fy + 3, 14, 4);
    if (f.kind === 'spirit_deer') {
      // Outline
      ctx.fillStyle = '#042f2e';
      ctx.fillRect(fx - 8, fy - 11 + bob, 16, 12);
      ctx.fillRect(fx - 7, fy, 4, 6);
      ctx.fillRect(fx + 2, fy, 4, 6);
      ctx.fillRect(fx + 1, fy - 20 + bob, 9, 10);
      // Shaded teal body & neck
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(fx - 7, fy - 10 + bob, 14, 10);
      ctx.fillRect(fx - 6, fy, 2, 5);
      ctx.fillRect(fx + 3, fy, 2, 5);
      ctx.fillRect(fx + 2, fy - 19 + bob, 7, 9);
      ctx.fillStyle = '#99f6e4';
      ctx.fillRect(fx - 6, fy - 9 + bob, 11, 5);
      ctx.fillRect(fx + 3, fy - 18 + bob, 5, 5);
      // Luminous antlers & eye
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(fx + 4, fy - 24 + bob, 2, 5);
      ctx.fillRect(fx + 2, fy - 23 + bob, 2, 2);
      ctx.fillRect(fx + 6, fy - 25 + bob, 2, 2);
      ctx.fillStyle = '#042f2e';
      ctx.fillRect(fx + 6, fy - 16 + bob, 2, 2);
    } else if (f.kind === 'moon_rabbit') {
      // Outline
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(fx - 5, fy - 7 + bob, 10, 9);
      ctx.fillRect(fx - 4, fy - 13 + bob, 4, 7);
      ctx.fillRect(fx + 1, fy - 13 + bob, 4, 7);
      // Shaded pearl fur
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(fx - 4, fy - 6 + bob, 8, 7);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(fx - 3, fy - 5 + bob, 6, 4);
      ctx.fillRect(fx - 3, fy - 12 + bob, 2, 6);
      ctx.fillRect(fx + 2, fy - 12 + bob, 2, 6);
      // Inner ears & pink/teal eye
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(fx - 2, fy - 11 + bob, 1, 4);
      ctx.fillRect(fx + 2, fy - 11 + bob, 1, 4);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(fx + 1, fy - 4 + bob, 2, 2);
    } else {
      // Shadow fox (outlined indigo with glowing tail tip)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(fx - 8, fy - 8 + bob, 16, 10);
      ctx.fillRect(fx + 3, fy - 13 + bob, 8, 7);
      ctx.fillRect(fx - 13, fy - 10 + bob, 7, 6);
      ctx.fillStyle = '#4338ca';
      ctx.fillRect(fx - 7, fy - 7 + bob, 14, 8);
      ctx.fillRect(fx + 4, fy - 12 + bob, 6, 6);
      ctx.fillStyle = '#818cf8';
      ctx.fillRect(fx - 6, fy - 6 + bob, 10, 4);
      ctx.fillRect(fx - 12, fy - 9 + bob, 5, 4);
      ctx.fillStyle = '#e0e7ff';
      ctx.fillRect(fx - 12, fy - 8 + bob, 2, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(fx + 7, fy - 10 + bob, 2, 2);
    }
  }

  // 7. Spirit NPCs (crisp outlined & shaded pixel art, unique silhouettes per NPC)
  for (let i = 0; i < state.npcs.length; i++) {
    const n = state.npcs[i];
    const nx = Math.floor(n.x);
    const ny = Math.floor(n.y);
    if (nx < drawCamX - 40 || nx > drawCamX + viewWWorld + 40 || ny < drawCamY - 40 || ny > drawCamY + viewHWorld + 40) continue;
    const bob = Math.floor(Math.sin(animTime * 2 + i) * 1.2);
    const by = ny + bob;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(nx - 8, ny + 3, 16, 5);

    // Outer pixel silhouette outline
    ctx.fillStyle = '#090d16';
    ctx.fillRect(nx - 7, by - 15, 14, 20); // robe body outline
    ctx.fillRect(nx - 5, by - 24, 10, 10); // head outline

    // Shaded robe body
    ctx.fillStyle = n.robeColor;
    ctx.fillRect(nx - 6, by - 14, 12, 18);
    // Subtle left highlight / right shadow on robe
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(nx - 5, by - 13, 4, 15);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(nx + 2, by - 13, 4, 15);
    // Sash / accent trim
    ctx.fillStyle = n.accentColor;
    ctx.fillRect(nx - 6, by - 6, 12, 3);
    ctx.fillRect(nx - 1, by - 13, 2, 16);

    // Face
    ctx.fillStyle = '#dbeafe';
    ctx.fillRect(nx - 4, by - 23, 8, 8);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(nx - 4, by - 16, 8, 1);

    // Distinct silhouette details per Spirit NPC
    if (n.id === 'forgotten_elder') {
      // Hood, long beard & wooden spirit staff
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(nx - 6, by - 26, 12, 5);
      ctx.fillStyle = '#334155';
      ctx.fillRect(nx - 5, by - 25, 10, 4);
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(nx - 3, by - 16, 6, 6);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(nx + 7, by - 23, 2, 26);
      ctx.fillStyle = '#5eead4';
      ctx.fillRect(nx + 6, by - 26, 4, 4);
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(nx - 3, by - 20, 2, 2);
      ctx.fillRect(nx + 1, by - 20, 2, 2);
    } else if (n.id === 'spirit_merchant') {
      // Wide woven trader hat, glowing pack & amber eyes
      ctx.fillStyle = '#090d16';
      ctx.fillRect(nx - 10, by - 26, 20, 5);
      ctx.fillRect(nx - 6, by - 30, 12, 5);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(nx - 9, by - 25, 18, 3);
      ctx.fillRect(nx - 5, by - 29, 10, 4);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(nx - 5, by - 26, 10, 1);
      // Merchant satchel
      ctx.fillStyle = '#090d16';
      ctx.fillRect(nx - 10, by - 13, 4, 9);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(nx - 9, by - 12, 3, 7);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(nx - 9, by - 9, 2, 2);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(nx - 3, by - 20, 2, 2);
      ctx.fillRect(nx + 1, by - 20, 2, 2);
    } else if (n.id === 'spirit_child') {
      // Smaller cheerful hair tuft & soft cyan ribbon
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(nx - 5, by - 25, 10, 4);
      ctx.fillRect(nx - 2, by - 27, 4, 2);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(nx + 3, by - 24, 3, 3);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(nx - 3, by - 20, 2, 2);
      ctx.fillRect(nx + 1, by - 20, 2, 2);
      ctx.fillStyle = '#fbcfe8';
      ctx.fillRect(nx - 4, by - 18, 1, 1);
      ctx.fillRect(nx + 3, by - 18, 1, 1);
    } else {
      // Forest Guardian: antlered mask & emerald mantle
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(nx - 7, by - 16, 14, 5);
      ctx.fillStyle = '#a7f3d0';
      ctx.fillRect(nx - 7, by - 31, 3, 7);
      ctx.fillRect(nx + 4, by - 31, 3, 7);
      ctx.fillRect(nx - 5, by - 29, 2, 2);
      ctx.fillRect(nx + 3, by - 29, 2, 2);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(nx - 3, by - 20, 2, 2);
      ctx.fillRect(nx + 1, by - 20, 2, 2);
    }

    // Crisp dark-outlined nameplate for readability on any terrain
    const nameY = n.id === 'spirit_merchant' || n.id === 'forest_guardian' ? by - 34 : by - 29;
    ctx.font = 'bold 6px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#020617';
    ctx.fillText(n.name, nx + 1, nameY + 1);
    ctx.fillStyle = '#ccfbf1';
    ctx.fillText(n.name, nx, nameY);
  }

  // 8. Monsters
  for (let i = 0; i < state.monsters.length; i++) {
    const m = state.monsters[i];
    if (!m.alive || m.vanishTimer > 0) continue;
    const mx = Math.floor(m.x);
    const my = Math.floor(m.y);
    if (mx < drawCamX - 52 || mx > drawCamX + viewWWorld + 52 || my < drawCamY - 52 || my > drawCamY + viewHWorld + 52) continue;
    drawSpiritMonster(ctx, m, animTime);
  }

  // 9. Boss: Sang Prabu Tanpa Nama
  if (!state.boss.defeated && state.boss.x >= drawCamX - 80 && state.boss.x <= drawCamX + viewWWorld + 80 && state.boss.y >= drawCamY - 80 && state.boss.y <= drawCamY + viewHWorld + 80) {
    drawPrabuBoss(ctx, state.boss, animTime);
  }

  // 10. Player sprite (device-pixel aligned to the exact same smooth camera phase — zero jitter!)
  const playerDrawX = drawCamX + Math.round((pX - rawCamX) * totalScale) / totalScale;
  const playerDrawY = drawCamY + Math.round((pY - rawCamY) * totalScale) / totalScale;
  drawPlayerFn(playerDrawX, playerDrawY);
  ctx.restore();

  // 11. Projectiles
  for (let i = 0; i < projectiles.length; i++) {
    const pr = projectiles[i];
    if (!pr.active) continue;
    const prx = Math.floor(pr.x);
    const pry = Math.floor(pr.y);
    if (prx < drawCamX - 16 || prx > drawCamX + viewWWorld + 16 || pry < drawCamY - 16 || pry > drawCamY + viewHWorld + 16) continue;
    const r = pr.kind === 'boulder' ? 5 : 4;
    ctx.fillStyle = pr.kind === 'fireball' ? '#7c2d12' : pr.kind === 'boulder' ? '#292524' : '#0f766e';
    ctx.fillRect(prx - r - 1, pry - r, (r + 1) * 2, r * 2);
    ctx.fillRect(prx - r, pry - r - 1, r * 2, (r + 1) * 2);
    ctx.fillStyle = pr.kind === 'fireball' ? '#fb923c' : pr.kind === 'boulder' ? '#78716c' : '#5eead4';
    ctx.fillRect(prx - r + 1, pry - r + 1, (r - 1) * 2, (r - 1) * 2);
    if (pr.kind !== 'boulder') {
      ctx.fillStyle = pr.kind === 'fireball' ? '#fef08a' : '#ecfeff';
      ctx.fillRect(prx - 1, pry - 1, 2, 2);
    }
  }

  // 12. Floating Spirit Realm particles (fixed pool, zero allocations)
  if (!lowFx) {
    const pLimit = perfFps < 38 ? Math.min(particles.length, 14) : particles.length;
    for (let i = 0; i < pLimit; i++) {
      const pt = particles[i];
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.floor(pt.x), Math.floor(pt.y), pt.size, pt.size);
    }
  }

  // 13. Twilight Sakura petal rain inside Alam Arwah (pooled, zero allocations, auto-scales with FPS)
  if (sakuraActive) {
    const sDt =
      lastSpiritSakuraTime < 0
        ? 0.016
        : Math.max(0, Math.min(0.05, animTime - lastSpiritSakuraTime));
    lastSpiritSakuraTime = animTime;
    const count = lowFx || perfFps < 38 ? 10 : SPIRIT_SAKURA_POOL.length;
    const minWX = drawCamX - 24;
    const maxWX = drawCamX + viewWWorld + 24;
    const minWY = drawCamY - 24;
    const maxWY = drawCamY + viewHWorld + 24;
    const spanWX = Math.max(1, maxWX - minWX);
    const spanWY = Math.max(1, maxWY - minWY);
    for (let i = 0; i < count; i++) {
      const pt = SPIRIT_SAKURA_POOL[i];
      if (!pt.init || pt.x < minWX - spanWX * 0.5 || pt.x > maxWX + spanWX * 0.5 || pt.y < minWY - spanWY * 0.5 || pt.y > maxWY + spanWY * 0.5) {
        pt.x = minWX + (((i * 197 + 41) % 1000) / 1000) * spanWX;
        pt.y = minWY + (((i * 139 + 67) % 1000) / 1000) * spanWY;
        pt.init = true;
      }
      pt.x += (pt.vx + Math.sin(animTime * 1.6 + pt.phase) * 14) * sDt;
      pt.y += pt.vy * sDt;
      if (pt.x < minWX) pt.x += spanWX;
      else if (pt.x > maxWX) pt.x -= spanWX;
      if (pt.y > maxWY) {
        pt.y -= spanWY;
        pt.x = minWX + ((pt.x - minWX + spanWX * 0.31) % spanWX);
      } else if (pt.y < minWY) pt.y += spanWY;
      ctx.fillStyle = pt.tone === 0 ? '#f9a8d4' : pt.tone === 1 ? '#fbcfe8' : '#c084fc';
      ctx.fillRect(Math.floor(pt.x), Math.floor(pt.y), pt.size, pt.size === 3 ? 2 : 1);
    }
  } else {
    resetSpiritSakuraPool();
  }

  ctx.restore();

  // Subtle spirit realm mist tint (gentle enough so sprites & Spirit Gate stay crisp)
  const region = getSpiritRegionAt(map, state.playerX, state.playerY);
  const tint =
    region === 'regret_swamp'
      ? 'rgba(46, 26, 54, 0.12)'
      : region === 'silent_palace'
        ? 'rgba(20, 24, 48, 0.14)'
        : region === 'bone_valley'
          ? 'rgba(30, 28, 38, 0.11)'
          : 'rgba(13, 52, 62, 0.08)';
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, viewW, viewH);
  if (sakuraActive) {
    ctx.fillStyle = 'rgba(244, 144, 186, 0.045)';
    ctx.fillRect(0, 0, viewW, viewH);
  }
}

function drawSpiritProp(
  ctx: CanvasRenderingContext2D,
  p: SpiritProp,
  px: number,
  py: number,
  state: SpiritRealmState,
  animTime: number
): void {
  switch (p.kind) {
    case 'giant_tree':
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(px - 18, py + 4, 36, 10);
      ctx.fillStyle = '#332930';
      ctx.fillRect(px - 8, py - 24, 16, 30);
      ctx.fillStyle = '#134e4a';
      ctx.beginPath();
      ctx.arc(px, py - 34, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f766e';
      ctx.beginPath();
      ctx.arc(px - 6, py - 40, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5eead4';
      ctx.fillRect(px - 10, py - 30, 2, 2);
      ctx.fillRect(px + 8, py - 38, 2, 2);
      break;
    case 'ancient_house':
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(px - 26, py + 6, 52, 10);
      ctx.fillStyle = '#374151';
      ctx.fillRect(px - 24, py - 18, 48, 26);
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(px - 28, py - 28, 56, 12);
      ctx.fillStyle = '#115e59';
      ctx.fillRect(px - 6, py - 6, 12, 14);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(px - 18, py - 12, 6, 6);
      ctx.fillRect(px + 12, py - 12, 6, 6);
      break;
    case 'stone_lantern':
      ctx.fillStyle = '#475569';
      ctx.fillRect(px - 4, py - 14, 8, 16);
      ctx.fillStyle = 0.6 + Math.sin(animTime * 4 + p.tx) * 0.25 > 0.7 ? '#99f6e4' : '#2dd4bf';
      ctx.fillRect(px - 3, py - 12, 6, 6);
      break;
    case 'bone_rib':
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(px - 10, py - 34, 6, 36);
      ctx.fillRect(px - 6, py - 38, 16, 6);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(px + 6, py - 32, 4, 24);
      break;
    case 'candi_pillar':
      ctx.fillStyle = '#334155';
      ctx.fillRect(px - 10, py - 42, 20, 44);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(px - 8, py - 38, 16, 38);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(px - 10, py - 44, 20, 4);
      break;
    case 'lore_monolith':
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(px - 10, py - 28, 20, 32);
      ctx.fillStyle = '#5eead4';
      ctx.fillRect(px - 3, py - 20, 6, 12);
      break;
    case 'ruin_chest': {
      const opened = Boolean(p.id && state.lootedRuins.includes(p.id));
      ctx.fillStyle = '#451a03';
      ctx.fillRect(px - 10, py - 8, 20, 14);
      ctx.fillStyle = opened ? '#1e293b' : '#f59e0b';
      ctx.fillRect(px - 8, py - 5, 16, 8);
      break;
    }
    case 'palace_gate':
      if (!state.palaceUnlocked) {
        ctx.fillStyle = 'rgba(20, 184, 166, 0.55)';
        ctx.fillRect(px - 42, py - 12, 84, 16);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 6px "Silkscreen", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SEGEL ISTANA', Math.floor(px), Math.floor(py - 16));
      }
      break;
    case 'fishing_pier':
      ctx.fillStyle = '#6b4c32';
      ctx.fillRect(px - 16, py - 8, 48, 16);
      ctx.fillStyle = '#67e8f9';
      ctx.font = 'bold 6px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('MANCING', Math.floor(px + 8), Math.floor(py - 12));
      break;
    case 'cave_arch':
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(px - 16, py - 24, 32, 26);
      ctx.fillStyle = '#020617';
      ctx.fillRect(px - 10, py - 16, 20, 18);
      break;
  }
}

function drawSpiritMonster(ctx: CanvasRenderingContext2D, m: SpiritMonsterEntity, animTime: number): void {
  const x = Math.floor(m.x);
  const y = Math.floor(m.y);
  const breath = Math.floor(Math.sin(animTime * 4.2 + m.id * 1.1) * 1.5);
  const stride = Math.floor(Math.sin(animTime * 7.5 + m.id) * 2);
  const flash = m.hurtTimer > 0;
  const atkPose = m.attackCooldown > 1.25 ? 1 : 0;

  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (m.kind === 'wandering_spirit') {
    const fy = y - 10 + breath * 1.4;
    // Ethereal translucent flowing tail + outlined spirit head
    ctx.fillStyle = flash ? '#ffffff' : 'rgba(20, 184, 166, 0.35)';
    ctx.beginPath();
    ctx.arc(x, fy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : '#0f766e';
    ctx.fillRect(x - 7, fy - 7, 14, 14);
    ctx.fillRect(x - 6, fy + 6, 4, 5 + Math.floor(stride * 0.5));
    ctx.fillRect(x + 2, fy + 6, 4, 4 - Math.floor(stride * 0.5));
    ctx.fillStyle = flash ? '#ffffff' : '#5eead4';
    ctx.fillRect(x - 6, fy - 6, 12, 12);
    ctx.fillRect(x - 5, fy + 5, 3, 4);
    ctx.fillRect(x + 2, fy + 5, 3, 3);
    ctx.fillStyle = '#ccfbf1';
    ctx.fillRect(x - 4, fy - 5, 8, 4);
    // Cute sorrowful eyes
    ctx.fillStyle = '#042f2e';
    ctx.fillRect(x - 4, fy - 2, 2, 3);
    ctx.fillRect(x + 2, fy - 2, 2, 3);
    ctx.fillStyle = '#ecfeff';
    ctx.fillRect(x - 4, fy - 2, 1, 1);
    ctx.fillRect(x + 2, fy - 2, 1, 1);
  } else if (m.kind === 'genderuwo') {
    // Bulky hairy forest giant (outlined, curved horns, swinging arms, fierce fangs)
    const gy = y + Math.floor(breath * 0.6);
    ctx.fillStyle = '#120d17';
    // Legs
    ctx.fillRect(x - 9, gy - 2 + stride, 7, 10);
    ctx.fillRect(x + 2, gy - 2 - stride, 7, 10);
    // Torso
    ctx.fillRect(x - 12, gy - 24, 24, 24);
    // Swinging muscular arms
    ctx.fillRect(x - 17, gy - 21 - atkPose * 4, 6, 17);
    ctx.fillRect(x + 11, gy - 21 - atkPose * 4, 6, 17);
    // Head + horns
    ctx.fillRect(x - 9, gy - 33, 18, 12);
    ctx.fillRect(x - 12, gy - 37, 4, 5);
    ctx.fillRect(x + 8, gy - 37, 4, 5);
    // Fur fills & shading
    ctx.fillStyle = flash ? '#fca5a5' : '#2e2236';
    ctx.fillRect(x - 11, gy - 23, 22, 22);
    ctx.fillRect(x - 16, gy - 20 - atkPose * 4, 4, 15);
    ctx.fillRect(x + 12, gy - 20 - atkPose * 4, 4, 15);
    ctx.fillRect(x - 8, gy - 32, 16, 10);
    ctx.fillStyle = flash ? '#fecaca' : '#4a3756';
    ctx.fillRect(x - 9, gy - 21, 18, 9);
    ctx.fillRect(x - 6, gy - 30, 12, 5);
    // Glowing red eyes & ivory tusks
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x - 5, gy - 28, 3, 2);
    ctx.fillRect(x + 2, gy - 28, 3, 2);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(x - 5, gy - 24, 2, 3);
    ctx.fillRect(x + 3, gy - 24, 2, 3);
    ctx.fillRect(x - 11, gy - 36, 2, 4);
    ctx.fillRect(x + 9, gy - 36, 2, 4);
  } else if (m.kind === 'banaspati') {
    // Floating blue-orange blazing spirit skull-orb
    const by = y - 14 + breath * 1.6;
    const flick = Math.sin(animTime * 14 + m.id) * 2;
    ctx.fillStyle = flash ? '#ffffff' : '#9a3412';
    ctx.fillRect(x - 11, by - 9, 22, 19);
    ctx.fillRect(x - 7, by - 14 + flick * 0.5, 14, 7);
    ctx.fillStyle = flash ? '#ffffff' : '#ea580c';
    ctx.fillRect(x - 9, by - 8, 18, 16);
    ctx.fillRect(x - 5, by - 16 - flick * 0.5, 4, 9);
    ctx.fillRect(x + 1, by - 18 + flick * 0.5, 4, 11);
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(x - 7, by - 6, 14, 11);
    // Spectral blue inner fire core & glaring eyes
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(x - 6, by - 5, 12, 10);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(x - 4, by - 4, 8, 7);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(x - 4, by - 2, 2, 3);
    ctx.fillRect(x + 2, by - 2, 2, 3);
  } else if (m.kind === 'kuntilanak') {
    // Pale flowing white-gown ghost with long raven hair
    const ky = y - 2 + breath * 1.3;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x - 8, ky - 29, 16, 18); // long hair outline
    ctx.fillRect(x - 9, ky - 14, 18, 18); // gown outline
    // Flowing white dress
    ctx.fillStyle = flash ? '#ffffff' : '#cbd5e1';
    ctx.fillRect(x - 7, ky - 14, 14, 16);
    ctx.fillStyle = flash ? '#ffffff' : '#f8fafc';
    ctx.fillRect(x - 5, ky - 13, 10, 13);
    // Tattered floating hem
    ctx.fillRect(x - 6, ky + 1, 3, 4);
    ctx.fillRect(x - 1, ky + 2, 3, 5);
    ctx.fillRect(x + 3, ky + 1, 3, 4);
    // Pale face framed by long dark hair
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(x - 4, ky - 24, 8, 9);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x - 7, ky - 28, 14, 5);
    ctx.fillRect(x - 7, ky - 23, 3, 14);
    ctx.fillRect(x + 4, ky - 23, 3, 14);
    // Haunting crimson eyes
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x - 3, ky - 20, 2, 2);
    ctx.fillRect(x + 1, ky - 20, 2, 2);
  } else if (m.kind === 'siluman_harimau') {
    // Sleek striped quadruped spirit tiger (glowing teal aura when allied!)
    const ty = y - 2 + Math.floor(breath * 0.5);
    const bodyBase = m.isAlly ? '#0d9488' : flash ? '#ffffff' : '#b45309';
    const bodyHi = m.isAlly ? '#2dd4bf' : flash ? '#ffffff' : '#f59e0b';
    const stripe = m.isAlly ? '#042f2e' : '#1c1917';
    // Outline
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x - 13, ty - 13, 25, 13); // torso
    ctx.fillRect(x + 8, ty - 18, 10, 10);  // head
    ctx.fillRect(x - 11, ty - 1 + stride, 5, 7);
    ctx.fillRect(x - 4, ty - 1 - stride, 5, 7);
    ctx.fillRect(x + 4, ty - 1 + stride, 5, 7);
    ctx.fillRect(x + 10, ty - 1 - stride, 5, 7);
    // Tail
    ctx.fillRect(x - 18, ty - 15 + breath, 6, 3);
    // Shaded fur fills
    ctx.fillStyle = bodyBase;
    ctx.fillRect(x - 12, ty - 12, 23, 11);
    ctx.fillRect(x + 9, ty - 17, 8, 8);
    ctx.fillRect(x - 10, ty - 1 + stride, 3, 6);
    ctx.fillRect(x + 5, ty - 1 + stride, 3, 6);
    ctx.fillStyle = bodyHi;
    ctx.fillRect(x - 11, ty - 11, 20, 6);
    ctx.fillRect(x + 10, ty - 16, 6, 5);
    ctx.fillRect(x - 17, ty - 14 + breath, 4, 2);
    // Tiger stripes
    ctx.fillStyle = stripe;
    ctx.fillRect(x - 8, ty - 11, 2, 7);
    ctx.fillRect(x - 2, ty - 11, 2, 8);
    ctx.fillRect(x + 4, ty - 11, 2, 7);
    // Ears & glowing eyes
    ctx.fillStyle = bodyHi;
    ctx.fillRect(x + 9, ty - 20, 3, 3);
    ctx.fillRect(x + 14, ty - 20, 3, 3);
    ctx.fillStyle = m.isAlly ? '#ccfbf1' : '#fef08a';
    ctx.fillRect(x + 13, ty - 14, 2, 2);
  } else if (m.kind === 'bayangan_rawa') {
    // Hooded misty swamp wraith with melee attack telegraph ring
    const wy = y - 6 + breath;
    const windingUp = m.phase === 2;
    if (windingUp) {
      const pulse = Math.floor(Math.sin(animTime * 22) * 2);
      const r = 18 + pulse;
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y + 3, r + 8, Math.floor((r + 8) * 0.45), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(163, 230, 53, 0.16)';
      ctx.fillRect(x - 14, wy - 28, 28, 30);
    }
    // Outer dark outline
    ctx.fillStyle = '#071314';
    ctx.fillRect(x - 11, wy - 21, 22, 23);
    ctx.fillRect(x - 8, wy - 28, 16, 8);
    ctx.fillRect(x - 4, wy - 31, 8, 4); // pointed hood peak
    // Tattered lower mist wisps (outline)
    ctx.fillRect(x - 10, wy + 1, 5, 5 + Math.max(0, stride));
    ctx.fillRect(x - 3, wy + 1, 6, 7 - Math.max(0, stride));
    ctx.fillRect(x + 5, wy + 1, 5, 5 + Math.max(0, -stride));
    // Cloak shading layers
    ctx.fillStyle = flash ? '#ffffff' : '#133133';
    ctx.fillRect(x - 10, wy - 20, 20, 21);
    ctx.fillRect(x - 7, wy - 27, 14, 8);
    ctx.fillStyle = flash ? '#ffffff' : '#1b4f4a';
    ctx.fillRect(x - 8, wy - 19, 16, 12);
    ctx.fillRect(x - 5, wy - 26, 10, 5);
    ctx.fillStyle = flash ? '#ffffff' : '#2b6e63';
    ctx.fillRect(x - 6, wy - 18, 5, 11);
    // Wispy cloak hem highlights
    ctx.fillStyle = '#3f6212';
    ctx.fillRect(x - 9, wy + 1, 3, 4 + Math.max(0, stride));
    ctx.fillRect(x - 2, wy + 1, 4, 6 - Math.max(0, stride));
    ctx.fillRect(x + 6, wy + 1, 3, 4 + Math.max(0, -stride));
    // Dark recessed hood face + glowing eyes
    ctx.fillStyle = '#040b0d';
    ctx.fillRect(x - 5, wy - 23, 10, 8);
    ctx.fillStyle = windingUp ? '#fb7185' : '#a3e635';
    ctx.fillRect(x - 4, wy - 20, 3, 2);
    ctx.fillRect(x + 1, wy - 20, 3, 2);
    ctx.fillStyle = windingUp ? '#ffe4e6' : '#ecfccb';
    ctx.fillRect(x - 3, wy - 20, 1, 1);
    ctx.fillRect(x + 2, wy - 20, 1, 1);
    // Spectral claw hands (raised during telegraph wind-up!)
    const clawLift = windingUp ? -6 : 0;
    ctx.fillStyle = '#071314';
    ctx.fillRect(x - 15, wy - 12 + clawLift, 5, 7);
    ctx.fillRect(x + 10, wy - 12 + clawLift, 5, 7);
    ctx.fillStyle = windingUp ? '#fda4af' : '#bef264';
    ctx.fillRect(x - 14, wy - 11 + clawLift, 3, 4);
    ctx.fillRect(x + 11, wy - 11 + clawLift, 3, 4);
    ctx.fillRect(x - 15, wy - 7 + clawLift, 1, 3);
    ctx.fillRect(x + 14, wy - 7 + clawLift, 1, 3);
  } else if (m.kind === 'penjaga_lentera') {
    // Tall ancient stone-and-cloth sentinel bearing a glowing hanging lantern staff
    const ly = y + Math.floor(breath * 0.5);
    const sway = Math.floor(Math.sin(animTime * 3.8 + m.id) * 1.5);
    const firePulse = Math.sin(animTime * 11 + m.id) > 0;
    // Grounded robe & stone-armor outline
    ctx.fillStyle = '#0b1320';
    ctx.fillRect(x - 10, ly - 32, 20, 36);
    ctx.fillRect(x - 12, ly - 37, 24, 7); // broad carved helm brim
    ctx.fillRect(x - 7, ly - 43, 14, 7);  // helm crown
    ctx.fillRect(x - 14, ly - 24, 5, 16); // left shoulder drape
    // Shaded slate robe & armor plates
    ctx.fillStyle = flash ? '#ffffff' : '#334155';
    ctx.fillRect(x - 9, ly - 31, 18, 34);
    ctx.fillRect(x - 13, ly - 23, 4, 14);
    ctx.fillStyle = flash ? '#ffffff' : '#475569';
    ctx.fillRect(x - 7, ly - 30, 14, 18);
    ctx.fillRect(x - 11, ly - 36, 22, 5);
    ctx.fillRect(x - 6, ly - 42, 12, 6);
    // Mossy spirit-stone & gilded trim
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(x - 8, ly - 10, 16, 4);
    ctx.fillRect(x - 9, ly - 2, 18, 4);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(x - 8, ly - 24, 16, 2);
    ctx.fillRect(x - 2, ly - 24, 4, 14);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(x - 1, ly - 41, 2, 5);
    ctx.fillRect(x - 1, ly - 22, 2, 10);
    // Face slit under carved helm + glowing eyes
    ctx.fillStyle = '#020617';
    ctx.fillRect(x - 5, ly - 31, 10, 5);
    ctx.fillStyle = '#5eead4';
    ctx.fillRect(x - 4, ly - 29, 3, 2);
    ctx.fillRect(x + 1, ly - 29, 3, 2);
    // Long iron-wood lantern staff on right side
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 11, ly - 40, 3, 42);
    ctx.fillRect(x + 11, ly - 41, 10, 3); // top crook arm
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 12, ly - 39, 1, 39);
    // Hanging lantern (sways gently, crisp pixel glow — zero shadowBlur!)
    const lx = x + 19 + sway;
    const lTop = ly - 38;
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(lx, lTop, 1, 4); // chain
    ctx.fillStyle = '#0b1320';
    ctx.fillRect(lx - 4, lTop + 4, 9, 11); // lantern outline
    ctx.fillStyle = '#d97706';
    ctx.fillRect(lx - 4, lTop + 4, 9, 2);  // brass cap
    ctx.fillRect(lx - 4, lTop + 13, 9, 2); // brass base
    ctx.fillStyle = firePulse ? '#2dd4bf' : '#fbbf24';
    ctx.fillRect(lx - 3, lTop + 6, 7, 7);  // glowing lantern pane
    ctx.fillStyle = firePulse ? '#ecfeff' : '#fef08a';
    ctx.fillRect(lx - 1, lTop + 8, 3, 3);  // bright flame core
  } else {
    // Elite Spirit Guardian armored Nusantara knight
    const sy = y + Math.floor(breath * 0.6);
    ctx.fillStyle = '#081b1a';
    ctx.fillRect(x - 14, sy - 34, 28, 36);
    ctx.fillRect(x - 11, sy - 41, 22, 8);
    ctx.fillRect(x - 18, sy - 26, 6, 22); // shield edge
    // Armor plates
    ctx.fillStyle = flash ? '#ffffff' : '#0f766e';
    ctx.fillRect(x - 12, sy - 32, 24, 32);
    ctx.fillStyle = flash ? '#ffffff' : '#14b8a6';
    ctx.fillRect(x - 10, sy - 30, 20, 14);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(x - 10, sy - 39, 20, 6);
    ctx.fillRect(x - 2, sy - 43, 4, 5);
    ctx.fillRect(x - 10, sy - 14, 20, 3); // gilded belt
    // Shield + glowing spirit spear
    ctx.fillStyle = '#334155';
    ctx.fillRect(x - 17, sy - 25, 5, 19);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(x - 16, sy - 18, 3, 5);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x + 14, sy - 40 - atkPose * 4, 3, 34);
    ctx.fillStyle = '#5eead4';
    ctx.fillRect(x + 13, sy - 44 - atkPose * 4, 5, 6);
    // Glowing helm eyes
    ctx.fillStyle = m.phase === 2 ? '#f43f5e' : '#ccfbf1';
    ctx.fillRect(x - 5, sy - 24, 3, 3);
    ctx.fillRect(x + 2, sy - 24, 3, 3);
  }

  // Crisp HP bar
  const bw = m.kind === 'spirit_guardian' ? 30 : m.kind === 'penjaga_lentera' ? 28 : 24;
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  ctx.fillRect(x - Math.floor(bw / 2), y - 46, bw, 4);
  ctx.fillStyle = m.isAlly
    ? '#2dd4bf'
    : m.kind === 'spirit_guardian' || m.kind === 'penjaga_lentera'
      ? '#fbbf24'
      : m.kind === 'bayangan_rawa'
        ? '#a3e635'
        : '#ef4444';
  ctx.fillRect(x - Math.floor(bw / 2) + 1, y - 45, Math.floor((bw - 2) * Math.max(0, m.hp / m.maxHp)), 2);
  ctx.restore();
}

function drawPrabuBoss(ctx: CanvasRenderingContext2D, boss: SpiritBossState, animTime: number): void {
  const x = Math.floor(boss.x);
  const y = Math.floor(boss.y);
  const bob = Math.floor(Math.sin(animTime * 2.5) * 3);
  const flash = boss.hurtTimer > 0;
  const by = y + bob;

  ctx.save();
  // Phase aura ring on marble floor (no shadowBlur!)
  ctx.strokeStyle = boss.phase === 3 ? 'rgba(244, 63, 94, 0.55)' : 'rgba(94, 234, 212, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 30 + Math.sin(animTime * 4) * 3, 12, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Royal floating spectral mantle (outlined, layered)
  ctx.fillStyle = '#090d16';
  ctx.fillRect(x - 22, by - 48, 44, 52);
  ctx.fillStyle = flash ? '#ffffff' : boss.phase === 3 ? '#7f1d1d' : '#1e293b';
  ctx.fillRect(x - 20, by - 46, 40, 48);
  ctx.fillStyle = boss.phase === 3 ? '#9f1239' : '#0f766e';
  ctx.fillRect(x - 14, by - 42, 28, 38);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(x - 20, by - 4, 40, 3);
  ctx.fillRect(x - 4, by - 42, 8, 38); // central gold sash
  // Armored pauldrons
  ctx.fillStyle = '#d97706';
  ctx.fillRect(x - 24, by - 46, 8, 12);
  ctx.fillRect(x + 16, by - 46, 8, 12);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(x - 22, by - 44, 4, 4);
  ctx.fillRect(x + 18, by - 44, 4, 4);
  // Nameless royal mask & grand Majapahit-inspired crown
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x - 10, by - 42, 20, 14);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(x - 8, by - 40, 16, 10);
  ctx.fillStyle = boss.phase === 3 ? '#fb7185' : '#2dd4bf';
  ctx.fillRect(x - 5, by - 36, 3, 3);
  ctx.fillRect(x + 2, by - 36, 3, 3);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(x - 14, by - 56, 28, 11);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(x - 12, by - 54, 24, 7);
  ctx.fillRect(x - 5, by - 64, 10, 9);
  ctx.fillRect(x - 2, by - 69, 4, 5);
  ctx.fillStyle = boss.phase === 3 ? '#f43f5e' : '#5eead4';
  ctx.fillRect(x - 2, by - 59, 4, 4);

  // Label & boss bar
  ctx.font = 'bold 7px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#020617';
  ctx.fillText(`SANG PRABU (FASE ${boss.phase})`, x + 1, Math.floor(by - 74));
  ctx.fillStyle = '#fde047';
  ctx.fillText(`SANG PRABU (FASE ${boss.phase})`, x, Math.floor(by - 75));
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(x - 36, Math.floor(by - 72), 72, 5);
  ctx.fillStyle = boss.phase === 3 ? '#f43f5e' : '#2dd4bf';
  ctx.fillRect(x - 35, Math.floor(by - 71), Math.floor(70 * Math.max(0, boss.hp / boss.maxHp)), 3);
  ctx.restore();
}

const SPIRIT_MOB_PREVIEW_KINDS = new Set<string>([
  'wandering_spirit',
  'genderuwo',
  'banaspati',
  'kuntilanak',
  'siluman_harimau',
  'bayangan_rawa',
  'penjaga_lentera',
  'spirit_guardian',
]);

export function drawSpiritMobPreview(
  ctx: CanvasRenderingContext2D,
  id: string,
  w: number,
  h: number
): boolean {
  const isBoss = id === 'sang_prabu_tanpa_nama';
  if (!isBoss && !SPIRIT_MOB_PREVIEW_KINDS.has(id)) return false;

  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  if (isBoss) {
    ctx.translate(Math.floor(w * 0.5), Math.floor(h * 0.92));
    ctx.scale(0.54, 0.54);
    const dummyBoss: SpiritBossState = {
      name: 'Sang Prabu Tanpa Nama',
      x: 0,
      y: 0,
      hp: 500,
      maxHp: 500,
      phase: 1,
      active: true,
      defeated: false,
      ending: null,
      hurtTimer: 0,
      specialTimer: 99,
      attackCooldown: 99,
    };
    drawPrabuBoss(ctx, dummyBoss, 0);
  } else {
    const kind = id as SpiritMonsterKind;
    const isTall = kind === 'genderuwo' || kind === 'spirit_guardian' || kind === 'penjaga_lentera';
    const isWide = kind === 'siluman_harimau';
    const scale = isTall ? 0.84 : isWide ? 0.92 : 1.05;
    ctx.translate(Math.floor(w * 0.5), Math.floor(h * (isTall ? 0.86 : 0.78)));
    ctx.scale(scale, scale);
    const dummyMob: SpiritMonsterEntity = {
      id: 0,
      kind,
      x: 0,
      y: 0,
      homeX: 0,
      homeY: 0,
      hp: 100,
      maxHp: 100,
      dir: 'down',
      alive: true,
      isAlly: false,
      hurtTimer: 0,
      attackCooldown: 0,
      specialTimer: 0,
      vanishTimer: 0,
      phase: 1,
      respawnTimer: 0,
    };
    drawSpiritMonster(ctx, dummyMob, 0);
  }
  ctx.restore();
  return true;
}

// ============================================================
// SPIRIT REALM AI, TIME (3x), PROJECTILES & HELPERS
// ============================================================

export interface SpiritUpdateCallbacks {
  player: PlayerState;
  dt: number;
  animTime: number;
  moveX: number;
  moveY: number;
  hasWaterWeakness: boolean;
  onDamagePlayer: (dmg: number, label: string) => void;
  onStealFood: () => void;
  onGrantItem: (item: ItemId, count: number) => void;
  onToast: (msg: string) => void;
  onKuntilanakSound: () => void;
  onBossRoar: () => void;
  onHarvestSound: () => void;
  onDiscoverRegion: (region: SpiritRegionId) => void;
}

export function stepSpiritRealm(
  map: SpiritMapData,
  state: SpiritRealmState,
  projectiles: SpiritProjectile[],
  particles: SpiritParticle[],
  cb: SpiritUpdateCallbacks
): void {
  const dt = Math.min(0.05, Math.max(0, cb.dt));
  const { animTime } = cb;

  // 1. World Time runs 3× faster inside Alam Arwah!
  state.spiritMinute += dt * 1.45 * 3;
  if (state.spiritMinute >= 1440) {
    state.spiritMinute -= 1440;
    state.spiritDay += 1;
    // Grow watered spirit crops daily (3× faster!)
    for (let i = 0; i < state.farmPlots.length; i++) {
      const fp = state.farmPlots[i];
      if (fp.cropItem && fp.watered) {
        fp.progress = Math.min(1, fp.progress + 0.55);
        fp.watered = false;
      }
    }
  }

  // 2. Player movement inside Spirit Realm
  if (cb.moveX !== 0 || cb.moveY !== 0) {
    const speed = 118;
    const nx = state.playerX + cb.moveX * speed * dt;
    const ny = state.playerY + cb.moveY * speed * dt;
    if (!isSpiritTileBlocked(map, state, nx, state.playerY)) state.playerX = nx;
    if (!isSpiritTileBlocked(map, state, state.playerX, ny)) state.playerY = ny;
  }

  const curRegion = getSpiritRegionAt(map, state.playerX, state.playerY);
  if (!state.discoveredZones.includes(curRegion)) {
    state.discoveredZones.push(curRegion);
    cb.onDiscoverRegion(curRegion);
  }

  // 3. NPC daily routines
  const isNightSpirit = state.spiritMinute >= 1140 || state.spiritMinute < 330;
  for (let i = 0; i < state.npcs.length; i++) {
    const n = state.npcs[i];
    const tx = isNightSpirit ? n.altX : n.homeX;
    const ty = isNightSpirit ? n.altY : n.homeY;
    const dx = tx - n.x;
    const dy = ty - n.y;
    const d = Math.hypot(dx, dy);
    if (d > 2) {
      n.x += (dx / d) * Math.min(d, 26 * dt);
      n.y += (dy / d) * Math.min(d, 26 * dt);
    }
  }

  // 4. Gather node respawn
  for (let i = 0; i < state.gatherNodes.length; i++) {
    const gn = state.gatherNodes[i];
    if (!gn.ready) {
      gn.respawnTimer -= dt * 3; // 3× time!
      if (gn.respawnTimer <= 0) gn.ready = true;
    }
  }

  // 5. Fauna wander
  for (let i = 0; i < state.fauna.length; i++) {
    const f = state.fauna[i];
    f.waitTimer -= dt;
    if (f.waitTimer <= 0) {
      f.waitTimer = 2.5 + Math.random() * 2.5;
      f.tx = f.homeX + (Math.random() - 0.5) * 90;
      f.ty = f.homeY + (Math.random() - 0.5) * 70;
    }
    const dx = f.tx - f.x;
    const dy = f.ty - f.y;
    const d = Math.hypot(dx, dy);
    if (d > 3) {
      const nx = f.x + (dx / d) * 28 * dt;
      const ny = f.y + (dy / d) * 28 * dt;
      if (!isSpiritTileBlocked(map, state, nx, ny)) {
        f.x = nx;
        f.y = ny;
      }
    }
  }

  // 6. Monster AI (strict distance culling, respawnTimer, ally Siluman Harimau!)
  const spawnProj = (kind: SpiritProjectile['kind'], x: number, y: number, vx: number, vy: number, damage: number) => {
    for (let i = 0; i < projectiles.length; i++) {
      if (!projectiles[i].active) {
        projectiles[i].active = true;
        projectiles[i].kind = kind;
        projectiles[i].x = x;
        projectiles[i].y = y;
        projectiles[i].vx = vx;
        projectiles[i].vy = vy;
        projectiles[i].damage = damage;
        projectiles[i].life = 2.8;
        return;
      }
    }
  };

  for (let i = 0; i < state.monsters.length; i++) {
    const m = state.monsters[i];
    if (!m.alive) {
      m.respawnTimer -= dt * 3;
      if (m.respawnTimer <= 0) {
        m.alive = true;
        m.hp = m.maxHp;
        m.x = m.homeX;
        m.y = m.homeY;
        m.phase = 1;
      }
      continue;
    }
    if (m.hurtTimer > 0) m.hurtTimer = Math.max(0, m.hurtTimer - dt);
    if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - dt);
    if (m.vanishTimer > 0) {
      m.vanishTimer = Math.max(0, m.vanishTimer - dt);
      if (m.vanishTimer <= 0) {
        // Kuntilanak reappears near player or home tree
        const ang = Math.random() * Math.PI * 2;
        const rx = state.playerX + Math.cos(ang) * 46;
        const ry = state.playerY + Math.sin(ang) * 46;
        if (!isSpiritTileBlocked(map, state, rx, ry)) {
          m.x = rx;
          m.y = ry;
        }
        cb.onKuntilanakSound();
      }
      continue;
    }

    const def = SPIRIT_MONSTER_DEFS[m.kind];
    if (m.kind === 'siluman_harimau' && state.tigerAllyUnlocked) {
      m.isAlly = true;
    }
    if (m.isAlly) {
      // Friendly ally follows player and strikes nearby hostile monsters!
      const dxp = state.playerX - m.x;
      const dyp = state.playerY - m.y;
      const dp = Math.hypot(dxp, dyp);
      if (dp > 58) {
        m.x += (dxp / dp) * 66 * dt;
        m.y += (dyp / dp) * 66 * dt;
      }
      if (m.attackCooldown <= 0) {
        for (let j = 0; j < state.monsters.length; j++) {
          const foe = state.monsters[j];
          if (!foe.alive || foe.isAlly || foe.kind === 'wandering_spirit') continue;
          if (Math.hypot(foe.x - m.x, foe.y - m.y) < 48) {
            foe.hp -= 16;
            foe.hurtTimer = 0.2;
            m.attackCooldown = 1.1;
            break;
          }
        }
      }
      continue;
    }

    const dx = state.playerX - m.x;
    const dy = state.playerY - m.y;
    const dist = Math.hypot(dx, dy);

    // Penjaga Lentera short patrol around home when player is outside aggro range
    if (m.kind === 'penjaga_lentera' && dist > def.aggroRange) {
      if (dist <= 380) {
        const targetX = m.homeX + Math.sin(animTime * 0.75 + m.id * 1.4) * 28;
        const targetY = m.homeY + Math.cos(animTime * 0.45 + m.id) * 10;
        const pdx = targetX - m.x;
        const pdy = targetY - m.y;
        const pd = Math.hypot(pdx, pdy);
        if (pd > 2) {
          const nx = m.x + (pdx / pd) * def.speed * 0.52 * dt;
          const ny = m.y + (pdy / pd) * def.speed * 0.52 * dt;
          if (!isSpiritTileBlocked(map, state, nx, ny)) {
            m.x = nx;
            m.y = ny;
          }
        }
      }
      continue;
    }

    if (dist > def.aggroRange * 1.45) {
      if (m.kind === 'bayangan_rawa') m.phase = 1;
      continue; // skip far AI!
    }

    // Wandering Spirit: passive, floats & follows from afar
    if (m.kind === 'wandering_spirit') {
      if (dist > 64 && dist < def.aggroRange) {
        m.x += (dx / dist) * def.speed * 0.65 * dt;
        m.y += (dy / dist) * def.speed * 0.65 * dt;
      }
      continue;
    }

    // Bayangan Rawa: slow floating wraith with clear melee wind-up telegraph
    if (m.kind === 'bayangan_rawa') {
      if (m.phase === 2) {
        m.specialTimer -= dt;
        if (m.specialTimer <= 0) {
          m.phase = 1;
          m.attackCooldown = 1.65;
          if (dist <= def.attackRange + 12) {
            cb.onDamagePlayer(def.damage, def.name);
          }
        }
        continue;
      }
      if (dist <= def.aggroRange && dist > def.attackRange * 0.85) {
        const nx = m.x + (dx / Math.max(1, dist)) * def.speed * dt;
        const ny = m.y + (dy / Math.max(1, dist)) * def.speed * dt;
        if (!isSpiritTileBlocked(map, state, nx, ny)) {
          m.x = nx;
          m.y = ny;
        }
      }
      if (dist <= def.attackRange && m.attackCooldown <= 0) {
        m.phase = 2;
        m.specialTimer = 0.65;
      }
      continue;
    }

    // Penjaga Lentera: dodgeable 3-orb energy burst spread
    if (m.kind === 'penjaga_lentera') {
      if (dist > 115 && dist <= def.aggroRange) {
        const nx = m.x + (dx / Math.max(1, dist)) * def.speed * 0.72 * dt;
        const ny = m.y + (dy / Math.max(1, dist)) * def.speed * 0.72 * dt;
        if (!isSpiritTileBlocked(map, state, nx, ny)) {
          m.x = nx;
          m.y = ny;
        }
      } else if (dist < 64) {
        const nx = m.x - (dx / Math.max(1, dist)) * def.speed * 0.45 * dt;
        const ny = m.y - (dy / Math.max(1, dist)) * def.speed * 0.45 * dt;
        if (!isSpiritTileBlocked(map, state, nx, ny)) {
          m.x = nx;
          m.y = ny;
        }
      }
      if (dist <= def.attackRange && m.attackCooldown <= 0) {
        m.attackCooldown = 2.65;
        const baseAng = Math.atan2(dy, dx);
        for (const offset of [-0.34, 0, 0.34]) {
          const ang = baseAng + offset;
          spawnProj('spirit_orb', m.x + 14, m.y - 26, Math.cos(ang) * 112, Math.sin(ang) * 112, def.damage);
        }
      }
      continue;
    }

    if (dist <= def.aggroRange && dist > def.attackRange * 0.85) {
      const nx = m.x + (dx / Math.max(1, dist)) * def.speed * dt;
      const ny = m.y + (dy / Math.max(1, dist)) * def.speed * dt;
      if (!isSpiritTileBlocked(map, state, nx, ny)) {
        m.x = nx;
        m.y = ny;
      }
    }

    // Special AI per monster
    m.specialTimer -= dt;
    if (m.kind === 'kuntilanak' && m.specialTimer <= 0 && dist < 160) {
      m.specialTimer = 5.5;
      m.vanishTimer = 0.9;
      continue;
    }
    if (m.kind === 'genderuwo' && m.specialTimer <= 0 && dist < 145 && dist > 44) {
      m.specialTimer = 4.2;
      spawnProj('boulder', m.x, m.y - 12, (dx / Math.max(1, dist)) * 135, (dy / Math.max(1, dist)) * 135, 13);
    }
    if (m.kind === 'banaspati' && m.attackCooldown <= 0 && dist <= def.attackRange) {
      m.attackCooldown = 2.0;
      spawnProj('fireball', m.x, m.y - 12, (dx / Math.max(1, dist)) * 165, (dy / Math.max(1, dist)) * 165, 14);
      continue;
    }
    if (m.kind === 'spirit_guardian') {
      m.phase = m.hp < m.maxHp * 0.5 ? 2 : 1;
      if (m.phase === 2 && m.specialTimer <= 0 && dist < 180) {
        m.specialTimer = 3.8;
        for (let a = 0; a < 4; a++) {
          const ang = (a * Math.PI) / 2 + animTime;
          spawnProj('spirit_orb', m.x, m.y - 16, Math.cos(ang) * 120, Math.sin(ang) * 120, 14);
        }
      }
    }
    if (dist <= def.attackRange && m.attackCooldown <= 0) {
      m.attackCooldown = m.kind === 'spirit_guardian' && m.phase === 2 ? 1.1 : 1.55;
      cb.onDamagePlayer(def.damage, def.name);
      if (m.kind === 'genderuwo' && Math.random() < 0.35) {
        cb.onStealFood();
      }
    }
  }

  // 7. Boss: Sang Prabu Tanpa Nama multi-phase fight (only if hostile/not defeated & player inside palace)
  const b = state.boss;
  if (!b.defeated && b.ending === null && curRegion === 'silent_palace' && state.palaceUnlocked) {
    if (b.hurtTimer > 0) b.hurtTimer = Math.max(0, b.hurtTimer - dt);
    const bdx = state.playerX - b.x;
    const bdy = state.playerY - b.y;
    const bd = Math.hypot(bdx, bdy);
    const newPhase: 1 | 2 | 3 = b.hp < b.maxHp * 0.34 ? 3 : b.hp < b.maxHp * 0.67 ? 2 : 1;
    if (newPhase !== b.phase) {
      b.phase = newPhase;
      cb.onBossRoar();
      cb.onToast(`Sang Prabu Tanpa Nama memasuki Fase ${newPhase}!`);
    }
    if (bd < 220 && b.hp < b.maxHp) {
      b.specialTimer -= dt;
      if (b.specialTimer <= 0) {
        b.specialTimer = b.phase === 3 ? 2.4 : b.phase === 2 ? 3.2 : 4.2;
        const count = b.phase === 3 ? 8 : b.phase === 2 ? 6 : 4;
        for (let k = 0; k < count; k++) {
          const ang = (k * Math.PI * 2) / count + animTime * 0.6;
          spawnProj('spirit_orb', b.x, b.y - 20, Math.cos(ang) * (b.phase === 3 ? 150 : 120), Math.sin(ang) * (b.phase === 3 ? 150 : 120), 12 + b.phase * 3);
        }
      }
    }
  }

  // 8. Projectiles
  for (let i = 0; i < projectiles.length; i++) {
    const pr = projectiles[i];
    if (!pr.active) continue;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.life -= dt;
    if (pr.life <= 0) {
      pr.active = false;
      continue;
    }
    if (Math.hypot(pr.x - state.playerX, pr.y - state.playerY) < 16) {
      pr.active = false;
      cb.onDamagePlayer(pr.damage, pr.kind === 'fireball' ? 'Api Banaspati' : pr.kind === 'boulder' ? 'Batu Genderuwo' : 'Energi Roh');
    }
  }

  // 9. Gentle ambient floating particles (fixed pool)
  for (let i = 0; i < particles.length; i++) {
    const pt = particles[i];
    pt.x += (pt.vx + Math.sin(animTime * 1.4 + pt.phase) * 8) * dt;
    pt.y += pt.vy * dt;
    if (Math.abs(pt.x - state.playerX) > 260 || Math.abs(pt.y - state.playerY) > 190) {
      pt.x = state.playerX + (Math.random() - 0.5) * 380;
      pt.y = state.playerY + (Math.random() - 0.5) * 260;
    }
  }
}

export function createSpiritParticlePool(count = 28): SpiritParticle[] {
  return Array.from({ length: count }, (_, i) => ({
    x: 0,
    y: 0,
    vx: 4 + (i % 5) * 2,
    vy: -6 - (i % 4) * 2,
    size: i % 3 === 0 ? 3 : 2,
    color: i % 2 === 0 ? 'rgba(94, 234, 212, 0.5)' : 'rgba(186, 230, 253, 0.42)',
    phase: i * 0.9,
  }));
}

export function createSpiritProjectilePool(count = 24): SpiritProjectile[] {
  return Array.from({ length: count }, () => ({
    active: false,
    kind: 'spirit_orb',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    damage: 10,
    life: 0,
  }));
}

export function attackInSpiritRealm(
  state: SpiritRealmState,
  baseDamage: number,
  hasWaterWeakness: boolean,
  onKillMonster: (m: SpiritMonsterEntity, def: SpiritMonsterDef) => void,
  onDefeatBoss: () => void,
  onToast: (msg: string) => void
): boolean {
  let hitAny = false;
  for (let i = 0; i < state.monsters.length; i++) {
    const m = state.monsters[i];
    if (!m.alive || m.isAlly || m.vanishTimer > 0) continue;
    if (Math.hypot(m.x - state.playerX, m.y - state.playerY) > 54) continue;
    const def = SPIRIT_MONSTER_DEFS[m.kind];
    const mult = m.kind === 'banaspati' && hasWaterWeakness ? 2.2 : 1;
    const dmg = Math.round(baseDamage * mult);
    m.hp -= dmg;
    m.hurtTimer = 0.22;
    hitAny = true;
    if (m.kind === 'banaspati' && hasWaterWeakness) {
      onToast(`Kelemahan air! -${dmg} ke Banaspati!`);
    }
    if (m.hp <= 0) {
      m.alive = false;
      m.respawnTimer = def.respawnSec;
      state.spiritEssence += def.essenceReward;
      onKillMonster(m, def);
    }
  }
  const b = state.boss;
  if (!b.defeated && state.palaceUnlocked && Math.hypot(b.x - state.playerX, b.y - state.playerY) < 68) {
    b.hp -= Math.round(baseDamage);
    b.hurtTimer = 0.2;
    hitAny = true;
    if (b.hp <= 0) {
      b.hp = 0;
      b.defeated = true;
      b.ending = 'hostile';
      onDefeatBoss();
    }
  }
  return hitAny;
}
