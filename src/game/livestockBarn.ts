import { TILE_SIZE } from './constants';
import type { BarnAnimal, BarnAnimalSpecies, BarnFeedItemId, BarnMeatItemId } from './types';

export interface BarnSpeciesMeta {
  species: BarnAnimalSpecies;
  label: string;
  emoji: string;
  buyPrice: number;
  maxPerBarn: number;
  feedsNeeded: number;
  meatItem: BarnMeatItemId;
  meatCount: number;
  bonusItem: 'egg' | 'milk' | 'wool';
  bonusCount: number;
  penMinTx: number;
  penMaxTx: number;
  penMinTy: number;
  penMaxTy: number;
}

export const BARN_SPECIES_LIST: BarnAnimalSpecies[] = ['chicken', 'cow', 'sheep'];

export const BARN_SPECIES_META: Record<BarnAnimalSpecies, BarnSpeciesMeta> = {
  chicken: {
    species: 'chicken',
    label: 'Ayam',
    emoji: '🐔',
    buyPrice: 40,
    maxPerBarn: 6,
    feedsNeeded: 2,
    meatItem: 'chicken_meat',
    meatCount: 2,
    bonusItem: 'egg',
    bonusCount: 1,
    penMinTx: 1.4,
    penMaxTx: 4.1,
    penMinTy: 2.3,
    penMaxTy: 5.2,
  },
  cow: {
    species: 'cow',
    label: 'Sapi',
    emoji: '🐄',
    buyPrice: 140,
    maxPerBarn: 4,
    feedsNeeded: 3,
    meatItem: 'beef',
    meatCount: 3,
    bonusItem: 'milk',
    bonusCount: 1,
    penMinTx: 4.7,
    penMaxTx: 7.4,
    penMinTy: 2.3,
    penMaxTy: 5.2,
  },
  sheep: {
    species: 'sheep',
    label: 'Domba',
    emoji: '🐑',
    buyPrice: 95,
    maxPerBarn: 4,
    feedsNeeded: 2,
    meatItem: 'mutton',
    meatCount: 2,
    bonusItem: 'wool',
    bonusCount: 1,
    penMinTx: 8.0,
    penMaxTx: 10.6,
    penMinTy: 2.3,
    penMaxTy: 5.2,
  },
};

export const BARN_FEED_META: Record<
  BarnFeedItemId,
  { label: string; feedPower: number; buyPrice?: number; desc: string }
> = {
  leaf: {
    label: 'Daun',
    feedPower: 1,
    desc: 'Didapat saat menebang pohon',
  },
  wildflower: {
    label: 'Bunga',
    feedPower: 1,
    desc: 'Bunga liar dari alam',
  },
  animal_feed: {
    label: 'Pakan Ternak',
    feedPower: 2,
    buyPrice: 10,
    desc: 'Bisa dibeli langsung dari NPC',
  },
};

export const OGRE_MEAT_PRICES: Record<BarnMeatItemId, { label: string; price: number }> = {
  chicken_meat: { label: 'Daging Ayam', price: 28 },
  mutton: { label: 'Daging Domba', price: 42 },
  beef: { label: 'Daging Sapi', price: 58 },
  raw_meat: { label: 'Daging Mentah', price: 30 },
};

const NAMES_BY_SPECIES: Record<BarnAnimalSpecies, string[]> = {
  chicken: ['Piko', 'Meli', 'Cici', 'Kukuru', 'Toto', 'Nana'],
  cow: ['Sari', 'Bima', 'Moka', 'Karamel', 'Lala', 'Bunga'],
  sheep: ['Kapas', 'Awan', 'Salju', 'Wolli', 'Ceri', 'Sura'],
};

export function createBarnAnimal(species: BarnAnimalSpecies, day: number, index: number): BarnAnimal {
  const meta = BARN_SPECIES_META[species];
  const pool = NAMES_BY_SPECIES[species];
  const baseName = pool[index % pool.length];
  const suffix = Math.floor(index / pool.length);
  return {
    id: `ba_${species}_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    species,
    name: suffix > 0 ? `${baseName} ${suffix + 1}` : baseName,
    fed: 0,
    feedsNeeded: meta.feedsNeeded,
    ready: false,
    addedDay: day,
    seed: (index + 1) * 137 + Math.floor(Math.random() * 99),
  };
}

export function normalizeBarnAnimalsMap(raw: unknown): Map<string, BarnAnimal[]> {
  const map = new Map<string, BarnAnimal[]>();
  if (!raw || typeof raw !== 'object') return map;
  for (const [k, list] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue;
    const clean: BarnAnimal[] = [];
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const o = item as Partial<BarnAnimal>;
      if (o.species !== 'chicken' && o.species !== 'cow' && o.species !== 'sheep') continue;
      const meta = BARN_SPECIES_META[o.species];
      const fed = typeof o.fed === 'number' && Number.isFinite(o.fed) ? Math.max(0, o.fed) : 0;
      const feedsNeeded = typeof o.feedsNeeded === 'number' && o.feedsNeeded > 0 ? o.feedsNeeded : meta.feedsNeeded;
      clean.push({
        id: typeof o.id === 'string' && o.id ? o.id : `ba_${o.species}_${clean.length}`,
        species: o.species,
        name: typeof o.name === 'string' && o.name.trim() ? o.name : meta.label,
        fed,
        feedsNeeded,
        ready: Boolean(o.ready || fed >= feedsNeeded),
        addedDay: typeof o.addedDay === 'number' ? o.addedDay : 1,
        seed: typeof o.seed === 'number' ? o.seed : clean.length * 73 + 17,
      });
    }
    map.set(k, clean);
  }
  return map;
}

export function serializeBarnAnimalsMap(map: Map<string, BarnAnimal[]>): Record<string, BarnAnimal[]> {
  const out: Record<string, BarnAnimal[]> = {};
  for (const [k, list] of map.entries()) {
    out[k] = list.map((a) => ({ ...a }));
  }
  return out;
}

/** Cozy red-timber Livestock Barn rendered in 2D modern illustrated style with seasonal accents */
export function drawLivestockBarnExterior(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  animTime: number,
  season?: 'Spring' | 'Summer' | 'Autumn' | 'Winter'
): void {
  const x = Math.round(baseX - 20);
  const y = Math.round(baseY - 40);
  const outline = '#472c20';
  ctx.save();

  // Consistent directional soft drop shadow
  ctx.fillStyle = 'rgba(34, 38, 34, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x + 38, y + 67, 35, 6.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main barn body (warm muted crimson timber with cel-shading)
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 26, 64, 42, 4);
  ctx.fillStyle = '#9c3e34';
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Shaded right wall & sunlit left highlight
  ctx.fillStyle = '#b45245';
  ctx.beginPath();
  ctx.roundRect(x + 6, y + 28, 30, 38, 2);
  ctx.fill();
  ctx.fillStyle = '#843129';
  ctx.fillRect(x + 48, y + 28, 18, 38);

  // Subtle vertical plank lines
  ctx.strokeStyle = 'rgba(71, 44, 32, 0.18)';
  ctx.lineWidth = 1;
  for (let px = x + 12; px < x + 64; px += 8) {
    ctx.beginPath();
    ctx.moveTo(px, y + 28);
    ctx.lineTo(px, y + 66);
    ctx.stroke();
  }

  // Gambrel barn roof with layered cel-shading
  ctx.beginPath();
  ctx.moveTo(x - 2, y + 27);
  ctx.lineTo(x + 12, y + 8);
  ctx.lineTo(x + 36, y);
  ctx.lineTo(x + 60, y + 8);
  ctx.lineTo(x + 74, y + 27);
  ctx.quadraticCurveTo(x + 36, y + 30, x - 2, y + 27);
  ctx.closePath();
  ctx.fillStyle = '#5f402e';
  ctx.fill();

  // Sunlit left slope highlight
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 25);
  ctx.lineTo(x + 14, y + 9.5);
  ctx.lineTo(x + 36, y + 2.5);
  ctx.lineTo(x + 36, y + 25);
  ctx.closePath();
  ctx.fillStyle = '#78543d';
  ctx.fill();

  // Roof outline
  ctx.beginPath();
  ctx.moveTo(x - 2, y + 27);
  ctx.lineTo(x + 12, y + 8);
  ctx.lineTo(x + 36, y);
  ctx.lineTo(x + 60, y + 8);
  ctx.lineTo(x + 74, y + 27);
  ctx.quadraticCurveTo(x + 36, y + 30, x - 2, y + 27);
  ctx.closePath();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Gentle seasonal roof / foundation accents
  if (season === 'Winter') {
    ctx.strokeStyle = '#dce7f0';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 1, y + 25.5);
    ctx.lineTo(x + 13, y + 8.8);
    ctx.lineTo(x + 36, y + 1.5);
    ctx.lineTo(x + 59, y + 8.8);
    ctx.lineTo(x + 71, y + 25.5);
    ctx.stroke();
  } else if (season === 'Autumn') {
    for (const [lx, ly, col] of [
      [x + 6, y + 66, '#d17838'],
      [x + 63, y + 65, '#dfa848'],
      [x + 14, y + 68, '#b85a2e'],
    ] as const) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 3.2, 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (season === 'Spring') {
    for (const [fx, fy, col] of [
      [x + 8, y + 66, '#f4c7d0'],
      [x + 62, y + 66, '#f7ecc4'],
    ] as const) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft cream roof trim
  ctx.fillStyle = '#efe4cb';
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 24.5, 68, 3.4, 1.5);
  ctx.fill();

  // Hayloft window
  ctx.fillStyle = '#efe4cb';
  ctx.beginPath();
  ctx.roundRect(x + 27.5, y + 10.5, 17, 12.5, 2.2);
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#432d21';
  ctx.fillRect(x + 30, y + 13, 12, 8);
  ctx.fillStyle = '#dfb04e';
  ctx.beginPath();
  ctx.roundRect(x + 30.5, y + 16.8, 11, 4.2, 1.2);
  ctx.fill();

  // Double barn door with crisp cream X bracing
  ctx.fillStyle = '#efe4cb';
  ctx.beginPath();
  ctx.roundRect(x + 21, y + 40, 30, 28, 2.5);
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.fillStyle = '#7c2e26';
  ctx.fillRect(x + 23, y + 42, 26, 25);
  ctx.fillStyle = '#4c1f1a';
  ctx.fillRect(x + 35, y + 42, 2, 25);
  ctx.strokeStyle = '#efe4cb';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 24, y + 43.5);
  ctx.lineTo(x + 34.5, y + 65.5);
  ctx.moveTo(x + 34.5, y + 43.5);
  ctx.lineTo(x + 24, y + 65.5);
  ctx.moveTo(x + 37.5, y + 43.5);
  ctx.lineTo(x + 48, y + 65.5);
  ctx.moveTo(x + 48, y + 43.5);
  ctx.lineTo(x + 37.5, y + 65.5);
  ctx.stroke();

  // Warm swinging lantern halo (zero shadowBlur!)
  const glow = 0.72 + Math.sin(animTime * 4) * 0.14;
  ctx.fillStyle = `rgba(247, 206, 108, ${glow * 0.28})`;
  ctx.beginPath();
  ctx.arc(x + 56, y + 48, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5d472';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.roundRect(x + 53.8, y + 45.5, 4.4, 5.4, 1.4);
  ctx.fill();
  ctx.stroke();

  // Wooden sign plaque above door
  ctx.fillStyle = '#4d3525';
  ctx.strokeStyle = '#d9bc8c';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.roundRect(x + 18, y + 30, 36, 9, 2.2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f9edd2';
  ctx.font = 'bold 6.5px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TERNAK', x + 36, y + 36.8);

  ctx.restore();
}

/** Render illustrated pens, straw bedding, NPC Peternak, and animated Ayam/Sapi/Domba inside the barn */
export function drawLivestockBarnInteriorExtras(
  ctx: CanvasRenderingContext2D,
  roomW: number,
  roomH: number,
  animals: BarnAnimal[],
  animTime: number
): void {
  const outline = '#473123';
  ctx.save();

  // Soft straw floor bedding in all 3 pens (clear silhouette & contrast)
  const pens: { x1: number; x2: number; label: string; badgeBg: string; strawTint: string }[] = [
    { x1: 1, x2: 4.35, label: 'AYAM', badgeBg: '#b06528', strawTint: 'rgba(222, 191, 109, 0.42)' },
    { x1: 4.5, x2: 7.55, label: 'SAPI', badgeBg: '#8c3d35', strawTint: 'rgba(216, 184, 102, 0.38)' },
    { x1: 7.7, x2: roomW - 1, label: 'DOMBA', badgeBg: '#526578', strawTint: 'rgba(218, 196, 128, 0.38)' },
  ];
  const penTop = 2;
  const penBottom = Math.min(roomH - 2.6, 5.6);

  for (const pen of pens) {
    const px = pen.x1 * TILE_SIZE;
    const py = penTop * TILE_SIZE;
    const pw = (pen.x2 - pen.x1) * TILE_SIZE;
    const ph = (penBottom - penTop) * TILE_SIZE;

    // Rounded cozy straw bedding
    ctx.fillStyle = pen.strawTint;
    ctx.beginPath();
    ctx.roundRect(px + 2, py + 2, pw - 4, ph - 4, 8);
    ctx.fill();

    // Soft curved straw wisps
    ctx.strokeStyle = 'rgba(240, 214, 134, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let sx = px + 10; sx < px + pw - 10; sx += 22) {
      for (let sy = py + 14; sy < py + ph - 12; sy += 22) {
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + 4, sy - 2, sx + 8, sy + 1);
      }
    }
    ctx.stroke();

    // Rounded wooden pen fence with warm thin outline
    ctx.strokeStyle = '#7c5334';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 7);
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.stroke();

    for (let fx = px + 2; fx <= px + pw - 2; fx += 24) {
      ctx.fillStyle = '#996a44';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.roundRect(fx - 2.5, py - 3.5, 5, 8.5, 1.8);
      ctx.roundRect(fx - 2.5, py + ph - 4.5, 5, 8.5, 1.8);
      ctx.fill();
      ctx.stroke();
    }

    // Feed trough at top of each pen
    ctx.fillStyle = '#6f4a2e';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(px + pw / 2 - 19, py + 5, 38, 10, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0b84e';
    ctx.beginPath();
    ctx.roundRect(px + pw / 2 - 16, py + 7, 32, 4.5, 2);
    ctx.fill();

    // Clear illustrated pen label sign
    ctx.fillStyle = pen.badgeBg;
    ctx.strokeStyle = '#efe4cb';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.roundRect(px + pw / 2 - 21, py + ph - 7.5, 42, 12, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fcf6e8';
    ctx.font = 'bold 7px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pen.label, px + pw / 2, py + ph + 1);
  }

  // Illustrated NPC Peternak standing bottom-left inside the barn
  const npcX = 2.4 * TILE_SIZE;
  const npcY = (roomH - 1.7) * TILE_SIZE + Math.sin(animTime * 2.5) * 1.1;
  ctx.fillStyle = 'rgba(34, 28, 22, 0.28)';
  ctx.beginPath();
  ctx.ellipse(npcX + 1.2, npcY + 12.5, 9.5, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#536270';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.roundRect(npcX - 6, npcY + 1, 12, 10, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#4c8c5c';
  ctx.beginPath();
  ctx.roundRect(npcX - 7.2, npcY - 9.5, 14.4, 12.5, 4);
  ctx.fill();
  ctx.stroke();
  // Soft shirt highlight
  ctx.fillStyle = 'rgba(255, 248, 224, 0.18)';
  ctx.beginPath();
  ctx.roundRect(npcX - 5.5, npcY - 8, 4.5, 8.5, 2);
  ctx.fill();

  // Head & expressive eyes
  ctx.fillStyle = '#ecc29f';
  ctx.beginPath();
  ctx.arc(npcX, npcY - 14.5, 5.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#33241c';
  ctx.beginPath();
  ctx.arc(npcX - 2, npcY - 14, 1, 0, Math.PI * 2);
  ctx.arc(npcX + 2, npcY - 14, 1, 0, Math.PI * 2);
  ctx.fill();

  // Rounded straw hat
  ctx.fillStyle = '#dbb15c';
  ctx.beginPath();
  ctx.ellipse(npcX, npcY - 19, 9.5, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(npcX, npcY - 19.5, 5.2, Math.PI, 0);
  ctx.fill();
  ctx.stroke();

  // Clean NPC name plaque
  ctx.fillStyle = 'rgba(54, 38, 26, 0.86)';
  ctx.strokeStyle = 'rgba(235, 206, 152, 0.6)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.roundRect(npcX - 29, npcY - 39, 58, 12, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8eed4';
  ctx.font = 'bold 7px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NPC Peternak', npcX, npcY - 30.5);

  // Draw all barn animals gently bobbing/wandering in smooth illustrated style
  for (let i = 0; i < animals.length; i++) {
    const a = animals[i];
    const meta = BARN_SPECIES_META[a.species];
    const spanX = (meta.penMaxTx - meta.penMinTx) * TILE_SIZE;
    const spanY = (meta.penMaxTy - meta.penMinTy) * TILE_SIZE;
    const t = animTime * 0.55 + a.seed * 0.13;
    const baseTx = meta.penMinTx * TILE_SIZE + ((a.seed * 37) % Math.max(20, Math.floor(spanX)));
    const baseTy = meta.penMinTy * TILE_SIZE + ((a.seed * 53) % Math.max(20, Math.floor(spanY)));
    const ax = Math.max(
      meta.penMinTx * TILE_SIZE + 8,
      Math.min(meta.penMaxTx * TILE_SIZE - 8, baseTx + Math.sin(t) * 14)
    );
    const ay = Math.max(
      meta.penMinTy * TILE_SIZE + 12,
      Math.min(meta.penMaxTy * TILE_SIZE - 10, baseTy + Math.cos(t * 0.7) * 8)
    );
    const hop = Math.abs(Math.sin(animTime * 4 + a.seed)) * (a.species === 'chicken' ? 2.2 : 1.0);
    const facing = Math.cos(t) >= 0 ? 1 : -1;

    ctx.save();
    ctx.translate(ax, ay);
    ctx.fillStyle = 'rgba(42, 32, 22, 0.22)';
    ctx.beginPath();
    ctx.ellipse(1, 5.5, a.species === 'chicken' ? 6.2 : 11.2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(facing, 1);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.0;

    if (a.species === 'chicken') {
      // Soft plump cream hen
      ctx.fillStyle = '#f8f0dc';
      ctx.beginPath();
      ctx.ellipse(0, -1.8 - hop, 5.8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Wing shade
      ctx.fillStyle = '#e5d9bc';
      ctx.beginPath();
      ctx.ellipse(-1.2, -1.2 - hop, 3, 2, -0.2, 0, Math.PI * 2);
      ctx.fill();
      // Red comb
      ctx.fillStyle = '#cf5246';
      ctx.beginPath();
      ctx.arc(0.5, -7.2 - hop, 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Beak & eye
      ctx.fillStyle = '#dfa042';
      ctx.beginPath();
      ctx.moveTo(5, -3.5 - hop);
      ctx.lineTo(8.2, -2.3 - hop);
      ctx.lineTo(5, -1.1 - hop);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#33241c';
      ctx.beginPath();
      ctx.arc(2.6, -3.2 - hop, 0.9, 0, Math.PI * 2);
      ctx.fill();
    } else if (a.species === 'cow') {
      // Legs
      ctx.fillStyle = '#524036';
      ctx.beginPath();
      ctx.roundRect(-8.5, 0.5, 3.2, 5.5, 1.2);
      ctx.roundRect(5.2, 0.5, 3.2, 5.5, 1.2);
      ctx.fill();
      // Rounded spotted cow body
      ctx.fillStyle = '#f2ede2';
      ctx.beginPath();
      ctx.roundRect(-11.5, -12.5 - hop, 22, 14.5, 6);
      ctx.fill();
      ctx.stroke();
      // Soft slate spots
      ctx.fillStyle = '#525f6d';
      ctx.beginPath();
      ctx.ellipse(-4.5, -8.5 - hop, 3.8, 3.2, 0.3, 0, Math.PI * 2);
      ctx.ellipse(3.5, -5.2 - hop, 3.2, 2.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      // Cute muzzle head
      ctx.fillStyle = '#eab6b2';
      ctx.beginPath();
      ctx.roundRect(8, -10.5 - hop, 7.6, 7.6, 3.2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#33241c';
      ctx.beginPath();
      ctx.arc(10.8, -7.8 - hop, 1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Fluffy cloud sheep
      ctx.fillStyle = '#4c545e';
      ctx.beginPath();
      ctx.roundRect(-6.2, 0.5, 3, 5.5, 1.2);
      ctx.roundRect(3.2, 0.5, 3, 5.5, 1.2);
      ctx.fill();
      ctx.fillStyle = '#edeae1';
      ctx.beginPath();
      ctx.ellipse(0, -5.8 - hop, 10.8, 8.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d7d2c6';
      ctx.beginPath();
      ctx.ellipse(2, -3.5 - hop, 7.5, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#58626e';
      ctx.beginPath();
      ctx.ellipse(9.5, -6.8 - hop, 4.2, 3.8, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#faf6ed';
      ctx.beginPath();
      ctx.arc(10.4, -7.5 - hop, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Ready-to-harvest warm golden star badge above animal
    if (a.ready) {
      const pulse = 0.78 + Math.sin(animTime * 6 + a.seed) * 0.22;
      ctx.fillStyle = `rgba(242, 198, 72, ${pulse})`;
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', ax, ay - 20 - hop);
    }
  }

  ctx.restore();
}
