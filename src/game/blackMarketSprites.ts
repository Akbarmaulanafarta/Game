import { TILE_SIZE } from './constants';
import type { BlackMarketSite } from './types';

/**
 * Draws lightweight hidden Black Market props (dark tent, crates, lantern, subtle signifier)
 * ONLY when within camera bounds to keep frame rate fast.
 */
export function drawBlackMarketSiteProps(
  ctx: CanvasRenderingContext2D,
  site: BlackMarketSite,
  animTime: number
): void {
  const x = Math.round((site.mapTx + 0.5) * TILE_SIZE);
  const y = Math.round((site.mapTy + 0.5) * TILE_SIZE);
  const pulse = 0.55 + 0.45 * Math.sin(animTime * 3.2 + site.mapTx);

  // Subtle dark ground mat / cobblestones
  ctx.fillStyle = site.raidedCooldownDays > 0 ? 'rgba(110, 32, 32, 0.32)' : 'rgba(28, 18, 38, 0.45)';
  ctx.fillRect(x - 30, y - 16, 60, 36);

  // Smuggler tent / cellar roof
  ctx.fillStyle = site.kind === 'dungeon' ? '#2c2238' : site.kind === 'hidden_cave' ? '#362f3d' : '#3a1f2d';
  ctx.fillRect(x - 24, y - 22, 48, 22);
  ctx.fillStyle = '#5c2c44';
  ctx.fillRect(x - 22, y - 20, 44, 6);
  // Roof trim
  ctx.fillStyle = site.raidedCooldownDays > 0 ? '#d94d48' : '#b88aff';
  ctx.fillRect(x - 24, y - 2, 48, 2);

  // Crates & barrels
  ctx.fillStyle = '#6e4a2b';
  ctx.fillRect(x - 26, y + 4, 10, 10);
  ctx.fillStyle = '#4f331c';
  ctx.fillRect(x - 25, y + 6, 8, 2);
  ctx.fillStyle = '#593b24';
  ctx.fillRect(x + 16, y + 5, 10, 10);
  ctx.fillStyle = '#3e2817';
  ctx.fillRect(x + 17, y + 8, 8, 2);

  // Merchant silhouette inside stall
  if (site.raidedCooldownDays <= 0 && !site.merchant.hostile) {
    ctx.fillStyle = '#1b1124';
    ctx.fillRect(x - 6, y - 8, 12, 16);
    ctx.fillStyle = site.merchant.fearfulOfGuards ? '#ff9f43' : '#c7a4ff';
    ctx.fillRect(x - 4, y - 12, 8, 6);
    // Cloak hood eyes
    ctx.fillStyle = site.merchant.fearfulOfGuards ? '#1f120b' : '#ffe89c';
    ctx.fillRect(x - 2, y - 10, 1, 1);
    ctx.fillRect(x + 1, y - 10, 1, 1);
  }

  // Flickering lantern glow
  ctx.fillStyle =
    site.raidedCooldownDays > 0
      ? `rgba(220, 60, 60, ${0.22 + pulse * 0.14})`
      : `rgba(182, 110, 255, ${0.18 + pulse * 0.16})`;
  ctx.beginPath();
  ctx.arc(x + 12, y - 4, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = site.raidedCooldownDays > 0 ? '#ff6b6b' : '#e6ccff';
  ctx.fillRect(x + 10, y - 6, 4, 4);

  // Compact label when discovered
  if (site.discovered) {
    ctx.font = 'bold 7px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    const tag = site.raidedCooldownDays > 0
      ? 'DIGEREBEK'
      : site.merchant.fearfulOfGuards
        ? 'WASPADA'
        : 'PASAR GELAP';
    ctx.fillStyle = '#120a1c';
    ctx.fillText(tag, x + 1, y - 27);
    ctx.fillStyle = site.raidedCooldownDays > 0 ? '#ff7d7d' : site.merchant.fearfulOfGuards ? '#ffd166' : '#e0b3ff';
    ctx.fillText(tag, x, y - 28);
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
  const x = Math.round((tx + 0.5) * TILE_SIZE);
  const y = Math.round((ty + 0.5) * TILE_SIZE);
  const w = 36 + level * 8;
  ctx.fillStyle = 'rgba(20, 14, 28, 0.55)';
  ctx.fillRect(x - w / 2 - 4, y - 18, w + 8, 36);
  ctx.fillStyle = '#2d233a';
  ctx.fillRect(x - w / 2, y - 20, w, 24);
  ctx.fillStyle = '#e0b34c';
  ctx.fillRect(x - w / 2, y + 2, w, 2);
  ctx.fillStyle = '#140f1c';
  ctx.fillRect(x - 6, y - 8, 12, 12);
  ctx.font = 'bold 7px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#120a1c';
  ctx.fillText(`MARKAS LV.${level}`, x + 1, y - 24);
  ctx.fillStyle = '#ffd97d';
  ctx.fillText(`MARKAS LV.${level}`, x, y - 25);
}
