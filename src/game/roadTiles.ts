import { TILE_SIZE } from './constants';
import { TileType, type BiomeType, type Season } from './types';

export type RoadThemeId =
  | 'meadow'
  | 'meadow_autumn'
  | 'forest'
  | 'crystal_forest'
  | 'swamp'
  | 'desert'
  | 'winter'
  | 'volcanic'
  | 'stone';

interface RoadPalette {
  /** Solid packed earth / gravel body */
  base: string;
  /** Soft sunlit worn center tone */
  crown: string;
  /** Slightly deeper wheel/foot track shade */
  track: string;
  /** Soft organic outer soil lip along non-road borders */
  rim: string;
  /** Translucent outer ground-blend halo */
  halo: string;
  /** Tiny pebble body tones */
  pebbleA: string;
  pebbleB: string;
  pebbleHi: string;
  /** Subtle edge accent (moss, snow drift, fallen leaves, crystal dust) */
  edgeAccent?: string;
  edgeAccentAlpha?: number;
  /** Optional tiny surface sparkle / leaf flecks */
  fleckColors?: string[];
  /** True for winter / snowy paths to draw soft snow drift rims */
  snowRim?: boolean;
  /** True for crystal forest subtle crystal dust specks */
  crystalDust?: boolean;
  /** True for forest / swamp soft moss tufts along outer seam */
  mossEdge?: boolean;
  /** True for autumn warm fallen leaf flecks */
  leafFlecks?: boolean;
}

const ROAD_PALETTES: Record<RoadThemeId, RoadPalette> = {
  meadow: {
    base: '#c9a16e',
    crown: '#d9b785',
    track: '#b58b59',
    rim: '#9a7448',
    halo: 'rgba(116, 134, 72, 0.34)',
    pebbleA: '#a58a6a',
    pebbleB: '#b9a282',
    pebbleHi: '#e6d3b2',
    fleckColors: ['#d7ba8c', '#b08652', '#e2caa0'],
  },
  meadow_autumn: {
    base: '#bc8f5e',
    crown: '#cca372',
    track: '#a4794b',
    rim: '#8a623c',
    halo: 'rgba(146, 108, 58, 0.34)',
    pebbleA: '#9a7b5c',
    pebbleB: '#b09172',
    pebbleHi: '#dfc39c',
    edgeAccent: '#c97434',
    edgeAccentAlpha: 0.72,
    fleckColors: ['#c87c3a', '#d7a246', '#9e683d'],
    leafFlecks: true,
  },
  forest: {
    base: '#8d704f',
    crown: '#a18461',
    track: '#785d40',
    rim: '#5f4f36',
    halo: 'rgba(66, 98, 58, 0.4)',
    pebbleA: '#7a756b',
    pebbleB: '#948b7c',
    pebbleHi: '#bdb3a2',
    edgeAccent: '#5f8550',
    edgeAccentAlpha: 0.78,
    fleckColors: ['#6d5338', '#ab8f6b', '#567848'],
    mossEdge: true,
  },
  crystal_forest: {
    base: '#a3aab8',
    crown: '#bac1cf',
    track: '#8c93a3',
    rim: '#767f92',
    halo: 'rgba(112, 136, 168, 0.34)',
    pebbleA: '#7c8599',
    pebbleB: '#b9c4d6',
    pebbleHi: '#eef6ff',
    edgeAccent: '#a9e7ff',
    edgeAccentAlpha: 0.7,
    fleckColors: ['#c8f0ff', '#d6c6ff', '#8f99ad', '#e6f5ff'],
    crystalDust: true,
  },
  swamp: {
    base: '#75624c',
    crown: '#89755c',
    track: '#604f3c',
    rim: '#4b4333',
    halo: 'rgba(64, 78, 54, 0.44)',
    pebbleA: '#64665c',
    pebbleB: '#838172',
    pebbleHi: '#a9a693',
    edgeAccent: '#5d734b',
    edgeAccentAlpha: 0.72,
    fleckColors: ['#574636', '#69784f', '#928065'],
    mossEdge: true,
  },
  desert: {
    base: '#d8b77f',
    crown: '#e6cb97',
    track: '#c49f66',
    rim: '#ae884f',
    halo: 'rgba(196, 160, 102, 0.34)',
    pebbleA: '#b89b6e',
    pebbleB: '#cdb286',
    pebbleHi: '#f0dfc0',
    fleckColors: ['#ead4a8', '#be985e', '#d6bc8b'],
  },
  winter: {
    base: '#a9b1b8',
    crown: '#bfc7ce',
    track: '#8e9396',
    rim: '#7f8c97',
    halo: 'rgba(202, 218, 232, 0.56)',
    pebbleA: '#7a8289',
    pebbleB: '#9aa3ab',
    pebbleHi: '#dde7f0',
    edgeAccent: '#dce8f2',
    edgeAccentAlpha: 0.88,
    fleckColors: ['#8c7f72', '#d2e0ec', '#9da6ae'],
    snowRim: true,
  },
  volcanic: {
    base: '#72625b',
    crown: '#87766e',
    track: '#5a4c46',
    rim: '#4a3d38',
    halo: 'rgba(72, 56, 50, 0.38)',
    pebbleA: '#554d4a',
    pebbleB: '#7f726c',
    pebbleHi: '#a99a92',
    fleckColors: ['#9e6f56', '#514641', '#8e7f76'],
  },
  stone: {
    base: '#9f998d',
    crown: '#b8b2a6',
    track: '#827c71',
    rim: '#645f55',
    halo: 'rgba(86, 104, 72, 0.36)',
    pebbleA: '#7a766d',
    pebbleB: '#aca69b',
    pebbleHi: '#d9d4c8',
    edgeAccent: '#618251',
    edgeAccentAlpha: 0.62,
    fleckColors: ['#857f74', '#c2bcb0', '#69645b'],
    mossEdge: true,
  },
};

export function resolveRoadTheme(season: Season, biome: BiomeType, tile: TileType): RoadThemeId {
  if (
    season === 'Winter' ||
    biome === 'frozen_tundra' ||
    biome === 'snow_mountains' ||
    tile === TileType.SNOW
  ) {
    return 'winter';
  }
  if (biome === 'crystal_forest' || tile === TileType.CRYSTAL_FLOOR) {
    return 'crystal_forest';
  }
  if (biome === 'swamp' || tile === TileType.SWAMP_MUD) {
    return 'swamp';
  }
  if (biome === 'desert' || tile === TileType.DESERT_SAND || tile === TileType.SAND) {
    return 'desert';
  }
  if (
    biome === 'volcanic' ||
    biome === 'dragon_territory' ||
    tile === TileType.VOLCANIC_ROCK ||
    tile === TileType.DRAGON_GROUND
  ) {
    return 'volcanic';
  }
  if (
    biome === 'forest' ||
    biome === 'dense_forest' ||
    biome === 'ancient_forest' ||
    biome === 'dark_forest' ||
    (biome === 'meadow' && tile === TileType.FOREST_FLOOR)
  ) {
    return 'forest';
  }
  if (biome === 'cave' || biome === 'mountain' || biome === 'ruins' || tile === TileType.CAVE_FLOOR || tile === TileType.RUINS_FLOOR) {
    return 'stone';
  }
  if (season === 'Autumn') {
    return 'meadow_autumn';
  }
  return 'meadow';
}

/** Deterministic pseudo-random in [0, 1) for stable tile micro-variation */
function seeded01(seed: number, step: number): number {
  let h = (seed * 374761393 + step * 668265263) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Offscreen canvas padding so organic curves, soft halos, and moss/snow tufts
 * bleed smoothly ~2–3px beyond the 32x32 tile boundary onto neighboring ground.
 */
export const ROAD_TILE_BLEED = 4;
const ROAD_CANVAS_SIZE = TILE_SIZE + ROAD_TILE_BLEED * 2;
const MAX_ROAD_CACHE_ENTRIES = 320;

/**
 * Builds an organic closed path for a 32x32 road tile placed at offset (pad, pad).
 * Edges with a road neighbor extend flush to the tile seam with zero gap.
 * Exposed edges curve/wobble gently instead of forming hard 90-degree rectangles.
 */
function traceOrganicRoadShape(
  ctx: CanvasRenderingContext2D,
  pad: number,
  size: number,
  nN: boolean,
  nE: boolean,
  nS: boolean,
  nW: boolean,
  inset: number,
  variant: number
): void {
  const x0 = pad + (nW ? -0.35 : inset);
  const y0 = pad + (nN ? -0.35 : inset);
  const x1 = pad + size + (nE ? 0.35 : -inset);
  const y1 = pad + size + (nS ? 0.35 : -inset);

  // Subtle edge wobble (0 at flush connected seams so adjacent tiles always lock cleanly)
  const wA = (seeded01(variant + 11, 1) - 0.5) * 2.2;
  const wB = (seeded01(variant + 11, 2) - 0.5) * 2.2;
  const wC = (seeded01(variant + 11, 3) - 0.5) * 2.2;
  const wD = (seeded01(variant + 11, 4) - 0.5) * 2.2;

  const rNW = !nN && !nW ? Math.min(11, (size - inset * 2) * 0.44) : 0;
  const rNE = !nN && !nE ? Math.min(11, (size - inset * 2) * 0.44) : 0;
  const rSE = !nS && !nE ? Math.min(11, (size - inset * 2) * 0.44) : 0;
  const rSW = !nS && !nW ? Math.min(11, (size - inset * 2) * 0.44) : 0;

  ctx.beginPath();
  // Start at NW corner (after corner radius)
  ctx.moveTo(x0 + rNW, y0);

  // Top edge (N)
  if (!nN) {
    const midX = (x0 + rNW + (x1 - rNE)) * 0.5;
    ctx.quadraticCurveTo(midX, y0 + wA, x1 - rNE, y0);
  } else {
    ctx.lineTo(x1 - rNE, y0);
  }
  // NE convex corner
  if (rNE > 0) {
    ctx.quadraticCurveTo(x1 + 0.6, y0 - 0.6, x1, y0 + rNE);
  }

  // Right edge (E)
  if (!nE) {
    const midY = (y0 + rNE + (y1 - rSE)) * 0.5;
    ctx.quadraticCurveTo(x1 + wB, midY, x1, y1 - rSE);
  } else {
    ctx.lineTo(x1, y1 - rSE);
  }
  // SE convex corner
  if (rSE > 0) {
    ctx.quadraticCurveTo(x1 + 0.6, y1 + 0.6, x1 - rSE, y1);
  }

  // Bottom edge (S)
  if (!nS) {
    const midX = (x0 + rSW + (x1 - rSE)) * 0.5;
    ctx.quadraticCurveTo(midX, y1 + wC, x0 + rSW, y1);
  } else {
    ctx.lineTo(x0 + rSW, y1);
  }
  // SW convex corner
  if (rSW > 0) {
    ctx.quadraticCurveTo(x0 - 0.6, y1 + 0.6, x0, y1 - rSW);
  }

  // Left edge (W)
  if (!nW) {
    const midY = (y0 + rNW + (y1 - rSW)) * 0.5;
    ctx.quadraticCurveTo(x0 + wD, midY, x0, y0 + rNW);
  } else {
    ctx.lineTo(x0, y0 + rNW);
  }
  // NW convex corner
  if (rNW > 0) {
    ctx.quadraticCurveTo(x0 - 0.6, y0 - 0.6, x0 + rNW, y0);
  }

  ctx.closePath();
}

function drawConcaveCornerNotch(
  ctx: CanvasRenderingContext2D,
  cornerX: number,
  cornerY: number,
  sx: number,
  sy: number,
  pal: RoadPalette
): void {
  // Carves a smooth Stardew-style rounded inner bend using soft destination-out fade
  // Wait: keep body solid around center, carve only the tiny outermost triangle tip so no hard 90° notch shows.
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.moveTo(cornerX, cornerY);
  ctx.lineTo(cornerX + sx * 7, cornerY);
  ctx.quadraticCurveTo(cornerX + sx * 2.2, cornerY + sy * 2.2, cornerX, cornerY + sy * 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Paint soft bevel rim hugging the rounded inner curve
  ctx.save();
  ctx.strokeStyle = pal.rim;
  ctx.globalAlpha = 0.62;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cornerX + sx * 7.2, cornerY + sy * 0.4);
  ctx.quadraticCurveTo(cornerX + sx * 2.5, cornerY + sy * 2.5, cornerX + sx * 0.4, cornerY + sy * 7.2);
  ctx.stroke();

  // Tiny soft snow/moss accent right in the rounded bend
  if (pal.snowRim || pal.mossEdge) {
    ctx.strokeStyle = pal.edgeAccent ?? pal.halo;
    ctx.globalAlpha = pal.snowRim ? 0.8 : 0.5;
    ctx.lineWidth = pal.snowRim ? 2.8 : 2.0;
    ctx.beginPath();
    ctx.moveTo(cornerX + sx * 6.4, cornerY + sy * 0.2);
    ctx.quadraticCurveTo(cornerX + sx * 1.9, cornerY + sy * 1.9, cornerX + sx * 0.2, cornerY + sy * 6.4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEdgeTufts(
  ctx: CanvasRenderingContext2D,
  pad: number,
  size: number,
  nN: boolean,
  nE: boolean,
  nS: boolean,
  nW: boolean,
  pal: RoadPalette,
  variant: number
): void {
  if (!pal.edgeAccent) return;
  const drawLobe = (x: number, y: number, rx: number, ry: number, rot: number, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pal.edgeAccent!;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
  };

  const baseAlpha = pal.edgeAccentAlpha ?? 0.65;
  const count = pal.snowRim ? 4 : pal.mossEdge ? 3 : pal.leafFlecks ? 2 : 0;
  if (count === 0) return;

  const edges: { missing: boolean; dir: number }[] = [
    { missing: !nN, dir: 0 },
    { missing: !nE, dir: 1 },
    { missing: !nS, dir: 2 },
    { missing: !nW, dir: 3 },
  ];

  ctx.save();
  for (let e = 0; e < 4; e++) {
    if (!edges[e].missing) continue;
    for (let i = 0; i < count; i++) {
      const r1 = seeded01(variant * 17 + e * 7 + i, 21);
      const r2 = seeded01(variant * 17 + e * 7 + i, 37);
      const along = 6 + ((i + 0.5) / count) * (size - 12) + (r1 - 0.5) * 3.5;
      const push = pal.snowRim ? -0.4 + (r2 - 0.5) * 1.4 : 0.4 + (r2 - 0.5) * 1.8;
      const rx = pal.snowRim ? 4.4 + r1 * 2.6 : pal.leafFlecks ? 2.1 + r1 * 0.9 : 2.8 + r1 * 1.7;
      const ry = pal.snowRim ? 2.2 + r2 * 1.2 : pal.leafFlecks ? 1.1 + r2 * 0.5 : 1.5 + r2 * 0.9;
      let cx = pad + along;
      let cy = pad + push;
      let rot = (r1 - 0.5) * 0.4;
      if (e === 1) {
        cx = pad + size - push;
        cy = pad + along;
        rot += Math.PI * 0.5;
      } else if (e === 2) {
        cx = pad + along;
        cy = pad + size - push;
      } else if (e === 3) {
        cx = pad + push;
        cy = pad + along;
        rot += Math.PI * 0.5;
      }
      drawLobe(cx, cy, rx, ry, rot, baseAlpha * (0.68 + r2 * 0.3));
    }
  }
  ctx.restore();
}

function bakeRoadTile(
  theme: RoadThemeId,
  mask4: number,
  diag4: number,
  variant: number
): HTMLCanvasElement {
  const pal = ROAD_PALETTES[theme];
  const nN = (mask4 & 1) !== 0;
  const nE = (mask4 & 2) !== 0;
  const nS = (mask4 & 4) !== 0;
  const nW = (mask4 & 8) !== 0;
  const dNW = (diag4 & 1) !== 0;
  const dNE = (diag4 & 2) !== 0;
  const dSE = (diag4 & 4) !== 0;
  const dSW = (diag4 & 8) !== 0;

  const canvas = document.createElement('canvas');
  canvas.width = ROAD_CANVAS_SIZE;
  canvas.height = ROAD_CANVAS_SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const pad = ROAD_TILE_BLEED;
  const S = TILE_SIZE;

  // 1) Soft outer ground-blend halo spilling slightly over grass/moss/snow
  ctx.save();
  ctx.fillStyle = pal.halo;
  traceOrganicRoadShape(ctx, pad, S, nN, nE, nS, nW, -1.6, variant);
  ctx.fill();
  ctx.restore();

  // 2) Soft organic outer dirt bevel lip
  ctx.save();
  ctx.fillStyle = pal.rim;
  ctx.globalAlpha = 0.78;
  traceOrganicRoadShape(ctx, pad, S, nN, nE, nS, nW, 0.2, variant);
  ctx.fill();
  ctx.restore();

  // 3) Solid warm packed-earth core
  ctx.save();
  ctx.fillStyle = pal.base;
  traceOrganicRoadShape(ctx, pad, S, nN, nE, nS, nW, 2.0, variant);
  ctx.fill();

  // Clip surface details cleanly inside the organic road core (no ugly overhang specks)
  traceOrganicRoadShape(ctx, pad, S, nN, nE, nS, nW, 2.0, variant);
  ctx.clip();

  // Soft directional worn crown & gentle dual wheel/foot tracks (NEVER sharp ladder lines!)
  const hasEW = nE || nW;
  const hasNS = nN || nS;
  ctx.fillStyle = pal.crown;
  ctx.globalAlpha = 0.34;
  if (hasEW && !hasNS) {
    ctx.beginPath();
    ctx.ellipse(pad + S * 0.5, pad + S * 0.5, S * 0.62, S * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Subtle worn dual ruts running ALONG the road
    ctx.fillStyle = pal.track;
    ctx.globalAlpha = 0.2;
    ctx.fillRect(pad - 2, pad + 8.5, S + 4, 2.6);
    ctx.fillRect(pad - 2, pad + 20.5, S + 4, 2.6);
  } else if (hasNS && !hasEW) {
    ctx.beginPath();
    ctx.ellipse(pad + S * 0.5, pad + S * 0.5, S * 0.26, S * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.track;
    ctx.globalAlpha = 0.2;
    ctx.fillRect(pad + 8.5, pad - 2, 2.6, S + 4);
    ctx.fillRect(pad + 20.5, pad - 2, 2.6, S + 4);
  } else {
    // Organic worn crossroads / curve patch
    const ox = pad + S * 0.5 + (seeded01(variant + 3, 5) - 0.5) * 4;
    const oy = pad + S * 0.5 + (seeded01(variant + 3, 6) - 0.5) * 4;
    ctx.beginPath();
    ctx.ellipse(ox, oy, S * 0.38, S * 0.34, (seeded01(variant, 7) - 0.5) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft soil mottling patches (breaks up flat solid color like Stardew paths)
  for (let m = 0; m < 3; m++) {
    const mx = pad + 5 + seeded01(variant * 13 + m, 41) * (S - 10);
    const my = pad + 5 + seeded01(variant * 13 + m, 43) * (S - 10);
    const mrX = 3.6 + seeded01(variant * 13 + m, 47) * 3.4;
    const mrY = 2.4 + seeded01(variant * 13 + m, 53) * 2.2;
    ctx.fillStyle = m % 2 === 0 ? pal.crown : pal.track;
    ctx.globalAlpha = 0.2;
    ctx.beginPath();
    ctx.ellipse(mx, my, mrX, mrY, seeded01(variant, 59 + m) * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine soil grain / crystal dust / fallen leaf flecks
  const flecks = pal.fleckColors ?? [pal.crown, pal.track];
  const fleckCount = pal.crystalDust ? 7 : 6;
  for (let f = 0; f < fleckCount; f++) {
    const fx = pad + 4 + seeded01(variant * 19 + f, 61) * (S - 8);
    const fy = pad + 4 + seeded01(variant * 19 + f, 67) * (S - 8);
    const fc = flecks[f % flecks.length];
    ctx.fillStyle = fc;
    ctx.globalAlpha = pal.crystalDust ? 0.65 : pal.leafFlecks ? 0.56 : 0.44;
    if (pal.crystalDust && f % 3 === 0) {
      // Tiny soft diamond sparkle of crystal dust
      ctx.beginPath();
      ctx.moveTo(fx, fy - 1.7);
      ctx.lineTo(fx + 1.3, fy);
      ctx.lineTo(fx, fy + 1.7);
      ctx.lineTo(fx - 1.3, fy);
      ctx.closePath();
      ctx.fill();
    } else if (pal.leafFlecks && f % 2 === 0) {
      ctx.beginPath();
      ctx.ellipse(fx, fy, 1.9, 1.0, seeded01(variant + f, 71) * 3.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(fx, fy, 0.85 + seeded01(variant + f, 73) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Small natural rounded pebbles OR staggered Pelican Town cobblestone flagstones for 'stone'
  if (theme === 'stone') {
    const rowH = 8;
    for (let r = 0; r < 4; r++) {
      const py = pad + r * rowH;
      const off = (r % 2) * 5;
      for (let col = -1; col < 4; col++) {
        const px = pad + col * 10 + off;
        const j = (seeded01(variant * 31 + r * 7 + col, 107) - 0.5) * 1.4;
        const sw = 8.4 + seeded01(variant * 31 + r * 7 + col, 109) * 0.9;
        const sh = rowH - 1.6;
        // Mortar shadow border
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = pal.rim;
        ctx.fillRect(Math.round(px + j), Math.round(py + 0.6), Math.round(sw), Math.round(sh));
        // Warm stone face
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = (r + col + variant) % 3 === 0 ? pal.crown : pal.base;
        ctx.fillRect(Math.round(px + j + 0.6), Math.round(py + 1), Math.round(sw - 1.2), Math.round(sh - 1.2));
        // Sunlit top bevel highlight
        ctx.globalAlpha = 0.58;
        ctx.fillStyle = pal.pebbleHi;
        ctx.fillRect(Math.round(px + j + 1.2), Math.round(py + 1.4), Math.round(sw - 2.8), 1.4);
      }
    }
  } else {
    const pebbleCount = 2 + (variant % 2);
    for (let p = 0; p < pebbleCount; p++) {
      const px = pad + 6 + seeded01(variant * 29 + p, 83) * (S - 12);
      const py = pad + 6 + seeded01(variant * 29 + p, 89) * (S - 12);
      const rx = 1.6 + seeded01(variant * 29 + p, 97) * 1.1;
      const ry = 1.1 + seeded01(variant * 29 + p, 101) * 0.7;
      const rot = seeded01(variant * 29 + p, 103) * 1.8 - 0.9;

      // Tiny soft pebble shadow
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = '#2d2218';
      ctx.beginPath();
      ctx.ellipse(px + 0.5, py + 0.7, rx + 0.2, ry + 0.15, rot, 0, Math.PI * 2);
      ctx.fill();

      // Rounded pebble body
      ctx.globalAlpha = 0.76;
      ctx.fillStyle = p % 2 === 0 ? pal.pebbleA : pal.pebbleB;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();

      // Subtle sunlit top-left pebble highlight
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = pal.pebbleHi;
      ctx.beginPath();
      ctx.ellipse(px - rx * 0.28, py - ry * 0.28, rx * 0.42, ry * 0.36, rot, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 4) Soft rounded inner concave bends where perpendicular roads meet around a grass corner
  if (nN && nW && !dNW) drawConcaveCornerNotch(ctx, pad, pad, 1, 1, pal);
  if (nN && nE && !dNE) drawConcaveCornerNotch(ctx, pad + S, pad, -1, 1, pal);
  if (nS && nE && !dSE) drawConcaveCornerNotch(ctx, pad + S, pad + S, -1, -1, pal);
  if (nS && nW && !dSW) drawConcaveCornerNotch(ctx, pad, pad + S, 1, -1, pal);

  // 5) Organic edge tufts (snow drift rims in winter, mossy wisps in forest/swamp, leaf flecks in autumn)
  drawEdgeTufts(ctx, pad, S, nN, nE, nS, nW, pal, variant);

  return canvas;
}

/**
 * Bounded offscreen cache for natural Stardew-style road autotiles.
 * Zero startup cost; caches tiles lazily on demand (capped at ~2 MB VRAM on entry-level phones).
 */
export class RoadTileCache {
  private cache = new Map<string, HTMLCanvasElement>();

  public clear(): void {
    this.cache.clear();
  }

  public get(
    theme: RoadThemeId,
    mask4: number,
    diag4: number,
    variant: number
  ): HTMLCanvasElement {
    const v = variant & 3;
    const key = `${theme}|${mask4}|${diag4}|${v}`;
    const hit = this.cache.get(key);
    if (hit) return hit;

    const canvas = bakeRoadTile(theme, mask4, diag4, v);
    if (this.cache.size >= MAX_ROAD_CACHE_ENTRIES) {
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) this.cache.delete(oldest);
    }
    this.cache.set(key, canvas);
    return canvas;
  }
}
