import { useMemo, useState } from 'react';
import { BookOpen, Search, Shield, Skull, Wrench, X } from 'lucide-react';
import {
  ACHIEVEMENTS,
  ITEMS,
  MONSTER_DEFS,
  NPC_SHOP_ITEMS,
  PROFESSION_SHOP_POOLS,
  QUESTS,
  RECIPES,
  getRarityColor,
} from '../game/constants';
import { ILLEGAL_GOODS_CATALOG } from '../game/blackMarket';
import { BLACK_MARKET_EXCLUSIVE_ITEMS } from '../game/livingWorld';
import type { SpriteAtlas } from '../game/sprites';
import type { BiomeType, ItemCategory, ItemDef, ItemId, MonsterDef, VillagerProfession } from '../game/types';
import { ItemIcon } from './PixelSprite';

interface CatalogModalProps {
  atlas: SpriteAtlas | null;
  onClose: () => void;
}

type CatalogTab = 'items' | 'mobs';
type ItemFilter = 'all' | 'tool' | 'weapon' | 'armor' | 'consumable' | 'seeds' | 'material' | 'misc';
type MobFilter = 'all' | 'common' | 'night' | 'boss' | 'special';

const PAGE_SIZE = 30;

const CATEGORY_LABELS: Record<ItemCategory, string> = {
  tool: 'Alat',
  weapon: 'Senjata',
  armor: 'Armor',
  food: 'Makanan',
  potion: 'Ramuan',
  seeds: 'Benih',
  resource: 'Sumber Daya',
  material: 'Material',
  misc: 'Khusus',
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
  builder: 'Pembangun',
  fisherman: 'Nelayan',
  miner: 'Penambang',
  guard: 'Penjaga',
  cook: 'Koki',
};

const BIOME_LABEL: Record<BiomeType, string> = {
  meadow: 'Padang Rumput',
  forest: 'Hutan',
  dense_forest: 'Hutan Lebat',
  ancient_forest: 'Hutan Kuno',
  dark_forest: 'Hutan Gelap',
  crystal_forest: 'Hutan Kristal',
  mountain: 'Pegunungan',
  snow_mountains: 'Gunung Salju',
  frozen_tundra: 'Tundra Beku',
  swamp: 'Rawa Becek',
  river: 'Sungai',
  lake: 'Danau',
  desert: 'Gurun',
  volcanic: 'Vulkanik',
  cave: 'Gua',
  ruins: 'Reruntuhan',
  dragon_territory: 'Wilayah Naga',
  secret: 'Zona Secret',
};

const SPECIAL_ITEM_SOURCES: Partial<Record<ItemId, string>> = {
  spirit_lantern: 'Hadiah Peri Mitos Putih',
  mythic_dew_blade: 'Hadiah Peri Mitos Putih',
  dimension_charm: 'Hadiah Peri Mitos Putih',
  mythic_seed: 'Hadiah Peri Mitos Putih',
  demension: 'Hadiah Peri Mitos Putih',
  ancient_relic: 'Hadiah Rusa Bersinar',
  imperial_greatsword: 'Hadiah Kaisar',
  royal_medal: 'Gelar/Hadiah Kekaisaran',
  sulfur_tar: 'Peti Rumah Terbengkalai / Pasar Gelap',
  swamp_moss: 'Peti Rumah Terbengkalai / Rawa',
  bog_lotus: 'Peti Rumah Terbengkalai / Rawa',
  travelers_compass: 'Hadiah Peri Mitos Putih',
  exotic_chicken_seed: 'Pasar Gelap',
  exotic_cow_seed: 'Pasar Gelap',
  exotic_sheep_seed: 'Pasar Gelap',
  rusty_key: 'Rumah Terbengkalai (Rak Alat Tua)',
  old_explorer_compass: 'Rumah Terbengkalai (Rak Alat / Peti Terkunci)',
  relic_iron_axe: 'Rumah Terbengkalai (Rak Alat Tua)',
  ancient_mason_belt: 'Rumah Terbengkalai (Peti Terkunci)',
  aged_stamina_elixir: 'Rumah Terbengkalai (Rak Alat / Peti Terkunci)',
};

interface SpecialMobEntry {
  id: string;
  name: string;
  badge: string;
  badgeColor: string;
  zone: string;
  seasonNote: string;
  behavior: string;
  dropsOrInteract: string;
  filter: Exclude<MobFilter, 'all'>;
}

const SPECIAL_WORLD_ENTITIES: SpecialMobEntry[] = [
  {
    id: 'white_mythic_creature',
    name: 'Peri Mitos Putih',
    badge: 'Ramah · Mitos',
    badgeColor: '#0284c7',
    zone: 'Alam Liar Jauh (≥65% radius dari titik lahir · maks 1×/hari · 3%/cek)',
    seasonNote: 'Semua musim (di luar zona aman & bangunan)',
    behavior: 'Entitas putih bercahaya ramah; memudar lembut setelah memberi hadiah.',
    dropsOrInteract: 'USE / [E] Terima: Traveler Compass (1×/hari) + berkat pertemuan pertama (Lentera Jiwa Putih, Jimat Restu Dimensi, Bilah Embun Mitos, Biji Pohon Mitos ×2, Demension).',
    filter: 'special',
  },
  {
    id: 'luminous_stag',
    name: 'Rusa Bersinar',
    badge: 'Ramah · Langka',
    badgeColor: '#0891b2',
    zone: 'Alam Liar / Dekat Desa (Malam)',
    seasonNote: 'Semua musim',
    behavior: 'Pemandu malam bercahaya yang memulihkan HP, Mana & Stamina.',
    dropsOrInteract: 'USE / [E]: Berkat pemulihan, peluang Relic Kuno atau Kristal.',
    filter: 'special',
  },
  {
    id: 'mountain_sage',
    name: 'Kakek Gerbang Iblis',
    badge: 'NPC Langka',
    badgeColor: '#6d28d9',
    zone: 'Pegunungan (sangat langka)',
    seasonNote: 'Semua musim',
    behavior: 'Penjaga Gerbang Iblis misterius.',
    dropsOrInteract: 'USE / [E]: Membuka Teleportasi Bebas permanen.',
    filter: 'special',
  },
  {
    id: 'the_stalker',
    name: 'The Stalker',
    badge: 'Boss Malam',
    badgeColor: '#991b1b',
    zone: 'Alam Liar / Sekitar Perkemahan (Malam)',
    seasonNote: 'Semua musim',
    behavior: 'Pemburu bayangan agresif yang mengintai player di kegelapan.',
    dropsOrInteract: 'Drop: Shadow Relic, Crystal.',
    filter: 'boss',
  },
  {
    id: 'ghost_demon',
    name: 'Ghost Iblis',
    badge: 'Boss · Kutukan',
    badgeColor: '#581c87',
    zone: 'Muncul dari event/Relic Devil',
    seasonNote: 'Semua musim',
    behavior: 'Bayangan terkutuk cepat; lemah terhadap Bilah Embun Mitos.',
    dropsOrInteract: 'Interaksi/Pertarungan; dapat dimusnahkan dengan senjata.',
    filter: 'boss',
  },
  {
    id: 'dragon_elaria',
    name: 'Naga Elaria',
    badge: 'Boss Dunia',
    badgeColor: '#b45309',
    zone: 'Wilayah Naga / Gunung Vulkanik',
    seasonNote: 'Semua musim',
    behavior: 'Penguasa langit raksasa dengan semburan api.',
    dropsOrInteract: 'Drop: Dragon Scale, Dragon Claw, bahan langka.',
    filter: 'boss',
  },
  {
    id: 'wild_livestock',
    name: 'Ternak Liar (Ayam / Sapi / Domba)',
    badge: 'Ramah · Tangkap',
    badgeColor: '#15803d',
    zone: 'Hutan, Padang Rumput & Rawa Becek',
    seasonNote: 'Semua musim (varian tahan rawa di Rawa Becek)',
    behavior: 'Hewan liar jinak yang bisa ditangkap untuk mengisi kandang ternak.',
    dropsOrInteract: 'Gunakan Jerat Ternak untuk menangkap masuk ke kandang.',
    filter: 'special',
  },
  {
    id: 'goblin_raider',
    name: 'Goblin & Dark Elf',
    badge: 'Musuh Faksi',
    badgeColor: '#4d7c0f',
    zone: 'Kamp Goblin / Hutan Gelap / Serbuan Desa',
    seasonNote: 'Semua musim',
    behavior: 'Menyerbu desa secara berkelompok atau menjaga markas faksi.',
    dropsOrInteract: 'Drop rampasan, koin, dan perlengkapan dasar.',
    filter: 'common',
  },
  {
    id: 'ogre_unit',
    name: 'Ogre Desa',
    badge: 'Faksi · Kuat',
    badgeColor: '#c2410c',
    zone: 'Desa Ogre',
    seasonNote: 'Semua musim',
    behavior: 'Bisa diajak koalisi, ditaklukkan, atau dilawan saat bermusuhan.',
    dropsOrInteract: 'Interaksi takhta/koalisi atau rampasan perang.',
    filter: 'common',
  },
];

interface ItemSourceIndex {
  sourcesByItem: Map<ItemId, string[]>;
}

function buildItemSourceIndex(): ItemSourceIndex {
  const map = new Map<ItemId, Set<string>>();
  const add = (id: ItemId, label: string) => {
    let set = map.get(id);
    if (!set) {
      set = new Set<string>();
      map.set(id, set);
    }
    set.add(label);
  };

  for (const r of RECIPES) {
    add(r.result, `Craft (${STATION_LABEL[r.station] ?? r.station})`);
  }

  for (const id of NPC_SHOP_ITEMS) {
    add(id, 'Toko Rowan');
  }

  for (const [prof, pool] of Object.entries(PROFESSION_SHOP_POOLS) as [VillagerProfession, ItemId[]][]) {
    const pLabel = PROFESSION_LABEL[prof] ?? prof;
    for (const id of pool) {
      add(id, `Shop ${pLabel}`);
    }
  }

  for (const entry of ILLEGAL_GOODS_CATALOG) {
    add(entry.itemId, `Pasar Gelap (${entry.basePrice}g)`);
  }
  for (const id of BLACK_MARKET_EXCLUSIVE_ITEMS) {
    add(id, 'Pasar Gelap');
  }

  for (const mob of Object.values(MONSTER_DEFS)) {
    for (const d of mob.drops) {
      add(d.item, `Drop: ${mob.name}`);
    }
  }

  for (const q of QUESTS) {
    for (const r of q.rewardItems) {
      add(r.item, 'Hadiah Quest');
    }
  }

  for (const a of ACHIEVEMENTS) {
    for (const r of a.rewardItems) {
      add(r.item, 'Achievement');
    }
  }

  for (const [id, note] of Object.entries(SPECIAL_ITEM_SOURCES) as [ItemId, string][]) {
    add(id, note);
  }

  const out = new Map<ItemId, string[]>();
  for (const [k, v] of map.entries()) {
    out.set(k, Array.from(v));
  }
  return { sourcesByItem: out };
}

function getFallbackSource(def: ItemDef): string {
  if (def.category === 'resource') return 'Mengumpulkan / menambang / menebang di alam liar';
  if (def.category === 'seeds') return 'Toko desa / panen / eksplorasi';
  if (def.category === 'food') return 'Memasak / mencari makan / drop hewan';
  if (def.category === 'potion') return 'Crafting / toko / peti rumah terbengkalai';
  if (def.category === 'weapon' || def.category === 'armor' || def.category === 'tool') {
    return 'Crafting / toko / peti / event khusus';
  }
  return 'Eksplorasi dunia / peti / event khusus';
}

function getItemFunctionLine(def: ItemDef): string {
  const parts: string[] = [];
  if (def.damage) parts.push(`ATK ${def.damage}`);
  if (def.defense) parts.push(`DEF ${def.defense}%`);
  if (def.healHp) parts.push(`HP +${def.healHp}`);
  if (def.healStamina) parts.push(`Stamina +${def.healStamina}`);
  if (def.healHunger) parts.push(`Lapar +${def.healHunger}`);
  if (def.healThirst) parts.push(`Haus +${def.healThirst}`);
  if (def.toolPower) parts.push(`Daya Alat ${def.toolPower}`);
  const main = def.usage?.trim() || def.description?.trim() || 'Item dunia Elaria.';
  return parts.length > 0 ? `${parts.join(' · ')} — ${main}` : main;
}

function matchesItemFilter(def: ItemDef, filter: ItemFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'consumable') return def.category === 'food' || def.category === 'potion';
  if (filter === 'material') return def.category === 'material' || def.category === 'resource';
  return def.category === filter;
}

function formatMonsterBehavior(mob: MonsterDef): string {
  const traits: string[] = [`HP ${mob.maxHp}`, `ATK ${mob.damage}`];
  if (mob.isBoss) traits.push('Boss');
  if (mob.nightOnly) traits.push('Aktif malam');
  if (mob.dayPassive) traits.push('Pasif siang');
  if (mob.fearsFire) traits.push('Takut api');
  if (mob.isBeast) traits.push('Hewan buas');
  return traits.join(' · ');
}

function formatMonsterBiomes(mob: MonsterDef): string {
  if (!mob.biomes || mob.biomes.length === 0) return 'Semua zona';
  return mob.biomes.map((b) => BIOME_LABEL[b] ?? b).join(', ');
}

function formatMonsterDrops(mob: MonsterDef): string {
  if (!mob.drops || mob.drops.length === 0) return 'Tidak ada drop khusus';
  return mob.drops
    .map((d) => {
      const nm = ITEMS[d.item]?.name ?? d.item;
      return `${nm} (${Math.round(d.chance * 100)}%)`;
    })
    .join(', ');
}

export function CatalogModal({ atlas, onClose }: CatalogModalProps) {
  const [activeTab, setActiveTab] = useState<CatalogTab>('items');
  const [query, setQuery] = useState('');
  const [itemFilter, setItemFilter] = useState<ItemFilter>('all');
  const [mobFilter, setMobFilter] = useState<MobFilter>('all');
  const [itemLimit, setItemLimit] = useState(PAGE_SIZE);
  const [mobLimit, setMobLimit] = useState(PAGE_SIZE);

  // Lazy data indexing: only build the active tab's dataset when opened
  const allItems = useMemo(() => (activeTab === 'items' ? Object.values(ITEMS) : []), [activeTab]);
  const itemSourceIndex = useMemo(() => (activeTab === 'items' ? buildItemSourceIndex() : null), [activeTab]);
  const totalItemCount = useMemo(() => Object.keys(ITEMS).length, []);
  const totalMobCount = useMemo(() => Object.keys(MONSTER_DEFS).length + SPECIAL_WORLD_ENTITIES.length, []);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    if (activeTab !== 'items' || !itemSourceIndex) return [];
    const list: { def: ItemDef; sources: string[] }[] = [];
    for (let i = 0; i < allItems.length; i++) {
      const def = allItems[i];
      if (!matchesItemFilter(def, itemFilter)) continue;
      const rawSources = itemSourceIndex.sourcesByItem.get(def.id);
      const sources = rawSources && rawSources.length > 0 ? rawSources : [getFallbackSource(def)];
      if (normalizedQuery) {
        const hay = `${def.name} ${def.id} ${def.category} ${def.usage ?? ''} ${def.description ?? ''} ${sources.join(' ')}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) continue;
      }
      list.push({ def, sources });
    }
    return list;
  }, [activeTab, allItems, itemFilter, itemSourceIndex, normalizedQuery]);

  const filteredMobs = useMemo(() => {
    if (activeTab !== 'mobs') return [];
    const entries: SpecialMobEntry[] = [];

    for (const mob of Object.values(MONSTER_DEFS)) {
      const filterTag: Exclude<MobFilter, 'all'> = mob.isBoss ? 'boss' : mob.nightOnly ? 'night' : 'common';
      if (mobFilter !== 'all' && filterTag !== mobFilter) continue;
      const zone = formatMonsterBiomes(mob);
      const seasonNote = mob.nightOnly ? 'Malam · Semua musim' : 'Siang & Malam · Semua musim';
      const behavior = formatMonsterBehavior(mob);
      const dropsOrInteract = `Drop: ${formatMonsterDrops(mob)}`;
      if (normalizedQuery) {
        const hay = `${mob.name} ${mob.kind} ${zone} ${behavior} ${dropsOrInteract}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) continue;
      }
      entries.push({
        id: mob.kind,
        name: mob.name,
        badge: mob.isBoss ? 'Boss' : mob.nightOnly ? 'Malam' : 'Biasa',
        badgeColor: mob.isBoss ? '#991b1b' : mob.nightOnly ? '#4338ca' : '#3f6212',
        zone,
        seasonNote,
        behavior,
        dropsOrInteract,
        filter: filterTag,
      });
    }

    for (const sp of SPECIAL_WORLD_ENTITIES) {
      if (mobFilter !== 'all' && sp.filter !== mobFilter) continue;
      if (normalizedQuery) {
        const hay = `${sp.name} ${sp.badge} ${sp.zone} ${sp.behavior} ${sp.dropsOrInteract}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) continue;
      }
      entries.push(sp);
    }

    return entries;
  }, [activeTab, mobFilter, normalizedQuery]);

  const visibleItems = filteredItems.slice(0, itemLimit);
  const visibleMobs = filteredMobs.slice(0, mobLimit);

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center bg-black/72 p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="parchment-panel flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border-2 border-[#4a311f]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#4a311f]/25 bg-[#e6cea0] px-3 py-2.5 sm:px-4">
          <div className="flex items-center gap-2 text-[#3a2415]">
            <BookOpen className="h-4 w-4 shrink-0" />
            <div className="min-w-0">
              <div className="font-pixel text-xs leading-tight sm:text-sm">Katalog Elaria</div>
              <div className="text-[10px] font-medium text-[#6e4c30] tabular-nums">
                {totalItemCount} Item · {totalMobCount} Mob &amp; Makhluk
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#4a311f]/30 bg-[#fbf1da] text-[#3a2415]"
            aria-label="Tutup Katalog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Main Tabs */}
        <div className="grid grid-cols-2 gap-1.5 border-b border-[#4a311f]/20 bg-[#efe0bf] px-3 py-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('items');
              setItemLimit(PAGE_SIZE);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-bold ${
              activeTab === 'items'
                ? 'border-[#2f1c10] bg-[#4f8c46] text-white'
                : 'border-[#4a311f]/25 bg-[#faf0d8] text-[#3a2415]'
            }`}
          >
            <Wrench className="h-3.5 w-3.5 shrink-0" />
            <span>Alat &amp; Item</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('mobs');
              setMobLimit(PAGE_SIZE);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-bold ${
              activeTab === 'mobs'
                ? 'border-[#2f1c10] bg-[#8b3a2b] text-white'
                : 'border-[#4a311f]/25 bg-[#faf0d8] text-[#3a2415]'
            }`}
          >
            <Skull className="h-3.5 w-3.5 shrink-0" />
            <span>Mob &amp; Makhluk</span>
          </button>
        </div>

        {/* Search + Filter Chips */}
        <div className="space-y-2 border-b border-[#4a311f]/15 bg-[#f7ead0] px-3 py-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#7a5738]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setItemLimit(PAGE_SIZE);
                setMobLimit(PAGE_SIZE);
              }}
              placeholder={
                activeTab === 'items' ? 'Cari nama alat, item, sumber...' : 'Cari nama mob, zona, drop...'
              }
              className="w-full rounded-lg border border-[#4a311f]/30 bg-white py-1.5 pr-8 pl-8 text-xs font-medium text-[#342115] outline-none focus:border-[#4f8c46]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 text-[#7a5738]"
                aria-label="Hapus pencarian"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {activeTab === 'items' ? (
            <div className="flex flex-wrap gap-1">
              {(
                [
                  ['all', 'Semua'],
                  ['tool', 'Alat'],
                  ['weapon', 'Senjata'],
                  ['armor', 'Armor'],
                  ['consumable', 'Makanan/Ramuan'],
                  ['seeds', 'Benih'],
                  ['material', 'Material'],
                  ['misc', 'Khusus'],
                ] as [ItemFilter, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setItemFilter(id);
                    setItemLimit(PAGE_SIZE);
                  }}
                  className={`rounded px-2 py-1 text-[10px] font-bold ${
                    itemFilter === id
                      ? 'bg-[#6b4829] text-[#fff4d6]'
                      : 'border border-[#4a311f]/20 bg-[#efe0bf] text-[#4a311f]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-1">
              {(
                [
                  ['all', 'Semua'],
                  ['common', 'Biasa'],
                  ['night', 'Malam'],
                  ['boss', 'Boss'],
                  ['special', 'Ramah / Event'],
                ] as [MobFilter, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setMobFilter(id);
                    setMobLimit(PAGE_SIZE);
                  }}
                  className={`rounded px-2 py-1 text-[10px] font-bold ${
                    mobFilter === id
                      ? 'bg-[#6b4829] text-[#fff4d6]'
                      : 'border border-[#4a311f]/20 bg-[#efe0bf] text-[#4a311f]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Lazy Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3">
          {activeTab === 'items' && (
            <div className="space-y-2">
              {filteredItems.length === 0 ? (
                <div className="rounded-lg border border-[#4a311f]/20 bg-[#faf0d8] p-4 text-center text-xs text-[#6e4c30]">
                  Tidak ada item yang cocok dengan pencarian.
                </div>
              ) : (
                <>
                  <div className="text-[10px] font-semibold text-[#6e4c30] tabular-nums">
                    Menampilkan {visibleItems.length} dari {filteredItems.length} item
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {visibleItems.map(({ def, sources }) => (
                      <div
                        key={def.id}
                        className="flex items-start gap-2.5 rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2.5"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[#4a311f]/25 bg-[#e6d2aa]">
                          <ItemIcon atlas={atlas} item={def.id} size={26} />
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-bold leading-snug text-[#2f1d11]">{def.name}</span>
                            <span className="rounded bg-[#6b4829] px-1.5 py-0.5 text-[9px] font-bold text-[#fff4d6]">
                              {CATEGORY_LABELS[def.category] ?? def.category}
                            </span>
                            <span
                              className="text-[9px] font-bold capitalize"
                              style={{ color: getRarityColor(def.rarity) }}
                            >
                              {def.rarity}
                            </span>
                          </div>
                          <div className="text-[10.5px] leading-snug text-[#4e3420]">
                            {getItemFunctionLine(def)}
                          </div>
                          <div className="text-[10px] leading-snug text-[#735032]">
                            <span className="font-bold">Sumber:</span> {sources.slice(0, 4).join(' · ')}
                            {sources.length > 4 ? ` (+${sources.length - 4})` : ''}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {filteredItems.length > visibleItems.length && (
                    <button
                      type="button"
                      onClick={() => setItemLimit((n) => n + PAGE_SIZE)}
                      className="wood-button w-full rounded-lg py-2 text-xs font-bold"
                    >
                      Muat Lebih Banyak ({filteredItems.length - visibleItems.length} tersisa)
                    </button>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === 'mobs' && (
            <div className="space-y-2">
              {filteredMobs.length === 0 ? (
                <div className="rounded-lg border border-[#4a311f]/20 bg-[#faf0d8] p-4 text-center text-xs text-[#6e4c30]">
                  Tidak ada mob atau makhluk yang cocok dengan pencarian.
                </div>
              ) : (
                <>
                  <div className="text-[10px] font-semibold text-[#6e4c30] tabular-nums">
                    Menampilkan {visibleMobs.length} dari {filteredMobs.length} mob &amp; makhluk
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {visibleMobs.map((mob) => (
                      <div
                        key={mob.id}
                        className="flex flex-col gap-1 rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Shield className="h-3.5 w-3.5 shrink-0 text-[#6e4c30]" />
                            <span className="truncate text-xs font-bold text-[#2f1d11]">{mob.name}</span>
                          </div>
                          <span
                            className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold text-white"
                            style={{ backgroundColor: mob.badgeColor }}
                          >
                            {mob.badge}
                          </span>
                        </div>
                        <div className="text-[10.5px] leading-snug text-[#4e3420]">
                          <span className="font-bold">Zona/Musim:</span> {mob.zone} ({mob.seasonNote})
                        </div>
                        <div className="text-[10.5px] leading-snug text-[#5e4129]">
                          <span className="font-bold">Perilaku:</span> {mob.behavior}
                        </div>
                        <div className="text-[10px] leading-snug text-[#2f5d2a]">
                          <span className="font-bold">Drop/Interaksi:</span> {mob.dropsOrInteract}
                        </div>
                      </div>
                    ))}
                  </div>
                  {filteredMobs.length > visibleMobs.length && (
                    <button
                      type="button"
                      onClick={() => setMobLimit((n) => n + PAGE_SIZE)}
                      className="wood-button w-full rounded-lg py-2 text-xs font-bold"
                    >
                      Muat Lebih Banyak ({filteredMobs.length - visibleMobs.length} tersisa)
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
