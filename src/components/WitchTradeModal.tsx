import React from 'react';
import { WITCH_TRADE_OFFERS, type WitchTradeOffer } from '../game/cursedWitch';

export interface WitchTradeModalProps {
  open: boolean;
  witchName: string;
  playerCoins: number;
  onBuy: (offer: WitchTradeOffer) => void;
  onClose: () => void;
}

export const WitchTradeModal: React.FC<WitchTradeModalProps> = ({
  open,
  witchName,
  playerCoins,
  onBuy,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-purple-400/40 bg-[#1a1124]/95 p-4 text-purple-50 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between border-b border-purple-500/25 pb-3">
          <div>
            <h2 className="text-base font-bold tracking-wide text-purple-200">
              {witchName} · Penyihir Sepuh
            </h2>
            <p className="mt-0.5 text-xs text-purple-300/80">
              "Di usia tuaku, aku memilih berdamai. Pilihlah ramuan langka dari hutan terlarang."
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-purple-400/30 bg-purple-950/60 px-2.5 py-1 text-xs font-semibold text-purple-200 hover:bg-purple-900/70"
          >
            Tutup
          </button>
        </div>

        <div className="mb-3 flex items-center justify-between rounded-xl bg-purple-950/50 px-3 py-2 text-xs">
          <span className="text-purple-200/80">Koin Emas Kamu</span>
          <span className="font-bold text-amber-300">{playerCoins} g</span>
        </div>

        <div className="grid max-h-[58vh] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
          {WITCH_TRADE_OFFERS.map((offer) => {
            const canAfford = playerCoins >= offer.price;
            return (
              <div
                key={offer.itemId}
                className="flex flex-col justify-between rounded-xl border border-purple-400/25 bg-[#251734]/85 p-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-3 w-3 shrink-0 rounded-full border border-white/40"
                      style={{ backgroundColor: offer.accent }}
                    />
                    <span className="text-xs font-bold text-purple-100">{offer.label}</span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-snug text-purple-200/75">{offer.desc}</p>
                </div>
                <button
                  disabled={!canAfford}
                  onClick={() => onBuy(offer)}
                  className={`mt-2.5 w-full rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                    canAfford
                      ? 'bg-purple-600 text-white hover:bg-purple-500 active:scale-[0.98]'
                      : 'cursor-not-allowed bg-purple-950/60 text-purple-400/50'
                  }`}
                >
                  Beli · {offer.price} g
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
