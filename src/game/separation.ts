import { TILE_SIZE } from './constants';

export interface SepActor {
  x: number;
  y: number;
  /** Desired minimum spacing radius multiplier (e.g. 1.0 normal, 1.15 guard/hero). */
  radius: number;
  /** Inverse push weight (0 = immovable, 1 = normal, 0.5 = heavy guard). */
  invWeight: number;
  /** Deterministic sign bit for sideways anti-deadlock bias. */
  biasSign: number;
  /** Apply the resolved safe displacement back to the real actor. */
  apply: (nx: number, ny: number) => void;
}

// Pre-allocated flat object pool & spatial hash buckets (ZERO per-frame GC allocations!)
const MAX_ACTORS = 160;
const MAX_NEIGHBORS_PER_ACTOR = 6;
const CELL_SIZE = TILE_SIZE; // 32px cells
const CELL_SHIFT = 16;

const _pool: SepActor[] = [];
for (let i = 0; i < MAX_ACTORS; i++) {
  _pool.push({
    x: 0,
    y: 0,
    radius: 17,
    invWeight: 1,
    biasSign: 1,
    apply: () => {},
  });
}
const _buckets = new Map<number, number[]>();
const _usedKeys: number[] = [];
const _bucketPool: number[][] = [];
let _actorCount = 0;

function getBucketKey(cx: number, cy: number): number {
  return ((cx & 0x7fff) << CELL_SHIFT) | (cy & 0x7fff);
}

/** Reset the spatial separation pool for a new tick (zero allocations). */
export function beginSeparationPass(): void {
  _actorCount = 0;
  for (let i = 0; i < _usedKeys.length; i++) {
    const k = _usedKeys[i];
    const b = _buckets.get(k);
    if (b) {
      b.length = 0;
      _bucketPool.push(b);
      _buckets.delete(k);
    }
  }
  _usedKeys.length = 0;
}

/** Register a movable actor into the bounded spatial grid (skipped once pool hits cap). */
export function registerSeparationActor(
  x: number,
  y: number,
  radius: number,
  invWeight: number,
  biasSeed: number,
  apply: (nx: number, ny: number) => void
): void {
  if (_actorCount >= MAX_ACTORS) return;
  const idx = _actorCount++;
  const slot = _pool[idx];
  slot.x = x;
  slot.y = y;
  slot.radius = radius;
  slot.invWeight = invWeight;
  slot.biasSign = (biasSeed & 1) === 0 ? 1 : -1;
  slot.apply = apply;

  const cx = Math.floor(x / CELL_SIZE);
  const cy = Math.floor(y / CELL_SIZE);
  const key = getBucketKey(cx, cy);
  let bucket = _buckets.get(key);
  if (!bucket) {
    bucket = _bucketPool.length > 0 ? _bucketPool.pop()! : [];
    _buckets.set(key, bucket);
    _usedKeys.push(key);
  }
  bucket.push(idx);
}

/**
 * Resolve bounded O(N) soft separation + anti-deadlock sideways bias across all registered actors.
 * Never pushes any actor into a solid wall, house, tree, rock, fence, or water.
 */
export function resolveSeparationPass(
  dt: number,
  isSolidAt: (wx: number, wy: number) => boolean
): void {
  const safeDt = dt > 0 ? (dt > 0.05 ? 0.05 : dt) : 0;
  if (safeDt <= 0 || _actorCount < 2) return;
  const maxStep = Math.max(0.8, 34 * safeDt);

  for (let i = 0; i < _actorCount; i++) {
    const a = _pool[i];
    if (a.invWeight <= 0) continue;

    const acx = Math.floor(a.x / CELL_SIZE);
    const acy = Math.floor(a.y / CELL_SIZE);
    let pushX = 0;
    let pushY = 0;
    let checked = 0;

    for (let dy = -1; dy <= 1 && checked < MAX_NEIGHBORS_PER_ACTOR; dy++) {
      for (let dx = -1; dx <= 1 && checked < MAX_NEIGHBORS_PER_ACTOR; dx++) {
        const bucket = _buckets.get(getBucketKey(acx + dx, acy + dy));
        if (!bucket) continue;
        for (let bi = 0; bi < bucket.length && checked < MAX_NEIGHBORS_PER_ACTOR; bi++) {
          const j = bucket[bi];
          if (j === i) continue;
          const b = _pool[j];
          const minDist = (a.radius + b.radius) * 0.54;
          const sx = a.x - b.x;
          const sy = a.y - b.y;
          const dSq = sx * sx + sy * sy;
          if (dSq >= minDist * minDist) continue;
          checked++;

          let nx: number;
          let ny: number;
          let dist: number;
          if (dSq < 0.04) {
            const ang = ((i * 2.39996 + j * 1.13) % (Math.PI * 2));
            nx = Math.cos(ang);
            ny = Math.sin(ang);
            dist = 0.2;
          } else {
            dist = Math.sqrt(dSq);
            nx = sx / dist;
            ny = sy / dist;
          }

          const overlap = minDist - dist;
          // Soft separation + gentle sideways anti-deadlock bias when passing closely
          const sideSign = a.biasSign * (i < j ? 1 : -1);
          const sideFactor = dist < minDist * 0.78 ? 0.28 * sideSign : 0;
          const mag = overlap * 0.48 * a.invWeight;
          pushX += (nx - ny * sideFactor) * mag;
          pushY += (ny + nx * sideFactor) * mag;
        }
      }
    }

    if (pushX === 0 && pushY === 0) continue;
    const pLen = Math.hypot(pushX, pushY);
    if (pLen > maxStep) {
      const s = maxStep / pLen;
      pushX *= s;
      pushY *= s;
    }

    const tx = a.x + pushX;
    const ty = a.y + pushY;
    if (!isSolidAt(tx, ty)) {
      a.x = tx;
      a.y = ty;
      a.apply(tx, ty);
    } else if (!isSolidAt(tx, a.y)) {
      a.x = tx;
      a.apply(tx, a.y);
    } else if (!isSolidAt(a.x, ty)) {
      a.y = ty;
      a.apply(a.x, ty);
    }
  }
}
