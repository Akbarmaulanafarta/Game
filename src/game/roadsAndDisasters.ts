import { TILE_SIZE } from './constants';
import {
  getImperialGateAnchors,
  getImperialWallObstacleZones,
  type ImperialGateAnchor,
  type ImperialWallObstacleZone,
} from './empire';
import {
  TileType,
  type CaravanDebris,
  type Direction,
  type EmpireState,
  type ItemId,
  type Season,
  type SettlementState,
  type VillageState,
  type WorldData,
} from './types';
import {
  NPC_WALK_MOVE_THRESHOLD,
  NPC_WALK_PHASE_SPEED,
  moveSmoothWithSteering,
  resolveFacing4,
} from './walkAnim';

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
  /** Smooth world-pixel position (kept in sync with tx/ty). */
  x?: number;
  y?: number;
  facing?: Direction;
  isMoving?: boolean;
  walkAnimTime?: number;
  targetSegmentId: string | null;
  /** Optional damaged/snow_drift tile target (packed idx = ty * width + tx). */
  targetTileTx?: number | null;
  targetTileTy?: number | null;
  targetTileCond?: 1 | 2 | 3 | null;
  repairProgressTile?: number;
  targetDebrisId?: string | null;
  debrisProgress?: number;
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
  caravanDebris?: CaravanDebris[];
  flareBoostTimer: number;
  workerSpawnCooldown: number;
  lastBuildSignature: string;
  tilesStampedSignature: string;
  roadAnchors: { tx: number; ty: number; dirX: number; dirY: number; kind: string }[];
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
    caravanDebris: [],
    flareBoostTimer: 0,
    workerSpawnCooldown: 4,
    lastBuildSignature: '',
    tilesStampedSignature: '',
    roadAnchors: [],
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

interface AnchorPoint {
  tx: number;
  ty: number;
  gateTx: number;
  gateTy: number;
  dirX: number;
  dirY: number;
}

/**
 * Lightweight bounded weighted A* on a 2-tile coarse grid so highways route cleanly
 * around solid Imperial fort/city walls (like Pos Rawa Mirewatch) straight to open gates!
 */
function routeRoadWaypoints(
  startTx: number,
  startTy: number,
  endTx: number,
  endTy: number,
  obstacles: ImperialWallObstacleZone[],
  gateCorridorKeys: Set<string>,
  world?: WorldData
): { tx: number; ty: number }[] {
  const step = 2;
  const gx0 = Math.round(startTx / step);
  const gy0 = Math.round(startTy / step);
  const gx1 = Math.round(endTx / step);
  const gy1 = Math.round(endTy / step);

  // Bounds clamp around start/end with generous detour margin so A* can walk around any fort
  const margin = 16;
  const minGx = Math.max(1, Math.min(gx0, gx1) - margin);
  const maxGx = Math.min(world ? Math.floor((world.width - 2) / step) : 260, Math.max(gx0, gx1) + margin);
  const minGy = Math.max(1, Math.min(gy0, gy1) - margin);
  const maxGy = Math.min(world ? Math.floor((world.height - 2) / step) : 260, Math.max(gy0, gy1) + margin);

  const cellCost = (tx: number, ty: number): number => {
    const ck = `${Math.round(tx / 2)},${Math.round(ty / 2)}`;
    if (gateCorridorKeys.has(ck)) return 0.45;
    for (let i = 0; i < obstacles.length; i++) {
      const z = obstacles[i];
      if (tx >= z.minTx && tx <= z.maxTx && ty >= z.minTy && ty <= z.maxTy) {
        return 600;
      }
    }
    if (world && tx >= 0 && ty >= 0 && tx < world.width && ty < world.height) {
      const t = world.tiles[ty * world.width + tx];
      if (t === TileType.DEEP_WATER || t === TileType.WATER) return 3.2;
      if (t === TileType.MOUNTAIN || t === TileType.LAVA) return 24;
    }
    return 1;
  };

  // Fast path: if straight line doesn't touch ANY wall zone, skip A* completely (zero overhead!)
  const directSteps = Math.max(1, Math.ceil(Math.hypot(endTx - startTx, endTy - startTy) / 2));
  let hitsObstacle = false;
  if (obstacles.length > 0) {
    for (let s = 1; s < directSteps; s++) {
      const f = s / directSteps;
      const sx = Math.round(startTx + (endTx - startTx) * f);
      const sy = Math.round(startTy + (endTy - startTy) * f);
      if (cellCost(sx, sy) >= 500) {
        hitsObstacle = true;
        break;
      }
    }
  }
  if (!hitsObstacle) {
    return [
      { tx: startTx, ty: startTy },
      { tx: endTx, ty: endTy },
    ];
  }

  const keyOf = (gx: number, gy: number) => (gy << 12) ^ gx;
  const gScore = new Map<number, number>();
  const cameFrom = new Map<number, number>();
  const open: { gx: number; gy: number; k: number; f: number }[] = [];
  const closed = new Set<number>();

  const sk = keyOf(gx0, gy0);
  const ek = keyOf(gx1, gy1);
  gScore.set(sk, 0);
  open.push({ gx: gx0, gy: gy0, k: sk, f: Math.hypot(gx1 - gx0, gy1 - gy0) });

  const dirs: [number, number, number][] = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [-1, 1, 1.414],
    [1, -1, 1.414],
    [-1, -1, 1.414],
  ];

  let foundKey = -1;
  let expanded = 0;
  const maxExpand = 3200;

  while (open.length > 0 && expanded++ < maxExpand) {
    // Pick lowest f (small open list -> linear scan is fast & allocation-free)
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const cur = open.splice(bestIdx, 1)[0];
    if (cur.k === ek) {
      foundKey = cur.k;
      break;
    }
    if (closed.has(cur.k)) continue;
    closed.add(cur.k);

    const curG = gScore.get(cur.k) ?? Infinity;
    for (let d = 0; d < dirs.length; d++) {
      const ngx = cur.gx + dirs[d][0];
      const ngy = cur.gy + dirs[d][1];
      if (ngx < minGx || ngx > maxGx || ngy < minGy || ngy > maxGy) continue;
      const nk = keyOf(ngx, ngy);
      if (closed.has(nk)) continue;
      const ntx = ngx * step;
      const nty = ngy * step;
      const c = cellCost(ntx, nty);
      const tentG = curG + dirs[d][2] * c;
      if (tentG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, cur.k);
        gScore.set(nk, tentG);
        open.push({ gx: ngx, gy: ngy, k: nk, f: tentG + Math.hypot(gx1 - ngx, gy1 - ngy) });
      }
    }
  }

  if (foundKey === -1) {
    // Clean L-shaped detour fallback outside the wall bounds so roads never cross straight through a fort center
    const midTx = Math.abs(endTx - startTx) >= Math.abs(endTy - startTy) ? endTx : startTx;
    const midTy = Math.abs(endTx - startTx) >= Math.abs(endTy - startTy) ? startTy : endTy;
    return [
      { tx: startTx, ty: startTy },
      { tx: midTx, ty: midTy },
      { tx: endTx, ty: endTy },
    ];
  }

  const raw: { tx: number; ty: number }[] = [];
  let trace = foundKey;
  while (trace !== sk) {
    const gy = trace >> 12;
    const gx = trace ^ (gy << 12);
    raw.push({ tx: gx * step, ty: gy * step });
    const prev = cameFrom.get(trace);
    if (prev === undefined) break;
    trace = prev;
  }
  raw.push({ tx: startTx, ty: startTy });
  raw.reverse();
  raw[raw.length - 1] = { tx: endTx, ty: endTy };

  // Simplify collinear points into smooth road waypoints (~6–10 tiles apart)
  const simplified: { tx: number; ty: number }[] = [raw[0]];
  for (let i = 1; i < raw.length - 1; i++) {
    const prev = simplified[simplified.length - 1];
    const p = raw[i];
    if (Math.hypot(p.tx - prev.tx, p.ty - prev.ty) >= SEGMENT_LENGTH_TILES * 0.9) {
      simplified.push(p);
    }
  }
  if (raw.length > 1) simplified.push(raw[raw.length - 1]);
  return simplified;
}

export function ensureRoadNetwork(
  net: RoadNetworkState,
  empire: EmpireState | undefined,
  village: VillageState,
  settlements: SettlementState[],
  world?: WorldData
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

  const sig = `v3_clean_roads:${world?.seed ?? 0}|` + nodes.map((n) => `${n.id}:${n.tx},${n.ty}`).join('|');
  if (sig === net.lastBuildSignature && net.segments.length > 0) return;

  // Build mandatory walkable gate roadAnchors for every city, fortress, outpost, and village
  const nodeAnchors = new Map<string, AnchorPoint[]>();
  const flatAnchors: { tx: number; ty: number; dirX: number; dirY: number; kind: string }[] = [];
  const gateCorridorKeys = new Set<string>();
  const markCorridor = (tx: number, ty: number) => {
    gateCorridorKeys.add(`${Math.round(tx / 2)},${Math.round(ty / 2)}`);
  };

  if (empire) {
    for (let i = 0; i < empire.locations.length; i++) {
      const loc = empire.locations[i];
      const nodeId = loc.kind === 'capital' ? 'emp_capital' : `emp_${loc.id}`;
      const gAnchors: ImperialGateAnchor[] = getImperialGateAnchors(loc);
      const pts: AnchorPoint[] = gAnchors.map((a) => {
        markCorridor(a.insideTx, a.insideTy);
        markCorridor(a.gateTx, a.gateTy);
        markCorridor(a.approachTx, a.approachTy);
        flatAnchors.push({ tx: a.gateTx, ty: a.gateTy, dirX: a.dirX, dirY: a.dirY, kind: loc.kind });
        flatAnchors.push({ tx: a.approachTx, ty: a.approachTy, dirX: a.dirX, dirY: a.dirY, kind: `${loc.kind}_approach` });
        return {
          tx: a.approachTx,
          ty: a.approachTy,
          gateTx: a.gateTx,
          gateTy: a.gateTy,
          dirX: a.dirX,
          dirY: a.dirY,
        };
      });
      nodeAnchors.set(nodeId, pts);
    }
  }

  // Home village anchor sits at the south front road beside the village square & notice board (never through the well!)
  markCorridor(village.centerTx, village.centerTy + 2);
  markCorridor(village.centerTx, village.centerTy + 3);
  markCorridor(village.centerTx, village.centerTy + 4);
  nodeAnchors.set('home_village', [
    { tx: village.centerTx, ty: village.centerTy + 4, gateTx: village.centerTx, gateTy: village.centerTy + 2, dirX: 0, dirY: 1 },
  ]);
  flatAnchors.push({ tx: village.centerTx, ty: village.centerTy + 4, dirX: 0, dirY: 1, kind: 'home_village' });
  for (let i = 0; i < nonGoblin.length; i++) {
    const s = nonGoblin[i];
    markCorridor(s.mapTx, s.mapTy + 2);
    markCorridor(s.mapTx, s.mapTy + 4);
    nodeAnchors.set(`set_${s.id}`, [
      { tx: s.mapTx, ty: s.mapTy + 4, gateTx: s.mapTx, gateTy: s.mapTy + 2, dirX: 0, dirY: 1 },
    ]);
    flatAnchors.push({ tx: s.mapTx, ty: s.mapTy + 4, dirX: 0, dirY: 1, kind: 'settlement' });
  }

  const obstacles = getImperialWallObstacleZones(empire);
  // Protect Elaria Village core building footprint so highways curve cleanly to the south entrance road
  let vbMinX = village.centerTx - 4;
  let vbMaxX = village.centerTx + 4;
  let vbMinY = village.centerTy - 3;
  let vbMaxY = village.centerTy + 0;
  for (let i = 0; i < village.buildings.length; i++) {
    const b = village.buildings[i];
    if (b.ty <= village.centerTy + 1) {
      vbMinX = Math.min(vbMinX, b.tx - 1);
      vbMaxX = Math.max(vbMaxX, b.tx + 1);
      vbMinY = Math.min(vbMinY, b.ty - 1);
      vbMaxY = Math.max(vbMaxY, b.ty);
    } else {
      obstacles.push({
        locId: `vb_${b.id}`,
        minTx: b.tx - 1,
        maxTx: b.tx + 1,
        minTy: b.ty - 1,
        maxTy: b.ty + 1,
      });
    }
  }
  obstacles.push({
    locId: 'elaria_core_buildings',
    minTx: vbMinX,
    maxTx: vbMaxX,
    minTy: vbMinY,
    maxTy: vbMaxY,
  });
  // Protect villager settlement cores too so highways connect cleanly at their south entrance
  for (let i = 0; i < nonGoblin.length; i++) {
    const s = nonGoblin[i];
    obstacles.push({
      locId: `set_core_${s.id}`,
      minTx: s.mapTx - 3,
      maxTx: s.mapTx + 3,
      minTy: s.mapTy - 3,
      maxTy: s.mapTy + 1,
    });
  }

  const pickBestAnchor = (node: RoadNode, targetTx: number, targetTy: number): AnchorPoint => {
    const list = nodeAnchors.get(node.id);
    if (!list || list.length === 0) {
      return { tx: node.tx, ty: node.ty, gateTx: node.tx, gateTy: node.ty, dirX: 0, dirY: 1 };
    }
    let best = list[0];
    let bestD = Math.hypot(targetTx - best.tx, targetTy - best.ty);
    for (let i = 1; i < list.length; i++) {
      const d = Math.hypot(targetTx - list[i].tx, targetTy - list[i].ty);
      if (d < bestD) {
        bestD = d;
        best = list[i];
      }
    }
    return best;
  };

  // Preserve previous statuses by segment id
  const prevStatus = new Map<string, { status: RoadSegmentStatus; repairProgress: number }>();
  for (let i = 0; i < net.segments.length; i++) {
    const seg = net.segments[i];
    prevStatus.set(seg.id, { status: seg.status, repairProgress: seg.repairProgress });
  }

  const edges: RoadEdge[] = [];
  const segments: RoadSegment[] = [];
  const segmentById = new Map<string, RoadSegment>();

  const pushSeg = (edgeId: string, idx: number, tx1: number, ty1: number, tx2: number, ty2: number, segIds: string[]) => {
    const segId = `${edgeId}_s${idx}`;
    const old = prevStatus.get(segId);
    const tmpSeg: RoadSegment = {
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
    const midPt = sampleRoadSegmentPoint(tmpSeg, 0.5);
    tmpSeg.midTx = midPt.x;
    tmpSeg.midTy = midPt.y;
    segments.push(tmpSeg);
    segmentById.set(segId, tmpSeg);
    segIds.push(segId);
  };

  const addEdge = (a: RoadNode, b: RoadNode) => {
    const edgeId = `${a.id}__${b.id}`;
    const ancA = pickBestAnchor(a, b.tx, b.ty);
    const ancB = pickBestAnchor(b, a.tx, a.ty);
    const waypoints = routeRoadWaypoints(ancA.tx, ancA.ty, ancB.tx, ancB.ty, obstacles, gateCorridorKeys, world);
    // Prepend/append straight gate-to-approach stubs so road visually locks into every doorway
    const fullPts: { tx: number; ty: number }[] = [];
    if (ancA.gateTx !== ancA.tx || ancA.gateTy !== ancA.ty) {
      fullPts.push({ tx: ancA.gateTx, ty: ancA.gateTy });
    }
    for (let i = 0; i < waypoints.length; i++) fullPts.push(waypoints[i]);
    if (ancB.gateTx !== ancB.tx || ancB.gateTy !== ancB.ty) {
      fullPts.push({ tx: ancB.gateTx, ty: ancB.gateTy });
    }

    const segIds: string[] = [];
    let sIdx = 0;
    for (let w = 0; w < fullPts.length - 1; w++) {
      const p0 = fullPts[w];
      const p1 = fullPts[w + 1];
      const d = Math.hypot(p1.tx - p0.tx, p1.ty - p0.ty);
      if (d < 0.5) continue;
      const sub = Math.max(1, Math.min(8, Math.round(d / SEGMENT_LENGTH_TILES)));
      for (let i = 0; i < sub; i++) {
        const t0 = i / sub;
        const t1 = (i + 1) / sub;
        pushSeg(
          edgeId,
          sIdx++,
          Math.round(p0.tx + (p1.tx - p0.tx) * t0),
          Math.round(p0.ty + (p1.ty - p0.ty) * t0),
          Math.round(p0.tx + (p1.tx - p0.tx) * t1),
          Math.round(p0.ty + (p1.ty - p0.ty) * t1),
          segIds
        );
      }
    }
    edges.push({ id: edgeId, fromNodeId: a.id, toNodeId: b.id, segmentIds: segIds });
  };

  net.roadAnchors = flatAnchors;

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

export interface RoadStepOptions {
  /** 0..100 official corruption score (higher = slower/delayed repairs, max 1 worker). */
  corruptionScore?: number;
  /** Optional imperial gate spawn anchor in tile coords. */
  gateTx?: number;
  gateTy?: number;
  /** Full collision check (solid obstacles, water, lava). */
  isSolidAt?: (wx: number, wy: number) => boolean;
  /** Optional road/path tile preference check. */
  isRoadAt?: (wx: number, wy: number) => boolean;
  /** Returns a damaged (1), snow_drift (2), or autumn leaf_pile (3) road tile target not already assigned. */
  pickConditionTile?: (excludeKeySet: Set<string>) => { tx: number; ty: number; cond: 1 | 2 | 3 } | null;
  /** Called once a worker finishes repairing a condition tile (caller invalidates chunk!). */
  onConditionTileRepaired?: (tx: number, ty: number, prevCond: 1 | 2 | 3) => void;
  /** Optional light puff VFX when a worker finishes repairing, clears snow, sweeps leaves, or cleans wreckage. */
  onRepairPuff?: (wx: number, wy: number, cond: 1 | 2 | 3) => void;
  /** Called when an imperial road worker finishes clearing wrecked caravan debris. */
  onDebrisCleared?: (debris: CaravanDebris) => void;
}

const _assignedTileKeysScratch = new Set<string>();
const _assignedDebrisIdsScratch = new Set<string>();

function pickNearestRoadSpawnForDebris(
  net: RoadNetworkState,
  debTx: number,
  debTy: number,
  fallbackTx: number,
  fallbackTy: number
): { tx: number; ty: number } {
  let bestTx = fallbackTx;
  let bestTy = fallbackTy;
  let bestScore = Infinity;
  for (let i = 0; i < net.nodes.length; i++) {
    const n = net.nodes[i];
    const d = Math.hypot(n.tx - debTx, n.ty - debTy);
    // Prefer a road node within a visible travel distance (6..34 tiles) so the worker walks in along the road.
    const score = d < 5 ? d + 20 : d;
    if (score < bestScore) {
      bestScore = score;
      bestTx = n.tx;
      bestTy = n.ty;
    }
  }
  return { tx: bestTx, ty: bestTy };
}

export function addCaravanDebris(
  net: RoadNetworkState,
  wx: number,
  wy: number,
  cargoItem: ItemId,
  facing: Direction,
  label: string
): CaravanDebris | null {
  if (!net.caravanDebris) net.caravanDebris = [];
  for (let i = 0; i < net.caravanDebris.length; i++) {
    const d = net.caravanDebris[i];
    if ((d.x - wx) ** 2 + (d.y - wy) ** 2 < 28 * 28) {
      return d;
    }
  }
  if (net.caravanDebris.length >= 18) {
    net.caravanDebris.shift();
  }
  const deb: CaravanDebris = {
    id: `cdeb_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    tx: wx / TILE_SIZE - 0.5,
    ty: wy / TILE_SIZE - 0.5,
    x: wx,
    y: wy,
    cargoItem,
    facing,
    progress: 0,
    createdAt: Date.now(),
    label,
  };
  net.caravanDebris.push(deb);
  // Prompt imperial workers to dispatch swiftly to clear the blocked road
  net.workerSpawnCooldown = Math.min(net.workerSpawnCooldown, 2.5);
  return deb;
}

export function findNearestRoadPoint(
  net: RoadNetworkState,
  tx: number,
  ty: number
): { tx: number; ty: number; seg: RoadSegment; f: number } | null {
  if (!net.segments.length) return null;
  let bestSeg: RoadSegment | null = null;
  let bestF = 0;
  let bestX = tx;
  let bestY = ty;
  let bestDistSq = Infinity;
  for (let i = 0; i < net.segments.length; i++) {
    const seg = net.segments[i];
    for (let s = 0; s <= 4; s++) {
      const f = s / 4;
      const pt = sampleRoadSegmentPoint(seg, f);
      const dx = pt.x - tx;
      const dy = pt.y - ty;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestSeg = seg;
        bestF = f;
        bestX = pt.x;
        bestY = pt.y;
      }
    }
  }
  return bestSeg ? { tx: bestX, ty: bestY, seg: bestSeg, f: bestF } : null;
}

function findNearestRoadNode(net: RoadNetworkState, tx: number, ty: number): RoadNode | null {
  if (!net.nodes.length) return null;
  let best = net.nodes[0];
  let bestD = Infinity;
  for (let i = 0; i < net.nodes.length; i++) {
    const n = net.nodes[i];
    const d = (n.tx - tx) ** 2 + (n.ty - ty) ** 2;
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

function appendSegmentWaypoints(
  out: { tx: number; ty: number }[],
  seg: RoadSegment,
  reverse: boolean,
  spacingTiles = 2.0
): void {
  const len = Math.hypot(seg.tx2 - seg.tx1, seg.ty2 - seg.ty1);
  const steps = Math.max(1, Math.ceil(len / spacingTiles));
  for (let s = 0; s <= steps; s++) {
    const rawF = s / steps;
    const f = reverse ? 1 - rawF : rawF;
    const pt = sampleRoadSegmentPoint(seg, f);
    const prev = out[out.length - 1];
    if (prev && Math.hypot(pt.x - prev.tx, pt.y - prev.ty) < 0.45) continue;
    out.push({ tx: pt.x, ty: pt.y });
  }
}

/**
 * Computes an ordered list of waypoints that strictly follow the stamped curved road segments
 * between two tile positions using BFS over `net.edges`.
 */
export function findRoadPathWaypoints(
  net: RoadNetworkState,
  fromTx: number,
  fromTy: number,
  toTx: number,
  toTy: number,
  spacingTiles = 2.0
): { tx: number; ty: number }[] {
  if (!net.nodes.length || !net.edges.length || !net.segments.length) return [];
  const startNode = findNearestRoadNode(net, fromTx, fromTy);
  const endNode = findNearestRoadNode(net, toTx, toTy);
  if (!startNode || !endNode) return [];

  if (startNode.id === endNode.id) {
    const nearStart = findNearestRoadPoint(net, fromTx, fromTy);
    const nearEnd = findNearestRoadPoint(net, toTx, toTy);
    if (nearStart && nearEnd && nearStart.seg.id === nearEnd.seg.id) {
      const pts: { tx: number; ty: number }[] = [];
      const steps = 4;
      for (let s = 0; s <= steps; s++) {
        const f = nearStart.f + (nearEnd.f - nearStart.f) * (s / steps);
        const p = sampleRoadSegmentPoint(nearStart.seg, f);
        pts.push({ tx: p.x, ty: p.y });
      }
      return pts;
    }
    return [{ tx: endNode.tx, ty: endNode.ty }];
  }

  // Build adjacency list
  const adj = new Map<string, { next: string; edge: RoadEdge; reverse: boolean }[]>();
  for (let i = 0; i < net.edges.length; i++) {
    const e = net.edges[i];
    if (!adj.has(e.fromNodeId)) adj.set(e.fromNodeId, []);
    if (!adj.has(e.toNodeId)) adj.set(e.toNodeId, []);
    adj.get(e.fromNodeId)!.push({ next: e.toNodeId, edge: e, reverse: false });
    adj.get(e.toNodeId)!.push({ next: e.fromNodeId, edge: e, reverse: true });
  }

  // BFS shortest path by edge count
  const queue: string[] = [startNode.id];
  const visited = new Set<string>([startNode.id]);
  const parent = new Map<string, { prev: string; edge: RoadEdge; reverse: boolean }>();
  let found = false;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === endNode.id) {
      found = true;
      break;
    }
    const nbrs = adj.get(cur);
    if (!nbrs) continue;
    for (let i = 0; i < nbrs.length; i++) {
      const nb = nbrs[i];
      if (visited.has(nb.next)) continue;
      visited.add(nb.next);
      parent.set(nb.next, { prev: cur, edge: nb.edge, reverse: nb.reverse });
      queue.push(nb.next);
    }
  }

  if (!found) return [];

  // Reconstruct ordered edge steps
  const steps: { edge: RoadEdge; reverse: boolean }[] = [];
  let trace = endNode.id;
  while (trace !== startNode.id) {
    const p = parent.get(trace);
    if (!p) break;
    steps.push({ edge: p.edge, reverse: p.reverse });
    trace = p.prev;
  }
  steps.reverse();

  const out: { tx: number; ty: number }[] = [];
  for (let i = 0; i < steps.length; i++) {
    const st = steps[i];
    const segIds = st.edge.segmentIds;
    if (st.reverse) {
      for (let j = segIds.length - 1; j >= 0; j--) {
        const seg = net.segmentById.get(segIds[j]);
        if (seg) appendSegmentWaypoints(out, seg, true, spacingTiles);
      }
    } else {
      for (let j = 0; j < segIds.length; j++) {
        const seg = net.segmentById.get(segIds[j]);
        if (seg) appendSegmentWaypoints(out, seg, false, spacingTiles);
      }
    }
  }

  return out;
}

export function stepRoadNetwork(
  net: RoadNetworkState,
  dt: number,
  opts?: RoadStepOptions
): { reconnected: string[]; repairedTiles: number; clearedDebris: string[] } {
  if (!net.caravanDebris) net.caravanDebris = [];
  const safeDt = dt > 0 ? (dt > 0.05 ? 0.05 : dt) : 0;
  for (let i = 0; i < net.segments.length; i++) {
    if (net.segments[i].damageCooldown > 0) {
      net.segments[i].damageCooldown = Math.max(0, net.segments[i].damageCooldown - dt);
    }
  }
  if (net.flareBoostTimer > 0) {
    net.flareBoostTimer = Math.max(0, net.flareBoostTimer - dt);
  }

  const corruption = Math.max(0, Math.min(100, opts?.corruptionScore ?? 35));
  const isHonest = corruption < 45;
  const isCorrupt = corruption >= 65;
  const hasDebris = net.caravanDebris.length > 0;
  // Honest officials dispatch up to 2 fast workers; corrupt officials stall with max 1 slow worker
  const maxRegularWorkers = net.flareBoostTimer > 0 || hasDebris ? 2 : isCorrupt ? 1 : 2;
  const dispatchInterval =
    net.flareBoostTimer > 0 ? 4 : hasDebris ? 8 : isHonest ? 12 : isCorrupt ? 46 : 24;
  const corruptionSpeedMult = isHonest ? 1.25 : isCorrupt ? 0.58 : 1.0;

  // Count broken segments
  let brokenCount = 0;
  for (let i = 0; i < net.segments.length; i++) {
    if (net.segments[i].status !== 'intact') brokenCount++;
  }

  // Track already-assigned condition tile & debris targets (zero per-frame Set allocation)
  _assignedTileKeysScratch.clear();
  _assignedDebrisIdsScratch.clear();
  for (let i = 0; i < net.workers.length; i++) {
    const wk = net.workers[i];
    if (wk.targetTileTx != null && wk.targetTileTy != null) {
      _assignedTileKeysScratch.add(`${wk.targetTileTx},${wk.targetTileTy}`);
    }
    if (wk.targetDebrisId) {
      _assignedDebrisIdsScratch.add(wk.targetDebrisId);
    }
  }

  // Auto-dispatch regular Empire repair workers when debris, broken roads, or condition tiles exist
  net.workerSpawnCooldown -= dt;
  let regularWorkers = 0;
  for (let i = 0; i < net.workers.length; i++) {
    if (!net.workers[i].fromFlare) regularWorkers++;
  }

  if (net.workerSpawnCooldown <= 0 && regularWorkers < maxRegularWorkers) {
    const fallbackSpawnTx = opts?.gateTx ?? net.nodes[0]?.tx;
    const fallbackSpawnTy = opts?.gateTy ?? net.nodes[0]?.ty;
    if (fallbackSpawnTx !== undefined && fallbackSpawnTy !== undefined) {
      const targetDebris = hasDebris
        ? net.caravanDebris.find((d) => !_assignedDebrisIdsScratch.has(d.id)) ?? net.caravanDebris[0]
        : undefined;
      const targetSeg =
        !targetDebris && brokenCount > 0
          ? net.segments.find(
              (s) => s.status !== 'intact' && !net.workers.some((w) => w.targetSegmentId === s.id)
            ) ?? net.segments.find((s) => s.status !== 'intact')
          : undefined;
      const targetTile = !targetDebris && !targetSeg && opts?.pickConditionTile
        ? opts.pickConditionTile(_assignedTileKeysScratch)
        : null;

      if (targetDebris || targetSeg || targetTile) {
        net.workerSpawnCooldown = dispatchInterval;
        const spawnPt = targetDebris
          ? pickNearestRoadSpawnForDebris(net, targetDebris.tx, targetDebris.ty, fallbackSpawnTx, fallbackSpawnTy)
          : { tx: fallbackSpawnTx, ty: fallbackSpawnTy };
        const wx = (spawnPt.tx + 0.5) * TILE_SIZE;
        const wy = (spawnPt.ty + 0.5) * TILE_SIZE;
        const goalTx = targetDebris ? targetDebris.tx : targetSeg ? targetSeg.midTx : targetTile!.tx;
        net.workers.push({
          id: `rw_${Date.now()}_${Math.floor(Math.random() * 999)}`,
          tx: spawnPt.tx,
          ty: spawnPt.ty,
          x: wx,
          y: wy,
          facing: goalTx < spawnPt.tx ? 'left' : 'right',
          isMoving: false,
          walkAnimTime: 0,
          targetSegmentId: targetSeg ? targetSeg.id : null,
          targetTileTx: targetTile ? targetTile.tx : null,
          targetTileTy: targetTile ? targetTile.ty : null,
          targetTileCond: targetTile ? targetTile.cond : null,
          repairProgressTile: 0,
          targetDebrisId: targetDebris ? targetDebris.id : null,
          debrisProgress: 0,
          working: false,
          speedTilesPerSec: net.flareBoostTimer > 0 ? 2.1 : targetDebris ? 1.4 : 1.18,
          facingLeft: goalTx < spawnPt.tx,
          fromFlare: false,
          ttl: 240,
        });
        if (targetDebris) {
          _assignedDebrisIdsScratch.add(targetDebris.id);
        }
        if (targetTile) {
          _assignedTileKeysScratch.add(`${targetTile.tx},${targetTile.ty}`);
        }
      } else {
        net.workerSpawnCooldown = 6;
      }
    }
  }

  const reconnected: string[] = [];
  const clearedDebris: string[] = [];
  let repairedTiles = 0;
  const boostMult = (net.flareBoostTimer > 0 ? 2.4 : 1) * corruptionSpeedMult;

  for (let i = net.workers.length - 1; i >= 0; i--) {
    const w = net.workers[i];
    w.ttl -= dt;
    if (w.x === undefined || !Number.isFinite(w.x)) w.x = (w.tx + 0.5) * TILE_SIZE;
    if (w.y === undefined || !Number.isFinite(w.y)) w.y = (w.ty + 0.5) * TILE_SIZE;

    // 1. Prioritize caravan wreckage debris target
    let targetDebris: CaravanDebris | undefined = w.targetDebrisId
      ? net.caravanDebris.find((d) => d.id === w.targetDebrisId)
      : undefined;
    if (w.targetDebrisId && !targetDebris) {
      w.targetDebrisId = null;
      w.debrisProgress = 0;
      w.working = false;
    }

    // 2. Resolve segment target or condition-tile target
    let targetSeg = !targetDebris && w.targetSegmentId ? net.segmentById.get(w.targetSegmentId) : undefined;
    if (targetSeg && targetSeg.status === 'intact') {
      targetSeg = undefined;
      w.targetSegmentId = null;
      w.working = false;
    }

    const hasTileTarget =
      !targetDebris &&
      !targetSeg &&
      w.targetTileTx != null &&
      w.targetTileTy != null &&
      w.targetTileCond != null;
    if (!targetDebris && !targetSeg && !hasTileTarget) {
      targetDebris =
        net.caravanDebris.find((d) => !_assignedDebrisIdsScratch.has(d.id)) ??
        net.caravanDebris[0];
      if (targetDebris) {
        w.targetDebrisId = targetDebris.id;
        w.targetSegmentId = null;
        w.targetTileTx = null;
        w.targetTileTy = null;
        w.targetTileCond = null;
        w.working = false;
        _assignedDebrisIdsScratch.add(targetDebris.id);
      } else {
        targetSeg = net.segments.find((s) => s.status !== 'intact');
        if (targetSeg) {
          w.targetSegmentId = targetSeg.id;
          w.targetTileTx = null;
          w.targetTileTy = null;
          w.targetTileCond = null;
          w.working = false;
        } else if (opts?.pickConditionTile) {
          const nextTile = opts.pickConditionTile(_assignedTileKeysScratch);
          if (nextTile) {
            w.targetTileTx = nextTile.tx;
            w.targetTileTy = nextTile.ty;
            w.targetTileCond = nextTile.cond;
            w.repairProgressTile = 0;
            w.working = false;
            _assignedTileKeysScratch.add(`${nextTile.tx},${nextTile.ty}`);
          }
        }
      }
    }

    const activeTileTarget =
      !targetDebris &&
      !targetSeg &&
      w.targetTileTx != null &&
      w.targetTileTy != null &&
      w.targetTileCond != null;
    if ((!targetDebris && !targetSeg && !activeTileTarget) || w.ttl <= 0) {
      net.workers.splice(i, 1);
      continue;
    }

    const goalX = targetDebris
      ? targetDebris.x
      : targetSeg
        ? (targetSeg.midTx + 0.5) * TILE_SIZE
        : (w.targetTileTx! + 0.5) * TILE_SIZE;
    const goalY = targetDebris
      ? targetDebris.y
      : targetSeg
        ? (targetSeg.midTy + 0.5) * TILE_SIZE
        : (w.targetTileTy! + 0.5) * TILE_SIZE;
    const dx = goalX - w.x;
    const dy = goalY - w.y;
    const distPx = Math.hypot(dx, dy);

    if (distPx <= 18) {
      w.working = true;
      w.isMoving = false;
      w.facing = resolveFacing4(dx, dy, w.facing ?? 'down');
      if (w.facing === 'left') w.facingLeft = true;
      else if (w.facing === 'right') w.facingLeft = false;

      if (targetDebris) {
        const prevTick = Math.floor(targetDebris.progress * 5);
        targetDebris.progress = Math.min(1, targetDebris.progress + 0.16 * boostMult * safeDt);
        w.debrisProgress = targetDebris.progress;
        const curTick = Math.floor(targetDebris.progress * 5);
        if (curTick > prevTick) {
          opts?.onRepairPuff?.(targetDebris.x, targetDebris.y, 1);
        }
        if (targetDebris.progress >= 1) {
          const dIdx = net.caravanDebris.indexOf(targetDebris);
          if (dIdx >= 0) net.caravanDebris.splice(dIdx, 1);
          clearedDebris.push(targetDebris.label);
          opts?.onRepairPuff?.(targetDebris.x, targetDebris.y, 1);
          opts?.onDebrisCleared?.(targetDebris);
          w.targetDebrisId = null;
          w.debrisProgress = 0;
          w.working = false;
        }
      } else if (targetSeg) {
        const baseRate = targetSeg.status === 'buried' ? 0.065 : 0.095;
        const res = applyRoadRepairProgress(net, targetSeg, baseRate * boostMult * safeDt);
        if (res.reconnectedLabels.length > 0) {
          reconnected.push(...res.reconnectedLabels);
        }
      } else {
        const prevCond = w.targetTileCond!;
        const rate = prevCond === 3 ? 0.34 : prevCond === 2 ? 0.28 : 0.22; // ~3s leaves, ~3.5-4.5s honest, ~6-8s corrupt
        w.repairProgressTile = (w.repairProgressTile ?? 0) + rate * boostMult * safeDt;
        if (w.repairProgressTile >= 1) {
          const rtx = w.targetTileTx!;
          const rty = w.targetTileTy!;
          w.targetTileTx = null;
          w.targetTileTy = null;
          w.targetTileCond = null;
          w.repairProgressTile = 0;
          w.working = false;
          repairedTiles++;
          opts?.onConditionTileRepaired?.(rtx, rty, prevCond);
          opts?.onRepairPuff?.(goalX, goalY, prevCond);
        }
      }
    } else {
      w.working = false;
      // Smooth continuous world-pixel locomotion aligned with NPC speed (38 px/s, boosted on flare / debris)
      const moveSpeedPx = Math.min(net.flareBoostTimer > 0 ? 58 : targetDebris ? 46 : 42, w.speedTilesPerSec * TILE_SIZE);
      const prevX = w.x;
      const prevY = w.y;
      if (opts?.isSolidAt) {
        moveSmoothWithSteering(w as { x: number; y: number }, goalX, goalY, moveSpeedPx, safeDt, {
          isSolidAt: opts.isSolidAt,
          isRoadAt: opts.isRoadAt,
          lookAhead: 20,
        });
      } else {
        const step = Math.min(distPx, moveSpeedPx * safeDt);
        w.x += (dx / distPx) * step;
        w.y += (dy / distPx) * step;
      }
      const mdx = w.x - prevX;
      const mdy = w.y - prevY;
      const mDistSq = mdx * mdx + mdy * mdy;
      const thresh = Math.max(0.05, NPC_WALK_MOVE_THRESHOLD * (safeDt / 0.05) * 0.25);
      if (mDistSq > thresh * thresh) {
        w.isMoving = true;
        w.facing = resolveFacing4(mdx, mdy, w.facing ?? 'down');
        if (w.facing === 'left') w.facingLeft = true;
        else if (w.facing === 'right') w.facingLeft = false;
        w.walkAnimTime = ((w.walkAnimTime ?? 0) + safeDt * NPC_WALK_PHASE_SPEED) % (Math.PI * 200);
      } else {
        w.isMoving = false;
      }
      w.tx = w.x / TILE_SIZE - 0.5;
      w.ty = w.y / TILE_SIZE - 0.5;
    }
  }

  return { reconnected, repairedTiles, clearedDebris };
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
  'elder_tree',
  'mob_tree',
  'spirit_tree',
  'rock',
  'ore_rock',
  'iron_rock',
  'coal_rock',
  'berry_bush',
  'herb_bush',
  'fiber_tuft',
  'wildflower',
  'moon_flower',
  'tropical_orchid',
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
/**
 * Deterministic gentle curve offset for a road segment.
 * Offset equals strictly 0 at both endpoints (f=0 and f=1) so segments always lock together seamlessly.
 */
export function sampleRoadSegmentPoint(
  seg: Pick<RoadSegment, 'id' | 'tx1' | 'ty1' | 'tx2' | 'ty2'>,
  f: number
): { x: number; y: number } {
  const dx = seg.tx2 - seg.tx1;
  const dy = seg.ty2 - seg.ty1;
  const len = Math.hypot(dx, dy);
  if (len < 3) {
    return { x: seg.tx1 + dx * f, y: seg.ty1 + dy * f };
  }
  let h = 2166136261;
  for (let i = 0; i < seg.id.length; i++) {
    h ^= seg.id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const sign = (h & 1) === 0 ? 1 : -1;
  const mag = (((h >>> 1) & 0xff) / 255) * 0.8 + 0.55; // 0.55..1.35 tiles gentle meander
  const amp = Math.min(len * 0.14, mag * 1.45) * sign;
  const offset = Math.sin(f * Math.PI) * amp;
  const nx = -dy / len;
  const ny = dx / len;
  return {
    x: seg.tx1 + dx * f + nx * offset,
    y: seg.ty1 + dy * f + ny * offset,
  };
}

export function buildRoadMask(net: RoadNetworkState, worldWidth: number, worldHeight: number): Uint8Array {
  const mask = new Uint8Array(worldWidth * worldHeight);
  const mark = (tx: number, ty: number) => {
    if (tx < 1 || ty < 1 || tx >= worldWidth - 1 || ty >= worldHeight - 1) return;
    mask[ty * worldWidth + tx] = 1;
  };
  for (let i = 0; i < net.segments.length; i++) {
    const seg = net.segments[i];
    const dist = Math.hypot(seg.tx2 - seg.tx1, seg.ty2 - seg.ty1);
    const steps = Math.max(1, Math.ceil(dist * 1.35));
    if (steps === 1 && dist === 0) {
      mark(seg.tx1, seg.ty1);
      continue;
    }
    const isMostlyHorizontal = Math.abs(seg.tx2 - seg.tx1) >= Math.abs(seg.ty2 - seg.ty1);
    let prevTx = seg.tx1;
    let prevTy = seg.ty1;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const pt = sampleRoadSegmentPoint(seg, f);
      const tx = Math.round(pt.x);
      const ty = Math.round(pt.y);
      mark(tx, ty);
      if (isMostlyHorizontal) {
        mark(tx, ty + 1);
      } else {
        mark(tx + 1, ty);
      }
      // Fill orthogonal bridge steps if curve jumped diagonally so roads never pinch into thin corners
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
    const dist = Math.hypot(seg.tx2 - seg.tx1, seg.ty2 - seg.ty1);
    const steps = Math.max(1, Math.ceil(dist * 1.35));
    if (steps === 1 && dist === 0) {
      clearAndStamp(seg.tx1, seg.ty1, true);
      continue;
    }
    const isMostlyHorizontal = Math.abs(seg.tx2 - seg.tx1) >= Math.abs(seg.ty2 - seg.ty1);
    let prevTx = seg.tx1;
    let prevTy = seg.ty1;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const pt = sampleRoadSegmentPoint(seg, f);
      const tx = Math.round(pt.x);
      const ty = Math.round(pt.y);
      // Solid 2-tile-wide curved road on centerline (+ diagonal elbow fill so no gaps ever appear!)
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
      // 2-tile clearance margin on every side so trees/rocks/bushes never block road travel
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (dx === 0 && dy === 0) continue;
          if (Math.abs(dx) === 2 && Math.abs(dy) === 2) continue;
          clearAndStamp(tx + dx, ty + dy, false);
        }
      }
    }
  }

  // Guarantee 3-tile prop-free apron in front of every registered city/fort/village gate anchor
  for (let i = 0; i < net.roadAnchors.length; i++) {
    const a = net.roadAnchors[i];
    for (let step = 0; step <= 3; step++) {
      const cx = a.tx + a.dirX * step;
      const cy = a.ty + a.dirY * step;
      for (let perp = -1; perp <= 1; perp++) {
        const tx = cx + (a.dirY !== 0 ? perp : 0);
        const ty = cy + (a.dirX !== 0 ? perp : 0);
        clearAndStamp(tx, ty, step === 0);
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
  lowFx: boolean,
  season?: Season
): void {
  const pad = 160;
  const minX = camX - pad;
  const maxX = camX + viewW + pad;
  const minY = camY - pad;
  const maxY = camY + viewH + pad;
  const isWinter = season === 'Winter';

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < net.segments.length; i++) {
    const seg = net.segments[i];
    if (seg.status === 'intact') continue;
    const mx = Math.floor((seg.midTx + 0.5) * TILE_SIZE);
    const my = Math.floor((seg.midTy + 0.5) * TILE_SIZE);
    if (mx < minX || mx > maxX || my < minY || my > maxY) continue;

    if (seg.status === 'buried') {
      if (isWinter) {
        // Snow drift mound blocking road segment during Winter
        ctx.fillStyle = '#bdcedd';
        ctx.beginPath();
        ctx.ellipse(mx, my + 2, 18, 10.5, -0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#eef5fb';
        ctx.beginPath();
        ctx.ellipse(mx - 3, my - 1, 11.5, 5.8, 0.16, 0, Math.PI * 2);
        ctx.fill();
      } else {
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
      }
    } else {
      // Cracks / potholes on damaged solid dirt road
      ctx.strokeStyle = isWinter ? 'rgba(54, 66, 78, 0.78)' : 'rgba(58, 36, 22, 0.78)';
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
    ctx.fillStyle = seg.status === 'buried' ? (isWinter ? '#93c5fd' : '#d97706') : '#facc15';
    ctx.globalAlpha = pulse;
    ctx.fillRect(mx - bw / 2 + 1, my - 19, Math.max(2, (bw - 2) * seg.repairProgress), bh - 2);
    ctx.globalAlpha = 1;
    // Small warning label
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3d4';
    ctx.fillText(seg.status === 'buried' ? (isWinter ? 'Salju' : 'Tertutup') : 'Rusak', mx, my - 23);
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

/**
 * Renders destroyed caravan wreckage debris (puing-puing) on the road:
 * dark scorch/skid patch, broken spoked wheel, splintered planks, overturned crates & sacks,
 * torn canvas tarp, subtle rising smoke wisps (when !lowFx), and a cleanup progress bar.
 */
export function renderCaravanDebris(
  ctx: CanvasRenderingContext2D,
  net: RoadNetworkState,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  animTime: number,
  lowFx: boolean
): void {
  const list = net.caravanDebris;
  if (!list || list.length === 0) return;

  for (let i = 0; i < list.length; i++) {
    const d = list[i];
    if (d.x < camX - 56 || d.x > camX + viewW + 56 || d.y < camY - 56 || d.y > camY + viewH + 56) continue;
    const x = Math.floor(d.x);
    const y = Math.floor(d.y);
    const flip = d.facing === 'left' ? -1 : 1;
    const fade = Math.max(0.28, 1 - d.progress * 0.65);

    ctx.save();
    ctx.globalAlpha = fade;

    // Dark dirt skid / scorch mark on the road
    ctx.fillStyle = 'rgba(28, 18, 12, 0.42)';
    ctx.fillRect(x - 18, y + 1, 36, 9);
    ctx.fillStyle = 'rgba(42, 26, 16, 0.32)';
    ctx.fillRect(x - 14, y - 3, 28, 12);

    // Torn cream canvas canopy draped over the wreck
    if (d.progress < 0.72) {
      ctx.fillStyle = '#241612';
      ctx.fillRect(x - 10 * flip - 6, y - 7, 15, 8);
      ctx.fillStyle = '#d9cbb0';
      ctx.fillRect(x - 10 * flip - 5, y - 6, 13, 6);
      ctx.fillStyle = '#b49a74';
      ctx.fillRect(x - 10 * flip - 5, y - 2, 13, 2);
      ctx.fillStyle = '#6c5338';
      ctx.fillRect(x - 10 * flip - 1, y - 5, 2, 2);
    }

    // Splintered wagon planks scattered across the road
    ctx.fillStyle = '#241612';
    ctx.fillRect(x - 15, y + 1, 13, 4);
    ctx.fillStyle = '#7b502a';
    ctx.fillRect(x - 14, y + 2, 11, 2);
    if (d.progress < 0.85) {
      ctx.fillStyle = '#241612';
      ctx.fillRect(x + 2, y - 2, 14, 4);
      ctx.fillStyle = '#6a4222';
      ctx.fillRect(x + 3, y - 1, 12, 2);
    }
    ctx.fillStyle = '#9c6c3e';
    ctx.fillRect(x - 3, y + 4, 8, 2);
    ctx.fillRect(x - 12, y - 2, 4, 2);

    // Overturned wooden crate & spilled cargo sack
    if (d.progress < 0.55) {
      ctx.fillStyle = '#241612';
      ctx.fillRect(x + 5 * flip - 4, y - 8, 9, 8);
      ctx.fillStyle = '#8b5c34';
      ctx.fillRect(x + 5 * flip - 3, y - 7, 7, 6);
      ctx.fillStyle = '#4e3119';
      ctx.fillRect(x + 5 * flip - 3, y - 4, 7, 1);
      // Spilled burlap sack
      ctx.fillStyle = '#241612';
      ctx.fillRect(x - 4, y - 1, 7, 6);
      ctx.fillStyle = '#c4a672';
      ctx.fillRect(x - 3, y, 5, 4);
      ctx.fillStyle = '#8a6d43';
      ctx.fillRect(x - 2, y + 1, 3, 1);
    }

    // Broken spoked wooden wheel resting tilted on the ground
    const wx = x + 10 * flip;
    const wy = y + 3;
    ctx.fillStyle = '#241612';
    ctx.fillRect(wx - 5, wy - 3, 10, 6);
    ctx.fillStyle = '#6b4322';
    ctx.fillRect(wx - 4, wy - 2, 8, 4);
    ctx.fillStyle = '#b98d52';
    ctx.fillRect(wx - 3, wy, 6, 1);
    ctx.fillRect(wx, wy - 2, 1, 4);
    ctx.fillStyle = '#332d29';
    ctx.fillRect(wx - 1, wy - 1, 2, 2);

    // Subtle rising smoke wisps from freshly smashed wreck (gated behind !lowFx)
    if (!lowFx && d.progress < 0.65) {
      const smokeBase = (animTime * 0.9 + (i * 1.7)) % 2.4;
      for (let s = 0; s < 2; s++) {
        const phase = (smokeBase + s * 1.2) % 2.4;
        const t = phase / 2.4;
        const sy = y - 6 - t * 22;
        const sx = x + Math.sin(animTime * 2.2 + s * 2 + i) * (2 + t * 4);
        ctx.fillStyle = `rgba(110, 106, 102, ${((1 - t) * 0.34).toFixed(2)})`;
        ctx.fillRect(Math.floor(sx) - 2, Math.floor(sy) - 2, 4 + Math.floor(t * 3), 3 + Math.floor(t * 2));
      }
    }

    ctx.restore();

    // Cleanup progress bar when an imperial worker is sweeping the wreck
    if (d.progress > 0.01) {
      const bw = 26;
      const bx = x - Math.floor(bw / 2);
      const by = y - 16;
      ctx.fillStyle = '#1b1410';
      ctx.fillRect(bx, by, bw, 4);
      ctx.fillStyle = '#f2c14e';
      ctx.fillRect(bx + 1, by + 1, Math.max(1, Math.round((bw - 2) * d.progress)), 2);
    }
  }
}
