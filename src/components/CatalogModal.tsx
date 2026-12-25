import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, BookOpen, Search, Shield, Skull, SlidersHorizontal, Wrench, X } from 'lucide-react';
import {
  ITEMS,
  MONSTER_DEFS,
  getRarityColor,
} from '../game/constants';
import {
  SOURCE_KIND_LABELS,
  buildItemCatalogIndex,
  type ItemSourceEntry,
  type ItemSourceKind,
  type WorldOrigin,
} from '../game/itemSourceIndex';
import { drawSpiritMobPreview } from '../game/spiritRealm';
import { drawMonsterSprite, type SpriteAtlas } from '../game/sprites';
import type {
  BiomeType,
  ItemCategory,
  ItemDef,
  ItemId,
  MonsterDef,
  MonsterKind,
} from '../game/types';
import { ItemIcon } from './PixelSprite';

interface CatalogModalProps {
  atlas: SpriteAtlas | null;
  onClose: () => void;
}

type CatalogTab = 'items' | 'mobs';
type ItemFilter = 'all' | 'tool' | 'weapon' | 'armor' | 'consumable' | 'seeds' | 'material' | 'misc';
type MobFilter = 'all' | 'common' | 'night' | 'boss' | 'special';
type SourceFilter = 'all' | ItemSourceKind;
type WorldFilter = 'all' | WorldOrigin;

const PAGE_SIZE = 30;

const ORIGIN_META: Record<WorldOrigin, { label: string; bg: string; text: string }> = {
  overworld: { label: 'Overworld', bg: '#3f6212', text: '#f7fee7' },
  spirit_realm: { label: 'Spirit Realm', bg: '#0f766e', text: '#ccfbf1' },
  both: { label: 'Keduanya', bg: '#6d28d9', text: '#f3e8ff' },
};

const SOURCE_FILTER_ORDER: SourceFilter[] = [
  'all',
  'craft',
  'shop',
  'black_market',
  'drop',
  'gather',
  'farm_fish',
  'quest_event',
  'spirit',
  'unobtainable',
];

function MobSpritePreview({
  id,
  kind,
}: {
  id: string;
  kind?: MonsterKind;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendered, setRendered] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setRendered(false);
      return;
    }
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;

    if (drawSpiritMobPreview(ctx, id, w, h)) {
      setRendered(true);
      return;
    }
    if (kind && kind in MONSTER_DEFS) {
      try {
        ctx.save();
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        drawMonsterSprite(ctx, kind, w * 0.5, h * 0.84, 0, false, true, 'Spring');
        ctx.restore();
        setRendered(true);
        return;
      } catch {
        setRendered(false);
        return;
      }
    }
    setRendered(false);
  }, [id, kind]);

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#4a311f]/25 bg-[#231d2b]/12">
      {rendered ? (
        <canvas
          ref={canvasRef}
          width={44}
          height={44}
          className="pixel-canvas block h-10 w-10"
        />
      ) : (
        <Shield className="h-5 w-5 text-[#6e4c30]" />
      )}
    </div>
  );
}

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
  origin: WorldOrigin;
  monsterKind?: MonsterKind;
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
    origin: 'overworld',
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
    origin: 'overworld',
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
    origin: 'overworld',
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
    origin: 'overworld',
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
    origin: 'overworld',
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
    origin: 'overworld',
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
    origin: 'overworld',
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
    origin: 'overworld',
  },
  {
    id: 'ogre_unit',
    name: 'Ogre Desa & Raja Ogre',
    badge: 'Faksi · Kuat',
    badgeColor: '#c2410c',
    zone: 'Desa Ogre',
    seasonNote: 'Semua musim',
    behavior: 'Prajurit Ogre berlapis pelindung besi dan Raja Ogre bermahkota; bisa koalisi, ditaklukkan, atau dilawan.',
    dropsOrInteract: 'Interaksi takhta/koalisi atau rampasan perang.',
    filter: 'common',
    origin: 'overworld',
  },
  {
    id: 'wandering_spirit',
    name: 'Wandering Spirit',
    badge: 'Arwah · Pasif',
    badgeColor: '#0d9488',
    zone: 'Alam Arwah — Spirit Forest & Forgotten Village',
    seasonNote: 'Waktu Alam Arwah (3×)',
    behavior: 'Roh penasaran lembut yang melayang mengikuti pemain dari kejauhan.',
    dropsOrInteract: 'Drop: Spirit Dust, Ectoplasm, Spirit Essence.',
    filter: 'special',
    origin: 'spirit_realm',
  },
  {
    id: 'genderuwo',
    name: 'Genderuwo',
    badge: 'Arwah · Brutal',
    badgeColor: '#6d28d9',
    zone: 'Alam Arwah — Spirit Forest & Bone Valley',
    seasonNote: 'Waktu Alam Arwah (3×)',
    behavior: 'Raksasa berbulu gelap yang melempar batu & bisa mencuri makanan dari inventory.',
    dropsOrInteract: 'Drop: Dark Fur, Ancient Claw, Spirit Essence.',
    filter: 'common',
    origin: 'spirit_realm',
  },
  {
    id: 'banaspati',
    name: 'Banaspati',
    badge: 'Arwah · Api Biru',
    badgeColor: '#ea580c',
    zone: 'Alam Arwah — Bone Valley',
    seasonNote: 'Waktu Alam Arwah (3×)',
    behavior: 'Roh bola api biru-oranye jarak jauh; lemah 2.2× terhadap Water Ward Flask / Penyiram Air.',
    dropsOrInteract: 'Drop: Spirit Flame, Burning Core, Spirit Essence.',
    filter: 'common',
    origin: 'spirit_realm',
  },
  {
    id: 'kuntilanak',
    name: 'Kuntilanak',
    badge: 'Arwah · Teleport',
    badgeColor: '#64748b',
    zone: 'Alam Arwah — Regret Swamp & Spirit Forest',
    seasonNote: 'Waktu Alam Arwah (3×)',
    behavior: 'Bayangan putih berambut panjang yang menghilang lalu muncul kembali di dekat pemain disertai lonceng lirih.',
    dropsOrInteract: 'Drop: Phantom Hair, White Veil, Spirit Essence.',
    filter: 'special',
    origin: 'spirit_realm',
  },
  {
    id: 'siluman_harimau',
    name: 'Siluman Harimau',
    badge: 'Arwah · Sekutu',
    badgeColor: '#d97706',
    zone: 'Alam Arwah — Mirror Lake & Spirit Forest',
    seasonNote: 'Waktu Alam Arwah (3×)',
    behavior: 'Harimau roh tangguh; setelah dikalahkan atau menyelesaikan quest Anak Roh, berubah menjadi sekutu setia!',
    dropsOrInteract: 'Drop: Spirit Fang, Spirit Essence (atau rekrut sebagai sekutu).',
    filter: 'special',
    origin: 'spirit_realm',
  },
  {
    id: 'bayangan_rawa',
    name: 'Bayangan Rawa',
    badge: 'Arwah · Telegraph',
    badgeColor: '#4d7c0f',
    zone: 'Alam Arwah — Regret Swamp',
    seasonNote: 'Waktu Alam Arwah (3×)',
    behavior: 'Roh rawa berkerudung yang melayang pelan; menampilkan lingkaran aba-aba merah sebelum melancarkan serangan cakar jarak dekat.',
    dropsOrInteract: 'Drop: Ectoplasm, Swamp Moss, Spirit Dust, Spirit Essence.',
    filter: 'special',
    origin: 'spirit_realm',
  },
  {
    id: 'penjaga_lentera',
    name: 'Penjaga Lentera',
    badge: 'Arwah · Burst Orb',
    badgeColor: '#0284c7',
    zone: 'Alam Arwah — Gerbang Hutan & Reruntuhan',
    seasonNote: 'Waktu Alam Arwah (3×)',
    behavior: 'Penjaga kuno berlentera yang berpatroli pendek lalu menembakkan semburan 3 orb energi yang bisa dihindari.',
    dropsOrInteract: 'Drop: Spirit Crystal, Spirit Flame, Spirit Mustika (langka), Spirit Essence.',
    filter: 'special',
    origin: 'spirit_realm',
  },
  {
    id: 'spirit_guardian',
    name: 'Spirit Guardian',
    badge: 'Arwah · Elite',
    badgeColor: '#0f766e',
    zone: 'Alam Arwah — Depan Silent Palace',
    seasonNote: 'Waktu Alam Arwah (3×)',
    behavior: 'Ksatria penjaga 2 fase yang menembakkan orb roh berputar di fase 2.',
    dropsOrInteract: 'Drop: Ancient Spirit Key, Guardian Pelt, Spirit Crystal.',
    filter: 'boss',
    origin: 'spirit_realm',
  },
  {
    id: 'sang_prabu_tanpa_nama',
    name: 'Sang Prabu Tanpa Nama',
    badge: 'Boss · 3 Ending',
    badgeColor: '#be123c',
    zone: 'Alam Arwah — Silent Palace',
    seasonNote: 'Waktu Alam Arwah (3×)',
    behavior: 'Boss 3 fase dengan diplomasi reputasi & 3 Ending: Berdamai, Bermusuhan, atau Bersekutu.',
    dropsOrInteract: 'Hadiah: Mahkota Prabu (+26 DEF), Spirit Essence besar.',
    filter: 'boss',
    origin: 'spirit_realm',
  },
];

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
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [mobFilter, setMobFilter] = useState<MobFilter>('all');
  const [worldFilter, setWorldFilter] = useState<WorldFilter>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [itemLimit, setItemLimit] = useState(PAGE_SIZE);
  const [mobLimit, setMobLimit] = useState(PAGE_SIZE);
  const [expandedSources, setExpandedSources] = useState<Set<ItemId>>(() => new Set());

  const activeFilterCount =
    activeTab === 'items'
      ? (itemFilter !== 'all' ? 1 : 0) +
        (sourceFilter !== 'all' ? 1 : 0) +
        (worldFilter !== 'all' ? 1 : 0)
      : (mobFilter !== 'all' ? 1 : 0) + (worldFilter !== 'all' ? 1 : 0);

  const resetFilters = () => {
    setItemFilter('all');
    setSourceFilter('all');
    setMobFilter('all');
    setWorldFilter('all');
    setItemLimit(PAGE_SIZE);
    setMobLimit(PAGE_SIZE);
  };

  const itemCatalogIndex = useMemo(() => buildItemCatalogIndex(), []);
  const allItems = useMemo(
    () => (activeTab === 'items' ? Object.values(ITEMS) : []),
    [activeTab]
  );
  const totalItemCount = useMemo(() => Object.keys(ITEMS).length, []);
  const unobtainableCount = useMemo(() => {
    let n = 0;
    for (const info of itemCatalogIndex.values()) {
      if (!info.hasRealSource) n += 1;
    }
    return n;
  }, [itemCatalogIndex]);
  const totalMobCount = useMemo(() => Object.keys(MONSTER_DEFS).length + SPECIAL_WORLD_ENTITIES.length, []);

  const toggleExpandedSource = (id: ItemId) => {
    setExpandedSources((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const normalizedQuery = query.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    if (activeTab !== 'items') return [];
    const list: {
      def: ItemDef;
      sources: ItemSourceEntry[];
      origin: WorldOrigin;
      hasRealSource: boolean;
      sellNote?: string;
    }[] = [];
    for (let i = 0; i < allItems.length; i++) {
      const def = allItems[i];
      if (!def) continue;
      if (!matchesItemFilter(def, itemFilter)) continue;
      const info = itemCatalogIndex.get(def.id);
      const origin = info?.origin ?? 'overworld';
      if (worldFilter !== 'all' && origin !== worldFilter) continue;
      if (sourceFilter !== 'all' && !(info?.kinds.has(sourceFilter) ?? sourceFilter === 'unobtainable')) continue;
      const sources = info?.sources ?? [];
      const hasRealSource = info?.hasRealSource ?? false;
      const sellNote = info?.sellNote;
      if (normalizedQuery) {
        const srcText = sources.map((s) => s.label).join(' ');
        const hay = `${def.name ?? def.id} ${def.id} ${def.category ?? ''} ${def.usage ?? ''} ${def.description ?? ''} ${srcText} ${sellNote ?? ''} ${ORIGIN_META[origin].label} ${hasRealSource ? '' : 'belum ada sumber tidak bisa didapat'}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) continue;
      }
      list.push({ def, sources, origin, hasRealSource, sellNote });
    }
    return list;
  }, [activeTab, allItems, itemFilter, sourceFilter, worldFilter, itemCatalogIndex, normalizedQuery]);

  const filteredMobs = useMemo(() => {
    if (activeTab !== 'mobs') return [];
    const entries: SpecialMobEntry[] = [];

    for (const mob of Object.values(MONSTER_DEFS)) {
      if (!mob) continue;
      const filterTag: Exclude<MobFilter, 'all'> = mob.isBoss ? 'boss' : mob.nightOnly ? 'night' : 'common';
      if (mobFilter !== 'all' && filterTag !== mobFilter) continue;
      if (worldFilter !== 'all' && worldFilter !== 'overworld') continue;
      const zone = formatMonsterBiomes(mob);
      const seasonNote = mob.nightOnly ? 'Malam · Semua musim' : 'Siang & Malam · Semua musim';
      const behavior = formatMonsterBehavior(mob);
      const dropsOrInteract = `Drop: ${formatMonsterDrops(mob)}`;
      if (normalizedQuery) {
        const hay = `${mob.name ?? mob.kind} ${mob.kind} ${zone} ${behavior} ${dropsOrInteract} overworld`.toLowerCase();
        if (!hay.includes(normalizedQuery)) continue;
      }
      entries.push({
        id: mob.kind,
        name: mob.name ?? mob.kind,
        badge: mob.isBoss ? 'Boss' : mob.nightOnly ? 'Malam' : 'Biasa',
        badgeColor: mob.isBoss ? '#991b1b' : mob.nightOnly ? '#4338ca' : '#3f6212',
        zone,
        seasonNote,
        behavior,
        dropsOrInteract,
        filter: filterTag,
        origin: 'overworld',
        monsterKind: mob.kind,
      });
    }

    for (const sp of SPECIAL_WORLD_ENTITIES) {
      if (mobFilter !== 'all' && sp.filter !== mobFilter) continue;
      if (worldFilter !== 'all' && sp.origin !== worldFilter) continue;
      if (normalizedQuery) {
        const hay = `${sp.name} ${sp.badge} ${sp.zone} ${sp.behavior} ${sp.dropsOrInteract} ${ORIGIN_META[sp.origin].label}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) continue;
      }
      entries.push(sp);
    }

    return entries;
  }, [activeTab, mobFilter, worldFilter, normalizedQuery]);

  const visibleItems = filteredItems.slice(0, itemLimit);
  const visibleMobs = filteredMobs.slice(0, mobLimit);

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center bg-black/72 p-1.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="parchment-panel flex h-[94dvh] max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border-2 border-[#4a311f]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compact Header + Tabs (1 row) */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#4a311f]/25 bg-[#e6cea0] px-2.5 py-1.5 sm:px-3.5">
          <div className="flex min-w-0 items-center gap-1.5 text-[#3a2415]">
            <BookOpen className="h-4 w-4 shrink-0" />
            <div className="min-w-0">
              <div className="font-pixel truncate text-[11px] leading-tight sm:text-xs">Katalog</div>
              <div className="hidden text-[9.5px] font-medium text-[#6e4c30] tabular-nums sm:block">
                {totalItemCount - unobtainableCount}/{totalItemCount} item tersedia · {totalMobCount} mob
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('items');
                setItemLimit(PAGE_SIZE);
              }}
              className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold ${
                activeTab === 'items'
                  ? 'border-[#2f1c10] bg-[#4f8c46] text-white'
                  : 'border-[#4a311f]/25 bg-[#faf0d8] text-[#3a2415]'
              }`}
            >
              <Wrench className="h-3 w-3 shrink-0" />
              <span>Item</span>
              <span className="hidden text-[9.5px] opacity-85 tabular-nums sm:inline">({totalItemCount})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('mobs');
                setMobLimit(PAGE_SIZE);
              }}
              className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold ${
                activeTab === 'mobs'
                  ? 'border-[#2f1c10] bg-[#8b3a2b] text-white'
                  : 'border-[#4a311f]/25 bg-[#faf0d8] text-[#3a2415]'
              }`}
            >
              <Skull className="h-3 w-3 shrink-0" />
              <span>Mob</span>
              <span className="hidden text-[9.5px] opacity-85 tabular-nums sm:inline">({totalMobCount})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#4a311f]/30 bg-[#fbf1da] text-[#3a2415]"
            aria-label="Tutup Katalog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Compact Search + Collapsible Filter Toggle */}
        <div className="shrink-0 space-y-1.5 border-b border-[#4a311f]/15 bg-[#f7ead0] px-2.5 py-1.5 sm:px-3">
          <div className="flex items-center gap-1.5">
            <div className="relative min-w-0 flex-1">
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
                  activeTab === 'items' ? 'Cari item, bahan, sumber...' : 'Cari mob, zona, drop...'
                }
                className="w-full rounded-md border border-[#4a311f]/30 bg-white py-1 pr-7 pl-8 text-xs font-medium text-[#342115] outline-none focus:border-[#4f8c46]"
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
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold ${
                showFilters || activeFilterCount > 0
                  ? 'border-[#2f1c10] bg-[#6b4829] text-[#fff4d6]'
                  : 'border-[#4a311f]/30 bg-[#efe0bf] text-[#3a2415]'
              }`}
              aria-expanded={showFilters}
            >
              <SlidersHorizontal className="h-3 w-3 shrink-0" />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="rounded bg-[#fff4d6] px-1 text-[9.5px] font-bold text-[#3a2415] tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </button>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="shrink-0 rounded-md border border-[#8b3a2b]/35 bg-[#fde8e4] px-1.5 py-1 text-[10px] font-bold text-[#8b3a2b]"
                title="Reset filter"
              >
                Reset
              </button>
            )}
          </div>

          {showFilters && (
            <div className="grid grid-cols-2 gap-1.5 rounded-md border border-[#4a311f]/20 bg-[#efe0bf]/80 p-1.5 sm:grid-cols-3">
              {activeTab === 'items' ? (
                <>
                  <label className="block min-w-0">
                    <span className="block text-[9px] font-bold text-[#6e4c30]">Kategori</span>
                    <select
                      value={itemFilter}
                      onChange={(e) => {
                        setItemFilter(e.target.value as ItemFilter);
                        setItemLimit(PAGE_SIZE);
                      }}
                      className="w-full rounded border border-[#4a311f]/30 bg-white px-1.5 py-1 text-[11px] font-semibold text-[#342115] outline-none"
                    >
                      <option value="all">Semua Kategori</option>
                      <option value="tool">Alat</option>
                      <option value="weapon">Senjata</option>
                      <option value="armor">Armor</option>
                      <option value="consumable">Makanan/Ramuan</option>
                      <option value="seeds">Benih</option>
                      <option value="material">Material</option>
                      <option value="misc">Khusus</option>
                    </select>
                  </label>
                  <label className="block min-w-0">
                    <span className="block text-[9px] font-bold text-[#6e4c30]">Sumber</span>
                    <select
                      value={sourceFilter}
                      onChange={(e) => {
                        setSourceFilter(e.target.value as SourceFilter);
                        setItemLimit(PAGE_SIZE);
                      }}
                      className="w-full rounded border border-[#4a311f]/30 bg-white px-1.5 py-1 text-[11px] font-semibold text-[#342115] outline-none"
                    >
                      {SOURCE_FILTER_ORDER.map((id) => {
                        if (id === 'unobtainable' && unobtainableCount === 0) return null;
                        const label =
                          id === 'all'
                            ? 'Semua Sumber'
                            : id === 'unobtainable'
                              ? `Belum Ada (${unobtainableCount})`
                              : SOURCE_KIND_LABELS[id];
                        return (
                          <option key={id} value={id}>
                            {label}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                </>
              ) : (
                <label className="block min-w-0">
                  <span className="block text-[9px] font-bold text-[#6e4c30]">Tipe Mob</span>
                  <select
                    value={mobFilter}
                    onChange={(e) => {
                      setMobFilter(e.target.value as MobFilter);
                      setMobLimit(PAGE_SIZE);
                    }}
                    className="w-full rounded border border-[#4a311f]/30 bg-white px-1.5 py-1 text-[11px] font-semibold text-[#342115] outline-none"
                  >
                    <option value="all">Semua Tipe</option>
                    <option value="common">Biasa</option>
                    <option value="night">Malam</option>
                    <option value="boss">Boss</option>
                    <option value="special">Ramah / Event</option>
                  </select>
                </label>
              )}
              <label className="col-span-2 block min-w-0 sm:col-span-1">
                <span className="block text-[9px] font-bold text-[#6e4c30]">Dunia</span>
                <select
                  value={worldFilter}
                  onChange={(e) => {
                    setWorldFilter(e.target.value as WorldFilter);
                    setItemLimit(PAGE_SIZE);
                    setMobLimit(PAGE_SIZE);
                  }}
                  className="w-full rounded border border-[#4a311f]/30 bg-white px-1.5 py-1 text-[11px] font-semibold text-[#342115] outline-none"
                >
                  <option value="all">Semua Dunia</option>
                  <option value="overworld">Overworld</option>
                  <option value="spirit_realm">Spirit Realm</option>
                  {activeTab === 'items' && <option value="both">Keduanya</option>}
                </select>
              </label>
            </div>
          )}
        </div>

        {/* Lazy Scrollable Content */}
        <div className="min-h-0 flex-1 overflow-y-auto p-2 sm:p-3">
          {activeTab === 'items' && (
            <div className="space-y-2">
              {filteredItems.length === 0 ? (
                <div className="rounded-lg border border-[#4a311f]/20 bg-[#faf0d8] p-4 text-center text-xs text-[#6e4c30]">
                  Tidak ada item yang cocok dengan pencarian.
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-semibold text-[#6e4c30] tabular-nums">
                    <span>
                      Menampilkan {visibleItems.length} dari {filteredItems.length} item
                    </span>
                    {unobtainableCount > 0 && sourceFilter !== 'unobtainable' && (
                      <button
                        type="button"
                        onClick={() => {
                          setSourceFilter('unobtainable');
                          setItemLimit(PAGE_SIZE);
                        }}
                        className="text-[10px] font-bold text-[#92400e] underline"
                      >
                        {unobtainableCount} belum ada sumber
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-2">
                    {visibleItems.map(({ def, sources, origin, hasRealSource, sellNote }) => {
                      const isExpanded = expandedSources.has(def.id);
                      const visibleSources = isExpanded ? sources : sources.slice(0, 3);
                      const remaining = sources.length - visibleSources.length;
                      return (
                        <div
                          key={def.id}
                          className={`flex items-start gap-2 rounded-lg border p-2 ${
                            hasRealSource
                              ? 'border-[#4a311f]/25 bg-[#faf0d8]'
                              : 'border-[#b45309]/55 bg-[#fef6e1]'
                          }`}
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#4a311f]/25 bg-[#e6d2aa] sm:h-9 sm:w-9">
                            <ItemIcon atlas={atlas} item={def.id} size={24} />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-xs font-bold leading-snug text-[#2f1d11]">{def.name ?? def.id}</span>
                              <span className="rounded bg-[#6b4829] px-1.5 py-0.5 text-[9px] font-bold text-[#fff4d6]">
                                {CATEGORY_LABELS[def.category] ?? def.category}
                              </span>
                              <span
                                className="rounded px-1.5 py-0.5 text-[9px] font-bold"
                                style={{ backgroundColor: ORIGIN_META[origin].bg, color: ORIGIN_META[origin].text }}
                              >
                                {ORIGIN_META[origin].label}
                              </span>
                              {!hasRealSource && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-[#b45309] px-1.5 py-0.5 text-[9px] font-bold text-[#fef3c7]">
                                  <AlertTriangle className="h-2.5 w-2.5" />
                                  Belum Ada Sumber
                                </span>
                              )}
                              <span
                                className="text-[9px] font-bold capitalize"
                                style={{ color: getRarityColor(def.rarity) }}
                              >
                                {def.rarity ?? 'common'}
                              </span>
                            </div>
                            <div className="text-[10.5px] leading-snug text-[#4e3420]">
                              {getItemFunctionLine(def)}
                            </div>
                            {hasRealSource ? (
                              <div className="space-y-0.5 rounded border border-[#4a311f]/12 bg-[#f2e4c4]/70 px-1.5 py-1 text-[10px] leading-snug text-[#5b3d24]">
                                <div className="font-bold text-[#3f2816]">Cara Dapatkan:</div>
                                <ul className="list-disc space-y-0.5 pl-3.5">
                                  {visibleSources.map((s, idx) => (
                                    <li key={`${def.id}-${idx}`}>{s.label}</li>
                                  ))}
                                </ul>
                                {sources.length > 3 && (
                                  <button
                                    type="button"
                                    onClick={() => toggleExpandedSource(def.id)}
                                    className="mt-0.5 text-[9.5px] font-bold text-[#0f766e] underline"
                                  >
                                    {isExpanded ? 'Ringkas' : `Lihat ${remaining} sumber lainnya`}
                                  </button>
                                )}
                              </div>
                            ) : (
                              <div className="rounded border border-[#b45309]/35 bg-[#fdecc8] px-1.5 py-1 text-[10px] leading-snug text-[#92400e]">
                                Item ini hanya terdaftar di data harga regional (Gurun) dan belum punya drop, resep, atau toko di dalam game.
                              </div>
                            )}
                            {sellNote && (
                              <div className="text-[9.5px] font-medium text-[#0f766e]">
                                {sellNote}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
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
                        className="flex items-start gap-2.5 rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-2.5"
                      >
                        <MobSpritePreview id={mob.id} kind={mob.monsterKind} />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="truncate text-xs font-bold text-[#2f1d11]">{mob.name || mob.id}</span>
                            <span
                              className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold text-white"
                              style={{ backgroundColor: mob.badgeColor }}
                            >
                              {mob.badge}
                            </span>
                            <span
                              className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold"
                              style={{ backgroundColor: ORIGIN_META[mob.origin].bg, color: ORIGIN_META[mob.origin].text }}
                            >
                              {ORIGIN_META[mob.origin].label}
                            </span>
                          </div>
                          <div className="text-[10.5px] leading-snug text-[#4e3420]">
                            <span className="font-bold">Zona/Musim:</span> {mob.zone || '—'} ({mob.seasonNote || 'Semua musim'})
                          </div>
                          <div className="text-[10px] leading-snug text-[#5e4129]">
                            <span className="font-bold">Perilaku:</span> {mob.behavior || '—'}
                          </div>
                          <div className="text-[10px] leading-snug text-[#2f5d2a]">
                            <span className="font-bold">Drop/Interaksi:</span> {mob.dropsOrInteract || '—'}
                          </div>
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
