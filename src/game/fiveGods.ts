import type {
  CenturySkipSummary,
  FiveGodEntity,
  FiveGodsState,
  PlayerMiniMonument,
} from './types';

export const FIVE_GODS_DEFINITIONS: readonly Omit<
  FiveGodEntity,
  'manifested' | 'x' | 'y' | 'angle' | 'hp' | 'maxHp'
>[] = [
  {
    id: 'god_solarius',
    name: 'Solarius',
    domain: 'Matahari & Penghakiman',
    color: '#ffe066',
    accent: '#ff922b',
    hidden: true,
  },
  {
    id: 'god_noctyra',
    name: 'Noctyra',
    domain: 'Malam & Bayangan',
    color: '#b197fc',
    accent: '#5f3dc4',
    hidden: true,
  },
  {
    id: 'god_tempestus',
    name: 'Tempestus',
    domain: 'Badai & Petir',
    color: '#74c0fc',
    accent: '#228be6',
    hidden: true,
  },
  {
    id: 'god_terravorn',
    name: 'Terravorn',
    domain: 'Bumi & Retakan',
    color: '#a9e34b',
    accent: '#5c940d',
    hidden: true,
  },
  {
    id: 'god_aetherion',
    name: 'Aetherion',
    domain: 'Langit & Waktu',
    color: '#99e9f2',
    accent: '#0c8599',
    hidden: true,
  },
];

export function createInitialFiveGodsState(): FiveGodsState {
  return {
    gods: FIVE_GODS_DEFINITIONS.map((def, i) => ({
      ...def,
      manifested: false,
      x: 0,
      y: 0,
      angle: (i / 5) * Math.PI * 2,
      hp: 12000,
      maxHp: 12000,
    })),
    condemnationArmed: false,
    condemnationActive: false,
    triggerDay: undefined,
    condemnationDay: undefined,
    reason: undefined,
    completedCount: 0,
    stormTimer: 0,
    boltCooldown: 1.2,
  };
}

export function normalizeFiveGodsState(raw: Partial<FiveGodsState> | undefined | null): FiveGodsState {
  const base = createInitialFiveGodsState();
  if (!raw || typeof raw !== 'object') return base;
  const rawList = Array.isArray(raw.gods) ? raw.gods : [];
  const mergedGods: FiveGodEntity[] = FIVE_GODS_DEFINITIONS.map((def, i) => {
    const found = rawList.find((g) => g && g.id === def.id);
    if (!found) {
      return {
        ...def,
        manifested: false,
        x: 0,
        y: 0,
        angle: (i / 5) * Math.PI * 2,
        hp: 12000,
        maxHp: 12000,
      };
    }
    const rawMax = typeof found.maxHp === 'number' && Number.isFinite(found.maxHp) ? Math.max(1, found.maxHp) : 12000;
    const rawHp = typeof found.hp === 'number' && Number.isFinite(found.hp) ? Math.max(1, found.hp) : rawMax;
    const nextMax = Math.max(12000, rawMax);
    const nextHp = rawMax < 12000 ? Math.max(1, Math.round(nextMax * (rawHp / rawMax))) : rawHp;
    return {
      ...def,
      manifested: Boolean(found.manifested),
      hidden: found.manifested ? false : true,
      x: typeof found.x === 'number' && Number.isFinite(found.x) ? found.x : 0,
      y: typeof found.y === 'number' && Number.isFinite(found.y) ? found.y : 0,
      angle: typeof found.angle === 'number' && Number.isFinite(found.angle) ? found.angle : (i / 5) * Math.PI * 2,
      hp: nextHp,
      maxHp: nextMax,
    };
  });
  return {
    gods: mergedGods,
    condemnationArmed: Boolean(raw.condemnationArmed),
    condemnationActive: Boolean(raw.condemnationActive),
    triggerDay: typeof raw.triggerDay === 'number' && Number.isFinite(raw.triggerDay) ? raw.triggerDay : undefined,
    condemnationDay:
      typeof raw.condemnationDay === 'number' && Number.isFinite(raw.condemnationDay) ? raw.condemnationDay : undefined,
    reason: typeof raw.reason === 'string' ? raw.reason.slice(0, 140) : undefined,
    completedCount:
      typeof raw.completedCount === 'number' && Number.isFinite(raw.completedCount) ? Math.max(0, Math.floor(raw.completedCount)) : 0,
    stormTimer: typeof raw.stormTimer === 'number' && Number.isFinite(raw.stormTimer) ? Math.max(0, raw.stormTimer) : 0,
    boltCooldown:
      typeof raw.boltCooldown === 'number' && Number.isFinite(raw.boltCooldown) ? Math.max(0.2, raw.boltCooldown) : 1.2,
  };
}

export function normalizeMiniMonument(raw: Partial<PlayerMiniMonument> | undefined | null): PlayerMiniMonument | undefined {
  if (!raw || typeof raw !== 'object' || !raw.placed) return undefined;
  if (typeof raw.x !== 'number' || !Number.isFinite(raw.x)) return undefined;
  if (typeof raw.y !== 'number' || !Number.isFinite(raw.y)) return undefined;
  return {
    placed: true,
    x: raw.x,
    y: raw.y,
    builtDay: typeof raw.builtDay === 'number' && Number.isFinite(raw.builtDay) ? raw.builtDay : 1,
    hasWreaths: raw.hasWreaths !== false,
  };
}

export function armFiveGodsCondemnation(state: FiveGodsState, day: number, reason: string): boolean {
  if (state.condemnationArmed || state.condemnationActive) return false;
  state.condemnationArmed = true;
  state.condemnationActive = false;
  state.triggerDay = day;
  state.condemnationDay = day + 1;
  state.reason = reason.slice(0, 140);
  for (const g of state.gods) {
    g.hidden = true;
    g.manifested = false;
  }
  return true;
}

export function activateFiveGodsCondemnation(state: FiveGodsState, centerX: number, centerY: number): void {
  state.condemnationArmed = false;
  state.condemnationActive = true;
  state.stormTimer = 28;
  state.boltCooldown = 0.7;
  const radius = 128;
  for (let i = 0; i < state.gods.length; i++) {
    const g = state.gods[i];
    const ang = (i / 5) * Math.PI * 2 - Math.PI / 2;
    g.angle = ang;
    g.hidden = false;
    g.manifested = true;
    g.x = centerX + Math.cos(ang) * radius;
    g.y = centerY + Math.sin(ang) * radius - 34;
    g.hp = g.maxHp;
  }
}

export function resetFiveGodsAfterCentury(state: FiveGodsState): void {
  state.condemnationArmed = false;
  state.condemnationActive = false;
  state.triggerDay = undefined;
  state.condemnationDay = undefined;
  state.reason = undefined;
  state.stormTimer = 0;
  state.boltCooldown = 1.2;
  state.completedCount = (state.completedCount ?? 0) + 1;
  for (let i = 0; i < state.gods.length; i++) {
    const g = state.gods[i];
    g.hidden = true;
    g.manifested = false;
    g.angle = (i / 5) * Math.PI * 2;
  }
}

export function buildCenturySkipSummary(opts: {
  startDay: number;
  endDay: number;
  hadSpouse: boolean;
  hadSlaves: boolean;
  livingDescendants: number;
  generationsPassed: number;
  gravesAdded: number;
  villagersReplaced: number;
}): CenturySkipSummary {
  const isLonelyLegend = !opts.hadSpouse && !opts.hadSlaves && opts.livingDescendants <= 0;
  const title = isLonelyLegend
    ? '100 Hari Kemudian: Legenda Sunyi'
    : '100 Hari Kemudian: Bangun di Tengah Desa';

  const narrativeLines: string[] = [];
  if (isLonelyLegend) {
    narrativeLines.push(
      'Seratus hari berlalu dalam keheningan setelah kecaman lima dewa mengguncang langit Elaria.'
    );
    narrativeLines.push(
      `Desa terus berputar melewati ${opts.villagersReplaced} pergantian warga. Tidak ada pasangan, budak, ataupun keturunan aktif yang menunggumu.`
    );
    narrativeLines.push(
      'Namamu perlahan memudar dari ingatan warga... namun sebuah patung batu kecil tanpa nama dengan karangan bunga tetap berdiri di desa.'
    );
  } else {
    narrativeLines.push(
      'Seratus hari berlalu setelah murka lima dewa mereda dan debu petir mengendap di atas Elaria.'
    );
    if (opts.hadSpouse || opts.livingDescendants > 0) {
      narrativeLines.push(
        `Jejak keluargamu bertahan melewati ${opts.generationsPassed} pergantian generasi (${opts.livingDescendants} keturunan aktif).`
      );
    }
    if (opts.hadSlaves) {
      narrativeLines.push('Para budak yang setia ikut menjaga lahan dan bertahan melewati perubahan musim.');
    }
    narrativeLines.push(
      'Ketika kamu terbangun kembali di desa, sebuah patung kecil tanpa nama dikelilingi karangan bunga telah didirikan untuk mengenang kepergianmu.'
    );
  }

  return {
    title,
    startDay: opts.startDay,
    endDay: opts.endDay,
    isLonelyLegend,
    hadSpouse: opts.hadSpouse,
    hadSlaves: opts.hadSlaves,
    livingDescendants: opts.livingDescendants,
    generationsPassed: opts.generationsPassed,
    gravesAdded: opts.gravesAdded,
    villagersReplaced: opts.villagersReplaced,
    narrativeLines,
  };
}

/**
 * Draw one of the 5 secret hovering God silhouettes during active condemnation.
 */
export function drawFiveGodEntity(
  ctx: CanvasRenderingContext2D,
  god: FiveGodEntity,
  sx: number,
  sy: number,
  animTime: number
): void {
  if (!god.manifested || god.hidden) return;
  const bob = Math.sin(animTime * 2.6 + god.angle * 3) * 5;
  const x = Math.round(sx);
  const y = Math.round(sy + bob);

  ctx.save();
  // Soft divine halo ring
  ctx.globalAlpha = 0.28 + Math.sin(animTime * 5 + god.angle) * 0.1;
  ctx.fillStyle = god.color;
  ctx.beginPath();
  ctx.arc(x, y - 14, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.92;
  // Floating cloak / silhouette
  ctx.fillStyle = '#1b1426';
  ctx.fillRect(x - 10, y - 24, 20, 26);
  ctx.fillStyle = god.accent;
  ctx.fillRect(x - 9, y - 22, 18, 22);
  ctx.fillStyle = god.color;
  ctx.fillRect(x - 6, y - 32, 12, 10);
  // Crown crest
  ctx.fillRect(x - 8, y - 36, 3, 4);
  ctx.fillRect(x - 1, y - 39, 3, 7);
  ctx.fillRect(x + 5, y - 36, 3, 4);
  // Glowing eyes
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 4, y - 28, 2, 2);
  ctx.fillRect(x + 2, y - 28, 2, 2);
  ctx.restore();
}

/**
 * Draw a small/mini nameless carved player statue surrounded by flower wreaths.
 * Intentionally NO name label above or below the monument.
 */
export function drawMiniPlayerStatue(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  animTime: number,
  hasWreaths = true
): void {
  const x = Math.round(sx);
  const y = Math.round(sy);
  ctx.save();

  // Subtle ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flower wreaths around the mini pedestal
  if (hasWreaths) {
    const colors = ['#f472b6', '#fde047', '#ffffff', '#fb7185', '#93c5fd', '#86efac'];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.35;
      const fx = Math.round(x + Math.cos(a) * 11);
      const fy = Math.round(y + 4 + Math.sin(a) * 4);
      ctx.fillStyle = '#2d6a3e';
      ctx.fillRect(fx - 2, fy - 1, 5, 3);
      ctx.fillStyle = colors[i];
      ctx.fillRect(fx - 1, fy - 2, 2, 2);
      ctx.fillRect(fx + 1, fy - 1, 2, 2);
    }
  }

  // Mini stone pedestal (compact size, strictly NO large monument!)
  ctx.fillStyle = '#5c5955';
  ctx.fillRect(x - 7, y - 1, 14, 6);
  ctx.fillStyle = '#8b8780';
  ctx.fillRect(x - 6, y - 2, 12, 5);
  ctx.fillStyle = '#b7b2aa';
  ctx.fillRect(x - 5, y - 2, 10, 1);

  // Small stone carved figure (no label!)
  ctx.fillStyle = '#7c7872';
  ctx.fillRect(x - 3, y - 11, 6, 9);
  ctx.fillStyle = '#aba69e';
  ctx.fillRect(x - 2, y - 10, 4, 7);
  // Head
  ctx.fillStyle = '#8f8a82';
  ctx.fillRect(x - 3, y - 16, 6, 5);
  ctx.fillStyle = '#c4bfb6';
  ctx.fillRect(x - 2, y - 15, 4, 3);

  // Gentle firefly/petal shimmer near wreaths
  if (hasWreaths) {
    const glow = 0.45 + Math.sin(animTime * 2.2) * 0.25;
    ctx.fillStyle = `rgba(255, 240, 180, ${glow.toFixed(2)})`;
    ctx.fillRect(x - 10, y - 7 + Math.round(Math.sin(animTime * 1.8) * 2), 1, 1);
    ctx.fillRect(x + 9, y - 10 + Math.round(Math.cos(animTime * 1.5) * 2), 1, 1);
  }

  ctx.restore();
}
