import {
  ACHIEVEMENTS,
  CROPS,
  ITEMS,
  MONSTER_DEFS,
  NPC_SHOP_ITEMS,
  PROFESSION_SHOP_POOLS,
  QUESTS,
  RECIPES,
} from './constants';
import { ILLEGAL_GOODS_CATALOG } from './blackMarket';
import { WITCH_TRADE_OFFERS } from './cursedWitch';
import { BARN_SPECIES_META } from './livestockBarn';
import { BLACK_MARKET_EXCLUSIVE_ITEMS } from './livingWorld';
import {
  FACTION_LABELS,
  FACTION_SPECIALTY_ITEMS,
  ROAD_MERCHANT_POOLS,
  ROAD_MERCHANT_TITLES,
  ROLE_STOCK_POOLS,
} from './npcLife';
import { SPIRIT_MONSTER_DEFS, SPIRIT_SHOP_ITEMS } from './spiritRealm';
import { FESTIVAL_OFFERS, TRAP_REWARD_POOL } from './villageExtras';
import type {
  FactionId,
  ItemId,
  RoadMerchantArchetype,
  VillagerProfession,
  WorldNpcRole,
} from './types';

export type WorldOrigin = 'overworld' | 'spirit_realm' | 'both';

export type ItemSourceKind =
  | 'craft'
  | 'shop'
  | 'black_market'
  | 'drop'
  | 'gather'
  | 'farm_fish'
  | 'quest_event'
  | 'spirit'
  | 'unobtainable';

export interface ItemSourceEntry {
  label: string;
  kind: ItemSourceKind;
  world?: 'overworld' | 'spirit_realm';
}

export interface ItemCatalogInfo {
  sources: ItemSourceEntry[];
  kinds: Set<ItemSourceKind>;
  origin: WorldOrigin;
  hasRealSource: boolean;
  sellNote?: string;
}

export const SOURCE_KIND_LABELS: Record<ItemSourceKind, string> = {
  craft: 'Crafting',
  shop: 'Toko / NPC',
  black_market: 'Pasar Gelap',
  drop: 'Drop Mob',
  gather: 'Alam / Tambang',
  farm_fish: 'Tani / Pancing / Ternak',
  quest_event: 'Event / Quest',
  spirit: 'Alam Arwah',
  unobtainable: 'Belum Ada Sumber',
};

const STATION_LABEL: Record<string, string> = {
  hand: 'Tangan',
  workbench: 'Workbench',
  furnace: 'Tungku',
  cooking: 'Masak',
};

const PROFESSION_LABEL: Record<VillagerProfession, string> = {
  farmer: 'Petani',
  blacksmith: 'Pandai Besi',
  merchant: 'Pedagang',
  carpenter: 'Tukang Kayu',
  mason: 'Tukang Batu',
  builder: 'Pembangun',
  fisherman: 'Nelayan',
  miner: 'Penambang',
  guard: 'Penjaga',
  cook: 'Koki',
};

const WORLD_ROLE_LABEL: Partial<Record<WorldNpcRole, string>> = {
  merchant: 'Pedagang Desa',
  wandering_trader: 'Pedagang Keliling',
  blacksmith: 'Pandai Besi',
  weaponsmith: 'Empu Senjata',
  farmer: 'Petani',
  hunter: 'Pemburu',
  food_seller: 'Penjual Makanan',
  cook: 'Koki',
  alchemist: 'Alkemis',
  fisherman: 'Nelayan',
  artisan: 'Pengrajin',
  woodcutter: 'Penebang Kayu',
  goblin_trader: 'Pedagang Goblin',
  elf_archer: 'Pemanah Elf',
  elf_mage: 'Penyihir Elf',
  elf_ranger: 'Penjaga Elf',
};

const SPIRIT_EXCLUSIVE_ITEMS = new Set<ItemId>([
  'spirit_dust',
  'ectoplasm',
  'dark_fur',
  'ancient_claw',
  'spirit_flame',
  'burning_core',
  'phantom_hair',
  'white_veil',
  'spirit_fang',
  'guardian_pelt',
  'spirit_crystal',
  'blood_lotus',
  'moonflower',
  'ghost_mushroom',
  'spirit_root',
  'eternal_grass',
  'spirit_seed_pack',
  'spirit_mustika',
  'spirit_elixir',
  'spirit_amulet',
  'ancient_spirit_key',
  'prabu_crown',
]);

/**
 * Verified obtain sources that live directly inside engine.ts logic
 * (gathering, mining, fishing, diving, dragon loot, abandoned houses,
 * special encounters, starting gear, etc.).
 * Every entry below corresponds to real spawnDrop/addItem/equipment code.
 */
const DIRECT_CODE_SOURCES: Partial<Record<ItemId, ItemSourceEntry[]>> = {
  // Starting equipment
  wooden_hoe: [{ label: 'Perlengkapan awal permainan', kind: 'quest_event' }],
  watering_can: [{ label: 'Perlengkapan awal permainan', kind: 'quest_event' }],
  fishing_rod: [{ label: 'Perlengkapan awal permainan', kind: 'quest_event' }],

  // Tree chopping / foraging / mining
  wood: [{ label: 'Tebang pohon (Oak/Elder/Mob/Spirit Tree) & batang kayu', kind: 'gather' }],
  leaf: [{ label: 'Tebang pohon & panen semak herbal', kind: 'gather' }],
  apple: [{ label: 'Tebang pohon Oak (30%) & Elder Tree (40%)', kind: 'gather' }],
  mushroom: [{ label: 'Ambil jamur liar & Elder Tree (55%)', kind: 'gather' }],
  coal: [{ label: 'Tambang batu bara (Coal Rock) & Mob Tree (55%)', kind: 'gather' }],
  slime_gel: [{ label: 'Tebang Mob Tree (35%)', kind: 'gather' }],
  wildflower: [{ label: 'Petik bunga liar, Moon Flower & anggrek', kind: 'gather' }],
  crystal: [{ label: 'Tambang Ore Rock, Spirit Tree (38%) & Moon Flower (32%)', kind: 'gather' }],
  stone: [{ label: 'Tambang batu (Rock / Ore / Iron / Coal Rock)', kind: 'gather' }],
  iron_ore: [{ label: 'Tambang Iron Rock', kind: 'gather' }],
  berry: [{ label: 'Petik semak beri (Berry Bush), anggrek & semak herbal', kind: 'gather' }],
  fiber: [{ label: 'Panen rumpun serat (Fiber Tuft) & semak herbal', kind: 'gather' }],
  wheat_seed: [{ label: 'Rumpun serat Fiber Tuft (22%)', kind: 'gather' }],
  swamp_moss: [{ label: 'Rumpun serat di Rawa & anggrek tropis (50%)', kind: 'gather' }],
  sulfur_tar: [
    { label: 'Rumpun serat / jamur di Rawa', kind: 'gather' },
    { label: 'Peti terkunci Rumah Terbengkalai', kind: 'quest_event' },
  ],
  bog_lotus: [{ label: 'Bunga liar di bioma Rawa (55%)', kind: 'gather' }],
  copper_ore: [{ label: 'Peti rumah desa Goblin', kind: 'quest_event' }],
  gold_ore: [{ label: 'Peti rumah wilayah Kekaisaran', kind: 'quest_event' }],
  healing_potion: [
    { label: 'Semak herbal liar (25%)', kind: 'gather' },
    { label: 'Peti rumah bangsawan & Rumah Terbengkalai', kind: 'quest_event' },
  ],

  // Fishing & diving
  raw_fish: [
    { label: 'Memancing di sungai / danau', kind: 'farm_fish' },
    { label: 'Menyelam di air dalam (12%)', kind: 'farm_fish' },
  ],
  rare_fish: [{ label: 'Memancing (naik saat malam/hujan/danau/skill)', kind: 'farm_fish' }],
  pearl: [
    { label: 'Menyelam di air dalam (8%)', kind: 'farm_fish' },
    { label: 'Peti rumah pedagang', kind: 'quest_event' },
  ],
  coral: [{ label: 'Menyelam di air dalam (20%)', kind: 'farm_fish' }],
  sunken_wood: [{ label: 'Menyelam di air dalam (20%)', kind: 'farm_fish' }],
  kelp: [{ label: 'Menyelam di air dalam (24%)', kind: 'farm_fish' }],
  shell: [{ label: 'Menyelam di air dalam (16%)', kind: 'farm_fish' }],

  // Wild animals & livestock barn processing/shop
  raw_meat: [{ label: 'Berburu hewan liar', kind: 'drop' }],
  leather: [
    { label: 'Berburu hewan liar', kind: 'drop' },
    { label: 'Panen ternak di Kandang Ternak', kind: 'farm_fish' },
  ],
  alchemy_reagent: [{ label: 'Drop Anaconda / Buaya (60%)', kind: 'drop' }],
  salted_meat: [{ label: 'Pengawetan daging (garam) di Kandang Ternak', kind: 'farm_fish' }],
  smoked_meat: [{ label: 'Pengasapan daging di Kandang Ternak', kind: 'farm_fish' }],
  cured_hide: [{ label: 'Penyamakan kulit di Kandang Ternak', kind: 'farm_fish' }],
  premium_feed: [{ label: 'Beli dari NPC Kandang Ternak', kind: 'shop' }],
  livestock_tonic: [{ label: 'Beli dari NPC Kandang Ternak', kind: 'shop' }],
  sea_salt: [{ label: 'Beli dari NPC Kandang Ternak', kind: 'shop' }],

  // Cursed Witch drops
  witch_brew_tonic: [
    { label: 'Drop Penyihir Terkutuk (100%)', kind: 'drop' },
    { label: 'Peti gubuk Penyihir terbengkalai', kind: 'quest_event' },
  ],
  curse_ward_elixir: [
    { label: 'Drop Penyihir Terkutuk (65%)', kind: 'drop' },
    { label: 'Peti gubuk Penyihir aktif', kind: 'quest_event' },
  ],

  // Dragon & variant drops
  dragon_scale: [{ label: 'Drop semua Naga (×3)', kind: 'drop' }],
  dragon_bone: [{ label: 'Drop semua Naga (×2)', kind: 'drop' }],
  dragon_claw: [{ label: 'Drop Naga besar/inti (×2)', kind: 'drop' }],
  dragon_heart: [{ label: 'Drop Naga besar/inti (×1)', kind: 'drop' }],
  dragon_egg: [{ label: 'Drop Naga (pasti jika membawa telur / 35%)', kind: 'drop' }],
  crimson_dragon_scale: [{ label: 'Drop Naga Api (Fire Dragon ×2)', kind: 'drop' }],
  ember_heart: [{ label: 'Drop Naga Api (Fire Dragon ×1)', kind: 'drop' }],
  frost_preserver_crystal: [{ label: 'Drop Naga Es (Ice Dragon ×2)', kind: 'drop' }],
  ancient_jade: [{ label: 'Drop Naga Gunung / Hutan / Kuno', kind: 'drop' }],
  fertile_sap: [{ label: 'Drop Naga Gunung / Hutan / Kuno (×2)', kind: 'drop' }],
  thunder_core: [{ label: 'Drop Naga Bayangan (Shadow Dragon)', kind: 'drop' }],

  // Imperial honors & ogre drops
  imperial_greatsword: [{ label: 'Penghargaan Kekaisaran (Naga ke-1 yang dikalahkan)', kind: 'quest_event' }],
  hero_cloak: [{ label: 'Penghargaan Kekaisaran (Naga ke-2+ yang dikalahkan)', kind: 'quest_event' }],
  royal_medal: [{ label: 'Penghargaan Kekaisaran & pemburu ancaman gaib', kind: 'quest_event' }],
  human_flesh: [{ label: 'Drop Ogre (×1) / Raja Ogre (×3)', kind: 'drop' }],
  ogre_warhorn: [{ label: 'Drop Raja Ogre di Desa Ogre', kind: 'drop' }],

  // Abandoned house relics & chests
  rusty_key: [{ label: 'Rak Alat Tua di Rumah Terbengkalai', kind: 'quest_event' }],
  relic_iron_axe: [{ label: 'Rak Alat Tua di Rumah Terbengkalai (acak)', kind: 'quest_event' }],
  old_explorer_compass: [{ label: 'Rak Alat Tua / Peti Terkunci Rumah Terbengkalai', kind: 'quest_event' }],
  ancient_mason_belt: [{ label: 'Rak Alat Tua / Peti Terkunci Rumah Terbengkalai', kind: 'quest_event' }],
  aged_stamina_elixir: [{ label: 'Rak Alat Tua / Peti Terkunci Rumah Terbengkalai', kind: 'quest_event' }],

  // Special mythic encounters
  travelers_compass: [{ label: 'Hadiah harian Peri Mitos Putih (1×/hari)', kind: 'quest_event' }],
  spirit_lantern: [{ label: 'Berkat pertama Peri Mitos Putih', kind: 'quest_event' }],
  dimension_charm: [{ label: 'Berkat pertama Peri Mitos Putih', kind: 'quest_event' }],
  mythic_dew_blade: [{ label: 'Berkat pertama Peri Mitos Putih', kind: 'quest_event' }],
  mythic_seed: [{ label: 'Berkat pertama Peri Mitos Putih (×2)', kind: 'quest_event' }],
  demension: [{ label: 'Berkat pertama Peri Mitos Putih', kind: 'quest_event' }],
  ancient_relic: [{ label: 'Hadiah Rusa Bersinar / Peri Bersinar (malam)', kind: 'quest_event' }],

  // Spirit Realm gate offerings, gather nodes, fishing, ruins & endings
  ancient_stone: [{ label: 'Sesaji di sekitar Gerbang Roh (Hutan Kuno)', kind: 'quest_event' }],
  jasmine_flower: [{ label: 'Sesaji di sekitar Gerbang Roh (Hutan Kuno)', kind: 'quest_event' }],
  incense: [{ label: 'Sesaji di sekitar Gerbang Roh (Hutan Kuno)', kind: 'quest_event' }],
  spirit_mustika: [
    { label: 'Sesaji Gerbang Roh (Hutan Kuno)', kind: 'quest_event' },
    { label: 'Peti Reruntuhan Kuno (Alam Arwah)', kind: 'spirit', world: 'spirit_realm' },
  ],
  ghost_mushroom: [{ label: 'Panen simpul alam di Alam Arwah', kind: 'spirit', world: 'spirit_realm' }],
  moonflower: [{ label: 'Panen simpul alam di Alam Arwah', kind: 'spirit', world: 'spirit_realm' }],
  spirit_root: [{ label: 'Panen simpul alam di Alam Arwah', kind: 'spirit', world: 'spirit_realm' }],
  eternal_grass: [{ label: 'Panen simpul alam di Alam Arwah', kind: 'spirit', world: 'spirit_realm' }],
  blood_lotus: [{ label: 'Panen simpul alam di Regret Swamp (Alam Arwah)', kind: 'spirit', world: 'spirit_realm' }],
  phantom_fish: [{ label: 'Memancing di Dermaga Danau Cermin (Alam Arwah)', kind: 'spirit', world: 'spirit_realm' }],
  spirit_crystal: [
    { label: 'Peti Reruntuhan Kuno & pancing Danau Cermin (28%)', kind: 'spirit', world: 'spirit_realm' },
  ],
  prabu_crown: [{ label: 'Ending Berdamai / Bersekutu di Istana Sunyi', kind: 'spirit', world: 'spirit_realm' }],
};

function formatIngredients(ingredients: { item: ItemId; count: number }[]): string {
  return ingredients
    .map((ing) => `${ing.count}× ${ITEMS[ing.item]?.name ?? ing.item}`)
    .join(', ');
}

let cachedIndex: Map<ItemId, ItemCatalogInfo> | null = null;

export function buildItemCatalogIndex(): Map<ItemId, ItemCatalogInfo> {
  if (cachedIndex) return cachedIndex;

  const entryMap = new Map<ItemId, ItemSourceEntry[]>();
  const seenKeys = new Map<ItemId, Set<string>>();
  const sellNotes = new Map<ItemId, string>();
  const hasOverworld = new Set<ItemId>();
  const hasSpirit = new Set<ItemId>(SPIRIT_EXCLUSIVE_ITEMS);

  const add = (
    id: ItemId,
    label: string,
    kind: ItemSourceKind,
    world: 'overworld' | 'spirit_realm' = 'overworld'
  ) => {
    let seen = seenKeys.get(id);
    if (!seen) {
      seen = new Set<string>();
      seenKeys.set(id, seen);
    }
    const dedupeKey = `${kind}:${label}`;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);

    let list = entryMap.get(id);
    if (!list) {
      list = [];
      entryMap.set(id, list);
    }
    list.push({ label, kind, world });
    if (world === 'spirit_realm') hasSpirit.add(id);
    else hasOverworld.add(id);
  };

  // 1. Crafting recipes (include exact station + ingredients!)
  for (const r of RECIPES) {
    const station = STATION_LABEL[r.station] ?? r.station;
    const ingStr = formatIngredients(r.ingredients);
    add(r.result, `Craft ${station} (${ingStr})`, 'craft');
  }

  // 2. Elder Rowan's shop
  for (const id of NPC_SHOP_ITEMS) {
    add(id, 'Toko Rowan', 'shop');
  }

  // 3. Village profession shops
  for (const [prof, pool] of Object.entries(PROFESSION_SHOP_POOLS) as [VillagerProfession, ItemId[]][]) {
    const pLabel = PROFESSION_LABEL[prof] ?? prof;
    for (const id of pool) {
      add(id, `Shop ${pLabel} Desa`, 'shop');
    }
  }

  // 4. World NPC trader pools, faction specialties & road caravans
  const npcRoleIndex = new Map<ItemId, string[]>();
  const pushRole = (id: ItemId, roleLabel: string) => {
    let arr = npcRoleIndex.get(id);
    if (!arr) {
      arr = [];
      npcRoleIndex.set(id, arr);
    }
    if (!arr.includes(roleLabel)) arr.push(roleLabel);
  };

  for (const [role, pool] of Object.entries(ROLE_STOCK_POOLS) as [WorldNpcRole, ItemId[]][]) {
    const rLabel = WORLD_ROLE_LABEL[role] ?? role;
    for (const id of pool) pushRole(id, rLabel);
  }
  for (const [faction, pool] of Object.entries(FACTION_SPECIALTY_ITEMS) as [FactionId, ItemId[]][]) {
    const fLabel = FACTION_LABELS[faction] ?? faction;
    for (const id of pool) pushRole(id, `Wilayah ${fLabel}`);
  }
  for (const [arch, pool] of Object.entries(ROAD_MERCHANT_POOLS) as [RoadMerchantArchetype, ItemId[]][]) {
    const aLabel = ROAD_MERCHANT_TITLES[arch] ?? arch;
    for (const id of pool) pushRole(id, aLabel);
  }
  for (const [id, labels] of npcRoleIndex.entries()) {
    const preview = labels.slice(0, 2).join(' / ');
    const extra = labels.length > 2 ? ` +${labels.length - 2}` : '';
    add(id, `NPC Dunia: ${preview}${extra}`, 'shop');
  }

  // 5. Village Festival stall
  for (const offer of FESTIVAL_OFFERS) {
    add(offer.item, `Stan Festival Desa (${offer.price}g)`, 'shop');
  }

  // 6. Cursed Witch trade offers
  for (const offer of WITCH_TRADE_OFFERS) {
    add(offer.itemId, `Tukar Penyihir Terkutuk (${offer.price}g)`, 'shop');
  }

  // 7. Swamp Trap rewards
  for (const trap of TRAP_REWARD_POOL) {
    add(trap.item, 'Perangkap Rawa (Swamp Trap)', 'farm_fish');
  }

  // 8. Livestock Barn products
  for (const meta of Object.values(BARN_SPECIES_META)) {
    add(meta.meatItem, `Panen ${meta.label} di Kandang Ternak`, 'farm_fish');
    add(meta.bonusItem, `Panen ${meta.label} di Kandang Ternak`, 'farm_fish');
  }

  // 9. Black Market catalogs
  for (const entry of ILLEGAL_GOODS_CATALOG) {
    add(entry.itemId, `Pasar Gelap (${entry.basePrice}g)`, 'black_market');
  }
  for (const id of BLACK_MARKET_EXCLUSIVE_ITEMS) {
    add(id, 'Pasar Gelap (Eksklusif)', 'black_market');
  }

  // 10. Monster drops (with exact chance %)
  for (const mob of Object.values(MONSTER_DEFS)) {
    for (const d of mob.drops) {
      const pct = Math.round(d.chance * 100);
      add(d.item, `Drop ${mob.name} (${pct}%)`, 'drop');
    }
  }

  // 11. Spirit Realm shop (only buyable entries count as obtain sources!)
  for (const entry of SPIRIT_SHOP_ITEMS) {
    if (entry.buyEssence !== undefined) {
      add(entry.item, `Pedagang Arwah (${entry.buyEssence} Essence)`, 'spirit', 'spirit_realm');
    } else {
      sellNotes.set(entry.item, `Bisa dijual ke Pedagang Arwah (${entry.sellEssence} Essence)`);
    }
  }

  // 12. Spirit Realm monster drops (with exact chance %)
  for (const smob of Object.values(SPIRIT_MONSTER_DEFS)) {
    for (const d of smob.dropTable) {
      const pct = Math.round(d.chance * 100);
      add(d.item, `Drop ${smob.name} (${pct}%)`, 'spirit', 'spirit_realm');
    }
  }

  // 13. Quests & Achievements
  for (const q of QUESTS) {
    for (const r of q.rewardItems) {
      add(r.item, `Quest: ${q.title}`, 'quest_event');
    }
  }
  for (const a of ACHIEVEMENTS) {
    for (const r of a.rewardItems) {
      add(r.item, `Achievement: ${a.title}`, 'quest_event');
    }
  }

  // 14. Crops (pulled live from CROPS table!)
  const seasonShort: Record<string, string> = {
    Spring: 'Semi',
    Sakura: 'Sakura',
    Summer: 'Panas',
    Autumn: 'Gugur',
    Winter: 'Dingin',
  };
  for (const crop of Object.values(CROPS)) {
    const seasons = crop.seasons.map((s) => seasonShort[s] ?? s).join('/');
    const regrowTag = crop.regrows ? ' · tumbuh ulang' : '';
    add(
      crop.harvestItem,
      `Tanam ${ITEMS[crop.seedItem]?.name ?? crop.seedItem} (${crop.growDays} hari · ${seasons}${regrowTag})`,
      'farm_fish'
    );
  }

  // 15. Direct verified engine.ts sources
  for (const [id, entries] of Object.entries(DIRECT_CODE_SOURCES) as [ItemId, ItemSourceEntry[]][]) {
    for (const e of entries) {
      add(id, e.label, e.kind, e.world ?? 'overworld');
    }
  }

  const out = new Map<ItemId, ItemCatalogInfo>();
  for (const id of Object.keys(ITEMS) as ItemId[]) {
    const sources = entryMap.get(id) ?? [];
    const hasRealSource = sources.length > 0;
    const kinds = new Set<ItemSourceKind>(hasRealSource ? sources.map((s) => s.kind) : ['unobtainable']);
    const ow = hasOverworld.has(id);
    const sp = hasSpirit.has(id);
    const origin: WorldOrigin = ow && sp ? 'both' : sp ? 'spirit_realm' : 'overworld';
    out.set(id, {
      sources,
      kinds,
      origin,
      hasRealSource,
      sellNote: sellNotes.get(id),
    });
  }

  cachedIndex = out;
  return out;
}
