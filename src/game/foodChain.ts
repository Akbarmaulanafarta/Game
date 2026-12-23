import type { Animal, AnimalKind } from './types';

export type AnimalHabitat = 'land' | 'water' | 'amphibious' | 'air';

export interface AnimalEcoProfile {
  label: string;
  tier: 0 | 1 | 2 | 3;
  habitat: AnimalHabitat;
  isPredator: boolean;
  isScavenger: boolean;
  diet: readonly AnimalKind[];
  fleeFrom: readonly AnimalKind[];
  huntRange: number;
  attackRange: number;
  fleeRange: number;
  speedWander: number;
  speedWater: number;
  speedChase: number;
  speedFlee: number;
  huntDuration: number;
  fedCooldown: number;
  hungerGain: number;
  playerAggroDist: number;
  playerDamage: number;
  meatDrop: number;
  leatherDrop: number;
  capCount: number;
  minCount: number;
}

/**
 * Data-driven food chain table covering both existing wildlife and tropical ASEAN swamp species.
 * Crocodiles hunt almost every animal near water (while respecting healthy adult hippos).
 */
export const ANIMAL_ECO_PROFILES: Record<AnimalKind, AnimalEcoProfile> = {
  crocodile: {
    label: 'Buaya Muara',
    tier: 3,
    habitat: 'amphibious',
    isPredator: true,
    isScavenger: true,
    diet: [
      'rabbit',
      'chicken',
      'deer',
      'wild_cow',
      'wild_sheep',
      'boar',
      'wild_snake',
      'frog',
      'fish',
      'heron',
      'crow',
      'anaconda',
    ],
    fleeFrom: [],
    huntRange: 215,
    attackRange: 24,
    fleeRange: 0,
    speedWander: 20,
    speedWater: 64,
    speedChase: 38,
    speedFlee: 42,
    huntDuration: 2.1,
    fedCooldown: 34,
    hungerGain: 68,
    playerAggroDist: 56,
    playerDamage: 14,
    meatDrop: 4,
    leatherDrop: 2,
    capCount: 10,
    minCount: 5,
  },
  hippo: {
    label: 'Kudanil',
    tier: 3,
    habitat: 'amphibious',
    isPredator: false,
    isScavenger: false,
    diet: [],
    fleeFrom: [],
    huntRange: 0,
    attackRange: 26,
    fleeRange: 0,
    speedWander: 16,
    speedWater: 34,
    speedChase: 52,
    speedFlee: 32,
    huntDuration: 0,
    fedCooldown: 0,
    hungerGain: 0,
    playerAggroDist: 38,
    playerDamage: 14,
    meatDrop: 5,
    leatherDrop: 3,
    capCount: 7,
    minCount: 4,
  },
  tiger: {
    label: 'Harimau',
    tier: 3,
    habitat: 'land',
    isPredator: true,
    isScavenger: false,
    diet: ['deer', 'boar', 'rabbit', 'wild_cow', 'wild_sheep', 'chicken', 'wild_snake', 'heron'],
    fleeFrom: [],
    huntRange: 210,
    attackRange: 24,
    fleeRange: 0,
    speedWander: 28,
    speedWater: 24,
    speedChase: 70,
    speedFlee: 60,
    huntDuration: 2.0,
    fedCooldown: 32,
    hungerGain: 64,
    playerAggroDist: 62,
    playerDamage: 15,
    meatDrop: 4,
    leatherDrop: 2,
    capCount: 6,
    minCount: 3,
  },
  anaconda: {
    label: 'Anaconda',
    tier: 2,
    habitat: 'amphibious',
    isPredator: true,
    isScavenger: false,
    diet: ['deer', 'boar', 'rabbit', 'chicken', 'wild_sheep', 'wild_snake', 'frog', 'fish', 'heron'],
    fleeFrom: ['crocodile'],
    huntRange: 185,
    attackRange: 20,
    fleeRange: 88,
    speedWander: 22,
    speedWater: 54,
    speedChase: 46,
    speedFlee: 56,
    huntDuration: 2.5,
    fedCooldown: 28,
    hungerGain: 55,
    playerAggroDist: 54,
    playerDamage: 11,
    meatDrop: 3,
    leatherDrop: 2,
    capCount: 9,
    minCount: 4,
  },
  wild_snake: {
    label: 'Ular Rawa',
    tier: 1,
    habitat: 'amphibious',
    isPredator: true,
    isScavenger: false,
    diet: ['rabbit', 'chicken', 'frog', 'bird'],
    fleeFrom: ['crocodile', 'tiger', 'heron'],
    huntRange: 120,
    attackRange: 18,
    fleeRange: 88,
    speedWander: 18,
    speedWater: 30,
    speedChase: 40,
    speedFlee: 52,
    huntDuration: 1.5,
    fedCooldown: 22,
    hungerGain: 48,
    playerAggroDist: 36,
    playerDamage: 5,
    meatDrop: 1,
    leatherDrop: 1,
    capCount: 11,
    minCount: 5,
  },
  heron: {
    label: 'Bangau Rawa',
    tier: 2,
    habitat: 'amphibious',
    isPredator: true,
    isScavenger: true,
    diet: ['frog', 'fish'],
    fleeFrom: ['crocodile', 'tiger', 'anaconda'],
    huntRange: 150,
    attackRange: 20,
    fleeRange: 112,
    speedWander: 22,
    speedWater: 28,
    speedChase: 52,
    speedFlee: 78,
    huntDuration: 1.0,
    fedCooldown: 18,
    hungerGain: 42,
    playerAggroDist: 0,
    playerDamage: 0,
    meatDrop: 1,
    leatherDrop: 0,
    capCount: 9,
    minCount: 4,
  },
  crow: {
    label: 'Gagak',
    tier: 1,
    habitat: 'air',
    isPredator: false,
    isScavenger: true,
    diet: [],
    fleeFrom: ['crocodile', 'tiger', 'anaconda'],
    huntRange: 195,
    attackRange: 20,
    fleeRange: 96,
    speedWander: 26,
    speedWater: 26,
    speedChase: 58,
    speedFlee: 82,
    huntDuration: 0,
    fedCooldown: 10,
    hungerGain: 35,
    playerAggroDist: 0,
    playerDamage: 0,
    meatDrop: 1,
    leatherDrop: 0,
    capCount: 9,
    minCount: 4,
  },
  boar: {
    label: 'Babi Hutan',
    tier: 1,
    habitat: 'land',
    isPredator: false,
    isScavenger: false,
    diet: ['frog'],
    fleeFrom: ['crocodile', 'tiger', 'anaconda', 'hippo'],
    huntRange: 80,
    attackRange: 18,
    fleeRange: 118,
    speedWander: 24,
    speedWater: 16,
    speedChase: 42,
    speedFlee: 76,
    huntDuration: 1.1,
    fedCooldown: 20,
    hungerGain: 35,
    playerAggroDist: 0,
    playerDamage: 0,
    meatDrop: 2,
    leatherDrop: 1,
    capCount: 11,
    minCount: 5,
  },
  deer: {
    label: 'Rusa',
    tier: 1,
    habitat: 'land',
    isPredator: false,
    isScavenger: false,
    diet: [],
    fleeFrom: ['crocodile', 'tiger', 'anaconda'],
    huntRange: 0,
    attackRange: 0,
    fleeRange: 124,
    speedWander: 28,
    speedWater: 18,
    speedChase: 0,
    speedFlee: 92,
    huntDuration: 0,
    fedCooldown: 0,
    hungerGain: 0,
    playerAggroDist: 0,
    playerDamage: 0,
    meatDrop: 2,
    leatherDrop: 1,
    capCount: 18,
    minCount: 7,
  },
  wild_cow: {
    label: 'Sapi Liar',
    tier: 1,
    habitat: 'land',
    isPredator: false,
    isScavenger: false,
    diet: [],
    fleeFrom: ['crocodile', 'tiger', 'anaconda'],
    huntRange: 0,
    attackRange: 0,
    fleeRange: 110,
    speedWander: 18,
    speedWater: 14,
    speedChase: 0,
    speedFlee: 64,
    huntDuration: 0,
    fedCooldown: 0,
    hungerGain: 0,
    playerAggroDist: 0,
    playerDamage: 0,
    meatDrop: 3,
    leatherDrop: 1,
    capCount: 17,
    minCount: 6,
  },
  wild_sheep: {
    label: 'Domba Liar',
    tier: 1,
    habitat: 'land',
    isPredator: false,
    isScavenger: false,
    diet: [],
    fleeFrom: ['crocodile', 'tiger', 'anaconda'],
    huntRange: 0,
    attackRange: 0,
    fleeRange: 112,
    speedWander: 20,
    speedWater: 14,
    speedChase: 0,
    speedFlee: 66,
    huntDuration: 0,
    fedCooldown: 0,
    hungerGain: 0,
    playerAggroDist: 0,
    playerDamage: 0,
    meatDrop: 2,
    leatherDrop: 1,
    capCount: 17,
    minCount: 6,
  },
  rabbit: {
    label: 'Kelinci',
    tier: 0,
    habitat: 'land',
    isPredator: false,
    isScavenger: false,
    diet: [],
    fleeFrom: ['crocodile', 'tiger', 'anaconda', 'wild_snake'],
    huntRange: 0,
    attackRange: 0,
    fleeRange: 116,
    speedWander: 20,
    speedWater: 14,
    speedChase: 0,
    speedFlee: 74,
    huntDuration: 0,
    fedCooldown: 0,
    hungerGain: 0,
    playerAggroDist: 0,
    playerDamage: 0,
    meatDrop: 1,
    leatherDrop: 0,
    capCount: 22,
    minCount: 8,
  },
  chicken: {
    label: 'Ayam',
    tier: 0,
    habitat: 'land',
    isPredator: false,
    isScavenger: false,
    diet: [],
    fleeFrom: ['crocodile', 'tiger', 'anaconda', 'wild_snake'],
    huntRange: 0,
    attackRange: 0,
    fleeRange: 110,
    speedWander: 18,
    speedWater: 12,
    speedChase: 0,
    speedFlee: 68,
    huntDuration: 0,
    fedCooldown: 0,
    hungerGain: 0,
    playerAggroDist: 0,
    playerDamage: 0,
    meatDrop: 1,
    leatherDrop: 0,
    capCount: 22,
    minCount: 8,
  },
  frog: {
    label: 'Katak Rawa',
    tier: 0,
    habitat: 'amphibious',
    isPredator: false,
    isScavenger: false,
    diet: [],
    fleeFrom: ['crocodile', 'heron', 'anaconda', 'wild_snake', 'boar'],
    huntRange: 0,
    attackRange: 0,
    fleeRange: 88,
    speedWander: 14,
    speedWater: 28,
    speedChase: 0,
    speedFlee: 56,
    huntDuration: 0,
    fedCooldown: 0,
    hungerGain: 0,
    playerAggroDist: 0,
    playerDamage: 0,
    meatDrop: 1,
    leatherDrop: 0,
    capCount: 16,
    minCount: 7,
  },
  fish: {
    label: 'Ikan Air Tawar',
    tier: 0,
    habitat: 'water',
    isPredator: false,
    isScavenger: false,
    diet: [],
    fleeFrom: ['crocodile', 'heron', 'anaconda'],
    huntRange: 0,
    attackRange: 0,
    fleeRange: 92,
    speedWander: 24,
    speedWater: 30,
    speedChase: 0,
    speedFlee: 62,
    huntDuration: 0,
    fedCooldown: 0,
    hungerGain: 0,
    playerAggroDist: 0,
    playerDamage: 0,
    meatDrop: 1,
    leatherDrop: 0,
    capCount: 18,
    minCount: 8,
  },
  bird: {
    label: 'Burung',
    tier: 0,
    habitat: 'air',
    isPredator: false,
    isScavenger: false,
    diet: [],
    fleeFrom: ['crocodile', 'tiger', 'wild_snake'],
    huntRange: 0,
    attackRange: 0,
    fleeRange: 100,
    speedWander: 26,
    speedWater: 26,
    speedChase: 0,
    speedFlee: 80,
    huntDuration: 0,
    fedCooldown: 0,
    hungerGain: 0,
    playerAggroDist: 0,
    playerDamage: 0,
    meatDrop: 1,
    leatherDrop: 0,
    capCount: 10,
    minCount: 4,
  },
};

// Runtime-only WeakMap timers (zero save schema impact, zero per-frame allocations)
const _scanTimers = new WeakMap<Animal, number>();
const _cachedTargets = new WeakMap<Animal, number>();

export function tickAnimalScanTimer(a: Animal, dt: number): boolean {
  const cur = (_scanTimers.get(a) ?? (Math.random() * 0.55)) - dt;
  if (cur <= 0) {
    _scanTimers.set(a, 0.45 + Math.random() * 0.35);
    return true;
  }
  _scanTimers.set(a, cur);
  return false;
}

export function getCachedTargetId(a: Animal): number | undefined {
  return _cachedTargets.get(a);
}

export function setCachedTargetId(a: Animal, id: number | undefined): void {
  if (id === undefined) _cachedTargets.delete(a);
  else _cachedTargets.set(a, id);
}

// Reusable zero-GC spatial hash grid for active wildlife (cell = 128px)
const CELL_SHIFT = 7; // 2^7 = 128px
const _grid = new Map<number, number[]>();
const _usedKeys: number[] = [];
const _bucketPool: number[][] = [];
let _poolCursor = 0;

function cellKey(cx: number, cy: number): number {
  return ((cx + 512) << 11) | ((cy + 512) & 0x7ff);
}

export function beginAnimalGrid(): void {
  for (let i = 0; i < _usedKeys.length; i++) {
    const k = _usedKeys[i];
    const b = _grid.get(k);
    if (b) b.length = 0;
  }
  _grid.clear();
  _usedKeys.length = 0;
  _poolCursor = 0;
}

export function insertAnimalIntoGrid(idx: number, x: number, y: number): void {
  const k = cellKey(Math.floor(x) >> CELL_SHIFT, Math.floor(y) >> CELL_SHIFT);
  let bucket = _grid.get(k);
  if (!bucket) {
    if (_poolCursor < _bucketPool.length) {
      bucket = _bucketPool[_poolCursor++];
      bucket.length = 0;
    } else {
      bucket = [];
      _bucketPool.push(bucket);
      _poolCursor++;
    }
    _grid.set(k, bucket);
    _usedKeys.push(k);
  }
  bucket.push(idx);
}

/**
 * Iterate animal indices within `range` around `(x, y)` using the prebuilt spatial grid.
 * Avoids O(N^2) scans across the whole world.
 */
export function forEachAnimalNear(
  x: number,
  y: number,
  range: number,
  cb: (animalIndex: number) => void
): void {
  const r = Math.ceil(range);
  const minCx = (Math.floor(x - r) >> CELL_SHIFT);
  const maxCx = (Math.floor(x + r) >> CELL_SHIFT);
  const minCy = (Math.floor(y - r) >> CELL_SHIFT);
  const maxCy = (Math.floor(y + r) >> CELL_SHIFT);
  for (let cy = minCy; cy <= maxCy; cy++) {
    for (let cx = minCx; cx <= maxCx; cx++) {
      const bucket = _grid.get(cellKey(cx, cy));
      if (!bucket) continue;
      for (let i = 0; i < bucket.length; i++) {
        cb(bucket[i]);
      }
    }
  }
}

export function canPredatorEat(pred: Animal, prey: Animal): boolean {
  if (pred.id === prey.id) return false;
  const profile = ANIMAL_ECO_PROFILES[pred.kind];
  if (!profile.diet.includes(prey.kind)) return false;
  // Realistic rival rule: crocodile avoids healthy adult anaconda unless hungry enough,
  // and nobody messes with a healthy adult hippo.
  if (prey.kind === 'hippo') return false;
  if (pred.kind === 'crocodile' && prey.kind === 'anaconda' && (pred.hunger ?? 80) > 55) return false;
  return true;
}

export function isPredatorThreatTo(prey: Animal, other: Animal): boolean {
  if (prey.id === other.id) return false;
  if (other.kind === 'hippo') {
    return (other.hurtTimer > 0 || other.state === 'stalk') && ANIMAL_ECO_PROFILES[prey.kind].fleeFrom.includes('hippo');
  }
  return ANIMAL_ECO_PROFILES[prey.kind].fleeFrom.includes(other.kind);
}

export function canAnimalSwim(kind: AnimalKind): boolean {
  const h = ANIMAL_ECO_PROFILES[kind].habitat;
  return h === 'water' || h === 'amphibious' || h === 'air';
}

export function isWaterOnlyAnimal(kind: AnimalKind): boolean {
  return ANIMAL_ECO_PROFILES[kind].habitat === 'water';
}
