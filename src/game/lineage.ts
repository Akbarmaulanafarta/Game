import { TILE_SIZE } from './constants';
import {
  CemeteryState,
  CivilizationState,
  FamilyLineage,
  FamilyState,
  FuneralEventState,
  GraveKind,
  GraveRecord,
  LineageEdge,
  LineageNode,
  TileType,
  VillageState,
  Villager,
  WorldData,
} from './types';
import { ensureFixedEntityId, ensureFixedEntityName, getCleanEntityName } from './npcIdentity';

export const CHILD_BABY_DAYS = 1;
export const CHILD_CHILD_DAYS = 2;
export const CHILD_ADULT_DAYS = 3;
export const CHILD_MARRIAGE_DAYS = 7;
export const CHILD_ELDER_DAYS = 9;
export const CHILD_DEATH_DAYS = 10;
export const VILLAGER_ELDER_DAYS = 10;
export const VILLAGER_DEATH_DAYS = 11;
export const SPOUSE_SLAVE_DEATH_DAYS = 20;
export const MAX_FAMILY_CHILDREN = 10;
export const MAX_CEMETERY_GRAVES = 28;

const MERCHANT_SUBROLES = [
  'Pedagang Rempah',
  'Pedagang Kain',
  'Pedagang Permata',
  'Pedagang Hasil Bumi',
];

const SPOUSE_PARTNER_NAMES = [
  'Alya',
  'Bima',
  'Celine',
  'Daren',
  'Elisa',
  'Farhan',
  'Gita',
  'Hendra',
  'Intan',
  'Jovan',
];

export function pickChildMerchantRole(seedStr: string): string {
  let h = 0;
  for (let i = 0; i < seedStr.length; i++) h = (h * 31 + seedStr.charCodeAt(i)) | 0;
  return MERCHANT_SUBROLES[Math.abs(h) % MERCHANT_SUBROLES.length];
}

export function pickPartnerName(index: number): string {
  return SPOUSE_PARTNER_NAMES[Math.abs(index) % SPOUSE_PARTNER_NAMES.length];
}

function isRoadLikeTile(tile: TileType): boolean {
  return (
    tile === TileType.DIRT ||
    tile === TileType.BRIDGE ||
    tile === TileType.STONE_FLOOR ||
    tile === TileType.RUINS_FLOOR
  );
}

function isTileSuitableForCemetery(world: WorldData, tx: number, ty: number): boolean {
  if (tx < 4 || ty < 4 || tx >= world.width - 6 || ty >= world.height - 6) return false;
  const tile = world.tiles[ty * world.width + tx];
  if (
    tile === TileType.WATER ||
    tile === TileType.DEEP_WATER ||
    tile === TileType.LAVA ||
    tile === TileType.MOUNTAIN ||
    tile === TileType.TILLED_SOIL ||
    tile === TileType.WATERED_SOIL ||
    isRoadLikeTile(tile)
  ) {
    return false;
  }
  return true;
}

/**
 * Checks that the entire cemetery (fence, entrance, graves) is on valid terrain
 * AND keeps a clean `roadBuffer`-tile margin away from EVERY road/path tile.
 */
function isCemeteryAreaClear(
  world: WorldData,
  village: VillageState,
  cx: number,
  cy: number,
  width: number,
  height: number,
  roadBuffer: number
): boolean {
  const hw = Math.floor(width / 2);
  const hh = Math.floor(height / 2);
  // Check cemetery interior + 1-tile fence rim for terrain suitability
  for (let dy = -hh - 1; dy <= hh + 1; dy++) {
    for (let dx = -hw - 1; dx <= hw + 1; dx++) {
      if (!isTileSuitableForCemetery(world, cx + dx, cy + dy)) {
        return false;
      }
    }
  }
  // Check extended safety buffer strictly against roads/paths
  if (roadBuffer > 1) {
    for (let dy = -hh - roadBuffer; dy <= hh + roadBuffer; dy++) {
      for (let dx = -hw - roadBuffer; dx <= hw + roadBuffer; dx++) {
        const tx = cx + dx;
        const ty = cy + dy;
        if (tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) return false;
        if (isRoadLikeTile(world.tiles[ty * world.width + tx])) return false;
      }
    }
  }
  // Keep distance from village buildings and farmer gardens
  for (const b of village.buildings) {
    if (Math.hypot(b.tx - cx, b.ty - cy) < 7) return false;
  }
  if (Array.isArray(village.farmerGardens)) {
    for (const fg of village.farmerGardens) {
      if (Math.hypot(fg.tx + fg.width * 0.5 - cx, fg.ty + fg.height * 0.5 - cy) < 6) {
        return false;
      }
    }
  }
  return true;
}

function findClearCemeteryCenter(
  village: VillageState,
  world: WorldData,
  width: number,
  height: number
): { tx: number; ty: number } {
  const preferred = [
    { ox: 15, oy: 7 },
    { ox: -15, oy: 7 },
    { ox: 15, oy: -9 },
    { ox: -15, oy: -9 },
    { ox: 19, oy: 0 },
    { ox: -19, oy: 0 },
    { ox: 0, oy: 16 },
    { ox: 0, oy: -16 },
    { ox: 12, oy: 12 },
    { ox: -12, oy: 12 },
  ];

  // Try strict 2-tile road buffer first, then relax to 1-tile rim only if map is crowded
  for (const roadBuffer of [2, 1]) {
    for (const c of preferred) {
      const cx = village.centerTx + c.ox;
      const cy = village.centerTy + c.oy;
      if (isCemeteryAreaClear(world, village, cx, cy, width, height, roadBuffer)) {
        return { tx: cx, ty: cy };
      }
    }
    for (let r = 11; r <= 44; r += 3) {
      for (let a = 0; a < 16; a++) {
        const ang = (a / 16) * Math.PI * 2;
        const cx = Math.round(village.centerTx + Math.cos(ang) * r);
        const cy = Math.round(village.centerTy + Math.sin(ang) * r);
        if (isCemeteryAreaClear(world, village, cx, cy, width, height, roadBuffer)) {
          return { tx: cx, ty: cy };
        }
      }
    }
  }

  return {
    tx: Math.max(8, Math.min(world.width - 10, village.centerTx + 15)),
    ty: Math.max(8, Math.min(world.height - 10, village.centerTy + 7)),
  };
}

/**
 * Ensures the village has a dedicated Cemetery plot slightly outside the main settlement,
 * strictly clear of all road/path tiles (min 1–2 tile buffer). Auto-relocates legacy saves
 * whose cemetery overlaps a road while shifting all existing graves intact.
 */
export function ensureVillageCemetery(village: VillageState, world: WorldData): CemeteryState {
  if (
    village.cemetery &&
    typeof village.cemetery.centerTx === 'number' &&
    typeof village.cemetery.centerTy === 'number' &&
    Array.isArray(village.cemetery.graves)
  ) {
    const cem = village.cemetery;
    const width = cem.width || 7;
    const height = cem.height || 5;
    cem.width = width;
    cem.height = height;

    // Validate existing/saved cemetery against roads (with 2-tile safety margin)
    const hw = Math.floor(width / 2);
    const hh = Math.floor(height / 2);
    let hitsRoadOrHazard = false;
    for (let dy = -hh - 2; dy <= hh + 2 && !hitsRoadOrHazard; dy++) {
      for (let dx = -hw - 2; dx <= hw + 2; dx++) {
        const tx = cem.centerTx + dx;
        const ty = cem.centerTy + dy;
        if (tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) {
          hitsRoadOrHazard = true;
          break;
        }
        const tile = world.tiles[ty * world.width + tx];
        const insideRim = Math.abs(dx) <= hw + 1 && Math.abs(dy) <= hh + 1;
        if (isRoadLikeTile(tile) || (insideRim && !isTileSuitableForCemetery(world, tx, ty))) {
          hitsRoadOrHazard = true;
          break;
        }
      }
    }

    if (hitsRoadOrHazard) {
      const next = findClearCemeteryCenter(village, world, width, height);
      const dtx = next.tx - cem.centerTx;
      const dty = next.ty - cem.centerTy;
      if (dtx !== 0 || dty !== 0) {
        cem.centerTx = next.tx;
        cem.centerTy = next.ty;
        for (const g of cem.graves) {
          g.tx += dtx;
          g.ty += dty;
        }
      }
    }

    // Ensure grave pixel coordinates remain synced with tile coordinates
    for (const g of cem.graves) {
      g.x = (g.tx + 0.5) * TILE_SIZE;
      g.y = (g.ty + 0.5) * TILE_SIZE;
    }
    return cem;
  }

  const width = 7;
  const height = 5;
  const chosen = findClearCemeteryCenter(village, world, width, height);

  const cemetery: CemeteryState = {
    centerTx: chosen.tx,
    centerTy: chosen.ty,
    width,
    height,
    graves: [],
  };
  village.cemetery = cemetery;
  return cemetery;
}

export function addGraveToCemetery(
  village: VillageState,
  world: WorldData,
  opts: {
    id?: string;
    name: string;
    kind: GraveKind;
    roleLabel: string;
    deathDay: number;
    cause: string;
    hasStatue?: boolean;
    isPlayerWife?: boolean;
    isHero?: boolean;
    isHeroChild?: boolean;
  }
): GraveRecord {
  const cem = ensureVillageCemetery(village, world);
  if (opts.id) {
    const existingById = cem.graves.find((g) => g.id === opts.id);
    if (existingById) return existingById;
  }
  const existingSame = cem.graves.find(
    (g) =>
      g.name.toLowerCase() === opts.name.toLowerCase() &&
      g.deathDay === opts.deathDay &&
      g.kind === opts.kind
  );
  if (existingSame) return existingSame;
  const startTx = cem.centerTx - Math.floor(cem.width / 2);
  const startTy = cem.centerTy - Math.floor(cem.height / 2);

  // Pick next unoccupied tile inside cemetery grid
  let tx = cem.centerTx;
  let ty = cem.centerTy;
  let found = false;
  for (let row = 0; row < cem.height && !found; row++) {
    for (let col = 0; col < cem.width && !found; col++) {
      // Leave middle walkway open for spouse/hero aesthetics on row 2
      if (row === 2 && col === 3) continue;
      const candTx = startTx + col;
      const candTy = startTy + row;
      if (!cem.graves.some((g) => g.tx === candTx && g.ty === candTy)) {
        tx = candTx;
        ty = candTy;
        found = true;
      }
    }
  }

  // Hero & Spouse graves are always placed prominently at top/center row if available
  if (opts.kind === 'hero' || opts.kind === 'spouse') {
    const honorCol = opts.kind === 'hero' ? 3 : 2;
    const honorTx = startTx + honorCol + (cem.graves.filter((g) => g.kind === opts.kind).length % 3);
    const honorTy = startTy;
    if (!cem.graves.some((g) => g.tx === honorTx && g.ty === honorTy)) {
      tx = honorTx;
      ty = honorTy;
    }
  }

  if (cem.graves.length >= MAX_CEMETERY_GRAVES) {
    // Replace oldest non-hero, non-spouse grave so monument graves are never lost
    const rmIdx = cem.graves.findIndex((g) => g.kind !== 'hero' && g.kind !== 'spouse');
    if (rmIdx !== -1) cem.graves.splice(rmIdx, 1);
  }

  const isHeroFlag = Boolean(opts.isHero || opts.hasStatue || opts.kind === 'hero' || opts.isHeroChild);
  const record: GraveRecord = {
    id: opts.id ?? `grave_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    name: opts.name,
    kind: opts.kind,
    roleLabel: opts.roleLabel,
    tx,
    ty,
    x: (tx + 0.5) * TILE_SIZE,
    y: (ty + 0.5) * TILE_SIZE,
    deathDay: opts.deathDay,
    cause: opts.cause,
    hasStatue: Boolean(opts.hasStatue || opts.kind === 'hero' || opts.isHeroChild),
    isPlayerWife: Boolean(opts.isPlayerWife || opts.kind === 'spouse'),
    isHero: isHeroFlag,
    isHeroChild: Boolean(opts.isHeroChild),
  };
  cem.graves.unshift(record);
  return record;
}

/**
 * Determines whether a grave should show an overhead name label.
 * ONLY Player Wife, Hero (including NPC Hero), and Hero Child graves display names.
 * Ordinary villager/slave graves remain visible physically without floating name text.
 */
export function shouldShowGraveLabel(g: GraveRecord): boolean {
  if (g.isPlayerWife || g.isHero || g.isHeroChild) return true;
  if (g.kind === 'spouse' || g.kind === 'hero' || g.hasStatue) return true;
  const roleLow = (g.roleLabel ?? '').toLowerCase();
  if (roleLow.includes('pahlawan') || roleLow.includes('pasangan') || roleLow.includes('istri')) return true;
  return false;
}

/**
 * Safely reconciles deceased children, spouses, and past Hero NPCs from legacy saves
 * so every death has a real physical grave in Makam Elaria without creating duplicates.
 */
export function reconcileMissingGraves(
  village: VillageState,
  world: WorldData,
  family: FamilyState,
  civ: CivilizationState,
  currentDay: number
): number {
  const cem = ensureVillageCemetery(village, world);
  let created = 0;

  // 1. Deceased player children & descendants
  if (Array.isArray(family.children)) {
    for (const c of family.children) {
      if (c.alive !== false && !c.deathRecorded) continue;
      const isHero = Boolean(
        c.isHeroPotential ||
          c.heroAwakened ||
          c.adultRole === 'true_hero' ||
          c.adultRole === 'ordinary_hero' ||
          c.villageRecognizedHero
      );
      const detId = `grave_child_${c.id}`;
      const existing = cem.graves.find(
        (g) => g.id === detId || (c.graveId && g.id === c.graveId) || (g.name.toLowerCase() === c.name.toLowerCase() && g.deathDay === (c.deathDay ?? currentDay))
      );
      if (existing) {
        c.graveId = existing.id;
        c.deathRecorded = true;
        existing.name = c.name;
        if (isHero) {
          existing.kind = 'hero';
          existing.hasStatue = true;
          existing.isHero = true;
          existing.isHeroChild = true;
        }
        continue;
      }
      const g = addGraveToCemetery(village, world, {
        id: detId,
        name: c.name,
        kind: isHero ? 'hero' : 'villager',
        roleLabel: c.professionLabel ?? (isHero ? 'Pahlawan Desa' : 'Villager Elaria'),
        deathDay: c.deathDay ?? Math.max(1, currentDay),
        cause: c.deathCause ?? 'Wafat dengan damai',
        hasStatue: isHero,
        isHero,
        isHeroChild: isHero,
      });
      c.graveId = g.id;
      c.deathRecorded = true;
      created++;
    }
  }

  // 2. Deceased lineage nodes (e.g. spouses from older saves)
  if (family.lineage && Array.isArray(family.lineage.nodes)) {
    for (const n of family.lineage.nodes) {
      if (n.alive || n.role === 'player') continue;
      const isHero = Boolean(n.isHero || n.role === 'hero');
      const isWife = n.role === 'spouse';
      const kind: GraveKind = isHero ? 'hero' : isWife ? 'spouse' : 'villager';
      const existing = cem.graves.find(
        (g) => g.name.toLowerCase() === n.name.toLowerCase()
      );
      if (existing) {
        if (isWife) existing.isPlayerWife = true;
        if (isHero) {
          existing.kind = 'hero';
          existing.hasStatue = true;
          existing.isHero = true;
        }
        continue;
      }
      addGraveToCemetery(village, world, {
        id: `grave_legacy_${n.id}`,
        name: n.name,
        kind,
        roleLabel: n.profession || (isHero ? 'Pahlawan Elaria' : isWife ? 'Pasangan' : 'Warga'),
        deathDay: n.deathDay ?? Math.max(1, currentDay),
        cause: n.deathCause ?? 'Wafat dengan damai',
        hasStatue: isHero,
        isPlayerWife: isWife,
        isHero,
      });
      created++;
    }
  }

  // 3. Last mourned NPC Hero from older saves if missing a grave
  const mourningName = civ.npcHero?.lastMourningName;
  if (mourningName && !cem.graves.some((g) => g.name.toLowerCase() === mourningName.toLowerCase())) {
    addGraveToCemetery(village, world, {
      id: `grave_hero_legacy_${mourningName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      name: mourningName,
      kind: 'hero',
      roleLabel: 'Pahlawan Elaria',
      deathDay: Math.max(1, currentDay),
      cause: 'Mengakhiri masa baktinya dengan terhormat',
      hasStatue: true,
      isHero: true,
    });
    created++;
  }

  // Ensure every grave has valid pixel coordinates & legacy category flags synced
  for (const g of cem.graves) {
    g.x = (g.tx + 0.5) * TILE_SIZE;
    g.y = (g.ty + 0.5) * TILE_SIZE;
    const rLow = (g.roleLabel ?? '').toLowerCase();
    if (g.isPlayerWife === undefined && (g.kind === 'spouse' || rLow.includes('pasangan') || rLow.includes('istri'))) {
      g.isPlayerWife = true;
    }
    if (g.isHero === undefined && (g.kind === 'hero' || g.hasStatue || rLow.includes('pahlawan'))) {
      g.isHero = true;
    }
  }

  return created;
}

export function upsertLineageNode(lineage: FamilyLineage, node: LineageNode): void {
  const idx = lineage.nodes.findIndex((n) => n.id === node.id);
  if (idx === -1) {
    lineage.nodes.push(node);
  } else {
    const prev = lineage.nodes[idx];
    lineage.nodes[idx] = {
      ...prev,
      ...node,
      parentIds: Array.from(new Set([...prev.parentIds, ...node.parentIds])),
      spouseIds: Array.from(new Set([...prev.spouseIds, ...node.spouseIds])),
    };
  }
}

export function addLineageEdge(
  lineage: FamilyLineage,
  fromId: string,
  toId: string,
  kind: LineageEdge['kind']
): void {
  const exists = lineage.edges.some(
    (e) =>
      e.kind === kind &&
      ((e.fromId === fromId && e.toId === toId) ||
        (kind === 'spouse' && e.fromId === toId && e.toId === fromId))
  );
  if (!exists) {
    lineage.edges.push({ fromId, toId, kind });
  }
}

/**
 * Safely migrates and synchronizes the Family Tree / Lineage Table for both new & legacy saves.
 */
export function ensureFamilyLineage(
  family: FamilyState,
  villagers: Villager[],
  day: number,
  playerName = 'Kamu'
): FamilyLineage {
  if (!family.lineage || !Array.isArray(family.lineage.nodes) || !Array.isArray(family.lineage.edges)) {
    family.lineage = { nodes: [], edges: [] };
  }
  const lin = family.lineage;

  // Root node: player
  upsertLineageNode(lin, {
    id: 'player',
    name: playerName,
    role: 'player',
    profession: 'Pemimpin Keluarga',
    generation: 0,
    alive: true,
    parentIds: [],
    spouseIds: [],
  });

  // Sync current spouses
  const spouseIds =
    Array.isArray(family.spouseIds) && family.spouseIds.length > 0
      ? family.spouseIds
      : family.spouseId
        ? [family.spouseId]
        : [];
  for (const sid of spouseIds) {
    const sp = villagers.find((v) => v.id === sid);
    if (!sp) continue;
    upsertLineageNode(lin, {
      id: sp.id,
      name: sp.name,
      role: 'spouse',
      profession: sp.enslavedByPlayer ? `Pasangan (${sp.profession}, Budak)` : `Pasangan (${sp.profession})`,
      generation: 0,
      alive: true,
      isSlave: Boolean(sp.enslavedByPlayer),
      parentIds: [],
      spouseIds: ['player'],
    });
    const pNode = lin.nodes.find((n) => n.id === 'player');
    if (pNode && !pNode.spouseIds.includes(sp.id)) pNode.spouseIds.push(sp.id);
    addLineageEdge(lin, 'player', sp.id, 'spouse');
  }

  // Sync all children & descendants
  for (let ci = 0; ci < family.children.length; ci++) {
    const c = family.children[ci];
    c.id = ensureFixedEntityId(c.id, 'child', `child_${c.birthDay ?? day}_${ci}`);
    c.name = ensureFixedEntityName(c.name, c.id, 'child');
    const gen = c.generation ?? 1;
    const isAlive = c.alive !== false;
    const roleLabel = c.heroAwakened
      ? `Pahlawan Sejati (${c.heroTitle ?? 'Cahaya'})`
      : c.professionLabel
        ? `${c.professionLabel}${c.villageRecognizedHero ? ' (Diakui Desa)' : ''}`
        : c.adultRole === 'ordinary_hero'
          ? 'Pahlawan Desa (Diakui Desa)'
          : c.adultRole === 'merchant'
            ? 'Pedagang'
            : c.adultRole === 'villager'
              ? 'Villager Elaria'
              : c.isHeroPotential
                ? 'Bakat Pahlawan'
                : c.stage === 'elder'
                  ? 'Lansia'
                  : c.stage === 'adult'
                    ? 'Dewasa'
                    : `Anak (${c.stage})`;

    upsertLineageNode(lin, {
      id: c.id,
      name: c.name,
      role: c.isHeroPotential || c.adultRole === 'ordinary_hero' || c.heroAwakened
        ? 'hero'
        : gen === 1
          ? 'child'
          : gen === 2
            ? 'grandchild'
            : 'descendant',
      profession: roleLabel,
      generation: gen,
      alive: isAlive,
      birthDay: c.birthDay ?? Math.max(1, day - c.ageDays),
      deathDay: c.deathDay,
      deathCause: c.deathCause,
      isHero: Boolean(c.isHeroPotential || c.adultRole === 'ordinary_hero' || c.heroAwakened),
      isSlave: Boolean(c.parentIsSlave),
      parentIds: c.parentIds ?? ['player'],
      spouseIds: c.married && c.spouseName ? [`spouse_of_${c.id}`] : [],
    });

    for (const pid of c.parentIds ?? ['player']) {
      addLineageEdge(lin, pid, c.id, 'parent_child');
    }

    if (c.married && c.spouseName) {
      const spNodeId = `spouse_of_${c.id}`;
      upsertLineageNode(lin, {
        id: spNodeId,
        name: c.spouseName,
        role: 'spouse',
        profession: `Menantu (Pasangan ${c.name})`,
        generation: gen,
        alive: true,
        parentIds: [],
        spouseIds: [c.id],
      });
      addLineageEdge(lin, c.id, spNodeId, 'spouse');
    }
  }

  return lin;
}

export function drawVillageCemeteryGround(
  ctx: CanvasRenderingContext2D,
  cemetery: CemeteryState,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  playerX: number,
  playerY: number
): void {
  const startX = (cemetery.centerTx - Math.floor(cemetery.width / 2)) * TILE_SIZE;
  const startY = (cemetery.centerTy - Math.floor(cemetery.height / 2)) * TILE_SIZE;
  const wPx = cemetery.width * TILE_SIZE;
  const hPx = cemetery.height * TILE_SIZE;

  if (startX + wPx < camX - 64 || startX > camX + viewW + 64 || startY + hPx < camY - 80 || startY > camY + viewH + 64) {
    return;
  }

  const rx = Math.round(startX);
  const ry = Math.round(startY);

  // Soft mossy cemetery ground & stone perimeter border
  ctx.save();
  ctx.fillStyle = 'rgba(64, 84, 60, 0.56)';
  ctx.fillRect(rx - 4, ry - 4, wPx + 8, hPx + 8);
  ctx.strokeStyle = 'rgba(130, 138, 128, 0.85)';
  ctx.lineWidth = 2;
  ctx.strokeRect(rx - 4, ry - 4, wPx + 8, hPx + 8);

  // Subtle low wooden/stone fence posts along edges
  ctx.fillStyle = '#737980';
  for (let fx = rx + 20; fx < rx + wPx - 12; fx += 24) {
    ctx.fillRect(fx, ry - 6, 3, 5);
    if (Math.abs(fx - (rx + wPx / 2)) > 20) {
      ctx.fillRect(fx, ry + hPx + 1, 3, 5);
    }
  }

  // Central stone walkway
  ctx.fillStyle = 'rgba(182, 177, 162, 0.45)';
  ctx.fillRect(Math.round(rx + wPx * 0.42), ry, Math.round(wPx * 0.16), hPx);

  // Corner stone pillars
  const pillars = [
    [rx - 6, ry - 8],
    [rx + wPx - 2, ry - 8],
    [rx - 6, ry + hPx - 2],
    [rx + wPx - 2, ry + hPx - 2],
  ];
  for (const [px, py] of pillars) {
    ctx.fillStyle = '#686c72';
    ctx.fillRect(px, py, 8, 10);
    ctx.fillStyle = '#a0a6ad';
    ctx.fillRect(px + 1, py, 6, 3);
  }

  // Cemetery sign near entrance when player approaches
  if (Math.hypot(cemetery.centerTx * TILE_SIZE - playerX, cemetery.centerTy * TILE_SIZE - playerY) < 280) {
    ctx.font = 'bold 8px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(24, 24, 30, 0.84)';
    ctx.fillRect(Math.round(rx + wPx / 2 - 44), ry - 20, 88, 13);
    ctx.fillStyle = '#e4e8ec';
    ctx.fillText('MAKAM ELARIA', rx + wPx / 2, ry - 11);
  }
  ctx.restore();
}

export function drawGraveSprite(
  ctx: CanvasRenderingContext2D,
  g: GraveRecord,
  playerX: number,
  playerY: number,
  animTime: number
): void {
  const gx = Math.round(g.x);
  const gy = Math.round(g.y);
  const isHero = g.kind === 'hero' || Boolean(g.hasStatue);

  ctx.save();
  // Ground mound
  ctx.fillStyle = isHero ? '#575b66' : g.kind === 'spouse' ? '#516350' : '#4a4238';
  ctx.beginPath();
  ctx.ellipse(gx, gy + 5, isHero ? 11 : 8, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isHero) {
    // Soft warm memorial aura
    const pulse = 0.16 + 0.08 * Math.sin(animTime * 2.2 + g.tx);
    ctx.fillStyle = `rgba(255, 224, 132, ${pulse})`;
    ctx.beginPath();
    ctx.arc(gx, gy - 6, 15, 0, Math.PI * 2);
    ctx.fill();

    // Stone grave edging
    ctx.fillStyle = '#9aa1aa';
    ctx.fillRect(gx - 9, gy + 1, 18, 6);
    ctx.fillStyle = '#5c6659';
    ctx.fillRect(gx - 7, gy + 2, 14, 4);

    // Compact headstone + MINI BUST STATUE (head & shoulders only, clearly smaller than full body!)
    ctx.fillStyle = '#cbd2da';
    ctx.fillRect(gx - 6, gy - 8, 12, 10);
    ctx.fillStyle = '#e4e9ee';
    ctx.fillRect(gx - 5, gy - 9, 10, 2);

    // Mini pedestal (4px) + sculpted bust shoulders & head (~8px total above headstone)
    ctx.fillStyle = '#bfc6ce';
    ctx.fillRect(gx - 3, gy - 12, 6, 3);
    ctx.fillStyle = '#dce2e8';
    ctx.fillRect(gx - 3.5, gy - 15, 7, 3.5);
    ctx.fillStyle = '#f5d061';
    ctx.fillRect(gx - 4, gy - 14.5, 8, 1.5); // subtle gold shoulder trim
    ctx.fillStyle = '#eef2f5';
    ctx.beginPath();
    ctx.arc(gx, gy - 17.5, 2.6, 0, Math.PI * 2); // tiny sculpted head
    ctx.fill();
    // Tiny sword emblem etched on stone front
    ctx.fillStyle = '#f5d061';
    ctx.fillRect(gx - 0.5, gy - 6, 1, 5);
    ctx.fillRect(gx - 2, gy - 4, 4, 1);

    // Memorial flower bed around the Hero grave (multi-color blossoms + green stems)
    const flowers = [
      { dx: -9, dy: 4, col: '#f43f5e' },
      { dx: -7, dy: 6, col: '#fde047' },
      { dx: -10, dy: 1, col: '#f8fafc' },
      { dx: 8, dy: 4, col: '#c084fc' },
      { dx: 6, dy: 6, col: '#fb7185' },
      { dx: 9, dy: 1, col: '#facc15' },
    ];
    for (const fl of flowers) {
      ctx.fillStyle = '#2d6a36';
      ctx.fillRect(gx + fl.dx, gy + fl.dy, 2, 2);
      ctx.fillStyle = fl.col;
      ctx.fillRect(gx + fl.dx, gy + fl.dy - 1, 2, 2);
    }

    // Tiny memorial candles at front corners
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(gx - 5, gy + 5, 1.5, 2.5);
    ctx.fillRect(gx + 3.5, gy + 5, 1.5, 2.5);
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(gx - 5, gy + 4, 1.5, 1);
    ctx.fillRect(gx + 3.5, gy + 4, 1.5, 1);
  } else if (g.kind === 'spouse') {
    // Spouse flower-adorned white headstone
    ctx.fillStyle = '#ebeef0';
    ctx.fillRect(gx - 5, gy - 11, 10, 13);
    ctx.beginPath();
    ctx.arc(gx, gy - 11, 5, Math.PI, 0);
    ctx.fill();
    // Rose wreath + side blossoms
    ctx.fillStyle = '#2f6e3a';
    ctx.fillRect(gx - 7, gy + 3, 2, 2);
    ctx.fillRect(gx + 5, gy + 3, 2, 2);
    ctx.fillStyle = '#f0719a';
    ctx.fillRect(gx - 3, gy - 5, 2, 2);
    ctx.fillRect(gx + 1, gy - 4, 2, 2);
    ctx.fillRect(gx - 7, gy + 2, 2, 2);
    ctx.fillStyle = '#ffccd5';
    ctx.fillRect(gx - 1, gy - 7, 2, 2);
    ctx.fillRect(gx + 5, gy + 2, 2, 2);
  } else {
    // Plain villager/slave weathered headstone
    ctx.fillStyle = g.kind === 'slave' ? '#7d7a85' : '#969ba1';
    ctx.fillRect(gx - 4, gy - 10, 8, 12);
    ctx.beginPath();
    ctx.arc(gx, gy - 10, 4, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#5c6066';
    ctx.fillRect(gx - 2, gy - 7, 4, 1);
    ctx.fillRect(gx - 1, gy - 5, 2, 1);
  }

  if (shouldShowGraveLabel(g) && (g.x - playerX) * (g.x - playerX) + (g.y - playerY) * (g.y - playerY) < 92 * 92) {
    ctx.font = 'bold 6.5px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    const label = getCleanEntityName(g.name, 'Makam');
    const tagY = gy - (isHero ? 26 : 20);
    const boxW = Math.max(46, label.length * 5.2 + (isHero ? 14 : 8));
    ctx.fillStyle = 'rgba(20, 20, 26, 0.86)';
    ctx.fillRect(Math.round(gx - boxW / 2), tagY - 7, Math.round(boxW), 10);
    if (isHero) {
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(Math.round(gx - boxW / 2) + 3, tagY - 4, 3, 3);
    }
    ctx.fillStyle = isHero ? '#ffe066' : '#ffc2d4';
    ctx.fillText(label, gx, tagY);
  }
  ctx.restore();
}

export function drawVillageCemetery(
  ctx: CanvasRenderingContext2D,
  cemetery: CemeteryState,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  playerX: number,
  playerY: number,
  animTime: number
): void {
  drawVillageCemeteryGround(ctx, cemetery, camX, camY, viewW, viewH, playerX, playerY);
  const sorted = [...cemetery.graves].sort((a, b) => a.y - b.y);
  for (const g of sorted) {
    drawGraveSprite(ctx, g, playerX, playerY, animTime);
  }
}

export function drawFuneralWeepingOverlay(
  ctx: CanvasRenderingContext2D,
  funeral: FuneralEventState,
  _camX: number,
  _camY: number,
  animTime: number
): void {
  if (!funeral.active) return;
  const rx = Math.round(funeral.x);
  const ry = Math.round(funeral.y);
  const fade = Math.min(1, funeral.timer / 2.2);

  ctx.save();
  // Soft solemn glow
  const isHero = funeral.kind === 'hero';
  ctx.fillStyle = isHero
    ? `rgba(255, 226, 140, ${0.18 * fade})`
    : `rgba(170, 200, 240, ${0.16 * fade})`;
  ctx.beginPath();
  ctx.arc(rx, ry - 12, 46 + Math.sin(animTime * 2) * 4, 0, Math.PI * 2);
  ctx.fill();

  // Falling tear/petal particles
  for (let i = 0; i < 10; i++) {
    const t = (animTime * 0.9 + i * 0.37) % 1;
    const px = rx + Math.sin(i * 2.1 + animTime) * 34;
    const py = ry - 48 + t * 56;
    ctx.fillStyle = isHero
      ? `rgba(255, 232, 160, ${(1 - t) * fade})`
      : `rgba(180, 215, 255, ${(1 - t) * fade})`;
    ctx.fillRect(px, py, 2.5, 4);
  }

  // Solemn caption above grave
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  const txt = isHero ? `Tangis Rakyat: ${funeral.deceasedName}` : `Pemakaman: ${funeral.deceasedName}`;
  ctx.fillStyle = `rgba(18, 18, 28, ${0.8 * fade})`;
  ctx.fillRect(rx - 78, ry - 60, 156, 15);
  ctx.fillStyle = isHero ? '#ffe484' : '#d6e6ff';
  ctx.fillText(txt, rx, ry - 49);
  ctx.restore();
}
