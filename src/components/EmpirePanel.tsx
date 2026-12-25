import { useState } from 'react';
import {
  BookOpen,
  Building2,
  Coins,
  Crown,
  Gavel,
  Landmark,
  MapPin,
  Scale,
  Shield,
  Store,
  Swords,
  Users,
} from 'lucide-react';
import { ITEMS } from '../game/constants';
import {
  COMMODITY_LABELS,
  MERCHANT_RANK_MAP,
  TREND_META,
  buildMerchantLeaderboard,
  computePlayerMerchantWealth,
  type CommodityCategory,
} from '../game/capitalEconomy';
import { getNextPoliticalRank } from '../game/empire';
import { IMPERIAL_CAREER_TIERS } from '../game/heroSystems';
import { REGION_LABELS } from '../game/regionalEconomy';
import { buildMacroEconomySummary } from '../game/economyBridge';
import { getUnifiedLawSummary } from '../game/lawBridge';
import { PERSONALITY_COLORS, PERSONALITY_LABELS } from '../game/worldMechanics';
import { computeCoupRisk } from '../game/worldRealism';
import type { ElariaEngine } from '../game/engine';
import type { HudSnapshot, RoyalGuardOrder, RoyalTaxRate } from '../game/types';

type EmpireSubTab = 'capital' | 'law' | 'economy' | 'politics' | 'ledger';

const ROYAL_TAX_OPTIONS: { id: RoyalTaxRate; label: string }[] = [
  { id: 'low', label: 'Rendah' },
  { id: 'normal', label: 'Normal' },
  { id: 'high', label: 'Tinggi' },
  { id: 'extreme', label: 'Ekstrem' },
];

const ROYAL_GUARD_ORDERS: { id: RoyalGuardOrder; label: string }[] = [
  { id: 'escort', label: 'Kawal' },
  { id: 'attack', label: 'Serang' },
  { id: 'hold', label: 'Tahan' },
];

export function EmpirePanel({ hud, engine }: { hud: HudSnapshot; engine: ElariaEngine | null }) {
  const [sub, setSub] = useState<EmpireSubTab>('capital');
  const emp = hud.ecosystem?.empire;
  const [selectedLocId, setSelectedLocId] = useState<string>('emp_capital');
  const [invasionTargetKey, setInvasionTargetKey] = useState<string>('');

  if (!emp) {
    return (
      <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/70 p-4 text-center text-xs text-[#63452c]">
        Data Kekaisaran Aurelia sedang disiapkan...
      </div>
    );
  }

  const law = emp.law;
  const pol = emp.politics;
  const cycle = emp.emperorCycle;
  const selectedLoc = emp.locations.find((l) => l.id === selectedLocId) ?? emp.locations[0];
  const nextRank = getNextPoliticalRank(pol.playerRank);

  const rr = hud.civilization?.royalRule ?? {
    isKing: Boolean(hud.civilization?.royalTitle),
    royalTreasury: 0,
    taxRate: 'normal' as RoyalTaxRate,
    subsidyActive: false,
    unrest: 0,
    royalArsenalUnlocked: false,
    royalArsenalClaimed: false,
    royalGuardsActive: 0,
    royalGuardOrder: 'escort' as RoyalGuardOrder,
    coupCount: 0,
    invasionLog: [],
    coupHistory: [],
  };
  const ic = hud.civilization?.imperialCareer ?? {
    rank: 'none' as const,
    level: 0,
    unlockedPowers: [],
    powerCooldownDay: {},
    decreesIssued: 0,
  };
  const currentCareerIdx = Math.max(
    0,
    IMPERIAL_CAREER_TIERS.findIndex((t) => t.rank === ic.rank)
  );
  const currentCareerTier = IMPERIAL_CAREER_TIERS[currentCareerIdx] ?? IMPERIAL_CAREER_TIERS[0];
  const nextCareerTier =
    currentCareerIdx < IMPERIAL_CAREER_TIERS.length - 1
      ? IMPERIAL_CAREER_TIERS[currentCareerIdx + 1]
      : null;

  const invasionTargets: { key: string; name: string; kind: string; label: string }[] = [
    ...emp.locations.map((l) => ({
      key: `emp:${l.id}`,
      name: l.name,
      kind: 'Kekaisaran',
      label: `${l.name} (Kekaisaran)`,
    })),
    ...(hud.ecosystem?.goblinTribes ?? []).map((g) => ({
      key: `goblin:${g.id}`,
      name: g.name,
      kind: 'Suku Goblin',
      label: `${g.name} (Goblin)`,
    })),
    ...(hud.ecosystem?.elfCiv?.settlements ?? []).map((e) => ({
      key: `elf:${e.id}`,
      name: e.name,
      kind: 'Pemukiman Elf',
      label: `${e.name} (Elf)`,
    })),
  ];
  const activeTarget =
    invasionTargets.find((t) => t.key === invasionTargetKey) ?? invasionTargets[0];

  return (
    <div className="flex flex-col gap-2.5 text-[11px] text-[#3a2415]">
      {/* Summary Header: Dual Nature + Village Relation + Law */}
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        <div className="rounded-md border border-[#4a311f]/30 bg-[#2f1e14] px-2.5 py-1.5 text-[#f7e7c4]">
          <div className="text-[9px] uppercase opacity-75">{emp.name}</div>
          <div className="truncate font-bold text-[#ffd97d]">{pol.monarchName}</div>
          <div className="text-[9px] opacity-80">Usia {pol.monarchAge} · Sehat {pol.monarchHealth}%</div>
        </div>
        <div className="rounded-md border border-[#4a311f]/25 bg-[#f7ebd1] px-2.5 py-1.5">
          <div className="text-[9px] uppercase text-[#755336]">Sisi Adil vs Gelap</div>
          <div className="font-bold">
            <span className="text-[#266923]">Adil {emp.justiceScore}</span> ·{' '}
            <span className="text-[#9c231c]">Korupsi {emp.corruptionScore}</span>
          </div>
          <div className="text-[9px] text-[#755336]">Proteksi Militer {emp.militaryProtection}%</div>
        </div>
        <div className="rounded-md border border-[#4a311f]/25 bg-[#f7ebd1] px-2.5 py-1.5">
          <div className="text-[9px] uppercase text-[#755336]">Hubungan Desa</div>
          <div className="font-bold">Relasi {emp.empireRelation} · Pajak {emp.taxRate}%</div>
          <div className="text-[9px] text-[#755336]">Tagihan: {emp.taxDueGold}g (Hari {emp.nextTaxDay})</div>
        </div>
        <div
          className={`rounded-md border px-2.5 py-1.5 ${
            law.playerPrison.jailed || law.wantedLevel > 0
              ? 'border-[#c4453c] bg-[#fde8e6] text-[#7a1b16]'
              : 'border-[#4a311f]/25 bg-[#e8f5de] text-[#265222]'
          }`}
        >
          <div className="text-[9px] uppercase opacity-80">Hukum Kekaisaran</div>
          <div className="font-bold">
            {law.playerPrison.jailed
              ? `Penjara (${law.playerPrison.remainingDays} hr)`
              : `Wanted: ${'★'.repeat(law.wantedLevel)}${'☆'.repeat(5 - law.wantedLevel)}`}
          </div>
          <div className="text-[9px]">Jabatan: {pol.playerRank}</div>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1">
        {(
          [
            { id: 'capital', label: 'Ibu Kota & Pejabat', icon: Landmark },
            { id: 'law', label: `Hukum & Penjara (${law.npcCases.length})`, icon: Scale },
            { id: 'economy', label: 'Ekonomi Regional', icon: Store },
            { id: 'politics', label: `Politik & Perang (${pol.activeWars.length})`, icon: Crown },
            { id: 'ledger', label: 'Buku Besar', icon: BookOpen },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSub(item.id)}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold transition-colors ${
                sub === item.id
                  ? 'border-[#2f1c10] bg-[#8a5d10] text-white'
                  : 'border-[#4a311f]/25 bg-[#f7ebd1] text-[#3a2415] hover:bg-[#efe0bb]'
              }`}
            >
              <Icon className="h-3 w-3" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* CAPITAL & OFFICIALS */}
      {sub === 'capital' && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div>
              <div className="font-bold">Status Desa Elaria ({emp.villageStatus})</div>
              <div className="text-[9px] text-[#6b4d34]">{emp.warImpactNote}</div>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => engine?.payImperialTax()}
                className="inline-flex items-center gap-1 rounded border border-[#966a17] bg-[#fff3cf] px-2 py-1 text-[9px] font-bold text-[#6e4c0e]"
              >
                <Coins className="h-3 w-3" />
                Bayar Pajak ({emp.taxDueGold}g)
              </button>
              <button
                type="button"
                onClick={() => engine?.requestImperialProtection()}
                className="inline-flex items-center gap-1 rounded border border-[#2c6628] bg-[#e8f5de] px-2 py-1 text-[9px] font-bold text-[#214f1e]"
              >
                <Shield className="h-3 w-3" />
                Minta Patroli (35g)
              </button>
            </div>
          </div>

          {/* 9 Districts of Capital + Direct Castle & Prison Interiors */}
          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 text-[10px] font-bold">
                <Building2 className="h-3.5 w-3.5 text-[#8a5d10]" />
                Distrik Ibu Kota Aurelia Grandis (9 Kawasan)
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => engine?.enterImperialCastle()}
                  className="inline-flex items-center gap-1 rounded border border-[#966a17] bg-[#fff3cf] px-2 py-0.5 text-[9px] font-bold text-[#6e4c0e] hover:bg-[#fde6a8]"
                >
                  <Crown className="h-2.5 w-2.5" />
                  Masuk Istana
                </button>
                <button
                  type="button"
                  onClick={() => engine?.enterImperialPrison()}
                  className="inline-flex items-center gap-1 rounded border border-[#4a311f]/40 bg-[#e2e0da] px-2 py-0.5 text-[9px] font-bold text-[#2f2b26] hover:bg-[#d4d0c7]"
                >
                  <Gavel className="h-2.5 w-2.5" />
                  Masuk Penjara
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {emp.capitalDistricts.map((d) => (
                <div key={d.id} className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                  <div className="font-bold text-[10px]">{d.name}</div>
                  <div className="text-[9px] text-[#6b4d34]">{d.description}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Officials with Dual Nature */}
          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div className="mb-1.5 flex items-center gap-1 text-[10px] font-bold">
              <Users className="h-3.5 w-3.5 text-[#8a5d10]" />
              Pejabat Kekaisaran & Bangsawan (Sisi Adil vs Korupsi)
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {emp.officials.map((o) => (
                <div key={o.id} className="rounded border border-[#4a311f]/20 bg-[#f9efd8] p-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#2f1c10]">{o.name}</div>
                      <div className="text-[9px] text-[#6b4d34]">
                        {o.title} · {o.house} · Watak: <b>{o.personality}</b>
                      </div>
                      <div className="text-[9px] italic text-[#5c4028]">{o.interests}</div>
                    </div>
                    <div className="text-right text-[9px]">
                      <div className={o.corruption >= 50 ? 'font-bold text-[#9c231c]' : 'font-bold text-[#266923]'}>
                        Korupsi {o.corruption}%
                      </div>
                      <div>Relasi {o.playerRelation}</div>
                    </div>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => engine?.interactImperialOfficial(o.id, 'gift')}
                      className="rounded border border-[#966a17] bg-[#fff3cf] px-1.5 py-0.5 text-[9px] font-bold"
                    >
                      Hadiah (45g)
                    </button>
                    <button
                      type="button"
                      onClick={() => engine?.interactImperialOfficial(o.id, 'lobby')}
                      className="rounded border border-[#22666b] bg-[#e6f7f5] px-1.5 py-0.5 text-[9px] font-bold"
                    >
                      Lobi (60g)
                    </button>
                    <button
                      type="button"
                      onClick={() => engine?.interactImperialOfficial(o.id, 'expose_corruption')}
                      className="rounded border border-[#8c1d18] bg-[#fde8e6] px-1.5 py-0.5 text-[9px] font-bold text-[#7a1612]"
                    >
                      Ungkap Korupsi
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* LAW, COURT & PRISON */}
      {sub === 'law' && (
        <div className="flex flex-col gap-2">
          <div className="rounded-lg border border-[#c4453c]/50 bg-[#fde8e6] p-2.5 text-[#5c1814]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 font-bold">
                  <Gavel className="h-4 w-4 text-[#c4453c]" />
                  <span>
                    Wanted: {'★'.repeat(law.wantedLevel)}{'☆'.repeat(5 - law.wantedLevel)} · Investigasi {law.investigationProgress}%
                  </span>
                </div>
                {(() => {
                  const ul = getUnifiedLawSummary({
                    village: hud.villageSummary,
                    empire: emp,
                    blackMarket: hud.ecosystem?.blackMarket,
                    ecosystem: hud.ecosystem,
                    civilization: hud.civilization,
                  });
                  return (
                    <div className="mt-1 flex flex-wrap gap-2 text-[9px] text-[#6d2621]">
                      <span>
                        Sinkron: Desa ★{ul.villageWanted} · Kekaisaran ★{ul.empireWanted} · Heat {ul.crimeHeat}% · Bounty {ul.bountyGold}g
                      </span>
                      <span>
                        · Tawanan: {ul.activeCaptives} aktif / {ul.resolvedCaptives} selesai
                      </span>
                    </div>
                  );
                })()}
                {law.courtVerdict && <div className="text-[9px] font-semibold">Vonis: {law.courtVerdict}</div>}
                {law.playerPrison.jailed && (
                  <div className="mt-1 space-y-0.5 text-[9px] text-[#7a1d17]">
                    <div>
                      <b>Sisa hukuman:</b> {law.playerPrison.remainingDays} hari ({Math.ceil(law.playerPrison.remainingRealSec ?? 0)} dtk)
                      {law.playerPrison.prePrisonChunk
                        ? ` · Asal chunk (${law.playerPrison.prePrisonChunk.cx}, ${law.playerPrison.prePrisonChunk.cy})`
                        : ''}
                    </div>
                    <div className="italic">
                      Tidur di kasur sel untuk mempercepat hukuman &amp; kembali ke lokasi awal.
                    </div>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {law.playerPrison.jailed ? (
                  <button
                    type="button"
                    onClick={() => engine?.triggerImperialTrialOrArrest('escape_jail')}
                    className="rounded border border-[#8c1d18] bg-[#c4453c] px-2 py-1 text-[10px] font-bold text-white"
                  >
                    Coba Kabur dari Penjara
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => engine?.triggerImperialTrialOrArrest('surrender_fine')}
                      className="rounded border border-[#966a17] bg-[#fff3cf] px-2 py-1 text-[9px] font-bold text-[#6e4c0e]"
                    >
                      Bayar Denda
                    </button>
                    <button
                      type="button"
                      onClick={() => engine?.surrenderToGuard()}
                      className="rounded border border-[#8c1d18] bg-[#c4453c] px-2 py-1 text-[9px] font-bold text-white"
                    >
                      Menyerah ke Guard
                    </button>
                  </>
                )}
              </div>
            </div>
            {hud.civilization.royalTitle && (
              <div className="mt-2 rounded border border-[#d4a017]/60 bg-[#fff3c4] px-2 py-1 text-[9px] font-bold text-[#78350f]">
                👑 Gelar Resmi Kekaisaran: {hud.civilization.royalTitle.title} (Hari {hud.civilization.royalTitle.grantedDay})
              </div>
            )}
          </div>

          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div className="mb-1 text-[10px] font-bold">Dakwaan Pemain ({law.activeCharges.length})</div>
            {law.activeCharges.length === 0 ? (
              <div className="text-[10px] text-[#6b4d34]">Catatan hukummu bersih.</div>
            ) : (
              <div className="flex flex-col gap-1">
                {law.activeCharges.map((c) => (
                  <div key={c.id} className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1 text-[9px]">
                    <b>{c.type}</b> — {c.description} (Denda {c.fineAmount}g · {c.jailDays} hr penjara)
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div className="mb-1 text-[10px] font-bold">Kasus Hukum NPC (Pengadilan & Penjara)</div>
            <div className="flex flex-col gap-1">
              {law.npcCases.map((n) => (
                <div key={n.id} className="flex items-center justify-between rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1 text-[9px]">
                  <div>
                    <b>{n.npcName}</b> ({n.npcOrigin}) — {n.description}
                  </div>
                  <span className="shrink-0 rounded bg-[#4a311f] px-1.5 py-0.5 text-[8px] font-bold text-white uppercase">
                    {n.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* REGIONAL ECONOMY & CARAVANS */}
      {sub === 'economy' && (
        <div className="flex flex-col gap-2">
          {rr.isKing && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#c9971c]/50 bg-[#fff3c4] p-2.5">
              <div>
                <div className="flex items-center gap-1 text-[10px] font-bold text-[#78350f]">
                  <Coins className="h-3.5 w-3.5 text-[#b45309]" />
                  Ekonomi Kerajaan · Kas: {rr.royalTreasury}g
                </div>
                <div className="text-[9px] text-[#78350f]/90">
                  Pajak: <b>{ROYAL_TAX_OPTIONS.find((t) => t.id === rr.taxRate)?.label ?? rr.taxRate}</b> · Subsidi:{' '}
                  <b>{rr.subsidyActive ? 'Aktif' : 'Nonaktif'}</b> · Ketidakpuasan:{' '}
                  <b className={rr.unrest >= 70 ? 'text-[#9c231c]' : ''}>{Math.round(rr.unrest)}/100</b>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => engine?.withdrawRoyalTreasury(200)}
                  disabled={rr.royalTreasury <= 0}
                  className="rounded border border-[#78350f]/40 bg-[#f59e0b] px-2 py-0.5 text-[9px] font-bold text-white disabled:opacity-50"
                >
                  Ambil 200g
                </button>
                <button
                  type="button"
                  onClick={() => engine?.toggleRoyalSubsidy()}
                  className={`rounded border px-2 py-0.5 text-[9px] font-bold ${
                    rr.subsidyActive
                      ? 'border-[#1f5c2e] bg-[#2f7d42] text-white'
                      : 'border-[#78350f]/30 bg-white text-[#78350f]'
                  }`}
                >
                  Subsidi: {rr.subsidyActive ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          )}

          {hud.villageSummary?.localEconomy && hud.villageSummary.localEconomy.shortages.length > 0 && (
            <div className="rounded-lg border border-[#b45309]/40 bg-[#fef3c7] p-2 text-[9px] text-[#78350f]">
              <div className="font-bold">Kelangkaan Stok Desa (Harga Naik)</div>
              <div className="mt-0.5 flex flex-wrap gap-1.5">
                {hud.villageSummary.localEconomy.shortages.map((sh) => (
                  <span key={sh.itemId} className="rounded border border-[#b45309]/30 bg-white/80 px-1.5 py-0.5 font-semibold">
                    {ITEMS[sh.itemId]?.name ?? sh.itemId}: ×{sh.priceMult.toFixed(2)}
                    {sh.sourceSettlement ? ` · suplai dari ${sh.sourceSettlement}` : ''}
                  </span>
                ))}
              </div>
              {hud.villageSummary.localEconomy.recentRumor && (
                <div className="mt-0.5 italic text-[#92400e]">{hud.villageSummary.localEconomy.recentRumor}</div>
              )}
            </div>
          )}

          {/* Papan Harga Komoditas Desa -> Ibu Kota */}
          {emp.capitalEconomy && (
            <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 text-[10px] font-bold">
                  <Store className="h-3.5 w-3.5 text-[#8a5d10]" />
                  Papan Harga Komoditas Desa → Ibu Kota
                </div>
                <span className="text-[9px] font-semibold text-[#6b4d34]">
                  Kesehatan Rute: <b>{emp.capitalEconomy.commodities.food.routeHealth}%</b>
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                {(['food', 'materials', 'tools'] as CommodityCategory[]).map((cat) => {
                  const c = emp.capitalEconomy!.commodities[cat];
                  const tMeta = TREND_META[c.trend];
                  const dTxt = c.deltaPct > 0 ? `+${c.deltaPct}%` : `${c.deltaPct}%`;
                  return (
                    <div key={cat} className="rounded border border-[#4a311f]/20 bg-[#f7ebd1] p-2 text-[9px]">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-[#2f1c10]">{c.label}</span>
                        <span className={`rounded border px-1 py-0.5 text-[8.5px] font-bold ${tMeta.bg} ${tMeta.text} ${tMeta.border}`}>
                          {tMeta.label} {dTxt}
                        </span>
                      </div>
                      <div className="mt-1 flex items-baseline justify-between">
                        <span className="text-[11px] font-bold text-[#2e1c10]">{c.capitalPrice}g</span>
                        <span className="text-[8.5px] text-[#6b4d34]">
                          Avg {c.marketAvgPrice ?? c.capitalPrice}g · Dasar {c.basePrice}g
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[8.5px] text-[#5c4028]">
                        <span>Suplai {c.supply}</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded bg-[#4a311f]/15">
                          <div className="h-full bg-[#3b7a40]" style={{ width: `${Math.min(100, c.supply)}%` }} />
                        </div>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[8.5px] text-[#5c4028]">
                        <span>Perm. {c.demand}</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded bg-[#4a311f]/15">
                          <div className="h-full bg-[#b45309]" style={{ width: `${Math.min(100, c.demand)}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Buku Besar Kapling & Toko Ibu Kota (Ringkasan — kelola langsung di bangunan fisik pakai USE) */}
          {emp.capitalEconomy && (() => {
            const capLoc = emp.locations.find((l) => l.kind === 'capital');
            return (
              <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-[10px] font-bold">
                    <Building2 className="h-3.5 w-3.5 text-[#8a5d10]" />
                    Buku Besar Kapling &amp; Toko Ibu Kota
                  </div>
                  <span className="text-[8.5px] italic text-[#6b4d34]">
                    Beli, atur harga, suplai &amp; tugaskan pegawai langsung di depan toko (USE)
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  {emp.capitalEconomy!.plots.map((plot) => {
                    const comm = emp.capitalEconomy!.commodities[plot.commodity];
                    const pinTx = capLoc ? Math.round(capLoc.mapTx + plot.offsetTx) : null;
                    const pinTy = capLoc ? Math.round(capLoc.mapTy + plot.offsetTy) : null;
                    return (
                      <div
                        key={plot.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#4a311f]/20 bg-[#f9efd8] px-2.5 py-2 text-[9px]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-[10px] text-[#2f1c10]">{plot.name}</span>
                            <span
                              className={`rounded border px-1 py-0.5 text-[8px] font-bold ${
                                plot.owned
                                  ? 'border-[#2c6628]/45 bg-[#e3f5df] text-[#1e5c1f]'
                                  : plot.ownerType === 'npc' && plot.ownerNpcName
                                    ? 'border-[#6c3483]/45 bg-[#f2e6f7] text-[#5b2c6f]'
                                    : 'border-[#9c231c]/45 bg-[#fde4e2] text-[#7a1e16]'
                              }`}
                            >
                              {plot.owned
                                ? `Milikmu · ${plot.isOpen ? 'BUKA' : 'TUTUP'}`
                                : plot.ownerType === 'npc' && plot.ownerNpcName
                                  ? `Milik ${plot.ownerNpcName}`
                                  : `Dijual / Kosong ${plot.purchasePrice}g`}
                            </span>
                            <span className="text-[8.5px] text-[#6b4d34]">· {plot.district}</span>
                            {!plot.owned && plot.requiredRank && (
                              <span className="rounded border border-[#8a5d10]/40 bg-[#fff3cf] px-1 py-0.5 text-[7.5px] font-bold text-[#6e4c0e]">
                                Izin: {MERCHANT_RANK_MAP[plot.requiredRank]?.label ?? plot.requiredRank}
                              </span>
                            )}
                          </div>
                          {plot.owned ? (
                            <div className="mt-0.5 text-[8.5px] text-[#5c4028]">
                              {COMMODITY_LABELS[plot.commodity]} ({Math.max(4, Math.round(comm.capitalPrice * plot.priceMultiplier))}g) · Stok{' '}
                              <b>{plot.stock}/{plot.maxStock}</b> · Kas <b>{Math.floor(plot.cashRegister)}g</b> · Omzet{' '}
                              <b>{plot.dailyRevenue}g</b> (Pajak {plot.dailyTaxPaid}g) · Pegawai <b>{plot.staff.length}/4</b>
                              {plot.lastSalesStatus
                                ? ` · ${plot.lastSalesStatus === 'laris' ? 'Laris' : plot.lastSalesStatus === 'mahal' ? 'Terlalu Mahal' : 'Kompetitif'}`
                                : ''}
                              {plot.pendingOrders.length > 0 ? ` · ${plot.pendingOrders.length} kiriman ETA` : ''}
                            </div>
                          ) : plot.ownerType === 'npc' && plot.ownerNpcName ? (
                            <div className="mt-0.5 text-[8.5px] text-[#5b2c6f]">
                              Aktif dikelola <b>{plot.ownerNpcName}</b> ({COMMODITY_LABELS[plot.commodity]}) · Modal {plot.ownerNpcWealth ?? 0}g · Bisa dibeli alih ({Math.round(plot.purchasePrice * 1.15)}g)
                            </div>
                          ) : (
                            <div className="mt-0.5 text-[8.5px] text-[#6b4d34]">
                              Kapasitas {plot.maxStock} · Pajak {plot.taxRatePct}% · Kunjungi papan DIJUAL di {plot.district}
                            </div>
                          )}
                        </div>
                        {pinTx !== null && pinTy !== null && (
                          <button
                            type="button"
                            onClick={() => engine?.pinWorldLocation(pinTx, pinTy, plot.name, plot.owned ? '#ffe07d' : '#ff9f6e')}
                            className="inline-flex shrink-0 items-center gap-0.5 rounded border border-[#4a311f]/25 bg-white px-2 py-1 text-[8.5px] font-bold text-[#3a2415] hover:bg-[#f2e2bd]"
                          >
                            <MapPin className="h-2.5 w-2.5" />
                            Pin Lokasi
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Hierarki & Peringkat Pedagang Terkaya Kekaisaran */}
          {emp.capitalEconomy && (() => {
            const ce = emp.capitalEconomy;
            const capLoc = emp.locations.find((l) => l.kind === 'capital');
            const playerWealth = computePlayerMerchantWealth(hud.coins, ce, hud.inventory);
            const { entries, playerPosition, playerRank } = buildMerchantLeaderboard(
              hud.playerName,
              playerWealth,
              ce
            );
            const rivalById = new Map((ce.rivalMerchants ?? []).map((r) => [r.id, r]));
            return (
              <div className="rounded-lg border border-[#c99520]/50 bg-[#fff8e6] p-2.5">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-[#6e4c0e]">
                    <Crown className="h-3.5 w-3.5 text-[#b45309]" />
                    Hierarki &amp; Peringkat Pedagang Terkaya (#{playerPosition})
                  </div>
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[8.5px] font-bold ${playerRank.bg} ${playerRank.color} ${playerRank.border}`}
                  >
                    {playerRank.label} · Pajak -{playerRank.taxDiscountPct}% · Minat +
                    {Math.round((playerRank.demandBonus - 1) * 100)}%
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  {entries.map((entry, idx) => {
                    const rv = entry.isRival ? rivalById.get(entry.id) : undefined;
                    const pinTx = capLoc && rv ? Math.round(capLoc.mapTx + rv.offsetTx) : null;
                    const pinTy = capLoc && rv ? Math.round(capLoc.mapTy + rv.offsetTy) : null;
                    return (
                      <div
                        key={entry.id}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded border px-2 py-1.5 text-[9px] ${
                          entry.isPlayer
                            ? 'border-[#8a5d10] bg-[#fdeec8]'
                            : entry.underPriceWar
                              ? 'border-[#c4453c]/50 bg-[#fde8e6]'
                              : 'border-[#4a311f]/15 bg-[#f7ebd1]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-[#2f1c10]">
                              #{idx + 1} {entry.name}
                              {entry.isPlayer ? ' (Kamu)' : ''}
                            </span>
                            <span
                              className={`rounded border px-1 py-0 text-[7.5px] font-bold ${entry.rank.bg} ${entry.rank.color} ${entry.rank.border}`}
                            >
                              {entry.rank.label}
                            </span>
                            {entry.underPriceWar && (
                              <span className="rounded bg-[#9c231c] px-1 py-0 text-[7.5px] font-bold text-white">
                                PERANG HARGA
                              </span>
                            )}
                            {entry.hoarding && (
                              <span className="rounded bg-[#b45309] px-1 py-0 text-[7.5px] font-bold text-white">
                                HOARDING
                              </span>
                            )}
                            {(entry.embargoDays ?? 0) > 0 && (
                              <span className="rounded bg-[#5c2c8c] px-1 py-0 text-[7.5px] font-bold text-white">
                                EMBARGO {entry.embargoDays}h
                              </span>
                            )}
                            {(entry.boycottedDays ?? 0) > 0 && (
                              <span className="rounded bg-[#374151] px-1 py-0 text-[7.5px] font-bold text-white">
                                BOIKOT {entry.boycottedDays}h
                              </span>
                            )}
                          </div>
                          <div className="text-[8.5px] text-[#5c4028]">
                            {entry.stallName}
                            {entry.specialty ? ` · ${COMMODITY_LABELS[entry.specialty]}` : ''}
                            {entry.stock !== undefined ? ` · Stok ${entry.stock}/${entry.maxStock ?? 0}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="text-right">
                            <div className="font-bold text-[#2e1c10]">
                              {entry.wealth.toLocaleString('id-ID')}g
                            </div>
                            <div className="text-[8px] text-[#6b4d34]">
                              Omzet {entry.dailyRevenue}g/hr
                            </div>
                          </div>
                          {pinTx !== null && pinTy !== null && (
                            <button
                              type="button"
                              onClick={() =>
                                engine?.pinWorldLocation(pinTx, pinTy, `${entry.name} (${entry.stallName})`, '#f5b041')
                              }
                              className="inline-flex shrink-0 items-center gap-0.5 rounded border border-[#4a311f]/25 bg-white px-1.5 py-0.5 text-[8px] font-bold text-[#3a2415] hover:bg-[#f2e2bd]"
                            >
                              <MapPin className="h-2.5 w-2.5" />
                              Pin
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {(() => {
            const macro = buildMacroEconomySummary({
              empire: emp,
              village: hud.villageSummary,
              blackMarket: hud.ecosystem?.blackMarket,
              worldShocks: engine?.getWorldEconomyShocks() ?? {
                floodIntensity: hud.roadNetwork?.floodIntensity ?? 0,
                tornadoActive: Boolean(hud.roadNetwork?.tornadoActive),
                disconnectedVillages: hud.roadNetwork?.disconnectedVillages?.length ?? 0,
                activeDragonDisaster: Boolean(hud.ecosystem?.activeDragonDisasterId),
                magicLevel: hud.magic?.level ?? 0,
                spiritEssence: hud.spiritRealm?.spiritEssence ?? 0,
                spiritGateUnlocked: Boolean(hud.spiritRealm?.spiritGateUnlocked),
                spiritBossDefeated: Boolean(hud.spiritRealm?.bossDefeated),
              },
            });
            return (
              <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2">
                <div className="mb-1 text-[10px] font-bold text-[#3a2415]">
                  Koneksi Ekonomi Dunia (Tersinkronisasi)
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[9px] text-[#5c4028] sm:grid-cols-4">
                  <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                    <div className="opacity-75">Ibu Kota</div>
                    <div className="font-bold tabular-nums">
                      P {macro.capitalFoodPrice}g · B {macro.capitalMaterialsPrice}g · A {macro.capitalToolsPrice}g
                    </div>
                  </div>
                  <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                    <div className="opacity-75">Indeks Regional</div>
                    <div className="font-bold tabular-nums">×{macro.regionalAvgRatio.toFixed(2)}</div>
                  </div>
                  <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                    <div className="opacity-75">Kelangkaan Desa</div>
                    <div className={`font-bold tabular-nums ${macro.villageShortageCount > 0 ? 'text-[#9c231c]' : 'text-[#266923]'}`}>
                      {macro.villageShortageCount} item
                    </div>
                  </div>
                  <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                    <div className="opacity-75">Karavan &amp; Perang</div>
                    <div className="font-bold tabular-nums">
                      {macro.activeCaravans} aktif · {macro.activeWars} perang
                    </div>
                  </div>
                  <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                    <div className="opacity-75">Kebocoran Gelap</div>
                    <div className={`font-bold tabular-nums ${macro.smuggleDrainPct > 0 ? 'text-[#9c231c]' : 'text-[#266923]'}`}>
                      -{macro.smuggleDrainPct}% suplai
                    </div>
                  </div>
                  <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                    <div className="opacity-75">Tekanan Bencana</div>
                    <div className={`font-bold tabular-nums ${macro.disasterStressPct > 0 ? 'text-[#9c231c]' : 'text-[#266923]'}`}>
                      {macro.disasterStressPct > 0 ? `+${macro.disasterStressPct}%` : 'Stabil'}
                    </div>
                  </div>
                  <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                    <div className="opacity-75">Rantai Makanan</div>
                    <div className="font-bold tabular-nums">×{macro.foodChainMult.toFixed(2)}</div>
                  </div>
                  <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                    <div className="opacity-75">Pasar Sihir &amp; Roh</div>
                    <div className="font-bold tabular-nums text-[#5b3486]">×{macro.arcaneDemandMult.toFixed(2)}</div>
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="flex flex-wrap gap-1.5">
            {emp.locations.map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => setSelectedLocId(loc.id)}
                className={`rounded-md border px-2 py-1 text-left text-[9px] ${
                  selectedLoc.id === loc.id
                    ? 'border-[#2f1c10] bg-[#3b6e8c] text-white'
                    : 'border-[#4a311f]/25 bg-[#fff9eb] text-[#3a2415]'
                }`}
              >
                <div className="font-bold">{loc.name}</div>
                <div className="opacity-80">{REGION_LABELS[loc.region]} · Pengawasan {loc.oversightLevel}%</div>
              </button>
            ))}
          </div>

          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold">
                Komoditas {selectedLoc.name} ({REGION_LABELS[selectedLoc.region]})
              </div>
              <button
                type="button"
                onClick={() => engine?.pinWorldLocation(selectedLoc.mapTx, selectedLoc.mapTy, selectedLoc.name, '#7ac7ff')}
                className="inline-flex items-center gap-0.5 rounded border border-[#4a311f]/25 bg-[#f7ebd1] px-2 py-0.5 text-[9px] font-bold"
              >
                <MapPin className="h-2.5 w-2.5" /> Pin Peta
              </button>
            </div>
            <div className="mb-2 rounded border border-[#0f766e]/30 bg-[#ecfdf8] px-2 py-1.5 text-[9.5px] text-[#134e4a]">
              Transaksi antar desa, Elf, Goblin &amp; Ogre dilakukan lewat <b>Karavan Pedagang</b> di <b>Papan Informasi → Aktivitas</b> menggunakan <b>Kas Desa</b> (terbuka saat pangkat <b>Kepala Desa</b> &amp; desa sudah didirikan).
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {selectedLoc.specialties.map((itemId) => {
                const def = ITEMS[itemId];
                const pr = engine?.getRegionalItemPrice(selectedLoc.id, itemId);
                return (
                  <div key={itemId} className="flex items-center justify-between gap-2 rounded border border-[#4a311f]/20 bg-[#f7ebd1] px-2 py-1.5">
                    <div>
                      <div className="font-bold">{def?.name ?? itemId}</div>
                      <div className="text-[9px] text-[#6b4d34]">
                        {pr ? `Musim x${pr.seasonMult} · Jarak x${pr.distanceMult} · Perang x${pr.warMult}` : 'Memuat harga...'}
                      </div>
                    </div>
                    <div className="flex gap-1 text-[9px] font-bold tabular-nums">
                      <span className="rounded bg-[#3b6e8c]/15 px-1.5 py-0.5 text-[#274d63]">
                        Beli ~{pr?.buyPrice ?? 0}g
                      </span>
                      <span className="rounded bg-[#4f8c46]/15 px-1.5 py-0.5 text-[#2a5c24]">
                        Jual ~{pr?.sellPrice ?? 0}g
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div className="mb-1 text-[10px] font-bold">Karavan Pedagang Keliling</div>
            <div className="flex flex-col gap-1">
              {emp.economy.caravans.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1 text-[9px]">
                  <div>
                    <b>{c.name}</b> — {c.cargoQty}x {ITEMS[c.cargoItem]?.name ?? c.cargoItem} ({c.status === 'traveling' ? 'Dalam perjalanan' : 'Berdagang'})
                  </div>
                  <span className="font-semibold">({Math.round(c.tx)}, {Math.round(c.ty)})</span>
                </div>
              ))}
            </div>
          </div>

          {hud.roadNetwork && (
            <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
              <div className="mb-1 flex items-center justify-between gap-2">
                <div className="text-[10px] font-bold">Jaringan Jalan Kekaisaran &amp; Cuaca</div>
                <span
                  className={`rounded px-1.5 py-0.5 text-[8.5px] font-bold text-white ${
                    hud.roadNetwork.homeConnected ? 'bg-[#2e6f2c]' : 'bg-[#b3392f]'
                  }`}
                >
                  {hud.roadNetwork.homeConnected ? 'Terhubung' : 'Terputus'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[9px] text-[#5c4028] sm:grid-cols-4">
                <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                  Segmen Utuh: <b>{hud.roadNetwork.intactSegments}/{hud.roadNetwork.totalSegments}</b>
                </div>
                <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                  Rusak/Tertutup: <b>{hud.roadNetwork.damagedSegments} / {hud.roadNetwork.buriedSegments}</b>
                </div>
                <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                  Pekerja Jalan: <b>{hud.roadNetwork.activeWorkers}</b>
                  {hud.roadNetwork.flareBoostRemaining > 0 && (
                    <span className="ml-1 font-bold text-[#b45309]">(Suar {hud.roadNetwork.flareBoostRemaining}d)</span>
                  )}
                </div>
                <div className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1">
                  Bencana: <b>{hud.roadNetwork.tornadoActive ? 'Puting Beliung!' : hud.roadNetwork.floodIntensity >= 0.28 ? `Banjir ${Math.round(hud.roadNetwork.floodIntensity * 100)}%` : 'Aman'}</b>
                </div>
              </div>
              {hud.roadNetwork.disconnectedVillages.length > 0 && (
                <div className="mt-1.5 rounded border border-[#c4453c]/40 bg-[#fde8e6] px-2 py-1 text-[9px] text-[#7a1b16]">
                  Desa Terputus: <b>{hud.roadNetwork.disconnectedVillages.join(', ')}</b> — Perdagangan &amp; pendapatan tertahan hingga jalan diperbaiki.
                </div>
              )}
              {hud.roadNetwork.inFloodZone && (
                <div className="mt-1.5 rounded border border-[#2b7a8c]/40 bg-[#e0f2fe] px-2 py-1 text-[9px] text-[#0c4a6e]">
                  Kamu berada di zona banjir!{' '}
                  {hud.roadNetwork.hasMiniRaft
                    ? 'Rakit Lipat Mini aktif (kecepatan penuh).'
                    : hud.roadNetwork.hasMudBoots
                      ? 'Sepatu Bot Lumpur mengurangi perlambatan.'
                      : 'Masuk rumah atau naik ke dataran tinggi agar aman.'}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* POLITICS, SUCCESSION & WARS */}
      {sub === 'politics' && (
        <div className="flex flex-col gap-2">
          {/* Suksesi Kekaisaran Tiap 7 Hari, Kepribadian Raja, Koalisi & Kudeta */}
          {cycle && (
            <div className="rounded-lg border border-[#8a5d10]/45 bg-[#fff8e6] p-2.5">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-bold text-[#3a2415]">
                  <Crown className="h-3.5 w-3.5 text-[#b45309]" />
                  <span>Suksesi 7 Hari: {pol.monarchName}</span>
                  <span
                    className="rounded px-1.5 py-0.5 text-[8.5px] font-bold text-white"
                    style={{ backgroundColor: PERSONALITY_COLORS[cycle.personality] }}
                  >
                    {PERSONALITY_LABELS[cycle.personality]}
                  </span>
                </div>
                <span className="text-[9px] font-semibold text-[#6b4d34]">
                  Berganti Hari {cycle.nextSuccessionDay} · Bahan Baku x{cycle.materialPriceMult.toFixed(2)}
                </span>
              </div>

              <div className="mb-2 flex items-center gap-2">
                <div className="flex-1">
                  <div className="mb-0.5 flex justify-between text-[9px]">
                    <span className={cycle.coupRisk >= 60 ? 'font-bold text-[#9c231c]' : 'text-[#6b4d34]'}>
                      Risiko Kudeta Rakyat{cycle.personality === 'jahat' ? ' (Raja Koruptor!)' : ''}
                    </span>
                    <span className="font-bold tabular-nums">{Math.round(cycle.coupRisk)}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#4a311f]/15">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${Math.min(100, Math.max(0, cycle.coupRisk))}%`,
                        backgroundColor: cycle.coupRisk >= 60 ? '#c4453c' : cycle.coupRisk >= 35 ? '#d97706' : '#3b8a46',
                      }}
                    />
                  </div>
                </div>
                {(cycle.personality === 'jahat' || cycle.coupRisk >= 50) && (
                  <button
                    type="button"
                    onClick={() => engine?.triggerEmpireProtestCoup()}
                    className="shrink-0 rounded bg-[#9c231c] px-2 py-1 text-[9px] font-bold text-white"
                  >
                    Dukung Kudeta
                  </button>
                )}
              </div>

              <div className="mb-1 text-[9px] font-bold text-[#5c4028]">
                Sistem Koalisi — Dukung Calon Raja Berikutnya:
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                {cycle.candidates.map((cand) => {
                  const joined = pol.coalitionId === cand.id;
                  return (
                    <div
                      key={cand.id}
                      className={`flex flex-col justify-between rounded border p-1.5 text-[9px] ${
                        joined ? 'border-[#8a5d10] bg-[#fdeec8]' : 'border-[#4a311f]/20 bg-[#fffdf7]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 font-bold">
                          <span className="truncate">{cand.name}</span>
                          <span
                            className="shrink-0 rounded px-1 py-0.5 text-[7.5px] text-white"
                            style={{ backgroundColor: PERSONALITY_COLORS[cand.personality] }}
                          >
                            {cand.personality.toUpperCase()}
                          </span>
                        </div>
                        <div className="text-[8.5px] text-[#6b4d34]">{cand.house} · Dukungan {Math.round(cand.support)}%</div>
                        <div className="mt-0.5 text-[8.5px] leading-tight text-[#4a311f]">{cand.manifesto}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => engine?.joinImperialCoalition(cand.id)}
                        className={`mt-1.5 rounded px-1.5 py-0.5 text-[8.5px] font-bold ${
                          joined ? 'bg-[#2f7d42] text-white' : 'bg-[#4a311f] text-[#ffd97d]'
                        }`}
                      >
                        {joined ? 'Koalisi Aktif' : 'Gabung Koalisi'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Takhta Raja & Kekuasaan Penuh */}
          {(rr.isKing || rr.coupHistory.length > 0) && (
            <div className="rounded-lg border border-[#c9971c]/60 bg-[#fff6d6] p-2.5">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 font-bold text-[#78350f]">
                  <Crown className="h-3.5 w-3.5 text-[#b45309]" />
                  {rr.isKing ? 'Takhta Raja Elaria — Kekuasaan Penuh' : 'Riwayat Takhta & Kudeta'}
                </div>
                {rr.isKing && (
                  <span className="rounded bg-[#78350f] px-1.5 py-0.5 text-[9px] font-bold text-[#fff3c4]">
                    Kas: {rr.royalTreasury}g
                  </span>
                )}
              </div>

              {rr.isKing && (
                <div className="flex flex-col gap-2">
                  {/* Ketidakpuasan / Risiko Kudeta */}
                  <div>
                    <div className="mb-0.5 flex items-center justify-between text-[9px]">
                      <span className={rr.unrest >= 70 ? 'font-bold text-[#9c231c]' : 'text-[#6b4d34]'}>
                        Ketidakpuasan Rakyat (Risiko Kudeta){rr.unrest >= 70 ? ' — BAHAYA!' : ''}
                      </span>
                      <span className="font-bold tabular-nums">{Math.round(rr.unrest)}/100</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#4a311f]/15">
                      <div
                        className={`h-full transition-all ${
                          rr.unrest >= 70
                            ? 'bg-[#c4453c]'
                            : rr.unrest >= 40
                            ? 'bg-[#d97706]'
                            : 'bg-[#3b8a46]'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, rr.unrest))}%` }}
                      />
                    </div>
                  </div>

                  {/* Ekonomi Kerajaan: Pajak, Subsidi, Kas */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5 rounded border border-[#78350f]/20 bg-[#fffdf5] p-1.5">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[9px] font-bold text-[#6b4d34]">Pajak:</span>
                      {ROYAL_TAX_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => engine?.setRoyalTaxRate(opt.id)}
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                            rr.taxRate === opt.id
                              ? opt.id === 'extreme'
                                ? 'bg-[#9c231c] text-white'
                                : 'bg-[#8a5d10] text-white'
                              : 'border border-[#4a311f]/20 bg-[#f7ebd1] text-[#3a2415]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => engine?.toggleRoyalSubsidy()}
                        className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                          rr.subsidyActive
                            ? 'border-[#1f5c2e] bg-[#2f7d42] text-white'
                            : 'border-[#4a311f]/20 bg-[#f7ebd1] text-[#3a2415]'
                        }`}
                      >
                        Subsidi {rr.subsidyActive ? 'ON' : 'OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() => engine?.withdrawRoyalTreasury(200)}
                        disabled={rr.royalTreasury <= 0}
                        className="rounded bg-[#b45309] px-1.5 py-0.5 text-[9px] font-bold text-white disabled:opacity-50"
                      >
                        Ambil 200g
                      </button>
                    </div>
                  </div>

                  {/* Gudang Senjata & Pengawal Kerajaan */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5 rounded border border-[#78350f]/20 bg-[#fffdf5] p-1.5">
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => engine?.claimRoyalArsenal()}
                        disabled={rr.royalArsenalClaimed}
                        className="inline-flex items-center gap-1 rounded border border-[#2f1c10] bg-[#78350f] px-2 py-0.5 text-[9px] font-bold text-[#fff3c4] disabled:opacity-50"
                      >
                        <Shield className="h-3 w-3" />
                        {rr.royalArsenalClaimed ? 'Perlengkapan Diambil' : 'Ambil Perlengkapan Kerajaan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => engine?.summonRoyalGuards(2, rr.royalGuardOrder)}
                        className="inline-flex items-center gap-1 rounded bg-[#3b6e8c] px-2 py-0.5 text-[9px] font-bold text-white"
                      >
                        <Users className="h-3 w-3" />
                        Panggil 2 Pengawal (180g)
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[9px] text-[#6b4d34]">
                        Aktif: <b>{rr.royalGuardsActive}</b>
                      </span>
                      {ROYAL_GUARD_ORDERS.map((ord) => (
                        <button
                          key={ord.id}
                          type="button"
                          onClick={() => engine?.setRoyalGuardOrder(ord.id)}
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                            rr.royalGuardOrder === ord.id
                              ? 'bg-[#2f1e14] text-[#ffd97d]'
                              : 'border border-[#4a311f]/20 bg-[#f7ebd1] text-[#3a2415]'
                          }`}
                        >
                          {ord.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Panel Invasi Wilayah */}
                  {activeTarget && (
                    <div className="flex flex-col gap-1 rounded border border-[#c4453c]/35 bg-[#fde8e6]/60 p-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[9px] font-bold text-[#7a1b16]">Target Invasi:</span>
                        <select
                          value={activeTarget.key}
                          onChange={(e) => setInvasionTargetKey(e.target.value)}
                          className="min-w-[140px] flex-1 rounded border border-[#4a311f]/30 bg-white px-1.5 py-0.5 text-[9px] text-[#3a2415]"
                        >
                          {invasionTargets.map((t) => (
                            <option key={t.key} value={t.key}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => engine?.launchRoyalInvasion(activeTarget.name, activeTarget.kind, false)}
                          className="rounded bg-[#8a5d10] px-2 py-0.5 text-[9px] font-bold text-white"
                        >
                          Invasi
                        </button>
                        <button
                          type="button"
                          onClick={() => engine?.launchRoyalInvasion(activeTarget.name, activeTarget.kind, true)}
                          className="rounded bg-[#9c231c] px-2 py-0.5 text-[9px] font-bold text-white"
                        >
                          Invasi Brutal
                        </button>
                      </div>
                      {rr.invasionLog.length > 0 && (
                        <div className="flex flex-col gap-0.5 text-[8.5px] text-[#6b2d26]">
                          {rr.invasionLog.slice(0, 3).map((inv, idx) => (
                            <div key={`${inv.day}_${inv.targetName}_${idx}`}>
                              • H{inv.day}: {inv.brutal ? 'Invasi Brutal' : 'Invasi'} <b>{inv.targetName}</b> ({inv.kind}) — Jarahan +{inv.lootGold}g
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {rr.coupHistory.length > 0 && (
                <div className="mt-1.5 rounded border border-[#9c231c]/35 bg-[#fde8e6] px-2 py-1 text-[9px] text-[#7a1b16]">
                  <b>Catatan Kudeta ({rr.coupCount}x):</b>{' '}
                  {rr.coupHistory
                    .slice(0, 2)
                    .map((c) => `H${c.day} (${c.reason})`)
                    .join(' · ')}
                </div>
              )}
            </div>
          )}

          {/* Jenjang Jabatan Kekaisaran & Kekuasaan Khusus */}
          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1 font-bold">
                  <Building2 className="h-3.5 w-3.5 text-[#8a5d10]" />
                  Jenjang Jabatan Kekaisaran: {currentCareerTier.label} (Lv.{ic.level}/5)
                </div>
                <div className="text-[9px] text-[#6b4d34]">
                  Dekrit diterbitkan: <b>{ic.decreesIssued}</b>
                  {nextCareerTier && (
                    <>
                      {' '}· Syarat <b>{nextCareerTier.label}</b>: Rep {nextCareerTier.reqRep}, Kontribusi {nextCareerTier.reqContrib}, {nextCareerTier.reqGold}g
                    </>
                  )}
                </div>
              </div>
              {nextCareerTier && (
                <button
                  type="button"
                  onClick={() => engine?.promoteImperialCareer()}
                  className="rounded border border-[#2f1c10] bg-[#8a5d10] px-2.5 py-1 text-[10px] font-bold text-white"
                >
                  Promosi Jabatan
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {IMPERIAL_CAREER_TIERS.filter((t) => Boolean(t.powerKey)).map((tier) => {
                const key = tier.powerKey!;
                const unlocked = ic.unlockedPowers.includes(key);
                const cdDay = ic.powerCooldownDay?.[key] ?? -99;
                const onCooldown = hud.day <= cdDay;
                return (
                  <div
                    key={tier.rank}
                    className={`flex items-center justify-between gap-1.5 rounded border px-2 py-1 text-[9px] ${
                      unlocked
                        ? 'border-[#8a5d10]/35 bg-[#f7ebd1]'
                        : 'border-[#4a311f]/15 bg-[#f3ecdc]/60 opacity-75'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-bold">{tier.powerLabel}</div>
                      <div className="truncate text-[8.5px] text-[#6b4d34]">{tier.powerDesc}</div>
                    </div>
                    <button
                      type="button"
                      disabled={!unlocked || onCooldown}
                      onClick={() => engine?.useImperialPower(key)}
                      className="shrink-0 rounded bg-[#2f1e14] px-2 py-0.5 text-[8.5px] font-bold text-[#ffd97d] disabled:opacity-40"
                    >
                      {!unlocked ? `Lv.${tier.level}` : onCooldown ? `H${cdDay + 1}` : 'Gunakan'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {(rr.isKing || ic.rank !== 'none') && (() => {
            const coupRisk = computeCoupRisk(rr, ic, hud.ecosystem?.livingWorld);
            const rf = rr.isKing
              ? rr.factions ?? { loyalists: 58, nobles: 52, merchants: 55, opposition: 24 }
              : { loyalists: ic.factions?.loyalists ?? 54, nobles: 0, merchants: 0, opposition: ic.factions?.opposition ?? 22 };
            const decreeCd = (rr.isKing ? rr.decreeCooldownDay : ic.decreeCooldownDay) ?? -99;
            const decreeReady = hud.day > decreeCd;
            const statues = (rr.isKing ? rr.statueCount : ic.statueCount) ?? 0;
            const grudgeCount = hud.ecosystem?.livingWorld?.grudges?.length ?? 0;
            return (
              <div className="rounded-lg border border-[#7c2d12]/35 bg-[#fff5eb] p-2.5 text-[9.5px] text-[#431407]">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold">Faksi Istana &amp; Stabilitas Takhta</div>
                  <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${coupRisk >= 60 ? 'bg-[#9c231c] text-white' : coupRisk >= 35 ? 'bg-[#d97706] text-white' : 'bg-[#2f7d42] text-white'}`}>
                    Risiko Kudeta: {coupRisk}%
                  </span>
                </div>
                <div className="mb-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  <div className="rounded border border-[#2f7d42]/30 bg-[#ecfdf5] px-2 py-1">
                    Pendukung: <b>{rf.loyalists}%</b>
                  </div>
                  <div className="rounded border border-[#9c231c]/30 bg-[#fef2f2] px-2 py-1">
                    Oposisi: <b>{rf.opposition}%</b>
                  </div>
                  {rr.isKing && (
                    <>
                      <div className="rounded border border-[#78350f]/25 bg-[#fffbeb] px-2 py-1">
                        Bangsawan: <b>{rf.nobles}%</b>
                      </div>
                      <div className="rounded border border-[#1d4ed8]/25 bg-[#eff6ff] px-2 py-1">
                        Pedagang: <b>{rf.merchants}%</b>
                      </div>
                    </>
                  )}
                </div>
                <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[9px] text-[#7c2d12]">
                  <span>Patung: <b>{statues}</b></span>
                  <span>Dendam Aktif: <b>{grudgeCount}</b></span>
                  {rr.isKing && rr.activeDecreeNote && <span>· {rr.activeDecreeNote}</span>}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => engine?.performThroneMitigation('charity')}
                    className="rounded border border-[#1f5c2e] bg-[#2f7d42] px-2 py-1 text-[9px] font-bold text-white"
                  >
                    Sedekah (120g)
                  </button>
                  <button
                    type="button"
                    disabled={!decreeReady}
                    onClick={() => engine?.performThroneMitigation('decree')}
                    className="rounded border border-[#1d4ed8] bg-[#2563eb] px-2 py-1 text-[9px] font-bold text-white disabled:opacity-45"
                  >
                    {decreeReady ? 'Terbitkan Dekrit' : `Dekrit (H${decreeCd + 1})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => engine?.performThroneMitigation('statue')}
                    className="rounded border border-[#78350f] bg-[#b45309] px-2 py-1 text-[9px] font-bold text-white"
                  >
                    Bangun Patung (220g + 10 Batu)
                  </button>
                </div>
              </div>
            );
          })()}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div>
              <div className="font-bold">Karier Politik: {pol.playerRank}</div>
              <div className="text-[9px] text-[#6b4d34]">
                Pengaruh: {pol.politicalInfluence}/100 · Dukungan Bangsawan: {pol.nobleSupport}/100 · Reputasi Desa: {hud.villageSummary?.reputation ?? 0}
              </div>
              {nextRank.next && (
                <div className="text-[9px] text-[#5e4129]">
                  Syarat <b>{nextRank.next}</b>: Rep {nextRank.reqRep}, Pengaruh {nextRank.reqInfluence}, Dukungan {nextRank.reqSupport}, {nextRank.reqGold}g
                </div>
              )}
            </div>
            {nextRank.next && (
              <button
                type="button"
                onClick={() => engine?.advancePoliticalRank()}
                className="rounded border border-[#2f1c10] bg-[#8a5d10] px-2.5 py-1 text-[10px] font-bold text-white"
              >
                Ajukan Promosi
              </button>
            )}
          </div>

          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div className="mb-1 text-[10px] font-bold">
              Dinasti & Suksesi — Risiko Krisis: {pol.successionRisk}% ({pol.crisis})
            </div>
            <div className="text-[9px] text-[#6b4d34]">
              Pewaris: <b>{pol.heirName}</b> · Perjanjian Damai: {pol.peaceTreaties}
            </div>
            <div className="mt-1 flex flex-col gap-0.5 text-[9px] italic">
              {pol.successionHistory.slice(0, 3).map((h, i) => (
                <div key={i}>• {h}</div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div className="mb-1.5 flex items-center gap-1 text-[10px] font-bold">
              <Swords className="h-3.5 w-3.5 text-[#c4453c]" />
              Perang & Pemberontakan Aktif ({pol.activeWars.length})
            </div>
            {pol.activeWars.length === 0 ? (
              <div className="text-[10px] text-[#266923]">Kekaisaran sedang damai.</div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {pol.activeWars.map((w) => (
                  <div key={w.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#c4453c]/40 bg-[#fde8e6] px-2 py-1.5 text-[9px]">
                    <div>
                      <b>{w.opponent}</b> ({w.kind}) · Intensitas {w.intensity} · Pergeseran batas {w.borderShift}
                    </div>
                    <button
                      type="button"
                      onClick={() => engine?.negotiateEmpirePeace(w.id)}
                      className="rounded border border-[#22666b] bg-[#e6f7f5] px-2 py-0.5 font-bold text-[#17484d]"
                    >
                      Perjanjian Damai (120g)
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* BUKU BESAR KEKAISARAN (LEDGER) */}
      {sub === 'ledger' && (
        <div className="flex flex-col gap-2.5">
          {/* Active Trade Contracts & Guild Rep */}
          {emp.capitalEconomy && (() => {
            const ce = emp.capitalEconomy;
            const contracts = ce.contracts ?? [];
            const activeContracts = contracts.filter((c) => c.status === 'active');
            return (
              <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-[#4a311f]">
                    <Store className="h-3.5 w-3.5 text-[#8a5d10]" />
                    Kontrak Suplai Dagang Antar-Distrik ({activeContracts.length})
                  </div>
                  <span className="rounded border border-[#8a5d10]/40 bg-[#fdeec8] px-1.5 py-0.5 text-[8.5px] font-bold text-[#6e4c0e]">
                    Reputasi Guild: {ce.tradeGuildRep ?? 0}
                  </span>
                </div>
                {contracts.length === 0 ? (
                  <div className="text-[9.5px] italic text-[#7a5838]">
                    Belum ada kontrak suplai hari ini. Kontrak baru terbit otomatis setiap pergantian hari.
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {contracts.map((c) => {
                      const itemName = ITEMS[c.itemId]?.name ?? c.itemId;
                      const have = engine?.countItem(c.itemId) ?? 0;
                      const done = c.status === 'completed';
                      const expired = c.status === 'expired';
                      return (
                        <div
                          key={c.id}
                          className={`flex flex-wrap items-center justify-between gap-2 rounded border px-2 py-1.5 text-[9.5px] ${
                            done
                              ? 'border-[#2c6628]/40 bg-[#e3f5df]'
                              : expired
                                ? 'border-[#9c231c]/35 bg-[#fde8e6]'
                                : 'border-[#4a311f]/20 bg-[#f7ebd1]'
                          }`}
                        >
                          <div>
                            <div className="font-bold text-[#2f1c10]">
                              {c.targetName} — {itemName} ({c.deliveredQty}/{c.targetQty})
                            </div>
                            <div className="text-[8.5px] text-[#6b4d34]">
                              Hadiah: <b>{c.rewardGold}g</b> + {c.rewardGuildRep} Rep Guild · Batas: Hari {c.deadlineDay}
                            </div>
                          </div>
                          {c.status === 'active' ? (
                            <button
                              type="button"
                              disabled={have <= 0}
                              onClick={() => engine?.deliverTradeContract(c.id)}
                              className="rounded border border-[#2c6628]/60 bg-[#e3f5df] px-2 py-1 text-[9px] font-bold text-[#1e5c1f] hover:bg-[#cdebc6] disabled:opacity-40"
                            >
                              Kirim ({have} di tas)
                            </button>
                          ) : (
                            <span className="text-[8.5px] font-bold uppercase text-[#5c4028]">
                              {done ? 'Selesai' : 'Kedaluwarsa'}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Richest Merchant Leaderboard */}
          {emp.capitalEconomy && (() => {
            const ce = emp.capitalEconomy;
            const playerWealth = computePlayerMerchantWealth(hud.coins, ce, hud.inventory);
            const { entries, playerPosition } = buildMerchantLeaderboard(hud.playerName, playerWealth, ce);
            return (
              <div className="rounded-lg border border-[#c99520]/50 bg-[#fff8e6] p-2.5">
                <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold text-[#6e4c0e]">
                  <span className="flex items-center gap-1">
                    <Crown className="h-3.5 w-3.5 text-[#b45309]" />
                    Buku Besar Orang Terkaya (Posisi #{playerPosition})
                  </span>
                  <span className="text-[8.5px]">Total {entries.length} pedagang</span>
                </div>
                <div className="flex flex-col gap-1">
                  {entries.map((entry, idx) => (
                    <div
                      key={entry.id}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded border px-2 py-1 text-[9px] ${
                        entry.isPlayer
                          ? 'border-[#8a5d10] bg-[#fdeec8]'
                          : 'border-[#4a311f]/15 bg-[#f7ebd1]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold">#{idx + 1} {entry.name}{entry.isPlayer ? ' (Kamu)' : ''}</span>
                        <span className="text-[#6b4d34]">{entry.stallName}</span>
                        {entry.hoarding && (
                          <span className="rounded bg-[#b45309] px-1 text-[7.5px] font-bold text-white">HOARDING</span>
                        )}
                        {(entry.embargoDays ?? 0) > 0 && (
                          <span className="rounded bg-[#5c2c8c] px-1 text-[7.5px] font-bold text-white">EMBARGO</span>
                        )}
                        {(entry.boycottedDays ?? 0) > 0 && (
                          <span className="rounded bg-[#374151] px-1 text-[7.5px] font-bold text-white">BOIKOT</span>
                        )}
                      </div>
                      <span className="font-bold text-[#2f1c10]">
                        {entry.wealth.toLocaleString('id-ID')}g
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* 5 Dewa Cahaya & Bandit Generation */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-[#d97706]/40 bg-[#fffbeb] p-2.5">
              <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-[#92400e]">
                <span>Riwayat 5 Dewa Cahaya</span>
                {hud.fiveGodsTitle && (
                  <span className="rounded bg-[#fde68a] px-1.5 py-0.5 text-[8px] font-bold text-[#78350f]">
                    {hud.fiveGodsTitle}
                  </span>
                )}
              </div>
              {(() => {
                const fg = hud.civilization?.fiveGods;
                if (!fg || fg.gods.length === 0) {
                  return (
                    <div className="text-[9.5px] italic text-[#7a5838]">
                      Belum ada manifestasi 5 Dewa Cahaya yang tercatat.
                    </div>
                  );
                }
                return (
                  <div className="flex flex-col gap-1 text-[9px]">
                    <div className="text-[#78350f]">
                      Status: <b>{fg.condemnationActive ? 'Vonis Aktif' : fg.condemnationArmed ? 'Siaga' : 'Damai'}</b> · Selesai: <b>{fg.completedCount}</b>
                    </div>
                    {fg.gods.map((g) => (
                      <div key={g.id} className="flex items-center justify-between rounded border border-[#d97706]/25 bg-[#fef3c7]/60 px-1.5 py-0.5">
                        <span className="font-bold text-[#78350f]">{g.name}</span>
                        <span className="text-[8.5px] text-[#92400e]">
                          {g.hp > 0 ? `HP ${Math.round(g.hp)}/${g.maxHp}` : 'Tumbang'}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
              <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-[#3a2415]">
                <span>Generasi &amp; Umur Bandit</span>
                <span className="text-[8.5px] text-[#6b4d34]">
                  Gen #{hud.banditSummary?.generation ?? 1}
                </span>
              </div>
              {(() => {
                const bs = hud.banditSummary;
                if (!bs) {
                  return <div className="text-[9.5px] italic text-[#7a5838]">Belum ada catatan bandit.</div>;
                }
                return (
                  <div className="flex flex-col gap-1 text-[9px]">
                    <div className="text-[#6b4d34]">
                      Karavan dirampok: <b>{bs.totalCaravansRaided}</b> · Bandit dikalahkan: <b>{bs.totalBanditsDefeated}</b>
                    </div>
                    {bs.units.length === 0 ? (
                      <div className="italic text-[#7a5838]">Tidak ada bandit aktif saat ini.</div>
                    ) : (
                      bs.units.slice(0, 6).map((u) => (
                        <div key={u.id} className="flex items-center justify-between rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-1.5 py-0.5">
                          <span className="font-bold">
                            {u.name} {u.isChild ? '(Anak)' : ''}
                          </span>
                          <span className="text-[8.5px] text-[#5c4028]">
                            {u.ageDays}/{u.maxAgeDays} hr{u.aggro ? ' · Agresif' : ''}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Riwayat Generasi & Pernikahan */}
          <div className="rounded-lg border border-[#a84a68]/35 bg-[#fff5f8] p-2.5">
            <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-[#831843]">
              <span>Riwayat Generasi &amp; Pernikahan</span>
              <span className="text-[8.5px] text-[#9d174d]">
                Anak: <b>{hud.family?.children?.length ?? 0}</b>
              </span>
            </div>
            {(() => {
              const events = (hud.civilization?.events ?? []).filter(
                (e) => e.kind === 'marriage' || e.kind === 'birth' || e.kind === 'generation'
              );
              if (events.length === 0) {
                return (
                  <div className="text-[9.5px] italic text-[#83435a]">
                    Belum ada catatan pernikahan, kelahiran, atau pergantian generasi.
                  </div>
                );
              }
              return (
                <div className="flex max-h-36 flex-col gap-1 overflow-y-auto pr-0.5 text-[9px]">
                  {events.slice(0, 12).map((ev, i) => (
                    <div
                      key={`${ev.day}_${i}_${ev.title}`}
                      className="flex flex-col rounded border border-[#a84a68]/20 bg-white/80 px-1.5 py-1"
                    >
                      <div className="flex items-center justify-between gap-1 font-bold text-[#5e1c37]">
                        <span className="truncate">{ev.title}</span>
                        <span className="shrink-0 text-[8px] text-[#9d174d]">H{ev.day}</span>
                      </div>
                      <span className="text-[8.5px] text-[#6e3a50]">{ev.detail}</span>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* City Rumors & Alertness */}
          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-[#3a2415]">
              <span>Kabar Burung Kota &amp; Kewaspadaan</span>
              <span className="text-[8.5px] text-[#6b4d34]">
                Waspada: <b>{emp.cityAlertness ?? 0}%</b> · Kasus Senyap: <b>{emp.silentOfficialKills ?? 0}</b>
              </span>
            </div>
            {(emp.cityRumors ?? []).length === 0 ? (
              <div className="text-[9.5px] italic text-[#7a5838]">
                Jalanan Ibu Kota tenang — belum ada rumor mencurigakan beredar.
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                {(emp.cityRumors ?? []).map((r, i) => (
                  <div
                    key={`${i}_${r}`}
                    className="rounded border border-[#4a311f]/15 bg-[#f7ebd1] px-2 py-1 text-[9px] italic text-[#4a311f]"
                  >
                    &ldquo;{r}&rdquo;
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
