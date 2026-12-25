import type {
  CoalitionCandidate,
  DemonAbductionState,
  DemonEndingChoice,
  DemonEndingState,
  DemonGodContractState,
  Direction,
  EmperorCycleState,
  EndingSequenceState,
  FiveGodDuelUnit,
  FiveGodsDuelState,
  GhostDemonEntity,
  MonarchPersonality,
  RestoreEnergyBlock,
  RoyalGuardSaveRecord,
} from './types';

export const PERSONALITY_LABELS: Record<MonarchPersonality, string> = {
  baik: 'Baik & Adil',
  netral: 'Netral',
  jahat: 'Jahat (Koruptor)',
};

export const PERSONALITY_COLORS: Record<MonarchPersonality, string> = {
  baik: '#2f7d42',
  netral: '#8a5d10',
  jahat: '#9c231c',
};

const NOBLE_HOUSES = ['Wangsa Aurelia', 'Wangsa Valen', 'Wangsa Sterling', 'Wangsa Solis', 'Wangsa Nocturne'];
const MONARCH_FIRST_NAMES = ['Alderic', 'Cedric', 'Aurelian', 'Lukas', 'Seraphine', 'Valerian', 'Isolde', 'Marcus', 'Helena', 'Draven'];
const MONARCH_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];

export function createCoalitionCandidates(seedDay = 1): CoalitionCandidate[] {
  const pickName = (offset: number) =>
    `${MONARCH_FIRST_NAMES[(seedDay + offset * 3) % MONARCH_FIRST_NAMES.length]} ${MONARCH_NUMERALS[(seedDay + offset) % MONARCH_NUMERALS.length]}`;
  const pickHouse = (offset: number) => NOBLE_HOUSES[(seedDay + offset * 2) % NOBLE_HOUSES.length];

  return [
    {
      id: `coal_good_${seedDay}`,
      name: `Pangeran ${pickName(0)}`,
      house: pickHouse(0),
      personality: 'baik',
      manifesto: 'Menurunkan harga bahan baku (-15%) & menekan korupsi.',
      support: 38,
      priceMod: 0.85,
      coupRiskMod: -15,
    },
    {
      id: `coal_neutral_${seedDay}`,
      name: `Adipati ${pickName(1)}`,
      house: pickHouse(1),
      personality: 'netral',
      manifesto: 'Menjaga stabilitas pasar & keseimbangan pajak istana.',
      support: 34,
      priceMod: 1.0,
      coupRiskMod: -4,
    },
    {
      id: `coal_evil_${seedDay}`,
      name: `Lord ${pickName(2)}`,
      house: pickHouse(2),
      personality: 'jahat',
      manifesto: 'Menaikkan tarif bahan baku demi kas militer & kekuasaan.',
      support: 28,
      priceMod: 1.35,
      coupRiskMod: 22,
    },
  ];
}

export function createInitialEmperorCycle(day = 1): EmperorCycleState {
  const next = day + (7 - ((day - 1) % 7));
  return {
    lastSuccessionDay: Math.max(1, day - ((day - 1) % 7)),
    nextSuccessionDay: next === day ? day + 7 : next,
    personality: 'netral',
    materialPriceMult: 1.0,
    coupRisk: 14,
    candidates: createCoalitionCandidates(day),
    coupEventActive: false,
    coupEventTitle: undefined,
  };
}

export function normalizeEmperorCycle(raw: Partial<EmperorCycleState> | undefined | null, day = 1): EmperorCycleState {
  const fb = createInitialEmperorCycle(day);
  if (!raw || typeof raw !== 'object') return fb;
  const personality: MonarchPersonality =
    raw.personality === 'baik' || raw.personality === 'netral' || raw.personality === 'jahat'
      ? raw.personality
      : fb.personality;
  const candidates =
    Array.isArray(raw.candidates) && raw.candidates.length >= 2
      ? raw.candidates
          .filter((c): c is CoalitionCandidate => Boolean(c && typeof c.id === 'string' && typeof c.name === 'string'))
          .slice(0, 4)
          .map((c) => {
            const p: MonarchPersonality = c.personality === 'baik' || c.personality === 'jahat' ? c.personality : 'netral';
            return {
              id: c.id,
              name: c.name,
              house: typeof c.house === 'string' ? c.house : 'Wangsa Aurelia',
              personality: p,
              manifesto: typeof c.manifesto === 'string' ? c.manifesto : '',
              support: typeof c.support === 'number' && Number.isFinite(c.support) ? Math.max(0, Math.min(100, c.support)) : 30,
              priceMod: typeof c.priceMod === 'number' && Number.isFinite(c.priceMod) ? Math.max(0.6, Math.min(2.2, c.priceMod)) : 1.0,
              coupRiskMod: typeof c.coupRiskMod === 'number' && Number.isFinite(c.coupRiskMod) ? Math.max(-40, Math.min(40, c.coupRiskMod)) : 0,
            };
          })
      : fb.candidates;
  return {
    lastSuccessionDay: typeof raw.lastSuccessionDay === 'number' && Number.isFinite(raw.lastSuccessionDay) ? raw.lastSuccessionDay : fb.lastSuccessionDay,
    nextSuccessionDay: typeof raw.nextSuccessionDay === 'number' && Number.isFinite(raw.nextSuccessionDay) ? raw.nextSuccessionDay : fb.nextSuccessionDay,
    personality,
    materialPriceMult:
      typeof raw.materialPriceMult === 'number' && Number.isFinite(raw.materialPriceMult)
        ? Math.max(0.65, Math.min(2.5, raw.materialPriceMult))
        : fb.materialPriceMult,
    coupRisk: typeof raw.coupRisk === 'number' && Number.isFinite(raw.coupRisk) ? Math.max(0, Math.min(100, raw.coupRisk)) : fb.coupRisk,
    candidates: candidates.length > 0 ? candidates : fb.candidates,
    coupEventActive: Boolean(raw.coupEventActive),
    coupEventTitle: typeof raw.coupEventTitle === 'string' ? raw.coupEventTitle : undefined,
  };
}

export function createInitialDemonGodContractState(): DemonGodContractState {
  return {
    status: 'none',
    state: 'idle',
    contractCancelledCount: 0,
    demonAbductionState: 'idle',
    contractKillCount: 0,
    fiveGodsDuelState: 'idle',
    globalFearActive: false,
    fiveGodsDefeatedDay: null,
    worldOutcastCurse: false,
    demonDuelImmortal: false,
    bossActive: false,
    bossX: 0,
    bossY: 0,
    bossHp: 12500,
    bossMaxHp: 12500,
    isInvulnerable: false,
    hasDemonGodContract: false,
    aggroTimer: 0,
    fiveGodsBlessingActive: false,
    temporaryImmortal: false,
    lightGodTitleGranted: false,
    choiceOpen: false,
  };
}

export function normalizeDemonGodContractState(
  raw: Partial<DemonGodContractState> | undefined | null
): DemonGodContractState {
  const fb = createInitialDemonGodContractState();
  if (!raw || typeof raw !== 'object') return fb;
  const status =
    raw.status === 'encountered' || raw.status === 'contracted' || raw.status === 'defeated'
      ? raw.status
      : 'none';
  const maxHp =
    typeof raw.bossMaxHp === 'number' && Number.isFinite(raw.bossMaxHp) && raw.bossMaxHp > 0
      ? Math.round(raw.bossMaxHp)
      : fb.bossMaxHp;
  const hp =
    typeof raw.bossHp === 'number' && Number.isFinite(raw.bossHp)
      ? Math.max(0, Math.min(maxHp, Math.round(raw.bossHp)))
      : maxHp;
  // Strictly ensure defeated / contracted states NEVER keep temporary immortality stuck ON
  const stillActive = status !== 'defeated' && status !== 'contracted' && Boolean(raw.bossActive);
  const rawPhase = raw.state;
  const hasContract = Boolean(raw.hasDemonGodContract && status === 'contracted') || status === 'contracted';
  const contractCancelledCount =
    typeof raw.contractCancelledCount === 'number' && Number.isFinite(raw.contractCancelledCount)
      ? Math.max(0, Math.floor(raw.contractCancelledCount))
      : 0;
  const contractKillCount =
    typeof raw.contractKillCount === 'number' && Number.isFinite(raw.contractKillCount)
      ? Math.max(0, Math.floor(raw.contractKillCount))
      : 0;
  const allowedDuel: FiveGodsDuelState[] = ['idle', 'active', 'won', 'lost', 'doom_cutscene', 'doom_ended'];
  let fiveGodsDuelState: FiveGodsDuelState =
    raw.fiveGodsDuelState && allowedDuel.includes(raw.fiveGodsDuelState)
      ? raw.fiveGodsDuelState
      : 'idle';
  // Prevent reloading mid doom cutscene lock -> jump straight to doom_ended screen safely
  if (fiveGodsDuelState === 'doom_cutscene') {
    fiveGodsDuelState = 'doom_ended';
  }
  const globalFearActive = Boolean(raw.globalFearActive || fiveGodsDuelState === 'won' || fiveGodsDuelState === 'doom_ended');
  const fiveGodsDefeatedDay =
    typeof raw.fiveGodsDefeatedDay === 'number' && Number.isFinite(raw.fiveGodsDefeatedDay)
      ? Math.max(1, Math.floor(raw.fiveGodsDefeatedDay))
      : null;
  const worldOutcastCurse = Boolean(raw.worldOutcastCurse || fiveGodsDuelState === 'lost');
  const demonDuelImmortal = fiveGodsDuelState === 'active';
  // Prevent loading directly into a mid-cutscene abduction lock
  let demonAbductionState: DemonAbductionState = 'idle';
  if (raw.demonAbductionState === 'combat') {
    demonAbductionState = stillActive ? 'combat' : 'idle';
  } else if (
    raw.demonAbductionState === 'post_cancel_recovery' ||
    raw.demonAbductionState === 'summoning' ||
    raw.demonAbductionState === 'abducting' ||
    raw.demonAbductionState === 'arena_arrival'
  ) {
    demonAbductionState = contractCancelledCount > 0 ? 'post_cancel_recovery' : 'idle';
  }
  const phase: DemonGodContractState['state'] =
    status === 'contracted'
      ? 'contracted'
      : status === 'defeated'
        ? 'defeated'
        : stillActive
          ? rawPhase === 'combat' && (Boolean(raw.fiveGodsBlessingActive) || contractCancelledCount > 0)
            ? 'combat'
            : 'awaiting_choice'
          : 'idle';
  const awaitingChoice = stillActive && phase === 'awaiting_choice';
  return {
    status,
    state: phase,
    contractedDay: typeof raw.contractedDay === 'number' && Number.isFinite(raw.contractedDay) ? raw.contractedDay : undefined,
    defeatedDay: typeof raw.defeatedDay === 'number' && Number.isFinite(raw.defeatedDay) ? raw.defeatedDay : undefined,
    contractCancelledCount,
    demonAbductionState,
    contractKillCount,
    fiveGodsDuelState,
    globalFearActive,
    fiveGodsDefeatedDay,
    worldOutcastCurse,
    demonDuelImmortal,
    bossActive: stillActive,
    bossX: typeof raw.bossX === 'number' && Number.isFinite(raw.bossX) ? raw.bossX : 0,
    bossY: typeof raw.bossY === 'number' && Number.isFinite(raw.bossY) ? raw.bossY : 0,
    bossHp: hp,
    bossMaxHp: maxHp,
    isInvulnerable: awaitingChoice || Boolean(raw.isInvulnerable && stillActive && phase !== 'combat'),
    hasDemonGodContract: hasContract,
    aggroTimer:
      typeof raw.aggroTimer === 'number' && Number.isFinite(raw.aggroTimer)
        ? Math.max(0, Math.min(10, raw.aggroTimer))
        : 0,
    fiveGodsBlessingActive: stillActive && phase === 'combat' && Boolean(raw.fiveGodsBlessingActive),
    temporaryImmortal: stillActive && phase === 'combat' && Boolean(raw.temporaryImmortal),
    lightGodTitleGranted: Boolean(raw.lightGodTitleGranted || status === 'defeated'),
    choiceOpen: awaitingChoice,
  };
}

export function normalizeRoyalGuardsSave(raw: unknown, currentDay: number): RoyalGuardSaveRecord[] {
  if (!Array.isArray(raw)) return [];
  const validDirs: Direction[] = ['down', 'up', 'left', 'right'];
  const out: RoyalGuardSaveRecord[] = [];
  for (let i = 0; i < raw.length && out.length < 6; i++) {
    const g = raw[i] as Partial<RoyalGuardSaveRecord> | null;
    if (!g || typeof g !== 'object') continue;
    if (typeof g.x !== 'number' || !Number.isFinite(g.x) || typeof g.y !== 'number' || !Number.isFinite(g.y)) continue;
    const expiresDay =
      typeof g.expiresDay === 'number' && Number.isFinite(g.expiresDay) ? Math.floor(g.expiresDay) : currentDay + 1;
    // Skip guards already past expiration day
    if (g.fromMedal && currentDay >= expiresDay) continue;
    const dir: Direction = validDirs.includes(g.dir as Direction) ? (g.dir as Direction) : 'down';
    out.push({
      id: typeof g.id === 'string' && g.id ? g.id : `rg_restored_${i}_${Math.floor(Math.random() * 999)}`,
      x: g.x,
      y: g.y,
      expiresDay,
      dir,
      fromMedal: Boolean(g.fromMedal),
    });
  }
  return out;
}

// ============================================================
// Crisp Pixel/Canvas Renderers for New Entities
// ============================================================

export function drawWhiteMythicCreature(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  animTime: number,
  alpha: number,
  showHint: boolean,
  hasGivenItem = false
): void {
  const hover = Math.sin(animTime * 2.8) * 3;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  // Pure white divine halo glow
  const grad = ctx.createRadialGradient(x, y - 14 + hover, 2, x, y - 14 + hover, 40);
  grad.addColorStop(0, 'rgba(255,255,255,0.92)');
  grad.addColorStop(0.5, 'rgba(200,242,255,0.44)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y - 14 + hover, 40, 0, Math.PI * 2);
  ctx.fill();

  // Soft white ground shadow
  ctx.fillStyle = 'rgba(186,230,253,0.48)';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ethereal wings
  const wingFlap = Math.sin(animTime * 5.2) * 5;
  ctx.fillStyle = 'rgba(240,250,255,0.94)';
  ctx.beginPath();
  ctx.moveTo(x - 4, y - 16 + hover);
  ctx.lineTo(x - 22, y - 28 + wingFlap + hover);
  ctx.lineTo(x - 16, y - 10 + hover);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 4, y - 16 + hover);
  ctx.lineTo(x + 22, y - 28 + wingFlap + hover);
  ctx.lineTo(x + 16, y - 10 + hover);
  ctx.closePath();
  ctx.fill();

  // Body & slender legs (pure pearl white)
  ctx.fillStyle = '#f8fdff';
  ctx.fillRect(x - 9, y - 17 + hover, 18, 10);
  ctx.fillRect(x - 7, y - 7 + hover, 3, 9);
  ctx.fillRect(x + 4, y - 7 + hover, 3, 9);
  // Head & shimmering silver horns
  ctx.fillRect(x - 5, y - 27 + hover, 10, 10);
  ctx.fillStyle = '#bde7ff';
  ctx.fillRect(x - 7, y - 34 + hover, 2, 7);
  ctx.fillRect(x + 5, y - 34 + hover, 2, 7);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 1, y - 36 + hover, 2, 5);
  // Eyes
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(x - 3, y - 23 + hover, 2, 2);
  ctx.fillRect(x + 2, y - 23 + hover, 2, 2);

  // High-contrast label backdrop (never clipped or faint in any season)
  ctx.font = 'bold 7.5px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const titleText = 'Peri Mitos Putih';
  const titleW = Math.ceil(ctx.measureText(titleText).width) + 10;
  const titleY = y - 44 + hover;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  ctx.fillRect(Math.round(x - titleW / 2), Math.round(titleY - 6), titleW, 11);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(Math.round(x - titleW / 2) + 0.5, Math.round(titleY - 6) + 0.5, titleW - 1, 10);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(titleText, x, titleY);

  if (hasGivenItem) {
    const byeText = 'Berkat diberikan...';
    const byeW = Math.ceil(ctx.measureText(byeText).width) + 10;
    const byeY = y - 57 + hover;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.76)';
    ctx.fillRect(Math.round(x - byeW / 2), Math.round(byeY - 5.5), byeW, 10);
    ctx.fillStyle = '#bae6fd';
    ctx.fillText(byeText, x, byeY);
  } else if (showHint) {
    const hintText = '[E / USE] Terima Hadiah';
    const hintW = Math.ceil(ctx.measureText(hintText).width) + 10;
    const hintY = y - 57 + hover;
    ctx.fillStyle = 'rgba(30, 27, 75, 0.9)';
    ctx.fillRect(Math.round(x - hintW / 2), Math.round(hintY - 5.5), hintW, 11);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(Math.round(x - hintW / 2) + 0.5, Math.round(hintY - 5.5) + 0.5, hintW - 1, 10);
    ctx.fillStyle = '#fde047';
    ctx.fillText(hintText, x, hintY);
  }
  ctx.restore();
}

export function drawMountainSageSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  animTime: number,
  showHint: boolean
): void {
  const pulse = 0.5 + 0.5 * Math.sin(animTime * 2.6);
  ctx.save();

  // Dark crimson Demon Gate archway behind the sage
  ctx.fillStyle = '#1e1018';
  ctx.fillRect(x - 18, y - 46, 36, 44);
  ctx.strokeStyle = `rgba(220,38,38,${0.55 + pulse * 0.4})`;
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 18, y - 46, 36, 44);
  const gateGrad = ctx.createRadialGradient(x, y - 24, 2, x, y - 24, 20);
  gateGrad.addColorStop(0, `rgba(185,28,28,${0.65 + pulse * 0.25})`);
  gateGrad.addColorStop(1, 'rgba(30,10,20,0)');
  ctx.fillStyle = gateGrad;
  ctx.beginPath();
  ctx.arc(x, y - 24, 20, 0, Math.PI * 2);
  ctx.fill();

  // Sage figure (white robe, glowing eyes, long beard, golden staff)
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(x - 7, y - 16, 14, 20);
  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(x - 7, y - 16, 14, 3);
  // Head & long white beard
  ctx.fillStyle = '#f0c8a0';
  ctx.fillRect(x - 5, y - 26, 10, 10);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 5, y - 19, 10, 8);
  ctx.fillRect(x - 3, y - 11, 6, 5);
  // Glowing cyan mystic eyes
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(x - 3, y - 23, 2, 2);
  ctx.fillRect(x + 1, y - 23, 2, 2);
  // Ancient staff
  ctx.fillStyle = '#92400e';
  ctx.fillRect(x + 9, y - 34, 3, 38);
  ctx.fillStyle = '#7dd3fc';
  ctx.beginPath();
  ctx.arc(x + 10.5, y - 36, 4 + pulse * 1.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = 'bold 6px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#09090b';
  ctx.fillText('Kakek Gerbang Iblis', x + 1, y - 51);
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText('Kakek Gerbang Iblis', x, y - 52);
  if (showHint) {
    ctx.fillStyle = '#fde047';
    ctx.fillText('[E] Buka Teleport Bebas', x, y - 60);
  }
  ctx.restore();
}

export function drawDemonGodBossSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hp: number,
  maxHp: number,
  animTime: number
): void {
  const hover = Math.sin(animTime * 2.2) * 8;
  const pulse = 0.5 + 0.5 * Math.sin(animTime * 4.5);
  const cx = x;
  const cy = y - 28 + hover;

  ctx.save();
  // Dark cosmic aura
  const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 68 + pulse * 10);
  bg.addColorStop(0, 'rgba(220,38,38,0.52)');
  bg.addColorStop(0.5, 'rgba(88,28,135,0.28)');
  bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 68 + pulse * 10, 0, Math.PI * 2);
  ctx.fill();

  // Orbiting dark runes
  for (let i = 0; i < 6; i++) {
    const a = animTime * 1.2 + (i / 6) * Math.PI * 2;
    const rx = cx + Math.cos(a) * 44;
    const ry = cy + Math.sin(a) * 32;
    ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#ef4444';
    ctx.fillRect(rx - 2, ry - 2, 4, 4);
  }

  // Iconic Triangle body (Dewa Iblis Manusia — Segitiga Bermata 1)
  ctx.beginPath();
  ctx.moveTo(cx, cy - 38);
  ctx.lineTo(cx - 36, cy + 28);
  ctx.lineTo(cx + 36, cy + 28);
  ctx.closePath();
  const triGrad = ctx.createLinearGradient(cx, cy - 38, cx, cy + 28);
  triGrad.addColorStop(0, '#fbbf24');
  triGrad.addColorStop(0.45, '#b91c1c');
  triGrad.addColorStop(1, '#2e0619');
  ctx.fillStyle = triGrad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fde047';
  ctx.stroke();

  // Inner golden triangle frame
  ctx.beginPath();
  ctx.moveTo(cx, cy - 26);
  ctx.lineTo(cx - 24, cy + 20);
  ctx.lineTo(cx + 24, cy + 20);
  ctx.closePath();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255,235,150,0.75)';
  ctx.stroke();

  // Single glowing All-Seeing Eye
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 13, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1f060c';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Vertical slit crimson pupil
  const pupilShiftX = Math.sin(animTime * 1.9) * 3.2;
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.ellipse(cx + pupilShiftX, cy + 2, 4.5, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#09090b';
  ctx.fillRect(cx + pupilShiftX - 1.2, cy - 3, 2.4, 10);

  // Crowned shadow HP Bar + Boss Title
  const barW = 76;
  const pct = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(cx - barW / 2, cy - 52, barW, 6);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(cx - barW / 2 + 1, cy - 51, (barW - 2) * pct, 4);

  ctx.font = 'bold 7px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#140308';
  ctx.fillText('DEWA IBLIS MANUSIA', cx + 1, cy - 57);
  ctx.fillStyle = '#fde047';
  ctx.fillText('DEWA IBLIS MANUSIA', cx, cy - 58);
  ctx.restore();
}

export function drawShadowDemonSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  animTime: number
): void {
  const hover = Math.sin(animTime * 6) * 2.5;
  ctx.save();
  const aura = ctx.createRadialGradient(x, y - 12 + hover, 2, x, y - 12 + hover, 20);
  aura.addColorStop(0, 'rgba(139,92,246,0.55)');
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(x, y - 12 + hover, 20, 0, Math.PI * 2);
  ctx.fill();

  // Dark silhouette body + horns + fiery eyes
  ctx.fillStyle = '#0f071f';
  ctx.fillRect(x - 7, y - 20 + hover, 14, 18);
  // Horns
  ctx.fillStyle = '#4c1d95';
  ctx.fillRect(x - 8, y - 26 + hover, 3, 7);
  ctx.fillRect(x + 5, y - 26 + hover, 3, 7);
  // Eyes
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(x - 4, y - 15 + hover, 2, 2);
  ctx.fillRect(x + 2, y - 15 + hover, 2, 2);

  ctx.font = 'bold 5px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d8b4fe';
  ctx.fillText('IBLIS', x, y - 29 + hover);
  ctx.restore();
}

export function drawFiveGodsBlessingAura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  animTime: number
): void {
  const colors = ['#fde047', '#38bdf8', '#c084fc', '#4ade80', '#fb7185'];
  ctx.save();
  const g = ctx.createRadialGradient(x, y - 8, 4, x, y - 8, 44);
  g.addColorStop(0, 'rgba(255,250,190,0.42)');
  g.addColorStop(1, 'rgba(255,250,190,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y - 8, 44, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 5; i++) {
    const a = animTime * 2.5 + (i / 5) * Math.PI * 2;
    const ox = x + Math.cos(a) * 28;
    const oy = y - 12 + Math.sin(a) * 18;
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ox, oy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = 'bold 6px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef08a';
  ctx.fillText('ABADI · 5 DEWA', x, y - 44);
  ctx.restore();
}

// ============================================================
// Restore Energy Block, Ghost Iblis, Stone Statue & Destroyed Ending
// ============================================================

export function normalizeRestoreEnergyBlocks(raw: unknown): RestoreEnergyBlock[] {
  if (!Array.isArray(raw)) return [];
  const out: RestoreEnergyBlock[] = [];
  for (let i = 0; i < raw.length && out.length < 24; i++) {
    const b = raw[i] as Partial<RestoreEnergyBlock> | null;
    if (!b || typeof b !== 'object') continue;
    if (typeof b.x !== 'number' || !Number.isFinite(b.x) || typeof b.y !== 'number' || !Number.isFinite(b.y)) continue;
    const maxHp =
      typeof b.maxHp === 'number' && Number.isFinite(b.maxHp) && b.maxHp > 0 ? Math.round(b.maxHp) : 120;
    const hp =
      typeof b.hp === 'number' && Number.isFinite(b.hp) ? Math.max(0, Math.min(maxHp, Math.round(b.hp))) : maxHp;
    if (hp <= 0) continue;
    const tx = typeof b.tx === 'number' && Number.isFinite(b.tx) ? Math.floor(b.tx) : Math.floor(b.x / 32);
    const ty = typeof b.ty === 'number' && Number.isFinite(b.ty) ? Math.floor(b.ty) : Math.floor(b.y / 32);
    out.push({
      id: typeof b.id === 'string' && b.id ? b.id : `reb_${i}_${tx}_${ty}`,
      tx,
      ty,
      x: b.x,
      y: b.y,
      hp,
      maxHp,
      lastUsedTime: typeof b.lastUsedTime === 'number' && Number.isFinite(b.lastUsedTime) ? b.lastUsedTime : undefined,
    });
  }
  return out;
}

export function createInitialDemonEndingState(): DemonEndingState {
  return {
    choice: 'none',
    choiceOpen: false,
    playerTurnedStatue: false,
    worldDestroyed: false,
    endingActive: false,
    endingSequenceState: 'idle',
    godsDescentTimer: 0,
    fiveGodsLine: undefined,
  };
}

export function normalizeDemonEndingState(
  raw: Partial<DemonEndingState> | undefined | null
): DemonEndingState {
  const fb = createInitialDemonEndingState();
  if (!raw || typeof raw !== 'object') return fb;
  const choice: DemonEndingChoice = raw.choice === 'yes' || raw.choice === 'no' ? raw.choice : 'none';
  const worldDestroyed = Boolean(raw.worldDestroyed && choice === 'no');
  const playerTurnedStatue = Boolean(raw.playerTurnedStatue && choice === 'no');
  const seq: EndingSequenceState =
    worldDestroyed || playerTurnedStatue
      ? 'ending_dialog'
      : 'idle';
  return {
    choice,
    choiceOpen: false,
    playerTurnedStatue,
    worldDestroyed,
    endingActive: Boolean(worldDestroyed || playerTurnedStatue),
    endingSequenceState: seq,
    godsDescentTimer:
      typeof raw.godsDescentTimer === 'number' && Number.isFinite(raw.godsDescentTimer)
        ? Math.max(0, Math.min(10, raw.godsDescentTimer))
        : 0,
    fiveGodsLine:
      typeof raw.fiveGodsLine === 'string'
        ? raw.fiveGodsLine
        : worldDestroyed
          ? 'kami sudah mencari mu dan kamu adalah masalahnya'
          : undefined,
  };
}

export function drawRestoreEnergyBlock(
  ctx: CanvasRenderingContext2D,
  block: RestoreEnergyBlock,
  x: number,
  y: number,
  animTime: number,
  showHint: boolean
): void {
  const pulse = 0.5 + 0.5 * Math.sin(animTime * 4.2 + block.tx);
  const ratio = Math.max(0, Math.min(1, block.hp / Math.max(1, block.maxHp)));
  ctx.save();

  // Energy aura glow
  const glow = ctx.createRadialGradient(x, y - 6, 3, x, y - 6, 22 + pulse * 6);
  glow.addColorStop(0, `rgba(94,234,212,${0.32 + pulse * 0.2})`);
  glow.addColorStop(1, 'rgba(20,184,166,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - 6, 22 + pulse * 6, 0, Math.PI * 2);
  ctx.fill();

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(x - 13, y + 6, 26, 6);

  // Isometric energy block body
  ctx.fillStyle = '#0f5e57';
  ctx.fillRect(x - 12, y - 10, 24, 19);
  ctx.fillStyle = '#14b8a6';
  ctx.fillRect(x - 11, y - 14, 22, 16);
  ctx.fillStyle = '#5eead4';
  ctx.fillRect(x - 9, y - 12, 18, 8);
  // Crisp rim
  ctx.strokeStyle = '#ccfbf1';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 11, y - 14, 22, 22);

  // Lightning bolt rune in center
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(x - 1, y - 10, 4, 3);
  ctx.fillRect(x - 3, y - 7, 5, 3);
  ctx.fillRect(x - 1, y - 4, 4, 3);
  ctx.fillRect(x - 2, y - 1, 2, 3);

  // Damage cracks based on HP ratio
  if (ratio < 0.75) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 12);
    ctx.lineTo(x - 3, y - 6);
    ctx.lineTo(x - 6, y - 1);
    if (ratio < 0.4) {
      ctx.moveTo(x + 8, y - 10);
      ctx.lineTo(x + 3, y - 4);
      ctx.lineTo(x + 7, y + 4);
    }
    ctx.stroke();
  }

  // Durability / HP bar when damaged
  if (ratio < 1) {
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(x - 12, y - 21, 24, 4);
    ctx.fillStyle = ratio > 0.5 ? '#2dd4bf' : ratio > 0.25 ? '#facc15' : '#ef4444';
    ctx.fillRect(x - 11, y - 20, Math.round(22 * ratio), 2);
  }

  ctx.font = 'bold 5px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#042f2e';
  ctx.fillText('Restore Energy', x + 1, y - 24);
  ctx.fillStyle = '#99f6e4';
  ctx.fillText('Restore Energy', x, y - 25);

  if (showHint) {
    ctx.fillStyle = '#fef08a';
    ctx.fillText('[E] Isi Energi Penuh', x, y - 32);
  }
  ctx.restore();
}

export function drawGhostDemonSprite(
  ctx: CanvasRenderingContext2D,
  ghost: GhostDemonEntity,
  x: number,
  y: number,
  animTime: number,
  showHint: boolean
): void {
  const hover = Math.sin(animTime * 4.1) * 4;
  const cx = x;
  const cy = y - 18 + hover;
  const isSmoke = ghost.attacking || ghost.smokeTimer > 0;
  ctx.save();

  if (isSmoke) {
    // Attacking form: thick billowing black/crimson smoke cloud
    for (let i = 0; i < 9; i++) {
      const a = animTime * 3.2 + (i / 9) * Math.PI * 2;
      const dist = 6 + (i % 3) * 8 + Math.sin(animTime * 6 + i) * 3;
      const rx = cx + Math.cos(a) * dist;
      const ry = cy + Math.sin(a) * (dist * 0.72);
      const r = 10 + (i % 3) * 5;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(69,10,10,0.72)' : 'rgba(9,9,11,0.78)';
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const core = ctx.createRadialGradient(cx, cy, 4, cx, cy, 34);
    core.addColorStop(0, 'rgba(0,0,0,0.88)');
    core.addColorStop(0.55, 'rgba(24,24,27,0.62)');
    core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Default form: near-invisible eerie distortion, ONLY glowing red eyes visible
    ctx.globalAlpha = 0.08 + 0.04 * Math.sin(animTime * 3);
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 14, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Piercing glowing crimson eyes (ALWAYS visible)
  const eyeGlow = ctx.createRadialGradient(cx, cy - 2, 1, cx, cy - 2, isSmoke ? 18 : 13);
  eyeGlow.addColorStop(0, 'rgba(239,68,68,0.62)');
  eyeGlow.addColorStop(1, 'rgba(239,68,68,0)');
  ctx.fillStyle = eyeGlow;
  ctx.beginPath();
  ctx.arc(cx, cy - 2, isSmoke ? 18 : 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ef4444';
  ctx.fillRect(cx - 7, cy - 4, 5, 3);
  ctx.fillRect(cx + 2, cy - 4, 5, 3);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(cx - 5, cy - 3, 2, 1);
  ctx.fillRect(cx + 3, cy - 3, 2, 1);

  // HP bar when damaged
  const pct = Math.max(0, Math.min(1, ghost.hp / Math.max(1, ghost.maxHp)));
  if (pct < 1) {
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(cx - 18, cy - 24, 36, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cx - 17, cy - 23, Math.round(34 * pct), 2);
  }

  ctx.font = 'bold 5px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = isSmoke ? '#fca5a5' : '#fecaca';
  ctx.fillText(isSmoke ? 'GHOST IBLIS (ASAP!)' : 'Ghost Iblis', cx, cy - 28);
  if (showHint) {
    ctx.fillStyle = '#fde047';
    ctx.fillText('[E] Minta Petunjuk', cx, cy - 36);
  }
  ctx.restore();
}

export function drawPlayerStoneStatue(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  animTime: number
): void {
  const pulse = 0.5 + 0.5 * Math.sin(animTime * 2);
  ctx.save();
  // Stone pedestal
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(x, y + 10, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#475569';
  ctx.fillRect(x - 11, y + 2, 22, 8);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(x - 9, y, 18, 3);

  // Frozen grey stone figure
  ctx.fillStyle = '#6b7280';
  ctx.fillRect(x - 6, y - 16, 12, 16);
  ctx.fillRect(x - 5, y - 26, 10, 10);
  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(x - 5, y - 16, 4, 15);
  ctx.fillRect(x - 4, y - 25, 3, 8);
  // Cracks in stone
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 4, y - 22);
  ctx.lineTo(x, y - 17);
  ctx.lineTo(x + 3, y - 10);
  ctx.stroke();

  // Faint divine seal halo
  ctx.strokeStyle = `rgba(253,224,71,${0.25 + pulse * 0.25})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y - 14, 18, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = 'bold 5px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e5e7eb';
  ctx.fillText('TERKUTUK · PATUNG', x, y - 34);
  ctx.restore();
}

export function drawWorldDestroyedOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  animTime: number
): void {
  ctx.save();
  // Apocalyptic ash & crimson sky tint
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  grad.addColorStop(0, 'rgba(30, 8, 12, 0.35)');
  grad.addColorStop(0.65, 'rgba(20, 4, 8, 0.68)');
  grad.addColorStop(1, 'rgba(5, 2, 4, 0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // World fracture fissures
  ctx.strokeStyle = `rgba(248, 113, 113, ${0.42 + 0.2 * Math.sin(animTime * 4)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.12, 0);
  ctx.lineTo(w * 0.26, h * 0.28);
  ctx.lineTo(w * 0.19, h * 0.58);
  ctx.lineTo(w * 0.34, h);
  ctx.moveTo(w * 0.86, 0);
  ctx.lineTo(w * 0.74, h * 0.32);
  ctx.lineTo(w * 0.81, h * 0.64);
  ctx.lineTo(w * 0.66, h);
  ctx.moveTo(w * 0.48, 0);
  ctx.lineTo(w * 0.45, h * 0.22);
  ctx.lineTo(w * 0.53, h * 0.44);
  ctx.stroke();

  // Falling ash & embers
  for (let i = 0; i < 42; i++) {
    const ex = ((i * 113 + animTime * 18) % w + w) % w;
    const ey = ((i * 79 + animTime * (28 + (i % 4) * 8)) % h + h) % h;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(251,146,60,0.75)' : 'rgba(229,231,235,0.45)';
    ctx.fillRect(ex, ey, i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2);
  }
  ctx.restore();
}

export function drawFiveGodsDescentEffects(
  ctx: CanvasRenderingContext2D,
  targetX: number,
  targetY: number,
  phase: 'gods_descending' | 'ghost_execution',
  progress: number,
  animTime: number
): void {
  const colors = ['#fde047', '#38bdf8', '#c084fc', '#4ade80', '#fb7185'];
  const p = Math.max(0, Math.min(1, progress));
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const ang = -Math.PI + (i / 4) * Math.PI;
    const spread = phase === 'gods_descending' ? 92 - p * 22 : 70;
    const gx = targetX + Math.cos(ang) * spread;
    const gy =
      phase === 'gods_descending'
        ? targetY - 260 + p * 185 + Math.sin(animTime * 6 + i) * 4
        : targetY - 75 + Math.sin(animTime * 10 + i) * 3;

    // Sky descent pillar
    ctx.globalAlpha = phase === 'gods_descending' ? 0.25 + p * 0.3 : 0.45;
    const pillar = ctx.createLinearGradient(gx, gy - 220, gx, gy);
    pillar.addColorStop(0, 'rgba(255,255,255,0)');
    pillar.addColorStop(1, colors[i]);
    ctx.fillStyle = pillar;
    ctx.fillRect(gx - 6, gy - 220, 12, 220);

    // Radiant orb silhouette for each God
    ctx.globalAlpha = 1;
    const orb = ctx.createRadialGradient(gx, gy, 2, gx, gy, 22);
    orb.addColorStop(0, '#ffffff');
    orb.addColorStop(0.45, colors[i]);
    orb.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(gx, gy, 22, 0, Math.PI * 2);
    ctx.fill();

    // Execution beams straight onto Ghost Iblis during Fase B
    if (phase === 'ghost_execution') {
      const flicker = 0.72 + 0.28 * Math.sin(animTime * 42 + i * 2);
      ctx.save();
      ctx.globalAlpha = flicker;
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(targetX + (Math.random() - 0.5) * 6, targetY - 14 + (Math.random() - 0.5) * 6);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }
  if (phase === 'ghost_execution') {
    const burst = ctx.createRadialGradient(targetX, targetY - 14, 4, targetX, targetY - 14, 34 + p * 30);
    burst.addColorStop(0, 'rgba(255,255,255,0.92)');
    burst.addColorStop(0.45, 'rgba(253,224,71,0.55)');
    burst.addColorStop(1, 'rgba(239,68,68,0)');
    ctx.fillStyle = burst;
    ctx.beginPath();
    ctx.arc(targetX, targetY - 14, 34 + p * 30, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawAftermathFires(
  ctx: CanvasRenderingContext2D,
  fires: { x: number; y: number; scale: number; phase: number }[],
  toScreenX: (wx: number) => number,
  toScreenY: (wy: number) => number,
  animTime: number
): void {
  if (fires.length === 0) return;
  ctx.save();
  for (let i = 0; i < fires.length; i++) {
    const f = fires[i];
    const sx = toScreenX(f.x);
    const sy = toScreenY(f.y);
    const sway = Math.sin(animTime * 9 + f.phase) * 2.2;
    const h = (11 + Math.sin(animTime * 12 + f.phase * 1.7) * 3) * f.scale;
    const w = 9 * f.scale;

    // Charred scorch ring
    ctx.fillStyle = 'rgba(15,10,12,0.52)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, w * 1.15, w * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft rising smoke wisp
    const smokeY = sy - h - ((animTime * 16 + f.phase * 7) % 16);
    ctx.fillStyle = 'rgba(30,27,34,0.38)';
    ctx.beginPath();
    ctx.arc(sx + sway * 1.5, smokeY, 5 * f.scale, 0, Math.PI * 2);
    ctx.fill();

    // Crisp pixel flame layers (outer orange -> core yellow -> white spark)
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(sx - w * 0.5, sy - h * 0.6, w, h * 0.65);
    ctx.fillRect(sx - w * 0.35 + sway * 0.4, sy - h, w * 0.7, h * 0.55);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(sx - w * 0.28 + sway * 0.3, sy - h * 0.72, w * 0.56, h * 0.52);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(sx - 2, sy - h * 0.45, 4, Math.max(3, h * 0.28));
  }
  ctx.restore();
}

export function drawWhiteFlashOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  alpha: number
): void {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export function drawDemonPortalVfx(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  playerX: number,
  playerY: number,
  phase: 'summoning' | 'abducting' | 'arena_arrival',
  progress: number,
  animTime: number
): void {
  const p = Math.max(0, Math.min(1, progress));
  const rx = (phase === 'arena_arrival' ? 42 * (1 - p * 0.4) : 16 + p * 28);
  const ry = rx * 0.58;
  ctx.save();

  // Dark vortex ring
  const grad = ctx.createRadialGradient(px, py - 12, 3, px, py - 12, rx * 1.45);
  grad.addColorStop(0, 'rgba(15, 0, 12, 0.94)');
  grad.addColorStop(0.55, 'rgba(127, 29, 29, 0.72)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(px, py - 12, rx * 1.45, ry * 1.45, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(px, py - 12, rx, ry, animTime * 1.6, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#fca5a5';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(px, py - 12, rx * 0.68, ry * 0.68, -animTime * 2.4, 0, Math.PI * 2);
  ctx.stroke();

  // Crimson energy tether pulling the player into the portal
  if (phase === 'abducting' || phase === 'summoning') {
    ctx.strokeStyle = phase === 'abducting' ? '#ef4444' : 'rgba(239,68,68,0.55)';
    ctx.lineWidth = phase === 'abducting' ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(px, py - 12);
    ctx.quadraticCurveTo(
      (px + playerX) * 0.5,
      Math.min(py, playerY) - 24 + Math.sin(animTime * 18) * 6,
      playerX,
      playerY - 10
    );
    ctx.stroke();
  }
  ctx.restore();
}

export function drawContractLaserBeams(
  ctx: CanvasRenderingContext2D,
  beams: { x1: number; y1: number; x2: number; y2: number; life: number; maxLife: number; color: string }[],
  toScreenX: (wx: number) => number,
  toScreenY: (wy: number) => number
): void {
  if (beams.length === 0) return;
  ctx.save();
  for (let i = 0; i < beams.length; i++) {
    const b = beams[i];
    const ratio = Math.max(0, Math.min(1, b.life / Math.max(0.01, b.maxLife)));
    const sx1 = toScreenX(b.x1);
    const sy1 = toScreenY(b.y1);
    const sx2 = toScreenX(b.x2);
    const sy2 = toScreenY(b.y2);

    ctx.globalAlpha = ratio * 0.45;
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 10 * ratio + 2;
    ctx.beginPath();
    ctx.moveTo(sx1, sy1);
    ctx.lineTo(sx2, sy2);
    ctx.stroke();

    ctx.globalAlpha = ratio * 0.9;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4.5 * ratio + 1;
    ctx.stroke();

    ctx.globalAlpha = ratio;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8 * ratio + 0.6;
    ctx.stroke();

    // Impact ring
    ctx.fillStyle = '#fef2f2';
    ctx.beginPath();
    ctx.arc(sx2, sy2, 6 * ratio + 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawDarkSmokeAura(
  ctx: CanvasRenderingContext2D,
  pool: { active: boolean; ox: number; oy: number; r: number; life: number; maxLife: number }[],
  playerScreenX: number,
  playerScreenY: number,
  animTime: number
): void {
  ctx.save();
  // Subtle dark demonic floor halo
  const halo = ctx.createRadialGradient(playerScreenX, playerScreenY - 6, 4, playerScreenX, playerScreenY - 6, 30);
  halo.addColorStop(0, 'rgba(15, 5, 22, 0.52)');
  halo.addColorStop(0.65, 'rgba(127, 29, 29, 0.25)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(playerScreenX, playerScreenY - 6, 30 + Math.sin(animTime * 6) * 2, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < pool.length; i++) {
    const p = pool[i];
    if (!p.active) continue;
    const alpha = Math.max(0, Math.min(1, p.life / Math.max(0.01, p.maxLife))) * 0.68;
    ctx.fillStyle = `rgba(18, 10, 26, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(playerScreenX + p.ox, playerScreenY + p.oy, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFiveGodsDuelUnits(
  ctx: CanvasRenderingContext2D,
  units: FiveGodDuelUnit[],
  toScreenX: (wx: number) => number,
  toScreenY: (wy: number) => number,
  animTime: number
): void {
  ctx.save();
  for (let i = 0; i < units.length; i++) {
    const g = units[i];
    if (!g.alive) continue;
    const sx = toScreenX(g.x);
    const sy = toScreenY(g.y) + Math.sin(animTime * 4.5 + i * 1.4) * 3;

    // Sky halo
    const aura = ctx.createRadialGradient(sx, sy, 2, sx, sy, 24);
    aura.addColorStop(0, '#ffffff');
    aura.addColorStop(0.45, g.color);
    aura.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(sx, sy, 24, 0, Math.PI * 2);
    ctx.fill();

    // Diamond divine core
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 11);
    ctx.lineTo(sx + 8, sy);
    ctx.lineTo(sx, sy + 11);
    ctx.lineTo(sx - 8, sy);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = g.color;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Compact HP bar above each God
    const ratio = Math.max(0, Math.min(1, g.hp / Math.max(1, g.maxHp)));
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(sx - 14, sy - 20, 28, 4);
    ctx.fillStyle = g.color;
    ctx.fillRect(sx - 13, sy - 19, Math.round(26 * ratio), 2);
  }
  ctx.restore();
}

export function drawDoomApocalypseOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  progress: number,
  animTime: number
): void {
  const p = Math.max(0, Math.min(1, progress));
  ctx.save();
  // Dark blood-red apocalyptic sky wash
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, `rgba(69, 10, 10, ${(0.28 + p * 0.42).toFixed(2)})`);
  grad.addColorStop(0.55, `rgba(127, 29, 29, ${(0.18 + p * 0.34).toFixed(2)})`);
  grad.addColorStop(1, `rgba(15, 5, 10, ${(0.35 + p * 0.45).toFixed(2)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Expanding jagged crimson fissures across viewport
  const crackCount = Math.min(8, Math.floor(2 + p * 6));
  ctx.strokeStyle = `rgba(251, 146, 60, ${(0.45 + 0.35 * Math.sin(animTime * 12)).toFixed(2)})`;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < crackCount; i++) {
    const bx = ((i + 0.5) / 8) * w;
    const by = i % 2 === 0 ? h : h * 0.85;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.sin(i * 3.1) * 32, by - 65 * p);
    ctx.lineTo(bx - Math.cos(i * 2.4) * 28, by - 135 * p);
    ctx.stroke();
  }
  ctx.restore();
}
