import { ITEMS, TILE_SIZE } from './constants';
import {
  findNearestRoadPoint,
  findRoadPathWaypoints,
  type RoadNetworkState,
} from './roadsAndDisasters';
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

  const loc = (id: string, fallbackIdx = 0) =>
    locations.find((l) => l.id === id) ?? locations[Math.min(fallbackIdx, locations.length - 1)] ?? locations[0];
  const cap = loc('emp_capital', 0);
  const des = loc('emp_desert', Math.min(1, locations.length - 1));
  const mtn = loc('emp_mountain', Math.min(2, locations.length - 1));
  const cst = loc('emp_port', Math.min(3, locations.length - 1));
  const swp = loc('emp_swamp', Math.min(4, locations.length - 1));

  const caravans: RegionalCaravan[] = [];
  const pushCaravan = (
    id: string,
    name: string,
    from: ImperialLocation,
    to: ImperialLocation,
    cargoItem: ItemId,
    cargoQty: number,
    unitPrice: number,
    speedTilesPerSec: number
  ) => {
    if (!from || !to || from.id === to.id) return;
    caravans.push({
      id,
      name,
      fromLocationId: from.id,
      toLocationId: to.id,
      tx: from.mapTx,
      ty: from.mapTy,
      targetTx: to.mapTx,
      targetTy: to.mapTy,
      cargoItem,
      cargoQty,
      unitPrice,
      speedTilesPerSec,
      status: 'traveling',
      tradeTimer: 0,
    });
  };
  pushCaravan('car_desert_cap', 'Karavan Rempah Gurun', des, cap, 'desert_spice', 6, 54, 1.5);
  pushCaravan('car_mtn_cap', 'Karavan Bijih Besi & Emas', mtn, cap, 'copper_ore', 8, 28, 1.35);
  pushCaravan('car_port_swp', 'Karavan Garam Pesisir', cst, swp, 'sea_salt', 10, 18, 1.45);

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
  roadNet?: RoadNetworkState;
}

function updateCaravanFacing(c: RegionalCaravan, mx: number, my: number): void {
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
}

function ensureCaravanRoadRoute(
  c: RegionalCaravan,
  roadNet: RoadNetworkState | undefined
): { tx: number; ty: number }[] | null {
  if (!roadNet || !roadNet.nodes.length || !roadNet.segments.length) return null;
  const sig = `${c.fromLocationId}->${c.toLocationId}:${roadNet.lastBuildSignature}`;
  if (
    c.routeWaypoints &&
    c.routeWaypoints.length > 0 &&
    c.routeSignature === sig &&
    typeof c.routeIdx === 'number' &&
    c.routeIdx < c.routeWaypoints.length
  ) {
    return c.routeWaypoints;
  }
  const wps = findRoadPathWaypoints(roadNet, c.tx, c.ty, c.targetTx, c.targetTy, 1.8);
  if (wps.length > 0) {
    c.routeWaypoints = wps;
    c.routeSignature = sig;
    // Choose the waypoint closest to current caravan position to avoid snapping backward if mid-road
    let bestIdx = 0;
    let bestD = Infinity;
    for (let i = 0; i < wps.length; i++) {
      const d = (wps[i].tx - c.tx) ** 2 + (wps[i].ty - c.ty) ** 2;
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    c.routeIdx = bestIdx;
    // If caravan drifted off-road (e.g. legacy save mid-field), snap cleanly back onto the paved road!
    if (bestD > 2.2 * 2.2) {
      c.tx = wps[bestIdx].tx;
      c.ty = wps[bestIdx].ty;
    }
    return wps;
  }
  return null;
}

export function stepRegionalCaravans(
  economy: RegionalEconomyState,
  locations: ImperialLocation[],
  dt: number,
  opts?: CaravanSteerOptions
): { delivered?: string; arrivedCaravan?: { caravan: RegionalCaravan; dest: ImperialLocation } } {
  const safeDt = dt > 0 ? (dt > 0.05 ? 0.05 : dt) : 0;
  if (safeDt <= 0) return {};
  let delivered: string | undefined;
  let arrivedCaravan: { caravan: RegionalCaravan; dest: ImperialLocation } | undefined;
  const roadNet = opts?.roadNet;

  for (let i = 0; i < economy.caravans.length; i++) {
    const c = economy.caravans[i];

    // Wrecked caravan waiting to be replaced by a fresh caravan from its origin city
    if (c.status === 'wrecked' || c.wrecked) {
      c.moving = false;
      c.speedPx = 0;
      c.respawnTimer = (c.respawnTimer ?? 50) - safeDt;
      if (c.respawnTimer <= 0) {
        const orig = locations.find((l) => l.id === c.fromLocationId) ?? locations[0];
        const dest = locations.find((l) => l.id === c.toLocationId) ?? locations[0];
        c.wrecked = false;
        c.status = 'traveling';
        c.respawnTimer = 0;
        const nearStart = roadNet ? findNearestRoadPoint(roadNet, orig.mapTx, orig.mapTy) : null;
        c.tx = nearStart ? nearStart.tx : orig.mapTx;
        c.ty = nearStart ? nearStart.ty : orig.mapTy;
        c.targetTx = dest.mapTx;
        c.targetTy = dest.mapTy;
        c.routeWaypoints = undefined;
        c.routeIdx = 0;
        c.routeSignature = undefined;
        if (orig.specialties.length > 0) {
          c.cargoItem = orig.specialties[Math.floor(Math.random() * orig.specialties.length)];
        }
        c.cargoQty = 5 + Math.floor(Math.random() * 6);
        c.unitPrice = Math.max(10, (ITEMS[c.cargoItem]?.sellPrice ?? 20) + 6);
        ensureCaravanRoadRoute(c, roadNet);
      }
      continue;
    }

    if (c.status === 'trading') {
      c.moving = false;
      c.speedPx = 0;
      c.idlePhase = ((c.idlePhase ?? 0) + safeDt * 1.9) % (Math.PI * 200);
      c.tradeTimer -= safeDt;
      if (c.tradeTimer <= 0) {
        const prevFrom = c.fromLocationId;
        c.fromLocationId = c.toLocationId;
        c.toLocationId = prevFrom;
        const dest = locations.find((l) => l.id === c.toLocationId) ?? locations[0];
        const orig = locations.find((l) => l.id === c.fromLocationId) ?? locations[0];
        c.targetTx = dest.mapTx;
        c.targetTy = dest.mapTy;
        c.routeWaypoints = undefined;
        c.routeIdx = 0;
        c.routeSignature = undefined;
        const scarceAtDest = economy.markets.find((m) => m.region === dest.region && m.supply < 35);
        if (scarceAtDest && orig.specialties.includes(scarceAtDest.itemId)) {
          c.cargoItem = scarceAtDest.itemId;
        } else if (orig.specialties.length > 0) {
          c.cargoItem = orig.specialties[Math.floor(Math.random() * orig.specialties.length)];
        }
        c.cargoQty = 5 + Math.floor(Math.random() * 6);
        c.unitPrice = Math.max(10, (ITEMS[c.cargoItem]?.sellPrice ?? 20) + 6);
        c.status = 'traveling';
        ensureCaravanRoadRoute(c, roadNet);
      }
      continue;
    }

    const wps = ensureCaravanRoadRoute(c, roadNet);
    if (!wps || wps.length === 0) {
      // Road network not yet built or disconnected — keep horse idling calmly instead of cutting off-road!
      c.moving = false;
      c.speedPx = 0;
      c.idlePhase = ((c.idlePhase ?? 0) + safeDt * 1.9) % (Math.PI * 200);
      continue;
    }

    const startPxX = (c.tx + 0.5) * TILE_SIZE;
    const startPxY = (c.ty + 0.5) * TILE_SIZE;
    let remainingTiles = c.speedTilesPerSec * safeDt;
    let idx = c.routeIdx ?? 0;
    let arrived = false;

    while (remainingTiles > 0 && idx < wps.length) {
      const wp = wps[idx];
      const dx = wp.tx - c.tx;
      const dy = wp.ty - c.ty;
      const dist = Math.hypot(dx, dy);
      if (dist <= remainingTiles) {
        c.tx = wp.tx;
        c.ty = wp.ty;
        remainingTiles -= dist;
        idx++;
      } else {
        c.tx += (dx / dist) * remainingTiles;
        c.ty += (dy / dist) * remainingTiles;
        remainingTiles = 0;
      }
    }
    c.routeIdx = idx;
    if (idx >= wps.length) {
      arrived = true;
    }

    const endPxX = (c.tx + 0.5) * TILE_SIZE;
    const endPxY = (c.ty + 0.5) * TILE_SIZE;
    const mx = endPxX - startPxX;
    const my = endPxY - startPxY;
    const movedPx = Math.hypot(mx, my);

    if (movedPx > 0.04) {
      c.moving = true;
      c.speedPx = movedPx / safeDt;
      // Wheel spoke rotation strictly proportional to actual distance rolled (radius ~4.8px)
      c.wheelAngle = ((c.wheelAngle ?? 0) + movedPx / 4.8) % (Math.PI * 200);
      // Horse 4-beat trot/walk phase & wagon suspension bounce synced strictly to movement distance
      c.stridePhase = ((c.stridePhase ?? 0) + movedPx * 0.28) % (Math.PI * 200);
      c.suspensionPhase = ((c.suspensionPhase ?? 0) + movedPx * 0.34) % (Math.PI * 200);
      c.idlePhase = ((c.idlePhase ?? 0) + safeDt * 1.4) % (Math.PI * 200);
      updateCaravanFacing(c, mx, my);
    } else {
      c.moving = false;
      c.speedPx = 0;
      c.idlePhase = ((c.idlePhase ?? 0) + safeDt * 1.9) % (Math.PI * 200);
    }

    if (arrived) {
      c.status = 'trading';
      c.moving = false;
      c.speedPx = 0;
      c.tradeTimer = 8;
      const dest = locations.find((l) => l.id === c.toLocationId);
      if (dest) {
        const mkt = economy.markets.find((m) => m.region === dest.region && m.itemId === c.cargoItem);
        if (mkt) mkt.supply = clamp(mkt.supply + 5, 10, 100);
        delivered = `${c.name} tiba di ${dest.name} membawa ${ITEMS[c.cargoItem]?.name ?? c.cargoItem}`;
        arrivedCaravan = { caravan: c, dest };
      }
    }
  }
  return { delivered, arrivedCaravan };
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
