import { TILE_SIZE } from './constants';
import { getCachedGoblinLayout, type GoblinStructure } from './goblinVillage';
import type { Direction, DragonEntity, GoblinDisposition, GoblinTribe } from './types';
import { computeWalkPose, createWalkPose, sampleDynamicShadowScale } from './walkAnim';

const _goblinPose = createWalkPose();

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

export type GoblinRole = 'warrior' | 'scout' | 'chief' | 'trader' | 'hunter' | 'builder' | 'guard';

export function drawGoblinSprite(
  ctx: CanvasRenderingContext2D,
  role: GoblinRole,
  cx: number,
  footY: number,
  phase: number,
  hurt: boolean,
  facingLeft: boolean,
  disposition: GoblinDisposition,
  _roundPos = true,
  facing?: Direction,
  moving = false
): void {
  const dir: Direction = facing ?? (facingLeft ? 'left' : 'right');
  const pose = computeWalkPose(dir, phase, moving, { strideAmp: 2, legLift: 1, bobAmp: 1, armAmp: 1 }, _goblinPose);

  ctx.save();
  ctx.translate(Math.floor(cx), Math.floor(footY));
  if (pose.facingLeft) ctx.scale(-1, 1);

  const bob = pose.bob;
  const idleBreath = pose.moving ? 0 : Math.sin(phase * 0.65) * 0.45;
  const gaitTilt = pose.moving
    ? (pose.facingSide ? 0.055 : 0) + Math.sin(phase) * 0.032
    : hurt
      ? -0.09
      : 0;
  const skin = hurt
    ? '#ffffff'
    : role === 'chief'
      ? '#4a7a32'
      : disposition === 'friendly'
        ? '#6db356'
        : disposition === 'aggressive'
          ? '#638f3a'
          : '#73a64a';
  const skinDk = hurt ? '#e0e0e0' : '#355422';
  const cloth =
    role === 'chief'
      ? '#8c2828'
      : role === 'trader'
        ? '#c79534'
        : role === 'warrior' || role === 'guard'
          ? '#593a2b'
          : role === 'builder'
            ? '#705842'
            : role === 'scout' || role === 'hunter'
              ? '#324d3f'
              : '#6b4f35';
  const eyeCol = disposition === 'aggressive' ? '#ff574a' : disposition === 'friendly' ? '#b8ff9c' : '#ffe66d';

  // Subtle hunched Goblin posture + secondary ear twitch & shoulder roll
  const lean = pose.facingSide ? 1 : 0;
  const earTwitch = pose.moving ? Math.sin(phase * 2) * 0.7 : Math.sin(phase * 0.4) > 0.9 ? 1 : 0;
  const shoulderDrop = pose.moving ? pose.armSwing * 0.45 : idleBreath * 0.5;
  const shoulderLift = pose.moving ? -pose.armSwing * 0.45 : idleBreath * 0.5;
  const shScale = sampleDynamicShadowScale(-bob, 0.08, 0.8);

  // Ground shadow (scales dynamically with step bounce)
  px(ctx, -7 * shScale, -3, 14 * shScale, 5 * shScale, 'rgba(12, 22, 12, 0.35)');
  // Tiny step dust pixel behind moving Goblin boot
  if (pose.moving && Math.abs(pose.stride) > 0.9) {
    px(ctx, pose.facingSide ? -7 : pose.stride > 0 ? -6 : 4, -2, 2, 1, 'rgba(166, 148, 112, 0.55)');
  }
  // Apply subtle organic body tilt around ground pivot
  if (gaitTilt !== 0) ctx.rotate(gaitTilt);
  // Legs with smooth 4-way walk stride / planted idle
  px(ctx, -4 + pose.leftLegX, -8 + pose.leftLegY, 3, 7, skinDk);
  px(ctx, 1 + pose.rightLegX, -8 + pose.rightLegY, 3, 7, skinDk);

  if (pose.facingSide) {
    // Side-view silhouette (facing +X; flipped cleanly for 'left') with slight hunch
    px(ctx, -4, -16 + bob, 9, 9, '#241712');
    px(ctx, -3, -15 + bob, 7, 7, cloth);
    if (role === 'trader') {
      px(ctx, -7, -17 + bob, 4, 8, '#a66b38');
      px(ctx, -6, -15 + bob, 2, 4, '#e8c458');
    }
    // Side arm swing synced to step
    px(ctx, -1 + lean + pose.armSwing, -14 + bob + shoulderDrop, 3, 6, skin);
    // Slightly hunched forward head + rear pointed ear with step-synced tilt
    px(ctx, -5 + lean, -26 + bob, 11, 10, '#241712');
    px(ctx, -4 + lean, -25 + bob, 9, 8, skin);
    px(ctx, -8 + lean, -23 + bob + earTwitch, 4, 3, skin);
    // Forward eye
    px(ctx, 2 + lean, -22 + bob, 2, 2, eyeCol);
    // Role accessories (side view, smooth step sway)
    if (role === 'chief') {
      px(ctx, -5 + lean, -29 + bob, 11, 3, '#e0a938');
      px(ctx, -6 + lean, -31 + bob, 2, 4, '#f2e8cf');
      px(ctx, 4 + lean, -23 + bob + pose.armSwing, 2, 21, '#694326');
      px(ctx, 3 + lean, -26 + bob + pose.armSwing, 4, 4, '#e0a938');
    } else if (role === 'warrior' || role === 'guard') {
      px(ctx, -4 + lean, -28 + bob, 9, 3, role === 'guard' ? '#8c969e' : '#6e767d');
      px(ctx, 4 + lean, -21 + bob + pose.armSwing, 2, 17, '#5c3b22');
      px(ctx, 3 + lean, -24 + bob + pose.armSwing, 4, 4, '#9aa5ad');
    } else if (role === 'builder') {
      px(ctx, 4 + lean, -17 + bob + pose.armSwing, 2, 10, '#613f24');
      px(ctx, 2 + lean, -19 + bob + pose.armSwing, 6, 4, '#8c969e');
    } else if (role === 'hunter') {
      px(ctx, 5 + lean, -21 + bob + pose.armSwing, 2, 14, '#7a512b');
      px(ctx, 7 + lean, -19 + bob + pose.armSwing, 1, 10, '#e6dcc8');
    }
  } else {
    // Front ('down') or Back ('up') view — compact hunched Goblin silhouette
    px(ctx, -5, -16 + bob, 10, 9, '#241712');
    px(ctx, -4, -15 + bob, 8, 7, cloth);
    // Subtle shoulder/arm swing along sides
    px(ctx, -6, -14 + bob + shoulderDrop, 2, 6, skin);
    px(ctx, 4, -14 + bob + shoulderLift, 2, 6, skin);
    // Head + pointed ears (synced 1px dip on stride, zero idle jitter)
    px(ctx, -6, -26 + bob, 12, 10, '#241712');
    px(ctx, -5, -25 + bob, 10, 8, pose.facingUp ? skinDk : skin);
    px(ctx, -9, -23 + bob + earTwitch, 4, 3, skin);
    px(ctx, 5, -23 + bob + (pose.moving && pose.armSwing !== 0 ? 1 - earTwitch : 0), 4, 3, skin);

    if (pose.facingUp) {
      // Back strap / trader pack on back
      if (role === 'trader') {
        px(ctx, -4, -17 + bob, 8, 9, '#a66b38');
        px(ctx, -2, -15 + bob, 4, 4, '#e8c458');
      } else {
        px(ctx, -3, -14 + bob, 6, 6, '#3a2417');
      }
      if (role === 'hunter') {
        px(ctx, -1, -20 + bob, 2, 11, '#7a512b');
        px(ctx, 1, -21 + bob, 2, 4, '#e6dcc8');
      }
    } else {
      // Glowing eyes (front only)
      px(ctx, -3, -22 + bob, 2, 2, eyeCol);
      px(ctx, 2, -22 + bob, 2, 2, eyeCol);
    }

    if (role === 'chief') {
      px(ctx, -6, -29 + bob, 12, 3, '#e0a938');
      px(ctx, -7, -31 + bob, 2, 4, '#f2e8cf');
      px(ctx, 5, -31 + bob, 2, 4, '#f2e8cf');
      px(ctx, 6, -23 + bob - pose.armSwing, 2, 21, '#694326');
      px(ctx, 5, -26 + bob - pose.armSwing, 4, 4, '#e0a938');
    } else if (role === 'warrior' || role === 'guard') {
      px(ctx, -5, -28 + bob, 10, 3, role === 'guard' ? '#8c969e' : '#6e767d');
      px(ctx, 6, -21 + bob - pose.armSwing, 2, 17, '#5c3b22');
      px(ctx, 5, -24 + bob - pose.armSwing, 4, 4, '#9aa5ad');
    } else if (role === 'builder') {
      px(ctx, 6, -17 + bob - pose.armSwing, 2, 10, '#613f24');
      px(ctx, 4, -19 + bob - pose.armSwing, 6, 4, '#8c969e');
    } else if (role === 'hunter') {
      px(ctx, 6, -21 + bob - pose.armSwing, 2, 14, '#7a512b');
      px(ctx, 8, -19 + bob - pose.armSwing, 1, 10, '#e6dcc8');
    } else if (role === 'trader' && !pose.facingUp) {
      px(ctx, -7, -18 + bob, 4, 8, '#a66b38');
      px(ctx, -6, -16 + bob, 2, 4, '#e8c458');
    }
  }

  ctx.restore();
}

function drawStructure(
  ctx: CanvasRenderingContext2D,
  st: GoblinStructure,
  cx: number,
  cy: number,
  tribe: GoblinTribe,
  animTime: number,
  isNight: boolean,
  hasCaptive: boolean
): void {
  const x = Math.round(cx + st.dx);
  const y = Math.round(cy + st.dy);
  const isFort = tribe.kind === 'mountain_fortress';
  const isRaider = tribe.kind === 'raider_outpost';
  const isSwamp = tribe.kind === 'swamp_village';
  const isCave = tribe.kind === 'cave_settlement';

  const wallCol = isFort
    ? '#6c727a'
    : isCave
      ? '#5b5663'
      : isSwamp
        ? '#586942'
        : isRaider
          ? '#754132'
          : '#6f5236';
  const roofCol = isFort
    ? '#42474f'
    : isRaider
      ? '#8c2d23'
      : isSwamp
        ? '#395232'
        : isCave
          ? '#40384a'
          : '#523822';
  const roofTrim = isFort ? '#9aa5ad' : isRaider ? '#d99a4a' : '#8a643d';

  switch (st.kind) {
    case 'fence': {
      px(ctx, x - 14, y - 16, 28, 16, '#26170f');
      for (let ox = -12; ox <= 8; ox += 6) {
        px(ctx, x + ox, y - 18, 5, 18, isFort ? '#5f656d' : '#6e472b');
        px(ctx, x + ox + 1, y - 21, 3, 3, '#c7b8a1');
      }
      px(ctx, x - 14, y - 11, 28, 3, isFort ? '#3f454d' : '#4a2e1a');
      break;
    }
    case 'gate': {
      // Wide open timber archway with lanterns
      px(ctx, x - 44, y - 34, 10, 36, '#2b1a10');
      px(ctx, x - 42, y - 32, 6, 32, isFort ? '#5f656d' : '#734d2e');
      px(ctx, x + 34, y - 34, 10, 36, '#2b1a10');
      px(ctx, x + 36, y - 32, 6, 32, isFort ? '#5f656d' : '#734d2e');
      px(ctx, x - 44, y - 36, 88, 7, '#3b2416');
      px(ctx, x - 40, y - 34, 80, 3, roofTrim);
      // Gate torches
      const tf = Math.sin(animTime * 11) * 1.5;
      px(ctx, x - 39, y - 42 - tf * 0.4, 4, 6 + tf * 0.4, '#ff7d26');
      px(ctx, x + 37, y - 42 - tf * 0.4, 4, 6 + tf * 0.4, '#ff7d26');
      px(ctx, x - 38, y - 40, 2, 3, '#ffe066');
      px(ctx, x + 38, y - 40, 2, 3, '#ffe066');
      break;
    }
    case 'chief_house': {
      // Grand Chief Hall with banners, horns, warm doorway
      px(ctx, x - 40, y - 2, 80, 14, 'rgba(10, 14, 10, 0.36)');
      px(ctx, x - 36, y - 34, 72, 36, '#1f140f');
      px(ctx, x - 33, y - 31, 66, 30, wallCol);
      // Slanted roof + bone horn crest
      px(ctx, x - 42, y - 38, 84, 8, '#26170f');
      px(ctx, x - 38, y - 46, 76, 9, roofCol);
      px(ctx, x - 26, y - 54, 52, 9, roofCol);
      px(ctx, x - 12, y - 59, 24, 6, roofTrim);
      // Twin skull/horn trophies
      px(ctx, x - 28, y - 60, 4, 8, '#efe3cc');
      px(ctx, x + 24, y - 60, 4, 8, '#efe3cc');
      // Red/tribe banners
      px(ctx, x - 25, y - 30, 6, 16, '#9c2c24');
      px(ctx, x + 19, y - 30, 6, 16, '#9c2c24');
      // Doorway
      px(ctx, x - 9, y - 18, 18, 18, '#17100c');
      if (isNight) {
        px(ctx, x - 6, y - 14, 12, 10, 'rgba(255, 168, 56, 0.52)');
        px(ctx, x - 20, y - 20, 7, 6, '#ffd24d');
        px(ctx, x + 13, y - 20, 7, 6, '#ffd24d');
      }
      break;
    }
    case 'goblin_hut': {
      px(ctx, x - 24, y - 2, 48, 10, 'rgba(10, 14, 10, 0.34)');
      px(ctx, x - 21, y - 26, 42, 26, '#21150e');
      px(ctx, x - 19, y - 24, 38, 22, wallCol);
      px(ctx, x - 25, y - 29, 50, 7, '#2e1d13');
      px(ctx, x - 19, y - 36, 38, 8, roofCol);
      px(ctx, x - 10, y - 41, 20, 5, roofTrim);
      // Doorway + window
      px(ctx, x - 6, y - 14, 12, 14, '#140d09');
      px(ctx, x + 9, y - 19, 6, 6, isNight ? '#ffbd4a' : '#2e241f');
      break;
    }
    case 'watchtower': {
      px(ctx, x - 18, y - 2, 36, 10, 'rgba(10, 14, 10, 0.36)');
      // Tall stilts / masonry legs
      px(ctx, x - 14, y - 46, 5, 48, '#362114');
      px(ctx, x + 9, y - 46, 5, 48, '#362114');
      px(ctx, x - 12, y - 26, 24, 4, '#593a24');
      // Platform
      px(ctx, x - 18, y - 48, 36, 10, '#241710');
      px(ctx, x - 16, y - 46, 32, 7, wallCol);
      // Roof
      px(ctx, x - 20, y - 62, 40, 6, roofCol);
      px(ctx, x - 12, y - 67, 24, 5, roofTrim);
      // Brazier beacon
      const bf = Math.sin(animTime * 10 + x) * 1.5;
      px(ctx, x - 3, y - 55 - bf * 0.4, 6, 7 + bf * 0.4, '#ff7324');
      px(ctx, x - 2, y - 53, 4, 4, '#ffe570');
      break;
    }
    case 'bonfire': {
      px(ctx, x - 16, y - 5, 32, 12, 'rgba(10, 12, 10, 0.35)');
      px(ctx, x - 13, y - 6, 26, 10, '#3b332f');
      px(ctx, x - 10, y - 4, 20, 4, '#52341f');
      const flick = Math.sin(animTime * 9) * 2.6;
      px(ctx, x - 9, y - 16 - flick * 0.5, 18, 13 + flick * 0.5, '#e85d24');
      px(ctx, x - 6, y - 13 - flick * 0.3, 12, 9 + flick * 0.3, '#ffad33');
      px(ctx, x - 3, y - 10, 6, 5, '#fff3a1');
      break;
    }
    case 'totem': {
      px(ctx, x - 6, y - 2, 12, 6, 'rgba(10, 14, 10, 0.32)');
      px(ctx, x - 5, y - 44, 10, 44, '#4f3522');
      px(ctx, x - 7, y - 36, 14, 8, '#cfc1a9');
      px(ctx, x - 4, y - 33, 2, 2, '#ff4d42');
      px(ctx, x + 2, y - 33, 2, 2, '#ff4d42');
      px(ctx, x - 10, y - 24, 20, 4, '#704d2f');
      break;
    }
    case 'food_storage': {
      // Raised storehouse + hanging meat/sacks
      px(ctx, x - 24, y - 2, 48, 9, 'rgba(10, 14, 10, 0.3)');
      px(ctx, x - 21, y - 22, 42, 22, '#2b1d12');
      px(ctx, x - 19, y - 20, 38, 18, '#7a5a38');
      px(ctx, x - 23, y - 26, 46, 6, '#5e4326');
      // Barrels & grain sacks in front
      px(ctx, x - 15, y - 8, 8, 9, '#593b22');
      px(ctx, x - 5, y - 7, 8, 8, '#c7a467');
      px(ctx, x + 7, y - 9, 8, 10, '#593b22');
      break;
    }
    case 'workshop': {
      // Weapon forge + anvil + glowing embers + weapon rack
      px(ctx, x - 25, y - 2, 50, 10, 'rgba(10, 14, 10, 0.32)');
      px(ctx, x - 22, y - 22, 44, 22, '#241b18');
      px(ctx, x - 20, y - 20, 40, 18, '#544e4a');
      px(ctx, x - 24, y - 26, 48, 6, '#363230');
      // Glowing furnace hearth
      const ff = Math.sin(animTime * 12) * 1.5;
      px(ctx, x - 14, y - 13, 12, 10, '#1f1412');
      px(ctx, x - 12, y - 10 - ff * 0.3, 8, 6 + ff * 0.3, '#ff6d24');
      // Anvil + spear rack
      px(ctx, x + 4, y - 9, 10, 6, '#6e767d');
      px(ctx, x + 6, y - 4, 6, 4, '#43484d');
      px(ctx, x + 16, y - 20, 2, 18, '#5c3b22');
      px(ctx, x + 15, y - 23, 4, 4, '#aeb8c2');
      break;
    }
    case 'training_ground': {
      // Dirt sparring circle + wooden practice dummies
      px(ctx, x - 28, y - 14, 56, 28, 'rgba(125, 92, 56, 0.38)');
      px(ctx, x - 22, y - 10, 44, 20, 'rgba(166, 128, 82, 0.35)');
      for (const ox of [-14, 14]) {
        px(ctx, x + ox - 2, y - 20, 4, 20, '#593b22');
        px(ctx, x + ox - 7, y - 14, 14, 3, '#7d5634');
        px(ctx, x + ox - 4, y - 24, 8, 6, '#c7a467');
      }
      break;
    }
    case 'animal_pen': {
      // Fenced enclosure with 2 living domesticated boars
      px(ctx, x - 24, y - 14, 48, 28, 'rgba(92, 70, 42, 0.45)');
      px(ctx, x - 25, y - 15, 50, 3, '#6e4a2b');
      px(ctx, x - 25, y + 12, 50, 3, '#6e4a2b');
      px(ctx, x - 25, y - 15, 3, 30, '#6e4a2b');
      px(ctx, x + 22, y - 15, 3, 30, '#6e4a2b');
      // Animated boars inside pen
      const b1x = x - 8 + Math.sin(animTime * 1.1) * 5;
      const b2x = x + 8 + Math.cos(animTime * 0.9) * 5;
      px(ctx, b1x - 5, y - 6, 10, 6, '#6e4835');
      px(ctx, b1x + 4, y - 4, 2, 2, '#f2ead3');
      px(ctx, b2x - 5, y + 2, 10, 6, '#5c3c2c');
      px(ctx, b2x - 6, y + 4, 2, 2, '#f2ead3');
      break;
    }
    case 'market': {
      // Awning stall + crates + goods
      px(ctx, x - 20, y - 2, 40, 8, 'rgba(10, 14, 10, 0.3)');
      px(ctx, x - 18, y - 14, 36, 12, '#694426');
      px(ctx, x - 16, y - 26, 3, 14, '#4a2e1a');
      px(ctx, x + 13, y - 26, 3, 14, '#4a2e1a');
      // Striped canopy
      px(ctx, x - 20, y - 30, 40, 8, '#c74c3c');
      px(ctx, x - 12, y - 30, 8, 8, '#e8d5a8');
      px(ctx, x + 4, y - 30, 8, 8, '#e8d5a8');
      // Goods
      px(ctx, x - 12, y - 17, 6, 4, '#f0b848');
      px(ctx, x - 2, y - 17, 6, 4, '#7ac756');
      px(ctx, x + 8, y - 17, 5, 4, '#9aa5ad');
      break;
    }
    case 'mine_area': {
      // Dark pit entrance, ore cart, timber pile & iron stones
      px(ctx, x - 16, y - 10, 32, 18, '#292626');
      px(ctx, x - 12, y - 7, 24, 12, '#141214');
      px(ctx, x - 18, y - 12, 4, 14, '#593b22');
      px(ctx, x + 14, y - 12, 4, 14, '#593b22');
      px(ctx, x - 18, y - 14, 36, 4, '#6e4a2b');
      // Ore cart
      px(ctx, x - 6, y + 6, 14, 8, '#4a4e54');
      px(ctx, x - 4, y + 4, 10, 4, '#8ecae6');
      break;
    }
    case 'cage': {
      px(ctx, x - 15, y - 4, 30, 8, 'rgba(10, 14, 10, 0.35)');
      px(ctx, x - 14, y - 26, 28, 24, hasCaptive ? '#291e1a' : 'rgba(40,30,24,0.65)');
      if (hasCaptive) {
        px(ctx, x - 4, y - 18, 8, 12, '#c77d63');
        px(ctx, x - 3, y - 23, 6, 5, '#f2c39c');
        const pulseY = Math.sin(animTime * 6) * 2;
        px(ctx, x - 2, y - 42 + pulseY, 4, 9, '#ffdf4a');
        px(ctx, x - 2, y - 31 + pulseY, 4, 3, '#ffdf4a');
      }
      for (let bx = -12; bx <= 12; bx += 6) {
        px(ctx, x + bx - 1, y - 26, 2, 24, '#7d6b58');
      }
      px(ctx, x - 14, y - 26, 28, 3, '#523822');
      px(ctx, x - 14, y - 3, 28, 3, '#523822');
      break;
    }
  }
}

export function drawGoblinSettlementProps(
  ctx: CanvasRenderingContext2D,
  tribe: GoblinTribe,
  animTime: number,
  isNight: boolean,
  hasCaptive: boolean
): void {
  const cx = (tribe.mapTx + 0.5) * TILE_SIZE;
  const cy = (tribe.mapTy + 0.5) * TILE_SIZE;
  const layout = getCachedGoblinLayout(tribe);
  const list = layout.structures;

  // Draw all structures sorted top-to-bottom by dy for crisp pseudo-3D depth
  // (Ground flat features first: training_ground, animal_pen)
  for (let i = 0; i < list.length; i++) {
    const st = list[i];
    if (st.kind === 'training_ground' || st.kind === 'animal_pen' || st.kind === 'mine_area') {
      drawStructure(ctx, st, cx, cy, tribe, animTime, isNight, hasCaptive);
    }
  }
  for (let i = 0; i < list.length; i++) {
    const st = list[i];
    if (st.kind !== 'training_ground' && st.kind !== 'animal_pen' && st.kind !== 'mine_area') {
      drawStructure(ctx, st, cx, cy, tribe, animTime, isNight, hasCaptive);
    }
  }

  // Settlement Banner Label above Chief Hall
  ctx.font = 'bold 8px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  const col =
    tribe.disposition === 'friendly'
      ? '#a8ff9e'
      : tribe.disposition === 'aggressive'
        ? '#ff9d94'
        : '#ffe680';
  const labelY = cy + layout.stations.chief.dy - 98;
  ctx.fillStyle = '#1b110a';
  ctx.fillText(tribe.name, cx + 1, labelY + 1);
  ctx.fillStyle = col;
  ctx.fillText(tribe.name, cx, labelY);
}

export function drawDragonSprite(
  ctx: CanvasRenderingContext2D,
  dragon: DragonEntity,
  cx: number,
  footY: number,
  animTime: number,
  roundPos = false
): void {
  if (dragon.state === 'dead') return;
  const x = roundPos ? Math.round(cx) : cx;
  const y = roundPos ? Math.round(footY) : footY;
  const s = dragon.size;
  const alt = dragon.altitude;
  const flap = dragon.state === 'resting' ? Math.sin(animTime * 2) * 3 : Math.sin(dragon.wingPhase) * 18;
  const tailSway = Math.sin(animTime * 4.5 + dragon.generation) * 6;

  // Nest + glowing dragon egg when near nest
  const nestX = (dragon.nestTx + 0.5) * TILE_SIZE;
  const nestY = (dragon.nestTy + 0.5) * TILE_SIZE;
  if (Math.hypot(nestX - x, nestY - y) < 420) {
    px(ctx, nestX - 28, nestY - 12, 56, 22, 'rgba(30, 18, 12, 0.55)');
    px(ctx, nestX - 24, nestY - 10, 48, 16, '#594233');
    px(ctx, nestX - 18, nestY - 6, 36, 10, '#36271d');
    if (dragon.hasEgg) {
      px(ctx, nestX - 6, nestY - 16, 12, 14, dragon.accentColor);
      px(ctx, nestX - 4, nestY - 14, 8, 10, dragon.color);
      px(ctx, nestX - 2, nestY - 12, 3, 4, '#ffffff');
    }
  }

  ctx.save();
  ctx.fillStyle = `rgba(8, 6, 12, ${Math.max(0.18, 0.42 - alt * 0.006)})`;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 36 * s + alt * 0.45, 13 * s + alt * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const wingLift = dragon.state === 'resting' ? Math.sin(animTime * 2) * 0.4 : -Math.cos(dragon.wingPhase) * 3.8;
  const bodyPitch = dragon.state === 'resting' ? Math.sin(animTime * 1.4) * 0.018 : Math.sin(dragon.wingPhase - 0.5) * 0.055;
  ctx.save();
  ctx.translate(x, y - alt + wingLift);
  ctx.scale(dragon.facingLeft ? -s : s, s);
  ctx.rotate(bodyPitch);

  const bodyCol = dragon.color;
  const accCol = dragon.accentColor;
  const darkCol = '#1b1112';

  ctx.fillStyle = darkCol;
  ctx.beginPath();
  ctx.moveTo(-6, -24);
  ctx.lineTo(-42, -52 - flap);
  ctx.lineTo(-54, -24 - flap * 0.6);
  ctx.lineTo(-18, -14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = accCol;
  ctx.beginPath();
  ctx.moveTo(-8, -22);
  ctx.lineTo(-37, -45 - flap);
  ctx.lineTo(-46, -24 - flap * 0.6);
  ctx.lineTo(-18, -16);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = bodyCol;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-18, -14);
  ctx.quadraticCurveTo(-38, -8 + tailSway, -54, -18 + tailSway * 1.4);
  ctx.stroke();
  px(ctx, -56, -21 + tailSway * 1.4, 7, 6, accCol);

  px(ctx, -20, -28, 38, 22, darkCol);
  px(ctx, -18, -26, 34, 18, bodyCol);
  px(ctx, -12, -13, 24, 6, accCol);

  const headBob = Math.sin(animTime * (dragon.state === 'resting' ? 1.8 : 4.2) + dragon.generation) * 1.6;
  const legTuck = alt >= 12 ? 0 : Math.sin(animTime * 4) * 1.2;
  if (alt < 12) {
    px(ctx, -14 + legTuck * 0.6, -8, 8, 12, darkCol);
    px(ctx, 8 - legTuck * 0.6, -8, 8, 12, darkCol);
    px(ctx, -13 + legTuck * 0.6, 2, 7, 3, accCol);
    px(ctx, 9 - legTuck * 0.6, 2, 7, 3, accCol);
  }

  ctx.fillStyle = bodyCol;
  ctx.beginPath();
  ctx.moveTo(4, -26);
  ctx.lineTo(-16, -62 - flap * 1.1);
  ctx.lineTo(-34, -36 - flap * 0.7);
  ctx.lineTo(-6, -18);
  ctx.closePath();
  ctx.fill();

  px(ctx, 14, -38 + headBob * 0.6, 14, 18, bodyCol);
  px(ctx, 18, -46 + headBob, 22, 16, darkCol);
  px(ctx, 20, -44 + headBob, 18, 12, bodyCol);
  px(ctx, 18, -54 + headBob, 4, 10, accCol);
  px(ctx, 12, -51 + headBob, 5, 7, accCol);
  px(ctx, 30, -41 + headBob, 4, 3, '#fff6a6');
  px(ctx, 32, -40 + headBob, 2, 2, '#ff3b30');
  px(ctx, 28, -34 + headBob, 12, 4, accCol);

  const isBreathing =
    dragon.activeAbility === 'fire_breath' ||
    dragon.activeAbility === 'ice_breath' ||
    (dragon.activeAbility === 'wing_gust' && (dragon.kind === 'forest' || dragon.kind === 'shadow')) ||
    (dragon.activeAbility === 'ground_slam' && dragon.kind === 'mountain') ||
    (dragon.activeAbility === 'aerial_attack' && (dragon.kind === 'ancient' || dragon.kind === 'shadow' || dragon.kind === 'ice' || dragon.kind === 'fire'));

  if (isBreathing) {
    const kind = dragon.kind;
    const pulse = 0.78 + Math.sin(animTime * 28) * 0.2;
    const wave = Math.sin(animTime * 22) * 5;
    const wave2 = Math.cos(animTime * 19) * 4;
    const reach = kind === 'ancient' ? 128 : kind === 'fire' || kind === 'ice' ? 118 : 108;

    let outerCol = 'rgba(220, 48, 24, 0.52)';
    let midCol = '#ff6b1c';
    let coreCol = '#fff078';
    let sparkCol = '#ffdf6b';
    let smokeCol = 'rgba(46, 36, 34, 0.42)';

    if (kind === 'ice') {
      outerCol = 'rgba(56, 189, 248, 0.45)';
      midCol = '#7ce8ff';
      coreCol = '#f0fbff';
      sparkCol = '#e0f7ff';
      smokeCol = 'rgba(186, 230, 253, 0.4)';
    } else if (kind === 'ancient') {
      // Intense blue-cyan arcane dragonfire (api biru)
      outerCol = 'rgba(37, 99, 235, 0.52)';
      midCol = '#38bdf8';
      coreCol = '#f8fdff';
      sparkCol = '#fde047';
      smokeCol = 'rgba(30, 58, 138, 0.36)';
    } else if (kind === 'shadow') {
      outerCol = 'rgba(88, 28, 135, 0.58)';
      midCol = '#a855f7';
      coreCol = '#f3e8ff';
      sparkCol = '#e879f9';
      smokeCol = 'rgba(24, 12, 38, 0.52)';
    } else if (kind === 'forest') {
      outerCol = 'rgba(22, 101, 52, 0.52)';
      midCol = '#34d399';
      coreCol = '#d9f99d';
      sparkCol = '#a3e635';
      smokeCol = 'rgba(20, 83, 45, 0.38)';
    } else if (kind === 'mountain') {
      outerCol = 'rgba(154, 52, 18, 0.55)';
      midCol = '#f97316';
      coreCol = '#fef08a';
      sparkCol = '#fb923c';
      smokeCol = 'rgba(68, 64, 60, 0.52)';
    }

    ctx.save();
    // Muzzle flash glow
    ctx.globalAlpha = 0.72 * pulse;
    ctx.fillStyle = coreCol;
    ctx.beginPath();
    ctx.arc(38, -34, 8 + Math.sin(animTime * 34) * 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Outer billowing plume / mist cone
    ctx.globalAlpha = 0.7 * pulse;
    ctx.fillStyle = outerCol;
    ctx.beginPath();
    ctx.moveTo(38, -34);
    ctx.quadraticCurveTo(38 + reach * 0.45, -52 + wave, 38 + reach, -62 + wave2);
    ctx.lineTo(38 + reach + 8, -30 + wave * 0.4);
    ctx.lineTo(38 + reach, -2 + wave2);
    ctx.quadraticCurveTo(38 + reach * 0.45, -16 - wave, 38, -32);
    ctx.closePath();
    ctx.fill();

    // Mid-layer roaring stream
    ctx.globalAlpha = 0.88 * pulse;
    ctx.fillStyle = midCol;
    ctx.beginPath();
    ctx.moveTo(38, -34);
    ctx.quadraticCurveTo(38 + reach * 0.4, -46 - wave * 0.6, 38 + reach * 0.86, -48 + wave * 0.5);
    ctx.lineTo(38 + reach * 0.9, -20 + wave2 * 0.5);
    ctx.quadraticCurveTo(38 + reach * 0.4, -22 + wave * 0.6, 38, -32);
    ctx.closePath();
    ctx.fill();

    // White-hot inner core beam
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = coreCol;
    ctx.beginPath();
    ctx.moveTo(39, -34);
    ctx.lineTo(38 + reach * 0.62, -40 + wave * 0.25);
    ctx.lineTo(38 + reach * 0.62, -28 + wave * 0.25);
    ctx.closePath();
    ctx.fill();

    // Animated elemental particles inside cone (shards / flames / spores / magma rocks)
    for (let k = 0; k < 10; k++) {
      const t = ((animTime * (kind === 'ice' ? 4.2 : 3.4) + k * 0.13) % 1);
      const pxK = 40 + t * (reach + 10);
      const spread = (k % 2 === 0 ? 1 : -1) * (6 + t * 24) * Math.sin(k * 2.1 + animTime * 11);
      const pyK = -34 + spread;
      if (kind === 'ice') {
        // Sharp ice crystal diamonds
        ctx.fillStyle = k % 3 === 0 ? '#ffffff' : sparkCol;
        ctx.globalAlpha = (1 - t * 0.65) * 0.92;
        ctx.beginPath();
        ctx.moveTo(pxK, pyK - 3);
        ctx.lineTo(pxK + 5, pyK);
        ctx.lineTo(pxK, pyK + 3);
        ctx.lineTo(pxK - 3, pyK);
        ctx.closePath();
        ctx.fill();
      } else if (kind === 'mountain') {
        // Magma rock chunks + glowing core
        ctx.fillStyle = k % 2 === 0 ? '#44403c' : sparkCol;
        ctx.globalAlpha = (1 - t * 0.5) * 0.95;
        ctx.fillRect(Math.floor(pxK), Math.floor(pyK - 2), k % 2 === 0 ? 5 : 3, k % 2 === 0 ? 5 : 3);
      } else if (kind === 'forest') {
        // Bubbling emerald venom spores
        ctx.fillStyle = k % 2 === 0 ? sparkCol : midCol;
        ctx.globalAlpha = (1 - t * 0.55) * 0.85;
        ctx.beginPath();
        ctx.arc(pxK, pyK, 2 + (1 - t) * 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Flame licks / blue arcane sparks / shadow wisps
        ctx.fillStyle = k % 3 === 0 ? coreCol : sparkCol;
        ctx.globalAlpha = (1 - t * 0.6) * 0.9;
        ctx.fillRect(Math.floor(pxK), Math.floor(pyK - 2), 4 + (k % 3), 3 + (k % 2));
      }
      // Trailing billowing smoke puffs near outer cone edge
      if (k % 3 === 1 && t > 0.35) {
        ctx.fillStyle = smokeCol;
        ctx.globalAlpha = (1 - t) * 0.55;
        ctx.beginPath();
        ctx.arc(pxK + 4, pyK - 6 * t, 4 + t * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  } else if (dragon.activeAbility === 'ground_slam' || dragon.activeAbility === 'wing_gust') {
    const ringCol =
      dragon.kind === 'ice'
        ? '#a5f3fc'
        : dragon.kind === 'shadow'
          ? '#d8b4fe'
          : dragon.kind === 'ancient'
            ? '#60a5fa'
            : dragon.kind === 'forest'
              ? '#6ee7b7'
              : '#ffb74d';
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -6, 48 + Math.sin(animTime * 18) * 14, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();

  const barY = y - alt - 68 * s;
  ctx.font = 'bold 8px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#140808';
  ctx.fillText(dragon.name, x + 1, barY - 6);
  ctx.fillStyle = dragon.accentColor;
  ctx.fillText(dragon.name, x, barY - 7);
  const bw = 54;
  ctx.fillStyle = '#1f0d0d';
  ctx.fillRect(x - bw / 2, barY - 2, bw, 5);
  ctx.fillStyle =
    dragon.kind === 'ice'
      ? '#5ce1e6'
      : dragon.kind === 'ancient'
        ? '#38bdf8'
        : dragon.kind === 'shadow'
          ? '#c77dff'
          : dragon.kind === 'forest'
            ? '#34d399'
            : dragon.kind === 'mountain'
              ? '#f59e0b'
              : '#e84838';
  ctx.fillRect(x - bw / 2 + 1, barY - 1, Math.max(0, (bw - 2) * (dragon.hp / dragon.maxHp)), 3);
}
