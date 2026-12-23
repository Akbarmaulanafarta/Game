import { TILE_SIZE } from './constants';
import { TileType, type Season, type VillageLandmark, type VillageLandmarkKind, type VillageState, type WorldData } from './types';

// Offscreen pre-baked static landmark sprite cache for high FPS on low-end devices
const _landmarkCache = new Map<string, HTMLCanvasElement>();

interface LandmarkSpec {
  id: string;
  kind: VillageLandmarkKind;
  name: string;
  halfW: number; // collision half width in tiles (logical footprint around tx)
  halfH: number; // collision half height in tiles (logical footprint around ty)
  preferOffsets: [number, number][]; // preferred offsets from village center
  canvasW: number;
  canvasH: number;
  originX: number; // world-center X inside offscreen canvas
  originY: number; // footY baseline inside offscreen canvas
  visTop: number; // culling top margin (prevents tall roof/spire flicker!)
  visBot: number;
  visHalfW: number;
}

const LANDMARK_SPECS: LandmarkSpec[] = [
  {
    id: 'elaria_teahouse',
    kind: 'teahouse',
    name: 'Kedai Teh Elaria',
    halfW: 1,
    halfH: 1,
    preferOffsets: [
      [-6, -4],
      [6, -4],
      [-7, 3],
      [7, 3],
      [-8, 0],
    ],
    canvasW: 112,
    canvasH: 96,
    originX: 56,
    originY: 74,
    visTop: 84,
    visBot: 26,
    visHalfW: 60,
  },
  {
    id: 'elaria_bell_tower',
    kind: 'bell_tower',
    name: 'Menara Lonceng Alun-Alun',
    halfW: 1,
    halfH: 1,
    preferOffsets: [
      [0, -6],
      [-4, -6],
      [4, -6],
      [0, 6],
      [6, -6],
    ],
    canvasW: 80,
    canvasH: 128,
    originX: 40,
    originY: 110,
    visTop: 132,
    visBot: 24,
    visHalfW: 48,
  },
  {
    id: 'elaria_garden_gazebo',
    kind: 'garden_gazebo',
    name: 'Gazebo Taman & Air Mancur',
    halfW: 2,
    halfH: 1,
    preferOffsets: [
      [6, 4],
      [-6, 5],
      [8, -2],
      [-8, 2],
      [5, 7],
    ],
    canvasW: 128,
    canvasH: 96,
    originX: 64,
    originY: 72,
    visTop: 82,
    visBot: 28,
    visHalfW: 70,
  },
  {
    id: 'elaria_guard_post',
    kind: 'guard_post',
    name: 'Pos Jaga & Papan Sayembara',
    halfW: 1,
    halfH: 1,
    preferOffsets: [
      [2, 2],
      [-2, 2],
      [2, 3],
      [-2, 3],
      [2, 1],
      [-2, 1],
      [0, -2],
      [2, -1],
      [-2, -1],
      [3, 2],
      [-3, 2],
      [0, 3],
    ],
    canvasW: 96,
    canvasH: 80,
    originX: 48,
    originY: 60,
    visTop: 68,
    visBot: 24,
    visHalfW: 54,
  },
];

const SPEC_BY_KIND: Record<VillageLandmarkKind, LandmarkSpec> = {
  teahouse: LANDMARK_SPECS[0],
  bell_tower: LANDMARK_SPECS[1],
  garden_gazebo: LANDMARK_SPECS[2],
  guard_post: LANDMARK_SPECS[3],
};

function isRoadLikeTile(tile: TileType): boolean {
  return (
    tile === TileType.DIRT ||
    tile === TileType.BRIDGE ||
    tile === TileType.STONE_FLOOR ||
    tile === TileType.RUINS_FLOOR
  );
}

function isWalkableFirmLand(tile: TileType): boolean {
  return (
    tile !== TileType.WATER &&
    tile !== TileType.DEEP_WATER &&
    tile !== TileType.LAVA &&
    tile !== TileType.MOUNTAIN &&
    tile !== TileType.SWAMP_MUD &&
    !isRoadLikeTile(tile)
  );
}

/**
 * Checks whether a landmark footprint (plus safety buffer) stays strictly off roads,
 * water, buildings, cemetery, and previously placed landmarks.
 */
function isLandmarkSpotClear(
  world: WorldData,
  village: VillageState,
  cx: number,
  cy: number,
  spec: LandmarkSpec,
  placed: VillageLandmark[],
  roadBuffer: number
): boolean {
  const minX = cx - spec.halfW - roadBuffer;
  const maxX = cx + spec.halfW + roadBuffer;
  const minY = cy - spec.halfH - roadBuffer;
  const maxY = cy + spec.halfH + roadBuffer;
  if (minX < 2 || minY < 2 || maxX >= world.width - 2 || maxY >= world.height - 2) return false;

  // Check road buffer across expanded rectangle
  for (let ty = minY; ty <= maxY; ty++) {
    const rowOff = ty * world.width;
    for (let tx = minX; tx <= maxX; tx++) {
      const tile = world.tiles[rowOff + tx];
      if (isRoadLikeTile(tile)) return false;
      // Core footprint must be solid dry ground (no water, lava, mountain, swamp)
      if (
        tx >= cx - spec.halfW &&
        tx <= cx + spec.halfW &&
        ty >= cy - spec.halfH &&
        ty <= cy + spec.halfH
      ) {
        if (!isWalkableFirmLand(tile)) return false;
      }
    }
  }

  // Avoid player spawn campfire cluster (allow notice board guard_post closer to village square)
  const spTx = Math.floor(world.spawnX / TILE_SIZE);
  const spTy = Math.floor(world.spawnY / TILE_SIZE);
  const spPad = spec.kind === 'guard_post' ? 1 : 3;
  if (Math.abs(cx - spTx) <= spec.halfW + spPad && Math.abs(cy - spTy) <= spec.halfH + spPad) {
    return false;
  }

  // Avoid village buildings with comfortable clearance (allow guard_post slightly snugger in center plaza)
  const bldgPad = spec.kind === 'guard_post' ? 1 : 2;
  for (let i = 0; i < village.buildings.length; i++) {
    const b = village.buildings[i];
    if (Math.abs(cx - b.tx) <= spec.halfW + bldgPad && Math.abs(cy - b.ty) <= spec.halfH + bldgPad) {
      return false;
    }
  }

  // Avoid cemetery bounds + 2-tile margin
  const cem = village.cemetery;
  if (cem) {
    const cemHw = Math.ceil((cem.width ?? 6) / 2);
    const cemHh = Math.ceil((cem.height ?? 5) / 2);
    if (
      Math.abs(cx - cem.centerTx) <= spec.halfW + cemHw + 2 &&
      Math.abs(cy - cem.centerTy) <= spec.halfH + cemHh + 2
    ) {
      return false;
    }
  }

  // Avoid farmer gardens
  if (Array.isArray(village.farmerGardens)) {
    for (let i = 0; i < village.farmerGardens.length; i++) {
      const g = village.farmerGardens[i];
      if (
        cx + spec.halfW + 1 >= g.tx &&
        cx - spec.halfW - 1 <= g.tx + g.width &&
        cy + spec.halfH + 1 >= g.ty &&
        cy - spec.halfH - 1 <= g.ty + g.height
      ) {
        return false;
      }
    }
  }

  // Avoid overlapping other placed landmarks (plus 2-tile walkway gap)
  for (let i = 0; i < placed.length; i++) {
    const o = placed[i];
    const os = SPEC_BY_KIND[o.kind];
    if (
      Math.abs(cx - o.tx) <= spec.halfW + os.halfW + 2 &&
      Math.abs(cy - o.ty) <= spec.halfH + os.halfH + 2
    ) {
      return false;
    }
  }

  // Never overwrite player-built structures or chests inside core footprint
  const protectedObjs = new Set([
    'wooden_house',
    'stone_house',
    'abandoned_house',
    'livestock_barn',
    'chest',
    'treasure_chest',
    'workbench',
    'furnace',
    'cooking_station',
    'watchtower',
    'shrine',
    'campfire',
    'large_bonfire',
  ]);
  for (let ty = cy - spec.halfH; ty <= cy + spec.halfH; ty++) {
    const rowOff = ty * world.width;
    for (let tx = cx - spec.halfW; tx <= cx + spec.halfW; tx++) {
      const oid = world.objectGrid[rowOff + tx];
      if (oid !== -1) {
        const obj = world.objects.find((o) => o.id === oid);
        if (obj && protectedObjs.has(obj.type)) return false;
      }
    }
  }

  return true;
}

function hasAdjacentRoad(world: WorldData, cx: number, cy: number, halfW: number, halfH: number, reach = 2): boolean {
  const minX = Math.max(1, cx - halfW - reach);
  const maxX = Math.min(world.width - 2, cx + halfW + reach);
  const minY = Math.max(1, cy - halfH - reach);
  const maxY = Math.min(world.height - 2, cy + halfH + reach);
  for (let ty = minY; ty <= maxY; ty++) {
    const rowOff = ty * world.width;
    for (let tx = minX; tx <= maxX; tx++) {
      if (isRoadLikeTile(world.tiles[rowOff + tx])) return true;
    }
  }
  return false;
}

function findSpotForLandmark(
  world: WorldData,
  village: VillageState,
  spec: LandmarkSpec,
  placed: VillageLandmark[]
): { tx: number; ty: number } {
  const baseTx = village.centerTx;
  const baseTy = village.centerTy;

  // Special central + roadside scoring for Notice Board (Pos Jaga & Papan Sayembara)
  if (spec.kind === 'guard_post') {
    let best: { tx: number; ty: number } | null = null;
    let bestScore = -Infinity;
    const evalCandidate = (tx: number, ty: number, prefBonus: number) => {
      if (!isLandmarkSpotClear(world, village, tx, ty, spec, placed, 0)) return;
      const dist = Math.hypot(tx - baseTx, ty - baseTy);
      const nearRoad1 = hasAdjacentRoad(world, tx, ty, spec.halfW, spec.halfH, 1);
      const nearRoad2 = !nearRoad1 && hasAdjacentRoad(world, tx, ty, spec.halfW, spec.halfH, 2);
      const score = prefBonus + (nearRoad1 ? 45 : nearRoad2 ? 25 : 0) - dist * 8;
      if (score > bestScore) {
        bestScore = score;
        best = { tx, ty };
      }
    };
    for (let i = 0; i < spec.preferOffsets.length; i++) {
      const [ox, oy] = spec.preferOffsets[i];
      evalCandidate(baseTx + ox, baseTy + oy, 18 - i);
    }
    for (let r = 1; r <= 12; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          evalCandidate(baseTx + dx, baseTy + dy, 0);
        }
      }
    }
    if (best) return best;
  }

  // Pass 1: preferred offsets with 1-tile road buffer (close to road, never touching it!)
  for (const [ox, oy] of spec.preferOffsets) {
    if (isLandmarkSpotClear(world, village, baseTx + ox, baseTy + oy, spec, placed, 1)) {
      return { tx: baseTx + ox, ty: baseTy + oy };
    }
  }

  // Pass 2: concentric ring search preferring spots close to a road with strict 1-tile buffer
  const startR = spec.kind === 'guard_post' ? 2 : 3;
  let bestRing: { tx: number; ty: number } | null = null;
  let bestRingScore = -Infinity;
  for (let r = startR; r <= 16; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const tx = baseTx + dx;
        const ty = baseTy + dy;
        if (!isLandmarkSpotClear(world, village, tx, ty, spec, placed, 1)) continue;
        const roadBonus = hasAdjacentRoad(world, tx, ty, spec.halfW, spec.halfH, 2) ? 20 : 0;
        const score = roadBonus - r * 2.5;
        if (score > bestRingScore) {
          bestRingScore = score;
          bestRing = { tx, ty };
        }
      }
    }
  }
  if (bestRing) return bestRing;

  // Pass 3: relax to 0-tile road buffer (core footprint STILL strictly off roads)
  for (let r = startR; r <= 26; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        if (isLandmarkSpotClear(world, village, baseTx + dx, baseTy + dy, spec, placed, 0)) {
          return { tx: baseTx + dx, ty: baseTy + dy };
        }
      }
    }
  }

  return { tx: baseTx + spec.preferOffsets[0][0], ty: baseTx + spec.preferOffsets[0][1] };
}

export function getVillageLandmarkTileBounds(lm: VillageLandmark): { halfW: number; halfH: number } {
  const s = SPEC_BY_KIND[lm.kind];
  return { halfW: s.halfW, halfH: s.halfH };
}

/**
 * Ensures Elaria's 4 functional/aesthetic village landmarks exist and never overlap any road tile.
 * Safe for legacy saves — auto-creates missing landmarks and relocates any overlapping road tiles.
 */
export function ensureVillageLandmarks(
  village: VillageState,
  world: WorldData,
  options?: {
    clearNaturalObj?: (tx: number, ty: number) => void;
    ensureBench?: (tx: number, ty: number) => void;
    day?: number;
  }
): VillageLandmark[] {
  if (!Array.isArray(village.landmarks)) village.landmarks = [];
  const next: VillageLandmark[] = [];

  for (const spec of LANDMARK_SPECS) {
    const existing = village.landmarks.find((l) => l.kind === spec.kind);
    const existingDist = existing
      ? Math.hypot(existing.tx - village.centerTx, existing.ty - village.centerTy)
      : Infinity;
    const guardPostTooFar =
      spec.kind === 'guard_post' &&
      (existingDist > 4.2 || (existing ? !hasAdjacentRoad(world, existing.tx, existing.ty, spec.halfW, spec.halfH, 2) : false));
    const checkRoadBuf = spec.kind === 'guard_post' ? 0 : 1;
    if (
      existing &&
      (existing.playerMoved || (!guardPostTooFar && isLandmarkSpotClear(world, village, existing.tx, existing.ty, spec, next, checkRoadBuf)))
    ) {
      next.push(existing);
    } else {
      const spot = findSpotForLandmark(world, village, spec, next);
      const spotDist = Math.hypot(spot.tx - village.centerTx, spot.ty - village.centerTy);
      // Only relocate a far guard_post when the new clear spot is genuinely closer
      if (
        existing &&
        guardPostTooFar &&
        spotDist >= existingDist &&
        isLandmarkSpotClear(world, village, existing.tx, existing.ty, spec, next, checkRoadBuf)
      ) {
        next.push(existing);
      } else {
        const lm: VillageLandmark = existing
          ? { ...existing, tx: spot.tx, ty: spot.ty, benchesPlaced: false }
          : {
              id: spec.id,
              kind: spec.kind,
              name: spec.name,
              tx: spot.tx,
              ty: spot.ty,
              benchesPlaced: false,
            };
        next.push(lm);
      }
    }
  }

  // Ensure daily contract exists on guard post
  const guardPost = next.find((l) => l.kind === 'guard_post');
  const day = options?.day ?? 1;
  if (guardPost && (!guardPost.contractItem || guardPost.contractDoneDay === undefined)) {
    const pool: { item: VillageLandmark['contractItem']; qty: number; reward: number }[] = [
      { item: 'wood', qty: 6, reward: 36 },
      { item: 'stone', qty: 5, reward: 40 },
      { item: 'wheat', qty: 5, reward: 42 },
      { item: 'berry', qty: 6, reward: 34 },
    ];
    const pick = pool[(day + world.seed) % pool.length];
    guardPost.contractItem = pick.item;
    guardPost.contractQty = pick.qty;
    guardPost.contractRewardGold = pick.reward;
  }

  // Clear natural grass/trees inside landmark core footprints so sprites sit cleanly
  if (options?.clearNaturalObj) {
    for (const lm of next) {
      const spec = SPEC_BY_KIND[lm.kind];
      for (let ty = lm.ty - spec.halfH; ty <= lm.ty + spec.halfH; ty++) {
        for (let tx = lm.tx - spec.halfW; tx <= lm.tx + spec.halfW; tx++) {
          options.clearNaturalObj(tx, ty);
        }
      }
    }
  }

  // Place 2 real interactable park benches flanking the Garden Gazebo (off roads!)
  if (options?.ensureBench) {
    const gazebo = next.find((l) => l.kind === 'garden_gazebo');
    if (gazebo && !gazebo.benchesPlaced) {
      const candidates: [number, number][] = [
        [gazebo.tx - 2, gazebo.ty + 2],
        [gazebo.tx + 2, gazebo.ty + 2],
        [gazebo.tx - 1, gazebo.ty + 2],
        [gazebo.tx + 1, gazebo.ty + 2],
        [gazebo.tx, gazebo.ty + 2],
      ];
      let count = 0;
      for (const [btx, bty] of candidates) {
        if (count >= 2) break;
        if (btx < 2 || bty < 2 || btx >= world.width - 2 || bty >= world.height - 2) continue;
        const tile = world.tiles[bty * world.width + btx];
        if (!isWalkableFirmLand(tile)) continue;
        options.ensureBench(btx, bty);
        count++;
      }
      gazebo.benchesPlaced = true;
    }
  }

  village.landmarks = next;
  return next;
}

export function getVillageLandmarkFootY(lm: VillageLandmark): number {
  return Math.floor((lm.ty + 0.85) * TILE_SIZE);
}

export function getVillageLandmarkCullBounds(lm: VillageLandmark): {
  halfW: number;
  top: number;
  bot: number;
} {
  const s = SPEC_BY_KIND[lm.kind];
  return { halfW: s.visHalfW, top: s.visTop, bot: s.visBot };
}

export function isVillageLandmarkBlocked(
  landmarks: VillageLandmark[] | undefined,
  left: number,
  top: number,
  right: number,
  bottom: number
): boolean {
  if (!landmarks || landmarks.length === 0) return false;
  for (let i = 0; i < landmarks.length; i++) {
    const lm = landmarks[i];
    const cx = Math.floor((lm.tx + 0.5) * TILE_SIZE);
    const footY = getVillageLandmarkFootY(lm);
    if (lm.kind === 'teahouse') {
      if (right > cx - 38 && left < cx + 38 && bottom > footY - 26 && top < footY + 2) return true;
    } else if (lm.kind === 'bell_tower') {
      if (right > cx - 22 && left < cx + 22 && bottom > footY - 24 && top < footY + 2) return true;
    } else if (lm.kind === 'garden_gazebo') {
      // Gazebo pillars/platform edge + stone fountain basin beside it
      if (right > cx - 44 && left < cx - 2 && bottom > footY - 26 && top < footY + 2) return true;
      if (right > cx + 10 && left < cx + 44 && bottom > footY - 18 && top < footY + 4) return true;
    } else if (lm.kind === 'guard_post') {
      // Watch post shelter + bounty notice board
      if (right > cx - 34 && left < cx + 34 && bottom > footY - 22 && top < footY + 2) return true;
    }
  }
  return false;
}

export function findVillageLandmarkAtPoint(
  landmarks: VillageLandmark[] | undefined,
  worldX: number,
  worldY: number
): VillageLandmark | undefined {
  if (!landmarks || landmarks.length === 0) return undefined;
  let best: VillageLandmark | undefined;
  let bestFootY = -Infinity;
  for (let i = 0; i < landmarks.length; i++) {
    const lm = landmarks[i];
    const cx = Math.floor((lm.tx + 0.5) * TILE_SIZE);
    const footY = getVillageLandmarkFootY(lm);
    let halfW = 42;
    let topH = 60;
    if (lm.kind === 'teahouse') {
      halfW = 50;
      topH = 74;
    } else if (lm.kind === 'bell_tower') {
      halfW = 34;
      topH = 110;
    } else if (lm.kind === 'garden_gazebo') {
      halfW = 58;
      topH = 74;
    } else if (lm.kind === 'guard_post') {
      halfW = 44;
      topH = 58;
    }
    if (worldX >= cx - halfW && worldX <= cx + halfW && worldY >= footY - topH && worldY <= footY + 8) {
      if (footY > bestFootY) {
        best = lm;
        bestFootY = footY;
      }
    }
  }
  return best;
}

export function findVillageLandmarkAtTile(
  landmarks: VillageLandmark[] | undefined,
  tx: number,
  ty: number
): VillageLandmark | undefined {
  return findVillageLandmarkAtPoint(landmarks, (tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE);
}

// =========================================================================
// OFF-SCREEN PRE-BAKED SPRITE GENERATORS (integer crisp pixel art!)
// =========================================================================
function rect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  c.fillStyle = color;
  c.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function getOrBakeLandmark(kind: VillageLandmarkKind, isNight: boolean, season: Season): HTMLCanvasElement {
  const isWinter = season === 'Winter';
  const key =
    kind === 'garden_gazebo'
      ? `${kind}_${season}_${isNight ? 1 : 0}`
      : `${kind}_${isNight ? 1 : 0}_${isWinter ? 1 : 0}`;
  const cached = _landmarkCache.get(key);
  if (cached) return cached;

  const spec = SPEC_BY_KIND[kind];
  const canvas = document.createElement('canvas');
  canvas.width = spec.canvasW;
  canvas.height = spec.canvasH;
  const c = canvas.getContext('2d');
  if (!c) return canvas;
  c.imageSmoothingEnabled = false;

  const ox = spec.originX;
  const oy = spec.originY;
  const OL = '#241612';

  if (kind === 'teahouse') {
    // Ground stone terrace & soft contact shadow
    rect(c, ox - 48, oy - 6, 96, 18, 'rgba(20, 16, 14, 0.28)');
    rect(c, ox - 44, oy - 8, 88, 14, '#7d7365');
    rect(c, ox - 42, oy - 6, 84, 10, '#a89c8a');
    rect(c, ox - 10, oy + 2, 20, 6, '#b8ab98');

    // Warm dark timber walls
    rect(c, ox - 38, oy - 38, 76, 36, OL);
    rect(c, ox - 36, oy - 36, 72, 33, '#8c5d3a');
    rect(c, ox - 36, oy - 36, 72, 5, '#6b4428');
    // Vertical timber posts
    for (const pxOff of [-36, -16, 14, 32]) {
      rect(c, ox + pxOff, oy - 36, 4, 33, '#4a2e1b');
    }
    // Warm cream plaster upper panel
    rect(c, ox - 32, oy - 32, 16, 14, '#e6d8bd');
    rect(c, ox + 18, oy - 32, 14, 14, '#e6d8bd');

    // Glowing latticed shoji windows (amber at night, cozy warm cream by day)
    const winColor = isNight ? '#ffca6b' : '#f2dfb8';
    const winHi = isNight ? '#fff0bd' : '#fff8e8';
    rect(c, ox - 31, oy - 29, 14, 11, OL);
    rect(c, ox - 30, oy - 28, 12, 9, winColor);
    rect(c, ox - 29, oy - 27, 5, 3, winHi);
    rect(c, ox - 24, oy - 28, 1, 9, '#59361d');
    rect(c, ox - 30, oy - 24, 12, 1, '#59361d');

    rect(c, ox + 19, oy - 29, 12, 11, OL);
    rect(c, ox + 20, oy - 28, 10, 9, winColor);
    rect(c, ox + 21, oy - 27, 4, 3, winHi);
    rect(c, ox + 25, oy - 28, 1, 9, '#59361d');
    rect(c, ox + 20, oy - 24, 10, 1, '#59361d');

    // Cozy double doorway with warm curtain (noren)
    rect(c, ox - 11, oy - 25, 22, 23, OL);
    rect(c, ox - 10, oy - 24, 20, 21, isNight ? '#5c341d' : '#3a2214');
    if (isNight) {
      rect(c, ox - 8, oy - 22, 16, 18, '#b56e35');
      rect(c, ox - 5, oy - 19, 10, 14, '#e6a350');
    }
    // Indigo-teal tea curtain flaps
    rect(c, ox - 10, oy - 24, 6, 8, '#385f70');
    rect(c, ox - 3, oy - 24, 6, 8, '#467487');
    rect(c, ox + 4, oy - 24, 6, 8, '#385f70');
    rect(c, ox - 10, oy - 17, 20, 1, '#d9b56c');

    // Wooden signboard with tiny teacup icon
    rect(c, ox - 9, oy - 35, 18, 9, OL);
    rect(c, ox - 8, oy - 34, 16, 7, '#5c3921');
    rect(c, ox - 4, oy - 32, 8, 4, '#f5ebd6');
    rect(c, ox - 3, oy - 31, 6, 1, '#7a9e66'); // green tea fill

    // Stone chimney on right roof
    rect(c, ox + 24, oy - 62, 10, 20, OL);
    rect(c, ox + 25, oy - 61, 8, 18, '#736c66');
    rect(c, ox + 24, oy - 63, 10, 3, '#544e4a');

    // Tiered warm shingled gabled roof
    const roofBase = isWinter ? '#6c7c8c' : '#6e342c';
    const roofHi = isWinter ? '#d8e6f2' : '#944a3f';
    const roofTrim = '#d9b56a';
    rect(c, ox - 46, oy - 48, 92, 14, OL);
    rect(c, ox - 44, oy - 46, 88, 10, roofBase);
    rect(c, ox - 42, oy - 45, 84, 4, roofHi);
    rect(c, ox - 40, oy - 54, 80, 9, OL);
    rect(c, ox - 38, oy - 52, 76, 6, roofBase);
    rect(c, ox - 36, oy - 51, 72, 3, roofHi);
    rect(c, ox - 32, oy - 58, 64, 6, OL);
    rect(c, ox - 30, oy - 56, 60, 4, roofHi);
    // Ridge trim
    rect(c, ox - 32, oy - 59, 64, 2, roofTrim);
    rect(c, ox - 45, oy - 36, 90, 2, roofTrim);
    if (isWinter) {
      rect(c, ox - 43, oy - 47, 86, 3, '#edf5fc');
      rect(c, ox - 34, oy - 56, 68, 3, '#edf5fc');
    }

    // Outdoor hanging iron lantern hooks & tea stools on terrace
    rect(c, ox - 28, oy - 4, 8, 6, OL);
    rect(c, ox - 27, oy - 3, 6, 4, '#8f5d38');
    rect(c, ox + 20, oy - 4, 8, 6, OL);
    rect(c, ox + 21, oy - 3, 6, 4, '#8f5d38');
    rect(c, ox - 20, oy - 36, 2, 4, '#292226');
    rect(c, ox + 18, oy - 36, 2, 4, '#292226');
  } else if (kind === 'bell_tower') {
    // Stone base shadow & plaza pad
    rect(c, ox - 28, oy - 6, 56, 16, 'rgba(18, 16, 18, 0.30)');
    rect(c, ox - 26, oy - 8, 52, 12, '#6f6c66');
    rect(c, ox - 24, oy - 6, 48, 8, '#9c968b');

    // Stone lower tower base
    rect(c, ox - 22, oy - 58, 44, 52, OL);
    rect(c, ox - 20, oy - 56, 40, 48, '#8d877d');
    rect(c, ox - 20, oy - 56, 10, 48, '#a6a095');
    rect(c, ox + 10, oy - 56, 10, 48, '#736d65');
    // Stone brick courses
    for (let by = oy - 48; by < oy - 10; by += 8) {
      rect(c, ox - 20, by, 40, 1, 'rgba(40, 34, 30, 0.25)');
    }
    // Arched stone base doorway
    rect(c, ox - 9, oy - 28, 18, 22, OL);
    rect(c, ox - 7, oy - 26, 14, 19, '#33241c');
    rect(c, ox - 6, oy - 27, 12, 3, '#574336');
    // Stone cornice band
    rect(c, ox - 24, oy - 60, 48, 4, OL);
    rect(c, ox - 23, oy - 59, 46, 2, '#b8b1a4');

    // Clock face housing (middle tier)
    rect(c, ox - 18, oy - 80, 36, 21, OL);
    rect(c, ox - 16, oy - 78, 32, 17, '#5c3f28');
    // Circular dial backing (drawn dynamically with hands every frame!)
    rect(c, ox - 9, oy - 76, 18, 14, OL);
    rect(c, ox - 8, oy - 75, 16, 12, isNight ? '#1b2847' : '#f4ecd4');

    // Open timber belfry tier (top open arch holding bronze bell)
    rect(c, ox - 17, oy - 98, 4, 20, OL);
    rect(c, ox - 16, oy - 97, 2, 18, '#734b2e');
    rect(c, ox + 13, oy - 98, 4, 20, OL);
    rect(c, ox + 14, oy - 97, 2, 18, '#734b2e');
    rect(c, ox - 13, oy - 96, 26, 16, 'rgba(18, 18, 26, 0.42)');

    // Peaked verdigris copper spire roof
    const roofCol = isWinter ? '#9db0bd' : '#3d7068';
    const roofHi = isWinter ? '#e6f0f7' : '#5e968c';
    rect(c, ox - 23, oy - 102, 46, 6, OL);
    rect(c, ox - 21, oy - 101, 42, 4, roofCol);
    rect(c, ox - 18, oy - 107, 36, 6, OL);
    rect(c, ox - 16, oy - 106, 32, 4, roofHi);
    rect(c, ox - 12, oy - 112, 24, 6, OL);
    rect(c, ox - 10, oy - 111, 20, 4, roofCol);
    rect(c, ox - 6, oy - 117, 12, 6, OL);
    rect(c, ox - 4, oy - 116, 8, 4, roofHi);
    // Golden spire finial
    rect(c, ox - 1, oy - 124, 2, 8, '#f0c858');
    rect(c, ox - 2, oy - 125, 4, 2, '#fff0ad');
    if (isWinter) {
      rect(c, ox - 21, oy - 101, 42, 2, '#f0f7fc');
      rect(c, ox - 14, oy - 107, 28, 2, '#f0f7fc');
    }
  } else if (kind === 'garden_gazebo') {
    const isSakura = season === 'Sakura';
    const isAutumn = season === 'Autumn';
    const isWinterG = season === 'Winter';
    const flowerA = isSakura ? '#f9a8d4' : isAutumn ? '#e07a3d' : isWinterG ? '#dcecf7' : '#f295b3';
    const flowerB = isSakura ? '#fce7f3' : isAutumn ? '#f2c14e' : isWinterG ? '#f5faff' : '#ffe680';
    const vineCol = isSakura ? '#ec7eb5' : isAutumn ? '#c46a2d' : isWinterG ? '#9bb0be' : '#4f8c4f';

    // Left courtyard Gazebo (centered around ox - 24)
    const gx = ox - 22;
    rect(c, gx - 28, oy - 4, 56, 14, 'rgba(18, 22, 16, 0.25)');
    rect(c, gx - 26, oy - 8, 52, 12, '#696259');
    rect(c, gx - 24, oy - 10, 48, 10, '#a39c90');
    rect(c, gx - 20, oy - 11, 40, 7, '#c2bbb0');
    // Pillars & flower railings
    for (const pxOff of [-20, -6, 6, 20]) {
      rect(c, gx + pxOff - 2, oy - 38, 4, 30, '#3a2417');
      rect(c, gx + pxOff - 1, oy - 38, 2, 30, '#a67444');
    }
    rect(c, gx - 18, oy - 17, 11, 3, '#694326');
    rect(c, gx + 7, oy - 17, 11, 3, '#694326');
    // Small flower boxes
    rect(c, gx - 18, oy - 15, 10, 4, vineCol);
    rect(c, gx - 16, oy - 16, 3, 2, flowerA);
    rect(c, gx - 11, oy - 15, 3, 2, flowerB);
    rect(c, gx + 8, oy - 15, 10, 4, vineCol);
    rect(c, gx + 10, oy - 16, 3, 2, flowerB);
    rect(c, gx + 14, oy - 15, 3, 2, flowerA);
    // Gazebo domed roof
    const gRoof = isSakura ? '#8c4b68' : isWinterG ? '#7b92a3' : '#4a7a6a';
    const gRoofHi = isSakura ? '#c47498' : isWinterG ? '#d6e6f2' : '#6ea190';
    rect(c, gx - 28, oy - 46, 56, 10, OL);
    rect(c, gx - 26, oy - 44, 52, 6, gRoof);
    rect(c, gx - 22, oy - 52, 44, 8, OL);
    rect(c, gx - 20, oy - 50, 40, 5, gRoofHi);
    rect(c, gx - 14, oy - 57, 28, 6, OL);
    rect(c, gx - 12, oy - 55, 24, 4, gRoof);
    rect(c, gx - 5, oy - 61, 10, 5, OL);
    rect(c, gx - 3, oy - 60, 6, 3, '#d9b56a');
    rect(c, gx - 1, oy - 65, 2, 5, '#ffe591');
    if (isWinterG) {
      rect(c, gx - 24, oy - 45, 48, 3, '#edf5fc');
      rect(c, gx - 14, oy - 55, 28, 2, '#edf5fc');
    }

    // Hanging warm lantern inside gazebo if night
    if (isNight) {
      rect(c, gx - 2, oy - 35, 4, 5, '#ffda75');
      rect(c, gx - 1, oy - 34, 2, 3, '#fff6cc');
    }

    // Right carved Stone Fountain basin (centered around ox + 27)
    const fx = ox + 27;
    rect(c, fx - 20, oy - 3, 40, 13, 'rgba(18, 24, 20, 0.25)');
    // Outer stone ring
    rect(c, fx - 18, oy - 12, 36, 16, OL);
    rect(c, fx - 16, oy - 10, 32, 12, '#9c968b');
    rect(c, fx - 15, oy - 11, 30, 3, '#c7c1b6');
    // Water basin interior
    rect(c, fx - 13, oy - 8, 26, 8, isWinterG ? '#b8d7e8' : '#3a7fa8');
    rect(c, fx - 11, oy - 7, 22, 6, isWinterG ? '#d6ebf5' : '#58a8d1');
    // Central carved spout pedestal
    rect(c, fx - 4, oy - 22, 8, 16, OL);
    rect(c, fx - 3, oy - 21, 6, 14, '#b8b1a4');
    rect(c, fx - 6, oy - 24, 12, 4, OL);
    rect(c, fx - 5, oy - 23, 10, 2, '#d4cec2');
    // Seasonal accents on ground corners
    rect(c, fx - 18, oy + 2, 3, 2, flowerA);
    rect(c, fx + 14, oy + 1, 3, 2, flowerB);
  } else {
    // guard_post — Pos Jaga & Papan Sayembara
    rect(c, ox - 40, oy - 5, 80, 15, 'rgba(18, 16, 14, 0.28)');
    rect(c, ox - 36, oy - 6, 72, 11, '#857d70');
    rect(c, ox - 34, oy - 5, 68, 8, '#aba396');

    // Left: Timber Guard Shelter & Banner (centered around ox - 16)
    const sx = ox - 16;
    rect(c, sx - 16, oy - 34, 4, 32, '#422918');
    rect(c, sx + 12, oy - 34, 4, 32, '#422918');
    // Back timber rail
    rect(c, sx - 13, oy - 20, 26, 16, '#5e3d24');
    rect(c, sx - 12, oy - 19, 24, 4, '#7d5434');
    // Small weapon rack inside shelter
    rect(c, sx - 7, oy - 22, 2, 16, '#87939c');
    rect(c, sx - 3, oy - 22, 2, 16, '#87939c');
    rect(c, sx + 1, oy - 20, 6, 8, '#b53a34'); // shield
    rect(c, sx + 2, oy - 19, 4, 6, '#e6b850');
    // Slanted guard roof
    rect(c, sx - 20, oy - 42, 40, 10, OL);
    rect(c, sx - 18, oy - 40, 36, 7, isWinter ? '#b6c9d6' : '#573d2b');
    rect(c, sx - 18, oy - 40, 36, 3, isWinter ? '#eaf3fa' : '#78563f');
    // Crimson Guard pennant banner
    rect(c, sx + 15, oy - 32, 8, 13, '#a82226');
    rect(c, sx + 17, oy - 28, 4, 4, '#f2cc66');

    // Right: Papan Sayembara / Bounty Notice Board (centered around ox + 20)
    const bx = ox + 20;
    rect(c, bx - 12, oy - 22, 3, 22, '#3b2416');
    rect(c, bx + 9, oy - 22, 3, 22, '#3b2416');
    // Board frame
    rect(c, bx - 14, oy - 32, 28, 18, OL);
    rect(c, bx - 12, oy - 30, 24, 14, '#7a5233');
    rect(c, bx - 11, oy - 29, 22, 12, '#996a43');
    // Small roof overhang on board
    rect(c, bx - 16, oy - 35, 32, 4, OL);
    rect(c, bx - 15, oy - 34, 30, 2, isWinter ? '#e6f0f7' : '#5c3c24');
    // Pinned parchment bounty scrolls
    rect(c, bx - 9, oy - 27, 6, 7, '#f5ebd6');
    rect(c, bx - 8, oy - 25, 4, 1, '#a82e2e');
    rect(c, bx - 8, oy - 23, 4, 1, '#5c4b3c');
    rect(c, bx - 1, oy - 28, 6, 8, '#f0e2c4');
    rect(c, bx, oy - 26, 4, 2, '#9c2c2c');
    rect(c, bx, oy - 23, 4, 1, '#5c4b3c');
    rect(c, bx + 6, oy - 26, 4, 6, '#e8d8b5');
    rect(c, bx + 7, oy - 24, 2, 1, '#4a3a2a');
  }

  _landmarkCache.set(key, canvas);
  return canvas;
}

/**
 * Draws a pre-baked village landmark plus ultra-lightweight dynamic details
 * (teahouse lantern glow & steam puff, clock hands & PANIC bell shake, fountain ripples).
 */
export function drawVillageLandmark(
  ctx: CanvasRenderingContext2D,
  lm: VillageLandmark,
  animTime: number,
  minute: number,
  isNight: boolean,
  season: Season,
  alarmActive: boolean
): void {
  const spec = SPEC_BY_KIND[lm.kind];
  const bx = Math.floor((lm.tx + 0.5) * TILE_SIZE);
  const footY = getVillageLandmarkFootY(lm);
  const baked = getOrBakeLandmark(lm.kind, isNight, season);

  const shakeX =
    lm.kind === 'bell_tower' && alarmActive
      ? Math.round(Math.sin(animTime * 28))
      : 0;

  ctx.drawImage(baked, bx - spec.originX + shakeX, footY - spec.originY);

  // Ultra-lightweight dynamic pixel details
  if (lm.kind === 'teahouse') {
    // Hanging glowing lanterns at dusk/night
    const pulse = 0.6 + 0.4 * Math.sin(animTime * 2.8 + lm.tx);
    if (isNight) {
      ctx.fillStyle = `rgba(255, 198, 92, ${(0.18 + pulse * 0.1).toFixed(2)})`;
      ctx.fillRect(bx - 26, footY - 36, 14, 14);
      ctx.fillRect(bx + 12, footY - 36, 14, 14);
      ctx.fillStyle = '#ffe08a';
      ctx.fillRect(bx - 20, footY - 31, 2, 4);
      ctx.fillRect(bx + 18, footY - 31, 2, 4);
    } else {
      ctx.fillStyle = '#cc5845';
      ctx.fillRect(bx - 20, footY - 31, 3, 4);
      ctx.fillRect(bx + 17, footY - 31, 3, 4);
    }
    // Gentle rising chimney steam puff
    const puff = Math.floor((animTime * 5) % 10);
    ctx.fillStyle = 'rgba(240, 236, 228, 0.52)';
    ctx.fillRect(bx + 27 + (puff > 5 ? 1 : 0), footY - 66 - puff, 3, 2);
  } else if (lm.kind === 'bell_tower') {
    // Dynamic clock face indicator (day sun / night moon + rotating hour hand)
    const cx = bx + shakeX;
    const dialY = footY - 69;
    const hour = (minute / 60) % 24;
    const angle = ((hour % 12) / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillStyle = isNight ? '#cde0ff' : '#e69f2e';
    ctx.fillRect(cx - 1, dialY - 4, 2, 2);
    // Minute ticks
    ctx.fillStyle = isNight ? '#9db6e6' : '#5e462d';
    ctx.fillRect(cx - 6, dialY, 1, 1);
    ctx.fillRect(cx + 5, dialY, 1, 1);
    // Clock hour hand (integer pixel steps!)
    const hx = Math.round(Math.cos(angle) * 4);
    const hy = Math.round(Math.sin(angle) * 4);
    ctx.fillStyle = isNight ? '#fff5cc' : '#241612';
    ctx.fillRect(cx, dialY, 1, 1);
    ctx.fillRect(cx + Math.round(hx * 0.5), dialY + Math.round(hy * 0.5), 1, 1);
    ctx.fillRect(cx + hx, dialY + hy, 1, 1);

    // Swinging bronze bell inside open belfry arch
    const bellSwing = alarmActive ? Math.round(Math.sin(animTime * 22) * 3) : 0;
    const bellX = cx + bellSwing;
    ctx.fillStyle = '#3d2a12';
    ctx.fillRect(bellX - 5, footY - 90, 10, 8);
    ctx.fillStyle = '#d4a33b';
    ctx.fillRect(bellX - 4, footY - 89, 8, 6);
    ctx.fillStyle = '#f5d77f';
    ctx.fillRect(bellX - 3, footY - 88, 3, 4);
    ctx.fillRect(bellX - 1, footY - 82, 2, 2);

    // Visual alarm wave arcs when PANIC / Raid rings the bell!
    if (alarmActive) {
      const wave = Math.floor(animTime * 10) % 2;
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(cx - 12 - wave * 2, footY - 92, 2, 7);
      ctx.fillRect(cx + 10 + wave * 2, footY - 92, 2, 7);
    }
  } else if (lm.kind === 'garden_gazebo') {
    // 3-frame stone fountain water ripple & spray animation (skipped only if frozen in Winter)
    if (season !== 'Winter') {
      const fx = bx + 27;
      const frame = Math.floor(animTime * 4) % 3;
      ctx.fillStyle = '#d4f3ff';
      // Small water arc jets
      ctx.fillRect(fx - 3 - frame, footY - 22 + frame, 2, 2);
      ctx.fillRect(fx + 2 + frame, footY - 22 + frame, 2, 2);
      // Expanding basin ripple
      const rw = 6 + frame * 5;
      ctx.fillStyle = 'rgba(220, 246, 255, 0.72)';
      ctx.fillRect(fx - Math.floor(rw / 2), footY - 5, rw, 1);
      ctx.fillRect(fx - Math.floor((rw - 4) / 2), footY - 3, Math.max(2, rw - 4), 1);
    }
  } else if (lm.kind === 'guard_post') {
    // Warm iron lantern glow on the watch post corner at night
    if (isNight) {
      const pulse = 0.6 + 0.4 * Math.sin(animTime * 3.5 + lm.ty);
      ctx.fillStyle = `rgba(255, 196, 98, ${(0.18 + pulse * 0.1).toFixed(2)})`;
      ctx.fillRect(bx - 12, footY - 34, 14, 14);
      ctx.fillStyle = '#ffe494';
      ctx.fillRect(bx - 6, footY - 28, 2, 3);
    }
  }
}
