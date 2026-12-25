import { TILE_SIZE } from './constants';
import { NPC_WALK_MOVE_THRESHOLD, depentrateFromSolid, moveSmoothWithSteering, updateWalkAnim } from './walkAnim';
import {
  advanceRegionalEconomyDay,
  createInitialRegionalEconomy,
  REGIONAL_COMMODITIES,
} from './regionalEconomy';
import {
  TileType,
  type CrimeCharge,
  type CrimeType,
  type EmpireState,
  type ImperialDistrict,
  type ImperialLocation,
  type ImperialOfficial,
  type ImperialPatrolUnit,
  type ItemId,
  type NpcLegalCase,
  type PoliticalRank,
  type WorldData,
} from './types';
import {
  createCoalitionCandidates,
  createInitialEmperorCycle,
  normalizeEmperorCycle,
  PERSONALITY_LABELS,
} from './worldMechanics';
import { pickBiomeSpreadSite, type PlacedZone } from './settlementPlacement';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function clampTile(v: number, max: number): number {
  return clamp(Math.round(v), 20, max - 20);
}

const POLITICAL_LADDER: PoliticalRank[] = [
  'Rakyat Biasa',
  'Kepala Desa',
  'Warga Terhormat',
  'Bangsawan Muda',
  'Pejabat Kerajaan',
  'Gubernur Provinsi',
  'Penasihat Kaisar',
  'Komandan Militer',
];

const NPC_CRIMINAL_POOL = [
  { name: 'Rudi si Kurir', origin: 'Desa Elaria', crime: 'smuggling' as CrimeType, desc: 'Menyelundupkan rempah tanpa membayar bea.' },
  { name: 'Mona Penjual', origin: 'Pelabuhan Valen', crime: 'illegal_trade' as CrimeType, desc: 'Menjual tumbuhan beracun tanpa izin tabib.' },
  { name: 'Bima Pengembara', origin: 'Kota Tambang Ironpeak', crime: 'theft' as CrimeType, desc: 'Mencuri bijih tembaga dari gudang tambang.' },
  { name: 'Garda Korup Vance', origin: 'Aurelia Grandis', crime: 'civilian_assault' as CrimeType, desc: 'Memeras warga pasar dengan mengancam penangkapan.' },
];

export function createInitialEmpireState(
  worldWidth: number,
  worldHeight: number,
  seed: number,
  world?: WorldData
): EmpireState {
  const cx = Math.floor(worldWidth / 2);
  const cy = Math.floor(worldHeight / 2);
  const scale = Math.min(worldWidth, worldHeight) / 384;
  // Deterministic per-seed rotation + jitter so capital & cities vary every New Game
  let h = (Math.floor(seed) + 7307) | 0;
  const rand = () => {
    h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) | 0;
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  };
  const rot = rand() * Math.PI * 2;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  const place = (ox: number, oy: number) => {
    const rx = (ox * cosR - oy * sinR) * scale + (rand() - 0.5) * 18 * scale;
    const ry = (ox * sinR + oy * cosR) * scale + (rand() - 0.5) * 18 * scale;
    return {
      x: clampTile(cx + rx, worldWidth),
      y: clampTile(cy + ry, worldHeight),
    };
  };

  // Seed-driven total count: minimum 5, maximum 14 towns (Capital + Imperial Cities + Noble Towns)
  const targetCount = world ? 5 + Math.floor(rand() * 10) : 7;

  const placed: PlacedZone[] = [];
  if (world) {
    placed.push({
      id: 'spawn_center',
      tx: Math.floor(world.spawnX / TILE_SIZE),
      ty: Math.floor(world.spawnY / TILE_SIZE),
      radius: 20,
      group: 'villager',
    });
  }

  const pickSite = (
    ox: number,
    oy: number,
    region: ImperialLocation['region'],
    rad: number,
    id: string
  ) => {
    const fallback = place(ox, oy);
    const pt = world
      ? pickBiomeSpreadSite(world, region, placed, rad, rand, fallback.x, fallback.y)
      : { tx: fallback.x, ty: fallback.y };
    placed.push({ id, tx: pt.tx, ty: pt.ty, radius: rad, group: 'imperial' });
    return pt;
  };

  const pCap = pickSite(124, -18, 'forest_meadow', 24, 'emp_capital');

  type CityBlueprint = {
    id: string;
    name: string;
    kind: ImperialLocation['kind'];
    region: ImperialLocation['region'];
    ox: number;
    oy: number;
    population: number;
    garrison: number;
    prosperity: number;
    oversightLevel: number;
    discovered: boolean;
    specialties: ItemId[];
    isNoble?: boolean;
  };

  const cityPool: CityBlueprint[] = [
    {
      id: 'emp_trade',
      name: 'Kota Dagang Verdan',
      kind: 'trade_city',
      region: 'forest_meadow',
      ox: 62,
      oy: 34,
      population: 220,
      garrison: 45,
      prosperity: 74,
      oversightLevel: 78,
      discovered: true,
      specialties: ['honey', 'livestock_produce', 'apple', 'medicinal_herb'],
    },
    {
      id: 'emp_noble_crestfall',
      name: 'Kota Bangsawan Crestfall',
      kind: 'trade_city',
      region: 'forest_meadow',
      ox: 112,
      oy: -88,
      population: 210,
      garrison: 62,
      prosperity: 84,
      oversightLevel: 82,
      discovered: false,
      specialties: ['honey', 'apple', 'medicinal_herb', 'livestock_produce'],
      isNoble: true,
    },
    {
      id: 'emp_fortress',
      name: 'Benteng Perbatasan Ironwall',
      kind: 'border_fortress',
      region: 'mountain',
      ox: -118,
      oy: -18,
      population: 140,
      garrison: 120,
      prosperity: 50,
      oversightLevel: 68,
      discovered: false,
      specialties: ['iron_ore', 'stone', 'copper_ore'],
    },
    {
      id: 'emp_port',
      name: 'Pelabuhan Valen',
      kind: 'coastal_port',
      region: 'coastal',
      ox: 22,
      oy: 132,
      population: 260,
      garrison: 52,
      prosperity: 79,
      oversightLevel: 64,
      discovered: false,
      specialties: REGIONAL_COMMODITIES.coastal,
    },
    {
      id: 'emp_desert',
      name: 'Kota Gurun Solara',
      kind: 'desert_city',
      region: 'desert',
      ox: 104,
      oy: 108,
      population: 195,
      garrison: 48,
      prosperity: 66,
      oversightLevel: 48,
      discovered: false,
      specialties: REGIONAL_COMMODITIES.desert,
    },
    {
      id: 'emp_mountain',
      name: 'Kota Tambang Ironpeak',
      kind: 'mountain_city',
      region: 'mountain',
      ox: -52,
      oy: -122,
      population: 180,
      garrison: 60,
      prosperity: 71,
      oversightLevel: 54,
      discovered: false,
      specialties: REGIONAL_COMMODITIES.mountain,
    },
    {
      id: 'emp_swamp',
      name: 'Pos Rawa Mirewatch',
      kind: 'swamp_outpost',
      region: 'swamp',
      ox: -102,
      oy: 114,
      population: 92,
      garrison: 26,
      prosperity: 44,
      oversightLevel: 32,
      discovered: false,
      specialties: REGIONAL_COMMODITIES.swamp,
    },
    {
      id: 'emp_noble_valen',
      name: 'Kadipaten Bangsawan Valen',
      kind: 'coastal_port',
      region: 'coastal',
      ox: -48,
      oy: 140,
      population: 190,
      garrison: 58,
      prosperity: 82,
      oversightLevel: 76,
      discovered: false,
      specialties: REGIONAL_COMMODITIES.coastal,
      isNoble: true,
    },
    {
      id: 'emp_noble_oakhart',
      name: 'Kota Bangsawan Oakhart',
      kind: 'trade_city',
      region: 'forest_meadow',
      ox: 146,
      oy: 42,
      population: 175,
      garrison: 54,
      prosperity: 78,
      oversightLevel: 74,
      discovered: false,
      specialties: REGIONAL_COMMODITIES.forest_meadow,
      isNoble: true,
    },
    {
      id: 'emp_noble_ironcrest',
      name: 'Kadipaten Bangsawan Ironcrest',
      kind: 'mountain_city',
      region: 'mountain',
      ox: -146,
      oy: -86,
      population: 165,
      garrison: 74,
      prosperity: 76,
      oversightLevel: 70,
      discovered: false,
      specialties: REGIONAL_COMMODITIES.mountain,
      isNoble: true,
    },
    {
      id: 'emp_noble_solara',
      name: 'Kadipaten Bangsawan Dune',
      kind: 'desert_city',
      region: 'desert',
      ox: 152,
      oy: 124,
      population: 155,
      garrison: 48,
      prosperity: 72,
      oversightLevel: 62,
      discovered: false,
      specialties: REGIONAL_COMMODITIES.desert,
      isNoble: true,
    },
    {
      id: 'emp_dawnbridge',
      name: 'Kota Kekaisaran Dawnbridge',
      kind: 'trade_city',
      region: 'forest_meadow',
      ox: -84,
      oy: -68,
      population: 185,
      garrison: 50,
      prosperity: 69,
      oversightLevel: 66,
      discovered: false,
      specialties: REGIONAL_COMMODITIES.forest_meadow,
    },
    {
      id: 'emp_silverpine',
      name: 'Benteng Bangsawan Silverpine',
      kind: 'border_fortress',
      region: 'mountain',
      ox: 64,
      oy: -142,
      population: 145,
      garrison: 96,
      prosperity: 62,
      oversightLevel: 72,
      discovered: false,
      specialties: ['iron_ore', 'stone', 'crystal'],
      isNoble: true,
    },
  ];

  // For legacy calls without `world`, preserve exact original 6 regional cities + capital = 7.
  // For new random worlds (`world` provided), shuffle regional pool while guaranteeing at least 1 Noble town & biome diversity!
  let selectedBlueprints: CityBlueprint[];
  if (!world) {
    selectedBlueprints = cityPool.filter((c) => !c.isNoble && c.id !== 'emp_dawnbridge');
  } else {
    const guaranteedIds = new Set(['emp_trade', 'emp_noble_crestfall']);
    const guaranteed = cityPool.filter((c) => guaranteedIds.has(c.id));
    const rest = cityPool.filter((c) => !guaranteedIds.has(c.id));
    // Deterministic Fisher-Yates shuffle
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = rest[i];
      rest[i] = rest[j];
      rest[j] = tmp;
    }
    // Prefer picking one from each distinct biome before filling remaining slots
    const chosen: CityBlueprint[] = [...guaranteed];
    const usedRegions = new Set<ImperialLocation['region']>(chosen.map((c) => c.region));
    const extraNeeded = Math.max(0, targetCount - 1 - chosen.length);
    const deferred: CityBlueprint[] = [];
    for (const bp of rest) {
      if (chosen.length >= targetCount - 1) break;
      if (!usedRegions.has(bp.region)) {
        usedRegions.add(bp.region);
        chosen.push(bp);
      } else {
        deferred.push(bp);
      }
    }
    for (const bp of deferred) {
      if (chosen.length >= 1 + extraNeeded + (guaranteed.length - 1)) break;
      chosen.push(bp);
    }
    selectedBlueprints = chosen.slice(0, Math.max(4, Math.min(13, targetCount - 1)));
  }

  // Spread-out Imperial Capital, Trade Cities, Noble Towns, Border Fortresses & Regional Towns
  const locations: ImperialLocation[] = [
    {
      id: 'emp_capital',
      name: 'Aurelia Grandis (Ibu Kota)',
      kind: 'capital',
      region: 'forest_meadow',
      mapTx: pCap.tx,
      mapTy: pCap.ty,
      population: 680,
      garrison: 180,
      prosperity: 88,
      oversightLevel: 100,
      discovered: true,
      specialties: REGIONAL_COMMODITIES.forest_meadow,
    },
    ...selectedBlueprints.map((bp) => {
      const pt = pickSite(bp.ox, bp.oy, bp.region, 14, bp.id);
      return {
        id: bp.id,
        name: bp.name,
        kind: bp.kind,
        region: bp.region,
        mapTx: pt.tx,
        mapTy: pt.ty,
        population: bp.population,
        garrison: bp.garrison,
        prosperity: bp.prosperity,
        oversightLevel: bp.oversightLevel,
        discovered: bp.discovered,
        specialties: bp.specialties,
      };
    }),
  ];

  // 9 complete districts of the Grand Capital
  const capitalDistricts: ImperialDistrict[] = [
    { id: 'dist_palace', kind: 'palace', name: 'Istana Aurelia', description: 'Kediaman Kaisar dan Keluarga Kerajaan.', offsetTx: 0, offsetTy: -5 },
    { id: 'dist_market', kind: 'main_market', name: 'Pasar Utama Kekaisaran', description: 'Pusat perdagangan antar-provinsi dan karavan.', offsetTx: -4, offsetTy: 0 },
    { id: 'dist_noble', kind: 'noble_district', name: 'Distrik Bangsawan', description: 'Mansion keluarga bangsawan berpengaruh.', offsetTx: 5, offsetTy: -3 },
    { id: 'dist_common', kind: 'common_housing', name: 'Permukiman Rakyat', description: 'Hunian pekerja, pengrajin, dan warga biasa.', offsetTx: -5, offsetTy: 4 },
    { id: 'dist_barracks', kind: 'barracks', name: 'Barak Tentara Kerajaan', description: 'Pelatihan legiun dan pos komando militer.', offsetTx: 5, offsetTy: 2 },
    { id: 'dist_prison', kind: 'prison', name: 'Penjara Kekaisaran', description: 'Tahanan kriminal warga, bangsawan, & buronan.', offsetTx: 6, offsetTy: 6 },
    { id: 'dist_court', kind: 'courthouse', name: 'Pengadilan Tinggi', description: 'Sidang pidana, sengketa pajak, & vonis hukum.', offsetTx: 0, offsetTy: 2 },
    { id: 'dist_harbor', kind: 'harbor', name: 'Pelabuhan Sungai Agung', description: 'Dermaga kapal dagang & bea cukai kerajaan.', offsetTx: -6, offsetTy: 7 },
    { id: 'dist_gov', kind: 'government_hall', name: 'Balai Pemerintahan', description: 'Kantor gubernur, petugas pajak, & dewan.', offsetTx: 0, offsetTy: -1 },
  ];

  // Officials with balanced dual nature (honorable protectors AND corrupt power brokers)
  const officials: ImperialOfficial[] = [
    {
      id: 'off_emperor',
      name: 'Kaisar Alderic III',
      title: 'Kaisar Tertinggi',
      role: 'emperor',
      house: 'Dinasti Aurelia',
      reputation: 62,
      personality: 'just',
      interests: 'Stabilitas kekaisaran & kesejahteraan rakyat',
      corruption: 18,
      loyalty: 100,
      playerRelation: 5,
      influence: 100,
      alive: true,
      age: 58,
    },
    {
      id: 'off_heir',
      name: 'Pangeran Julian',
      title: 'Pewaris Takhta',
      role: 'royal_heir',
      house: 'Dinasti Aurelia',
      reputation: 48,
      personality: 'ambitious',
      interests: 'Memperkuat tentara & mendapat dukungan bangsawan',
      corruption: 32,
      loyalty: 82,
      playerRelation: 0,
      influence: 84,
      alive: true,
      age: 26,
    },
    {
      id: 'off_noble_a',
      name: 'Duke Malcor',
      title: 'Bangsawan Utara',
      role: 'noble',
      house: 'Wangsa Valen',
      reputation: -12,
      personality: 'greedy',
      interests: 'Hak istimewa pajak & monopoli bijih pegunungan',
      corruption: 82,
      loyalty: 48,
      playerRelation: -10,
      influence: 78,
      alive: true,
      age: 49,
    },
    {
      id: 'off_noble_b',
      name: 'Lady Helena',
      title: 'Bangsawan Timur',
      role: 'noble',
      house: 'Wangsa Crestfall',
      reputation: 68,
      personality: 'compassionate',
      interests: 'Perlindungan desa & penurunan pajak rakyat kecil',
      corruption: 12,
      loyalty: 88,
      playerRelation: 18,
      influence: 66,
      alive: true,
      age: 35,
    },
    {
      id: 'off_gov',
      name: 'Gubernur Darius',
      title: 'Kepala Provinsi',
      role: 'governor',
      house: 'Wangsa Oakhart',
      reputation: 24,
      personality: 'cunning',
      interests: 'Keseimbangan pajak & pengaruh birokrasi',
      corruption: 54,
      loyalty: 68,
      playerRelation: 0,
      influence: 72,
      alive: true,
      age: 46,
    },
    {
      id: 'off_commander',
      name: 'Komandan Valeria',
      title: 'Komandan Militer',
      role: 'military_commander',
      house: 'Ordo Perisai Emas',
      reputation: 82,
      personality: 'just',
      interests: 'Keamanan desa, melawan Goblin & monster',
      corruption: 8,
      loyalty: 94,
      playerRelation: 15,
      influence: 86,
      alive: true,
      age: 39,
    },
    {
      id: 'off_captain',
      name: 'Kapten Garrick',
      title: 'Kapten Patroli Desa',
      role: 'army_captain',
      house: 'Legiun Perbatasan',
      reputation: 70,
      personality: 'strict',
      interests: 'Disiplin patroli & melindungi rakyat biasa',
      corruption: 14,
      loyalty: 90,
      playerRelation: 10,
      influence: 48,
      alive: true,
      age: 34,
    },
    {
      id: 'off_guard',
      name: 'Kepala Penjaga Corvus',
      title: 'Komandan Penjaga Kota',
      role: 'city_guard_chief',
      house: 'Penjaga Aurelia',
      reputation: 38,
      personality: 'strict',
      interests: 'Penegakan hukum & pemberantasan penyelundupan',
      corruption: 36,
      loyalty: 79,
      playerRelation: 0,
      influence: 55,
      alive: true,
      age: 41,
    },
    {
      id: 'off_tax',
      name: 'Kolektor Pajak Midas',
      title: 'Petugas Pajak Utama',
      role: 'tax_collector',
      house: 'Wangsa Coinwell',
      reputation: -44,
      personality: 'greedy',
      interests: 'Pemasukan kas tinggi & komisi pribadi',
      corruption: 88,
      loyalty: 56,
      playerRelation: -15,
      influence: 52,
      alive: true,
      age: 52,
    },
    {
      id: 'off_judge',
      name: 'Hakim Agung Solon',
      title: 'Hakim Kekaisaran',
      role: 'judge',
      house: 'Mahkamah Tinggi',
      reputation: 76,
      personality: 'just',
      interests: 'Keadilan hukum bagi rakyat maupun bangsawan',
      corruption: 10,
      loyalty: 92,
      playerRelation: 8,
      influence: 74,
      alive: true,
      age: 61,
    },
  ];

  const cap = locations[0];
  const patrols: ImperialPatrolUnit[] = [
    {
      id: 'patrol_village_1',
      label: 'Patroli Kekaisaran',
      tx: cx + 18,
      ty: cy + 8,
      homeTx: cap.mapTx,
      homeTy: cap.mapTy,
      targetTx: cx,
      targetTy: cy,
      mission: 'visit_village',
      hp: 140,
      maxHp: 140,
      facingLeft: true,
    },
    {
      id: 'patrol_trade_1',
      label: 'Pengawal Dagang',
      tx: locations[1].mapTx,
      ty: locations[1].mapTy,
      homeTx: locations[1].mapTx,
      homeTy: locations[1].mapTy,
      targetTx: cx + 4,
      targetTy: cy + 2,
      mission: 'patrol',
      hp: 130,
      maxHp: 130,
      facingLeft: false,
    },
  ];

  return {
    name: 'Kekaisaran Aurelia',
    capitalId: 'emp_capital',
    capitalDistricts,
    locations,
    officials,
    justiceScore: 58,
    corruptionScore: 44,
    militaryProtection: 72,
    taxRate: 12,
    villageStatus: 'vassal',
    taxDueGold: 45,
    nextTaxDay: 3,
    empireRelation: 16,
    villageConscriptionCount: 0,
    law: {
      wantedLevel: 0,
      activeCharges: [],
      investigationProgress: 0,
      courtVerdict: null,
      playerPrison: {
        jailed: false,
        sentenceDays: 0,
        remainingDays: 0,
        fineAmount: 0,
        confiscatedItems: [],
        escapeAttempts: 0,
      },
      npcCases: [
        {
          id: 'ncase_init_1',
          npcName: 'Rudi si Kurir',
          npcOrigin: 'Desa Elaria',
          crimeType: 'smuggling',
          description: 'Tertangkap membawa rempah selundupan tanpa dokumen bea.',
          status: 'trial',
          sentenceDays: 2,
          dayStarted: 1,
        },
      ],
      totalFinesPaid: 0,
    },
    economy: createInitialRegionalEconomy(locations),
    politics: {
      playerRank: 'Rakyat Biasa',
      politicalInfluence: 6,
      nobleSupport: 10,
      monarchName: 'Kaisar Alderic III',
      monarchTitle: 'Kaisar Tertinggi',
      monarchAge: 58,
      monarchHealth: 86,
      heirName: 'Pangeran Julian',
      dynastyName: 'Dinasti Aurelia',
      successionRisk: 18,
      crisis: 'none',
      activeWars: [
        {
          id: 'war_goblin_border',
          opponent: 'Suku Goblin Ironcrag',
          kind: 'goblin',
          intensity: 1,
          dayStarted: 1,
          playerJoined: false,
          borderShift: 0,
        },
      ],
      peaceTreaties: 0,
      successionHistory: ['Kaisar Alderic III naik takhta setelah menyatukan provinsi tengah.'],
      coalitionId: null,
    },
    emperorCycle: createInitialEmperorCycle(1),
    patrols,
    lastDailySimDay: 1,
    warImpactNote: 'Perbatasan utara waspada terhadap penyerbuan Goblin.',
  };
}

export function normalizeEmpireState(
  raw: Partial<EmpireState> | undefined,
  worldWidth: number,
  worldHeight: number,
  seed: number
): EmpireState {
  if (!raw || !Array.isArray(raw.locations) || !raw.law || !raw.politics || !raw.economy) {
    return createInitialEmpireState(worldWidth, worldHeight, seed);
  }
  const fb = createInitialEmpireState(worldWidth, worldHeight, seed);
  return {
    ...fb,
    ...raw,
    capitalDistricts: Array.isArray(raw.capitalDistricts) ? raw.capitalDistricts : fb.capitalDistricts,
    locations: raw.locations.map((l) => ({ ...l })),
    officials: Array.isArray(raw.officials) ? raw.officials.map((o) => ({ ...o })) : fb.officials,
    law: {
      ...fb.law,
      ...raw.law,
      activeCharges: Array.isArray(raw.law.activeCharges) ? raw.law.activeCharges.map((c) => ({ ...c })) : [],
      npcCases: Array.isArray(raw.law.npcCases) ? raw.law.npcCases.map((n) => ({ ...n })) : fb.law.npcCases,
      playerPrison: {
        ...fb.law.playerPrison,
        ...(raw.law.playerPrison ?? {}),
        confiscatedItems: Array.isArray(raw.law.playerPrison?.confiscatedItems)
          ? raw.law.playerPrison.confiscatedItems.map((x) => ({ ...x }))
          : [],
      },
    },
    economy: {
      ...fb.economy,
      ...raw.economy,
      markets: Array.isArray(raw.economy.markets) ? raw.economy.markets.map((m) => ({ ...m })) : fb.economy.markets,
      caravans: Array.isArray(raw.economy.caravans) ? raw.economy.caravans.map((c) => ({ ...c })) : fb.economy.caravans,
    },
    politics: {
      ...fb.politics,
      ...raw.politics,
      activeWars: Array.isArray(raw.politics.activeWars) ? raw.politics.activeWars.map((w) => ({ ...w })) : fb.politics.activeWars,
      successionHistory: Array.isArray(raw.politics.successionHistory)
        ? raw.politics.successionHistory.slice(0, 12)
        : fb.politics.successionHistory,
      coalitionId: typeof raw.politics.coalitionId === 'string' ? raw.politics.coalitionId : null,
    },
    emperorCycle: normalizeEmperorCycle(raw.emperorCycle, raw.lastDailySimDay ?? 1),
    patrols: Array.isArray(raw.patrols) ? raw.patrols.map((p) => ({ ...p })) : fb.patrols,
  };
}

export function addImperialCharge(
  empire: EmpireState,
  type: CrimeType,
  description: string,
  severity: number,
  day: number
): CrimeCharge {
  const charge: CrimeCharge = {
    id: `chg_${day}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    type,
    description,
    severity: clamp(severity, 1, 5),
    fineAmount: severity * 55,
    jailDays: Math.max(1, severity),
    dayCommitted: day,
    investigated: false,
  };
  empire.law.activeCharges.unshift(charge);
  if (empire.law.activeCharges.length > 15) empire.law.activeCharges.length = 15;
  empire.law.wantedLevel = clamp(empire.law.wantedLevel + Math.ceil(severity * 0.7), 0, 5);
  empire.law.investigationProgress = clamp(empire.law.investigationProgress + severity * 18, 0, 100);
  empire.empireRelation = clamp(empire.empireRelation - severity * 6, -100, 100);
  return charge;
}

export function getNextPoliticalRank(current: PoliticalRank): {
  next: PoliticalRank | null;
  reqRep: number;
  reqInfluence: number;
  reqSupport: number;
  reqGold: number;
} {
  const idx = POLITICAL_LADDER.indexOf(current);
  if (idx === -1 || idx >= POLITICAL_LADDER.length - 1) {
    return { next: null, reqRep: 0, reqInfluence: 0, reqSupport: 0, reqGold: 0 };
  }
  const reqs = [
    { reqRep: 12, reqInfluence: 6, reqSupport: 8, reqGold: 45 }, // Rakyat Biasa -> Kepala Desa
    { reqRep: 22, reqInfluence: 16, reqSupport: 18, reqGold: 110 },
    { reqRep: 35, reqInfluence: 28, reqSupport: 30, reqGold: 220 },
    { reqRep: 50, reqInfluence: 44, reqSupport: 46, reqGold: 380 },
    { reqRep: 64, reqInfluence: 60, reqSupport: 62, reqGold: 560 },
    { reqRep: 78, reqInfluence: 76, reqSupport: 76, reqGold: 780 },
    { reqRep: 84, reqInfluence: 82, reqSupport: 80, reqGold: 900 },
  ];
  return { next: POLITICAL_LADDER[idx + 1], ...reqs[idx] };
}

export function stepEmpirePatrols(
  empire: EmpireState,
  villageTx: number,
  villageTy: number,
  dt: number,
  isSolidAt?: (wx: number, wy: number) => boolean,
  isRoadAt?: (wx: number, wy: number) => boolean
): void {
  const safeDt = dt > 0 ? (dt > 0.05 ? 0.05 : dt) : 0;
  if (safeDt <= 0) return;
  const solidFn = isSolidAt ?? (() => false);
  const pos = { x: 0, y: 0 };

  const pickRoadBiasedWaypoint = (baseTx: number, baseTy: number, spread: number) => {
    let bestTx = baseTx + (Math.random() - 0.5) * spread;
    let bestTy = baseTy + (Math.random() - 0.5) * spread;
    if (isRoadAt) {
      for (let k = 0; k < 6; k++) {
        const candTx = baseTx + (Math.random() - 0.5) * spread;
        const candTy = baseTy + (Math.random() - 0.5) * spread;
        const cwx = (candTx + 0.5) * TILE_SIZE;
        const cwy = (candTy + 0.5) * TILE_SIZE;
        if (!solidFn(cwx, cwy) && isRoadAt(cwx, cwy)) {
          bestTx = candTx;
          bestTy = candTy;
          break;
        }
      }
    }
    return { tx: bestTx, ty: bestTy };
  };

  for (let i = 0; i < empire.patrols.length; i++) {
    const p = empire.patrols[i];
    if (!p.sideBias) p.sideBias = (i & 1) === 0 ? 1 : -1;

    pos.x = (p.tx + 0.5) * TILE_SIZE;
    pos.y = (p.ty + 0.5) * TILE_SIZE;
    const prevX = pos.x;
    const prevY = pos.y;

    // Hard depenetration: immediately push Guard out if overlapping any building/wall margin
    if (solidFn(pos.x, pos.y)) {
      if (depentrateFromSolid(pos, solidFn, 36)) {
        p.tx = pos.x / TILE_SIZE - 0.5;
        p.ty = pos.y / TILE_SIZE - 0.5;
      }
    }

    const dx = p.targetTx - p.tx;
    const dy = p.targetTy - p.ty;
    const dist = Math.hypot(dx, dy);
    if (dist <= 1.2) {
      p.stuckTimer = 0;
      // Alternate naturally between visiting the village and patrolling back toward capital/road
      if (Math.hypot(p.targetTx - villageTx, p.targetTy - villageTy) < 12) {
        const wp = pickRoadBiasedWaypoint(p.homeTx, p.homeTy, 10);
        p.targetTx = wp.tx;
        p.targetTy = wp.ty;
        p.mission = Math.random() < 0.35 ? 'tax_inspect' : 'patrol';
      } else {
        const wp = pickRoadBiasedWaypoint(villageTx, villageTy, 10);
        p.targetTx = wp.tx;
        p.targetTy = wp.ty;
        p.mission = Math.random() < 0.5 ? 'visit_village' : 'patrol';
      }
    } else {
      const goalX = (p.targetTx + 0.5) * TILE_SIZE;
      const goalY = (p.targetTy + 0.5) * TILE_SIZE;
      const moved = moveSmoothWithSteering(pos, goalX, goalY, 38, safeDt, {
        isSolidAt: solidFn,
        isRoadAt,
        lookAhead: 26,
        sideBias: p.sideBias,
      });
      if (moved) {
        p.tx = pos.x / TILE_SIZE - 0.5;
        p.ty = pos.y / TILE_SIZE - 0.5;
      }

      const disp = Math.hypot(pos.x - prevX, pos.y - prevY);
      if (disp < 4.5 * safeDt) {
        p.stuckTimer = (p.stuckTimer ?? 0) + safeDt;
      } else {
        p.stuckTimer = Math.max(0, (p.stuckTimer ?? 0) - safeDt * 2);
      }

      // Anti-stuck > 0.6s: flip steering lane bias & force a clear alternate road-biased waypoint
      if ((p.stuckTimer ?? 0) >= 0.6) {
        p.stuckTimer = 0;
        p.sideBias = p.sideBias === -1 ? 1 : -1;
        let repicked = false;
        for (let tries = 0; tries < 10; tries++) {
          const ang = (Math.PI * 2 * tries) / 10 + (p.sideBias > 0 ? 0.35 : -0.35);
          const distTiles = 4 + (tries % 3) * 2;
          const candTx = p.tx + Math.cos(ang) * distTiles;
          const candTy = p.ty + Math.sin(ang) * distTiles;
          const cwx = (candTx + 0.5) * TILE_SIZE;
          const cwy = (candTy + 0.5) * TILE_SIZE;
          if (!solidFn(cwx, cwy)) {
            p.targetTx = candTx;
            p.targetTy = candTy;
            repicked = true;
            if (isRoadAt && isRoadAt(cwx, cwy)) break;
          }
        }
        if (!repicked) {
          const wp = pickRoadBiasedWaypoint(p.tx, p.ty, 9);
          p.targetTx = wp.tx;
          p.targetTy = wp.ty;
        }
      }
    }
    const worldX = (p.tx + 0.5) * TILE_SIZE;
    const worldY = (p.ty + 0.5) * TILE_SIZE;
    updateWalkAnim(p, worldX, worldY, 0, {
      threshold: NPC_WALK_MOVE_THRESHOLD,
      facingFallback: p.facingLeft ? 'left' : 'right',
    });
    if (p.facing === 'left') p.facingLeft = true;
    else if (p.facing === 'right') p.facingLeft = false;
  }
}

export function advanceEmpireDay(
  empire: EmpireState,
  day: number,
  _villageRep: number
): {
  events: { kind: 'imperial_tax' | 'law_case' | 'royal_succession' | 'rebellion' | 'civil_war' | 'empire_edict' | 'prison_event'; title: string; detail: string }[];
  prisonReleased: boolean;
  taxOverdue: boolean;
} {
  const events: { kind: 'imperial_tax' | 'law_case' | 'royal_succession' | 'rebellion' | 'civil_war' | 'empire_edict' | 'prison_event'; title: string; detail: string }[] = [];
  let prisonReleased = false;
  let taxOverdue = false;

  if (day <= empire.lastDailySimDay) return { events, prisonReleased, taxOverdue };
  empire.lastDailySimDay = day;

  // 1. Regional economy organic drift
  advanceRegionalEconomyDay(empire.economy, day);

  // 2. Player prison countdown
  if (empire.law.playerPrison.jailed) {
    empire.law.playerPrison.remainingDays = Math.max(0, empire.law.playerPrison.remainingDays - 1);
    if (empire.law.playerPrison.remainingDays <= 0) {
      empire.law.playerPrison.jailed = false;
      empire.law.wantedLevel = 0;
      empire.law.activeCharges = [];
      empire.law.investigationProgress = 0;
      prisonReleased = true;
      events.push({
        kind: 'prison_event',
        title: 'Bebas dari Penjara Kekaisaran',
        detail: 'Masa hukumanmu selesai. Kamu dibebaskan kembali ke dunia.',
      });
    }
  }

  // 3. Law investigation progression when wanted
  if (empire.law.wantedLevel > 0 && !empire.law.playerPrison.jailed) {
    empire.law.investigationProgress = clamp(empire.law.investigationProgress + 12, 0, 100);
    for (const c of empire.law.activeCharges) {
      if (!c.investigated && empire.law.investigationProgress >= 50) c.investigated = true;
    }
  }

  // 4. NPC Legal Cases lifecycle (NPCs can commit crimes, be tried, fined, or jailed!)
  for (const nc of empire.law.npcCases) {
    if (nc.status === 'investigating') {
      nc.status = 'trial';
    } else if (nc.status === 'trial') {
      nc.status = Math.random() < 0.55 ? 'jailed' : Math.random() < 0.75 ? 'fined' : 'acquitted';
      events.push({
        kind: 'law_case',
        title: `Putusan Pengadilan: ${nc.npcName}`,
        detail:
          nc.status === 'jailed'
            ? `${nc.npcName} divonis penjara ${nc.sentenceDays} hari atas ${nc.crimeType}.`
            : nc.status === 'fined'
              ? `${nc.npcName} dikenai denda kekaisaran.`
              : `${nc.npcName} dibebaskan karena kurang bukti.`,
      });
    }
  }
  if (day % 3 === 0 && empire.law.npcCases.length < 8) {
    const pick = NPC_CRIMINAL_POOL[Math.floor(Math.random() * NPC_CRIMINAL_POOL.length)];
    const nc: NpcLegalCase = {
      id: `ncase_${day}_${Date.now()}`,
      npcName: pick.name,
      npcOrigin: pick.origin,
      crimeType: pick.crime,
      description: pick.desc,
      status: 'investigating',
      sentenceDays: 1 + Math.floor(Math.random() * 3),
      dayStarted: day,
    };
    empire.law.npcCases.unshift(nc);
  }

  // 5. Tax cycle for vassal villages
  if (empire.villageStatus === 'vassal' && day >= empire.nextTaxDay) {
    if (empire.taxDueGold > 0) {
      taxOverdue = true;
      empire.empireRelation = clamp(empire.empireRelation - 6, -100, 100);
      events.push({
        kind: 'imperial_tax',
        title: 'Tagihan Pajak Kekaisaran',
        detail: `Petugas pajak menagih ${empire.taxDueGold}g dari Desa Elaria (tarif ${empire.taxRate}%).`,
      });
    } else {
      empire.taxDueGold = Math.round(30 + empire.taxRate * 2.5 + empire.politics.activeWars.length * 15);
      empire.nextTaxDay = day + 4;
    }
  }

  // 6. Monarch aging, health, succession & political crises
  const pol = empire.politics;
  if (day % 5 === 0) pol.monarchAge += 1;
  pol.monarchHealth = clamp(pol.monarchHealth - (pol.monarchAge > 62 ? 4 : 1), 10, 100);
  pol.successionRisk = clamp(
    (pol.monarchAge > 60 ? 30 : 12) + Math.round(empire.corruptionScore * 0.45) + (pol.crisis !== 'none' ? 20 : 0),
    0,
    100
  );

  // 6b. Fixed 7-day Imperial Succession cycle with personality, material pricing & coalition coups
  const cycle = normalizeEmperorCycle(empire.emperorCycle, day);
  empire.emperorCycle = cycle;
  cycle.coupEventActive = false;
  cycle.coupEventTitle = undefined;
  let coupTriggered = false;

  const supportedCand = cycle.candidates.find((c) => c.id === pol.coalitionId) ?? null;

  if (day >= 7 && day % 7 === 0 && cycle.lastSuccessionDay !== day) {
    const oldMonarch = pol.monarchName;
    // Choose winning candidate (supported coalition gets strong boost)
    const winner =
      supportedCand && Math.random() < 0.62
        ? supportedCand
        : cycle.candidates[Math.floor(Math.random() * cycle.candidates.length)];
    const personalityPool = ['baik', 'netral', 'jahat'] as const;
    const nextPersonality = winner ? winner.personality : personalityPool[Math.floor(Math.random() * 3)];

    pol.monarchName = winner ? winner.name : pol.heirName;
    pol.monarchAge = 26 + Math.floor(Math.random() * 24);
    pol.monarchHealth = 95;
    pol.heirName = `Pangeran ${['Cedric', 'Aurelian', 'Lukas', 'Seraphine', 'Valerian'][Math.floor(Math.random() * 5)]}`;

    cycle.lastSuccessionDay = day;
    cycle.nextSuccessionDay = day + 7;
    cycle.personality = nextPersonality;
    if (nextPersonality === 'baik') {
      cycle.materialPriceMult = 0.85;
      cycle.coupRisk = clamp(10 + (supportedCand?.personality === 'baik' ? -6 : 0), 0, 100);
      empire.corruptionScore = clamp(empire.corruptionScore - 18, 5, 95);
      empire.justiceScore = clamp(empire.justiceScore + 14, 5, 95);
      empire.taxRate = clamp(empire.taxRate - 4, 8, 16);
    } else if (nextPersonality === 'jahat') {
      cycle.materialPriceMult = 1.85; // Drastic raw material price surge!
      cycle.coupRisk = clamp(cycle.coupRisk + 42, 35, 98);
      empire.corruptionScore = clamp(empire.corruptionScore + 26, 20, 95);
      empire.justiceScore = clamp(empire.justiceScore - 18, 5, 95);
      empire.taxRate = clamp(empire.taxRate + 10, 22, 36);
    } else {
      cycle.materialPriceMult = 1.0;
      cycle.coupRisk = clamp(22, 5, 100);
      empire.taxRate = 14;
    }

    // Regenerate 3 fresh coalition candidates for the upcoming 7-day cycle
    cycle.candidates = createCoalitionCandidates(day + 7);
    pol.coalitionId = null;

    const note = `Hari ${day}: ${oldMonarch} digantikan ${pol.monarchName} (${PERSONALITY_LABELS[nextPersonality]}).`;
    pol.successionHistory.unshift(note);
    if (pol.successionHistory.length > 12) pol.successionHistory.length = 12;
    events.push({
      kind: 'royal_succession',
      title: `Suksesi 7 Hari: ${pol.monarchName} (${PERSONALITY_LABELS[nextPersonality]})`,
      detail:
        nextPersonality === 'jahat'
          ? `${note} Raja koruptor menaikkan harga bahan baku (x1.85) & memicu gejolak kudeta rakyat!`
          : nextPersonality === 'baik'
            ? `${note} Harga bahan baku turun & korupsi berkurang.`
            : `${note} Pajak & harga pasar tetap seimbang.`,
    });
  } else if (cycle.personality === 'jahat') {
    const mod = supportedCand ? supportedCand.coupRiskMod : 0;
    cycle.coupRisk = clamp(cycle.coupRisk + 14 + Math.max(0, -Math.round(mod * 0.4)), 0, 100);
    if (cycle.coupRisk >= 80 || (cycle.coupRisk >= 58 && Math.random() < 0.34)) {
      coupTriggered = true;
      const oldKing = pol.monarchName;
      const replacement =
        supportedCand && supportedCand.personality !== 'jahat'
          ? supportedCand
          : {
              name: `Pangeran ${['Alderic', 'Aurelian', 'Isolde'][day % 3]}`,
              personality: 'baik' as const,
            };
      pol.monarchName = replacement.name;
      pol.monarchAge = 30;
      pol.monarchHealth = 96;
      cycle.personality = replacement.personality;
      cycle.materialPriceMult = replacement.personality === 'baik' ? 0.9 : 1.0;
      cycle.coupRisk = 12;
      cycle.coupEventActive = true;
      cycle.coupEventTitle = `Kudeta Rakyat menggulingkan ${oldKing}!`;
      empire.corruptionScore = clamp(empire.corruptionScore - 24, 10, 95);
      empire.justiceScore = clamp(empire.justiceScore + 18, 10, 95);
      empire.taxRate = 12;
      pol.crisis = 'none';
      const note = `Hari ${day}: Kudeta rakyat menggulingkan raja koruptor ${oldKing}! ${pol.monarchName} naik takhta.`;
      pol.successionHistory.unshift(note);
      if (pol.successionHistory.length > 12) pol.successionHistory.length = 12;
      events.push({
        kind: 'rebellion',
        title: `KUDETA RAKYAT! ${oldKing} Digulingkan!`,
        detail: `${note} Harga bahan baku kembali normal.`,
      });
    }
  } else if (pol.monarchHealth <= 20) {
    // Natural succession fallback
    const oldMonarch = pol.monarchName;
    pol.monarchName = pol.heirName;
    pol.monarchAge = 28 + Math.floor(Math.random() * 10);
    pol.monarchHealth = 92;
    pol.heirName = `Pangeran ${['Cedric', 'Aurelian', 'Lukas', 'Seraphine'][Math.floor(Math.random() * 4)]}`;
    const note = `Hari ${day}: ${oldMonarch} turun takhta/mangkat. ${pol.monarchName} naik takhta.`;
    pol.successionHistory.unshift(note);
    if (pol.successionHistory.length > 12) pol.successionHistory.length = 12;
    events.push({
      kind: 'royal_succession',
      title: `Penobatan Baru: ${pol.monarchName}`,
      detail: note,
    });
  }
  if (coupTriggered) {
    empire.warImpactNote = 'Kudeta rakyat menggulingkan raja koruptor! Pemerintahan baru mulai menstabilkan pasar.';
  }

  // Rebellions / Civil war / War impact on villages
  if (pol.crisis === 'none' && empire.taxRate >= 22 && empire.corruptionScore >= 55 && Math.random() < 0.16) {
    pol.crisis = 'peasant_rebellion';
    pol.activeWars.push({
      id: `war_reb_${day}`,
      opponent: 'Pemberontak Rakyat',
      kind: 'rebellion',
      intensity: 2,
      dayStarted: day,
      playerJoined: false,
      borderShift: -4,
    });
    empire.warImpactNote = 'Pemberontakan rakyat memicu kenaikan pajak darurat & kelangkaan pangan!';
    events.push({
      kind: 'rebellion',
      title: 'Pemberontakan Rakyat Meletus!',
      detail: 'Pajak tinggi & korupsi memicu perlawanan di provinsi luar.',
    });
  } else if (pol.crisis === 'succession_crisis' && Math.random() < 0.15) {
    pol.crisis = 'civil_war';
    pol.activeWars.push({
      id: `war_civ_${day}`,
      opponent: 'Faksi Wangsa Valen',
      kind: 'civil_war',
      intensity: 3,
      dayStarted: day,
      playerJoined: false,
      borderShift: -8,
    });
    empire.warImpactNote = 'Perang saudara antar-bangsawan mengganggu jalur karavan & merekrut warga!';
    events.push({
      kind: 'civil_war',
      title: 'Perang Saudara Kekaisaran!',
      detail: 'Faksi bangsawan berhadapan memperebutkan takhta Aurelia.',
    });
  }

  // Occasional conscription notice during active wars
  if (pol.activeWars.length > 0 && Math.random() < 0.18) {
    empire.villageConscriptionCount += 1;
    empire.warImpactNote = `Dampak perang: ${pol.activeWars.length} konflik aktif, pajak +${pol.activeWars.length * 10}%, perekrutan tentara meningkat.`;
  } else if (pol.activeWars.length === 0) {
    empire.warImpactNote = 'Kekaisaran damai. Karavan dagang berjalan lancar.';
  }

  // Officials justice vs corruption summary
  const avgCorr = Math.round(
    empire.officials.reduce((sum, o) => sum + o.corruption, 0) / Math.max(1, empire.officials.length)
  );
  empire.corruptionScore = clamp(Math.round(avgCorr), 5, 95);
  empire.justiceScore = clamp(100 - Math.round(avgCorr * 0.72) + (empire.militaryProtection > 60 ? 10 : 0), 10, 98);

  return { events, prisonReleased, taxOverdue };
}

export function getConfiscatableItems(items: { item: ItemId; count: number }[]): ItemId[] {
  const illegalSet = new Set<ItemId>([
    'stolen_chalice',
    'forbidden_tome',
    'smuggled_spice',
    'smuggled_silk',
    'toxic_plant',
  ]);
  return items.filter((x) => illegalSet.has(x.item) && x.count > 0).map((x) => x.item);
}

// ============================================================
// Imperial Settlement Layout, Clearing, Collision & Protection
// ============================================================

export type ImperialStructureKind =
  | 'palace'
  | 'government_hall'
  | 'noble_mansion'
  | 'courthouse'
  | 'barracks'
  | 'prison'
  | 'house_common'
  | 'house_desert'
  | 'house_mountain'
  | 'house_port'
  | 'house_swamp'
  | 'market_stall'
  | 'warehouse'
  | 'watchtower'
  | 'wall_h'
  | 'wall_v'
  | 'gate_south'
  | 'gate_side'
  | 'keep_fortress'
  | 'keep_trade'
  | 'keep_port'
  | 'keep_desert'
  | 'keep_mountain'
  | 'keep_swamp'
  | 'harbor_pier'
  | 'fountain'
  | 'sanctuary'
  | 'banner_lamp'
  | 'shop_plot'
  | 'rival_stall'
  | 'gazebo'
  | 'moss_well'
  | 'lantern_arch'
  | 'trade_board'
  | 'bench_barrels';

export interface ImperialStructure {
  kind: ImperialStructureKind;
  /** Center offset in world pixels relative to location tile center */
  dx: number;
  /** Base / foot anchor offset in world pixels relative to location tile center (for Y-sort) */
  dy: number;
  /** Visual width in pixels */
  w: number;
  /** Visual height in pixels */
  h: number;
  /** Whether player/entities collide with this structure */
  solid: boolean;
  /** Collision box width (pixels) */
  colW: number;
  /** Collision box height (pixels) */
  colH: number;
  /** Optional collision center Y offset relative to dy */
  colOy?: number;
  /** Optional short label */
  label?: string;
  /** Visual color variant */
  variant?: number;
  /** Linked purchasable Capital shop plot ID when kind === 'shop_plot' */
  shopPlotId?: string;
  /** Linked active rival merchant ID when kind === 'rival_stall' */
  rivalMerchantId?: string;
}

export interface ImperialLayout {
  locId: string;
  isCapital: boolean;
  /** Half-width in tiles for full protected settlement footprint */
  halfW: number;
  /** Half-height in tiles for full protected settlement footprint */
  halfH: number;
  /** Extra south road tiles beyond halfH */
  roadSouthTiles: number;
  structures: ImperialStructure[];
}

const imperialLayoutCache = new Map<string, ImperialLayout>();

function makeCapitalLayout(locId: string): ImperialLayout {
  const T = TILE_SIZE;
  const structures: ImperialStructure[] = [];

  // --- Perimeter Stone Walls (grand expanded 37x33 Aurelia Grandis Capital) ---
  for (let tx = -15; tx <= 15; tx++) {
    structures.push({
      kind: 'wall_h',
      dx: tx * T,
      dy: -14.5 * T,
      w: T,
      h: 28,
      solid: true,
      colW: T,
      colH: 18,
      colOy: -9,
    });
    // Leave 3-tile opening at tx in [-1, 1] for the Grand South City Gate
    if (tx < -1 || tx > 1) {
      structures.push({
        kind: 'wall_h',
        dx: tx * T,
        dy: 14.5 * T,
        w: T,
        h: 28,
        solid: true,
        colW: T,
        colH: 18,
        colOy: -9,
      });
    }
  }
  // --- Perimeter Stone Walls (vertical west & east with open Side Gates at ty in [0, 1]) ---
  for (let ty = -13; ty <= 13; ty++) {
    if (ty !== 0 && ty !== 1) {
      structures.push({
        kind: 'wall_v',
        dx: -16.5 * T,
        dy: ty * T,
        w: 22,
        h: T + 6,
        solid: true,
        colW: 20,
        colH: T,
        colOy: -16,
      });
      structures.push({
        kind: 'wall_v',
        dx: 16.5 * T,
        dy: ty * T,
        w: 22,
        h: T + 6,
        solid: true,
        colW: 20,
        colH: T,
        colOy: -16,
      });
    }
  }

  // --- 4 Corner Watchtowers + 2 North Flank Towers ---
  const towers: [number, number][] = [
    [-16.5, -14.5],
    [16.5, -14.5],
    [-16.5, 14.5],
    [16.5, 14.5],
    [-8.5, -14.5],
    [8.5, -14.5],
  ];
  for (const [tx, ty] of towers) {
    structures.push({
      kind: 'watchtower',
      dx: tx * T,
      dy: ty * T,
      w: 44,
      h: 72,
      solid: true,
      colW: 36,
      colH: 26,
      colOy: -12,
    });
  }

  // --- Grand South City Gate (archway overhead, solid side pillars, walkable center) ---
  structures.push({
    kind: 'gate_south',
    dx: 0,
    dy: 14.5 * T,
    w: 124,
    h: 78,
    solid: false,
    colW: 0,
    colH: 0,
    label: 'Gerbang Kekaisaran',
  });
  structures.push({
    kind: 'watchtower',
    dx: -2.2 * T,
    dy: 14.5 * T,
    w: 38,
    h: 66,
    solid: true,
    colW: 30,
    colH: 24,
    colOy: -10,
  });
  structures.push({
    kind: 'watchtower',
    dx: 2.2 * T,
    dy: 14.5 * T,
    w: 38,
    h: 66,
    solid: true,
    colW: 30,
    colH: 24,
    colOy: -10,
  });

  // --- Side Gate Arches (East & West) ---
  structures.push({
    kind: 'gate_side',
    dx: -16.5 * T,
    dy: 0.0 * T,
    w: 28,
    h: 82,
    solid: false,
    colW: 0,
    colH: 0,
  });
  structures.push({
    kind: 'gate_side',
    dx: 16.5 * T,
    dy: 0.0 * T,
    w: 28,
    h: 82,
    solid: false,
    colW: 0,
    colH: 0,
  });

  // --- 1. Zona Castle & Pemerintahan (Grand North Band) ---
  structures.push({
    kind: 'palace',
    dx: 0,
    dy: -9.2 * T,
    w: 196,
    h: 130,
    solid: true,
    colW: 174,
    colH: 64,
    colOy: -32,
    label: 'Istana Aurelia',
  });
  structures.push({
    kind: 'government_hall',
    dx: -6.2 * T,
    dy: -9.2 * T,
    w: 116,
    h: 86,
    solid: true,
    colW: 102,
    colH: 46,
    colOy: -23,
    label: 'Balai Pemerintah',
  });
  structures.push({
    kind: 'noble_mansion',
    dx: 5.8 * T,
    dy: -9.2 * T,
    w: 84,
    h: 76,
    solid: true,
    colW: 74,
    colH: 40,
    colOy: -20,
    label: 'Wangsa Valen',
    variant: 0,
  });
  structures.push({
    kind: 'noble_mansion',
    dx: 9.4 * T,
    dy: -9.2 * T,
    w: 80,
    h: 74,
    solid: true,
    colW: 70,
    colH: 38,
    colOy: -19,
    label: 'Wangsa Crestfall',
    variant: 1,
  });
  structures.push({
    kind: 'noble_mansion',
    dx: 13.0 * T,
    dy: -9.2 * T,
    w: 76,
    h: 72,
    solid: true,
    colW: 66,
    colH: 38,
    colOy: -19,
    variant: 0,
  });

  // --- 2. Distrik Pasar Besar (5 Player Shop Plots + 6 Active Rival Merchant Stalls!) ---
  structures.push({
    kind: 'shop_plot',
    dx: -13.2 * T,
    dy: -2.2 * T,
    w: 74,
    h: 64,
    solid: true,
    colW: 64,
    colH: 30,
    colOy: -15,
    variant: 0,
    label: 'Kios Pasar Barat',
    shopPlotId: 'cap_plot_west',
  });
  structures.push({
    kind: 'shop_plot',
    dx: -10.2 * T,
    dy: -2.2 * T,
    w: 78,
    h: 66,
    solid: true,
    colW: 68,
    colH: 30,
    colOy: -15,
    variant: 1,
    label: 'Toko Agung Aurelia',
    shopPlotId: 'cap_plot_central',
  });
  structures.push({
    kind: 'shop_plot',
    dx: -7.2 * T,
    dy: -2.2 * T,
    w: 74,
    h: 64,
    solid: true,
    colW: 64,
    colH: 30,
    colOy: -15,
    variant: 2,
    label: 'Balai Alat Kekaisaran',
    shopPlotId: 'cap_plot_east',
  });
  structures.push({
    kind: 'shop_plot',
    dx: -4.2 * T,
    dy: -2.2 * T,
    w: 82,
    h: 68,
    solid: true,
    colW: 72,
    colH: 32,
    colOy: -16,
    variant: 0,
    label: 'Bazar Agung Aurelia',
    shopPlotId: 'cap_plot_grand_bazaar',
  });
  structures.push({
    kind: 'shop_plot',
    dx: -10.2 * T,
    dy: -5.8 * T,
    w: 92,
    h: 74,
    solid: true,
    colW: 82,
    colH: 34,
    colOy: -17,
    variant: 2,
    label: 'Emporium Kerajaan',
    shopPlotId: 'cap_plot_royal_emporium',
  });

  // Active Rival Merchant Stalls across the southern Market Boulevard & Bursa Barat
  const rivalDefs: { id: string; dx: number; dy: number; v: number; label: string }[] = [
    { id: 'rival_hendrik', dx: -13.2, dy: 2.6, v: 0, label: 'Hendrik Koinmas' },
    { id: 'rival_zain', dx: -10.6, dy: 2.6, v: 1, label: 'Zain Karavan' },
    { id: 'rival_rendra', dx: -8.0, dy: 2.6, v: 2, label: 'Rendra Tempa' },
    { id: 'rival_sari', dx: -5.4, dy: 2.6, v: 0, label: 'Bibi Sari' },
    { id: 'rival_marcus', dx: -13.2, dy: 5.4, v: 1, label: 'Saudagar Marcus' },
    { id: 'rival_valeria', dx: -10.6, dy: 5.4, v: 2, label: 'Nyonya Beatrice' },
  ];
  for (const rd of rivalDefs) {
    structures.push({
      kind: 'rival_stall',
      dx: rd.dx * T,
      dy: rd.dy * T,
      w: 62,
      h: 50,
      solid: true,
      colW: 52,
      colH: 22,
      colOy: -11,
      variant: rd.v,
      label: rd.label,
      rivalMerchantId: rd.id,
    });
  }
  structures.push({
    kind: 'warehouse',
    dx: -6.2 * T,
    dy: 5.4 * T,
    w: 78,
    h: 64,
    solid: true,
    colW: 68,
    colH: 30,
    colOy: -15,
    label: 'Gudang Pasar',
  });

  // --- 3. Pengadilan Tinggi & Barak Tentara (East Boulevard) ---
  structures.push({
    kind: 'courthouse',
    dx: 7.4 * T,
    dy: -2.4 * T,
    w: 126,
    h: 88,
    solid: true,
    colW: 112,
    colH: 46,
    colOy: -23,
    label: 'Pengadilan Tinggi',
  });
  structures.push({
    kind: 'barracks',
    dx: 7.8 * T,
    dy: 3.6 * T,
    w: 128,
    h: 84,
    solid: true,
    colW: 114,
    colH: 44,
    colOy: -22,
    label: 'Barak Tentara',
  });

  // --- 4. Distrik Pemukiman Warga (Two neat rows south-west) ---
  for (let row = 0; row < 2; row++) {
    const ry = row === 0 ? 8.2 : 10.6;
    const cols = [-13.2, -10.2, -7.2];
    for (let ci = 0; ci < cols.length; ci++) {
      structures.push({
        kind: 'house_common',
        dx: cols[ci] * T,
        dy: ry * T,
        w: 68,
        h: 64,
        solid: true,
        colW: 58,
        colH: 30,
        colOy: -15,
        variant: (ci + row) % 3,
        label: row === 0 && ci === 0 ? 'Permukiman Warga' : undefined,
      });
    }
  }

  // --- 5. Pelabuhan Sungai Agung (South-West Harbor Basin) ---
  structures.push({
    kind: 'harbor_pier',
    dx: -7.8 * T,
    dy: 13.0 * T,
    w: 170,
    h: 72,
    solid: false,
    colW: 0,
    colH: 0,
    label: 'Pelabuhan Agung',
  });
  structures.push({
    kind: 'warehouse',
    dx: -13.0 * T,
    dy: 12.6 * T,
    w: 74,
    h: 58,
    solid: true,
    colW: 64,
    colH: 28,
    colOy: -14,
    label: 'Gudang Dermaga',
  });

  // --- 6. Zona Penjara Kekaisaran (Isolated South-East Walled Keep) ---
  structures.push({
    kind: 'prison',
    dx: 10.6 * T,
    dy: 10.4 * T,
    w: 124,
    h: 82,
    solid: true,
    colW: 110,
    colH: 46,
    colOy: -23,
    label: 'Penjara Kekaisaran',
  });

  // --- 7. Kuil Bintang (Lower Plaza Sanctuary) ---
  structures.push({
    kind: 'sanctuary',
    dx: 3.8 * T,
    dy: 8.6 * T,
    w: 80,
    h: 76,
    solid: true,
    colW: 70,
    colH: 34,
    colOy: -16,
    label: 'Kuil Bintang',
  });

  // --- Central Imperial Square Fountain & Grand Boulevard Banner Lamps ---
  structures.push({
    kind: 'fountain',
    dx: 0,
    dy: 1.4 * T,
    w: 56,
    h: 48,
    solid: true,
    colW: 36,
    colH: 24,
    colOy: -10,
  });

  for (const [lx, ly] of [
    // Grand Palace & Central Boulevard
    [-2.0, -6.0],
    [2.0, -6.0],
    [-2.0, -2.2],
    [2.0, -2.2],
    [-2.0, 5.2],
    [2.0, 5.2],
    [-2.0, 10.4],
    [2.0, 10.4],
    // Grand Market District (lighting every shop & rival stall!)
    [-14.6, -1.0],
    [-11.6, -1.0],
    [-8.6, -1.0],
    [-5.6, -1.0],
    [-14.6, 3.8],
    [-9.2, 3.8],
    [-4.2, 3.8],
    // East Boulevard (Courthouse, Barracks, Sanctuary & Gazebo)
    [5.0, -1.2],
    [10.2, -1.2],
    [5.0, 4.4],
    [10.4, 4.4],
    [5.6, 8.8],
    [9.4, 9.2],
    // Residential District & Harbor Pier
    [-14.2, 8.2],
    [-8.8, 9.6],
    [-11.2, 12.0],
    [-4.6, 12.0],
  ]) {
    structures.push({
      kind: 'banner_lamp',
      dx: lx * T,
      dy: ly * T,
      w: 18,
      h: 42,
      solid: true,
      colW: 10,
      colH: 10,
      colOy: -4,
    });
  }

  // --- Decorative warm pixel-art structures (pre-baked/cached for zero lag) ---
  // Stone garden Gazebo (east of sanctuary lawn)
  structures.push({
    kind: 'gazebo',
    dx: 7.4 * T,
    dy: 8.2 * T,
    w: 72,
    h: 68,
    solid: true,
    colW: 48,
    colH: 22,
    colOy: -10,
    label: 'Gazebo Taman',
  });
  // Mossy stone Wells (residential square & market lane)
  structures.push({
    kind: 'moss_well',
    dx: -10.2 * T,
    dy: 6.2 * T,
    w: 38,
    h: 46,
    solid: true,
    colW: 28,
    colH: 18,
    colOy: -8,
  });
  structures.push({
    kind: 'moss_well',
    dx: 6.2 * T,
    dy: 0.4 * T,
    w: 38,
    h: 46,
    solid: true,
    colW: 28,
    colH: 18,
    colOy: -8,
  });
  // Lantern Archway framing the main plaza boulevard (walk-under, non-solid)
  structures.push({
    kind: 'lantern_arch',
    dx: 0,
    dy: 5.0 * T,
    w: 84,
    h: 58,
    solid: false,
    colW: 0,
    colH: 0,
  });
  // Trade-route Notice Board near south market entrance
  structures.push({
    kind: 'trade_board',
    dx: -3.2 * T,
    dy: 5.4 * T,
    w: 44,
    h: 44,
    solid: true,
    colW: 34,
    colH: 14,
    colOy: -6,
    label: 'Rute Dagang',
  });
  // Wooden benches & oak barrels along plaza edges & harbor
  for (const [bx, by, bv] of [
    [-3.1, 1.8, 0],
    [3.1, 1.8, 1],
    [-4.8, 10.6, 0],
    [3.2, 11.4, 1],
  ]) {
    structures.push({
      kind: 'bench_barrels',
      dx: bx * T,
      dy: by * T,
      w: 42,
      h: 26,
      solid: true,
      colW: 32,
      colH: 12,
      colOy: -5,
      variant: bv,
    });
  }

  return {
    locId,
    isCapital: true,
    halfW: 18,
    halfH: 16,
    roadSouthTiles: 4,
    structures,
  };
}

function makeRegionalLayout(loc: ImperialLocation): ImperialLayout {
  const T = TILE_SIZE;
  const structures: ImperialStructure[] = [];

  const keepKind: ImperialStructureKind =
    loc.kind === 'border_fortress'
      ? 'keep_fortress'
      : loc.kind === 'coastal_port'
        ? 'keep_port'
        : loc.kind === 'desert_city'
          ? 'keep_desert'
          : loc.kind === 'mountain_city'
            ? 'keep_mountain'
            : loc.kind === 'swamp_outpost'
              ? 'keep_swamp'
              : 'keep_trade';

  const houseKind: ImperialStructureKind =
    loc.kind === 'desert_city'
      ? 'house_desert'
      : loc.kind === 'mountain_city'
        ? 'house_mountain'
        : loc.kind === 'coastal_port'
          ? 'house_port'
          : loc.kind === 'swamp_outpost'
            ? 'house_swamp'
            : 'house_common';

  // Perimeter partial walls + watchtowers
  for (let tx = -4; tx <= 4; tx++) {
    structures.push({
      kind: 'wall_h',
      dx: tx * T,
      dy: -4.5 * T,
      w: T,
      h: 26,
      solid: true,
      colW: T,
      colH: 16,
      colOy: -8,
    });
    if (tx < -1 || tx > 1) {
      structures.push({
        kind: 'wall_h',
        dx: tx * T,
        dy: 4.5 * T,
        w: T,
        h: 26,
        solid: true,
        colW: T,
        colH: 16,
        colOy: -8,
      });
    }
  }
  for (let ty = -3; ty <= 3; ty++) {
    structures.push({
      kind: 'wall_v',
      dx: -5.2 * T,
      dy: ty * T,
      w: 20,
      h: T + 6,
      solid: true,
      colW: 18,
      colH: T,
      colOy: -16,
    });
    structures.push({
      kind: 'wall_v',
      dx: 5.2 * T,
      dy: ty * T,
      w: 20,
      h: T + 6,
      solid: true,
      colW: 18,
      colH: T,
      colOy: -16,
    });
  }

  // Corner watchtowers
  for (const [tx, ty] of [
    [-5.2, -4.5],
    [5.2, -4.5],
    [-5.2, 4.5],
    [5.2, 4.5],
  ]) {
    structures.push({
      kind: 'watchtower',
      dx: tx * T,
      dy: ty * T,
      w: 40,
      h: 64,
      solid: true,
      colW: 32,
      colH: 22,
      colOy: -11,
    });
  }

  // Open South Gate archway
  structures.push({
    kind: 'gate_south',
    dx: 0,
    dy: 4.5 * T,
    w: 98,
    h: 66,
    solid: false,
    colW: 0,
    colH: 0,
  });

  // Main Keep / Fortress / Hall
  structures.push({
    kind: keepKind,
    dx: 0,
    dy: -1.8 * T,
    w: loc.kind === 'border_fortress' ? 116 : 102,
    h: loc.kind === 'border_fortress' ? 88 : 78,
    solid: true,
    colW: loc.kind === 'border_fortress' ? 102 : 88,
    colH: 42,
    colOy: -21,
    label: loc.name,
  });

  // Regional Market Stall & Warehouse / House
  structures.push({
    kind: 'market_stall',
    dx: -2.9 * T,
    dy: 1.5 * T,
    w: 56,
    h: 44,
    solid: true,
    colW: 48,
    colH: 18,
    colOy: -9,
    variant: loc.kind === 'desert_city' ? 2 : loc.kind === 'coastal_port' ? 1 : 0,
  });

  if (loc.kind === 'coastal_port') {
    structures.push({
      kind: 'harbor_pier',
      dx: 2.7 * T,
      dy: 2.4 * T,
      w: 118,
      h: 62,
      solid: false,
      colW: 0,
      colH: 0,
    });
    structures.push({
      kind: 'warehouse',
      dx: 2.8 * T,
      dy: 0.9 * T,
      w: 68,
      h: 56,
      solid: true,
      colW: 58,
      colH: 26,
      colOy: -13,
    });
  } else if (loc.kind === 'border_fortress') {
    structures.push({
      kind: 'barracks',
      dx: 2.8 * T,
      dy: 1.6 * T,
      w: 84,
      h: 66,
      solid: true,
      colW: 72,
      colH: 32,
      colOy: -16,
    });
  } else {
    structures.push({
      kind: houseKind,
      dx: 2.9 * T,
      dy: 1.6 * T,
      w: 68,
      h: 62,
      solid: true,
      colW: 58,
      colH: 28,
      colOy: -14,
      variant: 0,
    });
    structures.push({
      kind: 'warehouse',
      dx: -2.9 * T,
      dy: -0.7 * T,
      w: 66,
      h: 56,
      solid: true,
      colW: 56,
      colH: 26,
      colOy: -13,
    });
  }

  return {
    locId: loc.id,
    isCapital: false,
    halfW: 6,
    halfH: 5,
    roadSouthTiles: 3,
    structures,
  };
}

export function getCachedImperialLayout(loc: ImperialLocation): ImperialLayout {
  const key = `${loc.id}:${loc.kind}`;
  const cached = imperialLayoutCache.get(key);
  if (cached) return cached;
  const layout = loc.kind === 'capital' ? makeCapitalLayout(loc.id) : makeRegionalLayout(loc);
  imperialLayoutCache.set(key, layout);
  return layout;
}

/**
 * Returns true if tile (tx, ty) lies inside ANY Imperial building footprint, plaza,
 * courtyard, or connecting gate road so resource regeneration never spawns nature inside.
 */
export function isInImperialProtectedZone(
  empire: EmpireState | undefined,
  tx: number,
  ty: number
): boolean {
  if (!empire) return false;
  for (let i = 0; i < empire.locations.length; i++) {
    const loc = empire.locations[i];
    const layout = getCachedImperialLayout(loc);
    const dx = tx - loc.mapTx;
    const dy = ty - loc.mapTy;
    if (Math.abs(dx) <= layout.halfW && dy >= -layout.halfH && dy <= layout.halfH) {
      return true;
    }
    if (Math.abs(dx) <= 1 && dy > layout.halfH && dy <= layout.halfH + layout.roadSouthTiles) {
      return true;
    }
  }
  return false;
}

/**
 * Clears all natural world objects (trees, rocks, bushes, logs, wildflowers, ores, etc.)
 * inside every Imperial settlement and road footprint, and paves solid stone/dirt streets.
 * Safe to call on initial world creation, new game, and save load without touching other areas.
 */
export function clearImperialSettlementTerrain(
  world: WorldData,
  empire: EmpireState | undefined
): boolean {
  if (!empire || !empire.locations.length) return false;
  const w = world.width;
  const h = world.height;
  const removeIds = new Set<number>();
  let removedAny = false;

  for (let li = 0; li < empire.locations.length; li++) {
    const loc = empire.locations[li];
    const layout = getCachedImperialLayout(loc);
    const minX = Math.max(1, loc.mapTx - layout.halfW);
    const maxX = Math.min(w - 2, loc.mapTx + layout.halfW);
    const minY = Math.max(1, loc.mapTy - layout.halfH);
    const maxY = Math.min(h - 2, loc.mapTy + layout.halfH + layout.roadSouthTiles);

    const groundTile =
      loc.kind === 'desert_city'
        ? TileType.DESERT_SAND
        : loc.kind === 'swamp_outpost'
          ? TileType.DIRT
          : loc.kind === 'coastal_port'
            ? TileType.SAND
            : TileType.GRASS;

    const roadTile =
      loc.kind === 'desert_city' || loc.kind === 'swamp_outpost'
        ? TileType.DIRT
        : TileType.STONE_FLOOR;

    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        const dx = tx - loc.mapTx;
        const dy = ty - loc.mapTy;
        const isMainCity = Math.abs(dx) <= layout.halfW && dy >= -layout.halfH && dy <= layout.halfH;
        const isSouthRoad = Math.abs(dx) <= 1 && dy > layout.halfH && dy <= layout.halfH + layout.roadSouthTiles;
        if (!isMainCity && !isSouthRoad) continue;

        const idx = ty * w + tx;
        const cur = world.tiles[idx];

        if (isSouthRoad) {
          world.tiles[idx] = roadTile;
        } else if (layout.isCapital) {
          const isAveNS = Math.abs(dx) <= 1 && dy >= -13 && dy <= 15;
          const isBoulevardEW = (dy === 0 || dy === 1) && Math.abs(dx) <= 16;
          const isLaneUpper = (dy === -4 || dy === -3) && Math.abs(dx) <= 14;
          const isLaneLower = (dy === 7 || dy === 6) && Math.abs(dx) <= 14;
          const isCentralPlaza = Math.abs(dx) <= 3 && dy >= -2 && dy <= 4;
          const isHarborWater = dx >= -11 && dx <= -5 && dy >= 12 && dy <= 14;
          const isMarketPlaza = dx >= -15 && dx <= -3 && dy >= -7 && dy <= 6;
          const isPalaceCourt = Math.abs(dx) <= 4 && dy >= -12 && dy <= -6;

          if (isHarborWater) {
            world.tiles[idx] = TileType.WATER;
          } else if (isAveNS || isBoulevardEW || isLaneUpper || isLaneLower || isCentralPlaza || isMarketPlaza || isPalaceCourt) {
            world.tiles[idx] = TileType.STONE_FLOOR;
          } else if (cur === TileType.DEEP_WATER || cur === TileType.WATER || cur === TileType.LAVA || cur === TileType.MOUNTAIN) {
            world.tiles[idx] = groundTile;
          } else if (Math.abs(dx) <= layout.halfW - 1 && Math.abs(dy) <= layout.halfH - 1) {
            world.tiles[idx] = TileType.STONE_FLOOR;
          }
        } else {
          // Regional Imperial settlement streets + courtyard
          const isAveNS = Math.abs(dx) <= 1 && dy >= -3 && dy <= 5;
          const isCrossEW = (dy === 0 || dy === 1) && Math.abs(dx) <= 4;
          const isPortPierArea = loc.kind === 'coastal_port' && dx >= 1 && dx <= 4 && dy >= 2 && dy <= 4;
          if (isPortPierArea) {
            world.tiles[idx] = TileType.WATER;
          } else if (isAveNS || isCrossEW || (Math.abs(dx) <= 3 && Math.abs(dy) <= 3)) {
            world.tiles[idx] = roadTile;
          } else if (cur === TileType.DEEP_WATER || cur === TileType.WATER || cur === TileType.LAVA || cur === TileType.MOUNTAIN) {
            world.tiles[idx] = groundTile;
          }
        }

        // Remove ANY natural obstacle/object sitting inside Imperial buildings, plazas, or roads
        const objId = world.objectGrid[idx];
        if (objId !== -1) {
          removeIds.add(objId);
          world.objectGrid[idx] = -1;
          removedAny = true;
        }
      }
    }

    // Also clear a 3-tile walkable apron in front of every gate (incl. capital east/west side gates)
    const gateAnchors = getImperialGateAnchors(loc);
    for (let gi = 0; gi < gateAnchors.length; gi++) {
      const ga = gateAnchors[gi];
      for (let step = 0; step <= 3; step++) {
        const cx = ga.gateTx + ga.dirX * step;
        const cy = ga.gateTy + ga.dirY * step;
        for (let perp = -1; perp <= 1; perp++) {
          const ax = cx + (ga.dirY !== 0 ? perp : 0);
          const ay = cy + (ga.dirX !== 0 ? perp : 0);
          if (ax < 1 || ay < 1 || ax >= w - 1 || ay >= h - 1) continue;
          const aidx = ay * w + ax;
          const curT = world.tiles[aidx];
          if (
            curT === TileType.DEEP_WATER ||
            curT === TileType.WATER ||
            curT === TileType.LAVA ||
            curT === TileType.MOUNTAIN
          ) {
            world.tiles[aidx] = curT === TileType.WATER || curT === TileType.DEEP_WATER ? TileType.BRIDGE : roadTile;
          } else if (perp === 0 || (layout.isCapital && perp === 1 && ga.dirX !== 0)) {
            world.tiles[aidx] = roadTile;
          }
          const oid = world.objectGrid[aidx];
          if (oid !== -1) {
            removeIds.add(oid);
            world.objectGrid[aidx] = -1;
            removedAny = true;
          }
        }
      }
    }
  }

  // Remove ANY object whose (tx, ty) lies inside Imperial protected zones, even if objectGrid missed a duplicate
  let write = 0;
  for (let i = 0; i < world.objects.length; i++) {
    const obj = world.objects[i];
    if (removeIds.has(obj.id) || isInImperialProtectedZone(empire, obj.tx, obj.ty)) {
      const idx = obj.ty * w + obj.tx;
      if (idx >= 0 && idx < world.objectGrid.length && world.objectGrid[idx] === obj.id) {
        world.objectGrid[idx] = -1;
      }
      removedAny = true;
      continue;
    }
    world.objects[write++] = obj;
  }
  world.objects.length = write;
  return removedAny;
}

/**
 * Checks whether an entity bounding box collides with any solid Imperial structure.
 */
export interface ImperialGateAnchor {
  locId: string;
  side: 'south' | 'west' | 'east';
  /** Walkable tile right inside the gate opening */
  insideTx: number;
  insideTy: number;
  /** Exact doorway/archway tile aligned with the visual gate */
  gateTx: number;
  gateTy: number;
  /** Open road connection waypoint 2–3 tiles outside the gate */
  approachTx: number;
  approachTy: number;
  /** Outward unit direction from the gate */
  dirX: number;
  dirY: number;
}

export interface ImperialWallObstacleZone {
  locId: string;
  minTx: number;
  maxTx: number;
  minTy: number;
  maxTy: number;
}

/**
 * Returns mandatory walkable gate anchors aligned strictly with each settlement's
 * visual gate_south / gate_side archways so highways connect cleanly without hitting walls.
 */
export function getImperialGateAnchors(loc: ImperialLocation): ImperialGateAnchor[] {
  const layout = getCachedImperialLayout(loc);
  const anchors: ImperialGateAnchor[] = [];
  if (layout.isCapital) {
    // Grand South Gate (3-tile opening at dx in [-1, 1], dy = +14.5)
    anchors.push({
      locId: loc.id,
      side: 'south',
      insideTx: loc.mapTx,
      insideTy: loc.mapTy + 12,
      gateTx: loc.mapTx,
      gateTy: loc.mapTy + 15,
      approachTx: loc.mapTx,
      approachTy: loc.mapTy + 19,
      dirX: 0,
      dirY: 1,
    });
    // West Side Gate (2-tile opening at dy in [0, 1], dx = -16.5)
    anchors.push({
      locId: loc.id,
      side: 'west',
      insideTx: loc.mapTx - 14,
      insideTy: loc.mapTy,
      gateTx: loc.mapTx - 16,
      gateTy: loc.mapTy,
      approachTx: loc.mapTx - 20,
      approachTy: loc.mapTy,
      dirX: -1,
      dirY: 0,
    });
    // East Side Gate (2-tile opening at dy in [0, 1], dx = +16.5)
    anchors.push({
      locId: loc.id,
      side: 'east',
      insideTx: loc.mapTx + 14,
      insideTy: loc.mapTy,
      gateTx: loc.mapTx + 16,
      gateTy: loc.mapTy,
      approachTx: loc.mapTx + 20,
      approachTy: loc.mapTy,
      dirX: 1,
      dirY: 0,
    });
  } else {
    // Regional forts/cities/outposts (incl. Pos Rawa Mirewatch):
    // Open South Gate archway at dx = 0, dy = +4.5 (3-tile opening at tx in [-1, 1])
    anchors.push({
      locId: loc.id,
      side: 'south',
      insideTx: loc.mapTx,
      insideTy: loc.mapTy + 3,
      gateTx: loc.mapTx,
      gateTy: loc.mapTy + 5,
      approachTx: loc.mapTx,
      approachTy: loc.mapTy + 8,
      dirX: 0,
      dirY: 1,
    });
  }
  return anchors;
}

export function getAllImperialRoadAnchors(empire: EmpireState | undefined): ImperialGateAnchor[] {
  if (!empire) return [];
  const out: ImperialGateAnchor[] = [];
  for (let i = 0; i < empire.locations.length; i++) {
    const arr = getImperialGateAnchors(empire.locations[i]);
    for (let j = 0; j < arr.length; j++) out.push(arr[j]);
  }
  return out;
}

export function getImperialWallObstacleZones(empire: EmpireState | undefined): ImperialWallObstacleZone[] {
  if (!empire) return [];
  const zones: ImperialWallObstacleZone[] = [];
  for (let i = 0; i < empire.locations.length; i++) {
    const loc = empire.locations[i];
    const layout = getCachedImperialLayout(loc);
    zones.push({
      locId: loc.id,
      minTx: loc.mapTx - layout.halfW,
      maxTx: loc.mapTx + layout.halfW,
      minTy: loc.mapTy - layout.halfH,
      maxTy: loc.mapTy + layout.halfH,
    });
  }
  return zones;
}

export function isImperialStructureBlocked(
  empire: EmpireState | undefined,
  left: number,
  top: number,
  right: number,
  bottom: number
): boolean {
  if (!empire) return false;
  const cxP = (left + right) * 0.5;
  const cyP = (top + bottom) * 0.5;

  for (let i = 0; i < empire.locations.length; i++) {
    const loc = empire.locations[i];
    const tx = (loc.mapTx + 0.5) * TILE_SIZE;
    const ty = (loc.mapTy + 0.5) * TILE_SIZE;
    const skip = loc.kind === 'capital' ? 760 : 240;
    const ddx = cxP - tx;
    const ddy = cyP - ty;
    if (ddx * ddx + ddy * ddy > skip * skip) continue;

    const layout = getCachedImperialLayout(loc);
    for (let si = 0; si < layout.structures.length; si++) {
      const st = layout.structures[si];
      if (!st.solid) continue;
      const sx = tx + st.dx;
      const sy = ty + st.dy + (st.colOy ?? 0);
      const hw = st.colW * 0.5;
      const hh = st.colH * 0.5;
      if (left < sx + hw && right > sx - hw && top < sy + hh && bottom > sy - hh) {
        return true;
      }
    }
  }
  return false;
}

