import { TILE_SIZE } from './constants';
import {
  CivilizationState,
  ImperialHeroState,
  NpcHeroPower,
  NpcHeroState,
  NpcHeroSystemState,
} from './types';

// ---------- Seeded deterministic RNG (saved inside CivilizationState so reload cannot reroll!) ----------
function nextSeededRand(seed: number): { value: number; nextSeed: number } {
  let s = (seed >>> 0) || 123456789;
  s ^= s << 13;
  s ^= s >>> 17;
  s ^= s << 5;
  const nextSeed = s >>> 0;
  return { value: (nextSeed % 100000) / 100000, nextSeed };
}

const HERO_FIRST_NAMES = [
  'Aurel',
  'Kaelen',
  'Lyra',
  'Thalor',
  'Seren',
  'Bram',
  'Elowen',
  'Darius',
  'Caelia',
  'Ronan',
  'Miriel',
  'Valen',
];

const HERO_TITLES = [
  'Cahaya Fajar',
  'Penjaga Elaria',
  'Bintang Senja',
  'Pelindung Rakyat',
  'Pedang Angin',
  'Perisai Perak',
];

const HERO_POWERS: NpcHeroPower[] = [
  'guardian_aura',
  'storm_blade',
  'sun_heal',
  'shield_bearer',
];

export const NPC_HERO_POWER_LABELS: Record<NpcHeroPower, string> = {
  guardian_aura: 'Aura Penjaga',
  storm_blade: 'Tebasan Badai',
  sun_heal: 'Sinar Pemulih',
  shield_bearer: 'Perisai Suci',
};

const HERO_SKINS = ['#f3cfb1', '#e0b08a', '#c9936d', '#f5d9c3'];
const HERO_HAIRS = ['#f2d16b', '#523622', '#c85b3a', '#e8edf5', '#2a2230'];
const HERO_CLOAKS = ['#2d7dd2', '#c93b3b', '#2d936c', '#9c4dca', '#d4a017'];
const HERO_ARMORS = ['#dbe7f5', '#f2e4bd', '#c8d6e5', '#e8d5c4'];

export function createInitialNpcHeroSystem(seed: number): NpcHeroSystemState {
  const safeSeed = ((seed ^ 0x5f3759df) >>> 0) || 987654321;
  const r = nextSeededRand(safeSeed);
  return {
    active: null,
    nextRollDay: 2 + Math.floor(r.value * 4), // First chance between day 2..5
    rngSeed: r.nextSeed,
    history: [],
    mourningUntilDay: 0,
  };
}

export function createInitialImperialHeroState(): ImperialHeroState {
  return {
    status: 'none',
    auraEnabled: true,
    requiredContribution: 120,
    requiredRep: 55,
    requiredThreats: 2,
    threatsDefeated: 0,
    questsCompleted: 0,
  };
}

export function normalizeHeroSystems(
  civ: CivilizationState,
  worldSeed = 1337
): void {
  if (!civ.npcHero) {
    civ.npcHero = createInitialNpcHeroSystem(worldSeed);
  } else {
    if (!Array.isArray(civ.npcHero.history)) civ.npcHero.history = [];
    if (typeof civ.npcHero.nextRollDay !== 'number') civ.npcHero.nextRollDay = 2;
    if (typeof civ.npcHero.rngSeed !== 'number' || civ.npcHero.rngSeed === 0) {
      civ.npcHero.rngSeed = ((worldSeed ^ 0x5f3759df) >>> 0) || 987654321;
    }
    if (typeof civ.npcHero.mourningUntilDay !== 'number') civ.npcHero.mourningUntilDay = 0;
  }

  if (!civ.imperialHero) {
    civ.imperialHero = createInitialImperialHeroState();
  } else {
    if (!civ.imperialHero.status) civ.imperialHero.status = 'none';
    if (typeof civ.imperialHero.requiredContribution !== 'number') civ.imperialHero.requiredContribution = 120;
    if (typeof civ.imperialHero.requiredRep !== 'number') civ.imperialHero.requiredRep = 55;
    if (typeof civ.imperialHero.requiredThreats !== 'number') civ.imperialHero.requiredThreats = 2;
    if (typeof civ.imperialHero.threatsDefeated !== 'number') civ.imperialHero.threatsDefeated = 0;
    if (typeof civ.imperialHero.questsCompleted !== 'number') civ.imperialHero.questsCompleted = 0;
    if (typeof civ.imperialHero.auraEnabled !== 'boolean') civ.imperialHero.auraEnabled = true;
  }
}

export interface NpcHeroDayResult {
  event?: 'born' | 'matured' | 'aging' | 'died';
  heroName?: string;
  heroTitle?: string;
  notice?: string;
}

/**
 * Advances the short-lived True Hero NPC lifecycle strictly by game day:
 *   Day birthDay      : Lahir / muncul sebagai bayi/awal Pahlawan
 *   Day birthDay + 2  : Dewasa & aktif membantu/melindungi desa
 *   Day birthDay + 3  : Menua / melemah
 *   Day birthDay + 4  : Meninggal -> arsip sejarah & masa berkabung warga
 */
export function advanceNpcHeroDay(
  civ: CivilizationState,
  day: number,
  villageCenterTx: number,
  villageCenterTy: number
): NpcHeroDayResult {
  normalizeHeroSystems(civ);
  const sys = civ.npcHero!;

  // Clear mourning message once day passes mourningUntilDay
  if (sys.mourningUntilDay > 0 && day > sys.mourningUntilDay) {
    sys.mourningUntilDay = 0;
  }

  if (sys.active) {
    const h = sys.active;
    const ageDays = day - h.birthDay;

    if (ageDays >= 4) {
      // Hero passes away at Day 5 (birthDay + 4)
      sys.history.unshift({
        name: h.name,
        title: h.title,
        power: h.power,
        birthDay: h.birthDay,
        deathDay: day,
        deeds: h.deeds,
      });
      if (sys.history.length > 16) sys.history.length = 16;

      sys.lastMourningName = h.name;
      sys.mourningUntilDay = day + 1;
      const deadName = h.name;
      const deadTitle = h.title;
      sys.active = null;

      // Cooldown 2..6 days before rolling the next True Hero birth (deterministic seed)
      const r = nextSeededRand(sys.rngSeed);
      sys.rngSeed = r.nextSeed;
      sys.nextRollDay = day + 2 + Math.floor(r.value * 5);

      return {
        event: 'died',
        heroName: deadName,
        heroTitle: deadTitle,
        notice: `Desa berkabung... ${deadName} (${deadTitle}) telah tiada.`,
      };
    }

    if (ageDays === 3 && h.stage !== 'elder') {
      h.stage = 'elder';
      h.maxHp = 110;
      h.hp = Math.min(h.hp, 110);
      return {
        event: 'aging',
        heroName: h.name,
        heroTitle: h.title,
        notice: `Sang Pahlawan ${h.name} mulai menua dan kekuatannya perlahan melemah.`,
      };
    }

    if (ageDays >= 2 && h.stage === 'child') {
      h.stage = 'adult';
      h.maxHp = 220;
      h.hp = 220;
      h.discovered = true;
      return {
        event: 'matured',
        heroName: h.name,
        heroTitle: h.title,
        notice: `Rumor desa: ${h.name} (${h.title}) kini dewasa dan melindungi Elaria!`,
      };
    }
    return {};
  }

  // No active True Hero: check deterministic random birth roll
  if (day < sys.nextRollDay) return {};

  let r = nextSeededRand(sys.rngSeed);
  sys.rngSeed = r.nextSeed;
  // 55% daily chance when cooldown is ready; otherwise wait 1..2 days
  if (r.value > 0.55) {
    sys.nextRollDay = day + 1 + (r.value > 0.8 ? 1 : 0);
    return {};
  }

  const pickFrom = <T,>(arr: T[]): T => {
    r = nextSeededRand(sys.rngSeed);
    sys.rngSeed = r.nextSeed;
    return arr[Math.floor(r.value * arr.length) % arr.length];
  };

  const name = pickFrom(HERO_FIRST_NAMES);
  const title = pickFrom(HERO_TITLES);
  const power = pickFrom(HERO_POWERS);
  const skinColor = pickFrom(HERO_SKINS);
  const hairColor = pickFrom(HERO_HAIRS);
  const cloakColor = pickFrom(HERO_CLOAKS);
  const armorColor = pickFrom(HERO_ARMORS);

  r = nextSeededRand(sys.rngSeed);
  sys.rngSeed = r.nextSeed;
  const offX = Math.round((r.value - 0.5) * 4);
  r = nextSeededRand(sys.rngSeed);
  sys.rngSeed = r.nextSeed;
  const offY = Math.round((r.value - 0.5) * 4);

  const homeTx = villageCenterTx + offX;
  const homeTy = villageCenterTy + offY;

  sys.active = {
    id: `hero_${day}_${sys.rngSeed & 0xffff}`,
    name,
    title,
    power,
    stage: 'child',
    birthDay: day,
    x: (homeTx + 0.5) * TILE_SIZE,
    y: (homeTy + 0.5) * TILE_SIZE,
    homeTx,
    homeTy,
    facingLeft: false,
    skinColor,
    hairColor,
    cloakColor,
    armorColor,
    hp: 65,
    maxHp: 65,
    deeds: 0,
    discovered: true,
    lastActionTime: 0,
  };

  return {
    event: 'born',
    heroName: name,
    heroTitle: title,
    notice: `Cahaya singkat menyinari langit... Seorang bayi berbakat (${name}) lahir di desa!`,
  };
}

// ---------- Imperial Hero Recognition (Builds directly on CivilizationState.contributionScore & heroTitle!) ----------
export function recordHeroThreatDefeat(civ: CivilizationState, amount = 1): void {
  normalizeHeroSystems(civ);
  civ.imperialHero!.threatsDefeated += amount;
}

export function checkImperialHeroEligibility(
  civ: CivilizationState,
  villageRep: number,
  day: number
): boolean {
  normalizeHeroSystems(civ);
  const imp = civ.imperialHero!;
  if (imp.status !== 'none') return false;
  const contrib = civ.contributionScore ?? 0;
  if (
    contrib >= imp.requiredContribution &&
    villageRep >= imp.requiredRep &&
    imp.threatsDefeated >= imp.requiredThreats
  ) {
    imp.status = 'eligible';
    imp.decreeIssuedDay = day;
    return true;
  }
  return false;
}

export function grantImperialRecognition(civ: CivilizationState, day: number): boolean {
  normalizeHeroSystems(civ);
  const imp = civ.imperialHero!;
  if (imp.status !== 'eligible') return false;
  imp.status = 'recognized';
  imp.recognizedDay = day;
  imp.auraEnabled = true;
  civ.heroTitle = 'Champion of Elaria';
  civ.events.unshift({
    id: `imp_hero_${day}`,
    day,
    kind: 'treaty',
    title: 'Dekrit Pengakuan Kekaisaran!',
    detail: 'Kekaisaran secara resmi menobatkanmu sebagai Pahlawan Kekaisaran (Champion of Elaria).',
  });
  return true;
}

// ---------- Transient Pooled Friendly Magical Creatures ----------
export interface LuminousStagEntity {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  alpha: number;
  life: number;
  maxLife: number;
  facingLeft: boolean;
  animTime: number;
  guiding: boolean;
}

export interface GlowingSpriteEntity {
  active: boolean;
  x: number;
  y: number;
  baseY: number;
  vx: number;
  phase: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  buffed: boolean;
}

export function createEmptyLuminousStag(): LuminousStagEntity {
  return {
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    targetX: 0,
    targetY: 0,
    alpha: 0,
    life: 0,
    maxLife: 34,
    facingLeft: false,
    animTime: 0,
    guiding: false,
  };
}

export function createGlowingSpritePool(cap = 6): GlowingSpriteEntity[] {
  const pool: GlowingSpriteEntity[] = [];
  const colors = ['#7df9ff', '#ffe066', '#98ffb8', '#c8b6ff'];
  for (let i = 0; i < cap; i++) {
    pool.push({
      active: false,
      x: 0,
      y: 0,
      baseY: 0,
      vx: 0,
      phase: i * 1.1,
      color: colors[i % colors.length],
      alpha: 0,
      life: 0,
      maxLife: 18,
      buffed: false,
    });
  }
  return pool;
}

/**
 * Crisp pixel-art Luminous Stag (mythic gentle spirit guide at night).
 */
export function drawLuminousStagSprite(
  ctx: CanvasRenderingContext2D,
  stag: LuminousStagEntity,
  screenX: number,
  screenY: number,
  worldTime: number
): void {
  if (!stag.active || stag.alpha <= 0.02) return;
  const x = Math.round(screenX);
  const y = Math.round(screenY);
  const dir = stag.facingLeft ? -1 : 1;
  const moving = stag.vx * stag.vx + stag.vy * stag.vy > 16;
  const bob = moving ? Math.round(Math.sin(worldTime * 8) * 1.4) : Math.round(Math.sin(worldTime * 2.6) * 0.8);

  ctx.save();
  ctx.globalAlpha = stag.alpha;

  // Soft outer aura ring (fast translucent rect/circle — zero gradient allocation!)
  ctx.fillStyle = 'rgba(130, 240, 255, 0.16)';
  ctx.beginPath();
  ctx.arc(x, y - 6 + bob, 19 + Math.sin(worldTime * 3) * 2, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  const stride = moving ? Math.round(Math.sin(worldTime * 9) * 2) : 0;
  ctx.fillStyle = '#c8f6ff';
  ctx.fillRect(x - 6, y + bob - 3 + stride, 2, 7);
  ctx.fillRect(x - 2, y + bob - 3 - stride, 2, 7);
  ctx.fillRect(x + 2, y + bob - 3 + stride, 2, 7);
  ctx.fillRect(x + 5, y + bob - 3 - stride, 2, 7);

  // Body
  ctx.fillStyle = '#e8fcff';
  ctx.fillRect(x - 8, y - 10 + bob, 16, 8);
  ctx.fillStyle = '#9ceeff';
  ctx.fillRect(x - 7, y - 9 + bob, 14, 2);

  // Tail
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - dir * 10, y - 11 + bob, 3, 3);

  // Neck & Head
  const hx = x + dir * 7;
  ctx.fillStyle = '#e8fcff';
  ctx.fillRect(hx - 2, y - 17 + bob, 5, 9);
  ctx.fillRect(hx + (dir > 0 ? 0 : -4), y - 20 + bob, 6, 5);
  // Glowing Eye
  ctx.fillStyle = '#ffe98a';
  ctx.fillRect(hx + dir * 2, y - 19 + bob, 2, 2);

  // Radiant Golden-Cyan Antlers
  ctx.fillStyle = '#fff0a8';
  ctx.fillRect(hx - 1, y - 24 + bob, 2, 5);
  ctx.fillRect(hx - 4, y - 26 + bob, 3, 2);
  ctx.fillRect(hx + 1, y - 27 + bob, 3, 2);
  ctx.fillRect(hx + dir * 4, y - 29 + bob, 2, 3);

  ctx.restore();
}

/**
 * Tiny luminous butterfly/sprite drifting gently in nature and at night.
 */
export function drawGlowingSprite(
  ctx: CanvasRenderingContext2D,
  sp: GlowingSpriteEntity,
  screenX: number,
  screenY: number,
  worldTime: number
): void {
  if (!sp.active || sp.alpha <= 0.02) return;
  const x = Math.round(screenX);
  const y = Math.round(screenY);
  const flap = Math.sin(worldTime * 14 + sp.phase) > 0 ? 2 : 1;

  ctx.save();
  ctx.globalAlpha = sp.alpha * 0.25;
  ctx.fillStyle = sp.color;
  ctx.fillRect(x - 4, y - 4, 9, 9);
  ctx.globalAlpha = sp.alpha;
  // Wings
  ctx.fillRect(x - 3, y - flap, 2, flap + 1);
  ctx.fillRect(x + 2, y - flap, 2, flap + 1);
  // Core spark
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, 2, 2);
  ctx.restore();
}

/**
 * Draws the short-lived True Hero NPC with clear stage silhouettes:
 * - child: small glowing infant/toddler bundle
 * - adult: armored champion with flowing cape, weapon & subtle aura
 * - elder: silver-haired mentor with wooden cane & soft faded aura
 */
export function drawNpcHeroSprite(
  ctx: CanvasRenderingContext2D,
  hero: NpcHeroState,
  screenX: number,
  screenY: number,
  worldTime: number,
  showLabel: boolean
): void {
  const x = Math.round(screenX);
  const y = Math.round(screenY);

  // Soft stage aura
  ctx.save();
  if (hero.stage === 'adult') {
    ctx.fillStyle = 'rgba(255, 224, 110, 0.2)';
    ctx.beginPath();
    ctx.arc(x, y - 6, 15 + Math.sin(worldTime * 4) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (hero.stage === 'child') {
    ctx.fillStyle = 'rgba(130, 238, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y - 3, 9 + Math.sin(worldTime * 3.5) * 1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(215, 225, 240, 0.14)';
    ctx.beginPath();
    ctx.arc(x, y - 5, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(x - (hero.stage === 'child' ? 4 : 6), y + 4, hero.stage === 'child' ? 8 : 12, 4);

  const bob =
    hero.stage === 'elder'
      ? Math.round(Math.sin(worldTime * 3.2) * 0.6)
      : Math.round(Math.sin(worldTime * 6.5) * 1);

  if (hero.stage === 'child') {
    // Small glowing toddler hero
    ctx.fillStyle = '#1f1610';
    ctx.fillRect(x - 4, y - 7 + bob, 8, 9);
    ctx.fillStyle = hero.cloakColor;
    ctx.fillRect(x - 3, y - 6 + bob, 6, 7);
    ctx.fillStyle = hero.skinColor;
    ctx.fillRect(x - 3, y - 12 + bob, 6, 6);
    ctx.fillStyle = hero.hairColor;
    ctx.fillRect(x - 3, y - 13 + bob, 6, 2);
    // Tiny star crown mark
    ctx.fillStyle = '#ffe680';
    ctx.fillRect(x - 1, y - 16 + bob, 2, 2);
  } else {
    const isElder = hero.stage === 'elder';
    const bodyTop = y - (isElder ? 10 : 12) + bob;
    const headTop = bodyTop - 8;

    // Heroic Cape
    ctx.fillStyle = isElder ? '#6f7785' : hero.cloakColor;
    ctx.fillRect(hero.facingLeft ? x + 2 : x - 6, bodyTop, 4, isElder ? 10 : 13);

    // Legs
    ctx.fillStyle = '#2b2119';
    ctx.fillRect(x - 3, y + bob - 2, 2, 5);
    ctx.fillRect(x + 1, y + bob - 2, 2, 5);

    // Armor body
    ctx.fillStyle = '#1f1610';
    ctx.fillRect(x - 5, bodyTop - 1, 10, 12);
    ctx.fillStyle = isElder ? '#aeb8c4' : hero.armorColor;
    ctx.fillRect(x - 4, bodyTop, 8, 10);
    ctx.fillStyle = isElder ? '#7a828c' : '#f2c94c';
    ctx.fillRect(x - 4, bodyTop + 6, 8, 2);

    // Head
    ctx.fillStyle = '#1f1610';
    ctx.fillRect(x - 5, headTop - 1, 10, 10);
    ctx.fillStyle = hero.skinColor;
    ctx.fillRect(x - 4, headTop, 8, 8);
    ctx.fillStyle = isElder ? '#e2e8f0' : hero.hairColor;
    ctx.fillRect(x - 4, headTop, 8, 3);

    // Crown / circlet for adult Hero
    if (!isElder) {
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(x - 4, headTop - 2, 8, 2);
      ctx.fillRect(x - 1, headTop - 4, 2, 2);
      // Radiant blade or shield
      const wx = hero.facingLeft ? x - 7 : x + 5;
      ctx.fillStyle = hero.power === 'shield_bearer' ? '#90caf9' : '#e0f7fa';
      ctx.fillRect(wx, bodyTop - 5, 2, 14);
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(wx - 1, bodyTop + 4, 4, 2);
    } else {
      // Wooden walking cane for aging hero
      const cx = hero.facingLeft ? x - 6 : x + 5;
      ctx.fillStyle = '#6e4c2e';
      ctx.fillRect(cx, bodyTop + 1, 2, 11);
    }
  }

  if (showLabel) {
    const stageTag =
      hero.stage === 'child' ? 'Tunas' : hero.stage === 'adult' ? 'Dewasa' : 'Senja';
    ctx.font = 'bold 6px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    const label = `★ ${hero.name} (${stageTag})`;
    ctx.fillStyle = '#140f0a';
    ctx.fillText(label, x + 1, y - (hero.stage === 'child' ? 19 : 26));
    ctx.fillStyle = hero.stage === 'adult' ? '#ffe680' : hero.stage === 'child' ? '#9ceeff' : '#cfd8dc';
    ctx.fillText(label, x, y - (hero.stage === 'child' ? 20 : 27));
  }
}
