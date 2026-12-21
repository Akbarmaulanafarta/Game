import { useEffect, useState } from 'react';

const WORLD_TIPS = [
  'Nyalakan obor atau kunjungi rumah penduduk saat malam tiba.',
  'Setiap ras memiliki barang dagangan khas dan harga dinamis.',
  'Selesaikan misi NPC untuk mendapatkan diskon dan kepercayaan.',
  'Berteduh di dalam rumah saat hujan deras atau badai.',
  'Gunakan tombol peta untuk menandai desa, gua, dan kerajaan.',
];

interface LoadingScreenProps {
  visible: boolean;
  progress: number;
  status: string;
}

export function LoadingScreen({ visible, progress, status }: LoadingScreenProps) {
  const [tipIndex, setTipIndex] = useState(0);
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      return;
    }
    const timer = window.setTimeout(() => setMounted(false), 420);
    return () => window.clearTimeout(timer);
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const id = window.setInterval(() => {
      setTipIndex((i) => (i + 1) % WORLD_TIPS.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, [visible]);

  if (!mounted) return null;

  const pct = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#1c2e1e] px-6 text-center transition-opacity duration-400 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      {/* Subtle radial glow behind emblem */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(79,140,70,0.22)_0%,rgba(28,46,30,0.95)_62%)]" />

      <div className="relative flex w-full max-w-sm flex-col items-center gap-5">
        <div className="relative">
          <img
            src="./app-icon-192.png"
            alt="Elaria"
            className="pixel-canvas h-24 w-24 rounded-2xl border-2 border-[#f4c66a]/70 shadow-[0_10px_28px_rgba(0,0,0,0.55)]"
          />
          <div className="pointer-events-none absolute -inset-1 rounded-2xl border border-[#7de39a]/25 animate-pulse" />
        </div>

        <div>
          <h1 className="font-pixel text-2xl tracking-wide text-[#fff4ce] drop-shadow-[0_3px_0_#2b1a0e] sm:text-3xl">
            Elaria
          </h1>
          <p className="font-pixel mt-1 text-[10px] tracking-wider text-[#e8d29c]/90">
            Beyond the Living World
          </p>
        </div>

        {/* Progress Bar */}
        <div className="w-full space-y-2">
          <div className="relative h-4 w-full overflow-hidden rounded-md border-2 border-[#2b1a0f] bg-[#122014] shadow-inner">
            <div
              className="h-full bg-gradient-to-r from-[#3a7c38] via-[#5bb857] to-[#f4c66a] transition-[width] duration-300 ease-out"
              style={{ width: `${pct}%` }}
            />
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.22)_0%,transparent_50%)]" />
          </div>
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#e6d5ab]">
            <span className="truncate pr-2">{status}</span>
            <span className="font-pixel shrink-0 tabular-nums text-[#f4c66a]">{pct}%</span>
          </div>
        </div>

        <p className="min-h-8 text-[11px] leading-relaxed text-[#b9cfa9]/90">
          Tips: {WORLD_TIPS[tipIndex]}
        </p>
      </div>
    </div>
  );
}
