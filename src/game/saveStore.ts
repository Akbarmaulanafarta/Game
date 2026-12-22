import { INVENTORY_SIZE, ITEMS, LEGACY_SAVE_KEYS, SAVE_STORAGE_KEY, TILE_SIZE } from './constants';
import { createInitialMagicState, getMaxActiveGhosts, normalizeActiveGhosts, normalizeMagicState } from './magic';
import type {
  BiomeType,
  ItemId,
  SaveDataV4,
  SaveDataV5,
  SaveSlotId,
  SaveSlotMeta,
  Season,
  SkillsState,
} from './types';
import {
  normalizeDemonEndingState,
  normalizeDemonGodContractState,
  normalizeEmperorCycle,
  normalizeRestoreEnergyBlocks,
  normalizeRoyalGuardsSave,
} from './worldMechanics';
import {
  normalizeDemonRealmState,
  normalizeOgreVillageState,
} from './ogreAndDemonRealm';

export const CURRENT_SAVE_SCHEMA = 5;
export const SAVE_SLOT_IDS: SaveSlotId[] = [1, 2, 3];

const DB_NAME = 'elaria_living_world_db';
const DB_VERSION = 1;
const STORE_SLOTS = 'slots';
const STORE_BACKUPS = 'backups';
const STORE_META = 'meta';
const LAST_SLOT_KEY = 'last_slot_id';
const LS_EMERGENCY_PREFIX = 'elaria_emergency_slot_';

interface StoredEnvelope {
  slotId: SaveSlotId;
  schemaVersion: number;
  checksum: number;
  savedAt: number;
  json: string;
  meta: SaveSlotMeta;
}

function computeChecksum(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function clampFinite(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function formatTimeOfDay(minute: number): string {
  const m = ((Math.floor(minute) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function computeOverallPlayerLevel(skills?: Partial<SkillsState>): number {
  if (!skills) return 1;
  const levels = [
    skills.farming?.level ?? 1,
    skills.mining?.level ?? 1,
    skills.woodcutting?.level ?? 1,
    skills.fishing?.level ?? 1,
    skills.combat?.level ?? 1,
    skills.crafting?.level ?? 1,
  ];
  const avg = levels.reduce((a, b) => a + b, 0) / levels.length;
  return Math.max(1, Math.floor(avg));
}

export function buildSaveSlotMeta(
  slotId: SaveSlotId,
  data: SaveDataV5,
  hasBackup: boolean,
  biome: BiomeType = 'meadow',
  locationLabel?: string
): SaveSlotMeta {
  const tileX = Math.max(0, Math.floor((data.playerX ?? 0) / TILE_SIZE));
  const tileY = Math.max(0, Math.floor((data.playerY ?? 0) / TILE_SIZE));
  const loc =
    locationLabel ||
    (data.activeInteriorId ? 'Inside Building' : `${biome.replace(/_/g, ' ')} (${tileX}, ${tileY})`);
  return {
    slotId,
    worldName: (data.worldName || 'Elaria').slice(0, 32),
    playerName: (data.playerName || 'Traveler').slice(0, 24),
    playerLevel: computeOverallPlayerLevel(data.skills),
    magicLevel: data.magic?.level ?? 1,
    activeGhostCount: Array.isArray(data.activeGhosts) ? data.activeGhosts.length : 0,
    locationLabel: loc,
    tileX,
    tileY,
    biome,
    day: Math.max(1, Math.floor(data.day ?? 1)),
    season: data.season ?? 'Spring',
    timeString: formatTimeOfDay(data.minute ?? 420),
    playTimeSeconds: Math.max(0, Math.floor(data.playTimeSeconds ?? 0)),
    lastSavedAt: data.savedAt || Date.now(),
    schemaVersion: CURRENT_SAVE_SCHEMA,
    hasBackup,
  };
}

/**
 * Validates and safely migrates V3 / V4 / V5 save payloads to SaveDataV5.
 * Returns null if the save is corrupted, empty, or structurally invalid.
 */
export function validateAndMigrateSave(raw: unknown): SaveDataV5 | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<Omit<SaveDataV5, 'version'>> & { version?: number };

  if (typeof obj.seed !== 'number' || !Number.isFinite(obj.seed) || obj.seed <= 0) {
    return null;
  }

  const version = typeof obj.version === 'number' ? obj.version : 3;
  if (version < 3 || version > CURRENT_SAVE_SCHEMA + 1) {
    return null;
  }

  // Validate and sanitize inventory slots
  const cleanInventory = new Array(INVENTORY_SIZE).fill(null);
  if (Array.isArray(obj.inventory)) {
    for (let i = 0; i < Math.min(INVENTORY_SIZE, obj.inventory.length); i++) {
      const s = obj.inventory[i];
      if (
        s &&
        typeof s === 'object' &&
        typeof s.item === 'string' &&
        s.item in ITEMS &&
        typeof s.count === 'number' &&
        Number.isFinite(s.count) &&
        s.count > 0
      ) {
        const itemId = s.item as ItemId;
        const maxStack = ITEMS[itemId].maxStack;
        cleanInventory[i] = {
          item: itemId,
          count: Math.max(1, Math.min(maxStack, Math.floor(s.count))),
          ...(typeof s.durability === 'number' && Number.isFinite(s.durability)
            ? { durability: Math.max(0, Math.floor(s.durability)) }
            : {}),
        };
      }
    }
  }

  // Validate magic state strictly (never grant unlocks from invalid data)
  const magic = obj.magic ? normalizeMagicState(obj.magic) : createInitialMagicState();
  const maxActive = getMaxActiveGhosts(magic.level);
  const activeGhosts = normalizeActiveGhosts(obj.activeGhosts, maxActive);

  const maxMana = clampFinite(obj.maxMana, 60, 400, 100 + magic.maxManaBonus);
  const mana = clampFinite(obj.mana, 0, maxMana, maxMana);

  const validSeasons: Season[] = ['Spring', 'Sakura', 'Autumn', 'Winter'];
  const season: Season = validSeasons.includes(obj.season as Season) ? (obj.season as Season) : 'Spring';

  // Deduplicate monsters by ID so load never duplicates bosses/creatures
  let cleanMonsters: SaveDataV5['monsters'] = undefined;
  if (Array.isArray(obj.monsters)) {
    const seen = new Set<number>();
    const list: NonNullable<SaveDataV5['monsters']> = [];
    for (const m of obj.monsters) {
      if (
        !m ||
        typeof m !== 'object' ||
        typeof m.id !== 'number' ||
        !Number.isFinite(m.id) ||
        seen.has(m.id) ||
        typeof m.x !== 'number' ||
        !Number.isFinite(m.x) ||
        typeof m.y !== 'number' ||
        !Number.isFinite(m.y) ||
        typeof m.hp !== 'number' ||
        !Number.isFinite(m.hp) ||
        m.hp <= 0
      ) {
        continue;
      }
      seen.add(m.id);
      list.push({
        id: Math.floor(m.id),
        kind: m.kind,
        x: m.x,
        y: m.y,
        homeX: typeof m.homeX === 'number' && Number.isFinite(m.homeX) ? m.homeX : m.x,
        homeY: typeof m.homeY === 'number' && Number.isFinite(m.homeY) ? m.homeY : m.y,
        hp: Math.max(1, m.hp),
        maxHp: Math.max(1, typeof m.maxHp === 'number' && Number.isFinite(m.maxHp) ? m.maxHp : m.hp),
        dir: m.dir ?? 'down',
        aggro: Boolean(m.aggro),
      });
      if (list.length >= 64) break;
    }
    cleanMonsters = list;
  }

  const rawFam = obj.family && typeof obj.family === 'object' ? (obj.family as unknown as Record<string, unknown>) : null;
  const safeFamily = rawFam
    ? {
        ...rawFam,
        spouseId: typeof rawFam.spouseId === 'string' && rawFam.spouseId.trim() ? rawFam.spouseId : null,
        spouseIds: Array.isArray(rawFam.spouseIds)
          ? rawFam.spouseIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
          : [],
        children: Array.isArray(rawFam.children)
          ? rawFam.children.map((ch) =>
              ch && typeof ch === 'object'
                ? {
                    ...(ch as Record<string, unknown>),
                    parentIds: Array.isArray((ch as Record<string, unknown>).parentIds)
                      ? (ch as Record<string, unknown>).parentIds
                      : [],
                    childrenIds: Array.isArray((ch as Record<string, unknown>).childrenIds)
                      ? (ch as Record<string, unknown>).childrenIds
                      : [],
                  }
                : ch
            )
          : [],
      }
    : undefined;

  return {
    ...(obj as unknown as SaveDataV4),
    ...(safeFamily ? { family: safeFamily as unknown as SaveDataV4['family'] } : {}),
    version: 5,
    seed: Math.floor(obj.seed),
    worldName: typeof obj.worldName === 'string' && obj.worldName.trim() ? obj.worldName.trim().slice(0, 32) : 'Elaria',
    playerName:
      typeof obj.playerName === 'string' && obj.playerName.trim() ? obj.playerName.trim().slice(0, 24) : 'Traveler',
    playTimeSeconds: clampFinite(obj.playTimeSeconds, 0, 99999999, 0),
    savedAt: clampFinite(obj.savedAt, 0, Date.now() + 86400000, Date.now()),
    day: Math.max(1, Math.floor(clampFinite(obj.day, 1, 999999, 1))),
    season,
    weather: obj.weather ?? 'clear',
    minute: clampFinite(obj.minute, 0, 1439, 420),
    timeSpeed: clampFinite(obj.timeSpeed, 0.5, 2, 1),
    lowFx: Boolean(obj.lowFx),
    hasBoat: Boolean(obj.hasBoat),
    playerX: clampFinite(obj.playerX, 0, 999999, 0),
    playerY: clampFinite(obj.playerY, 0, 999999, 0),
    hp: clampFinite(obj.hp, 1, 200, 100),
    stamina: clampFinite(obj.stamina, 0, 200, 100),
    mana,
    maxMana,
    hunger: clampFinite(obj.hunger, 0, 200, 100),
    thirst: clampFinite(obj.thirst, 0, 200, 100),
    coins: Math.max(0, Math.floor(clampFinite(obj.coins, 0, 99999999, 60))),
    waterCanCharges: Math.max(0, Math.floor(clampFinite(obj.waterCanCharges, 0, 50, 12))),
    inventory: cleanInventory,
    selectedSlot: Math.max(0, Math.min(6, Math.floor(clampFinite(obj.selectedSlot, 0, 6, 0)))),
    removedObjectKeys: Array.isArray(obj.removedObjectKeys) ? obj.removedObjectKeys : [],
    addedObjects: Array.isArray(obj.addedObjects) ? obj.addedObjects : [],
    modifiedTiles: Array.isArray(obj.modifiedTiles) ? obj.modifiedTiles : [],
    depletedBushes: Array.isArray(obj.depletedBushes) ? obj.depletedBushes : [],
    openedChests: Array.isArray(obj.openedChests) ? obj.openedChests : [],
    campfireFuels: Array.isArray(obj.campfireFuels) ? obj.campfireFuels : [],
    farmPlots: Array.isArray(obj.farmPlots) ? obj.farmPlots : [],
    chests: obj.chests && typeof obj.chests === 'object' ? obj.chests : {},
    markers: Array.isArray(obj.markers) ? obj.markers : [],
    achievements: obj.achievements && typeof obj.achievements === 'object' ? obj.achievements : {},
    magic,
    activeGhosts,
    monsters: cleanMonsters,
    npcPos:
      obj.npcPos &&
      typeof obj.npcPos.x === 'number' &&
      Number.isFinite(obj.npcPos.x) &&
      typeof obj.npcPos.y === 'number' &&
      Number.isFinite(obj.npcPos.y)
        ? { x: obj.npcPos.x, y: obj.npcPos.y }
        : undefined,
    initialSpawn:
      obj.initialSpawn &&
      typeof obj.initialSpawn.x === 'number' &&
      Number.isFinite(obj.initialSpawn.x) &&
      typeof obj.initialSpawn.y === 'number' &&
      Number.isFinite(obj.initialSpawn.y)
        ? { x: obj.initialSpawn.x, y: obj.initialSpawn.y }
        : undefined,
    homeVillageSpawn:
      obj.homeVillageSpawn &&
      typeof obj.homeVillageSpawn.x === 'number' &&
      Number.isFinite(obj.homeVillageSpawn.x) &&
      typeof obj.homeVillageSpawn.y === 'number' &&
      Number.isFinite(obj.homeVillageSpawn.y)
        ? { x: obj.homeVillageSpawn.x, y: obj.homeVillageSpawn.y }
        : undefined,
    royalGuards: normalizeRoyalGuardsSave(obj.royalGuards, Math.max(1, Math.floor(clampFinite(obj.day, 1, 999999, 1)))),
    emperorCycle: normalizeEmperorCycle(obj.emperorCycle, Math.max(1, Math.floor(clampFinite(obj.day, 1, 999999, 1)))),
    coalitionId: typeof obj.coalitionId === 'string' ? obj.coalitionId : null,
    hasDemension: Boolean(obj.hasDemension),
    hasGivenWhiteMythicGift: Boolean(obj.hasGivenWhiteMythicGift),
    whiteMythicCooldown:
      typeof obj.whiteMythicCooldown === 'number' && Number.isFinite(obj.whiteMythicCooldown)
        ? Math.max(0, obj.whiteMythicCooldown)
        : 0,
    whiteFairySpawnedDay:
      typeof obj.whiteFairySpawnedDay === 'number' && Number.isFinite(obj.whiteFairySpawnedDay)
        ? Math.max(0, Math.floor(obj.whiteFairySpawnedDay))
        : 0,
    whiteFairyClaimedDay:
      typeof obj.whiteFairyClaimedDay === 'number' && Number.isFinite(obj.whiteFairyClaimedDay)
        ? Math.max(0, Math.floor(obj.whiteFairyClaimedDay))
        : 0,
    lastFairyDay:
      typeof obj.lastFairyDay === 'number' && Number.isFinite(obj.lastFairyDay)
        ? Math.max(0, Math.floor(obj.lastFairyDay))
        : typeof obj.whiteFairySpawnedDay === 'number' && Number.isFinite(obj.whiteFairySpawnedDay)
          ? Math.max(0, Math.floor(obj.whiteFairySpawnedDay))
          : 0,
    fairyClaimedDay:
      typeof obj.fairyClaimedDay === 'number' && Number.isFinite(obj.fairyClaimedDay)
        ? Math.max(0, Math.floor(obj.fairyClaimedDay))
        : typeof obj.whiteFairyClaimedDay === 'number' && Number.isFinite(obj.whiteFairyClaimedDay)
          ? Math.max(0, Math.floor(obj.whiteFairyClaimedDay))
          : 0,
    fairyRolledDay:
      typeof obj.fairyRolledDay === 'number' && Number.isFinite(obj.fairyRolledDay)
        ? Math.max(0, Math.floor(obj.fairyRolledDay))
        : 0,
    fairyEligibleToday: Boolean(obj.fairyEligibleToday),
    rareMobDay:
      typeof obj.rareMobDay === 'number' && Number.isFinite(obj.rareMobDay)
        ? Math.max(0, Math.floor(obj.rareMobDay))
        : 0,
    rareMobSpawnedCount:
      typeof obj.rareMobSpawnedCount === 'number' && Number.isFinite(obj.rareMobSpawnedCount)
        ? Math.max(0, Math.min(1, Math.floor(obj.rareMobSpawnedCount)))
        : 0,
    lastRareMobSpawnDay:
      typeof obj.lastRareMobSpawnDay === 'number' && Number.isFinite(obj.lastRareMobSpawnDay)
        ? Math.max(0, Math.floor(obj.lastRareMobSpawnDay))
        : 0,
    lastRareMobCooldownUntil:
      typeof obj.lastRareMobCooldownUntil === 'number' && Number.isFinite(obj.lastRareMobCooldownUntil)
        ? Math.max(0, obj.lastRareMobCooldownUntil)
        : 0,
    mountainTeleportUnlocked: Boolean(obj.mountainTeleportUnlocked),
    demonGodContractState: normalizeDemonGodContractState(obj.demonGodContractState),
    contractKillCount:
      typeof obj.contractKillCount === 'number' && Number.isFinite(obj.contractKillCount)
        ? Math.max(0, Math.floor(obj.contractKillCount))
        : 0,
    fiveGodsDuelState:
      obj.fiveGodsDuelState === 'active' ||
      obj.fiveGodsDuelState === 'won' ||
      obj.fiveGodsDuelState === 'lost' ||
      obj.fiveGodsDuelState === 'doom_ended'
        ? obj.fiveGodsDuelState
        : obj.fiveGodsDuelState === 'doom_cutscene'
          ? 'doom_ended'
          : 'idle',
    globalFearActive: Boolean(obj.globalFearActive),
    fiveGodsDefeatedDay:
      typeof obj.fiveGodsDefeatedDay === 'number' && Number.isFinite(obj.fiveGodsDefeatedDay)
        ? Math.max(1, Math.floor(obj.fiveGodsDefeatedDay))
        : null,
    worldOutcastCurse: Boolean(obj.worldOutcastCurse),
    restoreEnergyBlocks: normalizeRestoreEnergyBlocks(obj.restoreEnergyBlocks),
    hasRelicDevil: Boolean(obj.hasRelicDevil),
    ghostDemonId: typeof obj.ghostDemonId === 'string' && obj.ghostDemonId.length > 0 ? obj.ghostDemonId : null,
    demonEndingState: normalizeDemonEndingState(obj.demonEndingState),
    demonRealmState: normalizeDemonRealmState(obj.demonRealmState),
    isOgreKing: Boolean(obj.isOgreKing),
    ogreCoalition: Boolean(obj.ogreCoalition),
    conqueredTerritories: Array.isArray(obj.conqueredTerritories)
      ? obj.conqueredTerritories.filter((t): t is string => typeof t === 'string' && t.length > 0).slice(0, 20)
      : [],
    ogreVillageState: normalizeOgreVillageState(obj.ogreVillageState, 160, 160),
    elderDead: Boolean(obj.elderDead),
    buildingDamages: Array.isArray(obj.buildingDamages)
      ? obj.buildingDamages
          .filter(
            (b): b is { tx: number; ty: number; hp: number; maxHp: number; burningTimer?: number } =>
              Boolean(b) &&
              typeof b === 'object' &&
              typeof b.tx === 'number' &&
              Number.isFinite(b.tx) &&
              typeof b.ty === 'number' &&
              Number.isFinite(b.ty) &&
              typeof b.hp === 'number' &&
              Number.isFinite(b.hp) &&
              typeof b.maxHp === 'number' &&
              Number.isFinite(b.maxHp)
          )
          .slice(0, 500)
          .map((b) => ({
            tx: Math.floor(b.tx),
            ty: Math.floor(b.ty),
            hp: Math.max(1, Math.round(b.hp)),
            maxHp: Math.max(1, Math.round(b.maxHp)),
            ...(typeof b.burningTimer === 'number' && Number.isFinite(b.burningTimer) && b.burningTimer > 0
              ? { burningTimer: b.burningTimer }
              : {}),
          }))
      : undefined,
    unlockedInteriorChests: Array.isArray(obj.unlockedInteriorChests)
      ? obj.unlockedInteriorChests.filter((k): k is string => typeof k === 'string' && k.length > 0).slice(0, 200)
      : undefined,
    lootedToolRacks: Array.isArray(obj.lootedToolRacks)
      ? obj.lootedToolRacks.filter((k): k is string => typeof k === 'string' && k.length > 0).slice(0, 200)
      : undefined,
    enteredAbandonedHouses: Array.isArray(obj.enteredAbandonedHouses)
      ? obj.enteredAbandonedHouses.filter((k): k is string => typeof k === 'string' && k.length > 0).slice(0, 200)
      : undefined,
    ranch: obj.ranch && typeof obj.ranch === 'object' ? obj.ranch : undefined,
    livestockBarns: obj.livestockBarns && typeof obj.livestockBarns === 'object' ? obj.livestockBarns : undefined,
    livestockBarnMeta:
      obj.livestockBarnMeta && typeof obj.livestockBarnMeta === 'object' ? obj.livestockBarnMeta : undefined,
    wildCaptureCooldown:
      typeof obj.wildCaptureCooldown === 'number' && Number.isFinite(obj.wildCaptureCooldown)
        ? Math.max(0, obj.wildCaptureCooldown)
        : undefined,
    livestockStock: obj.livestockStock && typeof obj.livestockStock === 'object' ? obj.livestockStock : undefined,
    barnCapacityBonus:
      typeof obj.barnCapacityBonus === 'number' && Number.isFinite(obj.barnCapacityBonus)
        ? Math.max(0, Math.min(4, Math.floor(obj.barnCapacityBonus)))
        : undefined,
    roadSegments: Array.isArray(obj.roadSegments)
      ? obj.roadSegments
          .filter(
            (r): r is { id: string; status: 'intact' | 'damaged' | 'buried'; repairProgress: number } =>
              Boolean(r) &&
              typeof r === 'object' &&
              typeof r.id === 'string' &&
              (r.status === 'intact' || r.status === 'damaged' || r.status === 'buried')
          )
          .slice(0, 300)
          .map((r) => ({
            id: r.id,
            status: r.status,
            repairProgress: clampFinite(r.repairProgress, 0, 1, r.status === 'intact' ? 1 : 0),
          }))
      : undefined,
    floodIntensity:
      typeof obj.floodIntensity === 'number' && Number.isFinite(obj.floodIntensity)
        ? Math.max(0, Math.min(1, obj.floodIntensity))
        : undefined,
    tornadoCooldown:
      typeof obj.tornadoCooldown === 'number' && Number.isFinite(obj.tornadoCooldown)
        ? Math.max(0, obj.tornadoCooldown)
        : undefined,
    worldId: obj.worldId === 'spirit_realm' ? 'spirit_realm' : 'overworld',
    spiritRealm:
      obj.spiritRealm && typeof obj.spiritRealm === 'object'
        ? (obj.spiritRealm as Record<string, unknown>)
        : undefined,
  };
}

class ElariaSaveStore {
  private dbPromise: Promise<IDBDatabase | null> | null = null;
  private isWriting = false;

  private openDb(): Promise<IDBDatabase | null> {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_SLOTS)) {
            db.createObjectStore(STORE_SLOTS, { keyPath: 'slotId' });
          }
          if (!db.objectStoreNames.contains(STORE_BACKUPS)) {
            db.createObjectStore(STORE_BACKUPS, { keyPath: 'slotId' });
          }
          if (!db.objectStoreNames.contains(STORE_META)) {
            db.createObjectStore(STORE_META, { keyPath: 'key' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return this.dbPromise;
  }

  public async saveSlot(
    slotId: SaveSlotId,
    data: SaveDataV5,
    biome: BiomeType = 'meadow',
    locationLabel?: string
  ): Promise<{ ok: boolean; meta?: SaveSlotMeta; error?: string }> {
    if (this.isWriting) {
      return { ok: false, error: 'Penyimpanan lain sedang berlangsung.' };
    }
    const validated = validateAndMigrateSave(data);
    if (!validated) {
      return { ok: false, error: 'Data save tidak valid — save lama tetap aman.' };
    }

    this.isWriting = true;
    try {
      const json = JSON.stringify(validated);
      if (!json || json.length < 32) {
        return { ok: false, error: 'Gagal serialisasi data save.' };
      }
      const checksum = computeChecksum(json);
      const db = await this.openDb();
      let hasBackup = false;

      if (db) {
        // Atomic backup + slot overwrite in one readwrite transaction
        const result = await new Promise<{ ok: boolean; hasBackup: boolean; error?: string }>((resolve) => {
          try {
            const tx = db.transaction([STORE_SLOTS, STORE_BACKUPS, STORE_META], 'readwrite');
            const slotsStore = tx.objectStore(STORE_SLOTS);
            const backupsStore = tx.objectStore(STORE_BACKUPS);
            const metaStore = tx.objectStore(STORE_META);

            const getReq = slotsStore.get(slotId);
            getReq.onsuccess = () => {
              const existing = getReq.result as StoredEnvelope | undefined;
              let backupPresent = false;
              if (existing && typeof existing.json === 'string' && existing.json.length > 32) {
                const existingChecksum = computeChecksum(existing.json);
                // Only backup if the existing slot isn't corrupted!
                if (existingChecksum === existing.checksum) {
                  backupsStore.put({ ...existing, slotId });
                  backupPresent = true;
                }
              }

              const meta = buildSaveSlotMeta(slotId, validated, backupPresent, biome, locationLabel);
              const env: StoredEnvelope = {
                slotId,
                schemaVersion: CURRENT_SAVE_SCHEMA,
                checksum,
                savedAt: validated.savedAt,
                json,
                meta,
              };
              slotsStore.put(env);
              metaStore.put({ key: LAST_SLOT_KEY, value: slotId });
            };

            tx.oncomplete = () => resolve({ ok: true, hasBackup: true });
            tx.onerror = () => resolve({ ok: false, hasBackup: false, error: tx.error?.message || 'IndexedDB error' });
            tx.onabort = () => resolve({ ok: false, hasBackup: false, error: 'Transaksi penyimpanan dibatalkan.' });
          } catch (err) {
            resolve({ ok: false, hasBackup: false, error: err instanceof Error ? err.message : 'Gagal membuka transaksi.' });
          }
        });

        hasBackup = result.hasBackup;
        if (!result.ok) {
          // Try emergency localStorage backup so progress isn't lost
          this.writeEmergencyLocalStorage(slotId, json);
          return { ok: false, error: result.error || 'Gagal menyimpan ke IndexedDB.' };
        }
      } else {
        // Environment without IndexedDB: persist safely to localStorage
        const okLs = this.writeEmergencyLocalStorage(slotId, json);
        if (!okLs) {
          return { ok: false, error: 'Penyimpanan browser tidak tersedia atau penuh.' };
        }
      }

      // Mirror compact emergency fallback pointer for beforeunload resilience (never deletes old valid slots)
      this.writeEmergencyLocalStorage(slotId, json);
      try {
        localStorage.setItem('elaria_last_slot', String(slotId));
      } catch {
        // Ignore
      }

      const meta = buildSaveSlotMeta(slotId, validated, hasBackup, biome, locationLabel);
      return { ok: true, meta };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Gagal menyimpan permainan.' };
    } finally {
      this.isWriting = false;
    }
  }

  private writeEmergencyLocalStorage(slotId: SaveSlotId, json: string): boolean {
    try {
      localStorage.setItem(`${LS_EMERGENCY_PREFIX}${slotId}`, json);
      if (slotId === 1 || !localStorage.getItem(SAVE_STORAGE_KEY)) {
        localStorage.setItem(SAVE_STORAGE_KEY, json);
      }
      return true;
    } catch {
      return false;
    }
  }

  public writeSyncUnloadBackup(slotId: SaveSlotId, data: SaveDataV5): void {
    try {
      const json = JSON.stringify(data);
      if (!json || json.length < 32) return;
      localStorage.setItem(`${LS_EMERGENCY_PREFIX}${slotId}`, json);
      localStorage.setItem('elaria_last_slot', String(slotId));
      localStorage.setItem(SAVE_STORAGE_KEY, json);
    } catch {
      // Ignore quota errors on unload
    }
  }

  public async loadSlot(
    slotId: SaveSlotId,
    useBackup = false
  ): Promise<{ ok: boolean; data?: SaveDataV5; hasBackup: boolean; error?: string }> {
    const db = await this.openDb();
    let hasBackup = false;

    if (db) {
      try {
        const readStore = (storeName: string): Promise<StoredEnvelope | undefined> =>
          new Promise((resolve) => {
            try {
              const tx = db.transaction([storeName], 'readonly');
              const req = tx.objectStore(storeName).get(slotId);
              req.onsuccess = () => resolve(req.result as StoredEnvelope | undefined);
              req.onerror = () => resolve(undefined);
            } catch {
              resolve(undefined);
            }
          });

        const backupEnv = await readStore(STORE_BACKUPS);
        hasBackup = Boolean(backupEnv && backupEnv.json);

        const targetEnv = useBackup ? backupEnv : await readStore(STORE_SLOTS);
        if (targetEnv && typeof targetEnv.json === 'string') {
          const check = computeChecksum(targetEnv.json);
          if (check !== targetEnv.checksum) {
            return {
              ok: false,
              hasBackup,
              error: useBackup
                ? 'Backup slot ini juga rusak.'
                : 'Data save rusak (checksum tidak cocok). Anda dapat memulihkan backup.',
            };
          }
          let parsed: unknown;
          try {
            parsed = JSON.parse(targetEnv.json);
          } catch {
            return {
              ok: false,
              hasBackup,
              error: 'Format save tidak dapat dibaca.',
            };
          }
          const migrated = validateAndMigrateSave(parsed);
          if (!migrated) {
            return {
              ok: false,
              hasBackup,
              error: 'Struktur data save tidak valid atau tidak lengkap.',
            };
          }
          await this.markLastSlot(slotId);
          return { ok: true, data: migrated, hasBackup };
        }
      } catch (err) {
        return {
          ok: false,
          hasBackup,
          error: err instanceof Error ? err.message : 'Gagal membaca IndexedDB.',
        };
      }
    }

    // Emergency fallback: localStorage slot or legacy V3/V4 save keys (never deletes legacy saves!)
    if (!useBackup) {
      const lsKeys = [`${LS_EMERGENCY_PREFIX}${slotId}`];
      if (slotId === 1) {
        lsKeys.push(SAVE_STORAGE_KEY, ...LEGACY_SAVE_KEYS);
      }
      for (const k of lsKeys) {
        try {
          const raw = localStorage.getItem(k);
          if (!raw) continue;
          const parsed = JSON.parse(raw);
          const migrated = validateAndMigrateSave(parsed);
          if (migrated) {
            return { ok: true, data: migrated, hasBackup };
          }
        } catch {
          return {
            ok: false,
            hasBackup,
            error: 'Data save di penyimpanan browser rusak atau korup.',
          };
        }
      }
    }

    return { ok: false, hasBackup, error: useBackup ? 'Backup tidak tersedia untuk slot ini.' : 'Slot kosong.' };
  }

  public async deleteSlot(slotId: SaveSlotId): Promise<boolean> {
    const db = await this.openDb();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction([STORE_SLOTS, STORE_BACKUPS], 'readwrite');
          tx.objectStore(STORE_SLOTS).delete(slotId);
          tx.objectStore(STORE_BACKUPS).delete(slotId);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }
    try {
      localStorage.removeItem(`${LS_EMERGENCY_PREFIX}${slotId}`);
      if (slotId === 1) {
        localStorage.removeItem(SAVE_STORAGE_KEY);
      }
    } catch {
      // Ignore
    }
    return true;
  }

  public async markLastSlot(slotId: SaveSlotId): Promise<void> {
    try {
      localStorage.setItem('elaria_last_slot', String(slotId));
    } catch {
      // Ignore
    }
    const db = await this.openDb();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction([STORE_META], 'readwrite');
        tx.objectStore(STORE_META).put({ key: LAST_SLOT_KEY, value: slotId });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  public async getLatestSlotId(): Promise<SaveSlotId | null> {
    const slots = await this.listSlots();
    const valid = slots.filter((s) => !s.corrupted && s.lastSavedAt > 0);
    if (valid.length === 0) return null;
    valid.sort((a, b) => b.lastSavedAt - a.lastSavedAt);
    return valid[0].slotId;
  }

  public async listSlots(): Promise<SaveSlotMeta[]> {
    const results: SaveSlotMeta[] = [];
    const db = await this.openDb();

    for (const slotId of SAVE_SLOT_IDS) {
      let found: SaveSlotMeta | null = null;
      if (db) {
        try {
          const readOne = (store: string): Promise<StoredEnvelope | undefined> =>
            new Promise((resolve) => {
              try {
                const tx = db.transaction([store], 'readonly');
                const req = tx.objectStore(store).get(slotId);
                req.onsuccess = () => resolve(req.result as StoredEnvelope | undefined);
                req.onerror = () => resolve(undefined);
              } catch {
                resolve(undefined);
              }
            });
          const [env, backup] = await Promise.all([readOne(STORE_SLOTS), readOne(STORE_BACKUPS)]);
          const hasBackup = Boolean(backup && backup.json);
          if (env && env.meta) {
            const check = computeChecksum(env.json);
            if (check !== env.checksum) {
              found = {
                ...env.meta,
                hasBackup,
                corrupted: true,
                error: 'Checksum rusak',
              };
            } else {
              found = { ...env.meta, hasBackup };
            }
          }
        } catch {
          // Fallback to localStorage below
        }
      }

      if (!found) {
        const lsKeys = [`${LS_EMERGENCY_PREFIX}${slotId}`];
        if (slotId === 1) lsKeys.push(SAVE_STORAGE_KEY, ...LEGACY_SAVE_KEYS);
        for (const k of lsKeys) {
          try {
            const raw = localStorage.getItem(k);
            if (!raw) continue;
            const parsed = JSON.parse(raw);
            const migrated = validateAndMigrateSave(parsed);
            if (migrated) {
              found = buildSaveSlotMeta(slotId, migrated, false);
              break;
            }
          } catch {
            found = {
              slotId,
              worldName: 'Corrupted Save',
              playerName: '-',
              playerLevel: 1,
              magicLevel: 1,
              activeGhostCount: 0,
              locationLabel: 'Unknown',
              tileX: 0,
              tileY: 0,
              biome: 'meadow',
              day: 1,
              season: 'Spring',
              timeString: '00:00',
              playTimeSeconds: 0,
              lastSavedAt: 0,
              schemaVersion: 0,
              hasBackup: false,
              corrupted: true,
              error: 'Save tidak dapat dibaca',
            };
            break;
          }
        }
      }

      if (found) results.push(found);
    }

    return results;
  }

  public hasAnyLocalSaveSync(): boolean {
    try {
      if (localStorage.getItem(SAVE_STORAGE_KEY) !== null) return true;
      for (const id of SAVE_SLOT_IDS) {
        if (localStorage.getItem(`${LS_EMERGENCY_PREFIX}${id}`) !== null) return true;
      }
      return LEGACY_SAVE_KEYS.some((k) => localStorage.getItem(k) !== null);
    } catch {
      return false;
    }
  }
}

export const saveStore = new ElariaSaveStore();
