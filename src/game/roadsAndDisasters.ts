import { TILE_SIZE } from './constants';
import {
  TileType,
  type EmpireState,
  type SettlementState,
  type VillageState,
  type WorldData,
} from './types';

export type RoadSegmentStatus = 'intact' | 'damaged' | 'buried';

export interface RoadNode {
  id: string;
  label: string;
  tx: number;
  ty: number;
  kind: 'capital' | 'home_village' | 'settlement' | 'city';
}

export interface RoadSegment {
  id: string;
  edgeId: string;
  tx1: number;
  ty1: number;
  tx2: number;
  ty2: number;
  midTx: number;
  midTy: number;
  status: RoadSegmentStatus;
  repairProgress: number; // 0..1
  damageCooldown: number; // prevents instant repeated hits from same tornado
}

export interface RoadEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  segmentIds: string[];
}

export interface VillageConnectivity {
  nodeId: string;
  label: string;
  connected: boolean;
  blockedSegments: number;
}

export interface RoadRepairWorker {
  id: string;
  tx: number;
  ty: number;
  targetSegmentId: string | null;
  working: boolean;
  speedTilesPerSec: number;
  facingLeft: boolean;
  fromFlare: boolean;
  ttl: number; // seconds remaining for flare bonus workers
}

export interface RoadNetworkState {
  nodes: RoadNode[];
  edges: RoadEdge[];
  segments: RoadSegment[];
  segmentById: Map<string, RoadSegment>;
  connectivity: Record<string, VillageConnectivity>;
  homeConnected: boolean;
  disconnectedVillages: string[];
  workers: RoadRepairWorker[];
  flareBoostTimer: number;
  workerSpawnCooldown: number;
  lastBuildSignature: string;
  tilesStampedSignature: string;
}

export interface TornadoParticle {
  active: boolean;
  angle: number;
  radius: number;
  height: number;
  speed: number;
  size: number;
  tone: 0 | 1 | 2;
}

export interface TornadoState {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  turnTimer: number;
  radius: number;
  life: number;
  maxLife: number;
  seedPhase: number;
  particles: TornadoParticle[];
  entityHitCooldowns: Map<string, number>;
  buildingHitCooldowns: Map<string, number>;
}

export interface FloodState {
  intensity: number; // 0..1 (rises during storm, drains smoothly after)
  /** Packed tile indices (ty * width + tx) that are low-lying/riverside and can flood. */
  proneSet: Uint8Array | null;
  proneWorldWidth: number;
  proneWorldHeight: number;
  proneSeed: number;
}

export interface SavedRoadSegment {
  id: string;
  status: RoadSegmentStatus;
  repairProgress: number;
}

const SEGMENT_LENGTH_TILES = 8;
const TORNADO_POOL_SIZE = 28;

export function createRoadNetworkState(): RoadNetworkState {
  return {
    nodes: [],
    edges: [],
    segments: [],
    segmentById: new Map(),
    connectivity: {},
    homeConnected: true,
    disconnectedVillages: [],
    workers: [],
    flareBoostTimer: 0,
    workerSpawnCooldown: 4,
    lastBuildSignature: '',
    tilesStampedSignature: '',
  };
}

export function createTornadoState(): TornadoState {
  const particles: TornadoParticle[] = [];
  for (let i = 0; i < TORNADO_POOL_SIZE; i++) {
    particles.push({
      active: true,
      angle: (i / TORNADO_POOL_SIZE) * Math.PI * 2,
      radius: 10 + (i % 5) * 9,
      height: (i / TORNADO_POOL_SIZE) * 62,
      speed: 3.2 + (i % 4) * 1.1,
      size: 2.2 + (i % 3) * 1.2,
      tone: (i % 3) as 0 | 1 | 2,
    });
  }
  return {
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    turnTimer: 0,
    radius: 58,
    life: 0,
    maxLife: 30,
    seedPhase: 0,
    particles,
    entityHitCooldowns: new Map(),
    buildingHitCooldowns: new Map(),
  };
}

export function createFloodState(): FloodState {
  return {
    intensity: 0,
    proneSet: null,
    proneWorldWidth: 0,
    proneWorldHeight: 0,
    proneSeed: -1,
  };
}

/**
 * Builds a clean spanning-tree road network connecting Imperial Capital to Home Village,
 * non-goblin settlements, and regional Imperial cities. Preserves existing segment status on rebuild.
 */
export function ensureRoadNetwork(
  net: RoadNetworkState,
  empire: EmpireState | undefined,
  village: VillageState,
  settlements: SettlementState[]
): void {
  const capital = empire?.locations.find((l) => l.kind === 'capital') ?? empire?.locations[0];
  const capTx = capital ? capital.mapTx : village.centerTx + 24;
  const capTy = capital ? capital.mapTy : village.centerTy - 24;

  const nodes: RoadNode[] = [
    { id: 'emp_capital', label: capital?.name ?? 'Ibu Kota Aurelia', tx: capTx, ty: capTy, kind: 'capital' },
    { id: 'home_village', label: 'Desa Elaria', tx: village.centerTx, ty: village.centerTy, kind: 'home_village' },
  ];

  const nonGoblin = settlements.filter((s) => s.specialty !== 'goblin');
  for (let i = 0; i < nonGoblin.length; i++) {
    const s = nonGoblin[i];
    nodes.push({
      id: `set_${s.id}`,
      label: s.name,
      tx: s.mapTx,
      ty: s.mapTy,
      kind: 'settlement',
    });
  }

  if (empire) {
    for (let i = 0; i < empire.locations.length; i++) {
      const loc = empire.locations[i];
      if (loc.kind === 'capital') continue;
      nodes.push({
        id: `emp_${loc.id}`,
        label: loc.name,
        tx: loc.mapTx,
        ty: loc.mapTy,
        kind: 'city',
      });
    }
  }

  const sig = nodes.map((n) => `${n.id}:${n.tx},${n.ty}`).join('|');
  if (sig === net.lastBuildSignature && net.segments.length > 0) return;

  // Preserve previous statuses by segment id
  const prevStatus = new Map<string, { status: RoadSegmentStatus; repairProgress: number }>();
  for (let i = 0; i < net.segments.length; i++) {
    const seg = net.segments[i];
    prevStatus.set(seg.id, { status: seg.status, repairProgress: seg.repairProgress });
  }

  const edges: RoadEdge[] = [];
  const segments: RoadSegment[] = [];
  const segmentById = new Map<string, RoadSegment>();

  const addEdge = (a: RoadNode, b: RoadNode) => {
    const edgeId = `${a.id}__${b.id}`;
    const dist = Math.hypot(b.tx - a.tx, b.ty - a.ty);
    const count = Math.max(1, Math.min(18, Math.round(dist / SEGMENT_LENGTH_TILES)));
    const segIds: string[] = [];
    for (let i = 0; i < count; i++) {
      const t0 = i / count;
      const t1 = (i + 1) / count;
      const tx1 = Math.round(a.tx + (b.tx - a.tx) * t0);
      const ty1 = Math.round(a.ty + (b.ty - a.ty) * t0);
      const tx2 = Math.round(a.tx + (b.tx - a.tx) * t1);
      const ty2 = Math.round(a.ty + (b.ty - a.ty) * t1);
      const segId = `${edgeId}_s${i}`;
      const old = prevStatus.get(segId);
      const seg: RoadSegment = {
        id: segId,
        edgeId,
        tx1,
        ty1,
        tx2,
        ty2,
        midTx: (tx1 + tx2) * 0.5,
        midTy: (ty1 + ty2) * 0.5,
        status: old ? old.status : 'intact',
        repairProgress: old ? old.repairProgress : 1,
        damageCooldown: 0,
      };
      segments.push(seg);
      segmentById.set(segId, seg);
      segIds.push(segId);
    }
    edges.push({ id: edgeId, fromNodeId: a.id, toNodeId: b.id, segmentIds: segIds });
  };

  // Prim's MST from capital for realistic low-clutter road graph
  const connected = new Set<string>(['emp_capital']);
  const remaining = nodes.slice(1);
  // Always connect Capital -> Home Village directly first so player sees the main Imperial highway
  const home = remaining.find((n) => n.id === 'home_village');
  if (home) {
    addEdge(nodes[0], home);
    connected.add(home.id);
    remaining.splice(remaining.indexOf(home), 1);
  }
  while (remaining.length > 0) {
    let bestA: RoadNode | null = null;
    let bestBIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      if (!connected.has(a.id)) continue;
      for (let j = 0; j < remaining.length; j++) {
        const b = remaining[j];
        const d = Math.hypot(b.tx - a.tx, b.ty - a.ty);
        if (d < bestDist) {
          bestDist = d;
          bestA = a;
          bestBIdx = j;
        }
      }
    }
    if (!bestA || bestBIdx < 0) break;
    const chosen = remaining.splice(bestBIdx, 1)[0];
    addEdge(bestA, chosen);
    connected.add(chosen.id);
  }

  net.nodes = nodes;
  net.edges = edges;
  net.segments = segments;
  net.segmentById = segmentById;
  net.lastBuildSignature = sig;
  recomputeRoadConnectivity(net);
}

export function recomputeRoadConnectivity(net: RoadNetworkState): {
  homeConnected: boolean;
  disconnectedVillages: string[];
} {
  const adj = new Map<string, { to: string; intact: boolean; blocked: number }[]>();
  for (let i = 0; i < net.nodes.length; i++) {
    adj.set(net.nodes[i].id, []);
  }
  for (let i = 0; i < net.edges.length; i++) {
    const e = net.edges[i];
    let blocked = 0;
    for (let s = 0; s < e.segmentIds.length; s++) {
      const seg = net.segmentById.get(e.segmentIds[s]);
      if (seg && seg.status !== 'intact') blocked++;
    }
    const intact = blocked === 0;
    adj.get(e.fromNodeId)?.push({ to: e.toNodeId, intact, blocked });
    adj.get(e.toNodeId)?.push({ to: e.fromNodeId, intact, blocked });
  }

  const reachable = new Set<string>(['emp_capital']);
  const queue: string[] = ['emp_capital'];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const neighbors = adj.get(cur);
    if (!neighbors) continue;
    for (let i = 0; i < neighbors.length; i++) {
      const nb = neighbors[i];
      if (!nb.intact || reachable.has(nb.to)) continue;
      reachable.add(nb.to);
      queue.push(nb.to);
    }
  }

  const connectivity: Record<string, VillageConnectivity> = {};
  const disconnected: string[] = [];
  for (let i = 0; i < net.nodes.length; i++) {
    const n = net.nodes[i];
    const isConn = reachable.has(n.id);
    const edgeList = adj.get(n.id) ?? [];
    let blockedCount = 0;
    for (let j = 0; j < edgeList.length; j++) blockedCount += edgeList[j].blocked;
    connectivity[n.id] = {
      nodeId: n.id,
      label: n.label,
      connected: isConn,
      blockedSegments: blockedCount,
    };
    if (!isConn && n.id !== 'emp_capital') {
      disconnected.push(n.label);
    }
  }

  net.connectivity = connectivity;
  net.homeConnected = connectivity['home_village']?.connected ?? true;
  net.disconnectedVillages = disconnected;
  return { homeConnected: net.homeConnected, disconnectedVillages: disconnected };
}

export function serializeRoadSegments(net: RoadNetworkState): SavedRoadSegment[] {
  const out: SavedRoadSegment[] = [];
  for (let i = 0; i < net.segments.length; i++) {
    const seg = net.segments[i];
    if (seg.status !== 'intact' || seg.repairProgress < 1) {
      out.push({
        id: seg.id,
        status: seg.status,
        repairProgress: Math.max(0, Math.min(1, Number(seg.repairProgress.toFixed(2)))),
      });
    }
  }
  return out;
}

export function hydrateRoadSegments(net: RoadNetworkState, saved?: SavedRoadSegment[]): void {
  if (!Array.isArray(saved) || saved.length === 0) return;
  for (let i = 0; i < saved.length; i++) {
    const s = saved[i];
    if (!s || typeof s.id !== 'string') continue;
    const seg = net.segmentById.get(s.id);
    if (!seg) continue;
    if (s.status === 'damaged' || s.status === 'buried' || s.status === 'intact') {
      seg.status = s.status;
      seg.repairProgress =
        typeof s.repairProgress === 'number' && Number.isFinite(s.repairProgress)
          ? Math.max(0, Math.min(1, s.repairProgress))
          : s.status === 'intact'
            ? 1
            : 0;
    }
  }
  recomputeRoadConnectivity(net);
}

/** Finds closest road segment within maxDistTiles of a tile position. */
export function findNearestRoadSegment(
  net: RoadNetworkState,
  tx: number,
  ty: number,
  maxDistTiles: number,
  onlyBroken = false
): RoadSegment | null {
  let best: RoadSegment | null = null;
  let bestD = maxDistTiles;
  for (let i = 0; i < net.segments.length; i++) {
    const seg = net.segments[i];
    if (onlyBroken && seg.status === 'intact') continue;
    const d = pointToSegmentDist(tx, ty, seg.tx1, seg.ty1, seg.tx2, seg.ty2);
    if (d < bestD) {
      bestD = d;
      best = seg;
    }
  }
  return best;
}

function pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.0001) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
}

export function applyRoadRepairProgress(
  net: RoadNetworkState,
  seg: RoadSegment,
  amount: number
): { becameIntact: boolean; clearedBuried: boolean; reconnectedLabels: string[] } {
  if (seg.status === 'intact') {
    return { becameIntact: false, clearedBuried: false, reconnectedLabels: [] };
  }
  const prevDisconnected = new Set(net.disconnectedVillages);
  seg.repairProgress = Math.min(1, seg.repairProgress + amount);
  let becameIntact = false;
  let clearedBuried = false;
  if (seg.status === 'buried' && seg.repairProgress >= 0.5 && seg.repairProgress < 1) {
    seg.status = 'damaged';
    clearedBuried = true;
  }
  if (seg.repairProgress >= 1) {
    seg.status = 'intact';
    seg.repairProgress = 1;
    becameIntact = true;
  }
  if (becameIntact) {
    recomputeRoadConnectivity(net);
    const reconnectedLabels: string[] = [];
    for (const label of prevDisconnected) {
      if (!net.disconnectedVillages.includes(label)) reconnectedLabels.push(label);
    }
    return { becameIntact, clearedBuried, reconnectedLabels };
  }
  return { becameIntact, clearedBuried, reconnectedLabels: [] };
}

export function damageRoadSegment(
  net: RoadNetworkState,
  seg: RoadSegment,
  nextStatus: 'damaged' | 'buried'
): { newlyBroken: boolean; newlyDisconnected: string[] } {
  if (seg.damageCooldown > 0) return { newlyBroken: false, newlyDisconnected: [] };
  seg.damageCooldown = 8;
  const prevDisconnected = new Set(net.disconnectedVillages);
  const wasIntact = seg.status === 'intact';
  if (nextStatus === 'buried') {
    seg.status = 'buried';
    seg.repairProgress = Math.min(seg.repairProgress, 0.08);
  } else if (seg.status === 'intact') {
    seg.status = 'damaged';
    seg.repairProgress = Math.min(seg.repairProgress, 0.2);
  } else {
    seg.repairProgress = Math.max(0, seg.repairProgress - 0.15);
  }
  recomputeRoadConnectivity(net);
  const newlyDisconnected: string[] = [];
  for (const label of net.disconnectedVillages) {
    if (!prevDisconnected.has(label)) newlyDisconnected.push(label);
  }
  return { newlyBroken: wasIntact, newlyDisconnected };
}

export function triggerEmpireFlareBoost(net: RoadNetworkState): number {
  net.flareBoostTimer = Math.max(net.flareBoostTimer, 45);
  const capital = net.nodes[0];
  if (!capital) return 0;
  let spawned = 0;
  const broken = net.segments.filter((s) => s.status !== 'intact');
  const maxFlareWorkers = 2;
  for (let i = 0; i < Math.min(maxFlareWorkers, broken.length); i++) {
    const target = broken[i];
    const startTx = target.midTx + (i === 0 ? -4 : 4);
    const startTy = target.midTy + 3;
    net.workers.push({
      id: `rw_flare_${Date.now()}_${i}`,
      tx: startTx,
      ty: startTy,
      targetSegmentId: target.id,
      working: false,
      speedTilesPerSec: 3.1,
      facingLeft: target.midTx < startTx,
      fromFlare: true,
      ttl: 55,
    });
    spawned++;
  }
  return spawned;
}

export function stepRoadNetwork(
  net: RoadNetworkState,
  dt: number
): { reconnected: string[] } {
  for (let i = 0; i < net.segments.length; i++) {
    if (net.segments[i].damageCooldown > 0) {
      net.segments[i].damageCooldown = Math.max(0, net.segments[i].damageCooldown - dt);
    }
  }
  if (net.flareBoostTimer > 0) {
    net.flareBoostTimer = Math.max(0, net.flareBoostTimer - dt);
  }

  // Count broken segments
  let brokenCount = 0;
  for (let i = 0; i < net.segments.length; i++) {
    if (net.segments[i].status !== 'intact') brokenCount++;
  }

  // Auto-dispatch regular Empire repair workers when roads are broken
  net.workerSpawnCooldown -= dt;
  const regularWorkers = net.workers.filter((w) => !w.fromFlare).length;
  const desiredRegular = brokenCount > 0 ? Math.min(2, brokenCount) : 0;
  if (net.workerSpawnCooldown <= 0 && regularWorkers < desiredRegular) {
    net.workerSpawnCooldown = net.flareBoostTimer > 0 ? 4 : 11;
    const cap = net.nodes[0];
    if (cap) {
      const target = net.segments.find(
        (s) => s.status !== 'intact' && !net.workers.some((w) => w.targetSegmentId === s.id)
      ) ?? net.segments.find((s) => s.status !== 'intact');
      if (target) {
        net.workers.push({
          id: `rw_${Date.now()}_${Math.floor(Math.random() * 999)}`,
          tx: cap.tx,
          ty: cap.ty,
          targetSegmentId: target.id,
          working: false,
          speedTilesPerSec: net.flareBoostTimer > 0 ? 2.8 : 1.75,
          facingLeft: target.midTx < cap.tx,
          fromFlare: false,
          ttl: 180,
        });
      }
    }
  }

  const reconnected: string[] = [];
  const boostMult = net.flareBoostTimer > 0 ? 2.8 : 1;

  for (let i = net.workers.length - 1; i >= 0; i--) {
    const w = net.workers[i];
    w.ttl -= dt;
    let target = w.targetSegmentId ? net.segmentById.get(w.targetSegmentId) : undefined;
    if (!target || target.status === 'intact') {
      target = net.segments.find((s) => s.status !== 'intact');
      w.targetSegmentId = target ? target.id : null;
      w.working = false;
    }
    if (!target || w.ttl <= 0) {
      net.workers.splice(i, 1);
      continue;
    }
    const dx = target.midTx - w.tx;
    const dy = target.midTy - w.ty;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0.75) {
      w.working = true;
      const baseRate = target.status === 'buried' ? 0.065 : 0.095;
      const res = applyRoadRepairProgress(net, target, baseRate * boostMult * dt);
      if (res.reconnectedLabels.length > 0) {
        reconnected.push(...res.reconnectedLabels);
      }
    } else {
      w.working = false;
      const spd = w.speedTilesPerSec * (net.flareBoostTimer > 0 ? 1.5 : 1);
      w.tx += (dx / dist) * spd * dt;
      w.ty += (dy / dist) * spd * dt;
      w.facingLeft = dx < 0;
    }
  }

  return { reconnected };
}

// ============================================================
// Flood System (low-lying / riverside zones during storms ONLY)
// ============================================================

export function ensureFloodProneMap(flood: FloodState, world: WorldData): void {
  if (
    flood.proneSet &&
    flood.proneWorldWidth === world.width &&
    flood.proneWorldHeight === world.height &&
    flood.proneSeed === world.seed
  ) {
    return;
  }
  const w = world.width;
  const h = world.height;
  const prone = new Uint8Array(w * h);

  for (let ty = 1; ty < h - 1; ty++) {
    for (let tx = 1; tx < w - 1; tx++) {
      const idx = ty * w + tx;
      const t = world.tiles[idx];
      if (
        t === TileType.WATER ||
        t === TileType.DEEP_WATER ||
        t === TileType.LAVA ||
        t === TileType.MOUNTAIN ||
        t === TileType.BRIDGE ||
        t === TileType.CAVE_FLOOR ||
        t === TileType.STONE_FLOOR
      ) {
        continue;
      }
      // Only riverside / swamp-edge low-lying tiles (within 3 tiles of water or swamp)
      let nearWater = false;
      for (let dy = -3; dy <= 3 && !nearWater; dy++) {
        const ny = ty + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -3; dx <= 3; dx++) {
          const nx = tx + dx;
          if (nx < 0 || nx >= w) continue;
          if (dx * dx + dy * dy > 10) continue;
          const nt = world.tiles[ny * w + nx];
          if (nt === TileType.WATER || nt === TileType.DEEP_WATER) {
            nearWater = true;
            break;
          }
        }
      }
      if (!nearWater && t !== TileType.SWAMP_MUD) continue;
      // Organic noise hash so only select low-lying pockets flood (never uniform rings)
      const hash = Math.sin(tx * 12.9898 + ty * 78.233 + world.seed * 0.17) * 43758.5453;
      const frac = hash - Math.floor(hash);
      if (t === TileType.SAND || t === TileType.SWAMP_MUD || frac > 0.28) {
        prone[idx] = 1;
      }
    }
  }

  flood.proneSet = prone;
  flood.proneWorldWidth = w;
  flood.proneWorldHeight = h;
  flood.proneSeed = world.seed;
}

export function isTileFlooded(flood: FloodState, worldWidth: number, tx: number, ty: number): boolean {
  if (flood.intensity < 0.28 || !flood.proneSet) return false;
  if (tx < 0 || ty < 0 || tx >= flood.proneWorldWidth || ty >= flood.proneWorldHeight) return false;
  return flood.proneSet[ty * worldWidth + tx] === 1;
}

export function stepFloodState(flood: FloodState, isStorm: boolean, dt: number): void {
  if (isStorm) {
    flood.intensity = Math.min(1, flood.intensity + dt * 0.045);
  } else if (flood.intensity > 0) {
    flood.intensity = Math.max(0, flood.intensity - dt * 0.032);
  }
}

// ============================================================
// Tornado System (rare, ONLY during storm weather)
// ============================================================

export function spawnTornadoNearPlayer(
  t: TornadoState,
  playerX: number,
  playerY: number,
  worldWidth: number,
  worldHeight: number
): void {
  const angle = Math.random() * Math.PI * 2;
  const distPx = (13 + Math.random() * 8) * TILE_SIZE;
  const minPx = 8 * TILE_SIZE;
  const maxWPx = (worldWidth - 8) * TILE_SIZE;
  const maxHPx = (worldHeight - 8) * TILE_SIZE;
  const sx = Math.max(minPx, Math.min(maxWPx, playerX + Math.cos(angle) * distPx));
  const sy = Math.max(minPx, Math.min(maxHPx, playerY + Math.sin(angle) * distPx));
  // Aim vaguely across the player's side (random tangential drift so it doesn't snipe the player)
  const travelAngle = Math.atan2(playerY - sy, playerX - sx) + (Math.random() - 0.5) * 1.15;
  const speed = 38 + Math.random() * 14;
  t.active = true;
  t.x = sx;
  t.y = sy;
  t.vx = Math.cos(travelAngle) * speed;
  t.vy = Math.sin(travelAngle) * speed;
  t.turnTimer = 2.8;
  t.radius = 56;
  t.maxLife = 24 + Math.random() * 12;
  t.life = t.maxLife;
  t.seedPhase = Math.random() * Math.PI * 2;
  t.entityHitCooldowns.clear();
  t.buildingHitCooldowns.clear();
}

export function stepTornadoMotion(
  t: TornadoState,
  dt: number,
  worldWidth: number,
  worldHeight: number
): boolean {
  if (!t.active) return false;
  t.life -= dt;
  if (t.life <= 0) {
    t.active = false;
    t.entityHitCooldowns.clear();
    t.buildingHitCooldowns.clear();
    return false;
  }
  t.turnTimer -= dt;
  if (t.turnTimer <= 0) {
    t.turnTimer = 2.2 + Math.random() * 2.0;
    const curSpd = Math.hypot(t.vx, t.vy) || 44;
    const ang = Math.atan2(t.vy, t.vx) + (Math.random() - 0.5) * 0.65;
    t.vx = Math.cos(ang) * curSpd;
    t.vy = Math.sin(ang) * curSpd;
  }
  t.x += t.vx * dt;
  t.y += t.vy * dt;
  const pad = 4 * TILE_SIZE;
  const maxX = worldWidth * TILE_SIZE - pad;
  const maxY = worldHeight * TILE_SIZE - pad;
  if (t.x < pad || t.x > maxX) t.vx = -t.vx;
  if (t.y < pad || t.y > maxY) t.vy = -t.vy;

  // Cooldown decay
  for (const [k, v] of t.entityHitCooldowns) {
    if (v - dt <= 0) t.entityHitCooldowns.delete(k);
    else t.entityHitCooldowns.set(k, v - dt);
  }
  for (const [k, v] of t.buildingHitCooldowns) {
    if (v - dt <= 0) t.buildingHitCooldowns.delete(k);
    else t.buildingHitCooldowns.set(k, v - dt);
  }

  // Update pooled debris particles (zero allocations)
  for (let i = 0; i < t.particles.length; i++) {
    const p = t.particles[i];
    p.angle += p.speed * dt;
    p.height = (p.height + 24 * dt) % 68;
    p.radius = 8 + (p.height / 68) * 32;
  }
  return true;
}

const CLEARABLE_ROAD_PROPS = new Set<string>([
  'oak_tree',
  'pine_tree',
  'rock',
  'ore_rock',
  'iron_rock',
  'coal_rock',
  'berry_bush',
  'fiber_tuft',
  'wildflower',
  'mushroom',
  'log',
  'ruin_pillar',
  'lilypad',
  'reed',
]);

const PROTECTED_ROAD_STRUCTURES = new Set<string>([
  'wooden_house',
  'stone_house',
  'abandoned_house',
  'livestock_barn',
  'chest',
  'treasure_chest',
  'workbench',
  'furnace',
  'cooking_station',
  'shrine',
  'watchtower',
  'campfire',
  'large_bonfire',
  'signpost',
  'wooden_gate',
  'stone_gate',
]);

/**
 * Stamps solid opaque terrain tiles (DIRT, or BRIDGE across water) directly into world.tiles
 * along every Imperial road segment, and clears natural props within a 1-tile margin on each side
 * so players, NPCs, and caravans can travel smoothly without obstacles.
 * Guarded by tilesStampedSignature so it runs ONCE per world/network layout (cached in offscreen chunks!).
 */
export function buildRoadMask(net: RoadNetworkState, worldWidth: number, worldHeight: number): Uint8Array {
  const mask = new Uint8Array(worldWidth * worldHeight);
  const mark = (tx: number, ty: number) => {
    if (tx < 1 || ty < 1 || tx >= worldWidth - 1 || ty >= worldHeight - 1) return;
    mask[ty * worldWidth + tx] = 1;
  };
  for (let i = 0; i < net.segments.length; i++) {
    const seg = net.segments[i];
    const steps = Math.max(Math.abs(seg.tx2 - seg.tx1), Math.abs(seg.ty2 - seg.ty1));
    if (steps === 0) {
      mark(seg.tx1, seg.ty1);
      continue;
    }
    const isMostlyHorizontal = Math.abs(seg.tx2 - seg.tx1) >= Math.abs(seg.ty2 - seg.ty1);
    let prevTx = seg.tx1;
    let prevTy = seg.ty1;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const tx = Math.round(seg.tx1 + (seg.tx2 - seg.tx1) * f);
      const ty = Math.round(seg.ty1 + (seg.ty2 - seg.ty1) * f);
      mark(tx, ty);
      if (isMostlyHorizontal) {
        mark(tx, ty + 1);
      } else {
        mark(tx + 1, ty);
      }
      // Fill diagonal elbow so roads never break into thin diagonal gaps
      if (tx !== prevTx && ty !== prevTy) {
        mark(tx, prevTy);
        mark(prevTx, ty);
      }
      prevTx = tx;
      prevTy = ty;
    }
  }
  return mask;
}

export function stampImperialRoadTiles(
  net: RoadNetworkState,
  world: WorldData,
  isProtectedTile: (tx: number, ty: number) => boolean,
  onClearProp: (objId: number, tx: number, ty: number) => void,
  onTileChanged: (tx: number, ty: number) => void
): number {
  if (!net.segments.length || !net.lastBuildSignature) return 0;
  const sig = `${world.seed}:${net.lastBuildSignature}`;
  if (net.tilesStampedSignature === sig) return 0;
  net.tilesStampedSignature = sig;

  const w = world.width;
  const h = world.height;
  const objById = new Map<number, { type: string }>();
  for (let i = 0; i < world.objects.length; i++) {
    const o = world.objects[i];
    objById.set(o.id, o);
  }

  let changedCount = 0;
  const canStampDirt = (t: number) =>
    t === TileType.GRASS ||
    t === TileType.MEADOW_GRASS ||
    t === TileType.FOREST_FLOOR ||
    t === TileType.SAND ||
    t === TileType.SWAMP_MUD ||
    t === TileType.SNOW ||
    t === TileType.DESERT_SAND ||
    t === TileType.DARK_FLOOR ||
    t === TileType.CRYSTAL_FLOOR ||
    t === TileType.DRAGON_GROUND ||
    t === TileType.VOLCANIC_ROCK ||
    t === TileType.RUINS_FLOOR;

  const clearAndStamp = (tx: number, ty: number, stampSolid: boolean) => {
    if (tx < 1 || ty < 1 || tx >= w - 1 || ty >= h - 1) return;
    if (isProtectedTile(tx, ty)) return;
    const idx = ty * w + tx;
    const objId = world.objectGrid[idx];
    if (objId !== -1) {
      const obj = objById.get(objId);
      if (obj) {
        if (PROTECTED_ROAD_STRUCTURES.has(obj.type)) {
          // Never erase buildings/chests; don't overwrite floor right beneath them
          return;
        }
        if (CLEARABLE_ROAD_PROPS.has(obj.type)) {
          onClearProp(objId, tx, ty);
        } else {
          return;
        }
      }
    }
    if (!stampSolid) return;
    const cur = world.tiles[idx];
    if (cur === TileType.WATER || cur === TileType.DEEP_WATER) {
      world.tiles[idx] = TileType.BRIDGE;
      onTileChanged(tx, ty);
      changedCount++;
    } else if (canStampDirt(cur)) {
      world.tiles[idx] = TileType.DIRT;
      onTileChanged(tx, ty);
      changedCount++;
    }
  };

  for (let i = 0; i < net.segments.length; i++) {
    const seg = net.segments[i];
    const steps = Math.max(Math.abs(seg.tx2 - seg.tx1), Math.abs(seg.ty2 - seg.ty1));
    if (steps === 0) {
      clearAndStamp(seg.tx1, seg.ty1, true);
      continue;
    }
    const isMostlyHorizontal = Math.abs(seg.tx2 - seg.tx1) >= Math.abs(seg.ty2 - seg.ty1);
    let prevTx = seg.tx1;
    let prevTy = seg.ty1;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const tx = Math.round(seg.tx1 + (seg.tx2 - seg.tx1) * f);
      const ty = Math.round(seg.ty1 + (seg.ty2 - seg.ty1) * f);
      // Solid 2-tile-wide road on centerline (+ diagonal elbow fill so no gaps ever appear!)
      clearAndStamp(tx, ty, true);
      if (isMostlyHorizontal) {
        clearAndStamp(tx, ty + 1, true);
      } else {
        clearAndStamp(tx + 1, ty, true);
      }
      if (tx !== prevTx && ty !== prevTy) {
        clearAndStamp(tx, prevTy, true);
        clearAndStamp(prevTx, ty, true);
      }
      prevTx = tx;
      prevTy = ty;
      // 1-tile clearance margin on every side so trees/rocks/bushes never block road travel
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          clearAndStamp(tx + dx, ty + dy, false);
        }
      }
    }
  }

  return changedCount;
}

// ============================================================
// Lightweight Viewport-Culled Canvas Rendering (zero shadowBlur!)
// Roads themselves are baked as SOLID opaque terrain tiles inside ChunkManager offscreen caches!
// Only dynamic damage mounds, cracks, progress bars, and repair workers are drawn here.
// ============================================================

export function renderRoadNetwork(
  ctx: CanvasRenderingContext2D,
  net: RoadNetworkState,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  animTime: number,
  lowFx: boolean
): void {
  const pad = 160;
  const minX = camX - pad;
  const maxX = camX + viewW + pad;
  const minY = camY - pad;
  const maxY = camY + viewH + pad;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < net.segments.length; i++) {
    const seg = net.segments[i];
    if (seg.status === 'intact') continue;
    const mx = (seg.tx1 + seg.tx2 + 1) * 0.5 * TILE_SIZE;
    const my = (seg.ty1 + seg.ty2 + 1) * 0.5 * TILE_SIZE;
    if (mx < minX || mx > maxX || my < minY || my > maxY) continue;

    if (seg.status === 'buried') {
      // Solid dirt/debris mound covering the road segment
      ctx.fillStyle = '#6c4d32';
      ctx.beginPath();
      ctx.ellipse(mx, my + 2, 18, 10.5, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8b6845';
      ctx.beginPath();
      ctx.ellipse(mx - 4, my - 1, 10.5, 5.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      // Scattered stones/twigs
      ctx.fillStyle = '#5a5f64';
      ctx.fillRect(mx + 6, my - 3, 5, 3);
      ctx.fillStyle = '#4e3521';
      ctx.fillRect(mx - 11, my + 2, 8, 2.5);
    } else {
      // Cracks / potholes on damaged solid dirt road
      ctx.strokeStyle = 'rgba(58, 36, 22, 0.78)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(mx - 11, my - 2);
      ctx.lineTo(mx - 2, my + 3);
      ctx.lineTo(mx + 10, my - 3);
      ctx.stroke();
    }

    // Repair progress bar above broken segment
    const pulse = lowFx ? 1 : 0.85 + Math.sin(animTime * 4 + i) * 0.15;
    const bw = 34;
    const bh = 4;
    ctx.fillStyle = 'rgba(24, 18, 14, 0.78)';
    ctx.fillRect(mx - bw / 2, my - 20, bw, bh);
    ctx.fillStyle = seg.status === 'buried' ? '#d97706' : '#facc15';
    ctx.globalAlpha = pulse;
    ctx.fillRect(mx - bw / 2 + 1, my - 19, Math.max(2, (bw - 2) * seg.repairProgress), bh - 2);
    ctx.globalAlpha = 1;
    // Small warning label
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3d4';
    ctx.fillText(seg.status === 'buried' ? 'Tertutup' : 'Rusak', mx, my - 23);
  }

  // Draw Empire repair workers
  for (let i = 0; i < net.workers.length; i++) {
    const w = net.workers[i];
    const wx = (w.tx + 0.5) * TILE_SIZE;
    const wy = (w.ty + 0.5) * TILE_SIZE;
    if (wx < minX || wx > maxX || wy < minY || wy > maxY) continue;
    const bob = w.working ? Math.sin(animTime * 11 + i) * 2.2 : Math.sin(animTime * 6 + i) * 1.1;
    // Drop shadow
    ctx.fillStyle = 'rgba(18, 16, 14, 0.34)';
    ctx.beginPath();
    ctx.ellipse(wx, wy + 7, 7, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tunic (warm royal amber/blue empire worker)
    ctx.fillStyle = w.fromFlare ? '#b45309' : '#2d537a';
    ctx.strokeStyle = '#2d1c12';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(wx - 5, wy - 7 + bob, 10, 12, 3);
    ctx.fill();
    ctx.stroke();
    // Head + helmet/hat
    ctx.fillStyle = '#efc097';
    ctx.beginPath();
    ctx.arc(wx, wy - 11 + bob, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d4a13d';
    ctx.beginPath();
    ctx.ellipse(wx, wy - 14 + bob, 5.2, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Small shovel/hammer swing indicator
    if (w.working) {
      const dir = w.facingLeft ? -1 : 1;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(wx + dir * 4, wy - 2 + bob);
      ctx.lineTo(wx + dir * 10, wy + 4 - bob);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function renderFloodOverlay(
  ctx: CanvasRenderingContext2D,
  flood: FloodState,
  worldWidth: number,
  startTx: number,
  endTx: number,
  startTy: number,
  endTy: number,
  animTime: number,
  lowFx: boolean
): void {
  if (flood.intensity < 0.08 || !flood.proneSet) return;
  const alpha = Math.min(0.46, flood.intensity * 0.44);
  const prone = flood.proneSet;

  ctx.save();
  ctx.fillStyle = `rgba(56, 134, 178, ${alpha.toFixed(3)})`;
  ctx.beginPath();
  for (let ty = startTy; ty <= endTy; ty++) {
    if (ty < 0 || ty >= flood.proneWorldHeight) continue;
    const rowOff = ty * worldWidth;
    for (let tx = startTx; tx <= endTx; tx++) {
      if (tx < 0 || tx >= flood.proneWorldWidth) continue;
      if (prone[rowOff + tx] !== 1) continue;
      ctx.rect(tx * TILE_SIZE, ty * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    }
  }
  ctx.fill();

  if (!lowFx && flood.intensity >= 0.28) {
    ctx.strokeStyle = `rgba(210, 240, 255, ${(alpha * 0.85).toFixed(3)})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let ty = startTy; ty <= endTy; ty++) {
      if (ty < 0 || ty >= flood.proneWorldHeight) continue;
      const rowOff = ty * worldWidth;
      for (let tx = startTx; tx <= endTx; tx++) {
        if (tx < 0 || tx >= flood.proneWorldWidth) continue;
        if (prone[rowOff + tx] !== 1) continue;
        if ((tx + ty) % 2 !== 0) continue;
        const rx = tx * TILE_SIZE + 8 + ((tx * 7 + ty * 3) % 10);
        const ry = ty * TILE_SIZE + 12 + Math.sin(animTime * 2.4 + tx * 0.9 + ty * 0.7) * 3;
        const rw = 8 + Math.sin(animTime * 3.1 + ty) * 2.5;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + rw, ry);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function renderTornado(
  ctx: CanvasRenderingContext2D,
  t: TornadoState,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  animTime: number,
  lowFx: boolean
): void {
  if (!t.active) return;
  if (t.x < camX - 120 || t.x > camX + viewW + 120 || t.y < camY - 140 || t.y > camY + viewH + 80) return;

  ctx.save();
  // Ground shadow swirl
  ctx.fillStyle = 'rgba(24, 30, 38, 0.28)';
  ctx.beginPath();
  ctx.ellipse(t.x, t.y + 4, t.radius * 0.78, t.radius * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Layered vortex funnel rings (lightweight, zero blur)
  const rings = lowFx ? 5 : 8;
  for (let i = 0; i < rings; i++) {
    const f = i / Math.max(1, rings - 1);
    const sway = Math.sin(animTime * 5 + f * 3.8) * (4 + f * 10);
    const rx = 12 + f * 38;
    const ry = 5 + f * 13;
    const ryPos = t.y - f * 78;
    ctx.strokeStyle = `rgba(176, 192, 206, ${(0.52 - f * 0.16).toFixed(2)})`;
    ctx.lineWidth = 4.5 - f * 1.4;
    ctx.beginPath();
    ctx.ellipse(t.x + sway, ryPos, rx, ry, Math.sin(animTime * 9 + i) * 0.08, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `rgba(92, 108, 122, ${(0.22 - f * 0.08).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(t.x + sway, ryPos, rx * 0.88, ry * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pooled debris/dust/leaf particles
  const pCount = lowFx ? 10 : t.particles.length;
  for (let i = 0; i < pCount; i++) {
    const p = t.particles[i];
    const px = t.x + Math.cos(p.angle) * p.radius;
    const py = t.y - p.height + Math.sin(p.angle) * (p.radius * 0.38);
    ctx.fillStyle = p.tone === 0 ? '#705840' : p.tone === 1 ? '#587842' : '#9aa6b2';
    ctx.beginPath();
    ctx.arc(px, py, p.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
