/**
 * Single source of truth for deterministic NPC/character identity migration & label badges.
 * Guarantees fixed, immutable names across chunks, state transitions, lineage, graves, and saves.
 * NEVER uses Math.random() so legacy NPCs missing a name always migrate to the exact same name.
 */

const VILLAGER_FALLBACK_NAMES = [
  'Ardi', 'Sinta', 'Bima', 'Rani', 'Damian', 'Laras', 'Fajar', 'Tia',
  'Galih', 'Nadia', 'Raka', 'Mila', 'Hendra', 'Dewi', 'Tegar', 'Wulan',
  'Yusuf', 'Klara', 'Satria', 'Rima', 'Bagus', 'Elin', 'Nando', 'Sari',
];

const CHILD_FALLBACK_NAMES = [
  'Lili', 'Tino', 'Kiko', 'Alya', 'Riki', 'Maya', 'Dito', 'Nela',
  'Piko', 'Sasa', 'Bobi', 'Zara', 'Fiko', 'Ina', 'Tomi', 'Caca',
];

const HERO_FALLBACK_NAMES = [
  'Aurel', 'Kael', 'Valen', 'Seraph', 'Rion', 'Lyra', 'Doran', 'Celest',
];

/**
 * Deterministic 32-bit FNV-1a hash so fallback IDs and names remain identical across reloads.
 */
export function deterministicIdentityHash(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Ensures an entity always has a non-empty fixed ID. Never overwrites a valid existing ID.
 */
export function ensureFixedEntityId(
  rawId: string | undefined | null,
  prefix: string,
  fallbackSeed: string
): string {
  if (typeof rawId === 'string') {
    const trimmed = rawId.trim();
    if (trimmed.length > 0) return trimmed;
  }
  const h = deterministicIdentityHash(fallbackSeed).toString(36);
  return `${prefix}_${h}`;
}

/**
 * Ensures an entity always has a non-empty fixed name. Never overwrites a valid existing name.
 * If missing/corrupted in a legacy save, assigns a deterministic permanent name from its ID.
 */
export function ensureFixedEntityName(
  rawName: string | undefined | null,
  stableId: string,
  category: 'villager' | 'child' | 'hero' | 'world_npc' | 'grave' = 'villager'
): string {
  if (typeof rawName === 'string') {
    const trimmed = rawName.trim();
    if (trimmed.length > 0) return trimmed;
  }
  const pool =
    category === 'child'
      ? CHILD_FALLBACK_NAMES
      : category === 'hero'
        ? HERO_FALLBACK_NAMES
        : VILLAGER_FALLBACK_NAMES;
  const idx = deterministicIdentityHash(`${category}:${stableId}`) % pool.length;
  return pool[idx];
}

/**
 * Returns the pure base display name without prepending status symbols or duplicating role titles.
 */
export function getCleanEntityName(name: string | undefined | null, fallback = 'Warga'): string {
  if (typeof name === 'string') {
    const trimmed = name.trim();
    if (trimmed.length > 0) return trimmed;
  }
  return fallback;
}

const TITLE_WORDS = new Set([
  'tetua', 'kaisar', 'pangeran', 'raja', 'ratu', 'duke', 'lady', 'lord',
  'gubernur', 'hakim', 'kolektor', 'komandan', 'prajurit', 'penjaga',
  'gerbang', 'penjara', 'bibi', 'paman', 'tabib', 'koki', 'petani',
  'pemburu', 'nelayan', 'pendeta', 'warga', 'kapten', 'penguasa',
  'menteri', 'pejabat', 'pedagang', 'alkemis', 'pandai', 'besi',
  'penebang', 'senjata', 'karavan', 'keliling', 'penjelajah', 'petualang',
  'perisai', 'koinmas', 'besitua', 'iii', 'ii', 'iv', 'v',
]);

const _singleNameCache = new Map<string, string>();
const MAX_SINGLE_NAME_CACHE = 128;

/**
 * Extracts strictly ONE clean given name for overhead canvas rendering ONLY
 * (never mutates saved entity.name, lineage table, or grave filter names).
 */
export function getSingleDisplayName(rawName: string | undefined | null, fallback = 'Warga'): string {
  const clean = getCleanEntityName(rawName, fallback);
  const cached = _singleNameCache.get(clean);
  if (cached !== undefined) return cached;

  const parts = clean.split(/\s+/);
  let chosen = parts[0] || fallback;
  if (parts.length > 1) {
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p.length > 0 && !TITLE_WORDS.has(p.toLowerCase())) {
        chosen = p;
        break;
      }
    }
  }
  if (_singleNameCache.size >= MAX_SINGLE_NAME_CACHE) _singleNameCache.clear();
  _singleNameCache.set(clean, chosen);
  return chosen;
}

interface LabelBitmapEntry {
  canvas: HTMLCanvasElement;
  logicalW: number;
  logicalH: number;
  halfW: number;
  baselineY: number;
}

const _labelBitmapCache = new Map<string, LabelBitmapEntry>();
const MAX_LABEL_BITMAP_CACHE = 64;
const BITMAP_SCALE = 2;

/**
 * Clears cached overhead label bitmaps (call when leaving crowds or destroying engine).
 */
export function clearLabelBitmapCache(): void {
  _labelBitmapCache.clear();
}

/**
 * Draws a crisp single-name label using a bounded offscreen bitmap cache
 * (1 fast drawImage instead of 2 fillText rasterizations per NPC per frame).
 */
export function drawSingleNameLabel(
  ctx: CanvasRenderingContext2D,
  rawName: string | undefined | null,
  x: number,
  y: number,
  color: string,
  fontSize = 6
): void {
  const single = getSingleDisplayName(rawName);
  const rx = Math.round(x);
  const ry = Math.round(y);

  if (typeof document === 'undefined') {
    ctx.font = `bold ${fontSize}px "Silkscreen", monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#140f0a';
    ctx.fillText(single, rx + 1, ry + 1);
    ctx.fillStyle = color;
    ctx.fillText(single, rx, ry);
    return;
  }

  const key = `${single}|${color}|${fontSize}`;
  let entry = _labelBitmapCache.get(key);
  if (!entry) {
    if (_labelBitmapCache.size >= MAX_LABEL_BITMAP_CACHE) {
      _labelBitmapCache.clear();
    }
    const fontStr = `bold ${fontSize * BITMAP_SCALE}px "Silkscreen", monospace`;
    const c = document.createElement('canvas');
    const cctx = c.getContext('2d');
    if (!cctx) {
      ctx.font = `bold ${fontSize}px "Silkscreen", monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#140f0a';
      ctx.fillText(single, rx + 1, ry + 1);
      ctx.fillStyle = color;
      ctx.fillText(single, rx, ry);
      return;
    }
    cctx.font = fontStr;
    const wPx = Math.ceil(cctx.measureText(single).width) + 4 * BITMAP_SCALE;
    const hPx = Math.ceil((fontSize + 4) * BITMAP_SCALE);
    c.width = Math.max(8, wPx);
    c.height = Math.max(8, hPx);
    cctx.font = fontStr;
    cctx.textAlign = 'center';
    cctx.textBaseline = 'alphabetic';
    const cx = Math.round(c.width / 2);
    const by = hPx - 2 * BITMAP_SCALE;
    cctx.fillStyle = '#140f0a';
    cctx.fillText(single, cx + BITMAP_SCALE, by + BITMAP_SCALE);
    cctx.fillStyle = color;
    cctx.fillText(single, cx, by);
    const logicalW = c.width / BITMAP_SCALE;
    const logicalH = c.height / BITMAP_SCALE;
    entry = {
      canvas: c,
      logicalW,
      logicalH,
      halfW: Math.round(logicalW / 2),
      baselineY: Math.round(by / BITMAP_SCALE),
    };
    _labelBitmapCache.set(key, entry);
  }

  ctx.drawImage(
    entry.canvas,
    rx - entry.halfW,
    ry - entry.baselineY,
    entry.logicalW,
    entry.logicalH
  );
}

