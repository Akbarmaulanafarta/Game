import { TILE_SIZE } from './constants';
import {
  CivilizationState,
  DivineEntityState,
  DivineWhisperEntry,
  ImperialCareerRank,
  ImperialCareerState,
  ImperialHeroState,
  ImperialPowerKey,
  MythicEncounterState,
  NpcHeroPower,
  NpcHeroState,
  NpcHeroSystemState,
  RoyalRuleState,
  SkyRealmState,
} from './types';
import { normalizeImperialFactions, normalizeRoyalFactions } from './worldRealism';
import { drawSingleNameLabel, ensureFixedEntityId, ensureFixedEntityName } from './npcIdentity';
import { normalizeFiveGodsState, normalizeMiniMonument } from './fiveGods';

// ---------- Mythic & Invisible Shield Balance Constants ----------
export const INVISIBLE_SHIELD_DURATION = 45;
export const INVISIBLE_SHIELD_COOLDOWN = 60;
export const INVISIBLE_SHIELD_MAX_HITS = 5;
export const STAG_MIN_DAY_COOLDOWN = 2;
export const STAG_REALTIME_COOLDOWN_SEC = 240;
export const SPRITE_REALTIME_COOLDOWN_SEC = 90;
export const RELIC_DROP_DAY_COOLDOWN = 4;
/** True Hero NPCs can only be born at most once every 20 in-game days (anti-spam). */
export const HERO_SPAWN_COOLDOWN_DAYS = 20;
/** Chance that a child born to the player inherits Hero talent/potential. */
export const PLAYER_CHILD_HERO_CHANCE = 0.15;

export function createInitialMythicEncounterState(): MythicEncounterState {
  return {
    lastStagSpawnDay: -99,
    lastStagCooldownUntil: 0,
    lastSpriteSpawnDay: -99,
    lastSpriteCooldownUntil: 0,
    lastRelicDropDay: -99,
    relicDropsCount: 0,
    activeShieldTimer: 0,
    shieldCooldownTimer: 0,
    shieldHitsRemaining: 0,
    shieldTotalBlocked: 0,
  };
}

/**
 * Hero NPC damage guard: while in active lifecycle (child/adult/elder),
 * True Hero NPCs are invulnerable to combat damage & accidental death bugs.
 */
export function damageNpcHero(hero: NpcHeroState | null | undefined, _amount: number): number {
  if (!hero) return 0;
  if (hero.invulnerable !== false) {
    hero.hp = hero.maxHp;
    return 0;
  }
  return 0;
}

// ---------- Seeded deterministic RNG (saved inside CivilizationState so reload cannot reroll!) ----------
function nextSeededRand(seed: number): { value: number; nextSeed: number } {
  let s = (seed >>> 0) || 123456789;
  s ^= s << 13;
  s ^= s >>> 17;
  s ^= s << 5;
  const nextSeed = s >>> 0;
  return { value: (nextSeed % 100000) / 100000, nextSeed };
}

const HERO_FIRST_NAMES = [
  'Aurel',
  'Kaelen',
  'Lyra',
  'Thalor',
  'Seren',
  'Bram',
  'Elowen',
  'Darius',
  'Caelia',
  'Ronan',
  'Miriel',
  'Valen',
];

const HERO_TITLES = [
  'Cahaya Fajar',
  'Penjaga Elaria',
  'Bintang Senja',
  'Pelindung Rakyat',
  'Pedang Angin',
  'Perisai Perak',
];

const HERO_POWERS: NpcHeroPower[] = [
  'guardian_aura',
  'storm_blade',
  'sun_heal',
  'shield_bearer',
];

export const NPC_HERO_POWER_LABELS: Record<NpcHeroPower, string> = {
  guardian_aura: 'Aura Penjaga',
  storm_blade: 'Tebasan Badai',
  sun_heal: 'Sinar Pemulih',
  shield_bearer: 'Perisai Suci',
};

const HERO_SKINS = ['#f3cfb1', '#e0b08a', '#c9936d', '#f5d9c3'];
const HERO_HAIRS = ['#f2d16b', '#523622', '#c85b3a', '#e8edf5', '#2a2230'];
const HERO_CLOAKS = ['#2d7dd2', '#c93b3b', '#2d936c', '#9c4dca', '#d4a017'];
const HERO_ARMORS = ['#dbe7f5', '#f2e4bd', '#c8d6e5', '#e8d5c4'];

export function createInitialNpcHeroSystem(seed: number): NpcHeroSystemState {
  const safeSeed = ((seed ^ 0x5f3759df) >>> 0) || 987654321;
  const r = nextSeededRand(safeSeed);
  return {
    active: null,
    nextRollDay: 2 + Math.floor(r.value * 4), // First chance between day 2..5
    rngSeed: r.nextSeed,
    history: [],
    mourningUntilDay: 0,
    lastHeroSpawnDay: -99,
    nextHeroEligibleDay: 2,
  };
}

export function createInitialImperialHeroState(): ImperialHeroState {
  return {
    status: 'none',
    auraEnabled: true,
    requiredContribution: 120,
    requiredRep: 55,
    requiredThreats: 2,
    threatsDefeated: 0,
    questsCompleted: 0,
  };
}

export function normalizeHeroSystems(
  civ: CivilizationState,
  worldSeed = 1337
): void {
  if (!civ.npcHero) {
    civ.npcHero = createInitialNpcHeroSystem(worldSeed);
  } else {
    if (!Array.isArray(civ.npcHero.history)) civ.npcHero.history = [];
    if (typeof civ.npcHero.nextRollDay !== 'number') civ.npcHero.nextRollDay = 2;
    if (typeof civ.npcHero.rngSeed !== 'number' || civ.npcHero.rngSeed === 0) {
      civ.npcHero.rngSeed = ((worldSeed ^ 0x5f3759df) >>> 0) || 987654321;
    }
    if (typeof civ.npcHero.mourningUntilDay !== 'number') civ.npcHero.mourningUntilDay = 0;
    if (typeof civ.npcHero.lastHeroSpawnDay !== 'number' || !Number.isFinite(civ.npcHero.lastHeroSpawnDay)) {
      if (civ.npcHero.active) {
        civ.npcHero.lastHeroSpawnDay = civ.npcHero.active.birthDay;
      } else if (civ.npcHero.history.length > 0) {
        civ.npcHero.lastHeroSpawnDay = civ.npcHero.history[0].birthDay;
      } else {
        civ.npcHero.lastHeroSpawnDay = -99;
      }
    }
    if (typeof civ.npcHero.nextHeroEligibleDay !== 'number' || !Number.isFinite(civ.npcHero.nextHeroEligibleDay)) {
      civ.npcHero.nextHeroEligibleDay =
        civ.npcHero.lastHeroSpawnDay >= 0
          ? civ.npcHero.lastHeroSpawnDay + HERO_SPAWN_COOLDOWN_DAYS
          : civ.npcHero.nextRollDay;
    }
    // Never let nextRollDay bypass an active 20-day cooldown
    if (!civ.npcHero.active && civ.npcHero.lastHeroSpawnDay >= 0) {
      const minDay = civ.npcHero.lastHeroSpawnDay + HERO_SPAWN_COOLDOWN_DAYS;
      if (civ.npcHero.nextHeroEligibleDay < minDay) civ.npcHero.nextHeroEligibleDay = minDay;
      if (civ.npcHero.nextRollDay < civ.npcHero.nextHeroEligibleDay) {
        civ.npcHero.nextRollDay = civ.npcHero.nextHeroEligibleDay;
      }
    }
    if (civ.npcHero.active) {
      const h = civ.npcHero.active;
      h.id = ensureFixedEntityId(h.id, 'hero', `hero_${h.birthDay ?? 0}_${h.power ?? 'aura'}`);
      h.name = ensureFixedEntityName(h.name, h.id, 'hero');
      h.invulnerable = true;
      if (!Number.isFinite(h.maxHp) || h.maxHp <= 0) {
        h.maxHp = h.stage === 'adult' ? 220 : h.stage === 'elder' ? 110 : 65;
      }
      // Keep active hero healthy while invulnerable during its active lifecycle
      h.hp = h.maxHp;
      if (!Number.isFinite(h.x) || !Number.isFinite(h.y)) {
        h.x = (h.homeTx + 0.5) * TILE_SIZE;
        h.y = (h.homeTy + 0.5) * TILE_SIZE;
      }
      if (typeof h.deeds !== 'number' || !Number.isFinite(h.deeds)) h.deeds = 0;
    }
  }

  if (!civ.imperialHero) {
    civ.imperialHero = createInitialImperialHeroState();
  } else {
    if (!civ.imperialHero.status) civ.imperialHero.status = 'none';
    if (typeof civ.imperialHero.requiredContribution !== 'number') civ.imperialHero.requiredContribution = 120;
    if (typeof civ.imperialHero.requiredRep !== 'number') civ.imperialHero.requiredRep = 55;
    if (typeof civ.imperialHero.requiredThreats !== 'number') civ.imperialHero.requiredThreats = 2;
    if (typeof civ.imperialHero.threatsDefeated !== 'number') civ.imperialHero.threatsDefeated = 0;
    if (typeof civ.imperialHero.questsCompleted !== 'number') civ.imperialHero.questsCompleted = 0;
    if (typeof civ.imperialHero.auraEnabled !== 'boolean') civ.imperialHero.auraEnabled = true;
  }

  if (!civ.mythicState || typeof civ.mythicState !== 'object') {
    civ.mythicState = createInitialMythicEncounterState();
  } else {
    const ms = civ.mythicState;
    if (typeof ms.lastStagSpawnDay !== 'number' || !Number.isFinite(ms.lastStagSpawnDay)) ms.lastStagSpawnDay = -99;
    if (typeof ms.lastStagCooldownUntil !== 'number' || !Number.isFinite(ms.lastStagCooldownUntil)) ms.lastStagCooldownUntil = 0;
    if (typeof ms.lastSpriteSpawnDay !== 'number' || !Number.isFinite(ms.lastSpriteSpawnDay)) ms.lastSpriteSpawnDay = -99;
    if (typeof ms.lastSpriteCooldownUntil !== 'number' || !Number.isFinite(ms.lastSpriteCooldownUntil)) ms.lastSpriteCooldownUntil = 0;
    if (typeof ms.lastRelicDropDay !== 'number' || !Number.isFinite(ms.lastRelicDropDay)) ms.lastRelicDropDay = -99;
    if (typeof ms.relicDropsCount !== 'number' || !Number.isFinite(ms.relicDropsCount)) ms.relicDropsCount = 0;
    if (typeof ms.activeShieldTimer !== 'number' || !Number.isFinite(ms.activeShieldTimer)) ms.activeShieldTimer = 0;
    ms.activeShieldTimer = Math.max(0, Math.min(INVISIBLE_SHIELD_DURATION, ms.activeShieldTimer));
    if (typeof ms.shieldCooldownTimer !== 'number' || !Number.isFinite(ms.shieldCooldownTimer)) ms.shieldCooldownTimer = 0;
    ms.shieldCooldownTimer = Math.max(0, Math.min(INVISIBLE_SHIELD_COOLDOWN, ms.shieldCooldownTimer));
    if (typeof ms.shieldHitsRemaining !== 'number' || !Number.isFinite(ms.shieldHitsRemaining)) ms.shieldHitsRemaining = 0;
    ms.shieldHitsRemaining = Math.max(0, Math.min(INVISIBLE_SHIELD_MAX_HITS, Math.floor(ms.shieldHitsRemaining)));
    if (typeof ms.shieldTotalBlocked !== 'number' || !Number.isFinite(ms.shieldTotalBlocked)) ms.shieldTotalBlocked = 0;
  }

  if (!civ.divineEntity || typeof civ.divineEntity !== 'object') {
    civ.divineEntity = createInitialDivineEntity();
  } else {
    const de = civ.divineEntity;
    if (!de.id) de.id = 'divine_voice_elaria';
    if (!de.name) de.name = 'Voice of the Divine';
    if (typeof de.manifested !== 'boolean') de.manifested = false;
    // Keep hidden/physicallySpawned strictly synchronized with manifested state
    de.hidden = !de.manifested;
    de.physicallySpawned = de.manifested;
    if (typeof de.kneelingActive !== 'boolean') de.kneelingActive = de.manifested;
    if (typeof de.generation !== 'number' || !Number.isFinite(de.generation) || de.generation < 1) de.generation = 1;
    if (typeof de.wrath !== 'number' || !Number.isFinite(de.wrath)) de.wrath = 0;
    de.wrath = Math.max(0, Math.min(100, de.wrath));
    if (typeof de.stage1Threshold !== 'number' || !Number.isFinite(de.stage1Threshold) || de.stage1Threshold <= 0) {
      de.stage1Threshold = DIVINE_STAGE1_THRESHOLD;
    }
    if (typeof de.stage2Threshold !== 'number' || !Number.isFinite(de.stage2Threshold) || de.stage2Threshold <= de.stage1Threshold) {
      de.stage2Threshold = DIVINE_STAGE2_THRESHOLD;
    }
    if (typeof de.wrathThreshold !== 'number' || !Number.isFinite(de.wrathThreshold) || de.wrathThreshold <= 0) {
      de.wrathThreshold = de.stage2Threshold;
    }
    if (de.manifested) {
      de.wrathStage = 2;
    } else if (de.wrathStage !== 0 && de.wrathStage !== 1 && de.wrathStage !== 2) {
      de.wrathStage = de.wrath >= de.stage1Threshold ? 1 : 0;
    } else if (de.wrathStage === 2 && !de.manifested) {
      de.wrathStage = 1;
    }
    if (typeof de.bossX !== 'number' || !Number.isFinite(de.bossX)) de.bossX = 0;
    if (typeof de.bossY !== 'number' || !Number.isFinite(de.bossY)) de.bossY = 0;
    if (typeof de.bossMaxHp !== 'number' || !Number.isFinite(de.bossMaxHp) || de.bossMaxHp <= 0) de.bossMaxHp = DIVINE_BOSS_MAX_HP;
    if (typeof de.bossHp !== 'number' || !Number.isFinite(de.bossHp)) de.bossHp = de.bossMaxHp;
    if (typeof de.bossAttackCooldown !== 'number' || !Number.isFinite(de.bossAttackCooldown)) de.bossAttackCooldown = 2.4;
    if (typeof de.bossPatternTimer !== 'number' || !Number.isFinite(de.bossPatternTimer)) de.bossPatternTimer = 1.5;
    if (typeof de.bossTelegraphTimer !== 'number' || !Number.isFinite(de.bossTelegraphTimer)) de.bossTelegraphTimer = 0;
    if (!de.bossTelegraphType) de.bossTelegraphType = 'none';
    if (typeof de.bossTelegraphX !== 'number' || !Number.isFinite(de.bossTelegraphX)) de.bossTelegraphX = 0;
    if (typeof de.bossTelegraphY !== 'number' || !Number.isFinite(de.bossTelegraphY)) de.bossTelegraphY = 0;
    if (typeof de.defeatedCount !== 'number' || !Number.isFinite(de.defeatedCount)) de.defeatedCount = 0;
    if (typeof de.awaitingRebirth !== 'boolean') de.awaitingRebirth = false;
    if (typeof de.godDefeatedDay === 'number' && !Number.isFinite(de.godDefeatedDay)) de.godDefeatedDay = undefined;
    if (typeof de.godRespawnDay === 'number' && !Number.isFinite(de.godRespawnDay)) de.godRespawnDay = undefined;
    if (de.awaitingRebirth) {
      de.manifested = false;
      de.hidden = true;
      de.physicallySpawned = false;
      de.kneelingActive = false;
      de.wrath = 0;
      de.wrathStage = 0;
      if (typeof de.godRespawnDay !== 'number' && typeof de.godDefeatedDay === 'number') {
        de.godRespawnDay = de.godDefeatedDay + DIVINE_REBIRTH_COOLDOWN_DAYS;
      }
    }
    if (!Array.isArray(de.globalRumors)) de.globalRumors = [];
    if (typeof de.lastWhisperTime !== 'number' || !Number.isFinite(de.lastWhisperTime)) de.lastWhisperTime = 0;
    if (typeof de.lastWhisperDay !== 'number' || !Number.isFinite(de.lastWhisperDay)) de.lastWhisperDay = 0;
    if (typeof de.whisperCooldownSec !== 'number' || !Number.isFinite(de.whisperCooldownSec)) de.whisperCooldownSec = 135;
    if (typeof de.whispersCount !== 'number' || !Number.isFinite(de.whispersCount)) de.whispersCount = 0;
    if (!de.lastMessage) de.lastMessage = '';
    if (!Array.isArray(de.history)) de.history = [];
  }

  if (!civ.skyRealm || typeof civ.skyRealm !== 'object') {
    civ.skyRealm = createInitialSkyRealmState();
  } else {
    const sr = civ.skyRealm;
    if (typeof sr.active !== 'boolean') sr.active = false;
    sr.inDivineRealm = sr.active;
    if (!sr.active && sr.lastKillerType === 'divine') sr.lastKillerType = undefined;
    if (typeof sr.playerX !== 'number' || !Number.isFinite(sr.playerX)) sr.playerX = 80;
    if (typeof sr.playerY !== 'number' || !Number.isFinite(sr.playerY)) sr.playerY = 210;
    if (typeof sr.checkpointX !== 'number' || !Number.isFinite(sr.checkpointX)) sr.checkpointX = 80;
    if (typeof sr.checkpointY !== 'number' || !Number.isFinite(sr.checkpointY)) sr.checkpointY = 210;
    if (typeof sr.portalX !== 'number' || !Number.isFinite(sr.portalX)) sr.portalX = 640;
    if (typeof sr.portalY !== 'number' || !Number.isFinite(sr.portalY)) sr.portalY = 210;
    if (!Array.isArray(sr.guardians) || sr.guardians.length === 0) {
      sr.guardians = createInitialSkyRealmState().guardians;
    }
    if (typeof sr.hitsTaken !== 'number' || !Number.isFinite(sr.hitsTaken)) sr.hitsTaken = 0;
    if (typeof sr.escapeCount !== 'number' || !Number.isFinite(sr.escapeCount)) sr.escapeCount = 0;
    if (typeof sr.enteredCount !== 'number' || !Number.isFinite(sr.enteredCount)) sr.enteredCount = 0;
  }
  civ.inDivineRealm = Boolean(civ.skyRealm?.active);
  if (!civ.lastDamageSource) civ.lastDamageSource = 'unknown';

  if (!civ.royalRule || typeof civ.royalRule !== 'object') {
    civ.royalRule = createInitialRoyalRuleState(Boolean(civ.royalTitle));
  } else {
    const rr = civ.royalRule;
    if (typeof rr.isKing !== 'boolean') rr.isKing = Boolean(civ.royalTitle);
    if (typeof rr.royalTreasury !== 'number' || !Number.isFinite(rr.royalTreasury)) rr.royalTreasury = rr.isKing ? 800 : 0;
    if (!rr.taxRate) rr.taxRate = 'normal';
    if (typeof rr.subsidyActive !== 'boolean') rr.subsidyActive = false;
    if (typeof rr.unrest !== 'number' || !Number.isFinite(rr.unrest)) rr.unrest = 0;
    rr.unrest = Math.max(0, Math.min(100, rr.unrest));
    if (typeof rr.royalArsenalUnlocked !== 'boolean') rr.royalArsenalUnlocked = rr.isKing;
    if (typeof rr.royalArsenalClaimed !== 'boolean') rr.royalArsenalClaimed = false;
    if (typeof rr.royalGuardsActive !== 'number' || !Number.isFinite(rr.royalGuardsActive)) rr.royalGuardsActive = 0;
    if (!rr.royalGuardOrder) rr.royalGuardOrder = 'escort';
    if (typeof rr.coupCount !== 'number' || !Number.isFinite(rr.coupCount)) rr.coupCount = 0;
    if (!Array.isArray(rr.invasionLog)) rr.invasionLog = [];
    if (!Array.isArray(rr.coupHistory)) rr.coupHistory = [];
    normalizeRoyalFactions(rr);
  }

  if (!civ.imperialCareer || typeof civ.imperialCareer !== 'object') {
    civ.imperialCareer = createInitialImperialCareerState();
  } else {
    const ic = civ.imperialCareer;
    if (!ic.rank) ic.rank = 'none';
    if (typeof ic.level !== 'number' || !Number.isFinite(ic.level)) {
      ic.level = IMPERIAL_CAREER_TIERS.find((t) => t.rank === ic.rank)?.level ?? 0;
    }
    if (!Array.isArray(ic.unlockedPowers)) ic.unlockedPowers = [];
    if (!ic.powerCooldownDay || typeof ic.powerCooldownDay !== 'object') ic.powerCooldownDay = {};
    if (typeof ic.decreesIssued !== 'number' || !Number.isFinite(ic.decreesIssued)) ic.decreesIssued = 0;
    normalizeImperialFactions(ic);
  }

  civ.fiveGods = normalizeFiveGodsState(civ.fiveGods);
  civ.miniMonument = normalizeMiniMonument(civ.miniMonument);
  if (typeof civ.centurySkipCount !== 'number' || !Number.isFinite(civ.centurySkipCount)) {
    civ.centurySkipCount = 0;
  }
}

export const DIVINE_WHISPER_COOLDOWN_SEC = 135;
export const DIVINE_STAGE1_THRESHOLD = 45;
export const DIVINE_STAGE2_THRESHOLD = 100;
export const DIVINE_WRATH_THRESHOLD = DIVINE_STAGE2_THRESHOLD;
export const DIVINE_REBIRTH_COOLDOWN_DAYS = 6;
export const DIVINE_BOSS_MAX_HP = 780;

export interface ImperialCareerTierDef {
  rank: ImperialCareerRank;
  level: number;
  label: string;
  reqRep: number;
  reqContrib: number;
  reqGold: number;
  powerKey?: ImperialPowerKey;
  powerLabel: string;
  powerDesc: string;
}

export const IMPERIAL_CAREER_TIERS: ImperialCareerTierDef[] = [
  {
    rank: 'none',
    level: 0,
    label: 'Warga Biasa',
    reqRep: 0,
    reqContrib: 0,
    reqGold: 0,
    powerLabel: 'Belum ada kekuasaan',
    powerDesc: 'Mulai karier untuk memperoleh wewenang resmi Kekaisaran.',
  },
  {
    rank: 'scribe',
    level: 1,
    label: 'Juru Tulis Kekaisaran',
    reqRep: 10,
    reqContrib: 20,
    reqGold: 80,
    powerKey: 'petition_pardon',
    powerLabel: 'Petisi & Pengampunan',
    powerDesc: 'Kurangi wanted level & redakan ketegangan hukum desa.',
  },
  {
    rank: 'magistrate',
    level: 2,
    label: 'Hakim Daerah',
    reqRep: 28,
    reqContrib: 55,
    reqGold: 180,
    powerKey: 'patrol_budget',
    powerLabel: 'Anggaran & Patroli',
    powerDesc: 'Cairkan dana daerah (+140g) dan tenangkan kepanikan warga.',
  },
  {
    rank: 'minister',
    level: 3,
    label: 'Menteri Dagang & Pajak',
    reqRep: 48,
    reqContrib: 95,
    reqGold: 320,
    powerKey: 'trade_policy',
    powerLabel: 'Kebijakan Pajak & Dagang',
    powerDesc: 'Terbitkan stimulus dagang (+260g, -18 unrest, +8 rep).',
  },
  {
    rank: 'chancellor',
    level: 4,
    label: 'Kanselir Agung Dewan',
    reqRep: 70,
    reqContrib: 140,
    reqGold: 520,
    powerKey: 'command_garrison',
    powerLabel: 'Komando Pasukan Lokal',
    powerDesc: 'Kerahkan garnisun: hentikan raid, hapus wanted & pulihkan keamanan.',
  },
  {
    rank: 'king',
    level: 5,
    label: 'Raja Elaria',
    reqRep: 80,
    reqContrib: 180,
    reqGold: 800,
    powerLabel: 'Takhta Kerajaan Penuh',
    powerDesc: 'Kekuasaan Raja sejati: kas kerajaan, pengawal, ekonomi & risiko kudeta. (Butuh 1 Medali Kerajaan/Penghormatan).',
  },
];

export function createInitialRoyalRuleState(isKing = false): RoyalRuleState {
  return {
    isKing,
    royalTreasury: isKing ? 800 : 0,
    taxRate: 'normal',
    subsidyActive: false,
    unrest: 0,
    royalArsenalUnlocked: isKing,
    royalArsenalClaimed: false,
    royalGuardsActive: 0,
    royalGuardOrder: 'escort',
    coupCount: 0,
    invasionLog: [],
    coupHistory: [],
  };
}

export function createInitialImperialCareerState(): ImperialCareerState {
  return {
    rank: 'none',
    level: 0,
    unlockedPowers: [],
    powerCooldownDay: {},
    decreesIssued: 0,
  };
}

export function createInitialSkyRealmState(): SkyRealmState {
  return {
    active: false,
    inDivineRealm: false,
    playerX: 84,
    playerY: 210,
    checkpointX: 84,
    checkpointY: 210,
    portalX: 636,
    portalY: 210,
    guardians: [
      { id: 'sg_1', x: 220, y: 150, patrolMinX: 160, patrolMaxX: 310, speed: 62, dir: 1, radius: 28 },
      { id: 'sg_2', x: 380, y: 268, patrolMinX: 280, patrolMaxX: 470, speed: 74, dir: -1, radius: 30 },
      { id: 'sg_3', x: 520, y: 165, patrolMinX: 430, patrolMaxX: 590, speed: 82, dir: 1, radius: 30 },
    ],
    hitsTaken: 0,
    escapeCount: 0,
    enteredCount: 0,
  };
}

export function createInitialDivineEntity(): DivineEntityState {
  return {
    id: 'divine_voice_elaria',
    name: 'Voice of the Divine',
    hidden: true,
    physicallySpawned: false,
    lastWhisperTime: 0,
    lastWhisperDay: 0,
    whisperCooldownSec: DIVINE_WHISPER_COOLDOWN_SEC,
    whispersCount: 0,
    lastMessage: '',
    history: [],
    generation: 1,
    wrath: 0,
    wrathStage: 0,
    stage1Threshold: DIVINE_STAGE1_THRESHOLD,
    stage2Threshold: DIVINE_STAGE2_THRESHOLD,
    wrathThreshold: DIVINE_STAGE2_THRESHOLD,
    manifested: false,
    kneelingActive: false,
    bossX: 0,
    bossY: 0,
    bossHp: DIVINE_BOSS_MAX_HP,
    bossMaxHp: DIVINE_BOSS_MAX_HP,
    bossAttackCooldown: 2.4,
    bossPatternTimer: 1.5,
    bossTelegraphTimer: 0,
    bossTelegraphType: 'none',
    bossTelegraphX: 0,
    bossTelegraphY: 0,
    defeatedCount: 0,
    globalRumors: [],
  };
}

/**
 * 2-Stage Divine Escalation:
 * - Stage 1 (wrath >= stage1Threshold): warning only (quake, thunder, angry Divine voice, mobs panic). NO physical body!
 * - Stage 2 (wrath >= stage2Threshold): full dragon-sized humanoid manifestation + kneeling aura.
 */
export function addDivineWrath(
  civ: CivilizationState,
  delta: number,
  reason: string
): 'none' | 'stage1_warning' | 'stage2_manifest' {
  normalizeHeroSystems(civ);
  const de = civ.divineEntity!;
  if (de.manifested || de.awaitingRebirth) return 'none';
  const prevStage = de.wrathStage;
  de.wrath = Math.max(0, Math.min(de.stage2Threshold, de.wrath + delta));
  if (delta > 0) de.lastWrathReason = reason;

  if (prevStage === 0 && de.wrath >= de.stage1Threshold && de.wrath < de.stage2Threshold) {
    de.wrathStage = 1;
    de.hidden = true;
    de.physicallySpawned = false;
    return 'stage1_warning';
  }
  if (de.wrath >= de.stage2Threshold) {
    if (prevStage === 0) {
      // First severe offense still respects 2-stage pacing: cap at Stage 1 warning first!
      de.wrath = de.stage1Threshold + 12;
      de.wrathStage = 1;
      de.hidden = true;
      de.physicallySpawned = false;
      return 'stage1_warning';
    }
    de.wrathStage = 2;
    return 'stage2_manifest';
  }
  return 'none';
}

/** Spawns the colossal dragon-sized humanoid Divine entity in world space (Stage 2 only). */
export function manifestDivineBoss(
  civ: CivilizationState,
  targetX: number,
  targetY: number
): DivineEntityState {
  normalizeHeroSystems(civ);
  const de = civ.divineEntity!;
  de.manifested = true;
  de.hidden = false;
  de.physicallySpawned = true;
  de.kneelingActive = true;
  de.wrathStage = 2;
  de.bossX = targetX;
  de.bossY = targetY;
  de.bossMaxHp = DIVINE_BOSS_MAX_HP + Math.max(0, de.generation - 1) * 180;
  de.bossHp = de.bossMaxHp;
  de.bossAttackCooldown = 2.6;
  de.bossPatternTimer = 1.6;
  de.bossTelegraphTimer = 0;
  de.bossTelegraphType = 'none';
  de.lastMessage = `Murka Dewa Gen-${de.generation} telah turun ke Elaria! Semua makhluk tunduk berlutut.`;
  return de;
}

/** Withdraws Dewa's physical manifestation after defeating the player (keeps Stage 1 alertness). */
export function withdrawDivineBoss(civ: CivilizationState, day: number): string {
  normalizeHeroSystems(civ);
  const de = civ.divineEntity!;
  de.manifested = false;
  de.hidden = true;
  de.physicallySpawned = false;
  de.kneelingActive = false;
  de.wrathStage = 1;
  de.wrath = Math.min(de.stage2Threshold - 25, Math.max(de.stage1Threshold, de.wrath));
  de.bossTelegraphTimer = 0;
  de.bossTelegraphType = 'none';
  const msg = `Sang Dewa menarik wujud fisiknya kembali ke balik awan setelah menaklukkanmu...`;
  de.lastMessage = msg;
  de.history.unshift({ day, message: msg, mood: 'judgment' });
  if (de.history.length > 10) de.history.length = 10;
  return msg;
}

/** Schedules a brand-new Divine entity rebirth exactly 6 in-game days after defeat. */
export function reincarnateDivineFromVoid(civ: CivilizationState, day: number): string {
  normalizeHeroSystems(civ);
  const de = civ.divineEntity!;
  de.defeatedCount += 1;
  de.godDefeatedDay = day;
  de.godRespawnDay = day + DIVINE_REBIRTH_COOLDOWN_DAYS;
  de.awaitingRebirth = true;
  de.manifested = false;
  de.hidden = true;
  de.physicallySpawned = false;
  de.kneelingActive = false;
  de.wrath = 0;
  de.wrathStage = 0;
  de.bossTelegraphTimer = 0;
  de.bossTelegraphType = 'none';
  const msg = `Sang Dewa telah tumbang! Dewa baru (Gen-${de.generation + 1}) akan lahir kembali dari kekosongan pada Hari ${de.godRespawnDay} (6 hari lagi).`;
  de.lastMessage = msg;
  de.history.unshift({ day, message: msg, mood: 'mystery' });
  if (de.history.length > 10) de.history.length = 10;
  return msg;
}

/** Completes scheduled Divine rebirth once day >= godRespawnDay (strictly hidden, Stage 0). */
export function tryCompleteDivineRebirth(civ: CivilizationState, day: number): string | null {
  normalizeHeroSystems(civ);
  const de = civ.divineEntity!;
  if (!de.awaitingRebirth || typeof de.godRespawnDay !== 'number' || day < de.godRespawnDay) {
    return null;
  }
  de.awaitingRebirth = false;
  de.generation += 1;
  de.manifested = false;
  de.hidden = true;
  de.physicallySpawned = false;
  de.kneelingActive = false;
  de.wrath = 0;
  de.wrathStage = 0;
  de.bossTelegraphTimer = 0;
  de.bossTelegraphType = 'none';
  de.reincarnatedAtDay = day;
  const msg = `Dewa baru (Gen-${de.generation}) telah lahir dari kekosongan pada Hari ${day}... Wujudnya masih tersembunyi tanpa manifestasi fisik.`;
  de.lastMessage = msg;
  de.history.unshift({ day, message: msg, mood: 'mystery' });
  if (de.history.length > 10) de.history.length = 10;
  return msg;
}

/**
 * Evaluates whether the invisible, unspawned Divine entity ("Voice of the Divine")
 * whispers a mysterious message to the player based on time, Anti-Hero spectrum,
 * crimes, imprisonment, or milestones. Strictly cooldown-gated to prevent spam.
 */
export function maybeTriggerDivineWhisper(
  civ: CivilizationState,
  opts: {
    nowSec: number;
    day: number;
    isNight: boolean;
    isAntiHero: boolean;
    goodDeeds: number;
    evilDeeds: number;
    wantedLevel: number;
    jailed: boolean;
    murders: number;
    enslavements: number;
    imperialRecognized: boolean;
    force?: boolean;
  }
): DivineWhisperEntry | null {
  normalizeHeroSystems(civ);
  const de = civ.divineEntity!;
  if (de.awaitingRebirth) return null;
  if (!opts.force && opts.nowSec - de.lastWhisperTime < de.whisperCooldownSec) {
    return null;
  }
  let pool: { message: string; mood: DivineWhisperEntry['mood'] }[] = [];
  if (opts.jailed) {
    pool = [
      { message: 'Jeruji besi menahan ragamu, namun takdir Elaria tetap mengawasimu dalam diam...', mood: 'judgment' },
      { message: 'Di balik tembok batu ini, dengarlah gema hati yang mulai mencari arah.', mood: 'mystery' },
    ];
  } else if (opts.murders > 0 || opts.wantedLevel >= 3) {
    pool = [
      { message: 'Tanganmu ternoda darah Elaria... Langit tidak pernah melupakan jeritan yang sunyi.', mood: 'warning' },
      { message: 'Setiap jiwa yang tumbang meninggalkan retakan di keseimbangan dunia ini.', mood: 'judgment' },
    ];
  } else if (opts.isAntiHero) {
    pool = [
      { message: 'Cahaya dan bayangan menyatu di dalam dirimu... Pilihlah makna mahkotamu sendiri.', mood: 'mystery' },
      { message: 'Engkau menyelamatkan desa sekaligus merangkul kegelapan. Elaria menahan napas menantimu.', mood: 'judgment' },
    ];
  } else if (opts.enslavements > 0) {
    pool = [
      { message: 'Rantai mungkin mengikat tubuh manusia, namun tidak ada segel yang mampu mengikat kehendak abadi.', mood: 'warning' },
    ];
  } else if (opts.imperialRecognized) {
    pool = [
      { message: 'Gelar Kekaisaran hanyalah bayangan fana. Ujian sejati belum menampakkan wujudnya...', mood: 'praise' },
    ];
  } else if (opts.isNight) {
    pool = [
      { message: 'Saat malam menutupi Elaria, sesuatu yang lebih tua dari hutan mulai terbangun.', mood: 'mystery' },
      { message: 'Berjalanlah dengan hati-hati di bawah bintang; belum saatnya Aku menampakkan diri.', mood: 'mystery' },
    ];
  } else if (opts.goodDeeds >= 4) {
    pool = [
      { message: 'Kebaikan kecil yang kau tanam menjaga api Elaria tetap menyala.', mood: 'praise' },
    ];
  } else {
    pool = [
      { message: 'Aku belum memiliki wujud di dunia ini... namun setiap langkahmu terdengar jelas.', mood: 'mystery' },
      { message: 'Waktu akan membuka tirai langit ketika dunia ini siap menerima kehadiranku.', mood: 'mystery' },
    ];
  }

  const pick = pool[Math.floor((opts.day + de.whispersCount + Math.random() * pool.length) % pool.length)];
  const entry: DivineWhisperEntry = {
    day: opts.day,
    message: pick.message,
    mood: pick.mood,
  };
  de.lastWhisperTime = opts.nowSec;
  de.lastWhisperDay = opts.day;
  de.whispersCount += 1;
  de.lastMessage = pick.message;
  de.history.unshift(entry);
  if (de.history.length > 10) de.history.length = 10;
  return entry;
}

export interface NpcHeroDayResult {
  event?: 'born' | 'matured' | 'aging' | 'died';
  heroName?: string;
  heroTitle?: string;
  notice?: string;
}

/**
 * Advances the short-lived True Hero NPC lifecycle strictly by game day:
 *   Day birthDay      : Lahir / muncul sebagai bayi/awal Pahlawan
 *   Day birthDay + 2  : Dewasa & aktif membantu/melindungi desa
 *   Day birthDay + 3  : Menua / melemah
 *   Day birthDay + 4  : Meninggal -> arsip sejarah & masa berkabung warga
 */
export function advanceNpcHeroDay(
  civ: CivilizationState,
  day: number,
  villageCenterTx: number,
  villageCenterTy: number
): NpcHeroDayResult {
  normalizeHeroSystems(civ);
  const sys = civ.npcHero!;

  // Clear mourning message once day passes mourningUntilDay
  if (sys.mourningUntilDay > 0 && day > sys.mourningUntilDay) {
    sys.mourningUntilDay = 0;
  }

  if (sys.active) {
    const h = sys.active;
    const ageDays = day - h.birthDay;

    if (ageDays >= 4) {
      // Hero passes away at Day 5 (birthDay + 4)
      sys.history.unshift({
        name: h.name,
        title: h.title,
        power: h.power,
        birthDay: h.birthDay,
        deathDay: day,
        deeds: h.deeds,
      });
      if (sys.history.length > 16) sys.history.length = 16;

      sys.lastMourningName = h.name;
      sys.mourningUntilDay = day + 1;
      const deadName = h.name;
      const deadTitle = h.title;
      sys.active = null;

      // Enforce strict 20-day cooldown between True Hero births (anti-spam)
      const r = nextSeededRand(sys.rngSeed);
      sys.rngSeed = r.nextSeed;
      const lastSpawn = typeof sys.lastHeroSpawnDay === 'number' && sys.lastHeroSpawnDay >= 0 ? sys.lastHeroSpawnDay : h.birthDay;
      const eligibleDay = Math.max(day + HERO_SPAWN_COOLDOWN_DAYS, lastSpawn + HERO_SPAWN_COOLDOWN_DAYS);
      sys.nextHeroEligibleDay = eligibleDay;
      sys.nextRollDay = eligibleDay + Math.floor(r.value * 3);

      return {
        event: 'died',
        heroName: deadName,
        heroTitle: deadTitle,
        notice: `Desa berkabung... ${deadName} (${deadTitle}) telah tiada.`,
      };
    }

    if (ageDays === 3 && h.stage !== 'elder') {
      h.stage = 'elder';
      h.maxHp = 110;
      h.hp = 110;
      h.invulnerable = true;
      return {
        event: 'aging',
        heroName: h.name,
        heroTitle: h.title,
        notice: `Sang Pahlawan ${h.name} mulai menua dan kekuatannya perlahan melemah.`,
      };
    }

    if (ageDays >= 2 && h.stage === 'child') {
      h.stage = 'adult';
      h.maxHp = 220;
      h.hp = 220;
      h.invulnerable = true;
      h.discovered = true;
      return {
        event: 'matured',
        heroName: h.name,
        heroTitle: h.title,
        notice: `Rumor desa: ${h.name} (${h.title}) kini dewasa, kebal terhadap serangan, dan melindungi Elaria!`,
      };
    }
    h.invulnerable = true;
    h.hp = h.maxHp;
    return {};
  }

  // No active True Hero: enforce 20-day cooldown before checking birth roll
  const eligibleDay = Math.max(
    sys.nextRollDay,
    sys.nextHeroEligibleDay ?? 0,
    (typeof sys.lastHeroSpawnDay === 'number' && sys.lastHeroSpawnDay >= 0 ? sys.lastHeroSpawnDay + HERO_SPAWN_COOLDOWN_DAYS : 0)
  );
  if (day < eligibleDay) return {};

  let r = nextSeededRand(sys.rngSeed);
  sys.rngSeed = r.nextSeed;
  // 55% daily chance when cooldown is ready; otherwise wait 1..2 days
  if (r.value > 0.55) {
    sys.nextRollDay = day + 1 + (r.value > 0.8 ? 1 : 0);
    return {};
  }

  const pickFrom = <T,>(arr: T[]): T => {
    r = nextSeededRand(sys.rngSeed);
    sys.rngSeed = r.nextSeed;
    return arr[Math.floor(r.value * arr.length) % arr.length];
  };

  const name = pickFrom(HERO_FIRST_NAMES);
  const title = pickFrom(HERO_TITLES);
  const power = pickFrom(HERO_POWERS);
  const skinColor = pickFrom(HERO_SKINS);
  const hairColor = pickFrom(HERO_HAIRS);
  const cloakColor = pickFrom(HERO_CLOAKS);
  const armorColor = pickFrom(HERO_ARMORS);

  r = nextSeededRand(sys.rngSeed);
  sys.rngSeed = r.nextSeed;
  const offX = Math.round((r.value - 0.5) * 4);
  r = nextSeededRand(sys.rngSeed);
  sys.rngSeed = r.nextSeed;
  const offY = Math.round((r.value - 0.5) * 4);

  const homeTx = villageCenterTx + offX;
  const homeTy = villageCenterTy + offY;

  sys.active = {
    id: `hero_${day}_${sys.rngSeed & 0xffff}`,
    name,
    title,
    power,
    stage: 'child',
    birthDay: day,
    x: (homeTx + 0.5) * TILE_SIZE,
    y: (homeTy + 0.5) * TILE_SIZE,
    homeTx,
    homeTy,
    facingLeft: false,
    skinColor,
    hairColor,
    cloakColor,
    armorColor,
    hp: 65,
    maxHp: 65,
    deeds: 0,
    discovered: true,
    lastActionTime: 0,
    invulnerable: true,
  };
  sys.lastHeroSpawnDay = day;
  sys.nextHeroEligibleDay = day + HERO_SPAWN_COOLDOWN_DAYS;
  sys.nextRollDay = day + HERO_SPAWN_COOLDOWN_DAYS;

  return {
    event: 'born',
    heroName: name,
    heroTitle: title,
    notice: `Cahaya singkat menyinari langit... Seorang bayi berbakat (${name}) lahir di desa!`,
  };
}

/** Returns true when no Hero NPC is currently active and the 20-day cooldown has elapsed. */
export function canSpawnHeroNow(civ: CivilizationState, day: number): boolean {
  normalizeHeroSystems(civ);
  const sys = civ.npcHero!;
  if (sys.active) return false;
  const lastSpawn = typeof sys.lastHeroSpawnDay === 'number' ? sys.lastHeroSpawnDay : -99;
  const eligibleDay = Math.max(
    sys.nextHeroEligibleDay ?? 0,
    lastSpawn >= 0 ? lastSpawn + HERO_SPAWN_COOLDOWN_DAYS : 0
  );
  return day >= eligibleDay;
}

/** Deterministic-friendly roll for whether a newborn player child inherits Hero potential. */
export function rollPlayerChildHeroPotential(
  civ: CivilizationState
): { isHeroPotential: boolean; heroPower?: NpcHeroPower; heroTitle?: string } {
  normalizeHeroSystems(civ);
  const sys = civ.npcHero!;
  let r = nextSeededRand(sys.rngSeed);
  sys.rngSeed = r.nextSeed;
  if (r.value >= PLAYER_CHILD_HERO_CHANCE) {
    return { isHeroPotential: false };
  }
  r = nextSeededRand(sys.rngSeed);
  sys.rngSeed = r.nextSeed;
  const heroPower = HERO_POWERS[Math.floor(r.value * HERO_POWERS.length) % HERO_POWERS.length];
  r = nextSeededRand(sys.rngSeed);
  sys.rngSeed = r.nextSeed;
  const heroTitle = HERO_TITLES[Math.floor(r.value * HERO_TITLES.length) % HERO_TITLES.length];
  return { isHeroPotential: true, heroPower, heroTitle };
}

/**
 * Attempts to awaken a player child with Hero potential as Elaria's active True Hero NPC.
 * Respects the single-active-Hero rule and the 20-day cooldown to avoid duplicates/conflicts.
 */
export function awakenPlayerChildAsHero(
  civ: CivilizationState,
  child: {
    id: string;
    name: string;
    heroPower?: NpcHeroPower;
    heroTitle?: string;
    appearance?: { skinColor?: string; hairColor?: string; shirtColor?: string };
  },
  day: number,
  villageCenterTx: number,
  villageCenterTy: number
): { awakened: boolean; reason?: string } {
  normalizeHeroSystems(civ);
  const sys = civ.npcHero!;
  if (sys.active) {
    return { awakened: false, reason: 'Sudah ada Pahlawan NPC aktif.' };
  }
  if (!canSpawnHeroNow(civ, day)) {
    const wait = Math.max(0, (sys.nextHeroEligibleDay ?? day) - day);
    return { awakened: false, reason: `Cooldown Pahlawan masih ${wait} hari.` };
  }
  const power: NpcHeroPower = child.heroPower ?? 'guardian_aura';
  const title = child.heroTitle ?? 'Pewaris Cahaya';
  const homeTx = villageCenterTx;
  const homeTy = villageCenterTy + 1;
  sys.active = {
    id: `hero_child_${child.id}`,
    name: child.name,
    title,
    power,
    stage: 'adult',
    birthDay: day - 2, // Enters active adult heroic arc immediately (2 more active days)
    x: (homeTx + 0.5) * TILE_SIZE,
    y: (homeTy + 0.5) * TILE_SIZE,
    homeTx,
    homeTy,
    facingLeft: false,
    skinColor: child.appearance?.skinColor ?? HERO_SKINS[0],
    hairColor: child.appearance?.hairColor ?? HERO_HAIRS[0],
    cloakColor: child.appearance?.shirtColor ?? HERO_CLOAKS[0],
    armorColor: HERO_ARMORS[0],
    hp: 240,
    maxHp: 240,
    deeds: 1,
    discovered: true,
    lastActionTime: 0,
    invulnerable: true,
  };
  sys.lastHeroSpawnDay = day;
  sys.nextHeroEligibleDay = day + HERO_SPAWN_COOLDOWN_DAYS;
  sys.nextRollDay = day + HERO_SPAWN_COOLDOWN_DAYS;
  return { awakened: true };
}

// ---------- Imperial Hero Recognition (Builds directly on CivilizationState.contributionScore & heroTitle!) ----------
export function recordHeroThreatDefeat(civ: CivilizationState, amount = 1): void {
  normalizeHeroSystems(civ);
  civ.imperialHero!.threatsDefeated += amount;
}

export function checkImperialHeroEligibility(
  civ: CivilizationState,
  villageRep: number,
  day: number
): boolean {
  normalizeHeroSystems(civ);
  const imp = civ.imperialHero!;
  if (imp.status !== 'none') return false;
  const contrib = civ.contributionScore ?? 0;
  if (
    contrib >= imp.requiredContribution &&
    villageRep >= imp.requiredRep &&
    imp.threatsDefeated >= imp.requiredThreats
  ) {
    imp.status = 'eligible';
    imp.decreeIssuedDay = day;
    return true;
  }
  return false;
}

export function grantImperialRecognition(civ: CivilizationState, day: number): boolean {
  normalizeHeroSystems(civ);
  const imp = civ.imperialHero!;
  if (imp.status !== 'eligible') return false;
  imp.status = 'recognized';
  imp.recognizedDay = day;
  imp.auraEnabled = true;
  civ.heroTitle = 'Champion of Elaria';
  civ.events.unshift({
    id: `imp_hero_${day}`,
    day,
    kind: 'treaty',
    title: 'Dekrit Pengakuan Kekaisaran!',
    detail: 'Kekaisaran secara resmi menobatkanmu sebagai Pahlawan Kekaisaran (Champion of Elaria).',
  });
  return true;
}

// ---------- Transient Pooled Friendly Magical Creatures ----------
export interface LuminousStagEntity {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  alpha: number;
  life: number;
  maxLife: number;
  facingLeft: boolean;
  animTime: number;
  guiding: boolean;
  interacted: boolean;
}

export interface GlowingSpriteEntity {
  active: boolean;
  x: number;
  y: number;
  baseY: number;
  vx: number;
  phase: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  buffed: boolean;
}

export interface HeroSkillVfx {
  kind: 'aoe_ring' | 'dash_trail' | 'barrier_pulse' | 'stun_burst';
  x: number;
  y: number;
  toX?: number;
  toY?: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
}

export function createEmptyLuminousStag(): LuminousStagEntity {
  return {
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    targetX: 0,
    targetY: 0,
    alpha: 0,
    life: 0,
    maxLife: 34,
    facingLeft: false,
    animTime: 0,
    guiding: false,
    interacted: false,
  };
}

export function createGlowingSpritePool(cap = 6): GlowingSpriteEntity[] {
  const pool: GlowingSpriteEntity[] = [];
  const colors = ['#7df9ff', '#ffe066', '#98ffb8', '#c8b6ff'];
  for (let i = 0; i < cap; i++) {
    pool.push({
      active: false,
      x: 0,
      y: 0,
      baseY: 0,
      vx: 0,
      phase: i * 1.1,
      color: colors[i % colors.length],
      alpha: 0,
      life: 0,
      maxLife: 18,
      buffed: false,
    });
  }
  return pool;
}

/**
 * Crisp pixel-art Luminous Stag (mythic gentle spirit guide at night).
 */
export function drawLuminousStagSprite(
  ctx: CanvasRenderingContext2D,
  stag: LuminousStagEntity,
  screenX: number,
  screenY: number,
  worldTime: number,
  showInteractPrompt = false
): void {
  if (!stag.active || stag.alpha <= 0.02) return;
  const x = Math.round(screenX);
  const y = Math.round(screenY);
  const dir = stag.facingLeft ? -1 : 1;
  const moving = stag.vx * stag.vx + stag.vy * stag.vy > 16;
  const bob = moving ? Math.round(Math.sin(worldTime * 8) * 1.4) : Math.round(Math.sin(worldTime * 2.6) * 0.8);

  ctx.save();
  ctx.globalAlpha = stag.alpha;

  // Soft outer aura ring (fast translucent circle — zero gradient allocation!)
  ctx.fillStyle = 'rgba(130, 240, 255, 0.16)';
  ctx.beginPath();
  ctx.arc(x, y - 6 + bob, 19 + Math.sin(worldTime * 3) * 2, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  const stride = moving ? Math.round(Math.sin(worldTime * 9) * 2) : 0;
  ctx.fillStyle = '#c8f6ff';
  ctx.fillRect(x - 6, y + bob - 3 + stride, 2, 7);
  ctx.fillRect(x - 2, y + bob - 3 - stride, 2, 7);
  ctx.fillRect(x + 2, y + bob - 3 + stride, 2, 7);
  ctx.fillRect(x + 5, y + bob - 3 - stride, 2, 7);

  // Body
  ctx.fillStyle = '#e8fcff';
  ctx.fillRect(x - 8, y - 10 + bob, 16, 8);
  ctx.fillStyle = '#9ceeff';
  ctx.fillRect(x - 7, y - 9 + bob, 14, 2);

  // Tail
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - dir * 10, y - 11 + bob, 3, 3);

  // Neck & Head
  const hx = x + dir * 7;
  ctx.fillStyle = '#e8fcff';
  ctx.fillRect(hx - 2, y - 17 + bob, 5, 9);
  ctx.fillRect(hx + (dir > 0 ? 0 : -4), y - 20 + bob, 6, 5);
  // Glowing Eye
  ctx.fillStyle = '#ffe98a';
  ctx.fillRect(hx + dir * 2, y - 19 + bob, 2, 2);

  // Radiant Golden-Cyan Antlers
  ctx.fillStyle = '#fff0a8';
  ctx.fillRect(hx - 1, y - 24 + bob, 2, 5);
  ctx.fillRect(hx - 4, y - 26 + bob, 3, 2);
  ctx.fillRect(hx + 1, y - 27 + bob, 3, 2);
  ctx.fillRect(hx + dir * 4, y - 29 + bob, 2, 3);

  if (showInteractPrompt && !stag.interacted) {
    ctx.font = 'bold 6px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    const promptY = y - 34 + Math.round(Math.sin(worldTime * 4) * 1.2);
    ctx.fillStyle = '#0d1a20';
    ctx.fillText('E · Berkat Rusa', x + 1, promptY + 1);
    ctx.fillStyle = '#a8f8ff';
    ctx.fillText('E · Berkat Rusa', x, promptY);
  }

  ctx.restore();
}

/**
 * Tiny luminous butterfly/sprite drifting gently in nature and at night.
 */
export function drawGlowingSprite(
  ctx: CanvasRenderingContext2D,
  sp: GlowingSpriteEntity,
  screenX: number,
  screenY: number,
  worldTime: number
): void {
  if (!sp.active || sp.alpha <= 0.02) return;
  const x = Math.round(screenX);
  const y = Math.round(screenY);
  const flap = Math.sin(worldTime * 14 + sp.phase) > 0 ? 2 : 1;

  ctx.save();
  ctx.globalAlpha = sp.alpha * 0.25;
  ctx.fillStyle = sp.color;
  ctx.fillRect(x - 4, y - 4, 9, 9);
  ctx.globalAlpha = sp.alpha;
  // Wings
  ctx.fillRect(x - 3, y - flap, 2, flap + 1);
  ctx.fillRect(x + 2, y - flap, 2, flap + 1);
  // Core spark
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, 2, 2);
  ctx.restore();
}

/**
 * Draws the short-lived True Hero NPC with clear stage silhouettes:
 * - child: small glowing infant/toddler bundle
 * - adult: armored champion with flowing cape, weapon & subtle aura
 * - elder: silver-haired mentor with wooden cane & soft faded aura
 */
export function drawNpcHeroSprite(
  ctx: CanvasRenderingContext2D,
  hero: NpcHeroState,
  screenX: number,
  screenY: number,
  worldTime: number,
  showLabel: boolean
): void {
  const x = Math.round(screenX);
  const y = Math.round(screenY);

  // Soft stage aura
  ctx.save();
  if (hero.stage === 'adult') {
    ctx.fillStyle = 'rgba(255, 224, 110, 0.2)';
    ctx.beginPath();
    ctx.arc(x, y - 6, 15 + Math.sin(worldTime * 4) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (hero.stage === 'child') {
    ctx.fillStyle = 'rgba(130, 238, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y - 3, 9 + Math.sin(worldTime * 3.5) * 1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(215, 225, 240, 0.14)';
    ctx.beginPath();
    ctx.arc(x, y - 5, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(x - (hero.stage === 'child' ? 4 : 6), y + 4, hero.stage === 'child' ? 8 : 12, 4);

  const bob =
    hero.stage === 'elder'
      ? Math.round(Math.sin(worldTime * 3.2) * 0.6)
      : Math.round(Math.sin(worldTime * 6.5) * 1);

  if (hero.stage === 'child') {
    // Small glowing toddler hero
    ctx.fillStyle = '#1f1610';
    ctx.fillRect(x - 4, y - 7 + bob, 8, 9);
    ctx.fillStyle = hero.cloakColor;
    ctx.fillRect(x - 3, y - 6 + bob, 6, 7);
    ctx.fillStyle = hero.skinColor;
    ctx.fillRect(x - 3, y - 12 + bob, 6, 6);
    ctx.fillStyle = hero.hairColor;
    ctx.fillRect(x - 3, y - 13 + bob, 6, 2);
    // Tiny star crown mark
    ctx.fillStyle = '#ffe680';
    ctx.fillRect(x - 1, y - 16 + bob, 2, 2);
  } else {
    const isElder = hero.stage === 'elder';
    const bodyTop = y - (isElder ? 10 : 12) + bob;
    const headTop = bodyTop - 8;

    // Heroic Cape
    ctx.fillStyle = isElder ? '#6f7785' : hero.cloakColor;
    ctx.fillRect(hero.facingLeft ? x + 2 : x - 6, bodyTop, 4, isElder ? 10 : 13);

    // Legs
    ctx.fillStyle = '#2b2119';
    ctx.fillRect(x - 3, y + bob - 2, 2, 5);
    ctx.fillRect(x + 1, y + bob - 2, 2, 5);

    // Armor body
    ctx.fillStyle = '#1f1610';
    ctx.fillRect(x - 5, bodyTop - 1, 10, 12);
    ctx.fillStyle = isElder ? '#aeb8c4' : hero.armorColor;
    ctx.fillRect(x - 4, bodyTop, 8, 10);
    ctx.fillStyle = isElder ? '#7a828c' : '#f2c94c';
    ctx.fillRect(x - 4, bodyTop + 6, 8, 2);

    // Head
    ctx.fillStyle = '#1f1610';
    ctx.fillRect(x - 5, headTop - 1, 10, 10);
    ctx.fillStyle = hero.skinColor;
    ctx.fillRect(x - 4, headTop, 8, 8);
    ctx.fillStyle = isElder ? '#e2e8f0' : hero.hairColor;
    ctx.fillRect(x - 4, headTop, 8, 3);

    // Crown / circlet for adult Hero
    if (!isElder) {
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(x - 4, headTop - 2, 8, 2);
      ctx.fillRect(x - 1, headTop - 4, 2, 2);
      // Radiant blade or shield
      const wx = hero.facingLeft ? x - 7 : x + 5;
      ctx.fillStyle = hero.power === 'shield_bearer' ? '#90caf9' : '#e0f7fa';
      ctx.fillRect(wx, bodyTop - 5, 2, 14);
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(wx - 1, bodyTop + 4, 4, 2);
    } else {
      // Wooden walking cane for aging hero
      const cx = hero.facingLeft ? x - 6 : x + 5;
      ctx.fillStyle = '#6e4c2e';
      ctx.fillRect(cx, bodyTop + 1, 2, 11);
    }
  }

  if (hero.invulnerable !== false && (hero.stage === 'adult' || (hero.barrierTimer ?? 0) > 0)) {
    const barrierStrong = (hero.barrierTimer ?? 0) > 0;
    ctx.save();
    ctx.strokeStyle = barrierStrong ? 'rgba(135, 238, 255, 0.72)' : 'rgba(255, 228, 128, 0.36)';
    ctx.lineWidth = barrierStrong ? 1.8 : 1.1;
    ctx.beginPath();
    ctx.arc(x, y - 6, 15 + (barrierStrong ? 2 : 0) + Math.sin(worldTime * 4.5) * 0.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (showLabel) {
    const baseLabelY = y - (hero.stage === 'child' ? 20 : 27);
    const nameColor = hero.stage === 'adult' ? '#ffe680' : hero.stage === 'child' ? '#9ceeff' : '#e2e8f0';
    drawSingleNameLabel(ctx, hero.name, x, baseLabelY, nameColor, 6);
  }
}

/**
 * Draws transient high-tier combat VFX for the active Hero NPC (AoE wave, dash trail, barrier pulse, stun burst).
 */
export function drawHeroSkillVfx(
  ctx: CanvasRenderingContext2D,
  vfx: HeroSkillVfx,
  sx: number,
  sy: number,
  toSx?: number,
  toSy?: number
): void {
  const t = 1 - Math.max(0, vfx.life / vfx.maxLife);
  const alpha = Math.max(0, 1 - t);
  ctx.save();
  if (vfx.kind === 'aoe_ring') {
    const r = Math.max(4, vfx.radius * (0.28 + 0.72 * t));
    ctx.globalAlpha = alpha * 0.82;
    ctx.strokeStyle = vfx.color;
    ctx.lineWidth = Math.max(1, 3.5 * (1 - t));
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = alpha * 0.16;
    ctx.fillStyle = vfx.color;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
  } else if (vfx.kind === 'dash_trail' && toSx !== undefined && toSy !== undefined) {
    ctx.globalAlpha = alpha * 0.75;
    ctx.strokeStyle = vfx.color;
    ctx.lineWidth = Math.max(1.2, 5 * (1 - t));
    ctx.beginPath();
    ctx.moveTo(sx, sy - 8);
    ctx.lineTo(toSx, toSy - 8);
    ctx.stroke();
    // Soft ghost silhouette at origin
    ctx.globalAlpha = alpha * 0.42;
    ctx.fillStyle = vfx.color;
    ctx.fillRect(Math.round(sx - 4), Math.round(sy - 14), 8, 16);
  } else if (vfx.kind === 'barrier_pulse') {
    const r = Math.max(6, vfx.radius * (0.6 + 0.55 * t));
    ctx.globalAlpha = alpha * 0.7;
    ctx.strokeStyle = vfx.color;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(sx, sy - 6, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (vfx.kind === 'stun_burst') {
    const r = Math.max(4, vfx.radius * (0.35 + 0.65 * t));
    ctx.globalAlpha = alpha * 0.9;
    ctx.strokeStyle = '#ffe680';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + t * 0.6;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * r * 0.35, sy + Math.sin(a) * r * 0.35);
      ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Draws the subtle "Perisai Tak Kasat Mata" barrier around the player.
 * Nearly invisible during calm movement; brightens clearly into a cyan ripple when absorbing a strike.
 */
export function drawInvisibleShieldOnPlayer(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  screenY: number,
  worldTime: number,
  active: boolean,
  flashTimer: number
): void {
  if (!active && flashTimer <= 0) return;
  const x = Math.round(screenX);
  const y = Math.round(screenY - 6);
  ctx.save();
  if (flashTimer > 0) {
    const f = Math.min(1, flashTimer / 0.45);
    const r = 17 + (1 - f) * 9;
    ctx.globalAlpha = f * 0.72;
    ctx.strokeStyle = '#b8f8ff';
    ctx.lineWidth = 2.2 * f + 0.6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = f * 0.16;
    ctx.fillStyle = '#7df9ff';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Very faint, nearly invisible shimmer ring so player still senses protection without clutter
    const pulse = 0.09 + Math.sin(worldTime * 3.1) * 0.035;
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = '#9ef4ff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.stroke();
    // Single rotating glint pixel
    const ga = worldTime * 1.9;
    ctx.globalAlpha = pulse * 2.4;
    ctx.fillStyle = '#e8fcff';
    ctx.fillRect(Math.round(x + Math.cos(ga) * 16), Math.round(y + Math.sin(ga) * 16), 2, 2);
  }
  ctx.restore();
}

/**
 * Spinning golden stars above enemies stunned by Hero NPC skills.
 */
export function drawStunStars(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  screenY: number,
  worldTime: number
): void {
  const x = Math.round(screenX);
  const y = Math.round(screenY);
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const a = worldTime * 7.5 + (i * Math.PI * 2) / 3;
    const sx = Math.round(x + Math.cos(a) * 8);
    const sy = Math.round(y + Math.sin(a) * 2.5);
    ctx.fillStyle = '#241808';
    ctx.fillRect(sx - 1, sy - 1, 4, 4);
    ctx.fillStyle = '#ffe966';
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.restore();
}

export interface DivineBeamVfx {
  active: boolean;
  targetX: number;
  targetY: number;
  life: number;
  maxLife: number;
  label: string;
}

/**
 * Draws a focused, towering vertical beam of white-gold celestial light descending directly
 * onto a blessed house where a Hero child was born (never a generic full-screen white flash).
 */
export function drawDivineBeamVfx(
  ctx: CanvasRenderingContext2D,
  beam: DivineBeamVfx,
  sx: number,
  sy: number,
  worldTime: number
): void {
  if (!beam.active || beam.life <= 0) return;
  const progress = 1 - Math.max(0, Math.min(1, beam.life / beam.maxLife));
  const fade = progress < 0.12 ? progress / 0.12 : progress > 0.72 ? (1 - progress) / 0.28 : 1;
  const x = Math.round(sx);
  const y = Math.round(sy);
  const beamW = 24 + Math.sin(worldTime * 16) * 3;
  const skyTop = y - 520;

  ctx.save();
  ctx.globalAlpha = Math.max(0, fade * 0.28);
  ctx.fillStyle = '#d9f6ff';
  ctx.fillRect(Math.round(x - beamW * 1.15), skyTop, Math.round(beamW * 2.3), 526);

  ctx.globalAlpha = Math.max(0, fade * 0.62);
  ctx.fillStyle = '#f5fdff';
  ctx.fillRect(Math.round(x - beamW * 0.45), skyTop, Math.round(beamW * 0.9), 524);

  ctx.globalAlpha = Math.max(0, fade * 0.92);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(Math.round(x - 4), skyTop, 8, 522);

  // Ground impact concentric halo directly around the blessed house roof/footprint
  const ringR = 26 + ((worldTime * 36) % 26);
  ctx.globalAlpha = Math.max(0, fade * 0.75);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(x, y, ringR, ringR * 0.46, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = Math.max(0, fade * 0.4);
  ctx.fillStyle = '#fff9d6';
  ctx.beginPath();
  ctx.ellipse(x, y, 24, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Floating celestial sparks rising up inside the beam
  ctx.fillStyle = '#fff6b8';
  for (let i = 0; i < 8; i++) {
    const spY = y - ((worldTime * 90 + i * 38) % 220);
    const spX = x + Math.sin(worldTime * 5 + i * 1.7) * (beamW * 0.45);
    ctx.fillRect(Math.round(spX), Math.round(spY), 2, 2);
  }

  ctx.globalAlpha = Math.max(0, fade);
  ctx.font = 'bold 7px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1d2b38';
  ctx.fillText(beam.label, x + 1, y - 56);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(beam.label, x, y - 57);
  ctx.restore();
}

/**
 * Draws the manifested dragon-sized humanoid Divine entity ("Sang Dewa Agung").
 * Towering luminous figure (~96px tall) with radiant halo, celestial wings/cape, crown, and attack telegraph.
 */
export function drawDivineBossSprite(
  ctx: CanvasRenderingContext2D,
  de: DivineEntityState,
  sx: number,
  sy: number,
  worldTime: number
): void {
  if (!de.manifested) return;
  const x = Math.round(sx);
  const y = Math.round(sy);
  const hover = Math.round(Math.sin(worldTime * 2.4) * 5);
  const bodyY = y - 10 + hover;

  ctx.save();
  // Colossal ground shadow & golden judgment sigil beneath the deity
  ctx.fillStyle = 'rgba(18, 12, 32, 0.42)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 46, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 224, 120, 0.52)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 56 + Math.sin(worldTime * 3) * 4, 22, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Giant radiant halo behind shoulders & head
  const haloY = bodyY - 76;
  ctx.strokeStyle = 'rgba(255, 240, 155, 0.8)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(x, haloY, 34 + Math.sin(worldTime * 3.5) * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, haloY, 44, 0, Math.PI * 2);
  ctx.stroke();

  // Sweeping dragon-span celestial wings of light
  const wingFlap = Math.round(Math.sin(worldTime * 2.8) * 6);
  ctx.fillStyle = 'rgba(255, 246, 200, 0.72)';
  // Left wing
  ctx.beginPath();
  ctx.moveTo(x - 14, bodyY - 58);
  ctx.lineTo(x - 74, bodyY - 82 + wingFlap);
  ctx.lineTo(x - 62, bodyY - 40 + wingFlap * 0.5);
  ctx.lineTo(x - 20, bodyY - 30);
  ctx.closePath();
  ctx.fill();
  // Right wing
  ctx.beginPath();
  ctx.moveTo(x + 14, bodyY - 58);
  ctx.lineTo(x + 74, bodyY - 82 + wingFlap);
  ctx.lineTo(x + 62, bodyY - 40 + wingFlap * 0.5);
  ctx.lineTo(x + 20, bodyY - 30);
  ctx.closePath();
  ctx.fill();

  // Flowing royal-celestial mantle / robe
  ctx.fillStyle = '#201833';
  ctx.fillRect(x - 22, bodyY - 58, 44, 58);
  ctx.fillStyle = '#f5f2e8';
  ctx.fillRect(x - 19, bodyY - 56, 38, 54);
  // Gold central sash & shoulder pauldrons
  ctx.fillStyle = '#f4c542';
  ctx.fillRect(x - 6, bodyY - 56, 12, 54);
  ctx.fillRect(x - 26, bodyY - 58, 14, 10);
  ctx.fillRect(x + 12, bodyY - 58, 14, 10);

  // Arms & luminous judgment spear/blade
  ctx.fillStyle = '#f5f2e8';
  ctx.fillRect(x - 30, bodyY - 48, 8, 30);
  ctx.fillRect(x + 22, bodyY - 48, 8, 30);
  // Celestial Lance
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 28, bodyY - 88, 4, 86);
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(x + 26, bodyY - 94, 8, 10);

  // Head & radiant glowing eyes (humanoid visage!)
  ctx.fillStyle = '#201833';
  ctx.fillRect(x - 13, bodyY - 84, 26, 26);
  ctx.fillStyle = '#fff9eb';
  ctx.fillRect(x - 11, bodyY - 82, 22, 22);
  // Glowing golden eyes
  ctx.fillStyle = '#ffb703';
  ctx.fillRect(x - 7, bodyY - 73, 5, 3);
  ctx.fillRect(x + 2, bodyY - 73, 5, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 5, bodyY - 72, 2, 2);
  ctx.fillRect(x + 4, bodyY - 72, 2, 2);
  // Crown of Heaven
  ctx.fillStyle = '#ffd54f';
  ctx.fillRect(x - 12, bodyY - 90, 24, 6);
  ctx.fillRect(x - 10, bodyY - 96, 4, 6);
  ctx.fillRect(x - 2, bodyY - 100, 4, 10);
  ctx.fillRect(x + 6, bodyY - 96, 4, 6);

  // Boss Title & HP Bar
  ctx.font = 'bold 8px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  const title = `⚡ SANG DEWA (GEN-${de.generation})`;
  ctx.fillStyle = '#120b1f';
  ctx.fillText(title, x + 1, bodyY - 112);
  ctx.fillStyle = '#ffe98a';
  ctx.fillText(title, x, bodyY - 113);

  const bw = 92;
  ctx.fillStyle = '#160d24';
  ctx.fillRect(x - bw / 2, bodyY - 108, bw, 7);
  ctx.fillStyle = '#ffd54f';
  const pct = de.bossMaxHp > 0 ? Math.max(0, Math.min(1, de.bossHp / de.bossMaxHp)) : 0;
  ctx.fillRect(x - bw / 2 + 1, bodyY - 107, (bw - 2) * pct, 5);
  ctx.restore();
}

/** Small golden bowing halo/label above mobs & NPCs forced to kneel before Dewa. */
export function drawKneelingMarker(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  worldTime: number
): void {
  const x = Math.round(sx);
  const y = Math.round(sy + Math.sin(worldTime * 4) * 0.8);
  ctx.save();
  ctx.font = 'bold 6px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1a1206';
  ctx.fillText('BERLUTUT', x + 1, y + 1);
  ctx.fillStyle = '#ffe680';
  ctx.fillText('BERLUTUT', x, y);
  ctx.restore();
}
