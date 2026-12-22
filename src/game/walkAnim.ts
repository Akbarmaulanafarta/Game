import type { Direction } from './types';

/**
 * Lightweight optional fields attached to animated entities.
 * All fields are optional so old saves load cleanly without migration errors.
 */
export interface WalkAnimState {
  facing?: Direction;
  walkAnimTime?: number;
  isMoving?: boolean;
  lastAnimX?: number;
  lastAnimY?: number;
}

export interface WalkAnimUpdateOptions {
  /** Minimum pixel displacement required to count as real movement (default: 0.12px). */
  threshold?: number;
  /** Phase radians added per second while moving (default: 8.0). */
  speed?: number;
  /** Fallback facing when entity has not moved yet. */
  facingFallback?: Direction;
  /** Displacement above this is treated as a teleport/blink (updates facing, skips phase spike). */
  teleportThreshold?: number;
}

export interface WalkPoseOptions {
  /** Horizontal stride offset in side views (default: 2px). */
  strideAmp?: number;
  /** Vertical boot lift in front/back views (default: 1px). */
  legLift?: number;
  /** Body/head vertical bob while moving (default: 1px). */
  bobAmp?: number;
  /** Arm/weapon swing amplitude (default: 1px). */
  armAmp?: number;
  /** Cape/scarf trail sway amplitude (default: 1px). */
  capeAmp?: number;
}

export interface WalkPose {
  facing: Direction;
  facingLeft: boolean;
  facingUp: boolean;
  facingSide: boolean;
  moving: boolean;
  /** Alternating signed stride (-strideAmp..strideAmp); strictly 0 when idle. */
  stride: number;
  /** Left leg Y offset (integer); strictly 0 when idle. */
  leftLegY: number;
  /** Right leg Y offset (integer); strictly 0 when idle. */
  rightLegY: number;
  /** Left leg X offset for side-view walk (integer); strictly 0 when idle. */
  leftLegX: number;
  /** Right leg X offset for side-view walk (integer); strictly 0 when idle. */
  rightLegX: number;
  /** Arm/weapon swing offset (integer); strictly 0 when idle. */
  armSwing: number;
  /** Upward body/head bob (0 or -bobAmp); strictly 0 when idle. */
  bob: number;
  /** Flowing scarf/cape sway offset (integer); strictly 0 when idle. */
  capeSway: number;
}

const MAX_WALK_PHASE = Math.PI * 200;

/** Single source-of-truth NPC/pedagang walk-cycle constants (shared by Guard, Hero, Bandit, Anak Bandit). */
export const NPC_WALK_PHASE_SPEED = 9.0;
export const NPC_WALK_MOVE_THRESHOLD = 0.12;
export const NPC_WALK_BOB_AMP = -1.4;
export const NPC_WALK_STEP_AMP = 1.8;

/** Exact NPC/pedagang vertical bob curve (integer pixel, strictly 0 when idle). */
export function sampleNpcWalkBob(phase: number, moving: boolean): number {
  return moving ? Math.floor(Math.abs(Math.sin(phase)) * NPC_WALK_BOB_AMP) : 0;
}

/** Exact NPC/pedagang stride oscillation curve (integer pixel, strictly 0 when idle). */
export function sampleNpcWalkStep(phase: number, moving: boolean): number {
  return moving ? Math.floor(Math.sin(phase) * NPC_WALK_STEP_AMP) : 0;
}

/**
 * Resolves dominant 4-way facing direction from a displacement vector.
 */
export function resolveFacing4(
  dx: number,
  dy: number,
  fallback: Direction = 'down'
): Direction {
  const adx = dx < 0 ? -dx : dx;
  const ady = dy < 0 ? -dy : dy;
  if (adx < 0.01 && ady < 0.01) return fallback;
  if (adx >= ady) {
    return dx < 0 ? 'left' : 'right';
  }
  return dy < 0 ? 'up' : 'down';
}

/**
 * Advances `walkAnimTime` ONLY when the entity genuinely moved beyond `threshold`.
 * When stopped, marks `isMoving = false` and keeps the last `facing` direction.
 */
export function updateWalkAnim(
  state: WalkAnimState,
  x: number,
  y: number,
  dt: number,
  opts?: WalkAnimUpdateOptions
): boolean {
  const threshold = opts?.threshold ?? NPC_WALK_MOVE_THRESHOLD;
  const speed = opts?.speed ?? NPC_WALK_PHASE_SPEED;
  const fallback = opts?.facingFallback ?? state.facing ?? 'down';
  const teleportThreshold = opts?.teleportThreshold ?? 42;

  if (state.lastAnimX === undefined || state.lastAnimY === undefined) {
    state.lastAnimX = x;
    state.lastAnimY = y;
    if (!state.facing) state.facing = fallback;
    state.isMoving = false;
    return false;
  }

  const dx = x - state.lastAnimX;
  const dy = y - state.lastAnimY;
  const distSq = dx * dx + dy * dy;

  state.lastAnimX = x;
  state.lastAnimY = y;

  if (distSq <= threshold * threshold) {
    state.isMoving = false;
    if (!state.facing) state.facing = fallback;
    return false;
  }

  state.facing = resolveFacing4(dx, dy, fallback);

  // Teleport / Shadow Step: update facing cleanly & pause briefly without jumping walk phase
  if (distSq >= teleportThreshold * teleportThreshold) {
    state.isMoving = false;
    return false;
  }

  const safeDt = dt > 0 ? (dt > 0.05 ? 0.05 : dt) : 0;
  if (safeDt > 0) {
    state.walkAnimTime = ((state.walkAnimTime ?? 0) + safeDt * speed) % MAX_WALK_PHASE;
  }
  state.isMoving = true;
  return true;
}

/** Creates a reusable zero-allocation scratch pose object for render loops. */
export function createWalkPose(): WalkPose {
  return {
    facing: 'down',
    facingLeft: false,
    facingUp: false,
    facingSide: false,
    moving: false,
    stride: 0,
    leftLegY: 0,
    rightLegY: 0,
    leftLegX: 0,
    rightLegX: 0,
    armSwing: 0,
    bob: 0,
    capeSway: 0,
  };
}

/**
 * Computes crisp integer 4-direction walk pose into `out` (zero heap allocation).
 * When `moving` is false, returns a strictly still idle pose (feet together, zero bob/jitter).
 */
export function computeWalkPose(
  facing: Direction,
  walkAnimTime: number,
  moving: boolean,
  opts: WalkPoseOptions | undefined,
  out: WalkPose
): WalkPose {
  out.facing = facing;
  out.facingLeft = facing === 'left';
  out.facingUp = facing === 'up';
  out.facingSide = facing === 'left' || facing === 'right';
  out.moving = moving;

  if (!moving) {
    out.stride = 0;
    out.leftLegY = 0;
    out.rightLegY = 0;
    out.leftLegX = 0;
    out.rightLegX = 0;
    out.armSwing = 0;
    out.bob = 0;
    out.capeSway = 0;
    return out;
  }

  const strideAmp = opts?.strideAmp ?? 2;
  const legLift = opts?.legLift ?? 1;
  const bobAmp = opts?.bobAmp ?? 1;
  const armAmp = opts?.armAmp ?? 1;
  const capeAmp = opts?.capeAmp ?? 1;

  const s = Math.sin(walkAnimTime);
  const absS = s < 0 ? -s : s;
  // Crisp discrete phase steps (-1, 0, +1) prevent sub-pixel shimmer on low-end screens
  const stepSign = s > 0.25 ? 1 : s < -0.25 ? -1 : 0;

  out.stride = stepSign * strideAmp;
  out.bob = absS > 0.45 ? -bobAmp : 0;
  out.armSwing = stepSign * armAmp;
  out.capeSway = absS > 0.5 ? capeAmp : 0;

  if (out.facingSide) {
    out.leftLegX = stepSign * strideAmp;
    out.rightLegX = -stepSign * strideAmp;
    out.leftLegY = stepSign > 0 ? -legLift : 0;
    out.rightLegY = stepSign < 0 ? -legLift : 0;
  } else {
    out.leftLegX = 0;
    out.rightLegX = 0;
    out.leftLegY = stepSign > 0 ? -legLift : 0;
    out.rightLegY = stepSign < 0 ? -legLift : 0;
  }

  return out;
}

/** Integer-snapped fillRect helper matching crisp pixel art rendering. */
export function pxFloor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

export interface MoveSteerOptions {
  isSolidAt: (wx: number, wy: number) => boolean;
  isRoadAt?: (wx: number, wy: number) => boolean;
  /** Lookahead distance for lightweight road-tile bias (default: 22px). */
  lookAhead?: number;
}

const _STEER_ANGLES = [0, 0.48, -0.48, 0.96, -0.96];

/**
 * Unified smooth per-frame movement with:
 * - Clamped dt <= 0.05s (never jumps 1-2 tiles in one tick)
 * - Optional road/path tile priority steering (O(1) 5-ray probe, zero A* overhead)
 * - Full obstacle collision check with axis sliding & perpendicular fallback
 */
export function moveSmoothWithSteering(
  pos: { x: number; y: number },
  goalX: number,
  goalY: number,
  speed: number,
  dt: number,
  opts: MoveSteerOptions
): boolean {
  const safeDt = dt > 0 ? (dt > 0.05 ? 0.05 : dt) : 0;
  if (safeDt <= 0 || speed <= 0) return false;

  const dx = goalX - pos.x;
  const dy = goalY - pos.y;
  const distSq = dx * dx + dy * dy;
  if (distSq <= 0.04) return false;

  const dist = Math.sqrt(distSq);
  let dirX = dx / dist;
  let dirY = dy / dist;
  const step = Math.min(dist, speed * safeDt);
  const startBlocked = opts.isSolidAt(pos.x, pos.y);

  // Lightweight road/path preference (keeps characters walking along roads when clear)
  if (opts.isRoadAt && dist > 18 && !startBlocked) {
    const baseAngle = Math.atan2(dirY, dirX);
    const probe = opts.lookAhead ?? 22;
    let bestScore = -999;
    let bestX = dirX;
    let bestY = dirY;
    for (let i = 0; i < _STEER_ANGLES.length; i++) {
      const a = _STEER_ANGLES[i];
      const ang = baseAngle + a;
      const cx = Math.cos(ang);
      const cy = Math.sin(ang);
      const px = pos.x + cx * probe;
      const py = pos.y + cy * probe;
      if (opts.isSolidAt(px, py)) continue;
      const onRoad = opts.isRoadAt(px, py) ? 1.0 : 0.0;
      const align = cx * dirX + cy * dirY; // 1.0 straight, ~0.57 at 55 deg
      const score = align + onRoad * 0.55;
      if (score > bestScore) {
        bestScore = score;
        bestX = cx;
        bestY = cy;
      }
    }
    if (bestScore > -900) {
      dirX = bestX;
      dirY = bestY;
    }
  }

  const candX = pos.x + dirX * step;
  const candY = pos.y + dirY * step;

  // 1) Direct diagonal/straight step
  if (startBlocked || !opts.isSolidAt(candX, candY)) {
    pos.x = candX;
    pos.y = candY;
    return true;
  }

  // 2) Smooth X-axis slide
  const tryX = pos.x + (dx / dist) * step;
  if (!opts.isSolidAt(tryX, pos.y)) {
    pos.x = tryX;
    return true;
  }

  // 3) Smooth Y-axis slide
  const tryY = pos.y + (dy / dist) * step;
  if (!opts.isSolidAt(pos.x, tryY)) {
    pos.y = tryY;
    return true;
  }

  // 4) Gentle perpendicular slide so entity never stalls dead against corners
  const perpStep = step * 0.72;
  const p1x = pos.x - (dy / dist) * perpStep;
  const p1y = pos.y + (dx / dist) * perpStep;
  if (!opts.isSolidAt(p1x, p1y)) {
    pos.x = p1x;
    pos.y = p1y;
    return true;
  }
  const p2x = pos.x + (dy / dist) * perpStep;
  const p2y = pos.y - (dx / dist) * perpStep;
  if (!opts.isSolidAt(p2x, p2y)) {
    pos.x = p2x;
    pos.y = p2y;
    return true;
  }

  return false;
}

