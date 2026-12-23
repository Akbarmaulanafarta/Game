import { useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
import type { StoryChapter, StorySlide } from '../game/storyline';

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

const MOOD_BG: Record<StorySlide['mood'], string> = {
  dorm: 'from-[#161b2e] via-[#1f263d] to-[#121622]',
  awakening: 'from-[#1d3b2b] via-[#274b31] to-[#16261b]',
  sigil: 'from-[#281b3b] via-[#3c2552] to-[#181224]',
  vow: 'from-[#332215] via-[#4a311c] to-[#1e140c]',
  revelation: 'from-[#162d38] via-[#214554] to-[#101e26]',
};

const MOOD_ACCENT: Record<StorySlide['mood'], string> = {
  dorm: 'text-[#a5c4ff] border-[#6b93e0]/40',
  awakening: 'text-[#a8e6a3] border-[#62b568]/40',
  sigil: 'text-[#e0b8ff] border-[#b47be0]/45',
  vow: 'text-[#ffd88a] border-[#e8b34f]/45',
  revelation: 'text-[#9ce8ff] border-[#59b8d9]/45',
};

export function StoryIntroModal({
  mode,
  slides = [],
  headerLabel = 'Prolog · Dunia Lain',
  finishLabel = 'Mulai Petualangan',
  chapter,
  chapterUnlocked = false,
  chapterDoneCount = 0,
  onClose,
}: StoryIntroModalProps) {
  const [index, setIndex] = useState(0);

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

  const slide = slides[index] ?? slides[0];
  if (!slide) return null;
  const isLast = index >= slides.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 backdrop-blur-sm">
      <div
        className={`relative flex w-full max-w-xl flex-col overflow-hidden rounded-2xl border-2 border-[#e8c67c]/45 bg-gradient-to-br ${MOOD_BG[slide.mood]} text-[#fff6df] shadow-2xl`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#f4c66a]" />
            <span className="font-pixel text-[11px] tracking-wide text-[#f4dfa8]">{headerLabel}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-white/15 bg-black/25 px-2.5 py-1 text-[10px] font-semibold text-[#e6dcc0] hover:bg-black/45"
          >
            Lewati
          </button>
        </div>

        <div className="space-y-4 px-6 py-7 sm:px-8 sm:py-8">
          <div
            className={`inline-block rounded-md border bg-black/25 px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${MOOD_ACCENT[slide.mood]}`}
          >
            {slide.speaker}
          </div>
          <h2 className="font-pixel text-base leading-snug text-[#fff3cb] sm:text-xl">
            {slide.title}
          </h2>
          <p className="min-h-24 text-[14px] leading-relaxed text-[#f0e6cc]/95 sm:text-[15px]">
            {slide.text}
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 bg-black/25 px-5 py-3.5">
          <div className="flex items-center gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Adegan ${i + 1}`}
                className={`h-2 rounded-full transition-all ${
                  i === index ? 'w-6 bg-[#f4c66a]' : 'w-2 bg-white/30 hover:bg-white/50'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {index > 0 && (
              <button
                type="button"
                onClick={() => setIndex((prev) => Math.max(0, prev - 1))}
                className="wood-button flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Kembali
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) onClose();
                else setIndex((prev) => Math.min(slides.length - 1, prev + 1));
              }}
              className="leaf-button flex items-center gap-1 rounded-lg px-4 py-1.5 font-pixel text-[11px]"
            >
              <span>{isLast ? finishLabel : 'Lanjut'}</span>
              {!isLast && <ChevronRight className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
