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

export interface CommodityMarketEntry {
  category: CommodityCategory;
  label: string;
  basePrice: number;
  capitalPrice: number;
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
  purchasePrice: number;
  taxRatePct: number;
  commodity: CommodityCategory;
  priceMultiplier: number; // 0.7..2.2
  stock: number;
  maxStock: number;
  cashRegister: number;
  dailyRevenue: number;
  dailyTaxPaid: number;
  staff: CapitalShopStaff[];
  pendingOrders: ShopDeliveryOrder[];
  offsetTx: number;
  offsetTy: number;
}

export interface CapitalEconomyState {
  commodities: Record<CommodityCategory, CommodityMarketEntry>;
  plots: CapitalShopPlot[];
  villageMarkets: Record<string, VillageMarketSnapshot>;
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

export const CAPITAL_PLOT_COORDS: Record<string, { offsetTx: number; offsetTy: number; district: string }> = {
  cap_plot_west: { offsetTx: -8.4, offsetTy: -1.6, district: 'Pasar Barat' },
  cap_plot_central: { offsetTx: -5.6, offsetTy: -1.6, district: 'Pasar Tengah' },
  cap_plot_east: { offsetTx: -2.9, offsetTy: -1.6, district: 'Pasar Timur' },
};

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
        cashRegister: 0,
        dailyRevenue: 0,
        dailyTaxPaid: 0,
        staff: [],
        pendingOrders: [],
        offsetTx: -8.4,
        offsetTy: -1.6,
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
        cashRegister: 0,
        dailyRevenue: 0,
        dailyTaxPaid: 0,
        staff: [],
        pendingOrders: [],
        offsetTx: -5.6,
        offsetTy: -1.6,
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
        cashRegister: 0,
        dailyRevenue: 0,
        dailyTaxPaid: 0,
        staff: [],
        pendingOrders: [],
        offsetTx: -2.9,
        offsetTy: -1.6,
      },
    ],
    villageMarkets: {},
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
    for (const p of ce.plots) {
      if (!Array.isArray(p.staff)) p.staff = [];
      if (!Array.isArray(p.pendingOrders)) p.pendingOrders = [];
      if (!Number.isFinite(p.priceMultiplier)) p.priceMultiplier = 1.0;
      if (!Number.isFinite(p.stock)) p.stock = 0;
      if (!Number.isFinite(p.maxStock) || p.maxStock <= 0) p.maxStock = 40;
      if (!Number.isFinite(p.cashRegister)) p.cashRegister = 0;
      // Safe migration: align plot coordinates to physical shop buildings inside Capital Market District
      const target = CAPITAL_PLOT_COORDS[p.id];
      if (target) {
        p.offsetTx = target.offsetTx;
        p.offsetTy = target.offsetTy;
        p.district = target.district;
      }
    }
  }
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
 * Computes dynamic village -> capital commodity prices, route health, shop sales, and delivery ETAs.
 */
export function tickCapitalEconomy(state: CapitalEconomyState, ctx: EconomyTickContext): {
  deliveredOrders: { plotName: string; qty: number; itemId: ItemId }[];
  totalTaxCollected: number;
} {
  const deliveredOrders: { plotName: string; qty: number; itemId: ItemId }[] = [];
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
        // Key design requirement: when route to Capital is blocked AND village is safe -> LOCAL SURPLUS!
        mult *= cat === 'food' ? 0.72 : cat === 'materials' ? 0.78 : 0.88;
        stockCap = 18;
        reason = 'Rute ke kota terputus — surplus lokal (lebih murah)';
      } else if (routeStatus === 'crisis') {
        // Village itself is under raid/disaster/crisis -> prices rise & stock tightens!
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
    // Disruption spikes Capital prices sharply when routes break down!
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
    entry.deltaPct = Math.round(((entry.capitalPrice - entry.basePrice) / Math.max(1, entry.basePrice)) * 100);
    entry.trend = computeTrendFromDelta(entry.deltaPct);
    entry.lastUpdatedDay = ctx.day;
  }

  // 4. Tick owned Capital shops (ETA deliveries + gradual sales + staff morale)
  const dtSec = Math.max(1, ctx.elapsedSeconds);
  for (let i = 0; i < state.plots.length; i++) {
    const plot = state.plots[i];
    if (!plot.owned) continue;

    // Advance delivery orders (stock NEVER arrives instantly!)
    for (let oi = plot.pendingOrders.length - 1; oi >= 0; oi--) {
      const ord = plot.pendingOrders[oi];
      ord.etaSeconds = Math.max(0, ord.etaSeconds - dtSec);
      if (ord.etaSeconds <= 0) {
        const added = Math.min(ord.qty, Math.max(0, plot.maxStock - plot.stock));
        plot.stock += added;
        deliveredOrders.push({ plotName: plot.name, qty: added || ord.qty, itemId: ord.itemId });
        plot.pendingOrders.splice(oi, 1);
      }
    }

    if (ctx.isNewDay) {
      plot.dailyRevenue = 0;
      plot.dailyTaxPaid = 0;
      // Gentle staff morale shift based on shift load & wage
      for (const s of plot.staff) {
        const shiftWear = s.shift === 'penuh' ? -4 : 1;
        s.morale = clamp(s.morale + shiftWear, 20, 100);
      }
    }

    const eff = computeStaffEfficiency(plot.staff);
    const comm = state.commodities[plot.commodity];
    // Lower price relative to capitalPrice sells faster; overpriced slows sales
    const priceAppeal = clamp(1.35 - (plot.priceMultiplier - 1.0) * 1.1, 0.18, 1.75);
    const routeDemandBoost = comm.trend === 'crisis' ? 1.55 : comm.trend === 'rising' ? 1.25 : 1.0;

    if (plot.stock > 0) {
      const expectedUnits = Math.max(
        1,
        Math.round(eff.sellRateMult * priceAppeal * routeDemandBoost * (dtSec / 14))
      );
      const sold = Math.min(plot.stock, expectedUnits);
      if (sold > 0) {
        const unitSell = Math.max(4, Math.round(comm.capitalPrice * plot.priceMultiplier));
        const gross = sold * unitSell;
        const effectiveTaxPct = Math.max(4, Math.round(plot.taxRatePct * (1 - eff.taxMitigation)));
        const tax = Math.floor((gross * effectiveTaxPct) / 100);
        const net = Math.max(0, gross - tax);
        plot.stock -= sold;
        plot.cashRegister += net;
        plot.dailyRevenue += gross;
        plot.dailyTaxPaid += tax;
        totalTaxCollected += tax;
      }
    }
  }

  state.lastTickDay = ctx.day;
  state.lastTickSeconds += dtSec;
  return { deliveredOrders, totalTaxCollected };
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
