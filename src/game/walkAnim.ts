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
export const NPC_WALK_PHASE_SPEED = 8.6;
export const NPC_WALK_MOVE_THRESHOLD = 0.12;
export const NPC_WALK_BOB_AMP = -1.55;
export const NPC_WALK_STEP_AMP = 2.05;

/** Smooth natural vertical double-bounce hip bob (0 when idle, natural arc when moving). */
export function sampleNpcWalkBob(phase: number, moving: boolean): number {
  if (!moving) return 0;
  const s = Math.sin(phase);
  // s*s eases cleanly at foot plant and peaks softly mid-stride without robotic popping
  return Math.round(s * s * NPC_WALK_BOB_AMP * 2) / 2;
}

/** Smooth continuous stride oscillation curve (0 when idle). */
export function sampleNpcWalkStep(phase: number, moving: boolean): number {
  if (!moving) return 0;
  return Math.round(Math.sin(phase) * NPC_WALK_STEP_AMP * 2) / 2;
}

/** Subtle organic breathing offset for idle living entities (zero allocations). */
export function sampleBreath(time: number, amp = 0.45): number {
  return Math.sin(time * 2.1) * amp;
}

/** Dynamic contact shadow scale (shrinks naturally as an entity jumps, floats, or flies higher). */
export function sampleDynamicShadowScale(heightOffset: number, falloff = 0.045, minScale = 0.58): number {
  const h = heightOffset > 0 ? heightOffset : 0;
  const sc = 1 - h * falloff;
  return sc < minScale ? minScale : sc > 1.08 ? 1.08 : sc;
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
  const c = Math.cos(walkAnimTime);
  const absS = s < 0 ? -s : s;
  // Natural eased gait cycle: smooth half-pixel steps eliminate rigid snapping while staying crisp
  const easedStep = s * (0.85 + 0.15 * absS);
  const leftLiftWave = s > 0 ? s : 0;
  const rightLiftWave = s < 0 ? -s : 0;
  const roundHalf = (v: number) => Math.round(v * 2) / 2;

  out.stride = roundHalf(easedStep * strideAmp);
  // Subtle double-bounce hip bob peaking mid-stride and easing gently at foot contact
  out.bob = roundHalf(-(s * s) * bobAmp);
  // Arms counter-swing slightly lagged behind leg phase for organic momentum
  out.armSwing = roundHalf(Math.sin(walkAnimTime - 0.18) * armAmp);
  // Trailing cloth/cape lags further behind body bounce
  out.capeSway = roundHalf((0.55 + 0.45 * Math.abs(c)) * capeAmp);

  if (out.facingSide) {
    out.leftLegX = roundHalf(easedStep * strideAmp);
    out.rightLegX = roundHalf(-easedStep * strideAmp);
    out.leftLegY = roundHalf(-leftLiftWave * legLift);
    out.rightLegY = roundHalf(-rightLiftWave * legLift);
  } else {
    out.leftLegX = 0;
    out.rightLegX = 0;
    out.leftLegY = roundHalf(-leftLiftWave * legLift);
    out.rightLegY = roundHalf(-rightLiftWave * legLift);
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
  /** Alternating left/right steering bias (1 | -1) to prevent corner/lane deadlocks. */
  sideBias?: 1 | -1;
}

const _ROAD_STEER_ANGLES = [0, 0.48, -0.48, 0.96, -0.96];
const _AVOID_WHISKER_ANGLES = [0.52, -0.52, 1.04, -1.04];

/**
 * Unified smooth per-frame movement with:
 * - Clamped dt <= 0.05s (never jumps 1-2 tiles in one tick)
 * - Lightweight 3-way whisker obstacle avoidance (zero allocations) before colliding
 * - Optional road/path tile priority steering (O(1) probe, zero A* overhead)
 * - Full obstacle collision check with axis sliding & perpendicular fallback
 * - Optional sideBias (1 | -1) to avoid corner/lane deadlocks
 */
const _AVOID_WHISKER_ANGLES_FLIP = [0.48, -0.48, 0.96, -0.96, 1.48, -1.48];
const _DEPENETRATE_DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [0.7071, 0.7071],
  [-0.7071, 0.7071],
  [0.7071, -0.7071],
  [-0.7071, -0.7071],
];

/**
 * Hard depenetration: if an actor overlaps any solid building/wall/obstacle,
 * snap it directly to the nearest clear position along expanding 8-way rings.
 * Zero heap allocations; safe for low-end devices.
 */
export function depentrateFromSolid(
  pos: { x: number; y: number },
  isSolidAt: (wx: number, wy: number) => boolean,
  maxRadius = 32
): boolean {
  if (!isSolidAt(pos.x, pos.y)) return false;
  for (let r = 4; r <= maxRadius; r += 4) {
    for (let i = 0; i < _DEPENETRATE_DIRS.length; i++) {
      const d = _DEPENETRATE_DIRS[i];
      const cx = pos.x + d[0] * r;
      const cy = pos.y + d[1] * r;
      if (!isSolidAt(cx, cy)) {
        pos.x = cx;
        pos.y = cy;
        return true;
      }
    }
  }
  return false;
}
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
  const rawDirX = dx / dist;
  const rawDirY = dy / dist;
  let dirX = rawDirX;
  let dirY = rawDirY;
  const step = Math.min(dist, speed * safeDt);
  const startBlocked = opts.isSolidAt(pos.x, pos.y);
  if (startBlocked) {
    // Hard depenetrate out of walls/buildings immediately — never walk deeper inside!
    const freed = depentrateFromSolid(pos, opts.isSolidAt, 32);
    if (!freed) return false;
  }
  const probe = opts.lookAhead ?? 20;
  const sideFlip = opts.sideBias === -1;

  if (dist > 10) {
    if (opts.isRoadAt && dist > 18) {
      // Combined road-priority + obstacle-avoidance 5-ray probe
      const baseAngle = Math.atan2(rawDirY, rawDirX);
      let bestScore = -999;
      let bestX = rawDirX;
      let bestY = rawDirY;
      for (let i = 0; i < _ROAD_STEER_ANGLES.length; i++) {
        const ang = baseAngle + _ROAD_STEER_ANGLES[i];
        const cx = Math.cos(ang);
        const cy = Math.sin(ang);
        const midX = pos.x + cx * (probe * 0.55);
        const midY = pos.y + cy * (probe * 0.55);
        const px = pos.x + cx * probe;
        const py = pos.y + cy * probe;
        if (opts.isSolidAt(midX, midY) || opts.isSolidAt(px, py)) continue;
        const onRoad = opts.isRoadAt(px, py) ? 1.0 : 0.0;
        const align = cx * rawDirX + cy * rawDirY;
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
    } else {
      // Lightweight 3-way whisker obstacle avoidance (center + left/right, wider side only if blocked)
      const fwdBlocked =
        opts.isSolidAt(pos.x + rawDirX * (probe * 0.55), pos.y + rawDirY * (probe * 0.55)) ||
        opts.isSolidAt(pos.x + rawDirX * probe, pos.y + rawDirY * probe);
      if (fwdBlocked) {
        const baseAngle = Math.atan2(rawDirY, rawDirX);
        const whiskers = sideFlip ? _AVOID_WHISKER_ANGLES_FLIP : _AVOID_WHISKER_ANGLES;
        for (let i = 0; i < whiskers.length; i++) {
          const ang = baseAngle + whiskers[i];
          const cx = Math.cos(ang);
          const cy = Math.sin(ang);
          if (
            !opts.isSolidAt(pos.x + cx * (probe * 0.55), pos.y + cy * (probe * 0.55)) &&
            !opts.isSolidAt(pos.x + cx * probe, pos.y + cy * probe)
          ) {
            dirX = cx;
            dirY = cy;
            break;
          }
        }
      }
    }
  }

  const candX = pos.x + dirX * step;
  const candY = pos.y + dirY * step;

  // 1) Direct steered step (strictly never enters solid obstacle)
  if (!opts.isSolidAt(candX, candY)) {
    pos.x = candX;
    pos.y = candY;
    return true;
  }

  // 2) Smooth X-axis slide
  const tryX = pos.x + rawDirX * step;
  if (!opts.isSolidAt(tryX, pos.y)) {
    pos.x = tryX;
    return true;
  }

  // 3) Smooth Y-axis slide
  const tryY = pos.y + rawDirY * step;
  if (!opts.isSolidAt(pos.x, tryY)) {
    pos.y = tryY;
    return true;
  }

  // 4) Gentle perpendicular slide so entity never stalls dead against corners
  const perpStep = step * 0.72;
  const p1x = pos.x - rawDirY * perpStep;
  const p1y = pos.y + rawDirX * perpStep;
  if (!opts.isSolidAt(p1x, p1y)) {
    pos.x = p1x;
    pos.y = p1y;
    return true;
  }
  const p2x = pos.x + rawDirY * perpStep;
  const p2y = pos.y - rawDirX * perpStep;
  if (!opts.isSolidAt(p2x, p2y)) {
    pos.x = p2x;
    pos.y = p2y;
    return true;
  }

  return false;
}

