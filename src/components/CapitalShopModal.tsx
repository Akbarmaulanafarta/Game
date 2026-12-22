import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Coins,
  Crown,
  Lock,
  Package,
  ShieldAlert,
  Store,
  Swords,
  Trophy,
  Truck,
  Users,
  X,
} from 'lucide-react';
import {
  COMMODITY_LABELS,
  FACADE_UPGRADE_COSTS,
  FACADE_UPGRADE_LABELS,
  MERCHANT_RANK_MAP,
  STAFF_ROLE_LABELS,
  STAFF_SHIFT_LABELS,
  TREND_META,
  getPlotEffectivePurchasePrice,
  getStockFreshnessTier,
  type CommodityCategory,
  type ShopStaffRole,
  type ShopStaffShift,
} from '../game/capitalEconomy';
import type { ElariaEngine } from '../game/engine';
import type { SpriteAtlas } from '../game/sprites';
import type { HudSnapshot, ItemId } from '../game/types';
import { ItemIcon } from './PixelSprite';

type ShopModalTab = 'manage' | 'rivals';
type BagFilter = 'all' | CommodityCategory;

export function CapitalShopModal({
  data,
  playerCoins,
  atlas,
  engine,
  onClose,
}: {
  data: NonNullable<HudSnapshot['activeCapitalShop']>;
  playerCoins: number;
  atlas: SpriteAtlas | null;
  engine: ElariaEngine | null;
  onClose: () => void;
}) {
  const {
    plot,
    commodity: comm,
    routeHealth,
    marketAvgPrice,
    shopRefPrice,
    priceStatus,
    priceStatusLabel,
    salesFactor,
    isOpen,
    openReason,
    ownerNpc,
    availableStaff,
    inventoryCounts,
    bagItems,
    stockItems,
    playerWealth,
    playerRank,
    nextRank,
    playerPosition,
    leaderboard,
    rivals,
  } = data;

  const [tab, setTab] = useState<ShopModalTab>('manage');
  const [bagFilter, setBagFilter] = useState<BagFilter>('all');
  const [selectedItemId, setSelectedItemId] = useState<ItemId | null>(null);

  const trendMeta = TREND_META[comm.trend];
  const deltaTxt = comm.deltaPct > 0 ? `+${comm.deltaPct}%` : `${comm.deltaPct}%`;
  const unitSellPrice = shopRefPrice || Math.max(4, Math.round(comm.capitalPrice * plot.priceMultiplier));
  const wholesaleUnit = Math.max(5, Math.round(comm.capitalPrice * 0.68));
  const order12Cost = wholesaleUnit * 12;
  const shopRoom = Math.max(0, plot.maxStock - plot.stock);
  const effectiveTaxPct = Math.max(
    2,
    Math.round(plot.taxRatePct * (1 - playerRank.taxDiscountPct / 100))
  );
  const effectivePurchasePrice = getPlotEffectivePurchasePrice(plot);
  const isNpcOwned = !plot.owned && plot.ownerType === 'npc' && Boolean(plot.ownerNpcName);
  const priceStatusBadge =
    priceStatus === 'laris'
      ? 'border-[#2c6628]/50 bg-[#e3f5df] text-[#1e5c1f]'
      : priceStatus === 'mahal'
        ? 'border-[#9c231c]/55 bg-[#fde4e2] text-[#7a1e16]'
        : 'border-[#2e86c1]/50 bg-[#e1f1fb] text-[#1b4f72]';

  const requiredRankDef = plot.requiredRank ? MERCHANT_RANK_MAP[plot.requiredRank] : null;
  const meetsRankReq = !requiredRankDef || playerWealth >= requiredRankDef.minWealth;

  const filteredBagItems = useMemo(() => {
    if (bagFilter === 'all') return bagItems;
    return bagItems.filter((it) => it.category === bagFilter);
  }, [bagItems, bagFilter]);

  useEffect(() => {
    if (filteredBagItems.length === 0) {
      setSelectedItemId(null);
      return;
    }
    if (!selectedItemId || !filteredBagItems.some((it) => it.itemId === selectedItemId)) {
      setSelectedItemId(filteredBagItems[0].itemId);
    }
  }, [filteredBagItems, selectedItemId]);

  const selectedBagItem = useMemo(
    () => filteredBagItems.find((it) => it.itemId === selectedItemId) ?? null,
    [filteredBagItems, selectedItemId]
  );

  const sameCatRivals = useMemo(
    () => rivals.filter((r) => r.specialty === plot.commodity),
    [rivals, plot.commodity]
  );
  const avgRivalMult =
    sameCatRivals.length > 0
      ? sameCatRivals.reduce((s, r) => s + r.priceMultiplier, 0) / sameCatRivals.length
      : null;

  const canLaunchPriceWar = playerWealth >= MERCHANT_RANK_MAP.pemilik_kios.minWealth;
  const priceWarFee = 120;

  const rankProgressPct = nextRank
    ? Math.max(
        0,
        Math.min(
          100,
          Math.round(
            ((playerWealth - playerRank.minWealth) /
              Math.max(1, nextRank.minWealth - playerRank.minWealth)) *
              100
          )
        )
      )
    : 100;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="parchment-panel flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl"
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
                    : isNpcOwned
                      ? 'border-[#6c3483]/45 bg-[#f2e6f7] text-[#5b2c6f]'
                      : 'border-[#9c231c]/45 bg-[#fde4e2] text-[#7a1e16]'
                }`}
              >
                {plot.owned
                  ? 'Milikmu'
                  : isNpcOwned
                    ? `Milik ${plot.ownerNpcName}`
                    : 'DIJUAL'}
              </span>
              {plot.owned && (
                <span
                  className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                    isOpen
                      ? 'border-[#2c6628]/50 bg-[#dcfce7] text-[#166534]'
                      : 'border-[#9c231c]/40 bg-[#fee2e2] text-[#991b1b]'
                  }`}
                >
                  {isOpen ? 'BUKA / AKTIF' : 'TUTUP'}
                </span>
              )}
              <span
                className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${playerRank.bg} ${playerRank.color} ${playerRank.border}`}
              >
                #{playerPosition} · {playerRank.label}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] font-semibold text-[#68482d]">
              Distrik {plot.district} · {openReason} · Pajak Efektif {effectiveTaxPct}%
              {playerRank.taxDiscountPct > 0 ? ` (-${playerRank.taxDiscountPct}%)` : ''} · Rute {routeHealth}%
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
                <div className="mb-1 font-bold text-[#2e1c10]">
                  {isNpcOwned
                    ? `Kapling Dimiliki Pedagang ${plot.ownerNpcName}`
                    : 'Akta Kapling Tanah & Bangunan Toko'}
                </div>
                <p>
                  {isNpcOwned
                    ? `Kapling ini saat ini aktif dikelola oleh ${plot.ownerNpcName}${ownerNpc ? ` (${ownerNpc.stallName}, modal ${ownerNpc.wealth.toLocaleString('id-ID')}g)` : ''}. Kamu dapat membelinya alih dengan harga premi (+15%) untuk menjadikannya tokomu sendiri.`
                    : `Beli kapling fisik ini untuk membangun toko aktif di ${plot.district}. Setelah dimiliki, kamu bisa memilih item spesifik dari tas untuk dipajang di etalase, memantau stok per barang, mengatur harga melawan pedagang rival, dan menugaskan budak/pegawai agar toko otomatis BUKA.`}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                    Kapasitas Gudang: <b>{plot.maxStock}</b>
                  </div>
                  <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                    Pajak Dasar: <b>{plot.taxRatePct}%</b>
                  </div>
                  <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                    Komoditas Utama: <b>{COMMODITY_LABELS[plot.commodity]}</b>
                  </div>
                  <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                    Koin Kamu: <b>{playerCoins}g</b>
                  </div>
                </div>
                {requiredRankDef && (
                  <div
                    className={`mt-2 flex items-center gap-2 rounded border px-2.5 py-1.5 text-[11px] font-bold ${
                      meetsRankReq
                        ? 'border-[#2c6628]/40 bg-[#e3f5df] text-[#1e5c1f]'
                        : 'border-[#9c231c]/45 bg-[#fde4e2] text-[#7a1e16]'
                    }`}
                  >
                    {meetsRankReq ? (
                      <Crown className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>
                      Syarat Izin Dagang: <b>{requiredRankDef.label}</b> (Kekayaan ≥ {requiredRankDef.minWealth}g · Saat ini {playerWealth}g)
                    </span>
                  </div>
                )}
              </div>
              <button
                type="button"
                disabled={!meetsRankReq || playerCoins < effectivePurchasePrice}
                onClick={() => engine?.buyCapitalShopPlot(plot.id)}
                className="leaf-button flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold disabled:opacity-45"
              >
                {meetsRankReq ? <Coins className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                {!meetsRankReq
                  ? `Terkunci — Butuh Peringkat ${requiredRankDef?.label}`
                  : playerCoins < effectivePurchasePrice
                    ? `Koin Kurang (${effectivePurchasePrice}g)`
                    : isNpcOwned
                      ? `Beli Alih dari ${plot.ownerNpcName} (${effectivePurchasePrice}g)`
                      : `Beli Kapling (${effectivePurchasePrice}g)`}
              </button>
            </div>
          ) : (
            <>
              {/* Tab Bar */}
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setTab('manage')}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                    tab === 'manage'
                      ? 'border-[#2f1c10] bg-[#4a311f] text-[#fdf3dc]'
                      : 'border-[#4a311f]/25 bg-[#f7ebd1] text-[#3a2415] hover:bg-[#efe0bb]'
                  }`}
                >
                  <Package className="h-3.5 w-3.5" />
                  Kelola &amp; Suplai
                </button>
                <button
                  type="button"
                  onClick={() => setTab('rivals')}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                    tab === 'rivals'
                      ? 'border-[#2f1c10] bg-[#8a5d10] text-white'
                      : 'border-[#4a311f]/25 bg-[#f7ebd1] text-[#3a2415] hover:bg-[#efe0bb]'
                  }`}
                >
                  <Trophy className="h-3.5 w-3.5" />
                  Rival &amp; Peringkat (#{playerPosition})
                </button>
              </div>

              {tab === 'manage' ? (
                <>
                  {/* Summary Strip */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-2 text-center">
                      <div className="text-[9px] font-bold text-[#6b4d34]">STOK ETALASE</div>
                      <div className="text-sm font-bold">
                        {plot.stock}/{plot.maxStock}
                      </div>
                      <div className="text-[9px] text-[#6b4d34]">{stockItems.length} jenis barang</div>
                    </div>
                    <div className="rounded-lg border border-[#966a17]/35 bg-[#fff3cf] p-2 text-center">
                      <div className="text-[9px] font-bold text-[#6e4c0e]">KAS TOKO</div>
                      <div className="flex items-center justify-center gap-1.5">
                        <span className="text-sm font-bold text-[#6e4c0e]">
                          {Math.floor(plot.cashRegister)}g
                        </span>
                        <button
                          type="button"
                          disabled={plot.cashRegister <= 0}
                          onClick={() => engine?.withdrawCapitalShopCash(plot.id)}
                          className="rounded bg-[#3b6e8c] px-1.5 py-0.5 text-[9px] font-bold text-white disabled:opacity-40"
                        >
                          Tarik
                        </button>
                      </div>
                      <div className="text-[9px] text-[#6e4c0e]/80">Total: {plot.totalRevenue ?? plot.dailyRevenue}g</div>
                    </div>
                    <div className="rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-2 text-center">
                      <div className="text-[9px] font-bold text-[#6b4d34]">OMZET / PAJAK</div>
                      <div className="text-[11px] font-bold">
                        {plot.dailyRevenue}g / {plot.dailyTaxPaid}g
                      </div>
                      {playerRank.taxDiscountPct > 0 ? (
                        <span className="mt-0.5 inline-block rounded border border-[#2f8530]/40 bg-[#e3f5df] px-1 py-0 text-[8.5px] font-bold text-[#1e5c1f]">
                          Diskon Pajak -{playerRank.taxDiscountPct}%
                        </span>
                      ) : (
                        <div className="text-[9px] text-[#6b4d34]">Tarif {effectiveTaxPct}%</div>
                      )}
                    </div>
                  </div>

                  {/* Freshness, Facade Upgrade & Price-Cut Campaign */}
                  {(() => {
                    const fresh = getStockFreshnessTier(
                      plot.stockFreshness ?? 100,
                      plot.preservedDaysLeft ?? 0
                    );
                    const facadeLv = plot.facadeLevel ?? 0;
                    const facadeNextCost = FACADE_UPGRADE_COSTS[facadeLv] ?? 0;
                    const hasFrost = bagItems.some(
                      (it) => it.itemId === 'frost_preserver_crystal' && it.count > 0
                    );
                    return (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <div className="flex flex-col justify-between gap-1 rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-2">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[9px] font-bold text-[#6b4d34]">KESEGARAN STOK</span>
                            <span
                              className={`rounded border px-1.5 py-0 text-[8.5px] font-bold ${fresh.badgeClass}`}
                            >
                              {fresh.label}
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={!hasFrost}
                            onClick={() => engine?.applyFrostPreserverToShop(plot.id)}
                            className="rounded border border-[#0ea5e9]/60 bg-[#e0f2fe] px-2 py-1 text-[9px] font-bold text-[#0369a1] hover:bg-[#bae6fd] disabled:opacity-45"
                            title="Gunakan 1 Kristal Pengawet Frost Dragon (+5 hari, harga +25%)"
                          >
                            Awetkan (Frost Crystal)
                          </button>
                        </div>

                        <div className="flex flex-col justify-between gap-1 rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-2">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[9px] font-bold text-[#6b4d34]">FASAD TOKO</span>
                            <span className="rounded border border-[#8a5d10]/35 bg-[#fdeec8] px-1.5 py-0 text-[8.5px] font-bold text-[#5c3d0c]">
                              Lv.{facadeLv}/3 · {FACADE_UPGRADE_LABELS[facadeLv]}
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={facadeLv >= 3 || playerCoins < facadeNextCost}
                            onClick={() => engine?.upgradeCapitalShopFacade(plot.id)}
                            className="rounded border border-[#8a5d10]/60 bg-[#fff3cf] px-2 py-1 text-[9px] font-bold text-[#6e4c0e] hover:bg-[#fde6a8] disabled:opacity-45"
                          >
                            {facadeLv >= 3
                              ? 'Fasad Maksimal'
                              : `Upgrade: ${FACADE_UPGRADE_LABELS[facadeLv + 1]} (${facadeNextCost}g)`}
                          </button>
                        </div>

                        <div className="flex flex-col justify-between gap-1 rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-2">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[9px] font-bold text-[#6b4d34]">PERANG HARGA</span>
                            <span className="rounded border border-[#4a311f]/25 bg-[#f7ebd1] px-1.5 py-0 text-[8.5px] font-bold text-[#4a311f]">
                              {(plot.priceCutDaysLeft ?? 0) > 0
                                ? `Aktif ${plot.priceCutDaysLeft}h (-15%)`
                                : 'Normal'}
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={playerCoins < 45}
                            onClick={() => engine?.toggleMarketPriceCut(plot.id)}
                            className="rounded border border-[#9c231c]/45 bg-[#fde8e6] px-2 py-1 text-[9px] font-bold text-[#7a1e16] hover:bg-[#fbd5d2] disabled:opacity-45"
                          >
                            Potong Harga -15% (45g · 2h)
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Active Storefront Breakdown (per item type!) */}
                  <div className="rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-3">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[11px] font-bold text-[#4a311f]">
                        <Store className="h-3.5 w-3.5 text-[#8a5d10]" />
                        Etalase / Stok Aktif Toko ({plot.stock}/{plot.maxStock})
                      </span>
                      <span className="text-[9.5px] text-[#6b4d34]">
                        Sisa ruang: <b>{shopRoom}</b> unit
                      </span>
                    </div>
                    {stockItems.length === 0 ? (
                      <div className="rounded border border-dashed border-[#4a311f]/25 bg-[#f7ebd1]/60 px-3 py-2 text-center text-[10px] italic text-[#7a5838]">
                        Etalase masih kosong. Pilih barang spesifik dari tas di bawah untuk mulai berjualan.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {stockItems.map((st) => (
                          <div
                            key={st.itemId}
                            className="flex items-center gap-2 rounded border border-[#4a311f]/20 bg-[#f7ebd1] px-2 py-1.5"
                          >
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#4a311f]/20 bg-[#fff9eb]">
                              <ItemIcon atlas={atlas} item={st.itemId} size={20} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-[10px] font-bold text-[#2f1c10]">
                                {st.name}
                              </div>
                              <div className="text-[9px] text-[#6b4d34]">
                                <b>{st.qty}x</b> · ~{st.estUnitPrice}g/u
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Anti-Ambiguous Specific Item Supply from Bag */}
                  <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-3">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[11px] font-bold text-[#4a311f]">
                        <Package className="h-3.5 w-3.5 text-[#8a5d10]" />
                        Suplai Stok Toko (Pilih Item Spesifik dari Tas)
                      </span>
                      <button
                        type="button"
                        disabled={playerCoins < order12Cost || plot.pendingOrders.length >= 3}
                        onClick={() => engine?.orderCapitalShopDelivery(plot.id, 12)}
                        className="inline-flex items-center gap-1 rounded border border-[#966a17] bg-[#fff3cf] px-2 py-1 text-[9.5px] font-bold text-[#6e4c0e] hover:bg-[#fde6a8] disabled:opacity-40"
                      >
                        <Truck className="h-3 w-3" />
                        Pesan 12x ({order12Cost}g · ETA)
                      </button>
                    </div>

                    {/* Category Filter Pills */}
                    <div className="mb-2 flex flex-wrap gap-1">
                      {(
                        [
                          { id: 'all', label: `Semua (${bagItems.reduce((a, b) => a + b.count, 0)})` },
                          { id: 'food', label: `Makanan (${inventoryCounts.food ?? 0})` },
                          { id: 'materials', label: `Bahan Baku (${inventoryCounts.materials ?? 0})` },
                          { id: 'tools', label: `Alat (${inventoryCounts.tools ?? 0})` },
                        ] as { id: BagFilter; label: string }[]
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setBagFilter(f.id)}
                          className={`rounded border px-2 py-0.5 text-[9.5px] font-bold ${
                            bagFilter === f.id
                              ? 'border-[#2f1c10] bg-[#4a311f] text-[#fdf3dc]'
                              : 'border-[#4a311f]/25 bg-white text-[#4a311f] hover:bg-[#f7ebd1]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    {/* Specific Bag Item Grid */}
                    {filteredBagItems.length === 0 ? (
                      <div className="rounded border border-dashed border-[#4a311f]/25 bg-[#f7ebd1]/50 px-3 py-3 text-center text-[10px] italic text-[#7a5838]">
                        Tidak ada barang {bagFilter === 'all' ? '' : `kategori ${COMMODITY_LABELS[bagFilter]} `}di tasmu saat ini.
                      </div>
                    ) : (
                      <div className="grid max-h-44 grid-cols-2 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-3">
                        {filteredBagItems.map((it) => {
                          const isSelected = selectedBagItem?.itemId === it.itemId;
                          return (
                            <button
                              key={it.itemId}
                              type="button"
                              onClick={() => setSelectedItemId(it.itemId)}
                              className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-colors ${
                                isSelected
                                  ? 'border-[#8a5d10] bg-[#fdeec8] ring-1 ring-[#8a5d10]/60'
                                  : 'border-[#4a311f]/20 bg-white hover:bg-[#f7ebd1]'
                              }`}
                            >
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#4a311f]/20 bg-[#fff9eb]">
                                <ItemIcon atlas={atlas} item={it.itemId} size={22} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-[10px] font-bold text-[#2f1c10]">
                                  {it.name}
                                </div>
                                <div className="text-[9px] text-[#5c4028]">
                                  Tas: <b>{it.count}</b> · ~{it.estUnitPrice}g/u
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Selected Item Action Bar */}
                    {selectedBagItem && (
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#8a5d10]/40 bg-[#fff3cf] px-2.5 py-2">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 items-center justify-center rounded border border-[#4a311f]/25 bg-white">
                            <ItemIcon atlas={atlas} item={selectedBagItem.itemId} size={20} />
                          </div>
                          <div>
                            <div className="text-[10.5px] font-bold text-[#2f1c10]">
                              {selectedBagItem.name}
                            </div>
                            <div className="text-[9px] text-[#6e4c0e]">
                              Di tas: {selectedBagItem.count} · Harga etalase ~
                              <b>{selectedBagItem.estUnitPrice}g</b>/unit
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          <button
                            type="button"
                            disabled={shopRoom <= 0 || selectedBagItem.count <= 0}
                            onClick={() =>
                              engine?.supplyCapitalShopItem(plot.id, selectedBagItem.itemId, 1)
                            }
                            className="rounded border border-[#4a311f]/35 bg-white px-2.5 py-1 text-[10px] font-bold text-[#2f1c10] hover:bg-[#f2e2bd] disabled:opacity-40"
                          >
                            +1
                          </button>
                          <button
                            type="button"
                            disabled={shopRoom <= 0 || selectedBagItem.count <= 0}
                            onClick={() =>
                              engine?.supplyCapitalShopItem(plot.id, selectedBagItem.itemId, 5)
                            }
                            className="rounded border border-[#4a311f]/35 bg-white px-2.5 py-1 text-[10px] font-bold text-[#2f1c10] hover:bg-[#f2e2bd] disabled:opacity-40"
                          >
                            +5
                          </button>
                          <button
                            type="button"
                            disabled={shopRoom <= 0 || selectedBagItem.count <= 0}
                            onClick={() =>
                              engine?.supplyCapitalShopItem(
                                plot.id,
                                selectedBagItem.itemId,
                                Math.min(shopRoom, selectedBagItem.count)
                              )
                            }
                            className="rounded border border-[#2c6628] bg-[#e3f5df] px-2.5 py-1 text-[10px] font-bold text-[#1e5c1f] hover:bg-[#cceccf] disabled:opacity-40"
                          >
                            Maks ({Math.min(shopRoom, selectedBagItem.count)})
                          </button>
                        </div>
                      </div>
                    )}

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

                  {/* Commodity Specialty & Price */}
                  <div className="rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-3">
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#4a311f]">
                        Spesialisasi Komoditas &amp; Kurva Harga Pasar
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${priceStatusBadge}`}
                        >
                          {priceStatusLabel} (×{salesFactor.toFixed(2)})
                        </span>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${trendMeta.bg} ${trendMeta.text} ${trendMeta.border}`}
                        >
                          {trendMeta.label} {deltaTxt} · Avg Pasar {marketAvgPrice}g
                        </span>
                      </div>
                    </div>
                    <div className="mb-2.5 flex flex-wrap gap-1.5">
                      {(['food', 'materials', 'tools'] as CommodityCategory[]).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() =>
                            engine?.updateCapitalShopSettings(plot.id, { commodity: cat })
                          }
                          className={`rounded border px-2.5 py-1 text-[10px] font-bold ${
                            plot.commodity === cat
                              ? 'border-[#2f1c10] bg-[#4a311f] text-[#fdf3dc]'
                              : 'border-[#4a311f]/25 bg-white text-[#4a311f]'
                          }`}
                        >
                          {COMMODITY_LABELS[cat]}
                        </button>
                      ))}
                    </div>
                    <label className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#4a311f]">
                      <span>
                        Harga Toko: <b className="text-[#2e1c10]">{unitSellPrice}g</b> (×{plot.priceMultiplier.toFixed(2)}) vs Avg{' '}
                        <b>{marketAvgPrice}g</b>
                        {avgRivalMult !== null && (
                          <span className="ml-1.5 text-[9.5px] font-normal text-[#6b4d34]">
                            · Rival ×{avgRivalMult.toFixed(2)}
                          </span>
                        )}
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
                        className="w-36 accent-[#8a5d10]"
                      />
                    </label>
                    {priceStatus === 'mahal' && (
                      <div className="mt-1.5 rounded border border-[#9c231c]/40 bg-[#fde8e6] px-2 py-1 text-[9.5px] font-semibold text-[#7a1e16]">
                        Harga di atas 125% rata-rata pasar ({Math.round(marketAvgPrice * 1.25)}g) — penjualan sangat seret/hampir nol! Turunkan harga agar laris.
                      </div>
                    )}
                    {priceStatus === 'laris' && (
                      <div className="mt-1.5 rounded border border-[#2c6628]/40 bg-[#e3f5df] px-2 py-1 text-[9.5px] font-semibold text-[#1e5c1f]">
                        Harga kompetitif di bawah/setara rata-rata pasar ({marketAvgPrice}g) — volume &amp; peluang transaksi meningkat tajam!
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
                            <option
                              key={`${st.source}::${st.entityId}`}
                              value={`${st.source}::${st.entityId}`}
                            >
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
                                  <option key={r} value={r}>
                                    {STAFF_ROLE_LABELS[r]}
                                  </option>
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
                                  <option key={sh} value={sh}>
                                    {STAFF_SHIFT_LABELS[sh]}
                                  </option>
                                ))}
                              </select>
                                <button
                                  type="button"
                                  disabled={playerCoins < 25}
                                  onClick={() => engine?.payStaffBonus(plot.id, s.id)}
                                  className="rounded border border-[#2c6628]/45 bg-[#e3f5df] px-1.5 py-0.5 text-[9px] font-bold text-[#1e5c1f] disabled:opacity-40"
                                  title="Beri bonus moral (+25 moral, naikkan efisiensi)"
                                >
                                  +Moral (25g)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => engine?.cycleStaffShift(plot.id, s.id)}
                                  className="rounded border border-[#8a5d10]/40 bg-[#fff3cf] px-1.5 py-0.5 text-[9px] font-bold text-[#6e4c0e]"
                                  title="Ganti shift kerja (pagi / malam / penuh)"
                                >
                                  Shift
                                </button>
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
              ) : (
                /* RIVALS & HIERARCHY TAB */
                <div className="flex flex-col gap-3">
                  {/* Player Hierarchy Card */}
                  <div className="rounded-lg border border-[#c99520]/60 bg-[#fff6d6] p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#6e4c0e]">
                          <Crown className="h-4 w-4 text-[#b45309]" />
                          Hierarki Perdaganganmu
                        </div>
                        <div className="mt-0.5 text-sm font-bold text-[#2e1c10]">
                          {playerRank.label}
                          <span className="ml-2 text-xs font-semibold text-[#6e4c0e]">
                            (Peringkat #{playerPosition} di Ibu Kota)
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10px] text-[#5c4028]">
                          {playerRank.permitLabel}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[9px] font-bold text-[#6e4c0e]">TOTAL KEKAYAAN</div>
                        <div className="text-base font-bold text-[#2e1c10]">
                          {playerWealth.toLocaleString('id-ID')}g
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[10px]">
                      <div className="rounded border border-[#8a5d10]/25 bg-white/80 px-2 py-1">
                        <div className="text-[8.5px] font-bold text-[#6b4d34]">DISKON PAJAK</div>
                        <div className="font-bold text-[#1e5c1f]">-{playerRank.taxDiscountPct}%</div>
                      </div>
                      <div className="rounded border border-[#8a5d10]/25 bg-white/80 px-2 py-1">
                        <div className="text-[8.5px] font-bold text-[#6b4d34]">MINAT PEMBELI</div>
                        <div className="font-bold text-[#1b4f72]">
                          +{Math.round((playerRank.demandBonus - 1) * 100)}%
                        </div>
                      </div>
                      <div className="rounded border border-[#8a5d10]/25 bg-white/80 px-2 py-1">
                        <div className="text-[8.5px] font-bold text-[#6b4d34]">PERANG HARGA</div>
                        <div className="font-bold text-[#7a1e16]">
                          {canLaunchPriceWar ? 'Tersedia (120g)' : 'Butuh Pemilik Kios'}
                        </div>
                      </div>
                    </div>

                    {nextRank ? (
                      <div className="mt-2.5">
                        <div className="mb-0.5 flex justify-between text-[9.5px] font-semibold text-[#5c4028]">
                          <span>Menuju {nextRank.label}</span>
                          <span>
                            {playerWealth.toLocaleString('id-ID')}g /{' '}
                            {nextRank.minWealth.toLocaleString('id-ID')}g ({rankProgressPct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#4a311f]/15">
                          <div
                            className="h-full bg-[#b45309] transition-all"
                            style={{ width: `${rankProgressPct}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 text-center text-[10px] font-bold text-[#6e4c0e]">
                        Kamu telah mencapai puncak hierarki saudagar Kekaisaran Aurelia!
                      </div>
                    )}
                  </div>

                  {/* Leaderboard: Player vs Active Rival Merchants */}
                  <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-3">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[11px] font-bold text-[#4a311f]">
                        <Trophy className="h-3.5 w-3.5 text-[#8a5d10]" />
                        Peringkat Pedagang Terkaya Ibu Kota
                      </span>
                      <span className="text-[9.5px] text-[#6b4d34]">
                        Perang harga memukul omzet rival selama 3 hari ({priceWarFee}g)
                      </span>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      {leaderboard.map((entry, idx) => (
                        <div
                          key={entry.id}
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-[10px] ${
                            entry.isPlayer
                              ? 'border-[#8a5d10] bg-[#fdeec8]'
                              : entry.underPriceWar
                                ? 'border-[#c4453c]/55 bg-[#fde8e6]'
                                : 'border-[#4a311f]/15 bg-[#f7ebd1]'
                          }`}
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                idx === 0
                                  ? 'bg-[#c99520] text-white'
                                  : idx === 1
                                    ? 'bg-[#8d8a84] text-white'
                                    : idx === 2
                                      ? 'bg-[#9c6334] text-white'
                                      : 'bg-[#4a311f]/15 text-[#3a2415]'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate font-bold text-[#2f1c10]">
                                  {entry.name}
                                  {entry.isPlayer ? ' (Kamu)' : ''}
                                </span>
                                <span
                                  className={`rounded border px-1 py-0 text-[8px] font-bold ${entry.rank.bg} ${entry.rank.color} ${entry.rank.border}`}
                                >
                                  {entry.rank.label}
                                </span>
                                {entry.underPriceWar && (
                                  <span className="rounded bg-[#9c231c] px-1 py-0 text-[8px] font-bold text-white">
                                    PERANG HARGA
                                  </span>
                                )}
                                {entry.hoarding && (
                                  <span className="rounded bg-[#b45309] px-1 py-0 text-[8px] font-bold text-white">
                                    HOARDING
                                  </span>
                                )}
                                {(entry.embargoDays ?? 0) > 0 && (
                                  <span className="rounded bg-[#5c2c8c] px-1 py-0 text-[8px] font-bold text-white">
                                    EMBARGO {entry.embargoDays}h
                                  </span>
                                )}
                                {(entry.boycottedDays ?? 0) > 0 && (
                                  <span className="rounded bg-[#374151] px-1 py-0 text-[8px] font-bold text-white">
                                    BOIKOT {entry.boycottedDays}h
                                  </span>
                                )}
                              </div>
                              <div className="text-[9px] text-[#5c4028]">
                                {entry.stallName}
                                {entry.specialty ? ` · ${COMMODITY_LABELS[entry.specialty]}` : ''}
                                {entry.priceMultiplier
                                  ? ` · ×${entry.priceMultiplier.toFixed(2)}`
                                  : ''}
                                {entry.stock !== undefined
                                  ? ` · Stok ${entry.stock}/${entry.maxStock ?? 0}`
                                  : ''}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="text-right">
                              <div className="font-bold text-[#2e1c10]">
                                {entry.wealth.toLocaleString('id-ID')}g
                              </div>
                              <div className="text-[8.5px] text-[#6b4d34]">
                                Omzet {entry.dailyRevenue}g/hr
                              </div>
                            </div>
                            {entry.isRival && (
                              <div className="flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  disabled={
                                    !canLaunchPriceWar ||
                                    Boolean(entry.underPriceWar) ||
                                    playerCoins < priceWarFee
                                  }
                                  onClick={() => engine?.startPriceWar(entry.id)}
                                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[#9c231c]/60 bg-[#fff5f5] px-2 py-1 text-[9px] font-bold text-[#8c1d18] hover:bg-[#fde4e2] disabled:opacity-40"
                                  title={
                                    !canLaunchPriceWar
                                      ? 'Butuh minimal peringkat Pemilik Kios'
                                      : entry.underPriceWar
                                        ? 'Rival sedang dalam perang harga'
                                        : `Luncurkan perang harga (${priceWarFee}g)`
                                  }
                                >
                                  <Swords className="h-3 w-3" />
                                  {entry.underPriceWar ? 'Aktif' : 'Perang'}
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    (entry.boycottedDays ?? 0) > 0 || playerCoins < 90
                                  }
                                  onClick={() => engine?.boycottRivalMerchant(entry.id)}
                                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[#4b5563]/60 bg-[#f3f4f6] px-2 py-1 text-[9px] font-bold text-[#1f2937] hover:bg-[#e5e7eb] disabled:opacity-40"
                                  title="Boikot lapak rival selama 3 hari (90g)"
                                >
                                  {(entry.boycottedDays ?? 0) > 0 ? 'Diboikot' : 'Boikot 90g'}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
