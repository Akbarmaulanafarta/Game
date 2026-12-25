import { syncDailyMacroEconomy, type WorldEconomyShockContext } from './economyBridge';
import {
  syncUnifiedCaptives,
  syncUnifiedWantedState,
  type UnifiedLawSummary,
} from './lawBridge';
import type {
  BlackMarketState,
  CivilizationState,
  EcosystemState,
  EmpireState,
  VillageState,
} from './types';

export interface DailyWorldSyncInput {
  empire: EmpireState;
  village: VillageState;
  civilization: CivilizationState;
  ecosystem: EcosystemState;
  blackMarket?: BlackMarketState;
  worldShocks?: WorldEconomyShockContext;
}

export interface DailyWorldSyncResult {
  law: UnifiedLawSummary;
  captives: { activeCaptives: number; resolvedCaptives: number };
  economy: {
    smuggleDrainPct: number;
    activeWars: number;
    disasterStressPct: number;
    foodChainMult: number;
    arcaneDemandMult: number;
  };
}

/**
 * Modular daily cross-system orchestrator extracted from engine.ts.
 * Keeps wanted/crime levels, captives, and macro economy (with disaster,
 * food-chain, magic, and spirit-realm shocks) coherently synchronized each day.
 */
export function runDailyWorldSync(input: DailyWorldSyncInput): DailyWorldSyncResult {
  const { empire, village, civilization, ecosystem, blackMarket, worldShocks } = input;

  const law = syncUnifiedWantedState({ village, empire, blackMarket });
  const captives = syncUnifiedCaptives({ ecosystem, civilization, village, blackMarket });
  const economy = syncDailyMacroEconomy({
    empire,
    village,
    civilization,
    blackMarket,
    worldShocks,
  });

  // Gentle cross-link: unresolved dragon/disaster pressure slightly raises market unrest & city alertness
  if (economy.disasterStressPct >= 25) {
    empire.cityAlertness = Math.min(100, (empire.cityAlertness ?? 0) + 3);
  }

  return { law, captives, economy };
}
