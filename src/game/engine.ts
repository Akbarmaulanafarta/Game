import { sound } from './audio';
import { ChunkManager } from './chunks';
import {
  aabbOverlap,
  getObjectCollider,
  getObjectInteractRadius,
  getPlayerCollider,
  getShortActionLabel,
  getTargetPriorityTier,
} from './collision';
import {
  ACHIEVEMENTS,
  BONFIRE_MAX_FUEL,
  BONFIRE_SAFE_RADIUS_TILES,
  CAMPFIRE_MAX_FUEL,
  CAMPFIRE_SAFE_RADIUS_TILES,
  CHEST_SIZE,
  CROPS,
  DAYS_PER_SEASON,
  DEFAULT_APPEARANCE,
  GAME_MINUTES_PER_SECOND,
  INVENTORY_SIZE,
  ITEMS,
  LEGACY_SAVE_KEYS,
  MONSTER_DEFS,
  NIGHT_TIME_MULTIPLIER,
  QUESTS,
  RECIPES,
  SAVE_STORAGE_KEY,
  SEASONS,
  TILE_SIZE,
  VILLAGE_BUILDING_DEFS,
  formatGameTime,
  getDayPhase,
  isNightHour,
  xpForLevel,
} from './constants';
import {
  createSpriteAtlas,
  drawAnimalSprite,
  drawBoatSprite,
  drawChildSprite,
  drawMonsterSprite,
  drawPlayerSprite,
  drawStalkerSprite,
  drawVillageBuilding,
  drawGuardianSprite,
  type SpriteAtlas,
} from './sprites';
import {
  FURNITURE_ITEM_TO_KIND,
  createAbandonedHouseInterior,
  createCulturalInterior,
  createLivestockBarnInterior,
  createPlayerHouseInterior,
  createVillageInterior,
  expandPlayerInterior,
  findInteriorOrigin,
  getBedQuality,
  getBedRecovery,
  getDoorTile,
  getFurnitureLabel,
  isBedKind,
  isEnterableVillageBuilding,
  isFurnitureSolid,
  makeDefaultChildAppearance,
  renderHouseInterior,
} from './interior';
import {
  buildActiveWorldNpcSnapshot,
  computeWorldNpcPrices,
  ensureNpcShopAndMemory,
  findNearbyCivilizationDoor,
  getNpcDiplomacyRelation,
  getNpcTradeLockReason,
  type WorldDoorDescriptor,
} from './npcLife';
import {
  TileType,
  type AchievementProgress,
  type ActivityBar,
  type Animal,
  type AttackTargetInfo,
  type CivilizationState,
  type Critter,
  type DemolishPromptState,
  type DroppedItem,
  type EquipmentState,
  type FamilyState,
  type FarmPlot,
  type FloatingText,
  type FurnitureKind,
  type GameMode,
  type GameStage,
  type GhostDemonEntity,
  type GovernancePolicies,
  type HouseInterior,
  type HudSnapshot,
  type InteractionMode,
  type InventorySlot,
  type RestoreEnergyBlock,
  type ItemId,
  type JournalState,
  type MapMarker,
  type MapSettings,
  type Monster,
  type MonsterKind,
  type MovingBuildingState,
  type NpcState,
  type ObjectType,
  type PlayerDamageSource,
  type ImperialPowerKey,
  type RoyalGuardOrder,
  type RoyalTaxRate,
  type OfficialRole,
  type Particle,
  type PlayerAppearance,
  type PlayerState,
  type QuestProgress,
  type GhostCommand,
  type GhostKind,
  type GhostProjectile,
  type CenturySkipSummary,
  type GhostUnit,
  type MagicState,
  type PendingTrade,
  type RewardBanner,
  type SaveDataV3,
  type SaveDataV4,
  type SaveDataV5,
  type SaveSlotId,
  type SaveSlotMeta,
  type SaveStatus,
  type Season,
  type SelectedTileInfo,
  type SkillId,
  type SkillsState,
  type StalkerState,
  type StationType,
  type TargetInfo,
  type VillageBuilding,
  type VillageGuardian,
  type Villager,
  type VillageState,
  type WeatherType,
  type WorldData,
  type WorldObject,
  type FiveGodDuelUnit,
  type DemonRealmState,
  type OgreUnit,
  type OgreVillageState,
} from './types';
import {
  CAULDRON_CUTSCENE_DURATION,
  OGRE_TARGET_DEFENSE,
  OGRE_WAR_TARGETS,
  computeOgreVillagePower,
  computeTotalPlayerOgrePower,
  createInitialDemonRealmState,
  createInitialOgreVillageState,
  drawCauldronCookingCutscene,
  drawDemonConsumeCutscene,
  drawDemonRealmBackdrop,
  drawOgreUnitSprite,
  drawOgreVillageStructures,
  drawReturnPortal,
  getSelectedOgreVillage,
  normalizeDemonRealmState,
  normalizeOgreVillageState,
  resetCauldronCutsceneParticles,
  spawnOgreUnits,
  syncOgreLegacyFields,
} from './ogreAndDemonRealm';
import {
  BARN_FEED_META,
  BARN_SPECIES_META,
  OGRE_MEAT_PRICES,
  createBarnAnimal,
  drawLivestockBarnExterior,
  normalizeBarnAnimalsMap,
  serializeBarnAnimalsMap,
} from './livestockBarn';
import type {
  BarnAnimal,
  BarnAnimalSpecies,
  BarnFeedItemId,
  BarnMeatItemId,
} from './types';
import {
  KINGDOM_STAGE_ORDER,
  KINGDOM_STAGE_REQUIREMENTS,
  addContribution,
  adjustSettlementDiplomacy,
  advanceCivilizationDay,
  createEmptyPlayerKingdom,
  createInitialCivilization,
  normalizeCivilizationState,
  pushWorldEvent,
  setKingdomPolicyValue,
} from './civilization';
import {
  addToSlaveStash,
  advanceVillageDay,
  createEnslavedVillager,
  createInitialCriminalRecord,
  createInitialVillage,
  donateToGuardianProject,
  donateToVillage,
  ensureFarmerGardens,
  findBuildSite,
  getDynamicPrice,
  getVillageReplansPerTick,
  isVillagerActuallyMoving,
  normalizeVillageState,
  repairVillageBuilding,
  syncFarmerGardenToWorld,
  updateVillageSimulation,
} from './village';
import {
  biomeAt,
  createStarterNpc,
  generateWorld,
  isWaterTile,
  placeWorldObject,
  removeWorldObject,
  spawnAnimals,
  spawnCritters,
  spawnInitialMonsters,
} from './worldGen';
import {
  addEcosystemEvent,
  adjustGoblinTribeRelation,
  advanceEcosystemDay,
  createInitialEcosystem,
  isOddCalendarDay,
  normalizeEcosystemState,
  rollOddDayMythicEncounter,
  stepEcosystemEntities,
} from './ecosystem';
import {
  drawDragonSprite,
  drawGoblinSettlementProps,
  drawGoblinSprite,
  type GoblinRole,
} from './ecoSprites';
import {
  clearGoblinSettlementTerrain,
  getCachedGoblinLayout,
  isGoblinStructureBlocked,
} from './goblinVillage';
import {
  adjustElfDiplomacy,
  advanceElfCivilizationDay,
  captureAdultVillager,
  clearElfSettlementTerrain,
  clearFamilyGriefForVillager,
  createInitialElfCivilization,
  getCachedElfLayout,
  isElfStructureBlocked,
  resolveElfCaptiveRescue,
  selectLoneAdultTarget,
} from './elfCivilization';
import { drawElfSettlementProps, drawElfSprite } from './elfSprites';
import {
  ILLEGAL_ITEM_SET,
  STOLEN_ITEM_SET,
  adjustCriminalNetwork,
  advanceBlackMarketDay,
  computeDynamicMarketPrice,
  createInitialBlackMarketState,
  createWitnessRecord,
  getItemSellBasePrice,
  stepCrimeWitnesses,
  syncCaptivesFromWorld,
  updateMerchantGuardFear,
} from './blackMarket';
import { drawBlackMarketSiteProps, drawHideoutProps } from './blackMarketSprites';
import {
  addImperialCharge,
  advanceEmpireDay,
  clearImperialSettlementTerrain,
  createInitialEmpireState,
  getCachedImperialLayout,
  getConfiscatableItems,
  getNextPoliticalRank,
  isImperialStructureBlocked,
  isInImperialProtectedZone,
  stepEmpirePatrols,
  type ImperialStructure,
} from './empire';
import {
  drawCaravanSprite,
  drawImperialGroundDetails,
  drawImperialPatrolSprite,
  drawImperialStructure,
} from './empireSprites';
import {
  computeRegionalPrice,
  stepRegionalCaravans,
} from './regionalEconomy';
import { evaluateVillagePanicState } from './panic';
import {
  GHOST_DEFS,
  GHOST_ORDER,
  MAX_GHOST_PROJECTILES,
  createGhostUnit,
  createInitialMagicState,
  drawGhostSprite,
  getMaxActiveGhosts,
  grantMagicXp,
  hydrateGhostUnits,
  normalizeActiveGhosts,
  normalizeMagicState,
  serializeGhosts,
  stepGhostArmy,
} from './magic';
import {
  computeOverallPlayerLevel,
  saveStore,
  validateAndMigrateSave,
} from './saveStore';
import {
  SECRET_DOCUMENTS,
  adjustFactionRelation,
  adjustMoralAlignment,
  advanceLivingWorldDay,
  computeLivingTradePrice,
  createInitialLivingWorldState,
  getAntiHeroIdentityLabel,
  getAntiHeroReactionLine,
  getSeasonalModifiers,
  getTotalDefensePower,
  grantImperialHonorAward,
  isHeroAuraActive,
  normalizeLivingWorldState,
  updateNpcSchedulesForHour,
} from './livingWorld';
import {
  WORLD_NPC_ROLE_LABELS,
  advanceWorldPopulationDay,
  drawDistantSettlementBuildings,
  drawSettlementNpcSprite,
  ensureWorldPopulation,
  getWorldPopulationPerfStats,
  stepWorldPopulation,
} from './worldPopulation';
import {
  advancePoliticalIntrigueDay,
  decaySocialGrudgesDay,
  getMudSpeedFactor,
  getVillagerGrudgeOrRumorLine,
  normalizeImperialFactions,
  normalizeRoyalFactions,
  pushWorldRumor,
  recordSocialGrudge,
  updateLocalStockEconomyDay,
} from './worldRealism';
import {
  activateFiveGodsCondemnation,
  armFiveGodsCondemnation,
  buildCenturySkipSummary,
  drawFiveGodEntity,
  drawMiniPlayerStatue,
  normalizeFiveGodsState,
  resetFiveGodsAfterCentury,
} from './fiveGods';
import {
  createInitialDemonEndingState,
  createInitialDemonGodContractState,
  drawAftermathFires,
  drawContractLaserBeams,
  drawDarkSmokeAura,
  drawDemonGodBossSprite,
  drawDemonPortalVfx,
  drawDoomApocalypseOverlay,
  drawFiveGodsBlessingAura,
  drawFiveGodsDescentEffects,
  drawFiveGodsDuelUnits,
  drawGhostDemonSprite,
  drawMountainSageSprite,
  drawPlayerStoneStatue,
  drawRestoreEnergyBlock,
  drawShadowDemonSprite,
  drawWhiteFlashOverlay,
  drawWhiteMythicCreature,
  drawWorldDestroyedOverlay,
  normalizeDemonEndingState,
  normalizeDemonGodContractState,
  normalizeEmperorCycle,
  normalizeRestoreEnergyBlocks,
  normalizeRoyalGuardsSave,
  PERSONALITY_LABELS,
} from './worldMechanics';
import {
  INVISIBLE_SHIELD_COOLDOWN,
  INVISIBLE_SHIELD_DURATION,
  INVISIBLE_SHIELD_MAX_HITS,
  NPC_HERO_POWER_LABELS,
  RELIC_DROP_DAY_COOLDOWN,
  SPRITE_REALTIME_COOLDOWN_SEC,
  STAG_MIN_DAY_COOLDOWN,
  STAG_REALTIME_COOLDOWN_SEC,
  IMPERIAL_CAREER_TIERS,
  addDivineWrath,
  advanceNpcHeroDay,
  awakenPlayerChildAsHero,
  canSpawnHeroNow,
  checkImperialHeroEligibility,
  createEmptyLuminousStag,
  createGlowingSpritePool,
  createInitialImperialCareerState,
  createInitialRoyalRuleState,
  createInitialSkyRealmState,
  damageNpcHero,
  rollPlayerChildHeroPotential,
  drawDivineBeamVfx,
  drawDivineBossSprite,
  drawGlowingSprite,
  drawHeroSkillVfx,
  drawInvisibleShieldOnPlayer,
  drawKneelingMarker,
  drawLuminousStagSprite,
  drawNpcHeroSprite,
  drawStunStars,
  grantImperialRecognition,
  manifestDivineBoss,
  maybeTriggerDivineWhisper,
  normalizeHeroSystems,
  recordHeroThreatDefeat,
  reincarnateDivineFromVoid,
  tryCompleteDivineRebirth,
  withdrawDivineBoss,
  type DivineBeamVfx,
  type GlowingSpriteEntity,
  type HeroSkillVfx,
  type LuminousStagEntity,
} from './heroSystems';
import {
  CHILD_ADULT_DAYS,
  CHILD_DEATH_DAYS,
  CHILD_ELDER_DAYS,
  CHILD_MARRIAGE_DAYS,
  MAX_FAMILY_CHILDREN,
  addGraveToCemetery,
  addLineageEdge,
  drawFuneralWeepingOverlay,
  drawGraveSprite,
  drawVillageCemeteryGround,
  ensureFamilyLineage,
  ensureVillageCemetery,
  pickChildMerchantRole,
  pickPartnerName,
  reconcileMissingGraves,
  upsertLineageNode,
} from './lineage';
import {
  clearLabelBitmapCache,
  drawSingleNameLabel,
  ensureFixedEntityId,
  ensureFixedEntityName,
  getSingleDisplayName,
} from './npcIdentity';
import type {
  ChildState,
  DragonEntity,
  EcosystemState,
  FuneralEventState,
  GoblinDisposition,
  GraveKind,
  GraveRecord,
  LivingWorldState,
  MythicThreatKind,
  SecretDocId,
  VillageBuildingType,
} from './types';

interface ActiveGoblin {
  id: number;
  tribeId: string;
  role: GoblinRole;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  hurtTimer: number;
  attackCooldown: number;
  phase: number;
  facingLeft: boolean;
  isRaider: boolean;
  fleeing: boolean;
  disposition: GoblinDisposition;
  stunTimer?: number;
}

interface ActiveElfNpc {
  id: number;
  settlementId: string;
  faction: 'high_elf' | 'dark_elf';
  role: 'leader' | 'guard' | 'warrior' | 'merchant' | 'slaver' | 'assassin' | 'scout' | 'citizen';
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  hurtTimer: number;
  attackCooldown: number;
  phase: number;
  facingLeft: boolean;
  isRaider: boolean;
  fleeing: boolean;
  isAlliedAid: boolean;
  targetVillagerId: string | null;
  diplomacy: 'allied' | 'friendly' | 'neutral' | 'tense' | 'hostile' | 'at_war';
  stunTimer?: number;
}

export type ModalTab = 'inventory' | 'crafting' | 'status' | 'quests' | 'map' | 'journal' | 'shop' | 'chest' | 'customize' | 'village' | 'world' | 'none';

const MAX_PARTICLES = 180;
const MAX_FLOATING_TEXTS = 40;
const MAX_DROPS = 90;
const DROP_DESPAWN_SEC = 180;
const MANAGED_BUILDINGS = new Set<ObjectType>([
  'workbench',
  'furnace',
  'cooking_station',
  'campfire',
  'large_bonfire',
  'torch',
  'chest',
  'wooden_house',
  'stone_house',
  'wooden_fence',
  'wooden_wall',
  'stone_wall',
  'wooden_gate',
  'stone_gate',
  'watchtower',
  'defensive_spikes',
  'bench',
  'lamp',
]);

interface RenderEntry {
  sortY: number;
  kind:
    | 'obj'
    | 'canopy'
    | 'npc'
    | 'villager'
    | 'building'
    | 'monster'
    | 'animal'
    | 'player'
    | 'drop'
    | 'stalker'
    | 'imperial_struct'
    | 'grave';
  ref: unknown;
}

function emptySkills(): SkillsState {
  return {
    farming: { level: 1, xp: 0 },
    mining: { level: 1, xp: 0 },
    woodcutting: { level: 1, xp: 0 },
    fishing: { level: 1, xp: 0 },
    combat: { level: 1, xp: 0 },
    crafting: { level: 1, xp: 0 },
  };
}

function emptyEquipment(): EquipmentState {
  return {
    weapon: null,
    axe: null,
    pickaxe: null,
    hoe: null,
    watering_can: null,
    fishing_rod: null,
    armor: null,
  };
}

function emptyJournal(): JournalState {
  return {
    items: [],
    crops: [],
    monsters: [],
    biomes: ['meadow'],
    fishCaught: 0,
    totalHarvested: 0,
    totalCrafted: 0,
    totalSlain: 0,
    nightsSurvived: 0,
    divesCompleted: 0,
    bossesDefeated: 0,
    stalkerSurvived: 0,
    donatedMaterials: 0,
    tradesCompleted: 0,
  };
}

function initialQuests(): Record<string, QuestProgress> {
  const q: Record<string, QuestProgress> = {};
  for (const def of QUESTS) q[def.id] = { progress: 0, claimed: false };
  return q;
}

function initialAchievements(): Record<string, AchievementProgress> {
  const a: Record<string, AchievementProgress> = {};
  for (const def of ACHIEVEMENTS) a[def.id] = { unlocked: false };
  return a;
}

export class ElariaEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;
  public atlas: SpriteAtlas;
  private chunks: ChunkManager;
  private renderQueue: RenderEntry[] = [];
  private renderQueueLen = 0;

  private world: WorldData;
  private objectById = new Map<number, WorldObject>();
  private farmPlots = new Map<string, FarmPlot>();
  private chests = new Map<string, (InventorySlot | null)[]>();
  private openChestId: string | null = null;
  private openChestIsVillage = false;
  private activeCraftingStation: StationType | null = null;
  private craftInFlight = false;
  private interiors = new Map<string, HouseInterior>();
  private activeInteriorId: string | null = null;
  private outdoorPos: { x: number; y: number } | null = null;
  private sleepPrompt: HudSnapshot['sleepPrompt'] = null;
  private crimeAlertTimer = 0;
  private invFullNoticeCooldown = 0;
  private interactionMode: InteractionMode = 'normal';
  private movingBuilding: MovingBuildingState | null = null;
  private demolishPrompt: DemolishPromptState | null = null;
  private family: FamilyState = {
    spouseId: null,
    spouseIds: [],
    marriedDay: null,
    familyProgress: 0,
    children: [],
    pendingChildName: false,
  };
  private npc: NpcState;
  private npcDialogue: { name: string; text: string } | null = null;
  private village: VillageState;
  private civilization: CivilizationState;
  private activeVillagerId: string | null = null;
  private activeWorldNpcId: string | null = null;
  private pendingWorldDoorMap = new Map<string, WorldDoorDescriptor>();
  private minimapCacheCanvas: HTMLCanvasElement;
  private minimapDirty = true;
  private discoveredChunks = new Set<string>();
  private mapSettings: MapSettings = {
    detail: 'medium',
    showVillages: true,
    showPlayer: true,
    showDiscovered: false,
  };
  private spouseScheduleAccum = 0;

  private player: PlayerState;
  private critters: Critter[] = [];
  private animals: Animal[] = [];
  private monsters: Monster[] = [];
  private stalker: StalkerState | null = null;
  private stalkerCheckTimer = 14;
  private lastAttackerMonsterId: number | null = null;
  private lastAttackerStalker = false;
  private lastAttackerTimer = 0;
  private initialSpawn: { x: number; y: number } | null = null;
  private homeVillageSpawn: { x: number; y: number } | null = null;
  private compassCooldown = 0;
  private slaveBodyguardTarget: { kind: 'monster' | 'stalker' | 'goblin' | 'elf' | 'dragon' | 'divine'; id: string | number } | null = null;
  private slaveBodyguardTargetTimer = 0;
  private slaveBodyguardAtkCooldowns = new Map<string, number>();
  private centurySkipRunning = false;
  private centurySkipProgress = 0;
  private centurySkipSummary: CenturySkipSummary | null = null;
  private centurySkipTimer: number | null = null;
  private fiveGodLightningBolts: { x: number; y: number; life: number; maxLife: number; color: string }[] = [];
  private drops: DroppedItem[] = [];
  private particlePool: Particle[] = [];
  private particleCount = 0;
  private floatingTextPool: FloatingText[] = [];
  private floatingTextCount = 0;
  private regrowObjects = new Set<WorldObject>();
  private impRenderRefs: { st: ImperialStructure; x: number; y: number }[] = [];
  private shakingObjects = new Set<WorldObject>();
  private nextDropId = 1;
  private nextMonsterId = 1000;

  private inventory: (InventorySlot | null)[] = new Array(INVENTORY_SIZE).fill(null);
  private equipment: EquipmentState = emptyEquipment();
  private skills: SkillsState = emptySkills();
  private quests: Record<string, QuestProgress> = initialQuests();
  private achievements: Record<string, AchievementProgress> = initialAchievements();
  private journal: JournalState = emptyJournal();
  private markers: MapMarker[] = [];
  private selectedSlot = 0;

  private mode: GameMode = 'TITLE';
  private day = 1;
  private season: Season = 'Spring';
  private weather: WeatherType = 'clear';
  private weatherTimer = 95;
  private lightningFlash = 0;
  private fireCrackleTimer = 0;
  private minute = 420; // 7:00 AM
  private timeSpeed = 1;
  private lowFx = false;
  private debugColliders = false;
  private showPerfOverlay = false;
  private cachedSelectedTileInfo: SelectedTileInfo | null = null;
  private cachedVillagersList: Villager[] = [];
  private villagersHudDirty = true;
  private lastVillagerCount = -1;
  private lastVillageRep = -999;
  private hudSlowCacheDirty = true;
  private hudSlowCacheTime = -999;
  private cachedEcoHud: EcosystemState | undefined = undefined;
  private cachedCivHud: HudSnapshot['civilization'] | null = null;
  private cachedLandmarksHud: HudSnapshot['worldLandmarks'] = [];
  private cachedVillageSummaryHud: HudSnapshot['villageSummary'] | null = null;
  private cachedDragonAlertHud: HudSnapshot['activeDragonAlert'] = null;
  private cachedPanicAlertHud: HudSnapshot['activePanicAlert'] = null;
  private goblinSpawnAccum = 0;
  private mythicCheckAccum = 0;
  private watchtowerFireAccum = 0;
  private panicPulseAccum = 0;
  private luminousStag: LuminousStagEntity = createEmptyLuminousStag();
  private glowingSprites: GlowingSpriteEntity[] = createGlowingSpritePool(6);
  private heroSkillVfx: HeroSkillVfx[] = [];
  private shieldFlashTimer = 0;
  private magicCreatureSpawnAccum = 0;
  private heroNpcAiAccum = 0;
  private prewarmMoveDirX = 0;
  private prewarmMoveDirY = 0;
  private preSitPos: { x: number; y: number } | null = null;
  private sittingBenchPos: { x: number; y: number; objectId: number; tx: number; ty: number } | null = null;
  private lastWasNight = false;
  private timeAccum = 0;
  private worldAnimTime = 0;
  private monsterSpawnTimer = 14;
  private ecosystem!: EcosystemState;
  private ecoSimAccum = 0;
  private lastScheduleHour = -1;
  private activeGoblins: ActiveGoblin[] = [];
  private nextGoblinId = 1;
  private activeElves: ActiveElfNpc[] = [];
  private nextElfId = 1;
  private elfSpawnAccum = 0;
  private pendingDarkElfRaidSettlementId: string | null = null;
  private abductedVillagerIds = new Set<string>();
  private lavaTick = 0;
  private shakeTimer = 0;
  private shakeStrength = 0;

  private camX = 0;
  private camY = 0;
  private prevCamX = 0;
  private prevCamY = 0;
  private lastRenderCamX = 0;
  private lastRenderCamY = 0;
  private prevPlayerX = 0;
  private prevPlayerY = 0;
  private fixedAccum = 0;
  private renderAlpha = 0;
  private readonly FIXED_DT = 1 / 60;
  private dpr = 1;
  private viewWidth = 1;
  private viewHeight = 1;
  private basePixelScale = 2;
  private cameraZoom = 0.8;
  private pixelScale = 1.6;
  private cancelBlockClickUntil = 0;

  private keys = new Set<string>();
  private touchVec = { x: 0, y: 0 };
  private touchSprint = false;
  private modalOpen = false;

  private selectedTile: { tx: number; ty: number } | null = null;
  private currentTarget: TargetInfo | null = null;
  private currentAttackTarget: AttackTargetInfo | null = null;
  private attackCooldown = 0;
  private toast: { id: number; text: string; timer: number } | null = null;
  private banner: (RewardBanner & { timer: number }) | null = null;
  private toastSeq = 1;
  private bannerSeq = 1;
  private sleepFade = 0;
  private sleepCallback: (() => void) | null = null;
  private activityBar: ActivityBar | null = null;
  private prisonAnimTimer = 0;
  private prisonAnimDuration = 1.6;
  private prisonAnimMode: 'none' | 'enter' | 'exit' = 'none';
  private divineCheckAccum = 0;
  private divineBeam: DivineBeamVfx | null = null;
  private divineShockwaveVfx: { x: number; y: number; radius: number; maxRadius: number; life: number; maxLife: number } | null = null;
  private skyRealmHurtCooldown = 0;
  private lastDamageSource: PlayerDamageSource = 'unknown';
  private lastDamageLabel = '';
  private coupAnimTimer = 0;
  private coupAnimDuration = 3.2;
  private royalGuardUnits: {
    id?: string;
    x: number;
    y: number;
    atkCd: number;
    dir: 'down' | 'up' | 'left' | 'right';
    anim: number;
    moving?: boolean;
    prevX?: number;
    prevY?: number;
    expiresDay?: number;
    fromMedal?: boolean;
  }[] = [];
  private royalGuardTarget: { kind: 'monster' | 'stalker' | 'goblin' | 'elf' | 'dragon' | 'divine'; id: string | number } | null = null;
  private royalGuardTargetTimer = 0;
  private royalGuardAlertCooldown = 0;
  // Rare encounters, Demension shadow demons, Mountain teleport & Demon God boss
  private whiteMythicCreature = { active: false, x: 0, y: 0, life: 0, maxLife: 45, alpha: 0, animTime: 0, interacted: false };
  private mountainSage = { active: false, x: 0, y: 0, life: 0, maxLife: 55, animTime: 0, interacted: false };
  private shadowDemons: { id: number; x: number; y: number; life: number; atkCd: number }[] = [];
  private nextShadowDemonId = 1;
  private playerMagicBolts: { x: number; y: number; vx: number; vy: number; life: number; dmg: number; fromContract: boolean; allowAllMobs: boolean }[] = [];
  private rareEncounterAccum = 0;
  private mountainTeleportUnlocked = false;
  private mountainTeleportCooldown = 0;
  private hasDemension = false;
  private demonGodContractState = createInitialDemonGodContractState();
  private demonGodAtkCd = 2.4;
  private restoreEnergyBlocks: RestoreEnergyBlock[] = [];
  private nextRestoreBlockId = 1;
  private hasRelicDevil = false;
  private ghostDemon: GhostDemonEntity | null = null;
  private ghostDemonId: string | null = null;
  private demonEndingState = createInitialDemonEndingState();
  private demonEndingCutscene: {
    phase: 'idle' | 'gods_descending' | 'ghost_execution' | 'white_flash' | 'aftermath' | 'ending_dialog';
    phaseTimer: number;
    targetX: number;
    targetY: number;
    flashAlpha: number;
    boltAccum: number;
    aftermathApplied: boolean;
    fires: { x: number; y: number; scale: number; phase: number }[];
  } = {
    phase: 'idle',
    phaseTimer: 0,
    targetX: 0,
    targetY: 0,
    flashAlpha: 0,
    boltAccum: 0,
    aftermathApplied: false,
    fires: [],
  };
  private demonAbductionCutscene: {
    phase: 'idle' | 'summoning' | 'abducting' | 'arena_arrival';
    phaseTimer: number;
    portalX: number;
    portalY: number;
    startX: number;
    startY: number;
    destX: number;
    destY: number;
  } = {
    phase: 'idle',
    phaseTimer: 0,
    portalX: 0,
    portalY: 0,
    startX: 0,
    startY: 0,
    destX: 0,
    destY: 0,
  };
  private contractLaserBeams: { x1: number; y1: number; x2: number; y2: number; life: number; maxLife: number; color: string }[] = [];
  private darkSmokePool: { active: boolean; ox: number; oy: number; vx: number; vy: number; r: number; life: number; maxLife: number }[] =
    Array.from({ length: 20 }, () => ({ active: false, ox: 0, oy: 0, vx: 0, vy: 0, r: 4, life: 0, maxLife: 0.9 }));
  private darkSmokeSpawnAccum = 0;
  private fiveGodsDuelUnits: FiveGodDuelUnit[] = [];
  private demonDuelEnergy = 100;
  private readonly demonDuelMaxEnergy = 100;
  private doomCutsceneTimer = 0;
  private doomFires: { x: number; y: number; scale: number; phase: number }[] = [];
  private worldNpcMoodAccum = 0;
  private outcastAtkCooldowns = new Map<string, number>();
  private demonRealmState: DemonRealmState = createInitialDemonRealmState();
  private ogreVillageState: OgreVillageState = createInitialOgreVillageState(160, 160);
  private ogreUnits: OgreUnit[] = [];
  private elderDead = false;
  private ogreAiAccum = 0;
  private ogreRivalryCooldown = 28;
  private burningObjects = new Set<WorldObject>();
  private unlockedInteriorChests = new Set<string>();
  private buildingDamageMap = new Map<string, { tx: number; ty: number; hp: number; maxHp: number; burningTimer?: number }>();
  private inSwampMud = false;
  private swampParticleTimer = 0;
  private livestockBarns = new Map<string, BarnAnimal[]>();
  private royalGreetingCooldown = 0;
  private royalGreetingNpcCooldowns = new Map<string, number>();
  private guardAngryKingCooldown = 0;
  private funeralEvent: FuneralEventState | null = null;
  private overheadLabelRects: { x1: number; y1: number; x2: number; y2: number }[] = [];
  private overheadLabelCount = 0;
  private labelLayoutAccum = 0;
  private labelLayoutRefreshFrame = true;
  private labelCandidatesPool: {
    key: object;
    id: string;
    name: string;
    nameColor: string;
    x: number;
    baseY: number;
    halfW: number;
    distSq: number;
    priority: number;
  }[] = [];
  private labelCandidatesLen = 0;
  private labelSmoothState = new WeakMap<
    object,
    { targetOffsetY: number; currentOffsetY: number; visible: boolean; lastUpdateTime: number }
  >();
  private lastCrowdSeenTime = -10;
  private readonly rowanLabelKey = { kind: 'rowan' };
  private royalGreetingScanAccum = 0;
  private threatPtsCount = 0;
  private elfGuardsPool: Villager[] = [];

  // Black Market tactical buff timers & transient pooled world state (zero save bloat)
  private smokeStealthTimer = 0;
  private speedBuffTimer = 0;
  private attackBuffTimer = 0;
  private ecoBreedAccum = 0;
  private activeTraps: { x: number; y: number; timer: number }[] = [];
  private carcasses: { x: number; y: number; timer: number; meat: number; kind: Animal['kind'] }[] = [];
  private threatPtsPool: { x: number; y: number }[] = [];
  private visNpcsPool: NonNullable<NonNullable<EcosystemState['livingWorld']>['worldPopulation']>['npcs'] = [];
  // Pre-allocated seasonal ambient particle pool (zero per-frame GC allocations)
  private readonly seasonalParticlePool: {
    u: number;
    v: number;
    vu: number;
    vv: number;
    size: number;
    phase: number;
    tone: number;
  }[] = Array.from({ length: 40 }, (_, i) => ({
    u: ((i * 197 + 31) % 1000) / 1000,
    v: ((i * 131 + 59) % 1000) / 1000,
    vu: 0.012 + (i % 5) * 0.005,
    vv: 0.018 + (i % 4) * 0.007,
    size: 2.0 + (i % 3) * 0.85,
    phase: i * 1.17,
    tone: i % 3,
  }));
  private lastSeasonalParticleTime = -1;

  private removedObjectKeys = new Set<string>();
  private addedObjectMap = new Map<
    string,
    { type: ObjectType; tx: number; ty: number; variant: number; chestId?: string; hp?: number; isOpen?: boolean; fuel?: number }
  >();
  private modifiedTileMap = new Map<string, TileType>();
  private depletedBushMap = new Map<string, number>();
  private openedChests = new Set<string>();

  private rafId: number | null = null;
  private craftTimeoutId: number | null = null;
  private lastFrameTime = 0;
  private hudEmitAccum = 0;
  private autoSaveAccum = 0;
  private isSaving = false;
  private saveQueued = false;
  private saveStatus: SaveStatus = 'idle';
  private saveError: string | null = null;
  private lastSavedAt: number | null = null;
  private activeSaveSlot: SaveSlotId = 1;
  private saveSlots: SaveSlotMeta[] = [];
  private loadError: string | null = null;
  private loadErrorSlotId: SaveSlotId | null = null;
  private loadErrorHasBackup = false;
  private worldName = 'Elaria';
  private playerName = 'Traveler';
  private playTimeSeconds = 0;
  private pendingTrade: PendingTrade | null = null;
  private tradeProcessing = false;
  private tradeSeq = 1;
  private magic: MagicState = createInitialMagicState();
  private activeGhosts: GhostUnit[] = [];
  private ghostProjectiles: GhostProjectile[] = [];
  private lastSummonPressMs = 0;
  private perfAccumTime = 0;
  private perfFrames = 0;
  private perfUpdateMsAccum = 0;
  private perfRenderMsAccum = 0;
  private perfFps = 60;
  private perfFrameMs = 16.6;
  private perfUpdateMs = 0;
  private perfRenderMs = 0;
  private lastVillagersActive = 0;
  private lastMonstersActive = 0;
  private lastAnimalsActive = 0;
  private lastCrittersActive = 0;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onOpenModal?: (modal: ModalTab) => void;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundResize: () => void;
  private boundBlur: () => void;
  private boundBeforeUnload: () => void;
  private boundVisibilityChange: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onOpenModal?: (modal: ModalTab) => void
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d')!;
    this.minimapCacheCanvas = document.createElement('canvas');
    this.atlas = createSpriteAtlas();
    this.onHudUpdate = onHudUpdate;
    this.onOpenModal = onOpenModal;

    const initialSeed = Math.floor(Math.random() * 899999) + 100000;
    this.world = generateWorld(initialSeed);
    this.village = createInitialVillage(this.world);
    this.civilization = createInitialCivilization(this.world.width, this.world.height);
    this.ecosystem = createInitialEcosystem(this.world.width, this.world.height, initialSeed, this.world.landmarks);
    this.ecosystem.livingWorld = createInitialLivingWorldState(this.world.width, this.world.height, initialSeed);
    ensureWorldPopulation(
      this.ecosystem.livingWorld,
      this.village,
      this.civilization,
      this.ecosystem.empire,
      initialSeed,
      this.ecosystem.elfCiv,
      this.ecosystem.goblinTribes
    );
    this.ensureVillageInteriors();
    ensureVillageCemetery(this.village, this.world);
    this.clearCemeteryTerrainObjects(false);
    ensureFamilyLineage(this.family, this.village.villagers, this.day, this.playerName);
    reconcileMissingGraves(this.village, this.world, this.family, this.civilization, this.day);
    if (this.ecosystem.elfCiv) {
      clearElfSettlementTerrain(this.world, this.ecosystem.elfCiv);
    }
    if (this.ecosystem.empire) {
      clearImperialSettlementTerrain(this.world, this.ecosystem.empire);
    }
    this.rebuildObjectIndex();
    this.chunks = new ChunkManager(this.world, this.atlas);
    this.chunks.setSeason(this.season);
    this.critters = spawnCritters(this.world);
    this.animals = spawnAnimals(this.world);
    this.monsters = spawnInitialMonsters(this.world);
    this.npc = createStarterNpc(this.world);
    this.player = this.createInitialPlayer(this.world.spawnX, this.world.spawnY, { ...DEFAULT_APPEARANCE });
    this.seedStarterGear();
    this.centerCameraImmediate();

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundResize = this.resize.bind(this);
    this.boundBlur = () => this.keys.clear();
    this.boundBeforeUnload = () => {
      if (this.mode !== 'TITLE') {
        const snap = this.buildSaveSnapshot();
        saveStore.writeSyncUnloadBackup(this.activeSaveSlot, snap);
      }
    };
    this.boundVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && this.mode !== 'TITLE') {
        const snap = this.buildSaveSnapshot();
        saveStore.writeSyncUnloadBackup(this.activeSaveSlot, snap);
        void this.saveGame({ reason: 'visibility' });
      }
    };

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('resize', this.boundResize);
    window.addEventListener('blur', this.boundBlur);
    window.addEventListener('beforeunload', this.boundBeforeUnload);
    document.addEventListener('visibilitychange', this.boundVisibilityChange);
    void this.refreshSaveSlots();

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particlePool.push({ x: 0, y: 0, vx: 0, vy: 0, size: 2, color: '#fff', life: 0, maxLife: 1, gravity: 0 });
    }
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      this.floatingTextPool.push({ x: 0, y: 0, text: '', color: '#fff', life: 0, maxLife: 1 });
    }

    this.resize();
    this.emitHud();
  }

  private rebuildObjectIndex(): void {
    this.objectById.clear();
    for (const obj of this.world.objects) this.objectById.set(obj.id, obj);
  }

  private createInitialPlayer(x: number, y: number, appearance: PlayerAppearance): PlayerState {
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      dir: 'down',
      moving: false,
      sprinting: false,
      sitting: false,
      lookoutActive: false,
      isSwimming: false,
      inShallowWater: false,
      isDiving: false,
      diveTimer: 0,
      oxygen: 100,
      maxOxygen: 100,
      inBoat: false,
      hasBoat: false,
      animTime: 0,
      hp: 100,
      maxHp: 100,
      stamina: 100,
      maxStamina: 100,
      mana: 100,
      maxMana: 100,
      hunger: 100,
      maxHunger: 100,
      thirst: 100,
      maxThirst: 100,
      coins: 60,
      waterCanCharges: 12,
      maxWaterCanCharges: 12,
      swingTimer: 0,
      swingDuration: 0.23,
      swingKind: 'axe',
      interactCooldown: 0,
      dodgeTimer: 0,
      dodgeCooldown: 0,
      dodgeDirX: 0,
      dodgeDirY: 1,
      invulnTimer: 0,
      fishingTimer: 0,
      fishingTarget: null,
      exhaustedNoticeTimer: 0,
      footstepTimer: 0,
      appearance,
    };
  }

  private seedStarterGear(): void {
    this.inventory = new Array(INVENTORY_SIZE).fill(null);
    this.equipment = {
      axe: { item: 'wooden_axe', count: 1, durability: ITEMS.wooden_axe.maxDurability },
      pickaxe: { item: 'wooden_pickaxe', count: 1, durability: ITEMS.wooden_pickaxe.maxDurability },
      hoe: { item: 'wooden_hoe', count: 1, durability: ITEMS.wooden_hoe.maxDurability },
      watering_can: { item: 'watering_can', count: 1, durability: 999 },
      fishing_rod: { item: 'fishing_rod', count: 1, durability: ITEMS.fishing_rod.maxDurability },
      weapon: { item: 'wooden_sword', count: 1, durability: ITEMS.wooden_sword.maxDurability },
      armor: null,
    };
    this.skills = emptySkills();
    this.quests = initialQuests();
    this.achievements = initialAchievements();
    this.journal = emptyJournal();
    this.addItem('berry', 5, false);
    this.addItem('carrot_seed', 4, false);
    this.addItem('wheat_seed', 4, false);
    this.addItem('stone_path', 4, false);
    this.addItem('wood', 4, false);
    this.recordJournalItem('wooden_axe');
    this.recordJournalItem('wooden_pickaxe');
    this.recordJournalItem('wooden_hoe');
    this.recordJournalItem('watering_can');
    this.recordJournalItem('fishing_rod');
    this.recordJournalItem('wooden_sword');
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastFrameTime = performance.now();
    this.fixedAccum = 0;
    this.syncPlayerPrevPos();
    this.prevCamX = this.camX;
    this.prevCamY = this.camY;
    const tick = (now: number) => {
      const rawDt = Math.max(0, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;
      // Snap tiny 60 Hz vsync jitter to exact FIXED_DT so frames never alternate 0/2 updates (rubberbanding)
      let frameDt = Math.min(rawDt, 0.05);
      if (frameDt >= 0.0148 && frameDt <= 0.0185) {
        frameDt = this.FIXED_DT;
      }
      this.fixedAccum = Math.min(this.fixedAccum + frameDt, this.FIXED_DT * 3);

      const t0 = performance.now();
      let steps = 0;
      while (this.fixedAccum >= this.FIXED_DT && steps < 3) {
        this.update(this.FIXED_DT);
        this.fixedAccum -= this.FIXED_DT;
        steps++;
      }
      // Flush leftover backlog after a heavy hitch so one lag spike doesn't cascade across next frames
      if (steps >= 3) {
        this.fixedAccum = 0;
      }
      this.renderAlpha = Math.max(0, Math.min(1, this.fixedAccum / this.FIXED_DT));
      const t1 = performance.now();
      this.render();
      const t2 = performance.now();

      this.perfFrames++;
      this.perfAccumTime += rawDt > 0 && rawDt < 1 ? rawDt : frameDt;
      this.perfUpdateMsAccum += t1 - t0;
      this.perfRenderMsAccum += t2 - t1;
      if (this.perfAccumTime >= 0.5) {
        const frames = Math.max(1, this.perfFrames);
        this.perfFps = Math.round(frames / this.perfAccumTime);
        this.perfFrameMs = Math.round(((this.perfAccumTime * 1000) / frames) * 10) / 10;
        this.perfUpdateMs = Math.round((this.perfUpdateMsAccum / frames) * 100) / 100;
        this.perfRenderMs = Math.round((this.perfRenderMsAccum / frames) * 100) / 100;
        this.perfFrames = 0;
        this.perfAccumTime = 0;
        this.perfUpdateMsAccum = 0;
        this.perfRenderMsAccum = 0;
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.craftTimeoutId !== null) {
      window.clearTimeout(this.craftTimeoutId);
      this.craftTimeoutId = null;
    }
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('blur', this.boundBlur);
    window.removeEventListener('beforeunload', this.boundBeforeUnload);
    document.removeEventListener('visibilitychange', this.boundVisibilityChange);
    this.activeGhosts = [];
    this.ghostProjectiles = [];
    this.pendingTrade = null;
    this.pendingWorldDoorMap.clear();
    this.royalGreetingNpcCooldowns.clear();
    this.royalGuardTarget = null;
    this.threatPtsCount = 0;
    this.elfGuardsPool.length = 0;
    this.visNpcsPool.length = 0;
    this.overheadLabelCount = 0;
    this.labelCandidatesLen = 0;
    this.labelCandidatesPool.length = 0;
    clearLabelBitmapCache();
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, this.lowFx ? 1.0 : 1.5);
    this.dpr = dpr;
    this.viewWidth = w;
    this.viewHeight = h;
    this.canvas.width = Math.max(1, Math.floor(w * dpr));
    this.canvas.height = Math.max(1, Math.floor(h * dpr));
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'low';
    // Quarter-resolution light buffer for smooth low-spec Android FPS
    this.lightCanvas.width = Math.max(1, Math.floor(w / 4));
    this.lightCanvas.height = Math.max(1, Math.floor(h / 4));

    // Balanced base pixel scale multiplied by user cameraZoom (default 0.8 = comfortably zoomed out!)
    const minDim = Math.min(w, h);
    if (w < 520) this.basePixelScale = 1.8;
    else if (minDim < 500) this.basePixelScale = 1.85;
    else if (w < 900) this.basePixelScale = 2.05;
    else if (w < 1300) this.basePixelScale = 2.25;
    else this.basePixelScale = 2.45;
    this.applyPixelScale();
  }

  public setCameraZoom(zoom: number): void {
    const clamped = Math.max(0.65, Math.min(1.5, zoom));
    if (Math.abs(this.cameraZoom - clamped) < 0.001) return;
    this.cameraZoom = clamped;
    this.applyPixelScale();
  }

  private applyPixelScale(): void {
    const lookoutFactor = this.player?.lookoutActive ? 0.65 : 1;
    this.pixelScale = Math.max(0.95, this.basePixelScale * this.cameraZoom * lookoutFactor);
  }

  public hasSave(): boolean {
    if (this.saveSlots.some((s) => !s.corrupted && s.lastSavedAt > 0)) return true;
    return saveStore.hasAnyLocalSaveSync();
  }

  public async refreshSaveSlots(): Promise<SaveSlotMeta[]> {
    try {
      this.saveSlots = await saveStore.listSlots();
      this.emitHud();
    } catch {
      // Keep previous list on transient read error
    }
    return this.saveSlots;
  }

  public clearLoadError(): void {
    this.loadError = null;
    this.loadErrorSlotId = null;
    this.loadErrorHasBackup = false;
    this.emitHud();
  }

  public startNewGame(customSeed?: number): void {
    sound.unlock();
    sound.playClick();
    const seed = customSeed ?? Math.floor(Math.random() * 899999) + 100000;
    const savedAppearance = { ...this.player.appearance };
    this.removedObjectKeys.clear();
    this.addedObjectMap.clear();
    this.modifiedTileMap.clear();
    this.depletedBushMap.clear();
    this.openedChests.clear();
    this.farmPlots.clear();
    this.chests.clear();
    this.openChestId = null;
    this.openChestIsVillage = false;
    this.activeCraftingStation = null;
    this.interiors.clear();
    this.activeInteriorId = null;
    this.outdoorPos = null;
    this.sleepPrompt = null;
    this.crimeAlertTimer = 0;
    this.interactionMode = 'normal';
    this.movingBuilding = null;
    this.demolishPrompt = null;
    this.invFullNoticeCooldown = 0;
    this.family = { spouseId: null, spouseIds: [], marriedDay: null, familyProgress: 0, children: [], pendingChildName: false };
    this.drops = [];
    this.particleCount = 0;
    this.floatingTextCount = 0;
    this.regrowObjects.clear();
    this.shakingObjects.clear();
    this.burningObjects.clear();
    this.unlockedInteriorChests.clear();
    this.buildingDamageMap.clear();
    this.inSwampMud = false;
    this.swampParticleTimer = 0;
    this.ogreRivalryCooldown = 28;
    resetCauldronCutsceneParticles();
    this.villagersHudDirty = true;
    this.cachedSelectedTileInfo = null;

    this.world = generateWorld(seed);
    this.minimapDirty = true;
    this.discoveredChunks.clear();
    this.village = createInitialVillage(this.world);
    this.civilization = createInitialCivilization(this.world.width, this.world.height);
    this.ecosystem = createInitialEcosystem(this.world.width, this.world.height, seed, this.world.landmarks);
    this.ecoSimAccum = 0;
    this.goblinSpawnAccum = 0;
    this.mythicCheckAccum = 0;
    this.watchtowerFireAccum = 0;
    this.panicPulseAccum = 0;
    this.luminousStag.active = false;
    this.luminousStag.interacted = false;
    this.whiteMythicCreature.active = false;
    this.whiteMythicCreature.interacted = false;
    this.mountainSage.active = false;
    this.mountainSage.interacted = false;
    this.shadowDemons = [];
    this.playerMagicBolts = [];
    this.rareEncounterAccum = 0;
    this.mountainTeleportUnlocked = false;
    this.mountainTeleportCooldown = 0;
    this.hasDemension = false;
    this.demonGodContractState = createInitialDemonGodContractState();
    this.restoreEnergyBlocks = [];
    this.hasRelicDevil = false;
    this.ghostDemon = null;
    this.ghostDemonId = null;
    this.demonEndingState = createInitialDemonEndingState();
    this.resetDemonEndingCutscene();
    this.resetDemonAbductionCutscene();
    this.resetContractDuelState();
    this.demonRealmState = createInitialDemonRealmState();
    this.ogreVillageState = createInitialOgreVillageState(this.world.width, this.world.height);
    this.ogreUnits = spawnOgreUnits(this.ogreVillageState);
    this.elderDead = false;
    this.ogreAiAccum = 0;
    this.livestockBarns.clear();
    this.royalGuardUnits = [];
    for (let si = 0; si < this.glowingSprites.length; si++) this.glowingSprites[si].active = false;
    this.heroSkillVfx = [];
    this.shieldFlashTimer = 0;
    this.magicCreatureSpawnAccum = 0;
    this.heroNpcAiAccum = 0;
    this.hudSlowCacheDirty = true;
    this.hudSlowCacheTime = -999;
    this.cachedEcoHud = undefined;
    this.cachedCivHud = null;
    this.cachedVillageSummaryHud = null;
    this.cachedDragonAlertHud = null;
    this.cachedPanicAlertHud = null;
    this.activeGoblins = [];
    this.activeElves = [];
    this.elfSpawnAccum = 0;
    this.pendingDarkElfRaidSettlementId = null;
    this.abductedVillagerIds.clear();
    this.lavaTick = 0;
    this.ensureVillageInteriors();
    clearGoblinSettlementTerrain(
      this.world,
      this.ecosystem.goblinTribes,
      TileType.DIRT,
      TileType.STONE_FLOOR,
      TileType.DIRT
    );
    if (this.ecosystem.elfCiv) {
      clearElfSettlementTerrain(this.world, this.ecosystem.elfCiv);
    }
    if (this.ecosystem.empire) {
      clearImperialSettlementTerrain(this.world, this.ecosystem.empire);
    }
    this.ensureStarterLivestockBarn();
    this.rebuildObjectIndex();
    this.chunks.resetWorld(this.world);
    this.critters = spawnCritters(this.world);
    this.animals = spawnAnimals(this.world);
    this.monsters = spawnInitialMonsters(this.world);
    this.stalker = null;
    this.npc = createStarterNpc(this.world);
    this.player = this.createInitialPlayer(this.world.spawnX, this.world.spawnY, savedAppearance);
    this.initialSpawn = { x: this.world.spawnX, y: this.world.spawnY };
    this.homeVillageSpawn = {
      x: (this.village.centerTx + 0.5) * TILE_SIZE,
      y: (this.village.centerTy + 0.5) * TILE_SIZE,
    };
    this.compassCooldown = 0;
    this.slaveBodyguardTarget = null;
    this.slaveBodyguardTargetTimer = 0;
    this.slaveBodyguardAtkCooldowns.clear();
    this.day = 1;
    this.season = 'Spring';
    this.chunks.setSeason(this.season);
    this.ecosystem.livingWorld = createInitialLivingWorldState(this.world.width, this.world.height, this.world.seed);
    ensureWorldPopulation(
      this.ecosystem.livingWorld,
      this.village,
      this.civilization,
      this.ecosystem.empire,
      this.world.seed,
      this.ecosystem.elfCiv,
      this.ecosystem.goblinTribes
    );
    this.lastScheduleHour = -1;
    this.weather = 'clear';
    this.weatherTimer = 95;
    this.minute = 420;
    this.lastWasNight = false;
    this.achievements = initialAchievements();
    this.quests = initialQuests();
    this.journal = emptyJournal();
    this.markers = [];
    this.selectedTile = null;
    this.currentTarget = null;
    this.currentAttackTarget = null;
    this.attackCooldown = 0;
    this.activeVillagerId = null;
    this.selectedSlot = 0;
    this.applyPixelScale();
    this.magic = createInitialMagicState();
    this.activeGhosts = [];
    this.ghostProjectiles = [];
    this.pendingTrade = null;
    this.tradeProcessing = false;
    this.playTimeSeconds = 0;
    this.worldName = 'Elaria';
    this.playerName = 'Traveler';
    this.loadError = null;
    this.loadErrorSlotId = null;
    this.loadErrorHasBackup = false;
    this.autoSaveAccum = 0;
    this.seedStarterGear();
    this.centerCameraImmediate();
    this.mode = 'PLAYING';
    this.showToast('Welcome to Elaria! Village lies east — prepare before night falls.');
    void this.saveGame({ manual: true, reason: 'new_game' });
    this.emitHud();
  }

  public async continueGame(): Promise<boolean> {
    sound.unlock();
    this.loadError = null;
    const latestSlot = await saveStore.getLatestSlotId();
    const targetSlot: SaveSlotId = latestSlot ?? 1;
    return this.loadFromSlot(targetSlot, false);
  }

  public async loadFromSlot(slotId: SaveSlotId, useBackup = false): Promise<boolean> {
    sound.unlock();
    this.pendingTrade = null;
    this.tradeProcessing = false;
    const res = await saveStore.loadSlot(slotId, useBackup);
    if (!res.ok || !res.data) {
      this.loadError = res.error || 'Gagal memuat data save.';
      this.loadErrorSlotId = slotId;
      this.loadErrorHasBackup = res.hasBackup;
      sound.playSaveError();
      this.showToast(this.loadError);
      this.emitHud();
      return false;
    }

    const ok = this.applyLoadedSave(res.data, slotId);
    if (!ok) {
      this.loadError = 'Gagal memulihkan dunia dari data save. Save lama tidak dihapus.';
      this.loadErrorSlotId = slotId;
      this.loadErrorHasBackup = res.hasBackup;
      sound.playSaveError();
      this.emitHud();
      return false;
    }
    this.loadError = null;
    this.loadErrorSlotId = null;
    this.loadErrorHasBackup = false;
    await this.refreshSaveSlots();
    return true;
  }

  public async saveToSlot(slotId: SaveSlotId, worldName?: string, playerName?: string): Promise<boolean> {
    this.activeSaveSlot = slotId;
    if (worldName && worldName.trim()) this.worldName = worldName.trim().slice(0, 32);
    if (playerName && playerName.trim()) this.playerName = playerName.trim().slice(0, 24);
    const ok = await this.saveGame({ slotId, manual: true, reason: `manual_slot_${slotId}` });
    if (ok) await this.refreshSaveSlots();
    return ok;
  }

  public async deleteSaveSlot(slotId: SaveSlotId): Promise<boolean> {
    const ok = await saveStore.deleteSlot(slotId);
    await this.refreshSaveSlots();
    this.emitHud();
    return ok;
  }

  private applyLoadedSave(data: SaveDataV5, slotId: SaveSlotId): boolean {
    try {
      const migrated = validateAndMigrateSave(data);
      if (!migrated) return false;
      data = migrated;

      this.activeSaveSlot = slotId;
      this.worldName = data.worldName || 'Elaria';
      this.playerName = data.playerName || 'Traveler';
      this.playTimeSeconds = Math.max(0, data.playTimeSeconds || 0);
      this.lastSavedAt = data.savedAt || Date.now();
      this.saveStatus = 'saved';
      this.saveError = null;
      this.pendingTrade = null;
      this.tradeProcessing = false;
      this.autoSaveAccum = 0;
      this.prisonAnimTimer = 0;
      this.prisonAnimMode = 'none';
      this.divineCheckAccum = 0;
      this.divineBeam = null;
      this.divineShockwaveVfx = null;
      this.skyRealmHurtCooldown = 0;
      this.lastDamageSource = 'unknown';
      this.lastDamageLabel = '';
      this.coupAnimTimer = 0;
      const restoredGuards = normalizeRoyalGuardsSave(data.royalGuards ?? data.civilization?.royalGuards, data.day ?? 1);
      this.royalGuardUnits = restoredGuards.map((g) => ({
        id: g.id,
        x: g.x,
        y: g.y,
        atkCd: 0.35,
        dir: g.dir,
        anim: 0,
        expiresDay: g.expiresDay,
        fromMedal: g.fromMedal,
      }));
      this.royalGuardTarget = null;
      this.royalGuardTargetTimer = 0;
      this.royalGuardAlertCooldown = 0;
      this.whiteMythicCreature.active = false;
      this.whiteMythicCreature.interacted = false;
      this.mountainSage.active = false;
      this.mountainSage.interacted = false;
      this.shadowDemons = [];
      this.playerMagicBolts = [];
      this.rareEncounterAccum = 0;
      this.mountainTeleportUnlocked = Boolean(data.mountainTeleportUnlocked ?? data.civilization?.mountainTeleportUnlocked);
      this.mountainTeleportCooldown = 0;
      this.hasDemension = Boolean(data.hasDemension ?? data.civilization?.hasDemension);
      this.demonGodContractState = normalizeDemonGodContractState(
        data.demonGodContractState ?? data.civilization?.demonGodContractState
      );
      // Merge top-level save fields safely for backward compatibility
      if (typeof data.contractKillCount === 'number' && Number.isFinite(data.contractKillCount)) {
        this.demonGodContractState.contractKillCount = Math.max(
          this.demonGodContractState.contractKillCount ?? 0,
          Math.floor(data.contractKillCount)
        );
      }
      if (
        data.fiveGodsDuelState === 'active' ||
        data.fiveGodsDuelState === 'won' ||
        data.fiveGodsDuelState === 'lost' ||
        data.fiveGodsDuelState === 'doom_ended'
      ) {
        this.demonGodContractState.fiveGodsDuelState = data.fiveGodsDuelState;
      } else if (data.fiveGodsDuelState === 'doom_cutscene') {
        this.demonGodContractState.fiveGodsDuelState = 'doom_ended';
      }
      if (typeof data.globalFearActive === 'boolean') {
        this.demonGodContractState.globalFearActive = data.globalFearActive;
      }
      if (typeof data.fiveGodsDefeatedDay === 'number' && Number.isFinite(data.fiveGodsDefeatedDay)) {
        this.demonGodContractState.fiveGodsDefeatedDay = Math.floor(data.fiveGodsDefeatedDay);
      }
      if (typeof data.worldOutcastCurse === 'boolean') {
        this.demonGodContractState.worldOutcastCurse = data.worldOutcastCurse;
      }
      this.resetContractDuelState();
      if (this.demonGodContractState.fiveGodsDuelState === 'active') {
        this.spawnFiveGodsDuelUnits();
      } else if (this.demonGodContractState.fiveGodsDuelState === 'doom_ended') {
        this.populateDoomFires(this.player.x, this.player.y);
      }
      this.restoreEnergyBlocks = normalizeRestoreEnergyBlocks(
        data.restoreEnergyBlocks ?? data.civilization?.restoreEnergyBlocks
      );
      this.hasRelicDevil = Boolean(data.hasRelicDevil ?? data.civilization?.hasRelicDevil);
      this.ghostDemonId =
        typeof (data.ghostDemonId ?? data.civilization?.ghostDemonId) === 'string'
          ? (data.ghostDemonId ?? data.civilization?.ghostDemonId ?? null)
          : null;
      this.ghostDemon = null;
      this.demonEndingState = normalizeDemonEndingState(
        data.demonEndingState ?? data.civilization?.demonEndingState
      );
      this.demonRealmState = normalizeDemonRealmState(
        data.demonRealmState ?? data.civilization?.demonRealmState
      );
      this.ogreVillageState = normalizeOgreVillageState(
        data.ogreVillageState ?? data.civilization?.ogreVillageState,
        this.world.width,
        this.world.height
      );
      this.ogreUnits = spawnOgreUnits(this.ogreVillageState);
      this.elderDead = Boolean(data.elderDead ?? data.civilization?.elderDead);
      this.ogreAiAccum = 0;
      this.ogreRivalryCooldown = 28;
      resetCauldronCutsceneParticles();
      this.livestockBarns = normalizeBarnAnimalsMap(data.livestockBarns);
      this.ensureStarterLivestockBarn();
      this.resetDemonEndingCutscene();
      this.resetDemonAbductionCutscene();
      if (this.demonEndingState.endingSequenceState === 'ending_dialog') {
        this.demonEndingCutscene.phase = 'ending_dialog';
        this.demonEndingCutscene.aftermathApplied = true;
        this.populateAftermathFires(this.player.x, this.player.y);
      }
      if (this.ghostDemonId && !this.demonEndingState.worldDestroyed) {
        const safe = this.findSafeTeleportSpot(this.player.x + 86, this.player.y - 32);
        this.ghostDemon = {
          id: this.ghostDemonId,
          x: safe.x,
          y: safe.y,
          hp: 520,
          maxHp: 520,
          attacking: false,
          smokeTimer: 0,
          atkCd: 1.8,
          talked: false,
          clueGiven: false,
          active: true,
        };
      }
      this.royalGreetingCooldown = 0;
      this.royalGreetingNpcCooldowns.clear();
      this.guardAngryKingCooldown = 0;
      this.compassCooldown = 0;
      this.slaveBodyguardTarget = null;
      this.slaveBodyguardTargetTimer = 0;
      this.slaveBodyguardAtkCooldowns.clear();
      if (this.centurySkipTimer !== null) {
        window.clearTimeout(this.centurySkipTimer);
        this.centurySkipTimer = null;
      }
      this.centurySkipRunning = false;
      this.centurySkipProgress = 0;
      this.centurySkipSummary = null;
      this.fiveGodLightningBolts = [];
      this.funeralEvent = null;

      this.world = generateWorld(data.seed);
      this.village = data.village && Array.isArray(data.village.villagers) ? data.village : createInitialVillage(this.world);
      normalizeVillageState(this.village);
      ensureFarmerGardens(this.village, this.world, data.day ?? 1, (tx, ty) => this.chunks.markTileDirty(tx, ty));
      ensureVillageCemetery(this.village, this.world);
      this.interiors = new Map();
      if (data.interiors) {
        for (const [k, intr] of Object.entries(data.interiors)) {
          this.interiors.set(k, intr);
        }
      }
      this.family = data.family
        ? {
            ...data.family,
            spouseIds: Array.isArray(data.family.spouseIds)
              ? data.family.spouseIds
              : data.family.spouseId
                ? [data.family.spouseId]
                : [],
            children: Array.isArray(data.family.children) ? data.family.children : [],
          }
        : { spouseId: null, spouseIds: [], marriedDay: null, familyProgress: 0, children: [], pendingChildName: false };
      ensureFamilyLineage(this.family, this.village.villagers, data.day ?? 1, this.playerName);
      this.syncPlayerChildrenState(true);
      this.civilization = normalizeCivilizationState(
        data.civilization,
        this.world.width,
        this.world.height,
        this.village.reputation
      );
      reconcileMissingGraves(this.village, this.world, this.family, this.civilization, data.day ?? 1);
      this.clearCemeteryTerrainObjects(false);
      this.ecosystem = normalizeEcosystemState(
        data.ecosystem,
        this.world.width,
        this.world.height,
        this.world.seed,
        this.world.landmarks
      );
      this.ecosystem.livingWorld = normalizeLivingWorldState(
        data.ecosystem?.livingWorld,
        this.world.width,
        this.world.height,
        this.world.seed
      );
      ensureWorldPopulation(
        this.ecosystem.livingWorld,
        this.village,
        this.civilization,
        this.ecosystem.empire,
        this.world.seed,
        this.ecosystem.elfCiv,
        this.ecosystem.goblinTribes
      );
      this.ecoSimAccum = 0;
      this.activeGoblins = [];
      this.activeElves = [];
      this.elfSpawnAccum = 0;
      this.pendingDarkElfRaidSettlementId = null;
      this.abductedVillagerIds = new Set([
        ...this.ecosystem.captives.filter((c) => !c.rescued && typeof c.villagerId === 'string').map((c) => c.villagerId as string),
        ...(this.ecosystem.elfCiv?.captives
          .filter((c) => (c.status === 'imprisoned' || c.status === 'for_sale') && typeof c.villagerId === 'string')
          .map((c) => c.villagerId as string) ?? []),
      ]);
      this.lavaTick = 0;
      this.goblinSpawnAccum = 0;
      this.mythicCheckAccum = 0;
      this.watchtowerFireAccum = 0;
      this.panicPulseAccum = 0;
      this.luminousStag.active = false;
      this.luminousStag.interacted = false;
      for (let si = 0; si < this.glowingSprites.length; si++) this.glowingSprites[si].active = false;
      this.heroSkillVfx = [];
      this.shieldFlashTimer = 0;
      this.magicCreatureSpawnAccum = 0;
      this.heroNpcAiAccum = 0;
      this.hudSlowCacheDirty = true;
      this.hudSlowCacheTime = -999;
      this.cachedEcoHud = undefined;
      this.cachedCivHud = null;
      this.cachedVillageSummaryHud = null;
      this.cachedDragonAlertHud = null;
      this.cachedPanicAlertHud = null;
      this.minimapDirty = true;
      this.discoveredChunks = new Set(Array.isArray(data.discoveredChunks) ? data.discoveredChunks : []);
      if (data.mapSettings) this.mapSettings = { ...this.mapSettings, ...data.mapSettings };
      this.activeInteriorId = data.activeInteriorId && this.interiors.has(data.activeInteriorId) ? data.activeInteriorId : null;
      this.outdoorPos = data.outdoorPos ?? null;
      this.sleepPrompt = null;
      this.activeCraftingStation = null;
      this.crimeAlertTimer = 0;
      this.interactionMode = 'normal';
      this.movingBuilding = null;
      this.demolishPrompt = null;
      this.invFullNoticeCooldown = 0;
      this.ensureVillageInteriors();
      clearGoblinSettlementTerrain(
        this.world,
        this.ecosystem.goblinTribes,
        TileType.DIRT,
        TileType.STONE_FLOOR,
        TileType.DIRT
      );
      if (this.ecosystem.elfCiv) {
        clearElfSettlementTerrain(this.world, this.ecosystem.elfCiv);
      }
      if (this.ecosystem.empire) {
        clearImperialSettlementTerrain(this.world, this.ecosystem.empire);
      }
      this.rebuildObjectIndex();
      this.chunks.resetWorld(this.world);
      this.regrowObjects.clear();
      this.shakingObjects.clear();
      this.burningObjects.clear();
      this.buildingDamageMap.clear();
      this.unlockedInteriorChests = new Set(Array.isArray(data.unlockedInteriorChests) ? data.unlockedInteriorChests : []);
      if (this.unlockedInteriorChests.size > 0) {
        for (const intr of this.interiors.values()) {
          for (const f of intr.furniture) {
            if (f.chestId && this.unlockedInteriorChests.has(f.chestId)) {
              f.locked = false;
            }
          }
        }
      }
      this.particleCount = 0;
      this.floatingTextCount = 0;
      this.villagersHudDirty = true;
      this.cachedSelectedTileInfo = null;
      this.removedObjectKeys = new Set(data.removedObjectKeys ?? []);
      this.addedObjectMap = new Map();
      this.modifiedTileMap = new Map();
      this.depletedBushMap = new Map();
      this.openedChests = new Set(data.openedChests ?? []);
      this.farmPlots = new Map();
      this.chests = new Map();
      this.markers = Array.isArray(data.markers) ? [...data.markers] : [];
      this.selectedTile = null;
      this.currentTarget = null;
      this.currentAttackTarget = null;
      this.attackCooldown = 0;

      for (const mt of data.modifiedTiles ?? []) {
        const idx = mt.ty * this.world.width + mt.tx;
        if (idx >= 0 && idx < this.world.tiles.length) {
          this.world.tiles[idx] = mt.tile;
          this.modifiedTileMap.set(`${mt.tx},${mt.ty}`, mt.tile);
        }
      }
      for (const key of this.removedObjectKeys) {
        const [tx, ty] = key.split(',').map(Number);
        const objId = this.world.objectGrid[ty * this.world.width + tx];
        if (objId !== -1) {
          removeWorldObject(this.world, objId);
          this.objectById.delete(objId);
        }
      }
      for (const ao of data.addedObjects ?? []) {
        const obj = placeWorldObject(this.world, ao.type, ao.tx, ao.ty, ao.variant, undefined, ao.chestId);
        if (obj) {
          if (ao.hp !== undefined) obj.hp = ao.hp;
          if (ao.isOpen !== undefined) {
            obj.isOpen = ao.isOpen;
            if (obj.type === 'wooden_gate' || obj.type === 'stone_gate') obj.solid = !ao.isOpen;
          }
          if (ao.fuel !== undefined) obj.fuel = ao.fuel;
          this.objectById.set(obj.id, obj);
        }
        this.addedObjectMap.set(`${ao.tx},${ao.ty}`, ao);
      }
      for (const cf of data.campfireFuels ?? []) {
        const objId = this.world.objectGrid[cf.ty * this.world.width + cf.tx];
        const obj = this.objectById.get(objId);
        if (obj && (obj.type === 'campfire' || obj.type === 'large_bonfire')) obj.fuel = cf.fuel;
      }
      for (const db of data.depletedBushes ?? []) {
        const objId = this.world.objectGrid[db.ty * this.world.width + db.tx];
        const obj = this.objectById.get(objId);
        if (obj && (obj.type === 'berry_bush' || obj.type === 'oak_tree') && (data.day ?? 1) < db.regrowDay) {
          obj.hasFruit = false;
          obj.regrowDay = db.regrowDay;
          this.regrowObjects.add(obj);
          this.depletedBushMap.set(`${db.tx},${db.ty}`, db.regrowDay);
        }
      }
      for (const key of this.openedChests) {
        const [tx, ty] = key.split(',').map(Number);
        const objId = this.world.objectGrid[ty * this.world.width + tx];
        const obj = this.objectById.get(objId);
        if (obj && obj.type === 'treasure_chest') obj.opened = true;
      }
      for (const fp of data.farmPlots ?? []) {
        this.farmPlots.set(`${fp.tx},${fp.ty}`, fp);
        const idx = fp.ty * this.world.width + fp.tx;
        this.world.tiles[idx] = fp.watered ? TileType.WATERED_SOIL : TileType.TILLED_SOIL;
        this.chunks.markTileDirty(fp.tx, fp.ty);
      }
      if (data.chests) {
        for (const [cid, slots] of Object.entries(data.chests)) {
          this.chests.set(cid, Array.isArray(slots) ? slots.slice(0, CHEST_SIZE) : new Array(CHEST_SIZE).fill(null));
        }
      }
      for (const bd of data.buildingDamages ?? []) {
        const key = `${bd.tx},${bd.ty}`;
        this.buildingDamageMap.set(key, { ...bd });
        const idx = bd.ty * this.world.width + bd.tx;
        if (idx >= 0 && idx < this.world.objectGrid.length) {
          const objId = this.world.objectGrid[idx];
          const obj = this.objectById.get(objId);
          if (obj) {
            obj.hp = Math.max(1, Math.min(bd.maxHp, bd.hp));
            obj.maxHp = Math.max(obj.maxHp, bd.maxHp);
            if (bd.burningTimer && bd.burningTimer > 0) {
              obj.burningTimer = bd.burningTimer;
              obj.burnDps = 28;
              this.burningObjects.add(obj);
            }
          }
        }
      }

      this.critters = spawnCritters(this.world);
      this.animals = spawnAnimals(this.world);
      // Restore serialized monsters cleanly without duplicating bosses or creatures
      if (Array.isArray(data.monsters) && data.monsters.length > 0) {
        let maxId = 1000;
        this.monsters = data.monsters
          .filter((sm) => sm && MONSTER_DEFS[sm.kind] && sm.hp > 0)
          .map((sm) => {
            if (sm.id >= maxId) maxId = sm.id + 1;
            return {
              id: sm.id,
              kind: sm.kind,
              x: sm.x,
              y: sm.y,
              homeX: sm.homeX,
              homeY: sm.homeY,
              vx: 0,
              vy: 0,
              hp: Math.min(sm.maxHp, sm.hp),
              maxHp: sm.maxHp,
              dir: sm.dir,
              attackCooldown: 0.6,
              hurtTimer: 0,
              aiTimer: 0.8 + Math.random(),
              phase: Math.random() * 6,
              aggro: sm.aggro,
            };
          });
        this.nextMonsterId = Math.max(this.nextMonsterId, maxId);
      } else {
        this.monsters = spawnInitialMonsters(this.world);
      }
      this.npc = createStarterNpc(this.world);
      if (data.npcPos) {
        this.npc.x = data.npcPos.x;
        this.npc.y = data.npcPos.y;
      }

      this.magic = normalizeMagicState(data.magic);
      const maxGhosts = getMaxActiveGhosts(this.magic.level);
      const safeGhosts = normalizeActiveGhosts(data.activeGhosts, maxGhosts);
      this.activeGhosts = hydrateGhostUnits(safeGhosts);
      this.ghostProjectiles = [];

      this.player = this.createInitialPlayer(
        data.playerX ?? this.world.spawnX,
        data.playerY ?? this.world.spawnY,
        data.appearance ?? { ...DEFAULT_APPEARANCE }
      );
      this.player.hp = Math.max(10, Math.min(this.player.maxHp, data.hp ?? 100));
      this.player.stamina = Math.max(0, Math.min(this.player.maxStamina, data.stamina ?? 100));
      this.player.maxMana = Math.max(100, 100 + this.magic.maxManaBonus);
      this.player.mana = Math.max(0, Math.min(this.player.maxMana, data.mana ?? this.player.maxMana));
      this.player.hunger = Math.max(0, Math.min(this.player.maxHunger, data.hunger ?? 100));
      this.player.thirst = Math.max(0, Math.min(this.player.maxThirst, data.thirst ?? 100));
      this.player.coins = Math.max(0, data.coins ?? 60);
      this.player.waterCanCharges = data.waterCanCharges ?? 12;
      if (this.activeInteriorId) {
        this.player.isSwimming = false;
        this.player.inShallowWater = false;
        this.player.isDiving = false;
        this.player.diveTimer = 0;
        this.player.inBoat = false;
      }
      this.initialSpawn =
        data.initialSpawn &&
        Number.isFinite(data.initialSpawn.x) &&
        Number.isFinite(data.initialSpawn.y)
          ? { x: data.initialSpawn.x, y: data.initialSpawn.y }
          : { x: this.world.spawnX, y: this.world.spawnY };
      this.homeVillageSpawn =
        data.homeVillageSpawn &&
        Number.isFinite(data.homeVillageSpawn.x) &&
        Number.isFinite(data.homeVillageSpawn.y)
          ? { x: data.homeVillageSpawn.x, y: data.homeVillageSpawn.y }
          : {
              x: (this.village.centerTx + 0.5) * TILE_SIZE,
              y: (this.village.centerTy + 0.5) * TILE_SIZE,
            };

      this.day = data.day ?? 1;
      this.season = data.season ?? 'Spring';
      this.chunks.setSeason(this.season);
      this.lastScheduleHour = -1;
      this.weather = data.weather ?? 'clear';
      this.minute = data.minute ?? 420;
      this.inventory = new Array(INVENTORY_SIZE).fill(null);
      if (Array.isArray(data.inventory)) {
        data.inventory.slice(0, INVENTORY_SIZE).forEach((s, i) => {
          this.inventory[i] = s && ITEMS[s.item] ? { ...s } : null;
        });
      }
      this.equipment = data.equipment ? { ...emptyEquipment(), ...data.equipment } : emptyEquipment();
      if (!data.equipment) {
        this.equipment = {
          axe: { item: 'wooden_axe', count: 1, durability: ITEMS.wooden_axe.maxDurability },
          pickaxe: { item: 'wooden_pickaxe', count: 1, durability: ITEMS.wooden_pickaxe.maxDurability },
          hoe: { item: 'wooden_hoe', count: 1, durability: ITEMS.wooden_hoe.maxDurability },
          watering_can: { item: 'watering_can', count: 1, durability: 999 },
          fishing_rod: { item: 'fishing_rod', count: 1, durability: ITEMS.fishing_rod.maxDurability },
          weapon: { item: 'wooden_sword', count: 1, durability: ITEMS.wooden_sword.maxDurability },
          armor: null,
        };
      }
      this.timeSpeed = typeof data.timeSpeed === 'number' ? data.timeSpeed : 1;
      this.lowFx = Boolean(data.lowFx);
      this.resize();
      this.player.hasBoat = Boolean(data.hasBoat);
      this.achievements = { ...initialAchievements(), ...(data.achievements ?? {}) };
      this.skills = data.skills ? { ...emptySkills(), ...data.skills } : emptySkills();
      this.quests = { ...initialQuests(), ...(data.quests ?? {}) };
      this.journal = data.journal ? { ...emptyJournal(), ...data.journal } : emptyJournal();
      this.selectedSlot = Math.max(0, Math.min(this.inventory.length - 1, data.selectedSlot ?? 0));
      this.lastWasNight = isNightHour(this.minute);
      this.stalker = null;
      this.chunks.resetWorld(this.world);

      this.centerCameraImmediate();
      this.mode = 'PLAYING';
      sound.playClick();
      this.showToast(`Selamat datang kembali — ${this.worldName} (${this.season}, Hari ${this.day})`);
      this.emitHud();
      return true;
    } catch {
      return false;
    }
  }

  private buildSaveSnapshot(): SaveDataV5 {
    const chestsObj: Record<string, (InventorySlot | null)[]> = {};
    for (const [k, v] of this.chests.entries()) chestsObj[k] = v;
    const campfireFuels: { tx: number; ty: number; fuel: number }[] = [];
    for (const obj of this.chunks.campfireObjects) {
      if (obj.fuel !== undefined) {
        campfireFuels.push({ tx: obj.tx, ty: obj.ty, fuel: obj.fuel });
      }
    }
    for (const added of this.addedObjectMap.values()) {
      const objId = this.world.objectGrid[added.ty * this.world.width + added.tx];
      const obj = objId !== -1 ? this.objectById.get(objId) : undefined;
      if (obj) {
        if (obj.fuel !== undefined) added.fuel = obj.fuel;
        added.hp = obj.hp;
        added.isOpen = obj.isOpen;
      }
    }
    const serializedMonsters = this.monsters
      .filter((m) => m && m.hp > 0)
      .slice(0, 64)
      .map((m) => ({
        id: m.id,
        kind: m.kind,
        x: Math.round(m.x),
        y: Math.round(m.y),
        homeX: Math.round(m.homeX),
        homeY: Math.round(m.homeY),
        hp: Math.round(m.hp),
        maxHp: m.maxHp,
        dir: m.dir,
        aggro: m.aggro,
      }));
    const now = Date.now();
    return {
      version: 5,
      worldName: this.worldName,
      playerName: this.playerName,
      playTimeSeconds: Math.floor(this.playTimeSeconds),
      savedAt: now,
      seed: this.world.seed,
      day: this.day,
      season: this.season,
      weather: this.weather,
      minute: this.minute,
      timeSpeed: this.timeSpeed,
      lowFx: this.lowFx,
      hasBoat: this.player.hasBoat,
      playerX: this.player.x,
      playerY: this.player.y,
      hp: this.player.hp,
      stamina: this.player.stamina,
      mana: this.player.mana,
      maxMana: this.player.maxMana,
      hunger: this.player.hunger,
      thirst: this.player.thirst,
      coins: this.player.coins,
      waterCanCharges: this.player.waterCanCharges,
      appearance: { ...this.player.appearance },
      inventory: this.inventory.map((s) => (s ? { ...s } : null)),
      equipment: { ...this.equipment },
      selectedSlot: this.selectedSlot,
      removedObjectKeys: Array.from(this.removedObjectKeys),
      addedObjects: Array.from(this.addedObjectMap.values()).map((a) => ({ ...a })),
      modifiedTiles: Array.from(this.modifiedTileMap.entries()).map(([k, tile]) => {
        const [tx, ty] = k.split(',').map(Number);
        return { tx, ty, tile };
      }),
      depletedBushes: Array.from(this.depletedBushMap.entries()).map(([k, regrowDay]) => {
        const [tx, ty] = k.split(',').map(Number);
        return { tx, ty, regrowDay };
      }),
      openedChests: Array.from(this.openedChests),
      campfireFuels,
      farmPlots: Array.from(this.farmPlots.values()).map((fp) => ({ ...fp })),
      chests: chestsObj,
      skills: this.skills,
      quests: this.quests,
      achievements: this.achievements,
      journal: this.journal,
      markers: [...this.markers],
      village: this.village,
      interiors: Object.fromEntries(this.interiors.entries()),
      family: this.family,
      civilization: this.civilization,
      ecosystem: this.ecosystem,
      discoveredChunks: Array.from(this.discoveredChunks),
      mapSettings: { ...this.mapSettings },
      activeInteriorId: this.activeInteriorId,
      outdoorPos: this.outdoorPos ? { ...this.outdoorPos } : null,
      magic: normalizeMagicState(this.magic),
      activeGhosts: serializeGhosts(this.activeGhosts),
      monsters: serializedMonsters,
      npcPos: { x: Math.round(this.npc.x), y: Math.round(this.npc.y) },
      initialSpawn: this.initialSpawn ? { x: Math.round(this.initialSpawn.x), y: Math.round(this.initialSpawn.y) } : { x: Math.round(this.world.spawnX), y: Math.round(this.world.spawnY) },
      homeVillageSpawn: this.homeVillageSpawn
        ? { x: Math.round(this.homeVillageSpawn.x), y: Math.round(this.homeVillageSpawn.y) }
        : {
            x: Math.round((this.village.centerTx + 0.5) * TILE_SIZE),
            y: Math.round((this.village.centerTy + 0.5) * TILE_SIZE),
          },
      royalGuards: this.royalGuardUnits
        .filter((rg) => !rg.fromMedal || this.day < (rg.expiresDay ?? this.day + 1))
        .slice(0, 6)
        .map((rg, idx) => ({
          id: rg.id ?? `rg_${idx}_${this.day}`,
          x: Math.round(rg.x),
          y: Math.round(rg.y),
          expiresDay: rg.expiresDay ?? this.day + 1,
          dir: rg.dir,
          fromMedal: Boolean(rg.fromMedal),
        })),
      emperorCycle: this.ecosystem.empire?.emperorCycle
        ? normalizeEmperorCycle(this.ecosystem.empire.emperorCycle, this.day)
        : undefined,
      coalitionId: this.ecosystem.empire?.politics?.coalitionId ?? null,
      hasDemension: this.hasDemension,
      mountainTeleportUnlocked: this.mountainTeleportUnlocked,
      demonGodContractState: normalizeDemonGodContractState(this.demonGodContractState),
      contractKillCount: this.demonGodContractState.contractKillCount ?? 0,
      fiveGodsDuelState: this.demonGodContractState.fiveGodsDuelState ?? 'idle',
      globalFearActive: Boolean(this.demonGodContractState.globalFearActive),
      fiveGodsDefeatedDay: this.demonGodContractState.fiveGodsDefeatedDay ?? null,
      worldOutcastCurse: Boolean(this.demonGodContractState.worldOutcastCurse),
      restoreEnergyBlocks: normalizeRestoreEnergyBlocks(this.restoreEnergyBlocks),
      hasRelicDevil: this.hasRelicDevil,
      ghostDemonId: this.ghostDemon && this.ghostDemon.active ? this.ghostDemon.id : this.ghostDemonId,
      demonEndingState: normalizeDemonEndingState(this.demonEndingState),
      demonRealmState: normalizeDemonRealmState(this.demonRealmState),
      isOgreKing: Boolean(this.ogreVillageState.playerIsKing),
      ogreCoalition: Boolean(this.ogreVillageState.coalitionActive),
      conqueredTerritories: [...this.ogreVillageState.conqueredTerritories],
      ogreVillageState: normalizeOgreVillageState(this.ogreVillageState, this.world.width, this.world.height),
      elderDead: Boolean(this.elderDead),
      buildingDamages: Array.from(this.buildingDamageMap.values()).map((b) => ({ ...b })),
      unlockedInteriorChests: Array.from(this.unlockedInteriorChests),
      livestockBarns: serializeBarnAnimalsMap(this.livestockBarns),
    };
  }

  public async saveGame(opts?: { slotId?: SaveSlotId; manual?: boolean; reason?: string }): Promise<boolean> {
    if (this.mode === 'TITLE' && !opts?.manual) return false;
    if (this.isSaving) {
      this.saveQueued = true;
      return false;
    }
    this.isSaving = true;
    this.saveStatus = 'saving';
    this.saveError = null;
    this.emitHud();

    const slotId = opts?.slotId ?? this.activeSaveSlot;
    try {
      const snap = this.buildSaveSnapshot();
      const tx = Math.max(0, Math.min(this.world.width - 1, Math.floor(this.player.x / TILE_SIZE)));
      const ty = Math.max(0, Math.min(this.world.height - 1, Math.floor(this.player.y / TILE_SIZE)));
      const curBiome = biomeAt(this.world, tx, ty);
      const locLabel = this.activeInteriorId
        ? this.interiors.get(this.activeInteriorId)?.name || 'Inside Building'
        : `${curBiome.replace(/_/g, ' ')} (${tx}, ${ty})`;
      const res = await saveStore.saveSlot(slotId, snap, curBiome, locLabel);
      if (res.ok) {
        this.saveStatus = 'saved';
        this.lastSavedAt = snap.savedAt;
        this.saveError = null;
        if (opts?.manual) {
          sound.playSaveOk();
          this.showToast(`Permainan tersimpan ke Slot ${slotId}!`);
        }
        return true;
      } else {
        this.saveStatus = 'failed';
        this.saveError = res.error || 'Gagal menyimpan permainan.';
        if (opts?.manual) {
          sound.playSaveError();
          this.showToast(`Gagal menyimpan: ${this.saveError}`);
        }
        return false;
      }
    } catch (err) {
      this.saveStatus = 'failed';
      this.saveError = err instanceof Error ? err.message : 'Gagal menyimpan permainan.';
      if (opts?.manual) sound.playSaveError();
      return false;
    } finally {
      this.isSaving = false;
      this.emitHud();
      if (this.saveQueued) {
        this.saveQueued = false;
        void this.saveGame({ reason: 'queued' });
      }
    }
  }

  public setMode(mode: GameMode): void {
    this.mode = mode;
    if (mode !== 'PLAYING') {
      this.keys.clear();
      this.touchVec = { x: 0, y: 0 };
    }
    this.emitHud();
  }

  public setModalOpen(open: boolean): void {
    this.modalOpen = open;
    if (open) {
      this.keys.clear();
      this.touchVec = { x: 0, y: 0 };
      this.touchSprint = false;
    } else {
      this.openChestId = null;
      this.npcDialogue = null;
      this.activeVillagerId = null;
    }
  }

  public setTimeSpeed(speed: number): void {
    this.timeSpeed = Math.max(0.5, Math.min(2, speed));
    this.saveGame();
    this.emitHud();
  }

  public setLowFx(enabled: boolean): void {
    this.lowFx = enabled;
    this.resize();
    this.saveGame();
    this.emitHud();
  }

  public setDebugColliders(enabled: boolean): void {
    this.debugColliders = enabled;
    this.emitHud();
  }

  public setShowPerfOverlay(enabled: boolean): void {
    this.showPerfOverlay = enabled;
    this.emitHud();
  }

  public toggleBoat(): void {
    if (this.activeInteriorId) {
      this.showToast('You cannot launch a boat indoors.');
      return;
    }
    if (!this.player.hasBoat) {
      this.showToast('Craft or buy a Wooden Rowboat first!');
      return;
    }
    const tx = Math.max(0, Math.min(this.world.width - 1, Math.floor(this.player.x / TILE_SIZE)));
    const ty = Math.max(0, Math.min(this.world.height - 1, Math.floor(this.player.y / TILE_SIZE)));
    const tile = this.world.tiles[ty * this.world.width + tx];
    if (!this.player.inBoat && !isWaterTile(tile)) {
      this.showToast('Enter water to launch your boat.');
      return;
    }
    this.player.inBoat = !this.player.inBoat;
    this.player.isDiving = false;
    this.player.diveTimer = 0;
    sound.playSplash();
    this.showToast(this.player.inBoat ? 'Launched Wooden Rowboat!' : 'Stowed boat.');
    this.emitHud();
  }

  public triggerDive(): void {
    if (this.mode !== 'PLAYING' || this.activeInteriorId) return;
    const tx = Math.max(0, Math.min(this.world.width - 1, Math.floor(this.player.x / TILE_SIZE)));
    const ty = Math.max(0, Math.min(this.world.height - 1, Math.floor(this.player.y / TILE_SIZE)));
    const tile = this.world.tiles[ty * this.world.width + tx];
    if (tile !== TileType.DEEP_WATER) {
      this.showToast('Swim into deep water to dive.');
      return;
    }
    if (this.player.inBoat) {
      this.player.inBoat = false;
    }
    if (this.player.isDiving) {
      this.player.isDiving = false;
      this.player.diveTimer = 0;
      this.activityBar = null;
      this.emitHud();
      return;
    }
    if (this.player.oxygen < 22) {
      this.showToast('Low oxygen! Catch your breath first.');
      return;
    }
    this.player.isDiving = true;
    this.player.diveTimer = 2.6;
    sound.playDive();
    this.spawnParticles(this.player.x, this.player.y - 4, '#a6e3ff', 10, 48);
    this.emitHud();
  }

  // ---- SAFE TRADE CONFIRMATION SYSTEM ----
  private isItemImportantOrRare(itemId: ItemId): { rare: boolean; extraConfirm: boolean; reasons: string[] } {
    const def = ITEMS[itemId];
    const reasons: string[] = [];
    let rare = false;
    let extraConfirm = false;
    if (!def) return { rare, extraConfirm, reasons };
    if (def.rarity === 'rare' || def.rarity === 'epic') {
      rare = true;
      extraConfirm = true;
      reasons.push(`Item berstatus ${def.rarity.toUpperCase()} (langka).`);
    }
    if (def.toolKind) {
      extraConfirm = true;
      reasons.push('Ini adalah alat / senjata / armor yang dapat dipakai.');
    }
    if (itemId === 'rowboat_kit' || itemId === 'shadow_charm') {
      extraConfirm = true;
      reasons.push('Item penting untuk eksplorasi atau pertahanan.');
    }
    // Check if an identical tool is currently equipped
    if (def.toolKind) {
      const eqKey: keyof EquipmentState = def.toolKind === 'sword' ? 'weapon' : def.toolKind;
      if (this.equipment[eqKey]?.item === itemId) {
        extraConfirm = true;
        reasons.push('Tipe equipment ini sedang digunakan karakter.');
      }
    }
    return { rare, extraConfirm, reasons };
  }

  public requestBuyFromVillager(itemId: ItemId, qty = 1): void {
    if (this.tradeProcessing) return;
    if (this.village.reputation < -25) {
      this.showToast('Desa melarang perdagangan! Donasi atau beri hadiah untuk memulihkan reputasi.');
      return;
    }
    const v = this.village.villagers.find((x) => x.id === this.activeVillagerId);
    if (!v) return;
    const entry = v.shopStock.find((s) => s.item === itemId);
    if (!entry || entry.count <= 0) {
      this.showToast('Stok habis — cek lagi nanti.');
      return;
    }
    const { price } = getDynamicPrice(entry, this.village);
    const maxQty = Math.max(1, Math.min(entry.count, 99));
    const q = Math.max(1, Math.min(maxQty, Math.floor(qty)));
    const total = price * q;
    const err =
      this.player.coins < total
        ? 'Gold tidak mencukupi.'
        : this.getAvailableSpace(itemId) < q
          ? 'Ruang inventory tidak cukup.'
          : undefined;
    this.pendingTrade = {
      id: `trade_${this.tradeSeq++}`,
      kind: 'buy_villager',
      itemId,
      quantity: q,
      maxQuantity: maxQty,
      unitPrice: price,
      totalPrice: total,
      currentGold: this.player.coins,
      resultingGold: this.player.coins - total,
      villagerId: v.id,
      merchantName: `${v.name} (${v.profession})`,
      stockAvailable: entry.count,
      isRareOrImportant: false,
      requiresExtraConfirm: false,
      warningReasons: [],
      status: 'pending',
      errorMessage: err,
    };
    sound.playClick();
    this.emitHud();
  }

  public buyFromVillager(itemId: ItemId): void {
    // Always route through confirmation modal!
    this.requestBuyFromVillager(itemId, 1);
  }

  public donateMaterialToVillage(itemId: ItemId, count = 2): void {
    const have = this.countItem(itemId);
    if (have <= 0) {
      this.showToast(`No ${ITEMS[itemId].name} to donate.`);
      return;
    }
    const give = Math.min(have, count);
    if (!donateToVillage(this.village, itemId, give)) return;
    this.consumeItem(itemId, give);
    this.journal.donatedMaterials += 1;
    this.advanceQuest('donate', undefined, 1);
    const reward = give * Math.max(2, Math.round(ITEMS[itemId].sellPrice * 0.6));
    this.player.coins += reward;
    sound.playCoin();
    this.showToast(`Donated ${give}× ${ITEMS[itemId].name}! Village thanked you (+${reward}g)`);
    this.saveGame();
    this.emitHud();
  }

  public setAppearance(appearance: PlayerAppearance): void {
    this.player.appearance = { ...appearance };
    this.saveGame();
    this.emitHud();
  }

  public toggleMute(): void {
    sound.toggleMute();
    this.emitHud();
  }

  public setSelectedSlot(idx: number): void {
    if (!Number.isInteger(idx) || idx < 0 || idx >= this.inventory.length) {
      console.warn(`[Hotbar] Selected slot index out of bounds: ${idx} (valid: 0..${this.inventory.length - 1})`);
      return;
    }
    sound.unlock();
    sound.playClick();
    this.selectedSlot = idx;
    this.emitHud();
  }

  public setTouchVector(x: number, y: number): void {
    const DEADZONE = 0.16;
    const mag = Math.hypot(x, y);
    if (mag < DEADZONE) {
      this.touchVec.x = 0;
      this.touchVec.y = 0;
      return;
    }
    const scaled = Math.min(1, (mag - DEADZONE) / (1 - DEADZONE));
    this.touchVec.x = (x / mag) * scaled;
    this.touchVec.y = (y / mag) * scaled;
  }

  public setTouchSprint(active: boolean): void {
    this.touchSprint = active;
  }

  // ---- INVENTORY OPERATIONS ----
  public moveOrMergeSlot(fromIdx: number, toIdx: number): void {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= INVENTORY_SIZE || toIdx >= INVENTORY_SIZE) return;
    const src = this.inventory[fromIdx];
    const dst = this.inventory[toIdx];
    if (!src) return;
    if (!dst) {
      this.inventory[toIdx] = src;
      this.inventory[fromIdx] = null;
    } else if (dst.item === src.item && ITEMS[src.item].maxStack > 1) {
      const space = ITEMS[src.item].maxStack - dst.count;
      const take = Math.min(space, src.count);
      dst.count += take;
      src.count -= take;
      if (src.count <= 0) this.inventory[fromIdx] = null;
    } else {
      this.inventory[toIdx] = src;
      this.inventory[fromIdx] = dst;
    }
    sound.playClick();
    this.emitHud();
  }

  public splitSlot(index: number): void {
    const slot = this.inventory[index];
    if (!slot || slot.count < 2) return;
    const emptyIdx = this.inventory.findIndex((s) => s === null);
    if (emptyIdx === -1) {
      this.showToast('No empty slot to split into');
      return;
    }
    const half = Math.floor(slot.count / 2);
    slot.count -= half;
    this.inventory[emptyIdx] = { item: slot.item, count: half };
    sound.playClick();
    this.emitHud();
  }

  public dropSlot(index: number): void {
    const slot = this.inventory[index];
    if (!slot) return;
    const { dx, dy } = this.dirOffset();
    this.spawnDrop(slot.item, slot.count, this.player.x + dx * 28, this.player.y + dy * 28, 1.8);
    this.inventory[index] = null;
    sound.playClick();
    this.showToast(`Dropped ${ITEMS[slot.item].name}`);
    this.emitHud();
  }

  public sortInventory(): void {
    const filled = this.inventory.filter((s): s is InventorySlot => s !== null);
    filled.sort((a, b) => {
      const catA = ITEMS[a.item].category;
      const catB = ITEMS[b.item].category;
      if (catA !== catB) return catA.localeCompare(catB);
      return ITEMS[a.item].name.localeCompare(ITEMS[b.item].name);
    });
    this.inventory = new Array(INVENTORY_SIZE).fill(null);
    filled.forEach((s, i) => {
      this.inventory[i] = s;
    });
    sound.playClick();
    this.emitHud();
  }

  public transferToChest(invIdx: number): void {
    if (!this.openChestId) return;
    const slot = this.inventory[invIdx];
    if (!slot) return;
    let chest = this.chests.get(this.openChestId);
    if (!chest) {
      chest = new Array(CHEST_SIZE).fill(null);
      this.chests.set(this.openChestId, chest);
    }
    const empty = chest.findIndex((s) => s === null);
    const same = chest.findIndex((s) => s && s.item === slot.item && s.count < ITEMS[slot.item].maxStack);
    if (same !== -1) {
      const target = chest[same]!;
      const take = Math.min(ITEMS[slot.item].maxStack - target.count, slot.count);
      target.count += take;
      slot.count -= take;
      if (slot.count <= 0) this.inventory[invIdx] = null;
    } else if (empty !== -1) {
      chest[empty] = slot;
      this.inventory[invIdx] = null;
    } else {
      this.showToast('Chest is full');
      return;
    }
    sound.playClick();
    this.saveGame();
    this.emitHud();
  }

  public transferFromChest(chestIdx: number): void {
    if (!this.openChestId) return;
    const chest = this.chests.get(this.openChestId);
    if (!chest || !chest[chestIdx]) return;
    const slot = chest[chestIdx]!;
    const added = this.addItem(slot.item, slot.count, true, slot.durability);
    if (added > 0) {
      slot.count -= added;
      if (slot.count <= 0) chest[chestIdx] = null;
      if (this.openChestIsVillage) {
        this.checkTheftWitness();
      }
      sound.playClick();
      this.saveGame();
      this.emitHud();
    }
  }

  public equipFromSlot(index: number): void {
    const slot = this.inventory[index];
    if (!slot) return;
    const def = ITEMS[slot.item];
    if (!def.toolKind) return;
    const key: keyof EquipmentState = def.toolKind === 'sword' ? 'weapon' : def.toolKind;
    const prev = this.equipment[key];
    this.equipment[key] = { ...slot, durability: slot.durability ?? def.maxDurability };
    this.inventory[index] = prev;
    sound.playClick();
    this.showToast(`Equipped ${def.name}`);
    this.saveGame();
    this.emitHud();
  }

  public unequip(key: keyof EquipmentState): void {
    const eq = this.equipment[key];
    if (!eq) return;
    const empty = this.inventory.findIndex((s) => s === null);
    if (empty === -1) {
      this.showToast('Inventory is full');
      return;
    }
    this.inventory[empty] = eq;
    this.equipment[key] = null;
    sound.playClick();
    this.emitHud();
  }

  public requestSellSlot(index: number, qty?: number): void {
    if (this.tradeProcessing) return;
    if (this.demonGodContractState.globalFearActive) {
      this.showToast('Pedagang ketakutan oleh auramu dan menutup transaksi!');
      return;
    }
    const slot = this.inventory[index];
    if (!slot || slot.count <= 0) return;
    const def = ITEMS[slot.item];
    const q = Math.max(1, Math.min(slot.count, Math.floor(qty ?? slot.count)));
    const total = def.sellPrice * q;
    const check = this.isItemImportantOrRare(slot.item);
    this.pendingTrade = {
      id: `trade_${this.tradeSeq++}`,
      kind: 'sell_slot',
      itemId: slot.item,
      quantity: q,
      maxQuantity: slot.count,
      unitPrice: def.sellPrice,
      totalPrice: total,
      currentGold: this.player.coins,
      resultingGold: this.player.coins + total,
      inventorySlotIdx: index,
      remainingItemCount: slot.count - q,
      merchantName: this.activeVillagerId
        ? this.village.villagers.find((v) => v.id === this.activeVillagerId)?.name ?? 'Merchant'
        : 'Rowan Shop',
      isRareOrImportant: check.rare,
      requiresExtraConfirm: check.extraConfirm,
      warningReasons: check.reasons,
      status: 'pending',
    };
    sound.playClick();
    this.emitHud();
  }

  public sellSlot(index: number): void {
    this.requestSellSlot(index);
  }

  public requestBuyShopItem(itemId: ItemId, qty = 1): void {
    if (this.tradeProcessing) return;
    if (this.demonGodContractState.globalFearActive) {
      this.showToast('Pedagang ketakutan oleh auramu dan menolak berdagang!');
      return;
    }
    const def = ITEMS[itemId];
    if (!def) return;
    const price = def.buyPrice ?? def.sellPrice * 2;
    const maxQty = Math.max(1, Math.min(def.maxStack > 1 ? 99 : 5, 99));
    const q = Math.max(1, Math.min(maxQty, Math.floor(qty)));
    const total = price * q;
    const err =
      this.player.coins < total
        ? 'Gold tidak mencukupi.'
        : this.getAvailableSpace(itemId) < q
          ? 'Ruang inventory tidak cukup.'
          : undefined;
    this.pendingTrade = {
      id: `trade_${this.tradeSeq++}`,
      kind: 'buy_shop',
      itemId,
      quantity: q,
      maxQuantity: maxQty,
      unitPrice: price,
      totalPrice: total,
      currentGold: this.player.coins,
      resultingGold: this.player.coins - total,
      merchantName: 'Elder Rowan Shop',
      isRareOrImportant: false,
      requiresExtraConfirm: false,
      warningReasons: [],
      status: 'pending',
      errorMessage: err,
    };
    sound.playClick();
    this.emitHud();
  }

  public buyShopItem(itemId: ItemId): void {
    this.requestBuyShopItem(itemId, 1);
  }

  public setPendingTradeQty(qty: number): void {
    if (!this.pendingTrade || this.tradeProcessing) return;
    const t = this.pendingTrade;
    const clamped = Math.max(1, Math.min(t.maxQuantity, Math.floor(qty)));
    const total = t.unitPrice * clamped;
    const isBuy = t.kind !== 'sell_slot' && t.kind !== 'sell_world_npc';
    let err: string | undefined = undefined;
    if (isBuy) {
      if (this.player.coins < total) err = 'Gold tidak mencukupi.';
      else if (this.getAvailableSpace(t.itemId) < clamped) err = 'Ruang inventory tidak cukup.';
      else if (t.stockAvailable !== undefined && clamped > t.stockAvailable) err = 'Stok tidak mencukupi.';
    }
    this.pendingTrade = {
      ...t,
      quantity: clamped,
      totalPrice: total,
      currentGold: this.player.coins,
      resultingGold: isBuy ? this.player.coins - total : this.player.coins + total,
      remainingItemCount: !isBuy && t.inventorySlotIdx !== undefined
        ? Math.max(0, (this.inventory[t.inventorySlotIdx]?.count ?? 0) - clamped)
        : t.remainingItemCount,
      errorMessage: err,
    };
    this.emitHud();
  }

  public cancelPendingTrade(): void {
    if (this.tradeProcessing) return;
    if (this.pendingTrade) {
      this.pendingTrade = null;
      sound.playCancel();
      this.showToast('Transaksi dibatalkan — tidak ada perubahan.');
      this.emitHud();
    }
  }

  public async confirmPendingTrade(): Promise<boolean> {
    if (this.tradeProcessing || !this.pendingTrade || this.pendingTrade.status !== 'pending') {
      return false;
    }
    this.tradeProcessing = true;
    const t = { ...this.pendingTrade };
    this.emitHud();

    // Atomic rollback snapshots
    const prevCoins = this.player.coins;
    const prevInv = this.inventory.map((s) => (s ? { ...s } : null));
    const prevVillageGold = this.village.gold;
    const prevTrades = this.journal.tradesCompleted;
    const prevHasBoat = this.player.hasBoat;
    let prevVillagerGold: number | null = null;
    let prevVillagerTrust: number | null = null;
    let prevStockCount: number | null = null;
    let prevTribeFood: number | null = null;
    let prevTribeRel: number | null = null;
    let prevWorldNpcGold: number | null = null;
    let prevWorldNpcStock: number | null = null;
    let prevWorldNpcFriend: number | null = null;

    try {
      const def = ITEMS[t.itemId];
      if (!def || t.quantity <= 0) {
        throw new Error('Item atau jumlah transaksi tidak valid.');
      }

      if (t.kind === 'buy_villager') {
        if (this.village.reputation < -25) throw new Error('Perdagangan desa sedang diblokir.');
        const v = this.village.villagers.find((x) => x.id === t.villagerId);
        if (!v) throw new Error('Pedagang tidak lagi tersedia.');
        const entry = v.shopStock.find((s) => s.item === t.itemId);
        if (!entry || entry.count < t.quantity) throw new Error('Stok barang tidak mencukupi.');
        const { price } = getDynamicPrice(entry, this.village);
        const total = price * t.quantity;
        if (this.player.coins < total) throw new Error('Gold tidak mencukupi.');
        if (this.getAvailableSpace(t.itemId) < t.quantity) throw new Error('Ruang inventory penuh.');

        prevVillagerGold = v.gold;
        prevVillagerTrust = v.trust;
        prevStockCount = entry.count;

        const added = this.addItem(t.itemId, t.quantity, false, def.maxDurability);
        if (added !== t.quantity) {
          this.inventory = prevInv;
          throw new Error('Ruang inventory tidak cukup.');
        }
        this.player.coins -= total;
        v.gold += total;
        v.trust = Math.min(100, v.trust + 4);
        entry.count -= t.quantity;
        this.village.gold += Math.round(total * 0.4);
        this.journal.tradesCompleted += 1;
        if (t.itemId === 'rowboat_kit') {
          this.player.hasBoat = true;
          this.unlockAchievement('boat_builder');
        }
        if (this.journal.tradesCompleted >= 5) this.unlockAchievement('trader');
        sound.playCoin();
        this.showToast(`Berhasil membeli ${t.quantity}× ${def.name} (-${total}g)`);
      } else if (t.kind === 'buy_shop') {
        const price = def.buyPrice ?? def.sellPrice * 2;
        const total = price * t.quantity;
        if (this.player.coins < total) throw new Error('Gold tidak mencukupi.');
        if (this.getAvailableSpace(t.itemId) < t.quantity) throw new Error('Ruang inventory penuh.');

        const added = this.addItem(t.itemId, t.quantity, false, def.maxDurability);
        if (added !== t.quantity) {
          this.inventory = prevInv;
          throw new Error('Ruang inventory tidak cukup.');
        }
        this.player.coins -= total;
        this.journal.tradesCompleted += 1;
        if (t.itemId === 'rowboat_kit') {
          this.player.hasBoat = true;
          this.unlockAchievement('boat_builder');
        }
        sound.playCoin();
        this.showToast(`Berhasil membeli ${t.quantity}× ${def.name} (-${total}g)`);
      } else if (t.kind === 'sell_slot') {
        const idx = t.inventorySlotIdx;
        if (idx === undefined || idx < 0 || idx >= this.inventory.length) {
          throw new Error('Slot inventory tidak valid.');
        }
        const slot = this.inventory[idx];
        if (!slot || slot.item !== t.itemId || slot.count < t.quantity) {
          throw new Error('Barang tidak lagi ada atau jumlah tidak mencukupi.');
        }
        const total = def.sellPrice * t.quantity;
        this.player.coins += total;
        slot.count -= t.quantity;
        if (slot.count <= 0) this.inventory[idx] = null;
        this.journal.tradesCompleted += 1;
        sound.playCoin();
        this.showToast(`Berhasil menjual ${t.quantity}× ${def.name} (+${total}g)`);
      } else if (t.kind === 'buy_goblin') {
        const tribe = this.ecosystem.goblinTribes.find((tr) => tr.id === t.tribeId);
        if (!tribe) throw new Error('Suku goblin tidak ditemukan.');
        if (tribe.disposition === 'aggressive') throw new Error('Suku goblin masih bermusuhan!');
        const total = t.unitPrice * t.quantity;
        if (this.player.coins < total) throw new Error('Gold tidak mencukupi.');
        if (this.getAvailableSpace('iron_ore') < 3) throw new Error('Ruang inventory penuh.');

        prevTribeFood = tribe.food;
        prevTribeRel = tribe.relationScore;
        const added = this.addItem('iron_ore', 3, false);
        if (added < 3) {
          this.inventory = prevInv;
          throw new Error('Ruang inventory tidak cukup.');
        }
        this.player.coins -= total;
        tribe.food += 6;
        adjustGoblinTribeRelation(tribe, 5);
        sound.playCoin();
        this.showToast(`Barter berhasil dengan ${tribe.name}: +3 Iron Ore (-${total}g)!`);
      } else if (t.kind === 'buy_world_npc' && t.worldNpcId) {
        const wPop = this.ecosystem.livingWorld?.worldPopulation;
        const npc = wPop?.npcs.find((n) => n.id === t.worldNpcId);
        if (!npc) throw new Error('Pedagang tidak ditemukan.');
        ensureNpcShopAndMemory(npc, this.day);
        const entry = npc.shopStock?.find((s) => s.item === t.itemId);
        if (!entry || entry.count < t.quantity) throw new Error('Stok barang tidak mencukupi.');
        const total = t.unitPrice * t.quantity;
        if (this.player.coins < total) throw new Error('Gold tidak mencukupi.');
        if (this.getAvailableSpace(t.itemId) < t.quantity) throw new Error('Ruang inventory penuh.');

        prevWorldNpcGold = npc.gold;
        prevWorldNpcStock = entry.count;
        prevWorldNpcFriend = npc.friendship ?? 0;
        const added = this.addItem(t.itemId, t.quantity, false);
        if (added < t.quantity) {
          this.inventory = prevInv;
          throw new Error('Ruang inventory tidak cukup.');
        }
        this.player.coins -= total;
        npc.gold += total;
        entry.count -= t.quantity;
        npc.friendship = Math.min(100, (npc.friendship ?? 0) + 3);
        if (npc.memory) {
          npc.memory.tradesDone += 1;
          npc.memory.lastAction = `Menjual ${t.quantity}× ${def.name} kepada pemain`;
        }
        this.journal.tradesCompleted += 1;
        sound.playCoin();
        this.showToast(`Membeli ${t.quantity}× ${def.name} dari ${npc.name} (-${total}g)!`);
      } else if (t.kind === 'sell_world_npc' && t.worldNpcId) {
        const wPop = this.ecosystem.livingWorld?.worldPopulation;
        const npc = wPop?.npcs.find((n) => n.id === t.worldNpcId);
        if (!npc) throw new Error('Pedagang tidak ditemukan.');
        const idx = t.inventorySlotIdx;
        if (idx === undefined) throw new Error('Slot inventory tidak valid.');
        const slot = this.inventory[idx];
        if (!slot || slot.item !== t.itemId || slot.count < t.quantity) {
          throw new Error('Item sudah berubah.');
        }
        const total = t.unitPrice * t.quantity;
        prevWorldNpcGold = npc.gold;
        prevWorldNpcFriend = npc.friendship ?? 0;
        this.player.coins += total;
        slot.count -= t.quantity;
        if (slot.count <= 0) this.inventory[idx] = null;
        npc.gold = Math.max(0, npc.gold - total);
        npc.friendship = Math.min(100, (npc.friendship ?? 0) + 2);
        if (npc.memory) {
          npc.memory.tradesDone += 1;
          npc.memory.lastAction = `Membeli ${t.quantity}× ${def.name} dari pemain`;
        }
        this.journal.tradesCompleted += 1;
        sound.playCoin();
        this.showToast(`Menjual ${t.quantity}× ${def.name} ke ${npc.name} (+${total}g)!`);
      }

      // Persist immediately and verify save succeeded!
      const savedOk = await this.saveGame({ reason: 'trade_confirmed' });
      if (!savedOk) {
        this.showToast('Transaksi selesai, namun penyimpanan gagal! Silakan simpan manual dari menu Save.');
        sound.playSaveError();
      }
      this.pendingTrade = null;
      return true;
    } catch (err) {
      // Full atomic rollback on failure!
      this.player.coins = prevCoins;
      this.inventory = prevInv;
      this.village.gold = prevVillageGold;
      this.journal.tradesCompleted = prevTrades;
      this.player.hasBoat = prevHasBoat;
      if (t.kind === 'buy_villager' && t.villagerId) {
        const v = this.village.villagers.find((x) => x.id === t.villagerId);
        if (v) {
          if (prevVillagerGold !== null) v.gold = prevVillagerGold;
          if (prevVillagerTrust !== null) v.trust = prevVillagerTrust;
          const entry = v.shopStock.find((s) => s.item === t.itemId);
          if (entry && prevStockCount !== null) entry.count = prevStockCount;
        }
      }
      if (t.kind === 'buy_goblin' && t.tribeId) {
        const tribe = this.ecosystem.goblinTribes.find((tr) => tr.id === t.tribeId);
        if (tribe) {
          if (prevTribeFood !== null) tribe.food = prevTribeFood;
          if (prevTribeRel !== null) tribe.relationScore = prevTribeRel;
        }
      }
      if ((t.kind === 'buy_world_npc' || t.kind === 'sell_world_npc') && t.worldNpcId) {
        const npc = this.ecosystem.livingWorld?.worldPopulation?.npcs.find((n) => n.id === t.worldNpcId);
        if (npc) {
          if (prevWorldNpcGold !== null) npc.gold = prevWorldNpcGold;
          if (prevWorldNpcFriend !== null) npc.friendship = prevWorldNpcFriend;
          const entry = npc.shopStock?.find((s) => s.item === t.itemId);
          if (entry && prevWorldNpcStock !== null) entry.count = prevWorldNpcStock;
        }
      }
      const msg = err instanceof Error ? err.message : 'Transaksi gagal.';
      sound.playSaveError();
      this.pendingTrade = { ...t, status: 'failed', errorMessage: msg };
      this.showToast(`Transaksi gagal: ${msg}`);
      return false;
    } finally {
      this.tradeProcessing = false;
      this.emitHud();
    }
  }

  public useSlot(index: number): boolean {
    if (!Number.isInteger(index) || index < 0 || index >= this.inventory.length) {
      console.warn(`[Hotbar] Use slot index out of bounds: ${index} (valid: 0..${this.inventory.length - 1})`);
      return false;
    }
    const slot = this.inventory[index];
    if (!slot) return false;
    const def = ITEMS[slot.item];

    // Boat unlock item
    if (slot.item === 'rowboat_kit') {
      this.player.hasBoat = true;
      this.removeItemAt(index, 1);
      this.unlockAchievement('boat_builder');
      sound.playSplash();
      this.showBanner('rare', 'Wooden Rowboat Ready!', 'Use the Boat button in water to glide fast without stamina drain.');
      this.saveGame();
      this.emitHud();
      return true;
    }

    // Shadow Lure Charm distracts The Stalker!
    if (slot.item === 'shadow_charm') {
      this.removeItemAt(index, 1);
      const tx = this.player.x + this.dirOffset().dx * 150;
      const ty = this.player.y + this.dirOffset().dy * 150;
      if (this.stalker && this.stalker.active) {
        this.stalker.behavior = 'distracted';
        this.stalker.distractX = tx;
        this.stalker.distractY = ty;
        this.stalker.distractTimer = 11;
        this.showToast('The Stalker is drawn toward your Shadow Lure!');
      } else {
        this.showToast('The charm pulses softly... nothing answers yet.');
      }
      sound.playStalkerWhisper();
      this.spawnParticles(tx, ty, '#b88cff', 14, 70);
      this.emitHud();
      return true;
    }

    // Equip tools, weapons & armor
    if (def.toolKind) {
      this.equipFromSlot(index);
      return true;
    }

    // --- Black Market Tactical, Potion, Document & Mystery Items ---
    const slotItem = slot.item;
    if (slotItem === 'smoke_bomb') {
      this.removeItemAt(index, 1);
      this.smokeStealthTimer = Math.max(this.smokeStealthTimer, 10);
      for (let i = 0; i < this.monsters.length; i++) {
        const m = this.monsters[i];
        if (Math.hypot(m.x - this.player.x, m.y - this.player.y) < 180) {
          m.aggro = false;
        }
      }
      if (this.stalker?.active && Math.hypot(this.stalker.x - this.player.x, this.stalker.y - this.player.y) < 220) {
        this.stalker.behavior = 'distracted';
        this.stalker.distractTimer = Math.max(this.stalker.distractTimer, 6);
      }
      for (let i = 0; i < this.village.villagers.length; i++) {
        const v = this.village.villagers[i];
        if (v.profession === 'guard' && Math.hypot(v.x - this.player.x, v.y - this.player.y) < 170) {
          v.angryTimer = 0;
        }
      }
      sound.playForage();
      this.spawnParticles(this.player.x, this.player.y - 10, '#cfd8e3', 24, 95);
      this.spawnFloatingText(this.player.x, this.player.y - 36, 'STEALTH 10s', '#dce9f7');
      this.showToast('Bom asap meledak! Kamu tersembunyi dari musuh & penjaga selama 10 detik.');
      this.emitHud();
      return true;
    }

    if (slotItem === 'shadow_tonic') {
      this.removeItemAt(index, 1);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 70);
      this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + 85);
      this.player.mana = Math.min(this.player.maxMana, this.player.mana + 65);
      this.speedBuffTimer = Math.max(this.speedBuffTimer, 20);
      this.attackBuffTimer = Math.max(this.attackBuffTimer, 20);
      sound.playEat();
      this.spawnParticles(this.player.x, this.player.y - 14, '#c084ff', 18, 78);
      this.spawnFloatingText(this.player.x, this.player.y - 38, 'SHADOW SURGE!', '#d8b4fe');
      this.showToast('Shadow Tonic aktif! HP/MP/ST pulih + Kecepatan & Serangan +20 dtk.');
      this.emitHud();
      return true;
    }

    if (slotItem === 'black_lotus_elixir') {
      this.removeItemAt(index, 1);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + (def.healHp ?? 90));
      this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + (def.healStamina ?? 100));
      this.player.hunger = Math.min(this.player.maxHunger, this.player.hunger + (def.healHunger ?? 20));
      this.player.mana = Math.min(this.player.maxMana, this.player.mana + 50);
      this.speedBuffTimer = Math.max(this.speedBuffTimer, 12);
      sound.playEat();
      this.spawnParticles(this.player.x, this.player.y - 14, '#7de8ff', 16, 72);
      this.spawnFloatingText(this.player.x, this.player.y - 36, 'Black Lotus!', '#9cf2ff');
      this.showToast('Black Lotus Elixir diminum! Vitalitas & fokus pulih besar.');
      this.emitHud();
      return true;
    }

    if (slotItem === 'hunter_snare') {
      const off = this.dirOffset();
      const tx = this.player.x + off.dx * TILE_SIZE;
      const ty = this.player.y + off.dy * TILE_SIZE;
      if (this.activeTraps.length >= 12) this.activeTraps.shift();
      this.activeTraps.push({ x: tx, y: ty, timer: 90 });
      this.removeItemAt(index, 1);
      sound.playMine();
      this.spawnParticles(tx, ty, '#c2935e', 10, 48);
      this.spawnFloatingText(tx, ty - 22, 'Trap Armed', '#ffe099');
      this.showToast('Perangkap berburu terpasang! Monster/satwa yang melintas akan terjerat.');
      this.emitHud();
      return true;
    }

    if (slotItem === 'mystery_curio') {
      this.removeItemAt(index, 1);
      this.checkIllegalItemUseNearGuards(def.name, 1);
      const roll = Math.random();
      sound.playAchievement();
      this.spawnParticles(this.player.x, this.player.y - 14, '#f4c65b', 22, 85);
      if (roll < 0.28) {
        const gold = 80 + Math.floor(Math.random() * 140);
        this.player.coins += gold;
        this.spawnFloatingText(this.player.x, this.player.y - 38, `+${gold}g!`, '#ffd666');
        this.showToast(`Kotak Misterius berisi koin kuno! +${gold}g.`);
      } else if (roll < 0.52) {
        const bonusPool: ItemId[] = ['shadow_tonic', 'smoke_bomb', 'pearl', 'crystal', 'hunter_snare', 'healing_potion'];
        const prize = bonusPool[Math.floor(Math.random() * bonusPool.length)];
        this.addItem(prize, 1, false);
        this.spawnFloatingText(this.player.x, this.player.y - 38, ITEMS[prize].name, '#8ef5ff');
        this.showToast(`Kotak Misterius membuka harta: ${ITEMS[prize].name}!`);
      } else if (roll < 0.78) {
        this.attackBuffTimer = Math.max(this.attackBuffTimer, 30);
        this.speedBuffTimer = Math.max(this.speedBuffTimer, 30);
        this.player.mana = this.player.maxMana;
        this.spawnFloatingText(this.player.x, this.player.y - 38, 'Arcane Blessing!', '#c084ff');
        this.showToast('Aura misterius menyelimutimu! Serangan & kecepatan naik 30 dtk.');
      } else {
        this.smokeStealthTimer = Math.max(this.smokeStealthTimer, 8);
        this.player.stamina = Math.max(10, this.player.stamina - 15);
        this.spawnParticles(this.player.x, this.player.y - 12, '#7d4cb8', 24, 90);
        this.spawnFloatingText(this.player.x, this.player.y - 38, 'Shadow Mist!', '#c799ff');
        this.showToast('Kabut gelap meledak! Sedikit menguras stamina, tapi kamu menghilang 8 dtk.');
      }
      this.emitHud();
      return true;
    }

    if (slotItem === 'secret_intel_scroll') {
      const bm = this.ensureBlackMarket();
      const hidden = bm.sites.find((s) => !s.discovered);
      this.removeItemAt(index, 1);
      this.checkIllegalItemUseNearGuards(def.name, 1);
      if (hidden) {
        hidden.discovered = true;
        hidden.unlocked = true;
        hidden.merchant.met = true;
        this.pinWorldLocation(hidden.mapTx, hidden.mapTy, hidden.name, '#c77dff');
        this.showBanner('rare', 'Lokasi Pasar Gelap Terungkap!', `${hidden.name} kini ditandai di peta duniamu.`);
      } else {
        bm.network.influence += 10;
        bm.network.reputation = Math.min(100, bm.network.reputation + 8);
        this.player.coins += 65;
        this.showToast('Semua pasar gelap sudah terungkap! Intel dijual seharga +65g (+10 Pengaruh).');
      }
      sound.playClick();
      this.spawnParticles(this.player.x, this.player.y - 14, '#e6b8ff', 14, 65);
      this.hudSlowCacheDirty = true;
      this.saveGame();
      this.emitHud();
      return true;
    }

    if (slotItem === 'dungeon_map') {
      this.removeItemAt(index, 1);
      const emp = this.ensureEmpire();
      const hiddenLoc = emp.locations.find((l) => !l.discovered);
      if (hiddenLoc) {
        hiddenLoc.discovered = true;
        this.pinWorldLocation(hiddenLoc.mapTx, hiddenLoc.mapTy, hiddenLoc.name, '#ffd97d');
        this.showBanner('rare', 'Peta Kuno Terbaca!', `Lokasi baru ditandai: ${hiddenLoc.name}.`);
      } else {
        this.player.coins += 75;
        this.gainSkillXp('combat', 35);
        this.showToast('Peta sudah lengkap! Kamu menjual catatan ekspedisi (+75g).');
      }
      sound.playClick();
      this.spawnParticles(this.player.x, this.player.y - 14, '#ffe07d', 14, 65);
      this.hudSlowCacheDirty = true;
      this.emitHud();
      return true;
    }

    if (
      slotItem === 'doc_defense_map' ||
      slotItem === 'doc_army_plan' ||
      slotItem === 'doc_trade_intel' ||
      slotItem === 'doc_official_list' ||
      slotItem === 'doc_fortress_weakness' ||
      slotItem === 'doc_weapon_blueprint' ||
      slotItem === 'doc_conflict_intel'
    ) {
      const lw = this.ensureLivingWorld();
      const alreadyRead = lw.readDocuments.includes(slotItem);
      if (!alreadyRead) {
        lw.readDocuments.push(slotItem);
        this.checkIllegalItemUseNearGuards(def.name, 2);
        this.player.coins += 45;
        this.gainSkillXp('combat', 30);
        sound.playAchievement();
        this.spawnParticles(this.player.x, this.player.y - 14, '#ffe699', 16, 65);
        this.showBanner('rare', 'Dokumen Rahasia Dibaca', `${def.name} — memberi keuntungan taktis & +45g intel!`);
      } else {
        this.removeItemAt(index, 1);
        this.checkIllegalItemUseNearGuards(def.name, 1);
        this.player.coins += 95;
        sound.playCoin();
        this.showToast(`Salinan ${def.name} dijual ke informan (+95g).`);
      }
      this.hudSlowCacheDirty = true;
      this.saveGame();
      this.emitHud();
      return true;
    }

    if (slotItem === 'forged_identity') {
      this.useForgedIdentity();
      for (let i = 0; i < this.village.villagers.length; i++) {
        this.village.villagers[i].angryTimer = 0;
      }
      this.spawnParticles(this.player.x, this.player.y - 14, '#d9f0ff', 12, 58);
      return true;
    }

    if (slotItem === 'lockpick_set') {
      // Try nearest unopened treasure_chest first, then nearest theftTarget
      let bestChest: WorldObject | null = null;
      let bestD = 96;
      for (const obj of this.world.objects) {
        if (obj.type === 'treasure_chest' && !obj.opened) {
          const d = Math.hypot((obj.tx + 0.5) * TILE_SIZE - this.player.x, (obj.ty + 0.5) * TILE_SIZE - this.player.y);
          if (d < bestD) {
            bestD = d;
            bestChest = obj;
          }
        }
      }
      if (bestChest) {
        bestChest.opened = true;
        this.openedChests.add(`${bestChest.tx},${bestChest.ty}`);
        this.removeItemAt(index, 1);
        this.checkIllegalItemUseNearGuards(def.name, 1);
        const bonusGold = 55 + Math.floor(Math.random() * 75);
        this.player.coins += bonusGold;
        this.addItem('iron_ingot', 2, false);
        sound.playCoin();
        this.spawnParticles((bestChest.tx + 0.5) * TILE_SIZE, (bestChest.ty + 0.5) * TILE_SIZE, '#ffd666', 16, 70);
        this.showToast(`Peti berhasil dibobol! +${bonusGold}g & 2 Iron Ingot.`);
        this.saveGame();
        this.emitHud();
        return true;
      }
      const lw = this.ensureLivingWorld();
      const target = lw.theftTargets.find((t) => t.robbedDay === undefined || this.day - t.robbedDay >= t.cooldownDays);
      if (target) {
        this.checkIllegalItemUseNearGuards(def.name, 2);
        this.attemptTheft(target.id);
        return true;
      }
      this.showToast('Dekati peti terkunci untuk membukanya dengan Lockpick Set.');
      return false;
    }

    if (slotItem === 'stolen_chalice') {
      this.removeItemAt(index, 1);
      this.checkIllegalItemUseNearGuards(def.name, 2);
      this.player.coins += 145;
      sound.playCoin();
      this.spawnParticles(this.player.x, this.player.y - 14, '#e6f0ff', 14, 65);
      this.spawnFloatingText(this.player.x, this.player.y - 36, '+145g (Fence)', '#ffd666');
      this.showToast('Piala perak curian dilepas ke penadah gelap (+145g).');
      this.emitHud();
      return true;
    }

    if (slotItem === 'forbidden_tome') {
      this.removeItemAt(index, 1);
      this.checkIllegalItemUseNearGuards(def.name, 2);
      this.player.mana = this.player.maxMana;
      this.magic.xp += 60;
      this.attackBuffTimer = Math.max(this.attackBuffTimer, 25);
      sound.playStalkerWhisper();
      this.spawnParticles(this.player.x, this.player.y - 16, '#b88cff', 24, 88);
      this.spawnFloatingText(this.player.x, this.player.y - 38, 'Forbidden Power!', '#d8b4fe');
      this.showToast('Kitab Terlarang diserap! Mana penuh, +60 XP sihir & serangan naik 25 dtk.');
      this.emitHud();
      return true;
    }

    if (slotItem === 'shadow_relic') {
      this.removeItemAt(index, 1);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 45);
      this.player.mana = Math.min(this.player.maxMana, this.player.mana + 45);
      for (let i = 0; i < this.monsters.length; i++) {
        const m = this.monsters[i];
        const dx = m.x - this.player.x;
        const dy = m.y - this.player.y;
        const d = Math.hypot(dx, dy);
        if (d < 160 && d > 1) {
          m.x += (dx / d) * 68;
          m.y += (dy / d) * 68;
          m.aggro = false;
        }
      }
      sound.playStalkerWhisper();
      this.spawnParticles(this.player.x, this.player.y - 12, '#8b6bc9', 26, 105);
      this.spawnFloatingText(this.player.x, this.player.y - 38, 'Shadow Ward!', '#c7a4ff');
      this.showToast('Shadow Relic memancarkan gelombang pelindung dan memukul mundur musuh!');
      this.emitHud();
      return true;
    }

    if (slotItem === 'ancient_relic') {
      normalizeHeroSystems(this.civilization, this.world.seed);
      const ms = this.civilization.mythicState!;
      if (ms.activeShieldTimer > 0) {
        this.showToast(`Perisai Tak Kasat Mata sudah aktif (${Math.ceil(ms.activeShieldTimer)} dtk, ${ms.shieldHitsRemaining} serapan tersisa).`);
        return false;
      }
      if (ms.shieldCooldownTimer > 0) {
        this.showToast(`Relic Kuno sedang mengisi daya (${Math.ceil(ms.shieldCooldownTimer)} dtk lagi).`);
        return false;
      }
      // Keep the legendary relic safely in inventory — reusable with cooldown!
      ms.activeShieldTimer = INVISIBLE_SHIELD_DURATION;
      ms.shieldCooldownTimer = INVISIBLE_SHIELD_COOLDOWN;
      ms.shieldHitsRemaining = INVISIBLE_SHIELD_MAX_HITS;
      this.shieldFlashTimer = 0.45;
      sound.playRest();
      sound.playAchievement();
      this.spawnParticles(this.player.x, this.player.y - 12, '#8ef5ff', 20, 82);
      this.spawnFloatingText(this.player.x, this.player.y - 40, 'PERISAI AKTIF!', '#9ef4ff');
      this.showToast(`Perisai Tak Kasat Mata aktif (${INVISIBLE_SHIELD_DURATION} dtk / menyerap ${INVISIBLE_SHIELD_MAX_HITS} serangan)!`);
      void this.saveGame();
      this.emitHud();
      return true;
    }

    if (slotItem === 'travelers_compass') {
      if (this.ecosystem.empire?.law.playerPrison.jailed) {
        this.showToast('Kompas tidak dapat menembus segel penjara!');
        return false;
      }
      const originSpawn = this.initialSpawn ?? { x: this.world.spawnX, y: this.world.spawnY };
      const villageSpawn = this.homeVillageSpawn ?? {
        x: (this.village.centerTx + 0.5) * TILE_SIZE,
        y: (this.village.centerTy + 0.5) * TILE_SIZE,
      };
      // If already near initial spawn, teleport to home village center; otherwise return to initial spawn.
      const nearOrigin = !this.activeInteriorId && Math.hypot(this.player.x - originSpawn.x, this.player.y - originSpawn.y) < TILE_SIZE * 5;
      const desired = nearOrigin ? villageSpawn : originSpawn;
      const destLabel = nearOrigin ? 'pusat desa asal' : 'titik awal kemunculan';
      const safe = this.findSafeTeleportSpot(desired.x, desired.y);

      // Strictly single-use: consume 1 Compass Traveler on successful teleport
      this.removeItemAt(index, 1);

      if (this.activeInteriorId) {
        this.activeInteriorId = null;
        this.outdoorPos = null;
      }
      if (this.civilization.skyRealm?.active) {
        this.civilization.skyRealm.active = false;
      }
      this.sleepPrompt = null;
      this.selectedTile = null;
      this.activityBar = null;
      this.player.fishingTimer = 0;
      this.player.fishingTarget = null;
      this.player.isSwimming = false;
      this.player.inShallowWater = false;
      this.player.isDiving = false;
      this.player.diveTimer = 0;
      this.player.inBoat = false;
      this.player.oxygen = this.player.maxOxygen;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.x = safe.x;
      this.player.y = safe.y;
      this.syncPlayerPrevPos();
      this.syncPlayerChildrenState(false);
      this.centerCameraImmediate();
      sound.playRest();
      sound.playAchievement();
      this.spawnParticles(this.player.x, this.player.y - 12, '#7ce8ff', 22, 86);
      this.spawnFloatingText(this.player.x, this.player.y - 40, nearOrigin ? 'DESA ASAL' : 'TITIK AWAL', '#a5f3fc');
      this.showToast(`Compass Traveler terpakai (habis) — kembali ke ${destLabel}!`);
      this.hudSlowCacheDirty = true;
      void this.saveGame();
      this.emitHud();
      return true;
    }

    if (slotItem === 'royal_medal') {
      if (this.activeInteriorId) {
        this.showToast('Gunakan Medali di luar ruangan untuk memanggil Pengawal Kerajaan!');
        return false;
      }
      if (this.royalGuardUnits.length >= 6) {
        this.showToast('Pasukan Pengawal Kerajaan sudah maksimal (6 aktif).');
        return false;
      }
      normalizeHeroSystems(this.civilization, this.world.seed);
      const rr = this.civilization.royalRule ?? createInitialRoyalRuleState(this.isPlayerKing());
      // Strictly single-use: consume 1 Royal Medal of Honor
      this.removeItemAt(index, 1);
      rr.royalGuardOrder = 'escort';
      const fallbackOffsets: [number, number][] = [
        [-30, 18],
        [30, 18],
        [-36, 0],
        [36, 0],
        [0, 32],
        [0, -32],
      ];
      const expiresDay = this.day + 1;
      let summoned = 0;
      for (let i = 0; i < 2; i++) {
        if (this.royalGuardUnits.length >= 6) break;
        const [ox, oy] = fallbackOffsets[(this.royalGuardUnits.length + i) % fallbackOffsets.length];
        const safePos = this.findSafeTeleportSpot(this.player.x + ox, this.player.y + oy);
        this.royalGuardUnits.push({
          id: `rg_medal_${Date.now()}_${i}_${Math.floor(Math.random() * 999)}`,
          x: safePos.x,
          y: safePos.y,
          atkCd: 0.35,
          dir: 'down',
          anim: 0,
          expiresDay,
          fromMedal: true,
        });
        summoned++;
      }
      rr.royalGuardsActive = this.royalGuardUnits.length;
      this.civilization.royalRule = rr;
      this.syncRoyalGuardsRegistry();
      sound.playAchievement();
      this.spawnParticles(this.player.x, this.player.y - 12, '#fde047', 20, 82);
      this.spawnFloatingText(this.player.x, this.player.y - 40, `+${summoned} PENGAWAL (1 HARI)`, '#fef08a');
      this.showToast(`Medali terpakai! ${summoned} Pengawal Kerajaan mengawalmu hingga Hari ${expiresDay}.`);
      this.hudSlowCacheDirty = true;
      void this.saveGame();
      this.emitHud();
      return true;
    }

    if (slotItem === 'demension') {
      if (this.activeInteriorId) {
        this.showToast('Gunakan Demension di luar ruangan untuk memanggil Iblis Bayangan!');
        return false;
      }
      this.removeItemAt(index, 1);
      this.hasDemension = true;
      this.summonDemensionShadowDemons();
      sound.playThunder();
      this.shakeTimer = Math.max(this.shakeTimer, 0.55);
      this.shakeStrength = Math.max(this.shakeStrength, 5);
      this.spawnParticles(this.player.x, this.player.y - 12, '#a855f7', 28, 105);
      this.spawnFloatingText(this.player.x, this.player.y - 44, 'DEMENSION: IBLIS BAYANGAN!', '#e9d5ff');
      this.hudSlowCacheDirty = true;
      void this.saveGame();
      this.emitHud();
      return true;
    }

    if (slotItem === 'restore_energy_block') {
      if (this.activeInteriorId) {
        this.showToast('Pasang balok Restore Energy di luar ruangan!');
        return false;
      }
      if (!this.placeRestoreEnergyBlock()) return false;
      this.removeItemAt(index, 1);
      this.hudSlowCacheDirty = true;
      void this.saveGame();
      this.emitHud();
      return true;
    }

    if (slotItem === 'relic_devil') {
      if (this.activeInteriorId) {
        this.showToast('Gunakan Relic Devil di luar ruangan!');
        return false;
      }
      if (this.demonEndingState.endingActive) {
        this.showToast('Dunia sedang hancur. Pilih pemulihan terlebih dahulu.');
        return false;
      }
      this.removeItemAt(index, 1);
      this.hasRelicDevil = true;
      this.civilization.hasRelicDevil = true;
      this.summonGhostDemon();
      this.hudSlowCacheDirty = true;
      void this.saveGame();
      this.emitHud();
      return true;
    }

    if (slotItem === 'ogre_warhorn') {
      this.removeItemAt(index, 1);
      this.attackBuffTimer = Math.max(this.attackBuffTimer, 45);
      this.speedBuffTimer = Math.max(this.speedBuffTimer, 30);
      this.player.stamina = this.player.maxStamina;
      this.shakeTimer = Math.max(this.shakeTimer, 0.35);
      this.shakeStrength = Math.max(this.shakeStrength, 4.5);
      const ov = this.ogreVillageState;
      const selV = getSelectedOgreVillage(ov);
      let warNote = '';
      if (selV) {
        selV.morale = Math.min(100, selV.morale + 15);
      }
      if (ov.warActive && ov.warTarget) {
        ov.warProgress = Math.min(100, ov.warProgress + 20);
        warNote = ` Serbuan ke ${ov.warTarget} +20%!`;
      } else if (ov.activeRivalryWar) {
        ov.activeRivalryWar.progress = Math.min(100, ov.activeRivalryWar.progress + 20);
        warNote = ' Perang antar-desa Ogre +20%!';
      }
      sound.playThunder();
      this.spawnParticles(this.player.x, this.player.y - 12, '#f97316', 20, 88);
      this.spawnFloatingText(this.player.x, this.player.y - 38, 'AUMAN OGRE!', '#fdba74');
      this.showToast(`Terompet Perang Ogre dibunyikan! ATK +45% (45d), moral +15.${warNote}`);
      this.emitHud();
      return true;
    }

    if (slotItem === 'inferno_flask') {
      if (this.activeInteriorId) {
        this.showToast('Bom Api Alkimia terlalu berbahaya untuk dilempar di dalam ruangan!');
        return false;
      }
      this.removeItemAt(index, 1);
      const { dx: fx, dy: fy } = this.dirOffset();
      const bx = this.player.x + fx * 38;
      const by = this.player.y + fy * 38;
      const btx = Math.floor(bx / TILE_SIZE);
      const bty = Math.floor(by / TILE_SIZE);
      let ignited = 0;
      const burnTypes = new Set<string>([
        'wooden_house',
        'stone_house',
        'abandoned_house',
        'livestock_barn',
        'wooden_wall',
        'stone_wall',
        'wooden_fence',
        'wooden_gate',
        'watchtower',
        'workbench',
        'chest',
      ]);
      for (let ty = bty - 4; ty <= bty + 4; ty++) {
        for (let tx = btx - 4; tx <= btx + 4; tx++) {
          if (tx < 0 || ty < 0 || tx >= this.world.width || ty >= this.world.height) continue;
          const oid = this.world.objectGrid[ty * this.world.width + tx];
          if (oid === -1) continue;
          const obj = this.objectById.get(oid);
          if (!obj || !burnTypes.has(obj.type)) continue;
          const d = Math.hypot((tx + 0.5) * TILE_SIZE - bx, (ty + 0.5) * TILE_SIZE - by);
          if (d <= 116) {
            obj.hp = Math.max(1, obj.hp - 65);
            obj.burningTimer = Math.max(obj.burningTimer ?? 0, 12);
            obj.burnDps = 28;
            obj.shakeTimer = 0.55;
            this.burningObjects.add(obj);
            this.shakingObjects.add(obj);
            this.buildingDamageMap.set(`${obj.tx},${obj.ty}`, {
              tx: obj.tx,
              ty: obj.ty,
              hp: Math.round(obj.hp),
              maxHp: obj.maxHp,
              burningTimer: obj.burningTimer,
            });
            ignited++;
          }
        }
      }
      // Also scorch nearby village buildings
      for (const vb of this.village.buildings) {
        const vx = (vb.tx + 0.5) * TILE_SIZE;
        const vy = (vb.ty + 0.5) * TILE_SIZE;
        if (Math.hypot(vx - bx, vy - by) <= 120) {
          vb.hp = Math.max(0, vb.hp - 120);
          ignited++;
          this.spawnFloatingText(vx, vy - 28, '-120 API!', '#fb923c');
        }
      }
      // Scorch monsters & hostile ogres in blast radius
      for (let i = this.monsters.length - 1; i >= 0; i--) {
        const m = this.monsters[i];
        if (Math.hypot(m.x - bx, m.y - by) <= 120) {
          m.hp -= 120;
          m.hurtTimer = 0.3;
          this.spawnFloatingText(m.x, m.y - 26, '-120 API!', '#fb923c');
          if (m.hp <= 0) {
            this.journal.totalSlain += 1;
            this.monsters.splice(i, 1);
          }
        }
      }
      for (const og of this.ogreUnits) {
        if (!og.alive) continue;
        if (Math.hypot(og.x - bx, og.y - by) <= 120) {
          this.damageOgreUnit(og, 130);
        }
      }
      this.shakeTimer = Math.max(this.shakeTimer, 0.75);
      this.shakeStrength = Math.max(this.shakeStrength, 8.5);
      sound.playThunder();
      this.spawnParticles(bx, by, '#ff6b1a', 36, 135);
      this.spawnParticles(bx, by, '#ffd166', 24, 95);
      this.spawnParticles(bx, by, '#4a352e', 18, 65);
      this.spawnFloatingText(bx, by - 36, 'LEDAKAN INFERNO!', '#ff923b');
      this.checkIllegalItemUseNearGuards(def.name, 4);
      this.showToast(
        ignited > 0
          ? `Bom Api Alkimia meledak! ${ignited} bangunan/struktur terbakar hebat!`
          : 'Bom Api Alkimia meledak hebat!'
      );
      void this.saveGame();
      this.emitHud();
      return true;
    }

    if (slotItem === 'abyssal_elixir') {
      this.removeItemAt(index, 1);
      this.player.hp = this.player.maxHp;
      this.player.mana = this.player.maxMana;
      this.player.stamina = this.player.maxStamina;
      this.player.hunger = this.player.maxHunger;
      this.player.thirst = this.player.maxThirst;
      this.demonDuelEnergy = this.demonDuelMaxEnergy;
      sound.playAchievement();
      this.spawnParticles(this.player.x, this.player.y - 12, '#c084fc', 24, 95);
      this.spawnFloatingText(this.player.x, this.player.y - 38, 'PEMULIHAN ABYSSAL!', '#e9d5ff');
      this.showToast('Eliksir Jurang memulihkan penuh seluruh HP, Mana, Energi & Kebutuhan!');
      this.emitHud();
      return true;
    }

    if (slotItem === 'blood_totem') {
      this.removeItemAt(index, 1);
      this.attackBuffTimer = Math.max(this.attackBuffTimer, 60);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 55);
      this.checkIllegalItemUseNearGuards(def.name, 2);
      sound.playBreak();
      this.spawnParticles(this.player.x, this.player.y - 12, '#dc2626', 24, 92);
      this.spawnFloatingText(this.player.x, this.player.y - 38, 'KEKUATAN DARAH!', '#fca5a5');
      this.showToast('Totem Darah diaktifkan! HP pulih & kekuatan serangan membara 60 detik.');
      this.emitHud();
      return true;
    }

    if (slotItem === 'human_flesh') {
      this.removeItemAt(index, 1);
      this.checkIllegalItemUseNearGuards(def.name, 3);
      this.player.hunger = Math.min(this.player.maxHunger, this.player.hunger + 40);
      this.player.hp = Math.max(10, this.player.hp - 12);
      this.village.reputation = Math.max(-100, this.village.reputation - 8);
      sound.playEat();
      this.spawnParticles(this.player.x, this.player.y - 12, '#991b1b', 14, 58);
      this.showToast('Kamu memakan Daging Manusia (+40 Lapar, -12 HP, Reputasi turun).');
      this.emitHud();
      return true;
    }

    if (slotItem === 'smuggled_spice') {
      this.removeItemAt(index, 1);
      this.checkIllegalItemUseNearGuards(def.name, 1);
      this.player.hunger = Math.min(this.player.maxHunger, this.player.hunger + 35);
      this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + 60);
      this.speedBuffTimer = Math.max(this.speedBuffTimer, 18);
      sound.playEat();
      this.spawnParticles(this.player.x, this.player.y - 12, '#ff9f43', 14, 65);
      this.spawnFloatingText(this.player.x, this.player.y - 36, 'Spice Rush!', '#ffbe76');
      this.showToast('Rempah selundupan membakar semangat! Stamina pulih & lari lebih cepat 18 dtk.');
      this.emitHud();
      return true;
    }

    if (slotItem === 'smuggled_silk') {
      const nearNpc = this.village.villagers.find((v) => Math.hypot(v.x - this.player.x, v.y - this.player.y) < 90);
      this.removeItemAt(index, 1);
      if (nearNpc) {
        this.player.coins += 130;
        nearNpc.trust = Math.min(100, (nearNpc.trust ?? 20) + 12);
        sound.playCoin();
        this.spawnParticles(nearNpc.x, nearNpc.y - 14, '#c7a4ff', 14, 60);
        this.showToast(`Sutra Malam dijual ke ${nearNpc.name} (+130g & kepercayaan naik)!`);
      } else {
        this.smokeStealthTimer = Math.max(this.smokeStealthTimer, 8);
        sound.playForage();
        this.spawnParticles(this.player.x, this.player.y - 14, '#8b6bc9', 14, 60);
        this.showToast('Sutra Malam dipakai sebagai kerudung samaran selama 8 detik.');
      }
      this.emitHud();
      return true;
    }

    if (slotItem === 'shadow_fang' || slotItem === 'dragon_claw') {
      this.removeItemAt(index, 1);
      this.attackBuffTimer = Math.max(this.attackBuffTimer, slotItem === 'dragon_claw' ? 35 : 25);
      sound.playHit();
      this.spawnParticles(this.player.x, this.player.y - 14, '#ff786b', 16, 75);
      this.spawnFloatingText(this.player.x, this.player.y - 38, 'ATK UP!', '#ffb8b0');
      this.showToast(`${def.name} dioleskan ke senjata! Serangan +45% sementara.`);
      this.emitHud();
      return true;
    }

    if (slotItem === 'dragon_scale') {
      this.removeItemAt(index, 1);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 80);
      this.player.invulnTimer = Math.max(this.player.invulnTimer, 4);
      sound.playRest();
      this.spawnParticles(this.player.x, this.player.y - 14, '#ffd97d', 16, 72);
      this.spawnFloatingText(this.player.x, this.player.y - 38, 'SCALE WARD', '#ffe899');
      this.showToast('Sisik Naga melindungi tubuhmu! HP +80 & kebal sesaat.');
      this.emitHud();
      return true;
    }

    // Consume food & potions
    if (def.category === 'food' || def.category === 'potion') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + (def.healHp ?? 0));
      this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + (def.healStamina ?? 0));
      this.player.hunger = Math.min(this.player.maxHunger, this.player.hunger + (def.healHunger ?? 0));
      this.player.thirst = Math.min(this.player.maxThirst, this.player.thirst + (def.healThirst ?? 0));
      this.removeItemAt(index, 1);
      sound.playEat();
      this.spawnFloatingText(this.player.x, this.player.y - 34, def.name, '#8ef596');
      this.spawnParticles(this.player.x, this.player.y - 16, '#8ef596', 8, 55);
      this.advanceQuest('eat', undefined, 1);
      this.emitHud();
      return true;
    }

    // Plant seeds on facing tilled soil
    if (def.category === 'seeds' && def.cropId) {
      const tx = Math.floor(this.player.x / TILE_SIZE) + this.dirOffset().dx;
      const ty = Math.floor(this.player.y / TILE_SIZE) + this.dirOffset().dy;
      return this.tryPlantCrop(tx, ty, index);
    }

    // Apply fertilizer
    if (slot.item === 'fertilizer') {
      const tx = Math.floor(this.player.x / TILE_SIZE) + this.dirOffset().dx;
      const ty = Math.floor(this.player.y / TILE_SIZE) + this.dirOffset().dy;
      const fp = this.farmPlots.get(`${tx},${ty}`);
      if (!fp) {
        this.showToast('Face tilled soil to fertilize');
        return false;
      }
      fp.fertilized = true;
      this.removeItemAt(index, 1);
      sound.playForage();
      this.spawnParticles((tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE, '#82db5c', 10, 55);
      this.showToast('Soil fertilized! Crops grow faster.');
      this.emitHud();
      return true;
    }

    // Place tiles / buildings
    if (def.placesTile !== undefined || def.placesObject) {
      const tx = Math.floor(this.player.x / TILE_SIZE) + this.dirOffset().dx;
      const ty = Math.floor(this.player.y / TILE_SIZE) + this.dirOffset().dy;
      return this.tryPlaceAt(index, tx, ty);
    }
    return false;
  }

  private getHeldItemUseLabel(): string | null {
    if (this.selectedSlot < 0 || this.selectedSlot >= this.inventory.length) return null;
    const slot = this.inventory[this.selectedSlot];
    if (!slot) return null;
    switch (slot.item) {
      case 'smoke_bomb': return 'Smoke';
      case 'shadow_tonic': return 'Drink';
      case 'black_lotus_elixir': return 'Drink';
      case 'hunter_snare': return 'Trap';
      case 'mystery_curio': return 'Open';
      case 'secret_intel_scroll': return 'Intel';
      case 'dungeon_map': return 'Map';
      case 'doc_defense_map':
      case 'doc_army_plan':
      case 'doc_trade_intel':
      case 'doc_official_list':
      case 'doc_fortress_weakness':
      case 'doc_weapon_blueprint':
      case 'doc_conflict_intel':
        return 'Read';
      case 'forged_identity': return 'Forge ID';
      case 'lockpick_set': return 'Pick';
      case 'stolen_chalice': return 'Fence';
      case 'forbidden_tome': return 'Absorb';
      case 'shadow_relic': return 'Ward';
      case 'ancient_relic': return 'Perisai';
      case 'travelers_compass': return 'Home';
      case 'royal_medal': return 'Panggil';
      case 'demension': return 'Iblis';
      case 'restore_energy_block': return 'Pasang';
      case 'relic_devil': return 'Panggil';
      case 'ogre_warhorn': return 'Tiup';
      case 'inferno_flask': return 'Lempar';
      case 'abyssal_elixir': return 'Minum';
      case 'blood_totem': return 'Aktif';
      case 'human_flesh': return 'Makan';
      case 'smuggled_spice': return 'Spice';
      case 'smuggled_silk': return 'Silk';
      case 'shadow_fang':
      case 'dragon_claw': return 'Imbue';
      case 'dragon_scale': return 'Shield';
      case 'shadow_charm': return 'Lure';
      case 'rowboat_kit': return 'Boat';
      default: {
        const def = ITEMS[slot.item];
        if (!def) return null;
        if (def.category === 'food') return 'Eat';
        if (def.category === 'potion') return 'Drink';
        if (def.placesTile !== undefined || def.placesObject) return 'Place';
        return null;
      }
    }
  }

  private checkIllegalItemUseNearGuards(itemName: string, severity: number): void {
    const disguised =
      this.smokeStealthTimer > 0 ||
      this.equipment.armor?.item === 'infiltration_cloak' ||
      this.equipment.armor?.item === 'stealth_armor';
    if (disguised) return;
    let guardSpotted: Villager | null = null;
    for (let i = 0; i < this.village.villagers.length; i++) {
      const v = this.village.villagers[i];
      if (v.profession === 'guard' && Math.hypot(v.x - this.player.x, v.y - this.player.y) < 165) {
        guardSpotted = v;
        break;
      }
    }
    if (!guardSpotted) return;
    if (this.isPlayerKing()) {
      guardSpotted.angryTimer = 14;
      guardSpotted.emotionalState = 'angry';
      guardSpotted.dialogue = `${guardSpotted.name} menahan amarah: "Yang Mulia, tindakan itu tidak pantas bagi seorang Raja... namun kami tidak berani menyentuh Anda."`;
      if (this.guardAngryKingCooldown <= 0) {
        this.guardAngryKingCooldown = 7;
        this.spawnFloatingText(guardSpotted.x, guardSpotted.y - 38, '!', '#ff944d');
        this.showToast(`Guard ${guardSpotted.name} marah, namun tidak berani menangkap Raja Elaria!`);
      }
      this.hudSlowCacheDirty = true;
      return;
    }
    guardSpotted.angryTimer = 18;
    const emp = this.ensureEmpire();
    emp.law.wantedLevel = Math.min(5, emp.law.wantedLevel + 1);
    const bm = this.ensureBlackMarket();
    createWitnessRecord(bm, {
      crimeType: 'stolen_trade',
      description: `${guardSpotted.name} melihatmu memakai barang ilegal (${itemName}).`,
      severity,
      bountyAmount: 55 * severity,
      day: this.day,
      witnessChance: 1,
    });
    this.village.reputation = Math.max(-100, this.village.reputation - severity * 4);
    this.spawnFloatingText(guardSpotted.x, guardSpotted.y - 38, '!', '#ff4a5c');
    this.showToast(`Penjaga ${guardSpotted.name} melihatmu memakai ${itemName}! Buronan +1.`);
    this.hudSlowCacheDirty = true;
  }

  private tryPlantCrop(tx: number, ty: number, slotIndex: number): boolean {
    const slot = this.inventory[slotIndex];
    if (!slot) return false;
    const def = ITEMS[slot.item];
    if (!def.cropId) return false;
    const key = `${tx},${ty}`;
    const idx = ty * this.world.width + tx;
    const tile = this.world.tiles[idx];
    if (tile !== TileType.TILLED_SOIL && tile !== TileType.WATERED_SOIL) {
      this.showToast('Till soil with your Hoe first');
      return false;
    }
    let fp = this.farmPlots.get(key);
    if (!fp) {
      fp = { tx, ty, cropId: null, progress: 0, watered: tile === TileType.WATERED_SOIL, fertilized: false };
      this.farmPlots.set(key, fp);
    }
    if (fp.cropId) {
      this.showToast('Crop already planted here');
      return false;
    }
    const cropDef = CROPS[def.cropId];
    if (!cropDef.seasons.includes(this.season)) {
      this.showToast(`${cropDef.name} prefers ${cropDef.seasons.join('/')}`);
      return false;
    }
    fp.cropId = def.cropId;
    fp.progress = 0;
    this.removeItemAt(slotIndex, 1);
    sound.playForage();
    this.gainSkillXp('farming', 8);
    this.spawnParticles((tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE, cropDef.color, 7, 45);
    this.showToast(`Planted ${cropDef.name}! Water it to grow.`);
    this.saveGame();
    this.emitHud();
    return true;
  }

  private tryPlaceAt(slotIndex: number, tx: number, ty: number): boolean {
    const slot = this.inventory[slotIndex];
    if (!slot) return false;
    const def = ITEMS[slot.item];
    if (tx < 1 || ty < 1 || tx >= this.world.width - 1 || ty >= this.world.height - 1) return false;
    const idx = ty * this.world.width + tx;
    if (isWaterTile(this.world.tiles[idx])) {
      this.showToast("Can't build on water");
      return false;
    }

    if (def.placesTile !== undefined) {
      this.world.tiles[idx] = def.placesTile;
      this.chunks.markTileDirty(tx, ty);
      this.modifiedTileMap.set(`${tx},${ty}`, def.placesTile);
      this.minimapDirty = true;
      if (def.placesTile === TileType.TILLED_SOIL) {
        this.farmPlots.set(`${tx},${ty}`, { tx, ty, cropId: null, progress: 0, watered: false, fertilized: false });
      }
      this.removeItemAt(slotIndex, 1);
      sound.playMine();
      this.spawnParticles((tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE, '#c2ccc7', 8, 50);
      this.saveGame();
      this.emitHud();
      return true;
    }

    if (def.placesObject) {
      if (this.world.objectGrid[idx] !== -1) {
        this.showToast('Space is occupied');
        return false;
      }
      const chestId = def.placesObject === 'chest' ? `chest_${Date.now()}_${Math.floor(Math.random() * 999)}` : undefined;
      const placed = placeWorldObject(this.world, def.placesObject, tx, ty, 0, undefined, chestId);
      if (placed) {
        this.objectById.set(placed.id, placed);
        this.chunks.addObject(placed);
      }
      if (chestId) this.chests.set(chestId, new Array(CHEST_SIZE).fill(null));
      this.addedObjectMap.set(`${tx},${ty}`, {
        type: def.placesObject,
        tx,
        ty,
        variant: 0,
        chestId,
        hp: placed?.hp,
        isOpen: placed?.isOpen,
        fuel: placed?.fuel,
      });
      this.removedObjectKeys.delete(`${tx},${ty}`);
      this.removeItemAt(slotIndex, 1);
      sound.playRest();
      this.spawnParticles((tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE, '#ffcf66', 14, 70);
      this.showToast(`Built ${def.name}!`);
      if (def.placesObject === 'campfire' || def.placesObject === 'large_bonfire') {
        this.unlockAchievement('first_shelter');
      }
      if (def.placesObject === 'wooden_house' || def.placesObject === 'stone_house') {
        const hid = `player_h_${tx}_${ty}`;
        if (!this.interiors.has(hid)) {
          const pType = def.placesObject === 'stone_house' ? 'stone_house' : 'wooden_cabin';
          const intr = createPlayerHouseInterior(hid, pType, tx, ty);
          this.interiors.set(hid, intr);
          const pChest = intr.furniture.find((f) => f.kind === 'chest' && f.chestId);
          if (pChest?.chestId) this.chests.set(pChest.chestId, new Array(CHEST_SIZE).fill(null));
        }
        this.advanceQuest('build', 'wooden_house_kit', 1);
        this.unlockAchievement('first_shelter');
        this.showToast(`Built ${def.name}! Tap the door to enter & sleep in your Bed.`);
      }
      if (def.placesObject === 'livestock_barn') {
        const hid = `barn_${tx}_${ty}`;
        if (!this.interiors.has(hid)) {
          this.interiors.set(hid, createLivestockBarnInterior(hid, tx, ty));
        }
        if (!this.livestockBarns.has(hid)) {
          this.livestockBarns.set(hid, []);
        }
        this.showToast('Bangunan Ternak dibangun! Masuk ke pintu untuk memelihara Ayam, Sapi, dan Domba.');
      }
      this.saveGame();
      this.emitHud();
      return true;
    }
    return false;
  }

  public addMarker(tx: number, ty: number, label: string, color = '#ff6b6b'): void {
    const id = `m_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    this.markers.push({ id, tx, ty, label: label.slice(0, 18) || 'Pin', color });
    sound.playClick();
    this.saveGame();
    this.emitHud();
  }

  public removeMarker(id: string): void {
    this.markers = this.markers.filter((m) => m.id !== id);
    sound.playClick();
    this.saveGame();
    this.emitHud();
  }

  public openCraftingStation(station: StationType): void {
    this.activeCraftingStation = station;
    sound.playClick();
    this.onOpenModal?.('crafting');
    this.emitHud();
  }

  public setActiveCraftingStation(station: StationType | null): void {
    this.activeCraftingStation = station;
    this.emitHud();
  }

  public getNearbyStations(): StationType[] {
    const stations = new Set<StationType>(['hand']);
    if (this.activeInteriorId) {
      const intr = this.interiors.get(this.activeInteriorId);
      if (intr) {
        const ptx = this.player.x / TILE_SIZE;
        const pty = this.player.y / TILE_SIZE;
        for (const f of intr.furniture) {
          if (Math.hypot(f.tx + 0.5 - ptx, f.ty + 0.5 - pty) > 3.2) continue;
          if (f.kind === 'workbench') stations.add('workbench');
          else if (f.kind === 'cooking_station' || f.kind === 'fireplace') stations.add('cooking');
        }
      }
      return Array.from(stations);
    }
    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    const ftx = this.player.x / TILE_SIZE;
    const fty = this.player.y / TILE_SIZE;
    this.chunks.forEachVisibleObject(ptx - 4, ptx + 4, pty - 4, pty + 4, (obj) => {
      const dx = obj.tx + 0.5 - ftx;
      const dy = obj.ty + 0.5 - fty;
      if (dx * dx + dy * dy > 12.96) return; // 3.6^2
      if (obj.type === 'workbench') stations.add('workbench');
      else if (obj.type === 'furnace') stations.add('furnace');
      else if (
        obj.type === 'cooking_station' ||
        ((obj.type === 'campfire' || obj.type === 'large_bonfire') && (obj.fuel ?? 0) > 0)
      ) {
        stations.add('cooking');
      }
    });
    return Array.from(stations);
  }

  public craftRecipe(recipeId: string): boolean {
    if (this.craftInFlight) return false;
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return false;
    const stations = this.getNearbyStations();
    if (!stations.includes(recipe.station)) {
      this.showToast(`Move closer to a ${recipe.station} to craft this.`);
      return false;
    }
    if (this.activeCraftingStation && this.activeCraftingStation !== recipe.station) {
      this.showToast(`Open the ${recipe.station} menu to craft this.`);
      return false;
    }
    if (recipe.unlockSkill && this.skills[recipe.unlockSkill.skill].level < recipe.unlockSkill.level) {
      this.showToast(`Requires ${recipe.unlockSkill.skill} Lv.${recipe.unlockSkill.level}`);
      return false;
    }
    for (const ing of recipe.ingredients) {
      if (this.countItem(ing.item) < ing.count) {
        this.showToast(`Need more ${ITEMS[ing.item].name}`);
        return false;
      }
    }
    this.craftInFlight = true;
    try {
      for (const ing of recipe.ingredients) this.consumeItem(ing.item, ing.count);
      const resultDef = ITEMS[recipe.result];
      this.addItem(recipe.result, recipe.resultCount, true, resultDef.maxDurability);
      this.journal.totalCrafted += 1;
      this.gainSkillXp('crafting', 16);
      this.advanceQuest('craft', recipe.result, recipe.resultCount);
      sound.playCraft();
      this.showToast(`Crafted ${recipe.label}`);
      this.saveGame();
      this.emitHud();
      return true;
    } finally {
      if (this.craftTimeoutId !== null) window.clearTimeout(this.craftTimeoutId);
      this.craftTimeoutId = window.setTimeout(() => {
        this.craftInFlight = false;
        this.craftTimeoutId = null;
      }, 120);
    }
  }

  public claimQuest(questId: string): void {
    const def = QUESTS.find((q) => q.id === questId);
    const state = this.quests[questId];
    if (!def || !state || state.claimed || state.progress < def.targetCount) return;
    state.claimed = true;
    this.player.coins += def.rewardCoins;
    for (const r of def.rewardItems) this.addItem(r.item, r.count, true);
    sound.playFanfare();
    this.showToast(`Quest Complete! +${def.rewardCoins}g`);
    this.saveGame();
    this.emitHud();
  }

  private advanceQuest(type: QuestProgress['claimed'] extends boolean ? string : never, item: ItemId | undefined, amount: number): void {
    for (const def of QUESTS) {
      if (def.type !== type) continue;
      if (def.targetItem && def.targetItem !== item) continue;
      const st = this.quests[def.id];
      if (!st || st.claimed || st.progress >= def.targetCount) continue;
      st.progress = Math.min(def.targetCount, st.progress + amount);
      if (st.progress >= def.targetCount) {
        sound.playFanfare();
        this.showToast(`Quest ready to claim: ${def.title}`);
      }
    }
  }

  private gainSkillXp(skill: SkillId, amount: number): void {
    const s = this.skills[skill];
    s.xp += amount;
    const req = xpForLevel(s.level);
    if (s.xp >= req && s.level < 10) {
      s.xp -= req;
      s.level += 1;
      sound.playLevelUp();
      this.spawnParticles(this.player.x, this.player.y - 24, '#ffe875', 16, 85);
      this.spawnFloatingText(this.player.x, this.player.y - 46, `${skill.toUpperCase()} LV.${s.level}!`, '#ffe875');
      this.showBanner('levelup', `${skill[0].toUpperCase() + skill.slice(1)} Level ${s.level}!`, 'Your mastery across Elaria grows stronger.');
    }
  }

  private showBanner(kind: RewardBanner['kind'], title: string, subtitle: string): void {
    this.banner = { id: this.bannerSeq++, kind, title, subtitle, timer: 3.8 };
    this.emitHud();
  }

  private unlockAchievement(id: string): void {
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    if (this.achievements[id]?.unlocked) return;
    this.achievements[id] = { unlocked: true, unlockedDay: this.day };
    this.player.coins += def.rewardCoins;
    if (def.rewardMaxHp) {
      this.player.maxHp += def.rewardMaxHp;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + def.rewardMaxHp);
    }
    for (const r of def.rewardItems) this.addItem(r.item, r.count, false);
    sound.playAchievement();
    this.showBanner(
      'achievement',
      `Achievement: ${def.title}`,
      `${def.description} (+${def.rewardCoins}g${def.rewardMaxHp ? `, +${def.rewardMaxHp} Max HP` : ''})`
    );
    this.saveGame();
  }

  private getDefense(): number {
    if (!this.equipment.armor) return 0;
    return ITEMS[this.equipment.armor.item].defense ?? 0;
  }

  private getProgressionStage(): GameStage {
    if (this.journal.bossesDefeated > 0 || this.journal.nightsSurvived >= 5 || this.day >= 8) return 'late';
    if (this.journal.biomes.length >= 3 || this.village.buildings.filter((b) => b.stage >= 4).length >= 3 || this.day >= 3) {
      return 'mid';
    }
    return 'early';
  }

  private recordJournalItem(item: ItemId): void {
    if (!this.journal.items.includes(item)) this.journal.items.push(item);
  }

  public countItem(item: ItemId): number {
    let total = 0;
    for (const slot of this.inventory) {
      if (slot && slot.item === item) total += slot.count;
    }
    return total;
  }

  /** Computes how many more units of `item` fit in the bag without mutating state. */
  private getAvailableSpace(item: ItemId): number {
    const maxStack = ITEMS[item].maxStack;
    let space = 0;
    for (const slot of this.inventory) {
      if (!slot) space += maxStack;
      else if (slot.item === item && slot.count < maxStack) space += maxStack - slot.count;
    }
    return space;
  }

  private addItem(item: ItemId, count: number, notify = true, durability?: number): number {
    let remaining = count;
    const maxStack = ITEMS[item].maxStack;
    if (maxStack > 1) {
      for (let i = 0; i < this.inventory.length && remaining > 0; i++) {
        const slot = this.inventory[i];
        if (slot && slot.item === item && slot.count < maxStack) {
          const take = Math.min(maxStack - slot.count, remaining);
          slot.count += take;
          remaining -= take;
        }
      }
    }
    for (let i = 0; i < this.inventory.length && remaining > 0; i++) {
      if (!this.inventory[i]) {
        const take = Math.min(maxStack, remaining);
        this.inventory[i] = { item, count: take, durability: durability ?? ITEMS[item].maxDurability };
        remaining -= take;
      }
    }
    const added = count - remaining;
    if (added > 0) {
      this.recordJournalItem(item);
      this.advanceQuest('collect', item, added);
    }
    if (remaining > 0 && notify) this.showToast('Inventory is full!');
    return added;
  }

  private removeItemAt(index: number, count: number): void {
    const slot = this.inventory[index];
    if (!slot) return;
    slot.count -= count;
    if (slot.count <= 0) this.inventory[index] = null;
  }

  private consumeItem(item: ItemId, count: number): void {
    let left = count;
    for (let i = 0; i < this.inventory.length && left > 0; i++) {
      const slot = this.inventory[i];
      if (slot && slot.item === item) {
        const take = Math.min(slot.count, left);
        slot.count -= take;
        left -= take;
        if (slot.count <= 0) this.inventory[i] = null;
      }
    }
  }

  private consumeToolDurability(key: keyof EquipmentState): void {
    const eq = this.equipment[key];
    if (!eq || eq.durability === undefined) return;
    if (key === 'watering_can') return;
    eq.durability -= 1;
    if (eq.durability <= 0) {
      const name = ITEMS[eq.item].name;
      this.equipment[key] = null;
      sound.playBreak();
      this.showToast(`${name} broke! Craft or buy a new one.`);
    }
  }

  public showToast(text: string): void {
    this.toast = { id: this.toastSeq++, text, timer: 2.8 };
    this.emitHud();
  }

  private ensureVillageInteriors(): void {
    for (const b of this.village.buildings) {
      if (b.stage >= 4 && isEnterableVillageBuilding(b.type)) {
        const id = `village_b_${b.id}`;
        if (!this.interiors.has(id)) {
          const owner = b.ownerId ? this.village.villagers.find((v) => v.id === b.ownerId) ?? null : null;
          const intr = createVillageInterior(b, owner);
          this.interiors.set(id, intr);
          b.interiorId = id;
          const chestFurn = intr.furniture.find((f) => f.kind === 'chest' && f.chestId);
          if (chestFurn?.chestId && !this.chests.has(chestFurn.chestId)) {
            const loot: (InventorySlot | null)[] = new Array(CHEST_SIZE).fill(null);
            loot[0] = { item: b.type === 'blacksmith_workshop' ? 'iron_ingot' : 'berry', count: b.type === 'blacksmith_workshop' ? 2 : 5 };
            loot[1] = { item: b.type === 'merchant_house' ? 'pearl' : 'wood_plank', count: b.type === 'merchant_house' ? 1 : 4 };
            loot[2] = { item: 'stone', count: 6 };
            this.chests.set(chestFurn.chestId, loot);
          }
        } else {
          b.interiorId = id;
        }
      }
    }
    // Also ensure any placed player houses have interiors
    for (const ao of this.addedObjectMap.values()) {
      if (ao.type === 'wooden_house' || ao.type === 'stone_house') {
        const hid = `player_h_${ao.tx}_${ao.ty}`;
        if (!this.interiors.has(hid)) {
          const pType = ao.type === 'stone_house' ? 'stone_house' : 'wooden_cabin';
          const intr = createPlayerHouseInterior(hid, pType, ao.tx, ao.ty);
          this.interiors.set(hid, intr);
          const pChest = intr.furniture.find((f) => f.kind === 'chest' && f.chestId);
          if (pChest?.chestId && !this.chests.has(pChest.chestId)) {
            this.chests.set(pChest.chestId, new Array(CHEST_SIZE).fill(null));
          }
        }
      }
    }
  }

  public enterInterior(interiorId: string): void {
    const intr = this.interiors.get(interiorId);
    if (!intr) return;
    if (!this.activeInteriorId) {
      this.outdoorPos = { x: this.player.x, y: this.player.y };
    }
    this.activeInteriorId = interiorId;
    this.selectedTile = null;
    this.player.sitting = false;
    this.player.inBoat = false;
    this.player.isSwimming = false;
    this.player.inShallowWater = false;
    this.player.isDiving = false;
    this.player.diveTimer = 0;
    this.player.oxygen = this.player.maxOxygen;
    this.player.fishingTimer = 0;
    this.player.fishingTarget = null;
    this.activityBar = null;
    this.hudSlowCacheDirty = true;
    const door = getDoorTile(intr);
    // Guarantee safe walkable interior spawn near door (never inside furniture!)
    let spawnTx = door.tx;
    let spawnTy = Math.max(1, door.ty - 1);
    if (intr.furniture.some((f) => isFurnitureSolid(f.kind) && f.tx === spawnTx && f.ty === spawnTy)) {
      const candidates = [
        { tx: door.tx - 1, ty: Math.max(1, door.ty - 1) },
        { tx: door.tx + 1, ty: Math.max(1, door.ty - 1) },
        { tx: Math.floor(intr.roomW / 2), ty: Math.floor(intr.roomH / 2) },
      ];
      for (const c of candidates) {
        if (c.tx >= 1 && c.tx < intr.roomW - 1 && c.ty >= 1 && c.ty < intr.roomH - 1 &&
            !intr.furniture.some((f) => isFurnitureSolid(f.kind) && f.tx === c.tx && f.ty === c.ty)) {
          spawnTx = c.tx;
          spawnTy = c.ty;
          break;
        }
      }
    }
    this.player.x = (spawnTx + 0.5) * TILE_SIZE;
    this.player.y = (spawnTy + 0.55) * TILE_SIZE;
    this.syncPlayerPrevPos();
    this.player.dir = 'up';
    // Position spouse(s) & children neatly if entering player's house
    const spouseIds = this.getSpouseIds();
    if (intr.ownerType === 'player' && spouseIds.length > 0) {
      let placedIdx = 0;
      for (const spId of spouseIds) {
        const sp = this.village.villagers.find((v) => v.id === spId);
        if (!sp || sp.livesAtPlayerHome === false) continue;
        sp.x = (Math.floor(intr.roomW / 2) + 1.5 - placedIdx * 1.1) * TILE_SIZE;
        sp.y = (Math.floor(intr.roomH / 2) - 0.6 + (placedIdx % 2) * 0.8) * TILE_SIZE;
        sp.dir = 'down';
        placedIdx += 1;
      }
      let insideIdx = 0;
      this.family.children.forEach((c) => {
        if (c.alive === false) return;
        // Only position children who are physically inside the house — never drag outdoor children back in!
        if (c.isInsideHouse === true) {
          c.x = (3 + insideIdx * 1.4) * TILE_SIZE;
          c.y = (3.4 + (insideIdx % 2) * 0.6) * TILE_SIZE;
          insideIdx += 1;
        }
      });
    }
    sound.playClick();
    this.showToast(`Entered ${intr.name}`);
    this.saveGame();
    this.emitHud();
  }

  private isSafeOutdoorPosition(wx: number, wy: number): boolean {
    const tx = Math.floor(wx / TILE_SIZE);
    const ty = Math.floor(wy / TILE_SIZE);
    if (tx < 1 || ty < 1 || tx >= this.world.width - 1 || ty >= this.world.height - 1) return false;
    const tile = this.world.tiles[ty * this.world.width + tx];
    if (isWaterTile(tile) || tile === TileType.MOUNTAIN) return false;
    const pCol = getPlayerCollider(wx, wy);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = tx + dx;
        const ny = ty + dy;
        if (nx < 0 || ny < 0 || nx >= this.world.width || ny >= this.world.height) continue;
        const objId = this.world.objectGrid[ny * this.world.width + nx];
        if (objId === -1) continue;
        const obj = this.objectById.get(objId);
        if (!obj || !obj.solid) continue;
        const oCol = getObjectCollider(obj);
        if (oCol && aabbOverlap(pCol, oCol)) return false;
      }
    }
    return true;
  }

  private findSafeOutdoorExit(baseTx: number, baseTy: number): { x: number; y: number } {
    const preferred = [
      { x: (baseTx + 0.5) * TILE_SIZE, y: (baseTy + 1.45) * TILE_SIZE },
      { x: (baseTx + 0.5) * TILE_SIZE, y: (baseTy + 2.2) * TILE_SIZE },
      { x: (baseTx - 0.65) * TILE_SIZE, y: (baseTy + 1.1) * TILE_SIZE },
      { x: (baseTx + 1.65) * TILE_SIZE, y: (baseTy + 1.1) * TILE_SIZE },
      { x: (baseTx + 0.5) * TILE_SIZE, y: (baseTy - 0.7) * TILE_SIZE },
    ];
    for (const p of preferred) {
      if (this.isSafeOutdoorPosition(p.x, p.y)) return p;
    }
    // Spiral search outward up to radius 6 tiles
    for (let r = 1; r <= 6; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const wx = (baseTx + dx + 0.5) * TILE_SIZE;
          const wy = (baseTy + dy + 0.5) * TILE_SIZE;
          if (this.isSafeOutdoorPosition(wx, wy)) return { x: wx, y: wy };
        }
      }
    }
    return { x: this.world.spawnX, y: this.world.spawnY };
  }

  private findSafeTeleportSpot(targetX: number, targetY: number): { x: number; y: number } {
    const isSafe = (wx: number, wy: number): boolean => {
      if (!this.isSafeOutdoorPosition(wx, wy)) return false;
      const tx = Math.floor(wx / TILE_SIZE);
      const ty = Math.floor(wy / TILE_SIZE);
      const tile = this.world.tiles[ty * this.world.width + tx];
      if (tile === TileType.LAVA || tile === TileType.MOUNTAIN || isWaterTile(tile)) return false;
      const pBox = getPlayerCollider(wx, wy);
      if (isGoblinStructureBlocked(this.ecosystem.goblinTribes, pBox.left, pBox.top, pBox.right, pBox.bottom)) return false;
      if (isElfStructureBlocked(this.ecosystem.elfCiv, pBox.left, pBox.top, pBox.right, pBox.bottom)) return false;
      if (isImperialStructureBlocked(this.ecosystem.empire, pBox.left, pBox.top, pBox.right, pBox.bottom)) return false;
      return true;
    };
    if (isSafe(targetX, targetY)) return { x: targetX, y: targetY };
    const baseTx = Math.floor(targetX / TILE_SIZE);
    const baseTy = Math.floor(targetY / TILE_SIZE);
    for (let r = 1; r <= 10; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const wx = (baseTx + dx + 0.5) * TILE_SIZE;
          const wy = (baseTy + dy + 0.5) * TILE_SIZE;
          if (isSafe(wx, wy)) return { x: wx, y: wy };
        }
      }
    }
    const villageFallback = this.findSafeOutdoorExit(this.village.centerTx, this.village.centerTy);
    if (isSafe(villageFallback.x, villageFallback.y)) return villageFallback;
    return this.findSafeOutdoorExit(Math.floor(this.world.spawnX / TILE_SIZE), Math.floor(this.world.spawnY / TILE_SIZE));
  }

  public exitInterior(): void {
    if (!this.activeInteriorId) return;
    const intr = this.interiors.get(this.activeInteriorId);
    // Block walking straight out of the prison cell while still imprisoned
    if (intr?.isPrisonCell && this.ecosystem.empire?.law.playerPrison.jailed) {
      this.showToast('Sel terkunci! Tidur di kasur sel untuk melewati waktu, tunggu hukuman habis, bayar denda, atau coba kabur.');
      return;
    }
    this.activeInteriorId = null;
    this.selectedTile = null;
    this.sleepPrompt = null;
    this.player.fishingTimer = 0;
    this.player.fishingTarget = null;
    if (intr?.exitWorldX !== undefined && intr?.exitWorldY !== undefined) {
      this.player.x = intr.exitWorldX;
      this.player.y = intr.exitWorldY;
    } else if (this.outdoorPos && this.isSafeOutdoorPosition(this.outdoorPos.x, this.outdoorPos.y)) {
      this.player.x = this.outdoorPos.x;
      this.player.y = this.outdoorPos.y;
    } else if (intr) {
      const safe = this.findSafeOutdoorExit(intr.outdoorTx, intr.outdoorTy);
      this.player.x = safe.x;
      this.player.y = safe.y;
    } else {
      this.player.x = this.world.spawnX;
      this.player.y = this.world.spawnY;
    }
    this.syncPlayerPrevPos();
    this.outdoorPos = null;
    this.player.isSwimming = false;
    this.player.inShallowWater = false;
    this.player.isDiving = false;
    this.player.diveTimer = 0;
    this.player.inBoat = false;
    this.player.oxygen = this.player.maxOxygen;
    this.activityBar = null;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.dir = 'down';
    this.syncPlayerChildrenState(false);
    this.hudSlowCacheDirty = true;
    this.centerCameraImmediate();
    sound.playClick();
    this.saveGame();
    this.emitHud();
  }

  public ensureOrEnterCulturalDoor(interiorId: string): void {
    let intr = this.interiors.get(interiorId);
    const door = this.pendingWorldDoorMap.get(interiorId);
    if (!intr && door) {
      const initialLit = door.permanentLight || isNightHour(this.minute);
      intr = createCulturalInterior({
        id: door.id,
        name: door.label,
        culture: door.culture,
        socialTier: door.socialTier,
        faction: door.faction,
        settlementId: door.settlementId,
        houseType: door.houseType,
        outdoorTx: door.outdoorTx,
        outdoorTy: door.outdoorTy,
        exitWorldX: door.exitX,
        exitWorldY: door.exitY,
        ownerName: door.ownerName,
        isRestricted: door.isRestricted,
        initialLampLit: initialLit,
      });
      this.interiors.set(door.id, intr);
      const chestFurn = intr.furniture.find((f) => f.kind === 'chest' && f.chestId);
      if (chestFurn?.chestId && !this.chests.has(chestFurn.chestId)) {
        const loot: (InventorySlot | null)[] = new Array(CHEST_SIZE).fill(null);
        loot[0] = {
          item: door.culture === 'high_elf' ? 'crystal' : door.culture === 'dark_elf' ? 'shadow_fang' : door.culture === 'goblin' ? 'copper_ore' : door.culture === 'imperial' ? 'gold_ore' : 'berry',
          count: door.socialTier === 'royal' ? 3 : 2,
        };
        loot[1] = {
          item: door.socialTier === 'royal' || door.socialTier === 'noble' ? 'healing_potion' : 'wood_plank',
          count: 2,
        };
        this.chests.set(chestFurn.chestId, loot);
      }
    } else if (intr && door) {
      // Ensure exact door exit coordinates stay synced without recreating the interior
      intr.exitWorldX = door.exitX;
      intr.exitWorldY = door.exitY;
    }

    if (!intr) {
      this.enterInterior(interiorId);
      return;
    }

    // Homeowner reaction when entering private restricted houses uninvited
    if (intr.isTrespassRestricted && intr.settlementId) {
      const wPop = this.ecosystem.livingWorld?.worldPopulation;
      const resident = wPop?.npcs.find((n) => n.alive && n.settlementId === intr.settlementId && n.lifeStage !== 'child');
      const fac = this.ecosystem.livingWorld?.factions.find((f) => f.id === intr!.faction);
      const rel = fac?.playerRelation ?? 0;
      if (resident && isNightHour(this.minute) && (resident.friendship ?? 0) < 35 && rel < 35) {
        if (!resident.memory) resident.memory = { timesTalked: 0, tradesDone: 0, helpedCount: 0, giftsReceived: 0 };
        resident.memory.witnessedTrespass = true;
        resident.friendship = Math.max(-100, (resident.friendship ?? 0) - 8);
        resident.speechText = 'Hei! Keluar atau jangan sentuh barangku malam-malam!';
        resident.speechTimer = 4.2;
        this.showBanner('raid', `${resident.name} Curiga!`, 'Kamu masuk ke rumah warga pada malam hari tanpa izin.');
      } else if (resident && ((resident.friendship ?? 0) >= 35 || rel >= 35)) {
        this.showToast(`${resident.name}: "Selamat datang, sahabat! Silakan istirahat."`);
      }
    }

    this.enterInterior(interiorId);
  }

  private getSettlementNameById(settlementId: string): string {
    if (settlementId === 'player_elaria') return 'Desa Elaria';
    const vs = this.civilization.settlements.find((s) => s.id === settlementId);
    if (vs) return vs.name;
    const imp = this.ecosystem.empire?.locations.find((l) => l.id === settlementId);
    if (imp) return imp.name;
    const kd = this.ecosystem.livingWorld?.kingdoms.find((k) => k.id === settlementId);
    if (kd) return kd.name;
    const elf = this.ecosystem.elfCiv?.settlements.find((e) => e.id === settlementId);
    if (elf) return elf.name;
    const gob = this.ecosystem.goblinTribes.find((t) => t.id === settlementId);
    if (gob) return gob.name;
    return 'Wilayah Elaria';
  }

  private buildCurrentActiveWorldNpcSnapshot() {
    if (!this.activeWorldNpcId) return null;
    const wPop = this.ecosystem.livingWorld?.worldPopulation;
    if (!wPop) return null;
    const npc = wPop.npcs.find((n) => n.id === this.activeWorldNpcId && n.alive);
    if (!npc) return null;
    const familyNames = wPop.npcs
      .filter((other) => other.alive && other.id !== npc.id && other.familyId === npc.familyId)
      .map((other) => `${other.name} (${WORLD_NPC_ROLE_LABELS[other.role]})`);
    return buildActiveWorldNpcSnapshot(npc, {
      roleLabel: WORLD_NPC_ROLE_LABELS[npc.role],
      settlementName: this.getSettlementNameById(npc.settlementId),
      familyNames,
      lw: this.ecosystem.livingWorld,
      empire: this.ecosystem.empire,
      elfCiv: this.ecosystem.elfCiv,
      goblinTribes: this.ecosystem.goblinTribes,
      day: this.day,
      minute: this.minute,
      season: this.season,
      weather: this.weather,
    });
  }

  public openWorldNpc(worldNpcId: string): void {
    const wPop = this.ecosystem.livingWorld?.worldPopulation;
    const npc = wPop?.npcs.find((n) => n.id === worldNpcId && n.alive);
    if (!npc) return;
    if (this.demonGodContractState.globalFearActive) {
      this.showToast(`${npc.name} lari ketakutan melihat aura Dewa Iblismu!`);
      return;
    }
    ensureNpcShopAndMemory(npc, this.day);
    npc.facingLeft = this.player.x < npc.x;
    this.activeWorldNpcId = npc.id;
    sound.playClick();
    this.emitHud();
  }

  public closeWorldNpc(): void {
    this.activeWorldNpcId = null;
    this.emitHud();
  }

  public talkWorldNpc(worldNpcId: string): void {
    const npc = this.ecosystem.livingWorld?.worldPopulation?.npcs.find((n) => n.id === worldNpcId && n.alive);
    if (!npc) return;
    ensureNpcShopAndMemory(npc, this.day);
    npc.friendship = Math.min(100, (npc.friendship ?? 0) + 4);
    if (npc.memory) {
      npc.memory.timesTalked += 1;
      npc.memory.lastAction = 'Berbincang ramah dengan pemain';
    }
    const fac = this.ecosystem.livingWorld?.factions.find((f) => f.id === npc.faction);
    if (fac && npc.memory && npc.memory.timesTalked % 2 === 1) {
      fac.playerRelation = Math.min(100, fac.playerRelation + 1);
    }
    sound.playClick();
    this.showToast(`Hubungan dengan ${npc.name} meningkat (+4 Pertemanan).`);
    this.saveGame();
    this.emitHud();
  }

  public giftWorldNpc(worldNpcId: string, slotIdx: number): void {
    const npc = this.ecosystem.livingWorld?.worldPopulation?.npcs.find((n) => n.id === worldNpcId && n.alive);
    const slot = this.inventory[slotIdx];
    if (!npc || !slot || slot.count <= 0) return;
    ensureNpcShopAndMemory(npc, this.day);
    const def = ITEMS[slot.item];
    const gain = def.rarity === 'epic' ? 22 : def.rarity === 'rare' ? 14 : 8;
    npc.friendship = Math.min(100, (npc.friendship ?? 0) + gain);
    if (npc.memory) {
      npc.memory.giftsReceived += 1;
      npc.memory.lastAction = `Menerima hadiah ${def.name}`;
      if (gain >= 14) npc.memory.witnessedTrespass = false;
    }
    const fac = this.ecosystem.livingWorld?.factions.find((f) => f.id === npc.faction);
    if (fac) fac.playerRelation = Math.min(100, fac.playerRelation + 2);
    this.removeItemAt(slotIdx, 1);
    sound.playCoin();
    this.showToast(`${npc.name} menyukai ${def.name}! (+${gain} Pertemanan)`);
    this.saveGame();
    this.emitHud();
  }

  public acceptWorldNpcQuest(worldNpcId: string): void {
    const npc = this.ecosystem.livingWorld?.worldPopulation?.npcs.find((n) => n.id === worldNpcId && n.alive);
    if (!npc || !npc.activeQuest || npc.activeQuest.done) return;
    npc.activeQuest.accepted = true;
    sound.playClick();
    this.showToast(`Misi diterima: ${npc.activeQuest.title}`);
    this.saveGame();
    this.emitHud();
  }

  public completeWorldNpcQuest(worldNpcId: string): void {
    const npc = this.ecosystem.livingWorld?.worldPopulation?.npcs.find((n) => n.id === worldNpcId && n.alive);
    const q = npc?.activeQuest;
    if (!npc || !q || q.done) return;
    if (this.countItem(q.itemId) < q.needed) {
      this.showToast(`Butuh ${q.needed}× ${ITEMS[q.itemId]?.name ?? q.itemId}.`);
      return;
    }
    this.consumeItem(q.itemId, q.needed);
    this.player.coins += q.rewardGold;
    q.done = true;
    npc.friendship = Math.min(100, (npc.friendship ?? 0) + 18);
    if (npc.memory) {
      npc.memory.helpedCount += 1;
      npc.memory.witnessedTrespass = false;
      npc.memory.lastAction = `Menyelesaikan misi ${q.title}`;
    }
    const fac = this.ecosystem.livingWorld?.factions.find((f) => f.id === npc.faction);
    if (fac) fac.playerRelation = Math.min(100, fac.playerRelation + q.rewardRep);
    sound.playFanfare();
    this.showBanner('achievement', `Misi Selesai!`, `${npc.name} memberimu +${q.rewardGold}g & +${q.rewardRep} Reputasi!`);
    this.saveGame();
    this.emitHud();
  }

  public requestBuyWorldNpcItem(worldNpcId: string, itemId: ItemId, qty = 1): void {
    if (this.tradeProcessing) return;
    const npc = this.ecosystem.livingWorld?.worldPopulation?.npcs.find((n) => n.id === worldNpcId && n.alive);
    if (!npc) return;
    ensureNpcShopAndMemory(npc, this.day);
    const rel = getNpcDiplomacyRelation(npc, this.ecosystem.livingWorld, this.ecosystem.empire, this.ecosystem.elfCiv, this.ecosystem.goblinTribes);
    const lock = getNpcTradeLockReason(npc, rel);
    if (lock) {
      this.showToast(lock);
      return;
    }
    const entry = npc.shopStock?.find((s) => s.item === itemId);
    if (!entry || entry.count <= 0) {
      this.showToast('Stok barang habis.');
      return;
    }
    const p = computeWorldNpcPrices(npc, itemId, entry.basePrice, entry.count, {
      lw: this.ecosystem.livingWorld,
      empire: this.ecosystem.empire,
      diplomacyRel: rel,
      day: this.day,
      season: this.season,
    });
    const q = Math.max(1, Math.min(entry.count, Math.floor(qty)));
    const total = p.buyPrice * q;
    const err =
      this.player.coins < total
        ? 'Gold tidak mencukupi.'
        : this.getAvailableSpace(itemId) < q
          ? 'Ruang inventory tidak cukup.'
          : undefined;
    this.pendingTrade = {
      id: `trade_${this.tradeSeq++}`,
      kind: 'buy_world_npc',
      itemId,
      quantity: q,
      maxQuantity: entry.count,
      unitPrice: p.buyPrice,
      totalPrice: total,
      currentGold: this.player.coins,
      resultingGold: this.player.coins - total,
      worldNpcId: npc.id,
      merchantName: `${npc.name} (${WORLD_NPC_ROLE_LABELS[npc.role]})`,
      stockAvailable: entry.count,
      isRareOrImportant: false,
      requiresExtraConfirm: false,
      warningReasons: [],
      status: 'pending',
      errorMessage: err,
    };
    sound.playClick();
    this.emitHud();
  }

  public requestSellToWorldNpc(worldNpcId: string, slotIdx: number, qty?: number): void {
    if (this.tradeProcessing) return;
    const npc = this.ecosystem.livingWorld?.worldPopulation?.npcs.find((n) => n.id === worldNpcId && n.alive);
    const slot = this.inventory[slotIdx];
    if (!npc || !slot || slot.count <= 0) return;
    const rel = getNpcDiplomacyRelation(npc, this.ecosystem.livingWorld, this.ecosystem.empire, this.ecosystem.elfCiv, this.ecosystem.goblinTribes);
    const lock = getNpcTradeLockReason(npc, rel);
    if (lock) {
      this.showToast(lock);
      return;
    }
    const def = ITEMS[slot.item];
    const p = computeWorldNpcPrices(npc, slot.item, def.buyPrice ?? def.sellPrice * 2, 3, {
      lw: this.ecosystem.livingWorld,
      empire: this.ecosystem.empire,
      diplomacyRel: rel,
      day: this.day,
      season: this.season,
    });
    const q = Math.max(1, Math.min(slot.count, Math.floor(qty ?? slot.count)));
    const total = p.sellPrice * q;
    const check = this.isItemImportantOrRare(slot.item);
    this.pendingTrade = {
      id: `trade_${this.tradeSeq++}`,
      kind: 'sell_world_npc',
      itemId: slot.item,
      quantity: q,
      maxQuantity: slot.count,
      unitPrice: p.sellPrice,
      totalPrice: total,
      currentGold: this.player.coins,
      resultingGold: this.player.coins + total,
      inventorySlotIdx: slotIdx,
      remainingItemCount: slot.count - q,
      worldNpcId: npc.id,
      merchantName: `${npc.name} (${WORLD_NPC_ROLE_LABELS[npc.role]})`,
      isRareOrImportant: check.rare,
      requiresExtraConfirm: check.extraConfirm,
      warningReasons: check.reasons,
      status: 'pending',
    };
    sound.playClick();
    this.emitHud();
  }

  public expandActivePlayerHouse(): void {
    if (!this.activeInteriorId) return;
    const intr = this.interiors.get(this.activeInteriorId);
    if (!intr || intr.ownerType !== 'player') return;
    if (intr.level >= 3) {
      this.showToast('House is already fully expanded!');
      return;
    }
    const costGold = intr.level * 120;
    const costWood = 10;
    if (this.player.coins < costGold || this.countItem('wood') < costWood) {
      this.showToast(`Need ${costGold}g & ${costWood} Wood to expand.`);
      return;
    }
    this.player.coins -= costGold;
    this.consumeItem('wood', costWood);
    expandPlayerInterior(intr);
    sound.playFanfare();
    this.showToast(`Expanded ${intr.name} to Lv.${intr.level}!`);
    this.saveGame();
    this.emitHud();
  }

  private checkTheftWitness(): void {
    const intr = this.activeInteriorId ? this.interiors.get(this.activeInteriorId) : null;
    if (!intr || intr.ownerType !== 'village') return;
    const owner = intr.ownerId ? this.village.villagers.find((v) => v.id === intr.ownerId) : null;
    // Check realistic sight/sound radius outdoors near the house
    const hx = (intr.outdoorTx + 0.5) * TILE_SIZE;
    const hy = (intr.outdoorTy + 0.5) * TILE_SIZE;
    const witness = this.village.villagers.find(
      (v) =>
        (v.id === owner?.id && Math.hypot(v.x - hx, v.y - hy) < 190) ||
        (v.profession === 'guard' && Math.hypot(v.x - hx, v.y - hy) < 220)
    );
    if (witness) {
      this.village.reputation = Math.max(-100, this.village.reputation - 14);
      this.crimeAlertTimer = 45;
      if (owner) {
        owner.trust = Math.max(0, owner.trust - 18);
        owner.angryTimer = 35;
      }
      witness.angryTimer = 35;
      sound.playHit();
      this.showBanner('raid', 'Caught Stealing!', `${witness.name} saw you! Village Reputation dropped (-14).`);
    } else {
      this.showToast('Took items quietly... nobody saw you.');
    }
  }

  public openSleepPrompt(bedKind: FurnitureKind): void {
    const intr = this.activeInteriorId ? this.interiors.get(this.activeInteriorId) : null;
    if (!intr) return;
    const allowed =
      intr.ownerType === 'player' ||
      Boolean(intr.isPrisonCell) ||
      (intr.ownerId !== null && this.getSpouseIds().includes(intr.ownerId));
    if (!allowed) {
      this.showToast("That's a villager's bed. Build your own house to sleep!");
      return;
    }
    const q = getBedQuality(bedKind);
    const rec = getBedRecovery(q);
    // Block sleep if hostile monsters are actively close outside the house door
    let blockedReason: string | null = null;
    const hx = (intr.outdoorTx + 0.5) * TILE_SIZE;
    const hy = (intr.outdoorTy + 0.5) * TILE_SIZE;
    if (this.monsters.some((m) => Math.hypot(m.x - hx, m.y - hy) < 120)) {
      blockedReason = 'Hostile monsters are attacking nearby!';
    }
    this.sleepPrompt = {
      bedQuality: q,
      bedLabel: rec.label,
      hpGainPct: rec.hpPct,
      staminaGainPct: rec.staminaPct,
      blockedReason,
    };
    sound.playClick();
    this.emitHud();
  }

  public cancelSleep(): void {
    this.sleepPrompt = null;
    this.emitHud();
  }

  public confirmSleep(): void {
    if (!this.sleepPrompt || this.sleepPrompt.blockedReason || this.sleepFade > 0) return;
    const rec = getBedRecovery(this.sleepPrompt.bedQuality);
    this.sleepPrompt = null;
    sound.playRest();
    this.sleepFade = 0.01;
    this.sleepCallback = () => {
      this.advanceToNextDay();
      this.player.hp = Math.min(this.player.maxHp, Math.max(this.player.hp, Math.round(this.player.maxHp * (rec.hpPct / 100))));
      this.player.stamina = Math.min(this.player.maxStamina, Math.round(this.player.maxStamina * (rec.staminaPct / 100)));
      this.player.hunger = Math.min(this.player.maxHunger, Math.max(this.player.hunger, 72 + rec.hungerBonus));
      this.player.thirst = Math.min(this.player.maxThirst, Math.max(this.player.thirst, 75));
      this.saveGame();
      this.showToast(`${this.season}, Day ${this.day} — Slept well in your ${rec.label}!`);
      this.emitHud();
    };
  }

  public restUntilDawn(): void {
    // Kept strictly for internal compatibility; gameplay now uses Beds via openSleepPrompt()!
    this.openSleepPrompt('bed_simple');
  }

  public donateToGuardian(itemId: ItemId, count = 2): void {
    const have = this.countItem(itemId);
    if (have <= 0) {
      this.showToast(`No ${ITEMS[itemId].name} available.`);
      return;
    }
    const give = Math.min(have, count);
    if (!donateToGuardianProject(this.village, itemId, give)) {
      this.showToast('The Guardian project does not need that item right now.');
      return;
    }
    this.consumeItem(itemId, give);
    const contrib = addContribution(this.civilization, give * 4);
    sound.playCraft();
    this.showToast(
      contrib.promoted
        ? `Added ${give}× ${ITEMS[itemId].name}! Promoted to ${contrib.promoted}!`
        : `Added ${give}× ${ITEMS[itemId].name} to the Village Guardian project!`
    );
    if (contrib.monument) {
      this.showBanner('achievement', 'Hero Monument Erected!', 'Elaria Village honored your deeds with a stone monument.');
    }
    this.saveGame();
    this.emitHud();
  }

  public repairBuilding(buildingId: number): void {
    if (this.countItem('wood') < 3 || this.countItem('stone') < 2) {
      this.showToast('Need 3 Wood & 2 Stone to repair this building.');
      return;
    }
    if (!repairVillageBuilding(this.village, buildingId)) return;
    this.consumeItem('wood', 3);
    this.consumeItem('stone', 2);
    const contrib = addContribution(this.civilization, 12);
    sound.playBuildHammer();
    this.showToast(
      contrib.promoted
        ? `Repaired building! Promoted to ${contrib.promoted}!`
        : 'Repaired village building! Reputation +6.'
    );
    this.saveGame();
    this.emitHud();
  }

  public setMapSettings(next: Partial<MapSettings>): void {
    this.mapSettings = { ...this.mapSettings, ...next };
    this.saveGame();
    this.emitHud();
  }

  public foundPlayerKingdom(name: string): void {
    const k = this.civilization.playerKingdom ?? createEmptyPlayerKingdom();
    if (k.founded) {
      this.showToast(`${k.name} is already founded!`);
      return;
    }
    if (this.player.coins < 80 || this.countItem('wood') < 10) {
      this.showToast('Need 80g & 10 Wood to found your settlement.');
      return;
    }
    this.player.coins -= 80;
    this.consumeItem('wood', 10);
    k.founded = true;
    k.name = name.trim().slice(0, 18) || 'New Elaria';
    k.centerTx = Math.floor(this.player.x / TILE_SIZE);
    k.centerTy = Math.floor(this.player.y / TILE_SIZE);
    k.population = Math.max(2, 2 + this.getSpouseIds().length + this.family.children.length);
    k.buildingsCount = Math.max(1, Array.from(this.interiors.values()).filter((i) => i.ownerType === 'player').length);
    this.civilization.playerKingdom = k;
    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'expansion',
      title: `Founded ${k.name}!`,
      detail: 'A new settlement has risen under your leadership.',
    });
    sound.playAchievement();
    this.showBanner('achievement', `Founded ${k.name}!`, 'Appoint officials & guide your settlement toward a Kingdom.');
    this.saveGame();
    this.emitHud();
  }

  public appointOfficial(role: OfficialRole, villagerId: string): void {
    const k = this.civilization.playerKingdom;
    if (!k || !k.founded) return;
    k.officials[role] = villagerId;
    const v = this.village.villagers.find((x) => x.id === villagerId);
    sound.playClick();
    this.showToast(`Appointed ${v?.name ?? 'Villager'} as ${role.replace('_', ' ')}.`);
    this.saveGame();
    this.emitHud();
  }

  public setKingdomPolicy<K extends keyof GovernancePolicies>(key: K, value: GovernancePolicies[K]): void {
    const k = this.civilization.playerKingdom;
    if (!k || !k.founded) return;
    setKingdomPolicyValue(k, key, value);
    sound.playClick();
    this.showToast(`Updated policy: ${key} → ${value}.`);
    this.saveGame();
    this.emitHud();
  }

  public investInKingdom(): void {
    const k = this.civilization.playerKingdom;
    if (!k || !k.founded) return;
    if (this.player.coins < 50) {
      this.showToast('Need 50g to invest into treasury.');
      return;
    }
    this.player.coins -= 50;
    k.treasury += 50;
    addContribution(this.civilization, 10);
    sound.playPickup(true);
    this.showToast(`Deposited 50g into ${k.name}'s treasury.`);
    this.saveGame();
    this.emitHud();
  }

  public upgradeKingdomStage(): void {
    const k = this.civilization.playerKingdom;
    if (!k || !k.founded) return;
    const idx = KINGDOM_STAGE_ORDER.indexOf(k.stage);
    if (idx < 0 || idx >= KINGDOM_STAGE_ORDER.length - 1) {
      this.showToast(`${k.name} has already reached Kingdom status!`);
      return;
    }
    const nextStage = KINGDOM_STAGE_ORDER[idx + 1];
    const req = KINGDOM_STAGE_REQUIREMENTS[nextStage];
    if (k.population < req.pop || k.buildingsCount < req.buildings || k.treasury < req.treasury || k.security < req.security) {
      this.showToast(`Need Pop ${req.pop}, Buildings ${req.buildings}, Treasury ${req.treasury}g, Security ${req.security}.`);
      return;
    }
    k.treasury -= Math.round(req.treasury * 0.4);
    k.stage = nextStage;
    addContribution(this.civilization, 60);
    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'expansion',
      title: `${k.name} Became a ${req.label}!`,
      detail: `Your realm ascended to ${req.label} rank!`,
    });
    sound.playAchievement();
    this.showBanner('achievement', `${k.name} is now a ${req.label}!`, 'Your leadership reshapes the realm.');
    this.saveGame();
    this.emitHud();
  }

  public askSpouseToCook(id: string): void {
    const sp = this.village.villagers.find((v) => v.id === id && v.marriedToPlayer);
    if (!sp) return;
    // Must consume REAL food ingredients from player bag (never conjure free food!)
    const rawItems: ItemId[] = ['raw_fish', 'raw_meat', 'carrot', 'potato', 'tomato', 'berry'];
    const found = rawItems.find((it) => this.countItem(it) >= 1);
    if (!found) {
      this.showToast(`${sp.name} needs an ingredient (fish, meat, veggie, or berry) in your bag to cook!`);
      return;
    }
    this.consumeItem(found, 1);
    const meal: ItemId =
      found === 'raw_fish'
        ? 'cooked_fish'
        : found === 'raw_meat'
          ? 'cooked_meat'
          : found === 'berry'
            ? 'berry_juice'
            : 'vegetable_soup';
    this.addItem(meal, 1, true);
    sp.spouseTask = 'cook';
    sp.spouseActivity = `Cooking ${ITEMS[meal].name}`;
    sp.affection = Math.min(100, (sp.affection ?? sp.trust) + 6);
    sound.playCraft();
    this.showToast(`${sp.name} cooked ${ITEMS[meal].name} using your ${ITEMS[found].name}!`);
    this.saveGame();
    this.emitHud();
  }

  public askSpouseToFarm(id: string): void {
    const sp = this.village.villagers.find((v) => v.id === id && v.marriedToPlayer);
    if (!sp) return;
    let watered = 0;
    for (const fp of this.farmPlots.values()) {
      if (!fp.watered) {
        fp.watered = true;
        this.world.tiles[fp.ty * this.world.width + fp.tx] = TileType.WATERED_SOIL;
        this.chunks.markTileDirty(fp.tx, fp.ty);
        watered += 1;
        if (watered >= 6) break;
      }
    }
    sp.spouseTask = 'farm';
    sp.spouseActivity = watered > 0 ? 'Watering garden crops' : 'Tending soil';
    sp.affection = Math.min(100, (sp.affection ?? sp.trust) + 5);
    sound.playSplash();
    this.showToast(
      watered > 0
        ? `${sp.name} watered ${watered} farm plot(s)!`
        : `${sp.name} checked the garden — all plots are already watered.`
    );
    this.saveGame();
    this.emitHud();
  }

  public eatTogetherWithSpouse(id: string): void {
    const sp = this.village.villagers.find((v) => v.id === id && v.marriedToPlayer);
    if (!sp) return;
    const foodIdx = this.inventory.findIndex((s) => s && ITEMS[s.item].category === 'food');
    if (foodIdx === -1) {
      this.showToast('Bring food in your bag to share a meal.');
      return;
    }
    const foodName = ITEMS[this.inventory[foodIdx]!.item].name;
    this.removeItemAt(foodIdx, 1);
    this.player.hunger = Math.min(this.player.maxHunger, this.player.hunger + 30);
    this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + 25);
    sp.affection = Math.min(100, (sp.affection ?? sp.trust) + 10);
    sp.jealousy = Math.max(0, (sp.jealousy ?? 0) - 10);
    sp.spouseActivity = 'Sharing a warm meal';
    sound.playEat();
    this.showToast(`Shared ${foodName} with ${sp.name}! (+30 Hunger, +10 Affection)`);
    this.saveGame();
    this.emitHud();
  }

  public spendTimeWithSpouse(id: string): void {
    const sp = this.village.villagers.find((v) => v.id === id && v.marriedToPlayer);
    if (!sp) return;
    sp.affection = Math.min(100, (sp.affection ?? sp.trust) + 8);
    sp.trust = Math.min(100, sp.trust + 5);
    sp.jealousy = Math.max(0, (sp.jealousy ?? 0) - 12);
    this.family.familyProgress = Math.min(100, this.family.familyProgress + 8);
    sp.spouseActivity = 'Relaxing with family';
    sound.playPickup(true);
    this.showToast(`Spent quality time with ${sp.name}! (+8 Affection)`);
    this.saveGame();
    this.emitHud();
  }

  public talkToVillager(id: string): void {
    const v = this.village.villagers.find((x) => x.id === id);
    if (!v) return;
    const lw = this.ecosystem.livingWorld;
    const imperialRecognized = this.civilization.imperialHero?.status === 'recognized';
    const wantedLevel = this.village.criminalRecord?.wantedLevel ?? 0;
    const reaction = getAntiHeroReactionLine(lw, wantedLevel, imperialRecognized, v.name);
    const realismLine = getVillagerGrudgeOrRumorLine(v, lw);
    const isKing = this.isPlayerKing();
    const angryGuard = isKing && v.profession === 'guard' && (v.angryTimer ?? 0) > 0;
    if (v.enslavedByPlayer) {
      v.dialogue = v.marriedToPlayer
        ? `${v.name} tersenyum lembut: "Meski ikatanku bermula dari segel gelap, aku akan tetap mendampingimu."`
        : `${v.name} menunduk patuh: "Apa perintahmu hari ini, Tuan?"`;
    } else if (angryGuard) {
      v.dialogue = `${v.name} menggeram tertahan: "Yang Mulia, hamba tidak berani melawan Anda... namun warga desa sedang resah!"`;
    } else if (isKing) {
      v.dialogue = `${v.name} membungkuk hormat: "Selamat datang, Raja Kaisar yang agung!"`;
    } else if (reaction) {
      v.dialogue = reaction;
    } else if (realismLine) {
      v.dialogue = realismLine;
    }
    if (v.lastTalkDay === this.day) {
      this.showToast(
        angryGuard
          ? `${v.name} tampak kesal, namun tidak berani menyentuh Raja!`
          : isKing && !v.enslavedByPlayer
          ? 'Selamat datang, Raja Kaisar yang agung!'
          : reaction ?? realismLine ?? `${v.name} tersenyum hangat — ngobrol lagi besok!`
      );
      return;
    }
    v.lastTalkDay = this.day;
    const trustGain = v.enslavedByPlayer ? 8 : wantedLevel >= 3 ? 2 : 6;
    v.trust = Math.min(100, v.trust + trustGain);
    this.village.reputation = Math.min(100, this.village.reputation + (wantedLevel >= 3 ? 0 : 1));
    if (v.marriedToPlayer) this.family.familyProgress = Math.min(100, this.family.familyProgress + 12);
    sound.playClick();
    this.showToast(
      reaction
        ? `${reaction} (+${trustGain} Trust)`
        : `Ngobrol dengan ${v.name} (+${trustGain} Trust)`
    );
    this.saveGame();
    this.emitHud();
  }

  public giftVillager(id: string, itemId: ItemId): void {
    const v = this.village.villagers.find((x) => x.id === id);
    if (!v) return;
    if (v.lastGiftDay === this.day) {
      this.showToast(`${v.name} already received a gift today.`);
      return;
    }
    if (this.countItem(itemId) < 1) {
      this.showToast(`You don't have ${ITEMS[itemId].name}.`);
      return;
    }
    this.consumeItem(itemId, 1);
    v.lastGiftDay = this.day;
    const isLike = v.likes.includes(itemId);
    const isDislike = v.dislikes.includes(itemId);
    const gain = isLike ? 18 : isDislike ? -8 : 8;
    v.trust = Math.max(0, Math.min(100, v.trust + gain));
    this.village.reputation = Math.max(-100, Math.min(100, this.village.reputation + (isLike ? 4 : isDislike ? -2 : 2)));
    if (v.marriedToPlayer && gain > 0) this.family.familyProgress = Math.min(100, this.family.familyProgress + 14);
    sound.playPickup(isLike);
    this.showToast(isLike ? `${v.name} LOVES ${ITEMS[itemId].name}! (+${gain} Trust)` : isDislike ? `${v.name} didn't like that... (${gain} Trust)` : `Gifted ${ITEMS[itemId].name} to ${v.name} (+${gain} Trust)`);
    this.saveGame();
    this.emitHud();
  }

  public completeVillagerQuest(id: string): void {
    const v = this.village.villagers.find((x) => x.id === id);
    if (!v || v.personalQuestDone || !v.personalQuestItem || !v.personalQuestCount) return;
    if (this.countItem(v.personalQuestItem) < v.personalQuestCount) {
      this.showToast(`Need ${v.personalQuestCount}× ${ITEMS[v.personalQuestItem].name}.`);
      return;
    }
    this.consumeItem(v.personalQuestItem, v.personalQuestCount);
    v.personalQuestDone = true;
    v.trust = Math.min(100, v.trust + 20);
    this.village.reputation = Math.min(100, this.village.reputation + 8);
    this.player.coins += 65;
    sound.playFanfare();
    this.showToast(`Completed ${v.name}'s request! +65g & +20 Trust!`);
    this.saveGame();
    this.emitHud();
  }

  private getSpouseIds(): string[] {
    if (Array.isArray(this.family.spouseIds) && this.family.spouseIds.length > 0) return this.family.spouseIds;
    return this.family.spouseId ? [this.family.spouseId] : [];
  }

  public inviteVillager(id: string): void {
    const v = this.village.villagers.find((x) => x.id === id);
    if (!v) return;
    if (v.lastInviteDay === this.day) {
      this.showToast(`You already invited ${v.name} today.`);
      return;
    }
    v.lastInviteDay = this.day;
    v.trust = Math.min(100, v.trust + 10);
    v.affection = Math.min(100, (v.affection ?? v.trust) + 12);
    sound.playPickup(true);
    this.showToast(`Invited ${v.name} to visit! (+10 Trust, +12 Affection)`);
    this.saveGame();
    this.emitHud();
  }

  public toggleSpouseHome(id: string): void {
    const v = this.village.villagers.find((x) => x.id === id);
    if (!v || !v.marriedToPlayer) return;
    v.livesAtPlayerHome = v.livesAtPlayerHome === false;
    this.showToast(
      v.livesAtPlayerHome
        ? `${v.name} moved into your home.`
        : `${v.name} will stay in their village house and visit daily.`
    );
    this.saveGame();
    this.emitHud();
  }

  private recordVillageCrime(
    kind: 'assault' | 'murder' | 'abduction' | 'enslavement',
    victimName: string,
    repDelta: number,
    wantedDelta: number,
    bountyDelta: number,
    moralDelta: number,
    summary: string
  ): void {
    if (!this.village.criminalRecord) this.village.criminalRecord = createInitialCriminalRecord();
    const cr = this.village.criminalRecord;
    if (kind === 'assault') cr.assaults += 1;
    if (kind === 'murder') cr.murders += 1;
    if (kind === 'abduction') cr.abductions += 1;
    if (kind === 'enslavement') cr.enslavements += 1;
    cr.wantedLevel = Math.min(5, cr.wantedLevel + wantedDelta);
    cr.bounties += bountyDelta;
    cr.lastCrimeDay = this.day;
    cr.history.unshift(`Hari ${this.day}: ${summary} (${victimName})`);
    if (cr.history.length > 12) cr.history.length = 12;

    this.village.reputation = Math.max(-100, this.village.reputation + repDelta);
    this.crimeAlertTimer = Math.max(this.crimeAlertTimer, 18 + cr.wantedLevel * 8);

    const lw = this.ecosystem.livingWorld;
    if (lw) {
      adjustMoralAlignment(lw, moralDelta, summary);
      lw.moralAlignment.identityLabel = getAntiHeroIdentityLabel(
        lw,
        this.civilization.imperialHero?.status === 'recognized'
      );
      adjustFactionRelation(lw, 'village', Math.round(repDelta * 0.7));
    }
    const bm = this.ecosystem.blackMarket;
    if (bm) {
      bm.crimeHeat = Math.min(100, bm.crimeHeat + wantedDelta * 14);
      bm.bountyGold += bountyDelta;
      bm.network.reputation = Math.min(100, bm.network.reputation + wantedDelta * 5);
      bm.network.influence = Math.min(100, bm.network.influence + wantedDelta * 3);
    }

    // Trigger witness fear & guard hostility across village
    for (const other of this.village.villagers) {
      if (other.enslavedByPlayer || other.marriedToPlayer) continue;
      if (other.profession === 'guard') {
        other.angryTimer = Math.max(other.angryTimer ?? 0, 22);
        other.emotionalState = 'angry';
      } else {
        other.fearOfPlayer = Math.min(100, (other.fearOfPlayer ?? 0) + wantedDelta * 12);
        if (kind === 'murder' || kind === 'abduction') {
          other.emotionalState = 'afraid';
          other.griefTimer = Math.max(other.griefTimer ?? 0, 20);
          other.griefNote = `${summary}: ${victimName}`;
        }
      }
    }

    // Record family/social grudge & spread rumor across village and living world
    const victimVillager = this.village.villagers.find((vv) => vv.name === victimName);
    if (victimVillager) {
      recordSocialGrudge({
        kind,
        victim: victimVillager,
        village: this.village,
        lw,
        bm,
        day: this.day,
        summary,
      });
    }

    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'crime',
      title: `Kejahatan: ${summary}`,
      detail: `${victimName} menjadi korban. Reputasi desa ${repDelta}, Buronan +${bountyDelta}g.`,
    });

    const wrathDelta =
      kind === 'murder'
        ? 34
        : kind === 'enslavement'
          ? 26
          : kind === 'abduction'
            ? 22
            : 12;
    const escalation = addDivineWrath(this.civilization, wrathDelta, summary);
    if (escalation === 'stage1_warning') {
      this.triggerDivineStage1Warning(summary);
    } else if (escalation === 'stage2_manifest') {
      this.tryManifestDivine();
    }
    if (this.civilization.royalRule?.isKing) {
      this.adjustRoyalUnrest(kind === 'murder' ? 24 : 12, `Kejahatan Raja: ${summary}`);
    }
  }

  public harmVillager(id: string): void {
    const v = this.village.villagers.find((x) => x.id === id);
    if (!v) return;
    const usesPoison = this.countItem('nightshade_poison') > 0;
    const dmg = usesPoison ? 38 : 24;
    v.hp = Math.max(10, v.hp - dmg);
    v.trust = Math.max(0, v.trust - 22);
    v.fearOfPlayer = Math.min(100, (v.fearOfPlayer ?? 0) + 35);
    v.criminalGrudge = Math.min(100, (v.criminalGrudge ?? 0) + 30);
    v.emotionalState = 'afraid';
    if (usesPoison) this.consumeItem('nightshade_poison', 1);
    this.recordVillageCrime(
      'assault',
      v.name,
      -10,
      1,
      45,
      -10,
      usesPoison ? 'Meracuni warga' : 'Menyerang warga'
    );
    sound.playBreak();
    this.showBanner(
      'raid',
      `Menyerang ${v.name}!`,
      usesPoison ? 'Racun Bayangan melemahkan target. Penjaga desa mulai bergerak!' : 'Warga ketakutan dan penjaga segera mengejarmu!'
    );
    this.saveGame();
    this.emitHud();
  }

  public killVillager(id: string): void {
    const idx = this.village.villagers.findIndex((x) => x.id === id);
    if (idx === -1) return;
    const v = this.village.villagers[idx];
    const hasPoison = this.countItem('nightshade_poison') > 0;
    if (!hasPoison) {
      this.showToast('Butuh 1× Racun Bayangan (beli di Pasar Gelap) untuk membunuh warga.');
      return;
    }
    this.consumeItem('nightshade_poison', 1);
    const lootGold = Math.max(25, Math.round(v.gold * 0.75) + 40);
    this.player.coins += lootGold;
    this.village.villagers.splice(idx, 1);
    this.recordNpcDeath(v, 'Dibunuh dengan Racun Bayangan');
    if (v.spouseVillagerId) {
      const partner = this.village.villagers.find((x) => x.id === v.spouseVillagerId);
      if (partner) partner.spouseVillagerId = undefined;
    }
    this.recordVillageCrime(
      'murder',
      v.name,
      -28,
      2,
      180,
      -26,
      'Pembunuhan warga'
    );
    this.village.raidWarningDay = this.day + 1;
    sound.playBreak();
    this.showBanner(
      'raid',
      `${v.name} Tewas!`,
      `Merampas +${lootGold}g. Desa berkabung, penjaga bermusuhan, patroli & alarm diaktifkan!`
    );
    this.saveGame();
    this.emitHud();
  }

  public abductVillagerByPlayer(id: string): void {
    const idx = this.village.villagers.findIndex((x) => x.id === id);
    if (idx === -1) return;
    const v = this.village.villagers[idx];
    if (v.marriedToPlayer) {
      this.showToast('Tidak bisa menculik pasanganmu sendiri.');
      return;
    }
    if (this.countItem('abduction_contract') < 1) {
      this.showToast('Butuh 1× Kontrak Penculikan (beli di Pasar Gelap).');
      return;
    }
    this.consumeItem('abduction_contract', 1);
    v.abductedByPlayer = true;
    v.enslavedByPlayer = false;
    v.livesAtPlayerHome = false;
    v.fearOfPlayer = 100;
    v.trust = Math.max(0, v.trust - 45);
    this.village.villagers.splice(idx, 1);
    if (this.ecosystem.blackMarket) {
      this.ecosystem.blackMarket.captives.unshift({
        id: `pcap_${this.day}_${v.id}`,
        name: v.name,
        ageStage: v.lifeStage === 'elder' ? 'elder' : 'adult',
        source: 'bandit_robbery',
        originFaction: 'village',
        originName: 'Desa Elaria',
        captorLabel: 'Kamu (Player)',
        linkedMarketId: this.ecosystem.blackMarket.sites[0]?.id ?? 'bm_outskirts',
        ransomGold: 130 + v.gold,
        blackMarketValue: 210 + v.gold,
        dayCaptured: this.day,
        clueFound: true,
        status: 'held',
        familyNote: `${v.name} (${v.profession}) diculik dari Desa Elaria.`,
        mapTx: Math.floor(this.player.x / TILE_SIZE),
        mapTy: Math.floor(this.player.y / TILE_SIZE),
      });
    }
    this.recordVillageCrime(
      'abduction',
      v.name,
      -22,
      2,
      140,
      -20,
      'Penculikan warga'
    );
    sound.playBreak();
    this.showBanner(
      'raid',
      `${v.name} Diculik!`,
      'Tawanan dikirim ke tab Tawanan di Pasar Gelap. Penjaga desa kini memburumu!'
    );
    this.saveGame();
    this.emitHud();
  }

  public enslaveVillager(id: string): void {
    const v = this.village.villagers.find((x) => x.id === id);
    if (!v) return;
    if (v.enslavedByPlayer) {
      this.showToast(`${v.name} sudah menjadi budak milikmu.`);
      return;
    }
    if (this.countItem('slavery_seal') < 1) {
      this.showToast('Butuh 1× Segel Perbudakan (beli di Pasar Gelap).');
      return;
    }
    this.consumeItem('slavery_seal', 1);
    v.enslavedByPlayer = true;
    v.abductedByPlayer = false;
    v.livesAtPlayerHome = true;
    v.romanceable = true;
    if ((v.ageDays ?? 0) >= 16) {
      v.ageDays = 6;
      v.lifeStage = 'adult';
      v.retired = false;
    }
    v.slaveTask = 'farm';
    v.trust = Math.max(v.trust, 25);
    v.fearOfPlayer = 90;
    v.dialogue = `${v.name} mengenakan segel perbudakan. "Apa perintahmu hari ini, Tuan?"`;
    this.recordVillageCrime(
      'enslavement',
      v.name,
      -24,
      2,
      155,
      -22,
      'Perbudakan warga'
    );
    sound.playBreak();
    this.showBanner(
      'raid',
      `${v.name} Diperbudak`,
      'Ia kini milikmu: bisa ditugaskan bekerja atau dinikahi di menu warga/keluarga.'
    );
    this.saveGame();
    this.emitHud();
  }

  public setSlaveTask(
    id: string,
    task: 'idle' | 'farm' | 'haul' | 'guard' | 'craft' | 'assassinate' | 'bodyguard'
  ): void {
    const v = this.village.villagers.find((x) => x.id === id && x.enslavedByPlayer);
    if (!v) return;
    v.slaveTask = task;
    if (!Array.isArray(v.slaveStash)) v.slaveStash = [];
    if (task === 'farm') {
      let tilled = 0;
      const baseTx = Math.floor((v.homeX || this.player.x) / TILE_SIZE);
      const baseTy = Math.floor((v.homeY || this.player.y) / TILE_SIZE);
      for (let r = 1; r <= 4 && tilled < 3; r++) {
        for (let dy = -r; dy <= r && tilled < 3; dy++) {
          for (let dx = -r; dx <= r && tilled < 3; dx++) {
            const tx = baseTx + dx;
            const ty = baseTy + dy;
            if (tx < 1 || ty < 1 || tx >= this.world.width - 1 || ty >= this.world.height - 1) continue;
            const idx = ty * this.world.width + tx;
            const t = this.world.tiles[idx];
            if (t !== TileType.GRASS && t !== TileType.DIRT) continue;
            if (this.world.objectGrid[idx] !== -1) continue;
            const key = `${tx},${ty}`;
            if (this.farmPlots.has(key)) continue;
            this.world.tiles[idx] = TileType.TILLED_SOIL;
            this.modifiedTileMap.set(key, TileType.TILLED_SOIL);
            this.farmPlots.set(key, { tx, ty, cropId: null, progress: 0, watered: false, fertilized: false });
            this.chunks.markTileDirty(tx, ty);
            tilled += 1;
          }
        }
      }
      let watered = 0;
      for (const fp of this.farmPlots.values()) {
        if (!fp.watered) {
          fp.watered = true;
          this.world.tiles[fp.ty * this.world.width + fp.tx] = TileType.WATERED_SOIL;
          this.modifiedTileMap.set(`${fp.tx},${fp.ty}`, TileType.WATERED_SOIL);
          this.chunks.markTileDirty(fp.tx, fp.ty);
          watered += 1;
          if (watered >= 4) break;
        }
      }
      const cropItem = v.profession === 'farmer' ? 'carrot' : 'wheat';
      addToSlaveStash(v, cropItem, 2);
      this.showToast(
        `${v.name} menggarap lahan & menyetor hasil panen${tilled > 0 ? ` (mencangkul ${tilled} petak)` : ''}${watered > 0 ? ` (menyiram ${watered} petak)` : ''}.`
      );
    } else if (task === 'haul') {
      addToSlaveStash(v, 'wood', 3);
      addToSlaveStash(v, 'stone', 2);
      this.showToast(`${v.name} mengumpulkan material ke setoran budak (+3 Wood, +2 Stone).`);
    } else if (task === 'craft') {
      addToSlaveStash(v, 'wood_plank', 2);
      addToSlaveStash(v, 'rope', 1);
      this.showToast(`${v.name} membuat barang & menyimpan hasilnya di setoran budak.`);
    } else if (task === 'bodyguard') {
      if (!this.activeInteriorId) {
        const safe = this.findSafeTeleportSpot(this.player.x + 28, this.player.y + 18);
        v.x = safe.x;
        v.y = safe.y;
      }
      v.hp = v.maxHp;
      v.dialogue = `${v.name} berdiri siaga di sisimu. "Saya akan melindungimu dari setiap ancaman, Tuan!"`;
      this.showToast(`${v.name} kini menjadi Pengawal pribadi & siap menyerang ancaman!`);
    } else if (task === 'guard') {
      this.village.gold += 4;
      this.showToast(`${v.name} berjaga mengamankan rumah & lahanmu.`);
    } else {
      this.showToast(`Tugas ${v.name} diubah ke: ${task}.`);
    }
    this.saveGame();
    this.emitHud();
  }

  public collectSlaveStash(id: string): void {
    const v = this.village.villagers.find((x) => x.id === id && x.enslavedByPlayer);
    if (!v || !Array.isArray(v.slaveStash) || v.slaveStash.length === 0) {
      this.showToast('Setoran budak masih kosong.');
      return;
    }
    const summary: string[] = [];
    for (const entry of v.slaveStash) {
      if (entry.count <= 0) continue;
      const ok = this.addItem(entry.itemId, entry.count, true);
      if (!ok) {
        this.spawnDrop(entry.itemId, entry.count, this.player.x, this.player.y);
      }
      summary.push(`${entry.count}x ${ITEMS[entry.itemId].name}`);
    }
    v.slaveStash = [];
    sound.playPickup(true);
    this.showToast(`Setoran ${v.name} diambil: ${summary.slice(0, 3).join(', ')}.`);
    this.saveGame();
    this.emitHud();
  }

  public orderSlaveAssassinate(slaveId: string, targetVillagerId: string): void {
    const slave = this.village.villagers.find((x) => x.id === slaveId && x.enslavedByPlayer);
    const tIdx = this.village.villagers.findIndex((x) => x.id === targetVillagerId);
    if (!slave || tIdx === -1) return;
    const target = this.village.villagers[tIdx];
    if (target.id === slave.id || target.marriedToPlayer || target.enslavedByPlayer) {
      this.showToast('Target tidak valid untuk perintah ini.');
      return;
    }
    slave.slaveTask = 'assassinate';
    slave.slaveTargetId = target.id;
    const lootGold = Math.max(20, Math.round(target.gold * 0.65) + 25);
    this.player.coins += lootGold;
    addToSlaveStash(slave, 'bone', 1);
    if (target.profession === 'guard') {
      // Guards NEVER die permanently — they surrender in terror!
      target.hp = 1;
      target.surrendered = true;
      target.surrenderTimer = 35;
      target.activity = 'surrendering';
      target.emotionalState = 'afraid';
      this.recordVillageCrime('assault', target.name, -14, 1, 80, -14, `Serangan suruhan (${slave.name})`);
      this.showBanner('raid', `${target.name} Menyerah!`, `${slave.name} melumpuhkan penjaga hingga ketakutan dan menyerah.`);
    } else {
      this.village.villagers.splice(tIdx, 1);
      this.recordNpcDeath(target, `Dibunuh suruhan (${slave.name})`);
      if (target.spouseVillagerId) {
        const partner = this.village.villagers.find((x) => x.id === target.spouseVillagerId);
        if (partner) partner.spouseVillagerId = undefined;
      }
      this.recordVillageCrime('murder', target.name, -24, 2, 160, -24, `Pembunuhan suruhan (${slave.name})`);
      this.showBanner('raid', `${target.name} Disingkirkan`, `${slave.name} menjalankan perintah (+${lootGold}g). Wanted Level meningkat!`);
    }
    sound.playBreak();
    this.saveGame();
    this.emitHud();
  }

  public proposeToVillager(id: string): void {
    const v = this.village.villagers.find((x) => x.id === id);
    if (!v || (!v.romanceable && !v.enslavedByPlayer)) return;
    const spouseIds = this.getSpouseIds();
    if (spouseIds.includes(v.id) || v.marriedToPlayer) {
      this.showToast(`You are already married to ${v.name}!`);
      return;
    }
    const minTrust = v.enslavedByPlayer ? 20 : 55;
    if (v.trust < minTrust) {
      this.showToast(`Build Trust to ${minTrust}+ first (now ${v.trust}).`);
      return;
    }
    const playerHouse = Array.from(this.interiors.values()).find((i) => i.ownerType === 'player');
    if (!playerHouse || !playerHouse.furniture.some((f) => isBedKind(f.kind))) {
      this.showToast('Build a player house with a Bed first!');
      return;
    }
    if (this.countItem('wedding_ring') < 1) {
      this.showToast('Craft or buy a Starlight Ring first!');
      return;
    }

    // Dynamic personality-based acceptance when already married (no hard monogamy cap!)
    const trait = v.personalityTrait ?? 'accepting';
    if (spouseIds.length > 0 && trait === 'traditional' && v.trust < 75) {
      v.jealousy = Math.min(100, (v.jealousy ?? 0) + 18);
      this.showToast(`${v.name} values traditional vows and wants higher Trust (75+) first.`);
      this.emitHud();
      return;
    }

    this.consumeItem('wedding_ring', 1);
    v.marriedToPlayer = true;
    v.livesAtPlayerHome = true;
    if ((v.ageDays ?? 0) >= 16) {
      v.ageDays = 6;
      v.lifeStage = 'adult';
      v.retired = false;
    }
    v.affection = Math.min(100, (v.affection ?? v.trust) + 25);
    const nextIds = [...spouseIds, v.id];
    this.family.spouseIds = nextIds;
    this.family.spouseId = nextIds[0] ?? v.id;
    if (!this.family.marriedDay) this.family.marriedDay = this.day;
    this.family.familyProgress = Math.min(100, this.family.familyProgress + 16);
    ensureFamilyLineage(this.family, this.village.villagers, this.day, this.playerName);

    // Dynamic social reactions from existing spouses (accepting / indifferent / jealous)
    let reactionNote = `${v.name} joined your family!`;
    if (spouseIds.length > 0) {
      for (const existingId of spouseIds) {
        const sp = this.village.villagers.find((x) => x.id === existingId);
        if (!sp) continue;
        const spTrait = sp.personalityTrait ?? 'accepting';
        if (spTrait === 'traditional' || spTrait === 'romantic') {
          sp.jealousy = Math.min(100, (sp.jealousy ?? 0) + (spTrait === 'traditional' ? 22 : 14));
          sp.trust = Math.max(0, sp.trust - 6);
          reactionNote = `${sp.name} felt some jealousy, while ${v.name} smiled warmly.`;
        } else {
          sp.affection = Math.min(100, (sp.affection ?? sp.trust) + 4);
          reactionNote = `${sp.name} warmly welcomed ${v.name} into the household!`;
        }
      }
    }

    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'marriage',
      title: `Wedding: ${v.name}`,
      detail: reactionNote,
    });
    sound.playAchievement();
    this.showBanner('achievement', `Married ${v.name}!`, reactionNote);
    this.saveGame();
    this.emitHud();
  }

  public setChildName(name: string): void {
    if (!this.family.pendingChildName) return;
    const spouseIds = this.getSpouseIds();
    const spouse =
      this.village.villagers.find((v) => v.id === spouseIds[spouseIds.length - 1]) ??
      this.village.villagers.find((v) => v.id === this.family.spouseId);
    const trimmed = name.trim().slice(0, 14) || 'Luma';
    const childId = `child_${Date.now()}`;
    const intr = Array.from(this.interiors.values()).find((i) => i.ownerType === 'player');
    const heroRoll = rollPlayerChildHeroPotential(this.civilization);
    const exitPos = this.findSafeChildExit(intr ?? null, this.family.children.length);
    this.family.children.push({
      id: childId,
      name: trimmed,
      stage: 'baby',
      ageDays: 0,
      birthDay: this.day,
      appearance: makeDefaultChildAppearance(this.player.appearance, spouse?.appearance ?? this.player.appearance, this.family.children.length),
      bond: 20,
      lastInteractedDay: this.day,
      x: intr ? 3.5 * TILE_SIZE : this.player.x,
      y: intr ? 3.5 * TILE_SIZE : this.player.y,
      parentIds: spouse ? ['player', spouse.id] : ['player'],
      parentNames: spouse ? ['You', spouse.name] : ['You'],
      isHeroPotential: heroRoll.isHeroPotential,
      heroPower: heroRoll.heroPower,
      heroTitle: heroRoll.heroTitle,
      heroAwakened: false,
      parentIsSlave: Boolean(spouse?.enslavedByPlayer),
      generation: 1,
      childrenIds: [],
      alive: true,
      isInsideHouse: Boolean(intr),
      homeId: intr?.id,
      homeTx: intr?.outdoorTx ?? Math.floor(this.player.x / TILE_SIZE),
      homeTy: intr?.outdoorTy ?? Math.floor(this.player.y / TILE_SIZE),
      worldX: exitPos.x,
      worldY: exitPos.y,
      canRoamOutside: !intr,
      reasonBlocked: intr ? 'baby_resting' : 'ok_outside',
    });
    console.debug('[ChildSpawn]', {
      childId,
      name: trimmed,
      homeCoords: intr ? [intr.outdoorTx, intr.outdoorTy] : null,
      worldCoords: [Math.round(exitPos.x), Math.round(exitPos.y)],
      isInsideHouse: Boolean(intr),
      reasonBlocked: intr ? 'baby_resting' : 'ok_outside',
    });
    if (spouse) {
      spouse.childrenIds = [...(spouse.childrenIds ?? []), childId];
    }
    this.family.pendingChildName = false;
    this.family.familyProgress = 0;
    ensureFamilyLineage(this.family, this.village.villagers, this.day, this.playerName);
    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'birth',
      title: `Birth of ${trimmed}${heroRoll.isHeroPotential ? ' ★' : ''}`,
      detail: heroRoll.isHeroPotential
        ? `Bayi ${trimmed} lahir membawa bakat Pahlawan tersembunyi (${heroRoll.heroTitle ?? 'Pewaris Cahaya'})!`
        : spouse
          ? `A joyful newborn arrived to you and ${spouse.name}.`
          : `Welcome home, ${trimmed}!`,
    });
    sound.playAchievement();
    if (heroRoll.isHeroPotential) {
      const targetX = intr ? (intr.outdoorTx + 0.5) * TILE_SIZE : this.player.x;
      const targetY = intr ? (intr.outdoorTy + 0.5) * TILE_SIZE : this.player.y;
      this.triggerDivineBeam(targetX, targetY, `Berkah Dewa · ${trimmed}`, 6.5);
    }
    this.showToast(
      heroRoll.isHeroPotential
        ? `Selamat! ${trimmed} lahir membawa BAKAT PAHLAWAN (${heroRoll.heroTitle})!`
        : `Welcome home, baby ${trimmed}!`
    );
    this.saveGame();
    this.emitHud();
  }

  public interactWithChild(
    childId: string,
    action: 'talk' | 'play' | 'feed' | 'command_patrol' | 'command_trade' | 'visit'
  ): void {
    const child = this.family.children.find((c) => c.id === childId);
    if (!child) return;
    if (child.alive === false) {
      this.showToast(`${child.name} telah berpulang... Kenanglah dirinya di Makam Elaria.`);
      return;
    }
    if (action === 'feed') {
      const foodIdx = this.inventory.findIndex((s) => s && ITEMS[s.item].category === 'food');
      if (foodIdx === -1) {
        this.showToast('You need food in your bag to feed your child.');
        return;
      }
      this.removeItemAt(foodIdx, 1);
      child.bond = Math.min(100, child.bond + 15);
      this.showToast(`Fed ${child.name}! (+15 Bond)`);
    } else if (action === 'play') {
      child.bond = Math.min(100, child.bond + 10);
      this.showToast(`Played with ${child.name}! (+10 Bond)`);
    } else if (action === 'command_patrol') {
      child.lastCommand = `Menjaga Desa (H${this.day})`;
      child.bond = Math.min(100, child.bond + 4);
      this.village.reputation = Math.min(100, this.village.reputation + 2);
      this.showToast(`${child.name} (${child.professionLabel ?? 'Pahlawan'}) berangkat menjaga keamanan desa!`);
    } else if (action === 'command_trade') {
      if (child.lastInteractedDay === this.day && child.lastCommand?.startsWith('Dagang')) {
        this.showToast(`${child.name} sudah menyerahkan hasil dagang hari ini.`);
        return;
      }
      const profit = 25 + Math.floor(child.bond * 0.25);
      this.player.coins += profit;
      child.lastCommand = `Dagang +${profit}g (H${this.day})`;
      child.bond = Math.min(100, child.bond + 5);
      sound.playCoin();
      this.showToast(`${child.name} (${child.professionLabel ?? 'Pedagang'}) menyetor hasil dagang keluarga (+${profit}g)!`);
    } else if (action === 'visit') {
      const isGrown = child.stage === 'adult' || child.stage === 'elder';
      const ownHomeNote = child.ownHomeBuildingId ? ' dari rumahku sendiri' : '';
      const heroNote = child.villageRecognizedHero ? ' Warga desa mengakuiku sebagai Pahlawan pelindung!' : '';
      const roleMsg = isGrown
        ? `"Ayah/Ibu! Aku menjalankan tugasku sebagai ${child.professionLabel ?? 'Warga'}${ownHomeNote}${child.married && child.spouseName ? ` bersama ${child.spouseName}` : ''}.${heroNote}"`
        : `"Halo Ayah/Ibu! Aku senang sekali bisa bertemu denganmu!"`;
      this.npcDialogue = { name: `${child.name} (Gen-${child.generation ?? 1})`, text: roleMsg };
      this.showToast(`${child.name}: ${roleMsg}`);
    } else {
      const isGrown = child.stage === 'adult' || child.stage === 'elder';
      child.bond = Math.min(100, child.bond + 6);
      this.showToast(
        isGrown
          ? `Ngobrol dengan ${child.name} (${child.professionLabel ?? 'Dewasa'})! (+6 Bond)`
          : `Talked with ${child.name}! (+6 Bond)`
      );
    }
    child.lastInteractedDay = this.day;
    ensureFamilyLineage(this.family, this.village.villagers, this.day, this.playerName);
    sound.playPickup(false);
    this.saveGame();
    this.emitHud();
  }

  private getPlayerHomeInterior(): HouseInterior | null {
    for (const intr of this.interiors.values()) {
      if (intr.ownerType === 'player') return intr;
    }
    return null;
  }

  private findSafeChildExit(
    home: HouseInterior | null,
    offsetIdx = 0
  ): { x: number; y: number; reasonBlocked?: string } {
    const baseTx = home ? home.outdoorTx : Math.floor(this.player.x / TILE_SIZE);
    const baseTy = home ? home.outdoorTy : Math.floor(this.player.y / TILE_SIZE);

    if (home && home.exitWorldX !== undefined && home.exitWorldY !== undefined) {
      const ox = home.exitWorldX + ((offsetIdx % 3) - 1) * 18;
      const oy = home.exitWorldY + 12 + Math.floor(offsetIdx / 3) * 14;
      if (this.isSafeOutdoorPosition(ox, oy)) return { x: ox, y: oy };
    }

    // Check front of house door first, then radius 1-3 tiles around the house
    const preferred = [
      { x: (baseTx + 0.5) * TILE_SIZE + ((offsetIdx % 3) - 1) * 18, y: (baseTy + 1.55) * TILE_SIZE },
      { x: (baseTx + 0.5) * TILE_SIZE, y: (baseTy + 2.2) * TILE_SIZE },
      { x: (baseTx - 0.8) * TILE_SIZE, y: (baseTy + 1.2) * TILE_SIZE },
      { x: (baseTx + 1.8) * TILE_SIZE, y: (baseTy + 1.2) * TILE_SIZE },
    ];
    for (const p of preferred) {
      if (this.isSafeOutdoorPosition(p.x, p.y)) return { x: p.x, y: p.y };
    }
    for (let r = 1; r <= 3; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const wx = (baseTx + dx + 0.5) * TILE_SIZE;
          const wy = (baseTy + dy + 0.5) * TILE_SIZE;
          if (this.isSafeOutdoorPosition(wx, wy)) return { x: wx, y: wy };
        }
      }
    }
    const fallback = this.findSafeOutdoorExit(baseTx, baseTy);
    return { x: fallback.x, y: fallback.y, reasonBlocked: 'door_blocked_fallback' };
  }

  private getChildHomeInterior(c: ChildState): HouseInterior | null {
    if (typeof c.ownHomeBuildingId === 'number') {
      const ownIntr = this.interiors.get(`village_b_${c.ownHomeBuildingId}`);
      if (ownIntr) return ownIntr;
    }
    return this.getPlayerHomeInterior();
  }

  private allocateIndependentHouseForChild(c: ChildState, offsetIdx = 0): void {
    // Reuse already registered building if still present
    if (typeof c.ownHomeBuildingId === 'number') {
      const existing = this.village.buildings.find((b) => b.id === c.ownHomeBuildingId);
      if (existing) {
        c.homeId = `village_b_${existing.id}`;
        c.homeTx = existing.tx;
        c.homeTy = existing.ty;
        this.ensureVillageInteriors();
        return;
      }
    }

    const isHero = Boolean(
      c.isHeroPotential ||
        c.heroAwakened ||
        c.adultRole === 'true_hero' ||
        c.adultRole === 'ordinary_hero' ||
        c.villageRecognizedHero
    );
    const bType: VillageBuildingType = isHero
      ? 'stone_house'
      : c.adultRole === 'merchant'
        ? 'merchant_house'
        : 'small_house';
    const def = VILLAGE_BUILDING_DEFS[bType];

    let site = findBuildSite(this.village, this.world);
    if (!site) {
      // Deterministic ring fallback near village outskirts so adult child always gets a house
      const baseTx = this.village.centerTx + 7 + (offsetIdx % 3) * 4;
      const baseTy = this.village.centerTy + 5 + Math.floor(offsetIdx / 3) * 4;
      site = {
        tx: Math.max(4, Math.min(this.world.width - 5, baseTx)),
        ty: Math.max(4, Math.min(this.world.height - 5, baseTy)),
      };
    }

    const buildingId = this.village.nextBuildingId++;
    const newBuilding = {
      id: buildingId,
      type: bType,
      tx: site.tx,
      ty: site.ty,
      stage: 4,
      progress: 100,
      hp: def.maxHp,
      maxHp: def.maxHp,
      ownerId: null,
      interiorId: `village_b_${buildingId}`,
      needsWood: def.wood,
      needsStone: def.stone,
      needsPlanks: def.planks,
      woodDelivered: def.wood,
      stoneDelivered: def.stone,
      planksDelivered: def.planks,
    };
    this.village.buildings.push(newBuilding);
    this.ensureVillageInteriors();

    c.ownHomeBuildingId = buildingId;
    c.homeId = `village_b_${buildingId}`;
    c.homeTx = site.tx;
    c.homeTy = site.ty;

    const ownIntr = this.interiors.get(`village_b_${buildingId}`) ?? null;
    const exit = this.findSafeChildExit(ownIntr, offsetIdx);
    c.worldX = exit.x;
    c.worldY = exit.y;
    c.roamTargetX = exit.x;
    c.roamTargetY = exit.y;
    c.isInsideHouse = false;
    c.canRoamOutside = true;
    c.reasonBlocked = exit.reasonBlocked ?? 'ok_outside';
    this.chunks.markTileDirty(site.tx, site.ty);
  }

  private syncPlayerChildrenState(migrateOnly = false): void {
    const playerHome = this.getPlayerHomeInterior();
    const playerHomeTx = playerHome?.outdoorTx ?? Math.floor(this.world.spawnX / TILE_SIZE);
    const playerHomeTy = playerHome?.outdoorTy ?? Math.floor(this.world.spawnY / TILE_SIZE);

    this.family.children.forEach((c, idx) => {
      if (typeof c.birthDay !== 'number') c.birthDay = Math.max(0, this.day - c.ageDays);
      c.id = ensureFixedEntityId(c.id, 'child', `child_${c.birthDay}_${idx}`);
      c.name = ensureFixedEntityName(c.name, c.id, 'child');

      if (c.alive === false || c.deathRecorded) {
        c.alive = false;
        c.deathRecorded = true;
        c.isInsideHouse = false;
        c.canRoamOutside = false;
        c.reasonBlocked = 'deceased';
        return;
      }

      // Adult/elder children live in their own registered house instead of player's home
      const isGrown = c.stage === 'adult' || c.stage === 'elder';
      if (isGrown) {
        if (typeof c.ownHomeBuildingId !== 'number' || !this.village.buildings.some((b) => b.id === c.ownHomeBuildingId)) {
          this.allocateIndependentHouseForChild(c, idx);
        } else {
          const ownB = this.village.buildings.find((b) => b.id === c.ownHomeBuildingId)!;
          c.homeId = `village_b_${ownB.id}`;
          c.homeTx = ownB.tx;
          c.homeTy = ownB.ty;
        }
      } else {
        if (!c.homeId && playerHome) c.homeId = playerHome.id;
        if (typeof c.homeTx !== 'number') c.homeTx = playerHomeTx;
        if (typeof c.homeTy !== 'number') c.homeTy = playerHomeTy;
      }

      const activeHome = this.getChildHomeInterior(c);
      const eligibleOutside = c.stage !== 'baby' || c.ageDays >= 1 || c.canRoamOutside === true;
      c.canRoamOutside = eligibleOutside;

      // Migrate legacy saves or auto-release eligible children who were never explicitly sent inside
      const needsRelease =
        eligibleOutside &&
        (c.isInsideHouse === undefined ||
          (c.isInsideHouse === true && c.reasonBlocked !== 'inside_by_choice'));

      if (needsRelease || (c.isInsideHouse === false && (typeof c.worldX !== 'number' || typeof c.worldY !== 'number'))) {
        const exit = this.findSafeChildExit(activeHome, idx);
        c.worldX = exit.x;
        c.worldY = exit.y;
        c.isInsideHouse = false;
        c.reasonBlocked = exit.reasonBlocked ?? 'ok_outside';
        console.debug('[ChildSpawn]', {
          childId: c.id,
          name: c.name,
          homeId: c.homeId,
          ownHomeBuildingId: c.ownHomeBuildingId ?? null,
          homeCoords: [c.homeTx, c.homeTy],
          worldCoords: [Math.round(c.worldX), Math.round(c.worldY)],
          isInsideHouse: c.isInsideHouse,
          reasonBlocked: c.reasonBlocked,
          migrated: migrateOnly,
        });
      } else if (c.isInsideHouse === undefined) {
        c.isInsideHouse = Boolean(activeHome);
        c.reasonBlocked = activeHome ? 'baby_resting' : 'ok_outside';
      }

      // Guarantee outdoor coordinates are always valid and never inside solid objects
      if (!c.isInsideHouse && (typeof c.worldX !== 'number' || typeof c.worldY !== 'number' || !this.isSafeOutdoorPosition(c.worldX, c.worldY))) {
        const exit = this.findSafeChildExit(activeHome, idx);
        c.worldX = exit.x;
        c.worldY = exit.y;
        c.reasonBlocked = exit.reasonBlocked ?? 'ok_outside';
      }
    });
  }

  public callChildOutside(childId: string): void {
    const idx = this.family.children.findIndex((c) => c.id === childId);
    if (idx === -1) return;
    const c = this.family.children[idx];
    if (c.alive === false || c.deathRecorded) {
      this.showToast(`${c.name} telah berpulang.`);
      return;
    }
    const home = this.getChildHomeInterior(c);
    const exit = this.findSafeChildExit(home, idx);
    c.canRoamOutside = true;
    c.isInsideHouse = false;
    c.homeId = home?.id ?? c.homeId;
    c.homeTx = home?.outdoorTx ?? c.homeTx ?? Math.floor(exit.x / TILE_SIZE);
    c.homeTy = home?.outdoorTy ?? c.homeTy ?? Math.floor(exit.y / TILE_SIZE);
    c.worldX = exit.x;
    c.worldY = exit.y;
    c.reasonBlocked = exit.reasonBlocked ?? 'ok_outside';
    c.roamTargetX = exit.x;
    c.roamTargetY = exit.y;
    console.debug('[ChildSpawn]', {
      childId: c.id,
      name: c.name,
      homeCoords: [c.homeTx, c.homeTy],
      worldCoords: [Math.round(c.worldX), Math.round(c.worldY)],
      isInsideHouse: c.isInsideHouse,
      reasonBlocked: c.reasonBlocked,
    });
    sound.playClick();
    this.showToast(`${c.name} keluar ke halaman depan rumah!`);
    this.saveGame();
    this.emitHud();
  }

  public sendChildHome(childId: string): void {
    const idx = this.family.children.findIndex((c) => c.id === childId);
    if (idx === -1) return;
    const c = this.family.children[idx];
    if (c.alive === false || c.deathRecorded) return;
    const home = this.getChildHomeInterior(c);
    if (!home) {
      this.showToast('Bangun rumah terlebih dahulu.');
      return;
    }
    c.isInsideHouse = true;
    c.homeId = home.id;
    c.x = (3 + (idx % 3) * 1.4) * TILE_SIZE;
    c.y = (3.4 + (idx % 2) * 0.6) * TILE_SIZE;
    c.reasonBlocked = 'inside_by_choice';
    console.debug('[ChildSpawn]', {
      childId: c.id,
      name: c.name,
      homeCoords: [home.outdoorTx, home.outdoorTy],
      worldCoords: c.worldX !== undefined && c.worldY !== undefined ? [Math.round(c.worldX), Math.round(c.worldY)] : null,
      isInsideHouse: c.isInsideHouse,
      reasonBlocked: c.reasonBlocked,
    });
    sound.playClick();
    this.showToast(`${c.name} kembali masuk ke dalam rumah${c.ownHomeBuildingId ? 'nya sendiri' : ''}.`);
    this.saveGame();
    this.emitHud();
  }

  private updateOutdoorPlayerChildren(dt: number): void {
    for (let i = 0; i < this.family.children.length; i++) {
      const c = this.family.children[i];
      if (c.alive === false || c.deathRecorded || c.isInsideHouse) continue;
      if (typeof c.worldX !== 'number' || typeof c.worldY !== 'number') {
        const home = this.getChildHomeInterior(c);
        const exit = this.findSafeChildExit(home, i);
        c.worldX = exit.x;
        c.worldY = exit.y;
        c.reasonBlocked = exit.reasonBlocked ?? 'ok_outside';
      }
      c.roamTimer = (c.roamTimer ?? 0) - dt;
      if (c.roamTimer <= 0 || c.roamTargetX === undefined || c.roamTargetY === undefined) {
        c.roamTimer = 2.6 + Math.random() * 2.8;
        const anchorX =
          c.lastCommand?.startsWith('Menjaga Desa') && !this.activeInteriorId
            ? this.player.x
            : ((c.homeTx ?? Math.floor(this.world.spawnX / TILE_SIZE)) + 0.5) * TILE_SIZE;
        const anchorY =
          c.lastCommand?.startsWith('Menjaga Desa') && !this.activeInteriorId
            ? this.player.y
            : ((c.homeTy ?? Math.floor(this.world.spawnY / TILE_SIZE)) + 1.8) * TILE_SIZE;
        const maxRad = c.stage === 'adult' ? 140 : c.stage === 'elder' ? 115 : 88;
        const ang = Math.random() * Math.PI * 2;
        const rad = 22 + Math.random() * (maxRad - 22);
        const tx = anchorX + Math.cos(ang) * rad;
        const ty = anchorY + Math.sin(ang) * rad;
        if (this.isSafeOutdoorPosition(tx, ty)) {
          c.roamTargetX = tx;
          c.roamTargetY = ty;
        }
      }
      const dx = (c.roamTargetX ?? c.worldX) - c.worldX;
      const dy = (c.roamTargetY ?? c.worldY) - c.worldY;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const sp = c.stage === 'adult' ? 42 : c.stage === 'elder' ? 26 : c.stage === 'child' ? 34 : 24;
        const nx = c.worldX + (dx / dist) * sp * dt;
        const ny = c.worldY + (dy / dist) * sp * dt;
        if (this.isSafeOutdoorPosition(nx, ny)) {
          c.worldX = nx;
          c.worldY = ny;
        } else {
          c.roamTimer = 0.2;
        }
      }
    }

    // Separation steering: keep outdoor children from stacking with each other or villagers
    const MIN_CHILD_SEP = 22;
    const MIN_CHILD_SEP_SQ = MIN_CHILD_SEP * MIN_CHILD_SEP;
    const MAX_CHILD_PUSH = Math.max(1.0, 40 * dt);
    const children = this.family.children;
    for (let i = 0; i < children.length; i++) {
      const a = children[i];
      if (a.alive === false || a.deathRecorded || a.isInsideHouse) continue;
      if (typeof a.worldX !== 'number' || typeof a.worldY !== 'number') continue;
      for (let j = i + 1; j < children.length; j++) {
        const b = children[j];
        if (b.alive === false || b.deathRecorded || b.isInsideHouse) continue;
        if (typeof b.worldX !== 'number' || typeof b.worldY !== 'number') continue;
        let sx = a.worldX - b.worldX;
        let sy = a.worldY - b.worldY;
        let dSq = sx * sx + sy * sy;
        if (dSq >= MIN_CHILD_SEP_SQ) continue;
        if (dSq < 0.01) {
          const ang = i * 2.39996 + j * 1.3;
          sx = Math.cos(ang);
          sy = Math.sin(ang);
          dSq = 1;
        }
        const d = Math.sqrt(dSq);
        const push = Math.min(MAX_CHILD_PUSH, (MIN_CHILD_SEP - d) * 0.45);
        const nx = (sx / d) * push;
        const ny = (sy / d) * push;
        if (this.isSafeOutdoorPosition(a.worldX + nx, a.worldY + ny)) {
          a.worldX += nx;
          a.worldY += ny;
        }
        if (this.isSafeOutdoorPosition(b.worldX - nx, b.worldY - ny)) {
          b.worldX -= nx;
          b.worldY -= ny;
        }
      }
      // Gently nudge away from nearby villagers too
      let ax = a.worldX;
      let ay = a.worldY;
      for (let vi = 0; vi < this.village.villagers.length; vi++) {
        const v = this.village.villagers[vi];
        if (v.marriedToPlayer && v.livesAtPlayerHome !== false) continue;
        const sx = ax - v.x;
        const sy = ay - v.y;
        const dSq = sx * sx + sy * sy;
        if (dSq >= 20 * 20 || dSq < 0.001) continue;
        const d = Math.sqrt(dSq);
        const push = Math.min(MAX_CHILD_PUSH * 0.7, (20 - d) * 0.35);
        const nx = ax + (sx / d) * push;
        const ny = ay + (sy / d) * push;
        if (this.isSafeOutdoorPosition(nx, ny)) {
          ax = nx;
          ay = ny;
          a.worldX = nx;
          a.worldY = ny;
        }
      }
    }
  }

  private clearCemeteryTerrainObjects(markDirty = true): void {
    const cem = this.village.cemetery;
    if (!cem) return;
    const minTx = cem.centerTx - Math.floor(cem.width / 2);
    const maxTx = minTx + cem.width - 1;
    const minTy = cem.centerTy - Math.floor(cem.height / 2);
    const maxTy = minTy + cem.height - 1;
    let removedAny = false;
    this.world.objects = this.world.objects.filter((obj) => {
      if (obj.tx < minTx || obj.tx > maxTx || obj.ty < minTy || obj.ty > maxTy) return true;
      if (this.addedObjectMap.has(`${obj.tx},${obj.ty}`)) return true;
      removedAny = true;
      return false;
    });
    if (removedAny && markDirty && this.chunks) {
      for (let ty = minTy; ty <= maxTy; ty++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          this.chunks.markTileDirty(tx, ty);
        }
      }
      this.rebuildObjectIndex();
    }
  }

  private pushOverheadLabelCandidate(
    key: object,
    id: string,
    name: string,
    nameColor: string,
    x: number,
    baseY: number,
    distSq: number,
    priority: number
  ): void {
    const singleName = getSingleDisplayName(name);
    const halfW = Math.max(14, Math.round(singleName.length * 2.55) + 2);
    const idx = this.labelCandidatesLen;
    if (idx >= 48) return;
    if (idx < this.labelCandidatesPool.length) {
      const slot = this.labelCandidatesPool[idx];
      slot.key = key;
      slot.id = id;
      slot.name = singleName;
      slot.nameColor = nameColor;
      slot.x = x;
      slot.baseY = baseY;
      slot.halfW = halfW;
      slot.distSq = distSq;
      slot.priority = priority;
    } else {
      this.labelCandidatesPool.push({
        key,
        id,
        name: singleName,
        nameColor,
        x,
        baseY,
        halfW,
        distSq,
        priority,
      });
    }
    this.labelCandidatesLen = idx + 1;
  }

  private isOverheadRectBlocked(cx: number, y: number, halfW: number, h: number): boolean {
    for (let i = 0; i < this.overheadLabelCount; i++) {
      const r = this.overheadLabelRects[i];
      if (cx + halfW > r.x1 && cx - halfW < r.x2 && y > r.y1 && y - h < r.y2) {
        return true;
      }
    }
    return false;
  }

  private reserveOverheadRect(cx: number, y: number, halfW: number, h: number): void {
    if (this.overheadLabelCount < this.overheadLabelRects.length) {
      const slot = this.overheadLabelRects[this.overheadLabelCount];
      slot.x1 = cx - halfW;
      slot.y1 = y - h;
      slot.x2 = cx + halfW;
      slot.y2 = y;
    } else if (this.overheadLabelRects.length < 32) {
      this.overheadLabelRects.push({ x1: cx - halfW, y1: y - h, x2: cx + halfW, y2: y });
    }
    if (this.overheadLabelCount < 32) this.overheadLabelCount++;
  }

  private isLabelUnderHud(
    wx: number,
    wy: number,
    camX: number,
    camY: number,
    viewWWorld: number,
    viewHWorld: number
  ): boolean {
    const sx = wx - camX;
    const sy = wy - camY;
    // Viewport bounds cull
    if (sx < 18 || sx > viewWWorld - 18 || sy < 12 || sy > viewHWorld - 10) return true;
    const ps = this.pixelScale > 0 ? this.pixelScale : 1;
    // Top HUD bar safe zone
    if (sy < 46 / ps) return true;
    // Top-right minimap safe zone
    if (sx > viewWWorld - 134 / ps && sy < 140 / ps) return true;
    // Bottom-left joystick & bottom-right ATK/USE safe zones
    const bottomEdge = viewHWorld - 118 / ps;
    if (sy > bottomEdge && (sx < 145 / ps || sx > viewWWorld - 175 / ps)) return true;
    // Center bottom hotbar safe zone
    if (sy > viewHWorld - 62 / ps) return true;
    return false;
  }

  private renderOverheadLabels(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    viewWWorld: number,
    viewHWorld: number
  ): void {
    const len = this.labelCandidatesLen;
    const now = this.worldAnimTime;
    if (len <= 0) {
      this.overheadLabelCount = 0;
      this.labelLayoutRefreshFrame = false;
      // Clean up cached label bitmaps once out of crowds so memory & FPS return cleanly
      if (this.lastCrowdSeenTime >= 0 && now - this.lastCrowdSeenTime > 3.0) {
        clearLabelBitmapCache();
        if (this.labelCandidatesPool.length > 24) this.labelCandidatesPool.length = 24;
        this.lastCrowdSeenTime = -10;
      }
      return;
    }
    this.lastCrowdSeenTime = now;

    const pool = this.labelCandidatesPool;
    // Insertion sort on active prefix with strictly transitive priority + distance-bucket + stable ID tie-breaker
    for (let i = 1; i < len; i++) {
      const cur = pool[i];
      const curBucket = (cur.distSq / 1024) | 0;
      let j = i - 1;
      while (j >= 0) {
        const prev = pool[j];
        const prevBucket = (prev.distSq / 1024) | 0;
        const shouldSwap =
          cur.priority < prev.priority ||
          (cur.priority === prev.priority &&
            (curBucket < prevBucket || (curBucket === prevBucket && cur.id < prev.id)));
        if (!shouldSwap) break;
        pool[j + 1] = prev;
        j--;
      }
      pool[j + 1] = cur;
    }

    const doRefresh = this.labelLayoutRefreshFrame;
    const MAX_DRAWN_LABELS = 14;
    if (doRefresh) {
      this.overheadLabelCount = 0;
    }

    let keptLen = 0;
    for (let i = 0; i < len; i++) {
      const c = pool[i];
      // Skip labels outside viewport or tucked behind HUD/minimap/ATK/USE/joystick
      if (this.isLabelUnderHud(c.x, c.baseY, camX, camY, viewWWorld, viewHWorld)) {
        continue;
      }

      // Deduplicate entities/labels stacked at the exact same coordinate or duplicate single name nearby
      let duplicateCoord = false;
      for (let k = 0; k < keptLen; k++) {
        const p = pool[k];
        const dx = c.x - p.x;
        const dy = c.baseY - p.baseY;
        const dSq = dx * dx + dy * dy;
        if (dSq < 18 * 18 || (c.name === p.name && dSq < 40 * 40)) {
          duplicateCoord = true;
          break;
        }
      }
      if (duplicateCoord) continue;
      if (keptLen !== i) {
        const tmp = pool[keptLen];
        pool[keptLen] = c;
        pool[i] = tmp;
      }
      keptLen++;
    }

    for (let i = 0; i < keptLen; i++) {
      const c = pool[i];
      let st = this.labelSmoothState.get(c.key);
      if (!st) {
        st = { targetOffsetY: 0, currentOffsetY: 0, visible: true, lastUpdateTime: -10 };
        this.labelSmoothState.set(c.key, st);
      }

      if (doRefresh) {
        const h = 9;
        let desiredVisible = this.overheadLabelCount < MAX_DRAWN_LABELS;
        let desiredOffsetY = 0;
        if (desiredVisible) {
          if (this.isOverheadRectBlocked(c.x, c.baseY, c.halfW, h)) {
            if (c.priority === 0 && !this.isOverheadRectBlocked(c.x, c.baseY - 9, c.halfW, h)) {
              desiredOffsetY = -9;
            } else if (c.priority === 0) {
              desiredOffsetY = 0;
            } else {
              // Hide colliding lower-priority label instead of stacking/bouncing vertically
              desiredVisible = false;
            }
          }
        }
        const canFlip = c.priority === 0 || now - st.lastUpdateTime >= 0.22;
        if (st.visible !== desiredVisible && canFlip) {
          st.visible = desiredVisible;
          st.lastUpdateTime = now;
        }
        if (st.targetOffsetY !== desiredOffsetY && canFlip) {
          st.targetOffsetY = desiredOffsetY;
          st.lastUpdateTime = now;
        }
        if (st.visible) {
          this.reserveOverheadRect(c.x, c.baseY + st.targetOffsetY, c.halfW, h);
        }
      }

      if (!st.visible) continue;
      const diff = st.targetOffsetY - st.currentOffsetY;
      if (Math.abs(diff) < 0.35) {
        st.currentOffsetY = st.targetOffsetY;
      } else {
        st.currentOffsetY += diff * 0.24;
      }
      const drawX = Math.round(c.x);
      const drawY = Math.round(c.baseY + Math.round(st.currentOffsetY));
      drawSingleNameLabel(ctx, c.name, drawX, drawY, c.nameColor, 6);
    }

    this.labelCandidatesLen = 0;
    this.labelLayoutRefreshFrame = false;
  }

  private clearDivineRealmFlags(): void {
    this.civilization.inDivineRealm = false;
    if (this.civilization.skyRealm) {
      this.civilization.skyRealm.active = false;
      this.civilization.skyRealm.inDivineRealm = false;
      this.civilization.skyRealm.lastKillerType = undefined;
    }
  }

  private handleFaint(killerOverride?: PlayerDamageSource): void {
    const killerType: PlayerDamageSource = killerOverride ?? this.lastDamageSource ?? 'unknown';
    this.civilization.lastDamageSource = killerType;

    // Never double-trigger while a transition fade is already in progress
    if (this.sleepCallback) return;

    // Dunia Iblis defeat strictly overrides normal death routing -> black smoke demon transformation ending
    if (this.demonRealmState.active) {
      this.demonRealmState.phase = 'consumed_by_smoke';
      this.demonRealmState.consumeTimer = 0;
      this.demonRealmState.portalReady = false;
      this.player.hp = 1;
      this.player.vx = 0;
      this.player.vy = 0;
      this.shakeTimer = 1.6;
      this.shakeStrength = 7;
      sound.playThunder();
      sound.playBreak();
      this.emitHud();
      return;
    }

    // Ogre defeat strictly overrides normal death routing -> giant iron cauldron cooking cutscene
    if (killerType === 'ogre') {
      resetCauldronCutsceneParticles();
      this.ogreVillageState.cauldronCutscene = { active: true, timer: 0, ended: false };
      this.player.hp = 1;
      this.player.vx = 0;
      this.player.vy = 0;
      sound.playBreak();
      this.showBanner('boss', 'TERTANGKAP OGRE!', 'Suku Ogre menyeretmu ke kawah besi raksasa...');
      this.emitHud();
      return;
    }

    // 5 Gods Duel defeat strictly overrides normal death routing / prison / Sky Realm
    if (this.demonGodContractState.fiveGodsDuelState === 'active') {
      this.finishFiveGodsDuelDefeat();
      return;
    }

    // If already inside Sky Realm, knock back to cloud checkpoint without looping
    if (this.civilization.skyRealm?.active) {
      const sr = this.civilization.skyRealm;
      sr.playerX = sr.checkpointX;
      sr.playerY = sr.checkpointY;
      this.player.hp = Math.max(10, this.player.hp);
      return;
    }

    // 0) Death caused by the 5 Secret Gods Condemnation -> non-blocking 100-day batch skip!
    if (killerType === 'five_gods') {
      if (this.centurySkipRunning) return;
      sound.playThunder();
      sound.playBreak();
      this.startCenturySkip();
      return;
    }

    // 1) ONLY death caused by Dewa routes to Alam Dewa (Sky Realm above the clouds)
    if (killerType === 'divine') {
      const withdrawMsg = withdrawDivineBoss(this.civilization, this.day);
      sound.playBreak();
      this.showToast(`Kamu tumbang di hadapan Dewa! ${withdrawMsg}`);
      this.sleepFade = 0.01;
      this.sleepCallback = () => {
        this.enterSkyRealm();
      };
      return;
    }

    // Outside Divine context: strictly guarantee inDivineRealm is cleared so player never gets stuck!
    this.clearDivineRealmFlags();

    // 2) Defeated by village Guard while wanted/criminal -> arrest into Prison (iron bars + cell bed + return teleport)
    const wanted = Math.max(
      this.village.criminalRecord?.wantedLevel ?? 0,
      this.ecosystem.empire?.law.wantedLevel ?? 0
    );
    const bounty = this.ecosystem.blackMarket?.bountyGold ?? 0;
    if (killerType === 'guard' && !this.isPlayerKing() && (wanted > 0 || bounty > 0 || this.crimeAlertTimer > 0)) {
      sound.playBreak();
      this.player.hp = Math.max(25, Math.round(this.player.maxHp * 0.25));
      this.surrenderToGuard();
      return;
    }

    // 3) All non-Divine deaths (Guard non-wanted, mobs, The Stalker, dragon, fall, hazards, etc.) -> normal camp respawn
    const sourceLabel =
      killerType === 'stalker'
        ? 'The Stalker'
        : killerType === 'guard'
          ? 'Guard Desa'
          : killerType === 'dragon'
            ? 'Naga'
            : killerType === 'goblin'
              ? 'Goblin'
              : killerType === 'elf'
                ? 'Elf'
                : killerType === 'animal'
                  ? (this.lastDamageLabel || 'Hewan liar')
                  : killerType === 'environment'
                    ? (this.lastDamageLabel || 'Bahaya alam')
                    : killerType === 'monster'
                      ? 'Monster'
                      : 'Kelelahan';
    sound.playBreak();
    this.showToast(`Kamu pingsan karena ${sourceLabel}! Kembali ke perkemahan dengan selamat.`);
    this.sleepFade = 0.01;
    this.sleepCallback = () => {
      this.clearDivineRealmFlags();
      this.advanceToNextDay();
      this.activeInteriorId = null;
      this.player.sitting = false;
      this.preSitPos = null;
      this.sittingBenchPos = null;
      this.player.x = this.world.spawnX;
      this.player.y = this.world.spawnY;
      this.player.hp = 60;
      this.player.stamina = 70;
      this.player.hunger = 60;
      this.player.thirst = 60;
      this.lastDamageSource = 'unknown';
      this.lastDamageLabel = '';
      // Gentle penalty: lose up to 2 loose wood/stone
      this.consumeItem('wood', Math.min(2, this.countItem('wood')));
      this.consumeItem('stone', Math.min(2, this.countItem('stone')));
      this.syncPlayerPrevPos();
      this.centerCameraImmediate();
      this.saveGame();
      this.emitHud();
    };
  }

  private advanceToNextDay(): void {
    if (this.lastWasNight) {
      this.onNightSurvived();
    }
    this.lastWasNight = false;
    this.village.raidActive = false;
    this.village.raidTimer = 0;
    this.day += 1;
    this.minute = 390; // 6:30 AM
    const sIdx = Math.floor((this.day - 1) / DAYS_PER_SEASON) % SEASONS.length;
    const newSeason = SEASONS[sIdx];
    if (newSeason !== this.season) {
      this.season = newSeason;
      this.chunks.setSeason(this.season);
      this.showToast(`Musim berganti menjadi ${this.season}! ${getSeasonalModifiers(this.season).ambientLabel}`);
    }
    this.regrowDailyResources();
    this.checkFiveGodsDoomDay();
    // Check 5 Secret Gods 1-day condemnation countdown
    const fgState = normalizeFiveGodsState(this.civilization.fiveGods);
    this.civilization.fiveGods = fgState;
    if (fgState.condemnationArmed && !fgState.condemnationActive && this.day >= (fgState.condemnationDay ?? this.day + 1)) {
      activateFiveGodsCondemnation(fgState, this.player.x, this.player.y);
      this.shakeTimer = 2.4;
      this.shakeStrength = 10.5;
      sound.playThunder();
      this.showBanner(
        'boss',
        'KECAMAN LIMA DEWA!',
        'Solarius, Noctyra, Tempestus, Terravorn & Aetherion mengecammu! Dunia berguncang & petir menyambar!'
      );
      pushWorldEvent(this.civilization, {
        day: this.day,
        kind: 'crime',
        title: 'Kecaman Lima Dewa Dimulai!',
        detail: fgState.reason ?? 'Lima dewa rahasia turun bersama badai petir dan gempa hebat.',
      });
    } else if (!fgState.condemnationArmed && !fgState.condemnationActive) {
      const cr = this.village.criminalRecord;
      if ((cr?.murders ?? 0) >= 3 || (cr?.enslavements ?? 0) >= 3 || (this.civilization.divineEntity?.wrath ?? 0) >= 120) {
        if (armFiveGodsCondemnation(fgState, this.day, 'Dosa berat memanggil amarah lima dewa rahasia')) {
          this.showBanner('raid', 'Firasat Buruk Langit', 'Lima suara asing bergema — penghakiman akan turun dalam 1 hari...');
        }
      }
    }
    // Morning spouse chores across all spouses & child growth
    const spouseIds = this.getSpouseIds();
    if (spouseIds.length > 0) {
      let totalGold = 0;
      for (const spId of spouseIds) {
        const spouse = this.village.villagers.find((v) => v.id === spId);
        if (!spouse) continue;
        totalGold += 14;
        this.addItem('carrot', 1, false);
        spouse.affection = Math.min(100, (spouse.affection ?? spouse.trust) + 2);
      }
      if (totalGold > 0) {
        this.player.coins += totalGold;
        this.family.familyProgress = Math.min(100, this.family.familyProgress + 16 + spouseIds.length * 6);
        const leadSpouse = this.village.villagers.find((v) => v.id === spouseIds[0]);
        if (this.family.familyProgress >= 100 && this.family.children.length < MAX_FAMILY_CHILDREN && !this.family.pendingChildName) {
          this.family.pendingChildName = true;
          this.showBanner('achievement', 'A New Life!', `${leadSpouse?.name ?? 'Your spouse'} has wonderful news — name your child!`);
        } else {
          this.showToast(`Household chores done (+${totalGold}g, +${spouseIds.length} Carrot).`);
        }
      }
    }

    // Player children growth (5 days -> Adult & own house, 7 days -> Marriage & Grandchildren, 10 days -> Elder, 11 days -> Peaceful passing)
    const newGrandchildren: ChildState[] = [];
    for (let cIdx = 0; cIdx < this.family.children.length; cIdx++) {
      const c = this.family.children[cIdx];
      if (c.alive === false || c.deathRecorded) continue;
      if (typeof c.birthDay !== 'number') c.birthDay = Math.max(0, this.day - c.ageDays);
      c.ageDays = Math.max(c.ageDays + 1, this.day - c.birthDay);

      if (c.ageDays >= CHILD_ADULT_DAYS && c.stage !== 'adult' && c.stage !== 'elder') {
        c.stage = 'adult';
        if (!c.adultRole) {
          if (c.isHeroPotential) {
            c.adultRole = 'true_hero';
            c.villageRecognizedHero = true;
            c.professionLabel = c.heroTitle ? `Pahlawan ${c.heroTitle}` : 'Pahlawan Sejati';
          } else {
            const roll = Math.random();
            if (roll < 0.35) {
              c.adultRole = 'ordinary_hero';
              c.villageRecognizedHero = true;
              c.professionLabel = 'Pahlawan Desa';
            } else if (roll < 0.7) {
              c.adultRole = 'merchant';
              c.professionLabel = pickChildMerchantRole(c.id);
            } else {
              c.adultRole = 'villager';
              c.professionLabel = 'Villager Elaria';
            }
          }
        }
        if (c.adultRole === 'true_hero' || c.adultRole === 'ordinary_hero' || c.heroAwakened) {
          c.villageRecognizedHero = true;
        }
        // Adult child moves out and occupies their own registered house
        this.allocateIndependentHouseForChild(c, cIdx);
        if (c.villageRecognizedHero) {
          for (let vi = 0; vi < this.village.villagers.length && vi < 4; vi++) {
            this.village.villagers[vi].dialogue = `Kami mengakui ${c.name} sebagai Pahlawan pelindung Elaria!`;
          }
        }
        this.showBanner(
          'levelup',
          `${c.name} Tumbuh Dewasa!`,
          c.villageRecognizedHero
            ? `Kini ${c.name} diakui desa sebagai ${c.professionLabel} dan menempati rumah sendiri!`
            : `Kini ${c.name} menjadi ${c.professionLabel} dan menempati rumah sendiri.`
        );
        pushWorldEvent(this.civilization, {
          day: this.day,
          kind: 'generation',
          title: `${c.name} Dewasa (${c.professionLabel})`,
          detail: c.villageRecognizedHero
            ? `Anakmu kini diakui desa sebagai Pahlawan dan memiliki rumah sendiri di (${c.homeTx},${c.homeTy}).`
            : `Anakmu kini dewasa sebagai ${c.professionLabel} di rumah sendiri (${c.homeTx},${c.homeTy}).`,
        });
      } else if (c.ageDays >= 3 && c.stage === 'baby') {
        c.stage = 'toddler';
        this.showToast(`${c.name} mulai melangkah sebagai balita!`);
      } else if (c.ageDays >= 4 && c.stage === 'toddler') {
        c.stage = 'child';
        this.showToast(`${c.name} tumbuh menjadi anak yang ceria!`);
      }

      // Check if a player child with rare Hero potential can awaken (respects 20-day cooldown)
      if (c.isHeroPotential && !c.heroAwakened && (c.stage === 'child' || c.stage === 'adult') && canSpawnHeroNow(this.civilization, this.day)) {
        const aw = awakenPlayerChildAsHero(this.civilization, c, this.day, this.village.centerTx, this.village.centerTy);
        if (aw.awakened) {
          c.heroAwakened = true;
          c.adultRole = 'true_hero';
          c.villageRecognizedHero = true;
          c.professionLabel = c.heroTitle ? `Pahlawan ${c.heroTitle}` : 'Pahlawan Sejati';
          if (c.stage === 'adult') {
            this.allocateIndependentHouseForChild(c, cIdx);
          }
          this.showBanner(
            'achievement',
            `Keturunan Pahlawan: ${c.name}!`,
            `Anakmu ${c.name} (${c.heroTitle ?? 'Pewaris Cahaya'}) resmi bangkit dan diakui desa sebagai Pahlawan NPC Elaria!`
          );
        }
      }

      // Aging to elder at 10 days
      if (c.ageDays >= CHILD_ELDER_DAYS && !c.elderRecorded) {
        c.elderRecorded = true;
        c.stage = 'elder';
        c.appearance = { ...c.appearance, hairColor: '#cfd6db' };
        pushWorldEvent(this.civilization, {
          day: this.day,
          kind: 'generation',
          title: `${c.name} Memasuki Usia Lansia`,
          detail: `Di usia ${c.ageDays} hari, rambut ${c.name} mulai memutih.`,
        });
        this.showToast(`${c.name} mulai menua di usia ${c.ageDays} hari.`);
      }

      // Peaceful passing at 11 days -> Makam Elaria (Hero Statue Grave if hero role)
      if (c.ageDays >= CHILD_DEATH_DAYS && !c.deathRecorded) {
        c.deathRecorded = true;
        c.alive = false;
        c.deathDay = this.day;
        c.deathCause = `Wafat dengan damai di usia ${c.ageDays} hari`;
        c.isInsideHouse = false;
        c.canRoamOutside = false;
        c.reasonBlocked = 'deceased';
        const isHeroChild = Boolean(
          c.isHeroPotential ||
            c.heroAwakened ||
            c.adultRole === 'true_hero' ||
            c.adultRole === 'ordinary_hero' ||
            c.villageRecognizedHero
        );
        const grave = addGraveToCemetery(this.village, this.world, {
          id: `grave_child_${c.id}`,
          name: c.name,
          kind: isHeroChild ? 'hero' : 'villager',
          roleLabel: c.professionLabel ?? (isHeroChild ? 'Pahlawan Desa' : 'Villager Elaria'),
          deathDay: this.day,
          cause: c.deathCause,
          hasStatue: isHeroChild,
          isHero: isHeroChild,
          isHeroChild,
        });
        c.graveId = grave.id;
        if (isHeroChild) {
          this.startFuneralEvent(
            grave,
            `${c.name} (${c.professionLabel ?? 'Pahlawan'}) dimakamkan di bawah Patung Pahlawan. Rakyat menangis mengantar kepergiannya...`
          );
          this.showBanner('raid', `Duka Elaria — ${c.name}`, `Anak Pahlawanmu telah wafat di usia ${c.ageDays} hari dan dimakamkan dengan patung kehormatan.`);
        } else {
          pushWorldEvent(this.civilization, {
            day: this.day,
            kind: 'generation',
            title: `Makam Baru: ${c.name}`,
            detail: `${c.name} (${c.professionLabel ?? 'Anak Player'}) dimakamkan di Makam Elaria di usia ${c.ageDays} hari.`,
          });
          this.showToast(`${c.name} wafat dengan damai dan dimakamkan di Makam Elaria.`);
        }
        continue;
      }

      // Marriage at 7 days (birthDay + 7)
      if (
        (c.generation ?? 1) === 1 &&
        (c.stage === 'adult' || c.stage === 'elder') &&
        c.ageDays >= CHILD_MARRIAGE_DAYS &&
        !c.married
      ) {
        const partnerName = pickPartnerName(cIdx + this.day);
        c.married = true;
        c.marriedDay = this.day;
        c.spouseName = partnerName;
        pushWorldEvent(this.civilization, {
          day: this.day,
          kind: 'generation',
          title: `Pernikahan ${c.name} & ${partnerName}`,
          detail: `Anakmu ${c.name} kini menikah dengan ${partnerName}!`,
        });
        this.showToast(`${c.name} telah menikah dengan ${partnerName}!`);
      }

      // Grandchildren after marriage (safe population cap!)
      if (
        c.married &&
        (c.generation ?? 1) === 1 &&
        this.day - (c.marriedDay ?? this.day) >= 1 &&
        (c.childrenIds?.length ?? 0) < 2 &&
        this.family.children.length + newGrandchildren.length < MAX_FAMILY_CHILDREN &&
        Math.random() < 0.45
      ) {
        const gcId = `grandchild_${this.day}_${newGrandchildren.length}_${Math.floor(Math.random() * 999)}`;
        const gcName = pickPartnerName(this.family.children.length + newGrandchildren.length + 3);
        const gcGen = (c.generation ?? 1) + 1;
        c.childrenIds = [...(c.childrenIds ?? []), gcId];
        newGrandchildren.push({
          id: gcId,
          name: gcName,
          stage: 'baby',
          ageDays: 0,
          birthDay: this.day,
          appearance: makeDefaultChildAppearance(c.appearance, this.player.appearance, this.family.children.length + newGrandchildren.length),
          bond: 25,
          lastInteractedDay: this.day,
          x: c.x,
          y: c.y,
          parentIds: [c.id, `spouse_of_${c.id}`],
          parentNames: [c.name, c.spouseName ?? 'Pasangan'],
          generation: gcGen,
          childrenIds: [],
          alive: true,
        });
        pushWorldEvent(this.civilization, {
          day: this.day,
          kind: 'birth',
          title: `Kelahiran Cucu: ${gcName}`,
          detail: `${c.name} & ${c.spouseName ?? 'pasangannya'} dikaruniai anak bernama ${gcName} (Gen-${gcGen})!`,
        });
        this.showBanner('achievement', `Cucu Lahir: ${gcName}!`, `Garis keturunan keluargamu bertambah ke Generasi ${gcGen}!`);
      }
    }
    for (const gc of newGrandchildren) this.family.children.push(gc);
    this.syncPlayerChildrenState(false);
    ensureFamilyLineage(this.family, this.village.villagers, this.day, this.playerName);

    // Villager aging, Farmer garden growth, natural death -> cemetery, & next-generation progression
    advanceVillageDay(
      this.village,
      (title, detail) => {
        pushWorldEvent(this.civilization, { day: this.day, kind: 'generation', title, detail });
        this.showToast(title);
      },
      (deceased, cause) => {
        this.recordNpcDeath(deceased, cause);
      }
    );
    if (Array.isArray(this.village.farmerGardens)) {
      for (const plot of this.village.farmerGardens) {
        syncFarmerGardenToWorld(plot, this.village, this.world, (tx, ty) => this.chunks.markTileDirty(tx, ty));
      }
    }

    // Autonomous civilization & world events
    const event = advanceCivilizationDay(this.civilization, this.day, this.village.reputation);
    if (event) {
      this.showToast(`${event.title}`);
    }

    this.village.raidWarningDay = this.day >= 2 && (this.day + 1) % 3 === 0 ? this.day + 1 : null;
  }

  public setPlayerAgingSpeed(speed: number): void {
    this.civilization.playerAgingSpeed = Math.max(0, Math.min(1, speed));
    this.saveGame();
    this.emitHud();
  }

  public runDiplomacyAction(
    settlementId: string,
    action: 'trade' | 'aid' | 'alliance' | 'peace' | 'war'
  ): void {
    const costMap = { trade: 20, aid: 35, alliance: 50, peace: 40, war: 0 };
    const needed = costMap[action];
    if (this.player.coins < needed) {
      this.showToast(`Need ${needed}g for that diplomatic action.`);
      return;
    }
    const res = adjustSettlementDiplomacy(this.civilization, settlementId, action);
    if (!res.ok) {
      this.showToast(res.message);
      return;
    }
    this.player.coins -= res.goldCost;
    this.civilization.reputations.human = Math.max(-100, Math.min(100, this.civilization.reputations.human + res.repHuman));
    this.civilization.reputations.goblin = Math.max(-100, Math.min(100, this.civilization.reputations.goblin + res.repGoblin));
    this.civilization.reputations.military = Math.max(-100, Math.min(100, this.civilization.reputations.military + res.repMilitary));
    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: action === 'war' ? 'war' : 'treaty',
      title: action === 'war' ? 'War Declared' : 'Diplomatic Action',
      detail: res.message,
    });
    sound.playPickup(true);
    this.showToast(res.message);
    this.saveGame();
    this.emitHud();
  }

  public resolveCaptive(captiveId: string, method: 'rescue' | 'negotiate' | 'ransom' | 'troops' | 'ignore'): void {
    const cap = this.civilization.captives.find((c) => c.id === captiveId && !c.resolved);
    if (!cap) return;
    if (method === 'ransom') {
      if (this.player.coins < cap.ransomGold) {
        this.showToast(`Need ${cap.ransomGold}g to pay ransom.`);
        return;
      }
      this.player.coins -= cap.ransomGold;
      cap.resolved = true;
      cap.outcome = 'ransomed';
      this.village.reputation = Math.min(100, this.village.reputation + 10);
      this.civilization.reputations.human = Math.min(100, this.civilization.reputations.human + 8);
      this.civilization.reputations.goblin = Math.min(100, this.civilization.reputations.goblin + 6);
      this.showToast(`Paid ransom and freed ${cap.villagerName}!`);
    } else if (method === 'negotiate') {
      if (this.civilization.reputations.goblin < -5) {
        this.showToast('Improve Goblin reputation (Aid/Trade) or use Rescue/Ransom.');
        return;
      }
      cap.resolved = true;
      cap.outcome = 'negotiated';
      this.village.reputation = Math.min(100, this.village.reputation + 14);
      this.civilization.reputations.goblin = Math.min(100, this.civilization.reputations.goblin + 10);
      this.showToast(`Negotiated ${cap.villagerName}'s safe release!`);
    } else if (method === 'rescue') {
      if (this.player.stamina < 20 || this.player.hp < 25) {
        this.showToast('Rest & eat before leading a rescue raid!');
        return;
      }
      this.player.stamina -= 20;
      this.player.hp = Math.max(10, this.player.hp - 12);
      this.player.coins += 55;
      cap.resolved = true;
      cap.outcome = 'rescued';
      this.village.reputation = Math.min(100, this.village.reputation + 18);
      this.civilization.reputations.human = Math.min(100, this.civilization.reputations.human + 14);
      this.civilization.reputations.military = Math.min(100, this.civilization.reputations.military + 10);
      this.civilization.reputations.goblin = Math.max(-100, this.civilization.reputations.goblin - 10);
      sound.playFanfare();
      this.showBanner('achievement', `Rescued ${cap.villagerName}!`, '+55g reward & village gratitude.');
    } else if (method === 'troops') {
      if (this.village.gold < 40 && this.player.coins < 40) {
        this.showToast('Need 40g to dispatch guards.');
        return;
      }
      this.player.coins = Math.max(0, this.player.coins - 40);
      cap.resolved = true;
      cap.outcome = 'troops';
      this.village.reputation = Math.min(100, this.village.reputation + 12);
      this.civilization.reputations.military = Math.min(100, this.civilization.reputations.military + 12);
      this.showToast(`Village guards liberated ${cap.villagerName}!`);
    } else {
      cap.resolved = true;
      cap.outcome = 'ignored';
      this.village.reputation = Math.max(-100, this.village.reputation - 12);
      this.civilization.reputations.human = Math.max(-100, this.civilization.reputations.human - 10);
      this.showToast(`You ignored the plea for ${cap.villagerName}. Trust fell.`);
    }
    const lwCap = this.ensureLivingWorld();
    if (method === 'rescue' || method === 'ransom' || method === 'negotiate' || method === 'troops') {
      adjustMoralAlignment(lwCap, method === 'rescue' ? 10 : 6, `Membebaskan ${cap.villagerName}`);
      adjustFactionRelation(lwCap, 'village', 8);
      if (method === 'ransom' || method === 'negotiate') adjustFactionRelation(lwCap, 'goblin', 8);
      else adjustFactionRelation(lwCap, 'goblin', -6);
    } else {
      adjustMoralAlignment(lwCap, -8, `Mengabaikan ${cap.villagerName}`);
      adjustFactionRelation(lwCap, 'village', -6);
    }
    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'kidnap',
      title: `Captive ${cap.villagerName}: ${cap.outcome}`,
      detail: `${cap.fromSettlement} heard the outcome of the rescue effort.`,
    });
    this.saveGame();
    this.emitHud();
  }

  private onNightSurvived(): void {
    this.journal.nightsSurvived += 1;
    this.advanceQuest('survive', undefined, 1);
    if (this.journal.nightsSurvived >= 5) {
      this.unlockAchievement('night_survivor');
    }
    if (this.stalker && this.stalker.active) {
      this.stalker.active = false;
      this.stalker = null;
      this.journal.stalkerSurvived += 1;
      this.unlockAchievement('stalker_survive');
      this.showBanner('stalker', 'Dawn Broke!', 'The Stalker vanished into the retreating shadows.');
      recordHeroThreatDefeat(this.civilization, 1);
      if (checkImperialHeroEligibility(this.civilization, this.village.reputation, this.day)) {
        this.showBanner(
          'achievement',
          'Dekrit Kekaisaran Siap!',
          'Buka Menu > Civil untuk menerima pengakuan resmi sebagai Champion of Elaria!'
        );
      }
    }
  }

  private pickNextWeather(): WeatherType {
    const r = Math.random();
    if (this.season === 'Winter') {
      if (r < 0.42) return 'snow';
      if (r < 0.65) return 'cloudy';
      if (r < 0.8) return 'fog';
      return 'clear';
    }
    if (r < 0.42) return 'clear';
    if (r < 0.62) return 'cloudy';
    if (r < 0.8) return 'rain';
    if (r < 0.91) return 'fog';
    return 'storm';
  }

  private regrowDailyResources(): void {
    for (const obj of this.regrowObjects) {
      if (isInImperialProtectedZone(this.ecosystem.empire, obj.tx, obj.ty)) {
        this.regrowObjects.delete(obj);
        continue;
      }
      if (
        (obj.type === 'berry_bush' || (obj.type === 'oak_tree' && obj.variant === 2)) &&
        !obj.hasFruit &&
        obj.regrowDay !== undefined &&
        this.day >= obj.regrowDay
      ) {
        obj.hasFruit = true;
        obj.regrowDay = undefined;
        this.depletedBushMap.delete(`${obj.tx},${obj.ty}`);
        this.regrowObjects.delete(obj);
      }
    }
    // Change weather on morning
    this.weather = this.pickNextWeather();
    this.weatherTimer = 85 + Math.random() * 55;
    const rainWaters = this.weather === 'rain' || this.weather === 'storm';

    // Grow watered crops overnight
    for (const fp of this.farmPlots.values()) {
      if (fp.cropId && fp.watered) {
        const speed = fp.fertilized ? 1.6 : 1.0;
        const def = CROPS[fp.cropId];
        fp.progress = Math.min(def.growDays, fp.progress + speed);
      }
      fp.watered = rainWaters;
      const idx = fp.ty * this.world.width + fp.tx;
      this.world.tiles[idx] = rainWaters ? TileType.WATERED_SOIL : TileType.TILLED_SOIL;
      this.chunks.markTileDirty(fp.tx, fp.ty);
    }
    if (rainWaters) {
      this.showToast(`${this.weather === 'storm' ? 'Stormy' : 'Rainy'} morning — crops watered!`);
    }
    // Replenish wild monsters softly
    if (this.monsters.length < 22) {
      this.monsters.push(...spawnInitialMonsters(this.world).slice(0, 6));
    }

    // Advance Dynamic Ecosystem (goblin tribes, raids, abductions, nomads, dragons)
    const guardCount = this.village.villagers.filter((v) => v.profession === 'guard' && !this.abductedVillagerIds.has(v.id)).length;
    const ecoRes = advanceEcosystemDay(
      this.ecosystem,
      this.day,
      this.world.width,
      this.world.height,
      this.village.villagers,
      guardCount,
      Math.floor(this.player.x / TILE_SIZE),
      Math.floor(this.player.y / TILE_SIZE)
    );
    if (ecoRes.migratedTribe) {
      clearGoblinSettlementTerrain(
        this.world,
        this.ecosystem.goblinTribes,
        TileType.DIRT,
        TileType.STONE_FLOOR,
        TileType.DIRT
      );
      this.rebuildObjectIndex();
      this.chunks.resetWorld(this.world);
      this.minimapDirty = true;
    }
    if (ecoRes.isFestivalDay) {
      this.village.gold += 14;
      this.village.reputation = Math.min(100, this.village.reputation + 2);
      this.showToast('Hari Genap: Pasar & Festival Desa berlangsung damai!');
    }
    if (ecoRes.abductedVillagerId) {
      this.abductedVillagerIds.add(ecoRes.abductedVillagerId);
    }
    if (ecoRes.triggerGoblinRaidTribeId) {
      this.spawnGoblinRaidParty(ecoRes.triggerGoblinRaidTribeId);
      sound.playWarningBell();
      const tribe = this.ecosystem.goblinTribes.find((t) => t.id === ecoRes.triggerGoblinRaidTribeId);
      if (ecoRes.abductedVillagerId) {
        const cap = this.ecosystem.captives.find((c) => c.villagerId === ecoRes.abductedVillagerId && !c.rescued);
        this.showBanner(
          'raid',
          'GOBLIN RAID & ABDUCTION!',
          `${cap ? cap.villagerName : 'A villager'} was taken by ${tribe?.name ?? 'goblins'}! Open World tab.`
        );
      } else {
        this.showBanner('raid', 'GOBLIN RAID!', `${tribe?.name ?? 'Goblin raiders'} are marching on Elaria Village!`);
      }
    } else if (ecoRes.triggerDragonDisasterId) {
      const dr = this.ecosystem.dragons.find((d) => d.id === ecoRes.triggerDragonDisasterId);
      sound.playBossRoar();
      this.shakeTimer = 0.65;
      this.shakeStrength = 5.5;
      this.showBanner('boss', 'DRAGON ATTACK!', `${dr?.name ?? 'A massive dragon'} sweeps toward Elaria Village!`);
    } else if (ecoRes.headline && !ecoRes.isFestivalDay) {
      this.showToast(ecoRes.headline.title);
    }

    // Advance Dark Elf & High Elf Civilizations
    if (!this.ecosystem.elfCiv) {
      this.ecosystem.elfCiv = createInitialElfCivilization(this.world.width, this.world.height, this.world.seed);
      clearElfSettlementTerrain(this.world, this.ecosystem.elfCiv);
    }
    const hostileGoblins = this.ecosystem.goblinTribes.filter((t) => t.disposition === 'aggressive').length;
    const elfRes = advanceElfCivilizationDay(
      this.ecosystem.elfCiv,
      this.day,
      this.village.villagers,
      this.abductedVillagerIds,
      hostileGoblins
    );
    if (elfRes.raidSettlementId) {
      this.pendingDarkElfRaidSettlementId = elfRes.raidSettlementId;
    }
    if (elfRes.externalCaptive) {
      addEcosystemEvent(this.ecosystem, {
        day: this.day,
        kind: 'dark_elf_abduction',
        title: `Pasar Gelap Dark Elf: ${elfRes.externalCaptive.villagerName}`,
        detail: `${elfRes.externalCaptive.villagerName} (dewasa dari ${elfRes.externalCaptive.fromSettlement}) diperdagangkan di wilayah Dark Elf.`,
        source: 'Kabar Pengelana',
      });
    }
    if (elfRes.coalitionFormed) {
      addEcosystemEvent(this.ecosystem, {
        day: this.day,
        kind: 'elf_coalition',
        title: 'Aliansi High Elf & Desa Terbentuk!',
        detail: 'Karena penculikan Dark Elf berulang, High Elf bersekutu dengan Elaria untuk menjaga desa.',
        source: 'Dewan Peradaban',
        tx: this.village.centerTx,
        ty: this.village.centerTy,
      });
      this.showBanner('achievement', 'Koalisi High Elf Terbentuk!', 'High Elf siap mengirim penjaga jika desa diserang!');
    }
    if (elfRes.pleaActivated) {
      this.showToast('Pemimpin desa meminta bantuanmu menghadapi penculikan Dark Elf!');
    }
    if (elfRes.highElfAidSent) {
      this.spawnHighElfAidPatrol();
    }

    // Advance Black Market, Dynamic Economy, Captives, Raids & Rumors
    const bm = this.ensureBlackMarket();
    const bmRes = advanceBlackMarketDay(
      bm,
      this.day,
      this.world.seed,
      this.ecosystem,
      this.civilization,
      this.village.villagers
    );
    if (bmRes.routeIncome > 0 || bmRes.hideoutIncome > 0) {
      const total = bmRes.routeIncome + bmRes.hideoutIncome;
      this.player.coins += total;
      addEcosystemEvent(this.ecosystem, {
        day: this.day,
        kind: 'criminal_network',
        title: 'Pendapatan Jaringan Penyelundup',
        detail: `+${total}g masuk (Rute: ${bmRes.routeIncome}g, Markas: ${bmRes.hideoutIncome}g).`,
        source: 'Sindikat',
      });
    }
    if (bmRes.raidedSiteName) {
      addEcosystemEvent(this.ecosystem, {
        day: this.day,
        kind: 'black_market_raid',
        title: `Penggerebekan: ${bmRes.raidedSiteName}`,
        detail: `${bmRes.raidedSiteName} ditutup sementara oleh penjaga kota selama 2 hari.`,
        source: 'Penjaga Kota',
      });
      this.showToast(`Penggerebekan! ${bmRes.raidedSiteName} ditutup sementara!`);
    }
    if (bmRes.newCaptive) {
      addEcosystemEvent(this.ecosystem, {
        day: this.day,
        kind: 'captive_event',
        title: `Tawanan Baru: ${bmRes.newCaptive.name}`,
        detail: bmRes.newCaptive.familyNote,
        source: 'Rumor Dunia',
        tx: bmRes.newCaptive.mapTx,
        ty: bmRes.newCaptive.mapTy,
      });
    }

    // Advance Empire, Taxes, Law/Prison, NPC Trials, Regional Economy & Succession Politics
    const emp = this.ensureEmpire();
    const empRes = advanceEmpireDay(emp, this.day, this.village.reputation);
    for (const ev of empRes.events) {
      addEcosystemEvent(this.ecosystem, {
        day: this.day,
        kind: ev.kind,
        title: ev.title,
        detail: ev.detail,
        source: emp.name,
      });
      this.showToast(ev.title);
    }
    if (empRes.prisonReleased) {
      this.releasePlayerFromPrison('Masa hukumanmu di Penjara Kekaisaran telah selesai.');
    }
    if (emp.emperorCycle?.coupEventActive) {
      this.coupAnimTimer = this.coupAnimDuration;
      this.shakeTimer = Math.max(this.shakeTimer, 0.9);
      this.shakeStrength = Math.max(this.shakeStrength, 6);
      sound.playThunder();
      this.showBanner('raid', emp.emperorCycle.coupEventTitle ?? 'KUDETA RAKYAT!', 'Raja koruptor digulingkan melalui protes & bentrok rakyat!');
    }
    this.advanceRoyalRuleDay();
    // Complete scheduled Divine rebirth exactly 6 days after defeat (remains hidden in Stage 0)
    const rebirthMsg = tryCompleteDivineRebirth(this.civilization, this.day);
    if (rebirthMsg) {
      pushWorldEvent(this.civilization, {
        day: this.day,
        kind: 'crime',
        title: `Kelahiran Ulang Dewa (Gen-${this.civilization.divineEntity?.generation ?? 1})`,
        detail: rebirthMsg,
      });
      this.showBanner('achievement', 'Siklus Dewa Baru Dimulai', rebirthMsg);
      this.showToast(rebirthMsg);
      this.hudSlowCacheDirty = true;
    }
    // Advance Living World (fixed persistent NPC schedules, kingdoms, defense wear, aura expiry)
    const lw = this.ensureLivingWorld();
    const lwRes = advanceLivingWorldDay(lw, this.ecosystem, this.day, this.minute, this.season);
    for (const msg of lwRes.notices) {
      this.showToast(msg);
    }
    const popState = ensureWorldPopulation(
      lw,
      this.village,
      this.civilization,
      this.ecosystem.empire,
      this.world.seed,
      this.ecosystem.elfCiv,
      this.ecosystem.goblinTribes
    );
    const popRes = advanceWorldPopulationDay(popState, this.day, this.village, this.civilization, this.ecosystem.empire, lw);
    for (const msg of popRes.notices) {
      this.showToast(msg);
    }
    // Lightweight daily realism ticks: stock scarcity + supply runs, grudge decay, court factions
    const localEcoRes = updateLocalStockEconomyDay(
      this.village,
      lw,
      this.civilization,
      this.ecosystem.empire,
      this.day,
      this.ecosystem.blackMarket
    );
    if (localEcoRes.notices.length > 0) {
      this.showToast(localEcoRes.notices[0]);
    }
    decaySocialGrudgesDay(lw, this.village, this.day);
    const polIntrigueRes = advancePoliticalIntrigueDay(
      this.civilization,
      this.village,
      lw,
      this.day,
      this.ecosystem.blackMarket
    );
    if (polIntrigueRes.notice) {
      this.showToast(polIntrigueRes.notice);
    }
    // Advance short-lived True Hero NPC lifecycle (deterministic seeded birth & 5-day arc)
    const heroDayRes = advanceNpcHeroDay(this.civilization, this.day, this.village.centerTx, this.village.centerTy);
    if (heroDayRes.notice) {
      if (heroDayRes.event === 'born') {
        const h = this.civilization.npcHero?.active;
        if (h) {
          this.triggerDivineBeam(
            (h.homeTx + 0.5) * TILE_SIZE,
            (h.homeTy + 0.5) * TILE_SIZE,
            `Berkah Dewa · ${h.name}`,
            6.5
          );
        }
        this.showBanner('levelup', 'Cahaya Lahir!', heroDayRes.notice);
      } else if (heroDayRes.event === 'matured') {
        this.showBanner('achievement', 'Pahlawan Bangkit!', heroDayRes.notice);
      } else if (heroDayRes.event === 'died') {
        const deadHeroName = heroDayRes.heroName ?? 'Pahlawan Elaria';
        const deadHeroTitle = heroDayRes.heroTitle ?? 'Pelindung';
        // Match player child first to prevent duplicate graves/funerals
        const matchChild = this.family.children.find(
          (c) => c.name === deadHeroName && (c.heroAwakened || c.adultRole === 'true_hero' || c.villageRecognizedHero)
        );
        if (matchChild?.deathRecorded) {
          this.showToast(`${deadHeroName} dikenang di Makam Elaria.`);
        } else {
          const detId = matchChild
            ? `grave_child_${matchChild.id}`
            : `grave_hero_${deadHeroName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${this.day}`;
          // Build Hero Statue Grave in the village cemetery + weeping villagers reaction!
          const grave = addGraveToCemetery(this.village, this.world, {
            id: detId,
            name: deadHeroName,
            kind: 'hero',
            roleLabel: `Pahlawan (${deadHeroTitle})`,
            deathDay: this.day,
            cause: 'Mengakhiri masa baktinya dengan terhormat',
            hasStatue: true,
            isHero: true,
            isHeroChild: Boolean(matchChild),
          });
          if (matchChild) {
            matchChild.alive = false;
            matchChild.deathRecorded = true;
            matchChild.deathDay = this.day;
            matchChild.deathCause = 'Gugur sebagai Pahlawan Elaria';
            matchChild.graveId = grave.id;
            matchChild.isInsideHouse = false;
            matchChild.canRoamOutside = false;
            matchChild.reasonBlocked = 'deceased';
            ensureFamilyLineage(this.family, this.village.villagers, this.day, this.playerName);
          }
          this.startFuneralEvent(grave, `${deadHeroName} dimakamkan di bawah Patung Pahlawan. Rakyat menangis mengantar kepergiannya...`);
          this.showBanner('raid', 'Duka di Elaria — Patung Makam Pahlawan', heroDayRes.notice);
        }
      } else {
        this.showToast(heroDayRes.notice);
      }
    }
    if (checkImperialHeroEligibility(this.civilization, this.village.reputation, this.day)) {
      this.showBanner(
        'achievement',
        'Utusan Kekaisaran Tiba!',
        'Kamu memenuhi syarat menjadi Pahlawan Kekaisaran. Buka Menu > Civil untuk menerima Dekrit Pengakuan!'
      );
    }
    this.spawnRareSupernaturalIfDue();
    this.hudSlowCacheDirty = true;
  }

  public triggerDodge(): void {
    if (this.mode !== 'PLAYING' || this.player.dodgeCooldown > 0 || this.player.stamina < 8) return;
    sound.unlock();
    sound.playDodge();
    this.player.stamina = Math.max(0, this.player.stamina - 8);
    const { dx, dy } = this.dirOffset();
    this.player.dodgeDirX = dx;
    this.player.dodgeDirY = dy;
    this.player.dodgeTimer = 0.22;
    this.player.dodgeCooldown = 0.85;
    this.player.invulnTimer = 0.32;
    this.spawnParticles(this.player.x, this.player.y, '#e8e0cf', 8, 50);
  }

  public clearSelectedTile(): void {
    this.selectedTile = null;
    this.cancelBlockClickUntil = performance.now() + 360;
    if (this.interactionMode === 'move' && this.movingBuilding) {
      this.movingBuilding = null;
      this.interactionMode = 'normal';
    }
    this.emitHud();
  }

  public setInteractionMode(mode: InteractionMode): void {
    this.interactionMode = mode;
    if (mode !== 'move') this.movingBuilding = null;
    if (mode !== 'demolish') this.demolishPrompt = null;
    sound.playClick();
    this.emitHud();
  }

  private computeRefund(type: ObjectType, hpRatio: number): { item: ItemId; count: number }[] {
    const ratio = Math.max(0.35, Math.min(0.8, 0.35 + hpRatio * 0.45));
    const recipe = RECIPES.find((r) => ITEMS[r.result]?.placesObject === type);
    if (recipe) {
      return recipe.ingredients.map((ing) => ({
        item: ing.item,
        count: Math.max(1, Math.round(ing.count * ratio)),
      }));
    }
    if (type === 'wooden_house') return [{ item: 'wood_plank', count: Math.max(2, Math.round(6 * ratio)) }, { item: 'stone', count: 2 }];
    if (type === 'stone_house') return [{ item: 'stone', count: Math.max(4, Math.round(10 * ratio)) }, { item: 'wood_plank', count: 2 }];
    if (type === 'campfire' || type === 'large_bonfire') return [{ item: 'wood', count: Math.max(1, Math.round(3 * ratio)) }, { item: 'stone', count: 1 }];
    return [{ item: 'wood', count: 1 }];
  }

  private formatObjectName(type: ObjectType): string {
    return type
      .split('_')
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(' ');
  }

  public requestDemolishSelected(): void {
    if (!this.selectedTile || this.activeInteriorId) return;
    const { tx, ty } = this.selectedTile;
    const idx = ty * this.world.width + tx;
    const objId = this.world.objectGrid[idx];
    const obj = objId !== -1 ? this.objectById.get(objId) : undefined;
    const tile = this.world.tiles[idx];

    if (obj && MANAGED_BUILDINGS.has(obj.type)) {
      const hpRatio = obj.maxHp > 0 ? Math.max(0, Math.min(1, obj.hp / obj.maxHp)) : 1;
      const isPlayerPlaced = this.addedObjectMap.has(`${tx},${ty}`);
      const isVillageOwned = !isPlayerPlaced;
      let blockedReason: string | null = null;
      let warningText: string | null = null;

      if (obj.chestId && this.openChestId === obj.chestId) {
        blockedReason = 'Close this chest before demolishing it.';
      } else if (obj.type === 'chest' && obj.chestId) {
        const inv = this.chests.get(obj.chestId) ?? [];
        if (inv.some((s) => s !== null)) {
          blockedReason = 'Empty the chest items first before demolishing.';
        }
      } else if ((obj.type === 'wooden_house' || obj.type === 'stone_house') && this.family.children.length > 0 && this.getSpouseIds().length > 0 && isPlayerPlaced) {
        const playerHouses = Array.from(this.interiors.values()).filter((i) => i.ownerType === 'player');
        if (playerHouses.length <= 1) {
          blockedReason = 'Your family lives here! Build another house first.';
        }
      }
      if (isVillageOwned) {
        warningText = 'This belongs to Elaria Village! Destroying it lowers reputation (-20) and alerts guards.';
      }
      this.demolishPrompt = {
        tx,
        ty,
        objectId: obj.id,
        isFarmPlot: false,
        label: this.formatObjectName(obj.type),
        isVillageOwned,
        hpPct: Math.round(hpRatio * 100),
        refund: this.computeRefund(obj.type, hpRatio),
        blockedReason,
        warningText,
      };
      this.emitHud();
      return;
    }

    if (tile === TileType.TILLED_SOIL || tile === TileType.WATERED_SOIL) {
      const fp = this.farmPlots.get(`${tx},${ty}`);
      this.demolishPrompt = {
        tx,
        ty,
        objectId: null,
        isFarmPlot: true,
        label: 'Farm Plot',
        isVillageOwned: false,
        hpPct: 100,
        refund: fp?.cropId ? [{ item: CROPS[fp.cropId].seedItem, count: 1 }] : [],
        blockedReason: null,
        warningText: fp?.cropId ? 'Removes the planted crop and returns 1 seed.' : 'Restores this tile back to grass.',
      };
      this.emitHud();
      return;
    }
    this.showToast('Select a built structure or farm plot to demolish.');
  }

  public cancelDemolish(): void {
    this.demolishPrompt = null;
    this.emitHud();
  }

  public confirmDemolish(): void {
    const p = this.demolishPrompt;
    if (!p || p.blockedReason) return;
    const cx = (p.tx + 0.5) * TILE_SIZE;
    const cy = (p.ty + 0.5) * TILE_SIZE;

    if (p.isFarmPlot) {
      const idx = p.ty * this.world.width + p.tx;
      this.world.tiles[idx] = TileType.GRASS;
      this.modifiedTileMap.set(`${p.tx},${p.ty}`, TileType.GRASS);
      this.minimapDirty = true;
      this.farmPlots.delete(`${p.tx},${p.ty}`);
      this.chunks.markTileDirty(p.tx, p.ty);
    } else if (p.objectId !== null) {
      const obj = this.objectById.get(p.objectId);
      if (obj) {
        if (obj.chestId) this.chests.delete(obj.chestId);
        // Remove matching player interior if demolishing a house
        for (const [id, intr] of this.interiors.entries()) {
          if (intr.ownerType === 'player' && intr.outdoorTx === obj.tx && intr.outdoorTy === obj.ty) {
            this.interiors.delete(id);
          }
        }
        this.destroyObject(obj);
      }
      if (p.isVillageOwned) {
        this.village.reputation = Math.max(-100, this.village.reputation - 20);
        this.civilization.reputations.village = this.village.reputation;
        this.crimeAlertTimer = 25;
        this.showToast('Village structure destroyed! -20 Reputation, guards alerted!');
      }
    }

    for (const r of p.refund) {
      this.spawnDrop(r.item, r.count, cx, cy);
    }
    this.spawnParticles(cx, cy, '#d9b27c', 12, 75);
    sound.playBreak();
    this.demolishPrompt = null;
    this.selectedTile = null;
    this.interactionMode = 'normal';
    this.saveGame();
    this.emitHud();
  }

  public startMoveSelected(): void {
    if (!this.selectedTile || this.activeInteriorId) return;
    const { tx, ty } = this.selectedTile;
    const idx = ty * this.world.width + tx;
    const objId = this.world.objectGrid[idx];
    const obj = objId !== -1 ? this.objectById.get(objId) : undefined;
    if (!obj || !MANAGED_BUILDINGS.has(obj.type)) {
      this.showToast('Select a movable building first.');
      return;
    }
    if (!this.addedObjectMap.has(`${tx},${ty}`)) {
      this.showToast('You can only move structures you built.');
      return;
    }
    let interiorId: string | undefined;
    for (const [id, intr] of this.interiors.entries()) {
      if (intr.ownerType === 'player' && intr.outdoorTx === tx && intr.outdoorTy === ty) {
        interiorId = id;
        break;
      }
    }
    this.movingBuilding = {
      tx,
      ty,
      type: obj.type,
      variant: obj.variant,
      hp: obj.hp,
      maxHp: obj.maxHp,
      chestId: obj.chestId,
      fuel: obj.fuel,
      maxFuel: obj.maxFuel,
      isOpen: obj.isOpen,
      interiorId,
    };
    this.interactionMode = 'move';
    sound.playClick();
    this.showToast(`Moving ${this.formatObjectName(obj.type)}: tap an empty tile and confirm.`);
    this.emitHud();
  }

  public confirmMoveBuilding(destTx: number, destTy: number): boolean {
    const mv = this.movingBuilding;
    if (!mv) return false;
    if (destTx < 1 || destTy < 1 || destTx >= this.world.width - 1 || destTy >= this.world.height - 1) return false;
    const destIdx = destTy * this.world.width + destTx;
    if (isWaterTile(this.world.tiles[destIdx]) || this.world.objectGrid[destIdx] !== -1) {
      this.showToast('Destination tile is blocked or water.');
      return false;
    }
    const oldId = this.world.objectGrid[mv.ty * this.world.width + mv.tx];
    const oldObj = oldId !== -1 ? this.objectById.get(oldId) : undefined;
    if (!oldObj) {
      this.movingBuilding = null;
      this.interactionMode = 'normal';
      this.emitHud();
      return false;
    }
    // Clear old tile cleanly
    this.chunks.removeObject(oldObj);
    removeWorldObject(this.world, oldObj.id);
    this.objectById.delete(oldObj.id);
    this.addedObjectMap.delete(`${mv.tx},${mv.ty}`);

    // Place on destination preserving exact state (chestId, fuel, HP, interior link)
    const placed = placeWorldObject(this.world, mv.type, destTx, destTy, mv.variant, undefined, mv.chestId);
    if (placed) {
      placed.hp = mv.hp;
      placed.maxHp = mv.maxHp;
      placed.fuel = mv.fuel;
      placed.maxFuel = mv.maxFuel;
      placed.isOpen = mv.isOpen;
      this.objectById.set(placed.id, placed);
      this.chunks.addObject(placed);
    }
    this.addedObjectMap.set(`${destTx},${destTy}`, {
      type: mv.type,
      tx: destTx,
      ty: destTy,
      variant: mv.variant,
      chestId: mv.chestId,
      hp: mv.hp,
      isOpen: mv.isOpen,
      fuel: mv.fuel,
    });
    if (mv.interiorId) {
      const intr = this.interiors.get(mv.interiorId);
      if (intr) {
        intr.outdoorTx = destTx;
        intr.outdoorTy = destTy;
      }
    }
    sound.playMine();
    this.spawnParticles((destTx + 0.5) * TILE_SIZE, (destTy + 0.5) * TILE_SIZE, '#8cff99', 10, 55);
    this.showToast(`Moved ${this.formatObjectName(mv.type)}!`);
    this.movingBuilding = null;
    this.interactionMode = 'normal';
    this.selectedTile = null;
    this.saveGame();
    this.emitHud();
    return true;
  }

  public confirmSelectedTile(): void {
    if (this.interactionMode === 'demolish' && this.selectedTile) {
      this.requestDemolishSelected();
      return;
    }
    if (this.interactionMode === 'move' && this.selectedTile) {
      if (this.movingBuilding) {
        this.confirmMoveBuilding(this.selectedTile.tx, this.selectedTile.ty);
      } else {
        this.startMoveSelected();
      }
      return;
    }
    this.triggerInteract();
  }

  public selectTileAtClient(clientX: number, clientY: number): void {
    sound.unlock();
    if (this.mode !== 'PLAYING') return;
    if (performance.now() < this.cancelBlockClickUntil) return;
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;

    // Handle tapping inside a house interior cleanly
    if (this.activeInteriorId) {
      const intr = this.interiors.get(this.activeInteriorId);
      if (!intr) return;
      const { ox, oy, scale } = findInteriorOrigin(this.viewWidth, this.viewHeight, intr);
      const roomX = (sx - ox) / scale;
      const roomY = (sy - oy) / scale;
      const tx = Math.floor(roomX / TILE_SIZE);
      const ty = Math.floor(roomY / TILE_SIZE);
      if (tx < 0 || ty < 0 || tx >= intr.roomW || ty >= intr.roomH) return;
      if (this.selectedTile && this.selectedTile.tx === tx && this.selectedTile.ty === ty) {
        this.selectedTile = null;
      } else {
        this.selectedTile = { tx, ty };
        sound.playClick();
      }
      this.emitHud();
      return;
    }

    const worldX = sx / this.pixelScale + this.lastRenderCamX;
    const worldY = sy / this.pixelScale + this.lastRenderCamY;

    const tx = Math.floor(worldX / TILE_SIZE);
    const ty = Math.floor(worldY / TILE_SIZE);
    if (tx < 0 || ty < 0 || tx >= this.world.width || ty >= this.world.height) return;

    // Tapping same tile twice toggles off smoothly
    if (this.selectedTile && this.selectedTile.tx === tx && this.selectedTile.ty === ty) {
      this.selectedTile = null;
    } else {
      this.selectedTile = { tx, ty };
      sound.playClick();
    }
    this.emitHud();
  }

  public handleCanvasClick(clientX: number, clientY: number): void {
    this.selectTileAtClient(clientX, clientY);
  }

  private standUpFromBench(): void {
    if (!this.player.sitting) return;
    this.player.sitting = false;
    const bench = this.sittingBenchPos;
    const candidates: { x: number; y: number }[] = [];
    if (this.preSitPos) candidates.push(this.preSitPos);
    if (bench) {
      candidates.push(
        { x: bench.x, y: bench.y + 20 },
        { x: bench.x, y: bench.y - 14 },
        { x: bench.x - 24, y: bench.y + 2 },
        { x: bench.x + 24, y: bench.y + 2 },
        { x: bench.x, y: bench.y + 28 }
      );
    }
    for (const spot of candidates) {
      if (!this.isSolidAt(spot.x, spot.y)) {
        this.player.x = spot.x;
        this.player.y = spot.y;
        this.syncPlayerPrevPos();
        break;
      }
    }
    this.preSitPos = null;
    this.sittingBenchPos = null;
    this.selectedTile = null;
    this.player.interactCooldown = 0.22;
    sound.playClick();
    this.emitHud();
  }

  private isFarmingModeActive(): boolean {
    const activeSlot = this.inventory[this.selectedSlot];
    const activeDef = activeSlot ? ITEMS[activeSlot.item] : null;
    if (!activeDef) return false;
    return activeDef.toolKind === 'hoe' || Boolean(activeDef.cropId) || activeSlot?.item === 'fertilizer';
  }

  /**
   * Dedicated ATTACK action — strictly targets hostile enemies (and wildlife fallback).
   * NEVER opens Chests, Workbenches, Furnaces, NPC dialogues, doors, or farms.
   */
  public triggerAttack(): boolean {
    sound.unlock();
    if (this.mode !== 'PLAYING' || this.sleepFade > 0) return false;
    if (
      this.demonEndingState.endingActive ||
      this.isDemonAbductionActive() ||
      this.demonRealmState.phase === 'consumed_by_smoke' ||
      this.demonRealmState.phase === 'demon_ending' ||
      this.ogreVillageState.cauldronCutscene.active ||
      this.demonGodContractState.fiveGodsDuelState === 'doom_cutscene' ||
      this.demonGodContractState.fiveGodsDuelState === 'doom_ended'
    ) {
      return false;
    }
    if (this.attackCooldown > 0) return false;

    // If ambushed while sitting or fishing, stand up / cancel line cleanly and swing immediately
    if (this.player.sitting) {
      this.standUpFromBench();
    }
    if (this.player.fishingTimer > 0) {
      this.player.fishingTimer = 0;
      this.player.fishingTarget = null;
    }

    this.attackCooldown = 0.26;
    const hit = this.tryAttackMonster();
    if (!hit) {
      this.player.swingKind = 'sword';
      this.player.swingTimer = this.player.swingDuration;
      sound.playSwing();
      this.emitHud();
    }
    return hit;
  }

  /**
   * Dedicated USE / INTERACT action — strictly interacts with ONE object or NPC.
   * NEVER attacks monsters.
   */
  public triggerInteract(): void {
    sound.unlock();
    if (this.mode !== 'PLAYING' || this.player.interactCooldown > 0 || this.sleepFade > 0) return;
    if (
      this.demonEndingState.endingActive ||
      this.isDemonAbductionActive() ||
      this.demonGodContractState.fiveGodsDuelState === 'doom_cutscene' ||
      this.demonGodContractState.fiveGodsDuelState === 'doom_ended'
    ) {
      return;
    }

    // 1) If sitting on a bench, USE always stands up cleanly
    if (this.player.sitting) {
      this.standUpFromBench();
      return;
    }

    // 2) If fishing, cancel or reel
    if (this.player.fishingTimer > 0) {
      this.player.fishingTimer = 0;
      this.player.fishingTarget = null;
      return;
    }

    // 3) Explicit tapped/selected tile ALWAYS has priority over proximity search
    if (this.selectedTile) {
      const selTarget = this.evaluateTargetForTile(this.selectedTile.tx, this.selectedTile.ty);
      if (selTarget) {
        const dist = Math.hypot((selTarget.tx + 0.5) * TILE_SIZE - this.player.x, (selTarget.ty + 0.5) * TILE_SIZE - this.player.y);
        if (dist <= TILE_SIZE * 4.2 || selTarget.actionType === 'watchtower') {
          this.executeTargetAction(selTarget);
          return;
        }
        this.showToast('Move closer to interact with that tile.');
        return;
      }
      // Invalid / empty selected tile → clear and do nothing (no auto-till/swing!)
      this.selectedTile = null;
      this.emitHud();
      return;
    }

    // 4) Contextual prioritized proximity target (strictly ONE action, never defaults to till/swing/eat)
    const target = this.findInteractTarget();
    this.currentTarget = target;
    if (!target) {
      // Allow greeting/interacting with any nearby World Population NPC across all settlements
      const wPop = this.ecosystem.livingWorld?.worldPopulation;
      if (wPop) {
        let nearest: (typeof wPop.npcs)[number] | null = null;
        let bestD = 46;
        for (let i = 0; i < wPop.npcs.length; i++) {
          const n = wPop.npcs[i];
          if (!n.alive) continue;
          const d = Math.hypot(n.x - this.player.x, n.y - this.player.y);
          if (d < bestD) {
            bestD = d;
            nearest = n;
          }
        }
        if (nearest) {
          nearest.speechText = `Halo! Aku ${WORLD_NPC_ROLE_LABELS[nearest.role]}.`;
          nearest.speechTimer = 3.2;
          nearest.facingLeft = this.player.x < nearest.x;
          this.showToast(
            `${nearest.name} (${WORLD_NPC_ROLE_LABELS[nearest.role]}, ${nearest.age} thn) — ${nearest.activity}${nearest.isRefugee ? ' · Pengungsi' : ''}`
          );
          sound.playClick();
          return;
        }
      }
      // Direct mythic blessing interaction with the rare Luminous Stag (Rusa Bersinar)
      if (
        this.luminousStag.active &&
        !this.luminousStag.interacted &&
        Math.hypot(this.luminousStag.x - this.player.x, this.luminousStag.y - this.player.y) <= 64
      ) {
        this.interactWithLuminousStag();
        return;
      }
      if (
        this.whiteMythicCreature.active &&
        !this.whiteMythicCreature.interacted &&
        Math.hypot(this.whiteMythicCreature.x - this.player.x, this.whiteMythicCreature.y - this.player.y) <= 68
      ) {
        this.interactWithWhiteMythicCreature();
        return;
      }
      if (
        this.mountainSage.active &&
        !this.mountainSage.interacted &&
        Math.hypot(this.mountainSage.x - this.player.x, this.mountainSage.y - this.player.y) <= 70
      ) {
        this.interactWithMountainSage();
        return;
      }
      if (this.demonEndingState.endingActive) {
        return;
      }
      if (this.ghostDemon && this.ghostDemon.active && Math.hypot(this.ghostDemon.x - this.player.x, this.ghostDemon.y - this.player.y) <= 105) {
        this.interactWithGhostDemon();
        return;
      }
      const nearEnergyBlock = this.restoreEnergyBlocks.find(
        (b) => b.hp > 0 && Math.hypot(b.x - this.player.x, b.y - this.player.y) <= 68
      );
      if (nearEnergyBlock) {
        this.activateRestoreEnergyBlock(nearEnergyBlock.id);
        return;
      }
      if (
        this.demonGodContractState.bossActive &&
        Math.hypot(this.demonGodContractState.bossX - this.player.x, this.demonGodContractState.bossY - this.player.y) <= 95 &&
        this.demonGodContractState.status === 'encountered'
      ) {
        this.demonGodContractState.choiceOpen = true;
        this.emitHud();
        return;
      }
      // Fallback: if player holds a usable Black Market / tactical / consumable item, USE triggers it directly!
      if (this.getHeldItemUseLabel()) {
        this.useSlot(this.selectedSlot);
      }
      return;
    }
    this.executeTargetAction(target);
  }

  private executeTargetAction(target: TargetInfo): void {
    // Face target smoothly
    const tcx = (target.tx + 0.5) * TILE_SIZE;
    const tcy = (target.ty + 0.5) * TILE_SIZE;
    const fdx = tcx - this.player.x;
    const fdy = tcy - this.player.y;
    if (Math.hypot(fdx, fdy) > 6) {
      this.player.dir = Math.abs(fdx) > Math.abs(fdy) ? (fdx < 0 ? 'left' : 'right') : fdy < 0 ? 'up' : 'down';
    }

    if (target.actionType === 'enter_door' && target.interiorId) {
      this.ensureOrEnterCulturalDoor(target.interiorId);
      return;
    }
    if (target.actionType === 'exit_door') {
      this.exitInterior();
      return;
    }
    if (target.actionType === 'world_npc' && target.worldNpcId) {
      this.openWorldNpc(target.worldNpcId);
      return;
    }
    if (target.actionType === 'toggle_lamp' && target.interiorId) {
      const intr = this.interiors.get(target.interiorId);
      if (intr) {
        intr.lampLit = !(intr.lampLit ?? true);
        for (const f of intr.furniture) {
          if (f.kind === 'lamp') f.lit = intr.lampLit;
        }
        sound.playClick();
        this.showToast(intr.lampLit ? 'Lampu dinyalakan.' : 'Lampu dimatikan.');
        this.saveGame();
        this.emitHud();
      }
      return;
    }
    if (target.actionType === 'sleep_bed' && target.interiorId && target.furnitureId) {
      const intr = this.interiors.get(target.interiorId);
      const furn = intr?.furniture.find((f) => f.id === target.furnitureId);
      if (furn) this.openSleepPrompt(furn.kind);
      return;
    }
    if (target.actionType === 'interior_chest' && target.chestId) {
      const intr = this.activeInteriorId ? this.interiors.get(this.activeInteriorId) : null;
      const furn = intr?.furniture.find((f) => f.chestId === target.chestId);
      if (furn?.locked && !this.unlockedInteriorChests.has(target.chestId)) {
        if (this.countItem('crowbar') <= 0) {
          this.showToast('Peti terkunci rapat! Bawa Linggis (Crowbar) untuk membongkarnya.');
          sound.playClick();
          return;
        }
        furn.locked = false;
        this.unlockedInteriorChests.add(target.chestId);
        const lootSlots: (InventorySlot | null)[] = new Array(CHEST_SIZE).fill(null);
        lootSlots[0] = { item: 'sulfur_tar', count: 3 };
        lootSlots[1] = { item: 'swamp_moss', count: 4 };
        lootSlots[2] = { item: 'bog_lotus', count: 2 };
        lootSlots[3] = { item: 'crystal', count: 3 };
        lootSlots[4] = { item: 'healing_potion', count: 2 };
        lootSlots[5] = { item: 'iron_ingot', count: 3 };
        this.chests.set(target.chestId, lootSlots);
        this.player.coins += 120;
        sound.playAchievement();
        this.spawnFloatingText(this.player.x, this.player.y - 32, 'TERBONGKAR! +120g', '#facc15');
        this.showToast('Peti terbengkalai dibuka dengan Linggis! (+120g & bahan langka rawa)');
        void this.saveGame();
      }
      this.openChestId = target.chestId;
      this.openChestIsVillage = intr?.ownerType === 'village' || intr?.ownerType === 'npc';
      sound.playClick();
      this.onOpenModal?.('chest');
      this.emitHud();
      return;
    }
    if (target.actionType === 'repair_building' && target.buildingId !== undefined) {
      this.repairBuilding(target.buildingId);
      return;
    }

    // Place furniture inside player house if holding a furniture kit & targeting empty tile
    if (this.activeInteriorId && target.actionType === 'place') {
      const intr = this.interiors.get(this.activeInteriorId);
      const slot = this.inventory[this.selectedSlot];
      const kind = slot ? FURNITURE_ITEM_TO_KIND[slot.item] : undefined;
      if (intr && intr.ownerType === 'player' && kind && slot) {
        const chestId = kind === 'chest' ? `pchest_${intr.id}_${Date.now()}` : undefined;
        intr.furniture.push({
          id: `f_${Date.now()}_${Math.floor(Math.random() * 999)}`,
          kind,
          tx: target.tx,
          ty: target.ty,
          ownedByVillage: false,
          chestId,
        });
        if (chestId) this.chests.set(chestId, new Array(CHEST_SIZE).fill(null));
        this.removeItemAt(this.selectedSlot, 1);
        this.selectedTile = null;
        sound.playBuildHammer();
        this.showToast(`Placed ${getFurnitureLabel(kind)}!`);
        this.saveGame();
        this.emitHud();
        return;
      }
    }

    if (target.actionType === 'station' && target.station) {
      this.openCraftingStation(target.station);
      return;
    }

    if (target.actionType === 'villager' && target.villagerId) {
      const v = this.village.villagers.find((x) => x.id === target.villagerId);
      if (v) {
        if (this.demonGodContractState.globalFearActive) {
          this.showToast(`${v.name} lari ketakutan dan menolak berbicara atau berdagang!`);
          return;
        }
        sound.playClick();
        if (this.isPlayerKing() && !v.enslavedByPlayer) {
          if (v.profession === 'guard' && (v.angryTimer ?? 0) > 0) {
            v.dialogue = `${v.name} menggeram tertahan: "Yang Mulia, hamba tidak berani melawan Anda... namun warga desa sedang resah!"`;
          } else {
            v.dialogue = `${v.name} membungkuk hormat: "Selamat datang, Raja Kaisar yang agung!"`;
          }
        }
        this.activeVillagerId = v.id;
        this.npcDialogue = { name: `${v.name} (${v.profession})`, text: v.dialogue };
        this.onOpenModal?.('shop');
        this.emitHud();
      }
      return;
    }

    if (target.actionType === 'bench_stand') {
      this.standUpFromBench();
      return;
    }

    if (target.actionType === 'attack') {
      // USE must never trigger combat attacks.
      return;
    }

    if (target.actionType === 'collect_drop' && target.dropId !== undefined) {
      const idx = this.drops.findIndex((d) => d.id === target.dropId);
      if (idx !== -1) {
        const d = this.drops[idx];
        const added = this.addItem(d.item, d.count, true);
        if (added > 0) {
          sound.playPickup(ITEMS[d.item].rarity === 'rare' || ITEMS[d.item].rarity === 'epic');
          this.spawnFloatingText(this.player.x, this.player.y - 36, `+${added} ${ITEMS[d.item].name}`, '#fff3b0');
          d.count -= added;
          if (d.count <= 0) {
            this.drops.splice(idx, 1);
          } else {
            d.pickupCooldown = 0.9;
            this.showToast(`Bag full — ${d.count} ${ITEMS[d.item].name} stayed on the ground.`);
          }
        } else {
          d.pickupCooldown = 1.0;
        }
      }
      this.player.interactCooldown = 0.16;
      this.emitHud();
      return;
    }

    if (target.actionType === 'dive') {
      this.triggerDive();
      return;
    }

    if (target.actionType === 'npc') {
      if (this.elderDead) return;
      if (this.demonGodContractState.globalFearActive) {
        this.showToast(`${this.npc.name} ketakutan oleh auramu dan menutup tokonya!`);
        return;
      }
      sound.playClick();
      this.activeVillagerId = null;
      const phase = getDayPhase(this.minute);
      const line =
        phase === 'Night'
          ? 'Stay close to a lit campfire! The Stalker hates bright flames.'
          : phase === 'Evening'
            ? 'Sun is setting! Head home or visit Elaria Village east of here.'
            : 'Need seeds, tools, or armor? Trade with me or visit the village!';
      this.npcDialogue = { name: this.npc.name, text: line };
      this.onOpenModal?.('shop');
      this.emitHud();
      return;
    }

    if (target.actionType === 'place') {
      const ok = this.tryPlaceAt(this.selectedSlot, target.tx, target.ty);
      if (ok) this.selectedTile = null;
      this.player.interactCooldown = 0.22;
      return;
    }

    if (target.actionType === 'plant') {
      this.tryPlantCrop(target.tx, target.ty, this.selectedSlot);
      this.player.interactCooldown = 0.22;
      return;
    }

    if (target.actionType === 'fertilize') {
      const slot = this.inventory[this.selectedSlot];
      const fp = this.farmPlots.get(`${target.tx},${target.ty}`);
      if (slot && fp) {
        fp.fertilized = true;
        this.removeItemAt(this.selectedSlot, 1);
        sound.playForage();
        this.spawnParticles(tcx, tcy, '#82db5c', 10, 55);
        this.showToast('Soil fertilized! Crops grow faster.');
      }
      this.player.interactCooldown = 0.22;
      this.emitHud();
      return;
    }

    if (target.actionType === 'till') {
      if (this.player.stamina < 3) {
        this.warnLowStamina();
        return;
      }
      this.player.stamina -= 3;
      this.player.swingKind = 'hoe';
      this.player.swingTimer = 0.22;
      const idx = target.ty * this.world.width + target.tx;
      this.world.tiles[idx] = TileType.TILLED_SOIL;
      this.chunks.markTileDirty(target.tx, target.ty);
      this.modifiedTileMap.set(`${target.tx},${target.ty}`, TileType.TILLED_SOIL);
      this.minimapDirty = true;
      this.farmPlots.set(`${target.tx},${target.ty}`, {
        tx: target.tx,
        ty: target.ty,
        cropId: null,
        progress: 0,
        watered: this.weather === 'rain' || this.weather === 'storm',
        fertilized: false,
      });
      this.consumeToolDurability('hoe');
      sound.playChop();
      this.spawnParticles(tcx, tcy, '#8c613b', 9, 55);
      this.player.interactCooldown = 0.26;
      this.emitHud();
      return;
    }

    if (target.actionType === 'water') {
      if (this.player.waterCanCharges <= 0) {
        this.showToast('Watering Can empty! Refill at river or lake.');
        return;
      }
      const fp = this.farmPlots.get(`${target.tx},${target.ty}`);
      if (!fp) return;
      fp.watered = true;
      this.player.waterCanCharges -= 1;
      const idx = target.ty * this.world.width + target.tx;
      this.world.tiles[idx] = TileType.WATERED_SOIL;
      this.chunks.markTileDirty(target.tx, target.ty);
      this.player.swingKind = 'water';
      this.player.swingTimer = 0.22;
      sound.playSplash();
      this.spawnParticles(tcx, tcy, '#78caff', 9, 50);
      this.player.interactCooldown = 0.24;
      this.emitHud();
      return;
    }

    if (target.actionType === 'harvest') {
      const fp = this.farmPlots.get(`${target.tx},${target.ty}`);
      if (!fp || !fp.cropId) return;
      const cropDef = CROPS[fp.cropId];
      const bonus = this.skills.farming.level >= 3 && Math.random() < 0.35 ? 1 : 0;
      const amt = 1 + bonus;
      this.spawnDrop(cropDef.harvestItem, amt, tcx, tcy);
      if (!this.journal.crops.includes(fp.cropId)) this.journal.crops.push(fp.cropId);
      this.journal.totalHarvested += amt;
      this.gainSkillXp('farming', 22);
      this.advanceQuest('harvest', undefined, 1);
      if (cropDef.regrows) fp.progress = Math.max(1, cropDef.growDays - 1.5);
      else {
        fp.cropId = null;
        fp.progress = 0;
      }
      sound.playPickup(true);
      this.spawnParticles(tcx, tcy, cropDef.color, 12, 70);
      this.saveGame();
      this.emitHud();
      return;
    }

    if (target.actionType === 'fish') {
      if (this.activeInteriorId) {
        this.showToast('You cannot fish inside a house! Go outside near water.');
        return;
      }
      const wIdx = target.ty * this.world.width + target.tx;
      const wTile = this.world.tiles[wIdx];
      const distTiles = Math.hypot(target.tx + 0.5 - this.player.x / TILE_SIZE, target.ty + 0.5 - this.player.y / TILE_SIZE);
      if (!isWaterTile(wTile) || distTiles > 3.2) {
        this.showToast('Move closer and face a river or lake to fish.');
        return;
      }
      if (!this.equipment.fishing_rod) {
        this.showToast('Equip a Fishing Rod to fish');
        return;
      }
      if (this.player.stamina < 4) {
        this.warnLowStamina();
        return;
      }
      this.player.stamina -= 4;
      this.player.swingKind = 'fish';
      this.player.swingTimer = 0.26;
      this.player.fishingTimer = 1.65;
      this.player.fishingTarget = { tx: target.tx, ty: target.ty };
      sound.playSplash();
      this.spawnParticles(tcx, tcy, '#c2ebff', 10, 48);
      this.showToast('Casting line...');
      this.player.interactCooldown = 0.4;
      this.emitHud();
      return;
    }

    if (target.actionType === 'drink') {
      this.player.thirst = Math.min(this.player.maxThirst, this.player.thirst + 34);
      this.player.waterCanCharges = this.player.maxWaterCanCharges;
      sound.playSplash();
      this.spawnFloatingText(this.player.x, this.player.y - 36, '+34 Thirst · Refilled!', '#78d9ff');
      this.spawnParticles(this.player.x, this.player.y - 12, '#78d9ff', 10, 50);
      this.player.interactCooldown = 0.35;
      this.emitHud();
      return;
    }

    const obj = target.objectId !== null ? this.objectById.get(target.objectId) : undefined;
    if (!obj) return;
    this.player.interactCooldown = 0.28;
    const objCx = (obj.tx + 0.5) * TILE_SIZE;
    const objCy = (obj.ty + 0.5) * TILE_SIZE;

    if (target.actionType === 'fuel' && (obj.type === 'campfire' || obj.type === 'large_bonfire')) {
      const maxFuel = obj.maxFuel ?? (obj.type === 'large_bonfire' ? BONFIRE_MAX_FUEL : CAMPFIRE_MAX_FUEL);
      if (this.countItem('wood') > 0) {
        this.consumeItem('wood', 1);
        obj.fuel = Math.min(maxFuel, (obj.fuel ?? 0) + 60);
        sound.playFireCrackle();
        this.spawnParticles(objCx, objCy - 8, '#ffae2b', 12, 65);
        this.spawnFloatingText(objCx, objCy - 20, '+60s Fuel!', '#ffd24c');
        this.showToast('Added Wood to fire!');
      } else {
        this.showToast('Need 1 Oak Wood to refuel fire.');
      }
      this.saveGame();
      this.emitHud();
      return;
    }

    if (target.actionType === 'gate' && (obj.type === 'wooden_gate' || obj.type === 'stone_gate')) {
      obj.isOpen = !obj.isOpen;
      obj.solid = !obj.isOpen;
      sound.playGate();
      this.spawnFloatingText(objCx, objCy - 20, obj.isOpen ? 'Open' : 'Closed', '#ffe89c');
      this.saveGame();
      this.emitHud();
      return;
    }

    if (target.actionType === 'watchtower') {
      this.player.lookoutActive = !this.player.lookoutActive;
      this.applyPixelScale();
      sound.playClick();
      this.showToast(this.player.lookoutActive ? 'Watchtower Lookout ON — wide view!' : 'Returned to normal view');
      this.emitHud();
      return;
    }

    if (target.actionType === 'sit') {
      if (this.player.sitting) {
        this.standUpFromBench();
      } else {
        this.preSitPos = { x: this.player.x, y: this.player.y };
        this.sittingBenchPos = { x: objCx, y: objCy, objectId: obj.id, tx: obj.tx, ty: obj.ty };
        this.player.sitting = true;
        this.player.moving = false;
        this.player.vx = 0;
        this.player.vy = 0;
        this.player.dir = 'down';
        this.player.x = objCx;
        this.player.y = objCy + 2;
        this.syncPlayerPrevPos();
        this.selectedTile = null;
        this.player.interactCooldown = 0.22;
        sound.playClick();
        this.showToast('Sitting — tap Stand Up to get up.');
        this.emitHud();
      }
      return;
    }

    if (target.actionType === 'repair') {
      const mat: ItemId = obj.type === 'stone_wall' || obj.type === 'stone_gate' ? 'stone' : 'wood';
      if (this.countItem(mat) < 1) {
        this.showToast(`Need 1 ${ITEMS[mat].name} to repair.`);
        return;
      }
      this.consumeItem(mat, 1);
      obj.hp = Math.min(obj.maxHp, obj.hp + 40);
      sound.playMine();
      this.spawnParticles(objCx, objCy - 8, '#8cff99', 10, 55);
      this.spawnFloatingText(objCx, objCy - 20, 'Repaired +40 HP', '#8cff99');
      this.saveGame();
      this.emitHud();
      return;
    }

    if (target.actionType === 'pick_fruit' && obj.type === 'oak_tree' && obj.hasFruit) {
      this.player.swingKind = 'hand';
      this.player.swingTimer = 0.16;
      sound.playForage();
      obj.hasFruit = false;
      obj.regrowDay = this.day + 1;
      obj.shakeTimer = 0.24;
      this.regrowObjects.add(obj);
      this.shakingObjects.add(obj);
      this.depletedBushMap.set(`${obj.tx},${obj.ty}`, obj.regrowDay);
      this.spawnDrop('apple', 2, objCx, objCy);
      this.showToast('Picked crisp Orchard Apples!');
      this.advanceQuest('eat', undefined, 1);
      this.emitHud();
      return;
    }

    if (target.actionType === 'pick_fruit' && obj.type === 'berry_bush' && obj.hasFruit) {
      this.player.swingKind = 'hand';
      this.player.swingTimer = 0.16;
      sound.playForage();
      obj.hasFruit = false;
      obj.regrowDay = this.day + 1;
      obj.shakeTimer = 0.22;
      this.regrowObjects.add(obj);
      this.shakingObjects.add(obj);
      this.depletedBushMap.set(`${obj.tx},${obj.ty}`, obj.regrowDay);
      this.spawnDrop('berry', 2 + (Math.random() < 0.45 ? 1 : 0), objCx, objCy);
      this.showToast('Harvested Sunberries!');
      this.advanceQuest('eat', undefined, 1);
      this.emitHud();
      return;
    }

    if (obj.type === 'campfire' || obj.type === 'large_bonfire') {
      // Campfire is strictly for light, warmth, protection, and cooking — NOT sleeping!
      this.openCraftingStation('cooking');
      return;
    }
    if (obj.type === 'wooden_house' || obj.type === 'stone_house') {
      const hid = `player_h_${obj.tx}_${obj.ty}`;
      if (!this.interiors.has(hid)) {
        const pType = obj.type === 'stone_house' ? 'stone_house' : 'wooden_cabin';
        const intr = createPlayerHouseInterior(hid, pType, obj.tx, obj.ty);
        this.interiors.set(hid, intr);
        const pChest = intr.furniture.find((f) => f.kind === 'chest' && f.chestId);
        if (pChest?.chestId) this.chests.set(pChest.chestId, new Array(CHEST_SIZE).fill(null));
      }
      this.enterInterior(hid);
      return;
    }
    if (obj.type === 'abandoned_house') {
      const hid = `abandoned_h_${obj.tx}_${obj.ty}`;
      if (!this.interiors.has(hid)) {
        const intr = createAbandonedHouseInterior(hid, obj.tx, obj.ty);
        for (const f of intr.furniture) {
          if (f.chestId && this.unlockedInteriorChests.has(f.chestId)) {
            f.locked = false;
          }
          if (f.kind === 'chest' && f.chestId && !this.chests.has(f.chestId)) {
            this.chests.set(f.chestId, new Array(CHEST_SIZE).fill(null));
          }
        }
        this.interiors.set(hid, intr);
      }
      this.enterInterior(hid);
      return;
    }
    if (obj.type === 'livestock_barn') {
      const hid = `barn_${obj.tx}_${obj.ty}`;
      if (!this.interiors.has(hid)) {
        this.interiors.set(hid, createLivestockBarnInterior(hid, obj.tx, obj.ty));
      }
      if (!this.livestockBarns.has(hid)) {
        this.livestockBarns.set(hid, []);
      }
      this.enterInterior(hid);
      return;
    }
    if (obj.type === 'workbench') {
      this.openCraftingStation('workbench');
      return;
    }
    if (obj.type === 'furnace') {
      this.openCraftingStation('furnace');
      return;
    }
    if (obj.type === 'cooking_station') {
      this.openCraftingStation('cooking');
      return;
    }
    if (obj.type === 'chest' && obj.chestId) {
      sound.playClick();
      this.openChestId = obj.chestId;
      this.openChestIsVillage = false;
      this.onOpenModal?.('chest');
      this.emitHud();
      return;
    }
    if (obj.type === 'treasure_chest' && !obj.opened) {
      obj.opened = true;
      this.openedChests.add(`${obj.tx},${obj.ty}`);
      sound.playFanfare();
      const gold = 80 + Math.floor(Math.random() * 65);
      this.player.coins += gold;
      this.spawnDrop('crystal', 2, objCx, objCy);
      this.spawnDrop('healing_potion', 1, objCx, objCy);
      this.spawnDrop('pumpkin_seed', 2, objCx, objCy);
      this.spawnFloatingText(objCx, objCy - 20, `Treasure! +${gold}g`, '#ffe875');
      this.spawnParticles(objCx, objCy - 8, '#ffe875', 22, 95);
      this.showToast(`Opened Treasure Chest! Found ${gold}g & rare gems!`);
      this.saveGame();
      this.emitHud();
      return;
    }
    if (obj.type === 'shrine') {
      sound.playRest();
      this.player.hp = this.player.maxHp;
      this.player.stamina = this.player.maxStamina;
      this.player.hunger = this.player.maxHunger;
      this.player.thirst = this.player.maxThirst;
      this.spawnParticles(objCx, objCy - 14, '#63f0f5', 22, 85);
      this.spawnFloatingText(this.player.x, this.player.y - 36, 'Fully Restored!', '#7df8ff');
      this.emitHud();
      return;
    }
    if (obj.type === 'signpost') {
      sound.playClick();
      this.showToast('East: Bridge, Cave & Crystal Hollow · NW: Ruins · SW: Sanctuary');
      return;
    }

    // Gather resources with durability & appropriate tool power
    const staminaCost = obj.type === 'oak_tree' || obj.type === 'pine_tree' || obj.type.includes('rock') ? 4 : 2;
    if (this.player.stamina < staminaCost) {
      this.warnLowStamina();
      return;
    }
    this.player.stamina = Math.max(0, this.player.stamina - staminaCost);
    this.player.hunger = Math.max(0, this.player.hunger - 0.5);
    this.player.thirst = Math.max(0, this.player.thirst - 0.6);

    if (obj.type === 'oak_tree' || obj.type === 'pine_tree' || obj.type === 'log') {
      const axeDef = this.equipment.axe ? ITEMS[this.equipment.axe.item] : null;
      const dmg = (axeDef?.toolPower ?? 0.5) * 2 + (this.skills.woodcutting.level >= 3 ? 0.5 : 0);
      this.player.swingKind = 'axe';
      this.player.swingTimer = this.player.swingDuration;
      sound.playChop();
      obj.hp -= dmg;
      obj.shakeTimer = 0.22;
      obj.flashTimer = 0.1;
      this.shakingObjects.add(obj);
      this.consumeToolDurability('axe');
      this.spawnParticles(objCx, objCy - 10, '#c48d57', 8, 70);
      if (obj.hp <= 0) {
        sound.playBreak();
        this.destroyObject(obj);
        this.selectedTile = null;
        const bonus = this.skills.woodcutting.level >= 2 && Math.random() < 0.4 ? 1 : 0;
        this.spawnDrop('wood', (obj.type === 'log' ? 2 : 4) + bonus, objCx, objCy);
        if (obj.type === 'oak_tree' || obj.type === 'pine_tree') {
          this.spawnDrop('leaf', 2 + Math.floor(Math.random() * 3), objCx, objCy);
        }
        if (obj.type === 'oak_tree' && (obj.variant === 2 || Math.random() < 0.3)) {
          this.spawnDrop('apple', 1, objCx, objCy);
        }
        this.gainSkillXp('woodcutting', 18);
      }
    } else if (obj.type === 'rock' || obj.type === 'ore_rock' || obj.type === 'iron_rock' || obj.type === 'coal_rock') {
      const pickDef = this.equipment.pickaxe ? ITEMS[this.equipment.pickaxe.item] : null;
      const dmg = (pickDef?.toolPower ?? 0.5) * 2 + (this.skills.mining.level >= 3 ? 0.5 : 0);
      this.player.swingKind = 'pick';
      this.player.swingTimer = this.player.swingDuration;
      sound.playMine();
      obj.hp -= dmg;
      obj.shakeTimer = 0.2;
      obj.flashTimer = 0.1;
      this.shakingObjects.add(obj);
      this.consumeToolDurability('pickaxe');
      this.spawnParticles(objCx, objCy - 6, obj.type === 'ore_rock' ? '#65e3d8' : obj.type === 'iron_rock' ? '#d19b6b' : '#b2bcc4', 9, 80);
      if (obj.hp <= 0) {
        sound.playBreak();
        this.destroyObject(obj);
        this.selectedTile = null;
        const bonus = this.skills.mining.level >= 2 && Math.random() < 0.4 ? 1 : 0;
        if (obj.type === 'rock') this.spawnDrop('stone', 3 + bonus, objCx, objCy);
        else if (obj.type === 'iron_rock') {
          this.spawnDrop('stone', 1, objCx, objCy);
          this.spawnDrop('iron_ore', 2 + bonus, objCx, objCy);
        } else if (obj.type === 'coal_rock') {
          this.spawnDrop('stone', 1, objCx, objCy);
          this.spawnDrop('coal', 2 + bonus, objCx, objCy);
        } else {
          this.spawnDrop('stone', 2, objCx, objCy);
          this.spawnDrop('crystal', 1 + (Math.random() < 0.45 ? 1 : 0), objCx, objCy);
        }
        this.gainSkillXp('mining', 22);
      }
    } else if (obj.type === 'berry_bush' && obj.hasFruit) {
      this.player.swingKind = 'hand';
      this.player.swingTimer = 0.16;
      sound.playForage();
      obj.hasFruit = false;
      obj.regrowDay = this.day + 1;
      obj.shakeTimer = 0.22;
      this.regrowObjects.add(obj);
      this.shakingObjects.add(obj);
      this.depletedBushMap.set(`${obj.tx},${obj.ty}`, obj.regrowDay);
      this.spawnDrop('berry', 2 + (Math.random() < 0.45 ? 1 : 0), objCx, objCy);
      this.advanceQuest('eat', undefined, 1);
    } else if (obj.type === 'fiber_tuft') {
      sound.playForage();
      this.destroyObject(obj);
      this.selectedTile = null;
      this.spawnDrop('fiber', 2, objCx, objCy);
      if (Math.random() < 0.22) this.spawnDrop('wheat_seed', 1, objCx, objCy);
      const bm = biomeAt(this.world, obj.tx, obj.ty);
      if (bm === 'swamp') {
        this.spawnDrop('swamp_moss', 1 + (Math.random() < 0.5 ? 1 : 0), objCx, objCy);
        if (Math.random() < 0.4) this.spawnDrop('sulfur_tar', 1, objCx, objCy);
      }
    } else if (obj.type === 'wildflower') {
      sound.playForage();
      this.destroyObject(obj);
      this.selectedTile = null;
      this.spawnDrop('wildflower', 1, objCx, objCy);
      if (biomeAt(this.world, obj.tx, obj.ty) === 'swamp' && Math.random() < 0.55) {
        this.spawnDrop('bog_lotus', 1, objCx, objCy);
      }
    } else if (obj.type === 'mushroom') {
      sound.playForage();
      this.destroyObject(obj);
      this.selectedTile = null;
      this.spawnDrop('mushroom', 1, objCx, objCy);
      if (biomeAt(this.world, obj.tx, obj.ty) === 'swamp') {
        this.spawnDrop('sulfur_tar', 1, objCx, objCy);
      }
    }

    this.emitHud();
  }

  /**
   * Selects the single best melee attack target strictly from hostile entities
   * (Stalker, monsters, raider/aggressive goblins, dragons; neutral camp goblins lowest).
   * NEVER selects villagers, Elder Rowan, buildings, chests, workbenches, or crops.
   */
  private findAttackTarget(): AttackTargetInfo | null {
    const px = this.player.x;
    const py = this.player.y;
    const { dx: fx, dy: fy } = this.dirOffset();

    const candidates: { info: AttackTargetInfo; score: number }[] = [];
    const evalCandidate = (
      kind: AttackTargetInfo['kind'],
      id: string | number,
      label: string,
      tx: number,
      ty: number,
      hp: number,
      maxHp: number,
      frontRange: number,
      closeRange: number,
      isHostile: boolean,
      priorityBias: number
    ) => {
      const vx = tx - px;
      const vy = ty - py;
      const dist = Math.hypot(vx, vy);
      if (dist > frontRange) return;
      const dot = dist > 2 ? (vx * fx + vy * fy) / dist : 1;
      const inFront = dot >= 0.1;
      if (!inFront && dist > closeRange) return;
      const score = (isHostile ? 0 : 120) + priorityBias + dist - (inFront ? 24 + dot * 18 : 0);
      candidates.push({
        info: {
          kind,
          id,
          label,
          x: tx,
          y: ty,
          hpPct: maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0,
          dist,
          isHostile,
        },
        score,
      });
    };

    if (this.stalker && this.stalker.active) {
      evalCandidate('stalker', 'stalker', 'The Stalker', this.stalker.x, this.stalker.y, this.stalker.hp, this.stalker.maxHp, 66, 44, true, -8);
    }

    for (const m of this.monsters) {
      const def = MONSTER_DEFS[m.kind];
      evalCandidate('monster', m.id, def.name, m.x, m.y, m.hp, m.maxHp, def.isBoss ? 68 : 60, def.isBoss ? 48 : 42, true, def.isBoss ? -6 : 0);
    }

    for (const g of this.activeGoblins) {
      const hostileGoblin = g.isRaider || g.disposition === 'aggressive';
      const label = g.role === 'chief' ? 'Goblin Chief' : g.isRaider ? 'Goblin Raider' : 'Goblin';
      evalCandidate('goblin', g.id, label, g.x, g.y, g.hp, g.maxHp, 56, 38, hostileGoblin, hostileGoblin ? 2 : 18);
    }

    for (const e of this.activeElves) {
      if (e.isAlliedAid || e.faction === 'high_elf' && !e.isRaider && e.diplomacy !== 'at_war' && e.diplomacy !== 'hostile') continue;
      const hostileElf = e.isRaider || e.diplomacy === 'hostile' || e.diplomacy === 'at_war';
      const label = e.isRaider ? 'Dark Elf Penculik' : e.faction === 'dark_elf' ? 'Dark Elf' : 'High Elf';
      evalCandidate('elf', e.id, label, e.x, e.y, e.hp, e.maxHp, 58, 38, hostileElf, hostileElf ? 1 : 20);
    }

    for (const d of this.ecosystem.dragons) {
      if (d.state === 'dead') continue;
      const dWx = (d.tx + 0.5) * TILE_SIZE;
      const dWy = (d.ty + 0.5) * TILE_SIZE;
      const reach = 46 * d.size + 22;
      evalCandidate('dragon', d.id, d.name, dWx, dWy, d.hp, d.maxHp, reach, reach, true, -10);
    }

    // Allow counter-attacking hostile/chasing village guards (non-lethal surrender when defeated!)
    for (const v of this.village.villagers) {
      if (v.profession !== 'guard' || v.surrendered) continue;
      const hostileGuard =
        this.crimeAlertTimer > 0 ||
        (this.village.criminalRecord?.wantedLevel ?? 0) > 0 ||
        (v.angryTimer ?? 0) > 0;
      if (!hostileGuard) continue;
      evalCandidate('guard', v.id, `Guard ${v.name}`, v.x, v.y, v.hp, v.maxHp, 58, 38, true, 4);
    }

    // Manifested Divine entity (colossal humanoid boss)
    const de = this.civilization.divineEntity;
    if (de && de.manifested) {
      evalCandidate('divine', de.id, `Sang Dewa (Gen-${de.generation})`, de.bossX, de.bossY, de.bossHp, de.bossMaxHp, 108, 86, true, -18);
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => a.score - b.score);
    return candidates[0].info;
  }

  private isInAttackArc(tx: number, ty: number, reachX: number, reachY: number, arcRadius: number, closeRadius: number): boolean {
    if (Math.hypot(tx - reachX, ty - reachY) <= arcRadius) return true;
    return Math.hypot(tx - this.player.x, ty - this.player.y) <= closeRadius;
  }

  private tryAttackMonster(): boolean {
    // 1) Pick primary target using dedicated hostile selector (ignores NPCs, chests, workbenches, buildings)
    const primary = this.findAttackTarget();
    this.currentAttackTarget = primary;
    if (primary && primary.dist > 4) {
      const fdx = primary.x - this.player.x;
      const fdy = primary.y - this.player.y;
      this.player.dir = Math.abs(fdx) > Math.abs(fdy) ? (fdx < 0 ? 'left' : 'right') : fdy < 0 ? 'up' : 'down';
    }

    const { dx, dy } = this.dirOffset();
    const reachX = this.player.x + dx * 24;
    const reachY = this.player.y + dy * 24;
    let hit = false;
    let hitHostile = false;
    const weaponDef = this.equipment.weapon ? ITEMS[this.equipment.weapon.item] : null;
    const rawDmg = (weaponDef?.damage ?? 8) + (this.skills.combat.level - 1) * 3;
    const baseDmg = this.attackBuffTimer > 0 ? Math.round(rawDmg * 1.45) : rawDmg;

    // Attack The Stalker (resistant to starter wooden weapons!)
    if (this.stalker && this.stalker.active) {
      const isPrimary = primary?.kind === 'stalker';
      if (isPrimary || this.isInAttackArc(this.stalker.x, this.stalker.y, reachX, reachY, 46, 44)) {
        hit = true;
        hitHostile = true;
        const wItem = this.equipment.weapon?.item;
        const isStarter = !wItem || wItem === 'wooden_sword';
        if (isStarter) {
          this.spawnFloatingText(this.stalker.x, this.stalker.y - 52, 'RESIST!', '#b88cff');
          this.showToast('Starter weapons barely scratch The Stalker! Craft a Stone or Crystal Blade.');
        } else {
          const dmg = wItem === 'crystal_blade' ? Math.round(baseDmg * 1.4) : Math.round(baseDmg * 0.65);
          this.stalker.hp -= dmg;
          this.stalker.hurtTimer = 0.22;
          this.stalker.behavior = 'recoiling';
          this.shakeTimer = 0.14;
          this.shakeStrength = 3.5;
          this.spawnFloatingText(this.stalker.x, this.stalker.y - 54, `-${dmg}`, '#e0aaff');
          this.spawnParticles(this.stalker.x, this.stalker.y - 26, '#8d5ef2', 12, 75);
          if (this.stalker.hp <= 0) {
            this.spawnDrop('shadow_relic', 1, this.stalker.x, this.stalker.y);
            this.spawnDrop('crystal', 3, this.stalker.x, this.stalker.y);
            this.stalker = null;
            this.journal.stalkerSurvived += 1;
            this.unlockAchievement('stalker_survive');
            sound.playAchievement();
            this.showBanner('boss', 'The Stalker Banished!', 'Its shadow shatters into a glowing Shadow Relic.');
          }
        }
      }
    }

    // Attack 5 Gods Duel Units
    if (this.demonGodContractState.fiveGodsDuelState === 'active' && !this.activeInteriorId) {
      let closestGod: FiveGodDuelUnit | null = null;
      let closestDist = 110;
      for (let gi = 0; gi < this.fiveGodsDuelUnits.length; gi++) {
        const g = this.fiveGodsDuelUnits[gi];
        if (!g.alive) continue;
        const d = Math.hypot(g.x - this.player.x, g.y - this.player.y);
        if (d < closestDist) {
          closestDist = d;
          closestGod = g;
        }
      }
      if (closestGod) {
        hit = true;
        hitHostile = true;
        this.damageFiveGodDuelUnit(closestGod, Math.max(70, baseDmg * 2));
      }
    }

    // Attack Dewa Iblis Manusia (Triangle w/ 1 Eye boss — blocked while awaiting_choice / invulnerable)
    if (
      this.demonGodContractState.bossActive &&
      !this.activeInteriorId &&
      this.demonGodContractState.state === 'combat' &&
      !this.demonGodContractState.isInvulnerable &&
      !this.demonGodContractState.choiceOpen
    ) {
      const dg = this.demonGodContractState;
      const distDg = Math.hypot(dg.bossX - this.player.x, dg.bossY - this.player.y);
      if (distDg <= 92) {
        hit = true;
        hitHostile = true;
        const dmg = dg.fiveGodsBlessingActive ? Math.max(95, baseDmg * 3) : Math.max(8, Math.round(baseDmg * 0.45));
        this.damageDemonGodBoss(dmg);
      }
    }

    // Attack Ogre Village Units (from any hostile village)
    if (!this.activeInteriorId && !this.demonRealmState.active) {
      const ovVillages = this.ogreVillageState.villages ?? [];
      for (let oi = 0; oi < this.ogreUnits.length; oi++) {
        const og = this.ogreUnits[oi];
        if (!og.alive) continue;
        const vEntry = ovVillages.find((v) => v.id === og.villageId);
        const unitFriendly = vEntry
          ? vEntry.coalitionActive || vEntry.playerIsKing
          : this.ogreVillageState.coalitionActive || this.ogreVillageState.playerIsKing;
        if (unitFriendly) continue;
        if (Math.hypot(og.x - this.player.x, og.y - this.player.y) <= (og.role === 'king' ? 76 : 64)) {
          hit = true;
          hitHostile = true;
          this.damageOgreUnit(og, Math.max(14, baseDmg));
          break;
        }
      }
    }

    // Attack Ghost Iblis
    if (this.ghostDemon && this.ghostDemon.active && !this.activeInteriorId) {
      const gd = this.ghostDemon;
      if (Math.hypot(gd.x - this.player.x, gd.y - this.player.y) <= 78) {
        hit = true;
        hitHostile = true;
        gd.hp = Math.max(0, gd.hp - Math.max(12, baseDmg));
        gd.smokeTimer = 0.85;
        this.spawnFloatingText(gd.x, gd.y - 38, `-${Math.max(12, baseDmg)}`, '#fca5a5');
        this.spawnParticles(gd.x, gd.y - 16, '#18181b', 10, 62);
        if (gd.hp <= 0) {
          this.spawnParticles(gd.x, gd.y - 16, '#ef4444', 24, 96);
          this.ghostDemon.active = false;
          this.ghostDemon = null;
          this.ghostDemonId = null;
          this.civilization.ghostDemonId = null;
          sound.playAchievement();
          this.showBanner('boss', 'GHOST IBLIS MUSNAH!', 'Bayangan terkutuk telah dilenyapkan.');
          this.emitHud();
        }
      }
    }

    // Attack Restore Energy block (allows player to damage/destroy it)
    if (!hitHostile && !this.activeInteriorId) {
      for (let bi = this.restoreEnergyBlocks.length - 1; bi >= 0; bi--) {
        const blk = this.restoreEnergyBlocks[bi];
        if (Math.hypot(blk.x - reachX, blk.y - reachY) <= 32 || Math.hypot(blk.x - this.player.x, blk.y - this.player.y) <= 34) {
          hit = true;
          this.damageRestoreEnergyBlock(blk.id, Math.max(18, baseDmg));
          break;
        }
      }
    }

    const heldWeapon = this.equipment.weapon?.item ?? this.inventory[this.selectedSlot]?.item ?? null;
    const isIronWeapon =
      heldWeapon !== null && heldWeapon !== 'wooden_sword' && ITEMS[heldWeapon]?.toolKind === 'sword';
    const isTorchOrFire =
      heldWeapon === 'torch_kit' || heldWeapon === 'shadow_charm' || this.isInSafeZone(this.player.x, this.player.y);

    for (let i = this.monsters.length - 1; i >= 0; i--) {
      const m = this.monsters[i];
      const def = MONSTER_DEFS[m.kind];
      const isPrimary = primary?.kind === 'monster' && primary.id === m.id;
      if (isPrimary || this.isInAttackArc(m.x, m.y, reachX, reachY, def.isBoss ? 44 : 40, def.isBoss ? 42 : 38)) {
        hit = true;
        hitHostile = true;
        let dmg = baseDmg;
        let weakTag = '';
        if ((m.kind === 'wendigo' || m.kind === 'shadow_beast') && isTorchOrFire) {
          dmg = Math.round(dmg * 1.55);
          weakTag = ' FIRE!';
        } else if (m.kind === 'ghoul' && isIronWeapon) {
          dmg = Math.round(dmg * 1.5);
          weakTag = ' WEAK!';
        } else if ((m.kind === 'banshee' || m.kind === 'ancient_demon') && (heldWeapon === 'shadow_charm' || isIronWeapon)) {
          dmg = Math.round(dmg * 1.45);
          weakTag = ' WEAK!';
        }
        m.hp -= dmg;
        m.hurtTimer = 0.16;
        m.aggro = true;
        this.shakeTimer = Math.max(this.shakeTimer, 0.08);
        this.shakeStrength = 2.2;
        const kDist = Math.max(1, Math.hypot(m.x - this.player.x, m.y - this.player.y));
        m.vx = ((m.x - this.player.x) / kDist) * (def.isBoss ? 65 : 140);
        m.vy = ((m.y - this.player.y) / kDist) * (def.isBoss ? 65 : 140);
        this.spawnFloatingText(m.x, m.y - 26, `-${dmg}${weakTag}`, weakTag ? '#ffe066' : '#ff9494');
        this.spawnParticles(m.x, m.y - 12, '#ff7d7d', 7, 65);
        if (m.hp <= 0) {
          for (const drop of def.drops) {
            if (Math.random() <= drop.chance) {
              const count = drop.min + Math.floor(Math.random() * (drop.max - drop.min + 1));
              this.spawnDrop(drop.item, count, m.x, m.y);
            }
          }
          if (!this.journal.monsters.includes(m.kind)) this.journal.monsters.push(m.kind);
          this.journal.totalSlain += 1;
          this.gainSkillXp('combat', def.xp);
          this.advanceQuest('kill', undefined, 1);
          const isMythic = this.isMythicMonsterKind(m.kind);
          if (isMythic) {
            this.ecosystem.mythicSlainCount += 1;
            const repGain = m.kind === 'ancient_demon' ? 30 : 14;
            this.village.reputation = Math.min(100, this.village.reputation + repGain);
            this.player.coins += m.kind === 'ancient_demon' ? 120 : 38;
            this.hudSlowCacheDirty = true;
            this.showToast(`Pahlawan Desa! ${def.name} dikalahkan! (+${repGain} Reputasi)`);
            recordHeroThreatDefeat(this.civilization, 1);
            if (checkImperialHeroEligibility(this.civilization, this.village.reputation, this.day)) {
              this.showBanner(
                'achievement',
                'Dekrit Kekaisaran Siap!',
                'Buka Menu > Civil untuk menerima pengakuan resmi sebagai Champion of Elaria!'
              );
            }
          }
          // Check Supernatural rare monster honor award
          const lwSup = this.ensureLivingWorld();
          const supEntry = lwSup.supernatural.find((s) => s.kind === m.kind);
          if (supEntry) {
            supEntry.kills += 1;
            supEntry.active = false;
            supEntry.lastSeenDay = this.day;
            const honor = grantImperialHonorAward(lwSup, `${m.kind}_${supEntry.kills}`, def.name, 'supernatural', this.day);
            if (honor.awarded) {
              this.player.coins += honor.rewardGold;
              this.addItem(honor.bonusItem, 1, false);
              this.showBanner(
                'achievement',
                `Penghargaan Kekaisaran!`,
                `${honor.title} — +${honor.rewardGold}g, ${ITEMS[honor.bonusItem].name}, Aura Pahlawan 4 Hari!`
              );
            }
          }
          if (def.isBoss) {
            this.journal.bossesDefeated += 1;
            this.advanceQuest('boss', undefined, 1);
            this.unlockAchievement('fearless');
            recordHeroThreatDefeat(this.civilization, 1);
            if (checkImperialHeroEligibility(this.civilization, this.village.reputation, this.day)) {
              this.showBanner(
                'achievement',
                'Dekrit Kekaisaran Siap!',
                'Buka Menu > Civil untuk menerima pengakuan resmi sebagai Champion of Elaria!'
              );
            }
            this.grantMagicProgression(m.kind === 'ancient_demon' ? 95 : 70, m.kind === 'ancient_demon' ? 'Spellbook of the Veil' : 'Oathkeeper Sigil');
            this.showBanner(
              'boss',
              `${def.name} Defeated!`,
              m.kind === 'ancient_demon'
                ? 'Kamu menyelamatkan Desa Elaria dari teror Ancient Demon!'
                : 'You claimed the Guardian Core & conquered the Ancient Ruins!'
            );
          } else {
            this.grantMagicProgression(isMythic ? 28 : 10);
          }
          this.monsters.splice(i, 1);
          sound.playBreak();
        }
      }
    }

    // Attack Living Dragon World Bosses
    for (const d of this.ecosystem.dragons) {
      if (d.state === 'dead') continue;
      const dWx = (d.tx + 0.5) * TILE_SIZE;
      const dWy = (d.ty + 0.5) * TILE_SIZE;
      const hitRadius = 46 * d.size;
      const isPrimary = primary?.kind === 'dragon' && primary.id === d.id;
      if (isPrimary || this.isInAttackArc(dWx, dWy, reachX, reachY, hitRadius + 10, hitRadius + 12)) {
        hit = true;
        hitHostile = true;
        d.hp = Math.max(0, d.hp - baseDmg);
        d.state = 'attacking';
        d.targetTx = Math.floor(this.player.x / TILE_SIZE);
        d.targetTy = Math.floor(this.player.y / TILE_SIZE);
        this.shakeTimer = Math.max(this.shakeTimer, 0.12);
        this.shakeStrength = 3.2;
        this.spawnFloatingText(dWx, dWy - 48 - d.altitude, `-${baseDmg}`, '#ffcf5c');
        this.spawnParticles(dWx, dWy - 16, d.accentColor, 10, 85);
        if (d.hp <= 0) {
          d.state = 'dead';
          d.respawnDay = this.day + 14;
          if (this.ecosystem.activeDragonDisasterId === d.id) this.ecosystem.activeDragonDisasterId = null;
          this.spawnDrop('dragon_scale', 3, dWx, dWy);
          this.spawnDrop('dragon_bone', 2, dWx, dWy);
          this.spawnDrop('dragon_claw', 2, dWx, dWy);
          this.spawnDrop('dragon_heart', 1, dWx, dWy);
          this.spawnDrop('royal_medal', 1, dWx, dWy);
          this.player.coins += 180;
          this.journal.bossesDefeated += 1;
          this.journal.totalSlain += 1;
          this.gainSkillXp('combat', 160);
          this.advanceQuest('boss', undefined, 1);
          this.unlockAchievement('fearless');
          addEcosystemEvent(this.ecosystem, {
            day: this.day,
            kind: 'dragon_slain',
            title: `${d.name} Slain!`,
            detail: `You slew the generation ${d.generation} ${d.kind} dragon and claimed legendary relics!`,
            source: 'Hero Chronicle',
            tx: Math.round(d.tx),
            ty: Math.round(d.ty),
          });
          const lwDr = this.ensureLivingWorld();
          const honorDr = grantImperialHonorAward(lwDr, `${d.id}_g${d.generation}`, d.name, 'dragon', this.day);
          if (honorDr.awarded) {
            this.player.coins += honorDr.rewardGold;
            this.addItem(honorDr.bonusItem, 1, false);
            this.showBanner(
              'boss',
              `${d.name} Dikalahkan!`,
              `Penghargaan Kekaisaran: ${honorDr.title} (+${honorDr.rewardGold}g, ${ITEMS[honorDr.bonusItem].name}, Aura Pahlawan 4 Hari!)`
            );
          } else {
            this.showBanner('boss', `${d.name} Slain!`, 'Claimed Dragon Scales, Bones, Claws & Dragon Heart!');
          }
          sound.playAchievement();
        }
      }
    }

    // Attack Active Goblins (prioritize raiders/aggressive goblins; never accidentally aggro peaceful camp goblins while hitting monsters!)
    for (let i = this.activeGoblins.length - 1; i >= 0; i--) {
      const g = this.activeGoblins[i];
      const hostileGoblin = g.isRaider || g.disposition === 'aggressive';
      if (!hostileGoblin && hitHostile) continue;
      const isPrimary = primary?.kind === 'goblin' && primary.id === g.id;
      if (isPrimary || this.isInAttackArc(g.x, g.y, reachX, reachY, 36, 34)) {
        hit = true;
        if (hostileGoblin) hitHostile = true;
        g.hp -= baseDmg;
        g.hurtTimer = 0.18;
        const kDist = Math.max(1, Math.hypot(g.x - this.player.x, g.y - this.player.y));
        g.vx = ((g.x - this.player.x) / kDist) * 120;
        g.vy = ((g.y - this.player.y) / kDist) * 120;
        this.spawnFloatingText(g.x, g.y - 28, `-${baseDmg}`, '#b8ff9c');
        this.spawnParticles(g.x, g.y - 12, '#73a64a', 7, 65);
        const tribe = this.ecosystem.goblinTribes.find((t) => t.id === g.tribeId);
        if (tribe && !g.isRaider) {
          adjustGoblinTribeRelation(tribe, -6);
          g.disposition = tribe.disposition;
        }
        if (g.hp <= 0) {
          if (Math.random() < 0.75) this.spawnDrop('bone', 1, g.x, g.y);
          if (Math.random() < 0.55) this.spawnDrop('raw_meat', 1, g.x, g.y);
          if (g.role === 'chief' || Math.random() < 0.4) this.spawnDrop('iron_ore', g.role === 'chief' ? 3 : 1, g.x, g.y);
          this.player.coins += g.role === 'chief' ? 28 : 9;
          this.gainSkillXp('combat', g.role === 'chief' ? 42 : 16);
          this.journal.totalSlain += 1;
          this.advanceQuest('kill', undefined, 1);
          if (tribe) {
            tribe.population = Math.max(2, tribe.population - 1);
            if (g.role === 'warrior' || g.role === 'chief') tribe.warriors = Math.max(0, tribe.warriors - 1);
            if (g.isRaider) adjustGoblinTribeRelation(tribe, -4);
          }
          this.activeGoblins.splice(i, 1);
          sound.playBreak();
          if (g.isRaider && !this.activeGoblins.some((o) => o.isRaider && o.tribeId === g.tribeId)) {
            if (this.ecosystem.activeRaidTribeId === g.tribeId) {
              this.ecosystem.activeRaidTribeId = null;
              this.showToast('Goblin raid repelled!');
            }
          }
        } else if (g.hp < g.maxHp * 0.28 && g.isRaider) {
          g.fleeing = true;
        }
      }
    }

    // Attack Active Hostile Elves (Dark Elf raiders/guards)
    for (let i = this.activeElves.length - 1; i >= 0; i--) {
      const e = this.activeElves[i];
      if (e.isAlliedAid) continue;
      const hostileElf = e.isRaider || e.diplomacy === 'hostile' || e.diplomacy === 'at_war';
      if (!hostileElf && hitHostile) continue;
      const isPrimary = primary?.kind === 'elf' && primary.id === e.id;
      if (isPrimary || this.isInAttackArc(e.x, e.y, reachX, reachY, 38, 34)) {
        hit = true;
        if (hostileElf) hitHostile = true;
        e.hp -= baseDmg;
        e.hurtTimer = 0.18;
        const kDist = Math.max(1, Math.hypot(e.x - this.player.x, e.y - this.player.y));
        e.vx = ((e.x - this.player.x) / kDist) * 115;
        e.vy = ((e.y - this.player.y) / kDist) * 115;
        this.spawnFloatingText(e.x, e.y - 30, `-${baseDmg}`, e.faction === 'dark_elf' ? '#e3a8ff' : '#a8fff0');
        this.spawnParticles(e.x, e.y - 12, e.faction === 'dark_elf' ? '#9e47e6' : '#52d6b6', 7, 65);
        const set = this.ecosystem.elfCiv?.settlements.find((s) => s.id === e.settlementId);
        if (set && !e.isRaider) {
          set.relationScore = Math.max(-100, set.relationScore - 8);
          set.diplomacy = set.relationScore <= -40 ? 'hostile' : set.relationScore <= -10 ? 'tense' : set.diplomacy;
          e.diplomacy = set.diplomacy;
        }
        if (e.hp <= 0) {
          this.player.coins += e.role === 'leader' ? 42 : e.role === 'slaver' ? 18 : 12;
          this.gainSkillXp('combat', e.role === 'leader' ? 50 : 22);
          this.journal.totalSlain += 1;
          this.advanceQuest('kill', undefined, 1);
          if (set) {
            set.soldiers = Math.max(1, set.soldiers - 1);
          }
          this.activeElves.splice(i, 1);
          sound.playBreak();
          if (e.isRaider && this.ecosystem.elfCiv?.activeRaidSettlementId === e.settlementId) {
            const left = this.activeElves.some((o) => o.isRaider && o.settlementId === e.settlementId && !o.fleeing);
            if (!left) {
              this.ecosystem.elfCiv.activeRaidSettlementId = null;
              this.showToast('Kelompok penculik Dark Elf berhasil dipukul mundur!');
              addEcosystemEvent(this.ecosystem, {
                day: this.day,
                kind: 'dark_elf_repelled',
                title: 'Serangan Dark Elf Digagalkan!',
                detail: 'Penculik Dark Elf berhasil dikalahkan sebelum membawa kabur penduduk.',
                source: 'Penjaga Desa',
                tx: this.village.centerTx,
                ty: this.village.centerTy,
              });
            }
          }
        } else if (e.isRaider && e.hp < e.maxHp * 0.3) {
          e.fleeing = true;
        }
      }
    }

    // Counter-attack hostile village Guards (defeated guards NEVER die permanently — they surrender & cower!)
    for (let i = 0; i < this.village.villagers.length; i++) {
      const v = this.village.villagers[i];
      if (v.profession !== 'guard' || v.surrendered) continue;
      const hostileGuard =
        this.crimeAlertTimer > 0 ||
        (this.village.criminalRecord?.wantedLevel ?? 0) > 0 ||
        (v.angryTimer ?? 0) > 0;
      if (!hostileGuard) continue;
      const isPrimary = primary?.kind === 'guard' && primary.id === v.id;
      if (isPrimary || this.isInAttackArc(v.x, v.y, reachX, reachY, 40, 36)) {
        hit = true;
        hitHostile = true;
        v.hp = Math.max(1, v.hp - baseDmg);
        v.angryTimer = Math.max(v.angryTimer ?? 0, 20);
        this.spawnFloatingText(v.x, v.y - 30, `-${baseDmg}`, '#ffd27d');
        this.spawnParticles(v.x, v.y - 12, '#ffe082', 6, 55);
        if (v.hp <= 1) {
          v.surrendered = true;
          v.surrenderTimer = 30;
          v.activity = 'surrendering';
          v.emotionalState = 'afraid';
          v.fearOfPlayer = 100;
          sound.playBreak();
          this.spawnFloatingText(v.x, v.y - 44, 'MENYERAH!', '#ffffff');
          this.showToast(`Guard ${v.name} ketakutan dan menyerah! (Tidak mati permanen)`);
          this.saveGame();
        }
        const guardEsc = addDivineWrath(this.civilization, 18, 'Menyerang Guard');
        if (guardEsc === 'stage1_warning') {
          this.triggerDivineStage1Warning('Menyerang Guard Desa');
        } else if (guardEsc === 'stage2_manifest') {
          this.tryManifestDivine();
        }
      }
    }

    // Attack Manifested Divine Boss
    const de = this.civilization.divineEntity;
    if (de && de.manifested) {
      const isPrimary = primary?.kind === 'divine';
      if (isPrimary || this.isInAttackArc(de.bossX, de.bossY, reachX, reachY, 82, 76)) {
        hit = true;
        hitHostile = true;
        const dmg = Math.max(10, Math.round(baseDmg * 1.15));
        de.bossHp = Math.max(0, de.bossHp - dmg);
        this.shakeTimer = Math.max(this.shakeTimer, 0.14);
        this.shakeStrength = 3.8;
        this.spawnFloatingText(de.bossX, de.bossY - 96, `-${dmg}`, '#fff0a8');
        this.spawnParticles(de.bossX, de.bossY - 48, '#ffe680', 12, 85);
        if (de.bossHp <= 0) {
          this.handleDivineDefeated();
        }
      }
    }

    // Hunt passive wildlife ONLY when no hostile enemy was struck in this swing
    if (!hitHostile) {
      for (let i = this.animals.length - 1; i >= 0; i--) {
        const a = this.animals[i];
        if (this.isInAttackArc(a.x, a.y, reachX, reachY, 32, 30)) {
          hit = true;
          a.hp -= baseDmg;
          a.hurtTimer = 0.18;
          a.fleeTimer = 3.2;
          this.spawnFloatingText(a.x, a.y - 22, `-${baseDmg}`, '#ffbe7b');
          this.spawnParticles(a.x, a.y - 8, '#f5c299', 6, 55);
          if (a.hp <= 0) {
            if (a.kind === 'anaconda') {
              this.spawnDrop('raw_meat', 3, a.x, a.y);
              this.spawnDrop('leather', 2, a.x, a.y);
              if (Math.random() < 0.6) this.spawnDrop('alchemy_reagent', 1, a.x, a.y);
            } else {
              this.spawnDrop('raw_meat', a.kind === 'deer' ? 2 : 1, a.x, a.y);
              if (a.kind === 'deer' || Math.random() < 0.55) this.spawnDrop('leather', 1, a.x, a.y);
            }
            this.animals.splice(i, 1);
            sound.playBreak();
          }
        }
      }
    }

    // Physical attacks against buildings deal very tiny damage (use Inferno Flask / fire!)
    if (!hitHostile && !this.activeInteriorId) {
      const htx = Math.floor(reachX / TILE_SIZE);
      const hty = Math.floor(reachY / TILE_SIZE);
      const bTypes = new Set<string>(['wooden_house', 'stone_house', 'abandoned_house', 'livestock_barn', 'wooden_wall', 'stone_wall', 'watchtower']);
      let hitBuilding = false;
      for (let ty = hty - 1; ty <= hty + 1 && !hitBuilding; ty++) {
        for (let tx = htx - 1; tx <= htx + 1 && !hitBuilding; tx++) {
          if (tx < 0 || ty < 0 || tx >= this.world.width || ty >= this.world.height) continue;
          const oid = this.world.objectGrid[ty * this.world.width + tx];
          if (oid === -1) continue;
          const obj = this.objectById.get(oid);
          if (!obj || !bTypes.has(obj.type)) continue;
          const cx = (tx + 0.5) * TILE_SIZE;
          const cy = (ty + 0.5) * TILE_SIZE;
          if (Math.hypot(cx - reachX, cy - reachY) <= 44) {
            const tinyDmg = Math.max(1, Math.min(3, Math.round(baseDmg * 0.08)));
            obj.hp = Math.max(0, obj.hp - tinyDmg);
            obj.shakeTimer = 0.16;
            this.shakingObjects.add(obj);
            this.spawnFloatingText(cx, cy - 30, `-${tinyDmg} (Keras!)`, '#d6d3d1');
            this.spawnParticles(cx, cy - 8, '#c2a679', 4, 42);
            if (obj.hp <= 0) {
              this.collapseBurnedBuilding(obj);
            } else {
              this.buildingDamageMap.set(`${obj.tx},${obj.ty}`, {
                tx: obj.tx,
                ty: obj.ty,
                hp: Math.round(obj.hp),
                maxHp: obj.maxHp,
                burningTimer: obj.burningTimer,
              });
            }
            hit = true;
            hitBuilding = true;
          }
        }
      }
    }

    if (hit) {
      this.player.swingKind = 'sword';
      this.player.swingTimer = this.player.swingDuration;
      this.consumeToolDurability('weapon');
      sound.playHit();
      this.currentAttackTarget = this.findAttackTarget();
      this.emitHud();
    }
    return hit;
  }

  private warnLowStamina(): void {
    if (this.player.exhaustedNoticeTimer <= 0) {
      this.player.exhaustedNoticeTimer = 2.0;
      this.spawnFloatingText(this.player.x, this.player.y - 36, 'Low Stamina!', '#ffb86b');
      this.showToast('Low stamina! Eat food or rest at campfire.');
    }
  }

  private destroyObject(obj: WorldObject): void {
    this.chunks.removeObject(obj);
    this.regrowObjects.delete(obj);
    this.shakingObjects.delete(obj);
    this.burningObjects.delete(obj);
    removeWorldObject(this.world, obj.id);
    this.objectById.delete(obj.id);
    const key = `${obj.tx},${obj.ty}`;
    this.buildingDamageMap.delete(key);
    if (this.addedObjectMap.has(key)) this.addedObjectMap.delete(key);
    else this.removedObjectKeys.add(key);
  }

  private collapseBurnedBuilding(obj: WorldObject): void {
    const cx = (obj.tx + 0.5) * TILE_SIZE;
    const cy = (obj.ty + 0.5) * TILE_SIZE;
    this.spawnParticles(cx, cy - 10, '#ff6b1a', 26, 110);
    this.spawnParticles(cx, cy - 6, '#3b2b26', 20, 75);
    this.spawnFloatingText(cx, cy - 36, 'RUNTUH!', '#fca5a5');
    this.spawnDrop('wood', 3, cx, cy);
    this.spawnDrop('stone', 2, cx, cy);
    this.spawnDrop('coal', 2, cx, cy);
    if (obj.type === 'abandoned_house') {
      this.spawnDrop('sulfur_tar', 1, cx, cy);
    }
    const hid1 = `player_h_${obj.tx}_${obj.ty}`;
    const hid2 = `abandoned_h_${obj.tx}_${obj.ty}`;
    this.interiors.delete(hid1);
    this.interiors.delete(hid2);
    sound.playBreak();
    this.destroyObject(obj);
    this.showToast('Sebuah bangunan terbakar habis dan runtuh!');
  }

  private spawnDrop(item: ItemId, count: number, x: number, y: number, initialCooldown = 0): void {
    const def = ITEMS[item];
    const important = def.rarity === 'rare' || def.rarity === 'epic' || item === 'wedding_ring';
    // Merge into an existing nearby stack of the same item to avoid entity bloat
    if (def.maxStack > 1) {
      for (const d of this.drops) {
        if (d.item === item && d.count < def.maxStack && Math.hypot(d.x - x, d.y - y) < 28) {
          const take = Math.min(def.maxStack - d.count, count);
          d.count += take;
          count -= take;
          if (count <= 0) return;
        }
      }
    }
    // Cap total dropped item entities cleanly (never evict rare/important items first)
    if (this.drops.length >= MAX_DROPS) {
      const evictIdx = this.drops.findIndex((d) => !d.important);
      if (evictIdx !== -1) this.drops.splice(evictIdx, 1);
    }
    const angle = Math.random() * Math.PI * 2;
    const speed = 34 + Math.random() * 20;
    this.drops.push({
      id: this.nextDropId++,
      item,
      count,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      z: 8,
      vz: 112,
      age: 0,
      pickupCooldown: initialCooldown,
      important,
    });
  }

  private spawnParticles(x: number, y: number, color: string, count: number, speed: number): void {
    // Skip spawning particles far outside camera viewport
    const viewWWorld = this.viewWidth / this.pixelScale;
    const viewHWorld = this.viewHeight / this.pixelScale;
    if (x < this.camX - 48 || x > this.camX + viewWWorld + 48 || y < this.camY - 48 || y > this.camY + viewHWorld + 48) return;
    const actualCount = this.lowFx ? Math.max(2, Math.floor(count * 0.45)) : count;
    for (let i = 0; i < actualCount; i++) {
      let idx = this.particleCount;
      if (idx >= MAX_PARTICLES) {
        idx = Math.floor(Math.random() * MAX_PARTICLES);
      } else {
        this.particleCount++;
      }
      const p = this.particlePool[idx];
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.65);
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * sp;
      p.vy = Math.sin(a) * sp - 24;
      p.size = Math.random() > 0.5 ? 3 : 2;
      p.color = color;
      p.life = 0;
      p.maxLife = 0.35 + Math.random() * 0.32;
      p.gravity = 165;
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    let idx = this.floatingTextCount;
    if (idx >= MAX_FLOATING_TEXTS) {
      idx = 0;
    } else {
      this.floatingTextCount++;
    }
    const ft = this.floatingTextPool[idx];
    ft.x = x;
    ft.y = y;
    ft.text = text;
    ft.color = color;
    ft.life = 0;
    ft.maxLife = 1.05;
  }

  private dirOffset(): { dx: number; dy: number } {
    switch (this.player.dir) {
      case 'up':
        return { dx: 0, dy: -1 };
      case 'down':
        return { dx: 0, dy: 1 };
      case 'left':
        return { dx: -1, dy: 0 };
      case 'right':
        return { dx: 1, dy: 0 };
    }
  }

  private makeTarget(info: Omit<TargetInfo, 'shortLabel'>): TargetInfo {
    return { ...info, shortLabel: getShortActionLabel(info.actionType, info.label) };
  }

  private evaluateObjectTarget(obj: WorldObject): TargetInfo | null {
    const { tx, ty } = obj;
    const activeSlot = this.inventory[this.selectedSlot];
    if (obj.type === 'lilypad' || obj.type === 'reed' || obj.type === 'ruin_pillar') return null;

    if (obj.type === 'campfire' || obj.type === 'large_bonfire') {
      const maxFuel = obj.maxFuel ?? CAMPFIRE_MAX_FUEL;
      if ((obj.fuel ?? 0) <= 0 || (activeSlot?.item === 'wood' && (obj.fuel ?? 0) < maxFuel - 10)) {
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Add Wood (Fuel)', actionType: 'fuel' });
      }
      return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Cook by Fire', actionType: 'station', station: 'cooking' });
    }
    if (obj.type === 'wooden_gate' || obj.type === 'stone_gate') {
      if (obj.hp < obj.maxHp && activeSlot && (activeSlot.item === 'wood' || activeSlot.item === 'stone')) {
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Repair Gate', actionType: 'repair' });
      }
      return this.makeTarget({ objectId: obj.id, tx, ty, label: obj.isOpen ? 'Close Gate' : 'Open Gate', actionType: 'gate' });
    }
    if (obj.type === 'wooden_wall' || obj.type === 'stone_wall' || obj.type === 'wooden_fence' || obj.type === 'defensive_spikes') {
      if (obj.hp < obj.maxHp) {
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Repair Defense', actionType: 'repair' });
      }
      return null;
    }
    if (obj.type === 'watchtower') {
      return this.makeTarget({
        objectId: obj.id,
        tx,
        ty,
        label: this.player.lookoutActive ? 'Exit Lookout' : 'Lookout View',
        actionType: 'watchtower',
      });
    }
    if (obj.type === 'bench') {
      if (this.player.sitting && this.sittingBenchPos?.objectId === obj.id) {
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Stand Up', actionType: 'bench_stand' });
      }
      return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Sit & Rest', actionType: 'sit' });
    }
    if (obj.type === 'oak_tree') {
      if (obj.hasFruit) return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Pick Apples', actionType: 'pick_fruit' });
      return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Chop Oak Tree', actionType: 'chop' });
    }
    switch (obj.type) {
      case 'pine_tree':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Chop Pine Tree', actionType: 'chop' });
      case 'log':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Chop Log', actionType: 'chop' });
      case 'rock':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Mine Stone', actionType: 'mine' });
      case 'iron_rock':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Mine Iron Ore', actionType: 'mine' });
      case 'coal_rock':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Mine Coal', actionType: 'mine' });
      case 'ore_rock':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Mine Crystal Ore', actionType: 'mine' });
      case 'berry_bush':
        if (obj.hasFruit) return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Pick Sunberries', actionType: 'pick_fruit' });
        return null;
      case 'fiber_tuft':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Gather Fiber', actionType: 'forage' });
      case 'wildflower':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Pick Flower', actionType: 'forage' });
      case 'mushroom':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Pick Mushroom', actionType: 'forage' });
      case 'wooden_house':
      case 'stone_house':
        return this.makeTarget({
          objectId: obj.id,
          tx,
          ty,
          label: 'Enter House',
          actionType: 'enter_door',
          interiorId: `player_h_${tx}_${ty}`,
        });
      case 'abandoned_house':
        return this.makeTarget({
          objectId: obj.id,
          tx,
          ty,
          label: 'Masuki Rumah Terbengkalai',
          actionType: 'enter_door',
          interiorId: `abandoned_h_${tx}_${ty}`,
        });
      case 'livestock_barn':
        return this.makeTarget({
          objectId: obj.id,
          tx,
          ty,
          label: 'Masuki Bangunan Ternak',
          actionType: 'enter_door',
          interiorId: `barn_${tx}_${ty}`,
        });
      case 'workbench':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Use Workbench', actionType: 'station', station: 'workbench' });
      case 'furnace':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Use Furnace', actionType: 'station', station: 'furnace' });
      case 'cooking_station':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Cook Meals', actionType: 'station', station: 'cooking' });
      case 'chest':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Open Chest', actionType: 'chest', chestId: obj.chestId });
      case 'treasure_chest':
        if (!obj.opened) return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Open Treasure!', actionType: 'treasure' });
        return null;
      case 'shrine':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Restore Energy', actionType: 'rest' });
      case 'signpost':
        return this.makeTarget({ objectId: obj.id, tx, ty, label: 'Read Sign', actionType: 'read' });
    }
    return null;
  }

  private evaluateTargetForTile(tx: number, ty: number): TargetInfo | null {
    if (tx < 0 || ty < 0 || tx >= this.world.width || ty >= this.world.height) return null;
    const tcx = (tx + 0.5) * TILE_SIZE;
    const tcy = (ty + 0.5) * TILE_SIZE;
    if (Math.hypot(this.npc.x - tcx, this.npc.y - tcy) < 24) {
      return this.makeTarget({ objectId: null, tx, ty, label: 'Talk / Shop (Rowan)', actionType: 'npc' });
    }
    for (const v of this.village.villagers) {
      if (v.marriedToPlayer || this.abductedVillagerIds.has(v.id)) continue;
      if (Math.hypot(v.x - tcx, v.y - tcy) < 22) {
        return this.makeTarget({
          objectId: null,
          tx,
          ty,
          label: `Trade: ${v.name} (${v.profession})`,
          actionType: 'villager',
          villagerId: v.id,
        });
      }
    }
    // Check completed village buildings (enterable doors & repairs!)
    for (const b of this.village.buildings) {
      if (b.stage >= 4 && Math.abs(b.tx - tx) <= 1 && Math.abs(b.ty - ty) <= 1) {
        if (b.hp < b.maxHp) {
          return this.makeTarget({ objectId: null, tx: b.tx, ty: b.ty, label: `Repair ${b.type.replace('_', ' ')}`, actionType: 'repair_building', buildingId: b.id });
        }
        if (b.interiorId && isEnterableVillageBuilding(b.type)) {
          return this.makeTarget({ objectId: null, tx: b.tx, ty: b.ty, label: 'Enter House', actionType: 'enter_door', interiorId: b.interiorId });
        }
      }
    }

    const activeSlot = this.inventory[this.selectedSlot];
    const activeDef = activeSlot ? ITEMS[activeSlot.item] : null;
    const idx = ty * this.world.width + tx;
    const tile = this.world.tiles[idx];
    const objId = this.world.objectGrid[idx];
    const obj = objId !== -1 ? this.objectById.get(objId) : undefined;

    // 1) If holding a buildable/placeable item and tile is empty/non-water, show build preview
    if (activeDef && (activeDef.placesObject || activeDef.placesTile !== undefined)) {
      const canPlace =
        tx >= 1 &&
        ty >= 1 &&
        tx < this.world.width - 1 &&
        ty < this.world.height - 1 &&
        !isWaterTile(tile) &&
        (activeDef.placesTile !== undefined || objId === -1);
      if (canPlace || !obj) {
        return this.makeTarget({ objectId: null, tx, ty, label: canPlace ? `Build ${activeDef.name}` : `Blocked`, actionType: 'place' });
      }
    }

    // 2) Farm plot checks
    const fp = this.farmPlots.get(`${tx},${ty}`);
    if (fp && fp.cropId) {
      const cropDef = CROPS[fp.cropId];
      if (fp.progress >= cropDef.growDays) {
        return this.makeTarget({ objectId: null, tx, ty, label: `Harvest ${cropDef.name}`, actionType: 'harvest' });
      }
      if (activeSlot?.item === 'fertilizer' && !fp.fertilized) {
        return this.makeTarget({ objectId: null, tx, ty, label: 'Fertilize Crop', actionType: 'fertilize' });
      }
      if (!fp.watered && this.equipment.watering_can) {
        return this.makeTarget({ objectId: null, tx, ty, label: 'Water Crop', actionType: 'water' });
      }
    } else if (tile === TileType.TILLED_SOIL || tile === TileType.WATERED_SOIL) {
      if (activeDef?.cropId) {
        return this.makeTarget({ objectId: null, tx, ty, label: `Plant ${CROPS[activeDef.cropId].name}`, actionType: 'plant' });
      }
      if (activeSlot?.item === 'fertilizer') {
        return this.makeTarget({ objectId: null, tx, ty, label: 'Fertilize Soil', actionType: 'fertilize' });
      }
      if (!fp?.watered && this.equipment.watering_can) {
        return this.makeTarget({ objectId: null, tx, ty, label: 'Water Soil', actionType: 'water' });
      }
    }

    // 3) Ground drops on this tile
    for (const d of this.drops) {
      if (Math.hypot(d.x - tcx, d.y - tcy) < 22) {
        return this.makeTarget({
          objectId: null,
          dropId: d.id,
          tx,
          ty,
          label: `Collect ${ITEMS[d.item].name}`,
          actionType: 'collect_drop',
        });
      }
    }

    // 4) Water interactions
    if (isWaterTile(tile)) {
      if (tile === TileType.DEEP_WATER && (this.player.isSwimming || this.player.inBoat)) {
        const ptx = Math.floor(this.player.x / TILE_SIZE);
        const pty = Math.floor(this.player.y / TILE_SIZE);
        if (Math.abs(tx - ptx) <= 1 && Math.abs(ty - pty) <= 1) {
          return this.makeTarget({ objectId: null, tx, ty, label: 'Dive Underwater', actionType: 'dive' });
        }
      }
      if (this.player.thirst < 88 || this.player.waterCanCharges < this.player.maxWaterCanCharges) {
        return this.makeTarget({ objectId: null, tx, ty, label: 'Drink & Refill Can', actionType: 'drink' });
      }
      if (this.equipment.fishing_rod) {
        return this.makeTarget({ objectId: null, tx, ty, label: 'Fish', actionType: 'fish' });
      }
    }

    // 5) World object interactions
    if (obj) {
      const objTarget = this.evaluateObjectTarget(obj);
      if (objTarget) return objTarget;
    }

    // 6) Till soil on explicitly tapped soil tile (when Hoe is equipped in equipment slot)
    //    or when holding a farming item (Hoe / Seed / Fertilizer) — never overrides build items.
    const isSelectedTileTap = Boolean(this.selectedTile && this.selectedTile.tx === tx && this.selectedTile.ty === ty);
    if (
      this.equipment.hoe &&
      (this.isFarmingModeActive() || isSelectedTileTap) &&
      objId === -1 &&
      (tile === TileType.GRASS || tile === TileType.MEADOW_GRASS || tile === TileType.DIRT)
    ) {
      return this.makeTarget({ objectId: null, tx, ty, label: 'Till Soil', actionType: 'till' });
    }
    return null;
  }

  private getSelectedTileInfo(): SelectedTileInfo | null {
    if (!this.selectedTile) return null;
    const { tx, ty } = this.selectedTile;
    const activeSlot = this.inventory[this.selectedSlot];
    const activeDef = activeSlot ? ITEMS[activeSlot.item] : null;
    const isBuildPreview = Boolean(activeDef && (activeDef.placesObject || activeDef.placesTile !== undefined));
    const isMovePreview = this.interactionMode === 'move' && Boolean(this.movingBuilding);
    const isDemolishTarget = this.interactionMode === 'demolish';
    const idx = ty * this.world.width + tx;
    const tile = this.world.tiles[idx];
    const objId = this.world.objectGrid[idx];
    const obj = objId !== -1 ? this.objectById.get(objId) : undefined;
    const t = this.evaluateTargetForTile(tx, ty);
    const distOk = Math.hypot((tx + 0.5) * TILE_SIZE - this.player.x, (ty + 0.5) * TILE_SIZE - this.player.y) <= TILE_SIZE * 4.2;
    const canManageBuilding = Boolean(
      !this.activeInteriorId &&
        ((obj && MANAGED_BUILDINGS.has(obj.type)) || tile === TileType.TILLED_SOIL || tile === TileType.WATERED_SOIL)
    );

    let valid = Boolean(t) && (distOk || t?.actionType === 'watchtower');
    let label = t?.label ?? null;
    if (isDemolishTarget) {
      valid = canManageBuilding;
      label = canManageBuilding
        ? `Demolish ${obj ? this.formatObjectName(obj.type) : 'Farm Plot'}`
        : 'Select a building or farm plot';
    } else if (isMovePreview) {
      valid =
        distOk &&
        tx >= 1 &&
        ty >= 1 &&
        tx < this.world.width - 1 &&
        ty < this.world.height - 1 &&
        !isWaterTile(tile) &&
        objId === -1;
      label = valid
        ? `Place ${this.formatObjectName(this.movingBuilding!.type)}`
        : 'Blocked tile';
    } else if (this.interactionMode === 'move') {
      valid = Boolean(obj && MANAGED_BUILDINGS.has(obj.type) && this.addedObjectMap.has(`${tx},${ty}`));
      label = valid && obj ? `Move ${this.formatObjectName(obj.type)}` : 'Select your building';
    } else if (isBuildPreview) {
      valid =
        distOk &&
        tx >= 1 &&
        ty >= 1 &&
        tx < this.world.width - 1 &&
        ty < this.world.height - 1 &&
        !isWaterTile(tile) &&
        (activeDef?.placesTile !== undefined || objId === -1);
      label = t?.label ?? 'Blocked';
    }

    const fuelPct =
      obj && (obj.type === 'campfire' || obj.type === 'large_bonfire') && obj.maxFuel
        ? Math.round(((obj.fuel ?? 0) / obj.maxFuel) * 100)
        : undefined;
    const hpPct =
      obj &&
      (obj.type === 'wooden_wall' ||
        obj.type === 'stone_wall' ||
        obj.type === 'wooden_gate' ||
        obj.type === 'stone_gate' ||
        obj.type === 'wooden_fence' ||
        obj.type === 'defensive_spikes' ||
        MANAGED_BUILDINGS.has(obj.type)) &&
      obj.maxHp > 0
        ? Math.round((obj.hp / obj.maxHp) * 100)
        : undefined;

    return {
      tx,
      ty,
      valid,
      label,
      actionType: t?.actionType ?? null,
      isBuildPreview: isBuildPreview && this.interactionMode === 'normal',
      isMovePreview,
      isDemolishTarget,
      canManageBuilding,
      previewItem: isBuildPreview && activeSlot ? activeSlot.item : null,
      objectId: obj?.id ?? null,
      fuelPct,
      hpPct,
    };
  }

  private findInteractTarget(): TargetInfo | null {
    // 1) While sitting on a bench, Stand Up is the sole contextual USE action
    if (this.player.sitting && this.sittingBenchPos) {
      return this.makeTarget({
        objectId: this.sittingBenchPos.objectId,
        tx: this.sittingBenchPos.tx,
        ty: this.sittingBenchPos.ty,
        label: 'Stand Up',
        actionType: 'bench_stand',
      });
    }

    // Interior interactions: exit door, bed, chest, workbench, cooking station, furniture placement
    if (this.activeInteriorId) {
      const intr = this.interiors.get(this.activeInteriorId);
      if (!intr) return null;
      const door = getDoorTile(intr);
      const px = this.player.x;
      const py = this.player.y;
      if (this.selectedTile) {
        const stx = this.selectedTile.tx;
        const sty = this.selectedTile.ty;
        if (stx === door.tx && sty === door.ty) {
          return this.makeTarget({ objectId: null, tx: door.tx, ty: door.ty, label: 'Exit House', actionType: 'exit_door' });
        }
        const furn = intr.furniture.find((f) => f.tx === stx && f.ty === sty && f.kind !== 'rug');
        if (furn) {
          if (isBedKind(furn.kind)) {
            return this.makeTarget({ objectId: null, tx: furn.tx, ty: furn.ty, label: `Sleep (${getFurnitureLabel(furn.kind)})`, actionType: 'sleep_bed', interiorId: intr.id, furnitureId: furn.id });
          }
          if (furn.kind === 'chest' && furn.chestId) {
            const isLocked = Boolean(furn.locked && !this.unlockedInteriorChests.has(furn.chestId));
            return this.makeTarget({
              objectId: null,
              tx: furn.tx,
              ty: furn.ty,
              label: isLocked ? 'Buka Peti Terkunci (Linggis)' : furn.ownedByVillage ? 'Inspect Villager Chest' : 'Open Chest',
              actionType: 'interior_chest',
              chestId: furn.chestId,
            });
          }
          if (furn.kind === 'workbench') {
            return this.makeTarget({ objectId: null, tx: furn.tx, ty: furn.ty, label: 'Use Workbench', actionType: 'station', station: 'workbench' });
          }
          if (furn.kind === 'cooking_station' || furn.kind === 'fireplace') {
            return this.makeTarget({ objectId: null, tx: furn.tx, ty: furn.ty, label: 'Cook Meals', actionType: 'station', station: 'cooking' });
          }
          if (furn.kind === 'lamp') {
            return this.makeTarget({ objectId: null, tx: furn.tx, ty: furn.ty, label: (intr.lampLit ?? true) ? 'Matikan Lampu' : 'Nyalakan Lampu', actionType: 'toggle_lamp', interiorId: intr.id, furnitureId: furn.id });
          }
        }
        const slot = this.inventory[this.selectedSlot];
        const kind = slot ? FURNITURE_ITEM_TO_KIND[slot.item] : undefined;
        if (intr.ownerType === 'player' && kind && stx >= 1 && stx < intr.roomW - 1 && sty >= 2 && sty < intr.roomH - 1 && !intr.furniture.some((f) => f.kind !== 'rug' && f.tx === stx && f.ty === sty)) {
          return this.makeTarget({ objectId: null, tx: stx, ty: sty, label: `Place ${getFurnitureLabel(kind)}`, actionType: 'place' });
        }
      }
      // Proximity interior targets — pick strictly ONE best target prioritizing facing direction
      const { dx: ifx, dy: ify } = this.dirOffset();
      const interiorCandidates: { target: TargetInfo; inFront: boolean; score: number }[] = [];
      const pushInterior = (t: TargetInfo, tx: number, ty: number, maxDist: number) => {
        const cx = (tx + 0.5) * TILE_SIZE;
        const cy = (ty + 0.5) * TILE_SIZE;
        const dist = Math.hypot(cx - px, cy - py);
        if (dist >= maxDist) return;
        const dot = dist > 2 ? ((cx - px) * ifx + (cy - py) * ify) / dist : 1;
        const inFront = dist < 18 || dot >= 0.35;
        interiorCandidates.push({ target: t, inFront, score: dist - dot * 14 });
      };
      pushInterior(this.makeTarget({ objectId: null, tx: door.tx, ty: door.ty, label: 'Exit House', actionType: 'exit_door' }), door.tx, door.ty, 38);
      for (const f of intr.furniture) {
        if (f.kind === 'rug') continue;
        if (isBedKind(f.kind)) {
          pushInterior(this.makeTarget({ objectId: null, tx: f.tx, ty: f.ty, label: `Sleep (${getFurnitureLabel(f.kind)})`, actionType: 'sleep_bed', interiorId: intr.id, furnitureId: f.id }), f.tx, f.ty, 42);
        } else if (f.kind === 'chest' && f.chestId) {
          const isLocked = Boolean(f.locked && !this.unlockedInteriorChests.has(f.chestId));
          pushInterior(
            this.makeTarget({
              objectId: null,
              tx: f.tx,
              ty: f.ty,
              label: isLocked ? 'Buka Peti Terkunci (Linggis)' : f.ownedByVillage ? 'Inspect Chest' : 'Open Chest',
              actionType: 'interior_chest',
              chestId: f.chestId,
            }),
            f.tx,
            f.ty,
            42
          );
        } else if (f.kind === 'workbench') {
          pushInterior(this.makeTarget({ objectId: null, tx: f.tx, ty: f.ty, label: 'Use Workbench', actionType: 'station', station: 'workbench' }), f.tx, f.ty, 42);
        } else if (f.kind === 'cooking_station' || f.kind === 'fireplace') {
          pushInterior(this.makeTarget({ objectId: null, tx: f.tx, ty: f.ty, label: 'Cook Meals', actionType: 'station', station: 'cooking' }), f.tx, f.ty, 42);
        } else if (f.kind === 'lamp') {
          pushInterior(this.makeTarget({ objectId: null, tx: f.tx, ty: f.ty, label: (intr.lampLit ?? true) ? 'Matikan Lampu' : 'Nyalakan Lampu', actionType: 'toggle_lamp', interiorId: intr.id, furnitureId: f.id }), f.tx, f.ty, 42);
        }
      }
      if (interiorCandidates.length === 0) return null;
      interiorCandidates.sort((a, b) => (a.inFront !== b.inFront ? (a.inFront ? -1 : 1) : a.score - b.score));
      return interiorCandidates[0].target;
    }

    // 2) Player's tapped/selected tile always takes top priority
    if (this.selectedTile) {
      return this.evaluateTargetForTile(this.selectedTile.tx, this.selectedTile.ty);
    }

    const px = this.player.x;
    const py = this.player.y;
    const { dx: faceX, dy: faceY } = this.dirOffset();
    const candidates: { target: TargetInfo; tier: number; dist: number; inFront: boolean; dot: number }[] = [];
    const pushCandidate = (target: TargetInfo | null, dist: number, worldX?: number, worldY?: number) => {
      if (!target || target.actionType === 'place' || target.actionType === 'attack') return;
      const tcx = worldX ?? (target.tx + 0.5) * TILE_SIZE;
      const tcy = worldY ?? (target.ty + 0.5) * TILE_SIZE;
      const vLen = Math.hypot(tcx - px, tcy - py);
      const dot = vLen > 2 ? ((tcx - px) * faceX + (tcy - py) * faceY) / vLen : 1;
      const inFront = dist < 18 || dot >= 0.35;
      candidates.push({ target, tier: getTargetPriorityTier(target.actionType), dist, inFront, dot });
    };

    // Elder Rowan
    const npcDist = this.elderDead ? Infinity : Math.hypot(this.npc.x - px, this.npc.y - py);
    if (!this.elderDead && npcDist <= 48) {
      pushCandidate(
        this.makeTarget({
          objectId: null,
          tx: Math.floor(this.npc.x / TILE_SIZE),
          ty: Math.floor(this.npc.y / TILE_SIZE),
          label: 'Talk / Shop (Rowan)',
          actionType: 'npc',
        }),
        npcDist,
        this.npc.x,
        this.npc.y
      );
    }

    // Autonomous villagers
    for (const v of this.village.villagers) {
      if (v.marriedToPlayer || this.abductedVillagerIds.has(v.id)) continue;
      const vd = Math.hypot(v.x - px, v.y - py);
      if (vd <= 46) {
        pushCandidate(
          this.makeTarget({
            objectId: null,
            tx: Math.floor(v.x / TILE_SIZE),
            ty: Math.floor(v.y / TILE_SIZE),
            label: `Trade: ${v.name} (${v.profession})`,
            actionType: 'villager',
            villagerId: v.id,
          }),
          vd,
          v.x,
          v.y
        );
      }
    }

    // Nearby enterable village building doors & damaged building repair
    for (const b of this.village.buildings) {
      if (b.stage >= 4) {
        const bx = (b.tx + 0.5) * TILE_SIZE;
        const by = (b.ty + 0.9) * TILE_SIZE;
        const bd = Math.hypot(bx - px, by - py);
        if (bd <= 54) {
          if (b.hp < b.maxHp) {
            pushCandidate(this.makeTarget({ objectId: null, tx: b.tx, ty: b.ty, label: `Repair ${b.type.replace('_', ' ')}`, actionType: 'repair_building', buildingId: b.id }), bd, bx, by);
          } else if (b.interiorId && isEnterableVillageBuilding(b.type)) {
            pushCandidate(this.makeTarget({ objectId: null, tx: b.tx, ty: b.ty, label: 'Enter House', actionType: 'enter_door', interiorId: b.interiorId }), bd, bx, by);
          }
        }
      }
    }

    // Nearby enterable civilization doors (Villages, Kingdoms, High/Dark Elf, Goblin, Imperial!)
    const civDoor = findNearbyCivilizationDoor(
      px,
      py,
      this.civilization,
      this.ecosystem.livingWorld,
      this.ecosystem.elfCiv,
      this.ecosystem.goblinTribes,
      this.ecosystem.empire,
      54
    );
    if (civDoor) {
      if (this.pendingWorldDoorMap.size >= 24 && !this.pendingWorldDoorMap.has(civDoor.id)) {
        const oldestKey = this.pendingWorldDoorMap.keys().next().value;
        if (oldestKey !== undefined) this.pendingWorldDoorMap.delete(oldestKey);
      }
      this.pendingWorldDoorMap.set(civDoor.id, civDoor);
      const dd = Math.hypot(civDoor.doorX - px, civDoor.doorY - py);
      pushCandidate(
        this.makeTarget({
          objectId: null,
          tx: civDoor.outdoorTx,
          ty: civDoor.outdoorTy,
          label: `Masuk: ${civDoor.label}`,
          actionType: 'enter_door',
          interiorId: civDoor.id,
          exitWorldX: civDoor.exitX,
          exitWorldY: civDoor.exitY,
        }),
        dd,
        civDoor.doorX,
        civDoor.doorY
      );
    }

    // Nearby World Population NPCs across ALL civilizations (trade, talk, quests, social!)
    const wPopNear = this.ecosystem.livingWorld?.worldPopulation;
    if (wPopNear) {
      for (let i = 0; i < wPopNear.npcs.length; i++) {
        const wn = wPopNear.npcs[i];
        if (!wn.alive) continue;
        const wd = Math.hypot(wn.x - px, wn.y - py);
        if (wd <= 46) {
          pushCandidate(
            this.makeTarget({
              objectId: null,
              tx: Math.floor(wn.x / TILE_SIZE),
              ty: Math.floor(wn.y / TILE_SIZE),
              label: `${wn.name} (${WORLD_NPC_ROLE_LABELS[wn.role]})`,
              actionType: 'world_npc',
              worldNpcId: wn.id,
            }),
            wd,
            wn.x,
            wn.y
          );
        }
      }
    }

    // Nearby ground drops
    for (const d of this.drops) {
      const dd = Math.hypot(d.x - px, d.y - py);
      if (dd <= 46) {
        pushCandidate(
          this.makeTarget({
            objectId: null,
            dropId: d.id,
            tx: Math.floor(d.x / TILE_SIZE),
            ty: Math.floor(d.y / TILE_SIZE),
            label: `Collect ${ITEMS[d.item].name}`,
            actionType: 'collect_drop',
          }),
          dd,
          d.x,
          d.y
        );
      }
    }

    // Nearby world objects within flexible world-pixel interaction radii (separate from collision!)
    const ptx = Math.floor(px / TILE_SIZE);
    const pty = Math.floor(py / TILE_SIZE);
    this.chunks.forEachVisibleObject(ptx - 2, ptx + 2, pty - 2, pty + 2, (obj) => {
      const ocx = (obj.tx + 0.5) * TILE_SIZE;
      const ocy = (obj.ty + 0.5) * TILE_SIZE;
      const dist = Math.hypot(ocx - px, ocy - py);
      if (dist <= getObjectInteractRadius(obj.type)) {
        pushCandidate(this.evaluateObjectTarget(obj), dist);
      }
    });

    // Nearby farm plots (harvest / water / plant / fertilize)
    const activeSlot = this.inventory[this.selectedSlot];
    const activeDef = activeSlot ? ITEMS[activeSlot.item] : null;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = ptx + dx;
        const ty = pty + dy;
        if (tx < 0 || ty < 0 || tx >= this.world.width || ty >= this.world.height) continue;
        const tcx = (tx + 0.5) * TILE_SIZE;
        const tcy = (ty + 0.5) * TILE_SIZE;
        const dist = Math.hypot(tcx - px, tcy - py);
        if (dist > 44) continue;
        const fp = this.farmPlots.get(`${tx},${ty}`);
        const tile = this.world.tiles[ty * this.world.width + tx];
        if (fp && fp.cropId) {
          const cropDef = CROPS[fp.cropId];
          if (fp.progress >= cropDef.growDays) {
            pushCandidate(this.makeTarget({ objectId: null, tx, ty, label: `Harvest ${cropDef.name}`, actionType: 'harvest' }), dist);
          } else if (activeSlot?.item === 'fertilizer' && !fp.fertilized) {
            pushCandidate(this.makeTarget({ objectId: null, tx, ty, label: 'Fertilize Crop', actionType: 'fertilize' }), dist);
          } else if (!fp.watered && this.equipment.watering_can) {
            pushCandidate(this.makeTarget({ objectId: null, tx, ty, label: 'Water Crop', actionType: 'water' }), dist);
          }
        } else if (tile === TileType.TILLED_SOIL || tile === TileType.WATERED_SOIL) {
          if (activeDef?.cropId) {
            pushCandidate(this.makeTarget({ objectId: null, tx, ty, label: `Plant ${CROPS[activeDef.cropId].name}`, actionType: 'plant' }), dist);
          } else if (activeSlot?.item === 'fertilizer') {
            pushCandidate(this.makeTarget({ objectId: null, tx, ty, label: 'Fertilize Soil', actionType: 'fertilize' }), dist);
          } else if (!fp?.watered && this.equipment.watering_can) {
            pushCandidate(this.makeTarget({ objectId: null, tx, ty, label: 'Water Soil', actionType: 'water' }), dist);
          }
        }
      }
    }

    // Water interaction (dive underwater in deep water, or drink/fish from shore)
    const curTile = this.world.tiles[pty * this.world.width + ptx];
    if (curTile === TileType.DEEP_WATER && !this.player.isDiving) {
      pushCandidate(this.makeTarget({ objectId: null, tx: ptx, ty: pty, label: 'Dive Underwater', actionType: 'dive' }), 0);
    } else {
      const { dx, dy } = this.dirOffset();
      const fx = ptx + dx;
      const fy = pty + dy;
      if (fx >= 0 && fy >= 0 && fx < this.world.width && fy < this.world.height) {
        const fTile = this.world.tiles[fy * this.world.width + fx];
        if (isWaterTile(fTile)) {
          if (this.player.thirst < 88 || this.player.waterCanCharges < this.player.maxWaterCanCharges) {
            pushCandidate(this.makeTarget({ objectId: null, tx: fx, ty: fy, label: 'Drink & Refill Can', actionType: 'drink' }), 26);
          } else if (this.equipment.fishing_rod) {
            pushCandidate(this.makeTarget({ objectId: null, tx: fx, ty: fy, label: 'Fish', actionType: 'fish' }), 30);
          }
        }
      }
    }

    // Till soil via proximity USE ONLY when player is actively in farming mode (holding Hoe / Seed / Fertilizer)
    if (this.equipment.hoe && this.isFarmingModeActive()) {
      const { dx, dy } = this.dirOffset();
      const tx = ptx + dx;
      const ty = pty + dy;
      if (tx >= 0 && ty >= 0 && tx < this.world.width && ty < this.world.height) {
        const idx = ty * this.world.width + tx;
        const tile = this.world.tiles[idx];
        const objId = this.world.objectGrid[idx];
        if (objId === -1 && (tile === TileType.GRASS || tile === TileType.MEADOW_GRASS || tile === TileType.DIRT)) {
          pushCandidate(this.makeTarget({ objectId: null, tx, ty, label: 'Till Soil', actionType: 'till' }), 28);
        }
      }
    }

    // NOTE: Monsters & Stalker are strictly handled by triggerAttack() / findAttackTarget(),
    // never by USE / INTERACT.
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => {
      // Sitting Stand Up stays absolute top priority
      if (a.tier === 0 || b.tier === 0) return a.tier - b.tier;
      // Prioritize objects/NPCs genuinely in front of the player
      if (a.inFront !== b.inFront) return a.inFront ? -1 : 1;
      if (a.tier !== b.tier) return a.tier - b.tier;
      return a.dist - a.dot * 14 - (b.dist - b.dot * 14);
    });
    return candidates[0].target;
  }

  private isSolidAt(x: number, y: number): boolean {
    const pBox = getPlayerCollider(x, y);
    if (
      pBox.left < 0 ||
      pBox.top < 0 ||
      pBox.right > this.world.width * TILE_SIZE ||
      pBox.bottom > this.world.height * TILE_SIZE
    ) {
      return true;
    }
    const minTx = Math.max(0, Math.floor(pBox.left / TILE_SIZE) - 1);
    const maxTx = Math.min(this.world.width - 1, Math.floor(pBox.right / TILE_SIZE) + 1);
    const minTy = Math.max(0, Math.floor(pBox.top / TILE_SIZE) - 1);
    const maxTy = Math.min(this.world.height - 1, Math.floor(pBox.bottom / TILE_SIZE) + 1);
    let blocked = false;
    this.chunks.forEachVisibleObject(minTx, maxTx, minTy, maxTy, (obj) => {
      if (blocked) return;
      const oBox = getObjectCollider(obj);
      if (oBox && aabbOverlap(pBox, oBox)) {
        blocked = true;
      }
    });
    if (!blocked && !this.activeInteriorId && isGoblinStructureBlocked(this.ecosystem.goblinTribes, pBox.left, pBox.top, pBox.right, pBox.bottom)) {
      blocked = true;
    }
    if (!blocked && !this.activeInteriorId && isElfStructureBlocked(this.ecosystem.elfCiv, pBox.left, pBox.top, pBox.right, pBox.bottom)) {
      blocked = true;
    }
    if (!blocked && !this.activeInteriorId && isImperialStructureBlocked(this.ecosystem.empire, pBox.left, pBox.top, pBox.right, pBox.bottom)) {
      blocked = true;
    }
    return blocked;
  }

  /**
   * Binary-search the furthest non-blocked travel along a single axis so the player
   * rests flush against colliders without oscillating gaps or bouncing back.
   */
  private slideAlongAxis(
    x: number,
    y: number,
    delta: number,
    axis: 'x' | 'y',
    isBlocked: (cx: number, cy: number) => boolean
  ): number {
    if (delta === 0) return 0;
    const tx = axis === 'x' ? x + delta : x;
    const ty = axis === 'y' ? y + delta : y;
    if (!isBlocked(tx, ty)) return delta;
    let lo = 0;
    let hi = delta;
    for (let i = 0; i < 5; i++) {
      const mid = (lo + hi) * 0.5;
      const mx = axis === 'x' ? x + mid : x;
      const my = axis === 'y' ? y + mid : y;
      if (!isBlocked(mx, my)) lo = mid;
      else hi = mid;
    }
    return lo;
  }

  /**
   * Sliding collision resolution with safe corner-nudge that never embeds the
   * player inside a solid collider (eliminates corner jitter and pushback flicker).
   */
  private movePlayerWithSlide(dx: number, dy: number): void {
    const MAX_NUDGE = 6;
    const isBlocked = (x: number, y: number) => this.isSolidAt(x, y);

    if (dx !== 0) {
      const movedX = this.slideAlongAxis(this.player.x, this.player.y, dx, 'x', isBlocked);
      this.player.x += movedX;

      if (Math.abs(movedX) < Math.abs(dx) * 0.5 && dy === 0) {
        const nextX = this.player.x + (dx - movedX);
        let nudgeDir = 0;
        for (let step = 1; step <= MAX_NUDGE; step++) {
          const upClear = !isBlocked(nextX, this.player.y - step);
          const downClear = !isBlocked(nextX, this.player.y + step);
          if (upClear !== downClear) {
            nudgeDir = upClear ? -1 : 1;
            break;
          }
          if (upClear && downClear) {
            nudgeDir = -1;
            break;
          }
        }
        if (nudgeDir !== 0) {
          const nudgeDelta = nudgeDir * Math.min(Math.abs(dx) * 0.85, 2.2);
          const safeY = this.slideAlongAxis(this.player.x, this.player.y, nudgeDelta, 'y', isBlocked);
          if (Math.abs(safeY) > 0.01) {
            this.player.y += safeY;
            this.player.x += this.slideAlongAxis(this.player.x, this.player.y, dx - movedX, 'x', isBlocked);
          }
        }
      }
    }

    if (dy !== 0) {
      const movedY = this.slideAlongAxis(this.player.x, this.player.y, dy, 'y', isBlocked);
      this.player.y += movedY;

      if (Math.abs(movedY) < Math.abs(dy) * 0.5 && dx === 0) {
        const nextY = this.player.y + (dy - movedY);
        let nudgeDir = 0;
        for (let step = 1; step <= MAX_NUDGE; step++) {
          const leftClear = !isBlocked(this.player.x - step, nextY);
          const rightClear = !isBlocked(this.player.x + step, nextY);
          if (leftClear !== rightClear) {
            nudgeDir = leftClear ? -1 : 1;
            break;
          }
          if (leftClear && rightClear) {
            nudgeDir = -1;
            break;
          }
        }
        if (nudgeDir !== 0) {
          const nudgeDelta = nudgeDir * Math.min(Math.abs(dy) * 0.85, 2.2);
          const safeX = this.slideAlongAxis(this.player.x, this.player.y, nudgeDelta, 'x', isBlocked);
          if (Math.abs(safeX) > 0.01) {
            this.player.x += safeX;
            this.player.y += this.slideAlongAxis(this.player.x, this.player.y, dy - movedY, 'y', isBlocked);
          }
        }
      }
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    sound.unlock();

    if (code === 'F3') {
      e.preventDefault();
      this.setShowPerfOverlay(!this.showPerfOverlay);
      return;
    }

    if (this.modalOpen) {
      if (code === 'Escape' || code === 'KeyI' || code === 'Tab' || code === 'KeyB' || code === 'KeyC') {
        this.onOpenModal?.('none');
      }
      return;
    }

    if (this.mode === 'PLAYING') {
      if (code === 'KeyE' || code === 'Enter') this.triggerInteract();
      else if (code === 'Space') this.triggerAttack();
      else if (code === 'KeyQ') this.triggerDodge();
      else if (code.startsWith('Digit')) {
        const num = parseInt(code.slice(5), 10);
        if (!Number.isNaN(num)) {
          const idx = num === 0 ? 9 : num - 1;
          if (idx >= 0 && idx < this.inventory.length) this.setSelectedSlot(idx);
        }
      } else if (code === 'KeyI' || code === 'Tab' || code === 'KeyB') this.onOpenModal?.('inventory');
      else if (code === 'KeyK') this.openCraftingStation('hand');
      else if (code === 'KeyV') this.onOpenModal?.('village');
      else if (code === 'KeyJ') this.onOpenModal?.('quests');
      else if (code === 'KeyM') this.onOpenModal?.('map');
      else if (code === 'KeyC') this.onOpenModal?.('customize');
      else if (code === 'Escape') this.setMode('PAUSED');
      else if (code === 'KeyF') this.useSlot(this.selectedSlot);
    } else if (this.mode === 'PAUSED' && code === 'Escape') {
      this.setMode('PLAYING');
    }

    this.keys.add(code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private syncPlayerPrevPos(): void {
    this.prevPlayerX = this.player.x;
    this.prevPlayerY = this.player.y;
  }

  private centerCameraImmediate(): void {
    const viewWWorld = this.viewWidth / this.pixelScale;
    const viewHWorld = this.viewHeight / this.pixelScale;
    const worldPxW = this.world.width * TILE_SIZE;
    const worldPxH = this.world.height * TILE_SIZE;
    this.camX = Math.max(0, Math.min(Math.max(0, worldPxW - viewWWorld), this.player.x - viewWWorld / 2));
    this.camY = Math.max(0, Math.min(Math.max(0, worldPxH - viewHWorld), this.player.y - 10 - viewHWorld / 2));
    this.prevCamX = this.camX;
    this.prevCamY = this.camY;
    this.lastRenderCamX = this.camX;
    this.lastRenderCamY = this.camY;
    this.syncPlayerPrevPos();
  }

  private update(dt: number): void {
    this.prevPlayerX = this.player.x;
    this.prevPlayerY = this.player.y;
    this.prevCamX = this.camX;
    this.prevCamY = this.camY;
    this.worldAnimTime += dt;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.smokeStealthTimer > 0) this.smokeStealthTimer = Math.max(0, this.smokeStealthTimer - dt);
    if (this.speedBuffTimer > 0) this.speedBuffTimer = Math.max(0, this.speedBuffTimer - dt);
    if (this.attackBuffTimer > 0) this.attackBuffTimer = Math.max(0, this.attackBuffTimer - dt);
    if (this.shieldFlashTimer > 0) this.shieldFlashTimer = Math.max(0, this.shieldFlashTimer - dt);
    // Tick Perisai Tak Kasat Mata & Relic Kuno cooldown (persisted in civilization.mythicState)
    const msTick = this.civilization.mythicState;
    if (msTick) {
      if (msTick.activeShieldTimer > 0) {
        msTick.activeShieldTimer = Math.max(0, msTick.activeShieldTimer - dt);
        if (msTick.activeShieldTimer === 0 && msTick.shieldHitsRemaining > 0) {
          msTick.shieldHitsRemaining = 0;
          this.showToast('Perisai Tak Kasat Mata mereda.');
        }
      }
      if (msTick.shieldCooldownTimer > 0) {
        msTick.shieldCooldownTimer = Math.max(0, msTick.shieldCooldownTimer - dt);
      }
    }
    // Tick active Hero NPC combat skill VFX
    for (let vi = this.heroSkillVfx.length - 1; vi >= 0; vi--) {
      this.heroSkillVfx[vi].life -= dt;
      if (this.heroSkillVfx[vi].life <= 0) this.heroSkillVfx.splice(vi, 1);
    }
    // Step active Hunter's Snare traps (cap 12)
    for (let ti = this.activeTraps.length - 1; ti >= 0; ti--) {
      const trap = this.activeTraps[ti];
      trap.timer -= dt;
      if (trap.timer <= 0) {
        this.activeTraps.splice(ti, 1);
        continue;
      }
      let triggered = false;
      for (let mi = this.monsters.length - 1; mi >= 0; mi--) {
        const m = this.monsters[mi];
        if (Math.hypot(m.x - trap.x, m.y - trap.y) < 26) {
          m.hp -= 35;
          m.hurtTimer = 0.45;
          m.aggro = false;
          this.spawnParticles(trap.x, trap.y, '#e6b85c', 12, 65);
          this.spawnFloatingText(m.x, m.y - 26, 'SNARED -35', '#ffd97d');
          sound.playHit();
          if (m.hp <= 0) {
            this.spawnDrop('raw_meat', 1, m.x, m.y);
            this.monsters.splice(mi, 1);
          }
          triggered = true;
          break;
        }
      }
      if (!triggered) {
        for (let ai = this.animals.length - 1; ai >= 0; ai--) {
          const a = this.animals[ai];
          if (a.kind === 'bird') continue;
          if (Math.hypot(a.x - trap.x, a.y - trap.y) < 24) {
            const meat = a.kind === 'anaconda' ? 3 : a.kind === 'deer' ? 2 : 1;
            this.spawnDrop('raw_meat', meat, a.x, a.y);
            if (a.kind === 'deer' || a.kind === 'anaconda') this.spawnDrop('leather', 1, a.x, a.y);
            this.spawnParticles(trap.x, trap.y, '#f2d399', 10, 58);
            this.spawnFloatingText(trap.x, trap.y - 26, `Caught ${a.kind}!`, '#ffe699');
            this.animals.splice(ai, 1);
            sound.playForage();
            triggered = true;
            break;
          }
        }
      }
      if (triggered) this.activeTraps.splice(ti, 1);
    }
    // Step transient carcasses (decompose cleanly after feeding scavengers)
    for (let ci = this.carcasses.length - 1; ci >= 0; ci--) {
      this.carcasses[ci].timer -= dt;
      if (this.carcasses[ci].timer <= 0 || this.carcasses[ci].meat <= 0) {
        this.carcasses.splice(ci, 1);
      }
    }
    if (this.toast) {
      this.toast.timer -= dt;
      if (this.toast.timer <= 0) {
        this.toast = null;
        this.emitHud();
      }
    }
    if (this.banner) {
      this.banner.timer -= dt;
      if (this.banner.timer <= 0) {
        this.banner = null;
        this.emitHud();
      }
    }

    if (this.sleepFade > 0) {
      if (this.sleepCallback) {
        this.sleepFade += dt * 1.4;
        if (this.sleepFade >= 1) {
          this.sleepFade = 1;
          const cb = this.sleepCallback;
          this.sleepCallback = null;
          cb();
        }
      } else {
        this.sleepFade = Math.max(0, this.sleepFade - dt * 1.1);
      }
    }

    // Prison iron-bar transition animation timer
    if (this.prisonAnimTimer > 0) {
      this.prisonAnimTimer = Math.max(0, this.prisonAnimTimer - dt);
      if (this.prisonAnimTimer <= 0) this.prisonAnimMode = 'none';
    }
    // Coup deposition animation timer
    if (this.coupAnimTimer > 0) {
      this.coupAnimTimer = Math.max(0, this.coupAnimTimer - dt);
    }
    if (this.funeralEvent && this.funeralEvent.active) {
      this.funeralEvent.timer = Math.max(0, this.funeralEvent.timer - dt);
      if (this.funeralEvent.timer <= 0) {
        this.funeralEvent = null;
        this.hudSlowCacheDirty = true;
      }
    }
    // Royal Guard escort/combat allies update + royal greetings / guard reaction cooldowns
    if (this.royalGuardAlertCooldown > 0) this.royalGuardAlertCooldown = Math.max(0, this.royalGuardAlertCooldown - dt);
    if (this.royalGreetingCooldown > 0) this.royalGreetingCooldown = Math.max(0, this.royalGreetingCooldown - dt);
    if (this.guardAngryKingCooldown > 0) this.guardAngryKingCooldown = Math.max(0, this.guardAngryKingCooldown - dt);
    if (this.royalGreetingNpcCooldowns.size > 0) {
      if (this.royalGreetingNpcCooldowns.size > 48) {
        this.royalGreetingNpcCooldowns.clear();
      } else {
        for (const [npcId, cd] of this.royalGreetingNpcCooldowns) {
          const next = cd - dt;
          if (next <= 0) this.royalGreetingNpcCooldowns.delete(npcId);
          else this.royalGreetingNpcCooldowns.set(npcId, next);
        }
      }
    }
    // Throttle overhead label layout recalculation to ~12 Hz to eliminate crowd text stutter
    this.labelLayoutAccum += dt;
    if (this.labelLayoutAccum >= 0.085) {
      this.labelLayoutAccum = 0;
      this.labelLayoutRefreshFrame = true;
    }
    if (this.compassCooldown > 0) this.compassCooldown = Math.max(0, this.compassCooldown - dt);
    if (this.mountainTeleportCooldown > 0) this.mountainTeleportCooldown = Math.max(0, this.mountainTeleportCooldown - dt);
    if (this.mode === 'PLAYING' && !this.activeInteriorId && this.royalGuardUnits.length > 0) {
      this.updateRoyalGuards(dt);
    }
    if (this.mode === 'PLAYING' && !this.activeInteriorId) {
      this.updateNewWorldMechanics(dt);
    }
    if (this.mode === 'PLAYING' && !this.activeInteriorId) {
      this.updateSlaveBodyguards(dt);
    }
    if (this.mode === 'PLAYING' && !this.activeInteriorId && this.family.children.length > 0) {
      this.updateOutdoorPlayerChildren(dt);
    }
    if (
      this.mode === 'PLAYING' &&
      !this.activeInteriorId &&
      !this.civilization.skyRealm?.active &&
      this.isPlayerKing() &&
      this.royalGreetingCooldown <= 0
    ) {
      this.royalGreetingScanAccum += dt;
      if (this.royalGreetingScanAccum >= 0.4) {
        this.royalGreetingScanAccum = 0;
        this.checkRoyalGreetingProximity();
      }
    }

    // Real-time prison sentence countdown (works alongside sleeping in the cell bed!)
    if (this.mode === 'PLAYING' && this.ecosystem.empire?.law.playerPrison.jailed) {
      const pp = this.ecosystem.empire.law.playerPrison;
      if (typeof pp.remainingRealSec !== 'number') pp.remainingRealSec = Math.max(45, pp.remainingDays * 45);
      pp.remainingRealSec = Math.max(0, pp.remainingRealSec - dt);
      if (pp.remainingRealSec <= 0) {
        this.releasePlayerFromPrison('Masa hukuman penjara selesai — kamu kembali ke lokasi semula!');
      }
    }

    // Update directed white-gold Hero blessing beam & Divine shockwave VFX
    if (this.divineBeam && this.divineBeam.active) {
      this.divineBeam.life -= dt;
      if (this.divineBeam.life <= 0) this.divineBeam = null;
    }
    if (this.divineShockwaveVfx) {
      this.divineShockwaveVfx.life -= dt;
      const p = 1 - Math.max(0, this.divineShockwaveVfx.life / this.divineShockwaveVfx.maxLife);
      this.divineShockwaveVfx.radius = this.divineShockwaveVfx.maxRadius * p;
      if (this.divineShockwaveVfx.life <= 0) this.divineShockwaveVfx = null;
    }
    if (this.skyRealmHurtCooldown > 0) {
      this.skyRealmHurtCooldown = Math.max(0, this.skyRealmHurtCooldown - dt);
    }

    // Dedicated Sky Realm ("Alam Dewa") escape sequence above the clouds
    if (this.mode === 'PLAYING' && this.civilization.skyRealm?.active) {
      this.updateSkyRealm(dt);
      return;
    }

    // Manifested Divine Boss combat & attack patterns
    if (this.mode === 'PLAYING' && this.civilization.divineEntity?.manifested && !this.activeInteriorId) {
      this.updateDivineBoss(dt);
    }

    // 5 Secret Gods active condemnation storm (extreme shake + lightning bolts across the world)
    if (this.mode === 'PLAYING' && this.civilization.fiveGods?.condemnationActive) {
      this.updateFiveGodsCondemnation(dt);
    }
    if (this.fiveGodLightningBolts.length > 0) {
      for (let bi = this.fiveGodLightningBolts.length - 1; bi >= 0; bi--) {
        this.fiveGodLightningBolts[bi].life -= dt;
        if (this.fiveGodLightningBolts[bi].life <= 0) {
          this.fiveGodLightningBolts.splice(bi, 1);
        }
      }
    }

    // Hidden Divine entity ("Voice of the Divine") periodic whisper check (strict cooldown, no sprite!)
    if (this.mode === 'PLAYING') {
      this.divineCheckAccum += dt;
      if (this.divineCheckAccum >= 30) {
        this.divineCheckAccum = 0;
        const lw = this.ecosystem.livingWorld;
        const cr = this.village.criminalRecord;
        const whisper = maybeTriggerDivineWhisper(this.civilization, {
          nowSec: this.playTimeSeconds,
          day: this.day,
          isNight: isNightHour(this.minute),
          isAntiHero: Boolean(lw?.moralAlignment.isAntiHero),
          goodDeeds: lw?.moralAlignment.goodDeeds ?? 0,
          evilDeeds: lw?.moralAlignment.evilDeeds ?? 0,
          wantedLevel: Math.max(cr?.wantedLevel ?? 0, this.ecosystem.empire?.law.wantedLevel ?? 0),
          jailed: Boolean(this.ecosystem.empire?.law.playerPrison.jailed),
          murders: cr?.murders ?? 0,
          enslavements: cr?.enslavements ?? 0,
          imperialRecognized: this.civilization.imperialHero?.status === 'recognized',
        });
        if (whisper) {
          sound.playClick();
          this.showBanner('rare', 'Suara dari Langit', whisper.message);
        }
      }
    }

    this.updateCritters(dt);
    this.updateAmbientParticles(dt);
    this.updateParticles(dt);

    if (this.mode === 'TITLE') {
      const viewWWorld = this.viewWidth / this.pixelScale;
      const viewHWorld = this.viewHeight / this.pixelScale;
      this.camX = this.player.x + Math.sin(this.worldAnimTime * 0.22) * 38 - viewWWorld / 2;
      this.camY = this.player.y - 16 + Math.cos(this.worldAnimTime * 0.17) * 20 - viewHWorld / 2;
      return;
    }

    if (this.mode !== 'PLAYING') return;

    // Day/night time progression (extended atmospheric nights + adjustable timeSpeed)
    const nightNow = isNightHour(this.minute);
    const rateMul = this.timeSpeed * (nightNow ? NIGHT_TIME_MULTIPLIER : 1);
    this.timeAccum += dt * GAME_MINUTES_PER_SECOND * rateMul;
    if (this.timeAccum >= 1) {
      const whole = Math.floor(this.timeAccum);
      this.timeAccum -= whole;
      this.minute += whole;
      if (this.minute >= 1440) {
        this.minute -= 1440;
        this.day += 1;
        const sIdx = Math.floor((this.day - 1) / DAYS_PER_SEASON) % SEASONS.length;
        const newSeason = SEASONS[sIdx];
        if (newSeason !== this.season) {
          this.season = newSeason;
          this.chunks.setSeason(this.season);
          this.showToast(`Musim berganti menjadi ${this.season}!`);
        }
        this.regrowDailyResources();
        this.checkFiveGodsDoomDay();
        this.showToast(`${this.season}, Day ${this.day}`);
      }
      const curHour = Math.floor(((this.minute % 1440) + 1440) % 1440 / 60);
      if (curHour !== this.lastScheduleHour) {
        this.lastScheduleHour = curHour;
        updateNpcSchedulesForHour(this.ecosystem.livingWorld, curHour, this.season);
      }
    }

    // Track dusk/dawn transitions for survival progression & village raid nights
    const isNight = isNightHour(this.minute);
    if (isNight && !this.lastWasNight) {
      this.lastWasNight = true;
      if (this.day >= 3 && this.day % 3 === 0) {
        this.village.raidActive = true;
        this.village.raidTimer = 95;
        this.showBanner('raid', 'Village Raid Night!', 'Monsters gather around Elaria Village. Seek light or help defend!');
      } else {
        this.showToast('Night has fallen. Stay near a lit campfire!');
      }
    } else if (!isNight && this.lastWasNight) {
      this.lastWasNight = false;
      this.village.raidActive = false;
      this.village.raidTimer = 0;
      this.onNightSurvived();
    }

    // Dynamic weather progression & auto-watering during rain/storm
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.weather = this.pickNextWeather();
      this.weatherTimer = 85 + Math.random() * 55;
      if (this.weather === 'rain' || this.weather === 'storm') {
        for (const fp of this.farmPlots.values()) {
          fp.watered = true;
          this.world.tiles[fp.ty * this.world.width + fp.tx] = TileType.WATERED_SOIL;
          this.chunks.markTileDirty(fp.tx, fp.ty);
        }
        this.showToast(this.weather === 'storm' ? 'Storm approaching — crops watered!' : 'Rain began — crops watered!');
      }
    }
    if (this.lightningFlash > 0) this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.5);
    if (this.weather === 'storm' && Math.random() < dt * 0.08) {
      this.lightningFlash = 0.72;
      sound.playThunder();
    }

    // Campfire & Bonfire fuel burn (tracked set only) + active hit-shakes only — NEVER scan all 25k+ world objects!
    this.fireCrackleTimer -= dt;
    for (const obj of this.chunks.campfireObjects) {
      if ((obj.fuel ?? 0) > 0) {
        obj.fuel = Math.max(0, (obj.fuel ?? 0) - dt);
      }
    }
    if (this.shakingObjects.size > 0) {
      for (const obj of this.shakingObjects) {
        if (obj.shakeTimer > 0) obj.shakeTimer = Math.max(0, obj.shakeTimer - dt);
        if (obj.flashTimer > 0) obj.flashTimer = Math.max(0, obj.flashTimer - dt);
        if (obj.shakeTimer <= 0 && obj.flashTimer <= 0) {
          this.shakingObjects.delete(obj);
        }
      }
    }
    if (this.burningObjects.size > 0) {
      for (const obj of Array.from(this.burningObjects)) {
        if ((obj.burningTimer ?? 0) <= 0) {
          this.burningObjects.delete(obj);
          continue;
        }
        obj.burningTimer = Math.max(0, (obj.burningTimer ?? 0) - dt);
        const dps = obj.burnDps ?? 28;
        obj.hp = Math.max(0, obj.hp - dps * dt);
        if (Math.random() < dt * 6) {
          const ox = (obj.tx + 0.5) * TILE_SIZE + (Math.random() - 0.5) * 18;
          const oy = (obj.ty + 0.35) * TILE_SIZE;
          this.spawnParticles(ox, oy, Math.random() < 0.5 ? '#ff7b1a' : '#ffd166', 1, 38);
        }
        if (obj.hp <= 0) {
          this.collapseBurnedBuilding(obj);
        } else {
          this.buildingDamageMap.set(`${obj.tx},${obj.ty}`, {
            tx: obj.tx,
            ty: obj.ty,
            hp: Math.round(obj.hp),
            maxHp: obj.maxHp,
            burningTimer: obj.burningTimer,
          });
        }
      }
    }
    if (this.fireCrackleTimer <= 0) {
      let playedCrackle = false;
      this.chunks.forEachNearbyLight(this.player.x, this.player.y, 170, (obj) => {
        if (playedCrackle) return;
        if ((obj.type === 'campfire' || obj.type === 'large_bonfire') && (obj.fuel ?? 0) > 0) {
          if (Math.hypot((obj.tx + 0.5) * TILE_SIZE - this.player.x, (obj.ty + 0.5) * TILE_SIZE - this.player.y) < 160) {
            this.fireCrackleTimer = 1.8 + Math.random() * 1.4;
            sound.playFireCrackle();
            playedCrackle = true;
          }
        }
      });
    }

    // Balanced gentle survival drain
    this.player.hunger = Math.max(0, this.player.hunger - dt * 0.28);
    this.player.thirst = Math.max(0, this.player.thirst - dt * 0.36);

    // Gentle real-time crop growth while watered so farming feels responsive
    for (const fp of this.farmPlots.values()) {
      if (fp.cropId && fp.watered) {
        const rate = (fp.fertilized ? 0.0085 : 0.0052) * (1 + (this.skills.farming.level - 1) * 0.08);
        const def = CROPS[fp.cropId];
        fp.progress = Math.min(def.growDays, fp.progress + dt * rate);
      }
    }

    // Fishing timer & progress bar (auto-cancelled if inside house!)
    if (this.player.fishingTimer > 0) {
      if (this.activeInteriorId) {
        this.player.fishingTimer = 0;
        this.player.fishingTarget = null;
        this.activityBar = null;
      } else {
        this.player.fishingTimer -= dt;
        this.activityBar = {
          label: 'Fishing...',
          progress: Math.max(0, Math.min(1, 1 - this.player.fishingTimer / 2.2)),
          color: '#63d1ff',
        };
        if (this.player.fishingTimer <= 0) {
          this.activityBar = null;
          const ft = this.player.fishingTarget;
          const fishBiome = ft ? biomeAt(this.world, ft.tx, ft.ty) : 'river';
          const isNightNow = isNightHour(this.minute);
          const isRaining = this.weather === 'rain' || this.weather === 'storm';
          const rareBoost =
            (this.skills.fishing.level - 1) * 0.04 +
            (isNightNow ? 0.12 : 0) +
            (isRaining ? 0.14 : 0) +
            (this.season === 'Summer' || this.season === 'Autumn' ? 0.06 : 0) +
            (fishBiome === 'lake' || fishBiome === 'secret' ? 0.08 : 0);
          const roll = Math.random();
          const caught: ItemId = roll < 0.14 + rareBoost ? 'rare_fish' : 'raw_fish';
          const label =
            caught === 'rare_fish'
              ? roll < 0.03 + (isNightNow ? 0.03 : 0)
                ? 'Legendary Midnight Koi!'
                : isNightNow
                  ? 'Night Lantern Fish'
                  : `${this.season} Rare Fish`
              : `${fishBiome === 'lake' ? 'Lake' : 'River'} Common Fish`;
          this.spawnDrop(caught, 1, this.player.x, this.player.y - 8);
          this.journal.fishCaught += 1;
          this.gainSkillXp('fishing', caught === 'rare_fish' ? 45 : 22);
          this.advanceQuest('fish', undefined, 1);
          this.consumeToolDurability('fishing_rod');
          sound.playPickup(caught === 'rare_fish');
          this.showToast(`Caught a ${label}!`);
          this.player.fishingTarget = null;
          this.emitHud();
        }
      }
    } else if (!this.player.isDiving && this.activityBar) {
      this.activityBar = null;
    }

    // Track explored map chunks (12x12 tile sectors — outdoor ONLY, never inside houses!)
    if (!this.activeInteriorId) {
      const chKey = `${Math.floor(this.player.x / (TILE_SIZE * 12))},${Math.floor(this.player.y / (TILE_SIZE * 12))}`;
      if (!this.discoveredChunks.has(chKey)) this.discoveredChunks.add(chKey);
    }
    this.spouseScheduleAccum += dt;
    if (this.spouseScheduleAccum >= 4.0) {
      this.spouseScheduleAccum = 0;
      const phase = getDayPhase(this.minute);
      for (const spId of this.getSpouseIds()) {
        const sp = this.village.villagers.find((v) => v.id === spId);
        if (!sp) continue;
        if (phase === 'Morning') sp.spouseActivity = sp.spouseTask === 'farm' ? 'Watering garden' : 'Making breakfast & tidying';
        else if (phase === 'Night') sp.spouseActivity = 'Reading & resting at home';
        else if (phase === 'Evening') sp.spouseActivity = 'Preparing dinner & storing goods';
        else sp.spouseActivity = sp.spouseTask === 'cook' ? 'Preparing ingredients' : 'Tending home & visiting market';
      }
    }

    // Separate indoor floor state completely from outdoor water/swimming/diving detection
    let underTile = TileType.GRASS;
    if (this.activeInteriorId) {
      this.player.inShallowWater = false;
      this.player.isSwimming = false;
      this.player.isDiving = false;
      this.player.diveTimer = 0;
      this.player.inBoat = false;
      this.player.oxygen = Math.min(this.player.maxOxygen, this.player.oxygen + dt * 36);
    } else {
      // Diving & underwater loot collection (outdoor deep water ONLY)
      if (this.player.isDiving) {
        this.player.oxygen = Math.max(0, this.player.oxygen - dt * 16);
        this.player.diveTimer -= dt;
        this.activityBar = {
          label: 'Diving...',
          progress: Math.max(0, Math.min(1, 1 - this.player.diveTimer / 2.6)),
          color: '#45b6fe',
        };
        if (Math.random() < dt * 4) {
          this.spawnParticles(this.player.x + (Math.random() - 0.5) * 12, this.player.y - 6, '#b8ebff', 1, 22);
        }
        if (this.player.oxygen <= 0) {
          this.player.isDiving = false;
          this.player.diveTimer = 0;
          this.activityBar = null;
          const taken = this.applyDamageToPlayer(8, { countAsShieldHit: false, label: 'Out of Air!', color: '#63d1ff', source: 'environment' });
          if (taken > 0) sound.playHit();
          if (this.player.hp <= 0) this.handleFaint('environment');
        } else if (this.player.diveTimer <= 0) {
          this.player.isDiving = false;
          this.activityBar = null;
          const r = Math.random();
          const found: ItemId =
            r < 0.08 ? 'pearl' : r < 0.28 ? 'coral' : r < 0.48 ? 'sunken_wood' : r < 0.72 ? 'kelp' : r < 0.88 ? 'shell' : 'raw_fish';
          this.addItem(found, 1, true);
          if (found === 'pearl') {
            this.showBanner('rare', 'Rare Discovery!', 'You salvaged a glowing Pearl from the deep!');
          } else {
            this.showToast(`Salvaged ${ITEMS[found].name}!`);
          }
          sound.playPickup(found === 'pearl' || found === 'coral');
          this.journal.divesCompleted += 1;
          this.advanceQuest('dive', undefined, 1);
          this.gainSkillXp('fishing', found === 'pearl' ? 45 : 18);
          this.unlockAchievement('deep_diver');
          this.emitHud();
        }
      } else {
        this.player.oxygen = Math.min(this.player.maxOxygen, this.player.oxygen + dt * 28);
      }

      // Current outdoor tile water check (only WATER and DEEP_WATER count as swim/wade)
      const pTileX = Math.max(0, Math.min(this.world.width - 1, Math.floor(this.player.x / TILE_SIZE)));
      const pTileY = Math.max(0, Math.min(this.world.height - 1, Math.floor(this.player.y / TILE_SIZE)));
      underTile = this.world.tiles[pTileY * this.world.width + pTileX];
      const underWaterFrozen = getSeasonalModifiers(this.season).waterFrozen;
      const inShallow = underTile === TileType.WATER && !underWaterFrozen;
      const inDeep = underTile === TileType.DEEP_WATER;

      if (!isWaterTile(underTile) && this.player.inBoat) {
        this.player.inBoat = false;
        this.showToast('Stowed boat on shore.');
      }
      if (!inDeep && this.player.isDiving) {
        this.player.isDiving = false;
        this.player.diveTimer = 0;
        this.activityBar = null;
      }
      this.player.inShallowWater = inShallow && !this.player.inBoat;
      this.player.isSwimming = inDeep && !this.player.inBoat;

      if (this.player.isSwimming && !this.achievements.swimmer?.unlocked) {
        this.unlockAchievement('swimmer');
      }
    }

    // Movement & dodge roll (frozen when player is turned into a stone statue by the 5 Gods)
    const cutsceneInputLocked =
      this.demonEndingState.playerTurnedStatue ||
      this.demonEndingState.endingActive ||
      this.isDemonAbductionActive() ||
      this.demonRealmState.phase === 'consumed_by_smoke' ||
      this.demonRealmState.phase === 'demon_ending' ||
      this.ogreVillageState.cauldronCutscene.active ||
      this.demonGodContractState.fiveGodsDuelState === 'doom_cutscene' ||
      this.demonGodContractState.fiveGodsDuelState === 'doom_ended';
    let ix = cutsceneInputLocked ? 0 : this.touchVec.x;
    let iy = cutsceneInputLocked ? 0 : this.touchVec.y;
    if (!cutsceneInputLocked) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    }
    const len = Math.hypot(ix, iy);
    if (len > 1) {
      ix /= len;
      iy /= len;
    }

    if (this.player.sitting) {
      // Lock walking completely while seated — player must press USE (Stand Up) first!
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.moving = false;
      this.player.sprinting = false;
      this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + dt * 11);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + dt * 3.5);
    } else if (this.player.isDiving) {
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.moving = false;
    } else if (this.player.dodgeTimer > 0) {
      this.player.dodgeTimer = Math.max(0, this.player.dodgeTimer - dt);
      this.player.vx = this.player.dodgeDirX * 265;
      this.player.vy = this.player.dodgeDirY * 265;
      this.player.moving = true;
    } else {
      const wantsSprint = this.touchSprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      const canSprint = wantsSprint && this.player.stamina > 3 && len > 0.1 && !this.player.isSwimming && !this.player.inShallowWater;
      this.player.sprinting = canSprint;
      let speed = this.player.stamina <= 0 ? 78 : canSprint ? 156 : 114;
      if (this.speedBuffTimer > 0) speed *= 1.3;
      if (this.player.inBoat) speed = this.speedBuffTimer > 0 ? 185 : 152;
      else if (this.player.isSwimming) speed = 64;
      else if (this.player.inShallowWater) speed = 78;
      const hasSwampBoots = this.countItem('swamp_boots') > 0;
      const ptx = Math.max(0, Math.min(this.world.width - 1, Math.floor(this.player.x / TILE_SIZE)));
      const pty = Math.max(0, Math.min(this.world.height - 1, Math.floor(this.player.y / TILE_SIZE)));
      const footTile = this.world.tiles[pty * this.world.width + ptx];
      const footBiome = biomeAt(this.world, ptx, pty);
      const inSwamp =
        !this.activeInteriorId &&
        !this.player.inBoat &&
        !this.player.isSwimming &&
        (footTile === TileType.SWAMP_MUD || footBiome === 'swamp');
      this.inSwampMud = inSwamp;
      if (inSwamp) {
        speed *= hasSwampBoots ? 0.88 : 0.66;
      } else if (this.weather === 'rain' || this.weather === 'storm') {
        speed *= getMudSpeedFactor(
          this.weather,
          footTile,
          Boolean(this.activeInteriorId),
          this.player.inBoat,
          this.player.isSwimming
        );
      }

      this.player.vx = ix * speed;
      this.player.vy = iy * speed;
      this.player.moving = len > 0.05;
      if (this.player.moving) {
        this.prewarmMoveDirX = ix;
        this.prewarmMoveDirY = iy;
      } else {
        this.prewarmMoveDirX = 0;
        this.prewarmMoveDirY = 0;
      }

      if (this.player.isSwimming) {
        this.player.stamina = Math.max(0, this.player.stamina - dt * (this.player.moving ? 4.2 : 1.6));
        if (this.player.stamina <= 0) {
          this.applyDamageToPlayer(dt * 6, { countAsShieldHit: false, silent: true, label: 'Drowning', source: 'environment' });
          if (Math.random() < dt * 2.5) {
            this.spawnFloatingText(this.player.x, this.player.y - 34, 'Drowning!', '#63d1ff');
            sound.playSplash();
          }
          if (this.player.hp <= 0) this.handleFaint('environment');
        }
      } else if (canSprint) {
        const sMods = getSeasonalModifiers(this.season);
        const swampSprintExtra = inSwamp ? (hasSwampBoots ? 1.05 : 1.45) : 1;
        this.player.stamina = Math.max(0, this.player.stamina - dt * 4.8 * sMods.staminaDrainMult * swampSprintExtra);
      } else if (inSwamp && this.player.moving) {
        this.player.stamina = Math.max(0, this.player.stamina - dt * (hasSwampBoots ? 0.9 : 3.6));
        this.swampParticleTimer += dt;
        if (this.swampParticleTimer > 0.45) {
          this.swampParticleTimer = 0;
          this.spawnParticles(this.player.x, this.player.y + 5, '#594a36', 2, 18);
        }
      } else if (!this.player.moving || this.player.inBoat) {
        const hungerFactor = this.player.hunger < 20 ? 0.35 : 1;
        const thirstFactor = this.player.thirst < 20 ? 0.45 : 1;
        const regen = (this.isNearWarmth() ? 9.0 : 2.1) * hungerFactor * thirstFactor;
        this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + dt * regen);
        if (this.isNearWarmth()) this.player.hp = Math.min(this.player.maxHp, this.player.hp + dt * 2.5);
      }

      if (len > 0.05) {
        this.player.fishingTimer = 0;
        this.player.fishingTarget = null;
        // Stable facing-direction hysteresis prevents flicker on diagonal input
        const ax = Math.abs(ix);
        const ay = Math.abs(iy);
        if (ax > ay + 0.14) this.player.dir = ix < 0 ? 'left' : 'right';
        else if (ay > ax + 0.14) this.player.dir = iy < 0 ? 'up' : 'down';
        else if (ax > 0.05 && this.player.dir !== 'left' && this.player.dir !== 'right') {
          this.player.dir = ix < 0 ? 'left' : 'right';
        }
      }
    }

    const preMoveX = this.player.x;
    const preMoveY = this.player.y;

    if (this.activeInteriorId) {
      const intr = this.interiors.get(this.activeInteriorId);
      if (intr) {
        const isBlockedIn = (x: number, y: number) => {
          const margin = 10;
          if (x < TILE_SIZE + margin || x > (intr.roomW - 1) * TILE_SIZE - margin) return true;
          if (y < TILE_SIZE + 14 || y > (intr.roomH - 1) * TILE_SIZE + 8) return true;
          for (const f of intr.furniture) {
            if (!isFurnitureSolid(f.kind)) continue;
            const fx = f.tx * TILE_SIZE;
            const fy = f.ty * TILE_SIZE;
            if (x + 6 > fx + 3 && x - 6 < fx + 29 && y + 4 > fy + 8 && y - 4 < fy + 28) return true;
          }
          return false;
        };
        this.player.x += this.slideAlongAxis(this.player.x, this.player.y, this.player.vx * dt, 'x', isBlockedIn);
        this.player.y += this.slideAlongAxis(this.player.x, this.player.y, this.player.vy * dt, 'y', isBlockedIn);
      }
    } else if (!this.player.sitting && !this.player.isDiving) {
      this.movePlayerWithSlide(this.player.vx * dt, this.player.vy * dt);
    }

    // Sync walk animation and footsteps strictly to ACTUAL displacement after collision
    const movedDist = Math.hypot(this.player.x - preMoveX, this.player.y - preMoveY);
    const actualSpeed = dt > 0 ? movedDist / dt : 0;
    if (!this.player.sitting && !this.player.isDiving) {
      if (actualSpeed > 4) {
        this.player.moving = true;
        this.player.animTime += dt * Math.min(1.45, actualSpeed / 114);
        if (this.player.dodgeTimer <= 0) {
          this.player.footstepTimer -= dt;
          if (this.player.footstepTimer <= 0) {
            if (this.player.isSwimming || this.player.inShallowWater) {
              this.player.footstepTimer = 0.42;
              sound.playSplash();
              this.spawnParticles(this.player.x, this.player.y + 4, '#c2ecff', 2, 20);
            } else if (!this.player.inBoat) {
              this.player.footstepTimer = this.player.sprinting ? 0.24 : 0.34;
              if (this.activeInteriorId) {
                const intr = this.interiors.get(this.activeInteriorId);
                const isStoneFloor =
                  intr?.houseType === 'stone_house' ||
                  intr?.houseType === 'blacksmith_house' ||
                  intr?.houseType === 'blacksmith_workshop' ||
                  intr?.houseType === 'guard_house';
                sound.playStep(isStoneFloor ? 'stone' : 'wood');
              } else {
                sound.playStep(underTile === TileType.BRIDGE ? 'wood' : underTile === TileType.STONE_FLOOR ? 'stone' : underTile === TileType.SAND ? 'sand' : 'grass');
              }
            } else {
              this.player.footstepTimer = 0.5;
            }
          }
        }
      } else if (!this.player.isSwimming && !this.player.inBoat) {
        // Pressed against a wall/obstacle: keep stance calm instead of vibrating legs in place
        this.player.moving = false;
      }
    }

    // Record visited biome in journal + exploration achievements (outdoor ONLY!)
    if (!this.activeInteriorId) {
      const curBiome = biomeAt(this.world, Math.floor(this.player.x / TILE_SIZE), Math.floor(this.player.y / TILE_SIZE));
      if (!this.journal.biomes.includes(curBiome)) {
        this.journal.biomes.push(curBiome);
        this.showToast(`Discovered: ${curBiome[0].toUpperCase() + curBiome.slice(1)}`);
        if (this.journal.biomes.length >= 3) this.unlockAchievement('explorer');
        if (this.journal.biomes.includes('cave') && this.journal.biomes.includes('ruins')) {
          this.unlockAchievement('deep_explorer');
        }
      }
    }

    // Update NPC, Autonomous Village, Passive Animals, Monsters & The Stalker
    this.updateNpc(dt);
    if (this.crimeAlertTimer > 0) this.crimeAlertTimer = Math.max(0, this.crimeAlertTimer - dt);
    updateVillageSimulation(
      this.village,
      this.world,
      this.player.x,
      this.player.y,
      isNight,
      this.monsters,
      dt,
      this.crimeAlertTimer,
      (b) => {
        this.ensureVillageInteriors();
        if (b.type === 'farmer_house') {
          ensureFarmerGardens(this.village, this.world, this.day, (tx, ty) => this.chunks.markTileDirty(tx, ty));
        }
        this.showBanner('levelup', 'Village Built!', `Elaria Village completed a ${b.type.replace('_', ' ')}!`);
        if (this.village.buildings.filter((x) => x.stage >= 4).length >= 3) {
          this.unlockAchievement('village_founder');
        }
      },
      (wx, wy) => {
        if (Math.hypot(wx - this.player.x, wy - this.player.y) < 260) {
          sound.playBuildHammer();
        }
      },
      (m, dmg) => {
        m.hp -= dmg;
        m.hurtTimer = 0.2;
        if (Math.hypot(m.x - this.player.x, m.y - this.player.y) < 380) {
          this.spawnFloatingText(m.x, m.y - 26, `-${dmg}`, '#ffd97d');
        }
        if (m.hp <= 0) {
          const idx = this.monsters.indexOf(m);
          if (idx !== -1) this.monsters.splice(idx, 1);
          this.village.gold += 8;
        }
      },
      (dmg) => {
        if (this.civilization.divineEntity?.manifested || this.isPlayerKing()) return;
        if (this.player.invulnTimer <= 0 && !this.activeInteriorId) {
          this.player.invulnTimer = 0.65;
          const taken = this.applyDamageToPlayer(dmg, { label: 'Guard', color: '#ff8a80', source: 'guard' });
          if (taken > 0) sound.playHit();
          if (this.player.hp <= 0) this.handleFaint('guard');
        }
      },
      (b, dmg) => {
        b.hp = Math.max(10, b.hp - dmg);
        if (Math.random() < 0.25) {
          this.showToast(`A raid monster damaged the ${b.type.replace('_', ' ')}!`);
        }
      },
      (g) => {
        sound.playAchievement();
        this.showBanner('achievement', 'Village Guardian Awakened!', `${g.name} now protects Elaria with shockwave slams!`);
      },
      this.ecosystem.panicMode,
      this.ecosystem.panicPhase ?? 'calm',
      this.ecosystem.elfCiv?.villageDefenseBoost ?? 0,
      this.ecosystem.elfCiv?.evacuationActive ?? false,
      this.isPlayerKing(),
      (guard) => {
        if (this.guardAngryKingCooldown <= 0) {
          this.guardAngryKingCooldown = 8;
          this.spawnFloatingText(guard.x, guard.y - 40, '!', '#ff944d');
          this.showToast(`Guard ${guard.name}: "Yang Mulia, hamba murka... namun kami tak berani menyentuh Raja!"`);
        }
      }
    );
    if (!this.achievements.village_founder?.unlocked) {
      let doneCnt = 0;
      for (let bi = 0; bi < this.village.buildings.length; bi++) {
        if (this.village.buildings[bi].stage >= 4) doneCnt++;
      }
      if (doneCnt >= 3) this.unlockAchievement('village_founder');
    }
    if (!this.activeInteriorId) {
      this.updateAnimals(dt);
      this.updateMonsters(dt);
      this.updateStalker(dt, isNight);

      // Lava tile burn hazard
      const pTileX = Math.floor(this.player.x / TILE_SIZE);
      const pTileY = Math.floor(this.player.y / TILE_SIZE);
      if (pTileX >= 0 && pTileY >= 0 && pTileX < this.world.width && pTileY < this.world.height) {
        const curT = this.world.tiles[pTileY * this.world.width + pTileX];
        if (curT === TileType.LAVA && !this.player.inBoat) {
          this.lavaTick += dt;
          if (this.lavaTick >= 0.7) {
            this.lavaTick = 0;
            const taken = this.applyDamageToPlayer(7, { countAsShieldHit: false, label: 'Burn', color: '#ff7b3b', source: 'environment' });
            if (taken > 0) {
              this.spawnParticles(this.player.x, this.player.y, '#ff8e3c', 6, 48);
              sound.playHit();
            }
            if (this.player.hp <= 0) this.handleFaint('environment');
          }
        } else {
          this.lavaTick = 0;
        }
      }
      // Landmark discovery check
      this.checkLandmarkDiscovery(pTileX, pTileY);
      // Interval-based ecosystem AI stepper (lightweight for mobile/Android)
      this.ecoSimAccum += dt;
      if (this.ecoSimAccum >= 0.5) {
        const stepDt = this.ecoSimAccum;
        this.ecoSimAccum = 0;
        stepEcosystemEntities(
          this.ecosystem,
          stepDt,
          this.world.width,
          this.world.height,
          pTileX,
          pTileY,
          this.day
        );
        // Step Black Market witnesses, guard proximity fear & proximity discovery
        const bm = this.ensureBlackMarket();
        const reported = stepCrimeWitnesses(bm, stepDt);
        if (reported.length > 0) {
          this.crimeAlertTimer = Math.max(this.crimeAlertTimer, 35);
          for (const w of reported) {
            this.village.reputation = Math.max(-100, this.village.reputation - w.severity * 6);
            addEcosystemEvent(this.ecosystem, {
              day: this.day,
              kind: 'crime_reported',
              title: `Laporan Saksi: ${w.witnessName}`,
              detail: `${w.description} (+${w.bountyAmount}g buronan).`,
              source: 'Laporan Warga',
            });
            this.showToast(`Saksi ${w.witnessName} melapor ke penjaga! Buronan +${w.bountyAmount}g`);
          }
          this.hudSlowCacheDirty = true;
        }
        updateMerchantGuardFear(bm, this.village.villagers, TILE_SIZE);
        for (let si = 0; si < bm.sites.length; si++) {
          const site = bm.sites[si];
          if (!site.discovered && Math.hypot(site.mapTx - pTileX, site.mapTy - pTileY) <= 14) {
            site.discovered = true;
            site.unlocked = true;
            site.merchant.met = true;
            this.pinWorldLocation(site.mapTx, site.mapTy, site.name, '#c77dff');
            this.showToast(`Pasar Gelap ditemukan: ${site.name}!`);
            this.hudSlowCacheDirty = true;
          }
        }
        // Step Empire patrols, traveling caravans & location discovery
        const emp = this.ensureEmpire();
        stepEmpirePatrols(emp, this.village.centerTx, this.village.centerTy, stepDt);
        stepRegionalCaravans(emp.economy, emp.locations, stepDt);
        for (let li = 0; li < emp.locations.length; li++) {
          const loc = emp.locations[li];
          if (!loc.discovered && Math.hypot(loc.mapTx - pTileX, loc.mapTy - pTileY) <= 18) {
            loc.discovered = true;
            this.pinWorldLocation(loc.mapTx, loc.mapTy, loc.name, loc.kind === 'capital' ? '#ffd97d' : '#7ac7ff');
            this.showToast(`Wilayah Kekaisaran ditemukan: ${loc.name}!`);
            this.hudSlowCacheDirty = true;
          }
        }
      }
      this.updateActiveGoblins(dt);
      this.updateActiveElves(dt, isNight);
      // LOD-culled living world NPC simulation (only NPCs within 980px run smooth AI)
      const lwPop = this.ecosystem.livingWorld?.worldPopulation;
      if (lwPop && this.ecosystem.livingWorld) {
        // Zero-GC pooled threat coordinate buffer (never pushes fresh { x, y } per frame!)
        const threatPts = this.threatPtsPool;
        let tCount = 0;
        const pushThreat = (tx: number, ty: number) => {
          if (tCount < threatPts.length) {
            const slot = threatPts[tCount];
            slot.x = tx;
            slot.y = ty;
          } else {
            threatPts.push({ x: tx, y: ty });
          }
          tCount++;
        };
        for (let mi = 0; mi < this.monsters.length; mi++) {
          const m = this.monsters[mi];
          if (Math.abs(m.x - this.player.x) < 1100 && Math.abs(m.y - this.player.y) < 1100) {
            pushThreat(m.x, m.y);
          }
        }
        for (let gi = 0; gi < this.activeGoblins.length; gi++) {
          const g = this.activeGoblins[gi];
          if (g.isRaider || g.disposition === 'aggressive') pushThreat(g.x, g.y);
        }
        for (let di = 0; di < this.ecosystem.dragons.length; di++) {
          const dr = this.ecosystem.dragons[di];
          if (dr.state !== 'dead') {
            pushThreat((dr.tx + 0.5) * TILE_SIZE, (dr.ty + 0.5) * TILE_SIZE);
          }
        }
        this.threatPtsCount = tCount;
        stepWorldPopulation(
          lwPop,
          dt,
          this.player.x,
          this.player.y,
          this.minute,
          threatPts,
          this.village,
          this.civilization,
          this.ecosystem.empire,
          this.ecosystem.livingWorld,
          this.weather,
          this.ecosystem.elfCiv,
          this.ecosystem.goblinTribes,
          tCount
        );
      }
      this.updateMythicThreatsAndDefenses(dt, isNight);
      this.updateDragonCombatAndDisasters(dt);
      this.updateMagicalCreaturesAndNpcHero(dt, isNight);
    } else {
      // Very light distant ecosystem clock while safe indoors (no combat/spawning/lava)
      this.ecoSimAccum += dt;
      if (this.ecoSimAccum >= 1.2) {
        const stepDt = this.ecoSimAccum;
        this.ecoSimAccum = 0;
        const outTx = this.outdoorPos ? Math.floor(this.outdoorPos.x / TILE_SIZE) : this.village.centerTx;
        const outTy = this.outdoorPos ? Math.floor(this.outdoorPos.y / TILE_SIZE) : this.village.centerTy;
        stepEcosystemEntities(
          this.ecosystem,
          stepDt,
          this.world.width,
          this.world.height,
          outTx,
          outTy,
          this.day
        );
      }
    }

    // Timers
    if (this.player.swingTimer > 0) this.player.swingTimer = Math.max(0, this.player.swingTimer - dt);
    if (this.player.interactCooldown > 0) this.player.interactCooldown = Math.max(0, this.player.interactCooldown - dt);
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.player.dodgeCooldown > 0) this.player.dodgeCooldown = Math.max(0, this.player.dodgeCooldown - dt);
    if (this.player.invulnTimer > 0) this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    if (this.player.exhaustedNoticeTimer > 0) this.player.exhaustedNoticeTimer = Math.max(0, this.player.exhaustedNoticeTimer - dt);

    if (this.invFullNoticeCooldown > 0) this.invFullNoticeCooldown = Math.max(0, this.invFullNoticeCooldown - dt);

    // Dropped items: stay firmly on ground when inventory is full, allow partial pickup, despawn safely
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      if (d.pickupCooldown && d.pickupCooldown > 0) {
        d.pickupCooldown = Math.max(0, d.pickupCooldown - dt);
      }
      // Despawn only common non-important drops after 3 minutes
      if (!d.important && d.age > DROP_DESPAWN_SEC) {
        this.drops.splice(i, 1);
        continue;
      }
      // Settle physics smoothly then stop moving
      if (Math.abs(d.vx) > 0.5 || Math.abs(d.vy) > 0.5 || d.z > 0 || d.vz !== 0) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vx *= 0.86;
        d.vy *= 0.86;
        d.z += d.vz * dt;
        d.vz -= 420 * dt;
        if (d.z <= 0) {
          d.z = 0;
          d.vz = Math.abs(d.vz) * 0.35;
          if (d.vz < 20) d.vz = 0;
        }
      }
      if (this.activeInteriorId) continue;
      const dist = Math.hypot(this.player.x - d.x, this.player.y - 8 - d.y);
      if (d.age > 0.25 && dist < 56) {
        const space = this.getAvailableSpace(d.item);
        // Only pull magnetically if player actually has space & cooldown elapsed (never stick to player!)
        if (space > 0 && (d.pickupCooldown ?? 0) <= 0) {
          const pull = (1 - dist / 56) * 240 + 60;
          d.x += ((this.player.x - d.x) / Math.max(1, dist)) * pull * dt;
          d.y += ((this.player.y - 8 - d.y) / Math.max(1, dist)) * pull * dt;
          if (dist < 18) {
            const added = this.addItem(d.item, d.count, false);
            if (added > 0) {
              sound.playPickup(ITEMS[d.item].rarity === 'rare' || ITEMS[d.item].rarity === 'epic');
              this.spawnFloatingText(this.player.x, this.player.y - 36, `+${added} ${ITEMS[d.item].name}`, '#fff3b0');
              d.count -= added;
              if (d.count <= 0) {
                this.drops.splice(i, 1);
              } else {
                d.pickupCooldown = 0.8;
              }
              this.emitHud();
            } else {
              d.pickupCooldown = 1.0;
            }
          }
        } else if (space <= 0 && dist < 18 && this.invFullNoticeCooldown <= 0) {
          this.invFullNoticeCooldown = 3.2;
          this.showToast('Inventory is full! Items remain on the ground.');
        }
      }
    }

    for (let i = this.floatingTextCount - 1; i >= 0; i--) {
      const ft = this.floatingTextPool[i];
      ft.life += dt;
      ft.y -= 26 * dt;
      if (ft.life >= ft.maxLife) {
        const lastIdx = this.floatingTextCount - 1;
        if (i !== lastIdx) {
          const last = this.floatingTextPool[lastIdx];
          ft.x = last.x;
          ft.y = last.y;
          ft.text = last.text;
          ft.color = last.color;
          ft.life = last.life;
          ft.maxLife = last.maxLife;
        }
        this.floatingTextCount--;
      }
    }

    // Camera follow (fixed-timestep smooth exponential damp — constant lag, no snap jump)
    const viewWWorld = this.viewWidth / this.pixelScale;
    const viewHWorld = this.viewHeight / this.pixelScale;
    const maxCamX = Math.max(0, this.world.width * TILE_SIZE - viewWWorld);
    const maxCamY = Math.max(0, this.world.height * TILE_SIZE - viewHWorld);
    const targetCamX = Math.max(0, Math.min(maxCamX, this.player.x - viewWWorld / 2));
    const targetCamY = Math.max(0, Math.min(maxCamY, this.player.y - 10 - viewHWorld / 2));
    const camLerp = 1 - Math.exp(-14 * dt);
    const dxCam = targetCamX - this.camX;
    const dyCam = targetCamY - this.camY;
    this.camX = Math.abs(dxCam) < 0.005 ? targetCamX : this.camX + dxCam * camLerp;
    this.camY = Math.abs(dyCam) < 0.005 ? targetCamY : this.camY + dyCam * camLerp;

    // Direction-aware budgeted chunk pre-warming (at most 1 chunk per frame off-screen)
    if (!this.activeInteriorId) {
      this.chunks.prewarmAdjacentChunk(this.camX, this.camY, viewWWorld, viewHWorld, this.prewarmMoveDirX, this.prewarmMoveDirY);
    }

    this.currentTarget = this.findInteractTarget();
    this.currentAttackTarget = this.activeInteriorId ? null : this.findAttackTarget();
    this.cachedSelectedTileInfo = this.selectedTile ? this.getSelectedTileInfo() : null;

    this.playTimeSeconds += dt;
    this.updateMagicAndGhostArmy(dt);

    // Autosave every 30 seconds (non-overlapping mutex!)
    this.autoSaveAccum += dt;
    if (this.autoSaveAccum >= 30) {
      this.autoSaveAccum = 0;
      void this.saveGame({ reason: 'autosave_30s' });
    }
    this.hudEmitAccum += dt;
    const emitInterval = this.modalOpen ? 0.18 : 0.15;
    if (this.hudEmitAccum >= emitInterval) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateNpc(dt: number): void {
    if (this.elderDead) return;
    const isNight = this.getNightDarkness() > 0.35;
    if (isNight) {
      // Head near the campfire at night
      this.npc.targetX = this.world.spawnX + 18;
      this.npc.targetY = this.world.spawnY - 4;
    } else {
      this.npc.waitTimer -= dt;
      if (this.npc.waitTimer <= 0) {
        this.npc.waitTimer = 3.5 + Math.random() * 3.5;
        this.npc.targetX = this.npc.homeX + (Math.random() - 0.5) * 64;
        this.npc.targetY = this.npc.homeY + (Math.random() - 0.5) * 44;
      }
    }
    const dx = this.npc.targetX - this.npc.x;
    const dy = this.npc.targetY - this.npc.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4) {
      const sp = 28;
      this.npc.x += (dx / dist) * sp * dt;
      this.npc.y += (dy / dist) * sp * dt;
      this.npc.animTime += dt * 0.7;
      this.npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    }
  }

  private isInSafeZone(x: number, y: number): boolean {
    const tx = x / TILE_SIZE;
    const ty = y / TILE_SIZE;
    let safe = false;
    this.chunks.forEachNearbyLight(x, y, (BONFIRE_SAFE_RADIUS_TILES + 1) * TILE_SIZE, (obj) => {
      if (safe) return;
      if ((obj.type === 'campfire' || obj.type === 'large_bonfire') && (obj.fuel ?? 0) > 0) {
        const radius = obj.type === 'large_bonfire' ? BONFIRE_SAFE_RADIUS_TILES : CAMPFIRE_SAFE_RADIUS_TILES;
        if (Math.hypot(obj.tx + 0.5 - tx, obj.ty + 0.5 - ty) <= radius) safe = true;
      }
    });
    return safe;
  }

  private updateAnimals(dt: number): void {
    const minX = 8 * TILE_SIZE;
    const maxX = (this.world.width - 8) * TILE_SIZE;
    const minY = 8 * TILE_SIZE;
    const maxY = (this.world.height - 8) * TILE_SIZE;
    const ACTIVE_SQ = 760 * 760;
    const FAR_SQ = 1200 * 1200;
    const isNight = isNightHour(this.minute);
    const wTiles = this.world.tiles;
    const wWidth = this.world.width;
    const wHeight = this.world.height;
    let activeCount = 0;

    // Periodic lightweight food-chain population regrowth (keeps wildlife balanced, capped for Android FPS)
    this.ecoBreedAccum += dt;
    if (this.ecoBreedAccum >= 18) {
      this.ecoBreedAccum = 0;
      if (this.animals.length < 78) {
        for (let i = 0; i < this.animals.length; i++) {
          const parent = this.animals[i];
          if (parent.kind === 'bird') continue;
          if ((parent.hunger ?? 80) < 70 || (parent.thirst ?? 80) < 60) continue;
          if ((parent.breedCooldown ?? 0) > 0) continue;
          const dSq = (parent.x - this.player.x) ** 2 + (parent.y - this.player.y) ** 2;
          if (dSq > 360 * 360 && dSq < 1100 * 1100 && Math.random() < 0.22) {
            const ox = parent.x + (Math.random() - 0.5) * 48;
            const oy = parent.y + (Math.random() - 0.5) * 48;
            const tx = Math.floor(ox / TILE_SIZE);
            const ty = Math.floor(oy / TILE_SIZE);
            if (tx > 8 && ty > 8 && tx < wWidth - 8 && ty < wHeight - 8 && !isWaterTile(wTiles[ty * wWidth + tx])) {
              parent.breedCooldown = 95 + Math.random() * 60;
              this.animals.push({
                id: Math.floor(Date.now() % 1000000) + Math.floor(Math.random() * 9999),
                kind: parent.kind,
                x: ox,
                y: oy,
                vx: 0,
                vy: 0,
                hp: parent.maxHp,
                maxHp: parent.maxHp,
                hurtTimer: 0,
                fleeTimer: 0,
                aiTimer: 2,
                phase: Math.random() * Math.PI * 2,
                color: parent.color,
                hunger: 75,
                thirst: 75,
                state: 'wander',
                breedCooldown: 110,
              });
              break; // At most 1 birth per cycle
            }
          }
        }
      }
    }

    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      const dx = a.x - this.player.x;
      const dy = a.y - this.player.y;
      const dSq = dx * dx + dy * dy;
      if (dSq > FAR_SQ) continue; // Distant wildlife paused completely until player returns

      activeCount++;
      if (a.hurtTimer > 0) a.hurtTimer = Math.max(0, a.hurtTimer - dt);
      if (a.fleeTimer > 0) a.fleeTimer = Math.max(0, a.fleeTimer - dt);
      if ((a.fedTimer ?? 0) > 0) a.fedTimer = Math.max(0, (a.fedTimer ?? 0) - dt);
      if ((a.breedCooldown ?? 0) > 0) a.breedCooldown = Math.max(0, (a.breedCooldown ?? 0) - dt);
      a.hunger = Math.max(0, (a.hunger ?? 85) - dt * 0.45);
      a.thirst = Math.max(0, (a.thirst ?? 85) - dt * 0.52);

      const isPredator = a.kind === 'anaconda' || a.kind === 'wild_snake';
      const curTx = Math.max(0, Math.min(wWidth - 1, Math.floor(a.x / TILE_SIZE)));
      const curTy = Math.max(0, Math.min(wHeight - 1, Math.floor(a.y / TILE_SIZE)));
      const curTile = wTiles[curTy * wWidth + curTx];
      a.isSwimming = isWaterTile(curTile);

      if (dSq <= ACTIVE_SQ) {
        a.phase += dt * (a.state === 'constrict' ? 3.2 : a.fleeTimer > 0 || a.state === 'stalk' ? 10 : a.state === 'rest' || a.state === 'ambush' ? 1.1 : 4.2);

        // --- ANACONDA & WILD SNAKE PREDATOR AI ---
        if (isPredator) {
          if (a.state === 'constrict') {
            a.vx = 0;
            a.vy = 0;
            a.constrictTimer = (a.constrictTimer ?? 2.5) - dt;
            if (a.constrictTimer <= 0) {
              // Finish constricting prey cleanly (non-graphic!) -> carcass for scavengers
              const preyIdx = this.animals.findIndex((p) => p.id === a.targetPreyId);
              if (preyIdx !== -1) {
                const prey = this.animals[preyIdx];
                if (this.carcasses.length >= 12) this.carcasses.shift();
                this.carcasses.push({
                  x: prey.x,
                  y: prey.y,
                  timer: 55,
                  meat: prey.kind === 'deer' ? 2 : 1,
                  kind: prey.kind,
                });
                this.animals.splice(preyIdx, 1);
                if (preyIdx < i) i--;
              }
              a.hunger = Math.min(100, (a.hunger ?? 60) + 55);
              a.fedTimer = 28;
              a.targetPreyId = undefined;
              a.state = 'retreat';
              a.aiTimer = 4;
            }
            continue;
          }

          // Only defend against player if player steps too close or hits the snake (unless player is stealthed!)
          const aggroDist = a.kind === 'anaconda' ? 54 : 38;
          const distPlayer = Math.sqrt(dSq);
          if (
            this.smokeStealthTimer <= 0 &&
            (a.hurtTimer > 0 || distPlayer < aggroDist) &&
            (a.fedTimer ?? 0) <= 0
          ) {
            if (distPlayer < 24 && a.hurtTimer <= 0.05 && this.player.invulnTimer <= 0) {
              const dmg = a.kind === 'anaconda' ? 11 : 5;
              this.player.invulnTimer = 1.05;
              const taken = this.applyDamageToPlayer(dmg, {
                label: a.kind === 'anaconda' ? 'Anaconda' : 'Snake',
                color: '#ff9494',
                source: 'animal',
              });
              if (taken > 0) sound.playHit();
              if (this.player.hp <= 0) this.handleFaint('animal');
            } else if (a.kind === 'anaconda' && distPlayer < 95) {
              a.state = 'stalk';
              const sp = 56;
              a.vx = (-dx / Math.max(1, distPlayer)) * sp;
              a.vy = (-dy / Math.max(1, distPlayer)) * sp;
            }
          } else if ((a.fedTimer ?? 0) > 0) {
            // Full snake peacefully retreats toward vegetation/water and rests
            a.aiTimer -= dt;
            if (a.aiTimer <= 0) {
              a.aiTimer = 3 + Math.random() * 2.5;
              a.state = Math.random() < 0.55 ? 'ambush' : 'wander';
              if (a.state === 'ambush') {
                a.vx = 0;
                a.vy = 0;
              } else {
                const ang = Math.random() * Math.PI * 2;
                a.vx = Math.cos(ang) * 20;
                a.vy = Math.sin(ang) * 20;
              }
            }
          } else {
            // Natural hunting: search for nearby prey (deer/rabbit/chicken)
            a.aiTimer -= dt;
            let prey: Animal | null = null;
            let bestPreyD = a.kind === 'anaconda' ? 185 : 115;
            if (a.hunger < 82) {
              for (let pi = 0; pi < this.animals.length; pi++) {
                const cand = this.animals[pi];
                if (cand.id === a.id || cand.kind === 'anaconda' || cand.kind === 'wild_snake' || cand.kind === 'bird') continue;
                if (a.kind === 'wild_snake' && cand.kind === 'deer') continue; // small snakes hunt small prey
                const pd = Math.hypot(cand.x - a.x, cand.y - a.y);
                if (pd < bestPreyD) {
                  bestPreyD = pd;
                  prey = cand;
                }
              }
            }
            if (prey) {
              if (bestPreyD < 20) {
                a.state = 'constrict';
                a.targetPreyId = prey.id;
                a.constrictTimer = a.kind === 'anaconda' ? 2.6 : 1.5;
                prey.vx = 0;
                prey.vy = 0;
                prey.fleeTimer = 0;
                this.spawnParticles(prey.x, prey.y - 6, '#90b870', 6, 30);
                continue;
              }
              a.state = 'stalk';
              const chaseSp = a.kind === 'anaconda' ? (a.isSwimming ? 54 : 46) : 40;
              a.vx = ((prey.x - a.x) / Math.max(1, bestPreyD)) * chaseSp;
              a.vy = ((prey.y - a.y) / Math.max(1, bestPreyD)) * chaseSp;
            } else if (a.aiTimer <= 0) {
              a.aiTimer = 2.6 + Math.random() * 3.5;
              if (a.kind === 'anaconda' && Math.random() < 0.58) {
                a.state = 'ambush';
                a.vx = 0;
                a.vy = 0;
              } else {
                a.state = 'wander';
                const ang = Math.random() * Math.PI * 2;
                const sp = a.kind === 'anaconda' ? 22 : 18;
                a.vx = Math.cos(ang) * sp;
                a.vy = Math.sin(ang) * sp;
              }
            }
          }
        } else {
          // --- HERBIVORE & PREY AI (deer, rabbit, chicken) ---
          let threatX = 0;
          let threatY = 0;
          let threatDist = 999;

          // Flee from nearby predators (anaconda, wild_snake, forest_wolf, bear)
          for (let pi = 0; pi < this.animals.length; pi++) {
            const pred = this.animals[pi];
            if (pred.kind !== 'anaconda' && pred.kind !== 'wild_snake') continue;
            if (pred.state === 'ambush' && Math.hypot(pred.x - a.x, pred.y - a.y) > 48) continue; // surprise ambush works!
            const pd = Math.hypot(a.x - pred.x, a.y - pred.y);
            if (pd < 110 && pd < threatDist) {
              threatDist = pd;
              threatX = a.x - pred.x;
              threatY = a.y - pred.y;
            }
          }
          for (let mi = 0; mi < this.monsters.length; mi++) {
            const m = this.monsters[mi];
            if (m.kind !== 'forest_wolf' && m.kind !== 'bear' && m.kind !== 'wild_boar') continue;
            const md = Math.hypot(a.x - m.x, a.y - m.y);
            if (md < 120 && md < threatDist) {
              threatDist = md;
              threatX = a.x - m.x;
              threatY = a.y - m.y;
            }
          }
          if (this.smokeStealthTimer <= 0 && (dSq < 6084 || a.fleeTimer > 0)) {
            const dist = Math.max(1, Math.sqrt(dSq));
            if (dist < threatDist) {
              threatDist = dist;
              threatX = dx;
              threatY = dy;
            }
          }

          if (threatDist < 120 || a.fleeTimer > 0) {
            a.state = 'flee';
            const fleeSpeed = a.kind === 'deer' ? 92 : 70;
            const norm = Math.max(1, Math.hypot(threatX, threatY));
            a.vx = (threatX / norm) * fleeSpeed;
            a.vy = (threatY / norm) * fleeSpeed;
          } else {
            a.aiTimer -= dt;
            if (a.aiTimer <= 0) {
              if (isNight && Math.random() < 0.65) {
                a.state = 'rest';
                a.vx = 0;
                a.vy = 0;
                a.aiTimer = 4 + Math.random() * 4;
              } else if (a.thirst < 50) {
                // Seek nearby river/lake tile within 5 tiles
                let foundWx = 0;
                let foundWy = 0;
                let found = false;
                for (let ry = -4; ry <= 4 && !found; ry++) {
                  for (let rx = -4; rx <= 4; rx++) {
                    const ntx = curTx + rx;
                    const nty = curTy + ry;
                    if (ntx < 0 || nty < 0 || ntx >= wWidth || nty >= wHeight) continue;
                    if (isWaterTile(wTiles[nty * wWidth + ntx])) {
                      foundWx = (ntx + 0.5) * TILE_SIZE;
                      foundWy = (nty + 0.5) * TILE_SIZE;
                      found = true;
                      break;
                    }
                  }
                }
                if (found) {
                  const wd = Math.max(1, Math.hypot(foundWx - a.x, foundWy - a.y));
                  if (wd < 42) {
                    a.state = 'drink';
                    a.thirst = Math.min(100, (a.thirst ?? 50) + 45);
                    a.vx = 0;
                    a.vy = 0;
                    a.aiTimer = 2.5;
                  } else {
                    a.state = 'wander';
                    a.vx = ((foundWx - a.x) / wd) * 26;
                    a.vy = ((foundWy - a.y) / wd) * 26;
                    a.aiTimer = 2.2;
                  }
                } else {
                  a.state = 'wander';
                  a.aiTimer = 2;
                }
              } else if (a.hunger < 60) {
                // Graze grass/meadow
                a.state = 'graze';
                a.hunger = Math.min(100, (a.hunger ?? 60) + 32);
                a.vx = 0;
                a.vy = 0;
                a.aiTimer = 2.6 + Math.random() * 1.6;
              } else {
                a.aiTimer = 2.0 + Math.random() * 2.8;
                if (Math.random() < 0.45) {
                  a.state = 'wander';
                  a.vx = 0;
                  a.vy = 0;
                } else {
                  a.state = 'wander';
                  const ang = Math.random() * Math.PI * 2;
                  const sp = a.kind === 'deer' ? 28 : 20;
                  a.vx = Math.cos(ang) * sp;
                  a.vy = Math.sin(ang) * sp;
                }
              }
            }
          }
        }
      } else {
        // Mid-range simplified wander (zero heavy AI checks)
        a.aiTimer -= dt;
        if (a.aiTimer > 0) continue;
        a.aiTimer = 2.8 + Math.random() * 2.5;
        const ang = Math.random() * Math.PI * 2;
        const sp = a.kind === 'deer' ? 24 : 18;
        a.vx = Math.cos(ang) * sp;
        a.vy = Math.sin(ang) * sp;
      }

      const nx = a.x + a.vx * dt;
      const ny = a.y + a.vy * dt;
      const canSwim = a.kind === 'anaconda';
      const txNext = Math.floor(nx / TILE_SIZE);
      const tyNext = Math.floor(ny / TILE_SIZE);
      if (nx > minX && nx < maxX && (canSwim || !isWaterTile(wTiles[curTy * wWidth + txNext]))) {
        a.x = nx;
      }
      if (ny > minY && ny < maxY && (canSwim || !isWaterTile(wTiles[tyNext * wWidth + curTx]))) {
        a.y = ny;
      }
    }
    // Wolves also compete for fresh carcasses (scavenging!)
    for (let mi = 0; mi < this.monsters.length; mi++) {
      const m = this.monsters[mi];
      if (m.kind !== 'forest_wolf' && m.kind !== 'bear') continue;
      if (this.carcasses.length === 0) break;
      const c = this.carcasses[0];
      const cd = Math.hypot(c.x - m.x, c.y - m.y);
      if (cd < 22) {
        c.meat -= 1;
        m.hp = Math.min(m.maxHp, m.hp + 15);
      } else if (cd < 160 && !m.aggro) {
        m.vx = ((c.x - m.x) / cd) * 42;
        m.vy = ((c.y - m.y) / cd) * 42;
      }
    }
    this.lastAnimalsActive = activeCount;
  }

  private updateMonsters(dt: number): void {
    const isNight = isNightHour(this.minute);
    const maxMonsters = this.village.raidActive ? 42 : isNight ? 36 : 24;
    this.monsterSpawnTimer -= dt;
    if (this.monsterSpawnTimer <= 0 && this.monsters.length < maxMonsters && isNight) {
      this.monsterSpawnTimer = this.village.raidActive ? 9 : 13;
      const anchorX = this.village.raidActive ? this.village.centerTx * TILE_SIZE : this.player.x;
      const anchorY = this.village.raidActive ? this.village.centerTy * TILE_SIZE : this.player.y;
      const angle = Math.random() * Math.PI * 2;
      const distSpawn = this.village.raidActive ? 250 + Math.random() * 80 : 280 + Math.random() * 90;
      const sx = anchorX + Math.cos(angle) * distSpawn;
      const sy = anchorY + Math.sin(angle) * distSpawn;
      const tx = Math.floor(sx / TILE_SIZE);
      const ty = Math.floor(sy / TILE_SIZE);
      if (
        tx > 8 &&
        ty > 8 &&
        tx < this.world.width - 8 &&
        ty < this.world.height - 8 &&
        !isWaterTile(this.world.tiles[ty * this.world.width + tx]) &&
        !this.isInSafeZone(sx, sy)
      ) {
        const r = Math.random();
        const kind: MonsterKind =
          r < 0.24 ? 'forest_spirit' : r < 0.48 ? 'skeleton' : r < 0.72 ? 'forest_wolf' : r < 0.88 ? 'wild_boar' : 'bear';
        const def = MONSTER_DEFS[kind];
        this.monsters.push({
          id: this.nextMonsterId++,
          kind,
          x: sx,
          y: sy,
          homeX: sx,
          homeY: sy,
          vx: 0,
          vy: 0,
          hp: def.maxHp,
          maxHp: def.maxHp,
          dir: 'down',
          attackCooldown: 0.5,
          hurtTimer: 0,
          aiTimer: 1,
          phase: 0,
          aggro: this.village.raidActive,
        });
      }
    }

    const dayScale = Math.min(1.5, 1 + Math.max(0, this.day - 1) * 0.05);
    const defense = this.getDefense();
    const NEAR_MONSTER_SQ = 760 * 760;
    const MID_MONSTER_SQ = 1280 * 1280;
    const playerSafeGlobal = this.isInSafeZone(this.player.x, this.player.y);
    let activeMonsters = 0;
    let aiRetargetBudget = 5;

    for (let i = this.monsters.length - 1; i >= 0; i--) {
      const m = this.monsters[i];
      const def = MONSTER_DEFS[m.kind];
      const pdx = this.player.x - m.x;
      const pdy = this.player.y - m.y;
      const dSqToPlayer = pdx * pdx + pdy * pdy;

      // Far monsters pause simulation unless a village raid is active
      if (dSqToPlayer > MID_MONSTER_SQ && !this.village.raidActive && !def.isBoss) {
        continue;
      }

      activeMonsters++;
      if (m.hurtTimer > 0) m.hurtTimer = Math.max(0, m.hurtTimer - dt);
      if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - dt);
      if (m.stunTimer && m.stunTimer > 0) {
        m.stunTimer = Math.max(0, m.stunTimer - dt);
        m.vx = 0;
        m.vy = 0;
        continue;
      }
      if (this.isEntityKneeling(m.x, m.y)) {
        m.vx = 0;
        m.vy = 0;
        continue;
      }

      const isNear = dSqToPlayer <= NEAR_MONSTER_SQ || this.village.raidActive || Boolean(def.isBoss);
      if (!isNear) {
        // Simplified mid-distance wander — skips safe-zone chunk queries & animation
        m.aiTimer -= dt;
        if (m.aiTimer <= 0 && aiRetargetBudget > 0) {
          aiRetargetBudget--;
          m.aiTimer = 2.5 + Math.random() * 2.5;
          const a = Math.random() * Math.PI * 2;
          m.vx = Math.cos(a) * def.speed * 0.38;
          m.vy = Math.sin(a) * def.speed * 0.38;
        }
        continue;
      }

      m.phase += dt * 5.2;
      const dToPlayer = Math.sqrt(dSqToPlayer);
      const detectRange = def.isBoss ? 240 : def.dayPassive ? (isNight ? 240 : 52) : isNight ? 220 : 155;
      const inSafe = def.fearsFire && this.isInSafeZone(m.x, m.y);
      const playerSafe = def.fearsFire && playerSafeGlobal;

      if (inSafe) {
        m.aggro = false;
        let fx = 0;
        let fy = 0;
        let foundFire = false;
        this.chunks.forEachNearbyLight(m.x, m.y, (BONFIRE_SAFE_RADIUS_TILES + 1) * TILE_SIZE, (o) => {
          if (foundFire) return;
          if ((o.type === 'campfire' || o.type === 'large_bonfire') && (o.fuel ?? 0) > 0) {
            const r = (o.type === 'large_bonfire' ? BONFIRE_SAFE_RADIUS_TILES : CAMPFIRE_SAFE_RADIUS_TILES) * TILE_SIZE;
            if (Math.hypot((o.tx + 0.5) * TILE_SIZE - m.x, (o.ty + 0.5) * TILE_SIZE - m.y) < r) {
              fx = (o.tx + 0.5) * TILE_SIZE;
              fy = (o.ty + 0.5) * TILE_SIZE;
              foundFire = true;
            }
          }
        });
        if (foundFire) {
          const fd = Math.max(1, Math.hypot(m.x - fx, m.y - fy));
          m.vx = ((m.x - fx) / fd) * def.speed * 1.15;
          m.vy = ((m.y - fy) / fd) * def.speed * 1.15;
        }
      } else if (m.hurtTimer > 0) {
        m.vx *= 0.85;
        m.vy *= 0.85;
      } else {
        if (!playerSafe && dToPlayer < detectRange) m.aggro = true;
        else if (playerSafe || dToPlayer > (def.isBoss ? 380 : 300)) m.aggro = false;

        if (m.aggro) {
          const dx = this.player.x - m.x;
          const dy = this.player.y - m.y;
          const dist = Math.max(1, dToPlayer);
          const nightBoost = isNight ? (def.isBeast ? 1.16 : 1.08) : 1;
          m.vx = (dx / dist) * def.speed * nightBoost;
          m.vy = (dy / dist) * def.speed * nightBoost;
          if (dist < (def.isBoss ? 34 : 24) && m.attackCooldown <= 0 && this.player.invulnTimer <= 0) {
            m.attackCooldown = def.isBoss ? 1.0 : 1.1;
            this.player.invulnTimer = 0.6;
            const rawDmg = def.damage * dayScale * (isNight && !def.isBoss ? 1.15 : 1);
            // Fair mitigation: never one-shot above 38% of maxHp
            const mitigated = Math.max(4, Math.min(Math.round(this.player.maxHp * 0.38), Math.round(rawDmg * (1 - defense * 0.01))));
            const taken = this.applyDamageToPlayer(mitigated, { color: '#ff5e5e', source: 'monster', label: MONSTER_DEFS[m.kind]?.name ?? 'Monster' });
            this.lastAttackerMonsterId = m.id;
            this.lastAttackerStalker = false;
            this.lastAttackerTimer = 6.0;
            this.onPlayerDamagedBy({ kind: 'monster', id: m.id });
            if (taken > 0) {
              this.shakeTimer = 0.16;
              this.shakeStrength = def.isBoss ? 5 : 3;
              sound.playHit();
              this.spawnParticles(this.player.x, this.player.y - 12, '#ff6e6e', 8, 60);
            }
            if (this.player.hp <= 0) this.handleFaint('monster');
            this.emitHud();
          }
        } else {
          m.aiTimer -= dt;
          if (m.aiTimer <= 0) {
            m.aiTimer = 1.5 + Math.random() * 2.5;
            if (Math.random() < 0.45) {
              m.vx = 0;
              m.vy = 0;
            } else {
              const a = Math.random() * Math.PI * 2;
              m.vx = Math.cos(a) * def.speed * 0.45;
              m.vy = Math.sin(a) * def.speed * 0.45;
            }
          }
        }
      }

      const nx = m.x + m.vx * dt;
      const ny = m.y + m.vy * dt;
      const ntx = Math.floor(nx / TILE_SIZE);
      const nty = Math.floor(ny / TILE_SIZE);
      if (ntx > 7 && nty > 7 && ntx < this.world.width - 7 && nty < this.world.height - 7) {
        const blockIdx = nty * this.world.width + ntx;
        const objId = this.world.objectGrid[blockIdx];
        const obj = objId !== -1 ? this.objectById.get(objId) : undefined;

        if (obj && obj.type === 'defensive_spikes') {
          if (m.hurtTimer <= 0) {
            m.hp -= 12;
            m.hurtTimer = 0.45;
            obj.hp -= 4;
            obj.shakeTimer = 0.16;
            sound.playHit();
            this.spawnFloatingText(m.x, m.y - 24, '-12', '#ffaa55');
            if (obj.hp <= 0) {
              this.destroyObject(obj);
              sound.playBreak();
            }
            if (m.hp <= 0) {
              for (const drop of def.drops) {
                if (Math.random() <= drop.chance) {
                  this.spawnDrop(drop.item, drop.min, m.x, m.y);
                }
              }
              this.monsters.splice(i, 1);
              continue;
            }
          }
        }

        if (
          obj &&
          obj.solid &&
          (obj.type === 'wooden_wall' ||
            obj.type === 'stone_wall' ||
            obj.type === 'wooden_gate' ||
            obj.type === 'stone_gate' ||
            obj.type === 'wooden_fence')
        ) {
          if (m.attackCooldown <= 0 && m.aggro) {
            m.attackCooldown = 1.25;
            obj.hp -= Math.max(4, Math.floor(def.damage * 0.65));
            obj.shakeTimer = 0.22;
            sound.playChop();
            this.spawnParticles((obj.tx + 0.5) * TILE_SIZE, (obj.ty + 0.5) * TILE_SIZE, '#c48f58', 6, 45);
            if (obj.hp <= 0) {
              this.destroyObject(obj);
              sound.playBreak();
              this.showToast('A fortification broke!');
            }
          }
        } else if (!isWaterTile(this.world.tiles[blockIdx]) && !(obj && obj.solid)) {
          m.x = nx;
          m.y = ny;
        }
      }
    }
    this.lastMonstersActive = activeMonsters;
  }

  private updateStalker(dt: number, isNight: boolean): void {
    if (!isNight) {
      if (this.stalker?.active) {
        this.stalker.active = false;
        this.stalker = null;
      }
      return;
    }

    // Rare night spawn after Day 1
    if (!this.stalker && this.day >= 2) {
      this.stalkerCheckTimer -= dt;
      if (this.stalkerCheckTimer <= 0) {
        this.stalkerCheckTimer = 18 + Math.random() * 16;
        const h = (this.minute % 1440) / 60;
        const lateNight = h >= 21 || h < 4;
        const spawnChance = lateNight ? 0.42 : 0.22;
        if (Math.random() < spawnChance) {
          const ang = Math.random() * Math.PI * 2;
          const sx = Math.max(10 * TILE_SIZE, Math.min((this.world.width - 10) * TILE_SIZE, this.player.x + Math.cos(ang) * 320));
          const sy = Math.max(10 * TILE_SIZE, Math.min((this.world.height - 10) * TILE_SIZE, this.player.y + Math.sin(ang) * 320));
          if (!this.isInSafeZone(sx, sy)) {
            this.stalker = {
              active: true,
              x: sx,
              y: sy,
              vx: 0,
              vy: 0,
              hp: 150,
              maxHp: 150,
              behavior: 'stalking',
              telegraphTimer: 0,
              attackCooldown: 1.2,
              hurtTimer: 0,
              whisperTimer: 3.5,
              steerAngle: 0,
              steerTimer: 0,
              distractX: 0,
              distractY: 0,
              distractTimer: 0,
              phase: 0,
              spawnedNight: this.day,
            };
            sound.playStalkerAlert();
            this.showBanner('stalker', 'Something Watches You...', 'Stay in campfire light. Wooden blades barely scratch it.');
          }
        }
      }
      return;
    }

    const st = this.stalker;
    if (!st || !st.active) return;

    st.phase += dt * (st.behavior === 'telegraph' ? 8 : 3.4);
    if (st.hurtTimer > 0) st.hurtTimer = Math.max(0, st.hurtTimer - dt);
    if (st.attackCooldown > 0) st.attackCooldown = Math.max(0, st.attackCooldown - dt);
    if (st.stunTimer && st.stunTimer > 0) {
      st.stunTimer = Math.max(0, st.stunTimer - dt);
      st.vx = 0;
      st.vy = 0;
      return;
    }
    if (st.distractTimer > 0) {
      st.distractTimer = Math.max(0, st.distractTimer - dt);
      if (st.distractTimer <= 0 && st.behavior === 'distracted') st.behavior = 'stalking';
    }

    const dToPlayer = Math.hypot(this.player.x - st.x, this.player.y - st.y);
    const inLight = this.isInSafeZone(st.x, st.y);
    const playerInLight = this.isInSafeZone(this.player.x, this.player.y);

    // Whisper audio cue as The Stalker creeps closer
    st.whisperTimer -= dt;
    if (st.whisperTimer <= 0 && dToPlayer < 290) {
      st.whisperTimer = Math.max(2.6, dToPlayer / 45);
      sound.playStalkerWhisper();
    }

    // Light repels/slows The Stalker
    if (inLight) {
      st.behavior = 'fleeing';
      const dx = st.x - this.player.x;
      const dy = st.y - this.player.y;
      const d = Math.max(1, dToPlayer);
      st.vx = (dx / d) * 78;
      st.vy = (dy / d) * 78;
    } else if (st.behavior === 'distracted') {
      const dx = st.distractX - st.x;
      const dy = st.distractY - st.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      st.vx = (dx / d) * 62;
      st.vy = (dy / d) * 62;
    } else if (st.behavior === 'telegraph') {
      st.vx *= 0.7;
      st.vy *= 0.7;
      st.telegraphTimer -= dt;
      if (st.telegraphTimer <= 0) {
        // Lunge strike!
        const d = Math.max(1, dToPlayer);
        if (d < 46 && this.player.invulnTimer <= 0 && !playerInLight) {
          const def = this.getDefense();
          const dmg = Math.max(10, Math.min(Math.round(this.player.maxHp * 0.36), Math.round(28 * (1 - def * 0.01))));
          this.lastAttackerStalker = true;
          this.lastAttackerMonsterId = null;
          this.lastAttackerTimer = 7.0;
          this.player.invulnTimer = 0.75;
          const taken = this.applyDamageToPlayer(dmg, { color: '#ff4a6b', source: 'stalker', label: 'The Stalker' });
          this.onPlayerDamagedBy({ kind: 'stalker', id: 'stalker' });
          if (taken > 0) {
            this.shakeTimer = 0.25;
            this.shakeStrength = 5;
            sound.playHit();
          }
          if (this.player.hp <= 0) this.handleFaint('stalker');
        }
        st.behavior = 'recoiling';
        st.attackCooldown = 2.6;
        st.steerTimer = 1.2;
      }
    } else if (st.behavior === 'recoiling') {
      const d = Math.max(1, dToPlayer);
      st.vx = ((st.x - this.player.x) / d) * 92;
      st.vy = ((st.y - this.player.y) / d) * 92;
      st.steerTimer -= dt;
      if (st.steerTimer <= 0) st.behavior = 'stalking';
    } else {
      const h = (this.minute % 1440) / 60;
      const escalate = h >= 0 && h < 4.5 ? 1.2 : 1;
      const baseSp = (playerInLight ? 38 : dToPlayer < 160 ? 84 : 58) * escalate;
      st.behavior = dToPlayer < 160 && !playerInLight ? 'chasing' : 'stalking';

      if (dToPlayer < 38 && st.attackCooldown <= 0 && !playerInLight) {
        st.behavior = 'telegraph';
        st.telegraphTimer = 0.65;
        sound.playStalkerAlert();
      } else {
        // Obstacle-steering toward player
        const toAngle = Math.atan2(this.player.y - st.y, this.player.x - st.x);
        let chosenAngle = toAngle;
        for (const offset of [0, 0.55, -0.55, 1.1, -1.1]) {
          const tx = Math.floor((st.x + Math.cos(toAngle + offset) * 28) / TILE_SIZE);
          const ty = Math.floor((st.y + Math.sin(toAngle + offset) * 28) / TILE_SIZE);
          if (tx > 1 && ty > 1 && tx < this.world.width - 1 && ty < this.world.height - 1) {
            const oid = this.world.objectGrid[ty * this.world.width + tx];
            const blocking = oid !== -1 && this.objectById.get(oid)?.solid;
            if (!blocking) {
              chosenAngle = toAngle + offset;
              break;
            }
          }
        }
        st.vx = Math.cos(chosenAngle) * baseSp;
        st.vy = Math.sin(chosenAngle) * baseSp;
      }
    }

    st.x = Math.max(8 * TILE_SIZE, Math.min((this.world.width - 8) * TILE_SIZE, st.x + st.vx * dt));
    st.y = Math.max(8 * TILE_SIZE, Math.min((this.world.height - 8) * TILE_SIZE, st.y + st.vy * dt));
  }

  private isNearWarmth(): boolean {
    const ptx = this.player.x / TILE_SIZE;
    const pty = this.player.y / TILE_SIZE;
    let warm = false;
    this.chunks.forEachNearbyLight(this.player.x, this.player.y, (BONFIRE_SAFE_RADIUS_TILES + 1) * TILE_SIZE, (obj) => {
      if (warm) return;
      if (
        ((obj.type === 'campfire' || obj.type === 'large_bonfire') && (obj.fuel ?? 0) > 0) ||
        obj.type === 'shrine' ||
        obj.type === 'wooden_house' ||
        obj.type === 'stone_house' ||
        obj.type === 'abandoned_house' ||
        obj.type === 'livestock_barn'
      ) {
        const rad = obj.type === 'large_bonfire' ? BONFIRE_SAFE_RADIUS_TILES : 3.8;
        const dx = obj.tx + 0.5 - ptx;
        const dy = obj.ty + 0.5 - pty;
        if (dx * dx + dy * dy < rad * rad) warm = true;
      }
    });
    return warm;
  }

  private updateCritters(dt: number): void {
    const minX = 6 * TILE_SIZE;
    const maxX = (this.world.width - 6) * TILE_SIZE;
    const minY = 6 * TILE_SIZE;
    const maxY = (this.world.height - 6) * TILE_SIZE;
    const NEAR_CRITTER_SQ = 700 * 700;
    const cx = this.player.x;
    const cy = this.player.y;
    let activeCritters = 0;

    for (let i = 0; i < this.critters.length; i++) {
      const c = this.critters[i];
      const dx = c.x - cx;
      const dy = c.y - cy;
      if (dx * dx + dy * dy > NEAR_CRITTER_SQ) continue; // Skip critters far outside camera view!

      activeCritters++;
      c.phase += dt * (c.kind === 'butterfly' ? 8 : c.kind === 'dragonfly' ? 14 : c.kind === 'bird' ? 5 : 3.2);
      if (c.perchTimer && c.perchTimer > 0) {
        c.perchTimer -= dt;
        continue;
      }
      c.timer -= dt;
      if (c.timer <= 0) {
        if ((c.kind === 'firefly' || c.kind === 'butterfly') && Math.random() < 0.22) {
          c.perchTimer = 1.6 + Math.random() * 2.4;
          c.vx = 0;
          c.vy = 0;
          c.timer = 1.2 + Math.random() * 1.8;
          continue;
        }
        if (c.kind === 'leaf') {
          c.vx = 10 + Math.random() * 14;
          c.vy = 8 + Math.random() * 10;
          c.timer = 2.5 + Math.random() * 3;
        } else if (c.kind === 'bird') {
          const a = Math.random() * Math.PI * 2;
          c.vx = Math.cos(a) * 32;
          c.vy = Math.sin(a) * 20;
          c.timer = 2.2 + Math.random() * 3;
        } else if (c.kind === 'dragonfly') {
          const a = Math.random() * Math.PI * 2;
          c.vx = Math.cos(a) * 26;
          c.vy = Math.sin(a) * 26;
          c.timer = 0.7 + Math.random() * 1.2;
        } else {
          const a = Math.random() * Math.PI * 2;
          const sp = c.kind === 'butterfly' ? 20 : 11;
          c.vx = Math.cos(a) * sp;
          c.vy = Math.sin(a) * sp;
          c.timer = 1.4 + Math.random() * 2.4;
        }
      }
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.x < minX) c.x = maxX - 10;
      else if (c.x > maxX) c.x = minX + 10;
      if (c.y < minY) c.y = maxY - 10;
      else if (c.y > maxY) c.y = minY + 10;
    }
    this.lastCrittersActive = activeCritters;
  }

  private updateAmbientParticles(dt: number): void {
    const chance = this.lowFx ? dt * 5 : dt * 12;
    if (Math.random() < chance && this.particleCount < MAX_PARTICLES) {
      this.chunks.forEachNearbyLight(this.player.x, this.player.y, 380, (obj) => {
        if (obj.type !== 'campfire' && obj.type !== 'large_bonfire' && obj.type !== 'furnace' && obj.type !== 'torch') return;
        if ((obj.type === 'campfire' || obj.type === 'large_bonfire') && (obj.fuel ?? 0) <= 0) return;
        const x = (obj.tx + 0.5) * TILE_SIZE;
        const y = (obj.ty + 0.45) * TILE_SIZE;
        if (Math.abs(x - this.player.x) > 360 || Math.abs(y - this.player.y) > 260) return;
        if (Math.random() < 0.42 && this.particleCount < MAX_PARTICLES) {
          const p = this.particlePool[this.particleCount++];
          p.x = x + (Math.random() - 0.5) * 10;
          p.y = y - 4;
          p.vx = (Math.random() - 0.5) * 14;
          p.vy = -24 - Math.random() * 22;
          p.size = Math.random() > 0.6 ? 2 : 1.5;
          p.color = Math.random() > 0.3 ? (Math.random() > 0.5 ? '#ffbe4f' : '#ff7b29') : 'rgba(180,180,185,0.65)';
          p.life = 0;
          p.maxLife = 0.7 + Math.random() * 0.5;
          p.gravity = -12;
        }
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particleCount - 1; i >= 0; i--) {
      const p = this.particlePool[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      if (p.life >= p.maxLife) {
        const lastIdx = this.particleCount - 1;
        if (i !== lastIdx) {
          const last = this.particlePool[lastIdx];
          p.x = last.x;
          p.y = last.y;
          p.vx = last.vx;
          p.vy = last.vy;
          p.size = last.size;
          p.color = last.color;
          p.life = last.life;
          p.maxLife = last.maxLife;
          p.gravity = last.gravity;
        }
        this.particleCount--;
      }
    }
  }

  private getNightDarkness(): number {
    const h = (this.minute % 1440) / 60;
    if (h >= 7.0 && h < 17.0) return 0;
    if (h >= 17.0 && h < 19.2) return ((h - 17.0) / 2.2) * 0.8;
    if (h >= 19.2 || h < 5.0) return 0.8;
    return (1 - (h - 5.0) / 2.0) * 0.8;
  }

  private pushRenderEntry(sortY: number, kind: RenderEntry['kind'], ref: unknown): void {
    if (this.renderQueueLen < this.renderQueue.length) {
      const e = this.renderQueue[this.renderQueueLen];
      e.sortY = sortY;
      e.kind = kind;
      e.ref = ref;
    } else {
      this.renderQueue.push({ sortY, kind, ref });
    }
    this.renderQueueLen += 1;
  }

  /** Zero-allocation in-place quicksort + insertion sort hybrid for renderQueue[0..len-1]. */
  private sortRenderQueue(len: number): void {
    const q = this.renderQueue;
    if (len <= 1) return;
    const insertionSort = (lo: number, hi: number) => {
      for (let i = lo + 1; i <= hi; i++) {
        const tmp = q[i];
        const tmpY = tmp.sortY;
        let j = i - 1;
        while (j >= lo && q[j].sortY > tmpY) {
          q[j + 1] = q[j];
          j--;
        }
        q[j + 1] = tmp;
      }
    };
    const quickSort = (lo: number, hi: number) => {
      while (hi - lo > 12) {
        const mid = (lo + hi) >> 1;
        const pivot = q[mid].sortY;
        let i = lo;
        let j = hi;
        while (i <= j) {
          while (q[i].sortY < pivot) i++;
          while (q[j].sortY > pivot) j--;
          if (i <= j) {
            const t = q[i];
            q[i] = q[j];
            q[j] = t;
            i++;
            j--;
          }
        }
        if (j - lo < hi - i) {
          if (lo < j) quickSort(lo, j);
          lo = i;
        } else {
          if (i < hi) quickSort(i, hi);
          hi = j;
        }
      }
      insertionSort(lo, hi);
    };
    quickSort(0, len - 1);
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'low';
    if (this.civilization.skyRealm?.active) {
      this.renderSkyRealm(ctx);
      return;
    }
    if (this.activeInteriorId) {
      const intr = this.interiors.get(this.activeInteriorId);
      if (intr) {
        const spouse = this.family.spouseId && intr.ownerType === 'player'
          ? this.village.villagers.find((v) => v.id === this.family.spouseId) ?? null
          : null;
        const slot = this.inventory[this.selectedSlot];
        const previewKind = slot ? FURNITURE_ITEM_TO_KIND[slot.item] : undefined;
        const door = getDoorTile(intr);
        const sel = this.selectedTile
          ? {
              tx: this.selectedTile.tx,
              ty: this.selectedTile.ty,
              valid:
                this.selectedTile.tx >= 1 &&
                this.selectedTile.tx < intr.roomW - 1 &&
                this.selectedTile.ty >= 2 &&
                this.selectedTile.ty < intr.roomH - 1 &&
                !intr.furniture.some((f) => f.kind !== 'rug' && f.tx === this.selectedTile!.tx && f.ty === this.selectedTile!.ty),
              previewKind: intr.ownerType === 'player' ? previewKind : undefined,
            }
          : null;
        const doorHighlight = Math.hypot((door.tx + 0.5) * TILE_SIZE - this.player.x, (door.ty + 0.5) * TILE_SIZE - this.player.y) < 38;
        const interpInX = this.prevPlayerX + (this.player.x - this.prevPlayerX) * this.renderAlpha;
        const interpInY = this.prevPlayerY + (this.player.y - this.prevPlayerY) * this.renderAlpha;
        const ownerNpc = intr.settlementId && intr.isTrespassRestricted && isNightHour(this.minute)
          ? this.ecosystem.livingWorld?.worldPopulation?.npcs.find((n) => n.alive && n.settlementId === intr.settlementId && n.lifeStage !== 'child') ?? null
          : null;
        renderHouseInterior(
          ctx,
          this.viewWidth,
          this.viewHeight,
          intr,
          this.player,
          spouse,
          intr.ownerType === 'player'
            ? this.family.children.filter((c) => c.alive !== false && c.isInsideHouse === true)
            : [],
          this.worldAnimTime,
          isNightHour(this.minute),
          sel,
          doorHighlight,
          this.sleepFade,
          interpInX,
          interpInY,
          this.dpr,
          ownerNpc,
          intr.isLivestockBarn ? this.livestockBarns.get(intr.id) ?? [] : undefined
        );
        if (intr.isPrisonCell) {
          // Subtle iron cell bars along top wall & HUD reminder
          ctx.save();
          ctx.fillStyle = 'rgba(28, 34, 42, 0.72)';
          const barGap = Math.max(24, Math.floor(this.viewWidth / 14));
          for (let bx = barGap; bx < this.viewWidth; bx += barGap) {
            ctx.fillRect(bx, 0, 5, Math.floor(this.viewHeight * 0.16));
          }
          ctx.fillRect(0, Math.floor(this.viewHeight * 0.16), this.viewWidth, 6);
          ctx.restore();
        }
        if (this.divineBeam?.active && intr.ownerType === 'player') {
          const alpha = Math.max(0, Math.min(1, this.divineBeam.life / this.divineBeam.maxLife)) * 0.35;
          ctx.save();
          ctx.fillStyle = `rgba(255, 255, 240, ${alpha})`;
          ctx.fillRect(Math.floor(this.viewWidth * 0.42), 0, Math.floor(this.viewWidth * 0.16), Math.floor(this.viewHeight * 0.68));
          ctx.restore();
        }
        this.renderPrisonTransitionBars(ctx);
        this.renderCoupAnimation(ctx);
        return;
      }
    }
    ctx.fillStyle = '#1b476e';
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * this.shakeStrength : 0;
    const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * this.shakeStrength : 0;

    // Camera-relative pixel-grid snapping: keeps chunks seam-free on device pixels
    // while eliminating beat-frequency forward/backward oscillation between player and camera!
    const snapScale = Math.max(1, this.pixelScale * this.dpr);
    const snap = (v: number) => Math.round(v * snapScale) / snapScale;
    const rawCamX = this.prevCamX + (this.camX - this.prevCamX) * this.renderAlpha + shakeX;
    const rawCamY = this.prevCamY + (this.camY - this.prevCamY) * this.renderAlpha + shakeY;
    const camX = snap(rawCamX);
    const camY = snap(rawCamY);
    this.lastRenderCamX = camX;
    this.lastRenderCamY = camY;
    const snapRelX = (wx: number) => camX + snap(wx - rawCamX);
    const snapRelY = (wy: number) => camY + snap(wy - rawCamY);
    const interpPx = this.prevPlayerX + (this.player.x - this.prevPlayerX) * this.renderAlpha;
    const interpPy = this.prevPlayerY + (this.player.y - this.prevPlayerY) * this.renderAlpha;
    const pDrawX = snapRelX(interpPx);
    const pDrawY = snapRelY(interpPy);

    ctx.save();
    ctx.scale(this.pixelScale, this.pixelScale);
    ctx.translate(-camX, -camY);

    const viewWWorld = this.viewWidth / this.pixelScale;
    const viewHWorld = this.viewHeight / this.pixelScale;
    const startTx = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
    const endTx = Math.min(this.world.width - 1, Math.ceil((camX + viewWWorld) / TILE_SIZE) + 1);
    const startTy = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
    const endTy = Math.min(this.world.height - 1, Math.ceil((camY + viewHWorld) / TILE_SIZE) + 2);

    const waterFrame = ((Math.floor(this.worldAnimTime * 2.6) % 4) + 4) % 4;
    const campfireFrame = ((Math.floor(this.worldAnimTime * 6.5) % 3) + 3) % 3;
    const furnaceFrame = ((Math.floor(this.worldAnimTime * 4) % 2) + 2) % 2;
    const isNight = isNightHour(this.minute);

    // Pre-baked cached chunk terrain (skipped inside Dunia Iblis dark crimson dimension)
    if (this.demonRealmState.active) {
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      drawDemonRealmBackdrop(ctx, this.viewWidth, this.viewHeight, this.worldAnimTime);
      ctx.restore();
    } else {
      this.chunks.drawVisibleTerrain(ctx, camX, camY, viewWWorld, viewHWorld, waterFrame, this.lowFx);
    }

    // Imperial ground-level accents (royal carpets, plaza trim, harbor water shimmer)
    const empGround = this.demonRealmState.active ? null : this.ecosystem.empire;
    if (empGround) {
      for (let li = 0; li < empGround.locations.length; li++) {
        const loc = empGround.locations[li];
        const lx = (loc.mapTx + 0.5) * TILE_SIZE;
        const ly = (loc.mapTy + 0.5) * TILE_SIZE;
        const pad = loc.kind === 'capital' ? 400 : 220;
        if (lx < camX - pad || lx > camX + viewWWorld + pad || ly < camY - pad || ly > camY + viewHWorld + pad) continue;
        drawImperialGroundDetails(ctx, loc, this.worldAnimTime);
      }
    }
    // Distant human villages & Small Kingdoms pixel-art buildings (so NONE are ever empty grass!)
    const isWinDraw = this.season === 'Winter';
    for (let si = 0; si < this.civilization.settlements.length; si++) {
      const s = this.civilization.settlements[si];
      if (s.specialty === 'goblin') continue;
      const sx = (s.mapTx + 0.5) * TILE_SIZE;
      const sy = (s.mapTy + 0.5) * TILE_SIZE;
      if (sx < camX - 240 || sx > camX + viewWWorld + 240 || sy < camY - 220 || sy > camY + viewHWorld + 220) continue;
      const roofCol =
        s.specialty === 'farming'
          ? '#a86b32'
          : s.specialty === 'mining'
            ? '#525b66'
            : s.specialty === 'fishing'
              ? '#336b87'
              : s.specialty === 'military'
                ? '#7d2f2f'
                : '#5a6e41';
      drawDistantSettlementBuildings(ctx, s.name, s.mapTx, s.mapTy, 'village', isNight, isWinDraw, roofCol);
    }
    if (this.ecosystem.livingWorld) {
      for (let ki = 0; ki < this.ecosystem.livingWorld.kingdoms.length; ki++) {
        const kd = this.ecosystem.livingWorld.kingdoms[ki];
        const kx = (kd.mapTx + 0.5) * TILE_SIZE;
        const ky = (kd.mapTy + 0.5) * TILE_SIZE;
        if (kx < camX - 260 || kx > camX + viewWWorld + 260 || ky < camY - 240 || ky > camY + viewHWorld + 240) continue;
        drawDistantSettlementBuildings(ctx, kd.name, kd.mapTx, kd.mapTy, 'kingdom', isNight, isWinDraw, '#2d4b82');
      }
    }

    // Draw planted crop stages (iterate farmPlots map directly — far fewer than total visible tiles!)
    for (const fp of this.farmPlots.values()) {
      if (fp.tx < startTx || fp.tx > endTx || fp.ty < startTy || fp.ty > endTy) continue;
      const pxX = fp.tx * TILE_SIZE;
      const pxY = fp.ty * TILE_SIZE;
      if (fp.fertilized) {
        ctx.fillStyle = 'rgba(130, 224, 92, 0.25)';
        ctx.fillRect(pxX + 2, pxY + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      }
      if (fp.cropId) {
        const def = CROPS[fp.cropId];
        const ratio = fp.progress / def.growDays;
        const stage = ratio >= 1 ? 3 : ratio >= 0.62 ? 2 : ratio >= 0.28 ? 1 : 0;
        const sprites = this.atlas.crops[fp.cropId];
        if (sprites) ctx.drawImage(sprites[stage], pxX, pxY - 2);
      }
    }

    // Reset zero-GC overhead label candidate list each frame (layout refresh runs at ~12 Hz)
    this.labelCandidatesLen = 0;

    // Draw Village Cemetery ground plot (physical gravestones & hero mini-statues are Y-sorted in renderQueue!)
    if (this.village.cemetery) {
      drawVillageCemeteryGround(
        ctx,
        this.village.cemetery,
        camX,
        camY,
        viewWWorld,
        viewHWorld,
        interpPx,
        interpPy
      );
    }
    if (this.funeralEvent && this.funeralEvent.active) {
      drawFuneralWeepingOverlay(ctx, this.funeralEvent, camX, camY, this.worldAnimTime);
    }

    // Draw Farmer backyard rectangular garden crops (bound to Farmer's house!)
    if (Array.isArray(this.village.farmerGardens)) {
      for (let gi = 0; gi < this.village.farmerGardens.length; gi++) {
        const plot = this.village.farmerGardens[gi];
        if (
          plot.tx + plot.width < startTx ||
          plot.tx > endTx ||
          plot.ty + plot.height < startTy ||
          plot.ty > endTy
        ) {
          continue;
        }
        // Subtle wooden corner stakes bounding the backyard plot
        const gx = plot.tx * TILE_SIZE;
        const gy = plot.ty * TILE_SIZE;
        ctx.fillStyle = '#5e3c23';
        ctx.fillRect(gx - 2, gy - 2, 4, 6);
        ctx.fillRect(gx + plot.width * TILE_SIZE - 2, gy - 2, 4, 6);
        ctx.fillRect(gx - 2, gy + plot.height * TILE_SIZE - 4, 4, 6);
        ctx.fillRect(gx + plot.width * TILE_SIZE - 2, gy + plot.height * TILE_SIZE - 4, 4, 6);
        for (let ci = 0; ci < plot.cells.length; ci++) {
          const c = plot.cells[ci];
          const tx = plot.tx + c.dx;
          const ty = plot.ty + c.dy;
          if (tx < startTx || tx > endTx || ty < startTy || ty > endTy) continue;
          const sprites = this.atlas.crops[c.cropId];
          if (sprites) {
            const st = Math.max(0, Math.min(3, Math.floor(c.stage)));
            ctx.drawImage(sprites[st], tx * TILE_SIZE, ty * TILE_SIZE - 2);
          }
        }
      }
    }

    // Selected Tile Selection Box + Ghost Build Preview + Fire Protection Radius (uses cached selInfo!)
    if (this.mode === 'PLAYING' && this.selectedTile) {
      const selInfo = this.cachedSelectedTileInfo;
      const tx = this.selectedTile.tx * TILE_SIZE;
      const ty = this.selectedTile.ty * TILE_SIZE;
      const objId = this.world.objectGrid[this.selectedTile.ty * this.world.width + this.selectedTile.tx];
      const selObj = objId !== -1 ? this.objectById.get(objId) : undefined;

      const previewFire =
        selInfo?.previewItem === 'campfire_kit'
          ? CAMPFIRE_SAFE_RADIUS_TILES
          : selInfo?.previewItem === 'large_bonfire_kit'
            ? BONFIRE_SAFE_RADIUS_TILES
            : selObj?.type === 'campfire'
              ? CAMPFIRE_SAFE_RADIUS_TILES
              : selObj?.type === 'large_bonfire'
                ? BONFIRE_SAFE_RADIUS_TILES
                : 0;
      if (previewFire > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 200, 80, 0.75)';
        ctx.fillStyle = 'rgba(255, 190, 70, 0.1)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(tx + TILE_SIZE / 2, ty + TILE_SIZE / 2, previewFire * TILE_SIZE, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      if (selInfo?.isDemolishTarget) {
        const pulse = 0.72 + Math.sin(this.worldAnimTime * 9) * 0.24;
        ctx.fillStyle = selInfo.valid ? 'rgba(235, 68, 68, 0.34)' : 'rgba(120, 120, 120, 0.18)';
        ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = selInfo.valid ? `rgba(255, 92, 92, ${pulse})` : 'rgba(200, 200, 200, 0.45)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(tx + 1.5, ty + 1.5, TILE_SIZE - 3, TILE_SIZE - 3);
      } else if (selInfo?.isMovePreview) {
        ctx.fillStyle = selInfo.valid ? 'rgba(72, 200, 255, 0.3)' : 'rgba(235, 70, 70, 0.35)';
        ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = selInfo.valid ? '#7be6ff' : '#ff6666';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 2, ty + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      } else if (selInfo?.isBuildPreview && selInfo.previewItem) {
        ctx.fillStyle = selInfo.valid ? 'rgba(95, 224, 110, 0.3)' : 'rgba(235, 70, 70, 0.35)';
        ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = selInfo.valid ? '#8cff99' : '#ff6666';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 2, ty + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        const ghostIcon = this.atlas.items[selInfo.previewItem];
        if (ghostIcon) {
          ctx.save();
          ctx.globalAlpha = 0.72;
          ctx.drawImage(ghostIcon, tx + 3, ty + 2, 26, 26);
          ctx.restore();
        }
      } else {
        const pulse = 0.7 + Math.sin(this.worldAnimTime * 7) * 0.25;
        ctx.strokeStyle = selInfo?.valid ? `rgba(255, 232, 130, ${pulse})` : `rgba(255, 120, 120, ${pulse})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 1.5, ty + 1.5, TILE_SIZE - 3, TILE_SIZE - 3);
      }
    }

    // Fishing line indicator
    if (this.player.fishingTimer > 0 && this.player.fishingTarget) {
      const fx = (this.player.fishingTarget.tx + 0.5) * TILE_SIZE;
      const fy = (this.player.fishingTarget.ty + 0.5) * TILE_SIZE;
      ctx.strokeStyle = '#e8f5ff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pDrawX, pDrawY - 16);
      ctx.lineTo(fx, fy + Math.sin(this.worldAnimTime * 10) * 2);
      ctx.stroke();
      ctx.fillStyle = '#ff5757';
      ctx.fillRect(fx - 2, fy - 2, 4, 4);
    }

    // Pooled closure-free Y-sorted render queue
    this.renderQueueLen = 0;

    this.chunks.forEachVisibleObject(startTx - 1, endTx + 1, startTy - 1, endTy + 2, (obj) => {
      if (obj.type === 'lilypad') {
        ctx.drawImage(this.atlas.lilypad[Math.abs(obj.variant) % 2], obj.tx * TILE_SIZE, obj.ty * TILE_SIZE);
        return;
      }
      if (obj.type === 'reed') {
        ctx.drawImage(this.atlas.reed, obj.tx * TILE_SIZE, obj.ty * TILE_SIZE);
        return;
      }
      if (obj.type === 'oak_tree' || obj.type === 'pine_tree') {
        // Split tree into trunk/base layer and canopy overhang layer for accurate depth sorting
        this.pushRenderEntry((obj.ty + 0.68) * TILE_SIZE, 'obj', obj);
        this.pushRenderEntry((obj.ty + 0.72) * TILE_SIZE, 'canopy', obj);
        return;
      }
      const baseFootY = (obj.ty + 0.92) * TILE_SIZE;
      const sortY = obj.type === 'wildflower' || obj.type === 'mushroom' || obj.type === 'fiber_tuft' ? baseFootY - 6 : baseFootY;
      this.pushRenderEntry(sortY, 'obj', obj);
    }, true);

    // Village buildings
    for (const b of this.village.buildings) {
      if (b.tx < startTx - 2 || b.tx > endTx + 2 || b.ty < startTy - 2 || b.ty > endTy + 3) continue;
      this.pushRenderEntry((b.ty + 0.92) * TILE_SIZE, 'building', b);
    }

    // Physical graves in Makam Elaria (Y-sorted so trees/NPCs/player layer cleanly around tombstones!)
    if (this.village.cemetery && Array.isArray(this.village.cemetery.graves)) {
      for (const g of this.village.cemetery.graves) {
        if (g.x < camX - 48 || g.x > camX + viewWWorld + 48 || g.y < camY - 48 || g.y > camY + viewHWorld + 48) continue;
        this.pushRenderEntry(g.y + 4, 'grave', g);
      }
    }

    // Autonomous villagers (skip abducted captives)
    for (const v of this.village.villagers) {
      if (this.abductedVillagerIds.has(v.id)) continue;
      if (v.x < camX - 40 || v.x > camX + viewWWorld + 40 || v.y < camY - 40 || v.y > camY + viewHWorld + 40) continue;
      this.pushRenderEntry(v.y + 4, 'villager', v);
    }

    // Elder Rowan
    if (!this.elderDead && !this.demonRealmState.active) {
      this.pushRenderEntry(this.npc.y + 4, 'npc', this.npc);
    }

    // Monsters & Boss
    for (const m of this.monsters) {
      if (m.x < camX - 48 || m.x > camX + viewWWorld + 48 || m.y < camY - 48 || m.y > camY + viewHWorld + 48) continue;
      this.pushRenderEntry(m.y + 3, 'monster', m);
    }

    // The Stalker
    if (this.stalker?.active) {
      const s = this.stalker;
      if (s.x >= camX - 60 && s.x <= camX + viewWWorld + 60 && s.y >= camY - 60 && s.y <= camY + viewHWorld + 60) {
        this.pushRenderEntry(s.y + 4, 'stalker', s);
      }
    }

    // Passive Wildlife
    for (const a of this.animals) {
      if (a.x < camX - 36 || a.x > camX + viewWWorld + 36 || a.y < camY - 36 || a.y > camY + viewHWorld + 36) continue;
      this.pushRenderEntry(a.y + 2, 'animal', a);
    }

    // Player
    this.pushRenderEntry(interpPy + 4, 'player', this.player);

    // Drops (viewport culled!)
    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i];
      if (d.x < camX - 24 || d.x > camX + viewWWorld + 24 || d.y < camY - 24 || d.y > camY + viewHWorld + 24) continue;
      this.pushRenderEntry(d.y + 2, 'drop', d);
    }

    // Imperial Buildings & Structures (Y-sorted cleanly with player, NPCs & objects, zero GC allocations)
    const empStructs = this.ecosystem.empire;
    let impRefCount = 0;
    if (empStructs) {
      for (let li = 0; li < empStructs.locations.length; li++) {
        const loc = empStructs.locations[li];
        const lx = (loc.mapTx + 0.5) * TILE_SIZE;
        const ly = (loc.mapTy + 0.5) * TILE_SIZE;
        const pad = loc.kind === 'capital' ? 420 : 240;
        if (lx < camX - pad || lx > camX + viewWWorld + pad || ly < camY - pad || ly > camY + viewHWorld + pad) continue;
        const layout = getCachedImperialLayout(loc);
        for (let si = 0; si < layout.structures.length; si++) {
          const st = layout.structures[si];
          const sx = lx + st.dx;
          const sy = ly + st.dy;
          if (sx < camX - 120 || sx > camX + viewWWorld + 120 || sy < camY - 60 || sy > camY + viewHWorld + 180) continue;
          let ref = this.impRenderRefs[impRefCount];
          if (!ref) {
            ref = { st, x: sx, y: sy };
            this.impRenderRefs[impRefCount] = ref;
          } else {
            ref.st = st;
            ref.x = sx;
            ref.y = sy;
          }
          impRefCount++;
          const sortY =
            st.kind === 'harbor_pier'
              ? sy - 64
              : st.kind === 'gate_south' || st.kind === 'gate_side'
                ? sy + 28
                : sy;
          this.pushRenderEntry(sortY, 'imperial_struct', ref);
        }
      }
    }

    // Sort active prefix IN-PLACE (true zero allocations!)
    const queueLen = this.renderQueueLen;
    this.sortRenderQueue(queueLen);

    ctx.font = 'bold 7px "Silkscreen", monospace';
    ctx.textAlign = 'center';

    for (let i = 0; i < queueLen; i++) {
      const entry = this.renderQueue[i];
      switch (entry.kind) {
        case 'obj':
          this.drawWorldObject(ctx, entry.ref as WorldObject, campfireFrame, furnaceFrame);
          break;
        case 'canopy':
          this.drawTreeCanopy(ctx, entry.ref as WorldObject);
          break;
        case 'building': {
          const b = entry.ref as VillageBuilding;
          const bx = (b.tx + 0.5) * TILE_SIZE;
          const by = (b.ty + 0.92) * TILE_SIZE;
          drawVillageBuilding(ctx, b.type, b.stage, bx, by, isNight, b.maxHp > 0 ? b.hp / b.maxHp : 1);
          if (this.season === 'Winter' && b.stage >= 3) {
            ctx.fillStyle = 'rgba(240, 248, 255, 0.78)';
            ctx.fillRect(Math.round(bx - 18), Math.round(by - 38), 36, 5);
            ctx.fillStyle = 'rgba(220, 236, 252, 0.65)';
            ctx.fillRect(Math.round(bx - 14), Math.round(by - 41), 28, 3);
          }
          if (b.stage < 4) {
            const pbx = (b.tx + 0.5) * TILE_SIZE;
            const pby = (b.ty - 0.8) * TILE_SIZE;
            ctx.fillStyle = '#24140d';
            ctx.fillRect(Math.round(pbx - 16), Math.round(pby), 32, 4);
            ctx.fillStyle = '#f2c14e';
            ctx.fillRect(Math.round(pbx - 15), Math.round(pby + 1), Math.round(30 * (b.progress / 100)), 2);
          }
          break;
        }
        case 'villager': {
          const v = entry.ref as Villager;
          if (v.marriedToPlayer) break;
          const vx = snapRelX(v.x);
          const vy = snapRelY(v.y);
          drawPlayerSprite(
            ctx,
            vx,
            vy + 6,
            v.dir,
            v.animTime,
            isVillagerActuallyMoving(v),
            v.appearance,
            0,
            'hand',
            1,
            false,
            false,
            false,
            false
          );
          if (v.profession === 'guard') {
            // Crisp steel guard helmet accent
            ctx.fillStyle = '#8b99a3';
            ctx.fillRect(vx - 5, vy - 25, 10, 4);
            ctx.fillStyle = '#d94d48';
            ctx.fillRect(vx - 1, vy - 28, 2, 3);
          }
          if (this.season === 'Winter') {
            // Cozy winter wool scarf accent so villagers visibly bundle up!
            ctx.fillStyle = v.profession === 'guard' ? '#b83c3c' : '#d96b43';
            ctx.fillRect(vx - 5, vy - 12, 10, 3);
            ctx.fillRect(vx + 2, vy - 9, 2, 4);
          }
          const vKneeling = this.isEntityKneeling(v.x, v.y);
          const vAlerting = Boolean(v.surrendered || (v.panicTimer && v.panicTimer > 0) || (v.angryTimer && v.angryTimer > 0) || v.isEvacuating || vKneeling);
          const vdx = v.x - interpPx;
          const vdy = v.y - interpPy;
          const vDistSq = vdx * vdx + vdy * vdy;
          const vNearPlayer = vDistSq < 128 * 128;
          const vInViewport =
            vx >= camX + 20 &&
            vx <= camX + viewWWorld - 20 &&
            vy >= camY + 36 &&
            vy <= camY + viewHWorld - 10;
          if ((vNearPlayer || vAlerting) && vInViewport) {
            const nameColor = v.surrendered
              ? '#ffffff'
              : v.panicTimer && v.panicTimer > 0
                ? '#ff574a'
                : v.profession === 'guard'
                  ? '#ff9d94'
                  : v.angryTimer && v.angryTimer > 0
                    ? '#ff6b6b'
                    : vKneeling
                      ? '#ffe680'
                      : '#e6f5ff';
            const priority = vAlerting ? 0 : v.profession === 'guard' || v.marriedToPlayer ? 1 : 2;
            this.pushOverheadLabelCandidate(
              v,
              v.id,
              v.name,
              nameColor,
              Math.round(vx),
              Math.round(vy) - 34,
              vDistSq,
              priority
            );
          }
          break;
        }
        case 'grave': {
          const gr = entry.ref as GraveRecord;
          drawGraveSprite(ctx, gr, interpPx, interpPy, this.worldAnimTime);
          break;
        }
        case 'npc': {
          const nx = snapRelX(this.npc.x);
          const ny = snapRelY(this.npc.y);
          drawPlayerSprite(
            ctx,
            nx,
            ny + 6,
            this.npc.dir,
            this.npc.animTime,
            Math.hypot(this.npc.targetX - this.npc.x, this.npc.targetY - this.npc.y) > 4,
            { skin: '#e8c49e', hairStyle: 'bob', hairColor: '#cfd6db', shirtColor: '#7a4b75', pantsColor: '#4a3d36' },
            0,
            'hand',
            1,
            false,
            false,
            false,
            false
          );
          const rdx = this.npc.x - interpPx;
          const rdy = this.npc.y - interpPy;
          this.pushOverheadLabelCandidate(
            this.rowanLabelKey,
            'rowan',
            'Rowan',
            '#fff5b8',
            Math.round(nx),
            Math.round(ny) - 34,
            rdx * rdx + rdy * rdy,
            0
          );
          break;
        }
        case 'monster': {
          const m = entry.ref as Monster;
          const isBoss = m.kind === 'ruin_guardian';
          const mx = snapRelX(m.x);
          const my = snapRelY(m.y);
          drawMonsterSprite(ctx, m.kind, mx, my + 4, m.phase, m.hurtTimer > 0, false, this.season);
          if (m.hp < m.maxHp || isBoss) {
            const bw = isBoss ? 40 : 24;
            const by = isBoss ? my - 52 : my - 30;
            ctx.fillStyle = '#24140d';
            ctx.fillRect(mx - bw / 2, by, bw, 4);
            ctx.fillStyle = isBoss ? '#5ce1e6' : '#e84848';
            ctx.fillRect(mx - bw / 2 + 1, by + 1, (bw - 2) * Math.max(0, m.hp / m.maxHp), 2);
          }
          if (m.stunTimer && m.stunTimer > 0) {
            drawStunStars(ctx, mx, my - (isBoss ? 58 : 34), this.worldAnimTime);
          }
          if (this.isEntityKneeling(m.x, m.y)) {
            drawKneelingMarker(ctx, mx, my - (isBoss ? 64 : 40), this.worldAnimTime);
          }
          break;
        }
        case 'stalker': {
          const s = entry.ref as StalkerState;
          const sx = snapRelX(s.x);
          const sy = snapRelY(s.y);
          drawStalkerSprite(ctx, sx, sy + 6, s.phase, s.behavior, s.hurtTimer > 0, false);
          if (s.hp < s.maxHp) {
            ctx.fillStyle = '#14081f';
            ctx.fillRect(sx - 16, sy - 68, 32, 4);
            ctx.fillStyle = '#a86bff';
            ctx.fillRect(sx - 15, sy - 67, 30 * Math.max(0, s.hp / s.maxHp), 2);
          }
          if (s.stunTimer && s.stunTimer > 0) {
            drawStunStars(ctx, sx, sy - 74, this.worldAnimTime);
          }
          break;
        }
        case 'animal': {
          const a = entry.ref as Animal;
          drawAnimalSprite(ctx, a.kind, snapRelX(a.x), snapRelY(a.y) + 4, a.phase, a.hurtTimer > 0, a.color, false, a.state, Boolean(a.isSwimming));
          break;
        }
        case 'player': {
          // Render visible Village Guardians right around player layer depth cleanly
          for (let gi = 0; gi < this.village.guardians.length; gi++) {
            const g = this.village.guardians[gi];
            if (g.x < camX - 56 || g.x > camX + viewWWorld + 56 || g.y < camY - 56 || g.y > camY + viewHWorld + 56) continue;
            drawGuardianSprite(ctx, g, this.worldAnimTime);
          }
          if (this.player.inBoat) {
            drawBoatSprite(ctx, pDrawX, pDrawY + 8, this.player.dir, this.worldAnimTime, false);
          }
          if (this.smokeStealthTimer > 0) {
            ctx.globalAlpha = 0.42;
            ctx.fillStyle = 'rgba(205, 218, 232, 0.35)';
            ctx.beginPath();
            ctx.arc(pDrawX, pDrawY - 10, 16, 0, Math.PI * 2);
            ctx.fill();
          }
          if (this.civilization.imperialHero?.status === 'recognized' && this.civilization.imperialHero.auraEnabled !== false) {
            ctx.save();
            ctx.fillStyle = 'rgba(255, 224, 112, 0.16)';
            ctx.beginPath();
            ctx.arc(pDrawX, pDrawY - 6, 15 + Math.sin(this.worldAnimTime * 3.8) * 1.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          const blink = this.player.invulnTimer > 0 && Math.floor(this.player.invulnTimer * 18) % 2 === 0;
          if (blink) ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.65);
          const swingProg = this.player.swingTimer > 0 ? this.player.swingTimer / this.player.swingDuration : 0;
          if (this.demonEndingState.playerTurnedStatue) {
            drawPlayerStoneStatue(ctx, pDrawX, pDrawY + 4, this.worldAnimTime);
          } else {
            drawPlayerSprite(
              ctx,
              pDrawX,
              pDrawY + (this.player.inBoat ? 2 : 6),
              this.player.dir,
              this.player.animTime,
              this.player.moving && !this.player.inBoat,
              this.player.appearance,
              swingProg,
              this.player.swingKind,
              1,
              this.player.sitting || this.player.inBoat,
              this.player.isSwimming,
              this.player.isDiving,
              false
            );
          }
          ctx.globalAlpha = 1;
          drawInvisibleShieldOnPlayer(
            ctx,
            pDrawX,
            pDrawY,
            this.worldAnimTime,
            (this.civilization.mythicState?.activeShieldTimer ?? 0) > 0,
            this.shieldFlashTimer
          );
          break;
        }
        case 'drop': {
          const d = entry.ref as DroppedItem;
          const dx = snapRelX(d.x);
          const dy = snapRelY(d.y);
          const bob = Math.sin(this.worldAnimTime * 5 + d.id) * 1.5;
          ctx.fillStyle = 'rgba(18, 30, 18, 0.28)';
          ctx.fillRect(dx - 6, dy - 2, 12, 4);
          const icon = this.atlas.items[d.item];
          if (icon) ctx.drawImage(icon, dx - 9, dy - 16 - d.z + bob, 18, 18);
          break;
        }
        case 'imperial_struct': {
          const ir = entry.ref as { st: ImperialStructure; x: number; y: number };
          drawImperialStructure(ctx, ir.st, ir.x, ir.y, this.worldAnimTime, isNight);
          if (
            this.season === 'Winter' &&
            ir.st.kind !== 'harbor_pier' &&
            ir.st.kind !== 'fountain' &&
            ir.st.kind !== 'gate_side'
          ) {
            ctx.fillStyle = 'rgba(238, 246, 255, 0.55)';
            ctx.fillRect(Math.round(ir.x - ir.st.w * 0.36), Math.round(ir.y - ir.st.h - 2), Math.round(ir.st.w * 0.72), 4);
          }
          break;
        }
      }
    }

    // Dynamic Ecosystem layer (zero per-frame array/closure allocations + strict viewport culling)
    const ecoTribes = this.ecosystem.goblinTribes;
    const ecoCaptives = this.ecosystem.captives;
    for (let ti = 0; ti < ecoTribes.length; ti++) {
      const tribe = ecoTribes[ti];
      const tx = (tribe.mapTx + 0.5) * TILE_SIZE;
      const ty = (tribe.mapTy + 0.5) * TILE_SIZE;
      if (tx < camX - 280 || tx > camX + viewWWorld + 280 || ty < camY - 240 || ty > camY + viewHWorld + 240) continue;
      let hasCaptive = false;
      for (let ci = 0; ci < ecoCaptives.length; ci++) {
        const c = ecoCaptives[ci];
        if (!c.rescued && c.tribeId === tribe.id) {
          hasCaptive = true;
          break;
        }
      }
      drawGoblinSettlementProps(ctx, tribe, this.worldAnimTime, isNight, hasCaptive);
    }
    for (let gi = 0; gi < this.activeGoblins.length; gi++) {
      const g = this.activeGoblins[gi];
      if (g.x < camX - 40 || g.x > camX + viewWWorld + 40 || g.y < camY - 40 || g.y > camY + viewHWorld + 40) continue;
      const gx = snapRelX(g.x);
      const gy = snapRelY(g.y);
      drawGoblinSprite(ctx, g.role, gx, gy + 6, g.phase, g.hurtTimer > 0, g.facingLeft, g.disposition, false);
      if (g.hp < g.maxHp) {
        const bx = gx - 10;
        const by = gy - 29;
        ctx.fillStyle = '#1b110d';
        ctx.fillRect(bx, by, 20, 3);
        ctx.fillStyle = g.isRaider ? '#ff574a' : '#7ac756';
        ctx.fillRect(bx + 1, by + 1, Math.max(0, Math.round(18 * (g.hp / g.maxHp))), 1);
      }
      if (g.stunTimer && g.stunTimer > 0) {
        drawStunStars(ctx, gx, gy - 34, this.worldAnimTime);
      }
    }
    // Elf Settlements & Active Elf NPCs (strict viewport culling)
    const elfSettles = this.ecosystem.elfCiv?.settlements ?? [];
    const elfCaps = this.ecosystem.elfCiv?.captives ?? [];
    for (let si = 0; si < elfSettles.length; si++) {
      const s = elfSettles[si];
      const sx = (s.mapTx + 0.5) * TILE_SIZE;
      const sy = (s.mapTy + 0.5) * TILE_SIZE;
      if (sx < camX - 300 || sx > camX + viewWWorld + 300 || sy < camY - 260 || sy > camY + viewHWorld + 260) continue;
      let hasCap = false;
      for (let ci = 0; ci < elfCaps.length; ci++) {
        const c = elfCaps[ci];
        if ((c.status === 'imprisoned' || c.status === 'for_sale') && c.elfSettlementId === s.id) {
          hasCap = true;
          break;
        }
      }
      drawElfSettlementProps(ctx, s, this.worldAnimTime, hasCap);
    }
    for (let ei = 0; ei < this.activeElves.length; ei++) {
      const e = this.activeElves[ei];
      if (e.x < camX - 40 || e.x > camX + viewWWorld + 40 || e.y < camY - 40 || e.y > camY + viewHWorld + 40) continue;
      const ex = snapRelX(e.x);
      const ey = snapRelY(e.y);
      drawElfSprite(ctx, e.faction, e.role, ex, ey + 6, e.phase, e.hurtTimer > 0, e.facingLeft);
      if (e.hp < e.maxHp) {
        ctx.fillStyle = '#140f1c';
        ctx.fillRect(ex - 10, ey - 32, 20, 3);
        ctx.fillStyle = e.isRaider ? '#ff4a6b' : e.isAlliedAid ? '#52d6b6' : '#c75eff';
        ctx.fillRect(ex - 9, ey - 31, Math.max(0, Math.round(18 * (e.hp / e.maxHp))), 1);
      }
      if (e.stunTimer && e.stunTimer > 0) {
        drawStunStars(ctx, ex, ey - 37, this.worldAnimTime);
      }
    }
    const ecoDragons = this.ecosystem.dragons;
    for (let di = 0; di < ecoDragons.length; di++) {
      const d = ecoDragons[di];
      if (d.state === 'dead') continue;
      const dWx = (d.tx + 0.5) * TILE_SIZE;
      const dWy = (d.ty + 0.5) * TILE_SIZE;
      if (dWx < camX - 240 || dWx > camX + viewWWorld + 240 || dWy < camY - 220 || dWy > camY + viewHWorld + 220) continue;
      drawDragonSprite(ctx, d, snapRelX(dWx), snapRelY(dWy), this.worldAnimTime, false);
    }

    // Black Market sites & personal hideout (strict viewport culling)
    const bmRender = this.ecosystem.blackMarket;
    if (bmRender) {
      for (let bi = 0; bi < bmRender.sites.length; bi++) {
        const s = bmRender.sites[bi];
        const bx = (s.mapTx + 0.5) * TILE_SIZE;
        const by = (s.mapTy + 0.5) * TILE_SIZE;
        if (bx < camX - 120 || bx > camX + viewWWorld + 120 || by < camY - 120 || by > camY + viewHWorld + 120) continue;
        drawBlackMarketSiteProps(ctx, s, this.worldAnimTime);
      }
      if (bmRender.network.hideoutLevel > 0) {
        const hx = (bmRender.network.hideoutTx + 0.5) * TILE_SIZE;
        const hy = (bmRender.network.hideoutTy + 0.5) * TILE_SIZE;
        if (hx >= camX - 120 && hx <= camX + viewWWorld + 120 && hy >= camY - 120 && hy <= camY + viewHWorld + 120) {
          drawHideoutProps(ctx, bmRender.network.hideoutTx, bmRender.network.hideoutTy, bmRender.network.hideoutLevel);
        }
      }
    }

    // Imperial Patrols & Traveling Caravans (buildings are Y-sorted cleanly above)
    const empRender = this.ecosystem.empire;
    if (empRender) {
      for (let pi = 0; pi < empRender.patrols.length; pi++) {
        const p = empRender.patrols[pi];
        const px = (p.tx + 0.5) * TILE_SIZE;
        const py = (p.ty + 0.5) * TILE_SIZE;
        if (px < camX - 48 || px > camX + viewWWorld + 48 || py < camY - 48 || py > camY + viewHWorld + 48) continue;
        drawImperialPatrolSprite(ctx, p, this.worldAnimTime);
      }
      for (let ci = 0; ci < empRender.economy.caravans.length; ci++) {
        const c = empRender.economy.caravans[ci];
        const cx = (c.tx + 0.5) * TILE_SIZE;
        const cy = (c.ty + 0.5) * TILE_SIZE;
        if (cx < camX - 64 || cx > camX + viewWWorld + 64 || cy < camY - 64 || cy > camY + viewHWorld + 64) continue;
        drawCaravanSprite(ctx, c, this.worldAnimTime);
      }
    }

    // Active Hunter's Snare Traps & Carcasses (strictly culled)
    for (let ti = 0; ti < this.activeTraps.length; ti++) {
      const tr = this.activeTraps[ti];
      if (tr.x < camX - 24 || tr.x > camX + viewWWorld + 24 || tr.y < camY - 24 || tr.y > camY + viewHWorld + 24) continue;
      ctx.strokeStyle = '#c2935e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(Math.round(tr.x), Math.round(tr.y), 9, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let ci = 0; ci < this.carcasses.length; ci++) {
      const c = this.carcasses[ci];
      if (c.x < camX - 24 || c.x > camX + viewWWorld + 24 || c.y < camY - 24 || c.y > camY + viewHWorld + 24) continue;
      ctx.fillStyle = 'rgba(20, 22, 18, 0.25)';
      ctx.fillRect(Math.round(c.x - 8), Math.round(c.y - 2), 16, 4);
      ctx.fillStyle = '#c7a98a';
      ctx.fillRect(Math.round(c.x - 5), Math.round(c.y - 5), 10, 4);
      ctx.fillStyle = '#f2ede4';
      ctx.fillRect(Math.round(c.x - 3), Math.round(c.y - 4), 6, 2);
    }

    // Living World Settlement NPCs (strict viewport culling + pooled array for zero GC stutter!)
    const wPopDraw = this.ecosystem.livingWorld?.worldPopulation;
    if (wPopDraw && wPopDraw.npcs.length > 0) {
      const visNpcs = this.visNpcsPool;
      visNpcs.length = 0;
      const npcMinX = camX - 48;
      const npcMaxX = camX + viewWWorld + 48;
      const npcMinY = camY - 48;
      const npcMaxY = camY + viewHWorld + 48;
      for (let ni = 0; ni < wPopDraw.npcs.length; ni++) {
        const n = wPopDraw.npcs[ni];
        if (!n.alive) continue;
        if (n.x < npcMinX || n.x > npcMaxX || n.y < npcMinY || n.y > npcMaxY) continue;
        visNpcs.push(n);
      }
      if (visNpcs.length > 1) visNpcs.sort((a, b) => a.y - b.y);
      const isWinNpc = this.season === 'Winter';
      for (let ni = 0; ni < visNpcs.length; ni++) {
        const n = visNpcs[ni];
        const ndx = n.x - this.player.x;
        const ndy = n.y - this.player.y;
        const ndSq = ndx * ndx + ndy * ndy;
        const nearPlayer = ndSq < 118 * 118;
        const distLod: 0 | 1 = ndSq > 90000 ? 1 : 0;
        const snx = snapRelX(n.x);
        const sny = snapRelY(n.y);
        // Always draw sprite without inline label — unified pass renders rock-steady sorted labels above all sprites
        drawSettlementNpcSprite(ctx, n, snx, sny, this.worldAnimTime, isWinNpc, false, distLod, 0, this.season);
        const nInViewport =
          snx >= camX + 20 &&
          snx <= camX + viewWWorld - 20 &&
          sny >= camY + 30 &&
          sny <= camY + viewHWorld - 10;
        if (nearPlayer && distLod === 0 && nInViewport && !(n.speechText && n.speechTimer && n.speechTimer > 0)) {
          const isChild = n.role === 'child' || n.lifeStage === 'child';
          const isAuthority =
            n.role === 'emperor' ||
            n.role === 'monarch' ||
            n.role === 'village_chief' ||
            n.role === 'guard' ||
            n.role === 'soldier';
          const nameColor =
            n.role === 'emperor' || n.role === 'monarch'
              ? '#ffe680'
              : n.role === 'guard' || n.role === 'soldier'
                ? '#ffb3a8'
                : '#f0f8ff';
          this.pushOverheadLabelCandidate(
            n,
            n.id,
            n.name,
            nameColor,
            Math.round(snx),
            Math.round(sny) - (isChild ? 21 : 25),
            ndSq,
            isAuthority ? 1 : 2
          );
        }
      }
    }
    this.renderOverheadLabels(ctx, camX, camY, viewWWorld, viewHWorld);

    // Active True Hero NPC (short-lived child -> adult -> elder cycle)
    const activeHero = this.civilization.npcHero?.active;
    if (
      activeHero &&
      activeHero.x >= camX - 48 &&
      activeHero.x <= camX + viewWWorld + 48 &&
      activeHero.y >= camY - 48 &&
      activeHero.y <= camY + viewHWorld + 48
    ) {
      const hdx = activeHero.x - this.player.x;
      const hdy = activeHero.y - this.player.y;
      drawNpcHeroSprite(ctx, activeHero, snapRelX(activeHero.x), snapRelY(activeHero.y), this.worldAnimTime, hdx * hdx + hdy * hdy < 16900);
    }

    // Outdoor Player Children & Descendants (rendered directly from family registry so culling never skips them!)
    for (let ci = 0; ci < this.family.children.length; ci++) {
      const ch = this.family.children[ci];
      if (ch.alive === false || ch.isInsideHouse) continue;
      const wx = ch.worldX ?? ch.x;
      const wy = ch.worldY ?? ch.y;
      if (
        wx >= camX - 120 &&
        wx <= camX + viewWWorld + 120 &&
        wy >= camY - 120 &&
        wy <= camY + viewHWorld + 120
      ) {
        drawChildSprite(ctx, ch, this.worldAnimTime, snapRelX(wx), snapRelY(wy));
      }
    }

    // Hero NPC Combat Skill VFX (AoE shockwaves, dash trails, barrier pulses, stun bursts)
    for (let vi = 0; vi < this.heroSkillVfx.length; vi++) {
      const vfx = this.heroSkillVfx[vi];
      drawHeroSkillVfx(
        ctx,
        vfx,
        snapRelX(vfx.x),
        snapRelY(vfx.y),
        vfx.toX !== undefined ? snapRelX(vfx.toX) : undefined,
        vfx.toY !== undefined ? snapRelY(vfx.toY) : undefined
      );
    }

    // Friendly Mythic Night Guide (Luminous Stag) & Glowing Sprites/Butterflies
    if (this.luminousStag.active) {
      const nearStag =
        Math.hypot(this.luminousStag.x - this.player.x, this.luminousStag.y - this.player.y) <= 72;
      drawLuminousStagSprite(
        ctx,
        this.luminousStag,
        snapRelX(this.luminousStag.x),
        snapRelY(this.luminousStag.y),
        this.worldAnimTime,
        nearStag
      );
    }
    if (this.whiteMythicCreature.active) {
      const nearWm =
        Math.hypot(this.whiteMythicCreature.x - this.player.x, this.whiteMythicCreature.y - this.player.y) <= 76;
      drawWhiteMythicCreature(
        ctx,
        snapRelX(this.whiteMythicCreature.x),
        snapRelY(this.whiteMythicCreature.y),
        this.worldAnimTime,
        this.whiteMythicCreature.alpha,
        nearWm
      );
    }
    if (this.mountainSage.active) {
      const nearSage =
        Math.hypot(this.mountainSage.x - this.player.x, this.mountainSage.y - this.player.y) <= 78;
      drawMountainSageSprite(
        ctx,
        snapRelX(this.mountainSage.x),
        snapRelY(this.mountainSage.y),
        this.worldAnimTime,
        nearSage
      );
    }
    for (let sdi = 0; sdi < this.shadowDemons.length; sdi++) {
      const sd = this.shadowDemons[sdi];
      drawShadowDemonSprite(ctx, snapRelX(sd.x), snapRelY(sd.y), this.worldAnimTime);
    }
    const ac = this.demonAbductionCutscene;
    if (ac.phase !== 'idle') {
      const dur = ac.phase === 'summoning' ? 1.4 : ac.phase === 'abducting' ? 1.3 : 1.2;
      drawDemonPortalVfx(
        ctx,
        snapRelX(ac.portalX),
        snapRelY(ac.portalY),
        snapRelX(this.player.x),
        snapRelY(this.player.y),
        ac.phase,
        ac.phaseTimer / dur,
        this.worldAnimTime
      );
    }
    if (!this.demonRealmState.active) {
      const ov = this.ogreVillageState;
      const villages = ov.villages && ov.villages.length > 0 ? ov.villages : undefined;
      if (villages) {
        for (let vi = 0; vi < villages.length; vi++) {
          const v = villages[vi];
          if (v.defeated) continue;
          if (
            v.x >= camX - 240 &&
            v.x <= camX + viewWWorld + 240 &&
            v.y >= camY - 220 &&
            v.y <= camY + viewHWorld + 220
          ) {
            drawOgreVillageStructures(ctx, ov, snapRelX, snapRelY, this.worldAnimTime, v);
          }
        }
      } else if (
        ov.x >= camX - 240 &&
        ov.x <= camX + viewWWorld + 240 &&
        ov.y >= camY - 220 &&
        ov.y <= camY + viewHWorld + 220
      ) {
        drawOgreVillageStructures(ctx, ov, snapRelX, snapRelY, this.worldAnimTime);
      }
      for (let oi = 0; oi < this.ogreUnits.length; oi++) {
        const og = this.ogreUnits[oi];
        if (!og.alive) continue;
        if (og.x < camX - 64 || og.x > camX + viewWWorld + 64 || og.y < camY - 64 || og.y > camY + viewHWorld + 64) continue;
        drawOgreUnitSprite(ctx, og, snapRelX(og.x), snapRelY(og.y), this.worldAnimTime);
      }
    }
    if (this.demonRealmState.active && this.demonRealmState.portalReady) {
      drawReturnPortal(
        ctx,
        snapRelX(this.demonRealmState.arenaX),
        snapRelY(this.demonRealmState.arenaY - 64),
        this.worldAnimTime
      );
    }
    if (this.demonGodContractState.bossActive) {
      drawDemonGodBossSprite(
        ctx,
        snapRelX(this.demonGodContractState.bossX),
        snapRelY(this.demonGodContractState.bossY),
        this.demonGodContractState.bossHp,
        this.demonGodContractState.bossMaxHp,
        this.worldAnimTime
      );
    }
    if (this.demonGodContractState.fiveGodsBlessingActive && this.demonGodContractState.bossActive) {
      drawFiveGodsBlessingAura(ctx, snapRelX(this.player.x), snapRelY(this.player.y), this.worldAnimTime);
    }
    for (let rbi = 0; rbi < this.restoreEnergyBlocks.length; rbi++) {
      const blk = this.restoreEnergyBlocks[rbi];
      if (blk.hp <= 0) continue;
      const nearBlk = Math.hypot(blk.x - this.player.x, blk.y - this.player.y) <= 68;
      drawRestoreEnergyBlock(ctx, blk, snapRelX(blk.x), snapRelY(blk.y), this.worldAnimTime, nearBlk);
    }
    if (this.demonEndingCutscene.fires.length > 0) {
      drawAftermathFires(
        ctx,
        this.demonEndingCutscene.fires,
        snapRelX,
        snapRelY,
        this.worldAnimTime
      );
    }
    if (this.ghostDemon && this.ghostDemon.active) {
      const nearGd =
        !this.demonEndingState.endingActive &&
        Math.hypot(this.ghostDemon.x - this.player.x, this.ghostDemon.y - this.player.y) <= 105;
      drawGhostDemonSprite(
        ctx,
        this.ghostDemon,
        snapRelX(this.ghostDemon.x),
        snapRelY(this.ghostDemon.y),
        this.worldAnimTime,
        nearGd
      );
    }
    if (
      this.demonEndingCutscene.phase === 'gods_descending' ||
      this.demonEndingCutscene.phase === 'ghost_execution'
    ) {
      const dur = this.demonEndingCutscene.phase === 'gods_descending' ? 1.8 : 1.25;
      drawFiveGodsDescentEffects(
        ctx,
        snapRelX(this.demonEndingCutscene.targetX),
        snapRelY(this.demonEndingCutscene.targetY),
        this.demonEndingCutscene.phase,
        this.demonEndingCutscene.phaseTimer / dur,
        this.worldAnimTime
      );
    }
    if (this.demonGodContractState.fiveGodsDuelState === 'active') {
      drawDarkSmokeAura(
        ctx,
        this.darkSmokePool,
        snapRelX(this.player.x),
        snapRelY(this.player.y),
        this.worldAnimTime
      );
      drawFiveGodsDuelUnits(
        ctx,
        this.fiveGodsDuelUnits,
        snapRelX,
        snapRelY,
        this.worldAnimTime
      );
    }
    if (this.doomFires.length > 0) {
      drawAftermathFires(ctx, this.doomFires, snapRelX, snapRelY, this.worldAnimTime);
    }
    if (this.contractLaserBeams.length > 0) {
      drawContractLaserBeams(ctx, this.contractLaserBeams, snapRelX, snapRelY);
    }
    for (let bi = 0; bi < this.playerMagicBolts.length; bi++) {
      const b = this.playerMagicBolts[bi];
      ctx.save();
      ctx.fillStyle = b.fromContract ? '#ef4444' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(snapRelX(b.x), snapRelY(b.y), b.fromContract ? 4.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(snapRelX(b.x), snapRelY(b.y), 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (let si = 0; si < this.glowingSprites.length; si++) {
      const sp = this.glowingSprites[si];
      if (!sp.active) continue;
      if (sp.x < camX - 24 || sp.x > camX + viewWWorld + 24 || sp.y < camY - 24 || sp.y > camY + viewHWorld + 24) continue;
      drawGlowingSprite(ctx, sp, snapRelX(sp.x), snapRelY(sp.y), this.worldAnimTime);
    }

    // Ghost Army Summons & Spectral Projectiles
    for (let gi = 0; gi < this.activeGhosts.length; gi++) {
      const g = this.activeGhosts[gi];
      if (g.x < camX - 48 || g.x > camX + viewWWorld + 48 || g.y < camY - 48 || g.y > camY + viewHWorld + 48) continue;
      drawGhostSprite(ctx, g, snapRelX(g.x), snapRelY(g.y), this.worldAnimTime, this.lowFx);
    }
    for (let pi = 0; pi < this.ghostProjectiles.length; pi++) {
      const p = this.ghostProjectiles[pi];
      if (p.x < camX - 24 || p.x > camX + viewWWorld + 24 || p.y < camY - 24 || p.y > camY + viewHWorld + 24) continue;
      const px = snapRelX(p.x);
      const py = snapRelY(p.y);
      ctx.save();
      ctx.fillStyle = p.color;
      if (p.kind === 'arrow') {
        const ang = Math.atan2(p.vy, p.vx);
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.fillRect(-6, -1.5, 12, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(3, -1, 4, 2);
      } else {
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.arc(px, py, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px - 1, py - 1, p.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Living critters (butterflies, dragonflies, glowing firefly varieties, leaves, birds)
    const darkness = this.getNightDarkness();
    const isSummerNight = this.season === 'Summer' && darkness > 0.2;
    for (const c of this.critters) {
      if (c.x < camX - 24 || c.x > camX + viewWWorld + 24 || c.y < camY - 24 || c.y > camY + viewHWorld + 24) continue;
      if (c.kind === 'butterfly' && darkness < 0.45) {
        const perched = (c.perchTimer ?? 0) > 0;
        const flap = perched ? 2 : Math.sin(c.phase) > 0 ? 3 : 1;
        const bob = perched ? 0 : Math.sin(c.phase * 0.4) * 3;
        ctx.fillStyle = c.color;
        ctx.fillRect(Math.round(c.x - flap), Math.round(c.y - 12 + bob), flap, 3);
        ctx.fillRect(Math.round(c.x + 1), Math.round(c.y - 12 + bob), flap, 3);
      } else if (c.kind === 'dragonfly' && darkness < 0.38) {
        const bob = Math.sin(c.phase * 0.25) * 2;
        ctx.fillStyle = c.color;
        ctx.fillRect(Math.round(c.x - 1), Math.round(c.y - 10 + bob), 5, 2);
        ctx.fillStyle = 'rgba(230,255,255,0.75)';
        ctx.fillRect(Math.round(c.x), Math.round(c.y - 12 + bob), 2, 5);
      } else if (c.kind === 'firefly' && (darkness > 0.16 || c.variant === 'magical')) {
        const perched = (c.perchTimer ?? 0) > 0;
        const bob = perched ? 0 : Math.sin(c.phase * 0.55) * 3.5;
        const pulse = 0.42 + Math.sin(c.phase) * 0.45 + (isSummerNight ? 0.15 : 0);
        const halo = c.variant === 'magical' ? 11 : 7;
        ctx.globalAlpha = Math.max(0.1, Math.min(0.9, pulse * 0.45));
        ctx.fillStyle = c.color;
        ctx.fillRect(Math.round(c.x - halo / 2), Math.round(c.y - 10 + bob - halo / 2), halo, halo);
        ctx.globalAlpha = Math.max(0.25, Math.min(1, pulse));
        ctx.fillStyle = '#fffde6';
        ctx.fillRect(Math.round(c.x - 1), Math.round(c.y - 11 + bob), 2, 2);
        ctx.globalAlpha = 1;
      } else if (c.kind === 'leaf') {
        ctx.fillStyle = c.color;
        const sway = Math.sin(c.phase) * 3;
        ctx.fillRect(Math.round(c.x + sway), Math.round(c.y - 10), 3, 2);
      } else if (c.kind === 'bird') {
        drawAnimalSprite(ctx, 'bird', c.x, c.y - 18, c.phase, false, c.color);
      }
    }

    // Particles (pooled + viewport culled!)
    for (let i = 0; i < this.particleCount; i++) {
      const p = this.particlePool[i];
      if (p.x < camX - 8 || p.x > camX + viewWWorld + 8 || p.y < camY - 8 || p.y > camY + viewHWorld + 8) continue;
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), Math.round(p.size), Math.round(p.size));
    }
    ctx.globalAlpha = 1;

    // Floating texts (pooled + viewport culled!)
    if (this.floatingTextCount > 0) {
      ctx.font = 'bold 9px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i < this.floatingTextCount; i++) {
        const ft = this.floatingTextPool[i];
        if (ft.x < camX - 80 || ft.x > camX + viewWWorld + 80 || ft.y < camY - 40 || ft.y > camY + viewHWorld + 40) continue;
        ctx.globalAlpha = Math.max(0, 1 - Math.pow(ft.life / ft.maxLife, 1.8));
        ctx.fillStyle = '#1b110a';
        ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      }
      ctx.globalAlpha = 1;
    }

    // Subtle pulsing target lock reticle under the active melee attack target
    if (this.mode === 'PLAYING' && !this.activeInteriorId && this.currentAttackTarget) {
      const at = this.currentAttackTarget;
      const pulse = 1 + Math.sin(this.worldAnimTime * 9) * 0.12;
      const rx = Math.round(at.x);
      const ry = Math.round(at.y + 4);
      const rw = (at.kind === 'dragon' ? 28 : at.kind === 'stalker' ? 16 : 12) * pulse;
      const rh = (at.kind === 'dragon' ? 14 : 6) * pulse;
      ctx.save();
      ctx.strokeStyle = at.isHostile ? '#ff594d' : '#ffcf6e';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(rx, ry, rw, rh, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = at.isHostile ? 'rgba(255, 72, 60, 0.2)' : 'rgba(255, 207, 110, 0.18)';
      ctx.fill();
      ctx.restore();
    }

    // Collision & Interaction Debug Overlay (toggleable from Pause menu, OFF by default)
    if (this.debugColliders) {
      ctx.save();
      ctx.lineWidth = 1;
      this.chunks.forEachVisibleObject(startTx - 1, endTx + 1, startTy - 1, endTy + 2, (obj) => {
        const box = getObjectCollider(obj);
        if (!box) return;
        ctx.fillStyle = 'rgba(255, 68, 68, 0.24)';
        ctx.strokeStyle = 'rgba(255, 110, 110, 0.85)';
        ctx.fillRect(box.left, box.top, box.right - box.left, box.bottom - box.top);
        ctx.strokeRect(box.left, box.top, box.right - box.left, box.bottom - box.top);
      });
      const pBox = getPlayerCollider(interpPx, interpPy);
      ctx.fillStyle = 'rgba(72, 235, 120, 0.35)';
      ctx.strokeStyle = '#6bff97';
      ctx.fillRect(pBox.left, pBox.top, pBox.right - pBox.left, pBox.bottom - pBox.top);
      ctx.strokeRect(pBox.left, pBox.top, pBox.right - pBox.left, pBox.bottom - pBox.top);

      ctx.strokeStyle = 'rgba(110, 225, 255, 0.55)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(interpPx, interpPy, 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (this.currentTarget) {
        const tx = (this.currentTarget.tx + 0.5) * TILE_SIZE;
        const ty = (this.currentTarget.ty + 0.5) * TILE_SIZE;
        ctx.fillStyle = '#ffe866';
        ctx.beginPath();
        ctx.arc(tx, ty, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Directed white-gold blessing beam anchored strictly to the blessed Hero house
    if (this.divineBeam?.active) {
      drawDivineBeamVfx(ctx, this.divineBeam, this.divineBeam.targetX, this.divineBeam.targetY, this.worldAnimTime);
    }

    // Manifested colossal dragon-sized humanoid Divine Boss & attack telegraphs
    const divBoss = this.civilization.divineEntity;
    if (divBoss && divBoss.manifested) {
      if (divBoss.bossTelegraphTimer > 0 && divBoss.bossTelegraphType === 'lance') {
        const pulse = 0.4 + Math.sin(this.worldAnimTime * 22) * 0.25;
        ctx.save();
        ctx.strokeStyle = `rgba(255, 250, 190, ${pulse})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(divBoss.bossTelegraphX, divBoss.bossTelegraphY, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(255, 240, 140, ${pulse * 0.28})`;
        ctx.beginPath();
        ctx.arc(divBoss.bossTelegraphX, divBoss.bossTelegraphY, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (this.divineShockwaveVfx) {
        const sv = this.divineShockwaveVfx;
        const a = Math.max(0, sv.life / sv.maxLife);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 232, 130, ${a * 0.85})`;
        ctx.lineWidth = 4 * a + 1;
        ctx.beginPath();
        ctx.arc(sv.x, sv.y, sv.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      drawDivineBossSprite(ctx, divBoss, divBoss.bossX, divBoss.bossY, this.worldAnimTime);
    }

    // Small/mini nameless player statue + flower wreaths (NO text/name label!)
    const miniMon = this.civilization.miniMonument;
    if (miniMon && miniMon.placed && miniMon.x >= camX - 48 && miniMon.x <= camX + viewWWorld + 48 && miniMon.y >= camY - 48 && miniMon.y <= camY + viewHWorld + 48) {
      drawMiniPlayerStatue(ctx, snapRelX(miniMon.x), snapRelY(miniMon.y), this.worldAnimTime, miniMon.hasWreaths);
    }

    // 5 Secret Gods silhouettes & condemnation energy lightning bolts
    const fgDraw = this.civilization.fiveGods;
    if (fgDraw && fgDraw.condemnationActive) {
      for (let gi = 0; gi < fgDraw.gods.length; gi++) {
        const g = fgDraw.gods[gi];
        drawFiveGodEntity(ctx, g, snapRelX(g.x), snapRelY(g.y), this.worldAnimTime);
      }
    }
    if (this.fiveGodLightningBolts.length > 0) {
      ctx.save();
      for (let bi = 0; bi < this.fiveGodLightningBolts.length; bi++) {
        const bolt = this.fiveGodLightningBolts[bi];
        const alpha = Math.max(0, bolt.life / bolt.maxLife);
        const bx = snapRelX(bolt.x);
        const by = snapRelY(bolt.y);
        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = bolt.color;
        ctx.lineWidth = 3 * alpha + 1;
        ctx.beginPath();
        ctx.moveTo(bx + (bi % 2 === 0 ? -12 : 12), by - 190);
        ctx.lineTo(bx + 6, by - 120);
        ctx.lineTo(bx - 7, by - 60);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx, by, 14 * alpha + 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Active Royal Guard allies (golden-armored escorts/attackers)
    for (const rg of this.royalGuardUnits) {
      const gx = Math.round(rg.x);
      const gy = Math.round(rg.y);
      drawPlayerSprite(
        ctx,
        gx,
        gy + 6,
        rg.dir,
        rg.anim,
        Boolean(rg.moving),
        { skin: '#f0caa6', hairStyle: 'short', hairColor: '#3a2b1f', shirtColor: '#b91c1c', pantsColor: '#374151' },
        0,
        'sword',
        1,
        false,
        false,
        false,
        false
      );
      ctx.save();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(gx - 5, gy - 25, 10, 4);
      ctx.fillRect(gx - 2, gy - 29, 4, 4);
      ctx.font = 'bold 6px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.fillText('PENGAWAL', gx, gy - 33);
      ctx.restore();
    }

    ctx.restore();

    // Subtle seasonal atmosphere tint & object-pooled ambient particles (calm on eyes, zero per-frame allocations)
    const sDt =
      this.lastSeasonalParticleTime < 0
        ? 0.016
        : Math.max(0, Math.min(0.08, this.worldAnimTime - this.lastSeasonalParticleTime));
    this.lastSeasonalParticleTime = this.worldAnimTime;
    const vw = Math.max(1, this.viewWidth);
    const vh = Math.max(1, this.viewHeight);
    const pool = this.seasonalParticlePool;

    if (this.season === 'Spring') {
      ctx.fillStyle = 'rgba(255, 246, 224, 0.035)';
      ctx.fillRect(0, 0, vw, vh);
      if (!this.lowFx) {
        for (let i = 0; i < 14; i++) {
          const p = pool[i];
          p.u = (p.u + (p.vu * 0.72 + Math.sin(this.worldAnimTime * 1.1 + p.phase) * 0.008) * sDt + 1) % 1;
          p.v = (p.v + p.vv * 0.65 * sDt) % 1;
          const px = p.u * vw;
          const py = p.v * vh;
          const ang = Math.sin(this.worldAnimTime * 1.8 + p.phase) * 0.9;
          ctx.fillStyle = p.tone === 0 ? 'rgba(244, 198, 210, 0.72)' : p.tone === 1 ? 'rgba(250, 236, 230, 0.68)' : 'rgba(232, 184, 198, 0.66)';
          ctx.beginPath();
          ctx.ellipse(px, py, p.size * 1.25, p.size * 0.65, ang, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (this.season === 'Summer') {
      ctx.fillStyle = 'rgba(255, 224, 152, 0.035)';
      ctx.fillRect(0, 0, vw, vh);
    } else if (this.season === 'Autumn') {
      ctx.fillStyle = 'rgba(202, 132, 66, 0.075)';
      ctx.fillRect(0, 0, vw, vh);
      if (!this.lowFx) {
        for (let i = 0; i < 16; i++) {
          const p = pool[i];
          p.u = (p.u + (p.vu + Math.sin(this.worldAnimTime * 1.6 + p.phase) * 0.012) * sDt + 1) % 1;
          p.v = (p.v + p.vv * 0.82 * sDt) % 1;
          const px = p.u * vw;
          const py = p.v * vh;
          const ang = this.worldAnimTime * 0.85 + p.phase;
          ctx.fillStyle = p.tone === 0 ? 'rgba(204, 98, 52, 0.78)' : p.tone === 1 ? 'rgba(218, 156, 62, 0.78)' : 'rgba(168, 86, 48, 0.76)';
          ctx.beginPath();
          ctx.ellipse(px, py, p.size * 1.45, p.size * 0.62, ang, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (this.season === 'Winter') {
      // Calm slate-blue tint (never blinding white)
      ctx.fillStyle = 'rgba(128, 162, 196, 0.11)';
      ctx.fillRect(0, 0, vw, vh);
      if (this.weather !== 'snow') {
        const sc = this.lowFx ? 16 : 36;
        ctx.fillStyle = 'rgba(224, 236, 246, 0.62)';
        ctx.beginPath();
        for (let i = 0; i < sc; i++) {
          const p = pool[i];
          p.u = (p.u + (p.vu * 0.48 + Math.sin(this.worldAnimTime * 0.9 + p.phase) * 0.006) * sDt + 1) % 1;
          p.v = (p.v + p.vv * 0.9 * sDt) % 1;
          const sx = p.u * vw;
          const sy = p.v * vh;
          const r = p.tone === 0 ? p.size * 0.85 : p.size * 0.62;
          ctx.moveTo(sx + r, sy);
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    }

    // Weather Overlays (rain, storm, fog, snow, cloudy)
    this.renderWeatherOverlay(ctx);

    this.renderDayNightLighting(darkness, camX, camY, pDrawX, pDrawY);

    if (this.lightningFlash > 0) {
      ctx.fillStyle = `rgba(240, 248, 255, ${this.lightningFlash * 0.5})`;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    }

    if (this.sleepFade > 0) {
      ctx.fillStyle = `rgba(12, 16, 26, ${Math.min(1, this.sleepFade)})`;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    }
    this.renderPrisonTransitionBars(ctx);
    this.renderCoupAnimation(ctx);
  }

  private renderPrisonTransitionBars(ctx: CanvasRenderingContext2D): void {
    if (this.prisonAnimTimer <= 0 || this.prisonAnimMode === 'none') return;
    const t = 1 - Math.max(0, Math.min(1, this.prisonAnimTimer / this.prisonAnimDuration));
    // Closing bars drop down 0 -> 1 -> hold; opening bars slide up 1 -> 0
    const cover = this.prisonAnimMode === 'enter'
      ? Math.min(1, t * 1.6)
      : Math.max(0, 1 - t * 1.35);
    const h = Math.floor(this.viewHeight * cover);
    ctx.save();
    ctx.fillStyle = `rgba(10, 14, 20, ${0.55 * cover})`;
    ctx.fillRect(0, 0, this.viewWidth, h);
    ctx.fillStyle = '#2c3642';
    const gap = Math.max(28, Math.floor(this.viewWidth / 12));
    for (let x = gap / 2; x < this.viewWidth; x += gap) {
      ctx.fillRect(Math.floor(x), 0, 8, h);
      ctx.fillStyle = '#4f5e6e';
      ctx.fillRect(Math.floor(x) + 1, 0, 2, h);
      ctx.fillStyle = '#2c3642';
    }
    if (h > 40) {
      ctx.fillRect(0, Math.floor(h * 0.35), this.viewWidth, 8);
      ctx.fillRect(0, Math.floor(h * 0.72), this.viewWidth, 8);
    }
    ctx.restore();
  }

  private renderWeatherOverlay(ctx: CanvasRenderingContext2D): void {
    const w = this.viewWidth;
    const h = this.viewHeight;
    if (this.weather === 'cloudy') {
      ctx.fillStyle = 'rgba(60, 74, 88, 0.1)';
      ctx.fillRect(0, 0, w, h);
    } else if (this.weather === 'fog') {
      ctx.fillStyle = 'rgba(210, 224, 232, 0.24)';
      ctx.fillRect(0, 0, w, h);
    } else if (this.weather === 'rain' || this.weather === 'storm') {
      ctx.fillStyle = this.weather === 'storm' ? 'rgba(22, 34, 54, 0.26)' : 'rgba(38, 58, 80, 0.14)';
      ctx.fillRect(0, 0, w, h);
      const count = this.lowFx ? (this.weather === 'storm' ? 40 : 24) : this.weather === 'storm' ? 95 : 58;
      ctx.strokeStyle = 'rgba(190, 225, 255, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const px = ((i * 97 + this.worldAnimTime * 220) % (w + 60)) - 30;
        const py = ((i * 173 + this.worldAnimTime * 540) % (h + 40)) - 20;
        ctx.moveTo(px, py);
        ctx.lineTo(px - 6, py + 16);
      }
      ctx.stroke();
      if (!this.lowFx) {
        const rippleCount = this.weather === 'storm' ? 14 : 8;
        ctx.strokeStyle = 'rgba(170, 210, 240, 0.22)';
        ctx.lineWidth = 1;
        for (let r = 0; r < rippleCount; r++) {
          const rx = ((r * 137 + 41) % Math.max(1, w - 40)) + 20;
          const ry = ((r * 211 + 73) % Math.max(1, h - 40)) + 20;
          const phase = (this.worldAnimTime * 1.4 + r * 0.37) % 1;
          const rad = 3 + phase * 10;
          ctx.beginPath();
          ctx.ellipse(rx, ry, rad, rad * 0.45, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    } else if (this.weather === 'snow') {
      ctx.fillStyle = 'rgba(222, 234, 244, 0.64)';
      const snowCount = this.lowFx ? 22 : 40;
      const pool = this.seasonalParticlePool;
      const sw = Math.max(1, w);
      const sh = Math.max(1, h);
      const wDt = 0.016;
      ctx.beginPath();
      for (let i = 0; i < snowCount; i++) {
        const p = pool[i];
        p.u = (p.u + (p.vu * 0.62 + Math.sin(this.worldAnimTime * 1.1 + p.phase) * 0.008) * wDt + 1) % 1;
        p.v = (p.v + p.vv * 1.35 * wDt) % 1;
        const sx = p.u * sw;
        const sy = p.v * sh;
        const r = p.tone === 0 ? p.size * 0.95 : p.size * 0.68;
        ctx.moveTo(sx + r, sy);
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    if (this.demonEndingState.worldDestroyed) {
      drawWorldDestroyedOverlay(ctx, w, h, this.worldAnimTime);
    }
    if (
      this.demonGodContractState.fiveGodsDuelState === 'doom_cutscene' ||
      this.demonGodContractState.fiveGodsDuelState === 'doom_ended'
    ) {
      const dp =
        this.demonGodContractState.fiveGodsDuelState === 'doom_ended'
          ? 1
          : Math.min(1, this.doomCutsceneTimer / 4.5);
      drawDoomApocalypseOverlay(ctx, w, h, dp, this.worldAnimTime);
    }
    if (this.demonEndingCutscene.flashAlpha > 0.005) {
      drawWhiteFlashOverlay(ctx, w, h, this.demonEndingCutscene.flashAlpha);
    }
    if (this.demonRealmState.phase === 'consumed_by_smoke') {
      drawDemonConsumeCutscene(
        ctx,
        w,
        h,
        w * 0.5,
        h * 0.52,
        Math.min(1, this.demonRealmState.consumeTimer / 3.2),
        this.worldAnimTime
      );
    }
    if (this.ogreVillageState.cauldronCutscene.active) {
      drawCauldronCookingCutscene(
        ctx,
        w,
        h,
        Math.min(1, this.ogreVillageState.cauldronCutscene.timer / CAULDRON_CUTSCENE_DURATION),
        this.worldAnimTime
      );
    }
  }

  private drawTreeCanopy(ctx: CanvasRenderingContext2D, obj: WorldObject): void {
    const shakeX = obj.shakeTimer > 0 ? Math.sin(obj.shakeTimer * 65) * 2.5 : 0;
    const baseX = obj.tx * TILE_SIZE + shakeX;
    const baseY = obj.ty * TILE_SIZE;
    const v = Math.abs(Math.floor(obj.variant || 0));
    const cx = (obj.tx + 0.5) * TILE_SIZE;
    const behindCanopy = this.player.y < baseY + 18 && Math.abs(this.player.x - cx) < 30 && this.player.y > baseY - 46;
    const windSway = Math.sin(this.worldAnimTime * 1.8 + obj.tx * 0.7 + obj.ty * 0.4) * 1.1;
    const drawX = Math.round(baseX + windSway);

    if (behindCanopy) {
      ctx.save();
      ctx.globalAlpha = 0.52;
    }

    if (obj.type === 'oak_tree') {
      const seasonOaks = this.atlas.seasonalOakTree?.[this.season] ?? this.atlas.oakTree;
      const useVariant = obj.variant === 2 && !obj.hasFruit ? 0 : v % seasonOaks.length;
      const img = seasonOaks[useVariant];
      ctx.drawImage(img, 0, 0, 64, 46, drawX - 16, Math.round(baseY - 40), 64, 46);
    } else if (obj.type === 'pine_tree') {
      const pines = this.season === 'Winter' && this.atlas.winterPineTree ? this.atlas.winterPineTree : this.atlas.pineTree;
      const img = pines[v % pines.length];
      ctx.drawImage(img, 0, 0, 56, 54, drawX - 12, Math.round(baseY - 44), 56, 54);
    }

    if (behindCanopy) ctx.restore();
  }

  private drawWorldObject(ctx: CanvasRenderingContext2D, obj: WorldObject, campfireFrame: number, furnaceFrame: number): void {
    const shakeX = obj.shakeTimer > 0 ? Math.sin(obj.shakeTimer * 65) * 2.5 : 0;
    const baseX = obj.tx * TILE_SIZE + shakeX;
    const baseY = obj.ty * TILE_SIZE;
    const v = Math.abs(Math.floor(obj.variant || 0));

    const windSway =
      obj.type === 'fiber_tuft' || obj.type === 'wildflower'
        ? Math.sin(this.worldAnimTime * 1.8 + obj.tx * 0.7 + obj.ty * 0.4) * 1.5
        : 0;
    const drawX = Math.round(baseX + windSway);

    switch (obj.type) {
      case 'oak_tree': {
        // Trunk & ground shadow layer only (canopy drawn in separate Y-sorted pass)
        const seasonOaks = this.atlas.seasonalOakTree?.[this.season] ?? this.atlas.oakTree;
        const useVariant = obj.variant === 2 && !obj.hasFruit ? 0 : v % seasonOaks.length;
        const img = seasonOaks[useVariant];
        ctx.drawImage(img, 0, 46, 64, 26, Math.round(baseX) - 16, Math.round(baseY + 6), 64, 26);
        break;
      }
      case 'pine_tree': {
        // Trunk & ground shadow layer only (foliage drawn in separate Y-sorted pass)
        const pines = this.season === 'Winter' && this.atlas.winterPineTree ? this.atlas.winterPineTree : this.atlas.pineTree;
        const img = pines[v % pines.length];
        ctx.drawImage(img, 0, 54, 56, 22, Math.round(baseX) - 12, Math.round(baseY + 10), 56, 22);
        break;
      }
      case 'rock':
        ctx.drawImage(this.atlas.rock[v % this.atlas.rock.length], Math.round(baseX), Math.round(baseY));
        break;
      case 'ore_rock':
        ctx.drawImage(this.atlas.oreRock[v % this.atlas.oreRock.length], Math.round(baseX), Math.round(baseY));
        break;
      case 'iron_rock':
        ctx.drawImage(this.atlas.ironRock[v % this.atlas.ironRock.length], Math.round(baseX), Math.round(baseY));
        break;
      case 'coal_rock':
        ctx.drawImage(this.atlas.coalRock[v % this.atlas.coalRock.length], Math.round(baseX), Math.round(baseY));
        break;
      case 'berry_bush':
        ctx.drawImage(obj.hasFruit ? this.atlas.berryBushFull : this.atlas.berryBushEmpty, Math.round(baseX), Math.round(baseY));
        break;
      case 'fiber_tuft':
        ctx.drawImage(this.atlas.fiberTuft[v % this.atlas.fiberTuft.length], drawX, Math.round(baseY));
        break;
      case 'wildflower':
        ctx.drawImage(this.atlas.wildflower[v % this.atlas.wildflower.length], drawX, Math.round(baseY));
        break;
      case 'mushroom':
        ctx.drawImage(this.atlas.mushroom[v % this.atlas.mushroom.length], Math.round(baseX), Math.round(baseY));
        break;
      case 'log':
        ctx.drawImage(this.atlas.log, Math.round(baseX), Math.round(baseY));
        break;
      case 'campfire':
        ctx.drawImage((obj.fuel ?? 0) > 0 ? this.atlas.campfireFrames[campfireFrame % 3] : this.atlas.campfireOut, Math.round(baseX), Math.round(baseY));
        break;
      case 'large_bonfire':
        ctx.drawImage((obj.fuel ?? 0) > 0 ? this.atlas.bonfireFrames[campfireFrame % 3] : this.atlas.bonfireOut, Math.round(baseX - 6), Math.round(baseY - 10));
        break;
      case 'torch':
        ctx.drawImage(this.atlas.torchFrames[furnaceFrame % 2], Math.round(baseX), Math.round(baseY - 6));
        break;
      case 'furnace':
        ctx.drawImage(this.atlas.furnaceFrames[furnaceFrame % 2], Math.round(baseX), Math.round(baseY));
        break;
      case 'workbench':
        ctx.drawImage(this.atlas.workbench, Math.round(baseX), Math.round(baseY));
        break;
      case 'cooking_station':
        ctx.drawImage(this.atlas.cookingStation, Math.round(baseX), Math.round(baseY));
        break;
      case 'wooden_house':
      case 'stone_house':
      case 'abandoned_house': {
        const hx = Math.round(baseX - 16);
        const hy = Math.round(baseY - 36);
        const img =
          obj.type === 'wooden_house'
            ? this.atlas.woodenHouse
            : obj.type === 'stone_house'
              ? this.atlas.stoneHouse
              : this.atlas.abandonedHouse;
        ctx.drawImage(img, hx, hy);
        if (this.season === 'Winter') {
          const isAbandoned = obj.type === 'abandoned_house';
          ctx.strokeStyle = 'rgba(218, 232, 244, 0.9)';
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(hx + (isAbandoned ? 5 : 4), hy + 30);
          ctx.lineTo(hx + (isAbandoned ? 31 : 32), hy + (isAbandoned ? 6.5 : 4.5));
          ctx.lineTo(hx + (isAbandoned ? 59 : 60), hy + 30);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(238, 245, 250, 0.65)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(hx + 7, hy + 28.5);
          ctx.lineTo(hx + (isAbandoned ? 31 : 32), hy + (isAbandoned ? 6.2 : 4.2));
          ctx.stroke();
        } else if (this.season === 'Autumn') {
          ctx.fillStyle = '#c87236';
          ctx.beginPath();
          ctx.ellipse(hx + 11, hy + 59, 2.4, 1.3, 0.3, 0, Math.PI * 2);
          ctx.ellipse(hx + 52, hy + 58, 2.2, 1.2, -0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#d99a44';
          ctx.beginPath();
          ctx.ellipse(hx + 16, hy + 60, 1.8, 1.0, -0.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (this.season === 'Spring') {
          ctx.fillStyle = '#e8b6c2';
          ctx.beginPath();
          ctx.arc(hx + 10, hy + 58, 1.6, 0, Math.PI * 2);
          ctx.arc(hx + 53, hy + 58.5, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'livestock_barn':
        drawLivestockBarnExterior(ctx, baseX, baseY, this.worldAnimTime, this.season);
        break;
      case 'wooden_fence':
        ctx.drawImage(this.atlas.woodenFence, Math.round(baseX), Math.round(baseY));
        break;
      case 'wooden_wall':
        ctx.drawImage(this.atlas.woodenWall, Math.round(baseX), Math.round(baseY - 2));
        break;
      case 'stone_wall':
        ctx.drawImage(this.atlas.stoneWall, Math.round(baseX), Math.round(baseY));
        break;
      case 'wooden_gate':
        ctx.drawImage(obj.isOpen ? this.atlas.woodenGateOpen : this.atlas.woodenGateClosed, Math.round(baseX), Math.round(baseY));
        break;
      case 'stone_gate':
        ctx.drawImage(obj.isOpen ? this.atlas.stoneGateOpen : this.atlas.stoneGateClosed, Math.round(baseX), Math.round(baseY));
        break;
      case 'watchtower':
        ctx.drawImage(this.atlas.watchtower, Math.round(baseX - 12), Math.round(baseY - 44));
        break;
      case 'defensive_spikes':
        ctx.drawImage(this.atlas.defensiveSpikes, Math.round(baseX), Math.round(baseY));
        break;
      case 'bench':
        ctx.drawImage(this.atlas.bench, Math.round(baseX), Math.round(baseY));
        break;
      case 'lamp':
        ctx.drawImage(this.atlas.lamp, Math.round(baseX), Math.round(baseY - 12));
        break;
      case 'chest':
        ctx.drawImage(this.atlas.chest, Math.round(baseX), Math.round(baseY));
        break;
      case 'treasure_chest':
        ctx.drawImage(obj.opened ? this.atlas.treasureOpen : this.atlas.treasureClosed, Math.round(baseX), Math.round(baseY));
        break;
      case 'ruin_pillar':
        ctx.drawImage(this.atlas.ruinPillar, Math.round(baseX - 2), Math.round(baseY - 16));
        break;
      case 'shrine':
        ctx.drawImage(this.atlas.shrine, Math.round(baseX - 6), Math.round(baseY - 18));
        break;
      case 'signpost':
        ctx.drawImage(this.atlas.signpost, Math.round(baseX), Math.round(baseY));
        break;
    }
    if ((obj.burningTimer ?? 0) > 0) {
      const fPulse = 0.75 + Math.sin(this.worldAnimTime * 16 + obj.tx * 2 + obj.ty) * 0.25;
      ctx.save();
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = `rgba(255, 110, 20, ${0.42 * fPulse})`;
      ctx.beginPath();
      ctx.arc(baseX + 16, baseY + 6, 18 * fPulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff6b1a';
      ctx.fillRect(Math.round(baseX + 6), Math.round(baseY - 10 * fPulse), 7, Math.round(14 * fPulse));
      ctx.fillRect(Math.round(baseX + 18), Math.round(baseY - 14 * fPulse), 8, Math.round(18 * fPulse));
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(Math.round(baseX + 11), Math.round(baseY - 6 * fPulse), 5, Math.round(9 * fPulse));
      ctx.fillRect(Math.round(baseX + 20), Math.round(baseY - 9 * fPulse), 5, Math.round(11 * fPulse));
      ctx.restore();
    }
    if (
      (obj.type === 'wooden_house' || obj.type === 'stone_house' || obj.type === 'abandoned_house' || obj.type === 'livestock_barn' || obj.type === 'watchtower') &&
      obj.hp < obj.maxHp
    ) {
      const pct = Math.max(0, Math.min(1, obj.hp / Math.max(1, obj.maxHp)));
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(Math.round(baseX - 2), Math.round(baseY - 40), 36, 4);
      ctx.fillStyle = pct > 0.45 ? '#f59e0b' : '#ef4444';
      ctx.fillRect(Math.round(baseX - 1), Math.round(baseY - 39), Math.round(34 * pct), 2);
    }
  }

  private renderDayNightLighting(
    darkness: number,
    camX: number,
    camY: number,
    playerX = this.player.x,
    playerY = this.player.y
  ): void {
    const h = (this.minute % 1440) / 60;
    if (h >= 16.5 && h < 19.2) {
      const t = 1 - Math.abs(h - 17.85) / 1.35;
      this.ctx.fillStyle = `rgba(245, 138, 66, ${t * 0.16})`;
      this.ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    } else if (h >= 5.0 && h < 7.2) {
      const t = 1 - Math.abs(h - 6.1) / 1.1;
      this.ctx.fillStyle = `rgba(255, 198, 128, ${t * 0.12})`;
      this.ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    }

    if (darkness <= 0.01) return;
    const lw = this.lightCanvas.width;
    const lh = this.lightCanvas.height;
    const lctx = this.lightCtx;
    lctx.clearRect(0, 0, lw, lh);
    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = `rgba(10, 15, 36, ${darkness})`;
    lctx.fillRect(0, 0, lw, lh);
    lctx.globalCompositeOperation = 'destination-out';
    const scaleX = lw / this.viewWidth;
    const scaleY = lh / this.viewHeight;
    const mask = this.chunks.lightMask;

    // Fast sprite stamping — zero createRadialGradient calls per frame!
    const punch = (wx: number, wy: number, radiusPx: number, alpha = 1) => {
      const sx = (wx - camX) * this.pixelScale * scaleX;
      const sy = (wy - camY) * this.pixelScale * scaleY;
      const r = radiusPx * this.pixelScale * scaleX;
      if (sx + r < 0 || sx - r > lw || sy + r < 0 || sy - r > lh) return;
      lctx.globalAlpha = alpha;
      lctx.drawImage(mask, sx - r, sy - r, r * 2, r * 2);
    };

    punch(playerX, playerY - 10, this.player.lookoutActive ? 105 : 74, 0.88);
    if (this.luminousStag.active && this.luminousStag.alpha > 0.08) {
      punch(this.luminousStag.x, this.luminousStag.y - 8, 92, this.luminousStag.alpha * 0.9);
    }
    for (let si = 0; si < this.glowingSprites.length; si++) {
      const sp = this.glowingSprites[si];
      if (sp.active && sp.alpha > 0.1) punch(sp.x, sp.y, 34, sp.alpha * 0.65);
    }
    const litHero = this.civilization.npcHero?.active;
    if (litHero && litHero.stage !== 'elder') {
      punch(litHero.x, litHero.y - 6, litHero.stage === 'adult' ? 76 : 48, 0.78);
    }
    const flicker = this.lowFx ? 0 : Math.sin(this.worldAnimTime * 9.5) * 4;
    const viewWWorld = this.viewWidth / this.pixelScale;
    const viewHWorld = this.viewHeight / this.pixelScale;
    this.chunks.forEachNearbyLight(
      camX + viewWWorld * 0.5,
      camY + viewHWorld * 0.5,
      Math.max(viewWWorld, viewHWorld) * 0.75 + 220,
      (obj) => {
        if (obj.type === 'campfire' && (obj.fuel ?? 0) > 0) punch((obj.tx + 0.5) * TILE_SIZE, (obj.ty + 0.45) * TILE_SIZE, 134 + flicker, 1);
        else if (obj.type === 'large_bonfire' && (obj.fuel ?? 0) > 0) punch((obj.tx + 0.5) * TILE_SIZE, (obj.ty + 0.45) * TILE_SIZE, 224 + flicker, 1);
        else if (obj.type === 'torch') punch((obj.tx + 0.5) * TILE_SIZE, (obj.ty + 0.45) * TILE_SIZE, 96 + flicker, 0.95);
        else if (obj.type === 'furnace') punch((obj.tx + 0.5) * TILE_SIZE, (obj.ty + 0.45) * TILE_SIZE, 118 + flicker, 1);
        else if (obj.type === 'lamp' || obj.type === 'wooden_house' || obj.type === 'stone_house') punch((obj.tx + 0.5) * TILE_SIZE, (obj.ty + 0.35) * TILE_SIZE, 130, 1);
        else if ((obj.burningTimer ?? 0) > 0) punch((obj.tx + 0.5) * TILE_SIZE, (obj.ty + 0.35) * TILE_SIZE, 155 + flicker, 1);
        else if (obj.type === 'shrine') punch((obj.tx + 0.5) * TILE_SIZE, (obj.ty + 0.2) * TILE_SIZE, 96, 0.95);
      }
    );

    // Completed village buildings glow softly at night (culled!)
    for (let bi = 0; bi < this.village.buildings.length; bi++) {
      const b = this.village.buildings[bi];
      if (b.stage >= 4) {
        const bx = (b.tx + 0.5) * TILE_SIZE;
        const by = (b.ty + 0.3) * TILE_SIZE;
        if (bx < camX - 130 || bx > camX + viewWWorld + 130 || by < camY - 130 || by > camY + viewHWorld + 130) continue;
        punch(bx, by, b.type === 'guard_tower' ? 148 : 118, 0.94);
      }
    }

    // Goblin settlement bonfires, forges & watchtower beacons glow at night (culled!)
    const gTribes = this.ecosystem.goblinTribes;
    for (let ti = 0; ti < gTribes.length; ti++) {
      const tribe = gTribes[ti];
      const gx = (tribe.mapTx + 0.5) * TILE_SIZE;
      const gy = (tribe.mapTy + 0.5) * TILE_SIZE;
      if (gx < camX - 240 || gx > camX + viewWWorld + 240 || gy < camY - 220 || gy > camY + viewHWorld + 220) continue;
      const layout = getCachedGoblinLayout(tribe);
      punch(gx, gy, 155 + flicker, 0.95);
      punch(gx + layout.stations.workshop.dx, gy + layout.stations.workshop.dy - 14, 96 + flicker, 0.85);
      punch(gx + layout.stations.gate.dx, gy + layout.stations.gate.dy, 100 + flicker, 0.82);
    }

    // Distant villages & Small Kingdoms permanent hall + lit window glow at night (culled!)
    for (let si = 0; si < this.civilization.settlements.length; si++) {
      const s = this.civilization.settlements[si];
      if (s.specialty === 'goblin') continue;
      const sx = (s.mapTx + 0.5) * TILE_SIZE;
      const sy = (s.mapTy + 0.5) * TILE_SIZE;
      if (sx < camX - 220 || sx > camX + viewWWorld + 220 || sy < camY - 200 || sy > camY + viewHWorld + 200) continue;
      punch(sx, sy - 58, 128, 0.9);
      punch(sx - 82, sy - 18, 92, 0.78);
      punch(sx + 82, sy - 18, 92, 0.78);
      punch(sx - 72, sy + 56, 86, 0.72);
      punch(sx + 72, sy + 56, 86, 0.72);
    }
    if (this.ecosystem.livingWorld) {
      for (let ki = 0; ki < this.ecosystem.livingWorld.kingdoms.length; ki++) {
        const kd = this.ecosystem.livingWorld.kingdoms[ki];
        const kx = (kd.mapTx + 0.5) * TILE_SIZE;
        const ky = (kd.mapTy + 0.5) * TILE_SIZE;
        if (kx < camX - 240 || kx > camX + viewWWorld + 240 || ky < camY - 220 || ky > camY + viewHWorld + 220) continue;
        punch(kx, ky - 68, 160, 0.96);
        punch(kx - 88, ky - 28, 118, 0.86);
        punch(kx + 88, ky - 28, 118, 0.86);
        punch(kx, ky, 130, 0.82);
      }
    }

    // High Elf & Dark Elf settlement arcane beacons, palaces, trading halls & gates (culled!)
    if (this.ecosystem.elfCiv) {
      for (let ei = 0; ei < this.ecosystem.elfCiv.settlements.length; ei++) {
        const es = this.ecosystem.elfCiv.settlements[ei];
        const ex = (es.mapTx + 0.5) * TILE_SIZE;
        const ey = (es.mapTy + 0.5) * TILE_SIZE;
        if (ex < camX - 260 || ex > camX + viewWWorld + 260 || ey < camY - 240 || ey > camY + viewHWorld + 240) continue;
        const elayout = getCachedElfLayout(es);
        punch(ex, ey, 168 + flicker * 0.5, 0.96);
        punch(ex + elayout.stations.palace.dx, ey + elayout.stations.palace.dy, 148, 0.94);
        punch(ex + elayout.stations.gate.dx, ey + elayout.stations.gate.dy, 120 + flicker * 0.5, 0.88);
        punch(ex + elayout.stations.market.dx, ey + elayout.stations.market.dy, 116, 0.84);
      }
    }

    // Imperial Capital & Cities permanent lanterns, palaces, gates & courts (culled!)
    if (this.ecosystem.empire) {
      for (let ii = 0; ii < this.ecosystem.empire.locations.length; ii++) {
        const loc = this.ecosystem.empire.locations[ii];
        const lx = (loc.mapTx + 0.5) * TILE_SIZE;
        const ly = (loc.mapTy + 0.5) * TILE_SIZE;
        const pad = loc.kind === 'capital' ? 430 : 250;
        if (lx < camX - pad || lx > camX + viewWWorld + pad || ly < camY - pad || ly > camY + viewHWorld + pad) continue;
        const ilayout = getCachedImperialLayout(loc);
        for (let si = 0; si < ilayout.structures.length; si++) {
          const st = ilayout.structures[si];
          if (
            st.kind === 'banner_lamp' ||
            st.kind === 'palace' ||
            st.kind === 'sanctuary' ||
            st.kind === 'gate_south' ||
            st.kind === 'courthouse' ||
            st.kind === 'government_hall' ||
            st.kind === 'barracks' ||
            st.kind.startsWith('keep_') ||
            st.kind.startsWith('house_')
          ) {
            const rad = st.kind === 'palace' || st.kind.startsWith('keep_') ? 168 : st.kind === 'banner_lamp' ? 92 : 112;
            punch(lx + st.dx, ly + st.dy - 8, rad + (st.kind === 'banner_lamp' ? flicker * 0.5 : 0), st.kind.startsWith('house_') ? 0.78 : 0.94);
          }
        }
      }
    }

    // Visible NPCs carrying torches or lanterns outdoors at night (fast culled stamp!)
    const wPopLight = this.ecosystem.livingWorld?.worldPopulation;
    if (wPopLight) {
      for (let ni = 0; ni < wPopLight.npcs.length; ni++) {
        const wn = wPopLight.npcs[ni];
        if (!wn.alive || !wn.carryingTorch) continue;
        if (wn.x < camX - 80 || wn.x > camX + viewWWorld + 80 || wn.y < camY - 80 || wn.y > camY + viewHWorld + 80) continue;
        punch(wn.x, wn.y - 8, 76 + flicker * 0.6, 0.86);
      }
    }
    // Home village patrolling guards carry warm lanterns at night (culled!)
    for (let vi = 0; vi < this.village.villagers.length; vi++) {
      const vv = this.village.villagers[vi];
      if (vv.profession !== 'guard' || vv.activity === 'sleeping') continue;
      if (vv.x < camX - 80 || vv.x > camX + viewWWorld + 80 || vv.y < camY - 80 || vv.y > camY + viewHWorld + 80) continue;
      punch(vv.x, vv.y - 8, 72 + flicker * 0.5, 0.84);
    }

    lctx.globalAlpha = 1;
    this.ctx.save();
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.drawImage(this.lightCanvas, 0, 0, this.viewWidth, this.viewHeight);
    if (this.ecosystem.panicMode) {
      // Subtle tense crimson-indigo emergency atmosphere pulse
      const pulse = 0.08 + Math.abs(Math.sin(this.worldAnimTime * 2.2)) * 0.07;
      this.ctx.fillStyle = `rgba(92, 16, 26, ${pulse})`;
      this.ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    }
    this.ctx.restore();
  }

  private checkLandmarkDiscovery(pTx: number, pTy: number): void {
    for (const lm of this.world.landmarks) {
      if (lm.discovered) continue;
      if (Math.hypot(lm.tx - pTx, lm.ty - pTy) <= 14) {
        lm.discovered = true;
        this.player.coins += 25;
        this.gainSkillXp('combat', 20);
        addEcosystemEvent(this.ecosystem, {
          day: this.day,
          kind: 'ruins_discovery',
          title: `Discovered ${lm.label}`,
          detail: lm.description ?? `Explored ${lm.label} at (${lm.tx}, ${lm.ty}).`,
          source: 'Field Log',
          tx: lm.tx,
          ty: lm.ty,
        });
        sound.playAchievement();
        const lmKey = (lm.id ?? lm.label ?? '').toLowerCase();
        this.grantMagicProgression(35, lmKey.includes('ruin') || lmKey.includes('tower') || lmKey.includes('dungeon') ? 'Rune of Echoes' : undefined);
        this.showBanner('achievement', `Landmark Found: ${lm.label}`, `${lm.description ?? 'A hidden corner of Elaria awaits!'} (+25g)`);
      }
    }
  }

  private spawnGoblinRaidParty(tribeId: string): void {
    const tribe = this.ecosystem.goblinTribes.find((t) => t.id === tribeId);
    if (!tribe) return;
    const count = Math.min(7, Math.max(3, Math.floor(tribe.warriors * 0.7)));
    const startX = (this.village.centerTx + (tribe.mapTx < this.village.centerTx ? -22 : 22)) * TILE_SIZE;
    const startY = (this.village.centerTy + (tribe.mapTy < this.village.centerTy ? -18 : 18)) * TILE_SIZE;
    for (let i = 0; i < count; i++) {
      const role: GoblinRole = i === 0 ? 'chief' : i % 3 === 0 ? 'scout' : 'warrior';
      const maxHp = role === 'chief' ? 95 : role === 'warrior' ? 58 : 38;
      this.activeGoblins.push({
        id: this.nextGoblinId++,
        tribeId: tribe.id,
        role,
        x: startX + (Math.random() - 0.5) * 90,
        y: startY + (Math.random() - 0.5) * 90,
        vx: 0,
        vy: 0,
        hp: maxHp,
        maxHp,
        hurtTimer: 0,
        attackCooldown: 0.4,
        phase: Math.random() * Math.PI * 2,
        facingLeft: false,
        isRaider: true,
        fleeing: false,
        disposition: 'aggressive',
      });
    }
  }

  private updateActiveGoblins(dt: number): void {
    const tribes = this.ecosystem.goblinTribes;
    // 1. Spawn/despawn camp defenders on a 0.5s interval (zero per-frame allocations!)
    this.goblinSpawnAccum += dt;
    if (this.goblinSpawnAccum >= 0.5) {
      this.goblinSpawnAccum = 0;
      const SPAWN_SQ = (22 * TILE_SIZE) * (22 * TILE_SIZE);
      const DESPAWN_SQ = (34 * TILE_SIZE) * (34 * TILE_SIZE);
      for (let ti = 0; ti < tribes.length; ti++) {
        const tribe = tribes[ti];
        const tx = (tribe.mapTx + 0.5) * TILE_SIZE;
        const ty = (tribe.mapTy + 0.5) * TILE_SIZE;
        const dx = tx - this.player.x;
        const dy = ty - this.player.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < SPAWN_SQ) {
          if (!tribe.discovered) {
            tribe.discovered = true;
            this.hudSlowCacheDirty = true;
            addEcosystemEvent(this.ecosystem, {
              day: this.day,
              kind: 'goblin_migration',
              title: `Found ${tribe.name}`,
              detail: `Encountered ${tribe.chiefName}'s ${tribe.disposition} tribe near (${tribe.mapTx}, ${tribe.mapTy}).`,
              source: 'Discovery',
              tx: tribe.mapTx,
              ty: tribe.mapTy,
            });
            this.showToast(`Discovered ${tribe.name} (${tribe.disposition})!`);
          }
          let existingCount = 0;
          for (let gi = 0; gi < this.activeGoblins.length; gi++) {
            const g = this.activeGoblins[gi];
            if (!g.isRaider && g.tribeId === tribe.id) existingCount++;
          }
          const want = Math.min(8, Math.max(5, Math.floor(tribe.population / 2.2)));
          if (existingCount < want) {
            const roleOrder: GoblinRole[] = ['chief', 'guard', 'warrior', 'builder', 'hunter', 'trader', 'scout', 'warrior'];
            const layout = getCachedGoblinLayout(tribe);
            for (let k = existingCount; k < want; k++) {
              let role = roleOrder[k % roleOrder.length];
              if (role === 'trader' && tribe.traders <= 0) role = 'builder';
              const maxHp = role === 'chief' ? 92 : role === 'warrior' || role === 'guard' ? 58 : 38;
              const st =
                role === 'chief'
                  ? layout.stations.chief
                  : role === 'guard'
                    ? layout.stations.gate
                    : role === 'builder'
                      ? layout.stations.workshop
                      : role === 'trader'
                        ? layout.stations.market ?? layout.stations.storage
                        : role === 'hunter'
                          ? layout.stations.mine
                          : role === 'warrior'
                            ? layout.stations.training
                            : layout.stations.tower;
              this.activeGoblins.push({
                id: this.nextGoblinId++,
                tribeId: tribe.id,
                role,
                x: tx + st.dx + (Math.random() - 0.5) * 18,
                y: ty + st.dy + (Math.random() - 0.5) * 14,
                vx: 0,
                vy: 0,
                hp: maxHp,
                maxHp,
                hurtTimer: 0,
                attackCooldown: 0.6,
                phase: Math.random() * Math.PI * 2,
                facingLeft: false,
                isRaider: false,
                fleeing: false,
                disposition: tribe.disposition,
              });
            }
          }
        } else if (dSq > DESPAWN_SQ && this.activeGoblins.length > 0) {
          for (let gi = this.activeGoblins.length - 1; gi >= 0; gi--) {
            const g = this.activeGoblins[gi];
            if (!g.isRaider && g.tribeId === tribe.id) {
              this.activeGoblins.splice(gi, 1);
            }
          }
        }
      }
    }

    if (this.activeGoblins.length === 0) return;

    // 2. Step each active goblin with realistic daily routines (zero closures, squared-distance fast paths)
    const vilX = (this.village.centerTx + 0.5) * TILE_SIZE;
    const vilY = (this.village.centerTy + 0.5) * TILE_SIZE;
    const isNightNow = isNightHour(this.minute);
    for (let i = this.activeGoblins.length - 1; i >= 0; i--) {
      const g = this.activeGoblins[i];
      let tribe = null;
      for (let ti = 0; ti < tribes.length; ti++) {
        if (tribes[ti].id === g.tribeId) {
          tribe = tribes[ti];
          break;
        }
      }
      if (tribe) g.disposition = g.isRaider ? 'aggressive' : tribe.disposition;
      if (g.hurtTimer > 0) g.hurtTimer = Math.max(0, g.hurtTimer - dt);
      if (g.attackCooldown > 0) g.attackCooldown = Math.max(0, g.attackCooldown - dt);
      if (g.stunTimer && g.stunTimer > 0) {
        g.stunTimer = Math.max(0, g.stunTimer - dt);
        g.vx = 0;
        g.vy = 0;
        continue;
      }
      g.vx *= 0.85;
      g.vy *= 0.85;

      const homeX = tribe ? (tribe.mapTx + 0.5) * TILE_SIZE : vilX;
      const homeY = tribe ? (tribe.mapTy + 0.5) * TILE_SIZE : vilY;
      const pdx = this.player.x - g.x;
      const pdy = this.player.y - g.y;
      const pDistSq = pdx * pdx + pdy * pdy;

      let goalX = homeX;
      let goalY = homeY;
      let moveSpeed = 52;

      if (g.fleeing) {
        goalX = homeX;
        goalY = homeY;
        moveSpeed = 84;
        const hdx = homeX - g.x;
        const hdy = homeY - g.y;
        if (hdx * hdx + hdy * hdy < 120 * 120) {
          const wasRaider = g.isRaider;
          const tribeId = g.tribeId;
          this.activeGoblins.splice(i, 1);
          if (wasRaider && this.ecosystem.activeRaidTribeId === tribeId) {
            const anyLeft = this.activeGoblins.some((o) => o.isRaider && o.tribeId === tribeId && !o.fleeing);
            if (!anyLeft) this.ecosystem.activeRaidTribeId = null;
          }
          continue;
        }
      } else if (g.isRaider) {
        goalX = pDistSq < 170 * 170 ? this.player.x : vilX;
        goalY = pDistSq < 170 * 170 ? this.player.y : vilY;
        moveSpeed = g.role === 'scout' ? 76 : 62;
        const vdx = vilX - g.x;
        const vdy = vilY - g.y;
        if (vdx * vdx + vdy * vdy < 190 * 190 && g.attackCooldown <= 0) {
          const blds = this.village.buildings;
          for (let bi = 0; bi < blds.length; bi++) {
            const b = blds[bi];
            if (b.stage < 4) continue;
            const bdx = (b.tx + 0.5) * TILE_SIZE - g.x;
            const bdy = (b.ty + 0.5) * TILE_SIZE - g.y;
            if (bdx * bdx + bdy * bdy < 48 * 48) {
              b.hp = Math.max(10, b.hp - 6);
              this.village.food = Math.max(0, this.village.food - 1);
              this.village.wood = Math.max(0, this.village.wood - 1);
              g.attackCooldown = 1.6;
              this.hudSlowCacheDirty = true;
              break;
            }
          }
          const vils = this.village.villagers;
          let guardHit = false;
          for (let vi = 0; vi < vils.length; vi++) {
            const v = vils[vi];
            if (v.profession !== 'guard' || this.abductedVillagerIds.has(v.id)) continue;
            const gdx = v.x - g.x;
            const gdy = v.y - g.y;
            if (gdx * gdx + gdy * gdy < 62 * 62) {
              guardHit = true;
              break;
            }
          }
          if (guardHit) {
            g.hp -= 14;
            g.hurtTimer = 0.2;
            this.spawnFloatingText(g.x, g.y - 28, 'Guard -14', '#ffd97d');
            if (g.hp <= 0) {
              this.activeGoblins.splice(i, 1);
              let raidersLeft = false;
              for (let oi = 0; oi < this.activeGoblins.length; oi++) {
                const o = this.activeGoblins[oi];
                if (o.isRaider && o.tribeId === g.tribeId) {
                  raidersLeft = true;
                  break;
                }
              }
              if (!raidersLeft && this.ecosystem.activeRaidTribeId === g.tribeId) {
                this.ecosystem.activeRaidTribeId = null;
                this.hudSlowCacheDirty = true;
                this.showToast('Village guards drove off the goblin raiders!');
              }
              continue;
            } else if (g.hp < g.maxHp * 0.28) {
              g.fleeing = true;
            }
          }
        }
      } else if (g.disposition === 'aggressive' && pDistSq < 190 * 190) {
        goalX = this.player.x;
        goalY = this.player.y;
        moveSpeed = 62;
      } else if (tribe) {
        // Daily settlement routine tied to real village structures!
        const layout = getCachedGoblinLayout(tribe);
        if (isNightNow && g.role !== 'guard' && g.role !== 'scout') {
          const ang = this.worldAnimTime * 0.25 + g.id * 1.4;
          goalX = homeX + Math.cos(ang) * 32;
          goalY = homeY + Math.sin(ang) * 24;
          moveSpeed = 24;
        } else {
          const st =
            g.role === 'chief'
              ? layout.stations.chief
              : g.role === 'guard'
                ? layout.stations.gate
                : g.role === 'builder'
                  ? layout.stations.workshop
                  : g.role === 'trader'
                    ? layout.stations.market ?? layout.stations.storage
                    : g.role === 'hunter'
                      ? layout.stations.mine
                      : g.role === 'warrior'
                        ? layout.stations.training
                        : layout.stations.tower;
          const swayX = Math.sin(this.worldAnimTime * 0.45 + g.id * 1.7) * 18;
          const swayY = Math.cos(this.worldAnimTime * 0.4 + g.id * 2.1) * 14;
          goalX = homeX + st.dx + swayX;
          goalY = homeY + st.dy + swayY;
          moveSpeed = g.role === 'guard' || g.role === 'scout' ? 36 : 26;
        }
      }

      const dx = goalX - g.x;
      const dy = goalY - g.y;
      const distSq = dx * dx + dy * dy;
      if (distSq > 36) {
        const dist = Math.sqrt(distSq);
        g.x += (dx / dist) * moveSpeed * dt + g.vx * dt;
        g.y += (dy / dist) * moveSpeed * dt + g.vy * dt;
        g.facingLeft = dx < 0;
        g.phase += dt;
      } else {
        g.x += g.vx * dt;
        g.y += g.vy * dt;
      }

      if (!g.fleeing && (g.isRaider || g.disposition === 'aggressive') && pDistSq < 26 * 26 && g.attackCooldown <= 0 && this.player.invulnTimer <= 0) {
        g.attackCooldown = 1.15;
        const raw = g.role === 'chief' ? 12 : 7;
        const dmg = Math.max(2, raw - Math.floor(this.getDefense() * 0.5));
        this.player.invulnTimer = 0.55;
        const taken = this.applyDamageToPlayer(dmg, { color: '#ff847d', source: 'goblin', label: 'Goblin' });
        this.onPlayerDamagedBy({ kind: 'goblin', id: g.id });
        if (taken > 0) sound.playHit();
        if (this.player.hp <= 0) this.handleFaint('goblin');
      }
    }
  }

  private isMythicMonsterKind(kind: MonsterKind): kind is MythicThreatKind {
    return (
      kind === 'wendigo' ||
      kind === 'ghoul' ||
      kind === 'shadow_beast' ||
      kind === 'banshee' ||
      kind === 'ancient_demon'
    );
  }

  private computeVillageDefenseScore(): number {
    let score = 0;
    const blds = this.village.buildings;
    for (let i = 0; i < blds.length; i++) {
      const b = blds[i];
      if (b.stage < 4) continue;
      if (b.type === 'guard_tower') score += 26;
      else if (b.type === 'guard_house') score += 22;
      else if (b.type === 'community_hall') score += 14;
      else if (b.type === 'stone_house') score += 8;
      else score += 4;
    }
    const vils = this.village.villagers;
    for (let i = 0; i < vils.length; i++) {
      if (vils[i].profession === 'guard' && !this.abductedVillagerIds.has(vils[i].id)) score += 14;
    }
    score += this.village.guardians.length * 24;
    return Math.min(200, score);
  }

  /**
   * Handles odd-day mythological monsters (Wendigo, Ghoul, Shadow Beast, Banshee, Ancient Demon),
   * village PANIC MODE triggers, non-gore villager hunting, dawn retreat, watchtower auto-arrows,
   * and protective fire/torch weakness damage.
   */
  private updateMythicThreatsAndDefenses(dt: number, isNight: boolean): void {
    const vilX = (this.village.centerTx + 0.5) * TILE_SIZE;
    const vilY = (this.village.centerTy + 0.5) * TILE_SIZE;

    // 1. Watchtower & Guard Tower auto-defense (fires every ~1.9s at nearby threats!)
    this.watchtowerFireAccum += dt;
    if (this.watchtowerFireAccum >= 1.9) {
      this.watchtowerFireAccum = 0;
      const TOW_RANGE_SQ = 285 * 285;
      const blds = this.village.buildings;
      for (let bi = 0; bi < blds.length; bi++) {
        const b = blds[bi];
        if (b.stage < 4 || b.type !== 'guard_tower') continue;
        const tx = (b.tx + 0.5) * TILE_SIZE;
        const ty = (b.ty + 0.5) * TILE_SIZE;
        // Prefer hitting closest monster or raider goblin
        let targetM: Monster | null = null;
        let targetIdx = -1;
        let bestSq = TOW_RANGE_SQ;
        for (let mi = 0; mi < this.monsters.length; mi++) {
          const m = this.monsters[mi];
          const dx = m.x - tx;
          const dy = m.y - ty;
          const dSq = dx * dx + dy * dy;
          if (dSq < bestSq) {
            bestSq = dSq;
            targetM = m;
            targetIdx = mi;
          }
        }
        if (targetM && targetIdx !== -1) {
          const dmg = targetM.kind === 'ghoul' ? 28 : 20;
          targetM.hp -= dmg;
          targetM.hurtTimer = 0.2;
          this.spawnParticles(targetM.x, targetM.y - 16, '#ffe066', 5, 50);
          this.spawnFloatingText(targetM.x, targetM.y - 30, `Tower -${dmg}`, '#ffe066');
          if (targetM.hp <= 0) {
            if (this.isMythicMonsterKind(targetM.kind)) {
              this.ecosystem.mythicSlainCount += 1;
              this.village.reputation = Math.min(100, this.village.reputation + 10);
            }
            this.monsters.splice(targetIdx, 1);
            this.hudSlowCacheDirty = true;
          }
          continue;
        }
        for (let gi = this.activeGoblins.length - 1; gi >= 0; gi--) {
          const g = this.activeGoblins[gi];
          if (!g.isRaider) continue;
          const dx = g.x - tx;
          const dy = g.y - ty;
          if (dx * dx + dy * dy < TOW_RANGE_SQ) {
            g.hp -= 18;
            g.hurtTimer = 0.18;
            this.spawnFloatingText(g.x, g.y - 26, 'Tower -18', '#ffe066');
            if (g.hp <= 0) {
              const tribeId = g.tribeId;
              this.activeGoblins.splice(gi, 1);
              if (this.ecosystem.activeRaidTribeId === tribeId) {
                const left = this.activeGoblins.some((o) => o.isRaider && o.tribeId === tribeId && !o.fleeing);
                if (!left) {
                  this.ecosystem.activeRaidTribeId = null;
                  this.hudSlowCacheDirty = true;
                }
              }
            }
            break;
          }
        }
        for (let ei = this.activeElves.length - 1; ei >= 0; ei--) {
          const e = this.activeElves[ei];
          if (!e.isRaider || e.isAlliedAid) continue;
          const dx = e.x - tx;
          const dy = e.y - ty;
          if (dx * dx + dy * dy < TOW_RANGE_SQ) {
            e.hp -= 18;
            e.hurtTimer = 0.18;
            this.spawnFloatingText(e.x, e.y - 28, 'Tower -18', '#ffe066');
            if (e.hp <= 0) {
              this.activeElves.splice(ei, 1);
            } else if (e.hp < e.maxHp * 0.4) {
              e.fleeing = true;
            }
            break;
          }
        }
      }
    }

    // 2. Odd-day encounter check, panic mode evaluation, fire burns & villager hunting (0.55s interval)
    this.mythicCheckAccum += dt;
    if (this.mythicCheckAccum < 0.55) return;
    const stepDt = this.mythicCheckAccum;
    this.mythicCheckAccum = 0;

    this.ecosystem.villageDefenseScore = this.computeVillageDefenseScore();

    // Dawn retreat: mythological monsters vanish when sunrise returns
    if (!isNight && this.ecosystem.mythicEventActive) {
      let removed = 0;
      for (let i = this.monsters.length - 1; i >= 0; i--) {
        if (this.isMythicMonsterKind(this.monsters[i].kind)) {
          this.spawnParticles(this.monsters[i].x, this.monsters[i].y - 12, '#9c7ab8', 10, 60);
          this.monsters.splice(i, 1);
          removed++;
        }
      }
      this.ecosystem.mythicEventActive = false;
      this.ecosystem.activeMythicKinds = [];
      this.ecosystem.panicMode = false;
      this.ecosystem.panicReason = '';
      this.hudSlowCacheDirty = true;
      if (removed > 0) {
        addEcosystemEvent(this.ecosystem, {
          day: this.day,
          kind: 'mythic_repelled',
          title: 'Fajar Tiba: Makhluk Kuno Menghilang',
          detail: 'Makhluk mitologi mundur kembali ke alam liar saat matahari terbit. Desa Elaria bertahan!',
          source: 'Menara Pengawas',
          tx: this.village.centerTx,
          ty: this.village.centerTy,
        });
        this.showToast('Fajar tiba! Makhluk mitologi mundur kembali ke hutan.');
      }
    }

    // Trigger odd-day encounter once dusk hits (18:30+ on days 1, 3, 5, 7...)
    if (
      isNight &&
      isOddCalendarDay(this.day) &&
      this.ecosystem.lastMythicNightDay !== this.day &&
      !this.ecosystem.mythicEventActive
    ) {
      this.ecosystem.lastMythicNightDay = this.day;
      const spawnedKinds = rollOddDayMythicEncounter(this.day, this.ecosystem.villageDefenseScore);
      if (spawnedKinds && spawnedKinds.length > 0) {
        this.ecosystem.mythicEventActive = true;
        this.ecosystem.activeMythicKinds = spawnedKinds;
        let hasBanshee = false;
        for (let ki = 0; ki < spawnedKinds.length; ki++) {
          const kind = spawnedKinds[ki];
          if (kind === 'banshee') hasBanshee = true;
          const def = MONSTER_DEFS[kind];
          const ang = (ki / spawnedKinds.length) * Math.PI * 2 + Math.random() * 0.8;
          const rad = 260 + Math.random() * 90;
          const sx = vilX + Math.cos(ang) * rad;
          const sy = vilY + Math.sin(ang) * rad;
          const hpScale = this.day === 1 ? 0.72 : Math.min(1.35, 0.9 + (this.day - 1) * 0.04);
          this.monsters.push({
            id: this.nextMonsterId++,
            kind,
            x: sx,
            y: sy,
            homeX: sx,
            homeY: sy,
            vx: 0,
            vy: 0,
            hp: Math.round(def.maxHp * hpScale),
            maxHp: Math.round(def.maxHp * hpScale),
            dir: 'down',
            attackCooldown: 0.9,
            hurtTimer: 0,
            aiTimer: 1,
            phase: 0,
            aggro: true,
          });
        }
        addEcosystemEvent(this.ecosystem, {
          day: this.day,
          kind: 'mythic_attack',
          title: `Malam Ganjil: ${spawnedKinds.map((k) => MONSTER_DEFS[k].name).join(', ')}!`,
          detail: `PERINGATAN! Makhluk kuno terdeteksi di sekitar Desa Elaria. Lindungi penduduk!`,
          source: 'Lonceng Desa',
          tx: this.village.centerTx,
          ty: this.village.centerTy,
        });
        sound.playWarningBell();
        if (hasBanshee) sound.playBansheeWail();
        this.shakeTimer = 0.45;
        this.shakeStrength = 3.8;
        this.showBanner(
          'raid',
          'PERINGATAN! Makhluk kuno terdeteksi di sekitar desa!',
          `Hari Ganjil ${this.day}: ${spawnedKinds.map((k) => MONSTER_DEFS[k].name).join(', ')} mengintai!`
        );
        this.hudSlowCacheDirty = true;
      }
    }

    // Check active mythological threats near the village (for PANIC MODE, hunting & fire burn)
    let mythicNearCount = 0;
    const PANIC_SQ = 420 * 420;
    const HUNT_SQ = 340 * 340;
    for (let mi = this.monsters.length - 1; mi >= 0; mi--) {
      const m = this.monsters[mi];
      if (!this.isMythicMonsterKind(m.kind)) continue;
      const dxV = m.x - vilX;
      const dyV = m.y - vilY;
      const dSqV = dxV * dxV + dyV * dyV;
      if (dSqV < PANIC_SQ) mythicNearCount++;

      // Protective Fire/Light Weakness Burn against Wendigo & Shadow Beast!
      if ((m.kind === 'wendigo' || m.kind === 'shadow_beast') && this.isInSafeZone(m.x, m.y)) {
        m.hp -= 10 * stepDt;
        m.hurtTimer = 0.14;
        if (m.hp <= 0) {
          this.ecosystem.mythicSlainCount += 1;
          this.village.reputation = Math.min(100, this.village.reputation + 12);
          this.spawnFloatingText(m.x, m.y - 26, 'Terbakar Api!', '#ffbd4a');
          this.monsters.splice(mi, 1);
          this.hudSlowCacheDirty = true;
          continue;
        }
      }

      // Hunting exposed villagers (non-gore vanish mechanic!)
      if (dSqV < HUNT_SQ && m.attackCooldown <= 0) {
        let preyIdx = -1;
        let bestPSq = 190 * 190;
        const vils = this.village.villagers;
        for (let vi = 0; vi < vils.length; vi++) {
          const v = vils[vi];
          if (v.marriedToPlayer || this.abductedVillagerIds.has(v.id)) continue;
          const dx = v.x - m.x;
          const dy = v.y - m.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < bestPSq) {
            bestPSq = dSq;
            preyIdx = vi;
          }
        }
        if (preyIdx !== -1) {
          const prey = vils[preyIdx];
          if (bestPSq < 42 * 42) {
            // Check shelter safety: if right next to home/guard, reduce damage heavily
            const homeDx = prey.x - prey.homeX;
            const homeDy = prey.y - prey.homeY;
            const inShelter = homeDx * homeDx + homeDy * homeDy < 38 * 38;
            if (!inShelter) {
              const dmg = Math.max(8, Math.round(MONSTER_DEFS[m.kind].damage * 0.72));
              prey.hp = Math.max(0, prey.hp - dmg);
              m.attackCooldown = 1.85;
              this.spawnFloatingText(prey.x, prey.y - 28, `-${dmg}`, '#ff6b6b');
              if (prey.hp <= 0) {
                // Non-gore mystical consume: shadow smoke vanish
                this.spawnParticles(prey.x, prey.y - 12, '#7b4b9e', 16, 70);
                this.spawnFloatingText(prey.x, prey.y - 38, 'Hilang!', '#d4a6ff');
                vils.splice(preyIdx, 1);
                this.villagersHudDirty = true;
                this.ecosystem.villagersLostToMythic += 1;
                m.hp = Math.min(m.maxHp, m.hp + 30);
                addEcosystemEvent(this.ecosystem, {
                  day: this.day,
                  kind: 'villager_lost',
                  title: `${prey.name} Hilang Diserang ${MONSTER_DEFS[m.kind].name}`,
                  detail: `Penduduk desa menjadi korban malam ganjil. Perkuat pertahanan & obor desa!`,
                  source: 'Laporan Desa',
                  tx: this.village.centerTx,
                  ty: this.village.centerTy,
                });
                this.showToast(`${prey.name} diserang ${MONSTER_DEFS[m.kind].name} di luar perlindungan!`);
                this.hudSlowCacheDirty = true;
              }
            }
          } else {
            // Stalk/chase exposed villager toward their position
            const dist = Math.max(1, Math.sqrt(bestPSq));
            const spd = MONSTER_DEFS[m.kind].speed * 0.85;
            m.vx = ((prey.x - m.x) / dist) * spd;
            m.vy = ((prey.y - m.y) / dist) * spd;
          }
        }
      }
    }

    const panicEval = evaluateVillagePanicState({
      eco: this.ecosystem,
      villageCenterX: vilX,
      villageCenterY: vilY,
      monsters: this.monsters,
      dragons: this.ecosystem.dragons,
      stalker: this.stalker,
      goblinRaiders: this.activeGoblins,
      darkElfRaiders: this.activeElves.filter((e) => e.faction === 'dark_elf'),
      dt: stepDt,
      isMythicKind: (k) => this.isMythicMonsterKind(k),
    });

    if (panicEval.changed) {
      if (panicEval.phase === 'calm' && this.ecosystem.mythicEventActive) {
        const anyMythicLeft = this.monsters.some((m) => m.hp > 0 && this.isMythicMonsterKind(m.kind));
        if (!anyMythicLeft) {
          this.ecosystem.mythicEventActive = false;
          this.ecosystem.activeMythicKinds = [];
          this.showToast('Desa Elaria aman! Seluruh ancaman telah berlalu.');
        }
      }
      this.hudSlowCacheDirty = true;
    }

    if (this.ecosystem.panicMode) {
      this.panicPulseAccum += stepDt;
      if (this.panicPulseAccum >= 4.2) {
        this.panicPulseAccum = 0;
        sound.playPanicPulse();
      }
    } else {
      this.panicPulseAccum = 0;
    }
  }

  private spawnHighElfAidPatrol(): void {
    const highElf = this.ecosystem.elfCiv?.settlements.find((s) => s.faction === 'high_elf');
    if (!highElf) return;
    const existing = this.activeElves.filter((e) => e.isAlliedAid).length;
    if (existing >= 2) return;
    const vilX = (this.village.centerTx + 0.5) * TILE_SIZE;
    const vilY = (this.village.centerTy + 0.5) * TILE_SIZE;
    for (let i = existing; i < 2; i++) {
      this.activeElves.push({
        id: this.nextElfId++,
        settlementId: highElf.id,
        faction: 'high_elf',
        role: 'guard',
        x: vilX + (i === 0 ? -72 : 72),
        y: vilY + 86,
        vx: 0,
        vy: 0,
        hp: 95,
        maxHp: 95,
        hurtTimer: 0,
        attackCooldown: 0.4,
        phase: Math.random() * 6,
        facingLeft: false,
        isRaider: false,
        fleeing: false,
        isAlliedAid: true,
        targetVillagerId: null,
        diplomacy: 'allied',
      });
    }
    addEcosystemEvent(this.ecosystem, {
      day: this.day,
      kind: 'high_elf_aid',
      title: 'Bantuan Penjaga High Elf Tiba!',
      detail: `${highElf.name} mengirim penjaga sekutu untuk membantu melindungi Desa Elaria.`,
      source: 'Sekutu High Elf',
      tx: this.village.centerTx,
      ty: this.village.centerTy,
    });
  }

  private spawnDarkElfNightRaid(settlementId: string): void {
    const elfCiv = this.ecosystem.elfCiv;
    if (!elfCiv) return;
    const settlement = elfCiv.settlements.find((s) => s.id === settlementId && s.faction === 'dark_elf');
    if (!settlement) return;
    const victim = selectLoneAdultTarget(this.village.villagers, this.abductedVillagerIds);
    if (!victim) return;

    elfCiv.activeRaidSettlementId = settlement.id;
    elfCiv.lastRaidDay = this.day;
    settlement.raidCooldownDays = 3;

    const vilX = (this.village.centerTx + 0.5) * TILE_SIZE;
    const vilY = (this.village.centerTy + 0.5) * TILE_SIZE;
    const startX = vilX + (settlement.mapTx < this.village.centerTx ? -290 : 290);
    const startY = vilY + (settlement.mapTy < this.village.centerTy ? -220 : 220);
    const roles: ActiveElfNpc['role'][] = ['slaver', 'assassin', 'warrior'];
    for (let i = 0; i < roles.length; i++) {
      const role = roles[i];
      const maxHp = role === 'warrior' ? 76 : role === 'slaver' ? 64 : 52;
      this.activeElves.push({
        id: this.nextElfId++,
        settlementId: settlement.id,
        faction: 'dark_elf',
        role,
        x: startX + (Math.random() - 0.5) * 48,
        y: startY + (Math.random() - 0.5) * 48,
        vx: 0,
        vy: 0,
        hp: maxHp,
        maxHp,
        hurtTimer: 0,
        attackCooldown: 0.5,
        phase: Math.random() * 6,
        facingLeft: false,
        isRaider: true,
        fleeing: false,
        isAlliedAid: false,
        targetVillagerId: victim.id,
        diplomacy: 'hostile',
      });
    }
    sound.playWarningBell();
    addEcosystemEvent(this.ecosystem, {
      day: this.day,
      kind: 'dark_elf_raid',
      title: `Penyusupan Malam Dark Elf!`,
      detail: `Kelompok penculik dari ${settlement.name} mengincar ${victim.name} (dewasa) yang sedang sendirian.`,
      source: 'Menara Pengawas',
      tx: this.village.centerTx,
      ty: this.village.centerTy,
    });
    this.showBanner('raid', 'SERANGAN RAHASIA DARK ELF!', `Penculik dari ${settlement.name} menyusup ke desa!`);
    this.hudSlowCacheDirty = true;
  }

  private updateActiveElves(dt: number, isNight: boolean): void {
    const elfCiv = this.ecosystem.elfCiv;
    if (!elfCiv) return;

    // Trigger pending night stealth raid once night falls
    if (isNight && this.pendingDarkElfRaidSettlementId && !elfCiv.activeRaidSettlementId) {
      const sid = this.pendingDarkElfRaidSettlementId;
      this.pendingDarkElfRaidSettlementId = null;
      this.spawnDarkElfNightRaid(sid);
    }

    // Distance-based spawn/despawn for Elf settlement NPCs (0.6s interval)
    this.elfSpawnAccum += dt;
    if (this.elfSpawnAccum >= 0.6) {
      this.elfSpawnAccum = 0;
      const SPAWN_SQ = (22 * TILE_SIZE) * (22 * TILE_SIZE);
      const DESPAWN_SQ = (34 * TILE_SIZE) * (34 * TILE_SIZE);
      for (let si = 0; si < elfCiv.settlements.length; si++) {
        const s = elfCiv.settlements[si];
        const sx = (s.mapTx + 0.5) * TILE_SIZE;
        const sy = (s.mapTy + 0.5) * TILE_SIZE;
        const dx = sx - this.player.x;
        const dy = sy - this.player.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < SPAWN_SQ) {
          if (!s.discovered) {
            s.discovered = true;
            this.hudSlowCacheDirty = true;
            addEcosystemEvent(this.ecosystem, {
              day: this.day,
              kind: 'elf_diplomacy',
              title: `Menemukan ${s.name}`,
              detail: `Menemukan permukiman ${s.faction === 'dark_elf' ? 'Dark Elf' : 'High Elf'} dipimpin ${s.leaderName}.`,
              source: 'Penjelajahan',
              tx: s.mapTx,
              ty: s.mapTy,
            });
            this.showToast(`Menemukan ${s.name} (${s.faction === 'dark_elf' ? 'Dark Elf' : 'High Elf'})!`);
          }
          let exist = 0;
          for (let ei = 0; ei < this.activeElves.length; ei++) {
            const e = this.activeElves[ei];
            if (!e.isRaider && !e.isAlliedAid && e.settlementId === s.id) exist++;
          }
          const want = s.faction === 'dark_elf' ? 7 : 6;
          if (exist < want) {
            const layout = getCachedElfLayout(s);
            const roles: ActiveElfNpc['role'][] = s.faction === 'dark_elf'
              ? ['leader', 'guard', 'merchant', 'slaver', 'warrior', 'scout', 'citizen']
              : ['leader', 'guard', 'merchant', 'warrior', 'scout', 'citizen'];
            for (let k = exist; k < want; k++) {
              const role = roles[k % roles.length];
              const st = role === 'leader' ? layout.stations.palace
                : role === 'guard' ? layout.stations.gate
                  : role === 'merchant' ? (layout.stations.blackMarket ?? layout.stations.market)
                    : role === 'slaver' ? (layout.stations.prison ?? layout.stations.plaza)
                      : role === 'warrior' ? layout.stations.barracks
                        : layout.stations.guardPost;
              const maxHp = role === 'leader' ? 120 : role === 'warrior' || role === 'guard' ? 78 : 54;
              this.activeElves.push({
                id: this.nextElfId++,
                settlementId: s.id,
                faction: s.faction,
                role,
                x: sx + st.dx + (Math.random() - 0.5) * 18,
                y: sy + st.dy + (Math.random() - 0.5) * 14,
                vx: 0,
                vy: 0,
                hp: maxHp,
                maxHp,
                hurtTimer: 0,
                attackCooldown: 0.6,
                phase: Math.random() * 6,
                facingLeft: false,
                isRaider: false,
                fleeing: false,
                isAlliedAid: false,
                targetVillagerId: null,
                diplomacy: s.diplomacy,
              });
            }
          }
        } else if (dSq > DESPAWN_SQ) {
          for (let ei = this.activeElves.length - 1; ei >= 0; ei--) {
            const e = this.activeElves[ei];
            if (!e.isRaider && !e.isAlliedAid && e.settlementId === s.id) {
              this.activeElves.splice(ei, 1);
            }
          }
        }
      }
    }

    if (this.activeElves.length === 0) return;

    const vilX = (this.village.centerTx + 0.5) * TILE_SIZE;
    const vilY = (this.village.centerTy + 0.5) * TILE_SIZE;
    const guards = this.elfGuardsPool;
    guards.length = 0;
    for (let vi = 0; vi < this.village.villagers.length; vi++) {
      const vv = this.village.villagers[vi];
      if (vv.profession === 'guard' && !this.abductedVillagerIds.has(vv.id)) guards.push(vv);
    }

    for (let i = this.activeElves.length - 1; i >= 0; i--) {
      const e = this.activeElves[i];
      if (e.hurtTimer > 0) e.hurtTimer = Math.max(0, e.hurtTimer - dt);
      if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);
      if (e.stunTimer && e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        e.vx = 0;
        e.vy = 0;
        continue;
      }
      e.vx *= 0.85;
      e.vy *= 0.85;

      const s = elfCiv.settlements.find((x) => x.id === e.settlementId);
      const homeX = s ? (s.mapTx + 0.5) * TILE_SIZE : vilX;
      const homeY = s ? (s.mapTy + 0.5) * TILE_SIZE : vilY;
      const pdx = this.player.x - e.x;
      const pdy = this.player.y - e.y;
      const pDistSq = pdx * pdx + pdy * pdy;

      let goalX = homeX;
      let goalY = homeY;
      let spd = 48;

      if (e.fleeing) {
        goalX = homeX;
        goalY = homeY;
        spd = 86;
        if (Math.hypot(homeX - e.x, homeY - e.y) < 150) {
          const sid = e.settlementId;
          const wasRaider = e.isRaider;
          this.activeElves.splice(i, 1);
          if (wasRaider && elfCiv.activeRaidSettlementId === sid) {
            const left = this.activeElves.some((o) => o.isRaider && o.settlementId === sid && !o.fleeing);
            if (!left) elfCiv.activeRaidSettlementId = null;
          }
          continue;
        }
      } else if (e.isAlliedAid) {
        // High Elf allies patrol Elaria Village & attack hostile raiders/monsters
        goalX = vilX + Math.cos(this.worldAnimTime * 0.4 + e.id) * 90;
        goalY = vilY + Math.sin(this.worldAnimTime * 0.4 + e.id) * 72;
        spd = 66;
        let hitTarget = false;
        for (let oi = this.activeElves.length - 1; oi >= 0; oi--) {
          const o = this.activeElves[oi];
          if (!o.isRaider || o.hp <= 0) continue;
          const dSq = (o.x - e.x) * (o.x - e.x) + (o.y - e.y) * (o.y - e.y);
          if (dSq < 280 * 280) {
            goalX = o.x;
            goalY = o.y;
            hitTarget = true;
            if (dSq < 36 * 36 && e.attackCooldown <= 0) {
              e.attackCooldown = 1.0;
              o.hp -= 18;
              o.hurtTimer = 0.2;
              this.spawnFloatingText(o.x, o.y - 28, 'High Elf -18', '#a8fff0');
              if (o.hp <= 0) this.activeElves.splice(oi, 1);
              else if (o.hp < o.maxHp * 0.35) o.fleeing = true;
            }
            break;
          }
        }
        if (!hitTarget) {
          for (let mi = this.monsters.length - 1; mi >= 0; mi--) {
            const m = this.monsters[mi];
            if (m.hp <= 0) continue;
            const dSq = (m.x - e.x) * (m.x - e.x) + (m.y - e.y) * (m.y - e.y);
            if (dSq < 220 * 220) {
              goalX = m.x;
              goalY = m.y;
              if (dSq < 38 * 38 && e.attackCooldown <= 0) {
                e.attackCooldown = 1.0;
                m.hp -= 16;
                m.hurtTimer = 0.18;
                this.spawnFloatingText(m.x, m.y - 26, 'High Elf -16', '#a8fff0');
                if (m.hp <= 0) this.monsters.splice(mi, 1);
              }
              break;
            }
          }
        }
      } else if (e.isRaider) {
        // Dark Elf night stealth raid: flee if village defense is overwhelming, otherwise target lone adult
        const victim = this.village.villagers.find(
          (v) => v.id === e.targetVillagerId && !this.abductedVillagerIds.has(v.id)
        );
        if (!victim || !isNight) {
          e.fleeing = true;
          goalX = homeX;
          goalY = homeY;
        } else {
          goalX = victim.x;
          goalY = victim.y;
          spd = e.role === 'assassin' ? 74 : 62;
          // Village guards intercept Dark Elf raiders!
          let nearbyGuards = 0;
          for (let gi = 0; gi < guards.length; gi++) {
            const g = guards[gi];
            const gSq = (g.x - e.x) * (g.x - e.x) + (g.y - e.y) * (g.y - e.y);
            if (gSq < 120 * 120) nearbyGuards++;
            if (gSq < 64 * 64 && e.attackCooldown <= 0) {
              e.attackCooldown = 1.25;
              e.hp -= 15 + this.village.level * 2;
              e.hurtTimer = 0.2;
              this.spawnFloatingText(e.x, e.y - 28, 'Guard -15', '#ffd97d');
            }
          }
          if (e.hp <= 0) {
            const sid = e.settlementId;
            this.activeElves.splice(i, 1);
            if (elfCiv.activeRaidSettlementId === sid && !this.activeElves.some((o) => o.isRaider && o.settlementId === sid && !o.fleeing)) {
              elfCiv.activeRaidSettlementId = null;
              this.showToast('Penjaga desa menggagalkan penculikan Dark Elf!');
            }
            continue;
          }
          if (nearbyGuards >= 2 || e.hp < e.maxHp * 0.35) {
            e.fleeing = true;
          } else if (e.role === 'slaver' && Math.hypot(victim.x - e.x, victim.y - e.y) < 34) {
            // Slaver attempts capture — only succeeds if defense isn't overwhelming
            const cap = captureAdultVillager(elfCiv, e.settlementId, victim, this.village.villagers, this.day);
            if (cap) {
              this.abductedVillagerIds.add(victim.id);
              addEcosystemEvent(this.ecosystem, {
                day: this.day,
                kind: 'dark_elf_abduction',
                title: `${victim.name} Diculik Dark Elf!`,
                detail: `${victim.name} dibawa ke penjara ${s?.name ?? 'Dark Elf'}. Selamatkan melalui infiltrasi, negosiasi, atau pertempuran!`,
                source: 'Tangisan Keluarga',
                tx: s?.mapTx,
                ty: s?.mapTy,
              });
              this.showBanner('raid', `${victim.name} Diculik Dark Elf!`, `Keluarganya berduka & meminta bantuanmu! Cek tab World -> Elves.`);
              this.hudSlowCacheDirty = true;
            }
            // All raiders in this squad retreat after capture attempt
            for (const o of this.activeElves) {
              if (o.isRaider && o.settlementId === e.settlementId) o.fleeing = true;
            }
            elfCiv.activeRaidSettlementId = null;
          }
        }
      } else if (s) {
        if ((e.diplomacy === 'hostile' || e.diplomacy === 'at_war') && pDistSq < 185 * 185) {
          goalX = this.player.x;
          goalY = this.player.y;
          spd = 60;
        } else {
          const layout = getCachedElfLayout(s);
          const st = e.role === 'leader' ? layout.stations.palace
            : e.role === 'guard' ? layout.stations.gate
              : e.role === 'merchant' ? (layout.stations.blackMarket ?? layout.stations.market)
                : e.role === 'slaver' ? (layout.stations.prison ?? layout.stations.plaza)
                  : e.role === 'warrior' ? layout.stations.barracks
                    : layout.stations.guardPost;
          goalX = homeX + st.dx + Math.sin(this.worldAnimTime * 0.4 + e.id * 1.5) * 16;
          goalY = homeY + st.dy + Math.cos(this.worldAnimTime * 0.35 + e.id * 1.9) * 12;
          spd = 28;
        }
      }

      const dx = goalX - e.x;
      const dy = goalY - e.y;
      const dSq = dx * dx + dy * dy;
      if (dSq > 36) {
        const d = Math.sqrt(dSq);
        e.x += (dx / d) * spd * dt + e.vx * dt;
        e.y += (dy / d) * spd * dt + e.vy * dt;
        e.facingLeft = dx < 0;
        e.phase += dt;
      }

      if (!e.fleeing && !e.isAlliedAid && (e.isRaider || e.diplomacy === 'hostile' || e.diplomacy === 'at_war') && pDistSq < 26 * 26 && e.attackCooldown <= 0 && this.player.invulnTimer <= 0) {
        e.attackCooldown = 1.15;
        const dmg = Math.max(3, (e.role === 'leader' ? 14 : 9) - Math.floor(this.getDefense() * 0.5));
        this.player.invulnTimer = 0.55;
        const taken = this.applyDamageToPlayer(dmg, { color: '#e3a8ff', source: 'elf', label: 'Elf' });
        this.onPlayerDamagedBy({ kind: 'elf', id: e.id });
        if (taken > 0) sound.playHit();
        if (this.player.hp <= 0) this.handleFaint('elf');
      }
    }
  }

  private updateDragonCombatAndDisasters(_dt: number): void {
    const dragons = this.ecosystem.dragons;
    const activeId = this.ecosystem.activeDragonDisasterId;
    const MAX_SQ = 1100 * 1100;
    let vilX = -1;
    let vilY = -1;
    for (let di = 0; di < dragons.length; di++) {
      const d = dragons[di];
      if (d.state !== 'attacking' || d.attackCooldown > 0 || d.abilities.length === 0) continue;
      const isDisaster = activeId === d.id;
      const dWx = (d.tx + 0.5) * TILE_SIZE;
      const dWy = (d.ty + 0.5) * TILE_SIZE;
      const pdx = dWx - this.player.x;
      const pdy = dWy - this.player.y;
      const pDistSq = pdx * pdx + pdy * pdy;
      if (pDistSq > MAX_SQ && !isDisaster) continue;

      const ab = d.abilities[Math.floor(Math.random() * d.abilities.length)];
      d.activeAbility = ab;
      d.abilityTimer = 1.1;
      d.attackCooldown = 3.2;
      this.hudSlowCacheDirty = true;
      if (pDistSq < 520 * 520) {
        sound.playBossRoar();
        this.shakeTimer = Math.max(this.shakeTimer, 0.32);
        this.shakeStrength = 4.2;
        this.spawnParticles(dWx, dWy, d.accentColor, 18, 120);
      }
      const reach = ab === 'wing_gust' ? 145 : ab === 'ground_slam' ? 120 : 155;
      if (pDistSq < reach * reach && this.player.invulnTimer <= 0) {
        const dmg = Math.max(6, d.damage - Math.floor(this.getDefense() * 0.65));
        this.player.invulnTimer = 0.75;
        const taken = this.applyDamageToPlayer(dmg, { label: d.name.split(' ')[0], color: '#ff6b4a', source: 'dragon' });
        this.onPlayerDamagedBy({ kind: 'dragon', id: d.id });
        if (taken > 0) sound.playHit();
        if (this.player.hp <= 0) this.handleFaint('dragon');
      }
      if (vilX < 0) {
        vilX = (this.village.centerTx + 0.5) * TILE_SIZE;
        vilY = (this.village.centerTy + 0.5) * TILE_SIZE;
      }
      const vdx = dWx - vilX;
      const vdy = dWy - vilY;
      if (vdx * vdx + vdy * vdy < 260 * 260) {
        for (let bi = 0; bi < this.village.buildings.length; bi++) {
          const b = this.village.buildings[bi];
          if (b.stage < 4) continue;
          const bdx = (b.tx + 0.5) * TILE_SIZE - dWx;
          const bdy = (b.ty + 0.5) * TILE_SIZE - dWy;
          if (bdx * bdx + bdy * bdy < 160 * 160) {
            b.hp = Math.max(5, b.hp - 18);
          }
        }
        if (ab === 'fire_breath') {
          for (const fp of this.farmPlots.values()) {
            if (!fp.cropId) continue;
            const fdx = (fp.tx + 0.5) * TILE_SIZE - dWx;
            const fdy = (fp.ty + 0.5) * TILE_SIZE - dWy;
            if (fdx * fdx + fdy * fdy < 130 * 130) {
              fp.progress = Math.max(0, fp.progress - 0.8);
              fp.watered = false;
            }
          }
        }
      }
      for (let gi = this.activeGoblins.length - 1; gi >= 0; gi--) {
        const g = this.activeGoblins[gi];
        const gdx = g.x - dWx;
        const gdy = g.y - dWy;
        if (gdx * gdx + gdy * gdy < 140 * 140) {
          g.hp -= 24;
          if (g.hp <= 0) this.activeGoblins.splice(gi, 1);
        }
      }
      for (let ai = 0; ai < this.animals.length; ai++) {
        const a = this.animals[ai];
        const adx = a.x - dWx;
        const ady = a.y - dWy;
        if (adx * adx + ady * ady < 210 * 210) a.fleeTimer = 5;
      }
    }
  }

  public discoverCaptiveClue(captiveId: string): void {
    const cap = this.ecosystem.captives.find((c) => c.id === captiveId && !c.rescued);
    if (!cap) return;
    if (this.player.coins < 15) {
      this.showToast('Need 15g to hire village scouts for clues.');
      return;
    }
    this.player.coins -= 15;
    cap.clueFound = true;
    const tribe = this.ecosystem.goblinTribes.find((t) => t.id === cap.tribeId);
    if (tribe) {
      tribe.discovered = true;
      this.pinWorldLocation(tribe.mapTx, tribe.mapTy, `Captive: ${cap.villagerName}`, '#ff6b6b');
    }
    this.showToast(`Scouts located ${cap.villagerName} at ${tribe?.name ?? 'goblin camp'}!`);
    this.saveGame();
    this.emitHud();
  }

  public rescueCaptive(captiveId: string): void {
    const cap = this.ecosystem.captives.find((c) => c.id === captiveId && !c.rescued);
    if (!cap) return;
    const tribe = this.ecosystem.goblinTribes.find((t) => t.id === cap.tribeId);
    if (tribe) {
      const distTiles = Math.hypot((tribe.mapTx + 0.5) * TILE_SIZE - this.player.x, (tribe.mapTy + 0.5) * TILE_SIZE - this.player.y) / TILE_SIZE;
      if (distTiles > 16) {
        this.showToast(`Travel within 16 tiles of ${tribe.name} (${tribe.mapTx}, ${tribe.mapTy}) to infiltrate & rescue!`);
        return;
      }
    }
    cap.rescued = true;
    if (cap.villagerId) this.abductedVillagerIds.delete(cap.villagerId);
    this.village.reputation += 18;
    this.player.coins += 45;
    if (tribe) adjustGoblinTribeRelation(tribe, -15);
    addEcosystemEvent(this.ecosystem, {
      day: this.day,
      kind: 'rescue_success',
      title: `Rescued ${cap.villagerName}!`,
      detail: `${cap.villagerName} safely returned home to Elaria Village (+18 Rep, +45g).`,
      source: 'Hero Rescue',
      tx: tribe?.mapTx,
      ty: tribe?.mapTy,
    });
    sound.playAchievement();
    this.showBanner('achievement', `${cap.villagerName} Rescued!`, 'Her family wept with joy! Village reputation +18.');
    this.saveGame();
    this.emitHud();
  }

  public payGoblinRansom(captiveId: string): void {
    const cap = this.ecosystem.captives.find((c) => c.id === captiveId && !c.rescued);
    if (!cap) return;
    if (this.player.coins < cap.ransomGold) {
      this.showToast(`Need ${cap.ransomGold}g to pay the ransom.`);
      return;
    }
    this.player.coins -= cap.ransomGold;
    cap.rescued = true;
    if (cap.villagerId) this.abductedVillagerIds.delete(cap.villagerId);
    this.village.reputation += 10;
    const tribe = this.ecosystem.goblinTribes.find((t) => t.id === cap.tribeId);
    if (tribe) adjustGoblinTribeRelation(tribe, 12);
    addEcosystemEvent(this.ecosystem, {
      day: this.day,
      kind: 'rescue_success',
      title: `Ransom Paid for ${cap.villagerName}`,
      detail: `Released after paying ${cap.ransomGold}g to ${tribe?.name ?? 'the tribe'}.`,
      source: 'Diplomacy',
    });
    sound.playCoin();
    this.showBanner('levelup', `${cap.villagerName} Released`, 'Ransom honored — she returned safely to Elaria.');
    this.saveGame();
    this.emitHud();
  }

  public requestVillageAlliesForCaptive(captiveId: string): void {
    const cap = this.ecosystem.captives.find((c) => c.id === captiveId && !c.rescued);
    if (!cap) return;
    const guards = this.village.villagers.filter((v) => v.profession === 'guard' && !this.abductedVillagerIds.has(v.id)).length;
    if (guards < 1) {
      this.showToast('Train at least 1 village guard before requesting an allied rescue!');
      return;
    }
    if (this.player.coins < 40) {
      this.showToast('Need 40g to outfit a guard rescue expedition.');
      return;
    }
    this.player.coins -= 40;
    const tribe = this.ecosystem.goblinTribes.find((t) => t.id === cap.tribeId);
    cap.clueFound = true;
    if (Math.random() < Math.min(0.85, 0.4 + guards * 0.16)) {
      cap.rescued = true;
      if (cap.villagerId) this.abductedVillagerIds.delete(cap.villagerId);
      this.village.reputation += 14;
      sound.playAchievement();
      this.showBanner('achievement', 'Allied Rescue Succeeded!', `Elaria guards freed ${cap.villagerName} from ${tribe?.name ?? 'the raiders'}!`);
    } else {
      this.showToast('Guards scouted the camp and revealed its position, but need you to lead the assault!');
      if (tribe) this.pinWorldLocation(tribe.mapTx, tribe.mapTy, `Captive: ${cap.villagerName}`, '#ff6b6b');
    }
    this.saveGame();
    this.emitHud();
  }

  public runElfDiplomacyAction(
    settlementId: string,
    action: 'trade' | 'aid' | 'alliance' | 'peace' | 'war'
  ): void {
    const elfCiv = this.ecosystem.elfCiv;
    if (!elfCiv) return;
    const costMap = { trade: 25, aid: 40, alliance: 60, peace: 50, war: 0 };
    if (this.player.coins < costMap[action]) {
      this.showToast(`Butuh ${costMap[action]}g untuk tindakan diplomasi Elf.`);
      return;
    }
    const res = adjustElfDiplomacy(elfCiv, settlementId, action);
    if (!res.ok) {
      this.showToast(res.message);
      return;
    }
    this.player.coins -= res.goldCost;
    this.civilization.reputations.highElf = Math.max(-100, Math.min(100, (this.civilization.reputations.highElf ?? 25) + res.highElfRep));
    this.civilization.reputations.darkElf = Math.max(-100, Math.min(100, (this.civilization.reputations.darkElf ?? -40) + res.darkElfRep));
    addEcosystemEvent(this.ecosystem, {
      day: this.day,
      kind: 'elf_diplomacy',
      title: action === 'war' ? 'Perang Elf Dimulai!' : 'Diplomasi Elf',
      detail: res.message,
      source: 'Kedutaan',
    });
    sound.playPickup(true);
    this.showToast(res.message);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public discoverElfCaptiveClue(captiveId: string): void {
    const elfCiv = this.ecosystem.elfCiv;
    if (!elfCiv) return;
    const cap = elfCiv.captives.find((c) => c.id === captiveId && (c.status === 'imprisoned' || c.status === 'for_sale'));
    if (!cap) return;
    if (this.player.coins < 15) {
      this.showToast('Butuh 15g untuk menyewa pengintai lokasi penjara Dark Elf.');
      return;
    }
    this.player.coins -= 15;
    cap.clueFound = true;
    const s = elfCiv.settlements.find((x) => x.id === cap.elfSettlementId);
    if (s) {
      s.discovered = true;
      this.pinWorldLocation(s.mapTx, s.mapTy, `Tahanan: ${cap.villagerName}`, '#c75eff');
    }
    this.showToast(`Lokasi ${cap.villagerName} terdeteksi di ${s?.name ?? 'wilayah Dark Elf'}!`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public rescueElfPrisoner(
    captiveId: string,
    method: 'infiltrate' | 'negotiate' | 'assault',
    destination: 'return_village' | 'join_party'
  ): void {
    const elfCiv = this.ecosystem.elfCiv;
    if (!elfCiv) return;
    const highElfAllied = elfCiv.relations.highElf_village === 'allied';
    const res = resolveElfCaptiveRescue(elfCiv, captiveId, method, destination, this.day, {
      playerCoins: this.player.coins,
      playerStamina: this.player.stamina,
      highElfAllied,
    });
    this.player.coins = Math.max(0, this.player.coins - res.goldCost);
    this.player.stamina = Math.max(0, this.player.stamina - res.staminaCost);
    this.player.hp = Math.max(10, this.player.hp - res.hpCost);
    this.civilization.reputations.highElf = Math.max(-100, Math.min(100, (this.civilization.reputations.highElf ?? 25) + res.highElfRepDelta));
    this.civilization.reputations.darkElf = Math.max(-100, Math.min(100, (this.civilization.reputations.darkElf ?? -40) + res.darkElfRepDelta));
    if (!res.ok) {
      this.showToast(res.message);
      this.hudSlowCacheDirty = true;
      this.emitHud();
      return;
    }
    if (res.freedVillagerId) this.abductedVillagerIds.delete(res.freedVillagerId);
    if (res.freedVillagerName) clearFamilyGriefForVillager(this.village.villagers, res.freedVillagerName);
    this.village.reputation = Math.min(100, this.village.reputation + res.villageRepDelta);
    const lwElf = this.ensureLivingWorld();
    adjustMoralAlignment(lwElf, 12, `Menyelamatkan ${res.freedVillagerName ?? 'tahanan'}`);
    adjustFactionRelation(lwElf, 'high_elf', res.highElfRepDelta);
    adjustFactionRelation(lwElf, 'dark_elf', res.darkElfRepDelta);
    adjustFactionRelation(lwElf, 'village', 8);
    addEcosystemEvent(this.ecosystem, {
      day: this.day,
      kind: 'elf_rescue',
      title: `Penyelamatan ${res.freedVillagerName ?? 'Tahanan'}`,
      detail: res.message,
      source: 'Misi Penyelamatan',
    });
    sound.playAchievement();
    this.showBanner('achievement', `${res.freedVillagerName ?? 'Tahanan'} Bebas!`, res.message);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public requestHighElfAid(): void {
    const elfCiv = this.ecosystem.elfCiv;
    if (!elfCiv) return;
    if (elfCiv.relations.highElf_village === 'hostile' || elfCiv.relations.highElf_village === 'at_war') {
      this.showToast('High Elf tidak akan membantu selama hubungan masih bermusuhan.');
      return;
    }
    this.spawnHighElfAidPatrol();
    this.showToast('Penjaga High Elf datang membantu mengamankan Desa Elaria!');
    this.hudSlowCacheDirty = true;
    this.emitHud();
  }

  public ensureBlackMarket() {
    if (!this.ecosystem.blackMarket) {
      this.ecosystem.blackMarket = createInitialBlackMarketState(
        this.world.width,
        this.world.height,
        this.world.seed,
        this.ecosystem.goblinTribes,
        this.world.landmarks
      );
    }
    syncCaptivesFromWorld(this.ecosystem.blackMarket, this.ecosystem, this.village.villagers);
    return this.ecosystem.blackMarket;
  }

  public getBlackMarketPrice(siteId: string, basePrice: number, demandMult: number, side: 'buy' | 'sell', isRareOrIllegal = true) {
    const bm = this.ensureBlackMarket();
    const site = bm.sites.find((s) => s.id === siteId) ?? bm.sites[0];
    return computeDynamicMarketPrice(basePrice, demandMult, side, {
      site,
      bm,
      eco: this.ecosystem,
      civ: this.civilization,
      village: this.village,
      isRareOrIllegal,
    });
  }

  public buyBlackMarketItem(siteId: string, stockId: string): void {
    const bm = this.ensureBlackMarket();
    const site = bm.sites.find((s) => s.id === siteId);
    if (!site || !site.discovered) {
      this.showToast('Pasar gelap ini belum ditemukan.');
      return;
    }
    if (site.raidedCooldownDays > 0) {
      this.showToast(`${site.name} sedang ditutup akibat penggerebekan penjaga!`);
      return;
    }
    if (site.merchant.hostile || bm.network.hostileToPlayer) {
      this.showToast('Pedagang pasar gelap menolak berdagang — jaringan kriminal memusuhimu!');
      return;
    }
    if (site.merchant.fearfulOfGuards) {
      this.showToast('Pedagang ketakutan! Ada penjaga berpatroli di sekitar pasar gelap.');
      return;
    }
    const entry = site.stock.find((st) => st.id === stockId);
    if (!entry || entry.quantity <= 0) {
      this.showToast('Stok barang sudah habis.');
      return;
    }
    const price = computeDynamicMarketPrice(entry.basePrice, entry.demandMultiplier, 'buy', {
      site,
      bm,
      eco: this.ecosystem,
      civ: this.civilization,
      village: this.village,
      isRareOrIllegal: entry.isIllegal || entry.isStolen,
    }).unitPrice;
    if (this.player.coins < price) {
      this.showToast(`Butuh ${price}g untuk membeli ${ITEMS[entry.itemId].name}.`);
      return;
    }
    const added = this.addItem(entry.itemId, 1, false);
    if (added <= 0) {
      this.showToast('Tas penuh!');
      return;
    }
    this.player.coins -= price;
    site.merchant.gold += price;
    site.merchant.met = true;
    site.merchant.trust = Math.min(100, site.merchant.trust + 4);
    entry.quantity -= 1;
    entry.demandMultiplier = Math.min(1.65, Math.round((entry.demandMultiplier + 0.08) * 100) / 100);
    if (entry.itemId === 'secret_intel_scroll' || entry.itemId === 'dungeon_map') {
      bm.network.intelCount += 1;
      const hiddenSite = bm.sites.find((s) => !s.discovered);
      if (hiddenSite) {
        hiddenSite.discovered = true;
        hiddenSite.unlocked = true;
        this.pinWorldLocation(hiddenSite.mapTx, hiddenSite.mapTy, hiddenSite.name, '#c77dff');
        this.showToast(`Intel mengungkap lokasi ${hiddenSite.name}!`);
      }
      const hiddenCap = bm.captives.find((c) => c.status === 'held' && !c.clueFound);
      if (hiddenCap) {
        hiddenCap.clueFound = true;
        this.pinWorldLocation(hiddenCap.mapTx, hiddenCap.mapTy, `Tawanan: ${hiddenCap.name}`, '#ff6b6b');
      }
    }
    adjustCriminalNetwork(bm, 3, 2);
    if (entry.isStolen || entry.isIllegal || ILLEGAL_ITEM_SET.has(entry.itemId)) {
      site.heat = Math.min(100, site.heat + (entry.isStolen ? 10 : 5));
      const wit = createWitnessRecord(bm, {
        crimeType: entry.isStolen ? 'stolen_trade' : 'smuggling',
        description: `Terlihat membeli ${ITEMS[entry.itemId].name} di ${site.name}.`,
        severity: entry.isStolen ? 2 : 1,
        bountyAmount: entry.isStolen ? 65 : 35,
        day: this.day,
        witnessChance: entry.isStolen ? 0.55 : 0.28,
      });
      if (wit) {
        this.showToast(`Waspada! ${wit.witnessName} melihat transaksimu! (Suap penjaga atau tunggu laporan)`);
      } else {
        this.showToast(`Membeli ${ITEMS[entry.itemId].name} seharga ${price}g tanpa saksi.`);
      }
    } else {
      this.showToast(`Membeli ${ITEMS[entry.itemId].name} seharga ${price}g.`);
    }
    sound.playCoin();
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public sellBlackMarketItem(siteId: string, slotIndex: number): void {
    const bm = this.ensureBlackMarket();
    const site = bm.sites.find((s) => s.id === siteId);
    if (!site || !site.discovered) return;
    if (site.raidedCooldownDays > 0 || site.merchant.hostile || bm.network.hostileToPlayer) {
      this.showToast('Pasar gelap sedang tidak menerima penjualan.');
      return;
    }
    if (site.merchant.fearfulOfGuards) {
      this.showToast('Pedagang ketakutan karena penjaga dekat!');
      return;
    }
    const slot = this.inventory[slotIndex];
    if (!slot || slot.count <= 0) return;
    const isIllegal = ILLEGAL_ITEM_SET.has(slot.item) || STOLEN_ITEM_SET.has(slot.item);
    const price = computeDynamicMarketPrice(getItemSellBasePrice(slot.item), 1.05, 'sell', {
      site,
      bm,
      eco: this.ecosystem,
      civ: this.civilization,
      village: this.village,
      isRareOrIllegal: isIllegal || ITEMS[slot.item].rarity === 'rare' || ITEMS[slot.item].rarity === 'epic',
    }).unitPrice;
    if (site.merchant.gold < price) {
      this.showToast(`${site.merchant.name} kehabisan koin (${site.merchant.gold}g).`);
      return;
    }
    const itemName = ITEMS[slot.item].name;
    this.removeItemAt(slotIndex, 1);
    site.merchant.gold -= price;
    this.player.coins += price;
    adjustCriminalNetwork(bm, 2, 1);
    if (isIllegal) {
      site.heat = Math.min(100, site.heat + 6);
      createWitnessRecord(bm, {
        crimeType: 'stolen_trade',
        description: `Terlihat menjual ${itemName} di pasar gelap.`,
        severity: 1,
        bountyAmount: 40,
        day: this.day,
        witnessChance: 0.32,
      });
    }
    sound.playCoin();
    this.showToast(`Menjual ${itemName} di pasar gelap (+${price}g).`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public discoverBlackMarketIntel(): void {
    const bm = this.ensureBlackMarket();
    if (this.player.coins < 50) {
      this.showToast('Butuh 50g untuk membeli informasi pasar gelap dari kontak.');
      return;
    }
    this.player.coins -= 50;
    bm.network.intelCount += 1;
    const hiddenSite = bm.sites.find((s) => !s.discovered);
    if (hiddenSite) {
      hiddenSite.discovered = true;
      hiddenSite.unlocked = true;
      this.pinWorldLocation(hiddenSite.mapTx, hiddenSite.mapTy, hiddenSite.name, '#c77dff');
      addEcosystemEvent(this.ecosystem, {
        day: this.day,
        kind: 'black_market_rumor',
        title: `Lokasi Terungkap: ${hiddenSite.name}`,
        detail: `Koordinat (${hiddenSite.mapTx}, ${hiddenSite.mapTy}) ditandai di peta dunia.`,
        source: 'Kontak Rahasia',
        tx: hiddenSite.mapTx,
        ty: hiddenSite.mapTy,
      });
      this.showToast(`Berhasil! Lokasi ${hiddenSite.name} ditandai di peta.`);
    } else {
      const hiddenCap = bm.captives.find((c) => c.status === 'held' && !c.clueFound);
      if (hiddenCap) {
        hiddenCap.clueFound = true;
        this.pinWorldLocation(hiddenCap.mapTx, hiddenCap.mapTy, `Tawanan: ${hiddenCap.name}`, '#ff6b6b');
        this.showToast(`Lokasi tawanan ${hiddenCap.name} berhasil dilacak!`);
      } else {
        this.showToast('Semua lokasi pasar gelap & tawanan sudah diketahui. Jaringan +4 pengaruh.');
        adjustCriminalNetwork(bm, 2, 4);
      }
    }
    sound.playClick();
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public interactMarketCaptive(
    captiveId: string,
    action: 'free' | 'ransom' | 'negotiate' | 'escape' | 'escort' | 'trade_black_market' | 'buy_slave'
  ): void {
    const bm = this.ensureBlackMarket();
    const cap = bm.captives.find((c) => c.id === captiveId);
    if (!cap || (cap.status !== 'held' && cap.status !== 'escorting')) return;

    const markLinkedResolved = (dest: 'village' | 'freed') => {
      if (cap.linkedVillagerId) this.abductedVillagerIds.delete(cap.linkedVillagerId);
      if (dest === 'village') clearFamilyGriefForVillager(this.village.villagers, cap.name);
      if (cap.linkedEcoCaptiveId) {
        const gc = this.ecosystem.captives.find((x) => x.id === cap.linkedEcoCaptiveId);
        if (gc) gc.rescued = true;
      }
      if (cap.linkedElfCaptiveId && this.ecosystem.elfCiv) {
        const ec = this.ecosystem.elfCiv.captives.find((x) => x.id === cap.linkedElfCaptiveId);
        if (ec) ec.status = 'rescued_village';
      }
    };

    if (action === 'free') {
      if (this.player.stamina < 18) {
        this.showToast('Butuh minimal 18 stamina untuk membebaskan tawanan.');
        return;
      }
      this.player.stamina -= 18;
      this.player.hp = Math.max(10, this.player.hp - 10);
      cap.status = 'escorting';
      cap.clueFound = true;
      markLinkedResolved('freed');
      this.village.reputation = Math.min(100, this.village.reputation + 10);
      if (cap.linkedTribeId) {
        const t = this.ecosystem.goblinTribes.find((x) => x.id === cap.linkedTribeId);
        if (t) adjustGoblinTribeRelation(t, -12);
      }
      bm.network.factionRelations.high_elf = Math.min(100, bm.network.factionRelations.high_elf + (cap.originFaction === 'high_elf' ? 14 : 4));
      this.showToast(`${cap.name} berhasil dibebaskan! Antar kembali ke keluarganya untuk bonus reputasi.`);
    } else if (action === 'ransom') {
      if (this.player.coins < cap.ransomGold) {
        this.showToast(`Butuh ${cap.ransomGold}g untuk membayar tebusan ${cap.name}.`);
        return;
      }
      this.player.coins -= cap.ransomGold;
      cap.status = 'escorting';
      markLinkedResolved('freed');
      this.village.reputation = Math.min(100, this.village.reputation + 8);
      if (cap.linkedTribeId) {
        const t = this.ecosystem.goblinTribes.find((x) => x.id === cap.linkedTribeId);
        if (t) adjustGoblinTribeRelation(t, 12);
      }
      sound.playCoin();
      this.showToast(`Tebusan ${cap.ransomGold}g dibayar! ${cap.name} siap diantar ke keluarga.`);
    } else if (action === 'negotiate') {
      const discount = Math.min(0.45, Math.max(0, bm.network.influence * 0.005 + this.village.reputation * 0.003));
      const cost = Math.max(25, Math.round(cap.ransomGold * (0.65 - discount * 0.5)));
      if (this.player.coins < cost) {
        this.showToast(`Negosiasi butuh biaya damai ${cost}g.`);
        return;
      }
      this.player.coins -= cost;
      cap.status = 'escorting';
      markLinkedResolved('freed');
      this.village.reputation = Math.min(100, this.village.reputation + 9);
      adjustCriminalNetwork(bm, 4, 3);
      this.showToast(`Negosiasi berhasil (${cost}g)! ${cap.name} diserahkan dengan aman.`);
    } else if (action === 'escape') {
      if (this.player.stamina < 24) {
        this.showToast('Butuh 24 stamina untuk membantu pelarian diam-diam.');
        return;
      }
      this.player.stamina -= 24;
      cap.status = 'escorting';
      markLinkedResolved('freed');
      const wit = createWitnessRecord(bm, {
        crimeType: 'prison_break',
        description: `Terlihat membantu ${cap.name} kabur dari tahanan.`,
        severity: 1,
        bountyAmount: 45,
        day: this.day,
        witnessChance: 0.42,
      });
      this.showToast(
        wit
          ? `${cap.name} lolos, tapi ${wit.witnessName} melihatmu!`
          : `${cap.name} berhasil melarikan diri tanpa terdeteksi!`
      );
    } else if (action === 'escort') {
      cap.status = 'returned_family';
      markLinkedResolved('village');
      this.village.reputation = Math.min(100, this.village.reputation + 16);
      this.player.coins += 65;
      if (cap.originFaction === 'high_elf') {
        this.civilization.reputations.highElf = Math.min(100, (this.civilization.reputations.highElf ?? 25) + 15);
      }
      addEcosystemEvent(this.ecosystem, {
        day: this.day,
        kind: 'captive_event',
        title: `${cap.name} Kembali ke Keluarga`,
        detail: `Penduduk berterima kasih atas pengawalanmu (+16 Reputasi Desa, +65g).`,
        source: 'Penyelamatan',
      });
      sound.playAchievement();
      this.showBanner('achievement', `${cap.name} Pulang!`, 'Keluarganya sangat berterima kasih (+16 Rep Desa, +65g).');
    } else if (action === 'trade_black_market') {
      if (bm.network.hostileToPlayer) {
        this.showToast('Jaringan kriminal menolak bertransaksi karena memusuhimu.');
        return;
      }
      cap.status = 'sold_black_market';
      if (cap.linkedVillagerId) this.abductedVillagerIds.add(cap.linkedVillagerId);
      const payout = Math.round(cap.blackMarketValue * (1 + bm.network.influence * 0.004));
      this.player.coins += payout;
      adjustCriminalNetwork(bm, 12, 10);
      bm.network.factionRelations.village = Math.max(-100, bm.network.factionRelations.village - 20);
      bm.network.factionRelations.dark_elf = Math.min(100, bm.network.factionRelations.dark_elf + 10);
      const lwBm = this.ensureLivingWorld();
      adjustMoralAlignment(lwBm, -22, `Menjual tawanan ${cap.name}`);
      adjustFactionRelation(lwBm, 'village', -18);
      adjustFactionRelation(lwBm, 'empire', -12);
      adjustFactionRelation(lwBm, 'dark_elf', 10);
      const wit = createWitnessRecord(bm, {
        crimeType: 'captive_trade',
        description: `Terlibat perdagangan tahanan dewasa (${cap.name}) di pasar gelap.`,
        severity: 3,
        bountyAmount: 140,
        day: this.day,
        witnessChance: 0.72,
      });
      addEcosystemEvent(this.ecosystem, {
        day: this.day,
        kind: 'captive_event',
        title: `Transaksi Pasar Gelap: ${cap.name}`,
        detail: wit
          ? `Menerima ${payout}g. Waspada: ${wit.witnessName} menyaksikan transaksi!`
          : `Menerima ${payout}g tanpa saksi langsung.`,
        source: 'Pasar Gelap',
      });
      sound.playCoin();
      this.showToast(
        wit
          ? `Transaksi +${payout}g. Saksi ${wit.witnessName} berlari melapor!`
          : `Transaksi pasar gelap +${payout}g (Reputasi kriminal +12).`
      );
    } else if (action === 'buy_slave') {
      if (bm.network.hostileToPlayer) {
        this.showToast('Jaringan kriminal menolak menjual budak karena memusuhimu.');
        return;
      }
      const price = Math.max(90, Math.round(cap.blackMarketValue * 1.15));
      if (this.player.coins < price) {
        this.showToast(`Butuh ${price}g untuk membeli ${cap.name} sebagai budak.`);
        return;
      }
      this.player.coins -= price;
      cap.status = 'sold_black_market';
      markLinkedResolved('freed');
      const linkedV = cap.linkedVillagerId
        ? this.village.villagers.find((x) => x.id === cap.linkedVillagerId)
        : undefined;
      if (linkedV) {
        linkedV.enslavedByPlayer = true;
        linkedV.abductedByPlayer = false;
        linkedV.livesAtPlayerHome = true;
        linkedV.originVillageId = cap.originFaction || 'black_market';
        linkedV.originVillageName = cap.originName || 'Pasar Gelap';
        linkedV.slaveTask = linkedV.slaveTask ?? 'farm';
        if (!Array.isArray(linkedV.slaveStash)) linkedV.slaveStash = [];
      } else {
        const safe = this.findSafeTeleportSpot(
          (this.village.centerTx + 0.5) * TILE_SIZE,
          (this.village.centerTy + 2.2) * TILE_SIZE
        );
        const prof: Villager['profession'] = cap.originFaction === 'goblin' ? 'guard' : 'farmer';
        createEnslavedVillager(this.village, {
          name: cap.name,
          profession: prof,
          originVillageId: cap.originFaction || 'black_market',
          originVillageName: cap.originName || 'Pasar Gelap',
          x: safe.x,
          y: safe.y,
          task: 'farm',
        });
      }
      const lwBm = this.ensureLivingWorld();
      adjustCriminalNetwork(bm, 8, 6);
      adjustMoralAlignment(lwBm, -18, `Membeli budak ${cap.name} di Pasar Gelap`);
      sound.playCoin();
      this.showBanner('raid', `${cap.name} Dibeli`, `Budak asal ${cap.originName} kini bisa diperintah sebagai Pekerja atau Pengawal.`);
    }
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public buyWorldNpcAsSlave(npcId: string): void {
    const wPop = this.ecosystem.livingWorld?.worldPopulation;
    if (!wPop) return;
    const npc = wPop.npcs.find((n) => n.id === npcId && n.alive);
    if (!npc) return;
    if (npc.settlementKind === 'player_village') {
      this.showToast('Gunakan Segel Perbudakan di menu Warga untuk desa asal.');
      return;
    }
    if (
      npc.role === 'child' ||
      npc.lifeStage === 'child' ||
      npc.role === 'emperor' ||
      npc.role === 'monarch' ||
      npc.role === 'village_chief'
    ) {
      this.showToast('NPC ini tidak dapat dibeli sebagai budak.');
      return;
    }
    const rolePriceBonus =
      npc.role === 'guard' || npc.role === 'soldier' || npc.role === 'goblin_warrior' || npc.role === 'elf_archer'
        ? 65
        : npc.role === 'blacksmith' || npc.role === 'merchant' || npc.role === 'alchemist'
          ? 45
          : npc.role === 'farmer' || npc.role === 'woodcutter' || npc.role === 'artisan'
            ? 20
            : 30;
    const diplo = getNpcDiplomacyRelation(
      npc,
      this.ecosystem.livingWorld,
      this.ecosystem.empire,
      this.ecosystem.elfCiv,
      this.ecosystem.goblinTribes
    );
    const diploAdj = diplo < -25 ? 35 : diplo > 40 ? -15 : 0;
    const price = Math.max(95, 115 + rolePriceBonus + diploAdj);
    if (this.player.coins < price) {
      this.showToast(`Butuh ${price}g untuk membeli ${npc.name} sebagai budak.`);
      return;
    }
    this.player.coins -= price;
    const originName = this.getSettlementNameById(npc.settlementId);
    const mappedProf: Villager['profession'] =
      npc.role === 'guard' || npc.role === 'soldier' || npc.role === 'goblin_warrior' || npc.role === 'elf_archer' || npc.role === 'hunter'
        ? 'guard'
        : npc.role === 'blacksmith' || npc.role === 'weaponsmith'
          ? 'blacksmith'
          : npc.role === 'merchant' || npc.role === 'wandering_trader'
            ? 'merchant'
            : npc.role === 'cook' || npc.role === 'food_seller'
              ? 'cook'
              : npc.role === 'fisherman'
                ? 'fisherman'
                : npc.role === 'artisan' || npc.role === 'woodcutter'
                  ? 'carpenter'
                  : 'farmer';
    const spawnPos = this.findSafeTeleportSpot(this.player.x + 28, this.player.y + 16);
    // Remove source world NPC cleanly so there is zero name/entity duplication
    npc.alive = false;
    const created = createEnslavedVillager(this.village, {
      name: npc.name,
      profession: mappedProf,
      originVillageId: npc.settlementId,
      originVillageName: originName,
      x: spawnPos.x,
      y: spawnPos.y,
      task: mappedProf === 'guard' ? 'bodyguard' : 'farm',
    });
    const lw = this.ensureLivingWorld();
    adjustMoralAlignment(lw, -14, `Membeli budak ${npc.name} dari ${originName}`);
    adjustFactionRelation(lw, npc.faction, -6);
    this.activeWorldNpcId = null;
    this.villagersHudDirty = true;
    this.hudSlowCacheDirty = true;
    sound.playCoin();
    this.showBanner('raid', `${created.name} Bergabung (Budak)`, `Asal ${originName} · Mode awal: ${created.slaveTask === 'bodyguard' ? 'Pengawal' : 'Pekerja Kebun'}.`);
    this.saveGame();
    this.emitHud();
  }

  public bribeGuard(witnessId?: string): void {
    const bm = this.ensureBlackMarket();
    if (witnessId) {
      const w = bm.witnesses.find((x) => x.id === witnessId && !x.reported && !x.silenced);
      if (!w) return;
      const cost = 45 + w.severity * 25;
      if (this.player.coins < cost) {
        this.showToast(`Butuh ${cost}g untuk membungkam ${w.witnessName}.`);
        return;
      }
      this.player.coins -= cost;
      w.silenced = true;
      adjustCriminalNetwork(bm, 3, 2);
      this.showToast(`${w.witnessName} berhasil dibungkam (${cost}g).`);
    } else {
      const cost = Math.max(60, Math.round(bm.bountyGold * 0.85));
      if (bm.bountyGold <= 0 && bm.crimeHeat <= 0) {
        this.showToast('Tidak ada status buronan atau catatan kriminal aktif.');
        return;
      }
      if (this.player.coins < cost) {
        this.showToast(`Butuh ${cost}g untuk menyuap penjaga kota.`);
        return;
      }
      this.player.coins -= cost;
      bm.bountyGold = 0;
      bm.crimeHeat = Math.max(0, bm.crimeHeat - 40);
      this.crimeAlertTimer = 0;
      bm.witnesses.forEach((w) => {
        if (!w.reported) w.silenced = true;
      });
      this.showToast(`Penjaga disuap (${cost}g)! Buronan & siaga kejahatan dibersihkan.`);
    }
    sound.playCoin();
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public handlePlayerArrest(): void {
    const bm = this.ensureBlackMarket();
    if (bm.bountyGold <= 0 && bm.crimeHeat < 25) {
      this.showToast('Tidak ada surat penangkapan aktif terhadapmu.');
      return;
    }
    const fine = Math.min(this.player.coins, Math.max(50, bm.bountyGold));
    this.player.coins = Math.max(0, this.player.coins - fine);
    bm.bountyGold = 0;
    bm.crimeHeat = 0;
    bm.arrestsCount += 1;
    this.crimeAlertTimer = 0;
    this.village.reputation = Math.min(100, this.village.reputation + 8);
    bm.witnesses.forEach((w) => {
      w.reported = true;
    });
    addEcosystemEvent(this.ecosystem, {
      day: this.day,
      kind: 'guard_arrest',
      title: 'Penangkapan & Denda Kota',
      detail: `Penjaga menyita denda ${fine}g dan membersihkan surat penangkapan.`,
      source: 'Penjaga Kota',
    });
    this.showBanner('raid', 'Ditangkap Penjaga!', `Membayar denda ${fine}g. Catatan kriminal dibersihkan.`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public attackBlackMarketMerchant(siteId: string): void {
    const bm = this.ensureBlackMarket();
    const site = bm.sites.find((s) => s.id === siteId);
    if (!site) return;
    site.merchant.hostile = true;
    site.merchant.trust = Math.max(-100, site.merchant.trust - 60);
    site.heat = Math.min(100, site.heat + 25);
    adjustCriminalNetwork(bm, -45, -10);
    this.village.reputation = Math.min(100, this.village.reputation + 10);
    this.player.coins += 85;
    addEcosystemEvent(this.ecosystem, {
      day: this.day,
      kind: 'black_market_raid',
      title: `Serangan ke ${site.name}`,
      detail: `Jaringan kriminal kini memusuhimu! (+85g rampasan, +10 Rep Desa).`,
      source: 'Tindakan Pemain',
    });
    sound.playHit();
    this.showToast(`Menyerang ${site.merchant.name}! Jaringan kriminal menjadi musuh.`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public claimSmugglerRoute(routeId: string): void {
    const bm = this.ensureBlackMarket();
    const route = bm.network.smugglerRoutes.find((r) => r.id === routeId);
    if (!route || route.controlled) return;
    if (this.player.coins < route.unlockCost) {
      this.showToast(`Butuh ${route.unlockCost}g untuk menguasai ${route.name}.`);
      return;
    }
    this.player.coins -= route.unlockCost;
    route.controlled = true;
    adjustCriminalNetwork(bm, 10, 14);
    this.pinWorldLocation(route.mapTx, route.mapTy, route.name, '#f5b041');
    sound.playAchievement();
    this.showToast(`Menguasai ${route.name}! (+${route.dailyIncome}g/hari).`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public upgradeCriminalHideout(): void {
    const bm = this.ensureBlackMarket();
    if (bm.network.hideoutLevel >= 3) {
      this.showToast('Markas persembunyian sudah level maksimal (Lv 3).');
      return;
    }
    const cost = [180, 320, 520][bm.network.hideoutLevel];
    if (this.player.coins < cost) {
      this.showToast(`Butuh ${cost}g untuk mengembangkan markas ke Lv ${bm.network.hideoutLevel + 1}.`);
      return;
    }
    this.player.coins -= cost;
    bm.network.hideoutLevel += 1;
    adjustCriminalNetwork(bm, 8, 12);
    this.pinWorldLocation(bm.network.hideoutTx, bm.network.hideoutTy, `Markas Lv.${bm.network.hideoutLevel}`, '#ffd97d');
    sound.playAchievement();
    this.showToast(`Markas ditingkatkan ke Lv ${bm.network.hideoutLevel}! Bonus penghindaran saksi & diskon aktif.`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public completeCriminalJob(jobId: string): void {
    const bm = this.ensureBlackMarket();
    const job = bm.network.jobs.find((j) => j.id === jobId && !j.completed);
    if (!job) return;
    if (job.costItem && job.costCount && this.countItem(job.costItem) < job.costCount) {
      this.showToast(`Butuh ${job.costCount}x ${ITEMS[job.costItem].name} untuk menyelesaikan kontrak.`);
      return;
    }
    if (job.goldCost && this.player.coins < job.goldCost) {
      this.showToast(`Butuh ${job.goldCost}g untuk menyelesaikan kontrak.`);
      return;
    }
    if (job.costItem && job.costCount) this.consumeItem(job.costItem, job.costCount);
    if (job.goldCost) this.player.coins -= job.goldCost;
    this.player.coins += job.rewardGold;
    job.completed = true;
    adjustCriminalNetwork(bm, job.rewardRep, job.rewardInfluence);
    sound.playCoin();
    this.showToast(`Kontrak selesai! +${job.rewardGold}g, +${job.rewardInfluence} Pengaruh Kriminal.`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public negotiateGoblinTribe(tribeId: string): void {
    const tribe = this.ecosystem.goblinTribes.find((t) => t.id === tribeId);
    if (!tribe) return;
    if (this.player.coins < 30) {
      this.showToast('Need 30g for diplomatic emissary supplies.');
      return;
    }
    this.player.coins -= 30;
    adjustGoblinTribeRelation(tribe, 18);
    tribe.discovered = true;
    sound.playClick();
    this.showToast(`Negotiated truce with ${tribe.name}! Relations: ${tribe.relationScore} (${tribe.disposition}).`);
    this.saveGame();
    this.emitHud();
  }

  public giftGoblinTribe(tribeId: string): void {
    const tribe = this.ecosystem.goblinTribes.find((t) => t.id === tribeId);
    if (!tribe) return;
    if (this.countItem('cooked_meat') >= 2) {
      this.consumeItem('cooked_meat', 2);
      tribe.food += 12;
      adjustGoblinTribeRelation(tribe, 20);
      this.showToast(`Gifted cooked meat to ${tribe.name}! (+20 Relation)`);
    } else if (this.countItem('berry') >= 5) {
      this.consumeItem('berry', 5);
      tribe.food += 8;
      adjustGoblinTribeRelation(tribe, 12);
      this.showToast(`Gifted berries to ${tribe.name}! (+12 Relation)`);
    } else {
      this.showToast('Need 2 Cooked Meat or 5 Berries to gift.');
      return;
    }
    sound.playCoin();
    this.saveGame();
    this.emitHud();
  }

  public requestTradeWithGoblinTribe(tribeId: string): void {
    if (this.tradeProcessing) return;
    const tribe = this.ecosystem.goblinTribes.find((t) => t.id === tribeId);
    if (!tribe) return;
    if (tribe.disposition === 'aggressive') {
      this.showToast(`${tribe.name} masih bermusuhan! Beri hadiah atau negosiasi dulu.`);
      return;
    }
    const err =
      this.player.coins < 26
        ? 'Butuh 26g untuk barter bijih besi goblin.'
        : this.getAvailableSpace('iron_ore') < 3
          ? 'Ruang inventory tidak cukup (butuh 3 slot/ruang Iron Ore).'
          : undefined;
    this.pendingTrade = {
      id: `trade_${this.tradeSeq++}`,
      kind: 'buy_goblin',
      itemId: 'iron_ore',
      quantity: 1,
      maxQuantity: 1,
      unitPrice: 26,
      totalPrice: 26,
      currentGold: this.player.coins,
      resultingGold: this.player.coins - 26,
      tribeId: tribe.id,
      merchantName: `${tribe.name} (Barter 3× Iron Ore)`,
      isRareOrImportant: false,
      requiresExtraConfirm: false,
      warningReasons: [],
      status: 'pending',
      errorMessage: err,
    };
    sound.playClick();
    this.emitHud();
  }

  public tradeWithGoblinTribe(tribeId: string): void {
    this.requestTradeWithGoblinTribe(tribeId);
  }

  // ---- MAGIC & GHOST ARMY SUMMONING SYSTEM ----
  public grantMagicProgression(xp: number, relicName?: string): void {
    let unlockedRelicGhost: GhostKind | null = null;
    if (relicName) {
      if (!this.magic.books.includes(relicName) && !this.magic.runes.includes(relicName) && !this.magic.artifacts.includes(relicName)) {
        if (relicName.toLowerCase().includes('book')) this.magic.books.push(relicName);
        else if (relicName.toLowerCase().includes('rune')) this.magic.runes.push(relicName);
        else this.magic.artifacts.push(relicName);

        for (const k of GHOST_ORDER) {
          const def = GHOST_DEFS[k];
          if (def.unlockBookOrArtifact === relicName && !this.magic.unlockedGhosts.includes(k)) {
            this.magic.unlockedGhosts.push(k);
            unlockedRelicGhost = k;
          }
        }
        this.showBanner('rare', `Menemukan ${relicName}!`, unlockedRelicGhost ? `Jenis hantu baru terbuka: ${GHOST_DEFS[unlockedRelicGhost].name}!` : 'Kekuatan sihir meningkat!');
      }
    }
    const { leveledUp, newUnlocks } = grantMagicXp(this.magic, xp);
    if (leveledUp) {
      this.player.maxMana = 100 + this.magic.maxManaBonus;
      this.player.mana = Math.min(this.player.maxMana, this.player.mana + 30);
      sound.playAchievement();
      const extra = newUnlocks.length > 0 ? ` Terbuka: ${newUnlocks.map((u) => GHOST_DEFS[u].name).join(', ')}!` : '';
      this.showBanner('levelup', `Magic Level ${this.magic.level}!`, `Max Mana naik ke ${this.player.maxMana}.${extra}`);
      void this.saveGame({ reason: 'magic_level_up' });
    } else if (unlockedRelicGhost) {
      void this.saveGame({ reason: 'ghost_unlock' });
    }
  }

  public summonGhost(kind: GhostKind): boolean {
    const nowMs = Date.now();
    // Anti double-tap protection
    if (nowMs - this.lastSummonPressMs < 240) return false;
    this.lastSummonPressMs = nowMs;

    if (this.mode !== 'PLAYING' || this.player.hp <= 0) return false;
    const def = GHOST_DEFS[kind];
    if (!def) return false;
    if (!this.magic.unlockedGhosts.includes(kind)) {
      this.showToast(`${def.name} belum terbuka! (${def.unlockHint})`);
      sound.playCancel();
      return false;
    }
    const maxActive = getMaxActiveGhosts(this.magic.level);
    if (this.activeGhosts.length >= maxActive) {
      this.showToast(`Batas pasukan tercapai (${this.activeGhosts.length}/${maxActive})! Tingkatkan Magic Level.`);
      sound.playCancel();
      return false;
    }
    const cdLeft = Math.max(this.magic.cooldowns[kind] ?? 0, this.magic.globalCooldown ?? 0);
    if (cdLeft > 0.05) {
      this.showToast(`${def.name} sedang cooldown (${cdLeft.toFixed(1)}s).`);
      sound.playCancel();
      return false;
    }
    if (this.player.mana < def.manaCost) {
      this.showToast(`Mana tidak cukup! Butuh ${def.manaCost} MP.`);
      sound.playCancel();
      return false;
    }

    const angle = Math.random() * Math.PI * 2;
    const sx = this.player.x + Math.cos(angle) * 32;
    const sy = this.player.y + Math.sin(angle) * 26;
    const ghost = createGhostUnit(
      kind,
      sx,
      sy,
      this.magic.level,
      this.magic.command,
      this.magic.defendX ?? this.player.x,
      this.magic.defendY ?? this.player.y
    );

    this.player.mana = Math.max(0, this.player.mana - def.manaCost);
    this.magic.cooldowns[kind] = def.cooldown;
    this.magic.globalCooldown = 1.0;
    this.magic.totalSummoned += 1;
    this.activeGhosts.push(ghost);
    this.grantMagicProgression(14);
    sound.playSummonGhost(this.lowFx);
    if (!this.lowFx) {
      this.spawnParticles(sx, sy - 10, def.color, 12, 62);
    }
    this.spawnFloatingText(sx, sy - 30, `Summon ${def.name}!`, def.color);
    this.showToast(`${def.name} dipanggil! (${this.activeGhosts.length}/${maxActive})`);
    void this.saveGame({ reason: 'ghost_summoned' });
    this.emitHud();
    return true;
  }

  public setGhostCommand(cmd: GhostCommand): void {
    this.magic.command = cmd;
    if (cmd === 'defend') {
      this.magic.defendX = this.player.x;
      this.magic.defendY = this.player.y;
    }
    for (let i = 0; i < this.activeGhosts.length; i++) {
      const g = this.activeGhosts[i];
      g.command = cmd;
      if (cmd === 'defend') {
        g.defendX = this.player.x;
        g.defendY = this.player.y;
      }
    }
    sound.playClick();
    this.showToast(
      cmd === 'follow'
        ? 'Pasukan hantu: FOLLOW (Mengikuti pemain)'
        : cmd === 'defend'
          ? 'Pasukan hantu: DEFEND (Menjaga area ini)'
          : 'Pasukan hantu: ATTACK (Menyerang musuh)'
    );
    void this.saveGame({ reason: 'ghost_command' });
    this.emitHud();
  }

  public dismissGhost(ghostId?: string): void {
    if (!ghostId) {
      if (this.activeGhosts.length === 0) return;
      this.activeGhosts = [];
      this.ghostProjectiles = [];
      sound.playGhostDespawn();
      this.showToast('Semua pasukan hantu dipulangkan.');
    } else {
      const idx = this.activeGhosts.findIndex((g) => g.id === ghostId);
      if (idx === -1) return;
      this.activeGhosts.splice(idx, 1);
      sound.playGhostDespawn();
      this.showToast('Pasukan hantu dipulangkan.');
    }
    void this.saveGame({ reason: 'ghost_dismiss' });
    this.emitHud();
  }

  private updateMagicAndGhostArmy(dt: number): void {
    // Tick cooldowns smoothly
    if (this.magic.globalCooldown > 0) {
      this.magic.globalCooldown = Math.max(0, this.magic.globalCooldown - dt);
    }
    for (const k of GHOST_ORDER) {
      if (this.magic.cooldowns[k] > 0) {
        this.magic.cooldowns[k] = Math.max(0, this.magic.cooldowns[k] - dt);
      }
    }

    // Regenerate Mana gently (faster indoors / resting / safe zone)
    this.player.maxMana = Math.max(100, 100 + this.magic.maxManaBonus);
    if (this.player.mana < this.player.maxMana) {
      const regen = this.player.sitting ? 10 : this.activeInteriorId || this.isInSafeZone(this.player.x, this.player.y) ? 6.5 : 3.6;
      this.player.mana = Math.min(this.player.maxMana, this.player.mana + regen * dt);
    }

    // Decay last-attacker timer for Ghost Summon threat prioritization
    if (this.lastAttackerTimer > 0) {
      this.lastAttackerTimer = Math.max(0, this.lastAttackerTimer - dt);
      if (this.lastAttackerTimer <= 0) {
        this.lastAttackerMonsterId = null;
        this.lastAttackerStalker = false;
      }
    }

    // Pause ghost combat when safely indoors (just gently tick durations)
    if (this.activeGhosts.length > 0 && !this.activeInteriorId) {
      let ghostLost = false;
      const hostileElfTargets = this.activeElves
        .filter((e) => e.hp > 0 && (e.isRaider || e.faction === 'dark_elf'))
        .map((e) => {
          const s = this.ecosystem.elfCiv?.settlements.find((x) => x.id === e.settlementId);
          const hostile = e.isRaider || s?.diplomacy === 'hostile' || s?.diplomacy === 'at_war';
          return { id: e.id, x: e.x, y: e.y, hp: e.hp, isRaider: e.isRaider, hostile: Boolean(hostile) };
        })
        .filter((e) => e.hostile);
      const dragonTargets = this.ecosystem.dragons
        .filter((d) => d.state === 'attacking' && d.hp > 0)
        .map((d) => ({
          id: d.id,
          x: (d.tx + 0.5) * TILE_SIZE,
          y: (d.ty + 0.5) * TILE_SIZE,
          hp: d.hp,
          state: d.state,
        }));

      stepGhostArmy(
        this.activeGhosts,
        dt,
        this.player.x,
        this.player.y,
        this.monsters,
        this.activeGoblins,
        {
          onMeleeHitMonster: (m, dmg, _gx, _gy, ghost) => {
            this.applyGhostDamageToMonster(m, dmg, ghost.kind);
          },
          onMeleeHitGoblin: (gb, dmg, _gx, _gy, ghost) => {
            this.applyGhostDamageToGoblin(gb, dmg, ghost.kind);
          },
          onMeleeHitStalker: (dmg, _gx, _gy, ghost) => {
            this.applyGhostDamageToStalker(dmg, ghost.kind);
          },
          onMeleeHitElf: (et, dmg, _gx, _gy, ghost) => {
            const real = this.activeElves.find((e) => e.id === et.id);
            if (real) this.applyGhostDamageToElf(real, dmg, ghost.kind);
          },
          onMeleeHitDragon: (dtgt, dmg, _gx, _gy, ghost) => {
            this.applyGhostDamageToDragon(dtgt.id, dmg, ghost.kind);
          },
          onSpawnProjectile: (proj) => {
            if (this.ghostProjectiles.length < MAX_GHOST_PROJECTILES) {
              this.ghostProjectiles.push(proj);
            }
          },
          onGhostDespawn: (ghost, reason) => {
            ghostLost = true;
            sound.playGhostDespawn();
            if (!this.lowFx) {
              this.spawnParticles(ghost.x, ghost.y - 8, GHOST_DEFS[ghost.kind].color, 7, 45);
            }
            if (reason === 'defeated') {
              this.showToast(`${GHOST_DEFS[ghost.kind].name} gugur dalam pertempuran!`);
            }
          },
          onAttackSound: (kind) => {
            sound.playGhostAttack(kind);
          },
        },
        {
          stalker: this.stalker,
          elves: hostileElfTargets,
          dragons: dragonTargets,
          lastAttackerMonsterId: this.lastAttackerMonsterId,
          lastAttackerStalker: this.lastAttackerStalker,
        }
      );
      if (ghostLost) {
        void this.saveGame({ reason: 'ghost_lost' });
      }
    } else if (this.activeGhosts.length > 0 && this.activeInteriorId) {
      // Gently follow player inside house without attacking
      for (let i = 0; i < this.activeGhosts.length; i++) {
        const g = this.activeGhosts[i];
        g.remainingDuration -= dt;
        if (g.remainingDuration <= 0) {
          this.activeGhosts.splice(i, 1);
          i--;
          sound.playGhostDespawn();
        } else {
          const ang = (i / Math.max(1, this.activeGhosts.length)) * Math.PI * 2;
          g.x += (this.player.x + Math.cos(ang) * 28 - g.x) * Math.min(1, dt * 4);
          g.y += (this.player.y + Math.sin(ang) * 22 - g.y) * Math.min(1, dt * 4);
        }
      }
    }

    // Step spectral energy projectiles (hostiles ONLY — including Stalker & Dark Elf raiders!)
    for (let i = this.ghostProjectiles.length - 1; i >= 0; i--) {
      const p = this.ghostProjectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) {
        this.ghostProjectiles.splice(i, 1);
        continue;
      }
      let hit = false;
      if (this.stalker && this.stalker.active && Math.hypot(this.stalker.x - p.x, this.stalker.y - 12 - p.y) <= 24 + p.radius) {
        hit = true;
        this.applyGhostDamageToStalker(p.damage, p.kind === 'orb' ? 'mage' : 'archer');
      }
      if (!hit) {
        for (let mi = this.monsters.length - 1; mi >= 0; mi--) {
          const m = this.monsters[mi];
          if (!m || m.hp <= 0) continue;
          if (Math.hypot(m.x - p.x, m.y - 10 - p.y) <= 18 + p.radius) {
            hit = true;
            if (p.aoeRadius > 0) {
              this.applyGhostAoeDamage(p.x, p.y, p.aoeRadius, p.damage);
            } else {
              this.applyGhostDamageToMonster(m, p.damage, 'archer');
            }
            break;
          }
        }
      }
      if (!hit) {
        for (let gi = this.activeGoblins.length - 1; gi >= 0; gi--) {
          const gb = this.activeGoblins[gi];
          if (!gb || gb.hp <= 0 || (!gb.isRaider && gb.disposition !== 'aggressive')) continue;
          if (Math.hypot(gb.x - p.x, gb.y - 10 - p.y) <= 18 + p.radius) {
            hit = true;
            if (p.aoeRadius > 0) {
              this.applyGhostAoeDamage(p.x, p.y, p.aoeRadius, p.damage);
            } else {
              this.applyGhostDamageToGoblin(gb, p.damage, 'archer');
            }
            break;
          }
        }
      }
      if (!hit) {
        for (let ei = this.activeElves.length - 1; ei >= 0; ei--) {
          const e = this.activeElves[ei];
          if (!e || e.hp <= 0 || !e.isRaider) continue;
          if (Math.hypot(e.x - p.x, e.y - 10 - p.y) <= 18 + p.radius) {
            hit = true;
            this.applyGhostDamageToElf(e, p.damage, p.kind === 'orb' ? 'mage' : 'archer');
            break;
          }
        }
      }
      if (hit) {
        this.ghostProjectiles.splice(i, 1);
      }
    }
  }

  private applyGhostAoeDamage(x: number, y: number, radius: number, dmg: number): void {
    const rSq = radius * radius;
    if (!this.lowFx) this.spawnParticles(x, y, '#df8aff', 8, 60);
    for (let mi = this.monsters.length - 1; mi >= 0; mi--) {
      const m = this.monsters[mi];
      if (!m || m.hp <= 0) continue;
      const dx = m.x - x;
      const dy = m.y - y;
      if (dx * dx + dy * dy <= rSq) {
        this.applyGhostDamageToMonster(m, dmg, 'mage');
      }
    }
    for (let gi = this.activeGoblins.length - 1; gi >= 0; gi--) {
      const gb = this.activeGoblins[gi];
      if (!gb || gb.hp <= 0 || (!gb.isRaider && gb.disposition !== 'aggressive')) continue;
      const dx = gb.x - x;
      const dy = gb.y - y;
      if (dx * dx + dy * dy <= rSq) {
        this.applyGhostDamageToGoblin(gb, dmg, 'mage');
      }
    }
  }

  private applyGhostDamageToMonster(m: Monster, dmg: number, kind: GhostKind): void {
    const idx = this.monsters.indexOf(m);
    if (idx === -1 || m.hp <= 0) return;
    m.hp -= dmg;
    m.hurtTimer = 0.14;
    m.aggro = true;
    this.spawnFloatingText(m.x, m.y - 28, `-${dmg}`, GHOST_DEFS[kind].color);
    if (!this.lowFx) this.spawnParticles(m.x, m.y - 10, GHOST_DEFS[kind].color, 4, 42);
    if (m.hp <= 0) {
      const def = MONSTER_DEFS[m.kind];
      this.magic.totalKillsByGhosts += 1;
      this.journal.totalSlain += 1;
      this.advanceQuest('slay', undefined, 1);
      this.grantMagicProgression(def.isBoss ? 75 : 16, def.isBoss ? 'Spellbook of the Veil' : undefined);
      this.player.coins += def.isBoss ? 80 : 12;
      if (def.isBoss) {
        this.journal.bossesDefeated += 1;
        this.showBanner('boss', `${def.name} Dikalahkan!`, 'Pasukan Hantu membantumu mengalahkan boss!');
      }
      this.monsters.splice(idx, 1);
      sound.playBreak();
    }
  }

  private applyGhostDamageToGoblin(gb: ActiveGoblin, dmg: number, kind: GhostKind): void {
    const idx = this.activeGoblins.indexOf(gb);
    if (idx === -1 || gb.hp <= 0) return;
    gb.hp -= dmg;
    gb.hurtTimer = 0.14;
    this.spawnFloatingText(gb.x, gb.y - 26, `-${dmg}`, GHOST_DEFS[kind].color);
    if (gb.hp <= 0) {
      this.magic.totalKillsByGhosts += 1;
      this.player.coins += gb.role === 'chief' ? 25 : 8;
      this.grantMagicProgression(gb.role === 'chief' ? 30 : 12);
      this.activeGoblins.splice(idx, 1);
      sound.playBreak();
    }
  }

  private applyGhostDamageToStalker(dmg: number, kind: GhostKind): void {
    if (!this.stalker || !this.stalker.active) return;
    this.stalker.hp -= dmg;
    this.stalker.hurtTimer = 0.2;
    this.stalker.behavior = 'recoiling';
    this.spawnFloatingText(this.stalker.x, this.stalker.y - 46, `-${dmg}`, GHOST_DEFS[kind].color);
    if (!this.lowFx) this.spawnParticles(this.stalker.x, this.stalker.y - 20, '#b88aff', 6, 55);
    if (this.stalker.hp <= 0) {
      this.magic.totalKillsByGhosts += 1;
      this.spawnDrop('shadow_relic', 1, this.stalker.x, this.stalker.y);
      this.spawnDrop('crystal', 2, this.stalker.x, this.stalker.y);
      this.stalker = null;
      this.lastAttackerStalker = false;
      this.journal.stalkerSurvived += 1;
      this.unlockAchievement('stalker_survive');
      this.grantMagicProgression(50);
      this.showBanner('boss', 'The Stalker Banished!', 'Pasukan Ghost berhasil mengusir bayangan hitam!');
    }
  }

  private applyGhostDamageToElf(e: ActiveElfNpc, dmg: number, kind: GhostKind): void {
    const idx = this.activeElves.indexOf(e);
    if (idx === -1 || e.hp <= 0) return;
    e.hp -= dmg;
    e.hurtTimer = 0.14;
    this.spawnFloatingText(e.x, e.y - 28, `-${dmg}`, GHOST_DEFS[kind].color);
    if (e.hp <= 0) {
      this.magic.totalKillsByGhosts += 1;
      this.player.coins += 18;
      this.grantMagicProgression(18);
      const wasRaider = e.isRaider;
      const sid = e.settlementId;
      this.activeElves.splice(idx, 1);
      if (wasRaider && this.ecosystem.elfCiv?.activeRaidSettlementId === sid) {
        if (!this.activeElves.some((o) => o.isRaider && o.settlementId === sid)) {
          this.ecosystem.elfCiv.activeRaidSettlementId = null;
        }
      }
      sound.playBreak();
    }
  }

  private applyGhostDamageToDragon(dragonId: string, dmg: number, kind: GhostKind): void {
    const d = this.ecosystem.dragons.find((x) => x.id === dragonId);
    if (!d || d.hp <= 0 || d.state === 'dead') return;
    d.hp -= dmg;
    this.spawnFloatingText((d.tx + 0.5) * TILE_SIZE, (d.ty + 0.5) * TILE_SIZE - 40, `-${dmg}`, GHOST_DEFS[kind].color);
    if (d.hp <= 0) {
      d.hp = 0;
      d.state = 'dead';
      d.respawnDay = this.day + 10;
      if (this.ecosystem.activeDragonDisasterId === d.id) this.ecosystem.activeDragonDisasterId = null;
      this.magic.totalKillsByGhosts += 1;
      this.grantMagicProgression(80);
      const lwGd = this.ensureLivingWorld();
      const gdHonor = grantImperialHonorAward(lwGd, `${d.id}_g${d.generation}`, d.name, 'dragon', this.day);
      if (gdHonor.awarded) {
        this.player.coins += gdHonor.rewardGold;
        this.addItem(gdHonor.bonusItem, 1, false);
        this.showBanner('achievement', `${d.name} Dikalahkan!`, `${gdHonor.title} — +${gdHonor.rewardGold}g & Aura Pahlawan 4 Hari!`);
      }
      sound.playAchievement();
    }
  }

  public ensureLivingWorld(): LivingWorldState {
    if (!this.ecosystem.livingWorld) {
      this.ecosystem.livingWorld = createInitialLivingWorldState(this.world.width, this.world.height, this.world.seed);
    }
    return this.ecosystem.livingWorld;
  }

  public talkToRegionalNpc(npcId: string): void {
    const lw = this.ensureLivingWorld();
    const npc = lw.npcs.find((n) => n.id === npcId && n.alive);
    if (!npc) return;
    const fac = lw.factions.find((f) => f.id === npc.faction);
    if (fac && fac.playerRelation <= -50) {
      this.showToast(`${npc.name} menolak bicara karena hubungan dengan ${fac.name} sedang bermusuhan.`);
      return;
    }
    npc.playerAttitude = Math.min(100, npc.playerAttitude + 2);
    const auraNote = isHeroAuraActive(lw, this.day) ? ' (Terkesan oleh Aura Pahlawanmu!)' : '';
    const moralNote =
      lw.moralAlignment.label === 'baik'
        ? ' "Aku mendengar kebaikanmu terhadap rakyat!"'
        : lw.moralAlignment.label === 'jahat'
          ? ' "Hati-hati... kabar buruk tentangmu sudah tersebar."'
          : '';
    this.showToast(`${npc.name}: ${npc.scheduleActivity}. Butuh: ${npc.need}.${auraNote}${moralNote}`);
    sound.playClick();
    this.hudSlowCacheDirty = true;
    this.emitHud();
  }

  public giftRegionalNpc(npcId: string): void {
    const lw = this.ensureLivingWorld();
    const npc = lw.npcs.find((n) => n.id === npcId && n.alive);
    if (!npc) return;
    if (this.player.coins < 20) {
      this.showToast('Butuh 20g untuk memberi hadiah & mempererat hubungan.');
      return;
    }
    this.player.coins -= 20;
    npc.playerAttitude = Math.min(100, npc.playerAttitude + 10);
    npc.gold = Math.min(2500, npc.gold + 20);
    adjustFactionRelation(lw, npc.faction, 5);
    adjustMoralAlignment(lw, 3, `Hadiah untuk ${npc.name}`);
    sound.playCoin();
    this.showToast(`${npc.name} berterima kasih! Sikap +10 & reputasi faksi +5.`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public buyFromRegionalNpc(npcId: string, itemId: ItemId): void {
    const lw = this.ensureLivingWorld();
    const npc = lw.npcs.find((n) => n.id === npcId && n.alive);
    if (!npc) return;
    const fac = lw.factions.find((f) => f.id === npc.faction);
    if (fac && fac.playerRelation <= -50) {
      this.showToast(`Perdagangan ditolak! ${fac.name} memusuhimu.`);
      return;
    }
    const entry = npc.inventory.find((it) => it.item === itemId && it.count > 0);
    if (!entry) {
      this.showToast('Stok barang sedang habis.');
      return;
    }
    const price = computeLivingTradePrice(itemId, {
      quality: entry.quality,
      merchantRelation: npc.playerAttitude,
      economyScore: fac?.economyScore ?? 75,
      stockCount: entry.count,
      heroAura: isHeroAuraActive(lw, this.day),
      hasTradeIntel: lw.readDocuments.includes('doc_trade_intel'),
      isBuying: true,
    });
    if (this.player.coins < price) {
      this.showToast(`Butuh ${price}g untuk membeli ${ITEMS[itemId].name}.`);
      return;
    }
    const added = this.addItem(itemId, 1, true);
    if (added <= 0) return;
    this.player.coins -= price;
    npc.gold += price;
    entry.count -= 1;
    if (entry.count <= 0) {
      npc.inventory = npc.inventory.filter((it) => it.count > 0);
    }
    npc.playerAttitude = Math.min(100, npc.playerAttitude + 2);
    adjustFactionRelation(lw, npc.faction, 2);
    sound.playCoin();
    this.showToast(`Membeli ${ITEMS[itemId].name} (${price}g) dari ${npc.name}.`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public readSecretDocument(docId: SecretDocId): void {
    const lw = this.ensureLivingWorld();
    const doc = SECRET_DOCUMENTS[docId];
    if (!doc) return;
    if (lw.readDocuments.includes(docId)) {
      this.showToast(`${doc.title} sudah dipelajari: ${doc.effectLabel}`);
      return;
    }
    if (this.countItem(docId) <= 0) {
      this.showToast(`Kamu belum memiliki ${doc.title}. Cari di Pasar Gelap!`);
      return;
    }
    lw.readDocuments.push(docId);
    if (!lw.discoveredIntel.includes(doc.intelNote)) lw.discoveredIntel.push(doc.intelNote);
    if (doc.corruptionDrop && this.ecosystem.empire) {
      this.ecosystem.empire.corruptionScore = Math.max(0, this.ecosystem.empire.corruptionScore - doc.corruptionDrop);
      adjustMoralAlignment(lw, 8, `Membaca ${doc.title}`);
    }
    if (docId === 'doc_conflict_intel') {
      adjustFactionRelation(lw, 'empire', 8);
      adjustFactionRelation(lw, 'kingdom_crestfall', 8);
    }
    sound.playAchievement();
    this.showBanner('achievement', `Intel Terungkap!`, `${doc.title}: ${doc.effectLabel}`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public attemptTheft(targetId: string): void {
    const lw = this.ensureLivingWorld();
    const target = lw.theftTargets.find((t) => t.id === targetId);
    if (!target) return;
    if (target.robbedDay !== undefined && this.day - target.robbedDay < target.cooldownDays) {
      const wait = target.cooldownDays - (this.day - target.robbedDay);
      this.showToast(`${target.name} masih dijaga ketat. Tunggu ${wait} hari.`);
      return;
    }
    const hasLockpick = this.countItem('lockpick_set') > 0;
    const hasCloak = this.countItem('infiltration_cloak') > 0 || this.countItem('stealth_armor') > 0;
    let risk = target.riskPercent;
    if (hasLockpick) risk -= target.lockLevel * 9;
    if (hasCloak) risk -= 14;
    if (lw.readDocuments.includes('doc_defense_map') && target.faction === 'empire') risk -= 12;
    if (lw.readDocuments.includes('doc_army_plan')) risk -= 10;
    if (lw.readDocuments.includes('doc_fortress_weakness') && target.faction === 'empire') risk -= 15;
    risk = Math.max(8, Math.min(92, risk));

    target.robbedDay = this.day;
    target.locked = false;
    const caught = Math.random() * 100 < risk;

    if (!caught) {
      this.addItem(target.lootItem, 1, false);
      this.player.coins += target.lootGold;
      lw.totalStolenGold += target.lootGold;
      lw.totalStolenItems += 1;
      adjustMoralAlignment(lw, -12, `Mencuri di ${target.name}`);
      adjustFactionRelation(lw, target.faction, -6);
      sound.playCoin();
      this.showBanner('achievement', 'Pembobolan Sukses!', `Dapat ${ITEMS[target.lootItem].name} & +${target.lootGold}g tanpa ketahuan.`);
    } else {
      const bm = this.ensureBlackMarket();
      createWitnessRecord(bm, {
        crimeType: 'stolen_trade',
        description: `Kepergok membobol ${target.name} di ${target.locationName}.`,
        severity: target.lockLevel,
        bountyAmount: 65 * target.lockLevel,
        day: this.day,
        witnessChance: 1,
      });
      if (this.ecosystem.empire && (target.faction === 'empire' || target.faction === 'village')) {
        this.ecosystem.empire.law.wantedLevel = Math.min(5, this.ecosystem.empire.law.wantedLevel + 1);
      }
      adjustMoralAlignment(lw, -16, `Tertangkap mencuri di ${target.name}`);
      adjustFactionRelation(lw, target.faction, -18);
      this.showBanner('raid', 'Tertangkap Saksi!', `${target.witnessName} melihatmu membobol ${target.name}!`);
    }
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public useForgedIdentity(): void {
    if (this.countItem('forged_identity') <= 0) {
      this.showToast('Kamu tidak memiliki Dokumen Identitas Palsu.');
      return;
    }
    const emp = this.ensureEmpire();
    if (emp.law.wantedLevel <= 0) {
      this.showToast('Status buronanmu sudah bersih.');
      return;
    }
    this.consumeItem('forged_identity', 1);
    emp.law.wantedLevel = Math.max(0, emp.law.wantedLevel - 2);
    const lw = this.ensureLivingWorld();
    adjustMoralAlignment(lw, -5, 'Memakai identitas palsu');
    this.showToast(`Identitas palsu digunakan! Level buronan Kekaisaran turun menjadi ${emp.law.wantedLevel}.`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public buildDefenseStructure(defenseId: string): void {
    const lw = this.ensureLivingWorld();
    const def = lw.defenses.find((d) => d.id === defenseId);
    if (!def || def.built) return;
    if (this.countItem('wood') < def.costWood) {
      this.showToast(`Butuh ${def.costWood} Wood untuk membangun ${def.name}.`);
      return;
    }
    if (this.countItem('stone') < def.costStone) {
      this.showToast(`Butuh ${def.costStone} Stone untuk membangun ${def.name}.`);
      return;
    }
    if (this.countItem('iron_ingot') < def.costIron) {
      this.showToast(`Butuh ${def.costIron} Iron Ingot untuk membangun ${def.name}.`);
      return;
    }
    if (this.player.coins < def.costGold) {
      this.showToast(`Butuh ${def.costGold}g untuk membangun ${def.name}.`);
      return;
    }
    this.consumeItem('wood', def.costWood);
    this.consumeItem('stone', def.costStone);
    if (def.costIron > 0) this.consumeItem('iron_ingot', def.costIron);
    this.player.coins -= def.costGold;
    def.built = true;
    def.hp = def.maxHp;
    const pwr = getTotalDefensePower(lw);
    this.ecosystem.villageDefenseScore = Math.max(this.ecosystem.villageDefenseScore, pwr.totalAttack + pwr.totalArmor);
    sound.playBuildHammer();
    this.showBanner('levelup', `${def.name} Selesai!`, `Pertahanan desa meningkat (ATK ${pwr.totalAttack} / DEF ${pwr.totalArmor}).`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public repairDefenseStructure(defenseId: string): void {
    const lw = this.ensureLivingWorld();
    const def = lw.defenses.find((d) => d.id === defenseId && d.built);
    if (!def || def.hp >= def.maxHp) return;
    const hasHammer = this.countItem('builder_hammer') > 0;
    const goldCost = hasHammer ? 12 : 24;
    if (this.player.coins < goldCost) {
      this.showToast(`Butuh ${goldCost}g untuk memperbaiki ${def.name}.`);
      return;
    }
    this.player.coins -= goldCost;
    def.hp = def.maxHp;
    sound.playBuildHammer();
    this.showToast(`${def.name} diperbaiki penuh!${hasHammer ? ' (Diskon Palu Tukang)' : ''}`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  private spawnRareSupernaturalIfDue(): void {
    const lw = this.ensureLivingWorld();
    // Strictly capped: at most 1 active supernatural creature in the entire world
    if (lw.supernatural.some((s) => s.active)) return;
    if (this.day < 2) return;
    if (Math.random() > 0.28) return;
    const ready = lw.supernatural.filter((s) => this.day - s.lastSeenDay >= s.cooldownDays);
    if (ready.length === 0) return;
    const picked = ready[Math.floor(Math.random() * ready.length)];
    const def = MONSTER_DEFS[picked.kind];
    if (!def) return;
    const angle = Math.random() * Math.PI * 2;
    const dist = 420 + Math.random() * 240;
    const sx = Math.max(96, Math.min((this.world.width - 4) * TILE_SIZE, this.player.x + Math.cos(angle) * dist));
    const sy = Math.max(96, Math.min((this.world.height - 4) * TILE_SIZE, this.player.y + Math.sin(angle) * dist));
    this.monsters.push({
      id: this.nextMonsterId++,
      kind: picked.kind,
      x: sx,
      y: sy,
      homeX: sx,
      homeY: sy,
      vx: 0,
      vy: 0,
      hp: def.maxHp,
      maxHp: def.maxHp,
      dir: 'down',
      attackCooldown: 1.0,
      hurtTimer: 0,
      aiTimer: 1,
      phase: 0,
      aggro: false,
    });
    picked.active = true;
    picked.lastSeenDay = this.day;
    addEcosystemEvent(this.ecosystem, {
      day: this.day,
      kind: 'mythic_omen',
      title: `Pertanda Gaib: ${picked.name}`,
      detail: `Sosok supernatural langka (${picked.rarityLabel}) terlihat berkeliaran di ${picked.biomeLabel}.`,
      source: 'Rumor Penjelajah',
      tx: Math.floor(sx / TILE_SIZE),
      ty: Math.floor(sy / TILE_SIZE),
    });
    this.showToast(`Pertanda gaib! ${picked.name} terlihat di alam liar.`);
  }

  public ensureEmpire() {
    if (!this.ecosystem.empire) {
      this.ecosystem.empire = createInitialEmpireState(this.world.width, this.world.height, this.world.seed);
      clearImperialSettlementTerrain(this.world, this.ecosystem.empire);
      this.rebuildObjectIndex();
      this.chunks.resetWorld(this.world);
    }
    return this.ecosystem.empire;
  }

  public claimImperialHeroRecognition(): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    if (grantImperialRecognition(this.civilization, this.day)) {
      sound.playLevelUp();
      this.player.coins += 200;
      this.village.reputation = Math.min(100, this.village.reputation + 15);
      this.spawnParticles(this.player.x, this.player.y - 8, '#ffe680', 18, 65);
      this.showBanner(
        'achievement',
        'Pahlawan Kekaisaran!',
        'Dekrit resmi diterima: gelar Champion of Elaria, aura emas aktif, dan +200g!'
      );
      this.hudSlowCacheDirty = true;
      this.emitHud();
    } else {
      const imp = this.civilization.imperialHero!;
      if (imp.status === 'recognized') {
        this.showToast('Kamu sudah resmi diakui sebagai Pahlawan Kekaisaran.');
      } else {
        this.showToast('Syarat Dekrit Pengakuan Kekaisaran belum terpenuhi.');
      }
    }
  }

  public toggleImperialHeroAura(): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const imp = this.civilization.imperialHero!;
    if (imp.status !== 'recognized') return;
    imp.auraEnabled = imp.auraEnabled === false;
    this.hudSlowCacheDirty = true;
    this.emitHud();
  }

  /**
   * Centralized damage pipeline for the player so "Perisai Tak Kasat Mata" (Relic Kuno)
   * consistently absorbs combat hits and reduces environmental DoT across every source.
   */
  private applyDamageToPlayer(
    rawDmg: number,
    opts?: {
      label?: string;
      color?: string;
      countAsShieldHit?: boolean;
      silent?: boolean;
      bypassShield?: boolean;
      source?: PlayerDamageSource;
    }
  ): number {
    if (rawDmg <= 0) return 0;
    // Temporary immortality during 5 Gods Duel (drains Demon Energy instead of killing player!)
    if (
      this.demonGodContractState.demonDuelImmortal &&
      this.demonGodContractState.fiveGodsDuelState === 'active'
    ) {
      const energyLoss = Math.max(4, Math.round(rawDmg * 0.45));
      this.demonDuelEnergy = Math.max(0, this.demonDuelEnergy - energyLoss);
      if (!opts?.silent) {
        this.spawnFloatingText(this.player.x, this.player.y - 40, `ABADI (-${energyLoss} EN)`, '#c084fc');
        this.spawnParticles(this.player.x, this.player.y - 12, '#18181b', 5, 42);
      }
      if (this.demonDuelEnergy <= 0) {
        this.finishFiveGodsDuelDefeat();
      }
      return 0;
    }
    // Temporary immortality ONLY while fighting Dewa Iblis Manusia with 5 Gods blessing
    if (this.demonGodContractState.temporaryImmortal && this.demonGodContractState.bossActive) {
      if (!opts?.silent) {
        this.spawnFloatingText(this.player.x, this.player.y - 38, 'ABADI (5 DEWA)!', '#fde047');
        this.spawnParticles(this.player.x, this.player.y - 12, '#fef08a', 6, 52);
      }
      return 0;
    }
    this.lastDamageSource = opts?.source ?? 'unknown';
    this.lastDamageLabel = opts?.label ?? '';
    this.civilization.lastDamageSource = this.lastDamageSource;
    normalizeHeroSystems(this.civilization, this.world.seed);
    const ms = this.civilization.mythicState!;

    if (!opts?.bypassShield && ms.activeShieldTimer > 0) {
      if (opts?.countAsShieldHit !== false && ms.shieldHitsRemaining > 0) {
        ms.shieldHitsRemaining = Math.max(0, ms.shieldHitsRemaining - 1);
        ms.shieldTotalBlocked += Math.round(rawDmg);
        this.shieldFlashTimer = 0.45;
        if (!opts?.silent) {
          this.spawnFloatingText(this.player.x, this.player.y - 36, 'TERSERAP!', '#9ef4ff');
          this.spawnParticles(this.player.x, this.player.y - 10, '#8ef5ff', 9, 64);
          sound.playClick();
        }
        if (ms.shieldHitsRemaining <= 0) {
          ms.activeShieldTimer = 0;
          this.showToast('Perisai Tak Kasat Mata pecah setelah menahan 5 serangan!');
        }
        return 0;
      } else {
        // Continuous/environmental hazards reduced by 75%
        const reduced = Math.max(opts?.silent ? 0.1 : 1, rawDmg * 0.25);
        ms.shieldTotalBlocked += Math.round(rawDmg - reduced);
        this.shieldFlashTimer = Math.max(this.shieldFlashTimer, 0.24);
        this.player.hp = Math.max(0, this.player.hp - reduced);
        if (!opts?.silent) {
          const text = opts?.label ? `${opts.label} -${Math.round(reduced)} (75% Ditahan)` : `-${Math.round(reduced)} (Perisai)`;
          this.spawnFloatingText(this.player.x, this.player.y - 34, text, '#8ef5ff');
        }
        return reduced;
      }
    }

    this.player.hp = Math.max(0, this.player.hp - rawDmg);
    if (!opts?.silent) {
      const text = opts?.label ? `${opts.label} -${Math.round(rawDmg)}` : `-${Math.round(rawDmg)}`;
      this.spawnFloatingText(this.player.x, this.player.y - 34, text, opts?.color ?? '#ff5e5e');
    }
    return rawDmg;
  }

  private pushHeroVfx(vfx: HeroSkillVfx): void {
    if (this.heroSkillVfx.length >= 14) this.heroSkillVfx.shift();
    this.heroSkillVfx.push(vfx);
  }

  private grantRelicKuno(sourceLabel: string): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const ms = this.civilization.mythicState!;
    ms.lastRelicDropDay = this.day;
    ms.relicDropsCount += 1;
    const added = this.addItem('ancient_relic', 1, true);
    if (!added) {
      this.spawnDrop('ancient_relic', 1, this.player.x, this.player.y);
    }
    sound.playAchievement();
    this.spawnParticles(this.player.x, this.player.y - 12, '#7df9ff', 24, 96);
    this.spawnFloatingText(this.player.x, this.player.y - 42, '+Relic Kuno!', '#ffe680');
    this.showBanner(
      'rare',
      'Relic Kuno Ditemukan!',
      `${sourceLabel} menganugerahkan Relic Kuno. Aktifkan untuk Perisai Tak Kasat Mata.`
    );
    void this.saveGame();
    this.emitHud();
  }

  private interactWithLuminousStag(): void {
    const stag = this.luminousStag;
    if (!stag.active || stag.interacted) return;
    stag.interacted = true;
    stag.life = Math.max(stag.life, stag.maxLife - 4.2);

    normalizeHeroSystems(this.civilization, this.world.seed);
    const ms = this.civilization.mythicState!;

    // Always reward the rare encounter with a generous spirit blessing
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 28);
    this.player.mana = Math.min(this.player.maxMana, this.player.mana + 40);
    this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + 35);
    this.spawnParticles(stag.x, stag.y - 12, '#a8f8ff', 22, 74);
    sound.playLevelUp();

    const relicEligible = this.day - ms.lastRelicDropDay >= RELIC_DROP_DAY_COOLDOWN;
    const dropChance = ms.relicDropsCount === 0 ? 0.55 : 0.28;
    if (relicEligible && Math.random() < dropChance) {
      this.grantRelicKuno('Rusa Bersinar');
    } else {
      const bonus = this.addItem('crystal', 1, true);
      if (!bonus) this.spawnDrop('crystal', 1, stag.x, stag.y);
      this.spawnFloatingText(this.player.x, this.player.y - 36, '+Berkat Rusa Suci', '#9ef4ff');
      this.showToast('Rusa Bersinar memberkatimu! HP/Mana/Stamina pulih & +1 Kristal.');
      void this.saveGame();
      this.emitHud();
    }
  }

  private handleStalkerDefeatedByHero(): void {
    if (!this.stalker) return;
    this.spawnDrop('shadow_relic', 1, this.stalker.x, this.stalker.y);
    this.spawnDrop('crystal', 3, this.stalker.x, this.stalker.y);
    this.stalker = null;
    this.journal.stalkerSurvived += 1;
    this.unlockAchievement('stalker_survive');
    sound.playAchievement();
    this.showBanner('boss', 'The Stalker Diusir!', 'Sang Pahlawan NPC memusnahkan bayangan dan menjatuhkan Shadow Relic!');
  }

  private updateMagicalCreaturesAndNpcHero(dt: number, isNight: boolean): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const ms = this.civilization.mythicState!;

    // 1. Rare Friendly Mythic Creatures (pooled caps: 1 Luminous Stag, 6 Glowing Sprites)
    const vilX = (this.village.centerTx + 0.5) * TILE_SIZE;
    const vilY = (this.village.centerTy + 0.5) * TILE_SIZE;
    const distFromVilSq =
      (this.player.x - vilX) * (this.player.x - vilX) + (this.player.y - vilY) * (this.player.y - vilY);
    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    const curBiome = biomeAt(this.world, ptx, pty);
    const isMysticBiome =
      curBiome === 'ancient_forest' || curBiome === 'crystal_forest' || curBiome === 'secret';
    const isWildBiome =
      isMysticBiome ||
      curBiome === 'forest' ||
      curBiome === 'dense_forest' ||
      curBiome === 'dark_forest' ||
      curBiome === 'snow_mountains';
    const hNow = (this.minute % 1440) / 60;
    const isDeepNight = hNow >= 19.5 || hNow < 4.5;

    this.magicCreatureSpawnAccum += dt;
    if (this.magicCreatureSpawnAccum >= 12.0) {
      this.magicCreatureSpawnAccum = 0;

      // Ultra-rare Luminous Stag (Rusa Bersinar) — night/wild chunk only + strict day & realtime cooldowns
      const stagReady =
        isDeepNight &&
        isWildBiome &&
        distFromVilSq > (12 * TILE_SIZE) * (12 * TILE_SIZE) &&
        !this.luminousStag.active &&
        this.day - ms.lastStagSpawnDay >= STAG_MIN_DAY_COOLDOWN &&
        this.playTimeSeconds >= ms.lastStagCooldownUntil;

      if (stagReady) {
        const stagChance = isMysticBiome ? 0.045 : 0.022;
        if (Math.random() < stagChance) {
          ms.lastStagSpawnDay = this.day;
          ms.lastStagCooldownUntil = this.playTimeSeconds + STAG_REALTIME_COOLDOWN_SEC;
          const ang = Math.random() * Math.PI * 2;
          const rad = 140 + Math.random() * 80;
          const sx = Math.max(8 * TILE_SIZE, Math.min((this.world.width - 8) * TILE_SIZE, this.player.x + Math.cos(ang) * rad));
          const sy = Math.max(8 * TILE_SIZE, Math.min((this.world.height - 8) * TILE_SIZE, this.player.y + Math.sin(ang) * rad));
          this.luminousStag.active = true;
          this.luminousStag.x = sx;
          this.luminousStag.y = sy;
          this.luminousStag.vx = 0;
          this.luminousStag.vy = 0;
          this.luminousStag.life = 0;
          this.luminousStag.maxLife = 38 + Math.random() * 14;
          this.luminousStag.alpha = 0;
          this.luminousStag.interacted = false;
          this.luminousStag.guiding = distFromVilSq > (22 * TILE_SIZE) * (22 * TILE_SIZE);
          if (this.luminousStag.guiding) {
            this.luminousStag.targetX = vilX;
            this.luminousStag.targetY = vilY;
          } else {
            const tang = ang + Math.PI * 0.55;
            this.luminousStag.targetX = this.player.x + Math.cos(tang) * 165;
            this.luminousStag.targetY = this.player.y + Math.sin(tang) * 165;
          }
          this.showToast('Cahaya langka muncul... Rusa Bersinar terlihat di kegelapan! Dekati & tekan E.');
          sound.playStalkerWhisper();
        }
      }

      // Ultra-rare Glowing Sprites (Peri Bersinar) — night or special mystic biome + cooldown
      const spriteReady =
        (isNight || isMysticBiome) &&
        distFromVilSq > (9 * TILE_SIZE) * (9 * TILE_SIZE) &&
        this.playTimeSeconds >= ms.lastSpriteCooldownUntil;

      if (spriteReady) {
        const spriteChance = isMysticBiome ? 0.055 : 0.03;
        if (Math.random() < spriteChance) {
          ms.lastSpriteSpawnDay = this.day;
          ms.lastSpriteCooldownUntil = this.playTimeSeconds + SPRITE_REALTIME_COOLDOWN_SEC;
          const spawnCount = Math.random() < 0.35 ? 2 : 1;
          let spawned = 0;
          for (let si = 0; si < this.glowingSprites.length && spawned < spawnCount; si++) {
            const sp = this.glowingSprites[si];
            if (sp.active) continue;
            const ang = Math.random() * Math.PI * 2;
            const rad = 85 + Math.random() * 95;
            sp.active = true;
            sp.x = this.player.x + Math.cos(ang) * rad;
            sp.y = this.player.y + Math.sin(ang) * rad;
            sp.baseY = sp.y;
            sp.vx = (Math.random() - 0.5) * 16;
            sp.life = 0;
            sp.maxLife = 20 + Math.random() * 10;
            sp.alpha = 0;
            sp.buffed = false;
            spawned++;
          }
        }
      }
    }

    // Update Luminous Stag (clean chunk-safe despawn if player moves far away without resetting cooldowns)
    const stag = this.luminousStag;
    if (stag.active) {
      stag.life += dt;
      stag.animTime += dt;
      const pDx = stag.x - this.player.x;
      const pDy = stag.y - this.player.y;
      const pDSq = pDx * pDx + pDy * pDy;
      const fadeOut = !isNight || stag.life >= stag.maxLife - 4 || pDSq > 460 * 460;
      if (fadeOut) {
        stag.alpha = Math.max(0, stag.alpha - dt * 0.35);
        if (stag.alpha <= 0.02) {
          if (pDSq <= 420 * 420) this.spawnParticles(stag.x, stag.y - 8, '#a8f6ff', 8, 28);
          stag.active = false;
        }
      } else {
        stag.alpha = Math.min(0.94, stag.alpha + dt * 0.45);
      }

      if (stag.active) {
        const dx = stag.targetX - stag.x;
        const dy = stag.targetY - stag.y;
        const dSq = dx * dx + dy * dy;
        const waiting = (stag.guiding && pDSq > 190 * 190) || (pDSq < 72 * 72 && !stag.interacted);
        if (!waiting && dSq > 900) {
          const d = Math.sqrt(dSq);
          const speed = stag.guiding ? 40 : 22;
          stag.vx = (dx / d) * speed;
          stag.vy = (dy / d) * speed;
          stag.x += stag.vx * dt;
          stag.y += stag.vy * dt;
          stag.facingLeft = stag.vx < 0;
        } else {
          stag.vx = 0;
          stag.vy = 0;
          if (stag.guiding && dSq <= 1600 && stag.interacted) {
            stag.life = Math.max(stag.life, stag.maxLife - 3.5);
          }
        }
        if (pDSq < 68 * 68 && Math.random() < dt * 0.9) {
          this.player.mana = Math.min(this.player.maxMana, this.player.mana + 2);
          this.spawnParticles(stag.x, stag.y - 10, '#c8f8ff', 1, 14);
        }
      }
    }

    // Update Glowing Sprites/Butterflies
    for (let si = 0; si < this.glowingSprites.length; si++) {
      const sp = this.glowingSprites[si];
      if (!sp.active) continue;
      sp.life += dt;
      sp.x += sp.vx * dt;
      sp.y = sp.baseY + Math.sin(this.worldAnimTime * 2.2 + sp.phase) * 9;
      const farSq = (sp.x - this.player.x) * (sp.x - this.player.x) + (sp.y - this.player.y) * (sp.y - this.player.y);
      if (sp.life > sp.maxLife - 3 || sp.buffed || farSq > 420 * 420) {
        sp.alpha = Math.max(0, sp.alpha - dt * 0.45);
        if (sp.alpha <= 0.02) sp.active = false;
      } else {
        sp.alpha = Math.min(0.95, sp.alpha + dt * 0.65);
      }
      if (sp.active && !sp.buffed && farSq < 28 * 28) {
        sp.buffed = true;
        this.player.mana = Math.min(this.player.maxMana, this.player.mana + 10);
        this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + 12);
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 8);
        this.spawnParticles(sp.x, sp.y, sp.color, 10, 32);
        this.spawnFloatingText(this.player.x, this.player.y - 24, '+Berkat Peri', sp.color);
        if (this.day - ms.lastRelicDropDay >= RELIC_DROP_DAY_COOLDOWN + 1 && Math.random() < 0.06) {
          this.grantRelicKuno('Peri Bersinar');
        }
      }
    }

    // 2. Active True Hero NPC AI (invulnerable while active; priority threat hunting & high-tier skills)
    const hero = this.civilization.npcHero?.active;
    if (!hero) return;
    // Enforce active-lifecycle invulnerability unconditionally (immune to mob damage & bugs)
    hero.invulnerable = true;
    hero.hp = hero.maxHp;
    if (hero.barrierTimer && hero.barrierTimer > 0) {
      hero.barrierTimer = Math.max(0, hero.barrierTimer - dt);
    }

    this.heroNpcAiAccum += dt;
    if (this.heroNpcAiAccum < 0.2) return;
    const stepDt = this.heroNpcAiAccum;
    this.heroNpcAiAccum = 0;

    const homeX = (hero.homeTx + 0.5) * TILE_SIZE;
    const homeY = (hero.homeTy + 0.5) * TILE_SIZE;

    if (hero.stage === 'adult') {
      const raidActive = Boolean(
        this.village.raidActive ||
          this.ecosystem.activeRaidTribeId ||
          this.ecosystem.elfCiv?.activeRaidSettlementId
      );
      const maxVilDist = raidActive ? 420 : 340;
      const maxHeroDist = raidActive ? 380 : 320;

      // Priority target selection:
      // 1) The Stalker -> 2) Active Raiders (Goblin/Dark Elf) -> 3) Hostile Monsters (boss/mythic first) -> 4) Aggressive camp threats near village
      type HeroTarget =
        | { kind: 'stalker'; x: number; y: number; dist: number; priority: number }
        | { kind: 'goblin'; ref: ActiveGoblin; x: number; y: number; dist: number; priority: number }
        | { kind: 'elf'; ref: ActiveElfNpc; x: number; y: number; dist: number; priority: number }
        | { kind: 'monster'; ref: Monster; x: number; y: number; dist: number; priority: number };

      let bestTarget: HeroTarget | null = null;
      const consider = (cand: HeroTarget) => {
        if (!bestTarget || cand.priority > bestTarget.priority || (cand.priority === bestTarget.priority && cand.dist < bestTarget.dist)) {
          bestTarget = cand;
        }
      };

      if (this.stalker && this.stalker.active) {
        const dH = Math.hypot(this.stalker.x - hero.x, this.stalker.y - hero.y);
        const dV = Math.hypot(this.stalker.x - vilX, this.stalker.y - vilY);
        if (dH <= maxHeroDist + 60 || dV <= maxVilDist + 60) {
          consider({ kind: 'stalker', x: this.stalker.x, y: this.stalker.y, dist: dH, priority: 100 });
        }
      }

      for (let gi = 0; gi < this.activeGoblins.length; gi++) {
        const g = this.activeGoblins[gi];
        if (g.hp <= 0 || (!g.isRaider && g.disposition !== 'aggressive')) continue;
        const dH = Math.hypot(g.x - hero.x, g.y - hero.y);
        const dV = Math.hypot(g.x - vilX, g.y - vilY);
        if (dH <= maxHeroDist || dV <= maxVilDist) {
          consider({ kind: 'goblin', ref: g, x: g.x, y: g.y, dist: dH, priority: g.isRaider && !g.fleeing ? 85 : 55 });
        }
      }

      for (let ei = 0; ei < this.activeElves.length; ei++) {
        const e = this.activeElves[ei];
        if (e.hp <= 0 || e.isAlliedAid) continue;
        const isHostile = e.isRaider || e.diplomacy === 'hostile' || e.diplomacy === 'at_war';
        if (!isHostile) continue;
        const dH = Math.hypot(e.x - hero.x, e.y - hero.y);
        const dV = Math.hypot(e.x - vilX, e.y - vilY);
        if (dH <= maxHeroDist || dV <= maxVilDist) {
          consider({ kind: 'elf', ref: e, x: e.x, y: e.y, dist: dH, priority: e.isRaider && !e.fleeing ? 88 : 58 });
        }
      }

      for (let mi = 0; mi < this.monsters.length; mi++) {
        const m = this.monsters[mi];
        if (m.hp <= 0) continue;
        const dH = Math.hypot(m.x - hero.x, m.y - hero.y);
        const dV = Math.hypot(m.x - vilX, m.y - vilY);
        if (dH <= maxHeroDist || dV <= maxVilDist) {
          const def = MONSTER_DEFS[m.kind];
          const pri = def?.isBoss || this.isMythicMonsterKind(m.kind) ? 78 : raidActive || dV < 210 ? 72 : 60;
          consider({ kind: 'monster', ref: m, x: m.x, y: m.y, dist: dH, priority: pri });
        }
      }

      const target = bestTarget as HeroTarget | null;
      if (target) {
        const dx = target.x - hero.x;
        const dy = target.y - hero.y;
        const d = Math.max(1, target.dist);
        hero.facingLeft = dx < 0;

        // High-tier Skill 1: Dash / Blink Strike when closing mid-range distance
        if (d > 82 && d <= 240 && this.worldAnimTime - (hero.lastDashTime ?? -99) >= 5.2) {
          const fromX = hero.x;
          const fromY = hero.y;
          const stopDist = 26;
          hero.x = Math.max(8 * TILE_SIZE, Math.min((this.world.width - 8) * TILE_SIZE, target.x - (dx / d) * stopDist));
          hero.y = Math.max(8 * TILE_SIZE, Math.min((this.world.height - 8) * TILE_SIZE, target.y - (dy / d) * stopDist));
          hero.lastDashTime = this.worldAnimTime;
          hero.barrierTimer = Math.max(hero.barrierTimer ?? 0, 2.2);
          this.pushHeroVfx({
            kind: 'dash_trail',
            x: fromX,
            y: fromY,
            toX: hero.x,
            toY: hero.y,
            radius: 10,
            life: 0.36,
            maxLife: 0.36,
            color: hero.power === 'storm_blade' ? '#7df9ff' : '#ffe680',
          });
          this.spawnParticles(hero.x, hero.y - 8, '#ffe680', 7, 46);
        }

        const newDist = Math.hypot(target.x - hero.x, target.y - hero.y);
        if (newDist > 34) {
          const moveSpeed = raidActive ? 96 : 78;
          hero.x += ((target.x - hero.x) / Math.max(1, newDist)) * moveSpeed * stepDt;
          hero.y += ((target.y - hero.y) / Math.max(1, newDist)) * moveSpeed * stepDt;
        } else {
          // High-tier Skill 2: AoE Radiant Wave + Stun + Sacred Barrier (every 4.8s)
          const skillReady = this.worldAnimTime - (hero.lastSkillTime ?? -99) >= 4.8;
          if (skillReady) {
            hero.lastSkillTime = this.worldAnimTime;
            hero.lastActionTime = this.worldAnimTime;
            hero.barrierTimer = 3.2;
            const aoeRadius = hero.power === 'storm_blade' ? 105 : 92;
            const aoeDmg = hero.power === 'storm_blade' ? 48 : hero.power === 'shield_bearer' ? 38 : 36;
            const stunDur = hero.power === 'shield_bearer' ? 2.4 : 1.7;
            const color =
              hero.power === 'storm_blade' ? '#7df9ff' : hero.power === 'guardian_aura' ? '#ffe066' : hero.power === 'sun_heal' ? '#ffb347' : '#90caf9';

            this.pushHeroVfx({ kind: 'aoe_ring', x: hero.x, y: hero.y - 6, radius: aoeRadius, life: 0.48, maxLife: 0.48, color });
            this.pushHeroVfx({ kind: 'barrier_pulse', x: hero.x, y: hero.y, radius: 28, life: 0.55, maxLife: 0.55, color: '#a8f8ff' });
            this.pushHeroVfx({ kind: 'stun_burst', x: target.x, y: target.y - 10, radius: 24, life: 0.35, maxLife: 0.35, color: '#ffe680' });
            this.spawnFloatingText(hero.x, hero.y - 34, NPC_HERO_POWER_LABELS[hero.power] + '!', color);

            // Damage & stun The Stalker
            if (this.stalker && this.stalker.active && Math.hypot(this.stalker.x - hero.x, this.stalker.y - hero.y) <= aoeRadius) {
              this.stalker.hp -= aoeDmg;
              this.stalker.hurtTimer = 0.28;
              this.stalker.stunTimer = Math.max(this.stalker.stunTimer ?? 0, stunDur);
              this.stalker.behavior = 'recoiling';
              this.spawnFloatingText(this.stalker.x, this.stalker.y - 54, `-${aoeDmg} STUN`, color);
              if (this.stalker.hp <= 0) {
                hero.deeds += 3;
                this.handleStalkerDefeatedByHero();
              }
            }
            // Damage & stun nearby monsters
            for (let mi = this.monsters.length - 1; mi >= 0; mi--) {
              const m = this.monsters[mi];
              const md = Math.hypot(m.x - hero.x, m.y - hero.y);
              if (md <= aoeRadius) {
                m.hp -= aoeDmg;
                m.hurtTimer = 0.28;
                m.stunTimer = Math.max(m.stunTimer ?? 0, stunDur);
                if (md > 1) {
                  m.x += ((m.x - hero.x) / md) * 18;
                  m.y += ((m.y - hero.y) / md) * 18;
                }
                if (m.hp <= 0) {
                  hero.deeds += 1;
                  this.monsters.splice(mi, 1);
                }
              }
            }
            // Damage & stun nearby hostile goblins
            for (let gi = this.activeGoblins.length - 1; gi >= 0; gi--) {
              const g = this.activeGoblins[gi];
              if (!g.isRaider && g.disposition !== 'aggressive') continue;
              if (Math.hypot(g.x - hero.x, g.y - hero.y) <= aoeRadius) {
                g.hp -= aoeDmg;
                g.hurtTimer = 0.28;
                g.stunTimer = Math.max(g.stunTimer ?? 0, stunDur);
                if (g.hp <= 0) {
                  hero.deeds += 1;
                  const tid = g.tribeId;
                  this.activeGoblins.splice(gi, 1);
                  if (this.ecosystem.activeRaidTribeId === tid && !this.activeGoblins.some((o) => o.isRaider && o.tribeId === tid)) {
                    this.ecosystem.activeRaidTribeId = null;
                    this.hudSlowCacheDirty = true;
                    this.showToast(`${hero.name} memukul mundur serbuan goblin!`);
                  }
                }
              }
            }
            // Damage & stun nearby hostile dark elves
            for (let ei = this.activeElves.length - 1; ei >= 0; ei--) {
              const e = this.activeElves[ei];
              if (e.isAlliedAid || (!e.isRaider && e.diplomacy !== 'hostile' && e.diplomacy !== 'at_war')) continue;
              if (Math.hypot(e.x - hero.x, e.y - hero.y) <= aoeRadius) {
                e.hp -= aoeDmg;
                e.hurtTimer = 0.28;
                e.stunTimer = Math.max(e.stunTimer ?? 0, stunDur);
                if (e.hp <= 0) {
                  hero.deeds += 1;
                  const sid = e.settlementId;
                  this.activeElves.splice(ei, 1);
                  if (this.ecosystem.elfCiv?.activeRaidSettlementId === sid && !this.activeElves.some((o) => o.isRaider && o.settlementId === sid && !o.fleeing)) {
                    this.ecosystem.elfCiv.activeRaidSettlementId = null;
                    this.showToast(`${hero.name} menggagalkan serangan Dark Elf!`);
                  }
                }
              }
            }
            // Sun Heal also restores nearby player
            if (hero.power === 'sun_heal' && Math.hypot(this.player.x - hero.x, this.player.y - hero.y) <= 150) {
              this.player.hp = Math.min(this.player.maxHp, this.player.hp + 12);
              this.player.mana = Math.min(this.player.maxMana, this.player.mana + 10);
            }
          } else if (this.worldAnimTime - (hero.lastActionTime ?? 0) >= 0.95) {
            // Crisp basic hero strike with brief micro-stun
            hero.lastActionTime = this.worldAnimTime;
            const dmg = hero.power === 'storm_blade' ? 36 : 26;
            if (target.kind === 'stalker' && this.stalker) {
              this.stalker.hp -= dmg;
              this.stalker.hurtTimer = 0.24;
              this.stalker.stunTimer = Math.max(this.stalker.stunTimer ?? 0, 0.7);
              this.stalker.behavior = 'recoiling';
              this.spawnParticles(this.stalker.x, this.stalker.y - 18, '#ffe680', 6, 40);
              if (this.stalker.hp <= 0) {
                hero.deeds += 3;
                this.handleStalkerDefeatedByHero();
              }
            } else if (target.kind === 'monster') {
              target.ref.hp -= dmg;
              target.ref.hurtTimer = 0.22;
              target.ref.stunTimer = Math.max(target.ref.stunTimer ?? 0, 0.65);
              this.spawnParticles(target.ref.x, target.ref.y - 6, '#ffe680', 5, 36);
              if (target.ref.hp <= 0) {
                hero.deeds += 1;
                const idx = this.monsters.indexOf(target.ref);
                if (idx >= 0) this.monsters.splice(idx, 1);
                this.showToast(`${hero.name} (${NPC_HERO_POWER_LABELS[hero.power]}) melindungi desa!`);
              }
            } else if (target.kind === 'goblin') {
              target.ref.hp -= dmg;
              target.ref.hurtTimer = 0.22;
              target.ref.stunTimer = Math.max(target.ref.stunTimer ?? 0, 0.75);
              this.spawnParticles(target.ref.x, target.ref.y - 6, '#ffe680', 5, 36);
              if (target.ref.hp <= 0) {
                hero.deeds += 1;
                const tid = target.ref.tribeId;
                const idx = this.activeGoblins.indexOf(target.ref);
                if (idx >= 0) this.activeGoblins.splice(idx, 1);
                if (this.ecosystem.activeRaidTribeId === tid && !this.activeGoblins.some((o) => o.isRaider && o.tribeId === tid)) {
                  this.ecosystem.activeRaidTribeId = null;
                  this.hudSlowCacheDirty = true;
                }
              }
            } else if (target.kind === 'elf') {
              target.ref.hp -= dmg;
              target.ref.hurtTimer = 0.22;
              target.ref.stunTimer = Math.max(target.ref.stunTimer ?? 0, 0.75);
              this.spawnParticles(target.ref.x, target.ref.y - 6, '#ffe680', 5, 36);
              if (target.ref.hp <= 0) {
                hero.deeds += 1;
                const sid = target.ref.settlementId;
                const idx = this.activeElves.indexOf(target.ref);
                if (idx >= 0) this.activeElves.splice(idx, 1);
                if (this.ecosystem.elfCiv?.activeRaidSettlementId === sid && !this.activeElves.some((o) => o.isRaider && o.settlementId === sid && !o.fleeing)) {
                  this.ecosystem.elfCiv.activeRaidSettlementId = null;
                }
              }
            }
          }
        }
      } else {
        // Gentle patrol around village center (always safe & anchored even after chunk unload/reload)
        const patX = vilX + Math.cos(this.worldAnimTime * 0.25) * 68;
        const patY = vilY + Math.sin(this.worldAnimTime * 0.22) * 52;
        const dx = patX - hero.x;
        const dy = patY - hero.y;
        const dSq = dx * dx + dy * dy;
        if (dSq > 16) {
          const d = Math.sqrt(dSq);
          hero.x += (dx / d) * 38 * stepDt;
          hero.y += (dy / d) * 38 * stepDt;
          hero.facingLeft = dx < 0;
        }
      }

      // Clamp safely inside world bounds and confirm invulnerability guard
      hero.x = Math.max(8 * TILE_SIZE, Math.min((this.world.width - 8) * TILE_SIZE, hero.x));
      hero.y = Math.max(8 * TILE_SIZE, Math.min((this.world.height - 8) * TILE_SIZE, hero.y));
      damageNpcHero(hero, 0);

      // Passive Hero Aura / Blessing for nearby player
      const pdx = this.player.x - hero.x;
      const pdy = this.player.y - hero.y;
      if (pdx * pdx + pdy * pdy < 120 * 120 && this.worldAnimTime - (hero.lastActionTime ?? 0) > 2.4) {
        if (hero.power === 'sun_heal') this.player.hp = Math.min(this.player.maxHp, this.player.hp + 4);
        else if (hero.power === 'guardian_aura') this.player.mana = Math.min(this.player.maxMana, this.player.mana + 5);
        else this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + 6);
        hero.lastActionTime = this.worldAnimTime;
      }
    } else {
      // Child or Elder gently stays near home (also invulnerable until natural lifecycle end!)
      const swayX = homeX + Math.cos(this.worldAnimTime * (hero.stage === 'elder' ? 0.14 : 0.35)) * (hero.stage === 'elder' ? 22 : 34);
      const swayY = homeY + Math.sin(this.worldAnimTime * (hero.stage === 'elder' ? 0.12 : 0.3)) * 20;
      const dx = swayX - hero.x;
      const dy = swayY - hero.y;
      const dSq = dx * dx + dy * dy;
      if (dSq > 9) {
        const d = Math.sqrt(dSq);
        const speed = hero.stage === 'elder' ? 14 : 22;
        hero.x += (dx / d) * speed * stepDt;
        hero.y += (dy / d) * speed * stepDt;
        hero.facingLeft = dx < 0;
      }
      damageNpcHero(hero, 0);
    }
  }

  public payImperialTax(): void {
    const emp = this.ensureEmpire();
    if (emp.taxDueGold <= 0) {
      this.showToast('Tidak ada tagihan pajak kekaisaran saat ini.');
      return;
    }
    if (this.player.coins < emp.taxDueGold) {
      this.showToast(`Butuh ${emp.taxDueGold}g untuk membayar pajak kekaisaran.`);
      return;
    }
    this.player.coins -= emp.taxDueGold;
    const paid = emp.taxDueGold;
    emp.taxDueGold = 0;
    emp.nextTaxDay = this.day + 4;
    emp.empireRelation = Math.min(100, emp.empireRelation + 10);
    emp.politics.politicalInfluence = Math.min(100, emp.politics.politicalInfluence + 4);
    sound.playCoin();
    this.showToast(`Pajak ${paid}g dibayar! Hubungan kekaisaran +10.`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public requestImperialProtection(): void {
    const emp = this.ensureEmpire();
    if (this.player.coins < 35) {
      this.showToast('Butuh 35g untuk meminta patroli perlindungan kekaisaran.');
      return;
    }
    this.player.coins -= 35;
    emp.militaryProtection = Math.min(100, emp.militaryProtection + 8);
    emp.empireRelation = Math.min(100, emp.empireRelation + 6);
    if (emp.patrols[0]) {
      emp.patrols[0].targetTx = this.village.centerTx;
      emp.patrols[0].targetTy = this.village.centerTy;
      emp.patrols[0].mission = 'reinforce';
    }
    this.showToast('Legiun Kekaisaran dikirim berpatroli melindungi Desa Elaria!');
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public interactImperialOfficial(officialId: string, action: 'gift' | 'lobby' | 'expose_corruption'): void {
    const emp = this.ensureEmpire();
    const off = emp.officials.find((o) => o.id === officialId);
    if (!off) return;
    if (action === 'gift') {
      if (this.player.coins < 45) {
        this.showToast('Butuh 45g untuk hadiah diplomatik.');
        return;
      }
      this.player.coins -= 45;
      off.playerRelation = Math.min(100, off.playerRelation + 14);
      emp.politics.nobleSupport = Math.min(100, emp.politics.nobleSupport + (off.role === 'noble' ? 8 : 4));
      this.showToast(`Hubungan dengan ${off.name} membaik (+14).`);
    } else if (action === 'lobby') {
      if (this.player.coins < 60) {
        this.showToast('Butuh 60g untuk melobi dukungan politik.');
        return;
      }
      this.player.coins -= 60;
      emp.politics.politicalInfluence = Math.min(100, emp.politics.politicalInfluence + 8);
      emp.politics.nobleSupport = Math.min(100, emp.politics.nobleSupport + 7);
      off.playerRelation = Math.min(100, off.playerRelation + 8);
      this.showToast(`Melobi ${off.name}: Pengaruh politik +8, Dukungan bangsawan +7.`);
    } else if (action === 'expose_corruption') {
      if (off.corruption < 50) {
        this.showToast(`${off.name} dikenal jujur — tuduhan tanpa bukti merusak reputasimu.`);
        emp.empireRelation = Math.max(-100, emp.empireRelation - 4);
      } else {
        off.corruption = Math.max(10, off.corruption - 20);
        emp.justiceScore = Math.min(100, emp.justiceScore + 8);
        this.village.reputation = Math.min(100, this.village.reputation + 10);
        emp.politics.politicalInfluence = Math.min(100, emp.politics.politicalInfluence + 6);
        this.showToast(`Korupsi ${off.name} diungkap! Keadilan +8, Reputasi Desa +10.`);
      }
    }
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public advancePoliticalRank(): void {
    const emp = this.ensureEmpire();
    const req = getNextPoliticalRank(emp.politics.playerRank);
    if (!req.next) {
      this.showToast('Kamu sudah mencapai jabatan politik tertinggi!');
      return;
    }
    if (
      this.village.reputation < req.reqRep ||
      emp.politics.politicalInfluence < req.reqInfluence ||
      emp.politics.nobleSupport < req.reqSupport ||
      this.player.coins < req.reqGold
    ) {
      this.showToast(
        `Syarat ${req.next}: Rep ${req.reqRep}, Pengaruh ${req.reqInfluence}, Dukungan ${req.reqSupport}, ${req.reqGold}g.`
      );
      return;
    }
    this.player.coins -= req.reqGold;
    emp.politics.playerRank = req.next;
    emp.empireRelation = Math.min(100, emp.empireRelation + 15);
    addEcosystemEvent(this.ecosystem, {
      day: this.day,
      kind: 'empire_edict',
      title: `Promosi Politik: ${req.next}`,
      detail: `Selamat! Kamu resmi menyandang gelar ${req.next} di ${emp.name}.`,
      source: 'Istana Aurelia',
    });
    sound.playAchievement();
    this.showBanner('achievement', `Gelar Baru: ${req.next}!`, 'Pengaruhmu di istana kekaisaran semakin kuat.');
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public negotiateEmpirePeace(warId: string): void {
    const emp = this.ensureEmpire();
    const idx = emp.politics.activeWars.findIndex((w) => w.id === warId);
    if (idx === -1) return;
    if (this.player.coins < 120) {
      this.showToast('Butuh 120g untuk membiayai perjanjian damai.');
      return;
    }
    this.player.coins -= 120;
    const war = emp.politics.activeWars.splice(idx, 1)[0];
    emp.politics.peaceTreaties += 1;
    if (emp.politics.activeWars.length === 0 && (emp.politics.crisis === 'civil_war' || emp.politics.crisis === 'peasant_rebellion')) {
      emp.politics.crisis = 'none';
    }
    emp.politics.politicalInfluence = Math.min(100, emp.politics.politicalInfluence + 12);
    this.village.reputation = Math.min(100, this.village.reputation + 12);
    this.showToast(`Perjanjian damai tercapai dengan ${war.opponent}!`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public triggerImperialTrialOrArrest(action: 'surrender_fine' | 'serve_jail' | 'escape_jail'): void {
    const emp = this.ensureEmpire();
    const law = emp.law;
    const totalFine = law.activeCharges.reduce((s, c) => s + c.fineAmount, 0) || Math.max(50, law.wantedLevel * 60);
    if (action === 'surrender_fine') {
      if (law.wantedLevel <= 0 && !law.playerPrison.jailed) {
        this.showToast('Tidak ada dakwaan hukum aktif.');
        return;
      }
      if (this.player.coins < totalFine) {
        this.showToast(`Koin tidak cukup (${totalFine}g). Kamu harus menjalani hukuman penjara.`);
        return;
      }
      this.player.coins -= totalFine;
      law.totalFinesPaid += totalFine;
      law.wantedLevel = 0;
      law.activeCharges = [];
      law.investigationProgress = 0;
      law.playerPrison.jailed = false;
      law.courtVerdict = `Denda ${totalFine}g lunas — bebas murni.`;
      sound.playCoin();
      if (this.activeInteriorId === (law.playerPrison.cellInteriorId ?? 'empire_prison_cell')) {
        this.releasePlayerFromPrison(law.courtVerdict);
      } else {
        this.showToast(law.courtVerdict);
      }
    } else if (action === 'serve_jail') {
      if (this.isPlayerKing()) {
        this.showToast('Guard desa tidak berani menangkap atau memenjarakan Raja Elaria!');
        return;
      }
      const days = Math.max(1, law.activeCharges.reduce((s, c) => s + c.jailDays, 0) || law.wantedLevel);
      const illegal = getConfiscatableItems(this.inventory.filter((x): x is InventorySlot => Boolean(x)));
      const confiscated: { itemId: ItemId; count: number }[] = [];
      for (const id of illegal) {
        const cnt = this.countItem(id);
        if (cnt > 0) {
          this.consumeItem(id, cnt);
          confiscated.push({ itemId: id, count: cnt });
        }
      }
      this.imprisonPlayer(days, totalFine, confiscated);
    } else if (action === 'escape_jail') {
      if (!law.playerPrison.jailed) {
        this.showToast('Kamu tidak sedang di penjara.');
        return;
      }
      law.playerPrison.escapeAttempts += 1;
      if (Math.random() < 0.55) {
        addImperialCharge(emp, 'prison_escape', 'Melarikan diri dari Penjara Kekaisaran', 3, this.day);
        this.releasePlayerFromPrison('Kabur dari Penjara! Wanted Level meningkat drastis.');
      } else {
        law.playerPrison.remainingDays += 1;
        law.playerPrison.remainingRealSec = (law.playerPrison.remainingRealSec ?? 45) + 45;
        this.showToast('Percobaan kabur gagal! Hukuman ditambah 1 hari.');
      }
    }
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  private ensurePrisonCellInterior(): HouseInterior {
    const id = 'empire_prison_cell';
    const existing = this.interiors.get(id);
    if (existing) return existing;
    const cell: HouseInterior = {
      id,
      name: 'Sel Penjara Kekaisaran',
      ownerType: 'village',
      ownerId: null,
      houseType: 'stone_prison',
      outdoorTx: this.village.centerTx,
      outdoorTy: this.village.centerTy,
      roomW: 6,
      roomH: 5,
      level: 1,
      furniture: [
        {
          id: 'prison_bed_1',
          kind: 'bed_simple',
          tx: 1,
          ty: 1,
          ownedByVillage: true,
        },
        {
          id: 'prison_table_1',
          kind: 'table',
          tx: 4,
          ty: 1,
          ownedByVillage: true,
        },
        {
          id: 'prison_lamp_1',
          kind: 'lamp',
          tx: 3,
          ty: 0,
          lit: true,
          ownedByVillage: true,
        },
      ],
      floorTint: '#5b616a',
      wallTint: '#363b42',
      lampLit: true,
      isPrisonCell: true,
    };
    this.interiors.set(id, cell);
    return cell;
  }

  public imprisonPlayer(
    days: number,
    fineAmount: number,
    confiscated: { itemId: ItemId; count: number }[]
  ): void {
    this.clearDivineRealmFlags();
    const emp = this.ensureEmpire();
    const law = emp.law;
    const preX = this.player.x;
    const preY = this.player.y;
    const preInteriorId = this.activeInteriorId;
    const chunkPx = TILE_SIZE * 16;
    const preChunk = {
      cx: Math.floor(preX / chunkPx),
      cy: Math.floor(preY / chunkPx),
    };
    const cell = this.ensurePrisonCellInterior();
    law.playerPrison = {
      jailed: true,
      sentenceDays: days,
      remainingDays: days,
      remainingRealSec: Math.max(45, days * 45),
      fineAmount,
      confiscatedItems: confiscated,
      escapeAttempts: 0,
      prePrisonPosition: { x: preX, y: preY, interiorId: preInteriorId },
      prePrisonChunk: preChunk,
      cellInteriorId: cell.id,
    };
    law.courtVerdict = `Divonis ${days} hari penjara. ${confiscated.length} jenis barang ilegal disita.`;
    this.village.reputation = Math.max(-100, this.village.reputation - 8);
    this.prisonAnimMode = 'enter';
    this.prisonAnimTimer = this.prisonAnimDuration;
    this.sleepFade = 0.01;
    this.sleepCallback = () => {
      this.activeInteriorId = cell.id;
      this.player.x = 3.0 * TILE_SIZE;
      this.player.y = 2.6 * TILE_SIZE;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.dir = 'up';
      this.syncPlayerPrevPos();
      this.centerCameraImmediate();
      const whisper = maybeTriggerDivineWhisper(this.civilization, {
        nowSec: this.playTimeSeconds,
        day: this.day,
        isNight: isNightHour(this.minute),
        isAntiHero: Boolean(this.ecosystem.livingWorld?.moralAlignment.isAntiHero),
        goodDeeds: this.ecosystem.livingWorld?.moralAlignment.goodDeeds ?? 0,
        evilDeeds: this.ecosystem.livingWorld?.moralAlignment.evilDeeds ?? 0,
        wantedLevel: law.wantedLevel,
        jailed: true,
        murders: this.village.criminalRecord?.murders ?? 0,
        enslavements: this.village.criminalRecord?.enslavements ?? 0,
        imperialRecognized: this.civilization.imperialHero?.status === 'recognized',
        force: true,
      });
      this.showBanner('raid', 'Ditahan di Penjara!', `${law.courtVerdict} Tidur di kasur sel untuk mempercepat waktu.`);
      if (whisper) this.showToast(`Suara Gaib: "${whisper.message}"`);
      this.saveGame();
      this.emitHud();
    };
  }

  public getSurrenderGuardPrompt(): { guardId: string; guardName: string; wantedLevel: number; bountyGold: number } | null {
    if (this.activeInteriorId || this.civilization.skyRealm?.active || this.isPlayerKing()) return null;
    const wanted = Math.max(
      this.village.criminalRecord?.wantedLevel ?? 0,
      this.ecosystem.empire?.law.wantedLevel ?? 0
    );
    const bounty = this.ecosystem.blackMarket?.bountyGold ?? 0;
    if (wanted <= 0 && bounty <= 0 && this.crimeAlertTimer <= 0) return null;
    const nearGuard = this.village.villagers.find(
      (v) => v.profession === 'guard' && !v.surrendered && Math.hypot(v.x - this.player.x, v.y - this.player.y) < 120
    );
    if (!nearGuard) return null;
    return { guardId: nearGuard.id, guardName: nearGuard.name, wantedLevel: Math.max(1, wanted), bountyGold: bounty };
  }

  public surrenderToGuard(guardId?: string): void {
    if (this.isPlayerKing()) {
      this.showToast('Guard desa tidak berani menangkap Raja Elaria!');
      return;
    }
    const emp = this.ensureEmpire();
    const law = emp.law;
    if (law.playerPrison.jailed) {
      this.showToast('Kamu sudah berada di dalam sel penjara.');
      return;
    }
    const wanted = Math.max(1, this.village.criminalRecord?.wantedLevel ?? 0, law.wantedLevel);
    const totalFine = law.activeCharges.reduce((s, c) => s + c.fineAmount, 0) || wanted * 60;
    const days = Math.max(1, law.activeCharges.reduce((s, c) => s + c.jailDays, 0) || wanted);
    const illegal = getConfiscatableItems(this.inventory.filter((x): x is InventorySlot => Boolean(x)));
    const confiscated: { itemId: ItemId; count: number }[] = [];
    for (const id of illegal) {
      const cnt = this.countItem(id);
      if (cnt > 0) {
        this.consumeItem(id, cnt);
        confiscated.push({ itemId: id, count: cnt });
      }
    }
    const guard = guardId ? this.village.villagers.find((v) => v.id === guardId) : undefined;
    for (const v of this.village.villagers) {
      if (v.profession === 'guard') {
        v.angryTimer = 0;
        v.emotionalState = 'normal';
      }
    }
    this.crimeAlertTimer = 0;
    if (this.village.criminalRecord) this.village.criminalRecord.wantedLevel = 0;
    if (this.ecosystem.blackMarket) this.ecosystem.blackMarket.bountyGold = 0;
    this.showToast(
      guard
        ? `Kamu menyerah kepada Guard ${guard.name}. Proses penangkapan dimulai...`
        : 'Kamu menyerahkan diri kepada penjaga desa. Proses penangkapan dimulai...'
    );
    this.imprisonPlayer(days, totalFine, confiscated);
  }

  public triggerDivineBeam(targetX: number, targetY: number, label: string, duration = 6.5): void {
    this.divineBeam = {
      active: true,
      targetX,
      targetY,
      life: duration,
      maxLife: duration,
      label,
    };
  }

  public isEntityKneeling(x: number, y: number): boolean {
    const de = this.civilization.divineEntity;
    if (!de || !de.manifested || !de.kneelingActive) return false;
    const dx = x - de.bossX;
    const dy = y - de.bossY;
    return dx * dx + dy * dy <= 440 * 440;
  }

  public triggerDivineStage1Warning(reason: string): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const de = this.civilization.divineEntity!;
    if (de.awaitingRebirth) return;
    de.wrathStage = 1;
    de.hidden = true;
    de.physicallySpawned = false;
    de.stage1TriggeredAtDay = this.day;
    const msg = `Langit menggelegar! "${reason}... Hentikan dosamu sebelum Aku turun menghakimimu!"`;
    de.lastMessage = msg;
    de.history.unshift({ day: this.day, message: msg, mood: 'warning' });
    if (de.history.length > 10) de.history.length = 10;

    // Local earthquake + thunder audio (NO physical Dewa sprite yet!)
    this.shakeTimer = 1.1;
    this.shakeStrength = 4.5;
    sound.playThunder();

    // Frighten nearby villagers & monsters; villagers react/scold the player
    for (const v of this.village.villagers) {
      if (v.enslavedByPlayer) continue;
      if (Math.hypot(v.x - this.player.x, v.y - this.player.y) < 360) {
        v.fearOfPlayer = Math.min(100, (v.fearOfPlayer ?? 0) + 45);
        v.panicTimer = Math.max(v.panicTimer ?? 0, 12);
        v.emotionalState = 'afraid';
        v.dialogue = `${v.name} berteriak ketakutan: "Apa yang telah kau lakukan?! Dewa marah dan bumi bergetar!"`;
      }
    }
    for (const m of this.monsters) {
      if (Math.hypot(m.x - this.player.x, m.y - this.player.y) < 340) {
        m.stunTimer = Math.max(m.stunTimer ?? 0, 3.0);
      }
    }
    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'crime',
      title: 'Peringatan Dewa Tahap 1!',
      detail: `Gempa lokal & guntur mengguncang Elaria akibat: ${reason}. Dewa belum menampakkan wujud fisiknya.`,
    });
    this.showBanner('raid', 'PERINGATAN DEWA (TAHAP 1)', `${reason}! Bumi bergetar & mob ketakutan — jangan ulangi atau Dewa akan turun!`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public claimRoyalArsenal(): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const rr = this.civilization.royalRule!;
    if (!rr.isKing || !rr.royalArsenalUnlocked) {
      this.showToast('Hanya Raja Elaria yang dapat membuka gudang senjata kerajaan.');
      return;
    }
    if (rr.royalArsenalClaimed) {
      this.showToast('Perlengkapan kerajaan sudah diambil pada masa pemerintahan ini.');
      return;
    }
    rr.royalArsenalClaimed = true;
    this.addItem('crystal_blade', 1, false);
    this.addItem('iron_armor', 1, false);
    this.addItem('royal_medal', 1, false);
    this.addItem('healing_potion', 4, false);
    sound.playAchievement();
    this.showBanner('achievement', 'Perlengkapan Kerajaan Dibuka!', 'Menerima Crystal Blade, Iron Armor, Royal Medal & 4x Healing Potion.');
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public summonRoyalGuards(count = 2, order: RoyalGuardOrder = 'escort'): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const rr = this.civilization.royalRule!;
    if (!rr.isKing) {
      this.showToast('Hanya Raja Elaria yang dapat memanggil Pengawal Kerajaan.');
      return;
    }
    const cost = count * 90;
    if (rr.royalTreasury < cost && this.player.coins < cost) {
      this.showToast(`Butuh ${cost}g dari Kas Kerajaan atau kantongmu untuk memanggil ${count} Pengawal.`);
      return;
    }
    if (rr.royalTreasury >= cost) rr.royalTreasury -= cost;
    else this.player.coins -= cost;

    rr.royalGuardOrder = order;
    for (let i = 0; i < count; i++) {
      if (this.royalGuardUnits.length >= 6) break;
      this.royalGuardUnits.push({
        x: this.player.x + (i % 2 === 0 ? -28 : 28),
        y: this.player.y + 18 + Math.floor(i / 2) * 18,
        atkCd: 0.4,
        dir: 'down',
        anim: 0,
      });
    }
    rr.royalGuardsActive = this.royalGuardUnits.length;
    sound.playAchievement();
    this.showToast(`Memanggil Pengawal Kerajaan (${rr.royalGuardsActive} aktif · perintah: ${order}).`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public setRoyalGuardOrder(order: RoyalGuardOrder): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const rr = this.civilization.royalRule!;
    if (!rr.isKing) return;
    rr.royalGuardOrder = order;
    this.showToast(`Perintah Pengawal Kerajaan: ${order === 'attack' ? 'SERANG' : order === 'hold' ? 'TAHAN' : 'KAWAL'}.`);
    this.hudSlowCacheDirty = true;
    this.emitHud();
  }

  private startFuneralEvent(grave: GraveRecord, message: string): void {
    this.funeralEvent = {
      active: true,
      graveId: grave.id,
      deceasedName: grave.name,
      kind: grave.kind,
      x: grave.x,
      y: grave.y,
      timer: grave.kind === 'hero' || grave.kind === 'spouse' ? 14 : 7,
      duration: grave.kind === 'hero' || grave.kind === 'spouse' ? 14 : 7,
      mourningMessage: message,
    };
    // Gather nearby villagers briefly around the grave with weeping/sad reactions
    let gathered = 0;
    for (const v of this.village.villagers) {
      if (gathered >= 6) break;
      if (v.surrendered || v.profession === 'guard') continue;
      if (Math.hypot(v.x - grave.x, v.y - grave.y) < 420 || grave.kind === 'hero' || grave.kind === 'spouse') {
        const ang = (gathered / 6) * Math.PI * 2;
        v.targetX = grave.x + Math.cos(ang) * 34;
        v.targetY = grave.y + Math.sin(ang) * 26;
        v.emotionalState = 'sad';
        v.dialogue =
          grave.kind === 'hero'
            ? `${v.name} menangis terisak: "Selamat jalan, ${grave.name}... Patung makammu akan selalu kami jaga!"`
            : `${v.name} menunduk berduka: "Turut berduka cita atas kepergian ${grave.name}..."`;
        this.spawnFloatingText(
          v.x,
          v.y - 36,
          grave.kind === 'hero' ? '😢 Selamat jalan...' : '🕊️ Berduka...',
          grave.kind === 'hero' ? '#ffe066' : '#c7dbff'
        );
        gathered++;
      }
    }
    this.hudSlowCacheDirty = true;
  }

  private recordNpcDeath(v: Villager, cause: string): void {
    const detId = `grave_villager_${v.id}`;
    if (this.village.cemetery?.graves?.some((g) => g.id === detId)) {
      v.deathRecorded = true;
      return;
    }
    v.deathRecorded = true;
    const isSpouse = Boolean(v.marriedToPlayer || this.getSpouseIds().includes(v.id));
    const kind: GraveKind = isSpouse ? 'spouse' : v.enslavedByPlayer ? 'slave' : 'villager';
    const roleLabel = isSpouse
      ? `Pasangan (${v.profession})`
      : v.enslavedByPlayer
        ? `Budak (${v.profession})`
        : v.profession;

    const grave = addGraveToCemetery(this.village, this.world, {
      id: detId,
      name: v.name,
      kind,
      roleLabel,
      deathDay: this.day,
      cause,
      hasStatue: false,
      isPlayerWife: isSpouse,
      isHero: false,
      isHeroChild: false,
    });

    if (isSpouse) {
      this.family.spouseIds = (this.family.spouseIds ?? []).filter((sid) => sid !== v.id);
      if (this.family.spouseId === v.id) this.family.spouseId = this.family.spouseIds[0] ?? null;
      const lin = ensureFamilyLineage(this.family, this.village.villagers, this.day, this.playerName);
      upsertLineageNode(lin, {
        id: v.id,
        name: v.name,
        role: 'spouse',
        profession: roleLabel,
        generation: 0,
        alive: false,
        deathDay: this.day,
        deathCause: cause,
        isSlave: Boolean(v.enslavedByPlayer),
        parentIds: [],
        spouseIds: ['player'],
      });
      addLineageEdge(lin, 'player', v.id, 'spouse');
      this.startFuneralEvent(grave, `Pemakaman istri tercinta ${v.name} di Makam Elaria. Warga berkumpul mengiringi dengan duka.`);
      this.showBanner('raid', `Pemakaman ${v.name}`, `Pasanganmu telah dimakamkan di Makam Elaria (${cause}).`);
    } else {
      if (this.funeralEvent === null) {
        this.spawnFloatingText(grave.x, grave.y - 26, `Makam: ${v.name}`, '#d9dde2');
      }
      pushWorldEvent(this.civilization, {
        day: this.day,
        kind: 'generation',
        title: `Makam Baru: ${v.name}`,
        detail: `${v.name} (${roleLabel}) dimakamkan di Makam Elaria (${cause}).`,
      });
    }
    this.hudSlowCacheDirty = true;
  }

  private isPlayerKing(): boolean {
    return Boolean(this.civilization.royalRule?.isKing);
  }

  private onPlayerDamagedBy(
    attacker: { kind: 'monster' | 'stalker' | 'goblin' | 'elf' | 'dragon' | 'divine'; id: string | number }
  ): void {
    const hasBodyguardSlave = this.village.villagers.some(
      (v) => v.enslavedByPlayer && v.slaveTask === 'bodyguard'
    );
    if (hasBodyguardSlave) {
      this.slaveBodyguardTarget = attacker;
      this.slaveBodyguardTargetTimer = 16;
    }
    if (this.royalGuardUnits.length === 0) return;
    this.royalGuardTarget = attacker;
    this.royalGuardTargetTimer = 16;
    if (this.royalGuardAlertCooldown <= 0) {
      this.royalGuardAlertCooldown = 4.5;
      this.showToast('Pengawal Kerajaan segera mengejar penyerangmu!');
    }
  }

  private checkRoyalGreetingProximity(): void {
    const R_SQ = 95 * 95;
    for (let i = 0; i < this.village.villagers.length; i++) {
      const v = this.village.villagers[i];
      if (v.enslavedByPlayer || v.surrendered) continue;
      if (v.profession === 'guard' && (v.angryTimer ?? 0) > 0) continue;
      if (this.royalGreetingNpcCooldowns.has(v.id)) continue;
      const dx = v.x - this.player.x;
      const dy = v.y - this.player.y;
      if (dx * dx + dy * dy < R_SQ) {
        this.royalGreetingCooldown = 16;
        this.royalGreetingNpcCooldowns.set(v.id, 48);
        const line = 'Selamat datang, Raja Kaisar yang agung!';
        v.dialogue = `${v.name} membungkuk hormat: "${line}"`;
        this.spawnFloatingText(v.x, v.y - 40, line, '#ffe680');
        this.showToast(`${v.name}: "${line}"`);
        break;
      }
    }
  }

  private resolveRoyalGuardTargetPos(
    ref: { kind: 'monster' | 'stalker' | 'goblin' | 'elf' | 'dragon' | 'divine'; id: string | number }
  ): { x: number; y: number; reach: number } | null {
    if (ref.kind === 'monster') {
      const m = this.monsters.find((x) => x.id === ref.id);
      return m ? { x: m.x, y: m.y, reach: 34 } : null;
    }
    if (ref.kind === 'stalker') {
      return this.stalker && this.stalker.active
        ? { x: this.stalker.x, y: this.stalker.y, reach: 44 }
        : null;
    }
    if (ref.kind === 'goblin') {
      const g = this.activeGoblins.find((x) => x.id === ref.id);
      return g ? { x: g.x, y: g.y, reach: 32 } : null;
    }
    if (ref.kind === 'elf') {
      const e = this.activeElves.find((x) => x.id === ref.id);
      return e ? { x: e.x, y: e.y, reach: 32 } : null;
    }
    if (ref.kind === 'dragon') {
      const d = this.ecosystem.dragons.find((x) => x.id === ref.id && x.state !== 'dead');
      return d ? { x: (d.tx + 0.5) * TILE_SIZE, y: (d.ty + 0.5) * TILE_SIZE, reach: 54 * d.size } : null;
    }
    if (ref.kind === 'divine') {
      const de = this.civilization.divineEntity;
      return de && de.manifested ? { x: de.bossX, y: de.bossY, reach: 82 } : null;
    }
    return null;
  }

  private strikeRoyalGuardTarget(
    ref: { kind: 'monster' | 'stalker' | 'goblin' | 'elf' | 'dragon' | 'divine'; id: string | number },
    dmg: number
  ): boolean {
    if (ref.kind === 'monster') {
      const idx = this.monsters.findIndex((x) => x.id === ref.id);
      if (idx === -1) return true;
      const m = this.monsters[idx];
      m.hp -= dmg;
      m.hurtTimer = 0.2;
      this.spawnFloatingText(m.x, m.y - 26, `-${dmg}`, '#fde047');
      this.spawnParticles(m.x, m.y - 12, '#ffd966', 5, 45);
      if (m.hp <= 0) {
        this.monsters.splice(idx, 1);
        recordHeroThreatDefeat(this.civilization);
        return true;
      }
      return false;
    }
    if (ref.kind === 'stalker') {
      if (!this.stalker || !this.stalker.active) return true;
      this.stalker.hp -= dmg;
      this.stalker.hurtTimer = 0.2;
      this.spawnFloatingText(this.stalker.x, this.stalker.y - 50, `-${dmg}`, '#fde047');
      this.spawnParticles(this.stalker.x, this.stalker.y - 24, '#ffd966', 7, 55);
      if (this.stalker.hp <= 0) {
        this.spawnDrop('shadow_relic', 1, this.stalker.x, this.stalker.y);
        this.spawnDrop('crystal', 3, this.stalker.x, this.stalker.y);
        this.stalker = null;
        this.journal.stalkerSurvived += 1;
        this.unlockAchievement('stalker_survive');
        sound.playAchievement();
        this.showBanner('boss', 'The Stalker Banished!', 'Pengawal Kerajaan menumpas The Stalker!');
        return true;
      }
      return false;
    }
    if (ref.kind === 'goblin') {
      const idx = this.activeGoblins.findIndex((x) => x.id === ref.id);
      if (idx === -1) return true;
      const g = this.activeGoblins[idx];
      g.hp -= dmg;
      g.hurtTimer = 0.2;
      this.spawnFloatingText(g.x, g.y - 24, `-${dmg}`, '#fde047');
      if (g.hp <= 0) {
        this.activeGoblins.splice(idx, 1);
        return true;
      }
      return false;
    }
    if (ref.kind === 'elf') {
      const idx = this.activeElves.findIndex((x) => x.id === ref.id);
      if (idx === -1) return true;
      const e = this.activeElves[idx];
      e.hp -= dmg;
      e.hurtTimer = 0.2;
      this.spawnFloatingText(e.x, e.y - 24, `-${dmg}`, '#fde047');
      if (e.hp <= 0) {
        this.activeElves.splice(idx, 1);
        return true;
      }
      return false;
    }
    if (ref.kind === 'dragon') {
      const d = this.ecosystem.dragons.find((x) => x.id === ref.id && x.state !== 'dead');
      if (!d) return true;
      const dWx = (d.tx + 0.5) * TILE_SIZE;
      const dWy = (d.ty + 0.5) * TILE_SIZE;
      d.hp -= dmg;
      this.spawnFloatingText(dWx, dWy - 42, `-${dmg}`, '#fde047');
      if (d.hp <= 0) {
        d.hp = 0;
        d.state = 'dead';
        d.respawnDay = this.day + 14;
        if (this.ecosystem.activeDragonDisasterId === d.id) this.ecosystem.activeDragonDisasterId = null;
        this.spawnDrop('dragon_scale', 3, dWx, dWy);
        this.spawnDrop('dragon_bone', 2, dWx, dWy);
        this.spawnDrop('royal_medal', 1, dWx, dWy);
        return true;
      }
      return false;
    }
    if (ref.kind === 'divine') {
      const de = this.civilization.divineEntity;
      if (!de || !de.manifested) return true;
      de.bossHp = Math.max(0, de.bossHp - dmg);
      this.spawnFloatingText(de.bossX, de.bossY - 90, `-${dmg}`, '#fde047');
      if (de.bossHp <= 0) {
        this.handleDivineDefeated();
        return true;
      }
      return false;
    }
    return true;
  }

  private updateRoyalGuards(dt: number): void {
    const rr = this.civilization.royalRule;
    const isKing = Boolean(rr?.isKing);
    // Filter out expired medal-summoned guards (1 in-game day duration) and non-medal guards if no longer King
    let despawnedAny = false;
    for (let i = this.royalGuardUnits.length - 1; i >= 0; i--) {
      const rg = this.royalGuardUnits[i];
      const expired = rg.fromMedal && this.day >= (rg.expiresDay ?? this.day + 1);
      const unauthorized = !rg.fromMedal && !isKing;
      if (expired || unauthorized) {
        this.spawnParticles(rg.x, rg.y - 10, '#fde047', 10, 48);
        this.royalGuardUnits.splice(i, 1);
        despawnedAny = true;
      }
    }
    if (despawnedAny) {
      if (rr) rr.royalGuardsActive = this.royalGuardUnits.length;
      this.syncRoyalGuardsRegistry();
      if (this.royalGuardUnits.length === 0) {
        this.royalGuardTarget = null;
        this.royalGuardTargetTimer = 0;
        this.showToast('Masa tugas Pengawal Kerajaan (1 hari) telah selesai.');
      }
      this.hudSlowCacheDirty = true;
    }
    if (this.royalGuardUnits.length === 0) {
      this.royalGuardTarget = null;
      return;
    }
    const order = rr?.royalGuardOrder ?? 'escort';
    const LEASH_RANGE = 420;
    const DETECT_RANGE = order === 'attack' ? 320 : 210;

    if (this.royalGuardTargetTimer > 0) {
      this.royalGuardTargetTimer = Math.max(0, this.royalGuardTargetTimer - dt);
      if (this.royalGuardTargetTimer <= 0) this.royalGuardTarget = null;
    }

    // Validate locked attacker target (keep chasing until defeated or beyond leash)
    let activeTarget: { kind: 'monster' | 'stalker' | 'goblin' | 'elf' | 'dragon' | 'divine'; id: string | number } | null = null;
    let activePos: { x: number; y: number; reach: number } | null = null;
    if (this.royalGuardTarget) {
      const pos = this.resolveRoyalGuardTargetPos(this.royalGuardTarget);
      if (pos && Math.hypot(pos.x - this.player.x, pos.y - this.player.y) <= LEASH_RANGE) {
        activeTarget = this.royalGuardTarget;
        activePos = pos;
      } else {
        this.royalGuardTarget = null;
      }
    }

    // If no locked attacker, scan nearest hostile threat around the King
    if (!activeTarget && order !== 'hold') {
      let bestDistSq = DETECT_RANGE * DETECT_RANGE;
      const tryPick = (
        kind: 'monster' | 'stalker' | 'goblin' | 'elf' | 'dragon' | 'divine',
        id: string | number,
        x: number,
        y: number,
        reach: number
      ) => {
        const dx = x - this.player.x;
        const dy = y - this.player.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          activeTarget = { kind, id };
          activePos = { x, y, reach };
        }
      };
      for (const m of this.monsters) tryPick('monster', m.id, m.x, m.y, 34);
      if (this.stalker && this.stalker.active) tryPick('stalker', 'stalker', this.stalker.x, this.stalker.y, 44);
      for (const g of this.activeGoblins) {
        if (!g.fleeing && (g.isRaider || g.disposition === 'aggressive')) {
          tryPick('goblin', g.id, g.x, g.y, 32);
        }
      }
      for (const e of this.activeElves) {
        if (!e.fleeing && !e.isAlliedAid && (e.isRaider || e.diplomacy === 'hostile' || e.diplomacy === 'at_war')) {
          tryPick('elf', e.id, e.x, e.y, 32);
        }
      }
      for (const d of this.ecosystem.dragons) {
        if (d.state === 'attacking') {
          tryPick('dragon', d.id, (d.tx + 0.5) * TILE_SIZE, (d.ty + 0.5) * TILE_SIZE, 54 * d.size);
        }
      }
      const de = this.civilization.divineEntity;
      if (de && de.manifested) tryPick('divine', de.id, de.bossX, de.bossY, 82);
    }

    for (let i = 0; i < this.royalGuardUnits.length; i++) {
      const rg = this.royalGuardUnits[i];
      rg.prevX = rg.x;
      rg.prevY = rg.y;
      if (rg.atkCd > 0) rg.atkCd = Math.max(0, rg.atkCd - dt);

      // Anti-stuck leash snap back to King if drifted far (e.g., teleport/fast escape)
      const distToKing = Math.hypot(rg.x - this.player.x, rg.y - this.player.y);
      if (distToKing > LEASH_RANGE + 80) {
        rg.x = this.player.x + Math.cos(i * 1.6 + 0.5) * 32;
        rg.y = this.player.y + Math.sin(i * 1.6 + 0.5) * 32;
      }

      let targetX = this.player.x + Math.cos(i * 1.6 + 0.5) * 34;
      let targetY = this.player.y + Math.sin(i * 1.6 + 0.5) * 34;
      let speed = 116;

      if (activeTarget && activePos && (order !== 'hold' || this.royalGuardTarget !== null)) {
        targetX = activePos.x;
        targetY = activePos.y;
        speed = 142; // brisk intercept pursuit
        const dAtk = Math.hypot(activePos.x - rg.x, activePos.y - rg.y);
        if (dAtk <= activePos.reach && rg.atkCd <= 0) {
          rg.atkCd = 0.78;
          const killed = this.strikeRoyalGuardTarget(activeTarget, 26);
          if (killed) {
            if (this.royalGuardTarget && this.royalGuardTarget.kind === activeTarget.kind && this.royalGuardTarget.id === activeTarget.id) {
              this.royalGuardTarget = null;
            }
            activeTarget = null;
            activePos = null;
          }
        }
      }

      if (order !== 'hold' || activeTarget !== null) {
        const dx = targetX - rg.x;
        const dy = targetY - rg.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
          rg.x += (dx / dist) * speed * dt;
          rg.y += (dy / dist) * speed * dt;
          rg.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
        }
      }
    }

    // Separation steering so Royal Guards never stack into 1 sprite during combat or formation
    const RG_SEP = 22;
    const RG_SEP_SQ = RG_SEP * RG_SEP;
    const RG_PUSH = Math.max(1.0, 48 * dt);
    for (let i = 0; i < this.royalGuardUnits.length; i++) {
      const a = this.royalGuardUnits[i];
      for (let j = i + 1; j < this.royalGuardUnits.length; j++) {
        const b = this.royalGuardUnits[j];
        let sx = a.x - b.x;
        let sy = a.y - b.y;
        let dSq = sx * sx + sy * sy;
        if (dSq >= RG_SEP_SQ) continue;
        if (dSq < 0.01) {
          const ang = i * 2.39996 + j * 1.4;
          sx = Math.cos(ang);
          sy = Math.sin(ang);
          dSq = 1;
        }
        const d = Math.sqrt(dSq);
        const push = Math.min(RG_PUSH, (RG_SEP - d) * 0.42);
        const nx = (sx / d) * push;
        const ny = (sy / d) * push;
        a.x += nx;
        a.y += ny;
        b.x -= nx;
        b.y -= ny;
      }
    }

    // Update real moving flag & pause walk animation when holding formation or blocked
    const rgMinMove = Math.max(0.08, 10 * dt);
    for (let i = 0; i < this.royalGuardUnits.length; i++) {
      const rg = this.royalGuardUnits[i];
      const moved = Math.hypot(rg.x - (rg.prevX ?? rg.x), rg.y - (rg.prevY ?? rg.y));
      rg.moving = moved >= rgMinMove;
      if (rg.moving) {
        rg.anim += dt * 7.5;
      }
    }
  }

  private updateSlaveBodyguards(dt: number): void {
    let guards: Villager[] | null = null;
    for (let i = 0; i < this.village.villagers.length; i++) {
      const v = this.village.villagers[i];
      if (v.enslavedByPlayer && v.slaveTask === 'bodyguard') {
        if (!guards) guards = [];
        guards.push(v);
      }
    }
    if (!guards || guards.length === 0) {
      this.slaveBodyguardTarget = null;
      this.slaveBodyguardTargetTimer = 0;
      return;
    }

    const LEASH_RANGE = 390;
    const DETECT_RANGE = 230;
    if (this.slaveBodyguardTargetTimer > 0) {
      this.slaveBodyguardTargetTimer = Math.max(0, this.slaveBodyguardTargetTimer - dt);
      if (this.slaveBodyguardTargetTimer <= 0) this.slaveBodyguardTarget = null;
    }

    let activeTarget: { kind: 'monster' | 'stalker' | 'goblin' | 'elf' | 'dragon' | 'divine'; id: string | number } | null = null;
    let activePos: { x: number; y: number; reach: number } | null = null;
    if (this.slaveBodyguardTarget) {
      const pos = this.resolveRoyalGuardTargetPos(this.slaveBodyguardTarget);
      if (pos && Math.hypot(pos.x - this.player.x, pos.y - this.player.y) <= LEASH_RANGE) {
        activeTarget = this.slaveBodyguardTarget;
        activePos = pos;
      } else {
        this.slaveBodyguardTarget = null;
      }
    }

    if (!activeTarget) {
      let bestDistSq = DETECT_RANGE * DETECT_RANGE;
      const tryPick = (
        kind: 'monster' | 'stalker' | 'goblin' | 'elf' | 'dragon' | 'divine',
        id: string | number,
        x: number,
        y: number,
        reach: number
      ) => {
        const dx = x - this.player.x;
        const dy = y - this.player.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          activeTarget = { kind, id };
          activePos = { x, y, reach };
        }
      };
      for (const m of this.monsters) tryPick('monster', m.id, m.x, m.y, 34);
      if (this.stalker && this.stalker.active) tryPick('stalker', 'stalker', this.stalker.x, this.stalker.y, 44);
      for (const g of this.activeGoblins) {
        if (!g.fleeing && (g.isRaider || g.disposition === 'aggressive')) {
          tryPick('goblin', g.id, g.x, g.y, 32);
        }
      }
      for (const e of this.activeElves) {
        if (!e.fleeing && !e.isAlliedAid && (e.isRaider || e.diplomacy === 'hostile' || e.diplomacy === 'at_war')) {
          tryPick('elf', e.id, e.x, e.y, 32);
        }
      }
      for (const d of this.ecosystem.dragons) {
        if (d.state === 'attacking') {
          tryPick('dragon', d.id, (d.tx + 0.5) * TILE_SIZE, (d.ty + 0.5) * TILE_SIZE, 54 * d.size);
        }
      }
      const de = this.civilization.divineEntity;
      if (de && de.manifested) tryPick('divine', de.id, de.bossX, de.bossY, 82);
    }

    for (let i = 0; i < guards.length; i++) {
      const v = guards[i];
      const prevCd = this.slaveBodyguardAtkCooldowns.get(v.id) ?? 0;
      const cd = Math.max(0, prevCd - dt);
      this.slaveBodyguardAtkCooldowns.set(v.id, cd);

      const distToPlayer = Math.hypot(v.x - this.player.x, v.y - this.player.y);
      if (distToPlayer > LEASH_RANGE + 70) {
        const ang = i * 1.9 + 0.6;
        v.x = this.player.x + Math.cos(ang) * 32;
        v.y = this.player.y + Math.sin(ang) * 32;
      }

      const followAng = i * 1.9 + 0.6;
      let tx = this.player.x + Math.cos(followAng) * 34;
      let ty = this.player.y + Math.sin(followAng) * 34;
      let speed = 118;

      if (activeTarget && activePos) {
        tx = activePos.x;
        ty = activePos.y;
        speed = 144;
        const dAtk = Math.hypot(activePos.x - v.x, activePos.y - v.y);
        if (dAtk <= activePos.reach + 6 && cd <= 0) {
          this.slaveBodyguardAtkCooldowns.set(v.id, 0.85);
          const dmg = v.profession === 'guard' ? 24 : 16;
          this.spawnParticles(activePos.x, activePos.y - 10, '#f87171', 6, 48);
          this.spawnFloatingText(activePos.x, activePos.y - 26, `-${dmg}`, '#fca5a5');
          const killed = this.strikeRoyalGuardTarget(activeTarget, dmg);
          if (killed) {
            if (
              this.slaveBodyguardTarget &&
              this.slaveBodyguardTarget.kind === activeTarget.kind &&
              this.slaveBodyguardTarget.id === activeTarget.id
            ) {
              this.slaveBodyguardTarget = null;
            }
            activeTarget = null;
            activePos = null;
          }
        }
      }

      const dx = tx - v.x;
      const dy = ty - v.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 14) {
        v.x += (dx / dist) * speed * dt;
        v.y += (dy / dist) * speed * dt;
        v.targetX = tx;
        v.targetY = ty;
        v.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
        v.animTime += dt * 7.2;
      }
    }
  }

  public setRoyalTaxRate(rate: RoyalTaxRate): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const rr = this.civilization.royalRule!;
    if (!rr.isKing) return;
    rr.taxRate = rate;
    if (rate === 'extreme') {
      this.adjustRoyalUnrest(16, 'Pajak kerajaan ekstrem');
    } else if (rate === 'low') {
      rr.unrest = Math.max(0, rr.unrest - 10);
    }
    this.showToast(`Pajak kerajaan diubah ke: ${rate.toUpperCase()}.`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public toggleRoyalSubsidy(): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const rr = this.civilization.royalRule!;
    if (!rr.isKing) return;
    rr.subsidyActive = !rr.subsidyActive;
    if (rr.subsidyActive) rr.unrest = Math.max(0, rr.unrest - 8);
    this.showToast(rr.subsidyActive ? 'Subsidi rakyat diaktifkan (-unrest harian).' : 'Subsidi rakyat dinonaktifkan.');
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public withdrawRoyalTreasury(amount = 200): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const rr = this.civilization.royalRule!;
    if (!rr.isKing) return;
    const take = Math.min(rr.royalTreasury, Math.max(0, amount));
    if (take <= 0) {
      this.showToast('Kas kerajaan kosong.');
      return;
    }
    rr.royalTreasury -= take;
    this.player.coins += take;
    sound.playCoin();
    this.showToast(`Mencairkan ${take}g dari Kas Kerajaan.`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public launchRoyalInvasion(targetName: string, kind: string, brutal = false): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const rr = this.civilization.royalRule!;
    if (!rr.isKing) {
      this.showToast('Hanya Raja Elaria yang berhak melancarkan invasi.');
      return;
    }
    const cost = 150;
    if (rr.royalTreasury < cost) {
      this.showToast(`Butuh ${cost}g di Kas Kerajaan untuk membiayai invasi.`);
      return;
    }
    rr.royalTreasury -= cost;
    const lootGold = brutal ? 460 : 280;
    rr.royalTreasury += lootGold;
    rr.invasionLog.unshift({ day: this.day, targetName, kind, lootGold, brutal });
    if (rr.invasionLog.length > 10) rr.invasionLog.length = 10;

    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'crime',
      title: `Invasi ${brutal ? 'Brutal ' : ''}ke ${targetName}!`,
      detail: `Pasukan kerajaan menaklukkan ${targetName} (${kind}) dan merampas +${lootGold}g ke Kas Kerajaan.`,
    });
    sound.playThunder();
    this.showBanner(
      'boss',
      `INVASI: ${targetName.toUpperCase()}`,
      `Jarahan +${lootGold}g masuk Kas Kerajaan${brutal ? ' — ketidakpuasan rakyat melonjak!' : '.'}`
    );
    if (brutal) {
      this.village.reputation = Math.max(-100, this.village.reputation - 18);
      this.adjustRoyalUnrest(32, `Invasi brutal ke ${targetName}`);
    } else {
      this.adjustRoyalUnrest(12, `Invasi ke ${targetName}`);
    }
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  private adjustRoyalUnrest(delta: number, reason: string): void {
    const rr = this.civilization.royalRule;
    if (!rr || !rr.isKing) return;
    rr.unrest = Math.max(0, Math.min(100, rr.unrest + delta));
    if (rr.unrest >= 100) {
      this.triggerRoyalCoup(reason);
    }
  }

  private advanceRoyalRuleDay(): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const rr = this.civilization.royalRule!;
    if (!rr.isKing || rr.lastEconomyDay === this.day) return;
    rr.lastEconomyDay = this.day;

    const taxIncome =
      rr.taxRate === 'low' ? 140 : rr.taxRate === 'normal' ? 280 : rr.taxRate === 'high' ? 460 : 720;
    const subsidyCost = rr.subsidyActive ? 160 : 0;
    rr.royalTreasury = Math.max(0, rr.royalTreasury + taxIncome - subsidyCost);

    let unrestDelta =
      rr.taxRate === 'low' ? -8 : rr.taxRate === 'normal' ? -2 : rr.taxRate === 'high' ? 10 : 22;
    if (rr.subsidyActive) unrestDelta -= 10;
    if (this.village.reputation < 0) unrestDelta += 10;
    this.adjustRoyalUnrest(unrestDelta, rr.taxRate === 'extreme' ? 'Pajak ekstrem mencekik rakyat' : 'Ketidakpuasan pemerintahan');
  }

  public triggerRoyalCoup(reason: string): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const rr = this.civilization.royalRule!;
    if (!rr.isKing) return;
    rr.isKing = false;
    rr.royalArsenalUnlocked = false;
    rr.royalArsenalClaimed = false;
    rr.royalGuardsActive = 0;
    rr.unrest = 0;
    rr.coupCount += 1;
    rr.lastCoupDay = this.day;
    rr.coupHistory.unshift({ day: this.day, reason });
    if (rr.coupHistory.length > 8) rr.coupHistory.length = 8;
    this.royalGuardUnits = [];
    this.civilization.royalTitle = undefined;
    this.civilization.heroTitle = 'Traveler';
    this.village.reputation = Math.max(-100, this.village.reputation - 25);

    this.coupAnimTimer = this.coupAnimDuration;
    this.shakeTimer = 0.85;
    this.shakeStrength = 5;
    sound.playThunder();
    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'crime',
      title: 'KUDETA RAKYAT! Raja Digulingkan!',
      detail: `Rakyat memberontak karena: ${reason}. Gelar Raja & pengawal dicabut.`,
    });
    this.showBanner('raid', 'KUDETA! TAHTA DIRUNTUHKAN!', `Rakyat menggulingkanmu karena ${reason}. Semua atribut Raja dicabut.`);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public performThroneMitigation(action: 'charity' | 'decree' | 'statue'): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const rr = this.civilization.royalRule!;
    const ic = this.civilization.imperialCareer!;
    const isKing = rr.isKing;
    const isOfficial = !isKing && ic.rank !== 'none';
    if (!isKing && !isOfficial) {
      this.showToast('Hanya Pejabat Kekaisaran atau Raja yang bisa menjalankan aksi ini.');
      return;
    }
    const lw = this.ecosystem.livingWorld;
    const payFromTreasury = isKing;
    const canAfford = (cost: number) => (payFromTreasury ? rr.royalTreasury >= cost : this.player.coins >= cost);
    const spend = (cost: number) => {
      if (payFromTreasury) rr.royalTreasury = Math.max(0, rr.royalTreasury - cost);
      else this.player.coins = Math.max(0, this.player.coins - cost);
    };

    if (action === 'charity') {
      const cost = 120;
      if (!canAfford(cost)) {
        this.showToast(`Butuh ${cost}g ${payFromTreasury ? 'di Kas Kerajaan' : 'koin'} untuk sedekah.`);
        return;
      }
      spend(cost);
      this.village.reputation = Math.min(100, this.village.reputation + 8);
      if (isKing) {
        const f = normalizeRoyalFactions(rr);
        rr.unrest = Math.max(0, rr.unrest - 18);
        f.loyalists = Math.min(100, f.loyalists + 10);
        f.opposition = Math.max(0, f.opposition - 14);
        rr.lastCharityDay = this.day;
      } else {
        const f = normalizeImperialFactions(ic);
        f.loyalists = Math.min(100, f.loyalists + 10);
        f.opposition = Math.max(0, f.opposition - 14);
        ic.lastCharityDay = this.day;
      }
      // Ease village grudges gently
      for (const v of this.village.villagers) {
        if ((v.criminalGrudge ?? 0) > 0) v.criminalGrudge = Math.max(0, (v.criminalGrudge ?? 0) - 12);
      }
      if (lw?.grudges) {
        for (const g of lw.grudges) g.intensity = Math.max(0, g.intensity - 12);
      }
      pushWorldRumor(lw, `${isKing ? 'Raja' : 'Pejabat'} membagikan sedekah ${cost}g kepada rakyat!`, 'politics', this.day, this.ecosystem.blackMarket);
      sound.playCoin();
      this.showToast(`Sedekah dibagikan (-${cost}g): oposisi & dendam mereda.`);
    } else if (action === 'decree') {
      const cd = (isKing ? rr.decreeCooldownDay : ic.decreeCooldownDay) ?? -99;
      if (this.day <= cd) {
        this.showToast(`Dekrit berikutnya bisa diterbitkan pada Hari ${cd + 1}.`);
        return;
      }
      ic.decreesIssued += 1;
      if (isKing) {
        const f = normalizeRoyalFactions(rr);
        rr.decreeCooldownDay = this.day + 1;
        rr.unrest = Math.max(0, rr.unrest - 12);
        f.loyalists = Math.min(100, f.loyalists + 7);
        f.merchants = Math.min(100, f.merchants + 8);
        f.nobles = Math.min(100, f.nobles + 5);
        f.opposition = Math.max(0, f.opposition - 10);
        rr.activeDecreeNote = `Dekrit Stabilitas Hari ${this.day}`;
      } else {
        const f = normalizeImperialFactions(ic);
        ic.decreeCooldownDay = this.day + 1;
        f.loyalists = Math.min(100, f.loyalists + 8);
        f.opposition = Math.max(0, f.opposition - 10);
      }
      // Gently soothe local shortages via emergency reserve
      if (this.village.localEconomy && this.village.localEconomy.shortages.length > 0) {
        this.village.food += 5;
        this.village.wood += 5;
      }
      pushWorldRumor(lw, `Dekrit Stabilitas baru diterbitkan — pasar & rakyat lebih tenang.`, 'politics', this.day, this.ecosystem.blackMarket);
      sound.playClick();
      this.showToast('Dekrit Stabilitas diterbitkan: pendukung naik, oposisi turun.');
    } else if (action === 'statue') {
      const goldCost = 220;
      const stoneCost = 10;
      if (!canAfford(goldCost)) {
        this.showToast(`Butuh ${goldCost}g ${payFromTreasury ? 'di Kas Kerajaan' : 'koin'} untuk membangun patung.`);
        return;
      }
      if (this.village.stone < stoneCost && this.countItem('stone') < stoneCost) {
        this.showToast(`Butuh ${stoneCost} Batu (di inventori atau stok desa).`);
        return;
      }
      spend(goldCost);
      if (this.countItem('stone') >= stoneCost) this.consumeItem('stone', stoneCost);
      else this.village.stone = Math.max(0, this.village.stone - stoneCost);
      this.civilization.hasPlayerMonument = true;
      if (isKing) {
        const f = normalizeRoyalFactions(rr);
        rr.statueCount = (rr.statueCount ?? 0) + 1;
        rr.unrest = Math.max(0, rr.unrest - 22);
        f.loyalists = Math.min(100, f.loyalists + 12);
        f.nobles = Math.min(100, f.nobles + 10);
        f.opposition = Math.max(0, f.opposition - 15);
      } else {
        const f = normalizeImperialFactions(ic);
        ic.statueCount = (ic.statueCount ?? 0) + 1;
        f.loyalists = Math.min(100, f.loyalists + 12);
        f.opposition = Math.max(0, f.opposition - 15);
      }
      pushWorldRumor(lw, `Patung kehormatan didirikan! Legitimasi ${isKing ? 'Raja' : 'Pejabat'} menguat.`, 'politics', this.day, this.ecosystem.blackMarket);
      sound.playFanfare?.();
      this.showToast(`Patung kehormatan selesai dibangun (-${goldCost}g, -${stoneCost} Batu)!`);
    }

    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  private renderCoupAnimation(ctx: CanvasRenderingContext2D): void {
    if (this.coupAnimTimer <= 0) return;
    const t = 1 - Math.max(0, Math.min(1, this.coupAnimTimer / this.coupAnimDuration));
    const w = this.viewWidth;
    const h = this.viewHeight;
    ctx.save();
    // Dark crimson rebellion vignette
    const vignette = Math.sin(t * Math.PI) * 0.62;
    ctx.fillStyle = `rgba(60, 10, 14, ${vignette})`;
    ctx.fillRect(0, 0, w, h);

    // Falling, shattering golden crown in the center
    const cx = w / 2;
    const cy = h * 0.42 + t * t * 140;
    const split = t * 54;
    ctx.globalAlpha = Math.max(0, 1 - Math.pow(t, 1.8));
    // Left half of crown
    ctx.save();
    ctx.translate(cx - split, cy);
    ctx.rotate(-t * 1.1);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-24, -10, 22, 18);
    ctx.fillRect(-24, -22, 8, 12);
    ctx.fillRect(-10, -26, 8, 16);
    ctx.restore();
    // Right half of crown
    ctx.save();
    ctx.translate(cx + split, cy);
    ctx.rotate(t * 1.1);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(2, -10, 22, 18);
    ctx.fillRect(2, -26, 8, 16);
    ctx.fillRect(16, -22, 8, 12);
    ctx.restore();

    // Dramatic deposition banner
    ctx.globalAlpha = Math.sin(t * Math.PI);
    ctx.font = 'bold 16px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1f0608';
    ctx.fillText('KUDETA! RAJA DIGULINGKAN', cx + 2, h * 0.28 + 2);
    ctx.fillStyle = '#fde68a';
    ctx.fillText('KUDETA! RAJA DIGULINGKAN', cx, h * 0.28);
    ctx.restore();
  }

  public promoteImperialCareer(): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const ic = this.civilization.imperialCareer ?? createInitialImperialCareerState();
    this.civilization.imperialCareer = ic;
    const curIdx = IMPERIAL_CAREER_TIERS.findIndex((t) => t.rank === ic.rank);
    const next = IMPERIAL_CAREER_TIERS[curIdx + 1];
    if (!next) {
      this.showToast('Kamu sudah mencapai puncak jabatan dewan Kekaisaran!');
      return;
    }
    const contrib = this.civilization.contributionScore ?? 0;
    if (this.village.reputation < next.reqRep || contrib < next.reqContrib || this.player.coins < next.reqGold) {
      this.showToast(
        `Syarat ${next.label}: Rep ${next.reqRep}, Kontribusi ${next.reqContrib}, ${next.reqGold}g.`
      );
      return;
    }
    if (next.rank === 'king') {
      const hasRoyalHonor = this.countItem('royal_medal') >= 1 || Boolean(this.civilization.royalTitle);
      if (!hasRoyalHonor) {
        this.showToast('Syarat menjadi Raja Elaria: miliki minimal 1 Royal Medal of Honor (drop Naga/Dewa) atau Gelar Kerajaan.');
        return;
      }
    }
    this.player.coins -= next.reqGold;
    ic.rank = next.rank;
    ic.level = next.level;
    ic.promotedDay = this.day;
    if (next.powerKey && !ic.unlockedPowers.includes(next.powerKey)) {
      ic.unlockedPowers.push(next.powerKey);
    }
    if (next.rank === 'king') {
      this.civilization.heroTitle = 'Raja Elaria';
      this.civilization.royalTitle = {
        title: 'Raja Elaria',
        grantedDay: this.day,
        reason: 'Promosi penuh jenjang jabatan Kerajaan & Kekaisaran',
        reputationBonus: 35,
      };
      const rr = this.civilization.royalRule ?? createInitialRoyalRuleState(true);
      rr.isKing = true;
      rr.crownedDay = this.day;
      rr.royalTreasury = Math.max(1200, rr.royalTreasury + 1200);
      rr.royalArsenalUnlocked = true;
      rr.unrest = Math.max(0, rr.unrest - 25);
      this.civilization.royalRule = rr;
      this.village.reputation = Math.min(100, this.village.reputation + 20);
      this.showBanner('boss', 'DINOBATKAN: RAJA ELARIA!', 'Kamu resmi naik takhta lewat promosi jabatan penuh! Kekuasaan kerajaan & risiko kudeta aktif.');
    } else {
      this.showBanner('achievement', `Jabatan Baru: ${next.label}!`, `Kekuasaan terbuka: ${next.powerLabel}`);
    }
    const emp = this.ensureEmpire();
    emp.empireRelation = Math.min(100, emp.empireRelation + 12);
    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'treaty',
      title: `Promosi Jabatan: ${next.label}`,
      detail: `Membuka kekuasaan khusus: ${next.powerLabel} — ${next.powerDesc}`,
    });
    sound.playAchievement();
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public useImperialPower(powerKey: ImperialPowerKey): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const ic = this.civilization.imperialCareer!;
    if (!ic.unlockedPowers.includes(powerKey)) {
      this.showToast('Kekuasaan ini belum terbuka — tingkatkan jabatanmu dulu!');
      return;
    }
    const lastDay = ic.powerCooldownDay[powerKey] ?? -99;
    if (this.day <= lastDay) {
      this.showToast('Kekuasaan ini sudah digunakan hari ini. Bisa dipakai lagi besok.');
      return;
    }
    ic.powerCooldownDay[powerKey] = this.day;
    ic.decreesIssued += 1;
    const emp = this.ensureEmpire();

    if (powerKey === 'petition_pardon') {
      emp.law.wantedLevel = Math.max(0, emp.law.wantedLevel - 1);
      if (this.village.criminalRecord) {
        this.village.criminalRecord.wantedLevel = Math.max(0, this.village.criminalRecord.wantedLevel - 1);
      }
      this.crimeAlertTimer = 0;
      this.showToast('Petisi Pengampunan disahkan: Wanted Level turun & penjaga tenang!');
    } else if (powerKey === 'patrol_budget') {
      this.player.coins += 140;
      for (const v of this.village.villagers) {
        v.panicTimer = 0;
        v.fearOfPlayer = Math.max(0, (v.fearOfPlayer ?? 0) - 25);
      }
      sound.playCoin();
      this.showToast('Anggaran Daerah cair: +140g & warga desa kembali tenang!');
    } else if (powerKey === 'trade_policy') {
      this.player.coins += 260;
      this.village.reputation = Math.min(100, this.village.reputation + 8);
      if (this.civilization.royalRule) {
        this.civilization.royalRule.unrest = Math.max(0, this.civilization.royalRule.unrest - 18);
      }
      sound.playCoin();
      this.showToast('Stimulus Dagang & Pajak berlaku: +260g, +8 Rep, unrest turun!');
    } else if (powerKey === 'command_garrison') {
      emp.law.wantedLevel = 0;
      emp.law.activeCharges = [];
      if (this.village.criminalRecord) this.village.criminalRecord.wantedLevel = 0;
      this.village.raidActive = false;
      this.village.raidTimer = 0;
      this.crimeAlertTimer = 0;
      this.showBanner('levelup', 'Komando Pasukan Lokal!', 'Garnisun Kekaisaran mengamankan desa, menghentikan raid & memulihkan ketertiban.');
    }
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public tryManifestDivine(): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const de = this.civilization.divineEntity!;
    if (de.manifested || de.awaitingRebirth || this.civilization.skyRealm?.active) return;
    const spawnX = this.player.x + 150;
    const spawnY = this.player.y - 40;
    manifestDivineBoss(this.civilization, spawnX, spawnY);
    this.triggerDivineBeam(spawnX, spawnY, 'MURKA SANG DEWA', 3.6);
    this.shakeTimer = 0.65;
    this.shakeStrength = 5.5;
    sound.playThunder();
    this.showBanner(
      'boss',
      `SANG DEWA (GEN-${de.generation}) TURUN!`,
      'Kemarahan Dewa memuncak! Semua makhluk berlutut tunduk — bersiaplah bertarung!'
    );
    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'crime',
      title: `Manifestasi Agung Dewa Gen-${de.generation}!`,
      detail: 'Wujud humanoid raksasa sebesar naga turun ke Elaria. Semua mob & NPC berlutut.',
    });
    this.saveGame();
    this.emitHud();
  }

  private updateDivineBoss(dt: number): void {
    const de = this.civilization.divineEntity;
    if (!de || !de.manifested) return;
    const dx = this.player.x - de.bossX;
    const dy = this.player.y - de.bossY;
    const dist = Math.hypot(dx, dy);
    if (dist > 140 && dist < 680) {
      de.bossX += (dx / dist) * 32 * dt;
      de.bossY += (dy / dist) * 32 * dt;
    }

    // Resolve active telegraph attack
    if (de.bossTelegraphTimer > 0) {
      de.bossTelegraphTimer -= dt;
      if (de.bossTelegraphTimer <= 0) {
        if (de.bossTelegraphType === 'lance') {
          this.triggerDivineBeam(de.bossTelegraphX, de.bossTelegraphY, 'TOMBAK LANGIT', 0.9);
          sound.playThunder();
          this.shakeTimer = 0.25;
          this.shakeStrength = 4;
          if (Math.hypot(this.player.x - de.bossTelegraphX, this.player.y - de.bossTelegraphY) < 42 && this.player.invulnTimer <= 0) {
            this.player.invulnTimer = 0.7;
            this.applyDamageToPlayer(24, { label: 'Tombak Dewa', color: '#ffe680', source: 'divine' });
            this.onPlayerDamagedBy({ kind: 'divine', id: de.id });
            if (this.player.hp <= 0) this.handleFaint('divine');
          }
        } else if (de.bossTelegraphType === 'shockwave') {
          this.divineShockwaveVfx = { x: de.bossX, y: de.bossY, radius: 16, maxRadius: 210, life: 0.65, maxLife: 0.65 };
          sound.playThunder();
          if (dist < 200 && this.player.invulnTimer <= 0) {
            this.player.invulnTimer = 0.75;
            this.applyDamageToPlayer(18, { label: 'Gelombang Suci', color: '#fff3b0', source: 'divine' });
            this.onPlayerDamagedBy({ kind: 'divine', id: de.id });
            if (this.player.hp <= 0) this.handleFaint('divine');
          }
        } else if (de.bossTelegraphType === 'orbs') {
          if (dist < 290 && this.player.invulnTimer <= 0) {
            this.player.invulnTimer = 0.65;
            this.applyDamageToPlayer(14, { label: 'Cahaya Penghakiman', color: '#ffe98a', source: 'divine' });
            this.onPlayerDamagedBy({ kind: 'divine', id: de.id });
            if (this.player.hp <= 0) this.handleFaint('divine');
          }
        }
        de.bossTelegraphType = 'none';
      }
      return;
    }

    de.bossAttackCooldown -= dt;
    if (de.bossAttackCooldown <= 0 && dist < 440) {
      de.bossAttackCooldown = 3.2;
      const roll = Math.random();
      if (roll < 0.45) {
        de.bossTelegraphType = 'lance';
        de.bossTelegraphX = this.player.x;
        de.bossTelegraphY = this.player.y;
        de.bossTelegraphTimer = 1.15;
      } else if (roll < 0.8) {
        de.bossTelegraphType = 'shockwave';
        de.bossTelegraphTimer = 0.65;
      } else {
        de.bossTelegraphType = 'orbs';
        de.bossTelegraphTimer = 0.55;
      }
    }
  }

  private handleDivineDefeated(): void {
    const de = this.civilization.divineEntity;
    if (!de) return;
    const defeatedGen = de.generation;
    const rumor = `Gosip Global: Sang Dewa (Gen-${defeatedGen}) telah dikalahkan oleh ${this.playerName}! Gelar kehormatan diberikan — naikkan jenjang jabatan Kerajaan untuk merebut takhta Raja sejati!`;
    de.globalRumors.unshift(rumor);
    if (de.globalRumors.length > 10) de.globalRumors.length = 10;
    if (this.ecosystem.blackMarket) {
      this.ecosystem.blackMarket.rumors.unshift(rumor);
      if (this.ecosystem.blackMarket.rumors.length > 10) this.ecosystem.blackMarket.rumors.length = 10;
    }
    for (const v of this.village.villagers) {
      v.dialogue = `${v.name} berbisik takjub: "Engkau telah menumbangkan Dewa! Namun langit terasa makin berat..."`;
    }

    // Do NOT bypass Kingdom career promotion! Reward medal, gold, reputation, contribution & royal honor.
    this.civilization.contributionScore = (this.civilization.contributionScore ?? 0) + 100;
    this.civilization.royalTitle = {
      title: 'Penakluk Dewa',
      grantedDay: this.day,
      reason: `Menaklukkan Manifestasi Agung Dewa (Gen-${defeatedGen})`,
      reputationBonus: 25,
    };
    this.village.reputation = Math.min(100, this.village.reputation + 25);
    this.player.coins += 500;
    this.addItem('royal_medal', 1, false);
    this.journal.bossesDefeated += 1;
    this.journal.totalSlain += 1;
    this.gainSkillXp('combat', 300);

    // Arm the 5 Secret Gods 1-day condemnation countdown!
    const fgState = normalizeFiveGodsState(this.civilization.fiveGods);
    this.civilization.fiveGods = fgState;
    armFiveGodsCondemnation(fgState, this.day, `Menumbangkan Sang Dewa (Gen-${defeatedGen})`);

    // Reincarnate brand-new Divine entity silently from the void (hidden, no physical sprite!)
    const rebirthWarning = reincarnateDivineFromVoid(this.civilization, this.day);

    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'treaty',
      title: 'Penakluk Dewa! (Syarat Takhta Terbuka)',
      detail: rumor,
    });
    pushWorldEvent(this.civilization, {
      day: this.day,
      kind: 'crime',
      title: 'Kecaman Lima Dewa dalam 1 Hari!',
      detail: 'Setelah menumbangkan Sang Dewa, lima dewa rahasia bersiap menghakimi Elaria dalam 1 hari.',
    });
    sound.playAchievement();
    this.showBanner('boss', 'SANG DEWA TUMBANG!', '+500g, +1 Royal Medal (panggil pengawal), +100 Kontribusi. Hati-hati: kecaman 5 Dewa datang dalam 1 hari!');
    this.showToast(rebirthWarning);
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  private updateFiveGodsCondemnation(dt: number): void {
    if (this.demonEndingState.endingActive) return;
    const fg = this.civilization.fiveGods;
    if (!fg || !fg.condemnationActive) return;

    fg.stormTimer = Math.max(0, fg.stormTimer - dt);
    fg.boltCooldown -= dt;

    // Keep the 5 distinct gods orbiting around the player in the sky
    const radius = 122;
    for (let i = 0; i < fg.gods.length; i++) {
      const g = fg.gods[i];
      g.angle += dt * 0.42;
      g.x = this.player.x + Math.cos(g.angle) * radius;
      g.y = this.player.y + Math.sin(g.angle) * radius - 34;
    }

    // Extreme continuous earthquake shake
    this.shakeTimer = Math.max(this.shakeTimer, 0.35);
    this.shakeStrength = Math.max(this.shakeStrength, 9.5);

    if (fg.boltCooldown <= 0) {
      fg.boltCooldown = 0.55;
      const hitPlayer = Math.random() < 0.48;
      const bx = hitPlayer ? this.player.x : this.player.x + (Math.random() - 0.5) * 260;
      const by = hitPlayer ? this.player.y : this.player.y + (Math.random() - 0.5) * 180;
      const pickGod = fg.gods[Math.floor(Math.random() * fg.gods.length)];
      this.fiveGodLightningBolts.push({
        x: bx,
        y: by,
        life: 0.45,
        maxLife: 0.45,
        color: pickGod?.color ?? '#ffe066',
      });
      if (this.fiveGodLightningBolts.length > 18) this.fiveGodLightningBolts.shift();
      this.spawnParticles(bx, by - 6, pickGod?.color ?? '#ffe066', 8, 72);
      sound.playThunder();
      if (Math.hypot(this.player.x - bx, this.player.y - by) < 42 && !this.centurySkipRunning) {
        this.applyDamageToPlayer(34, {
          label: `Petir ${pickGod?.name ?? 'Lima Dewa'}`,
          color: pickGod?.color ?? '#ffe066',
          source: 'five_gods',
        });
        if (this.player.hp <= 0) {
          this.handleFaint('five_gods');
          return;
        }
      }
    }

    if (fg.stormTimer <= 0 && !this.centurySkipRunning) {
      resetFiveGodsAfterCentury(fg);
      this.showToast('Badai kecaman lima dewa mereda untuk sementara waktu.');
    }
  }

  public startCenturySkip(): void {
    if (this.centurySkipRunning) return;
    this.centurySkipRunning = true;
    this.centurySkipProgress = 0;
    this.centurySkipSummary = null;

    const startDay = this.day;
    const TARGET_DAYS = 100;
    const BATCH_SIZE = 10;
    const MAX_ALIVE_CHILDREN_CAP = 18;
    const MAX_GRAVES_CAP = 40;
    const MAX_VILLAGERS_CAP = 26;

    // Strictly null-safe snapshots before batching
    const initialSpouseIds = (this.getSpouseIds() ?? []).filter((id): id is string => typeof id === 'string' && id.length > 0);
    const hadSpouse = initialSpouseIds.length > 0;
    const initialSlaves = Array.isArray(this.village.villagers)
      ? this.village.villagers.filter((v) => Boolean(v && v.enslavedByPlayer))
      : [];
    const hadSlaves = initialSlaves.length > 0;

    let generationsPassed = 0;
    let gravesAdded = 0;
    let villagersReplaced = 0;

    // Quiet active storm immediately during century skip simulation
    if (this.civilization.fiveGods) {
      resetFiveGodsAfterCentury(this.civilization.fiveGods);
    }
    this.fiveGodLightningBolts = [];
    this.shakeTimer = 0;
    this.shakeStrength = 0;
    this.emitHud();

    const runBatch = () => {
      const remaining = TARGET_DAYS - this.centurySkipProgress;
      const stepDays = Math.min(BATCH_SIZE, remaining);

      for (let i = 0; i < stepDays; i++) {
        this.day += 1;
        this.centurySkipProgress += 1;

        // Rotate season smoothly every DAYS_PER_SEASON
        const sIdx = Math.floor((this.day - 1) / DAYS_PER_SEASON) % SEASONS.length;
        this.season = SEASONS[sIdx];

        // 1) Null-safe Spouse handling (skip completely if empty!)
        const activeSpouseIds = (this.getSpouseIds() ?? []).filter((id): id is string => typeof id === 'string' && id.length > 0);
        if (activeSpouseIds.length > 0 && Array.isArray(this.village.villagers)) {
          for (const spId of activeSpouseIds) {
            const spouse = this.village.villagers.find((v) => v && v.id === spId);
            if (!spouse) continue;
            spouse.ageDays = (spouse.ageDays ?? 0) + 1;
          }
        }

        // 2) Null-safe Slave handling (skip completely if empty!)
        if (Array.isArray(this.village.villagers)) {
          for (let vi = 0; vi < this.village.villagers.length; vi++) {
            const v = this.village.villagers[vi];
            if (!v || !v.enslavedByPlayer) continue;
            v.slaveLastWorkDay = (v.slaveLastWorkDay ?? 0) + 1;
          }
        }

        // 3) Null-safe Children & Lineage aging with strict caps so saves never explode
        if (Array.isArray(this.family.children) && this.family.children.length > 0) {
          for (let ci = 0; ci < this.family.children.length; ci++) {
            const c = this.family.children[ci];
            if (!c || c.alive === false || c.deathRecorded) continue;
            c.ageDays = (c.ageDays ?? 0) + 1;
            if (c.ageDays >= CHILD_ADULT_DAYS && c.stage !== 'adult' && c.stage !== 'elder') {
              c.stage = 'adult';
            } else if (c.ageDays >= CHILD_ELDER_DAYS && !c.elderRecorded) {
              c.elderRecorded = true;
              c.stage = 'elder';
            } else if (c.ageDays >= CHILD_DEATH_DAYS && !c.deathRecorded) {
              c.deathRecorded = true;
              c.alive = false;
              c.deathDay = this.day;
              generationsPassed++;
              const curGraves = this.village.cemetery?.graves?.length ?? 0;
              if (curGraves < MAX_GRAVES_CAP) {
                addGraveToCemetery(this.village, this.world, {
                  id: `grave_c100_${c.id}`,
                  name: c.name || 'Keturunan',
                  kind: c.villageRecognizedHero ? 'hero' : 'villager',
                  roleLabel: c.professionLabel ?? 'Villager Elaria',
                  deathDay: this.day,
                  cause: `Berpulang dalam 100 hari (usia ${c.ageDays} hari)`,
                  hasStatue: Boolean(c.villageRecognizedHero),
                  isHero: Boolean(c.villageRecognizedHero),
                });
                gravesAdded++;
              }
            }
          }
          // Trim dead entries only if excessively huge while keeping cap safe
          if (this.family.children.length > MAX_ALIVE_CHILDREN_CAP * 2) {
            this.family.children = this.family.children.slice(-MAX_ALIVE_CHILDREN_CAP * 2);
          }
        }

        // 4) Bounded village generational turnover (every 20 days replace aging non-slave villagers safely)
        if (this.centurySkipProgress % 20 === 0 && Array.isArray(this.village.villagers)) {
          const capCount = Math.min(MAX_VILLAGERS_CAP, this.village.villagers.length);
          for (let vi = 0; vi < capCount; vi++) {
            const v = this.village.villagers[vi];
            if (!v || v.enslavedByPlayer || v.marriedToPlayer) continue;
            if ((v.ageDays ?? 0) >= 12) {
              v.ageDays = 3;
              v.lifeStage = 'adult';
              v.retired = false;
              v.generation = (v.generation ?? 1) + 1;
              villagersReplaced++;
            } else {
              v.ageDays = (v.ageDays ?? 0) + 4;
            }
          }
        }
        // 5) Null-safe 7-day Empire succession sync during batch skip
        if (this.day % 7 === 0 && this.ecosystem?.empire) {
          advanceEmpireDay(this.ecosystem.empire, this.day, this.village.reputation ?? 0);
        }
      }

      this.emitHud();

      if (this.centurySkipProgress < TARGET_DAYS) {
        this.centurySkipTimer = window.setTimeout(runBatch, 38);
      } else {
        this.centurySkipTimer = null;
        this.centurySkipRunning = false;
        this.chunks.setSeason(this.season);

        // Awaken player safely inside the home village
        this.activeInteriorId = null;
        this.outdoorPos = null;
        const monPos = this.findSafeTeleportSpot(
          (this.village.centerTx + 1.5) * TILE_SIZE,
          (this.village.centerTy + 0.8) * TILE_SIZE
        );
        const wakePos = this.findSafeTeleportSpot(
          (this.village.centerTx + 0.5) * TILE_SIZE,
          (this.village.centerTy + 1.6) * TILE_SIZE
        );

        // Build small/mini nameless player statue + flower wreaths!
        this.civilization.miniMonument = {
          placed: true,
          x: monPos.x,
          y: monPos.y,
          builtDay: this.day,
          hasWreaths: true,
        };
        this.civilization.centurySkipCount = (this.civilization.centurySkipCount ?? 0) + 1;

        this.player.x = wakePos.x;
        this.player.y = wakePos.y;
        this.player.hp = this.player.maxHp;
        this.player.stamina = this.player.maxStamina;
        this.player.hunger = this.player.maxHunger;
        this.player.thirst = this.player.maxThirst;
        this.player.vx = 0;
        this.player.vy = 0;
        this.lastDamageSource = 'unknown';
        this.lastDamageLabel = '';
        this.syncPlayerPrevPos();
        this.centerCameraImmediate();

        const livingDescendants = Array.isArray(this.family.children)
          ? this.family.children.filter((c) => c && c.alive !== false && !c.deathRecorded).length
          : 0;
        const summary = buildCenturySkipSummary({
          startDay,
          endDay: this.day,
          hadSpouse,
          hadSlaves,
          livingDescendants,
          generationsPassed,
          gravesAdded,
          villagersReplaced,
        });
        this.centurySkipSummary = summary;
        this.civilization.lastCenturySummary = summary;

        pushWorldEvent(this.civilization, {
          day: this.day,
          kind: 'generation',
          title: summary.title,
          detail: summary.narrativeLines[0] ?? 'Seratus hari berlalu setelah kecaman lima dewa.',
        });

        this.hudSlowCacheDirty = true;
        this.saveGame();
        this.emitHud();
      }
    };

    this.centurySkipTimer = window.setTimeout(runBatch, 38);
  }

  public dismissCenturySummary(): void {
    this.centurySkipSummary = null;
    sound.playClick();
    this.emitHud();
  }

  public enterSkyRealm(): void {
    normalizeHeroSystems(this.civilization, this.world.seed);
    const fresh = createInitialSkyRealmState();
    const existing = this.civilization.skyRealm!;
    this.civilization.skyRealm = {
      ...fresh,
      active: true,
      inDivineRealm: true,
      lastKillerType: 'divine',
      returnPosition: { x: this.world.spawnX, y: this.world.spawnY, interiorId: null },
      escapeCount: existing.escapeCount,
      enteredCount: existing.enteredCount + 1,
    };
    this.civilization.inDivineRealm = true;
    this.activeInteriorId = null;
    this.player.hp = Math.max(40, this.player.hp);
    this.player.stamina = Math.max(70, this.player.stamina);
    this.player.sitting = false;
    this.skyRealmHurtCooldown = 1.2;
    this.showBanner('rare', 'Alam Dewa — Atas Awan', 'Hindari Penjaga Dewa dan capai Gerbang Pulang untuk kembali ke Elaria!');
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  public exitSkyRealm(): void {
    const sr = this.civilization.skyRealm;
    if (!sr) return;
    const ret = sr.returnPosition;
    sr.active = false;
    sr.inDivineRealm = false;
    sr.lastKillerType = undefined;
    sr.escapeCount += 1;
    this.civilization.inDivineRealm = false;
    this.lastDamageSource = 'unknown';
    this.lastDamageLabel = '';
    this.player.x = ret?.x ?? this.world.spawnX;
    this.player.y = ret?.y ?? this.world.spawnY;
    this.activeInteriorId = ret?.interiorId ?? null;
    this.player.hp = Math.max(75, Math.round(this.player.maxHp * 0.75));
    this.player.stamina = Math.max(80, Math.round(this.player.maxStamina * 0.8));
    this.player.hunger = Math.max(60, this.player.hunger);
    this.player.thirst = Math.max(60, this.player.thirst);
    this.syncPlayerPrevPos();
    this.centerCameraImmediate();
    sound.playAchievement();
    this.showBanner('achievement', 'Kembali dari Alam Dewa!', 'Kamu berhasil menghindari Penjaga Dewa dan kembali ke checkpoint aman.');
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }

  private updateSkyRealm(dt: number): void {
    const sr = this.civilization.skyRealm;
    if (!sr || !sr.active) return;
    let ix = this.touchVec.x;
    let iy = this.touchVec.y;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    const mag = Math.hypot(ix, iy);
    if (mag > 0.01) {
      const sp = 148;
      sr.playerX = Math.max(36, Math.min(684, sr.playerX + (ix / mag) * sp * dt));
      sr.playerY = Math.max(82, Math.min(338, sr.playerY + (iy / mag) * sp * dt));
      this.player.dir = Math.abs(ix) > Math.abs(iy) ? (ix < 0 ? 'left' : 'right') : iy < 0 ? 'up' : 'down';
      this.player.animTime += dt * 7;
    }

    for (const g of sr.guardians) {
      g.x += g.speed * g.dir * dt;
      if (g.x <= g.patrolMinX) {
        g.x = g.patrolMinX;
        g.dir = 1;
      } else if (g.x >= g.patrolMaxX) {
        g.x = g.patrolMaxX;
        g.dir = -1;
      }
      if (this.skyRealmHurtCooldown <= 0 && Math.hypot(sr.playerX - g.x, sr.playerY - g.y) < g.radius) {
        sr.hitsTaken += 1;
        sr.playerX = sr.checkpointX;
        sr.playerY = sr.checkpointY;
        this.skyRealmHurtCooldown = 1.0;
        this.shakeTimer = 0.25;
        this.shakeStrength = 4;
        sound.playHit();
        this.showToast('Terdeteksi Penjaga Dewa! Kembali ke checkpoint awal awan.');
      }
    }

    // Reached exit portal -> escape safely back to Elaria
    if (Math.hypot(sr.playerX - sr.portalX, sr.playerY - sr.portalY) < 34) {
      this.exitSkyRealm();
    }
  }

  private renderSkyRealm(ctx: CanvasRenderingContext2D): void {
    const sr = this.civilization.skyRealm;
    if (!sr) return;
    const w = this.viewWidth;
    const h = this.viewHeight;

    // Celestial sky gradient above the clouds
    ctx.fillStyle = '#1b355c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2c5482';
    ctx.fillRect(0, Math.floor(h * 0.28), w, Math.floor(h * 0.72));
    ctx.fillStyle = '#4876a8';
    ctx.fillRect(0, Math.floor(h * 0.56), w, Math.floor(h * 0.44));

    // Drifting golden-white clouds
    for (let i = 0; i < 14; i++) {
      const cx = ((i * 113 + this.worldAnimTime * (12 + (i % 4) * 5)) % (w + 160)) - 80;
      const cy = ((i * 67) % Math.max(120, h - 60)) + 20;
      ctx.fillStyle = 'rgba(245, 250, 255, 0.22)';
      ctx.fillRect(Math.round(cx), Math.round(cy), 78, 18);
      ctx.fillRect(Math.round(cx + 12), Math.round(cy - 8), 52, 12);
    }

    // Fit 720x420 Sky Realm walkway cleanly inside any viewport
    const scale = Math.min(w / 740, h / 430);
    const ox = (w - 720 * scale) / 2;
    const oy = (h - 420 * scale) / 2;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    // Floating marble cloud walkway
    ctx.fillStyle = 'rgba(220, 238, 255, 0.5)';
    ctx.fillRect(20, 74, 680, 276);
    ctx.fillStyle = '#edf3fa';
    ctx.fillRect(28, 80, 664, 260);
    ctx.strokeStyle = '#e6c25b';
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 80, 664, 260);
    // Tile stripes
    ctx.fillStyle = 'rgba(180, 200, 224, 0.35)';
    for (let tx = 60; tx < 680; tx += 48) {
      ctx.fillRect(tx, 80, 2, 260);
    }

    // Checkpoint beacon
    ctx.fillStyle = 'rgba(120, 220, 255, 0.32)';
    ctx.beginPath();
    ctx.arc(sr.checkpointX, sr.checkpointY, 22, 0, Math.PI * 2);
    ctx.fill();

    // Exit Portal ("Gerbang Pulang")
    const pulse = 26 + Math.sin(this.worldAnimTime * 5) * 4;
    ctx.fillStyle = 'rgba(140, 255, 220, 0.35)';
    ctx.beginPath();
    ctx.arc(sr.portalX, sr.portalY, pulse + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sr.portalX, sr.portalY, pulse * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 11px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#143832';
    ctx.fillText('GERBANG PULANG', sr.portalX, sr.portalY - 40);

    // Patrolling Penjaga Dewa (Divine Guardians)
    for (const g of sr.guardians) {
      ctx.fillStyle = 'rgba(255, 214, 102, 0.22)';
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 196, 70, 0.72)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#241b36';
      ctx.fillRect(Math.round(g.x - 10), Math.round(g.y - 18), 20, 26);
      ctx.fillStyle = '#ffe999';
      ctx.fillRect(Math.round(g.x - 8), Math.round(g.y - 16), 16, 22);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(g.x - 5), Math.round(g.y - 12), 10, 6);
      ctx.font = 'bold 8px "Silkscreen", monospace';
      ctx.fillStyle = '#4f2c00';
      ctx.fillText('Penjaga', g.x, g.y - 24);
    }

    // Player sprite
    drawPlayerSprite(
      ctx,
      Math.round(sr.playerX),
      Math.round(sr.playerY + 4),
      this.player.dir,
      this.player.animTime,
      true,
      this.player.appearance,
      0,
      'hand',
      1,
      false,
      false,
      false,
      false
    );
    ctx.restore();
  }

  public releasePlayerFromPrison(reason: string): void {
    const emp = this.ensureEmpire();
    const law = emp.law;
    const savedPos = law.playerPrison.prePrisonPosition;
    law.playerPrison.jailed = false;
    law.playerPrison.remainingDays = 0;
    law.playerPrison.remainingRealSec = 0;
    law.wantedLevel = 0;
    law.activeCharges = [];
    law.investigationProgress = 0;
    this.crimeAlertTimer = 0;
    this.prisonAnimMode = 'exit';
    this.prisonAnimTimer = this.prisonAnimDuration;
    this.sleepFade = 0.01;
    this.sleepCallback = () => {
      if (savedPos?.interiorId && this.interiors.has(savedPos.interiorId)) {
        this.activeInteriorId = savedPos.interiorId;
        this.player.x = savedPos.x;
        this.player.y = savedPos.y;
      } else {
        this.activeInteriorId = null;
        const targetX = savedPos?.x ?? this.world.spawnX;
        const targetY = savedPos?.y ?? this.world.spawnY;
        if (this.isSafeOutdoorPosition(targetX, targetY)) {
          this.player.x = targetX;
          this.player.y = targetY;
        } else {
          const safe = this.findSafeOutdoorExit(
            Math.floor(targetX / TILE_SIZE),
            Math.floor(targetY / TILE_SIZE)
          );
          this.player.x = safe.x;
          this.player.y = safe.y;
        }
      }
      this.syncPlayerPrevPos();
      this.centerCameraImmediate();
      sound.playAchievement();
      this.showBanner('levelup', 'Bebas dari Penjara!', reason);
      this.saveGame();
      this.emitHud();
    };
  }

  public getRegionalItemPrice(locationId: string, itemId: ItemId) {
    const emp = this.ensureEmpire();
    const loc = emp.locations.find((l) => l.id === locationId) ?? emp.locations[0];
    const entry = emp.economy.markets.find((m) => m.itemId === itemId && m.region === loc.region)
      ?? emp.economy.markets.find((m) => m.itemId === itemId);
    if (!entry) return null;
    return computeRegionalPrice(entry, {
      playerTx: Math.floor(this.player.x / TILE_SIZE),
      playerTy: Math.floor(this.player.y / TILE_SIZE),
      location: loc,
      season: this.season,
      empire: emp,
    });
  }

  public tradeRegionalCommodity(locationId: string, itemId: ItemId, side: 'buy' | 'sell'): void {
    const emp = this.ensureEmpire();
    const loc = emp.locations.find((l) => l.id === locationId) ?? emp.locations[0];
    const entry = emp.economy.markets.find((m) => m.itemId === itemId && m.region === loc.region)
      ?? emp.economy.markets.find((m) => m.itemId === itemId);
    if (!entry) return;
    const price = computeRegionalPrice(entry, {
      playerTx: Math.floor(this.player.x / TILE_SIZE),
      playerTy: Math.floor(this.player.y / TILE_SIZE),
      location: loc,
      season: this.season,
      empire: emp,
    });
    if (side === 'buy') {
      if (this.player.coins < price.buyPrice) {
        this.showToast(`Butuh ${price.buyPrice}g untuk membeli ${ITEMS[itemId].name}.`);
        return;
      }
      if (this.addItem(itemId, 1, false) <= 0) {
        this.showToast('Tas penuh!');
        return;
      }
      this.player.coins -= price.buyPrice;
      entry.supply = Math.max(10, entry.supply - 4);
      entry.demand = Math.min(100, entry.demand + 4);
      this.showToast(`Membeli ${ITEMS[itemId].name} di ${loc.name} (-${price.buyPrice}g).`);
    } else {
      if (this.countItem(itemId) < 1) {
        this.showToast(`Kamu tidak memiliki ${ITEMS[itemId].name}.`);
        return;
      }
      this.consumeItem(itemId, 1);
      this.player.coins += price.sellPrice;
      entry.supply = Math.min(100, entry.supply + 4);
      entry.demand = Math.max(10, entry.demand - 3);
      this.showToast(`Menjual ${ITEMS[itemId].name} di ${loc.name} (+${price.sellPrice}g).`);
    }
    sound.playCoin();
    this.hudSlowCacheDirty = true;
    this.saveGame();
    this.emitHud();
  }


  public pinWorldLocation(tx: number, ty: number, label: string, color = '#ff8a5b'): void {
    const existing = this.markers.find((m) => m.label === label);
    if (existing) {
      existing.tx = Math.round(tx);
      existing.ty = Math.round(ty);
      existing.color = color;
    } else {
      this.addMarker(Math.round(tx), Math.round(ty), label, color);
    }
    this.showToast(`Pinned "${label}" on your Map.`);
    this.emitHud();
  }

  private rebuildMinimapCache(): void {
    const w = this.world.width;
    const h = this.world.height;
    this.minimapCacheCanvas.width = w;
    this.minimapCacheCanvas.height = h;
    const mctx = this.minimapCacheCanvas.getContext('2d');
    if (!mctx) return;
    const img = mctx.createImageData(w, h);
    const data = img.data;
    const palette: Record<number, [number, number, number]> = {
      [TileType.DEEP_WATER]: [36, 94, 142],
      [TileType.WATER]: [60, 138, 194],
      [TileType.SAND]: [227, 199, 138],
      [TileType.FOREST_FLOOR]: [52, 102, 54],
      [TileType.MEADOW_GRASS]: [116, 179, 78],
      [TileType.DIRT]: [189, 145, 90],
      [TileType.BRIDGE]: [140, 90, 50],
      [TileType.STONE_FLOOR]: [151, 161, 156],
      [TileType.MOUNTAIN]: [120, 126, 128],
      [TileType.CAVE_FLOOR]: [56, 56, 66],
      [TileType.RUINS_FLOOR]: [111, 130, 124],
      [TileType.TILLED_SOIL]: [138, 96, 59],
      [TileType.WATERED_SOIL]: [110, 74, 44],
      [TileType.SNOW]: [232, 240, 247],
      [TileType.DESERT_SAND]: [224, 187, 108],
      [TileType.SWAMP_MUD]: [82, 92, 62],
      [TileType.VOLCANIC_ROCK]: [64, 52, 50],
      [TileType.CRYSTAL_FLOOR]: [92, 168, 198],
      [TileType.DARK_FLOOR]: [46, 40, 62],
      [TileType.DRAGON_GROUND]: [92, 56, 44],
      [TileType.LAVA]: [242, 104, 34],
    };
    for (let i = 0; i < w * h; i++) {
      const rgb = palette[this.world.tiles[i]] ?? [91, 156, 70];
      const o = i * 4;
      data[o] = rgb[0];
      data[o + 1] = rgb[1];
      data[o + 2] = rgb[2];
      data[o + 3] = 255;
    }
    mctx.putImageData(img, 0, 0);
    this.minimapDirty = false;
  }

  public renderMinimap(targetCanvas: HTMLCanvasElement, showFullLabels = false): void {
    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return;
    if (this.minimapDirty || this.minimapCacheCanvas.width !== this.world.width) {
      this.rebuildMinimapCache();
    }
    const cw = targetCanvas.width;
    const ch = targetCanvas.height;
    const sx = cw / this.world.width;
    const sy = ch / this.world.height;

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.minimapCacheCanvas, 0, 0, cw, ch);

    // Optional fog-of-war showing discovered 12x12 chunks
    if (this.mapSettings.showDiscovered) {
      ctx.fillStyle = 'rgba(18, 16, 26, 0.58)';
      const step = 12;
      for (let cy = 0; cy < this.world.height; cy += step) {
        for (let cx = 0; cx < this.world.width; cx += step) {
          const key = `${Math.floor(cx / step)},${Math.floor(cy / step)}`;
          if (!this.discoveredChunks.has(key)) {
            ctx.fillRect(cx * sx, cy * sy, step * sx + 1, step * sy + 1);
          }
        }
      }
    }

    // Trade roads linking distant settlements (shown on Medium/High full map)
    if (showFullLabels && this.mapSettings.showVillages && this.mapSettings.detail !== 'low') {
      ctx.save();
      ctx.strokeStyle = 'rgba(235, 212, 152, 0.52)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      const homeX = this.village.centerTx * sx;
      const homeY = this.village.centerTy * sy;
      for (const s of this.civilization.settlements) {
        if (s.specialty === 'goblin') continue;
        ctx.beginPath();
        ctx.moveTo(homeX, homeY);
        ctx.lineTo(s.mapTx * sx, s.mapTy * sy);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Key structures only when detail is Medium/High (uses tracked landmark set — O(structures), NOT 25k+!)
    if (this.mapSettings.detail !== 'low') {
      const isHigh = this.mapSettings.detail === 'high';
      for (const obj of this.chunks.mapLandmarkObjects) {
        if (obj.type === 'campfire' || obj.type === 'large_bonfire' || obj.type === 'wooden_house' || obj.type === 'stone_house') {
          ctx.fillStyle = '#ff992b';
          ctx.fillRect(obj.tx * sx - 1, obj.ty * sy - 1, 3.5, 3.5);
        } else if (isHigh && (obj.type === 'wooden_wall' || obj.type === 'stone_wall' || obj.type === 'watchtower')) {
          ctx.fillStyle = '#d9cbb8';
          ctx.fillRect(obj.tx * sx - 0.5, obj.ty * sy - 0.5, 2, 2);
        } else if (obj.type === 'shrine') {
          ctx.fillStyle = '#56f0f5';
          ctx.fillRect(obj.tx * sx - 1.5, obj.ty * sy - 1.5, 4, 4);
        } else if (isHigh && obj.type === 'treasure_chest' && !obj.opened) {
          ctx.fillStyle = '#ffd94a';
          ctx.fillRect(obj.tx * sx - 1, obj.ty * sy - 1, 3, 3);
        }
      }
    }

    // Elaria Village & distant civilizations
    if (this.mapSettings.showVillages) {
      for (const b of this.village.buildings) {
        ctx.fillStyle = b.stage >= 4 ? '#f2c14e' : '#b89468';
        ctx.fillRect(b.tx * sx - 1.5, b.ty * sy - 1.5, 4, 4);
      }
      for (const s of this.civilization.settlements) {
        const vx = s.mapTx * sx;
        const vy = s.mapTy * sy;
        ctx.fillStyle = s.specialty === 'goblin' ? '#6ac44f' : '#ffe38a';
        ctx.beginPath();
        ctx.arc(vx, vy, showFullLabels ? 4.5 : 2.5, 0, Math.PI * 2);
        ctx.fill();
        if (showFullLabels) {
          ctx.font = 'bold 8px "Silkscreen", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#1b110a';
          ctx.fillText(s.name, vx + 1, vy - 6);
          ctx.fillStyle = s.specialty === 'goblin' ? '#b8ff9e' : '#fff3c4';
          ctx.fillText(s.name, vx, vy - 7);
        }
      }
      if (this.civilization.playerKingdom?.founded) {
        const kx = this.civilization.playerKingdom.centerTx * sx;
        const ky = this.civilization.playerKingdom.centerTy * sy;
        ctx.fillStyle = '#ff94c2';
        ctx.beginPath();
        ctx.arc(kx, ky, showFullLabels ? 5 : 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (this.mapSettings.detail === 'high') {
      ctx.fillStyle = '#8fe8ff';
      for (const v of this.village.villagers) {
        ctx.fillRect((v.x / TILE_SIZE) * sx - 1, (v.y / TILE_SIZE) * sy - 1, 2, 2);
      }
    }

    // World Landmarks (all 13+ discovered landmarks; subtle ? for undiscovered)
    if (showFullLabels && this.mapSettings.detail !== 'low') {
      ctx.font = 'bold 8px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      for (const lm of this.world.landmarks) {
        const lx = lm.tx * sx;
        const ly = lm.ty * sy;
        ctx.fillStyle = lm.discovered ? lm.color : 'rgba(210, 200, 185, 0.55)';
        ctx.fillRect(lx - 2, ly - 2, 4, 4);
        ctx.fillStyle = '#1b110a';
        const txt = lm.discovered ? lm.label : '?';
        ctx.fillText(txt, lx + 1, ly - 5);
        ctx.fillStyle = lm.discovered ? lm.color : '#e2d8c5';
        ctx.fillText(txt, lx, ly - 6);
      }
    }

    // Dynamic Ecosystem: Goblin Tribes, Captive Clue Beacons, Nomad Groups & Dragons
    for (const tribe of this.ecosystem.goblinTribes) {
      const gx = tribe.mapTx * sx;
      const gy = tribe.mapTy * sy;
      ctx.fillStyle =
        tribe.disposition === 'friendly'
          ? '#62d16b'
          : tribe.disposition === 'neutral'
            ? '#f0b848'
            : '#e85648';
      ctx.fillRect(gx - (showFullLabels ? 3.5 : 2), gy - (showFullLabels ? 3.5 : 2), showFullLabels ? 7 : 4, showFullLabels ? 7 : 4);
      if (this.ecosystem.captives.some((c) => !c.rescued && c.tribeId === tribe.id)) {
        ctx.strokeStyle = '#ff4a6b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(gx, gy, showFullLabels ? 7 : 4.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (showFullLabels) {
        ctx.font = 'bold 7px "Silkscreen", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#1b110a';
        ctx.fillText(tribe.name, gx + 1, gy + 11);
        ctx.fillStyle = '#d4ffb8';
        ctx.fillText(tribe.name, gx, gy + 10);
      }
    }
    // Elf Civilizations on World Map
    const elfMapList = this.ecosystem.elfCiv?.settlements ?? [];
    for (const s of elfMapList) {
      const ex = s.mapTx * sx;
      const ey = s.mapTy * sy;
      ctx.fillStyle = s.faction === 'dark_elf' ? '#9e47e6' : '#52d6b6';
      ctx.beginPath();
      ctx.arc(ex, ey, showFullLabels ? 5 : 2.8, 0, Math.PI * 2);
      ctx.fill();
      if (
        s.faction === 'dark_elf' &&
        this.ecosystem.elfCiv?.captives.some((c) => (c.status === 'imprisoned' || c.status === 'for_sale') && c.elfSettlementId === s.id)
      ) {
        ctx.strokeStyle = '#ff4a6b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ex, ey, showFullLabels ? 8 : 5, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (showFullLabels) {
        ctx.font = 'bold 7px "Silkscreen", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#1b110a';
        ctx.fillText(s.name, ex + 1, ey + 11);
        ctx.fillStyle = s.faction === 'dark_elf' ? '#e3a8ff' : '#a8fff0';
        ctx.fillText(s.name, ex, ey + 10);
      }
    }
    // Discovered Black Markets & Hideout on World Map
    const bmMap = this.ecosystem.blackMarket;
    if (bmMap) {
      for (const site of bmMap.sites) {
        if (!site.discovered) continue;
        const bx = site.mapTx * sx;
        const by = site.mapTy * sy;
        ctx.fillStyle = site.raidedCooldownDays > 0 ? '#d94d48' : '#b86bff';
        ctx.beginPath();
        ctx.rect(bx - (showFullLabels ? 4 : 2.5), by - (showFullLabels ? 4 : 2.5), showFullLabels ? 8 : 5, showFullLabels ? 8 : 5);
        ctx.fill();
        if (showFullLabels) {
          ctx.font = 'bold 6px "Silkscreen", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#120a1c';
          ctx.fillText('PG', bx + 1, by + 10);
          ctx.fillStyle = '#e0b3ff';
          ctx.fillText('PG', bx, by + 9);
        }
      }
      if (bmMap.network.hideoutLevel > 0) {
        const hx = bmMap.network.hideoutTx * sx;
        const hy = bmMap.network.hideoutTy * sy;
        ctx.fillStyle = '#ffd97d';
        ctx.beginPath();
        ctx.arc(hx, hy, showFullLabels ? 4 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Imperial Capital, Cities, Fortresses & Traveling Caravans on World Map
    const empMap = this.ecosystem.empire;
    if (empMap) {
      for (const loc of empMap.locations) {
        const lx = loc.mapTx * sx;
        const ly = loc.mapTy * sy;
        const isCap = loc.kind === 'capital';
        ctx.fillStyle = isCap ? '#ffd97d' : loc.kind === 'border_fortress' ? '#9aa5b1' : '#58b4e8';
        ctx.beginPath();
        ctx.arc(lx, ly, isCap ? (showFullLabels ? 7 : 4.2) : (showFullLabels ? 4.5 : 2.8), 0, Math.PI * 2);
        ctx.fill();
        if (isCap) {
          ctx.strokeStyle = '#b8291e';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        if (showFullLabels) {
          ctx.font = 'bold 6px "Silkscreen", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#140f0a';
          ctx.fillText(loc.name.split(' ')[0], lx + 1, ly + 11);
          ctx.fillStyle = isCap ? '#ffe59c' : '#cdeeff';
          ctx.fillText(loc.name.split(' ')[0], lx, ly + 10);
        }
      }
      for (const c of empMap.economy.caravans) {
        ctx.fillStyle = '#f5d07a';
        ctx.fillRect(c.tx * sx - 1.5, c.ty * sy - 1.5, 3, 3);
      }
    }
    for (const d of this.ecosystem.dragons) {
      if (d.state === 'dead' || (!d.discovered && this.ecosystem.activeDragonDisasterId !== d.id)) continue;
      const dx = d.tx * sx;
      const dy = d.ty * sy;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = d.accentColor;
      ctx.fillRect(-3.5, -3.5, 7, 7);
      ctx.restore();
      if (showFullLabels) {
        ctx.font = 'bold 7px "Silkscreen", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#1b110a';
        ctx.fillText(d.name.split(' ')[0], dx + 1, dy - 7);
        ctx.fillStyle = d.accentColor;
        ctx.fillText(d.name.split(' ')[0], dx, dy - 8);
      }
    }

    // Custom Player Map Markers
    for (const m of this.markers) {
      const mx = m.tx * sx;
      const my = m.ty * sy;
      ctx.fillStyle = '#1b110a';
      ctx.beginPath();
      ctx.arc(mx, my, showFullLabels ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(mx, my, showFullLabels ? 3.5 : 2.2, 0, Math.PI * 2);
      ctx.fill();
      if (showFullLabels) {
        ctx.font = 'bold 9px "Silkscreen", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff5d6';
        ctx.fillText(m.label, mx, my + 13);
      }
    }

    // Player Dot
    if (this.mapSettings.showPlayer) {
      const px = (this.player.x / TILE_SIZE) * sx;
      const py = (this.player.y / TILE_SIZE) * sy;
      ctx.fillStyle = '#1f120b';
      ctx.fillRect(px - 3, py - 3, 6, 6);
      ctx.fillStyle = '#fff59c';
      ctx.fillRect(px - 2, py - 2, 4, 4);
    }
  }

  private emitHud(): void {
    const activeSlot = this.inventory[this.selectedSlot];
    const buildModeItem = activeSlot && (ITEMS[activeSlot.item].placesObject || ITEMS[activeSlot.item].placesTile !== undefined) ? activeSlot.item : null;
    const activeV = this.activeVillagerId ? this.village.villagers.find((v) => v.id === this.activeVillagerId) ?? null : null;
    const stalkerDistance = this.stalker?.active
      ? Math.round(Math.hypot(this.player.x - this.stalker.x, this.player.y - this.stalker.y))
      : null;

    // Refresh heavy cloned snapshots only when modal is open, dirty, or every 2.5s (avoids GC spikes while walking!)
    const nowSec = this.worldAnimTime;
    const refreshSlow =
      this.modalOpen ||
      this.hudSlowCacheDirty ||
      !this.cachedEcoHud ||
      !this.cachedCivHud ||
      !this.cachedVillageSummaryHud ||
      nowSec - this.hudSlowCacheTime >= 2.5;
    if (refreshSlow) {
      this.hudSlowCacheDirty = false;
      this.hudSlowCacheTime = nowSec;
      this.cachedCivHud = {
        ...this.civilization,
        reputations: { ...this.civilization.reputations, village: this.village.reputation },
        settlements: this.civilization.settlements.map((s) => ({ ...s })),
        captives: this.civilization.captives.map((c) => ({ ...c })),
        events: this.civilization.events.slice(0, 18).map((e) => ({ ...e })),
        playerKingdom: this.civilization.playerKingdom
          ? {
              ...this.civilization.playerKingdom,
              officials: { ...this.civilization.playerKingdom.officials },
              policies: { ...this.civilization.playerKingdom.policies },
            }
          : undefined,
        divineEntity: this.civilization.divineEntity
          ? {
              ...this.civilization.divineEntity,
              history: [...this.civilization.divineEntity.history],
              globalRumors: [...(this.civilization.divineEntity.globalRumors ?? [])],
            }
          : undefined,
        royalTitle: this.civilization.royalTitle ? { ...this.civilization.royalTitle } : undefined,
        skyRealm: this.civilization.skyRealm
          ? {
              ...this.civilization.skyRealm,
              guardians: this.civilization.skyRealm.guardians.map((g) => ({ ...g })),
            }
          : undefined,
        royalRule: this.civilization.royalRule
          ? {
              ...this.civilization.royalRule,
              invasionLog: [...this.civilization.royalRule.invasionLog],
              coupHistory: [...this.civilization.royalRule.coupHistory],
              factions: this.civilization.royalRule.factions ? { ...this.civilization.royalRule.factions } : undefined,
            }
          : undefined,
        imperialCareer: this.civilization.imperialCareer
          ? {
              ...this.civilization.imperialCareer,
              unlockedPowers: [...this.civilization.imperialCareer.unlockedPowers],
              powerCooldownDay: { ...this.civilization.imperialCareer.powerCooldownDay },
              factions: this.civilization.imperialCareer.factions ? { ...this.civilization.imperialCareer.factions } : undefined,
            }
          : undefined,
        fiveGods: this.civilization.fiveGods
          ? {
              ...this.civilization.fiveGods,
              gods: this.civilization.fiveGods.gods.map((g) => ({ ...g })),
            }
          : undefined,
        miniMonument: this.civilization.miniMonument ? { ...this.civilization.miniMonument } : undefined,
        centurySkipCount: this.civilization.centurySkipCount ?? 0,
      };
      this.cachedEcoHud = {
        ...this.ecosystem,
        goblinTribes: this.ecosystem.goblinTribes.map((t) => ({ ...t })),
        captives: this.ecosystem.captives.map((c) => ({ ...c })),
        dragons: this.ecosystem.dragons.map((d) => ({ ...d })),
        activeMythicKinds: [...this.ecosystem.activeMythicKinds],
        panicThreatSources: (this.ecosystem.panicThreatSources ?? []).map((s) => ({ ...s })),
        events: this.ecosystem.events.slice(0, 24).map((e) => ({ ...e })),
        elfCiv: this.ecosystem.elfCiv
          ? {
              ...this.ecosystem.elfCiv,
              settlements: this.ecosystem.elfCiv.settlements.map((s) => ({ ...s })),
              captives: this.ecosystem.elfCiv.captives.map((c) => ({ ...c })),
              companions: this.ecosystem.elfCiv.companions.map((c) => ({ ...c })),
              relations: { ...this.ecosystem.elfCiv.relations },
            }
          : undefined,
        blackMarket: this.ecosystem.blackMarket
          ? {
              ...this.ecosystem.blackMarket,
              sites: this.ecosystem.blackMarket.sites.map((s) => ({
                ...s,
                merchant: { ...s.merchant },
                stock: s.stock.map((st) => ({ ...st })),
              })),
              captives: this.ecosystem.blackMarket.captives.map((c) => ({ ...c })),
              witnesses: this.ecosystem.blackMarket.witnesses.map((w) => ({ ...w })),
              rumors: [...this.ecosystem.blackMarket.rumors],
              network: {
                ...this.ecosystem.blackMarket.network,
                factionRelations: { ...this.ecosystem.blackMarket.network.factionRelations },
                smugglerRoutes: this.ecosystem.blackMarket.network.smugglerRoutes.map((r) => ({ ...r })),
                jobs: this.ecosystem.blackMarket.network.jobs.map((j) => ({ ...j })),
              },
            }
          : undefined,
        empire: this.ecosystem.empire
          ? {
              ...this.ecosystem.empire,
              capitalDistricts: [...this.ecosystem.empire.capitalDistricts],
              locations: this.ecosystem.empire.locations.map((l) => ({ ...l })),
              officials: this.ecosystem.empire.officials.map((o) => ({ ...o })),
              patrols: this.ecosystem.empire.patrols.map((p) => ({ ...p })),
              law: {
                ...this.ecosystem.empire.law,
                activeCharges: this.ecosystem.empire.law.activeCharges.map((c) => ({ ...c })),
                npcCases: this.ecosystem.empire.law.npcCases.map((n) => ({ ...n })),
                playerPrison: {
                  ...this.ecosystem.empire.law.playerPrison,
                  confiscatedItems: this.ecosystem.empire.law.playerPrison.confiscatedItems.map((x) => ({ ...x })),
                },
              },
              economy: {
                ...this.ecosystem.empire.economy,
                markets: this.ecosystem.empire.economy.markets.map((m) => ({ ...m })),
                caravans: this.ecosystem.empire.economy.caravans.map((c) => ({ ...c })),
              },
              politics: {
                ...this.ecosystem.empire.politics,
                activeWars: this.ecosystem.empire.politics.activeWars.map((w) => ({ ...w })),
                successionHistory: [...this.ecosystem.empire.politics.successionHistory],
              },
            }
          : undefined,
        livingWorld: this.ecosystem.livingWorld
          ? {
              ...this.ecosystem.livingWorld,
              npcs: this.ecosystem.livingWorld.npcs.map((n) => ({
                ...n,
                inventory: n.inventory.map((it) => ({ ...it })),
                relationships: n.relationships.map((r) => ({ ...r })),
              })),
              kingdoms: this.ecosystem.livingWorld.kingdoms.map((k) => ({ ...k })),
              factions: this.ecosystem.livingWorld.factions.map((f) => ({ ...f })),
              moralAlignment: { ...this.ecosystem.livingWorld.moralAlignment },
              honors: {
                ...this.ecosystem.livingWorld.honors,
                medals: [...this.ecosystem.livingWorld.honors.medals],
                titles: [...this.ecosystem.livingWorld.honors.titles],
                dragonsAwarded: [...this.ecosystem.livingWorld.honors.dragonsAwarded],
                supernaturalAwarded: [...this.ecosystem.livingWorld.honors.supernaturalAwarded],
              },
              readDocuments: [...this.ecosystem.livingWorld.readDocuments],
              discoveredIntel: [...this.ecosystem.livingWorld.discoveredIntel],
              theftTargets: this.ecosystem.livingWorld.theftTargets.map((t) => ({ ...t })),
              defenses: this.ecosystem.livingWorld.defenses.map((d) => ({ ...d })),
              supernatural: this.ecosystem.livingWorld.supernatural.map((s) => ({ ...s })),
              worldPopulation: this.ecosystem.livingWorld.worldPopulation
                ? this.modalOpen || !this.cachedEcoHud?.livingWorld?.worldPopulation
                  ? {
                      ...this.ecosystem.livingWorld.worldPopulation,
                      npcs: this.ecosystem.livingWorld.worldPopulation.npcs.map((n) => ({ ...n })),
                      populatedSettlementIds: [...this.ecosystem.livingWorld.worldPopulation.populatedSettlementIds],
                      events: this.ecosystem.livingWorld.worldPopulation.events.slice(0, 16).map((e) => ({ ...e })),
                      stats: { ...this.ecosystem.livingWorld.worldPopulation.stats },
                    }
                  : this.cachedEcoHud.livingWorld.worldPopulation
                : undefined,
              grudges: this.ecosystem.livingWorld.grudges
                ? this.ecosystem.livingWorld.grudges.slice(0, 16).map((g) => ({ ...g, relativeIds: [...g.relativeIds] }))
                : [],
              rumors: this.ecosystem.livingWorld.rumors
                ? this.ecosystem.livingWorld.rumors.slice(0, 12).map((r) => ({ ...r }))
                : [],
            }
          : undefined,
      };
      const panicPhase = this.ecosystem.panicPhase ?? (this.ecosystem.panicMode ? 'alert' : 'calm');
      const panicSources = this.ecosystem.panicThreatSources ?? [];
      let realThreatCount = 0;
      for (let pi = 0; pi < panicSources.length; pi++) realThreatCount += panicSources[pi].count;
      this.cachedPanicAlertHud =
        panicPhase !== 'calm'
          ? {
              active: this.ecosystem.panicMode,
              phase: panicPhase,
              reason: this.ecosystem.panicReason,
              threatCount: realThreatCount,
              defenseScore: this.ecosystem.villageDefenseScore,
              isOddDay: isOddCalendarDay(this.day),
              recoveryRemaining: Math.ceil(this.ecosystem.panicRecoveryTimer ?? 0),
              threatSources: panicSources.map((s) => ({ ...s })),
            }
          : null;
      this.cachedLandmarksHud = this.world.landmarks.map((l) => ({ ...l }));
      this.cachedVillageSummaryHud = {
        wood: this.village.wood,
        stone: this.village.stone,
        planks: this.village.planks,
        food: this.village.food,
        iron: this.village.iron,
        crystal: this.village.crystal,
        gold: this.village.gold,
        level: this.village.level,
        reputation: this.village.reputation,
        tradeBanned: this.village.reputation < -25,
        raidActive: this.village.raidActive,
        raidWarning: this.village.raidWarningDay === this.day + 1 || (this.day >= 3 && this.day % 3 === 0 && !isNightHour(this.minute)),
        buildingsTotal: this.village.buildings.length,
        buildingsComplete: this.village.buildings.filter((b) => b.stage >= 4).length,
        buildingsDamaged: this.village.buildings.filter((b) => b.stage >= 4 && b.hp < b.maxHp).length,
        activeBuilds: this.village.buildings
          .filter((b) => b.stage < 4)
          .map((b) => ({ id: b.id, type: b.type, stage: b.stage, progress: Math.round(b.progress), hp: Math.round(b.hp), maxHp: b.maxHp })),
        buildingsList: this.village.buildings.map((b) => ({ id: b.id, type: b.type, stage: b.stage, progress: Math.round(b.progress), hp: Math.round(b.hp), maxHp: b.maxHp })),
        villagerCount: this.village.villagers.length,
        guardCount: this.village.villagers.filter((v) => v.profession === 'guard').length,
        guardianCount: this.village.guardians.length,
        guardianProject: { ...this.village.guardianProject },
        criminalRecord: this.village.criminalRecord
          ? { ...this.village.criminalRecord, history: [...this.village.criminalRecord.history] }
          : undefined,
        farmerGardenCells: (this.village.farmerGardens ?? []).reduce((sum, g) => sum + g.cells.length, 0),
        cemeteryCount: this.village.cemetery?.graves.length ?? 0,
        heroGravesCount: (this.village.cemetery?.graves ?? []).filter((g) => g.kind === 'hero' || g.hasStatue).length,
        localEconomy: this.village.localEconomy
          ? {
              ...this.village.localEconomy,
              shortages: this.village.localEconomy.shortages.map((s) => ({ ...s })),
            }
          : undefined,
        activeFuneralMessage: this.funeralEvent?.active ? this.funeralEvent.mourningMessage : null,
      };
      const pTx = this.activeInteriorId
        ? (this.outdoorPos ? this.outdoorPos.x / TILE_SIZE : this.village.centerTx)
        : this.player.x / TILE_SIZE;
      const pTy = this.activeInteriorId
        ? (this.outdoorPos ? this.outdoorPos.y / TILE_SIZE : this.village.centerTy)
        : this.player.y / TILE_SIZE;
      let pick: DragonEntity | null = null;
      let bestDistSq = Infinity;
      const ALERT_SQ = 38 * 38;
      for (let di = 0; di < this.ecosystem.dragons.length; di++) {
        const d = this.ecosystem.dragons[di];
        if (d.state === 'dead') continue;
        const ddx = d.tx - pTx;
        const ddy = d.ty - pTy;
        const dSq = ddx * ddx + ddy * ddy;
        const isDisaster = this.ecosystem.activeDragonDisasterId === d.id;
        if (isDisaster || dSq < ALERT_SQ) {
          if (isDisaster || dSq < bestDistSq) {
            pick = d;
            bestDistSq = dSq;
            if (isDisaster) break;
          }
        }
      }
      this.cachedDragonAlertHud = pick
        ? {
            name: pick.name,
            kind: pick.kind,
            distTiles: Math.round(Math.hypot(pick.tx - pTx, pick.ty - pTy)),
            hp: Math.round(pick.hp),
            maxHp: pick.maxHp,
            attackActive: pick.state === 'attacking' || this.ecosystem.activeDragonDisasterId === pick.id,
          }
        : null;
    }

    const hudBiomePosX = this.activeInteriorId
      ? (this.outdoorPos ? this.outdoorPos.x : this.village.centerTx * TILE_SIZE)
      : this.player.x;
    const hudBiomePosY = this.activeInteriorId
      ? (this.outdoorPos ? this.outdoorPos.y : this.village.centerTy * TILE_SIZE)
      : this.player.y;

    this.onHudUpdate({
      mode: this.mode,
      day: this.day,
      season: this.season,
      weather: this.weather,
      minute: this.minute,
      timeString: formatGameTime(this.minute),
      phaseLabel: getDayPhase(this.minute),
      isNight: isNightHour(this.minute),
      timeSpeed: this.timeSpeed,
      lowFx: this.lowFx,
      debugColliders: this.debugColliders,
      stage: this.getProgressionStage(),
      biome: biomeAt(this.world, Math.floor(hudBiomePosX / TILE_SIZE), Math.floor(hudBiomePosY / TILE_SIZE)),
      inSafeZone: this.activeInteriorId ? true : this.isInSafeZone(this.player.x, this.player.y),
      sitting: this.player.sitting,
      lookoutActive: this.player.lookoutActive,
      isSwimming: this.activeInteriorId ? false : this.player.isSwimming,
      inShallowWater: this.activeInteriorId ? false : this.player.inShallowWater,
      isDiving: this.activeInteriorId ? false : this.player.isDiving,
      oxygen: Math.round(this.player.oxygen),
      maxOxygen: this.player.maxOxygen,
      inBoat: this.activeInteriorId ? false : this.player.inBoat,
      hasBoat: this.player.hasBoat,
      stalkerDistance,
      stalkerBehavior: this.stalker?.active ? this.stalker.behavior : null,
      hp: Math.round(this.player.hp),
      maxHp: this.player.maxHp,
      stamina: Math.round(this.player.stamina),
      maxStamina: this.player.maxStamina,
      hunger: Math.round(this.player.hunger),
      maxHunger: this.player.maxHunger,
      thirst: Math.round(this.player.thirst),
      maxThirst: this.player.maxThirst,
      defense: this.getDefense(),
      coins: this.player.coins,
      waterCanCharges: this.player.waterCanCharges,
      maxWaterCanCharges: this.player.maxWaterCanCharges,
      inventory: this.inventory.map((s) => (s ? { ...s } : null)),
      equipment: { ...this.equipment },
      selectedSlot: this.selectedSlot,
      selectedTile: this.getSelectedTileInfo(),
      targetLabel: this.currentTarget?.label ?? (this.getHeldItemUseLabel() ? `Use ${ITEMS[this.inventory[this.selectedSlot]!.item].name}` : null),
      targetShortLabel: this.currentTarget?.shortLabel ?? this.getHeldItemUseLabel(),
      targetAction: this.currentTarget?.actionType ?? null,
      canInteract: Boolean(this.currentTarget) || Boolean(this.getHeldItemUseLabel()),
      attackTargetLabel: this.currentAttackTarget?.label ?? null,
      attackTargetHpPct: this.currentAttackTarget?.hpPct ?? null,
      canAttack: Boolean(this.currentAttackTarget),
      attackReady: this.attackCooldown <= 0,
      nearbyStations: this.getNearbyStations(),
      activeCraftingStation: this.activeCraftingStation,
      activeInterior: this.activeInteriorId
        ? (() => {
            const intr = this.interiors.get(this.activeInteriorId!);
            return intr
              ? {
                  id: intr.id,
                  name: intr.name,
                  ownerType: intr.ownerType,
                  houseType: intr.houseType,
                  level: intr.level,
                  hasSpouse: Boolean(this.family.spouseId && intr.ownerType === 'player'),
                  childCount: intr.ownerType === 'player' ? this.family.children.length : 0,
                }
              : null;
          })()
        : null,
      sleepPrompt: this.sleepPrompt ? { ...this.sleepPrompt } : null,
      family: {
        ...this.family,
        spouseIds: this.getSpouseIds(),
        children: this.family.children.map((c) => ({ ...c })),
        lineage: this.family.lineage
          ? {
              nodes: this.family.lineage.nodes.map((n) => ({
                ...n,
                parentIds: [...n.parentIds],
                spouseIds: [...n.spouseIds],
              })),
              edges: this.family.lineage.edges.map((e) => ({ ...e })),
            }
          : undefined,
      },
      playerHouseCount: Array.from(this.interiors.values()).filter((i) => i.ownerType === 'player').length,
      buildModeItem,
      interactionMode: this.interactionMode,
      movingBuilding: this.movingBuilding
        ? { type: this.movingBuilding.type, label: this.formatObjectName(this.movingBuilding.type) }
        : null,
      demolishPrompt: this.demolishPrompt ? { ...this.demolishPrompt } : null,
      civilization: this.cachedCivHud!,
      ecosystem: this.cachedEcoHud,
      activeDragonAlert: this.cachedDragonAlertHud,
      activePanicAlert: this.cachedPanicAlertHud,
      worldLandmarks: this.cachedLandmarksHud,
      mapSettings: { ...this.mapSettings },
      fishingActive: this.player.fishingTimer > 0,
      dodgeReady: this.player.dodgeCooldown <= 0,
      surrenderGuardPrompt: this.getSurrenderGuardPrompt(),
      skyRealmHud: this.civilization.skyRealm?.active
        ? {
            active: true,
            portalDist: Math.round(
              Math.hypot(
                this.civilization.skyRealm.portalX - this.civilization.skyRealm.playerX,
                this.civilization.skyRealm.portalY - this.civilization.skyRealm.playerY
              )
            ),
            hitsTaken: this.civilization.skyRealm.hitsTaken,
            escapeCount: this.civilization.skyRealm.escapeCount,
          }
        : null,
      invisibleShield: {
        active: (this.civilization.mythicState?.activeShieldTimer ?? 0) > 0,
        remaining: Math.max(0, Math.ceil(this.civilization.mythicState?.activeShieldTimer ?? 0)),
        maxDuration: INVISIBLE_SHIELD_DURATION,
        hitsRemaining: Math.max(0, this.civilization.mythicState?.shieldHitsRemaining ?? 0),
        maxHits: INVISIBLE_SHIELD_MAX_HITS,
        cooldown: Math.max(0, Math.ceil(this.civilization.mythicState?.shieldCooldownTimer ?? 0)),
      },
      centurySkipHud:
        this.centurySkipRunning || this.centurySkipSummary
          ? {
              active: this.centurySkipRunning,
              dayProgress: this.centurySkipProgress,
              targetDays: 100,
              summary: this.centurySkipSummary,
            }
          : null,
      toast: this.toast ? { id: this.toast.id, text: this.toast.text } : null,
      banner: this.banner ? { id: this.banner.id, kind: this.banner.kind, title: this.banner.title, subtitle: this.banner.subtitle } : null,
      activity: this.activityBar ? { ...this.activityBar } : null,
      appearance: { ...this.player.appearance },
      skills: {
        farming: { ...this.skills.farming },
        mining: { ...this.skills.mining },
        woodcutting: { ...this.skills.woodcutting },
        fishing: { ...this.skills.fishing },
        combat: { ...this.skills.combat },
        crafting: { ...this.skills.crafting },
      },
      quests: { ...this.quests },
      achievements: { ...this.achievements },
      journal: {
        ...this.journal,
        items: [...this.journal.items],
        crops: [...this.journal.crops],
        monsters: [...this.journal.monsters],
        biomes: [...this.journal.biomes],
      },
      markers: [...this.markers],
      openChestId: this.openChestId,
      openChestIsVillage: this.openChestIsVillage,
      chestInventory: this.openChestId ? (this.chests.get(this.openChestId) ?? []).map((s) => (s ? { ...s } : null)) : [],
      npcDialogue: this.npcDialogue,
      activeVillager: activeV ? { ...activeV, shopStock: activeV.shopStock.map((e) => ({ ...e })) } : null,
      activeWorldNpc: this.buildCurrentActiveWorldNpcSnapshot(),
      villageSummary: this.cachedVillageSummaryHud!,
      villagersList: (() => {
        if (
          this.modalOpen ||
          this.villagersHudDirty ||
          this.lastVillagerCount !== this.village.villagers.length ||
          this.lastVillageRep !== this.village.reputation
        ) {
          this.villagersHudDirty = false;
          this.lastVillagerCount = this.village.villagers.length;
          this.lastVillageRep = this.village.reputation;
          this.cachedVillagersList = this.village.villagers.map((v) => ({ ...v, shopStock: v.shopStock.map((e) => ({ ...e })) }));
        }
        return this.cachedVillagersList;
      })(),
      seed: this.world.seed,
      muted: sound.muted,
      hasSave: this.hasSave(),
      saveStatus: this.saveStatus,
      saveError: this.saveError,
      lastSavedAt: this.lastSavedAt,
      activeSaveSlot: this.activeSaveSlot,
      saveSlots: this.saveSlots,
      loadError: this.loadError,
      loadErrorSlotId: this.loadErrorSlotId,
      loadErrorHasBackup: this.loadErrorHasBackup,
      worldName: this.worldName,
      playerName: this.playerName,
      playTimeSeconds: Math.floor(this.playTimeSeconds),
      pendingTrade: this.pendingTrade ? { ...this.pendingTrade } : null,
      tradeProcessing: this.tradeProcessing,
      mana: Math.round(this.player.mana),
      maxMana: this.player.maxMana,
      magic: {
        ...this.magic,
        unlockedGhosts: [...this.magic.unlockedGhosts],
        runes: [...this.magic.runes],
        books: [...this.magic.books],
        artifacts: [...this.magic.artifacts],
        cooldowns: { ...this.magic.cooldowns },
      },
      activeGhosts: this.activeGhosts.map((g) => ({ ...g })),
      maxActiveGhosts: getMaxActiveGhosts(this.magic.level),
      tileX: Math.floor(this.player.x / TILE_SIZE),
      tileY: Math.floor(this.player.y / TILE_SIZE),
      worldWidth: this.world.width,
      worldHeight: this.world.height,
      hasDemension: this.hasDemension,
      mountainTeleportUnlocked: this.mountainTeleportUnlocked,
      mountainTeleportCooldown: Math.max(0, Math.ceil(this.mountainTeleportCooldown)),
      demonGodContractState: { ...this.demonGodContractState },
      isContractedWithDemonGod: this.isContractedWithDemonGod(),
      hasDemonGodContract: this.isContractedWithDemonGod(),
      contractCancelledCount: this.demonGodContractState.contractCancelledCount ?? 0,
      demonAbductionState: this.demonGodContractState.demonAbductionState ?? 'idle',
      contractKillCount: this.demonGodContractState.contractKillCount ?? 0,
      fiveGodsDuelState: this.demonGodContractState.fiveGodsDuelState ?? 'idle',
      demonDuelImmortal: Boolean(this.demonGodContractState.demonDuelImmortal),
      demonDuelEnergy: Math.round(this.demonDuelEnergy),
      demonDuelMaxEnergy: this.demonDuelMaxEnergy,
      fiveGodsDuelAliveCount: this.fiveGodsDuelUnits.filter((u) => u.alive).length,
      fiveGodsDuelTotalHp: this.fiveGodsDuelUnits.reduce((acc, u) => acc + (u.alive ? Math.max(0, Math.round(u.hp)) : 0), 0),
      fiveGodsDuelMaxHp: this.fiveGodsDuelUnits.reduce((acc, u) => acc + u.maxHp, 0) || 1000,
      globalFearActive: Boolean(this.demonGodContractState.globalFearActive),
      fiveGodsDefeatedDay: this.demonGodContractState.fiveGodsDefeatedDay ?? null,
      worldOutcastCurse: Boolean(this.demonGodContractState.worldOutcastCurse),
      doomCountdownDays:
        this.demonGodContractState.fiveGodsDuelState === 'won' &&
        typeof this.demonGodContractState.fiveGodsDefeatedDay === 'number'
          ? Math.max(0, this.demonGodContractState.fiveGodsDefeatedDay + 5 - this.day)
          : null,
      royalGuardsActiveCount: this.royalGuardUnits.length,
      restoreEnergyBlockCount: this.restoreEnergyBlocks.length,
      hasRelicDevil: this.hasRelicDevil,
      ghostDemonActive: Boolean(this.ghostDemon && this.ghostDemon.active),
      ghostDemonNearby: Boolean(
        this.ghostDemon &&
          this.ghostDemon.active &&
          Math.hypot(this.ghostDemon.x - this.player.x, this.ghostDemon.y - this.player.y) <= 115
      ),
      ghostDemonHp: this.ghostDemon ? Math.round(this.ghostDemon.hp) : 0,
      ghostDemonMaxHp: this.ghostDemon ? this.ghostDemon.maxHp : 0,
      demonEndingState: { ...this.demonEndingState },
      demonRealmState: { ...this.demonRealmState },
      ogreVillageState: {
        ...this.ogreVillageState,
        conqueredTerritories: [...this.ogreVillageState.conqueredTerritories],
        cauldronCutscene: { ...this.ogreVillageState.cauldronCutscene },
        villages: this.ogreVillageState.villages?.map((v) => ({
          ...v,
          rivalryTargets: [...v.rivalryTargets],
        })),
        activeRivalryWar: this.ogreVillageState.activeRivalryWar
          ? { ...this.ogreVillageState.activeRivalryWar }
          : null,
        empireDefensePower: this.computeLiveEmpireDefense(),
      },
      isOgreKing: Boolean(this.ogreVillageState.playerIsKing),
      ogreCoalition: Boolean(this.ogreVillageState.coalitionActive),
      conqueredTerritories: [...this.ogreVillageState.conqueredTerritories],
      nearOgreVillage: (this.ogreVillageState.villages ?? []).some(
        (v) => !v.defeated && Math.hypot(this.player.x - v.x, this.player.y - v.y) <= v.radius
      ),
      hasSwampBoots: this.countItem('swamp_boots') > 0,
      inSwampMud: this.inSwampMud,
      activeBarn: (() => {
        if (!this.activeInteriorId) return null;
        const intr = this.interiors.get(this.activeInteriorId);
        if (!intr || !intr.isLivestockBarn) return null;
        return {
          interiorId: intr.id,
          name: intr.name,
          animals: (this.livestockBarns.get(intr.id) ?? []).map((a) => ({ ...a })),
          leafCount: this.countItem('leaf'),
          flowerCount: this.countItem('wildflower'),
          feedCount: this.countItem('animal_feed'),
        };
      })(),
      showPerfOverlay: this.showPerfOverlay,
      perf: this.showPerfOverlay
        ? (() => {
            let vActive = 0;
            const MID_SQ = 1150 * 1150;
            for (let i = 0; i < this.village.villagers.length; i++) {
              const v = this.village.villagers[i];
              const dx = v.x - this.player.x;
              const dy = v.y - this.player.y;
              if (dx * dx + dy * dy <= MID_SQ || this.village.raidActive) vActive++;
            }
            this.lastVillagersActive = vActive;
            const popStats = getWorldPopulationPerfStats();
            const villReplans = getVillageReplansPerTick();
            return {
              fps: this.perfFps,
              frameMs: this.perfFrameMs,
              updateMs: this.perfUpdateMs,
              renderMs: this.perfRenderMs,
              loadedChunks: this.chunks.loadedCanvasCount,
              visibleChunks: this.chunks.lastVisibleChunks,
              totalObjects: this.world.objects.length,
              visibleObjects: this.chunks.lastVisibleObjects,
              villagersActive: vActive,
              villagersTotal: this.village.villagers.length,
              monstersActive: this.lastMonstersActive,
              monstersTotal: this.monsters.length,
              animalsActive: this.lastAnimalsActive,
              animalsTotal: this.animals.length,
              crittersActive: this.lastCrittersActive,
              particlesActive: this.particleCount,
              particlePoolSize: MAX_PARTICLES,
              floatingTextsActive: this.floatingTextCount,
              effectsActive: this.particleCount + this.floatingTextCount + this.heroSkillVfx.length,
              worldNpcsActive: popStats.activeNpcs,
              worldNpcsTotal: this.ecosystem.livingWorld?.worldPopulation?.npcs.length ?? 0,
              pathReplansPerTick: popStats.replansPerTick + villReplans,
              dropsActive: this.drops.length,
              biome: biomeAt(this.world, Math.floor(this.player.x / TILE_SIZE), Math.floor(this.player.y / TILE_SIZE)),
            };
          })()
        : undefined,
    });
  }

  // ============================================================
  // New World Mechanics: Royal Guards Sync, 7-Day Coalitions,
  // White Mythic Creature (0.01%) & Demension, Mountain Sage (0.001%)
  // & Free Teleport, and Demon God Boss (Contract vs 5 Gods Battle)
  // ============================================================

  public isContractedWithDemonGod(): boolean {
    return this.demonGodContractState.status === 'contracted' || Boolean(this.demonGodContractState.hasDemonGodContract);
  }

  private syncRoyalGuardsRegistry(): void {
    this.civilization.royalGuards = this.royalGuardUnits
      .filter((rg) => !rg.fromMedal || this.day < (rg.expiresDay ?? this.day + 1))
      .slice(0, 6)
      .map((rg, idx) => ({
        id: rg.id ?? `rg_${idx}_${this.day}`,
        x: Math.round(rg.x),
        y: Math.round(rg.y),
        expiresDay: rg.expiresDay ?? this.day + 1,
        dir: rg.dir,
        fromMedal: Boolean(rg.fromMedal),
      }));
  }

  public joinImperialCoalition(candidateId: string): void {
    const emp = this.ensureEmpire();
    const cycle = normalizeEmperorCycle(emp.emperorCycle, this.day);
    emp.emperorCycle = cycle;
    const cand = cycle.candidates.find((c) => c.id === candidateId);
    if (!cand) return;
    emp.politics.coalitionId = cand.id;
    cand.support = Math.min(100, cand.support + 12);
    emp.politics.nobleSupport = Math.min(100, emp.politics.nobleSupport + 8);
    emp.empireRelation = Math.max(-100, Math.min(100, emp.empireRelation + (cand.personality === 'baik' ? 8 : cand.personality === 'jahat' ? -6 : 4)));
    cycle.coupRisk = Math.max(0, Math.min(100, cycle.coupRisk + Math.round(cand.coupRiskMod * 0.5)));
    sound.playClick();
    this.showToast(`Bergabung dengan Koalisi ${cand.name} (${PERSONALITY_LABELS[cand.personality]}).`);
    this.hudSlowCacheDirty = true;
    void this.saveGame();
    this.emitHud();
  }

  public triggerEmpireProtestCoup(): void {
    const emp = this.ensureEmpire();
    const cycle = normalizeEmperorCycle(emp.emperorCycle, this.day);
    emp.emperorCycle = cycle;
    if (cycle.personality !== 'jahat' && cycle.coupRisk < 50) {
      this.showToast('Rakyat masih cukup tenang untuk melakukan kudeta saat ini.');
      return;
    }
    const oldKing = emp.politics.monarchName;
    const supported = cycle.candidates.find((c) => c.id === emp.politics.coalitionId && c.personality !== 'jahat');
    emp.politics.monarchName = supported ? supported.name : `Pangeran Alderic ${this.day}`;
    emp.politics.monarchAge = 29;
    emp.politics.monarchHealth = 96;
    cycle.personality = supported ? supported.personality : 'baik';
    cycle.materialPriceMult = cycle.personality === 'baik' ? 0.88 : 1.0;
    cycle.coupRisk = 12;
    cycle.coupEventActive = true;
    cycle.coupEventTitle = `Kudeta Rakyat menggulingkan ${oldKing}!`;
    emp.corruptionScore = Math.max(10, emp.corruptionScore - 22);
    emp.justiceScore = Math.min(100, emp.justiceScore + 18);
    emp.taxRate = 12;
    emp.politics.successionHistory.unshift(`Hari ${this.day}: Protes & bentrok rakyat menggulingkan ${oldKing}!`);
    if (emp.politics.successionHistory.length > 12) emp.politics.successionHistory.length = 12;

    this.coupAnimTimer = this.coupAnimDuration;
    this.shakeTimer = Math.max(this.shakeTimer, 0.9);
    this.shakeStrength = Math.max(this.shakeStrength, 6);
    sound.playThunder();
    this.spawnParticles(this.player.x, this.player.y - 16, '#ef4444', 24, 96);
    this.showBanner('raid', `KUDETA: ${oldKing} DIGULINGKAN!`, `${emp.politics.monarchName} naik takhta — harga bahan baku kembali normal!`);
    this.hudSlowCacheDirty = true;
    void this.saveGame();
    this.emitHud();
  }

  private summonDemensionShadowDemons(): void {
    const MAX_DEMONS = 4;
    for (let i = 0; i < MAX_DEMONS; i++) {
      if (this.shadowDemons.length >= MAX_DEMONS) this.shadowDemons.shift();
      const ang = (i / MAX_DEMONS) * Math.PI * 2;
      const safe = this.findSafeTeleportSpot(this.player.x + Math.cos(ang) * 46, this.player.y + Math.sin(ang) * 46);
      this.shadowDemons.push({
        id: this.nextShadowDemonId++,
        x: safe.x,
        y: safe.y,
        life: 35,
        atkCd: 0.4,
      });
    }
    const emp = this.ensureEmpire();
    const targetLoc = emp.locations.find((l) => l.id !== emp.capitalId) ?? emp.locations[0];
    if (targetLoc) {
      addEcosystemEvent(this.ecosystem, {
        day: this.day,
        kind: 'empire_edict',
        title: `Demension: Iblis Bayangan Menghancurkan ${targetLoc.name}!`,
        detail: 'Pasukan Iblis Bayangan dari relik Demension memporak-porandakan pos invasi musuh.',
        source: 'Demension',
        tx: targetLoc.mapTx,
        ty: targetLoc.mapTy,
      });
      this.showBanner('boss', 'IBLIS BAYANGAN BANGKIT!', `Relik Demension menghantam ${targetLoc.name} & memburu musuh sekitarmu!`);
    } else {
      this.showToast('4 Iblis Bayangan bangkit memburu ancaman selama 35 detik!');
    }
  }

  private interactWithWhiteMythicCreature(): void {
    if (this.whiteMythicCreature.interacted) return;
    this.whiteMythicCreature.interacted = true;
    this.hasDemension = true;
    this.civilization.hasDemension = true;
    const added = this.addItem('demension', 1, true);
    if (!added) this.spawnDrop('demension', 1, this.player.x, this.player.y);
    sound.playAchievement();
    this.spawnParticles(this.whiteMythicCreature.x, this.whiteMythicCreature.y - 16, '#f0f9ff', 28, 90);
    this.showBanner('rare', 'MAKHLUK MITOS PUTIH!', 'Kamu menerima relik langka "Demension" (pemanggil Iblis Bayangan)!');
    this.whiteMythicCreature.active = false;
    this.hudSlowCacheDirty = true;
    void this.saveGame();
    this.emitHud();
  }

  private interactWithMountainSage(): void {
    if (this.mountainSage.interacted) return;
    this.mountainSage.interacted = true;
    this.mountainTeleportUnlocked = true;
    this.civilization.mountainTeleportUnlocked = true;
    sound.playAchievement();
    this.spawnParticles(this.mountainSage.x, this.mountainSage.y - 18, '#7dd3fc', 30, 96);
    this.showBanner('rare', 'KAKEK GERBANG IBLIS!', 'Ilmu Teleportasi Bebas ke seluruh Elaria telah terbuka permanen!');
    this.mountainSage.active = false;
    this.hudSlowCacheDirty = true;
    void this.saveGame();
    this.emitHud();
  }

  public teleportToWorldTile(tx: number, ty: number): boolean {
    if (!this.mountainTeleportUnlocked) {
      this.showToast('Temui Kakek Penjaga Gerbang Iblis di gunung untuk membuka Teleportasi Bebas.');
      return false;
    }
    if (this.mountainTeleportCooldown > 0) {
      this.showToast(`Cooldown Teleportasi: ${Math.ceil(this.mountainTeleportCooldown)} dtk.`);
      return false;
    }
    const clampedTx = Math.max(4, Math.min(this.world.width - 5, Math.round(tx)));
    const clampedTy = Math.max(4, Math.min(this.world.height - 5, Math.round(ty)));
    const safe = this.findSafeTeleportSpot((clampedTx + 0.5) * TILE_SIZE, (clampedTy + 0.5) * TILE_SIZE);
    this.spawnParticles(this.player.x, this.player.y - 10, '#38bdf8', 18, 80);
    this.activeInteriorId = null;
    this.outdoorPos = null;
    this.player.x = safe.x;
    this.player.y = safe.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.syncPlayerPrevPos();
    this.centerCameraImmediate();
    this.mountainTeleportCooldown = 2.5;
    this.spawnParticles(safe.x, safe.y - 10, '#7dd3fc', 22, 85);
    sound.playAchievement();
    this.showToast(`Berhasil teleport ke (${Math.floor(safe.x / TILE_SIZE)}, ${Math.floor(safe.y / TILE_SIZE)})!`);
    this.emitHud();
    return true;
  }

  public summonDemonGodBoss(): void {
    const dg = this.demonGodContractState;
    if (dg.status === 'contracted' || dg.hasDemonGodContract) {
      this.showToast('Kamu sudah terikat Kontrak dengan Dewa Iblis Manusia.');
      return;
    }
    if (dg.status === 'defeated') {
      this.showToast('Dewa Iblis Manusia telah kamu kalahkan! Gelarmu setara 5 Dewa Cahaya.');
      return;
    }
    if (this.activeInteriorId) {
      this.showToast('Keluar ke dunia terbuka untuk memanggil Dewa Iblis Manusia!');
      return;
    }
    // Spawn directly into awaiting_choice: invulnerable, zero attacks, AI locked!
    const ang = Math.random() * Math.PI * 2;
    dg.bossActive = true;
    dg.status = 'encountered';
    dg.state = 'awaiting_choice';
    dg.isInvulnerable = true;
    dg.aggroTimer = 0;
    this.demonGodAtkCd = 2.6;
    dg.bossX = Math.max(8 * TILE_SIZE, Math.min((this.world.width - 8) * TILE_SIZE, this.player.x + Math.cos(ang) * 110));
    dg.bossY = Math.max(8 * TILE_SIZE, Math.min((this.world.height - 8) * TILE_SIZE, this.player.y + Math.sin(ang) * 90));
    dg.bossHp = dg.bossMaxHp;
    dg.fiveGodsBlessingActive = false;
    dg.temporaryImmortal = false;
    dg.choiceOpen = true;
    this.civilization.demonGodContractState = { ...dg };
    sound.playThunder();
    this.shakeTimer = Math.max(this.shakeTimer, 0.7);
    this.shakeStrength = Math.max(this.shakeStrength, 5);
    this.spawnParticles(dg.bossX, dg.bossY - 24, '#ef4444', 28, 110);
    this.showBanner('boss', 'DEWA IBLIS MANUSIA MUNCUL!', 'Tentukan pilihan: Jalin Kontrak atau Lawan!');
    this.hudSlowCacheDirty = true;
    void this.saveGame();
    this.emitHud();
  }

  public chooseDemonGodPath(path: 'contract' | 'fight'): void {
    const dg = this.demonGodContractState;
    dg.choiceOpen = false;
    if (path === 'contract') {
      dg.status = 'contracted';
      dg.state = 'contracted';
      dg.hasDemonGodContract = true;
      dg.isInvulnerable = false;
      dg.aggroTimer = 0;
      this.demonGodAtkCd = 2.6;
      dg.contractedDay = this.day;
      dg.bossActive = false;
      dg.fiveGodsBlessingActive = false;
      dg.temporaryImmortal = false;
      // Grant massive wealth, maxed magic & unlock shooting ANY mob including Villagers!
      this.player.coins += 50000;
      this.player.maxMana = Math.max(this.player.maxMana, 250);
      this.player.mana = this.player.maxMana;
      this.magic.level = Math.max(this.magic.level + 3, 5);
      this.magic.unlockedGhosts = ['soldier', 'archer', 'knight', 'mage'];
      this.civilization.demonGodContractState = { ...dg };
      sound.playAchievement();
      this.spawnParticles(this.player.x, this.player.y - 16, '#ef4444', 32, 100);
      this.showBanner('boss', 'KONTRAK DEWA IBLIS AKTIF!', '+50.000g, Magic Maksimal & Tembakan Bebas (termasuk Villager) terbuka!');
    } else {
      dg.status = 'encountered';
      dg.state = 'combat';
      dg.isInvulnerable = false;
      dg.bossActive = true;
      dg.fiveGodsBlessingActive = true;
      dg.temporaryImmortal = true;
      // Reset aggroTimer & attackCooldown cleanly so boss NEVER strikes on frame 1 of combat
      dg.aggroTimer = 1.6;
      this.demonGodAtkCd = 2.6;
      this.player.hp = this.player.maxHp;
      this.player.mana = this.player.maxMana;
      this.civilization.demonGodContractState = { ...dg };
      sound.playThunder();
      this.spawnParticles(this.player.x, this.player.y - 14, '#fde047', 30, 95);
      this.showBanner('boss', 'BERKAH 5 DEWA & KEABADIAN AKTIF!', 'Kamu abadi sementara! Kalahkan Dewa Iblis Manusia sekarang!');
    }
    this.hudSlowCacheDirty = true;
    void this.saveGame();
    this.emitHud();
  }

  private damageDemonGodBoss(dmg: number): void {
    const dg = this.demonGodContractState;
    if (!dg.bossActive || dg.state !== 'combat' || dg.isInvulnerable || dg.choiceOpen) return;
    dg.bossHp = Math.max(0, dg.bossHp - dmg);
    this.spawnFloatingText(dg.bossX, dg.bossY - 62, `-${dmg}`, dg.fiveGodsBlessingActive ? '#fde047' : '#fca5a5');
    this.spawnParticles(dg.bossX, dg.bossY - 24, dg.fiveGodsBlessingActive ? '#fef08a' : '#ef4444', 12, 72);
    sound.playBreak();
    if (dg.bossHp <= 0) {
      dg.bossActive = false;
      dg.status = 'defeated';
      dg.state = 'defeated';
      dg.isInvulnerable = false;
      dg.aggroTimer = 0;
      dg.defeatedDay = this.day;
      // IMMEDIATELY revoke temporary blessing & immortality once boss falls!
      dg.fiveGodsBlessingActive = false;
      dg.temporaryImmortal = false;
      dg.demonAbductionState = 'idle';
      dg.lightGodTitleGranted = true;
      this.civilization.heroTitle = 'Setara 5 Dewa Cahaya';
      this.civilization.contributionScore = (this.civilization.contributionScore ?? 0) + 250;
      this.addItem('royal_medal', 2, false);
      this.journal.bossesDefeated += 1;
      this.journal.totalSlain += 1;
      this.civilization.demonGodContractState = { ...dg };
      sound.playAchievement();
      this.spawnParticles(dg.bossX, dg.bossY - 24, '#fef08a', 40, 120);
      if (this.demonRealmState.active) {
        this.demonRealmState.phase = 'win_portal';
        this.demonRealmState.portalReady = true;
        this.showBanner('boss', 'DEWA IBLIS MUSNAH!', 'Portal Keluar bersinar telah terbuka! Tekan tombol kembali untuk pulang.');
      } else {
        this.showBanner('boss', 'DEWA IBLIS MANUSIA MUSNAH!', 'Berkah & keabadian dicabut. Gelar baru: Setara 5 Dewa Cahaya (+2 Medali)!',);
      }
      this.hudSlowCacheDirty = true;
      void this.saveGame();
      this.emitHud();
    }
  }

  private isDemonAbductionActive(): boolean {
    return this.demonAbductionCutscene.phase !== 'idle';
  }

  private resetDemonAbductionCutscene(): void {
    this.demonAbductionCutscene = {
      phase: 'idle',
      phaseTimer: 0,
      portalX: 0,
      portalY: 0,
      startX: 0,
      startY: 0,
      destX: 0,
      destY: 0,
    };
  }

  private revokeContractPowerBuffs(): void {
    const dg = this.demonGodContractState;
    dg.status = 'encountered';
    dg.hasDemonGodContract = false;
    dg.fiveGodsBlessingActive = false;
    dg.temporaryImmortal = false;
    dg.choiceOpen = false;
    // Clear active projectiles, shadow summons, and stale target locks
    this.playerMagicBolts = [];
    this.shadowDemons = [];
    this.royalGuardTarget = null;
    this.royalGuardTargetTimer = 0;
    this.slaveBodyguardTarget = null;
    this.slaveBodyguardTargetTimer = 0;
    // Strip contract-granted magic boost safely without wiping player's normal progress
    if (this.player.maxMana > 120) this.player.maxMana = 120;
    this.player.mana = Math.min(this.player.mana, this.player.maxMana);
    if (this.magic.level > 2) this.magic.level = Math.max(2, this.magic.level - 2);
  }

  public cancelDemonGodContract(): boolean {
    if (!this.isContractedWithDemonGod()) return false;
    if (this.demonEndingState.endingActive || this.isDemonAbductionActive()) return false;
    const dg = this.demonGodContractState;
    dg.contractCancelledCount = (dg.contractCancelledCount ?? 0) + 1;

    // 1) Immediately revoke all contract power buffs, flags & dynamic HUD buttons
    this.revokeContractPowerBuffs();

    // 2) Exit interior safely so the abduction portal / arena sequence runs cleanly outdoors
    if (this.activeInteriorId) {
      this.activeInteriorId = null;
    }
    const startX = this.player.x;
    const startY = this.player.y;
    const portalX = Math.max(8 * TILE_SIZE, Math.min((this.world.width - 8) * TILE_SIZE, startX + 74));
    const portalY = Math.max(8 * TILE_SIZE, Math.min((this.world.height - 8) * TILE_SIZE, startY - 12));
    const rawDestX = Math.max(10 * TILE_SIZE, Math.min((this.world.width - 10) * TILE_SIZE, startX + 160));
    const rawDestY = Math.max(10 * TILE_SIZE, Math.min((this.world.height - 10) * TILE_SIZE, startY + 80));
    const dest = this.findSafeTeleportSpot(rawDestX, rawDestY);

    dg.bossActive = true;
    dg.state = 'idle';
    dg.isInvulnerable = true;
    dg.aggroTimer = 0;
    dg.bossHp = dg.bossMaxHp;
    dg.bossX = portalX;
    dg.bossY = portalY - 10;
    dg.demonAbductionState = 'summoning';
    this.civilization.demonGodContractState = { ...dg };

    this.demonAbductionCutscene = {
      phase: 'summoning',
      phaseTimer: 0,
      portalX,
      portalY,
      startX,
      startY,
      destX: dest.x,
      destY: dest.y,
    };

    this.player.vx = 0;
    this.player.vy = 0;
    this.shakeTimer = 1.4;
    this.shakeStrength = 6;
    sound.playThunder();
    this.spawnParticles(portalX, portalY - 14, '#ef4444', 28, 110);
    this.spawnParticles(portalX, portalY - 14, '#18181b', 20, 80);
    this.showBanner(
      'boss',
      'KONTRAK DIBATALKAN!',
      'Kekuatan dicabut! Dewa Iblis Manusia membuka portal untuk menarikmu...'
    );
    this.hudSlowCacheDirty = true;
    void this.saveGame();
    this.emitHud();
    return true;
  }

  private completeDemonAbductionSequence(): void {
    const dg = this.demonGodContractState;
    const returnX = this.demonAbductionCutscene.startX || this.player.x;
    const returnY = this.demonAbductionCutscene.startY || this.player.y;
    // Dedicated separate dark-crimson Dunia Iblis coordinates
    const arenaX = Math.max(12 * TILE_SIZE, (this.world.width - 14) * TILE_SIZE);
    const arenaY = Math.max(12 * TILE_SIZE, (this.world.height - 14) * TILE_SIZE);

    this.demonRealmState = {
      active: true,
      phase: 'in_realm',
      returnX,
      returnY,
      arenaX,
      arenaY,
      portalReady: false,
      consumeTimer: 0,
    };

    this.activeInteriorId = null;
    this.player.x = arenaX;
    this.player.y = arenaY + 46;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.hp = Math.max(this.player.hp, Math.round(this.player.maxHp * 0.6));
    this.syncPlayerPrevPos();
    this.centerCameraImmediate();

    dg.bossActive = true;
    dg.state = 'combat';
    dg.isInvulnerable = false;
    dg.choiceOpen = false;
    dg.bossHp = dg.bossMaxHp;
    dg.bossX = arenaX;
    dg.bossY = arenaY - 56;
    dg.aggroTimer = 2.0;
    dg.demonAbductionState = 'post_cancel_recovery';
    this.demonGodAtkCd = 2.4;
    this.civilization.demonGodContractState = { ...dg };
    this.resetDemonAbductionCutscene();

    sound.playThunder();
    this.spawnParticles(arenaX, arenaY, '#ef4444', 28, 105);
    this.showBanner(
      'boss',
      'SELAMAT DATANG DI DUNIA IBLIS!',
      'Kalahkan Dewa Iblis Manusia untuk membuka portal kembali ke dunia asal!'
    );
    this.hudSlowCacheDirty = true;
    void this.saveGame();
    this.emitHud();
  }

  public skipDemonAbductionCutscene(): void {
    if (!this.isDemonAbductionActive()) return;
    this.completeDemonAbductionSequence();
  }

  private updateDemonAbductionCutscene(dt: number): void {
    const ac = this.demonAbductionCutscene;
    if (ac.phase === 'idle') return;
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    ac.phaseTimer += clampedDt;
    this.player.vx = 0;
    this.player.vy = 0;
    const dg = this.demonGodContractState;

    if (ac.phase === 'summoning') {
      const p = Math.min(1, ac.phaseTimer / 1.4);
      dg.bossX = ac.portalX;
      dg.bossY = ac.portalY - 48 + p * 36;
      this.shakeTimer = Math.max(this.shakeTimer, 0.25);
      this.shakeStrength = Math.max(this.shakeStrength, 4.5 + p * 3.0);
      if (Math.random() < clampedDt * 12) {
        this.spawnParticles(ac.portalX + (Math.random() - 0.5) * 26, ac.portalY - 12, '#ef4444', 2, 42);
      }
      if (ac.phaseTimer >= 1.4) {
        ac.phase = 'abducting';
        ac.phaseTimer = 0;
        ac.startX = this.player.x;
        ac.startY = this.player.y;
        dg.demonAbductionState = 'abducting';
        this.civilization.demonGodContractState = { ...dg };
        sound.playBreak();
        this.emitHud();
      }
      return;
    }

    if (ac.phase === 'abducting') {
      const p = Math.min(1, ac.phaseTimer / 1.3);
      const ease = p * p * (3 - 2 * p);
      this.player.x = ac.startX + (ac.portalX - ac.startX) * ease;
      this.player.y = ac.startY + (ac.portalY - ac.startY) * ease;
      this.syncPlayerPrevPos();
      this.shakeTimer = Math.max(this.shakeTimer, 0.28);
      this.shakeStrength = Math.max(this.shakeStrength, 8.8);
      if (Math.random() < clampedDt * 16) {
        this.spawnParticles(this.player.x, this.player.y - 10, '#18181b', 2, 48);
      }
      if (ac.phaseTimer >= 1.3) {
        ac.phase = 'arena_arrival';
        ac.phaseTimer = 0;
        ac.portalX = ac.destX;
        ac.portalY = ac.destY;
        this.player.x = ac.destX;
        this.player.y = ac.destY;
        this.syncPlayerPrevPos();
        this.centerCameraImmediate();
        dg.bossX = ac.destX + 92;
        dg.bossY = ac.destY - 14;
        dg.demonAbductionState = 'arena_arrival';
        this.civilization.demonGodContractState = { ...dg };
        sound.playThunder();
        this.spawnParticles(ac.destX, ac.destY - 14, '#ef4444', 28, 105);
        this.emitHud();
      }
      return;
    }

    if (ac.phase === 'arena_arrival') {
      this.shakeTimer = Math.max(this.shakeTimer, 0.2);
      this.shakeStrength = Math.max(this.shakeStrength, 4.0);
      if (ac.phaseTimer >= 1.2) {
        this.completeDemonAbductionSequence();
      }
    }
  }

  public shootMagicBolt(allowAllMobsTarget = false): boolean {
    if (this.mode !== 'PLAYING' || this.activeInteriorId) return false;
    if (
      this.demonEndingState.endingActive ||
      this.isDemonAbductionActive() ||
      this.demonGodContractState.fiveGodsDuelState === 'doom_cutscene' ||
      this.demonGodContractState.fiveGodsDuelState === 'doom_ended'
    ) {
      return false;
    }
    const contracted = this.isContractedWithDemonGod();
    // Strict lock: NEVER allow targeting/shooting non-hostile mobs or Villagers before contract is signed!
    if (allowAllMobsTarget && !contracted) {
      this.showToast('Terkunci! Kamu dilarang menembak mob/Villager sebelum membuat Kontrak Dewa Iblis Manusia.');
      return false;
    }
    const cost = contracted ? 4 : 8;
    if (this.player.mana < cost) {
      this.showToast('Mana tidak cukup untuk menembakkan bola sihir.');
      return false;
    }
    this.player.mana = Math.max(0, this.player.mana - cost);

    // INSTANT-KILL CONTRACT LASER BEAM when contracted & firing contract shot
    if (contracted && allowAllMobsTarget) {
      return this.fireInstantContractLaser();
    }

    const { dx, dy } = this.dirOffset();
    let vx = dx * 290;
    let vy = dy * 290;
    if (vx === 0 && vy === 0) vy = 290;

    // Aim assist across hostile targets (or duel Gods during 5 Gods Duel!)
    let bestX: number | null = null;
    let bestY: number | null = null;
    let bestD = 260;
    const consider = (tx: number, ty: number) => {
      const d = Math.hypot(tx - this.player.x, ty - this.player.y);
      if (d < bestD && d > 1) {
        bestD = d;
        bestX = tx;
        bestY = ty;
      }
    };

    if (this.demonGodContractState.fiveGodsDuelState === 'active') {
      for (let i = 0; i < this.fiveGodsDuelUnits.length; i++) {
        const g = this.fiveGodsDuelUnits[i];
        if (g.alive) consider(g.x, g.y);
      }
    }
    if (
      this.demonGodContractState.bossActive &&
      this.demonGodContractState.state === 'combat' &&
      !this.demonGodContractState.isInvulnerable &&
      !this.demonGodContractState.choiceOpen
    ) {
      consider(this.demonGodContractState.bossX, this.demonGodContractState.bossY - 12);
    }
    if (this.ghostDemon && this.ghostDemon.active) {
      consider(this.ghostDemon.x, this.ghostDemon.y - 10);
    }
    if (this.civilization.divineEntity?.manifested) {
      consider(this.civilization.divineEntity.bossX, this.civilization.divineEntity.bossY - 24);
    }
    for (let i = 0; i < this.ecosystem.dragons.length; i++) {
      const dr = this.ecosystem.dragons[i];
      if (dr.state !== 'dead') consider((dr.tx + 0.5) * TILE_SIZE, (dr.ty + 0.5) * TILE_SIZE);
    }
    for (let i = 0; i < this.monsters.length; i++) {
      consider(this.monsters[i].x, this.monsters[i].y);
    }
    if (this.stalker && this.stalker.active) {
      consider(this.stalker.x, this.stalker.y);
    }
    for (let i = 0; i < this.activeGoblins.length; i++) {
      consider(this.activeGoblins[i].x, this.activeGoblins[i].y);
    }
    for (let i = 0; i < this.activeElves.length; i++) {
      if (this.activeElves[i].isRaider) consider(this.activeElves[i].x, this.activeElves[i].y);
    }

    if (bestX !== null && bestY !== null) {
      const ddx = bestX - this.player.x;
      const ddy = bestY - this.player.y;
      const len = Math.max(1, Math.hypot(ddx, ddy));
      vx = (ddx / len) * 320;
      vy = (ddy / len) * 320;
    }
    const baseDmg = this.demonGodContractState.fiveGodsBlessingActive ? 120 : contracted ? 58 : 24;
    if (this.playerMagicBolts.length < 18) {
      this.playerMagicBolts.push({
        x: this.player.x,
        y: this.player.y - 10,
        vx,
        vy,
        life: 1.55,
        dmg: baseDmg,
        fromContract: contracted,
        allowAllMobs: false,
      });
    }
    sound.playSwing();
    this.emitHud();
    return true;
  }

  private resetContractDuelState(): void {
    this.contractLaserBeams = [];
    this.fiveGodsDuelUnits = [];
    this.demonDuelEnergy = this.demonDuelMaxEnergy;
    this.doomCutsceneTimer = 0;
    this.doomFires = [];
    this.worldNpcMoodAccum = 0;
    this.outcastAtkCooldowns.clear();
    for (let i = 0; i < this.darkSmokePool.length; i++) {
      this.darkSmokePool[i].active = false;
    }
  }

  private spawnContractLaserBeam(x2: number, y2: number, color = '#ef4444'): void {
    if (this.contractLaserBeams.length >= 12) this.contractLaserBeams.shift();
    this.contractLaserBeams.push({
      x1: this.player.x,
      y1: this.player.y - 12,
      x2,
      y2,
      life: 0.28,
      maxLife: 0.28,
      color,
    });
  }

  private syncContractStateToSave(): void {
    const dg = this.demonGodContractState;
    this.civilization.demonGodContractState = { ...dg };
    this.civilization.contractKillCount = dg.contractKillCount ?? 0;
    this.civilization.fiveGodsDuelState = dg.fiveGodsDuelState ?? 'idle';
    this.civilization.globalFearActive = Boolean(dg.globalFearActive);
    this.civilization.fiveGodsDefeatedDay = dg.fiveGodsDefeatedDay ?? null;
    this.civilization.worldOutcastCurse = Boolean(dg.worldOutcastCurse);
  }

  private spawnFiveGodsDuelUnits(): void {
    const meta: { name: string; color: string }[] = [
      { name: 'Solaris', color: '#fde047' },
      { name: 'Tempest', color: '#38bdf8' },
      { name: 'Aether', color: '#c084fc' },
      { name: 'Terra', color: '#4ade80' },
      { name: 'Aurelia', color: '#fb7185' },
    ];
    this.fiveGodsDuelUnits = meta.map((m, i) => {
      const ang = (i / 5) * Math.PI * 2;
      return {
        id: i + 1,
        name: m.name,
        color: m.color,
        x: this.player.x + Math.cos(ang) * 110,
        y: this.player.y + Math.sin(ang) * 86 - 14,
        angle: ang,
        hp: 200,
        maxHp: 200,
        alive: true,
        atkCd: 1.5 + i * 0.45,
      };
    });
  }

  private triggerFiveGodsDuel(): void {
    const dg = this.demonGodContractState;
    if (dg.fiveGodsDuelState && dg.fiveGodsDuelState !== 'idle') return;
    dg.fiveGodsDuelState = 'active';
    dg.demonDuelImmortal = true;
    this.demonDuelEnergy = this.demonDuelMaxEnergy;
    this.spawnFiveGodsDuelUnits();
    this.syncContractStateToSave();
    sound.playThunder();
    this.shakeTimer = 1.6;
    this.shakeStrength = 8;
    this.spawnParticles(this.player.x, this.player.y - 14, '#18181b', 24, 95);
    this.spawnParticles(this.player.x, this.player.y - 14, '#fde047', 24, 110);
    this.showBanner(
      'boss',
      '5 DEWA CAHAYA TURUN MENGADILI!',
      '20 korban kontrak tercapai! Berkah Asap Gelap & Abadi Sementara aktif!'
    );
    this.hudSlowCacheDirty = true;
    void this.saveGame();
    this.emitHud();
  }

  private registerContractNpcKill(): void {
    const dg = this.demonGodContractState;
    dg.contractKillCount = (dg.contractKillCount ?? 0) + 1;
    this.syncContractStateToSave();
    if (dg.contractKillCount >= 20 && (!dg.fiveGodsDuelState || dg.fiveGodsDuelState === 'idle')) {
      this.triggerFiveGodsDuel();
    }
  }

  private damageFiveGodDuelUnit(unit: FiveGodDuelUnit, dmg: number): void {
    if (!unit.alive) return;
    unit.hp = Math.max(0, unit.hp - dmg);
    this.spawnFloatingText(unit.x, unit.y - 26, `-${dmg}`, '#f87171');
    this.spawnParticles(unit.x, unit.y - 8, unit.color, 10, 80);
    sound.playBreak();
    if (unit.hp <= 0) {
      unit.alive = false;
      this.spawnParticles(unit.x, unit.y - 8, '#fef08a', 26, 120);
      this.spawnFloatingText(unit.x, unit.y - 34, `${unit.name} GUGUR!`, '#fde047');
    }
    if (this.fiveGodsDuelUnits.every((g) => !g.alive)) {
      this.finishFiveGodsDuelVictory();
    }
  }

  private finishFiveGodsDuelVictory(): void {
    const dg = this.demonGodContractState;
    dg.fiveGodsDuelState = 'won';
    dg.demonDuelImmortal = false;
    dg.globalFearActive = true;
    dg.fiveGodsDefeatedDay = this.day;
    this.fiveGodsDuelUnits = [];
    for (let i = 0; i < this.darkSmokePool.length; i++) this.darkSmokePool[i].active = false;
    this.syncContractStateToSave();
    sound.playAchievement();
    this.spawnParticles(this.player.x, this.player.y - 16, '#ef4444', 36, 120);
    this.showBanner(
      'boss',
      '5 DEWA CAHAYA KALAH!',
      'Aura ketakutan global aktif! Kiamat dunia akan dimulai tepat 5 hari lagi...'
    );
    this.hudSlowCacheDirty = true;
    void this.saveGame();
    this.emitHud();
  }

  private finishFiveGodsDuelDefeat(): void {
    const dg = this.demonGodContractState;
    if (dg.fiveGodsDuelState === 'lost') return;
    dg.fiveGodsDuelState = 'lost';
    dg.demonDuelImmortal = false;
    dg.worldOutcastCurse = true;
    this.fiveGodsDuelUnits = [];
    this.demonDuelEnergy = this.demonDuelMaxEnergy;
    for (let i = 0; i < this.darkSmokePool.length; i++) this.darkSmokePool[i].active = false;
    // Override normal death routing: respawn/recover safely & unleash global NPC hostility!
    this.player.hp = Math.max(this.player.hp, Math.round(this.player.maxHp * 0.65));
    this.player.vx = 0;
    this.player.vy = 0;
    this.clearDivineRealmFlags();
    this.syncContractStateToSave();
    sound.playThunder();
    this.spawnParticles(this.player.x, this.player.y - 12, '#dc2626', 28, 95);
    this.showBanner(
      'boss',
      'KALAH DARI 5 DEWA!',
      '5 Dewa menghilang. Kutukan Terbuang aktif — seluruh NPC berbalik memusuhimu!'
    );
    this.hudSlowCacheDirty = true;
    void this.saveGame();
    this.emitHud();
  }

  private populateDoomFires(cx: number, cy: number): void {
    const MAX_DOOM_FIRES = 16;
    const fires: { x: number; y: number; scale: number; phase: number }[] = [];
    for (let i = 0; i < MAX_DOOM_FIRES; i++) {
      const ang = i * 2.39996;
      const dist = 36 + (i % 5) * 34;
      fires.push({
        x: cx + Math.cos(ang) * dist,
        y: cy + Math.sin(ang) * dist * 0.78,
        scale: 0.85 + (i % 4) * 0.16,
        phase: i * 0.95,
      });
    }
    this.doomFires = fires;
  }

  private checkFiveGodsDoomDay(): void {
    const dg = this.demonGodContractState;
    if (
      dg.fiveGodsDuelState === 'won' &&
      typeof dg.fiveGodsDefeatedDay === 'number' &&
      this.day >= dg.fiveGodsDefeatedDay + 5
    ) {
      this.startWorldDoomCutscene();
    }
  }

  private startWorldDoomCutscene(): void {
    const dg = this.demonGodContractState;
    if (dg.fiveGodsDuelState === 'doom_cutscene' || dg.fiveGodsDuelState === 'doom_ended') return;
    dg.fiveGodsDuelState = 'doom_cutscene';
    this.doomCutsceneTimer = 0;
    this.populateDoomFires(this.player.x, this.player.y);
    this.player.vx = 0;
    this.player.vy = 0;
    this.shakeTimer = 4.5;
    this.shakeStrength = 10;
    sound.playThunder();
    this.syncContractStateToSave();
    this.showBanner('boss', 'KIAMAT ELARIA DIMULAI!', '5 hari telah berlalu sejak jatuhnya 5 Dewa Cahaya...');
    this.emitHud();
  }

  public skipWorldDoomCutscene(): void {
    const dg = this.demonGodContractState;
    if (dg.fiveGodsDuelState !== 'doom_cutscene') return;
    dg.fiveGodsDuelState = 'doom_ended';
    this.doomCutsceneTimer = 4.5;
    this.syncContractStateToSave();
    void this.saveGame();
    this.emitHud();
  }

  private fireInstantContractLaser(): boolean {
    const RANGE = 340;
    type LaserHit = {
      dist: number;
      x: number;
      y: number;
      execute: () => void;
    };
    let best: LaserHit | null = null;
    const consider = (tx: number, ty: number, execute: () => void) => {
      const d = Math.hypot(tx - this.player.x, ty - this.player.y);
      if (d <= RANGE && (!best || d < best.dist)) {
        best = { dist: d, x: tx, y: ty, execute };
      }
    };

    // 1) 5 Gods Duel units (damageable by contract laser!)
    if (this.demonGodContractState.fiveGodsDuelState === 'active') {
      for (let i = 0; i < this.fiveGodsDuelUnits.length; i++) {
        const g = this.fiveGodsDuelUnits[i];
        if (!g.alive) continue;
        consider(g.x, g.y, () => this.damageFiveGodDuelUnit(g, 115));
      }
    }

    const bypassMerchantProtection = true;

    // 2a) Elder Rowan / Starter Merchant (bypassMerchantProtection = true)
    if (bypassMerchantProtection && !this.elderDead && !this.demonRealmState.active) {
      consider(this.npc.x, this.npc.y - 10, () => {
        if (this.elderDead) return;
        this.elderDead = true;
        this.npcDialogue = null;
        this.pendingTrade = null;
        this.spawnParticles(this.npc.x, this.npc.y - 10, '#ef4444', 24, 92);
        this.spawnFloatingText(this.npc.x, this.npc.y - 32, 'PEDAGANG MUSNAH!', '#ef4444');
        this.hudSlowCacheDirty = true;
        this.registerContractNpcKill();
      });
    }

    // 2b) ALL World Population NPCs (Merchant/Pedagang, Leader, Guard, Warrior, Slaver, Assassin, Scout, Citizen)
    const worldNpcs = this.ecosystem.livingWorld?.worldPopulation?.npcs;
    if (bypassMerchantProtection && worldNpcs && !this.demonRealmState.active) {
      for (let i = 0; i < worldNpcs.length; i++) {
        const wn = worldNpcs[i];
        if (!wn.alive) continue;
        consider(wn.x, wn.y - 10, () => {
          if (!wn.alive) return;
          wn.alive = false;
          wn.hp = 0;
          if (this.activeWorldNpcId === wn.id) {
            this.activeWorldNpcId = null;
            this.pendingTrade = null;
          }
          const lbl = wn.role === 'merchant' ? 'PEDAGANG MUSNAH!' : 'LASER INSTAN!';
          this.spawnParticles(wn.x, wn.y - 10, '#ef4444', 18, 86);
          this.spawnFloatingText(wn.x, wn.y - 30, lbl, '#ef4444');
          this.hudSlowCacheDirty = true;
          this.registerContractNpcKill();
        });
      }
    }

    // 2c) Ogre Village Units (including Raja Ogre)
    if (!this.demonRealmState.active) {
      for (let i = 0; i < this.ogreUnits.length; i++) {
        const og = this.ogreUnits[i];
        if (!og.alive) continue;
        consider(og.x, og.y - 14, () => {
          this.damageOgreUnit(og, 99999);
        });
      }
    }

    // 2) ALL NPCs: Villager, Penjaga, Bangsawan, Pahlawan, Budak (INSTANT KILL!)
    for (let i = 0; i < this.village.villagers.length; i++) {
      const v = this.village.villagers[i];
      consider(v.x, v.y - 10, () => {
        const idx = this.village.villagers.indexOf(v);
        if (idx === -1) return;
        const label = v.enslavedByPlayer
          ? 'BUDAK MUSNAH!'
          : v.profession === 'guard'
            ? 'PENJAGA MUSNAH!'
            : 'LASER INSTAN!';
        this.spawnParticles(v.x, v.y - 10, '#ef4444', 18, 85);
        this.spawnFloatingText(v.x, v.y - 30, label, '#ef4444');
        this.recordNpcDeath(v, 'Musnah seketika oleh Laser Kontrak Dewa Iblis');
        this.abductedVillagerIds.delete(v.id);
        this.royalGreetingNpcCooldowns.delete(v.id);
        if (this.activeVillagerId === v.id) {
          this.activeVillagerId = null;
          this.pendingTrade = null;
          this.npcDialogue = null;
        }
        if (this.activeWorldNpcId === v.id) this.activeWorldNpcId = null;
        this.village.villagers.splice(idx, 1);
        this.village.reputation = Math.max(-100, this.village.reputation - 15);
        this.hudSlowCacheDirty = true;
        this.registerContractNpcKill();
      });
    }

    // 3) Royal Guards (Penjaga Kerajaan — instant kill)
    for (let i = 0; i < this.royalGuardUnits.length; i++) {
      const rg = this.royalGuardUnits[i];
      consider(rg.x, rg.y - 10, () => {
        const idx = this.royalGuardUnits.indexOf(rg);
        if (idx === -1) return;
        this.spawnParticles(rg.x, rg.y - 10, '#ef4444', 16, 85);
        this.spawnFloatingText(rg.x, rg.y - 30, 'PENJAGA MUSNAH!', '#ef4444');
        this.royalGuardUnits.splice(idx, 1);
        this.royalGuardTarget = null;
        this.royalGuardTargetTimer = 0;
        this.hudSlowCacheDirty = true;
        this.registerContractNpcKill();
      });
    }

    // 4) Monsters, Stalker, Goblins, Elves, Animals, Ghosts, Shadow Demons, Dragons, Bosses
    for (let i = 0; i < this.monsters.length; i++) {
      const m = this.monsters[i];
      consider(m.x, m.y - 10, () => {
        const idx = this.monsters.indexOf(m);
        if (idx === -1) return;
        this.spawnParticles(m.x, m.y - 10, '#ef4444', 14, 80);
        this.spawnFloatingText(m.x, m.y - 28, 'INSTANT KILL!', '#f87171');
        this.monsters.splice(idx, 1);
        this.journal.totalSlain += 1;
      });
    }
    if (this.stalker && this.stalker.active) {
      consider(this.stalker.x, this.stalker.y - 10, () => {
        if (!this.stalker) return;
        this.spawnParticles(this.stalker.x, this.stalker.y - 10, '#ef4444', 18, 85);
        this.spawnFloatingText(this.stalker.x, this.stalker.y - 30, 'INSTANT KILL!', '#f87171');
        this.stalker.active = false;
        this.stalker = null;
        this.journal.totalSlain += 1;
      });
    }
    for (let i = 0; i < this.activeGoblins.length; i++) {
      const g = this.activeGoblins[i];
      consider(g.x, g.y - 10, () => {
        const idx = this.activeGoblins.indexOf(g);
        if (idx === -1) return;
        this.spawnParticles(g.x, g.y - 10, '#ef4444', 14, 75);
        this.spawnFloatingText(g.x, g.y - 28, 'INSTANT KILL!', '#f87171');
        this.activeGoblins.splice(idx, 1);
        this.journal.totalSlain += 1;
      });
    }
    for (let i = 0; i < this.activeElves.length; i++) {
      const e = this.activeElves[i];
      consider(e.x, e.y - 10, () => {
        const idx = this.activeElves.indexOf(e);
        if (idx === -1) return;
        this.spawnParticles(e.x, e.y - 10, '#ef4444', 14, 75);
        this.spawnFloatingText(e.x, e.y - 28, 'ELF MUSNAH!', '#f87171');
        this.activeElves.splice(idx, 1);
        this.journal.totalSlain += 1;
        this.registerContractNpcKill();
      });
    }
    for (let i = 0; i < this.animals.length; i++) {
      const an = this.animals[i];
      consider(an.x, an.y - 8, () => {
        const idx = this.animals.indexOf(an);
        if (idx === -1) return;
        this.spawnParticles(an.x, an.y - 8, '#ef4444', 10, 65);
        this.animals.splice(idx, 1);
      });
    }
    for (let i = 0; i < this.activeGhosts.length; i++) {
      const gh = this.activeGhosts[i];
      consider(gh.x, gh.y - 10, () => {
        const idx = this.activeGhosts.indexOf(gh);
        if (idx === -1) return;
        this.spawnParticles(gh.x, gh.y - 10, '#c084fc', 14, 75);
        this.activeGhosts.splice(idx, 1);
      });
    }
    for (let i = 0; i < this.shadowDemons.length; i++) {
      const sd = this.shadowDemons[i];
      consider(sd.x, sd.y - 10, () => {
        const idx = this.shadowDemons.indexOf(sd);
        if (idx === -1) return;
        this.spawnParticles(sd.x, sd.y - 10, '#a855f7', 12, 70);
        this.shadowDemons.splice(idx, 1);
      });
    }
    for (let i = 0; i < this.ecosystem.dragons.length; i++) {
      const dr = this.ecosystem.dragons[i];
      if (dr.state === 'dead') continue;
      const dx = (dr.tx + 0.5) * TILE_SIZE;
      const dy = (dr.ty + 0.5) * TILE_SIZE;
      consider(dx, dy, () => {
        dr.hp = 0;
        dr.state = 'dead';
        dr.respawnDay = this.day + 14;
        if (this.ecosystem.activeDragonDisasterId === dr.id) this.ecosystem.activeDragonDisasterId = null;
        this.spawnDrop('dragon_scale', 3, dx, dy);
        this.spawnDrop('dragon_bone', 2, dx, dy);
        this.spawnDrop('royal_medal', 1, dx, dy);
        this.spawnParticles(dx, dy, '#ef4444', 28, 110);
        this.spawnFloatingText(dx, dy - 38, 'NAGA MUSNAH!', '#f87171');
      });
    }
    if (this.civilization.divineEntity?.manifested) {
      const de = this.civilization.divineEntity;
      consider(de.bossX, de.bossY - 24, () => {
        de.bossHp = Math.max(0, de.bossHp - 420);
        this.spawnFloatingText(de.bossX, de.bossY - 82, '-420 (LASER)', '#ef4444');
        if (de.bossHp <= 0) this.handleDivineDefeated();
      });
    }
    if (this.ghostDemon && this.ghostDemon.active) {
      consider(this.ghostDemon.x, this.ghostDemon.y - 14, () => {
        if (!this.ghostDemon) return;
        this.spawnParticles(this.ghostDemon.x, this.ghostDemon.y - 14, '#ef4444', 28, 110);
        this.ghostDemon.active = false;
        this.ghostDemon = null;
        this.ghostDemonId = null;
        this.civilization.ghostDemonId = null;
        this.showBanner('boss', 'GHOST IBLIS MUSNAH!', 'Dilenyapkan seketika oleh Laser Kontrak!');
      });
    }
    if (this.whiteMythicCreature.active) {
      consider(this.whiteMythicCreature.x, this.whiteMythicCreature.y - 10, () => {
        this.spawnParticles(this.whiteMythicCreature.x, this.whiteMythicCreature.y - 12, '#ffffff', 16, 75);
        this.whiteMythicCreature.active = false;
      });
    }
    if (this.luminousStag.active) {
      consider(this.luminousStag.x, this.luminousStag.y - 10, () => {
        this.spawnParticles(this.luminousStag.x, this.luminousStag.y - 12, '#7dd3fc', 16, 75);
        this.luminousStag.active = false;
      });
    }
    if (this.mountainSage.active) {
      consider(this.mountainSage.x, this.mountainSage.y - 10, () => {
        this.spawnParticles(this.mountainSage.x, this.mountainSage.y - 12, '#fca5a5', 16, 75);
        this.mountainSage.active = false;
      });
    }

    if (best !== null) {
      const hitTarget = best as LaserHit;
      this.spawnContractLaserBeam(hitTarget.x, hitTarget.y, '#dc2626');
      hitTarget.execute();
    } else {
      const { dx, dy } = this.dirOffset();
      const nx = dx === 0 && dy === 0 ? 0 : dx;
      const ny = dx === 0 && dy === 0 ? 1 : dy;
      this.spawnContractLaserBeam(this.player.x + nx * 240, this.player.y - 12 + ny * 240, '#b91c1c');
    }
    sound.playBreak();
    this.shakeTimer = Math.max(this.shakeTimer, 0.14);
    this.shakeStrength = Math.max(this.shakeStrength, 3.5);
    this.emitHud();
    return true;
  }

  private updateFiveGodsDuelAndMoods(dt: number): void {
    // 1) Fade contract laser beams
    for (let i = this.contractLaserBeams.length - 1; i >= 0; i--) {
      const b = this.contractLaserBeams[i];
      b.life -= dt;
      if (b.life <= 0) this.contractLaserBeams.splice(i, 1);
    }

    const dg = this.demonGodContractState;

    // 2) Doom cutscene (+5 days after beating 5 Gods)
    if (dg.fiveGodsDuelState === 'doom_cutscene') {
      this.player.vx = 0;
      this.player.vy = 0;
      this.doomCutsceneTimer += Math.min(0.1, dt);
      this.shakeTimer = Math.max(this.shakeTimer, 0.25);
      this.shakeStrength = Math.max(this.shakeStrength, 7 + Math.min(5, this.doomCutsceneTimer));
      if (this.doomFires.length > 0 && Math.random() < dt * 7) {
        const f = this.doomFires[Math.floor(Math.random() * this.doomFires.length)];
        this.spawnParticles(f.x, f.y - 8, '#fb923c', 1, 32);
      }
      if (this.doomCutsceneTimer >= 4.5) {
        dg.fiveGodsDuelState = 'doom_ended';
        this.syncContractStateToSave();
        void this.saveGame();
        this.emitHud();
      }
      return;
    }

    // 3) Active 5 Gods Duel (pooled dark smoke aura + orbiting Gods attacking Demon Energy)
    if (dg.fiveGodsDuelState === 'active') {
      this.darkSmokeSpawnAccum += dt;
      if (this.darkSmokeSpawnAccum >= 0.06) {
        this.darkSmokeSpawnAccum = 0;
        for (let i = 0; i < this.darkSmokePool.length; i++) {
          const p = this.darkSmokePool[i];
          if (!p.active) {
            const ang = Math.random() * Math.PI * 2;
            p.active = true;
            p.ox = Math.cos(ang) * (8 + Math.random() * 14);
            p.oy = -8 + Math.sin(ang) * 10;
            p.vx = (Math.random() - 0.5) * 18;
            p.vy = -18 - Math.random() * 16;
            p.r = 4 + Math.random() * 5;
            p.maxLife = 0.75 + Math.random() * 0.4;
            p.life = p.maxLife;
            break;
          }
        }
      }
      for (let i = 0; i < this.darkSmokePool.length; i++) {
        const p = this.darkSmokePool[i];
        if (!p.active) continue;
        p.life -= dt;
        p.ox += p.vx * dt;
        p.oy += p.vy * dt;
        p.r += dt * 3;
        if (p.life <= 0) p.active = false;
      }

      for (let i = 0; i < this.fiveGodsDuelUnits.length; i++) {
        const g = this.fiveGodsDuelUnits[i];
        if (!g.alive) continue;
        g.angle += dt * 0.62;
        g.x = this.player.x + Math.cos(g.angle) * 108;
        g.y = this.player.y + Math.sin(g.angle) * 82 - 14;
        g.atkCd -= dt;
        if (g.atkCd <= 0) {
          g.atkCd = 2.6 + Math.random() * 0.9;
          this.fiveGodLightningBolts.push({
            x: this.player.x,
            y: this.player.y,
            life: 0.28,
            maxLife: 0.28,
            color: g.color,
          });
          sound.playThunder();
          this.applyDamageToPlayer(14, {
            label: g.name,
            color: g.color,
            source: 'unknown',
            bypassShield: true,
          });
        }
      }
    }

    // 4) Throttled Global Fear AI (won) & World Outcast Curse AI (lost) — capped per tick for mobile smoothness
    if ((dg.globalFearActive || dg.worldOutcastCurse) && !this.activeInteriorId) {
      this.worldNpcMoodAccum += dt;
      if (this.worldNpcMoodAccum >= 0.14) {
        const stepDt = this.worldNpcMoodAccum;
        this.worldNpcMoodAccum = 0;
        const px = this.player.x;
        const py = this.player.y;
        const BUDGET = 14;
        let count = 0;

        if (dg.globalFearActive) {
          // Close any open merchant/trade interaction while global fear is active
          if (this.pendingTrade) this.pendingTrade = null;
          if (this.activeVillagerId) {
            this.activeVillagerId = null;
            this.npcDialogue = null;
          }
          if (this.activeWorldNpcId) this.activeWorldNpcId = null;
          // Elder Rowan flees in terror
          if (!this.elderDead) {
            const edx = this.npc.x - px;
            const edy = this.npc.y - py;
            const ed = Math.hypot(edx, edy);
            if (ed > 1 && ed <= 260) {
              this.npc.x += (edx / ed) * 86 * stepDt;
              this.npc.y += (edy / ed) * 86 * stepDt;
              this.npc.targetX = this.npc.x;
              this.npc.targetY = this.npc.y;
              this.npc.dir = Math.abs(edx) > Math.abs(edy) ? (edx < 0 ? 'left' : 'right') : edy < 0 ? 'up' : 'down';
            }
          }
          // World Population NPCs (including Merchants / Pedagang!) flee
          const worldNpcs = this.ecosystem.livingWorld?.worldPopulation?.npcs;
          if (worldNpcs) {
            for (let i = 0; i < worldNpcs.length && count < BUDGET; i++) {
              const wn = worldNpcs[i];
              if (!wn.alive) continue;
              const dx = wn.x - px;
              const dy = wn.y - py;
              const d = Math.hypot(dx, dy);
              if (d > 1 && d <= 260) {
                wn.x += (dx / d) * 88 * stepDt;
                wn.y += (dy / d) * 88 * stepDt;
                wn.facingLeft = dx < 0;
                count++;
              }
            }
          }
          // Ogres flee too when player holds global fear
          for (let i = 0; i < this.ogreUnits.length && count < BUDGET + 2; i++) {
            const og = this.ogreUnits[i];
            if (!og.alive) continue;
            const dx = og.x - px;
            const dy = og.y - py;
            const d = Math.hypot(dx, dy);
            if (d > 1 && d <= 240) {
              og.x += (dx / d) * 68 * stepDt;
              og.y += (dy / d) * 68 * stepDt;
              og.facing = dx < 0 ? -1 : 1;
              count++;
            }
          }
          for (let i = 0; i < this.village.villagers.length && count < BUDGET + 4; i++) {
            const v = this.village.villagers[i];
            const dx = v.x - px;
            const dy = v.y - py;
            const d = Math.hypot(dx, dy);
            if (d > 1 && d <= 260) {
              v.x += (dx / d) * 86 * stepDt;
              v.y += (dy / d) * 86 * stepDt;
              v.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
              count++;
            }
          }
          for (let i = 0; i < this.animals.length && count < BUDGET + 6; i++) {
            const an = this.animals[i];
            const dx = an.x - px;
            const dy = an.y - py;
            const d = Math.hypot(dx, dy);
            if (d > 1 && d <= 240) {
              an.x += (dx / d) * 78 * stepDt;
              an.y += (dy / d) * 78 * stepDt;
              an.fleeTimer = 0.8;
              count++;
            }
          }
          for (let i = 0; i < this.monsters.length && count < BUDGET + 10; i++) {
            const m = this.monsters[i];
            const dx = m.x - px;
            const dy = m.y - py;
            const d = Math.hypot(dx, dy);
            if (d > 1 && d <= 220) {
              m.x += (dx / d) * 70 * stepDt;
              m.y += (dy / d) * 70 * stepDt;
              count++;
            }
          }
        } else if (dg.worldOutcastCurse) {
          for (let i = 0; i < this.village.villagers.length && count < BUDGET; i++) {
            const v = this.village.villagers[i];
            const dx = px - v.x;
            const dy = py - v.y;
            const d = Math.hypot(dx, dy);
            if (d > 0 && d <= 240) {
              v.angryTimer = Math.max(v.angryTimer ?? 0, 2);
              if (d > 26) {
                v.x += (dx / d) * (v.profession === 'guard' ? 92 : 70) * stepDt;
                v.y += (dy / d) * (v.profession === 'guard' ? 92 : 70) * stepDt;
                v.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
              } else {
                const cd = (this.outcastAtkCooldowns.get(v.id) ?? 0) - stepDt;
                if (cd <= 0) {
                  this.outcastAtkCooldowns.set(v.id, 1.35);
                  const dmg = v.profession === 'guard' ? 16 : 9;
                  this.applyDamageToPlayer(dmg, {
                    label: v.name,
                    color: '#ef4444',
                    source: 'unknown',
                  });
                  if (this.player.hp <= 0) this.handleFaint('unknown');
                } else {
                  this.outcastAtkCooldowns.set(v.id, cd);
                }
              }
              count++;
            }
          }
        }
      }
    }
  }

  private updateNewWorldMechanics(dt: number): void {
    this.updateFiveGodsDuelAndMoods(dt);
    // Dunia Iblis consumed-by-smoke cutscene timer
    if (this.demonRealmState.phase === 'consumed_by_smoke') {
      this.demonRealmState.consumeTimer += Math.min(0.1, dt);
      if (this.demonRealmState.consumeTimer >= 3.2) {
        this.demonRealmState.phase = 'demon_ending';
        void this.saveGame();
        this.emitHud();
      }
      return;
    }
    // Ogre Cauldron cooking cutscene timer
    if (this.ogreVillageState.cauldronCutscene.active && !this.ogreVillageState.cauldronCutscene.ended) {
      this.ogreVillageState.cauldronCutscene.timer += Math.min(0.1, dt);
      if (this.ogreVillageState.cauldronCutscene.timer >= CAULDRON_CUTSCENE_DURATION) {
        this.ogreVillageState.cauldronCutscene.ended = true;
        void this.saveGame();
        this.emitHud();
      }
      return;
    }
    if (this.demonRealmState.phase === 'demon_ending' || this.ogreVillageState.cauldronCutscene.ended) {
      return;
    }
    this.updateOgreVillageAi(dt);
    if (this.demonGodContractState.fiveGodsDuelState === 'doom_cutscene' || this.demonGodContractState.fiveGodsDuelState === 'doom_ended') {
      return;
    }
    if (this.isDemonAbductionActive()) {
      this.updateDemonAbductionCutscene(dt);
      return;
    }
    // 1) Rare encounter roll (White Mythic Creature 0.01% anywhere wild, Mountain Sage 0.001% in mountain)
    this.rareEncounterAccum += dt;
    if (this.rareEncounterAccum >= 1.5) {
      this.rareEncounterAccum = 0;
      const pTx = Math.floor(this.player.x / TILE_SIZE);
      const pTy = Math.floor(this.player.y / TILE_SIZE);
      const curBiome = biomeAt(this.world, pTx, pTy);
      if (!this.whiteMythicCreature.active && !this.hasDemension && !this.isInSafeZone(this.player.x, this.player.y)) {
        // Exact 0.01% spawn probability
        if (Math.random() < 0.0001) {
          const safe = this.findSafeTeleportSpot(this.player.x + (Math.random() - 0.5) * 160, this.player.y + (Math.random() - 0.5) * 160);
          this.whiteMythicCreature = { active: true, x: safe.x, y: safe.y, life: 0, maxLife: 45, alpha: 1, animTime: 0, interacted: false };
          this.showToast('Cahaya putih murni! Makhluk Mitos Putih (0,01%) muncul di dekatmu!');
        }
      }
      if (!this.mountainSage.active && !this.mountainTeleportUnlocked && curBiome === 'mountain') {
        // Exact 0.001% mountain spawn probability
        if (Math.random() < 0.00001) {
          const safe = this.findSafeTeleportSpot(this.player.x + 68, this.player.y - 36);
          this.mountainSage = { active: true, x: safe.x, y: safe.y, life: 0, maxLife: 55, animTime: 0, interacted: false };
          this.showToast('Sosok misterius menjaga Gerbang Iblis di gunung! Dekati & tekan E.');
        }
      }
    }

    if (this.whiteMythicCreature.active) {
      this.whiteMythicCreature.life += dt;
      this.whiteMythicCreature.animTime += dt;
      if (this.whiteMythicCreature.life >= this.whiteMythicCreature.maxLife) {
        this.whiteMythicCreature.active = false;
      }
    }
    if (this.mountainSage.active) {
      this.mountainSage.life += dt;
      this.mountainSage.animTime += dt;
      if (this.mountainSage.life >= this.mountainSage.maxLife) {
        this.mountainSage.active = false;
      }
    }

    // 2) Shadow Demons summoned by Demension (bounded lifetime & target cleanup)
    for (let i = this.shadowDemons.length - 1; i >= 0; i--) {
      const sd = this.shadowDemons[i];
      sd.life -= dt;
      sd.atkCd = Math.max(0, sd.atkCd - dt);
      if (sd.life <= 0) {
        this.spawnParticles(sd.x, sd.y - 10, '#a855f7', 8, 45);
        this.shadowDemons.splice(i, 1);
        continue;
      }
      let targetX = this.player.x + Math.cos(this.worldAnimTime + sd.id) * 44;
      let targetY = this.player.y + Math.sin(this.worldAnimTime + sd.id) * 34;
      let hitEnemy: { kind: 'monster' | 'goblin' | 'elf'; idx: number; x: number; y: number } | null = null;
      let bestD = 240;
      for (let mi = 0; mi < this.monsters.length; mi++) {
        const m = this.monsters[mi];
        const d = Math.hypot(m.x - sd.x, m.y - sd.y);
        if (d < bestD) { bestD = d; hitEnemy = { kind: 'monster', idx: mi, x: m.x, y: m.y }; }
      }
      if (!hitEnemy) {
        for (let gi = 0; gi < this.activeGoblins.length; gi++) {
          const g = this.activeGoblins[gi];
          const d = Math.hypot(g.x - sd.x, g.y - sd.y);
          if (d < bestD) { bestD = d; hitEnemy = { kind: 'goblin', idx: gi, x: g.x, y: g.y }; }
        }
      }
      if (!hitEnemy) {
        for (let ei = 0; ei < this.activeElves.length; ei++) {
          const e = this.activeElves[ei];
          if (!e.isRaider) continue;
          const d = Math.hypot(e.x - sd.x, e.y - sd.y);
          if (d < bestD) { bestD = d; hitEnemy = { kind: 'elf', idx: ei, x: e.x, y: e.y }; }
        }
      }
      if (hitEnemy) {
        targetX = hitEnemy.x;
        targetY = hitEnemy.y;
        if (bestD <= 34 && sd.atkCd <= 0) {
          sd.atkCd = 0.72;
          if (hitEnemy.kind === 'monster') {
            const m = this.monsters[hitEnemy.idx];
            if (m) {
              m.hp -= 38;
              this.spawnFloatingText(m.x, m.y - 24, '-38', '#d8b4fe');
              if (m.hp <= 0) this.monsters.splice(hitEnemy.idx, 1);
            }
          } else if (hitEnemy.kind === 'goblin') {
            const g = this.activeGoblins[hitEnemy.idx];
            if (g) {
              g.hp -= 38;
              this.spawnFloatingText(g.x, g.y - 24, '-38', '#d8b4fe');
              if (g.hp <= 0) this.activeGoblins.splice(hitEnemy.idx, 1);
            }
          } else {
            const e = this.activeElves[hitEnemy.idx];
            if (e) {
              e.hp -= 38;
              this.spawnFloatingText(e.x, e.y - 24, '-38', '#d8b4fe');
              if (e.hp <= 0) this.activeElves.splice(hitEnemy.idx, 1);
            }
          }
        }
      }
      const dx = targetX - sd.x;
      const dy = targetY - sd.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 12) {
        sd.x += (dx / dist) * 135 * dt;
        sd.y += (dy / dist) * 135 * dt;
      }
    }

    // 3) Dewa Iblis Manusia boss AI (STRICTLY paused while awaiting_choice / invulnerable / choiceOpen!)
    const dg = this.demonGodContractState;
    if (dg.bossActive && dg.state === 'combat' && !dg.choiceOpen && !dg.isInvulnerable) {
      const ang = this.worldAnimTime * 0.85;
      const desiredX = this.player.x + Math.cos(ang) * 98;
      const desiredY = this.player.y + Math.sin(ang) * 76 - 10;
      dg.bossX += (desiredX - dg.bossX) * Math.min(1, dt * 1.8);
      dg.bossY += (desiredY - dg.bossY) * Math.min(1, dt * 1.8);
      if ((dg.aggroTimer ?? 0) > 0) {
        dg.aggroTimer = Math.max(0, (dg.aggroTimer ?? 0) - dt);
      } else {
        this.demonGodAtkCd -= dt;
        if (this.demonGodAtkCd <= 0) {
          this.demonGodAtkCd = 2.6;
          this.spawnParticles(this.player.x, this.player.y - 10, '#ef4444', 12, 70);
          this.applyDamageToPlayer(32, {
            label: 'Dewa Iblis Manusia',
            color: '#ef4444',
            source: 'unknown',
          });
          if (this.player.hp <= 0) {
            this.handleFaint('unknown');
          }
        }
      }
    }

    // 4) Player Magic Bolts (strictly locks non-hostile/all-mob hits BEFORE contract is signed!)
    const contracted = this.isContractedWithDemonGod();
    for (let i = this.playerMagicBolts.length - 1; i >= 0; i--) {
      const b = this.playerMagicBolts[i];
      // Purge stale contract bolts immediately if contract was revoked mid-flight
      if (b.fromContract && !contracted) {
        this.playerMagicBolts.splice(i, 1);
        continue;
      }
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.life <= 0) {
        this.playerMagicBolts.splice(i, 1);
        continue;
      }
      let hit = false;
      const canHitAll = Boolean(contracted && b.fromContract && b.allowAllMobs);
      if (
        dg.bossActive &&
        dg.state === 'combat' &&
        !dg.isInvulnerable &&
        !dg.choiceOpen &&
        Math.hypot(dg.bossX - b.x, dg.bossY - 24 - b.y) <= 44
      ) {
        hit = true;
        this.damageDemonGodBoss(b.dmg);
      }
      if (!hit && this.ghostDemon && this.ghostDemon.active && Math.hypot(this.ghostDemon.x - b.x, this.ghostDemon.y - 14 - b.y) <= 34) {
        hit = true;
        this.ghostDemon.hp = Math.max(0, this.ghostDemon.hp - b.dmg);
        this.ghostDemon.smokeTimer = 0.85;
        this.spawnFloatingText(this.ghostDemon.x, this.ghostDemon.y - 36, `-${b.dmg}`, '#fca5a5');
        if (this.ghostDemon.hp <= 0) {
          this.spawnParticles(this.ghostDemon.x, this.ghostDemon.y - 16, '#ef4444', 24, 96);
          this.ghostDemon.active = false;
          this.ghostDemon = null;
          this.ghostDemonId = null;
          this.civilization.ghostDemonId = null;
          this.showBanner('boss', 'GHOST IBLIS MUSNAH!', 'Entitas asap telah dilenyapkan dengan sihir!');
        }
      }
      if (!hit && this.civilization.divineEntity?.manifested) {
        const de = this.civilization.divineEntity;
        if (Math.hypot(de.bossX - b.x, de.bossY - 28 - b.y) <= 46) {
          hit = true;
          de.bossHp = Math.max(0, de.bossHp - b.dmg);
          this.spawnFloatingText(de.bossX, de.bossY - 82, `-${b.dmg}`, '#f87171');
          if (de.bossHp <= 0) this.handleDivineDefeated();
        }
      }
      if (!hit) {
        for (let di = 0; di < this.ecosystem.dragons.length; di++) {
          const dr = this.ecosystem.dragons[di];
          if (dr.state === 'dead') continue;
          const dWx = (dr.tx + 0.5) * TILE_SIZE;
          const dWy = (dr.ty + 0.5) * TILE_SIZE;
          if (Math.hypot(dWx - b.x, dWy - b.y) <= 34) {
            hit = true;
            dr.hp -= b.dmg;
            this.spawnFloatingText(dWx, dWy - 38, `-${b.dmg}`, b.fromContract ? '#f87171' : '#7dd3fc');
            if (dr.hp <= 0) {
              dr.hp = 0;
              dr.state = 'dead';
              dr.respawnDay = this.day + 14;
              if (this.ecosystem.activeDragonDisasterId === dr.id) this.ecosystem.activeDragonDisasterId = null;
              this.spawnDrop('dragon_scale', 3, dWx, dWy);
              this.spawnDrop('dragon_bone', 2, dWx, dWy);
              this.spawnDrop('royal_medal', 1, dWx, dWy);
            }
            break;
          }
        }
      }
      if (!hit) {
        for (let mi = this.monsters.length - 1; mi >= 0; mi--) {
          const m = this.monsters[mi];
          if (Math.hypot(m.x - b.x, m.y - 10 - b.y) <= 22) {
            hit = true;
            m.hp -= b.dmg;
            m.hurtTimer = 0.16;
            this.spawnFloatingText(m.x, m.y - 26, `-${b.dmg}`, b.fromContract ? '#f87171' : '#7dd3fc');
            if (m.hp <= 0) {
              this.monsters.splice(mi, 1);
              this.journal.totalSlain += 1;
            }
            break;
          }
        }
      }
      if (!hit && this.stalker && this.stalker.active && Math.hypot(this.stalker.x - b.x, this.stalker.y - 10 - b.y) <= 24) {
        hit = true;
        this.stalker.hp -= b.dmg;
        this.stalker.hurtTimer = 0.18;
        this.spawnFloatingText(this.stalker.x, this.stalker.y - 28, `-${b.dmg}`, b.fromContract ? '#f87171' : '#7dd3fc');
        if (this.stalker.hp <= 0) {
          this.stalker.active = false;
          this.stalker = null;
          this.journal.totalSlain += 1;
        }
      }
      if (!hit) {
        for (let gi = this.activeGoblins.length - 1; gi >= 0; gi--) {
          const g = this.activeGoblins[gi];
          if (Math.hypot(g.x - b.x, g.y - 10 - b.y) <= 22) {
            hit = true;
            g.hp -= b.dmg;
            g.hurtTimer = 0.16;
            this.spawnFloatingText(g.x, g.y - 26, `-${b.dmg}`, b.fromContract ? '#f87171' : '#7dd3fc');
            if (g.hp <= 0) {
              this.activeGoblins.splice(gi, 1);
              this.journal.totalSlain += 1;
            }
            break;
          }
        }
      }
      if (!hit) {
        for (let ei = this.activeElves.length - 1; ei >= 0; ei--) {
          const e = this.activeElves[ei];
          if (!e.isRaider && !canHitAll) continue;
          if (Math.hypot(e.x - b.x, e.y - 10 - b.y) <= 22) {
            hit = true;
            e.hp -= b.dmg;
            e.hurtTimer = 0.16;
            this.spawnFloatingText(e.x, e.y - 26, `-${b.dmg}`, b.fromContract ? '#f87171' : '#7dd3fc');
            if (e.hp <= 0) {
              this.activeElves.splice(ei, 1);
              this.journal.totalSlain += 1;
            }
            break;
          }
        }
      }
      // Expanded ALL-MOB collisions ONLY active when hasDemonGodContract === true
      if (!hit && canHitAll) {
        // Villagers, Penjaga Desa, and Budak (enslavedByPlayer)
        for (let vi = this.village.villagers.length - 1; vi >= 0; vi--) {
          const v = this.village.villagers[vi];
          if (Math.hypot(v.x - b.x, v.y - 10 - b.y) <= 22) {
            hit = true;
            this.spawnParticles(v.x, v.y - 10, '#ef4444', 10, 55);
            const tag = v.enslavedByPlayer ? 'BUDAK' : v.profession === 'guard' ? 'PENJAGA' : 'KONTRAK';
            this.spawnFloatingText(v.x, v.y - 28, `-${b.dmg} (${tag})`, '#ef4444');
            this.recordNpcDeath(v, 'Ditembak dengan sihir Kontrak Dewa Iblis');
            this.abductedVillagerIds.delete(v.id);
            this.royalGreetingNpcCooldowns.delete(v.id);
            if (this.activeWorldNpcId === v.id) this.activeWorldNpcId = null;
            this.village.villagers.splice(vi, 1);
            this.village.reputation = Math.max(-100, this.village.reputation - 15);
            this.hudSlowCacheDirty = true;
            break;
          }
        }
      }
      if (!hit && canHitAll) {
        // Royal Guards (Penjaga Kerajaan)
        for (let rgi = this.royalGuardUnits.length - 1; rgi >= 0; rgi--) {
          const rg = this.royalGuardUnits[rgi];
          if (Math.hypot(rg.x - b.x, rg.y - 10 - b.y) <= 22) {
            hit = true;
            this.spawnParticles(rg.x, rg.y - 10, '#ef4444', 14, 70);
            this.spawnFloatingText(rg.x, rg.y - 28, `-${b.dmg} (PENJAGA)`, '#ef4444');
            this.royalGuardUnits.splice(rgi, 1);
            this.hudSlowCacheDirty = true;
            break;
          }
        }
      }
      if (!hit && canHitAll) {
        // Ghost Army
        for (let gsi = this.activeGhosts.length - 1; gsi >= 0; gsi--) {
          const gh = this.activeGhosts[gsi];
          if (Math.hypot(gh.x - b.x, gh.y - 10 - b.y) <= 22) {
            hit = true;
            gh.hp -= b.dmg;
            this.spawnFloatingText(gh.x, gh.y - 28, `-${b.dmg} (GHOST)`, '#c084fc');
            if (gh.hp <= 0) this.activeGhosts.splice(gsi, 1);
            break;
          }
        }
      }
      if (!hit && canHitAll) {
        // Shadow Demons
        for (let sdi = this.shadowDemons.length - 1; sdi >= 0; sdi--) {
          const sd = this.shadowDemons[sdi];
          if (Math.hypot(sd.x - b.x, sd.y - 10 - b.y) <= 22) {
            hit = true;
            this.spawnParticles(sd.x, sd.y - 10, '#a855f7', 12, 65);
            this.spawnFloatingText(sd.x, sd.y - 26, 'DISPEL', '#d8b4fe');
            this.shadowDemons.splice(sdi, 1);
            break;
          }
        }
      }
      if (!hit && canHitAll) {
        // Animals / Wildlife
        for (let ai = this.animals.length - 1; ai >= 0; ai--) {
          const an = this.animals[ai];
          if (Math.hypot(an.x - b.x, an.y - 8 - b.y) <= 22) {
            hit = true;
            an.hp -= b.dmg;
            an.hurtTimer = 0.16;
            this.spawnFloatingText(an.x, an.y - 24, `-${b.dmg}`, '#ef4444');
            if (an.hp <= 0) this.animals.splice(ai, 1);
            break;
          }
        }
      }
      if (!hit && canHitAll) {
        if (this.whiteMythicCreature.active && Math.hypot(this.whiteMythicCreature.x - b.x, this.whiteMythicCreature.y - 10 - b.y) <= 26) {
          hit = true;
          this.spawnParticles(this.whiteMythicCreature.x, this.whiteMythicCreature.y - 12, '#ffffff', 16, 75);
          this.whiteMythicCreature.active = false;
        } else if (this.luminousStag.active && Math.hypot(this.luminousStag.x - b.x, this.luminousStag.y - 10 - b.y) <= 26) {
          hit = true;
          this.spawnParticles(this.luminousStag.x, this.luminousStag.y - 12, '#7dd3fc', 16, 75);
          this.luminousStag.active = false;
        } else if (this.mountainSage.active && Math.hypot(this.mountainSage.x - b.x, this.mountainSage.y - 10 - b.y) <= 26) {
          hit = true;
          this.spawnParticles(this.mountainSage.x, this.mountainSage.y - 12, '#fca5a5', 16, 75);
          this.mountainSage.active = false;
        }
      }
      if (hit) this.playerMagicBolts.splice(i, 1);
    }

    // 5) Ghost Iblis AI (invisible default w/ glowing red eyes; thick smoke when attacking)
    if (this.demonEndingState.endingActive) {
      this.updateDemonEndingCutscene(dt);
      return;
    }
    const gd = this.ghostDemon;
    if (gd && gd.active && !this.demonEndingState.choiceOpen) {
      gd.smokeTimer = Math.max(0, gd.smokeTimer - dt);
      gd.atkCd = Math.max(0, gd.atkCd - dt);
      gd.attacking = gd.smokeTimer > 0;

      // Pick nearest target among player, villagers/guards, and Restore Energy blocks
      let tx = this.player.x;
      let ty = this.player.y;
      let kind: 'player' | 'villager' | 'block' = 'player';
      let targetIdx = -1;
      let bestDist = Math.hypot(this.player.x - gd.x, this.player.y - gd.y);

      for (let vi = 0; vi < this.village.villagers.length; vi++) {
        const v = this.village.villagers[vi];
        const d = Math.hypot(v.x - gd.x, v.y - gd.y);
        if (d < bestDist && d < 220) {
          bestDist = d;
          tx = v.x;
          ty = v.y;
          kind = 'villager';
          targetIdx = vi;
        }
      }
      for (let bi = 0; bi < this.restoreEnergyBlocks.length; bi++) {
        const blk = this.restoreEnergyBlocks[bi];
        const d = Math.hypot(blk.x - gd.x, blk.y - gd.y);
        if (d < bestDist && d < 180) {
          bestDist = d;
          tx = blk.x;
          ty = blk.y;
          kind = 'block';
          targetIdx = bi;
        }
      }

      const ddx = tx - gd.x;
      const ddy = ty - gd.y;
      const lenD = Math.hypot(ddx, ddy);
      if (lenD > 26) {
        const spd = gd.attacking ? 98 : 58;
        gd.x += (ddx / lenD) * spd * dt;
        gd.y += (ddy / lenD) * spd * dt;
      }
      if (gd.attacking && Math.random() < dt * 14) {
        this.spawnParticles(gd.x + (Math.random() - 0.5) * 18, gd.y - 12 + (Math.random() - 0.5) * 12, '#18181b', 2, 24);
      }

      if (lenD <= 38 && gd.atkCd <= 0) {
        gd.atkCd = 2.15;
        gd.smokeTimer = 0.95;
        gd.attacking = true;
        this.spawnParticles(gd.x, gd.y - 14, '#18181b', 16, 68);
        this.spawnParticles(tx, ty - 10, '#ef4444', 10, 56);
        sound.playBreak();

        if (kind === 'player') {
          this.applyDamageToPlayer(24, {
            label: 'Ghost Iblis',
            color: '#ef4444',
            source: 'unknown',
          });
          if (this.player.hp <= 0) this.handleFaint('unknown');
        } else if (kind === 'villager' && targetIdx >= 0) {
          const v = this.village.villagers[targetIdx];
          if (v) {
            v.hp -= 38;
            this.spawnFloatingText(v.x, v.y - 26, '-38', '#ef4444');
            if (v.hp <= 0) {
              this.recordNpcDeath(v, 'Dihancurkan oleh Ghost Iblis');
              this.abductedVillagerIds.delete(v.id);
              this.royalGreetingNpcCooldowns.delete(v.id);
              this.village.villagers.splice(targetIdx, 1);
              this.hudSlowCacheDirty = true;
            }
          }
        } else if (kind === 'block' && targetIdx >= 0) {
          const blk = this.restoreEnergyBlocks[targetIdx];
          if (blk) this.damageRestoreEnergyBlock(blk.id, 34);
        }
      }
    }
  }

  // ============================================================
  // Restore Energy Block & Relic Devil / Ghost Iblis / Fate Ending
  // ============================================================

  public placeRestoreEnergyBlock(): boolean {
    if (this.restoreEnergyBlocks.length >= 24) {
      this.showToast('Batas maksimal 24 balok Restore Energy tercapai.');
      return false;
    }
    const { dx, dy } = this.dirOffset();
    const rawX = this.player.x + (dx || 0) * 34;
    const rawY = this.player.y + (dy || 1) * 34;
    const safe = this.findSafeTeleportSpot(rawX, rawY);
    const blk: RestoreEnergyBlock = {
      id: `reb_${this.day}_${this.nextRestoreBlockId++}_${Math.floor(Math.random() * 999)}`,
      tx: Math.floor(safe.x / TILE_SIZE),
      ty: Math.floor(safe.y / TILE_SIZE),
      x: safe.x,
      y: safe.y,
      hp: 120,
      maxHp: 120,
    };
    this.restoreEnergyBlocks.push(blk);
    this.civilization.restoreEnergyBlocks = [...this.restoreEnergyBlocks];
    sound.playBuildHammer();
    this.spawnParticles(blk.x, blk.y - 6, '#5eead4', 16, 65);
    this.spawnFloatingText(blk.x, blk.y - 28, 'RESTORE ENERGY DIPASANG', '#99f6e4');
    this.showToast('Balok Restore Energy dipasang! Tekan E di dekatnya untuk isi energi penuh.');
    return true;
  }

  public activateRestoreEnergyBlock(blockId: string): boolean {
    const blk = this.restoreEnergyBlocks.find((b) => b.id === blockId);
    if (!blk || blk.hp <= 0) return false;
    this.player.stamina = this.player.maxStamina;
    this.player.mana = this.player.maxMana;
    blk.lastUsedTime = this.worldAnimTime;
    sound.playAchievement();
    this.spawnParticles(this.player.x, this.player.y - 10, '#5eead4', 20, 75);
    this.spawnParticles(blk.x, blk.y - 8, '#fef08a', 14, 60);
    this.spawnFloatingText(this.player.x, this.player.y - 38, 'ENERGI PENUH!', '#5eead4');
    this.showToast('Balok Restore Energy mengisi penuh seluruh energimu (Stamina & Mana)!');
    this.emitHud();
    return true;
  }

  public damageRestoreEnergyBlock(blockId: string, dmg: number): void {
    const idx = this.restoreEnergyBlocks.findIndex((b) => b.id === blockId);
    if (idx < 0) return;
    const blk = this.restoreEnergyBlocks[idx];
    blk.hp = Math.max(0, blk.hp - Math.max(1, Math.round(dmg)));
    this.spawnFloatingText(blk.x, blk.y - 28, `-${Math.round(dmg)}`, '#fca5a5');
    this.spawnParticles(blk.x, blk.y - 6, '#2dd4bf', 9, 55);
    sound.playHit();
    if (blk.hp <= 0) {
      this.spawnParticles(blk.x, blk.y - 6, '#5eead4', 26, 95);
      this.spawnParticles(blk.x, blk.y - 6, '#fef08a', 12, 75);
      sound.playBreak();
      this.shakeTimer = Math.max(this.shakeTimer, 0.25);
      this.shakeStrength = Math.max(this.shakeStrength, 3.8);
      this.restoreEnergyBlocks.splice(idx, 1);
      this.civilization.restoreEnergyBlocks = [...this.restoreEnergyBlocks];
      this.showToast('Balok Restore Energy hancur berkeping-keping!');
      void this.saveGame();
      this.emitHud();
    } else {
      this.civilization.restoreEnergyBlocks = [...this.restoreEnergyBlocks];
    }
  }

  private performSafeVanishWave(cx: number, cy: number): { heroVanished: boolean; villagersVanished: number; mobsVanished: number } {
    const VANISH_RADIUS = 250;
    const MAX_VANISH_VILLAGERS = 6;
    const MAX_VANISH_MOBS = 10;
    const MAX_VANISH_POP = 8;

    let heroVanished = false;
    let villagersVanished = 0;
    let mobsVanished = 0;

    // 1) Vanish active NPC Hero if present (safe registry cleanup)
    if (this.civilization.npcHero?.active) {
      const h = this.civilization.npcHero.active;
      this.spawnParticles(h.x, h.y - 12, '#09090b', 22, 85);
      this.civilization.npcHero.active = null;
      heroVanished = true;
    }

    // 2) Safely vanish nearby Villagers (capped batch + full registry cleanup)
    if (Array.isArray(this.village.villagers)) {
      const removedIds = new Set<string>();
      for (let i = this.village.villagers.length - 1; i >= 0 && villagersVanished < MAX_VANISH_VILLAGERS; i--) {
        const v = this.village.villagers[i];
        if (!v) continue;
        if (Math.hypot(v.x - cx, v.y - cy) <= VANISH_RADIUS) {
          this.spawnParticles(v.x, v.y - 10, '#18181b', 12, 55);
          removedIds.add(v.id);
          this.abductedVillagerIds.delete(v.id);
          this.royalGreetingNpcCooldowns.delete(v.id);
          this.village.villagers.splice(i, 1);
          villagersVanished++;
        }
      }
      if (removedIds.size > 0) {
        if (Array.isArray(this.family.spouseIds)) {
          this.family.spouseIds = this.family.spouseIds.filter((id) => !removedIds.has(id));
        }
        if (this.family.spouseId && removedIds.has(this.family.spouseId)) {
          this.family.spouseId = this.family.spouseIds?.[0] ?? null;
        }
        if (this.activeWorldNpcId && removedIds.has(this.activeWorldNpcId)) {
          this.activeWorldNpcId = null;
        }
      }
    }

    // 3) Safely vanish nearby monsters / goblins / raiders (capped)
    for (let i = this.monsters.length - 1; i >= 0 && mobsVanished < MAX_VANISH_MOBS; i--) {
      const m = this.monsters[i];
      if (m && Math.hypot(m.x - cx, m.y - cy) <= VANISH_RADIUS) {
        this.spawnParticles(m.x, m.y - 10, '#18181b', 10, 50);
        this.monsters.splice(i, 1);
        mobsVanished++;
      }
    }
    for (let i = this.activeGoblins.length - 1; i >= 0 && mobsVanished < MAX_VANISH_MOBS; i--) {
      const g = this.activeGoblins[i];
      if (g && Math.hypot(g.x - cx, g.y - cy) <= VANISH_RADIUS) {
        this.spawnParticles(g.x, g.y - 10, '#18181b', 10, 50);
        this.activeGoblins.splice(i, 1);
        mobsVanished++;
      }
    }
    for (let i = this.activeElves.length - 1; i >= 0 && mobsVanished < MAX_VANISH_MOBS; i--) {
      const e = this.activeElves[i];
      if (e && !e.isAlliedAid && Math.hypot(e.x - cx, e.y - cy) <= VANISH_RADIUS) {
        this.spawnParticles(e.x, e.y - 10, '#18181b', 10, 50);
        this.activeElves.splice(i, 1);
        mobsVanished++;
      }
    }

    // 4) Clean up nearby worldPopulation NPCs safely (capped batch)
    const popNpcs = this.ecosystem.livingWorld?.worldPopulation?.npcs;
    if (Array.isArray(popNpcs)) {
      let popRemoved = 0;
      for (let i = popNpcs.length - 1; i >= 0 && popRemoved < MAX_VANISH_POP; i--) {
        const n = popNpcs[i];
        if (!n) continue;
        if (Math.hypot(n.x - cx, n.y - cy) <= VANISH_RADIUS) {
          popNpcs.splice(i, 1);
          popRemoved++;
        }
      }
    }

    this.hudSlowCacheDirty = true;
    return { heroVanished, villagersVanished, mobsVanished };
  }

  public summonGhostDemon(): void {
    const safe = this.findSafeTeleportSpot(this.player.x + 76, this.player.y - 24);
    const id = `ghost_devil_${this.day}_${Date.now()}`;
    this.ghostDemonId = id;
    this.ghostDemon = {
      id,
      x: safe.x,
      y: safe.y,
      hp: 520,
      maxHp: 520,
      attacking: false,
      smokeTimer: 1.4,
      atkCd: 1.8,
      talked: false,
      clueGiven: false,
      active: true,
    };
    this.civilization.ghostDemonId = id;
    this.demonEndingState.choice = 'none';
    this.demonEndingState.choiceOpen = false;
    this.civilization.demonEndingState = { ...this.demonEndingState };

    const vanish = this.performSafeVanishWave(this.player.x, this.player.y);
    sound.playThunder();
    this.shakeTimer = Math.max(this.shakeTimer, 0.9);
    this.shakeStrength = Math.max(this.shakeStrength, 7.5);
    this.spawnParticles(safe.x, safe.y - 16, '#09090b', 34, 110);
    this.spawnParticles(safe.x, safe.y - 16, '#ef4444', 18, 92);
    this.showBanner(
      'boss',
      'GHOST IBLIS MUNCUL!',
      `Aura penghapusan melenyapkan ${vanish.heroVanished ? 'Pahlawan, ' : ''}${vanish.villagersVanished} warga & ${vanish.mobsVanished} mob! Dekati & tekan E.`
    );
    this.emitHud();
  }

  public interactWithGhostDemon(): void {
    if (!this.ghostDemon || !this.ghostDemon.active || this.demonEndingState.endingActive) return;
    this.ghostDemon.talked = true;
    this.demonEndingState.choiceOpen = true;
    this.civilization.demonEndingState = { ...this.demonEndingState };
    sound.playClick();
    this.emitHud();
  }

  public chooseDemonEndingPath(choice: 'yes' | 'no'): void {
    this.demonEndingState.choiceOpen = false;
    this.demonEndingState.choice = choice;

    if (choice === 'yes') {
      // Awaken/summon Dewa Iblis Manusia (triangle w/ 1 eye) in awaiting_choice (invulnerable, NO attack!)
      const dg = this.demonGodContractState;
      const clueX = Math.max(10 * TILE_SIZE, Math.min((this.world.width - 10) * TILE_SIZE, this.player.x + 150));
      const clueY = Math.max(10 * TILE_SIZE, Math.min((this.world.height - 10) * TILE_SIZE, this.player.y - 110));
      dg.bossActive = true;
      dg.status = 'encountered';
      dg.state = 'awaiting_choice';
      dg.isInvulnerable = true;
      dg.aggroTimer = 0;
      this.demonGodAtkCd = 2.6;
      dg.bossX = clueX;
      dg.bossY = clueY;
      dg.bossHp = dg.bossMaxHp;
      dg.fiveGodsBlessingActive = false;
      dg.temporaryImmortal = false;
      dg.choiceOpen = true;
      this.civilization.demonGodContractState = { ...dg };
      if (this.ghostDemon) this.ghostDemon.clueGiven = true;
      const clueTx = Math.floor(clueX / TILE_SIZE);
      const clueTy = Math.floor(clueY / TILE_SIZE);
      this.pinWorldLocation(clueTx, clueTy, 'Dewa Iblis Manusia', '#ef4444');
      sound.playThunder();
      this.shakeTimer = Math.max(this.shakeTimer, 0.75);
      this.shakeStrength = Math.max(this.shakeStrength, 6);
      this.spawnParticles(clueX, clueY - 24, '#ef4444', 32, 115);
      this.showBanner(
        'boss',
        'DEWA IBLIS MANUSIA BANGKIT!',
        `Lokasi terpin (${clueTx}, ${clueTy})! Tentukan pilihan: Jalin Kontrak atau Lawan.`
      );
      this.civilization.demonEndingState = { ...this.demonEndingState };
      void this.saveGame();
      this.emitHud();
      return;
    }

    // Choice === 'no': Start non-blocking, cancellable 5-phase cinematic cutscene
    const targetX = this.ghostDemon?.x ?? this.player.x + 56;
    const targetY = this.ghostDemon?.y ?? this.player.y - 12;

    this.demonEndingState.playerTurnedStatue = false;
    this.demonEndingState.worldDestroyed = false;
    this.demonEndingState.endingActive = true;
    this.demonEndingState.endingSequenceState = 'gods_descending';
    this.demonEndingState.godsDescentTimer = 6.15;
    this.demonEndingState.fiveGodsLine = 'kami sudah mencari mu dan kamu adalah masalahnya';
    this.civilization.demonEndingState = { ...this.demonEndingState };

    this.demonEndingCutscene = {
      phase: 'gods_descending',
      phaseTimer: 0,
      targetX,
      targetY,
      flashAlpha: 0,
      boltAccum: 0,
      aftermathApplied: false,
      fires: [],
    };

    // Stop wild attacks / stray projectiles that could overwrite the cutscene
    this.playerMagicBolts = [];
    this.shadowDemons = [];
    this.royalGuardTarget = null;
    this.royalGuardTargetTimer = 0;
    this.slaveBodyguardTarget = null;
    this.slaveBodyguardTargetTimer = 0;
    if (this.ghostDemon) {
      this.ghostDemon.atkCd = 99;
      this.ghostDemon.smokeTimer = 3.2;
      this.ghostDemon.attacking = true;
    }
    this.player.vx = 0;
    this.player.vy = 0;
    this.shakeTimer = 1.8;
    this.shakeStrength = 5.0;
    sound.playThunder();
    this.showBanner('boss', 'LANGIT TERBELAH!', '5 Dewa Cahaya mulai turun menghakimi...');
    this.emitHud();
  }

  private resetDemonEndingCutscene(): void {
    this.demonEndingCutscene = {
      phase: 'idle',
      phaseTimer: 0,
      targetX: 0,
      targetY: 0,
      flashAlpha: 0,
      boltAccum: 0,
      aftermathApplied: false,
      fires: [],
    };
  }

  private populateAftermathFires(
    cx: number,
    cy: number,
    seedSpots: { x: number; y: number }[] = []
  ): void {
    const MAX_AFTERMATH_FIRES = 16;
    const fires: { x: number; y: number; scale: number; phase: number }[] = [];
    for (let i = 0; i < seedSpots.length && fires.length < MAX_AFTERMATH_FIRES; i++) {
      const s = seedSpots[i];
      fires.push({ x: s.x, y: s.y, scale: 0.9 + (i % 3) * 0.16, phase: i * 1.13 });
    }
    let ringIdx = 0;
    while (fires.length < MAX_AFTERMATH_FIRES && ringIdx < 24) {
      const angle = ringIdx * 2.39996 + (ringIdx % 2) * 0.25;
      const dist = 42 + (ringIdx % 5) * 32;
      fires.push({
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist * 0.8,
        scale: 0.78 + (ringIdx % 4) * 0.14,
        phase: ringIdx * 0.91,
      });
      ringIdx++;
    }
    this.demonEndingCutscene.fires = fires;
  }

  private shatterGhostDemonForCutscene(): void {
    if (this.ghostDemon) {
      const gx = this.ghostDemon.x;
      const gy = this.ghostDemon.y;
      this.spawnParticles(gx, gy - 16, '#18181b', 22, 110);
      this.spawnParticles(gx, gy - 16, '#fef08a', 28, 130);
      this.ghostDemon.active = false;
      this.ghostDemon = null;
    }
    this.ghostDemonId = null;
    this.civilization.ghostDemonId = null;
  }

  private applyDemonEndingAftermath(): void {
    if (this.demonEndingCutscene.aftermathApplied) return;
    this.demonEndingCutscene.aftermathApplied = true;

    this.demonEndingState.playerTurnedStatue = true;
    this.demonEndingState.worldDestroyed = true;

    const px = this.player.x;
    const py = this.player.y;
    const fireSpots: { x: number; y: number }[] = [];

    // 1) Destroy nearby Restore Energy blocks within 260px
    for (let i = this.restoreEnergyBlocks.length - 1; i >= 0; i--) {
      const blk = this.restoreEnergyBlocks[i];
      if (Math.hypot(blk.x - px, blk.y - py) <= 260) {
        fireSpots.push({ x: blk.x, y: blk.y });
        this.spawnParticles(blk.x, blk.y - 8, '#f97316', 10, 85);
        this.restoreEnergyBlocks.splice(i, 1);
      }
    }

    // 2) Destroy up to 8 destructible outdoor objects within 190px (keep houses/chests/shrines safe)
    const destructibleTypes = new Set<string>([
      'oak_tree',
      'pine_tree',
      'berry_bush',
      'fiber_tuft',
      'wildflower',
      'mushroom',
      'rock',
      'log',
      'campfire',
      'large_bonfire',
      'torch',
      'wooden_fence',
      'wooden_wall',
      'defensive_spikes',
      'bench',
      'lamp',
      'signpost',
    ]);
    let destroyedCount = 0;
    const toDestroy: WorldObject[] = [];
    for (let i = 0; i < this.world.objects.length && toDestroy.length < 8; i++) {
      const obj = this.world.objects[i];
      if (!destructibleTypes.has(obj.type)) continue;
      const ox = (obj.tx + 0.5) * TILE_SIZE;
      const oy = (obj.ty + 0.5) * TILE_SIZE;
      if (Math.hypot(ox - px, oy - py) <= 190) {
        toDestroy.push(obj);
      }
    }
    for (let i = 0; i < toDestroy.length; i++) {
      const obj = toDestroy[i];
      const ox = (obj.tx + 0.5) * TILE_SIZE;
      const oy = (obj.ty + 0.5) * TILE_SIZE;
      this.destroyObject(obj);
      fireSpots.push({ x: ox, y: oy });
      destroyedCount++;
    }
    if (destroyedCount > 0) this.minimapDirty = true;

    // 3) Mark up to 10 nearby villagers as fallen and clear locks/references
    let affectedNpcs = 0;
    for (let i = this.village.villagers.length - 1; i >= 0 && affectedNpcs < 10; i--) {
      const v = this.village.villagers[i];
      if (Math.hypot(v.x - px, v.y - py) <= 230) {
        this.recordNpcDeath(v, 'Tewas akibat penghakiman 5 Dewa Cahaya');
        this.abductedVillagerIds.delete(v.id);
        this.royalGreetingNpcCooldowns.delete(v.id);
        if (this.activeWorldNpcId === v.id) this.activeWorldNpcId = null;
        this.spawnParticles(v.x, v.y - 10, '#6b7280', 8, 60);
        this.village.villagers.splice(i, 1);
        affectedNpcs++;
      }
    }

    // 4) Clear up to 10 nearby monsters cleanly
    let clearedMonsters = 0;
    for (let i = this.monsters.length - 1; i >= 0 && clearedMonsters < 10; i--) {
      const m = this.monsters[i];
      if (Math.hypot(m.x - px, m.y - py) <= 250) {
        this.spawnParticles(m.x, m.y - 10, '#facc15', 8, 70);
        this.monsters.splice(i, 1);
        clearedMonsters++;
      }
    }

    this.royalGuardTarget = null;
    this.royalGuardTargetTimer = 0;
    this.slaveBodyguardTarget = null;
    this.slaveBodyguardTargetTimer = 0;
    this.playerMagicBolts = [];
    this.populateAftermathFires(px, py, fireSpots);
    this.spawnParticles(px, py - 12, '#9ca3af', 28, 90);
    sound.playBreak();

    this.civilization.demonEndingState = { ...this.demonEndingState };
    this.hudSlowCacheDirty = true;
  }

  private updateDemonEndingCutscene(dt: number): void {
    const cs = this.demonEndingCutscene;
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    this.player.vx = 0;
    this.player.vy = 0;
    cs.phaseTimer += clampedDt;
    this.demonEndingState.godsDescentTimer = Math.max(
      0,
      this.demonEndingState.godsDescentTimer - clampedDt
    );

    if (cs.phase === 'gods_descending') {
      const p = Math.min(1, cs.phaseTimer / 1.8);
      this.shakeTimer = Math.max(this.shakeTimer, 0.25);
      this.shakeStrength = Math.max(this.shakeStrength, 4.5 + p * 4.0);
      if (cs.phaseTimer >= 1.8) {
        cs.phase = 'ghost_execution';
        cs.phaseTimer = 0;
        cs.boltAccum = 0;
        this.demonEndingState.endingSequenceState = 'ghost_execution';
        this.civilization.demonEndingState = { ...this.demonEndingState };
        sound.playThunder();
        this.emitHud();
      }
      return;
    }

    if (cs.phase === 'ghost_execution') {
      if (this.ghostDemon && this.ghostDemon.active) {
        cs.targetX = this.ghostDemon.x;
        cs.targetY = this.ghostDemon.y;
        this.ghostDemon.smokeTimer = 0.6;
        this.ghostDemon.attacking = true;
      }
      cs.boltAccum += clampedDt;
      this.shakeTimer = Math.max(this.shakeTimer, 0.3);
      this.shakeStrength = Math.max(this.shakeStrength, 9.5);
      if (cs.boltAccum >= 0.22) {
        cs.boltAccum = 0;
        const colors = ['#fde047', '#38bdf8', '#c084fc', '#4ade80', '#fb7185'];
        const pick = colors[Math.floor(Math.random() * colors.length)];
        this.fiveGodLightningBolts.push({
          x: cs.targetX + (Math.random() - 0.5) * 28,
          y: cs.targetY,
          life: 0.32,
          maxLife: 0.32,
          color: pick,
        });
        this.spawnParticles(cs.targetX, cs.targetY - 14, pick, 8, 95);
        this.spawnParticles(cs.targetX, cs.targetY - 14, '#18181b', 5, 65);
      }
      if (cs.phaseTimer >= 1.25) {
        this.shatterGhostDemonForCutscene();
        cs.phase = 'white_flash';
        cs.phaseTimer = 0;
        cs.flashAlpha = 0;
        this.demonEndingState.endingSequenceState = 'white_flash';
        this.civilization.demonEndingState = { ...this.demonEndingState };
        this.shakeTimer = 1.0;
        this.shakeStrength = 13;
        sound.playThunder();
        this.emitHud();
      }
      return;
    }

    if (cs.phase === 'white_flash') {
      const t = cs.phaseTimer;
      if (t < 0.16) {
        cs.flashAlpha = Math.min(1, t / 0.16);
      } else if (t < 0.42) {
        cs.flashAlpha = 1;
        if (t >= 0.22) this.applyDemonEndingAftermath();
      } else {
        cs.flashAlpha = Math.max(0, 1 - (t - 0.42) / 0.48);
      }
      if (t >= 0.9) {
        cs.flashAlpha = 0;
        this.applyDemonEndingAftermath();
        cs.phase = 'aftermath';
        cs.phaseTimer = 0;
        this.demonEndingState.endingSequenceState = 'aftermath';
        this.civilization.demonEndingState = { ...this.demonEndingState };
        this.emitHud();
      }
      return;
    }

    if (cs.phase === 'aftermath') {
      this.shakeTimer = Math.max(this.shakeTimer, 0.18);
      this.shakeStrength = Math.max(this.shakeStrength, 3.2);
      if (cs.fires.length > 0 && Math.random() < clampedDt * 6) {
        const f = cs.fires[Math.floor(Math.random() * cs.fires.length)];
        this.spawnParticles(f.x, f.y - 10, '#fb923c', 1, 28);
      }
      if (cs.phaseTimer >= 2.2) {
        cs.phase = 'ending_dialog';
        cs.phaseTimer = 0;
        this.demonEndingState.endingSequenceState = 'ending_dialog';
        this.demonEndingState.godsDescentTimer = 0;
        this.civilization.demonEndingState = { ...this.demonEndingState };
        this.showBanner('boss', '5 DEWA CAHAYA TURUN!', 'kami sudah mencari mu dan kamu adalah masalahnya');
        void this.saveGame();
        this.emitHud();
      }
      return;
    }
  }

  public skipDemonEndingCutscene(): void {
    if (!this.demonEndingState.endingActive) return;
    const phase = this.demonEndingCutscene.phase;
    if (phase === 'idle' || phase === 'ending_dialog') return;
    this.shatterGhostDemonForCutscene();
    this.applyDemonEndingAftermath();
    this.demonEndingCutscene.flashAlpha = 0;
    this.demonEndingCutscene.phase = 'ending_dialog';
    this.demonEndingCutscene.phaseTimer = 0;
    this.demonEndingState.endingSequenceState = 'ending_dialog';
    this.demonEndingState.godsDescentTimer = 0;
    this.civilization.demonEndingState = { ...this.demonEndingState };
    this.showBanner('boss', '5 DEWA CAHAYA TURUN!', 'kami sudah mencari mu dan kamu adalah masalahnya');
    void this.saveGame();
    this.emitHud();
  }

  public rebirthFromDemonEnding(): void {
    this.demonEndingState = createInitialDemonEndingState();
    this.demonRealmState = createInitialDemonRealmState();
    this.ogreVillageState.cauldronCutscene = { active: false, timer: 0, ended: false };
    resetCauldronCutsceneParticles();
    this.resetDemonEndingCutscene();
    this.resetDemonAbductionCutscene();
    this.demonGodContractState.fiveGodsDuelState = 'idle';
    this.demonGodContractState.demonDuelImmortal = false;
    this.demonGodContractState.globalFearActive = false;
    this.demonGodContractState.fiveGodsDefeatedDay = null;
    this.demonGodContractState.worldOutcastCurse = false;
    this.demonGodContractState.contractKillCount = 0;
    this.demonGodContractState.bossActive = false;
    this.resetContractDuelState();
    this.syncContractStateToSave();
    this.civilization.demonEndingState = { ...this.demonEndingState };
    this.ghostDemon = null;
    this.ghostDemonId = null;
    this.civilization.ghostDemonId = null;
    this.elderDead = false;
    if (this.civilization.fiveGods) {
      resetFiveGodsAfterCentury(this.civilization.fiveGods);
    }
    const homeX = (this.village.centerTx + 0.5) * TILE_SIZE;
    const homeY = (this.village.centerTy + 0.5) * TILE_SIZE;
    const safe = this.findSafeTeleportSpot(homeX, homeY);
    this.activeInteriorId = null;
    this.player.x = safe.x;
    this.player.y = safe.y;
    this.player.hp = this.player.maxHp;
    this.player.stamina = this.player.maxStamina;
    this.player.mana = this.player.maxMana;
    this.player.vx = 0;
    this.player.vy = 0;
    this.syncPlayerPrevPos();
    this.centerCameraImmediate();
    sound.playAchievement();
    this.spawnParticles(safe.x, safe.y - 12, '#fef08a', 26, 95);
    this.showBanner('rare', 'KELAHIRAN KEMBALI!', 'Kutukan terangkat dan Elaria pulih kembali.');
    this.hudSlowCacheDirty = true;
    void this.saveGame();
    this.emitHud();
  }

  public resetCycleFromDemonEnding(): void {
    this.demonEndingState = createInitialDemonEndingState();
    this.demonRealmState = createInitialDemonRealmState();
    this.ogreVillageState = createInitialOgreVillageState(this.world.width, this.world.height);
    this.ogreUnits = spawnOgreUnits(this.ogreVillageState);
    resetCauldronCutsceneParticles();
    this.elderDead = false;
    this.resetDemonEndingCutscene();
    this.resetDemonAbductionCutscene();
    this.resetContractDuelState();
    this.ghostDemon = null;
    this.ghostDemonId = null;
    this.restoreEnergyBlocks = [];
    this.startNewGame();
  }

  // --- Dunia Iblis & Desa Ogre Systems ---
  public skipDemonConsumeCutscene(): void {
    if (this.demonRealmState.phase !== 'consumed_by_smoke') return;
    this.demonRealmState.phase = 'demon_ending';
    this.demonRealmState.consumeTimer = 3.2;
    void this.saveGame();
    this.emitHud();
  }

  public returnFromDemonRealm(): boolean {
    if (!this.demonRealmState.active || !this.demonRealmState.portalReady) return false;
    const rx = this.demonRealmState.returnX || this.world.spawnX;
    const ry = this.demonRealmState.returnY || this.world.spawnY;
    const safe = this.findSafeTeleportSpot(rx, ry);
    this.demonRealmState = createInitialDemonRealmState();
    this.demonGodContractState.bossActive = false;
    this.player.x = safe.x;
    this.player.y = safe.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.syncPlayerPrevPos();
    this.centerCameraImmediate();
    sound.playAchievement();
    this.spawnParticles(safe.x, safe.y - 12, '#38bdf8', 24, 92);
    this.showBanner('rare', 'KEMBALI KE DUNIA ASAL!', 'Kamu selamat keluar dari Dunia Iblis.');
    this.hudSlowCacheDirty = true;
    void this.saveGame();
    this.emitHud();
    return true;
  }

  private computeLiveEmpireDefense(): number {
    const locs = this.ecosystem.empire?.locations ?? [];
    if (locs.length > 0) {
      const garrisonSum = locs.reduce((acc, l) => acc + (l.garrison ?? 0), 0);
      return Math.max(OGRE_TARGET_DEFENSE['Kekaisaran Pusat'], Math.round(720 + garrisonSum * 6));
    }
    return OGRE_TARGET_DEFENSE['Kekaisaran Pusat'];
  }

  private resolveTargetDefense(targetName: string): number {
    if (targetName === 'Kekaisaran Pusat') return this.computeLiveEmpireDefense();
    return OGRE_TARGET_DEFENSE[targetName] ?? 480;
  }

  private damageOgreUnit(og: OgreUnit, dmg: number): void {
    if (!og.alive) return;
    og.hp = Math.max(0, og.hp - dmg);
    this.spawnFloatingText(og.x, og.y - 36, `-${dmg}`, '#fdba74');
    this.spawnParticles(og.x, og.y - 12, '#dc2626', 10, 62);
    sound.playBreak();
    if (og.hp <= 0) {
      og.alive = false;
      this.journal.totalSlain += 1;
      this.addItem('human_flesh', og.role === 'king' ? 3 : 1, false);
      const ov = this.ogreVillageState;
      const v = ov.villages?.find((x) => x.id === og.villageId) ?? getSelectedOgreVillage(ov);
      if (og.role === 'king') {
        if (v) v.kingAlive = false;
        syncOgreLegacyFields(ov);
        this.addItem('ogre_warhorn', 1, false);
        this.player.coins += 320;
        sound.playAchievement();
        this.spawnParticles(og.x, og.y - 14, '#facc15', 30, 110);
        this.showBanner(
          'boss',
          `${og.name.toUpperCase()} TUMBANG!`,
          `Kamu kini dapat mengklaim Takhta ${v?.name ?? 'Desa Ogre'} (+Terompet Perang Ogre & 320g)!`
        );
      } else {
        if (v && v.regularTroops > 0) v.regularTroops -= 1;
        this.showToast(`${og.name} tumbang (+Daging Manusia).`);
      }
      this.hudSlowCacheDirty = true;
      void this.saveGame();
      this.emitHud();
    }
  }

  private updateOgreVillageAi(dt: number): void {
    if (this.demonRealmState.active || this.activeInteriorId) return;
    this.ogreAiAccum += dt;
    if (this.ogreAiAccum < 0.15) return;
    const stepDt = this.ogreAiAccum;
    this.ogreAiAccum = 0;

    const ov = this.ogreVillageState;
    ov.empireDefensePower = this.computeLiveEmpireDefense();

    // Active rivalry war between two Ogre villages
    if (ov.activeRivalryWar) {
      const rw = ov.activeRivalryWar;
      const att = ov.villages?.find((x) => x.id === rw.attackerId);
      const def = ov.villages?.find((x) => x.id === rw.defenderId);
      if (!att || !def || att.defeated || def.defeated) {
        ov.activeRivalryWar = null;
      } else {
        rw.progress = Math.min(100, rw.progress + stepDt * 8.5);
        if (rw.progress >= 100) {
          const attPow = computeOgreVillagePower(att);
          const defPow = computeOgreVillagePower(def) * 1.05;
          if (attPow >= defPow) {
            att.warWins += 1;
            att.morale = Math.min(100, att.morale + 12);
            att.fleshStock += 4;
            att.regularTroops = Math.max(1, att.regularTroops - 2);
            def.regularTroops = Math.max(0, Math.floor(def.regularTroops * 0.45));
            def.trainedTroops = Math.max(0, Math.floor(def.trainedTroops * 0.5));
            def.morale = Math.max(15, def.morale - 22);
            if (def.regularTroops + def.trainedTroops <= 2 && !def.playerIsKing) {
              def.defeated = true;
              ov.lastWarResult = `${att.name} MENGHANCURKAN ${def.name} dalam perang rivalitas!`;
            } else {
              ov.lastWarResult = `${att.name} menang atas ${def.name}! (+4 daging, moral naik)`;
            }
            if (att.playerIsKing || att.coalitionActive) {
              this.player.coins += 180;
              sound.playAchievement();
            }
            this.showBanner('rare', 'PERANG RIVAL OGRE USAI!', ov.lastWarResult);
          } else {
            def.warWins += 1;
            def.morale = Math.min(100, def.morale + 10);
            att.regularTroops = Math.max(2, Math.floor(att.regularTroops * 0.65));
            att.trainedTroops = Math.max(0, Math.floor(att.trainedTroops * 0.75));
            att.morale = Math.max(20, att.morale - 15);
            ov.lastWarResult = `${def.name} berhasil memukul mundur serbuan ${att.name}!`;
            this.showToast(ov.lastWarResult);
          }
          ov.activeRivalryWar = null;
          this.ogreUnits = spawnOgreUnits(ov);
          void this.saveGame();
          this.emitHud();
        }
      }
    } else if (ov.villages && ov.villages.length >= 2) {
      // Autonomous AI rivalry skirmishes between hostile rival Ogre villages
      this.ogreRivalryCooldown -= stepDt;
      if (this.ogreRivalryCooldown <= 0) {
        this.ogreRivalryCooldown = 55;
        const alive = ov.villages.filter((v) => !v.defeated && !v.playerIsKing);
        if (alive.length >= 2) {
          const a = alive[Math.floor(Math.random() * alive.length)];
          const others = alive.filter((b) => b.id !== a.id);
          const b = others[Math.floor(Math.random() * others.length)];
          ov.activeRivalryWar = { attackerId: a.id, defenderId: b.id, progress: 0 };
          this.showToast(`Perang rival meletus: ${a.name} menyerbu ${b.name}!`);
        }
      }
    }

    // Active Empire war march progression with realistic military balancing
    if (ov.warActive && ov.warTarget) {
      ov.warProgress = Math.min(100, ov.warProgress + stepDt * 8.5);
      if (ov.warProgress >= 100) {
        const target = ov.warTarget;
        const playerPow = computeTotalPlayerOgrePower(ov);
        const enemyDef = this.resolveTargetDefense(target);
        ov.warActive = false;
        ov.warTarget = null;
        ov.warProgress = 0;

        if (playerPow >= enemyDef) {
          if (!ov.conqueredTerritories.includes(target)) {
            ov.conqueredTerritories.push(target);
          }
          const sel = getSelectedOgreVillage(ov);
          if (sel) {
            sel.warWins += 1;
            sel.morale = Math.min(100, sel.morale + 15);
            sel.fleshStock += 5;
            sel.regularTroops = Math.max(2, Math.floor(sel.regularTroops * 0.85));
            sel.trainedTroops = Math.max(1, Math.floor(sel.trainedTroops * 0.9));
          }
          this.player.coins += 360;
          syncOgreLegacyFields(ov);
          ov.lastWarResult = `MENANG! Pasukan Ogre Terlatih (${playerPow}) menaklukkan ${target} (${enemyDef})! (+360g)`;
          sound.playAchievement();
          this.showBanner('boss', `WILAYAH DITAKLUKKAN: ${target}!`, ov.lastWarResult);
        } else {
          // Realistic defeat when invading Empire without Barracks & trained armies!
          for (const v of ov.villages ?? []) {
            if (v.playerIsKing || v.coalitionActive) {
              v.regularTroops = Math.max(2, Math.floor(v.regularTroops * 0.5));
              v.trainedTroops = Math.max(0, Math.floor(v.trainedTroops * 0.6));
              v.morale = Math.max(20, v.morale - 18);
            }
          }
          syncOgreLegacyFields(ov);
          ov.lastWarResult = `KALAH! Pasukan Ogre (${playerPow}) tidak sanggup menembus pertahanan ${target} (${enemyDef}). Bangun Barak & latih Tentara Ogre Terlatih!`;
          sound.playBreak();
          this.showBanner('boss', `SERBUAN KE ${target} GAGAL!`, 'Militer Kekaisaran jauh lebih kuat! Bangun Barak & latih pasukan dulu.');
        }
        this.ogreUnits = spawnOgreUnits(ov);
        void this.saveGame();
        this.emitHud();
      }
    }

    if (this.demonGodContractState.globalFearActive) return;

    const px = this.player.x;
    const py = this.player.y;
    const villages = ov.villages ?? [];

    // Rival Ogre unit skirmishing & hostile aggression toward player
    for (let i = 0; i < this.ogreUnits.length; i++) {
      const og = this.ogreUnits[i];
      if (!og.alive) continue;
      if (og.attackCd > 0) og.attackCd -= stepDt;
      const vEntry = villages.find((v) => v.id === og.villageId);
      const playerFriendly = vEntry
        ? vEntry.coalitionActive || vEntry.playerIsKing
        : ov.coalitionActive || ov.playerIsKing;

      const dist = Math.hypot(px - og.x, py - og.y);
      if (!playerFriendly && dist < 210) {
        const dx = px - og.x;
        const dy = py - og.y;
        og.facing = dx < 0 ? -1 : 1;
        if (dist > 34) {
          og.x += (dx / dist) * (og.role === 'king' ? 74 : og.trained ? 68 : 60) * stepDt;
          og.y += (dy / dist) * (og.role === 'king' ? 74 : og.trained ? 68 : 60) * stepDt;
        } else if (og.attackCd <= 0) {
          og.attackCd = 1.45;
          this.applyDamageToPlayer(og.atk, {
            label: og.name,
            color: '#f97316',
            source: 'ogre',
          });
          if (this.player.hp <= 0) {
            this.handleFaint('ogre');
            return;
          }
        }
      } else {
        // Gentle patrol around home coordinate
        const hdx = og.homeX - og.x;
        const hdy = og.homeY - og.y;
        const hdist = Math.hypot(hdx, hdy);
        if (hdist > 10) {
          og.x += (hdx / hdist) * 34 * stepDt;
          og.y += (hdy / hdist) * 34 * stepDt;
          og.facing = hdx < 0 ? -1 : 1;
        }
      }
    }
  }

  public selectOgreVillage(villageId: string): void {
    const ov = this.ogreVillageState;
    if (!ov.villages?.some((v) => v.id === villageId)) return;
    ov.selectedVillageId = villageId;
    syncOgreLegacyFields(ov);
    sound.playClick();
    this.emitHud();
  }

  public visitOgreVillage(villageId?: string): void {
    if (this.demonRealmState.active) return;
    const ov = this.ogreVillageState;
    if (villageId && ov.villages?.some((v) => v.id === villageId)) {
      ov.selectedVillageId = villageId;
      syncOgreLegacyFields(ov);
    }
    const v = getSelectedOgreVillage(ov);
    const tx = v ? v.x : ov.x;
    const ty = v ? v.y : ov.y;
    this.activeInteriorId = null;
    const dest = this.findSafeTeleportSpot(tx, ty + 110);
    this.player.x = dest.x;
    this.player.y = dest.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.syncPlayerPrevPos();
    this.centerCameraImmediate();
    sound.playClick();
    this.showToast(`Kamu tiba di wilayah ${v?.name ?? 'Desa Ogre'}!`);
    this.emitHud();
  }

  public joinOgreCoalition(villageId?: string): boolean {
    const ov = this.ogreVillageState;
    if (villageId) ov.selectedVillageId = villageId;
    const v = getSelectedOgreVillage(ov);
    if (!v || v.defeated) return false;
    if (v.coalitionActive) return true;
    const cost = 150;
    if (this.player.coins < cost) {
      this.showToast(`Butuh ${cost}g untuk perjanjian koalisi dengan ${v.name}.`);
      return false;
    }
    this.player.coins -= cost;
    v.coalitionActive = true;
    syncOgreLegacyFields(ov);
    this.village.reputation = Math.max(-100, this.village.reputation - 20);
    sound.playAchievement();
    this.showBanner('rare', `KOALISI ${v.name.toUpperCase()}!`, 'Suku Ogre ini kini menjadi sekutumu dan siap dilatih/berdagang.');
    void this.saveGame();
    this.emitHud();
    return true;
  }

  public attackOgreKing(villageId?: string): boolean {
    const ov = this.ogreVillageState;
    if (villageId) ov.selectedVillageId = villageId;
    const v = getSelectedOgreVillage(ov);
    const king = this.ogreUnits.find((u) => u.role === 'king' && u.alive && (!v || u.villageId === v.id));
    if (!king) {
      this.showToast('Raja Ogre desa ini sudah tumbang!');
      return false;
    }
    if (v) v.coalitionActive = false;
    syncOgreLegacyFields(ov);
    const dest = this.findSafeTeleportSpot(king.x, king.y + 42);
    this.activeInteriorId = null;
    this.player.x = dest.x;
    this.player.y = dest.y;
    this.syncPlayerPrevPos();
    this.centerCameraImmediate();
    this.showBanner('boss', `DUEL ${king.name.toUpperCase()}!`, `Kalahkan ${king.name} untuk merebut takhta ${v?.name ?? 'Desa Ogre'}!`);
    this.emitHud();
    return true;
  }

  public claimOgreThrone(villageId?: string): boolean {
    const ov = this.ogreVillageState;
    if (villageId) ov.selectedVillageId = villageId;
    const v = getSelectedOgreVillage(ov);
    if (!v) return false;
    if (v.kingAlive) {
      this.showToast(`Kalahkan ${v.chiefName} terlebih dahulu!`);
      return false;
    }
    v.playerIsKing = true;
    v.coalitionActive = true;
    syncOgreLegacyFields(ov);
    sound.playAchievement();
    this.showBanner('boss', `RAJA ${v.name.toUpperCase()}!`, `Seluruh pasukan ${v.name} tunduk di bawah perintahmu!`);
    void this.saveGame();
    this.emitHud();
    return true;
  }

  public buildOgreBarracks(villageId?: string): boolean {
    const ov = this.ogreVillageState;
    if (villageId) ov.selectedVillageId = villageId;
    const v = getSelectedOgreVillage(ov);
    if (!v || v.defeated) return false;
    if (!v.coalitionActive && !v.playerIsKing) {
      this.showToast('Bentuk koalisi atau rebut takhta desa ini dulu!');
      return false;
    }
    if (v.barracksBuilt) {
      this.showToast(`Barak & Arena Latihan di ${v.name} sudah berdiri.`);
      return false;
    }
    const goldCost = 220;
    const woodCost = 12;
    const stoneCost = 8;
    if (this.player.coins < goldCost || this.countItem('wood') < woodCost || this.countItem('stone') < stoneCost) {
      this.showToast(`Butuh ${goldCost}g, ${woodCost} Wood, dan ${stoneCost} Stone untuk membangun Barak Ogre.`);
      return false;
    }
    this.player.coins -= goldCost;
    this.consumeItem('wood', woodCost);
    this.consumeItem('stone', stoneCost);
    v.barracksBuilt = true;
    v.trainingLevel = Math.max(1, v.trainingLevel);
    v.morale = Math.min(100, v.morale + 10);
    sound.playBuildHammer();
    this.showBanner('rare', 'BARAK OGRE BERDIRI!', `Arena Latihan di ${v.name} siap melatih Tentara Ogre Terlatih!`);
    void this.saveGame();
    this.emitHud();
    return true;
  }

  public recruitOgreTroops(villageId?: string): boolean {
    const ov = this.ogreVillageState;
    if (villageId) ov.selectedVillageId = villageId;
    const v = getSelectedOgreVillage(ov);
    if (!v || v.defeated) return false;
    if (!v.coalitionActive && !v.playerIsKing) {
      this.showToast('Bentuk koalisi atau jadilah Raja Ogre desa ini dulu!');
      return false;
    }
    const goldCost = 120;
    if (this.player.coins < goldCost) {
      this.showToast(`Butuh ${goldCost}g untuk merekrut 4 Ogre Baru.`);
      return false;
    }
    this.player.coins -= goldCost;
    v.regularTroops += 4;
    v.morale = Math.min(100, v.morale + 4);
    this.ogreUnits = spawnOgreUnits(ov);
    sound.playCoin();
    this.showToast(`Berhasil merekrut +4 Ogre baru di ${v.name}!`);
    void this.saveGame();
    this.emitHud();
    return true;
  }

  public trainOgreTroops(villageId?: string): boolean {
    const ov = this.ogreVillageState;
    if (villageId) ov.selectedVillageId = villageId;
    const v = getSelectedOgreVillage(ov);
    if (!v || v.defeated) return false;
    if (!v.barracksBuilt) {
      this.showToast('Bangun Barak/Arena Latihan Ogre terlebih dahulu!');
      return false;
    }
    if (v.regularTroops < 3) {
      this.showToast('Butuh minimal 3 Ogre biasa untuk dilatih menjadi Tentara Ogre Terlatih!');
      return false;
    }
    const goldCost = 160;
    if (this.player.coins < goldCost) {
      this.showToast(`Butuh ${goldCost}g untuk sesi pelatihan intensif.`);
      return false;
    }
    this.player.coins -= goldCost;
    v.regularTroops -= 3;
    v.trainedTroops += 3;
    v.trainingLevel = Math.min(5, v.trainingLevel + 1);
    v.morale = Math.min(100, v.morale + 10);
    this.ogreUnits = spawnOgreUnits(ov);
    sound.playAchievement();
    this.showToast(`3 Ogre lulus menjadi Tentara Ogre Terlatih! (Lv.${v.trainingLevel})`);
    void this.saveGame();
    this.emitHud();
    return true;
  }

  public launchOgreRivalryWar(attackerId: string, defenderId: string): boolean {
    const ov = this.ogreVillageState;
    if (ov.activeRivalryWar) {
      this.showToast('Perang rival antar-desa Ogre sedang berlangsung!');
      return false;
    }
    const att = ov.villages?.find((x) => x.id === attackerId);
    const def = ov.villages?.find((x) => x.id === defenderId);
    if (!att || !def || att.id === def.id || att.defeated || def.defeated) return false;
    if (!att.playerIsKing && !att.coalitionActive) {
      this.showToast('Kamu harus berkoalisi atau menjadi Raja dari desa penyerang!');
      return false;
    }
    ov.activeRivalryWar = { attackerId, defenderId, progress: 0 };
    sound.playThunder();
    this.showBanner('boss', 'PERANG RIVAL OGRE!', `${att.name} menyerbu rivalnya ${def.name}!`);
    void this.saveGame();
    this.emitHud();
    return true;
  }

  public launchOgreWar(targetName: string): boolean {
    const ov = this.ogreVillageState;
    const anyKing = ov.playerIsKing || Boolean(ov.villages?.some((v) => v.playerIsKing));
    if (!anyKing) {
      this.showToast('Klaim Takhta Raja Ogre dulu untuk memimpin pasukan!');
      return false;
    }
    if (ov.warActive) {
      this.showToast(`Pasukan Ogre sedang menyerbu ${ov.warTarget}!`);
      return false;
    }
    if (!(OGRE_WAR_TARGETS as readonly string[]).includes(targetName)) return false;
    ov.warActive = true;
    ov.warTarget = targetName;
    ov.warProgress = 0;
    const pow = computeTotalPlayerOgrePower(ov);
    const def = this.resolveTargetDefense(targetName);
    sound.playThunder();
    this.showBanner(
      'boss',
      'PENYERBUAN OGRE DIMULAI!',
      `Kekuatan Ogre (${pow}) vs ${targetName} (${def})!`
    );
    void this.saveGame();
    this.emitHud();
    return true;
  }

  public buyOgreItem(itemId: ItemId, price: number): boolean {
    if (this.demonGodContractState.globalFearActive) {
      this.showToast('Suku Ogre terlalu takut untuk berdagang saat ini.');
      return false;
    }
    const sel = getSelectedOgreVillage(this.ogreVillageState);
    if (sel ? !sel.coalitionActive && !sel.playerIsKing : !this.ogreVillageState.coalitionActive && !this.ogreVillageState.playerIsKing) {
      this.showToast('Bentuk koalisi atau jadilah Raja Ogre terlebih dahulu.');
      return false;
    }
    if (this.player.coins < price) {
      this.showToast(`Gold tidak cukup (butuh ${price}g).`);
      return false;
    }
    const added = this.addItem(itemId, 1, false);
    if (added <= 0) {
      this.showToast('Inventory penuh!');
      return false;
    }
    this.player.coins -= price;
    sound.playCoin();
    this.showToast(`Membeli ${ITEMS[itemId].name} di Desa Ogre (-${price}g).`);
    void this.saveGame();
    this.emitHud();
    return true;
  }

  public sellHumanFlesh(): boolean {
    const count = this.countItem('human_flesh');
    if (count <= 0) {
      this.showToast('Kamu tidak membawa Daging Manusia.');
      return false;
    }
    this.consumeItem('human_flesh', 1);
    const sel = getSelectedOgreVillage(this.ogreVillageState);
    if (sel) sel.fleshStock += 1;
    syncOgreLegacyFields(this.ogreVillageState);
    this.player.coins += 85;
    sound.playCoin();
    this.showToast('Menjual 1 Daging Manusia ke Desa Ogre (+85g).');
    void this.saveGame();
    this.emitHud();
    return true;
  }

  public skipCauldronCutscene(): void {
    if (!this.ogreVillageState.cauldronCutscene.active) return;
    this.ogreVillageState.cauldronCutscene.timer = CAULDRON_CUTSCENE_DURATION;
    this.ogreVillageState.cauldronCutscene.ended = true;
    resetCauldronCutsceneParticles();
    void this.saveGame();
    this.emitHud();
  }

  public respawnFromCauldron(): void {
    this.ogreVillageState.cauldronCutscene = { active: false, timer: 0, ended: false };
    resetCauldronCutsceneParticles();
    const safe = this.findSafeTeleportSpot(this.world.spawnX, this.world.spawnY);
    this.activeInteriorId = null;
    this.player.x = safe.x;
    this.player.y = safe.y;
    this.player.hp = Math.round(this.player.maxHp * 0.7);
    this.player.stamina = this.player.maxStamina;
    this.player.vx = 0;
    this.player.vy = 0;
    this.syncPlayerPrevPos();
    this.centerCameraImmediate();
    sound.playClick();
    this.showToast('Kamu berhasil bangkit kembali di perkemahan.');
    void this.saveGame();
    this.emitHud();
  }

  // ============================================================
  // Simple Enterable Bangunan Ternak (Ayam, Sapi, Domba) & Meat Sales
  // ============================================================

  private ensureStarterLivestockBarn(): void {
    // Check if any livestock_barn already exists in the world
    for (const obj of this.world.objects) {
      if (obj.type === 'livestock_barn') {
        const hid = `barn_${obj.tx}_${obj.ty}`;
        if (!this.interiors.has(hid)) {
          this.interiors.set(hid, createLivestockBarnInterior(hid, obj.tx, obj.ty));
        }
        if (!this.livestockBarns.has(hid)) {
          this.livestockBarns.set(hid, []);
        }
        return;
      }
    }
    const baseTx = this.village.centerTx + 6;
    const baseTy = this.village.centerTy + 2;
    let placedTx = -1;
    let placedTy = -1;
    for (let r = 0; r <= 12 && placedTx === -1; r++) {
      for (let dy = -r; dy <= r && placedTx === -1; dy++) {
        for (let dx = -r; dx <= r && placedTx === -1; dx++) {
          const tx = Math.max(8, Math.min(this.world.width - 8, baseTx + dx));
          const ty = Math.max(8, Math.min(this.world.height - 8, baseTy + dy));
          const idx = ty * this.world.width + tx;
          if (this.world.objectGrid[idx] !== -1) continue;
          const tile = this.world.tiles[idx];
          if (tile === TileType.DEEP_WATER || tile === TileType.WATER) continue;
          placedTx = tx;
          placedTy = ty;
        }
      }
    }
    if (placedTx === -1) return;
    const obj = placeWorldObject(this.world, 'livestock_barn', placedTx, placedTy, 0);
    if (!obj) return;
    this.objectById.set(obj.id, obj);
    this.chunks.addObject(obj);
    const key = `${placedTx},${placedTy}`;
    this.addedObjectMap.set(key, {
      type: 'livestock_barn',
      tx: placedTx,
      ty: placedTy,
      variant: 0,
      hp: obj.hp,
      isOpen: obj.isOpen,
      fuel: obj.fuel,
    });
    this.removedObjectKeys.delete(key);
    const hid = `barn_${placedTx}_${placedTy}`;
    this.interiors.set(hid, createLivestockBarnInterior(hid, placedTx, placedTy));
    // Start cozy with 1 Ayam, 1 Sapi, 1 Domba inside so the player sees it alive right away!
    this.livestockBarns.set(hid, [
      createBarnAnimal('chicken', this.day, 0),
      createBarnAnimal('cow', this.day, 0),
      createBarnAnimal('sheep', this.day, 0),
    ]);
  }

  public addBarnAnimal(species: BarnAnimalSpecies): boolean {
    if (!this.activeInteriorId) return false;
    const intr = this.interiors.get(this.activeInteriorId);
    if (!intr?.isLivestockBarn) return false;
    const list = this.livestockBarns.get(intr.id) ?? [];
    const meta = BARN_SPECIES_META[species];
    const currentCount = list.filter((a) => a.species === species).length;
    if (currentCount >= meta.maxPerBarn) {
      this.showToast(`Kandang ${meta.label} sudah penuh (${meta.maxPerBarn}/${meta.maxPerBarn})!`);
      return false;
    }
    if (this.player.coins < meta.buyPrice) {
      this.showToast(`Gold tidak cukup! Butuh ${meta.buyPrice}g untuk memasukkan ${meta.label}.`);
      return false;
    }
    this.player.coins -= meta.buyPrice;
    const animal = createBarnAnimal(species, this.day, currentCount);
    list.push(animal);
    this.livestockBarns.set(intr.id, list);
    sound.playCoin();
    this.showToast(`${meta.emoji} ${meta.label} "${animal.name}" dimasukkan ke Bangunan Ternak!`);
    void this.saveGame();
    this.emitHud();
    return true;
  }

  public buyBarnFeedFromNpc(count = 1): boolean {
    const unitPrice = BARN_FEED_META.animal_feed.buyPrice ?? 10;
    const total = unitPrice * count;
    if (this.player.coins < total) {
      this.showToast(`Gold tidak cukup! Butuh ${total}g untuk ${count}× Pakan Ternak.`);
      return false;
    }
    const added = this.addItem('animal_feed', count, false);
    if (added <= 0) {
      this.showToast('Inventory penuh!');
      return false;
    }
    this.player.coins -= total;
    sound.playCoin();
    this.showToast(`Membeli ${count}× Pakan Ternak dari NPC Peternak (-${total}g).`);
    void this.saveGame();
    this.emitHud();
    return true;
  }

  public feedBarnAnimal(animalId: string, feedItem: BarnFeedItemId): boolean {
    if (!this.activeInteriorId) return false;
    const intr = this.interiors.get(this.activeInteriorId);
    if (!intr?.isLivestockBarn) return false;
    const list = this.livestockBarns.get(intr.id) ?? [];
    const animal = list.find((a) => a.id === animalId);
    if (!animal) return false;
    if (animal.ready) {
      this.showToast(`${animal.name} sudah kenyang & siap diambil dagingnya!`);
      return false;
    }
    if (this.countItem(feedItem) <= 0) {
      this.showToast(`Tidak ada ${ITEMS[feedItem].name} di inventory!`);
      return false;
    }
    this.consumeItem(feedItem, 1);
    const power = BARN_FEED_META[feedItem].feedPower;
    animal.fed = Math.min(animal.feedsNeeded, animal.fed + power);
    if (animal.fed >= animal.feedsNeeded) animal.ready = true;
    sound.playEat();
    this.showToast(
      animal.ready
        ? `${animal.name} sudah kenyang & siap panen daging!`
        : `Memberi makan ${animal.name} dengan ${ITEMS[feedItem].name} (${animal.fed}/${animal.feedsNeeded}).`
    );
    void this.saveGame();
    this.emitHud();
    return true;
  }

  public feedAllBarnAnimals(feedItem: BarnFeedItemId): boolean {
    if (!this.activeInteriorId) return false;
    const intr = this.interiors.get(this.activeInteriorId);
    if (!intr?.isLivestockBarn) return false;
    const list = this.livestockBarns.get(intr.id) ?? [];
    let fedCount = 0;
    for (const a of list) {
      if (a.ready) continue;
      if (this.countItem(feedItem) <= 0) break;
      this.consumeItem(feedItem, 1);
      a.fed = Math.min(a.feedsNeeded, a.fed + BARN_FEED_META[feedItem].feedPower);
      if (a.fed >= a.feedsNeeded) a.ready = true;
      fedCount++;
    }
    if (fedCount === 0) {
      this.showToast(`Semua hewan sudah siap panen atau ${ITEMS[feedItem].name} habis.`);
      return false;
    }
    sound.playEat();
    this.showToast(`Memberi makan ${fedCount} hewan dengan ${ITEMS[feedItem].name}!`);
    void this.saveGame();
    this.emitHud();
    return true;
  }

  public harvestBarnAnimal(animalId: string): boolean {
    if (!this.activeInteriorId) return false;
    const intr = this.interiors.get(this.activeInteriorId);
    if (!intr?.isLivestockBarn) return false;
    const list = this.livestockBarns.get(intr.id) ?? [];
    const idx = list.findIndex((a) => a.id === animalId);
    if (idx === -1) return false;
    const animal = list[idx];
    if (!animal.ready) {
      this.showToast(`${animal.name} masih lapar! Beri pakan daun, bunga, atau pakan ternak dulu.`);
      return false;
    }
    const meta = BARN_SPECIES_META[animal.species];
    this.addItem(meta.meatItem, meta.meatCount, false);
    this.addItem(meta.bonusItem, meta.bonusCount, false);
    list.splice(idx, 1);
    this.livestockBarns.set(intr.id, list);
    sound.playAchievement();
    this.showToast(
      `Memanen ${meta.meatCount}× ${ITEMS[meta.meatItem].name} & ${meta.bonusCount}× ${ITEMS[meta.bonusItem].name}! Jual ke Ogre atau NPC Villager.`
    );
    void this.saveGame();
    this.emitHud();
    return true;
  }

  public harvestAllReadyBarnAnimals(): number {
    if (!this.activeInteriorId) return 0;
    const intr = this.interiors.get(this.activeInteriorId);
    if (!intr?.isLivestockBarn) return 0;
    const list = this.livestockBarns.get(intr.id) ?? [];
    const remaining: BarnAnimal[] = [];
    let harvested = 0;
    let totalMeat = 0;
    for (const animal of list) {
      if (!animal.ready) {
        remaining.push(animal);
        continue;
      }
      const meta = BARN_SPECIES_META[animal.species];
      this.addItem(meta.meatItem, meta.meatCount, false);
      this.addItem(meta.bonusItem, meta.bonusCount, false);
      harvested++;
      totalMeat += meta.meatCount;
    }
    if (harvested === 0) {
      this.showToast('Belum ada hewan yang siap dipanen! Beri pakan dulu.');
      return 0;
    }
    this.livestockBarns.set(intr.id, remaining);
    sound.playAchievement();
    this.showToast(`Berhasil mengumpulkan hasil dari ${harvested} hewan (+${totalMeat} daging)!`);
    void this.saveGame();
    this.emitHud();
    return harvested;
  }

  public sellMeatToOgre(itemId?: BarnMeatItemId): boolean {
    const candidates: BarnMeatItemId[] = itemId ? [itemId] : ['beef', 'mutton', 'chicken_meat', 'raw_meat'];
    for (const id of candidates) {
      if (this.countItem(id) > 0) {
        const meta = OGRE_MEAT_PRICES[id];
        this.consumeItem(id, 1);
        this.player.coins += meta.price;
        sound.playCoin();
        this.showToast(`Menjual 1× ${meta.label} ke Desa Ogre (+${meta.price}g)!`);
        void this.saveGame();
        this.emitHud();
        return true;
      }
    }
    this.showToast('Tidak ada daging (Ayam/Sapi/Domba/Mentah) di inventory!');
    return false;
  }

  public sellMeatToVillager(itemId?: BarnMeatItemId): boolean {
    const candidates: BarnMeatItemId[] = itemId ? [itemId] : ['beef', 'mutton', 'chicken_meat', 'raw_meat'];
    for (const id of candidates) {
      if (this.countItem(id) > 0) {
        const price = Math.max(8, ITEMS[id].sellPrice || 15);
        this.consumeItem(id, 1);
        this.player.coins += price;
        sound.playCoin();
        this.showToast(`Menjual 1× ${ITEMS[id].name} ke NPC Villager (+${price}g)!`);
        void this.saveGame();
        this.emitHud();
        return true;
      }
    }
    this.showToast('Tidak ada daging (Ayam/Sapi/Domba/Mentah) di inventory!');
    return false;
  }
}
