import { TILE_SIZE } from './constants';
import type { CapitalShopPlot, CapitalShopStaff, RivalMerchant } from './capitalEconomy';
import { getCachedImperialLayout, type ImperialStructure } from './empire';
import type { ImperialDistrict, ImperialLocation, ImperialPatrolUnit, RegionalCaravan } from './types';
import { drawUnifiedVillagerSprite, type UnifiedVillagerDrawParams } from './worldPopulation';

const _patrolDrawScratch: UnifiedVillagerDrawParams = {
  role: 'guard',
  isChild: false,
  isElder: false,
  skinColor: '#e8c49e',
  hairColor: '#3a2b20',
  tunicColor: '#2c5a99',
  pantsColor: '#28364a',
  accentColor: '#dce6f2',
  badgeColor: '#f0c858',
  facing: 'down',
  moving: false,
  animTime: 0,
  phaseOffset: 0,
  roleOverlay: 'imperial_guard',
  overlayAccent: '#3b82d6',
};

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawStoneBlocks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  mortar: string,
  hi: string
): void {
  px(ctx, x, y, w, h, base);
  for (let row = 0; row * 8 < h - 2; row++) {
    const ry = y + row * 8;
    px(ctx, x, ry + 7, w, 1, mortar);
    const off = (row % 2) * 8;
    for (let cx = x + off; cx < x + w - 2; cx += 16) {
      px(ctx, cx, ry, 1, Math.min(8, y + h - ry), mortar);
      if (cx + 2 < x + w - 2 && ry + 1 < y + h - 2) {
        px(ctx, cx + 2, ry + 1, Math.min(6, x + w - cx - 3), 1, hi);
      }
    }
  }
}

function drawPitchedRoof(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  dark: string,
  mid: string,
  light: string,
  trim: string
): void {
  // Staggered ceramic/slate shingle courses with ridge beam & overhanging eaves
  const rowH = 4;
  const steps = Math.max(4, Math.floor(h / rowH));
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const inset = Math.round((1 - t) * Math.min(18, w * 0.22));
    const sy = y + i * rowH;
    const sh = i === steps - 1 ? h - i * rowH : rowH;
    const rx = Math.round(x + inset);
    const rw = Math.round(w - inset * 2);
    const col = i === 0 ? trim : i % 2 === 0 ? mid : light;
    px(ctx, rx, sy, rw, sh, dark);
    px(ctx, rx + 1, sy, rw - 2, Math.max(1, sh - 1), col);
    // Staggered vertical tile seam notches + sunlit shingle caps
    if (i > 0 && rw > 12) {
      const off = (i % 2) * 4;
      for (let tx = rx + 4 + off; tx < rx + rw - 4; tx += 8) {
        px(ctx, tx, sy, 1, Math.max(1, sh - 1), dark);
        if (((tx + i) & 3) === 0) {
          px(ctx, tx + 2, sy, 3, 1, '#fff3cf');
        }
      }
    }
  }
  // Right-side slope depth shade (subtle warm cel shading)
  ctx.fillStyle = 'rgba(20,12,10,0.16)';
  ctx.fillRect(Math.round(x + w * 0.56), Math.round(y + 4), Math.round(w * 0.42), Math.round(h - 7));
  // Eave shadow line & warm trim
  px(ctx, x, y + h - 3, w, 3, dark);
  px(ctx, x + 2, y + h - 4, w - 4, 2, trim);
}

function drawIvyVines(
  ctx: CanvasRenderingContext2D,
  x: number,
  topY: number,
  botY: number
): void {
  for (let vy = botY; vy >= topY; vy -= 5) {
    const ox = ((vy / 5) | 0) % 2 === 0 ? 0 : 2;
    px(ctx, x + ox, vy, 4, 4, '#2f5e34');
    px(ctx, x + ox + 1, vy, 2, 2, '#62a357');
  }
}

function drawFlowerBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  flowerA = '#f26a7e',
  flowerB = '#ffd659'
): void {
  px(ctx, x - 1, y, w + 2, 4, '#3b2416');
  px(ctx, x, y + 1, w, 2, '#7d4e2a');
  px(ctx, x, y - 2, w, 3, '#3c7a3d');
  px(ctx, x + 1, y - 2, w - 2, 2, '#62a658');
  if (w >= 8) {
    px(ctx, x + 1, y - 2, 2, 2, flowerA);
    px(ctx, x + w - 4, y - 2, 2, 2, flowerB);
  }
}

function drawWallLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  lit: boolean
): void {
  px(ctx, x, y, 3, 1, '#2b241f');
  px(ctx, x + 1, y + 1, 4, 5, '#2b241f');
  px(ctx, x + 2, y + 2, 2, 3, lit ? '#ffdf78' : '#7a8a99');
  if (lit) px(ctx, x + 2, y + 2, 1, 2, '#fffbe0');
}

function drawBanner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  emblem: string,
  animTime: number
): void {
  const sway = Math.round(Math.sin(animTime * 4 + x * 0.1) * 1.2);
  px(ctx, x, y, 2, 16, '#594225');
  px(ctx, x - 1, y - 1, 4, 2, '#f0c858');
  px(ctx, x + 2, y + 1, 10 + sway, 6, color);
  px(ctx, x + 5 + (sway > 0 ? 1 : 0), y + 3, 3, 2, emblem);
}

function drawWindow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  lit: boolean,
  barred = false,
  shutterColor?: string
): void {
  if (shutterColor && !barred) {
    px(ctx, x - 3, y, 2, h, shutterColor);
    px(ctx, x + w + 1, y, 2, h, shutterColor);
  }
  px(ctx, x - 1, y - 1, w + 2, h + 2, '#241b16');
  px(ctx, x, y, w, h, lit ? '#ffdf78' : '#3a4f66');
  if (lit) {
    px(ctx, x + 1, y + 1, Math.max(1, w - 3), Math.max(1, Math.floor(h * 0.45)), '#fff7cf');
  } else {
    px(ctx, x + 1, y + 1, Math.max(1, w - 3), 2, '#6c91b5');
  }
  // Subtle wood mullion cross
  if (!barred && w >= 8 && h >= 8) {
    px(ctx, x + Math.floor(w / 2), y, 1, h, '#4f331d');
    px(ctx, x, y + Math.floor(h / 2), w, 1, '#4f331d');
  }
  if (barred) {
    for (let bx = x + 2; bx < x + w - 1; bx += 3) {
      px(ctx, bx, y, 1, h, '#1b1d22');
    }
    px(ctx, x, y + Math.floor(h / 2), w, 1, '#1b1d22');
  }
}

function drawLabel(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color = '#fff0c2'): void {
  ctx.font = 'bold 6px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#140f0a';
  ctx.fillText(text, Math.round(x) + 1, Math.round(y) + 1);
  ctx.fillStyle = color;
  ctx.fillText(text, Math.round(x), Math.round(y));
}

/**
 * Draws ground-level paved accents (royal carpet, harbor basin planks, market cobblestone trim)
 * underneath Y-sorted buildings, player, NPCs, patrols, and caravans.
 */
export function drawImperialGroundDetails(
  ctx: CanvasRenderingContext2D,
  loc: ImperialLocation,
  animTime: number
): void {
  const cx = Math.floor((loc.mapTx + 0.5) * TILE_SIZE);
  const cy = Math.floor((loc.mapTy + 0.5) * TILE_SIZE);

  if (loc.kind === 'capital') {
    // Grand Royal crimson runner carpet from Palace down to the Central Fountain Plaza
    const carpetX = cx - 18;
    const carpetTop = cy - 9.2 * TILE_SIZE;
    const carpetH = 10.6 * TILE_SIZE;
    px(ctx, carpetX - 2, carpetTop, 40, carpetH, '#e3be58');
    px(ctx, carpetX, carpetTop, 36, carpetH, '#8c1f24');
    px(ctx, carpetX + 2, carpetTop + 2, 32, carpetH - 4, '#ab272d');
    for (let gy = carpetTop + 14; gy < carpetTop + carpetH - 10; gy += 26) {
      px(ctx, carpetX + 14, gy, 8, 4, '#f0c858');
    }

    // Wide East-West stone boulevard border trim connecting West & East Gates
    px(ctx, cx - 512, cy - 16, 1024, 2, '#b8a98e');
    px(ctx, cx - 512, cy + 48, 1024, 2, '#b8a98e');

    // Cozy cobblestone walkways connecting shops, rival stalls, and the Central Plaza (no giant orange overlay!)
    px(ctx, cx - 448, cy - 42, 344, 18, '#c2b49a');
    px(ctx, cx - 448, cy - 42, 344, 2, '#9e9078');
    px(ctx, cx - 448, cy - 24, 344, 2, '#9e9078');
    px(ctx, cx - 448, cy + 104, 344, 18, '#c2b49a');
    px(ctx, cx - 448, cy + 104, 344, 2, '#9e9078');
    px(ctx, cx - 448, cy + 122, 344, 2, '#9e9078');
    // Subtle decorative stone step pads in front of main market lanes
    for (let sx = cx - 424; sx <= cx - 128; sx += 34) {
      px(ctx, sx, cy - 38, 14, 10, '#d6cab2');
      px(ctx, sx + 8, cy + 108, 14, 10, '#d6cab2');
    }

    // Lush corner flower planters framing the central Imperial Square
    for (const [fx, fy, colA, colB] of [
      [cx - 86, cy - 14, '#f26a7e', '#ffd659'],
      [cx + 68, cy - 14, '#8ecae6', '#ffd659'],
      [cx - 86, cy + 72, '#ffd659', '#f26a7e'],
      [cx + 68, cy + 72, '#f26a7e', '#b5e48c'],
    ] as [number, number, string, string][]) {
      px(ctx, fx, fy, 18, 12, '#6b533b');
      px(ctx, fx + 2, fy + 2, 14, 8, '#3f7d3a');
      px(ctx, fx + 4, fy + 3, 3, 3, colA);
      px(ctx, fx + 11, fy + 5, 3, 3, colB);
    }

    // Residential District walkway trim (south-west houses)
    px(ctx, cx - 462, cy + 274, 272, 2, '#9c8b70');
    px(ctx, cx - 462, cy + 350, 272, 2, '#9c8b70');

    // Subtle inlaid compass border around central Imperial Square
    px(ctx, cx - 64, cy - 12, 128, 4, '#cbbda0');
    px(ctx, cx - 64, cy + 84, 128, 4, '#cbbda0');
    px(ctx, cx - 64, cy - 12, 4, 100, '#cbbda0');
    px(ctx, cx + 60, cy - 12, 4, 100, '#cbbda0');

    // Gentle harbor water shimmer on the south-west river basin
    const ripple = Math.round(Math.sin(animTime * 2.5) * 3);
    px(ctx, cx - 368, cy + 378, 224, 82, '#2d6c91');
    px(ctx, cx - 350 + ripple, cy + 402, 34, 3, '#5ea8d4');
    px(ctx, cx - 252 - ripple, cy + 426, 40, 3, '#5ea8d4');
    px(ctx, cx - 310 + ripple, cy + 444, 26, 2, '#8ed1f5');

    // Prison walled perimeter accent (isolated south-east keep)
    px(ctx, cx + 240, cy + 264, 196, 2, '#696259');
    px(ctx, cx + 240, cy + 264, 2, 118, '#696259');
    return;
  }

  // Regional town central road runner & trim
  px(ctx, cx - 14, cy - 52, 28, 180, '#b5a68a');
  px(ctx, cx - 10, cy - 50, 20, 176, '#cfc1a6');

  if (loc.kind === 'coastal_port') {
    const ripple = Math.round(Math.sin(animTime * 2.4) * 2);
    px(ctx, cx + 32, cy + 56, 128, 86, '#2a6a91');
    px(ctx, cx + 48 + ripple, cy + 82, 26, 3, '#64b2de');
    px(ctx, cx + 96 - ripple, cy + 114, 28, 3, '#64b2de');
  }
}

interface CachedImpSprite {
  canvas: HTMLCanvasElement;
  originX: number;
  originY: number;
}

const MAX_IMP_STATIC_CACHE = 96;
const _impStaticCache = new Map<string, CachedImpSprite>();
const CACHEABLE_IMP_KINDS = new Set<string>([
  'wall_h',
  'wall_v',
  'government_hall',
  'courthouse',
  'noble_mansion',
  'barracks',
  'prison',
  'house_common',
  'house_port',
  'house_mountain',
  'house_desert',
  'house_swamp',
  'warehouse',
  'sanctuary',
  'banner_lamp',
  'gazebo',
  'moss_well',
  'lantern_arch',
  'trade_board',
  'bench_barrels',
]);

function getImpCacheBounds(st: ImperialStructure): { hw: number; top: number; bot: number } {
  if (st.kind === 'wall_h') return { hw: 20, top: 38, bot: 10 };
  if (st.kind === 'wall_v') return { hw: 16, top: st.h + 8, bot: 8 };
  if (st.kind === 'banner_lamp') return { hw: 14, top: 44, bot: 8 };
  if (st.kind === 'gazebo') return { hw: 44, top: 76, bot: 18 };
  if (st.kind === 'moss_well') return { hw: 26, top: 54, bot: 14 };
  if (st.kind === 'lantern_arch') return { hw: 48, top: 68, bot: 12 };
  if (st.kind === 'trade_board') return { hw: 30, top: 54, bot: 14 };
  if (st.kind === 'bench_barrels') return { hw: 28, top: 32, bot: 12 };
  if (st.kind === 'sanctuary') return { hw: Math.ceil(st.w * 0.5) + 12, top: 96, bot: 16 };
  const hw = Math.ceil(st.w * 0.5) + 14;
  return { hw, top: 94, bot: 20 };
}

/**
 * Draws a single opaque pixel-art Imperial building or structure anchored at (worldX, footY).
 * Heavy static building types are pre-baked into bounded offscreen canvases for low-end FPS.
 */
export function drawImperialStructure(
  ctx: CanvasRenderingContext2D,
  st: ImperialStructure,
  worldX: number,
  footY: number,
  animTime: number,
  isNight: boolean,
  shopPlot?: CapitalShopPlot,
  rivalMerchant?: RivalMerchant,
  skipStaffIds?: ReadonlySet<string>
): void {
  const x = Math.floor(worldX);
  const y = Math.floor(footY);
  const lit = isNight;

  if (CACHEABLE_IMP_KINDS.has(st.kind) && typeof document !== 'undefined') {
    const key = `${st.kind}|${st.variant ?? 0}|${st.w}|${st.h}|${lit ? 1 : 0}|${st.label ?? ''}`;
    let entry = _impStaticCache.get(key);
    if (!entry) {
      const b = getImpCacheBounds(st);
      const cw = b.hw * 2;
      const ch = b.top + b.bot;
      const c = document.createElement('canvas');
      c.width = cw;
      c.height = ch;
      const cctx = c.getContext('2d')!;
      cctx.imageSmoothingEnabled = false;
      drawImperialStructureRaw(cctx, st, b.hw, b.top, 0, isNight, undefined, undefined, undefined);
      entry = { canvas: c, originX: b.hw, originY: b.top };
      if (_impStaticCache.size >= MAX_IMP_STATIC_CACHE) {
        const oldest = _impStaticCache.keys().next().value;
        if (oldest !== undefined) _impStaticCache.delete(oldest);
      }
      _impStaticCache.set(key, entry);
    }
    ctx.drawImage(entry.canvas, x - entry.originX, y - entry.originY);
    return;
  }

  // Bake/cache player owned shop facades (Lv.0..3) offscreen with camera-independent key for low-end FPS
  if (st.kind === 'shop_plot' && shopPlot?.owned && typeof document !== 'undefined') {
    const facadeLv = Math.min(3, Math.max(0, Math.floor(shopPlot.facadeLevel ?? 0)));
    const isShopOpen = shopPlot.isOpen ?? (shopPlot.staff?.length ?? 0) > 0;
    const stockTier = shopPlot.stock >= 10 ? 2 : shopPlot.stock > 0 ? 1 : 0;
    const preserved = (shopPlot.preservedDaysLeft ?? 0) > 0 ? 1 : 0;
    const key = `shop_facade|${st.w}|${st.h}|${shopPlot.commodity}|${facadeLv}|${lit ? 1 : 0}|${isShopOpen ? 1 : 0}|${stockTier}|${preserved}|${shopPlot.name}`;
    let entry = _impStaticCache.get(key);
    if (!entry) {
      const hw = Math.ceil(st.w * 0.5) + 18;
      const top = 84;
      const bot = 22;
      const c = document.createElement('canvas');
      c.width = hw * 2;
      c.height = top + bot;
      const cctx = c.getContext('2d')!;
      cctx.imageSmoothingEnabled = false;
      drawImperialStructureRaw(cctx, st, hw, top, 0, isNight, shopPlot, undefined, skipStaffIds, true);
      entry = { canvas: c, originX: hw, originY: top };
      if (_impStaticCache.size >= MAX_IMP_STATIC_CACHE) {
        const oldest = _impStaticCache.keys().next().value;
        if (oldest !== undefined) _impStaticCache.delete(oldest);
      }
      _impStaticCache.set(key, entry);
    }
    ctx.drawImage(entry.canvas, x - entry.originX, y - entry.originY);
    const staffList = (shopPlot.staff ?? []).filter(
      (s) => s.source !== 'villager' || !skipStaffIds?.has(s.entityId)
    );
    if (staffList.length > 0) drawShopStaffSprite(ctx, staffList[0], x - 18, y + 6, animTime);
    if (staffList.length > 1) drawShopStaffSprite(ctx, staffList[1], x + 19, y + 6, animTime + 1.3);
    return;
  }

  drawImperialStructureRaw(ctx, st, x, y, animTime, isNight, shopPlot, rivalMerchant, skipStaffIds);
}

function drawImperialStructureRaw(
  ctx: CanvasRenderingContext2D,
  st: ImperialStructure,
  x: number,
  y: number,
  animTime: number,
  isNight: boolean,
  shopPlot?: CapitalShopPlot,
  rivalMerchant?: RivalMerchant,
  skipStaffIds?: ReadonlySet<string>,
  skipDynamicStaff = false
): void {
  const lit = isNight;

  switch (st.kind) {
    case 'wall_h': {
      // Opaque stone curtain wall with battlements
      px(ctx, x - 16, y - 4, 32, 6, 'rgba(12,10,8,0.28)');
      px(ctx, x - 16, y - 28, 32, 28, '#2b2621');
      drawStoneBlocks(ctx, x - 16, y - 24, 32, 23, '#969084', '#5c574d', '#bab3a6');
      px(ctx, x - 16, y - 29, 32, 5, '#6b655a');
      // Crenellations
      px(ctx, x - 15, y - 33, 8, 6, '#b0a99b');
      px(ctx, x + 1, y - 33, 8, 6, '#b0a99b');
      px(ctx, x - 15, y - 33, 8, 2, '#d4cdc0');
      px(ctx, x + 1, y - 33, 8, 2, '#d4cdc0');
      break;
    }
    case 'wall_v': {
      px(ctx, x - 11, y - st.h, 22, st.h + 2, '#2b2621');
      drawStoneBlocks(ctx, x - 9, y - st.h + 2, 18, st.h - 2, '#8c867a', '#575248', '#b3aca0');
      px(ctx, x - 10, y - st.h, 20, 4, '#c2bbb0');
      px(ctx, x - 9, y - st.h + 6, 4, 12, '#696359');
      break;
    }
    case 'watchtower': {
      const hw = Math.round(st.w * 0.5);
      const th = st.h;
      px(ctx, x - hw - 2, y - 6, st.w + 4, 10, 'rgba(12,10,8,0.34)');
      // Base stone shaft
      px(ctx, x - hw, y - th + 12, st.w, th - 12, '#241d18');
      drawStoneBlocks(ctx, x - hw + 2, y - th + 14, st.w - 4, th - 16, '#968f83', '#5c564c', '#c2bab0');
      // Reinforced upper turret rim
      px(ctx, x - hw - 4, y - th + 6, st.w + 8, 12, '#3d352d');
      px(ctx, x - hw - 2, y - th + 8, st.w + 4, 8, '#aba395');
      // Battlements
      for (let bx = -hw - 3; bx < hw + 2; bx += 11) {
        px(ctx, x + bx, y - th, 7, 7, '#c7bfb2');
        px(ctx, x + bx, y - th, 7, 2, '#e3ddd3');
      }
      // Steep royal crimson roof spire
      px(ctx, x - hw + 3, y - th - 12, st.w - 6, 12, '#6e1d20');
      px(ctx, x - hw + 6, y - th - 18, st.w - 12, 8, '#9e292d');
      px(ctx, x - 3, y - th - 25, 6, 8, '#e6be58');
      // Narrow arrow slit + door
      px(ctx, x - 2, y - th + 28, 4, 11, '#1e1a18');
      px(ctx, x - 6, y - 14, 12, 13, '#4f331f');
      px(ctx, x - 4, y - 12, 8, 11, '#6e492c');
      // Banner
      drawBanner(ctx, x + hw - 2, y - th - 6, '#b82522', '#f5d15c', animTime);
      break;
    }
    case 'gate_south': {
      // Grand overhead archway spanning open walkable road
      const gw = st.w;
      const ghw = Math.floor(gw * 0.5);
      const gh = 26;
      const gy = y - st.h + 18;
      // Overhead stone bridge arch
      px(ctx, x - ghw, gy - 4, gw, gh + 4, '#241c16');
      drawStoneBlocks(ctx, x - ghw + 2, gy, gw - 4, gh - 2, '#aba496', '#5c554b', '#d1cabd');
      // Battlements on top of gatehouse
      for (let bx = -ghw + 4; bx < ghw - 8; bx += 14) {
        px(ctx, x + bx, gy - 10, 9, 8, '#cfc7ba');
        px(ctx, x + bx, gy - 10, 9, 2, '#ece6dc');
      }
      // Raised iron portcullis tips peeking cleanly under arch
      px(ctx, x - 34, gy + gh - 3, 68, 4, '#363b42');
      for (let pxX = x - 30; pxX <= x + 28; pxX += 8) {
        px(ctx, pxX, gy + gh, 2, 5, '#1d2026');
      }
      // Imperial crest shield & gold trim
      px(ctx, x - 9, gy + 5, 18, 15, '#3b2416');
      px(ctx, x - 7, gy + 6, 14, 12, '#a82226');
      px(ctx, x - 4, gy + 9, 8, 6, '#f5d15c');
      // Torch sconces on archway
      const fl = Math.round(Math.sin(animTime * 9) * 1);
      px(ctx, x - 38, gy + 12, 4, 6, '#ff8d24');
      px(ctx, x - 37, gy + 10 + fl, 2, 4, '#fff2a1');
      px(ctx, x + 34, gy + 12, 4, 6, '#ff8d24');
      px(ctx, x + 35, gy + 10 - fl, 2, 4, '#fff2a1');
      if (st.label) drawLabel(ctx, st.label, x, gy - 15, '#ffe59c');
      break;
    }
    case 'gate_side': {
      // Overhead stone side arch spanning walkable East/West boulevard
      px(ctx, x - 12, y - 62, 24, 20, '#241c16');
      drawStoneBlocks(ctx, x - 10, y - 60, 20, 16, '#a69f92', '#5c554b', '#cfc8bc');
      px(ctx, x - 10, y - 66, 20, 6, '#c7bfb2');
      drawBanner(ctx, x - 1, y - 78, '#b82522', '#f5d15c', animTime);
      break;
    }
    case 'palace': {
      const w = st.w;
      const hw = w / 2;
      // Ground shadow
      px(ctx, x - hw - 4, y - 8, w + 8, 14, 'rgba(12,10,8,0.36)');
      // Wide marble grand steps
      px(ctx, x - 44, y - 6, 88, 10, '#6e685e');
      px(ctx, x - 40, y - 4, 80, 4, '#d9d2c5');
      px(ctx, x - 34, y, 68, 4, '#ebe5d8');
      px(ctx, x - 16, y - 4, 32, 9, '#9e2328');

      // Main limestone palace body
      px(ctx, x - hw, y - 66, w, 62, '#241c16');
      drawStoneBlocks(ctx, x - hw + 2, y - 64, w - 4, 58, '#dfd8c8', '#a39986', '#f2ede1');

      // Wing roofs (crimson + gold trim)
      drawPitchedRoof(ctx, x - hw - 4, y - 92, w + 8, 28, '#541418', '#9c2228', '#c43238', '#e6be58');

      // Grand central gilded throne dome & upper keep
      px(ctx, x - 38, y - 106, 76, 42, '#241c16');
      drawStoneBlocks(ctx, x - 36, y - 104, 72, 38, '#ebe5d8', '#b0a695', '#fcfaf2');
      px(ctx, x - 32, y - 122, 64, 20, '#8c6a1f');
      px(ctx, x - 28, y - 128, 56, 22, '#d4a33d');
      px(ctx, x - 20, y - 134, 40, 14, '#f0cb63');
      px(ctx, x - 8, y - 140, 16, 8, '#fff2ad');
      // Crown spire & banner
      px(ctx, x - 2, y - 152, 4, 14, '#e6be58');
      drawBanner(ctx, x, y - 154, '#b82226', '#ffe57f', animTime);

      // Twin ornate side turrets
      for (const tx of [x - hw + 6, x + hw - 26]) {
        px(ctx, tx, y - 108, 20, 44, '#362e26');
        drawStoneBlocks(ctx, tx + 2, y - 106, 16, 40, '#e3dcd0', '#9e9482', '#f7f2e8');
        px(ctx, tx - 3, y - 120, 26, 14, '#7d1b20');
        px(ctx, tx + 2, y - 128, 16, 10, '#c43238');
        px(ctx, tx + 8, y - 135, 4, 8, '#f0c858');
        drawWindow(ctx, tx + 6, y - 92, 8, 11, lit);
      }

      // Grand arched golden double-door
      px(ctx, x - 18, y - 42, 36, 38, '#4a3519');
      px(ctx, x - 14, y - 38, 28, 34, '#6e4522');
      px(ctx, x - 14, y - 38, 13, 34, '#8c572b');
      px(ctx, x + 1, y - 38, 13, 34, '#825027');
      px(ctx, x - 16, y - 40, 32, 4, '#f0c858');
      px(ctx, x - 4, y - 22, 3, 3, '#ffe57f');
      px(ctx, x + 2, y - 22, 3, 3, '#ffe57f');

      // Decorative columns & glowing stained-glass windows
      for (const colX of [x - 56, x - 34, x + 26, x + 48]) {
        px(ctx, colX, y - 62, 8, 56, '#f2ede1');
        px(ctx, colX + 6, y - 62, 2, 56, '#b8ae9c');
        px(ctx, colX - 1, y - 64, 10, 4, '#e6be58');
      }
      drawWindow(ctx, x - 48, y - 50, 10, 18, true);
      drawWindow(ctx, x + 38, y - 50, 10, 18, true);
      drawWindow(ctx, x - 68, y - 48, 9, 14, lit);
      drawWindow(ctx, x + 59, y - 48, 9, 14, lit);
      drawWindow(ctx, x - 14, y - 92, 10, 15, true);
      drawWindow(ctx, x + 4, y - 92, 10, 15, true);

      if (st.label) drawLabel(ctx, st.label, x, y + 12, '#ffe89c');
      break;
    }
    case 'government_hall': {
      const w = st.w;
      const hw = w / 2;
      px(ctx, x - hw - 3, y - 6, w + 6, 11, 'rgba(12,10,8,0.34)');
      px(ctx, x - hw, y - 50, w, 46, '#241c16');
      drawStoneBlocks(ctx, x - hw + 2, y - 48, w - 4, 42, '#d8cfb8', '#998f7a', '#eee8d8');
      drawPitchedRoof(ctx, x - hw - 4, y - 78, w + 8, 30, '#362d24', '#7a633e', '#9c8254', '#e6be58');
      // Civic emblem pediment
      px(ctx, x - 14, y - 70, 28, 12, '#e6be58');
      px(ctx, x - 10, y - 67, 20, 6, '#365470');
      // Columns & wide wooden door
      for (const cx of [-38, -20, 14, 32]) {
        px(ctx, x + cx, y - 46, 6, 42, '#eee8d8');
      }
      px(ctx, x - 12, y - 30, 24, 26, '#4f331d');
      px(ctx, x - 10, y - 28, 20, 24, '#7d502a');
      drawWindow(ctx, x - 48, y - 36, 8, 12, lit);
      drawWindow(ctx, x + 40, y - 36, 8, 12, lit);
      if (st.label) drawLabel(ctx, st.label, x, y + 10);
      break;
    }
    case 'courthouse': {
      const w = st.w;
      const hw = w / 2;
      px(ctx, x - hw - 3, y - 6, w + 6, 11, 'rgba(12,10,8,0.34)');
      // Marble steps
      px(ctx, x - 42, y - 4, 84, 7, '#a8a296');
      px(ctx, x - 38, y - 2, 76, 3, '#ebe6dc');
      px(ctx, x - hw, y - 52, w, 48, '#262321');
      drawStoneBlocks(ctx, x - hw + 2, y - 50, w - 4, 44, '#e3ded4', '#a39c90', '#f5f2eb');
      // Slate-blue stately roof with gold ridge
      drawPitchedRoof(ctx, x - hw - 4, y - 82, w + 8, 32, '#1f2b38', '#334d66', '#4a6b8a', '#e6be58');
      // Scales of justice crest on pediment
      px(ctx, x - 12, y - 72, 24, 12, '#e6be58');
      px(ctx, x - 2, y - 70, 4, 8, '#3d2814');
      px(ctx, x - 8, y - 69, 16, 2, '#593c1e');
      // Grand portico pillars
      for (const cx of [-42, -24, 18, 36]) {
        px(ctx, x + cx, y - 48, 7, 44, '#f5f2eb');
        px(ctx, x + cx + 5, y - 48, 2, 44, '#b8b1a4');
      }
      px(ctx, x - 12, y - 32, 24, 28, '#3d2818');
      px(ctx, x - 10, y - 30, 20, 26, '#6e492c');
      drawWindow(ctx, x - 52, y - 38, 8, 13, lit);
      drawWindow(ctx, x + 44, y - 38, 8, 13, lit);
      if (st.label) drawLabel(ctx, st.label, x, y + 10);
      break;
    }
    case 'noble_mansion': {
      const w = st.w;
      const hw = w / 2;
      const roofMid = st.variant === 1 ? '#3d5e7a' : '#5e3b8a';
      const roofHi = st.variant === 1 ? '#5782a6' : '#8057b8';
      px(ctx, x - hw - 3, y - 6, w + 6, 10, 'rgba(12,10,8,0.34)');
      px(ctx, x - hw, y - 46, w, 42, '#241c1a');
      drawStoneBlocks(ctx, x - hw + 2, y - 44, w - 4, 38, '#ebe3d5', '#b0a695', '#fcf7ed');
      drawPitchedRoof(ctx, x - hw - 4, y - 74, w + 8, 30, '#21182b', roofMid, roofHi, '#e6be58');
      // Ornate chimney
      px(ctx, x + hw - 18, y - 82, 10, 18, '#6e655c');
      px(ctx, x + hw - 19, y - 84, 12, 3, '#a69c90');
      // Arched door + flower boxes
      px(ctx, x - 9, y - 28, 18, 24, '#3b2416');
      px(ctx, x - 7, y - 26, 14, 22, '#694124');
      px(ctx, x - 9, y - 29, 18, 3, '#e6be58');
      drawWindow(ctx, x - hw + 10, y - 34, 10, 12, true, false, '#4c345e');
      drawWindow(ctx, x + hw - 20, y - 34, 10, 12, true, false, '#4c345e');
      drawWallLantern(ctx, x + 10, y - 27, lit);
      drawIvyVines(ctx, x - hw + 3, y - 42, y - 10);
      // Small rose hedges / flower boxes
      drawFlowerBox(ctx, x - hw + 10, y - 21, 10, '#f05a7e', '#ffdb66');
      drawFlowerBox(ctx, x + hw - 20, y - 21, 10, '#ffdb66', '#f498b8');
      if (st.label) drawLabel(ctx, st.label, x, y + 10);
      break;
    }
    case 'barracks': {
      const w = st.w;
      const hw = w / 2;
      px(ctx, x - hw - 3, y - 6, w + 6, 11, 'rgba(12,10,8,0.34)');
      px(ctx, x - hw, y - 48, w, 44, '#242426');
      drawStoneBlocks(ctx, x - hw + 2, y - 46, w - 4, 40, '#787e85', '#474c52', '#a0a8b0');
      // Fortified flat battlements with crimson command awning
      px(ctx, x - hw - 2, y - 56, w + 4, 10, '#4f555c');
      for (let bx = -hw; bx < hw - 4; bx += 14) {
        px(ctx, x + bx, y - 62, 9, 8, '#8d949c');
        px(ctx, x + bx, y - 62, 9, 2, '#b8bfc7');
      }
      // Red & gold military crest banner above wide double gate
      px(ctx, x - 20, y - 52, 40, 12, '#8c1f24');
      px(ctx, x - 4, y - 49, 8, 6, '#f0c858');
      px(ctx, x - 16, y - 32, 32, 28, '#2b1e16');
      px(ctx, x - 14, y - 30, 28, 26, '#593b24');
      px(ctx, x - 1, y - 30, 2, 26, '#2b1e16');
      // Shields flanking doorway
      px(ctx, x - 34, y - 30, 10, 12, '#9e2626');
      px(ctx, x - 31, y - 27, 4, 6, '#e6be58');
      px(ctx, x + 24, y - 30, 10, 12, '#9e2626');
      px(ctx, x + 27, y - 27, 4, 6, '#e6be58');
      // Weapon rack outside
      px(ctx, x + hw - 24, y - 16, 18, 12, '#593c22');
      px(ctx, x + hw - 20, y - 22, 2, 16, '#cfd8e3');
      px(ctx, x + hw - 14, y - 22, 2, 16, '#cfd8e3');
      drawWindow(ctx, x - hw + 10, y - 36, 10, 10, lit, true);
      if (st.label) drawLabel(ctx, st.label, x, y + 10);
      break;
    }
    case 'prison': {
      const w = st.w;
      const hw = w / 2;
      px(ctx, x - hw - 3, y - 6, w + 6, 11, 'rgba(10,10,12,0.38)');
      px(ctx, x - hw, y - 50, w, 46, '#1a191f');
      drawStoneBlocks(ctx, x - hw + 2, y - 48, w - 4, 42, '#4a4a54', '#2c2c33', '#696975');
      // Heavy iron-rimmed battlements
      px(ctx, x - hw - 2, y - 56, w + 4, 8, '#32323a');
      for (let bx = -hw; bx < hw - 4; bx += 14) {
        px(ctx, x + bx, y - 63, 9, 8, '#555561');
        px(ctx, x + bx, y - 63, 9, 2, '#787887');
      }
      // Heavy iron cell door
      px(ctx, x - 14, y - 34, 28, 30, '#18181f');
      px(ctx, x - 12, y - 32, 24, 28, '#383842');
      for (let gx = x - 8; gx <= x + 8; gx += 4) {
        px(ctx, gx, y - 32, 2, 28, '#141418');
      }
      px(ctx, x - 12, y - 18, 24, 2, '#141418');
      // Iron-barred windows
      drawWindow(ctx, x - 44, y - 36, 14, 14, lit, true);
      drawWindow(ctx, x + 30, y - 36, 14, 14, lit, true);
      // Warning torch
      px(ctx, x - 20, y - 30, 4, 6, '#e86820');
      px(ctx, x - 19, y - 32, 2, 3, '#ffdf78');
      if (st.label) drawLabel(ctx, st.label, x, y + 10, '#d9d4eb');
      break;
    }
    case 'house_common':
    case 'house_port':
    case 'house_mountain':
    case 'house_desert':
    case 'house_swamp': {
      const w = st.w;
      const hw = w / 2;
      const wallCol =
        st.kind === 'house_desert'
          ? '#e0c089'
          : st.kind === 'house_mountain'
            ? '#9aa3ab'
            : st.kind === 'house_swamp'
              ? '#7a755e'
              : '#d9ccb2';
      const roofMid =
        st.kind === 'house_desert'
          ? '#c9934c'
          : st.kind === 'house_mountain'
            ? '#47596e'
            : st.kind === 'house_port'
              ? '#2e698a'
              : st.kind === 'house_swamp'
                ? '#3d593d'
                : st.variant === 1
                  ? '#45637d'
                  : st.variant === 2
                    ? '#7a5a3a'
                    : '#a84432';
      const roofLight =
        st.kind === 'house_desert'
          ? '#e3b26f'
          : st.kind === 'house_mountain'
            ? '#647991'
            : st.kind === 'house_port'
              ? '#4888ab'
              : st.kind === 'house_swamp'
                ? '#567855'
                : st.variant === 1
                  ? '#5e82a1'
                  : st.variant === 2
                    ? '#99744d'
                    : '#c95c46';
      px(ctx, x - hw - 2, y - 5, w + 4, 9, 'rgba(12,10,8,0.32)');
      px(ctx, x - hw, y - 38, w, 34, '#241b15');
      px(ctx, x - hw + 2, y - 36, w - 4, 30, wallCol);
      // Stone foundation plinth + textured timber framing
      drawStoneBlocks(ctx, x - hw + 2, y - 12, w - 4, 6, '#8d8578', '#5c554c', '#b8b0a2');
      // Timber beams
      px(ctx, x - hw + 2, y - 36, 4, 24, '#694426');
      px(ctx, x + hw - 6, y - 36, 4, 24, '#694426');
      px(ctx, x - hw + 2, y - 18, w - 4, 2, '#7d5330');
      // Eave contact shadow under roof
      px(ctx, x - hw + 2, y - 36, w - 4, 3, 'rgba(28,18,12,0.28)');
      drawPitchedRoof(ctx, x - hw - 4, y - 62, w + 8, 26, '#261a14', roofMid, roofLight, '#d9b56a');
      // Chimney
      px(ctx, x + hw - 14, y - 68, 8, 12, '#69625a');
      px(ctx, x + hw - 15, y - 70, 10, 3, '#9c9489');
      // Door, porch step, wall lantern & flower-box shuttered windows
      px(ctx, x - 9, y - 6, 18, 3, '#9e978b');
      px(ctx, x - 7, y - 22, 14, 18, '#3b2416');
      px(ctx, x - 5, y - 20, 10, 16, '#7d4e2a');
      px(ctx, x + 2, y - 12, 2, 2, '#e6be58');
      drawWallLantern(ctx, x + 7, y - 21, lit);
      const shutter = st.kind === 'house_port' ? '#2c5c75' : st.kind === 'house_swamp' ? '#3d593d' : '#57402a';
      drawWindow(ctx, x - hw + 10, y - 28, 9, 9, lit, false, shutter);
      drawWindow(ctx, x + hw - 19, y - 28, 9, 9, lit, false, shutter);
      if (st.kind === 'house_common' || st.kind === 'house_port') {
        drawFlowerBox(ctx, x - hw + 10, y - 19, 9);
        drawFlowerBox(ctx, x + hw - 19, y - 19, 9, '#f598b8', '#ffe380');
      }
      if ((st.variant ?? 0) % 2 === 0 && st.kind !== 'house_desert') {
        drawIvyVines(ctx, x - hw + 3, y - 34, y - 12);
      }
      if (st.label) drawLabel(ctx, st.label, x, y + 10);
      break;
    }
    case 'market_stall': {
      const w = st.w;
      const hw = w / 2;
      const stripeA = st.variant === 1 ? '#36759c' : st.variant === 2 ? '#c98828' : '#b8322c';
      const stripeB = '#f5ecd8';
      px(ctx, x - hw - 2, y - 4, w + 4, 8, 'rgba(12,10,8,0.28)');
      // Wooden counter & legs
      px(ctx, x - hw + 4, y - 20, 4, 18, '#5c3c22');
      px(ctx, x + hw - 8, y - 20, 4, 18, '#5c3c22');
      px(ctx, x - hw + 2, y - 14, w - 4, 10, '#4f321c');
      px(ctx, x - hw + 4, y - 12, w - 8, 6, '#9c6b3b');
      // Goods displayed on counter
      px(ctx, x - 14, y - 17, 6, 5, '#e6423d');
      px(ctx, x - 5, y - 17, 6, 5, '#f2c144');
      px(ctx, x + 4, y - 17, 6, 5, '#59b84f');
      px(ctx, x + 13, y - 17, 5, 5, '#78b8e0');
      // Striped cloth awning
      px(ctx, x - hw, y - 34, w, 14, '#2b1e16');
      for (let ax = 0; ax < w - 4; ax += 8) {
        px(ctx, x - hw + 2 + ax, y - 32, 8, 10, Math.floor(ax / 8) % 2 === 0 ? stripeA : stripeB);
      }
      px(ctx, x - hw + 2, y - 34, w - 4, 3, stripeA);
      // Small wooden crate beside stall
      px(ctx, x + hw - 10, y - 9, 10, 8, '#6e4926');
      px(ctx, x + hw - 9, y - 8, 8, 6, '#a37140');
      if (st.label) drawLabel(ctx, st.label, x, y + 10);
      break;
    }
    case 'rival_stall': {
      const w = st.w;
      const hw = Math.round(w / 2);
      const spec = rivalMerchant?.specialty ?? (st.variant === 1 ? 'materials' : st.variant === 2 ? 'tools' : 'food');
      const stripeA = spec === 'materials' ? '#2d6a8f' : spec === 'tools' ? '#a66d1b' : '#b8322c';
      const stripeB = '#f7efe0';
      const tunic = rivalMerchant?.tunicColor ?? stripeA;
      const accent = rivalMerchant?.accentColor ?? '#f0c24b';
      const hair = rivalMerchant?.hairColor ?? '#3b2618';
      const bob = Math.round(Math.sin(animTime * 2.4 + x * 0.05) > 0.6 ? -1 : 0);

      // Ground shadow
      px(ctx, x - hw - 2, y - 4, w + 4, 8, 'rgba(12,10,8,0.3)');
      // Active Rival Merchant NPC standing right behind counter!
      px(ctx, x - 5, y - 28 + bob, 10, 10, '#241612');
      px(ctx, x - 4, y - 27 + bob, 8, 8, tunic);
      px(ctx, x - 2, y - 26 + bob, 4, 7, accent);
      px(ctx, x - 4, y - 36 + bob, 8, 9, '#241612');
      px(ctx, x - 3, y - 34 + bob, 6, 6, '#e8bc92');
      px(ctx, x - 3, y - 35 + bob, 6, 3, hair);
      px(ctx, x - 2, y - 31 + bob, 1, 1, '#241612');
      px(ctx, x + 1, y - 31 + bob, 1, 1, '#241612');

      // Counter legs & oak counter table
      px(ctx, x - hw + 3, y - 20, 4, 18, '#5c3c22');
      px(ctx, x + hw - 7, y - 20, 4, 18, '#5c3c22');
      px(ctx, x - hw + 1, y - 15, w - 2, 11, '#3b2416');
      px(ctx, x - hw + 3, y - 13, w - 6, 7, '#a37140');
      // Commodity goods displayed on counter
      if (spec === 'food') {
        px(ctx, x - 16, y - 18, 6, 5, '#e6423d');
        px(ctx, x - 7, y - 18, 6, 5, '#f2c144');
        px(ctx, x + 3, y - 18, 6, 5, '#59b84f');
        px(ctx, x + 12, y - 18, 6, 5, '#f08c32');
      } else if (spec === 'materials') {
        px(ctx, x - 16, y - 18, 8, 5, '#8c5a2b');
        px(ctx, x - 5, y - 18, 7, 5, '#8d969e');
        px(ctx, x + 5, y - 18, 8, 5, '#c2935a');
        px(ctx, x + 15, y - 18, 5, 5, '#78b8e0');
      } else {
        px(ctx, x - 15, y - 18, 7, 5, '#a8b5c2');
        px(ctx, x - 5, y - 18, 7, 5, '#e3be58');
        px(ctx, x + 5, y - 18, 7, 5, '#78b8e0');
        px(ctx, x + 14, y - 18, 6, 5, '#c97834');
      }
      // Overhead striped canopy
      px(ctx, x - hw - 1, y - 44, w + 2, 13, '#241612');
      for (let ax = 0; ax < w - 2; ax += 8) {
        px(ctx, x - hw + 1 + ax, y - 42, 8, 9, Math.floor(ax / 8) % 2 === 0 ? stripeA : stripeB);
      }
      px(ctx, x - hw + 1, y - 44, w - 2, 3, stripeA);
      // Small wooden supply crate beside stall
      px(ctx, x + hw - 10, y - 9, 10, 8, '#6e4926');
      px(ctx, x + hw - 9, y - 8, 8, 6, '#a37140');
      if (rivalMerchant?.underPriceWar) {
        const blink = Math.sin(animTime * 6) > 0 ? '#ff695c' : '#ffe07d';
        px(ctx, x - 3, y - 49, 6, 4, blink);
      }
      drawLabel(ctx, rivalMerchant?.name ?? st.label ?? 'Pedagang', x, y + 10, rivalMerchant?.underPriceWar ? '#ffb3a8' : '#ffe899');
      break;
    }
    case 'shop_plot': {
      const w = st.w;
      const hw = Math.round(w / 2);
      const owned = Boolean(shopPlot?.owned);
      const npcOwned = !owned && shopPlot?.ownerType === 'npc' && Boolean(shopPlot?.ownerNpcName);
      if (!owned && !npcOwned) {
        // Vacant Purchasable Land Plot with wooden boundary stakes, stone foundation & "DIJUAL" signboard
        px(ctx, x - hw - 1, y - 30, w + 2, 32, 'rgba(20,16,12,0.22)');
        px(ctx, x - hw + 2, y - 28, w - 4, 26, '#8b7b5e');
        px(ctx, x - hw + 4, y - 26, w - 8, 22, '#baa782');
        // Subtle cobblestone foundation blocks
        for (let bx = -hw + 8; bx < hw - 10; bx += 14) {
          px(ctx, x + bx, y - 22, 10, 6, '#a69678');
          px(ctx, x + bx + 2, y - 12, 10, 6, '#a69678');
        }
        // Timber corner stakes & rope rail
        for (const [sx, sy] of [[-hw + 2, -28], [hw - 6, -28], [-hw + 2, -6], [hw - 6, -6]]) {
          px(ctx, x + sx, y + sy - 6, 4, 10, '#5c3c22');
          px(ctx, x + sx + 1, y + sy - 6, 2, 2, '#9e6f43');
        }
        px(ctx, x - hw + 4, y - 31, w - 8, 2, '#7d5b34');
        px(ctx, x - hw + 4, y - 9, w - 8, 2, '#7d5b34');
        // Stacked timber bundle waiting to be built
        px(ctx, x - hw + 10, y - 20, 14, 7, '#634121');
        px(ctx, x - hw + 11, y - 19, 12, 5, '#a67440');
        // Prominent "DIJUAL" wooden signboard post
        px(ctx, x + 4, y - 26, 3, 20, '#3b2416');
        px(ctx, x - 14, y - 38, 38, 15, '#2b1b12');
        px(ctx, x - 12, y - 36, 34, 11, '#f4e3bd');
        px(ctx, x - 12, y - 36, 34, 2, '#d9a436');
        const pulse = Math.sin(animTime * 4) > 0 ? '#ffe07d' : '#d99526';
        px(ctx, x - 14, y - 40, 3, 3, pulse);
        ctx.font = 'bold 6px "Silkscreen", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#6e2114';
        ctx.fillText(`DIJUAL`, x + 5, y - 28);
        const priceTxt = shopPlot ? `${shopPlot.purchasePrice}g` : '';
        drawLabel(ctx, priceTxt ? `Kosong (${priceTxt})` : st.label ?? 'Kapling', x, y + 10, '#ffe899');
        break;
      }

      if (npcOwned) {
        // NPC Rival-owned Shop Plot Building — visibly occupied with merchant banner & awning!
        const comm = shopPlot?.commodity ?? 'materials';
        const stripeA = comm === 'materials' ? '#2c6d99' : comm === 'tools' ? '#8c538c' : '#a84b28';
        const roofBase = '#4d3a4f';
        const roofHi = '#6e5673';
        const stripeB = '#f7efe0';
        px(ctx, x - hw - 3, y - 6, w + 6, 10, 'rgba(12,10,8,0.34)');
        px(ctx, x - hw, y - 34, w, 32, '#241612');
        drawStoneBlocks(ctx, x - hw + 2, y - 10, w - 4, 8, '#8c8579', '#575249', '#b5aea2');
        px(ctx, x - hw + 2, y - 32, w - 4, 22, '#dcd2c2');
        px(ctx, x - hw + 2, y - 32, 4, 22, '#4a3525');
        px(ctx, x + hw - 6, y - 32, 4, 22, '#4a3525');
        drawPitchedRoof(ctx, x - hw - 4, y - 55, w + 8, 24, '#241612', roofBase, roofHi, '#d9b56a');
        px(ctx, x - 9, y - 22, 18, 18, '#3b2416');
        px(ctx, x - 7, y - 20, 14, 16, '#6e492c');
        drawWindow(ctx, x - hw + 10, y - 23, 9, 8, true);
        drawWindow(ctx, x + hw - 19, y - 23, 9, 8, true);
        px(ctx, x - hw + 4, y - 33, w - 8, 9, '#241612');
        for (let ax = 0; ax < w - 12; ax += 8) {
          px(ctx, x - hw + 6 + ax, y - 32, 8, 7, Math.floor(ax / 8) % 2 === 0 ? stripeA : stripeB);
        }
        // Small crate display showing active NPC trade
        px(ctx, x - hw + 6, y - 9, 12, 8, '#5e3d1e');
        px(ctx, x - hw + 7, y - 8, 10, 6, '#a67440');
        // Hanging NPC badge
        px(ctx, x - 18, y - 47, 36, 9, '#2c1b30');
        px(ctx, x - 17, y - 46, 34, 7, '#6e3f78');
        ctx.font = 'bold 5.5px "Silkscreen", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffe899';
        ctx.fillText('NPC', x, y - 40);
        drawLabel(ctx, `Milik ${shopPlot?.ownerNpcName ?? 'Pedagang'}`, x, y + 12, '#e3c4ff');
        break;
      }

      // OWNED ACTIVE PLAYER SHOP BUILDING — detailed pixel-art storefront!
      const comm = shopPlot?.commodity ?? 'food';
      const stripeA = comm === 'materials' ? '#2c6d99' : comm === 'tools' ? '#b8761c' : '#b8322c';
      const roofBase = comm === 'materials' ? '#36556e' : comm === 'tools' ? '#634a2f' : '#7a332e';
      const roofHi = comm === 'materials' ? '#527c9e' : comm === 'tools' ? '#8c6943' : '#a8473f';
      const stripeB = '#f7efe0';
      const isShopOpen = shopPlot?.isOpen ?? (shopPlot?.staff?.length ?? 0) > 0;

      px(ctx, x - hw - 3, y - 6, w + 6, 10, 'rgba(12,10,8,0.34)');
      // Stone foundation + warm plaster timber walls
      px(ctx, x - hw, y - 36, w, 34, '#241612');
      drawStoneBlocks(ctx, x - hw + 2, y - 10, w - 4, 8, '#8c8579', '#575249', '#b5aea2');
      px(ctx, x - hw + 2, y - 34, w - 4, 24, '#e0cfa8');
      // Timber cross framing
      px(ctx, x - hw + 2, y - 34, 4, 24, '#593a21');
      px(ctx, x + hw - 6, y - 34, 4, 24, '#593a21');
      px(ctx, x - hw + 2, y - 34, w - 4, 3, '#4f331d');
      // Pitched tiled roof with gold ridge
      drawPitchedRoof(ctx, x - hw - 4, y - 58, w + 8, 25, '#241612', roofBase, roofHi, '#e3be58');
      // Hanging shop sign emblem on upper right
      px(ctx, x + hw - 12, y - 40, 12, 2, '#3b2416');
      px(ctx, x + hw - 8, y - 38, 10, 9, '#2b1b12');
      px(ctx, x + hw - 7, y - 37, 8, 7, stripeA);
      // Solid oak shop doorway, porch step, wall lantern, climbing vine & flower-box windows
      px(ctx, x - 11, y - 5, 22, 3, '#9e978b');
      px(ctx, x - 9, y - 24, 18, 20, '#3b2416');
      px(ctx, x - 7, y - 22, 14, 18, '#754926');
      px(ctx, x + 3, y - 13, 2, 2, '#f0c858');
      drawWallLantern(ctx, x + 9, y - 23, lit || isShopOpen);
      const shopWinLit = lit || (isShopOpen && (shopPlot?.stock ?? 0) > 0);
      drawWindow(ctx, x - hw + 10, y - 25, 10, 9, shopWinLit, false, '#4d3622');
      drawWindow(ctx, x + hw - 20, y - 25, 10, 9, shopWinLit, false, '#4d3622');
      drawFlowerBox(ctx, x - hw + 10, y - 16, 10);
      drawFlowerBox(ctx, x + hw - 20, y - 16, 10, '#f598b8', '#ffe380');
      drawIvyVines(ctx, x - hw + 3, y - 31, y - 12);
      // Striped shopfront cloth awning above door & counter
      px(ctx, x - hw + 4, y - 35, w - 8, 10, '#241612');
      for (let ax = 0; ax < w - 12; ax += 8) {
        px(ctx, x - hw + 6 + ax, y - 34, 8, 8, Math.floor(ax / 8) % 2 === 0 ? stripeA : stripeB);
      }
      // Facade Upgrade Visual Tiers (baked/cached offscreen by drawImperialStructure!)
      const facadeLv = Math.min(3, Math.max(0, Math.floor(shopPlot?.facadeLevel ?? 0)));
      const preserved = (shopPlot?.preservedDaysLeft ?? 0) > 0;
      if (facadeLv >= 1) {
        // Lv.1: Ornate carved wooden signboard + gold corners above awning
        px(ctx, x - hw + 8, y - 42, w - 16, 7, '#2b1a10');
        px(ctx, x - hw + 9, y - 41, w - 18, 5, '#7a4b26');
        px(ctx, x - hw + 9, y - 41, 2, 2, '#f5c842');
        px(ctx, x + hw - 11, y - 41, 2, 2, '#f5c842');
        px(ctx, x - hw + 9, y - 38, 2, 2, '#f5c842');
        px(ctx, x + hw - 11, y - 38, 2, 2, '#f5c842');
      }
      if (facadeLv >= 2) {
        // Lv.2: Twin special brass amber lanterns & royal gold awning trim
        drawWallLantern(ctx, x - 14, y - 23, true);
        px(ctx, x - 15, y - 24, 6, 1, '#f5c842');
        px(ctx, x + 8, y - 24, 6, 1, '#f5c842');
        px(ctx, x - hw + 4, y - 26, w - 8, 2, '#f5c842');
      }
      if (facadeLv >= 3) {
        // Lv.3: Deluxe stepped outdoor display rack + gilded roof finial
        px(ctx, x - 3, y - 64, 6, 6, '#b8860b');
        px(ctx, x - 2, y - 66, 4, 4, '#ffe57f');
        px(ctx, x - hw + 4, y - 13, 16, 3, '#4f331d');
        px(ctx, x + hw - 20, y - 13, 16, 3, '#4f331d');
        px(ctx, x - hw + 6, y - 16, 4, 3, '#38bdf8');
        px(ctx, x - hw + 12, y - 16, 4, 3, '#f59e0b');
        px(ctx, x + hw - 18, y - 16, 4, 3, '#22c55e');
        px(ctx, x + hw - 12, y - 16, 4, 3, '#f43f5e');
      }
      if (preserved) {
        // Frost Dragon preserver ice crystal shimmer dot on doorway arch
        px(ctx, x - 2, y - 27, 4, 3, '#7dd3fc');
        px(ctx, x - 1, y - 26, 2, 1, '#e0f2fe');
      }

      // Crisp BUKA / TUTUP hanging plaque above doorway
      px(ctx, x - 16, y - 49, 32, 10, '#1e1410');
      px(ctx, x - 15, y - 48, 30, 8, isShopOpen ? '#246b28' : '#7a221c');
      ctx.font = 'bold 5.5px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = isShopOpen ? '#d9ffd9' : '#ffd8d4';
      ctx.fillText(isShopOpen ? 'BUKA' : 'TUTUP', x, y - 42);

      // Outdoor stocked display crates (visual reflects stock level!)
      const stock = shopPlot?.stock ?? 0;
      if (stock > 0) {
        px(ctx, x - hw + 6, y - 9, 12, 9, '#5e3d1e');
        px(ctx, x - hw + 7, y - 8, 10, 7, '#a67440');
        px(ctx, x - hw + 9, y - 11, 5, 4, comm === 'food' ? '#e6423d' : comm === 'tools' ? '#9ea8b5' : '#8c5a2b');
      }
      if (stock >= 10) {
        px(ctx, x + hw - 18, y - 9, 12, 9, '#5e3d1e');
        px(ctx, x + hw - 17, y - 8, 10, 7, '#a67440');
        px(ctx, x + hw - 15, y - 11, 5, 4, '#f2c144');
      }
      if (!skipDynamicStaff) {
        // Only draw static miniature staff sprite for non-physical staff (avoid duplicating real villagers!)
        const staffList = (shopPlot?.staff ?? []).filter(
          (s) => s.source !== 'villager' || !skipStaffIds?.has(s.entityId)
        );
        if (staffList.length > 0) {
          drawShopStaffSprite(ctx, staffList[0], x - 18, y + 6, animTime);
        }
        if (staffList.length > 1) {
          drawShopStaffSprite(ctx, staffList[1], x + 19, y + 6, animTime + 1.3);
        }
      }
      drawLabel(ctx, `${shopPlot?.name ?? st.label ?? 'Toko'}`, x, y + 14, isShopOpen ? '#d6ffbf' : '#fff2b8');
      break;
    }
    case 'warehouse': {
      const w = st.w;
      const hw = w / 2;
      px(ctx, x - hw - 2, y - 5, w + 4, 9, 'rgba(12,10,8,0.32)');
      px(ctx, x - hw, y - 36, w, 32, '#2b1f16');
      drawStoneBlocks(ctx, x - hw + 2, y - 34, w - 4, 28, '#8f6b47', '#5c4127', '#b58d62');
      drawPitchedRoof(ctx, x - hw - 4, y - 58, w + 8, 24, '#241a14', '#594a3d', '#756352', '#c9a66b');
      // Double cargo door
      px(ctx, x - 14, y - 26, 28, 22, '#3b2616');
      px(ctx, x - 12, y - 24, 24, 20, '#6b4728');
      px(ctx, x - 1, y - 24, 2, 20, '#3b2616');
      // Stacked crates & barrels out front
      px(ctx, x - hw + 6, y - 14, 12, 10, '#634121');
      px(ctx, x - hw + 7, y - 13, 10, 8, '#a67440');
      px(ctx, x + hw - 17, y - 14, 10, 11, '#52341a');
      px(ctx, x + hw - 16, y - 12, 8, 8, '#85552c');
      if (st.label) drawLabel(ctx, st.label, x, y + 10);
      break;
    }
    case 'harbor_pier': {
      // Wooden plank pier extending over river/coastal water + moored boat
      const hw = st.w / 2;
      px(ctx, x - hw, y - 18, st.w, 34, '#362316');
      for (let bx = x - hw + 2; bx < x + hw - 2; bx += 6) {
        px(ctx, bx, y - 16, 5, 30, bx % 12 === 0 ? '#9c6e40' : '#8c6036');
        px(ctx, bx, y - 16, 5, 2, '#c29460');
      }
      // Mooring bollards
      for (const pxOff of [-hw + 8, -14, 24, hw - 10]) {
        px(ctx, x + pxOff, y - 22, 6, 12, '#47301d');
        px(ctx, x + pxOff + 1, y - 22, 4, 3, '#d9b17b');
      }
      // Docked merchant vessel bobbing gently
      const bob = Math.round(Math.sin(animTime * 2.2) * 1.5);
      const bx = x + 16;
      const by = y + 20 + bob;
      px(ctx, bx - 28, by - 4, 56, 16, '#362012');
      px(ctx, bx - 24, by - 2, 48, 12, '#8c562c');
      px(ctx, bx - 18, by, 36, 8, '#b87a46');
      px(ctx, bx - 2, by - 28, 4, 30, '#59391e');
      px(ctx, bx + 2, by - 26, 20, 16, '#f2ead9');
      px(ctx, bx + 6, by - 21, 8, 5, '#b82522');
      if (st.label) drawLabel(ctx, st.label, x - 20, y - 24);
      break;
    }
    case 'fountain': {
      // Ornate stone central square fountain with animated water sparkle
      px(ctx, x - 24, y - 12, 48, 26, 'rgba(12,10,8,0.32)');
      px(ctx, x - 22, y - 16, 44, 24, '#5e5950');
      px(ctx, x - 20, y - 14, 40, 20, '#b5aea0');
      px(ctx, x - 16, y - 10, 32, 12, '#2d7fb0');
      px(ctx, x - 12, y - 8, 24, 8, '#5eb8e8');
      px(ctx, x - 5, y - 26, 10, 18, '#c9c2b4');
      px(ctx, x - 7, y - 28, 14, 4, '#e8e2d5');
      const sp = Math.round(Math.sin(animTime * 8) * 1.5);
      px(ctx, x - 2, y - 34 + sp, 4, 6, '#b8f2ff');
      px(ctx, x - 8, y - 24 - sp, 3, 4, '#8ee0ff');
      px(ctx, x + 5, y - 24 + sp, 3, 4, '#8ee0ff');
      break;
    }
    case 'banner_lamp': {
      px(ctx, x - 4, y - 4, 8, 6, 'rgba(12,10,8,0.3)');
      px(ctx, x - 2, y - 34, 4, 34, '#36322f');
      px(ctx, x - 5, y - 3, 10, 4, '#5c5752');
      // Glowing lantern
      px(ctx, x - 4, y - 40, 8, 8, '#2b241d');
      px(ctx, x - 3, y - 39, 6, 6, '#ffd966');
      px(ctx, x - 1, y - 37, 2, 2, '#fffbe0');
      // Small crimson banner pennant
      px(ctx, x + 2, y - 28, 8, 11, '#a82226');
      px(ctx, x + 4, y - 24, 4, 4, '#f0c858');
      break;
    }
    case 'gazebo': {
      // Warm octagonal stone garden gazebo with moss base, wooden pillars, vine accents & shingled dome roof
      px(ctx, x - 34, y - 8, 68, 16, 'rgba(14,10,8,0.28)');
      // Stepped stone platform
      px(ctx, x - 32, y - 8, 64, 12, '#4f4a43');
      px(ctx, x - 30, y - 10, 60, 10, '#9c9587');
      px(ctx, x - 26, y - 12, 52, 8, '#c2bbb0');
      // Subtle moss & stone tile seams
      px(ctx, x - 24, y - 4, 8, 2, '#5a8f49');
      px(ctx, x + 16, y - 3, 6, 2, '#4b7d3e');
      // Back wooden bench inside gazebo
      px(ctx, x - 14, y - 18, 28, 5, '#472c1a');
      px(ctx, x - 13, y - 17, 26, 3, '#8f5d32');
      // Four carved pillars with warm shadow
      for (const ox of [-24, -10, 10, 24]) {
        px(ctx, x + ox - 2, y - 42, 4, 34, '#3a2417');
        px(ctx, x + ox - 1, y - 42, 2, 34, '#a67444');
        px(ctx, x + ox - 3, y - 12, 6, 3, '#857f73');
      }
      // Side flower railings
      px(ctx, x - 22, y - 20, 12, 3, '#593920');
      px(ctx, x + 10, y - 20, 12, 3, '#593920');
      drawFlowerBox(ctx, x - 23, y - 17, 12, '#f58ca8', '#ffe380');
      drawFlowerBox(ctx, x + 11, y - 17, 12, '#b993ff', '#ffe380');
      drawIvyVines(ctx, x - 26, y - 40, y - 14);
      drawIvyVines(ctx, x + 22, y - 39, y - 18);
      // Warm overhanging shingled cupola roof
      drawPitchedRoof(ctx, x - 34, y - 62, 68, 22, '#241a15', '#557d6e', '#74a18f', '#d9b56a');
      px(ctx, x - 8, y - 66, 16, 6, '#3b2b20');
      px(ctx, x - 6, y - 68, 12, 4, '#c9a14d');
      px(ctx, x - 1, y - 73, 2, 6, '#ffe591');
      // Hanging warm lantern inside cupola
      drawWallLantern(ctx, x - 3, y - 41, lit);
      if (st.label) drawLabel(ctx, st.label, x, y + 12, '#f5e8c6');
      break;
    }
    case 'moss_well': {
      // Cozy mossy cobblestone wishing well with timber A-frame & shingle canopy
      px(ctx, x - 16, y - 6, 32, 12, 'rgba(12,10,8,0.28)');
      // Stone drum well with mortar seams & moss patches
      px(ctx, x - 14, y - 16, 28, 16, '#383430');
      drawStoneBlocks(ctx, x - 12, y - 14, 24, 12, '#8c877c', '#524e47', '#b5afa2');
      // Moss clinging to stone rim
      px(ctx, x - 13, y - 15, 6, 3, '#4c8241');
      px(ctx, x + 5, y - 6, 7, 3, '#579449');
      px(ctx, x - 4, y - 4, 5, 2, '#69a858');
      // Dark blue water inside well rim
      px(ctx, x - 10, y - 18, 20, 6, '#265c78');
      px(ctx, x - 8, y - 17, 14, 3, '#4f9dc4');
      px(ctx, x - 5, y - 17, 4, 1, '#a9e6ff');
      // Timber posts & crank rope
      px(ctx, x - 12, y - 38, 4, 24, '#3a2315');
      px(ctx, x - 11, y - 37, 2, 22, '#7d4f2a');
      px(ctx, x + 8, y - 38, 4, 24, '#3a2315');
      px(ctx, x + 9, y - 37, 2, 22, '#7d4f2a');
      px(ctx, x - 9, y - 28, 18, 2, '#593920');
      px(ctx, x - 1, y - 26, 2, 10, '#c7a46d');
      px(ctx, x - 3, y - 19, 6, 5, '#6b4322');
      // Small tiled pitched roof
      drawPitchedRoof(ctx, x - 17, y - 49, 34, 13, '#261a14', '#8f4733', '#b36249', '#d6b26f');
      break;
    }
    case 'lantern_arch': {
      // Grand wooden & stone walk-through lantern archway (torii / market gate aesthetic)
      const hw = 38;
      // Ground shadows under left & right pillar bases
      px(ctx, x - hw - 4, y - 4, 12, 8, 'rgba(12,10,8,0.28)');
      px(ctx, x + hw - 8, y - 4, 12, 8, 'rgba(12,10,8,0.28)');
      // Stone plinth bases with subtle moss
      px(ctx, x - hw - 3, y - 9, 10, 9, '#57524b');
      px(ctx, x - hw - 2, y - 8, 8, 7, '#9e978a');
      px(ctx, x + hw - 7, y - 9, 10, 9, '#57524b');
      px(ctx, x + hw - 6, y - 8, 8, 7, '#9e978a');
      // Tall crimson-oak pillars
      px(ctx, x - hw - 1, y - 50, 6, 42, '#3b1e16');
      px(ctx, x - hw, y - 49, 4, 40, '#8c342b');
      px(ctx, x + hw - 5, y - 50, 6, 42, '#3b1e16');
      px(ctx, x + hw - 4, y - 49, 4, 40, '#8c342b');
      // Crossbeams & gold crest
      px(ctx, x - hw - 6, y - 44, hw * 2 + 12, 5, '#2b1b14');
      px(ctx, x - hw - 5, y - 43, hw * 2 + 10, 3, '#734427');
      px(ctx, x - hw - 10, y - 56, hw * 2 + 20, 8, '#241712');
      px(ctx, x - hw - 8, y - 55, hw * 2 + 16, 5, '#a83c32');
      px(ctx, x - hw - 8, y - 56, hw * 2 + 16, 2, '#d9b566');
      px(ctx, x - 5, y - 51, 10, 10, '#2b1d14');
      px(ctx, x - 4, y - 50, 8, 8, '#e3ba54');
      px(ctx, x - 2, y - 48, 4, 4, '#fff2b8');
      // Dual warm hanging lanterns on each inner side
      drawWallLantern(ctx, x - hw + 7, y - 40, lit);
      drawWallLantern(ctx, x + hw - 13, y - 40, lit);
      drawIvyVines(ctx, x - hw + 4, y - 34, y - 14);
      break;
    }
    case 'trade_board': {
      // Wooden trade-route notice board with shingled cap, pinned maps & parchment notes
      px(ctx, x - 18, y - 4, 36, 8, 'rgba(12,10,8,0.28)');
      // Posts
      px(ctx, x - 15, y - 34, 4, 34, '#362115');
      px(ctx, x - 14, y - 33, 2, 32, '#7d4d27');
      px(ctx, x + 11, y - 34, 4, 34, '#362115');
      px(ctx, x + 12, y - 33, 2, 32, '#7d4d27');
      // Framed cork/plank board
      px(ctx, x - 18, y - 36, 36, 24, '#3b2416');
      px(ctx, x - 16, y - 34, 32, 20, '#855832');
      // Pinned route parchment cards & red wax seal
      px(ctx, x - 13, y - 31, 11, 13, '#efe2bd');
      px(ctx, x - 11, y - 28, 7, 1, '#5e462e');
      px(ctx, x - 11, y - 25, 6, 1, '#8c3b2e');
      px(ctx, x - 8, y - 30, 2, 2, '#c73a32');
      px(ctx, x + 1, y - 30, 12, 8, '#f5ebd1');
      px(ctx, x + 3, y - 27, 8, 1, '#4c7040');
      px(ctx, x + 6, y - 29, 2, 2, '#d4a33b');
      px(ctx, x + 3, y - 20, 8, 5, '#e8d8ad');
      // Tiny pitched shingle rain-cap
      drawPitchedRoof(ctx, x - 21, y - 46, 42, 11, '#241812', '#596e4c', '#749164', '#cfa961');
      if (st.label) drawLabel(ctx, st.label, x, y + 10, '#ffe8b0');
      break;
    }
    case 'bench_barrels': {
      // Cozy oak park bench paired with iron-hooped trade barrels
      px(ctx, x - 18, y - 4, 36, 8, 'rgba(12,10,8,0.25)');
      const flip = (st.variant ?? 0) === 1;
      const benchX = flip ? x - 6 : x - 18;
      const barrelX = flip ? x - 18 : x + 8;
      // Wooden bench
      px(ctx, benchX + 1, y - 6, 3, 6, '#382214');
      px(ctx, benchX + 18, y - 6, 3, 6, '#382214');
      px(ctx, benchX, y - 10, 22, 5, '#422818');
      px(ctx, benchX + 1, y - 9, 20, 3, '#a67141');
      px(ctx, benchX, y - 16, 22, 5, '#422818');
      px(ctx, benchX + 1, y - 15, 20, 3, '#8f5d32');
      // Twin oak barrel with iron bands
      px(ctx, barrelX, y - 15, 11, 15, '#3b2416');
      px(ctx, barrelX + 1, y - 14, 9, 13, '#8f5b2e');
      px(ctx, barrelX + 2, y - 13, 3, 11, '#ad7442');
      px(ctx, barrelX, y - 12, 11, 2, '#4a4f57');
      px(ctx, barrelX, y - 5, 11, 2, '#4a4f57');
      px(ctx, barrelX + 1, y - 15, 9, 2, '#69401f');
      break;
    }
    case 'keep_fortress':
    case 'keep_trade':
    case 'keep_port':
    case 'keep_desert':
    case 'keep_mountain':
    case 'keep_swamp': {
      const w = st.w;
      const hw = w / 2;
      const wallBase =
        st.kind === 'keep_desert'
          ? '#d6b376'
          : st.kind === 'keep_fortress'
            ? '#6c737a'
            : st.kind === 'keep_mountain'
              ? '#858d94'
              : st.kind === 'keep_swamp'
                ? '#5e6b58'
                : '#cfc6b4';
      const wallMortar =
        st.kind === 'keep_desert' ? '#9e7c44' : '#43474d';
      const wallHi =
        st.kind === 'keep_desert' ? '#edd29d' : '#b8c0c7';
      const roofMid =
        st.kind === 'keep_desert'
          ? '#b86c28'
          : st.kind === 'keep_port'
            ? '#2e6e94'
            : st.kind === 'keep_fortress'
              ? '#3d444d'
              : st.kind === 'keep_swamp'
                ? '#345238'
                : '#9e2b2b';
      const roofHi =
        st.kind === 'keep_desert'
          ? '#d98f45'
          : st.kind === 'keep_port'
            ? '#4c94bf'
            : st.kind === 'keep_fortress'
              ? '#5a636e'
              : st.kind === 'keep_swamp'
                ? '#4c7050'
                : '#c4423b';

      px(ctx, x - hw - 3, y - 7, w + 6, 12, 'rgba(12,10,8,0.36)');
      px(ctx, x - hw, y - 54, w, 50, '#241c17');
      drawStoneBlocks(ctx, x - hw + 2, y - 52, w - 4, 46, wallBase, wallMortar, wallHi);

      if (st.kind === 'keep_desert') {
        // Sandstone rounded dome citadel
        px(ctx, x - hw - 2, y - 60, w + 4, 8, '#a67f44');
        px(ctx, x - 24, y - 78, 48, 20, '#d99e43');
        px(ctx, x - 16, y - 86, 32, 12, '#f0c863');
        px(ctx, x - 2, y - 96, 4, 10, '#fff0a6');
      } else if (st.kind === 'keep_fortress') {
        // Heavy crenelated stone castle keep
        px(ctx, x - hw - 3, y - 62, w + 6, 10, '#444a52');
        for (let bx = -hw; bx < hw - 4; bx += 14) {
          px(ctx, x + bx, y - 70, 9, 9, '#858e96');
          px(ctx, x + bx, y - 70, 9, 2, '#aeb8c2');
        }
        drawBanner(ctx, x - 24, y - 82, '#b82226', '#f0c858', animTime);
        drawBanner(ctx, x + 22, y - 82, '#b82226', '#f0c858', animTime);
      } else {
        drawPitchedRoof(ctx, x - hw - 4, y - 82, w + 8, 30, '#211915', roofMid, roofHi, '#e6be58');
        drawBanner(ctx, x, y - 92, '#b82226', '#f0c858', animTime);
      }

      // Grand arched doorway & windows
      px(ctx, x - 14, y - 34, 28, 30, '#362214');
      px(ctx, x - 12, y - 32, 24, 28, '#6e4524');
      px(ctx, x - 14, y - 35, 28, 3, '#e6be58');
      drawWindow(ctx, x - hw + 14, y - 38, 10, 12, lit);
      drawWindow(ctx, x + hw - 24, y - 38, 10, 12, lit);
      if (st.label) drawLabel(ctx, st.label, x, y - 98, '#ffe59c');
      break;
    }
    case 'sanctuary': {
      // Fictional Star Sanctuary (Kuil Bintang): marble steps, columns, domed roof & golden celestial star
      const hw = Math.round(st.w * 0.5);
      px(ctx, x - hw - 2, y - 5, st.w + 4, 8, 'rgba(12,10,8,0.28)');
      // Stepped white marble plinth
      px(ctx, x - hw, y - 6, st.w, 6, '#b8c0c8');
      px(ctx, x - hw + 3, y - 10, st.w - 6, 4, '#d9dfe6');
      // Inner sanctuary chamber wall
      px(ctx, x - hw + 6, y - 48, st.w - 12, 38, '#2b2f38');
      px(ctx, x - hw + 8, y - 46, st.w - 16, 36, '#e2e6eb');
      // 4 front marble columns
      for (const cxOff of [-22, -8, 8, 22]) {
        px(ctx, x + cxOff - 2, y - 46, 5, 36, '#aeb7c2');
        px(ctx, x + cxOff - 1, y - 46, 2, 36, '#f5f8fc');
      }
      // Arched doorway with warm glowing starlight inside
      px(ctx, x - 7, y - 30, 14, 20, '#2c3d5e');
      px(ctx, x - 5, y - 28, 10, 18, lit ? '#ffe68c' : '#5373a8');
      // Azure-gold domed roof
      px(ctx, x - hw + 2, y - 53, st.w - 4, 7, '#b58d33');
      px(ctx, x - hw + 6, y - 61, st.w - 12, 9, '#2e4e7d');
      px(ctx, x - hw + 12, y - 68, st.w - 24, 8, '#3f6ca8');
      px(ctx, x - 14, y - 73, 28, 6, '#5c8fd1');
      // Golden star spire
      px(ctx, x - 1, y - 82, 2, 10, '#f5cf5b');
      px(ctx, x - 4, y - 78, 8, 2, '#f5cf5b');
      px(ctx, x - 2, y - 80, 4, 6, '#fff0a8');
      // Hanging sanctuary lanterns
      px(ctx, x - 14, y - 38, 3, 4, lit ? '#ffd95e' : '#a88a4a');
      px(ctx, x + 11, y - 38, 3, 4, lit ? '#ffd95e' : '#a88a4a');
      if (st.label) drawLabel(ctx, st.label, x, y - 86, '#e0f0ff');
      break;
    }
  }
}

/**
 * Legacy helper for drawing an entire Imperial settlement in one call (kept for compatibility).
 */
export function drawImperialLocationProps(
  ctx: CanvasRenderingContext2D,
  loc: ImperialLocation,
  _districts: ImperialDistrict[],
  animTime: number,
  isNight = false
): void {
  drawImperialGroundDetails(ctx, loc, animTime);
  const cx = Math.round((loc.mapTx + 0.5) * TILE_SIZE);
  const cy = Math.round((loc.mapTy + 0.5) * TILE_SIZE);
  const layout = getCachedImperialLayout(loc);
  const sorted = [...layout.structures].sort((a, b) => a.dy - b.dy);
  for (let i = 0; i < sorted.length; i++) {
    const st = sorted[i];
    drawImperialStructure(ctx, st, cx + st.dx, cy + st.dy, animTime, isNight);
  }
}

export function drawImperialPatrolSprite(
  ctx: CanvasRenderingContext2D,
  unit: ImperialPatrolUnit,
  animTime: number,
  screenX?: number,
  screenY?: number,
  showLabel = false
): void {
  const x = Math.floor(screenX !== undefined ? screenX : (unit.tx + 0.5) * TILE_SIZE);
  const footY = Math.floor(screenY !== undefined ? screenY : (unit.ty + 0.5) * TILE_SIZE) + 8;
  const s = _patrolDrawScratch;
  s.facing = unit.facing ?? (unit.facingLeft ? 'left' : 'right');
  s.moving = Boolean(unit.isMoving);
  s.walkPhase = unit.walkAnimTime ?? 0;
  s.animTime = animTime;
  s.name = showLabel ? unit.label || 'Patroli' : undefined;
  s.overlayAccent = unit.mission === 'reinforce' ? '#f0c858' : '#3b82d6';
  drawUnifiedVillagerSprite(ctx, s, x, footY, animTime, false, showLabel, 0, 0);
}

function drawCaravanWheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  angle: number,
  r = 5
): void {
  const ix = Math.floor(cx);
  const iy = Math.floor(cy);
  // Dark iron outer rim / outline
  ctx.fillStyle = '#241612';
  ctx.fillRect(ix - r, iy - r + 1, r * 2 + 1, r * 2 - 1);
  ctx.fillRect(ix - r + 1, iy - r, r * 2 - 1, r * 2 + 1);
  // Wooden inner felloe ring
  ctx.fillStyle = '#734824';
  ctx.fillRect(ix - r + 1, iy - r + 2, r * 2 - 1, r * 2 - 3);
  ctx.fillRect(ix - r + 2, iy - r + 1, r * 2 - 3, r * 2 - 1);
  // Hollow center background so spokes read sharply
  ctx.fillStyle = '#332014';
  ctx.fillRect(ix - r + 2, iy - r + 2, r * 2 - 3, r * 2 - 3);
  // 6 rotating wooden spokes synced strictly to distance rolled (wheelAngle)
  ctx.fillStyle = '#c89b5e';
  for (let s = 0; s < 3; s++) {
    const a = angle + (s * Math.PI) / 3;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const ex = Math.round(ca * (r - 1));
    const ey = Math.round(sa * (r - 1));
    const mx = Math.round(ca * Math.max(1, r - 2.6));
    const my = Math.round(sa * Math.max(1, r - 2.6));
    ctx.fillRect(ix + ex, iy + ey, 1, 1);
    ctx.fillRect(ix - ex, iy - ey, 1, 1);
    ctx.fillRect(ix + mx, iy + my, 1, 1);
    ctx.fillRect(ix - mx, iy - my, 1, 1);
  }
  // Iron axle hub
  ctx.fillStyle = '#241612';
  ctx.fillRect(ix - 1, iy - 1, 3, 3);
  ctx.fillStyle = '#8b8378';
  ctx.fillRect(ix, iy, 1, 1);
}

/** Draw an articulated walking/idling draft horse leg (hip at hx, hy). */
function drawHorseLeg(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  phase: number,
  moving: boolean,
  coatColor: string,
  kneeColor: string
): void {
  const swing = moving ? Math.sin(phase) : 0;
  const lift = moving ? Math.max(0, Math.cos(phase)) : 0;
  const footDx = Math.round(swing * 2.8);
  const kneeDx = Math.round(swing * 1.4);
  const liftY = Math.round(lift * 2.1);

  const ux = Math.floor(hx);
  const uy = Math.floor(hy);
  // Upper leg
  ctx.fillStyle = coatColor;
  ctx.fillRect(ux, uy, 2, 4);
  // Lower shin (swings forward/back & bends slightly up on lift)
  ctx.fillStyle = kneeColor;
  ctx.fillRect(ux + kneeDx, uy + 3 - Math.floor(liftY * 0.4), 2, Math.max(2, 4 - Math.floor(liftY * 0.5)));
  // Dark hoof
  ctx.fillStyle = '#1f1612';
  ctx.fillRect(ux + footDx, uy + 6 - liftY, 2, 2);
}

export function drawCaravanSprite(
  ctx: CanvasRenderingContext2D,
  caravan: RegionalCaravan,
  animTime: number,
  isNight = false
): void {
  if (caravan.status === 'wrecked' || caravan.wrecked) return;
  const x = Math.floor((caravan.tx + 0.5) * TILE_SIZE);
  const y = Math.floor((caravan.ty + 0.5) * TILE_SIZE);
  const moving = Boolean(caravan.moving && caravan.status === 'traveling');
  const facing = caravan.facing ?? 'right';
  const wheelAng = caravan.wheelAngle ?? 0;
  const stride = caravan.stridePhase ?? 0;
  const suspPhase = caravan.suspensionPhase ?? 0;
  const idleP = caravan.idlePhase ?? animTime * 1.8;

  // Suspension bounce & canopy roll when moving; gentle breathing when stopped
  const bump = moving ? Math.round(Math.sin(suspPhase * 1.1) * 1.1) : 0;
  const canopySway = moving ? Math.round(Math.sin(suspPhase - 0.9) * 0.85) : 0;
  const breath = moving ? 0 : Math.sin(idleP) > 0.55 ? 1 : 0;
  const horseBob = moving ? Math.round(-Math.abs(Math.sin(stride)) * 1.6) : 0;
  const headNod = moving
    ? Math.round(Math.sin(stride + 0.55) * 1.4)
    : Math.round(Math.sin(idleP * 0.8) > 0.72 ? 1 : 0);
  const tailSwish = moving
    ? Math.round(Math.sin(stride * 0.9) * 1.6)
    : Math.round(Math.sin(idleP * 1.4) > 0.65 ? 1 : Math.sin(idleP * 1.4) < -0.65 ? -1 : 0);
  const lanternSwing = moving ? Math.round(Math.sin(suspPhase * 1.3 + 0.4) * 1.3) : 0;
  const driverBob = moving ? Math.round(Math.sin(suspPhase * 1.1 - 0.4) * 0.9) : 0;

  if (facing === 'left' || facing === 'right') {
    const dir = facing === 'right' ? 1 : -1;
    const wagonX = x - dir * 5;
    const horseX = x + dir * 21;
    const horseY = y + horseBob;

    // Ground contact shadows under wagon & horse
    ctx.fillStyle = 'rgba(18,12,8,0.28)';
    ctx.fillRect(wagonX - 16, y + 6, 32, 5);
    ctx.fillRect(horseX - 9, y + 5, 18, 4);

    // Dual wooden harness shafts connecting wagon frame to horse collar
    const shaftStart = dir > 0 ? wagonX + 10 : wagonX - 23;
    ctx.fillStyle = '#241612';
    ctx.fillRect(shaftStart, y + bump, 13, 3);
    ctx.fillStyle = '#6c4523';
    ctx.fillRect(shaftStart, y + 1 + bump, 13, 1);

    // Horse far-side legs (diagonal trot phasing: front-far & back-near pair)
    drawHorseLeg(ctx, horseX - dir * 5 - 1, horseY + 1, stride + Math.PI, moving, '#472c1b', '#382114');
    drawHorseLeg(ctx, horseX + dir * 4 - 1, horseY + 1, stride, moving, '#472c1b', '#382114');

    // Swishing horse tail (in back of rump)
    const tailBaseX = horseX - dir * 8;
    ctx.fillStyle = '#241612';
    ctx.fillRect(tailBaseX - (dir > 0 ? 1 : 0), horseY - 4, 2, 4);
    ctx.fillRect(tailBaseX - dir * 1 + (moving ? tailSwish * 0.4 : 0), horseY - 1 + (tailSwish > 0 ? 1 : 0), 2, 5);

    // Horse torso (with crisp outline, chest & rump highlight)
    ctx.fillStyle = '#241612';
    ctx.fillRect(horseX - 8, horseY - 6, 16, 9 + breath);
    ctx.fillStyle = '#8b5b37';
    ctx.fillRect(horseX - 7, horseY - 5, 14, 7 + breath);
    // Warm sunlit back ridge & shoulder muscle shading
    ctx.fillStyle = '#aa764b';
    ctx.fillRect(horseX - 6, horseY - 5, 12, 2);
    ctx.fillStyle = '#694126';
    ctx.fillRect(horseX - 7, horseY + (breath ? 1 : 0), 14, 2);

    // Leather chest collar & girth strap
    ctx.fillStyle = '#2c1b12';
    ctx.fillRect(horseX + dir * 3 - 1, horseY - 5, 3, 7);
    ctx.fillRect(horseX - dir * 1 - 1, horseY - 5, 2, 7);
    ctx.fillStyle = '#d4a64a';
    ctx.fillRect(horseX + dir * 3, horseY - 2, 1, 1); // brass buckle

    // Horse near-side legs (opposite diagonal phase)
    drawHorseLeg(ctx, horseX - dir * 4 - 1, horseY + 1, stride, moving, '#684126', '#52321c');
    drawHorseLeg(ctx, horseX + dir * 3 - 1, horseY + 1, stride + Math.PI, moving, '#684126', '#52321c');

    // Horse arched neck, head, blaze, twitching ears & flowing mane
    const neckX = horseX + dir * 6;
    const headY = horseY - 11 + headNod;
    ctx.fillStyle = '#241612';
    ctx.fillRect(neckX - 3, headY + 2, 6, 7);
    ctx.fillStyle = '#8b5b37';
    ctx.fillRect(neckX - 2, headY + 3, 4, 5);
    // Dark flowing mane along back of neck
    ctx.fillStyle = '#291a11';
    ctx.fillRect(neckX - dir * 2 - 1, headY + 1, 2, 6);
    // Head + extended muzzle
    const snoutX = neckX + dir * 3;
    ctx.fillStyle = '#241612';
    ctx.fillRect(snoutX - 3, headY - 2, 7, 6);
    ctx.fillStyle = '#8b5b37';
    ctx.fillRect(snoutX - 2, headY - 1, 5, 4);
    // Muzzle & cream forehead blaze
    ctx.fillStyle = '#b98b63';
    ctx.fillRect(snoutX + (dir > 0 ? 1 : -3), headY + 1, 3, 2);
    ctx.fillStyle = '#eedec0';
    ctx.fillRect(snoutX + (dir > 0 ? 0 : -1), headY - 1, 1, 2);
    // Eye
    ctx.fillStyle = '#18100c';
    ctx.fillRect(snoutX + (dir > 0 ? 0 : -1), headY, 1, 1);
    // Pointed ears (subtle idle twitch)
    const earTwitch = !moving && Math.sin(idleP * 2.7) > 0.85 ? -1 : 0;
    ctx.fillStyle = '#291a11';
    ctx.fillRect(neckX + dir * 1, headY - 4 + earTwitch, 2, 2);

    // Driver seat & coachman in front of wagon canopy holding leather reins
    const driverX = wagonX + dir * 12;
    const driverY = y - 8 + bump + driverBob;
    ctx.fillStyle = '#241612';
    ctx.fillRect(driverX - 3, driverY + 2, 6, 6);
    ctx.fillStyle = '#4e6378'; // Imperial courier cloak
    ctx.fillRect(driverX - 2, driverY + 3, 4, 4);
    ctx.fillStyle = '#e7c196'; // face
    ctx.fillRect(driverX - 1, driverY, 3, 3);
    ctx.fillStyle = '#3a2618'; // travel hat
    ctx.fillRect(driverX - 3, driverY - 2, 6, 2);
    ctx.fillRect(driverX - 2, driverY - 3, 4, 1);

    // Leather reins connecting coachman's hands to horse bit
    const reinX1 = driverX + dir * 2;
    const reinY1 = driverY + 4;
    const reinX2 = snoutX + dir * 1;
    const reinY2 = headY + 2;
    ctx.strokeStyle = '#3a2417';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(reinX1, reinY1);
    ctx.quadraticCurveTo(
      Math.round((reinX1 + reinX2) * 0.5),
      Math.round((reinY1 + reinY2) * 0.5) + 3 + (moving ? Math.abs(horseBob) : 1),
      reinX2,
      reinY2
    );
    ctx.stroke();

    // Rear cargo rack (crates, barrel & burlap sack peeking out)
    const rearX = wagonX - dir * 14;
    ctx.fillStyle = '#241612';
    ctx.fillRect(rearX - 3, y - 8 + bump, 6, 8);
    ctx.fillStyle = '#9c6838';
    ctx.fillRect(rearX - 2, y - 7 + bump, 4, 6);
    ctx.fillStyle = '#c4a672';
    ctx.fillRect(rearX - 2, y - 4 + bump, 4, 3);

    // Wagon wooden bed & iron side brackets
    ctx.fillStyle = '#241612';
    ctx.fillRect(wagonX - 14, y - 5 + bump, 28, 10);
    ctx.fillStyle = '#7c4f2b';
    ctx.fillRect(wagonX - 13, y - 4 + bump, 26, 7);
    ctx.fillStyle = '#4e3019';
    ctx.fillRect(wagonX - 13, y + 1 + bump, 26, 2);
    ctx.fillStyle = '#9e6c40';
    ctx.fillRect(wagonX - 13, y - 4 + bump, 26, 2);
    // Vertical iron reinforcement ribs
    ctx.fillStyle = '#3a3430';
    ctx.fillRect(wagonX - 7, y - 4 + bump, 2, 7);
    ctx.fillRect(wagonX + 5, y - 4 + bump, 2, 7);

    // Arched ribbed cream canvas canopy with suspension sway
    const cxCan = wagonX - dir * 1 + canopySway;
    ctx.fillStyle = '#241612';
    ctx.fillRect(cxCan - 13, y - 16 + bump, 26, 12);
    ctx.fillRect(cxCan - 11, y - 18 + bump, 22, 3);
    ctx.fillStyle = '#efe4c8';
    ctx.fillRect(cxCan - 12, y - 15 + bump, 24, 10);
    ctx.fillRect(cxCan - 10, y - 17 + bump, 20, 3);
    // Soft dome highlight & bottom shadow fold
    ctx.fillStyle = '#faf3e1';
    ctx.fillRect(cxCan - 10, y - 17 + bump, 20, 2);
    ctx.fillStyle = '#cfb285';
    ctx.fillRect(cxCan - 12, y - 7 + bump, 24, 2);
    // Ribbed canopy hoops
    ctx.fillStyle = 'rgba(92, 66, 38, 0.34)';
    ctx.fillRect(cxCan - 6, y - 16 + bump, 1, 11);
    ctx.fillRect(cxCan, y - 17 + bump, 1, 12);
    ctx.fillRect(cxCan + 6, y - 16 + bump, 1, 11);
    // Small imperial crest stripe on canopy flank
    ctx.fillStyle = '#8b2f2f';
    ctx.fillRect(cxCan - 2, y - 11 + bump, 4, 2);
    ctx.fillStyle = '#e5b84b';
    ctx.fillRect(cxCan - 1, y - 11 + bump, 2, 1);

    // Swinging brass lantern mounted near the driver seat (glows warmly at dusk/night)
    const lx = wagonX + dir * 11 + lanternSwing;
    const ly = y - 12 + bump;
    ctx.fillStyle = '#241612';
    ctx.fillRect(lx - 1, ly, 3, 4);
    ctx.fillStyle = isNight ? '#ffdf7e' : '#c9a66b';
    ctx.fillRect(lx, ly + 1, 1, 2);
    if (isNight) {
      const prevAlpha = ctx.globalAlpha;
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = '#ffb84d';
      ctx.beginPath();
      ctx.arc(lx, ly + 2, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = prevAlpha;
    }

    // Large rotating 6-spoke wheels (rear slightly larger, front slightly smaller)
    drawCaravanWheel(ctx, wagonX - dir * 8, y + 6, wheelAng, 5);
    drawCaravanWheel(ctx, wagonX + dir * 8, y + 6, wheelAng * 1.15, 4);
  } else {
    const dir = facing === 'down' ? 1 : -1;
    const horseY = y + dir * 19 + horseBob;

    // Ground shadow
    ctx.fillStyle = 'rgba(18,12,8,0.28)';
    ctx.fillRect(x - 13, y + 3, 26, 13);

    const drawHorseVert = () => {
      const stepA = moving ? Math.round(Math.sin(stride) * 2) : 0;
      const stepB = -stepA;
      // Legs
      ctx.fillStyle = '#472c1b';
      ctx.fillRect(x - 4, horseY + 2 + stepA, 2, 6);
      ctx.fillRect(x + 2, horseY + 2 + stepB, 2, 6);
      ctx.fillStyle = '#1f1612';
      ctx.fillRect(x - 4, horseY + 7 + stepA, 2, 1);
      ctx.fillRect(x + 2, horseY + 7 + stepB, 2, 1);
      // Body outline + coat
      ctx.fillStyle = '#241612';
      ctx.fillRect(x - 6, horseY - 6, 12, 10 + breath);
      ctx.fillStyle = '#8b5b37';
      ctx.fillRect(x - 5, horseY - 5, 10, 8 + breath);
      ctx.fillStyle = '#aa764b';
      ctx.fillRect(x - 4, horseY - 5, 8, 2);
      // Harness collar
      ctx.fillStyle = '#2c1b12';
      ctx.fillRect(x - 5, horseY + (dir > 0 ? 0 : -4), 10, 2);
      if (dir > 0) {
        // Front view: neck, head, blaze, ears
        ctx.fillStyle = '#241612';
        ctx.fillRect(x - 3, horseY - 10 + headNod, 6, 8);
        ctx.fillStyle = '#8b5b37';
        ctx.fillRect(x - 2, horseY - 9 + headNod, 4, 6);
        ctx.fillStyle = '#eedec0';
        ctx.fillRect(x, horseY - 8 + headNod, 1, 3);
        ctx.fillStyle = '#291a11';
        ctx.fillRect(x - 3, horseY - 11 + headNod, 2, 2);
        ctx.fillRect(x + 1, horseY - 11 + headNod, 2, 2);
      } else {
        // Rear view: swishing tail
        ctx.fillStyle = '#291a11';
        ctx.fillRect(x - 1 + tailSwish, horseY + 1, 2, 5);
      }
      // Wooden shafts linking horse to wagon
      ctx.fillStyle = '#5a3a1e';
      ctx.fillRect(x - 5, dir > 0 ? y + 6 : y - 14, 1, 8);
      ctx.fillRect(x + 4, dir > 0 ? y + 6 : y - 14, 1, 8);
    };

    if (dir < 0) drawHorseVert();

    // Side wheels (vertical orientation)
    const wheelSpokeY = Math.round(Math.sin(wheelAng) * 2.4);
    ctx.fillStyle = '#241612';
    ctx.fillRect(x - 13, y - 1 + bump, 4, 10);
    ctx.fillRect(x + 9, y - 1 + bump, 4, 10);
    ctx.fillStyle = '#734824';
    ctx.fillRect(x - 12, y, 2, 8);
    ctx.fillRect(x + 10, y, 2, 8);
    ctx.fillStyle = '#c89b5e';
    ctx.fillRect(x - 12, y + 3 + bump + wheelSpokeY, 2, 1);
    ctx.fillRect(x + 10, y + 3 + bump - wheelSpokeY, 2, 1);

    // Wagon bed
    ctx.fillStyle = '#241612';
    ctx.fillRect(x - 11, y - 2 + bump, 22, 10);
    ctx.fillStyle = '#7c4f2b';
    ctx.fillRect(x - 10, y - 1 + bump, 20, 8);

    // Arched canvas roof
    ctx.fillStyle = '#241612';
    ctx.fillRect(x - 11 + canopySway, y - 16 + bump, 22, 15);
    ctx.fillStyle = '#efe4c8';
    ctx.fillRect(x - 10 + canopySway, y - 15 + bump, 20, 13);
    ctx.fillStyle = '#faf3e1';
    ctx.fillRect(x - 9 + canopySway, y - 15 + bump, 18, 3);
    ctx.fillStyle = '#cfb285';
    ctx.fillRect(x - 10 + canopySway, y - 4 + bump, 20, 2);
    // Open back/front flap showing dark cargo hold & crates
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(x - 6 + canopySway, y - 7 + bump, 12, 6);
    ctx.fillStyle = '#9c6838';
    ctx.fillRect(x - 5 + canopySway, y - 5 + bump, 5, 4);
    ctx.fillStyle = '#c4a672';
    ctx.fillRect(x + 1 + canopySway, y - 4 + bump, 4, 3);

    // Coachman visible when facing down
    if (dir > 0) {
      ctx.fillStyle = '#4e6378';
      ctx.fillRect(x - 2, y + 1 + bump + driverBob, 4, 4);
      ctx.fillStyle = '#e7c196';
      ctx.fillRect(x - 1, y - 1 + bump + driverBob, 3, 2);
      ctx.fillStyle = '#3a2618';
      ctx.fillRect(x - 2, y - 2 + bump + driverBob, 4, 1);
      if (isNight) {
        const prevAlpha = ctx.globalAlpha;
        ctx.globalAlpha = 0.24;
        ctx.fillStyle = '#ffb84d';
        ctx.beginPath();
        ctx.arc(x + 6, y + 1 + bump, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = prevAlpha;
      }
      ctx.fillStyle = isNight ? '#ffdf7e' : '#c9a66b';
      ctx.fillRect(x + 5, y + bump, 2, 3);
    }

    if (dir > 0) drawHorseVert();
  }
}

/**
 * Draws a lightweight, crisp #241612-outlined pixel-art shop staff/slave sprite
 * standing in front of an owned Capital shop building.
 */
export function drawShopStaffSprite(
  ctx: CanvasRenderingContext2D,
  staff: CapitalShopStaff,
  worldX: number,
  footY: number,
  animTime: number
): void {
  const x = Math.round(worldX);
  const y = Math.round(footY);
  const bob = Math.round(Math.sin(animTime * 2.2) > 0.65 ? -1 : 0);
  const tunic =
    staff.role === 'guard'
      ? '#4c5f78'
      : staff.role === 'porter'
        ? '#7d5634'
        : '#367554';
  const apron = staff.role === 'guard' ? '#9ba7b5' : '#f0e4c8';
  const hair = staff.source === 'villager' ? '#4a3121' : '#2e2620';

  // Ground shadow
  px(ctx, x - 5, y - 1, 10, 3, 'rgba(15,12,8,0.28)');
  // Legs
  px(ctx, x - 3, y - 5, 2, 5, '#2b201a');
  px(ctx, x + 1, y - 5, 2, 5, '#2b201a');
  // Body outline + tunic + role apron
  px(ctx, x - 5, y - 14 + bob, 10, 10, '#241612');
  px(ctx, x - 4, y - 13 + bob, 8, 8, tunic);
  px(ctx, x - 2, y - 12 + bob, 4, 7, apron);
  // Head outline + skin + hair + eyes
  px(ctx, x - 4, y - 22 + bob, 8, 9, '#241612');
  px(ctx, x - 3, y - 20 + bob, 6, 6, '#e8bc92');
  px(ctx, x - 3, y - 21 + bob, 6, 3, hair);
  px(ctx, x - 2, y - 17 + bob, 1, 1, '#241612');
  px(ctx, x + 1, y - 17 + bob, 1, 1, '#241612');
  // Guard spear accent
  if (staff.role === 'guard') {
    px(ctx, x + 5, y - 20 + bob, 2, 18, '#6e4c2e');
    px(ctx, x + 4, y - 22 + bob, 4, 3, '#dce4ed');
  }
}
