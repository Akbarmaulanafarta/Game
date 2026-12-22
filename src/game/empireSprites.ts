import { TILE_SIZE } from './constants';
import type { CapitalShopPlot, CapitalShopStaff } from './capitalEconomy';
import { getCachedImperialLayout, type ImperialStructure } from './empire';
import type { ImperialDistrict, ImperialLocation, ImperialPatrolUnit, RegionalCaravan } from './types';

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
  // Subtle shingle courses from ridge to eaves
  const steps = Math.max(4, Math.floor(h / 4));
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const inset = Math.round((1 - t) * Math.min(18, w * 0.22));
    const sy = y + i * 4;
    const sh = i === steps - 1 ? h - i * 4 : 4;
    const col = i === 0 ? trim : i % 2 === 0 ? mid : light;
    px(ctx, x + inset, sy, w - inset * 2, sh, dark);
    px(ctx, x + inset + 1, sy, w - inset * 2 - 2, Math.max(1, sh - 1), col);
  }
  // Eave shadow line & trim
  px(ctx, x, y + h - 3, w, 3, dark);
  px(ctx, x + 2, y + h - 4, w - 4, 2, trim);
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
  barred = false
): void {
  px(ctx, x - 1, y - 1, w + 2, h + 2, '#241b16');
  px(ctx, x, y, w, h, lit ? '#ffdf78' : '#3a4f66');
  if (lit) {
    px(ctx, x + 1, y + 1, Math.max(1, w - 3), Math.max(1, Math.floor(h * 0.45)), '#fff7cf');
  } else {
    px(ctx, x + 1, y + 1, Math.max(1, w - 3), 2, '#6c91b5');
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
  const cx = Math.round((loc.mapTx + 0.5) * TILE_SIZE);
  const cy = Math.round((loc.mapTy + 0.5) * TILE_SIZE);

  if (loc.kind === 'capital') {
    // Royal crimson runner carpet from Palace down to the Central Fountain Plaza
    const carpetX = cx - 16;
    const carpetTop = cy - 5.0 * TILE_SIZE;
    const carpetH = 5.8 * TILE_SIZE;
    px(ctx, carpetX - 2, carpetTop, 36, carpetH, '#e3be58');
    px(ctx, carpetX, carpetTop, 32, carpetH, '#8c1f24');
    px(ctx, carpetX + 2, carpetTop + 2, 28, carpetH - 4, '#ab272d');
    for (let gy = carpetTop + 12; gy < carpetTop + carpetH - 8; gy += 22) {
      px(ctx, carpetX + 12, gy, 8, 4, '#f0c858');
    }

    // Wide East-West stone boulevard border trim connecting West & East Gates
    px(ctx, cx - 352, cy - 16, 704, 2, '#b8a98e');
    px(ctx, cx - 352, cy + 48, 704, 2, '#b8a98e');

    // Market District warm flagstone apron (3 physical shops + vendor stalls)
    px(ctx, cx - 304, cy - 82, 250, 146, 'rgba(209, 184, 134, 0.24)');
    px(ctx, cx - 304, cy - 82, 250, 2, '#9c8b70');
    px(ctx, cx - 304, cy + 62, 250, 2, '#9c8b70');

    // Residential District walkway trim (south-west houses)
    px(ctx, cx - 294, cy + 162, 232, 2, '#9c8b70');
    px(ctx, cx - 294, cy + 190, 232, 2, '#9c8b70');

    // Subtle inlaid compass border around central Imperial Square
    px(ctx, cx - 54, cy - 8, 108, 4, '#cbbda0');
    px(ctx, cx - 54, cy + 72, 108, 4, '#cbbda0');
    px(ctx, cx - 54, cy - 8, 4, 84, '#cbbda0');
    px(ctx, cx + 50, cy - 8, 4, 84, '#cbbda0');

    // Gentle harbor water shimmer on the south-west river basin
    const ripple = Math.round(Math.sin(animTime * 2.5) * 3);
    px(ctx, cx - 240, cy + 240, 160, 62, '#2d6c91');
    px(ctx, cx - 230 + ripple, cy + 258, 28, 3, '#5ea8d4');
    px(ctx, cx - 155 - ripple, cy + 278, 36, 3, '#5ea8d4');
    px(ctx, cx - 208 + ripple, cy + 288, 22, 2, '#8ed1f5');

    // Prison walled perimeter accent (isolated south-east keep)
    px(ctx, cx + 128, cy + 206, 140, 2, '#696259');
    px(ctx, cx + 128, cy + 206, 2, 74, '#696259');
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

/**
 * Draws a single opaque pixel-art Imperial building or structure anchored at (worldX, footY).
 */
export function drawImperialStructure(
  ctx: CanvasRenderingContext2D,
  st: ImperialStructure,
  worldX: number,
  footY: number,
  animTime: number,
  isNight: boolean,
  shopPlot?: CapitalShopPlot
): void {
  const x = Math.round(worldX);
  const y = Math.round(footY);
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
      const gh = 26;
      const gy = y - st.h + 18;
      // Overhead stone bridge arch
      px(ctx, x - gw / 2, gy - 4, gw, gh + 4, '#241c16');
      drawStoneBlocks(ctx, x - gw / 2 + 2, gy, gw - 4, gh - 2, '#aba496', '#5c554b', '#d1cabd');
      // Battlements on top of gatehouse
      for (let bx = -gw / 2 + 4; bx < gw / 2 - 8; bx += 14) {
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
      drawWindow(ctx, x - hw + 10, y - 34, 10, 12, true);
      drawWindow(ctx, x + hw - 20, y - 34, 10, 12, true);
      // Small rose hedges
      px(ctx, x - hw + 10, y - 20, 10, 4, '#3c7a38');
      px(ctx, x - hw + 12, y - 20, 3, 2, '#f05a7e');
      px(ctx, x + hw - 20, y - 20, 10, 4, '#3c7a38');
      px(ctx, x + hw - 16, y - 20, 3, 2, '#ffdb66');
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
      // Timber beams
      px(ctx, x - hw + 2, y - 36, 4, 30, '#694426');
      px(ctx, x + hw - 6, y - 36, 4, 30, '#694426');
      px(ctx, x - hw + 2, y - 18, w - 4, 2, '#7d5330');
      drawPitchedRoof(ctx, x - hw - 4, y - 62, w + 8, 26, '#261a14', roofMid, roofLight, '#d9b56a');
      // Chimney
      px(ctx, x + hw - 14, y - 68, 8, 12, '#69625a');
      px(ctx, x + hw - 15, y - 70, 10, 3, '#9c9489');
      // Door & windows
      px(ctx, x - 7, y - 22, 14, 18, '#3b2416');
      px(ctx, x - 5, y - 20, 10, 16, '#7d4e2a');
      px(ctx, x + 2, y - 12, 2, 2, '#e6be58');
      drawWindow(ctx, x - hw + 10, y - 28, 9, 9, lit);
      drawWindow(ctx, x + hw - 19, y - 28, 9, 9, lit);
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
    case 'shop_plot': {
      const w = st.w;
      const hw = Math.round(w / 2);
      const owned = Boolean(shopPlot?.owned);
      if (!owned) {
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
        drawLabel(ctx, priceTxt ? `${st.label ?? 'Kapling'} (${priceTxt})` : st.label ?? 'Kapling', x, y + 10, '#ffe899');
        break;
      }

      // OWNED ACTIVE PLAYER SHOP BUILDING — detailed pixel-art storefront!
      const comm = shopPlot?.commodity ?? 'food';
      const stripeA = comm === 'materials' ? '#2c6d99' : comm === 'tools' ? '#b8761c' : '#b8322c';
      const roofBase = comm === 'materials' ? '#36556e' : comm === 'tools' ? '#634a2f' : '#7a332e';
      const roofHi = comm === 'materials' ? '#527c9e' : comm === 'tools' ? '#8c6943' : '#a8473f';
      const stripeB = '#f7efe0';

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
      // Solid oak shop doorway + glowing windows
      px(ctx, x - 9, y - 24, 18, 20, '#3b2416');
      px(ctx, x - 7, y - 22, 14, 18, '#754926');
      px(ctx, x + 3, y - 13, 2, 2, '#f0c858');
      drawWindow(ctx, x - hw + 10, y - 25, 10, 9, lit || (shopPlot?.stock ?? 0) > 0);
      drawWindow(ctx, x + hw - 20, y - 25, 10, 9, lit || (shopPlot?.stock ?? 0) > 0);
      // Striped shopfront cloth awning above door & counter
      px(ctx, x - hw + 4, y - 35, w - 8, 10, '#241612');
      for (let ax = 0; ax < w - 12; ax += 8) {
        px(ctx, x - hw + 6 + ax, y - 34, 8, 8, Math.floor(ax / 8) % 2 === 0 ? stripeA : stripeB);
      }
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
      // Render up to 2 assigned staff/slaves physically in front of the active shop!
      const staffList = shopPlot?.staff ?? [];
      if (staffList.length > 0) {
        drawShopStaffSprite(ctx, staffList[0], x - 18, y + 6, animTime);
      }
      if (staffList.length > 1) {
        drawShopStaffSprite(ctx, staffList[1], x + 19, y + 6, animTime + 1.3);
      }
      drawLabel(ctx, shopPlot?.name ?? st.label ?? 'Toko', x, y + 14, '#fff2b8');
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
  animTime: number
): void {
  const x = Math.round((unit.tx + 0.5) * TILE_SIZE);
  const y = Math.round((unit.ty + 0.5) * TILE_SIZE);
  const bob = Math.sin(animTime * 6 + unit.tx) * 1.5;

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Imperial silver/gold armor & red cape
  ctx.fillStyle = '#a82222';
  ctx.fillRect(x - 6, y - 6 + bob, 12, 12);
  ctx.fillStyle = '#c8d0d8';
  ctx.fillRect(x - 4, y - 7 + bob, 8, 10);
  // Helmet with plume
  ctx.fillStyle = '#e0e6ed';
  ctx.fillRect(x - 4, y - 14 + bob, 8, 7);
  ctx.fillStyle = '#d93829';
  ctx.fillRect(x - 1, y - 17 + bob, 3, 4);
  // Spear
  const sx = unit.facingLeft ? x - 7 : x + 6;
  ctx.fillStyle = '#6e4c2e';
  ctx.fillRect(sx, y - 18 + bob, 2, 24);
  ctx.fillStyle = '#f2f7fc';
  ctx.fillRect(sx - 1, y - 20 + bob, 4, 3);
}

export function drawCaravanSprite(
  ctx: CanvasRenderingContext2D,
  caravan: RegionalCaravan,
  animTime: number
): void {
  const x = Math.round((caravan.tx + 0.5) * TILE_SIZE);
  const y = Math.round((caravan.ty + 0.5) * TILE_SIZE);
  const bump = caravan.status === 'traveling' ? Math.sin(animTime * 9 + caravan.tx) * 1 : 0;

  // Wagon shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x - 16, y + 6, 32, 6);
  // Wooden wagon + canvas canopy
  ctx.fillStyle = '#734a26';
  ctx.fillRect(x - 14, y - 2 + bump, 28, 10);
  ctx.fillStyle = '#ede0c2';
  ctx.fillRect(x - 12, y - 14 + bump, 24, 13);
  ctx.fillStyle = '#d4b483';
  ctx.fillRect(x - 12, y - 14 + bump, 24, 3);
  // Wheels
  ctx.fillStyle = '#2b1a0d';
  ctx.fillRect(x - 11, y + 5, 6, 6);
  ctx.fillRect(x + 5, y + 5, 6, 6);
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
