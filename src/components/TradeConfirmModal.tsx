import { useState } from 'react';
import { AlertTriangle, Check, Coins, Minus, Plus, ShieldAlert, X } from 'lucide-react';
import { ITEMS, getRarityColor } from '../game/constants';
import type { ElariaEngine } from '../game/engine';
import type { PendingTrade } from '../game/types';
import { ItemIcon } from './PixelSprite';

interface TradeConfirmModalProps {
  trade: PendingTrade;
  processing: boolean;
  engine: ElariaEngine | null;
}

export function TradeConfirmModal({ trade, processing, engine }: TradeConfirmModalProps) {
  const [extraAck, setExtraAck] = useState(false);

  const def = ITEMS[trade.itemId];
  const isBuy = trade.kind !== 'sell_slot' && trade.kind !== 'sell_world_npc';
  const canConfirm =
    !processing &&
    trade.status === 'pending' &&
    !trade.errorMessage &&
    (!trade.requiresExtraConfirm || extraAck);

  const handleCancel = () => {
    if (processing) return;
    setExtraAck(false);
    engine?.cancelPendingTrade();
  };

  const handleConfirm = async () => {
    if (!canConfirm) return;
    await engine?.confirmPendingTrade();
    setExtraAck(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-xs"
      onClick={handleCancel}
    >
      <div
        className="parchment-panel flex w-full max-w-sm flex-col gap-3 rounded-xl p-4 sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b border-[#4a311f]/20 pb-2.5">
          <div>
            <h2 className="font-pixel text-xs text-[#3a2415] sm:text-sm">
              {isBuy ? 'Konfirmasi Pembelian' : 'Konfirmasi Penjualan'}
            </h2>
            <p className="text-[11px] font-semibold text-[#6e4c30]">{trade.merchantName}</p>
          </div>
          <button
            type="button"
            disabled={processing}
            onClick={handleCancel}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#4a311f]/30 bg-[#fbf1da] text-[#3a2415] disabled:opacity-50"
            aria-label="Tutup konfirmasi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Item Card */}
        <div className="flex items-center gap-3 rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-3">
          <ItemIcon atlas={engine?.atlas ?? null} item={trade.itemId} size={40} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-[#2f1c10]">
              <span className="truncate">{def?.name ?? trade.itemId}</span>
              {def && (
                <span
                  className="text-[10px] font-bold uppercase"
                  style={{ color: getRarityColor(def.rarity) }}
                >
                  {def.rarity}
                </span>
              )}
            </div>
            <div className="text-[11px] text-[#664930]">{def?.usage ?? ''}</div>
          </div>
        </div>

        {/* Quantity Control */}
        {trade.maxQuantity > 1 && trade.kind !== 'buy_goblin' && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[#4a311f]/20 bg-[#f6ebd0] px-3 py-2">
            <span className="text-xs font-bold text-[#4a311f]">Jumlah</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={processing || trade.quantity <= 1}
                onClick={() => engine?.setPendingTradeQty(trade.quantity - 1)}
                className="wood-button flex h-9 w-9 items-center justify-center rounded-lg disabled:opacity-40"
                aria-label="Kurangi jumlah"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="font-pixel min-w-9 text-center text-xs text-[#2f1c10] tabular-nums">
                {trade.quantity}
              </span>
              <button
                type="button"
                disabled={processing || trade.quantity >= trade.maxQuantity}
                onClick={() => engine?.setPendingTradeQty(trade.quantity + 1)}
                className="wood-button flex h-9 w-9 items-center justify-center rounded-lg disabled:opacity-40"
                aria-label="Tambah jumlah"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={processing || trade.quantity >= trade.maxQuantity}
                onClick={() => engine?.setPendingTradeQty(trade.maxQuantity)}
                className="wood-button h-9 rounded-lg px-2.5 text-[11px] font-bold disabled:opacity-40"
              >
                Max
              </button>
            </div>
          </div>
        )}

        {/* Exact Breakdown */}
        <div className="flex flex-col gap-1.5 rounded-lg border border-[#4a311f]/25 bg-[#faf0d8] p-3 text-xs text-[#3a2415] tabular-nums">
          <div className="flex justify-between">
            <span>Jumlah Barang</span>
            <b>{trade.quantity}×</b>
          </div>
          <div className="flex justify-between">
            <span>Harga Satuan</span>
            <b>{trade.unitPrice}g</b>
          </div>
          <div className="flex justify-between border-t border-[#4a311f]/15 pt-1.5 text-sm font-bold">
            <span>{isBuy ? 'Total Harga' : 'Total Gold Diterima'}</span>
            <span className={`flex items-center gap-1 ${isBuy ? 'text-[#9c2e1c]' : 'text-[#2c6e26]'}`}>
              <Coins className="h-3.5 w-3.5 text-[#d4961a]" />
              {isBuy ? `-${trade.totalPrice}g` : `+${trade.totalPrice}g`}
            </span>
          </div>
          <div className="flex justify-between text-[11px] text-[#5e4129]">
            <span>Gold Saat Ini</span>
            <b>{trade.currentGold}g</b>
          </div>
          <div className="flex justify-between text-[11px] text-[#5e4129]">
            <span>{isBuy ? 'Sisa Gold Setelah Beli' : 'Gold Setelah Jual'}</span>
            <b className={trade.resultingGold < 0 ? 'text-[#b82d2d]' : 'text-[#2f1c10]'}>
              {trade.resultingGold}g
            </b>
          </div>
          {!isBuy && trade.remainingItemCount !== undefined && (
            <div className="flex justify-between text-[11px] text-[#5e4129]">
              <span>Sisa Barang di Tas</span>
              <b>{trade.remainingItemCount}×</b>
            </div>
          )}
          {isBuy && trade.stockAvailable !== undefined && (
            <div className="flex justify-between text-[11px] text-[#5e4129]">
              <span>Stok Tersedia</span>
              <b>{trade.stockAvailable}×</b>
            </div>
          )}
        </div>

        {/* Warning Box for Rare / Important / Quest / Equipped items */}
        {trade.warningReasons.length > 0 && (
          <div className="flex flex-col gap-1.5 rounded-lg border-2 border-[#c9801c] bg-[#fff1d4] p-2.5 text-[11px] text-[#663d08]">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#c97612]" />
              <span>Peringatan Item Penting!</span>
            </div>
            <ul className="list-disc pl-5 text-[10px] font-semibold leading-snug">
              {trade.warningReasons.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
            {trade.requiresExtraConfirm && (
              <label className="mt-1 flex cursor-pointer items-center gap-2 rounded bg-white/70 px-2 py-1.5 font-bold text-[#4d2d06]">
                <input
                  type="checkbox"
                  checked={extraAck}
                  onChange={(e) => setExtraAck(e.target.checked)}
                  className="h-4 w-4 accent-[#c4453c]"
                />
                <span>Saya yakin ingin menjual barang penting/langka ini</span>
              </label>
            )}
          </div>
        )}

        {/* Validation Error */}
        {trade.errorMessage && (
          <div className="flex items-center gap-1.5 rounded-lg border border-[#c4453c] bg-[#fde8e6] px-3 py-2 text-xs font-bold text-[#8c231c]">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{trade.errorMessage}</span>
          </div>
        )}

        {/* Fixed Touch-Friendly YES / NO Buttons (NO left, YES right — never swapped!) */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            disabled={processing}
            onClick={handleCancel}
            className="flex min-h-12 items-center justify-center gap-1.5 rounded-lg border-2 border-[#7a211b] bg-[#c4453c] px-4 py-2.5 font-pixel text-xs text-white shadow-md active:scale-95 disabled:opacity-50"
            data-trade-btn="no"
          >
            <X className="h-4 w-4" />
            NO
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={handleConfirm}
            className="flex min-h-12 items-center justify-center gap-1.5 rounded-lg border-2 border-[#1f4d18] bg-[#4f8c46] px-4 py-2.5 font-pixel text-xs text-white shadow-md active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
            data-trade-btn="yes"
          >
            <Check className="h-4 w-4" />
            {processing ? 'PROSES...' : 'YES'}
          </button>
        </div>
      </div>
    </div>
  );
}
