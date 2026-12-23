import { useEffect, useRef, useState } from 'react';
import { Anchor, ArrowDownToLine, Backpack, Check, Ghost, Hand, Sword, Wind, X, Zap } from 'lucide-react';
import type { HudPreset } from '../hooks/useHudSettings';

interface TouchControlsProps {
  onVectorChange: (x: number, y: number) => void;
  onInteract: () => void;
  onAttack: () => void;
  onCancel?: () => void;
  onDodge: () => void;
  onSprintChange: (active: boolean) => void;
  onOpenInventory: () => void;
  onOpenMagic?: () => void;
  ghostCount?: number;
  maxGhosts?: number;
  onDive?: () => void;
  onToggleBoat?: () => void;
  inWater?: boolean;
  inDeepWater?: boolean;
  isDiving?: boolean;
  hasBoat?: boolean;
  inBoat?: boolean;
  actionLabel: string | null;
  shortActionLabel?: string | null;
  attackTargetLabel?: string | null;
  canAttack?: boolean;
  attackReady?: boolean;
  canInteract?: boolean;
  hasSelection?: boolean;
  isBuildPreview?: boolean;
  selectionValid?: boolean;
  dodgeReady: boolean;
  preset?: HudPreset;
  uiScale?: number;
  hasDemonGodContract?: boolean;
  onCastMagicBolt?: () => void;
  onShootVillager?: () => void;
  contractSkillCooldown?: boolean;
  inBarn?: boolean;
}

export function TouchControls({
  onVectorChange,
  onInteract,
  onAttack,
  onCancel,
  onDodge,
  onSprintChange,
  onOpenInventory,
  onOpenMagic,
  ghostCount = 0,
  maxGhosts = 2,
  onDive,
  onToggleBoat,
  inWater = false,
  inDeepWater = false,
  isDiving = false,
  hasBoat = false,
  inBoat = false,
  actionLabel,
  shortActionLabel = null,
  attackTargetLabel = null,
  canAttack = false,
  attackReady = true,
  canInteract = true,
  hasSelection = false,
  isBuildPreview = false,
  selectionValid = true,
  dodgeReady,
  preset = 'standard',
  uiScale = 1,
  hasDemonGodContract = false,
  onCastMagicBolt,
  onShootVillager,
  contractSkillCooldown = false,
  inBarn = false,
}: TouchControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const windPointerIdRef = useRef<number | null>(null);
  const sprintPointerIdRef = useRef<number | null>(null);
  const stickActiveRef = useRef(false);
  const [sprinting, setSprinting] = useState(false);

  useEffect(() => {
    const clearHeldControls = () => {
      pointerIdRef.current = null;
      windPointerIdRef.current = null;
      sprintPointerIdRef.current = null;
      stickActiveRef.current = false;
      if (knobRef.current) {
        knobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
      }
      setSprinting(false);
      onSprintChange(false);
      onVectorChange(0, 0);
    };
    window.addEventListener('blur', clearHeldControls);
    return () => {
      window.removeEventListener('blur', clearHeldControls);
      clearHeldControls();
    };
    // Intentionally run once on mount/unmount so parent callback identity changes never cancel active touch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stickSize = preset === 'large' ? 116 : preset === 'compact' ? 88 : 100;
  const knobSize = preset === 'large' ? 48 : preset === 'compact' ? 38 : 42;
  const stickRadius = (stickSize - knobSize) / 2 + 8;

  const skillBtnCls =
    preset === 'large'
      ? 'h-12 w-12'
      : preset === 'compact'
        ? 'h-9 w-9'
        : 'h-10.5 w-10.5';

  const skillIconCls =
    preset === 'large' ? 'h-5 w-5' : preset === 'compact' ? 'h-4 w-4' : 'h-4.5 w-4.5';

  const atkBtnCls =
    preset === 'large'
      ? 'h-17 w-17'
      : preset === 'compact'
        ? 'h-13.5 w-13.5'
        : 'h-15 w-15';

  const useBtnCls =
    preset === 'large'
      ? 'h-15.5 min-w-19 px-4'
      : preset === 'compact'
        ? 'h-12.5 min-w-15 px-3'
        : 'h-14 min-w-17 px-3.5';

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    // Normalize by rendered scale so stick tracks finger accurately at any UI scale
    let dx = (clientX - cx) / uiScale;
    let dy = (clientY - cy) / uiScale;
    const dist = Math.hypot(dx, dy);
    if (dist > stickRadius) {
      dx = (dx / dist) * stickRadius;
      dy = (dy / dist) * stickRadius;
    }
    const nx = dx / stickRadius;
    const ny = dy / stickRadius;
    const mag = Math.hypot(nx, ny);
    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    }
    // Hysteresis deadzone prevents moving/idle flicker when thumb hovers near center
    const DEADZONE_ON = 0.14;
    const DEADZONE_OFF = 0.07;
    if (!stickActiveRef.current) {
      if (mag >= DEADZONE_ON) stickActiveRef.current = true;
    } else if (mag <= DEADZONE_OFF) {
      stickActiveRef.current = false;
    }
    if (!stickActiveRef.current) {
      onVectorChange(0, 0);
    } else {
      const remapped = Math.min(1, (mag - DEADZONE_OFF) / (1 - DEADZONE_OFF));
      const scaleOut = remapped / mag;
      onVectorChange(nx * scaleOut, ny * scaleOut);
    }
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    stickActiveRef.current = false;
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
    onVectorChange(0, 0);
  };

  const canConfirm = isBuildPreview ? selectionValid : canInteract;

  return (
    <>
      {/* Left-Bottom Analog Joystick — strictly clear of hotbar */}
      <div
        className={`${inBarn ? 'hud-controls-bottom-barn' : 'hud-controls-bottom-mobile'} hud-safe-left pointer-events-none fixed z-20 origin-bottom-left`}
        style={{ transform: `scale(${uiScale})` }}
      >
        <div
          ref={baseRef}
          style={{ width: stickSize, height: stickSize }}
          className="pointer-events-auto relative flex touch-none items-center justify-center rounded-full border border-[#f4d3a1]/35 bg-[#1e140d]/52 backdrop-blur-xs"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (pointerIdRef.current !== null && pointerIdRef.current !== e.pointerId) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            pointerIdRef.current = e.pointerId;
            updateStick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            e.stopPropagation();
            if (pointerIdRef.current !== e.pointerId) return;
            updateStick(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            if (pointerIdRef.current === e.pointerId) resetStick();
          }}
          onPointerCancel={(e) => {
            e.stopPropagation();
            if (pointerIdRef.current === e.pointerId) resetStick();
          }}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          onTouchEnd={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          aria-label="Movement joystick"
        >
          <span className="absolute top-1.5 h-1 w-1 rounded-full bg-[#f4d3a1]/45" />
          <span className="absolute bottom-1.5 h-1 w-1 rounded-full bg-[#f4d3a1]/45" />
          <span className="absolute left-1.5 h-1 w-1 rounded-full bg-[#f4d3a1]/45" />
          <span className="absolute right-1.5 h-1 w-1 rounded-full bg-[#f4d3a1]/45" />
          <div
            ref={knobRef}
            style={{
              width: knobSize,
              height: knobSize,
              transform: 'translate3d(0px, 0px, 0)',
              willChange: 'transform',
            }}
            className="rounded-full border border-[#2b1a0f] bg-gradient-to-b from-[#d8b07b]/95 to-[#8f6234]/95 shadow-lg"
          />
        </div>
      </div>

      {/* Right-Bottom Action Cluster — clean non-overlapping arc */}
      <div
        className={`${inBarn ? 'hud-controls-bottom-barn' : 'hud-controls-bottom-mobile'} hud-safe-right pointer-events-none fixed z-20 flex origin-bottom-right flex-col items-end ${inBarn ? 'gap-1.5' : 'gap-2'}`}
        style={{ transform: `scale(${uiScale})` }}
      >
        {/* Contextual Water / Cancel Row (strictly isolated from canvas clicks & separated hit-box) */}
        {(inDeepWater || (hasBoat && inWater) || (hasSelection && onCancel)) && (
          <div
            className="pointer-events-auto mb-1 flex items-center gap-2"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            {hasSelection && onCancel && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onCancel();
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onTouchStart={(e) => e.stopPropagation()}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onMouseDown={(e) => e.stopPropagation()}
                className="flex min-h-9.5 items-center gap-1.5 rounded-lg border border-[#ff9d9d]/75 bg-[#7a201c]/95 px-3.5 text-[11px] font-bold text-white shadow-lg active:scale-95"
                aria-label="Cancel selection"
              >
                <X className="h-4 w-4 shrink-0" />
                <span>Batal</span>
              </button>
            )}
            {hasBoat && inWater && onToggleBoat && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onToggleBoat();
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                className={`flex h-9 items-center gap-1 rounded-lg border px-2.5 font-pixel text-[9px] shadow-md active:scale-95 ${
                  inBoat
                    ? 'border-[#ffe28a] bg-[#8f5b2d]/95 text-[#fff6dc]'
                    : 'border-[#e0c495]/40 bg-[#4b3322]/90 text-[#f4d3a1]'
                }`}
                aria-label="Toggle rowboat"
              >
                <Anchor className="h-3.5 w-3.5" />
                {inBoat ? 'TURUN' : 'PERAHU'}
              </button>
            )}
            {inDeepWater && onDive && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onDive();
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                className={`flex h-9 items-center gap-1 rounded-lg border px-2.5 font-pixel text-[9px] shadow-md active:scale-95 ${
                  isDiving
                    ? 'border-[#a6e3ff] bg-[#1d6fa3]/95 text-white'
                    : 'border-[#8fd6ff]/60 bg-[#2c88c4]/90 text-white'
                }`}
                aria-label={isDiving ? 'Surface' : 'Dive underwater'}
              >
                <ArrowDownToLine className="h-3.5 w-3.5" />
                {isDiving ? 'NAIK' : 'SELAM'}
              </button>
            )}
          </div>
        )}

        {/* Dynamic Demon God Contract Skill Cluster (ONLY visible when hasDemonGodContract === true) */}
        {hasDemonGodContract && (onCastMagicBolt || onShootVillager) && (
          <div
            className="pointer-events-auto mb-0.5 flex flex-wrap items-center justify-end gap-1.5"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            {onCastMagicBolt && (
              <button
                type="button"
                disabled={contractSkillCooldown}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!contractSkillCooldown) onCastMagicBolt();
                }}
                onTouchStart={(e) => e.stopPropagation()}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                className={`flex items-center gap-1 rounded-lg border border-[#93c5fd]/80 bg-[#1e3a8a]/92 px-2 py-1 text-[9.5px] font-bold text-[#eff6ff] shadow-lg transition-transform active:scale-95 ${
                  contractSkillCooldown ? 'opacity-60' : 'hover:bg-[#1d4ed8]'
                }`}
                aria-label="Tembak Sihir"
              >
                <span>✨</span>
                <span className="whitespace-nowrap">Tembak Sihir</span>
              </button>
            )}
            {onShootVillager && (
              <button
                type="button"
                disabled={contractSkillCooldown}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!contractSkillCooldown) onShootVillager();
                }}
                onTouchStart={(e) => e.stopPropagation()}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                className={`flex items-center gap-1 rounded-lg border border-[#fca5a5]/85 bg-[#7f1d1d]/95 px-2 py-1 text-[9.5px] font-bold text-[#fef2f2] shadow-lg transition-transform active:scale-95 ${
                  contractSkillCooldown ? 'opacity-60' : 'hover:bg-[#b91c1c]'
                }`}
                aria-label="Laser Iblis Instan ke Semua NPC & Mob"
                title="Laser instan ke semua NPC (Villager, Penjaga, Bangsawan, Pahlawan, Budak) & mob"
              >
                <span>⚡</span>
                <span className="whitespace-nowrap">Laser Iblis</span>
              </button>
            )}
          </div>
        )}

        {/* Secondary Skill & Utility Arc (strictly isolated from analog joystick & canvas) */}
        <div
          className="pointer-events-auto flex items-center gap-2"
          onPointerDown={(e) => e.stopPropagation()}
          onPointerMove={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
          onPointerCancel={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchEnd={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenInventory();
            }}
            className={`wood-button flex touch-none items-center justify-center rounded-full ${skillBtnCls}`}
            aria-label="Open inventory"
          >
            <Backpack className={skillIconCls} />
          </button>
          {onOpenMagic && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenMagic();
              }}
              className={`relative flex touch-none items-center justify-center rounded-full border border-[#a990f0]/50 bg-[#442e7a]/88 text-[#e4f7ff] shadow-md active:scale-95 ${skillBtnCls}`}
              aria-label="Open Magic Ghost Army"
            >
              <Ghost className={skillIconCls} />
              {ghostCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#3ec7e0] px-1 text-[9px] font-bold text-[#0c212b] tabular-nums">
                  {ghostCount}/{maxGhosts}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (e.pointerId === pointerIdRef.current) return;
              if (windPointerIdRef.current !== null) return;
              windPointerIdRef.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              onDodge();
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              if (windPointerIdRef.current === e.pointerId) windPointerIdRef.current = null;
            }}
            onPointerCancel={(e) => {
              e.stopPropagation();
              if (windPointerIdRef.current === e.pointerId) windPointerIdRef.current = null;
            }}
            onPointerLeave={(e) => {
              if (windPointerIdRef.current === e.pointerId) windPointerIdRef.current = null;
            }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className={`flex touch-none items-center justify-center rounded-full border shadow-md transition-transform active:scale-95 ${skillBtnCls} ${
              dodgeReady
                ? 'border-[#8fd6ff]/60 bg-[#2f6e96]/88 text-white'
                : 'border-[#f4d3a1]/20 bg-[#261c17]/65 text-[#9c8c7f] opacity-60'
            }`}
            aria-label="Dodge roll"
          >
            <Wind className={skillIconCls} />
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (e.pointerId === pointerIdRef.current) return;
              if (sprintPointerIdRef.current !== null) return;
              sprintPointerIdRef.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              setSprinting(true);
              onSprintChange(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              if (sprintPointerIdRef.current === e.pointerId) {
                sprintPointerIdRef.current = null;
                setSprinting(false);
                onSprintChange(false);
              }
            }}
            onPointerLeave={(e) => {
              e.stopPropagation();
              if (sprintPointerIdRef.current === e.pointerId) {
                sprintPointerIdRef.current = null;
                setSprinting(false);
                onSprintChange(false);
              }
            }}
            onPointerCancel={(e) => {
              e.stopPropagation();
              if (sprintPointerIdRef.current === e.pointerId) {
                sprintPointerIdRef.current = null;
                setSprinting(false);
                onSprintChange(false);
              }
            }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className={`flex touch-none items-center justify-center rounded-full border shadow-md transition-transform active:scale-95 ${skillBtnCls} ${
              sprinting
                ? 'border-[#ffe28a] bg-[#c98b2e]/95 text-white'
                : 'border-[#f4d3a1]/35 bg-[#452f20]/86 text-[#f4d3a1]'
            }`}
            aria-label="Hold to run"
          >
            <Zap className={skillIconCls} />
          </button>
        </div>

        {/* Primary Action Row: ATK (above/left) + USE (right thumb corner) */}
        <div
          className={`pointer-events-auto flex items-end ${inBarn ? 'flex-col gap-2 sm:flex-row sm:gap-2.5' : 'gap-3'}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Dedicated ATTACK button — swapped to left side with its target label */}
          <div className="flex flex-col items-center gap-1">
            {attackTargetLabel && (
              <span className="pointer-events-none max-w-28 truncate rounded border border-[#ff8e80]/55 bg-[#36100d]/90 px-1.5 py-0.5 text-[9px] font-semibold leading-none text-[#ffd8d1] shadow-md whitespace-nowrap">
                {attackTargetLabel}
              </span>
            )}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onAttack();
              }}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-full border-2 text-[#fff5e8] shadow-xl transition-transform active:scale-90 ${atkBtnCls} ${
                canAttack
                  ? 'border-[#ffcf70] bg-gradient-to-b from-[#e04838] to-[#9b1f15] ring-2 ring-[#ff786b]/55'
                  : 'border-[#f4b09e]/35 bg-gradient-to-b from-[#b83f33]/92 to-[#7a2019]/92'
              } ${!attackReady ? 'opacity-72' : ''}`}
              aria-label={attackTargetLabel ? `Attack ${attackTargetLabel}` : 'Attack'}
            >
              <Sword className={preset === 'large' ? 'h-6 w-6' : 'h-5 w-5'} />
              <span className="font-pixel text-[7px] leading-none">SERANG</span>
            </button>
          </div>

          {/* Dedicated USE / INTERACT button — swapped to right thumb corner with its action label */}
          <div className="flex flex-col items-center gap-1">
            {canConfirm && (actionLabel || shortActionLabel) && (
              <span className="pointer-events-none max-w-28 truncate rounded border border-[#f4d3a1]/35 bg-[#1f140d]/88 px-1.5 py-0.5 text-[9px] font-semibold leading-none text-[#ffe899] shadow-md whitespace-nowrap">
                {isBuildPreview ? 'Taruh' : shortActionLabel ?? actionLabel}
              </span>
            )}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (canConfirm) onInteract();
              }}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              disabled={!canConfirm}
              className={`flex items-center justify-center gap-1 rounded-full shadow-lg transition-transform active:scale-92 ${useBtnCls} ${
                !canConfirm
                  ? 'cursor-not-allowed border border-[#f4d3a1]/20 bg-[#3a2d25]/68 text-[#bfa99c] opacity-55'
                  : 'leaf-button'
              }`}
              aria-label={actionLabel ?? 'PAKAI'}
            >
              {isBuildPreview ? (
                <Check className="h-4.5 w-4.5 shrink-0" />
              ) : (
                <Hand className="h-4.5 w-4.5 shrink-0" />
              )}
              <span className="font-pixel text-[9px] leading-none whitespace-nowrap">
                {isBuildPreview ? 'TARUH' : 'PAKAI'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
