import { useRef } from 'react';
import { Crown, Gift, Handshake, ShieldCheck, X } from 'lucide-react';
import type { ElariaEngine } from '../game/engine';
import type { RoyalSummitLeader } from '../game/royalSummit';

export function RoyalSummitModal({
  leader,
  playerCoins,
  engine,
  onClose,
}: {
  leader: RoyalSummitLeader;
  playerCoins: number;
  engine: ElariaEngine | null;
  onClose: () => void;
}) {
  const openedAtRef = useRef(Date.now());
  const canCoalition = leader.diplomacyScore > 50 && !leader.allied;
  const pct = Math.max(0, Math.min(100, Math.round(((leader.diplomacyScore + 100) / 200) * 100)));

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (Date.now() - openedAtRef.current < 380) return;
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[1px]"
      onClick={handleBackdropClick}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-xl border-2 border-[#4a311f] bg-[#f7ebd1] text-[#3a2415] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between gap-2 px-4 py-2.5 text-white"
          style={{ backgroundColor: '#2d1c13', borderBottom: `3px solid ${leader.accentColor}` }}
        >
          <div className="flex items-center gap-2">
            <Crown className="h-4 w-4 text-[#facc15]" />
            <div>
              <div className="font-pixel text-[11px] leading-tight">{leader.name}</div>
              <div className="text-[10px] text-[#f3e8d2]/85">
                {leader.title} · {leader.factionName}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 hover:bg-white/15"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4 text-[11px]">
          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5 italic text-[#4a311f]">
            &ldquo;{leader.greeting}&rdquo;
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px] font-bold">
              <span>Nilai Diplomasi (Syarat Koalisi: &gt; 50)</span>
              <span
                className={
                  leader.allied
                    ? 'text-[#15803d]'
                    : leader.diplomacyScore > 50
                      ? 'text-[#0f766e]'
                      : leader.diplomacyScore < 0
                        ? 'text-[#b91c1c]'
                        : 'text-[#92400e]'
                }
              >
                {leader.diplomacyScore} / 100
              </span>
            </div>
            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[#3a2415]/15">
              <div
                className="h-full transition-all"
                style={{
                  width: `${pct}%`,
                  backgroundColor: leader.allied ? '#16a34a' : leader.diplomacyScore > 50 ? '#0d9488' : leader.diplomacyScore < 0 ? '#dc2626' : '#d97706',
                }}
              />
              {/* 50-threshold marker line (at 75% of -100..100 bar) */}
              <div className="absolute top-0 bottom-0 left-[75%] w-[2px] bg-[#1c1917]/70" title="Batas Koalisi: 50" />
            </div>
            <div className="flex justify-between text-[9px] text-[#6e5034]">
              <span>-100 Bermusuhan</span>
              <span>Batas Koalisi: 50</span>
              <span>100</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={playerCoins < 30}
              onClick={() => engine?.giftRoyalSummitLeader(leader.key)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#b45309] bg-[#fef3c7] px-3 py-2 text-[10.5px] font-bold text-[#78350f] hover:bg-[#fde68a] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Gift className="h-3.5 w-3.5" />
              Hadiah Diplomasi (30g · +12)
            </button>

            {leader.allied ? (
              <div className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#15803d] bg-[#dcfce7] px-3 py-2 text-[10.5px] font-bold text-[#14532d]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Sudah Berkoalisi
              </div>
            ) : (
              <button
                type="button"
                disabled={!canCoalition}
                onClick={() => engine?.formRoyalCoalition(leader.key)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#0f766e] bg-[#0f766e] px-3 py-2 text-[10.5px] font-bold text-white hover:bg-[#0c5c56] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Handshake className="h-3.5 w-3.5" />
                {canCoalition ? 'Bentuk Koalisi' : `Butuh Diplo > 50`}
              </button>
            )}
          </div>
          <p className="text-center text-[9.5px] text-[#6b4d34]">
            Koalisi hanya bisa dibentuk dengan menemui pemimpin langsung di desanya atau saat Pertemuan Puncak Para Raja (Hari 10, 20, 30, dst. di Ibu Kota).
          </p>
        </div>
      </div>
    </div>
  );
}
