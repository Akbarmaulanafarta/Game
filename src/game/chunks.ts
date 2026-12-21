import { TILE_SIZE } from './constants';
import type { SpriteAtlas } from './sprites';
import { TileType, type Season, type WorldData, type WorldObject } from './types';

export const CHUNK_TILES = 16;
const CHUNK_PX = CHUNK_TILES * TILE_SIZE;
const MAX_CACHED_CANVASES = 64; // Strict VRAM cap for huge 384x384+ worlds on Android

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
  public readonly campfireObjects = new Set<WorldObject>();
  public readonly mapLandmarkObjects = new Set<WorldObject>();
  public lastVisibleChunks = 0;
  public lastVisibleObjects = 0;
  private world: WorldData;
  private atlas: SpriteAtlas;
  private season: Season = 'Spring';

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
    const c = this.chunks[this.chunkIndexForTile(tx, ty)];
    if (c) c.dirty = true;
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
