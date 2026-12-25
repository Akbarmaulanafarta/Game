import { ITEMS } from './constants';
import {
  classifyItemCommodity,
  computeMarketAveragePrice,
  computeTrendFromDelta,
  type CommodityCategory,
} from './capitalEconomy';
import { getLocalScarcityMult } from './worldRealism';
import type {
  BlackMarketState,
  CivilizationState,
  EmpireState,
  ImperialLocation,
  ItemId,
  RegionalCaravan,
  Season,
  VillageState,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export interface UnifiedPriceQuote {
  buyPrice: number;
  sellPrice: number;
  mult: number;
  trend: 'high' | 'low' | 'normal';
  category: CommodityCategory;
}

export interface WorldEconomyShockContext {
  floodIntensity?: number; // 0..1
  tornadoActive?: boolean;
  disconnectedVillages?: number;
  activeDragonDisaster?: boolean;
  animalCount?: number;
  magicLevel?: number;
  spiritEssence?: number;
  spiritGateUnlocked?: boolean;
  spiritBossDefeated?: boolean;
}

export interface MacroEconomySyncSummary {
  capitalFoodPrice: number;
  capitalMaterialsPrice: number;
  capitalToolsPrice: number;
  regionalAvgRatio: number;
  villageShortageCount: number;
  taxRoutedToEmpire: number;
  taxRoutedToTreasury: number;
  activeWars: number;
  smuggleDrainPct: number;
  activeCaravans: number;
  disasterStressPct: number;
  foodChainMult: number;
  arcaneDemandMult: number;
}

const ANIMAL_GOOD_IDS = new Set<string>([
  'raw_meat',
  'chicken_meat',
  'beef',
  'mutton',
  'salted_meat',
  'smoked_meat',
  'raw_fish',
  'egg',
  'milk',
  'leather',
  'wool',
  'feather',
  'honey',
]);

const ARCANE_ITEM_IDS = new Set<string>([
  'crystal',
  'mana_potion',
  'health_potion',
  'healing_herb',
  'sun_petal',
  'moon_leaf',
  'ancient_relic',
  'spirit_essence',
  'gem',
  'diamond',
  'ruby',
  'sapphire',
  'emerald',
]);

export function computeWorldEconomyShocks(shocks?: WorldEconomyShockContext): {
  disasterStressPct: number;
  disasterPriceMult: number;
  foodChainMult: number;
  arcaneDemandMult: number;
} {
  if (!shocks) {
    return {
      disasterStressPct: 0,
      disasterPriceMult: 1,
      foodChainMult: 1,
      arcaneDemandMult: 1,
    };
  }

  const flood = clamp(shocks.floodIntensity ?? 0, 0, 1);
  const tornado = shocks.tornadoActive ? 1 : 0;
  const disc = clamp(shocks.disconnectedVillages ?? 0, 0, 6);
  const dragon = shocks.activeDragonDisaster ? 1 : 0;

  const disasterStressPct = clamp(
    Math.round(flood * 26 + tornado * 18 + disc * 6 + dragon * 24),
    0,
    60
  );
  const disasterPriceMult = clamp(1 + disasterStressPct * 0.0045, 1, 1.27);

  // Wildlife scarcity raises animal/meat/leather prices; thriving herds lower them slightly
  let foodChainMult = 1.0;
  if (typeof shocks.animalCount === 'number') {
    if (shocks.animalCount < 20) foodChainMult = 1.2;
    else if (shocks.animalCount < 45) foodChainMult = 1.09;
    else if (shocks.animalCount > 95) foodChainMult = 0.94;
  }

  // Magic progression & Spirit Realm resonance lift arcane/relic/potion demand
  const magicLvl = Math.max(0, shocks.magicLevel ?? 0);
  const spiritEss = Math.max(0, shocks.spiritEssence ?? 0);
  const spiritBonus = (shocks.spiritGateUnlocked ? 0.05 : 0) + (shocks.spiritBossDefeated ? 0.08 : 0);
  const arcaneDemandMult = clamp(
    1 + Math.min(0.14, magicLvl * 0.015) + Math.min(0.12, spiritEss * 0.002) + spiritBonus,
    1,
    1.32
  );

  return {
    disasterStressPct,
    disasterPriceMult: Math.round(disasterPriceMult * 100) / 100,
    foodChainMult: Math.round(foodChainMult * 100) / 100,
    arcaneDemandMult: Math.round(arcaneDemandMult * 100) / 100,
  };
}

/**
 * Recomputes a single Capital commodity entry's price/delta/trend cleanly from its supply/demand/routeHealth.
 */
function refreshCapitalCommodity(empire: EmpireState, cat: CommodityCategory): void {
  const ce = empire.capitalEconomy;
  const entry = ce?.commodities?.[cat];
  if (!entry || !ce) return;
  const ratio = clamp(entry.demand / Math.max(16, entry.supply), 0.72, 2.35);
  const routePenalty = entry.routeHealth < 55 ? 1.24 : entry.routeHealth < 75 ? 1.09 : 1.0;
  const empMult = cat === 'materials' ? clamp(empire.emperorCycle?.materialPriceMult ?? 1.0, 0.85, 1.8) : 1.0;
  const combined = clamp((0.72 + ratio * 0.34) * routePenalty * empMult, 0.72, 3.2);
  entry.capitalPrice = Math.max(6, Math.round(entry.basePrice * combined));
  entry.marketAvgPrice = computeMarketAveragePrice(entry, ce.rivalMerchants ?? []);
  entry.deltaPct = Math.round(((entry.capitalPrice - entry.basePrice) / Math.max(1, entry.basePrice)) * 100);
  entry.trend = computeTrendFromDelta(entry.deltaPct);
}

/**
 * Finds the matching Capital commodity multiplier from regional markets for a given category.
 */
function getRegionalCategoryRatio(empire: EmpireState | undefined, cat: CommodityCategory): number {
  const markets = empire?.economy?.markets;
  if (!markets || markets.length === 0) return 1.0;
  let sum = 0;
  let count = 0;
  for (let i = 0; i < markets.length; i++) {
    const m = markets[i];
    if (classifyItemCommodity(m.itemId) !== cat) continue;
    const supplyMult = clamp(1.26 - m.supply * 0.0052, 0.8, 1.32);
    const demandMult = clamp(0.84 + m.demand * 0.0038, 0.84, 1.28);
    sum += supplyMult * demandMult;
    count++;
  }
  if (count === 0) return 1.0;
  return clamp(sum / count, 0.82, 1.38);
}

/**
 * Shared dynamic pricing bridge used across General Shop, Villager Shop, and Sell UI
 * so every price reacts coherently to Capital Market, Regional Markets, Village Scarcity,
 * War/Raid pressure, Emperor Cycle, and Royal Tax Rate.
 */
export function getUnifiedItemPriceQuote(
  itemId: ItemId,
  ctx: {
    empire?: EmpireState;
    village?: Partial<Pick<VillageState, 'level' | 'reputation' | 'raidActive' | 'localEconomy'>>;
    civilization?: Partial<Pick<CivilizationState, 'royalRule'>>;
    season?: Season;
    worldShocks?: WorldEconomyShockContext;
  }
): UnifiedPriceQuote {
  const def = ITEMS[itemId];
  const baseBuy = def ? (def.buyPrice ?? def.sellPrice * 2) : 20;
  const baseSell = def ? Math.max(1, def.sellPrice) : 10;
  const cat = classifyItemCommodity(itemId);

  const emp = ctx.empire;
  const ce = emp?.capitalEconomy;
  const comm = ce?.commodities?.[cat];

  // Capital market signal (softly damped so core gameplay stays balanced)
  const capRaw = comm ? comm.capitalPrice / Math.max(1, comm.basePrice) : 1.0;
  const capRatio = clamp(1 + (capRaw - 1) * 0.45, 0.84, 1.42);

  // Regional market signal
  const regRaw = getRegionalCategoryRatio(emp, cat);
  const regRatio = clamp(1 + (regRaw - 1) * 0.35, 0.88, 1.28);

  // Village local scarcity signal
  const localScarcity = getLocalScarcityMult(ctx.village as VillageState | undefined, itemId);
  const villageScarcity = clamp(1 + (localScarcity - 1) * 0.5, 0.9, 1.32);

  // War, raid & seasonal pressure
  const activeWars = emp?.politics?.activeWars?.length ?? 0;
  const warFactor = 1 + Math.min(0.2, activeWars * 0.06) + (ctx.village?.raidActive ? 0.08 : 0);
  const seasonFactor =
    ctx.season === 'Winter' && cat === 'food'
      ? 1.12
      : ctx.season === 'Autumn' && cat === 'food'
        ? 0.93
        : 1.0;

  // Royal rule tax / subsidy when player is King
  const rr = ctx.civilization?.royalRule;
  const royalTaxMult = rr?.isKing
    ? rr.taxRate === 'low'
      ? 0.94
      : rr.taxRate === 'high'
        ? 1.08
        : rr.taxRate === 'extreme'
          ? 1.18
          : 1.0
    : 1.0;
  const subsidyMult = rr?.subsidyActive && cat === 'food' ? 0.9 : 1.0;

  // Village level & reputation modifier
  const vLevel = ctx.village?.level ?? 1;
  const vRep = ctx.village?.reputation ?? 0;
  const repMod = vRep >= 50 ? 0.92 : vRep >= 20 ? 0.97 : vRep < 0 ? 1.16 : 1.0;
  const levelDiscount = Math.max(0.86, 1 - (vLevel - 1) * 0.025);

  const shocks = computeWorldEconomyShocks(ctx.worldShocks);
  const disasterMult =
    cat === 'food' || cat === 'materials' ? shocks.disasterPriceMult : clamp(1 + (shocks.disasterPriceMult - 1) * 0.5, 1, 1.15);
  const wildlifeMult = ANIMAL_GOOD_IDS.has(itemId) ? shocks.foodChainMult : 1.0;
  const arcaneMult =
    ARCANE_ITEM_IDS.has(itemId) || itemId.includes('spirit') || itemId.includes('rune') || itemId.includes('crystal')
      ? shocks.arcaneDemandMult
      : 1.0;

  const marketMult = clamp(
    capRatio * regRatio * villageScarcity * warFactor * seasonFactor * subsidyMult * disasterMult * wildlifeMult * arcaneMult,
    0.76,
    1.85
  );
  const buyMult = clamp(marketMult * royalTaxMult * repMod * levelDiscount, 0.72, 2.05);
  // Sell prices follow demand/scarcity too (great for arbitrage during shortages, disasters & wars!)
  const sellMult = clamp(1 + (marketMult - 1) * 0.78, 0.78, 1.85);

  const buyPrice = Math.max(2, Math.round(baseBuy * buyMult));
  const sellPrice = Math.max(1, Math.round(baseSell * sellMult));
  const trend: 'high' | 'low' | 'normal' = marketMult >= 1.1 ? 'high' : marketMult <= 0.91 ? 'low' : 'normal';

  return {
    buyPrice,
    sellPrice,
    mult: Math.round(marketMult * 100) / 100,
    trend,
    category: cat,
  };
}

/**
 * Adds a small supply relief to village.localEconomy.shortages when goods enter Elaria.
 */
function relieveVillageShortage(village: VillageState, itemId: ItemId, amount: number): void {
  const shortages = village.localEconomy?.shortages;
  if (!shortages || shortages.length === 0) return;
  for (let i = shortages.length - 1; i >= 0; i--) {
    const s = shortages[i];
    if (s.itemId === itemId || (classifyItemCommodity(itemId) === 'food' && (s.itemId === 'wheat' || s.itemId === 'carrot'))) {
      s.supply = clamp(s.supply + amount, 0, 100);
      if (s.supply >= 42) {
        shortages.splice(i, 1);
      } else {
        s.priceMult = clamp(Number((1 + (42 - s.supply) * 0.015).toFixed(2)), 1.05, 1.62);
      }
    }
  }
}

/**
 * Credits a resource directly to village stock when food/wood/stone/iron items are traded into the local market.
 */
function creditVillageStockFromItem(village: VillageState, itemId: ItemId, qty: number): void {
  const add = Math.max(0, Math.floor(qty));
  if (add <= 0) return;
  if (itemId === 'wood' || itemId === 'wood_plank') {
    village.wood = Math.min(9999, village.wood + add);
  } else if (itemId === 'stone' || itemId === 'sandstone') {
    village.stone = Math.min(9999, village.stone + add);
  } else if (itemId === 'iron_ore' || itemId === 'iron_ingot' || itemId === 'copper_ore') {
    village.iron = Math.min(9999, village.iron + add);
  } else if (
    itemId === 'apple' ||
    itemId === 'berry' ||
    itemId === 'carrot' ||
    itemId === 'potato' ||
    itemId === 'wheat' ||
    itemId === 'raw_fish' ||
    itemId === 'chicken_meat' ||
    itemId === 'beef' ||
    itemId === 'mutton' ||
    itemId === 'raw_meat' ||
    itemId === 'salted_meat' ||
    itemId === 'smoked_meat' ||
    itemId === 'corn_bread' ||
    itemId === 'honey'
  ) {
    village.food = Math.min(9999, village.food + add);
  }
}

/**
 * Shifts matching regional market supply/demand entries softly when a trade happens elsewhere.
 */
function nudgeRegionalMarketsForItem(
  empire: EmpireState,
  itemId: ItemId,
  supplyDelta: number,
  demandDelta: number
): void {
  const markets = empire.economy?.markets;
  if (!markets) return;
  let matchedExact = false;
  for (let i = 0; i < markets.length; i++) {
    const m = markets[i];
    if (m.itemId === itemId) {
      m.supply = clamp(m.supply + supplyDelta, 10, 100);
      m.demand = clamp(m.demand + demandDelta, 10, 100);
      matchedExact = true;
    }
  }
  if (!matchedExact) {
    const cat = classifyItemCommodity(itemId);
    for (let i = 0; i < markets.length; i++) {
      const m = markets[i];
      if (classifyItemCommodity(m.itemId) === cat) {
        m.supply = clamp(m.supply + Math.round(supplyDelta * 0.25), 10, 100);
        m.demand = clamp(m.demand + Math.round(demandDelta * 0.25), 10, 100);
        break;
      }
    }
  }
}

/**
 * Routes a tax contribution into the Imperial tax obligation (when vassal) or Royal Treasury (when King).
 */
export function routeTaxToEmpireOrTreasury(
  empire: EmpireState,
  civilization: CivilizationState,
  taxAmount: number
): { taxReduced: number; treasuryAdded: number } {
  const tax = Math.max(0, Math.floor(taxAmount));
  if (tax <= 0) return { taxReduced: 0, treasuryAdded: 0 };
  let remaining = tax;
  let taxReduced = 0;
  let treasuryAdded = 0;

  if (empire.villageStatus === 'vassal' && empire.taxDueGold > 0) {
    taxReduced = Math.min(empire.taxDueGold, remaining);
    empire.taxDueGold = Math.max(0, empire.taxDueGold - taxReduced);
    remaining -= taxReduced;
  }
  if (remaining > 0 && civilization.royalRule) {
    treasuryAdded = remaining;
    civilization.royalRule.royalTreasury = Math.min(999999, (civilization.royalRule.royalTreasury ?? 0) + treasuryAdded);
  }
  if (taxReduced > 0) {
    empire.empireRelation = clamp(empire.empireRelation + (taxReduced >= 15 ? 1 : 0), -100, 100);
  }
  return { taxReduced, treasuryAdded };
}

export type EconomyTxSource =
  | 'buy_shop'
  | 'sell_slot'
  | 'buy_villager'
  | 'buy_world_npc'
  | 'sell_world_npc'
  | 'buy_goblin'
  | 'regional_buy'
  | 'regional_sell'
  | 'contract_delivery'
  | 'livestock_empire'
  | 'livestock_villager'
  | 'livestock_black_market'
  | 'livestock_ogre'
  | 'capital_shop';

/**
 * Universal ripple effect called after ANY real economy transaction so every market,
 * village stock, settlement treasury, and Empire tax ledger stays genuinely connected.
 */
export function recordEconomyTransaction(ctx: {
  source: EconomyTxSource;
  itemId: ItemId;
  qty: number;
  goldAmount: number;
  empire?: EmpireState;
  village: VillageState;
  civilization: CivilizationState;
  blackMarket?: BlackMarketState;
  settlementId?: string;
}): void {
  const { source, itemId, qty, goldAmount, empire, village, civilization, blackMarket, settlementId } = ctx;
  const cat = classifyItemCommodity(itemId);
  const absQty = Math.max(1, Math.floor(qty));
  const ce = empire?.capitalEconomy;
  const comm = ce?.commodities?.[cat];

  const isPlayerBuying =
    source === 'buy_shop' ||
    source === 'buy_villager' ||
    source === 'buy_world_npc' ||
    source === 'buy_goblin' ||
    source === 'regional_buy';

  // 1. Shift Capital Commodity supply/demand softly
  if (comm && empire) {
    if (isPlayerBuying) {
      comm.supply = clamp(comm.supply - Math.min(8, Math.ceil(absQty * 0.45)), 8, 98);
      comm.demand = clamp(comm.demand + Math.min(6, Math.ceil(absQty * 0.35)), 12, 98);
    } else if (source === 'livestock_black_market') {
      // Selling off-book reduces official market supply slightly and boosts black-market demand
      comm.supply = clamp(comm.supply - Math.min(4, Math.ceil(absQty * 0.25)), 8, 98);
    } else {
      const supplyGain = source === 'contract_delivery' ? Math.min(12, Math.max(4, Math.ceil(absQty * 0.75))) : Math.min(10, Math.max(1, Math.ceil(absQty * 0.55)));
      comm.supply = clamp(comm.supply + supplyGain, 8, 98);
      comm.demand = clamp(comm.demand - Math.min(6, Math.ceil(absQty * 0.25)), 12, 98);
    }
    refreshCapitalCommodity(empire, cat);
  }

  // 2. Shift Regional Markets cross-link
  if (empire && source !== 'regional_buy' && source !== 'regional_sell') {
    if (isPlayerBuying) {
      nudgeRegionalMarketsForItem(empire, itemId, -Math.min(6, absQty), Math.min(5, Math.ceil(absQty * 0.6)));
    } else if (source !== 'livestock_black_market' && source !== 'livestock_ogre') {
      nudgeRegionalMarketsForItem(empire, itemId, Math.min(8, absQty), -Math.min(4, Math.ceil(absQty * 0.4)));
    }
  }

  // 3. Village gold / resource stock / shortage relief
  if (source === 'buy_shop') {
    village.gold = Math.min(999999, village.gold + Math.round(goldAmount * 0.35));
  } else if (source === 'sell_slot' || source === 'livestock_villager') {
    creditVillageStockFromItem(village, itemId, Math.ceil(absQty * 0.6));
    relieveVillageShortage(village, itemId, Math.max(3, absQty * 2));
  } else if (source === 'contract_delivery') {
    relieveVillageShortage(village, itemId, Math.max(6, absQty * 3));
    if (empire) {
      empire.empireRelation = clamp(empire.empireRelation + 2, -100, 100);
      empire.economy.tradeRouteBonus = clamp(empire.economy.tradeRouteBonus + 0.008, 0, 0.2);
    }
  } else if (source === 'livestock_empire') {
    creditVillageStockFromItem(village, itemId, 1);
    if (empire) {
      routeTaxToEmpireOrTreasury(empire, civilization, Math.max(1, Math.round(goldAmount * 0.1)));
    }
  } else if (source === 'regional_buy' || source === 'regional_sell') {
    if (ce && source === 'regional_sell') {
      ce.playerTotalRevenue = (ce.playerTotalRevenue ?? 0) + goldAmount;
    }
    if (empire) {
      const tariff = Math.max(1, Math.round(goldAmount * 0.06));
      routeTaxToEmpireOrTreasury(empire, civilization, tariff);
      empire.economy.tradeRouteBonus = clamp(empire.economy.tradeRouteBonus + 0.004, 0, 0.2);
    }
    if (source === 'regional_buy') {
      relieveVillageShortage(village, itemId, 4);
    }
  }

  // 4. Trade tax on formal transactions
  if (
    empire &&
    (source === 'buy_shop' ||
      source === 'sell_slot' ||
      source === 'buy_villager' ||
      source === 'buy_world_npc' ||
      source === 'sell_world_npc')
  ) {
    const rate = clamp(empire.taxRate || 10, 5, 35);
    const tariff = Math.max(0, Math.round((goldAmount * rate) / 300)); // ~3% net trade tariff
    if (tariff > 0) {
      routeTaxToEmpireOrTreasury(empire, civilization, tariff);
    }
  }

  // 5. Settlement resource stock sync when trading with a world NPC belonging to a settlement
  if (settlementId && (source === 'buy_world_npc' || source === 'sell_world_npc')) {
    const st = civilization.settlements.find((s) => s.id === settlementId);
    if (st) {
      if (source === 'buy_world_npc') {
        st.gold = Math.min(99999, st.gold + Math.round(goldAmount * 0.5));
      } else {
        st.gold = Math.max(0, st.gold - Math.round(goldAmount * 0.35));
        if (cat === 'food') st.food = Math.min(9999, st.food + absQty);
        else if (itemId === 'wood' || itemId === 'wood_plank') st.wood = Math.min(9999, st.wood + absQty);
        else if (itemId === 'stone' || itemId === 'sandstone') st.stone = Math.min(9999, st.stone + absQty);
        else if (itemId === 'iron_ore' || itemId === 'iron_ingot') st.iron = Math.min(9999, st.iron + absQty);
      }
    }
  }

  // 6. Black market heat & empire corruption feedback
  if (source === 'livestock_black_market' && blackMarket) {
    const heatAdd = itemId === 'human_flesh' ? 5 : 2;
    blackMarket.crimeHeat = clamp(blackMarket.crimeHeat + heatAdd, 0, 100);
    if (empire && itemId === 'human_flesh') {
      empire.corruptionScore = clamp(empire.corruptionScore + 1, 0, 100);
    }
  }
}

/**
 * Called whenever a physical RegionalCaravan completes a road delivery.
 * Feeds cargo into Capital Economy, Village stock/shortages, Destination Settlement, and Empire Tariff.
 */
export function applyCaravanDelivery(
  caravan: RegionalCaravan,
  dest: ImperialLocation,
  ctx: {
    empire: EmpireState;
    village: VillageState;
    civilization: CivilizationState;
  }
): { tariffGold: number; category: CommodityCategory } {
  const { empire, village, civilization } = ctx;
  const cat = classifyItemCommodity(caravan.cargoItem);
  const qty = Math.max(1, caravan.cargoQty);
  const ce = empire.capitalEconomy;

  // 1. Capital Economy supply & route health boost
  if (ce?.commodities?.[cat]) {
    const entry = ce.commodities[cat];
    entry.supply = clamp(entry.supply + Math.min(10, Math.max(4, Math.round(qty * 0.8))), 8, 98);
    entry.routeHealth = clamp(entry.routeHealth + 2, 10, 100);
    refreshCapitalCommodity(empire, cat);
  }

  // 2. Relieve home village shortage & add a small share if arriving at capital
  if (dest.kind === 'capital' || dest.id === 'emp_capital') {
    relieveVillageShortage(village, caravan.cargoItem, Math.max(4, Math.round(qty * 0.8)));
    creditVillageStockFromItem(village, caravan.cargoItem, Math.max(1, Math.round(qty * 0.25)));
  }

  // 3. Feed matching civilization settlement if any
  const nearestSt = civilization.settlements.find(
    (s) => Math.hypot(s.mapTx - dest.mapTx, s.mapTy - dest.mapTy) < 18
  );
  if (nearestSt) {
    if (cat === 'food') nearestSt.food = Math.min(9999, nearestSt.food + qty);
    else if (caravan.cargoItem === 'wood') nearestSt.wood = Math.min(9999, nearestSt.wood + qty);
    else if (caravan.cargoItem === 'stone' || caravan.cargoItem === 'sandstone') {
      nearestSt.stone = Math.min(9999, nearestSt.stone + qty);
    } else if (caravan.cargoItem === 'iron_ore' || caravan.cargoItem === 'copper_ore') {
      nearestSt.iron = Math.min(9999, nearestSt.iron + qty);
    }
    nearestSt.gold = Math.min(99999, nearestSt.gold + Math.round(qty * 3));
  }

  // 4. Trade tariff flowing into Empire tax obligation or Royal Treasury
  const cargoValue = Math.max(20, qty * Math.max(8, caravan.unitPrice));
  const tariffGold = Math.max(2, Math.round(cargoValue * 0.08));
  routeTaxToEmpireOrTreasury(empire, civilization, tariffGold);
  empire.economy.tradeRouteBonus = clamp(empire.economy.tradeRouteBonus + 0.003, 0, 0.2);

  return { tariffGold, category: cat };
}

/**
 * Daily macro synchronization pulling together:
 * - Civilization settlements (wars, surpluses, shortages)
 * - Regional Markets <-> Capital Commodity Board
 * - Black Market smuggling leakage & corruption
 * - Village shortages <-> Capital prices
 */
export function syncDailyMacroEconomy(ctx: {
  empire: EmpireState;
  village: VillageState;
  civilization: CivilizationState;
  blackMarket?: BlackMarketState;
  worldShocks?: WorldEconomyShockContext;
}): { smuggleDrainPct: number; activeWars: number; disasterStressPct: number; foodChainMult: number; arcaneDemandMult: number } {
  const { empire, village, civilization, blackMarket, worldShocks } = ctx;
  const ce = empire.capitalEconomy;
  const shocks = computeWorldEconomyShocks(worldShocks);
  if (!ce) {
    return {
      smuggleDrainPct: 0,
      activeWars: 0,
      disasterStressPct: shocks.disasterStressPct,
      foodChainMult: shocks.foodChainMult,
      arcaneDemandMult: shocks.arcaneDemandMult,
    };
  }

  // 1. Civilization war & production balance
  let warCount = empire.politics.activeWars.length;
  let foodSurplus = 0;
  let materialSurplus = 0;
  for (const s of civilization.settlements) {
    if (s.diplomacy === 'at_war') warCount++;
    if (s.food > 85) foodSurplus += 1;
    if (s.wood > 80 || s.stone > 80 || s.iron > 45) materialSurplus += 1;
    if (s.food < 30 && ce.commodities.food) {
      ce.commodities.food.demand = clamp(ce.commodities.food.demand + 4, 15, 98);
    }
  }

  // 2. Soft bidirectional coupling between Capital and Regional markets
  for (const cat of ['food', 'materials', 'tools'] as CommodityCategory[]) {
    const comm = ce.commodities[cat];
    if (!comm) continue;
    const regMarkets = empire.economy.markets.filter((m) => classifyItemCommodity(m.itemId) === cat);
    if (regMarkets.length > 0) {
      const avgRegSupply = regMarkets.reduce((sum, m) => sum + m.supply, 0) / regMarkets.length;
      const avgRegDemand = regMarkets.reduce((sum, m) => sum + m.demand, 0) / regMarkets.length;
      // 25% convergence so both boards breathe together
      comm.supply = Math.round(comm.supply * 0.75 + avgRegSupply * 0.25);
      comm.demand = Math.round(comm.demand * 0.75 + avgRegDemand * 0.25);
      // Push Capital signal gently back into regional markets
      for (const m of regMarkets) {
        m.supply = clamp(Math.round(m.supply * 0.85 + comm.supply * 0.15), 10, 98);
        m.demand = clamp(Math.round(m.demand * 0.85 + comm.demand * 0.15), 10, 98);
      }
    }

    if (cat === 'food' && foodSurplus > 0) {
      comm.supply = clamp(comm.supply + Math.min(8, foodSurplus * 2), 10, 98);
    }
    if (cat === 'materials' && materialSurplus > 0) {
      comm.supply = clamp(comm.supply + Math.min(8, materialSurplus * 2), 10, 98);
    }
    if (warCount > 0 && (cat === 'tools' || cat === 'food')) {
      comm.demand = clamp(comm.demand + Math.min(10, warCount * 3), 15, 98);
    }
  }

  // 3. Village shortages echo into Capital food/materials prices
  const vShortages = village.localEconomy?.shortages ?? [];
  if (vShortages.length > 0) {
    for (const sh of vShortages) {
      const cat = classifyItemCommodity(sh.itemId);
      const comm = ce.commodities[cat];
      if (comm) {
        comm.supply = clamp(comm.supply - 3, 8, 98);
        comm.demand = clamp(comm.demand + 3, 15, 98);
      }
    }
  }

  // 4. Black Market controlled smuggler routes drain formal supply slightly & feed corruption
  let smuggleDrainPct = 0;
  if (blackMarket) {
    const controlledRoutes = blackMarket.network.smugglerRoutes.filter((r) => r.controlled).length;
    const raidedSites = blackMarket.sites.filter((s) => s.raidedCooldownDays > 0).length;
    smuggleDrainPct = Math.min(18, controlledRoutes * 4 + Math.round(blackMarket.crimeHeat * 0.08));
    if (controlledRoutes > 0) {
      const drain = Math.min(6, controlledRoutes * 2);
      ce.commodities.materials.supply = clamp(ce.commodities.materials.supply - drain, 8, 98);
      ce.commodities.food.supply = clamp(ce.commodities.food.supply - Math.ceil(drain * 0.5), 8, 98);
      empire.corruptionScore = clamp(empire.corruptionScore + Math.min(2, controlledRoutes), 0, 100);
    }
    if (raidedSites > 0) {
      // Crackdowns temporarily push demand back onto official markets
      ce.commodities.tools.demand = clamp(ce.commodities.tools.demand + raidedSites * 2, 15, 98);
      empire.justiceScore = clamp(empire.justiceScore + 1, 0, 100);
    }
  }

  // 4b. Disasters, broken roads, wildlife scarcity & spirit/magic resonance feed into Capital markets
  if (shocks.disasterStressPct > 0) {
    const supplyHit = Math.min(10, Math.ceil(shocks.disasterStressPct * 0.16));
    const routeHit = Math.min(12, Math.ceil(shocks.disasterStressPct * 0.2));
    ce.commodities.food.supply = clamp(ce.commodities.food.supply - supplyHit, 8, 98);
    ce.commodities.materials.supply = clamp(ce.commodities.materials.supply - supplyHit, 8, 98);
    ce.commodities.food.routeHealth = clamp(ce.commodities.food.routeHealth - routeHit, 10, 100);
    ce.commodities.materials.routeHealth = clamp(ce.commodities.materials.routeHealth - routeHit, 10, 100);
  }
  if (shocks.foodChainMult > 1.05) {
    ce.commodities.food.demand = clamp(ce.commodities.food.demand + 4, 15, 98);
  } else if (shocks.foodChainMult < 0.96) {
    ce.commodities.food.supply = clamp(ce.commodities.food.supply + 3, 10, 98);
  }
  if (shocks.arcaneDemandMult > 1.05) {
    ce.commodities.tools.demand = clamp(
      ce.commodities.tools.demand + Math.min(6, Math.round((shocks.arcaneDemandMult - 1) * 28)),
      15,
      98
    );
  }

  // 5. Recompute final Capital prices after all cross-system nudges
  for (const cat of ['food', 'materials', 'tools'] as CommodityCategory[]) {
    refreshCapitalCommodity(empire, cat);
  }

  return {
    smuggleDrainPct,
    activeWars: warCount,
    disasterStressPct: shocks.disasterStressPct,
    foodChainMult: shocks.foodChainMult,
    arcaneDemandMult: shocks.arcaneDemandMult,
  };
}

/**
 * Lightweight live snapshot for UI status strips (zero mutation).
 */
export function buildMacroEconomySummary(ctx: {
  empire: EmpireState;
  village?: { localEconomy?: { shortages?: unknown[] } };
  blackMarket?: BlackMarketState;
  taxRoutedToEmpire?: number;
  taxRoutedToTreasury?: number;
  worldShocks?: WorldEconomyShockContext;
}): MacroEconomySyncSummary {
  const { empire, village, blackMarket, worldShocks } = ctx;
  const ce = empire.capitalEconomy;
  const regMarkets = empire.economy.markets;
  let regSum = 0;
  for (let i = 0; i < regMarkets.length; i++) {
    const m = regMarkets[i];
    regSum += clamp(1.26 - m.supply * 0.0052, 0.8, 1.32) * clamp(0.84 + m.demand * 0.0038, 0.84, 1.28);
  }
  const regionalAvgRatio = regMarkets.length > 0 ? Math.round((regSum / regMarkets.length) * 100) / 100 : 1.0;
  const controlledRoutes = blackMarket ? blackMarket.network.smugglerRoutes.filter((r) => r.controlled).length : 0;
  const smuggleDrainPct = blackMarket
    ? Math.min(18, controlledRoutes * 4 + Math.round(blackMarket.crimeHeat * 0.08))
    : 0;
  const shocks = computeWorldEconomyShocks(worldShocks);

  return {
    capitalFoodPrice: ce?.commodities?.food?.capitalPrice ?? 14,
    capitalMaterialsPrice: ce?.commodities?.materials?.capitalPrice ?? 18,
    capitalToolsPrice: ce?.commodities?.tools?.capitalPrice ?? 36,
    regionalAvgRatio,
    villageShortageCount: village?.localEconomy?.shortages?.length ?? 0,
    taxRoutedToEmpire: ctx.taxRoutedToEmpire ?? 0,
    taxRoutedToTreasury: ctx.taxRoutedToTreasury ?? 0,
    activeWars: empire.politics.activeWars.length,
    smuggleDrainPct,
    activeCaravans: empire.economy.caravans.filter((c) => !c.wrecked && c.status !== 'wrecked').length,
    disasterStressPct: shocks.disasterStressPct,
    foodChainMult: shocks.foodChainMult,
    arcaneDemandMult: shocks.arcaneDemandMult,
  };
}
