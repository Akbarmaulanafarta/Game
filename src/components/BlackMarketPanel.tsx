import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Coins,
  Eye,
  Handshake,
  Home,
  MapPin,
  ShieldAlert,
  ShoppingBag,
  Skull,
  Swords,
  Users,
} from 'lucide-react';
import { ITEMS } from '../game/constants';
import { getItemSellBasePrice } from '../game/blackMarket';
import type { ElariaEngine } from '../game/engine';
import type { HudSnapshot } from '../game/types';

type MarketSubTab = 'trade' | 'captives' | 'network' | 'law';

const SOURCE_LABELS: Record<string, string> = {
  goblin_raid: 'Penyerbuan Goblin',
  village_war: 'Perang Antar-Desa',
  kingdom_conflict: 'Konflik Kerajaan',
  bandit_robbery: 'Perampokan Bandit',
  world_event: 'Peristiwa Dunia',
};

const KIND_LABELS: Record<string, string> = {
  town_outskirts: 'Pinggir Kota',
  hidden_cave: 'Gua Tersembunyi',
  dungeon: 'Ruang Bawah Tanah',
  smuggler_camp: 'Kamp Penyelundup',
  goblin_territory: 'Wilayah Goblin',
};

export function BlackMarketPanel({
  hud,
  engine,
  initialSiteId,
}: {
  hud: HudSnapshot;
  engine: ElariaEngine | null;
  initialSiteId?: string | null;
}) {
  const [tab, setTab] = useState<MarketSubTab>('trade');
  const bm = hud.ecosystem?.blackMarket;
  const discoveredSites = (bm?.sites ?? []).filter((s) => s.discovered);
  const [selectedSiteId, setSelectedSiteId] = useState<string>(
    initialSiteId ?? discoveredSites[0]?.id ?? 'bm_outskirts'
  );

  useEffect(() => {
    if (initialSiteId) setSelectedSiteId(initialSiteId);
  }, [initialSiteId]);

  if (!bm) {
    return (
      <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/70 p-4 text-center text-xs text-[#63452c]">
        Data Pasar Gelap sedang disiapkan...
      </div>
    );
  }

  const isSiteBlocked = (s: NonNullable<typeof bm>['sites'][number] | undefined) =>
    Boolean(
      !s ||
        s.raidedCooldownDays > 0 ||
        s.siteStatus === 'raiding' ||
        s.siteStatus === 'ruined' ||
        s.siteStatus === 'cleaning'
    );
  const openDiscoveredSites = discoveredSites.filter((s) => !isSiteBlocked(s));
  const pickedSite = bm.sites.find((s) => s.id === selectedSiteId && s.discovered && !isSiteBlocked(s));
  const activeSite = pickedSite ?? openDiscoveredSites[0] ?? null;
  const heldCaptives = bm.captives.filter((c) => c.status === 'held' || c.status === 'escorting');
  const activeWitnesses = bm.witnesses.filter((w) => !w.reported && !w.silenced);
  const net = bm.network;
  const hideoutUpgradeCost = [180, 320, 520][net.hideoutLevel] ?? 0;

  return (
    <div className="flex flex-col gap-2.5 text-[11px] text-[#3a2415]">
      {/* Summary Header */}
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        <div className="rounded-md border border-[#4a311f]/25 bg-[#2a1d36] px-2.5 py-1.5 text-[#f0e6ff]">
          <div className="text-[9px] uppercase opacity-75">Peringkat Kriminal</div>
          <div className="font-bold text-[#d8b4fe]">{net.rank}</div>
          <div className="text-[9px] opacity-80">Rep {net.reputation} · Pengaruh {net.influence}</div>
        </div>
        <div className="rounded-md border border-[#4a311f]/25 bg-[#f7ebd1] px-2.5 py-1.5">
          <div className="text-[9px] uppercase text-[#755336]">Pasar Ditemukan</div>
          <div className="font-bold">{discoveredSites.length}/{bm.sites.length} Lokasi</div>
          <div className="text-[9px] text-[#755336]">Markas Lv.{net.hideoutLevel}</div>
        </div>
        <div className="rounded-md border border-[#4a311f]/25 bg-[#f7ebd1] px-2.5 py-1.5">
          <div className="text-[9px] uppercase text-[#755336]">Tawanan Dewasa</div>
          <div className="font-bold text-[#8c231c]">{heldCaptives.length} Aktif</div>
          <div className="text-[9px] text-[#755336]">Non-grafis · Dewasa</div>
        </div>
        <div className={`rounded-md border px-2.5 py-1.5 ${bm.bountyGold > 0 || activeWitnesses.length > 0 ? 'border-[#c4453c] bg-[#fde8e6] text-[#7a1b16]' : 'border-[#4a311f]/25 bg-[#e8f5de] text-[#265222]'}`}>
          <div className="text-[9px] uppercase opacity-80">Status Hukum</div>
          <div className="font-bold">{bm.bountyGold > 0 ? `Buronan ${bm.bountyGold}g` : 'Bersih'}</div>
          <div className="text-[9px]">Heat {bm.crimeHeat}% · {activeWitnesses.length} saksi</div>
        </div>
      </div>

      {/* Criminal Record Summary (Abductions, Slavery, Murders, Assaults) */}
      {hud.villageSummary.criminalRecord &&
        (hud.villageSummary.criminalRecord.murders > 0 ||
          hud.villageSummary.criminalRecord.abductions > 0 ||
          hud.villageSummary.criminalRecord.enslavements > 0 ||
          hud.villageSummary.criminalRecord.assaults > 0) && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#9e1c20]/40 bg-[#fde8e6] px-2.5 py-1.5 text-[10px] text-[#6b1412]">
            <span className="font-bold">
              Catatan Kriminal Desa (Buronan Lv.{hud.villageSummary.criminalRecord.wantedLevel}/5)
            </span>
            <span className="tabular-nums">
              Serang: <b>{hud.villageSummary.criminalRecord.assaults}</b> · Culik: <b>{hud.villageSummary.criminalRecord.abductions}</b> · Budak: <b>{hud.villageSummary.criminalRecord.enslavements}</b> · Bunuh: <b>{hud.villageSummary.criminalRecord.murders}</b>
            </span>
          </div>
        )}

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-1">
        {(
          [
            { id: 'trade', label: 'Pasar & Stok', icon: ShoppingBag },
            { id: 'captives', label: `Tawanan (${heldCaptives.length})`, icon: Users },
            { id: 'network', label: 'Jaringan & Markas', icon: Handshake },
            { id: 'law', label: `Saksi & Hukum (${activeWitnesses.length})`, icon: ShieldAlert },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold transition-colors ${
                tab === item.id
                  ? 'border-[#2f1c10] bg-[#4a2b66] text-white'
                  : 'border-[#4a311f]/25 bg-[#f7ebd1] text-[#3a2415] hover:bg-[#efe0bb]'
              }`}
            >
              <Icon className="h-3 w-3" />
              {item.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => engine?.discoverBlackMarketIntel()}
          className="ml-auto inline-flex items-center gap-1 rounded-md border border-[#5d3385] bg-[#e9d8fd] px-2 py-1 text-[10px] font-bold text-[#3f1c61] hover:bg-[#dec4fc]"
        >
          <Eye className="h-3 w-3" />
          Beli Info (50g)
        </button>
      </div>

      {/* Rumors Bar */}
      {bm.rumors.length > 0 && (
        <div className="rounded-md border border-[#4a311f]/20 bg-[#fff9eb] px-2.5 py-1.5 text-[10px] italic text-[#5e4129]">
          Rumor: &ldquo;{bm.rumors[0]}&rdquo;
        </div>
      )}

      {/* Night Black Market bonus banner */}
      <div
        className={`rounded-md border px-2.5 py-1.5 text-[10px] font-semibold ${
          hud.isNight
            ? 'border-[#6d28d9]/45 bg-[#2e1065] text-[#f3e8ff]'
            : 'border-[#4a311f]/20 bg-[#f7ebd1] text-[#5c4028]'
        }`}
      >
        {hud.isNight
          ? 'Jam Malam Aktif: +35% margin untuk loot bandit, barang langka & ilegal (Risiko razia Patroli meningkat jika Heat tinggi).'
          : 'Siang Hari: Bonus margin malam (+35%) untuk loot bandit & barang ilegal aktif pukul 19:00–05:00.'}
      </div>

      {/* TRADE TAB */}
      {tab === 'trade' && (
        <div className="flex flex-col gap-2">
          {/* Site selector */}
          <div className="flex flex-wrap gap-1.5">
            {bm.sites.map((s) => {
              const blocked = isSiteBlocked(s);
              const statusTag =
                s.siteStatus === 'raiding'
                  ? 'DIGEREBEK'
                  : s.siteStatus === 'cleaning'
                    ? 'DIBERSIHKAN'
                    : s.siteStatus === 'ruined' || s.raidedCooldownDays > 0
                      ? 'PUING-PUING'
                      : s.merchant.fearfulOfGuards
                        ? 'PENJAGA DEKAT'
                        : '';
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={!s.discovered || blocked}
                  onClick={() => {
                    if (!blocked) setSelectedSiteId(s.id);
                  }}
                  className={`rounded-md border px-2 py-1 text-left text-[10px] transition-colors ${
                    !s.discovered || blocked
                      ? 'cursor-not-allowed border-[#9c231c]/35 bg-[#f2e2df] text-[#7a3f3a] opacity-80'
                      : activeSite?.id === s.id
                        ? 'border-[#3e2159] bg-[#361e4d] text-[#f5ebff]'
                        : 'border-[#4a311f]/25 bg-[#fff9eb] text-[#3a2415] hover:bg-[#f2e4c7]'
                  }`}
                >
                  <div className="font-bold">
                    {s.discovered ? s.name : 'Lokasi Tersembunyi'}
                  </div>
                  <div className="text-[9px] opacity-85">
                    {s.discovered
                      ? `${KIND_LABELS[s.kind]} · (${s.mapTx},${s.mapTy})${statusTag ? ` · ${statusTag}` : ''}`
                      : 'Beli info / jelajahi'}
                  </div>
                </button>
              );
            })}
          </div>

          {!activeSite && (
            <div className="rounded-lg border border-[#9c231c]/40 bg-[#fde8e6] p-3 text-center text-[10.5px] font-semibold text-[#7a1b16]">
              Tab Pasar Gelap terkunci — seluruh pasar yang diketahui telah digerebek/menjadi puing-puing atau belum ditemukan. Tunggu lebih dari 1 hari agar pasar berpindah ke lokasi acak baru, atau beli info lokasi lain!
            </div>
          )}

          {activeSite && activeSite.discovered && (
            <div className="rounded-lg border border-[#4a311f]/30 bg-[#fff9eb] p-2.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[#4a311f]/15 pb-1.5">
                <div>
                  <div className="font-bold text-[#2f1c10]">
                    {activeSite.merchant.name} <span className="font-normal text-[#6b4d34]">— {activeSite.merchant.title}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[9px] text-[#6b4d34]">
                    <span className="inline-flex items-center gap-0.5"><MapPin className="h-2.5 w-2.5" /> ({activeSite.mapTx}, {activeSite.mapTy})</span>
                    <span>Keamanan Lv.{activeSite.securityLevel}</span>
                    <span>Heat {activeSite.heat}%</span>
                    <span>Koin Pedagang {activeSite.merchant.gold}g</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => engine?.pinWorldLocation(activeSite.mapTx, activeSite.mapTy, activeSite.name, '#c77dff')}
                    className="rounded border border-[#4a311f]/25 bg-[#f7ebd1] px-2 py-0.5 text-[9px] font-bold"
                  >
                    Pin Peta
                  </button>
                  <button
                    type="button"
                    onClick={() => engine?.attackBlackMarketMerchant(activeSite.id)}
                    className="inline-flex items-center gap-1 rounded border border-[#9c231c] bg-[#fde8e6] px-2 py-0.5 text-[9px] font-bold text-[#8c1d18]"
                  >
                    <Swords className="h-2.5 w-2.5" />
                    Serang Pedagang
                  </button>
                </div>
              </div>

              {(activeSite.raidedCooldownDays > 0 || activeSite.merchant.fearfulOfGuards || activeSite.merchant.hostile || net.hostileToPlayer) && (
                <div className="mb-2 flex items-center gap-1.5 rounded border border-[#d99b26] bg-[#fff3cf] px-2 py-1 text-[10px] font-bold text-[#754f0b]">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {activeSite.raidedCooldownDays > 0
                      ? `Ditutup ${activeSite.raidedCooldownDays} hari akibat penggerebekan penjaga!`
                      : activeSite.merchant.hostile || net.hostileToPlayer
                        ? 'Jaringan kriminal memusuhimu! Transaksi ditolak.'
                        : 'Pedagang ketakutan karena penjaga sedang berpatroli dekat sini!'}
                  </span>
                </div>
              )}

              {/* Rotating Stock */}
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {activeSite.stock.map((st) => {
                  const def = ITEMS[st.itemId];
                  const breakdown = engine?.getBlackMarketPrice(
                    activeSite.id,
                    st.basePrice,
                    st.demandMultiplier,
                    'buy',
                    st.isIllegal || st.isStolen
                  );
                  const unitPrice = breakdown?.unitPrice ?? st.basePrice;
                  const disabled =
                    st.quantity <= 0 ||
                    activeSite.raidedCooldownDays > 0 ||
                    activeSite.merchant.fearfulOfGuards ||
                    activeSite.merchant.hostile ||
                    net.hostileToPlayer ||
                    hud.coins < unitPrice;
                  return (
                    <div
                      key={st.id}
                      className="flex items-center justify-between gap-2 rounded-md border border-[#4a311f]/20 bg-[#f9efd8] px-2 py-1.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-bold text-[#2f1c10]">
                          {def?.name ?? st.itemId}
                          {st.itemId.startsWith('exotic_') && (
                            <span className="ml-1 rounded bg-[#d97706] px-1 text-[8px] text-white">LANGKA</span>
                          )}
                          {st.isStolen && (
                            <span className="ml-1 rounded bg-[#c4453c] px-1 text-[8px] text-white">CURIAN</span>
                          )}
                          {!st.isStolen && st.isIllegal && !st.itemId.startsWith('exotic_') && (
                            <span className="ml-1 rounded bg-[#5c2c8c] px-1 text-[8px] text-white">ILEGAL</span>
                          )}
                        </div>
                        <div className="text-[9px] text-[#6b4d34]">
                          Stok: {st.quantity} · Demand x{breakdown?.demandMult ?? st.demandMultiplier}
                          {breakdown && breakdown.warMult > 1 ? ` · Perang x${breakdown.warMult}` : ''}
                          {breakdown && breakdown.scarcityMult > 1 ? ` · Langka x${breakdown.scarcityMult}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => engine?.buyBlackMarketItem(activeSite.id, st.id)}
                        className={`shrink-0 rounded border px-2 py-1 text-[10px] font-bold ${
                          disabled
                            ? 'cursor-not-allowed border-[#4a311f]/15 bg-[#dfd4be] text-[#7a6855]'
                            : 'border-[#2f1c10] bg-[#4a2b66] text-white hover:bg-[#5e3882]'
                        }`}
                      >
                        {st.quantity <= 0 ? 'Habis' : `${unitPrice}g`}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Sell from Player Bag */}
              <div className="mt-2.5 border-t border-[#4a311f]/15 pt-2">
                <div className="mb-1 text-[10px] font-bold text-[#4a311f]">Jual Barang dari Tas (Harga Dinamis)</div>
                <div className="flex flex-wrap gap-1">
                  {hud.inventory
                    .map((slot, idx) => ({ slot, idx }))
                    .filter((x) => x.slot && x.slot.count > 0)
                    .slice(0, 10)
                    .map(({ slot, idx }) => {
                      if (!slot) return null;
                      const def = ITEMS[slot.item];
                      const isLootLike =
                        slot.item === 'shadow_essence' ||
                        slot.item === 'ancient_jade' ||
                        slot.item === 'shadow_relic' ||
                        slot.item === 'gold_ore' ||
                        def?.rarity === 'rare' ||
                        def?.rarity === 'epic';
                      const sellBreak = engine?.getBlackMarketPrice(
                        activeSite.id,
                        getItemSellBasePrice(slot.item),
                        1.05,
                        'sell',
                        isLootLike
                      );
                      const baseSell = sellBreak?.unitPrice ?? def?.sellPrice ?? 10;
                      const nightBoosted = hud.isNight && isLootLike;
                      const sellPrice = nightBoosted ? Math.round(baseSell * 1.35) : baseSell;
                      return (
                        <button
                          key={`${slot.item}_${idx}`}
                          type="button"
                          onClick={() => engine?.sellBlackMarketItem(activeSite.id, idx)}
                          className={`rounded border px-1.5 py-0.5 text-[9px] font-semibold hover:bg-[#f0e2c0] ${
                            nightBoosted
                              ? 'border-[#7c3aed]/50 bg-[#f5f3ff]'
                              : 'border-[#4a311f]/25 bg-[#fffdf5]'
                          }`}
                        >
                          {def?.name ?? slot.item} ({slot.count}) →{' '}
                          <span className="font-bold text-[#2f6e27]">
                            +{sellPrice}g{nightBoosted ? ' (Malam)' : ''}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CAPTIVES TAB */}
      {tab === 'captives' && (
        <div className="flex flex-col gap-2">
          <div className="rounded-md border border-[#4a311f]/20 bg-[#f7ebd1] px-2.5 py-1.5 text-[10px] text-[#593c26]">
            Seluruh tawanan adalah <b>NPC dewasa/tetua</b> dari konflik dunia (non-grafis). Kamu bisa membebaskan, menebus, bernegosiasi, membantu kabur, mengantar pulang, atau bertransaksi di pasar gelap (berisiko saksi & reputasi).
          </div>
          {heldCaptives.length === 0 ? (
            <div className="rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-4 text-center text-[11px] text-[#6b4d34]">
              Tidak ada tawanan aktif saat ini.
            </div>
          ) : (
            heldCaptives.map((c) => (
              <div key={c.id} className="rounded-lg border border-[#4a311f]/30 bg-[#fff9eb] p-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#2f1c10]">
                      {c.name}{' '}
                      <span className="rounded bg-[#e6dac3] px-1 text-[9px] font-semibold text-[#543a24]">
                        {c.ageStage === 'elder' ? 'Tetua' : 'Dewasa'}
                      </span>{' '}
                      <span className="rounded bg-[#4a2b66] px-1 text-[9px] text-white">
                        {SOURCE_LABELS[c.source] ?? c.source}
                      </span>
                    </div>
                    <div className="text-[9px] text-[#6b4d34]">
                      Asal: {c.originName} · Ditahan: {c.captorLabel} · Status: <b>{c.status === 'escorting' ? 'Siap Diantar ke Keluarga' : 'Ditahan'}</b>
                    </div>
                    <div className="mt-0.5 text-[10px] italic text-[#523723]">{c.familyNote}</div>
                  </div>
                  <div className="text-right text-[9px] text-[#6b4d34]">
                    <div>Tebusan: <b>{c.ransomGold}g</b></div>
                    <div>Pasar Gelap: <b>{c.blackMarketValue}g</b></div>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {c.status === 'held' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => engine?.interactMarketCaptive(c.id, 'free')}
                        className="rounded border border-[#2c6628] bg-[#e8f5de] px-2 py-0.5 text-[9px] font-bold text-[#214f1e]"
                      >
                        Bebaskan (18 Stam)
                      </button>
                      <button
                        type="button"
                        onClick={() => engine?.interactMarketCaptive(c.id, 'ransom')}
                        className="rounded border border-[#966a17] bg-[#fff3cf] px-2 py-0.5 text-[9px] font-bold text-[#6e4c0e]"
                      >
                        Tebus ({c.ransomGold}g)
                      </button>
                      <button
                        type="button"
                        onClick={() => engine?.interactMarketCaptive(c.id, 'negotiate')}
                        className="rounded border border-[#22666b] bg-[#e6f7f5] px-2 py-0.5 text-[9px] font-bold text-[#17484d]"
                      >
                        Negosiasi
                      </button>
                      <button
                        type="button"
                        onClick={() => engine?.interactMarketCaptive(c.id, 'escape')}
                        className="rounded border border-[#4f3b70] bg-[#efe6fc] px-2 py-0.5 text-[9px] font-bold text-[#372554]"
                      >
                        Bantu Kabur (24 Stam)
                      </button>
                      <button
                        type="button"
                        onClick={() => engine?.interactMarketCaptive(c.id, 'trade_black_market')}
                        className="rounded border border-[#8c1d18] bg-[#fde8e6] px-2 py-0.5 text-[9px] font-bold text-[#7a1612]"
                      >
                        Jual di Pasar Gelap (+{c.blackMarketValue}g)
                      </button>
                      <button
                        type="button"
                        onClick={() => engine?.interactMarketCaptive(c.id, 'buy_slave')}
                        className="rounded border border-[#6b21a8] bg-[#f3e8ff] px-2 py-0.5 text-[9px] font-bold text-[#581c87]"
                      >
                        Beli Budak ({Math.max(90, Math.round(c.blackMarketValue * 1.15))}g)
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => engine?.interactMarketCaptive(c.id, 'escort')}
                      className="rounded border border-[#2c6628] bg-[#4f8c46] px-2.5 py-1 text-[10px] font-bold text-white"
                    >
                      Antar Kembali ke Keluarga (+16 Rep, +65g)
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* NETWORK & HIDEOUT TAB */}
      {tab === 'network' && (
        <div className="flex flex-col gap-2.5">
          {/* Faction Relations */}
          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div className="mb-1.5 text-[10px] font-bold text-[#2f1c10]">Hubungan Jaringan Kriminal</div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5 text-[9px]">
              {Object.entries(net.factionRelations).map(([k, v]) => (
                <div key={k} className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1 text-center">
                  <div className="uppercase opacity-75">{k.replace('_', ' ')}</div>
                  <div className={`font-bold ${v >= 0 ? 'text-[#2b6b28]' : 'text-[#9c231c]'}`}>{v}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Hideout */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div className="flex items-center gap-2">
              <Home className="h-4 w-4 text-[#5d3385]" />
              <div>
                <div className="font-bold">Markas Persembunyian (Lv.{net.hideoutLevel}/3)</div>
                <div className="text-[9px] text-[#6b4d34]">
                  Koordinat ({net.hideoutTx}, {net.hideoutTy}) · Diskon -{net.hideoutLevel * 4}% · Penghindaran saksi +{net.hideoutLevel * 10}% · +{net.hideoutLevel * 20}g/hari
                </div>
              </div>
            </div>
            {net.hideoutLevel < 3 ? (
              <button
                type="button"
                onClick={() => engine?.upgradeCriminalHideout()}
                className="rounded border border-[#2f1c10] bg-[#4a2b66] px-2.5 py-1 text-[10px] font-bold text-white"
              >
                Upgrade ({hideoutUpgradeCost}g)
              </button>
            ) : (
              <span className="rounded bg-[#e8f5de] px-2 py-0.5 text-[9px] font-bold text-[#2b6b28]">MAKSIMAL</span>
            )}
          </div>

          {/* Smuggler Trade Routes */}
          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div className="mb-1.5 text-[10px] font-bold text-[#2f1c10]">Jalur Perdagangan Ilegal</div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              {net.smugglerRoutes.map((r) => (
                <div key={r.id} className="rounded border border-[#4a311f]/20 bg-[#f7ebd1] p-2">
                  <div className="font-bold">{r.name}</div>
                  <div className="text-[9px] text-[#6b4d34]">{r.fromLabel} ↔ {r.toLabel}</div>
                  <div className="mt-1 text-[9px]">+{r.dailyIncome}g/hari · Heat +{r.riskHeat}</div>
                  {r.controlled ? (
                    <div className="mt-1 text-[9px] font-bold text-[#2b6b28]">Dikuasai</div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => engine?.claimSmugglerRoute(r.id)}
                      className="mt-1 rounded bg-[#4a2b66] px-2 py-0.5 text-[9px] font-bold text-white"
                    >
                      Kuasai ({r.unlockCost}g)
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Criminal Jobs */}
          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div className="mb-1.5 text-[10px] font-bold text-[#2f1c10]">Kontrak & Pekerjaan Kriminal</div>
            <div className="flex flex-col gap-1.5">
              {net.jobs.map((j) => (
                <div key={j.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#4a311f]/20 bg-[#f7ebd1] px-2.5 py-1.5">
                  <div>
                    <div className="font-bold">{j.title}</div>
                    <div className="text-[9px] text-[#6b4d34]">{j.description}</div>
                    <div className="text-[9px] text-[#4a2b66]">Hadiah: +{j.rewardGold}g, +{j.rewardInfluence} pengaruh</div>
                  </div>
                  {j.completed ? (
                    <span className="rounded bg-[#e8f5de] px-2 py-0.5 text-[9px] font-bold text-[#2b6b28]">Selesai</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => engine?.completeCriminalJob(j.id)}
                      className="rounded border border-[#2f1c10] bg-[#4f8c46] px-2 py-1 text-[9px] font-bold text-white"
                    >
                      Selesaikan
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* LAW, WITNESSES & ARREST TAB */}
      {tab === 'law' && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#c4453c]/50 bg-[#fde8e6] p-2.5 text-[#5c1814]">
            <div>
              <div className="flex items-center gap-1.5 font-bold">
                <Skull className="h-4 w-4 text-[#c4453c]" />
                <span>Buronan: {bm.bountyGold}g · Heat Kejahatan: {bm.crimeHeat}% · Penangkapan: {bm.arrestsCount}x</span>
              </div>
              <div className="text-[9px] opacity-85">
                Tindakan ilegal yang terlihat saksi tidak langsung tersebar — saksi butuh waktu melapor ke penjaga kota.
              </div>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => engine?.bribeGuard()}
                className="inline-flex items-center gap-1 rounded border border-[#966a17] bg-[#fff3cf] px-2 py-1 text-[10px] font-bold text-[#6e4c0e]"
              >
                <Coins className="h-3 w-3" />
                Suap Penjaga ({Math.max(60, Math.round(bm.bountyGold * 0.85))}g)
              </button>
              <button
                type="button"
                onClick={() => engine?.handlePlayerArrest()}
                className="rounded border border-[#8c1d18] bg-[#c4453c] px-2 py-1 text-[10px] font-bold text-white"
              >
                Serahkan Diri / Denda
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div className="mb-1.5 text-[10px] font-bold">Catatan Saksi & Laporan NPC</div>
            {bm.witnesses.length === 0 ? (
              <div className="text-[10px] text-[#6b4d34]">Belum ada saksi kejahatan yang tercatat.</div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {bm.witnesses.map((w) => (
                  <div key={w.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1.5">
                    <div>
                      <div className="font-bold">
                        {w.witnessName}{' '}
                        <span className="text-[9px] font-normal text-[#6b4d34]">({w.description})</span>
                      </div>
                      <div className="text-[9px]">
                        {w.silenced ? (
                          <span className="font-bold text-[#4a2b66]">Dibungkam</span>
                        ) : w.reported ? (
                          <span className="font-bold text-[#9c231c]">Dilaporkan (+{w.bountyAmount}g)</span>
                        ) : (
                          <span className="font-bold text-[#b86b00]">Melapor dalam {Math.ceil(w.reportTimer)} dtk...</span>
                        )}
                      </div>
                    </div>
                    {!w.reported && !w.silenced && (
                      <button
                        type="button"
                        onClick={() => engine?.bribeGuard(w.id)}
                        className="rounded bg-[#4a2b66] px-2 py-0.5 text-[9px] font-bold text-white"
                      >
                        Bungkam ({45 + w.severity * 25}g)
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
