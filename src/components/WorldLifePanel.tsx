import { useState } from 'react';
import {
  Award,
  BookOpen,
  Castle,
  Crown,
  Gift,
  Handshake,
  KeyRound,
  MapPin,
  MessageCircle,
  Scale,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Users,
  Wrench,
} from 'lucide-react';
import { ITEMS } from '../game/constants';
import {
  ROLE_LABELS,
  SECRET_DOCUMENTS,
  computeLivingTradePrice,
  getSeasonalModifiers,
  getTotalDefensePower,
  isHeroAuraActive,
} from '../game/livingWorld';
import { getSettlementPopulationCounts } from '../game/worldPopulation';
import type { ElariaEngine } from '../game/engine';
import type { HudSnapshot, SecretDocId } from '../game/types';

type SubTab = 'npcs' | 'diplomacy' | 'theft' | 'defenses';

export function WorldLifePanel({ hud, engine }: { hud: HudSnapshot; engine: ElariaEngine | null }) {
  const [tab, setTab] = useState<SubTab>('npcs');
  const [roleFilter, setRoleFilter] = useState<'all' | 'trade' | 'military' | 'civic'>('all');
  const lw = hud.ecosystem?.livingWorld;

  if (!lw) {
    return (
      <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/70 p-4 text-center text-xs text-[#63452c]">
        Memuat kehidupan dunia &amp; diplomasi...
      </div>
    );
  }

  const auraActive = isHeroAuraActive(lw, hud.day);
  const auraDaysLeft = auraActive ? Math.max(0, lw.honors.heroAuraExpiresDay - hud.day + 1) : 0;
  const seasonMods = getSeasonalModifiers(hud.season);
  const defPwr = getTotalDefensePower(lw);
  const hasTradeIntel = lw.readDocuments.includes('doc_trade_intel');
  const hasForgedId = hud.inventory.some((s) => s?.item === 'forged_identity' && s.count > 0);
  const hasLockpick = hud.inventory.some((s) => s?.item === 'lockpick_set' && s.count > 0);
  const hasCloak = hud.inventory.some((s) => (s?.item === 'infiltration_cloak' || s?.item === 'stealth_armor') && s.count > 0);
  const hasHammer = hud.inventory.some((s) => s?.item === 'builder_hammer' && s.count > 0);

  const countInv = (itemId: string) =>
    hud.inventory.reduce((acc, s) => (s && s.item === itemId ? acc + s.count : acc), 0);

  const filteredNpcs = lw.npcs.filter((n) => {
    if (roleFilter === 'trade') {
      return ['merchant', 'blacksmith', 'armorer', 'wandering_trader', 'artisan'].includes(n.role);
    }
    if (roleFilter === 'military') {
      return ['guard', 'soldier', 'commander', 'hunter', 'adventurer'].includes(n.role);
    }
    if (roleFilter === 'civic') {
      return ['farmer', 'rancher', 'healer', 'alchemist', 'worker', 'noble', 'official', 'traveler'].includes(n.role);
    }
    return true;
  });

  const moralBadge =
    lw.moralAlignment.label === 'anti_hero' || lw.moralAlignment.isAntiHero
      ? 'bg-[#efe4fa] text-[#4a1d6b] border-[#8b5cf6]'
      : lw.moralAlignment.label === 'baik'
        ? 'bg-[#d8f3dc] text-[#1b4332] border-[#52b788]'
        : lw.moralAlignment.label === 'jahat'
          ? 'bg-[#fde8e6] text-[#7a1612] border-[#c4453c]'
          : 'bg-[#f4ecd8] text-[#59412b] border-[#b09874]';

  const statusColor = (status: string) => {
    switch (status) {
      case 'sekutu':
        return 'bg-[#d8f3dc] text-[#1b4332]';
      case 'ramah':
        return 'bg-[#e3f2fd] text-[#1565c0]';
      case 'waspada':
        return 'bg-[#fff3cf] text-[#8a5d10]';
      case 'musuh':
        return 'bg-[#fde8e6] text-[#8c231c]';
      default:
        return 'bg-[#efe6d2] text-[#5a422b]';
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Top Status Banner: Anti-Hero Spectrum + Hero Aura + Season */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className={`rounded-lg border px-2.5 py-2 text-[10px] ${moralBadge}`}>
          <div className="flex items-center gap-1.5 font-bold uppercase">
            <Scale className="h-3.5 w-3.5" />
            <span>
              {lw.moralAlignment.identityLabel ?? (lw.moralAlignment.label === 'anti_hero' ? 'Anti-Hero' : lw.moralAlignment.label)} ({lw.moralAlignment.score})
            </span>
          </div>
          <div className="mt-0.5 opacity-90">
            Baik: {lw.moralAlignment.goodDeeds} · Gelap: {lw.moralAlignment.evilDeeds}
            {lw.moralAlignment.isAntiHero ? ' · Anti-Hero' : ''}
          </div>
        </div>
        <div
          className={`rounded-lg border px-2.5 py-2 text-[10px] ${
            auraActive
              ? 'border-[#d4a017] bg-[#fff5d6] text-[#6e4b00]'
              : 'border-[#4a311f]/20 bg-[#f7ebd1]/80 text-[#5a422b]'
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold">
            <Crown className="h-3.5 w-3.5" />
            <span>{lw.honors.activeTitle ?? 'Pengembara Bebas'}</span>
          </div>
          <div className="mt-0.5">
            {auraActive
              ? `Aura Pahlawan aktif (${auraDaysLeft} hari tersisa)`
              : `Medali permanen: ${lw.honors.medals.length}`}
          </div>
        </div>
        <div className="rounded-lg border border-[#4a311f]/20 bg-[#eef5fb] px-2.5 py-2 text-[10px] text-[#284763]">
          <div className="font-bold">Musim {hud.season} (Panen {Math.round(seasonMods.cropYieldMult * 100)}%)</div>
          <div className="mt-0.5 leading-snug">{seasonMods.ambientLabel}</div>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'npcs', label: 'NPC & Wilayah', icon: Users },
            { id: 'diplomacy', label: 'Diplomasi & Jasa', icon: Handshake },
            { id: 'theft', label: 'Pencurian & Intel', icon: KeyRound },
            { id: 'defenses', label: 'Pertahanan & Gaib', icon: Shield },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                tab === t.id
                  ? 'border-[#2f1c10] bg-[#3f6f8a] text-white'
                  : 'border-[#4a311f]/25 bg-[#f7ebd1] text-[#3a2415] hover:bg-[#efe0bb]'
              }`}
            >
              <Icon className="h-3 w-3" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PERSISTENT NPCs & SMALL KINGDOMS */}
      {tab === 'npcs' && (
        <div className="flex flex-col gap-3">
          {/* Live World Population Summary across ALL settlements */}
          {lw.worldPopulation && (() => {
            const wp = lw.worldPopulation;
            const counts = getSettlementPopulationCounts(wp);
            const totalAlive = wp.npcs.filter((n) => n.alive).length;
            const entries = [
              ...(hud.ecosystem?.empire?.locations.map((l) => ({
                id: l.id,
                name: l.name,
                tx: l.mapTx,
                ty: l.mapTy,
                color: l.kind === 'capital' ? '#c28b29' : '#3f6f8a',
              })) ?? []),
              ...(hud.civilization?.settlements
                .filter((s) => s.specialty !== 'goblin')
                .map((s) => ({
                  id: s.id,
                  name: `Desa ${s.name}`,
                  tx: s.mapTx,
                  ty: s.mapTy,
                  color: '#4f8c46',
                })) ?? []),
              ...lw.kingdoms.map((k) => ({
                id: k.id,
                name: k.name,
                tx: k.mapTx,
                ty: k.mapTy,
                color: '#6b4c9a',
              })),
            ];
            return (
              <div className="rounded-lg border border-[#4a311f]/25 bg-[#eef7ed] p-2.5 text-[10px]">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-pixel text-[11px] text-[#1f4d28]">
                    <Users className="h-3.5 w-3.5 text-[#4f8c46]" />
                    <span>Populasi Hidup Dunia ({totalAlive} NPC Aktif)</span>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[9px] font-bold text-[#2b5835]">
                    <span>Lahir: {wp.stats.births}</span>
                    <span>Wafat: {wp.stats.deaths}</span>
                    <span>Pindah: {wp.stats.migrations}</span>
                    <span>Pengungsi: {wp.stats.refugees}</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-3">
                  {entries.map((e) => (
                    <div key={e.id} className="flex items-center justify-between gap-1 rounded border border-[#4a311f]/15 bg-white/80 px-2 py-1">
                      <span className="truncate font-semibold text-[#2f1c10]">{e.name}</span>
                      <div className="flex shrink-0 items-center gap-1">
                        <span className="rounded bg-[#d8f3dc] px-1.5 py-0.5 text-[9px] font-bold text-[#1b4332]">
                          {counts[e.id] ?? 0} NPC
                        </span>
                        <button
                          type="button"
                          onClick={() => engine?.pinWorldLocation(e.tx, e.ty, e.name, e.color)}
                          className="rounded border border-[#4a311f]/20 bg-[#f7ebd1] p-0.5 hover:bg-[#e8d2a4]"
                          title="Pin lokasi di peta"
                        >
                          <MapPin className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                {wp.events.length > 0 && (
                  <div className="mt-1.5 border-t border-[#4a311f]/10 pt-1 text-[9px] text-[#355a3e]">
                    Kabar terbaru: <b>{wp.events[0].title}</b> — {wp.events[0].detail}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Small Kingdoms */}
          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/80 p-2.5">
            <div className="mb-1.5 flex items-center gap-1.5 font-pixel text-[11px] text-[#3a2415]">
              <Castle className="h-3.5 w-3.5 text-[#3f6f8a]" />
              <span>Kerajaan Kecil &amp; Wilayah Tetangga</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {lw.kingdoms.map((k) => (
                <div key={k.id} className="rounded-md border border-[#4a311f]/15 bg-[#f7ebd1]/70 p-2 text-[10px]">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#2f1c10]">{k.name}</div>
                      <div className="text-[#63452c]">{k.ruler} · {k.title}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => engine?.pinWorldLocation(k.mapTx, k.mapTy, k.name, '#3f6f8a')}
                      className="flex shrink-0 items-center gap-0.5 rounded border border-[#4a311f]/25 bg-white/80 px-1.5 py-0.5 text-[9px] font-bold"
                    >
                      <MapPin className="h-2.5 w-2.5" /> Pin
                    </button>
                  </div>
                  <div className="mt-1 text-[#4a3420]">
                    Pop {k.population} · Pasukan {k.troops} · Ekonomi {k.economyScore}/100
                  </div>
                  <div className="mt-0.5 text-[#6e5035]">{k.specialty}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Role Filter + Persistent Roster */}
          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/80 p-2.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-pixel text-[11px] text-[#3a2415]">
                <Users className="h-3.5 w-3.5 text-[#4f8c46]" />
                <span>Penduduk Tetap ({lw.npcs.length} Identitas)</span>
              </div>
              <div className="flex gap-1">
                {(
                  [
                    ['all', 'Semua'],
                    ['trade', 'Dagang'],
                    ['military', 'Militer'],
                    ['civic', 'Warga'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRoleFilter(key)}
                    className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                      roleFilter === key
                        ? 'border-[#2f1c10] bg-[#4f8c46] text-white'
                        : 'border-[#4a311f]/20 bg-[#f7ebd1] text-[#3a2415]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid max-h-80 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {filteredNpcs.map((npc) => {
                const fac = lw.factions.find((f) => f.id === npc.faction);
                return (
                  <div key={npc.id} className="rounded-md border border-[#4a311f]/15 bg-[#f7ebd1]/65 p-2 text-[10px]">
                    <div className="flex items-start justify-between gap-1">
                      <div>
                        <div className="font-bold text-[#2f1c10]">{npc.name}</div>
                        <div className="text-[9px] font-semibold text-[#63452c]">
                          {ROLE_LABELS[npc.role]} · {npc.homeBuilding}
                        </div>
                      </div>
                      <span className="shrink-0 rounded bg-[#efe0bb] px-1.5 py-0.5 text-[9px] font-bold text-[#4a311f]">
                        {npc.gold}g
                      </span>
                    </div>
                    <div className="mt-1 text-[#3a2415]">
                      <span className="font-semibold">Jadwal:</span> {npc.scheduleActivity}
                    </div>
                    <div className="text-[#59412b]">
                      <span className="font-semibold">Butuh:</span> {npc.need}
                    </div>
                    <div className="text-[#59412b]">
                      <span className="font-semibold">Tujuan:</span> {npc.personalGoal}
                    </div>
                    <div className="mt-0.5 flex flex-wrap gap-1 text-[9px] text-[#6e5035]">
                      <span>Sikap: {npc.playerAttitude}</span>
                      {npc.relationships.map((r) => (
                        <span key={r.npcId}>· {r.name} ({r.bond})</span>
                      ))}
                    </div>

                    <div className="mt-1.5 flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => engine?.talkToRegionalNpc(npc.id)}
                        className="flex items-center gap-0.5 rounded bg-[#e3f2fd] px-1.5 py-0.5 text-[9px] font-bold text-[#1565c0]"
                      >
                        <MessageCircle className="h-2.5 w-2.5" /> Bicara
                      </button>
                      <button
                        type="button"
                        onClick={() => engine?.giftRegionalNpc(npc.id)}
                        className="flex items-center gap-0.5 rounded bg-[#e8f5de] px-1.5 py-0.5 text-[9px] font-bold text-[#2c6628]"
                      >
                        <Gift className="h-2.5 w-2.5" /> Hadiah 20g
                      </button>
                    </div>

                    {npc.inventory.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1 border-t border-[#4a311f]/10 pt-1">
                        {npc.inventory.map((st) => {
                          const price = computeLivingTradePrice(st.item, {
                            quality: st.quality,
                            merchantRelation: npc.playerAttitude,
                            economyScore: fac?.economyScore ?? 75,
                            stockCount: st.count,
                            heroAura: auraActive,
                            hasTradeIntel,
                            isBuying: true,
                          });
                          return (
                            <button
                              key={st.item}
                              type="button"
                              onClick={() => engine?.buyFromRegionalNpc(npc.id, st.item)}
                              className="flex items-center gap-1 rounded border border-[#4a311f]/20 bg-white/80 px-1.5 py-0.5 text-[9px] font-semibold text-[#3a2415] hover:bg-[#fff3cf]"
                            >
                              <ShoppingBag className="h-2.5 w-2.5 text-[#a06818]" />
                              <span>{ITEMS[st.item]?.name ?? st.item} ×{st.count} ({price}g)</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: UNIFIED DIPLOMACY & IMPERIAL HONORS */}
      {tab === 'diplomacy' && (
        <div className="flex flex-col gap-3">
          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/80 p-2.5">
            <div className="mb-2 flex items-center gap-1.5 font-pixel text-[11px] text-[#3a2415]">
              <Handshake className="h-3.5 w-3.5 text-[#4f8c46]" />
              <span>Matriks Diplomasi &amp; Faksi Dunia</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {lw.factions.map((f) => (
                <div key={f.id} className="rounded-md border border-[#4a311f]/15 bg-[#f7ebd1]/70 p-2 text-[10px]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-[#2f1c10]">{f.name}</div>
                    <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${statusColor(f.status)}`}>
                      {f.status} ({f.playerRelation})
                    </span>
                  </div>
                  <div className="mt-0.5 text-[#63452c]">Pemimpin: {f.leader} · {f.territory}</div>
                  <div className="text-[#4a3420]">
                    Pop {f.population} · Tentara {f.troops} · Ekonomi {f.economyScore}/100
                    {f.bountyGold > 0 ? <span className="ml-1 font-bold text-[#b82c25]">· Buronan {f.bountyGold}g</span> : null}
                  </div>
                  <div className="mt-0.5 text-[9px] text-[#6e5035]">{f.personality}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-[#d4a017]/50 bg-[#fff8e1] p-2.5 text-[10px]">
            <div className="mb-1.5 flex items-center gap-1.5 font-pixel text-[11px] text-[#6e4b00]">
              <Award className="h-3.5 w-3.5 text-[#c28b29]" />
              <span>Penghargaan &amp; Jasa Kekaisaran</span>
            </div>
            <div className="text-[#59412b]">
              Gelar aktif: <b>{lw.honors.activeTitle ?? 'Belum ada'}</b> · Total hadiah: <b>{lw.honors.totalRewardsGold}g</b> · Akses bangsawan: <b>{lw.honors.nobleFacilityAccess ? 'Terbuka' : 'Terkunci'}</b>
            </div>
            <div className="mt-1 text-[#6e4b00]">
              {auraActive
                ? `Aura Pahlawan aktif ${auraDaysLeft} hari lagi (diskon dagang, penjaga hormat, monster ragu).`
                : 'Kalahkan Naga atau Makhluk Supernatural untuk menerima medali, gelar, senjata kerajaan & Aura Pahlawan selama 4 hari.'}
            </div>
            {lw.honors.medals.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {lw.honors.medals.map((m) => (
                  <span key={m} className="rounded border border-[#d4a017] bg-white/80 px-1.5 py-0.5 text-[9px] font-bold text-[#6e4b00]">
                    {m}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: THEFT, LOCKPICKING & SECRET DOCUMENTS */}
      {tab === 'theft' && (
        <div className="flex flex-col gap-3">
          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/80 p-2.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-pixel text-[11px] text-[#3a2415]">
                <KeyRound className="h-3.5 w-3.5 text-[#8c3d2d]" />
                <span>Target Pencurian &amp; Pembobolan Kunci</span>
              </div>
              <div className="flex flex-wrap items-center gap-1 text-[9px]">
                <span className={`rounded px-1.5 py-0.5 font-bold ${hasLockpick ? 'bg-[#d8f3dc] text-[#1b4332]' : 'bg-[#efe6d2] text-[#6e5035]'}`}>
                  Lockpick: {hasLockpick ? 'Ada' : 'Tidak'}
                </span>
                <span className={`rounded px-1.5 py-0.5 font-bold ${hasCloak ? 'bg-[#d8f3dc] text-[#1b4332]' : 'bg-[#efe6d2] text-[#6e5035]'}`}>
                  Jubah: {hasCloak ? 'Ada' : 'Tidak'}
                </span>
                {hasForgedId && (
                  <button
                    type="button"
                    onClick={() => engine?.useForgedIdentity()}
                    className="rounded bg-[#5c3d82] px-1.5 py-0.5 font-bold text-white"
                  >
                    Pakai Identitas Palsu
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {lw.theftTargets.map((t) => {
                const cdLeft = t.robbedDay !== undefined ? Math.max(0, t.cooldownDays - (hud.day - t.robbedDay)) : 0;
                return (
                  <div key={t.id} className="flex flex-col justify-between rounded-md border border-[#4a311f]/15 bg-[#f7ebd1]/70 p-2 text-[10px]">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#2f1c10]">{t.name}</span>
                        <span className="rounded bg-[#e6cea0] px-1.5 py-0.5 text-[9px] font-bold">
                          Kunci Lv.{t.lockLevel}
                        </span>
                      </div>
                      <div className="text-[#63452c]">{t.locationName} · Saksi: {t.witnessName}</div>
                      <div className="mt-0.5 text-[#4a3420]">
                        Rampasan: {ITEMS[t.lootItem]?.name ?? t.lootItem} + {t.lootGold}g · Risiko dasar {t.riskPercent}%
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={cdLeft > 0}
                      onClick={() => engine?.attemptTheft(t.id)}
                      className={`mt-1.5 rounded px-2 py-1 text-[10px] font-bold ${
                        cdLeft > 0
                          ? 'cursor-not-allowed bg-[#ddd2be] text-[#7a6a53]'
                          : 'bg-[#8c3d2d] text-white hover:bg-[#702f22]'
                      }`}
                    >
                      {cdLeft > 0 ? `Tunggu ${cdLeft} Hari` : 'Bobol & Curi'}
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="mt-1.5 text-[9px] text-[#6e5035]">
              Total jarahan berhasil: {lw.totalStolenItems} barang ({lw.totalStolenGold}g). Barang curian bisa dijual di Pasar Gelap.
            </div>
          </div>

          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/80 p-2.5">
            <div className="mb-2 flex items-center gap-1.5 font-pixel text-[11px] text-[#3a2415]">
              <BookOpen className="h-3.5 w-3.5 text-[#5c3d82]" />
              <span>Dokumen Rahasia Pasar Gelap ({lw.readDocuments.length}/7 Dibaca)</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {(Object.keys(SECRET_DOCUMENTS) as SecretDocId[]).map((docId) => {
                const doc = SECRET_DOCUMENTS[docId];
                const isRead = lw.readDocuments.includes(docId);
                const owned = countInv(docId) > 0;
                return (
                  <div
                    key={docId}
                    className={`rounded-md border p-2 text-[10px] ${
                      isRead
                        ? 'border-[#5c3d82]/50 bg-[#f2ecfa]'
                        : 'border-[#4a311f]/15 bg-[#f7ebd1]/65'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-[#2f1c10]">{doc.title}</span>
                      {isRead ? (
                        <span className="rounded bg-[#5c3d82] px-1.5 py-0.5 text-[9px] font-bold text-white">Aktif</span>
                      ) : owned ? (
                        <button
                          type="button"
                          onClick={() => engine?.readSecretDocument(docId)}
                          className="rounded bg-[#4f8c46] px-1.5 py-0.5 text-[9px] font-bold text-white"
                        >
                          Baca
                        </button>
                      ) : (
                        <span className="text-[9px] font-semibold text-[#7a5b40]">Belum Ada</span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[#543a24]">{isRead ? doc.intelNote : doc.summary}</div>
                    <div className="mt-0.5 text-[9px] font-bold text-[#5c3d82]">{doc.effectLabel}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: DEFENSE STRUCTURES & SUPERNATURAL MONSTERS */}
      {tab === 'defenses' && (
        <div className="flex flex-col gap-3">
          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/80 p-2.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-pixel text-[11px] text-[#3a2415]">
                <Shield className="h-3.5 w-3.5 text-[#4f8c46]" />
                <span>Bangunan Pertahanan Desa ({defPwr.builtCount}/{lw.defenses.length})</span>
              </div>
              <div className="text-[10px] font-bold text-[#3a2415]">
                ATK {defPwr.totalAttack} · DEF {defPwr.totalArmor}
                {hasHammer ? <span className="ml-1 text-[#2c6628]">· Diskon Palu Tukang</span> : null}
              </div>
            </div>
            <div className="grid max-h-64 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {lw.defenses.map((d) => {
                const damaged = d.built && d.hp < d.maxHp;
                const pct = d.maxHp > 0 ? Math.round((d.hp / d.maxHp) * 100) : 0;
                return (
                  <div key={d.id} className="rounded-md border border-[#4a311f]/15 bg-[#f7ebd1]/70 p-2 text-[10px]">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-[#2f1c10]">{d.name}</span>
                      <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${d.built ? 'bg-[#d8f3dc] text-[#1b4332]' : 'bg-[#efe6d2] text-[#6e5035]'}`}>
                        {d.built ? `${pct}% HP` : 'Belum'}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[9px] text-[#543a24]">{d.effectLabel}</div>
                    <div className="mt-0.5 text-[9px] text-[#63452c]">
                      ATK {d.attackPower} · Armor {d.armorBonus} · Penjaga: {d.mannedBy}
                    </div>
                    {!d.built ? (
                      <button
                        type="button"
                        onClick={() => engine?.buildDefenseStructure(d.id)}
                        className="mt-1.5 flex w-full items-center justify-center gap-1 rounded bg-[#4f8c46] px-2 py-1 text-[9px] font-bold text-white hover:bg-[#3f7337]"
                      >
                        <Wrench className="h-2.5 w-2.5" />
                        Bangun ({d.costWood}W · {d.costStone}S · {d.costIron}Fe · {d.costGold}g)
                      </button>
                    ) : damaged ? (
                      <button
                        type="button"
                        onClick={() => engine?.repairDefenseStructure(d.id)}
                        className="mt-1.5 flex w-full items-center justify-center gap-1 rounded bg-[#c28b29] px-2 py-1 text-[9px] font-bold text-white"
                      >
                        <Wrench className="h-2.5 w-2.5" />
                        Perbaiki ({hasHammer ? '12g' : '24g'})
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-[#5c3d82]/35 bg-[#f5f0fb] p-2.5">
            <div className="mb-2 flex items-center gap-1.5 font-pixel text-[11px] text-[#3d235c]">
              <Sparkles className="h-3.5 w-3.5 text-[#7b4bb3]" />
              <span>Monster Supernatural Langka (Drop Eksklusif)</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {lw.supernatural.map((s) => (
                <div key={s.kind} className="rounded-md border border-[#5c3d82]/20 bg-white/80 p-2 text-[10px]">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-[#2b1836]">{s.name}</span>
                    <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${s.active ? 'bg-[#fde8e6] text-[#9c1610]' : 'bg-[#ece3f7] text-[#5c3d82]'}`}>
                      {s.active ? 'Aktif!' : s.rarityLabel}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[9px] text-[#593c66]">{s.biomeLabel}</div>
                  <div className="mt-0.5 text-[9px] text-[#4a3454]">
                    <Swords className="mr-0.5 inline h-2.5 w-2.5" /> {s.magicTrait}
                  </div>
                  <div className="mt-0.5 text-[9px] font-bold text-[#6f35a6]">
                    Drop eksklusif: {ITEMS[s.exclusiveDrop]?.name ?? s.exclusiveDrop} · Dikalahkan: {s.kills}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
