import { syncCaptivesFromWorld } from './blackMarket';
import type {
  BlackMarketState,
  CivilizationState,
  EcosystemState,
  EmpireState,
  VillageState,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export interface UnifiedLawContext {
  village?: Partial<Pick<VillageState, 'criminalRecord'>>;
  empire?: EmpireState;
  blackMarket?: BlackMarketState;
}

export interface UnifiedLawSummary {
  wantedLevel: number;
  villageWanted: number;
  empireWanted: number;
  crimeHeat: number;
  bountyGold: number;
  activeCaptives: number;
  resolvedCaptives: number;
}

/**
 * Ensures village, empire, and black-market wanted/bounty state share one coherent baseline
 * without unexpectedly spiking heat when nothing changed.
 */
export function syncUnifiedWantedState(ctx: UnifiedLawContext): UnifiedLawSummary {
  const { village, empire, blackMarket } = ctx;
  const cr = village?.criminalRecord;
  const law = empire?.law;

  const vWanted = cr?.wantedLevel ?? 0;
  const eWanted = law?.wantedLevel ?? 0;
  const peakWanted = clamp(Math.max(vWanted, eWanted), 0, 5);

  if (cr && cr.wantedLevel !== peakWanted) {
    cr.wantedLevel = peakWanted;
  }
  if (law && law.wantedLevel !== peakWanted) {
    law.wantedLevel = peakWanted;
  }
  if (blackMarket && peakWanted > 0) {
    const minHeatForWanted = peakWanted * 12;
    if (blackMarket.crimeHeat < minHeatForWanted) {
      blackMarket.crimeHeat = clamp(minHeatForWanted, 0, 100);
    }
    const minBounty = peakWanted * 45;
    if (blackMarket.bountyGold < minBounty) {
      blackMarket.bountyGold = minBounty;
    }
  }
  if (cr && blackMarket && blackMarket.bountyGold > cr.bounties) {
    cr.bounties = blackMarket.bountyGold;
  }

  return getUnifiedLawSummary({ village, empire, blackMarket });
}

/**
 * Applies a crime escalation coherently across Village, Empire Law, and Black Market.
 */
export function applyUnifiedCrimeDelta(
  ctx: UnifiedLawContext,
  opts: {
    wantedDelta: number;
    bountyDelta?: number;
    heatDelta?: number;
    addNetworkRep?: boolean;
  }
): UnifiedLawSummary {
  const { village, empire, blackMarket } = ctx;
  const wDelta = Math.max(0, Math.round(opts.wantedDelta));
  const bDelta = Math.max(0, Math.round(opts.bountyDelta ?? wDelta * 55));
  const hDelta = Math.max(0, Math.round(opts.heatDelta ?? wDelta * 14));

  const baseWanted = Math.max(
    village?.criminalRecord?.wantedLevel ?? 0,
    empire?.law?.wantedLevel ?? 0
  );
  const nextWanted = clamp(baseWanted + wDelta, 0, 5);

  if (village?.criminalRecord) {
    village.criminalRecord.wantedLevel = nextWanted;
    if (bDelta > 0) village.criminalRecord.bounties = Math.max(village.criminalRecord.bounties, village.criminalRecord.bounties + bDelta);
  }
  if (empire?.law) {
    empire.law.wantedLevel = nextWanted;
    if (wDelta > 0) {
      empire.cityAlertness = clamp((empire.cityAlertness ?? 0) + wDelta * 8, 0, 100);
    }
  }
  if (blackMarket) {
    blackMarket.crimeHeat = clamp(blackMarket.crimeHeat + hDelta, 0, 100);
    blackMarket.bountyGold = Math.max(0, blackMarket.bountyGold + bDelta);
    if (opts.addNetworkRep && wDelta > 0) {
      blackMarket.network.reputation = clamp(blackMarket.network.reputation + wDelta * 5, 0, 100);
      blackMarket.network.influence = clamp(blackMarket.network.influence + wDelta * 3, 0, 100);
    }
  }

  return getUnifiedLawSummary(ctx);
}

/**
 * Reduces wanted level coherently across Village, Empire, and Black Market
 * (e.g. forged identity, bribe, partial pardon).
 */
export function reduceUnifiedWanted(
  ctx: UnifiedLawContext,
  amount: number,
  opts?: { clearBounty?: boolean; heatReduction?: number }
): UnifiedLawSummary {
  const { village, empire, blackMarket } = ctx;
  const drop = Math.max(1, Math.round(amount));

  const baseWanted = Math.max(
    village?.criminalRecord?.wantedLevel ?? 0,
    empire?.law?.wantedLevel ?? 0
  );
  const nextWanted = clamp(baseWanted - drop, 0, 5);

  if (village?.criminalRecord) {
    village.criminalRecord.wantedLevel = nextWanted;
    if (opts?.clearBounty) village.criminalRecord.bounties = 0;
  }
  if (empire?.law) {
    empire.law.wantedLevel = nextWanted;
    if (nextWanted === 0) {
      empire.law.investigationProgress = 0;
    }
  }
  if (blackMarket) {
    const heatDrop = opts?.heatReduction ?? drop * 18;
    blackMarket.crimeHeat = clamp(blackMarket.crimeHeat - heatDrop, 0, 100);
    if (opts?.clearBounty || nextWanted === 0) {
      blackMarket.bountyGold = 0;
    } else {
      blackMarket.bountyGold = Math.max(0, Math.round(blackMarket.bountyGold * (nextWanted / Math.max(1, baseWanted))));
    }
  }

  return getUnifiedLawSummary(ctx);
}

/**
 * Clears active wanted status, bounty, and crime heat coherently across all three law systems
 * (e.g. full fine paid, arrest settled, prison sentence started/completed).
 */
export function clearUnifiedWanted(
  ctx: UnifiedLawContext,
  opts?: { keepCharges?: boolean; residualHeat?: number }
): UnifiedLawSummary {
  const { village, empire, blackMarket } = ctx;
  if (village?.criminalRecord) {
    village.criminalRecord.wantedLevel = 0;
    village.criminalRecord.bounties = 0;
  }
  if (empire?.law) {
    empire.law.wantedLevel = 0;
    empire.law.investigationProgress = 0;
    if (!opts?.keepCharges) {
      empire.law.activeCharges = [];
    }
  }
  if (blackMarket) {
    blackMarket.bountyGold = 0;
    blackMarket.crimeHeat = clamp(opts?.residualHeat ?? 0, 0, 100);
  }
  return getUnifiedLawSummary(ctx);
}

/**
 * Reconciles captive resolution state across Civilization, Ecosystem (Goblin),
 * Dark Elf, and Black Market registries so a freed captive stays freed everywhere.
 */
export function syncUnifiedCaptives(ctx: {
  ecosystem?: EcosystemState;
  civilization?: CivilizationState;
  village?: VillageState;
  blackMarket?: BlackMarketState;
}): { activeCaptives: number; resolvedCaptives: number } {
  const { ecosystem, civilization, village, blackMarket } = ctx;

  if (blackMarket && ecosystem && village) {
    syncCaptivesFromWorld(blackMarket, ecosystem, village.villagers);
  }

  // Collect names already rescued/resolved in any list
  const freedNames = new Set<string>();
  const ecoCaps = ecosystem?.captives ?? [];
  const civCaps = civilization?.captives ?? [];
  const elfCaps = ecosystem?.elfCiv?.captives ?? [];

  for (const c of ecoCaps) {
    if (c.rescued) freedNames.add(c.villagerName.toLowerCase());
  }
  for (const c of civCaps) {
    if (c.resolved) freedNames.add(c.villagerName.toLowerCase());
  }
  for (const c of elfCaps) {
    if (c.status === 'rescued_village' || c.status === 'rescued_party') {
      freedNames.add(c.villagerName.toLowerCase());
    }
  }

  // Propagate freed status back across Civilization & Ecosystem records
  for (const c of civCaps) {
    if (!c.resolved && freedNames.has(c.villagerName.toLowerCase())) {
      c.resolved = true;
      c.outcome = c.outcome ?? 'rescued';
    }
  }
  for (const c of ecoCaps) {
    if (!c.rescued && freedNames.has(c.villagerName.toLowerCase())) {
      c.rescued = true;
    }
  }
  for (const c of elfCaps) {
    if (
      (c.status === 'imprisoned' || c.status === 'for_sale') &&
      freedNames.has(c.villagerName.toLowerCase())
    ) {
      c.status = 'rescued_village';
    }
  }

  const activeNames = new Set<string>();
  let resolvedCount = 0;
  for (const c of ecoCaps) {
    if (c.rescued) resolvedCount++;
    else activeNames.add(c.villagerName.toLowerCase());
  }
  for (const c of civCaps) {
    if (c.resolved) resolvedCount++;
    else activeNames.add(c.villagerName.toLowerCase());
  }
  for (const c of elfCaps) {
    if (c.status === 'imprisoned' || c.status === 'for_sale') {
      activeNames.add(c.villagerName.toLowerCase());
    } else {
      resolvedCount++;
    }
  }

  return {
    activeCaptives: activeNames.size,
    resolvedCaptives: resolvedCount,
  };
}

/**
 * Zero-mutation summary used by HUD & EmpirePanel so Law & Captive status stay consistent.
 */
export function getUnifiedLawSummary(
  ctx: UnifiedLawContext & { ecosystem?: EcosystemState; civilization?: CivilizationState }
): UnifiedLawSummary {
  const vWanted = ctx.village?.criminalRecord?.wantedLevel ?? 0;
  const eWanted = ctx.empire?.law?.wantedLevel ?? 0;
  const bm = ctx.blackMarket ?? ctx.ecosystem?.blackMarket;

  const activeNames = new Set<string>();
  let resolvedCaptives = 0;
  for (const c of ctx.ecosystem?.captives ?? []) {
    if (c.rescued) resolvedCaptives++;
    else activeNames.add(c.villagerName.toLowerCase());
  }
  for (const c of ctx.civilization?.captives ?? []) {
    if (c.resolved) resolvedCaptives++;
    else activeNames.add(c.villagerName.toLowerCase());
  }
  for (const c of ctx.ecosystem?.elfCiv?.captives ?? []) {
    if (c.status === 'imprisoned' || c.status === 'for_sale') activeNames.add(c.villagerName.toLowerCase());
    else resolvedCaptives++;
  }

  return {
    wantedLevel: clamp(Math.max(vWanted, eWanted), 0, 5),
    villageWanted: vWanted,
    empireWanted: eWanted,
    crimeHeat: Math.round(bm?.crimeHeat ?? 0),
    bountyGold: Math.round(bm?.bountyGold ?? 0),
    activeCaptives: activeNames.size,
    resolvedCaptives,
  };
}
