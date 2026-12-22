import { TILE_SIZE } from './constants';
import type {
  BarnAnimal,
  BarnAnimalSpecies,
  BarnChannelPriceQuote,
  BarnFeedItemId,
  BarnGrowthStage,
  BarnLivestockStock,
  BarnMeatItemId,
  BarnMetaState,
  BarnProductQuality,
  BarnRawMeatId,
  BarnTradeItemId,
  Season,
  WeatherType,
} from './types';

export interface BarnSpeciesMeta {
  species: BarnAnimalSpecies;
  label: string;
  emoji: string;
  buyPrice: number;
  maxPerBarn: number;
  feedsNeeded: number;
  meatItem: BarnRawMeatId;
  meatCount: number;
  bonusItem: 'egg' | 'milk' | 'wool';
  bonusCount: number;
  hideChance: number;
  baseWeightKg: number;
  maxWeightKg: number;
  penMinTx: number;
  penMaxTx: number;
  penMinTy: number;
  penMaxTy: number;
}

export const BARN_SPECIES_LIST: BarnAnimalSpecies[] = ['chicken', 'cow', 'sheep'];

export const BARN_SPECIES_META: Record<BarnAnimalSpecies, BarnSpeciesMeta> = {
  chicken: {
    species: 'chicken',
    label: 'Ayam',
    emoji: '🐔',
    buyPrice: 40,
    maxPerBarn: 6,
    feedsNeeded: 2,
    meatItem: 'chicken_meat',
    meatCount: 2,
    bonusItem: 'egg',
    bonusCount: 1,
    hideChance: 0,
    baseWeightKg: 0.9,
    maxWeightKg: 2.8,
    penMinTx: 1.4,
    penMaxTx: 4.1,
    penMinTy: 2.3,
    penMaxTy: 5.2,
  },
  cow: {
    species: 'cow',
    label: 'Sapi',
    emoji: '🐄',
    buyPrice: 140,
    maxPerBarn: 4,
    feedsNeeded: 3,
    meatItem: 'beef',
    meatCount: 3,
    bonusItem: 'milk',
    bonusCount: 1,
    hideChance: 1,
    baseWeightKg: 140,
    maxWeightKg: 420,
    penMinTx: 4.7,
    penMaxTx: 7.4,
    penMinTy: 2.3,
    penMaxTy: 5.2,
  },
  sheep: {
    species: 'sheep',
    label: 'Domba',
    emoji: '🐑',
    buyPrice: 95,
    maxPerBarn: 4,
    feedsNeeded: 2,
    meatItem: 'mutton',
    meatCount: 2,
    bonusItem: 'wool',
    bonusCount: 1,
    hideChance: 0.65,
    baseWeightKg: 24,
    maxWeightKg: 72,
    penMinTx: 8.0,
    penMaxTx: 10.6,
    penMinTy: 2.3,
    penMaxTy: 5.2,
  },
};

export const BARN_RAW_MEAT_IDS: BarnRawMeatId[] = ['chicken_meat', 'beef', 'mutton', 'raw_meat'];
export const BARN_ALL_MEAT_IDS: BarnMeatItemId[] = ['chicken_meat', 'beef', 'mutton', 'raw_meat', 'salted_meat', 'smoked_meat'];
export const BARN_TRADE_ITEMS: BarnTradeItemId[] = [
  'chicken_meat',
  'beef',
  'mutton',
  'raw_meat',
  'salted_meat',
  'smoked_meat',
  'cured_hide',
  'wool',
  'egg',
  'milk',
  'human_flesh',
];

export const BARN_EMPIRE_DAILY_QUOTA = 6;
export const BARN_BREED_COOLDOWN_DAYS = 2;
export const BARN_GLOBAL_POP_CAP = 32;
export const BARN_GUARD_COSTS = [0, 120, 280] as const;
export const BARN_WORKER_COST = 65;
export const BARN_SNARE_PRICE = 25;
export const BARN_EXPAND_COSTS = [160, 260, 360, 460] as const;
export const BARN_MAX_CAPACITY_BONUS = 4;
export const BARN_EXOTIC_PRICES: Record<BarnAnimalSpecies, number> = {
  chicken: 185,
  cow: 420,
  sheep: 310,
};

export function getBarnMaxForSpecies(species: BarnAnimalSpecies, capacityBonus = 0): number {
  return BARN_SPECIES_META[species].maxPerBarn + Math.max(0, Math.min(BARN_MAX_CAPACITY_BONUS, Math.floor(capacityBonus)));
}

export function createDefaultLivestockStock(day: number): BarnLivestockStock {
  return {
    chicken: 4,
    cow: 2,
    sheep: 3,
    lastRestockDay: day,
    exoticStock: {
      chicken: 1,
      cow: 1,
      sheep: 1,
      lastRestockDay: day,
    },
  };
}

export function normalizeLivestockStock(raw: unknown, day: number): BarnLivestockStock {
  const def = createDefaultLivestockStock(day);
  if (!raw || typeof raw !== 'object') return def;
  const o = raw as Partial<BarnLivestockStock>;
  const exo = o.exoticStock && typeof o.exoticStock === 'object' ? o.exoticStock : def.exoticStock;
  return {
    chicken: typeof o.chicken === 'number' && Number.isFinite(o.chicken) ? Math.max(0, Math.min(12, Math.floor(o.chicken))) : def.chicken,
    cow: typeof o.cow === 'number' && Number.isFinite(o.cow) ? Math.max(0, Math.min(8, Math.floor(o.cow))) : def.cow,
    sheep: typeof o.sheep === 'number' && Number.isFinite(o.sheep) ? Math.max(0, Math.min(10, Math.floor(o.sheep))) : def.sheep,
    lastRestockDay: typeof o.lastRestockDay === 'number' && Number.isFinite(o.lastRestockDay) ? o.lastRestockDay : day,
    exoticStock: {
      chicken: typeof exo.chicken === 'number' && Number.isFinite(exo.chicken) ? Math.max(0, Math.min(4, Math.floor(exo.chicken))) : def.exoticStock.chicken,
      cow: typeof exo.cow === 'number' && Number.isFinite(exo.cow) ? Math.max(0, Math.min(3, Math.floor(exo.cow))) : def.exoticStock.cow,
      sheep: typeof exo.sheep === 'number' && Number.isFinite(exo.sheep) ? Math.max(0, Math.min(4, Math.floor(exo.sheep))) : def.exoticStock.sheep,
      lastRestockDay: typeof exo.lastRestockDay === 'number' && Number.isFinite(exo.lastRestockDay) ? exo.lastRestockDay : day,
    },
  };
}

export const BARN_FEED_META: Record<
  BarnFeedItemId,
  {
    label: string;
    feedPower: number;
    weightBonusRatio: number;
    qualityBonus: number;
    healthBonus: number;
    buyPrice?: number;
    desc: string;
    tag: string;
  }
> = {
  leaf: {
    label: 'Daun',
    feedPower: 1,
    weightBonusRatio: 0.08,
    qualityBonus: 0,
    healthBonus: 1,
    desc: 'Hemat biaya dari menebang pohon',
    tag: 'Hemat',
  },
  wildflower: {
    label: 'Bunga',
    feedPower: 1,
    weightBonusRatio: 0.14,
    qualityBonus: 1,
    healthBonus: 3,
    desc: 'Bunga alam · naikkan kesehatan & kualitas',
    tag: 'Seimbang',
  },
  animal_feed: {
    label: 'Pakan Ternak',
    feedPower: 2,
    weightBonusRatio: 0.24,
    qualityBonus: 2,
    healthBonus: 4,
    buyPrice: 10,
    desc: 'Standar NPC · +2 kenyang & +bobot baik',
    tag: 'Standar',
  },
  premium_feed: {
    label: 'Pakan Prima',
    feedPower: 3,
    weightBonusRatio: 0.38,
    qualityBonus: 4,
    healthBonus: 8,
    buyPrice: 24,
    desc: 'Racikan gizi tinggi · dorong kualitas Prima',
    tag: 'Prima',
  },
};

export const OGRE_MEAT_PRICES: Record<BarnMeatItemId, { label: string; price: number }> = {
  chicken_meat: { label: 'Daging Ayam', price: 28 },
  mutton: { label: 'Daging Domba', price: 42 },
  beef: { label: 'Daging Sapi', price: 58 },
  raw_meat: { label: 'Daging Mentah', price: 30 },
  salted_meat: { label: 'Daging Asin', price: 66 },
  smoked_meat: { label: 'Daging Asap', price: 78 },
};

const NAMES_BY_SPECIES: Record<BarnAnimalSpecies, string[]> = {
  chicken: ['Piko', 'Meli', 'Cici', 'Kukuru', 'Toto', 'Nana'],
  cow: ['Sari', 'Bima', 'Moka', 'Karamel', 'Lala', 'Bunga'],
  sheep: ['Kapas', 'Awan', 'Salju', 'Wolli', 'Ceri', 'Sura'],
};

export function computeAnimalQuality(qualityPoints: number, health: number, sick: boolean): BarnProductQuality {
  if (sick || health < 45) return 'rendah';
  if (qualityPoints >= 5 && health >= 80) return 'prima';
  if (qualityPoints >= 1 && health >= 55) return 'normal';
  return 'rendah';
}

export function computeGrowthStage(species: BarnAnimalSpecies, weightKg: number, ageDays: number): BarnGrowthStage {
  const meta = BARN_SPECIES_META[species];
  const ratio = weightKg / Math.max(1, meta.maxWeightKg);
  if (ageDays >= 2 || ratio >= 0.72) return 'adult';
  if (ageDays >= 1 || ratio >= 0.45) return 'growing';
  return 'young';
}

export function computeBarnAnimalYield(animal: BarnAnimal): {
  meatCount: number;
  bonusCount: number;
  hideCount: number;
  quality: BarnProductQuality;
  label: string;
} {
  const meta = BARN_SPECIES_META[animal.species];
  const health = typeof animal.health === 'number' ? animal.health : 80;
  const sick = Boolean(animal.sick);
  const qp = typeof animal.qualityPoints === 'number' ? animal.qualityPoints : 2;
  const quality = computeAnimalQuality(qp, health, sick);
  const weightRatio =
    (typeof animal.weightKg === 'number' ? animal.weightKg : meta.baseWeightKg * 1.8) / Math.max(1, meta.maxWeightKg);
  const variant = animal.variant ?? 'normal';
  const variantMult = variant === 'exotic' ? 1.45 : variant === 'swamp' ? 1.2 : 1.0;
  const meatMult = (quality === 'prima' ? 1.55 : quality === 'normal' ? 1.0 : 0.65) * variantMult;
  const meatCount = Math.max(1, Math.round(meta.meatCount * Math.max(0.75, weightRatio + 0.3) * meatMult));
  const bonusCount =
    quality === 'prima' || variant === 'exotic'
      ? meta.bonusCount + 1
      : quality === 'rendah'
        ? Math.max(1, meta.bonusCount - 1)
        : meta.bonusCount;
  const hideCount =
    meta.hideChance > 0 && (meta.hideChance >= 1 || variant !== 'normal' || quality === 'prima' || (animal.seed % 100) / 100 < meta.hideChance)
      ? 1
      : 0;
  const label = quality === 'prima' ? 'Prima' : quality === 'normal' ? 'Normal' : 'Rendah';
  return { meatCount, bonusCount, hideCount, quality, label };
}

export function createBarnAnimal(
  species: BarnAnimalSpecies,
  day: number,
  index: number,
  opts?: { isOffspring?: boolean; sex?: 'M' | 'F'; variant?: 'normal' | 'swamp' | 'exotic' }
): BarnAnimal {
  const meta = BARN_SPECIES_META[species];
  const pool = NAMES_BY_SPECIES[species];
  const baseName = pool[index % pool.length];
  const suffix = Math.floor(index / pool.length);
  const isOffspring = Boolean(opts?.isOffspring);
  const variant = opts?.variant ?? 'normal';
  const startWeight = isOffspring
    ? meta.baseWeightKg
    : Number((meta.baseWeightKg * (variant === 'exotic' ? 2.0 : variant === 'swamp' ? 1.8 : 1.65)).toFixed(1));
  const prefix = variant === 'exotic' ? '★' : variant === 'swamp' ? '🌿' : '';
  return {
    id: `ba_${species}_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    species,
    name: `${prefix}${suffix > 0 ? `${baseName} ${suffix + 1}` : baseName}`,
    fed: 0,
    feedsNeeded: meta.feedsNeeded,
    ready: false,
    addedDay: day,
    seed: (index + 1) * 137 + Math.floor(Math.random() * 99),
    growthStage: isOffspring ? 'young' : 'growing',
    weightKg: startWeight,
    health: variant === 'swamp' ? 96 : variant === 'exotic' ? 92 : isOffspring ? 90 : 86,
    sick: false,
    qualityPoints: variant === 'exotic' ? 4 : variant === 'swamp' ? 2 : isOffspring ? 2 : 1,
    quality: variant === 'exotic' ? 'normal' : 'normal',
    sex: opts?.sex ?? (index % 2 === 0 ? 'F' : 'M'),
    breedCooldownDay: day + (isOffspring ? 2 : 0),
    isOffspring,
    variant,
  };
}

export function createDefaultBarnMeta(day: number): BarnMetaState {
  return {
    cleanliness: 92,
    guardLevel: 0,
    workerAutoCare: false,
    empireQuotaUsed: 0,
    empireQuotaDay: day,
    lastDailyDay: day,
    lastEventNote: 'Kandang dalam kondisi bersih & tenang.',
    raidsPrevented: 0,
    stolenTotal: 0,
    freshness: {
      chicken_meat: 100,
      beef: 100,
      mutton: 100,
      raw_meat: 100,
    },
  };
}

export function normalizeBarnMetaMap(raw: unknown, day: number): Map<string, BarnMetaState> {
  const map = new Map<string, BarnMetaState>();
  if (!raw || typeof raw !== 'object') return map;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue;
    const o = v as Partial<BarnMetaState>;
    const def = createDefaultBarnMeta(day);
    const fr = o.freshness && typeof o.freshness === 'object' ? o.freshness : def.freshness;
    map.set(k, {
      cleanliness: typeof o.cleanliness === 'number' && Number.isFinite(o.cleanliness) ? Math.max(0, Math.min(100, o.cleanliness)) : def.cleanliness,
      guardLevel: typeof o.guardLevel === 'number' && Number.isFinite(o.guardLevel) ? Math.max(0, Math.min(2, Math.floor(o.guardLevel))) : 0,
      workerAutoCare: Boolean(o.workerAutoCare),
      empireQuotaUsed: typeof o.empireQuotaUsed === 'number' && Number.isFinite(o.empireQuotaUsed) ? Math.max(0, Math.floor(o.empireQuotaUsed)) : 0,
      empireQuotaDay: typeof o.empireQuotaDay === 'number' && Number.isFinite(o.empireQuotaDay) ? o.empireQuotaDay : day,
      lastDailyDay: typeof o.lastDailyDay === 'number' && Number.isFinite(o.lastDailyDay) ? o.lastDailyDay : day,
      lastEventNote: typeof o.lastEventNote === 'string' && o.lastEventNote.trim() ? o.lastEventNote : def.lastEventNote,
      raidsPrevented: typeof o.raidsPrevented === 'number' && Number.isFinite(o.raidsPrevented) ? Math.max(0, Math.floor(o.raidsPrevented)) : 0,
      stolenTotal: typeof o.stolenTotal === 'number' && Number.isFinite(o.stolenTotal) ? Math.max(0, Math.floor(o.stolenTotal)) : 0,
      freshness: {
        chicken_meat: typeof fr.chicken_meat === 'number' ? Math.max(0, Math.min(100, fr.chicken_meat)) : 100,
        beef: typeof fr.beef === 'number' ? Math.max(0, Math.min(100, fr.beef)) : 100,
        mutton: typeof fr.mutton === 'number' ? Math.max(0, Math.min(100, fr.mutton)) : 100,
        raw_meat: typeof fr.raw_meat === 'number' ? Math.max(0, Math.min(100, fr.raw_meat)) : 100,
      },
    });
  }
  return map;
}

export function serializeBarnMetaMap(map: Map<string, BarnMetaState>): Record<string, BarnMetaState> {
  const out: Record<string, BarnMetaState> = {};
  for (const [k, m] of map.entries()) {
    out[k] = {
      ...m,
      freshness: { ...m.freshness },
    };
  }
  return out;
}

export function normalizeBarnAnimalsMap(raw: unknown): Map<string, BarnAnimal[]> {
  const map = new Map<string, BarnAnimal[]>();
  if (!raw || typeof raw !== 'object') return map;
  for (const [k, list] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue;
    const clean: BarnAnimal[] = [];
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const o = item as Partial<BarnAnimal>;
      if (o.species !== 'chicken' && o.species !== 'cow' && o.species !== 'sheep') continue;
      const meta = BARN_SPECIES_META[o.species];
      const fed = typeof o.fed === 'number' && Number.isFinite(o.fed) ? Math.max(0, o.fed) : 0;
      const feedsNeeded = typeof o.feedsNeeded === 'number' && o.feedsNeeded > 0 ? o.feedsNeeded : meta.feedsNeeded;
      const health = typeof o.health === 'number' && Number.isFinite(o.health) ? Math.max(0, Math.min(100, o.health)) : 86;
      const sick = Boolean(o.sick);
      const qualityPoints = typeof o.qualityPoints === 'number' && Number.isFinite(o.qualityPoints) ? Math.max(0, o.qualityPoints) : 2;
      const weightKg =
        typeof o.weightKg === 'number' && Number.isFinite(o.weightKg)
          ? Math.max(meta.baseWeightKg * 0.6, Math.min(meta.maxWeightKg, o.weightKg))
          : Number((meta.baseWeightKg * (1.5 + Math.min(1, fed / feedsNeeded) * 0.8)).toFixed(1));
      const growthStage: BarnGrowthStage =
        o.growthStage === 'young' || o.growthStage === 'growing' || o.growthStage === 'adult'
          ? o.growthStage
          : computeGrowthStage(o.species, weightKg, fed >= feedsNeeded ? 2 : 1);
      const quality: BarnProductQuality =
        o.quality === 'rendah' || o.quality === 'normal' || o.quality === 'prima'
          ? o.quality
          : computeAnimalQuality(qualityPoints, health, sick);
      clean.push({
        id: typeof o.id === 'string' && o.id ? o.id : `ba_${o.species}_${clean.length}`,
        species: o.species,
        name: typeof o.name === 'string' && o.name.trim() ? o.name : meta.label,
        fed,
        feedsNeeded,
        ready: Boolean(o.ready || fed >= feedsNeeded),
        addedDay: typeof o.addedDay === 'number' ? o.addedDay : 1,
        seed: typeof o.seed === 'number' ? o.seed : clean.length * 73 + 17,
        growthStage,
        weightKg,
        health,
        sick,
        qualityPoints,
        quality,
        sex: o.sex === 'M' || o.sex === 'F' ? o.sex : clean.length % 2 === 0 ? 'F' : 'M',
        breedCooldownDay: typeof o.breedCooldownDay === 'number' && Number.isFinite(o.breedCooldownDay) ? o.breedCooldownDay : 0,
        isOffspring: Boolean(o.isOffspring),
        variant: o.variant === 'swamp' || o.variant === 'exotic' ? o.variant : 'normal',
      });
    }
    map.set(k, clean);
  }
  return map;
}

export function serializeBarnAnimalsMap(map: Map<string, BarnAnimal[]>): Record<string, BarnAnimal[]> {
  const out: Record<string, BarnAnimal[]> = {};
  for (const [k, list] of map.entries()) {
    out[k] = list.map((a) => ({ ...a }));
  }
  return out;
}

export function getBarnRaidRiskPct(
  meta: BarnMetaState,
  warActive: boolean,
  ogreHostile: boolean,
  weather: WeatherType,
  isNight: boolean
): number {
  let risk = 14;
  if (isNight) risk += 12;
  if (warActive) risk += 22;
  if (ogreHostile) risk += 15;
  if (weather === 'storm' || weather === 'fog' || weather === 'blizzard') risk += 8;
  if (meta.workerAutoCare) risk -= 8;
  if (meta.guardLevel === 1) risk -= 24;
  if (meta.guardLevel >= 2) risk -= 44;
  return Math.max(2, Math.min(82, Math.round(risk)));
}

export function getBarnChannelPriceQuote(
  itemId: BarnTradeItemId,
  baseSellPrice: number,
  opts: {
    empireRelation: number;
    blackMarketHeat: number;
    ogreHostile: boolean;
    warActive: boolean;
    season: Season;
    freshnessPct?: number;
  }
): BarnChannelPriceQuote {
  const freshMult =
    itemId === 'chicken_meat' || itemId === 'beef' || itemId === 'mutton' || itemId === 'raw_meat'
      ? Math.max(0.45, (opts.freshnessPct ?? 100) / 100)
      : 1;
  const relBonus = opts.empireRelation >= 30 ? 1.12 : opts.empireRelation < -15 ? 0.88 : 1.0;
  const winterDemand = opts.season === 'Winter' ? 1.12 : 1.0;
  const warDemand = opts.warActive ? 1.24 : 1.0;
  const ogreDemand = opts.ogreHostile ? 1.15 : 1.0;
  const heatPremium = 1 + Math.min(0.28, opts.blackMarketHeat / 360);

  if (itemId === 'human_flesh') {
    return {
      empire: 0, // Illegal / rejected by Empire
      blackMarket: Math.round(115 * heatPremium),
      ogre: Math.round(92 * warDemand * ogreDemand),
      villager: 0, // Rejected by Villagers
    };
  }

  const isMeat =
    itemId === 'chicken_meat' ||
    itemId === 'beef' ||
    itemId === 'mutton' ||
    itemId === 'raw_meat' ||
    itemId === 'salted_meat' ||
    itemId === 'smoked_meat';

  const empireMult =
    itemId === 'salted_meat'
      ? 1.28
      : itemId === 'cured_hide'
        ? 1.22
        : itemId === 'smoked_meat'
          ? 1.18
          : 1.05;

  const bmMult =
    itemId === 'smoked_meat'
      ? 1.48
      : itemId === 'cured_hide'
        ? 1.42
        : itemId === 'salted_meat'
          ? 1.32
          : 1.35;

  const ogreBase =
    isMeat && itemId in OGRE_MEAT_PRICES ? OGRE_MEAT_PRICES[itemId as BarnMeatItemId].price : Math.round(baseSellPrice * 0.85);

  return {
    empire: Math.max(6, Math.round(baseSellPrice * empireMult * relBonus * winterDemand * freshMult)),
    blackMarket: Math.max(8, Math.round(baseSellPrice * bmMult * heatPremium * freshMult)),
    ogre: Math.max(8, Math.round(ogreBase * (isMeat ? warDemand * ogreDemand : 0.85) * freshMult)),
    villager: Math.max(6, Math.round(baseSellPrice * freshMult)),
  };
}

/** Cozy red-timber Livestock Barn rendered in 2D modern illustrated style with seasonal accents */
export function drawLivestockBarnExterior(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  animTime: number,
  season?: 'Spring' | 'Sakura' | 'Summer' | 'Autumn' | 'Winter'
): void {
  const x = Math.round(baseX - 20);
  const y = Math.round(baseY - 40);
  const outline = '#472c20';
  ctx.save();

  // Consistent directional soft drop shadow
  ctx.fillStyle = 'rgba(34, 38, 34, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x + 38, y + 67, 35, 6.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main barn body (warm muted crimson timber with cel-shading)
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 26, 64, 42, 4);
  ctx.fillStyle = '#9c3e34';
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Shaded right wall & sunlit left highlight
  ctx.fillStyle = '#b45245';
  ctx.beginPath();
  ctx.roundRect(x + 6, y + 28, 30, 38, 2);
  ctx.fill();
  ctx.fillStyle = '#843129';
  ctx.fillRect(x + 48, y + 28, 18, 38);

  // Subtle vertical plank lines
  ctx.strokeStyle = 'rgba(71, 44, 32, 0.18)';
  ctx.lineWidth = 1;
  for (let px = x + 12; px < x + 64; px += 8) {
    ctx.beginPath();
    ctx.moveTo(px, y + 28);
    ctx.lineTo(px, y + 66);
    ctx.stroke();
  }

  // Gambrel barn roof with layered cel-shading
  ctx.beginPath();
  ctx.moveTo(x - 2, y + 27);
  ctx.lineTo(x + 12, y + 8);
  ctx.lineTo(x + 36, y);
  ctx.lineTo(x + 60, y + 8);
  ctx.lineTo(x + 74, y + 27);
  ctx.quadraticCurveTo(x + 36, y + 30, x - 2, y + 27);
  ctx.closePath();
  ctx.fillStyle = '#5f402e';
  ctx.fill();

  // Sunlit left slope highlight
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 25);
  ctx.lineTo(x + 14, y + 9.5);
  ctx.lineTo(x + 36, y + 2.5);
  ctx.lineTo(x + 36, y + 25);
  ctx.closePath();
  ctx.fillStyle = '#78543d';
  ctx.fill();

  // Roof outline
  ctx.beginPath();
  ctx.moveTo(x - 2, y + 27);
  ctx.lineTo(x + 12, y + 8);
  ctx.lineTo(x + 36, y);
  ctx.lineTo(x + 60, y + 8);
  ctx.lineTo(x + 74, y + 27);
  ctx.quadraticCurveTo(x + 36, y + 30, x - 2, y + 27);
  ctx.closePath();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Gentle seasonal roof / foundation accents
  if (season === 'Winter') {
    ctx.strokeStyle = '#dce7f0';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 1, y + 25.5);
    ctx.lineTo(x + 13, y + 8.8);
    ctx.lineTo(x + 36, y + 1.5);
    ctx.lineTo(x + 59, y + 8.8);
    ctx.lineTo(x + 71, y + 25.5);
    ctx.stroke();
  } else if (season === 'Autumn') {
    for (const [lx, ly, col] of [
      [x + 6, y + 66, '#d17838'],
      [x + 63, y + 65, '#dfa848'],
      [x + 14, y + 68, '#b85a2e'],
    ] as const) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 3.2, 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (season === 'Spring') {
    for (const [fx, fy, col] of [
      [x + 8, y + 66, '#f4c7d0'],
      [x + 62, y + 66, '#f7ecc4'],
    ] as const) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft cream roof trim
  ctx.fillStyle = '#efe4cb';
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 24.5, 68, 3.4, 1.5);
  ctx.fill();

  // Hayloft window
  ctx.fillStyle = '#efe4cb';
  ctx.beginPath();
  ctx.roundRect(x + 27.5, y + 10.5, 17, 12.5, 2.2);
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#432d21';
  ctx.fillRect(x + 30, y + 13, 12, 8);
  ctx.fillStyle = '#dfb04e';
  ctx.beginPath();
  ctx.roundRect(x + 30.5, y + 16.8, 11, 4.2, 1.2);
  ctx.fill();

  // Double barn door with crisp cream X bracing
  ctx.fillStyle = '#efe4cb';
  ctx.beginPath();
  ctx.roundRect(x + 21, y + 40, 30, 28, 2.5);
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.fillStyle = '#7c2e26';
  ctx.fillRect(x + 23, y + 42, 26, 25);
  ctx.fillStyle = '#4c1f1a';
  ctx.fillRect(x + 35, y + 42, 2, 25);
  ctx.strokeStyle = '#efe4cb';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 24, y + 43.5);
  ctx.lineTo(x + 34.5, y + 65.5);
  ctx.moveTo(x + 34.5, y + 43.5);
  ctx.lineTo(x + 24, y + 65.5);
  ctx.moveTo(x + 37.5, y + 43.5);
  ctx.lineTo(x + 48, y + 65.5);
  ctx.moveTo(x + 48, y + 43.5);
  ctx.lineTo(x + 37.5, y + 65.5);
  ctx.stroke();

  // Warm swinging lantern halo (zero shadowBlur!)
  const glow = 0.72 + Math.sin(animTime * 4) * 0.14;
  ctx.fillStyle = `rgba(247, 206, 108, ${glow * 0.28})`;
  ctx.beginPath();
  ctx.arc(x + 56, y + 48, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5d472';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.roundRect(x + 53.8, y + 45.5, 4.4, 5.4, 1.4);
  ctx.fill();
  ctx.stroke();

  // Wooden sign plaque above door
  ctx.fillStyle = '#4d3525';
  ctx.strokeStyle = '#d9bc8c';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.roundRect(x + 18, y + 30, 36, 9, 2.2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f9edd2';
  ctx.font = 'bold 6.5px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TERNAK', x + 36, y + 36.8);

  ctx.restore();
}

/** Render illustrated pens, straw bedding, NPC Peternak, and animated Ayam/Sapi/Domba inside the barn */
export function drawLivestockBarnInteriorExtras(
  ctx: CanvasRenderingContext2D,
  roomW: number,
  roomH: number,
  animals: BarnAnimal[],
  animTime: number,
  barnMeta?: BarnMetaState
): void {
  const outline = '#473123';
  const cleanliness = barnMeta?.cleanliness ?? 100;
  const guardLevel = barnMeta?.guardLevel ?? 0;
  ctx.save();

  // Soft straw floor bedding in all 3 pens (clear silhouette & contrast)
  const pens: { x1: number; x2: number; label: string; badgeBg: string; strawTint: string }[] = [
    { x1: 1, x2: 4.35, label: 'AYAM', badgeBg: '#b06528', strawTint: 'rgba(222, 191, 109, 0.42)' },
    { x1: 4.5, x2: 7.55, label: 'SAPI', badgeBg: '#8c3d35', strawTint: 'rgba(216, 184, 102, 0.38)' },
    { x1: 7.7, x2: roomW - 1, label: 'DOMBA', badgeBg: '#526578', strawTint: 'rgba(218, 196, 128, 0.38)' },
  ];
  const penTop = 2;
  const penBottom = Math.min(roomH - 2.6, 5.6);

  for (const pen of pens) {
    const px = pen.x1 * TILE_SIZE;
    const py = penTop * TILE_SIZE;
    const pw = (pen.x2 - pen.x1) * TILE_SIZE;
    const ph = (penBottom - penTop) * TILE_SIZE;

    // Rounded cozy straw bedding
    ctx.fillStyle = pen.strawTint;
    ctx.beginPath();
    ctx.roundRect(px + 2, py + 2, pw - 4, ph - 4, 8);
    ctx.fill();

    // Soft curved straw wisps
    ctx.strokeStyle = 'rgba(240, 214, 134, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let sx = px + 10; sx < px + pw - 10; sx += 22) {
      for (let sy = py + 14; sy < py + ph - 12; sy += 22) {
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + 4, sy - 2, sx + 8, sy + 1);
      }
    }
    ctx.stroke();

    // Subtle dirt / manure patches when barn cleanliness drops
    if (cleanliness < 70) {
      ctx.fillStyle = cleanliness < 35 ? 'rgba(92, 62, 34, 0.58)' : 'rgba(104, 72, 42, 0.34)';
      const patches = cleanliness < 35 ? 4 : 2;
      for (let pi = 0; pi < patches; pi++) {
        const dx = px + 18 + ((pi * 37 + pen.x1 * 19) % Math.max(24, pw - 36));
        const dy = py + 24 + ((pi * 29 + pen.x2 * 13) % Math.max(20, ph - 40));
        ctx.beginPath();
        ctx.ellipse(dx, dy, 6.5, 3.8, pi * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Rounded wooden pen fence with warm thin outline
    ctx.strokeStyle = '#7c5334';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 7);
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.stroke();

    for (let fx = px + 2; fx <= px + pw - 2; fx += 24) {
      ctx.fillStyle = '#996a44';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.roundRect(fx - 2.5, py - 3.5, 5, 8.5, 1.8);
      ctx.roundRect(fx - 2.5, py + ph - 4.5, 5, 8.5, 1.8);
      ctx.fill();
      ctx.stroke();
    }

    // Feed trough at top of each pen
    ctx.fillStyle = '#6f4a2e';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(px + pw / 2 - 19, py + 5, 38, 10, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0b84e';
    ctx.beginPath();
    ctx.roundRect(px + pw / 2 - 16, py + 7, 32, 4.5, 2);
    ctx.fill();

    // Clear illustrated pen label sign
    ctx.fillStyle = pen.badgeBg;
    ctx.strokeStyle = '#efe4cb';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.roundRect(px + pw / 2 - 21, py + ph - 7.5, 42, 12, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fcf6e8';
    ctx.font = 'bold 7px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pen.label, px + pw / 2, py + ph + 1);
  }

  // Illustrated NPC Peternak standing bottom-left inside the barn
  const npcX = 2.4 * TILE_SIZE;
  const npcY = (roomH - 1.7) * TILE_SIZE + Math.sin(animTime * 2.5) * 1.1;
  ctx.fillStyle = 'rgba(34, 28, 22, 0.28)';
  ctx.beginPath();
  ctx.ellipse(npcX + 1.2, npcY + 12.5, 9.5, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#536270';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.roundRect(npcX - 6, npcY + 1, 12, 10, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#4c8c5c';
  ctx.beginPath();
  ctx.roundRect(npcX - 7.2, npcY - 9.5, 14.4, 12.5, 4);
  ctx.fill();
  ctx.stroke();
  // Soft shirt highlight
  ctx.fillStyle = 'rgba(255, 248, 224, 0.18)';
  ctx.beginPath();
  ctx.roundRect(npcX - 5.5, npcY - 8, 4.5, 8.5, 2);
  ctx.fill();

  // Head & expressive eyes
  ctx.fillStyle = '#ecc29f';
  ctx.beginPath();
  ctx.arc(npcX, npcY - 14.5, 5.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#33241c';
  ctx.beginPath();
  ctx.arc(npcX - 2, npcY - 14, 1, 0, Math.PI * 2);
  ctx.arc(npcX + 2, npcY - 14, 1, 0, Math.PI * 2);
  ctx.fill();

  // Rounded straw hat
  ctx.fillStyle = '#dbb15c';
  ctx.beginPath();
  ctx.ellipse(npcX, npcY - 19, 9.5, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(npcX, npcY - 19.5, 5.2, Math.PI, 0);
  ctx.fill();
  ctx.stroke();

  // Clean NPC name plaque
  ctx.fillStyle = 'rgba(54, 38, 26, 0.86)';
  ctx.strokeStyle = 'rgba(235, 206, 152, 0.6)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.roundRect(npcX - 29, npcY - 39, 58, 12, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8eed4';
  ctx.font = 'bold 7px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NPC Peternak', npcX, npcY - 30.5);

  // Draw all barn animals gently bobbing/wandering in smooth illustrated style
  for (let i = 0; i < animals.length; i++) {
    const a = animals[i];
    const meta = BARN_SPECIES_META[a.species];
    const spanX = (meta.penMaxTx - meta.penMinTx) * TILE_SIZE;
    const spanY = (meta.penMaxTy - meta.penMinTy) * TILE_SIZE;
    const t = animTime * 0.55 + a.seed * 0.13;
    const baseTx = meta.penMinTx * TILE_SIZE + ((a.seed * 37) % Math.max(20, Math.floor(spanX)));
    const baseTy = meta.penMinTy * TILE_SIZE + ((a.seed * 53) % Math.max(20, Math.floor(spanY)));
    const ax = Math.max(
      meta.penMinTx * TILE_SIZE + 8,
      Math.min(meta.penMaxTx * TILE_SIZE - 8, baseTx + Math.sin(t) * 14)
    );
    const ay = Math.max(
      meta.penMinTy * TILE_SIZE + 12,
      Math.min(meta.penMaxTy * TILE_SIZE - 10, baseTy + Math.cos(t * 0.7) * 8)
    );
    const hop = Math.abs(Math.sin(animTime * 4 + a.seed)) * (a.species === 'chicken' ? 2.2 : 1.0);
    const facing = Math.cos(t) >= 0 ? 1 : -1;

    ctx.save();
    ctx.translate(ax, ay);
    ctx.fillStyle = 'rgba(42, 32, 22, 0.22)';
    ctx.beginPath();
    ctx.ellipse(1, 5.5, a.species === 'chicken' ? 6.2 : 11.2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    const scale = a.growthStage === 'young' ? 0.72 : a.growthStage === 'adult' ? 1.06 : 0.94;
    ctx.scale(facing * scale, scale);
    if (a.sick) {
      ctx.globalAlpha = 0.85;
    }
    ctx.strokeStyle = a.sick ? '#6b4d46' : outline;
    ctx.lineWidth = 1.0;

    const av = a.variant ?? 'normal';
    if (a.species === 'chicken') {
      // Soft plump cream / swamp sage / exotic golden hen
      ctx.fillStyle = av === 'exotic' ? '#f5cf58' : av === 'swamp' ? '#8ea386' : '#f8f0dc';
      ctx.beginPath();
      ctx.ellipse(0, -1.8 - hop, 5.8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Wing shade
      ctx.fillStyle = av === 'exotic' ? '#dfaa32' : av === 'swamp' ? '#6c8064' : '#e5d9bc';
      ctx.beginPath();
      ctx.ellipse(-1.2, -1.2 - hop, 3, 2, -0.2, 0, Math.PI * 2);
      ctx.fill();
      // Red / amber comb
      ctx.fillStyle = av === 'exotic' ? '#e86f34' : '#cf5246';
      ctx.beginPath();
      ctx.arc(0.5, -7.2 - hop, 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Beak & eye
      ctx.fillStyle = '#dfa042';
      ctx.beginPath();
      ctx.moveTo(5, -3.5 - hop);
      ctx.lineTo(8.2, -2.3 - hop);
      ctx.lineTo(5, -1.1 - hop);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#33241c';
      ctx.beginPath();
      ctx.arc(2.6, -3.2 - hop, 0.9, 0, Math.PI * 2);
      ctx.fill();
    } else if (a.species === 'cow') {
      // Legs
      ctx.fillStyle = '#524036';
      ctx.beginPath();
      ctx.roundRect(-8.5, 0.5, 3.2, 5.5, 1.2);
      ctx.roundRect(5.2, 0.5, 3.2, 5.5, 1.2);
      ctx.fill();
      // Rounded spotted / swamp olive / exotic obsidian-gold cow body
      ctx.fillStyle = av === 'exotic' ? '#3d4754' : av === 'swamp' ? '#6d7c6b' : '#f2ede2';
      ctx.beginPath();
      ctx.roundRect(-11.5, -12.5 - hop, 22, 14.5, 6);
      ctx.fill();
      ctx.stroke();
      // Spots
      ctx.fillStyle = av === 'exotic' ? '#e5b84b' : av === 'swamp' ? '#4f5e4d' : '#525f6d';
      ctx.beginPath();
      ctx.ellipse(-4.5, -8.5 - hop, 3.8, 3.2, 0.3, 0, Math.PI * 2);
      ctx.ellipse(3.5, -5.2 - hop, 3.2, 2.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      // Cute muzzle head
      ctx.fillStyle = av === 'exotic' ? '#586475' : av === 'swamp' ? '#8c998a' : '#eab6b2';
      ctx.beginPath();
      ctx.roundRect(8, -10.5 - hop, 7.6, 7.6, 3.2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#33241c';
      ctx.beginPath();
      ctx.arc(10.8, -7.8 - hop, 1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Fluffy cloud / swamp sage / exotic silver sheep
      ctx.fillStyle = '#4c545e';
      ctx.beginPath();
      ctx.roundRect(-6.2, 0.5, 3, 5.5, 1.2);
      ctx.roundRect(3.2, 0.5, 3, 5.5, 1.2);
      ctx.fill();
      ctx.fillStyle = av === 'exotic' ? '#cfdbe6' : av === 'swamp' ? '#95a694' : '#edeae1';
      ctx.beginPath();
      ctx.ellipse(0, -5.8 - hop, 10.8, 8.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = av === 'exotic' ? '#aec2d4' : av === 'swamp' ? '#7b8c7a' : '#d7d2c6';
      ctx.beginPath();
      ctx.ellipse(2, -3.5 - hop, 7.5, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = av === 'exotic' ? '#465466' : '#58626e';
      ctx.beginPath();
      ctx.ellipse(9.5, -6.8 - hop, 4.2, 3.8, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#faf6ed';
      ctx.beginPath();
      ctx.arc(10.4, -7.5 - hop, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Ready-to-harvest / sick status badge above animal
    if (a.sick) {
      ctx.fillStyle = '#c24141';
      ctx.beginPath();
      ctx.arc(ax, ay - 22 - hop, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5f5';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+', ax, ay - 19.2 - hop);
    } else if (a.ready) {
      const pulse = 0.78 + Math.sin(animTime * 6 + a.seed) * 0.22;
      const isPrima = a.quality === 'prima';
      ctx.fillStyle = isPrima ? `rgba(255, 214, 70, ${pulse})` : `rgba(242, 198, 72, ${pulse})`;
      ctx.font = isPrima ? 'bold 13px sans-serif' : 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isPrima ? '♛' : '★', ax, ay - 20 - hop);
    }
  }

  // Guard lantern/post badge near right barn entrance when security hired
  if (guardLevel >= 1) {
    const gx = (roomW - 2.1) * TILE_SIZE;
    const gy = (roomH - 1.7) * TILE_SIZE;
    ctx.fillStyle = 'rgba(34, 28, 22, 0.24)';
    ctx.beginPath();
    ctx.ellipse(gx, gy + 11, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = guardLevel >= 2 ? '#425b78' : '#735b41';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(gx - 6, gy - 8, 12, 18, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = guardLevel >= 2 ? '#b8cde0' : '#d6c19e';
    ctx.beginPath();
    ctx.arc(gx, gy - 12, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(54, 38, 26, 0.86)';
    ctx.beginPath();
    ctx.roundRect(gx - 24, gy - 32, 48, 10, 3.5);
    ctx.fill();
    ctx.fillStyle = '#f8eed4';
    ctx.font = 'bold 6.2px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(guardLevel >= 2 ? 'Penjaga Lv2' : 'Jaga Lv1', gx, gy - 24.5);
  }

  ctx.restore();
}
