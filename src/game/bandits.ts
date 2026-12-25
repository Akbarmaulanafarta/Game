import { TILE_SIZE } from './constants';
import { NPC_WALK_MOVE_THRESHOLD, moveSmoothWithSteering, resolveFacing4, sampleNpcWalkBob, updateWalkAnim } from './walkAnim';
import { drawUnifiedVillagerSprite, type UnifiedVillagerDrawParams } from './worldPopulation';

const _banditDrawScratch: UnifiedVillagerDrawParams = {
  role: 'citizen',
  isChild: false,
  isElder: false,
  skinColor: '#e0b18c',
  hairColor: '#262129',
  tunicColor: '#2d2b30',
  pantsColor: '#1f1d22',
  accentColor: '#8c2238',
  facing: 'down',
  moving: false,
  animTime: 0,
  phaseOffset: 0,
  roleOverlay: 'bandit',
  overlayColor: '#8c2238',
};
import type {
  BanditLootEntry,
  BanditState,
  BanditUnit,
  DragonHatchlingState,
  ItemId,
  RegionalCaravan,
  Villager,
} from './types';

export const MAX_ACTIVE_BANDITS = 3;
export const BANDIT_MAX_AGE_DAYS = 5;
export const BANDIT_CHILD_SPAWN_AGE = 2;
export const BANDIT_CHILD_MATURE_DAYS = 3;
export const BANDIT_SHADOW_STEP_COOLDOWN = 3.5;

const BANDIT_NAMES = [
  'Raka',
  'Sura',
  'Jaka',
  'Gara',
  'Wira',
  'Kala',
  'Darma',
  'Bima',
  'Tama',
  'Nala',
];

export function createInitialBanditState(day: number): BanditState {
  return {
    units: [],
    nextId: 1,
    lastDayProcessed: day,
    totalCaravansRaided: 0,
    totalBanditsDefeated: 0,
  };
}

/** Safe migration/fallback for old saves lacking banditState or new stealth fields. */
export function ensureBanditState(raw: unknown, currentDay: number): BanditState {
  if (!raw || typeof raw !== 'object') return createInitialBanditState(currentDay);
  const obj = raw as Partial<BanditState>;
  const units: BanditUnit[] = [];
  if (Array.isArray(obj.units)) {
    let activeCount = 0;
    for (const u of obj.units) {
      if (!u || typeof u !== 'object') continue;
      const isChild = Boolean(u.isChild);
      if (!isChild && activeCount >= MAX_ACTIVE_BANDITS) continue;
      if (!isChild) activeCount++;
      const loot: BanditLootEntry[] = Array.isArray(u.loot)
        ? u.loot
            .filter((e): e is BanditLootEntry => Boolean(e && typeof e.item === 'string' && e.count > 0))
            .map((e) => ({ item: e.item, count: Math.max(1, Math.floor(e.count)) }))
        : [];
      units.push({
        id: typeof u.id === 'string' ? u.id : `bandit_${units.length + 1}`,
        x: Number.isFinite(u.x) ? u.x : 0,
        y: Number.isFinite(u.y) ? u.y : 0,
        campX: Number.isFinite(u.campX) ? u.campX : u.x ?? 0,
        campY: Number.isFinite(u.campY) ? u.campY : u.y ?? 0,
        hp: Number.isFinite(u.hp) ? Math.max(1, u.hp) : 88,
        maxHp: Number.isFinite(u.maxHp) ? Math.max(1, u.maxHp) : 88,
        ageDays: Number.isFinite(u.ageDays) ? Math.max(0, Math.floor(u.ageDays)) : 0,
        isChild,
        spawnedChild: Boolean(u.spawnedChild),
        maturesAtDay: Number.isFinite(u.maturesAtDay) ? u.maturesAtDay : currentDay + BANDIT_CHILD_MATURE_DAYS,
        bornDay: Number.isFinite(u.bornDay) ? u.bornDay : currentDay,
        loot,
        coins: Number.isFinite(u.coins) ? Math.max(0, Math.floor(u.coins)) : 18,
        atkCd: 0,
        hurtTimer: 0,
        facingLeft: Boolean(u.facingLeft),
        dir: u.dir ?? 'down',
        roamAngle: Number.isFinite(u.roamAngle) ? u.roamAngle : 0,
        roamTimer: 0,
        targetX: Number.isFinite(u.targetX) ? u.targetX : u.x ?? 0,
        targetY: Number.isFinite(u.targetY) ? u.targetY : u.y ?? 0,
        raidSimCd: Number.isFinite(u.raidSimCd) ? Math.max(0, u.raidSimCd) : 25,
        name: typeof u.name === 'string' ? u.name : 'Bandit',
        aggroToPlayer: Boolean(u.aggroToPlayer),
        shadowStepCd: Number.isFinite(u.shadowStepCd) ? Math.max(0, u.shadowStepCd as number) : 0,
        walkPhase: Number.isFinite(u.walkPhase) ? (u.walkPhase as number) : 0,
        isMoving: false,
        smokeFlashTimer: 0,
        facing: u.facing ?? u.dir ?? 'down',
        walkAnimTime: Number.isFinite(u.walkAnimTime)
          ? (u.walkAnimTime as number)
          : Number.isFinite(u.walkPhase)
            ? (u.walkPhase as number)
            : 0,
      });
    }
  }
  return {
    units,
    nextId: typeof obj.nextId === 'number' && obj.nextId > 0 ? Math.floor(obj.nextId) : units.length + 1,
    lastDayProcessed: typeof obj.lastDayProcessed === 'number' ? Math.floor(obj.lastDayProcessed) : currentDay,
    totalCaravansRaided: typeof obj.totalCaravansRaided === 'number' ? Math.max(0, obj.totalCaravansRaided) : 0,
    totalBanditsDefeated: typeof obj.totalBanditsDefeated === 'number' ? Math.max(0, obj.totalBanditsDefeated) : 0,
  };
}

export function countActiveBandits(state: BanditState): number {
  let c = 0;
  for (let i = 0; i < state.units.length; i++) {
    if (!state.units[i].isChild) c++;
  }
  return c;
}

export function addLootToBandit(unit: BanditUnit, item: ItemId, count: number): void {
  const qty = Math.max(1, Math.floor(count));
  const existing = unit.loot.find((e) => e.item === item);
  if (existing) {
    existing.count += qty;
  } else {
    unit.loot.push({ item, count: qty });
  }
}

export interface BanditCampSeed {
  x: number;
  y: number;
}

function makeBanditUnit(
  state: BanditState,
  camp: BanditCampSeed,
  day: number,
  isChild: boolean
): BanditUnit {
  const idNum = state.nextId++;
  const name = BANDIT_NAMES[(idNum - 1) % BANDIT_NAMES.length];
  const offA = Math.random() * Math.PI * 2;
  const offR = isChild ? 16 : 24;
  return {
    id: `bnd_${idNum}`,
    x: camp.x + Math.cos(offA) * offR,
    y: camp.y + Math.sin(offA) * offR,
    campX: camp.x,
    campY: camp.y,
    hp: isChild ? 26 : 92,
    maxHp: isChild ? 26 : 92,
    ageDays: 0,
    isChild,
    spawnedChild: false,
    maturesAtDay: isChild ? day + BANDIT_CHILD_MATURE_DAYS : 0,
    bornDay: day,
    loot: isChild ? [] : [{ item: 'rope', count: 1 }],
    coins: isChild ? 0 : 22 + Math.floor(Math.random() * 24),
    atkCd: 0,
    hurtTimer: 0,
    facingLeft: false,
    dir: 'down',
    roamAngle: offA,
    roamTimer: 2 + Math.random() * 3,
    targetX: camp.x,
    targetY: camp.y,
    raidSimCd: 28 + Math.random() * 22,
    name: isChild ? `Anak Bandit ${name}` : `Bandit ${name}`,
    aggroToPlayer: false,
    shadowStepCd: 0,
    walkPhase: 0,
    isMoving: false,
    smokeFlashTimer: 0,
    facing: 'down',
    walkAnimTime: 0,
  };
}

export function seedBanditsIfEmpty(
  state: BanditState,
  camps: BanditCampSeed[],
  day: number
): void {
  if (camps.length === 0) return;
  let active = countActiveBandits(state);
  if (active > 0) return;
  const toSpawn = Math.min(2, MAX_ACTIVE_BANDITS, camps.length);
  for (let i = 0; i < toSpawn && active < MAX_ACTIVE_BANDITS; i++) {
    const camp = camps[i % camps.length];
    const u = makeBanditUnit(state, camp, day, false);
    u.ageDays = i === 0 ? 1 : 0;
    state.units.push(u);
    active++;
  }
}

export function advanceBanditDay(
  state: BanditState,
  day: number,
  camps: BanditCampSeed[],
  onNotify?: (msg: string) => void
): void {
  if (day <= state.lastDayProcessed) return;
  const deltaDays = Math.min(5, day - state.lastDayProcessed);
  state.lastDayProcessed = day;

  for (let step = 0; step < deltaDays; step++) {
    const curDay = day - (deltaDays - 1 - step);
    const newlySpawnedChildren: BanditUnit[] = [];

    for (let i = state.units.length - 1; i >= 0; i--) {
      const u = state.units[i];
      if (u.isChild) continue;
      u.ageDays += 1;

      if (u.ageDays === BANDIT_CHILD_SPAWN_AGE && !u.spawnedChild) {
        u.spawnedChild = true;
        const campCount = state.units.filter((x) => x.isChild).length + newlySpawnedChildren.length;
        if (campCount < MAX_ACTIVE_BANDITS) {
          newlySpawnedChildren.push(makeBanditUnit(state, { x: u.campX, y: u.campY }, curDay, true));
        }
      }

      if (u.ageDays >= BANDIT_MAX_AGE_DAYS) {
        state.units.splice(i, 1);
      }
    }

    for (const child of newlySpawnedChildren) {
      state.units.push(child);
    }

    let activeNow = countActiveBandits(state);
    for (let i = 0; i < state.units.length; i++) {
      const u = state.units[i];
      if (!u.isChild) continue;
      if (curDay >= u.maturesAtDay && activeNow < MAX_ACTIVE_BANDITS) {
        u.isChild = false;
        u.ageDays = 0;
        u.bornDay = curDay;
        u.spawnedChild = false;
        u.aggroToPlayer = false;
        u.hp = 92;
        u.maxHp = 92;
        u.coins = 20 + Math.floor(Math.random() * 20);
        u.name = u.name.replace(/^Anak /, '');
        activeNow++;
        onNotify?.(`Anak bandit di kemah tepi jalan telah dewasa menjadi ${u.name}.`);
      }
    }

    if (activeNow === 0 && !state.units.some((u) => u.isChild) && camps.length > 0 && Math.random() < 0.55) {
      const camp = camps[Math.floor(Math.random() * camps.length)];
      state.units.push(makeBanditUnit(state, camp, curDay, false));
      onNotify?.('Kelompok bandit baru terlihat mengintai jalur perdagangan.');
    }
  }
}

/**
 * Short-range Ninja Shadow Step escape (max 2-3 tiles = 64-96px, collision-checked so never clips walls/water).
 */
export function performBanditShadowStep(
  b: BanditUnit,
  awayFromX: number,
  awayFromY: number,
  isSolidAt: (wx: number, wy: number) => boolean,
  onSmoke?: (oldX: number, oldY: number, newX: number, newY: number) => void
): boolean {
  if ((b.shadowStepCd ?? 0) > 0) return false;
  const baseAngle = Math.atan2(b.y - awayFromY, b.x - awayFromX);
  const angleOffsets = [0, 0.55, -0.55, 1.1, -1.1, 1.6, -1.6];
  const distSteps = [TILE_SIZE * 2.8, TILE_SIZE * 2.2, TILE_SIZE * 1.8];
  const oldX = b.x;
  const oldY = b.y;

  for (let dIdx = 0; dIdx < distSteps.length; dIdx++) {
    const dist = distSteps[dIdx];
    for (let aIdx = 0; aIdx < angleOffsets.length; aIdx++) {
      const a = baseAngle + angleOffsets[aIdx];
      const nx = b.x + Math.cos(a) * dist;
      const ny = b.y + Math.sin(a) * dist;
      // Check destination and midpoint to ensure clean ninja blink without clipping solid walls/water
      const midX = (b.x + nx) * 0.5;
      const midY = (b.y + ny) * 0.5;
      if (!isSolidAt(nx, ny) && !isSolidAt(midX, midY)) {
        b.x = nx;
        b.y = ny;
        const stepDir = resolveFacing4(nx - oldX, ny - oldY, b.facing ?? b.dir ?? 'down');
        b.facing = stepDir;
        b.dir = stepDir;
        b.facingLeft = stepDir === 'left' ? true : stepDir === 'right' ? false : nx < oldX;
        b.lastAnimX = nx;
        b.lastAnimY = ny;
        b.isMoving = false;
        b.walkPhase = b.walkAnimTime ?? b.walkPhase;
        b.shadowStepCd = BANDIT_SHADOW_STEP_COOLDOWN;
        b.smokeFlashTimer = 0.36;
        onSmoke?.(oldX, oldY, nx, ny);
        return true;
      }
    }
  }
  return false;
}

export interface BanditStepCallbacks {
  onAttackPlayer: (dmg: number, bandit: BanditUnit) => void;
  onCaravanRaided: (bandit: BanditUnit, caravan: RegionalCaravan, simulated: boolean) => void;
  onVillagerRaided?: (bandit: BanditUnit, villager: Villager) => void;
  onSmoke?: (oldX: number, oldY: number, newX: number, newY: number) => void;
  onTriggerPlayerMist?: (px: number, py: number) => void;
  isSolidAt: (wx: number, wy: number) => boolean;
  isRoadAt?: (wx: number, wy: number) => boolean;
}

/**
 * Upgraded Bandit AI:
 * - Default aggroToPlayer = false (never attacks player unprovoked).
 * - Opportunistic caravan execution: ALWAYS prioritizes executing a lone traveling caravan first
 *   even if player stands nearby; immediately spawns thin player mist & Shadow Steps away (2-3 tiles).
 * - Also targets exposed outdoor villagers (especially working carpenters/masons!) and steals supplies.
 * - Fleeing: when player approaches without attacking, runs away at natural speed with walk animation
 *   and short-range Shadow Step (cooldown 3.5s, collision-checked).
 * - Only attacks player directly if aggroToPlayer === true (triggered when player hits/attacks bandit).
 */
export function stepBandits(
  state: BanditState,
  dt: number,
  isNight: boolean,
  playerX: number,
  playerY: number,
  caravans: RegionalCaravan[],
  cb: BanditStepCallbacks,
  villagers?: Villager[],
  extraCaravan?: {
    active: boolean;
    x: number;
    y: number;
    onAttack: (bandit: BanditUnit) => boolean; // returns true if caravan was destroyed
  }
): void {
  const baseSpeed = isNight ? 64 : 38;

  for (let i = 0; i < state.units.length; i++) {
    const b = state.units[i];
    if (b.hurtTimer > 0) b.hurtTimer = Math.max(0, b.hurtTimer - dt);
    if (b.atkCd > 0) b.atkCd = Math.max(0, b.atkCd - dt);
    if (b.raidSimCd > 0) b.raidSimCd = Math.max(0, b.raidSimCd - dt);
    if ((b.shadowStepCd ?? 0) > 0) b.shadowStepCd = Math.max(0, (b.shadowStepCd ?? 0) - dt);
    if ((b.smokeFlashTimer ?? 0) > 0) b.smokeFlashTimer = Math.max(0, (b.smokeFlashTimer ?? 0) - dt);

    // Non-combatant camp child stays peacefully near camp
    if (b.isChild) {
      b.roamTimer -= dt;
      if (b.roamTimer <= 0) {
        b.roamTimer = 2.6 + Math.random() * 2.5;
        b.roamAngle = Math.random() * Math.PI * 2;
        b.targetX = b.campX + Math.cos(b.roamAngle) * 28;
        b.targetY = b.campY + Math.sin(b.roamAngle) * 28;
      }
      const cdx = b.targetX - b.x;
      const cdy = b.targetY - b.y;
      const cd = Math.hypot(cdx, cdy);
      if (cd > 6) {
        moveSmoothWithSteering(b, b.targetX, b.targetY, 44, dt, {
          isSolidAt: cb.isSolidAt,
          isRoadAt: cb.isRoadAt,
          lookAhead: 18,
        });
      }
      updateWalkAnim(b, b.x, b.y, 0, {
        threshold: NPC_WALK_MOVE_THRESHOLD,
        facingFallback: b.facing ?? b.dir ?? 'down',
      });
      b.dir = b.facing ?? b.dir;
      b.walkPhase = b.walkAnimTime ?? b.walkPhase;
      if (b.facing === 'left') b.facingLeft = true;
      else if (b.facing === 'right') b.facingLeft = false;
      continue;
    }

    const distPlayer = Math.hypot(playerX - b.x, playerY - b.y);
    const isAggro = Boolean(b.aggroToPlayer);

    // 1. Opportunistic priority: execute lone traveling caravan first (even if player is nearby!)
    let targetCaravan: RegionalCaravan | null = null;
    let targetingExtraCaravan = false;
    let bestCarDist = isNight ? 420 : 165;
    if (!isAggro) {
      for (let ci = 0; ci < caravans.length; ci++) {
        const c = caravans[ci];
        if (c.status !== 'traveling' || c.cargoQty <= 0) continue;
        const cx = (c.tx + 0.5) * TILE_SIZE;
        const cy = (c.ty + 0.5) * TILE_SIZE;
        const d = Math.hypot(cx - b.x, cy - b.y);
        if (d < bestCarDist) {
          bestCarDist = d;
          targetCaravan = c;
        }
      }
      if (extraCaravan && extraCaravan.active) {
        const dExtra = Math.hypot(extraCaravan.x - b.x, extraCaravan.y - b.y);
        if (dExtra < bestCarDist) {
          bestCarDist = dExtra;
          targetCaravan = null;
          targetingExtraCaravan = true;
        }
      }
    }

    // Off-screen simulated route raid at night so bandit ecosystem impacts supply/prices
    if (isNight && !isAggro && b.raidSimCd <= 0 && caravans.length > 0 && distPlayer > 620) {
      const cand = caravans.find((c) => c.status === 'traveling' && c.cargoQty > 0);
      if (cand && Math.random() < 0.24) {
        b.raidSimCd = 55 + Math.random() * 45;
        addLootToBandit(b, cand.cargoItem, cand.cargoQty);
        b.coins += Math.round(cand.unitPrice * cand.cargoQty * 0.65);
        state.totalCaravansRaided += 1;
        cb.onCaravanRaided(b, cand, true);
        cand.cargoQty = 0;
        cand.wrecked = true;
        cand.status = 'wrecked';
        cand.respawnTimer = 60;
        cand.moving = false;
        cand.speedPx = 0;
        continue;
      }
      b.raidSimCd = 24;
    }

    // 1b. Opportunistic villager target (especially outdoor carpenter/mason working near forests/rocks!)
    let targetVillager: Villager | null = null;
    let bestVilDist = isNight ? 240 : 190;
    if (!isAggro && !targetCaravan && !targetingExtraCaravan && villagers && villagers.length > 0 && cb.onVillagerRaided) {
      for (let vi = 0; vi < villagers.length; vi++) {
        const vv = villagers[vi];
        if (vv.isIndoors || vv.deathRecorded || vv.marriedToPlayer || vv.profession === 'guard' || vv.hp <= 0) continue;
        const dxv = vv.x - b.x;
        const dyv = vv.y - b.y;
        const dSq = dxv * dxv + dyv * dyv;
        const bias = vv.profession === 'carpenter' || vv.profession === 'mason' ? 0.72 : 1.0;
        const effLimit = bestVilDist / bias;
        if (dSq < effLimit * effLimit) {
          const d = Math.sqrt(dSq);
          if (d * bias < bestVilDist) {
            bestVilDist = d * bias;
            targetVillager = vv;
          }
        }
      }
    }

    let goalX = b.targetX;
    let goalY = b.targetY;
    let moveSpeed = 38;
    let movingGoal = false;

    if (targetCaravan) {
      const cx = (targetCaravan.tx + 0.5) * TILE_SIZE;
      const cy = (targetCaravan.ty + 0.5) * TILE_SIZE;
      goalX = cx;
      goalY = cy;
      moveSpeed = 64;
      movingGoal = true;

      if (bestCarDist <= 34 && b.atkCd <= 0) {
        b.atkCd = 1.1;
        addLootToBandit(b, targetCaravan.cargoItem, targetCaravan.cargoQty);
        b.coins += Math.round(targetCaravan.unitPrice * targetCaravan.cargoQty * 0.7);
        state.totalCaravansRaided += 1;
        cb.onCaravanRaided(b, targetCaravan, false);
        targetCaravan.cargoQty = 0;
        targetCaravan.wrecked = true;
        targetCaravan.status = 'wrecked';
        targetCaravan.respawnTimer = 55;
        targetCaravan.moving = false;
        targetCaravan.speedPx = 0;
        // Immediately trigger thin mist around player & Ninja Shadow Step escape if player witnessed raid!
        if (distPlayer <= 250 && !b.aggroToPlayer) {
          cb.onTriggerPlayerMist?.(playerX, playerY);
          performBanditShadowStep(b, playerX, playerY, cb.isSolidAt, cb.onSmoke);
        }
        continue;
      }
    } else if (targetingExtraCaravan && extraCaravan && extraCaravan.active) {
      goalX = extraCaravan.x;
      goalY = extraCaravan.y;
      moveSpeed = 64;
      movingGoal = true;
      if (bestCarDist <= 38 && b.atkCd <= 0) {
        b.atkCd = 1.05;
        const destroyed = extraCaravan.onAttack(b);
        if (destroyed && distPlayer <= 250 && !b.aggroToPlayer) {
          cb.onTriggerPlayerMist?.(playerX, playerY);
          performBanditShadowStep(b, playerX, playerY, cb.isSolidAt, cb.onSmoke);
        }
        continue;
      }
    } else if (targetVillager && cb.onVillagerRaided) {
      goalX = targetVillager.x;
      goalY = targetVillager.y;
      moveSpeed = 60;
      movingGoal = true;
      const dv = Math.hypot(targetVillager.x - b.x, targetVillager.y - b.y);
      if (dv <= 30 && b.atkCd <= 0) {
        b.atkCd = 2.4;
        const lootItem: ItemId =
          targetVillager.profession === 'carpenter'
            ? 'wood'
            : targetVillager.profession === 'mason'
              ? 'stone'
              : 'fiber';
        addLootToBandit(b, lootItem, 2);
        b.coins += 10;
        cb.onVillagerRaided(b, targetVillager);
        if (distPlayer <= 260 && !b.aggroToPlayer) {
          cb.onTriggerPlayerMist?.(playerX, playerY);
          performBanditShadowStep(b, playerX, playerY, cb.isSolidAt, cb.onSmoke);
        }
        continue;
      }
    } else if (isAggro) {
      // Player hit this bandit -> turn and fight player!
      if (distPlayer <= 360) {
        goalX = playerX;
        goalY = playerY;
        moveSpeed = 64;
        movingGoal = true;
        if (distPlayer <= 28 && b.atkCd <= 0) {
          b.atkCd = 1.12;
          cb.onAttackPlayer(isNight ? 15 : 11, b);
        }
      } else {
        // Lose aggro gently if player ran very far away
        b.aggroToPlayer = false;
      }
    } else if (distPlayer <= 135) {
      // Non-aggro flee at reasonable speed with Ninja Shadow Step when player gets close
      if (distPlayer <= 92 && (b.shadowStepCd ?? 0) <= 0) {
        cb.onTriggerPlayerMist?.(playerX, playerY);
        const stepped = performBanditShadowStep(b, playerX, playerY, cb.isSolidAt, cb.onSmoke);
        if (stepped) continue;
      }
      const awayDx = b.x - playerX;
      const awayDy = b.y - playerY;
      const awayLen = Math.max(1, Math.hypot(awayDx, awayDy));
      goalX = b.x + (awayDx / awayLen) * 68;
      goalY = b.y + (awayDy / awayLen) * 68;
      moveSpeed = 76; // match NPC fleeing speed
      movingGoal = true;
    } else {
      // Calm roadside camp patrol
      b.roamTimer -= dt;
      if (b.roamTimer <= 0) {
        b.roamTimer = isNight ? 2.5 + Math.random() * 2.5 : 4.0 + Math.random() * 3.5;
        b.roamAngle = Math.random() * Math.PI * 2;
        const rad = isNight ? 130 : 48;
        b.targetX = b.campX + Math.cos(b.roamAngle) * rad;
        b.targetY = b.campY + Math.sin(b.roamAngle) * rad;
      }
      goalX = b.targetX;
      goalY = b.targetY;
      moveSpeed = baseSpeed === 64 ? 46 : 38;
    }

    const dx = goalX - b.x;
    const dy = goalY - b.y;
    const dist = Math.hypot(dx, dy);
    if (dist > (movingGoal ? 16 : 8)) {
      moveSmoothWithSteering(b, goalX, goalY, moveSpeed, dt, {
        isSolidAt: cb.isSolidAt,
        isRoadAt: cb.isRoadAt,
        lookAhead: 22,
      });
    }
    updateWalkAnim(b, b.x, b.y, 0, {
      threshold: NPC_WALK_MOVE_THRESHOLD,
      facingFallback: b.facing ?? b.dir ?? 'down',
    });
    b.dir = b.facing ?? b.dir;
    b.walkPhase = b.walkAnimTime ?? b.walkPhase;
    if (b.facing === 'left') b.facingLeft = true;
    else if (b.facing === 'right') b.facingLeft = false;
  }
}

function pxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Unified pixel-art 4-direction Bandit & Anak Bandit sprite reusing base NPC walk-cycle. */
export function drawBanditSprite(
  ctx: CanvasRenderingContext2D,
  b: BanditUnit,
  sx: number,
  sy: number,
  animTime: number,
  showLabel = false
): void {
  const x = Math.floor(sx);
  const footY = Math.floor(sy) + 4;
  const facing = b.facing ?? b.dir ?? (b.facingLeft ? 'left' : 'down');
  const moving = Boolean(b.isMoving) && (b.smokeFlashTimer ?? 0) <= 0.14;
  const phase = b.walkAnimTime ?? b.walkPhase ?? 0;
  const flash = b.hurtTimer > 0;
  const usePurple = b.name.charCodeAt(b.name.length - 1) % 2 === 1;
  const scarfCol = b.aggroToPlayer ? '#b8252f' : usePurple ? '#5e2c7a' : '#8c2238';

  const s = _banditDrawScratch;
  s.facing = facing;
  s.moving = moving;
  s.walkPhase = phase;
  s.animTime = animTime;
  s.name = showLabel ? b.name : undefined;

  if (b.isChild) {
    // Proportional ~0.82x child scale strictly pivoted at footY (zero vertical drift)
    s.isChild = true;
    s.role = 'child';
    s.roleOverlay = 'bandit_child';
    s.skinColor = '#e8bc94';
    s.hairColor = '#3f2e24';
    s.tunicColor = '#3a343b';
    s.pantsColor = '#262229';
    s.accentColor = scarfCol;
    s.overlayColor = scarfCol;
    ctx.save();
    ctx.translate(x, footY);
    ctx.scale(0.82, 0.82);
    drawUnifiedVillagerSprite(ctx, s, 0, 0, animTime, false, showLabel, 0, 0);
    ctx.restore();
    return;
  }

  // Lightweight thin mist / smoke puff behind bandit during Shadow Step or escape
  if ((b.smokeFlashTimer ?? 0) > 0) {
    const t = Math.min(1, (b.smokeFlashTimer ?? 0) / 0.36);
    const a = t * 0.45;
    const trailX = facing === 'left' ? 5 : facing === 'right' ? -5 : 0;
    const trailY = facing === 'up' ? 4 : facing === 'down' ? -4 : 0;
    ctx.fillStyle = `rgba(218, 224, 232, ${a.toFixed(2)})`;
    ctx.fillRect(x - 10 + Math.floor(trailX * (1 - t)), footY - 24 + Math.floor(trailY * (1 - t)), 20, 22);
    ctx.fillStyle = `rgba(110, 118, 134, ${(a * 0.5).toFixed(2)})`;
    ctx.fillRect(x - 7 - trailX, footY - 19 - trailY, 14, 15);
  } else if (moving && !b.aggroToPlayer) {
    // Ultra-lightweight thin trailing puff when fleeing fast
    const dx = facing === 'left' ? 7 : facing === 'right' ? -9 : -2;
    const dy = facing === 'up' ? 2 : -4;
    ctx.fillStyle = 'rgba(205, 212, 222, 0.22)';
    ctx.fillRect(x + dx, footY + dy, 4, 3);
  }

  s.isChild = false;
  s.role = 'citizen';
  s.roleOverlay = 'bandit';
  s.skinColor = '#e0b18c';
  s.hairColor = '#262129';
  s.tunicColor = flash ? '#f5f0f0' : '#2d2b30';
  s.pantsColor = '#1f1d22';
  s.accentColor = scarfCol;
  s.overlayColor = scarfCol;
  drawUnifiedVillagerSprite(ctx, s, x, footY, animTime, false, showLabel, 0, 0);

  // Loot sack indicator synced strictly to the shared NPC bobbing curve & symmetric left/right pivot
  if (b.loot.length > 1 || b.coins > 45) {
    const sackBob = sampleNpcWalkBob(phase, moving);
    const sackX = facing === 'up' ? x - 2 : x + (facing === 'left' ? 5 : -10);
    pxRect(ctx, sackX, footY - 14 + sackBob, 5, 6, '#9c6e3b');
    pxRect(ctx, sackX + 1, footY - 13 + sackBob, 3, 2, '#e3be5d');
  }

  // Tiny HP bar when injured
  if (b.hp < b.maxHp) {
    const pct = Math.max(0, Math.min(1, b.hp / b.maxHp));
    pxRect(ctx, x - 9, footY - 29, 18, 3, '#1e1410');
    pxRect(ctx, x - 8, footY - 28, Math.round(16 * pct), 1, '#e6423d');
  }
}

/** Cute outlined pixel-art sprite for the hatched baby dragon companion following the player. */
export function drawDragonHatchlingSprite(
  ctx: CanvasRenderingContext2D,
  h: DragonHatchlingState,
  sx: number,
  sy: number,
  animTime: number
): void {
  const x = Math.round(sx);
  const y = Math.round(sy);
  const hover = Math.round(Math.sin(animTime * 5.2) * 2.2);
  const flap = Math.sin(animTime * 11) > 0 ? -2 : 1;

  const palette =
    h.kind === 'fire'
      ? { body: '#d93829', belly: '#ffb84d', wing: '#8f1b18' }
      : h.kind === 'ice'
        ? { body: '#49a8db', belly: '#ccf6ff', wing: '#296b94' }
        : h.kind === 'shadow'
          ? { body: '#6b4cb8', belly: '#e3d1ff', wing: '#38236e' }
          : { body: '#4fa857', belly: '#d2f58a', wing: '#2e6b35' };

  pxRect(ctx, x - 6, y - 2, 12, 4, 'rgba(12,10,8,0.28)');
  const by = y - 12 + hover;
  pxRect(ctx, x - 11, by - 4 + flap, 6, 5, '#241612');
  pxRect(ctx, x - 10, by - 3 + flap, 4, 3, palette.wing);
  pxRect(ctx, x + 5, by - 4 + flap, 6, 5, '#241612');
  pxRect(ctx, x + 6, by - 3 + flap, 4, 3, palette.wing);
  pxRect(ctx, x - 6, by - 4, 12, 10, '#241612');
  pxRect(ctx, x - 5, by - 3, 10, 8, palette.body);
  pxRect(ctx, x - 3, by, 6, 4, palette.belly);
  const hx = h.facingLeft ? x - 6 : x - 2;
  pxRect(ctx, hx, by - 9, 8, 6, '#241612');
  pxRect(ctx, hx + 1, by - 8, 6, 4, palette.body);
  pxRect(ctx, hx + (h.facingLeft ? 2 : 5), by - 7, 1, 1, '#fff8c9');
  pxRect(ctx, hx + 1, by - 10, 2, 2, '#f0d890');
  pxRect(ctx, hx + 5, by - 10, 2, 2, '#f0d890');
  pxRect(ctx, x + (h.facingLeft ? 5 : -8), by + 1, 3, 3, palette.body);
}
