import { useState } from 'react';
import {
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
import { getNextPoliticalRank } from '../game/empire';
import { REGION_LABELS } from '../game/regionalEconomy';
import type { ElariaEngine } from '../game/engine';
import type { HudSnapshot } from '../game/types';

type EmpireSubTab = 'capital' | 'law' | 'economy' | 'politics';

export function EmpirePanel({ hud, engine }: { hud: HudSnapshot; engine: ElariaEngine | null }) {
  const [sub, setSub] = useState<EmpireSubTab>('capital');
  const emp = hud.ecosystem?.empire;
  const [selectedLocId, setSelectedLocId] = useState<string>('emp_capital');

  if (!emp) {
    return (
      <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/70 p-4 text-center text-xs text-[#63452c]">
        Data Kekaisaran Aurelia sedang disiapkan...
      </div>
    );
  }

  const law = emp.law;
  const pol = emp.politics;
  const selectedLoc = emp.locations.find((l) => l.id === selectedLocId) ?? emp.locations[0];
  const nextRank = getNextPoliticalRank(pol.playerRank);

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

          {/* 9 Districts of Capital */}
          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-2.5">
            <div className="mb-1.5 flex items-center gap-1 text-[10px] font-bold">
              <Building2 className="h-3.5 w-3.5 text-[#8a5d10]" />
              Distrik Ibu Kota Aurelia Grandis (9 Kawasan)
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
                {law.courtVerdict && <div className="text-[9px] font-semibold">Vonis: {law.courtVerdict}</div>}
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
                      onClick={() => engine?.triggerImperialTrialOrArrest('serve_jail')}
                      className="rounded border border-[#8c1d18] bg-[#c4453c] px-2 py-1 text-[9px] font-bold text-white"
                    >
                      Jalani Penjara
                    </button>
                  </>
                )}
              </div>
            </div>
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
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => engine?.tradeRegionalCommodity(selectedLoc.id, itemId, 'buy')}
                        className="rounded bg-[#3b6e8c] px-1.5 py-0.5 text-[9px] font-bold text-white"
                      >
                        Beli {pr?.buyPrice ?? 0}g
                      </button>
                      <button
                        type="button"
                        onClick={() => engine?.tradeRegionalCommodity(selectedLoc.id, itemId, 'sell')}
                        className="rounded bg-[#4f8c46] px-1.5 py-0.5 text-[9px] font-bold text-white"
                      >
                        Jual {pr?.sellPrice ?? 0}g
                      </button>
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
        </div>
      )}

      {/* POLITICS, SUCCESSION & WARS */}
      {sub === 'politics' && (
        <div className="flex flex-col gap-2">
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
    </div>
  );
}
