import { TILE_SIZE } from './constants';
import type { BlackMarketSite } from './types';

// Offscreen pre-baked static stall cache keyed by `${kind}_${raided}_${open}` for zero-overhead low-end FPS
const _stallCache = new Map<string, HTMLCanvasElement>();
const STALL_W = 88;
const STALL_H = 72;
// Anchor inside the baked canvas representing the site's center (bx, by)
const STALL_OX = 44;
const STALL_OY = 46;

function getOrBakeBlackMarketStall(kind: BlackMarketSite['kind'], isRaided: boolean, isNightOpen: boolean): HTMLCanvasElement {
  const key = `${kind}_${isRaided ? 1 : 0}_${isNightOpen ? 1 : 0}`;
  const existing = _stallCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = STALL_W;
  canvas.height = STALL_H;
  const c = canvas.getContext('2d');
  if (!c) return canvas;
  c.imageSmoothingEnabled = false;

  const ox = STALL_OX;
  const oy = STALL_OY;

  // Cobblestone / damp shadow mat ground base
  c.fillStyle = isRaided ? 'rgba(84, 24, 28, 0.42)' : 'rgba(18, 13, 26, 0.56)';
  c.fillRect(ox - 36, oy - 14, 72, 34);
  c.fillStyle = 'rgba(42, 34, 52, 0.48)';
  c.fillRect(ox - 30, oy - 10, 60, 26);

  // Wooden tent support poles
  c.fillStyle = '#3b2618';
  c.fillRect(ox - 28, oy - 28, 3, 34);
  c.fillRect(ox + 25, oy - 28, 3, 34);
  c.fillRect(ox - 28, oy - 2, 3, 8);
  c.fillRect(ox + 25, oy - 2, 3, 8);

  // Dark back interior drape (shows closed flaps during daytime or open shadow stall at night)
  c.fillStyle = '#120b18';
  c.fillRect(ox - 25, oy - 18, 50, 22);
  if (!isNightOpen || isRaided) {
    // Lowered canvas curtain flaps (daytime / raided)
    c.fillStyle = isRaided ? '#3d1b20' : '#261d2e';
    c.fillRect(ox - 24, oy - 16, 23, 18);
    c.fillRect(ox + 1, oy - 16, 23, 18);
    c.fillStyle = isRaided ? '#8c3131' : '#3a2c47';
    c.fillRect(ox - 24, oy - 2, 48, 2);
  } else {
    // Subtle dark-market shelf & hanging sacks visible inside at night
    c.fillStyle = '#3c291d';
    c.fillRect(ox - 20, oy - 11, 40, 2);
    c.fillStyle = '#5c4270';
    c.fillRect(ox - 16, oy - 16, 6, 5);
    c.fillStyle = '#8c5e3a';
    c.fillRect(ox - 6, oy - 15, 7, 4);
    c.fillStyle = '#6f2e42';
    c.fillRect(ox + 6, oy - 16, 6, 5);
  }

  // Sloped dark smuggler canopy roof with tattered edge
  const roofMain =
    kind === 'dungeon' ? '#251e34' : kind === 'hidden_cave' ? '#2c2633' : kind === 'goblin_territory' ? '#2e261f' : '#321a28';
  const roofHi =
    kind === 'dungeon' ? '#3a2f52' : kind === 'hidden_cave' ? '#433a4f' : kind === 'goblin_territory' ? '#4a3a2c' : '#52263f';
  const roofTrim = isRaided ? '#b53f3c' : isNightOpen ? '#9c72d9' : '#5b4b69';

  c.fillStyle = '#181020';
  c.fillRect(ox - 31, oy - 30, 62, 16);
  c.fillStyle = roofMain;
  c.fillRect(ox - 30, oy - 29, 60, 14);
  c.fillStyle = roofHi;
  c.fillRect(ox - 28, oy - 27, 56, 5);
  // Subtle cloth stripe pattern
  c.fillStyle = 'rgba(0, 0, 0, 0.22)';
  for (let sx = -24; sx <= 16; sx += 12) {
    c.fillRect(ox + sx, oy - 29, 4, 14);
  }
  // Scalloped trim edge
  c.fillStyle = roofTrim;
  c.fillRect(ox - 30, oy - 15, 60, 2);
  for (let sx = -28; sx <= 24; sx += 8) {
    c.fillRect(ox + sx, oy - 13, 4, 2);
  }

  // Front wooden counter table
  c.fillStyle = '#4f331e';
  c.fillRect(ox - 22, oy - 2, 44, 7);
  c.fillStyle = '#6c472a';
  c.fillRect(ox - 21, oy - 1, 42, 3);
  c.fillStyle = '#2d1c11';
  c.fillRect(ox - 20, oy + 5, 40, 3);
  // Dark cloth runner & tiny ledger/coin pouch on counter
  if (!isRaided && isNightOpen) {
    c.fillStyle = '#5c2640';
    c.fillRect(ox - 7, oy - 1, 14, 7);
    c.fillStyle = '#d4a64c';
    c.fillRect(ox + 10, oy - 2, 4, 3);
    c.fillStyle = '#c4a8e8';
    c.fillRect(ox - 15, oy - 2, 5, 3);
  }

  // Left stacked contraband crates
  c.fillStyle = '#5d3e24';
  c.fillRect(ox - 36, oy + 2, 11, 11);
  c.fillStyle = '#795331';
  c.fillRect(ox - 35, oy + 3, 9, 4);
  c.fillStyle = '#362213';
  c.fillRect(ox - 36, oy + 7, 11, 1);
  c.fillRect(ox - 31, oy + 2, 1, 11);
  // Smaller box on top
  c.fillStyle = '#4d321c';
  c.fillRect(ox - 35, oy - 4, 7, 6);
  c.fillStyle = '#6b4829';
  c.fillRect(ox - 34, oy - 3, 5, 2);

  // Right barrel + crate
  c.fillStyle = '#4b311d';
  c.fillRect(ox + 26, oy + 3, 10, 11);
  c.fillStyle = '#69472b';
  c.fillRect(ox + 27, oy + 4, 8, 9);
  c.fillStyle = '#2a262e';
  c.fillRect(ox + 26, oy + 5, 10, 1);
  c.fillRect(ox + 26, oy + 10, 10, 1);
  // Smuggled sack
  c.fillStyle = '#6e5e48';
  c.fillRect(ox + 18, oy + 6, 7, 7);
  c.fillStyle = '#8b775c';
  c.fillRect(ox + 19, oy + 7, 5, 3);

  // Lantern iron hooks (posts flanking counter)
  c.fillStyle = '#25212b';
  c.fillRect(ox - 27, oy - 12, 2, 3);
  c.fillRect(ox + 25, oy - 12, 2, 3);

  // Raided barricade crossboards
  if (isRaided) {
    c.fillStyle = '#8c2d2d';
    c.fillRect(ox - 22, oy - 10, 44, 3);
    c.fillStyle = '#d9b589';
    c.fillRect(ox - 18, oy - 6, 36, 2);
  }

  _stallCache.set(key, canvas);
  return canvas;
}

/** Exact Y-sort foot baseline of a physical Black Market structure. */
export function getBlackMarketSiteFootY(site: BlackMarketSite): number {
  return Math.floor((site.mapTy + 0.5) * TILE_SIZE) + 10;
}

/**
 * Lightweight AABB collision check against physical Black Market tent/crate footprints.
 * Leaves generous space around the counter so players & Bandit traders never get stuck.
 */
export function isBlackMarketStructureBlocked(
  sites: BlackMarketSite[] | undefined,
  left: number,
  top: number,
  right: number,
  bottom: number
): boolean {
  if (!sites || sites.length === 0) return false;
  for (let i = 0; i < sites.length; i++) {
    const s = sites[i];
    const bx = Math.floor((s.mapTx + 0.5) * TILE_SIZE);
    const by = Math.floor((s.mapTy + 0.5) * TILE_SIZE);
    // Quick reject
    if (right < bx - 38 || left > bx + 38 || bottom < by - 22 || top > by + 16) continue;
    // Tent back & counter body
    if (right > bx - 25 && left < bx + 25 && bottom > by - 16 && top < by + 4) return true;
    // Left crate stack
    if (right > bx - 36 && left < bx - 25 && bottom > by + 1 && top < by + 12) return true;
    // Right barrel
    if (right > bx + 26 && left < bx + 36 && bottom > by + 2 && top < by + 13) return true;
  }
  return false;
}

/**
 * Draws the pre-baked physical Black Market structure plus lightweight dynamic lantern flicker.
 * Strictly integer-snapped (`Math.floor`) for crisp pixel art and fast low-end FPS.
 */
export function drawBlackMarketSiteProps(
  ctx: CanvasRenderingContext2D,
  site: BlackMarketSite,
  animTime: number,
  isNight = true
): void {
  const bx = Math.floor((site.mapTx + 0.5) * TILE_SIZE);
  const by = Math.floor((site.mapTy + 0.5) * TILE_SIZE);
  const isRaided = site.raidedCooldownDays > 0;
  const isNightOpen = isNight && !isRaided;

  const baked = getOrBakeBlackMarketStall(site.kind, isRaided, isNightOpen);
  ctx.drawImage(baked, bx - STALL_OX, by - STALL_OY);

  // Subtle flickering dim lanterns (only dynamic pixels per frame)
  const pulse = 0.55 + 0.45 * Math.sin(animTime * 3.1 + site.mapTx * 1.3);
  if (isRaided) {
    ctx.fillStyle = `rgba(215, 62, 62, ${0.14 + pulse * 0.1})`;
    ctx.fillRect(bx + 19, by - 15, 14, 14);
    ctx.fillStyle = '#ff7272';
    ctx.fillRect(bx + 25, by - 9, 2, 3);
  } else if (isNightOpen) {
    const glowAlpha = 0.14 + pulse * 0.11;
    const lanternColor = site.merchant.fearfulOfGuards ? 'rgba(255, 159, 67,' : 'rgba(176, 112, 245,';
    const coreColor = site.merchant.fearfulOfGuards ? '#ffbd69' : '#e6d1ff';
    // Left dim lantern
    ctx.fillStyle = `${lanternColor} ${glowAlpha.toFixed(2)})`;
    ctx.fillRect(bx - 33, by - 15, 14, 14);
    ctx.fillStyle = coreColor;
    ctx.fillRect(bx - 27, by - 9, 2, 3);
    // Right dim lantern
    ctx.fillStyle = `${lanternColor} ${glowAlpha.toFixed(2)})`;
    ctx.fillRect(bx + 19, by - 15, 14, 14);
    ctx.fillStyle = coreColor;
    ctx.fillRect(bx + 25, by - 9, 2, 3);
  } else {
    // Unlit daytime hanging iron lanterns
    ctx.fillStyle = '#4f4659';
    ctx.fillRect(bx - 27, by - 9, 2, 3);
    ctx.fillRect(bx + 25, by - 9, 2, 3);
  }

  // Compact overhead tag when discovered
  if (site.discovered) {
    ctx.font = 'bold 7px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    const tag = isRaided
      ? 'DIGEREBEK'
      : site.merchant.fearfulOfGuards
        ? 'RAZIA!'
        : isNightOpen
          ? 'PASAR GELAP'
          : 'LAPAK MALAM';
    ctx.fillStyle = '#120a1c';
    ctx.fillText(tag, bx + 1, by - 33);
    ctx.fillStyle = isRaided
      ? '#ff7d7d'
      : site.merchant.fearfulOfGuards
        ? '#ffd166'
        : isNightOpen
          ? '#e0b3ff'
          : '#b7a6c9';
    ctx.fillText(tag, bx, by - 34);
  }
}

/**
 * Draws the player's personal Criminal Hideout when upgraded (level >= 1).
 */
export function drawHideoutProps(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  level: number
): void {
  if (level <= 0) return;
  const x = Math.floor((tx + 0.5) * TILE_SIZE);
  const y = Math.floor((ty + 0.5) * TILE_SIZE);
  const w = 36 + level * 8;
  const hw = Math.floor(w / 2);
  ctx.fillStyle = 'rgba(20, 14, 28, 0.55)';
  ctx.fillRect(x - hw - 4, y - 18, w + 8, 36);
  ctx.fillStyle = '#2d233a';
  ctx.fillRect(x - hw, y - 20, w, 24);
  ctx.fillStyle = '#e0b34c';
  ctx.fillRect(x - hw, y + 2, w, 2);
  ctx.fillStyle = '#140f1c';
  ctx.fillRect(x - 6, y - 8, 12, 12);
  ctx.font = 'bold 7px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#120a1c';
  ctx.fillText(`MARKAS LV.${level}`, x + 1, y - 24);
  ctx.fillStyle = '#ffd97d';
  ctx.fillText(`MARKAS LV.${level}`, x, y - 25);
}
