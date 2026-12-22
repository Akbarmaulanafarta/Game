import { Building2, Coins, Package, ShieldAlert, Store, Truck, Users, X } from 'lucide-react';
import {
  COMMODITY_LABELS,
  STAFF_ROLE_LABELS,
  STAFF_SHIFT_LABELS,
  TREND_META,
  type CommodityCategory,
  type ShopStaffRole,
  type ShopStaffShift,
} from '../game/capitalEconomy';
import type { ElariaEngine } from '../game/engine';
import type { HudSnapshot } from '../game/types';

export function CapitalShopModal({
  data,
  playerCoins,
  engine,
  onClose,
}: {
  data: NonNullable<HudSnapshot['activeCapitalShop']>;
  playerCoins: number;
  engine: ElariaEngine | null;
  onClose: () => void;
}) {
  const { plot, commodity: comm, routeHealth, availableStaff, inventoryCounts } = data;
  const trendMeta = TREND_META[comm.trend];
  const deltaTxt = comm.deltaPct > 0 ? `+${comm.deltaPct}%` : `${comm.deltaPct}%`;
  const unitSellPrice = Math.max(4, Math.round(comm.capitalPrice * plot.priceMultiplier));
  const wholesaleUnit = Math.max(5, Math.round(comm.capitalPrice * 0.68));
  const order12Cost = wholesaleUnit * 12;
  const bagCount = inventoryCounts[plot.commodity] ?? 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="parchment-panel flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#4a311f]/25 bg-[#e5cfa3]/65 px-4 py-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {plot.owned ? (
                <Store className="h-4 w-4 text-[#6e4c0e]" />
              ) : (
                <Building2 className="h-4 w-4 text-[#6e2114]" />
              )}
              <h2 className="font-pixel truncate text-sm text-[#2e1c10]">{plot.name}</h2>
              <span
                className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                  plot.owned
                    ? 'border-[#2c6628]/45 bg-[#e3f5df] text-[#1e5c1f]'
                    : 'border-[#9c231c]/45 bg-[#fde4e2] text-[#7a1e16]'
                }`}
              >
                {plot.owned ? 'Milikmu' : 'DIJUAL'}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] font-semibold text-[#68482d]">
              Distrik {plot.district} · Pajak Toko {plot.taxRatePct}% · Rute Ibu Kota {routeHealth}%
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#4a311f]/30 bg-[#fbf1da] text-[#3a2415] hover:bg-white"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col gap-3 overflow-y-auto p-4 text-xs text-[#2e1c10]">
          {!plot.owned ? (
            <div className="flex flex-col gap-3">
              <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-3 text-xs leading-relaxed text-[#4a311f]">
                <div className="mb-1 font-bold text-[#2e1c10]">Akta Kapling Tanah &amp; Bangunan Toko</div>
                <p>
                  Beli kapling fisik ini untuk membangun toko aktif di {plot.district}. Setelah dimiliki, kamu bisa mengatur harga jual, memilih komoditas, menyuplai barang langsung dari tas, memesan pengiriman ber-ETA, dan menugaskan pegawai rakyat biasa/budak.
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                    Kapasitas Gudang: <b>{plot.maxStock}</b>
                  </div>
                  <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                    Pajak Kekaisaran: <b>{plot.taxRatePct}%</b>
                  </div>
                  <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                    Komoditas Awal: <b>{COMMODITY_LABELS[plot.commodity]}</b>
                  </div>
                  <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                    Koin Kamu: <b>{playerCoins}g</b>
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={playerCoins < plot.purchasePrice}
                onClick={() => engine?.buyCapitalShopPlot(plot.id)}
                className="leaf-button flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold disabled:opacity-45"
              >
                <Coins className="h-4 w-4" />
                Beli Kapling ({plot.purchasePrice}g)
              </button>
            </div>
          ) : (
            <>
              {/* Summary Strip */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-2 text-center">
                  <div className="text-[9px] font-bold text-[#6b4d34]">STOK TOKO</div>
                  <div className="text-sm font-bold">{plot.stock}/{plot.maxStock}</div>
                </div>
                <div className="rounded-lg border border-[#966a17]/35 bg-[#fff3cf] p-2 text-center">
                  <div className="text-[9px] font-bold text-[#6e4c0e]">KAS TOKO</div>
                  <div className="flex items-center justify-center gap-1.5">
                    <span className="text-sm font-bold text-[#6e4c0e]">{Math.floor(plot.cashRegister)}g</span>
                    <button
                      type="button"
                      disabled={plot.cashRegister <= 0}
                      onClick={() => engine?.withdrawCapitalShopCash(plot.id)}
                      className="rounded bg-[#3b6e8c] px-1.5 py-0.5 text-[9px] font-bold text-white disabled:opacity-40"
                    >
                      Tarik
                    </button>
                  </div>
                </div>
                <div className="rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-2 text-center">
                  <div className="text-[9px] font-bold text-[#6b4d34]">OMZET / PAJAK</div>
                  <div className="text-[11px] font-bold">{plot.dailyRevenue}g / {plot.dailyTaxPaid}g</div>
                </div>
              </div>

              {/* Commodity & Price */}
              <div className="rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-3">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#4a311f]">Komoditas &amp; Harga Jual</span>
                  <span className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${trendMeta.bg} ${trendMeta.text} ${trendMeta.border}`}>
                    {trendMeta.label} {deltaTxt} · Pasar {comm.capitalPrice}g
                  </span>
                </div>
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  {(['food', 'materials', 'tools'] as CommodityCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => engine?.updateCapitalShopSettings(plot.id, { commodity: cat })}
                      className={`rounded border px-2.5 py-1 text-[10px] font-bold ${
                        plot.commodity === cat
                          ? 'border-[#2f1c10] bg-[#4a311f] text-[#fdf3dc]'
                          : 'border-[#4a311f]/25 bg-white text-[#4a311f]'
                      }`}
                    >
                      {COMMODITY_LABELS[cat]} ({inventoryCounts[cat] ?? 0} di tas)
                    </button>
                  ))}
                </div>
                <label className="flex items-center justify-between gap-3 text-[11px] font-bold text-[#4a311f]">
                  <span>
                    Pengali Harga: ×{plot.priceMultiplier.toFixed(2)} → <b className="text-[#2e1c10]">{unitSellPrice}g/unit</b>
                  </span>
                  <input
                    type="range"
                    min={0.7}
                    max={2.2}
                    step={0.05}
                    value={plot.priceMultiplier}
                    onChange={(e) =>
                      engine?.updateCapitalShopSettings(plot.id, {
                        priceMultiplier: Number(e.target.value),
                      })
                    }
                    className="w-32 accent-[#8a5d10]"
                  />
                </label>
              </div>

              {/* Supply from Bag & ETA Delivery */}
              <div className="rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-3">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-[#4a311f]">
                  <Package className="h-3.5 w-3.5 text-[#8a5d10]" />
                  Suplai Stok Toko (Di Tas: {bagCount} {COMMODITY_LABELS[plot.commodity]})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={bagCount <= 0 || plot.stock >= plot.maxStock}
                    onClick={() => engine?.supplyCapitalShopFromInventory(plot.id, 1)}
                    className="rounded border border-[#4a311f]/30 bg-white px-2.5 py-1 text-[10px] font-bold hover:bg-[#f2e2bd] disabled:opacity-40"
                  >
                    Suplai +1 dari Tas
                  </button>
                  <button
                    type="button"
                    disabled={bagCount <= 0 || plot.stock >= plot.maxStock}
                    onClick={() => engine?.supplyCapitalShopFromInventory(plot.id, 5)}
                    className="rounded border border-[#4a311f]/30 bg-white px-2.5 py-1 text-[10px] font-bold hover:bg-[#f2e2bd] disabled:opacity-40"
                  >
                    Suplai +5 dari Tas
                  </button>
                  <button
                    type="button"
                    disabled={playerCoins < order12Cost || plot.pendingOrders.length >= 3}
                    onClick={() => engine?.orderCapitalShopDelivery(plot.id, 12)}
                    className="inline-flex items-center gap-1 rounded border border-[#966a17] bg-[#fff3cf] px-2.5 py-1 text-[10px] font-bold text-[#6e4c0e] hover:bg-[#fde6a8] disabled:opacity-40"
                  >
                    <Truck className="h-3 w-3" />
                    Pesan 12x ({order12Cost}g · ETA)
                  </button>
                </div>
                {plot.pendingOrders.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {plot.pendingOrders.map((ord) => (
                      <span
                        key={ord.id}
                        className="rounded border border-[#3b6e8c]/40 bg-[#e6f2f8] px-2 py-0.5 text-[9.5px] font-semibold text-[#1e4963]"
                      >
                        {ord.qty}x {COMMODITY_LABELS[ord.category]} · ETA {Math.ceil(ord.etaSeconds)} dtk
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Staff / Slaves Assignment (Strictly Filtered!) */}
              <div className="rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-3">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold text-[#4a311f]">
                    <Users className="h-3.5 w-3.5 text-[#8a5d10]" />
                    Pegawai / Budak ({plot.staff.length}/4)
                  </span>
                  {plot.staff.length < 4 && (
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        const val = e.target.value;
                        if (!val) return;
                        const [src, eid] = val.split('::');
                        engine?.assignStaffToCapitalShop(
                          plot.id,
                          src as 'villager' | 'npc',
                          eid,
                          'cashier',
                          'pagi'
                        );
                        e.target.value = '';
                      }}
                      className="rounded border border-[#4a311f]/30 bg-white px-2 py-1 text-[10px] font-semibold"
                    >
                      <option value="">
                        {availableStaff.length > 0
                          ? '+ Tugaskan Rakyat / Budak'
                          : 'Tidak ada rakyat/budak tersedia'}
                      </option>
                      {availableStaff.map((st) => (
                        <option key={`${st.source}::${st.entityId}`} value={`${st.source}::${st.entityId}`}>
                          {st.name} ({st.label})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                {plot.staff.length === 0 ? (
                  <div className="flex items-center gap-1.5 text-[10px] italic text-[#7a5838]">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                    Belum ada pegawai. Hanya rakyat biasa/pekerja/budak (non-bangsawan &amp; non-unik) yang dapat ditugaskan.
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {plot.staff.map((s) => (
                      <div
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-1.5 rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1.5 text-[10px]"
                      >
                        <div>
                          <div className="font-bold text-[#2f1c10]">{s.name}</div>
                          <div className="text-[9px] text-[#6b4d34]">
                            Moral {s.morale}% · Ef. ×{s.efficiency.toFixed(2)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <select
                            value={s.role}
                            onChange={(e) =>
                              engine?.updateCapitalShopStaff(plot.id, s.id, {
                                role: e.target.value as ShopStaffRole,
                              })
                            }
                            className="rounded border border-[#4a311f]/25 bg-white px-1 py-0.5 text-[9.5px]"
                          >
                            {(['cashier', 'porter', 'guard'] as ShopStaffRole[]).map((r) => (
                              <option key={r} value={r}>{STAFF_ROLE_LABELS[r]}</option>
                            ))}
                          </select>
                          <select
                            value={s.shift}
                            onChange={(e) =>
                              engine?.updateCapitalShopStaff(plot.id, s.id, {
                                shift: e.target.value as ShopStaffShift,
                              })
                            }
                            className="rounded border border-[#4a311f]/25 bg-white px-1 py-0.5 text-[9.5px]"
                          >
                            {(['pagi', 'malam', 'penuh'] as ShopStaffShift[]).map((sh) => (
                              <option key={sh} value={sh}>{STAFF_SHIFT_LABELS[sh]}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => engine?.removeStaffFromCapitalShop(plot.id, s.id)}
                            className="rounded border border-[#9c231c]/40 bg-[#fde8e8] px-1.5 py-0.5 text-[9.5px] font-bold text-[#9c231c]"
                          >
                            Lepas
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
