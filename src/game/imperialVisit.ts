import { TILE_SIZE } from './constants';
import type { OfficialGuardUnit, OfficialVisitState } from './types';
import { NPC_WALK_MOVE_THRESHOLD, moveSmoothWithSteering, updateWalkAnim } from './walkAnim';
import { drawUnifiedVillagerSprite, type UnifiedVillagerDrawParams } from './worldPopulation';

const _offGuardDrawScratch: UnifiedVillagerDrawParams = {
  role: 'guard',
  isChild: false,
  isElder: false,
  skinColor: '#e5bc96',
  hairColor: '#3a2b20',
  tunicColor: '#25528a',
  pantsColor: '#28364a',
  accentColor: '#dce6f2',
  badgeColor: '#f0c858',
  facing: 'down',
  moving: false,
  animTime: 0,
  phaseOffset: 0,
  roleOverlay: 'imperial_guard',
  overlayAccent: '#d93829',
};

const OFFICIAL_NAMES = [
  'Baron Mahendra',
  'Adipati Danu',
  'Komisaris Kartika',
  'Inspektur Wirya',
  'Tuan Prawira',
  'Nyonya Sinta',
];

const OFFICIAL_TITLES = [
  'Pemungut Pajak Agung',
  'Utusan Bendahara Ibu Kota',
  'Inspektur Upeti Desa',
  'Pejabat Bea & Cukai',
];

const CORRUPT_CLUES = [
  'Tercatat menyisihkan 40% pajak desa ke peti pribadinya dan memeras petani miskin.',
  'Saku jubahnya menggembung koin suap; surat perintah pajaknya bertanda tangan palsu.',
  'Warga berbisik dia menjual jatah gandum darurat ke pasar gelap bulan lalu.',
  'Mengancam menyita lahan warga bila tidak membayar upeti "keamanan" ganda.',
];

const HONEST_CLUES = [
  'Membawa pembukuan pajak resmi bersegel emas dan memotong beban warga yang gagal panen.',
  'Mendengar keluhan warga dengan sabar dan menolak hadiah koin dari pedagang besar.',
  'Catatan audit menunjukkan seluruh upeti disalurkan penuh ke kas pembangunan jalan.',
];

export function createOfficialVisit(
  villageTx: number,
  villageTy: number,
  day: number,
  forceCorrupt?: boolean
): OfficialVisitState {
  const cx = (villageTx + 0.5) * TILE_SIZE;
  const cy = (villageTy + 1.5) * TILE_SIZE;
  const idx = (day + Math.floor(Math.random() * OFFICIAL_NAMES.length)) % OFFICIAL_NAMES.length;
  const name = OFFICIAL_NAMES[idx];
  const title = OFFICIAL_TITLES[day % OFFICIAL_TITLES.length];
  // Bias ~68% toward corrupt officials so stealth justice event feels rewarding
  const isCorrupt = forceCorrupt !== undefined ? forceCorrupt : Math.random() < 0.68;
  const corruption = isCorrupt
    ? 68 + Math.floor(Math.random() * 29) // 68..96 (high corruption)
    : 12 + Math.floor(Math.random() * 34); // 12..45 (honest/strict)
  const cluePool = isCorrupt ? CORRUPT_CLUES : HONEST_CLUES;
  const clueLine = cluePool[Math.floor(Math.random() * cluePool.length)];
  const guardCount = Math.random() < 0.55 ? 2 : 1;
  const guards: OfficialGuardUnit[] = [];
  for (let i = 0; i < guardCount; i++) {
    const gx = cx + (i === 0 ? -36 : 36);
    const gy = cy + 16;
    guards.push({
      id: `off_g_${day}_${i}`,
      x: gx,
      y: gy,
      hp: 105,
      maxHp: 105,
      facingLeft: false,
      walkPhase: i * 1.4,
      isMoving: false,
      atkCd: 0,
      stuckTimer: 0,
      lastX: gx,
      lastY: gy,
    });
  }
  return {
    active: true,
    id: `off_${day}_${Math.floor(Math.random() * 999)}`,
    name,
    title,
    corruption,
    taxDemandGold: isCorrupt ? 120 + Math.floor(Math.random() * 80) : 30 + Math.floor(Math.random() * 25),
    clueLine,
    x: cx,
    y: cy,
    hp: 95,
    maxHp: 95,
    hurtTimer: 0,
    facingLeft: false,
    walkPhase: 0,
    isMoving: false,
    phase: 'plaza',
    phaseTimer: 26,
    durationLeft: 185,
    targetX: cx,
    targetY: cy,
    guards,
    spawnDay: day,
    nextEligibleDay: day + 3,
    dead: false,
    alarmTriggered: false,
    talkedCount: 0,
  };
}

export function ensureOfficialVisit(raw: unknown): OfficialVisitState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<OfficialVisitState>;
  if (typeof obj.name !== 'string') return null;
  return {
    active: Boolean(obj.active) && !obj.dead,
    id: typeof obj.id === 'string' ? obj.id : 'off_legacy',
    name: obj.name,
    title: typeof obj.title === 'string' ? obj.title : 'Pejabat Kekaisaran',
    corruption: typeof obj.corruption === 'number' ? Math.max(0, Math.min(100, obj.corruption)) : 50,
    taxDemandGold: typeof obj.taxDemandGold === 'number' ? Math.max(0, obj.taxDemandGold) : 50,
    clueLine: typeof obj.clueLine === 'string' ? obj.clueLine : 'Membawa dokumen pajak Kekaisaran.',
    x: Number.isFinite(obj.x) ? (obj.x as number) : 0,
    y: Number.isFinite(obj.y) ? (obj.y as number) : 0,
    hp: Number.isFinite(obj.hp) ? Math.max(0, obj.hp as number) : 95,
    maxHp: Number.isFinite(obj.maxHp) ? Math.max(1, obj.maxHp as number) : 95,
    hurtTimer: 0,
    facingLeft: Boolean(obj.facingLeft),
    walkPhase: Number.isFinite(obj.walkPhase) ? (obj.walkPhase as number) : 0,
    isMoving: false,
    phase: obj.phase === 'edge' ? 'edge' : 'plaza',
    phaseTimer: Number.isFinite(obj.phaseTimer) ? (obj.phaseTimer as number) : 20,
    durationLeft: Number.isFinite(obj.durationLeft) ? (obj.durationLeft as number) : 120,
    targetX: Number.isFinite(obj.targetX) ? (obj.targetX as number) : (obj.x ?? 0),
    targetY: Number.isFinite(obj.targetY) ? (obj.targetY as number) : (obj.y ?? 0),
    guards: Array.isArray(obj.guards) ? obj.guards.slice(0, 2) : [],
    spawnDay: typeof obj.spawnDay === 'number' ? obj.spawnDay : 1,
    nextEligibleDay: typeof obj.nextEligibleDay === 'number' ? obj.nextEligibleDay : 4,
    dead: Boolean(obj.dead),
    alarmTriggered: Boolean(obj.alarmTriggered),
    talkedCount: typeof obj.talkedCount === 'number' ? obj.talkedCount : 0,
  };
}

export function getOfficialCorruptionLabel(corruption: number): string {
  if (corruption >= 80) return 'Sangat Korup & Kejam';
  if (corruption >= 65) return 'Korup / Rakus Pajak';
  if (corruption >= 40) return 'Meragukan';
  return 'Jujur & Berintegritas';
}

export function getOfficialDialogueText(off: OfficialVisitState): string {
  const status = getOfficialCorruptionLabel(off.corruption);
  if (off.corruption >= 65) {
    return `"Hmph, desa ini lambat menyetor upeti! Siapkan ${off.taxDemandGold}g sebelum aku pergi." [Status: ${status} (${off.corruption}%) — ${off.clueLine}]`;
  }
  return `"Salam, warga desa. Aku datang memeriksa ketertiban pajak (${off.taxDemandGold}g) dan mendengar keluhan kalian." [Status: ${status} (${off.corruption}%) — ${off.clueLine}]`;
}

export function stepOfficialVisit(
  visit: OfficialVisitState,
  dt: number,
  villageTx: number,
  villageTy: number,
  isSolidAt: (wx: number, wy: number) => boolean,
  isRoadAt?: (wx: number, wy: number) => boolean
): boolean {
  if (!visit.active || visit.dead) return false;
  const safeDt = dt > 0 ? (dt > 0.05 ? 0.05 : dt) : 0;
  visit.durationLeft -= dt;
  if (visit.hurtTimer > 0) visit.hurtTimer = Math.max(0, visit.hurtTimer - dt);

  if (visit.durationLeft <= 0) {
    visit.active = false;
    return false;
  }

  const plazaX = (villageTx + 0.5) * TILE_SIZE;
  const plazaY = (villageTy + 1.5) * TILE_SIZE;

  // Alternate between plaza welcome carpet and quieter village edge (allows stealth opportunity)
  visit.phaseTimer -= dt;
  if (visit.phaseTimer <= 0) {
    if (visit.phase === 'plaza') {
      visit.phase = 'edge';
      visit.phaseTimer = 22 + Math.random() * 14;
      const side = Math.random() < 0.5 ? -1 : 1;
      visit.targetX = plazaX + side * (TILE_SIZE * 7.8);
      visit.targetY = plazaY + (Math.random() - 0.5) * (TILE_SIZE * 5.2);
    } else {
      visit.phase = 'plaza';
      visit.phaseTimer = 24 + Math.random() * 12;
      visit.targetX = plazaX + (Math.random() - 0.5) * 38;
      visit.targetY = plazaY + (Math.random() - 0.5) * 24;
    }
  }

  // Move official smoothly toward target with full collision sliding & road bias
  const dx = visit.targetX - visit.x;
  const dy = visit.targetY - visit.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 8) {
    const sp = visit.phase === 'edge' ? 38 : 30;
    const prevX = visit.x;
    const moved = moveSmoothWithSteering(visit, visit.targetX, visit.targetY, sp, safeDt, {
      isSolidAt,
      isRoadAt,
      lookAhead: 20,
    });
    if (moved) {
      if (Math.abs(visit.x - prevX) > 0.05) visit.facingLeft = visit.x < prevX;
      visit.walkPhase += safeDt * 7.2;
    }
    visit.isMoving = moved;
  } else {
    visit.isMoving = false;
  }

  // Escort guards linger near plaza while official inspects village edge (~50% chance to separate briefly!)
  for (let i = 0; i < visit.guards.length; i++) {
    const g = visit.guards[i];
    if (g.atkCd > 0) g.atkCd = Math.max(0, g.atkCd - dt);
    const guardAnchorX =
      visit.phase === 'edge' && i === 0 ? plazaX - 28 : visit.x + (i === 0 ? -36 : 36);
    const guardAnchorY =
      visit.phase === 'edge' && i === 0 ? plazaY + 18 : visit.y + 16;
    const gdx = guardAnchorX - g.x;
    const gdy = guardAnchorY - g.y;
    const gDist = Math.hypot(gdx, gdy);
    if (gDist > 12) {
      moveSmoothWithSteering(g, guardAnchorX, guardAnchorY, 38, safeDt, {
        isSolidAt,
        isRoadAt,
        lookAhead: 20,
      });
    }
    updateWalkAnim(g, g.x, g.y, 0, {
      threshold: NPC_WALK_MOVE_THRESHOLD,
      facingFallback: g.facingLeft ? 'left' : 'right',
    });
    g.walkPhase = g.walkAnimTime ?? g.walkPhase;
    if (g.facing === 'left') g.facingLeft = true;
    else if (g.facing === 'right') g.facingLeft = false;
    // Lightweight anti-stuck nudge
    const moved = Math.hypot(g.x - g.lastX, g.y - g.lastY);
    if (moved < 3 && gDist > 26) {
      g.stuckTimer += dt;
      if (g.stuckTimer > 2.8) {
        g.stuckTimer = 0;
        g.x = guardAnchorX;
        g.y = guardAnchorY;
      }
    } else {
      g.stuckTimer = 0;
      g.lastX = g.x;
      g.lastY = g.y;
    }
  }

  return true;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Pre-baked static festival carpet, welcoming floor petals & corner poles canvas (cached once — zero runtime overhead!)
let _festCarpetCache: HTMLCanvasElement | null = null;

function getFestivalCarpetCanvas(): HTMLCanvasElement {
  if (_festCarpetCache) return _festCarpetCache;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 104;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  // Crimson woven welcome carpet with gold border trim
  px(g, 24, 34, 112, 46, '#2b1812');
  px(g, 26, 36, 108, 42, '#9e2629');
  px(g, 30, 40, 100, 34, '#b83535');
  // Gold embroidered border + corner tassels
  px(g, 28, 38, 104, 2, '#e3be54');
  px(g, 28, 74, 104, 2, '#e3be54');
  px(g, 28, 38, 2, 38, '#e3be54');
  px(g, 130, 38, 2, 38, '#e3be54');
  for (let tx = 36; tx <= 124; tx += 14) {
    px(g, tx, 55, 6, 4, '#d9ad48');
  }
  // Gold corner fringes along left & right edges
  for (let fy = 40; fy <= 70; fy += 6) {
    px(g, 22, fy, 2, 3, '#e3be54');
    px(g, 136, fy, 2, 3, '#e3be54');
  }
  // Subtle welcoming flower petals scattered flat around the carpet edges (ground layer only)
  const petalCoords: [number, number, string][] = [
    [18, 42, '#f7a6b8'], [20, 62, '#ffe07d'], [14, 78, '#ff9aa8'],
    [140, 44, '#ffe07d'], [142, 60, '#f7a6b8'], [146, 76, '#ff9aa8'],
    [34, 83, '#f7a6b8'], [56, 84, '#ffe07d'], [80, 85, '#fff3d6'],
    [104, 84, '#f7a6b8'], [126, 83, '#ffe07d'],
    [42, 30, '#ffe07d'], [78, 29, '#f7a6b8'], [114, 30, '#fff3d6'],
  ];
  for (const [fx, fy, col] of petalCoords) {
    px(g, fx, fy, 2, 2, col);
    px(g, fx + 2, fy + 1, 1, 1, '#f0d8a8');
  }
  // Small welcoming floor floral mats flanking the carpet corners
  for (const [mx, my] of [[18, 34], [136, 34], [18, 74], [136, 74]]) {
    px(g, mx, my, 6, 6, '#3a6b35');
    px(g, mx + 1, my + 1, 2, 2, '#f26a7f');
    px(g, mx + 3, my + 3, 2, 2, '#ffd859');
  }
  // Four corner bamboo poles for festive umbul-umbul banners
  for (const [bx, by] of [[14, 12], [140, 12], [14, 70], [140, 70]]) {
    px(g, bx, by, 4, 28, '#3d2817');
    px(g, bx + 1, by, 2, 26, '#9c6e3b');
    px(g, bx - 1, by - 2, 6, 3, '#e3be54');
  }
  _festCarpetCache = c;
  return c;
}

/** Draws temporary lightweight festival welcome carpet & decorations on the ground layer (strictly below all entities). */
export function drawFestivalDecorations(
  ctx: CanvasRenderingContext2D,
  centerWorldX: number,
  centerWorldY: number,
  animTime: number,
  isNight: boolean
): void {
  const x = Math.floor(centerWorldX);
  const y = Math.floor(centerWorldY);
  if (typeof document !== 'undefined') {
    const cache = getFestivalCarpetCanvas();
    ctx.drawImage(cache, x - 80, y - 52);
  }
  // Lightweight animated umbul-umbul pennant strings & warm lanterns framing the north edge behind entities
  const sway = Math.round(Math.sin(animTime * 3.2) * 1.5);
  px(ctx, x - 64, y - 34, 128, 1, '#5e4026');
  const flagCols = ['#e63b47', '#ffd159', '#3ba3d9', '#f28735', '#74c752'];
  for (let i = 0; i < 8; i++) {
    const fx = x - 58 + i * 16;
    const fy = y - 33 + Math.round(Math.sin((i / 7) * Math.PI) * 5);
    px(ctx, fx, fy, 7, 7, '#241612');
    px(ctx, fx + 1, fy + 1, 5, 5, flagCols[i % flagCols.length]);
    if (i % 2 === 0) {
      px(ctx, fx + 1, fy + 7 + (sway > 0 ? 1 : 0), 5, 6, '#2b1e16');
      px(ctx, fx + 2, fy + 8 + (sway > 0 ? 1 : 0), 3, 4, isNight ? '#ffdf78' : '#ffe8a3');
    }
  }
}

export function drawImperialOfficialSprite(
  ctx: CanvasRenderingContext2D,
  off: OfficialVisitState,
  sx: number,
  sy: number,
  animTime: number
): void {
  const x = Math.round(sx);
  const y = Math.round(sy);
  const stride = off.isMoving ? Math.round(Math.sin(off.walkPhase) * 2) : 0;
  const bob = off.isMoving ? Math.abs(stride) : Math.round(Math.sin(animTime * 2.5) * 0.6);
  const flash = off.hurtTimer > 0;

  px(ctx, x - 8, y - 2, 16, 5, 'rgba(12,10,8,0.34)');
  // Outlined noble silhouette
  px(ctx, x - 7, y - 24 - bob, 14, 22, '#241612');
  // Boots with walk stride
  px(ctx, x - 5, y - 4 + stride, 4, 4, '#2e1d14');
  px(ctx, x + 1, y - 4 - stride, 4, 4, '#2e1d14');
  // Ornate crimson & gold official robe
  px(ctx, x - 6, y - 16 - bob, 12, 12, flash ? '#ffffff' : '#7a1f36');
  px(ctx, x - 1, y - 16 - bob, 2, 12, '#e8c456');
  px(ctx, x - 6, y - 16 - bob, 12, 3, '#d9ad43');
  // Head & official silk hat
  px(ctx, x - 4, y - 22 - bob, 8, 6, flash ? '#ffffff' : '#e8be98');
  px(ctx, x - 6, y - 26 - bob, 12, 4, '#261b2e');
  px(ctx, x - 4, y - 28 - bob, 8, 3, '#3b2947');
  px(ctx, x - 2, y - 27 - bob, 4, 2, '#f0cc5b');
  // Eyes
  px(ctx, x - 2, y - 20 - bob, 1, 2, '#1f1512');
  px(ctx, x + 2, y - 20 - bob, 1, 2, '#1f1512');
  // Tax scroll ledger held at side
  const side = off.facingLeft ? -9 : 6;
  px(ctx, x + side, y - 14 - bob, 4, 6, '#f5ebd1');
  px(ctx, x + side + 1, y - 12 - bob, 2, 2, '#c93832');
  // Subtle corruption indicator dot only if player already talked & noticed clues
  if (off.talkedCount > 0) {
    px(ctx, x - 2, y - 34 - bob, 4, 4, off.corruption >= 65 ? '#e6423d' : '#58c973');
  }
  // Tiny HP bar when injured
  if (off.hp < off.maxHp) {
    const pct = Math.max(0, Math.min(1, off.hp / off.maxHp));
    px(ctx, x - 9, y - 31, 18, 3, '#1e1410');
    px(ctx, x - 8, y - 30, Math.round(16 * pct), 1, '#f26060');
  }
}

export function drawOfficialGuardSprite(
  ctx: CanvasRenderingContext2D,
  g: OfficialGuardUnit,
  sx: number,
  sy: number,
  animTime = 0,
  showLabel = false
): void {
  const x = Math.floor(sx);
  const footY = Math.floor(sy) + 3;
  const s = _offGuardDrawScratch;
  s.facing = g.facing ?? (g.facingLeft ? 'left' : 'down');
  s.moving = Boolean(g.isMoving);
  s.walkPhase = g.walkAnimTime ?? g.walkPhase ?? 0;
  s.animTime = animTime;
  s.name = showLabel ? 'Pengawal' : undefined;
  drawUnifiedVillagerSprite(ctx, s, x, footY, animTime, false, showLabel, 0, 0);
}
