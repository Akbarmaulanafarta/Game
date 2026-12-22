import { TILE_SIZE } from './constants';
import type { SpriteAtlas } from './sprites';
import { TileType, type Season, type WorldData, type WorldObject } from './types';
import { biomeAt } from './worldGen';

export const CHUNK_TILES = 16;
const CHUNK_PX = CHUNK_TILES * TILE_SIZE;
const MAX_CACHED_CANVASES = 64; // Strict VRAM cap for huge 384x384+ worlds on Android

/** Lightweight deterministic hash for stable, organic, cached chunk micro-details */
function tileHash(tx: number, ty: number, salt: number): number {
  let h = (tx * 374761393 + ty * 668265263 + salt * 2147483647) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function getOrganicEdgePalette(season: Season, tile: TileType): { fill: string; hi: string; shade: string; accent: string } | null {
  if (tile === TileType.GRASS || tile === TileType.MEADOW_GRASS || tile === TileType.FOREST_FLOOR) {
    if (season === 'Winter') {
      if (tile === TileType.FOREST_FLOOR) return { fill: '#a5b7c6', hi: '#c2d1de', shade: '#8d9fb0', accent: '#d2dee8' };
      if (tile === TileType.MEADOW_GRASS) return { fill: '#c2d1de', hi: '#d6e1eb', shade: '#a7b9c8', accent: '#dce6ef' };
      return { fill: '#b8c8d6', hi: '#cddae5', shade: '#9db0c0', accent: '#d6e2ec' };
    }
    if (season === 'Autumn') {
      if (tile === TileType.FOREST_FLOOR) return { fill: '#896541', hi: '#a3794e', shade: '#6d4d30', accent: '#c97236' };
      if (tile === TileType.MEADOW_GRASS) return { fill: '#bd975a', hi: '#d3ad6c', shade: '#9d7943', accent: '#daa344' };
      return { fill: '#b38e56', hi: '#c9a468', shade: '#957241', accent: '#cf823a' };
    }
    if (season === 'Summer') {
      if (tile === TileType.FOREST_FLOOR) return { fill: '#4f7e4d', hi: '#64965f', shade: '#3c633b', accent: '#8ab86b' };
      if (tile === TileType.MEADOW_GRASS) return { fill: '#85b864', hi: '#9bcc76', shade: '#6a994d', accent: '#f5e8b2' };
      return { fill: '#77ab5c', hi: '#8ebf6e', shade: '#5e8f48', accent: '#a7d182' };
    }
    // Spring (sage / fresh soft green)
    if (tile === TileType.FOREST_FLOOR) return { fill: '#587f5a', hi: '#6d966c', shade: '#456849', accent: '#88b580' };
    if (tile === TileType.MEADOW_GRASS) return { fill: '#85b074', hi: '#9ac284', shade: '#6d9460', accent: '#f5ebc2' };
    return { fill: '#78a66c', hi: '#8db87d', shade: '#628b58', accent: '#a5cc8f' };
  }
  if (tile === TileType.DIRT) {
    if (season === 'Winter') return { fill: '#a6b7c6', hi: '#bccbd8', shade: '#899db0', accent: '#d2dee8' };
    if (season === 'Autumn') return { fill: '#a87f58', hi: '#bc936b', shade: '#8a6544', accent: '#c99b6a' };
    if (season === 'Summer') return { fill: '#cfb080', hi: '#dcc094', shade: '#b29264', accent: '#e3cba0' };
    return { fill: '#c79b65', hi: '#d6ae7b', shade: '#a67c4c', accent: '#d9b88a' };
  }
  if (tile === TileType.SAND || tile === TileType.DESERT_SAND) {
    return { fill: '#e0c58d', hi: '#ecd6a7', shade: '#c7a66a', accent: '#f0dfba' };
  }
  if (tile === TileType.SWAMP_MUD) {
    return { fill: '#4e5b47', hi: '#627057', shade: '#3c4836', accent: '#758568' };
  }
  if (tile === TileType.SNOW) {
    return { fill: '#bdcedb', hi: '#d2dfe9', shade: '#a1b4c4', accent: '#dce7ef' };
  }
  return null;
}

function terrainLayerPriority(tile: TileType): number {
  switch (tile) {
    case TileType.MEADOW_GRASS: return 5;
    case TileType.GRASS: return 4;
    case TileType.FOREST_FLOOR: return 4;
    case TileType.SNOW: return 3;
    case TileType.SAND:
    case TileType.DESERT_SAND: return 2;
    case TileType.SWAMP_MUD: return 2;
    case TileType.DIRT: return 1;
    default: return 0;
  }
}

interface TerrainChunk {
  cx: number;
  cy: number;
  key: number;
  canvas: HTMLCanvasElement | null;
  ctx: CanvasRenderingContext2D | null;
  dirty: boolean;
  hasWater: boolean;
  /** Packed local coords (ly << 8) | lx for shallow water tiles (fast animated redraw). */
  waterCoords: number[];
  /** Packed local coords (ly << 8) | lx for deep water tiles (fast animated redraw). */
  deepWaterCoords: number[];
  lastUsed: number;
  objects: WorldObject[];
  lights: WorldObject[];
}

const LIGHT_TYPES = new Set<WorldObject['type']>([
  'campfire',
  'large_bonfire',
  'torch',
  'furnace',
  'lamp',
  'wooden_house',
  'stone_house',
  'shrine',
]);

const CAMPFIRE_TYPES = new Set<WorldObject['type']>(['campfire', 'large_bonfire']);

const MAP_LANDMARK_TYPES = new Set<WorldObject['type']>([
  'campfire',
  'large_bonfire',
  'wooden_house',
  'stone_house',
  'wooden_wall',
  'stone_wall',
  'watchtower',
  'shrine',
  'treasure_chest',
]);

/**
 * Spatial chunk manager with LRU-evicted offscreen terrain canvases,
 * pre-indexed water tiles, directional chunk pre-warming, and tracked
 * object sets so hot loops never scan the full 384x384 world.objects array.
 */
export class ChunkManager {
  private chunksX: number;
  private chunksY: number;
  private chunks: TerrainChunk[];
  private cachedKeys: number[] = [];
  private useTick = 0;
  public lightMask: HTMLCanvasElement;
  public warmGlowMask: HTMLCanvasElement;
  public readonly campfireObjects = new Set<WorldObject>();
  public readonly mapLandmarkObjects = new Set<WorldObject>();
  public lastVisibleChunks = 0;
  public lastVisibleObjects = 0;
  private world: WorldData;
  private atlas: SpriteAtlas;
  private season: Season = 'Spring';
  private roadMask: Uint8Array | null = null;

  constructor(world: WorldData, atlas: SpriteAtlas) {
    this.world = world;
    this.atlas = atlas;
    this.chunksX = Math.ceil(world.width / CHUNK_TILES);
    this.chunksY = Math.ceil(world.height / CHUNK_TILES);
    this.chunks = [];
    this.initChunks();

    this.lightMask = document.createElement('canvas');
    this.lightMask.width = 128;
    this.lightMask.height = 128;
    const lctx = this.lightMask.getContext('2d')!;
    const grad = lctx.createRadialGradient(64, 64, 6, 64, 64, 64);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.56)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = grad;
    lctx.fillRect(0, 0, 128, 128);

    // Pre-baked warm amber light pool (zero per-frame gradient or shadowBlur!)
    this.warmGlowMask = document.createElement('canvas');
    this.warmGlowMask.width = 128;
    this.warmGlowMask.height = 128;
    const wctx = this.warmGlowMask.getContext('2d')!;
    const wgrad = wctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    wgrad.addColorStop(0, 'rgba(255, 206, 118, 0.52)');
    wgrad.addColorStop(0.38, 'rgba(244, 162, 74, 0.24)');
    wgrad.addColorStop(0.75, 'rgba(220, 122, 48, 0.08)');
    wgrad.addColorStop(1, 'rgba(220, 122, 48, 0)');
    wctx.fillStyle = wgrad;
    wctx.fillRect(0, 0, 128, 128);

    this.rebuildObjectBuckets();
  }

  public get loadedCanvasCount(): number {
    return this.cachedKeys.length;
  }

  private initChunks(): void {
    this.chunksX = Math.ceil(this.world.width / CHUNK_TILES);
    this.chunksY = Math.ceil(this.world.height / CHUNK_TILES);
    this.cachedKeys = [];
    this.chunks = new Array(this.chunksX * this.chunksY);
    for (let cy = 0; cy < this.chunksY; cy++) {
      for (let cx = 0; cx < this.chunksX; cx++) {
        const key = cy * this.chunksX + cx;
        this.chunks[key] = {
          cx,
          cy,
          key,
          canvas: null,
          ctx: null,
          dirty: true,
          hasWater: false,
          waterCoords: [],
          deepWaterCoords: [],
          lastUsed: 0,
          objects: [],
          lights: [],
        };
      }
    }
  }

  public resetWorld(world: WorldData): void {
    const newCx = Math.ceil(world.width / CHUNK_TILES);
    const newCy = Math.ceil(world.height / CHUNK_TILES);
    this.world = world;
    if (newCx !== this.chunksX || newCy !== this.chunksY) {
      this.initChunks();
    } else {
      for (let i = 0; i < this.chunks.length; i++) {
        const c = this.chunks[i];
        c.dirty = true;
        c.hasWater = false;
        c.waterCoords.length = 0;
        c.deepWaterCoords.length = 0;
        c.objects.length = 0;
        c.lights.length = 0;
      }
    }
    this.rebuildObjectBuckets();
  }

  private chunkIndexForTile(tx: number, ty: number): number {
    const cx = Math.max(0, Math.min(this.chunksX - 1, Math.floor(tx / CHUNK_TILES)));
    const cy = Math.max(0, Math.min(this.chunksY - 1, Math.floor(ty / CHUNK_TILES)));
    return cy * this.chunksX + cx;
  }

  public markTileDirty(tx: number, ty: number): void {
    const cx = Math.max(0, Math.min(this.chunksX - 1, Math.floor(tx / CHUNK_TILES)));
    const cy = Math.max(0, Math.min(this.chunksY - 1, Math.floor(ty / CHUNK_TILES)));
    const c = this.chunks[cy * this.chunksX + cx];
    if (c) c.dirty = true;
    // Propagate dirty flag across chunk seams so organic blended edges stay seamless
    const lx = tx - cx * CHUNK_TILES;
    const ly = ty - cy * CHUNK_TILES;
    if (lx === 0) this.markChunkDirty(cx - 1, cy);
    if (lx === CHUNK_TILES - 1) this.markChunkDirty(cx + 1, cy);
    if (ly === 0) this.markChunkDirty(cx, cy - 1);
    if (ly === CHUNK_TILES - 1) this.markChunkDirty(cx, cy + 1);
  }

  public markChunkDirty(cx: number, cy: number): void {
    if (cx < 0 || cy < 0 || cx >= this.chunksX || cy >= this.chunksY) return;
    const c = this.chunks[cy * this.chunksX + cx];
    if (c) c.dirty = true;
  }

  public setSeason(season: Season): void {
    if (this.season === season) return;
    this.season = season;
    for (let i = 0; i < this.chunks.length; i++) {
      this.chunks[i].dirty = true;
    }
  }

  public setRoadMask(mask: Uint8Array | null): void {
    this.roadMask = mask;
    for (let i = 0; i < this.chunks.length; i++) {
      this.chunks[i].dirty = true;
    }
  }

  public rebuildObjectBuckets(): void {
    this.campfireObjects.clear();
    this.mapLandmarkObjects.clear();
    for (let i = 0; i < this.chunks.length; i++) {
      this.chunks[i].objects.length = 0;
      this.chunks[i].lights.length = 0;
    }
    const objs = this.world.objects;
    for (let i = 0; i < objs.length; i++) {
      this.addObject(objs[i]);
    }
  }

  public addObject(obj: WorldObject): void {
    const c = this.chunks[this.chunkIndexForTile(obj.tx, obj.ty)];
    if (!c) return;
    c.objects.push(obj);
    if (LIGHT_TYPES.has(obj.type)) c.lights.push(obj);
    if (CAMPFIRE_TYPES.has(obj.type)) this.campfireObjects.add(obj);
    if (MAP_LANDMARK_TYPES.has(obj.type)) this.mapLandmarkObjects.add(obj);
  }

  public removeObject(obj: WorldObject): void {
    const c = this.chunks[this.chunkIndexForTile(obj.tx, obj.ty)];
    if (!c) return;
    const idx = c.objects.indexOf(obj);
    if (idx !== -1) {
      // Swap-remove O(1) — order inside chunk bucket does not matter (render queue Y-sorts)
      const last = c.objects.length - 1;
      if (idx !== last) c.objects[idx] = c.objects[last];
      c.objects.pop();
    }
    if (LIGHT_TYPES.has(obj.type)) {
      const lidx = c.lights.indexOf(obj);
      if (lidx !== -1) {
        const last = c.lights.length - 1;
        if (lidx !== last) c.lights[lidx] = c.lights[last];
        c.lights.pop();
      }
    }
    if (CAMPFIRE_TYPES.has(obj.type)) this.campfireObjects.delete(obj);
    if (MAP_LANDMARK_TYPES.has(obj.type)) this.mapLandmarkObjects.delete(obj);
  }

  private ensureChunkCanvas(c: TerrainChunk): CanvasRenderingContext2D {
    if (c.canvas && c.ctx) return c.ctx;
    if (this.cachedKeys.length >= MAX_CACHED_CANVASES) {
      // Reuse oldest canvas buffer (zero GC pressure!)
      let oldestIdx = 0;
      let oldestTick = Infinity;
      for (let i = 0; i < this.cachedKeys.length; i++) {
        const cand = this.chunks[this.cachedKeys[i]];
        if (cand && cand.lastUsed < oldestTick) {
          oldestTick = cand.lastUsed;
          oldestIdx = i;
        }
      }
      const victim = this.chunks[this.cachedKeys[oldestIdx]];
      if (victim && victim.canvas && victim.ctx) {
        c.canvas = victim.canvas;
        c.ctx = victim.ctx;
        victim.canvas = null;
        victim.ctx = null;
        victim.dirty = true;
        this.cachedKeys[oldestIdx] = c.key;
        return c.ctx;
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = CHUNK_PX;
    canvas.height = CHUNK_PX;
    const ctx = canvas.getContext('2d')!;
    c.canvas = canvas;
    c.ctx = ctx;
    this.cachedKeys.push(c.key);
    return ctx;
  }

  private bakeChunk(c: TerrainChunk): void {
    const ctx = this.ensureChunkCanvas(c);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'low';
    const startTx = c.cx * CHUNK_TILES;
    const startTy = c.cy * CHUNK_TILES;
    const waterCoords = c.waterCoords;
    const deepWaterCoords = c.deepWaterCoords;
    waterCoords.length = 0;
    deepWaterCoords.length = 0;

    for (let ly = 0; ly < CHUNK_TILES; ly++) {
      const ty = startTy + ly;
      if (ty >= this.world.height) break;
      const row = ty * this.world.width;
      const pxY = ly * TILE_SIZE;
      const packedRow = ly << 8;
      for (let lx = 0; lx < CHUNK_TILES; lx++) {
        const tx = startTx + lx;
        if (tx >= this.world.width) break;
        const idx = row + tx;
        const tile = this.world.tiles[idx];
        const pxX = lx * TILE_SIZE;
        if (tile === TileType.WATER) {
          if (this.season === 'Winter') {
            ctx.drawImage(this.atlas.iceTile, pxX, pxY);
          } else {
            waterCoords.push(packedRow | lx);
            ctx.drawImage(this.atlas.waterFrames[0], pxX, pxY);
          }
        } else if (tile === TileType.DEEP_WATER) {
          deepWaterCoords.push(packedRow | lx);
          ctx.drawImage(this.atlas.deepWaterFrames[0], pxX, pxY);
        } else {
          const variant = Math.abs(Math.floor(this.world.tileVariants[idx] || 0));
          const seasonalSet = this.atlas.seasonalTiles[this.season];
          const variants = seasonalSet?.[tile] ?? this.atlas.tiles[tile] ?? this.atlas.tiles[TileType.GRASS];
          ctx.drawImage(variants[variant % variants.length], pxX, pxY);
        }
      }
    }

    // Pass 2: Seamless organic anti-grid edge transitions + cached seasonal micro-details
    const ww = this.world.width;
    const wh = this.world.height;
    const tiles = this.world.tiles;
    const season = this.season;
    const dirs: [number, number, number][] = [
      [0, -1, 0], // N
      [1, 0, 1],  // E
      [0, 1, 2],  // S
      [-1, 0, 3], // W
    ];

    for (let ly = 0; ly < CHUNK_TILES; ly++) {
      const ty = startTy + ly;
      if (ty >= wh) break;
      const row = ty * ww;
      const pxY = ly * TILE_SIZE;
      for (let lx = 0; lx < CHUNK_TILES; lx++) {
        const tx = startTx + lx;
        if (tx >= ww) break;
        const tile = tiles[row + tx];
        if (this.roadMask && this.roadMask[row + tx] === 1) {
          // Never paint grass/snow/sand lobes over solid road tiles
          continue;
        }
        if (tile === TileType.WATER || tile === TileType.DEEP_WATER || tile === TileType.BRIDGE || tile === TileType.TILLED_SOIL || tile === TileType.WATERED_SOIL) {
          continue;
        }
        const pxX = lx * TILE_SIZE;
        const myPrio = terrainLayerPriority(tile);
        const h0 = tileHash(tx, ty, 11);

        // Soft organic bleeding lobes from higher-priority neighboring terrain across square tile borders
        for (let di = 0; di < 4; di++) {
          const [dx, dy, edge] = dirs[di];
          const ntx = tx + dx;
          const nty = ty + dy;
          if (ntx < 0 || nty < 0 || ntx >= ww || nty >= wh) continue;
          const nTile = tiles[nty * ww + ntx];
          if (nTile === tile || nTile === TileType.WATER || nTile === TileType.DEEP_WATER || nTile === TileType.BRIDGE || nTile === TileType.TILLED_SOIL || nTile === TileType.WATERED_SOIL) continue;
          const nPrio = terrainLayerPriority(nTile);
          // Always draw softer grass/sand/snow over dirt/stone/mud so edges flow organically
          if (nPrio <= myPrio && !(nPrio === myPrio && nTile < tile)) continue;
          const nPal = getOrganicEdgePalette(season, nTile);
          if (!nPal) continue;

          const eh = tileHash(tx * 3 + dx, ty * 3 + dy, 37);
          const puffCount = 4;
          for (let p = 0; p < puffCount; p++) {
            const pr = tileHash(tx * 7 + p, ty * 7 + di, 91);
            const t = (p + 0.5) / puffCount + (pr - 0.5) * 0.16;
            const reach = 3.2 + pr * 4.4;
            const spread = 6.2 + tileHash(tx + p, ty + di, 123) * 3.8;
            let ox = pxX;
            let oy = pxY;
            let rx = spread;
            let ry = reach;
            if (edge === 0) {
              ox = pxX + t * TILE_SIZE;
              oy = pxY + reach * 0.35;
            } else if (edge === 2) {
              ox = pxX + t * TILE_SIZE;
              oy = pxY + TILE_SIZE - reach * 0.35;
            } else if (edge === 3) {
              ox = pxX + reach * 0.35;
              oy = pxY + t * TILE_SIZE;
              rx = reach;
              ry = spread;
            } else {
              ox = pxX + TILE_SIZE - reach * 0.35;
              oy = pxY + t * TILE_SIZE;
              rx = reach;
              ry = spread;
            }
            // Subtle shadow rim then soft overlapping fill lobe
            ctx.globalAlpha = 0.24;
            ctx.fillStyle = nPal.shade;
            ctx.beginPath();
            ctx.ellipse(ox + 0.6, oy + 0.9, rx + 0.8, ry + 0.8, (eh - 0.5) * 0.28, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = 0.92;
            ctx.fillStyle = p % 2 === 0 ? nPal.fill : nPal.hi;
            ctx.beginPath();
            ctx.ellipse(ox, oy, rx, ry, (pr - 0.5) * 0.32, 0, Math.PI * 2);
            ctx.fill();
          }

          // Extra gentle feathered blades / snow wisps right on the seam
          if (nTile === TileType.GRASS || nTile === TileType.MEADOW_GRASS || nTile === TileType.FOREST_FLOOR) {
            ctx.globalAlpha = 0.72;
            ctx.strokeStyle = season === 'Winter' ? nPal.accent : nPal.hi;
            ctx.lineWidth = 1.1;
            ctx.lineCap = 'round';
            const bx = edge === 3 ? pxX + 4 : edge === 1 ? pxX + TILE_SIZE - 4 : pxX + 7 + eh * 18;
            const by = edge === 0 ? pxY + 5 : edge === 2 ? pxY + TILE_SIZE - 4 : pxY + 8 + eh * 16;
            ctx.beginPath();
            ctx.moveTo(bx, by + 2);
            ctx.quadraticCurveTo(bx - 1.5, by - 0.5, bx - 2.6, by - 2.2);
            ctx.moveTo(bx, by + 2);
            ctx.quadraticCurveTo(bx + 1.4, by - 0.6, bx + 2.5, by - 2.0);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }

        // Subtle organic shoreline lip rounding next to water
        if (tile !== TileType.STONE_FLOOR && tile !== TileType.RUINS_FLOOR) {
          for (let di = 0; di < 4; di++) {
            const [dx, dy, edge] = dirs[di];
            const ntx = tx + dx;
            const nty = ty + dy;
            if (ntx < 0 || nty < 0 || ntx >= ww || nty >= wh) continue;
            const nTile = tiles[nty * ww + ntx];
            if (nTile !== TileType.WATER && nTile !== TileType.DEEP_WATER) continue;
            ctx.globalAlpha = season === 'Winter' ? 0.52 : 0.34;
            ctx.fillStyle = season === 'Winter' ? '#d4e1ec' : '#efe3be';
            const sx = edge === 3 ? pxX + 2.2 : edge === 1 ? pxX + TILE_SIZE - 2.2 : pxX + TILE_SIZE * 0.5;
            const sy = edge === 0 ? pxY + 2.2 : edge === 2 ? pxY + TILE_SIZE - 2.2 : pxY + TILE_SIZE * 0.5;
            ctx.beginPath();
            ctx.ellipse(sx, sy, edge === 0 || edge === 2 ? 16 : 3.2, edge === 0 || edge === 2 ? 3.2 : 16, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        }

        // Cached asymmetric seasonal micro-details (flowers, low tufts, pebbles, fallen leaves, snow drifts)
        if (tile === TileType.DIRT) {
          if (h0 > 0.35) {
            const dx1 = pxX + 5 + tileHash(tx, ty, 201) * 22;
            const dy1 = pxY + 5 + tileHash(tx, ty, 202) * 22;
            ctx.globalAlpha = 0.55;
            ctx.fillStyle = season === 'Winter' ? '#8c9fb0' : '#8f6b47';
            ctx.beginPath();
            ctx.ellipse(dx1, dy1, 1.8 + h0 * 1.1, 1.1, h0 * 1.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = season === 'Winter' ? '#d4e1ec' : '#d5b284';
            ctx.beginPath();
            ctx.ellipse(dx1 + 4.2, dy1 + 2.1, 1.3, 0.85, 0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        } else if (tile === TileType.GRASS || tile === TileType.MEADOW_GRASS || tile === TileType.FOREST_FLOOR) {
          if (h0 > 0.78) {
            // Tiny low ground shrub / moss cluster / frost drift
            const mx = pxX + 7 + tileHash(tx, ty, 301) * 18;
            const my = pxY + 7 + tileHash(tx, ty, 302) * 18;
            if (season === 'Spring' || season === 'Summer') {
              ctx.fillStyle = tile === TileType.FOREST_FLOOR ? 'rgba(54, 88, 52, 0.42)' : 'rgba(84, 126, 70, 0.35)';
              ctx.beginPath();
              ctx.ellipse(mx, my, 4.2, 2.4, (h0 - 0.5) * 0.4, 0, Math.PI * 2);
              ctx.fill();
              // Occasional wildflower cluster
              if (tile === TileType.MEADOW_GRASS && h0 > 0.85) {
                const fc = h0 > 0.93 ? '#f2c1cb' : h0 > 0.89 ? '#f7efc8' : '#e8dc9e';
                ctx.fillStyle = fc;
                ctx.beginPath();
                ctx.arc(mx - 2.2, my - 1.2, 1.4, 0, Math.PI * 2);
                ctx.arc(mx + 2.0, my + 0.5, 1.2, 0, Math.PI * 2);
                ctx.arc(mx + 0.2, my - 2.4, 1.1, 0, Math.PI * 2);
                ctx.fill();
              }
            } else if (season === 'Autumn') {
              // Scattered golden-amber / russet fallen leaves
              ctx.save();
              ctx.translate(mx, my);
              ctx.rotate(h0 * 4.2);
              ctx.fillStyle = h0 > 0.89 ? '#c86430' : '#dba142';
              ctx.beginPath();
              ctx.ellipse(0, 0, 2.6, 1.3, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#e8b95c';
              ctx.beginPath();
              ctx.ellipse(3.6, 2.4, 1.8, 1.0, 0.8, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            } else {
              // Winter calm thin blue-gray snow drift arc
              ctx.fillStyle = 'rgba(218, 230, 240, 0.62)';
              ctx.beginPath();
              ctx.ellipse(mx, my, 5.2, 2.2, (h0 - 0.5) * 0.25, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
    }

    // Pass 3: Dedicated solid biome-matched road layer baked cleanly above base ground & never covered by grass!
    if (this.roadMask && this.roadMask.length === ww * wh) {
      const roadMask = this.roadMask;
      const isRoad = (tx: number, ty: number) =>
        tx >= 0 && ty >= 0 && tx < ww && ty < wh && roadMask[ty * ww + tx] === 1;
      for (let ly = 0; ly < CHUNK_TILES; ly++) {
        const ty = startTy + ly;
        if (ty >= wh) break;
        const row = ty * ww;
        const pxY = ly * TILE_SIZE;
        for (let lx = 0; lx < CHUNK_TILES; lx++) {
          const tx = startTx + lx;
          if (tx >= ww) break;
          const idx = row + tx;
          if (roadMask[idx] !== 1) continue;
          const tile = tiles[idx];
          if (tile === TileType.WATER || tile === TileType.DEEP_WATER || tile === TileType.BRIDGE) continue;
          const pxX = lx * TILE_SIZE;

          // Determine biome-adapted solid road material
          const bio = biomeAt(this.world, tx, ty);
          let base = '#c29763';
          let hi = '#d4ad7d';
          let rim = '#936b3d';
          let accent = '#a67f52';
          let isPlank = false;
          let isSnowEdge = false;
          if (
            season === 'Winter' ||
            bio === 'frozen_tundra' ||
            bio === 'snow_mountains' ||
            tile === TileType.SNOW
          ) {
            base = '#96a5b2';
            hi = '#b0beca';
            rim = '#758594';
            accent = '#d8e3ec';
            isSnowEdge = true;
          } else if (
            bio === 'forest' ||
            bio === 'dense_forest' ||
            bio === 'ancient_forest' ||
            bio === 'dark_forest' ||
            bio === 'crystal_forest' ||
            (bio === 'meadow' && tile === TileType.FOREST_FLOOR)
          ) {
            base = '#7f6344';
            hi = '#957756';
            rim = '#526843';
            accent = '#614830';
            isPlank = tileHash(tx, ty, 411) > 0.62;
          } else if (bio === 'desert' || tile === TileType.DESERT_SAND || tile === TileType.SAND) {
            base = '#d7b479';
            hi = '#e4c792';
            rim = '#b38a4f';
            accent = '#c59d60';
          } else if (bio === 'swamp' || tile === TileType.SWAMP_MUD) {
            base = '#6b533d';
            hi = '#826950';
            rim = '#453528';
            accent = '#4d3a2a';
            isPlank = true;
          } else if (season === 'Autumn') {
            base = '#b68958';
            hi = '#c99c6b';
            rim = '#876037';
            accent = '#9e7246';
          }

          const nN = isRoad(tx, ty - 1);
          const nS = isRoad(tx, ty + 1);
          const nW = isRoad(tx - 1, ty);
          const nE = isRoad(tx + 1, ty);

          // Soft outer rim curb only on edges bordering non-road terrain
          ctx.fillStyle = rim;
          ctx.fillRect(pxX, pxY, TILE_SIZE, TILE_SIZE);
          if (isSnowEdge) {
            ctx.fillStyle = 'rgba(218, 230, 240, 0.72)';
            if (!nN) ctx.fillRect(pxX, pxY, TILE_SIZE, 3);
            if (!nS) ctx.fillRect(pxX, pxY + TILE_SIZE - 3, TILE_SIZE, 3);
            if (!nW) ctx.fillRect(pxX, pxY, 3, TILE_SIZE);
            if (!nE) ctx.fillRect(pxX + TILE_SIZE - 3, pxY, 3, TILE_SIZE);
          }

          // Continuous solid road body extending flush across neighboring road edges
          const padN = nN ? 0 : 2;
          const padS = nS ? 0 : 2;
          const padW = nW ? 0 : 2;
          const padE = nE ? 0 : 2;
          ctx.fillStyle = base;
          ctx.fillRect(pxX + padW, pxY + padN, TILE_SIZE - padW - padE, TILE_SIZE - padN - padS);

          // Subtle center crown highlight for depth
          ctx.fillStyle = hi;
          ctx.globalAlpha = 0.34;
          ctx.fillRect(pxX + padW + 3, pxY + padN + 3, Math.max(4, TILE_SIZE - padW - padE - 6), Math.max(4, TILE_SIZE - padN - padS - 6));
          ctx.globalAlpha = 1;

          // Cached surface details (timber planks in forest/swamp, pebbles/stones elsewhere)
          const rh = tileHash(tx, ty, 521);
          if (isPlank) {
            ctx.fillStyle = accent;
            ctx.globalAlpha = 0.52;
            ctx.fillRect(pxX + padW + 1, pxY + 8, TILE_SIZE - padW - padE - 2, 1.5);
            ctx.fillRect(pxX + padW + 1, pxY + 19, TILE_SIZE - padW - padE - 2, 1.5);
            ctx.globalAlpha = 1;
          } else {
            ctx.fillStyle = accent;
            ctx.globalAlpha = 0.58;
            ctx.beginPath();
            ctx.ellipse(pxX + 8 + rh * 14, pxY + 9 + tileHash(tx, ty, 533) * 14, 2.2, 1.4, rh * 2.1, 0, Math.PI * 2);
            ctx.ellipse(pxX + 18 - rh * 10, pxY + 21 - tileHash(tx, ty, 541) * 10, 1.6, 1.1, rh * 1.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        }
      }
    }

    c.hasWater = waterCoords.length > 0 || deepWaterCoords.length > 0;
    c.dirty = false;
  }

  /**
   * Budgeted progressive pre-warming: bakes at most 1 adjacent off-screen chunk
   * per frame (preferring the player's movement direction) so crossing borders
   * during long travel never freezes a frame.
   */
  public prewarmAdjacentChunk(
    camX: number,
    camY: number,
    viewWWorld: number,
    viewHWorld: number,
    moveDirX: number,
    moveDirY: number
  ): void {
    const minCx = Math.max(0, Math.floor(camX / CHUNK_PX));
    const maxCx = Math.min(this.chunksX - 1, Math.floor((camX + viewWWorld) / CHUNK_PX));
    const minCy = Math.max(0, Math.floor(camY / CHUNK_PX));
    const maxCy = Math.min(this.chunksY - 1, Math.floor((camY + viewHWorld) / CHUNK_PX));

    // Check 1-chunk ring around viewport, prioritizing movement direction
    const candCxStart = moveDirX < -0.15 ? Math.max(0, minCx - 1) : minCx;
    const candCxEnd = moveDirX > 0.15 ? Math.min(this.chunksX - 1, maxCx + 1) : maxCx;
    const candCyStart = moveDirY < -0.15 ? Math.max(0, minCy - 1) : minCy;
    const candCyEnd = moveDirY > 0.15 ? Math.min(this.chunksY - 1, maxCy + 1) : maxCy;

    for (let cy = candCyStart; cy <= candCyEnd; cy++) {
      for (let cx = candCxStart; cx <= candCxEnd; cx++) {
        if (cx >= minCx && cx <= maxCx && cy >= minCy && cy <= maxCy) continue;
        const c = this.chunks[cy * this.chunksX + cx];
        if (c && (c.dirty || !c.canvas)) {
          c.lastUsed = this.useTick;
          this.bakeChunk(c);
          return; // Strictly 1 chunk baked per frame
        }
      }
    }
  }

  public drawVisibleTerrain(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    viewWWorld: number,
    viewHWorld: number,
    waterFrame: number,
    lowFx: boolean
  ): void {
    const minCx = Math.max(0, Math.floor(camX / CHUNK_PX));
    const maxCx = Math.min(this.chunksX - 1, Math.floor((camX + viewWWorld) / CHUNK_PX));
    const minCy = Math.max(0, Math.floor(camY / CHUNK_PX));
    const maxCy = Math.min(this.chunksY - 1, Math.floor((camY + viewHWorld) / CHUNK_PX));
    this.useTick++;
    let visibleChunks = 0;

    const minVisTx = Math.floor(camX / TILE_SIZE) - 1;
    const maxVisTx = Math.ceil((camX + viewWWorld) / TILE_SIZE) + 1;
    const minVisTy = Math.floor(camY / TILE_SIZE) - 1;
    const maxVisTy = Math.ceil((camY + viewHWorld) / TILE_SIZE) + 1;

    for (let cy = minCy; cy <= maxCy; cy++) {
      const rowOffset = cy * this.chunksX;
      for (let cx = minCx; cx <= maxCx; cx++) {
        visibleChunks++;
        const c = this.chunks[rowOffset + cx];
        c.lastUsed = this.useTick;
        if (c.dirty || !c.canvas) this.bakeChunk(c);
        if (c.canvas) {
          ctx.drawImage(c.canvas, cx * CHUNK_PX, cy * CHUNK_PX);
        }

        // Fast pre-indexed water animation — iterates ONLY water tiles inside visible chunk!
        if (c.hasWater && waterFrame !== 0 && !lowFx) {
          const baseTx = cx * CHUNK_TILES;
          const baseTy = cy * CHUNK_TILES;
          const wf = this.atlas.waterFrames[waterFrame];
          const wc = c.waterCoords;
          for (let i = 0; i < wc.length; i++) {
            const p = wc[i];
            const tx = baseTx + (p & 0xff);
            const ty = baseTy + (p >> 8);
            if (tx >= minVisTx && tx <= maxVisTx && ty >= minVisTy && ty <= maxVisTy) {
              ctx.drawImage(wf, tx * TILE_SIZE, ty * TILE_SIZE);
            }
          }
          const dwf = this.atlas.deepWaterFrames[waterFrame];
          const dwc = c.deepWaterCoords;
          for (let i = 0; i < dwc.length; i++) {
            const p = dwc[i];
            const tx = baseTx + (p & 0xff);
            const ty = baseTy + (p >> 8);
            if (tx >= minVisTx && tx <= maxVisTx && ty >= minVisTy && ty <= maxVisTy) {
              ctx.drawImage(dwf, tx * TILE_SIZE, ty * TILE_SIZE);
            }
          }
        }
      }
    }
    this.lastVisibleChunks = visibleChunks;
  }

  public forEachVisibleObject(
    startTx: number,
    endTx: number,
    startTy: number,
    endTy: number,
    cb: (obj: WorldObject) => void,
    trackCount = false
  ): void {
    const minCx = Math.max(0, Math.floor(startTx / CHUNK_TILES));
    const maxCx = Math.min(this.chunksX - 1, Math.floor(endTx / CHUNK_TILES));
    const minCy = Math.max(0, Math.floor(startTy / CHUNK_TILES));
    const maxCy = Math.min(this.chunksY - 1, Math.floor(endTy / CHUNK_TILES));
    let count = 0;

    for (let cy = minCy; cy <= maxCy; cy++) {
      const rowOffset = cy * this.chunksX;
      for (let cx = minCx; cx <= maxCx; cx++) {
        const list = this.chunks[rowOffset + cx].objects;
        for (let i = 0; i < list.length; i++) {
          const obj = list[i];
          if (obj.tx >= startTx && obj.tx <= endTx && obj.ty >= startTy && obj.ty <= endTy) {
            if (trackCount) count++;
            cb(obj);
          }
        }
      }
    }
    if (trackCount) this.lastVisibleObjects = count;
  }

  public forEachNearbyLight(wx: number, wy: number, radiusPx: number, cb: (obj: WorldObject) => void): void {
    const minCx = Math.max(0, Math.floor((wx - radiusPx) / CHUNK_PX));
    const maxCx = Math.min(this.chunksX - 1, Math.floor((wx + radiusPx) / CHUNK_PX));
    const minCy = Math.max(0, Math.floor((wy - radiusPx) / CHUNK_PX));
    const maxCy = Math.min(this.chunksY - 1, Math.floor((wy + radiusPx) / CHUNK_PX));

    for (let cy = minCy; cy <= maxCy; cy++) {
      const rowOffset = cy * this.chunksX;
      for (let cx = minCx; cx <= maxCx; cx++) {
        const list = this.chunks[rowOffset + cx].lights;
        for (let i = 0; i < list.length; i++) {
          cb(list[i]);
        }
      }
    }
  }
}
