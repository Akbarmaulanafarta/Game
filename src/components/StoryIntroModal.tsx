import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { StoryChapter, StorySlide } from '../game/storyline';
import endingGuardianImg from '../assets/images/ending_guardian_1798103970993.jpg';
import endingEternityImg from '../assets/images/ending_eternity_1798103970105.jpg';

interface StoryIntroModalProps {
  mode: 'slides' | 'chapter';
  slides?: StorySlide[];
  headerLabel?: string;
  finishLabel?: string;
  chapter?: StoryChapter;
  chapterUnlocked?: boolean;
  chapterDoneCount?: number;
  onClose: () => void;
}

const SCENE_IMAGES: Record<NonNullable<StorySlide['imageKey']>, string> = {
  guardian: endingGuardianImg,
  eternity: endingEternityImg,
};

const MOOD_BG: Record<StorySlide['mood'], string> = {
  dorm: 'from-[#0e1422] via-[#1a2236] to-[#0a0d16]',
  awakening: 'from-[#162b21] via-[#264430] to-[#0f1c14]',
  sigil: 'from-[#1e152c] via-[#342246] to-[#110c19]',
  vow: 'from-[#28190f] via-[#402614] to-[#140c07]',
  revelation: 'from-[#10242e] via-[#1a3a48] to-[#09151c]',
};

const MOOD_SPEAKER_COLOR: Record<StorySlide['mood'], string> = {
  dorm: 'text-[#a8c8ff]',
  awakening: 'text-[#b5ebb0]',
  sigil: 'text-[#e6c4ff]',
  vow: 'text-[#ffd88a]',
  revelation: 'text-[#9ce8ff]',
};

const MOOD_CHORD_HZ: Record<StorySlide['mood'], [number, number, number]> = {
  dorm: [146.83, 220.0, 261.63], // Dm7
  awakening: [174.61, 220.0, 261.63], // Fmaj
  sigil: [164.81, 246.94, 293.66], // Em7
  vow: [196.0, 246.94, 293.66], // Gmaj
  revelation: [130.81, 196.0, 246.94], // Cmaj7
};

interface AtmosphericParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
  tint: 'warm' | 'cool' | 'mist' | 'violet';
}

function createParticles(count: number, mood: StorySlide['mood']): AtmosphericParticle[] {
  const list: AtmosphericParticle[] = [];
  for (let i = 0; i < count; i++) {
    const tint: AtmosphericParticle['tint'] =
      mood === 'dorm'
        ? i % 3 === 0
          ? 'cool'
          : 'warm'
        : mood === 'sigil'
          ? i % 2 === 0
            ? 'warm'
            : 'violet'
          : mood === 'revelation'
            ? i % 3 === 0
              ? 'mist'
              : 'cool'
            : mood === 'awakening'
              ? i % 4 === 0
                ? 'mist'
                : 'warm'
              : 'warm';
    const isMist = tint === 'mist';
    list.push({
      x: Math.random(),
      y: Math.random(),
      vx: isMist ? 0.012 + Math.random() * 0.018 : (Math.random() - 0.5) * 0.016,
      vy: isMist ? (Math.random() - 0.5) * 0.004 : -(0.01 + Math.random() * 0.028),
      r: isMist ? 45 + Math.random() * 65 : 1.1 + Math.random() * 2.6,
      alpha: isMist ? 0.035 + Math.random() * 0.04 : 0.25 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      tint,
    });
  }
  return list;
}

function CinematicCanvasFX({
  mood,
  playing,
  reducedMotion,
}: {
  mood: StorySlide['mood'];
  playing: boolean;
  reducedMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<AtmosphericParticle[]>([]);
  const moodRef = useRef(mood);
  moodRef.current = mood;

  useEffect(() => {
    particlesRef.current = createParticles(reducedMotion ? 10 : 44, mood);
  }, [mood, reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const w = Math.max(1, parent.clientWidth);
      const h = Math.max(1, parent.clientHeight);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      const t = ts * 0.001;
      const curMood = moodRef.current;

      ctx.clearRect(0, 0, w, h);

      // Ambient mood light pulse (e.g., laptop surge in dorm, healing wrist aura in sigil)
      const pulse = 0.5 + 0.5 * Math.sin(t * (curMood === 'dorm' ? 2.4 : 1.3));
      if (curMood === 'dorm') {
        const gx = w * 0.72;
        const gy = h * 0.58;
        const g = ctx.createRadialGradient(gx, gy, 8, gx, gy, Math.max(w, h) * 0.42);
        g.addColorStop(0, `rgba(175, 228, 255, ${0.14 + pulse * 0.1})`);
        g.addColorStop(0.5, `rgba(105, 175, 255, ${0.06 + pulse * 0.05})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      } else if (curMood === 'sigil') {
        const gx = w * 0.47;
        const gy = h * 0.52;
        const g = ctx.createRadialGradient(gx, gy, 6, gx, gy, Math.max(w, h) * 0.34);
        g.addColorStop(0, `rgba(255, 218, 130, ${0.16 + pulse * 0.1})`);
        g.addColorStop(0.55, `rgba(176, 120, 235, ${0.07 + pulse * 0.05})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      } else if (curMood === 'awakening') {
        const g = ctx.createRadialGradient(w * 0.52, h * 0.18, 10, w * 0.52, h * 0.18, Math.max(w, h) * 0.55);
        g.addColorStop(0, `rgba(255, 232, 168, ${0.1 + pulse * 0.06})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      const list = particlesRef.current;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (playing && !reducedMotion) {
          p.x += (p.vx + Math.sin(t * 0.8 + p.phase) * (p.tint === 'mist' ? 0.002 : 0.006)) * dt;
          p.y += p.vy * dt;
          if (p.y < -0.08) {
            p.y = 1.06;
            p.x = Math.random();
          } else if (p.y > 1.08) {
            p.y = -0.04;
          }
          if (p.x > 1.08) p.x = -0.08;
          else if (p.x < -0.08) p.x = 1.08;
        }

        const px = p.x * w;
        const py = p.y * h;
        const twinkle = 0.65 + 0.35 * Math.sin(t * 2.2 + p.phase);
        const alpha = p.alpha * twinkle;

        if (p.tint === 'mist') {
          const mg = ctx.createRadialGradient(px, py, 0, px, py, p.r);
          if (curMood === 'revelation') {
            mg.addColorStop(0, `rgba(145, 232, 240, ${alpha})`);
          } else {
            mg.addColorStop(0, `rgba(255, 246, 224, ${alpha})`);
          }
          mg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle =
            p.tint === 'cool'
              ? `rgba(168, 228, 255, ${alpha})`
              : p.tint === 'violet'
                ? `rgba(218, 178, 255, ${alpha})`
                : `rgba(255, 222, 138, ${alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [playing, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}

/**
 * Lightweight ambient Web Audio synthesizer for the cinematic cutscene.
 * Cleans up oscillators & context cleanly on unmount.
 */
function useCinematicScore(mood: StorySlide['mood'], enabled: boolean) {
  const audioRef = useRef<{
    ctx: AudioContext;
    gain: GainNode;
    filter: BiquadFilterNode;
    oscs: OscillatorNode[];
  } | null>(null);

  useEffect(() => {
    if (!enabled) {
      if (audioRef.current) {
        const { ctx, gain } = audioRef.current;
        try {
          gain.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
        } catch {
          // ignore closed context
        }
      }
      return;
    }

    let handle = audioRef.current;
    if (!handle) {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 540;
        const gain = ctx.createGain();
        gain.gain.value = 0.0001;
        filter.connect(gain);
        gain.connect(ctx.destination);

        const freqs = MOOD_CHORD_HZ[mood];
        const oscs = freqs.map((f, idx) => {
          const osc = ctx.createOscillator();
          osc.type = idx === 0 ? 'triangle' : 'sine';
          osc.frequency.value = f;
          osc.detune.value = (idx - 1) * 6;
          osc.connect(filter);
          osc.start();
          return osc;
        });
        handle = { ctx, gain, filter, oscs };
        audioRef.current = handle;
      } catch {
        return;
      }
    }

    const { ctx, gain, filter, oscs } = handle;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const freqs = MOOD_CHORD_HZ[mood];
    const now = ctx.currentTime;
    oscs.forEach((osc, i) => {
      osc.frequency.setTargetAtTime(freqs[i] ?? freqs[0], now, 0.65);
    });
    filter.frequency.setTargetAtTime(mood === 'awakening' || mood === 'vow' ? 680 : 480, now, 0.6);
    gain.gain.setTargetAtTime(0.055, now, 0.5);
  }, [mood, enabled]);

  useEffect(() => {
    return () => {
      const h = audioRef.current;
      audioRef.current = null;
      if (h) {
        try {
          h.oscs.forEach((o) => o.stop());
          void h.ctx.close();
        } catch {
          // ignore
        }
      }
    };
  }, []);
}

export function StoryIntroModal({
  mode,
  slides = [],
  headerLabel = 'Epilog · Rahasia Keabadian',
  finishLabel = 'Teruskan Hidup Abadi',
  chapter,
  chapterUnlocked = false,
  chapterDoneCount = 0,
  onClose,
}: StoryIntroModalProps) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [soundOn, setSoundOn] = useState(false);
  const [progress, setProgress] = useState(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const elapsedRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const safeSlides = mode === 'slides' ? slides : [];
  const slide = safeSlides[index] ?? safeSlides[0];
  const isLast = index >= safeSlides.length - 1;
  const durationMs = slide?.durationMs ?? 8500;

  useCinematicScore(slide?.mood ?? 'dorm', mode === 'slides' && soundOn && playing);

  const goToSlide = useCallback(
    (nextIdx: number) => {
      if (safeSlides.length === 0) return;
      const clamped = Math.max(0, Math.min(safeSlides.length - 1, nextIdx));
      elapsedRef.current = 0;
      lastFrameRef.current = null;
      setProgress(0);
      setIndex(clamped);
    },
    [safeSlides.length]
  );

  // Smooth auto-play timeline (pauses automatically at the end of the final scene)
  useEffect(() => {
    if (mode !== 'slides' || !slide || !playing) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const delta = Math.min(120, Math.max(0, now - lastFrameRef.current));
      lastFrameRef.current = now;
      elapsedRef.current += delta;
      const ratio = Math.min(1, elapsedRef.current / durationMs);
      setProgress(ratio);

      if (elapsedRef.current >= durationMs) {
        if (index < safeSlides.length - 1) {
          elapsedRef.current = 0;
          lastFrameRef.current = now;
          setProgress(0);
          setIndex((prev) => Math.min(safeSlides.length - 1, prev + 1));
        } else {
          setPlaying(false);
          return;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mode, slide, playing, durationMs, index, safeSlides.length]);

  // Keyboard shortcuts for smooth cinema navigation
  useEffect(() => {
    if (mode !== 'slides') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => {
          if (!p && isLast && progress >= 0.99) {
            goToSlide(0);
            return true;
          }
          return !p;
        });
      } else if (e.key === 'ArrowRight') {
        if (isLast) onClose();
        else goToSlide(index + 1);
      } else if (e.key === 'ArrowLeft') {
        if (index > 0) goToSlide(index - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, isLast, index, progress, goToSlide, onClose]);

  if (mode === 'chapter' && chapter) {
    const total = chapter.questIds.length;
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        onClick={onClose}
      >
        <div
          className="parchment-panel flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-[#4a311f]/20 bg-[#e6cea0]/80 px-4 py-3">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#5e3718]" />
              <span className="font-pixel text-xs text-[#3a2415]">
                Bab {chapter.roman} · {chapter.title}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#4a311f]/25 bg-[#fbf1da] text-[#3a2415] hover:bg-[#efe0bf]"
              aria-label="Tutup"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-5 text-[#3a2415]">
            <div className="text-xs font-semibold text-[#6e4c30]">{chapter.subtitle}</div>
            <div className="flex items-center justify-between rounded-lg border border-[#4a311f]/15 bg-[#f7ebd0] px-3 py-2 text-[11px]">
              <span className="font-semibold">Progres Bab</span>
              <span className="font-pixel text-[10px] text-[#3b6e35]">
                {chapterDoneCount}/{total} Misi Selesai
              </span>
            </div>

            {chapterUnlocked ? (
              <div className="space-y-3 rounded-lg border border-[#7c5627]/35 bg-[#fff8e6] p-4 shadow-inner">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#6e4516]">
                  <Sparkles className="h-3.5 w-3.5 text-[#c78b24]" />
                  <span>{chapter.clueTitle}</span>
                </div>
                {chapter.unlockedStory.map((p, i) => (
                  <p key={i} className="text-[13px] leading-relaxed text-[#3a2415]">
                    {p}
                  </p>
                ))}
              </div>
            ) : (
              <div className="space-y-2 rounded-lg border border-dashed border-[#4a311f]/35 bg-[#efe1c2]/60 p-4 text-[12px] text-[#5e4129]">
                <div className="font-bold">Catatan segel masih terkunci.</div>
                <p className="leading-relaxed">
                  Selesaikan seluruh misi pada Bab {chapter.roman} untuk membuka potongan kisah tentang alasanmu dipanggil ke Elaria dan rahasia hidup abadi.
                </p>
                <div className="rounded bg-[#faf0d8] px-3 py-2 text-[11px] font-medium text-[#4a311f]">
                  Petunjuk: {chapter.hint}
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end border-t border-[#4a311f]/20 bg-[#e6cea0]/50 px-4 py-2.5">
            <button
              type="button"
              onClick={onClose}
              className="leaf-button rounded-lg px-4 py-1.5 font-pixel text-[11px]"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!slide) return null;

  const cameraClass =
    !reducedMotion && slide.cameraPreset ? `kb-${slide.cameraPreset}` : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black text-[#fff6df]"
      role="dialog"
      aria-modal="true"
      aria-label={headerLabel}
    >
      {/* Full-viewport cinematic stage with subtle letterbox breathing room on tall screens */}
      <div className="relative h-full w-full overflow-hidden bg-black">
        {/* Stacked cross-fading scene layers */}
        {safeSlides.map((s, i) => {
          const isActive = i === index;
          const imgSrc = s.imageKey ? SCENE_IMAGES[s.imageKey] : null;
          const showImg = imgSrc && !brokenImages[s.imageKey ?? ''];
          return (
            <div
              key={`${i}-${s.title}`}
              className={`absolute inset-0 bg-gradient-to-br transition-opacity duration-1000 ease-out ${MOOD_BG[s.mood]} ${
                isActive ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
              aria-hidden={!isActive}
            >
              {showImg && (
                <img
                  key={isActive ? `active-${i}` : `idle-${i}`}
                  src={imgSrc}
                  alt={s.title}
                  referrerPolicy="no-referrer"
                  onError={() => {
                    if (s.imageKey) {
                      setBrokenImages((prev) => ({ ...prev, [s.imageKey!]: true }));
                    }
                  }}
                  style={isActive ? { animationPlayState: playing ? 'running' : 'paused' } : undefined}
                  className={`h-full w-full object-cover object-center ${isActive ? cameraClass : ''}`}
                />
              )}
            </div>
          );
        })}

        {/* Real-time atmospheric particles & mood light FX */}
        <CinematicCanvasFX mood={slide.mood} playing={playing} reducedMotion={reducedMotion} />

        {/* Subtle scene transition light veil */}
        <div
          key={`flash-${index}`}
          className="cinema-flash-in pointer-events-none absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-black/50"
          aria-hidden="true"
        />

        {/* Cinema vignette for depth */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(0,0,0,0) 46%, rgba(0,0,0,0.62) 100%)',
          }}
          aria-hidden="true"
        />

        {/* Top bar: subtle header kicker + segmented video progress + Skip */}
        <div className="pointer-events-auto absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/80 via-black/40 to-transparent px-4 pt-4 pb-10 sm:px-8 sm:pt-6">
          <div className="mx-auto flex max-w-6xl flex-col gap-3">
            {/* Video timeline progress bar */}
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Adegan cerita">
              {safeSlides.map((s, i) => {
                const fillPct = i < index ? 100 : i === index ? Math.round(progress * 1000) / 10 : 0;
                return (
                  <button
                    key={i}
                    type="button"
                    role="tab"
                    aria-selected={i === index}
                    aria-label={`Adegan ${i + 1}: ${s.title}`}
                    onClick={() => {
                      goToSlide(i);
                      setPlaying(true);
                    }}
                    className="group relative h-2.5 flex-1 py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f4c66a]"
                  >
                    <span className="block h-[3px] w-full overflow-hidden rounded-full bg-white/25 transition-colors group-hover:bg-white/40">
                      <span
                        className="block h-full origin-left bg-[#f4c66a]"
                        style={{
                          transform: `scaleX(${fillPct / 100})`,
                          transition: i === index ? 'none' : 'transform 200ms ease',
                        }}
                      />
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-2 text-xs text-[#f4e7c6]/90">
                <span className="truncate font-semibold tracking-wide">{headerLabel}</span>
                <span aria-hidden="true" className="text-white/40">·</span>
                <span className="shrink-0 tabular-nums text-white/70">
                  {index + 1} / {safeSlides.length}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold text-[#f3e8ce]/90 transition-colors hover:bg-white/12 hover:text-white focus-visible:ring-2 focus-visible:ring-[#f4c66a]"
              >
                Lewati
              </button>
            </div>
          </div>
        </div>

        {/* Bottom cinematic subtitle gradient & playback controls */}
        <div className="pointer-events-auto absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/68 to-transparent px-4 pt-20 pb-5 sm:px-8 sm:pt-28 sm:pb-8">
          <div className="mx-auto flex max-w-6xl flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            {/* Subtitle block (clean unboxed film subtitles) */}
            <div key={`sub-${index}`} className="cinema-subtitle-in max-w-3xl space-y-2">
              <div className={`text-xs font-semibold tracking-wide ${MOOD_SPEAKER_COLOR[slide.mood]}`}>
                {slide.speaker}
              </div>
              <h2
                className="text-xl font-bold leading-tight text-[#fff5d8] sm:text-3xl"
                style={{ textWrap: 'balance' }}
              >
                {slide.title}
              </h2>
              <p className="text-sm leading-relaxed text-[#f1e9d4]/95 sm:text-base">
                {slide.text}
              </p>
            </div>

            {/* Playback & navigation controls */}
            <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (isLast && !playing && progress >= 0.99) {
                      goToSlide(0);
                      setPlaying(true);
                    } else {
                      setPlaying((p) => !p);
                    }
                  }}
                  aria-label={playing ? 'Jeda' : 'Putar'}
                  className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/12 text-[#fff5d8] transition-colors hover:bg-white/22 focus-visible:ring-2 focus-visible:ring-[#f4c66a]"
                >
                  {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-[1px]" />}
                </button>

                <button
                  type="button"
                  onClick={() => setSoundOn((s) => !s)}
                  aria-label={soundOn ? 'Bisukan musik' : 'Nyalakan musik'}
                  className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/12 text-[#fff5d8] transition-colors hover:bg-white/22 focus-visible:ring-2 focus-visible:ring-[#f4c66a]"
                >
                  {soundOn ? <Volume2 className="h-4 w-4 text-[#f4c66a]" /> : <VolumeX className="h-4 w-4" />}
                </button>

                {index > 0 && (
                  <button
                    type="button"
                    onClick={() => goToSlide(index - 1)}
                    aria-label="Adegan sebelumnya"
                    className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/12 text-[#fff5d8] transition-colors hover:bg-white/22 focus-visible:ring-2 focus-visible:ring-[#f4c66a]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (isLast) onClose();
                  else goToSlide(index + 1);
                }}
                className="leaf-button flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg px-5 text-xs font-bold tracking-wide sm:text-sm"
              >
                <span>{isLast ? finishLabel : 'Lanjut'}</span>
                {!isLast && <ChevronRight className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
