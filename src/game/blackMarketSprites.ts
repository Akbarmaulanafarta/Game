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

/** Pre-baked ruins sprite for demolished / being-cleaned Black Market sites (0 = fresh rubble, 1 = half-cleared, 2 = swept scorch mark). */
function getOrBakeBlackMarketRuins(cleanStage: 0 | 1 | 2): HTMLCanvasElement {
  const key = `ruins_${cleanStage}`;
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

  // Scorched earth & ash crater
  c.fillStyle = 'rgba(20, 14, 16, 0.62)';
  c.fillRect(ox - 36, oy - 12, 72, 32);
  c.fillStyle = '#2d2320';
  c.fillRect(ox - 30, oy - 9, 60, 24);
  c.fillStyle = '#3f322e';
  c.fillRect(ox - 24, oy - 5, 48, 16);

  // Cracked ash patches
  c.fillStyle = '#524944';
  c.fillRect(ox - 18, oy - 2, 12, 6);
  c.fillRect(ox + 6, oy + 1, 14, 7);

  if (cleanStage <= 1) {
    // Fallen shattered wooden beams
    c.fillStyle = '#3b2416';
    c.fillRect(ox - 28, oy + 2, 24, 4);
    c.fillRect(ox + 4, oy - 6, 22, 4);
    c.fillStyle = '#593722';
    c.fillRect(ox - 26, oy + 2, 18, 2);
    c.fillRect(ox + 6, oy - 6, 16, 2);

    // Torn dark canopy rag
    c.fillStyle = '#2a1829';
    c.fillRect(ox - 16, oy - 9, 14, 8);
    c.fillStyle = '#472643';
    c.fillRect(ox - 14, oy - 8, 9, 4);

    // Scattered stone rubble chunks
    c.fillStyle = '#5d5552';
    c.fillRect(ox - 12, oy + 5, 7, 5);
    c.fillRect(ox + 12, oy + 4, 8, 6);
    c.fillRect(ox - 4, oy - 3, 6, 5);
    c.fillStyle = '#7d736e';
    c.fillRect(ox - 11, oy + 5, 5, 2);
    c.fillRect(ox + 13, oy + 4, 5, 2);
  }

  if (cleanStage === 0) {
    // Fresh heavy debris: broken crate planks, smashed barrel, embers
    c.fillStyle = '#4d311b';
    c.fillRect(ox - 34, oy + 4, 9, 7);
    c.fillStyle = '#6f4827';
    c.fillRect(ox - 33, oy + 5, 5, 2);
    c.fillStyle = '#472e1a';
    c.fillRect(ox + 22, oy + 2, 9, 9);
    c.fillStyle = '#272026';
    c.fillRect(ox + 22, oy + 5, 9, 1);

    // Charred broken post stubs
    c.fillStyle = '#29170f';
    c.fillRect(ox - 27, oy - 16, 3, 18);
    c.fillRect(ox + 24, oy - 12, 3, 14);

    // Smoldering ember core patches
    c.fillStyle = '#9a3412';
    c.fillRect(ox - 6, oy + 1, 7, 4);
    c.fillStyle = '#ea580c';
    c.fillRect(ox - 4, oy + 2, 4, 2);
  } else if (cleanStage === 1) {
    // Neat swept rubble pile being cleared
    c.fillStyle = '#635954';
    c.fillRect(ox - 8, oy + 2, 16, 6);
    c.fillStyle = '#847872';
    c.fillRect(ox - 6, oy + 1, 10, 3);
  }

  // Imperial seizure stake & crimson banner (marks cleared or ruined black market)
  c.fillStyle = '#3b2416';
  c.fillRect(ox - 20, oy - 24, 2, 24);
  c.fillStyle = '#991b1b';
  c.fillRect(ox - 18, oy - 23, 10, 7);
  c.fillStyle = '#facc15';
  c.fillRect(ox - 15, oy - 21, 4, 3);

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
    // Walk freely over cleared or ruined debris
    if (s.siteStatus === 'ruined' || s.siteStatus === 'cleaning') continue;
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
 * Draws the pre-baked physical Black Market structure OR animated smoking ruins
 * plus lightweight dynamic lantern flicker, embers, and demolition/cleanup progress bar.
 */
export function drawBlackMarketSiteProps(
  ctx: CanvasRenderingContext2D,
  site: BlackMarketSite,
  animTime: number,
  isNight = true
): void {
  const bx = Math.floor((site.mapTx + 0.5) * TILE_SIZE);
  const by = Math.floor((site.mapTy + 0.5) * TILE_SIZE);
  const status = site.siteStatus ?? (site.raidedCooldownDays > 0 ? 'ruined' : 'active');
  const isRuined = status === 'ruined' || status === 'cleaning';
  const isRaiding = status === 'raiding';
  const isRaided = isRuined || isRaiding || site.raidedCooldownDays > 0;
  const isNightOpen = isNight && !isRaided;

  if (isRuined) {
    const cp = site.cleanupProgress ?? 0;
    const cleanStage: 0 | 1 | 2 = cp >= 85 ? 2 : cp >= 35 ? 1 : 0;
    ctx.drawImage(getOrBakeBlackMarketRuins(cleanStage), bx - STALL_OX, by - STALL_OY);

    // Animated rising dark smoke puffs & glowing embers from fresh rubble
    if (cleanStage <= 1) {
      const smokeCount = cleanStage === 0 ? 4 : 2;
      for (let i = 0; i < smokeCount; i++) {
        const life = (animTime * (0.42 + i * 0.08) + i * 0.37 + site.mapTx * 0.13) % 1;
        const sx = Math.floor(bx - 12 + i * 8 + Math.sin(animTime * 1.9 + i * 2.1) * 4);
        const sy = Math.floor(by + 2 - life * (cleanStage === 0 ? 34 : 20));
        const sz = Math.floor(4 + life * 6);
        const alpha = (1 - life) * (cleanStage === 0 ? 0.52 : 0.34);
        ctx.fillStyle = `rgba(42, 36, 40, ${alpha.toFixed(2)})`;
        ctx.fillRect(sx, sy, sz, Math.floor(sz * 0.75));
      }
    }
    if (cleanStage === 0) {
      for (let e = 0; e < 3; e++) {
        const el = (animTime * (0.9 + e * 0.25) + e * 0.41) % 1;
        const ex = Math.floor(bx - 6 + e * 7 + Math.sin(animTime * 5 + e * 3) * 3);
        const ey = Math.floor(by + 3 - el * 24);
        ctx.fillStyle = e % 2 === 0 ? '#fb923c' : '#fde047';
        ctx.fillRect(ex, ey, 2, 2);
      }
    }
    // Dust kicking animation while Imperial workers clear rubble
    if (status === 'cleaning' && cleanStage < 2) {
      for (let d = 0; d < 3; d++) {
        const dl = (animTime * 1.5 + d * 0.33) % 1;
        const dx = Math.floor(bx - 16 + d * 15 + Math.cos(animTime * 3 + d) * 4);
        const dy = Math.floor(by + 6 - dl * 10);
        const a = (1 - dl) * 0.55;
        ctx.fillStyle = `rgba(214, 198, 174, ${a.toFixed(2)})`;
        ctx.fillRect(dx, dy, 4, 3);
      }
    }
  } else {
    // Subtle shake while Imperial soldiers & patrol are actively demolishing the stall
    const shakeX = isRaiding ? Math.round(Math.sin(animTime * 38) * 1.5) : 0;
    const baked = getOrBakeBlackMarketStall(site.kind, isRaided, isNightOpen);
    ctx.drawImage(baked, bx - STALL_OX + shakeX, by - STALL_OY);

    // Subtle flickering dim lanterns (only dynamic pixels per frame)
    const pulse = 0.55 + 0.45 * Math.sin(animTime * 3.1 + site.mapTx * 1.3);
    if (isRaiding) {
      ctx.fillStyle = `rgba(239, 68, 68, ${0.22 + pulse * 0.14})`;
      ctx.fillRect(bx - 26 + shakeX, by - 22, 52, 26);
      // Flying demolition sparks
      for (let sp = 0; sp < 3; sp++) {
        const sl = (animTime * 2.2 + sp * 0.31) % 1;
        const sx = Math.floor(bx - 14 + sp * 14 + Math.sin(animTime * 8 + sp) * 6);
        const sy = Math.floor(by - 8 - sl * 18);
        ctx.fillStyle = sp === 1 ? '#fef08a' : '#f97316';
        ctx.fillRect(sx, sy, 2, 2);
      }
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
  }

  // Mini demolition/cleanup bar when active
  if (isRaiding) {
    const ratio = Math.max(0, Math.min(1, (site.ruinHp ?? 100) / 100));
    ctx.fillStyle = '#1f1212';
    ctx.fillRect(bx - 18, by - 28, 36, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(bx - 17, by - 27, Math.round(34 * ratio), 2);
  } else if (status === 'cleaning') {
    const ratio = Math.max(0, Math.min(1, (site.cleanupProgress ?? 0) / 100));
    ctx.fillStyle = '#1f1a12';
    ctx.fillRect(bx - 18, by - 28, 36, 4);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(bx - 17, by - 27, Math.round(34 * ratio), 2);
  }

  // Compact overhead tag when discovered or ruined
  if (site.discovered || isRuined || isRaiding) {
    ctx.font = 'bold 7px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    const tag = isRaiding
      ? 'DIGEREBEK!'
      : status === 'cleaning'
        ? 'DIBERSIHKAN'
        : isRuined
          ? 'PUING-PUING'
          : site.merchant.fearfulOfGuards
            ? 'RAZIA!'
            : isNightOpen
              ? 'PASAR GELAP'
              : 'LAPAK MALAM';
    const tagY = isRuined ? by - 28 : by - 34;
    ctx.fillStyle = '#120a1c';
    ctx.fillText(tag, bx + 1, tagY + 1);
    ctx.fillStyle = isRaiding
      ? '#ff5f5f'
      : status === 'cleaning'
        ? '#fcd34d'
        : isRuined
          ? '#fb923c'
          : site.merchant.fearfulOfGuards
            ? '#ffd166'
            : isNightOpen
              ? '#e0b3ff'
              : '#b7a6c9';
    ctx.fillText(tag, bx, tagY);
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
