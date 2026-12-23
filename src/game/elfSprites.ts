import { TILE_SIZE } from './constants';
import { getCachedElfLayout, type ElfStructure } from './elfCivilization';
import type { Direction, ElfFaction, ElfRole, ElfSettlement } from './types';
import { computeWalkPose, createWalkPose } from './walkAnim';

const _elfPose = createWalkPose();

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

export function drawElfSprite(
  ctx: CanvasRenderingContext2D,
  faction: ElfFaction,
  role: ElfRole,
  cx: number,
  footY: number,
  phase: number,
  hurt: boolean,
  facingLeft: boolean,
  facing?: Direction,
  moving = false
): void {
  const dir: Direction = facing ?? (facingLeft ? 'left' : 'right');
  const pose = computeWalkPose(dir, phase, moving, { strideAmp: 2, legLift: 1, bobAmp: 1, armAmp: 1, capeAmp: 1 }, _elfPose);

  ctx.save();
  ctx.translate(Math.floor(cx), Math.floor(footY));
  if (pose.facingLeft) ctx.scale(-1, 1);

  const bob = pose.bob;
  const isDark = faction === 'dark_elf';

  const skin = hurt ? '#ffffff' : isDark ? '#706385' : '#f2d9c2';
  const hair = hurt ? '#ffffff' : isDark ? '#d9d4eb' : '#f5e08a';
  const cloak = hurt
    ? '#e6e6e6'
    : isDark
      ? role === 'leader'
        ? '#4a173d'
        : role === 'slaver' || role === 'assassin'
          ? '#24182e'
          : role === 'merchant'
            ? '#522b4d'
            : '#2c2238'
      : role === 'leader'
        ? '#1f6e5c'
        : role === 'guard' || role === 'warrior'
          ? '#2e7d63'
          : '#d6eadc';
  const trim = isDark ? '#c75eff' : '#f0c85c';
  const eyeCol = isDark ? (role === 'assassin' || role === 'slaver' ? '#ff4a6b' : '#d28aff') : '#52d6b6';
  const bootCol = isDark ? '#1a1224' : '#59422f';
  const sashFlutter = pose.moving ? (pose.capeSway > 0 ? 2 : 1) : 0;
  const accentCol = isDark ? 'rgba(199, 94, 255, 0.72)' : 'rgba(148, 240, 178, 0.78)';

  // Ground shadow
  px(ctx, -7, -3, 14, 5, 'rgba(10, 8, 18, 0.36)');
  // Legs / boots with 4-way walk stride / strictly still idle
  px(ctx, -4 + pose.leftLegX, -8 + pose.leftLegY, 3, 7, bootCol);
  px(ctx, 1 + pose.rightLegX, -8 + pose.rightLegY, 3, 7, bootCol);

  if (pose.facingSide) {
    // Side-view silhouette (facing +X; flipped cleanly for 'left')
    // Flowing cloak tail + thin sash ribbon trailing behind movement
    px(ctx, -7 - pose.capeSway, -17 + bob, 4, 9, cloak);
    px(ctx, -8 - sashFlutter, -12 + bob, 2 + sashFlutter, 2, trim);
    // Tiny trailing leaf / twilight spark strictly while moving
    if (pose.moving) {
      px(ctx, -11 - sashFlutter, -14 + bob + (pose.bob === 0 ? 1 : 0), 2, 2, accentCol);
    }
    // Torso + trim
    px(ctx, -5, -19 + bob, 10, 12, '#140f1c');
    px(ctx, -4, -18 + bob, 8, 10, cloak);
    px(ctx, -4, -10 + bob, 8, 2, trim);
    // Arm swing
    px(ctx, -1 + pose.armSwing, -16 + bob, 3, 6, skin);
    if (role === 'merchant') {
      px(ctx, -8, -18 + bob, 4, 7, '#a87c32');
      px(ctx, -7, -16 + bob, 2, 3, '#ffe066');
    }
    // Head + flowing hair + rear pointed Elf ear
    px(ctx, -5, -29 + bob, 10, 10, '#140f1c');
    px(ctx, -4, -28 + bob, 8, 8, skin);
    px(ctx, -6, -29 + bob, 11, 3, hair);
    px(ctx, -6 - (pose.moving ? pose.capeSway : 0), -26 + bob, 3, 6, hair);
    px(ctx, -9, -26 + bob, 4, 2, skin);
    // Profile eye
    px(ctx, 2, -24 + bob, 2, 2, eyeCol);
    // Side role gear
    if (role === 'leader') {
      px(ctx, -4, -33 + bob, 9, 3, trim);
      px(ctx, 1, -35 + bob, 2, 3, isDark ? '#ff4a6b' : '#8ef7ff');
      px(ctx, 4, -26 + bob + pose.armSwing, 2, 24, '#2f2036');
      px(ctx, 3, -29 + bob + pose.armSwing, 4, 4, trim);
    } else if (role === 'assassin' || role === 'slaver') {
      px(ctx, -1, -22 + bob, 6, 3, '#1b1124');
      px(ctx, 4, -20 + bob + pose.armSwing, 2, 14, isDark ? '#c0c7d1' : '#f5e6c8');
    } else if (role === 'warrior' || role === 'guard') {
      px(ctx, 4, -24 + bob + pose.armSwing, 2, 20, '#9aa5b5');
      px(ctx, 3, -27 + bob + pose.armSwing, 4, 4, trim);
    }
  } else {
    // Front ('down') or Back ('up') view
    // Subtle moving leaf / twilight spark drifting gently behind shoulder
    if (pose.moving) {
      const swayX = pose.stride > 0 ? -9 : 7;
      px(ctx, swayX, -15 + bob + (pose.facingUp ? 2 : 0), 2, 2, accentCol);
    }
    // Torso + cloak
    px(ctx, -6, -19 + bob, 12, 12, '#140f1c');
    px(ctx, -5, -18 + bob, 10, 10, cloak);
    px(ctx, -5, -10 + bob, 10, 2, trim);
    // Subtle arms along cloak sides
    px(ctx, -7, -16 + bob + (pose.armSwing > 0 ? 1 : 0), 2, 6, skin);
    px(ctx, 5, -16 + bob + (pose.armSwing < 0 ? 1 : 0), 2, 6, skin);
    // Head + pointed Elf ears
    px(ctx, -5, -29 + bob, 10, 10, '#140f1c');
    px(ctx, -4, -28 + bob, 8, 8, pose.facingUp ? hair : skin);
    // Long hair & pointed ears
    px(ctx, -6, -29 + bob, 12, 3, hair);
    px(ctx, -9, -26 + bob, 5, 2, skin);
    px(ctx, 4, -26 + bob, 5, 2, skin);

    if (pose.facingUp) {
      // Back cloak hair drapery + flowing thin sash tail + merchant pack
      px(ctx, -4, -26 + bob, 8, 8, hair);
      px(ctx, -4, -18 + bob, 8, 8 + pose.capeSway, cloak);
      px(ctx, -4, -10 + bob, 8, 2, trim);
      px(ctx, pose.stride > 0 ? -2 : 0, -9 + bob, 2, 2 + sashFlutter, trim);
      if (role === 'merchant') {
        px(ctx, -4, -17 + bob, 8, 7, '#a87c32');
        px(ctx, -2, -15 + bob, 4, 3, '#ffe066');
      }
    } else {
      px(ctx, -2, -24 + bob, 2, 2, eyeCol);
      px(ctx, 2, -24 + bob, 2, 2, eyeCol);
      // Thin front sash accent
      if (pose.moving) {
        px(ctx, pose.stride > 0 ? -2 : 1, -9 + bob, 2, 2, trim);
      }
    }

    if (role === 'leader') {
      px(ctx, -5, -33 + bob, 10, 3, trim);
      px(ctx, -1, -35 + bob, 2, 3, isDark ? '#ff4a6b' : '#8ef7ff');
      px(ctx, 6, -26 + bob - pose.armSwing, 2, 24, '#2f2036');
      px(ctx, 5, -29 + bob - pose.armSwing, 4, 4, trim);
    } else if (role === 'assassin' || role === 'slaver') {
      if (!pose.facingUp) px(ctx, -6, -22 + bob, 12, 3, '#1b1124'); // mask
      px(ctx, 6, -20 + bob - pose.armSwing, 2, 14, isDark ? '#c0c7d1' : '#f5e6c8'); // dagger / chain blade
    } else if (role === 'warrior' || role === 'guard') {
      px(ctx, 6, -24 + bob - pose.armSwing, 2, 20, '#9aa5b5');
      px(ctx, 5, -27 + bob - pose.armSwing, 4, 4, trim);
    } else if (role === 'merchant' && !pose.facingUp) {
      px(ctx, -8, -18 + bob, 4, 7, '#a87c32');
      px(ctx, -7, -16 + bob, 2, 3, '#ffe066');
    }
  }

  ctx.restore();
}

function drawElfStructure(
  ctx: CanvasRenderingContext2D,
  st: ElfStructure,
  cx: number,
  cy: number,
  settlement: ElfSettlement,
  animTime: number,
  hasCaptive: boolean
): void {
  const x = Math.round(cx + st.dx);
  const y = Math.round(cy + st.dy);
  const isDark = settlement.faction === 'dark_elf';
  const wall = isDark ? '#2a2238' : '#e8e2d5';
  const roof = isDark ? '#1a1124' : '#246b5c';
  const trim = isDark ? '#9e47e6' : '#e6be58';
  const glow = isDark ? '#c75eff' : '#7ef7e6';
  const flicker = Math.sin(animTime * 8) * 1.2;

  switch (st.kind) {
    case 'dark_wall':
    case 'high_wall': {
      px(ctx, x - 16, y - 18, 32, 18, '#120d17');
      px(ctx, x - 14, y - 16, 28, 15, wall);
      px(ctx, x - 14, y - 19, 28, 3, trim);
      break;
    }
    case 'dark_gate':
    case 'high_gate': {
      px(ctx, x - 46, y - 40, 12, 42, '#120d17');
      px(ctx, x - 44, y - 38, 8, 38, wall);
      px(ctx, x + 34, y - 40, 12, 42, '#120d17');
      px(ctx, x + 36, y - 38, 8, 38, wall);
      px(ctx, x - 46, y - 42, 92, 8, roof);
      px(ctx, x - 42, y - 40, 84, 3, trim);
      px(ctx, x - 41, y - 48 - flicker * 0.4, 4, 6, glow);
      px(ctx, x + 39, y - 48 - flicker * 0.4, 4, 6, glow);
      break;
    }
    case 'leader_palace': {
      px(ctx, x - 48, y - 4, 96, 16, 'rgba(8, 6, 16, 0.42)');
      px(ctx, x - 44, y - 44, 88, 46, '#120d17');
      px(ctx, x - 42, y - 42, 84, 42, wall);
      // Tall gothic or ivory spires
      px(ctx, x - 42, y - 62, 14, 24, roof);
      px(ctx, x + 28, y - 62, 14, 24, roof);
      px(ctx, x - 14, y - 74, 28, 34, roof);
      px(ctx, x - 4, y - 82, 8, 10, trim);
      px(ctx, x - 38, y - 44, 76, 4, trim);
      // Doorway
      px(ctx, x - 10, y - 22, 20, 22, '#0d0912');
      px(ctx, x - 6, y - 19, 12, 19, isDark ? '#541e4d' : '#1f5448');
      // Windows
      px(ctx, x - 28, y - 28, 8, 12, glow);
      px(ctx, x + 20, y - 28, 8, 12, glow);
      break;
    }
    case 'elf_house': {
      px(ctx, x - 26, y - 2, 52, 10, 'rgba(8, 6, 16, 0.35)');
      px(ctx, x - 24, y - 28, 48, 28, '#120d17');
      px(ctx, x - 22, y - 26, 44, 24, wall);
      px(ctx, x - 26, y - 36, 52, 12, roof);
      px(ctx, x - 22, y - 38, 44, 4, trim);
      px(ctx, x - 6, y - 15, 12, 15, '#120d17');
      px(ctx, x - 16, y - 18, 6, 6, glow);
      px(ctx, x + 10, y - 18, 6, 6, glow);
      break;
    }
    case 'barracks': {
      px(ctx, x - 32, y - 28, 64, 30, '#120d17');
      px(ctx, x - 30, y - 26, 60, 26, wall);
      px(ctx, x - 32, y - 34, 64, 10, roof);
      px(ctx, x - 28, y - 36, 56, 3, isDark ? '#b8324b' : '#f0c85c');
      // Crossed banner
      px(ctx, x - 2, y - 24, 4, 20, isDark ? '#b8324b' : '#2e7d63');
      px(ctx, x - 14, y - 18, 8, 18, '#0d0912');
      px(ctx, x + 6, y - 18, 8, 18, '#0d0912');
      break;
    }
    case 'guard_post': {
      px(ctx, x - 17, y - 32, 34, 34, '#120d17');
      px(ctx, x - 15, y - 30, 30, 30, wall);
      px(ctx, x - 18, y - 40, 36, 12, roof);
      px(ctx, x - 15, y - 42, 30, 3, trim);
      px(ctx, x - 3, y - 22, 6, 8, glow);
      break;
    }
    case 'black_market': {
      // Dark crimson & purple awning with chains and lantern
      px(ctx, x - 30, y - 24, 60, 24, '#120d17');
      px(ctx, x - 28, y - 16, 56, 16, '#361c3d');
      px(ctx, x - 30, y - 28, 60, 12, '#69182e');
      for (let ox = -26; ox <= 22; ox += 12) {
        px(ctx, x + ox, y - 28, 6, 12, '#240f24');
      }
      px(ctx, x - 22, y - 12, 8, 6, '#e6b84c');
      px(ctx, x + 8, y - 12, 10, 6, '#9e47e6');
      px(ctx, x - 2, y - 34 - flicker * 0.3, 4, 6, '#ff4a6b');
      break;
    }
    case 'trading_hall': {
      px(ctx, x - 28, y - 26, 56, 26, '#120d17');
      px(ctx, x - 26, y - 24, 52, 22, wall);
      px(ctx, x - 28, y - 32, 56, 10, isDark ? '#4a2459' : '#2e7d63');
      px(ctx, x - 24, y - 34, 48, 3, '#e6be58');
      px(ctx, x - 8, y - 14, 16, 14, '#120d17');
      break;
    }
    case 'prison': {
      // Iron-barred prison block with red/purple torch & optional captive silhouette
      px(ctx, x - 29, y - 30, 58, 32, '#120d17');
      px(ctx, x - 27, y - 28, 54, 28, '#26212e');
      px(ctx, x - 29, y - 34, 58, 6, '#16111f');
      // Cell bars
      px(ctx, x - 20, y - 20, 40, 18, '#0c0812');
      if (hasCaptive) {
        // Adult captive silhouette inside prison cell
        px(ctx, x - 4, y - 15, 8, 12, '#c9b399');
        px(ctx, x - 3, y - 20, 6, 6, '#f0d2b4');
      }
      for (let ox = -18; ox <= 18; ox += 6) {
        px(ctx, x + ox, y - 20, 2, 18, '#7a8494');
      }
      if (hasCaptive) {
        px(ctx, x - 3, y - 40 - flicker * 0.4, 6, 6, '#ff4a6b');
      }
      break;
    }
    case 'altar': {
      px(ctx, x - 14, y - 10, 28, 14, '#120d17');
      px(ctx, x - 12, y - 8, 24, 10, wall);
      px(ctx, x - 4, y - 22 - flicker * 0.8, 8, 14, glow);
      px(ctx, x - 2, y - 20 - flicker * 0.8, 4, 10, '#ffffff');
      break;
    }
  }
}

export function drawElfSettlementProps(
  ctx: CanvasRenderingContext2D,
  settlement: ElfSettlement,
  animTime: number,
  hasCaptive: boolean
): void {
  const cx = (settlement.mapTx + 0.5) * TILE_SIZE;
  const cy = (settlement.mapTy + 0.5) * TILE_SIZE;
  const layout = getCachedElfLayout(settlement);
  for (let i = 0; i < layout.structures.length; i++) {
    drawElfStructure(ctx, layout.structures[i], cx, cy, settlement, animTime, hasCaptive);
  }
  ctx.save();
  ctx.font = 'bold 9px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0e0a14';
  ctx.fillText(settlement.name, Math.round(cx) + 1, Math.round(cy - 148));
  ctx.fillStyle = settlement.faction === 'dark_elf' ? '#e3a8ff' : '#a8fff0';
  ctx.fillText(settlement.name, Math.round(cx), Math.round(cy - 149));
  ctx.restore();
}
