import { ITEMS, TILE_SIZE } from './constants';
import { getCachedElfLayout } from './elfCivilization';
import { getCachedImperialLayout } from './empire';
import { getCachedGoblinLayout } from './goblinVillage';
import { computeLivingTradePrice, isHeroAuraActive } from './livingWorld';
import { getVillageTradeTrend } from './capitalEconomy';
import { getWorldNpcRealismLine } from './worldRealism';
import type {
  ActiveWorldNpcSnapshot,
  CivilizationState,
  ElfCivilizationState,
  EmpireState,
  FactionId,
  GoblinTribe,
  InteriorCulture,
  InteriorSocialTier,
  ItemId,
  LivingWorldState,
  NpcQuestState,
  RoadMerchantArchetype,
  Season,
  SettlementNpcEntity,
  VillagerShopEntry,
  WeatherType,
  WorldNpcRole,
} from './types';

export const FACTION_LABELS: Record<FactionId, string> = {
  village: 'Villager (Desa)',
  high_elf: 'High Elf',
  dark_elf: 'Dark Elf',
  goblin: 'Goblin',
  empire: 'Kekaisaran Aurelia',
  kingdom_crestfall: 'Kerajaan Crestfall',
  kingdom_silvervale: 'Kadipaten Silvervale',
};

/**
 * Only specific professions & traders can open shops.
 * Children, ordinary citizens, guards, soldiers, nobles, priests, monarchs, thieves CANNOT trade!
 */
export const TRADABLE_WORLD_ROLES = new Set<WorldNpcRole>([
  'merchant',
  'wandering_trader',
  'blacksmith',
  'weaponsmith',
  'farmer',
  'hunter',
  'food_seller',
  'cook',
  'alchemist',
  'fisherman',
  'artisan',
  'woodcutter',
  'goblin_trader',
  'elf_mage',
  'elf_archer',
  'elf_ranger',
]);

export function isTradableWorldRole(role: WorldNpcRole): boolean {
  return TRADABLE_WORLD_ROLES.has(role);
}

/** Profession-specific base inventory pools */
export const ROLE_STOCK_POOLS: Partial<Record<WorldNpcRole, ItemId[]>> = {
  merchant: ['rope', 'torch_kit', 'lamp_kit', 'berry_juice', 'honey', 'medicinal_herb', 'healing_potion', 'corn_bread'],
  wandering_trader: ['desert_spice', 'smuggled_silk', 'sea_salt', 'pearl', 'rare_mineral', 'black_lotus_elixir', 'dungeon_map', 'torch_kit'],
  blacksmith: ['iron_ingot', 'iron_axe', 'iron_pickaxe', 'iron_hoe', 'stone_axe', 'stone_pickaxe', 'coal', 'iron_ore'],
  weaponsmith: ['wooden_sword', 'stone_sword', 'iron_sword', 'steel_shield', 'hunters_bow', 'leather_armor', 'iron_armor'],
  farmer: ['wheat', 'carrot', 'potato', 'tomato', 'strawberry', 'corn', 'wheat_seed', 'carrot_seed', 'potato_seed', 'fertilizer'],
  hunter: ['raw_meat', 'leather', 'bone', 'hunters_bow', 'shadow_fang', 'torch_kit'],
  food_seller: ['corn_bread', 'vegetable_soup', 'cooked_meat', 'cooked_fish', 'berry_juice', 'apple', 'honey', 'sea_soup'],
  cook: ['vegetable_soup', 'cooked_fish', 'cooked_meat', 'corn_bread', 'berry_juice', 'sea_soup'],
  alchemist: ['healing_potion', 'tonic', 'medicinal_herb', 'rare_mushroom', 'alchemy_reagent', 'toxic_plant', 'black_lotus_elixir'],
  fisherman: ['raw_fish', 'rare_fish', 'kelp', 'shell', 'coral', 'pearl', 'sea_salt', 'fishing_rod'],
  artisan: ['wood_plank', 'rope', 'rowboat_kit', 'lamp_kit', 'torch_kit', 'stone'],
  woodcutter: ['wood', 'wood_plank', 'wood_stick', 'sunken_wood', 'fiber'],
  goblin_trader: ['smuggled_spice', 'iron_ore', 'copper_ore', 'coal', 'stone', 'bone', 'toxic_plant', 'shadow_dagger'],
  elf_archer: ['hunters_bow', 'wood_stick', 'leather', 'medicinal_herb', 'strawberry'],
  elf_mage: ['crystal', 'spirit_essence', 'alchemy_reagent', 'tonic', 'healing_potion', 'rare_mushroom', 'crystal_blade'],
  elf_ranger: ['medicinal_herb', 'mushroom', 'apple', 'honey', 'rope', 'hunters_bow', 'wood'],
};

/** Cultural / racial specialty items added on top of profession pools */
export const FACTION_SPECIALTY_ITEMS: Record<FactionId, ItemId[]> = {
  village: ['wheat', 'carrot', 'corn_bread', 'vegetable_soup', 'honey', 'livestock_produce'],
  high_elf: ['crystal', 'crystal_armor', 'crystal_blade', 'medicinal_herb', 'spirit_essence', 'rare_mushroom'],
  dark_elf: ['shadow_dagger', 'shadow_charm', 'smuggled_silk', 'black_lotus_elixir', 'forbidden_tome', 'toxic_plant'],
  goblin: ['smuggled_spice', 'copper_ore', 'iron_ore', 'coal', 'bone', 'shadow_fang'],
  empire: ['iron_sword', 'steel_shield', 'iron_armor', 'desert_spice', 'gold_ore', 'lamp_kit'],
  kingdom_crestfall: ['iron_sword', 'steel_shield', 'iron_armor', 'iron_ingot'],
  kingdom_silvervale: ['smuggled_silk', 'healing_potion', 'honey', 'pearl', 'sea_salt'],
};

export function isSpecialtyItemForFaction(item: ItemId, faction: FactionId): boolean {
  return FACTION_SPECIALTY_ITEMS[faction]?.includes(item) ?? false;
}

export const ROAD_MERCHANT_TITLES: Record<RoadMerchantArchetype, string> = {
  forest_herbs: 'Pedagang Hasil Hutan',
  mine_tools: 'Pedagang Alat & Tambang',
  village_food: 'Pedagang Bekal Desa',
  desert_caravan: 'Kafilah Rempah',
  winter_supply: 'Pedagang Musim Dingin',
};

export const ROAD_MERCHANT_POOLS: Record<RoadMerchantArchetype, ItemId[]> = {
  forest_herbs: ['medicinal_herb', 'mushroom', 'rare_mushroom', 'healing_potion', 'honey', 'wood', 'berry_juice', 'swamp_moss'],
  mine_tools: ['iron_pickaxe', 'iron_axe', 'repair_shovel', 'road_repair_kit', 'iron_ingot', 'coal', 'stone', 'torch_kit'],
  village_food: ['corn_bread', 'vegetable_soup', 'cooked_meat', 'cooked_fish', 'apple', 'wheat', 'rope', 'lamp_kit'],
  desert_caravan: ['desert_spice', 'smuggled_silk', 'sea_salt', 'pearl', 'sandstone', 'tonic', 'torch_kit', 'rowboat_kit'],
  winter_supply: ['vegetable_soup', 'cooked_meat', 'coal', 'torch_kit', 'lamp_kit', 'leather', 'healing_potion', 'iron_ingot'],
};

export function generateNpcShopStock(npc: SettlementNpcEntity, day: number): VillagerShopEntry[] {
  if (!isTradableWorldRole(npc.role)) return [];
  const basePool =
    npc.isRoadMerchant && npc.roadMerchantArchetype
      ? ROAD_MERCHANT_POOLS[npc.roadMerchantArchetype]
      : ROLE_STOCK_POOLS[npc.role] ?? [];
  const facSpecial = npc.isRoadMerchant ? [] : FACTION_SPECIALTY_ITEMS[npc.faction] ?? [];

  // Combine profession items + 2 faction specialties (deduplicated)
  const picked = new Set<ItemId>();
  for (const id of basePool) {
    if (ITEMS[id]) picked.add(id);
  }
  const facOffset = (npc.name.charCodeAt(0) + day) % Math.max(1, facSpecial.length);
  for (let i = 0; i < Math.min(2, facSpecial.length); i++) {
    const sp = facSpecial[(facOffset + i) % facSpecial.length];
    if (ITEMS[sp]) picked.add(sp);
  }

  // Deterministic supply variation per day + NPC
  const stock: VillagerShopEntry[] = [];
  let idx = 0;
  for (const item of picked) {
    const def = ITEMS[item];
    if (!def) continue;
    const basePrice = def.buyPrice ?? Math.max(8, Math.round(def.sellPrice * 1.95));
    const rarityCap =
      def.rarity === 'epic' ? 1 : def.rarity === 'rare' ? 2 : def.category === 'seeds' ? 12 : 6;
    const jitter = ((day * 7 + npc.name.charCodeAt(0) + idx * 3) % 3);
    const count = Math.max(1, rarityCap - (def.rarity === 'common' ? jitter % 2 : 0));
    stock.push({ item, count, basePrice });
    idx++;
  }
  return stock;
}

export function ensureNpcShopAndMemory(npc: SettlementNpcEntity, day: number): void {
  if (!npc.memory) {
    npc.memory = {
      timesTalked: 0,
      tradesDone: 0,
      helpedCount: 0,
      giftsReceived: 0,
    };
  }
  if (typeof npc.friendship !== 'number') npc.friendship = 10;
  if (!npc.personality) {
    const all = ['friendly', 'greedy', 'cautious', 'brave', 'lazy', 'curious'] as const;
    npc.personality = all[(npc.name.charCodeAt(0) + npc.age) % all.length];
  }
  if (isTradableWorldRole(npc.role) && (!npc.shopStock || npc.shopStock.length === 0 || (npc.restockDay ?? 0) < day)) {
    npc.shopStock = generateNpcShopStock(npc, day);
    npc.restockDay = day;
  }
  if (npc.activeQuest === undefined && npc.lifeStage !== 'child') {
    npc.activeQuest = generateNpcQuest(npc);
  }
}

export function generateNpcQuest(npc: SettlementNpcEntity): NpcQuestState | null {
  if (npc.lifeStage === 'child') return null;
  const h = (npc.name.charCodeAt(0) + npc.id.length) % 3;
  switch (npc.role) {
    case 'farmer':
      return {
        id: `q_${npc.id}_1`,
        title: 'Pasokan Panen',
        desc: 'Bawakan 4 Kayu untuk memperbaiki pagar ladang.',
        itemId: 'wood',
        needed: 4,
        rewardGold: 45,
        rewardRep: 8,
        accepted: false,
        done: false,
      };
    case 'blacksmith':
    case 'weaponsmith':
      return {
        id: `q_${npc.id}_1`,
        title: 'Bijih untuk Tungku',
        desc: 'Kumpulkan 3 Iron Ore untuk menempa senjata.',
        itemId: 'iron_ore',
        needed: 3,
        rewardGold: 70,
        rewardRep: 10,
        accepted: false,
        done: false,
      };
    case 'alchemist':
    case 'elf_mage':
      return {
        id: `q_${npc.id}_1`,
        title: 'Bahan Ramuan Langka',
        desc: 'Bawakan 2 Medicinal Herb segar.',
        itemId: 'medicinal_herb',
        needed: 2,
        rewardGold: 65,
        rewardRep: 10,
        accepted: false,
        done: false,
      };
    case 'hunter':
    case 'elf_ranger':
      return {
        id: `q_${npc.id}_1`,
        title: 'Perbekalan Berburu',
        desc: 'Bawakan 2 Rope untuk memasang perangkap hutan.',
        itemId: 'rope',
        needed: 2,
        rewardGold: 55,
        rewardRep: 8,
        accepted: false,
        done: false,
      };
    case 'food_seller':
    case 'cook':
      return {
        id: `q_${npc.id}_1`,
        title: 'Bahan Masakan',
        desc: 'Bawakan 4 Berry untuk membuat jus dan kue desa.',
        itemId: 'berry',
        needed: 4,
        rewardGold: 40,
        rewardRep: 7,
        accepted: false,
        done: false,
      };
    case 'guard':
    case 'soldier':
    case 'elf_archer':
    case 'goblin_warrior':
      return {
        id: `q_${npc.id}_1`,
        title: 'Persediaan Jaga Malam',
        desc: 'Bawakan 2 Cooked Meat untuk penjaga pos malam.',
        itemId: 'cooked_meat',
        needed: 2,
        rewardGold: 60,
        rewardRep: 12,
        accepted: false,
        done: false,
      };
    case 'goblin_trader':
      return {
        id: `q_${npc.id}_1`,
        title: 'Barter Batu & Besi',
        desc: 'Bawakan 4 Stone untuk memperkuat tambang Goblin.',
        itemId: 'stone',
        needed: 4,
        rewardGold: 55,
        rewardRep: 10,
        accepted: false,
        done: false,
      };
    default:
      if (h === 0) {
        return {
          id: `q_${npc.id}_1`,
          title: 'Bantuan Penerangan',
          desc: 'Bawakan 3 Wood untuk membuat obor lingkungan.',
          itemId: 'wood',
          needed: 3,
          rewardGold: 38,
          rewardRep: 6,
          accepted: false,
          done: false,
        };
      }
      return null;
  }
}

export function getNpcDiplomacyRelation(
  npc: SettlementNpcEntity,
  lw: LivingWorldState | undefined,
  empire: EmpireState | undefined,
  elfCiv: ElfCivilizationState | undefined,
  goblinTribes: GoblinTribe[]
): number {
  if (npc.faction === 'empire' && empire) return empire.empireRelation;
  if (npc.faction === 'goblin') {
    const tribe = goblinTribes.find((t) => t.id === npc.settlementId);
    if (tribe) return tribe.relationScore;
  }
  if ((npc.faction === 'high_elf' || npc.faction === 'dark_elf') && elfCiv) {
    const s = elfCiv.settlements.find((x) => x.id === npc.settlementId);
    if (s) return s.relationScore;
  }
  const fac = lw?.factions.find((f) => f.id === npc.faction);
  return fac?.playerRelation ?? 0;
}

export function getNpcTradeLockReason(
  npc: SettlementNpcEntity,
  diplomacyRel: number
): string | null {
  if (!isTradableWorldRole(npc.role)) {
    return 'NPC ini bukan pedagang. Profesi mereka tidak melayani jual beli.';
  }
  if (npc.disposition === 'aggressive' && diplomacyRel < -20) {
    return 'Goblin ini bersikap agresif! Tingkatkan hubungan suku dulu.';
  }
  if (diplomacyRel <= -45) {
    return 'Hubungan diplomatik terlalu bermusuhan untuk berdagang.';
  }
  if (npc.activity === 'sleeping') {
    return 'Sedang tidur malam. Kembali saat pagi hari!';
  }
  if (npc.activity === 'fleeing' || npc.activity === 'defending') {
    return 'Sedang dalam keadaan bahaya!';
  }
  return null;
}

export function computeWorldNpcPrices(
  npc: SettlementNpcEntity,
  itemId: ItemId,
  basePrice: number,
  stockCount: number,
  ctx: {
    lw: LivingWorldState | undefined;
    empire: EmpireState | undefined;
    diplomacyRel: number;
    day: number;
    season: Season;
  }
): {
  buyPrice: number;
  sellPrice: number;
  discountPct: number;
  trend: ReturnType<typeof getVillageTradeTrend>;
} {
  const combinedRel = Math.max(-100, Math.min(100, (ctx.diplomacyRel + (npc.friendship ?? 0)) * 0.6));
  const econScore =
    npc.faction === 'empire'
      ? 80
      : npc.faction === 'high_elf'
        ? 78
        : npc.faction === 'goblin'
          ? 45
          : 64;
  const heroAura = isHeroAuraActive(ctx.lw, ctx.day);
  const hasTradeIntel = Boolean(ctx.lw?.readDocuments.includes('doc_trade_intel'));
  const warActive = Boolean((ctx.empire?.politics.activeWars.length ?? 0) > 0);
  const trend = getVillageTradeTrend(ctx.empire, npc.settlementId, itemId, ctx.season);
  const seasonDemand = warActive ? Math.max(1.1, trend.buyMult * 1.06) : trend.buyMult;
  const sellDemand = warActive ? Math.max(1.05, trend.sellMult * 1.04) : trend.sellMult;

  const personalityMod =
    npc.personality === 'greedy' ? 1.1 : npc.personality === 'friendly' ? 0.94 : 1.0;
  const grudgeMod = (npc.grudgeAgainstPlayer ?? 0) >= 40 ? 1.2 : (npc.grudgeAgainstPlayer ?? 0) >= 20 ? 1.08 : 1.0;

  const buyRaw = computeLivingTradePrice(itemId, {
    basePrice: Math.round(basePrice * personalityMod * grudgeMod),
    merchantRelation: combinedRel,
    economyScore: econScore,
    stockCount,
    demandMultiplier: seasonDemand,
    heroAura,
    hasTradeIntel,
    isBuying: true,
  });

  const sellRaw = computeLivingTradePrice(itemId, {
    merchantRelation: combinedRel,
    economyScore: econScore,
    stockCount,
    demandMultiplier: sellDemand,
    heroAura,
    hasTradeIntel,
    isBuying: false,
  });

  const discountPct = Math.round(
    (combinedRel * 0.25) + (heroAura ? 12 : 0) + (hasTradeIntel ? 7 : 0) + (npc.personality === 'friendly' ? 6 : 0) - (npc.personality === 'greedy' ? 10 : 0)
  );

  return {
    buyPrice: Math.max(3, buyRaw),
    sellPrice: Math.max(2, Math.min(buyRaw - 1, sellRaw)),
    discountPct,
    trend,
  };
}

export function buildNpcGreeting(
  npc: SettlementNpcEntity,
  opts: {
    diplomacyRel: number;
    hour: number;
    weather: WeatherType;
    hasWar: boolean;
  }
): string {
  const mem = npc.memory;
  if (mem?.witnessedTrespass) {
    return 'Hei! Aku ingat kamu masuk ke rumahku tanpa izin. Bersikaplah sopan!';
  }
  if (mem?.witnessedCrime) {
    return 'Aku pernah melihat ulah mencurigakan darimu. Penjaga sedang mengawasi.';
  }
  const realismLine = getWorldNpcRealismLine(npc, undefined);
  if ((npc.grudgeAgainstPlayer ?? 0) >= 40 && realismLine) {
    return realismLine;
  }
  if (npc.supplyRunItem && realismLine) {
    return realismLine;
  }
  if (opts.diplomacyRel <= -45) {
    return npc.faction === 'goblin'
      ? 'Grrr! Manusia tak diundang. Pergi sebelum kami menyerang!'
      : 'Kau tidak diterima di wilayah kami saat hubungan kita memburuk.';
  }
  if (npc.activity === 'sleeping') {
    return 'Zzz... Sudah malam, mari bicara besok pagi saja.';
  }
  if (opts.hasWar && (npc.role === 'guard' || npc.role === 'soldier' || npc.role === 'goblin_warrior')) {
    return 'Situasi perang memanas! Kami berpatroli penuh dan menyalakan obor setiap malam.';
  }
  if (opts.weather === 'rain' || opts.weather === 'storm') {
    return 'Hujannya deras sekali! Sebaiknya berteduh di dalam rumah sampai reda.';
  }
  if (mem && mem.tradesDone >= 3) {
    return `Senang bertemu pelanggan setia seperti dirimu! Aku beri harga spesial untuk sahabat.`;
  }
  if (mem && mem.helpedCount > 0) {
    return `Terima kasih sudah membantuku sebelumnya! Ada yang bisa kubantu lagi hari ini?`;
  }
  if (opts.hour >= 18 || opts.hour < 5) {
    return npc.carryingTorch
      ? 'Malam sudah tiba, untung oborku menyala. Tetap waspada di jalan!'
      : 'Lampuku sudah menyala di rumah. Silakan mampir sebentar.';
  }
  switch (npc.faction) {
    case 'high_elf':
      return 'Cahaya bintang memberkatimu, pengelana. Perdagangan damai selalu terbuka di sini.';
    case 'dark_elf':
      return 'Jangan buang waktuku. Barang bayangan kami bernilai tinggi bagi yang berani.';
    case 'goblin':
      return npc.disposition === 'friendly'
        ? 'Kawan baik! Mau tukar barang tambang dan rempah Goblin?'
        : 'Hmm... jangan buat keributan kalau mau tetap aman di sini.';
    case 'empire':
      return 'Salam dari Kekaisaran Aurelia! Pastikan kau mematuhi hukum dan pajak provinsi.';
    default:
      return `Halo pengelana! Hari yang baik di desa kami.`;
  }
}

export function buildActiveWorldNpcSnapshot(
  npc: SettlementNpcEntity,
  ctx: {
    roleLabel: string;
    settlementName: string;
    familyNames: string[];
    lw: LivingWorldState | undefined;
    empire: EmpireState | undefined;
    elfCiv: ElfCivilizationState | undefined;
    goblinTribes: GoblinTribe[];
    day: number;
    minute: number;
    season: Season;
    weather: WeatherType;
  }
): ActiveWorldNpcSnapshot {
  ensureNpcShopAndMemory(npc, ctx.day);
  const diplomacyRelation = getNpcDiplomacyRelation(
    npc,
    ctx.lw,
    ctx.empire,
    ctx.elfCiv,
    ctx.goblinTribes
  );
  const tradeLockReason = getNpcTradeLockReason(npc, diplomacyRelation);
  const canTrade = tradeLockReason === null && isTradableWorldRole(npc.role);
  const hour = Math.floor((((ctx.minute % 1440) + 1440) % 1440) / 60);
  const hasWar = Boolean((ctx.empire?.politics.activeWars.length ?? 0) > 0);
  const greeting = buildNpcGreeting(npc, {
    diplomacyRel: diplomacyRelation,
    hour,
    weather: ctx.weather,
    hasWar,
  });

  let avgDiscount = 0;
  let marketTrend: ActiveWorldNpcSnapshot['marketTrend'];
  const shopEntries = (npc.shopStock ?? []).map((entry) => {
    const p = computeWorldNpcPrices(npc, entry.item, entry.basePrice, entry.count, {
      lw: ctx.lw,
      empire: ctx.empire,
      diplomacyRel: diplomacyRelation,
      day: ctx.day,
      season: ctx.season,
    });
    avgDiscount = p.discountPct;
    if (!marketTrend) {
      marketTrend = {
        trend: p.trend.trend,
        deltaPct: p.trend.deltaPct,
        routeStatus: p.trend.routeStatus,
        reason: p.trend.reason,
      };
    }
    return {
      item: entry.item,
      count: Math.max(0, Math.min(entry.count, p.trend.stockCap)),
      buyPrice: p.buyPrice,
      sellPrice: p.sellPrice,
      isSpecialty: isSpecialtyItemForFaction(entry.item, npc.faction),
      trend: p.trend.trend,
      deltaPct: p.trend.deltaPct,
      routeStatus: p.trend.routeStatus,
      trendReason: p.trend.reason,
    };
  });
  if (!marketTrend) {
    const fallbackTrend = getVillageTradeTrend(ctx.empire, npc.settlementId, 'apple', ctx.season);
    marketTrend = {
      trend: fallbackTrend.trend,
      deltaPct: fallbackTrend.deltaPct,
      routeStatus: fallbackTrend.routeStatus,
      reason: fallbackTrend.reason,
    };
  }

  const isForeignSettlement = npc.settlementKind !== 'player_village';
  const isProtectedRole =
    npc.role === 'child' ||
    npc.lifeStage === 'child' ||
    npc.role === 'emperor' ||
    npc.role === 'monarch' ||
    npc.role === 'village_chief';
  let slaveLockReason: string | null = null;
  if (!isForeignSettlement) {
    slaveLockReason = 'Gunakan Segel Perbudakan di menu Warga untuk desa asal.';
  } else if (npc.lifeStage === 'child' || npc.role === 'child') {
    slaveLockReason = 'Anak tidak dapat diperbudak.';
  } else if (isProtectedRole) {
    slaveLockReason = 'Pemimpin kerajaan/desa tidak dapat dibeli.';
  }
  const rolePriceBonus =
    npc.role === 'guard' || npc.role === 'soldier' || npc.role === 'goblin_warrior' || npc.role === 'elf_archer'
      ? 65
      : npc.role === 'blacksmith' || npc.role === 'merchant' || npc.role === 'alchemist'
        ? 45
        : npc.role === 'farmer' || npc.role === 'woodcutter' || npc.role === 'artisan'
          ? 20
          : 30;
  const diploAdj = diplomacyRelation < -25 ? 35 : diplomacyRelation > 40 ? -15 : 0;
  const slaveBuyPrice = Math.max(95, 115 + rolePriceBonus + diploAdj);
  const canBuyAsSlave = slaveLockReason === null;

  return {
    npc: { ...npc, shopStock: npc.shopStock ? npc.shopStock.map((s) => ({ ...s })) : undefined },
    roleLabel: ctx.roleLabel,
    factionLabel: FACTION_LABELS[npc.faction],
    settlementName: ctx.settlementName,
    canTrade,
    tradeLockReason,
    diplomacyRelation,
    discountPct: avgDiscount,
    greeting,
    familyNames: ctx.familyNames,
    shopEntries,
    marketTrend,
    canBuyAsSlave,
    slaveBuyPrice,
    slaveLockReason,
  };
}

export interface WorldDoorDescriptor {
  id: string;
  label: string;
  doorX: number;
  doorY: number;
  exitX: number;
  exitY: number;
  outdoorTx: number;
  outdoorTy: number;
  culture: InteriorCulture;
  socialTier: InteriorSocialTier;
  faction: FactionId;
  settlementId: string;
  houseType: string;
  ownerName: string;
  isRestricted: boolean;
  permanentLight: boolean;
}

const ENTERABLE_IMPERIAL_KINDS = new Set([
  'palace',
  'government_hall',
  'noble_mansion',
  'courthouse',
  'barracks',
  'prison',
  'house_common',
  'house_desert',
  'house_mountain',
  'house_port',
  'house_swamp',
  'warehouse',
  'keep_fortress',
  'keep_trade',
  'keep_port',
  'keep_desert',
  'keep_mountain',
  'keep_swamp',
  'sanctuary',
]);

/**
 * Returns enterable doors for ALL visible houses/buildings in every distant civilization:
 * Distant Villages, Small Kingdoms, High/Dark Elf Settlements, Goblin Tribes, and Imperial Cities.
 * Fast spatial culling ensures zero overhead when far from a settlement.
 */
export function findNearbyCivilizationDoor(
  px: number,
  py: number,
  civ: CivilizationState,
  lw: LivingWorldState | undefined,
  elfCiv: ElfCivilizationState | undefined,
  goblinTribes: GoblinTribe[],
  empire: EmpireState | undefined,
  maxDist = 48
): WorldDoorDescriptor | null {
  let best: WorldDoorDescriptor | null = null;
  let bestD = maxDist;

  const check = (d: WorldDoorDescriptor) => {
    const dist = Math.hypot(d.doorX - px, d.doorY - py);
    if (dist < bestD) {
      bestD = dist;
      best = d;
    }
  };

  // 1. Distant human villages (matches drawDistantSettlementBuildings offsets!)
  for (let i = 0; i < civ.settlements.length; i++) {
    const s = civ.settlements[i];
    if (s.specialty === 'goblin') continue;
    const cx = Math.round((s.mapTx + 0.5) * TILE_SIZE);
    const cy = Math.round((s.mapTy + 0.5) * TILE_SIZE);
    if (Math.abs(px - cx) > 220 || Math.abs(py - cy) > 200) continue;
    const houses = [
      { key: 'hall', hx: 0, hy: -58, label: `Balai ${s.name}`, tier: 'merchant' as const, perm: true, restrict: false },
      { key: 'h1', hx: -82, hy: -18, label: 'Rumah Warga Barat', tier: 'common' as const, perm: false, restrict: true },
      { key: 'h2', hx: 82, hy: -18, label: 'Rumah Warga Timur', tier: 'common' as const, perm: false, restrict: true },
      { key: 'h3', hx: -72, hy: 56, label: 'Rumah Petani', tier: 'common' as const, perm: false, restrict: true },
      { key: 'h4', hx: 72, hy: 56, label: 'Rumah Pengrajin', tier: 'artisan' as const, perm: false, restrict: true },
    ];
    for (const h of houses) {
      check({
        id: `civ_${s.id}_${h.key}`,
        label: h.label,
        doorX: cx + h.hx,
        doorY: cy + h.hy - 4,
        exitX: cx + h.hx,
        exitY: cy + h.hy + 18,
        outdoorTx: Math.floor((cx + h.hx) / TILE_SIZE),
        outdoorTy: Math.floor((cy + h.hy) / TILE_SIZE),
        culture: 'villager',
        socialTier: h.tier,
        faction: 'village',
        settlementId: s.id,
        houseType: h.key,
        ownerName: h.key === 'hall' ? s.leader : `Warga ${s.name}`,
        isRestricted: h.restrict,
        permanentLight: h.perm,
      });
    }
  }

  // 2. Small Kingdoms (Crestfall & Silvervale)
  if (lw) {
    for (let i = 0; i < lw.kingdoms.length; i++) {
      const k = lw.kingdoms[i];
      const cx = Math.round((k.mapTx + 0.5) * TILE_SIZE);
      const cy = Math.round((k.mapTy + 0.5) * TILE_SIZE);
      if (Math.abs(px - cx) > 240 || Math.abs(py - cy) > 210) continue;
      const fac: FactionId = k.id === 'kingdom_crestfall' ? 'kingdom_crestfall' : 'kingdom_silvervale';
      const houses = [
        { key: 'keep', hx: 0, hy: -68, label: `Istana ${k.name}`, tier: 'royal' as const, perm: true, restrict: true },
        { key: 'barracks', hx: -88, hy: -28, label: `Barak ${k.name}`, tier: 'artisan' as const, perm: true, restrict: false },
        { key: 'hall', hx: 88, hy: -28, label: `Balai ${k.name}`, tier: 'noble' as const, perm: true, restrict: false },
        { key: 'h1', hx: -82, hy: 58, label: 'Rumah Bangsawan', tier: 'noble' as const, perm: false, restrict: true },
        { key: 'h2', hx: 82, hy: 58, label: 'Rumah Warga', tier: 'common' as const, perm: false, restrict: true },
      ];
      for (const h of houses) {
        check({
          id: `kdm_${k.id}_${h.key}`,
          label: h.label,
          doorX: cx + h.hx,
          doorY: cy + h.hy - 4,
          exitX: cx + h.hx,
          exitY: cy + h.hy + 18,
          outdoorTx: Math.floor((cx + h.hx) / TILE_SIZE),
          outdoorTy: Math.floor((cy + h.hy) / TILE_SIZE),
          culture: 'kingdom',
          socialTier: h.tier,
          faction: fac,
          settlementId: k.id,
          houseType: h.key,
          ownerName: h.key === 'keep' ? k.ruler : `Warga ${k.name}`,
          isRestricted: h.restrict,
          permanentLight: h.perm,
        });
      }
    }
  }

  // 3. Elf Settlements (High Elf & Dark Elf)
  if (elfCiv) {
    for (let i = 0; i < elfCiv.settlements.length; i++) {
      const s = elfCiv.settlements[i];
      const cx = (s.mapTx + 0.5) * TILE_SIZE;
      const cy = (s.mapTy + 0.5) * TILE_SIZE;
      if (Math.abs(px - cx) > 260 || Math.abs(py - cy) > 220) continue;
      const layout = getCachedElfLayout(s);
      const culture: InteriorCulture = s.faction === 'dark_elf' ? 'dark_elf' : 'high_elf';
      for (let si = 0; si < layout.structures.length; si++) {
        const st = layout.structures[si];
        if (
          st.kind !== 'elf_house' &&
          st.kind !== 'leader_palace' &&
          st.kind !== 'trading_hall' &&
          st.kind !== 'barracks' &&
          st.kind !== 'black_market' &&
          st.kind !== 'prison'
        ) {
          continue;
        }
        const tier: InteriorSocialTier =
          st.kind === 'leader_palace'
            ? 'royal'
            : st.kind === 'trading_hall' || st.kind === 'black_market'
              ? 'merchant'
              : st.kind === 'barracks' || st.kind === 'prison'
                ? 'artisan'
                : 'common';
        const labelMap: Record<string, string> = {
          elf_house: culture === 'dark_elf' ? 'Rumah Dark Elf' : 'Rumah High Elf',
          leader_palace: `Istana ${s.leaderName}`,
          trading_hall: `Balai Dagang ${s.name}`,
          barracks: `Barak ${s.name}`,
          black_market: 'Pasar Gelap Dark Elf',
          prison: 'Penjara Obsidian',
        };
        check({
          id: `elf_${s.id}_${si}`,
          label: labelMap[st.kind] ?? st.kind,
          doorX: cx + st.dx,
          doorY: cy + st.dy + st.colH * 0.45,
          exitX: cx + st.dx,
          exitY: cy + st.dy + st.colH * 0.5 + 22,
          outdoorTx: Math.floor((cx + st.dx) / TILE_SIZE),
          outdoorTy: Math.floor((cy + st.dy) / TILE_SIZE),
          culture,
          socialTier: tier,
          faction: s.faction,
          settlementId: s.id,
          houseType: st.kind,
          ownerName: st.kind === 'leader_palace' ? s.leaderName : `Warga ${s.name}`,
          isRestricted: st.kind === 'elf_house' || st.kind === 'leader_palace',
          permanentLight: st.kind !== 'elf_house',
        });
      }
    }
  }

  // 4. Goblin Tribes
  for (let i = 0; i < goblinTribes.length; i++) {
    const t = goblinTribes[i];
    const cx = (t.mapTx + 0.5) * TILE_SIZE;
    const cy = (t.mapTy + 0.5) * TILE_SIZE;
    if (Math.abs(px - cx) > 240 || Math.abs(py - cy) > 200) continue;
    const layout = getCachedGoblinLayout(t);
    for (let si = 0; si < layout.structures.length; si++) {
      const st = layout.structures[si];
      if (
        st.kind !== 'chief_house' &&
        st.kind !== 'goblin_hut' &&
        st.kind !== 'workshop' &&
        st.kind !== 'food_storage'
      ) {
        continue;
      }
      const labelMap: Record<string, string> = {
        chief_house: `Pondok Kepala ${t.name}`,
        goblin_hut: `Rumah Goblin (${t.name})`,
        workshop: 'Bengkel Goblin',
        food_storage: 'Gudang Pangan Goblin',
      };
      check({
        id: `gob_${t.id}_${si}`,
        label: labelMap[st.kind] ?? st.kind,
        doorX: cx + st.dx,
        doorY: cy + st.dy + st.colH * 0.45,
        exitX: cx + st.dx,
        exitY: cy + st.dy + st.colH * 0.5 + 22,
        outdoorTx: Math.floor((cx + st.dx) / TILE_SIZE),
        outdoorTy: Math.floor((cy + st.dy) / TILE_SIZE),
        culture: 'goblin',
        socialTier: st.kind === 'chief_house' ? 'royal' : st.kind === 'workshop' ? 'artisan' : 'common',
        faction: 'goblin',
        settlementId: t.id,
        houseType: st.kind,
        ownerName: st.kind === 'chief_house' ? `Kepala Suku ${t.name}` : `Goblin ${t.name}`,
        isRestricted: st.kind === 'chief_house' || st.kind === 'goblin_hut',
        permanentLight: st.kind === 'chief_house' || st.kind === 'workshop',
      });
    }
  }

  // 5. Imperial Cities & Capital
  if (empire) {
    for (let i = 0; i < empire.locations.length; i++) {
      const loc = empire.locations[i];
      const cx = (loc.mapTx + 0.5) * TILE_SIZE;
      const cy = (loc.mapTy + 0.5) * TILE_SIZE;
      const pad = loc.kind === 'capital' ? 660 : 250;
      if (Math.abs(px - cx) > pad || Math.abs(py - cy) > pad) continue;
      const layout = getCachedImperialLayout(loc);
      for (let si = 0; si < layout.structures.length; si++) {
        const st = layout.structures[si];
        if (!ENTERABLE_IMPERIAL_KINDS.has(st.kind)) continue;
        const tier: InteriorSocialTier =
          st.kind === 'palace' || st.kind.startsWith('keep_')
            ? 'royal'
            : st.kind === 'noble_mansion' || st.kind === 'government_hall' || st.kind === 'courthouse'
              ? 'noble'
              : st.kind === 'warehouse'
                ? 'merchant'
                : st.kind === 'barracks' || st.kind === 'prison'
                  ? 'artisan'
                  : 'common';
        const name = st.label || `${st.kind.replace(/_/g, ' ')} (${loc.name})`;
        check({
          id: `imp_${loc.id}_${si}`,
          label: name,
          doorX: cx + st.dx,
          doorY: cy + st.dy + 4,
          exitX: cx + st.dx,
          exitY: cy + st.dy + 26,
          outdoorTx: Math.floor((cx + st.dx) / TILE_SIZE),
          outdoorTy: Math.floor((cy + st.dy) / TILE_SIZE),
          culture: 'imperial',
          socialTier: tier,
          faction: 'empire',
          settlementId: loc.id,
          houseType: st.kind,
          ownerName: tier === 'royal' ? (empire.politics.monarchName || 'Kaisar') : tier === 'noble' ? 'Bangsawan Kekaisaran' : `Warga ${loc.name}`,
          isRestricted: st.kind === 'noble_mansion' || st.kind.startsWith('house_'),
          permanentLight: !st.kind.startsWith('house_'),
        });
      }
    }
  }

  return best;
}
