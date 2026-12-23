import { ITEMS, TILE_SIZE } from './constants';
import { moveSmoothWithSteering } from './walkAnim';
import type {
  EmpireState,
  ImperialLocation,
  ItemId,
  RegionalBiomeKey,
  RegionalCaravan,
  RegionalEconomyState,
  RegionalMarketPrice,
  Season,
} from './types';

export const REGION_LABELS: Record<RegionalBiomeKey, string> = {
  forest_meadow: 'Hutan & Padang Rumput',
  desert: 'Gurun',
  coastal: 'Pantai & Pesisir',
  mountain: 'Pegunungan',
  swamp: 'Rawa',
};

export const REGIONAL_COMMODITIES: Record<RegionalBiomeKey, ItemId[]> = {
  forest_meadow: ['apple', 'wood', 'mushroom', 'medicinal_herb', 'honey', 'livestock_produce'],
  desert: ['desert_sand', 'cactus', 'desert_mineral', 'sandstone', 'desert_spice'],
  coastal: ['raw_fish', 'shell', 'pearl', 'sea_salt', 'kelp'],
  mountain: ['stone', 'iron_ore', 'copper_ore', 'gold_ore', 'crystal', 'rare_mineral'],
  swamp: ['medicinal_herb', 'rare_mushroom', 'alchemy_reagent', 'toxic_plant'],
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function createInitialRegionalEconomy(locations: ImperialLocation[]): RegionalEconomyState {
  const markets: RegionalMarketPrice[] = [];
  const regions = Object.keys(REGIONAL_COMMODITIES) as RegionalBiomeKey[];

  for (const reg of regions) {
    for (const itemId of REGIONAL_COMMODITIES[reg]) {
      const def = ITEMS[itemId];
      markets.push({
        region: reg,
        itemId,
        supply: 62 + ((itemId.charCodeAt(0) * 7) % 24),
        demand: 44 + ((itemId.charCodeAt(1) * 5) % 28),
        basePrice: def ? Math.max(10, def.sellPrice) : 20,
      });
    }
  }

  const loc = (id: string) => locations.find((l) => l.id === id) ?? locations[0];
  const cap = loc('emp_capital');
  const des = loc('emp_desert');
  const mtn = loc('emp_mountain');
  const cst = loc('emp_port');
  const swp = loc('emp_swamp');

  const caravans: RegionalCaravan[] = [
    {
      id: 'car_desert_cap',
      name: 'Karavan Rempah Gurun',
      fromLocationId: des.id,
      toLocationId: cap.id,
      tx: des.mapTx,
      ty: des.mapTy,
      targetTx: cap.mapTx,
      targetTy: cap.mapTy,
      cargoItem: 'desert_spice',
      cargoQty: 6,
      unitPrice: 54,
      speedTilesPerSec: 1.5,
      status: 'traveling',
      tradeTimer: 0,
    },
    {
      id: 'car_mtn_cap',
      name: 'Karavan Bijih Besi & Emas',
      fromLocationId: mtn.id,
      toLocationId: cap.id,
      tx: mtn.mapTx,
      ty: mtn.mapTy,
      targetTx: cap.mapTx,
      targetTy: cap.mapTy,
      cargoItem: 'copper_ore',
      cargoQty: 8,
      unitPrice: 28,
      speedTilesPerSec: 1.35,
      status: 'traveling',
      tradeTimer: 0,
    },
    {
      id: 'car_port_swp',
      name: 'Karavan Garam Pesisir',
      fromLocationId: cst.id,
      toLocationId: swp.id,
      tx: cst.mapTx,
      ty: cst.mapTy,
      targetTx: swp.mapTx,
      targetTy: swp.mapTy,
      cargoItem: 'sea_salt',
      cargoQty: 10,
      unitPrice: 18,
      speedTilesPerSec: 1.45,
      status: 'traveling',
      tradeTimer: 0,
    },
  ];

  return {
    markets,
    caravans,
    tradeRouteBonus: 0,
  };
}

export interface RegionalPriceResult {
  buyPrice: number;
  sellPrice: number;
  availabilityMult: number;
  distanceMult: number;
  demandMult: number;
  seasonMult: number;
  warMult: number;
  scarcityMult: number;
}

/**
 * Computes inter-regional commodity price based on availability, distance,
 * market demand, season, war conditions, scarcity, and trade routes.
 */
export function computeRegionalPrice(
  entry: RegionalMarketPrice,
  ctx: {
    playerTx: number;
    playerTy: number;
    location: ImperialLocation;
    season: Season;
    empire: EmpireState;
  }
): RegionalPriceResult {
  const { playerTx, playerTy, location, season, empire } = ctx;
  const isNative = location.region === entry.region;

  // High supply lowers price; scarcity raises price
  const availabilityMult = clamp(1.32 - entry.supply * 0.0065, 0.72, 1.42);
  const scarcityMult = entry.supply < 30 ? 1.24 : entry.supply < 45 ? 1.1 : 1.0;

  // Distance between player/village and target regional market
  const distTiles = Math.hypot(location.mapTx - playerTx, location.mapTy - playerTy);
  const distanceMult = clamp(1 + (isNative ? 0 : 0.14) + Math.min(0.28, distTiles * 0.0014) - empire.economy.tradeRouteBonus, 0.9, 1.42);

  // Market demand
  const demandMult = clamp(0.8 + entry.demand * 0.0055, 0.8, 1.42);

  // Seasonal influence
  let seasonMult = 1.0;
  if (season === 'Winter' && (entry.itemId === 'medicinal_herb' || entry.itemId === 'honey' || entry.itemId === 'livestock_produce' || entry.itemId === 'apple')) {
    seasonMult = 1.22;
  } else if (season === 'Summer' && (entry.itemId === 'cactus' || entry.itemId === 'sea_salt')) {
    seasonMult = 0.88;
  } else if (season === 'Autumn' && (entry.itemId === 'mushroom' || entry.itemId === 'rare_mushroom')) {
    seasonMult = 0.86;
  } else if (season === 'Spring' && entry.itemId === 'medicinal_herb') {
    seasonMult = 0.85;
  }

  // War & political crisis push prices up
  const warCount = empire.politics.activeWars.length + (empire.politics.crisis !== 'none' ? 1 : 0);
  const warMult = clamp(1 + warCount * 0.12, 1, 1.5);

  // Emperor 7-day succession personality (evil king spikes raw material prices!) & player coalition modifier
  const cycleMult = empire.emperorCycle?.materialPriceMult ?? 1.0;
  const coalitionCand = empire.emperorCycle?.candidates.find((c) => c.id === empire.politics.coalitionId);
  const coalitionPriceMod = coalitionCand ? coalitionCand.priceMod : 1.0;
  const rawMaterialMult = clamp(cycleMult * coalitionPriceMod, 0.72, 2.2);

  const combined = entry.basePrice * availabilityMult * distanceMult * demandMult * seasonMult * warMult * scarcityMult * rawMaterialMult;
  return {
    buyPrice: Math.max(6, Math.round(combined * 1.15)),
    sellPrice: Math.max(4, Math.round(combined * 0.92)),
    availabilityMult: Math.round(availabilityMult * 100) / 100,
    distanceMult: Math.round(distanceMult * 100) / 100,
    demandMult: Math.round(demandMult * 100) / 100,
    seasonMult: Math.round(seasonMult * 100) / 100,
    warMult: Math.round(warMult * 100) / 100,
    scarcityMult: Math.round(scarcityMult * 100) / 100,
  };
}

export interface CaravanSteerOptions {
  isSolidAt?: (wx: number, wy: number) => boolean;
  isRoadAt?: (wx: number, wy: number) => boolean;
}

const _caravanPosScratch = { x: 0, y: 0 };

export function stepRegionalCaravans(
  economy: RegionalEconomyState,
  locations: ImperialLocation[],
  dt: number,
  opts?: CaravanSteerOptions
): { delivered?: string } {
  const safeDt = dt > 0 ? (dt > 0.05 ? 0.05 : dt) : 0;
  if (safeDt <= 0) return {};
  let delivered: string | undefined;
  for (let i = 0; i < economy.caravans.length; i++) {
    const c = economy.caravans[i];
    if (c.status === 'trading') {
      c.moving = false;
      c.speedPx = 0;
      c.tradeTimer -= safeDt;
      if (c.tradeTimer <= 0) {
        const prevFrom = c.fromLocationId;
        c.fromLocationId = c.toLocationId;
        c.toLocationId = prevFrom;
        const dest = locations.find((l) => l.id === c.toLocationId) ?? locations[0];
        const orig = locations.find((l) => l.id === c.fromLocationId) ?? locations[0];
        c.targetTx = dest.mapTx;
        c.targetTy = dest.mapTy;
        const scarceAtDest = economy.markets.find((m) => m.region === dest.region && m.supply < 35);
        if (scarceAtDest && orig.specialties.includes(scarceAtDest.itemId)) {
          c.cargoItem = scarceAtDest.itemId;
        } else if (orig.specialties.length > 0) {
          c.cargoItem = orig.specialties[Math.floor(Math.random() * orig.specialties.length)];
        }
        c.cargoQty = 5 + Math.floor(Math.random() * 6);
        c.unitPrice = Math.max(10, (ITEMS[c.cargoItem]?.sellPrice ?? 20) + 6);
        c.status = 'traveling';
      }
      continue;
    }

    const dxT = c.targetTx - c.tx;
    const dyT = c.targetTy - c.ty;
    const distT = Math.hypot(dxT, dyT);
    if (distT <= 1.5) {
      c.status = 'trading';
      c.moving = false;
      c.speedPx = 0;
      c.tradeTimer = 8;
      const dest = locations.find((l) => l.id === c.toLocationId);
      if (dest) {
        const mkt = economy.markets.find((m) => m.region === dest.region && m.itemId === c.cargoItem);
        if (mkt) mkt.supply = clamp(mkt.supply + 5, 10, 100);
        delivered = `${c.name} tiba di ${dest.name} membawa ${ITEMS[c.cargoItem]?.name ?? c.cargoItem}`;
      }
      continue;
    }

    const startPxX = (c.tx + 0.5) * TILE_SIZE;
    const startPxY = (c.ty + 0.5) * TILE_SIZE;
    const goalPxX = (c.targetTx + 0.5) * TILE_SIZE;
    const goalPxY = (c.targetTy + 0.5) * TILE_SIZE;
    const speedPx = c.speedTilesPerSec * TILE_SIZE;

    if (opts?.isSolidAt) {
      _caravanPosScratch.x = startPxX;
      _caravanPosScratch.y = startPxY;
      moveSmoothWithSteering(_caravanPosScratch, goalPxX, goalPxY, speedPx, safeDt, {
        isSolidAt: opts.isSolidAt,
        isRoadAt: opts.isRoadAt,
        lookAhead: 24,
      });
      c.tx = _caravanPosScratch.x / TILE_SIZE - 0.5;
      c.ty = _caravanPosScratch.y / TILE_SIZE - 0.5;
    } else {
      c.tx += (dxT / distT) * c.speedTilesPerSec * safeDt;
      c.ty += (dyT / distT) * c.speedTilesPerSec * safeDt;
    }

    const endPxX = (c.tx + 0.5) * TILE_SIZE;
    const endPxY = (c.ty + 0.5) * TILE_SIZE;
    const mx = endPxX - startPxX;
    const my = endPxY - startPxY;
    const movedPx = Math.hypot(mx, my);
    if (movedPx > 0.04) {
      c.moving = true;
      c.speedPx = movedPx / safeDt;
      // Wheel spoke rotation strictly proportional to actual distance rolled (radius ~4.5px)
      c.wheelAngle = ((c.wheelAngle ?? 0) + movedPx / 4.5) % (Math.PI * 200);
      c.stridePhase = ((c.stridePhase ?? 0) + movedPx * 0.24) % (Math.PI * 200);
      c.suspensionPhase = ((c.suspensionPhase ?? 0) + movedPx * 0.32) % (Math.PI * 200);
      // Smooth 4-way facing hysteresis (prevents diagonal flickering)
      const adx = mx < 0 ? -mx : mx;
      const ady = my < 0 ? -my : my;
      const cur = c.facing ?? 'right';
      const isHoriz = cur === 'left' || cur === 'right';
      if (isHoriz ? ady > adx * 1.25 : adx > ady * 1.25) {
        c.facing = isHoriz ? (my < 0 ? 'up' : 'down') : (mx < 0 ? 'left' : 'right');
      } else if (isHoriz) {
        c.facing = mx < 0 ? 'left' : 'right';
      } else {
        c.facing = my < 0 ? 'up' : 'down';
      }
    } else {
      c.moving = false;
      c.speedPx = 0;
    }
  }
  return { delivered };
}

export function advanceRegionalEconomyDay(economy: RegionalEconomyState, day = 1): void {
  const alerts: { region: RegionalMarketPrice['region']; itemId: RegionalMarketPrice['itemId']; supply: number; day: number }[] = [];
  for (const m of economy.markets) {
    // Organic supply/demand drift each day
    const sDelta = Math.round((Math.random() - 0.45) * 14);
    const dDelta = Math.round((Math.random() - 0.48) * 12);
    m.supply = clamp(m.supply + sDelta, 15, 98);
    m.demand = clamp(m.demand + dDelta, 15, 98);
    if (m.supply < 32 && alerts.length < 4) {
      alerts.push({ region: m.region, itemId: m.itemId, supply: m.supply, day });
    }
  }
  economy.scarcityAlerts = alerts;
}
