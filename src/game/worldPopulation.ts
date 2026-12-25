import { TILE_SIZE } from './constants';
import { createRng } from './noise';
import { NPC_WALK_PHASE_SPEED, moveSmoothWithSteering, sampleNpcWalkBob, sampleNpcWalkStep } from './walkAnim';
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
        // Government & Royalty (spread cleanly across Palace, Mansion, Gov Hall & Courthouse)
        { role: 'emperor', name: empire.politics.monarchName || 'Kaisar Alderic III', hdx: 0, hdy: -8, wdx: 0, wdy: -5, fam: `${fb}_royal` },
        { role: 'royal', name: empire.politics.heirName || 'Pangeran Julian', hdx: 2, hdy: -8, wdx: 2, wdy: -5, fam: `${fb}_royal` },
        { role: 'noble', name: 'Duke Malcor', hdx: 10, hdy: -8, wdx: 7, wdy: -6, fam: `${fb}_noble1` },
        { role: 'noble', name: 'Lady Helena', hdx: 13, hdy: -8, wdx: 11, wdy: -6, fam: `${fb}_noble2` },
        { role: 'minister', name: 'Gubernur Darius', hdx: -6, hdy: -7, wdx: -4, wdy: -6, fam: `${fb}_gov` },
        { role: 'minister', name: 'Hakim Aurelius', hdx: 7, hdy: -1, wdx: 6, wdy: 0, fam: `${fb}_gov` },
        { role: 'minister', name: 'Kolektor Midas', hdx: -8, hdy: -5, wdx: -5, wdy: -4, fam: `${fb}_gov` },
        // Military & Guards (Barracks, South Gate, West Market Gate, Prison)
        { role: 'soldier', name: 'Komandan Valeria', hdx: 8, hdy: 5, wdx: 6, wdy: 5, fam: `${fb}_mil` },
        { role: 'soldier', name: 'Prajurit Damar', hdx: 9, hdy: 5, wdx: 4, wdy: 3, fam: `${fb}_mil` },
        { role: 'soldier', name: 'Prajurit Arga', hdx: 10, hdy: 5, wdx: 2, wdy: 10, fam: `${fb}_mil` },
        { role: 'guard', name: 'Penjaga Gerbang Riko', hdx: 7, hdy: 6, wdx: -2, wdy: 10, fam: `${fb}_mil` },
        { role: 'guard', name: 'Penjaga Penjara Garen', hdx: 11, hdy: 11, wdx: 10, wdy: 9, fam: `${fb}_mil` },
        // Market & Crafts (each stationed RIGHT IN FRONT of their own shop/stall!)
        { role: 'merchant', name: 'Hendrik Koinmas', hdx: -13, hdy: 4, wdx: -13, wdy: 4, fam: `${fb}_merc1` },
        { role: 'wandering_trader', name: 'Zain Karavan', hdx: -11, hdy: 4, wdx: -11, wdy: 4, fam: `${fb}_merc2` },
        { role: 'weaponsmith', name: 'Rendra Senjata', hdx: -8, hdy: 4, wdx: -8, wdy: 4, fam: `${fb}_craft` },
        { role: 'food_seller', name: 'Bibi Sari', hdx: -5, hdy: 4, wdx: -5, wdy: 4, fam: `${fb}_merc1` },
        { role: 'alchemist', name: 'Tabib Elena', hdx: 4, hdy: 10, wdx: 4, wdy: 7, fam: `${fb}_shrine` },
        { role: 'blacksmith', name: 'Bram Besitua', hdx: -13, hdy: -1, wdx: -13, wdy: -1, fam: `${fb}_craft` },
        { role: 'artisan', name: 'Talia Perisai', hdx: -10, hdy: -1, wdx: -10, wdy: -1, fam: `${fb}_craft` },
        { role: 'cook', name: 'Koki Mirna', hdx: -7, hdy: -1, wdx: -7, wdy: -1, fam: `${fb}_merc1` },
        { role: 'farmer', name: 'Petani Darma', hdx: -13, hdy: 7, wdx: -12, wdy: 7, fam: `${fb}_civ1` },
        { role: 'hunter', name: 'Pemburu Tara', hdx: -13, hdy: 11, wdx: -10, wdy: 11, fam: `${fb}_adv` },
        { role: 'fisherman', name: 'Nelayan Oren', hdx: -8, hdy: 12, wdx: -8, wdy: 12, fam: `${fb}_civ2` },
        // Sanctuary & Adventurers
        { role: 'priest', name: 'Pendeta Caelum', hdx: 4, hdy: 10, wdx: 2, wdy: 9, fam: `${fb}_shrine` },
        { role: 'adventurer', name: 'Kael Penjelajah', hdx: -4, hdy: -1, wdx: -4, wdy: 0, fam: `${fb}_adv` },
        { role: 'adventurer', name: 'Lyra Petualang', hdx: 8, hdy: 9, wdx: 7, wdy: 9, fam: `${fb}_adv` },
        // Citizens & Children (spread across Residential District & Plaza)
        { role: 'citizen', name: 'Warga Lestari', hdx: -13, hdy: 9, wdx: -3, wdy: 2, fam: `${fb}_civ1` },
        { role: 'citizen', name: 'Warga Raka', hdx: -7, hdy: 9, wdx: 3, wdy: 2, fam: `${fb}_civ2` },
        { role: 'child', name: 'Alya', hdx: -10, hdy: 9, wdx: -1, wdy: 3, fam: `${fb}_civ1` },
        { role: 'child', name: 'Dito', hdx: -7, hdy: 11, wdx: 2, wdy: 3, fam: `${fb}_civ2` },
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

  // Spread out legacy clustered Imperial Capital NPCs to their own real stalls/buildings
  const capLoc = empire?.locations.find((l) => l.kind === 'capital');
  if (capLoc) {
    const capStations: Record<string, [number, number, number, number]> = {
      'Hendrik Koinmas': [-13, 4, -13, 4],
      'Zain Karavan': [-11, 4, -11, 4],
      'Rendra Senjata': [-8, 4, -8, 4],
      'Bibi Sari': [-5, 4, -5, 4],
      'Bram Besitua': [-13, -1, -13, -1],
      'Talia Perisai': [-10, -1, -10, -1],
      'Koki Mirna': [-7, -1, -7, -1],
      'Tabib Elena': [4, 10, 4, 7],
      'Petani Darma': [-13, 7, -12, 7],
      'Pemburu Tara': [-13, 11, -10, 11],
      'Nelayan Oren': [-8, 12, -8, 12],
      'Pendeta Caelum': [4, 10, 2, 9],
      'Warga Lestari': [-13, 9, -3, 2],
      'Warga Raka': [-7, 9, 3, 2],
      'Alya': [-10, 9, -1, 3],
      'Dito': [-7, 11, 2, 3],
      'Hakim Aurelius': [7, -1, 6, 0],
      'Komandan Valeria': [8, 5, 6, 5],
      'Prajurit Damar': [9, 5, 4, 3],
      'Prajurit Arga': [10, 5, 2, 10],
      'Penjaga Gerbang Riko': [7, 6, -2, 10],
      'Penjaga Penjara Garen': [11, 11, 10, 9],
    };
    for (let i = 0; i < pop.npcs.length; i++) {
      const npc = pop.npcs[i];
      if (!npc || npc.settlementId !== capLoc.id) continue;
      const st = capStations[npc.name];
      if (!st) continue;
      const wantHomeTx = capLoc.mapTx + st[0];
      const wantHomeTy = capLoc.mapTy + st[1];
      const wantWorkTx = capLoc.mapTx + st[2];
      const wantWorkTy = capLoc.mapTy + st[3];
      // Migrate NPCs previously bunched tightly around the central square
      if (Math.hypot(npc.workTx - capLoc.mapTx, npc.workTy - capLoc.mapTy) <= 5.6 && Math.hypot(npc.workTx - wantWorkTx, npc.workTy - wantWorkTy) >= 2.5) {
        npc.homeTx = wantHomeTx;
        npc.homeTy = wantHomeTy;
        npc.workTx = wantWorkTx;
        npc.workTy = wantWorkTy;
        npc.x = (wantWorkTx + 0.5) * TILE_SIZE;
        npc.y = (wantWorkTy + 0.5) * TILE_SIZE;
        npc.targetX = npc.x;
        npc.targetY = npc.y;
      }
    }
  }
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
let _royalZoneCheckAccum = 0;
let _royalFountainNonVipCount = 0;
let _popPerfActiveNpcs = 0;
let _popPerfCloseNpcs = 0;
let _popPerfMidNpcs = 0;
let _popPerfReplans = 0;
const _nearIndices: number[] = [];
const _anchorCache = new Map<string, { cxPx: number; cyPx: number; radPx: number }>();
const _speechWidthCache = new Map<string, number>();

const ROYAL_ZONE_CHECK_INTERVAL = 0.75;
const ROYAL_STUCK_TIME_SEC = 3.0;
const ROYAL_STUCK_MOVE_PX = 6;
const ROYAL_EXIT_COOLDOWN_SEC = 7.5;
const MAX_ROYAL_FOUNTAIN_NON_VIP = 2;

interface RoyalFountainZone {
  locId: string;
  cx: number;
  cy: number;
  fountainX: number;
  fountainY: number;
  fountainRadius: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function getRoyalFountainZone(empire: EmpireState | undefined): RoyalFountainZone | null {
  if (!empire?.locations?.length) return null;
  const cap = empire.locations.find((l) => l.kind === 'capital');
  if (!cap) return null;
  const cx = (cap.mapTx + 0.5) * TILE_SIZE;
  const cy = (cap.mapTy + 0.5) * TILE_SIZE;
  return {
    locId: cap.id,
    cx,
    cy,
    fountainX: cx,
    fountainY: cy + 1.4 * TILE_SIZE,
    fountainRadius: 64,
    // Matches Central Imperial Square stone border + small crowd collar
    minX: cx - 78,
    maxX: cx + 78,
    minY: cy - 28,
    maxY: cy + 98,
  };
}

function isInsideRoyalFountainZone(z: RoyalFountainZone, x: number, y: number): boolean {
  if (x >= z.minX && x <= z.maxX && y >= z.minY && y <= z.maxY) return true;
  const dx = x - z.fountainX;
  const dy = y - z.fountainY;
  return dx * dx + dy * dy <= z.fountainRadius * z.fountainRadius;
}

function isRoyalVipRole(role: WorldNpcRole): boolean {
  return (
    role === 'emperor' ||
    role === 'royal' ||
    role === 'noble' ||
    role === 'minister' ||
    role === 'priest'
  );
}

function isRoyalDutyOrGuardRole(npc: SettlementNpcEntity): boolean {
  if (npc.isRoadMerchant) return true;
  const r = npc.role;
  return (
    r === 'guard' ||
    r === 'soldier' ||
    r === 'adventurer' ||
    r === 'elf_archer' ||
    r === 'elf_ranger' ||
    r === 'goblin_warrior' ||
    r === 'merchant' ||
    r === 'wandering_trader' ||
    r === 'food_seller' ||
    r === 'weaponsmith' ||
    r === 'blacksmith' ||
    r === 'alchemist' ||
    r === 'artisan' ||
    r === 'cook' ||
    r === 'goblin_trader'
  );
}

function isNonVipRoyalCitizen(npc: SettlementNpcEntity): boolean {
  return !isRoyalVipRole(npc.role) && !isRoyalDutyOrGuardRole(npc);
}

function pickNearestRoyalExit(
  z: RoyalFountainZone,
  x: number,
  y: number,
  seedIdx: number,
  isSolidAt?: (x: number, y: number) => boolean
): { x: number; y: number } {
  const candidates: { x: number; y: number; axis: 'x' | 'y'; dSq: number }[] = [
    { x: z.cx, y: z.minY - 12, axis: 'x', dSq: 0 }, // North royal carpet
    { x: z.cx, y: z.maxY + 12, axis: 'x', dSq: 0 }, // South royal carpet / lower road
    { x: z.minX - 18, y: z.cy + 18, axis: 'y', dSq: 0 }, // West boulevard
    { x: z.maxX + 18, y: z.cy + 18, axis: 'y', dSq: 0 }, // East boulevard
  ];
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    c.dSq = (c.x - x) * (c.x - x) + (c.y - y) * (c.y - y);
  }
  candidates.sort((a, b) => a.dSq - b.dSq);
  const spread = ((seedIdx % 3) - 1) * 12;
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    const jx = c.axis === 'x' ? c.x + spread : c.x;
    const jy = c.axis === 'y' ? c.y + spread : c.y;
    if (!isSolidAt || !isSolidAt(jx, jy)) return { x: jx, y: jy };
    if (!isSolidAt || !isSolidAt(c.x, c.y)) return { x: c.x, y: c.y };
  }
  return { x: candidates[0].x, y: candidates[0].y };
}

function pickRoyalEdgeWaypoint(
  z: RoyalFountainZone,
  seedIdx: number,
  isSolidAt?: (x: number, y: number) => boolean
): { x: number; y: number } {
  const lanes = [
    { x: z.minX - 36, y: z.cy + 18 },
    { x: z.maxX + 36, y: z.cy + 18 },
    { x: z.cx - 34, y: z.maxY + 26 },
    { x: z.cx + 34, y: z.maxY + 26 },
    { x: z.cx - 34, y: z.minY - 26 },
    { x: z.cx + 34, y: z.minY - 26 },
  ];
  const base = Math.abs(seedIdx) % lanes.length;
  for (let k = 0; k < lanes.length; k++) {
    const lane = lanes[(base + k) % lanes.length];
    const ox = lane.x + (Math.random() - 0.5) * 26;
    const oy = lane.y + (Math.random() - 0.5) * 18;
    if (!isSolidAt || !isSolidAt(ox, oy)) return { x: ox, y: oy };
  }
  return lanes[base];
}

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
  threatCountOverride?: number,
  isSolidAt?: (x: number, y: number) => boolean,
  isWinterSeason = false
): void {
  _popPerfActiveNpcs = 0;
  _popPerfCloseNpcs = 0;
  _popPerfMidNpcs = 0;
  _popPerfReplans = 0;
  if (!pop || pop.npcs.length === 0) return;

  // Hysteresis radii prevent rapid active/sleep thrashing on chunk/crowd boundaries
  const CLOSE_ENTER_SQ = 400 * 400;
  const CLOSE_EXIT_SQ = 475 * 475;
  const ACTIVE_ENTER_SQ = 1140 * 1140;
  const ACTIVE_EXIT_SQ = 1280 * 1280;
  const DANGER_SQ = 210 * 210;
  const threatLen = threatCountOverride ?? threats.length;
  const hour = Math.floor((((minute % 1440) + 1440) % 1440) / 60);
  const hourChanged = hour !== _popLastHour;
  if (hourChanged) _popLastHour = hour;

  const isNight = hour >= 20 || hour < 6;
  const isEvening = hour >= 16 && hour < 20;
  const isMorning = hour >= 6 && hour < 11;
  const isRoyalCrowdHours = hour >= 11 && hour < 19; // Siang / sore cap on non-VIP fountain plaza crowd
  const isBadWeather = weather === 'rain' || weather === 'storm' || weather === 'blizzard';
  const isMealHour = (hour >= 12 && hour < 13) || (hour >= 18 && hour < 19);
  const shouldLightNight = isNight || isEvening;

  _popStepCounter = (_popStepCounter + 1) & 0x3fffffff;
  _popThreatAccum += dt;
  const doThreatScan = _popThreatAccum >= 0.25 && threatLen > 0;
  if (_popThreatAccum >= 0.25) _popThreatAccum = 0;

  // Zone-scoped royal fountain plaza check (lightweight interval — never per frame)
  const royalZone = getRoyalFountainZone(empire);
  const royalNearPlayer =
    royalZone !== null &&
    (playerX - royalZone.cx) * (playerX - royalZone.cx) +
      (playerY - royalZone.cy) * (playerY - royalZone.cy) <=
      1100 * 1100;
  let runRoyalZoneCheck = false;
  let royalCheckDt = 0;
  if (royalNearPlayer) {
    _royalZoneCheckAccum += dt;
    if (_royalZoneCheckAccum >= ROYAL_ZONE_CHECK_INTERVAL) {
      runRoyalZoneCheck = true;
      royalCheckDt = _royalZoneCheckAccum;
      _royalZoneCheckAccum = 0;
    }
  } else {
    _royalZoneCheckAccum = 0;
  }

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

    // Tier 3: Far/offscreen NPCs sleep (keep isIndoors cleanly synced to time-of-day BEFORE player arrives!)
    if (tier === 3) {
      const isRoadMerch = Boolean(npc.isRoadMerchant);
      const isGuardRole = npc.role === 'guard' || npc.role === 'soldier' || npc.role === 'adventurer' || npc.role === 'elf_archer' || npc.role === 'elf_ranger' || npc.role === 'goblin_warrior';
      if (hourChanged) {
        npc.homeLampLit = shouldLightNight;
        npc.carryingTorch = shouldLightNight && (isGuardRole || isRoadMerch);
      }
      const winterStayHome =
        isWinterSeason &&
        !isGuardRole &&
        !isRoadMerch &&
        (npc.lifeStage === 'child' ||
          npc.lifeStage === 'elder' ||
          ((i * 13 + (npc.id.charCodeAt(npc.id.length - 1) || 0)) % 10 < 5));
      if ((isNight || winterStayHome) && !isGuardRole && !isRoadMerch) {
        npc.isIndoors = true;
        npc.activity = isNight ? 'sleeping' : 'resting';
        npc.x = (npc.homeTx + 0.5) * TILE_SIZE;
        npc.y = (npc.homeTy + 0.5) * TILE_SIZE;
      } else if (!isNight && !winterStayHome && npc.isIndoors) {
        // Wake up offscreen right at their home doorway so they never pop into view on the road
        npc.isIndoors = false;
        npc.activity = 'working';
        npc.x = (npc.homeTx + 0.5) * TILE_SIZE;
        npc.y = (npc.homeTy + 0.8) * TILE_SIZE;
        npc.targetX = npc.x;
        npc.targetY = npc.y;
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
      // Never move hidden indoors NPCs onto roads while still flagged isIndoors!
      if (npc.isIndoors) {
        const isRoadMerch = Boolean(npc.isRoadMerchant);
        const isGuardRole = npc.role === 'guard' || npc.role === 'soldier' || npc.role === 'adventurer' || npc.role === 'elf_archer' || npc.role === 'elf_ranger' || npc.role === 'goblin_warrior';
        if (!isNight || isGuardRole || isRoadMerch) {
          // Only wake NPCs safely offscreen (>520px from player) so they never pop into view on the road
          if (distSqP >= 520 * 520 || isRoadMerch) {
            npc.isIndoors = false;
            npc.activity = 'working';
            npc.x = (npc.homeTx + 0.5) * TILE_SIZE;
            npc.y = (npc.homeTy + 0.8) * TILE_SIZE;
            npc.targetX = npc.x;
            npc.targetY = npc.y;
            mot.nightWalkTimer = 0;
            mot.stuckTimer = 0;
          }
        }
        continue;
      }
      if ((i + _popStepCounter) % 4 !== 0) continue;
      const stepDt = dt * 4;
      const mdx = npc.targetX - npc.x;
      const mdy = npc.targetY - npc.y;
      const mDistSq = mdx * mdx + mdy * mdy;
      if (mDistSq > 9) {
        if (isSolidAt) {
          const prevNpcX = npc.x;
          moveSmoothWithSteering(npc, npc.targetX, npc.targetY, 36, stepDt, {
            isSolidAt,
            lookAhead: 18,
          });
          if (Math.abs(npc.x - prevNpcX) > 0.04) npc.facingLeft = npc.x < prevNpcX;
        } else {
          const mDist = Math.sqrt(mDistSq);
          const step = Math.min(mDist, 36 * Math.min(0.05, Math.max(0, stepDt)));
          npc.x += (mdx / mDist) * step;
          npc.y += (mdy / mDist) * step;
          npc.facingLeft = mdx < 0;
        }
        npc.animTime += Math.min(0.05, Math.max(0, stepDt)) * 1.1;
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
          if (
            royalZone &&
            isRoyalCrowdHours &&
            npc.settlementId === royalZone.locId &&
            isNonVipRoyalCitizen(npc) &&
            isInsideRoyalFountainZone(royalZone, npc.targetX, npc.targetY)
          ) {
            if (_royalFountainNonVipCount >= MAX_ROYAL_FOUNTAIN_NON_VIP) {
              const edge = pickRoyalEdgeWaypoint(royalZone, i + _popStepCounter, isSolidAt);
              npc.targetX = edge.x;
              npc.targetY = edge.y;
            } else {
              _royalFountainNonVipCount++;
            }
          }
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

    // Throttled threat detection (runs every 0.25s instead of every frame!)
    if (doThreatScan) {
      const homePx = (npc.homeTx + 0.5) * TILE_SIZE;
      const homePy = (npc.homeTy + 0.5) * TILE_SIZE;
      const GUARD_LEASH_SQ = 230 * 230;
      let nearestThreat: { x: number; y: number } | null = null;
      let bestDSq = DANGER_SQ;
      for (let ti = 0; ti < threatLen; ti++) {
        const th = threats[ti];
        if (isFighter) {
          const hx = th.x - homePx;
          const hy = th.y - homePy;
          if (hx * hx + hy * hy > GUARD_LEASH_SQ) continue;
        }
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
      } else if (
        (isNight ||
          ((isBadWeather ||
            (isWinterSeason &&
              (npc.lifeStage === 'child' ||
                npc.lifeStage === 'elder' ||
                ((i * 13 + (npc.id.charCodeAt(npc.id.length - 1) || 0)) % 10 < 5)))) &&
            !isFighter)) &&
        !isFighter &&
        !isNomad
      ) {
        const homeX = (npc.homeTx + 0.5) * TILE_SIZE;
        const homeY = (npc.homeTy + 0.5) * TILE_SIZE;
        const stayInsideNow =
          isNight ||
          (isWinterSeason &&
            (npc.lifeStage === 'child' ||
              npc.lifeStage === 'elder' ||
              ((i * 13 + (npc.id.charCodeAt(npc.id.length - 1) || 0)) % 10 < 5)));
        npc.targetX = homeX;
        npc.targetY = homeY;
        const hdx = homeX - npc.x;
        const hdy = homeY - npc.y;
        const homeDistSq = hdx * hdx + hdy * hdy;
        if (stayInsideNow && (npc.isIndoors || homeDistSq <= 24 * 24)) {
          npc.x = homeX;
          npc.y = homeY;
          npc.activity = isNight ? 'sleeping' : 'resting';
          npc.isIndoors = true;
          mot.nightWalkTimer = 0;
          mot.stuckTimer = 0;
          mot.moving = false;
          mot.wantsMove = false;
          continue;
        }
        if (stayInsideNow) {
          mot.nightWalkTimer += dt;
          if (mot.nightWalkTimer >= 9 || mot.stuckTimer >= 1.6) {
            npc.x = homeX;
            npc.y = homeY;
            npc.activity = isNight ? 'sleeping' : 'resting';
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
          npc.x = (npc.homeTx + 0.5) * TILE_SIZE;
          npc.y = (npc.homeTy + 0.8) * TILE_SIZE;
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
          // Zone-scoped siang/sore cap: limit non-VIP citizens picking the royal fountain plaza as waypoint
          if (
            royalZone &&
            isRoyalCrowdHours &&
            npc.settlementId === royalZone.locId &&
            isNonVipRoyalCitizen(npc) &&
            isInsideRoyalFountainZone(royalZone, npc.targetX, npc.targetY)
          ) {
            if (_royalFountainNonVipCount >= MAX_ROYAL_FOUNTAIN_NON_VIP) {
              const edge = pickRoyalEdgeWaypoint(royalZone, i + _popStepCounter, isSolidAt);
              npc.targetX = edge.x;
              npc.targetY = edge.y;
            } else {
              _royalFountainNonVipCount++;
            }
          }
        }
      }
    }

    // Smooth movement toward target with stuck/yield tracking (lock completely during stationary emote/idle states)
    const mdx = npc.targetX - npc.x;
    const mdy = npc.targetY - npc.y;
    const mDistSq = mdx * mdx + mdy * mdy;
    const isStationaryEmote =
      npc.activity === 'sleeping' ||
      npc.activity === 'resting' ||
      ((npc.activity === 'praying' || npc.activity === 'eating' || npc.activity === 'trading') && mDistSq <= 18 * 18);
    mot.prevX = npc.x;
    mot.prevY = npc.y;
    mot.wantsMove = !isStationaryEmote && mDistSq > 12 && !(mot.yieldTimer > 0);
    if (isStationaryEmote) {
      npc.targetX = npc.x;
      npc.targetY = npc.y;
      mot.moving = false;
      mot.stuckTimer = 0;
    }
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
      if (isSolidAt) {
        moveSmoothWithSteering(npc, npc.targetX, npc.targetY, speed, dt, {
          isSolidAt,
          lookAhead: 18,
        });
        const movedDx = npc.x - mot.prevX;
        if (Math.abs(movedDx) > 0.04) npc.facingLeft = movedDx < 0;
      } else {
        const mDist = Math.sqrt(mDistSq);
        const step = Math.min(mDist, speed * Math.min(0.05, Math.max(0, dt)));
        npc.x += (mdx / mDist) * step;
        npc.y += (mdy / mDist) * step;
        npc.facingLeft = mdx < 0;
      }
    } else if (mDistSq <= 9 && npc.activity === 'walking') {
      npc.activity = 'resting';
    }
  }

  // Pooled separation steering for active close NPCs only (capped at 32 to avoid O(N^2) crowd spikes)
  const MIN_SEP = 20;
  const MIN_SEP_SQ = MIN_SEP * MIN_SEP;
  const MIN_PLAYER_SEP = 22;
  const MIN_PLAYER_SEP_SQ = MIN_PLAYER_SEP * MIN_PLAYER_SEP;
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
    const adxT = a.targetX - a.x;
    const adyT = a.targetY - a.y;
    const aLocked =
      a.activity === 'sleeping' ||
      a.activity === 'resting' ||
      ((a.activity === 'praying' || a.activity === 'eating' || a.activity === 'trading') &&
        adxT * adxT + adyT * adyT <= 18 * 18);
    const ma = getNpcMotion(a);
    // Soft separation from player so distant settlement NPCs (e.g. Zain/Joko) don't jam onto the player
    // Never push NPCs locked in a stationary emote/idle state
    if (!aLocked) {
      const dxp = a.x - playerX;
      const dyp = a.y - playerY;
      const pDistSq = dxp * dxp + dyp * dyp;
      if (pDistSq < MIN_PLAYER_SEP_SQ) {
        let psx = dxp;
        let psy = dyp;
        let pdSq = pDistSq;
        if (pdSq < 0.01) {
          const ang = ii * 2.39996;
          psx = Math.cos(ang);
          psy = Math.sin(ang);
          pdSq = 1;
        }
        const pd = Math.sqrt(pdSq);
        const pPush = Math.min(MAX_PUSH * 1.4, (MIN_PLAYER_SEP - pd) * 0.55);
        const nx = a.x + (psx / pd) * pPush;
        const ny = a.y + (psy / pd) * pPush;
        if (!isSolidAt || !isSolidAt(nx, ny)) {
          a.x = nx;
          a.y = ny;
        } else if (!isSolidAt(nx, a.y)) {
          a.x = nx;
        } else if (!isSolidAt(a.x, ny)) {
          a.y = ny;
        }
      }
    }
    for (let jj = ii + 1; jj < nearLen; jj++) {
      const b = pop.npcs[_nearIndices[jj]];
      const bdxT = b.targetX - b.x;
      const bdyT = b.targetY - b.y;
      const bLocked =
        b.activity === 'sleeping' ||
        b.activity === 'resting' ||
        ((b.activity === 'praying' || b.activity === 'eating' || b.activity === 'trading') &&
          bdxT * bdxT + bdyT * bdyT <= 18 * 18);
      if (aLocked && bLocked) continue;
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
      if (!aLocked && (!isSolidAt || !isSolidAt(a.x + nx, a.y + ny))) {
        a.x += nx;
        a.y += ny;
      }
      if (!bLocked && (!isSolidAt || !isSolidAt(b.x - nx, b.y - ny))) {
        b.x -= nx;
        b.y -= ny;
      }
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

  // Lightweight interval-only unstuck & crowd count strictly inside the Imperial Capital fountain plaza box
  if (runRoyalZoneCheck && royalZone) {
    let fountainNonVipCount = 0;
    const minMoveSq = ROYAL_STUCK_MOVE_PX * ROYAL_STUCK_MOVE_PX;
    for (let i = 0; i < pop.npcs.length; i++) {
      const npc = pop.npcs[i];
      if (!npc.alive || npc.isIndoors) continue;
      const mot = getNpcMotion(npc);
      if (mot.royalExitCooldown > 0) {
        mot.royalExitCooldown = Math.max(0, mot.royalExitCooldown - royalCheckDt);
      }

      const isNonVipCap = npc.settlementId === royalZone.locId && isNonVipRoyalCitizen(npc);
      const inZone = isInsideRoyalFountainZone(royalZone, npc.x, npc.y);
      if (
        isNonVipCap &&
        npc.activity !== 'sleeping' &&
        (inZone || isInsideRoyalFountainZone(royalZone, npc.targetX, npc.targetY))
      ) {
        fountainNonVipCount++;
      }

      if (!inZone) {
        mot.royalStuckAccum = 0;
        mot.royalCheckValid = false;
        continue;
      }

      // Skip guards, fighters, VIPs, merchants, shopkeepers, road merchants, and emergency/sleeping/trading states
      if (
        !isNonVipRoyalCitizen(npc) ||
        npc.activity === 'sleeping' ||
        npc.activity === 'fleeing' ||
        npc.activity === 'defending' ||
        npc.activity === 'trading'
      ) {
        mot.royalStuckAccum = 0;
        mot.royalCheckValid = false;
        continue;
      }

      if (mot.royalExitCooldown > 0) {
        mot.royalStuckAccum = 0;
        mot.royalCheckX = npc.x;
        mot.royalCheckY = npc.y;
        mot.royalCheckValid = true;
        continue;
      }

      if (!mot.royalCheckValid) {
        mot.royalCheckX = npc.x;
        mot.royalCheckY = npc.y;
        mot.royalCheckValid = true;
        mot.royalStuckAccum = 0;
        continue;
      }

      const rdx = npc.x - mot.royalCheckX;
      const rdy = npc.y - mot.royalCheckY;
      if (rdx * rdx + rdy * rdy < minMoveSq) {
        mot.royalStuckAccum += royalCheckDt;
        if (mot.royalStuckAccum >= ROYAL_STUCK_TIME_SEC) {
          const exit = pickNearestRoyalExit(royalZone, npc.x, npc.y, i, isSolidAt);
          npc.targetX = exit.x;
          npc.targetY = exit.y;
          npc.activity = 'walking';
          npc.activityTimer = Math.max(npc.activityTimer, 3.8);
          mot.yieldTimer = 0;
          mot.royalStuckAccum = 0;
          mot.royalExitCooldown = ROYAL_EXIT_COOLDOWN_SEC;
          mot.royalCheckX = npc.x;
          mot.royalCheckY = npc.y;
        }
      } else {
        mot.royalCheckX = npc.x;
        mot.royalCheckY = npc.y;
        mot.royalStuckAccum = 0;
      }
    }
    _royalFountainNonVipCount = fountainNonVipCount;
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
  royalCheckX: number;
  royalCheckY: number;
  royalCheckValid: boolean;
  royalStuckAccum: number;
  royalExitCooldown: number;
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
      royalCheckX: npc.x,
      royalCheckY: npc.y,
      royalCheckValid: false,
      royalStuckAccum: 0,
      royalExitCooldown: 0,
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

const _npcShadeCache = new Map<string, string>();
function shadeHex(hex: string, factor: number): string {
  const key = `${hex}|${factor}`;
  const hit = _npcShadeCache.get(key);
  if (hit) return hit;
  if (!hex.startsWith('#') || hex.length < 7) return hex;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return hex;
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const out = `rgb(${clamp(r * factor)},${clamp(g * factor)},${clamp(b * factor)})`;
  if (_npcShadeCache.size < 512) _npcShadeCache.set(key, out);
  return out;
}

export interface DistantSettlementStructure {
  kind: 'house' | 'well' | 'stall';
  cx: number;
  by: number;
  footY: number;
  colLeft: number;
  colTop: number;
  colRight: number;
  colBottom: number;
  w: number;
  h: number;
  roof: string;
  accentRoof: string;
  label?: string;
  isStone?: boolean;
  isKeep?: boolean;
  hasChimney?: boolean;
  bannerCol?: string;
}

const _settlementStructCache = new Map<string, DistantSettlementStructure[]>();

/**
 * Shared single-source-of-truth layout for distant human villages & small kingdoms.
 * Exact same offsets as npcLife.ts door anchors so collision, prop-clearing, and Y-sorting match visually.
 */
export function getDistantSettlementStructures(
  centerTx: number,
  centerTy: number,
  kind: 'village' | 'kingdom',
  name: string,
  accentRoof = '#8f4733'
): DistantSettlementStructure[] {
  const key = `${centerTx},${centerTy},${kind},${accentRoof},${name}`;
  const cached = _settlementStructCache.get(key);
  if (cached) return cached;

  const cx = Math.floor((centerTx + 0.5) * TILE_SIZE);
  const cy = Math.floor((centerTy + 0.5) * TILE_SIZE);

  const mkHouse = (
    hx: number,
    hy: number,
    w: number,
    h: number,
    roof: string,
    label?: string,
    opts?: { isStone?: boolean; isKeep?: boolean; hasChimney?: boolean; bannerCol?: string }
  ): DistantSettlementStructure => {
    const bx = Math.floor(hx);
    const by = Math.floor(hy);
    const hw = Math.floor(w / 2);
    return {
      kind: 'house',
      cx: bx,
      by,
      footY: by,
      // Solid wall base matching player village houses (leaves front doorway threshold walkable!)
      colLeft: bx - hw + 2,
      colRight: bx + hw - 2,
      colTop: by - Math.min(28, h - 6),
      colBottom: by - 3,
      w,
      h,
      roof,
      accentRoof,
      label,
      isStone: opts?.isStone,
      isKeep: opts?.isKeep,
      hasChimney: opts?.hasChimney,
      bannerCol: opts?.bannerCol,
    };
  };

  const out: DistantSettlementStructure[] =
    kind === 'kingdom'
      ? [
          mkHouse(cx, cy - 68, 88, 42, '#2d4b82', name, { isStone: true, isKeep: true, hasChimney: true, bannerCol: '#b83232' }),
          mkHouse(cx - 88, cy - 28, 56, 32, '#4a668c', 'Barak', { isStone: true, bannerCol: '#2d4b82' }),
          mkHouse(cx + 88, cy - 28, 56, 32, '#7d3a3a', 'Balai', { hasChimney: true, bannerCol: '#a63333' }),
          mkHouse(cx - 82, cy + 58, 52, 30, '#6e4e35', undefined, { hasChimney: true }),
          mkHouse(cx + 82, cy + 58, 52, 30, '#6e4e35'),
        ]
      : [
          mkHouse(cx, cy - 58, 66, 34, accentRoof, name, { hasChimney: true }),
          mkHouse(cx - 82, cy - 18, 48, 28, '#7a5233'),
          mkHouse(cx + 82, cy - 18, 48, 28, '#5f7344', undefined, { hasChimney: true }),
          mkHouse(cx - 72, cy + 56, 46, 26, '#875736'),
          mkHouse(cx + 72, cy + 56, 46, 26, '#7a5233'),
        ];

  // Central Well / Shrine Plaza
  out.push({
    kind: 'well',
    cx,
    by: cy,
    footY: cy + 6,
    colLeft: cx - 13,
    colRight: cx + 13,
    colTop: cy - 9,
    colBottom: cy + 6,
    w: 26,
    h: 17,
    roof: accentRoof,
    accentRoof,
  });

  // Market Stall
  out.push({
    kind: 'stall',
    cx: cx - 30,
    by: cy + 25,
    footY: cy + 24,
    colLeft: cx - 47,
    colRight: cx - 13,
    colTop: cy + 12,
    colBottom: cy + 24,
    w: 34,
    h: 11,
    roof: '#c43e3b',
    accentRoof,
  });

  if (_settlementStructCache.size > 128) _settlementStructCache.clear();
  _settlementStructCache.set(key, out);
  return out;
}

/**
 * Fast AABB collision query against ALL distant human village & small kingdom buildings, wells, and market stalls.
 */
export function isDistantSettlementStructureBlocked(
  settlements: readonly { mapTx: number; mapTy: number; name: string; specialty?: string }[] | undefined,
  kingdoms: readonly { mapTx: number; mapTy: number; name: string }[] | undefined,
  left: number,
  top: number,
  right: number,
  bottom: number
): boolean {
  const cxP = (left + right) * 0.5;
  const cyP = (top + bottom) * 0.5;
  const SKIP_SQ = 260 * 260;

  if (settlements) {
    for (let i = 0; i < settlements.length; i++) {
      const s = settlements[i];
      if (s.specialty === 'goblin') continue;
      const sx = (s.mapTx + 0.5) * TILE_SIZE;
      const sy = (s.mapTy + 0.5) * TILE_SIZE;
      const dx = cxP - sx;
      const dy = cyP - sy;
      if (dx * dx + dy * dy > SKIP_SQ) continue;
      const structs = getDistantSettlementStructures(s.mapTx, s.mapTy, 'village', s.name);
      for (let j = 0; j < structs.length; j++) {
        const st = structs[j];
        if (right > st.colLeft && left < st.colRight && bottom > st.colTop && top < st.colBottom) {
          return true;
        }
      }
    }
  }
  if (kingdoms) {
    for (let i = 0; i < kingdoms.length; i++) {
      const k = kingdoms[i];
      const kx = (k.mapTx + 0.5) * TILE_SIZE;
      const ky = (k.mapTy + 0.5) * TILE_SIZE;
      const dx = cxP - kx;
      const dy = cyP - ky;
      if (dx * dx + dy * dy > SKIP_SQ) continue;
      const structs = getDistantSettlementStructures(k.mapTx, k.mapTy, 'kingdom', k.name, '#2d4b82');
      for (let j = 0; j < structs.length; j++) {
        const st = structs[j];
        if (right > st.colLeft && left < st.colRight && bottom > st.colTop && top < st.colBottom) {
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * Ground-layer cobblestone plaza for distant human villages & small kingdoms (always below Y-sorted entities).
 */
export function drawDistantSettlementPlaza(
  ctx: CanvasRenderingContext2D,
  centerTx: number,
  centerTy: number,
  isWinter: boolean
): void {
  const cx = Math.floor((centerTx + 0.5) * TILE_SIZE);
  const cy = Math.floor((centerTy + 0.5) * TILE_SIZE);
  const kerbCol = isWinter ? 'rgba(155, 175, 194, 0.42)' : 'rgba(115, 90, 62, 0.42)';
  const baseCol = isWinter ? 'rgba(202, 218, 232, 0.64)' : 'rgba(176, 158, 128, 0.72)';
  const stoneA = isWinter ? 'rgba(225, 238, 248, 0.58)' : 'rgba(198, 182, 154, 0.58)';
  const stoneB = isWinter ? 'rgba(168, 188, 206, 0.44)' : 'rgba(138, 122, 98, 0.42)';
  ctx.fillStyle = kerbCol;
  ctx.fillRect(cx - 110, cy - 18, 220, 36);
  ctx.fillRect(cx - 20, cy - 80, 40, 160);
  ctx.fillStyle = baseCol;
  ctx.fillRect(cx - 108, cy - 16, 216, 32);
  ctx.fillRect(cx - 18, cy - 78, 36, 156);
  for (let px = -104; px <= 96; px += 12) {
    const off = ((px / 12) & 1) * 5;
    ctx.fillStyle = ((px / 12) & 1) === 0 ? stoneA : stoneB;
    ctx.fillRect(cx + px, cy - 13 + off, 9, 6);
    ctx.fillRect(cx + px + 2, cy + 3 - off, 8, 6);
  }
  for (let py = -74; py <= 68; py += 12) {
    const off = ((py / 12) & 1) * 4;
    ctx.fillStyle = ((py / 12) & 1) === 0 ? stoneB : stoneA;
    ctx.fillRect(cx - 14 + off, cy + py, 10, 6);
    ctx.fillRect(cx + 2 - off, cy + py + 4, 10, 5);
  }
}

/**
 * Draws a single distant village/kingdom house, well, or market stall for crisp Y-sorted depth ordering.
 */
export function drawDistantSettlementStructureItem(
  ctx: CanvasRenderingContext2D,
  st: DistantSettlementStructure,
  isNight: boolean,
  isWinter: boolean
): void {
  const lit = isNight;
  const outline = '#3d281c';
  const stoneOutline = '#424d57';

  if (st.kind === 'well') {
    const cx = st.cx;
    const cy = st.by;
    ctx.fillStyle = 'rgba(20, 24, 20, 0.28)';
    ctx.fillRect(cx - 14, cy + 4, 28, 6);
    ctx.fillStyle = stoneOutline;
    ctx.fillRect(cx - 13, cy - 9, 26, 17);
    ctx.fillStyle = '#7e878a';
    ctx.fillRect(cx - 12, cy - 8, 24, 15);
    ctx.fillStyle = '#a2abae';
    ctx.fillRect(cx - 12, cy - 8, 24, 4);
    ctx.fillStyle = '#1e5078';
    ctx.fillRect(cx - 9, cy - 5, 18, 9);
    ctx.fillStyle = '#3b8ec4';
    ctx.fillRect(cx - 8, cy - 4, 14, 6);
    ctx.fillStyle = '#9cd9ff';
    ctx.fillRect(cx - 6, cy - 3, 5, 2);
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(cx - 12, cy - 23, 3, 16);
    ctx.fillRect(cx + 9, cy - 23, 3, 16);
    ctx.fillStyle = '#784e2b';
    ctx.fillRect(cx - 11, cy - 22, 1, 14);
    ctx.fillRect(cx + 10, cy - 22, 1, 14);
    ctx.fillStyle = '#c4b089';
    ctx.fillRect(cx - 1, cy - 21, 1, 11);
    ctx.fillStyle = outline;
    ctx.fillRect(cx - 16, cy - 26, 32, 6);
    ctx.fillRect(cx - 12, cy - 29, 24, 4);
    ctx.fillStyle = shadeHex(st.accentRoof, 0.8);
    ctx.fillRect(cx - 15, cy - 25, 30, 4);
    ctx.fillStyle = isWinter ? '#ebf4fc' : shadeHex(st.accentRoof, 1.15);
    ctx.fillRect(cx - 11, cy - 28, 22, 3);
    return;
  }

  if (st.kind === 'stall') {
    const cx = st.cx + 30;
    const cy = st.by - 25;
    ctx.fillStyle = 'rgba(20, 24, 20, 0.24)';
    ctx.fillRect(cx - 48, cy + 23, 36, 5);
    ctx.fillStyle = outline;
    ctx.fillRect(cx - 47, cy + 14, 34, 11);
    ctx.fillStyle = '#754c28';
    ctx.fillRect(cx - 46, cy + 15, 32, 9);
    ctx.fillStyle = '#9e6d3f';
    ctx.fillRect(cx - 46, cy + 15, 32, 2);
    ctx.fillStyle = '#e04f48';
    ctx.fillRect(cx - 42, cy + 13, 5, 3);
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(cx - 33, cy + 13, 5, 3);
    ctx.fillStyle = '#7ec45a';
    ctx.fillRect(cx - 24, cy + 13, 5, 3);
    ctx.fillStyle = '#472c18';
    ctx.fillRect(cx - 46, cy + 6, 2, 10);
    ctx.fillRect(cx - 16, cy + 6, 2, 10);
    ctx.fillStyle = outline;
    ctx.fillRect(cx - 49, cy + 2, 38, 8);
    for (let ax = 0; ax < 36; ax += 6) {
      ctx.fillStyle = (ax / 6) % 2 === 0 ? '#c43e3b' : '#f7efe0';
      ctx.fillRect(cx - 48 + ax, cy + 3, 6, 6);
    }
    if (isWinter) {
      ctx.fillStyle = 'rgba(240, 248, 255, 0.85)';
      ctx.fillRect(cx - 48, cy + 3, 36, 2);
    }
    return;
  }

  // House / Keep
  const bx = st.cx;
  const by = st.by;
  const w = st.w;
  const h = st.h;
  const hw = Math.floor(w / 2);
  const roof = st.roof;
  const isStone = Boolean(st.isStone);
  const roofHi = shadeHex(roof, 1.22);
  const roofDk = shadeHex(roof, 0.72);
  const wallBase = isStone ? '#9aa3a6' : '#dec49c';
  const wallHi = isStone ? '#b5bfc2' : '#ecd6b4';
  const wallShade = isStone ? '#768085' : '#bf9e74';
  const trimWood = isStone ? '#4d5459' : '#633e22';

  ctx.fillStyle = 'rgba(20, 24, 20, 0.28)';
  ctx.fillRect(bx - hw - 2, by - 2, w + 4, 6);
  ctx.fillRect(bx - hw - 4, by - 1, w + 8, 4);

  ctx.fillStyle = outline;
  ctx.fillRect(bx - hw, by - h, w, h);
  ctx.fillStyle = wallBase;
  ctx.fillRect(bx - hw + 1, by - h + 1, w - 2, h - 2);
  ctx.fillStyle = wallHi;
  ctx.fillRect(bx - hw + 2, by - h + 2, Math.floor(w * 0.35), h - 7);
  ctx.fillStyle = wallShade;
  ctx.fillRect(bx + hw - 7, by - h + 2, 6, h - 7);
  ctx.fillStyle = isStone ? 'rgba(42, 48, 54, 0.2)' : 'rgba(92, 58, 32, 0.16)';
  for (let wy = by - h + 6; wy < by - 6; wy += 5) {
    ctx.fillRect(bx - hw + 2, wy, w - 4, 1);
  }
  if (isStone) {
    ctx.fillStyle = 'rgba(42, 48, 54, 0.18)';
    for (let wy = by - h + 6; wy < by - 6; wy += 10) {
      for (let wx = bx - hw + 6; wx < bx + hw - 4; wx += 9) {
        ctx.fillRect(wx, wy, 1, 5);
        ctx.fillRect(wx + 4, wy + 5, 1, 5);
      }
    }
  }
  ctx.fillStyle = stoneOutline;
  ctx.fillRect(bx - hw, by - 5, w, 5);
  ctx.fillStyle = '#7e878a';
  ctx.fillRect(bx - hw + 1, by - 4, w - 2, 3);
  ctx.fillStyle = '#a4adb0';
  ctx.fillRect(bx - hw + 1, by - 4, w - 2, 1);
  ctx.fillStyle = trimWood;
  ctx.fillRect(bx - hw + 1, by - h + 1, 3, h - 6);
  ctx.fillRect(bx + hw - 4, by - h + 1, 3, h - 6);
  if (!isStone) {
    ctx.fillRect(bx - hw + 2, by - h + 7, w - 4, 2);
  }
  ctx.fillStyle = 'rgba(28, 18, 12, 0.34)';
  ctx.fillRect(bx - hw + 1, by - h + 1, w - 2, 3);

  if (st.hasChimney) {
    const chx = bx + hw - 13;
    const chy = by - h - 25;
    ctx.fillStyle = stoneOutline;
    ctx.fillRect(chx, chy, 7, 13);
    ctx.fillStyle = '#606970';
    ctx.fillRect(chx + 1, chy + 1, 5, 11);
    ctx.fillStyle = '#828d94';
    ctx.fillRect(chx - 1, chy - 1, 9, 3);
  }

  const rw = hw + 4;
  ctx.fillStyle = outline;
  ctx.fillRect(bx - rw, by - h - 6, rw * 2, 8);
  ctx.fillRect(bx - rw + 3, by - h - 11, rw * 2 - 6, 6);
  ctx.fillRect(bx - rw + 6, by - h - 16, rw * 2 - 12, 6);
  ctx.fillRect(bx - rw + 10, by - h - 20, rw * 2 - 20, 5);
  ctx.fillStyle = roofDk;
  ctx.fillRect(bx - rw + 1, by - h - 5, rw * 2 - 2, 6);
  ctx.fillStyle = roof;
  ctx.fillRect(bx - rw + 4, by - h - 10, rw * 2 - 8, 5);
  ctx.fillRect(bx - rw + 7, by - h - 15, rw * 2 - 14, 5);
  ctx.fillStyle = roofHi;
  ctx.fillRect(bx - rw + 11, by - h - 19, rw * 2 - 22, 4);
  ctx.fillStyle = roof;
  ctx.fillRect(bx - rw + 1, by - h - 5, rw - 1, 5);
  ctx.fillStyle = roofHi;
  ctx.fillRect(bx - rw + 4, by - h - 10, rw - 4, 5);
  ctx.fillRect(bx - rw + 7, by - h - 15, rw - 7, 4);
  ctx.fillStyle = 'rgba(26, 16, 10, 0.24)';
  for (let sx = -rw + 5; sx < rw - 3; sx += 5) {
    ctx.fillRect(bx + sx, by - h - 3, 1, 4);
    if (Math.abs(sx) < rw - 5) ctx.fillRect(bx + sx + 2, by - h - 8, 1, 4);
    if (Math.abs(sx) < rw - 8) ctx.fillRect(bx + sx, by - h - 13, 1, 4);
  }
  ctx.fillStyle = shadeHex(roof, 0.56);
  ctx.fillRect(bx - rw + 1, by - h, rw * 2 - 2, 2);
  ctx.fillStyle = isWinter ? '#f0f7ff' : '#f2e4ce';
  ctx.fillRect(bx - rw + 11, by - h - 19, rw * 2 - 22, 1);

  if (isWinter) {
    ctx.fillStyle = 'rgba(238, 246, 255, 0.9)';
    ctx.fillRect(bx - rw + 9, by - h - 18, rw * 2 - 18, 3);
    ctx.fillRect(bx - rw + 5, by - h - 13, Math.floor(rw * 1.1), 3);
    ctx.fillStyle = 'rgba(216, 232, 248, 0.78)';
    ctx.fillRect(bx - rw + 2, by - h - 5, rw * 2 - 4, 2);
  }

  if (st.isKeep) {
    for (let mx = bx - hw + 4; mx <= bx + hw - 10; mx += 10) {
      ctx.fillStyle = stoneOutline;
      ctx.fillRect(mx, by - h - 22, 6, 4);
      ctx.fillStyle = '#9aa8b3';
      ctx.fillRect(mx + 1, by - h - 21, 4, 2);
    }
  }
  if (st.bannerCol) {
    ctx.fillStyle = '#302016';
    ctx.fillRect(bx - 13, by - 21, 4, 12);
    ctx.fillRect(bx + 9, by - 21, 4, 12);
    ctx.fillStyle = st.bannerCol;
    ctx.fillRect(bx - 12, by - 20, 2, 9);
    ctx.fillRect(bx + 10, by - 20, 2, 9);
    ctx.fillStyle = '#f0cc66';
    ctx.fillRect(bx - 12, by - 14, 2, 2);
    ctx.fillRect(bx + 10, by - 14, 2, 2);
  }

  const dw = st.isKeep ? 14 : 10;
  const dh = st.isKeep ? 18 : 14;
  ctx.fillStyle = outline;
  ctx.fillRect(bx - Math.floor(dw / 2) - 1, by - dh - 1, dw + 2, dh + 1);
  ctx.fillRect(bx - Math.floor(dw / 2) + 1, by - dh - 2, dw - 2, 2);
  ctx.fillStyle = '#5c381f';
  ctx.fillRect(bx - Math.floor(dw / 2), by - dh, dw, dh);
  ctx.fillStyle = '#734828';
  ctx.fillRect(bx - Math.floor(dw / 2) + 1, by - dh, 3, dh - 1);
  ctx.fillStyle = '#3b2210';
  ctx.fillRect(bx, by - dh + 1, 1, dh - 2);
  ctx.fillStyle = '#ecc966';
  ctx.fillRect(bx + 2, by - 7, 2, 2);
  ctx.fillStyle = '#a0a9ab';
  ctx.fillRect(bx - Math.floor(dw / 2) - 2, by - 1, dw + 4, 2);

  const winColor = lit ? '#ffdc6e' : '#5884a3';
  const winHi = lit ? '#fff5c8' : '#8cb9d9';
  const winY = by - h + (st.isKeep ? 12 : 9);
  const winXs = st.isKeep
    ? [bx - hw + 8, bx - hw + 22, bx + hw - 30, bx + hw - 16]
    : [bx - hw + 6, bx + hw - 14];
  for (const wx of winXs) {
    if (lit) {
      ctx.fillStyle = 'rgba(255, 206, 94, 0.22)';
      ctx.fillRect(wx - 2, winY - 2, 12, 12);
    }
    ctx.fillStyle = shadeHex(roof, 0.78);
    ctx.fillRect(wx - 2, winY, 2, 8);
    ctx.fillRect(wx + 8, winY, 2, 8);
    ctx.fillStyle = outline;
    ctx.fillRect(wx - 1, winY - 1, 10, 10);
    ctx.fillStyle = winColor;
    ctx.fillRect(wx, winY, 8, 8);
    ctx.fillStyle = winHi;
    ctx.fillRect(wx + 1, winY + 1, 3, 3);
    ctx.fillStyle = '#52341c';
    ctx.fillRect(wx + 3, winY, 1, 8);
    ctx.fillRect(wx, winY + 3, 8, 1);
    ctx.fillStyle = '#855a36';
    ctx.fillRect(wx - 2, winY + 8, 12, 2);
  }

  if (st.label) {
    ctx.font = 'bold 6px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#140e0a';
    ctx.fillText(st.label, bx + 1, by - h - (st.isKeep ? 26 : 23));
    ctx.fillStyle = '#ffebb0';
    ctx.fillText(st.label, bx, by - h - (st.isKeep ? 27 : 24));
  }
}

/**
 * Draws rich, textured pixel-art buildings for distant human villages & small kingdoms
 * matching the player village's visual quality while preserving exact npcLife door anchors.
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
  drawDistantSettlementPlaza(ctx, centerTx, centerTy, isWinter);
  const structs = getDistantSettlementStructures(centerTx, centerTy, kind, name, accentRoof);
  for (let i = 0; i < structs.length; i++) {
    drawDistantSettlementStructureItem(ctx, structs[i], isNight, isWinter);
  }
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

/**
 * Unified lightweight render descriptor shared by BOTH player's village villagers
 * and distant villages/kingdoms NPCs so the entire living world uses one consistent,
 * richly shaded pixel-art character template with zero cache bloat.
 */
export interface UnifiedVillagerDrawParams {
  role: string;
  isChild: boolean;
  isElder?: boolean;
  skinColor: string;
  hairColor: string;
  hairStyle?: 'short' | 'bob' | 'long' | 'spiky';
  tunicColor: string;
  pantsColor?: string;
  accentColor: string;
  badgeColor?: string;
  facing: 'down' | 'up' | 'left' | 'right';
  moving: boolean;
  animTime: number;
  phaseOffset: number;
  faction?: FactionId;
  activity?: string;
  carryingTorch?: boolean;
  speechText?: string;
  speechTimer?: number;
  name?: string;
  /** Optional displacement-gated walk phase (overrides animTime * 9 when provided). */
  walkPhase?: number;
  /** Optional lightweight role identity overlay reusing the exact base walk cycle. */
  roleOverlay?: 'imperial_guard' | 'bandit' | 'bandit_child' | 'hero' | 'road_worker';
  /** Secondary garment color (e.g. Hero cape, Bandit scarf/mask). */
  overlayColor?: string;
  /** Tertiary accent (e.g. weapon blade tint / plume). */
  overlayAccent?: string;
  /** Brief attack slash intensity (0..1) for Hero combat swing. */
  attackFlash?: number;
  /** Render compact seated bent-leg pose aligned atop bench/chair seat. */
  sitting?: boolean;
}

/**
 * Single unified high-craft pixel-art villager/NPC renderer:
 * - Warm chamfered outlines (no harsh blocky square corners!)
 * - Grounded shadow strictly planted at footY (never floating!)
 * - Layered shading, role accessories, hair styles, directional facing, and village accent trim
 * - Consistent Math.floor integer coordinates for jitter-free motion
 */
export function drawUnifiedVillagerSprite(
  ctx: CanvasRenderingContext2D,
  p: UnifiedVillagerDrawParams,
  screenX: number,
  footY: number,
  animTime: number,
  isWinter: boolean,
  showLabel: boolean,
  distLod: 0 | 1 = 0,
  labelOffsetY = 0,
  season?: 'Spring' | 'Sakura' | 'Summer' | 'Autumn' | 'Winter'
): void {
  const x = Math.floor(screenX);
  const y = Math.floor(footY);
  const isChild = p.isChild;
  const facingLeft = p.facing === 'left';
  const facingUp = p.facing === 'up';
  const facingSide = p.facing === 'left' || p.facing === 'right';
  const phase = p.walkPhase !== undefined ? p.walkPhase : animTime * NPC_WALK_PHASE_SPEED + p.phaseOffset;
  const overlay = p.roleOverlay;
  const step = sampleNpcWalkStep(phase, p.moving);
  // Subtle nimble step bounce for Anak Bandit without drifting foot shadow
  const childBounce = overlay === 'bandit_child' && p.moving && step !== 0 ? -1 : 0;
  const idleBreath = !p.moving && distLod === 0 ? Math.round(Math.sin(animTime * 2.0 + p.phaseOffset) * 0.48 * 2) / 2 : 0;
  const bob = sampleNpcWalkBob(phase, p.moving) + childBounce;
  const outline = '#3b281d';

  const bodyW = isChild ? 9 : 11;
  const halfBW = bodyW >> 1;
  const bodyH = isChild ? 9 : 11;
  const headW = isChild ? 9 : 11;
  const headH = isChild ? 8 : 9;
  const halfHW = headW >> 1;

  // Feet touch strictly at footY (y); shadow is anchored directly under boots or hips when sitting
  const isSitting = Boolean(p.sitting);
  const sitLift = isSitting ? 1 : 0;
  const legTop = y - 5 + (isSitting ? 0 : bob) + sitLift;
  const bodyTop = legTop - bodyH + 1 + (isSitting ? 0 : idleBreath);
  const headTopPx = bodyTop - headH + 1;

  // 1. Grounded chamfered contact shadow (scales subtly with stride bounce)
  ctx.fillStyle = 'rgba(24, 30, 26, 0.30)';
  if (isSitting) {
    ctx.fillRect(x - 5, y - 4, 10, 3);
  } else {
    const shScale = p.moving ? Math.max(0.84, 1 + bob * 0.08) : 1;
    const shW = Math.round((isChild ? 11 : 13) * shScale);
    const shX = x - (shW >> 1);
    ctx.fillRect(shX + 1, y - 2, shW - 2, 4);
    ctx.fillRect(shX, y - 1, shW, 2);
  }

  // 2. Animated legs & shaded leather boots (compact bent seated legs when sitting!)
  const pantsCol = p.pantsColor ?? '#4f3b2e';
  const pantsDk = shadeHex(pantsCol, 0.76);
  const lOff = isSitting ? 0 : step > 0 ? -1 : 0;
  const rOff = isSitting ? 0 : step < 0 ? -1 : 0;
  if (isSitting) {
    const kneeShift = facingSide ? (facingLeft ? -2 : 2) : 0;
    ctx.fillStyle = outline;
    ctx.fillRect(x - 4 + kneeShift, legTop, 4, 3);
    ctx.fillRect(x + 0 + kneeShift, legTop, 4, 3);
    ctx.fillStyle = pantsCol;
    ctx.fillRect(x - 3 + kneeShift, legTop, 2, 2);
    ctx.fillStyle = pantsDk;
    ctx.fillRect(x + 1 + kneeShift, legTop, 2, 2);
    ctx.fillStyle = '#5e3d24';
    ctx.fillRect(x - 3 + kneeShift, legTop + 2, 3, 2);
    ctx.fillStyle = '#472d1a';
    ctx.fillRect(x + 1 + kneeShift, legTop + 2, 3, 2);
  } else {
    // Smooth alternate leg stride & knee lift when walking
    const sideSwing = facingSide ? Math.round(step * 1.1) : 0;
    ctx.fillStyle = outline;
    ctx.fillRect(x - 4 + sideSwing, legTop + lOff, 4, 5);
    ctx.fillRect(x + 0 - sideSwing, legTop + rOff, 4, 5);
    ctx.fillStyle = pantsCol;
    ctx.fillRect(x - 3 + sideSwing, legTop + lOff, 2, 3);
    ctx.fillStyle = pantsDk;
    ctx.fillRect(x + 1 - sideSwing, legTop + rOff, 2, 3);
    // Boots
    ctx.fillStyle = '#5e3d24';
    ctx.fillRect(x - 3 + sideSwing, legTop + 3 + lOff, 3, 2);
    ctx.fillStyle = '#472d1a';
    ctx.fillRect(x + 1 - sideSwing, legTop + 3 + rOff, 3, 2);
  }

  // 2b. Role back-layer props (cape / trailing scarf / weapon behind torso when facing up)
  if (overlay === 'hero' && !p.isChild) {
    const capeCol = p.isElder ? '#6f7785' : p.overlayColor ?? '#2d7dd2';
    const capeSway = p.moving ? (step > 0 ? 1 : step < 0 ? -1 : 0) : 0;
    if (!facingUp) {
      if (facingSide) {
        const cx = facingLeft ? x + halfBW - 1 : x - halfBW - 4;
        const tailLift = p.moving && step !== 0 ? 1 : 0;
        ctx.fillStyle = shadeHex(capeCol, 0.78);
        ctx.fillRect(cx + (facingLeft ? capeSway : -capeSway), bodyTop + 1, 5, p.isElder ? 10 : 12);
        // Fluttering cape tip pixel when Hero moves
        if (p.moving && !p.isElder) {
          ctx.fillStyle = shadeHex(capeCol, 0.92);
          ctx.fillRect(cx + (facingLeft ? 2 + capeSway : -1 - capeSway), bodyTop + 11 - tailLift, 4, 2);
        }
      } else {
        ctx.fillStyle = shadeHex(capeCol, 0.82);
        ctx.fillRect(x - halfBW - 1 + (p.moving ? capeSway : 0), bodyTop + 1, bodyW + 2, p.isElder ? 10 : 12);
      }
    }
    if (facingUp) {
      const wx = x + halfBW + 1;
      const wy = bodyTop - 6 + rOff;
      if (p.isElder) {
        ctx.fillStyle = '#6e4c2e';
        ctx.fillRect(wx, bodyTop + 2 + rOff, 2, 11);
      } else {
        ctx.fillStyle = p.overlayAccent ?? '#e0f7fa';
        ctx.fillRect(wx, wy, 2, 14);
        ctx.fillStyle = '#ffd54f';
        ctx.fillRect(wx - 1, wy + 10, 4, 2);
      }
    }
  } else if (overlay === 'imperial_guard' && facingUp) {
    const sx = x + halfBW + 1 + (p.moving ? (step > 0 ? 1 : step < 0 ? -1 : 0) : 0);
    const syOff = rOff;
    ctx.fillStyle = '#6e4c2e';
    ctx.fillRect(sx, bodyTop - 8 + syOff, 2, 20);
    ctx.fillStyle = '#e6f0fa';
    ctx.fillRect(sx - 1, bodyTop - 11 + syOff, 4, 3);
  } else if (overlay === 'bandit' && facingUp) {
    const bx = x + halfBW + 1;
    ctx.fillStyle = '#b8c4cf';
    ctx.fillRect(bx, bodyTop + 2 + rOff, 2, 8);
    ctx.fillStyle = '#eef6ff';
    ctx.fillRect(bx, bodyTop + 2 + rOff, 2, 2);
  } else if (overlay === 'road_worker' && facingUp) {
    const workSwing = (p.attackFlash ?? 0) > 0 ? Math.round(Math.sin(animTime * 14) * 3) : 0;
    const sx = x + halfBW + 1;
    ctx.fillStyle = '#6e4c2e';
    ctx.fillRect(sx, bodyTop - 3 + rOff + workSwing, 2, 13);
    ctx.fillStyle = '#cfd8dc';
    ctx.fillRect(sx - 1, bodyTop - 5 + rOff + workSwing, 4, 3);
  }

  // 3. Arms swinging gently beside torso
  if (!facingSide) {
    const armCol = shadeHex(p.tunicColor, 0.88);
    ctx.fillStyle = outline;
    ctx.fillRect(x - halfBW - 3, bodyTop + 1 + rOff, 3, 7);
    ctx.fillRect(x + halfBW, bodyTop + 1 + lOff, 3, 7);
    ctx.fillStyle = armCol;
    ctx.fillRect(x - halfBW - 2, bodyTop + 2 + rOff, 2, 4);
    ctx.fillRect(x + halfBW, bodyTop + 2 + lOff, 2, 4);
    ctx.fillStyle = p.skinColor;
    ctx.fillRect(x - halfBW - 2, bodyTop + 5 + rOff, 2, 2);
    ctx.fillRect(x + halfBW, bodyTop + 5 + lOff, 2, 2);
  }

  // 4. Outlined tunic / robe / armor with chamfered rounded silhouette & cel shading
  const tunicHi = shadeHex(p.tunicColor, 1.18);
  const tunicDk = shadeHex(p.tunicColor, 0.78);
  ctx.fillStyle = outline;
  ctx.fillRect(x - halfBW, bodyTop - 1, bodyW, bodyH + 2);
  ctx.fillRect(x - halfBW - 1, bodyTop, bodyW + 2, bodyH);
  ctx.fillStyle = p.tunicColor;
  ctx.fillRect(x - halfBW, bodyTop, bodyW, bodyH);

  // Left sunlit highlight & right cel shadow fold (skip only in far crowd LOD)
  if (distLod === 0) {
    ctx.fillStyle = tunicHi;
    ctx.fillRect(x - halfBW + 1, bodyTop + 1, 3, Math.max(2, bodyH - 4));
    ctx.fillStyle = tunicDk;
    ctx.fillRect(x + halfBW - 3, bodyTop + 1, 2, Math.max(2, bodyH - 4));
  }

  // Role-specific torso detail (apron / tabard / mantle / chestplate)
  const role = p.role;
  if (role === 'cook') {
    ctx.fillStyle = '#f5efe2';
    ctx.fillRect(x - 3, bodyTop + 2, 6, bodyH - 2);
  } else if (role === 'blacksmith' || role === 'weaponsmith') {
    ctx.fillStyle = '#5c3c24';
    ctx.fillRect(x - 3, bodyTop + 1, 6, bodyH - 1);
  } else if (role === 'farmer') {
    ctx.fillStyle = '#526b39';
    ctx.fillRect(x - 3, bodyTop + 3, 6, bodyH - 3);
    ctx.fillRect(x - 3, bodyTop, 2, 4);
    ctx.fillRect(x + 1, bodyTop, 2, 4);
  } else if (role === 'guard' || role === 'soldier') {
    ctx.fillStyle = '#9aa8b5';
    ctx.fillRect(x - 3, bodyTop + 1, 6, 5);
    ctx.fillStyle = p.accentColor;
    ctx.fillRect(x - 1, bodyTop + 1, 2, bodyH - 2);
  } else if (role === 'emperor' || role === 'monarch' || role === 'royal') {
    ctx.fillStyle = p.accentColor;
    ctx.fillRect(facingLeft ? x + 2 : x - halfBW, bodyTop, 2, bodyH);
    ctx.fillRect(x - halfBW, bodyTop + bodyH - 2, bodyW, 2);
  }

  // Distinct role torso overlays (preserving exact base body silhouette & walk cycle)
  if (overlay === 'imperial_guard') {
    if (facingUp) {
      ctx.fillStyle = '#214475';
      ctx.fillRect(x - halfBW + 1, bodyTop + 1, bodyW - 2, bodyH - 2);
      ctx.fillStyle = '#dce6f2';
      ctx.fillRect(x - 1, bodyTop + 2, 2, 5);
    } else {
      ctx.fillStyle = '#dce6f2';
      ctx.fillRect(x - 3, bodyTop + 1, 6, 4);
      ctx.fillStyle = '#2c5a99';
      ctx.fillRect(x - 1, bodyTop + 1, 2, bodyH - 2);
    }
  } else if (overlay === 'hero' && !p.isChild) {
    const capeCol = p.isElder ? '#6f7785' : p.overlayColor ?? '#2d7dd2';
    if (facingUp) {
      ctx.fillStyle = capeCol;
      ctx.fillRect(x - halfBW, bodyTop, bodyW, bodyH + 1);
      if (!p.isElder) {
        ctx.fillStyle = '#f5c842';
        ctx.fillRect(x - 2, bodyTop + 2, 4, 2);
      }
    } else if (!p.isElder) {
      ctx.fillStyle = '#f5c842';
      ctx.fillRect(x - halfBW, bodyTop, bodyW, 2);
      ctx.fillRect(x - 1, bodyTop + 2, 2, 4);
    }
  } else if (overlay === 'bandit' || overlay === 'bandit_child') {
    const scarfCol = p.overlayColor ?? '#8c2238';
    ctx.fillStyle = scarfCol;
    ctx.fillRect(x - halfBW, bodyTop, bodyW, 2);
    if (overlay === 'bandit' && facingSide) {
      const flutter = p.moving && step !== 0 ? 1 : 0;
      const tailLen = p.moving ? 4 + flutter : 2;
      const tx = facingLeft ? x + halfBW : x - halfBW - tailLen;
      ctx.fillRect(tx, bodyTop + 1 + flutter, tailLen, 2);
      if (p.moving) {
        ctx.fillRect(facingLeft ? tx + tailLen - 1 : tx - 1, bodyTop + 2 + flutter, 2, 1);
      }
    } else if (overlay === 'bandit' && facingUp) {
      const flutter = p.moving && step !== 0 ? 1 : 0;
      ctx.fillRect(x - 2 + (p.moving ? (step > 0 ? 1 : -1) : 0), bodyTop + 2, 4, 3 + flutter);
    }
  }

  // Belt & brass buckle + subtle village emblem trim on shoulder
  ctx.fillStyle = '#54351f';
  ctx.fillRect(x - halfBW, bodyTop + bodyH - 4, bodyW, 2);
  ctx.fillStyle = p.accentColor;
  ctx.fillRect(x - 1, bodyTop + bodyH - 4, 2, 2);
  if (p.badgeColor && distLod === 0) {
    ctx.fillStyle = p.badgeColor;
    ctx.fillRect(facingLeft ? x - halfBW + 1 : x + halfBW - 3, bodyTop + 1, 2, 2);
  }

  // Seasonal warm scarf / autumn shawl
  if (isWinter && p.activity !== 'sleeping') {
    ctx.fillStyle = role === 'guard' || role === 'soldier' ? '#b83c3c' : '#d47048';
    ctx.fillRect(x - halfBW, bodyTop, bodyW, 2);
    ctx.fillRect(x + 2, bodyTop + 2, 2, 4);
  } else if (season === 'Autumn' && p.activity !== 'sleeping' && (role === 'citizen' || role === 'villager')) {
    ctx.fillStyle = '#c98e42';
    ctx.fillRect(x - halfBW, bodyTop, bodyW, 2);
  }

  // 5. Chamfered rounded pixel-art head + warm jaw shade
  ctx.fillStyle = outline;
  ctx.fillRect(x - halfHW, headTopPx - 1, headW, headH + 2);
  ctx.fillRect(x - halfHW - 1, headTopPx, headW + 2, headH);
  ctx.fillStyle = p.skinColor;
  ctx.fillRect(x - halfHW, headTopPx, headW, headH);
  if (distLod === 0) {
    ctx.fillStyle = shadeHex(p.skinColor, 0.87);
    ctx.fillRect(x - halfHW + 1, headTopPx + headH - 2, headW - 2, 2);
  }

  // 6. Hair styles / Role headwear with highlight streaks
  const hairCol = p.hairColor;
  const hairHi = shadeHex(hairCol, 1.24);
  const hairDk = shadeHex(hairCol, 0.72);
  if (facingUp) {
    ctx.fillStyle = outline;
    ctx.fillRect(x - halfHW, headTopPx - 2, headW, headH + 1);
    ctx.fillStyle = hairCol;
    ctx.fillRect(x - halfHW, headTopPx - 1, headW, headH - 1);
    ctx.fillStyle = hairDk;
    ctx.fillRect(x - halfHW, headTopPx + headH - 3, headW, 2);
    if (p.hairStyle === 'long') {
      ctx.fillStyle = hairCol;
      ctx.fillRect(x - halfHW, headTopPx + headH - 2, headW, 5);
    }
  } else if (role === 'emperor' || role === 'monarch' || role === 'royal') {
    ctx.fillStyle = hairCol;
    ctx.fillRect(x - halfHW, headTopPx, headW, 3);
    ctx.fillStyle = '#6c4d1f';
    ctx.fillRect(x - 5, headTopPx - 4, 10, 5);
    ctx.fillStyle = '#efd06c';
    ctx.fillRect(x - 4, headTopPx - 3, 8, 3);
    ctx.fillRect(x - 4, headTopPx - 5, 2, 2);
    ctx.fillRect(x - 1, headTopPx - 5, 2, 2);
    ctx.fillRect(x + 2, headTopPx - 5, 2, 2);
    ctx.fillStyle = '#e04f48';
    ctx.fillRect(x - 1, headTopPx - 2, 2, 1);
  } else if (overlay === 'imperial_guard' || overlay === 'bandit') {
    // Headgear and moving weapons are drawn crisply in section 8b (zero double-draw).
  } else if (role === 'soldier' || role === 'guard') {
    ctx.fillStyle = '#404a54';
    ctx.fillRect(x - halfHW - 1, headTopPx - 1, headW + 2, 5);
    ctx.fillStyle = '#aebbc7';
    ctx.fillRect(x - halfHW, headTopPx, headW, 4);
    ctx.fillStyle = '#d4e0eb';
    ctx.fillRect(x - halfHW + 1, headTopPx, 4, 2);
    // Helmet plume
    ctx.fillStyle = '#c94c42';
    ctx.fillRect(x - 1, headTopPx - 4, 2, 3);
    // Spear with gleaming tip
    const sx = facingLeft ? x - halfBW - 3 : x + halfBW + 1;
    ctx.fillStyle = '#734e2c';
    ctx.fillRect(sx, bodyTop - 9, 2, 21);
    ctx.fillStyle = '#e0ecf5';
    ctx.fillRect(sx - 1, bodyTop - 12, 4, 3);
  } else if (role === 'farmer') {
    ctx.fillStyle = '#614420';
    ctx.fillRect(x - 8, headTopPx, 16, 3);
    ctx.fillStyle = '#dfb968';
    ctx.fillRect(x - 7, headTopPx + 1, 14, 2);
    ctx.fillRect(x - 5, headTopPx - 2, 10, 3);
    ctx.fillStyle = p.accentColor;
    ctx.fillRect(x - 5, headTopPx, 10, 1);
  } else if (role === 'cook') {
    ctx.fillStyle = '#5c4e40';
    ctx.fillRect(x - 5, headTopPx - 5, 10, 6);
    ctx.fillStyle = '#f7f2e6';
    ctx.fillRect(x - 4, headTopPx - 4, 8, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 3, headTopPx - 4, 3, 2);
  } else if (role === 'priest') {
    ctx.fillStyle = hairCol;
    ctx.fillRect(x - halfHW, headTopPx, headW, 3);
    ctx.fillStyle = '#ebd278';
    ctx.fillRect(x - 4, headTopPx - 1, 8, 2);
    ctx.fillRect(x - 1, headTopPx - 4, 2, 3);
  } else {
    ctx.fillStyle = outline;
    ctx.fillRect(x - halfHW, headTopPx - 2, headW, 5);
    ctx.fillStyle = hairCol;
    ctx.fillRect(x - halfHW, headTopPx - 1, headW, 4);
    if (distLod === 0) {
      ctx.fillStyle = hairHi;
      ctx.fillRect(x - halfHW + 1, headTopPx - 1, 4, 2);
    }
    if (p.hairStyle === 'bob') {
      ctx.fillStyle = hairCol;
      ctx.fillRect(x - halfHW - 1, headTopPx + 2, 2, 5);
      ctx.fillRect(x + halfHW - 1, headTopPx + 2, 2, 5);
    } else if (p.hairStyle === 'long') {
      ctx.fillStyle = hairCol;
      ctx.fillRect(x - halfHW - 1, headTopPx + 2, 2, 9);
      ctx.fillRect(x + halfHW - 1, headTopPx + 2, 2, 9);
    } else if (p.hairStyle === 'spiky') {
      ctx.fillStyle = hairHi;
      ctx.fillRect(x - 3, headTopPx - 3, 2, 2);
      ctx.fillRect(x + 1, headTopPx - 3, 2, 2);
    }
    // Gentle spring/sakura blossom hairpin
    if (
      distLod === 0 &&
      (season === 'Spring' || season === 'Sakura') &&
      !isWinter &&
      (role === 'citizen' || role === 'child' || role === 'villager')
    ) {
      ctx.fillStyle = season === 'Sakura' ? '#f9a8d4' : '#f2bcc8';
      ctx.fillRect(x + 2, headTopPx - 1, 2, 2);
    }
  }

  // Elder silver beard
  if (p.isElder && !facingUp && distLod === 0) {
    ctx.fillStyle = '#d4dbe0';
    ctx.fillRect(x - 3, headTopPx + headH - 2, 6, 4);
    ctx.fillRect(x - 2, headTopPx + headH + 1, 4, 2);
  }

  // 7. Expressive eyes & rosy cheeks (full LOD, front/side facing)
  if (distLod === 0 && !facingUp) {
    const eyeY = headTopPx + Math.floor(headH * 0.52);
    if (facingSide) {
      const ex = facingLeft ? x - 3 : x + 2;
      ctx.fillStyle = '#2c1e16';
      ctx.fillRect(ex, eyeY, 2, 2);
      ctx.fillStyle = '#fffdf5';
      ctx.fillRect(facingLeft ? ex : ex + 1, eyeY, 1, 1);
    } else {
      ctx.fillStyle = '#2c1e16';
      ctx.fillRect(x - 3, eyeY, 2, 2);
      ctx.fillRect(x + 2, eyeY, 2, 2);
      ctx.fillStyle = '#fffdf5';
      ctx.fillRect(x - 3, eyeY, 1, 1);
      ctx.fillRect(x + 2, eyeY, 1, 1);
      ctx.fillStyle = 'rgba(224, 128, 122, 0.34)';
      ctx.fillRect(x - 4, eyeY + 2, 2, 1);
      ctx.fillRect(x + 3, eyeY + 2, 2, 1);
    }
  }

  // 8. Visible handheld torch / lantern outdoors at night
  if (p.carryingTorch && p.activity !== 'sleeping') {
    const tx = facingLeft ? x - halfBW - 3 : x + halfBW + 1;
    const ty = bodyTop + 1;
    ctx.fillStyle = '#6f4b2f';
    ctx.fillRect(tx, ty, 2, 9);
    const flick = distLod === 0 && Math.sin(animTime * 11 + p.phaseOffset) > 0 ? 1 : 0;
    ctx.fillStyle = p.faction === 'high_elf' ? '#7debd0' : p.faction === 'dark_elf' ? '#c98ef2' : '#f2953f';
    ctx.fillRect(tx - 1, ty - 3 - flick, 4, 4);
    ctx.fillStyle = '#fff1bd';
    ctx.fillRect(tx, ty - 2 - flick, 2, 2);
  }

  // 8b. Crisp 4-direction role headgear, face mask & swinging weapon overlays
  if (overlay === 'imperial_guard') {
    // Soldier steel helmet in ALL 4 directions (including up!)
    ctx.fillStyle = '#24303d';
    ctx.fillRect(x - halfHW - 1, headTopPx - 2, headW + 2, facingUp ? 7 : 5);
    ctx.fillStyle = '#c8d6e5';
    ctx.fillRect(x - halfHW, headTopPx - 1, headW, facingUp ? 5 : 4);
    ctx.fillStyle = '#eef5fc';
    ctx.fillRect(x - halfHW + 1, headTopPx - 1, 4, 2);
    // Crisp blue/gold helmet plume
    ctx.fillStyle = p.overlayAccent ?? '#3b82d6';
    ctx.fillRect(x - 1, headTopPx - 4, 3, 3);
    if (facingSide) {
      ctx.fillRect(x + (facingLeft ? 1 : -3), headTopPx - 3, 2, 2);
    }
    // Moving spear/short halberd with subtle 1px step-synced sway (front/side views; back drawn earlier)
    if (!facingUp) {
      const spearSwing = p.moving ? (step > 0 ? 1 : step < 0 ? -1 : 0) : 0;
      const sx = (facingLeft ? x - halfBW - 3 : x + halfBW + 1) + (facingLeft ? -spearSwing : spearSwing);
      const syOff = rOff;
      ctx.fillStyle = '#6e4c2e';
      ctx.fillRect(sx, bodyTop - 8 + syOff, 2, 20);
      ctx.fillStyle = '#e6f0fa';
      ctx.fillRect(sx - 1, bodyTop - 11 + syOff, 4, 3);
    }
  } else if (overlay === 'bandit') {
    const scarfCol = p.overlayColor ?? '#8c2238';
    // Dark stealth hood across all 4 directions
    ctx.fillStyle = '#1b181f';
    ctx.fillRect(x - halfHW - 1, headTopPx - 2, headW + 2, facingUp ? headH + 1 : 5);
    ctx.fillStyle = '#2d2933';
    ctx.fillRect(x - halfHW, headTopPx - 1, headW, facingUp ? headH - 1 : 4);
    // Maroon / deep purple face mask covering mouth & lower jaw
    if (!facingUp) {
      ctx.fillStyle = scarfCol;
      if (facingSide) {
        const mx = facingLeft ? x - halfHW : x;
        ctx.fillRect(mx, headTopPx + headH - 3, halfHW + 1, 3);
      } else {
        ctx.fillRect(x - halfHW + 1, headTopPx + headH - 3, headW - 2, 3);
      }
      // Small dagger/short blade moving with stride
      const bx = facingLeft ? x - halfBW - 3 : x + halfBW + 1;
      ctx.fillStyle = '#b8c4cf';
      ctx.fillRect(bx, bodyTop + 1 + rOff, 2, 8);
      ctx.fillStyle = '#eef6ff';
      ctx.fillRect(bx, bodyTop + 1 + rOff, 2, 2);
      ctx.fillStyle = '#4a3121';
      ctx.fillRect(bx - 1, bodyTop + 7 + rOff, 4, 2);
    }
  } else if (overlay === 'bandit_child') {
    const scarfCol = p.overlayColor ?? '#7a2c3b';
    // Small dark cap/bandana accent
    ctx.fillStyle = scarfCol;
    ctx.fillRect(x - halfHW, headTopPx + 1, headW, 1);
  } else if (overlay === 'hero') {
    if (p.isChild) {
      // Tiny golden star crown mark on child Hero
      ctx.fillStyle = '#ffe680';
      ctx.fillRect(x - 1, headTopPx - 4, 2, 2);
    } else if (!p.isElder) {
      // Golden hero circlet/crown in all 4 directions
      ctx.fillStyle = '#f5c842';
      ctx.fillRect(x - halfHW + 1, headTopPx - 2, headW - 2, 2);
      ctx.fillRect(x - 1, headTopPx - 4, 2, 2);
    }
    if (!p.isChild && !facingUp) {
      const wx = facingLeft ? x - halfBW - 3 : x + halfBW + 1;
      if (p.isElder) {
        ctx.fillStyle = '#6e4c2e';
        ctx.fillRect(wx, bodyTop + 2 + rOff, 2, 11);
      } else {
        ctx.fillStyle = p.overlayAccent ?? '#e0f7fa';
        ctx.fillRect(wx, bodyTop - 6 + rOff, 2, 14);
        ctx.fillStyle = '#ffd54f';
        ctx.fillRect(wx - 1, bodyTop + 4 + rOff, 4, 2);
      }
    }
    // Lightweight crescent slash effect when Hero is actively attacking
    if (p.attackFlash && p.attackFlash > 0 && !p.isChild && !p.isElder) {
      const dir = facingLeft ? -1 : 1;
      const sx = facingUp ? x : x + dir * 9;
      const sy = facingUp ? bodyTop - 5 : bodyTop + 2;
      ctx.globalAlpha = Math.min(0.9, p.attackFlash);
      ctx.fillStyle = '#fff9c4';
      if (facingUp) {
        ctx.fillRect(sx - 6, sy, 12, 2);
        ctx.fillRect(sx - 4, sy - 2, 8, 2);
      } else {
        ctx.fillRect(sx - 1, sy - 6, 3, 12);
        ctx.fillRect(sx + dir * 2, sy - 4, 2, 8);
      }
      ctx.globalAlpha = 1;
    }
  } else if (overlay === 'road_worker') {
    // Contrasting amber/ochre worker cap + leather visor across all 4 directions
    ctx.fillStyle = '#3b2412';
    ctx.fillRect(x - halfHW - 1, headTopPx - 2, headW + 2, facingUp ? 6 : 4);
    ctx.fillStyle = p.overlayAccent ?? '#e8b339';
    ctx.fillRect(x - halfHW, headTopPx - 1, headW, facingUp ? 4 : 3);
    ctx.fillStyle = '#ffe58f';
    ctx.fillRect(x - halfHW + 1, headTopPx - 1, Math.max(2, headW - 3), 1);
    if (!facingUp) {
      // Shovel / hammer prop with subtle swing while working (attackFlash > 0)
      const isWorking = (p.attackFlash ?? 0) > 0;
      const swing = isWorking ? Math.round(Math.sin(animTime * 14) * 3) : p.moving ? (step > 0 ? 1 : -1) : 0;
      const sx = (facingLeft ? x - halfBW - 3 : x + halfBW + 1) + (facingLeft ? -swing : swing);
      const sy = bodyTop - 3 + rOff + (isWorking ? Math.abs(swing) : 0);
      ctx.fillStyle = '#6e4c2e';
      ctx.fillRect(sx, sy, 2, 13);
      ctx.fillStyle = isWorking ? '#e2e8f0' : '#b8c4cf';
      ctx.fillRect(sx - 1, sy + 11, 4, 3);
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(sx - 1, sy + 11, 4, 1);
    }
  }

  if (distLod === 1) return;

  // Sleeping indicator
  if (p.activity === 'sleeping') {
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b8e0ff';
    const zy = headTopPx - 5 - Math.floor((animTime * 4) % 5);
    ctx.fillText('zZ', x + 4, zy);
  }

  // Speech bubble (cached text width to avoid per-frame measureText stalls)
  if (p.speechText && p.speechTimer && p.speechTimer > 0) {
    const text = p.speechText.length > 28 ? p.speechText.slice(0, 28) : p.speechText;
    ctx.font = '6px sans-serif';
    let cachedW = _speechWidthCache.get(text);
    if (cachedW === undefined) {
      cachedW = Math.min(116, ctx.measureText(text).width + 8);
      if (_speechWidthCache.size >= 64) _speechWidthCache.clear();
      _speechWidthCache.set(text, cachedW);
    }
    const bx = Math.floor(x - cachedW / 2);
    const by = headTopPx - 19;
    ctx.fillStyle = p.activity === 'fleeing' ? '#ffe0e0' : 'rgba(255, 250, 235, 0.94)';
    ctx.fillRect(bx, by, cachedW, 11);
    ctx.strokeStyle = p.activity === 'fleeing' ? '#b8322a' : '#4a311f';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, cachedW, 11);
    ctx.fillStyle = '#24140d';
    ctx.textAlign = 'center';
    ctx.fillText(text, x, by + 8);
  } else if (showLabel && p.name) {
    const baseLabelY = y - (isChild ? 26 : 30);
    const labelY = baseLabelY + Math.floor(labelOffsetY);
    const nameColor =
      role === 'emperor' || role === 'monarch'
        ? '#ffe680'
        : role === 'guard' || role === 'soldier'
          ? '#ffb3a8'
          : '#f0f8ff';
    drawSingleNameLabel(ctx, p.name, x, labelY, nameColor, 6);
  }
}

const _settlementNpcScratch: UnifiedVillagerDrawParams = {
  role: 'citizen',
  isChild: false,
  isElder: false,
  skinColor: '#e8c49e',
  hairColor: '#4f3524',
  tunicColor: '#4a789c',
  accentColor: '#f0c858',
  facing: 'down',
  moving: false,
  animTime: 0,
  phaseOffset: 0,
};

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
  season?: 'Spring' | 'Sakura' | 'Summer' | 'Autumn' | 'Winter'
): void {
  const s = _settlementNpcScratch;
  s.role = npc.role;
  s.isChild = npc.role === 'child' || npc.lifeStage === 'child';
  s.isElder = npc.lifeStage === 'elder';
  s.skinColor = npc.skinColor;
  s.hairColor = npc.hairColor;
  s.hairStyle = undefined;
  s.tunicColor = npc.tunicColor;
  s.pantsColor = '#4c382a';
  s.accentColor = npc.accentColor;
  s.badgeColor =
    npc.settlementKind === 'kingdom'
      ? '#648ce0'
      : npc.settlementKind === 'empire'
        ? '#e8c254'
        : npc.settlementKind === 'village'
          ? npc.accentColor
          : undefined;
  const moving = isSettlementNpcActuallyMoving(npc);
  s.facing = npc.facingLeft ? 'left' : moving ? 'right' : 'down';
  s.moving = moving;
  s.animTime = animTime;
  s.phaseOffset = npc.animTime;
  s.faction = npc.faction;
  s.activity = npc.activity;
  s.carryingTorch = npc.carryingTorch;
  s.speechText = npc.speechText;
  s.speechTimer = npc.speechTimer;
  s.name = npc.name;
  drawUnifiedVillagerSprite(
    ctx,
    s,
    screenX,
    Math.floor(screenY) + 3,
    animTime,
    isWinter,
    showLabel,
    distLod,
    labelOffsetY,
    season
  );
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
