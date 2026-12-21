import { TILE_SIZE } from './constants';
import type { DemonRealmState, OgreUnit, OgreVillageState } from './types';

export const OGRE_WAR_TARGETS = [
  'Kekaisaran Pusat',
  'Desa Utara',
  'Benteng Barat',
] as const;

export const MAX_OGRE_UNITS = 10;

export function createInitialDemonRealmState(): DemonRealmState {
  return {
    active: false,
    phase: 'idle',
    returnX: 0,
    returnY: 0,
    arenaX: 0,
    arenaY: 0,
    portalReady: false,
    consumeTimer: 0,
  };
}

export function normalizeDemonRealmState(raw: unknown): DemonRealmState {
  const base = createInitialDemonRealmState();
  if (!raw || typeof raw !== 'object') return base;
  const o = raw as Record<string, unknown>;
  const phase =
    o.phase === 'in_realm' ||
    o.phase === 'win_portal' ||
    o.phase === 'consumed_by_smoke' ||
    o.phase === 'demon_ending'
      ? o.phase
      : 'idle';
  // Never trap player mid-cutscene after reloading a save
  const safePhase = phase === 'consumed_by_smoke' ? 'demon_ending' : phase;
  const active = Boolean(o.active) && safePhase !== 'idle';
  return {
    active,
    phase: safePhase,
    returnX: typeof o.returnX === 'number' && Number.isFinite(o.returnX) ? o.returnX : 0,
    returnY: typeof o.returnY === 'number' && Number.isFinite(o.returnY) ? o.returnY : 0,
    arenaX: typeof o.arenaX === 'number' && Number.isFinite(o.arenaX) ? o.arenaX : 0,
    arenaY: typeof o.arenaY === 'number' && Number.isFinite(o.arenaY) ? o.arenaY : 0,
    portalReady: Boolean(o.portalReady) || safePhase === 'win_portal',
    consumeTimer: 0,
  };
}

export function createInitialOgreVillageState(worldW: number, worldH: number): OgreVillageState {
  const tileX = Math.max(8, Math.min(worldW - 10, Math.floor(worldW * 0.16)));
  const tileY = Math.max(8, Math.min(worldH - 10, Math.floor(worldH * 0.78)));
  return {
    x: tileX * TILE_SIZE,
    y: tileY * TILE_SIZE,
    radius: TILE_SIZE * 9,
    hostileToEmpire: true,
    coalitionActive: false,
    kingAlive: true,
    playerIsKing: false,
    captives: 2,
    fleshStock: 6,
    conqueredTerritories: [],
    warActive: false,
    warTarget: null,
    warProgress: 0,
    cauldronCutscene: { active: false, timer: 0, ended: false },
  };
}

export function normalizeOgreVillageState(
  raw: unknown,
  worldW: number,
  worldH: number,
): OgreVillageState {
  const base = createInitialOgreVillageState(worldW, worldH);
  if (!raw || typeof raw !== 'object') return base;
  const o = raw as Record<string, unknown>;
  const cc = (o.cauldronCutscene && typeof o.cauldronCutscene === 'object'
    ? o.cauldronCutscene
    : {}) as Record<string, unknown>;
  const ccActive = Boolean(cc.active);
  const ccEnded = Boolean(cc.ended) || ccActive; // Resume straight to ending panel if mid-cutscene
  return {
    x: typeof o.x === 'number' && Number.isFinite(o.x) ? o.x : base.x,
    y: typeof o.y === 'number' && Number.isFinite(o.y) ? o.y : base.y,
    radius: typeof o.radius === 'number' && Number.isFinite(o.radius) ? o.radius : base.radius,
    hostileToEmpire: typeof o.hostileToEmpire === 'boolean' ? o.hostileToEmpire : true,
    coalitionActive: Boolean(o.coalitionActive),
    kingAlive: typeof o.kingAlive === 'boolean' ? o.kingAlive : true,
    playerIsKing: Boolean(o.playerIsKing),
    captives:
      typeof o.captives === 'number' && Number.isFinite(o.captives)
        ? Math.max(0, Math.floor(o.captives))
        : base.captives,
    fleshStock:
      typeof o.fleshStock === 'number' && Number.isFinite(o.fleshStock)
        ? Math.max(0, Math.floor(o.fleshStock))
        : base.fleshStock,
    conqueredTerritories: Array.isArray(o.conqueredTerritories)
      ? o.conqueredTerritories.filter((t): t is string => typeof t === 'string' && t.length > 0).slice(0, 20)
      : [],
    warActive: Boolean(o.warActive),
    warTarget: typeof o.warTarget === 'string' && o.warTarget.length > 0 ? o.warTarget : null,
    warProgress:
      typeof o.warProgress === 'number' && Number.isFinite(o.warProgress)
        ? Math.max(0, Math.min(100, o.warProgress))
        : 0,
    cauldronCutscene: {
      active: ccActive,
      timer: ccEnded ? 3.6 : 0,
      ended: ccEnded,
    },
  };
}

export function spawnOgreUnits(state: OgreVillageState): OgreUnit[] {
  const units: OgreUnit[] = [];
  if (state.kingAlive) {
    units.push({
      id: 'ogre_king',
      name: 'Raja Ogre Grog',
      role: 'king',
      x: state.x,
      y: state.y - 24,
      homeX: state.x,
      homeY: state.y - 24,
      hp: 460,
      maxHp: 460,
      atk: 26,
      attackCd: 0,
      alive: true,
      facing: 1,
    });
  }
  const guardNames = ['Ogre Penjaga Krog', 'Ogre Penjaga Brak', 'Ogre Jagal Drok', 'Ogre Pemburu Urk'];
  const offsets: Array<[number, number]> = [
    [-92, 16],
    [92, 16],
    [-64, 72],
    [64, 72],
  ];
  for (let i = 0; i < guardNames.length && units.length < MAX_OGRE_UNITS; i++) {
    const [ox, oy] = offsets[i];
    const role: OgreUnit['role'] = i < 2 ? 'guard' : 'raider';
    units.push({
      id: `ogre_${i}`,
      name: guardNames[i],
      role,
      x: state.x + ox,
      y: state.y + oy,
      homeX: state.x + ox,
      homeY: state.y + oy,
      hp: role === 'guard' ? 190 : 155,
      maxHp: role === 'guard' ? 190 : 155,
      atk: role === 'guard' ? 17 : 15,
      attackCd: 0,
      alive: true,
      facing: i % 2 === 0 ? 1 : -1,
    });
  }
  return units;
}

export function drawDemonRealmBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  animTime: number,
): void {
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.42, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  grad.addColorStop(0, '#3b0712');
  grad.addColorStop(0.55, '#190309');
  grad.addColorStop(1, '#070104');
  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle cracked obsidian & crimson mist rings (pooled / zero allocations)
  const pulse = 0.22 + Math.sin(animTime * 2.1) * 0.06;
  ctx.strokeStyle = `rgba(220, 38, 38, ${pulse.toFixed(3)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.52, Math.min(w, h) * 0.34, Math.min(w, h) * 0.22, 0, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 14; i++) {
    const px = ((i * 173 + animTime * (14 + (i % 4) * 5)) % (w + 60)) - 30;
    const py = h - ((i * 97 + animTime * (28 + (i % 3) * 14)) % (h + 40));
    const r = 1.8 + (i % 3) * 1.1;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(248, 113, 113, 0.55)' : 'rgba(251, 146, 60, 0.45)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawReturnPortal(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  animTime: number,
): void {
  ctx.save();
  const outer = 34 + Math.sin(animTime * 4.5) * 4;
  const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, outer);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  g.addColorStop(0.4, 'rgba(56, 189, 248, 0.85)');
  g.addColorStop(0.8, 'rgba(14, 165, 233, 0.4)');
  g.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, outer, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 22, 30, animTime * 0.4, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PORTAL KELUAR', sx, sy - outer - 6);
  ctx.restore();
}

export function drawDemonConsumeCutscene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  px: number,
  py: number,
  progress: number,
  animTime: number,
): void {
  const p = Math.max(0, Math.min(1, progress));
  ctx.save();
  ctx.fillStyle = `rgba(8, 2, 10, ${(0.25 + p * 0.72).toFixed(3)})`;
  ctx.fillRect(0, 0, w, h);

  // Swirling thick black smoke engulfing player
  const count = 18;
  for (let i = 0; i < count; i++) {
    const angle = animTime * (2.6 + (i % 3) * 0.6) + (i * Math.PI * 2) / count;
    const dist = (1 - p * 0.85) * 140 + Math.sin(animTime * 4 + i) * 12;
    const r = 24 + p * 38 + (i % 4) * 8;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(69, 10, 10, 0.78)' : 'rgba(9, 9, 11, 0.86)';
    ctx.beginPath();
    ctx.arc(px + Math.cos(angle) * dist, py + Math.sin(angle) * dist * 0.75, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crimson demonic eyes igniting inside the smoke
  if (p > 0.35) {
    const eyeAlpha = Math.min(1, (p - 0.35) / 0.45);
    ctx.fillStyle = `rgba(239, 68, 68, ${eyeAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(px - 14, py - 10, 7 + p * 4, 3.5 + p * 2, 0.15, 0, Math.PI * 2);
    ctx.ellipse(px + 14, py - 10, 7 + p * 4, 3.5 + p * 2, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fecaca';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(
    p < 0.5 ? 'ASAP HITAM MENELAN TUBUHMU...' : 'JIWAMU BERUBAH MENJADI IBLIS...',
    w * 0.5,
    h * 0.18,
  );
  ctx.restore();
}

export function drawOgreVillageStructures(
  ctx: CanvasRenderingContext2D,
  state: OgreVillageState,
  toSX: (wx: number) => number,
  toSY: (wy: number) => number,
  animTime: number,
): void {
  const cx = toSX(state.x);
  const cy = toSY(state.y);

  ctx.save();
  // Muddy scorched ground patch
  ctx.fillStyle = 'rgba(63, 46, 30, 0.58)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 16, 170, 118, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wooden spiked palisade posts
  ctx.fillStyle = '#4a321f';
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const postX = cx + i * 44;
    ctx.fillRect(postX - 5, cy - 88, 10, 32);
    ctx.fillStyle = '#d6d3d1';
    ctx.beginPath();
    ctx.moveTo(postX - 5, cy - 88);
    ctx.lineTo(postX, cy - 99);
    ctx.lineTo(postX + 5, cy - 88);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4a321f';
  }

  // Bone-crowned Chieftain Hut
  ctx.fillStyle = '#5c3a21';
  ctx.fillRect(cx - 46, cy - 72, 92, 46);
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.moveTo(cx - 56, cy - 70);
  ctx.lineTo(cx, cy - 112);
  ctx.lineTo(cx + 56, cy - 70);
  ctx.closePath();
  ctx.fill();
  // Doorway
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(cx - 14, cy - 52, 28, 26);

  // Giant Iron Cauldron with bubbling fire
  const caulX = cx + 48;
  const caulY = cy + 38;
  const flicker = Math.sin(animTime * 9) * 3;
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.ellipse(caulX, caulY + 14, 19, 6 + flicker * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.arc(caulX, caulY, 17, 0, Math.PI);
  ctx.fill();
  ctx.fillRect(caulX - 17, caulY - 7, 34, 9);
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.ellipse(caulX, caulY - 7, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Captive wooden cage
  const cageX = cx - 84;
  const cageY = cy - 28;
  ctx.strokeStyle = '#78716c';
  ctx.lineWidth = 2;
  ctx.strokeRect(cageX, cageY, 34, 28);
  for (let b = 8; b < 34; b += 8) {
    ctx.beginPath();
    ctx.moveTo(cageX + b, cageY);
    ctx.lineTo(cageX + b, cageY + 28);
    ctx.stroke();
  }

  // Banner label
  ctx.textAlign = 'center';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillStyle = state.playerIsKing ? '#fde047' : state.coalitionActive ? '#86efac' : '#fca5a5';
  ctx.fillText(
    state.playerIsKing ? 'DESA OGRE (MILIKMU)' : state.coalitionActive ? 'DESA OGRE (SEKUTU)' : 'DESA OGRE',
    cx,
    cy - 118,
  );
  ctx.restore();
}

export function drawOgreUnitSprite(
  ctx: CanvasRenderingContext2D,
  unit: OgreUnit,
  sx: number,
  sy: number,
  animTime: number,
): void {
  if (!unit.alive) return;
  const isKing = unit.role === 'king';
  const scale = isKing ? 1.32 : 1.0;
  const bob = Math.sin(animTime * 4 + unit.homeX) * 1.5;

  ctx.save();
  ctx.translate(sx, sy + bob);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 12 * scale, 13 * scale, 5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bulky green-grey ogre body
  ctx.fillStyle = isKing ? '#365314' : '#4d7c0f';
  ctx.beginPath();
  ctx.ellipse(0, -2 * scale, 13 * scale, 14 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Loincloth / belt
  ctx.fillStyle = isKing ? '#7f1d1d' : '#78350f';
  ctx.fillRect(-11 * scale, 4 * scale, 22 * scale, 8 * scale);

  // Head
  ctx.fillStyle = isKing ? '#4d7c0f' : '#65a30d';
  ctx.beginPath();
  ctx.arc(0, -17 * scale, 8.5 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Tusks
  ctx.fillStyle = '#fefce8';
  ctx.fillRect(-5 * scale, -13 * scale, 2.5 * scale, 4 * scale);
  ctx.fillRect(2.5 * scale, -13 * scale, 2.5 * scale, 4 * scale);

  // Eyes
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-4 * scale, -19 * scale, 2.5 * scale, 2.5 * scale);
  ctx.fillRect(1.5 * scale, -19 * scale, 2.5 * scale, 2.5 * scale);

  // Crown for Raja Ogre
  if (isKing) {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-7 * scale, -27 * scale, 14 * scale, 4 * scale);
    ctx.fillRect(-7 * scale, -31 * scale, 3 * scale, 4 * scale);
    ctx.fillRect(-1.5 * scale, -32 * scale, 3 * scale, 5 * scale);
    ctx.fillRect(4 * scale, -31 * scale, 3 * scale, 4 * scale);
  }

  // Heavy club
  ctx.fillStyle = '#57534e';
  ctx.save();
  ctx.translate(12 * scale * unit.facing, -2 * scale);
  ctx.rotate(0.35 * unit.facing);
  ctx.fillRect(-3 * scale, -16 * scale, 6 * scale, 20 * scale);
  ctx.restore();

  // HP bar
  const bw = isKing ? 44 : 30;
  const pct = Math.max(0, Math.min(1, unit.hp / unit.maxHp));
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(-bw / 2, -34 * scale - 6, bw, 4);
  ctx.fillStyle = isKing ? '#facc15' : '#ef4444';
  ctx.fillRect(-bw / 2, -34 * scale - 6, bw * pct, 4);

  ctx.restore();
}

export function drawCauldronCookingCutscene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  progress: number,
  animTime: number,
): void {
  const p = Math.max(0, Math.min(1, progress));
  const cx = w * 0.5;
  const cy = h * 0.58;

  ctx.save();
  // Dark fiery cave backdrop
  const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(w, h) * 0.72);
  bg.addColorStop(0, '#431407');
  bg.addColorStop(0.55, '#1c0a05');
  bg.addColorStop(1, '#090302');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Roaring fire underneath cauldron
  for (let i = -3; i <= 3; i++) {
    const fh = 36 + Math.sin(animTime * 11 + i * 1.4) * 14;
    ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#facc15';
    ctx.beginPath();
    ctx.moveTo(cx + i * 24 - 16, cy + 92);
    ctx.quadraticCurveTo(cx + i * 24, cy + 92 - fh, cx + i * 24 + 16, cy + 92);
    ctx.closePath();
    ctx.fill();
  }

  // Player head/hands trapped inside boiling cauldron
  const sink = p * 22;
  ctx.fillStyle = '#fed7aa';
  ctx.beginPath();
  ctx.arc(cx, cy - 26 + sink, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(cx - 8, cy - 30 + sink, 4, 4);
  ctx.fillRect(cx + 4, cy - 30 + sink, 4, 4);

  // Giant iron cauldron body
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.arc(cx, cy + 16, 86, 0, Math.PI);
  ctx.fill();
  ctx.fillRect(cx - 86, cy - 12, 172, 30);

  // Bubbling red broth rim
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 12, 82, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    const bx = cx - 60 + i * 17;
    const by = cy - 12 + Math.sin(animTime * 7 + i * 2) * 8;
    const br = 5 + Math.abs(Math.sin(animTime * 5 + i)) * 6;
    ctx.fillStyle = 'rgba(252, 165, 165, 0.72)';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rising steam
  for (let i = 0; i < 10; i++) {
    const sx = cx - 65 + i * 14 + Math.sin(animTime * 3 + i) * 12;
    const sy = cy - 40 - ((animTime * 55 + i * 28) % 140);
    ctx.fillStyle = 'rgba(229, 231, 235, 0.22)';
    ctx.beginPath();
    ctx.arc(sx, sy, 18 + (i % 3) * 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Caption
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fed7aa';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(
    p < 0.45
      ? 'KAMU TERTANGKAP OLEH SUKU OGRE!'
      : p < 0.85
        ? 'DIREBUS DI DALAM KAWAH BESI RAKSASA...'
        : 'AJAL MENJEMPUT DI DESA OGRE...',
    cx,
    h * 0.16,
  );
  ctx.restore();
}
