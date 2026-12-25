import { CROPS, ITEMS } from './constants';
import { createRng } from './noise';
import {
  TileType,
  type AnimalKind,
  type ChildState,
  type CropId,
  type Direction,
  type Facing8,
  type ItemId,
  type MonsterKind,
  type PlayerAppearance,
  type StalkerBehavior,
  type VillageBuildingType,
  type VillageGuardian,
  type Season,
} from './types';
import { drawSingleNameLabel } from './npcIdentity';

export interface SpriteAtlas {
  tiles: Record<number, HTMLCanvasElement[]>;
  seasonalTiles: Record<Season, Record<number, HTMLCanvasElement[]>>;
  iceTile: HTMLCanvasElement;
  waterFrames: HTMLCanvasElement[];
  deepWaterFrames: HTMLCanvasElement[];
  oakTree: HTMLCanvasElement[];
  seasonalOakTree: Record<Season, HTMLCanvasElement[]>;
  pineTree: HTMLCanvasElement[];
  winterPineTree: HTMLCanvasElement[];
  elderTree: HTMLCanvasElement[];
  mobTree: HTMLCanvasElement[];
  spiritTree: HTMLCanvasElement[];
  rock: HTMLCanvasElement[];
  oreRock: HTMLCanvasElement[];
  ironRock: HTMLCanvasElement[];
  coalRock: HTMLCanvasElement[];
  berryBushFull: HTMLCanvasElement;
  berryBushEmpty: HTMLCanvasElement;
  herbBush: HTMLCanvasElement[];
  fiberTuft: HTMLCanvasElement[];
  wildflower: HTMLCanvasElement[];
  moonFlower: HTMLCanvasElement[];
  tropicalOrchid: HTMLCanvasElement[];
  mushroom: HTMLCanvasElement[];
  log: HTMLCanvasElement;
  campfireFrames: HTMLCanvasElement[];
  campfireOut: HTMLCanvasElement;
  bonfireFrames: HTMLCanvasElement[];
  bonfireOut: HTMLCanvasElement;
  torchFrames: HTMLCanvasElement[];
  furnaceFrames: HTMLCanvasElement[];
  shrine: HTMLCanvasElement;
  signpost: HTMLCanvasElement;
  lilypad: HTMLCanvasElement[];
  reed: HTMLCanvasElement[];
  treasureClosed: HTMLCanvasElement;
  treasureOpen: HTMLCanvasElement;
  chest: HTMLCanvasElement;
  workbench: HTMLCanvasElement;
  cookingStation: HTMLCanvasElement;
  woodenHouse: HTMLCanvasElement;
  stoneHouse: HTMLCanvasElement;
  abandonedHouse: HTMLCanvasElement;
  woodenFence: HTMLCanvasElement;
  woodenWall: HTMLCanvasElement;
  stoneWall: HTMLCanvasElement;
  woodenGateClosed: HTMLCanvasElement;
  woodenGateOpen: HTMLCanvasElement;
  stoneGateClosed: HTMLCanvasElement;
  stoneGateOpen: HTMLCanvasElement;
  watchtower: HTMLCanvasElement;
  defensiveSpikes: HTMLCanvasElement;
  bench: HTMLCanvasElement;
  lamp: HTMLCanvasElement;
  ruinPillar: HTMLCanvasElement;
  crops: Record<CropId, HTMLCanvasElement[]>;
  items: Record<ItemId, HTMLCanvasElement>;
}

const OUTLINE_WARM = '#463226';
const OUTLINE_FOLIAGE = '#2f4536';
const OUTLINE_AUTUMN = '#593420';
const OUTLINE_STONE = '#424e59';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

const adjustHexCache = new Map<string, string>();
function adjustHex(hex: string, factor: number): string {
  const key = `${hex}_${factor}`;
  const cached = adjustHexCache.get(key);
  if (cached) return cached;
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const out = `rgb(${clamp(r * factor)}, ${clamp(g * factor)}, ${clamp(b * factor)})`;
  if (adjustHexCache.size < 512) adjustHexCache.set(key, out);
  return out;
}

function drawOval(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  col: string
) {
  ctx.fillStyle = col;
  const w = Math.max(1, Math.round(rx * 2));
  const h = Math.max(1, Math.round(ry * 2));
  const x = Math.floor(cx - w * 0.5);
  const y = Math.floor(cy - h * 0.5);
  if (w >= 12 && h >= 8) {
    ctx.fillRect(x + 2, y, w - 4, h);
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillRect(x, y + 2, w, h - 4);
  } else if (w >= 5 && h >= 4) {
    ctx.fillRect(x + 1, y, w - 2, h);
    ctx.fillRect(x, y + 1, w, h - 2);
  } else {
    ctx.fillRect(x, y, w, h);
  }
}

function fillRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke?: string,
  lineWidth = 1.1
) {
  const rx = Math.floor(x);
  const ry = Math.floor(y);
  const rw = Math.max(1, Math.round(w));
  const rh = Math.max(1, Math.round(h));
  const roundCorners = r >= 1.5 && rw >= 5 && rh >= 5;
  if (stroke) {
    const pad = Math.max(1, Math.round(lineWidth));
    ctx.fillStyle = stroke;
    if (roundCorners) {
      ctx.fillRect(rx - pad + 1, ry - pad, rw + pad * 2 - 2, rh + pad * 2);
      ctx.fillRect(rx - pad, ry - pad + 1, rw + pad * 2, rh + pad * 2 - 2);
    } else {
      ctx.fillRect(rx - pad, ry - pad, rw + pad * 2, rh + pad * 2);
    }
  }
  ctx.fillStyle = fill;
  if (roundCorners) {
    ctx.fillRect(rx + 1, ry, rw - 2, rh);
    ctx.fillRect(rx, ry + 1, rw, rh - 2);
  } else {
    ctx.fillRect(rx, ry, rw, rh);
  }
}

function drawGrassTile(variant: number, palette: string[], seedOffset: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const rng = createRng(1000 + variant * 73 + seedOffset);
  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, 32, 32);

  // Soft painterly dappled ground washes (cached in offscreen canvas)
  for (let i = 0; i < 6; i++) {
    const dx = rng() * 32;
    const dy = rng() * 32;
    drawOval(ctx, dx, dy, 4 + rng() * 5, 2.5 + rng() * 3.5, i % 2 === 0 ? palette[1] : palette[2]);
  }
  ctx.globalAlpha = 0.45;
  for (let i = 0; i < 12; i++) {
    drawOval(ctx, rng() * 32, rng() * 32, 1.5 + rng() * 2, 1 + rng() * 1.3, rng() > 0.45 ? palette[1] : palette[2]);
  }
  ctx.globalAlpha = 1;

  // Curved organic grass blades / gentle drift tufts
  const tuftCount = 3 + (variant % 3);
  ctx.strokeStyle = palette[3];
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  for (let i = 0; i < tuftCount; i++) {
    const tx = 4 + rng() * 24;
    const ty = 6 + rng() * 21;
    ctx.beginPath();
    ctx.moveTo(tx, ty + 2.5);
    ctx.quadraticCurveTo(tx - 1.2, ty, tx - 2.2, ty - 2);
    ctx.moveTo(tx, ty + 2.5);
    ctx.quadraticCurveTo(tx + 1.4, ty - 0.5, tx + 2.4, ty - 1.6);
    ctx.stroke();
  }

  // Tiny soft flowers on Spring meadow tiles
  if (variant >= 2 && seedOffset === 200) {
    const isSpring = palette[0].startsWith('#7') || palette[0].startsWith('#8');
    const isAutumn = palette[0].startsWith('#b3') || palette[0].startsWith('#bd') || palette[0].startsWith('#c5');
    const fx = 7 + rng() * 18;
    const fy = 7 + rng() * 18;
    if (isSpring) {
      drawOval(ctx, fx, fy, 2.4, 2.1, variant === 2 ? '#f7efc8' : '#efc1cb');
      drawOval(ctx, fx, fy, 1.0, 1.0, '#d89b4a');
    } else if (isAutumn) {
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(rng() * Math.PI);
      drawOval(ctx, 0, 0, 2.4, 1.3, variant === 2 ? '#cf6d34' : '#dba644');
      ctx.restore();
    }
  }
  return c;
}

function drawTexturedTile(base: string, hi: string, lo: string, seed: number, speck = 24): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const rng = createRng(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 32, 32);
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 5; i++) {
    drawOval(ctx, rng() * 32, rng() * 32, 4 + rng() * 4.5, 3 + rng() * 3, i % 2 === 0 ? hi : lo);
  }
  ctx.globalAlpha = 0.65;
  const count = Math.min(20, Math.round(speck * 0.45));
  for (let i = 0; i < count; i++) {
    drawOval(ctx, rng() * 30 + 1, rng() * 30 + 1, 1 + rng() * 1.4, 0.8 + rng() * 0.9, rng() > 0.45 ? hi : lo);
  }
  ctx.globalAlpha = 1;
  return c;
}

/** Realistic wind-sculpted Winter snowpack tile (soft drifts, cool shaded hollows, dormant tufts, exposed forest earth). */
function drawWinterSnowTile(variant: number, kind: 'grass' | 'meadow' | 'forest', seedOffset: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const rng = createRng(5200 + variant * 97 + seedOffset);

  const base = kind === 'meadow' ? '#c2d5e5' : kind === 'forest' ? '#a6bdd1' : '#b7cce0';
  const shade = kind === 'meadow' ? '#9cb5cb' : kind === 'forest' ? '#819cb5' : '#93adc4';
  const deepShade = kind === 'meadow' ? '#8ca7c0' : kind === 'forest' ? '#6d88a2' : '#7f9cb5';
  const hi = kind === 'meadow' ? '#dceaf5' : kind === 'forest' ? '#c7daea' : '#d2e3f1';
  const crest = kind === 'meadow' ? '#e7f2fa' : kind === 'forest' ? '#d6e6f3' : '#e0eef8';

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 32, 32);

  // Broad soft wind-swept undulating snow dunes (sastrugi ridges angled gently NW -> SE)
  ctx.globalAlpha = 0.65;
  for (let i = 0; i < 4; i++) {
    const dx = 4 + rng() * 24;
    const dy = 4 + rng() * 24;
    const rx = 7 + rng() * 6;
    const ry = 3.2 + rng() * 2.8;
    // Soft blue-slate hollow underside
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.ellipse(dx + 1.1, dy + 1.5, rx, ry, -0.18, 0, Math.PI * 2);
    ctx.fill();
    // Sunlit soft snow mound body
    ctx.fillStyle = i % 2 === 0 ? hi : base;
    ctx.beginPath();
    ctx.ellipse(dx, dy, rx * 0.92, ry * 0.85, -0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle sculpted ridge crest curves for tactile depth
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 2; i++) {
    const sx = 3 + rng() * 14;
    const sy = 7 + rng() * 18;
    const len = 9 + rng() * 8;
    ctx.strokeStyle = deepShade;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy + 1.4);
    ctx.quadraticCurveTo(sx + len * 0.5, sy + 3.0, sx + len, sy + 1.2);
    ctx.stroke();

    ctx.strokeStyle = crest;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sx + 0.5, sy);
    ctx.quadraticCurveTo(sx + len * 0.5, sy + 1.5, sx + len - 0.5, sy - 0.2);
    ctx.stroke();
  }

  // Fine granular matte snow texture (soft low-contrast stipple, zero glare sparkles)
  ctx.globalAlpha = 0.36;
  for (let i = 0; i < 14; i++) {
    const px = Math.floor(rng() * 30) + 1;
    const py = Math.floor(rng() * 30) + 1;
    ctx.fillStyle = i % 3 === 0 ? crest : shade;
    ctx.fillRect(px, py, i % 4 === 0 ? 2 : 1, 1);
  }
  ctx.globalAlpha = 1;

  // Exposed frozen forest earth / pine-duff hollow peeks on forest floor
  if (kind === 'forest' && variant >= 1) {
    const ex = 7 + rng() * 18;
    const ey = 8 + rng() * 16;
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = '#5c5550';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 3.8 + rng() * 2.2, 2.1 + rng() * 1.1, rng() * 0.6 - 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#756d66';
    ctx.beginPath();
    ctx.ellipse(ex - 0.7, ey - 0.4, 2.1, 1.1, 0.1, 0, Math.PI * 2);
    ctx.fill();
    // Frosty snow rim hugging the exposed earth patch
    ctx.globalAlpha = 0.62;
    ctx.strokeStyle = hi;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(ex, ey - 0.5, 4.1, 2.2, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Occasional dormant dry grass blades / sedge tips peeking out of thinner snow patches
  if ((kind === 'grass' && variant >= 1) || (kind === 'forest' && variant % 2 === 0)) {
    const tufts = kind === 'forest' ? 2 : 1 + (variant % 2);
    for (let i = 0; i < tufts; i++) {
      const tx = 6 + rng() * 20;
      const ty = 8 + rng() * 17;
      ctx.fillStyle = 'rgba(104, 124, 146, 0.35)';
      ctx.fillRect(Math.floor(tx - 2), Math.floor(ty + 1), 5, 2);
      ctx.strokeStyle = kind === 'forest' ? '#5e564a' : '#736d5d';
      ctx.lineWidth = 1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx, ty + 1.5);
      ctx.lineTo(tx - 1.8, ty - 2.2);
      ctx.moveTo(tx, ty + 1.5);
      ctx.lineTo(tx + 0.4, ty - 2.8);
      ctx.moveTo(tx, ty + 1.5);
      ctx.lineTo(tx + 2.1, ty - 1.6);
      ctx.stroke();
      // Tiny dusting of snow on base of dry grass
      ctx.fillStyle = 'rgba(230, 242, 252, 0.85)';
      ctx.fillRect(Math.floor(tx - 1), Math.floor(ty + 0.5), 3, 1);
    }
  }

  return c;
}

/** Realistic frozen packed-earth & patchy snow-slush Winter dirt tile. */
function drawWinterDirtTile(variant: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const rng = createRng(6300 + variant * 67);

  // Damp frozen brown-slate soil base
  ctx.fillStyle = '#7e766f';
  ctx.fillRect(0, 0, 32, 32);

  // Uneven compacted dark soil & frosted grey-brown patches
  ctx.globalAlpha = 0.65;
  for (let i = 0; i < 6; i++) {
    drawOval(ctx, rng() * 32, rng() * 32, 4.5 + rng() * 4.5, 2.8 + rng() * 2.5, i % 2 === 0 ? '#69615a' : '#908880');
  }

  // Organic patchy drifted snow lingering across the frozen dirt edges & hollows
  ctx.globalAlpha = 0.84;
  const snowPatches = 3 + (variant % 2);
  for (let i = 0; i < snowPatches; i++) {
    const sx = 3 + rng() * 26;
    const sy = 3 + rng() * 26;
    const rx = 4.6 + rng() * 4.2;
    const ry = 2.6 + rng() * 2.4;
    ctx.fillStyle = '#a4bacd';
    ctx.beginPath();
    ctx.ellipse(sx + 0.6, sy + 0.8, rx, ry, rng() * 0.6 - 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cde0ef';
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx * 0.86, ry * 0.8, rng() * 0.6 - 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny frosted gravel pebbles for grounded realism
  ctx.globalAlpha = 0.72;
  for (let i = 0; i < 8; i++) {
    const px = Math.floor(rng() * 28) + 2;
    const py = Math.floor(rng() * 28) + 2;
    ctx.fillStyle = i % 3 === 0 ? '#c3d3e2' : '#57504a';
    ctx.fillRect(px, py, i % 2 === 0 ? 2 : 1, 1);
  }
  ctx.globalAlpha = 1;
  return c;
}

function drawTilledTile(watered: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const bg = watered ? '#5b3f2b' : '#8d6846';
  const ridge = watered ? '#6e4d35' : '#a87d56';
  const furrow = watered ? '#432d1e' : '#6f4e33';
  const hi = watered ? '#815d41' : '#be956d';
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 32, 32);
  fillRoundRect(ctx, 1, 1, 30, 30, 3, furrow);
  for (let r = 0; r < 4; r++) {
    const y = 3 + r * 7;
    fillRoundRect(ctx, 2, y, 28, 4.8, 2, ridge);
    fillRoundRect(ctx, 4, y + 0.8, 12, 1.5, 0.8, hi);
  }
  return c;
}

function drawRuinsTile(variant: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  ctx.fillStyle = '#4e5957';
  ctx.fillRect(0, 0, 32, 32);
  fillRoundRect(ctx, 1, 1, 14, 14, 2, '#788682', OUTLINE_STONE, 0.8);
  fillRoundRect(ctx, 17, 1, 14, 14, 2, '#6f7e7a', OUTLINE_STONE, 0.8);
  fillRoundRect(ctx, 1, 17, 14, 14, 2, '#6b7975', OUTLINE_STONE, 0.8);
  fillRoundRect(ctx, 17, 17, 14, 14, 2, '#7e8c88', OUTLINE_STONE, 0.8);
  fillRoundRect(ctx, 2.5, 2.2, 11, 2.2, 1, '#98a6a2');
  fillRoundRect(ctx, 18.5, 18.2, 11, 2.2, 1, '#98a6a2');
  if (variant % 2 === 0) {
    drawOval(ctx, 15.5, 7, 3.2, 2.6, '#5c8a56');
    drawOval(ctx, 15, 6.2, 1.8, 1.4, '#7eae6d');
  } else {
    ctx.strokeStyle = '#6ec6c9';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(5, 8);
    ctx.lineTo(11, 8);
    ctx.moveTo(20, 24);
    ctx.lineTo(26, 24);
    ctx.stroke();
  }
  return c;
}

function drawBridgeTile(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  ctx.fillStyle = '#5b3f2b';
  ctx.fillRect(0, 0, 32, 32);
  for (let y = 0; y < 32; y += 8) {
    fillRoundRect(ctx, 1, y + 1, 30, 6.2, 1.2, y % 16 === 0 ? '#a8784c' : '#9c6e45', OUTLINE_WARM, 0.7);
    fillRoundRect(ctx, 2, y + 1.6, 28, 1.5, 0.8, '#c59668');
    drawOval(ctx, 4, y + 4, 0.9, 0.9, '#4c3424');
    drawOval(ctx, 28, y + 4, 0.9, 0.9, '#4c3424');
  }
  fillRoundRect(ctx, 0, 0, 2.6, 32, 1, '#6f4c31');
  fillRoundRect(ctx, 29.4, 0, 2.6, 32, 1, '#6f4c31');
  return c;
}

function drawStoneFloorTile(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  ctx.fillStyle = '#6c7470';
  ctx.fillRect(0, 0, 32, 32);
  const stones = [
    [1, 1, 14, 13],
    [17, 1, 14, 9],
    [17, 12, 14, 18],
    [1, 16, 14, 14],
  ];
  stones.forEach(([x, y, w, h], idx) => {
    fillRoundRect(ctx, x, y, w, h, 2.4, idx % 2 === 0 ? '#a0a9a5' : '#929b97', '#5a6360', 0.8);
    fillRoundRect(ctx, x + 1.5, y + 1.2, w - 3, 2.2, 1, '#bcc4c0');
  });
  return c;
}

function drawWaterFrame(frame: number, deep: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  ctx.fillStyle = deep ? '#35688f' : '#4f91ba';
  ctx.fillRect(0, 0, 32, 32);
  const baseMid = deep ? '#3f769f' : '#5ea0c9';
  const shimmer = deep ? '#76b0d6' : '#a9d5ec';
  const shift = frame * 8;
  ctx.strokeStyle = baseMid;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let row = 0; row < 3; row++) {
    const y = row * 10 + 5 + (row % 2) * 1.5;
    const x = (shift + row * 11) % 32;
    ctx.beginPath();
    ctx.moveTo(x - 4, y);
    ctx.quadraticCurveTo(x + 2, y - 2, x + 8, y);
    ctx.stroke();
  }
  ctx.strokeStyle = shimmer;
  ctx.lineWidth = 1.2;
  const r1x = (frame * 7 + 5) % 22;
  ctx.beginPath();
  ctx.moveTo(r1x, 8);
  ctx.quadraticCurveTo(r1x + 3, 6.2, r1x + 6, 8);
  const r2x = (frame * 5 + 14) % 22;
  ctx.moveTo(r2x, 22);
  ctx.quadraticCurveTo(r2x + 3.5, 20.5, r2x + 7, 22);
  ctx.stroke();
  return c;
}

function drawCanopyLobes(
  ctx: CanvasRenderingContext2D,
  pal: string[],
  outlineCol: string,
  blossomAccent?: string[]
): void {
  const lobes = [
    [18, 34, 13.5, 11.5],
    [46, 34, 13.5, 11.5],
    [32, 32, 21.5, 15.8],
    [22, 23, 13.0, 10.5],
    [42, 23, 13.0, 10.5],
    [32, 17, 15.5, 12.2],
  ];
  // Outer warm thin outline silhouette
  for (const [cx, cy, rx, ry] of lobes) {
    drawOval(ctx, cx, cy, rx + 1.4, ry + 1.4, outlineCol);
  }
  // Base deep shadow foliage band
  for (const [cx, cy, rx, ry] of lobes) {
    drawOval(ctx, cx, cy, rx, ry, pal[0]);
  }
  // Layered mid cel-shaded band shifted up-left toward sun
  for (const [cx, cy, rx, ry] of lobes) {
    drawOval(ctx, cx - 1.1, cy - 2.0, rx * 0.85, ry * 0.8, pal[1]);
  }
  // Textured leaf-cluster tufts (breaks flat ovals into painterly pixel clusters)
  const midTufts: [number, number, number, number][] = [
    [15, 29, 7.2, 5.2],
    [25, 25, 10.5, 7.8],
    [38, 26, 9.8, 7.4],
    [48, 30, 6.8, 4.8],
    [29, 16, 11.2, 8.2],
    [39, 18, 8.4, 6.2],
    [20, 19, 6.6, 5.2],
  ];
  for (const [tx, ty, rx, ry] of midTufts) {
    drawOval(ctx, tx, ty, rx, ry, pal[2]);
  }
  // Dark under-lobe shadow pockets for crisp depth
  const shadePockets: [number, number, number, number][] = [
    [22, 37, 6.0, 2.8],
    [35, 39, 7.5, 3.0],
    [45, 36, 5.2, 2.4],
    [27, 29, 4.2, 2.0],
  ];
  ctx.globalAlpha = 0.42;
  for (const [sx, sy, rx, ry] of shadePockets) {
    drawOval(ctx, sx, sy, rx, ry, outlineCol);
  }
  ctx.globalAlpha = 1;
  // Crisp sunlit top-left leaf clusters
  const hiTufts: [number, number, number, number][] = [
    [22, 19.5, 6.2, 4.0],
    [31, 12.2, 8.0, 4.4],
    [40, 15.8, 5.4, 3.2],
    [16.5, 26.5, 4.8, 3.1],
    [34.5, 23.0, 5.2, 3.0],
  ];
  for (const [hx, hy, rx, ry] of hiTufts) {
    drawOval(ctx, hx, hy, rx, ry, pal[3]);
  }
  // Specular sunlit crown tips
  drawOval(ctx, 27.5, 10.6, 4.4, 2.2, pal[4]);
  drawOval(ctx, 21.0, 18.2, 2.8, 1.6, pal[4]);
  drawOval(ctx, 38.8, 14.5, 2.5, 1.4, pal[4]);
  // Optional crisp blossom/flower speckles baked right into canopy
  if (blossomAccent && blossomAccent.length >= 2) {
    const spots: [number, number][] = [
      [18, 28], [26, 22], [35, 14], [43, 25], [30, 31],
      [21, 15], [40, 33], [14, 33], [33, 24],
    ];
    for (let i = 0; i < spots.length; i++) {
      const [bx, by] = spots[i];
      drawOval(ctx, bx, by, 2.2, 1.8, blossomAccent[i % blossomAccent.length]);
      drawOval(ctx, bx - 0.5, by - 0.5, 0.9, 0.8, '#fff7ef');
    }
  }
}

function drawOakTree(variant: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(64, 72);
  // Consistent directional soft shadow (bottom-right)
  drawOval(ctx, 35, 61, 19.5, 6.8, 'rgba(30, 44, 32, 0.3)');
  drawOval(ctx, 33, 60.5, 13.5, 4.8, 'rgba(26, 38, 28, 0.18)');
  // Flared warm roots tucking into grass
  fillRoundRect(ctx, 22, 56, 7, 5.5, 2.4, '#6e4a30', OUTLINE_WARM, 1.1);
  fillRoundRect(ctx, 35, 56, 7.5, 5.5, 2.4, '#5e3d28', OUTLINE_WARM, 1.1);
  // Rounded illustrated trunk with cel shading, bark ridges & warm outline
  fillRoundRect(ctx, 25, 38, 14, 24, 4, '#7d5639', OUTLINE_WARM, 1.3);
  fillRoundRect(ctx, 26.5, 39.5, 4.8, 21.5, 2, '#9e724e');
  fillRoundRect(ctx, 34.2, 39.5, 3.8, 21.5, 2, '#5c3c27');
  px(ctx, 29, 44, 1, 6, '#5c3c27');
  px(ctx, 32, 48, 1, 7, '#5c3c27');
  px(ctx, 27.5, 52, 1, 5, '#b0845c');
  // Small ground grass tufts at trunk base
  drawOval(ctx, 21.5, 60.5, 2.6, 1.6, '#4b7a45');
  drawOval(ctx, 42.5, 60.5, 2.6, 1.6, '#446f40');
  // Rich warm greens
  const pal =
    variant === 1
      ? ['#355f3e', '#4b8250', '#69a262', '#92c47a', '#bee09a']
      : ['#2f573a', '#43784c', '#5e965b', '#86b872', '#b3d790'];
  const blossoms = variant === 2 ? ['#f4c7d0', '#ffe3ea'] : undefined;
  drawCanopyLobes(ctx, pal, OUTLINE_FOLIAGE, blossoms);
  return c;
}

function drawPineTree(variant: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(56, 76);
  const dark = variant === 1 ? '#2e5148' : '#2a4c3f';
  const mid = variant === 1 ? '#3f6e60' : '#3b6855';
  const light = variant === 1 ? '#578b77' : '#51856a';
  const bright = variant === 1 ? '#79ad95' : '#73a684';
  drawOval(ctx, 31, 66, 16, 5.8, 'rgba(26, 40, 34, 0.3)');
  fillRoundRect(ctx, 21.5, 61.5, 4.5, 4.5, 1.8, '#5c3d28', OUTLINE_WARM, 0.9);
  fillRoundRect(ctx, 30, 61.5, 4.5, 4.5, 1.8, '#533624', OUTLINE_WARM, 0.9);
  fillRoundRect(ctx, 23, 50, 10, 17, 3, '#724f35', OUTLINE_WARM, 1.2);
  fillRoundRect(ctx, 24.5, 51, 3.8, 15, 1.5, '#946b4b');
  px(ctx, 28.5, 53, 1, 10, '#4f3522');
  const tiers = [
    { topY: 32, botY: 57, halfW: 22.5 },
    { topY: 18, botY: 42, halfW: 18.2 },
    { topY: 5, botY: 28, halfW: 13.2 },
  ];
  for (const tier of tiers) {
    ctx.beginPath();
    ctx.moveTo(28, tier.topY);
    ctx.quadraticCurveTo(28 + tier.halfW * 0.58, (tier.topY + tier.botY) * 0.5, 28 + tier.halfW, tier.botY - 3);
    ctx.quadraticCurveTo(28 + tier.halfW * 0.45, tier.botY + 5, 28, tier.botY + 2.5);
    ctx.quadraticCurveTo(28 - tier.halfW * 0.45, tier.botY + 5, 28 - tier.halfW, tier.botY - 3);
    ctx.quadraticCurveTo(28 - tier.halfW * 0.58, (tier.topY + tier.botY) * 0.5, 28, tier.topY);
    ctx.closePath();
    ctx.fillStyle = mid;
    ctx.fill();
    ctx.strokeStyle = OUTLINE_FOLIAGE;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Right shadow facet
    ctx.beginPath();
    ctx.moveTo(28, tier.topY + 2);
    ctx.lineTo(28 + tier.halfW - 2, tier.botY - 3);
    ctx.quadraticCurveTo(28 + tier.halfW * 0.35, tier.botY + 2, 28, tier.botY + 1);
    ctx.closePath();
    ctx.fillStyle = dark;
    ctx.globalAlpha = 0.58;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Top-left sunlit highlight facet
    ctx.beginPath();
    ctx.moveTo(28, tier.topY + 1.5);
    ctx.quadraticCurveTo(28 - tier.halfW * 0.48, (tier.topY + tier.botY) * 0.48, 28 - tier.halfW * 0.72, tier.botY - 4);
    ctx.quadraticCurveTo(28 - tier.halfW * 0.15, tier.botY - 1, 28 - 1, tier.topY + 6);
    ctx.closePath();
    ctx.fillStyle = light;
    ctx.fill();

    // Needle cluster highlights along bough rim
    drawOval(ctx, 24.5, tier.topY + 7.5, tier.halfW * 0.2, 2.5, bright);
    drawOval(ctx, 28 - tier.halfW * 0.45, tier.botY - 4.5, 3.8, 1.8, bright);
    drawOval(ctx, 28 + tier.halfW * 0.4, tier.botY - 4.5, 3.4, 1.7, dark);
  }
  return c;
}

function drawSeasonalOakTree(variant: number, season: Season): HTMLCanvasElement {
  if (season === 'Spring') return drawOakTree(variant);
  const [c, ctx] = makeCanvas(64, 72);
  const rng = createRng(5200 + variant * 131 + season.charCodeAt(0) * 17);
  drawOval(ctx, 35, 61, 18.5, 6.5, season === 'Winter' ? 'rgba(62, 82, 102, 0.24)' : 'rgba(54, 38, 24, 0.27)');
  fillRoundRect(ctx, 25, 39, 14, 23, 4, season === 'Winter' ? '#6d584b' : '#7a5236', OUTLINE_WARM, 1.3);
  fillRoundRect(ctx, 26.5, 40, 4.8, 20.5, 2, season === 'Winter' ? '#867062' : '#996a47');

  if (season === 'Winter') {
    // Graceful bare winter limbs with calm frosted slate-snow caps (no glare!)
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#5c493e';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(32, 42);
    ctx.quadraticCurveTo(22, 32, 16, 20);
    ctx.moveTo(32, 40);
    ctx.quadraticCurveTo(42, 30, 48, 18);
    ctx.moveTo(32, 38);
    ctx.lineTo(32, 14);
    ctx.stroke();

    ctx.strokeStyle = '#756053';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Soft calm snow cushions along upper branches
    drawOval(ctx, 18, 18, 8.5, 3.6, '#b8cad8');
    drawOval(ctx, 17.5, 17.2, 7.2, 2.8, '#dce7f0');
    drawOval(ctx, 46, 16.5, 8.5, 3.6, '#b8cad8');
    drawOval(ctx, 45.5, 15.8, 7.2, 2.8, '#dce7f0');
    drawOval(ctx, 32, 12.5, 10.5, 4.5, '#b8cad8');
    drawOval(ctx, 31.2, 11.4, 9, 3.4, '#e3edf5');
    return c;
  }

  // Flared roots & bark ridges matching spring oak
  fillRoundRect(ctx, 22, 56, 7, 5.5, 2.4, '#69452c', OUTLINE_WARM, 1.0);
  fillRoundRect(ctx, 35, 56, 7.5, 5.5, 2.4, '#5c3b25', OUTLINE_WARM, 1.0);
  px(ctx, 29, 44, 1, 6, '#4f3524');
  px(ctx, 32.5, 48, 1, 7, '#4f3524');
  const pal =
    season === 'Sakura'
      ? variant === 1
        ? ['#5c3b6e', '#8c5ba6', '#b882d1', '#dab3eb', '#f5e4ff'] // Purple / lavender sakura!
        : variant === 2
          ? ['#823d58', '#c46488', '#e893b2', '#f8bfd4', '#ffe9f1'] // Blush sakura
          : ['#8c425e', '#cf688b', '#ed96b4', '#fac1d4', '#ffebf2'] // Classic rose-pink sakura
      : season === 'Summer'
        ? ['#2a5736', '#3e7845', '#5b9e56', '#84c26b', '#addb8d']
        : variant === 1
          ? ['#75361d', '#a64d24', '#cd7030', '#e39e46', '#f2c872']
          : ['#693b1f', '#965626', '#be7d30', '#dbae4e', '#edd07c'];
  const outlineCol =
    season === 'Autumn'
      ? OUTLINE_AUTUMN
      : season === 'Sakura'
        ? variant === 1
          ? '#402652'
          : '#5e283e'
        : OUTLINE_FOLIAGE;
  const blossomAcc =
    season === 'Sakura'
      ? variant === 1
        ? ['#f0d6ff', '#d49df0']
        : ['#ffe4ee', '#f59ebb']
      : undefined;
  drawCanopyLobes(ctx, pal, outlineCol, blossomAcc);

  if (season === 'Autumn' || season === 'Sakura') {
    for (let i = 0; i < (season === 'Sakura' ? 9 : 6); i++) {
      ctx.save();
      ctx.translate(14 + rng() * 36, 57 + rng() * 7);
      ctx.rotate(rng() * Math.PI);
      const col =
        season === 'Sakura'
          ? variant === 1
            ? i % 3 === 0 ? '#dfb3f5' : i % 3 === 1 ? '#f5e0ff' : '#b77dd1'
            : i % 3 === 0 ? '#f7b2c8' : i % 3 === 1 ? '#ffe0ea' : '#e082a0'
          : i % 2 === 0 ? '#cc6c33' : '#dfa944';
      drawOval(ctx, 0, 0, 2.6, 1.35, col);
      ctx.restore();
    }
  }
  return c;
}

function drawWinterPineTree(variant: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(56, 76);
  const base = drawPineTree(variant);
  ctx.drawImage(base, 0, 0);
  // Subtle calm cool-slate tint + soft snow caps along tier tops
  drawOval(ctx, 28, 11, 7.5, 3.2, '#b9cbd9');
  drawOval(ctx, 27.5, 10, 6.2, 2.4, '#e0eaf2');
  drawOval(ctx, 28, 25, 13.5, 3.6, '#b9cbd9');
  drawOval(ctx, 27.2, 24, 11.5, 2.8, '#e0eaf2');
  drawOval(ctx, 28, 39, 17.5, 4, '#b9cbd9');
  drawOval(ctx, 27.2, 37.8, 15, 3, '#e0eaf2');
  return c;
}

function drawIceTile(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  ctx.fillStyle = '#97b8cc';
  ctx.fillRect(0, 0, 32, 32);
  fillRoundRect(ctx, 1, 1, 30, 30, 3, '#aecbe0');
  ctx.strokeStyle = '#d3e5f0';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, 9);
  ctx.lineTo(15, 5);
  ctx.moveTo(15, 22);
  ctx.lineTo(27, 17);
  ctx.stroke();
  ctx.strokeStyle = '#83a8bf';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(9, 13);
  ctx.lineTo(14, 16);
  ctx.lineTo(12, 21);
  ctx.stroke();
  return c;
}

function drawRock(variant: number, kind: 'stone' | 'crystal' | 'iron' | 'coal'): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  drawOval(ctx, 17.5, 24.5, 11.5, 4.2, 'rgba(34, 42, 46, 0.28)');
  drawOval(ctx, 16, 18.5, 12, 8.8, OUTLINE_STONE);
  drawOval(ctx, 16, 18.2, 10.6, 7.6, '#768188');
  drawOval(ctx, 14.2, 15.2, 8.5, 5.4, '#95a0a6');
  drawOval(ctx, 12.2, 13.0, 5.2, 2.6, '#bcc6cb');
  if (kind === 'stone' && variant === 1) {
    px(ctx, 8, 19, 5, 3, '#447a3f');
    px(ctx, 9, 18, 3, 2, '#6ca356');
  } else if (kind === 'crystal') {
    px(ctx, 11, 9, 4, 7, '#1d7591');
    px(ctx, 12, 8, 3, 7, '#4fd1f5');
    px(ctx, 12, 9, 1, 4, '#d6faff');
    px(ctx, 19, 12, 4, 5, '#1d7591');
    px(ctx, 20, 11, 3, 5, '#65e3d8');
  } else if (kind === 'iron') {
    px(ctx, 10, 13, 5, 4, '#8f5f3c');
    px(ctx, 11, 13, 3, 2, '#d19b6b');
    px(ctx, 18, 16, 5, 4, '#8f5f3c');
    px(ctx, 19, 16, 3, 2, '#d19b6b');
  } else if (kind === 'coal') {
    px(ctx, 10, 13, 5, 4, '#1b1d24');
    px(ctx, 11, 13, 2, 2, '#3d4252');
    px(ctx, 17, 16, 5, 4, '#1b1d24');
    px(ctx, 18, 16, 2, 2, '#3d4252');
  }
  return c;
}

function drawBerryBush(full: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  drawOval(ctx, 16.8, 24.8, 12, 4.6, 'rgba(26, 40, 30, 0.3)');
  // Rich scalloped leaf cluster silhouette
  const lobes: [number, number, number, number][] = [
    [10.2, 19.6, 6.6, 5.4],
    [21.8, 19.6, 6.6, 5.4],
    [16, 16.8, 9.8, 7.6],
    [13.0, 14.0, 5.8, 4.8],
    [19.2, 14.4, 5.6, 4.6],
  ];
  for (const [lx, ly, rx, ry] of lobes) {
    drawOval(ctx, lx, ly, rx + 1.1, ry + 1.1, OUTLINE_FOLIAGE);
  }
  for (const [lx, ly, rx, ry] of lobes) {
    drawOval(ctx, lx, ly, rx, ry, '#2f5e39');
  }
  drawOval(ctx, 15.5, 16.2, 8.6, 6.0, '#447e49');
  drawOval(ctx, 12.6, 14.2, 5.4, 3.6, '#62a15a');
  drawOval(ctx, 19.2, 15.0, 4.4, 2.9, '#559252');
  drawOval(ctx, 13.0, 12.4, 3.6, 2.1, '#8bc470');
  drawOval(ctx, 18.6, 13.0, 2.6, 1.5, '#7eb868');
  // Subtle lower twig/shadow flecks
  px(ctx, 11, 22, 2, 1, '#24472b');
  px(ctx, 18, 23, 3, 1, '#24472b');
  if (full) {
    for (const [bx, by] of [
      [10.2, 16.8],
      [15.4, 20.4],
      [21.2, 16.4],
      [16.8, 12.4],
      [12.4, 21.0],
      [21.6, 20.6],
      [13.0, 15.2],
    ]) {
      drawOval(ctx, bx, by, 2.25, 2.25, '#6e1c2b');
      drawOval(ctx, bx - 0.2, by - 0.2, 1.7, 1.7, '#d94558');
      drawOval(ctx, bx - 0.65, by - 0.65, 0.65, 0.55, '#ffc8d0');
    }
  }
  return c;
}

function drawChest(gold: boolean, opened: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 5, 24, 22, 5, 'rgba(20, 28, 18, 0.36)');
  const trim = gold ? '#f2c14e' : '#694429';
  const body = gold ? '#8c4b23' : '#9c6a3e';
  const hi = gold ? '#bd713a' : '#ba8550';
  px(ctx, 5, 12, 22, 14, '#2e1a0e');
  px(ctx, 6, 13, 20, 12, body);
  if (opened) {
    px(ctx, 6, 8, 20, 5, '#2e1a0e');
    px(ctx, 7, 9, 18, 3, body);
    px(ctx, 7, 14, 18, 4, '#24150c');
  } else {
    px(ctx, 6, 12, 20, 5, hi);
    px(ctx, 5, 16, 22, 2, '#2e1a0e');
  }
  px(ctx, 5, 12, 2, 14, trim);
  px(ctx, 25, 12, 2, 14, trim);
  px(ctx, 14, 15, 4, 5, trim);
  px(ctx, 15, 16, 2, 2, '#3b2414');
  return c;
}

function drawWorkbench(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 3, 24, 26, 5, 'rgba(20, 28, 18, 0.35)');
  px(ctx, 5, 16, 4, 11, '#52341d');
  px(ctx, 23, 16, 4, 11, '#52341d');
  px(ctx, 3, 9, 26, 9, '#3d2412');
  px(ctx, 4, 10, 24, 7, '#a87444');
  px(ctx, 4, 10, 24, 2, '#c9935f');
  // Small hammer & saw on bench
  px(ctx, 7, 12, 6, 2, '#694429');
  px(ctx, 12, 10, 3, 4, '#a2aeb5');
  px(ctx, 19, 12, 7, 2, '#dce6eb');
  return c;
}

function drawFurnaceFrame(frame: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 4, 24, 24, 6, 'rgba(18, 22, 22, 0.38)');
  px(ctx, 5, 7, 22, 20, '#3e444a');
  px(ctx, 6, 8, 20, 18, '#69727a');
  px(ctx, 8, 4, 16, 5, '#4b5259');
  px(ctx, 10, 2, 12, 4, '#2f3438');
  // Glowing furnace mouth
  px(ctx, 10, 16, 12, 9, '#241812');
  px(ctx, 11, 18, 10, 6, frame % 2 === 0 ? '#e35c22' : '#f27824');
  px(ctx, 13, 19, 6, 4, '#ffd452');
  return c;
}

function drawCookingStation(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 4, 24, 24, 5, 'rgba(18, 22, 22, 0.34)');
  px(ctx, 5, 11, 22, 16, '#42474a');
  px(ctx, 6, 12, 20, 14, '#7d5333');
  px(ctx, 5, 10, 22, 4, '#a8b2b8');
  // Simmering pot
  px(ctx, 9, 5, 14, 7, '#2d3338');
  px(ctx, 10, 6, 12, 5, '#4f585e');
  px(ctx, 11, 7, 10, 2, '#f0a646');
  return c;
}

function drawHouse(stone: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(64, 68);
  const wall = stone ? '#d2cdc2' : '#d8b080';
  const wallMid = stone ? '#bbb4a6' : '#c09260';
  const wallShade = stone ? '#8f8a80' : '#9c6e42';
  const roof = stone ? '#446078' : '#a84738';
  const roofHi = stone ? '#6283a0' : '#c9624f';
  const roofDk = stone ? '#2d4152' : '#782f25';
  const shutter = stone ? '#355469' : '#4a6b44';

  // Soft directional ambient ground shadow
  drawOval(ctx, 34.5, 61.5, 27, 6.4, 'rgba(26, 30, 26, 0.32)');
  // Stone porch step
  fillRoundRect(ctx, 23, 56.5, 18, 5, 1.6, '#9c968a', OUTLINE_STONE, 1);
  px(ctx, 25, 57.5, 14, 1.8, '#ccc6ba');

  // Textured warm walls with stone plinth base
  fillRoundRect(ctx, 9, 29, 46, 30, 2.8, wall, OUTLINE_WARM, 1.3);
  fillRoundRect(ctx, 10, 48, 44, 10, 1.2, wallShade);
  if (stone) {
    // Dressed cobblestone courses + corner quoins
    for (let ry = 31; ry < 56; ry += 6) {
      px(ctx, 10, ry + 5, 44, 1, 'rgba(64,58,52,0.22)');
      const off = ((ry / 6) | 0) % 2 === 0 ? 0 : 6;
      for (let rx = 10 + off; rx < 52; rx += 12) {
        px(ctx, rx, ry, 1, 5, 'rgba(64,58,52,0.2)');
        px(ctx, rx + 2, ry + 1, 5, 1, 'rgba(255,250,240,0.28)');
      }
    }
    px(ctx, 10, 30, 5, 27, wallMid);
    px(ctx, 49, 30, 5, 27, wallMid);
  } else {
    // Warm timber plank siding + vertical oak corner beams
    for (let y = 33; y < 56; y += 4) {
      px(ctx, 10, y, 44, 1, 'rgba(72,46,24,0.18)');
      px(ctx, 10, y + 1, 44, 1, 'rgba(255,232,196,0.18)');
    }
    // Stone foundation band along bottom of wood cottage
    px(ctx, 10, 51, 44, 7, '#8c8578');
    for (let sx = 12; sx < 52; sx += 9) {
      px(ctx, sx, 51, 1, 7, '#5c564d');
      px(ctx, sx + 2, 52, 4, 1.5, '#b8b0a2');
    }
    // Half-timbered framing
    px(ctx, 10, 29, 3.6, 22, '#694426');
    px(ctx, 50.4, 29, 3.6, 22, '#694426');
    px(ctx, 10, 32, 44, 2.2, '#694426');
  }
  // Eave contact shadow under roof
  px(ctx, 9, 29.5, 46, 3.5, 'rgba(32, 22, 16, 0.34)');

  // Arched cottage door + brass knob + warm transom accent
  fillRoundRect(ctx, 25, 39.5, 14, 18.5, 4, '#6b4225', OUTLINE_WARM, 1.15);
  fillRoundRect(ctx, 26.8, 41, 4.8, 15.5, 1.5, '#8a5b36');
  px(ctx, 32.2, 42, 1, 13.5, '#472a15');
  drawOval(ctx, 35.8, 49.5, 1.3, 1.3, '#f0ca68');
  // Small integrated iron lantern bracket right beside door
  px(ctx, 39.2, 41.5, 3.2, 1.2, '#3d3632');
  fillRoundRect(ctx, 40.4, 42.5, 3.8, 4.6, 1.0, '#ffdf7c', '#2e241d', 0.8);
  px(ctx, 41.4, 43.4, 1.6, 2.2, '#fff9d6');

  // Shuttered mullion windows with Pelican Town-style flower boxes
  for (const wx of [13.5, 41.5]) {
    // Shutters
    px(ctx, wx - 2.6, 37.2, 2.6, 9.6, shutter);
    px(ctx, wx + 9, 37.2, 2.6, 9.6, shutter);
    // Warm lit glass
    fillRoundRect(ctx, wx, 37, 9, 9.2, 1.8, '#f5d882', OUTLINE_WARM, 1.1);
    fillRoundRect(ctx, wx + 1, 38, 3.5, 3.4, 0.8, '#fff5cc');
    px(ctx, wx + 4, 37.5, 1, 8.2, '#69452a');
    px(ctx, wx + 0.5, 41.5, 8, 1, '#69452a');
    // Flower box with lush green leaves & tiny warm blossoms
    fillRoundRect(ctx, wx - 1, 45.8, 11, 3.4, 0.9, '#6e4526', OUTLINE_WARM, 0.8);
    drawOval(ctx, wx + 2, 45.6, 2.6, 1.7, '#437d41');
    drawOval(ctx, wx + 7, 45.6, 2.6, 1.7, '#4d8c49');
    drawOval(ctx, wx + 4.5, 45.2, 2.5, 1.6, '#5ea155');
    px(ctx, wx + 1.5, 44.6, 1.6, 1.6, '#f26a7e');
    px(ctx, wx + 5.2, 44.2, 1.6, 1.6, '#ffd659');
    px(ctx, wx + 7.6, 44.8, 1.5, 1.5, '#f498b8');
  }

  // Climbing ivy vines creeping up the left corner for cozy handcrafted charm
  for (const [vx, vy, vr] of [[11, 52, 2.4], [10.6, 47, 2.2], [11.8, 42.5, 2.1], [10.4, 37, 2.0], [12.2, 33, 2.2]]) {
    drawOval(ctx, vx, vy, vr, vr * 0.78, '#366639');
    drawOval(ctx, vx - 0.5, vy - 0.5, vr * 0.58, vr * 0.48, '#66a85c');
  }

  // Pitched shingle roof (clipped staggered ceramic/slate tiles!)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(32, 3.5);
  ctx.lineTo(61.5, 30);
  ctx.quadraticCurveTo(32, 33.5, 2.5, 30);
  ctx.closePath();
  ctx.fillStyle = roof;
  ctx.fill();
  ctx.clip();

  // Staggered pixel-art roof tile courses
  for (let row = 0; row < 8; row++) {
    const ry = 5 + row * 3.5;
    const alt = row % 2 === 0 ? 0 : 3.5;
    px(ctx, 2, ry + 2.8, 60, 1, roofDk);
    for (let tx = 2 + alt; tx < 62; tx += 7) {
      px(ctx, tx, ry, 1, 3, roofDk);
      if ((tx + row * 3) % 11 === 0) {
        px(ctx, tx + 1, ry + 0.5, 5, 2, roofHi);
      }
    }
  }
  // Shaded right slope & sunlit left slope
  ctx.beginPath();
  ctx.moveTo(32, 4);
  ctx.lineTo(61.5, 30);
  ctx.lineTo(32, 33);
  ctx.closePath();
  ctx.fillStyle = roofDk;
  ctx.globalAlpha = 0.34;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(32, 4);
  ctx.lineTo(3, 30);
  ctx.lineTo(24, 30);
  ctx.closePath();
  ctx.fillStyle = roofHi;
  ctx.globalAlpha = 0.28;
  ctx.fill();
  ctx.globalAlpha = 1;
  // Subtle mossy shingle accent patch
  drawOval(ctx, 18, 25, 4.5, 2.0, 'rgba(92, 138, 72, 0.55)');
  ctx.restore();

  // Warm roof outline & ridge timber cap
  ctx.beginPath();
  ctx.moveTo(32, 3.5);
  ctx.lineTo(61.5, 30);
  ctx.quadraticCurveTo(32, 33.5, 2.5, 30);
  ctx.closePath();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.45;
  ctx.stroke();
  px(ctx, 30.5, 3.5, 3, 2, '#f0d28b');

  // Textured brick/stone chimney with cap
  fillRoundRect(ctx, 43.5, 5.5, 8.2, 12.5, 1.4, '#70777d', OUTLINE_STONE, 1.1);
  px(ctx, 44.5, 9, 6.2, 1, '#4c5257');
  px(ctx, 44.5, 13, 6.2, 1, '#4c5257');
  fillRoundRect(ctx, 42.2, 4, 10.8, 3.2, 1.2, '#99a1a8', OUTLINE_STONE, 1.0);
  return c;
}

function drawAbandonedHouse(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(64, 72);
  drawOval(ctx, 35, 62, 26.5, 6.4, 'rgba(26, 32, 26, 0.36)');
  fillRoundRect(ctx, 9, 30, 46, 30, 2.8, '#69584a', OUTLINE_WARM, 1.3);
  fillRoundRect(ctx, 10, 50, 44, 9, 1.6, '#4d4036');
  for (let y = 34; y < 56; y += 5) {
    px(ctx, 10, y, 44, 1, 'rgba(38,28,20,0.34)');
  }
  // Boarded dark windows with askew shutters
  for (const wx of [14, 41]) {
    fillRoundRect(ctx, wx, 38, 9, 9, 1.8, '#261f1a', OUTLINE_WARM, 1);
    fillRoundRect(ctx, wx - 1.2, 40.8, 11.4, 2.2, 0.7, '#7a634d');
    fillRoundRect(ctx, wx - 0.8, 44, 10.2, 1.8, 0.6, '#614e3c');
  }
  // Creaky openable doorway
  fillRoundRect(ctx, 25, 41, 14, 19, 3, '#211a15', OUTLINE_WARM, 1.1);
  fillRoundRect(ctx, 26.5, 42.5, 5.2, 16.5, 1.5, '#4b3b2f');
  // Sagging shingled mossy roof
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(31, 6);
  ctx.lineTo(60, 31);
  ctx.quadraticCurveTo(32, 34.5, 4, 30.5);
  ctx.closePath();
  ctx.fillStyle = '#4c463d';
  ctx.fill();
  ctx.clip();
  for (let row = 0; row < 7; row++) {
    px(ctx, 4, 8 + row * 3.6, 56, 1, '#2f2b25');
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(31, 6);
  ctx.lineTo(60, 31);
  ctx.quadraticCurveTo(32, 34.5, 4, 30.5);
  ctx.closePath();
  ctx.strokeStyle = '#332922';
  ctx.lineWidth = 1.35;
  ctx.stroke();
  // Soft moss clusters & creeping vines
  drawOval(ctx, 16, 27.5, 6.4, 3.2, '#4d6f42');
  drawOval(ctx, 15, 26.5, 3.8, 1.8, '#6f965d');
  drawOval(ctx, 47, 29, 6.8, 3.4, '#47683e');
  drawOval(ctx, 22, 57, 5.2, 2.6, '#4d6d42');
  drawOval(ctx, 43, 56, 4.8, 2.5, '#46613c');
  for (const [vx, vy] of [[11, 34], [12, 39], [10.5, 44], [52, 36], [51, 42]]) {
    drawOval(ctx, vx, vy, 2.1, 1.6, '#42663a');
  }
  return c;
}

function drawFence(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  fillRoundRect(ctx, 2, 12, 28, 4.2, 1.5, '#9d7047', OUTLINE_WARM, 0.9);
  fillRoundRect(ctx, 2, 20, 28, 4.2, 1.5, '#8c613c', OUTLINE_WARM, 0.9);
  fillRoundRect(ctx, 5, 7, 5, 22, 1.8, '#855a36', OUTLINE_WARM, 1);
  fillRoundRect(ctx, 6, 8, 2, 19, 1, '#b6875c');
  fillRoundRect(ctx, 22, 7, 5, 22, 1.8, '#855a36', OUTLINE_WARM, 1);
  fillRoundRect(ctx, 23, 8, 2, 19, 1, '#b6875c');
  return c;
}

function drawStoneWall(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  drawOval(ctx, 16.5, 28, 14, 3.8, 'rgba(30, 36, 38, 0.28)');
  fillRoundRect(ctx, 1.5, 5.5, 29, 22.5, 3, '#7e888d', OUTLINE_STONE, 1.15);
  fillRoundRect(ctx, 2.5, 2.5, 7.5, 5.5, 1.8, '#879196', OUTLINE_STONE, 1);
  fillRoundRect(ctx, 22, 2.5, 7.5, 5.5, 1.8, '#879196', OUTLINE_STONE, 1);
  fillRoundRect(ctx, 2.8, 6.8, 26.4, 3.6, 1.4, '#b0babf');
  ctx.strokeStyle = 'rgba(54, 64, 68, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(2.5, 16);
  ctx.lineTo(29.5, 16);
  ctx.moveTo(14.5, 7);
  ctx.lineTo(14.5, 16);
  ctx.moveTo(21, 16);
  ctx.lineTo(21, 27);
  ctx.stroke();
  return c;
}

function drawWoodenWall(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 34);
  drawOval(ctx, 16.5, 30, 14, 3.8, 'rgba(34, 28, 20, 0.28)');
  for (let i = 0; i < 4; i++) {
    const x = 2.2 + i * 7;
    const hOff = i % 2;
    fillRoundRect(ctx, x, 5 + hOff, 6.2, 25 - hOff, 2.2, i % 2 === 0 ? '#8c5e3a' : '#9c6c43', OUTLINE_WARM, 1);
    fillRoundRect(ctx, x + 1, 6.2 + hOff, 2.2, 21 - hOff, 1, '#bc8b5c');
  }
  fillRoundRect(ctx, 1.5, 12.5, 29, 3.4, 1.2, '#694326', OUTLINE_WARM, 0.85);
  fillRoundRect(ctx, 1.5, 21.5, 29, 3.4, 1.2, '#694326', OUTLINE_WARM, 0.85);
  return c;
}

function drawGate(stone: boolean, open: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const stroke = stone ? OUTLINE_STONE : OUTLINE_WARM;
  const post = stone ? '#768287' : '#855936';
  const postHi = stone ? '#aab5ba' : '#b28256';
  const bar = stone ? '#8c969b' : '#a8784c';
  fillRoundRect(ctx, 1.5, 5.5, 6, 24, 2, post, stroke, 1);
  fillRoundRect(ctx, 2.5, 7, 2.2, 20, 1, postHi);
  fillRoundRect(ctx, 24.5, 5.5, 6, 24, 2, post, stroke, 1);
  fillRoundRect(ctx, 25.5, 7, 2.2, 20, 1, postHi);
  if (open) {
    fillRoundRect(ctx, 5.5, 10, 4, 18, 1.2, bar, stroke, 0.9);
    fillRoundRect(ctx, 22.5, 10, 4, 18, 1.2, bar, stroke, 0.9);
  } else {
    fillRoundRect(ctx, 7, 10, 8.6, 17, 1.5, bar, stroke, 0.95);
    fillRoundRect(ctx, 16.4, 10, 8.6, 17, 1.5, bar, stroke, 0.95);
    fillRoundRect(ctx, 8, 11, 16, 2.4, 1, stone ? '#bcc7cc' : '#cc9963');
    drawOval(ctx, 16, 18.5, 2.2, 2.2, '#e3be5d');
  }
  return c;
}

function drawWatchtower(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(56, 76);
  drawOval(ctx, 29, 67, 19.5, 5.6, 'rgba(30, 34, 28, 0.3)');
  fillRoundRect(ctx, 12, 33, 6, 36, 2, '#7d5232', OUTLINE_WARM, 1.1);
  fillRoundRect(ctx, 13.2, 34, 2.4, 33, 1, '#a6744c');
  fillRoundRect(ctx, 38, 33, 6, 36, 2, '#7d5232', OUTLINE_WARM, 1.1);
  fillRoundRect(ctx, 39.2, 34, 2.4, 33, 1, '#a6744c');
  // Cross braces
  ctx.strokeStyle = '#6d4528';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(15, 45);
  ctx.lineTo(41, 61);
  ctx.moveTo(41, 45);
  ctx.lineTo(15, 61);
  ctx.stroke();
  // Rounded lookout platform
  fillRoundRect(ctx, 7, 24.5, 42, 11, 2.5, '#9e6c42', OUTLINE_WARM, 1.2);
  fillRoundRect(ctx, 8.5, 25.5, 39, 3.6, 1.2, '#c4915e');
  fillRoundRect(ctx, 10.5, 10, 3.2, 16, 1, '#6f482b', OUTLINE_WARM, 0.9);
  fillRoundRect(ctx, 42.3, 10, 3.2, 16, 1, '#6f482b', OUTLINE_WARM, 0.9);
  // Smooth pitched crimson roof
  ctx.beginPath();
  ctx.moveTo(28, 2);
  ctx.lineTo(50, 15.5);
  ctx.quadraticCurveTo(28, 18.2, 6, 15.5);
  ctx.closePath();
  ctx.fillStyle = '#9c3e34';
  ctx.fill();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(28, 3.5);
  ctx.lineTo(11, 14.5);
  ctx.quadraticCurveTo(20, 14, 28, 8);
  ctx.closePath();
  ctx.fillStyle = '#be594b';
  ctx.fill();
  return c;
}

function drawDefensiveSpikes(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  drawOval(ctx, 16, 25, 13, 3.5, 'rgba(30, 34, 24, 0.25)');
  fillRoundRect(ctx, 3, 21, 26, 5.5, 2, '#694426', OUTLINE_WARM, 0.9);
  for (const sx of [6, 12, 18, 24]) {
    ctx.beginPath();
    ctx.moveTo(sx - 2.2, 23);
    ctx.lineTo(sx, 7.5);
    ctx.lineTo(sx + 2.2, 23);
    ctx.closePath();
    ctx.fillStyle = '#a07044';
    ctx.fill();
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx - 1, 12);
    ctx.lineTo(sx, 7.5);
    ctx.lineTo(sx + 1, 12);
    ctx.closePath();
    ctx.fillStyle = '#ced8dc';
    ctx.fill();
  }
  return c;
}

function drawBench(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  drawOval(ctx, 16.5, 24.5, 13.5, 3.6, 'rgba(34, 30, 22, 0.28)');
  fillRoundRect(ctx, 5.5, 18, 3.6, 8, 1.4, '#6b4528', OUTLINE_WARM, 0.95);
  fillRoundRect(ctx, 22.9, 18, 3.6, 8, 1.4, '#6b4528', OUTLINE_WARM, 0.95);
  // Backrest plank with gentle curve
  fillRoundRect(ctx, 2.5, 10.5, 27, 5.2, 2, '#8d5f38', OUTLINE_WARM, 1.05);
  fillRoundRect(ctx, 4, 11.4, 24, 1.8, 0.9, '#b8885a');
  // Seat plank with grain line
  fillRoundRect(ctx, 1.8, 16, 28.4, 5.4, 2, '#a37145', OUTLINE_WARM, 1.05);
  fillRoundRect(ctx, 3.2, 16.9, 25.6, 2.0, 0.9, '#cc9d6c');
  ctx.strokeStyle = 'rgba(71, 46, 33, 0.22)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(5, 19.6);
  ctx.lineTo(27, 19.6);
  ctx.stroke();
  return c;
}

function drawBonfireFrame(frame: number, lit: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(44, 44);
  drawOval(ctx, 22.5, 29, 16.5, 8.2, 'rgba(30, 26, 22, 0.34)');
  drawOval(ctx, 22, 27.5, 13.5, 6.8, '#46382f');
  // Circular ring of rounded river stones
  const stones: [number, number, number, number][] = [
    [9.5, 26.5, 4.4, 3.4],
    [14.5, 32.5, 4.6, 3.5],
    [22, 34.2, 4.8, 3.6],
    [29.5, 32.2, 4.6, 3.5],
    [34.5, 26.5, 4.4, 3.4],
    [30.5, 21.2, 4.2, 3.1],
    [22, 19.8, 4.4, 3.2],
    [13.5, 21.2, 4.2, 3.1],
  ];
  for (const [sx, sy, rx, ry] of stones) {
    drawOval(ctx, sx, sy, rx + 0.8, ry + 0.8, OUTLINE_STONE);
    drawOval(ctx, sx, sy, rx, ry, '#737d82');
    drawOval(ctx, sx - 0.8, sy - 0.8, rx * 0.56, ry * 0.52, '#a3aeb3');
  }
  // Crossed timber logs
  ctx.save();
  ctx.translate(22, 27);
  for (const ang of [-0.42, 0.42]) {
    ctx.save();
    ctx.rotate(ang);
    fillRoundRect(ctx, -10.5, -2.5, 21, 5, 2, lit ? '#784b2a' : '#534d4a', OUTLINE_WARM, 1);
    fillRoundRect(ctx, -9, -1.6, 18, 1.8, 0.8, lit ? '#a36e42' : '#706a66');
    ctx.restore();
  }
  ctx.restore();
  if (lit) {
    const sway = (frame - 1) * 1.4;
    // Outer ember flame
    ctx.beginPath();
    ctx.moveTo(13, 27);
    ctx.quadraticCurveTo(10, 17, 22 + sway, 5.5);
    ctx.quadraticCurveTo(34, 17, 31, 27);
    ctx.quadraticCurveTo(22, 31, 13, 27);
    ctx.closePath();
    ctx.fillStyle = '#d95826';
    ctx.fill();
    // Mid warm orange flame
    ctx.beginPath();
    ctx.moveTo(15.5, 26.8);
    ctx.quadraticCurveTo(14.5, 18, 22 + sway * 1.2, 10);
    ctx.quadraticCurveTo(29.5, 18, 28.5, 26.8);
    ctx.quadraticCurveTo(22, 29.5, 15.5, 26.8);
    ctx.closePath();
    ctx.fillStyle = '#f2932b';
    ctx.fill();
    // Golden core
    drawOval(ctx, 22 + sway * 0.5, 23.2, 5.2, 6.2, '#ffd666');
    drawOval(ctx, 22 + sway * 0.3, 24.4, 2.8, 3.6, '#fff4bf');
  } else {
    drawOval(ctx, 22, 26.5, 6.8, 3.4, '#5e5a57');
    drawOval(ctx, 21.5, 25.8, 3.8, 1.8, '#827e7b');
  }
  return c;
}

function drawTorchFrame(frame: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 36);
  drawOval(ctx, 16, 30, 5.5, 2.4, 'rgba(28, 26, 22, 0.28)');
  fillRoundRect(ctx, 14, 14, 4, 16.5, 1.6, '#754b2c', OUTLINE_WARM, 0.9);
  fillRoundRect(ctx, 15, 15, 1.5, 13, 0.8, '#a8764b');
  const s = (frame % 2) * 1.2 - 0.6;
  ctx.beginPath();
  ctx.moveTo(12, 15);
  ctx.quadraticCurveTo(11, 9, 16 + s, 4.5);
  ctx.quadraticCurveTo(21, 9, 20, 15);
  ctx.closePath();
  ctx.fillStyle = '#e66326';
  ctx.fill();
  drawOval(ctx, 16 + s * 0.5, 12.2, 3, 4, '#ffca4d');
  drawOval(ctx, 16 + s * 0.3, 12.8, 1.5, 2.1, '#fff6c2');
  return c;
}

function drawLamp(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 44);
  drawOval(ctx, 16.5, 39.2, 7.2, 2.9, 'rgba(22, 26, 28, 0.34)');
  // Stone pedestal foot
  fillRoundRect(ctx, 10.6, 34.4, 10.8, 5.0, 1.6, '#757d85', OUTLINE_STONE, 1);
  px(ctx, 11.8, 35.2, 8.4, 1.2, '#a7b0b8');
  // Wrought-iron post with subtle collar highlight
  fillRoundRect(ctx, 14.2, 14.5, 3.6, 21, 1.2, '#3d444a', OUTLINE_STONE, 0.95);
  px(ctx, 15.0, 16, 1.2, 18, '#626c75');
  fillRoundRect(ctx, 12.6, 14.2, 6.8, 2.2, 0.8, '#4e565e', OUTLINE_STONE, 0.8);
  // Warm glass lantern housing with iron mullions
  fillRoundRect(ctx, 10.8, 5.5, 10.4, 9.6, 2.4, '#f7d36a', OUTLINE_STONE, 1.1);
  fillRoundRect(ctx, 12.8, 7.2, 6.4, 6.0, 1.4, '#fff8d4');
  px(ctx, 15.5, 6.2, 1, 8.2, 'rgba(54, 48, 42, 0.45)');
  // Peaked iron lantern cap & finial
  fillRoundRect(ctx, 9.2, 3.6, 13.6, 2.8, 1.2, '#434b54', OUTLINE_STONE, 0.9);
  fillRoundRect(ctx, 14.2, 1.6, 3.6, 2.4, 1, '#58626d', OUTLINE_STONE, 0.7);
  return c;
}

function drawRuinPillar(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(36, 48);
  drawOval(ctx, 18.8, 41.5, 12, 4.2, 'rgba(24, 32, 30, 0.3)');
  fillRoundRect(ctx, 9, 10, 18, 31, 2.8, '#7e8e8a', OUTLINE_STONE, 1.15);
  fillRoundRect(ctx, 10.6, 11.5, 5.2, 28, 1.5, '#a2b2ad');
  fillRoundRect(ctx, 7, 35.5, 22, 6.2, 2, '#697873', OUTLINE_STONE, 1.05);
  fillRoundRect(ctx, 7, 7.5, 22, 5.6, 2, '#697873', OUTLINE_STONE, 1.05);
  fillRoundRect(ctx, 15.2, 18.2, 5.6, 8.2, 2, '#3fc9cf', '#255254', 0.8);
  drawOval(ctx, 18, 22, 1.5, 2.8, '#d4ffff');
  drawOval(ctx, 11.5, 30, 4.5, 2.6, '#588a54');
  return c;
}

function drawCropStage(cropId: CropId, stage: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const def = CROPS[cropId];
  if (stage === 0) {
    // Seeds
    for (const [x, y] of [
      [9, 14],
      [15, 18],
      [21, 13],
      [12, 22],
      [19, 21],
    ]) {
      px(ctx, x, y, 2, 2, '#e3cfa0');
    }
  } else if (stage === 1) {
    // Tiny sprout
    px(ctx, 15, 18, 2, 8, '#3a7d39');
    px(ctx, 12, 16, 4, 3, '#69bd53');
    px(ctx, 17, 17, 4, 3, '#69bd53');
  } else if (stage === 2) {
    // Leafy growing bush
    px(ctx, 10, 14, 12, 12, '#2d6b34');
    px(ctx, 11, 11, 10, 11, '#4ca346');
    px(ctx, 12, 12, 5, 4, '#83d160');
  } else {
    // Ripe harvestable!
    px(ctx, 8, 14, 16, 12, '#2c6932');
    px(ctx, 9, 11, 14, 12, '#4ea345');
    if (cropId === 'wheat') {
      for (let x = 9; x <= 21; x += 4) {
        px(ctx, x, 6, 3, 19, def.color);
        px(ctx, x + 1, 6, 1, 9, def.accentColor);
      }
    } else if (cropId === 'pumpkin') {
      drawOval(ctx, 16, 20, 9, 7, def.color);
      px(ctx, 15, 11, 2, 4, '#4e7d34');
      px(ctx, 11, 17, 3, 5, def.accentColor);
    } else if (cropId === 'sunflower') {
      px(ctx, 15, 14, 2, 14, '#3d7d34');
      drawOval(ctx, 16, 11, 7, 7, def.color);
      drawOval(ctx, 16, 11, 4, 4, def.accentColor);
    } else if (cropId === 'corn') {
      px(ctx, 10, 8, 4, 18, '#4e913d');
      px(ctx, 18, 9, 4, 17, '#4e913d');
      px(ctx, 13, 10, 5, 10, def.color);
      px(ctx, 14, 11, 2, 6, '#fff09e');
    } else {
      for (const [bx, by] of [
        [10, 14],
        [17, 13],
        [13, 20],
        [20, 19],
      ]) {
        px(ctx, bx, by, 4, 4, def.color);
        px(ctx, bx, by, 2, 2, def.accentColor);
      }
    }
  }
  return c;
}

function drawItemIcon(item: ItemId): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(24, 24);
  const def = ITEMS[item];
  switch (item) {
    case 'wood':
      px(ctx, 4, 10, 15, 7, '#5c3a1f');
      px(ctx, 5, 11, 13, 5, '#8a5b32');
      px(ctx, 5, 11, 13, 2, '#ad7847');
      px(ctx, 16, 10, 4, 7, '#d9b17b');
      break;
    case 'wood_plank':
      px(ctx, 3, 7, 18, 5, '#8a5b32');
      px(ctx, 4, 8, 16, 2, '#bf8952');
      px(ctx, 3, 13, 18, 5, '#7a4f2c');
      px(ctx, 4, 14, 16, 2, '#b07b48');
      break;
    case 'wood_stick':
      px(ctx, 5, 16, 4, 3, '#7a4f2c');
      px(ctx, 8, 13, 4, 4, '#99653a');
      px(ctx, 11, 10, 4, 4, '#ad7847');
      px(ctx, 14, 6, 4, 5, '#8a5b32');
      break;
    case 'stone':
      px(ctx, 5, 10, 14, 9, '#454e54');
      px(ctx, 6, 8, 12, 10, '#78828a');
      px(ctx, 7, 8, 8, 5, '#a8b2ba');
      break;
    case 'fiber':
      px(ctx, 7, 9, 3, 10, '#367534');
      px(ctx, 11, 6, 3, 13, '#4da143');
      px(ctx, 15, 8, 3, 11, '#367534');
      px(ctx, 10, 13, 5, 2, '#9ed16b');
      break;
    case 'rope':
      drawOval(ctx, 12, 12, 7, 6, '#9c7844');
      drawOval(ctx, 12, 12, 4, 3, 'rgba(0,0,0,0)');
      px(ctx, 9, 10, 6, 4, '#d1ab6f');
      px(ctx, 10, 11, 4, 2, '#7d5c30');
      break;
    case 'iron_ore':
      drawOval(ctx, 12, 13, 7, 6, '#5c666e');
      px(ctx, 8, 10, 4, 4, '#b87e4d');
      px(ctx, 13, 13, 4, 4, '#d99e6b');
      break;
    case 'iron_ingot':
      px(ctx, 4, 10, 16, 8, '#5a6875');
      px(ctx, 6, 8, 12, 7, '#a7b6c4');
      px(ctx, 7, 9, 10, 2, '#e1ebf5');
      break;
    case 'coal':
      drawOval(ctx, 12, 13, 7, 6, '#1e2029');
      px(ctx, 9, 10, 4, 3, '#424759');
      break;
    case 'crystal':
      px(ctx, 8, 7, 8, 12, '#1d6f87');
      px(ctx, 10, 4, 4, 15, '#42d1eb');
      px(ctx, 10, 6, 2, 7, '#e0fdff');
      break;
    case 'slime_gel':
      drawOval(ctx, 12, 13, 7, 6, '#2da852');
      px(ctx, 9, 10, 4, 3, '#a6ffd0');
      break;
    case 'bone':
      px(ctx, 6, 10, 12, 4, '#ded7c5');
      px(ctx, 4, 8, 4, 4, '#f2ede1');
      px(ctx, 4, 12, 4, 4, '#ded7c5');
      px(ctx, 16, 8, 4, 4, '#f2ede1');
      px(ctx, 16, 12, 4, 4, '#ded7c5');
      break;
    case 'spirit_essence':
      drawOval(ctx, 12, 12, 7, 7, '#2da8b3');
      drawOval(ctx, 12, 11, 5, 5, '#72f7fa');
      px(ctx, 11, 9, 2, 3, '#ffffff');
      break;
    case 'leather':
      px(ctx, 5, 6, 14, 12, '#694026');
      px(ctx, 6, 7, 12, 10, '#9e663d');
      px(ctx, 8, 9, 8, 6, '#b57b4e');
      break;
    case 'fertilizer':
      px(ctx, 5, 7, 14, 13, '#5c3c22');
      px(ctx, 6, 8, 12, 11, '#8c613b');
      px(ctx, 9, 11, 6, 4, '#6eb854');
      break;
    case 'berry':
      px(ctx, 7, 9, 6, 6, '#9e1c34');
      px(ctx, 8, 9, 4, 4, '#e63c5a');
      px(ctx, 12, 11, 6, 6, '#e63c5a');
      px(ctx, 10, 6, 4, 3, '#488f41');
      break;
    case 'apple':
      px(ctx, 6, 8, 12, 11, '#9e2626');
      px(ctx, 7, 7, 10, 10, '#e3423d');
      px(ctx, 8, 8, 3, 4, '#ff9c8c');
      px(ctx, 11, 4, 2, 4, '#5e3c22');
      break;
    case 'wildflower':
      px(ctx, 11, 13, 2, 7, '#3c7a38');
      px(ctx, 7, 7, 10, 6, '#ffd954');
      px(ctx, 9, 5, 6, 10, '#ffd954');
      px(ctx, 10, 8, 4, 4, '#e68c1e');
      break;
    case 'mushroom':
      px(ctx, 9, 13, 6, 7, '#e8d9be');
      px(ctx, 5, 7, 14, 7, '#d9483b');
      px(ctx, 8, 8, 2, 2, '#fff7e6');
      px(ctx, 14, 9, 2, 2, '#fff7e6');
      break;
    case 'raw_fish':
    case 'rare_fish': {
      const col = item === 'rare_fish' ? '#f5b82e' : '#5ca8d6';
      const hi = item === 'rare_fish' ? '#fff0a1' : '#b8e4ff';
      drawOval(ctx, 13, 12, 7, 5, col);
      px(ctx, 4, 8, 4, 8, col);
      px(ctx, 15, 10, 2, 2, '#1f2933');
      px(ctx, 10, 9, 5, 2, hi);
      break;
    }
    case 'swamp_crab': {
      // Legs
      px(ctx, 4, 12, 3, 2, '#b83c1b');
      px(ctx, 5, 15, 3, 2, '#b83c1b');
      px(ctx, 17, 12, 3, 2, '#b83c1b');
      px(ctx, 16, 15, 3, 2, '#b83c1b');
      // Pincers
      px(ctx, 4, 7, 4, 4, '#d94d24');
      px(ctx, 5, 6, 2, 2, '#ff8e59');
      px(ctx, 16, 7, 4, 4, '#d94d24');
      px(ctx, 17, 6, 2, 2, '#ff8e59');
      // Carapace shell
      drawOval(ctx, 12, 13, 6.2, 4.6, '#cf4520');
      drawOval(ctx, 12, 12, 4.2, 2.5, '#f0713f');
      // Eyes
      px(ctx, 9, 8, 2, 2, '#1f1512');
      px(ctx, 13, 8, 2, 2, '#1f1512');
      break;
    }
    case 'cooked_fish':
      drawOval(ctx, 12, 12, 8, 5, '#b86c32');
      px(ctx, 4, 9, 4, 6, '#965122');
      px(ctx, 9, 10, 8, 2, '#e39a56');
      px(ctx, 11, 12, 6, 1, '#5e3416');
      break;
    case 'berry_juice':
    case 'tonic':
    case 'healing_potion': {
      const liq = item === 'berry_juice' ? '#e33b66' : item === 'tonic' ? '#4ed68e' : '#e64242';
      const hi = item === 'berry_juice' ? '#ffa6bd' : item === 'tonic' ? '#b8ffda' : '#ffb0b0';
      px(ctx, 9, 4, 6, 3, '#a67b4b');
      px(ctx, 10, 7, 4, 3, '#d6f0f2');
      px(ctx, 6, 10, 12, 10, liq);
      px(ctx, 8, 12, 3, 4, hi);
      break;
    }
    case 'vegetable_soup':
      px(ctx, 4, 12, 16, 7, '#694024');
      px(ctx, 5, 10, 14, 5, '#e89638');
      px(ctx, 8, 11, 3, 2, '#5aa346');
      px(ctx, 13, 12, 3, 2, '#e3423d');
      break;
    case 'corn_bread':
      px(ctx, 4, 10, 16, 9, '#a66d24');
      px(ctx, 5, 8, 14, 8, '#f0bf4d');
      px(ctx, 7, 9, 10, 2, '#ffe899');
      break;
    case 'wooden_axe':
    case 'stone_axe':
      px(ctx, 10, 8, 3, 13, '#7d5230');
      px(ctx, 10, 5, 9, 6, item === 'stone_axe' ? '#9ba7b0' : '#b8824d');
      px(ctx, 16, 6, 3, 5, item === 'stone_axe' ? '#e3ebf0' : '#d6a36b');
      break;
    case 'wooden_pickaxe':
    case 'stone_pickaxe':
      px(ctx, 10, 8, 3, 13, '#7d5230');
      px(ctx, 4, 6, 16, 3, item === 'stone_pickaxe' ? '#9ba7b0' : '#b8824d');
      px(ctx, 4, 7, 3, 4, item === 'stone_pickaxe' ? '#dce6eb' : '#9c6a3e');
      px(ctx, 17, 7, 3, 4, item === 'stone_pickaxe' ? '#dce6eb' : '#9c6a3e');
      break;
    case 'wooden_hoe':
      px(ctx, 10, 7, 3, 14, '#7d5230');
      px(ctx, 5, 6, 9, 3, '#b8824d');
      px(ctx, 5, 8, 3, 4, '#9c6a3e');
      break;
    case 'watering_can':
      px(ctx, 7, 10, 10, 9, '#5e88b0');
      px(ctx, 8, 11, 8, 3, '#8fb8de');
      px(ctx, 16, 12, 4, 2, '#4c7194');
      px(ctx, 5, 7, 9, 3, '#4c7194');
      break;
    case 'fishing_rod':
      px(ctx, 5, 17, 4, 4, '#7d5230');
      px(ctx, 8, 13, 3, 5, '#9c6a3e');
      px(ctx, 11, 9, 3, 5, '#ad7847');
      px(ctx, 14, 5, 3, 5, '#8a5b32');
      px(ctx, 17, 6, 1, 13, '#e8f5ff');
      break;
    case 'wooden_sword':
    case 'stone_sword':
    case 'crystal_blade': {
      const blade =
        item === 'crystal_blade' ? '#5ef2f5' : item === 'stone_sword' ? '#aebbc4' : '#bd8a52';
      const hi = item === 'crystal_blade' ? '#e3ffff' : '#edf4f7';
      px(ctx, 6, 15, 3, 4, '#5e3c20');
      px(ctx, 8, 13, 6, 2, '#e3be5d');
      px(ctx, 11, 8, 5, 6, blade);
      px(ctx, 15, 4, 4, 5, blade);
      px(ctx, 15, 5, 2, 4, hi);
      break;
    }
    case 'raw_meat':
      drawOval(ctx, 12, 12, 7, 5, '#b83232');
      drawOval(ctx, 11, 11, 5, 3, '#e35b5b');
      px(ctx, 12, 11, 4, 3, '#f5e8d8');
      break;
    case 'cooked_meat':
      drawOval(ctx, 12, 12, 7, 5, '#6e371b');
      drawOval(ctx, 11, 11, 5, 3, '#a85a2c');
      px(ctx, 9, 10, 4, 2, '#d98a4a');
      break;
    case 'campfire_kit':
      px(ctx, 5, 16, 14, 4, '#6e4526');
      px(ctx, 7, 10, 10, 8, '#eb6a1e');
      px(ctx, 9, 6, 6, 10, '#ffae2b');
      px(ctx, 10, 10, 4, 6, '#fff3a1');
      break;
    case 'large_bonfire_kit':
      px(ctx, 3, 16, 18, 5, '#5e3a1f');
      px(ctx, 5, 8, 14, 10, '#e34c19');
      px(ctx, 7, 4, 10, 12, '#ffae2b');
      px(ctx, 9, 8, 6, 7, '#fff7b8');
      break;
    case 'torch_kit':
      px(ctx, 10, 10, 4, 11, '#7a4e2a');
      px(ctx, 8, 4, 8, 7, '#ff8d24');
      px(ctx, 10, 5, 4, 4, '#fff7b8');
      break;
    case 'chest_kit':
      px(ctx, 4, 7, 16, 12, '#8c5b32');
      px(ctx, 4, 7, 16, 3, '#b88250');
      px(ctx, 10, 11, 4, 4, '#f0c55b');
      break;
    case 'workbench_kit':
      px(ctx, 3, 9, 18, 5, '#a87444');
      px(ctx, 5, 14, 3, 6, '#694429');
      px(ctx, 16, 14, 3, 6, '#694429');
      break;
    case 'furnace_kit':
      px(ctx, 5, 6, 14, 14, '#6b757d');
      px(ctx, 8, 13, 8, 5, '#eb6a1e');
      px(ctx, 10, 14, 4, 3, '#ffd954');
      break;
    case 'cooking_kit':
      px(ctx, 5, 11, 14, 9, '#7d5333');
      px(ctx, 7, 6, 10, 6, '#3d454a');
      px(ctx, 9, 7, 6, 2, '#f0a646');
      break;
    case 'wooden_house_kit':
    case 'stone_house_kit':
      px(ctx, 4, 11, 16, 10, item === 'stone_house_kit' ? '#8f999e' : '#b8834d');
      px(ctx, 2, 7, 20, 5, item === 'stone_house_kit' ? '#3d5870' : '#a83c32');
      px(ctx, 10, 15, 4, 6, '#5c3c22');
      px(ctx, 6, 13, 3, 3, '#ffe082');
      break;
    case 'wooden_fence_kit':
      px(ctx, 4, 9, 16, 3, '#9c6a3e');
      px(ctx, 4, 14, 16, 3, '#8a5b32');
      px(ctx, 5, 6, 4, 14, '#694429');
      px(ctx, 15, 6, 4, 14, '#694429');
      break;
    case 'wooden_wall_kit':
      px(ctx, 3, 6, 18, 14, '#5e3a1f');
      px(ctx, 4, 7, 4, 12, '#9c6a3e');
      px(ctx, 10, 7, 4, 12, '#8c5d36');
      px(ctx, 16, 7, 4, 12, '#9c6a3e');
      break;
    case 'stone_wall_kit':
      px(ctx, 3, 7, 18, 12, '#7c878d');
      px(ctx, 3, 7, 18, 3, '#b5bfc4');
      px(ctx, 3, 13, 18, 2, '#4d575c');
      break;
    case 'wooden_gate_kit':
    case 'stone_gate_kit': {
      const p = item === 'stone_gate_kit' ? '#5c666b' : '#5e3c20';
      const b = item === 'stone_gate_kit' ? '#8c979e' : '#b07b48';
      px(ctx, 3, 6, 4, 14, p);
      px(ctx, 17, 6, 4, 14, p);
      px(ctx, 7, 9, 10, 9, b);
      px(ctx, 11, 12, 2, 3, '#e3be5d');
      break;
    }
    case 'watchtower_kit':
      px(ctx, 7, 11, 3, 10, '#6e4526');
      px(ctx, 14, 11, 3, 10, '#6e4526');
      px(ctx, 4, 8, 16, 4, '#a87444');
      px(ctx, 6, 3, 12, 4, '#a83c32');
      break;
    case 'defensive_spikes_kit':
      px(ctx, 3, 15, 18, 4, '#5e3a1f');
      for (const x of [5, 10, 15]) {
        px(ctx, x, 7, 3, 9, '#8c5d36');
        px(ctx, x, 5, 3, 3, '#dce6eb');
      }
      break;
    case 'bench_kit':
      px(ctx, 5, 14, 3, 6, '#5e3a1f');
      px(ctx, 16, 14, 3, 6, '#5e3a1f');
      px(ctx, 3, 10, 18, 4, '#b88250');
      px(ctx, 4, 6, 16, 3, '#8c5d36');
      break;
    case 'stone_path':
      px(ctx, 4, 6, 7, 6, '#8f9994');
      px(ctx, 13, 6, 7, 5, '#a2ada7');
      px(ctx, 4, 13, 6, 6, '#9ca6a1');
      px(ctx, 12, 13, 8, 6, '#858f8a');
      break;
    case 'lamp_kit':
      px(ctx, 11, 11, 2, 10, '#3b3d42');
      px(ctx, 8, 4, 8, 8, '#ffda66');
      px(ctx, 10, 6, 4, 4, '#fff9d6');
      break;
    case 'farm_plot_kit':
      px(ctx, 4, 6, 16, 12, '#8a603b');
      px(ctx, 5, 8, 14, 2, '#593b24');
      px(ctx, 5, 13, 14, 2, '#593b24');
      break;
    case 'kelp':
      px(ctx, 8, 6, 3, 14, '#2f7a4b');
      px(ctx, 12, 4, 3, 16, '#40a864');
      px(ctx, 6, 10, 3, 4, '#5bc980');
      px(ctx, 14, 8, 3, 4, '#5bc980');
      break;
    case 'coral':
      px(ctx, 10, 14, 4, 7, '#29729e');
      px(ctx, 6, 8, 4, 8, '#3ea8e0');
      px(ctx, 14, 7, 4, 9, '#4ac4ff');
      px(ctx, 9, 5, 6, 5, '#7de0ff');
      break;
    case 'pearl':
      drawOval(ctx, 12, 12, 6, 6, '#b8d8e8');
      drawOval(ctx, 12, 12, 5, 5, '#f2faff');
      px(ctx, 9, 9, 3, 3, '#ffffff');
      break;
    case 'shell':
      drawOval(ctx, 12, 13, 7, 6, '#e0c0b8');
      px(ctx, 8, 11, 8, 2, '#f7e6e1');
      px(ctx, 9, 15, 6, 2, '#c2988d');
      break;
    case 'sunken_wood':
      px(ctx, 4, 11, 16, 6, '#364d4a');
      px(ctx, 5, 9, 14, 4, '#4e6e69');
      px(ctx, 7, 13, 4, 2, '#69a38c');
      break;
    case 'sea_soup':
      px(ctx, 5, 11, 14, 7, '#5c3c24');
      px(ctx, 6, 9, 12, 4, '#409e75');
      px(ctx, 8, 10, 3, 2, '#79e3a8');
      px(ctx, 13, 10, 3, 2, '#ffd98a');
      break;
    case 'rowboat_kit':
      px(ctx, 3, 12, 18, 5, '#5e391f');
      px(ctx, 5, 9, 14, 4, '#a67142');
      px(ctx, 8, 10, 8, 2, '#d49d6a');
      px(ctx, 11, 5, 2, 11, '#754e2e');
      break;
    case 'leather_armor':
      px(ctx, 6, 5, 12, 14, '#3d2415');
      px(ctx, 7, 6, 10, 12, '#8c5634');
      px(ctx, 9, 6, 6, 3, '#b57b52');
      px(ctx, 7, 13, 10, 2, '#4f311e');
      break;
    case 'iron_armor':
      px(ctx, 6, 5, 12, 14, '#2f353b');
      px(ctx, 7, 6, 10, 12, '#8f9ea8');
      px(ctx, 9, 6, 6, 5, '#c7d6e0');
      px(ctx, 7, 13, 10, 2, '#5c6973');
      break;
    case 'crystal_armor':
      px(ctx, 6, 5, 12, 14, '#1b3545');
      px(ctx, 7, 6, 10, 12, '#3ebce3');
      px(ctx, 9, 6, 6, 5, '#b8f7ff');
      px(ctx, 10, 12, 4, 4, '#ffd966');
      break;
    case 'shadow_charm':
      drawOval(ctx, 12, 12, 6, 7, '#2a1d3d');
      drawOval(ctx, 12, 12, 4, 5, '#8d5ef2');
      px(ctx, 11, 9, 2, 3, '#e8d6ff');
      px(ctx, 11, 4, 2, 3, '#d9b55f');
      break;
    case 'shadow_relic':
      px(ctx, 8, 5, 8, 14, '#15101f');
      px(ctx, 9, 7, 6, 10, '#3a2459');
      px(ctx, 11, 9, 2, 6, '#b88cff');
      break;
    case 'ancient_relic':
      // Outer radiant halo
      drawOval(ctx, 12, 12, 8, 8, 'rgba(130, 240, 255, 0.32)');
      // Golden diamond casing
      px(ctx, 10, 4, 4, 2, '#d4a024');
      px(ctx, 8, 6, 8, 3, '#f2ca52');
      px(ctx, 6, 9, 12, 6, '#d4a024');
      px(ctx, 8, 15, 8, 3, '#b88318');
      px(ctx, 10, 18, 4, 2, '#8c6110');
      // Glowing cyan rune core
      px(ctx, 9, 9, 6, 6, '#38bdf8');
      px(ctx, 10, 8, 4, 8, '#7df9ff');
      px(ctx, 11, 10, 2, 4, '#ffffff');
      // Corner sparkles
      px(ctx, 5, 5, 1, 1, '#fff3b0');
      px(ctx, 18, 6, 1, 1, '#b8f6ff');
      px(ctx, 17, 17, 1, 1, '#fff3b0');
      break;
    case 'guardian_core':
      drawOval(ctx, 12, 12, 7, 7, '#344744');
      drawOval(ctx, 12, 12, 5, 5, '#3fe8c6');
      px(ctx, 10, 9, 4, 4, '#d9fff7');
      break;
    case 'bed_simple_kit':
      px(ctx, 3, 6, 18, 12, '#4f321e');
      px(ctx, 4, 7, 16, 4, '#f5eee0');
      px(ctx, 4, 11, 16, 6, '#8a5d42');
      px(ctx, 4, 11, 16, 2, '#c99b6a');
      break;
    case 'bed_comfortable_kit':
      px(ctx, 3, 5, 18, 13, '#4f321e');
      px(ctx, 4, 6, 16, 4, '#f5eee0');
      px(ctx, 4, 10, 16, 7, '#3d6fa8');
      px(ctx, 4, 10, 16, 2, '#9fd0ff');
      break;
    case 'bed_luxury_kit':
      px(ctx, 3, 5, 18, 14, '#e0b34c');
      px(ctx, 4, 6, 16, 4, '#f5eee0');
      px(ctx, 4, 10, 16, 8, '#8c2d5e');
      px(ctx, 4, 10, 16, 2, '#ffe58a');
      px(ctx, 10, 13, 4, 3, '#ffe58a');
      break;
    case 'table_kit':
      px(ctx, 3, 8, 18, 6, '#9c6b42');
      px(ctx, 4, 9, 16, 4, '#b88354');
      px(ctx, 5, 14, 3, 6, '#5c3b24');
      px(ctx, 16, 14, 3, 6, '#5c3b24');
      break;
    case 'chair_kit':
      px(ctx, 7, 5, 10, 6, '#8f5e39');
      px(ctx, 6, 11, 12, 5, '#734828');
      px(ctx, 7, 16, 2, 4, '#4f321e');
      px(ctx, 15, 16, 2, 4, '#4f321e');
      break;
    case 'bookshelf_kit':
      px(ctx, 5, 3, 14, 18, '#5c3b24');
      px(ctx, 6, 5, 12, 4, '#b8423c');
      px(ctx, 6, 10, 12, 4, '#3f7ea6');
      px(ctx, 6, 15, 12, 4, '#d9a441');
      break;
    case 'rug_kit':
      px(ctx, 3, 6, 18, 12, '#3d6f8a');
      px(ctx, 5, 8, 14, 8, '#e6c57a');
      px(ctx, 7, 10, 10, 4, '#5390ad');
      break;
    case 'decoration_kit':
      px(ctx, 8, 12, 8, 8, '#9c6844');
      px(ctx, 10, 7, 4, 5, '#4f9c4e');
      px(ctx, 8, 5, 4, 4, '#f26a7f');
      px(ctx, 12, 4, 4, 4, '#ffd859');
      break;
    case 'wedding_ring':
      drawOval(ctx, 12, 13, 6, 6, '#e0b34c');
      drawOval(ctx, 12, 13, 3.5, 3.5, '#3b2416');
      px(ctx, 10, 5, 4, 4, '#7bf0f2');
      px(ctx, 11, 6, 2, 2, '#ffffff');
      break;
    case 'dragon_scale':
      drawOval(ctx, 12, 13, 7, 7, '#a82a2a');
      drawOval(ctx, 12, 12, 5, 5, '#dc4838');
      px(ctx, 9, 8, 5, 2, '#ffae63');
      px(ctx, 10, 14, 4, 2, '#691818');
      break;
    case 'dragon_bone':
      px(ctx, 6, 10, 12, 4, '#e8e0cf');
      px(ctx, 7, 10, 10, 1, '#fff9eb');
      drawOval(ctx, 6, 9, 2.5, 2.5, '#d6ccb8');
      drawOval(ctx, 6, 14, 2.5, 2.5, '#d6ccb8');
      drawOval(ctx, 18, 9, 2.5, 2.5, '#d6ccb8');
      drawOval(ctx, 18, 14, 2.5, 2.5, '#d6ccb8');
      break;
    case 'dragon_claw':
      px(ctx, 6, 16, 4, 4, '#5e4b40');
      px(ctx, 9, 12, 5, 5, '#f0e2c9');
      px(ctx, 13, 8, 4, 5, '#e8d0ab');
      px(ctx, 16, 5, 3, 4, '#fff6e3');
      break;
    case 'dragon_heart':
      drawOval(ctx, 12, 13, 7, 7, '#75101b');
      drawOval(ctx, 12, 12, 5, 5, '#d92938');
      drawOval(ctx, 11, 10, 2.5, 2.5, '#ff8e59');
      px(ctx, 10, 9, 2, 2, '#ffe89c');
      break;
    case 'dragon_blade':
      px(ctx, 16, 4, 3, 3, '#fff0c2');
      px(ctx, 13, 7, 4, 4, '#ff7733');
      px(ctx, 10, 10, 4, 4, '#d92e2e');
      px(ctx, 7, 13, 4, 4, '#8c1919');
      px(ctx, 6, 11, 8, 2, '#e0b34c');
      px(ctx, 5, 16, 3, 4, '#472816');
      break;
    case 'dragon_armor':
      px(ctx, 6, 6, 12, 13, '#8c1e22');
      px(ctx, 7, 7, 10, 11, '#c9382c');
      px(ctx, 5, 6, 3, 5, '#ff9d42');
      px(ctx, 16, 6, 3, 5, '#ff9d42');
      px(ctx, 9, 9, 6, 2, '#ffd066');
      px(ctx, 9, 13, 6, 2, '#5c1114');
      break;
    case 'dragon_egg':
      drawOval(ctx, 12, 13, 6.5, 8.2, '#2d1a26');
      drawOval(ctx, 12, 12.5, 5.5, 7, '#8c2d5e');
      drawOval(ctx, 11, 11, 3.5, 4.5, '#d15a78');
      px(ctx, 9, 8, 2, 3, '#ffd2a8');
      px(ctx, 12, 14, 3, 2, '#f5c25b');
      px(ctx, 8, 13, 2, 2, '#f5c25b');
      px(ctx, 13, 9, 2, 2, '#6be0d6');
      break;
    case 'dragon_elixir':
      px(ctx, 10, 4, 4, 3, '#593b24');
      px(ctx, 9, 7, 6, 2, '#e3be5d');
      drawOval(ctx, 12, 14, 6.5, 6.5, '#3b152a');
      drawOval(ctx, 12, 14, 5.2, 5.2, '#f24b78');
      px(ctx, 9, 11, 2, 3, '#ffd9e6');
      px(ctx, 11, 14, 3, 2, '#ffce54');
      break;
    case 'crimson_dragon_scale':
      drawOval(ctx, 12, 13, 7, 7, '#690f12');
      drawOval(ctx, 12, 12, 5.5, 5.5, '#d92121');
      px(ctx, 9, 8, 6, 2, '#ff9f43');
      px(ctx, 10, 14, 4, 2, '#4a080a');
      break;
    case 'ember_heart':
      drawOval(ctx, 12, 13, 6.8, 7, '#4f170c');
      drawOval(ctx, 12, 13, 5.2, 5.4, '#e65319');
      drawOval(ctx, 12, 11.5, 3, 3.2, '#ffb732');
      px(ctx, 11, 9, 2, 3, '#fff6b8');
      break;
    case 'frost_preserver_crystal':
      px(ctx, 11, 3, 2, 4, '#ccf6ff');
      px(ctx, 8, 7, 8, 10, '#3ca0d6');
      px(ctx, 9, 8, 6, 8, '#7ae0ff');
      px(ctx, 10, 7, 2, 6, '#e8fcff');
      px(ctx, 9, 17, 6, 3, '#225e85');
      break;
    case 'ancient_jade':
      drawOval(ctx, 12, 13, 6.8, 6.5, '#1d452c');
      drawOval(ctx, 12, 12.5, 5.2, 5, '#3da866');
      px(ctx, 9, 9, 4, 2, '#a3ffbd');
      px(ctx, 12, 14, 3, 2, '#22663c');
      break;
    case 'fertile_sap':
      drawOval(ctx, 12, 14, 5.5, 6, '#285921');
      drawOval(ctx, 12, 14, 4.2, 4.8, '#6fd64d');
      px(ctx, 10, 6, 4, 4, '#56b837');
      px(ctx, 11, 5, 2, 2, '#b9ff80');
      px(ctx, 10, 12, 2, 2, '#e3ffc2');
      break;
    case 'thunder_core':
      drawOval(ctx, 12, 12.5, 6.5, 6.5, '#2b2459');
      drawOval(ctx, 12, 12.5, 5, 5, '#7c6bff');
      px(ctx, 12, 7, 3, 4, '#fff275');
      px(ctx, 10, 11, 5, 2, '#ffffff');
      px(ctx, 10, 13, 3, 4, '#ffe14a');
      break;
    case 'shadow_dagger':
      px(ctx, 15, 5, 3, 4, '#c7a4ff');
      px(ctx, 12, 8, 4, 4, '#6d479c');
      px(ctx, 9, 11, 4, 4, '#36214f');
      px(ctx, 7, 13, 6, 2, '#b8a0c9');
      px(ctx, 6, 15, 3, 4, '#1f1629');
      break;
    case 'crimson_armor':
      px(ctx, 6, 6, 12, 13, '#54141d');
      px(ctx, 7, 7, 10, 11, '#8c2231');
      px(ctx, 9, 9, 6, 2, '#e0b34c');
      px(ctx, 9, 13, 6, 2, '#2e0b10');
      break;
    case 'forbidden_tome':
      px(ctx, 5, 4, 14, 16, '#2b183d');
      px(ctx, 7, 5, 11, 14, '#472561');
      px(ctx, 10, 8, 4, 6, '#d95eff');
      px(ctx, 11, 10, 2, 2, '#fff0ff');
      px(ctx, 5, 4, 2, 16, '#1a0d26');
      break;
    case 'stolen_chalice':
      px(ctx, 7, 5, 10, 7, '#cfd8e3');
      px(ctx, 8, 6, 8, 5, '#eef5fc');
      px(ctx, 11, 12, 2, 4, '#a2aebc');
      px(ctx, 8, 16, 8, 3, '#cfd8e3');
      px(ctx, 10, 7, 3, 2, '#ff4d6d');
      break;
    case 'black_lotus_elixir':
      px(ctx, 10, 4, 4, 4, '#c7a4ff');
      drawOval(ctx, 12, 14, 6, 6, '#261433');
      drawOval(ctx, 12, 14, 4.5, 4.5, '#7e30b8');
      px(ctx, 10, 11, 2, 2, '#f0d6ff');
      break;
    case 'secret_intel_scroll':
      px(ctx, 5, 6, 14, 12, '#d8c296');
      px(ctx, 6, 7, 12, 10, '#f0dfba');
      px(ctx, 8, 9, 8, 1, '#523922');
      px(ctx, 8, 12, 6, 1, '#523922');
      drawOval(ctx, 15, 14, 2.5, 2.5, '#9e202b');
      break;
    case 'dungeon_map':
      px(ctx, 4, 5, 16, 14, '#c9b285');
      px(ctx, 5, 6, 14, 12, '#e8d5ab');
      px(ctx, 7, 9, 4, 2, '#694a2d');
      px(ctx, 11, 11, 3, 2, '#694a2d');
      px(ctx, 14, 8, 3, 3, '#c4312d');
      break;
    case 'shadow_fang':
      px(ctx, 7, 16, 4, 4, '#36214f');
      px(ctx, 10, 12, 4, 5, '#6a448f');
      px(ctx, 13, 8, 4, 5, '#b8a0d9');
      px(ctx, 15, 5, 3, 4, '#f0e6ff');
      break;
    case 'smuggled_spice':
      px(ctx, 6, 9, 12, 10, '#854524');
      px(ctx, 7, 10, 10, 8, '#b5612f');
      px(ctx, 8, 6, 8, 4, '#e6b145');
      px(ctx, 10, 7, 4, 2, '#ff7b3b');
      break;
    case 'smuggled_silk':
      px(ctx, 5, 7, 14, 10, '#2a2040');
      px(ctx, 6, 8, 12, 8, '#4a3573');
      px(ctx, 7, 10, 10, 2, '#8b6bc9');
      px(ctx, 6, 13, 12, 1, '#d9b85f');
      break;
    case 'desert_sand':
      px(ctx, 5, 13, 14, 6, '#e6c57a');
      px(ctx, 8, 9, 8, 4, '#f2d99b');
      px(ctx, 10, 7, 4, 2, '#fff0c4');
      break;
    case 'cactus':
      px(ctx, 10, 6, 4, 14, '#3d8f44');
      px(ctx, 6, 9, 4, 3, '#3d8f44');
      px(ctx, 6, 8, 2, 5, '#4da853');
      px(ctx, 14, 10, 4, 3, '#3d8f44');
      px(ctx, 16, 7, 2, 5, '#4da853');
      break;
    case 'desert_mineral':
      px(ctx, 7, 9, 10, 9, '#d97a2b');
      px(ctx, 9, 6, 6, 5, '#f2aa4c');
      px(ctx, 10, 8, 3, 2, '#ffe099');
      break;
    case 'sandstone':
      px(ctx, 5, 8, 14, 10, '#cfa870');
      px(ctx, 6, 9, 12, 4, '#e3c38f');
      px(ctx, 5, 13, 14, 1, '#a67f4c');
      break;
    case 'desert_spice':
      px(ctx, 6, 10, 12, 9, '#a63826');
      px(ctx, 8, 6, 8, 5, '#e87833');
      px(ctx, 10, 7, 4, 2, '#ffd259');
      break;
    case 'sea_salt':
      px(ctx, 6, 11, 12, 8, '#dce6eb');
      px(ctx, 8, 8, 8, 4, '#f5fbff');
      px(ctx, 10, 6, 4, 2, '#ffffff');
      break;
    case 'copper_ore':
      px(ctx, 6, 9, 12, 9, '#6e6966');
      px(ctx, 8, 10, 4, 4, '#c96f42');
      px(ctx, 13, 12, 3, 3, '#e09163');
      break;
    case 'gold_ore':
      px(ctx, 6, 9, 12, 9, '#6e6966');
      px(ctx, 8, 10, 4, 4, '#e6b83c');
      px(ctx, 13, 11, 3, 3, '#ffe27a');
      break;
    case 'rare_mineral':
      px(ctx, 8, 5, 8, 14, '#3e7ea6');
      px(ctx, 10, 7, 4, 10, '#78c6f0');
      px(ctx, 11, 8, 2, 4, '#e8f9ff');
      break;
    case 'honey':
      px(ctx, 7, 8, 10, 11, '#b87621');
      px(ctx, 8, 9, 8, 9, '#f2b830');
      px(ctx, 9, 6, 6, 3, '#e8d7ba');
      px(ctx, 10, 11, 2, 3, '#fff1ad');
      break;
    case 'medicinal_herb':
      px(ctx, 11, 10, 2, 9, '#3e7832');
      px(ctx, 7, 8, 4, 4, '#5eb84d');
      px(ctx, 13, 8, 4, 4, '#5eb84d');
      px(ctx, 10, 5, 4, 4, '#8de876');
      break;
    case 'rare_mushroom':
      px(ctx, 10, 12, 4, 7, '#d8c9e0');
      drawOval(ctx, 12, 10, 6, 4, '#5a2ca8');
      px(ctx, 9, 8, 2, 2, '#9ef0ff');
      px(ctx, 13, 9, 2, 2, '#9ef0ff');
      break;
    case 'alchemy_reagent':
      px(ctx, 10, 5, 4, 4, '#d9c5a0');
      drawOval(ctx, 12, 14, 5.5, 5.5, '#2b6b59');
      px(ctx, 10, 12, 3, 3, '#63f2c2');
      break;
    case 'toxic_plant':
      px(ctx, 11, 11, 2, 8, '#38472e');
      drawOval(ctx, 9, 9, 3, 3, '#6e2c8a');
      drawOval(ctx, 15, 10, 3, 3, '#8a35a8');
      px(ctx, 11, 7, 2, 2, '#c8f04d');
      break;
    case 'livestock_produce':
      px(ctx, 5, 9, 14, 9, '#e8e0cf');
      px(ctx, 6, 10, 12, 7, '#fff7e6');
      px(ctx, 9, 12, 6, 4, '#f0c45d');
      break;
    case 'wheat':
      // Golden wheat sheaf with tied band
      px(ctx, 9, 17, 6, 4, '#9c6c22');
      px(ctx, 7, 13, 10, 4, '#d9a432');
      px(ctx, 6, 8, 4, 6, '#e8bd46');
      px(ctx, 10, 5, 4, 9, '#f5d15c');
      px(ctx, 14, 8, 4, 6, '#e8bd46');
      px(ctx, 11, 4, 2, 4, '#fff099');
      px(ctx, 7, 7, 2, 3, '#fff099');
      px(ctx, 15, 7, 2, 3, '#fff099');
      px(ctx, 8, 15, 8, 2, '#b03a2e');
      break;
    case 'carrot':
      // Crisp orange root with lush green leafy crown
      px(ctx, 11, 3, 2, 5, '#2f7a32');
      px(ctx, 8, 4, 3, 4, '#45a846');
      px(ctx, 13, 4, 3, 4, '#45a846');
      px(ctx, 8, 8, 8, 4, '#d45a1e');
      px(ctx, 9, 12, 6, 4, '#e86f27');
      px(ctx, 10, 16, 4, 3, '#d45a1e');
      px(ctx, 11, 19, 2, 2, '#b04215');
      px(ctx, 9, 9, 2, 5, '#ffab5e');
      px(ctx, 12, 11, 3, 1, '#b84816');
      px(ctx, 10, 14, 3, 1, '#b84816');
      break;
    case 'potato':
      // Earthy golden-brown tuber with subtle eye spots
      drawOval(ctx, 12, 13, 7, 5.5, '#8c6238');
      drawOval(ctx, 12, 12.5, 6, 4.5, '#bd8e57');
      drawOval(ctx, 10, 10.5, 3, 2, '#dbaf78');
      px(ctx, 9, 13, 1, 1, '#5e3d20');
      px(ctx, 15, 11, 1, 1, '#5e3d20');
      px(ctx, 13, 15, 1, 1, '#5e3d20');
      px(ctx, 16, 14, 1, 1, '#5e3d20');
      break;
    case 'tomato':
      // Plump glossy red tomato with dark outline and fresh green calyx
      drawOval(ctx, 12, 13.5, 8, 6.5, '#6e1414');
      drawOval(ctx, 12, 13, 7, 5.5, '#b82522');
      drawOval(ctx, 12, 12.5, 6, 4.8, '#e33b2e');
      px(ctx, 8, 10, 3, 3, '#ff8570');
      px(ctx, 9, 10, 1, 1, '#ffd4cc');
      px(ctx, 13, 15, 3, 2, '#9e1c1a');
      // Stem & leaves
      px(ctx, 11, 5, 2, 4, '#2f6e2d');
      px(ctx, 7, 7, 4, 2, '#419c3d');
      px(ctx, 13, 7, 4, 2, '#419c3d');
      px(ctx, 10, 7, 4, 3, '#58b84f');
      break;
    case 'strawberry':
      // Crimson heart-shaped berry with golden seeds & green cap
      px(ctx, 8, 8, 8, 4, '#94172b');
      px(ctx, 7, 9, 10, 5, '#cf253e');
      px(ctx, 8, 14, 8, 3, '#cf253e');
      px(ctx, 10, 17, 4, 3, '#b81d35');
      px(ctx, 11, 20, 2, 1, '#7a1122');
      px(ctx, 8, 10, 2, 3, '#ff7d92');
      // Seeds
      px(ctx, 10, 11, 1, 1, '#ffe57f');
      px(ctx, 14, 11, 1, 1, '#ffe57f');
      px(ctx, 12, 13, 1, 1, '#ffe57f');
      px(ctx, 10, 15, 1, 1, '#ffe57f');
      px(ctx, 14, 15, 1, 1, '#ffe57f');
      px(ctx, 12, 17, 1, 1, '#ffe57f');
      // Green crown
      px(ctx, 7, 6, 10, 3, '#3c8f38');
      px(ctx, 9, 5, 6, 2, '#62c254');
      px(ctx, 11, 4, 2, 2, '#2d6e2a');
      break;
    case 'corn':
      // Golden sweet corn cob nestled in green husk leaves
      px(ctx, 9, 4, 6, 12, '#c9901e');
      px(ctx, 10, 5, 4, 10, '#f5c842');
      px(ctx, 10, 6, 1, 8, '#fff099');
      px(ctx, 12, 7, 2, 1, '#d99e26');
      px(ctx, 12, 10, 2, 1, '#d99e26');
      px(ctx, 12, 13, 2, 1, '#d99e26');
      // Husk leaves
      px(ctx, 6, 10, 3, 9, '#3d8f3c');
      px(ctx, 15, 10, 3, 9, '#3d8f3c');
      px(ctx, 8, 13, 8, 7, '#4aa844');
      px(ctx, 10, 15, 4, 5, '#6bc45b');
      break;
    case 'pumpkin':
      // Ribbed orange gourd with dark stem
      px(ctx, 11, 4, 2, 4, '#594225');
      drawOval(ctx, 12, 14, 8.5, 6.5, '#8c3c12');
      drawOval(ctx, 12, 13.5, 7.5, 5.5, '#d9661e');
      drawOval(ctx, 12, 13.5, 4, 5.5, '#eb8028');
      px(ctx, 9, 10, 2, 4, '#ffb259');
      px(ctx, 7, 10, 1, 7, '#a84914');
      px(ctx, 16, 10, 1, 7, '#a84914');
      break;
    case 'sunflower':
      // Bright yellow petals around warm brown seed center
      px(ctx, 11, 15, 2, 6, '#3c8036');
      px(ctx, 8, 17, 3, 2, '#4ea345');
      px(ctx, 13, 18, 3, 2, '#4ea345');
      drawOval(ctx, 12, 10, 7, 7, '#d98f18');
      drawOval(ctx, 12, 10, 6.5, 6.5, '#ffce38');
      px(ctx, 10, 3, 4, 2, '#ffe873');
      px(ctx, 10, 15, 4, 2, '#ffe873');
      px(ctx, 4, 8, 2, 4, '#ffe873');
      px(ctx, 18, 8, 2, 4, '#ffe873');
      drawOval(ctx, 12, 10, 3.8, 3.8, '#54331b');
      px(ctx, 10, 9, 1, 1, '#8c5a32');
      px(ctx, 13, 10, 1, 1, '#8c5a32');
      px(ctx, 11, 12, 1, 1, '#8c5a32');
      break;
    // --- Expanded Gear, Shields, Tools & Imperial Honor Rewards ---
    case 'iron_sword':
      px(ctx, 6, 15, 3, 4, '#5e3c20');
      px(ctx, 8, 13, 6, 2, '#9aa5b0');
      px(ctx, 11, 8, 5, 6, '#cfd8e3');
      px(ctx, 15, 4, 4, 5, '#eef5fc');
      px(ctx, 12, 9, 2, 4, '#ffffff');
      break;
    case 'steel_shield':
      px(ctx, 6, 4, 12, 12, '#3d4752');
      px(ctx, 7, 5, 10, 10, '#8f9fad');
      px(ctx, 8, 15, 8, 4, '#6e7c8a');
      px(ctx, 10, 19, 4, 2, '#3d4752');
      px(ctx, 10, 8, 4, 6, '#e6be58');
      px(ctx, 9, 6, 2, 5, '#dbe6f0');
      break;
    case 'hunters_bow':
      px(ctx, 7, 4, 3, 16, '#7a4d28');
      px(ctx, 10, 5, 4, 3, '#a66f3e');
      px(ctx, 13, 8, 3, 8, '#8c5a30');
      px(ctx, 10, 16, 4, 3, '#a66f3e');
      px(ctx, 7, 6, 1, 12, '#f2ead9');
      px(ctx, 6, 11, 11, 2, '#c9b38c');
      px(ctx, 17, 10, 3, 4, '#dce6eb');
      break;
    case 'iron_axe':
      px(ctx, 10, 8, 3, 13, '#7d5230');
      px(ctx, 9, 4, 9, 7, '#7c8a96');
      px(ctx, 15, 5, 4, 6, '#d9e6f2');
      break;
    case 'iron_pickaxe':
      px(ctx, 10, 8, 3, 13, '#7d5230');
      px(ctx, 4, 6, 16, 3, '#7c8a96');
      px(ctx, 4, 7, 3, 4, '#dce6f2');
      px(ctx, 17, 7, 3, 4, '#dce6f2');
      break;
    case 'iron_hoe':
      px(ctx, 10, 7, 3, 14, '#7d5230');
      px(ctx, 5, 6, 9, 3, '#7c8a96');
      px(ctx, 5, 8, 3, 4, '#dce6f2');
      break;
    case 'builder_hammer':
      px(ctx, 10, 9, 3, 12, '#7d5230');
      px(ctx, 6, 4, 12, 6, '#5f6973');
      px(ctx, 7, 5, 10, 3, '#b8c4d0');
      px(ctx, 15, 5, 3, 4, '#e6be58');
      break;
    case 'travelers_compass':
      drawOval(ctx, 12, 12, 8, 8, '#7a5926');
      drawOval(ctx, 12, 12, 6.5, 6.5, '#e8be5a');
      drawOval(ctx, 12, 12, 4.5, 4.5, '#f5f0e0');
      px(ctx, 11, 8, 2, 4, '#d9322c');
      px(ctx, 11, 12, 2, 4, '#364d63');
      break;
    case 'royal_medal':
      px(ctx, 8, 3, 8, 7, '#a82226');
      px(ctx, 10, 3, 4, 7, '#e6be58');
      drawOval(ctx, 12, 15, 6, 6, '#b8861e');
      drawOval(ctx, 12, 15, 4.5, 4.5, '#ffd966');
      px(ctx, 11, 13, 2, 4, '#fff7cc');
      break;
    case 'demension':
      drawOval(ctx, 12, 12, 8.5, 8.5, '#3b0764');
      drawOval(ctx, 12, 12, 6.5, 6.5, '#9333ea');
      drawOval(ctx, 12, 12, 4, 4, '#f5f3ff');
      px(ctx, 11, 9, 2, 6, '#09090b');
      px(ctx, 6, 11, 2, 2, '#f0abfc');
      px(ctx, 16, 11, 2, 2, '#f0abfc');
      break;
    case 'restore_energy_block':
      px(ctx, 4, 5, 16, 15, '#0f766e');
      px(ctx, 5, 4, 14, 14, '#14b8a6');
      px(ctx, 6, 6, 12, 10, '#5eead4');
      px(ctx, 10, 7, 4, 2, '#ffffff');
      px(ctx, 9, 9, 4, 2, '#fef08a');
      px(ctx, 11, 11, 4, 2, '#fde047');
      px(ctx, 10, 13, 3, 2, '#ffffff');
      break;
    case 'relic_devil':
      drawOval(ctx, 12, 12, 8.5, 8.5, '#18181b');
      drawOval(ctx, 12, 12, 6.5, 6.5, '#450a0a');
      px(ctx, 6, 4, 3, 5, '#7f1d1d');
      px(ctx, 15, 4, 3, 5, '#7f1d1d');
      px(ctx, 8, 10, 3, 3, '#ef4444');
      px(ctx, 13, 10, 3, 3, '#ef4444');
      px(ctx, 9, 11, 1, 1, '#fef08a');
      px(ctx, 14, 11, 1, 1, '#fef08a');
      px(ctx, 8, 15, 8, 2, '#991b1b');
      break;
    case 'ogre_warhorn':
      px(ctx, 4, 13, 6, 5, '#57534e');
      px(ctx, 8, 10, 6, 7, '#a8a29e');
      px(ctx, 12, 7, 5, 7, '#d6d3d1');
      px(ctx, 15, 4, 4, 6, '#f5f5f4');
      px(ctx, 7, 11, 2, 6, '#7f1d1d');
      px(ctx, 13, 8, 2, 5, '#991b1b');
      px(ctx, 3, 14, 2, 3, '#f59e0b');
      break;
    case 'abyssal_elixir':
      px(ctx, 9, 3, 6, 3, '#78716c');
      px(ctx, 10, 6, 4, 3, '#e2e8f0');
      drawOval(ctx, 12, 14, 6.5, 6, '#1e1b4b');
      drawOval(ctx, 12, 15, 5, 4.5, '#7e22ce');
      px(ctx, 9, 12, 3, 2, '#d8b4fe');
      px(ctx, 13, 15, 2, 2, '#c084fc');
      break;
    case 'blood_totem':
      px(ctx, 7, 4, 10, 16, '#450a0a');
      px(ctx, 8, 5, 8, 14, '#7f1d1d');
      px(ctx, 9, 7, 2, 2, '#fca5a5');
      px(ctx, 13, 7, 2, 2, '#fca5a5');
      px(ctx, 10, 11, 4, 2, '#ef4444');
      px(ctx, 8, 15, 8, 2, '#991b1b');
      px(ctx, 6, 9, 2, 4, '#b91c1c');
      px(ctx, 16, 9, 2, 4, '#b91c1c');
      break;
    case 'human_flesh':
      drawOval(ctx, 12, 12, 7.5, 6, '#7f1d1d');
      drawOval(ctx, 12, 12, 6, 4.5, '#b91c1c');
      drawOval(ctx, 11, 11, 4, 3, '#dc2626');
      px(ctx, 12, 11, 3, 3, '#fef2f2');
      px(ctx, 13, 12, 1, 1, '#991b1b');
      px(ctx, 7, 13, 3, 2, '#fca5a5');
      break;
    case 'inferno_flask':
      px(ctx, 10, 3, 4, 4, '#a8a29e');
      px(ctx, 9, 6, 6, 3, '#57534e');
      drawOval(ctx, 12, 14, 7, 6.5, '#431407');
      drawOval(ctx, 12, 15, 5.5, 5, '#ea580c');
      drawOval(ctx, 12, 15, 3.2, 3, '#fde047');
      px(ctx, 11, 2, 2, 3, '#f97316');
      px(ctx, 12, 1, 2, 2, '#fef08a');
      break;
    case 'swamp_boots':
      px(ctx, 5, 6, 6, 11, '#3f3b28');
      px(ctx, 6, 7, 4, 9, '#5e5838');
      px(ctx, 5, 14, 10, 5, '#3b321d');
      px(ctx, 6, 15, 8, 3, '#4f6e3a');
      px(ctx, 13, 8, 5, 9, '#3f3b28');
      px(ctx, 14, 9, 3, 7, '#5e5838');
      px(ctx, 12, 15, 8, 4, '#3b321d');
      px(ctx, 5, 6, 6, 2, '#739956');
      break;
    case 'crowbar':
      px(ctx, 4, 17, 5, 3, '#64748b');
      px(ctx, 7, 14, 5, 3, '#94a3b8');
      px(ctx, 10, 11, 5, 3, '#94a3b8');
      px(ctx, 13, 8, 5, 3, '#cbd5e1');
      px(ctx, 15, 5, 5, 3, '#dc2626');
      px(ctx, 17, 7, 3, 4, '#b91c1c');
      px(ctx, 3, 18, 2, 3, '#ef4444');
      break;
    case 'swamp_moss':
      drawOval(ctx, 11, 14, 6.5, 4.5, '#2f4f28');
      drawOval(ctx, 13, 12, 5.5, 4, '#46733b');
      px(ctx, 8, 10, 4, 3, '#6fa656');
      px(ctx, 14, 13, 3, 2, '#82bf63');
      break;
    case 'sulfur_tar':
      drawOval(ctx, 12, 14, 7, 5.5, '#1c1917');
      drawOval(ctx, 12, 13, 5, 3.8, '#292524');
      px(ctx, 9, 11, 3, 2, '#ca8a04');
      px(ctx, 14, 13, 3, 2, '#eab308');
      px(ctx, 11, 8, 2, 3, '#a16207');
      break;
    case 'bog_lotus':
      drawOval(ctx, 12, 16, 7.5, 3.2, '#2d5c32');
      px(ctx, 7, 11, 4, 5, '#c084fc');
      px(ctx, 13, 11, 4, 5, '#c084fc');
      px(ctx, 10, 8, 4, 7, '#e879f9');
      px(ctx, 11, 12, 2, 2, '#fef08a');
      break;
    case 'leaf':
      drawOval(ctx, 12, 12, 6, 7.5, '#22c55e');
      drawOval(ctx, 11, 11, 4.5, 6, '#4ade80');
      px(ctx, 11, 6, 2, 13, '#15803d');
      px(ctx, 9, 10, 2, 1, '#86efac');
      px(ctx, 13, 13, 2, 1, '#166534');
      break;
    case 'chicken_meat':
      px(ctx, 14, 15, 5, 3, '#f5f5f4');
      px(ctx, 18, 14, 2, 5, '#e7e5e4');
      drawOval(ctx, 10, 11, 6, 5, '#d97706');
      drawOval(ctx, 9.5, 10.5, 4.5, 3.5, '#f59e0b');
      px(ctx, 7, 8, 3, 2, '#fde68a');
      break;
    case 'beef':
      drawOval(ctx, 12, 12, 7.5, 5.5, '#991b1b');
      drawOval(ctx, 12, 11.5, 6, 4.2, '#dc2626');
      px(ctx, 8, 10, 4, 2, '#fecaca');
      px(ctx, 12, 12, 3, 2, '#fee2e2');
      px(ctx, 7, 13, 8, 1, '#f8fafc');
      break;
    case 'mutton':
      drawOval(ctx, 12, 12, 6.8, 5, '#be123c');
      drawOval(ctx, 12, 11.5, 5.2, 3.8, '#fb7185');
      px(ctx, 10, 10, 4, 2, '#ffe4e6');
      px(ctx, 14, 14, 4, 3, '#f5f5f4');
      break;
    case 'egg':
      drawOval(ctx, 12, 13, 5, 6.5, '#f8fafc');
      px(ctx, 9, 9, 3, 3, '#ffffff');
      px(ctx, 13, 14, 3, 3, '#e2e8f0');
      break;
    case 'milk':
      px(ctx, 8, 8, 8, 12, '#f8fafc');
      px(ctx, 9, 5, 6, 3, '#cbd5e1');
      px(ctx, 8, 13, 8, 3, '#38bdf8');
      px(ctx, 10, 9, 2, 3, '#ffffff');
      break;
    case 'wool':
      drawOval(ctx, 9, 13, 4, 4, '#f8fafc');
      drawOval(ctx, 15, 13, 4, 4, '#f1f5f9');
      drawOval(ctx, 12, 10, 4.5, 4, '#ffffff');
      px(ctx, 9, 14, 6, 2, '#cbd5e1');
      break;
    case 'animal_feed':
      px(ctx, 7, 8, 10, 12, '#92400e');
      px(ctx, 8, 9, 8, 10, '#b45309');
      px(ctx, 8, 6, 8, 3, '#fde047');
      px(ctx, 9, 12, 6, 4, '#fde68a');
      break;
    case 'premium_feed':
      px(ctx, 6, 8, 12, 12, '#854d0e');
      px(ctx, 7, 9, 10, 10, '#ca8a04');
      px(ctx, 7, 6, 10, 3, '#fef08a');
      drawOval(ctx, 12, 14, 3.2, 3.2, '#fde047');
      px(ctx, 11, 13, 2, 2, '#fffbeb');
      break;
    case 'livestock_tonic':
      px(ctx, 9, 5, 6, 3, '#a16207');
      drawOval(ctx, 12, 14, 5.5, 6, '#15803d');
      drawOval(ctx, 12, 14, 4.2, 4.8, '#4ade80');
      px(ctx, 11, 11, 2, 6, '#f0fdf4');
      px(ctx, 9, 13, 6, 2, '#f0fdf4');
      break;
    case 'salted_meat':
      drawOval(ctx, 12, 12, 7.2, 5.2, '#7c2d12');
      drawOval(ctx, 12, 11.5, 5.8, 4.0, '#b45309');
      px(ctx, 8, 10, 2, 2, '#f8fafc');
      px(ctx, 13, 9, 2, 2, '#e2e8f0');
      px(ctx, 11, 13, 2, 2, '#f8fafc');
      break;
    case 'smoked_meat':
      drawOval(ctx, 12, 12.5, 7.2, 5.2, '#451a03');
      drawOval(ctx, 12, 12, 5.8, 3.9, '#9a3412');
      px(ctx, 9, 11, 5, 2, '#d97706');
      px(ctx, 9, 5, 2, 3, 'rgba(226, 232, 240, 0.72)');
      px(ctx, 13, 4, 2, 4, 'rgba(226, 232, 240, 0.58)');
      break;
    case 'cured_hide':
      px(ctx, 5, 8, 14, 10, '#78350f');
      px(ctx, 6, 9, 12, 8, '#b45309');
      px(ctx, 7, 10, 10, 2, '#d97706');
      px(ctx, 8, 14, 8, 2, '#92400e');
      break;
    case 'livestock_snare':
      drawOval(ctx, 12, 12, 7.5, 6.5, '#92400e');
      drawOval(ctx, 12, 12, 5.2, 4.2, '#451a03');
      px(ctx, 5, 11, 14, 2, '#d97706');
      px(ctx, 11, 6, 2, 12, '#d97706');
      px(ctx, 16, 15, 4, 2, '#fbbf24');
      break;
    case 'swamp_trap':
      // Cord & wooden float bobber
      px(ctx, 11, 4, 2, 4, '#7a5832');
      px(ctx, 10, 3, 4, 3, '#d93829');
      px(ctx, 11, 3, 2, 1, '#fff3d6');
      // Woven cylindrical bamboo fish trap (bubu)
      drawOval(ctx, 12, 13, 8, 5.5, '#3b2816');
      drawOval(ctx, 12, 13, 6.8, 4.4, '#c49650');
      // Cross bamboo weave bands
      px(ctx, 8, 9, 1, 8, '#755326');
      px(ctx, 12, 8, 1, 10, '#755326');
      px(ctx, 16, 9, 1, 8, '#755326');
      px(ctx, 6, 12, 12, 1, '#8c6430');
      // Funnel entrance hole on right side
      drawOval(ctx, 17, 13, 2.2, 3, '#2c1b0e');
      break;
    case 'repair_shovel':
      px(ctx, 6, 17, 3, 3, '#784824');
      px(ctx, 8, 14, 3, 3, '#8f5931');
      px(ctx, 10, 11, 3, 3, '#8f5931');
      px(ctx, 12, 8, 3, 3, '#8f5931');
      px(ctx, 14, 5, 5, 6, '#64748b');
      px(ctx, 15, 4, 4, 4, '#cbd5e1');
      px(ctx, 18, 3, 2, 2, '#f1f5f9');
      break;
    case 'road_repair_kit':
      px(ctx, 4, 8, 16, 11, '#7c5333');
      px(ctx, 5, 9, 14, 9, '#a67449');
      px(ctx, 6, 11, 5, 4, '#94a3b8');
      px(ctx, 12, 11, 6, 4, '#cbd5e1');
      px(ctx, 7, 15, 10, 2, '#64748b');
      px(ctx, 10, 6, 4, 3, '#d97706');
      break;
    case 'mud_boots':
      px(ctx, 5, 6, 6, 11, '#1f4f5c');
      px(ctx, 6, 7, 4, 9, '#2b7a8c');
      px(ctx, 5, 14, 10, 5, '#3b2b1d');
      px(ctx, 6, 15, 8, 3, '#f59e0b');
      px(ctx, 13, 8, 5, 9, '#1f4f5c');
      px(ctx, 14, 9, 3, 7, '#2b7a8c');
      px(ctx, 12, 15, 8, 4, '#3b2b1d');
      px(ctx, 5, 6, 6, 2, '#67e8f9');
      break;
    case 'storm_cloak':
      px(ctx, 9, 4, 6, 4, '#334155');
      px(ctx, 6, 7, 12, 12, '#1e3a5f');
      px(ctx, 8, 8, 8, 11, '#2d5a88');
      px(ctx, 10, 9, 4, 8, '#38bdf8');
      px(ctx, 5, 16, 14, 3, '#0f172a');
      px(ctx, 10, 6, 4, 2, '#fbbf24');
      break;
    case 'mini_raft':
      px(ctx, 3, 10, 18, 8, '#784824');
      px(ctx, 4, 11, 16, 2, '#b07842');
      px(ctx, 4, 14, 16, 2, '#9a6535');
      px(ctx, 6, 9, 2, 10, '#d6b47c');
      px(ctx, 16, 9, 2, 10, '#d6b47c');
      px(ctx, 11, 5, 2, 11, '#cbd5e1');
      px(ctx, 12, 5, 6, 4, '#38bdf8');
      break;
    case 'empire_flare':
      px(ctx, 10, 10, 4, 10, '#991b1b');
      px(ctx, 11, 11, 2, 8, '#ef4444');
      px(ctx, 9, 13, 6, 2, '#fbbf24');
      px(ctx, 9, 5, 6, 5, '#f59e0b');
      drawOval(ctx, 12, 6, 4.5, 4.5, '#fde047');
      px(ctx, 11, 3, 2, 2, '#ffffff');
      break;
    case 'spirit_lantern':
      px(ctx, 9, 3, 6, 2, '#cbd5e1');
      px(ctx, 10, 5, 4, 2, '#94a3b8');
      px(ctx, 7, 7, 10, 11, '#475569');
      drawOval(ctx, 12, 12.5, 4.5, 4.8, '#e0f2fe');
      drawOval(ctx, 12, 12.5, 2.8, 3.2, '#ffffff');
      px(ctx, 6, 17, 12, 2, '#cbd5e1');
      px(ctx, 11, 10, 2, 4, '#7dd3fc');
      break;
    case 'mythic_dew_blade':
      px(ctx, 5, 17, 3, 3, '#1e3a5f');
      px(ctx, 7, 15, 3, 3, '#38bdf8');
      px(ctx, 6, 12, 7, 2, '#cbd5e1');
      px(ctx, 10, 11, 3, 3, '#e0f2fe');
      px(ctx, 12, 9, 3, 3, '#7dd3fc');
      px(ctx, 14, 7, 3, 3, '#e0f2fe');
      px(ctx, 16, 5, 3, 3, '#ffffff');
      px(ctx, 18, 3, 2, 3, '#bae6fd');
      break;
    case 'dimension_charm':
      px(ctx, 10, 3, 4, 4, '#7dd3fc');
      drawOval(ctx, 12, 13, 6.5, 7, '#312e81');
      drawOval(ctx, 12, 13, 5, 5.5, '#6366f1');
      drawOval(ctx, 12, 13, 3.2, 3.6, '#bae6fd');
      px(ctx, 11, 11, 2, 4, '#ffffff');
      px(ctx, 9, 12, 6, 2, '#e0f2fe');
      break;
    case 'mythic_seed':
      drawOval(ctx, 12, 13, 5.8, 6.8, '#0f766e');
      drawOval(ctx, 12, 13, 4.2, 5.2, '#5eead4');
      drawOval(ctx, 11.5, 11.5, 2.2, 2.8, '#ecfeff');
      px(ctx, 11, 4, 3, 3, '#bef264');
      px(ctx, 14, 5, 3, 2, '#4ade80');
      break;
    case 'rusty_key':
      drawOval(ctx, 7.5, 12, 4.2, 4.2, '#92400e');
      drawOval(ctx, 7.5, 12, 2, 2, '#3b2416');
      px(ctx, 11, 11, 9, 2.5, '#b45309');
      px(ctx, 16, 13, 2, 3, '#92400e');
      px(ctx, 19, 13, 2, 2, '#d97706');
      px(ctx, 6, 9, 3, 1.5, '#f59e0b');
      break;
    case 'old_explorer_compass':
      drawOval(ctx, 12, 12.5, 7.2, 7.2, '#78350f');
      drawOval(ctx, 12, 12.5, 5.6, 5.6, '#fef3c7');
      px(ctx, 11, 3, 2, 3, '#d97706');
      px(ctx, 11.5, 8, 1.5, 4.5, '#dc2626');
      px(ctx, 11.5, 12.5, 1.5, 4.5, '#334155');
      px(ctx, 11, 11.5, 2.5, 2.5, '#f59e0b');
      break;
    case 'relic_iron_axe':
      px(ctx, 7, 17, 3, 3, '#5c3b24');
      px(ctx, 9, 14, 3, 3, '#784824');
      px(ctx, 11, 11, 3, 3, '#784824');
      px(ctx, 13, 8, 3, 3, '#5c3b24');
      px(ctx, 13, 4, 6, 6, '#64748b');
      px(ctx, 16, 3, 4, 7, '#cbd5e1');
      px(ctx, 18, 4, 2, 5, '#b45309');
      break;
    case 'ancient_mason_belt':
      px(ctx, 3, 10, 18, 6, '#5c3b24');
      px(ctx, 4, 11, 16, 4, '#92400e');
      px(ctx, 9, 9, 6, 8, '#d97706');
      px(ctx, 10.5, 10.5, 3, 5, '#451a03');
      px(ctx, 6, 12, 2, 2, '#cbd5e1');
      px(ctx, 16, 12, 2, 2, '#cbd5e1');
      break;
    case 'aged_stamina_elixir':
      px(ctx, 9, 4, 6, 3, '#784824');
      px(ctx, 10, 7, 4, 3, '#cbd5e1');
      drawOval(ctx, 12, 15, 6.2, 5.8, '#0e7490');
      drawOval(ctx, 12, 15.5, 4.8, 4.2, '#22d3ee');
      px(ctx, 9.5, 12.5, 2, 3, '#ecfeff');
      px(ctx, 13, 14, 2, 2, '#a7f3d0');
      break;
    case 'livestock_chicken_seed':
    case 'exotic_chicken_seed': {
      const exo = item === 'exotic_chicken_seed';
      drawOval(ctx, 12, 13, 6.5, 5.5, exo ? '#facc15' : '#f8f0dc');
      px(ctx, 14, 7, 3, 3, exo ? '#f97316' : '#dc2626');
      px(ctx, 17, 10, 3, 2, '#f59e0b');
      px(ctx, 14, 10, 1.5, 1.5, '#1e1b18');
      if (exo) px(ctx, 7, 9, 2, 2, '#fef08a');
      break;
    }
    case 'livestock_cow_seed':
    case 'exotic_cow_seed': {
      const exo = item === 'exotic_cow_seed';
      px(ctx, 5, 9, 13, 9, exo ? '#334155' : '#f5f5f4');
      px(ctx, 7, 11, 4, 4, exo ? '#fbbf24' : '#475569');
      px(ctx, 15, 10, 5, 6, exo ? '#475569' : '#f5a9a9');
      px(ctx, 17, 12, 1.5, 1.5, '#1c120b');
      break;
    }
    case 'livestock_sheep_seed':
    case 'exotic_sheep_seed': {
      const exo = item === 'exotic_sheep_seed';
      drawOval(ctx, 11, 13, 7, 5.5, exo ? '#cbd5e1' : '#f5f2ea');
      drawOval(ctx, 17, 12, 3.5, 3, exo ? '#475569' : '#64748b');
      px(ctx, 17, 11, 1.5, 1.5, '#f8fafc');
      if (exo) px(ctx, 7, 8, 2, 2, '#e0f2fe');
      break;
    }
    case 'livestock_barn_kit':
      px(ctx, 4, 10, 16, 11, '#b91c1c');
      px(ctx, 3, 6, 18, 5, '#7f1d1d');
      px(ctx, 9, 13, 6, 8, '#fef3c7');
      px(ctx, 10, 14, 4, 6, '#92400e');
      px(ctx, 10, 7, 4, 3, '#fde047');
      break;
    case 'imperial_greatsword':
      px(ctx, 5, 16, 4, 4, '#4f2814');
      px(ctx, 7, 13, 8, 3, '#f0c858');
      px(ctx, 10, 8, 6, 6, '#e6be58');
      px(ctx, 14, 3, 5, 6, '#fff4b8');
      px(ctx, 11, 9, 2, 5, '#d9322c');
      break;
    case 'hero_cloak':
      px(ctx, 6, 5, 12, 14, '#7a1920');
      px(ctx, 7, 6, 10, 12, '#b8252c');
      px(ctx, 6, 5, 12, 3, '#f0c858');
      px(ctx, 10, 10, 4, 5, '#ffe57f');
      break;
    // --- Secret Documents ---
    case 'doc_defense_map':
    case 'doc_army_plan':
    case 'doc_trade_intel':
    case 'doc_official_list':
    case 'doc_fortress_weakness':
    case 'doc_weapon_blueprint':
    case 'doc_conflict_intel': {
      const seal =
        item === 'doc_defense_map'
          ? '#2e69a6'
          : item === 'doc_army_plan'
            ? '#b8252c'
            : item === 'doc_trade_intel'
              ? '#c99326'
              : item === 'doc_official_list'
                ? '#7e30b8'
                : item === 'doc_fortress_weakness'
                  ? '#366e59'
                  : item === 'doc_weapon_blueprint'
                    ? '#2f8299'
                    : '#b85a26';
      px(ctx, 4, 4, 16, 16, '#8f7349');
      px(ctx, 5, 5, 14, 14, '#f2e4c2');
      px(ctx, 7, 8, 10, 1, '#594128');
      px(ctx, 7, 11, 8, 1, '#594128');
      px(ctx, 7, 14, 6, 1, '#594128');
      drawOval(ctx, 15, 15, 3, 3, seal);
      px(ctx, 14, 14, 2, 2, '#fff7cc');
      break;
    }
    // --- Illegal Stealth Gear ---
    case 'lockpick_set':
      px(ctx, 5, 7, 14, 10, '#362b26');
      px(ctx, 7, 9, 2, 7, '#cfd8e3');
      px(ctx, 11, 8, 2, 8, '#eef5fc');
      px(ctx, 15, 9, 2, 7, '#b8c4d0');
      px(ctx, 10, 6, 4, 2, '#f0c858');
      break;
    case 'infiltration_cloak':
      px(ctx, 6, 5, 12, 14, '#15121c');
      px(ctx, 7, 6, 10, 12, '#2d243b');
      px(ctx, 8, 6, 8, 3, '#6b5294');
      px(ctx, 10, 11, 4, 2, '#c7a4ff');
      break;
    case 'forged_identity':
      px(ctx, 4, 6, 16, 12, '#47362b');
      px(ctx, 5, 7, 14, 10, '#e8dcc0');
      px(ctx, 7, 9, 4, 5, '#7a5944');
      px(ctx, 12, 9, 5, 1, '#36261d');
      px(ctx, 12, 12, 4, 1, '#36261d');
      px(ctx, 14, 14, 3, 2, '#a82226');
      break;
    case 'forbidden_blade':
      px(ctx, 5, 16, 4, 4, '#1f1029');
      px(ctx, 7, 13, 8, 3, '#7834a6');
      px(ctx, 10, 8, 6, 6, '#3c1854');
      px(ctx, 14, 3, 5, 6, '#c75eff');
      px(ctx, 15, 4, 2, 4, '#ffe6ff');
      break;
    case 'stealth_armor':
      px(ctx, 6, 5, 12, 14, '#14121a');
      px(ctx, 7, 6, 10, 12, '#2a2736');
      px(ctx, 9, 8, 6, 2, '#7c629c');
      px(ctx, 8, 13, 8, 2, '#4a3d5c');
      break;
    case 'smoke_bomb':
      drawOval(ctx, 12, 14, 6, 6, '#2d3138');
      drawOval(ctx, 11, 13, 4, 4, '#565c66');
      px(ctx, 11, 6, 2, 3, '#c7a45f');
      px(ctx, 13, 4, 3, 2, '#d9e3eb');
      px(ctx, 9, 11, 2, 2, '#8b95a6');
      break;
    case 'shadow_tonic':
      px(ctx, 9, 4, 6, 3, '#c2b0d9');
      px(ctx, 10, 7, 4, 3, '#3c2559');
      drawOval(ctx, 12, 14, 6, 6, '#24143b');
      drawOval(ctx, 12, 14, 5, 5, '#6d38b5');
      px(ctx, 10, 12, 3, 4, '#c084ff');
      px(ctx, 11, 11, 1, 2, '#f4e6ff');
      break;
    case 'hunter_snare':
      drawOval(ctx, 12, 13, 7, 5, '#7a5634');
      drawOval(ctx, 12, 13, 5, 3, '#2d2118');
      px(ctx, 5, 11, 3, 3, '#b8b0a4');
      px(ctx, 16, 11, 3, 3, '#b8b0a4');
      px(ctx, 11, 6, 2, 5, '#a67b4d');
      px(ctx, 10, 16, 4, 2, '#c2935e');
      break;
    case 'mystery_curio':
      px(ctx, 5, 8, 14, 11, '#472a4f');
      px(ctx, 6, 9, 12, 9, '#6e3f78');
      px(ctx, 4, 7, 16, 3, '#9c6836');
      px(ctx, 10, 11, 4, 4, '#f4c65b');
      px(ctx, 11, 12, 2, 2, '#2b1b30');
      px(ctx, 7, 5, 2, 2, '#8ef5ff');
      px(ctx, 15, 4, 2, 2, '#ffe07d');
      break;
    case 'abduction_contract':
      // Dark scroll + coiled rope tie
      px(ctx, 6, 5, 12, 14, '#2b2029');
      px(ctx, 7, 6, 10, 12, '#cbb89d');
      px(ctx, 8, 8, 8, 1, '#523c2d');
      px(ctx, 8, 10, 6, 1, '#523c2d');
      px(ctx, 8, 12, 7, 1, '#8c231c');
      // Red wax seal & dark rope band
      px(ctx, 10, 14, 4, 3, '#9e1c20');
      px(ctx, 5, 10, 2, 4, '#4a3525');
      px(ctx, 17, 10, 2, 4, '#4a3525');
      break;
    case 'slavery_seal':
      // Iron shackle ring with dark purple glowing rune
      drawOval(ctx, 12, 12, 7, 7, '#2d2838');
      drawOval(ctx, 12, 12, 5, 5, '#191420');
      px(ctx, 10, 9, 4, 6, '#9333ea');
      px(ctx, 11, 10, 2, 4, '#e9d5ff');
      px(ctx, 5, 11, 3, 2, '#64748b');
      px(ctx, 16, 11, 3, 2, '#64748b');
      break;
    case 'nightshade_poison':
      // Vial with skull-green/violet venom
      px(ctx, 10, 4, 4, 3, '#5e422e');
      px(ctx, 9, 7, 6, 2, '#475569');
      px(ctx, 7, 9, 10, 10, '#1f2937');
      px(ctx, 8, 10, 8, 8, '#4c1d95');
      px(ctx, 8, 13, 8, 5, '#84cc16');
      px(ctx, 10, 11, 2, 2, '#d9f99d');
      break;
    // --- Supernatural Rare Drops ---
    case 'ancient_magic_core':
      drawOval(ctx, 12, 12, 7, 7, '#22496e');
      drawOval(ctx, 12, 12, 5, 5, '#4ee0f0');
      px(ctx, 10, 9, 4, 4, '#e6ffff');
      px(ctx, 4, 11, 3, 2, '#e6be58');
      px(ctx, 17, 11, 3, 2, '#e6be58');
      break;
    case 'spirit_crystal':
      px(ctx, 9, 4, 6, 16, '#2b8a99');
      px(ctx, 7, 8, 10, 8, '#54e8f5');
      px(ctx, 10, 6, 4, 10, '#e6ffff');
      break;
    case 'shadow_essence':
      drawOval(ctx, 12, 13, 7, 7, '#1a0c2e');
      drawOval(ctx, 12, 12, 5, 5, '#6b29a8');
      drawOval(ctx, 11, 10, 2.5, 2.5, '#d98cff');
      break;
    case 'enchanted_bone':
      px(ctx, 5, 10, 14, 4, '#c7f5eb');
      px(ctx, 4, 8, 4, 4, '#63d8c0');
      px(ctx, 16, 12, 4, 4, '#63d8c0');
      px(ctx, 10, 11, 4, 2, '#2d7a6e');
      break;
    case 'arcane_heart':
      drawOval(ctx, 12, 13, 7, 7, '#2e1d5c');
      drawOval(ctx, 12, 12, 5, 5, '#ff4ad8');
      drawOval(ctx, 10, 10, 2.5, 2.5, '#ffd4f5');
      break;
    case 'legendary_spell_scroll':
      px(ctx, 5, 4, 14, 16, '#b8861e');
      px(ctx, 6, 5, 12, 14, '#fff2c2');
      px(ctx, 8, 8, 8, 2, '#7e30b8');
      px(ctx, 8, 12, 8, 2, '#2e7fb0');
      px(ctx, 10, 15, 4, 3, '#ff4ad8');
      break;
    // --- Supernatural Crafted Upgrades ---
    case 'arcane_staff':
      px(ctx, 10, 8, 3, 13, '#4f321e');
      drawOval(ctx, 11.5, 6, 5, 5, '#3b51b8');
      drawOval(ctx, 11.5, 6, 3, 3, '#7ce8ff');
      px(ctx, 10.5, 4.5, 2, 2, '#ffffff');
      break;
    case 'void_edge':
      px(ctx, 5, 16, 4, 4, '#110a1c');
      px(ctx, 7, 13, 8, 3, '#63d8c0');
      px(ctx, 10, 8, 6, 6, '#26143b');
      px(ctx, 14, 3, 5, 6, '#ff4ad8');
      px(ctx, 15, 4, 2, 4, '#ffe6fa');
      break;
    case 'celestial_aegis':
      px(ctx, 6, 5, 12, 14, '#4d3614');
      px(ctx, 7, 6, 10, 12, '#e6be58');
      px(ctx, 9, 8, 6, 6, '#fff9d6');
      px(ctx, 10, 10, 4, 4, '#7ce8ff');
      break;
    case 'ancient_stone':
      px(ctx, 6, 7, 12, 11, '#58665e');
      px(ctx, 7, 8, 10, 9, '#7a8a80');
      px(ctx, 9, 10, 6, 2, '#62d6c8');
      px(ctx, 11, 13, 3, 2, '#3d5e48');
      break;
    case 'jasmine_flower':
      px(ctx, 11, 14, 2, 6, '#3f7d47');
      drawOval(ctx, 12, 10, 5, 5, '#f8fafc');
      drawOval(ctx, 12, 10, 2, 2, '#fde047');
      break;
    case 'incense':
      px(ctx, 8, 16, 8, 4, '#6b4226');
      px(ctx, 11, 7, 2, 10, '#c08457');
      px(ctx, 11, 5, 2, 2, '#fb923c');
      px(ctx, 12, 2, 2, 3, '#cbd5e1');
      break;
    case 'spirit_mustika':
      drawOval(ctx, 12, 12, 6, 6, '#0f766e');
      drawOval(ctx, 12, 12, 4, 4, '#2dd4bf');
      px(ctx, 10, 9, 2, 2, '#ecfeff');
      break;
    case 'spirit_dust':
      px(ctx, 7, 13, 10, 6, '#5eead4');
      px(ctx, 9, 10, 6, 4, '#99f6e4');
      px(ctx, 11, 7, 2, 2, '#ecfeff');
      break;
    case 'ectoplasm':
      drawOval(ctx, 12, 13, 6, 6, '#22c55e');
      drawOval(ctx, 12, 12, 4, 4, '#86efac');
      px(ctx, 9, 10, 2, 2, '#f0fdf4');
      break;
    case 'dark_fur':
    case 'guardian_pelt':
      px(ctx, 6, 7, 12, 11, item === 'dark_fur' ? '#2c2533' : '#854d0e');
      px(ctx, 8, 9, 8, 7, item === 'dark_fur' ? '#4a3d55' : '#ca8a04');
      if (item === 'guardian_pelt') px(ctx, 9, 10, 2, 5, '#1e293b');
      break;
    case 'ancient_claw':
    case 'spirit_fang':
      px(ctx, 11, 4, 4, 6, item === 'spirit_fang' ? '#a5f3fc' : '#d6d3d1');
      px(ctx, 9, 9, 5, 7, item === 'spirit_fang' ? '#67e8f9' : '#a8a29e');
      px(ctx, 7, 15, 4, 5, '#44403c');
      break;
    case 'spirit_flame':
    case 'burning_core':
      drawOval(ctx, 12, 13, 6, 6, item === 'burning_core' ? '#ea580c' : '#0284c7');
      drawOval(ctx, 12, 11, 4, 5, item === 'burning_core' ? '#fb923c' : '#38bdf8');
      px(ctx, 11, 9, 2, 3, '#f0f9ff');
      break;
    case 'phantom_hair':
    case 'white_veil':
      px(ctx, 7, 6, 10, 13, item === 'white_veil' ? '#e2e8f0' : '#94a3b8');
      px(ctx, 9, 8, 6, 10, item === 'white_veil' ? '#f8fafc' : '#cbd5e1');
      px(ctx, 10, 17, 2, 3, '#64748b');
      break;
    case 'ancient_spirit_key':
      drawOval(ctx, 9, 9, 4, 4, '#2dd4bf');
      drawOval(ctx, 9, 9, 2, 2, '#0f172a');
      px(ctx, 12, 9, 7, 2, '#fbbf24');
      px(ctx, 16, 11, 2, 3, '#fbbf24');
      px(ctx, 18, 11, 1, 2, '#fbbf24');
      break;
    case 'ghost_mushroom':
      px(ctx, 10, 13, 4, 6, '#e2e8f0');
      drawOval(ctx, 12, 10, 6, 4, '#5eead4');
      px(ctx, 10, 8, 2, 2, '#f0fdfa');
      break;
    case 'moonflower':
      px(ctx, 11, 14, 2, 6, '#38bdf8');
      drawOval(ctx, 12, 10, 5, 5, '#e0f2fe');
      px(ctx, 11, 9, 2, 2, '#bae6fd');
      break;
    case 'spirit_root':
      px(ctx, 9, 8, 6, 9, '#a16207');
      px(ctx, 7, 15, 3, 4, '#713f12');
      px(ctx, 14, 15, 3, 4, '#713f12');
      px(ctx, 11, 6, 2, 3, '#5eead4');
      break;
    case 'blood_lotus':
      px(ctx, 8, 15, 8, 4, '#14532d');
      drawOval(ctx, 12, 11, 6, 4, '#be123c');
      drawOval(ctx, 12, 10, 3, 3, '#fb7185');
      break;
    case 'eternal_grass':
      px(ctx, 9, 10, 2, 10, '#2dd4bf');
      px(ctx, 12, 8, 2, 12, '#34d399');
      px(ctx, 15, 11, 2, 9, '#10b981');
      break;
    case 'phantom_fish':
      drawOval(ctx, 12, 12, 6, 4, '#67e8f9');
      px(ctx, 5, 10, 3, 4, '#22d3ee');
      px(ctx, 15, 11, 2, 2, '#0f172a');
      break;
    case 'spirit_seed_pack':
      px(ctx, 6, 5, 12, 14, '#1e3a3a');
      px(ctx, 7, 6, 10, 12, '#115e59');
      drawOval(ctx, 12, 12, 3, 3, '#5eead4');
      break;
    case 'soul_kris':
      px(ctx, 6, 16, 4, 4, '#713f12');
      px(ctx, 9, 13, 3, 3, '#fbbf24');
      px(ctx, 11, 10, 3, 3, '#2dd4bf');
      px(ctx, 13, 7, 3, 3, '#5eead4');
      px(ctx, 15, 4, 3, 3, '#ccfbf1');
      break;
    case 'banaspati_blade':
      px(ctx, 5, 16, 4, 4, '#451a03');
      px(ctx, 8, 13, 5, 3, '#f97316');
      px(ctx, 11, 8, 5, 5, '#38bdf8');
      px(ctx, 14, 3, 5, 6, '#e0f2fe');
      break;
    case 'tiger_fang_spear':
      px(ctx, 6, 16, 3, 5, '#78350f');
      px(ctx, 9, 12, 3, 4, '#92400e');
      px(ctx, 12, 8, 3, 4, '#b45309');
      px(ctx, 14, 4, 4, 5, '#a5f3fc');
      break;
    case 'phantom_cloak':
      px(ctx, 6, 5, 12, 15, '#334155');
      px(ctx, 8, 6, 8, 12, '#cbd5e1');
      px(ctx, 10, 8, 4, 4, '#2dd4bf');
      break;
    case 'spirit_amulet':
      px(ctx, 10, 4, 4, 4, '#fbbf24');
      drawOval(ctx, 12, 13, 5, 5, '#0d9488');
      drawOval(ctx, 12, 13, 3, 3, '#5eead4');
      break;
    case 'spirit_elixir':
    case 'water_ward_flask':
      px(ctx, 10, 5, 4, 3, '#cbd5e1');
      drawOval(ctx, 12, 14, 6, 5, item === 'spirit_elixir' ? '#e11d48' : '#0284c7');
      px(ctx, 10, 12, 2, 2, '#f0f9ff');
      break;
    case 'prabu_crown':
      px(ctx, 5, 12, 14, 6, '#d97706');
      px(ctx, 6, 8, 3, 4, '#fbbf24');
      px(ctx, 10, 6, 4, 6, '#fde047');
      px(ctx, 15, 8, 3, 4, '#fbbf24');
      px(ctx, 11, 13, 2, 2, '#2dd4bf');
      break;
    default:
      if (def.category === 'seeds' && def.cropId && CROPS[def.cropId]) {
        const crop = CROPS[def.cropId];
        px(ctx, 6, 5, 12, 14, '#e3cfa0');
        px(ctx, 7, 6, 10, 12, '#f5e6c4');
        drawOval(ctx, 12, 12, 4, 4, crop.color);
      } else if (def.cropId && CROPS[def.cropId]) {
        const crop = CROPS[def.cropId];
        drawOval(ctx, 12, 13, 6, 6, crop.color);
        px(ctx, 10, 10, 3, 3, crop.accentColor);
      } else {
        // Safe non-blank fallback emblem so no item can ever render invisible
        px(ctx, 5, 5, 14, 14, '#473a2d');
        px(ctx, 6, 6, 12, 12, '#9e7d52');
        px(ctx, 8, 8, 8, 8, '#f0cf82');
      }
      break;
  }
  return c;
}

export function createSpriteAtlas(): SpriteAtlas {
  const grassPal = ['#5c9c46', '#6eb04d', '#498238', '#83c456'];
  const meadowPal = ['#6ca848', '#80bd54', '#558c3c', '#98d462'];
  const forestPal = ['#3d733e', '#4d8746', '#2e5932', '#629c52'];

  const tiles: Record<number, HTMLCanvasElement[]> = {
    [TileType.GRASS]: [0, 1, 2, 3].map((v) => drawGrassTile(v, grassPal, 100)),
    [TileType.MEADOW_GRASS]: [0, 1, 2, 3].map((v) => drawGrassTile(v, meadowPal, 200)),
    [TileType.FOREST_FLOOR]: [0, 1, 2, 3].map((v) => drawGrassTile(v, forestPal, 300)),
    [TileType.SAND]: [0, 1, 2].map((v) => drawTexturedTile('#e6cc93', '#eed8a8', '#d2b274', 3000 + v * 59)),
    [TileType.DIRT]: [0, 1, 2].map((v) => drawTexturedTile('#c79b65', '#d4ab77', '#ab7e4e', 4000 + v * 41)),
    [TileType.BRIDGE]: [drawBridgeTile()],
    [TileType.STONE_FLOOR]: [drawStoneFloorTile()],
    [TileType.MOUNTAIN]: [0, 1].map((v) => drawTexturedTile('#7a8082', '#959c9e', '#5d6366', 6000 + v * 37, 55)),
    [TileType.CAVE_FLOOR]: [0, 1].map((v) => drawTexturedTile('#3b3c45', '#4c4e59', '#2b2c33', 7000 + v * 29, 45)),
    [TileType.RUINS_FLOOR]: [0, 1].map((v) => drawRuinsTile(v)),
    [TileType.TILLED_SOIL]: [drawTilledTile(false)],
    [TileType.WATERED_SOIL]: [drawTilledTile(true)],
    [TileType.SNOW]: [0, 1, 2].map((v) => drawTexturedTile('#bdcedb', '#d4e1eb', '#a3b6c6', 8100 + v * 31, 28)),
    [TileType.DESERT_SAND]: [0, 1, 2].map((v) => drawTexturedTile('#d8b880', '#e5cba0', '#be9b63', 8200 + v * 37, 30)),
    [TileType.SWAMP_MUD]: [0, 1, 2].map((v) => drawTexturedTile('#435c3e', '#567247', '#344a2f', 8300 + v * 41, 30)),
    [TileType.VOLCANIC_ROCK]: [0, 1].map((v) => drawTexturedTile('#43393c', '#58484c', '#2f2729', 8400 + v * 43, 30)),
    [TileType.CRYSTAL_FLOOR]: [0, 1, 2].map((v) => drawTexturedTile('#4a6178', '#74b7cf', '#354759', 8500 + v * 47, 28)),
    [TileType.DARK_FLOOR]: [0, 1, 2].map((v) => drawTexturedTile('#343545', '#494860', '#252632', 8600 + v * 53, 28)),
    [TileType.DRAGON_GROUND]: [0, 1].map((v) => drawTexturedTile('#563933', '#7a4b3f', '#3d2722', 8700 + v * 59, 32)),
    [TileType.LAVA]: [0, 1].map((v) => drawTexturedTile('#de632c', '#f5c24a', '#a83318', 8800 + v * 61, 32)),
  };

  const cropIds = Object.keys(CROPS) as CropId[];
  const crops = {} as Record<CropId, HTMLCanvasElement[]>;
  for (const cid of cropIds) {
    crops[cid] = [0, 1, 2, 3].map((s) => drawCropStage(cid, s));
  }

  const itemIds = Object.keys(ITEMS) as ItemId[];
  const items = {} as Record<ItemId, HTMLCanvasElement>;
  for (const id of itemIds) items[id] = drawItemIcon(id);

  // Calm harmonious palettes: Sage Spring, Golden-Amber Autumn, Cool Dusty-Slate Winter (no glare white!)
  const springGrass = ['#78a66c', '#8ab67a', '#648e5a', '#9fc98a'];
  const springMeadow = ['#85b074', '#98bf82', '#6f9662', '#afd495'];
  const springForest = ['#587f5a', '#6b946a', '#46694a', '#82ad7d'];
  const summerGrass = ['#77ab5c', '#8bbd6b', '#62914b', '#a2cf7e'];
  const summerMeadow = ['#85b864', '#99c974', '#6d9d50', '#b2de8a'];
  const summerForest = ['#4f7e4d', '#62945e', '#3e663d', '#7aad73'];
  const autumnGrass = ['#b38e56', '#c5a064', '#977443', '#d6b475'];
  const autumnMeadow = ['#bd975a', '#cfa968', '#9f7b45', '#dfc07c'];
  const autumnForest = ['#896541', '#9f764b', '#6e4e31', '#bc925e'];

  const sakuraGrass = ['#7ea971', '#92ba82', '#68925e', '#f2bed0'];
  const sakuraMeadow = ['#8cb47a', '#9fc58d', '#739a65', '#f7d2df'];
  const sakuraForest = ['#5b825d', '#6f986f', '#476b4b', '#e5b0c2'];
  const seasonalTiles: Record<Season, Record<number, HTMLCanvasElement[]>> = {
    Spring: {
      [TileType.GRASS]: [0, 1, 2, 3].map((v) => drawGrassTile(v, springGrass, 100)),
      [TileType.MEADOW_GRASS]: [0, 1, 2, 3].map((v) => drawGrassTile(v, springMeadow, 200)),
      [TileType.FOREST_FLOOR]: [0, 1, 2, 3].map((v) => drawGrassTile(v, springForest, 300)),
      [TileType.DIRT]: tiles[TileType.DIRT],
    },
    Sakura: {
      [TileType.GRASS]: [0, 1, 2, 3].map((v) => drawGrassTile(v, sakuraGrass, 100)),
      [TileType.MEADOW_GRASS]: [0, 1, 2, 3].map((v) => drawGrassTile(v, sakuraMeadow, 200)),
      [TileType.FOREST_FLOOR]: [0, 1, 2, 3].map((v) => drawGrassTile(v, sakuraForest, 300)),
      [TileType.DIRT]: [0, 1, 2].map((v) => drawTexturedTile('#c89b79', '#d9b193', '#a77c5c', 4050 + v * 41)),
    },
    Summer: {
      [TileType.GRASS]: [0, 1, 2, 3].map((v) => drawGrassTile(v, summerGrass, 100)),
      [TileType.MEADOW_GRASS]: [0, 1, 2, 3].map((v) => drawGrassTile(v, summerMeadow, 200)),
      [TileType.FOREST_FLOOR]: [0, 1, 2, 3].map((v) => drawGrassTile(v, summerForest, 300)),
      [TileType.DIRT]: [0, 1, 2].map((v) => drawTexturedTile('#cfb080', '#dcc094', '#b49466', 4100 + v * 41)),
    },
    Autumn: {
      [TileType.GRASS]: [0, 1, 2, 3].map((v) => drawGrassTile(v, autumnGrass, 100)),
      [TileType.MEADOW_GRASS]: [0, 1, 2, 3].map((v) => drawGrassTile(v, autumnMeadow, 200)),
      [TileType.FOREST_FLOOR]: [0, 1, 2, 3].map((v) => drawGrassTile(v, autumnForest, 300)),
      [TileType.DIRT]: [0, 1, 2].map((v) => drawTexturedTile('#ad865f', '#be9870', '#906c4a', 4200 + v * 41)),
    },
    Winter: {
      [TileType.GRASS]: [0, 1, 2, 3].map((v) => drawWinterSnowTile(v, 'grass', 100)),
      [TileType.MEADOW_GRASS]: [0, 1, 2, 3].map((v) => drawWinterSnowTile(v, 'meadow', 200)),
      [TileType.FOREST_FLOOR]: [0, 1, 2, 3].map((v) => drawWinterSnowTile(v, 'forest', 300)),
      [TileType.DIRT]: [0, 1, 2].map((v) => drawWinterDirtTile(v)),
    },
  };

  const iceTile = drawIceTile();
  const oakSpring = [0, 1, 2].map((v) => drawOakTree(v));
  const seasonalOakTree: Record<Season, HTMLCanvasElement[]> = {
    Spring: oakSpring,
    Sakura: [0, 1, 2].map((v) => drawSeasonalOakTree(v, 'Sakura')),
    Summer: [0, 1, 2].map((v) => drawSeasonalOakTree(v, 'Summer')),
    Autumn: [0, 1, 2].map((v) => drawSeasonalOakTree(v, 'Autumn')),
    Winter: [0, 1, 2].map((v) => drawSeasonalOakTree(v, 'Winter')),
  };
  const winterPineTree = [0, 1].map((v) => drawWinterPineTree(v));

  return {
    tiles,
    seasonalTiles,
    iceTile,
    waterFrames: [0, 1, 2, 3].map((f) => drawWaterFrame(f, false)),
    deepWaterFrames: [0, 1, 2, 3].map((f) => drawWaterFrame(f, true)),
    oakTree: oakSpring,
    seasonalOakTree,
    pineTree: [0, 1].map((v) => drawPineTree(v)),
    winterPineTree,
    elderTree: [0, 1].map((v) => {
      // Pohon Tua (Ancient Mossy Oak) — 64x72 split at y=46 (trunk/shadow below, wide layered canopy above)
      const [c, ctx] = makeCanvas(64, 72);
      // Wide ground shadow
      drawOval(ctx, 32, 62, 24, 6, 'rgba(18, 30, 16, 0.36)');
      // Thick gnarled roots & mossy trunk
      px(ctx, 18, 56, 28, 7, '#3d2817');
      px(ctx, 21, 38, 22, 24, '#4d321d');
      px(ctx, 23, 39, 10, 21, '#6b472a');
      px(ctx, 33, 42, 6, 18, '#3d2817');
      // Gnarled hollow & hanging moss beard
      px(ctx, 29, 47, 5, 7, '#21150c');
      px(ctx, 20, 44, 3, 8, '#537d3e');
      px(ctx, 40, 43, 3, 10, '#466b34');
      px(ctx, 22, 56, 5, 3, '#619147');
      px(ctx, 37, 57, 4, 3, '#537d3e');
      // Deep wide layered canopy (ancient olive-emerald + golden sunlight crown)
      const deep = v === 0 ? '#234224' : '#284729';
      const mid = v === 0 ? '#366334' : '#3d6938';
      const hi = v === 0 ? '#5b8f46' : '#6f9c4b';
      const moss = v === 0 ? '#7fa852' : '#96b359';
      drawOval(ctx, 32, 26, 27, 17, '#1b301c');
      drawOval(ctx, 20, 29, 15, 11, deep);
      drawOval(ctx, 44, 29, 15, 11, deep);
      drawOval(ctx, 32, 21, 21, 14, mid);
      drawOval(ctx, 21, 22, 12, 9, hi);
      drawOval(ctx, 41, 23, 11, 8, mid);
      drawOval(ctx, 32, 14, 14, 8, hi);
      drawOval(ctx, 28, 12, 8, 4, moss);
      // Hanging ancient vines below canopy edge
      px(ctx, 13, 35, 2, 11, '#4c7538');
      px(ctx, 18, 37, 2, 8, '#628f46');
      px(ctx, 46, 36, 2, 10, '#4c7538');
      px(ctx, 51, 34, 2, 7, '#628f46');
      // Subtle golden moss/acorn flecks
      px(ctx, 24, 19, 2, 2, '#d4b464');
      px(ctx, 38, 17, 2, 2, '#d4b464');
      px(ctx, 16, 27, 2, 2, '#8abf63');
      return c;
    }),
    mobTree: [0, 1].map((v) => {
      // Pohon Mob (Cursed Blighted Tree) — 64x72 split at y=46 with eerie glowing eyes & violet sap
      const [c, ctx] = makeCanvas(64, 72);
      drawOval(ctx, 32, 62, 21, 5.5, 'rgba(18, 10, 24, 0.42)');
      // Twisted dark charcoal-plum trunk
      px(ctx, 21, 56, 22, 6, '#1f1624');
      px(ctx, 24, 36, 16, 25, '#2b1e30');
      px(ctx, 26, 38, 6, 22, '#3d2c45');
      px(ctx, 19, 44, 6, 4, '#2b1e30');
      px(ctx, 39, 41, 6, 4, '#2b1e30');
      // Eerie glowing mob eyes inside trunk hollow!
      px(ctx, 27, 46, 10, 5, '#120a17');
      px(ctx, 28, 48, 3, 2, v === 0 ? '#ff4f6e' : '#c76bff');
      px(ctx, 33, 48, 3, 2, v === 0 ? '#ff4f6e' : '#c76bff');
      px(ctx, 29, 48, 1, 1, '#ffe6ea');
      px(ctx, 34, 48, 1, 1, '#ffe6ea');
      // Glowing sap drips
      px(ctx, 25, 53, 2, 4, v === 0 ? '#b83254' : '#8b3cc7');
      px(ctx, 38, 52, 2, 3, v === 0 ? '#b83254' : '#8b3cc7');
      // Jagged dark-crimson / shadowed-indigo canopy
      const dark = v === 0 ? '#1c1726' : '#181f24';
      const mid = v === 0 ? '#362342' : '#26383d';
      const hi = v === 0 ? '#5e2c61' : '#3d5e59';
      const glow = v === 0 ? '#e85d88' : '#7bf2d8';
      drawOval(ctx, 32, 24, 24, 15, '#110d17');
      drawOval(ctx, 19, 27, 13, 10, dark);
      drawOval(ctx, 45, 27, 13, 10, dark);
      drawOval(ctx, 32, 20, 18, 12, mid);
      drawOval(ctx, 24, 18, 10, 7, hi);
      drawOval(ctx, 38, 16, 9, 6, hi);
      // Twisted horn-like upper branches poking out
      px(ctx, 14, 13, 3, 8, '#2b1e30');
      px(ctx, 48, 12, 3, 8, '#2b1e30');
      // Luminous cursed spore dots
      px(ctx, 20, 22, 2, 2, glow);
      px(ctx, 35, 14, 2, 2, glow);
      px(ctx, 43, 24, 2, 2, glow);
      px(ctx, 28, 28, 2, 2, glow);
      return c;
    }),
    spiritTree: [0, 1].map((v) => {
      // Pohon Roh (Silver Spirit Blossom Tree) — 64x72 split at y=46
      const [c, ctx] = makeCanvas(64, 72);
      drawOval(ctx, 32, 62, 20, 5.5, 'rgba(30, 44, 62, 0.28)');
      // Pale birch/silver bark trunk
      px(ctx, 22, 57, 20, 5, '#8f98a6');
      px(ctx, 25, 38, 14, 23, '#b8c2cf');
      px(ctx, 27, 39, 6, 20, '#dde6f0');
      px(ctx, 31, 45, 5, 2, '#7d8899');
      px(ctx, 27, 51, 4, 2, '#7d8899');
      // Luminous cyan-teal / soft rose-pearl canopy
      const deep = v === 0 ? '#2b6b7d' : '#85426c';
      const mid = v === 0 ? '#4ca3b8' : '#d678ad';
      const hi = v === 0 ? '#91e3f2' : '#f7b8db';
      const spark = v === 0 ? '#e6fcff' : '#fff0f8';
      drawOval(ctx, 32, 24, 24, 15, deep);
      drawOval(ctx, 20, 28, 13, 10, mid);
      drawOval(ctx, 44, 28, 13, 10, mid);
      drawOval(ctx, 32, 19, 19, 12, hi);
      drawOval(ctx, 27, 14, 11, 6, spark);
      // Drifting blossom strands
      px(ctx, 14, 34, 2, 7, hi);
      px(ctx, 21, 36, 2, 6, spark);
      px(ctx, 45, 35, 2, 7, hi);
      px(ctx, 50, 33, 2, 5, spark);
      return c;
    }),
    rock: [0, 1].map((v) => drawRock(v, 'stone')),
    oreRock: [0, 1].map((v) => drawRock(v, 'crystal')),
    ironRock: [0, 1].map((v) => drawRock(v, 'iron')),
    coalRock: [0, 1].map((v) => drawRock(v, 'coal')),
    berryBushFull: drawBerryBush(true),
    berryBushEmpty: drawBerryBush(false),
    herbBush: [0, 1].map((v) => {
      // Semak Tanaman Obat (Medicinal Sage/Mint Herb Bush)
      const [c, ctx] = makeCanvas(32, 32);
      px(ctx, 6, 24, 20, 4, 'rgba(18, 34, 22, 0.28)');
      drawOval(ctx, 16, 20, 11, 7, '#224a36');
      drawOval(ctx, 12, 18, 7, 6, '#367554');
      drawOval(ctx, 20, 18, 7, 6, '#3e855f');
      drawOval(ctx, 16, 14, 8, 5, '#64b885');
      // Medicinal yellow/white tiny buds
      const bud = v === 0 ? '#ffe97a' : '#e6fff5';
      px(ctx, 10, 15, 2, 2, bud);
      px(ctx, 15, 11, 2, 2, bud);
      px(ctx, 21, 14, 2, 2, bud);
      px(ctx, 18, 20, 2, 2, bud);
      return c;
    }),
    fiberTuft: [0, 1].map((v) => {
      const [c, ctx] = makeCanvas(32, 32);
      px(ctx, 8, 25, 16, 3, 'rgba(20, 38, 22, 0.25)');
      const mid = v === 0 ? '#4c9440' : '#58a346';
      for (const [bx, by, w, h] of [
        [9, 14, 3, 12],
        [13, 11, 3, 15],
        [18, 12, 3, 14],
        [22, 16, 2, 10],
      ]) {
        px(ctx, bx, by, w, h, '#2f6930');
        px(ctx, bx, by, w - 1, h - 2, mid);
        px(ctx, bx, by, 1, 3, '#87c959');
      }
      return c;
    }),
    wildflower: [0, 1, 2, 3].map((v) => {
      const [c, ctx] = makeCanvas(32, 32);
      const col = ['#ffdf5c', '#f57ba2', '#82d1ff', '#ffffff'][v];
      px(ctx, 12, 16, 2, 9, '#397336');
      px(ctx, 18, 14, 2, 11, '#397336');
      px(ctx, 11, 14, 5, 3, col);
      px(ctx, 12, 13, 3, 5, col);
      px(ctx, 17, 12, 5, 3, col);
      px(ctx, 18, 11, 3, 5, col);
      px(ctx, 13, 15, 1, 1, '#e8951e');
      px(ctx, 19, 13, 1, 1, '#e8951e');
      return c;
    }),
    moonFlower: [0, 1].map((v) => {
      // Bunga Bulan (Rare glowing lavender/indigo night flower)
      const [c, ctx] = makeCanvas(32, 32);
      px(ctx, 10, 24, 12, 3, 'rgba(20, 20, 44, 0.25)');
      px(ctx, 12, 15, 2, 10, '#2e574e');
      px(ctx, 18, 13, 2, 12, '#2e574e');
      px(ctx, 14, 21, 3, 2, '#3d7063');
      const petal = v === 0 ? '#c4b5fd' : '#a5f3fc';
      const glow = v === 0 ? '#f3e8ff' : '#ecfeff';
      const core = v === 0 ? '#818cf8' : '#38bdf8';
      px(ctx, 10, 13, 6, 4, petal);
      px(ctx, 11, 11, 4, 7, petal);
      px(ctx, 12, 14, 2, 2, core);
      px(ctx, 16, 10, 6, 4, petal);
      px(ctx, 17, 8, 4, 7, petal);
      px(ctx, 18, 11, 2, 2, glow);
      return c;
    }),
    tropicalOrchid: [0, 1].map((v) => {
      // Anggrek Tropis (ASEAN crimson-gold / magenta orchid)
      const [c, ctx] = makeCanvas(32, 32);
      px(ctx, 8, 24, 16, 3, 'rgba(18, 34, 20, 0.25)');
      // Broad tropical leaf base
      px(ctx, 7, 20, 8, 4, '#2d6332');
      px(ctx, 17, 20, 8, 4, '#2d6332');
      px(ctx, 15, 11, 2, 14, '#36753b');
      const outer = v === 0 ? '#e11d74' : '#f97316';
      const inner = v === 0 ? '#fde047' : '#fef08a';
      const accent = v === 0 ? '#fb7185' : '#fb923c';
      px(ctx, 11, 12, 10, 5, outer);
      px(ctx, 13, 9, 6, 9, outer);
      px(ctx, 12, 13, 3, 3, accent);
      px(ctx, 17, 13, 3, 3, accent);
      px(ctx, 14, 12, 4, 3, inner);
      px(ctx, 13, 6, 5, 3, outer);
      px(ctx, 15, 7, 2, 1, inner);
      return c;
    }),
    mushroom: [0, 1].map((v) => {
      const [c, ctx] = makeCanvas(32, 32);
      px(ctx, 14, 19, 4, 7, '#e8d9be');
      px(ctx, 10, 13, 12, 7, v === 0 ? '#d9483b' : '#b07b4d');
      if (v === 0) {
        px(ctx, 13, 15, 2, 2, '#fff5e0');
        px(ctx, 18, 16, 2, 2, '#fff5e0');
      }
      return c;
    }),
    log: (() => {
      const [c, ctx] = makeCanvas(32, 32);
      px(ctx, 3, 21, 26, 6, 'rgba(20, 34, 20, 0.34)');
      px(ctx, 3, 14, 26, 10, '#593920');
      px(ctx, 4, 15, 24, 7, '#7a502f');
      px(ctx, 24, 14, 5, 10, '#d9b17b');
      px(ctx, 9, 12, 6, 3, '#4e8a43');
      return c;
    })(),
    campfireFrames: [0, 1, 2].map((frame) => {
      const [c, ctx] = makeCanvas(32, 32);
      drawOval(ctx, 16.5, 22.5, 12.2, 6.2, 'rgba(30, 26, 22, 0.32)');
      drawOval(ctx, 16, 21, 9.8, 5.2, '#4a3b30');
      const stones: [number, number][] = [
        [7.6, 20.4],
        [11.4, 25],
        [16.2, 26.2],
        [21.2, 24.8],
        [24.4, 20.4],
        [21, 16.2],
        [16, 15.2],
        [11, 16.2],
      ];
      for (const [sx, sy] of stones) {
        drawOval(ctx, sx, sy, 3.6, 2.8, OUTLINE_STONE);
        drawOval(ctx, sx, sy, 2.9, 2.2, '#757f84');
        drawOval(ctx, sx - 0.6, sy - 0.6, 1.6, 1.1, '#a6b1b6');
      }
      ctx.save();
      ctx.translate(16, 21);
      for (const ang of [-0.45, 0.45]) {
        ctx.save();
        ctx.rotate(ang);
        fillRoundRect(ctx, -7.2, -1.7, 14.4, 3.4, 1.4, '#7a4d2c', OUTLINE_WARM, 0.85);
        ctx.restore();
      }
      ctx.restore();
      const sway = (frame - 1) * 1.1;
      ctx.beginPath();
      ctx.moveTo(10.5, 21);
      ctx.quadraticCurveTo(8.8, 13.5, 16 + sway, 6.2);
      ctx.quadraticCurveTo(23.2, 13.5, 21.5, 21);
      ctx.quadraticCurveTo(16, 23.8, 10.5, 21);
      ctx.closePath();
      ctx.fillStyle = '#dc5b28';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(12.2, 20.8);
      ctx.quadraticCurveTo(11.4, 14.5, 16 + sway * 1.15, 9.5);
      ctx.quadraticCurveTo(20.6, 14.5, 19.8, 20.8);
      ctx.closePath();
      ctx.fillStyle = '#f59c2e';
      ctx.fill();
      drawOval(ctx, 16 + sway * 0.4, 18.2, 3.2, 4.1, '#ffd96a');
      drawOval(ctx, 16 + sway * 0.25, 19, 1.7, 2.3, '#fff6c4');
      return c;
    }),
    campfireOut: (() => {
      const [c, ctx] = makeCanvas(32, 32);
      drawOval(ctx, 16.5, 22.5, 12.2, 6.2, 'rgba(30, 26, 22, 0.28)');
      drawOval(ctx, 16, 21, 9.8, 5.2, '#4a3b30');
      const stones: [number, number][] = [
        [7.6, 20.4],
        [11.4, 25],
        [16.2, 26.2],
        [21.2, 24.8],
        [24.4, 20.4],
        [21, 16.2],
        [16, 15.2],
        [11, 16.2],
      ];
      for (const [sx, sy] of stones) {
        drawOval(ctx, sx, sy, 3.6, 2.8, OUTLINE_STONE);
        drawOval(ctx, sx, sy, 2.9, 2.2, '#707a7f');
        drawOval(ctx, sx - 0.6, sy - 0.6, 1.6, 1.1, '#9ca7ac');
      }
      drawOval(ctx, 16, 20.6, 5.2, 2.5, '#595552');
      drawOval(ctx, 15.5, 20.2, 3, 1.3, '#807c79');
      return c;
    })(),
    bonfireFrames: [0, 1, 2].map((f) => drawBonfireFrame(f, true)),
    bonfireOut: drawBonfireFrame(0, false),
    torchFrames: [0, 1].map((f) => drawTorchFrame(f)),
    furnaceFrames: [0, 1].map((f) => drawFurnaceFrame(f)),
    shrine: (() => {
      const [c, ctx] = makeCanvas(44, 52);
      drawOval(ctx, 22.5, 43.5, 16.5, 5.2, 'rgba(22, 34, 30, 0.3)');
      fillRoundRect(ctx, 8, 33.5, 28, 8.2, 2.8, '#7e8c8f', OUTLINE_STONE, 1.15);
      fillRoundRect(ctx, 12.2, 10, 19.6, 25.5, 4, '#778587', OUTLINE_STONE, 1.2);
      fillRoundRect(ctx, 13.8, 11.5, 6.2, 22, 1.8, '#9aa8aa');
      fillRoundRect(ctx, 19.5, 14.5, 5, 12.5, 2.2, '#4ad6dc', '#265456', 0.9);
      drawOval(ctx, 22, 20, 1.6, 4.2, '#dcffff');
      return c;
    })(),
    signpost: (() => {
      const [c, ctx] = makeCanvas(32, 32);
      drawOval(ctx, 16.5, 26.5, 6.8, 2.4, 'rgba(30, 28, 22, 0.25)');
      fillRoundRect(ctx, 14, 13.5, 4, 14, 1.5, '#734b2c', OUTLINE_WARM, 0.95);
      fillRoundRect(ctx, 5, 7, 22, 11, 2.6, '#a37245', OUTLINE_WARM, 1.1);
      fillRoundRect(ctx, 6.5, 8.2, 19, 2.4, 1, '#c99a69');
      ctx.strokeStyle = 'rgba(71, 46, 33, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(8.5, 12.2);
      ctx.lineTo(20, 12.2);
      ctx.moveTo(8.5, 15.1);
      ctx.lineTo(23.5, 15.1);
      ctx.stroke();
      return c;
    })(),
    lilypad: [0, 1, 2, 3].map((v) => {
      const [c, ctx] = makeCanvas(32, 32);
      if (v === 0) {
        // Broad tropical lotus leaf pad with subtle notch & veins
        drawOval(ctx, 16, 17, 9, 7, '#2d6e3a');
        drawOval(ctx, 16, 16, 8, 6, '#3f8f48');
        px(ctx, 18, 12, 5, 3, 'rgba(30, 80, 95, 0.35)'); // leaf notch
        px(ctx, 13, 15, 5, 1, '#63b864');
        px(ctx, 11, 18, 4, 1, '#58a85a');
      } else if (v === 1) {
        // Blooming ASEAN pink lotus (teratai merah muda)
        drawOval(ctx, 16, 18, 9, 6.5, '#2f723c');
        drawOval(ctx, 16, 17, 7.5, 5.5, '#42944a');
        px(ctx, 11, 11, 10, 6, '#d95f8f');
        px(ctx, 12, 9, 8, 6, '#f48cb5');
        px(ctx, 14, 10, 4, 3, '#ffd2e4');
        px(ctx, 15, 12, 2, 2, '#f5d24c');
      } else if (v === 2) {
        // Blooming white-gold freshwater lotus (teratai putih)
        drawOval(ctx, 15, 18, 8.5, 6.5, '#2d6d3b');
        drawOval(ctx, 15, 17, 7, 5.5, '#3e8c49');
        px(ctx, 12, 11, 9, 6, '#dce6dc');
        px(ctx, 13, 9, 7, 5, '#fbfdf9');
        px(ctx, 15, 11, 3, 2, '#f5cc42');
      } else {
        // Water hyacinth cluster (eceng gondok) with soft purple blooms
        drawOval(ctx, 12, 18, 6, 4.5, '#387d3f');
        drawOval(ctx, 20, 19, 5.5, 4, '#3f8a46');
        drawOval(ctx, 16, 16, 6, 4.5, '#4e9e52');
        px(ctx, 11, 11, 4, 4, '#a17ad9');
        px(ctx, 12, 12, 2, 2, '#f7e16d');
        px(ctx, 18, 12, 4, 4, '#b894eb');
        px(ctx, 19, 13, 2, 2, '#f7e16d');
      }
      return c;
    }),
    reed: [0, 1, 2].map((v) => {
      const [c, ctx] = makeCanvas(32, 32);
      if (v === 0) {
        // Cattail / Tifa rawa
        px(ctx, 8, 13, 2, 16, '#326636');
        px(ctx, 12, 9, 2, 20, '#3e7b40');
        px(ctx, 18, 7, 2, 22, '#4c9449');
        px(ctx, 23, 12, 2, 17, '#346938');
        px(ctx, 12, 6, 3, 5, '#6b4226');
        px(ctx, 18, 4, 3, 5, '#7c4d2d');
      } else if (v === 1) {
        // Lush tropical swamp grass / gelagah air
        px(ctx, 7, 14, 2, 15, '#2f6a3b');
        px(ctx, 11, 10, 2, 19, '#448f48');
        px(ctx, 16, 8, 2, 21, '#58a856');
        px(ctx, 20, 11, 2, 18, '#3f8745');
        px(ctx, 24, 15, 2, 14, '#326d3a');
        px(ctx, 15, 6, 4, 3, '#d9d2b0'); // feathery plume
        px(ctx, 10, 8, 3, 2, '#e3dcb8');
      } else {
        // Tropical water fern / kangkung rawa cluster
        drawOval(ctx, 16, 20, 9, 5, '#2c6b39');
        drawOval(ctx, 12, 17, 5, 4, '#3e8c45');
        drawOval(ctx, 20, 17, 5, 4, '#44994c');
        drawOval(ctx, 16, 13, 5, 4, '#56ab59');
        px(ctx, 15, 11, 2, 2, '#e3f0d5');
      }
      return c;
    }),
    treasureClosed: drawChest(true, false),
    treasureOpen: drawChest(true, true),
    chest: drawChest(false, false),
    workbench: drawWorkbench(),
    cookingStation: drawCookingStation(),
    woodenHouse: drawHouse(false),
    stoneHouse: drawHouse(true),
    abandonedHouse: drawAbandonedHouse(),
    woodenFence: drawFence(),
    woodenWall: drawWoodenWall(),
    stoneWall: drawStoneWall(),
    woodenGateClosed: drawGate(false, false),
    woodenGateOpen: drawGate(false, true),
    stoneGateClosed: drawGate(true, false),
    stoneGateOpen: drawGate(true, true),
    watchtower: drawWatchtower(),
    defensiveSpikes: drawDefensiveSpikes(),
    bench: drawBench(),
    lamp: drawLamp(),
    ruinPillar: drawRuinPillar(),
    crops,
    items,
  };
}

export function drawMonsterSprite(
  ctx: CanvasRenderingContext2D,
  kind: MonsterKind,
  cx: number,
  footY: number,
  phase: number,
  hurt: boolean,
  roundPos = true,
  season?: Season
): void {
  ctx.save();
  ctx.translate(roundPos ? Math.round(cx) : cx, roundPos ? Math.round(footY) : footY);
  const sinP = Math.sin(phase);
  const cosP = Math.cos(phase);
  const hop = Math.abs(sinP) * (kind === 'slime' ? 5.2 : 2.6);
  const stride = sinP * 2.2;
  const legLiftA = Math.max(0, sinP) * 1.8;
  const legLiftB = Math.max(0, -sinP) * 1.8;
  const shScale = Math.max(0.58, 1 - hop * 0.058);
  const isWin = season === 'Winter';
  const isAut = season === 'Autumn';
  // Dynamic soft shadow scales naturally with jump/float height
  drawOval(ctx, 2, -1, 10 * shScale, 4 * shScale, `rgba(30, 34, 32, ${(0.28 * shScale).toFixed(2)})`);

  // Subtle gait tilt + recoil knock-tilt when hurt
  const bodyTilt = hurt ? -0.14 : sinP * (kind === 'slime' ? 0.045 : 0.032);
  ctx.rotate(bodyTilt);

  if (kind === 'slime') {
    const col = hurt ? '#f7f4eb' : isWin ? '#64b0b8' : isAut ? '#8ca854' : '#5bb374';
    const shade = hurt ? '#e2ddd0' : isWin ? '#488891' : isAut ? '#6d853e' : '#418c58';
    const hi = hurt ? '#ffffff' : isWin ? '#b5e6ec' : isAut ? '#cbe094' : '#a6e0b3';
    // Volume-preserving squash (flat on ground) and stretch (mid-air peak)
    const squash = 1 + (cosP * cosP - 0.5) * 0.24;
    ctx.save();
    ctx.translate(0, -hop);
    ctx.scale(squash, 1 / squash);
    drawOval(ctx, 0, -8.5, 10.2, 8.2, '#324d3a');
    drawOval(ctx, 0, -8.2, 9, 7, col);
    drawOval(ctx, 2, -6, 6.2, 4.2, shade);
    drawOval(ctx, -3.5, -11.8, 3.8, 2.2, hi);
    drawOval(ctx, -3.2, -8.2, 1.4, 1.5, '#312620');
    drawOval(ctx, 3.2, -8.2, 1.4, 1.5, '#312620');
    drawOval(ctx, -3.6, -8.8, 0.6, 0.6, '#fffdf5');
    drawOval(ctx, 2.8, -8.8, 0.6, 0.6, '#fffdf5');
    ctx.restore();
  } else if (kind === 'wild_boar') {
    const col = hurt ? '#f7f4eb' : isWin ? '#7d685c' : '#855c44';
    const hi = hurt ? '#ffffff' : isWin ? '#9a8477' : '#a67a5c';
    fillRoundRect(ctx, -8.5 + stride * 0.6, -6 - legLiftA * 0.7, 3.6, 6, 1.5, '#593b2a', OUTLINE_WARM, 1);
    fillRoundRect(ctx, 4.8 - stride * 0.6, -6 - legLiftB * 0.7, 3.6, 6, 1.5, '#593b2a', OUTLINE_WARM, 1);
    drawOval(ctx, 0, -9 - hop * 0.7, 11.5, 6.8, OUTLINE_WARM);
    drawOval(ctx, 0, -9 - hop * 0.7, 10.2, 5.6, col);
    drawOval(ctx, -2, -11 - hop * 0.7, 6.2, 2.8, hi);
    // Snout & curved tusks
    drawOval(ctx, 9, -8.5 - hop * 0.7, 3.6, 2.8, '#c2937c');
    drawOval(ctx, 9.8, -9.8 - hop * 0.7, 1.4, 2.5, '#efe6d0');
    drawOval(ctx, 5.2, -10.8 - hop * 0.7, 1.3, 1.3, '#30221a');
  } else if (kind === 'forest_wolf') {
    const col = hurt ? '#f7f4eb' : isWin ? '#8c99a6' : isAut ? '#6e6860' : '#65717d';
    const hi = hurt ? '#ffffff' : isWin ? '#b5c2cf' : '#8c98a3';
    // Animated bushy wolf tail
    drawOval(ctx, 11, -11 - hop * 0.6 + sinP * 1.8, 4.2, 2.2, '#46505a');
    fillRoundRect(ctx, -8.5 - stride * 0.85, -6 - legLiftB * 0.8, 3.4, 6.5, 1.4, '#46505a', OUTLINE_WARM, 0.9);
    fillRoundRect(ctx, 5 + stride * 0.85, -6 - legLiftA * 0.8, 3.4, 6.5, 1.4, '#46505a', OUTLINE_WARM, 0.9);
    drawOval(ctx, 0, -9.5 - hop * 0.75, 11, 6.2, '#323a42');
    drawOval(ctx, 0, -9.5 - hop * 0.75, 9.8, 5, col);
    drawOval(ctx, -2.2, -11.5 - hop * 0.75, 6, 2.4, hi);
    // Pointed wolf ears with subtle bob
    const earBob = sinP * 0.6;
    ctx.fillStyle = col;
    ctx.strokeStyle = '#323a42';
    ctx.lineWidth = 1;
    for (const ex of [-7.5, -2]) {
      ctx.beginPath();
      ctx.moveTo(ex - 2, -13 - hop * 0.75);
      ctx.lineTo(ex, -19.5 - hop * 0.75 + earBob);
      ctx.lineTo(ex + 2.5, -13 - hop * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    drawOval(ctx, -5.8, -10.5 - hop * 0.75, 1.3, 1.3, '#f2cc68');
    drawOval(ctx, -0.8, -10.5 - hop * 0.75, 1.3, 1.3, '#f2cc68');
  } else if (kind === 'bear') {
    const col = hurt ? '#f7f4eb' : isWin ? '#826b5e' : '#6e4c36';
    const hi = hurt ? '#ffffff' : isWin ? '#a18a7c' : '#946b4e';
    const bSway = sinP * 0.8;
    drawOval(ctx, -9, -22.5 - hop * 0.6, 3.4, 3.4, col);
    drawOval(ctx, 9, -22.5 - hop * 0.6, 3.4, 3.4, col);
    fillRoundRect(ctx, -11 + stride * 0.4, -7.5 - legLiftA * 0.55, 5.2, 7.5, 2, '#4a3122', OUTLINE_WARM, 1);
    fillRoundRect(ctx, 5.8 - stride * 0.4, -7.5 - legLiftB * 0.55, 5.2, 7.5, 2, '#4a3122', OUTLINE_WARM, 1);
    fillRoundRect(ctx, -13.5 + bSway * 0.5, -21 - hop * 0.6, 27, 16, 7.5, col, OUTLINE_WARM, 1.3);
    drawOval(ctx, -4 + bSway * 0.5, -17.5 - hop * 0.6, 6.5, 3.4, hi);
    drawOval(ctx, bSway, -12.5 - hop * 0.6, 4.8, 3.2, '#c7a485');
    drawOval(ctx, bSway, -13.5 - hop * 0.6, 2.2, 1.4, '#362319');
    drawOval(ctx, -5.2 + bSway, -16.8 - hop * 0.6, 1.3, 1.3, '#2d1d14');
    drawOval(ctx, 5.2 + bSway, -16.8 - hop * 0.6, 1.3, 1.3, '#2d1d14');
  } else if (kind === 'skeleton') {
    const col = hurt ? '#ffffff' : '#e6dfd0';
    const bladeSwing = sinP * 2.2;
    fillRoundRect(ctx, -4.5 + stride * 0.45, -10.5 - legLiftA, 3.2, 9.5, 1.5, col, '#524b42', 0.9);
    fillRoundRect(ctx, 1.3 - stride * 0.45, -10.5 - legLiftB, 3.2, 9.5, 1.5, col, '#524b42', 0.9);
    fillRoundRect(ctx, -5.2, -20.5 - hop * 0.6, 10.4, 11, 3.5, '#595248', '#3c362f', 1.1);
    fillRoundRect(ctx, -4, -19.2 - hop * 0.6, 8, 8.2, 2.5, col);
    drawOval(ctx, sinP * 0.5, -25.5 - hop * 0.6, 6.6, 5.8, '#3c362f');
    drawOval(ctx, sinP * 0.5, -25.5 - hop * 0.6, 5.4, 4.6, col);
    drawOval(ctx, -2.3 + sinP * 0.5, -25.5 - hop * 0.6, 1.5, 1.6, '#2b251f');
    drawOval(ctx, 2.3 + sinP * 0.5, -25.5 - hop * 0.6, 1.5, 1.6, '#2b251f');
    fillRoundRect(ctx, 6.5, -24 - hop * 0.6 + bladeSwing * 0.6, 2.4, 16, 1, '#a9b5bd', '#4a545c', 0.8); // swinging blade
  } else if (kind === 'ruin_guardian') {
    const col = hurt ? '#ffffff' : '#647d77';
    const hi = hurt ? '#ffffff' : '#89a69f';
    const armPump = sinP * 2.4;
    fillRoundRect(ctx, -12, -9 - legLiftA * 0.5, 8, 9, 2.5, '#485a56', OUTLINE_STONE, 1.1);
    fillRoundRect(ctx, 4, -9 - legLiftB * 0.5, 8, 9, 2.5, '#485a56', OUTLINE_STONE, 1.1);
    fillRoundRect(ctx, -22, -27 - hop * 0.5 + armPump, 7, 19, 3, '#546964', OUTLINE_STONE, 1.1);
    fillRoundRect(ctx, 15, -27 - hop * 0.5 - armPump, 7, 19, 3, '#546964', OUTLINE_STONE, 1.1);
    fillRoundRect(ctx, -17, -33 - hop * 0.5, 34, 26, 7, col, OUTLINE_STONE, 1.4);
    fillRoundRect(ctx, -13, -30 - hop * 0.5, 14, 9, 4, hi);
    const corePulse = 0.88 + Math.abs(sinP) * 0.22;
    drawOval(ctx, 0, -18 - hop * 0.5, 5.2 * corePulse, 5.2 * corePulse, '#5adbc5');
    drawOval(ctx, -1, -19 - hop * 0.5, 2.4, 2.4, '#e3fff9');
    drawOval(ctx, -6, -26.5 - hop * 0.5, 2.2, 1.8, '#6ef0d9');
    drawOval(ctx, 6, -26.5 - hop * 0.5, 2.2, 1.8, '#6ef0d9');
  } else if (kind === 'wendigo') {
    const col = hurt ? '#ffffff' : '#dce3e6';
    const bone = hurt ? '#ffffff' : '#b8b09c';
    px(ctx, -12, -3, 24, 5, 'rgba(12, 8, 16, 0.42)');
    // Tall lanky limbs & torso
    px(ctx, -6, -12 - hop, 3, 12, '#3d3732');
    px(ctx, 3, -12 - hop, 3, 12, '#3d3732');
    px(ctx, -7, -30 - hop, 14, 19, '#2b2421');
    px(ctx, -5, -28 - hop, 10, 15, col);
    // Rib lines
    px(ctx, -4, -23 - hop, 8, 2, '#5e5650');
    px(ctx, -4, -19 - hop, 8, 2, '#5e5650');
    // Deer skull head + antlers
    px(ctx, -6, -42 - hop, 12, 12, bone);
    px(ctx, -10, -49 - hop, 4, 8, '#7a6f5d');
    px(ctx, -13, -52 - hop, 4, 4, '#7a6f5d');
    px(ctx, 6, -49 - hop, 4, 8, '#7a6f5d');
    px(ctx, 9, -52 - hop, 4, 4, '#7a6f5d');
    // Burning crimson eyes
    px(ctx, -4, -38 - hop, 3, 2, '#ff3b30');
    px(ctx, 2, -38 - hop, 3, 2, '#ff3b30');
  } else if (kind === 'ghoul') {
    const col = hurt ? '#ffffff' : '#6c7c6f';
    px(ctx, -10, -3, 20, 5, 'rgba(12, 20, 12, 0.38)');
    px(ctx, -5, -9 - hop, 3, 9, '#3e4a40');
    px(ctx, 2, -9 - hop, 3, 9, '#3e4a40');
    px(ctx, -7, -21 - hop, 14, 13, '#2b332c');
    px(ctx, -6, -20 - hop, 12, 11, col);
    px(ctx, -6, -29 - hop, 12, 9, col);
    px(ctx, -3, -26 - hop, 2, 2, '#b9f6ca');
    px(ctx, 2, -26 - hop, 2, 2, '#b9f6ca');
    px(ctx, 7, -18 - hop, 4, 3, '#4c594f');
    px(ctx, -11, -18 - hop, 4, 3, '#4c594f');
  } else if (kind === 'shadow_beast') {
    const col = hurt ? '#9c7ab8' : '#171121';
    const sway = Math.sin(phase * 2.5) * 2;
    drawOval(ctx, 0, -3, 15, 6, 'rgba(30, 10, 48, 0.5)');
    px(ctx, -13, -18 - hop, 26, 14, '#0c0812');
    px(ctx, -11 + sway * 0.3, -16 - hop, 22, 10, col);
    px(ctx, -10, -24 - hop, 5, 7, col);
    px(ctx, 5, -24 - hop, 5, 7, col);
    px(ctx, -9, -5, 4, 6, col);
    px(ctx, 5, -5, 4, 6, col);
    // Glowing violet eyes & smoke wisps
    px(ctx, -6, -14 - hop, 3, 2, '#d580ff');
    px(ctx, 3, -14 - hop, 3, 2, '#d580ff');
    px(ctx, -16, -20 + sway, 4, 4, 'rgba(140, 70, 210, 0.45)');
  } else if (kind === 'banshee') {
    const floatY = Math.sin(phase * 1.8) * 5;
    const col = hurt ? '#ffffff' : '#bfe8f2';
    // Sonic ring pulse
    const ringR = 11 + Math.abs(Math.sin(phase * 3)) * 7;
    ctx.strokeStyle = 'rgba(190, 242, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -22 + floatY, ringR, 0, Math.PI * 2);
    ctx.stroke();
    px(ctx, -7, -28 + floatY, 14, 18, 'rgba(130, 210, 230, 0.55)');
    px(ctx, -5, -26 + floatY, 10, 15, col);
    px(ctx, -6, -37 + floatY, 12, 11, '#e8fbff');
    px(ctx, -3, -33 + floatY, 2, 3, '#1e4252');
    px(ctx, 2, -33 + floatY, 2, 3, '#1e4252');
    px(ctx, -2, -29 + floatY, 4, 2, '#1e4252');
  } else if (kind === 'ancient_demon') {
    const col = hurt ? '#ffffff' : '#4a111c';
    const ember = hurt ? '#fff0c2' : '#ff6e40';
    const wingFlap = sinP * 5;
    drawOval(ctx, 0, -3, 22 * shScale, 8 * shScale, 'rgba(40, 6, 12, 0.55)');
    // Articulated flapping ember wings
    px(ctx, -32, -44 - hop - wingFlap, 14, 26, '#290910');
    px(ctx, 18, -44 - hop - wingFlap, 14, 26, '#290910');
    px(ctx, -29, -40 - hop - wingFlap, 8, 18, '#8c1d2c');
    px(ctx, 21, -40 - hop - wingFlap, 8, 18, '#8c1d2c');
    // Massive body with leg stride
    px(ctx, -18, -42 - hop, 36, 32, '#1f070c');
    px(ctx, -15, -39 - hop, 30, 26, col);
    px(ctx, -12, -10 - legLiftA * 0.6, 8, 10, '#24080e');
    px(ctx, 4, -10 - legLiftB * 0.6, 8, 10, '#24080e');
    // Curved horns & pulsing glowing core
    px(ctx, -14, -56 - hop, 5, 14, ember);
    px(ctx, 9, -56 - hop, 5, 14, ember);
    px(ctx, -6, -28 - hop, 12, 8, ember);
    px(ctx, -8, -36 - hop, 4, 3, '#ffea70');
    px(ctx, 4, -36 - hop, 4, 3, '#ffea70');
  } else if (kind === 'ancient_spirit') {
    const floatY = Math.sin(phase * 1.6) * 5;
    drawOval(ctx, 0, -22 + floatY, 16, 18, 'rgba(99, 216, 230, 0.25)');
    drawOval(ctx, 0, -22 + floatY, 10, 14, hurt ? '#fff' : '#63d8e6');
    drawOval(ctx, 0, -24 + floatY, 6, 8, '#e0fdff');
    px(ctx, -4, -26 + floatY, 3, 3, '#174252');
    px(ctx, 2, -26 + floatY, 3, 3, '#174252');
    px(ctx, -10, -14 + floatY, 20, 3, '#bff7ff');
  } else if (kind === 'shadow_wraith') {
    const floatY = Math.sin(phase * 2.1) * 4;
    drawOval(ctx, 0, -20 + floatY, 15, 19, 'rgba(130, 60, 210, 0.24)');
    px(ctx, -10, -34 + floatY, 20, 28, hurt ? '#fff' : '#221536');
    px(ctx, -8, -30 + floatY, 16, 20, '#361f54');
    px(ctx, -5, -28 + floatY, 3, 3, '#d48cff');
    px(ctx, 2, -28 + floatY, 3, 3, '#d48cff');
    px(ctx, -12, -10 + floatY, 6, 8, '#170d24');
    px(ctx, 6, -10 + floatY, 6, 8, '#170d24');
  } else if (kind === 'arcane_beast') {
    drawOval(ctx, 0, -20 - hop, 19, 15, 'rgba(63, 81, 181, 0.28)');
    px(ctx, -15, -26 - hop, 30, 18, hurt ? '#fff' : '#2d3b87');
    px(ctx, -12, -23 - hop, 24, 12, '#4f63cf');
    px(ctx, -14, -34 - hop, 6, 10, '#7ce8ff');
    px(ctx, 8, -34 - hop, 6, 10, '#7ce8ff');
    px(ctx, -6, -18 - hop, 4, 4, '#fff2ff');
    px(ctx, 3, -18 - hop, 4, 4, '#fff2ff');
    px(ctx, -11, -8, 6, 8, '#1f295c');
    px(ctx, 5, -8, 6, 8, '#1f295c');
  } else if (kind === 'forest_guardian') {
    px(ctx, -18, -40 - hop, 36, 32, hurt ? '#fff' : '#1b472b');
    px(ctx, -14, -36 - hop, 28, 26, '#2e7346');
    px(ctx, -20, -32 - hop, 8, 22, '#3d5932');
    px(ctx, 12, -32 - hop, 8, 22, '#3d5932');
    px(ctx, -12, -8, 8, 8, '#3b2c1e');
    px(ctx, 4, -8, 8, 8, '#3b2c1e');
    drawOval(ctx, 0, -22 - hop, 6, 6, '#9ef299');
    px(ctx, -7, -33 - hop, 4, 3, '#c8ffc2');
    px(ctx, 3, -33 - hop, 4, 3, '#c8ffc2');
  } else if (kind === 'void_creature') {
    const floatY = Math.sin(phase * 1.9) * 4;
    drawOval(ctx, 0, -24 + floatY, 20, 20, 'rgba(255, 74, 216, 0.22)');
    drawOval(ctx, 0, -24 + floatY, 13, 14, hurt ? '#fff' : '#110a1c');
    drawOval(ctx, 0, -24 + floatY, 8, 8, '#ff4ad8');
    px(ctx, -3, -27 + floatY, 6, 6, '#fff0fc');
    px(ctx, -18, -28 + floatY, 7, 12, '#2d1445');
    px(ctx, 11, -28 + floatY, 7, 12, '#2d1445');
  } else if (kind === 'phantom_knight') {
    px(ctx, -10, -36 - hop, 20, 28, hurt ? '#fff' : '#2f3a47');
    px(ctx, -8, -34 - hop, 16, 22, '#4a5c6e');
    px(ctx, -7, -46 - hop, 14, 13, '#3c4a59');
    px(ctx, -4, -40 - hop, 8, 3, '#78ffd6');
    px(ctx, 10, -40 - hop, 4, 28, '#a6ffe5'); // spectral greatsword
    px(ctx, -14, -28 - hop, 5, 16, '#5c6e80');
  } else if (kind === 'celestial_creature') {
    const floatY = Math.sin(phase * 1.5) * 5;
    drawOval(ctx, 0, -28 + floatY, 24, 24, 'rgba(255, 232, 130, 0.28)');
    px(ctx, -26, -38 + floatY, 14, 18, '#fff7cc');
    px(ctx, 12, -38 + floatY, 14, 18, '#fff7cc');
    drawOval(ctx, 0, -28 + floatY, 12, 14, hurt ? '#fff' : '#f2d06b');
    drawOval(ctx, 0, -28 + floatY, 7, 9, '#fffdf0');
    px(ctx, -4, -31 + floatY, 2, 3, '#9c6e18');
    px(ctx, 2, -31 + floatY, 2, 3, '#9c6e18');
  } else {
    // forest_spirit
    const floatY = Math.sin(phase) * 4;
    const col = hurt ? '#ffffff' : '#53e6e8';
    drawOval(ctx, 0, -18 + floatY, 10, 12, 'rgba(60, 230, 235, 0.35)');
    drawOval(ctx, 0, -18 + floatY, 7, 9, col);
    px(ctx, -3, -21 + floatY, 2, 3, '#1b4752');
    px(ctx, 1, -21 + floatY, 2, 3, '#1b4752');
    px(ctx, -3, -24 + floatY, 6, 2, '#e3ffff');
  }
  ctx.restore();
}

export function drawStalkerSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  footY: number,
  phase: number,
  behavior: StalkerBehavior,
  hurt: boolean,
  roundPos = true
): void {
  ctx.save();
  ctx.translate(roundPos ? Math.round(cx) : cx, roundPos ? Math.round(footY) : footY);
  const sway = Math.sin(phase * 2.2) * (behavior === 'telegraph' ? 4.2 : 2.6);
  const floatY = Math.sin(phase * 3.1) * 3.2;
  const col = hurt ? '#6b4d99' : '#08060d';
  const aura = behavior === 'telegraph' ? 'rgba(180, 45, 75, 0.42)' : 'rgba(20, 12, 35, 0.48)';
  const shPulse = 1 + Math.sin(phase * 3.1) * 0.08;

  // Eerie breathing shadow puddle
  drawOval(ctx, 0, -2, 13 * shPulse, 5 * shPulse, aura);
  if (hurt) ctx.rotate(-0.12);
  else ctx.rotate(sway * 0.015);

  // Tall thin silhouette with opposing stride sway
  px(ctx, -4 + sway * 0.3, -22, 3, 20, col);
  px(ctx, 1 - sway * 0.3, -22, 3, 20, col);
  px(ctx, -5 + sway * 0.5, -52 + floatY, 10, 32, col);
  // Elongated swinging arms (raise sharply during telegraph!)
  const armDrop = behavior === 'telegraph' ? -12 : 6;
  const armSwing = Math.sin(phase * 2.2 - 0.5) * 2.5;
  px(ctx, -10 + sway * 0.7 - armSwing * 0.4, -48 + floatY + armSwing * 0.5, 4, 28 + armDrop, col);
  px(ctx, 6 + sway * 0.7 + armSwing * 0.4, -48 + floatY - armSwing * 0.5, 4, 28 + armDrop, col);
  // Narrow hunched head tilted slightly toward movement
  drawOval(ctx, sway * 0.85, -58 + floatY, 6, 8, col);

  // Faint glowing eyes (flare crimson/white on telegraph!)
  const eyeCol = behavior === 'telegraph' ? '#ff4a6b' : behavior === 'distracted' ? '#b88cff' : '#e0f0ff';
  px(ctx, -3 + sway * 0.8, -60 + floatY, 2, 2, eyeCol);
  px(ctx, 2 + sway * 0.8, -60 + floatY, 2, 2, eyeCol);

  if (behavior === 'telegraph') {
    ctx.strokeStyle = 'rgba(255, 74, 107, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -34, 20 + Math.sin(phase * 14) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBoatSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  footY: number,
  dir: Direction,
  phase: number,
  roundPos = true
): void {
  ctx.save();
  const bobY = footY + Math.sin(phase * 3) * 1.2;
  ctx.translate(roundPos ? Math.round(cx) : cx, roundPos ? Math.round(bobY) : bobY);
  const ripple = Math.sin(phase * 5) * 2;
  ctx.strokeStyle = 'rgba(220, 245, 255, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 2, 18 + ripple, 6, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (dir === 'left' || dir === 'right') {
    px(ctx, -18, -6, 36, 9, '#4a2b16');
    px(ctx, -16, -5, 32, 6, '#966136');
    px(ctx, -12, -4, 24, 3, '#c78f5c');
  } else {
    px(ctx, -12, -14, 24, 19, '#4a2b16');
    px(ctx, -10, -12, 20, 15, '#966136');
    px(ctx, -8, -8, 16, 4, '#c78f5c');
  }
  ctx.restore();
}

export function drawVillageBuilding(
  ctx: CanvasRenderingContext2D,
  type: VillageBuildingType,
  stage: number,
  cx: number,
  footY: number,
  isNight: boolean,
  hpRatio = 1
): void {
  const bx = Math.floor(cx);
  const by = Math.floor(footY);
  ctx.save();
  ctx.translate(bx, by);

  if (type === 'well') {
    // Ground contact shadow
    drawOval(ctx, 1, -1, 16, 6, 'rgba(24, 30, 26, 0.3)');
    // Rounded stone well base with mortar courses
    drawOval(ctx, 0, -4, 15, 7, OUTLINE_STONE);
    drawOval(ctx, 0, -5, 13.5, 6, '#7b8486');
    drawOval(ctx, 0, -7, 13, 5.5, '#9ea7a8');
    // Subtle stone block ticks around rim
    px(ctx, -9, -4, 1, 4, '#565e61');
    px(ctx, -2, -2, 1, 4, '#565e61');
    px(ctx, 6, -3, 1, 4, '#565e61');
    // Deep shimmering water pool
    drawOval(ctx, 0, -7, 9.5, 3.8, '#1e4f73');
    drawOval(ctx, -1, -7.5, 7, 2.4, '#3687bd');
    px(ctx, -4, -9, 4, 1, '#9ad9ff');
    px(ctx, 2, -7, 2, 1, '#7cc2f0');
    // Timber posts + cross braces + windlass rope
    px(ctx, -12, -27, 3, 20, '#3a2416');
    px(ctx, -11, -26, 2, 18, '#6e4728');
    px(ctx, -11, -26, 1, 18, '#8f603a');
    px(ctx, 9, -27, 3, 20, '#3a2416');
    px(ctx, 10, -26, 2, 18, '#5c3a20');
    px(ctx, -10, -18, 20, 2, '#4f311b');
    px(ctx, -1, -18, 1, 9, '#c7b085');
    px(ctx, -2, -10, 4, 3, '#754e2c');
    // Pitched shingled well roof
    px(ctx, -16, -29, 32, 3, OUTLINE_WARM);
    px(ctx, -15, -28, 30, 2, '#753929');
    px(ctx, -13, -31, 26, 3, '#964c37');
    px(ctx, -9, -34, 18, 3, '#ad5b42');
    px(ctx, -4, -36, 8, 2, '#c47154');
    // Roof ridge line highlight
    px(ctx, -13, -29, 13, 1, '#b8684e');
    ctx.restore();
    return;
  }

  // Stage 0: Stone foundation & timber stakes
  if (stage <= 0) {
    drawOval(ctx, 1, -2, 22, 6, 'rgba(24, 30, 26, 0.24)');
    px(ctx, -21, -12, 42, 13, OUTLINE_STONE);
    px(ctx, -20, -11, 40, 11, '#7e776b');
    px(ctx, -18, -9, 36, 8, '#a19683');
    px(ctx, -9, -9, 1, 8, '#6e675c');
    px(ctx, 3, -9, 1, 8, '#6e675c');
    px(ctx, -18, -4, 36, 1, '#70685d');
    px(ctx, -21, -17, 4, 17, '#3a2416');
    px(ctx, -20, -16, 2, 15, '#7a4e2a');
    px(ctx, 17, -17, 4, 17, '#3a2416');
    px(ctx, 18, -16, 2, 15, '#7a4e2a');
    ctx.restore();
    return;
  }

  const isStone =
    type === 'blacksmith_workshop' ||
    type === 'blacksmith_house' ||
    type === 'guard_tower' ||
    type === 'guard_house' ||
    type === 'stone_house';

  const roofCol =
    type === 'blacksmith_workshop' || type === 'blacksmith_house'
      ? '#4c545e'
      : type === 'guard_tower' || type === 'guard_house'
        ? '#586975'
        : type === 'market'
          ? '#b33f3b'
          : type === 'merchant_house'
            ? '#7c4b78'
            : type === 'community_hall'
              ? '#3b5d8f'
              : type === 'farmer_house'
                ? '#648f45'
                : type === 'stone_house'
                  ? '#577087'
                  : '#a34a38';
  const roofHi = adjustHex(roofCol, 1.2);
  const roofDk = adjustHex(roofCol, 0.72);
  const wallCol = isStone ? '#959d9e' : '#dfbe93';
  const wallHi = isStone ? '#aeb7b8' : '#edd2ac';
  const wallShade = isStone ? '#747d80' : '#be9c72';
  const trimWood = isStone ? '#4c5256' : '#633e22';
  const trimHi = isStone ? '#666e73' : '#855834';
  const h = type === 'guard_tower' ? 46 : type === 'community_hall' ? 36 : 30;
  const hw = type === 'community_hall' ? 23 : type === 'guard_tower' ? 18 : 21;

  // Ground contact shadow
  drawOval(ctx, 2, -1, hw + 5, 6, 'rgba(24, 30, 26, 0.3)');

  // Stage 1: Timber frame with cross-bracing
  if (stage === 1) {
    px(ctx, -hw, -10, hw * 2, 11, OUTLINE_STONE);
    px(ctx, -hw + 1, -9, hw * 2 - 2, 9, '#857d70');
    px(ctx, -hw + 1, -h, 4, h, OUTLINE_WARM);
    px(ctx, -hw + 2, -h + 1, 2, h - 2, '#855630');
    px(ctx, hw - 5, -h, 4, h, OUTLINE_WARM);
    px(ctx, hw - 4, -h + 1, 2, h - 2, '#6b4324');
    px(ctx, -hw + 1, -h, hw * 2 - 2, 3, OUTLINE_WARM);
    px(ctx, -hw + 2, -h + 1, hw * 2 - 4, 2, '#966138');
    px(ctx, -hw + 1, -Math.floor(h * 0.5), hw * 2 - 2, 2, '#7d4f2b');
    px(ctx, -2, -h + 2, 3, h - 4, '#6e4522');
    ctx.restore();
    return;
  }

  // Stage 2+: Stone plinth + Shaded textured walls + Corner timber posts
  px(ctx, -hw, -h, hw * 2, h, OUTLINE_WARM);
  px(ctx, -hw + 1, -h + 1, hw * 2 - 2, h - 2, wallCol);
  // Subtle left sunlit highlight & right wall shade
  px(ctx, -hw + 2, -h + 2, Math.floor(hw * 0.55), h - 8, wallHi);
  px(ctx, hw - 8, -h + 2, 6, h - 8, wallShade);
  // Wall texture courses (stone blocks or horizontal timber planks)
  ctx.fillStyle = isStone ? 'rgba(42, 48, 52, 0.2)' : 'rgba(92, 58, 30, 0.16)';
  for (let wy = -h + 6; wy < -7; wy += 5) {
    ctx.fillRect(-hw + 2, wy, hw * 2 - 4, 1);
  }
  if (isStone) {
    ctx.fillStyle = 'rgba(42, 48, 52, 0.18)';
    for (let wy = -h + 6; wy < -7; wy += 10) {
      for (let wx = -hw + 6; wx < hw - 5; wx += 9) {
        ctx.fillRect(wx, wy, 1, 5);
        ctx.fillRect(wx + 4, wy + 5, 1, 5);
      }
    }
  }
  // Stone plinth foundation band along bottom
  px(ctx, -hw, -6, hw * 2, 6, OUTLINE_STONE);
  px(ctx, -hw + 1, -5, hw * 2 - 2, 4, '#7d8587');
  px(ctx, -hw + 1, -5, hw * 2 - 2, 1, '#a0a8aa');
  for (let sx = -hw + 7; sx < hw - 3; sx += 7) {
    px(ctx, sx, -5, 1, 4, '#565e61');
  }
  // Corner timber framing posts
  px(ctx, -hw + 1, -h + 1, 3, h - 6, trimWood);
  px(ctx, -hw + 1, -h + 1, 1, h - 6, trimHi);
  px(ctx, hw - 4, -h + 1, 3, h - 6, trimWood);
  // Half-timber mid beam on plaster houses
  if (!isStone && stage >= 3) {
    px(ctx, -hw + 2, -h + 7, hw * 2 - 4, 2, trimWood);
  }
  // Under-eaves shadow strip
  if (stage >= 3) {
    px(ctx, -hw + 1, -h + 1, hw * 2 - 2, 3, 'rgba(34, 20, 14, 0.34)');
  }

  // Arched recessed wooden door + threshold step + brass knob
  const dw = type === 'community_hall' ? 12 : 10;
  const dh = type === 'community_hall' ? 17 : 15;
  px(ctx, -Math.floor(dw / 2) - 1, -dh - 1, dw + 2, dh + 1, OUTLINE_WARM);
  px(ctx, -Math.floor(dw / 2) + 1, -dh - 2, dw - 2, 2, OUTLINE_WARM);
  px(ctx, -Math.floor(dw / 2), -dh, dw, dh, '#59361c');
  px(ctx, -Math.floor(dw / 2) + 1, -dh - 1, dw - 2, dh, '#6b4223');
  px(ctx, -Math.floor(dw / 2) + 1, -dh, 3, dh - 1, '#855632');
  px(ctx, 0, -dh + 1, 1, dh - 2, '#3d2412');
  px(ctx, 2, -7, 2, 2, '#ebc865');
  // Door stone threshold step
  px(ctx, -Math.floor(dw / 2) - 2, -1, dw + 4, 2, '#9fa8aa');
  px(ctx, -Math.floor(dw / 2) - 2, 0, dw + 4, 1, '#687173');

  // Mullioned windows with sills, shutters & warm night glow halo
  const winGlow = isNight && stage >= 4;
  const winBase = winGlow ? '#ffda6b' : '#5884a3';
  const winPaneHi = winGlow ? '#fff4c4' : '#8cb9d9';
  const winOffsets = type === 'guard_tower' ? [-11, 4] : [-hw + 5, hw - 13];
  const winY = -h + (type === 'guard_tower' ? 15 : 10);
  for (const wx of winOffsets) {
    if (winGlow) {
      drawOval(ctx, wx + 4, winY + 4, 9, 8, 'rgba(255, 204, 92, 0.22)');
    }
    // Side shutters
    px(ctx, wx - 2, winY, 2, 8, adjustHex(roofCol, 0.86));
    px(ctx, wx + 8, winY, 2, 8, adjustHex(roofCol, 0.72));
    // Window frame
    px(ctx, wx - 1, winY - 1, 10, 10, OUTLINE_WARM);
    px(ctx, wx, winY, 8, 8, winBase);
    px(ctx, wx + 1, winY + 1, 3, 3, winPaneHi);
    // Crossbar mullions
    px(ctx, wx + 3, winY, 1, 8, '#54351e');
    px(ctx, wx, winY + 3, 8, 1, '#54351e');
    // Sill
    px(ctx, wx - 2, winY + 8, 12, 2, trimHi);
    // Cozy flower box on homes
    if (!isStone && (type === 'farmer_house' || type === 'merchant_house' || type === 'small_house')) {
      px(ctx, wx - 1, winY + 9, 10, 3, '#6e4524');
      px(ctx, wx + 1, winY + 7, 2, 2, '#5a9942');
      px(ctx, wx + 4, winY + 7, 2, 2, '#e86f78');
      px(ctx, wx + 7, winY + 7, 2, 2, '#f4d35e');
    }
  }

  // Stage 3+: Shingled pitched gable roof with ridge cap & warm outline
  if (stage === 3) {
    px(ctx, -hw - 3, -h - 8, hw * 2 + 6, 9, OUTLINE_WARM);
    px(ctx, -hw - 2, -h - 7, hw * 2 + 4, 7, '#7a5230');
    px(ctx, -hw + 3, -h - 14, hw * 2 - 6, 8, OUTLINE_WARM);
    px(ctx, -hw + 4, -h - 13, hw * 2 - 8, 6, roofDk);
    px(ctx, -hw + 4, -h - 13, hw - 4, 5, roofCol);
  } else {
    const rw = hw + 5;
    // Outer silhouette outline
    px(ctx, -rw, -h - 6, rw * 2, 8, OUTLINE_WARM);
    px(ctx, -rw + 3, -h - 11, rw * 2 - 6, 6, OUTLINE_WARM);
    px(ctx, -rw + 6, -h - 16, rw * 2 - 12, 6, OUTLINE_WARM);
    px(ctx, -rw + 10, -h - 20, rw * 2 - 20, 5, OUTLINE_WARM);
    // Right-shaded / base slope
    px(ctx, -rw + 1, -h - 5, rw * 2 - 2, 6, roofDk);
    px(ctx, -rw + 4, -h - 10, rw * 2 - 8, 5, roofCol);
    px(ctx, -rw + 7, -h - 15, rw * 2 - 14, 5, roofCol);
    px(ctx, -rw + 11, -h - 19, rw * 2 - 22, 4, roofHi);
    // Sunlit left slope highlight
    px(ctx, -rw + 1, -h - 5, rw - 1, 5, roofCol);
    px(ctx, -rw + 4, -h - 10, rw - 4, 5, roofHi);
    px(ctx, -rw + 7, -h - 15, rw - 7, 4, roofHi);
    // Shingle course notch lines
    ctx.fillStyle = 'rgba(30, 18, 12, 0.24)';
    for (let sx = -rw + 5; sx < rw - 3; sx += 5) {
      ctx.fillRect(sx, -h - 3, 1, 4);
      if (Math.abs(sx) < rw - 5) ctx.fillRect(sx + 2, -h - 8, 1, 4);
      if (Math.abs(sx) < rw - 8) ctx.fillRect(sx, -h - 13, 1, 4);
    }
    // Crisp eaves beam & ridge cap highlight
    px(ctx, -rw + 1, -h, rw * 2 - 2, 2, adjustHex(roofCol, 0.58));
    px(ctx, -rw + 11, -h - 19, rw * 2 - 22, 1, '#f4e6d2');

    // Type-specific architectural silhouettes
    if (type === 'blacksmith_workshop' || type === 'blacksmith_house' || type === 'community_hall') {
      px(ctx, 8, -h - 27, 8, 13, OUTLINE_STONE);
      px(ctx, 9, -h - 26, 6, 11, '#5d656b');
      px(ctx, 9, -h - 26, 2, 11, '#7c858c');
      px(ctx, 7, -h - 28, 10, 3, OUTLINE_STONE);
      px(ctx, 8, -h - 27, 8, 2, '#7c858c');
      if (type === 'blacksmith_workshop') {
        px(ctx, 10, -h - 29, 4, 1, '#f59c42');
      }
    }
    if (type === 'guard_tower' || type === 'guard_house') {
      // Stone crenelated battlements along top
      for (let cx2 = -hw + 2; cx2 < hw - 2; cx2 += 7) {
        px(ctx, cx2, -h - 22, 5, 4, OUTLINE_STONE);
        px(ctx, cx2 + 1, -h - 21, 3, 2, '#8b979e');
      }
      // Flagpole + waving red pennant
      px(ctx, -2, -h - 33, 2, 13, '#47301e');
      px(ctx, 0, -h - 32, 11, 6, '#361a18');
      px(ctx, 0, -h - 31, 10, 4, '#d94c45');
      px(ctx, 2, -h - 30, 5, 2, '#f49a6e');
    }
    if (type === 'market') {
      // Striped red-and-cream scalloped awning + small produce crates
      for (let ax = -hw - 1; ax < hw + 1; ax += 6) {
        px(ctx, ax, -h - 4, 3, 6, '#f7efe0');
        px(ctx, ax + 3, -h - 4, 3, 6, '#c4413b');
      }
      px(ctx, -hw - 2, -h + 2, hw * 2 + 4, 1, '#5e231e');
      px(ctx, -hw - 4, -7, 8, 7, OUTLINE_WARM);
      px(ctx, -hw - 3, -6, 6, 5, '#9e6f40');
      px(ctx, -hw - 2, -7, 2, 2, '#e04f48');
      px(ctx, -hw + 1, -7, 2, 2, '#f0c441');
    }
    if (type === 'community_hall') {
      // Small royal crest emblem over the door
      px(ctx, -3, -dh - 8, 6, 6, '#243a5e');
      px(ctx, -2, -dh - 7, 4, 4, '#f0cc66');
    }
  }

  // Damage cracks & dark scorch overlay when damaged during raids
  if (stage >= 4 && hpRatio < 0.85) {
    px(ctx, -12, -h + 18, 2, 6, '#2b1b12');
    px(ctx, -10, -h + 22, 3, 2, '#2b1b12');
    px(ctx, 9, -h + 16, 2, 7, '#2b1b12');
    if (hpRatio < 0.5) {
      px(ctx, -16, -h + 4, 5, 4, 'rgba(30,24,22,0.55)');
      px(ctx, 4, -h - 8, 6, 4, 'rgba(30,24,22,0.55)');
    }
    // Small HP bar above damaged building
    px(ctx, -16, -h - 32, 32, 4, '#241a14');
    px(ctx, -15, -h - 31, Math.max(1, Math.round(30 * Math.max(0, hpRatio))), 2, hpRatio < 0.4 ? '#e04f48' : '#f2c14e');
  }

  ctx.restore();
}

export function drawGuardianSprite(
  ctx: CanvasRenderingContext2D,
  g: VillageGuardian,
  animTime: number
): void {
  const x = Math.round(g.x);
  const y = Math.round(g.y);

  // Expanding AoE shockwave ring on slam!
  if (g.slamTimer > 0) {
    const pct = 1 - g.slamTimer / 0.55;
    ctx.save();
    ctx.strokeStyle = `rgba(94, 240, 224, ${0.85 * (1 - pct)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(g.slamX, g.slamY, 16 + pct * 66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(x, y);
  const bob = Math.abs(Math.sin(animTime * 2.2)) * 2;
  const flash = g.hurtTimer > 0;

  // Shadow
  px(ctx, -15, -4, 30, 8, 'rgba(10,16,18,0.38)');
  // Heavy stone legs
  px(ctx, -10, -14, 8, 13, flash ? '#fff' : '#5e6664');
  px(ctx, 2, -14, 8, 13, flash ? '#fff' : '#525957');
  // Massive mossy stone torso
  px(ctx, -15, -36 - bob, 30, 24, flash ? '#fff' : '#6c7572');
  px(ctx, -13, -34 - bob, 26, 20, flash ? '#fff' : '#808a86');
  // Moss patches & glowing Dew Crystal chest core
  px(ctx, -13, -35 - bob, 8, 5, '#59945a');
  px(ctx, 6, -34 - bob, 7, 4, '#4c804e');
  px(ctx, -4, -27 - bob, 8, 8, '#1e4242');
  px(ctx, -3, -26 - bob, 6, 6, '#59f5d8');
  // Huge stone arms
  px(ctx, -21, -32 - bob, 7, 19, flash ? '#fff' : '#66706d');
  px(ctx, 14, -32 - bob, 7, 19, flash ? '#fff' : '#66706d');
  // Head & rune eyes
  px(ctx, -9, -46 - bob, 18, 12, flash ? '#fff' : '#7a8580');
  px(ctx, -5, -41 - bob, 3, 2, '#59f5d8');
  px(ctx, 2, -41 - bob, 3, 2, '#59f5d8');
  // HP bar if injured
  if (g.hp < g.maxHp) {
    px(ctx, -16, -54, 32, 4, '#1b1d20');
    px(ctx, -15, -53, Math.round(30 * (g.hp / g.maxHp)), 2, '#59f5d8');
  }
  ctx.restore();
}

export function drawChildSprite(
  ctx: CanvasRenderingContext2D,
  child: ChildState,
  animTime: number,
  overrideX?: number,
  overrideY?: number
): void {
  const x = Math.round(overrideX ?? child.x);
  const y = Math.round(overrideY ?? child.y);
  ctx.save();
  ctx.translate(x, y);

  if (child.stage === 'baby') {
    // Cozy wooden crib + swaddled baby
    px(ctx, -10, -10, 20, 14, '#5c3b24');
    px(ctx, -8, -8, 16, 10, '#f5eee0');
    px(ctx, -6, -6, 12, 6, child.appearance.shirtColor);
    drawOval(ctx, 0, -9, 3.5, 3, child.appearance.skin);
  } else {
    const isGrown = child.stage === 'adult' || child.stage === 'elder';
    const scale = child.stage === 'toddler' ? 0.72 : child.stage === 'adult' ? 1.0 : child.stage === 'elder' ? 0.95 : 0.86;
    const hop = Math.abs(Math.sin(animTime * (child.stage === 'elder' ? 2.6 : 4))) * (child.stage === 'elder' ? 0.8 : 1.4);
    ctx.scale(scale, scale);
    px(ctx, -5, -2, 10, 3, 'rgba(0,0,0,0.22)');
    px(ctx, -4, -12 - hop, 8, 9, child.appearance.shirtColor);
    // Role accent for adult/elder children (Hero cape / Merchant sash)
    if (isGrown && (child.adultRole === 'true_hero' || child.adultRole === 'ordinary_hero' || child.heroAwakened || child.villageRecognizedHero)) {
      px(ctx, -6, -12 - hop, 2, 10, '#3b82f6');
      px(ctx, 4, -12 - hop, 2, 10, '#3b82f6');
      px(ctx, -1, -26 - hop, 2, 2, '#facc15');
    } else if (isGrown && child.adultRole === 'guard') {
      px(ctx, -5, -12 - hop, 10, 4, '#2563eb');
      px(ctx, -4, -12 - hop, 8, 2, '#cbd5e1');
      px(ctx, 5, -18 - hop, 1, 14, '#e2e8f0');
    } else if (isGrown && child.adultRole === 'merchant') {
      px(ctx, 3, -9 - hop, 3, 4, '#22c55e');
    }
    px(ctx, -3, -3 - hop, 2, 3, child.appearance.pantsColor);
    px(ctx, 1, -3 - hop, 2, 3, child.appearance.pantsColor);
    drawOval(ctx, 0, -17 - hop, 5, 5, child.appearance.skin);
    px(ctx, -5, -22 - hop, 10, 4, child.appearance.hairColor);
  }
  ctx.restore();

  const isGrownLabel = child.stage === 'adult' || child.stage === 'elder';
  const isHeroChild =
    isGrownLabel && (child.adultRole === 'true_hero' || child.adultRole === 'ordinary_hero' || child.heroAwakened || child.villageRecognizedHero);
  const labelY = y - (child.stage === 'baby' ? 16 : isGrownLabel ? 28 : 22);
  drawSingleNameLabel(ctx, child.name, x, labelY, isHeroChild ? '#ffe066' : isGrownLabel ? '#fde68a' : '#ffe999', 6);
}

export function drawAnimalSprite(
  ctx: CanvasRenderingContext2D,
  kind: AnimalKind,
  cx: number,
  footY: number,
  phase: number,
  hurt: boolean,
  color: string,
  roundPos = true,
  state?: string,
  isSwimming = false
): void {
  ctx.save();
  ctx.translate(roundPos ? Math.round(cx) : cx, roundPos ? Math.round(footY) : footY);
  const resting = state === 'rest' || state === 'ambush';
  const hop = resting ? 0 : Math.abs(Math.sin(phase)) * (kind === 'rabbit' ? 3.5 : kind === 'bird' ? 2 : 1.5);
  const col = hurt ? '#ffffff' : color;
  const colDk = hurt ? '#e6e6e6' : adjustHex(color, 0.72);
  const colHi = hurt ? '#ffffff' : adjustHex(color, 1.18);

  if (kind === 'anaconda') {
    // Large olive-emerald aquatic/forest constrictor (~1.6 tiles long, distinct coiled/swimming/constrict poses)
    const slither = Math.sin(phase * 1.4);
    if (isSwimming) {
      ctx.strokeStyle = 'rgba(205, 240, 255, 0.58)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, -4, 18 + Math.abs(slither) * 2, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(12, 22, 16, 0.34)';
      ctx.fillRect(-16, -4, 32, 6);
    }

    if (state === 'constrict') {
      // Non-graphic coiled looping ring animation
      const pulse = Math.sin(phase * 3) * 1.2;
      drawOval(ctx, 0, -9 + pulse * 0.3, 14 + pulse, 8, '#263820');
      drawOval(ctx, 0, -10 + pulse * 0.3, 12 + pulse, 6.5, col);
      drawOval(ctx, 0, -10 + pulse * 0.3, 7, 3.8, colDk);
      // Coiled dorsal spots
      px(ctx, -10, -12, 3, 2, '#1f2b16');
      px(ctx, 6, -12, 3, 2, '#1f2b16');
      px(ctx, -2, -16, 4, 2, '#1f2b16');
      // Head raised over coil
      px(ctx, 8, -19 + pulse * 0.5, 9, 6, col);
      px(ctx, 9, -18 + pulse * 0.5, 6, 2, colHi);
      px(ctx, 14, -17 + pulse * 0.5, 2, 2, '#f0c441');
      px(ctx, 15, -17 + pulse * 0.5, 1, 2, '#1a120a');
    } else if (resting) {
      // Coiled ambush resting silhouette tucked in grass/swamp
      drawOval(ctx, 0, -6, 15, 7, '#22331b');
      drawOval(ctx, 0, -7, 13, 6, col);
      drawOval(ctx, -1, -8, 8, 3.5, colHi);
      px(ctx, -8, -9, 3, 2, '#1b2613');
      px(ctx, 2, -10, 3, 2, '#1b2613');
      px(ctx, -3, -5, 3, 2, '#1b2613');
      // Flat broad head resting low
      px(ctx, 7, -11, 8, 5, col);
      px(ctx, 8, -10, 5, 2, colHi);
      px(ctx, 12, -10, 2, 2, '#e6b83c');
      px(ctx, 13, -10, 1, 2, '#120d08');
    } else {
      // Undulating S-curve segmented slither (~36px wide)
      const s1 = slither * 2.5;
      const s2 = Math.sin(phase * 1.4 - 1.3) * 3.0;
      const s3 = Math.sin(phase * 1.4 - 2.6) * 2.6;
      const s4 = Math.sin(phase * 1.4 - 3.9) * 1.8;
      // Tail -> Body -> Head
      drawOval(ctx, -18, -5 + s4, 4, 2.6, colDk);
      drawOval(ctx, -13, -6 + s3, 5.5, 3.8, col);
      px(ctx, -15, -8 + s3, 3, 2, '#1e2b15');
      drawOval(ctx, -6, -7 + s2, 6.5, 4.6, col);
      px(ctx, -8, -9 + s2, 4, 2, '#1e2b15');
      px(ctx, -4, -6 + s2, 2, 2, colDk);
      drawOval(ctx, 2, -7 + s1, 7, 5, col);
      px(ctx, 0, -10 + s1, 5, 2, colHi);
      px(ctx, 1, -8 + s1, 3, 2, '#1e2b15');
      drawOval(ctx, 10, -8 + s1 * 0.7, 6.5, 4.5, col);
      // Broad triangular head + golden eyes + subtle tongue flick
      px(ctx, 11, -12 + s1 * 0.7, 9, 6, '#263820');
      px(ctx, 12, -11 + s1 * 0.7, 8, 4, col);
      px(ctx, 13, -11 + s1 * 0.7, 5, 1, colHi);
      px(ctx, 17, -10 + s1 * 0.7, 2, 2, '#f0c441');
      px(ctx, 18, -10 + s1 * 0.7, 1, 2, '#140f08');
      if (Math.sin(phase * 0.9) > 0.78) {
        px(ctx, 20, -9 + s1 * 0.7, 3, 1, '#d94d48');
      }
    }
  } else if (kind === 'wild_snake') {
    // Slender mossy forest/grass snake
    const s = Math.sin(phase * 2.2) * 1.8;
    ctx.fillStyle = 'rgba(15, 22, 16, 0.22)';
    ctx.fillRect(-9, -2, 18, 3);
    drawOval(ctx, -7, -3 - s * 0.6, 3.5, 2, colDk);
    drawOval(ctx, -2, -4 + s * 0.5, 4, 2.3, col);
    drawOval(ctx, 3, -4 - s * 0.5, 4, 2.4, col);
    px(ctx, 5, -7 - s * 0.5, 5, 4, col);
    px(ctx, 8, -6 - s * 0.5, 1, 1, '#f0c441');
  } else if (kind === 'rabbit') {
    const rSh = Math.max(0.58, 1 - hop * 0.08);
    const rSq = resting ? 1 : 1 + (Math.cos(phase) * Math.cos(phase) - 0.5) * 0.22;
    const earFlop = resting ? Math.sin(phase * 0.5) * 0.6 : Math.sin(phase * 1.8) * 1.2;
    px(ctx, -6 * rSh, -2, 12 * rSh, 4 * rSh, 'rgba(15, 22, 18, 0.26)');
    ctx.save();
    ctx.translate(0, -hop);
    ctx.scale(rSq, 1 / rSq);
    drawOval(ctx, 0, -6, 6, 4.8, col);
    px(ctx, -5, -7, 3, 3, '#f7f2e8'); // fluffy tail
    px(ctx, -2 - earFlop * 0.4, -14, 2.5, 6, col);
    px(ctx, 2 - earFlop * 0.4, -14, 2.5, 6, colHi);
    px(ctx, -1 - earFlop * 0.4, -13, 1, 4, '#d9a7a7');
    px(ctx, 3 - earFlop * 0.4, -13, 1, 4, '#d9a7a7');
    px(ctx, 3, -7, 1.5, 1.5, '#261b16');
    px(ctx, 5, -6, 1, 1, '#d98a8a');
    ctx.restore();
  } else if (kind === 'chicken') {
    const cStride = resting ? 0 : Math.sin(phase * 1.4) * 1.4;
    const cPeck = state === 'graze' ? Math.max(0, Math.sin(phase * 1.2)) * 2.5 : 0;
    const cSh = Math.max(0.65, 1 - hop * 0.08);
    px(ctx, -5 * cSh, -2, 10 * cSh, 4 * cSh, 'rgba(15, 22, 18, 0.26)');
    px(ctx, -2 + cStride * 0.6, -3 - Math.max(0, cStride) * 0.6, 1.5, 3, '#d98a36');
    px(ctx, 2 - cStride * 0.6, -3 - Math.max(0, -cStride) * 0.6, 1.5, 3, '#d98a36');
    drawOval(ctx, 0, -7 - hop + cPeck * 0.35, 6, 5, col);
    drawOval(ctx, -1, -7 - hop + cPeck * 0.35 - (resting ? 0 : Math.abs(cStride) * 0.3), 4, 3, colDk); // wing flutter
    px(ctx, 3, -12 - hop + cPeck, 3, 3, '#e63946'); // comb
    px(ctx, 5, -9 - hop + cPeck, 3, 2, '#f4a261'); // beak
    px(ctx, 3, -10 - hop + cPeck, 1, 1, '#1c120b');
  } else if (kind === 'wild_cow') {
    // Smooth illustrated wild cow with real walking stride & breathing
    const cBreath = resting ? Math.sin(phase * 0.6) * 0.45 : 0;
    const cStride = resting ? 0 : Math.sin(phase) * 2.0;
    const cLiftA = resting ? 0 : Math.max(0, Math.sin(phase)) * 1.4;
    const cLiftB = resting ? 0 : Math.max(0, -Math.sin(phase)) * 1.4;
    ctx.fillStyle = 'rgba(24, 30, 24, 0.28)';
    ctx.beginPath();
    ctx.ellipse(1, 0, 13, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#432e22';
    ctx.lineWidth = 1.1;
    // Articulated legs
    ctx.fillStyle = '#4e3b30';
    ctx.beginPath();
    ctx.roundRect(-9 + cStride * 0.65, -6 - cLiftA, 3.2, 6.5, 1.2);
    ctx.roundRect(5 - cStride * 0.65, -6 - cLiftB, 3.2, 6.5, 1.2);
    ctx.fill();
    // Rounded body
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(-12, -19 - hop * 0.5 + cBreath, 23, 14, 5.5);
    ctx.fill();
    ctx.stroke();
    // Patches
    ctx.fillStyle = colDk;
    ctx.beginPath();
    ctx.ellipse(-5, -14 - hop * 0.5 + cBreath, 4, 3, 0.2, 0, Math.PI * 2);
    ctx.ellipse(4, -12 - hop * 0.5 + cBreath, 3.2, 2.4, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Head + subtle grazing dip + horns
    const grazeDip = state === 'graze' ? Math.max(0, Math.sin(phase * 0.9)) * 2.5 : 0;
    ctx.fillStyle = colHi;
    ctx.beginPath();
    ctx.roundRect(8, -17 - hop * 0.5 + grazeDip, 8.2, 7.6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e6decb';
    ctx.fillRect(10, -20.5 - hop * 0.5 + grazeDip, 1.8, 3.5);
    ctx.fillRect(13.5, -20.5 - hop * 0.5 + grazeDip, 1.8, 3.5);
    ctx.fillStyle = '#241812';
    ctx.beginPath();
    ctx.arc(12.2, -14 - hop * 0.5 + grazeDip, 1.05, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'wild_sheep') {
    // Smooth illustrated wild sheep with walking stride & grazing dip
    const sBreath = resting ? Math.sin(phase * 0.65) * 0.4 : 0;
    const sStride = resting ? 0 : Math.sin(phase) * 1.7;
    const sLiftA = resting ? 0 : Math.max(0, Math.sin(phase)) * 1.2;
    const sLiftB = resting ? 0 : Math.max(0, -Math.sin(phase)) * 1.2;
    const grazeDip = state === 'graze' ? Math.max(0, Math.sin(phase * 1.1)) * 2.2 : 0;
    ctx.fillStyle = 'rgba(24, 30, 24, 0.25)';
    ctx.beginPath();
    ctx.ellipse(1, 0, 11, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#433226';
    ctx.lineWidth = 1.05;
    ctx.fillStyle = '#4c545e';
    ctx.beginPath();
    ctx.roundRect(-6.5 + sStride * 0.6, -5.5 - sLiftA, 2.8, 6, 1.2);
    ctx.roundRect(3.2 - sStride * 0.6, -5.5 - sLiftB, 2.8, 6, 1.2);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, -11.5 - hop * 0.6 + sBreath, 10.6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = colDk;
    ctx.beginPath();
    ctx.ellipse(2, -9.2 - hop * 0.6 + sBreath, 7.2, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#535e6b';
    ctx.beginPath();
    ctx.ellipse(9.4, -12.4 - hop * 0.6 + grazeDip, 4.3, 3.8, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#faf6ed';
    ctx.beginPath();
    ctx.arc(10.5, -13.1 - hop * 0.6 + grazeDip, 0.9, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'deer') {
    // Graceful Stardew-proportioned forest deer with articulated 4-leg stride & neck bob
    const restDrop = resting ? 5 : 0;
    const dStride = resting ? 0 : Math.sin(phase * 1.25) * 2.4;
    const dLiftA = resting ? 0 : Math.max(0, Math.sin(phase * 1.25)) * 1.8;
    const dLiftB = resting ? 0 : Math.max(0, -Math.sin(phase * 1.25)) * 1.8;
    const neckSway = resting ? Math.sin(phase * 0.6) * 0.5 : Math.sin(phase * 1.25 - 0.4) * 1.0;
    px(ctx, -12, -3, 24, 5, 'rgba(15, 22, 18, 0.3)');
    if (!resting) {
      px(ctx, -9 + dStride * 0.75, -9 - dLiftA, 2.5, 9, '#5c3c22');
      px(ctx, -5 - dStride * 0.75, -8 - dLiftB, 2, 8, '#4a301b');
      px(ctx, 5 - dStride * 0.75, -9 - dLiftB, 2.5, 9, '#5c3c22');
      px(ctx, 8 + dStride * 0.75, -8 - dLiftA, 2, 8, '#4a301b');
    }
    drawOval(ctx, 0, -14 - hop + restDrop, 11, 6.2, col);
    px(ctx, -7, -17 - hop + restDrop, 14, 2, colHi);
    px(ctx, -12, -16 - hop + restDrop + Math.sin(phase * 2) * 0.8, 3, 4, '#f2e8d5'); // white tail twitch
    // Soft spotted flank
    px(ctx, -4, -15 - hop + restDrop, 2, 2, '#f0d7b4');
    px(ctx, 1, -14 - hop + restDrop, 2, 2, '#f0d7b4');
    // Neck & head swaying naturally with gait
    px(ctx, 6 + neckSway * 0.5, -25 - hop + restDrop, 6, 11, col);
    px(ctx, 7 + neckSway, -26 - hop + restDrop, 7, 6, col);
    px(ctx, 13 + neckSway, -23 - hop + restDrop, 2, 2, '#24160e'); // nose
    px(ctx, 10 + neckSway, -24 - hop + restDrop, 1.5, 1.5, '#1c120b'); // eye
    px(ctx, 6 + neckSway, -29 - hop + restDrop, 2, 4, colDk); // ear
    // Antlers
    px(ctx, 8 + neckSway, -32 - hop + restDrop, 2, 6, '#47301e');
    px(ctx, 6 + neckSway, -34 - hop + restDrop, 2, 3, '#47301e');
    px(ctx, 11 + neckSway, -33 - hop + restDrop, 2, 4, '#47301e');
  } else if (kind === 'crocodile') {
    // Tropical estuarine crocodile (buaya muara) — semi-aquatic ambush apex predator
    const wag = Math.sin(phase * (state === 'stalk' ? 2.4 : 1.1)) * 2.2;
    const submerge = isSwimming && (resting || state === 'ambush');
    if (isSwimming) {
      ctx.strokeStyle = 'rgba(205, 240, 232, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, -4, 19, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(12, 22, 14, 0.34)';
      ctx.fillRect(-18, -3, 38, 6);
    }
    if (submerge) {
      // Stealth ambush: mostly submerged showing only scutes, nostrils, and amber eyes
      px(ctx, -16, -6 + wag * 0.4, 8, 3, colDk);
      px(ctx, -7, -7, 14, 4, colDk);
      px(ctx, -5, -8, 10, 2, '#2d3f22');
      px(ctx, 7, -8, 6, 4, col);
      px(ctx, 13, -6, 8, 3, col);
      px(ctx, 9, -9, 2, 2, '#f4c947');
      px(ctx, 10, -9, 1, 2, '#141008');
      px(ctx, 19, -7, 2, 1, '#26341c');
    } else {
      // Full armored crocodile body with legs, dorsal scutes, and sweeping tail
      const lunge = state === 'stalk' || state === 'constrict' ? 2 : 0;
      if (!isSwimming) {
        px(ctx, -8, -4, 4, 5, colDk);
        px(ctx, 4, -4, 4, 5, colDk);
      }
      // Tail segments
      px(ctx, -21, -7 + wag, 7, 4, colDk);
      px(ctx, -15, -8 + wag * 0.6, 8, 6, colDk);
      // Main trunk
      drawOval(ctx, -2, -8, 12, 5.8, col);
      px(ctx, -10, -11, 16, 2, '#2b3d20'); // armored ridge
      px(ctx, -9, -12, 3, 2, colHi);
      px(ctx, -4, -12, 3, 2, colHi);
      px(ctx, 1, -12, 3, 2, colHi);
      // Pale belly rim
      px(ctx, -9, -5, 15, 2, '#9dad7e');
      // Long snout + open jaw hint when biting/stalking
      px(ctx, 8, -11, 8, 6, col);
      px(ctx, 15, -9 + lunge * 0.3, 10, 4, col);
      px(ctx, 15, -6 + lunge * 0.6, 9, 2, '#c8d1a8');
      px(ctx, 17, -6, 1, 1, '#f4f4e8'); // tooth
      px(ctx, 21, -6, 1, 1, '#f4f4e8'); // tooth
      px(ctx, 12, -12, 2, 2, '#f4c947'); // eye
      px(ctx, 13, -12, 1, 2, '#141008');
      px(ctx, 23, -10, 2, 1, '#1e2917'); // nostril
    }
  } else if (kind === 'hippo') {
    // Massive tropical swamp hippopotamus (kudanil)
    const bob = isSwimming ? Math.sin(phase * 0.8) * 1.2 : 0;
    const subY = isSwimming ? 5 : 0;
    if (isSwimming) {
      ctx.strokeStyle = 'rgba(215, 240, 250, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, -3, 18, 6.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(18, 22, 22, 0.34)';
      ctx.fillRect(-15, -3, 30, 6);
      px(ctx, -10, -5, 5, 6, colDk);
      px(ctx, -3, -5, 5, 6, colDk);
      px(ctx, 5, -5, 5, 6, colDk);
    }
    // Wide barrel body
    drawOval(ctx, -1, -12 + subY + bob - hop * 0.4, 14, isSwimming ? 7 : 9, col);
    drawOval(ctx, -2, -14 + subY + bob - hop * 0.4, 11, isSwimming ? 4 : 5, colHi);
    // Broad rounded head & pink-gray muzzle
    drawOval(ctx, 12, -13 + subY + bob, 7.5, 6.2, col);
    px(ctx, 14, -12 + subY + bob, 7, 5, '#b08b91');
    px(ctx, 19, -12 + subY + bob, 1.5, 1.5, '#3b282b'); // nostril
    px(ctx, 9, -20 + subY + bob, 2.5, 2.5, colDk); // ear
    px(ctx, 13, -20 + subY + bob, 2.5, 2.5, colDk); // ear
    px(ctx, 12, -16 + subY + bob, 1.8, 1.8, '#1b1414'); // eye
  } else if (kind === 'tiger') {
    // Tropical ASEAN tiger (harimau) — striped land apex predator
    const crouch = state === 'stalk' ? 3 : resting ? 5 : 0;
    const stride = resting ? 0 : Math.sin(phase * 1.8) * 2.5;
    px(ctx, -13, -3, 26, 5, 'rgba(18, 22, 16, 0.3)');
    if (!resting) {
      px(ctx, -10, -8 + crouch * 0.4, 3, 8, colDk);
      px(ctx, -5 + stride * 0.5, -7 + crouch * 0.4, 3, 7, col);
      px(ctx, 4 - stride * 0.5, -8 + crouch * 0.4, 3, 8, colDk);
      px(ctx, 9, -7 + crouch * 0.4, 3, 7, col);
    }
    // Sweeping striped tail
    px(ctx, -17, -14 + crouch + Math.sin(phase * 1.5) * 1.8, 6, 3, col);
    px(ctx, -15, -14 + crouch + Math.sin(phase * 1.5) * 1.8, 1.5, 3, '#1f1610');
    // Lithe body + bold black stripes + cream belly
    drawOval(ctx, 0, -12 - hop * 0.6 + crouch, 12, 6, col);
    px(ctx, -8, -8 - hop * 0.6 + crouch, 14, 2, '#f5ebd6');
    px(ctx, -6, -16 - hop * 0.6 + crouch, 2, 6, '#1f1610');
    px(ctx, -1, -17 - hop * 0.6 + crouch, 2, 7, '#1f1610');
    px(ctx, 4, -16 - hop * 0.6 + crouch, 2, 6, '#1f1610');
    // Broad head + white cheek tufts + amber eyes
    px(ctx, 9, -18 - hop * 0.6 + crouch, 8, 7, col);
    px(ctx, 10, -13 - hop * 0.6 + crouch, 6, 2, '#f7f1e3');
    px(ctx, 10, -20 - hop * 0.6 + crouch, 2, 2, colDk);
    px(ctx, 14, -20 - hop * 0.6 + crouch, 2, 2, colDk);
    px(ctx, 14, -16 - hop * 0.6 + crouch, 1.6, 1.6, '#ffda4f');
    px(ctx, 16, -14 - hop * 0.6 + crouch, 1.5, 1.5, '#1f140d');
  } else if (kind === 'boar') {
    // Stocky tropical wild boar with real trotting legs
    const bStr = resting ? 0 : Math.sin(phase * 1.4) * 1.8;
    const bLA = resting ? 0 : Math.max(0, Math.sin(phase * 1.4)) * 1.4;
    const bLB = resting ? 0 : Math.max(0, -Math.sin(phase * 1.4)) * 1.4;
    px(ctx, -10, -2, 20, 4, 'rgba(18, 20, 14, 0.28)');
    if (!resting) {
      px(ctx, -7 + bStr * 0.65, -6 - bLA, 2.5, 6, '#36271f');
      px(ctx, -2 - bStr * 0.65, -5 - bLB, 2.5, 5, '#2b1e18');
      px(ctx, 4 - bStr * 0.65, -6 - bLB, 2.5, 6, '#36271f');
    }
    drawOval(ctx, 0, -9 - hop * 0.7, 9.5, 6, col);
    px(ctx, -6, -15 - hop * 0.7, 10, 2, colDk); // bristle crest
    px(ctx, 7, -11 - hop * 0.7, 6, 5, colDk); // snout
    px(ctx, 12, -10 - hop * 0.7, 2, 3, '#c48f85'); // nose disc
    px(ctx, 11, -8 - hop * 0.7, 2, 2.5, '#f2ead9'); // curved tusk
    px(ctx, 9, -11 - hop * 0.7, 1.4, 1.4, '#1b120e');
  } else if (kind === 'heron') {
    // Graceful wading swamp egret/heron (bangau rawa)
    const step = resting ? 0 : Math.sin(phase * 1.6) * 2;
    if (isSwimming) {
      ctx.strokeStyle = 'rgba(215, 240, 250, 0.5)';
      ctx.beginPath();
      ctx.ellipse(0, -2, 8, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      px(ctx, -6, -2, 12, 3, 'rgba(15, 22, 18, 0.2)');
      px(ctx, -2, -11, 1.5, 11, '#3b4248');
      px(ctx, 2 + step * 0.4, -11, 1.5, 11, '#2f353a');
    }
    drawOval(ctx, -1, -13 - hop * 0.5, 7, 4.5, col);
    drawOval(ctx, -2, -13 - hop * 0.5, 5, 3, colDk);
    // Slender S-neck + pointed yellow beak
    px(ctx, 4, -22 - hop * 0.5, 3, 9, col);
    px(ctx, 4, -25 - hop * 0.5, 5, 4, colHi);
    px(ctx, 9, -24 - hop * 0.5, 6, 2, '#eab33d');
    px(ctx, 7, -24 - hop * 0.5, 1.2, 1.2, '#1c140e');
  } else if (kind === 'frog') {
    // Tiny emerald swamp frog (katak rawa)
    const fHop = resting ? 0 : Math.abs(Math.sin(phase * 1.8)) * 4;
    if (!isSwimming) {
      px(ctx, -4, -1, 8, 2, 'rgba(12, 22, 14, 0.24)');
    }
    drawOval(ctx, 0, -3.5 - fHop, 4.5, 3, col);
    px(ctx, -3, -3 - fHop, 6, 1.5, '#d7ebc0'); // pale belly
    px(ctx, -5, -2 - fHop, 2, 2.5, colDk); // back leg
    px(ctx, 2, -6 - fHop, 2, 2, colHi); // eye bump
    px(ctx, 3, -6 - fHop, 1, 1, '#12120a');
    px(ctx, -1, -6 - fHop, 2, 2, colHi);
    px(ctx, 0, -6 - fHop, 1, 1, '#12120a');
  } else if (kind === 'fish') {
    // Darting tropical freshwater fish (ikan air tawar)
    const dart = Math.sin(phase * 3.0) * 1.6;
    ctx.strokeStyle = 'rgba(210, 245, 255, 0.48)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, -3, 8 + Math.abs(dart), 3.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    px(ctx, -8, -5 + dart * 0.5, 4, 4, colDk); // tail fin
    drawOval(ctx, 0, -3, 6, 2.8, col);
    px(ctx, -2, -5, 4, 1, colHi);
    px(ctx, 4, -4, 1, 1, '#11181c');
  } else if (kind === 'crow') {
    // Glossy scavenger crow (burung gagak pemakan bangkai)
    const wing = state === 'wander' || state === 'flee' ? Math.sin(phase * 3.6) * 4 : 0;
    const alt = state === 'rest' || state === 'graze' ? 0 : 12;
    px(ctx, -5, -2, 10, 3, 'rgba(10, 12, 16, 0.22)');
    drawOval(ctx, 0, -6 - alt - hop * 0.4, 6, 3.8, col);
    px(ctx, -4, -9 - alt - wing, 6, 3, colHi); // wing
    px(ctx, -7, -6 - alt, 3, 2, colDk); // tail
    px(ctx, 4, -9 - alt, 4, 3.5, col); // head
    px(ctx, 8, -8 - alt, 3, 1.5, '#636873'); // beak
    px(ctx, 6, -8.5 - alt, 1, 1, '#f0f0f5'); // eye
  } else {
    // bird
    const wing = Math.sin(phase * 3) * 3.5;
    px(ctx, -5, -14 - hop, 10, 4, col);
    px(ctx, -2, -17 - hop - wing, 5, 3, colHi);
    px(ctx, 4, -13 - hop, 2, 1.5, '#f4a261');
  }

  if (state === 'rest' && kind !== 'anaconda' && kind !== 'crocodile' && kind !== 'fish') {
    ctx.fillStyle = 'rgba(230, 245, 255, 0.85)';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('z', 6, -26 + Math.sin(phase * 0.8) * 1.5);
  }
  ctx.restore();
}

// Cached pixel-art crescent slash arc canvases (zero per-frame GC allocations)
let cachedSlashArcs: HTMLCanvasElement[] | null = null;
function getCachedSlashArcs(): HTMLCanvasElement[] {
  if (cachedSlashArcs) return cachedSlashArcs;
  const makeFrame = (phase: 0 | 1 | 2): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = 40;
    c.height = 44;
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    if (phase === 0) {
      // Peak wide bright crescent arc (pointing right, origin around (6, 22))
      // Outer cyan-blue energy halo
      px(g, 14, 3, 6, 2, 'rgba(110, 215, 255, 0.72)');
      px(g, 19, 5, 7, 2, 'rgba(110, 215, 255, 0.80)');
      px(g, 24, 7, 6, 3, 'rgba(110, 215, 255, 0.85)');
      px(g, 28, 10, 5, 4, 'rgba(110, 215, 255, 0.88)');
      px(g, 30, 14, 5, 5, 'rgba(110, 215, 255, 0.90)');
      px(g, 31, 19, 5, 7, 'rgba(110, 215, 255, 0.92)');
      px(g, 30, 26, 5, 5, 'rgba(110, 215, 255, 0.88)');
      px(g, 28, 31, 5, 4, 'rgba(110, 215, 255, 0.82)');
      px(g, 23, 35, 6, 3, 'rgba(110, 215, 255, 0.74)');
      px(g, 17, 38, 6, 2, 'rgba(110, 215, 255, 0.60)');
      // Mid pale steel-ice sweep
      px(g, 17, 4, 5, 2, '#c8f1ff');
      px(g, 22, 6, 5, 2, '#d9f6ff');
      px(g, 26, 8, 4, 3, '#dcf8ff');
      px(g, 29, 11, 4, 4, '#e3f9ff');
      px(g, 31, 15, 4, 5, '#e8fbff');
      px(g, 32, 20, 4, 6, '#e8fbff');
      px(g, 30, 26, 4, 5, '#dcf8ff');
      px(g, 27, 31, 4, 3, '#c8f1ff');
      px(g, 22, 34, 5, 2, '#b6e8ff');
      px(g, 17, 36, 4, 2, '#9edcff');
      // Razor-sharp pure white inner core
      px(g, 21, 7, 4, 1, '#ffffff');
      px(g, 25, 8, 3, 2, '#ffffff');
      px(g, 28, 10, 3, 4, '#ffffff');
      px(g, 30, 14, 3, 5, '#ffffff');
      px(g, 31, 19, 3, 7, '#ffffff');
      px(g, 29, 26, 3, 4, '#ffffff');
      px(g, 26, 30, 3, 3, '#f0fcff');
      px(g, 21, 33, 4, 2, '#dcf8ff');
      // Trailing crisp pixel speed streaks & sparks
      px(g, 12, 6, 3, 1, 'rgba(220, 248, 255, 0.72)');
      px(g, 20, 11, 2, 1, 'rgba(255, 255, 255, 0.85)');
      px(g, 24, 17, 2, 1, 'rgba(255, 255, 255, 0.8)');
      px(g, 23, 27, 2, 1, 'rgba(210, 245, 255, 0.75)');
      px(g, 14, 35, 2, 1, 'rgba(200, 240, 255, 0.6)');
      px(g, 36, 17, 2, 2, '#ffffff');
      px(g, 34, 29, 2, 2, '#d9f6ff');
    } else if (phase === 1) {
      // Mid-fade dissipating crescent (thinner, slightly pushed outward)
      px(g, 21, 6, 5, 2, 'rgba(135, 224, 255, 0.56)');
      px(g, 26, 8, 4, 3, 'rgba(170, 238, 255, 0.64)');
      px(g, 29, 11, 4, 4, 'rgba(210, 246, 255, 0.7)');
      px(g, 31, 15, 3, 6, 'rgba(235, 252, 255, 0.72)');
      px(g, 32, 21, 3, 5, 'rgba(235, 252, 255, 0.68)');
      px(g, 29, 26, 4, 5, 'rgba(180, 240, 255, 0.58)');
      px(g, 25, 31, 4, 3, 'rgba(140, 225, 255, 0.48)');
      px(g, 19, 34, 5, 2, 'rgba(120, 215, 255, 0.34)');
      px(g, 32, 19, 2, 5, 'rgba(255, 255, 255, 0.85)');
      px(g, 35, 13, 2, 2, 'rgba(255, 255, 255, 0.72)');
      px(g, 36, 24, 2, 1, 'rgba(220, 248, 255, 0.65)');
      px(g, 31, 33, 2, 2, 'rgba(180, 238, 255, 0.55)');
    } else {
      // Anticipation glint spark (small crisp 4-point star at blade wind-up)
      px(g, 5, 2, 2, 8, 'rgba(255, 255, 255, 0.85)');
      px(g, 2, 5, 8, 2, 'rgba(255, 255, 255, 0.85)');
      px(g, 4, 4, 4, 4, '#fff8c9');
      px(g, 5, 5, 2, 2, '#ffffff');
    }
    return c;
  };
  cachedSlashArcs = [makeFrame(0), makeFrame(1), makeFrame(2)];
  return cachedSlashArcs;
}

function getToolMetalColors(itemId: ItemId | null | undefined, kind: string): { main: string; hi: string; shade: string; handle: string } {
  const id = itemId ?? '';
  if (id.includes('banaspati') || id.includes('dragon') || id.includes('ember') || id.includes('fire')) {
    return { main: '#f97316', hi: '#fef08a', shade: '#9a3412', handle: '#451a03' };
  }
  if (id.includes('imperial')) {
    return { main: '#e2e8f0', hi: '#fef9c3', shade: '#94a3b8', handle: '#7f1d1d' };
  }
  if (id.includes('void')) {
    return { main: '#312e81', hi: '#a5b4fc', shade: '#0f172a', handle: '#1e1b4b' };
  }
  if (id.includes('forbidden')) {
    return { main: '#991b1b', hi: '#fda4af', shade: '#450a0a', handle: '#292524' };
  }
  if (id.includes('arcane')) {
    return { main: '#a855f7', hi: '#f5d0fe', shade: '#581c87', handle: '#5c3a21' };
  }
  if (id.includes('soul_kris')) {
    return { main: '#99f6e4', hi: '#ffffff', shade: '#0f766e', handle: '#5c3d1e' };
  }
  if (id.includes('tiger_fang')) {
    return { main: '#fed7aa', hi: '#ffffff', shade: '#c2410c', handle: '#6b4423' };
  }
  if (id.includes('mythic') || id.includes('dew')) {
    return { main: '#8de4f7', hi: '#e8fdff', shade: '#3ea4c7', handle: '#6f4e99' };
  }
  if (id.includes('crystal')) {
    return { main: '#65dce8', hi: '#d6fbff', shade: '#2c93a8', handle: '#5c3c6b' };
  }
  if (id.includes('iron')) {
    return { main: '#c5d0d8', hi: '#f2f7fa', shade: '#7b8c99', handle: '#7a4d2c' };
  }
  if (id.includes('stone')) {
    return { main: '#9aa0a6', hi: '#d5dbe0', shade: '#60676e', handle: '#7c5030' };
  }
  if (id.includes('wooden') || id.includes('wood')) {
    return { main: kind === 'sword' ? '#c29258' : '#a8b5bd', hi: kind === 'sword' ? '#e6be82' : '#e0ebf0', shade: kind === 'sword' ? '#7a5228' : '#697882', handle: '#6e4526' };
  }
  if (id.includes('obsidian') || id.includes('demon') || id.includes('shadow')) {
    return { main: '#5b4478', hi: '#c29eff', shade: '#2f1e42', handle: '#382520' };
  }
  if (id.includes('gold')) {
    return { main: '#f2c14e', hi: '#fff3a8', shade: '#ad7a1f', handle: '#6e4526' };
  }
  return { main: '#b2c7d4', hi: '#eef7fc', shade: '#738c9c', handle: '#845735' };
}

type WeaponSilhouette = 'standard' | 'dagger' | 'greatsword' | 'kris' | 'spear' | 'staff' | 'crystal';

interface WeaponVisualSpec {
  silhouette: WeaponSilhouette;
  guard: string;
  guardHi: string;
  tip: string;
  arcHex: string;
  len: number;
  width: number;
}

function getWeaponVisualSpec(itemId: ItemId | null | undefined): WeaponVisualSpec {
  switch (itemId) {
    case 'wooden_sword':
      return { silhouette: 'standard', guard: '#8c5d32', guardHi: '#c48f5a', tip: '#e6be82', arcHex: '#d6c3a5', len: 14, width: 4 };
    case 'stone_sword':
      return { silhouette: 'standard', guard: '#52525b', guardHi: '#a1a1aa', tip: '#e4e4e7', arcHex: '#cbd5e1', len: 15, width: 5 };
    case 'iron_sword':
      return { silhouette: 'standard', guard: '#b45309', guardHi: '#facc15', tip: '#f8fafc', arcHex: '#dbeafe', len: 17, width: 4 };
    case 'shadow_dagger':
      return { silhouette: 'dagger', guard: '#4c1d95', guardHi: '#c084fc', tip: '#f3e8ff', arcHex: '#a855f7', len: 10, width: 3 };
    case 'crystal_blade':
      return { silhouette: 'crystal', guard: '#0e7490', guardHi: '#67e8f9', tip: '#ecfeff', arcHex: '#22d3ee', len: 18, width: 4 };
    case 'mythic_dew_blade':
      return { silhouette: 'crystal', guard: '#6d28d9', guardHi: '#e9d5ff', tip: '#ffffff', arcHex: '#7dd3fc', len: 19, width: 4 };
    case 'imperial_greatsword':
      return { silhouette: 'greatsword', guard: '#ca8a04', guardHi: '#fef08a', tip: '#ffffff', arcHex: '#fde047', len: 22, width: 6 };
    case 'dragon_blade':
      return { silhouette: 'greatsword', guard: '#7f1d1d', guardHi: '#fbbf24', tip: '#fef08a', arcHex: '#fb923c', len: 21, width: 6 };
    case 'forbidden_blade':
      return { silhouette: 'greatsword', guard: '#450a0a', guardHi: '#f87171', tip: '#ffe4e6', arcHex: '#ef4444', len: 20, width: 5 };
    case 'void_edge':
      return { silhouette: 'crystal', guard: '#1e1b4b', guardHi: '#818cf8', tip: '#e0e7ff', arcHex: '#6366f1', len: 19, width: 4 };
    case 'banaspati_blade':
      return { silhouette: 'kris', guard: '#9a3412', guardHi: '#fde047', tip: '#fffbeb', arcHex: '#f97316', len: 19, width: 4 };
    case 'soul_kris':
      return { silhouette: 'kris', guard: '#115e59', guardHi: '#5eead4', tip: '#f0fdfa', arcHex: '#2dd4bf', len: 17, width: 4 };
    case 'tiger_fang_spear':
      return { silhouette: 'spear', guard: '#9a3412', guardHi: '#fdba74', tip: '#ffffff', arcHex: '#fed7aa', len: 24, width: 3 };
    case 'arcane_staff':
      return { silhouette: 'staff', guard: '#7e22ce', guardHi: '#e879f9', tip: '#fae8ff', arcHex: '#c084fc', len: 21, width: 3 };
    default:
      return { silhouette: 'standard', guard: '#d4a63a', guardHi: '#fff7c2', tip: '#ffffff', arcHex: '#93c5fd', len: 16, width: 4 };
  }
}

function drawEquippedMeleeWeapon(
  ctx: CanvasRenderingContext2D,
  itemId: ItemId | null | undefined,
  OL: string,
  compact: boolean
): void {
  const metal = getToolMetalColors(itemId, 'sword');
  const spec = getWeaponVisualSpec(itemId);
  const scaleLen = compact ? 0.72 : 1;
  const bladeLen = Math.max(7, Math.round(spec.len * scaleLen));
  const bw = compact ? Math.max(2, spec.width - 1) : spec.width;

  if (spec.silhouette === 'spear') {
    const shaft = compact ? 13 : 17;
    px(ctx, -2, -1, shaft, 3, OL);
    px(ctx, -1, 0, shaft - 2, 1, metal.handle);
    px(ctx, shaft - 3, -2, 2, 5, OL);
    px(ctx, shaft - 2, -1, 1, 3, spec.guardHi);
    px(ctx, shaft - 1, -2, 7, 5, OL);
    px(ctx, shaft, -1, 5, 3, metal.main);
    px(ctx, shaft + 1, -1, 4, 1, metal.hi);
    px(ctx, shaft + 4, -1, 2, 2, spec.tip);
    return;
  }

  if (spec.silhouette === 'staff') {
    const shaft = compact ? 13 : 16;
    px(ctx, -2, -1, shaft, 3, OL);
    px(ctx, -1, 0, shaft - 2, 1, metal.handle);
    px(ctx, shaft - 2, -4, 7, 8, OL);
    px(ctx, shaft - 1, -3, 5, 6, spec.guard);
    px(ctx, shaft, -2, 3, 4, metal.main);
    px(ctx, shaft + 1, -1, 2, 2, spec.tip);
    return;
  }

  // Handle + pommel
  px(ctx, -2, -2, 6, 4, OL);
  px(ctx, -1, -1, 2, 2, spec.guardHi);
  px(ctx, 1, -1, 3, 2, metal.handle);
  // Crossguard
  const gh = spec.silhouette === 'greatsword' ? (compact ? 8 : 11) : spec.silhouette === 'dagger' ? 5 : (compact ? 6 : 8);
  const gy = -Math.floor(gh / 2);
  px(ctx, 4, gy - 1, 3, gh + 2, OL);
  px(ctx, 5, gy, 1, gh, spec.guard);
  px(ctx, 5, -1, 1, 2, spec.guardHi);

  const bx = 7;
  if (spec.silhouette === 'kris') {
    // Classic wavy kris / flame blade
    const segs = compact ? 4 : 5;
    const segW = Math.max(2, Math.floor(bladeLen / segs));
    for (let i = 0; i < segs; i++) {
      const wave = i % 2 === 0 ? -1 : 1;
      px(ctx, bx + i * segW, wave - 2, segW + 1, 4, OL);
      px(ctx, bx + i * segW, wave - 1, segW, 2, i === segs - 1 ? spec.tip : metal.main);
      px(ctx, bx + i * segW, wave - 1, Math.max(1, segW - 1), 1, metal.hi);
    }
    return;
  }

  if (spec.silhouette === 'crystal') {
    const by = -Math.floor(bw / 2);
    px(ctx, bx, by - 1, bladeLen, bw + 2, OL);
    px(ctx, bx, by, bladeLen - 1, bw, metal.main);
    px(ctx, bx, by, bladeLen - 2, 1, metal.hi);
    px(ctx, bx + bladeLen - 1, by, 3, bw, OL);
    px(ctx, bx + bladeLen - 1, by + 1, 2, Math.max(1, bw - 2), spec.tip);
    px(ctx, bx + Math.floor(bladeLen * 0.45), by + 1, 2, 1, '#ffffff');
    return;
  }

  if (spec.silhouette === 'dagger') {
    px(ctx, bx, -2, bladeLen, 4, OL);
    px(ctx, bx, -1, bladeLen - 1, 2, metal.main);
    px(ctx, bx, -1, bladeLen - 2, 1, metal.hi);
    px(ctx, bx + bladeLen - 1, -1, 2, 2, spec.tip);
    return;
  }

  // Standard or Greatsword
  const by = -Math.floor(bw / 2);
  px(ctx, bx, by - 1, bladeLen, bw + 2, OL);
  px(ctx, bx, by, bladeLen - 1, bw, metal.main);
  px(ctx, bx, by, bladeLen - 2, Math.max(1, Math.floor(bw / 2)), metal.hi);
  px(ctx, bx + 1, by + bw - 1, Math.max(2, bladeLen - 3), 1, metal.shade);
  if (spec.silhouette === 'greatsword') {
    // Center fuller & glowing edge accent
    px(ctx, bx + 2, 0, Math.max(4, bladeLen - 6), 1, spec.guardHi);
  }
  px(ctx, bx + bladeLen - 2, -2, 4, 4, OL);
  px(ctx, bx + bladeLen - 2, -1, 3, 2, spec.tip);
}

function drawOffhandLightProp(
  ctx: CanvasRenderingContext2D,
  item: ItemId,
  handX: number,
  handY: number,
  sway: number,
  worldTime: number,
  OL: string
): void {
  ctx.save();
  ctx.translate(Math.round(handX), Math.round(handY));
  ctx.rotate(sway);

  if (item === 'torch_kit') {
    const f1 = Math.sin(worldTime * 14) * 0.9;
    const f2 = Math.cos(worldTime * 19) * 0.7;
    // Wooden handle & wrapped oil cloth
    px(ctx, -2, -10, 4, 13, OL);
    px(ctx, -1, -9, 2, 11, '#85532c');
    px(ctx, -1, -8, 1, 8, '#ab7040');
    px(ctx, -2, -11, 4, 3, OL);
    px(ctx, -1, -10, 2, 2, '#4f3a2e');
    // Subtle warm flame halo around torch head
    ctx.fillStyle = `rgba(255, 166, 60, ${(0.20 + Math.sin(worldTime * 11) * 0.04).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(0, -13, 8.5, 0, Math.PI * 2);
    ctx.fill();
    // Animated multi-tone flame
    px(ctx, -3, -15, 6, 5, 'rgba(235, 88, 28, 0.92)');
    px(ctx, -2, -17 + Math.round(f1), 4, 6, '#ff9c2a');
    px(ctx, -1, -18 + Math.round(f2), 2, 5, '#ffe066');
    px(ctx, -1, -14, 2, 2, '#fffbe0');
    // Rising spark pixel
    const sparkPhase = (worldTime * 2.4) % 1;
    if (sparkPhase < 0.75) {
      const sy = -18 - Math.round(sparkPhase * 7);
      const sx = Math.round(Math.sin(worldTime * 10 + sparkPhase * 6) * 2);
      ctx.globalAlpha = 1 - sparkPhase;
      px(ctx, sx, sy, 1, 1, '#ffe478');
      ctx.globalAlpha = 1;
    }
  } else if (item === 'lamp_kit') {
    const pend = Math.sin(worldTime * 4.5) * 0.08;
    ctx.rotate(pend);
    // Iron handle & chain
    px(ctx, -2, -2, 4, 2, OL);
    px(ctx, -1, 0, 2, 2, '#5e6670');
    // Hanging lantern halo
    ctx.fillStyle = `rgba(255, 208, 96, ${(0.21 + Math.sin(worldTime * 6) * 0.025).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(0, 6, 9.5, 0, Math.PI * 2);
    ctx.fill();
    // Brass cap, glass chamber, warm core, base
    px(ctx, -4, 1, 8, 2, OL);
    px(ctx, -3, 2, 6, 1, '#9c7838');
    px(ctx, -3, 3, 6, 6, OL);
    px(ctx, -2, 3, 4, 6, '#ffd25a');
    px(ctx, -1, 4, 2, 4, '#fff8c8');
    // Vertical glass frame bars
    px(ctx, -3, 3, 1, 6, '#463e36');
    px(ctx, 2, 3, 1, 6, '#463e36');
    px(ctx, -4, 9, 8, 2, OL);
    px(ctx, -3, 9, 6, 1, '#6f5c3e');
  } else if (item === 'spirit_lantern') {
    const pulse = 0.5 + 0.5 * Math.sin(worldTime * 4.2);
    ctx.fillStyle = `rgba(128, 226, 255, ${(0.20 + pulse * 0.08).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(0, 5, 11 + pulse * 1.5, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, -1, -2, 2, 4, '#b8c8d8');
    px(ctx, -4, 1, 8, 2, '#3a4a63');
    px(ctx, -3, 2, 6, 1, '#cde8ff');
    px(ctx, -3, 3, 6, 6, '#23324a');
    px(ctx, -2, 3, 4, 6, '#7ce4ff');
    px(ctx, -1, 4, 2, 4, '#f2feff');
    px(ctx, -4, 9, 8, 2, '#3a4a63');
    px(ctx, -2, 9, 4, 1, '#8de4ff');
  } else if (item === 'empire_flare') {
    const fl = Math.sin(worldTime * 16) * 1.0;
    px(ctx, -2, -9, 4, 12, OL);
    px(ctx, -1, -8, 2, 10, '#782222');
    px(ctx, -1, -6, 2, 2, '#e6b84c');
    ctx.fillStyle = `rgba(255, 110, 74, ${(0.26 + Math.sin(worldTime * 12) * 0.06).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(0, -12, 11, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, -4, -15, 8, 6, 'rgba(235, 58, 42, 0.9)');
    px(ctx, -2, -18 + Math.round(fl), 4, 7, '#ffaa3b');
    px(ctx, -1, -16, 2, 4, '#fff7cc');
  }

  ctx.restore();
}

export function drawPlayerSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  footY: number,
  dir: Direction,
  walkPhase: number,
  moving: boolean,
  appearance: PlayerAppearance,
  swingProgress: number,
  swingKind: 'axe' | 'pick' | 'hand' | 'sword' | 'hoe' | 'water' | 'fish' | 'bow',
  scale = 1,
  sitting = false,
  swimming = false,
  diving = false,
  roundPos = true,
  facing8?: Facing8,
  offhandItem?: ItemId | null,
  heldToolItem?: ItemId | null,
  worldTime = 0
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const f8: Facing8 = facing8 ?? dir;
  const mirrorX = f8 === 'left' || f8 === 'down_left' || f8 === 'up_left';
  const isUp = f8 === 'up' || f8 === 'up_right' || f8 === 'up_left';
  const isDown = f8 === 'down' || f8 === 'down_right' || f8 === 'down_left';
  const isDiag = f8 === 'down_right' || f8 === 'down_left' || f8 === 'up_right' || f8 === 'up_left';
  const isSide = f8 === 'left' || f8 === 'right';
  const isBackView = f8 === 'up';
  const isDiagUp = f8 === 'up_right' || f8 === 'up_left';
  const isDiagDown = f8 === 'down_right' || f8 === 'down_left';

  const tSwing = swingProgress > 0 ? Math.max(0, Math.min(1, 1 - swingProgress)) : -1;

  // Dynamic body lunge / lean during attack, chop, mine, hoe so strikes feel weighty!
  let lungeX = 0;
  let lungeY = 0;
  let bodyTilt = 0;
  if (swingProgress > 0 && !sitting) {
    if (swingKind === 'sword') {
      if (tSwing < 0.22) {
        const p = tSwing / 0.22;
        lungeX = -1.5 * p;
        bodyTilt = -0.10 * p;
      } else if (tSwing < 0.65) {
        const p = (tSwing - 0.22) / 0.43;
        const strike = Math.sin(p * Math.PI);
        lungeX = 3.2 * strike;
        bodyTilt = 0.14 * strike;
      } else {
        const p = (tSwing - 0.65) / 0.35;
        bodyTilt = 0.06 * (1 - p);
      }
    } else if (swingKind === 'axe' || swingKind === 'pick' || swingKind === 'hoe') {
      if (tSwing < 0.28) {
        const p = tSwing / 0.28;
        const ease = p * p;
        lungeY = -1.2 * ease;
        bodyTilt = -0.13 * ease;
      } else if (tSwing < 0.60) {
        const p = (tSwing - 0.28) / 0.32;
        const ease = 1 - Math.pow(1 - p, 3);
        lungeX = 2.6 * ease;
        lungeY = 1.1 * ease;
        bodyTilt = 0.18 * ease;
      } else {
        const p = (tSwing - 0.60) / 0.40;
        const ease = 1 - p;
        lungeX = 2.6 * ease;
        bodyTilt = 0.18 * ease;
      }
    }
  }
  const lungeWorldX = mirrorX ? -lungeX : lungeX;
  const dirShiftX = isDiag || isSide ? (mirrorX ? -1 : 1) * (lungeX * 0.65) : 0;
  const dirShiftY = isUp ? -lungeX * 0.55 : isDown ? lungeX * 0.45 : 0;

  const tx = roundPos ? Math.floor(cx + (isSide || isDiag ? lungeWorldX : 0)) : cx + lungeWorldX;
  const ty =
    (roundPos ? Math.floor(footY + lungeY + dirShiftY * 0.45) : footY + lungeY + dirShiftY * 0.45) +
    (sitting ? 2 : swimming ? 7 : 0);
  ctx.translate(tx + (isSide || isDiag ? 0 : Math.round(dirShiftX)), ty);
  ctx.scale(scale, scale);

  const OL = '#241612';
  const skin = appearance.skin;
  const skinHi = adjustHex(skin, 1.12);
  const skinShade = adjustHex(skin, 0.82);
  const hair = appearance.hairColor;
  const hairHi = adjustHex(hair, 1.28);
  const hairDk = adjustHex(hair, 0.68);
  const shirt = appearance.shirtColor;
  const shirtShade = adjustHex(shirt, 0.74);
  const shirtHi = adjustHex(shirt, 1.22);
  const pants = appearance.pantsColor;
  const pantsShade = adjustHex(pants, 0.72);
  const boot = '#5e3b24';
  const bootDk = '#3f2616';
  const bootHi = '#845736';
  const belt = '#54331d';
  const buckle = '#f2cc66';
  const cape = adjustHex(shirt, 0.62);

  // Subtle grounded contact shadow anchored strictly at footY
  if (!swimming && !diving) {
    if (sitting) {
      px(ctx, -6, -9, 12, 3, 'rgba(20, 14, 10, 0.28)');
    } else {
      px(ctx, -7, -2, 14, 3, 'rgba(20, 26, 20, 0.30)');
      px(ctx, -5, -3, 10, 1, 'rgba(20, 26, 20, 0.18)');
      px(ctx, -5, 1, 10, 1, 'rgba(20, 26, 20, 0.18)');
    }
  }

  if (diving) {
    ctx.strokeStyle = 'rgba(180, 235, 255, 0.72)';
    ctx.lineWidth = 1.5;
    const r = 10 + Math.sin(walkPhase * 12) * 3;
    ctx.beginPath();
    ctx.ellipse(0, -4, r, r * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.52;
  } else if (swimming) {
    ctx.strokeStyle = 'rgba(210, 244, 255, 0.64)';
    ctx.lineWidth = 1.3;
    const r = 11 + Math.sin(walkPhase * 10) * 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -6, r, r * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Smooth continuous sinusoidal walk cycle (much smoother than harsh 4-frame step!)
  const strideAngle = moving ? walkPhase * Math.PI * 4.0 : 0;
  const sinStride = moving ? Math.sin(strideAngle) : 0;
  const cosStride = moving ? Math.cos(strideAngle) : 0;
  const absStride = Math.abs(sinStride);
  const idleBreath = !moving && !sitting ? Math.sin(worldTime * 2.6) * 0.45 : 0;
  const bob = moving ? -Math.round(absStride * 1.45) : Math.round(idleBreath);
  const leftLegY = moving ? Math.round(Math.max(0, sinStride) * -2.6) : 0;
  const rightLegY = moving ? Math.round(Math.max(0, -sinStride) * -2.6) : 0;
  const leftLegX = moving ? Math.round(sinStride * (isSide ? 3.5 : 2.3)) : 0;
  const rightLegX = moving ? Math.round(-sinStride * (isSide ? 3.5 : 2.3)) : 0;
  const walkLean = moving ? 0.045 : 0;

  // Arms swing opposite legs; left arm holds steady/raised if carrying an offhand light!
  const holdingLight = Boolean(offhandItem);
  const leftArmY = holdingLight
    ? Math.round(-2 + cosStride * 0.8)
    : moving
      ? Math.round(sinStride * 1.6)
      : 0;
  const rightArmY = moving ? Math.round(-sinStride * 1.6) : 0;
  const leftArmX = holdingLight ? 0 : moving ? Math.round(-sinStride * 2.2) : 0;
  const rightArmX = moving ? Math.round(sinStride * 2.2) : 0;
  const capeLift = moving ? Math.round(absStride * 1.8) : 0;
  const yOff = bob;

  const isSwordArcActive = swingProgress > 0 && swingKind === 'sword' && tSwing >= 0.22 && tSwing < 0.80;

  // Mirror horizontally for left / up_left / down_left
  ctx.save();
  if (mirrorX) ctx.scale(-1, 1);

  // Subtle torso lean around hips (for smooth running & heavy strikes)
  if (!sitting && !swimming && !diving && (bodyTilt !== 0 || (walkLean !== 0 && (isSide || isDiag)))) {
    ctx.translate(0, -10);
    ctx.rotate(bodyTilt + (isSide || isDiag ? walkLean : 0));
    ctx.translate(0, 10);
  }

  // Upward sword slash arc BEHIND body for depth
  if (isSwordArcActive && isUp) {
    const arcs = getCachedSlashArcs();
    const arcImg = tSwing < 0.56 ? arcs[0] : arcs[1];
    ctx.save();
    ctx.translate(isDiag ? 4 : 0, -18 + yOff);
    ctx.rotate(isDiag ? -Math.PI / 4 : -Math.PI / 2);
    ctx.drawImage(arcImg, -10, -22);
    ctx.restore();
  }

  // Held offhand light BEHIND body when facing up / up-diagonal
  const lightBehind = holdingLight && (isBackView || isDiagUp);
  if (lightBehind && offhandItem) {
    const lx = isDiagUp ? -8 : -9;
    const ly = -16 + yOff + leftArmY;
    const sway = (moving ? sinStride * 0.14 : 0) - 0.12;
    drawOffhandLightProp(ctx, offhandItem, lx, ly, sway, worldTime, OL);
  }

  // ---- LEGS & BOOTS ----
  if (!swimming && !diving) {
    if (sitting) {
      if (isBackView) {
        px(ctx, -6, -10, 5, 6, OL);
        px(ctx, -5, -9, 3, 3, pants);
        px(ctx, -5, -6, 3, 2, bootDk);
        px(ctx, 1, -10, 5, 6, OL);
        px(ctx, 2, -9, 3, 3, pantsShade);
        px(ctx, 2, -6, 3, 2, bootDk);
      } else if (!isSide && !isDiag) {
        px(ctx, -6, -10, 5, 5, OL);
        px(ctx, -5, -9, 3, 3, pants);
        px(ctx, -5, -9, 1, 2, adjustHex(pants, 1.18));
        px(ctx, -6, -6, 5, 4, OL);
        px(ctx, -5, -5, 3, 2, boot);
        px(ctx, -5, -5, 3, 1, bootHi);
        px(ctx, 1, -10, 5, 5, OL);
        px(ctx, 2, -9, 3, 3, pantsShade);
        px(ctx, 1, -6, 5, 4, OL);
        px(ctx, 2, -5, 3, 2, bootDk);
        px(ctx, 2, -5, 3, 1, boot);
      } else {
        px(ctx, -1, -10, 7, 5, OL);
        px(ctx, 0, -9, 5, 3, pantsShade);
        px(ctx, 2, -6, 5, 4, OL);
        px(ctx, 3, -5, 3, 2, bootDk);
        px(ctx, -2, -10, 8, 5, OL);
        px(ctx, -1, -9, 6, 3, pants);
        px(ctx, -1, -9, 4, 1, adjustHex(pants, 1.16));
        px(ctx, 3, -7, 5, 5, OL);
        px(ctx, 4, -6, 3, 3, boot);
        px(ctx, 4, -6, 3, 1, bootHi);
      }
    } else if (isDiag) {
      // ¾ Diagonal stride: depth-sorted back leg + front leg with angled boot toe!
      const blx = -3 + rightLegX;
      const bly = -10 + rightLegY;
      px(ctx, blx - 1, bly, 5, 10, OL);
      px(ctx, blx, bly, 3, 6, pantsShade);
      px(ctx, blx, bly + 6, 3, 3, bootDk);
      px(ctx, blx + 1, bly + 8, 4, 2, OL);
      px(ctx, blx + 1, bly + 8, 3, 1, bootDk);

      const flx = 1 + leftLegX;
      const fly = -10 + leftLegY;
      px(ctx, flx - 1, fly, 5, 10, OL);
      px(ctx, flx, fly, 3, 6, pants);
      px(ctx, flx, fly, 1, 5, adjustHex(pants, 1.16));
      px(ctx, flx, fly + 5, 3, 1, bootHi);
      px(ctx, flx, fly + 6, 3, 3, boot);
      px(ctx, flx, fly + 8, 5, 2, OL);
      px(ctx, flx + 1, fly + 8, 3, 1, bootHi);
    } else if (!isSide) {
      const lly = -10 + leftLegY;
      px(ctx, -6, lly, 5, 10, OL);
      px(ctx, -5, lly, 3, 6, pants);
      px(ctx, -5, lly, 1, 5, adjustHex(pants, 1.15));
      px(ctx, -5, lly + 5, 3, 1, bootHi);
      px(ctx, -5, lly + 6, 3, 3, boot);
      px(ctx, -6, lly + 8, 4, 2, OL);
      px(ctx, -5, lly + 8, 3, 1, bootDk);
      const rly = -10 + rightLegY;
      px(ctx, 1, rly, 5, 10, OL);
      px(ctx, 2, rly, 3, 6, pantsShade);
      px(ctx, 2, rly + 5, 3, 1, boot);
      px(ctx, 2, rly + 6, 3, 3, bootDk);
      px(ctx, 1, rly + 8, 4, 2, OL);
      px(ctx, 2, rly + 8, 3, 1, bootDk);
    } else {
      const rlx = -2 + rightLegX;
      const rly = -10 + rightLegY;
      px(ctx, rlx - 1, rly, 6, 10, OL);
      px(ctx, rlx, rly, 4, 6, pantsShade);
      px(ctx, rlx, rly + 6, 4, 3, bootDk);
      px(ctx, rlx + 1, rly + 7, 4, 2, OL);
      px(ctx, rlx + 1, rly + 7, 3, 1, bootDk);
      const llx = -2 + leftLegX;
      const lly = -10 + leftLegY;
      px(ctx, llx - 1, lly, 6, 10, OL);
      px(ctx, llx, lly, 4, 6, pants);
      px(ctx, llx, lly, 1, 5, adjustHex(pants, 1.15));
      px(ctx, llx, lly + 5, 4, 1, bootHi);
      px(ctx, llx, lly + 6, 4, 3, boot);
      px(ctx, llx + 1, lly + 7, 4, 2, OL);
      px(ctx, llx + 1, lly + 7, 3, 1, boot);
    }
  }

  // ---- TORSO, CAPE & ARMS ----
  const swingingRightArm = swingProgress > 0 && swingKind !== 'hand';
  if (isDiag) {
    // ¾ Angled back arm
    const bax = isDiagUp ? -8 : -7;
    const bay = -19 + yOff + (isDiagUp ? rightArmY : leftArmY);
    px(ctx, bax, bay, 4, 8, OL);
    px(ctx, bax + 1, bay + 1, 2, 4, shirtShade);
    px(ctx, bax + 1, bay + 5, 2, 2, skinShade);
    // Small back traveler pack angled along opposite shoulder
    if (isDiagDown) {
      px(ctx, -8, -19 + yOff, 3, 7, OL);
      px(ctx, -7, -18 + yOff, 2, 5, '#7c5130');
    } else {
      // Back cloak/cape hem on diagonal-up
      px(ctx, -6, -19 + yOff, 11, 8 - capeLift, OL);
      px(ctx, -5, -18 + yOff, 9, 6 - capeLift, cape);
      px(ctx, -5, -18 + yOff, 4, 5 - capeLift, shirt);
    }
    // ¾ Angled torso
    px(ctx, -5, -21 + yOff, 11, 12, OL);
    px(ctx, -4, -20 + yOff, 9, 10, shirt);
    px(ctx, -4, -20 + yOff, 3, 9, shirtShade);
    px(ctx, 2, -20 + yOff, 3, 9, shirtHi);
    px(ctx, -4, -20 + yOff, 9, 1, shirtHi);
    if (isDiagDown) {
      px(ctx, -1, -20 + yOff, 5, 2, '#efe3c8');
      px(ctx, 1, -20 + yOff, 2, 2, skinShade);
      // Angled cross-strap
      px(ctx, -3, -19 + yOff, 2, 2, '#6b4326');
      px(ctx, -1, -17 + yOff, 2, 2, '#6b4326');
      px(ctx, 1, -15 + yOff, 2, 2, '#6b4326');
      px(ctx, -4, -12 + yOff, 9, 2, belt);
      px(ctx, 1, -12 + yOff, 3, 2, buckle);
    } else {
      px(ctx, -3, -20 + yOff, 7, 1, '#efe3c8');
      px(ctx, -4, -12 + yOff, 9, 2, belt);
      px(ctx, -3, -13 + yOff, 4, 3, '#6b4326');
    }
    // Front angled arm (raises forward slightly when swinging or holding light)
    const fax = 4;
    const fay = -19 + yOff + (swingingRightArm ? -2 : rightArmY);
    px(ctx, fax, fay, 4, 9, OL);
    px(ctx, fax + 1, fay + 1, 2, 5, shirt);
    px(ctx, fax + 1, fay + 6, 2, 2, skin);
  } else if (!isSide) {
    if (isBackView) {
      px(ctx, -6, -19 + yOff, 12, 9 - capeLift, OL);
      px(ctx, -5, -18 + yOff, 10, 7 - capeLift, cape);
      px(ctx, -5, -18 + yOff, 4, 6 - capeLift, shirt);
      px(ctx, -4, -12 + yOff - capeLift, 8, 1, shirtShade);
    }
    const lax = -9;
    const lay = -19 + yOff + leftArmY;
    px(ctx, lax, lay, 4, 9, OL);
    px(ctx, lax + 1, lay + 1, 2, 5, shirtShade);
    px(ctx, lax + 1, lay + 6, 2, 2, skinShade);
    const rax = 5;
    const ray = -19 + yOff + (swingingRightArm ? -2 : rightArmY);
    px(ctx, rax, ray, 4, 9, OL);
    px(ctx, rax + 1, ray + 1, 2, 5, shirt);
    px(ctx, rax + 1, ray + 6, 2, 2, skin);

    px(ctx, -6, -21 + yOff, 12, 12, OL);
    px(ctx, -5, -20 + yOff, 10, 10, shirt);
    px(ctx, -5, -20 + yOff, 3, 9, shirtHi);
    px(ctx, 2, -20 + yOff, 3, 9, shirtShade);
    px(ctx, -5, -20 + yOff, 10, 1, shirtHi);
    if (isDown) {
      px(ctx, -3, -20 + yOff, 6, 2, '#efe3c8');
      px(ctx, -1, -20 + yOff, 2, 2, skinShade);
      px(ctx, -1, -18 + yOff, 2, 4, shirtShade);
      px(ctx, -4, -19 + yOff, 2, 2, '#6b4326');
      px(ctx, -2, -17 + yOff, 2, 2, '#6b4326');
      px(ctx, 0, -15 + yOff, 2, 2, '#6b4326');
      px(ctx, 2, -13 + yOff, 2, 2, '#6b4326');
      px(ctx, -5, -12 + yOff, 10, 2, belt);
      px(ctx, -1, -12 + yOff, 3, 2, buckle);
      px(ctx, 0, -12 + yOff, 1, 1, '#fff3b8');
      px(ctx, -5, -10 + yOff, 4, 1, shirtShade);
      px(ctx, 1, -10 + yOff, 4, 1, shirtShade);
    } else {
      px(ctx, -4, -20 + yOff, 8, 1, '#efe3c8');
      px(ctx, -5, -12 + yOff, 10, 2, belt);
      px(ctx, -2, -13 + yOff, 4, 3, '#6b4326');
      px(ctx, -1, -12 + yOff, 2, 1, buckle);
    }
  } else {
    const fax = -1 + rightArmX;
    const fay = -19 + yOff + rightArmY;
    px(ctx, fax, fay, 4, 8, OL);
    px(ctx, fax + 1, fay + 1, 2, 4, shirtShade);
    px(ctx, fax + 1, fay + 5, 2, 2, skinShade);
    px(ctx, -7, -19 + yOff, 3, 7, OL);
    px(ctx, -6, -18 + yOff, 2, 5, '#7c5130');
    px(ctx, -6, -15 + yOff, 2, 1, '#54331d');
    px(ctx, -5, -21 + yOff, 10, 12, OL);
    px(ctx, -4, -20 + yOff, 8, 10, shirt);
    px(ctx, -4, -20 + yOff, 3, 9, shirtShade);
    px(ctx, 1, -20 + yOff, 3, 9, shirtHi);
    px(ctx, -4, -20 + yOff, 8, 1, '#efe3c8');
    px(ctx, -4, -12 + yOff, 8, 2, belt);
    px(ctx, 2, -12 + yOff, 2, 2, buckle);
    const nax = -1 + leftArmX;
    const nay = -19 + yOff + (swingingRightArm ? -2 : leftArmY);
    px(ctx, nax, nay, 4, 9, OL);
    px(ctx, nax + 1, nay + 1, 2, 5, shirt);
    px(ctx, nax + 1, nay + 6, 2, 2, skin);
  }

  // ---- HEAD ----
  const hy = -33 + yOff;
  px(ctx, -6, hy + 1, 12, 11, OL);
  px(ctx, -5, hy, 10, 13, OL);
  px(ctx, -7, hy + 3, 14, 7, OL);
  px(ctx, -5, hy + 1, 10, 10, skin);
  px(ctx, -6, hy + 3, 12, 6, skin);
  px(ctx, -4, hy + 10, 8, 2, skinShade);
  px(ctx, -4, hy + 1, 5, 2, skinHi);

  // Face features oriented cleanly across all 8 directions
  if (f8 === 'down') {
    px(ctx, -4, hy + 6, 2, 3, '#261812');
    px(ctx, 2, hy + 6, 2, 3, '#261812');
    px(ctx, -4, hy + 6, 1, 1, '#ffffff');
    px(ctx, 2, hy + 6, 1, 1, '#ffffff');
    px(ctx, -4, hy + 5, 2, 1, hairDk);
    px(ctx, 2, hy + 5, 2, 1, hairDk);
    px(ctx, -5, hy + 8, 1, 1, 'rgba(228, 120, 112, 0.55)');
    px(ctx, 4, hy + 8, 1, 1, 'rgba(228, 120, 112, 0.55)');
    px(ctx, -1, hy + 10, 2, 1, adjustHex(skin, 0.72));
  } else if (isDiagDown) {
    // ¾ front face: both eyes shifted toward facing side!
    px(ctx, -1, hy + 6, 2, 3, '#261812');
    px(ctx, 3, hy + 6, 2, 3, '#261812');
    px(ctx, 0, hy + 6, 1, 1, '#ffffff');
    px(ctx, 4, hy + 6, 1, 1, '#ffffff');
    px(ctx, -1, hy + 5, 2, 1, hairDk);
    px(ctx, 3, hy + 5, 2, 1, hairDk);
    px(ctx, 2, hy + 9, 1, 1, 'rgba(228, 120, 112, 0.5)');
    px(ctx, -4, hy + 6, 2, 2, skinShade); // back ear
    px(ctx, 1, hy + 10, 2, 1, adjustHex(skin, 0.72));
  } else if (isSide) {
    px(ctx, 2, hy + 6, 2, 3, '#261812');
    px(ctx, 3, hy + 6, 1, 1, '#ffffff');
    px(ctx, 2, hy + 5, 2, 1, hairDk);
    px(ctx, 1, hy + 9, 1, 1, 'rgba(228, 120, 112, 0.48)');
    px(ctx, -2, hy + 6, 2, 2, skinShade);
  } else if (isDiagUp) {
    // ¾ back-side peek of cheek/ear
    px(ctx, 4, hy + 6, 2, 2, skinShade);
  }

  // ---- HAIR ----
  if (isBackView || isDiagUp) {
    px(ctx, -6, hy - 1, 12, 10, OL);
    px(ctx, -7, hy + 2, 14, 7, OL);
    px(ctx, -5, hy, 10, 8, hair);
    px(ctx, -6, hy + 2, 12, 6, hair);
    px(ctx, isDiagUp ? -5 : -4, hy, 6, 2, hairHi);
    px(ctx, -5, hy + 7, 10, 2, hairDk);
    if (isDiagUp) px(ctx, 3, hy + 3, 3, 2, hairDk);
    if (appearance.hairStyle === 'long') {
      px(ctx, -6, hy + 8, 12, 6, OL);
      px(ctx, -5, hy + 8, 10, 5, hair);
      px(ctx, -5, hy + 11, 10, 2, hairDk);
    } else if (appearance.hairStyle === 'spiky') {
      px(ctx, -5, hy - 3, 3, 3, OL);
      px(ctx, -4, hy - 2, 2, 2, hairHi);
      px(ctx, 0, hy - 4, 3, 4, OL);
      px(ctx, 1, hy - 3, 2, 3, hair);
      px(ctx, 4, hy - 2, 2, 2, hairHi);
    }
  } else if (f8 === 'down') {
    px(ctx, -6, hy - 1, 12, 5, OL);
    px(ctx, -7, hy + 1, 14, 4, OL);
    px(ctx, -5, hy, 10, 4, hair);
    px(ctx, -6, hy + 2, 12, 2, hair);
    px(ctx, -4, hy, 6, 1, hairHi);
    px(ctx, -6, hy + 4, 3, 3, OL);
    px(ctx, -5, hy + 4, 2, 2, hair);
    px(ctx, -2, hy + 4, 2, 1, hairDk);
    px(ctx, 1, hy + 4, 2, 2, hair);
    px(ctx, 4, hy + 4, 3, 3, OL);
    px(ctx, 4, hy + 4, 2, 2, hair);
    if (appearance.hairStyle === 'bob') {
      px(ctx, -7, hy + 4, 2, 6, OL);
      px(ctx, -6, hy + 4, 1, 5, hair);
      px(ctx, 5, hy + 4, 2, 6, OL);
      px(ctx, 5, hy + 4, 1, 5, hair);
    } else if (appearance.hairStyle === 'long') {
      px(ctx, -8, hy + 4, 3, 12, OL);
      px(ctx, -7, hy + 4, 2, 11, hair);
      px(ctx, 5, hy + 4, 3, 12, OL);
      px(ctx, 5, hy + 4, 2, 11, hair);
    } else if (appearance.hairStyle === 'spiky') {
      px(ctx, -5, hy - 3, 3, 3, OL);
      px(ctx, -4, hy - 2, 2, 2, hairHi);
      px(ctx, 0, hy - 4, 3, 4, OL);
      px(ctx, 1, hy - 3, 2, 3, hair);
      px(ctx, 3, hy - 3, 3, 3, OL);
      px(ctx, 4, hy - 2, 2, 2, hairHi);
    }
  } else {
    px(ctx, -6, hy - 1, 12, 5, OL);
    px(ctx, -7, hy + 1, isDiagDown ? 6 : 7, 9, OL);
    px(ctx, -5, hy, 10, 4, hair);
    px(ctx, -6, hy + 2, isDiagDown ? 4 : 5, 7, hair);
    px(ctx, -4, hy, 5, 1, hairHi);
    px(ctx, 3, hy + 3, 3, 2, hairDk);
    if (appearance.hairStyle === 'long') {
      px(ctx, -8, hy + 6, 4, 9, OL);
      px(ctx, -7, hy + 6, 3, 8, hair);
    } else if (appearance.hairStyle === 'spiky') {
      px(ctx, -4, hy - 3, 3, 3, OL);
      px(ctx, -3, hy - 2, 2, 2, hairHi);
      px(ctx, 0, hy - 3, 3, 3, OL);
      px(ctx, 1, hy - 2, 2, 2, hair);
    }
  }

  // ---- HELD OFF-HAND LIGHT (in FRONT when facing down / diag-down / side) ----
  if (holdingLight && !lightBehind && offhandItem) {
    const lx = isSide ? 4 : isDiagDown ? -7 : -9;
    const ly = -14 + yOff + leftArmY;
    const sway = (moving ? sinStride * 0.14 : 0) + (isSide ? 0.10 : -0.10);
    drawOffhandLightProp(ctx, offhandItem, lx, ly, sway, worldTime, OL);
  }

  // ---- ACTIVE RIGHT-HAND TOOL / WEAPON (both animated swings & resting grip!) ----
  const metal = getToolMetalColors(heldToolItem, swingKind);
  if (swingProgress > 0 && swingKind !== 'hand') {
    const t = tSwing;
    if (swingKind === 'sword') {
      let angle: number;
      if (t < 0.22) {
        const p = t / 0.22;
        angle = -1.35 - p * p * 0.95; // windup back
      } else if (t < 0.66) {
        const p = (t - 0.22) / 0.44;
        const ease = 1 - Math.pow(1 - p, 3);
        angle = -2.3 + ease * 3.85; // sweeping slash
      } else {
        const p = (t - 0.66) / 0.34;
        angle = 1.55 - p * 0.55; // follow-through settle
      }
      const arcs = getCachedSlashArcs();
      const wSpec = getWeaponVisualSpec(heldToolItem);
      if (t < 0.22) {
        ctx.save();
        ctx.translate(isSide || isDiag ? -4 : -3, -24 + yOff);
        ctx.drawImage(arcs[2], -6, -6);
        ctx.restore();
      } else if (!isUp && t < 0.80) {
        const arcImg = t < 0.54 ? arcs[0] : arcs[1];
        ctx.save();
        ctx.translate(isSide || isDiag ? 4 : 0, -16 + yOff);
        if (f8 === 'down') {
          ctx.rotate(Math.PI / 2);
          ctx.drawImage(arcImg, -10, -22);
        } else if (isDiagDown) {
          ctx.rotate(Math.PI / 4);
          ctx.drawImage(arcImg, -9, -22);
        } else {
          ctx.drawImage(arcImg, -8, -22);
        }
        // Subtle weapon-matched energy crescent glint
        ctx.strokeStyle = wSpec.arcHex;
        ctx.globalAlpha = t < 0.54 ? 0.58 : 0.30;
        ctx.lineWidth = wSpec.silhouette === 'greatsword' ? 4 : 2.5;
        ctx.beginPath();
        ctx.arc(8, 0, wSpec.silhouette === 'dagger' ? 14 : wSpec.silhouette === 'greatsword' ? 23 : 19, -0.95, 0.95);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      const pivotX = isSide || isDiag ? 4 : f8 === 'down' ? 5 : -2;
      const pivotY = -16 + yOff;
      ctx.translate(pivotX, pivotY);
      ctx.rotate(angle);
      drawEquippedMeleeWeapon(ctx, heldToolItem, OL, false);
      ctx.restore();
    } else if (swingKind === 'bow') {
      const drawBack = t < 0.38 ? Math.round((t / 0.38) * 3) : 0;
      const pivotX = isSide || isDiag ? 5 : f8 === 'down' ? 1 : -1;
      const pivotY = isDown ? -13 + yOff : isUp ? -19 + yOff : -16 + yOff;
      ctx.save();
      ctx.translate(pivotX, pivotY);
      if (f8 === 'down') ctx.rotate(Math.PI / 2);
      else if (f8 === 'up') ctx.rotate(-Math.PI / 2);
      else if (isDiagDown) ctx.rotate(Math.PI / 4);
      else if (isDiagUp) ctx.rotate(-Math.PI / 4);
      px(ctx, 2, -8, 2, 16, OL);
      px(ctx, 3, -7, 2, 14, '#8b5a2b');
      px(ctx, 4, -5, 1, 10, '#c89254');
      px(ctx, 1, -9, 2, 2, '#6b4226');
      px(ctx, 1, 7, 2, 2, '#6b4226');
      px(ctx, 1 - drawBack, -7, 1, 14, '#e5e7eb');
      if (t < 0.42) {
        px(ctx, -2 - drawBack, -1, 10, 2, '#a16207');
        px(ctx, 7 - drawBack, -1, 3, 2, '#f8fafc');
      }
      ctx.restore();
    } else if (swingKind === 'water') {
      const angle = -0.5 + Math.sin(t * Math.PI) * 0.85;
      ctx.save();
      ctx.translate(isSide || isDiag ? 5 : 4, -15 + yOff);
      ctx.rotate(angle);
      px(ctx, 1, -4, 10, 9, OL);
      px(ctx, 2, -3, 8, 7, '#5e88b0');
      px(ctx, 3, -3, 6, 2, '#8cb8de');
      px(ctx, 10, -2, 5, 3, '#9ed9ff');
      // Animated water droplets falling from spout
      const drop = (t * 3) % 1;
      px(ctx, 14, 1 + Math.round(drop * 6), 2, 2, '#8ad8ff');
      px(ctx, 17, 2 + Math.round(((drop + 0.5) % 1) * 6), 1, 2, '#d4f1ff');
      ctx.restore();
    } else if (swingKind === 'fish') {
      const angle = t < 0.35 ? -1.45 - (t / 0.35) * 0.5 : -1.95 + ((t - 0.35) / 0.65) * 2.55;
      ctx.save();
      ctx.translate(isSide || isDiag ? 4 : 4, -16 + yOff);
      ctx.rotate(angle);
      px(ctx, 0, -1, 22, 3, OL);
      px(ctx, 1, 0, 20, 1, '#9e6b3f');
      // Thin casting line tip
      if (t > 0.45) {
        ctx.fillStyle = 'rgba(235, 248, 255, 0.78)';
        ctx.fillRect(21, 1, 1, 10);
      }
      ctx.restore();
    } else {
      // Multi-phase heavy tool swing for AXE (menebang), PICK (menambang), HOE (mencangkul)!
      let angle: number;
      if (t < 0.28) {
        // Phase 1: high overhead wind-up
        const p = t / 0.28;
        angle = -0.8 - p * p * 1.45;
      } else if (t < 0.58) {
        // Phase 2: fast heavy downward chop/mine strike
        const p = (t - 0.28) / 0.30;
        const ease = 1 - Math.pow(1 - p, 3);
        angle = -2.25 + ease * 3.35;
      } else {
        // Phase 3: bounce recoil & settle
        const p = (t - 0.58) / 0.42;
        angle = 1.1 - Math.sin(p * Math.PI) * 0.32 - p * 0.25;
      }

      // Crisp kinetic swing smear arc during impact frames
      if (t >= 0.32 && t < 0.62) {
        ctx.save();
        ctx.strokeStyle = swingKind === 'pick' ? 'rgba(255, 245, 200, 0.62)' : 'rgba(235, 248, 255, 0.58)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(isSide || isDiag ? 4 : 3, -15 + yOff, 17, -1.15, 0.65);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(isSide || isDiag ? 4 : f8 === 'down' ? 5 : -2, -16 + yOff);
      ctx.rotate(angle);
      px(ctx, -2, -2, 17, 4, OL);
      px(ctx, -1, -1, 15, 2, metal.handle);
      if (swingKind === 'axe') {
        px(ctx, 11, -8, 8, 12, OL);
        px(ctx, 12, -7, 6, 10, metal.main);
        px(ctx, 15, -7, 3, 10, metal.hi);
        px(ctx, 12, -7, 2, 10, metal.shade);
      } else if (swingKind === 'hoe') {
        px(ctx, 12, -6, 4, 12, OL);
        px(ctx, 13, -5, 2, 10, metal.main);
        px(ctx, 14, -5, 1, 10, metal.hi);
      } else {
        // Pickaxe curved double-pronged head
        px(ctx, 11, -9, 5, 17, OL);
        px(ctx, 12, -8, 3, 15, metal.main);
        px(ctx, 14, -6, 1, 11, metal.hi);
        px(ctx, 9, -9, 3, 3, OL);
        px(ctx, 10, -8, 2, 2, metal.shade);
        px(ctx, 9, 5, 3, 3, OL);
        px(ctx, 10, 6, 2, 2, metal.hi);
      }
      ctx.restore();
    }
  } else if (heldToolItem && !sitting && !swimming && !diving && !isBackView) {
    // Resting held tool / weapon in right hand while idle or walking!
    const restDef = ITEMS[heldToolItem];
    const kind = restDef?.toolKind;
    if (kind === 'sword' || kind === 'axe' || kind === 'pickaxe' || kind === 'hoe' || kind === 'fishing_rod') {
      const rx = isSide ? 2 : isDiag ? 6 : 7;
      const ry = -13 + yOff + rightArmY;
      ctx.save();
      ctx.translate(rx, ry);
      const sway = moving ? sinStride * 0.16 : 0;
      if (kind === 'sword') {
        ctx.rotate(-0.55 + sway);
        drawEquippedMeleeWeapon(ctx, heldToolItem, OL, true);
      } else if (kind === 'axe') {
        ctx.rotate(-0.75 + sway);
        px(ctx, -1, -1, 12, 3, OL);
        px(ctx, 0, 0, 10, 1, metal.handle);
        px(ctx, 8, -5, 5, 8, OL);
        px(ctx, 9, -4, 3, 6, metal.main);
        px(ctx, 11, -4, 1, 6, metal.hi);
      } else if (kind === 'pickaxe') {
        ctx.rotate(-0.75 + sway);
        px(ctx, -1, -1, 12, 3, OL);
        px(ctx, 0, 0, 10, 1, metal.handle);
        px(ctx, 8, -6, 4, 11, OL);
        px(ctx, 9, -5, 2, 9, metal.main);
        px(ctx, 10, -4, 1, 7, metal.hi);
      } else if (kind === 'hoe') {
        ctx.rotate(-0.65 + sway);
        px(ctx, -1, -1, 12, 3, OL);
        px(ctx, 0, 0, 10, 1, metal.handle);
        px(ctx, 9, -4, 3, 8, OL);
        px(ctx, 10, -3, 1, 6, metal.main);
      } else if (kind === 'fishing_rod') {
        ctx.rotate(-0.4 + sway);
        px(ctx, -1, -1, 14, 2, OL);
        px(ctx, 0, 0, 12, 1, '#9e6b3f');
      }
      ctx.restore();
    }
  }

  ctx.restore();
  ctx.restore();
}

