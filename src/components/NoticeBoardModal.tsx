import { useState } from 'react';
import {
  Coins,
  Crown,
  Flame,
  ScrollText,
  ShieldAlert,
  Skull,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { ITEMS, TILE_SIZE } from '../game/constants';
import type { ElariaEngine } from '../game/engine';
import type { HudSnapshot, ItemId } from '../game/types';
import { FESTIVAL_OFFERS } from '../game/villageExtras';
import { EcosystemPanel } from './EcosystemPanel';

type BoardTab = 'ringkasan' | 'aktivitas' | 'arsip';

export function NoticeBoardModal({
  hud,
  engine,
  landmarkId,
  onClose,
}: {
  hud: HudSnapshot;
  engine: ElariaEngine | null;
  landmarkId: string;
  onClose: () => void;
}) {
  const [boardTab, setBoardTab] = useState<BoardTab>('ringkasan');
  const [selectedPlotId, setSelectedPlotId] = useState<string>('');
  const [selectedShopItem, setSelectedShopItem] = useState<ItemId>('wood');
  const [shopQty, setShopQty] = useState<number>(3);
  const [selectedTargetKey, setSelectedTargetKey] = useState<string>('');
  const [tradeItem, setTradeItem] = useState<ItemId>('wood');
  const [tradeQty, setTradeQty] = useState<number>(4);
  const [tradeSide, setTradeSide] = useState<'buy' | 'sell'>('sell');
  const eco = hud.ecosystem;
  const emp = eco?.empire;
  const bm = eco?.blackMarket;
  const vs = hud.villageSummary;
  const crim = vs.criminalRecord;
  const bandits = hud.banditSummary;

  const activeDragons = eco?.dragons.filter((d) => d.state === 'attacking' || d.state !== 'dead') ?? [];
  const attackingDragon = eco?.activeDragonDisasterId
    ? eco.dragons.find((d) => d.id === eco.activeDragonDisasterId)
    : undefined;
  const raidTribe = eco?.activeRaidTribeId
    ? eco.goblinTribes.find((t) => t.id === eco.activeRaidTribeId)
    : undefined;
  const activeCaptives = eco?.captives.filter((c) => !c.rescued).length ?? 0;

  // Notice board daily supply contract (synced with engine guard_post landmark)
  const reqItem = hud.noticeBoardContract?.item ?? 'wood';
  const reqQty = hud.noticeBoardContract?.qty ?? 6;
  const reqReward = hud.noticeBoardContract?.rewardGold ?? 36;
  const contractDoneToday = Boolean(hud.noticeBoardContractDoneToday);
  const ownedReq = hud.inventory.reduce((sum, s) => sum + (s && s.item === reqItem ? s.count : 0), 0);

  // Corrupt officials highlight
  const corruptOfficials = (emp?.officials ?? [])
    .filter((o) => o.corruption >= 45)
    .sort((a, b) => b.corruption - a.corruption)
    .slice(0, 4);

  // Heroes & notable characters
  const honorState = eco?.livingWorld?.honors;
  const notableEvents = eco?.events ?? [];
  const deathEvents = notableEvents.filter((e) =>
    /mati|tewas|wafat|gugur|pemakaman|makam|dead|died|slain|kill|murder|funeral/i.test(`${e.title} ${e.detail}`)
  );
  const crimeEvents = notableEvents.filter((e) =>
    /bandit|curi|rampok|buron|kriminal|kejahatan|bunuh|wanted|crime|thief|raid|arrest|jail|korup/i.test(
      `${e.title} ${e.detail}`
    )
  );
  const heroEvents = notableEvents.filter((e) =>
    /pahlawan|hero|juara|legenda|anugerah|honor/i.test(`${e.title} ${e.detail}`)
  );
  const wantedFactions = (eco?.livingWorld?.factions ?? [])
    .filter((f) => f.bountyGold > 0)
    .slice(0, 5);
  const deadWorldNpcs = (eco?.livingWorld?.worldPopulation?.npcs ?? []).filter((n) => !n.alive).length;

  const playerWanted = Math.max(crim?.wantedLevel ?? 0, emp?.law.wantedLevel ?? 0);
  const playerBounty = bm?.bountyGold ?? 0;
  const carpenter = hud.villagersList.find((v) => v.profession === 'carpenter');
  const mason = hud.villagersList.find((v) => v.profession === 'mason');

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#18100a]/70 p-2.5 backdrop-blur-[1px] sm:p-4"
      onClick={onClose}
    >
      <div
        className="parchment-panel flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border-2 border-[#4a311f] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#4a311f]/40 bg-[#4a2f1d] px-4 py-2.5 text-[#fff4d4]">
          <div className="flex items-center gap-2">
            <ScrollText className="h-4 w-4 text-[#f5c85b]" />
            <div>
              <h2 className="font-pixel text-xs tracking-wide sm:text-sm">PAPAN PENGUMUMAN DESA ELARIA</h2>
              <p className="text-[10px] text-[#e6d2aa]">
                Hari {hud.day} · {hud.season} · Pusat Berita, Buronan, Ekonomi & Kebijakan Kekaisaran
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup Papan Pengumuman"
            onClick={onClose}
            className="rounded-md bg-white/10 p-1 text-[#fff4d4] hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-1.5 border-b border-[#4a311f]/20 bg-[#efe0bf] px-3 py-2">
          <button
            type="button"
            onClick={() => setBoardTab('ringkasan')}
            className={`rounded-md border px-3 py-1 text-[11px] font-bold transition-colors ${
              boardTab === 'ringkasan'
                ? 'border-[#2f1c10] bg-[#4a2f1d] text-[#fff4d4]'
                : 'border-[#4a311f]/25 bg-[#fff8e6] text-[#4a311f] hover:bg-[#f5e7c4]'
            }`}
          >
            Buletin & Papan Buronan
          </button>
          <button
            type="button"
            onClick={() => setBoardTab('aktivitas')}
            className={`rounded-md border px-3 py-1 text-[11px] font-bold transition-colors ${
              boardTab === 'aktivitas'
                ? 'border-[#2f1c10] bg-[#4a2f1d] text-[#fff4d4]'
                : 'border-[#4a311f]/25 bg-[#fff8e6] text-[#4a311f] hover:bg-[#f5e7c4]'
            }`}
          >
            Kontrak, Festival & Layanan Desa
          </button>
          <button
            type="button"
            onClick={() => setBoardTab('arsip')}
            className={`rounded-md border px-3 py-1 text-[11px] font-bold transition-colors ${
              boardTab === 'arsip'
                ? 'border-[#2f1c10] bg-[#4a2f1d] text-[#fff4d4]'
                : 'border-[#4a311f]/25 bg-[#fff8e6] text-[#4a311f] hover:bg-[#f5e7c4]'
            }`}
          >
            Arsip Dunia, Faksi & Kekaisaran
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {boardTab === 'ringkasan' ? (
            <div className="flex flex-col gap-3">
              {/* Kontrak Harian */}
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border-2 p-2.5 ${
                  contractDoneToday
                    ? 'border-[#4f8c46]/45 bg-[#eef8eb]'
                    : 'border-[#b5842a]/60 bg-[#fff3cf]'
                }`}
              >
                <div className="min-w-0">
                  <div className={`text-[11px] font-bold ${contractDoneToday ? 'text-[#285e22]' : 'text-[#5c3d0c]'}`}>
                    Kontrak Suplai Pos Jaga {contractDoneToday ? '· Selesai Hari Ini' : ''}
                  </div>
                  <div className={`text-[10px] ${contractDoneToday ? 'text-[#396e32]' : 'text-[#6e4c14]'}`}>
                    {contractDoneToday
                      ? 'Terima kasih! Cek tab "Kontrak, Festival & Layanan Desa" untuk kontrak harian lainnya.'
                      : `Setor ${reqQty} ${ITEMS[reqItem]?.name ?? reqItem} (punya ${ownedReq}) untuk ${reqReward}g & +3 Reputasi desa.`}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={contractDoneToday}
                  onClick={() => engine?.completeNoticeBoardContract(landmarkId)}
                  className={`rounded-md border px-3 py-1.5 text-[11px] font-bold ${
                    contractDoneToday
                      ? 'cursor-not-allowed border-[#4f8c46]/30 bg-[#9ec298] text-[#23451e]'
                      : 'border-[#5c3d0c]/40 bg-[#4f8c46] text-white hover:bg-[#3f7537]'
                  }`}
                >
                  {contractDoneToday ? 'Selesai Hari Ini' : 'Serahkan Suplai'}
                </button>
              </div>

              {/* Grid: Kriminal & Wanted + Makhluk Menyerang */}
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {/* Kriminal & Wanted */}
                <div className="rounded-lg border-2 border-[#b8443d]/45 bg-[#fff0ee] p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-[#7d1f19]">
                    <ShieldAlert className="h-3.5 w-3.5 text-[#c43a31]" />
                    <span>Kriminal & Daftar Buronan (Wanted)</span>
                  </div>
                  <div className="space-y-1 text-[10px] text-[#4f201d]">
                    <div>
                      Statusmu:{' '}
                      <strong className={playerWanted > 0 || playerBounty > 0 ? 'text-[#b82520]' : 'text-[#285e22]'}>
                        {playerWanted > 0 || playerBounty > 0
                          ? `BURONAN Lv.${playerWanted}/5${playerBounty > 0 ? ` · Imbalan ${playerBounty}g` : ''}`
                          : 'Bersih / Warga Taat'}
                      </strong>
                    </div>
                    {emp?.law.playerPrison.jailed && (
                      <div className="font-bold text-[#9e1d16]">
                        Hukuman penjara aktif: {emp.law.playerPrison.remainingDays} hari · Denda {emp.law.playerPrison.fineAmount}g
                      </div>
                    )}
                    <div>
                      Bandit aktif: <strong>{bandits?.units.length ?? 0}</strong> · Karavan dirampok:{' '}
                      <strong>{bandits?.totalCaravansRaided ?? 0}</strong> · Bandit dikalahkan:{' '}
                      <strong>{bandits?.totalBanditsDefeated ?? 0}</strong>
                    </div>
                    {wantedFactions.length > 0 && (
                      <div className="mt-1 rounded border border-[#b8443d]/25 bg-white/60 p-1.5">
                        <div className="font-bold text-[#7d1f19]">Sayembara Buronan Faksi (Imbalan):</div>
                        {wantedFactions.map((f) => (
                          <div key={f.id} className="flex justify-between gap-2">
                            <span className="truncate">{f.name} ({f.leader})</span>
                            <span className="shrink-0 font-bold text-[#b82520]">{f.bountyGold}g</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {crimeEvents.slice(0, 2).map((ev, i) => (
                      <div key={`cr-${i}`} className="rounded bg-white/55 px-1.5 py-1 text-[9.5px]">
                        <strong>{ev.title}</strong> (Hari {ev.day}): {ev.detail}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Makhluk Menyerang & Ancaman */}
                <div className="rounded-lg border-2 border-[#c26d29]/45 bg-[#fff5e8] p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-[#75380d]">
                    <Flame className="h-3.5 w-3.5 text-[#d95b26]" />
                    <span>Makhluk Menyerang & Ancaman</span>
                  </div>
                  <div className="space-y-1 text-[10px] text-[#4f2c12]">
                    {eco?.panicMode ? (
                      <div className="font-bold text-[#b82520]">
                        DARURAT: {eco.panicReason || 'Ancaman besar terdeteksi di sekitar desa!'}
                      </div>
                    ) : (
                      <div className="font-semibold text-[#2d6625]">Situasi saat ini relatif aman.</div>
                    )}
                    <div>
                      Naga hidup: <strong>{activeDragons.length}/6</strong>
                      {attackingDragon ? (
                        <span className="ml-1 font-bold text-[#b82520]">· {attackingDragon.name} sedang menyerang!</span>
                      ) : null}
                    </div>
                    {raidTribe && (
                      <div className="font-bold text-[#b82520]">Serangan Goblin: {raidTribe.name}!</div>
                    )}
                    {hud.ogreVillageState?.warActive && (
                      <div className="font-bold text-[#9c2a1b]">Perang Desa Ogre sedang berlangsung!</div>
                    )}
                    <div>
                      Tahanan Goblin: <strong>{activeCaptives}</strong>
                    </div>
                    {eco?.activeMythicKinds && eco.activeMythicKinds.length > 0 && (
                      <div className="rounded bg-white/55 px-1.5 py-1 text-[9.5px]">
                        Ancaman Mistis aktif: {eco.activeMythicKinds.join(', ')}.
                      </div>
                    )}
                  </div>
                </div>

                {/* Ekonomi Desa & Profesi Pengrajin */}
                <div className="rounded-lg border border-[#4a311f]/30 bg-[#fffaf0] p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-[#3a2415]">
                    <Coins className="h-3.5 w-3.5 text-[#c28b29]" />
                    <span>Ekonomi Desa Elaria</span>
                  </div>
                  <div className="space-y-1 text-[10px] text-[#4f351f]">
                    <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 font-semibold">
                      <span>Kas: {vs.gold}g</span>
                      <span>Kayu: {vs.wood}</span>
                      <span>Papan: {vs.planks}</span>
                      <span>Batu: {vs.stone}</span>
                      <span>Besi: {vs.iron}</span>
                      <span>Pangan: {vs.food}</span>
                    </div>
                    <div>
                      Reputasi: <strong>{vs.reputation}/100</strong> · Level Desa: <strong>{vs.level}</strong> ·
                      Jalan rusak: <strong>{hud.roadNetwork?.damagedSegments ?? 0}</strong>
                    </div>
                    <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1]/70 px-1.5 py-1 text-[9.5px]">
                      Tukang Kayu: <strong>{carpenter?.name ?? '—'}</strong> · Tukang Batu:{' '}
                      <strong>{mason?.name ?? '—'}</strong> (temui langsung di desa untuk membeli bangunan/alat!)
                    </div>
                    {vs.localEconomy?.recentRumor && (
                      <div className="italic text-[#63452c]">“{vs.localEconomy.recentRumor}”</div>
                    )}
                  </div>
                </div>

                {/* Kebijakan Kekaisaran, Ekonomi Kaisar & Korupsi */}
                <div className="rounded-lg border border-[#4a311f]/30 bg-[#f7f2ff] p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-[#3d2666]">
                    <Crown className="h-3.5 w-3.5 text-[#7c4dcc]" />
                    <span>Kekaisaran, Kebijakan & Korupsi</span>
                  </div>
                  <div className="space-y-1 text-[10px] text-[#352352]">
                    {emp ? (
                      <>
                        <div>
                          <strong>{emp.name}</strong> · Status Desa:{' '}
                          <strong className="uppercase">{emp.villageStatus}</strong>
                        </div>
                        <div>
                          Pajak: <strong>{emp.taxRate}%</strong> (Tagihan: {emp.taxDueGold}g, jatuh tempo Hari {emp.nextTaxDay})
                        </div>
                        <div>
                          Keadilan: <strong>{emp.justiceScore}/100</strong> ·{' '}
                          <span className={emp.corruptionScore >= 50 ? 'font-bold text-[#b82520]' : ''}>
                            Korupsi: <strong>{emp.corruptionScore}/100</strong>
                          </span>
                        </div>
                        <div>
                          Omzet Dagang Ibukota: <strong>{emp.capitalEconomy?.playerTotalRevenue ?? 0}g</strong> ·{' '}
                          Perang aktif: <strong>{emp.politics.activeWars.length}</strong>
                        </div>
                        {emp.emperorCycle && (
                          <div>
                            Watak Kaisar: <strong>{emp.emperorCycle.personality}</strong> · Risiko Kudeta:{' '}
                            <strong>{emp.emperorCycle.coupRisk}%</strong> · Krisis:{' '}
                            <strong>{emp.politics.crisis}</strong>
                          </div>
                        )}
                        {corruptOfficials.length > 0 && (
                          <div className="mt-1 rounded border border-[#7c4dcc]/25 bg-white/70 p-1.5 text-[9.5px]">
                            <div className="font-bold text-[#7d1f19]">Pejabat Terindikasi Korupsi:</div>
                            {corruptOfficials.map((o) => (
                              <div key={o.id} className="flex justify-between gap-2">
                                <span className="truncate">{o.name} ({o.role})</span>
                                <span className="font-bold text-[#b82520]">{o.corruption}%</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {emp.cityRumors && emp.cityRumors.length > 0 && (
                          <div className="italic text-[#533d78]">“{emp.cityRumors[0]}”</div>
                        )}
                      </>
                    ) : (
                      <div>Laporan kekaisaran belum tersedia.</div>
                    )}
                  </div>
                </div>

                {/* Pahlawan & Pahlawan Biasa */}
                <div className="rounded-lg border border-[#4a311f]/30 bg-[#eef8ec] p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-[#22541d]">
                    <Swords className="h-3.5 w-3.5 text-[#3e8537]" />
                    <span>Pahlawan & Tokoh Ternama</span>
                  </div>
                  <div className="space-y-1 text-[10px] text-[#284724]">
                    <div>
                      Kehormatan Kekaisaran:{' '}
                      <strong>
                        {honorState?.activeTitle ?? 'Warga Biasa'}
                      </strong>
                    </div>
                    {hud.fiveGodsTitle && (
                      <div>
                        Gelarmu: <strong>{hud.fiveGodsTitle}</strong>
                      </div>
                    )}
                    <div>
                      Makam Pahlawan di Desa: <strong>{vs.heroGravesCount ?? 0}</strong> · Penjaga Desa:{' '}
                      <strong>{vs.guardCount}</strong> · Guardian: <strong>{vs.guardianCount}</strong>
                    </div>
                    {heroEvents.slice(0, 2).map((ev, i) => (
                      <div key={`hr-${i}`} className="rounded bg-white/60 px-1.5 py-1 text-[9.5px]">
                        <strong>{ev.title}</strong>: {ev.detail}
                      </div>
                    ))}
                    {eco?.livingWorld?.kingdoms && eco.livingWorld.kingdoms.length > 0 && (
                      <div className="rounded bg-white/60 px-1.5 py-1 text-[9.5px]">
                        Kerajaan tetangga aktif: {eco.livingWorld.kingdoms.length} kerajaan.
                      </div>
                    )}
                  </div>
                </div>

                {/* Kematian NPC & Pemakaman */}
                <div className="rounded-lg border border-[#4a311f]/30 bg-[#f2f0eb] p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-[#3b3730]">
                    <Skull className="h-3.5 w-3.5 text-[#5c564b]" />
                    <span>Kematian NPC & Kabar Duka</span>
                  </div>
                  <div className="space-y-1 text-[10px] text-[#454038]">
                    <div>
                      Total makam di Desa Elaria: <strong>{vs.cemeteryCount ?? 0}</strong>
                      {vs.heroGravesCount ? ` (${vs.heroGravesCount} makam pahlawan)` : ''}
                      {deadWorldNpcs > 0 ? ` · NPC dunia gugur: ${deadWorldNpcs}` : ''}
                    </div>
                    {vs.activeFuneralMessage && (
                      <div className="rounded bg-white/70 px-1.5 py-1 font-semibold text-[#5c2b26]">
                        {vs.activeFuneralMessage}
                      </div>
                    )}
                    {deathEvents.length > 0 ? (
                      deathEvents.slice(0, 3).map((ev, i) => (
                        <div key={`dt-${i}`} className="rounded bg-white/65 px-1.5 py-1 text-[9.5px]">
                          <strong>{ev.title}</strong> (Hari {ev.day}): {ev.detail}
                        </div>
                      ))
                    ) : (
                      <div className="text-[#696256]">Belum ada kabar duka terbaru hari ini.</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Kronik Terbaru */}
              <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-[#3a2415]">
                  <Sparkles className="h-3.5 w-3.5 text-[#c28b29]" />
                  <span>Warta Dunia Terbaru</span>
                </div>
                <div className="flex max-h-40 flex-col gap-1 overflow-y-auto pr-1">
                  {notableEvents.length === 0 ? (
                    <p className="text-[10px] text-[#7a5b40]">Belum ada berita dunia terbaru.</p>
                  ) : (
                    notableEvents.slice(0, 8).map((ev, idx) => (
                      <div
                        key={ev.id ? `${ev.id}-${idx}` : `nb-${ev.day}-${idx}`}
                        className="rounded border border-[#4a311f]/15 bg-[#f7ebd1]/70 px-2 py-1 text-[10px]"
                      >
                        <div className="flex items-center justify-between gap-2 font-bold text-[#2f1c10]">
                          <span>{ev.title}</span>
                          <span className="text-[9px] text-[#7a5b40]">Hari {ev.day}</span>
                        </div>
                        <p className="text-[#543a24]">{ev.detail}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : boardTab === 'aktivitas' ? (
            <div className="flex flex-col gap-3">
              {/* Pencahayaan Malam Desa */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#4a311f]/30 bg-[#f5efe1] p-2.5">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#3a2415]">Pencahayaan Malam Desa</div>
                  <div className="text-[10px] text-[#5e422c]">
                    Mode sekarang:{' '}
                    <strong>{hud.villageExtras?.dimVillageLights !== false ? 'Lembut & Hangat' : 'Terang'}</strong>.
                    Lampu & obor di luar juga bisa dinyalakan/dimatikan langsung dengan tombol USE.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => engine?.toggleVillageDimLights()}
                  className="rounded-md border border-[#4a311f]/35 bg-[#4a2f1d] px-3 py-1.5 text-[11px] font-bold text-[#fff4d4] hover:bg-[#382315]"
                >
                  {hud.villageExtras?.dimVillageLights !== false ? 'Ubah ke Terang' : 'Ubah ke Lembut'}
                </button>
              </div>

              {/* Kontrak Harian & Sayembara */}
              <div className="rounded-lg border-2 border-[#b5842a]/55 bg-[#fff7df] p-3">
                <div className="mb-2 text-[11px] font-bold text-[#5c3d0c]">
                  Kontrak & Sayembara Harian (Selesai: {hud.villageExtras?.totalContractsDone ?? 0})
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(hud.villageExtras?.contracts ?? []).map((ct) => {
                    const owned = ct.reqItem
                      ? hud.inventory.reduce((s, slot) => s + (slot && slot.item === ct.reqItem ? slot.count : 0), 0)
                      : ct.progress;
                    const ready = !ct.completed && owned >= ct.reqQty;
                    return (
                      <div
                        key={ct.id}
                        className="flex flex-col justify-between gap-2 rounded-md border border-[#4a311f]/20 bg-white/75 p-2 text-[10px]"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 font-bold text-[#3a2415]">
                            <span>{ct.title}</span>
                            <span className="text-[#9e6f14]">
                              +{ct.rewardGold}g · +{ct.rewardRep} Rep
                            </span>
                          </div>
                          <p className="mt-0.5 text-[#5e422c]">{ct.description}</p>
                          <div className="mt-1 font-semibold text-[#4a311f]">
                            Progres: {Math.min(owned, ct.reqQty)}/{ct.reqQty}
                          </div>
                        </div>
                        {ct.completed ? (
                          <div className="rounded bg-[#e3f2df] px-2 py-1 text-center font-bold text-[#285e22]">
                            Selesai
                          </div>
                        ) : !ct.accepted ? (
                          <button
                            type="button"
                            onClick={() => engine?.acceptBoardContract(ct.id)}
                            className="rounded bg-[#8c6239] px-2 py-1 font-bold text-white hover:bg-[#704c2a]"
                          >
                            Ambil Kontrak
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!ready}
                            onClick={() => engine?.claimBoardContract(ct.id)}
                            className={`rounded px-2 py-1 font-bold text-white ${
                              ready ? 'bg-[#4f8c46] hover:bg-[#3f7537]' : 'cursor-not-allowed bg-[#9ca39a]'
                            }`}
                          >
                            {ready ? 'Klaim Hadiah' : 'Belum Cukup'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Festival & Pasar Malam */}
              <div className="rounded-lg border-2 border-[#d46b77]/50 bg-[#fff2f3] p-3">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-[#7a2030]">Festival & Pasar Malam Desa</div>
                    <div className="text-[10px] text-[#662c36]">
                      {hud.villageFestivalActive
                        ? 'Sedang berlangsung! Lampion menyala di alun-alun & barang langka tersedia.'
                        : 'Otomatis tiap kelipatan 7 hari (dan berkala saat musim Sakura), atau gelar langsung (60g).'}
                    </div>
                  </div>
                  {!hud.villageFestivalActive && (
                    <button
                      type="button"
                      onClick={() => engine?.triggerVillageFestival()}
                      className="rounded-md bg-[#b83b50] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#962d3f]"
                    >
                      Gelar Festival (60g)
                    </button>
                  )}
                </div>
                {hud.villageFestivalActive && (
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {FESTIVAL_OFFERS.map((of) => {
                      const bought =
                        hud.villageExtras?.festivalPurchasesDay === hud.day &&
                        (hud.villageExtras?.festivalBoughtIds ?? []).includes(of.id);
                      return (
                        <div
                          key={of.id}
                          className="flex items-center justify-between gap-2 rounded border border-[#d46b77]/30 bg-white/80 p-2 text-[10px]"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-[#5e1b26]">{of.name}</div>
                            <div className="text-[#754049]">{of.desc}</div>
                          </div>
                          <button
                            type="button"
                            disabled={bought}
                            onClick={() => engine?.buyFestivalOffer(of.id)}
                            className={`shrink-0 rounded px-2 py-1 font-bold text-white ${
                              bought ? 'cursor-not-allowed bg-[#a39799]' : 'bg-[#c7485c] hover:bg-[#a63748]'
                            }`}
                          >
                            {bought ? 'Terbeli' : `${of.price}g`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Pet & Karavan */}
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {/* Hewan Pendamping */}
                <div className="rounded-lg border border-[#4a311f]/30 bg-[#f6f1e6] p-3 text-[10px]">
                  <div className="mb-1 text-[11px] font-bold text-[#3a2415]">Hewan Pendamping</div>
                  {hud.villageExtras?.pet.adopted ? (
                    <div className="space-y-1.5 text-[#4f351f]">
                      <div>
                        Aktif: <strong>{hud.villageExtras.pet.name}</strong> (
                        {hud.villageExtras.pet.kind === 'fox' ? 'Rubah Desa' : 'Anjing Penjaga'})
                      </div>
                      <div>
                        Mode: <strong>{hud.villageExtras.pet.mode === 'follow' ? 'Mengikuti' : 'Jaga Desa'}</strong>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => engine?.toggleVillagePetMode()}
                          className="rounded bg-[#4a2f1d] px-2 py-1 font-bold text-[#fff4d4] hover:bg-[#332013]"
                        >
                          Ganti Mode
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            engine?.adoptVillagePet(hud.villageExtras?.pet.kind === 'dog' ? 'fox' : 'dog')
                          }
                          className="rounded border border-[#4a311f]/30 bg-white px-2 py-1 font-bold text-[#4a2f1d]"
                        >
                          Ganti ke {hud.villageExtras.pet.kind === 'dog' ? 'Rubah' : 'Anjing'} (35g)
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5 text-[#4f351f]">
                      <p>Adopsi teman yang menggonggong saat bandit mendekat & membantu melawan raid.</p>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => engine?.adoptVillagePet('dog')}
                          className="rounded bg-[#8c5a32] px-2 py-1 font-bold text-white hover:bg-[#704626]"
                        >
                          Anjing (45g)
                        </button>
                        <button
                          type="button"
                          onClick={() => engine?.adoptVillagePet('fox')}
                          className="rounded bg-[#c9622a] px-2 py-1 font-bold text-white hover:bg-[#a64f20]"
                        >
                          Rubah (45g)
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Karavan Dagang */}
                <div className="rounded-lg border border-[#4a311f]/30 bg-[#f9f3e6] p-3 text-[10px]">
                  <div className="mb-1 text-[11px] font-bold text-[#3a2415]">Karavan Dagang Desa</div>
                  {hud.villageExtras?.caravan.active ? (
                    <div className="space-y-1 text-[#4f351f]">
                      <div className="font-bold text-[#2f1c10]">
                        {hud.villageExtras.caravan.purpose === 'shop_supply'
                          ? `Kirim Stok Toko → ${hud.villageExtras.caravan.targetLabel ?? 'Toko Ibu Kota'}`
                          : hud.villageExtras.caravan.purpose === 'inter_settlement'
                            ? `${hud.villageExtras.caravan.tradeSide === 'buy' ? 'Beli dari' : 'Jual ke'} ${hud.villageExtras.caravan.targetLabel ?? 'Pemukiman'}`
                            : 'Karavan Dagang Desa'}
                      </div>
                      <div>
                        Progres: <strong>{Math.round(hud.villageExtras.caravan.progress * 100)}%</strong> · HP:{' '}
                        <strong>{Math.round(hud.villageExtras.caravan.hp)}/{Math.round(hud.villageExtras.caravan.maxHp)}</strong> ·
                        Guard Desa: <strong>{hud.villageExtras.caravan.guardCount ?? 0}</strong>
                      </div>
                      {hud.villageExtras.caravan.ambushed ? (
                        <div className="font-bold text-[#b82520]">Disergap bandit! Guard desa sedang bertarung — bantu kawal!</div>
                      ) : (
                        <div>Jalan di dekat karavan untuk bonus +50% pengawalan.</div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1.5 text-[#4f351f]">
                      <p>Kirim 8 Kayu atau Batu ke kota tetangga. Terkirim: {hud.villageExtras?.totalCaravansDelivered ?? 0}.</p>
                      <button
                        type="button"
                        onClick={() => engine?.dispatchTradeCaravan()}
                        className="rounded bg-[#a67628] px-2 py-1 font-bold text-white hover:bg-[#875f1f]"
                      >
                        Kirim Karavan (8 Kayu/Batu)
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Karavan Pasokan Toko Ibu Kota (Hanya toko yang sudah dibeli/dibuka) */}
              {(() => {
                const ownedPlots = (emp?.capitalEconomy?.plots ?? []).filter((p) => p.owned);
                const bagItems = Array.from(
                  hud.inventory.reduce((map, s) => {
                    if (s && s.count > 0) map.set(s.item, (map.get(s.item) ?? 0) + s.count);
                    return map;
                  }, new Map<ItemId, number>())
                );
                const activePlot = ownedPlots.find((p) => p.id === selectedPlotId) ?? ownedPlots[0];
                const activeItem: ItemId = bagItems.some(([id]) => id === selectedShopItem)
                  ? selectedShopItem
                  : (bagItems[0]?.[0] ?? 'wood');
                const maxOwned = bagItems.find(([id]) => id === activeItem)?.[1] ?? 0;

                return (
                  <div className="rounded-lg border border-[#c26d1f]/40 bg-[#fff6ea] p-3 text-[10px]">
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[11px] font-bold text-[#6e3b0c]">Karavan Pasokan Toko Ibu Kota</div>
                      <span className="rounded bg-[#f5dfc5] px-1.5 py-0.5 text-[9px] font-bold text-[#6e3b0c]">
                        {ownedPlots.length} Toko Aktif
                      </span>
                    </div>
                    {ownedPlots.length === 0 ? (
                      <p className="text-[#6e4a2b]">
                        Kamu belum memiliki toko yang buka. Beli &amp; atur toko langsung di <b>Ibu Kota</b> dulu sebelum bisa mengirim barang lewat karavan.
                      </p>
                    ) : bagItems.length === 0 ? (
                      <p className="text-[#6e4a2b]">Tas kosong — kumpulkan barang dulu untuk dikirim ke tokomu.</p>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-[#6e4a2b]">
                          Kirim stok dari tas ke tokomu menggunakan <b>Karavan Pedagang</b> yang dikawal Guard desa (rawan dihadang bandit!).
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                          <select
                            value={activePlot?.id ?? ''}
                            onChange={(e) => setSelectedPlotId(e.target.value)}
                            className="rounded border border-[#4a311f]/30 bg-white px-2 py-1 text-[10px] font-semibold text-[#3a2415]"
                          >
                            {ownedPlots.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.stock}/{p.maxStock})
                              </option>
                            ))}
                          </select>
                          <select
                            value={activeItem}
                            onChange={(e) => setSelectedShopItem(e.target.value as ItemId)}
                            className="rounded border border-[#4a311f]/30 bg-white px-2 py-1 text-[10px] font-semibold text-[#3a2415]"
                          >
                            {bagItems.map(([id, qty]) => (
                              <option key={id} value={id}>
                                {ITEMS[id]?.name ?? id} ({qty})
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min={1}
                            max={Math.max(1, maxOwned)}
                            value={Math.min(Math.max(1, shopQty), Math.max(1, maxOwned))}
                            onChange={(e) => setShopQty(Math.max(1, Number(e.target.value) || 1))}
                            className="rounded border border-[#4a311f]/30 bg-white px-2 py-1 text-[10px] font-semibold text-[#3a2415]"
                          />
                          <button
                            type="button"
                            disabled={Boolean(hud.villageExtras?.caravan.active) || !activePlot}
                            onClick={() => {
                              if (!activePlot) return;
                              engine?.dispatchShopSupplyCaravan(
                                activePlot.id,
                                activeItem,
                                Math.min(Math.max(1, shopQty), Math.max(1, maxOwned))
                              );
                            }}
                            className="rounded bg-[#c26d1f] px-2 py-1 font-bold text-white hover:bg-[#9f5616] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Kirim ke Toko
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Karavan Dagang Antar Desa & Suku (Pakai Kas Desa - Syarat Kepala Desa) */}
              {(() => {
                const rank = emp?.politics.playerRank ?? 'Rakyat Biasa';
                const pk = hud.civilization?.playerKingdom;
                const unlocked = Boolean(pk?.founded && rank !== 'Rakyat Biasa');
                const targets: {
                  key: string;
                  id: string;
                  name: string;
                  kindLabel: string;
                  tx: number;
                  ty: number;
                  color: string;
                  items: ItemId[];
                  coalitionAllowed: boolean;
                  statusLabel: string;
                }[] = [];

                for (const loc of emp?.locations ?? []) {
                  const civMatch = hud.civilization?.settlements.find(
                    (cs) => cs.id === loc.id || cs.name.toLowerCase() === loc.name.toLowerCase()
                  );
                  const allowed = civMatch
                    ? civMatch.diplomacy === 'allied' || civMatch.relationScore > 50
                    : (emp?.villageStatus !== 'rebellious' && (emp?.empireRelation ?? 0) > 50);
                  targets.push({
                    key: `emp:${loc.id}`,
                    id: loc.id,
                    name: loc.name,
                    kindLabel: 'Desa/Kota',
                    tx: loc.mapTx,
                    ty: loc.mapTy,
                    color: '#0f766e',
                    items: loc.specialties.length ? loc.specialties : ['wood', 'stone', 'iron_ore'],
                    coalitionAllowed: allowed,
                    statusLabel: allowed ? 'Koalisi' : 'Butuh Diplo > 50',
                  });
                }
                for (const s of eco?.elfCiv?.settlements ?? []) {
                  if (s.abandoned || s.destroyed) continue;
                  const allowed = s.diplomacy === 'allied' || s.relationScore > 50;
                  targets.push({
                    key: `elf:${s.id}`,
                    id: s.id,
                    name: s.name,
                    kindLabel: s.faction === 'dark_elf' ? 'Dark Elf' : 'High Elf',
                    tx: s.mapTx,
                    ty: s.mapTy,
                    color: s.faction === 'dark_elf' ? '#7c2da8' : '#2e7d63',
                    items: s.faction === 'dark_elf' ? ['crystal', 'iron_ore', 'medicinal_herb'] : ['jasmine_flower', 'crystal', 'wood'],
                    coalitionAllowed: allowed,
                    statusLabel: allowed
                      ? 'Koalisi'
                      : s.diplomacy === 'at_war' || s.diplomacy === 'hostile'
                        ? 'Bermusuhan'
                        : 'Butuh Diplo > 50',
                  });
                }
                for (const t of eco?.goblinTribes ?? []) {
                  if (t.abandoned || t.destroyed) continue;
                  const allowed = t.relationScore > 50;
                  targets.push({
                    key: `gob:${t.id}`,
                    id: t.id,
                    name: t.name,
                    kindLabel: 'Goblin',
                    tx: t.mapTx,
                    ty: t.mapTy,
                    color: '#4d7c0f',
                    items: ['stone', 'wood', 'raw_meat'],
                    coalitionAllowed: allowed,
                    statusLabel: allowed
                      ? 'Koalisi'
                      : t.disposition === 'aggressive'
                        ? 'Bermusuhan'
                        : 'Butuh Diplo > 50',
                  });
                }
                for (const ov of hud.ogreVillageState?.villages ?? []) {
                  if (ov.defeated || ov.destroyed) continue;
                  const allowed = !ov.hostileToEmpire && (ov.coalitionActive || ov.playerIsKing || ov.morale > 50);
                  targets.push({
                    key: `ogre:${ov.id}`,
                    id: ov.id,
                    name: ov.name,
                    kindLabel: 'Ogre',
                    tx: Math.round(ov.x / TILE_SIZE),
                    ty: Math.round(ov.y / TILE_SIZE),
                    color: '#991b1b',
                    items: ['iron_ore', 'raw_meat', 'bone'],
                    coalitionAllowed: allowed,
                    statusLabel: allowed
                      ? 'Koalisi'
                      : ov.hostileToEmpire
                        ? 'Bermusuhan'
                        : 'Belum Koalisi',
                  });
                }

                const chosen = targets.find((t) => t.key === selectedTargetKey) ?? targets[0];
                const candidateItems = chosen ? chosen.items : (['wood', 'stone'] as ItemId[]);
                const activeTradeItem: ItemId = candidateItems.includes(tradeItem) ? tradeItem : candidateItems[0];
                const regionalPrice = chosen && chosen.key.startsWith('emp:')
                  ? engine?.getRegionalItemPrice(chosen.id, activeTradeItem)
                  : null;
                const macroMult = (emp?.economy.macroIndex ?? 100) / 100;
                const baseUnit = ITEMS[activeTradeItem]?.sellPrice ?? 12;
                const unitPrice = Math.max(
                  2,
                  Math.round(
                    tradeSide === 'buy'
                      ? (regionalPrice?.buyPrice ?? baseUnit * 1.45 * macroMult)
                      : (regionalPrice?.sellPrice ?? baseUnit * 1.2 * macroMult)
                  )
                );
                const qty = Math.max(1, Math.floor(tradeQty));
                const totalGold = unitPrice * qty;

                return (
                  <div className="rounded-lg border border-[#0f766e]/40 bg-[#ecfdf8] p-3 text-[10px]">
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[11px] font-bold text-[#0f514b]">
                        Karavan Perdagangan Antar Desa &amp; Suku
                      </div>
                      <span className="rounded bg-[#c8f0e6] px-1.5 py-0.5 text-[9px] font-bold text-[#0f514b] tabular-nums">
                        Kas Desa: {pk?.founded ? `${Math.round(pk.treasury)}g` : 'Terkunci'}
                      </span>
                    </div>
                    {!unlocked ? (
                      <p className="text-[#215953]">
                        Terkunci — raih pangkat <b>Kepala Desa</b> di tab <b>Kekaisaran</b> lalu dirikan desa milikmu di tab <b>Desa</b> untuk membuka karavan perdagangan antar desa, Elf, Goblin &amp; Ogre menggunakan <b>Kas Desa</b>.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-[#215953]">
                          Hanya desa/suku yang <b>berkoalisi</b> yang bisa bertransaksi (yang bermusuhan diblokir). Pembelian memakai <b>Kas Desa</b>; hasil jual masuk ke Kas Desa.
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <select
                            value={chosen?.key ?? ''}
                            onChange={(e) => setSelectedTargetKey(e.target.value)}
                            className="rounded border border-[#0f766e]/35 bg-white px-2 py-1 text-[10px] font-semibold text-[#134e4a]"
                          >
                            {targets.map((t) => (
                              <option key={t.key} value={t.key}>
                                [{t.coalitionAllowed ? 'KOALISI' : t.statusLabel.toUpperCase()}] {t.kindLabel} — {t.name}
                              </option>
                            ))}
                          </select>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setTradeSide('sell')}
                              className={`flex-1 rounded px-2 py-1 font-bold ${
                                tradeSide === 'sell' ? 'bg-[#0f766e] text-white' : 'border border-[#0f766e]/30 bg-white text-[#0f514b]'
                              }`}
                            >
                              Jual
                            </button>
                            <button
                              type="button"
                              onClick={() => setTradeSide('buy')}
                              className={`flex-1 rounded px-2 py-1 font-bold ${
                                tradeSide === 'buy' ? 'bg-[#1d4ed8] text-white' : 'border border-[#1d4ed8]/30 bg-white text-[#1e3a8a]'
                              }`}
                            >
                              Beli (Kas Desa)
                            </button>
                          </div>
                        </div>
                        {chosen && !chosen.coalitionAllowed && (
                          <div className="rounded border border-[#b82520]/40 bg-[#fde8e6] px-2 py-1 text-[10px] font-bold text-[#8c1d18]">
                            Tidak bisa bertransaksi dengan {chosen.name} ({chosen.statusLabel}). Jalin koalisi/aliansi terlebih dahulu!
                          </div>
                        )}
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                          <select
                            value={activeTradeItem}
                            onChange={(e) => setTradeItem(e.target.value as ItemId)}
                            className="rounded border border-[#0f766e]/35 bg-white px-2 py-1 text-[10px] font-semibold text-[#134e4a]"
                          >
                            {candidateItems.map((id) => (
                              <option key={id} value={id}>
                                {ITEMS[id]?.name ?? id}
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min={1}
                            max={50}
                            value={qty}
                            onChange={(e) => setTradeQty(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                            className="rounded border border-[#0f766e]/35 bg-white px-2 py-1 text-[10px] font-semibold text-[#134e4a]"
                          />
                          <div className="flex items-center justify-center rounded border border-[#0f766e]/20 bg-white/80 px-2 py-1 font-bold text-[#0f514b] tabular-nums">
                            {unitPrice}g/u · {totalGold}g
                          </div>
                          <button
                            type="button"
                            disabled={Boolean(hud.villageExtras?.caravan.active) || !chosen || !chosen.coalitionAllowed}
                            onClick={() => {
                              if (!chosen || !chosen.coalitionAllowed) return;
                              engine?.dispatchInterSettlementTrade(
                                chosen.id,
                                chosen.name,
                                chosen.tx,
                                chosen.ty,
                                activeTradeItem,
                                qty,
                                tradeSide,
                                unitPrice,
                                chosen.color
                              );
                            }}
                            className="rounded bg-[#0f766e] px-2 py-1 font-bold text-white hover:bg-[#0c5c56] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Kirim Karavan
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          ) : (
            <EcosystemPanel hud={hud} engine={engine} />
          )}
        </div>
      </div>
    </div>
  );
}
