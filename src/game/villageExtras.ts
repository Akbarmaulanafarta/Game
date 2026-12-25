import { isWaterTile } from './worldGen';
import type { ItemId, Season, WorldData } from './types';
import { TileType } from './types';
import { TILE_SIZE } from './constants';

export type ContractKind = 'supply_wood' | 'supply_stone' | 'supply_berry' | 'supply_fish' | 'hunt_bandit';

export interface BoardContract {
  id: string;
  kind: ContractKind;
  title: string;
  description: string;
  reqItem?: ItemId;
  reqQty: number;
  progress: number;
  rewardGold: number;
  rewardRep: number;
  accepted: boolean;
  completed: boolean;
}

export type PetKind = 'dog' | 'fox';
export type PetMode = 'follow' | 'guard';

export interface VillagePetState {
  adopted: boolean;
  kind: PetKind;
  name: string;
  mode: PetMode;
  x: number;
  y: number;
  facingLeft: boolean;
  walkPhase: number;
  barkTimer: number;
  attackCooldown: number;
  lastAlertAt: number;
}

export type TrapCatchKind = 'fish' | 'rare_fish' | 'crab' | 'shell' | 'herb' | 'mushroom';

export interface SwampTrap {
  id: string;
  tx: number;
  ty: number;
  placedDay: number;
  remainingSec?: number; // persisted countdown seconds until ready
  readyAt?: number; // legacy field kept for old save compatibility
  ready: boolean;
  rewardItem: ItemId;
  rewardQty: number;
  catchKind?: TrapCatchKind;
  strikeAnimTimer?: number; // brief intense splash burst right when something strikes
}

export interface TradeCaravanState {
  active: boolean;
  cargoItem: ItemId;
  cargoQty: number;
  rewardGold: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: number; // 0..1
  escortedSeconds: number;
  ambushRolled: boolean;
  ambushed: boolean;
  hp: number;
  maxHp: number;
  routeWaypoints?: { tx: number; ty: number }[];
  facing?: 'down' | 'up' | 'left' | 'right';
  wheelAngle?: number;
  stridePhase?: number;
  purpose?: 'village_trade' | 'shop_supply' | 'inter_settlement';
  targetPlotId?: string;
  settlementLocationId?: string;
  tradeSide?: 'buy' | 'sell';
  targetLabel?: string;
  guardCount?: number;
  guardPower?: number;
  accentColor?: string;
  treasuryGold?: number;
}

export interface VillageExtrasState {
  contractsDay: number;
  contracts: BoardContract[];
  festivalForcedDay: number;
  festivalPurchasesDay: number;
  festivalBoughtIds: string[];
  pet: VillagePetState;
  traps: SwampTrap[];
  caravan: TradeCaravanState;
  totalCaravansDelivered: number;
  totalTrapsHarvested: number;
  totalContractsDone: number;
  dimVillageLights: boolean;
  worldLightStates?: Record<string, boolean>;
}

export interface FestivalShopOffer {
  id: string;
  name: string;
  item: ItemId;
  qty: number;
  price: number;
  desc: string;
}

export const FESTIVAL_OFFERS: FestivalShopOffer[] = [
  { id: 'fest_lantern', name: 'Lentera Roh Festival', item: 'spirit_lantern', qty: 1, price: 85, desc: 'Lentera langka edisi pasar malam.' },
  { id: 'fest_potion', name: 'Ramuan Penyembuh (x2)', item: 'healing_potion', qty: 2, price: 42, desc: 'Diskon khusus festival desa.' },
  { id: 'fest_seed', name: 'Benih Labu Emas (x3)', item: 'pumpkin_seed', qty: 3, price: 24, desc: 'Panen musiman unggulan.' },
  { id: 'fest_bread', name: 'Paket Bekal Pesta (x4)', item: 'cooked_fish', qty: 4, price: 20, desc: 'Bekal segar untuk perjalanan.' },
];

export const TRAP_REWARD_POOL: { item: ItemId; qty: number; label: string; kind: TrapCatchKind }[] = [
  { item: 'raw_fish', qty: 2, label: 'Ikan Rawa Segar', kind: 'fish' },
  { item: 'swamp_crab', qty: 2, label: 'Kepiting Rawa', kind: 'crab' },
  { item: 'raw_fish', qty: 1, label: 'Ikan Rawa', kind: 'fish' },
  { item: 'swamp_crab', qty: 1, label: 'Kepiting Capit', kind: 'crab' },
  { item: 'shell', qty: 2, label: 'Kerang Rawa', kind: 'shell' },
  { item: 'rare_fish', qty: 1, label: 'Golden Koi', kind: 'rare_fish' },
  { item: 'medicinal_herb', qty: 2, label: 'Herbal Rawa Tropis', kind: 'herb' },
  { item: 'mushroom', qty: 2, label: 'Jamur Lembap', kind: 'mushroom' },
];

export function createDefaultVillageExtras(villageCenterTx = 128, villageCenterTy = 128): VillageExtrasState {
  const vx = (villageCenterTx + 0.5) * TILE_SIZE;
  const vy = (villageCenterTy + 1.5) * TILE_SIZE;
  return {
    contractsDay: 0,
    contracts: [],
    festivalForcedDay: -1,
    festivalPurchasesDay: -1,
    festivalBoughtIds: [],
    pet: {
      adopted: false,
      kind: 'dog',
      name: 'Kilo',
      mode: 'follow',
      x: vx,
      y: vy,
      facingLeft: false,
      walkPhase: 0,
      barkTimer: 0,
      attackCooldown: 0,
      lastAlertAt: -999,
    },
    traps: [],
    caravan: {
      active: false,
      cargoItem: 'wood',
      cargoQty: 12,
      rewardGold: 70,
      x: vx,
      y: vy,
      startX: vx,
      startY: vy,
      targetX: vx + 26 * TILE_SIZE,
      targetY: vy + 10 * TILE_SIZE,
      progress: 0,
      escortedSeconds: 0,
      ambushRolled: false,
      ambushed: false,
      hp: 100,
      maxHp: 100,
    },
    totalCaravansDelivered: 0,
    totalTrapsHarvested: 0,
    totalContractsDone: 0,
    dimVillageLights: true,
    worldLightStates: {},
  };
}

export function normalizeVillageExtras(
  raw: Partial<VillageExtrasState> | undefined | null,
  villageCenterTx: number,
  villageCenterTy: number
): VillageExtrasState {
  const def = createDefaultVillageExtras(villageCenterTx, villageCenterTy);
  if (!raw || typeof raw !== 'object') return def;
  const rawPet = raw.pet as Partial<VillagePetState> | undefined;
  const rawCaravan = raw.caravan as Partial<TradeCaravanState> | undefined;
  return {
    contractsDay: typeof raw.contractsDay === 'number' ? raw.contractsDay : 0,
    contracts: Array.isArray(raw.contracts) ? raw.contracts.slice(0, 6) : [],
    festivalForcedDay: typeof raw.festivalForcedDay === 'number' ? raw.festivalForcedDay : -1,
    festivalPurchasesDay: typeof raw.festivalPurchasesDay === 'number' ? raw.festivalPurchasesDay : -1,
    festivalBoughtIds: Array.isArray(raw.festivalBoughtIds) ? raw.festivalBoughtIds.slice(0, 12) : [],
    pet: {
      ...def.pet,
      ...(rawPet ?? {}),
      kind: rawPet?.kind === 'fox' ? 'fox' : 'dog',
      mode: rawPet?.mode === 'guard' ? 'guard' : 'follow',
      barkTimer: 0,
      attackCooldown: 0,
    },
    traps: Array.isArray(raw.traps)
      ? raw.traps
          .filter((t) => t && Number.isFinite(t.tx) && Number.isFinite(t.ty))
          .slice(0, 6)
          .map((t) => {
            const isReady = Boolean(t.ready);
            const hasRemaining = typeof t.remainingSec === 'number' && Number.isFinite(t.remainingSec);
            const inferredKind: TrapCatchKind =
              t.catchKind ??
              (t.rewardItem === 'swamp_crab'
                ? 'crab'
                : t.rewardItem === 'rare_fish'
                  ? 'rare_fish'
                  : t.rewardItem === 'shell'
                    ? 'shell'
                    : t.rewardItem === 'medicinal_herb'
                      ? 'herb'
                      : t.rewardItem === 'mushroom'
                        ? 'mushroom'
                        : 'fish');
            return {
              ...t,
              ready: isReady,
              catchKind: inferredKind,
              remainingSec: hasRemaining ? Math.max(0, t.remainingSec as number) : isReady ? 0 : 18,
              readyAt: Number.isFinite(t.readyAt) ? t.readyAt : 0,
              strikeAnimTimer: 0,
            };
          })
      : [],
    caravan: {
      ...def.caravan,
      ...(rawCaravan ?? {}),
      active: Boolean(rawCaravan?.active),
      progress: Math.max(0, Math.min(1, Number(rawCaravan?.progress ?? 0))),
      hp: Math.max(0, Number(rawCaravan?.hp ?? 100)),
      maxHp: Math.max(1, Number(rawCaravan?.maxHp ?? 100)),
    },
    totalCaravansDelivered: Math.max(0, Number(raw.totalCaravansDelivered ?? 0)),
    totalTrapsHarvested: Math.max(0, Number(raw.totalTrapsHarvested ?? 0)),
    totalContractsDone: Math.max(0, Number(raw.totalContractsDone ?? 0)),
    dimVillageLights: raw.dimVillageLights !== undefined ? Boolean(raw.dimVillageLights) : true,
    worldLightStates: (() => {
      const out: Record<string, boolean> = {};
      if (raw.worldLightStates && typeof raw.worldLightStates === 'object') {
        for (const [k, v] of Object.entries(raw.worldLightStates)) {
          if (typeof v === 'boolean') out[k] = v;
        }
      }
      return out;
    })(),
  };
}

export function isVillageFestivalActive(extras: VillageExtrasState, day: number, season: Season): boolean {
  if (extras.festivalForcedDay === day) return true;
  if (day >= 7 && day % 7 === 0) return true;
  if (season === 'Sakura' && (day % 4 === 0)) return true;
  return false;
}

export function ensureDailyContracts(extras: VillageExtrasState, day: number): void {
  if (extras.contractsDay === day && extras.contracts.length > 0) return;
  extras.contractsDay = day;
  if (extras.festivalPurchasesDay !== day) {
    extras.festivalPurchasesDay = day;
    extras.festivalBoughtIds = [];
  }
  const seed = day * 73 + 19;
  const woodQty = 6 + (seed % 5);
  const stoneQty = 5 + ((seed * 3) % 5);
  const fishQty = 2 + (day % 3);
  const banditQty = 1 + (day >= 5 ? 1 : 0);

  extras.contracts = [
    {
      id: `ct_wood_${day}`,
      kind: 'supply_wood',
      title: 'Suplai Kayu Tukang',
      description: `Setor ${woodQty} Kayu untuk perbaikan pagar & rumah desa.`,
      reqItem: 'wood',
      reqQty: woodQty,
      progress: 0,
      rewardGold: 28 + woodQty * 3,
      rewardRep: 3,
      accepted: true,
      completed: false,
    },
    {
      id: `ct_stone_${day}`,
      kind: 'supply_stone',
      title: 'Suplai Batu Pondasi',
      description: `Setor ${stoneQty} Batu untuk pos jaga & jalan desa.`,
      reqItem: 'stone',
      reqQty: stoneQty,
      progress: 0,
      rewardGold: 32 + stoneQty * 4,
      rewardRep: 4,
      accepted: false,
      completed: false,
    },
    {
      id: `ct_fish_${day}`,
      kind: 'supply_fish',
      title: 'Pasokan Dapur & Pasar',
      description: `Setor ${fishQty} Ikan Mentah hasil memancing / bubu rawa.`,
      reqItem: 'raw_fish',
      reqQty: fishQty,
      progress: 0,
      rewardGold: 36 + fishQty * 10,
      rewardRep: 4,
      accepted: false,
      completed: false,
    },
    {
      id: `ct_bandit_${day}`,
      kind: 'hunt_bandit',
      title: 'Sayembara Buru Bandit',
      description: `Kalahkan ${banditQty} bandit yang mengancam jalur karavan.`,
      reqQty: banditQty,
      progress: 0,
      rewardGold: 65 + banditQty * 35,
      rewardRep: 7,
      accepted: false,
      completed: false,
    },
  ];
}

export function onBanditDefeatedForContracts(extras: VillageExtrasState): void {
  for (let i = 0; i < extras.contracts.length; i++) {
    const c = extras.contracts[i];
    if (c.kind === 'hunt_bandit' && c.accepted && !c.completed) {
      c.progress = Math.min(c.reqQty, c.progress + 1);
    }
  }
}

export function findNearbyWaterOrSwampTile(
  world: WorldData,
  centerTx: number,
  centerTy: number,
  maxRadius = 18
): { tx: number; ty: number } | null {
  for (let r = 1; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const tx = centerTx + dx;
        const ty = centerTy + dy;
        if (tx < 2 || ty < 2 || tx >= world.width - 2 || ty >= world.height - 2) continue;
        const tile = world.tiles[ty * world.width + tx];
        if (isWaterTile(tile) || tile === TileType.SWAMP_MUD) {
          return { tx, ty };
        }
      }
    }
  }
  return null;
}

export function pickTrapReward(day: number, trapIdx: number): { item: ItemId; qty: number; kind: TrapCatchKind } {
  const r = Math.random();
  // Weighted natural tropical swamp catch odds (fish & crab most common!)
  let entry = TRAP_REWARD_POOL[0];
  if (r < 0.34) entry = TRAP_REWARD_POOL[Math.random() < 0.6 ? 0 : 2]; // fish
  else if (r < 0.64) entry = TRAP_REWARD_POOL[Math.random() < 0.55 ? 1 : 3]; // crab
  else if (r < 0.78) entry = TRAP_REWARD_POOL[4]; // shell
  else if (r < 0.87) entry = TRAP_REWARD_POOL[6]; // herb
  else if (r < 0.94) entry = TRAP_REWARD_POOL[7]; // mushroom
  else entry = TRAP_REWARD_POOL[5]; // rare golden koi
  if (!entry) {
    entry = TRAP_REWARD_POOL[(day * 7 + trapIdx * 3) % TRAP_REWARD_POOL.length];
  }
  return { item: entry.item, qty: entry.qty, kind: entry.kind };
}

/** Draw hanging festival pennant/lantern strings framing the village square (integer coords, zero allocs). */
export function drawVillageFestivalBanner(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  animTime: number,
  isNight: boolean
): void {
  const halfSpan = 56;
  const yTop = Math.floor(centerY - 46);
  const posts = [centerX - halfSpan, centerX + halfSpan];
  for (let i = 0; i < 2; i++) {
    const px = Math.floor(posts[i]);
    ctx.fillStyle = '#4e331f';
    ctx.fillRect(px - 2, yTop - 4, 4, 34);
    ctx.fillStyle = '#d4a348';
    ctx.fillRect(px - 2, yTop - 5, 4, 2);
  }
  // Curved rope line (pixel dots)
  ctx.fillStyle = '#3b2416';
  for (let s = -halfSpan; s <= halfSpan; s += 4) {
    const norm = s / halfSpan;
    const sag = Math.floor((1 - norm * norm) * 8);
    ctx.fillRect(Math.floor(centerX + s), yTop + sag, 4, 1);
  }
  // Swaying paper lanterns
  const lanternOffsets = [-42, -24, -6, 12, 30, 46];
  const sway = Math.round(Math.sin(animTime * 2.4) * 1);
  for (let i = 0; i < lanternOffsets.length; i++) {
    const lx = Math.floor(centerX + lanternOffsets[i] + sway * (i % 2 === 0 ? 1 : -1));
    const norm = lanternOffsets[i] / halfSpan;
    const ly = Math.floor(yTop + (1 - norm * norm) * 8 + 1);
    if (isNight) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 198, 102, 0.22)' : 'rgba(255, 138, 148, 0.20)';
      ctx.fillRect(lx - 5, ly - 1, 12, 12);
    }
    ctx.fillStyle = '#2e1b12';
    ctx.fillRect(lx - 2, ly, 6, 7);
    ctx.fillStyle = i % 2 === 0 ? '#f7b948' : '#e85d6b';
    ctx.fillRect(lx - 1, ly + 1, 4, 5);
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(lx, ly + 2, 2, 2);
  }
}

/** Draw a loyal Guard Dog or Village Fox companion using crisp integer pixel rectangles. */
export function drawVillagePetSprite(
  ctx: CanvasRenderingContext2D,
  pet: VillagePetState,
  x: number,
  y: number,
  animTime: number
): void {
  const px = Math.floor(x);
  const py = Math.floor(y);
  const hop = pet.walkPhase > 0 ? Math.abs(Math.round(Math.sin(pet.walkPhase * 10) * 1.5)) : 0;
  const dir = pet.facingLeft ? -1 : 1;
  const isFox = pet.kind === 'fox';

  // Ground contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.fillRect(px - 5, py + 1, 10, 3);

  // Tail (wags faster when barking/alerting)
  const wag = Math.round(Math.sin(animTime * (pet.barkTimer > 0 ? 18 : 6)) * 1);
  const tailX = px - dir * 6;
  ctx.fillStyle = isFox ? '#c9622a' : '#8c5a32';
  ctx.fillRect(tailX - 1, py - 7 - hop + wag, 3, 3);
  if (isFox) {
    ctx.fillStyle = '#f5e8d3';
    ctx.fillRect(tailX - dir, py - 8 - hop + wag, 2, 2);
  }

  // Body
  ctx.fillStyle = '#24160e';
  ctx.fillRect(px - 5, py - 7 - hop, 10, 6);
  ctx.fillStyle = isFox ? '#d96b2c' : '#a8703f';
  ctx.fillRect(px - 4, py - 6 - hop, 8, 4);
  // Belly/chest fur
  ctx.fillStyle = isFox ? '#f5e8d3' : '#e0c097';
  ctx.fillRect(px + (dir > 0 ? 1 : -3), py - 4 - hop, 2, 2);

  // Legs
  const stride = pet.walkPhase > 0 ? (Math.sin(pet.walkPhase * 12) > 0 ? 1 : -1) : 0;
  ctx.fillStyle = isFox ? '#3b2419' : '#633f22';
  ctx.fillRect(px - 4, py - 2 + stride, 2, 3);
  ctx.fillRect(px + 2, py - 2 - stride, 2, 3);

  // Head
  const hx = px + dir * 3;
  ctx.fillStyle = '#24160e';
  ctx.fillRect(hx - 3, py - 11 - hop, 6, 5);
  ctx.fillStyle = isFox ? '#d96b2c' : '#b57b48';
  ctx.fillRect(hx - 2, py - 10 - hop, 4, 4);
  // Pointy ears
  ctx.fillRect(hx - 2, py - 12 - hop, 1, 2);
  ctx.fillRect(hx + 1, py - 12 - hop, 1, 2);
  // Collar (red scarf for dog, teal for fox)
  ctx.fillStyle = isFox ? '#3ea89e' : '#c93a32';
  ctx.fillRect(hx - 2, py - 6 - hop, 4, 1);
  // Nose & eye
  ctx.fillStyle = '#140c08';
  ctx.fillRect(hx + (dir > 0 ? 1 : -2), py - 9 - hop, 1, 1);
  ctx.fillRect(hx + (dir > 0 ? 2 : -3), py - 8 - hop, 1, 1);

  // Bark indicator bubble
  if (pet.barkTimer > 0) {
    ctx.fillStyle = '#fff6d6';
    ctx.fillRect(px - 9, py - 22 - hop, 18, 8);
    ctx.fillStyle = '#4a2e16';
    ctx.fillRect(px - 9, py - 22 - hop, 18, 1);
    ctx.fillRect(px - 9, py - 15 - hop, 18, 1);
    ctx.font = 'bold 5px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b82520';
    ctx.fillText(isFox ? 'YIP!' : 'GUK!', px, py - 16 - hop);
  }
}

/** Draw a realistic woven bamboo tropical swamp fish trap (`bubu rawa`) with distinct idle & caught animations. */
export function drawSwampTrapSprite(
  ctx: CanvasRenderingContext2D,
  trap: SwampTrap,
  animTime: number
): void {
  const seed = trap.tx * 1.7 + trap.ty * 2.9;
  const cx = Math.floor((trap.tx + 0.5) * TILE_SIZE);
  const cy = Math.floor((trap.ty + 0.5) * TILE_SIZE);
  const catchKind: TrapCatchKind =
    trap.catchKind ??
    (trap.rewardItem === 'swamp_crab'
      ? 'crab'
      : trap.rewardItem === 'rare_fish'
        ? 'rare_fish'
        : trap.rewardItem === 'shell'
          ? 'shell'
          : trap.rewardItem === 'medicinal_herb'
            ? 'herb'
            : trap.rewardItem === 'mushroom'
              ? 'mushroom'
              : 'fish');

  // Anchor bamboo stake driven into waterbed beside trap
  const stakeX = cx - 10;
  const stakeY = cy - 1;
  ctx.fillStyle = 'rgba(18, 42, 48, 0.35)';
  ctx.fillRect(stakeX - 1, stakeY + 3, 5, 2);
  ctx.fillStyle = '#3b2816';
  ctx.fillRect(stakeX, stakeY - 6, 3, 10);
  ctx.fillStyle = '#9c733d';
  ctx.fillRect(stakeX + 1, stakeY - 5, 1, 8);
  ctx.fillStyle = '#d4b274';
  ctx.fillRect(stakeX + 1, stakeY - 6, 1, 1);

  if (!trap.ready) {
    // --- IDLE (BELUM TERSAMBAR): gentle drift, slow concentric ripple & subtle rising bubbles ---
    const bob = Math.round(Math.sin(animTime * 2.0 + seed) * 1.0);
    const sway = Math.round(Math.sin(animTime * 1.15 + seed * 0.7) * 0.8);
    const x = cx + sway;
    const y = cy + bob;

    // Gentle expanding concentric ripple ring
    const rip = (animTime * 0.55 + seed * 0.19) % 1;
    const rw = Math.round(8 + rip * 9);
    const rh = Math.round(4 + rip * 4);
    ctx.strokeStyle = `rgba(210, 244, 255, ${(1 - rip) * 0.42})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, cy + 2, rw, rh, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Soft rope connecting anchor stake -> trap neck
    ctx.strokeStyle = '#6b4c28';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(stakeX + 2, stakeY - 3);
    ctx.quadraticCurveTo(Math.round((stakeX + x - 5) * 0.5), stakeY + 1 + bob, x - 6, y);
    ctx.stroke();

    // Subtle underwater dark shadow
    ctx.fillStyle = 'rgba(12, 30, 36, 0.34)';
    ctx.fillRect(x - 7, y + 2, 15, 3);

    // Woven cylindrical bamboo bubu body
    ctx.fillStyle = '#3b2816';
    ctx.fillRect(x - 7, y - 3, 14, 7);
    ctx.fillStyle = '#b88b48';
    ctx.fillRect(x - 6, y - 2, 12, 5);
    // Darker weave ribs + highlight edge
    ctx.fillStyle = '#d1a862';
    ctx.fillRect(x - 6, y - 2, 12, 1);
    ctx.fillStyle = '#755326';
    ctx.fillRect(x - 3, y - 2, 1, 5);
    ctx.fillRect(x, y - 2, 1, 5);
    ctx.fillRect(x + 3, y - 2, 1, 5);
    ctx.fillRect(x - 6, y + 1, 12, 1);
    // Funnel mouth on right
    ctx.fillStyle = '#2a1a0e';
    ctx.fillRect(x + 5, y - 1, 2, 3);

    // Resting surface waterline glint
    ctx.fillStyle = 'rgba(220, 248, 255, 0.55)';
    ctx.fillRect(x - 7, y + 2, 6, 1);
    ctx.fillRect(x + 2, y + 2, 5, 1);

    // Calm cork bobber float resting on water
    const flY = y - 6 + Math.round(Math.sin(animTime * 2.4 + seed) * 0.6);
    ctx.fillStyle = '#6b4c28';
    ctx.fillRect(x, y - 5, 1, 3);
    ctx.fillStyle = '#3b2816';
    ctx.fillRect(x - 1, flY - 2, 3, 3);
    ctx.fillStyle = '#d93829';
    ctx.fillRect(x, flY - 1, 1, 1);
    ctx.fillStyle = '#fff5dc';
    ctx.fillRect(x - 1, flY - 2, 2, 1);

    // Occasional tiny ambient air bubble rising from inside the bamboo weave
    const bubCycle = (animTime * 0.45 + seed * 0.31) % 1;
    if (bubCycle < 0.42) {
      const bt = bubCycle / 0.42;
      const bx = x + (Math.sin(seed * 3) > 0 ? 2 : -2) + Math.round(Math.sin(bt * 6) * 0.8);
      const by = Math.round(y - 2 - bt * 8);
      ctx.fillStyle = `rgba(224, 249, 255, ${0.75 * (1 - bt)})`;
      ctx.fillRect(bx, by, bt < 0.5 ? 2 : 1, bt < 0.5 ? 2 : 1);
    }
    return;
  }

  // --- CAUGHT / TERSAMBAR: vigorous shaking bursts, double splash rings, water droplets & peeking creature ---
  const burstPhase = (animTime * 1.15 + seed * 0.25) % 1;
  const freshBoost = Math.max(0, trap.strikeAnimTimer ?? 0) > 0 ? 1.55 : 1;
  const activeBurst = burstPhase < 0.68 || freshBoost > 1;
  const shakeFreq = activeBurst ? 26 : 12;
  const shakeAmp = (activeBurst ? 1.9 : 0.75) * freshBoost;
  const shakeX = Math.round(Math.sin(animTime * shakeFreq + seed) * shakeAmp);
  const shakeY = Math.round(Math.cos(animTime * (shakeFreq * 0.8) + seed) * (activeBurst ? 1.3 : 0.6));
  const tilt = activeBurst ? Math.sin(animTime * 18 + seed) * 0.14 * freshBoost : Math.sin(animTime * 6 + seed) * 0.04;
  const x = cx + shakeX;
  const y = cy + shakeY;

  // Double expanding splash rings
  for (let r = 0; r < 2; r++) {
    const rip = (animTime * 1.35 + seed * 0.13 + r * 0.5) % 1;
    const rw = Math.round(7 + rip * 13);
    const rh = Math.round(4 + rip * 6);
    ctx.strokeStyle = `rgba(232, 250, 255, ${(1 - rip) * 0.78})`;
    ctx.lineWidth = r === 0 ? 1.3 : 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, rw, rh, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Taut jittering rope connecting stake -> shaking trap
  ctx.strokeStyle = '#6b4c28';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(stakeX + 2, stakeY - 3);
  ctx.lineTo(x - 6, y);
  ctx.stroke();

  // Underwater churn shadow
  ctx.fillStyle = 'rgba(10, 28, 34, 0.42)';
  ctx.fillRect(x - 8, cy + 2, 16, 4);

  // Tilting woven bamboo trap body
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  ctx.fillStyle = '#3b2816';
  ctx.fillRect(-7, -3, 14, 7);
  ctx.fillStyle = '#c49650';
  ctx.fillRect(-6, -2, 12, 5);
  ctx.fillStyle = '#e0be78';
  ctx.fillRect(-6, -2, 12, 1);
  ctx.fillStyle = '#755326';
  ctx.fillRect(-3, -2, 1, 5);
  ctx.fillRect(0, -2, 1, 5);
  ctx.fillRect(3, -2, 1, 5);
  ctx.fillRect(-6, 1, 12, 1);
  ctx.fillStyle = '#2a1a0e';
  ctx.fillRect(5, -1, 2, 3);

  // Peeking trapped creature animation!
  if (catchKind === 'fish' || catchKind === 'rare_fish') {
    const isRare = catchKind === 'rare_fish';
    const tailCol = isRare ? '#f5b82e' : '#58b4e8';
    const tailHi = isRare ? '#fff0a6' : '#c9edff';
    const flap = Math.round(Math.sin(animTime * 22 + seed) * 1.6);
    // Flashing fish tail flopping right out the trap funnel!
    ctx.fillStyle = '#1f2933';
    ctx.fillRect(6, -2 + flap, 5, 4);
    ctx.fillStyle = tailCol;
    ctx.fillRect(6, -1 + flap, 4, 2);
    ctx.fillRect(9, -3 + flap, 2, 6);
    ctx.fillStyle = tailHi;
    ctx.fillRect(7, -1 + flap, 2, 1);
  } else if (catchKind === 'crab') {
    // Red-orange crab claw waving & snapping out through the top/side weave!
    const snap = Math.sin(animTime * 16 + seed) > 0 ? 1 : 0;
    const wave = Math.round(Math.sin(animTime * 10 + seed) * 1.2);
    ctx.fillStyle = '#3b1810';
    ctx.fillRect(4 + wave, -6, 5, 5);
    ctx.fillStyle = '#d94d24';
    ctx.fillRect(5 + wave, -5, 3, 3);
    ctx.fillStyle = '#ff9461';
    ctx.fillRect(5 + wave, -6 + snap, 3, 1);
    ctx.fillRect(7 + wave, -4 - snap, 2, 1);
  } else if (catchKind === 'shell') {
    const glint = Math.sin(animTime * 8 + seed) > 0.35;
    ctx.fillStyle = '#f5e4d6';
    ctx.fillRect(4, -4, 4, 3);
    if (glint) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, -5, 2, 1);
      ctx.fillRect(6, -4, 1, 2);
    }
  } else if (catchKind === 'herb') {
    const swayLeaf = Math.round(Math.sin(animTime * 9 + seed) * 1);
    ctx.fillStyle = '#2d6e3a';
    ctx.fillRect(4 + swayLeaf, -5, 4, 3);
    ctx.fillStyle = '#6fe086';
    ctx.fillRect(5 + swayLeaf, -6, 2, 2);
  } else {
    // mushroom
    ctx.fillStyle = '#efe0c8';
    ctx.fillRect(5, -3, 2, 2);
    ctx.fillStyle = '#cf5242';
    ctx.fillRect(4, -5, 4, 2);
    ctx.fillStyle = '#fff5dc';
    ctx.fillRect(5, -5, 1, 1);
  }

  ctx.restore();

  // Animated splash droplets popping upward around the trap
  if (activeBurst) {
    for (let i = 0; i < 4; i++) {
      const dtPhase = (animTime * 2.6 + i * 0.27 + seed * 0.1) % 1;
      const side = i % 2 === 0 ? -1 : 1;
      const spread = 4 + i * 2 + dtPhase * 6;
      const arc = Math.sin(dtPhase * Math.PI) * (7 + (i % 2) * 3);
      const dx = Math.round(cx + side * spread * (0.4 + dtPhase * 0.6));
      const dy = Math.round(cy - arc);
      ctx.fillStyle = dtPhase < 0.5 ? '#f0fbff' : '#a8e6ff';
      ctx.fillRect(dx, dy, 2, 2);
    }
  }

  // Excited bobbing red-white float above the struck trap
  const bobDip = Math.round(Math.sin(animTime * 12 + seed) * 2);
  const fY = y - 10 + bobDip;
  ctx.fillStyle = '#6b4c28';
  ctx.fillRect(x, fY + 2, 1, Math.max(2, y - fY - 4));
  ctx.fillStyle = '#241612';
  ctx.fillRect(x - 2, fY - 2, 5, 5);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(x - 1, fY - 1, 3, 2);
  ctx.fillStyle = '#fffbeb';
  ctx.fillRect(x - 1, fY + 1, 3, 1);
  // Subtle golden pulse dot when ready to lift
  if (Math.sin(animTime * 8 + seed) > -0.25) {
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(x - 1, fY - 6, 2, 3);
    ctx.fillRect(x - 1, fY - 2, 2, 1);
  }
}

/** Draw the player's dispatched horse-drawn trade caravan wagon (integer coords, zero allocs). */
export function drawVillageCaravanSprite(
  ctx: CanvasRenderingContext2D,
  caravan: TradeCaravanState,
  animTime: number
): void {
  const x = Math.floor(caravan.x);
  const y = Math.floor(caravan.y);
  const facing = caravan.facing ?? (caravan.targetX < caravan.startX ? 'left' : 'right');
  const stride = caravan.stridePhase ?? animTime * 7;
  const wheelAng = caravan.wheelAngle ?? animTime * 6;
  const bump = Math.round(Math.sin(stride * 1.1) * 0.9);
  const horseBob = Math.round(-Math.abs(Math.sin(stride)) * 1.3);
  const headNod = Math.round(Math.sin(stride + 0.5) * 1.2);
  const legA = Math.round(Math.sin(stride) * 2.5);
  const legB = -legA;

  if (facing === 'left' || facing === 'right') {
    const dir = facing === 'right' ? 1 : -1;
    const wagonX = x - dir * 5;
    const horseX = x + dir * 20;
    const horseY = y - 3 + horseBob;

    // Ground shadows
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(wagonX - 14, y + 1, 28, 4);
    ctx.fillRect(horseX - 8, y + 1, 16, 4);

    // Shaft connecting horse to wagon
    ctx.fillStyle = '#5a3a1e';
    ctx.fillRect(dir > 0 ? wagonX + 9 : wagonX - 21, y - 4 + bump, 12, 2);

    // Animated horse legs
    ctx.fillStyle = '#472c1b';
    ctx.fillRect(horseX - dir * 4 + legA, horseY - 1, 2, 6);
    ctx.fillRect(horseX + dir * 3 + legB, horseY - 1, 2, 6);
    ctx.fillStyle = '#684126';
    ctx.fillRect(horseX - dir * 3 + legB, horseY - 1, 2, 6);
    ctx.fillRect(horseX + dir * 4 + legA, horseY - 1, 2, 6);
    // Horse body & harness
    ctx.fillStyle = '#241612';
    ctx.fillRect(horseX - 7, horseY - 9, 14, 8);
    ctx.fillStyle = '#8b5b37';
    ctx.fillRect(horseX - 6, horseY - 8, 12, 6);
    ctx.fillStyle = '#2c1b12';
    ctx.fillRect(horseX + dir * 2, horseY - 8, 2, 6);
    // Tail
    ctx.fillStyle = '#291a11';
    ctx.fillRect(horseX - dir * 8, horseY - 7 + Math.round(Math.sin(stride) > 0 ? 1 : 0), 2, 5);
    // Neck & head
    const headX = horseX + dir * 6;
    ctx.fillStyle = '#241612';
    ctx.fillRect(headX - 3, horseY - 15 + headNod, 6, 8);
    ctx.fillStyle = '#8b5b37';
    ctx.fillRect(headX - 2, horseY - 14 + headNod, 4, 6);
    ctx.fillStyle = '#eedec0';
    ctx.fillRect(headX + (dir > 0 ? 1 : -2), horseY - 12 + headNod, 1, 2);

    // Wagon body & cargo
    ctx.fillStyle = '#241612';
    ctx.fillRect(wagonX - 13, y - 10 + bump, 26, 9);
    ctx.fillStyle = '#8c5a30';
    ctx.fillRect(wagonX - 12, y - 9 + bump, 24, 6);
    // Cream merchant canopy with faction-colored awning stripes (distinct from Imperial!)
    const stripeCol = caravan.ambushed
      ? '#b91c1c'
      : caravan.accentColor ?? (caravan.purpose === 'shop_supply' ? '#c26d1f' : caravan.purpose === 'inter_settlement' ? '#0f766e' : '#3f7d3a');
    ctx.fillStyle = '#241612';
    ctx.fillRect(wagonX - 11, y - 19 + bump, 22, 10);
    ctx.fillStyle = caravan.ambushed ? '#f0b8b0' : '#f5ebd1';
    ctx.fillRect(wagonX - 10, y - 18 + bump, 20, 8);
    // Awning stripes
    ctx.fillStyle = stripeCol;
    ctx.fillRect(wagonX - 9, y - 18 + bump, 3, 7);
    ctx.fillRect(wagonX - 2, y - 18 + bump, 4, 7);
    ctx.fillRect(wagonX + 6, y - 18 + bump, 3, 7);
    ctx.fillStyle = '#d4b88a';
    ctx.fillRect(wagonX - 10, y - 12 + bump, 20, 2);
    // Swinging merchant lantern on rear corner
    const lanSway = Math.round(Math.sin(stride * 1.4) * 1.2);
    const lanX = wagonX - dir * 12 + lanSway;
    const lanY = y - 13 + bump;
    ctx.fillStyle = '#3b2414';
    ctx.fillRect(lanX, lanY - 2, 1, 2);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(lanX - 1, lanY, 3, 3);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
    ctx.beginPath();
    ctx.arc(lanX, lanY + 1, 5, 0, Math.PI * 2);
    ctx.fill();
    // Waving merchant pennant flag atop canopy
    const poleX = wagonX - dir * 5;
    const wave = Math.round(Math.sin(animTime * 9 + stride * 0.4) * 1.4);
    ctx.fillStyle = '#3b2414';
    ctx.fillRect(poleX, y - 27 + bump, 1, 9);
    ctx.fillStyle = stripeCol;
    ctx.fillRect(poleX + (dir > 0 ? -7 : 1), y - 27 + bump + (wave > 0 ? 1 : 0), 7, 3);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(poleX + (dir > 0 ? -5 : 2), y - 26 + bump + (wave > 0 ? 1 : 0), 3, 1);

    // Driver & reins
    const driverX = wagonX + dir * 10;
    ctx.fillStyle = '#4e6378';
    ctx.fillRect(driverX - 2, y - 12 + bump, 4, 4);
    ctx.fillStyle = '#e7c196';
    ctx.fillRect(driverX - 1, y - 14 + bump, 3, 2);
    ctx.strokeStyle = '#3a2417';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(driverX + dir * 2, y - 10 + bump);
    ctx.lineTo(headX, horseY - 11 + headNod);
    ctx.stroke();

    // Spinning spoked wheels
    const drawMiniWheel = (wx: number, wy: number) => {
      ctx.fillStyle = '#241612';
      ctx.fillRect(wx - 4, wy - 4, 8, 8);
      ctx.fillStyle = '#6f4725';
      ctx.fillRect(wx - 3, wy - 3, 6, 6);
      ctx.fillStyle = '#c89b5e';
      const sx = Math.round(Math.cos(wheelAng) * 2);
      const sy = Math.round(Math.sin(wheelAng) * 2);
      ctx.fillRect(wx + sx, wy + sy, 1, 1);
      ctx.fillRect(wx - sx, wy - sy, 1, 1);
      ctx.fillRect(wx, wy, 1, 1);
    };
    drawMiniWheel(wagonX - dir * 8, y + 1);
    drawMiniWheel(wagonX + dir * 8, y + 1);
  } else {
    const dir = facing === 'down' ? 1 : -1;
    const stripeCol = caravan.ambushed
      ? '#b91c1c'
      : caravan.accentColor ?? (caravan.purpose === 'shop_supply' ? '#c26d1f' : caravan.purpose === 'inter_settlement' ? '#0f766e' : '#3f7d3a');
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x - 11, y - 2, 22, 9);
    const hy = y + dir * 15 + horseBob;
    const drawHorse = () => {
      ctx.fillStyle = '#241612';
      ctx.fillRect(x - 5, hy - 7, 10, 9);
      ctx.fillStyle = '#8b5b37';
      ctx.fillRect(x - 4, hy - 6, 8, 7);
    };
    if (dir < 0) drawHorse();
    ctx.fillStyle = '#241612';
    ctx.fillRect(x - 11, y - 10 + bump, 22, 10);
    ctx.fillStyle = '#8c5a30';
    ctx.fillRect(x - 10, y - 9 + bump, 20, 8);
    ctx.fillStyle = '#241612';
    ctx.fillRect(x - 10, y - 19 + bump, 20, 10);
    ctx.fillStyle = caravan.ambushed ? '#f0b8b0' : '#f5ebd1';
    ctx.fillRect(x - 9, y - 18 + bump, 18, 8);
    ctx.fillStyle = stripeCol;
    ctx.fillRect(x - 8, y - 18 + bump, 3, 7);
    ctx.fillRect(x - 1, y - 18 + bump, 3, 7);
    ctx.fillRect(x + 5, y - 18 + bump, 3, 7);
    if (dir > 0) drawHorse();
  }

  // Animated marching Village Guard escorts (with spear, shield & leg swing!)
  const guards = Math.max(0, Math.min(3, Math.floor(caravan.guardCount ?? 0)));
  if (guards > 0) {
    const drawEscortGuard = (gx: number, gy: number, phaseOff: number) => {
      const gStep = Math.round(Math.sin(stride * 1.15 + phaseOff) * 1.8);
      const gBob = Math.round(-Math.abs(Math.sin(stride * 1.15 + phaseOff)) * 0.9);
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fillRect(gx - 4, gy + 1, 8, 3);
      // Legs
      ctx.fillStyle = '#2b221e';
      ctx.fillRect(gx - 2 + gStep, gy - 3, 2, 4);
      ctx.fillRect(gx + 1 - gStep, gy - 3, 2, 4);
      // Tunic & iron breastplate
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(gx - 3, gy - 9 + gBob, 6, 7);
      ctx.fillStyle = '#2f6d46';
      ctx.fillRect(gx - 2, gy - 8 + gBob, 4, 5);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(gx - 2, gy - 8 + gBob, 4, 2);
      // Head & iron cap
      ctx.fillStyle = '#e7c196';
      ctx.fillRect(gx - 2, gy - 12 + gBob, 4, 3);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(gx - 3, gy - 14 + gBob, 6, 2);
      // Wooden village shield + spear
      ctx.fillStyle = '#6b4226';
      ctx.fillRect(gx - 5, gy - 9 + gBob, 2, 5);
      ctx.fillStyle = '#d4a63a';
      ctx.fillRect(gx - 4, gy - 8 + gBob, 1, 2);
      const thrust = caravan.ambushed ? Math.round(Math.sin(animTime * 14 + phaseOff) * 2) : 0;
      ctx.fillStyle = '#78502e';
      ctx.fillRect(gx + 3, gy - 16 + gBob + thrust, 1, 13);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(gx + 3, gy - 18 + gBob + thrust, 1, 3);
    };
    const isHoriz = facing === 'left' || facing === 'right';
    const d = facing === 'right' || facing === 'down' ? 1 : -1;
    if (guards >= 1) {
      drawEscortGuard(isHoriz ? x - d * 24 : x - 16, isHoriz ? y + 2 : y - d * 4, 0);
    }
    if (guards >= 2) {
      drawEscortGuard(isHoriz ? x + d * 12 : x + 16, isHoriz ? y + 9 : y + d * 4, Math.PI * 0.8);
    }
    if (guards >= 3) {
      drawEscortGuard(isHoriz ? x - d * 14 : x - 16, isHoriz ? y - 8 : y + d * 14, Math.PI * 1.4);
    }
  }

  // Tiny HP / Escort indicator bar
  const barW = 24;
  const hpRatio = Math.max(0, Math.min(1, caravan.hp / caravan.maxHp));
  ctx.fillStyle = '#1f120b';
  ctx.fillRect(x - 12, y - 31 + bump, barW, 3);
  ctx.fillStyle = caravan.ambushed ? '#e04f3e' : '#5bbd51';
  ctx.fillRect(x - 11, y - 30 + bump, Math.round((barW - 2) * hpRatio), 1);
}

/**
 * Custom pixel-art tool swing animation drawn over Carpenter / Mason's own villager sprite
 * (never swaps their body with the player sprite!). Zero allocations, integer Math.floor.
 */
export function drawCraftsmanToolSwing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: 'down' | 'up' | 'left' | 'right',
  profession: 'carpenter' | 'mason',
  swingProg: number
): void {
  // swingProg counts down 1 -> 0 over the swing duration
  const p = 1 - Math.max(0, Math.min(1, swingProg));
  // Smooth ease: wind-up (0..0.32), fast chop/strike (0.32..0.58), follow-through (0.58..1)
  let angle: number;
  if (p < 0.32) {
    angle = -1.25 - (p / 0.32) * 0.55;
  } else if (p < 0.58) {
    const t = (p - 0.32) / 0.26;
    angle = -1.8 + t * 2.95;
  } else {
    const t = (p - 0.58) / 0.42;
    angle = 1.15 - t * 0.65;
  }

  const flipX = dir === 'left' ? -1 : 1;
  const handX = Math.floor(x + (dir === 'left' ? -5 : dir === 'right' ? 5 : dir === 'up' ? 4 : -4));
  const handY = Math.floor(y - 10 + (dir === 'down' ? 1 : dir === 'up' ? -2 : 0));

  ctx.save();
  ctx.translate(handX, handY);
  if (dir === 'left') ctx.scale(-1, 1);
  // Subtle directional tilt for up/down swings
  const baseRot = dir === 'up' ? angle * 0.72 - 0.35 : dir === 'down' ? angle * 0.85 + 0.15 : angle;
  ctx.rotate(baseRot);

  // Wooden handle (integer pixel rectangles)
  ctx.fillStyle = '#3b2414';
  ctx.fillRect(-1, -13, 3, 14);
  ctx.fillStyle = profession === 'carpenter' ? '#9e6b3f' : '#7a583b';
  ctx.fillRect(0, -12, 1, 12);

  if (profession === 'carpenter') {
    // Broad steel lumberjack axe head
    ctx.fillStyle = '#2c343d';
    ctx.fillRect(0, -15, 7, 6);
    ctx.fillStyle = '#9aa8b8';
    ctx.fillRect(1, -14, 5, 4);
    ctx.fillStyle = '#dbe7f2';
    ctx.fillRect(5, -14, 2, 5); // bright honed chopping blade edge
    // Small wood wedge binding on top
    ctx.fillStyle = '#6e4526';
    ctx.fillRect(-1, -14, 2, 3);
  } else {
    // Dual-head iron mason pickaxe
    ctx.fillStyle = '#262b33';
    ctx.fillRect(-5, -14, 12, 4);
    ctx.fillStyle = '#8b95a3';
    ctx.fillRect(-4, -13, 10, 2);
    ctx.fillStyle = '#d4dee8';
    ctx.fillRect(5, -13, 2, 2); // pointed tip
    ctx.fillRect(-5, -12, 2, 2); // rear claw
    // Leather grip wrap near handle base
    ctx.fillStyle = '#52301b';
    ctx.fillRect(-1, -3, 3, 2);
  }
  ctx.restore();

  // Crisp impact motion arc + flying woodchips / stone sparks right at strike window (0.45..0.72)
  if (p >= 0.45 && p <= 0.72) {
    const impactT = (p - 0.45) / 0.27;
    const hitX = Math.floor(x + flipX * (dir === 'up' || dir === 'down' ? 4 : 13));
    const hitY = Math.floor(y - (dir === 'up' ? 14 : dir === 'down' ? 3 : 8));
    if (profession === 'carpenter') {
      // Crisp white motion slash + flying wood chips
      ctx.fillStyle = 'rgba(255, 248, 224, 0.72)';
      ctx.fillRect(hitX - 2, hitY - 4, 2, 6);
      ctx.fillStyle = '#c89658';
      ctx.fillRect(hitX + Math.floor(impactT * 6) * flipX, hitY - Math.floor(impactT * 5), 2, 2);
      ctx.fillStyle = '#8f5d32';
      ctx.fillRect(hitX + Math.floor(impactT * 4) * flipX, hitY + Math.floor(impactT * 3), 2, 1);
    } else {
      // Bright steel-on-stone spark burst
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(hitX, hitY - Math.floor(impactT * 5), 2, 2);
      ctx.fillRect(hitX + Math.floor(impactT * 5) * flipX, hitY - 1, 2, 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(hitX - Math.floor(impactT * 4) * flipX, hitY + Math.floor(impactT * 2), 1, 1);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(hitX + Math.floor(impactT * 3) * flipX, hitY + Math.floor(impactT * 4), 2, 1);
    }
  }
}

