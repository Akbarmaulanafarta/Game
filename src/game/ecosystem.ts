import { createInitialBlackMarketState, normalizeBlackMarketState } from './blackMarket';
import { createInitialElfCivilization, normalizeElfCivilizationState } from './elfCivilization';
import { createInitialEmpireState, normalizeEmpireState } from './empire';
import { createRng } from './noise';
import type {
  BiomeType,
  DragonAbility,
  DragonEntity,
  DragonKind,
  EcosystemEvent,
  EcosystemState,
  GoblinCaptive,
  GoblinTribe,
  MythicThreatKind,
  Villager,
  WorldData,
  WorldLandmark,
} from './types';

let ecoEventSeq = 1;

function pushEcoEvent(eco: EcosystemState, ev: Omit<EcosystemEvent, 'id'>): EcosystemEvent {
  const entry: EcosystemEvent = {
    ...ev,
    id: `eco_${ev.day}_${Date.now()}_${ecoEventSeq++}_${Math.floor(Math.random() * 9999)}`,
  };
  eco.events.unshift(entry);
  if (eco.events.length > 36) eco.events.length = 36;
  return entry;
}

export function addEcosystemEvent(eco: EcosystemState, ev: Omit<EcosystemEvent, 'id'>): EcosystemEvent {
  return pushEcoEvent(eco, ev);
}

function clampTile(v: number, max: number): number {
  return Math.max(16, Math.min(max - 16, Math.round(v)));
}

export function createInitialEcosystem(
  worldWidth: number,
  worldHeight: number,
  seed: number,
  landmarks: WorldLandmark[] = [],
  world?: WorldData
): EcosystemState {
  const rng = createRng(seed + 4409);
  const cx = Math.floor(worldWidth / 2);
  const cy = Math.floor(worldHeight / 2);
  const scale = Math.min(worldWidth, worldHeight) / 384;

  const findLandmark = (kind: WorldLandmark['kind'], fx: number, fy: number) => {
    const lm = landmarks.find((l) => l.kind === kind);
    return lm ? { tx: lm.tx, ty: lm.ty } : { tx: clampTile(fx, worldWidth), ty: clampTile(fy, worldHeight) };
  };

  const fortPos = findLandmark('goblin_fortress', cx - 108 * scale, cy + 72 * scale);
  const dragonNestPos = findLandmark('dragon_nest', cx + 118 * scale, cy - 102 * scale);
  const gRot = rng() * Math.PI * 2;
  const gCos = Math.cos(gRot);
  const gSin = Math.sin(gRot);
  const gPos = (ox: number, oy: number) => ({
    tx: clampTile(cx + (ox * gCos - oy * gSin) * scale + (rng() - 0.5) * 18 * scale, worldWidth),
    ty: clampTile(cy + (ox * gSin + oy * gCos) * scale + (rng() - 0.5) * 18 * scale, worldHeight),
  });
  const pMoss = gPos(-54, -30);
  const pDeep = gPos(62, -54);
  const pMire = gPos(-78, 94);
  const pRed = gPos(86, 78);

  const goblinTribes: GoblinTribe[] = [
    {
      id: 'tribe_moss',
      name: 'Mossjaw Camp',
      kind: 'forest_camp',
      biome: 'dense_forest',
      chiefName: 'Chief Grak',
      population: 14,
      warriors: 5,
      scouts: 3,
      builders: 2,
      traders: 2,
      hunters: 2,
      food: 48,
      defense: 28,
      buildings: 12,
      territoryRadius: 18,
      mapTx: pMoss.tx,
      mapTy: pMoss.ty,
      disposition: 'neutral',
      relationScore: -5,
      raidCooldownDays: 3,
      discovered: false,
      lastActionDay: 1,
    },
    {
      id: 'tribe_ironcrag',
      name: 'Ironcrag Fortress',
      kind: 'mountain_fortress',
      biome: 'snow_mountains',
      chiefName: 'Warlord Skar',
      population: 22,
      warriors: 10,
      scouts: 4,
      builders: 3,
      traders: 1,
      hunters: 4,
      food: 62,
      defense: 58,
      buildings: 16,
      territoryRadius: 24,
      mapTx: fortPos.tx,
      mapTy: fortPos.ty,
      disposition: 'aggressive',
      relationScore: -48,
      raidCooldownDays: 2,
      discovered: false,
      lastActionDay: 1,
    },
    {
      id: 'tribe_deepgloam',
      name: 'Deepgloam Warrens',
      kind: 'cave_settlement',
      biome: 'cave',
      chiefName: 'Elder Snig',
      population: 12,
      warriors: 3,
      scouts: 2,
      builders: 3,
      traders: 3,
      hunters: 1,
      food: 44,
      defense: 34,
      buildings: 13,
      territoryRadius: 16,
      mapTx: pDeep.tx,
      mapTy: pDeep.ty,
      disposition: 'friendly',
      relationScore: 34,
      raidCooldownDays: 8,
      discovered: false,
      lastActionDay: 1,
    },
    {
      id: 'tribe_mirefang',
      name: 'Mirefang Stilt-Village',
      kind: 'swamp_village',
      biome: 'swamp',
      chiefName: 'Bog-Chief Vrek',
      population: 16,
      warriors: 5,
      scouts: 4,
      builders: 2,
      traders: 2,
      hunters: 3,
      food: 52,
      defense: 32,
      buildings: 14,
      territoryRadius: 18,
      mapTx: pMire.tx,
      mapTy: pMire.ty,
      disposition: 'neutral',
      relationScore: 2,
      raidCooldownDays: 4,
      discovered: false,
      lastActionDay: 1,
    },
    {
      id: 'tribe_redtusk',
      name: 'Redtusk Raiders',
      kind: 'raider_outpost',
      biome: 'desert',
      chiefName: 'Captain Vorg',
      population: 18,
      warriors: 9,
      scouts: 5,
      builders: 1,
      traders: 0,
      hunters: 3,
      food: 30,
      defense: 44,
      buildings: 13,
      territoryRadius: 20,
      mapTx: pRed.tx,
      mapTy: pRed.ty,
      disposition: 'aggressive',
      relationScore: -62,
      raidCooldownDays: 1,
      discovered: false,
      lastActionDay: 1,
    },
  ];

  const makeDragon = (
    id: string,
    name: string,
    kind: DragonKind,
    biome: BiomeType,
    size: number,
    color: string,
    accentColor: string,
    maxHp: number,
    damage: number,
    nestTx: number,
    nestTy: number,
    territoryRadius: number,
    abilities: DragonAbility[],
    hasEgg: boolean
  ): DragonEntity => ({
    id,
    name,
    kind,
    biome,
    size,
    color,
    accentColor,
    hp: maxHp,
    maxHp,
    damage,
    nestTx: clampTile(nestTx, worldWidth),
    nestTy: clampTile(nestTy, worldHeight),
    tx: clampTile(nestTx, worldWidth),
    ty: clampTile(nestTy, worldHeight),
    targetTx: clampTile(nestTx + 10, worldWidth),
    targetTy: clampTile(nestTy + 8, worldHeight),
    territoryRadius,
    state: 'resting',
    abilities,
    activeAbility: null,
    abilityTimer: 0,
    attackCooldown: 0,
    wingPhase: rng() * Math.PI * 2,
    altitude: 0,
    facingLeft: false,
    hasEgg,
    lastAttackDay: 0,
    respawnDay: null,
    generation: 1,
    discovered: false,
  });

  const dragons: DragonEntity[] = [
    makeDragon(
      'dragon_forest',
      'Sylvaris the Verdant',
      'forest',
      'ancient_forest',
      1.15,
      '#2c7a4b',
      '#9ef07a',
      3200,
      44,
      cx - 122 * scale,
      cy - 94 * scale,
      36,
      ['wing_gust', 'tail_attack', 'ground_slam'],
      true
    ),
    makeDragon(
      'dragon_mountain',
      'Cragmaw the Stonewing',
      'mountain',
      'mountain',
      1.28,
      '#696e75',
      '#d49d55',
      3800,
      50,
      cx + 88 * scale,
      cy - 124 * scale,
      40,
      ['ground_slam', 'tail_attack', 'aerial_attack'],
      false
    ),
    makeDragon(
      'dragon_fire',
      'Ignis the Caldera King',
      'fire',
      'volcanic',
      1.38,
      '#b8291e',
      '#ffbd42',
      4800,
      62,
      dragonNestPos.tx,
      dragonNestPos.ty,
      46,
      ['fire_breath', 'ground_slam', 'aerial_attack'],
      true
    ),
    makeDragon(
      'dragon_ice',
      'Glacia the Frostspire',
      'ice',
      'frozen_tundra',
      1.25,
      '#4696bf',
      '#d4f6ff',
      4000,
      52,
      cx - 118 * scale,
      cy - 134 * scale,
      40,
      ['ice_breath', 'wing_gust', 'aerial_attack'],
      true
    ),
    makeDragon(
      'dragon_ancient',
      'Aurelion the Ancient',
      'ancient',
      'dragon_territory',
      1.5,
      '#8f6a20',
      '#ffe57f',
      6000,
      72,
      cx + 128 * scale,
      cy + 120 * scale,
      50,
      ['fire_breath', 'wing_gust', 'ground_slam', 'aerial_attack'],
      true
    ),
    makeDragon(
      'dragon_shadow',
      'Noxis the Umbral Dread',
      'shadow',
      'dark_forest',
      1.3,
      '#3a2a54',
      '#c77dff',
      4400,
      58,
      cx - 134 * scale,
      cy + 118 * scale,
      42,
      ['tail_attack', 'wing_gust', 'aerial_attack'],
      false
    ),
  ];

  const eco: EcosystemState = {
    goblinTribes,
    captives: [],
    dragons,
    events: [],
    activeRaidTribeId: null,
    activeDragonDisasterId: null,
    nextSimDay: 2,
    lastRaidDay: 0,
    lastMythicNightDay: 0,
    mythicEventActive: false,
    activeMythicKinds: [],
    panicMode: false,
    panicReason: '',
    panicPhase: 'calm',
    panicRecoveryTimer: 0,
    panicThreatSources: [],
    panicLastThreatLabel: '',
    villagersLostToMythic: 0,
    mythicSlainCount: 0,
    villageDefenseScore: 20,
    elfCiv: createInitialElfCivilization(worldWidth, worldHeight, seed),
    blackMarket: createInitialBlackMarketState(worldWidth, worldHeight, seed, goblinTribes, landmarks),
    empire: createInitialEmpireState(worldWidth, worldHeight, seed, world),
  };

  pushEcoEvent(eco, {
    day: 1,
    kind: 'mythic_omen',
    title: 'Malam Ganjil: Kabut Kuno',
    detail: 'Penduduk berbisik bahwa hari ganjil (1, 3, 5, ...) dapat mengundang makhluk mitologi saat malam tiba.',
    source: 'Sesepuh Desa',
    tx: cx,
    ty: cy,
  });

  return eco;
}

/**
 * Normalizes saved ecosystem data cleanly — strips legacy nomadic villager fields from old V4 saves
 * without breaking goblin tribes, captives, dragons, or events.
 */
export function normalizeEcosystemState(
  raw: (Partial<EcosystemState> & { nomads?: unknown }) | undefined,
  worldWidth: number,
  worldHeight: number,
  seed: number,
  landmarks: WorldLandmark[]
): EcosystemState {
  if (!raw || !Array.isArray(raw.goblinTribes) || !Array.isArray(raw.dragons)) {
    return createInitialEcosystem(worldWidth, worldHeight, seed, landmarks);
  }
  const cleanEvents = Array.isArray(raw.events)
    ? raw.events
        .filter((e) => e && !String(e.kind).startsWith('nomad_') && String(e.kind) !== 'adventurer_expedition')
        .slice(0, 36)
    : [];
  return {
    goblinTribes: raw.goblinTribes.map((t) => ({
      ...t,
      buildings: Math.max(t.buildings || 0, 12),
    })),
    captives: Array.isArray(raw.captives) ? raw.captives.map((c) => ({ ...c })) : [],
    dragons: raw.dragons.map((d) => {
      const targetStats: Record<string, { hp: number; dmg: number }> = {
        dragon_forest: { hp: 3200, dmg: 44 },
        dragon_mountain: { hp: 3800, dmg: 50 },
        dragon_ice: { hp: 4000, dmg: 52 },
        dragon_shadow: { hp: 4400, dmg: 58 },
        dragon_fire: { hp: 4800, dmg: 62 },
        dragon_ancient: { hp: 6000, dmg: 72 },
      };
      const t = targetStats[d.id];
      if (t && d.maxHp < t.hp) {
        const ratio = d.maxHp > 0 ? d.hp / d.maxHp : 1;
        return {
          ...d,
          maxHp: t.hp,
          hp: d.state === 'dead' ? 0 : Math.max(1, Math.round(t.hp * ratio)),
          damage: Math.max(d.damage, t.dmg),
          provoked: Boolean(d.provoked),
        };
      }
      return { ...d, provoked: Boolean(d.provoked) };
    }),
    events: cleanEvents,
    activeRaidTribeId: raw.activeRaidTribeId ?? null,
    activeDragonDisasterId: raw.activeDragonDisasterId ?? null,
    nextSimDay: raw.nextSimDay ?? 2,
    lastRaidDay: raw.lastRaidDay ?? 0,
    lastMythicNightDay: raw.lastMythicNightDay ?? 0,
    mythicEventActive: false,
    activeMythicKinds: [],
    panicMode: false,
    panicReason: '',
    panicPhase: 'calm',
    panicRecoveryTimer: 0,
    panicThreatSources: [],
    panicLastThreatLabel: '',
    villagersLostToMythic: raw.villagersLostToMythic ?? 0,
    mythicSlainCount: raw.mythicSlainCount ?? 0,
    villageDefenseScore: raw.villageDefenseScore ?? 20,
    elfCiv: normalizeElfCivilizationState(raw.elfCiv, worldWidth, worldHeight, seed),
    blackMarket: normalizeBlackMarketState(raw.blackMarket, worldWidth, worldHeight, seed, raw.goblinTribes, landmarks),
    empire: normalizeEmpireState(raw.empire, worldWidth, worldHeight, seed),
  };
}

function updateDisposition(t: GoblinTribe): void {
  if (t.relationScore >= 25) t.disposition = 'friendly';
  else if (t.relationScore <= -25) t.disposition = 'aggressive';
  else t.disposition = 'neutral';
}

export function isOddCalendarDay(day: number): boolean {
  return day % 2 === 1;
}

/**
 * Picks a balanced set of mythological monsters for an odd-day night encounter.
 * Never spawns all 5 at once, scales fairly with day & village defense.
 */
export function rollOddDayMythicEncounter(
  day: number,
  defenseScore: number
): MythicThreatKind[] | null {
  if (!isOddCalendarDay(day)) return null;

  // Higher village defense reduces attack likelihood; plenty of quiet days with no rare mob
  const defenseMitigation = Math.min(0.2, defenseScore * 0.002);
  const baseChance = day === 1 ? 0.25 : day === 3 ? 0.36 : 0.42;
  if (Math.random() > Math.max(0.14, baseChance - defenseMitigation)) {
    return null;
  }

  if (day === 1) {
    // Rare introductory single encounter on Night 1
    return [Math.random() < 0.5 ? 'ghoul' : 'shadow_beast'];
  }

  // From Day 5+, very rare chance of a lone Ancient Demon boss event (never bundled with other rare mobs)
  if (day >= 5 && Math.random() < 0.12) {
    return ['ancient_demon'];
  }

  const singlePool: MythicThreatKind[] = ['wendigo', 'ghoul', 'shadow_beast', 'banshee'];
  const pick = singlePool[Math.floor(Math.random() * singlePool.length)];
  return [pick];
}

export function advanceEcosystemDay(
  eco: EcosystemState,
  day: number,
  worldWidth: number,
  worldHeight: number,
  villagers: Villager[],
  guardCount: number,
  playerTx: number,
  playerTy: number
): {
  headline: EcosystemEvent | null;
  triggerGoblinRaidTribeId: string | null;
  triggerDragonDisasterId: string | null;
  abductedVillagerId: string | null;
  migratedTribe: boolean;
  isFestivalDay: boolean;
} {
  let headline: EcosystemEvent | null = null;
  let triggerGoblinRaidTribeId: string | null = null;
  let triggerDragonDisasterId: string | null = null;
  let abductedVillagerId: string | null = null;
  let migratedTribe = false;
  let isFestivalDay = false;

  // Even-day peaceful events (trade boom / harvest festival / normal activity)
  if (!isOddCalendarDay(day)) {
    if (Math.random() < 0.45) {
      isFestivalDay = true;
      headline = pushEcoEvent(eco, {
        day,
        kind: 'village_festival',
        title: `Hari Genap: Pasar & Festival Desa`,
        detail: 'Pedagang dari permukiman tetangga dan penduduk merayakan hari aman dengan perdagangan ramai.',
        source: 'Alun-Alun Desa',
        tx: Math.floor(worldWidth / 2),
        ty: Math.floor(worldHeight / 2),
      });
    }
  } else {
    pushEcoEvent(eco, {
      day,
      kind: 'mythic_omen',
      title: `Peringatan Hari Ganjil (Hari ${day})`,
      detail: 'Nyalakan obor & api unggun! Makhluk mitologi dapat mengintai desa setelah matahari terbenam.',
      source: 'Menara Pengawas',
      tx: Math.floor(worldWidth / 2),
      ty: Math.floor(worldHeight / 2),
    });
  }

  // 1. Goblin tribes autonomous growth, economy & raid evaluation
  for (const t of eco.goblinTribes) {
    if (t.raidCooldownDays > 0) t.raidCooldownDays -= 1;
    t.food = Math.max(8, t.food + t.hunters * 2 + t.traders - Math.ceil(t.population * 0.35));
    if (t.food >= 50 && t.population < 36 && day % 2 === 0) {
      t.population += 1;
      if (t.builders >= 2) t.buildings = Math.min(20, t.buildings + 1);
      t.warriors += t.disposition === 'aggressive' ? 1 : 0;
      t.defense += 2;
    }
    const hungryFactor = t.food < 30 ? 0.25 : 0.08;
    const defenseFactor = Math.max(0.4, 1.2 - guardCount * 0.14);
    if (
      !eco.activeRaidTribeId &&
      t.disposition === 'aggressive' &&
      t.raidCooldownDays <= 0 &&
      day - eco.lastRaidDay >= 2 &&
      Math.random() < hungryFactor * defenseFactor
    ) {
      t.raidCooldownDays = 4;
      eco.activeRaidTribeId = t.id;
      eco.lastRaidDay = day;
      triggerGoblinRaidTribeId = t.id;
      headline = pushEcoEvent(eco, {
        day,
        kind: 'goblin_raid',
        title: `${t.name} Raiders Spotted!`,
        detail: `${t.chiefName} sent scouts and warriors toward Elaria Village.`,
        source: 'Watchtower Alarm',
        tx: t.mapTx,
        ty: t.mapTy,
      });

      const activeCaptives = eco.captives.filter((c) => !c.rescued);
      const femaleCandidates = villagers.filter(
        (v) =>
          v.gender === 'female' &&
          v.lifeStage !== 'child' &&
          v.profession !== 'guard' &&
          !activeCaptives.some((c) => c.villagerId === v.id)
      );
      const repelChance = Math.min(0.75, 0.22 + guardCount * 0.13);
      if (femaleCandidates.length > 0 && activeCaptives.length < 3 && Math.random() > repelChance) {
        const victim = femaleCandidates[Math.floor(Math.random() * femaleCandidates.length)];
        abductedVillagerId = victim.id;
        const captive: GoblinCaptive = {
          id: `gcap_${day}_${Date.now()}`,
          villagerId: victim.id,
          villagerName: victim.name,
          familyNote: victim.marriedToPlayer
            ? 'Your spouse was seized! Rescue them immediately.'
            : `${victim.name}'s family is begging for help at the village.`,
          fromSettlement: 'Elaria Village',
          tribeId: t.id,
          dayCaptured: day,
          ransomGold: 95 + day * 6,
          clueFound: false,
          rescued: false,
        };
        eco.captives.unshift(captive);
        headline = pushEcoEvent(eco, {
          day,
          kind: 'goblin_abduction',
          title: `${victim.name} Abducted by ${t.name}!`,
          detail: `Scouts tracked the raiders heading toward ${t.name} (${t.mapTx}, ${t.mapTy}). Rescue, negotiate, or pay ${captive.ransomGold}g.`,
          source: 'Villager Plea',
          tx: t.mapTx,
          ty: t.mapTy,
        });
      }
    } else if (t.food < 16 && day % 3 === 0) {
      t.mapTx = clampTile(t.mapTx + Math.round((Math.random() - 0.5) * 24), worldWidth);
      t.mapTy = clampTile(t.mapTy + Math.round((Math.random() - 0.5) * 24), worldHeight);
      migratedTribe = true;
      headline = pushEcoEvent(eco, {
        day,
        kind: 'goblin_migration',
        title: `${t.name} Migrated`,
        detail: `Low supplies pushed ${t.name} to relocate near (${t.mapTx}, ${t.mapTy}).`,
        source: 'Wandering Scout',
        tx: t.mapTx,
        ty: t.mapTy,
      });
    }
  }

  // 2. Dragons generational respawn & world disaster chance
  const cx = Math.floor(worldWidth / 2);
  const cy = Math.floor(worldHeight / 2);
  for (const d of eco.dragons) {
    if (d.state === 'dead') {
      if (d.respawnDay !== null && day >= d.respawnDay) {
        d.generation += 1;
        d.hp = d.maxHp;
        d.state = 'resting';
        d.respawnDay = null;
        d.tx = d.nestTx;
        d.ty = d.nestTy;
        d.provoked = false;
        headline = pushEcoEvent(eco, {
          day,
          kind: 'dragon_sighting',
          title: `New ${d.kind.toUpperCase()} Dragon Emerged`,
          detail: `A generation ${d.generation} dragon claimed ${d.name}'s old nest near (${d.nestTx}, ${d.nestTy}).`,
          source: 'Sky Watch',
          tx: d.nestTx,
          ty: d.nestTy,
        });
      }
      continue;
    }

    // Dragons are strictly territorial: they NEVER raid the village unless provoked by the player!
    if (
      d.provoked &&
      !eco.activeDragonDisasterId &&
      day - d.lastAttackDay >= 2
    ) {
      d.state = 'attacking';
      d.targetTx = cx + Math.round((Math.random() - 0.5) * 8);
      d.targetTy = cy + Math.round((Math.random() - 0.5) * 8);
      d.lastAttackDay = day;
      eco.activeDragonDisasterId = d.id;
      triggerDragonDisasterId = d.id;
      headline = pushEcoEvent(eco, {
        day,
        kind: 'dragon_attack',
        title: `BALAS DENDAM NAGA: ${d.name}!`,
        detail: `Karena wilayahnya diganggu, ${d.name} menyerbu Desa Elaria!`,
        source: 'Sky Alarm',
        tx: cx,
        ty: cy,
      });
    }
  }

  // 3. Periodic ambient ecosystem reports
  if (day >= eco.nextSimDay) {
    eco.nextSimDay = day + 2;
    const roll = Math.random();
    if (roll < 0.55) {
      const aliveDragon = eco.dragons.find((d) => d.state !== 'dead');
      if (aliveDragon) {
        pushEcoEvent(eco, {
          day,
          kind: 'dragon_sighting',
          title: `Dragon Sighted: ${aliveDragon.name}`,
          detail: `Merchants saw wing-shadows circling over (${aliveDragon.nestTx}, ${aliveDragon.nestTy}).`,
          source: 'Traveling Merchant',
          tx: aliveDragon.nestTx,
          ty: aliveDragon.nestTy,
        });
      }
    } else {
      pushEcoEvent(eco, {
        day,
        kind: 'monster_migration',
        title: 'Frontier Monster Migration',
        detail: `Packs shifted across the outer wilds near (${Math.round(playerTx + (Math.random() - 0.5) * 60)}, ${Math.round(playerTy + (Math.random() - 0.5) * 60)}).`,
        source: 'Guard Report',
      });
    }
  }

  return {
    headline,
    triggerGoblinRaidTribeId,
    triggerDragonDisasterId,
    abductedVillagerId,
    migratedTribe,
    isFestivalDay,
  };
}

/**
 * Lightweight interval-based ecosystem AI stepper (dragons patrolling & discovery).
 * Nomadic wandering groups have been removed so NPCs always belong to permanent settlements.
 */
export function stepEcosystemEntities(
  eco: EcosystemState,
  dt: number,
  worldWidth: number,
  worldHeight: number,
  playerTx: number,
  playerTy: number,
  day: number
): void {
  const cx = Math.floor(worldWidth / 2);
  const cy = Math.floor(worldHeight / 2);

  for (let di = 0; di < eco.dragons.length; di++) {
    const d = eco.dragons[di];
    if (d.state === 'dead') continue;
    if (d.attackCooldown > 0) d.attackCooldown = Math.max(0, d.attackCooldown - dt);
    if (d.abilityTimer > 0) {
      d.abilityTimer = Math.max(0, d.abilityTimer - dt);
      if (d.abilityTimer <= 0) d.activeAbility = null;
    }

    const dxP = d.tx - playerTx;
    const dyP = d.ty - playerTy;
    const pDistSq = dxP * dxP + dyP * dyP;
    if (pDistSq < 28 * 28 && !d.discovered) {
      d.discovered = true;
      pushEcoEvent(eco, {
        day,
        kind: 'dragon_sighting',
        title: `Encountered ${d.name}!`,
        detail: `You entered the territory of a ${d.kind} dragon!`,
        source: 'Field Log',
        tx: Math.round(d.tx),
        ty: Math.round(d.ty),
      });
    }

    // Only animate wings fast when near player (CPU optimization)
    const wingSpeed = pDistSq < 34 * 34 ? 5.2 : 1.5;
    d.wingPhase += dt * wingSpeed;

    if (d.state === 'resting') {
      d.altitude = Math.max(0, d.altitude - dt * 14);
      const enterTerr = Math.hypot(playerTx - d.nestTx, playerTy - d.nestTy) <= Math.min(20, d.territoryRadius * 0.55);
      if (pDistSq < 15 * 15 || enterTerr) {
        d.state = 'attacking';
        d.provoked = true;
        d.targetTx = playerTx;
        d.targetTy = playerTy;
      } else if (Math.random() < 0.015 * dt) {
        d.state = 'patrolling';
        const ang = Math.random() * Math.PI * 2;
        const rad = 6 + Math.random() * Math.max(10, d.territoryRadius * 0.6);
        d.targetTx = clampTile(d.nestTx + Math.cos(ang) * rad, worldWidth);
        d.targetTy = clampTile(d.nestTy + Math.sin(ang) * rad, worldHeight);
      }
    } else if (d.state === 'patrolling' || d.state === 'returning') {
      d.altitude = Math.min(26, d.altitude + dt * 16);
      const dx = d.targetTx - d.tx;
      const dy = d.targetTy - d.ty;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.2) d.facingLeft = dx < 0;
      const speed = 2.4;
      if (dist < 1.8) {
        if (d.state === 'returning') {
          d.state = 'resting';
          d.provoked = false;
          if (eco.activeDragonDisasterId === d.id) eco.activeDragonDisasterId = null;
        } else {
          d.state = 'returning';
          d.targetTx = d.nestTx;
          d.targetTy = d.nestTy;
        }
      } else {
        d.tx += (dx / dist) * speed * dt;
        d.ty += (dy / dist) * speed * dt;
      }
      const enterTerr = Math.hypot(playerTx - d.nestTx, playerTy - d.nestTy) <= Math.min(20, d.territoryRadius * 0.55);
      if ((pDistSq < 15 * 15 || enterTerr) && d.state === 'patrolling') {
        d.state = 'attacking';
        d.provoked = true;
      }
    } else if (d.state === 'attacking') {
      d.altitude = Math.min(22, d.altitude + dt * 12);
      const isDisaster = eco.activeDragonDisasterId === d.id;
      const goalTx = isDisaster ? cx : playerTx;
      const goalTy = isDisaster ? cy : playerTy;
      const dx = goalTx - d.tx;
      const dy = goalTy - d.ty;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.2) d.facingLeft = dx < 0;
      const enraged = d.hp < d.maxHp * 0.5;
      const speed = (isDisaster ? 3.2 : 2.9) * (enraged ? 1.18 : 1);
      if (dist > 2.2) {
        d.tx += (dx / dist) * speed * dt;
        d.ty += (dy / dist) * speed * dt;
      }
      if (
        (!isDisaster && Math.hypot(d.tx - d.nestTx, d.ty - d.nestTy) > d.territoryRadius + 16) ||
        d.hp < d.maxHp * 0.14
      ) {
        d.state = 'returning';
        d.targetTx = d.nestTx;
        d.targetTy = d.nestTy;
        if (eco.activeDragonDisasterId === d.id) eco.activeDragonDisasterId = null;
      }
    }
  }
}

export function adjustGoblinTribeRelation(tribe: GoblinTribe, delta: number): void {
  tribe.relationScore = Math.max(-100, Math.min(100, tribe.relationScore + delta));
  updateDisposition(tribe);
}
