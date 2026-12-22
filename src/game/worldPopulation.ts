import { TILE_SIZE } from './constants';
import { createRng } from './noise';
import type {
  CivilizationState,
  ElfCivilizationState,
  EmpireState,
  FactionId,
  GoblinDisposition,
  GoblinTribe,
  LivingWorldState,
  Season,
  SettlementNpcEntity,
  SettlementState,
  SmallKingdom,
  VillageState,
  WeatherType,
  WorldNpcActivity,
  WorldNpcPersonality,
  WorldNpcRole,
  WorldPopulationEvent,
  WorldPopulationState,
} from './types';
import { drawSingleNameLabel, ensureFixedEntityId, ensureFixedEntityName } from './npcIdentity';

export const WORLD_NPC_ROLE_LABELS: Record<WorldNpcRole, string> = {
  village_chief: 'Kepala Desa',
  emperor: 'Kaisar',
  monarch: 'Penguasa',
  royal: 'Keluarga Kerajaan',
  noble: 'Bangsawan',
  minister: 'Pejabat',
  official: 'Pejabat Kekaisaran',
  soldier: 'Prajurit',
  guard: 'Penjaga',
  farmer: 'Petani',
  hunter: 'Pemburu',
  merchant: 'Pedagang Umum',
  food_seller: 'Penjual Makanan',
  weaponsmith: 'Penjual Senjata',
  alchemist: 'Alkemis',
  wandering_trader: 'Pedagang Keliling',
  blacksmith: 'Pandai Besi',
  woodcutter: 'Penebang Kayu',
  fisherman: 'Nelayan',
  cook: 'Koki',
  artisan: 'Pengrajin',
  priest: 'Penjaga Kuil',
  adventurer: 'Petualang',
  citizen: 'Penduduk',
  child: 'Anak',
  elf_archer: 'Pemanah Elf',
  elf_mage: 'Penyihir Elf',
  elf_ranger: 'Penjaga Hutan Elf',
  goblin_trader: 'Pedagang Goblin',
  goblin_warrior: 'Prajurit Goblin',
  goblin_thief: 'Pencuri Goblin',
  goblin_chief: 'Pemimpin Goblin',
};

const SKINS = ['#f2cbb0', '#e3b08e', '#c98e67', '#a8704a', '#f6dac4'];
const HAIRS = ['#2e221b', '#4f3524', '#7d5636', '#a88346', '#211c1a', '#6e2e24', '#9aa0a6'];
const CITIZEN_TUNICS = ['#4a789c', '#5b8a4f', '#9c6a3e', '#82547d', '#49807c', '#9e5047', '#6c7585'];
const CHILD_TUNICS = ['#e88848', '#52b0d4', '#e0b846', '#83c464', '#d9729a'];

const ADULT_NAMES = [
  'Ardi', 'Sinta', 'Bima', 'Rani', 'Damian', 'Laras', 'Fajar', 'Tia',
  'Galih', 'Nadia', 'Raka', 'Mila', 'Hendra', 'Dewi', 'Tegar', 'Wulan',
  'Yusuf', 'Klara', 'Satria', 'Rima', 'Bagus', 'Elin', 'Nando', 'Sari',
  'Aldo', 'Vina', 'Kresna', 'Ayu', 'Jaka', 'Putri', 'Bram', 'Mira',
  'Reno', 'Lestari', 'Zidan', 'Tania', 'Hadi', 'Cinta', 'Rizal', 'Nisa',
];

const ELF_NAMES = ['Aelindra', 'Thalios', 'Syra', 'Faelen', 'Lyriel', 'Vaelor', 'Nyxa', 'Orinth', 'Calen', 'Selene'];
const GOBLIN_NAMES = ['Snag', 'Grit', 'Zog', 'Krik', 'Vex', 'Muck', 'Brug', 'Ratt', 'Skab', 'Trog'];

const CHILD_NAMES = [
  'Lili', 'Tino', 'Kiko', 'Alya', 'Riki', 'Maya', 'Dito', 'Nela',
  'Piko', 'Sasa', 'Bobi', 'Zara', 'Fiko', 'Ina', 'Tomi', 'Caca',
];

const ROLE_PALETTE: Record<WorldNpcRole, { tunic: string; accent: string }> = {
  village_chief: { tunic: '#7a2f32', accent: '#f0c858' },
  emperor: { tunic: '#9e1c24', accent: '#f7d560' },
  monarch: { tunic: '#324e8a', accent: '#f5d25c' },
  royal: { tunic: '#6b3275', accent: '#f0c858' },
  noble: { tunic: '#4b3b75', accent: '#e3be58' },
  minister: { tunic: '#2f5469', accent: '#d9c27c' },
  official: { tunic: '#2f4b6e', accent: '#e8c766' },
  soldier: { tunic: '#5d6b78', accent: '#b82522' },
  guard: { tunic: '#4f5d6b', accent: '#d43d39' },
  farmer: { tunic: '#6c8a48', accent: '#c9a653' },
  hunter: { tunic: '#3e5e3a', accent: '#8c6239' },
  merchant: { tunic: '#8f5d2a', accent: '#f0c24b' },
  food_seller: { tunic: '#c46c3b', accent: '#f5dca8' },
  weaponsmith: { tunic: '#4a3d3d', accent: '#d9a441' },
  alchemist: { tunic: '#4b3b6e', accent: '#7ce8c8' },
  wandering_trader: { tunic: '#7d4d2f', accent: '#5cc4b8' },
  blacksmith: { tunic: '#3d332d', accent: '#c96f38' },
  woodcutter: { tunic: '#5c462b', accent: '#6b9c49' },
  fisherman: { tunic: '#356b8a', accent: '#9fd4ed' },
  cook: { tunic: '#e8e2d5', accent: '#b8483c' },
  artisan: { tunic: '#73573f', accent: '#62b3a2' },
  priest: { tunic: '#2e4e7d', accent: '#f5d66b' },
  adventurer: { tunic: '#45613e', accent: '#b88446' },
  citizen: { tunic: '#56758f', accent: '#d6c39c' },
  child: { tunic: '#e88848', accent: '#ffe599' },
  elf_archer: { tunic: '#2f6e52', accent: '#d9c578' },
  elf_mage: { tunic: '#395a8f', accent: '#99ffe0' },
  elf_ranger: { tunic: '#365c3b', accent: '#a8d98b' },
  goblin_trader: { tunic: '#6e522e', accent: '#e3b24f' },
  goblin_warrior: { tunic: '#5e332e', accent: '#b84a3b' },
  goblin_thief: { tunic: '#36333d', accent: '#9b7ec4' },
  goblin_chief: { tunic: '#732626', accent: '#f0b84f' },
};

const ROLE_SPEECH: Record<WorldNpcRole, string[]> = {
  village_chief: ['Selamat datang di desa kami!', 'Jaga perdamaian warga kita.', 'Semoga panen tahun ini melimpah.'],
  emperor: ['Kekaisaran menjaga ketertiban dunia.', 'Pahlawan sejati selalu dihormati.', 'Stabilitas rakyat adalah utama.'],
  monarch: ['Kerajaan kami menyambut sahabat.', 'Perdagangan membuat negeri makmur.', 'Waspadai ancaman perbatasan.'],
  royal: ['Istana ramai hari ini.', 'Semoga rakyat hidup sejahtera.'],
  noble: ['Pajak dan perdagangan berjalan baik.', 'Kami membutuhkan dukunganmu.'],
  minister: ['Laporan provinsi sudah masuk.', 'Hukum harus ditegakkan adil.'],
  official: ['Daftar pajak provinsi diperiksa.', 'Pastikan karavan tercatat rapi.'],
  soldier: ['Formasi siaga! Semua aman.', 'Siap mempertahankan tembok kota.'],
  guard: ['Tetap waspada saat malam.', 'Obor gerbang harus selalu menyala!'],
  farmer: ['Tanahnya sedang subur!', 'Mari panen sebelum hujan turun.'],
  hunter: ['Jejak buruan terlihat dekat hutan.', 'Hati-hati saat kabut malam turun.'],
  merchant: ['Stok segar baru datang!', 'Harga bagus untuk sahabat lama.'],
  food_seller: ['Roti dan sup hangat tersedia!', 'Mampir dulu isi perutmu.'],
  weaponsmith: ['Pedang & perisai baja asli!', 'Perlengkapan kuat untuk petualang.'],
  alchemist: ['Ramuan herbal & alkimia segar.', 'Butuh penawar atau tonik?'],
  wandering_trader: ['Barang langka dari negeri jauh!', 'Karavan kami baru saja tiba.'],
  blacksmith: ['Besi terbaik ditempa di sini!', 'Tungku panas sejak fajar.'],
  woodcutter: ['Kayu ek hari ini sangat kuat.', 'Awas pohon tumbang!'],
  fisherman: ['Ikan di sungai lagi banyak.', 'Angin bagus untuk berlayar.'],
  cook: ['Sup hangat sudah matang!', 'Mampir dulu buat makan siang.'],
  artisan: ['Kerajinan tangan asli kota ini.', 'Pesanan pasar lagi padat.'],
  priest: ['Semoga cahaya bintang melindungimu.', 'Kuil selalu terbuka untuk berdoa.'],
  adventurer: ['Ada reruntuhan kuno di luar sana.', 'Dengar kabar soal makhluk gaib?'],
  citizen: ['Hari yang menyenangkan!', 'Sudah mampir ke pasar belum?', 'Cuacanya nyaman sekali.'],
  child: ['Ayo main kejar-kejaran!', 'Lihat ada petualang datang!', 'Kapan festival lagi?'],
  elf_archer: ['Hutan ini dalam lindungan kami.', 'Panahku tak pernah meleset.'],
  elf_mage: ['Sihir kuno mengalir di pepohonan.', 'Butuh kristal atau ramuan sihir?'],
  elf_ranger: ['Angin membawa kabar dari utara.', 'Tetap di jalur cahaya, pengelana.'],
  goblin_trader: ['Emas berkilau! Mau tukar barang?', 'Barang tambang murah hari ini!'],
  goblin_warrior: ['Jangan bikin ribut di benteng!', 'Tombakku tajam, awas!'],
  goblin_thief: ['Hehe... kantongmu berat juga ya.', 'Ssst, jangan bilang penjaga.'],
  goblin_chief: ['Siapa berani masuk wilayahku?', 'Hormati suku, kami bisa berdagang.'],
};

const DANGER_SPEECH = ['Lari! Ada monster!', 'Lindungi anak-anak!', 'Penjaga! Tolong!'];
const GUARD_DANGER_SPEECH = ['Serang musuh!', 'Tahan posisi!', 'Lindungi warga!'];

function pick<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function createEmptyWorldPopulationState(): WorldPopulationState {
  return {
    npcs: [],
    populatedSettlementIds: [],
    events: [],
    stats: {
      births: 0,
      deaths: 0,
      migrations: 0,
      refugees: 0,
      marriages: 0,
    },
    lastDayProcessed: 1,
    nextNpcSeq: 1,
  };
}

function makeNpc(
  pop: WorldPopulationState,
  opts: {
    name: string;
    role: WorldNpcRole;
    settlementId: string;
    settlementKind: SettlementNpcEntity['settlementKind'];
    faction: FactionId;
    centerTx: number;
    centerTy: number;
    homeDx: number;
    homeDy: number;
    workDx: number;
    workDy: number;
    familyId: string;
    age?: number;
    rng: () => number;
  }
): SettlementNpcEntity {
  const pal = ROLE_PALETTE[opts.role];
  const isChild = opts.role === 'child';
  const age =
    opts.age ??
    (isChild
      ? 6 + Math.floor(opts.rng() * 8)
      : opts.role === 'village_chief' || opts.role === 'emperor'
        ? 48 + Math.floor(opts.rng() * 14)
        : 20 + Math.floor(opts.rng() * 30));
  const lifeStage = isChild || age < 16 ? 'child' : age >= 60 ? 'elder' : 'adult';
  const workTx = opts.centerTx + opts.workDx;
  const workTy = opts.centerTy + opts.workDy;
  const wx = (workTx + 0.5 + (opts.rng() - 0.5) * 0.6) * TILE_SIZE;
  const wy = (workTy + 0.5 + (opts.rng() - 0.5) * 0.6) * TILE_SIZE;
  const isFighter = opts.role === 'guard' || opts.role === 'soldier' || opts.role === 'adventurer';
  const id = `wnpc_${pop.nextNpcSeq++}`;
  const personalities: WorldNpcPersonality[] = ['friendly', 'greedy', 'cautious', 'brave', 'lazy', 'curious'];
  const personality = pick(personalities, opts.rng);
  const isElf = opts.settlementKind === 'high_elf' || opts.settlementKind === 'dark_elf';
  const isGoblin = opts.settlementKind === 'goblin';

  return {
    id,
    name: opts.name,
    role: opts.role,
    settlementId: opts.settlementId,
    settlementKind: opts.settlementKind,
    faction: opts.faction,
    age,
    lifeStage,
    familyId: opts.familyId,
    homeTx: opts.centerTx + opts.homeDx,
    homeTy: opts.centerTy + opts.homeDy,
    workTx,
    workTy,
    x: wx,
    y: wy,
    targetX: wx,
    targetY: wy,
    facingLeft: opts.rng() > 0.5,
    animTime: opts.rng() * 10,
    activity: isFighter ? 'patrolling' : 'working',
    activityTimer: 1.5 + opts.rng() * 4,
    gold: isChild ? 0 : 40 + Math.floor(opts.rng() * 160),
    hp: isFighter ? 140 : isChild ? 45 : 85,
    maxHp: isFighter ? 140 : isChild ? 45 : 85,
    alive: true,
    skinColor: isGoblin
      ? '#6b944b'
      : opts.settlementKind === 'dark_elf'
        ? '#73688a'
        : opts.settlementKind === 'high_elf'
          ? '#f5ead6'
          : pick(SKINS, opts.rng),
    hairColor: isGoblin
      ? '#24291f'
      : isElf
        ? opts.settlementKind === 'dark_elf' ? '#d9d4eb' : '#f0e2a8'
        : opts.role === 'village_chief' ? '#b8bcc2' : pick(HAIRS, opts.rng),
    tunicColor:
      opts.role === 'citizen'
        ? pick(CITIZEN_TUNICS, opts.rng)
        : isChild
          ? pick(CHILD_TUNICS, opts.rng)
          : pal.tunic,
    accentColor: pal.accent,
    personality,
    carryingTorch: false,
    homeLampLit: false,
    lightingTask: null,
    friendship: isGoblin ? -10 : 12,
    memory: { timesTalked: 0, tradesDone: 0, helpedCount: 0, giftsReceived: 0 },
  };
}

function addPopulationEvent(pop: WorldPopulationState, ev: Omit<WorldPopulationEvent, 'id'>): void {
  pop.events.unshift({
    ...ev,
    id: `wpe_${ev.day}_${pop.events.length}_${Math.floor(Math.random() * 999)}`,
  });
  if (pop.events.length > 24) pop.events.length = 24;
}

/**
 * Populates a single distant human village with ALL core roles scaled by population size.
 */
function populateDistantVillage(pop: WorldPopulationState, s: SettlementState, seed: number): void {
  if (pop.populatedSettlementIds.includes(s.id)) return;
  if (s.specialty === 'goblin') return; // Goblin clan uses activeGoblins
  const rng = createRng(seed + s.mapTx * 31 + s.mapTy * 17 + s.id.length * 101);
  const cx = s.mapTx;
  const cy = s.mapTy;
  const famBase = `fam_${s.id}`;

  const roles: { role: WorldNpcRole; name?: string; hdx: number; hdy: number; wdx: number; wdy: number; fam: string }[] = [
    { role: 'village_chief', name: s.leader, hdx: 0, hdy: -2, wdx: 0, wdy: 0, fam: `${famBase}_1` },
    { role: 'guard', hdx: -3, hdy: 3, wdx: -2, wdy: 3, fam: `${famBase}_2` },
    { role: 'guard', hdx: 3, hdy: 3, wdx: 2, wdy: 3, fam: `${famBase}_3` },
    { role: 'farmer', hdx: -4, hdy: -1, wdx: -3, wdy: 0, fam: `${famBase}_1` },
    { role: 'merchant', hdx: -2, hdy: -1, wdx: -1, wdy: 1, fam: `${famBase}_4` },
    { role: 'food_seller', hdx: -1, hdy: -1, wdx: 1, wdy: 1, fam: `${famBase}_4` },
    { role: 'blacksmith', hdx: 3, hdy: -1, wdx: 2, wdy: 0, fam: `${famBase}_2` },
    { role: 'hunter', hdx: 4, hdy: 0, wdx: 4, wdy: -1, fam: `${famBase}_3` },
    { role: 'woodcutter', hdx: 4, hdy: 1, wdx: 3, wdy: 1, fam: `${famBase}_3` },
    { role: 'fisherman', hdx: -3, hdy: 2, wdx: -2, wdy: 2, fam: `${famBase}_4` },
    { role: 'alchemist', hdx: 2, hdy: 2, wdx: 2, wdy: 1, fam: `${famBase}_2` },
    { role: 'child', hdx: 1, hdy: 2, wdx: 0, wdy: 2, fam: `${famBase}_1` },
    { role: 'child', hdx: -2, hdy: -1, wdx: -1, wdy: 2, fam: `${famBase}_4` },
  ];

  // Larger villages receive extra farmers, citizens & families!
  if (s.population >= 13) {
    roles.push(
      { role: 'farmer', hdx: -4, hdy: 1, wdx: -4, wdy: 0, fam: `${famBase}_5` },
      { role: 'citizen', hdx: 2, hdy: -2, wdx: 1, wdy: 1, fam: `${famBase}_5` },
      { role: 'child', hdx: 2, hdy: -2, wdx: 2, wdy: 1, fam: `${famBase}_5` }
    );
  }

  for (let i = 0; i < roles.length; i++) {
    const r = roles[i];
    const name = r.name ?? (r.role === 'child' ? pick(CHILD_NAMES, rng) : pick(ADULT_NAMES, rng));
    pop.npcs.push(
      makeNpc(pop, {
        name,
        role: r.role,
        settlementId: s.id,
        settlementKind: 'village',
        faction: 'village',
        centerTx: cx,
        centerTy: cy,
        homeDx: r.hdx,
        homeDy: r.hdy,
        workDx: r.wdx,
        workDy: r.wdy,
        familyId: r.fam,
        rng,
      })
    );
  }
  pop.populatedSettlementIds.push(s.id);
}

/**
 * Adds supplementary Kepala Desa, Penebang Kayu, Penduduk & Anak-anak to Player Village Elaria
 * without altering or removing any existing saved village.villagers!
 */
function populatePlayerVillageExtras(pop: WorldPopulationState, village: VillageState, seed: number): void {
  const sid = 'player_elaria';
  if (pop.populatedSettlementIds.includes(sid)) return;
  const rng = createRng(seed + 4409);
  const cx = village.centerTx;
  const cy = village.centerTy;
  const extras: { role: WorldNpcRole; name: string; hdx: number; hdy: number; wdx: number; wdy: number; fam: string }[] = [
    { role: 'village_chief', name: 'Tetua Aldwin', hdx: 3, hdy: -2, wdx: 0, wdy: -1, fam: 'fam_elaria_chief' },
    { role: 'woodcutter', name: 'Joko Penebang', hdx: -4, hdy: 2, wdx: -5, wdy: 1, fam: 'fam_elaria_wood' },
    { role: 'hunter', name: 'Gara Pemburu', hdx: -5, hdy: -1, wdx: -6, wdy: -2, fam: 'fam_elaria_wood' },
    { role: 'alchemist', name: 'Sora Alkemis', hdx: 2, hdy: -3, wdx: 2, wdy: -1, fam: 'fam_elaria_chief' },
    { role: 'wandering_trader', name: 'Zain Keliling', hdx: -2, hdy: 2, wdx: -1, wdy: 2, fam: 'fam_elaria_civ' },
    { role: 'citizen', name: 'Warga Sinta', hdx: 2, hdy: 2, wdx: -2, wdy: 0, fam: 'fam_elaria_civ' },
    { role: 'child', name: 'Lili', hdx: 2, hdy: 2, wdx: 1, wdy: 0, fam: 'fam_elaria_civ' },
    { role: 'child', name: 'Tino', hdx: 3, hdy: -2, wdx: -1, wdy: 1, fam: 'fam_elaria_chief' },
  ];
  for (const e of extras) {
    pop.npcs.push(
      makeNpc(pop, {
        name: e.name,
        role: e.role,
        settlementId: sid,
        settlementKind: 'player_village',
        faction: 'village',
        centerTx: cx,
        centerTy: cy,
        homeDx: e.hdx,
        homeDy: e.hdy,
        workDx: e.wdx,
        workDy: e.wdy,
        familyId: e.fam,
        rng,
      })
    );
  }
  pop.populatedSettlementIds.push(sid);
}

/**
 * Populates the Imperial Capital (26 NPCs) & all 6 Imperial regional cities (12-15 NPCs each).
 */
function populateImperialLocations(pop: WorldPopulationState, empire: EmpireState, seed: number): void {
  for (let li = 0; li < empire.locations.length; li++) {
    const loc = empire.locations[li];
    if (pop.populatedSettlementIds.includes(loc.id)) continue;
    const rng = createRng(seed + loc.mapTx * 43 + loc.mapTy * 29 + li * 77);
    const cx = loc.mapTx;
    const cy = loc.mapTy;
    const fb = `fam_${loc.id}`;

    if (loc.kind === 'capital') {
      const capRoster: { role: WorldNpcRole; name: string; hdx: number; hdy: number; wdx: number; wdy: number; fam: string }[] = [
        // Government & Royalty
        { role: 'emperor', name: empire.politics.monarchName || 'Kaisar Alderic III', hdx: 0, hdy: -4, wdx: 0, wdy: -3, fam: `${fb}_royal` },
        { role: 'royal', name: empire.politics.heirName || 'Pangeran Julian', hdx: 1, hdy: -4, wdx: 1, wdy: -2, fam: `${fb}_royal` },
        { role: 'noble', name: 'Duke Malcor', hdx: 5, hdy: -4, wdx: 4, wdy: -3, fam: `${fb}_noble1` },
        { role: 'noble', name: 'Lady Helena', hdx: 7, hdy: -4, wdx: 5, wdy: -1, fam: `${fb}_noble2` },
        { role: 'minister', name: 'Gubernur Darius', hdx: -5, hdy: -4, wdx: -3, wdy: -3, fam: `${fb}_gov` },
        { role: 'minister', name: 'Hakim Aurelius', hdx: 5, hdy: -1, wdx: 3, wdy: 0, fam: `${fb}_gov` },
        { role: 'minister', name: 'Kolektor Midas', hdx: -5, hdy: -4, wdx: -1, wdy: 1, fam: `${fb}_gov` },
        // Military & Guards
        { role: 'soldier', name: 'Komandan Valeria', hdx: 5, hdy: 4, wdx: 3, wdy: 3, fam: `${fb}_mil` },
        { role: 'soldier', name: 'Prajurit Damar', hdx: 5, hdy: 4, wdx: 2, wdy: 4, fam: `${fb}_mil` },
        { role: 'soldier', name: 'Prajurit Arga', hdx: 6, hdy: 4, wdx: 0, wdy: 8, fam: `${fb}_mil` },
        { role: 'guard', name: 'Penjaga Gerbang Riko', hdx: 5, hdy: 5, wdx: -1, wdy: 9, fam: `${fb}_mil` },
        { role: 'guard', name: 'Penjaga Penjara Garen', hdx: 5, hdy: 8, wdx: 4, wdy: 7, fam: `${fb}_mil` },
        // Market & Crafts
        { role: 'merchant', name: 'Hendrik Koinmas', hdx: -4, hdy: -1, wdx: -5, wdy: 0, fam: `${fb}_merc1` },
        { role: 'wandering_trader', name: 'Zain Karavan', hdx: -6, hdy: -1, wdx: -4, wdy: 1, fam: `${fb}_merc2` },
        { role: 'weaponsmith', name: 'Rendra Senjata', hdx: -5, hdy: 2, wdx: -3, wdy: 0, fam: `${fb}_craft` },
        { role: 'food_seller', name: 'Bibi Sari', hdx: -3, hdy: 2, wdx: -4, wdy: 1, fam: `${fb}_merc1` },
        { role: 'alchemist', name: 'Tabib Elena', hdx: 2, hdy: 2, wdx: 2, wdy: 1, fam: `${fb}_shrine` },
        { role: 'blacksmith', name: 'Bram Besitua', hdx: -5, hdy: 3, wdx: -3, wdy: 1, fam: `${fb}_craft` },
        { role: 'artisan', name: 'Talia Perisai', hdx: -4, hdy: 3, wdx: -2, wdy: 0, fam: `${fb}_craft` },
        { role: 'cook', name: 'Koki Mirna', hdx: -3, hdy: 3, wdx: -4, wdy: 2, fam: `${fb}_merc1` },
        { role: 'farmer', name: 'Petani Darma', hdx: -7, hdy: 3, wdx: -5, wdy: 5, fam: `${fb}_civ1` },
        { role: 'hunter', name: 'Pemburu Tara', hdx: -6, hdy: 5, wdx: -4, wdy: 6, fam: `${fb}_adv` },
        { role: 'fisherman', name: 'Nelayan Oren', hdx: -6, hdy: 7, wdx: -5, wdy: 7, fam: `${fb}_civ2` },
        // Sanctuary (fictional worship) & Adventurers
        { role: 'priest', name: 'Pendeta Caelum', hdx: 2, hdy: 7, wdx: 2, wdy: 6, fam: `${fb}_shrine` },
        { role: 'adventurer', name: 'Kael Penjelajah', hdx: -2, hdy: 4, wdx: 0, wdy: 3, fam: `${fb}_adv` },
        { role: 'adventurer', name: 'Lyra Petualang', hdx: -2, hdy: 4, wdx: -1, wdy: 4, fam: `${fb}_adv` },
        // Citizens & Children
        { role: 'citizen', name: 'Warga Lestari', hdx: -7, hdy: 3, wdx: -1, wdy: 2, fam: `${fb}_civ1` },
        { role: 'citizen', name: 'Warga Raka', hdx: -4, hdy: 3, wdx: 1, wdy: 2, fam: `${fb}_civ2` },
        { role: 'child', name: 'Alya', hdx: -7, hdy: 3, wdx: 0, wdy: 2, fam: `${fb}_civ1` },
        { role: 'child', name: 'Dito', hdx: -4, hdy: 3, wdx: -2, wdy: 2, fam: `${fb}_civ2` },
      ];
      for (const r of capRoster) {
        pop.npcs.push(
          makeNpc(pop, {
            name: r.name,
            role: r.role,
            settlementId: loc.id,
            settlementKind: 'empire',
            faction: 'empire',
            centerTx: cx,
            centerTy: cy,
            homeDx: r.hdx,
            homeDy: r.hdy,
            workDx: r.wdx,
            workDy: r.wdy,
            familyId: r.fam,
            rng,
          })
        );
      }
    } else {
      // Regional Imperial Cities & Outposts (13 lively NPCs tailored to city role)
      const isFort = loc.kind === 'border_fortress';
      const isPort = loc.kind === 'coastal_port';
      const regRoles: WorldNpcRole[] = isFort
        ? ['minister', 'soldier', 'soldier', 'soldier', 'guard', 'guard', 'blacksmith', 'merchant', 'cook', 'adventurer', 'citizen', 'citizen', 'child']
        : isPort
          ? ['minister', 'guard', 'guard', 'soldier', 'merchant', 'merchant', 'fisherman', 'fisherman', 'artisan', 'cook', 'adventurer', 'citizen', 'child']
          : ['minister', 'noble', 'guard', 'soldier', 'merchant', 'artisan', 'farmer', 'farmer', 'blacksmith', 'cook', 'priest', 'citizen', 'citizen', 'child'];
      for (let i = 0; i < regRoles.length; i++) {
        const role = regRoles[i];
        const ang = (i / regRoles.length) * Math.PI * 2;
        const rad = 1.6 + (i % 3) * 1.1;
        const hdx = Math.round(Math.cos(ang) * (rad + 1));
        const hdy = Math.round(Math.sin(ang) * (rad + 1));
        const wdx = Math.round(Math.cos(ang + 0.5) * rad);
        const wdy = Math.round(Math.sin(ang + 0.5) * rad);
        pop.npcs.push(
          makeNpc(pop, {
            name: role === 'child' ? pick(CHILD_NAMES, rng) : pick(ADULT_NAMES, rng),
            role,
            settlementId: loc.id,
            settlementKind: 'empire',
            faction: 'empire',
            centerTx: cx,
            centerTy: cy,
            homeDx: hdx,
            homeDy: hdy,
            workDx: wdx,
            workDy: wdy,
            familyId: `${fb}_${i % 4}`,
            rng,
          })
        );
      }
    }
    pop.populatedSettlementIds.push(loc.id);
  }
}

/**
 * Populates Small Kingdoms (Crestfall & Silvervale).
 */
function populateSmallKingdoms(pop: WorldPopulationState, kingdoms: SmallKingdom[], seed: number): void {
  for (let ki = 0; ki < kingdoms.length; ki++) {
    const k = kingdoms[ki];
    if (pop.populatedSettlementIds.includes(k.id)) continue;
    const rng = createRng(seed + k.mapTx * 53 + k.mapTy * 19 + ki * 131);
    const roles: { role: WorldNpcRole; name?: string }[] = [
      { role: 'monarch', name: k.ruler },
      { role: 'noble' },
      { role: 'minister' },
      { role: 'guard' },
      { role: 'soldier' },
      { role: 'soldier' },
      { role: 'merchant' },
      { role: 'blacksmith' },
      { role: 'artisan' },
      { role: 'farmer' },
      { role: 'cook' },
      { role: 'priest' },
      { role: 'adventurer' },
      { role: 'citizen' },
      { role: 'child' },
    ];
    for (let i = 0; i < roles.length; i++) {
      const ang = (i / roles.length) * Math.PI * 2;
      const rad = 1.5 + (i % 3) * 1.1;
      const r = roles[i];
      pop.npcs.push(
        makeNpc(pop, {
          name: r.name ?? (r.role === 'child' ? pick(CHILD_NAMES, rng) : pick(ADULT_NAMES, rng)),
          role: r.role,
          settlementId: k.id,
          settlementKind: 'kingdom',
          faction: k.id === 'kingdom_crestfall' ? 'kingdom_crestfall' : 'kingdom_silvervale',
          centerTx: k.mapTx,
          centerTy: k.mapTy,
          homeDx: Math.round(Math.cos(ang) * (rad + 1)),
          homeDy: Math.round(Math.sin(ang) * (rad + 1)),
          workDx: Math.round(Math.cos(ang + 0.4) * rad),
          workDy: Math.round(Math.sin(ang + 0.4) * rad),
          familyId: `fam_${k.id}_${i % 4}`,
          rng,
        })
      );
    }
    pop.populatedSettlementIds.push(k.id);
  }
}

/**
 * Populates High Elf & Dark Elf settlements with leaders, archers, mages, rangers, traders, and citizens.
 */
function populateElfSettlements(pop: WorldPopulationState, elfCiv: ElfCivilizationState, seed: number): void {
  for (let i = 0; i < elfCiv.settlements.length; i++) {
    const s = elfCiv.settlements[i];
    if (pop.populatedSettlementIds.includes(s.id)) continue;
    const rng = createRng(seed + s.mapTx * 61 + s.mapTy * 23 + i * 97);
    const isDark = s.faction === 'dark_elf';
    const roles: { role: WorldNpcRole; name?: string; hdx: number; hdy: number; wdx: number; wdy: number }[] = [
      { role: 'monarch', name: s.leaderName, hdx: 0, hdy: -3, wdx: 0, wdy: -2 },
      { role: 'elf_archer', hdx: -3, hdy: 3, wdx: -2, wdy: 3 },
      { role: 'elf_archer', hdx: 3, hdy: 3, wdx: 2, wdy: 3 },
      { role: 'elf_mage', hdx: -2, hdy: -2, wdx: -1, wdy: 0 },
      { role: 'elf_ranger', hdx: 2, hdy: -2, wdx: 3, wdy: 0 },
      { role: 'merchant', hdx: -2, hdy: 2, wdx: -2, wdy: 2 },
      { role: 'alchemist', hdx: 3, hdy: 1, wdx: 2, wdy: 1 },
      { role: 'guard', hdx: 0, hdy: 4, wdx: 0, wdy: 4 },
      { role: 'citizen', hdx: -3, hdy: -1, wdx: -1, wdy: 1 },
    ];
    for (let ri = 0; ri < roles.length; ri++) {
      const r = roles[ri];
      const npc = makeNpc(pop, {
        name: r.name ?? pick(ELF_NAMES, rng),
        role: r.role,
        settlementId: s.id,
        settlementKind: isDark ? 'dark_elf' : 'high_elf',
        faction: s.faction,
        centerTx: s.mapTx,
        centerTy: s.mapTy,
        homeDx: r.hdx,
        homeDy: r.hdy,
        workDx: r.wdx,
        workDy: r.wdy,
        familyId: `fam_${s.id}_${ri % 3}`,
        rng,
      });
      pop.npcs.push(npc);
    }
    pop.populatedSettlementIds.push(s.id);
  }
}

/**
 * Populates Goblin Tribes with chiefs, traders, warriors, and thieves reflecting tribe disposition.
 */
function populateGoblinTribes(pop: WorldPopulationState, tribes: GoblinTribe[], seed: number): void {
  for (let i = 0; i < tribes.length; i++) {
    const t = tribes[i];
    if (pop.populatedSettlementIds.includes(t.id)) continue;
    const rng = createRng(seed + t.mapTx * 37 + t.mapTy * 41 + i * 59);
    const baseDisp: GoblinDisposition =
      t.relationScore >= 20 ? 'friendly' : t.relationScore <= -25 ? 'aggressive' : 'neutral';
    const roles: { role: WorldNpcRole; hdx: number; hdy: number; wdx: number; wdy: number; disp?: GoblinDisposition }[] = [
      { role: 'goblin_chief', hdx: 0, hdy: -2, wdx: 0, wdy: -1, disp: baseDisp },
      { role: 'goblin_trader', hdx: -2, hdy: 0, wdx: -2, wdy: 0, disp: baseDisp === 'aggressive' ? 'neutral' : 'friendly' },
      { role: 'goblin_warrior', hdx: -3, hdy: 3, wdx: -2, wdy: 3, disp: baseDisp },
      { role: 'goblin_warrior', hdx: 3, hdy: 3, wdx: 2, wdy: 3, disp: baseDisp },
      { role: 'goblin_thief', hdx: 3, hdy: -1, wdx: 2, wdy: 1, disp: 'neutral' },
      { role: 'woodcutter', hdx: -3, hdy: -2, wdx: -3, wdy: -1, disp: baseDisp === 'aggressive' ? 'neutral' : baseDisp },
    ];
    for (let ri = 0; ri < roles.length; ri++) {
      const r = roles[ri];
      const npc = makeNpc(pop, {
        name: pick(GOBLIN_NAMES, rng),
        role: r.role,
        settlementId: t.id,
        settlementKind: 'goblin',
        faction: 'goblin',
        centerTx: t.mapTx,
        centerTy: t.mapTy,
        homeDx: r.hdx,
        homeDy: r.hdy,
        workDx: r.wdx,
        workDy: r.wdy,
        familyId: `fam_${t.id}_${ri % 2}`,
        rng,
      });
      npc.disposition = r.disp ?? baseDisp;
      pop.npcs.push(npc);
    }
    pop.populatedSettlementIds.push(t.id);
  }
}

/**
 * Ensures EVERY settlement in the world (current save OR new game!) has a complete living NPC population.
 * Safe to call repeatedly — NEVER removes existing saved NPCs.
 */
export function ensureWorldPopulation(
  lw: LivingWorldState,
  village: VillageState,
  civ: CivilizationState,
  empire: EmpireState | undefined,
  seed: number,
  elfCiv?: ElfCivilizationState,
  goblinTribes?: GoblinTribe[]
): WorldPopulationState {
  if (!lw.worldPopulation) {
    lw.worldPopulation = createEmptyWorldPopulationState();
  }
  const pop = lw.worldPopulation;
  if (!Array.isArray(pop.npcs)) pop.npcs = [];
  if (!Array.isArray(pop.populatedSettlementIds)) pop.populatedSettlementIds = [];
  if (!Array.isArray(pop.events)) pop.events = [];
  if (!pop.stats) pop.stats = { births: 0, deaths: 0, migrations: 0, refugees: 0, marriages: 0 };

  populatePlayerVillageExtras(pop, village, seed);
  for (const s of civ.settlements) {
    populateDistantVillage(pop, s, seed);
  }
  if (empire) {
    populateImperialLocations(pop, empire, seed);
  }
  populateSmallKingdoms(pop, lw.kingdoms, seed);
  if (elfCiv) {
    populateElfSettlements(pop, elfCiv, seed);
  }
  if (goblinTribes && goblinTribes.length > 0) {
    populateGoblinTribes(pop, goblinTribes, seed);
  }

  // Deterministic identity migration for legacy saves: guarantees unique fixed ID & permanent name
  const seenIds = new Set<string>();
  let maxSeq = typeof pop.nextNpcSeq === 'number' && Number.isFinite(pop.nextNpcSeq) ? pop.nextNpcSeq : 1;
  for (let i = 0; i < pop.npcs.length; i++) {
    const npc = pop.npcs[i];
    if (!npc) continue;
    let sid = ensureFixedEntityId(npc.id, 'wnpc', `${npc.settlementId ?? 'w'}_${npc.role ?? 'citizen'}_${i}`);
    if (seenIds.has(sid)) {
      sid = `wnpc_${maxSeq++}`;
    }
    seenIds.add(sid);
    npc.id = sid;
    npc.name = ensureFixedEntityName(npc.name, sid, npc.role === 'child' ? 'child' : 'world_npc');
    if (sid.startsWith('wnpc_')) {
      const parsed = Number.parseInt(sid.slice(5), 10);
      if (Number.isFinite(parsed) && parsed >= maxSeq) maxSeq = parsed + 1;
    }
  }
  pop.nextNpcSeq = maxSeq;
  return pop;
}

/**
 * Returns the center tile coordinate for any settlement ID across the entire world.
 */
export function getSettlementAnchor(
  settlementId: string,
  village: VillageState,
  civ: CivilizationState,
  empire: EmpireState | undefined,
  lw: LivingWorldState,
  elfCiv?: ElfCivilizationState,
  goblinTribes?: GoblinTribe[]
): { tx: number; ty: number; name: string; radiusTiles: number } | null {
  if (settlementId === 'player_elaria') {
    return { tx: village.centerTx, ty: village.centerTy, name: 'Desa Elaria', radiusTiles: 6 };
  }
  const vs = civ.settlements.find((s) => s.id === settlementId);
  if (vs) return { tx: vs.mapTx, ty: vs.mapTy, name: vs.name, radiusTiles: 5 };
  const imp = empire?.locations.find((l) => l.id === settlementId);
  if (imp) {
    return {
      tx: imp.mapTx,
      ty: imp.mapTy,
      name: imp.name,
      radiusTiles: imp.kind === 'capital' ? 8 : 5,
    };
  }
  const kd = lw.kingdoms.find((k) => k.id === settlementId);
  if (kd) return { tx: kd.mapTx, ty: kd.mapTy, name: kd.name, radiusTiles: 5 };
  const elf = elfCiv?.settlements.find((e) => e.id === settlementId);
  if (elf) return { tx: elf.mapTx, ty: elf.mapTy, name: elf.name, radiusTiles: 6 };
  const gob = goblinTribes?.find((t) => t.id === settlementId);
  if (gob) return { tx: gob.mapTx, ty: gob.mapTy, name: gob.name, radiusTiles: 6 };
  return null;
}

/**
 * Two-Tier LOD Update:
 * - Only NPCs within `ACTIVE_RADIUS_PX` (960px) around the player run smooth AI movement, schedules,
 *   talking, sleeping, eating, praying, fleeing danger, and guard defense!
 * - Distant NPCs consume ZERO CPU per frame.
 */
// Reusable module-level state for zero-GC crowd simulation & caching
let _popThreatAccum = 0;
let _popStepCounter = 0;
let _popLastHour = -1;
let _anchorCacheRefreshTimer = 0;
let _popPerfActiveNpcs = 0;
let _popPerfCloseNpcs = 0;
let _popPerfMidNpcs = 0;
let _popPerfReplans = 0;
const _nearIndices: number[] = [];
const _anchorCache = new Map<string, { cxPx: number; cyPx: number; radPx: number }>();
const _speechWidthCache = new Map<string, number>();

export function getWorldPopulationPerfStats(): {
  activeNpcs: number;
  closeNpcs: number;
  midNpcs: number;
  replansPerTick: number;
} {
  return {
    activeNpcs: _popPerfActiveNpcs,
    closeNpcs: _popPerfCloseNpcs,
    midNpcs: _popPerfMidNpcs,
    replansPerTick: _popPerfReplans,
  };
}

export function stepWorldPopulation(
  pop: WorldPopulationState | undefined,
  dt: number,
  playerX: number,
  playerY: number,
  minute: number,
  threats: { x: number; y: number }[],
  village: VillageState,
  civ: CivilizationState,
  empire: EmpireState | undefined,
  lw: LivingWorldState,
  weather: WeatherType = 'clear',
  elfCiv?: ElfCivilizationState,
  goblinTribes?: GoblinTribe[],
  threatCountOverride?: number
): void {
  _popPerfActiveNpcs = 0;
  _popPerfCloseNpcs = 0;
  _popPerfMidNpcs = 0;
  _popPerfReplans = 0;
  if (!pop || pop.npcs.length === 0) return;

  // Hysteresis radii prevent rapid active/sleep thrashing on chunk/crowd boundaries
  const CLOSE_ENTER_SQ = 400 * 400;
  const CLOSE_EXIT_SQ = 475 * 475;
  const ACTIVE_ENTER_SQ = 920 * 920;
  const ACTIVE_EXIT_SQ = 1050 * 1050;
  const DANGER_SQ = 210 * 210;
  const threatLen = threatCountOverride ?? threats.length;
  const hour = Math.floor((((minute % 1440) + 1440) % 1440) / 60);
  const hourChanged = hour !== _popLastHour;
  if (hourChanged) _popLastHour = hour;

  const isNight = hour >= 20 || hour < 6;
  const isEvening = hour >= 16 && hour < 20;
  const isMorning = hour >= 6 && hour < 11;
  const isBadWeather = weather === 'rain' || weather === 'storm';
  const isMealHour = (hour >= 12 && hour < 13) || (hour >= 18 && hour < 19);
  const shouldLightNight = isNight || isEvening;

  _popStepCounter = (_popStepCounter + 1) & 0x3fffffff;
  _popThreatAccum += dt;
  const doThreatScan = _popThreatAccum >= 0.25 && threatLen > 0;
  if (_popThreatAccum >= 0.25) _popThreatAccum = 0;

  // Refresh anchor cache at most once per second (in-place mutation — zero GC!)
  _anchorCacheRefreshTimer -= dt;
  const refreshAnchors = _anchorCacheRefreshTimer <= 0 || _anchorCache.size === 0;
  if (refreshAnchors) {
    _anchorCacheRefreshTimer = 1.0;
    if (_anchorCache.size > 48) _anchorCache.clear();
  }
  let decisionBudget = 4; // Strict per-tick AI target budget to flatten spikes in dense crowds
  let replanBudget = 3; // Strict per-tick stuck-replan/pathfinding budget
  let closeSimCount = 0;
  const MAX_CLOSE_FULL_AI = 24;
  const mourningActive = (civ.npcHero?.mourningUntilDay ?? 0) > 0 && civ.npcHero?.lastMourningName;

  const getCachedAnchor = (settlementId: string, workTx: number, workTy: number) => {
    let cached = _anchorCache.get(settlementId);
    if (!cached || refreshAnchors) {
      const anchor = getSettlementAnchor(settlementId, village, civ, empire, lw, elfCiv, goblinTribes);
      const radPx = (anchor?.radiusTiles ?? 5) * TILE_SIZE * 0.72;
      const cxPx = ((anchor?.tx ?? workTx) + 0.5) * TILE_SIZE;
      const cyPx = ((anchor?.ty ?? workTy) + 0.5) * TILE_SIZE;
      if (cached) {
        cached.radPx = radPx;
        cached.cxPx = cxPx;
        cached.cyPx = cyPx;
      } else {
        cached = { radPx, cxPx, cyPx };
        _anchorCache.set(settlementId, cached);
      }
    }
    return cached;
  };

  for (let i = 0; i < pop.npcs.length; i++) {
    const npc = pop.npcs[i];
    if (!npc.alive) continue;
    const dxP = npc.x - playerX;
    const dyP = npc.y - playerY;
    const distSqP = dxP * dxP + dyP * dyP;
    const mot = getNpcMotion(npc);
    if (mot.lodCooldown > 0) mot.lodCooldown = Math.max(0, mot.lodCooldown - dt);

    // Hysteresis LOD tier transition with 0.65s cooldown to stop boundary thrashing
    let tier = mot.lodTier;
    if (mot.lodCooldown <= 0) {
      let nextTier: 1 | 2 | 3 = tier;
      if (tier === 3) {
        if (distSqP <= CLOSE_ENTER_SQ && closeSimCount < MAX_CLOSE_FULL_AI) nextTier = 1;
        else if (distSqP <= ACTIVE_ENTER_SQ) nextTier = 2;
      } else if (tier === 2) {
        if (distSqP <= CLOSE_ENTER_SQ && closeSimCount < MAX_CLOSE_FULL_AI) nextTier = 1;
        else if (distSqP >= ACTIVE_EXIT_SQ) nextTier = 3;
      } else {
        if (distSqP >= ACTIVE_EXIT_SQ) nextTier = 3;
        else if (distSqP >= CLOSE_EXIT_SQ) nextTier = 2;
      }
      if (nextTier !== tier) {
        tier = nextTier;
        mot.lodTier = nextTier;
        mot.lodCooldown = 0.65 + (i % 5) * 0.08;
        if (nextTier === 3) {
          mot.moving = false;
          mot.wantsMove = false;
          mot.stuckTimer = 0;
          npc.speechText = undefined;
          npc.speechTimer = 0;
        }
      }
    }

    // Tier 3: Far/offscreen NPCs sleep (only toggle lamp flag on hour boundary)
    if (tier === 3) {
      if (hourChanged) {
        const isRoadMerch = Boolean(npc.isRoadMerchant);
        const isGuardRole = npc.role === 'guard' || npc.role === 'soldier' || npc.role === 'adventurer' || npc.role === 'elf_archer' || npc.role === 'elf_ranger' || npc.role === 'goblin_warrior';
        npc.homeLampLit = shouldLightNight;
        npc.carryingTorch = shouldLightNight && (isGuardRole || isRoadMerch);
        if (isNight && !isGuardRole && !isRoadMerch) {
          npc.isIndoors = true;
          npc.activity = 'sleeping';
          npc.x = (npc.homeTx + 0.5) * TILE_SIZE;
          npc.y = (npc.homeTy + 0.5) * TILE_SIZE;
        } else if (!isNight && npc.isIndoors) {
          npc.isIndoors = false;
          npc.activity = 'working';
        }
      }
      continue;
    }

    const isClose = tier === 1 && closeSimCount < MAX_CLOSE_FULL_AI;
    if (isClose) {
      closeSimCount++;
      _popPerfCloseNpcs++;
    } else {
      _popPerfMidNpcs++;
    }
    _popPerfActiveNpcs++;

    // Tier 2: Mid-range NPCs update every 4th tick with zero threat/speech overhead
    if (!isClose) {
      if (npc.speechTimer && npc.speechTimer > 0) {
        npc.speechTimer -= dt;
        if (npc.speechTimer <= 0) npc.speechText = undefined;
      }
      if (hourChanged) {
        npc.homeLampLit = shouldLightNight;
        npc.carryingTorch = shouldLightNight && (
          npc.role === 'guard' || npc.role === 'soldier' || npc.role === 'adventurer' ||
          npc.role === 'wandering_trader' || npc.role === 'elf_archer' || npc.role === 'elf_ranger' || npc.role === 'goblin_warrior'
        );
      }
      if ((i + _popStepCounter) % 4 !== 0) continue;
      const stepDt = dt * 4;
      const mdx = npc.targetX - npc.x;
      const mdy = npc.targetY - npc.y;
      const mDistSq = mdx * mdx + mdy * mdy;
      if (mDistSq > 9) {
        const mDist = Math.sqrt(mDistSq);
        const step = Math.min(mDist, 36 * stepDt);
        npc.x += (mdx / mDist) * step;
        npc.y += (mdy / mDist) * step;
        npc.facingLeft = mdx < 0;
        npc.animTime += stepDt * 1.1;
      } else {
        npc.activityTimer -= stepDt;
        if (npc.activityTimer <= 0 && decisionBudget > 0) {
          decisionBudget--;
          _popPerfReplans++;
          const anchor = getCachedAnchor(npc.settlementId, npc.workTx, npc.workTy);
          const ang = Math.random() * Math.PI * 2;
          const dist = Math.random() * anchor.radPx * 0.85;
          npc.targetX = anchor.cxPx + Math.cos(ang) * dist;
          npc.targetY = anchor.cyPx + Math.sin(ang) * dist;
          npc.activityTimer = 5 + Math.random() * 5;
        }
      }
      continue;
    }

    // Tier 1: Close NPCs (< 420px, capped at MAX_CLOSE_FULL_AI) get full lively AI
    if (npc.speechTimer && npc.speechTimer > 0) {
      npc.speechTimer -= dt;
      if (npc.speechTimer <= 0) npc.speechText = undefined;
    }

    const isFighter =
      npc.role === 'guard' ||
      npc.role === 'soldier' ||
      npc.role === 'adventurer' ||
      npc.role === 'elf_archer' ||
      npc.role === 'elf_ranger' ||
      npc.role === 'goblin_warrior';
    const isNomad = npc.role === 'wandering_trader' || npc.role === 'adventurer';
    const isShopkeeper =
      npc.role === 'merchant' ||
      npc.role === 'food_seller' ||
      npc.role === 'weaponsmith' ||
      npc.role === 'blacksmith' ||
      npc.role === 'alchemist' ||
      npc.role === 'goblin_trader';

    // Update lighting flags only on hour change or when near home check needed every ~2s
    if (hourChanged || (_popStepCounter + i) % 60 === 0) {
      if (shouldLightNight) {
        if (isFighter || isNomad) {
          npc.carryingTorch = true;
          npc.lightingTask = 'light_torch';
          npc.homeLampLit = true;
        } else {
          const hdx = (npc.homeTx + 0.5) * TILE_SIZE - npc.x;
          const hdy = (npc.homeTy + 0.5) * TILE_SIZE - npc.y;
          const hDistSq = hdx * hdx + hdy * hdy;
          npc.carryingTorch = hDistSq > 400;
          npc.homeLampLit = hDistSq <= 784 || isNight;
          npc.lightingTask = npc.homeLampLit ? null : 'light_lamp';
        }
      } else {
        npc.carryingTorch = false;
        npc.homeLampLit = false;
        npc.lightingTask = null;
      }
    }

    // Throttled threat detection (runs every 0.2s instead of every frame!)
    if (doThreatScan) {
      let nearestThreat: { x: number; y: number } | null = null;
      let bestDSq = DANGER_SQ;
      for (let ti = 0; ti < threatLen; ti++) {
        const th = threats[ti];
        const tx = th.x - npc.x;
        const ty = th.y - npc.y;
        const dsq = tx * tx + ty * ty;
        if (dsq < bestDSq) {
          bestDSq = dsq;
          nearestThreat = th;
        }
      }

      if (nearestThreat) {
        if (isFighter || npc.personality === 'brave') {
          npc.activity = 'defending';
          npc.targetX = nearestThreat.x;
          npc.targetY = nearestThreat.y;
          if (!npc.speechText && Math.random() < 0.14) {
            npc.speechText = GUARD_DANGER_SPEECH[Math.floor(Math.random() * GUARD_DANGER_SPEECH.length)];
            npc.speechTimer = 2.4;
          }
        } else {
          npc.activity = 'fleeing';
          const fx = npc.x - nearestThreat.x;
          const fy = npc.y - nearestThreat.y;
          const fLen = Math.max(1, Math.sqrt(fx * fx + fy * fy));
          npc.targetX = npc.x + (fx / fLen) * 110;
          npc.targetY = npc.y + (fy / fLen) * 110;
          if (!npc.speechText && Math.random() < 0.18) {
            npc.speechText = DANGER_SPEECH[Math.floor(Math.random() * DANGER_SPEECH.length)];
            npc.speechTimer = 2.5;
          }
        }
      } else if (npc.activity === 'fleeing' || npc.activity === 'defending') {
        npc.activity = 'walking';
        npc.activityTimer = 0;
      }
    }

    if (npc.activity !== 'fleeing' && npc.activity !== 'defending') {
      if (npc.isRoadMerchant) {
        // Road merchants remain stationed at their roadside post (with torch at night!)
        const postX = (npc.homeTx + 0.5) * TILE_SIZE;
        const postY = (npc.homeTy + 0.5) * TILE_SIZE;
        npc.isIndoors = false;
        npc.carryingTorch = isNight;
        npc.targetX = postX;
        npc.targetY = postY;
        const pdx = postX - npc.x;
        const pdy = postY - npc.y;
        if (pdx * pdx + pdy * pdy > 20 * 20) {
          npc.activity = 'walking';
        } else {
          npc.activity = 'trading';
          if (Math.hypot(playerX - npc.x, playerY - npc.y) <= 92) {
            npc.facingLeft = playerX < npc.x;
          }
        }
      } else if ((isNight || (isBadWeather && !isFighter)) && !isFighter && !isNomad) {
        const homeX = (npc.homeTx + 0.5) * TILE_SIZE;
        const homeY = (npc.homeTy + 0.5) * TILE_SIZE;
        npc.targetX = homeX;
        npc.targetY = homeY;
        const hdx = homeX - npc.x;
        const hdy = homeY - npc.y;
        const homeDistSq = hdx * hdx + hdy * hdy;
        if (isNight && (npc.isIndoors || homeDistSq <= 24 * 24)) {
          npc.x = homeX;
          npc.y = homeY;
          npc.activity = 'sleeping';
          npc.isIndoors = true;
          mot.nightWalkTimer = 0;
          mot.stuckTimer = 0;
          mot.moving = false;
          mot.wantsMove = false;
          continue;
        }
        if (isNight) {
          mot.nightWalkTimer += dt;
          if (mot.nightWalkTimer >= 9 || mot.stuckTimer >= 1.6) {
            npc.x = homeX;
            npc.y = homeY;
            npc.activity = 'sleeping';
            npc.isIndoors = true;
            mot.nightWalkTimer = 0;
            mot.stuckTimer = 0;
            mot.moving = false;
            mot.wantsMove = false;
            continue;
          }
          npc.activity = 'walking';
        } else {
          npc.activity = homeDistSq < 256 ? 'resting' : 'walking';
        }
      } else {
        if (npc.isIndoors) {
          npc.isIndoors = false;
          mot.nightWalkTimer = 0;
          mot.stuckTimer = 0;
          npc.activity = 'working';
          npc.activityTimer = 0;
        }
        npc.activityTimer -= dt;
        if (npc.activityTimer <= 0 && decisionBudget > 0) {
          decisionBudget--;
          _popPerfReplans++;
          const anchor = getCachedAnchor(npc.settlementId, npc.workTx, npc.workTy);
          const radPx = anchor.radPx;
          const cxPx = anchor.cxPx;
          const cyPx = anchor.cyPx;
          const roll = Math.random();

          if (isFighter) {
            npc.activity = isNight ? 'lighting' : 'patrolling';
            const ang = Math.random() * Math.PI * 2;
            const dist = radPx * (0.68 + Math.random() * 0.35);
            npc.targetX = cxPx + Math.cos(ang) * dist;
            npc.targetY = cyPx + Math.sin(ang) * dist;
            npc.activityTimer = 4 + Math.random() * 4;
          } else if (isEvening) {
            if (roll < 0.55 || npc.personality === 'cautious' || npc.personality === 'lazy') {
              npc.activity = 'lighting';
              npc.targetX = (npc.homeTx + 0.5) * TILE_SIZE;
              npc.targetY = (npc.homeTy + 0.5) * TILE_SIZE;
            } else {
              npc.activity = 'socializing';
              npc.targetX = cxPx + (Math.random() - 0.5) * radPx * 0.55;
              npc.targetY = cyPx + (Math.random() - 0.5) * radPx * 0.55;
            }
            npc.activityTimer = 4.5 + Math.random() * 4;
          } else if (isMealHour && roll < 0.45) {
            npc.activity = 'eating';
            npc.targetX = (npc.homeTx + 0.5) * TILE_SIZE;
            npc.targetY = (npc.homeTy + 0.5) * TILE_SIZE;
            npc.activityTimer = 4 + Math.random() * 4;
          } else if (npc.role === 'child') {
            npc.activity = 'socializing';
            npc.targetX = cxPx + (Math.random() - 0.5) * radPx * 0.7;
            npc.targetY = cyPx + (Math.random() - 0.5) * radPx * 0.7;
            npc.activityTimer = 2.6 + Math.random() * 2.5;
          } else if (npc.role === 'priest' || (roll < 0.1 && npc.settlementId === 'emp_capital')) {
            npc.activity = 'praying';
            npc.targetX = cxPx + 2.35 * TILE_SIZE + (Math.random() - 0.5) * 32;
            npc.targetY = cyPx + 7.2 * TILE_SIZE;
            npc.activityTimer = 5 + Math.random() * 4;
          } else if (isMorning || (isShopkeeper && roll < 0.65) || roll < 0.48) {
            npc.activity = isShopkeeper ? 'trading' : npc.role === 'hunter' || npc.role === 'woodcutter' ? 'gathering' : 'working';
            npc.targetX = (npc.workTx + 0.5 + (Math.random() - 0.5) * 1.4) * TILE_SIZE;
            npc.targetY = (npc.workTy + 0.5 + (Math.random() - 0.5) * 1.4) * TILE_SIZE;
            npc.activityTimer = 4 + Math.random() * 5;
          } else if (roll < 0.74) {
            npc.activity = isNomad ? 'traveling' : 'walking';
            const ang = Math.random() * Math.PI * 2;
            const dist = Math.random() * radPx;
            npc.targetX = cxPx + Math.cos(ang) * dist;
            npc.targetY = cyPx + Math.sin(ang) * dist;
            npc.activityTimer = 3.5 + Math.random() * 4;
          } else {
            npc.activity = 'socializing';
            npc.targetX = cxPx + (Math.random() - 0.5) * radPx * 0.6;
            npc.targetY = cyPx + (Math.random() - 0.5) * radPx * 0.6;
            npc.activityTimer = 3 + Math.random() * 3.5;
            if (!npc.speechText && Math.random() < 0.5) {
              if (mourningActive && Math.random() < 0.45) {
                npc.speechText = `Damailah ${civ.npcHero!.lastMourningName}...`;
                npc.speechTimer = 3.4;
              } else if (civ.imperialHero?.status === 'recognized' && Math.random() < 0.3 && distSqP < 120 * 120) {
                npc.speechText = 'Salam, Pahlawan Kekaisaran!';
                npc.speechTimer = 3.2;
              } else {
                const lines = ROLE_SPEECH[npc.role];
                npc.speechText = lines[Math.floor(Math.random() * lines.length)];
                npc.speechTimer = 3.2;
              }
            }
          }
        }
      }
    }

    // Smooth movement toward target with stuck/yield tracking
    const mdx = npc.targetX - npc.x;
    const mdy = npc.targetY - npc.y;
    const mDistSq = mdx * mdx + mdy * mdy;
    mot.prevX = npc.x;
    mot.prevY = npc.y;
    mot.wantsMove = mDistSq > 12 && !(mot.yieldTimer > 0);
    if (mot.yieldTimer > 0) {
      mot.yieldTimer = Math.max(0, mot.yieldTimer - dt);
    }
    if (mot.wantsMove) {
      const mDist = Math.sqrt(mDistSq);
      const speed =
        npc.activity === 'fleeing'
          ? 76
          : npc.activity === 'defending'
            ? 64
            : npc.role === 'child'
              ? 46
              : 38;
      const step = Math.min(mDist, speed * dt);
      npc.x += (mdx / mDist) * step;
      npc.y += (mdy / mDist) * step;
      npc.facingLeft = mdx < 0;
    } else if (mDistSq <= 9 && npc.activity === 'walking') {
      npc.activity = 'resting';
    }
  }

  // Pooled separation steering for active close NPCs only (capped at 32 to avoid O(N^2) crowd spikes)
  const MIN_SEP = 20;
  const MIN_SEP_SQ = MIN_SEP * MIN_SEP;
  const SEP_ACTIVE_SQ = 520 * 520;
  const MAX_PUSH = Math.max(1.0, 36 * dt);
  const MAX_SEP_COUNT = 32;
  _nearIndices.length = 0;
  for (let i = 0; i < pop.npcs.length; i++) {
    const n = pop.npcs[i];
    if (!n.alive || n.isIndoors) continue;
    const dxp = n.x - playerX;
    const dyp = n.y - playerY;
    if (dxp * dxp + dyp * dyp <= SEP_ACTIVE_SQ) {
      _nearIndices.push(i);
      if (_nearIndices.length >= MAX_SEP_COUNT) break;
    }
  }
  const nearLen = _nearIndices.length;
  for (let ii = 0; ii < nearLen; ii++) {
    const a = pop.npcs[_nearIndices[ii]];
    const ma = getNpcMotion(a);
    for (let jj = ii + 1; jj < nearLen; jj++) {
      const b = pop.npcs[_nearIndices[jj]];
      let sx = a.x - b.x;
      let sy = a.y - b.y;
      let dSq = sx * sx + sy * sy;
      if (dSq >= MIN_SEP_SQ) continue;
      if (dSq < 0.01) {
        const ang = ii * 2.39996 + jj * 1.17;
        sx = Math.cos(ang);
        sy = Math.sin(ang);
        dSq = 1;
      }
      const mb = getNpcMotion(b);
      const yieldScale = ma.yieldTimer > 0 || mb.yieldTimer > 0 ? 0.35 : 0.7;
      const d = Math.sqrt(dSq);
      const push = Math.min(MAX_PUSH, (MIN_SEP - d) * 0.4) * yieldScale;
      const nx = (sx / d) * push;
      const ny = (sy / d) * push;
      a.x += nx;
      a.y += ny;
      b.x -= nx;
      b.y -= ny;
    }
  }

  // Post-separation net displacement check with squared math & capped replanning budget
  const moveMin = Math.max(0.08, 7.5 * dt);
  const moveMinSq = moveMin * moveMin;
  for (let ii = 0; ii < nearLen; ii++) {
    const npc = pop.npcs[_nearIndices[ii]];
    const mot = getNpcMotion(npc);
    const dxM = npc.x - mot.prevX;
    const dyM = npc.y - mot.prevY;
    const movedSq = dxM * dxM + dyM * dyM;
    if (mot.wantsMove && movedSq < moveMinSq) {
      mot.stuckTimer += dt;
      if (mot.stuckTimer >= 0.22) mot.moving = false;
      if (mot.stuckTimer >= 0.72 && replanBudget > 0) {
        replanBudget--;
        _popPerfReplans++;
        mot.stuckTimer = 0;
        if (Math.random() < 0.55) {
          mot.yieldTimer = 1.0 + Math.random() * 0.9;
        } else {
          const ang = Math.atan2(npc.targetY - npc.y, npc.targetX - npc.x) + (Math.random() < 0.5 ? 1.35 : -1.35);
          const step = 24 + Math.random() * 20;
          npc.targetX = npc.x + Math.cos(ang) * step;
          npc.targetY = npc.y + Math.sin(ang) * step;
          npc.activityTimer = Math.max(npc.activityTimer, 1.5);
        }
      }
    } else if (mot.wantsMove && movedSq >= moveMinSq) {
      mot.moving = true;
      mot.stuckTimer = Math.max(0, mot.stuckTimer - dt * 1.6);
      npc.animTime += dt * (npc.activity === 'fleeing' ? 2.1 : 1.15);
    } else {
      mot.moving = false;
      mot.stuckTimer = 0;
    }
  }
}

interface SettlementNpcMotionState {
  prevX: number;
  prevY: number;
  stuckTimer: number;
  nightWalkTimer: number;
  yieldTimer: number;
  wantsMove: boolean;
  moving: boolean;
  lodTier: 1 | 2 | 3;
  lodCooldown: number;
  cachedLabel: string;
  cachedLabelName: string;
  cachedLabelRole: string;
}

const _npcMotionMap = new WeakMap<SettlementNpcEntity, SettlementNpcMotionState>();

function getNpcMotion(npc: SettlementNpcEntity): SettlementNpcMotionState {
  let m = _npcMotionMap.get(npc);
  if (!m) {
    m = {
      prevX: npc.x,
      prevY: npc.y,
      stuckTimer: 0,
      nightWalkTimer: 0,
      yieldTimer: 0,
      wantsMove: false,
      moving: false,
      lodTier: 3,
      lodCooldown: 0,
      cachedLabel: '',
      cachedLabelName: '',
      cachedLabelRole: '',
    };
    _npcMotionMap.set(npc, m);
  }
  return m;
}

export function isSettlementNpcActuallyMoving(npc: SettlementNpcEntity): boolean {
  const m = _npcMotionMap.get(npc);
  return m ? m.moving : false;
}

/**
 * Lightweight daily dynamic lifecycle simulation across ALL settlements (runs once per day!):
 * - Aging & child growth into adult citizens
 * - Births & new families (strictly bounded so populations grow naturally without lag)
 * - Natural elder deaths
 * - Inter-settlement migration (NPCs move to real destinations!)
 * - Refugees fleeing settlements under war/raid
 * - Inter-village trade & diplomacy chronicle notices
 */
export function advanceWorldPopulationDay(
  pop: WorldPopulationState,
  day: number,
  village: VillageState,
  civ: CivilizationState,
  empire: EmpireState | undefined,
  lw: LivingWorldState
): { notices: string[] } {
  const notices: string[] = [];
  if (day <= pop.lastDayProcessed) return { notices };
  pop.lastDayProcessed = day;
  const rng = createRng(day * 197 + pop.npcs.length * 37);

  // 1. Aging (1 year every 16 game days) & child growth into adults
  if (day % 16 === 0) {
    for (const npc of pop.npcs) {
      if (!npc.alive) continue;
      npc.age += 1;
      if (npc.lifeStage === 'child' && npc.age >= 16) {
        npc.lifeStage = 'adult';
        npc.role = rng() < 0.5 ? 'farmer' : 'citizen';
        npc.tunicColor = pick(CITIZEN_TUNICS, rng);
        npc.maxHp = 85;
        npc.hp = 85;
        addPopulationEvent(pop, {
          day,
          kind: 'growth',
          title: `${npc.name} Tumbuh Dewasa`,
          detail: `Kini bekerja sebagai ${WORLD_NPC_ROLE_LABELS[npc.role]}.`,
          settlementId: npc.settlementId,
        });
      } else if (npc.age >= 60 && npc.lifeStage === 'adult') {
        npc.lifeStage = 'elder';
      } else if (npc.age >= 82 && rng() < 0.12) {
        npc.alive = false;
        pop.stats.deaths += 1;
        addPopulationEvent(pop, {
          day,
          kind: 'death',
          title: `${npc.name} Wafat`,
          detail: `Meninggal dengan tenang di usia ${npc.age} tahun.`,
          settlementId: npc.settlementId,
        });
      }
    }
  }

  // 2. Bounded births in prosperous settlements (cap total alive NPCs at 210 for rock-solid FPS)
  const aliveCount = pop.npcs.filter((n) => n.alive).length;
  if (aliveCount < 210 && day % 5 === 0) {
    const candidates = civ.settlements.filter((s) => s.specialty !== 'goblin' && s.prosperity >= 45);
    if (candidates.length > 0 && rng() < 0.65) {
      const target = pick(candidates, rng);
      const adults = pop.npcs.filter(
        (n) => n.alive && n.settlementId === target.id && n.lifeStage === 'adult'
      );
      const pA = adults.length > 0 ? pick(adults, rng) : undefined;
      const pB = adults.length > 1 ? adults.find((x) => x.id !== pA?.id) : undefined;
      const familyId = pA?.familyId ?? `fam_${target.id}_new_${day}`;
      if (pA && pB && pA.familyId !== pB.familyId) {
        pB.familyId = familyId;
        pop.stats.marriages += 1;
        addPopulationEvent(pop, {
          day,
          kind: 'diplomacy',
          title: `Pernikahan di ${target.name}`,
          detail: `${pA.name} dan ${pB.name} berpasangan dan membangun keluarga baru.`,
          settlementId: target.id,
        });
      }
      const child = makeNpc(pop, {
        name: pick(CHILD_NAMES, rng),
        role: 'child',
        settlementId: target.id,
        settlementKind: 'village',
        faction: 'village',
        centerTx: target.mapTx,
        centerTy: target.mapTy,
        homeDx: Math.round((rng() - 0.5) * 5),
        homeDy: Math.round((rng() - 0.5) * 4),
        workDx: Math.round((rng() - 0.5) * 3),
        workDy: Math.round((rng() - 0.5) * 3),
        familyId,
        age: 1,
        rng,
      });
      pop.npcs.push(child);
      target.population += 1;
      pop.stats.births += 1;
      addPopulationEvent(pop, {
        day,
        kind: 'birth',
        title: `Kelahiran di ${target.name}`,
        detail: pA && pB
          ? `Anak bernama ${child.name} lahir dari ${pA.name} & ${pB.name}.`
          : `Bayi bernama ${child.name} lahir dan bergabung dalam keluarga warga.`,
        settlementId: target.id,
      });
    }
  }

  // 3. Inter-settlement migration (NPC moves to a REAL new settlement destination)
  if (day % 4 === 0 && rng() < 0.55) {
    const movers = pop.npcs.filter(
      (n) => n.alive && n.lifeStage === 'adult' && (n.role === 'citizen' || n.role === 'merchant' || n.role === 'adventurer')
    );
    const targets = [
      ...civ.settlements.filter((s) => s.specialty !== 'goblin').map((s) => ({ id: s.id, name: s.name, tx: s.mapTx, ty: s.mapTy, kind: 'village' as const })),
      ...(empire ? empire.locations.map((l) => ({ id: l.id, name: l.name, tx: l.mapTx, ty: l.mapTy, kind: 'empire' as const })) : []),
    ];
    if (movers.length > 0 && targets.length > 1) {
      const m = pick(movers, rng);
      const dest = pick(targets.filter((t) => t.id !== m.settlementId), rng);
      if (dest) {
        const fromId = m.settlementId;
        m.destinationSettlementId = dest.id;
        m.settlementId = dest.id;
        m.settlementKind = dest.kind;
        m.homeTx = dest.tx + Math.round((rng() - 0.5) * 4);
        m.homeTy = dest.ty + Math.round((rng() - 0.5) * 4);
        m.workTx = dest.tx + Math.round((rng() - 0.5) * 3);
        m.workTy = dest.ty + Math.round((rng() - 0.5) * 3);
        m.x = (m.workTx + 0.5) * TILE_SIZE;
        m.y = (m.workTy + 0.5) * TILE_SIZE;
        m.targetX = m.x;
        m.targetY = m.y;
        pop.stats.migrations += 1;
        addPopulationEvent(pop, {
          day,
          kind: 'migration',
          title: `Perpindahan: ${m.name}`,
          detail: `${m.name} (${WORLD_NPC_ROLE_LABELS[m.role]}) pindah dari ${fromId} menuju ${dest.name}.`,
          settlementId: dest.id,
        });
      }
    }
  }

  // 4. Refugee movement if Empire has active war or Elaria village is under raid
  if ((empire && empire.politics.activeWars.length > 0) || village.raidActive) {
    const safeTarget = civ.settlements.find((s) => s.specialty !== 'goblin' && s.diplomacy !== 'at_war');
    const fleeingPool = pop.npcs.filter((n) => n.alive && n.role === 'citizen' && !n.isRefugee);
    if (safeTarget && fleeingPool.length > 0 && rng() < 0.35) {
      const ref = pick(fleeingPool, rng);
      ref.isRefugee = true;
      ref.settlementId = safeTarget.id;
      ref.homeTx = safeTarget.mapTx + Math.round((rng() - 0.5) * 3);
      ref.homeTy = safeTarget.mapTy + Math.round((rng() - 0.5) * 3);
      ref.x = (ref.homeTx + 0.5) * TILE_SIZE;
      ref.y = (ref.homeTy + 0.5) * TILE_SIZE;
      pop.stats.refugees += 1;
      addPopulationEvent(pop, {
        day,
        kind: 'refugee',
        title: `Pengungsi: ${ref.name}`,
        detail: `Mengungsi ke ${safeTarget.name} menghindari konflik bersenjata.`,
        settlementId: safeTarget.id,
      });
      notices.push(`${ref.name} mengungsi ke ${safeTarget.name} akibat konflik!`);
    }
  }

  // 5. Inter-village trade event pulse
  if (day % 3 === 0) {
    const humanVillages = civ.settlements.filter((s) => s.specialty !== 'goblin');
    if (humanVillages.length >= 2) {
      const a = pick(humanVillages, rng);
      const b = pick(humanVillages.filter((s) => s.id !== a.id), rng);
      a.gold += 14;
      b.gold += 12;
      a.prosperity = Math.min(100, a.prosperity + 1);
      addPopulationEvent(pop, {
        day,
        kind: 'trade',
        title: `Perdagangan ${a.name} ↔ ${b.name}`,
        detail: `Rombongan pedagang bertukar komoditas & memperkuat hubungan ekonomi.`,
        settlementId: a.id,
      });
    }
  }

  return { notices };
}

/**
 * Draws charming pixel-art buildings for distant human villages & small kingdoms so NO settlement
 * ever looks like an empty field on the map!
 */
export function drawDistantSettlementBuildings(
  ctx: CanvasRenderingContext2D,
  name: string,
  centerTx: number,
  centerTy: number,
  kind: 'village' | 'kingdom',
  isNight: boolean,
  isWinter: boolean,
  accentRoof = '#8f4733'
): void {
  const cx = Math.round((centerTx + 0.5) * TILE_SIZE);
  const cy = Math.round((centerTy + 0.5) * TILE_SIZE);
  const lit = isNight;

  // Cobblestone plaza / crossroads
  ctx.fillStyle = isWinter ? 'rgba(205, 220, 232, 0.55)' : 'rgba(178, 160, 128, 0.65)';
  ctx.fillRect(cx - 108, cy - 16, 216, 32);
  ctx.fillRect(cx - 18, cy - 78, 36, 156);

  const drawHouse = (hx: number, hy: number, w: number, h: number, roof: string, label?: string) => {
    // Shadow
    ctx.fillStyle = 'rgba(16, 12, 8, 0.25)';
    ctx.fillRect(hx - w / 2 - 2, hy - 3, w + 4, 7);
    // Wall
    ctx.fillStyle = '#332419';
    ctx.fillRect(hx - w / 2, hy - h, w, h);
    ctx.fillStyle = '#d9ccb2';
    ctx.fillRect(hx - w / 2 + 2, hy - h + 2, w - 4, h - 4);
    // Pitched Roof
    ctx.fillStyle = '#241812';
    ctx.fillRect(hx - w / 2 - 4, hy - h - 18, w + 8, 20);
    ctx.fillStyle = roof;
    ctx.fillRect(hx - w / 2 - 2, hy - h - 16, w + 4, 16);
    if (isWinter) {
      ctx.fillStyle = 'rgba(240, 248, 255, 0.85)';
      ctx.fillRect(hx - w / 2 - 2, hy - h - 16, w + 4, 6);
    }
    // Door
    ctx.fillStyle = '#5c381f';
    ctx.fillRect(hx - 6, hy - 18, 12, 16);
    // Windows
    ctx.fillStyle = lit ? '#ffdf78' : '#4a6b8a';
    ctx.fillRect(hx - w / 2 + 6, hy - h + 10, 8, 8);
    ctx.fillRect(hx + w / 2 - 14, hy - h + 10, 8, 8);
    if (label) {
      ctx.font = 'bold 6px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#140f0a';
      ctx.fillText(label, hx + 1, hy - h - 22);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(label, hx, hy - h - 23);
    }
  };

  // Main Hall / Keep
  if (kind === 'kingdom') {
    drawHouse(cx, cy - 68, 88, 42, '#2d4b82', name);
    drawHouse(cx - 88, cy - 28, 56, 32, '#4a668c', 'Barak');
    drawHouse(cx + 88, cy - 28, 56, 32, '#7d3a3a', 'Balai');
    drawHouse(cx - 82, cy + 58, 52, 30, '#6e4e35');
    drawHouse(cx + 82, cy + 58, 52, 30, '#6e4e35');
  } else {
    drawHouse(cx, cy - 58, 66, 34, accentRoof, name);
    drawHouse(cx - 82, cy - 18, 48, 28, '#7a5233');
    drawHouse(cx + 82, cy - 18, 48, 28, '#5f7344');
    drawHouse(cx - 72, cy + 56, 46, 26, '#875736');
    drawHouse(cx + 72, cy + 56, 46, 26, '#7a5233');
  }

  // Central Well / Shrine Plaza
  ctx.fillStyle = '#6c757d';
  ctx.fillRect(cx - 12, cy - 10, 24, 18);
  ctx.fillStyle = '#4895ef';
  ctx.fillRect(cx - 8, cy - 6, 16, 10);
  ctx.fillStyle = '#5c3c22';
  ctx.fillRect(cx - 11, cy - 22, 2, 16);
  ctx.fillRect(cx + 9, cy - 22, 2, 16);
  ctx.fillStyle = accentRoof;
  ctx.fillRect(cx - 14, cy - 26, 28, 5);

  // Market stall awning
  ctx.fillStyle = '#694524';
  ctx.fillRect(cx - 46, cy + 16, 32, 10);
  ctx.fillStyle = '#c43e3b';
  ctx.fillRect(cx - 48, cy + 4, 36, 7);
  ctx.fillStyle = '#f5e6c8';
  ctx.fillRect(cx - 42, cy + 4, 6, 7);
  ctx.fillRect(cx - 28, cy + 4, 6, 7);
}

/**
 * Renders a crisp, role-distinct pixel-art NPC sprite with winter scarf, sleep Zzz, name badge on hover/proximity,
 * and lively speech bubbles when chatting or reacting to danger!
 */
export function formatNpcOverheadLabel(name: string, roleLabel: string): string {
  const cleanName = name.trim();
  const cleanRole = roleLabel.trim();
  if (!cleanRole) return cleanName;
  const nLow = cleanName.toLowerCase();
  const rLow = cleanRole.toLowerCase();
  // Prevent duplicates like "Sora Alkemis (Alkemis)" or "Penjaga Gerbang Riko (Penjaga)"
  if (nLow.includes(rLow)) return cleanName;
  return `${cleanName} · ${cleanRole}`;
}

export function drawSettlementNpcSprite(
  ctx: CanvasRenderingContext2D,
  npc: SettlementNpcEntity,
  screenX: number,
  screenY: number,
  animTime: number,
  isWinter: boolean,
  showLabel: boolean,
  distLod: 0 | 1 = 0,
  labelOffsetY = 0,
  season?: 'Spring' | 'Summer' | 'Autumn' | 'Winter'
): void {
  const x = Math.round(screenX);
  const y = Math.round(screenY);
  const isChild = npc.role === 'child' || npc.lifeStage === 'child';
  const moving = isSettlementNpcActuallyMoving(npc);
  const bob = moving ? Math.sin(animTime * 9 + npc.animTime) * 1.3 : 0;
  const scaleH = isChild ? 0.78 : 1;
  const outline = '#473327';

  // Soft directional drop shadow (light from top-left)
  ctx.fillStyle = 'rgba(32, 38, 36, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x + 1.2, y + 5.5, isChild ? 5.5 : 6.8, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  const bodyH = Math.round(11 * scaleH);
  const headR = 4.5 * scaleH;
  const bodyTop = y - bodyH + bob;
  const headCY = bodyTop - headR + 1.2;

  // Rounded legs (animated step)
  const step = moving ? Math.sin(animTime * 9 + npc.animTime) * 1.8 : 0;
  ctx.fillStyle = '#4c382a';
  ctx.beginPath();
  ctx.roundRect(x - 3.2, y + bob - 2.5 + step * 0.5, 2.6, 5.5, 1.2);
  ctx.roundRect(x + 0.8, y + bob - 2.5 - step * 0.5, 2.6, 5.5, 1.2);
  ctx.fill();

  // Rounded tunic / armor / robe with warm thin outline
  ctx.beginPath();
  ctx.roundRect(x - 4.8, bodyTop, 9.6, bodyH, 3.2);
  ctx.fillStyle = npc.tunicColor;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.05;
  ctx.stroke();

  // Belt / trim
  ctx.fillStyle = npc.accentColor;
  ctx.beginPath();
  ctx.roundRect(x - 4.1, bodyTop + bodyH - 4, 8.2, 2.1, 0.9);
  ctx.fill();

  // Subtle top-left tunic highlight
  ctx.fillStyle = 'rgba(255, 250, 232, 0.16)';
  ctx.beginPath();
  ctx.roundRect(x - 3.6, bodyTop + 1, 3.2, Math.max(2, bodyH - 5), 1.4);
  ctx.fill();

  // Rounded illustrated head
  ctx.beginPath();
  ctx.arc(x, headCY, headR, 0, Math.PI * 2);
  ctx.fillStyle = npc.skinColor;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.05;
  ctx.stroke();

  // Hair / Hat / Crown / Helmet by role
  if (npc.role === 'emperor' || npc.role === 'monarch' || npc.role === 'royal') {
    ctx.fillStyle = npc.hairColor;
    ctx.beginPath();
    ctx.arc(x, headCY - 1.2, headR, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#efd06c';
    ctx.strokeStyle = '#6c4d1f';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.roundRect(x - 4.2, headCY - headR - 2.6, 8.4, 3.2, 1);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(x - 4, headCY - headR - 4.6, 2, 2.2);
    ctx.fillRect(x - 1, headCY - headR - 5, 2, 2.6);
    ctx.fillRect(x + 2, headCY - headR - 4.6, 2, 2.2);
    ctx.fillStyle = npc.accentColor;
    ctx.fillRect(npc.facingLeft ? x + 2.8 : x - 4.8, bodyTop + 1, 2.2, bodyH - 2);
  } else if (npc.role === 'soldier' || npc.role === 'guard') {
    ctx.fillStyle = '#adb9c4';
    ctx.strokeStyle = '#48525c';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(x, headCY - 1.3, headR + 0.5, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c95244';
    ctx.beginPath();
    ctx.ellipse(x, headCY - headR - 2.6, 1.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    const sx = npc.facingLeft ? x - 6 : x + 5;
    ctx.fillStyle = '#7c5636';
    ctx.fillRect(sx, bodyTop - 7, 1.8, 19);
    ctx.fillStyle = '#dbe6ef';
    ctx.beginPath();
    ctx.moveTo(sx + 0.9, bodyTop - 10);
    ctx.lineTo(sx - 1.6, bodyTop - 6);
    ctx.lineTo(sx + 3.4, bodyTop - 6);
    ctx.closePath();
    ctx.fill();
  } else if (npc.role === 'farmer') {
    ctx.fillStyle = '#dab66a';
    ctx.strokeStyle = '#6c4d26';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(x, headCY - headR + 1.1, 6.8, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, headCY - headR + 0.5, 3.8, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  } else if (npc.role === 'cook') {
    ctx.fillStyle = '#f2ece0';
    ctx.strokeStyle = '#6c5c4c';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.roundRect(x - 4, headCY - headR - 3.6, 8, 4.8, 2.2);
    ctx.fill();
    ctx.stroke();
  } else if (npc.role === 'priest') {
    ctx.fillStyle = '#e8cf78';
    ctx.fillRect(x - 4, headCY - headR - 0.8, 8, 2);
    ctx.fillRect(x - 1, headCY - headR - 3.8, 2, 3.2);
  } else {
    ctx.fillStyle = npc.hairColor;
    ctx.beginPath();
    ctx.arc(x, headCY - 1.3, headR, Math.PI, 0);
    ctx.fill();
    // Tiny subtle Spring blossom pin on non-combat villagers
    if (season === 'Spring' && !isWinter && (npc.role === 'citizen' || npc.role === 'child')) {
      ctx.fillStyle = '#f2bcc8';
      ctx.beginPath();
      ctx.arc(x + 2.8, headCY - 2.6, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Seasonal scarf / warm wrap accent
  if (isWinter && npc.activity !== 'sleeping') {
    ctx.fillStyle = npc.role === 'guard' || npc.role === 'soldier' ? '#a84744' : '#c97852';
    ctx.beginPath();
    ctx.roundRect(x - 4.4, bodyTop, 8.8, 2.4, 1);
    ctx.fill();
  } else if (season === 'Autumn' && npc.activity !== 'sleeping' && npc.role === 'citizen') {
    ctx.fillStyle = '#c48942';
    ctx.beginPath();
    ctx.roundRect(x - 4.2, bodyTop, 8.4, 1.8, 0.8);
    ctx.fill();
  }

  // Expressive eyes (only full LOD)
  if (distLod === 0) {
    const ex = npc.facingLeft ? x - 1.8 : x + 1.4;
    ctx.fillStyle = '#33241c';
    ctx.beginPath();
    ctx.arc(ex, headCY + 0.5, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Visible handheld torch / lantern when outdoors at night!
  if (npc.carryingTorch && npc.activity !== 'sleeping') {
    const tx = npc.facingLeft ? x - 7 : x + 6;
    const ty = bodyTop + 1;
    ctx.fillStyle = '#6f4b2f';
    ctx.fillRect(tx, ty, 2, 9);
    const flick = distLod === 0 && Math.sin(animTime * 11 + npc.animTime) > 0;
    ctx.fillStyle = npc.faction === 'high_elf' ? '#7debd0' : npc.faction === 'dark_elf' ? '#c98ef2' : '#f2953f';
    ctx.beginPath();
    ctx.arc(tx + 1, ty - (flick ? 1.8 : 1.0), 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff1bd';
    ctx.beginPath();
    ctx.arc(tx + 1, ty - 1.2, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (distLod === 1) return;

  const headTop = headCY - headR;
  // Sleeping indicator
  if (npc.activity === 'sleeping') {
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b8e0ff';
    const zy = headTop - 5 - Math.round((animTime * 4) % 5);
    ctx.fillText('zZ', x + 4, zy);
  }

  // Speech bubble (cached text width to eliminate per-frame measureText stalls!)
  if (npc.speechText && npc.speechTimer && npc.speechTimer > 0) {
    const text = npc.speechText.length > 28 ? npc.speechText.slice(0, 28) : npc.speechText;
    ctx.font = '6px sans-serif';
    let cachedW = _speechWidthCache.get(text);
    if (cachedW === undefined) {
      cachedW = Math.min(116, ctx.measureText(text).width + 8);
      if (_speechWidthCache.size >= 64) _speechWidthCache.clear();
      _speechWidthCache.set(text, cachedW);
    }
    const bx = Math.round(x - cachedW / 2);
    const by = headTop - 19;
    ctx.fillStyle = npc.activity === 'fleeing' ? '#ffe0e0' : 'rgba(255, 250, 235, 0.94)';
    ctx.fillRect(bx, by, cachedW, 11);
    ctx.strokeStyle = npc.activity === 'fleeing' ? '#b8322a' : '#4a311f';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, cachedW, 11);
    ctx.fillStyle = '#24140d';
    ctx.textAlign = 'center';
    ctx.fillText(text, x, by + 8);
  } else if (showLabel) {
    // Anchor strictly to base sprite coordinate (no bob) and render 1 single cached name only
    const baseLabelY = y - (isChild ? 21 : 25);
    const labelY = baseLabelY + Math.round(labelOffsetY);
    const nameColor =
      npc.role === 'emperor' || npc.role === 'monarch'
        ? '#ffe680'
        : npc.role === 'guard' || npc.role === 'soldier'
          ? '#ffb3a8'
          : '#f0f8ff';
    drawSingleNameLabel(ctx, npc.name, x, labelY, nameColor, 6);
  }
}

export function getSettlementPopulationCounts(pop: WorldPopulationState | undefined): Record<string, number> {
  const counts: Record<string, number> = {};
  if (!pop) return counts;
  for (const n of pop.npcs) {
    if (!n.alive) continue;
    counts[n.settlementId] = (counts[n.settlementId] ?? 0) + 1;
  }
  return counts;
}
