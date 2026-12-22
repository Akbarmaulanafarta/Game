import { ITEMS } from './constants';
import type {
  DefenseStructureState,
  EcosystemState,
  FactionId,
  ItemId,
  LivingWorldState,
  MoralLabel,
  RegionalNpc,
  RegionalNpcRole,
  Season,
  SecretDocId,
  SmallKingdom,
  SupernaturalEncounter,
  TheftTarget,
  UnifiedFactionState,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function clampTile(v: number, max: number): number {
  return clamp(Math.round(v), 24, max - 24);
}

export function statusFromRelation(rel: number): UnifiedFactionState['status'] {
  if (rel >= 60) return 'sekutu';
  if (rel >= 25) return 'ramah';
  if (rel >= -15) return 'netral';
  if (rel >= -50) return 'waspada';
  return 'musuh';
}

export function labelFromMoral(score: number, goodDeeds = 0, evilDeeds = 0): MoralLabel {
  // Anti-Hero: player has notable deeds on BOTH the heroic and dark sides!
  if (goodDeeds >= 2 && evilDeeds >= 2) return 'anti_hero';
  if (score >= 20) return 'baik';
  if (score <= -20) return 'jahat';
  return 'netral';
}

export function getAntiHeroIdentityLabel(
  lw: LivingWorldState | undefined,
  imperialRecognized = false
): string {
  if (!lw) return imperialRecognized ? 'Pahlawan Kekaisaran' : 'Pengembara Netral';
  const m = lw.moralAlignment;
  const good = m.goodRep ?? m.goodDeeds * 8;
  const evil = m.evilRep ?? m.evilDeeds * 8;
  if (imperialRecognized && evil >= 16) return 'Anti-Hero Kekaisaran';
  if (good >= 16 && evil >= 16) return 'Anti-Hero (Cahaya & Bayangan)';
  if (imperialRecognized) return 'Pahlawan Kekaisaran';
  if (evil >= 28 && good < 16) return 'Penjahat Terkenal';
  if (good >= 28 && evil < 16) return 'Pelindung Elaria';
  if (m.label === 'anti_hero') return 'Anti-Hero';
  if (m.label === 'baik') return 'Berhati Baik';
  if (m.label === 'jahat') return 'Berhaluan Gelap';
  return 'Netral';
}

export function getAntiHeroReactionLine(
  lw: LivingWorldState | undefined,
  wantedLevel: number,
  imperialRecognized: boolean,
  villagerName: string
): string | null {
  if (wantedLevel >= 3) {
    return `${villagerName} menatapmu dengan waspada dan ketakutan... "Penjaga sedang mencarimu!"`;
  }
  const idLabel = getAntiHeroIdentityLabel(lw, imperialRecognized);
  if (idLabel.includes('Anti-Hero')) {
    return imperialRecognized
      ? `${villagerName} membungkuk ragu: "Kau diakui Kekaisaran, tapi rumor bayanganmu juga terdengar..."`
      : `${villagerName} berbisik: "Kau pernah menolong kami, namun tanganmu juga tak ragu menempuh cara gelap."`;
  }
  if (imperialRecognized) {
    return `${villagerName} memberi hormat penuh kagum pada sang Pahlawan Kekaisaran!`;
  }
  if (lw?.moralAlignment.label === 'jahat') {
    return `${villagerName} tampak tegang dan menjaga jarak darimu.`;
  }
  return null;
}

export const SECRET_DOCUMENTS: Record<
  SecretDocId,
  {
    id: SecretDocId;
    title: string;
    summary: string;
    intelNote: string;
    effectLabel: string;
    theftRiskReduction?: number;
    tradeBonusPct?: number;
    diplomacyBonus?: number;
    corruptionDrop?: number;
  }
> = {
  doc_defense_map: {
    id: 'doc_defense_map',
    title: 'Peta Pertahanan Kekaisaran',
    summary: 'Peta menara pengawas Aurelia Grandis dan titik buta patroli gerbang selatan.',
    intelNote: 'Gerbang samping barat minim penjaga saat pukul 22.00–04.00.',
    effectLabel: 'Risiko pencurian wilayah Kekaisaran -12%.',
    theftRiskReduction: 12,
  },
  doc_army_plan: {
    id: 'doc_army_plan',
    title: 'Rencana Pergerakan Tentara',
    summary: 'Jadwal rotasi legiun perbatasan antara Benteng Ironwall dan Ibu Kota.',
    intelNote: 'Konvoi militer utama bergerak setiap awal musim menuju perbatasan Goblin.',
    effectLabel: 'Risiko ketahuan saksi -10% & info taktis patroli.',
    theftRiskReduction: 10,
  },
  doc_trade_intel: {
    id: 'doc_trade_intel',
    title: 'Informasi Jalur Perdagangan',
    summary: 'Peta rute karavan bebas pajak antara Pelabuhan Valen dan Kota Gurun Solara.',
    intelNote: 'Rempah gurun & garam laut memberi margin dagang tertinggi di Ibu Kota.',
    effectLabel: 'Bonus keuntungan perdagangan +10%.',
    tradeBonusPct: 10,
  },
  doc_official_list: {
    id: 'doc_official_list',
    title: 'Daftar Pejabat Penting & Suap',
    summary: 'Buku catatan rahasia aliran uang suap Duke Malcor & Kolektor Midas.',
    intelNote: 'Bukti sah untuk menekan pejabat korup dan memperbaiki hukum Kekaisaran.',
    effectLabel: 'Korupsi Kekaisaran -10 & Reputasi Baik +8.',
    corruptionDrop: 10,
    diplomacyBonus: 8,
  },
  doc_fortress_weakness: {
    id: 'doc_fortress_weakness',
    title: 'Kelemahan Benteng Ironwall',
    summary: 'Sketsa saluran air kuno yang menembus langsung ke ruang gudang senjata.',
    intelNote: 'Membuka jalur penyusupan berisiko rendah ke gudang benteng.',
    effectLabel: 'Risiko pembobolan benteng -15%.',
    theftRiskReduction: 15,
  },
  doc_weapon_blueprint: {
    id: 'doc_weapon_blueprint',
    title: 'Cetak Biru Senjata Baru',
    summary: 'Rancangan baja ringan berlapis rune untuk pedang dan perisai legiun.',
    intelNote: 'Menjelaskan kombinasi bijih besi dan kristal untuk meningkatkan daya tahan.',
    effectLabel: 'Bonus harga jual senjata buatan & reputasi pandai besi.',
    tradeBonusPct: 8,
  },
  doc_conflict_intel: {
    id: 'doc_conflict_intel',
    title: 'Intel Konflik Antarwilayah',
    summary: 'Surat rahasia sengketa pajak antara Kerajaan Crestfall dan Kekaisaran Aurelia.',
    intelNote: 'Peluang diplomasi untuk meredam ketegangan dan meraih dukungan bangsawan.',
    effectLabel: 'Relasi Crestfall & Kekaisaran +8.',
    diplomacyBonus: 8,
  },
};

export const ROLE_LABELS: Record<RegionalNpcRole, string> = {
  merchant: 'Pedagang',
  blacksmith: 'Pandai Besi',
  armorer: 'Pembuat Senjata & Armor',
  farmer: 'Petani',
  rancher: 'Peternak',
  guard: 'Penjaga Kota',
  soldier: 'Tentara',
  commander: 'Komandan',
  hunter: 'Pemburu',
  adventurer: 'Petualang',
  healer: 'Tabib',
  alchemist: 'Alkemis',
  artisan: 'Pengrajin',
  worker: 'Pekerja',
  noble: 'Bangsawan',
  official: 'Pejabat',
  traveler: 'Pengembara',
  wandering_trader: 'Pedagang Keliling',
};

export const BLACK_MARKET_EXCLUSIVE_ITEMS: ItemId[] = [
  'doc_defense_map',
  'doc_army_plan',
  'doc_trade_intel',
  'doc_official_list',
  'doc_fortress_weakness',
  'doc_weapon_blueprint',
  'doc_conflict_intel',
  'lockpick_set',
  'infiltration_cloak',
  'forged_identity',
  'forbidden_blade',
  'stealth_armor',
];

export const SUPERNATURAL_EXCLUSIVE_DROPS: ItemId[] = [
  'ancient_magic_core',
  'spirit_crystal',
  'shadow_essence',
  'enchanted_bone',
  'arcane_heart',
  'legendary_spell_scroll',
];

function scheduleForRole(role: RegionalNpcRole, hour: number, season: Season): string {
  const isWinter = season === 'Winter';
  if (hour >= 22 || hour < 6) {
    if (role === 'guard' || role === 'soldier' || role === 'commander') {
      return isWinter ? 'Berjaga di pos dengan jaket tebal' : 'Patroli malam menjaga gerbang';
    }
    return 'Beristirahat di rumah';
  }
  if (hour >= 6 && hour < 12) {
    if (role === 'farmer') return isWinter ? 'Merawat lumbung & stok musim dingin' : 'Mengolah ladang pagi';
    if (role === 'rancher') return 'Memberi pakan ternak';
    if (role === 'blacksmith' || role === 'armorer') return 'Menempa baja & merawat tungku';
    if (role === 'merchant' || role === 'wandering_trader') return 'Membuka kios & memeriksa stok';
    if (role === 'healer' || role === 'alchemist') return 'Meracik ramuan herbal';
    if (role === 'noble' || role === 'official') return 'Rapat pemerintahan & meninjau pajak';
    return 'Menjalankan aktivitas pagi';
  }
  if (hour >= 12 && hour < 18) {
    if (role === 'hunter' || role === 'adventurer') return 'Berburu monster di perbatasan';
    if (role === 'traveler' || role === 'wandering_trader') return 'Bepergian membawa dagangan antar kota';
    if (role === 'guard' || role === 'soldier') return 'Latihan formasi & patroli siang';
    return isWinter ? 'Bekerja di dalam ruangan hangat' : 'Aktivitas kerja & sosial di alun-alun';
  }
  return 'Makan malam & bersosialisasi di penginapan';
}

export function createInitialLivingWorldState(
  worldWidth: number,
  worldHeight: number,
  _seed: number
): LivingWorldState {
  const cx = Math.floor(worldWidth / 2);
  const cy = Math.floor(worldHeight / 2);
  const scale = Math.min(worldWidth, worldHeight) / 384;

  const kingdoms: SmallKingdom[] = [
    {
      id: 'kingdom_crestfall',
      name: 'Kerajaan Crestfall',
      ruler: 'Raja Cedric IV',
      title: 'Penguasa Lembah Barat',
      specialty: 'Baja tempa, perisai, dan ksatria perbatasan',
      mapTx: clampTile(cx - 88 * scale, worldWidth),
      mapTy: clampTile(cy - 82 * scale, worldHeight),
      population: 320,
      troops: 95,
      economyScore: 76,
      personality: 'terhormat',
      discovered: false,
    },
    {
      id: 'kingdom_silvervale',
      name: 'Kadipaten Silvervale',
      ruler: 'Adipati Lyanna',
      title: 'Penguasa Danau Perak',
      specialty: 'Ramuan herbal, sutra halus, dan perdagangan bebas',
      mapTx: clampTile(cx - 12 * scale, worldWidth),
      mapTy: clampTile(cy + 88 * scale, worldHeight),
      population: 265,
      troops: 60,
      economyScore: 84,
      personality: 'dagang',
      discovered: false,
    },
  ];

  // Fixed, persistent bounded NPC population covering ALL requested roles (never spawns endlessly!)
  const npcs: RegionalNpc[] = [
    {
      id: 'npc_cap_merch',
      name: 'Hendrik Koinmas',
      role: 'merchant',
      faction: 'empire',
      locationId: 'emp_capital',
      homeBuilding: 'Pasar Utama Aurelia',
      gold: 840,
      inventory: [
        { item: 'honey', count: 6, quality: 'bagus' },
        { item: 'healing_potion', count: 5, quality: 'bagus' },
      ],
      scheduleActivity: 'Membuka kios & memeriksa stok',
      need: 'Rempah langka dari Gurun Solara',
      personalGoal: 'Membuka gudang cabang di Pelabuhan Valen',
      playerAttitude: 10,
      relationships: [{ npcId: 'npc_cap_smith', name: 'Bram Besitua', bond: 'rekan' }],
      alive: true,
    },
    {
      id: 'npc_cap_smith',
      name: 'Bram Besitua',
      role: 'blacksmith',
      faction: 'empire',
      locationId: 'emp_capital',
      homeBuilding: 'Bengkel Tempa Ibu Kota',
      gold: 520,
      inventory: [
        { item: 'iron_sword', count: 2, quality: 'bagus' },
        { item: 'iron_axe', count: 3, quality: 'biasa' },
        { item: 'iron_pickaxe', count: 3, quality: 'biasa' },
        { item: 'builder_hammer', count: 2, quality: 'bagus' },
      ],
      scheduleActivity: 'Menempa baja & merawat tungku',
      need: 'Bijih besi & batu bara berkualitas',
      personalGoal: 'Menciptakan senjata legendaris setara pedang naga',
      playerAttitude: 14,
      relationships: [{ npcId: 'npc_cap_armorer', name: 'Talia Perisai', bond: 'sahabat' }],
      alive: true,
    },
    {
      id: 'npc_cap_armorer',
      name: 'Talia Perisai',
      role: 'armorer',
      faction: 'empire',
      locationId: 'emp_capital',
      homeBuilding: 'Zirah Agung Aurelia',
      gold: 610,
      inventory: [
        { item: 'steel_shield', count: 2, quality: 'bagus' },
        { item: 'iron_armor', count: 2, quality: 'bagus' },
        { item: 'crystal_armor', count: 1, quality: 'langka' },
      ],
      scheduleActivity: 'Menguji kekuatan pelindung baja',
      need: 'Kristal & kulit monster keras',
      personalGoal: 'Melengkapi seluruh legiun kerajaan dengan zirah ringan',
      playerAttitude: 8,
      relationships: [{ npcId: 'npc_cap_cmd', name: 'Komandan Valeria', bond: 'rekan' }],
      alive: true,
    },
    {
      id: 'npc_cap_cmd',
      name: 'Komandan Valeria',
      role: 'commander',
      faction: 'empire',
      locationId: 'emp_capital',
      homeBuilding: 'Barak Tentara Kerajaan',
      gold: 460,
      inventory: [{ item: 'iron_sword', count: 1, quality: 'langka' }],
      scheduleActivity: 'Latihan formasi & patroli siang',
      need: 'Informasi serangan Goblin & naga',
      personalGoal: 'Menjaga seluruh desa dari ancaman monster',
      playerAttitude: 18,
      relationships: [{ npcId: 'npc_cap_guard', name: 'Riko Tombak', bond: 'rekan' }],
      alive: true,
    },
    {
      id: 'npc_cap_guard',
      name: 'Riko Tombak',
      role: 'guard',
      faction: 'empire',
      locationId: 'emp_capital',
      homeBuilding: 'Pos Gerbang Selatan',
      gold: 140,
      inventory: [{ item: 'torch_kit', count: 4, quality: 'biasa' }],
      scheduleActivity: 'Patroli gerbang selatan',
      need: 'Makanan hangat saat jaga malam',
      personalGoal: 'Menjadi kapten pengawal istana',
      playerAttitude: 6,
      relationships: [{ npcId: 'npc_cap_cmd', name: 'Komandan Valeria', bond: 'rekan' }],
      alive: true,
    },
    {
      id: 'npc_cap_soldier',
      name: 'Damar Legiun',
      role: 'soldier',
      faction: 'empire',
      locationId: 'emp_fortress',
      homeBuilding: 'Barak Ironwall',
      gold: 120,
      inventory: [{ item: 'cooked_meat', count: 3, quality: 'biasa' }],
      scheduleActivity: 'Menjaga tembok perbatasan',
      need: 'Perbaikan gerbang & pasokan panah',
      personalGoal: 'Pulang dengan selamat ke keluarganya',
      playerAttitude: 5,
      relationships: [{ npcId: 'npc_cap_guard', name: 'Riko Tombak', bond: 'sahabat' }],
      alive: true,
    },
    {
      id: 'npc_cap_healer',
      name: 'Tabib Elena',
      role: 'healer',
      faction: 'empire',
      locationId: 'emp_capital',
      homeBuilding: 'Balai Pengobatan Aurelia',
      gold: 390,
      inventory: [
        { item: 'healing_potion', count: 6, quality: 'bagus' },
        { item: 'medicinal_herb', count: 8, quality: 'biasa' },
      ],
      scheduleActivity: 'Meracik ramuan penyembuh',
      need: 'Tanaman herbal langka dari rawa',
      personalGoal: 'Menyembuhkan wabah perbatasan tanpa biaya untuk rakyat miskin',
      playerAttitude: 22,
      relationships: [{ npcId: 'npc_swamp_alch', name: 'Sora Alkemis', bond: 'sahabat' }],
      alive: true,
    },
    {
      id: 'npc_swamp_alch',
      name: 'Sora Alkemis',
      role: 'alchemist',
      faction: 'empire',
      locationId: 'emp_swamp',
      homeBuilding: 'Menara Alkimia Mirewatch',
      gold: 430,
      inventory: [
        { item: 'tonic', count: 5, quality: 'bagus' },
        { item: 'alchemy_reagent', count: 4, quality: 'langka' },
        { item: 'rare_mushroom', count: 3, quality: 'langka' },
      ],
      scheduleActivity: 'Meneliti jamur bercahaya & reagen',
      need: 'Spirit Crystal dari makhluk gaib',
      personalGoal: 'Menemukan penawar segala racun',
      playerAttitude: 4,
      relationships: [{ npcId: 'npc_cap_healer', name: 'Tabib Elena', bond: 'sahabat' }],
      alive: true,
    },
    {
      id: 'npc_cap_noble',
      name: 'Lady Helena',
      role: 'noble',
      faction: 'empire',
      locationId: 'emp_capital',
      homeBuilding: 'Mansion Distrik Bangsawan',
      gold: 1650,
      inventory: [{ item: 'wedding_ring', count: 1, quality: 'langka' }],
      scheduleActivity: 'Meninjau laporan pajak & bantuan desa',
      need: 'Bukti korupsi pejabat tamak',
      personalGoal: 'Meringankan beban pajak rakyat kecil',
      playerAttitude: 20,
      relationships: [{ npcId: 'npc_cap_off', name: 'Gubernur Darius', bond: 'saingan' }],
      alive: true,
    },
    {
      id: 'npc_cap_off',
      name: 'Gubernur Darius',
      role: 'official',
      faction: 'empire',
      locationId: 'emp_capital',
      homeBuilding: 'Balai Pemerintahan',
      gold: 980,
      inventory: [{ item: 'secret_intel_scroll', count: 1, quality: 'langka' }],
      scheduleActivity: 'Mengatur administrasi provinsi',
      need: 'Stabilitas perdagangan & kas kerajaan',
      personalGoal: 'Mempertahankan posisi di dewan kaisar',
      playerAttitude: 0,
      relationships: [{ npcId: 'npc_cap_noble', name: 'Lady Helena', bond: 'saingan' }],
      alive: true,
    },
    {
      id: 'npc_trade_farmer',
      name: 'Pak Tani Harun',
      role: 'farmer',
      faction: 'empire',
      locationId: 'emp_trade',
      homeBuilding: 'Lumbung Timur Verdan',
      gold: 210,
      inventory: [
        { item: 'wheat', count: 10, quality: 'biasa' },
        { item: 'iron_hoe', count: 2, quality: 'bagus' },
        { item: 'corn_bread', count: 4, quality: 'biasa' },
      ],
      scheduleActivity: 'Mengolah ladang gandum',
      need: 'Pupuk & cangkul besi tahan lama',
      personalGoal: 'Panen besar sebelum musim dingin tiba',
      playerAttitude: 16,
      relationships: [{ npcId: 'npc_trade_ranch', name: 'Nia Peternak', bond: 'keluarga' }],
      alive: true,
    },
    {
      id: 'npc_trade_ranch',
      name: 'Nia Peternak',
      role: 'rancher',
      faction: 'empire',
      locationId: 'emp_trade',
      homeBuilding: 'Padang Ternak Verdan',
      gold: 245,
      inventory: [
        { item: 'livestock_produce', count: 8, quality: 'bagus' },
        { item: 'leather', count: 6, quality: 'biasa' },
      ],
      scheduleActivity: 'Merawat domba & sapi perah',
      need: 'Pagar pelindung dari serigala malam',
      personalGoal: 'Memperluas peternakan ke lembah selatan',
      playerAttitude: 15,
      relationships: [{ npcId: 'npc_trade_farmer', name: 'Pak Tani Harun', bond: 'keluarga' }],
      alive: true,
    },
    {
      id: 'npc_mtn_hunter',
      name: 'Gara Pemburu',
      role: 'hunter',
      faction: 'empire',
      locationId: 'emp_mountain',
      homeBuilding: 'Pondok Tebing Ironpeak',
      gold: 290,
      inventory: [
        { item: 'hunters_bow', count: 2, quality: 'bagus' },
        { item: 'raw_meat', count: 6, quality: 'biasa' },
      ],
      scheduleActivity: 'Melacak buruan di kaki gunung',
      need: 'Busur lebih kuat menghadapi Arcane Beast',
      personalGoal: 'Membuktikan keberadaan makhluk supernatural di puncak salju',
      playerAttitude: 9,
      relationships: [{ npcId: 'npc_mtn_worker', name: 'Joko Pekerja', bond: 'rekan' }],
      alive: true,
    },
    {
      id: 'npc_mtn_worker',
      name: 'Joko Pekerja',
      role: 'worker',
      faction: 'empire',
      locationId: 'emp_mountain',
      homeBuilding: 'Barak Penambang Ironpeak',
      gold: 165,
      inventory: [
        { item: 'iron_ore', count: 8, quality: 'biasa' },
        { item: 'coal', count: 6, quality: 'biasa' },
      ],
      scheduleActivity: 'Mengangkut batu & bijih tambang',
      need: 'Beliung besi & penerangan tambang',
      personalGoal: 'Menabung untuk membeli rumah di Ibu Kota',
      playerAttitude: 12,
      relationships: [{ npcId: 'npc_mtn_hunter', name: 'Gara Pemburu', bond: 'rekan' }],
      alive: true,
    },
    {
      id: 'npc_port_artisan',
      name: 'Mira Pengrajin',
      role: 'artisan',
      faction: 'empire',
      locationId: 'emp_port',
      homeBuilding: 'Bengkel Dermaga Valen',
      gold: 340,
      inventory: [
        { item: 'rowboat_kit', count: 1, quality: 'bagus' },
        { item: 'rope', count: 8, quality: 'biasa' },
        { item: 'sea_salt', count: 6, quality: 'biasa' },
      ],
      scheduleActivity: 'Merakit perahu & jaring nelayan',
      need: 'Kayu tenggelam & tali kuat',
      personalGoal: 'Membangun kapal dagang lintas samudra',
      playerAttitude: 14,
      relationships: [{ npcId: 'npc_des_trader', name: 'Zain Karavan', bond: 'rekan' }],
      alive: true,
    },
    {
      id: 'npc_des_trader',
      name: 'Zain Karavan',
      role: 'wandering_trader',
      faction: 'empire',
      locationId: 'emp_desert',
      homeBuilding: 'Penginapan Oasis Solara',
      gold: 690,
      inventory: [
        { item: 'desert_spice', count: 6, quality: 'langka' },
        { item: 'sandstone', count: 8, quality: 'biasa' },
      ],
      scheduleActivity: 'Menyiapkan rute karavan antar kota',
      need: 'Perlindungan dari perampok & badai pasir',
      personalGoal: 'Menghubungkan seluruh pasar besar Elaria',
      playerAttitude: 11,
      relationships: [{ npcId: 'npc_port_artisan', name: 'Mira Pengrajin', bond: 'rekan' }],
      travelTargetId: 'emp_capital',
      alive: true,
    },
    {
      id: 'npc_crest_adv',
      name: 'Kael Petualang',
      role: 'adventurer',
      faction: 'kingdom_crestfall',
      locationId: 'kingdom_crestfall',
      homeBuilding: 'Balai Ksatria Crestfall',
      gold: 380,
      inventory: [
        { item: 'iron_sword', count: 1, quality: 'bagus' },
        { item: 'healing_potion', count: 3, quality: 'bagus' },
      ],
      scheduleActivity: 'Mencari jejak reruntuhan kuno & roh gaib',
      need: 'Rekan tempur menghadapi Phantom Knight',
      personalGoal: 'Menemukan relik kuno yang hilang',
      playerAttitude: 16,
      relationships: [{ npcId: 'npc_silver_trav', name: 'Lyra Pengembara', bond: 'sahabat' }],
      travelTargetId: 'emp_trade',
      alive: true,
    },
    {
      id: 'npc_silver_trav',
      name: 'Lyra Pengembara',
      role: 'traveler',
      faction: 'kingdom_silvervale',
      locationId: 'kingdom_silvervale',
      homeBuilding: 'Dermaga Danau Perak',
      gold: 310,
      inventory: [
        { item: 'smuggled_silk', count: 2, quality: 'langka' },
        { item: 'pearl', count: 3, quality: 'bagus' },
      ],
      scheduleActivity: 'Mengunjungi kota-kota membawa kabar dunia',
      need: 'Peta gua & berita diplomasi terbaru',
      personalGoal: 'Menulis peta lengkap seluruh peradaban Elaria',
      playerAttitude: 18,
      relationships: [{ npcId: 'npc_crest_adv', name: 'Kael Petualang', bond: 'sahabat' }],
      travelTargetId: 'emp_port',
      alive: true,
    },
  ];

  const factions: UnifiedFactionState[] = [
    {
      id: 'empire',
      name: 'Kekaisaran Aurelia',
      leader: 'Kaisar Alderic III',
      territory: 'Aurelia Grandis & 6 Kota Provinsi',
      population: 1767,
      troops: 531,
      economyScore: 84,
      playerRelation: 16,
      bountyGold: 0,
      personality: 'Ambisius namun menghormati pahlawan & hukum',
      status: 'netral',
    },
    {
      id: 'kingdom_crestfall',
      name: 'Kerajaan Crestfall',
      leader: 'Raja Cedric IV',
      territory: 'Lembah Barat Crestfall',
      population: 320,
      troops: 95,
      economyScore: 76,
      playerRelation: 12,
      bountyGold: 0,
      personality: 'Terhormat, menghargai keberanian & ksatria',
      status: 'netral',
    },
    {
      id: 'kingdom_silvervale',
      name: 'Kadipaten Silvervale',
      leader: 'Adipati Lyanna',
      territory: 'Danau Perak Silvervale',
      population: 265,
      troops: 60,
      economyScore: 84,
      playerRelation: 18,
      bountyGold: 0,
      personality: 'Diplomatis, terbuka pada perdagangan & seni',
      status: 'netral',
    },
    {
      id: 'village',
      name: 'Desa Elaria',
      leader: 'Dewan Tetua Desa',
      territory: 'Lembah Tengah Elaria',
      population: 48,
      troops: 12,
      economyScore: 56,
      playerRelation: 35,
      bountyGold: 0,
      personality: 'Damai, gotong royong, melindungi warga',
      status: 'ramah',
    },
    {
      id: 'goblin',
      name: 'Suku-Suku Goblin',
      leader: 'Kepala Suku Ironcrag',
      territory: 'Gua & Perbukitan Luar',
      population: 140,
      troops: 65,
      economyScore: 38,
      playerRelation: -18,
      bountyGold: 0,
      personality: 'Teritorial, menyukai rampasan namun bisa dinegosiasi',
      status: 'waspada',
    },
    {
      id: 'high_elf',
      name: 'High Elf',
      leader: 'Tetua Sylvanis',
      territory: 'Hutan Cahaya Utara',
      population: 240,
      troops: 78,
      economyScore: 79,
      playerRelation: 24,
      bountyGold: 0,
      personality: 'Bijaksana, cinta damai, menjaga keseimbangan alam',
      status: 'netral',
    },
    {
      id: 'dark_elf',
      name: 'Dark Elf',
      leader: 'Ratu Vaelora',
      territory: 'Ngarai Bayangan Gelap',
      population: 210,
      troops: 92,
      economyScore: 74,
      playerRelation: -36,
      bountyGold: 0,
      personality: 'Manipulatif, ambisius, berdagang di pasar gelap',
      status: 'waspada',
    },
  ];

  const diplomacyMatrix: Record<FactionId, Record<FactionId, number>> = {
    empire: { empire: 100, kingdom_crestfall: 28, kingdom_silvervale: 45, village: 30, goblin: -65, high_elf: 22, dark_elf: -58 },
    kingdom_crestfall: { empire: 28, kingdom_crestfall: 100, kingdom_silvervale: 52, village: 40, goblin: -55, high_elf: 34, dark_elf: -60 },
    kingdom_silvervale: { empire: 45, kingdom_crestfall: 52, kingdom_silvervale: 100, village: 48, goblin: -35, high_elf: 56, dark_elf: -30 },
    village: { empire: 30, kingdom_crestfall: 40, kingdom_silvervale: 48, village: 100, goblin: -40, high_elf: 44, dark_elf: -70 },
    goblin: { empire: -65, kingdom_crestfall: -55, kingdom_silvervale: -35, village: -40, goblin: 100, high_elf: -45, dark_elf: 12 },
    high_elf: { empire: 22, kingdom_crestfall: 34, kingdom_silvervale: 56, village: 44, goblin: -45, high_elf: 100, dark_elf: -82 },
    dark_elf: { empire: -58, kingdom_crestfall: -60, kingdom_silvervale: -30, village: -70, goblin: 12, high_elf: -82, dark_elf: 100 },
  };

  const theftTargets: TheftTarget[] = [
    {
      id: 'theft_vill_granary',
      name: 'Peti Simpanan Rumah Warga',
      faction: 'village',
      locationName: 'Desa Elaria',
      lockLevel: 1,
      locked: true,
      lootItem: 'stolen_chalice',
      lootGold: 75,
      riskPercent: 32,
      witnessName: 'Penjaga Desa',
      cooldownDays: 3,
    },
    {
      id: 'theft_gob_stash',
      name: 'Gudang Rampasan Goblin',
      faction: 'goblin',
      locationName: 'Perkemahan Goblin',
      lockLevel: 1,
      locked: true,
      lootItem: 'smuggled_spice',
      lootGold: 110,
      riskPercent: 45,
      witnessName: 'Pengintai Goblin',
      cooldownDays: 3,
    },
    {
      id: 'theft_elf_vault',
      name: 'Lemari Relik Dark Elf',
      faction: 'dark_elf',
      locationName: 'Kota Ngarai Dark Elf',
      lockLevel: 2,
      locked: true,
      lootItem: 'forbidden_tome',
      lootGold: 195,
      riskPercent: 58,
      witnessName: 'Penjaga Bayangan',
      cooldownDays: 4,
    },
    {
      id: 'theft_emp_noble',
      name: 'Brankas Mansion Bangsawan',
      faction: 'empire',
      locationName: 'Aurelia Grandis',
      lockLevel: 3,
      locked: true,
      lootItem: 'doc_official_list',
      lootGold: 260,
      riskPercent: 68,
      witnessName: 'Penjaga Kota Aurelia',
      cooldownDays: 5,
    },
    {
      id: 'theft_crest_armory',
      name: 'Ruang Senjata Crestfall',
      faction: 'kingdom_crestfall',
      locationName: 'Kerajaan Crestfall',
      lockLevel: 2,
      locked: true,
      lootItem: 'steel_shield',
      lootGold: 165,
      riskPercent: 52,
      witnessName: 'Ksatria Penjaga',
      cooldownDays: 4,
    },
  ];

  const defenses: DefenseStructureState[] = [
    { id: 'def_watchtower', kind: 'watchtower', name: 'Menara Pengawas', hp: 220, maxHp: 220, attackPower: 14, armorBonus: 6, capacity: 2, mannedBy: 'Penjaga Desa', built: true, costWood: 14, costStone: 10, costIron: 1, costGold: 30, effectLabel: 'Mendeteksi ancaman lebih awal & tembakan jarak jauh' },
    { id: 'def_archer_tower', kind: 'archer_tower', name: 'Menara Pemanah', hp: 260, maxHp: 260, attackPower: 26, armorBonus: 8, capacity: 3, mannedBy: 'Pemanah Desa', built: false, costWood: 18, costStone: 14, costIron: 2, costGold: 65, effectLabel: 'Menembak monster & penyerbu dari jarak jauh' },
    { id: 'def_stone_fort', kind: 'stone_fort', name: 'Benteng Batu', hp: 460, maxHp: 460, attackPower: 18, armorBonus: 20, capacity: 6, mannedBy: 'Pasukan Garnisun', built: false, costWood: 12, costStone: 32, costIron: 6, costGold: 130, effectLabel: 'Perlindungan tinggi bagi tentara saat pengepungan' },
    { id: 'def_wall', kind: 'defense_wall', name: 'Dinding Pertahanan', hp: 320, maxHp: 320, attackPower: 0, armorBonus: 14, capacity: 0, mannedBy: 'Otomatis', built: true, costWood: 8, costStone: 18, costIron: 2, costGold: 35, effectLabel: 'Menghambat serangan langsung ke pemukiman' },
    { id: 'def_iron_gate', kind: 'iron_gate', name: 'Gerbang Besi', hp: 360, maxHp: 360, attackPower: 0, armorBonus: 16, capacity: 1, mannedBy: 'Penjaga Gerbang', built: false, costWood: 6, costStone: 12, costIron: 8, costGold: 85, effectLabel: 'Menutup jalur utama saat raid besar' },
    { id: 'def_barricade', kind: 'barricade', name: 'Barikade Kayu', hp: 160, maxHp: 160, attackPower: 8, armorBonus: 6, capacity: 0, mannedBy: 'Otomatis', built: false, costWood: 16, costStone: 2, costIron: 0, costGold: 20, effectLabel: 'Memperlambat & melukai penyerbu depan' },
    { id: 'def_trap', kind: 'spike_trap', name: 'Perangkap Duri', hp: 120, maxHp: 120, attackPower: 22, armorBonus: 0, capacity: 0, mannedBy: 'Otomatis', built: false, costWood: 10, costStone: 4, costIron: 4, costGold: 45, effectLabel: 'Menimbulkan kerusakan kejut pada monster' },
    { id: 'def_guard_post', kind: 'guard_post', name: 'Pos Penjagaan', hp: 240, maxHp: 240, attackPower: 16, armorBonus: 10, capacity: 4, mannedBy: 'Penjaga Patroli', built: true, costWood: 12, costStone: 10, costIron: 2, costGold: 40, effectLabel: 'Titik siaga penjaga desa & respons cepat' },
    { id: 'def_magic_tower', kind: 'magic_tower', name: 'Menara Sihir', hp: 280, maxHp: 280, attackPower: 38, armorBonus: 12, capacity: 2, mannedBy: 'Penyihir Desa', built: false, costWood: 10, costStone: 20, costIron: 5, costGold: 160, effectLabel: 'Menembakkan sihir area terhadap naga & roh' },
    { id: 'def_cannon', kind: 'siege_cannon', name: 'Meriam Pengepungan', hp: 300, maxHp: 300, attackPower: 48, armorBonus: 8, capacity: 2, mannedBy: 'Artileri Desa', built: false, costWood: 14, costStone: 12, costIron: 12, costGold: 210, effectLabel: 'Senjata berat penghancur penyerbu & benteng' },
    { id: 'def_shelter', kind: 'shelter', name: 'Tempat Berlindung', hp: 380, maxHp: 380, attackPower: 0, armorBonus: 22, capacity: 20, mannedBy: 'Warga Sipil', built: false, costWood: 24, costStone: 22, costIron: 4, costGold: 95, effectLabel: 'Melindungi warga saat serangan monster atau naga' },
  ];

  const supernatural: SupernaturalEncounter[] = [
    { kind: 'ancient_spirit', name: 'Ancient Spirit', biomeLabel: 'Hutan Kristal / Reruntuhan (Malam)', rarityLabel: 'Sangat Langka', exclusiveDrop: 'spirit_crystal', kills: 0, lastSeenDay: -10, cooldownDays: 6, active: false, magicTrait: 'Serangan gelombang roh & kebal senjata biasa' },
    { kind: 'shadow_wraith', name: 'Shadow Wraith', biomeLabel: 'Hutan Gelap / Rawa / Gua (Malam)', rarityLabel: 'Sangat Langka', exclusiveDrop: 'shadow_essence', kills: 0, lastSeenDay: -10, cooldownDays: 6, active: false, magicTrait: 'Menghilang dalam bayangan & menguras stamina' },
    { kind: 'arcane_beast', name: 'Arcane Beast', biomeLabel: 'Pegunungan / Hutan Kristal', rarityLabel: 'Sangat Langka', exclusiveDrop: 'arcane_heart', kills: 0, lastSeenDay: -10, cooldownDays: 7, active: false, magicTrait: 'Ledakan petir sihir & kecepatan tinggi' },
    { kind: 'forest_guardian', name: 'Forest Guardian', biomeLabel: 'Hutan Kuno / Hutan Lebat', rarityLabel: 'Sangat Langka', exclusiveDrop: 'ancient_magic_core', kills: 0, lastSeenDay: -10, cooldownDays: 8, active: false, magicTrait: 'Regenerasi akar & perlindungan alam tebal' },
    { kind: 'void_creature', name: 'Void Creature', biomeLabel: 'Vulkanik / Wilayah Naga (Malam)', rarityLabel: 'Mitos', exclusiveDrop: 'shadow_essence', kills: 0, lastSeenDay: -10, cooldownDays: 9, active: false, magicTrait: 'Robekan dimensi & kerusakan menembus zirah' },
    { kind: 'phantom_knight', name: 'Phantom Knight', biomeLabel: 'Reruntuhan / Tundra Beku (Malam)', rarityLabel: 'Sangat Langka', exclusiveDrop: 'enchanted_bone', kills: 0, lastSeenDay: -10, cooldownDays: 7, active: false, magicTrait: 'Perisai spektral & tebasan berantai' },
    { kind: 'celestial_creature', name: 'Celestial Creature', biomeLabel: 'Puncak Salju / Area Rahasia', rarityLabel: 'Mitos', exclusiveDrop: 'legendary_spell_scroll', kills: 0, lastSeenDay: -10, cooldownDays: 12, active: false, magicTrait: 'Sinar bintang & aura penyembuh diri' },
  ];

  return {
    npcs,
    kingdoms,
    factions,
    diplomacyMatrix,
    moralAlignment: {
      score: 10,
      label: 'netral',
      goodDeeds: 1,
      evilDeeds: 0,
      goodRep: 8,
      evilRep: 0,
      isAntiHero: false,
      identityLabel: 'Netral',
    },
    honors: {
      medals: [],
      titles: [],
      activeTitle: null,
      heroAuraExpiresDay: 0,
      nobleFacilityAccess: false,
      dragonsAwarded: [],
      supernaturalAwarded: [],
      totalRewardsGold: 0,
    },
    readDocuments: [],
    discoveredIntel: [],
    theftTargets,
    defenses,
    supernatural,
    lastSimDay: 1,
    totalStolenGold: 0,
    totalStolenItems: 0,
  };
}

export function normalizeLivingWorldState(
  raw: Partial<LivingWorldState> | undefined,
  worldWidth: number,
  worldHeight: number,
  seed: number
): LivingWorldState {
  const fb = createInitialLivingWorldState(worldWidth, worldHeight, seed);
  if (!raw || !Array.isArray(raw.npcs) || !Array.isArray(raw.factions) || !raw.moralAlignment) {
    return fb;
  }
  const mergedMoral = { ...fb.moralAlignment, ...raw.moralAlignment };
  if (typeof mergedMoral.goodRep !== 'number') mergedMoral.goodRep = mergedMoral.goodDeeds * 8;
  if (typeof mergedMoral.evilRep !== 'number') mergedMoral.evilRep = mergedMoral.evilDeeds * 8;
  mergedMoral.isAntiHero = mergedMoral.goodDeeds >= 2 && mergedMoral.evilDeeds >= 2;
  mergedMoral.label = labelFromMoral(mergedMoral.score, mergedMoral.goodDeeds, mergedMoral.evilDeeds);
  const out: LivingWorldState = {
    ...fb,
    ...raw,
    npcs: raw.npcs.length
      ? raw.npcs.map((n) => ({
          ...n,
          inventory: Array.isArray(n.inventory)
            ? n.inventory.filter((it) => it && it.item !== 'travelers_compass')
            : [],
        }))
      : fb.npcs,
    kingdoms: Array.isArray(raw.kingdoms) && raw.kingdoms.length ? raw.kingdoms.map((k) => ({ ...k })) : fb.kingdoms,
    factions: raw.factions.length ? raw.factions.map((f) => ({ ...f })) : fb.factions,
    diplomacyMatrix: raw.diplomacyMatrix ?? fb.diplomacyMatrix,
    moralAlignment: mergedMoral,
    honors: { ...fb.honors, ...(raw.honors ?? {}) },
    readDocuments: Array.isArray(raw.readDocuments) ? [...raw.readDocuments] : [],
    discoveredIntel: Array.isArray(raw.discoveredIntel) ? [...raw.discoveredIntel] : [],
    theftTargets: Array.isArray(raw.theftTargets) && raw.theftTargets.length ? raw.theftTargets.map((t) => ({ ...t })) : fb.theftTargets,
    defenses: Array.isArray(raw.defenses) && raw.defenses.length ? raw.defenses.map((d) => ({ ...d })) : fb.defenses,
    supernatural: Array.isArray(raw.supernatural) && raw.supernatural.length ? raw.supernatural.map((s) => ({ ...s })) : fb.supernatural,
    grudges: Array.isArray(raw.grudges) ? raw.grudges.slice(0, 16).map((g) => ({ ...g, relativeIds: Array.isArray(g.relativeIds) ? [...g.relativeIds] : [] })) : [],
    rumors: Array.isArray(raw.rumors) ? raw.rumors.slice(0, 12).map((r) => ({ ...r })) : [],
  };
  out.moralAlignment.identityLabel = getAntiHeroIdentityLabel(out, false);
  return out;
}

export function isHeroAuraActive(lw: LivingWorldState | undefined, day: number): boolean {
  if (!lw) return false;
  return lw.honors.heroAuraExpiresDay >= day;
}

export function adjustMoralAlignment(lw: LivingWorldState, delta: number, _reason?: string): void {
  const m = lw.moralAlignment;
  m.score = clamp(m.score + delta, -100, 100);
  if (typeof m.goodRep !== 'number') m.goodRep = m.goodDeeds * 8;
  if (typeof m.evilRep !== 'number') m.evilRep = m.evilDeeds * 8;
  if (delta > 0) {
    m.goodDeeds += 1;
    m.goodRep = Math.min(200, m.goodRep + delta);
  }
  if (delta < 0) {
    m.evilDeeds += 1;
    m.evilRep = Math.min(200, m.evilRep + Math.abs(delta));
  }
  m.label = labelFromMoral(m.score, m.goodDeeds, m.evilDeeds);
  m.isAntiHero = m.goodDeeds >= 2 && m.evilDeeds >= 2;
  m.identityLabel = getAntiHeroIdentityLabel(lw, false);
}

export function adjustFactionRelation(lw: LivingWorldState, factionId: FactionId, delta: number): void {
  const f = lw.factions.find((x) => x.id === factionId);
  if (!f) return;
  f.playerRelation = clamp(f.playerRelation + delta, -100, 100);
  f.status = statusFromRelation(f.playerRelation);
}

/**
 * Dynamic trade price calculation taking into account rarity, quality, merchant relation,
 * regional economy score, stock count, demand, Hero Aura discount, and secret trade intel!
 */
export function computeLivingTradePrice(
  itemId: ItemId,
  opts: {
    basePrice?: number;
    quality?: 'biasa' | 'bagus' | 'langka' | 'legendaris';
    merchantRelation?: number;
    economyScore?: number;
    stockCount?: number;
    demandMultiplier?: number;
    heroAura?: boolean;
    hasTradeIntel?: boolean;
    isBuying: boolean;
  }
): number {
  const def = ITEMS[itemId];
  const base = opts.basePrice ?? (opts.isBuying ? def.buyPrice ?? def.sellPrice * 1.65 : def.sellPrice);
  const rarityMult =
    def.rarity === 'epic' ? 1.45 : def.rarity === 'rare' ? 1.25 : def.rarity === 'uncommon' ? 1.1 : 1.0;
  const qualMult =
    opts.quality === 'legendaris' ? 1.6 : opts.quality === 'langka' ? 1.3 : opts.quality === 'bagus' ? 1.12 : 1.0;
  const rel = clamp(opts.merchantRelation ?? 0, -100, 100);
  const relMult = opts.isBuying ? 1 - rel * 0.0025 : 1 + rel * 0.0022;
  const econ = clamp(opts.economyScore ?? 70, 25, 100);
  const econMult = 0.85 + (econ / 100) * 0.35;
  const stock = opts.stockCount ?? 3;
  const stockMult = stock <= 1 ? 1.18 : stock >= 6 ? 0.9 : 1.0;
  const demandMult = opts.demandMultiplier ?? 1.0;
  const auraMult = opts.heroAura ? (opts.isBuying ? 0.88 : 1.1) : 1.0;
  const intelMult = opts.hasTradeIntel ? (opts.isBuying ? 0.93 : 1.1) : 1.0;
  return Math.max(2, Math.round(base * rarityMult * qualMult * relMult * econMult * stockMult * demandMult * auraMult * intelMult));
}

export function grantImperialHonorAward(
  lw: LivingWorldState,
  sourceId: string,
  threatName: string,
  kind: 'dragon' | 'supernatural',
  day: number
): { awarded: boolean; medal: string; title: string; rewardGold: number; bonusItem: ItemId } {
  const bucket = kind === 'dragon' ? lw.honors.dragonsAwarded : lw.honors.supernaturalAwarded;
  if (bucket.includes(sourceId)) {
    return { awarded: false, medal: '', title: '', rewardGold: 0, bonusItem: 'royal_medal' };
  }
  bucket.push(sourceId);
  const medal = kind === 'dragon' ? `Medali Penakluk Naga (${threatName})` : `Bintang Pemburu Gaib (${threatName})`;
  const title = kind === 'dragon' ? 'Pahlawan Penakluk Naga' : 'Penjaga Dunia Gaib';
  if (!lw.honors.medals.includes(medal)) lw.honors.medals.push(medal);
  if (!lw.honors.titles.includes(title)) lw.honors.titles.push(title);
  lw.honors.activeTitle = title;
  // Exactly 4 in-game days of temporary Hero Aura (admiration, guard salute, monster hesitation, discounts)
  lw.honors.heroAuraExpiresDay = Math.max(lw.honors.heroAuraExpiresDay, day + 4);
  lw.honors.nobleFacilityAccess = true;
  const rewardGold = kind === 'dragon' ? 450 : 320;
  lw.honors.totalRewardsGold += rewardGold;
  const bonusItem: ItemId =
    kind === 'dragon'
      ? bucket.length === 1
        ? 'imperial_greatsword'
        : 'hero_cloak'
      : 'royal_medal';

  adjustFactionRelation(lw, 'empire', 18);
  adjustFactionRelation(lw, 'kingdom_crestfall', 12);
  adjustFactionRelation(lw, 'village', 14);
  adjustMoralAlignment(lw, 16, `Mengalahkan ${threatName}`);
  return { awarded: true, medal, title, rewardGold, bonusItem };
}

export function getTotalDefensePower(lw: LivingWorldState | undefined): {
  totalAttack: number;
  totalArmor: number;
  builtCount: number;
  damagedCount: number;
} {
  if (!lw) return { totalAttack: 0, totalArmor: 0, builtCount: 0, damagedCount: 0 };
  let totalAttack = 0;
  let totalArmor = 0;
  let builtCount = 0;
  let damagedCount = 0;
  for (const d of lw.defenses) {
    if (!d.built) continue;
    builtCount++;
    const ratio = d.maxHp > 0 ? d.hp / d.maxHp : 0;
    if (ratio < 0.99) damagedCount++;
    if (ratio > 0.15) {
      totalAttack += Math.round(d.attackPower * (0.4 + 0.6 * ratio));
      totalArmor += Math.round(d.armorBonus * (0.4 + 0.6 * ratio));
    }
  }
  return { totalAttack, totalArmor, builtCount, damagedCount };
}

/**
 * Seasonal environmental modifiers driving REAL gameplay differences across all 4 seasons.
 */
export function getSeasonalModifiers(season: Season): {
  cropYieldMult: number;
  cropWiltRisk: boolean;
  waterFrozen: boolean;
  npcWinterGear: boolean;
  wildlifeHibernateChance: number;
  staminaDrainMult: number;
  ambientLabel: string;
} {
  switch (season) {
    case 'Spring':
      return {
        cropYieldMult: 1.0,
        cropWiltRisk: false,
        waterFrozen: false,
        npcWinterGear: false,
        wildlifeHibernateChance: 0,
        staminaDrainMult: 0.95,
        ambientLabel: 'Bunga bermekaran, kupu-kupu beterbangan, tanah subur.',
      };
    case 'Sakura':
      return {
        cropYieldMult: 1.15,
        cropWiltRisk: false,
        waterFrozen: false,
        npcWinterGear: false,
        wildlifeHibernateChance: 0,
        staminaDrainMult: 0.92,
        ambientLabel: 'Hujan kelopak sakura menyelimuti desa, hutan, dan Alam Arwah.',
      };
    case 'Summer':
      return {
        cropYieldMult: 1.25,
        cropWiltRisk: false,
        waterFrozen: false,
        npcWinterGear: false,
        wildlifeHibernateChance: 0,
        staminaDrainMult: 1.12,
        ambientLabel: 'Matahari terik, panen maksimal (+25%), stamina sedikit cepat berkurang.',
      };
    case 'Autumn':
      return {
        cropYieldMult: 1.0,
        cropWiltRisk: true,
        waterFrozen: false,
        npcWinterGear: false,
        wildlifeHibernateChance: 0.15,
        staminaDrainMult: 1.0,
        ambientLabel: 'Daun merah-jingga berguguran, sebagian tanaman mulai layu.',
      };
    case 'Winter':
      return {
        cropYieldMult: 0.75,
        cropWiltRisk: true,
        waterFrozen: true,
        npcWinterGear: true,
        wildlifeHibernateChance: 0.5,
        staminaDrainMult: 1.18,
        ambientLabel: 'Salju menutupi tanah & atap, sungai membeku, NPC memakai pakaian tebal.',
      };
  }
}

/**
 * Lightweight daily simulation of persistent regional NPCs, kingdoms, defenses,
 * diplomatic drift, and rare supernatural encounter cooldowns.
 * ZERO new NPCs are ever spawned when players approach villages!
 */
export function advanceLivingWorldDay(
  lw: LivingWorldState,
  eco: EcosystemState,
  day: number,
  minute: number,
  season: Season
): { notices: string[] } {
  const notices: string[] = [];
  if (day <= lw.lastSimDay) return { notices };
  lw.lastSimDay = day;
  const hour = Math.floor(((minute % 1440) + 1440) % 1440 / 60);

  // 1. Update schedules & gentle economy drift for existing FIXED NPCs (lightweight O(N))
  for (let i = 0; i < lw.npcs.length; i++) {
    const npc = lw.npcs[i];
    if (!npc.alive) continue;
    npc.scheduleActivity = scheduleForRole(npc.role, hour, season);
    // Traveling merchants & adventurers rotate calmly between real settlements
    if ((npc.role === 'wandering_trader' || npc.role === 'traveler' || npc.role === 'adventurer') && day % 2 === 0 && npc.travelTargetId) {
      const prev = npc.locationId;
      npc.locationId = npc.travelTargetId;
      npc.travelTargetId = prev;
    }
    // Gentle merchant gold regeneration (simulates town commerce)
    if (npc.role === 'merchant' || npc.role === 'blacksmith' || npc.role === 'armorer' || npc.role === 'wandering_trader') {
      npc.gold = Math.min(2000, npc.gold + 15);
    }
  }

  // 2. Sync Empire & Village relations into unified faction matrix
  const empF = lw.factions.find((f) => f.id === 'empire');
  if (empF && eco.empire) {
    empF.playerRelation = clamp(eco.empire.empireRelation, -100, 100);
    empF.status = statusFromRelation(empF.playerRelation);
    empF.bountyGold = eco.empire.law.wantedLevel * 90;
  }

  // 3. Apply passive defense damage if a raid occurred recently
  if (eco.activeRaidTribeId || eco.activeDragonDisasterId) {
    const target = lw.defenses.find((d) => d.built && d.hp > 40);
    if (target) {
      target.hp = Math.max(20, target.hp - (eco.activeDragonDisasterId ? 38 : 18));
      notices.push(`${target.name} rusak akibat serangan! (${target.hp}/${target.maxHp} HP)`);
    }
  }

  // 4. Hero Aura expiry notice after 4 game days
  if (lw.honors.heroAuraExpiresDay > 0 && day === lw.honors.heroAuraExpiresDay + 1) {
    notices.push('Aura Kehormatan sementara 4 hari telah berakhir. Gelar & medali permanenmu tetap terjaga!');
  }

  // 5. Small kingdoms minor economic pulse
  for (const k of lw.kingdoms) {
    const drift = ((day * 13 + k.population) % 7) - 3;
    k.economyScore = clamp(k.economyScore + drift, 40, 96);
  }

  return { notices };
}

export function updateNpcSchedulesForHour(lw: LivingWorldState | undefined, hour: number, season: Season): void {
  if (!lw) return;
  for (let i = 0; i < lw.npcs.length; i++) {
    const npc = lw.npcs[i];
    if (!npc.alive) continue;
    npc.scheduleActivity = scheduleForRole(npc.role, hour, season);
  }
}
