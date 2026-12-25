import type {
  CapitalEconomyState,
  CapitalShopPlot,
  CommodityCategory,
  CommodityMarketEntry,
  MerchantLeaderboardEntry,
  MerchantRankDef,
  PriceTrendStatus,
  RivalMerchant,
  VillageRouteStatus,
} from './capitalEconomy';
import type { VillageExtrasState } from './villageExtras';

export type Direction = 'down' | 'up' | 'left' | 'right';
export type Facing8 =
  | 'down'
  | 'down_right'
  | 'right'
  | 'up_right'
  | 'up'
  | 'up_left'
  | 'left'
  | 'down_left';

export type GameMode = 'TITLE' | 'PLAYING' | 'PAUSED';

export type Season = 'Spring' | 'Sakura' | 'Summer' | 'Autumn' | 'Winter';

export type WeatherType = 'clear' | 'cloudy' | 'rain' | 'storm' | 'fog' | 'snow' | 'blizzard';

export type BiomeType =
  | 'meadow'
  | 'forest'
  | 'river'
  | 'lake'
  | 'mountain'
  | 'cave'
  | 'ruins'
  | 'secret'
  | 'dense_forest'
  | 'ancient_forest'
  | 'snow_mountains'
  | 'frozen_tundra'
  | 'desert'
  | 'swamp'
  | 'volcanic'
  | 'crystal_forest'
  | 'dark_forest'
  | 'dragon_territory';

export enum TileType {
  DEEP_WATER = 0,
  WATER = 1,
  SAND = 2,
  GRASS = 3,
  MEADOW_GRASS = 4,
  FOREST_FLOOR = 5,
  DIRT = 6,
  BRIDGE = 7,
  STONE_FLOOR = 8,
  MOUNTAIN = 9,
  CAVE_FLOOR = 10,
  RUINS_FLOOR = 11,
  TILLED_SOIL = 12,
  WATERED_SOIL = 13,
  SNOW = 14,
  DESERT_SAND = 15,
  SWAMP_MUD = 16,
  VOLCANIC_ROCK = 17,
  CRYSTAL_FLOOR = 18,
  DARK_FLOOR = 19,
  DRAGON_GROUND = 20,
  LAVA = 21,
}

export type ObjectType =
  | 'oak_tree'
  | 'pine_tree'
  | 'elder_tree'
  | 'mob_tree'
  | 'spirit_tree'
  | 'rock'
  | 'ore_rock'
  | 'iron_rock'
  | 'coal_rock'
  | 'berry_bush'
  | 'herb_bush'
  | 'fiber_tuft'
  | 'wildflower'
  | 'moon_flower'
  | 'tropical_orchid'
  | 'mushroom'
  | 'log'
  | 'campfire'
  | 'large_bonfire'
  | 'torch'
  | 'shrine'
  | 'signpost'
  | 'lilypad'
  | 'reed'
  | 'treasure_chest'
  | 'chest'
  | 'workbench'
  | 'furnace'
  | 'cooking_station'
  | 'wooden_house'
  | 'stone_house'
  | 'abandoned_house'
  | 'wooden_fence'
  | 'wooden_wall'
  | 'stone_wall'
  | 'wooden_gate'
  | 'stone_gate'
  | 'watchtower'
  | 'defensive_spikes'
  | 'bench'
  | 'lamp'
  | 'ruin_pillar'
  | 'underwater_kelp'
  | 'underwater_coral'
  | 'underwater_pearl'
  | 'sunken_chest'
  | 'livestock_barn';

export type ItemCategory =
  | 'resource'
  | 'food'
  | 'seeds'
  | 'tool'
  | 'weapon'
  | 'armor'
  | 'material'
  | 'potion'
  | 'misc';

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic';

export type ToolKind = 'axe' | 'pickaxe' | 'hoe' | 'watering_can' | 'fishing_rod' | 'sword' | 'armor' | 'bow';

export type StationType = 'hand' | 'workbench' | 'furnace' | 'cooking';

export type GameStage = 'early' | 'mid' | 'late';

export type CropId =
  | 'wheat'
  | 'carrot'
  | 'potato'
  | 'tomato'
  | 'strawberry'
  | 'corn'
  | 'pumpkin'
  | 'sunflower';

export type SkillId = 'farming' | 'mining' | 'woodcutting' | 'fishing' | 'combat' | 'crafting';

export type MonsterKind =
  | 'slime'
  | 'wild_boar'
  | 'forest_wolf'
  | 'bear'
  | 'skeleton'
  | 'forest_spirit'
  | 'ruin_guardian'
  | 'wendigo'
  | 'ghoul'
  | 'shadow_beast'
  | 'banshee'
  | 'ancient_demon'
  // Ultra-rare Supernatural Entities
  | 'ancient_spirit'
  | 'shadow_wraith'
  | 'arcane_beast'
  | 'forest_guardian'
  | 'void_creature'
  | 'phantom_knight'
  | 'celestial_creature';

export type AnimalKind =
  | 'rabbit'
  | 'deer'
  | 'chicken'
  | 'wild_cow'
  | 'wild_sheep'
  | 'bird'
  | 'anaconda'
  | 'wild_snake'
  | 'crocodile'
  | 'hippo'
  | 'tiger'
  | 'boar'
  | 'heron'
  | 'frog'
  | 'fish'
  | 'crow';

export type ItemId =
  // Resources & Materials
  | 'wood'
  | 'wood_plank'
  | 'wood_stick'
  | 'stone'
  | 'fiber'
  | 'rope'
  | 'iron_ore'
  | 'iron_ingot'
  | 'coal'
  | 'crystal'
  | 'wildflower'
  | 'fertilizer'
  | 'slime_gel'
  | 'bone'
  | 'spirit_essence'
  | 'leather'
  | 'raw_meat'
  // Food & Potions
  | 'berry'
  | 'apple'
  | 'mushroom'
  | 'raw_fish'
  | 'rare_fish'
  | 'swamp_crab'
  | 'cooked_fish'
  | 'cooked_meat'
  | 'berry_juice'
  | 'vegetable_soup'
  | 'tonic'
  | 'healing_potion'
  | 'curse_ward_elixir'
  | 'shadow_veil_potion'
  | 'witch_brew_tonic'
  | 'frostbane_vial'
  | 'elder_mending_draught'
  | 'amethyst_mana_flask'
  | 'corn_bread'
  // Crops
  | 'wheat'
  | 'carrot'
  | 'potato'
  | 'tomato'
  | 'strawberry'
  | 'corn'
  | 'pumpkin'
  | 'sunflower'
  // Seeds
  | 'wheat_seed'
  | 'carrot_seed'
  | 'potato_seed'
  | 'tomato_seed'
  | 'strawberry_seed'
  | 'corn_seed'
  | 'pumpkin_seed'
  | 'sunflower_seed'
  // Tools & Weapons
  | 'wooden_axe'
  | 'stone_axe'
  | 'wooden_pickaxe'
  | 'stone_pickaxe'
  | 'wooden_hoe'
  | 'watering_can'
  | 'fishing_rod'
  | 'wooden_sword'
  | 'stone_sword'
  | 'crystal_blade'
  // Placeables, Defenses & Buildings
  | 'campfire_kit'
  | 'large_bonfire_kit'
  | 'torch_kit'
  | 'chest_kit'
  | 'workbench_kit'
  | 'furnace_kit'
  | 'cooking_kit'
  | 'wooden_house_kit'
  | 'stone_house_kit'
  | 'wooden_fence_kit'
  | 'wooden_wall_kit'
  | 'stone_wall_kit'
  | 'wooden_gate_kit'
  | 'stone_gate_kit'
  | 'watchtower_kit'
  | 'defensive_spikes_kit'
  | 'bench_kit'
  | 'stone_path'
  | 'lamp_kit'
  | 'farm_plot_kit'
  // Water, Armor, Stalker & Boss Items
  | 'kelp'
  | 'coral'
  | 'pearl'
  | 'shell'
  | 'sunken_wood'
  | 'sea_soup'
  | 'rowboat_kit'
  | 'leather_armor'
  | 'iron_armor'
  | 'crystal_armor'
  | 'shadow_charm'
  | 'shadow_relic'
  | 'ancient_relic'
  | 'guardian_core'
  // Furniture, Beds & Social Items
  | 'bed_simple_kit'
  | 'bed_comfortable_kit'
  | 'bed_luxury_kit'
  | 'table_kit'
  | 'chair_kit'
  | 'bookshelf_kit'
  | 'rug_kit'
  | 'decoration_kit'
  | 'wedding_ring'
  // Dragon Hunting Rewards & Legendary Gear
  | 'dragon_scale'
  | 'dragon_bone'
  | 'dragon_claw'
  | 'dragon_heart'
  | 'dragon_blade'
  | 'dragon_armor'
  | 'dragon_egg'
  | 'dragon_elixir'
  | 'crimson_dragon_scale'
  | 'ember_heart'
  | 'frost_preserver_crystal'
  | 'ancient_jade'
  | 'fertile_sap'
  | 'thunder_core'
  // Black Market & Smuggled Goods
  | 'shadow_dagger'
  | 'crimson_armor'
  | 'forbidden_tome'
  | 'stolen_chalice'
  | 'black_lotus_elixir'
  | 'secret_intel_scroll'
  | 'dungeon_map'
  | 'shadow_fang'
  | 'smuggled_spice'
  | 'smuggled_silk'
  // Regional Economy Commodities
  | 'desert_sand'
  | 'cactus'
  | 'desert_mineral'
  | 'sandstone'
  | 'desert_spice'
  | 'sea_salt'
  | 'copper_ore'
  | 'gold_ore'
  | 'rare_mineral'
  | 'honey'
  | 'medicinal_herb'
  | 'rare_mushroom'
  | 'alchemy_reagent'
  | 'toxic_plant'
  | 'livestock_produce'
  // Expanded Gear, Shields, Tools & Imperial Honor Rewards
  | 'iron_sword'
  | 'steel_shield'
  | 'hunters_bow'
  | 'iron_axe'
  | 'iron_pickaxe'
  | 'iron_hoe'
  | 'builder_hammer'
  | 'travelers_compass'
  | 'royal_medal'
  | 'demension'
  | 'restore_energy_block'
  | 'relic_devil'
  | 'imperial_greatsword'
  | 'hero_cloak'
  // Black Market Secret Documents (readable & actionable)
  | 'doc_defense_map'
  | 'doc_army_plan'
  | 'doc_trade_intel'
  | 'doc_official_list'
  | 'doc_fortress_weakness'
  | 'doc_weapon_blueprint'
  | 'doc_conflict_intel'
  // Black Market Illegal Stealth Gear
  | 'lockpick_set'
  | 'infiltration_cloak'
  | 'forged_identity'
  | 'forbidden_blade'
  | 'stealth_armor'
  // Black Market Usable Tactical & Mystery Items
  | 'smoke_bomb'
  | 'shadow_tonic'
  | 'hunter_snare'
  | 'mystery_curio'
  // Black Market Dark/Illegal Tools (Abduction, Slavery, Assassination)
  | 'abduction_contract'
  | 'slavery_seal'
  | 'nightshade_poison'
  // Supernatural Rare Monster Drops (not sold in normal shops)
  | 'ancient_magic_core'
  | 'spirit_crystal'
  | 'shadow_essence'
  | 'enchanted_bone'
  | 'arcane_heart'
  | 'legendary_spell_scroll'
  // Supernatural Crafted Upgrades
  | 'arcane_staff'
  | 'void_edge'
  | 'celestial_aegis'
  // Ogre, Mythic Dark & War Items
  | 'ogre_warhorn'
  | 'abyssal_elixir'
  | 'blood_totem'
  | 'human_flesh'
  // Swamp, Arson & Utility Items
  | 'inferno_flask'
  | 'swamp_boots'
  | 'swamp_trap'
  | 'crowbar'
  | 'swamp_moss'
  | 'sulfur_tar'
  | 'bog_lotus'
  // Bangunan Ternak, Daun & Daging
  | 'leaf'
  | 'chicken_meat'
  | 'beef'
  | 'mutton'
  | 'egg'
  | 'milk'
  | 'wool'
  | 'animal_feed'
  | 'premium_feed'
  | 'livestock_tonic'
  | 'salted_meat'
  | 'smoked_meat'
  | 'cured_hide'
  | 'livestock_snare'
  | 'livestock_chicken_seed'
  | 'livestock_cow_seed'
  | 'livestock_sheep_seed'
  | 'exotic_chicken_seed'
  | 'exotic_cow_seed'
  | 'exotic_sheep_seed'
  | 'livestock_barn_kit'
  // Jaringan Jalan Kekaisaran & Bencana Badai
  | 'repair_shovel'
  | 'road_repair_kit'
  | 'mud_boots'
  | 'storm_cloak'
  | 'mini_raft'
  | 'empire_flare'
  // Hadiah Makhluk Mitos Putih
  | 'spirit_lantern'
  | 'mythic_dew_blade'
  | 'dimension_charm'
  | 'mythic_seed'
  // Rumah Kosong / Bangunan Terbengkalai
  | 'rusty_key'
  | 'old_explorer_compass'
  | 'relic_iron_axe'
  | 'ancient_mason_belt'
  | 'aged_stamina_elixir'
  // Alam Arwah (Spirit Realm) Ritual, Materials, Flora & Crafted Gear
  | 'ancient_stone'
  | 'jasmine_flower'
  | 'incense'
  | 'spirit_mustika'
  | 'spirit_dust'
  | 'ectoplasm'
  | 'dark_fur'
  | 'ancient_claw'
  | 'spirit_flame'
  | 'burning_core'
  | 'phantom_hair'
  | 'white_veil'
  | 'spirit_fang'
  | 'guardian_pelt'
  | 'ancient_spirit_key'
  | 'ghost_mushroom'
  | 'moonflower'
  | 'spirit_root'
  | 'blood_lotus'
  | 'eternal_grass'
  | 'phantom_fish'
  | 'spirit_seed_pack'
  | 'soul_kris'
  | 'banaspati_blade'
  | 'tiger_fang_spear'
  | 'phantom_cloak'
  | 'spirit_amulet'
  | 'spirit_elixir'
  | 'water_ward_flask'
  | 'prabu_crown';

export interface ItemDef {
  id: ItemId;
  name: string;
  description: string;
  category: ItemCategory;
  rarity: ItemRarity;
  maxStack: number;
  sellPrice: number;
  buyPrice?: number;
  usage: string;
  healHp?: number;
  healStamina?: number;
  healHunger?: number;
  healThirst?: number;
  toolKind?: ToolKind;
  toolPower?: number;
  damage?: number;
  defense?: number;
  maxDurability?: number;
  cropId?: CropId;
  placesObject?: ObjectType;
  placesTile?: TileType;
}

export interface CropDef {
  id: CropId;
  name: string;
  seedItem: ItemId;
  harvestItem: ItemId;
  growDays: number;
  seasons: Season[];
  regrows: boolean;
  color: string;
  accentColor: string;
}

export interface CraftRecipe {
  id: string;
  result: ItemId;
  resultCount: number;
  ingredients: { item: ItemId; count: number }[];
  label: string;
  station: StationType;
  category: 'Basic' | 'Tools' | 'Consumables' | 'Buildings' | 'Defense';
  unlockSkill?: { skill: SkillId; level: number };
}

export interface InventorySlot {
  item: ItemId;
  count: number;
  durability?: number;
}

export interface FarmPlot {
  tx: number;
  ty: number;
  cropId: CropId | null;
  progress: number;
  watered: boolean;
  fertilized: boolean;
}

export interface WorldObject {
  id: number;
  type: ObjectType;
  tx: number;
  ty: number;
  variant: number;
  hp: number;
  maxHp: number;
  solid: boolean;
  hasFruit?: boolean;
  opened?: boolean;
  /** For gates: true = open (walkable), false = closed (blocks movement) */
  isOpen?: boolean;
  /** For campfires / large bonfires: burn fuel in seconds */
  fuel?: number;
  maxFuel?: number;
  shakeTimer: number;
  flashTimer: number;
  regrowDay?: number;
  chestId?: string;
  locked?: boolean;
  burningTimer?: number;
  burnDps?: number;
  /** For outdoor lamps/torches: undefined or true = lit, false = turned off */
  lit?: boolean;
}

export type HairStyle = 'short' | 'bob' | 'long' | 'spiky';

export interface PlayerAppearance {
  skin: string;
  hairStyle: HairStyle;
  hairColor: string;
  shirtColor: string;
  pantsColor: string;
}

export interface EquipmentState {
  weapon: InventorySlot | null;
  axe: InventorySlot | null;
  pickaxe: InventorySlot | null;
  hoe: InventorySlot | null;
  watering_can: InventorySlot | null;
  fishing_rod: InventorySlot | null;
  armor: InventorySlot | null;
  offhand: InventorySlot | null;
}

export interface SkillProgress {
  level: number;
  xp: number;
}

export type SkillsState = Record<SkillId, SkillProgress>;

export interface QuestDef {
  id: string;
  title: string;
  description: string;
  stage: GameStage;
  type: 'collect' | 'craft' | 'fish' | 'harvest' | 'kill' | 'build' | 'eat' | 'dive' | 'survive' | 'donate' | 'boss';
  targetItem?: ItemId;
  targetCount: number;
  rewardCoins: number;
  rewardItems: { item: ItemId; count: number }[];
}

export interface QuestProgress {
  progress: number;
  claimed: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardItems: { item: ItemId; count: number }[];
  rewardMaxHp?: number;
}

export interface AchievementProgress {
  unlocked: boolean;
  unlockedDay?: number;
}

export interface MonsterDef {
  kind: MonsterKind;
  name: string;
  maxHp: number;
  damage: number;
  speed: number;
  xp: number;
  drops: { item: ItemId; min: number; max: number; chance: number }[];
  color: string;
  accent: string;
  nightOnly?: boolean;
  isBeast: boolean;
  /** True for wild beasts that respect lit campfire protection zones */
  fearsFire: boolean;
  /** True for passive/territorial animals that attack mostly at night or when provoked */
  dayPassive?: boolean;
  isBoss?: boolean;
  biomes: BiomeType[];
}

export interface Monster {
  id: number;
  kind: MonsterKind;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  dir: Direction;
  attackCooldown: number;
  hurtTimer: number;
  aiTimer: number;
  phase: number;
  aggro: boolean;
  stunTimer?: number;
  knockbackTimer?: number;
  knockbackDuration?: number;
  knockbackVx?: number;
  knockbackVy?: number;
  knockbackDirX?: number;
  knockbackDirY?: number;
}

export interface Animal {
  id: number;
  kind: AnimalKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  hurtTimer: number;
  fleeTimer: number;
  aiTimer: number;
  phase: number;
  color: string;
  // Optional backward-compatible living food-chain AI state
  hunger?: number;
  thirst?: number;
  state?: 'wander' | 'graze' | 'drink' | 'rest' | 'ambush' | 'stalk' | 'constrict' | 'flee' | 'retreat';
  targetPreyId?: number;
  constrictTimer?: number;
  fedTimer?: number;
  breedCooldown?: number;
  isSwimming?: boolean;
  variant?: 'normal' | 'swamp' | 'exotic';
}

export interface MapMarker {
  id: string;
  tx: number;
  ty: number;
  label: string;
  color: string;
}

export interface NpcState {
  id: string;
  name: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  targetX: number;
  targetY: number;
  dir: Direction;
  waitTimer: number;
  animTime: number;
  dialogue: string;
  knockbackTimer?: number;
  knockbackDuration?: number;
  knockbackVx?: number;
  knockbackVy?: number;
  knockbackDirX?: number;
  knockbackDirY?: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: Direction;
  facing8?: Facing8;
  moving: boolean;
  sprinting: boolean;
  sitting: boolean;
  lookoutActive: boolean;
  isSwimming: boolean;
  inShallowWater: boolean;
  isDiving: boolean;
  diveTimer: number;
  oxygen: number;
  maxOxygen: number;
  inBoat: boolean;
  hasBoat: boolean;
  animTime: number;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  mana: number;
  maxMana: number;
  hunger: number;
  maxHunger: number;
  thirst: number;
  maxThirst: number;
  coins: number;
  waterCanCharges: number;
  maxWaterCanCharges: number;
  swingTimer: number;
  swingDuration: number;
  swingKind: 'axe' | 'pick' | 'hand' | 'sword' | 'hoe' | 'water' | 'fish' | 'bow';
  interactCooldown: number;
  dodgeTimer: number;
  dodgeCooldown: number;
  dodgeDirX: number;
  dodgeDirY: number;
  invulnTimer: number;
  fishingTimer: number;
  fishingTarget: { tx: number; ty: number } | null;
  exhaustedNoticeTimer: number;
  footstepTimer: number;
  appearance: PlayerAppearance;
  knockbackTimer?: number;
  knockbackDuration?: number;
  knockbackVx?: number;
  knockbackVy?: number;
  knockbackDirX?: number;
  knockbackDirY?: number;
}

export type StalkerBehavior = 'stalking' | 'chasing' | 'telegraph' | 'recoiling' | 'fleeing' | 'distracted';

export interface StalkerState {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  behavior: StalkerBehavior;
  telegraphTimer: number;
  attackCooldown: number;
  hurtTimer: number;
  whisperTimer: number;
  steerAngle: number;
  steerTimer: number;
  distractX: number;
  distractY: number;
  distractTimer: number;
  phase: number;
  spawnedNight: number;
  stunTimer?: number;
}

export type VillagerProfession =
  | 'farmer'
  | 'blacksmith'
  | 'merchant'
  | 'carpenter'
  | 'mason'
  | 'builder'
  | 'fisherman'
  | 'miner'
  | 'guard'
  | 'cook';

export type VillageBuildingType =
  | 'small_house'
  | 'stone_house'
  | 'farmer_house'
  | 'merchant_house'
  | 'blacksmith_house'
  | 'blacksmith_workshop'
  | 'guard_house'
  | 'storage'
  | 'market'
  | 'guard_tower'
  | 'community_hall'
  | 'well';

export interface VillageBuilding {
  id: number;
  type: VillageBuildingType;
  tx: number;
  ty: number;
  /** 0 = foundation, 1 = framing, 2 = walls, 3 = roof, 4 = complete */
  stage: number;
  progress: number;
  hp: number;
  maxHp: number;
  ownerId: string | null;
  interiorId?: string;
  needsWood: number;
  needsStone: number;
  needsPlanks: number;
  woodDelivered: number;
  stoneDelivered: number;
  planksDelivered: number;
  dragonDestroyed?: boolean;
  destroyedByDragonKind?: DragonKind;
  dragonRepairEligibleDay?: number;
  dragonRepairProgress?: number;
}

export interface VillageGuardian {
  id: string;
  name: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  hp: number;
  maxHp: number;
  dir: Direction;
  animTime: number;
  attackCooldown: number;
  slamTimer: number;
  slamX: number;
  slamY: number;
  hurtTimer: number;
}

export interface GuardianProject {
  active: boolean;
  progress: number;
  stone: number;
  iron: number;
  wood: number;
  crystal: number;
  needsStone: number;
  needsIron: number;
  needsWood: number;
  needsCrystal: number;
}

export type BedQuality = 'simple' | 'comfortable' | 'luxury' | 'abandoned';

export type FurnitureKind =
  | 'bed_simple'
  | 'bed_comfortable'
  | 'bed_luxury'
  | 'table'
  | 'chair'
  | 'chest'
  | 'bookshelf'
  | 'fireplace'
  | 'decoration'
  | 'rug'
  | 'workbench'
  | 'cooking_station'
  | 'lamp'
  | 'banner'
  | 'tool_rack';

export type InteriorCulture = 'villager' | 'high_elf' | 'dark_elf' | 'goblin' | 'imperial' | 'kingdom' | 'abandoned' | 'witch' | 'witch_abandoned';
export type InteriorSocialTier = 'common' | 'artisan' | 'merchant' | 'noble' | 'royal';

export interface InteriorFurniture {
  id: string;
  kind: FurnitureKind;
  tx: number;
  ty: number;
  ownedByVillage: boolean;
  chestId?: string;
  looted?: boolean;
  locked?: boolean;
  opened?: boolean;
  lit?: boolean;
  bedType?: 'abandoned' | 'normal';
  isAbandonedBed?: boolean;
  broken?: boolean;
  tilt?: number;
}

export type PlayerHouseType =
  | 'wooden_cabin'
  | 'small_cottage'
  | 'stone_house'
  | 'large_house'
  | 'farmhouse';

export interface HouseInterior {
  id: string;
  name: string;
  ownerType: 'village' | 'player' | 'npc';
  ownerId: string | null;
  buildingId?: number;
  houseType: VillageBuildingType | PlayerHouseType | string;
  outdoorTx: number;
  outdoorTy: number;
  roomW: number;
  roomH: number;
  level: number;
  furniture: InteriorFurniture[];
  floorTint: string;
  wallTint: string;
  culture?: InteriorCulture;
  socialTier?: InteriorSocialTier;
  faction?: FactionId;
  lampLit?: boolean;
  isTrespassRestricted?: boolean;
  ownerNpcId?: string;
  ownerName?: string;
  exitWorldX?: number;
  exitWorldY?: number;
  settlementId?: string;
  isPrisonCell?: boolean;
  isAbandoned?: boolean;
  interiorType?: 'abandoned' | 'villager' | 'player' | 'barn' | 'cultural' | 'castle' | 'prison' | 'witch' | 'witch_abandoned';
  isLivestockBarn?: boolean;
}

export type ChildStage = 'baby' | 'toddler' | 'child' | 'adult' | 'elder';

export type ChildAdultRole = 'true_hero' | 'ordinary_hero' | 'guard' | 'merchant' | 'villager';

export interface ChildState {
  id: string;
  name: string;
  stage: ChildStage;
  ageDays: number;
  birthDay?: number;
  appearance: PlayerAppearance;
  bond: number;
  lastInteractedDay: number;
  x: number;
  y: number;
  parentIds?: string[];
  parentNames?: string[];
  isHeroPotential?: boolean;
  heroPower?: NpcHeroPower;
  heroTitle?: string;
  heroAwakened?: boolean;
  parentIsSlave?: boolean;
  parentIsHero?: boolean;
  adultRole?: ChildAdultRole;
  professionLabel?: string;
  married?: boolean;
  marriedDay?: number;
  spouseName?: string;
  generation?: number;
  childrenIds?: string[];
  alive?: boolean;
  deathDay?: number;
  deathCause?: string;
  lastCommand?: string;
  /** Physical layer separation: true = inside player house interior, false = outdoor world */
  isInsideHouse?: boolean;
  homeId?: string;
  homeTx?: number;
  homeTy?: number;
  worldX?: number;
  worldY?: number;
  canRoamOutside?: boolean;
  reasonBlocked?: string;
  roamTargetX?: number;
  roamTargetY?: number;
  roamTimer?: number;
  ownHomeBuildingId?: number;
  villageRecognizedHero?: boolean;
  elderRecorded?: boolean;
  deathRecorded?: boolean;
  graveId?: string;
}

export type LineageRole = 'player' | 'spouse' | 'child' | 'grandchild' | 'descendant' | 'hero';

export interface LineageNode {
  id: string;
  name: string;
  role: LineageRole;
  profession: string;
  generation: number;
  alive: boolean;
  birthDay?: number;
  deathDay?: number;
  deathCause?: string;
  isHero?: boolean;
  isSlave?: boolean;
  parentIds: string[];
  spouseIds: string[];
}

export interface LineageEdge {
  fromId: string;
  toId: string;
  kind: 'spouse' | 'parent_child';
}

export interface FamilyLineage {
  nodes: LineageNode[];
  edges: LineageEdge[];
}

export type GraveKind = 'villager' | 'slave' | 'spouse' | 'hero';

export interface GraveRecord {
  id: string;
  name: string;
  kind: GraveKind;
  roleLabel: string;
  tx: number;
  ty: number;
  x: number;
  y: number;
  deathDay: number;
  cause: string;
  hasStatue: boolean;
  /** Explicit label-filter flags (optional for backward compatibility with older saves) */
  isPlayerWife?: boolean;
  isHero?: boolean;
  isHeroChild?: boolean;
}

export interface CemeteryState {
  centerTx: number;
  centerTy: number;
  width: number;
  height: number;
  graves: GraveRecord[];
}

export interface FuneralEventState {
  active: boolean;
  graveId: string;
  deceasedName: string;
  kind: GraveKind;
  x: number;
  y: number;
  timer: number;
  duration: number;
  mourningMessage: string;
}

export interface FamilyState {
  spouseId: string | null;
  spouseIds?: string[];
  marriedDay: number | null;
  familyProgress: number;
  children: ChildState[];
  pendingChildName: boolean;
  lineage?: FamilyLineage;
}

export interface VillagerShopEntry {
  item: ItemId;
  count: number;
  basePrice: number;
}

export type VillagerActivity =
  | 'sleeping'
  | 'working'
  | 'socializing'
  | 'building'
  | 'repairing'
  | 'patrolling'
  | 'chasing_thief'
  | 'fleeing'
  | 'heading_home'
  | 'spouse_chore'
  | 'seeking_shelter'
  | 'sheltered'
  | 'defending'
  | 'chopping'
  | 'mining'
  | 'recovering'
  | 'surrendering'
  | 'cowering';

export type VillagerLifeStage = 'infant' | 'child' | 'teen' | 'adult' | 'elder';
export type PersonalityTrait = 'accepting' | 'romantic' | 'traditional' | 'independent';

export interface Villager {
  id: string;
  name: string;
  gender?: 'male' | 'female';
  profession: VillagerProfession;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  workX: number;
  workY: number;
  targetX: number;
  targetY: number;
  dir: Direction;
  animTime: number;
  appearance: PlayerAppearance;
  activity: VillagerActivity;
  activityTimer: number;
  workAccum: number;
  aiTimer: number;
  gold: number;
  hunger: number;
  trust: number;
  affection?: number;
  jealousy?: number;
  personality: string;
  personalityTrait?: PersonalityTrait;
  likes: ItemId[];
  dislikes: ItemId[];
  story: string;
  romanceable: boolean;
  marriedToPlayer?: boolean;
  livesAtPlayerHome?: boolean;
  /** Village life-cycle flags for anti-duplicate aging & funeral records */
  birthDay?: number;
  deathRecorded?: boolean;
  lastTalkDay?: number;
  lastGiftDay?: number;
  lastInviteDay?: number;
  personalQuestDone?: boolean;
  personalQuestItem?: ItemId;
  personalQuestCount?: number;
  spouseActivity?: string;
  spouseTask?: 'auto' | 'cook' | 'farm' | 'rest';
  ageDays?: number;
  lifeStage?: VillagerLifeStage;
  retired?: boolean;
  generation?: number;
  parentIds?: string[];
  childrenIds?: string[];
  villageId?: string;
  homeBuildingId: number | null;
  shopStock: VillagerShopEntry[];
  isIndoors?: boolean;
  /** Runtime/optional storm sheltering flags (safe for legacy saves) */
  sheltered?: boolean;
  shelterExitDelay?: number;
  hp: number;
  maxHp: number;
  attackCooldown: number;
  angryTimer?: number;
  panicTimer?: number;
  isEvacuating?: boolean;
  emotionalState?: 'normal' | 'sad' | 'angry' | 'afraid';
  griefNote?: string;
  griefTimer?: number;
  dialogue: string;
  enslavedByPlayer?: boolean;
  abductedByPlayer?: boolean;
  originVillageId?: string;
  originVillageName?: string;
  slaveTask?: 'idle' | 'farm' | 'haul' | 'guard' | 'craft' | 'assassinate' | 'bodyguard' | 'follow' | 'shop_duty';
  followTarget?: 'player' | null;
  assignedShopPlotId?: string | null;
  assignedShopX?: number;
  assignedShopY?: number;
  slaveStash?: { itemId: ItemId; count: number }[];
  slaveTargetId?: string;
  slaveLastWorkDay?: number;
  surrendered?: boolean;
  surrenderTimer?: number;
  spouseVillagerId?: string;
  lastChildDay?: number;
  fearOfPlayer?: number;
  criminalGrudge?: number;
  knockbackTimer?: number;
  knockbackDuration?: number;
  knockbackVx?: number;
  knockbackVy?: number;
  knockbackDirX?: number;
  knockbackDirY?: number;
  /** Optional tool swing animation state for carpenter/mason harvesting (same look as player). */
  swingTimer?: number;
  swingDuration?: number;
  swingKind?: 'hand' | 'axe' | 'pick' | 'sword' | 'hoe' | 'fish';
  harvestTargetId?: number;
}

export interface FarmerGardenCell {
  dx: number;
  dy: number;
  cropId: CropId;
  /** 0 = sprout, 1 = growing, 2 = budding, 3 = ready */
  stage: number;
  watered: boolean;
  dayPlanted: number;
}

export interface FarmerGardenPlot {
  id: string;
  farmerId: string;
  houseBuildingId: number;
  tx: number;
  ty: number;
  width: number;
  height: number;
  cells: FarmerGardenCell[];
}

export interface CriminalRecord {
  murders: number;
  abductions: number;
  enslavements: number;
  assaults: number;
  bounties: number;
  wantedLevel: number;
  lastCrimeDay: number;
  history: string[];
}

export interface VillageState {
  centerTx: number;
  centerTy: number;
  wood: number;
  stone: number;
  planks: number;
  food: number;
  iron: number;
  crystal: number;
  gold: number;
  level: number;
  reputation: number;
  raidActive: boolean;
  raidTimer: number;
  raidWarningDay: number | null;
  buildings: VillageBuilding[];
  villagers: Villager[];
  guardians: VillageGuardian[];
  guardianProject: GuardianProject;
  nextBuildingId: number;
  nextVillagerId: number;
  nextGuardianId: number;
  farmerGardens?: FarmerGardenPlot[];
  cemetery?: CemeteryState;
  criminalRecord?: CriminalRecord;
  localEconomy?: LocalEconomyState;
  landmarks?: VillageLandmark[];
}

export type VillageLandmarkKind = 'teahouse' | 'bell_tower' | 'garden_gazebo' | 'guard_post';

export interface VillageLandmark {
  id: string;
  kind: VillageLandmarkKind;
  name: string;
  tx: number;
  ty: number;
  benchesPlaced?: boolean;
  lastUsedDay?: number;
  contractItem?: ItemId;
  contractQty?: number;
  contractRewardGold?: number;
  contractDoneDay?: number;
  playerMoved?: boolean;
}

export interface LocalShortageEntry {
  itemId: ItemId;
  supply: number;
  priceMult: number;
  lastSupplyRunDay?: number;
  sourceSettlement?: string;
}

export interface LocalEconomyState {
  shortages: LocalShortageEntry[];
  lastUpdatedDay: number;
  recentRumor?: string;
}

export interface ActivityBar {
  label: string;
  progress: number;
  color: string;
}

export interface RewardBanner {
  id: number;
  kind: 'achievement' | 'levelup' | 'rare' | 'stalker' | 'raid' | 'boss';
  title: string;
  subtitle: string;
}

export type InteractionMode = 'normal' | 'demolish' | 'move';

export interface MovingBuildingState {
  tx: number;
  ty: number;
  type: ObjectType;
  variant: number;
  hp: number;
  maxHp: number;
  chestId?: string;
  fuel?: number;
  maxFuel?: number;
  isOpen?: boolean;
  lit?: boolean;
  interiorId?: string;
  sourceKind?: 'object' | 'village_building' | 'village_landmark';
  villageBuildingId?: number;
  villageLandmarkId?: string;
  customLabel?: string;
}

export interface DemolishPromptState {
  tx: number;
  ty: number;
  objectId: number | null;
  isFarmPlot: boolean;
  label: string;
  isVillageOwned: boolean;
  hpPct: number;
  refund: { item: ItemId; count: number }[];
  blockedReason: string | null;
  warningText: string | null;
}

export type DiplomacyStatus = 'allied' | 'friendly' | 'neutral' | 'tense' | 'hostile' | 'at_war';

export interface ReputationState {
  human: number;
  goblin: number;
  village: number;
  military: number;
  highElf?: number;
  darkElf?: number;
}

export interface SettlementState {
  id: string;
  name: string;
  specialty: 'farming' | 'mining' | 'fishing' | 'woodcraft' | 'military' | 'goblin' | 'high_elf' | 'dark_elf';
  culture: string;
  leader: string;
  population: number;
  level: number;
  prosperity: number;
  food: number;
  wood: number;
  stone: number;
  iron: number;
  gold: number;
  guards: number;
  buildings: number;
  territory: number;
  diplomacy: DiplomacyStatus;
  relationScore: number;
  warCooldownDays: number;
  mapTx: number;
  mapTy: number;
}

export interface CaptiveQuestState {
  id: string;
  villagerName: string;
  fromSettlement: string;
  goblinClanName: string;
  ransomGold: number;
  dayStarted: number;
  resolved: boolean;
  outcome?: 'rescued' | 'negotiated' | 'ransomed' | 'troops' | 'ignored';
}

export interface WorldEventEntry {
  id: string;
  day: number;
  kind:
    | 'raid'
    | 'festival'
    | 'border'
    | 'caravan'
    | 'refugee'
    | 'treaty'
    | 'war'
    | 'expansion'
    | 'birth'
    | 'marriage'
    | 'kidnap'
    | 'generation'
    | 'crime';
  title: string;
  detail: string;
}

export type HeroTitle =
  | 'Traveler'
  | 'Village Hero'
  | 'Village Protector'
  | 'Royal Advisor'
  | 'Military Commander'
  | 'Lord of the Land'
  | 'Champion of Elaria'
  | 'Raja Elaria'
  | 'Setara 5 Dewa Cahaya';

export type KingdomStage = 'settlement' | 'village' | 'town' | 'city' | 'kingdom';

export type OfficialRole =
  | 'village_chief'
  | 'treasurer'
  | 'military_commander'
  | 'head_builder'
  | 'merchant_rep'
  | 'agricultural_officer'
  | 'guard_captain';

export interface GovernancePolicies {
  taxRate: 'low' | 'normal' | 'high';
  foodDist: 'ration' | 'balanced' | 'generous';
  buildPriority: 'balanced' | 'housing' | 'defense' | 'market';
  militaryRecruit: 'minimal' | 'normal' | 'heavy';
  tradePolicy: 'open' | 'tariff' | 'subsidized';
}

export interface PlayerKingdomState {
  founded: boolean;
  name: string;
  centerTx: number;
  centerTy: number;
  stage: KingdomStage;
  population: number;
  treasury: number;
  foodSupply: number;
  woodStock: number;
  stoneStock: number;
  happiness: number;
  economy: number;
  security: number;
  satisfaction: number;
  militaryStrength: number;
  buildingsCount: number;
  territory: number;
  officials: Partial<Record<OfficialRole, string>>;
  policies: GovernancePolicies;
}

export type MapDetailLevel = 'low' | 'medium' | 'high';

export interface MapSettings {
  detail: MapDetailLevel;
  showVillages: boolean;
  showPlayer: boolean;
  showDiscovered: boolean;
}

export type NpcHeroStage = 'child' | 'adult' | 'elder';
export type NpcHeroPower = 'guardian_aura' | 'storm_blade' | 'sun_heal' | 'shield_bearer';

export interface NpcHeroState {
  id: string;
  name: string;
  title: string;
  power: NpcHeroPower;
  stage: NpcHeroStage;
  birthDay: number;
  x: number;
  y: number;
  homeTx: number;
  homeTy: number;
  facingLeft: boolean;
  skinColor: string;
  hairColor: string;
  cloakColor: string;
  armorColor: string;
  hp: number;
  maxHp: number;
  deeds: number;
  discovered: boolean;
  lastActionTime?: number;
  /** True while active in lifecycle (child/adult/elder) — immune to combat damage and bugs. */
  invulnerable?: boolean;
  /** Transient skill cooldown timestamps (not required for old saves). */
  lastSkillTime?: number;
  lastDashTime?: number;
  barrierTimer?: number;
  /** Transient 4-direction walk animation state (optional for old saves). */
  facing?: Direction;
  walkAnimTime?: number;
  isMoving?: boolean;
  lastAnimX?: number;
  lastAnimY?: number;
}

export interface NpcHeroHistoryEntry {
  name: string;
  title: string;
  power: NpcHeroPower;
  birthDay: number;
  deathDay: number;
  deeds: number;
}

export interface NpcHeroSystemState {
  active: NpcHeroState | null;
  nextRollDay: number;
  rngSeed: number;
  history: NpcHeroHistoryEntry[];
  mourningUntilDay: number;
  lastMourningName?: string;
  lastHeroSpawnDay?: number;
  nextHeroEligibleDay?: number;
}

export interface ImperialHeroState {
  status: 'none' | 'eligible' | 'recognized';
  decreeIssuedDay?: number;
  recognizedDay?: number;
  auraEnabled?: boolean;
  requiredContribution: number;
  requiredRep: number;
  requiredThreats: number;
  threatsDefeated: number;
  questsCompleted: number;
}

export interface MythicEncounterState {
  lastStagSpawnDay: number;
  lastStagCooldownUntil: number;
  lastSpriteSpawnDay: number;
  lastSpriteCooldownUntil: number;
  lastRelicDropDay: number;
  relicDropsCount: number;
  activeShieldTimer: number;
  shieldCooldownTimer: number;
  shieldHitsRemaining: number;
  shieldTotalBlocked: number;
}

export interface RoyalTitleState {
  title: string;
  grantedDay: number;
  reason: string;
  reputationBonus: number;
}

export interface SkyRealmGuardian {
  id: string;
  x: number;
  y: number;
  patrolMinX: number;
  patrolMaxX: number;
  speed: number;
  dir: 1 | -1;
  radius: number;
}

export type PlayerDamageSource =
  | 'divine'
  | 'five_gods'
  | 'guard'
  | 'monster'
  | 'stalker'
  | 'goblin'
  | 'elf'
  | 'dragon'
  | 'ogre'
  | 'animal'
  | 'environment'
  | 'unknown';

export interface SkyRealmState {
  active: boolean;
  /** Mirrors active; cleared immediately upon leaving Alam Dewa or dying outside Divine context. */
  inDivineRealm?: boolean;
  lastKillerType?: PlayerDamageSource;
  returnPosition?: { x: number; y: number; interiorId: string | null };
  playerX: number;
  playerY: number;
  checkpointX: number;
  checkpointY: number;
  portalX: number;
  portalY: number;
  guardians: SkyRealmGuardian[];
  hitsTaken: number;
  escapeCount: number;
  enteredCount: number;
}

export type RoyalTaxRate = 'low' | 'normal' | 'high' | 'extreme';
export type RoyalGuardOrder = 'escort' | 'attack' | 'hold';

export interface RoyalInvasionRecord {
  day: number;
  targetName: string;
  kind: string;
  lootGold: number;
  brutal: boolean;
}

export interface RoyalCoupRecord {
  day: number;
  reason: string;
}

export interface RoyalRuleState {
  isKing: boolean;
  crownedDay?: number;
  royalTreasury: number;
  taxRate: RoyalTaxRate;
  subsidyActive: boolean;
  unrest: number;
  royalArsenalUnlocked: boolean;
  royalArsenalClaimed: boolean;
  royalGuardsActive: number;
  royalGuardOrder: RoyalGuardOrder;
  coupCount: number;
  lastCoupDay?: number;
  invasionLog: RoyalInvasionRecord[];
  coupHistory: RoyalCoupRecord[];
  lastEconomyDay?: number;
  factions?: PoliticalFactionSupport;
  decreeCooldownDay?: number;
  statueCount?: number;
  lastCharityDay?: number;
  activeDecreeNote?: string;
}

export interface PoliticalFactionSupport {
  loyalists: number;
  nobles: number;
  merchants: number;
  opposition: number;
}

export type ImperialCareerRank =
  | 'none'
  | 'scribe'
  | 'magistrate'
  | 'minister'
  | 'chancellor'
  | 'king';

export type ImperialPowerKey =
  | 'petition_pardon'
  | 'patrol_budget'
  | 'trade_policy'
  | 'command_garrison';

export interface ImperialCareerState {
  rank: ImperialCareerRank;
  level: number;
  unlockedPowers: ImperialPowerKey[];
  powerCooldownDay: Partial<Record<ImperialPowerKey, number>>;
  decreesIssued: number;
  promotedDay?: number;
  factions?: { loyalists: number; opposition: number };
  lastCoupCheckDay?: number;
  lastCharityDay?: number;
  decreeCooldownDay?: number;
  statueCount?: number;
}

export interface CivilizationState {
  settlements: SettlementState[];
  reputations: ReputationState;
  captives: CaptiveQuestState[];
  events: WorldEventEntry[];
  playerAgeDays: number;
  playerAgingSpeed: number;
  nextEventDay: number;
  contributionScore?: number;
  heroTitle?: HeroTitle;
  hasPlayerMonument?: boolean;
  playerKingdom?: PlayerKingdomState;
  npcHero?: NpcHeroSystemState;
  imperialHero?: ImperialHeroState;
  mythicState?: MythicEncounterState;
  divineEntity?: DivineEntityState;
  royalTitle?: RoyalTitleState;
  skyRealm?: SkyRealmState;
  inDivineRealm?: boolean;
  lastDamageSource?: PlayerDamageSource;
  royalRule?: RoyalRuleState;
  imperialCareer?: ImperialCareerState;
  fiveGods?: FiveGodsState;
  miniMonument?: PlayerMiniMonument;
  centurySkipCount?: number;
  lastCenturySummary?: CenturySkipSummary | null;
  royalGuards?: RoyalGuardSaveRecord[];
  hasDemension?: boolean;
  hasGivenWhiteMythicGift?: boolean;
  whiteMythicCooldown?: number;
  whiteFairySpawnedDay?: number;
  whiteFairyClaimedDay?: number;
  lastFairyDay?: number;
  fairyClaimedDay?: number;
  fairyRolledDay?: number;
  fairyEligibleToday?: boolean;
  rareMobDay?: number;
  rareMobSpawnedCount?: number;
  lastRareMobSpawnDay?: number;
  lastRareMobCooldownUntil?: number;
  mountainTeleportUnlocked?: boolean;
  demonGodContractState?: DemonGodContractState;
  contractKillCount?: number;
  fiveGodsDuelState?: FiveGodsDuelState;
  globalFearActive?: boolean;
  fiveGodsDefeatedDay?: number | null;
  worldOutcastCurse?: boolean;
  restoreEnergyBlocks?: RestoreEnergyBlock[];
  hasRelicDevil?: boolean;
  ghostDemonId?: string | null;
  demonEndingState?: DemonEndingState;
  demonRealmState?: DemonRealmState;
  isOgreKing?: boolean;
  ogreCoalition?: boolean;
  conqueredTerritories?: string[];
  ogreVillageState?: OgreVillageState;
  elderDead?: boolean;
}

export interface RoyalGuardSaveRecord {
  id: string;
  x: number;
  y: number;
  expiresDay: number;
  dir: Direction;
  fromMedal?: boolean;
}

export type MonarchPersonality = 'baik' | 'netral' | 'jahat';

export interface CoalitionCandidate {
  id: string;
  name: string;
  house: string;
  personality: MonarchPersonality;
  manifesto: string;
  support: number;
  priceMod: number;
  coupRiskMod: number;
}

export interface EmperorCycleState {
  lastSuccessionDay: number;
  nextSuccessionDay: number;
  personality: MonarchPersonality;
  materialPriceMult: number;
  coupRisk: number;
  candidates: CoalitionCandidate[];
  coupEventActive: boolean;
  coupEventTitle?: string;
}

export type DemonGodContractStatus = 'none' | 'encountered' | 'contracted' | 'defeated';
export type DemonGodBossPhase = 'idle' | 'awaiting_choice' | 'combat' | 'contracted' | 'defeated';
export type DemonAbductionState =
  | 'idle'
  | 'summoning'
  | 'abducting'
  | 'arena_arrival'
  | 'post_cancel_recovery'
  | 'combat';

export type FiveGodsDuelState =
  | 'idle'
  | 'active'
  | 'won'
  | 'lost'
  | 'doom_cutscene'
  | 'doom_ended';

export type DemonRealmPhase =
  | 'idle'
  | 'in_realm'
  | 'win_portal'
  | 'consumed_by_smoke'
  | 'demon_ending';

export interface DemonRealmState {
  active: boolean;
  phase: DemonRealmPhase;
  returnX: number;
  returnY: number;
  arenaX: number;
  arenaY: number;
  portalReady: boolean;
  consumeTimer: number;
}

export interface OgreUnit {
  id: string;
  name: string;
  role: 'king' | 'guard' | 'raider';
  villageId?: string;
  trained?: boolean;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  hp: number;
  maxHp: number;
  atk: number;
  attackCd: number;
  alive: boolean;
  facing: 1 | -1;
}

export interface OgreVillageEntry {
  id: string;
  name: string;
  chiefName: string;
  x: number;
  y: number;
  radius: number;
  hostileToEmpire: boolean;
  coalitionActive: boolean;
  kingAlive: boolean;
  playerIsKing: boolean;
  captives: number;
  fleshStock: number;
  barracksBuilt: boolean;
  trainingLevel: number;
  regularTroops: number;
  trainedTroops: number;
  morale: number;
  defeated?: boolean;
  destroyed?: boolean;
  destroyedDay?: number;
  respawnDay?: number;
  rivalryTargets: string[];
  warWins: number;
}

export interface OgreRivalryWarState {
  attackerId: string;
  defenderId: string;
  progress: number;
}

export interface OgreVillageState {
  x: number;
  y: number;
  radius: number;
  hostileToEmpire: boolean;
  coalitionActive: boolean;
  kingAlive: boolean;
  playerIsKing: boolean;
  captives: number;
  fleshStock: number;
  conqueredTerritories: string[];
  warActive: boolean;
  warTarget: string | null;
  warProgress: number;
  cauldronCutscene: {
    active: boolean;
    timer: number;
    ended: boolean;
  };
  villages?: OgreVillageEntry[];
  selectedVillageId?: string;
  activeRivalryWar?: OgreRivalryWarState | null;
  lastWarResult?: string | null;
  empireDefensePower?: number;
}

export interface FiveGodDuelUnit {
  id: number;
  name: string;
  color: string;
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  atkCd: number;
}

export interface DemonGodContractState {
  status: DemonGodContractStatus;
  state?: DemonGodBossPhase;
  contractedDay?: number;
  defeatedDay?: number;
  contractCancelledCount?: number;
  demonAbductionState?: DemonAbductionState;
  contractKillCount?: number;
  fiveGodsDuelState?: FiveGodsDuelState;
  globalFearActive?: boolean;
  fiveGodsDefeatedDay?: number | null;
  worldOutcastCurse?: boolean;
  demonDuelImmortal?: boolean;
  bossActive: boolean;
  bossX: number;
  bossY: number;
  bossHp: number;
  bossMaxHp: number;
  isInvulnerable?: boolean;
  hasDemonGodContract?: boolean;
  aggroTimer?: number;
  fiveGodsBlessingActive: boolean;
  temporaryImmortal: boolean;
  lightGodTitleGranted: boolean;
  choiceOpen: boolean;
}

export interface RestoreEnergyBlock {
  id: string;
  tx: number;
  ty: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  lastUsedTime?: number;
}

export interface GhostDemonEntity {
  id: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  attacking: boolean;
  smokeTimer: number;
  atkCd: number;
  talked: boolean;
  clueGiven: boolean;
  active: boolean;
  targetLabel?: string;
}

export type DemonEndingChoice = 'none' | 'yes' | 'no';
export type EndingSequenceState =
  | 'idle'
  | 'gods_descending'
  | 'ghost_execution'
  | 'white_flash'
  | 'aftermath'
  | 'ending_dialog';

export interface DemonEndingState {
  choice: DemonEndingChoice;
  choiceOpen: boolean;
  playerTurnedStatue: boolean;
  worldDestroyed: boolean;
  endingActive: boolean;
  endingSequenceState?: EndingSequenceState;
  godsDescentTimer: number;
  fiveGodsLine?: string;
}

export interface FiveGodEntity {
  id: string;
  name: string;
  domain: string;
  color: string;
  accent: string;
  hidden: boolean;
  manifested: boolean;
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
}

export interface FiveGodsState {
  gods: FiveGodEntity[];
  condemnationArmed: boolean;
  condemnationActive: boolean;
  triggerDay?: number;
  condemnationDay?: number;
  reason?: string;
  completedCount: number;
  stormTimer: number;
  boltCooldown: number;
}

export interface PlayerMiniMonument {
  placed: boolean;
  x: number;
  y: number;
  builtDay: number;
  hasWreaths: boolean;
}

export interface CenturySkipSummary {
  title: string;
  startDay: number;
  endDay: number;
  isLonelyLegend: boolean;
  hadSpouse: boolean;
  hadSlaves: boolean;
  livingDescendants: number;
  generationsPassed: number;
  gravesAdded: number;
  villagersReplaced: number;
  narrativeLines: string[];
}

export interface DivineWhisperEntry {
  day: number;
  message: string;
  mood: 'warning' | 'praise' | 'judgment' | 'mystery';
}

/**
 * Divine entity ("Voice of the Divine").
 * Starts hidden/unspawned (whispers only). When wrath reaches threshold, physically manifests
 * as a dragon-sized humanoid boss forcing nearby mobs/NPCs to kneel. Upon defeat, reincarnates
 * silently from the void back into hidden state with generation incremented.
 */
export interface DivineEntityState {
  id: string;
  name: string;
  hidden: boolean;
  physicallySpawned: boolean;
  lastWhisperTime: number;
  lastWhisperDay: number;
  whisperCooldownSec: number;
  whispersCount: number;
  lastMessage: string;
  history: DivineWhisperEntry[];
  generation: number;
  wrath: number;
  wrathStage: 0 | 1 | 2;
  stage1Threshold: number;
  stage2Threshold: number;
  wrathThreshold: number;
  stage1TriggeredAtDay?: number;
  manifested: boolean;
  kneelingActive: boolean;
  bossX: number;
  bossY: number;
  bossHp: number;
  bossMaxHp: number;
  bossAttackCooldown: number;
  bossPatternTimer: number;
  bossTelegraphTimer: number;
  bossTelegraphType: 'none' | 'lance' | 'shockwave' | 'orbs';
  bossTelegraphX: number;
  bossTelegraphY: number;
  defeatedCount: number;
  godDefeatedDay?: number;
  godRespawnDay?: number;
  awaitingRebirth?: boolean;
  reincarnatedAtDay?: number;
  lastWrathReason?: string;
  globalRumors: string[];
}

export interface DroppedItem {
  id: number;
  item: ItemId;
  count: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  age: number;
  pickupCooldown?: number;
  important?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Critter {
  kind: 'butterfly' | 'firefly' | 'dragonfly' | 'leaf' | 'bird';
  variant?: 'green' | 'golden' | 'blue' | 'magical';
  x: number;
  y: number;
  vx: number;
  vy: number;
  timer: number;
  phase: number;
  perchTimer?: number;
  color: string;
}

export type LandmarkKind =
  | 'ancient_ruins'
  | 'abandoned_castle'
  | 'forgotten_village'
  | 'underground_dungeon'
  | 'goblin_fortress'
  | 'dragon_nest'
  | 'ancient_battlefield'
  | 'mysterious_tower'
  | 'cave'
  | 'secret_sanctuary';

export interface WorldLandmark {
  id?: string;
  kind?: LandmarkKind;
  tx: number;
  ty: number;
  label: string;
  color: string;
  biome?: BiomeType;
  discovered?: boolean;
  rewardClaimed?: boolean;
  description?: string;
}

export type GoblinTribeKind =
  | 'forest_camp'
  | 'mountain_fortress'
  | 'cave_settlement'
  | 'swamp_village'
  | 'raider_outpost';

export type GoblinDisposition = 'friendly' | 'neutral' | 'aggressive';

export interface GoblinCaptive {
  id: string;
  villagerId?: string;
  villagerName: string;
  familyNote: string;
  fromSettlement: string;
  tribeId: string;
  dayCaptured: number;
  ransomGold: number;
  clueFound: boolean;
  rescued: boolean;
}

export interface GoblinTribe {
  id: string;
  name: string;
  kind: GoblinTribeKind;
  biome: BiomeType;
  chiefName: string;
  population: number;
  warriors: number;
  scouts: number;
  builders: number;
  traders: number;
  hunters: number;
  food: number;
  defense: number;
  buildings: number;
  territoryRadius: number;
  mapTx: number;
  mapTy: number;
  disposition: GoblinDisposition;
  relationScore: number;
  raidCooldownDays: number;
  discovered: boolean;
  lastActionDay: number;
  kingAlive?: boolean;
  kingSpawned?: boolean;
  abandoned?: boolean;
  destroyed?: boolean;
  destroyedDay?: number;
  respawnDay?: number;
  burnHp?: number;
  burningTimer?: number;
  slainCount?: number;
}

export type DragonKind =
  | 'forest'
  | 'mountain'
  | 'fire'
  | 'ice'
  | 'ancient'
  | 'shadow';

export type DragonAbility =
  | 'fire_breath'
  | 'ice_breath'
  | 'tail_attack'
  | 'wing_gust'
  | 'ground_slam'
  | 'aerial_attack';

export type DragonBehaviorState =
  | 'resting'
  | 'patrolling'
  | 'hunting'
  | 'attacking'
  | 'returning'
  | 'dead';

export interface DragonEntity {
  id: string;
  name: string;
  kind: DragonKind;
  biome: BiomeType;
  size: number;
  color: string;
  accentColor: string;
  hp: number;
  maxHp: number;
  damage: number;
  nestTx: number;
  nestTy: number;
  tx: number;
  ty: number;
  targetTx: number;
  targetTy: number;
  territoryRadius: number;
  state: DragonBehaviorState;
  abilities: DragonAbility[];
  activeAbility: DragonAbility | null;
  abilityTimer: number;
  attackCooldown: number;
  wingPhase: number;
  altitude: number;
  facingLeft: boolean;
  hasEgg: boolean;
  lastAttackDay: number;
  respawnDay: number | null;
  generation: number;
  discovered: boolean;
  provoked?: boolean;
}

export type EcosystemEventKind =
  | 'goblin_raid'
  | 'goblin_abduction'
  | 'goblin_migration'
  | 'dragon_sighting'
  | 'dragon_attack'
  | 'dragon_slain'
  | 'village_evacuation'
  | 'ruins_discovery'
  | 'monster_migration'
  | 'rescue_success'
  | 'mythic_omen'
  | 'mythic_attack'
  | 'mythic_repelled'
  | 'villager_lost'
  | 'village_festival'
  | 'dark_elf_raid'
  | 'dark_elf_abduction'
  | 'dark_elf_repelled'
  | 'elf_diplomacy'
  | 'elf_coalition'
  | 'elf_rescue'
  | 'high_elf_aid'
  | 'black_market_rumor'
  | 'black_market_raid'
  | 'captive_event'
  | 'crime_reported'
  | 'guard_arrest'
  | 'criminal_network'
  | 'empire_edict'
  | 'empire_patrol'
  | 'imperial_tax'
  | 'law_case'
  | 'prison_event'
  | 'caravan_trade'
  | 'royal_succession'
  | 'civil_war'
  | 'rebellion';

export interface EcosystemEvent {
  id: string;
  day: number;
  kind: EcosystemEventKind;
  title: string;
  detail: string;
  source: string;
  tx?: number;
  ty?: number;
}

export type MythicThreatKind = 'wendigo' | 'ghoul' | 'shadow_beast' | 'banshee' | 'ancient_demon';

export type PanicPhase = 'calm' | 'alert' | 'recovering';

export interface PanicThreatSource {
  kind: 'monster' | 'mythic' | 'dragon' | 'dark_entity' | 'goblin_raid' | 'dark_elf_raid';
  label: string;
  count: number;
  distTiles: number;
}

export type ElfFaction = 'high_elf' | 'dark_elf';

export type ElfRole = 'leader' | 'guard' | 'warrior' | 'merchant' | 'slaver' | 'assassin' | 'scout' | 'citizen';

export type ElfDiplomacyStatus = 'allied' | 'friendly' | 'neutral' | 'tense' | 'hostile' | 'at_war';

export interface ElfSettlement {
  id: string;
  name: string;
  faction: ElfFaction;
  biome: BiomeType;
  leaderName: string;
  leaderTitle: string;
  culture: string;
  population: number;
  soldiers: number;
  gold: number;
  defense: number;
  territoryRadius: number;
  mapTx: number;
  mapTy: number;
  relationScore: number;
  diplomacy: ElfDiplomacyStatus;
  warCooldownDays: number;
  discovered: boolean;
  hasBlackMarket: boolean;
  hasPrison: boolean;
  raidCooldownDays: number;
  kingAlive?: boolean;
  kingSpawned?: boolean;
  abandoned?: boolean;
  destroyed?: boolean;
  destroyedDay?: number;
  respawnDay?: number;
  burnHp?: number;
  burningTimer?: number;
  slainCount?: number;
}

export interface ElfCaptive {
  id: string;
  villagerId?: string;
  villagerName: string;
  ageStage: 'adult' | 'elder';
  fromSettlement: string;
  elfSettlementId: string;
  marketPrice: number;
  dayCaptured: number;
  clueFound: boolean;
  status: 'imprisoned' | 'for_sale' | 'rescued_village' | 'rescued_party';
  familyNote: string;
}

export interface ElfCompanion {
  id: string;
  name: string;
  fromSettlement: string;
  role: 'scout' | 'guardian' | 'medic';
  joinedDay: number;
  hp: number;
  maxHp: number;
}

export type InterFactionStance = 'allied' | 'cooperative' | 'neutral' | 'tense' | 'hostile' | 'at_war';

export interface ElfFactionRelations {
  darkElf_village: InterFactionStance;
  darkElf_goblin: InterFactionStance;
  darkElf_highElf: InterFactionStance;
  highElf_village: InterFactionStance;
}

export interface ElfCivilizationState {
  settlements: ElfSettlement[];
  captives: ElfCaptive[];
  companions: ElfCompanion[];
  relations: ElfFactionRelations;
  activeRaidSettlementId: string | null;
  lastRaidDay: number;
  totalAbductions: number;
  worldThreatLevel: number;
  coalitionFormed: boolean;
  villageDefenseBoost: number;
  evacuationActive: boolean;
  leaderPleaActive: boolean;
}

export interface EcosystemState {
  goblinTribes: GoblinTribe[];
  captives: GoblinCaptive[];
  dragons: DragonEntity[];
  events: EcosystemEvent[];
  activeRaidTribeId: string | null;
  activeDragonDisasterId: string | null;
  nextSimDay: number;
  lastRaidDay: number;
  /** Odd-day mythological threat tracking */
  lastMythicNightDay: number;
  mythicEventActive: boolean;
  activeMythicKinds: MythicThreatKind[];
  panicMode: boolean;
  panicReason: string;
  panicPhase?: PanicPhase;
  panicRecoveryTimer?: number;
  panicThreatSources?: PanicThreatSource[];
  panicLastThreatLabel?: string;
  villagersLostToMythic: number;
  mythicSlainCount: number;
  villageDefenseScore: number;
  elfCiv?: ElfCivilizationState;
  blackMarket?: BlackMarketState;
  empire?: EmpireState;
  livingWorld?: LivingWorldState;
}

export type BlackMarketLocationKind =
  | 'dungeon'
  | 'hidden_cave'
  | 'town_outskirts'
  | 'smuggler_camp'
  | 'goblin_territory';

export type BlackMarketGoodsCategory =
  | 'rare_weapon'
  | 'rare_armor'
  | 'forbidden_artifact'
  | 'stolen_goods'
  | 'rare_potion'
  | 'secret_intel'
  | 'dungeon_map'
  | 'rare_material'
  | 'smuggled_goods';

export interface BlackMarketMerchant {
  id: string;
  name: string;
  title: string;
  species: 'human' | 'goblin' | 'dark_elf' | 'unknown';
  trust: number;
  gold: number;
  met: boolean;
  hostile: boolean;
  fearfulOfGuards: boolean;
  hp: number;
  maxHp: number;
}

export interface BlackMarketStockItem {
  id: string;
  itemId: ItemId;
  category: BlackMarketGoodsCategory;
  quantity: number;
  basePrice: number;
  demandMultiplier: number;
  isIllegal: boolean;
  isStolen: boolean;
}

export interface BlackMarketSite {
  id: string;
  name: string;
  kind: BlackMarketLocationKind;
  biome: BiomeType;
  mapTx: number;
  mapTy: number;
  linkedTribeId?: string;
  securityLevel: number; // 1-3
  guardCount: number;
  discovered: boolean;
  unlocked: boolean;
  heat: number; // 0-100 exposure risk
  raidedCooldownDays: number;
  siteStatus?: 'active' | 'raiding' | 'ruined' | 'cleaning';
  ruinHp?: number;
  cleanupProgress?: number;
  ruinedDay?: number;
  respawnDay?: number;
  lastRelocatedDay?: number;
  merchant: BlackMarketMerchant;
  stock: BlackMarketStockItem[];
  lastRestockDay: number;
  rumorHint: string;
}

export type UnifiedCaptiveSource =
  | 'goblin_raid'
  | 'village_war'
  | 'kingdom_conflict'
  | 'bandit_robbery'
  | 'world_event';

export type MarketCaptiveStatus =
  | 'held'
  | 'escorting'
  | 'returned_family'
  | 'freed'
  | 'sold_black_market';

export interface MarketCaptive {
  id: string;
  name: string;
  ageStage: 'adult' | 'elder';
  source: UnifiedCaptiveSource;
  originFaction: 'village' | 'settlement' | 'kingdom' | 'high_elf' | 'goblin' | 'traveler';
  originName: string;
  captorLabel: string;
  linkedVillagerId?: string;
  linkedEcoCaptiveId?: string;
  linkedElfCaptiveId?: string;
  linkedTribeId?: string;
  linkedMarketId?: string;
  ransomGold: number;
  blackMarketValue: number;
  dayCaptured: number;
  clueFound: boolean;
  status: MarketCaptiveStatus;
  familyNote: string;
  mapTx: number;
  mapTy: number;
}

export interface CrimeWitnessRecord {
  id: string;
  crimeType: 'stolen_trade' | 'captive_trade' | 'merchant_attack' | 'smuggling' | 'prison_break';
  description: string;
  witnessName: string;
  severity: number; // 1-3
  bountyAmount: number;
  reportTimer: number; // real seconds before reaching guards
  reported: boolean;
  silenced: boolean;
  dayCommitted: number;
}

export interface CriminalTradeRoute {
  id: string;
  name: string;
  fromLabel: string;
  toLabel: string;
  controlled: boolean;
  unlockCost: number;
  dailyIncome: number;
  riskHeat: number;
  mapTx: number;
  mapTy: number;
}

export interface CriminalJob {
  id: string;
  title: string;
  description: string;
  kind: 'smuggle_delivery' | 'gather_intel' | 'bribe_patrol' | 'rare_material';
  rewardGold: number;
  rewardInfluence: number;
  rewardRep: number;
  costItem?: ItemId;
  costCount?: number;
  goldCost?: number;
  targetMarketId?: string;
  dayPosted: number;
  completed: boolean;
}

export interface CriminalNetworkState {
  unlocked: boolean;
  reputation: number; // -100 to 100
  influence: number; // 0 to 100
  rank: 'Orang Luar' | 'Kontak' | 'Penyelundup' | 'Broker' | 'Bos Bayangan';
  hostileToPlayer: boolean;
  hideoutLevel: number; // 0-3
  hideoutTx: number;
  hideoutTy: number;
  factionRelations: {
    village: number;
    goblin: number;
    dark_elf: number;
    high_elf: number;
    military: number;
  };
  smugglerRoutes: CriminalTradeRoute[];
  jobs: CriminalJob[];
  intelCount: number;
}

export interface BlackMarketPriceBreakdown {
  unitPrice: number;
  warMult: number;
  scarcityMult: number;
  merchantMult: number;
  demandMult: number;
  diplomacyMult: number;
  reputationMult: number;
}

export interface BlackMarketState {
  sites: BlackMarketSite[];
  captives: MarketCaptive[];
  witnesses: CrimeWitnessRecord[];
  network: CriminalNetworkState;
  bountyGold: number;
  crimeHeat: number; // 0-100
  arrestsCount: number;
  rumors: string[];
  lastDailySimDay: number;
  lastInvestigationDay: number;
}

export type ImperialDistrictKind =
  | 'palace'
  | 'main_market'
  | 'noble_district'
  | 'common_housing'
  | 'barracks'
  | 'prison'
  | 'courthouse'
  | 'harbor'
  | 'government_hall';

export interface ImperialDistrict {
  id: string;
  kind: ImperialDistrictKind;
  name: string;
  description: string;
  offsetTx: number;
  offsetTy: number;
}

export type ImperialLocationKind =
  | 'capital'
  | 'trade_city'
  | 'border_fortress'
  | 'coastal_port'
  | 'desert_city'
  | 'mountain_city'
  | 'swamp_outpost';

export type RegionalBiomeKey = 'forest_meadow' | 'desert' | 'coastal' | 'mountain' | 'swamp';

export interface ImperialLocation {
  id: string;
  name: string;
  kind: ImperialLocationKind;
  region: RegionalBiomeKey;
  mapTx: number;
  mapTy: number;
  population: number;
  garrison: number;
  prosperity: number;
  oversightLevel: number; // 0-100 (weaker farther from capital)
  discovered: boolean;
  specialties: ItemId[];
}

export type OfficialRoleKind =
  | 'emperor'
  | 'royal_heir'
  | 'noble'
  | 'governor'
  | 'military_commander'
  | 'army_captain'
  | 'city_guard_chief'
  | 'tax_collector'
  | 'judge';

export interface ImperialOfficial {
  id: string;
  name: string;
  title: string;
  role: OfficialRoleKind;
  house: string;
  reputation: number; // -100..100 (public view)
  personality: 'just' | 'strict' | 'greedy' | 'ambitious' | 'compassionate' | 'cunning';
  interests: string;
  corruption: number; // 0..100 (some are truly honorable!)
  loyalty: number; // 0..100
  playerRelation: number; // -100..100
  influence: number; // 0..100
  alive: boolean;
  age: number;
}

export type CrimeType =
  | 'illegal_trade'
  | 'theft'
  | 'civilian_assault'
  | 'soldier_assault'
  | 'smuggling'
  | 'black_market_trade'
  | 'prison_escape';

export interface CrimeCharge {
  id: string;
  type: CrimeType;
  description: string;
  severity: number; // 1-5
  fineAmount: number;
  jailDays: number;
  dayCommitted: number;
  investigated: boolean;
}

export interface NpcLegalCase {
  id: string;
  npcName: string;
  npcOrigin: string;
  crimeType: CrimeType;
  description: string;
  status: 'investigating' | 'trial' | 'jailed' | 'fined' | 'acquitted';
  sentenceDays: number;
  dayStarted: number;
}

export interface PlayerPrisonState {
  jailed: boolean;
  sentenceDays: number;
  remainingDays: number;
  remainingRealSec?: number;
  fineAmount: number;
  confiscatedItems: { itemId: ItemId; count: number }[];
  escapeAttempts: number;
  prePrisonPosition?: { x: number; y: number; interiorId: string | null };
  prePrisonChunk?: { cx: number; cy: number };
  cellInteriorId?: string;
}

export interface LawState {
  wantedLevel: number; // 0-5 stars
  activeCharges: CrimeCharge[];
  investigationProgress: number; // 0-100
  courtVerdict: string | null;
  playerPrison: PlayerPrisonState;
  npcCases: NpcLegalCase[];
  totalFinesPaid: number;
}

export interface RegionalMarketPrice {
  region: RegionalBiomeKey;
  itemId: ItemId;
  supply: number; // 0-100
  demand: number; // 0-100
  basePrice: number;
}

export interface CaravanDebris {
  id: string;
  tx: number;
  ty: number;
  x: number;
  y: number;
  cargoItem: ItemId;
  facing: Direction;
  progress: number; // 0..1 cleaned by imperial workers
  createdAt: number;
  label: string;
}

export interface RegionalCaravan {
  id: string;
  name: string;
  fromLocationId: string;
  toLocationId: string;
  tx: number;
  ty: number;
  targetTx: number;
  targetTy: number;
  cargoItem: ItemId;
  cargoQty: number;
  unitPrice: number;
  speedTilesPerSec: number;
  status: 'traveling' | 'trading' | 'wrecked';
  tradeTimer: number;
  facing?: Direction;
  wheelAngle?: number;
  stridePhase?: number;
  suspensionPhase?: number;
  moving?: boolean;
  speedPx?: number;
  routeWaypoints?: { tx: number; ty: number }[];
  routeIdx?: number;
  routeSignature?: string;
  wrecked?: boolean;
  respawnTimer?: number;
  idlePhase?: number;
}

export interface RegionalEconomyState {
  markets: RegionalMarketPrice[];
  caravans: RegionalCaravan[];
  tradeRouteBonus: number;
  macroIndex?: number;
  scarcityAlerts?: { region: RegionalBiomeKey; itemId: ItemId; supply: number; day: number }[];
}

export type PoliticalRank =
  | 'Rakyat Biasa'
  | 'Kepala Desa'
  | 'Warga Terhormat'
  | 'Bangsawan Muda'
  | 'Pejabat Kerajaan'
  | 'Gubernur Provinsi'
  | 'Penasihat Kaisar'
  | 'Komandan Militer';

export type EmpirePoliticalCrisis =
  | 'none'
  | 'succession_crisis'
  | 'noble_feud'
  | 'peasant_rebellion'
  | 'civil_war';

export interface EmpireWar {
  id: string;
  opponent: string;
  kind: 'kingdom' | 'goblin' | 'civil_war' | 'rebellion';
  intensity: number; // 1-3
  dayStarted: number;
  playerJoined: boolean;
  borderShift: number; // -20..20
}

export interface PoliticsState {
  playerRank: PoliticalRank;
  politicalInfluence: number; // 0-100
  nobleSupport: number; // 0-100
  monarchName: string;
  monarchTitle: string;
  monarchAge: number;
  monarchHealth: number; // 0-100
  heirName: string;
  dynastyName: string;
  successionRisk: number; // 0-100
  crisis: EmpirePoliticalCrisis;
  activeWars: EmpireWar[];
  peaceTreaties: number;
  successionHistory: string[];
  coalitionId?: string | null;
}

export interface ImperialPatrolUnit {
  id: string;
  label: string;
  tx: number;
  ty: number;
  homeTx: number;
  homeTy: number;
  targetTx: number;
  targetTy: number;
  mission: 'patrol' | 'visit_village' | 'tax_inspect' | 'recruit' | 'reinforce';
  hp: number;
  maxHp: number;
  facingLeft: boolean;
  /** Transient 4-direction walk animation state (optional for old saves). */
  facing?: Direction;
  walkAnimTime?: number;
  isMoving?: boolean;
  lastAnimX?: number;
  lastAnimY?: number;
  stuckTimer?: number;
  sideBias?: 1 | -1;
}

export interface EmpireState {
  name: string;
  capitalId: string;
  capitalDistricts: ImperialDistrict[];
  locations: ImperialLocation[];
  officials: ImperialOfficial[];
  emperorCycle?: EmperorCycleState;
  justiceScore: number; // 0-100 (Sisi Adil)
  corruptionScore: number; // 0-100 (Sisi Gelap)
  militaryProtection: number; // 0-100
  taxRate: number; // percentage 5-35
  villageStatus: 'vassal' | 'autonomous' | 'rebellious';
  taxDueGold: number;
  nextTaxDay: number;
  empireRelation: number; // -100..100
  villageConscriptionCount: number;
  law: LawState;
  economy: RegionalEconomyState;
  politics: PoliticsState;
  patrols: ImperialPatrolUnit[];
  lastDailySimDay: number;
  warImpactNote: string;
  capitalEconomy?: CapitalEconomyState;
  cityRumors?: string[];
  cityAlertness?: number; // 0-100 subtle suspicion from repeated silent official kills
  silentOfficialKills?: number;
}

export interface WorldData {
  seed: number;
  width: number;
  height: number;
  tiles: Uint8Array;
  tileVariants: Uint8Array;
  biomes: Uint8Array;
  objects: WorldObject[];
  objectGrid: Int32Array;
  spawnX: number;
  spawnY: number;
  nextObjectId: number;
  landmarks: WorldLandmark[];
  generatedChunks?: Set<string>;
}

export interface SelectedTileInfo {
  tx: number;
  ty: number;
  valid: boolean;
  label: string | null;
  actionType: TargetInfo['actionType'] | null;
  isBuildPreview: boolean;
  isMovePreview?: boolean;
  isDemolishTarget?: boolean;
  canManageBuilding?: boolean;
  canMoveBuilding?: boolean;
  previewItem: ItemId | null;
  objectId: number | null;
  fuelPct?: number;
  hpPct?: number;
}

export interface TargetInfo {
  objectId: number | null;
  dropId?: number;
  tx: number;
  ty: number;
  label: string;
  shortLabel?: string;
  actionType:
    | 'chop'
    | 'mine'
    | 'forage'
    | 'pick_fruit'
    | 'collect_drop'
    | 'rest'
    | 'fuel'
    | 'read'
    | 'place'
    | 'eat'
    | 'fish'
    | 'drink'
    | 'till'
    | 'plant'
    | 'water'
    | 'harvest'
    | 'fertilize'
    | 'station'
    | 'chest'
    | 'treasure'
    | 'npc'
    | 'official'
    | 'sleep'
    | 'gate'
    | 'watchtower'
    | 'sit'
    | 'bench_stand'
    | 'repair'
    | 'attack'
    | 'dive'
    | 'villager'
    | 'enter_door'
    | 'exit_door'
    | 'sleep_bed'
    | 'interior_chest'
    | 'toggle_lamp'
    | 'repair_building'
    | 'world_npc'
    | 'white_mythic'
    | 'loot_tool_rack'
    | 'capital_shop'
    | 'black_market'
    | 'village_landmark'
    | 'scholar_npc'
    | 'cursed_witch_trade'
    | 'cursed_witch_hut'
    | 'swamp_trap_pickup'
    | 'free_elf_captive'
    | 'ask_patrol_help'
    | 'royal_leader';
  station?: StationType;
  chestId?: string;
  villagerId?: string;
  worldNpcId?: string;
  interiorId?: string;
  furnitureId?: string;
  buildingId?: number;
  shopPlotId?: string;
  blackMarketSiteId?: string;
  villageLandmarkId?: string;
  witchId?: string;
  witchHutId?: string;
  trapId?: string;
  elfSettlementId?: string;
  patrolIndex?: number;
  royalLeaderKey?: string;
  exitWorldX?: number;
  exitWorldY?: number;
}

export interface AttackTargetInfo {
  kind: 'stalker' | 'monster' | 'goblin' | 'dragon' | 'elf' | 'guard' | 'divine' | 'witch' | 'official';
  id: string | number;
  label: string;
  x: number;
  y: number;
  hpPct: number;
  dist: number;
  isHostile: boolean;
}

export interface JournalState {
  items: ItemId[];
  crops: CropId[];
  monsters: MonsterKind[];
  biomes: BiomeType[];
  fishCaught: number;
  totalHarvested: number;
  totalCrafted: number;
  totalSlain: number;
  nightsSurvived: number;
  divesCompleted: number;
  bossesDefeated: number;
  stalkerSurvived: number;
  donatedMaterials: number;
  tradesCompleted: number;
}

export interface HudSnapshot {
  mode: GameMode;
  day: number;
  season: Season;
  weather: WeatherType;
  minute: number;
  timeString: string;
  phaseLabel: 'Dawn' | 'Morning' | 'Afternoon' | 'Evening' | 'Night';
  isNight: boolean;
  timeSpeed: number;
  lowFx: boolean;
  sakuraRainEnabled?: boolean;
  stage: GameStage;
  biome: BiomeType;
  inSafeZone: boolean;
  sitting: boolean;
  lookoutActive: boolean;
  isSwimming: boolean;
  inShallowWater: boolean;
  isDiving: boolean;
  oxygen: number;
  maxOxygen: number;
  inBoat: boolean;
  hasBoat: boolean;
  stalkerDistance: number | null;
  stalkerBehavior: StalkerBehavior | null;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  mana: number;
  maxMana: number;
  hunger: number;
  maxHunger: number;
  thirst: number;
  maxThirst: number;
  defense: number;
  coins: number;
  waterCanCharges: number;
  maxWaterCanCharges: number;
  inventory: (InventorySlot | null)[];
  equipment: EquipmentState;
  selectedSlot: number;
  selectedTile: SelectedTileInfo | null;
  targetLabel: string | null;
  targetShortLabel: string | null;
  targetAction: TargetInfo['actionType'] | null;
  canInteract: boolean;
  attackTargetLabel: string | null;
  attackTargetHpPct: number | null;
  canAttack: boolean;
  attackReady: boolean;
  nearbyStations: StationType[];
  activeCraftingStation: StationType | null;
  activeInterior: {
    id: string;
    name: string;
    ownerType: 'village' | 'player' | 'npc';
    houseType: string;
    level: number;
    hasSpouse: boolean;
    childCount: number;
  } | null;
  sleepPrompt: {
    bedQuality: BedQuality;
    bedLabel: string;
    hpGainPct: number;
    staminaGainPct: number;
    blockedReason: string | null;
  } | null;
  family: FamilyState;
  playerHouseCount: number;
  buildModeItem: ItemId | null;
  interactionMode: InteractionMode;
  movingBuilding: { type: ObjectType; label: string } | null;
  demolishPrompt: DemolishPromptState | null;
  civilization: CivilizationState;
  ecosystem?: EcosystemState;
  activeDragonAlert?: {
    name: string;
    kind: DragonKind;
    distTiles: number;
    hp: number;
    maxHp: number;
    attackActive: boolean;
  } | null;
  activePanicAlert?: {
    active: boolean;
    phase: PanicPhase;
    reason: string;
    threatCount: number;
    defenseScore: number;
    isOddDay: boolean;
    recoveryRemaining: number;
    threatSources: PanicThreatSource[];
  } | null;
  worldLandmarks?: WorldLandmark[];
  mapSettings: MapSettings;
  fishingActive: boolean;
  dodgeReady: boolean;
  surrenderGuardPrompt?: {
    guardId: string;
    guardName: string;
    wantedLevel: number;
    bountyGold: number;
  } | null;
  skyRealmHud?: {
    active: boolean;
    portalDist: number;
    hitsTaken: number;
    escapeCount: number;
  } | null;
  weddingCutscene?: {
    active: boolean;
    spouseName: string;
  } | null;
  dragonHatchling?: DragonHatchlingState | null;
  invisibleShield?: {
    active: boolean;
    remaining: number;
    maxDuration: number;
    hitsRemaining: number;
    maxHits: number;
    cooldown: number;
  };
  centurySkipHud?: {
    active: boolean;
    dayProgress: number;
    targetDays: number;
    summary: CenturySkipSummary | null;
  } | null;
  toast: { id: number; text: string } | null;
  banner: RewardBanner | null;
  activity: ActivityBar | null;
  appearance: PlayerAppearance;
  skills: SkillsState;
  quests: Record<string, QuestProgress>;
  achievements: Record<string, AchievementProgress>;
  journal: JournalState;
  markers: MapMarker[];
  openChestId: string | null;
  openChestIsVillage: boolean;
  chestInventory: (InventorySlot | null)[];
  npcDialogue: { name: string; text: string } | null;
  activeVillager: Villager | null;
  activeWorldNpc: ActiveWorldNpcSnapshot | null;
  activeBlackMarketSiteId?: string | null;
  activeRoyalSummitLeaderKey?: string | null;
  isRoyalSummitDay?: boolean;
  activeWitchTrade?: { witchId: string; witchName: string } | null;
  activeNoticeBoardLandmarkId?: string | null;
  noticeBoardContractDoneToday?: boolean;
  noticeBoardContract?: { item: ItemId; qty: number; rewardGold: number };
  villageExtras?: VillageExtrasState;
  villageFestivalActive?: boolean;
  activeCapitalShop?: {
    plot: CapitalShopPlot;
    commodity: CommodityMarketEntry;
    routeHealth: number;
    marketAvgPrice: number;
    shopRefPrice: number;
    priceStatus: 'mahal' | 'kompetitif' | 'laris';
    priceStatusLabel: string;
    salesFactor: number;
    isOpen: boolean;
    openReason: string;
    ownerNpc?: { id: string; name: string; wealth: number; stallName: string } | null;
    availableStaff: { source: 'villager' | 'npc'; entityId: string; name: string; label: string; isFollowing?: boolean }[];
    inventoryCounts: Record<CommodityCategory, number>;
    bagItems: {
      itemId: ItemId;
      name: string;
      count: number;
      category: CommodityCategory;
      baseSellPrice: number;
      estUnitPrice: number;
    }[];
    stockItems: {
      itemId: ItemId;
      name: string;
      qty: number;
      category: CommodityCategory;
      estUnitPrice: number;
    }[];
    playerWealth: number;
    playerRank: MerchantRankDef;
    nextRank: MerchantRankDef | null;
    playerPosition: number;
    leaderboard: MerchantLeaderboardEntry[];
    rivals: RivalMerchant[];
  } | null;
  fiveGodsTitle?: string | null;
  banditSummary?: {
    totalCaravansRaided: number;
    totalBanditsDefeated: number;
    generation: number;
    units: { id: string; name: string; ageDays: number; maxAgeDays: number; isChild: boolean; aggro: boolean }[];
  };
  villageSummary: {
    wood: number;
    stone: number;
    planks: number;
    food: number;
    iron: number;
    crystal: number;
    gold: number;
    level: number;
    reputation: number;
    tradeBanned: boolean;
    raidActive: boolean;
    raidWarning: boolean;
    buildingsTotal: number;
    buildingsComplete: number;
    buildingsDamaged: number;
    activeBuilds: { id: number; type: VillageBuildingType; stage: number; progress: number; hp: number; maxHp: number }[];
    buildingsList: { id: number; type: VillageBuildingType; stage: number; progress: number; hp: number; maxHp: number }[];
    villagerCount: number;
    guardCount: number;
    guardianCount: number;
    guardianProject: GuardianProject;
    criminalRecord?: CriminalRecord;
    farmerGardenCells?: number;
    cemeteryCount?: number;
    heroGravesCount?: number;
    localEconomy?: LocalEconomyState;
    activeFuneralMessage?: string | null;
  };
  villagersList: Villager[];
  seed: number;
  muted: boolean;
  hasSave: boolean;
  saveStatus: SaveStatus;
  saveError: string | null;
  lastSavedAt: number | null;
  activeSaveSlot: SaveSlotId;
  saveSlots: SaveSlotMeta[];
  loadError: string | null;
  loadErrorSlotId: SaveSlotId | null;
  loadErrorHasBackup: boolean;
  worldName: string;
  playerName: string;
  playTimeSeconds: number;
  pendingTrade: PendingTrade | null;
  tradeProcessing: boolean;
  magic: MagicState;
  activeGhosts: GhostUnit[];
  maxActiveGhosts: number;
  tileX: number;
  tileY: number;
  worldWidth: number;
  worldHeight: number;
  hasDemension?: boolean;
  mountainTeleportUnlocked?: boolean;
  mountainTeleportCooldown?: number;
  demonGodContractState?: DemonGodContractState;
  isContractedWithDemonGod?: boolean;
  hasDemonGodContract?: boolean;
  contractCancelledCount?: number;
  demonAbductionState?: DemonAbductionState;
  contractKillCount?: number;
  fiveGodsDuelState?: FiveGodsDuelState;
  demonDuelImmortal?: boolean;
  demonDuelEnergy?: number;
  demonDuelMaxEnergy?: number;
  fiveGodsDuelAliveCount?: number;
  fiveGodsDuelTotalHp?: number;
  fiveGodsDuelMaxHp?: number;
  globalFearActive?: boolean;
  fiveGodsDefeatedDay?: number | null;
  worldOutcastCurse?: boolean;
  doomCountdownDays?: number | null;
  demonRealmState?: DemonRealmState;
  ogreVillageState?: OgreVillageState;
  isOgreKing?: boolean;
  ogreCoalition?: boolean;
  conqueredTerritories?: string[];
  nearOgreVillage?: boolean;
  hasSwampBoots?: boolean;
  inSwampMud?: boolean;
  royalGuardsActiveCount?: number;
  restoreEnergyBlockCount?: number;
  hasRelicDevil?: boolean;
  ghostDemonActive?: boolean;
  ghostDemonNearby?: boolean;
  ghostDemonHp?: number;
  ghostDemonMaxHp?: number;
  demonEndingState?: DemonEndingState;
  activeBarn?: ActiveBarnSnapshot | null;
  roadNetwork?: {
    totalSegments: number;
    intactSegments: number;
    damagedSegments: number;
    buriedSegments: number;
    disconnectedVillages: string[];
    homeConnected: boolean;
    activeWorkers: number;
    flareBoostRemaining: number;
    tornadoActive: boolean;
    floodIntensity: number;
    inFloodZone: boolean;
    hasMudBoots: boolean;
    hasStormCloak: boolean;
    hasMiniRaft: boolean;
  };
  worldId?: 'overworld' | 'spirit_realm';
  spiritRealm?: {
    active: boolean;
    worldId: 'overworld' | 'spirit_realm';
    regionId: string;
    regionName: string;
    spiritGateUnlocked: boolean;
    spiritEssence: number;
    spiritDay: number;
    spiritMinute: number;
    reputation: number;
    tigerAllyUnlocked: boolean;
    palaceUnlocked: boolean;
    bossDefeated: boolean;
    bossEnding: 'peace' | 'hostile' | 'ally' | null;
    bossHp: number;
    bossMaxHp: number;
    bossPhase: number;
    discoveredZones: string[];
    quests: {
      id: string;
      npcId: string;
      title: string;
      desc: string;
      progress: number;
      target: number;
      completed: boolean;
      rewarded: boolean;
      rewardText: string;
    }[];
    nearGate: boolean;
    isNight: boolean;
    modalMode: 'none' | 'gate_ritual' | 'npc_dialog' | 'shop' | 'boss' | 'journal';
    activeNpcId: string | null;
  };
}

export interface PerfSnapshot {
  fps: number;
  frameMs: number;
  updateMs: number;
  renderMs: number;
  loadedChunks: number;
  visibleChunks: number;
  totalObjects: number;
  visibleObjects: number;
  villagersActive: number;
  villagersTotal: number;
  monstersActive: number;
  monstersTotal: number;
  animalsActive: number;
  animalsTotal: number;
  crittersActive: number;
  particlesActive: number;
  particlePoolSize: number;
  floatingTextsActive?: number;
  effectsActive?: number;
  worldNpcsActive?: number;
  worldNpcsTotal?: number;
  pathReplansPerTick?: number;
  dropsActive: number;
  biome: BiomeType;
}

export interface SaveDataV3 {
  version: 3;
  seed: number;
  day: number;
  season: Season;
  weather: WeatherType;
  minute: number;
  playerX: number;
  playerY: number;
  hp: number;
  stamina: number;
  hunger: number;
  thirst: number;
  coins: number;
  waterCanCharges: number;
  appearance: PlayerAppearance;
  inventory: (InventorySlot | null)[];
  equipment: EquipmentState;
  selectedSlot: number;
  removedObjectKeys: string[];
  addedObjects: { type: ObjectType; tx: number; ty: number; variant: number; chestId?: string; hp?: number; isOpen?: boolean; fuel?: number; lit?: boolean }[];
  modifiedTiles: { tx: number; ty: number; tile: TileType }[];
  depletedBushes: { tx: number; ty: number; regrowDay: number }[];
  openedChests: string[];
  campfireFuels: { tx: number; ty: number; fuel: number }[];
  farmPlots: FarmPlot[];
  chests: Record<string, (InventorySlot | null)[]>;
  skills: SkillsState;
  quests: Record<string, QuestProgress>;
  journal: JournalState;
  markers: MapMarker[];
}

export interface SaveDataV4 extends Omit<SaveDataV3, 'version'> {
  version: 4;
  timeSpeed: number;
  lowFx: boolean;
  hasBoat: boolean;
  achievements: Record<string, AchievementProgress>;
  village: VillageState;
  interiors?: Record<string, HouseInterior>;
  family?: FamilyState;
  civilization?: CivilizationState;
  ecosystem?: EcosystemState;
  discoveredChunks?: string[];
  mapSettings?: MapSettings;
  activeInteriorId?: string | null;
  outdoorPos?: { x: number; y: number } | null;
}

export type SaveSlotId = 1 | 2 | 3;

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'failed';

export interface SaveSlotMeta {
  slotId: SaveSlotId;
  worldName: string;
  playerName: string;
  playerLevel: number;
  magicLevel: number;
  activeGhostCount: number;
  locationLabel: string;
  tileX: number;
  tileY: number;
  biome: BiomeType;
  day: number;
  season: Season;
  timeString: string;
  playTimeSeconds: number;
  lastSavedAt: number;
  schemaVersion: number;
  hasBackup: boolean;
  corrupted?: boolean;
  error?: string;
}

export type TradeStatus = 'idle' | 'pending' | 'confirmed' | 'cancelled' | 'failed';

export type PendingTradeKind =
  | 'buy_villager'
  | 'buy_shop'
  | 'sell_slot'
  | 'buy_goblin'
  | 'buy_world_npc'
  | 'sell_world_npc';

export interface PendingTrade {
  id: string;
  kind: PendingTradeKind;
  itemId: ItemId;
  quantity: number;
  maxQuantity: number;
  unitPrice: number;
  totalPrice: number;
  currentGold: number;
  resultingGold: number;
  inventorySlotIdx?: number;
  remainingItemCount?: number;
  villagerId?: string;
  worldNpcId?: string;
  tribeId?: string;
  merchantName: string;
  stockAvailable?: number;
  isRareOrImportant: boolean;
  requiresExtraConfirm: boolean;
  warningReasons: string[];
  status: TradeStatus;
  errorMessage?: string;
}

export type GhostKind = 'soldier' | 'archer' | 'knight' | 'mage';

export type GhostCommand = 'follow' | 'defend' | 'attack';

export interface GhostUnit {
  id: string;
  kind: GhostKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  defense: number;
  damage: number;
  range: number;
  attackCooldown: number;
  hurtTimer: number;
  animTime: number;
  dir: Direction;
  remainingDuration: number;
  maxDuration: number;
  command: GhostCommand;
  defendX: number;
  defendY: number;
  targetMonsterId: number | null;
  targetGoblinId: number | null;
  targetStalker?: boolean;
  targetElfId?: number | null;
  targetDragonId?: string | null;
  aiTimer: number;
  summonAnimTimer: number;
  active: boolean;
}

export interface SerializedGhostUnit {
  id: string;
  kind: GhostKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  defense: number;
  damage: number;
  range: number;
  dir: Direction;
  remainingDuration: number;
  maxDuration: number;
  command: GhostCommand;
  defendX: number;
  defendY: number;
}

export interface GhostProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  color: string;
  radius: number;
  aoeRadius: number;
  life: number;
  maxLife: number;
  kind: 'arrow' | 'orb';
}

export interface MagicState {
  level: number;
  xp: number;
  maxManaBonus: number;
  unlockedGhosts: GhostKind[];
  runes: string[];
  books: string[];
  artifacts: string[];
  cooldowns: Record<GhostKind, number>;
  globalCooldown: number;
  command: GhostCommand;
  defendX: number | null;
  defendY: number | null;
  totalSummoned: number;
  totalKillsByGhosts: number;
}

export interface SerializedMonster {
  id: number;
  kind: MonsterKind;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  hp: number;
  maxHp: number;
  dir: Direction;
  aggro: boolean;
}

export interface SaveDataV5 extends Omit<SaveDataV4, 'version'> {
  version: 5;
  worldName: string;
  playerName: string;
  /** Optional saved world dimensions so legacy 384x384 saves never shift when default world size expands */
  worldWidth?: number;
  worldHeight?: number;
  playTimeSeconds: number;
  savedAt: number;
  mana: number;
  maxMana: number;
  magic: MagicState;
  activeGhosts: SerializedGhostUnit[];
  monsters?: SerializedMonster[];
  npcPos?: { x: number; y: number };
  initialSpawn?: { x: number; y: number };
  homeVillageSpawn?: { x: number; y: number };
  royalGuards?: RoyalGuardSaveRecord[];
  emperorCycle?: EmperorCycleState;
  coalitionId?: string | null;
  hasDemension?: boolean;
  hasGivenWhiteMythicGift?: boolean;
  whiteMythicCooldown?: number;
  whiteFairySpawnedDay?: number;
  whiteFairyClaimedDay?: number;
  lastFairyDay?: number;
  fairyClaimedDay?: number;
  fairyRolledDay?: number;
  fairyEligibleToday?: boolean;
  rareMobDay?: number;
  rareMobSpawnedCount?: number;
  lastRareMobSpawnDay?: number;
  lastRareMobCooldownUntil?: number;
  mountainTeleportUnlocked?: boolean;
  demonGodContractState?: DemonGodContractState;
  contractKillCount?: number;
  fiveGodsDuelState?: FiveGodsDuelState;
  globalFearActive?: boolean;
  fiveGodsDefeatedDay?: number | null;
  worldOutcastCurse?: boolean;
  restoreEnergyBlocks?: RestoreEnergyBlock[];
  hasRelicDevil?: boolean;
  ghostDemonId?: string | null;
  demonEndingState?: DemonEndingState;
  demonRealmState?: DemonRealmState;
  isOgreKing?: boolean;
  ogreCoalition?: boolean;
  conqueredTerritories?: string[];
  ogreVillageState?: OgreVillageState;
  elderDead?: boolean;
  buildingDamages?: { tx: number; ty: number; hp: number; maxHp: number; burningTimer?: number }[];
  unlockedInteriorChests?: string[];
  lootedToolRacks?: string[];
  enteredAbandonedHouses?: string[];
  ranch?: unknown; // kept optional for backward compatibility with old saves
  livestockBarns?: Record<string, BarnAnimal[]>;
  livestockBarnMeta?: Record<string, BarnMetaState>;
  wildCaptureCooldown?: number;
  livestockStock?: BarnLivestockStock;
  barnCapacityBonus?: number;
  roadSegments?: { id: string; status: 'intact' | 'damaged' | 'buried'; repairProgress: number }[];
  /** Optional sparse road tile conditions: [tileIdx, 1=damaged | 2=snow_drift | 3=leaf_pile] */
  roadTileConditions?: [number, 1 | 2 | 3][];
  floodIntensity?: number;
  tornadoCooldown?: number;
  worldId?: 'overworld' | 'spirit_realm';
  spiritRealm?: Record<string, unknown>;
  /** Optional road bandit ecosystem state (max 3 active, 5-day generation cycle) */
  banditState?: BanditState;
  /** Optional hatched baby dragon companion granting extra inventory/trade capacity */
  dragonHatchling?: DragonHatchlingState | null;
  /** Optional active Imperial Official village visit event */
  officialVisit?: OfficialVisitState | null;
  /** Bonus blessing title earned from the Five Gods of Light */
  fiveGodsTitle?: string | null;
  /** Optional village extras (daily contracts, festival, guard pet, swamp traps, caravan escort) */
  villageExtras?: VillageExtrasState;
  /** Optional cursed witch villager lifecycle, huts & emperor crisis state */
  cursedWitchState?: Record<string, unknown>;
}

export interface BanditLootEntry {
  item: ItemId;
  count: number;
}

export interface BanditUnit {
  id: string;
  x: number;
  y: number;
  campX: number;
  campY: number;
  hp: number;
  maxHp: number;
  ageDays: number;
  /** Non-combatant camp child awaiting maturity (3 days after spawning at parent age 2) */
  isChild: boolean;
  /** Whether this adult bandit already spawned 1 child at age 2 */
  spawnedChild: boolean;
  /** World day when a child matures into an active road bandit */
  maturesAtDay: number;
  /** World day this bandit was born/spawned */
  bornDay: number;
  /** Looted cargo transferred from slain merchants/caravans */
  loot: BanditLootEntry[];
  coins: number;
  atkCd: number;
  hurtTimer: number;
  facingLeft: boolean;
  dir: Direction;
  roamAngle: number;
  roamTimer: number;
  /** Patrol waypoint along a trade route */
  targetX: number;
  targetY: number;
  raidSimCd: number;
  name: string;
  /** True only after player attacks/damages this bandit */
  aggroToPlayer?: boolean;
  /** Cooldown for Ninja Shadow Step teleport (3-4s) */
  shadowStepCd?: number;
  /** Continuous walk/run animation phase */
  walkPhase?: number;
  isMoving?: boolean;
  /** Brief smoke vanish/reappear flash timer */
  smokeFlashTimer?: number;
  /** Transient 4-direction walk animation state (optional for old saves). */
  facing?: Direction;
  walkAnimTime?: number;
  lastAnimX?: number;
  lastAnimY?: number;
}

export interface OfficialGuardUnit {
  id: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  facingLeft: boolean;
  walkPhase: number;
  isMoving: boolean;
  atkCd: number;
  stuckTimer: number;
  lastX: number;
  lastY: number;
  /** Transient 4-direction walk animation state (optional for old saves). */
  facing?: Direction;
  walkAnimTime?: number;
  lastAnimX?: number;
  lastAnimY?: number;
}

export interface OfficialVisitState {
  active: boolean;
  id: string;
  name: string;
  title: string;
  /** 0-100 corruption/evil index (>= 65 counts as high corruption for 5 Gods of Light reward) */
  corruption: number;
  taxDemandGold: number;
  clueLine: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  hurtTimer: number;
  facingLeft: boolean;
  walkPhase: number;
  isMoving: boolean;
  /** Current patrol phase: plaza welcome carpet or quieter village edge */
  phase: 'plaza' | 'edge';
  phaseTimer: number;
  durationLeft: number;
  targetX: number;
  targetY: number;
  guards: OfficialGuardUnit[];
  spawnDay: number;
  nextEligibleDay: number;
  dead: boolean;
  alarmTriggered: boolean;
  talkedCount: number;
}

export interface BanditState {
  units: BanditUnit[];
  nextId: number;
  lastDayProcessed: number;
  totalCaravansRaided: number;
  totalBanditsDefeated: number;
}

export type DragonHatchlingMode = 'follow' | 'guard';

export interface DragonHatchlingState {
  active: boolean;
  name: string;
  kind: DragonKind;
  bonusSlots: number;
  hatchedDay: number;
  x: number;
  y: number;
  facingLeft: boolean;
  /** Optional behavior mode (defaults to 'follow' for old saves) */
  mode?: DragonHatchlingMode;
  /** Optional world anchor when mode is 'guard' */
  guardX?: number;
  guardY?: number;
  /** Optional breath attack cooldown in seconds */
  attackCooldown?: number;
}

// ============================================================
// Living World Expansion: Persistent NPCs, Diplomacy, Moral Alignment,
// Secret Intel, Theft, Honors, Defenses, Supernatural Entities & Kingdoms
// ============================================================

export type RegionalNpcRole =
  | 'merchant'
  | 'blacksmith'
  | 'armorer'
  | 'farmer'
  | 'rancher'
  | 'guard'
  | 'soldier'
  | 'commander'
  | 'hunter'
  | 'adventurer'
  | 'healer'
  | 'alchemist'
  | 'artisan'
  | 'worker'
  | 'noble'
  | 'official'
  | 'traveler'
  | 'wandering_trader';

export type FactionId =
  | 'empire'
  | 'kingdom_crestfall'
  | 'kingdom_silvervale'
  | 'village'
  | 'goblin'
  | 'high_elf'
  | 'dark_elf';

export type MoralLabel = 'baik' | 'netral' | 'jahat' | 'anti_hero';

export type SecretDocId =
  | 'doc_defense_map'
  | 'doc_army_plan'
  | 'doc_trade_intel'
  | 'doc_official_list'
  | 'doc_fortress_weakness'
  | 'doc_weapon_blueprint'
  | 'doc_conflict_intel';

export type DefenseStructureKind =
  | 'watchtower'
  | 'archer_tower'
  | 'stone_fort'
  | 'defense_wall'
  | 'iron_gate'
  | 'barricade'
  | 'spike_trap'
  | 'guard_post'
  | 'magic_tower'
  | 'siege_cannon'
  | 'shelter';

export interface RegionalNpc {
  id: string;
  name: string;
  role: RegionalNpcRole;
  faction: FactionId;
  locationId: string;
  homeBuilding: string;
  gold: number;
  inventory: { item: ItemId; count: number; quality: 'biasa' | 'bagus' | 'langka' | 'legendaris' }[];
  scheduleActivity: string;
  need: string;
  personalGoal: string;
  playerAttitude: number; // -100..100
  relationships: { npcId: string; name: string; bond: 'keluarga' | 'sahabat' | 'rekan' | 'saingan' }[];
  travelTargetId?: string;
  alive: boolean;
  lastTalkDay?: number;
}

export interface SmallKingdom {
  id: 'kingdom_crestfall' | 'kingdom_silvervale';
  name: string;
  ruler: string;
  title: string;
  specialty: string;
  mapTx: number;
  mapTy: number;
  population: number;
  troops: number;
  economyScore: number;
  personality: 'terhormat' | 'dagang' | 'tertutup' | 'waspada';
  discovered: boolean;
}

export interface UnifiedFactionState {
  id: FactionId;
  name: string;
  leader: string;
  territory: string;
  population: number;
  troops: number;
  economyScore: number;
  playerRelation: number; // -100..100
  bountyGold: number;
  personality: string;
  status: 'sekutu' | 'ramah' | 'netral' | 'waspada' | 'musuh';
}

export interface ImperialHonorState {
  medals: string[];
  titles: string[];
  activeTitle: string | null;
  heroAuraExpiresDay: number; // 4 game days temporary aura after earning award
  nobleFacilityAccess: boolean;
  dragonsAwarded: string[];
  supernaturalAwarded: string[];
  totalRewardsGold: number;
}

export interface TheftTarget {
  id: string;
  name: string;
  faction: FactionId;
  locationName: string;
  lockLevel: 1 | 2 | 3; // 1 = mudah, 2 = sedang, 3 = berat
  locked: boolean;
  lootItem: ItemId;
  lootGold: number;
  riskPercent: number;
  witnessName: string;
  robbedDay?: number;
  cooldownDays: number;
}

export interface DefenseStructureState {
  id: string;
  kind: DefenseStructureKind;
  name: string;
  hp: number;
  maxHp: number;
  attackPower: number;
  armorBonus: number;
  capacity: number;
  mannedBy: string;
  built: boolean;
  costWood: number;
  costStone: number;
  costIron: number;
  costGold: number;
  effectLabel: string;
}

export interface SupernaturalEncounter {
  kind:
    | 'ancient_spirit'
    | 'shadow_wraith'
    | 'arcane_beast'
    | 'forest_guardian'
    | 'void_creature'
    | 'phantom_knight'
    | 'celestial_creature';
  name: string;
  biomeLabel: string;
  rarityLabel: 'Sangat Langka' | 'Mitos';
  exclusiveDrop: ItemId;
  kills: number;
  lastSeenDay: number;
  cooldownDays: number;
  active: boolean;
  mapTx?: number;
  mapTy?: number;
  magicTrait: string;
}

export type WorldNpcRole =
  | 'village_chief'
  | 'emperor'
  | 'monarch'
  | 'royal'
  | 'noble'
  | 'minister'
  | 'official'
  | 'soldier'
  | 'guard'
  | 'farmer'
  | 'hunter'
  | 'merchant'
  | 'food_seller'
  | 'weaponsmith'
  | 'alchemist'
  | 'wandering_trader'
  | 'blacksmith'
  | 'woodcutter'
  | 'fisherman'
  | 'cook'
  | 'artisan'
  | 'priest'
  | 'adventurer'
  | 'citizen'
  | 'child'
  | 'elf_archer'
  | 'elf_mage'
  | 'elf_ranger'
  | 'goblin_trader'
  | 'goblin_warrior'
  | 'goblin_thief'
  | 'goblin_chief';

export type WorldNpcPersonality = 'friendly' | 'greedy' | 'cautious' | 'brave' | 'lazy' | 'curious';

export type WorldNpcActivity =
  | 'walking'
  | 'working'
  | 'trading'
  | 'eating'
  | 'resting'
  | 'socializing'
  | 'praying'
  | 'sleeping'
  | 'fleeing'
  | 'defending'
  | 'traveling'
  | 'patrolling'
  | 'gathering'
  | 'lighting';

export interface NpcQuestState {
  id: string;
  title: string;
  desc: string;
  itemId: ItemId;
  needed: number;
  rewardGold: number;
  rewardRep: number;
  accepted: boolean;
  done: boolean;
}

export interface NpcMemoryState {
  timesTalked: number;
  tradesDone: number;
  helpedCount: number;
  giftsReceived: number;
  lastAction?: string;
  witnessedTrespass?: boolean;
  witnessedCrime?: boolean;
}

export interface ActiveWorldNpcSnapshot {
  npc: SettlementNpcEntity;
  roleLabel: string;
  factionLabel: string;
  settlementName: string;
  canTrade: boolean;
  tradeLockReason: string | null;
  diplomacyRelation: number;
  discountPct: number;
  greeting: string;
  familyNames: string[];
  shopEntries: {
    item: ItemId;
    count: number;
    buyPrice: number;
    sellPrice: number;
    isSpecialty: boolean;
    trend?: PriceTrendStatus;
    deltaPct?: number;
    routeStatus?: VillageRouteStatus;
    trendReason?: string;
  }[];
  marketTrend?: {
    trend: PriceTrendStatus;
    deltaPct: number;
    routeStatus: VillageRouteStatus;
    reason: string;
  };
  canBuyAsSlave?: boolean;
  slaveBuyPrice?: number;
  slaveLockReason?: string | null;
}

export type RoadMerchantArchetype =
  | 'forest_herbs'
  | 'mine_tools'
  | 'village_food'
  | 'desert_caravan'
  | 'winter_supply';

export interface SettlementNpcEntity {
  id: string;
  name: string;
  role: WorldNpcRole;
  settlementId: string;
  settlementKind: 'player_village' | 'village' | 'empire' | 'kingdom' | 'high_elf' | 'dark_elf' | 'goblin';
  faction: FactionId;
  age: number; // in-game years (simulated slowly)
  lifeStage: 'child' | 'adult' | 'elder';
  familyId: string;
  spouseId?: string;
  /** Home tile coordinates inside settlement */
  homeTx: number;
  homeTy: number;
  /** Work tile coordinates inside settlement */
  workTx: number;
  workTy: number;
  /** Current world pixel coordinates (persisted across visits!) */
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facingLeft: boolean;
  animTime: number;
  activity: WorldNpcActivity;
  activityTimer: number;
  speechText?: string;
  speechTimer?: number;
  /** If migrating/traveling between settlements */
  destinationSettlementId?: string;
  isRefugee?: boolean;
  gold: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  /** Visual appearance customization */
  skinColor: string;
  hairColor: string;
  tunicColor: string;
  accentColor: string;
  /** Dynamic personality, lighting behavior, trading, social memory & quests */
  personality?: WorldNpcPersonality;
  carryingTorch?: boolean;
  homeLampLit?: boolean;
  lightingTask?: 'light_lamp' | 'extinguish_lamp' | 'light_torch' | null;
  friendship?: number;
  shopStock?: VillagerShopEntry[];
  restockDay?: number;
  memory?: NpcMemoryState;
  activeQuest?: NpcQuestState | null;
  disposition?: GoblinDisposition;
  grudgeAgainstPlayer?: number;
  isIndoors?: boolean;
  isRoadMerchant?: boolean;
  roadMerchantArchetype?: RoadMerchantArchetype;
  supplyRunTargetId?: string;
  supplyRunItem?: ItemId;
}

export interface WorldPopulationEvent {
  id: string;
  day: number;
  kind: 'birth' | 'growth' | 'death' | 'migration' | 'refugee' | 'trade' | 'diplomacy';
  title: string;
  detail: string;
  settlementId: string;
}

export interface WorldPopulationState {
  npcs: SettlementNpcEntity[];
  populatedSettlementIds: string[];
  events: WorldPopulationEvent[];
  stats: {
    births: number;
    deaths: number;
    migrations: number;
    refugees: number;
    marriages: number;
  };
  lastDayProcessed: number;
  nextNpcSeq: number;
}

export interface LivingWorldState {
  npcs: RegionalNpc[];
  kingdoms: SmallKingdom[];
  factions: UnifiedFactionState[];
  diplomacyMatrix: Record<FactionId, Record<FactionId, number>>;
  moralAlignment: {
    score: number; // -100..100
    label: MoralLabel;
    goodDeeds: number;
    evilDeeds: number;
    goodRep?: number;
    evilRep?: number;
    identityLabel?: string;
    isAntiHero?: boolean;
  };
  honors: ImperialHonorState;
  readDocuments: SecretDocId[];
  discoveredIntel: string[];
  theftTargets: TheftTarget[];
  defenses: DefenseStructureState[];
  supernatural: SupernaturalEncounter[];
  lastSimDay: number;
  totalStolenGold: number;
  totalStolenItems: number;
  worldPopulation?: WorldPopulationState;
  grudges?: SocialGrudgeRecord[];
  rumors?: WorldRumorEntry[];
}

export interface SocialGrudgeRecord {
  id: string;
  victimName: string;
  kind: 'murder' | 'abduction' | 'enslavement' | 'assault';
  familyId?: string;
  relativeIds: string[];
  settlementId: string;
  day: number;
  intensity: number;
  resolved?: boolean;
}

export interface WorldRumorEntry {
  id: string;
  day: number;
  text: string;
  kind: 'economy' | 'grudge' | 'politics' | 'weather';
}

// ============================================================
// Simple Enterable Bangunan Ternak (Ayam, Sapi, Domba)
// ============================================================

export type BarnAnimalSpecies = 'chicken' | 'cow' | 'sheep';
export type BarnFeedItemId = 'leaf' | 'wildflower' | 'animal_feed' | 'premium_feed';
export type BarnMeatItemId = 'chicken_meat' | 'beef' | 'mutton' | 'raw_meat' | 'salted_meat' | 'smoked_meat';
export type BarnRawMeatId = 'chicken_meat' | 'beef' | 'mutton' | 'raw_meat';
export type BarnTradeItemId = BarnMeatItemId | 'cured_hide' | 'wool' | 'egg' | 'milk' | 'human_flesh';
export type BarnTradeChannel = 'empire' | 'black_market' | 'ogre' | 'villager';
export type BarnGrowthStage = 'young' | 'growing' | 'adult';
export type BarnProductQuality = 'rendah' | 'normal' | 'prima';

export interface BarnAnimal {
  id: string;
  species: BarnAnimalSpecies;
  name: string;
  fed: number; // how many feed points accumulated
  feedsNeeded: number; // ready to harvest when fed >= feedsNeeded
  ready: boolean;
  addedDay: number;
  seed: number;
  // Extended lifecycle & quality fields (optional in old saves, normalized on load)
  growthStage?: BarnGrowthStage;
  weightKg?: number;
  health?: number; // 0-100
  sick?: boolean;
  qualityPoints?: number;
  quality?: BarnProductQuality;
  sex?: 'M' | 'F';
  breedCooldownDay?: number;
  isOffspring?: boolean;
  variant?: 'normal' | 'swamp' | 'exotic';
}

export interface BarnLivestockStock {
  chicken: number;
  cow: number;
  sheep: number;
  lastRestockDay: number;
  exoticStock: {
    chicken: number;
    cow: number;
    sheep: number;
    lastRestockDay: number;
  };
}

export interface BarnMetaState {
  cleanliness: number; // 0-100
  guardLevel: number; // 0=none, 1=night watch, 2=armed guard
  workerAutoCare: boolean;
  empireQuotaUsed: number;
  empireQuotaDay: number;
  lastDailyDay: number;
  lastEventNote: string;
  raidsPrevented: number;
  stolenTotal: number;
  freshness: Record<BarnRawMeatId, number>; // 0-100% freshness for raw meat batches
}

export interface BarnChannelPriceQuote {
  empire: number;
  blackMarket: number;
  ogre: number;
  villager: number;
}

export interface ActiveBarnSnapshot {
  interiorId: string;
  name: string;
  animals: BarnAnimal[];
  leafCount: number;
  flowerCount: number;
  feedCount: number;
  premiumFeedCount: number;
  tonicCount: number;
  saltCount: number;
  herbCount: number;
  woodCount: number;
  leatherCount: number;
  woolCount: number;
  humanFleshCount: number;
  meta: BarnMetaState;
  empireQuotaLeft: number;
  empireQuotaMax: number;
  blackMarketHeat: number;
  ogreHostile: boolean;
  warActive: boolean;
  raidRiskPct: number;
  weatherLabel: string;
  empireRelation: number;
  villageReputation: number;
  prices: Record<BarnTradeItemId, BarnChannelPriceQuote>;
  snareCount: number;
  wildCaptureCooldownSec: number;
  livestockStock: BarnLivestockStock;
  barnCapacityBonus: number;
  barnCapacityPerSpecies: Record<BarnAnimalSpecies, number>;
  barnExpandCost: number;
  seedCounts: {
    chicken: number;
    cow: number;
    sheep: number;
    exoticChicken: number;
    exoticCow: number;
    exoticSheep: number;
  };
}
