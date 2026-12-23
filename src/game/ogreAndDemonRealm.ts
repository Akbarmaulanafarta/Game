import { TILE_SIZE } from './constants';
import type { DemonRealmState, OgreUnit, OgreVillageEntry, OgreVillageState } from './types';

export const OGRE_WAR_TARGETS = [
  'Benteng Barat',
  'Desa Utara',
  'Kekaisaran Pusat',
] as const;

export const OGRE_TARGET_DEFENSE: Record<string, number> = {
  'Benteng Barat': 520,
  'Desa Utara': 360,
  'Kekaisaran Pusat': 980,
};

export const MAX_OGRE_UNITS = 15;
export const CAULDRON_CUTSCENE_DURATION = 4.2;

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

export function createDefaultOgreVillages(worldW: number, worldH: number, primaryX?: number, primaryY?: number): OgreVillageEntry[] {
  const clampX = (tx: number) => Math.max(10, Math.min(worldW - 12, Math.floor(tx))) * TILE_SIZE;
  const clampY = (ty: number) => Math.max(10, Math.min(worldH - 12, Math.floor(ty))) * TILE_SIZE;
  const pX = typeof primaryX === 'number' && Number.isFinite(primaryX) && primaryX > 0 ? primaryX : clampX(worldW * 0.16);
  const pY = typeof primaryY === 'number' && Number.isFinite(primaryY) && primaryY > 0 ? primaryY : clampY(worldH * 0.78);

  return [
    {
      id: 'ogre_iron_swamp',
      name: 'Desa Ogre Rawa Besi',
      chiefName: 'Raja Ogre Grog',
      x: pX,
      y: pY,
      radius: TILE_SIZE * 9,
      hostileToEmpire: true,
      coalitionActive: false,
      kingAlive: true,
      playerIsKing: false,
      captives: 2,
      fleshStock: 6,
      barracksBuilt: false,
      trainingLevel: 0,
      regularTroops: 8,
      trainedTroops: 0,
      morale: 65,
      defeated: false,
      rivalryTargets: ['ogre_black_fang', 'ogre_red_crater'],
      warWins: 0,
    },
    {
      id: 'ogre_black_fang',
      name: 'Desa Ogre Taring Hitam',
      chiefName: 'Raja Ogre Urzog',
      x: clampX(worldW * 0.22),
      y: clampY(worldH * 0.22),
      radius: TILE_SIZE * 9,
      hostileToEmpire: true,
      coalitionActive: false,
      kingAlive: true,
      playerIsKing: false,
      captives: 3,
      fleshStock: 5,
      barracksBuilt: false,
      trainingLevel: 0,
      regularTroops: 10,
      trainedTroops: 2,
      morale: 70,
      defeated: false,
      rivalryTargets: ['ogre_iron_swamp', 'ogre_red_crater'],
      warWins: 0,
    },
    {
      id: 'ogre_red_crater',
      name: 'Desa Ogre Kawah Merah',
      chiefName: 'Raja Ogre Krag',
      x: clampX(worldW * 0.78),
      y: clampY(worldH * 0.76),
      radius: TILE_SIZE * 9,
      hostileToEmpire: true,
      coalitionActive: false,
      kingAlive: true,
      playerIsKing: false,
      captives: 4,
      fleshStock: 7,
      barracksBuilt: true,
      trainingLevel: 1,
      regularTroops: 11,
      trainedTroops: 4,
      morale: 76,
      defeated: false,
      rivalryTargets: ['ogre_iron_swamp', 'ogre_black_fang'],
      warWins: 0,
    },
  ];
}

export function computeOgreVillagePower(v: OgreVillageEntry): number {
  const regPower = v.regularTroops * 16;
  const trainedPower = v.trainedTroops * (44 + v.trainingLevel * 12);
  const barracksBonus = v.barracksBuilt ? 65 : 0;
  const kingBonus = v.kingAlive || v.playerIsKing ? 80 : 0;
  const moraleMul = 0.75 + Math.max(0, Math.min(100, v.morale)) / 200;
  return Math.round((regPower + trainedPower + barracksBonus + kingBonus) * moraleMul);
}

export function computeTotalPlayerOgrePower(state: OgreVillageState): number {
  const villages = state.villages ?? [];
  let total = 0;
  for (const v of villages) {
    if (!v.defeated && (v.playerIsKing || v.coalitionActive)) {
      total += computeOgreVillagePower(v);
    }
  }
  return total;
}

export function getSelectedOgreVillage(state: OgreVillageState): OgreVillageEntry | undefined {
  const villages = state.villages ?? [];
  if (villages.length === 0) return undefined;
  return villages.find((v) => v.id === state.selectedVillageId) ?? villages[0];
}

export function createInitialOgreVillageState(worldW: number, worldH: number): OgreVillageState {
  const villages = createDefaultOgreVillages(worldW, worldH);
  const primary = villages[0];
  return {
    x: primary.x,
    y: primary.y,
    radius: primary.radius,
    hostileToEmpire: true,
    coalitionActive: false,
    kingAlive: true,
    playerIsKing: false,
    captives: primary.captives,
    fleshStock: primary.fleshStock,
    conqueredTerritories: [],
    warActive: false,
    warTarget: null,
    warProgress: 0,
    cauldronCutscene: { active: false, timer: 0, ended: false },
    villages,
    selectedVillageId: primary.id,
    activeRivalryWar: null,
    lastWarResult: null,
    empireDefensePower: OGRE_TARGET_DEFENSE['Kekaisaran Pusat'],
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
  const primaryX = typeof o.x === 'number' && Number.isFinite(o.x) ? o.x : base.x;
  const primaryY = typeof o.y === 'number' && Number.isFinite(o.y) ? o.y : base.y;

  const defaultVillages = createDefaultOgreVillages(worldW, worldH, primaryX, primaryY);
  let villages: OgreVillageEntry[];
  if (Array.isArray(o.villages) && o.villages.length > 0) {
    villages = defaultVillages.map((dv) => {
      const found = (o.villages as unknown[]).find(
        (x) => x && typeof x === 'object' && (x as Record<string, unknown>).id === dv.id,
      ) as Record<string, unknown> | undefined;
      if (!found) return dv;
      return {
        ...dv,
        x: typeof found.x === 'number' && Number.isFinite(found.x) ? found.x : dv.x,
        y: typeof found.y === 'number' && Number.isFinite(found.y) ? found.y : dv.y,
        hostileToEmpire: typeof found.hostileToEmpire === 'boolean' ? found.hostileToEmpire : true,
        coalitionActive: Boolean(found.playerIsKing),
        kingAlive: typeof found.kingAlive === 'boolean' ? found.kingAlive : dv.kingAlive,
        playerIsKing: Boolean(found.playerIsKing),
        captives: typeof found.captives === 'number' && Number.isFinite(found.captives) ? Math.max(0, Math.floor(found.captives)) : dv.captives,
        fleshStock: typeof found.fleshStock === 'number' && Number.isFinite(found.fleshStock) ? Math.max(0, Math.floor(found.fleshStock)) : dv.fleshStock,
        barracksBuilt: Boolean(found.barracksBuilt ?? dv.barracksBuilt),
        trainingLevel: typeof found.trainingLevel === 'number' && Number.isFinite(found.trainingLevel) ? Math.max(0, Math.min(5, Math.floor(found.trainingLevel))) : dv.trainingLevel,
        regularTroops: typeof found.regularTroops === 'number' && Number.isFinite(found.regularTroops) ? Math.max(0, Math.floor(found.regularTroops)) : dv.regularTroops,
        trainedTroops: typeof found.trainedTroops === 'number' && Number.isFinite(found.trainedTroops) ? Math.max(0, Math.floor(found.trainedTroops)) : dv.trainedTroops,
        morale: typeof found.morale === 'number' && Number.isFinite(found.morale) ? Math.max(10, Math.min(100, Math.floor(found.morale))) : dv.morale,
        defeated: Boolean(found.defeated),
        warWins: typeof found.warWins === 'number' && Number.isFinite(found.warWins) ? Math.max(0, Math.floor(found.warWins)) : 0,
      };
    });
  } else {
    // Legacy save migration: copy primary legacy village state into first village (no free coalition without killing King)
    defaultVillages[0].playerIsKing = Boolean(o.playerIsKing);
    defaultVillages[0].coalitionActive = Boolean(o.playerIsKing);
    defaultVillages[0].kingAlive = typeof o.kingAlive === 'boolean' ? o.kingAlive : true;
    defaultVillages[0].captives =
      typeof o.captives === 'number' && Number.isFinite(o.captives)
        ? Math.max(0, Math.floor(o.captives))
        : defaultVillages[0].captives;
    defaultVillages[0].fleshStock =
      typeof o.fleshStock === 'number' && Number.isFinite(o.fleshStock)
        ? Math.max(0, Math.floor(o.fleshStock))
        : defaultVillages[0].fleshStock;
    villages = defaultVillages;
  }

  const rawRivalry = o.activeRivalryWar && typeof o.activeRivalryWar === 'object' ? (o.activeRivalryWar as Record<string, unknown>) : null;
  const activeRivalryWar =
    rawRivalry && typeof rawRivalry.attackerId === 'string' && typeof rawRivalry.defenderId === 'string'
      ? {
          attackerId: rawRivalry.attackerId,
          defenderId: rawRivalry.defenderId,
          progress:
            typeof rawRivalry.progress === 'number' && Number.isFinite(rawRivalry.progress)
              ? Math.max(0, Math.min(100, rawRivalry.progress))
              : 0,
        }
      : null;

  const selectedVillageId =
    typeof o.selectedVillageId === 'string' && villages.some((v) => v.id === o.selectedVillageId)
      ? o.selectedVillageId
      : villages[0].id;

  return {
    x: primaryX,
    y: primaryY,
    radius: typeof o.radius === 'number' && Number.isFinite(o.radius) ? o.radius : base.radius,
    hostileToEmpire: typeof o.hostileToEmpire === 'boolean' ? o.hostileToEmpire : true,
    coalitionActive: villages.some((v) => v.coalitionActive),
    kingAlive: villages[0].kingAlive,
    playerIsKing: villages.some((v) => v.playerIsKing),
    captives: villages[0].captives,
    fleshStock: villages[0].fleshStock,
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
      timer: ccEnded ? CAULDRON_CUTSCENE_DURATION : 0,
      ended: ccEnded,
    },
    villages,
    selectedVillageId,
    activeRivalryWar,
    lastWarResult: typeof o.lastWarResult === 'string' ? o.lastWarResult : null,
    empireDefensePower:
      typeof o.empireDefensePower === 'number' && Number.isFinite(o.empireDefensePower)
        ? o.empireDefensePower
        : OGRE_TARGET_DEFENSE['Kekaisaran Pusat'],
  };
}

export function syncOgreLegacyFields(state: OgreVillageState): void {
  const villages = state.villages ?? [];
  const primary = villages[0];
  if (!primary) return;
  state.x = primary.x;
  state.y = primary.y;
  state.kingAlive = primary.kingAlive;
  state.captives = primary.captives;
  state.fleshStock = primary.fleshStock;
  state.coalitionActive = villages.some((v) => v.coalitionActive);
  state.playerIsKing = villages.some((v) => v.playerIsKing);
}

export function spawnOgreUnits(state: OgreVillageState): OgreUnit[] {
  const units: OgreUnit[] = [];
  const villages = state.villages && state.villages.length > 0
    ? state.villages
    : createDefaultOgreVillages(384, 384, state.x, state.y);

  const offsets: Array<[number, number]> = [
    [-92, 18],
    [92, 18],
    [-64, 72],
    [64, 72],
  ];

  for (const v of villages) {
    if (v.defeated) continue;
    if (v.kingAlive && units.length < MAX_OGRE_UNITS) {
      units.push({
        id: `${v.id}_king`,
        villageId: v.id,
        name: v.chiefName,
        role: 'king',
        trained: v.trainingLevel > 0,
        x: v.x,
        y: v.y - 24,
        homeX: v.x,
        homeY: v.y - 24,
        hp: 460 + v.trainingLevel * 45,
        maxHp: 460 + v.trainingLevel * 45,
        atk: 26 + v.trainingLevel * 4,
        attackCd: 0,
        alive: true,
        facing: 1,
      });
    }
    const perVillageGuards = 4;
    for (let i = 0; i < perVillageGuards && units.length < MAX_OGRE_UNITS; i++) {
      const [ox, oy] = offsets[i];
      const role: OgreUnit['role'] = i < 2 ? 'guard' : 'raider';
      const isTrained = i < v.trainedTroops;
      units.push({
        id: `${v.id}_ogre_${i}`,
        villageId: v.id,
        name: isTrained ? `Ogre Terlatih ${i + 1}` : `Ogre ${role === 'guard' ? 'Penjaga' : 'Jagal'} ${i + 1}`,
        role,
        trained: isTrained,
        x: v.x + ox,
        y: v.y + oy,
        homeX: v.x + ox,
        homeY: v.y + oy,
        hp: (role === 'guard' ? 190 : 155) + (isTrained ? 75 + v.trainingLevel * 18 : 0),
        maxHp: (role === 'guard' ? 190 : 155) + (isTrained ? 75 + v.trainingLevel * 18 : 0),
        atk: (role === 'guard' ? 17 : 15) + (isTrained ? 10 + v.trainingLevel * 3 : 0),
        attackCd: 0,
        alive: true,
        facing: i % 2 === 0 ? 1 : -1,
      });
    }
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
  village?: OgreVillageEntry,
): void {
  const vx = village?.x ?? state.x;
  const vy = village?.y ?? state.y;
  const cx = toSX(vx);
  const cy = toSY(vy);
  const isPlayerKing = village ? village.playerIsKing : state.playerIsKing;
  const isCoalition = village ? village.coalitionActive : state.coalitionActive;
  const barracksBuilt = village ? village.barracksBuilt : false;
  const label = village
    ? `${village.name.toUpperCase()}${isPlayerKing ? ' (MILIKMU)' : isCoalition ? ' (SEKUTU)' : village.defeated ? ' (TAKHLUK)' : ' (RIVAL)'}`
    : isPlayerKing ? 'DESA OGRE (MILIKMU)' : isCoalition ? 'DESA OGRE (SEKUTU)' : 'DESA OGRE';

  ctx.save();
  // Muddy scorched ground patch
  ctx.fillStyle = 'rgba(63, 46, 30, 0.58)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 16, 178, 122, 0, 0, Math.PI * 2);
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

  // Ogre Barracks / Training Arena (drawn when built!)
  if (barracksBuilt) {
    const bx = cx - 108;
    const by = cy + 28;
    ctx.fillStyle = '#44403c';
    ctx.fillRect(bx - 28, by - 22, 56, 36);
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(bx - 34, by - 22);
    ctx.lineTo(bx, by - 46);
    ctx.lineTo(bx + 34, by - 22);
    ctx.closePath();
    ctx.fill();
    // Crossed training spears icon
    ctx.strokeStyle = '#d6d3d1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx - 12, by - 6);
    ctx.lineTo(bx + 12, by + 10);
    ctx.moveTo(bx + 12, by - 6);
    ctx.lineTo(bx - 12, by + 10);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BARAK', bx, by + 26);
  }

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
  ctx.fillStyle = isPlayerKing ? '#fde047' : isCoalition ? '#86efac' : '#fca5a5';
  ctx.fillText(label, cx, cy - 118);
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
  const isTrained = Boolean(unit.trained);
  const scale = isKing ? 1.28 : isTrained ? 1.1 : 1.0;
  const speedSeed = unit.homeX * 0.13;
  const breath = Math.sin(animTime * 3.8 + speedSeed) * 1.1;
  const walk = Math.sin(animTime * 7.2 + speedSeed);
  const facing = unit.facing >= 0 ? 1 : -1;

  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));
  ctx.scale(scale, scale);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 13, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Palette (outlined pixel art with light/mid/shadow ramps)
  const outline = '#1b260b';
  const skinDark = isKing ? '#2f4f12' : '#365314';
  const skinMid = isKing ? '#4d7c0f' : isTrained ? '#4d7c0f' : '#5e8c18';
  const skinLight = isKing ? '#84cc16' : '#84cc16';
  const clothDark = isKing ? '#5c0e0e' : isTrained ? '#6b1c1c' : '#4a2511';
  const clothMid = isKing ? '#991b1b' : isTrained ? '#b91c1c' : '#78350f';

  // Animated thick legs & wrapped boots
  const leftLegY = Math.round(walk * 2.2);
  const rightLegY = -leftLegY;
  ctx.fillStyle = outline;
  ctx.fillRect(-8, 6 + leftLegY, 7, 9);
  ctx.fillRect(1, 6 + rightLegY, 7, 9);
  ctx.fillStyle = skinDark;
  ctx.fillRect(-7, 6 + leftLegY, 5, 5);
  ctx.fillRect(2, 6 + rightLegY, 5, 5);
  ctx.fillStyle = '#3b2416';
  ctx.fillRect(-7, 10 + leftLegY, 5, 4);
  ctx.fillRect(2, 10 + rightLegY, 5, 4);

  // Back arm
  ctx.fillStyle = outline;
  ctx.fillRect(-15 * facing - 2, -9 + breath, 7, 14);
  ctx.fillStyle = skinDark;
  ctx.fillRect(-14 * facing - 1, -8 + breath, 5, 12);
  ctx.fillStyle = skinMid;
  ctx.fillRect(-14 * facing - 1, -8 + breath, 3, 6);

  // Royal cape behind Raja Ogre
  if (isKing) {
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(-12, -13 + breath, 24, 21);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-10, -11 + breath, 20, 17);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-10, 4 + breath, 20, 2);
  }

  // Broad muscular torso (outlined + shaded belly & chest)
  ctx.fillStyle = outline;
  ctx.fillRect(-12, -12 + breath, 24, 19);
  ctx.fillStyle = skinDark;
  ctx.fillRect(-11, -11 + breath, 22, 17);
  ctx.fillStyle = skinMid;
  ctx.fillRect(-10, -10 + breath, 19, 14);
  ctx.fillStyle = skinLight;
  ctx.fillRect(-8, -9 + breath, 6, 4);
  ctx.fillRect(2, -9 + breath, 6, 4);
  ctx.fillRect(-5, -4 + breath, 10, 6);

  // Leather harness / war paint / iron pauldrons
  if (isTrained || isKing) {
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(-14, -12 + breath, 7, 7);
    ctx.fillRect(7, -12 + breath, 7, 7);
    ctx.fillStyle = isKing ? '#d97706' : '#64748b';
    ctx.fillRect(-13, -11 + breath, 5, 5);
    ctx.fillRect(8, -11 + breath, 5, 5);
    ctx.fillStyle = isKing ? '#fde047' : '#cbd5e1';
    ctx.fillRect(-12, -10 + breath, 2, 2);
    ctx.fillRect(9, -10 + breath, 2, 2);
  } else {
    // Tribal red war paint across chest
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-8, -6 + breath, 3, 2);
    ctx.fillRect(5, -6 + breath, 3, 2);
  }

  // Belt & folded loincloth
  ctx.fillStyle = outline;
  ctx.fillRect(-11, 2 + breath, 22, 7);
  ctx.fillStyle = clothDark;
  ctx.fillRect(-10, 3 + breath, 20, 5);
  ctx.fillStyle = clothMid;
  ctx.fillRect(-7, 3 + breath, 14, 5);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(-3, 2 + breath, 6, 4);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(-1, 3 + breath, 2, 2);

  // Head (broad jaw, heavy brow, pointed ears, glowing eyes, curved ivory tusks)
  const headY = -21 + breath;
  ctx.fillStyle = outline;
  ctx.fillRect(-10, headY, 20, 12);
  ctx.fillRect(-12, headY + 3, 3, 4); // left ear
  ctx.fillRect(9, headY + 3, 3, 4);   // right ear
  ctx.fillStyle = skinDark;
  ctx.fillRect(-9, headY + 1, 18, 10);
  ctx.fillStyle = skinMid;
  ctx.fillRect(-8, headY + 2, 16, 7);
  ctx.fillStyle = skinLight;
  ctx.fillRect(-6, headY + 2, 12, 3);
  // Heavy dark brow ridge & angry glowing eyes
  ctx.fillStyle = outline;
  ctx.fillRect(-6, headY + 4, 12, 2);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-5, headY + 5, 3, 2);
  ctx.fillRect(2, headY + 5, 3, 2);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(-4, headY + 5, 1, 1);
  ctx.fillRect(3, headY + 5, 1, 1);
  // Scowling mouth & upward ivory tusks
  ctx.fillStyle = '#291715';
  ctx.fillRect(-5, headY + 8, 10, 3);
  ctx.fillStyle = '#fefce8';
  ctx.fillRect(-6, headY + 6, 2, 4);
  ctx.fillRect(4, headY + 6, 2, 4);
  ctx.fillStyle = '#e7e5e4';
  ctx.fillRect(-5, headY + 9, 2, 1);
  ctx.fillRect(3, headY + 9, 2, 1);

  // Crown for Raja Ogre
  if (isKing) {
    ctx.fillStyle = '#713f12';
    ctx.fillRect(-8, headY - 6, 16, 6);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-7, headY - 3, 14, 3);
    ctx.fillRect(-7, headY - 6, 3, 3);
    ctx.fillRect(-1, headY - 8, 3, 5);
    ctx.fillRect(4, headY - 6, 3, 3);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(0, headY - 3, 2, 2);
  } else if (isTrained) {
    // Horned iron helm band
    ctx.fillStyle = '#475569';
    ctx.fillRect(-8, headY - 1, 16, 3);
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(-11, headY - 3, 3, 3);
    ctx.fillRect(8, headY - 3, 3, 3);
  }

  // Front weapon arm & heavy spiked club (animated swing sway)
  const clubTilt = 0.28 + Math.sin(animTime * 4.5 + speedSeed) * 0.12;
  ctx.save();
  ctx.translate(11 * facing, -3 + breath);
  ctx.rotate(clubTilt * facing);
  // Hand
  ctx.fillStyle = outline;
  ctx.fillRect(-3, -2, 6, 6);
  ctx.fillStyle = skinMid;
  ctx.fillRect(-2, -1, 4, 4);
  // Club shaft & thick spiked head
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(-2, -20, 4, 21);
  ctx.fillStyle = isTrained ? '#334155' : '#573b26';
  ctx.fillRect(-1, -19, 2, 19);
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(-4, -22, 8, 11);
  ctx.fillStyle = isKing ? '#475569' : isTrained ? '#64748b' : '#785134';
  ctx.fillRect(-3, -21, 6, 9);
  // Iron spikes on club
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(-6, -19, 2, 2);
  ctx.fillRect(4, -17, 2, 2);
  ctx.fillRect(-6, -14, 2, 2);
  ctx.restore();

  // Crisp HP bar
  const bw = isKing ? 34 : 26;
  const pct = Math.max(0, Math.min(1, unit.hp / unit.maxHp));
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  ctx.fillRect(-bw / 2, headY - (isKing ? 13 : 8), bw, 4);
  ctx.fillStyle = isKing ? '#facc15' : isTrained ? '#fb923c' : '#ef4444';
  ctx.fillRect(-bw / 2 + 1, headY - (isKing ? 13 : 8) + 1, Math.max(0, (bw - 2) * pct), 2);

  ctx.restore();
}

// Pooled / capped particles for the procedural cauldron cooking cutscene (zero leak!)
const CAULDRON_STEAM_CAP = 18;
const CAULDRON_EMBER_CAP = 20;
interface CauldronParticle {
  x: number;
  y: number;
  vy: number;
  vx: number;
  life: number;
  maxLife: number;
  size: number;
}
const cauldronSteamPool: CauldronParticle[] = [];
const cauldronEmberPool: CauldronParticle[] = [];
let cauldronLastTime = -1;

export function resetCauldronCutsceneParticles(): void {
  cauldronSteamPool.length = 0;
  cauldronEmberPool.length = 0;
  cauldronLastTime = -1;
}

function drawStirringOgre(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  facing: 1 | -1,
  caulX: number,
  caulY: number,
  elapsedTime: number,
  phaseOffset: number,
): void {
  const breathe = Math.sin(elapsedTime * 3.4 + phaseOffset) * 2.2;
  const stirAngle = elapsedTime * 2.9 + phaseOffset;
  const ladleTipX = caulX + Math.cos(stirAngle) * 38;
  const ladleTipY = caulY - 12 + Math.sin(stirAngle) * 9;

  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(ox, oy + 62, 34, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.fillStyle = '#365314';
  ctx.fillRect(ox - 20, oy + 32, 16, 30);
  ctx.fillRect(ox + 4, oy + 32, 16, 30);

  // Bulky torso
  ctx.fillStyle = '#3f6212';
  ctx.beginPath();
  ctx.ellipse(ox, oy + 2 + breathe, 34, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#78350f';
  ctx.fillRect(ox - 28, oy + 18 + breathe, 56, 18);

  // Head with slight lean forward toward the pot
  const headX = ox + facing * 6;
  const headY = oy - 44 + breathe;
  ctx.fillStyle = '#4d7c0f';
  ctx.beginPath();
  ctx.arc(headX, headY, 22, 0, Math.PI * 2);
  ctx.fill();
  // Tusks & glowing eyes
  ctx.fillStyle = '#fefce8';
  ctx.fillRect(headX + facing * 4, headY + 8, 5, 10);
  ctx.fillRect(headX + facing * 12, headY + 7, 4, 8);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(headX + facing * 4, headY - 6, 5, 4);
  ctx.fillRect(headX + facing * 12, headY - 6, 4, 4);

  // Smooth circular/back-and-forth stirring arm + wooden paddle
  const shoulderX = ox + facing * 18;
  const shoulderY = oy - 12 + breathe;
  const handX = shoulderX + facing * 22 + Math.cos(stirAngle) * 14;
  const handY = shoulderY + 6 + Math.sin(stirAngle) * 10;

  // Wooden stirring paddle shaft extending into the broth
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(handX - (ladleTipX - handX) * 0.28, handY - (ladleTipY - handY) * 0.28);
  ctx.lineTo(ladleTipX, ladleTipY);
  ctx.stroke();

  // Ogre arm
  ctx.strokeStyle = '#4d7c0f';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY);
  ctx.lineTo(handX, handY);
  ctx.stroke();

  // Fist clutching paddle
  ctx.fillStyle = '#65a30d';
  ctx.beginPath();
  ctx.arc(handX, handY, 9, 0, Math.PI * 2);
  ctx.fill();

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
  const dt = cauldronLastTime >= 0 ? Math.max(0.008, Math.min(0.08, animTime - cauldronLastTime)) : 0.016;
  cauldronLastTime = animTime;

  // Subtle cauldron micro-shake over roaring fire
  const shakeX = Math.sin(animTime * 29) * (1.2 + p * 0.8);
  const shakeY = Math.cos(animTime * 37) * 0.9;
  const cx = w * 0.5;
  const cy = h * 0.58;
  const potX = cx + shakeX;
  const potY = cy + shakeY;

  // Update / replenish pooled steam particles (strictly capped!)
  for (let i = cauldronSteamPool.length - 1; i >= 0; i--) {
    const pt = cauldronSteamPool[i];
    pt.life += dt;
    pt.x += pt.vx * dt + Math.sin(animTime * 2.5 + i) * 8 * dt;
    pt.y -= pt.vy * dt;
    pt.size += dt * 11;
    if (pt.life >= pt.maxLife) cauldronSteamPool.splice(i, 1);
  }
  while (cauldronSteamPool.length < CAULDRON_STEAM_CAP) {
    const idx = cauldronSteamPool.length;
    cauldronSteamPool.push({
      x: cx + (Math.random() - 0.5) * 120,
      y: cy - 18 - (idx % 3) * 12,
      vx: (Math.random() - 0.5) * 18,
      vy: 38 + Math.random() * 34,
      life: Math.random() * 1.1,
      maxLife: 1.9 + Math.random() * 1.2,
      size: 13 + Math.random() * 10,
    });
  }

  // Update / replenish pooled glowing embers
  for (let i = cauldronEmberPool.length - 1; i >= 0; i--) {
    const em = cauldronEmberPool[i];
    em.life += dt;
    em.x += em.vx * dt;
    em.y -= em.vy * dt;
    if (em.life >= em.maxLife) cauldronEmberPool.splice(i, 1);
  }
  while (cauldronEmberPool.length < CAULDRON_EMBER_CAP) {
    cauldronEmberPool.push({
      x: cx + (Math.random() - 0.5) * 150,
      y: cy + 78,
      vx: (Math.random() - 0.5) * 40,
      vy: 45 + Math.random() * 68,
      life: Math.random() * 0.6,
      maxLife: 1.1 + Math.random() * 0.9,
      size: 1.8 + Math.random() * 2.2,
    });
  }

  ctx.save();
  // Dark fiery cave backdrop with warm firelight pulse
  const firePulse = 0.92 + Math.sin(animTime * 11) * 0.08;
  const bg = ctx.createRadialGradient(cx, cy + 20, 40 * firePulse, cx, cy, Math.max(w, h) * 0.74);
  bg.addColorStop(0, '#5a1807');
  bg.addColorStop(0.5, '#1f0905');
  bg.addColorStop(1, '#080202');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Back Ogre stirring on the left and right sides of the cauldron
  const ogreSpread = Math.min(w * 0.28, 168);
  drawStirringOgre(ctx, cx - ogreSpread, cy - 4, 1, potX, potY, animTime, 0);
  drawStirringOgre(ctx, cx + ogreSpread, cy - 4, -1, potX, potY, animTime, Math.PI * 0.85);

  // Flickering firelogs & glowing coal bed underneath cauldron
  ctx.fillStyle = '#29150c';
  ctx.fillRect(cx - 72, cy + 86, 144, 14);
  for (let i = -3; i <= 3; i++) {
    const fh = 34 + Math.sin(animTime * 12 + i * 1.45) * 14 + Math.cos(animTime * 7 + i) * 6;
    ctx.fillStyle = i % 2 === 0 ? '#ea580c' : '#facc15';
    ctx.beginPath();
    ctx.moveTo(cx + i * 22 - 16, cy + 94);
    ctx.quadraticCurveTo(cx + i * 22, cy + 94 - fh, cx + i * 22 + 16, cy + 94);
    ctx.closePath();
    ctx.fill();
  }

  // Player trapped inside boiling cauldron — gradually sinking & dimming!
  const sink = p * 34;
  const dimAlpha = Math.max(0.18, 1 - p * 0.76);
  ctx.save();
  ctx.globalAlpha = dimAlpha;
  const playerBob = Math.sin(animTime * 5.2) * 2.5;
  const py = potY - 26 + sink + playerBob;
  // Waving arms in early struggle phase
  if (p < 0.78) {
    const wave = Math.sin(animTime * 10) * 12;
    ctx.strokeStyle = '#fed7aa';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(potX - 18, py + 12);
    ctx.lineTo(potX - 38, py - 12 + wave * 0.5);
    ctx.moveTo(potX + 18, py + 12);
    ctx.lineTo(potX + 38, py - 12 - wave * 0.5);
    ctx.stroke();
  }
  ctx.fillStyle = '#fed7aa';
  ctx.beginPath();
  ctx.arc(potX, py, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(potX - 8, py - 4, 4, 4);
  ctx.fillRect(potX + 4, py - 4, 4, 4);
  ctx.restore();

  // Giant iron cauldron body (with micro-shake!)
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.arc(potX, potY + 16, 88, 0, Math.PI);
  ctx.fill();
  ctx.fillRect(potX - 88, potY - 12, 176, 30);
  // Subtle metallic highlight & side handles
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(potX - 72, potY + 8, 12, 34);
  ctx.strokeStyle = '#52525b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(potX - 88, potY + 10, 12, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(potX + 88, potY + 10, 12, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();

  // Broth rim + concentric animated ripples/waves
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.ellipse(potX, potY - 12, 84, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(254, 202, 202, 0.35)';
  ctx.lineWidth = 2;
  for (let r = 0; r < 3; r++) {
    const rt = ((animTime * 0.8 + r * 0.33) % 1);
    ctx.globalAlpha = (1 - rt) * 0.65;
    ctx.beginPath();
    ctx.ellipse(potX, potY - 12, 18 + rt * 56, 5 + rt * 14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Boiling bubbles
  for (let i = 0; i < 8; i++) {
    const bx = potX - 60 + i * 17 + Math.sin(animTime * 4 + i) * 3;
    const by = potY - 12 + Math.sin(animTime * 7 + i * 2) * 7;
    const br = 4.5 + Math.abs(Math.sin(animTime * 5 + i)) * 5.5;
    ctx.fillStyle = 'rgba(252, 165, 165, 0.72)';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Render pooled embers
  for (let i = 0; i < cauldronEmberPool.length; i++) {
    const em = cauldronEmberPool[i];
    const alpha = Math.max(0, 1 - em.life / em.maxLife);
    ctx.fillStyle = `rgba(251, 146, 60, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(em.x, em.y, em.size, 0, Math.PI * 2);
    ctx.fill();
  }

  // Render pooled rising steam
  for (let i = 0; i < cauldronSteamPool.length; i++) {
    const pt = cauldronSteamPool[i];
    const alpha = Math.max(0, (1 - pt.life / pt.maxLife) * 0.28);
    ctx.fillStyle = `rgba(229, 231, 235, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dramatic vignette darken at the very end
  if (p > 0.78) {
    ctx.fillStyle = `rgba(8, 2, 2, ${((p - 0.78) / 0.22 * 0.65).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }

  // Caption
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fed7aa';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(
    p < 0.35
      ? 'KAMU TERTANGKAP OLEH SUKU OGRE!'
      : p < 0.8
        ? 'DIREBUS & DIADUK DI KAWAH BESI RAKSASA...'
        : 'AJAL MENJEMPUT DI DESA OGRE...',
    cx,
    h * 0.15,
  );
  ctx.restore();
}
