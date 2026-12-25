import { ITEMS } from './constants';
import { isEligibleAdultVictim } from './elfCivilization';
import { createRng } from './noise';
import type {
  BlackMarketGoodsCategory,
  BlackMarketPriceBreakdown,
  BlackMarketSite,
  BlackMarketState,
  BlackMarketStockItem,
  CivilizationState,
  CrimeWitnessRecord,
  CriminalJob,
  CriminalNetworkState,
  CriminalTradeRoute,
  EcosystemState,
  GoblinTribe,
  ItemId,
  MarketCaptive,
  UnifiedCaptiveSource,
  VillageState,
  Villager,
  WorldLandmark,
} from './types';

export const ILLEGAL_GOODS_CATALOG: {
  itemId: ItemId;
  category: BlackMarketGoodsCategory;
  basePrice: number;
  minQty: number;
  maxQty: number;
  isIllegal: boolean;
  isStolen: boolean;
}[] = [
  { itemId: 'shadow_dagger', category: 'rare_weapon', basePrice: 380, minQty: 1, maxQty: 1, isIllegal: true, isStolen: false },
  { itemId: 'crimson_armor', category: 'rare_armor', basePrice: 440, minQty: 1, maxQty: 1, isIllegal: true, isStolen: false },
  { itemId: 'forbidden_tome', category: 'forbidden_artifact', basePrice: 330, minQty: 1, maxQty: 2, isIllegal: true, isStolen: false },
  { itemId: 'shadow_relic', category: 'forbidden_artifact', basePrice: 270, minQty: 1, maxQty: 2, isIllegal: true, isStolen: false },
  { itemId: 'stolen_chalice', category: 'stolen_goods', basePrice: 175, minQty: 1, maxQty: 3, isIllegal: true, isStolen: true },
  { itemId: 'black_lotus_elixir', category: 'rare_potion', basePrice: 155, minQty: 1, maxQty: 3, isIllegal: false, isStolen: false },
  { itemId: 'secret_intel_scroll', category: 'secret_intel', basePrice: 115, minQty: 1, maxQty: 2, isIllegal: true, isStolen: false },
  { itemId: 'dungeon_map', category: 'dungeon_map', basePrice: 160, minQty: 1, maxQty: 1, isIllegal: false, isStolen: false },
  { itemId: 'shadow_fang', category: 'rare_material', basePrice: 135, minQty: 1, maxQty: 4, isIllegal: false, isStolen: false },
  { itemId: 'dragon_scale', category: 'rare_material', basePrice: 210, minQty: 1, maxQty: 2, isIllegal: false, isStolen: false },
  { itemId: 'dragon_claw', category: 'rare_material', basePrice: 240, minQty: 1, maxQty: 2, isIllegal: false, isStolen: false },
  { itemId: 'smuggled_spice', category: 'smuggled_goods', basePrice: 98, minQty: 2, maxQty: 5, isIllegal: true, isStolen: false },
  { itemId: 'smuggled_silk', category: 'smuggled_goods', basePrice: 148, minQty: 1, maxQty: 4, isIllegal: true, isStolen: false },
  // Living World Expansion: 7 Black-Market-Exclusive Readable Secret Documents
  { itemId: 'doc_defense_map', category: 'secret_intel', basePrice: 215, minQty: 1, maxQty: 1, isIllegal: true, isStolen: false },
  { itemId: 'doc_army_plan', category: 'secret_intel', basePrice: 235, minQty: 1, maxQty: 1, isIllegal: true, isStolen: false },
  { itemId: 'doc_trade_intel', category: 'secret_intel', basePrice: 195, minQty: 1, maxQty: 1, isIllegal: true, isStolen: false },
  { itemId: 'doc_official_list', category: 'secret_intel', basePrice: 280, minQty: 1, maxQty: 1, isIllegal: true, isStolen: false },
  { itemId: 'doc_fortress_weakness', category: 'secret_intel', basePrice: 260, minQty: 1, maxQty: 1, isIllegal: true, isStolen: false },
  { itemId: 'doc_weapon_blueprint', category: 'secret_intel', basePrice: 295, minQty: 1, maxQty: 1, isIllegal: true, isStolen: false },
  { itemId: 'doc_conflict_intel', category: 'secret_intel', basePrice: 210, minQty: 1, maxQty: 1, isIllegal: true, isStolen: false },
  // Living World Expansion: 5 Illegal Stealth & Infiltration Items
  { itemId: 'lockpick_set', category: 'smuggled_goods', basePrice: 145, minQty: 1, maxQty: 2, isIllegal: true, isStolen: false },
  { itemId: 'infiltration_cloak', category: 'rare_armor', basePrice: 360, minQty: 1, maxQty: 1, isIllegal: true, isStolen: false },
  { itemId: 'forged_identity', category: 'forbidden_artifact', basePrice: 225, minQty: 1, maxQty: 2, isIllegal: true, isStolen: false },
  { itemId: 'forbidden_blade', category: 'rare_weapon', basePrice: 465, minQty: 1, maxQty: 1, isIllegal: true, isStolen: false },
  { itemId: 'stealth_armor', category: 'rare_armor', basePrice: 420, minQty: 1, maxQty: 1, isIllegal: true, isStolen: false },
  // Usable Black Market Tactical, Hunting & Mystery Goods
  { itemId: 'smoke_bomb', category: 'smuggled_goods', basePrice: 68, minQty: 2, maxQty: 5, isIllegal: true, isStolen: false },
  { itemId: 'shadow_tonic', category: 'rare_potion', basePrice: 175, minQty: 1, maxQty: 3, isIllegal: false, isStolen: false },
  { itemId: 'hunter_snare', category: 'smuggled_goods', basePrice: 78, minQty: 2, maxQty: 4, isIllegal: false, isStolen: false },
  { itemId: 'mystery_curio', category: 'forbidden_artifact', basePrice: 135, minQty: 1, maxQty: 2, isIllegal: true, isStolen: false },
  // Dark Illegal Tools: Abduction, Slavery, Assassination
  { itemId: 'abduction_contract', category: 'forbidden_artifact', basePrice: 210, minQty: 1, maxQty: 2, isIllegal: true, isStolen: false },
  { itemId: 'slavery_seal', category: 'forbidden_artifact', basePrice: 310, minQty: 1, maxQty: 1, isIllegal: true, isStolen: false },
  { itemId: 'nightshade_poison', category: 'rare_potion', basePrice: 240, minQty: 1, maxQty: 2, isIllegal: true, isStolen: false },
  // Exclusive Black Market Energy Block, Very Rare Devil Relic & Dark/Ogre War Artifacts
  { itemId: 'restore_energy_block', category: 'forbidden_artifact', basePrice: 260, minQty: 1, maxQty: 2, isIllegal: false, isStolen: false },
  { itemId: 'relic_devil', category: 'forbidden_artifact', basePrice: 1450, minQty: 1, maxQty: 1, isIllegal: true, isStolen: false },
  { itemId: 'ogre_warhorn', category: 'forbidden_artifact', basePrice: 520, minQty: 1, maxQty: 1, isIllegal: true, isStolen: false },
  { itemId: 'abyssal_elixir', category: 'rare_potion', basePrice: 420, minQty: 1, maxQty: 2, isIllegal: true, isStolen: false },
  { itemId: 'blood_totem', category: 'forbidden_artifact', basePrice: 640, minQty: 1, maxQty: 1, isIllegal: true, isStolen: false },
  { itemId: 'human_flesh', category: 'smuggled_goods', basePrice: 95, minQty: 1, maxQty: 3, isIllegal: true, isStolen: false },
  { itemId: 'inferno_flask', category: 'forbidden_artifact', basePrice: 980, minQty: 1, maxQty: 1, isIllegal: true, isStolen: false },
  { itemId: 'sulfur_tar', category: 'rare_material', basePrice: 120, minQty: 1, maxQty: 3, isIllegal: false, isStolen: false },
  // Exotic / Rare Livestock Seeds (higher price in Black Market)
  { itemId: 'exotic_chicken_seed', category: 'smuggled_goods', basePrice: 185, minQty: 1, maxQty: 2, isIllegal: false, isStolen: false },
  { itemId: 'exotic_cow_seed', category: 'smuggled_goods', basePrice: 420, minQty: 1, maxQty: 1, isIllegal: false, isStolen: false },
  { itemId: 'exotic_sheep_seed', category: 'smuggled_goods', basePrice: 310, minQty: 1, maxQty: 2, isIllegal: false, isStolen: false },
];

export const ILLEGAL_ITEM_SET = new Set<ItemId>(
  ILLEGAL_GOODS_CATALOG.filter((g) => g.isIllegal).map((g) => g.itemId)
);

export const STOLEN_ITEM_SET = new Set<ItemId>(
  ILLEGAL_GOODS_CATALOG.filter((g) => g.isStolen).map((g) => g.itemId)
);

const ADULT_CAPTIVE_NAMES = [
  'Daran', 'Sera', 'Bram', 'Kira', 'Tomas', 'Nadia', 'Garrick', 'Mila',
  'Oren', 'Fiora', 'Harlan', 'Yuna', 'Ronan', 'Selena', 'Varek', 'Lina',
];

const WITNESS_NAMES = [
  'Pedagang Joran', 'Penjaga Riko', 'Tani Ardi', 'Warga Mirna', 'Kurir Tobi', 'Penjelajah Sinta',
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function clampTile(v: number, max: number): number {
  return clamp(Math.round(v), 18, max - 18);
}

export function computeCriminalRank(
  rep: number,
  influence: number
): CriminalNetworkState['rank'] {
  const score = Math.max(0, rep) * 0.5 + influence;
  if (score >= 95) return 'Bos Bayangan';
  if (score >= 65) return 'Broker';
  if (score >= 38) return 'Penyelundup';
  if (score >= 16) return 'Kontak';
  return 'Orang Luar';
}

export function generateRotatingStock(
  siteId: string,
  day: number,
  seed: number,
  securityLevel: number
): BlackMarketStockItem[] {
  const rng = createRng(seed + day * 97 + siteId.length * 313 + siteId.charCodeAt(3) * 19);
  const pool = [...ILLEGAL_GOODS_CATALOG];
  // Shuffle deterministically
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  const count = 6 + (securityLevel >= 2 ? 1 : 0) + (rng() > 0.55 ? 1 : 0);
  const picked = pool.slice(0, Math.min(count, pool.length));
  // Ensure secret_intel_scroll is frequently available for discoverability
  if (!picked.some((p) => p.itemId === 'secret_intel_scroll')) {
    const intelDef = ILLEGAL_GOODS_CATALOG.find((p) => p.itemId === 'secret_intel_scroll');
    if (intelDef) picked[picked.length - 1] = intelDef;
  }
  // Ensure Black Market always stocks at least one dark illegal tool for crime/Anti-Hero play
  const darkIds: ItemId[] = ['abduction_contract', 'slavery_seal', 'nightshade_poison'];
  if (!picked.some((p) => darkIds.includes(p.itemId))) {
    const darkPickId = darkIds[(day + siteId.length) % darkIds.length];
    const darkDef = ILLEGAL_GOODS_CATALOG.find((p) => p.itemId === darkPickId);
    if (darkDef && picked.length > 1) picked[picked.length - 2] = darkDef;
  }
  // Ensure Black Market stocks Restore Energy Block reliably, while Relic Devil is VERY RARE (~6% chance!)
  const filteredPool = picked.filter((p) => p.itemId !== 'relic_devil');
  if (!filteredPool.some((p) => p.itemId === 'restore_energy_block')) {
    const def = ILLEGAL_GOODS_CATALOG.find((p) => p.itemId === 'restore_energy_block');
    if (def) filteredPool.push(def);
  }
  // Rare Relic Devil stock roll (6% chance per site rotation)
  if (rng() < 0.06) {
    const relicDef = ILLEGAL_GOODS_CATALOG.find((p) => p.itemId === 'relic_devil');
    if (relicDef) filteredPool.push(relicDef);
  }
  // Guarantee at least 1 rotating exotic/rare livestock seed in every Black Market stock
  const exoticSeedIds: ItemId[] = ['exotic_chicken_seed', 'exotic_cow_seed', 'exotic_sheep_seed'];
  if (!filteredPool.some((p) => exoticSeedIds.includes(p.itemId))) {
    const pickExoId = exoticSeedIds[(day + siteId.length + siteId.charCodeAt(siteId.length - 1)) % exoticSeedIds.length];
    const exoDef = ILLEGAL_GOODS_CATALOG.find((p) => p.itemId === pickExoId);
    if (exoDef) filteredPool.push(exoDef);
  }
  if (rng() < 0.45) {
    const secondId = exoticSeedIds[(day + 1 + siteId.length) % exoticSeedIds.length];
    if (!filteredPool.some((p) => p.itemId === secondId)) {
      const exoDef2 = ILLEGAL_GOODS_CATALOG.find((p) => p.itemId === secondId);
      if (exoDef2) filteredPool.push(exoDef2);
    }
  }
  return filteredPool.map((g, idx) => {
    const qty = g.minQty + Math.floor(rng() * (g.maxQty - g.minQty + 1));
    const demand = Math.round((0.88 + rng() * 0.36) * 100) / 100;
    return {
      id: `${siteId}_stk_${day}_${idx}_${g.itemId}`,
      itemId: g.itemId,
      category: g.category,
      quantity: qty,
      basePrice: g.basePrice,
      demandMultiplier: demand,
      isIllegal: g.isIllegal,
      isStolen: g.isStolen,
    };
  });
}

function createInitialJobs(day: number, sites: BlackMarketSite[]): CriminalJob[] {
  const targetA = sites[0]?.id ?? 'bm_outskirts';
  const targetB = sites[1]?.id ?? 'bm_cave';
  return [
    {
      id: `job_spice_${day}`,
      title: 'Kirim Rempah Selundupan',
      description: 'Serahkan 2 Smuggled Moon Spice ke jaringan penyelundup.',
      kind: 'smuggle_delivery',
      rewardGold: 185,
      rewardInfluence: 12,
      rewardRep: 14,
      costItem: 'smuggled_spice',
      costCount: 2,
      targetMarketId: targetA,
      dayPosted: day,
      completed: false,
    },
    {
      id: `job_intel_${day}`,
      title: 'Beli & Bagikan Intel Patroli',
      description: 'Kumpulkan laporan patroli kota (40g) untuk mengamankan rute malam.',
      kind: 'gather_intel',
      rewardGold: 115,
      rewardInfluence: 10,
      rewardRep: 10,
      goldCost: 40,
      targetMarketId: targetB,
      dayPosted: day,
      completed: false,
    },
    {
      id: `job_fang_${day}`,
      title: 'Pasok Material Langka',
      description: 'Sediakan 1 Shadow Beast Fang untuk pemesan gelap di perbatasan.',
      kind: 'rare_material',
      rewardGold: 220,
      rewardInfluence: 14,
      rewardRep: 16,
      costItem: 'shadow_fang',
      costCount: 1,
      targetMarketId: targetB,
      dayPosted: day,
      completed: false,
    },
  ];
}

export function createInitialBlackMarketState(
  worldWidth: number,
  worldHeight: number,
  seed: number,
  goblinTribes: GoblinTribe[] = [],
  landmarks: WorldLandmark[] = []
): BlackMarketState {
  const cx = Math.floor(worldWidth / 2);
  const cy = Math.floor(worldHeight / 2);
  const scale = Math.min(worldWidth, worldHeight) / 384;
  const rng = createRng(seed + 8821);

  const ruinsLm = landmarks.find((l) => l.kind === 'underground_dungeon' || l.kind === 'abandoned_castle');
  const caveLm = landmarks.find((l) => l.kind === 'cave' || l.kind === 'secret_sanctuary');
  const shadyTribe =
    goblinTribes.find((t) => t.id === 'tribe_deepgloam') ??
    goblinTribes.find((t) => t.id === 'tribe_redtusk') ??
    goblinTribes[0];

  // Only 5 sparse hidden markets across the whole world — NOT every region!
  const sites: BlackMarketSite[] = [
    {
      id: 'bm_outskirts',
      name: 'Gudang Bayangan Pinggir Kota',
      kind: 'town_outskirts',
      biome: 'forest',
      mapTx: clampTile(cx + 30 * scale + (rng() - 0.5) * 8, worldWidth),
      mapTy: clampTile(cy + 24 * scale + (rng() - 0.5) * 8, worldHeight),
      securityLevel: 2,
      guardCount: 2,
      discovered: true, // Rumor from outskirts allows immediate playable testing & discovery
      unlocked: true,
      heat: 14,
      raidedCooldownDays: 0,
      merchant: {
        id: 'merch_varn',
        name: 'Varn si Kelabu',
        title: 'Broker Pinggir Kota',
        species: 'human',
        trust: 10,
        gold: 950,
        met: false,
        hostile: false,
        fearfulOfGuards: false,
        hp: 120,
        maxHp: 120,
      },
      stock: generateRotatingStock('bm_outskirts', 1, seed, 2),
      lastRestockDay: 1,
      rumorHint: 'Di balik pohon tua sebelah tenggara Desa Elaria, lampu redup menyala tiap malam.',
    },
    {
      id: 'bm_cave',
      name: 'Gua Penyelundup Kelam',
      kind: 'hidden_cave',
      biome: 'cave',
      mapTx: caveLm ? clampTile(caveLm.tx + 6, worldWidth) : clampTile(cx - 46 * scale, worldWidth),
      mapTy: caveLm ? clampTile(caveLm.ty - 4, worldHeight) : clampTile(cy - 44 * scale, worldHeight),
      securityLevel: 2,
      guardCount: 2,
      discovered: false,
      unlocked: false,
      heat: 8,
      raidedCooldownDays: 0,
      merchant: {
        id: 'merch_sable',
        name: 'Sable',
        title: 'Penadah Gua',
        species: 'unknown',
        trust: 0,
        gold: 1100,
        met: false,
        hostile: false,
        fearfulOfGuards: false,
        hp: 140,
        maxHp: 140,
      },
      stock: generateRotatingStock('bm_cave', 1, seed + 17, 2),
      lastRestockDay: 1,
      rumorHint: 'Celah gua tersembunyi di barat laut menyimpan peti barang tanpa tanda bea.',
    },
    {
      id: 'bm_dungeon',
      name: 'Bilik Bawah Tanah Kuno',
      kind: 'dungeon',
      biome: 'ruins',
      mapTx: ruinsLm ? clampTile(ruinsLm.tx, worldWidth) : clampTile(cx + 76 * scale, worldWidth),
      mapTy: ruinsLm ? clampTile(ruinsLm.ty, worldHeight) : clampTile(cy - 68 * scale, worldHeight),
      securityLevel: 3,
      guardCount: 3,
      discovered: false,
      unlocked: false,
      heat: 4,
      raidedCooldownDays: 0,
      merchant: {
        id: 'merch_malakor',
        name: 'Malakor',
        title: 'Kurator Artefak Terlarang',
        species: 'dark_elf',
        trust: -5,
        gold: 1500,
        met: false,
        hostile: false,
        fearfulOfGuards: false,
        hp: 165,
        maxHp: 165,
      },
      stock: generateRotatingStock('bm_dungeon', 1, seed + 31, 3),
      lastRestockDay: 1,
      rumorHint: 'Reruntuhan kuno memiliki tangga tersembunyi ke pasar artefak terlarang.',
    },
    {
      id: 'bm_smuggler',
      name: 'Kamp Penyelundup Kabut',
      kind: 'smuggler_camp',
      biome: 'swamp',
      mapTx: clampTile(cx - 88 * scale, worldWidth),
      mapTy: clampTile(cy + 62 * scale, worldHeight),
      securityLevel: 1,
      guardCount: 2,
      discovered: false,
      unlocked: false,
      heat: 10,
      raidedCooldownDays: 0,
      merchant: {
        id: 'merch_nora',
        name: 'Kapten Nora',
        title: 'Penyelundup Rawa',
        species: 'human',
        trust: 5,
        gold: 880,
        met: false,
        hostile: false,
        fearfulOfGuards: false,
        hp: 130,
        maxHp: 130,
      },
      stock: generateRotatingStock('bm_smuggler', 1, seed + 53, 1),
      lastRestockDay: 1,
      rumorHint: 'Perahu kecil sering melintasi kabut rawa barat daya tanpa bendera kerajaan.',
    },
    {
      id: 'bm_goblin',
      name: shadyTribe ? `Pasar Gelap ${shadyTribe.name}` : 'Bazar Gelap Goblin',
      kind: 'goblin_territory',
      biome: shadyTribe?.biome ?? 'cave',
      mapTx: shadyTribe ? clampTile(shadyTribe.mapTx + 4, worldWidth) : clampTile(cx + 66 * scale, worldWidth),
      mapTy: shadyTribe ? clampTile(shadyTribe.mapTy + 3, worldHeight) : clampTile(cy - 50 * scale, worldHeight),
      linkedTribeId: shadyTribe?.id,
      securityLevel: 2,
      guardCount: 3,
      discovered: false,
      unlocked: false,
      heat: 6,
      raidedCooldownDays: 0,
      merchant: {
        id: 'merch_grizz',
        name: 'Grizz si Penadah',
        title: 'Pedagang Bayangan Goblin',
        species: 'goblin',
        trust: 0,
        gold: 780,
        met: false,
        hostile: false,
        fearfulOfGuards: false,
        hp: 125,
        maxHp: 125,
      },
      stock: generateRotatingStock('bm_goblin', 1, seed + 79, 2),
      lastRestockDay: 1,
      rumorHint: 'Beberapa Goblin diam-diam menukar barang jarahan dengan koin manusia.',
    },
  ];

  // Seed 2 initial adult captives from regional conflicts (strictly adult/elder, non-graphic)
  const captives: MarketCaptive[] = [
    {
      id: 'mcap_init_bandit_1',
      name: 'Bram',
      ageStage: 'adult',
      source: 'bandit_robbery',
      originFaction: 'settlement',
      originName: 'Greenfield',
      captorLabel: 'Kelompok Bandit Perbatasan',
      linkedMarketId: 'bm_outskirts',
      ransomGold: 110,
      blackMarketValue: 165,
      dayCaptured: 1,
      clueFound: true,
      status: 'held',
      familyNote: 'Keluarga pedagang di Greenfield mencari Bram (dewasa) yang hilang saat perjalanan.',
      mapTx: sites[0].mapTx,
      mapTy: sites[0].mapTy,
    },
    {
      id: 'mcap_init_war_1',
      name: 'Sera',
      ageStage: 'adult',
      source: 'kingdom_conflict',
      originFaction: 'high_elf',
      originName: 'Sylvanreach',
      captorLabel: 'Tentara Bayaran Perbatasan',
      linkedMarketId: 'bm_cave',
      ransomGold: 150,
      blackMarketValue: 220,
      dayCaptured: 1,
      clueFound: false,
      status: 'held',
      familyNote: 'Pengawal High Elf melaporkan Sera (dewasa) ditahan usai bentrokan perbatasan.',
      mapTx: sites[1].mapTx,
      mapTy: sites[1].mapTy,
    },
  ];

  const smugglerRoutes: CriminalTradeRoute[] = [
    {
      id: 'route_cave_north',
      name: 'Jalur Gua Utara',
      fromLabel: 'Desa Elaria',
      toLabel: 'Gua Penyelundup',
      controlled: false,
      unlockCost: 140,
      dailyIncome: 38,
      riskHeat: 6,
      mapTx: sites[1].mapTx,
      mapTy: sites[1].mapTy,
    },
    {
      id: 'route_swamp_mist',
      name: 'Jalur Rawa Kabut',
      fromLabel: 'Pinggir Kota',
      toLabel: 'Kamp Penyelundup',
      controlled: false,
      unlockCost: 220,
      dailyIncome: 60,
      riskHeat: 8,
      mapTx: sites[3].mapTx,
      mapTy: sites[3].mapTy,
    },
    {
      id: 'route_ruins_vault',
      name: 'Jalur Artefak Kuno',
      fromLabel: 'Kamp Rawa',
      toLabel: 'Bilik Bawah Tanah',
      controlled: false,
      unlockCost: 340,
      dailyIncome: 95,
      riskHeat: 11,
      mapTx: sites[2].mapTx,
      mapTy: sites[2].mapTy,
    },
  ];

  return {
    sites,
    captives,
    witnesses: [],
    network: {
      unlocked: true,
      reputation: 0,
      influence: 8,
      rank: 'Orang Luar',
      hostileToPlayer: false,
      hideoutLevel: 0,
      hideoutTx: clampTile(cx + 22 * scale, worldWidth),
      hideoutTy: clampTile(cy + 30 * scale, worldHeight),
      factionRelations: {
        village: -25,
        goblin: 18,
        dark_elf: 34,
        high_elf: -40,
        military: -55,
      },
      smugglerRoutes,
      jobs: createInitialJobs(1, sites),
      intelCount: 0,
    },
    bountyGold: 0,
    crimeHeat: 0,
    arrestsCount: 0,
    rumors: [
      'Penduduk berbisik tentang gudang misterius di tenggara pinggir desa.',
      'Keluarga pedagang mencari seorang dewasa yang hilang di jalan perbatasan.',
    ],
    lastDailySimDay: 1,
    lastInvestigationDay: 0,
  };
}

export function normalizeBlackMarketState(
  raw: Partial<BlackMarketState> | undefined,
  worldWidth: number,
  worldHeight: number,
  seed: number,
  goblinTribes: GoblinTribe[] = [],
  landmarks: WorldLandmark[] = []
): BlackMarketState {
  if (!raw || !Array.isArray(raw.sites) || raw.sites.length === 0 || !raw.network) {
    return createInitialBlackMarketState(worldWidth, worldHeight, seed, goblinTribes, landmarks);
  }
  const fallback = createInitialBlackMarketState(worldWidth, worldHeight, seed, goblinTribes, landmarks);
  return {
    sites: raw.sites.map((s, idx) => {
      const fb = fallback.sites[idx] ?? fallback.sites[0];
      const stock = Array.isArray(s.stock) ? s.stock.map((st) => ({ ...st })) : fb.stock.map((st) => ({ ...st }));
      if (idx === 0) {
        if (!stock.some((st) => st.itemId === 'restore_energy_block')) {
          const def = ILLEGAL_GOODS_CATALOG.find((g) => g.itemId === 'restore_energy_block');
          if (def) {
            stock.push({
              id: `${s.id}_legacy_restore_energy_block`,
              itemId: def.itemId,
              category: def.category,
              quantity: def.minQty,
              basePrice: def.basePrice,
              demandMultiplier: 1.0,
              isIllegal: def.isIllegal,
              isStolen: def.isStolen,
            });
          }
        }
      }
      const exoticIds: ItemId[] = ['exotic_chicken_seed', 'exotic_cow_seed', 'exotic_sheep_seed'];
      if (!stock.some((st) => exoticIds.includes(st.itemId))) {
        const pickId = exoticIds[idx % exoticIds.length];
        const exoDef = ILLEGAL_GOODS_CATALOG.find((g) => g.itemId === pickId);
        if (exoDef) {
          stock.push({
            id: `${s.id}_legacy_${pickId}`,
            itemId: exoDef.itemId,
            category: exoDef.category,
            quantity: exoDef.minQty,
            basePrice: exoDef.basePrice,
            demandMultiplier: 1.0,
            isIllegal: exoDef.isIllegal,
            isStolen: exoDef.isStolen,
          });
        }
      }
      return {
        ...fb,
        ...s,
        merchant: { ...fb.merchant, ...(s.merchant ?? {}) },
        stock,
      };
    }),
    // Strictly enforce adult-only invariant during migration too
    captives: Array.isArray(raw.captives)
      ? raw.captives
          .filter((c) => c && (c.ageStage === 'adult' || c.ageStage === 'elder'))
          .map((c) => ({ ...c }))
      : fallback.captives,
    witnesses: Array.isArray(raw.witnesses) ? raw.witnesses.map((w) => ({ ...w })) : [],
    network: {
      ...fallback.network,
      ...raw.network,
      factionRelations: {
        ...fallback.network.factionRelations,
        ...(raw.network.factionRelations ?? {}),
      },
      smugglerRoutes: Array.isArray(raw.network.smugglerRoutes)
        ? raw.network.smugglerRoutes.map((r) => ({ ...r }))
        : fallback.network.smugglerRoutes,
      jobs: Array.isArray(raw.network.jobs)
        ? raw.network.jobs.map((j) => ({ ...j }))
        : fallback.network.jobs,
    },
    bountyGold: Math.max(0, Number(raw.bountyGold) || 0),
    crimeHeat: clamp(Number(raw.crimeHeat) || 0, 0, 100),
    arrestsCount: Math.max(0, Number(raw.arrestsCount) || 0),
    rumors: Array.isArray(raw.rumors) ? raw.rumors.slice(0, 10) : fallback.rumors,
    lastDailySimDay: raw.lastDailySimDay ?? 1,
    lastInvestigationDay: raw.lastInvestigationDay ?? 0,
  };
}

/**
 * Dynamic pricing factoring: war conditions, village scarcity, active merchant count,
 * per-item demand, diplomatic relations, and player criminal reputation.
 */
export function computeDynamicMarketPrice(
  basePrice: number,
  demandMult: number,
  side: 'buy' | 'sell',
  ctx: {
    site: BlackMarketSite;
    bm: BlackMarketState;
    eco: EcosystemState;
    civ: CivilizationState;
    village: VillageState;
    isRareOrIllegal?: boolean;
  }
): BlackMarketPriceBreakdown {
  const { site, bm, eco, civ, village, isRareOrIllegal = true } = ctx;

  // War count: inter-settlement wars + active Goblin/Dark Elf raids
  const settlementWars = civ.settlements.filter((s) => s.diplomacy === 'at_war').length;
  const activeRaids =
    (eco.activeRaidTribeId ? 1 : 0) +
    (eco.elfCiv?.activeRaidSettlementId ? 1 : 0) +
    (eco.activeDragonDisasterId ? 1 : 0);
  const warMult = Math.round((1 + Math.min(0.45, settlementWars * 0.1 + activeRaids * 0.12)) * 100) / 100;

  // Resource scarcity in village
  const lowFood = village.food < 35 ? 0.14 : 0;
  const lowWood = village.wood < 30 ? 0.08 : 0;
  const lowStone = village.stone < 25 ? 0.06 : 0;
  const scarcityMult = Math.round((1 + lowFood + lowWood + lowStone) * 100) / 100;

  // Fewer open (non-raided) black markets = higher prices
  const openMarkets = bm.sites.filter((s) => s.raidedCooldownDays <= 0 && !s.merchant.hostile).length;
  const merchantMult = Math.round((openMarkets <= 2 ? 1.24 : openMarkets === 3 ? 1.12 : openMarkets === 4 ? 1.04 : 0.98) * 100) / 100;

  // Demand multiplier
  const clampedDemand = Math.round(clamp(demandMult, 0.7, 1.65) * 100) / 100;

  // Diplomacy multiplier (Goblin tribe relation or Dark Elf relation)
  let dipScore = 0;
  if (site.kind === 'goblin_territory' && site.linkedTribeId) {
    const tribe = eco.goblinTribes.find((t) => t.id === site.linkedTribeId);
    dipScore = tribe?.relationScore ?? 0;
  } else if (site.merchant.species === 'dark_elf') {
    dipScore = civ.reputations.darkElf ?? -40;
  } else {
    dipScore = bm.network.reputation;
  }
  const diplomacyMult = Math.round(clamp(1 - dipScore * 0.0022, 0.8, 1.28) * 100) / 100;

  // Player criminal network reputation & hideout bonus
  const netRep = bm.network.reputation;
  const hideoutDisc = bm.network.hideoutLevel * 0.04;
  const reputationMult =
    side === 'buy'
      ? Math.round(clamp(1 - netRep * 0.0025 - hideoutDisc, 0.72, 1.38) * 100) / 100
      : Math.round(clamp(0.58 + netRep * 0.0022 + hideoutDisc * 0.8 + (isRareOrIllegal ? 0.12 : 0), 0.42, 0.95) * 100) / 100;

  const rawPrice = basePrice * warMult * scarcityMult * merchantMult * clampedDemand * diplomacyMult * reputationMult;
  return {
    unitPrice: Math.max(5, Math.round(rawPrice)),
    warMult,
    scarcityMult,
    merchantMult,
    demandMult: clampedDemand,
    diplomacyMult,
    reputationMult,
  };
}

/**
 * Checks whether village/city guards are close enough to make a merchant freeze trade.
 */
export function updateMerchantGuardFear(
  bm: BlackMarketState,
  villagers: Villager[],
  tileSize: number
): void {
  const guards = villagers.filter((v) => v.profession === 'guard');
  for (let i = 0; i < bm.sites.length; i++) {
    const s = bm.sites[i];
    const sx = (s.mapTx + 0.5) * tileSize;
    const sy = (s.mapTy + 0.5) * tileSize;
    let scared = false;
    for (let g = 0; g < guards.length; g++) {
      const distTiles = Math.hypot(guards[g].x - sx, guards[g].y - sy) / tileSize;
      if (distTiles <= 14) {
        scared = true;
        break;
      }
    }
    s.merchant.fearfulOfGuards = scared;
  }
}

/**
 * Bridges existing Goblin & Dark Elf adult captives into the unified captive list
 * without duplicating or removing them from their original systems.
 */
export function syncCaptivesFromWorld(
  bm: BlackMarketState,
  eco: EcosystemState,
  villagers: Villager[]
): void {
  // 1. Bridge Goblin captives (only adult/elder)
  for (const gc of eco.captives) {
    if (gc.rescued) {
      const existing = bm.captives.find((c) => c.linkedEcoCaptiveId === gc.id);
      if (existing && existing.status === 'held') existing.status = 'freed';
      continue;
    }
    if (bm.captives.some((c) => c.linkedEcoCaptiveId === gc.id)) continue;
    const v = gc.villagerId ? villagers.find((x) => x.id === gc.villagerId) : undefined;
    if (v && !isEligibleAdultVictim(v) && v.lifeStage === 'child') continue;
    const tribe = eco.goblinTribes.find((t) => t.id === gc.tribeId);
    bm.captives.unshift({
      id: `mcap_gob_${gc.id}`,
      name: gc.villagerName,
      ageStage: v?.lifeStage === 'elder' ? 'elder' : 'adult',
      source: 'goblin_raid',
      originFaction: 'village',
      originName: gc.fromSettlement || 'Desa Elaria',
      captorLabel: tribe?.name ?? 'Suku Goblin',
      linkedVillagerId: gc.villagerId,
      linkedEcoCaptiveId: gc.id,
      linkedTribeId: gc.tribeId,
      linkedMarketId: 'bm_goblin',
      ransomGold: gc.ransomGold,
      blackMarketValue: Math.round(gc.ransomGold * 1.45),
      dayCaptured: gc.dayCaptured,
      clueFound: gc.clueFound,
      status: 'held',
      familyNote: gc.familyNote,
      mapTx: tribe?.mapTx ?? bm.sites[0].mapTx,
      mapTy: tribe?.mapTy ?? bm.sites[0].mapTy,
    });
  }

  // 2. Bridge Dark Elf captives (already strictly adult/elder)
  const elfCaps = eco.elfCiv?.captives ?? [];
  for (const ec of elfCaps) {
    if (ec.status === 'rescued_village' || ec.status === 'rescued_party') {
      const existing = bm.captives.find((c) => c.linkedElfCaptiveId === ec.id);
      if (existing && existing.status === 'held') existing.status = 'returned_family';
      continue;
    }
    if (bm.captives.some((c) => c.linkedElfCaptiveId === ec.id)) continue;
    const s = eco.elfCiv?.settlements.find((x) => x.id === ec.elfSettlementId);
    bm.captives.unshift({
      id: `mcap_elf_${ec.id}`,
      name: ec.villagerName,
      ageStage: ec.ageStage,
      source: 'village_war',
      originFaction: 'village',
      originName: ec.fromSettlement,
      captorLabel: s?.name ?? 'Dark Elf',
      linkedVillagerId: ec.villagerId,
      linkedElfCaptiveId: ec.id,
      linkedMarketId: 'bm_dungeon',
      ransomGold: ec.marketPrice,
      blackMarketValue: Math.round(ec.marketPrice * 1.25),
      dayCaptured: ec.dayCaptured,
      clueFound: ec.clueFound,
      status: 'held',
      familyNote: ec.familyNote,
      mapTx: s?.mapTx ?? bm.sites[2].mapTx,
      mapTy: s?.mapTy ?? bm.sites[2].mapTy,
    });
  }
}

export function createWitnessRecord(
  bm: BlackMarketState,
  opts: {
    crimeType: CrimeWitnessRecord['crimeType'];
    description: string;
    severity: number;
    bountyAmount: number;
    day: number;
    witnessChance: number;
  }
): CrimeWitnessRecord | null {
  // Hideout level reduces chance of being spotted
  const evasion = bm.network.hideoutLevel * 0.1;
  const effectiveChance = clamp(opts.witnessChance - evasion, 0.08, 0.96);
  if (Math.random() > effectiveChance) return null;

  const wName = WITNESS_NAMES[Math.floor(Math.random() * WITNESS_NAMES.length)];
  const rec: CrimeWitnessRecord = {
    id: `wit_${opts.day}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    crimeType: opts.crimeType,
    description: opts.description,
    witnessName: wName,
    severity: opts.severity,
    bountyAmount: opts.bountyAmount,
    reportTimer: 18 - opts.severity * 2 + bm.network.hideoutLevel * 3,
    reported: false,
    silenced: false,
    dayCommitted: opts.day,
  };
  bm.witnesses.unshift(rec);
  if (bm.witnesses.length > 18) bm.witnesses.length = 18;
  return rec;
}

/**
 * Steps active witness report timers (so crimes aren't instantly known worldwide!).
 * Returns witnesses who just finished reporting to city guards.
 */
export function stepCrimeWitnesses(
  bm: BlackMarketState,
  dt: number
): CrimeWitnessRecord[] {
  const newlyReported: CrimeWitnessRecord[] = [];
  for (let i = 0; i < bm.witnesses.length; i++) {
    const w = bm.witnesses[i];
    if (w.reported || w.silenced) continue;
    w.reportTimer -= dt;
    if (w.reportTimer <= 0) {
      w.reported = true;
      w.reportTimer = 0;
      bm.bountyGold += w.bountyAmount;
      bm.crimeHeat = clamp(bm.crimeHeat + w.severity * 12, 0, 100);
      bm.network.factionRelations.military = clamp(bm.network.factionRelations.military - w.severity * 8, -100, 100);
      bm.network.factionRelations.village = clamp(bm.network.factionRelations.village - w.severity * 5, -100, 100);
      newlyReported.push(w);
    }
  }
  return newlyReported;
}

export function adjustCriminalNetwork(
  bm: BlackMarketState,
  repDelta: number,
  influenceDelta: number
): void {
  bm.network.reputation = clamp(bm.network.reputation + repDelta, -100, 100);
  bm.network.influence = clamp(bm.network.influence + influenceDelta, 0, 100);
  bm.network.rank = computeCriminalRank(bm.network.reputation, bm.network.influence);
  bm.network.hostileToPlayer = bm.network.reputation <= -40;
}

export function advanceBlackMarketDay(
  bm: BlackMarketState,
  day: number,
  seed: number,
  eco: EcosystemState,
  civ: CivilizationState,
  villagers: Villager[],
  worldOpts?: { width: number; height: number; villageTx?: number; villageTy?: number }
): {
  routeIncome: number;
  hideoutIncome: number;
  restockedCount: number;
  raidedSiteName: string | null;
  raidedSiteId: string | null;
  respawnedSiteNames: string[];
  newCaptive: MarketCaptive | null;
  rumor: string | null;
} {
  let routeIncome = 0;
  let hideoutIncome = 0;
  let restockedCount = 0;
  let raidedSiteName: string | null = null;
  let raidedSiteId: string | null = null;
  const respawnedSiteNames: string[] = [];
  let newCaptive: MarketCaptive | null = null;
  let rumor: string | null = null;

  if (day <= bm.lastDailySimDay) {
    return { routeIncome, hideoutIncome, restockedCount, raidedSiteName, raidedSiteId, respawnedSiteNames, newCaptive, rumor };
  }
  bm.lastDailySimDay = day;

  const worldW = worldOpts?.width ?? 256;
  const worldH = worldOpts?.height ?? 256;
  const vCx = worldOpts?.villageTx ?? Math.floor(worldW / 2);
  const vCy = worldOpts?.villageTy ?? Math.floor(worldH / 2);

  // 1. Passive income from controlled smuggler trade routes & hideout
  for (const r of bm.network.smugglerRoutes) {
    if (r.controlled) {
      routeIncome += r.dailyIncome;
      bm.crimeHeat = clamp(bm.crimeHeat + Math.floor(r.riskHeat * 0.35), 0, 100);
    }
  }
  if (bm.network.hideoutLevel > 0) {
    hideoutIncome = bm.network.hideoutLevel * 20;
  }

  // 2. Stock rotation, heat cooling, raid cooldowns & random relocation respawn after >=1 day as ruins
  for (const s of bm.sites) {
    const isRuinedOrCleaning = s.siteStatus === 'ruined' || s.siteStatus === 'cleaning';
    if (isRuinedOrCleaning) {
      const targetRespawn = s.respawnDay ?? (s.ruinedDay !== undefined ? s.ruinedDay + 1 : day);
      if (day >= targetRespawn) {
        // Relocate to a new random spot away from old coordinates & village center
        let newTx = s.mapTx;
        let newTy = s.mapTy;
        for (let tries = 0; tries < 28; tries++) {
          const candTx = clampTile(14 + Math.floor(Math.random() * Math.max(20, worldW - 28)), worldW);
          const candTy = clampTile(14 + Math.floor(Math.random() * Math.max(20, worldH - 28)), worldH);
          const farFromOld = Math.hypot(candTx - s.mapTx, candTy - s.mapTy) >= 24;
          const farFromVillage = Math.hypot(candTx - vCx, candTy - vCy) >= 22;
          if (farFromOld && farFromVillage) {
            newTx = candTx;
            newTy = candTy;
            break;
          }
        }
        s.mapTx = newTx;
        s.mapTy = newTy;
        s.siteStatus = 'active';
        s.ruinHp = 100;
        s.cleanupProgress = 0;
        s.ruinedDay = undefined;
        s.respawnDay = undefined;
        s.lastRelocatedDay = day;
        s.raidedCooldownDays = 0;
        s.heat = 10;
        s.merchant.fearfulOfGuards = false;
        s.merchant.hostile = false;
        s.discovered = false;
        s.unlocked = false;
        const dirNs = newTy < vCy ? 'Utara' : 'Selatan';
        const dirEw = newTx < vCx ? 'Barat' : 'Timur';
        s.rumorHint = `${s.name} membangun ulang lapak rahasia baru di arah ${dirNs}-${dirEw} (${newTx}, ${newTy}).`;
        s.stock = generateRotatingStock(s.id, day, seed + newTx + newTy, s.securityLevel);
        s.lastRestockDay = day;
        respawnedSiteNames.push(s.name);
        rumor = `Rumor: ${s.name} kembali beroperasi di lokasi baru (${dirNs}-${dirEw})!`;
        continue;
      }
    }
    if (s.raidedCooldownDays > 0) {
      s.raidedCooldownDays = Math.max(0, s.raidedCooldownDays - 1);
    }
    s.heat = Math.max(0, s.heat - 4);
    s.merchant.gold = Math.min(2500, s.merchant.gold + 120);
    for (const st of s.stock) {
      st.demandMultiplier = Math.round((st.demandMultiplier + (1 - st.demandMultiplier) * 0.35) * 100) / 100;
    }
    if (day - s.lastRestockDay >= 2 && s.raidedCooldownDays <= 0 && (!s.siteStatus || s.siteStatus === 'active')) {
      s.stock = generateRotatingStock(s.id, day, seed + s.mapTx, s.securityLevel);
      s.lastRestockDay = day;
      restockedCount++;
    }
  }

  // 3. Faction investigation / Black Market raid risk -> demolishes site into ruins!
  if (day - bm.lastInvestigationDay >= 3) {
    const exposed = bm.sites.find(
      (s) =>
        s.discovered &&
        s.raidedCooldownDays <= 0 &&
        (!s.siteStatus || s.siteStatus === 'active') &&
        (s.heat >= 52 || bm.crimeHeat >= 60)
    );
    if (exposed && Math.random() < 0.45) {
      bm.lastInvestigationDay = day;
      const delayDays = 1 + (Math.random() < 0.45 ? 1 : 0);
      exposed.siteStatus = 'ruined';
      exposed.ruinHp = 0;
      exposed.cleanupProgress = 0;
      exposed.ruinedDay = day;
      exposed.respawnDay = day + delayDays;
      exposed.raidedCooldownDays = delayDays;
      exposed.heat = 12;
      exposed.merchant.fearfulOfGuards = true;
      raidedSiteName = exposed.name;
      raidedSiteId = exposed.id;
      rumor = `Prajurit Kekaisaran menggerebek & menghancurkan ${exposed.name} menjadi puing! Pasar akan pindah setelah ${delayDays} hari.`;
    }
  }

  // 4. Refresh criminal jobs every 2 days
  if (bm.network.jobs.every((j) => j.completed) || day % 2 === 1) {
    bm.network.jobs = createInitialJobs(day, bm.sites);
  }

  // 5. Cool down overall crime heat slowly
  bm.crimeHeat = Math.max(0, bm.crimeHeat - 6);

  // 6. Sync Goblin/Dark Elf adult captives & periodically generate conflict captives
  syncCaptivesFromWorld(bm, eco, villagers);
  const heldCount = bm.captives.filter((c) => c.status === 'held' || c.status === 'escorting').length;
  if (heldCount < 5 && Math.random() < 0.38) {
    const sources: UnifiedCaptiveSource[] = ['bandit_robbery', 'village_war', 'kingdom_conflict', 'world_event'];
    const src = sources[Math.floor(Math.random() * sources.length)];
    const name = ADULT_CAPTIVE_NAMES[Math.floor(Math.random() * ADULT_CAPTIVE_NAMES.length)];
    const market = bm.sites[Math.floor(Math.random() * bm.sites.length)];
    const hasWar = civ.settlements.some((s) => s.diplomacy === 'at_war');
    const chosenSource: UnifiedCaptiveSource = hasWar && Math.random() < 0.5 ? 'kingdom_conflict' : src;
    const labelMap: Record<UnifiedCaptiveSource, { captor: string; note: string; origin: MarketCaptive['originFaction']; originName: string }> = {
      goblin_raid: { captor: 'Penyerbu Goblin', note: `${name} (dewasa) ditawan saat penyerbuan Goblin.`, origin: 'village', originName: 'Desa Elaria' },
      village_war: { captor: 'Faksi Musuh Desa', note: `${name} (dewasa) ditahan akibat perang antar-desa.`, origin: 'settlement', originName: 'Greenfield' },
      kingdom_conflict: { captor: 'Pasukan Perbatasan', note: `${name} (dewasa) menjadi tawanan konflik antar-kerajaan.`, origin: 'kingdom', originName: 'Perbatasan Elaria' },
      bandit_robbery: { captor: 'Kawanan Bandit', note: `${name} (dewasa) diculik perampok jalanan; keluarganya menawarkan hadiah.`, origin: 'traveler', originName: 'Jalur Dagang' },
      world_event: { captor: 'Sindikat Kuno', note: `${name} (dewasa) ditahan usai peristiwa dunia misterius.`, origin: 'settlement', originName: 'Ironhold' },
    };
    const info = labelMap[chosenSource];
    newCaptive = {
      id: `mcap_${day}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      name,
      ageStage: Math.random() < 0.2 ? 'elder' : 'adult',
      source: chosenSource,
      originFaction: info.origin,
      originName: info.originName,
      captorLabel: info.captor,
      linkedMarketId: market.id,
      ransomGold: 95 + day * 8 + Math.floor(Math.random() * 45),
      blackMarketValue: 145 + day * 10 + Math.floor(Math.random() * 60),
      dayCaptured: day,
      clueFound: Math.random() < 0.55,
      status: 'held',
      familyNote: info.note,
      mapTx: market.mapTx,
      mapTy: market.mapTy,
    };
    bm.captives.unshift(newCaptive);
    rumor = `Rumor baru: ${name} (${newCaptive.ageStage === 'elder' ? 'tetua' : 'dewasa'}) ditawan oleh ${info.captor}.`;
  }

  // 7. Ambient rumors about undiscovered black markets
  if (!rumor) {
    const hidden = bm.sites.find((s) => !s.discovered);
    if (hidden) {
      rumor = hidden.rumorHint;
    } else if (heldCount > 0) {
      rumor = `Keluarga korban mencari ${heldCount} tawanan dewasa yang belum kembali.`;
    }
  }
  if (rumor) {
    bm.rumors.unshift(rumor);
    if (bm.rumors.length > 8) bm.rumors.length = 8;
  }

  return { routeIncome, hideoutIncome, restockedCount, raidedSiteName, raidedSiteId, respawnedSiteNames, newCaptive, rumor };
}

export function getItemSellBasePrice(itemId: ItemId): number {
  const def = ITEMS[itemId];
  return def ? Math.max(8, def.sellPrice) : 10;
}
