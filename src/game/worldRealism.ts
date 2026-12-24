import { ITEMS } from './constants';
import { TileType } from './types';
import type {
  BlackMarketState,
  CivilizationState,
  EmpireState,
  ImperialCareerState,
  ItemId,
  LivingWorldState,
  LocalEconomyState,
  LocalShortageEntry,
  PoliticalFactionSupport,
  RoyalRuleState,
  SettlementNpcEntity,
  SocialGrudgeRecord,
  VillageState,
  Villager,
  WeatherType,
  WorldRumorEntry,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

const MAX_RUMORS = 12;
const MAX_GRUDGES = 16;

export const DEFAULT_ROYAL_FACTIONS: PoliticalFactionSupport = {
  loyalists: 58,
  nobles: 52,
  merchants: 55,
  opposition: 24,
};

export const DEFAULT_IMPERIAL_FACTIONS = {
  loyalists: 54,
  opposition: 22,
};

export function createDefaultLocalEconomy(day: number): LocalEconomyState {
  return { shortages: [], lastUpdatedDay: day };
}

export function normalizeRoyalFactions(rr: RoyalRuleState): PoliticalFactionSupport {
  if (!rr.factions || typeof rr.factions !== 'object') {
    rr.factions = { ...DEFAULT_ROYAL_FACTIONS };
  } else {
    const f = rr.factions;
    f.loyalists = Number.isFinite(f.loyalists) ? clamp(Math.round(f.loyalists), 0, 100) : DEFAULT_ROYAL_FACTIONS.loyalists;
    f.nobles = Number.isFinite(f.nobles) ? clamp(Math.round(f.nobles), 0, 100) : DEFAULT_ROYAL_FACTIONS.nobles;
    f.merchants = Number.isFinite(f.merchants) ? clamp(Math.round(f.merchants), 0, 100) : DEFAULT_ROYAL_FACTIONS.merchants;
    f.opposition = Number.isFinite(f.opposition) ? clamp(Math.round(f.opposition), 0, 100) : DEFAULT_ROYAL_FACTIONS.opposition;
  }
  if (typeof rr.statueCount !== 'number' || !Number.isFinite(rr.statueCount)) rr.statueCount = 0;
  return rr.factions;
}

export function normalizeImperialFactions(ic: ImperialCareerState): { loyalists: number; opposition: number } {
  if (!ic.factions || typeof ic.factions !== 'object') {
    ic.factions = { ...DEFAULT_IMPERIAL_FACTIONS };
  } else {
    ic.factions.loyalists = Number.isFinite(ic.factions.loyalists)
      ? clamp(Math.round(ic.factions.loyalists), 0, 100)
      : DEFAULT_IMPERIAL_FACTIONS.loyalists;
    ic.factions.opposition = Number.isFinite(ic.factions.opposition)
      ? clamp(Math.round(ic.factions.opposition), 0, 100)
      : DEFAULT_IMPERIAL_FACTIONS.opposition;
  }
  if (typeof ic.statueCount !== 'number' || !Number.isFinite(ic.statueCount)) ic.statueCount = 0;
  return ic.factions;
}

export function pushWorldRumor(
  lw: LivingWorldState | undefined,
  text: string,
  kind: WorldRumorEntry['kind'],
  day: number,
  bm?: BlackMarketState
): void {
  const clean = text.trim();
  if (!clean) return;
  if (lw) {
    if (!Array.isArray(lw.rumors)) lw.rumors = [];
    // Avoid duplicating exact recent rumor on same day
    if (!lw.rumors.some((r) => r.day === day && r.text === clean)) {
      lw.rumors.unshift({
        id: `rm_${day}_${lw.rumors.length}_${Math.floor(Math.random() * 999)}`,
        day,
        text: clean,
        kind,
      });
      if (lw.rumors.length > MAX_RUMORS) lw.rumors.length = MAX_RUMORS;
    }
  }
  if (bm && Array.isArray(bm.rumors)) {
    const line = `H${day}: ${clean}`;
    if (!bm.rumors.includes(line)) {
      bm.rumors.unshift(line);
      if (bm.rumors.length > 10) bm.rumors.length = 10;
    }
  }
}

/**
 * O(shortages.length) lookup used in village shop pricing. Safe when localEconomy is absent.
 */
export function getLocalScarcityMult(village: VillageState | undefined, itemId: ItemId): number {
  const shortages = village?.localEconomy?.shortages;
  if (!shortages || shortages.length === 0) return 1;
  // Direct item match first
  for (let i = 0; i < shortages.length; i++) {
    if (shortages[i].itemId === itemId) return shortages[i].priceMult;
  }
  // Group agricultural food items under 'berry' or 'carrot' shortage signals
  const isFood =
    itemId === 'apple' ||
    itemId === 'berry' ||
    itemId === 'carrot' ||
    itemId === 'potato' ||
    itemId === 'wheat' ||
    itemId === 'cooked_meat' ||
    itemId === 'vegetable_soup';
  if (isFood) {
    for (let i = 0; i < shortages.length; i++) {
      if (shortages[i].itemId === 'wheat' || shortages[i].itemId === 'carrot') {
        return Math.max(1, Number((shortages[i].priceMult * 0.96).toFixed(2)));
      }
    }
  }
  return 1;
}

function stockToShortage(itemId: ItemId, supply: number, prev?: LocalShortageEntry): LocalShortageEntry | null {
  const clamped = clamp(Math.round(supply), 0, 100);
  if (clamped >= 42) return null;
  const priceMult = clamp(Number((1 + (42 - clamped) * 0.015).toFixed(2)), 1.05, 1.62);
  return {
    itemId,
    supply: clamped,
    priceMult,
    lastSupplyRunDay: prev?.lastSupplyRunDay,
    sourceSettlement: prev?.sourceSettlement,
  };
}

/**
 * Runs once per in-game day. Computes village resource/garden/profession scarcity
 * and dispatches at most one lightweight NPC supply run toward another settlement.
 */
export function updateLocalStockEconomyDay(
  village: VillageState,
  lw: LivingWorldState | undefined,
  civ: CivilizationState,
  emp: EmpireState | undefined,
  day: number,
  bm?: BlackMarketState
): { notices: string[] } {
  const notices: string[] = [];
  const prevEco = village.localEconomy ?? createDefaultLocalEconomy(day - 1);
  if (prevEco.lastUpdatedDay >= day) return { notices };

  const prevByItem = new Map<ItemId, LocalShortageEntry>();
  for (const s of prevEco.shortages) prevByItem.set(s.itemId, s);

  const gardenCells = (village.farmerGardens ?? []).reduce((sum, g) => sum + g.cells.length, 0);
  const farmerCount = village.villagers.filter((v) => v.profession === 'farmer' && !v.enslavedByPlayer).length;
  const woodcutterCount = village.villagers.filter((v) => (v.profession === 'builder' || v.profession === 'carpenter') && !v.enslavedByPlayer).length;
  const minerCount = village.villagers.filter((v) => (v.profession === 'miner' || v.profession === 'mason' || v.profession === 'blacksmith') && !v.enslavedByPlayer).length;

  // Approximate supply 0..100 from stockpile + active farm/profession capacity
  const foodSupply = village.food * 2.2 + gardenCells * 1.4 + farmerCount * 10;
  const woodSupply = village.wood * 1.4 + woodcutterCount * 14;
  const stoneSupply = village.stone * 1.5 + minerCount * 12;
  const ironSupply = village.iron * 4.5 + minerCount * 10;

  const nextShortages: LocalShortageEntry[] = [];
  const checks: [ItemId, number][] = [
    ['wheat', foodSupply],
    ['wood', woodSupply],
    ['stone', stoneSupply],
    ['iron_ore', ironSupply],
  ];

  // Also inspect villager shop stock totals to catch profession bottlenecks
  let breadShop = 0;
  let herbShop = 0;
  for (let i = 0; i < village.villagers.length; i++) {
    const stock = village.villagers[i].shopStock;
    if (!stock) continue;
    for (let j = 0; j < stock.length; j++) {
      if (stock[j].item === 'carrot' || stock[j].item === 'potato' || stock[j].item === 'wheat') breadShop += stock[j].count;
      if (stock[j].item === 'medicinal_herb') herbShop += stock[j].count;
    }
  }
  if (breadShop <= 2 && foodSupply < 48) {
    checks.push(['carrot', breadShop * 10]);
  }
  if (herbShop <= 1) {
    checks.push(['medicinal_herb', 22 + herbShop * 12]);
  }

  for (const [itemId, supply] of checks) {
    const entry = stockToShortage(itemId, supply, prevByItem.get(itemId));
    if (entry) nextShortages.push(entry);
  }

  // Sort most severe first, cap to 4 entries for lightweight HUD & lookups
  nextShortages.sort((a, b) => a.supply - b.supply);
  if (nextShortages.length > 4) nextShortages.length = 4;

  let recentRumor = prevEco.recentRumor;

  // Complete any active NPC supply runs that arrived on a previous day
  const pop = lw?.worldPopulation;
  if (pop) {
    for (let i = 0; i < pop.npcs.length; i++) {
      const wn = pop.npcs[i];
      if (!wn.alive || !wn.supplyRunItem) continue;
      const reached = !wn.destinationSettlementId || wn.settlementId === wn.destinationSettlementId;
      if (reached || (day % 2 === 0 && wn.supplyRunTargetId)) {
        // Gentle local restock on return
        if (wn.supplyRunItem === 'wheat' || wn.supplyRunItem === 'carrot') village.food += 6;
        else if (wn.supplyRunItem === 'wood') village.wood += 8;
        else if (wn.supplyRunItem === 'stone') village.stone += 8;
        else if (wn.supplyRunItem === 'iron_ore') village.iron += 3;
        const itemLabel = ITEMS[wn.supplyRunItem]?.name ?? wn.supplyRunItem;
        const doneMsg = `${wn.name} kembali membawa suplai ${itemLabel} untuk meredakan kelangkaan.`;
        recentRumor = doneMsg;
        pushWorldRumor(lw, doneMsg, 'economy', day, bm);
        wn.supplyRunItem = undefined;
        wn.supplyRunTargetId = undefined;
        wn.destinationSettlementId = undefined;
      }
    }

    // Trigger at most 1 new NPC supply run per day for the worst shortage
    const worst = nextShortages[0];
    if (worst && (worst.lastSupplyRunDay ?? -99) <= day - 2) {
      const destCandidates: { id: string; name: string }[] = [];
      for (const s of civ.settlements) {
        if (s.specialty !== 'goblin') destCandidates.push({ id: s.id, name: s.name });
      }
      if (emp) {
        for (const loc of emp.locations) {
          destCandidates.push({ id: loc.id, name: loc.name });
        }
      }
      const dest = destCandidates[day % Math.max(1, destCandidates.length)];
      if (dest) {
        const trader = pop.npcs.find(
          (n) =>
            n.alive &&
            n.lifeStage !== 'child' &&
            !n.supplyRunItem &&
            (n.role === 'merchant' || n.role === 'wandering_trader' || n.role === 'farmer' || n.role === 'food_seller' || n.role === 'woodcutter')
        );
        if (trader) {
          trader.supplyRunTargetId = dest.id;
          trader.supplyRunItem = worst.itemId;
          trader.destinationSettlementId = dest.id;
          worst.lastSupplyRunDay = day;
          worst.sourceSettlement = dest.name;
          const itemLabel = ITEMS[worst.itemId]?.name ?? worst.itemId;
          const msg = `${itemLabel} langka di desa (harga ×${worst.priceMult.toFixed(2)}); ${trader.name} pergi mencari suplai ke ${dest.name}.`;
          recentRumor = msg;
          notices.push(msg);
          pushWorldRumor(lw, msg, 'economy', day, bm);
          pop.events.unshift({
            id: `ev_sup_${day}_${pop.events.length}`,
            day,
            kind: 'trade',
            title: `Pencarian Suplai: ${itemLabel}`,
            detail: msg,
            settlementId: trader.settlementId,
          });
          if (pop.events.length > 24) pop.events.length = 24;
        }
      }
    }
  } else if (nextShortages.length > 0) {
    const worst = nextShortages[0];
    const itemLabel = ITEMS[worst.itemId]?.name ?? worst.itemId;
    recentRumor = `Stok ${itemLabel} menipis di desa — harga naik ×${worst.priceMult.toFixed(2)}.`;
    if (day % 2 === 0) pushWorldRumor(lw, recentRumor, 'economy', day, bm);
  }

  village.localEconomy = {
    shortages: nextShortages,
    lastUpdatedDay: day,
    recentRumor,
  };
  return { notices };
}

/**
 * Records a grudge on the victim's family/relatives across both the home village
 * and the living world population, and emits a social rumor.
 */
export function recordSocialGrudge(opts: {
  kind: 'murder' | 'abduction' | 'enslavement' | 'assault';
  victim: Villager;
  village: VillageState;
  lw: LivingWorldState | undefined;
  bm?: BlackMarketState;
  day: number;
  summary: string;
}): void {
  const { kind, victim, village, lw, bm, day, summary } = opts;
  const baseIntensity =
    kind === 'murder' ? 90 : kind === 'enslavement' ? 75 : kind === 'abduction' ? 68 : 30;
  const relativeIds = new Set<string>();
  if (victim.spouseVillagerId) relativeIds.add(victim.spouseVillagerId);
  for (const pid of victim.parentIds ?? []) relativeIds.add(pid);
  for (const cid of victim.childrenIds ?? []) relativeIds.add(cid);

  // Also include village members who share kinship via reverse link
  for (let i = 0; i < village.villagers.length; i++) {
    const other = village.villagers[i];
    if (other.id === victim.id) continue;
    const linked =
      relativeIds.has(other.id) ||
      other.spouseVillagerId === victim.id ||
      (other.parentIds?.includes(victim.id) ?? false) ||
      (other.childrenIds?.includes(victim.id) ?? false);
    if (linked) {
      relativeIds.add(other.id);
      if (!other.enslavedByPlayer) {
        other.criminalGrudge = Math.min(100, (other.criminalGrudge ?? 0) + Math.round(baseIntensity * 0.85));
        other.fearOfPlayer = Math.min(100, (other.fearOfPlayer ?? 0) + (kind === 'murder' ? 35 : 22));
        other.emotionalState = kind === 'assault' ? 'angry' : 'sad';
        other.griefTimer = Math.max(other.griefTimer ?? 0, 35);
        other.griefNote = `Dendam atas ${victim.name} (${summary})`;
        other.trust = Math.max(-100, other.trust - (kind === 'murder' ? 40 : 25));
      }
    }
  }

  // Propagate to living world population NPCs if surname/family matches or same home settlement
  let familyId: string | undefined;
  const pop = lw?.worldPopulation;
  if (pop) {
    const victimFirst = victim.name.split(' ')[0].toLowerCase();
    for (let i = 0; i < pop.npcs.length; i++) {
      const wn = pop.npcs[i];
      if (!wn.alive) continue;
      const sameNameHint = wn.name.toLowerCase().includes(victimFirst) && victimFirst.length >= 4;
      if (sameNameHint) {
        familyId = familyId ?? wn.familyId;
        wn.grudgeAgainstPlayer = Math.min(100, (wn.grudgeAgainstPlayer ?? 0) + Math.round(baseIntensity * 0.7));
        wn.friendship = Math.max(-100, (wn.friendship ?? 0) - 24);
        if (wn.memory) {
          wn.memory.witnessedCrime = true;
          wn.memory.lastAction = `Mendengar kabar ${summary} menimpa ${victim.name}`;
        }
      } else if (kind !== 'assault' && (wn.settlementId === 'village' || wn.faction === 'village')) {
        wn.grudgeAgainstPlayer = Math.min(100, (wn.grudgeAgainstPlayer ?? 0) + 18);
      }
    }
  }

  if (lw && (kind !== 'assault' || relativeIds.size > 0)) {
    if (!Array.isArray(lw.grudges)) lw.grudges = [];
    const rec: SocialGrudgeRecord = {
      id: `gr_${day}_${victim.id}_${lw.grudges.length}`,
      victimName: victim.name,
      kind,
      familyId,
      relativeIds: Array.from(relativeIds),
      settlementId: 'village',
      day,
      intensity: baseIntensity,
      resolved: false,
    };
    lw.grudges.unshift(rec);
    if (lw.grudges.length > MAX_GRUDGES) lw.grudges.length = MAX_GRUDGES;
  }

  const rumorText =
    kind === 'murder'
      ? `Rumor kelam: ${victim.name} tewas dibunuh — kerabatnya menyimpan dendam membara!`
      : kind === 'abduction'
        ? `Rumor desa: ${victim.name} diculik! Keluarga korban bersumpah tidak akan melupakan pelakunya.`
        : kind === 'enslavement'
          ? `Warga berbisik takut: ${victim.name} diperbudak dan keluarganya menyimpan kebencian.`
          : `Kabar buruk menyebar tentang kekerasan terhadap ${victim.name}.`;
  pushWorldRumor(lw, rumorText, 'grudge', day, bm);
}

/**
 * Very light daily decay so grudges persist meaningfully but can soften over time or charity.
 */
export function decaySocialGrudgesDay(
  lw: LivingWorldState | undefined,
  village: VillageState,
  _day: number
): void {
  const highRep = village.reputation >= 45;
  const decay = highRep ? 4 : 2;
  for (let i = 0; i < village.villagers.length; i++) {
    const v = village.villagers[i];
    if ((v.criminalGrudge ?? 0) > 0) {
      v.criminalGrudge = Math.max(0, (v.criminalGrudge ?? 0) - decay);
    }
  }
  if (!lw) return;
  if (Array.isArray(lw.grudges) && lw.grudges.length > 0) {
    for (let i = lw.grudges.length - 1; i >= 0; i--) {
      const g = lw.grudges[i];
      g.intensity = Math.max(0, g.intensity - decay);
      if (g.intensity <= 0) {
        g.resolved = true;
        lw.grudges.splice(i, 1);
      }
    }
  }
  const pop = lw.worldPopulation;
  if (pop) {
    for (let i = 0; i < pop.npcs.length; i++) {
      const wn = pop.npcs[i];
      if ((wn.grudgeAgainstPlayer ?? 0) > 0) {
        wn.grudgeAgainstPlayer = Math.max(0, (wn.grudgeAgainstPlayer ?? 0) - 2);
      }
    }
  }
}

export function getActiveGrudgeTotal(lw: LivingWorldState | undefined): number {
  const list = lw?.grudges;
  if (!list || list.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < list.length; i++) sum += list[i].intensity;
  return sum;
}

export function getVillagerGrudgeOrRumorLine(v: Villager, lw: LivingWorldState | undefined): string | null {
  if ((v.criminalGrudge ?? 0) >= 35) {
    return v.griefNote
      ? `${v.name} menatapmu dingin: "Aku tak lupa... ${v.griefNote}."`
      : `${v.name} memalingkan wajah: "Keluargaku masih menyimpan dendam terhadapmu."`;
  }
  if (lw?.grudges && lw.grudges.length > 0) {
    const mine = lw.grudges.find((g) => g.relativeIds.includes(v.id));
    if (mine) {
      return `${v.name} berbisik marah: "Kau merampas ${mine.victimName} dari kami! Jangan berharap maaf!"`;
    }
  }
  const topRumor = lw?.rumors?.[0];
  if (topRumor && (topRumor.kind === 'grudge' || topRumor.kind === 'economy' || topRumor.kind === 'politics')) {
    return `${v.name}: "Sudah dengar kabar terbaru? ${topRumor.text}"`;
  }
  return null;
}

export function getWorldNpcRealismLine(npc: SettlementNpcEntity, lw: LivingWorldState | undefined): string | null {
  if ((npc.grudgeAgainstPlayer ?? 0) >= 40) {
    return 'Aku dengar perbuatanmu terhadap warga desa. Jangan harap sambutan hangat dariku.';
  }
  if (npc.supplyRunItem) {
    const itemName = ITEMS[npc.supplyRunItem]?.name ?? npc.supplyRunItem;
    return `Aku sedang mencari suplai ${itemName} karena stok di desa menipis!`;
  }
  const topRumor = lw?.rumors?.[0];
  if (topRumor && topRumor.kind === 'grudge') {
    return `Rumor di jalanan bilang: "${topRumor.text}"`;
  }
  return null;
}

export function computeCoupRisk(
  rr: RoyalRuleState | undefined,
  ic: ImperialCareerState | undefined,
  lw: LivingWorldState | undefined
): number {
  const grudgePenalty = Math.min(20, Math.round(getActiveGrudgeTotal(lw) * 0.08));
  if (rr?.isKing) {
    const f = rr.factions ?? DEFAULT_ROYAL_FACTIONS;
    const raw = f.opposition * 0.55 + rr.unrest * 0.45 + grudgePenalty - f.loyalists * 0.25 - (rr.statueCount ?? 0) * 4;
    return clamp(Math.round(raw), 0, 100);
  }
  if (ic && ic.rank !== 'none') {
    const f = ic.factions ?? DEFAULT_IMPERIAL_FACTIONS;
    const raw = f.opposition * 0.75 + grudgePenalty - f.loyalists * 0.22 - (ic.statueCount ?? 0) * 4;
    return clamp(Math.round(raw), 0, 100);
  }
  return 0;
}

/**
 * Daily court/throne faction evolution for King or Imperial Official.
 */
export function advancePoliticalIntrigueDay(
  civ: CivilizationState,
  village: VillageState,
  lw: LivingWorldState | undefined,
  day: number,
  bm?: BlackMarketState
): { notice?: string } {
  const shortages = village.localEconomy?.shortages.length ?? 0;
  const grudgeSum = getActiveGrudgeTotal(lw);
  const repGood = village.reputation >= 25;
  const repBad = village.reputation < 0;

  if (civ.royalRule?.isKing) {
    const rr = civ.royalRule;
    const f = normalizeRoyalFactions(rr);
    const highTax = rr.taxRate === 'high' || rr.taxRate === 'extreme';
    const lowTax = rr.taxRate === 'low';
    const statueBonus = Math.min(3, rr.statueCount ?? 0);

    f.loyalists = clamp(
      f.loyalists + (rr.subsidyActive ? 3 : 0) + (lowTax ? 2 : 0) + (repGood ? 1 : 0) + statueBonus - (highTax ? 3 : 0) - (shortages > 0 ? 1 : 0),
      0,
      100
    );
    f.nobles = clamp(
      f.nobles + (rr.taxRate === 'high' ? 1 : 0) + statueBonus - (rr.unrest >= 60 ? 2 : 0) - (grudgeSum >= 120 ? 2 : 0),
      0,
      100
    );
    f.merchants = clamp(
      f.merchants + (lowTax ? 2 : 0) + (shortages === 0 ? 2 : -2) - (rr.taxRate === 'extreme' ? 4 : 0),
      0,
      100
    );
    f.opposition = clamp(
      f.opposition + (highTax ? 5 : 0) + (shortages > 0 ? 2 : 0) + (repBad ? 3 : 0) + (grudgeSum >= 100 ? 3 : 0) - (rr.subsidyActive ? 4 : 0) - statueBonus,
      0,
      100
    );

    const risk = computeCoupRisk(rr, civ.imperialCareer, lw);
    if (risk >= 65) {
      const msg = `Intrik istana memanas: faksi oposisi (${f.opposition}%) mulai merencanakan kudeta (risiko ${risk}%).`;
      pushWorldRumor(lw, msg, 'politics', day, bm);
      return { notice: msg };
    }
  } else if (civ.imperialCareer && civ.imperialCareer.rank !== 'none') {
    const ic = civ.imperialCareer;
    if (ic.lastCoupCheckDay === day) return {};
    ic.lastCoupCheckDay = day;
    const f = normalizeImperialFactions(ic);
    const statueBonus = Math.min(2, ic.statueCount ?? 0);
    f.loyalists = clamp(f.loyalists + (repGood ? 2 : 0) + statueBonus - (repBad ? 3 : 0) - (shortages > 0 ? 1 : 0), 0, 100);
    f.opposition = clamp(f.opposition + (repBad ? 3 : 0) + (grudgeSum >= 90 ? 3 : 0) + (shortages > 0 ? 2 : 0) - (repGood ? 2 : 0) - statueBonus, 0, 100);
    if (f.opposition >= 68) {
      const msg = `Oposisi di dewan pejabat menguat (${f.opposition}%) — redam dengan Sedekah, Dekrit, atau Patung!`;
      pushWorldRumor(lw, msg, 'politics', day, bm);
      return { notice: msg };
    }
  }
  return {};
}

/**
 * Lightweight mud slowdown factor during rain/storm on outdoor natural earth tiles.
 */
export function getMudSpeedFactor(
  weather: WeatherType,
  tile: TileType,
  isIndoor: boolean,
  inBoat: boolean,
  isSwimming: boolean
): number {
  if (isIndoor || inBoat || isSwimming) return 1;
  if (weather !== 'rain' && weather !== 'storm') return 1;
  if (
    tile === TileType.SWAMP_MUD ||
    tile === TileType.TILLED_SOIL ||
    tile === TileType.WATERED_SOIL ||
    tile === TileType.GRASS ||
    tile === TileType.MEADOW_GRASS ||
    tile === TileType.FOREST_FLOOR
  ) {
    return weather === 'storm' ? 0.8 : 0.87;
  }
  return 1;
}

/**
 * Lightweight optional speed modifier for blizzard weather and damaged/snow-drifted road tiles.
 * Never blocks movement or breaks pathing.
 */
export function getRoadConditionSpeedFactor(
  weather: WeatherType,
  roadCond: number,
  isIndoor: boolean,
  inBoat: boolean,
  isSwimming: boolean,
  hasStormCloak: boolean
): number {
  if (isIndoor || inBoat || isSwimming) return 1;
  let factor = 1;
  if (weather === 'blizzard') {
    factor *= hasStormCloak ? 0.95 : 0.9;
  }
  if (roadCond === 1) {
    factor *= 0.88; // damaged / cracked-muddy road tile
  } else if (roadCond === 2) {
    factor *= 0.85; // partial snow drift road tile
  } else if (roadCond === 3) {
    factor *= 0.93; // piled autumn leaves on road tile
  }
  return factor;
}

