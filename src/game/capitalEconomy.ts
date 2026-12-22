import { ITEMS } from './constants';
import type { RoadNetworkState } from './roadsAndDisasters';
import type {
  EmpireState,
  ItemId,
  Season,
  SettlementNpcEntity,
  Villager,
  WorldNpcRole,
} from './types';

export type CommodityCategory = 'food' | 'materials' | 'tools';
export type PriceTrendStatus = 'surplus' | 'normal' | 'rising' | 'crisis';
export type ShopStaffRole = 'cashier' | 'porter' | 'guard';
export type ShopStaffShift = 'pagi' | 'malam' | 'penuh';
export type VillageRouteStatus = 'connected' | 'blocked' | 'crisis';
export type MerchantRankId =
  | 'pedagang_kaki_lima'
  | 'pemilik_kios'
  | 'saudagar_kota'
  | 'konglomerat'
  | 'taipan_kekaisaran';

export interface MerchantRankDef {
  id: MerchantRankId;
  label: string;
  minWealth: number;
  taxDiscountPct: number; // % reduction applied on shop tax rate
  demandBonus: number; // multiplier boost on customer appeal
  permitLabel: string;
  color: string;
  bg: string;
  border: string;
}

export const MERCHANT_RANKS: MerchantRankDef[] = [
  {
    id: 'pedagang_kaki_lima',
    label: 'Pedagang Kaki Lima',
    minWealth: 0,
    taxDiscountPct: 0,
    demandBonus: 1.0,
    permitLabel: 'Akses 3 kapling awal pasar',
    color: 'text-[#5b4128]',
    bg: 'bg-[#f4ebd4]',
    border: 'border-[#8a6a42]/40',
  },
  {
    id: 'pemilik_kios',
    label: 'Pemilik Kios',
    minWealth: 250,
    taxDiscountPct: 10,
    demandBonus: 1.12,
    permitLabel: 'Diskon pajak 10% · Tarik pembeli +12%',
    color: 'text-[#1e5c1f]',
    bg: 'bg-[#e3f5df]',
    border: 'border-[#2f8530]/45',
  },
  {
    id: 'saudagar_kota',
    label: 'Saudagar Kota',
    minWealth: 750,
    taxDiscountPct: 20,
    demandBonus: 1.25,
    permitLabel: 'Izin Bazar Agung · Diskon pajak 20%',
    color: 'text-[#1b4f72]',
    bg: 'bg-[#e1f1fb]',
    border: 'border-[#2e86c1]/45',
  },
  {
    id: 'konglomerat',
    label: 'Konglomerat',
    minWealth: 2000,
    taxDiscountPct: 30,
    demandBonus: 1.4,
    permitLabel: 'Izin Emporium Kerajaan · Pajak -30%',
    color: 'text-[#6c3483]',
    bg: 'bg-[#f2e6f7]',
    border: 'border-[#8e44ad]/45',
  },
  {
    id: 'taipan_kekaisaran',
    label: 'Taipan Kekaisaran',
    minWealth: 5000,
    taxDiscountPct: 40,
    demandBonus: 1.6,
    permitLabel: 'Pengaruh monopoli & perang harga · Pajak -40%',
    color: 'text-[#8a5d10]',
    bg: 'bg-[#fff3cf]',
    border: 'border-[#c99520]/60',
  },
];

export const MERCHANT_RANK_MAP: Record<MerchantRankId, MerchantRankDef> = Object.fromEntries(
  MERCHANT_RANKS.map((r) => [r.id, r])
) as Record<MerchantRankId, MerchantRankDef>;

export interface RivalMerchant {
  id: string;
  name: string;
  stallName: string;
  district: string;
  specialty: CommodityCategory;
  wealth: number;
  dailyRevenue: number;
  priceMultiplier: number; // e.g. 0.9..1.25
  stock: number;
  maxStock: number;
  sampleItems: ItemId[];
  offsetTx: number;
  offsetTy: number;
  tunicColor: string;
  accentColor: string;
  hairColor: string;
  personality: 'agresif' | 'seimbang' | 'mewah';
  underPriceWar?: boolean;
}

export interface MerchantLeaderboardEntry {
  id: string;
  name: string;
  stallName: string;
  wealth: number;
  dailyRevenue: number;
  rank: MerchantRankDef;
  isPlayer: boolean;
  isRival: boolean;
  specialty?: CommodityCategory;
  priceMultiplier?: number;
  stock?: number;
  maxStock?: number;
  underPriceWar?: boolean;
}

export interface CommodityMarketEntry {
  category: CommodityCategory;
  label: string;
  basePrice: number;
  capitalPrice: number;
  marketAvgPrice?: number;
  supply: number; // 0-100
  demand: number; // 0-100
  routeHealth: number; // 0-100
  trend: PriceTrendStatus;
  deltaPct: number; // % difference vs basePrice
  lastUpdatedDay: number;
}

export interface VillageCategoryQuote {
  buyMult: number;
  sellMult: number;
  trend: PriceTrendStatus;
  deltaPct: number;
  stockCap: number;
  reason: string;
}

export interface VillageMarketSnapshot {
  settlementId: string;
  settlementName: string;
  routeStatus: VillageRouteStatus;
  routeHealth: number; // 0-100
  seasonMult: number;
  isCrisis: boolean;
  categories: Record<CommodityCategory, VillageCategoryQuote>;
  lastUpdatedDay: number;
}

export interface CapitalShopStaff {
  id: string;
  source: 'villager' | 'npc';
  entityId: string;
  name: string;
  role: ShopStaffRole;
  shift: ShopStaffShift;
  morale: number; // 10-100
  efficiency: number; // 0.3-1.8
  wagePerDay: number;
}

export interface ShopDeliveryOrder {
  id: string;
  category: CommodityCategory;
  itemId: ItemId;
  qty: number;
  totalCost: number;
  etaSeconds: number;
  totalEtaSeconds: number;
}

export interface CapitalShopPlot {
  id: string;
  name: string;
  district: string;
  owned: boolean;
  /** Ownership classification: 'none' (vacant/for sale), 'player', or 'npc' */
  ownerType?: 'none' | 'player' | 'npc';
  ownerNpcId?: string | null;
  ownerNpcName?: string | null;
  ownerNpcWealth?: number;
  npcInactivityDays?: number;
  /** True when shop has active staff on duty during shift */
  isOpen?: boolean;
  openReason?: string;
  lastSalesStatus?: 'mahal' | 'kompetitif' | 'laris';
  purchasePrice: number;
  taxRatePct: number;
  commodity: CommodityCategory;
  priceMultiplier: number; // 0.7..2.2
  stock: number;
  maxStock: number;
  /** Exact per-item storefront inventory (migrated cleanly from legacy numeric stock) */
  stockItems?: Partial<Record<ItemId, number>>;
  cashRegister: number;
  dailyRevenue: number;
  dailyTaxPaid: number;
  totalRevenue?: number;
  /** Optional merchant rank required to purchase larger expansion plots */
  requiredRank?: MerchantRankId;
  staff: CapitalShopStaff[];
  pendingOrders: ShopDeliveryOrder[];
  offsetTx: number;
  offsetTy: number;
}

export interface CapitalEconomyState {
  commodities: Record<CommodityCategory, CommodityMarketEntry>;
  plots: CapitalShopPlot[];
  rivalMerchants?: RivalMerchant[];
  villageMarkets: Record<string, VillageMarketSnapshot>;
  playerTotalRevenue?: number;
  lastHierarchyRank?: MerchantRankId;
  priceWarTargetId?: string | null;
  priceWarDaysLeft?: number;
  lastTickDay: number;
  lastTickSeconds: number;
}

export const COMMODITY_LABELS: Record<CommodityCategory, string> = {
  food: 'Makanan',
  materials: 'Bahan Baku',
  tools: 'Alat & Perlengkapan',
};

export const COMMODITY_SAMPLE_ITEMS: Record<CommodityCategory, ItemId> = {
  food: 'apple',
  materials: 'wood',
  tools: 'iron_ore',
};

export const TREND_META: Record<
  PriceTrendStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  surplus: {
    label: 'Surplus',
    bg: 'bg-[#e3f5df]',
    text: 'text-[#1e5c1f]',
    border: 'border-[#2f8530]/45',
  },
  normal: {
    label: 'Normal',
    bg: 'bg-[#f4ebd4]',
    text: 'text-[#5b4128]',
    border: 'border-[#8a6a42]/35',
  },
  rising: {
    label: 'Naik',
    bg: 'bg-[#fff0d1]',
    text: 'text-[#9a5209]',
    border: 'border-[#d97706]/50',
  },
  crisis: {
    label: 'Krisis',
    bg: 'bg-[#fde4e2]',
    text: 'text-[#991b1b]',
    border: 'border-[#c4453c]/60',
  },
};

export const STAFF_ROLE_LABELS: Record<ShopStaffRole, string> = {
  cashier: 'Kasir',
  porter: 'Kuli Angkut',
  guard: 'Penjaga Toko',
};

export const STAFF_SHIFT_LABELS: Record<ShopStaffShift, string> = {
  pagi: 'Pagi',
  malam: 'Malam',
  penuh: 'Penuh',
};

/** Aligned to the expanded Grand Market District inside the 37x33 Aurelia Grandis Capital */
export const CAPITAL_PLOT_COORDS: Record<string, { offsetTx: number; offsetTy: number; district: string }> = {
  cap_plot_west: { offsetTx: -13.2, offsetTy: -2.2, district: 'Pasar Barat' },
  cap_plot_central: { offsetTx: -10.2, offsetTy: -2.2, district: 'Pasar Tengah' },
  cap_plot_east: { offsetTx: -7.2, offsetTy: -2.2, district: 'Pasar Timur' },
  cap_plot_grand_bazaar: { offsetTx: -4.2, offsetTy: -2.2, district: 'Bazar Agung' },
  cap_plot_royal_emporium: { offsetTx: -10.2, offsetTy: -5.8, district: 'Emporium Kerajaan' },
};

export function createDefaultRivalMerchants(): RivalMerchant[] {
  return [
    {
      id: 'rival_hendrik',
      name: 'Hendrik Koinmas',
      stallName: 'Kios Rempah & Pangan',
      district: 'Pasar Selatan',
      specialty: 'food',
      wealth: 680,
      dailyRevenue: 48,
      priceMultiplier: 1.05,
      stock: 22,
      maxStock: 36,
      sampleItems: ['apple', 'smoked_meat', 'berry', 'honey'],
      offsetTx: -13.2,
      offsetTy: 2.6,
      tunicColor: '#8f5d2a',
      accentColor: '#f0c24b',
      hairColor: '#4a3121',
      personality: 'seimbang',
    },
    {
      id: 'rival_zain',
      name: 'Zain Karavan',
      stallName: 'Lapak Bahan Bangunan',
      district: 'Pasar Selatan',
      specialty: 'materials',
      wealth: 1120,
      dailyRevenue: 76,
      priceMultiplier: 0.98,
      stock: 28,
      maxStock: 42,
      sampleItems: ['wood', 'stone', 'copper_ore', 'iron_ore'],
      offsetTx: -10.6,
      offsetTy: 2.6,
      tunicColor: '#2c5d78',
      accentColor: '#e8c474',
      hairColor: '#241a14',
      personality: 'agresif',
    },
    {
      id: 'rival_rendra',
      name: 'Rendra Tempa',
      stallName: 'Bengkel Alat Perang',
      district: 'Pasar Selatan',
      specialty: 'tools',
      wealth: 1850,
      dailyRevenue: 110,
      priceMultiplier: 1.12,
      stock: 18,
      maxStock: 30,
      sampleItems: ['iron_ingot', 'iron_ore', 'coal', 'stone'],
      offsetTx: -8.0,
      offsetTy: 2.6,
      tunicColor: '#5c3b2c',
      accentColor: '#d98a36',
      hairColor: '#362720',
      personality: 'mewah',
    },
    {
      id: 'rival_sari',
      name: 'Bibi Sari',
      stallName: 'Warung Panen Aurelia',
      district: 'Pasar Selatan',
      specialty: 'food',
      wealth: 360,
      dailyRevenue: 32,
      priceMultiplier: 0.94,
      stock: 26,
      maxStock: 34,
      sampleItems: ['apple', 'wheat', 'potato', 'berry'],
      offsetTx: -5.4,
      offsetTy: 2.6,
      tunicColor: '#3b7346',
      accentColor: '#f5e1a4',
      hairColor: '#523426',
      personality: 'agresif',
    },
    {
      id: 'rival_marcus',
      name: 'Saudagar Marcus',
      stallName: 'Galeri Kayu & Bijih',
      district: 'Bursa Barat',
      specialty: 'materials',
      wealth: 2650,
      dailyRevenue: 145,
      priceMultiplier: 1.08,
      stock: 32,
      maxStock: 48,
      sampleItems: ['sandstone', 'iron_ingot', 'crystal', 'wood'],
      offsetTx: -13.2,
      offsetTy: 5.4,
      tunicColor: '#59335c',
      accentColor: '#f2cb66',
      hairColor: '#69625d',
      personality: 'mewah',
    },
    {
      id: 'rival_valeria',
      name: 'Nyonya Beatrice',
      stallName: 'Balai Pusaka Emas',
      district: 'Bursa Barat',
      specialty: 'tools',
      wealth: 4400,
      dailyRevenue: 210,
      priceMultiplier: 1.18,
      stock: 20,
      maxStock: 35,
      sampleItems: ['crystal', 'iron_ingot', 'pearl', 'healing_potion'],
      offsetTx: -10.6,
      offsetTy: 5.4,
      tunicColor: '#7a222b',
      accentColor: '#ffe07d',
      hairColor: '#2e1f1c',
      personality: 'mewah',
    },
  ];
}

/**
 * Strict blacklist of important, royal, noble, military-elite, religious, or unique roles
 * that must NEVER appear in the shop staff / slave assignment dropdown.
 */
export const BLOCKED_SHOP_STAFF_ROLES: ReadonlySet<WorldNpcRole> = new Set<WorldNpcRole>([
  'village_chief',
  'emperor',
  'monarch',
  'royal',
  'noble',
  'minister',
  'official',
  'guard',
  'soldier',
  'priest',
  'adventurer',
  'child',
  'elf_archer',
  'elf_mage',
  'elf_ranger',
  'goblin_chief',
  'goblin_warrior',
  'goblin_thief',
]);

const BLOCKED_STAFF_KEYWORD_RE =
  /\b(raja|ratu|kaisar|emperor|queen|king|gubernur|governor|lord|lady|duke|baron|bangsawan|noble|menteri|minister|kepala\s*desa|chief|komandan|kapten|jenderal|commander|captain|penjaga\s*elit|elite|paladin|ksatria|knight|pendeta|priest|uskup|biksu|prophet|oracle|pejabat|hakim|judge|wali|bupati|pangeran|putri|prince|princess)\b/i;

export function isEligibleShopStaffVillager(v: Villager | undefined | null): boolean {
  if (!v || !v.enslavedByPlayer) return false;
  if (v.hp <= 0) return false;
  if (v.lifeStage === 'child') return false;
  if (v.marriedToPlayer) return false;
  if (v.profession === 'guard') return false;
  if (v.slaveTask === 'assassinate' || v.slaveTask === 'bodyguard') return false;
  const roleStr = `${v.profession ?? ''} ${v.name ?? ''} ${v.personality ?? ''}`;
  if (BLOCKED_STAFF_KEYWORD_RE.test(roleStr)) return false;
  return true;
}

export function isEligibleShopStaffNpc(n: SettlementNpcEntity | undefined | null): boolean {
  if (!n || !n.alive) return false;
  if (n.lifeStage === 'child') return false;
  if (BLOCKED_SHOP_STAFF_ROLES.has(n.role)) return false;
  // Never allow unique quest givers or monarchs/officials
  if (n.activeQuest) return false;
  if (BLOCKED_STAFF_KEYWORD_RE.test(`${n.name ?? ''} ${n.role ?? ''}`)) return false;
  return true;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function classifyItemCommodity(itemId: ItemId): CommodityCategory {
  const def = ITEMS[itemId];
  if (!def) return 'materials';
  if (def.category === 'food' || def.category === 'potion' || def.category === 'seeds') return 'food';
  if (def.category === 'tool' || def.category === 'weapon' || def.category === 'armor') return 'tools';
  return 'materials';
}

export function estimateItemMarketUnitPrice(
  itemId: ItemId,
  commodities: Record<CommodityCategory, CommodityMarketEntry>,
  priceMultiplier = 1.0
): number {
  const def = ITEMS[itemId];
  const cat = classifyItemCommodity(itemId);
  const comm = commodities[cat];
  const marketRatio = comm ? clamp(comm.capitalPrice / Math.max(1, comm.basePrice), 0.7, 3.2) : 1.0;
  const base = Math.max(4, def?.sellPrice ?? comm?.basePrice ?? 10);
  return Math.max(3, Math.round(base * marketRatio * priceMultiplier));
}

export type ShopPriceStatus = 'mahal' | 'kompetitif' | 'laris';

export function computeMarketAveragePrice(
  comm: CommodityMarketEntry,
  rivals: RivalMerchant[] = []
): number {
  const sameCat = rivals.filter((r) => r.specialty === comm.category);
  if (sameCat.length === 0) return Math.max(4, Math.round(comm.capitalPrice));
  const avgRivalPrice =
    sameCat.reduce((sum, r) => sum + comm.capitalPrice * r.priceMultiplier, 0) / sameCat.length;
  // Blend market trend price (55%) with active competitor prices (45%)
  return Math.max(4, Math.round(comm.capitalPrice * 0.55 + avgRivalPrice * 0.45));
}

export function evaluateShopPriceCurve(
  shopPrice: number,
  marketAvgPrice: number,
  trend: PriceTrendStatus
): {
  status: ShopPriceStatus;
  label: string;
  salesFactor: number;
  sellChance: number;
  ratio: number;
} {
  const avg = Math.max(4, marketAvgPrice);
  const ratio = shopPrice / avg;
  if (ratio > 1.25) {
    // Very sluggish / almost zero sales above 125% of average market price (even in crisis, capped!)
    const isExtremeCrisis = trend === 'crisis';
    return {
      status: 'mahal',
      label: isExtremeCrisis ? 'Terlalu Mahal (Krisis)' : 'Terlalu Mahal',
      salesFactor: isExtremeCrisis ? 0.24 : 0.04,
      sellChance: isExtremeCrisis ? 0.26 : 0.06,
      ratio,
    };
  }
  if (ratio <= 1.0) {
    const boost = clamp(1.42 + (1.0 - ratio) * 1.15, 1.42, 2.15);
    return {
      status: 'laris',
      label: 'Laris',
      salesFactor: boost,
      sellChance: 0.98,
      ratio,
    };
  }
  const factor = clamp(1.12 - (ratio - 1.0) * 1.65, 0.72, 1.12);
  return {
    status: 'kompetitif',
    label: 'Kompetitif',
    salesFactor: factor,
    sellChance: 0.85,
    ratio,
  };
}

export function isStaffShiftActive(shift: ShopStaffShift, isNight: boolean): boolean {
  if (shift === 'penuh') return true;
  if (shift === 'pagi') return !isNight;
  return isNight;
}

export function computeShopOpenStatus(
  plot: Pick<CapitalShopPlot, 'owned' | 'ownerType' | 'ownerNpcName' | 'staff'>,
  isNight: boolean
): { isOpen: boolean; reason: string; activeStaffCount: number } {
  if (!plot.owned) {
    if (plot.ownerType === 'npc') {
      return {
        isOpen: true,
        reason: `Dikelola ${plot.ownerNpcName ?? 'Pedagang NPC'}`,
        activeStaffCount: 1,
      };
    }
    return { isOpen: false, reason: 'Kapling Kosong / Dijual', activeStaffCount: 0 };
  }
  const activeStaffCount = plot.staff.filter((s) => isStaffShiftActive(s.shift, isNight)).length;
  if (activeStaffCount > 0) {
    return {
      isOpen: true,
      reason: `Buka (${activeStaffCount} pegawai bertugas)`,
      activeStaffCount,
    };
  }
  if (plot.staff.length > 0) {
    return {
      isOpen: false,
      reason: 'Tutup (di luar shift pegawai)',
      activeStaffCount: 0,
    };
  }
  return {
    isOpen: false,
    reason: 'Tutup (belum ada pegawai)',
    activeStaffCount: 0,
  };
}

export function getPlotEffectivePurchasePrice(plot: CapitalShopPlot): number {
  if (!plot.owned && plot.ownerType === 'npc') {
    return Math.round(plot.purchasePrice * 1.15);
  }
  return plot.purchasePrice;
}

export function getShopStockTotal(plot: Pick<CapitalShopPlot, 'stock' | 'stockItems'>): number {
  if (plot.stockItems && typeof plot.stockItems === 'object') {
    let sum = 0;
    for (const val of Object.values(plot.stockItems)) {
      if (typeof val === 'number' && val > 0) sum += Math.floor(val);
    }
    return sum;
  }
  return Math.max(0, Math.floor(plot.stock || 0));
}

export function syncPlotStockItems(plot: CapitalShopPlot): void {
  if (!plot.stockItems || typeof plot.stockItems !== 'object') {
    plot.stockItems = {};
    if (plot.stock > 0) {
      plot.stockItems[COMMODITY_SAMPLE_ITEMS[plot.commodity]] = Math.floor(plot.stock);
    }
  }
  let sum = 0;
  for (const [k, v] of Object.entries(plot.stockItems) as [ItemId, number][]) {
    if (!Number.isFinite(v) || v <= 0) {
      delete plot.stockItems[k];
    } else {
      const clean = Math.floor(v);
      plot.stockItems[k] = clean;
      sum += clean;
    }
  }
  plot.stock = sum;
}

export function addItemToPlotStock(plot: CapitalShopPlot, itemId: ItemId, qty: number): number {
  syncPlotStockItems(plot);
  const room = Math.max(0, plot.maxStock - plot.stock);
  const added = Math.min(room, Math.max(0, Math.floor(qty)));
  if (added <= 0) return 0;
  plot.stockItems![itemId] = (plot.stockItems![itemId] ?? 0) + added;
  plot.stock += added;
  return added;
}

export function getMerchantRankForWealth(wealth: number): MerchantRankDef {
  let picked = MERCHANT_RANKS[0];
  for (let i = 0; i < MERCHANT_RANKS.length; i++) {
    if (wealth >= MERCHANT_RANKS[i].minWealth) picked = MERCHANT_RANKS[i];
  }
  return picked;
}

export function getMerchantRankIndex(id: MerchantRankId): number {
  const idx = MERCHANT_RANKS.findIndex((r) => r.id === id);
  return idx >= 0 ? idx : 0;
}

export function meetsMerchantRank(wealth: number, required?: MerchantRankId): boolean {
  if (!required) return true;
  const reqDef = MERCHANT_RANK_MAP[required];
  return wealth >= (reqDef?.minWealth ?? 0);
}

export function getNextMerchantRank(current: MerchantRankId): MerchantRankDef | null {
  const idx = getMerchantRankIndex(current);
  return idx < MERCHANT_RANKS.length - 1 ? MERCHANT_RANKS[idx + 1] : null;
}

export function computePlayerMerchantWealth(
  playerCoins: number,
  ce: CapitalEconomyState,
  inventory?: ({ item: ItemId; count: number } | null)[]
): number {
  let total = Math.max(0, Math.floor(playerCoins));
  for (let i = 0; i < ce.plots.length; i++) {
    const p = ce.plots[i];
    if (!p.owned) continue;
    total += Math.floor(p.purchasePrice * 0.85);
    total += Math.floor(p.cashRegister || 0);
    if (p.stockItems) {
      for (const [id, qty] of Object.entries(p.stockItems) as [ItemId, number][]) {
        if (qty > 0) total += qty * estimateItemMarketUnitPrice(id, ce.commodities, 1.0);
      }
    } else if (p.stock > 0) {
      total += p.stock * (ce.commodities[p.commodity]?.basePrice ?? 12);
    }
  }
  if (inventory) {
    for (let i = 0; i < inventory.length; i++) {
      const sl = inventory[i];
      if (!sl || sl.count <= 0) continue;
      total += sl.count * (ITEMS[sl.item]?.sellPrice ?? 2);
    }
  }
  return Math.max(0, Math.round(total));
}

export function buildMerchantLeaderboard(
  playerName: string,
  playerWealth: number,
  ce: CapitalEconomyState
): {
  entries: MerchantLeaderboardEntry[];
  playerPosition: number;
  playerRank: MerchantRankDef;
  nextRank: MerchantRankDef | null;
} {
  const playerDailyRev = ce.plots.reduce((sum, p) => sum + (p.owned ? p.dailyRevenue : 0), 0);
  const playerRank = getMerchantRankForWealth(playerWealth);
  const nextRank = getNextMerchantRank(playerRank.id);

  const entries: MerchantLeaderboardEntry[] = [
    {
      id: 'player',
      name: playerName || 'Kamu',
      stallName: ce.plots.some((p) => p.owned)
        ? `${ce.plots.filter((p) => p.owned).length} Toko Aktif`
        : 'Belum Punya Toko',
      wealth: playerWealth,
      dailyRevenue: playerDailyRev,
      rank: playerRank,
      isPlayer: true,
      isRival: false,
    },
  ];
  const rivals = ce.rivalMerchants ?? [];
  for (let i = 0; i < rivals.length; i++) {
    const r = rivals[i];
    entries.push({
      id: r.id,
      name: r.name,
      stallName: r.stallName,
      wealth: Math.round(r.wealth),
      dailyRevenue: Math.round(r.dailyRevenue),
      rank: getMerchantRankForWealth(r.wealth),
      isPlayer: false,
      isRival: true,
      specialty: r.specialty,
      priceMultiplier: r.priceMultiplier,
      stock: r.stock,
      maxStock: r.maxStock,
      underPriceWar: r.underPriceWar,
    });
  }
  entries.sort((a, b) => b.wealth - a.wealth || b.dailyRevenue - a.dailyRevenue);
  const playerPosition = entries.findIndex((e) => e.isPlayer) + 1;
  return { entries, playerPosition, playerRank, nextRank };
}

export function computeTrendFromDelta(deltaPct: number): PriceTrendStatus {
  if (deltaPct <= -12) return 'surplus';
  if (deltaPct >= 40) return 'crisis';
  if (deltaPct >= 14) return 'rising';
  return 'normal';
}

export function createDefaultCapitalEconomy(day = 1): CapitalEconomyState {
  return {
    commodities: {
      food: {
        category: 'food',
        label: 'Makanan',
        basePrice: 14,
        capitalPrice: 14,
        supply: 70,
        demand: 62,
        routeHealth: 95,
        trend: 'normal',
        deltaPct: 0,
        lastUpdatedDay: day,
      },
      materials: {
        category: 'materials',
        label: 'Bahan Baku',
        basePrice: 18,
        capitalPrice: 18,
        supply: 66,
        demand: 60,
        routeHealth: 95,
        trend: 'normal',
        deltaPct: 0,
        lastUpdatedDay: day,
      },
      tools: {
        category: 'tools',
        label: 'Alat & Perlengkapan',
        basePrice: 36,
        capitalPrice: 36,
        supply: 58,
        demand: 55,
        routeHealth: 95,
        trend: 'normal',
        deltaPct: 0,
        lastUpdatedDay: day,
      },
    },
    plots: [
      {
        id: 'cap_plot_west',
        name: 'Kios Pasar Barat',
        district: 'Pasar Barat',
        owned: false,
        purchasePrice: 180,
        taxRatePct: 10,
        commodity: 'food',
        priceMultiplier: 1.0,
        stock: 0,
        maxStock: 40,
        stockItems: {},
        cashRegister: 0,
        dailyRevenue: 0,
        dailyTaxPaid: 0,
        totalRevenue: 0,
        staff: [],
        pendingOrders: [],
        offsetTx: -13.2,
        offsetTy: -2.2,
      },
      {
        id: 'cap_plot_central',
        name: 'Toko Agung Aurelia',
        district: 'Pasar Tengah',
        owned: false,
        purchasePrice: 340,
        taxRatePct: 12,
        commodity: 'materials',
        priceMultiplier: 1.0,
        stock: 0,
        maxStock: 65,
        stockItems: {},
        cashRegister: 0,
        dailyRevenue: 0,
        dailyTaxPaid: 0,
        totalRevenue: 0,
        staff: [],
        pendingOrders: [],
        offsetTx: -10.2,
        offsetTy: -2.2,
      },
      {
        id: 'cap_plot_east',
        name: 'Balai Alat Kekaisaran',
        district: 'Pasar Timur',
        owned: false,
        purchasePrice: 520,
        taxRatePct: 14,
        commodity: 'tools',
        priceMultiplier: 1.0,
        stock: 0,
        maxStock: 85,
        stockItems: {},
        cashRegister: 0,
        dailyRevenue: 0,
        dailyTaxPaid: 0,
        totalRevenue: 0,
        staff: [],
        pendingOrders: [],
        offsetTx: -7.2,
        offsetTy: -2.2,
      },
      {
        id: 'cap_plot_grand_bazaar',
        name: 'Bazar Agung Aurelia',
        district: 'Bazar Agung',
        owned: false,
        purchasePrice: 880,
        taxRatePct: 12,
        commodity: 'food',
        priceMultiplier: 1.0,
        stock: 0,
        maxStock: 120,
        stockItems: {},
        cashRegister: 0,
        dailyRevenue: 0,
        dailyTaxPaid: 0,
        totalRevenue: 0,
        requiredRank: 'saudagar_kota',
        staff: [],
        pendingOrders: [],
        offsetTx: -4.2,
        offsetTy: -2.2,
      },
      {
        id: 'cap_plot_royal_emporium',
        name: 'Emporium Kerajaan',
        district: 'Emporium Kerajaan',
        owned: false,
        purchasePrice: 1650,
        taxRatePct: 15,
        commodity: 'tools',
        priceMultiplier: 1.0,
        stock: 0,
        maxStock: 180,
        stockItems: {},
        cashRegister: 0,
        dailyRevenue: 0,
        dailyTaxPaid: 0,
        totalRevenue: 0,
        requiredRank: 'konglomerat',
        staff: [],
        pendingOrders: [],
        offsetTx: -10.2,
        offsetTy: -5.8,
      },
    ],
    rivalMerchants: createDefaultRivalMerchants(),
    villageMarkets: {},
    playerTotalRevenue: 0,
    lastHierarchyRank: 'pedagang_kaki_lima',
    priceWarTargetId: null,
    priceWarDaysLeft: 0,
    lastTickDay: day,
    lastTickSeconds: 0,
  };
}

/**
 * Safe migration/fallback helper so old save files load cleanly with zero crashes.
 */
export function ensureCapitalEconomyState(empire: EmpireState, day = 1): CapitalEconomyState {
  const defaults = createDefaultCapitalEconomy(day);
  if (!empire.capitalEconomy) {
    empire.capitalEconomy = defaults;
    return empire.capitalEconomy;
  }
  const ce = empire.capitalEconomy;
  if (!ce.commodities) ce.commodities = defaults.commodities;
  for (const cat of ['food', 'materials', 'tools'] as CommodityCategory[]) {
    if (!ce.commodities[cat]) {
      ce.commodities[cat] = defaults.commodities[cat];
    }
  }
  if (!Array.isArray(ce.plots) || ce.plots.length === 0) {
    ce.plots = defaults.plots;
  } else {
    const existingIds = new Set<string>();
    for (const p of ce.plots) {
      existingIds.add(p.id);
      if (!Array.isArray(p.staff)) p.staff = [];
      if (!Array.isArray(p.pendingOrders)) p.pendingOrders = [];
      if (!Number.isFinite(p.priceMultiplier)) p.priceMultiplier = 1.0;
      if (!Number.isFinite(p.stock)) p.stock = 0;
      if (!Number.isFinite(p.maxStock) || p.maxStock <= 0) p.maxStock = 40;
      if (!Number.isFinite(p.cashRegister)) p.cashRegister = 0;
      if (!Number.isFinite(p.totalRevenue)) p.totalRevenue = p.dailyRevenue || 0;
      if (!p.ownerType) p.ownerType = p.owned ? 'player' : 'none';
      if (p.owned) {
        p.ownerType = 'player';
        p.ownerNpcId = null;
        p.ownerNpcName = null;
      }
      if (!Number.isFinite(p.npcInactivityDays)) p.npcInactivityDays = 0;
      // Migrate legacy numeric stock into explicit per-item stockItems map safely
      syncPlotStockItems(p);
      // Safe migration: align plot coordinates to physical shop buildings inside expanded Capital Market District
      const target = CAPITAL_PLOT_COORDS[p.id];
      if (target) {
        p.offsetTx = target.offsetTx;
        p.offsetTy = target.offsetTy;
        p.district = target.district;
      }
    }
    // Append newly introduced grand expansion plots safely without disturbing owned plots
    for (const defPlot of defaults.plots) {
      if (!existingIds.has(defPlot.id)) {
        ce.plots.push(defPlot);
      }
    }
  }
  if (!Array.isArray(ce.rivalMerchants) || ce.rivalMerchants.length === 0) {
    ce.rivalMerchants = createDefaultRivalMerchants();
  } else {
    const defRivals = createDefaultRivalMerchants();
    const defById = new Map(defRivals.map((r) => [r.id, r]));
    for (const r of ce.rivalMerchants) {
      const dr = defById.get(r.id);
      if (dr) {
        r.offsetTx = dr.offsetTx;
        r.offsetTy = dr.offsetTy;
        r.district = dr.district;
        r.tunicColor = dr.tunicColor;
        r.accentColor = dr.accentColor;
        r.hairColor = dr.hairColor;
        if (!Array.isArray(r.sampleItems) || r.sampleItems.length === 0) {
          r.sampleItems = dr.sampleItems;
        }
      }
      if (!Number.isFinite(r.wealth)) r.wealth = 300;
      if (!Number.isFinite(r.stock)) r.stock = 16;
      if (!Number.isFinite(r.maxStock) || r.maxStock <= 0) r.maxStock = 30;
    }
  }
  if (!Number.isFinite(ce.playerTotalRevenue)) ce.playerTotalRevenue = 0;
  if (!ce.lastHierarchyRank) ce.lastHierarchyRank = 'pedagang_kaki_lima';
  if (ce.priceWarTargetId === undefined) ce.priceWarTargetId = null;
  if (!Number.isFinite(ce.priceWarDaysLeft)) ce.priceWarDaysLeft = 0;
  if (!ce.villageMarkets || typeof ce.villageMarkets !== 'object') {
    ce.villageMarkets = {};
  }
  if (!Number.isFinite(ce.lastTickDay)) ce.lastTickDay = day;
  if (!Number.isFinite(ce.lastTickSeconds)) ce.lastTickSeconds = 0;
  return ce;
}

export function computeStaffEfficiency(staff: CapitalShopStaff[]): {
  sellRateMult: number;
  taxMitigation: number;
  moralePenalty: number;
  avgMorale: number;
} {
  if (staff.length === 0) {
    return { sellRateMult: 0.45, taxMitigation: 0, moralePenalty: 0, avgMorale: 100 };
  }
  let rate = 0.65;
  let guardCount = 0;
  let moraleSum = 0;
  for (let i = 0; i < staff.length; i++) {
    const s = staff[i];
    const shiftMult = s.shift === 'penuh' ? 1.25 : 0.92;
    const moraleFactor = clamp(0.45 + s.morale * 0.0065, 0.45, 1.15);
    const roleBonus = s.role === 'cashier' ? 0.42 : s.role === 'porter' ? 0.28 : 0.14;
    if (s.role === 'guard') guardCount++;
    s.efficiency = Math.round(shiftMult * moraleFactor * (1 + roleBonus) * 100) / 100;
    rate += roleBonus * shiftMult * moraleFactor;
    moraleSum += s.morale;
  }
  return {
    sellRateMult: Math.min(2.6, rate),
    taxMitigation: Math.min(0.25, guardCount * 0.08),
    moralePenalty: 0,
    avgMorale: Math.round(moraleSum / staff.length),
  };
}

export interface EconomyTickContext {
  day: number;
  elapsedSeconds: number;
  season: Season;
  roadNetwork?: RoadNetworkState;
  empire: EmpireState;
  settlements: {
    id: string;
    name: string;
    mapTx: number;
    mapTy: number;
    specialty: string;
    shortageCount?: number;
  }[];
  homeVillage?: {
    id: string;
    name: string;
    productionBonus?: number;
    underRaid?: boolean;
  };
  floodIntensity?: number;
  tornadoActive?: boolean;
  raidActive?: boolean;
  isNewDay?: boolean;
  isNight?: boolean;
  playerCoins?: number;
}

function getSeasonCommodityMult(season: Season, cat: CommodityCategory): number {
  if (season === 'Winter') {
    return cat === 'food' ? 1.28 : cat === 'materials' ? 1.12 : 1.05;
  }
  if (season === 'Spring') {
    return cat === 'food' ? 0.9 : cat === 'materials' ? 0.96 : 1.0;
  }
  if (season === 'Sakura') {
    return cat === 'food' ? 0.94 : cat === 'materials' ? 0.98 : 1.06;
  }
  if (season === 'Autumn') {
    return cat === 'food' ? 0.86 : cat === 'materials' ? 0.9 : 1.04;
  }
  // Summer
  return cat === 'food' ? 1.02 : cat === 'materials' ? 0.94 : 1.0;
}

/**
 * Periodic simulation tick (called every ~12 real seconds or on day advance, NEVER every frame).
 * Computes dynamic village -> capital commodity prices, route health, per-item shop sales,
 * rival merchant competition, hierarchy perks, and delivery ETAs.
 */
export function tickCapitalEconomy(state: CapitalEconomyState, ctx: EconomyTickContext): {
  deliveredOrders: { plotName: string; qty: number; itemId: ItemId }[];
  soldItems: { plotName: string; itemId: ItemId; qty: number; net: number }[];
  npcLandEvents: { plotName: string; action: 'buy' | 'release'; npcName: string }[];
  totalTaxCollected: number;
} {
  const deliveredOrders: { plotName: string; qty: number; itemId: ItemId }[] = [];
  const soldItems: { plotName: string; itemId: ItemId; qty: number; net: number }[] = [];
  const npcLandEvents: { plotName: string; action: 'buy' | 'release'; npcName: string }[] = [];
  let totalTaxCollected = 0;

  // 1. Evaluate aggregate road health from roadNetwork & disasters
  const segments = ctx.roadNetwork?.segments ?? [];
  let totalSeg = 0;
  let intactSeg = 0;
  for (let i = 0; i < segments.length; i++) {
    totalSeg++;
    if (segments[i].status === 'intact') intactSeg++;
  }
  const blockedSettlementIds = new Set<string>(ctx.roadNetwork?.disconnectedVillages ?? []);
  if (ctx.roadNetwork?.connectivity) {
    for (const [nodeId, conn] of Object.entries(ctx.roadNetwork.connectivity)) {
      if (!conn.connected) blockedSettlementIds.add(nodeId);
    }
  }
  const baseRoadHealth = totalSeg > 0 ? Math.round((intactSeg / totalSeg) * 100) : 92;
  const floodPenalty = (ctx.floodIntensity ?? 0) >= 0.28 ? Math.round((ctx.floodIntensity ?? 0) * 35) : 0;
  const tornadoPenalty = ctx.tornadoActive ? 28 : 0;
  const warCount = ctx.empire.politics.activeWars.length;
  const warPenalty = warCount > 0 ? Math.min(35, warCount * 15) : 0;
  const raidPenalty = ctx.raidActive ? 20 : 0;
  const globalRouteHealth = clamp(baseRoadHealth - floodPenalty - tornadoPenalty - warPenalty - raidPenalty, 8, 100);

  // 2. Compute dynamic village markets per settlement
  const allTargets = [
    ...(ctx.homeVillage
      ? [
          {
            id: ctx.homeVillage.id,
            name: ctx.homeVillage.name,
            productionBonus: ctx.homeVillage.productionBonus ?? 1,
            localCrisis: Boolean(ctx.homeVillage.underRaid || ctx.raidActive || ctx.tornadoActive),
          },
        ]
      : []),
    ...ctx.settlements.map((s) => ({
      id: s.id,
      name: s.name,
      productionBonus:
        s.specialty === 'farming' || s.specialty === 'farm'
          ? 1.18
          : s.specialty === 'mining' || s.specialty === 'mine'
            ? 1.12
            : 1.0,
      localCrisis: Boolean(
        (warCount > 0 && s.specialty === 'military') ||
          (ctx.tornadoActive && globalRouteHealth < 45) ||
          (s.shortageCount ?? 0) >= 2
      ),
    })),
  ];

  let avgVillageProduction = 1.0;
  for (let i = 0; i < allTargets.length; i++) {
    const v = allTargets[i];
    const isRouteBlocked =
      blockedSettlementIds.has(v.id) || (v.id === ctx.homeVillage?.id && globalRouteHealth < 58);
    const routeStatus: VillageRouteStatus = v.localCrisis
      ? 'crisis'
      : isRouteBlocked
        ? 'blocked'
        : 'connected';
    const routeHealth = v.localCrisis
      ? clamp(globalRouteHealth - 25, 10, 60)
      : isRouteBlocked
        ? clamp(globalRouteHealth - 15, 15, 65)
        : globalRouteHealth;
    avgVillageProduction += v.productionBonus;

    const cats = {} as Record<CommodityCategory, VillageCategoryQuote>;
    for (const cat of ['food', 'materials', 'tools'] as CommodityCategory[]) {
      const sMult = getSeasonCommodityMult(ctx.season, cat);
      let mult = sMult / Math.max(0.85, Math.min(1.25, v.productionBonus));
      let stockCap = 14;
      let reason = 'Rute ke Ibu Kota lancar';

      if (routeStatus === 'blocked') {
        mult *= cat === 'food' ? 0.72 : cat === 'materials' ? 0.78 : 0.88;
        stockCap = 18;
        reason = 'Rute ke kota terputus — surplus lokal (lebih murah)';
      } else if (routeStatus === 'crisis') {
        mult *= cat === 'food' ? 1.55 : cat === 'materials' ? 1.38 : 1.48;
        stockCap = 6;
        reason = 'Desa dalam krisis/gangguan — harga naik';
      } else if (routeHealth < 72) {
        mult *= 1.12;
        stockCap = 11;
        reason = 'Rute agak terganggu';
      }

      mult = clamp(mult, 0.62, 2.35);
      const deltaPct = Math.round((mult - 1) * 100);
      cats[cat] = {
        buyMult: Math.round(mult * 100) / 100,
        sellMult: Math.round(clamp(mult * (routeStatus === 'blocked' ? 0.82 : 1.0), 0.55, 2.2) * 100) / 100,
        trend: computeTrendFromDelta(deltaPct),
        deltaPct,
        stockCap,
        reason,
      };
    }

    state.villageMarkets[v.id] = {
      settlementId: v.id,
      settlementName: v.name,
      routeStatus,
      routeHealth,
      seasonMult: getSeasonCommodityMult(ctx.season, 'food'),
      isCrisis: v.localCrisis,
      categories: cats,
      lastUpdatedDay: ctx.day,
    };
  }
  avgVillageProduction = allTargets.length > 0 ? avgVillageProduction / (allTargets.length + 1) : 1;

  // 3. Update Capital commodity board (food, materials, tools)
  const emperorMult = ctx.empire.emperorCycle?.materialPriceMult ?? 1.0;
  for (const cat of ['food', 'materials', 'tools'] as CommodityCategory[]) {
    const entry = state.commodities[cat];
    const sMult = getSeasonCommodityMult(ctx.season, cat);
    const disruptionFactor =
      globalRouteHealth >= 80
        ? 0.96
        : globalRouteHealth >= 58
          ? 1.24
          : globalRouteHealth >= 35
            ? 1.78
            : 2.55;
    const supplyTarget = clamp(
      Math.round(globalRouteHealth * 0.78 * avgVillageProduction + (cat === 'food' && ctx.season === 'Autumn' ? 14 : 0)),
      10,
      98
    );
    const demandTarget = clamp(
      Math.round(52 + (warCount * 10) + (cat === 'food' && ctx.season === 'Winter' ? 18 : 0) + (cat === 'tools' && warCount > 0 ? 15 : 0)),
      25,
      98
    );
    entry.supply = Math.round(entry.supply * 0.55 + supplyTarget * 0.45);
    entry.demand = Math.round(entry.demand * 0.55 + demandTarget * 0.45);
    entry.routeHealth = globalRouteHealth;

    const supplyDemandRatio = clamp(entry.demand / Math.max(18, entry.supply), 0.75, 2.4);
    const combined = clamp(
      sMult * disruptionFactor * (0.72 + supplyDemandRatio * 0.34) * (cat === 'materials' ? clamp(emperorMult, 0.85, 1.8) : 1.0),
      0.7,
      3.4
    );
    entry.capitalPrice = Math.max(6, Math.round(entry.basePrice * combined));
    entry.marketAvgPrice = computeMarketAveragePrice(entry, state.rivalMerchants ?? []);
    entry.deltaPct = Math.round(((entry.capitalPrice - entry.basePrice) / Math.max(1, entry.basePrice)) * 100);
    entry.trend = computeTrendFromDelta(entry.deltaPct);
    entry.lastUpdatedDay = ctx.day;
  }

  // Evaluate player's current Wealth Hierarchy Rank perks
  const playerWealth = computePlayerMerchantWealth(ctx.playerCoins ?? 0, state);
  const rankDef = getMerchantRankForWealth(playerWealth);
  const rankTaxFactor = 1 - rankDef.taxDiscountPct / 100;
  const rankDemandBonus = rankDef.demandBonus;
  const activeWarTarget = state.priceWarTargetId ?? null;
  if (ctx.isNewDay && (state.priceWarDaysLeft ?? 0) > 0) {
    state.priceWarDaysLeft = Math.max(0, (state.priceWarDaysLeft ?? 0) - 1);
    if (state.priceWarDaysLeft <= 0) {
      state.priceWarTargetId = null;
      if (state.rivalMerchants) {
        for (const r of state.rivalMerchants) r.underPriceWar = false;
      }
    }
  }

  // 4. Tick owned Capital shops (ETA deliveries + shift open status + market-avg price curve)
  const dtSec = Math.max(1, ctx.elapsedSeconds);
  const isNightNow = Boolean(ctx.isNight);
  const rivalsList = state.rivalMerchants ?? [];

  for (let i = 0; i < state.plots.length; i++) {
    const plot = state.plots[i];
    if (!plot.owned) {
      // Simulate NPC-owned plot revenue/upkeep and bankrupt release
      if (plot.ownerType === 'npc' && plot.ownerNpcId) {
        const owner = rivalsList.find((r) => r.id === plot.ownerNpcId);
        if (!owner) {
          plot.ownerType = 'none';
          plot.ownerNpcId = null;
          plot.ownerNpcName = null;
          plot.stock = 0;
          plot.isOpen = false;
          plot.openReason = 'Kapling Kosong / Dijual';
          continue;
        }
        plot.ownerNpcWealth = Math.round(owner.wealth);
        plot.isOpen = true;
        plot.openReason = `Dikelola ${owner.name}`;
        const comm = state.commodities[plot.commodity];
        if (ctx.isNewDay) {
          const dailyGain = Math.round(
            (owner.underPriceWar ? -22 : 18) +
              (comm.trend === 'crisis' ? 16 : comm.trend === 'rising' ? 8 : 0) +
              (globalRouteHealth < 50 ? -18 : 0)
          );
          owner.wealth = Math.max(0, owner.wealth + dailyGain);
          owner.dailyRevenue = Math.max(0, owner.dailyRevenue + Math.max(0, dailyGain));
          plot.dailyRevenue = Math.max(0, dailyGain);
          plot.ownerNpcWealth = Math.round(owner.wealth);
          if (dailyGain <= 0 || owner.wealth < 150) {
            plot.npcInactivityDays = (plot.npcInactivityDays ?? 0) + 1;
          } else {
            plot.npcInactivityDays = Math.max(0, (plot.npcInactivityDays ?? 0) - 1);
          }
          // Release bankrupt or inactive plot back onto the market
          if (owner.wealth < 120 || (plot.npcInactivityDays ?? 0) >= 3) {
            npcLandEvents.push({ plotName: plot.name, action: 'release', npcName: owner.name });
            plot.ownerType = 'none';
            plot.ownerNpcId = null;
            plot.ownerNpcName = null;
            plot.ownerNpcWealth = 0;
            plot.stock = 0;
            plot.stockItems = {};
            plot.dailyRevenue = 0;
            plot.npcInactivityDays = 0;
            plot.isOpen = false;
            plot.openReason = 'Kapling Kosong / Dijual';
          }
        }
      } else {
        plot.ownerType = 'none';
        plot.isOpen = false;
        plot.openReason = 'Kapling Kosong / Dijual';
      }
      continue;
    }

    plot.ownerType = 'player';
    syncPlotStockItems(plot);

    // Advance delivery orders into exact stockItems slot
    for (let oi = plot.pendingOrders.length - 1; oi >= 0; oi--) {
      const ord = plot.pendingOrders[oi];
      ord.etaSeconds = Math.max(0, ord.etaSeconds - dtSec);
      if (ord.etaSeconds <= 0) {
        const added = addItemToPlotStock(plot, ord.itemId, ord.qty);
        deliveredOrders.push({ plotName: plot.name, qty: added || ord.qty, itemId: ord.itemId });
        plot.pendingOrders.splice(oi, 1);
      }
    }

    if (ctx.isNewDay) {
      plot.dailyRevenue = 0;
      plot.dailyTaxPaid = 0;
      for (const s of plot.staff) {
        const shiftWear = s.shift === 'penuh' ? -4 : 1;
        s.morale = clamp(s.morale + shiftWear, 20, 100);
      }
    }

    const eff = computeStaffEfficiency(plot.staff);
    const openInfo = computeShopOpenStatus(plot, isNightNow);
    plot.isOpen = openInfo.isOpen;
    plot.openReason = openInfo.reason;
    const staffOpenMult = openInfo.isOpen ? 1.0 : 0.16;

    const comm = state.commodities[plot.commodity];
    const marketAvgPrice = comm.marketAvgPrice ?? computeMarketAveragePrice(comm, rivalsList);
    const shopRefPrice = Math.max(4, Math.round(comm.capitalPrice * plot.priceMultiplier));
    const curve = evaluateShopPriceCurve(shopRefPrice, marketAvgPrice, comm.trend);
    plot.lastSalesStatus = curve.status;

    if (plot.stock > 0 && plot.stockItems) {
      // Strictly apply market-average sales curve probability (no forced Math.max(1) when overpriced!)
      if (Math.random() <= curve.sellChance) {
        const rawVolume =
          eff.sellRateMult *
          curve.salesFactor *
          rankDemandBonus *
          staffOpenMult *
          (dtSec / 11);
        const expectedUnits =
          curve.status === 'mahal'
            ? comm.trend === 'crisis'
              ? Math.min(1, Math.floor(rawVolume + 0.35))
              : Math.random() < 0.25
                ? 1
                : 0
            : curve.status === 'laris'
              ? Math.max(1, Math.round(rawVolume))
              : Math.floor(rawVolume + Math.random() * 0.75);

        let remainingToSell = Math.min(plot.stock, Math.max(0, expectedUnits));
        const itemKeys = Object.keys(plot.stockItems) as ItemId[];
        for (let ki = 0; ki < itemKeys.length && remainingToSell > 0; ki++) {
          const itemId = itemKeys[ki];
          const avail = plot.stockItems[itemId] ?? 0;
          if (avail <= 0) continue;
          const sold = Math.min(avail, remainingToSell);
          const unitSell = estimateItemMarketUnitPrice(itemId, state.commodities, plot.priceMultiplier);
          const gross = sold * unitSell;
          const baseTaxPct = plot.taxRatePct * rankTaxFactor * (1 - eff.taxMitigation);
          const effectiveTaxPct = Math.max(2, Math.round(baseTaxPct));
          const tax = Math.floor((gross * effectiveTaxPct) / 100);
          const net = Math.max(0, gross - tax);
          plot.stockItems[itemId] = avail - sold;
          if (plot.stockItems[itemId]! <= 0) delete plot.stockItems[itemId];
          plot.stock = Math.max(0, plot.stock - sold);
          plot.cashRegister += net;
          plot.dailyRevenue += gross;
          plot.dailyTaxPaid += tax;
          plot.totalRevenue = (plot.totalRevenue ?? 0) + gross;
          state.playerTotalRevenue = (state.playerTotalRevenue ?? 0) + gross;
          totalTaxCollected += tax;
          remainingToSell -= sold;
          soldItems.push({ plotName: plot.name, itemId, qty: sold, net });
        }
      }
    }
  }

  // 5. Simulate active rival merchants + periodic NPC vacant land purchasing
  for (let i = 0; i < rivalsList.length; i++) {
    const r = rivalsList[i];
    if (ctx.isNewDay) {
      r.dailyRevenue = 0;
      r.stock = Math.min(r.maxStock, r.stock + Math.round(4 + globalRouteHealth * 0.08));
      const baseP = r.personality === 'agresif' ? 0.94 : r.personality === 'mewah' ? 1.16 : 1.03;
      const trendShift = state.commodities[r.specialty].trend === 'crisis' ? 0.14 : state.commodities[r.specialty].trend === 'rising' ? 0.06 : 0;
      r.priceMultiplier = Math.round(clamp(baseP + trendShift + (Math.random() - 0.5) * 0.08, 0.85, 1.38) * 100) / 100;
    }
    const isUnderWar = activeWarTarget === r.id || Boolean(r.underPriceWar);
    r.underPriceWar = isUnderWar;
    if (r.stock > 0) {
      const comm = state.commodities[r.specialty];
      const warPenalty = isUnderWar ? 0.45 : 1.0;
      const rivalSold = Math.min(r.stock, Math.max(0, Math.round((dtSec / 18) * warPenalty * (comm.trend === 'crisis' ? 1.3 : 1.0))));
      if (rivalSold > 0) {
        const unitP = Math.max(6, Math.round(comm.capitalPrice * r.priceMultiplier * (isUnderWar ? 0.82 : 1.0)));
        const gross = rivalSold * unitP;
        const net = Math.round(gross * 0.78);
        r.stock -= rivalSold;
        r.dailyRevenue += gross;
        r.wealth += net;
      }
    } else if (Math.random() < 0.35) {
      r.stock = Math.min(r.maxStock, r.stock + 4);
    }
  }

  // Recompute marketAvgPrice after rival prices jitter
  for (const cat of ['food', 'materials', 'tools'] as CommodityCategory[]) {
    state.commodities[cat].marketAvgPrice = computeMarketAveragePrice(
      state.commodities[cat],
      rivalsList
    );
  }

  // Periodic NPC land acquisition (runs on new day, leaves at least 1 vacant plot when possible)
  if (ctx.isNewDay && rivalsList.length > 0) {
    const vacantPlots = state.plots.filter((p) => !p.owned && (p.ownerType ?? 'none') === 'none');
    if (vacantPlots.length > 1) {
      const shuffledPlots = [...vacantPlots].sort(() => Math.random() - 0.5);
      for (const vp of shuffledPlots) {
        const candidate = rivalsList
          .filter((r) => {
            if (r.underPriceWar) return false;
            if (r.wealth < vp.purchasePrice + 220) return false;
            if (!meetsMerchantRank(r.wealth, vp.requiredRank)) return false;
            const held = state.plots.filter((p) => p.ownerType === 'npc' && p.ownerNpcId === r.id).length;
            return held < 1;
          })
          .sort((a, b) => b.wealth - a.wealth)[0];
        if (candidate && Math.random() < 0.42) {
          candidate.wealth -= vp.purchasePrice;
          vp.ownerType = 'npc';
          vp.ownerNpcId = candidate.id;
          vp.ownerNpcName = candidate.name;
          vp.ownerNpcWealth = Math.round(candidate.wealth);
          vp.commodity = candidate.specialty;
          vp.priceMultiplier = candidate.priceMultiplier;
          vp.stock = 12;
          vp.npcInactivityDays = 0;
          vp.isOpen = true;
          vp.openReason = `Dikelola ${candidate.name}`;
          npcLandEvents.push({ plotName: vp.name, action: 'buy', npcName: candidate.name });
          break; // Max 1 NPC land purchase per day so world feels gradual & organic
        }
      }
    }
  }

  state.lastTickDay = ctx.day;
  state.lastTickSeconds += dtSec;
  return { deliveredOrders, soldItems, npcLandEvents, totalTaxCollected };
}

export interface VillageTradeTrendInfo {
  trend: PriceTrendStatus;
  deltaPct: number;
  buyMult: number;
  sellMult: number;
  routeStatus: VillageRouteStatus;
  stockCap: number;
  reason: string;
}

export function getVillageTradeTrend(
  empire: EmpireState | undefined,
  settlementId: string | undefined,
  itemId: ItemId,
  season: Season
): VillageTradeTrendInfo {
  const cat = classifyItemCommodity(itemId);
  const vm = settlementId ? empire?.capitalEconomy?.villageMarkets?.[settlementId] : undefined;
  const quote = vm?.categories?.[cat];
  if (quote && vm) {
    return {
      trend: quote.trend,
      deltaPct: quote.deltaPct,
      buyMult: quote.buyMult,
      sellMult: quote.sellMult,
      routeStatus: vm.routeStatus,
      stockCap: quote.stockCap,
      reason: quote.reason,
    };
  }
  const sMult = getSeasonCommodityMult(season, cat);
  const deltaPct = Math.round((sMult - 1) * 100);
  return {
    trend: computeTrendFromDelta(deltaPct),
    deltaPct,
    buyMult: Math.round(sMult * 100) / 100,
    sellMult: Math.round(sMult * 100) / 100,
    routeStatus: 'connected',
    stockCap: 12,
    reason: 'Rute ke Ibu Kota normal',
  };
}

/** Applies supply drop and price spike to Capital commodity board when a bandit raids a caravan. */
export function applyBanditSupplyShock(
  empire: EmpireState | undefined,
  itemId: ItemId,
  lostQty: number
): { category: CommodityCategory; newPrice: number; supplyDrop: number } | null {
  const state = empire?.capitalEconomy;
  if (!state) return null;
  const cat = classifyItemCommodity(itemId);
  const entry = state.commodities[cat];
  if (!entry) return null;
  const supplyDrop = Math.max(4, Math.min(24, Math.round(lostQty * 2.2)));
  entry.supply = clamp(entry.supply - supplyDrop, 8, 98);
  entry.routeHealth = clamp(entry.routeHealth - 6, 15, 100);
  const supplyDemandRatio = clamp(entry.demand / Math.max(16, entry.supply), 0.8, 2.5);
  entry.capitalPrice = Math.max(
    6,
    Math.round(Math.max(entry.capitalPrice * 1.09, entry.basePrice * (0.85 + supplyDemandRatio * 0.42)))
  );
  entry.marketAvgPrice = computeMarketAveragePrice(entry, state.rivalMerchants ?? []);
  entry.deltaPct = Math.round(((entry.capitalPrice - entry.basePrice) / Math.max(1, entry.basePrice)) * 100);
  entry.trend = computeTrendFromDelta(entry.deltaPct);
  return { category: cat, newPrice: entry.capitalPrice, supplyDrop };
}

