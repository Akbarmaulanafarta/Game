import { useState } from 'react';
import {
  Compass,
  Flame,
  HandCoins,
  Handshake,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Skull,
  Sparkles,
  Swords,
} from 'lucide-react';
import { BlackMarketPanel } from './BlackMarketPanel';
import { EmpirePanel } from './EmpirePanel';
import { OgrePanel } from './OgrePanel';
import { WorldLifePanel } from './WorldLifePanel';
import type { ElariaEngine } from '../game/engine';
import type { HudSnapshot, MythicThreatKind } from '../game/types';

type EcoTab = 'events' | 'worldlife' | 'goblins' | 'elves' | 'market' | 'empire' | 'ogres' | 'threats' | 'dragons';

export function EcosystemPanel({ hud, engine }: { hud: HudSnapshot; engine: ElariaEngine | null }) {
  const [sub, setSub] = useState<EcoTab>('events');
  const [rescueDest, setRescueDest] = useState<'return_village' | 'join_party'>('return_village');
  const eco = hud.ecosystem;
  const landmarks = hud.worldLandmarks ?? [];

  if (!eco) {
    return (
      <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/70 p-4 text-center text-xs text-[#63452c]">
        World ecosystem data is loading...
      </div>
    );
  }

  const activeCaptives = eco.captives.filter((c) => !c.rescued);
  const elfCiv = eco.elfCiv;
  const activeElfCaptives = (elfCiv?.captives ?? []).filter(
    (c) => c.status === 'imprisoned' || c.status === 'for_sale'
  );
  const aliveDragons = eco.dragons.filter((d) => d.state !== 'dead');

  const bmAlertCount =
    (eco.blackMarket?.bountyGold ? 1 : 0) +
    (eco.blackMarket?.witnesses.filter((w) => !w.reported && !w.silenced).length ?? 0);

  const empireAlertCount =
    (eco.empire?.law.playerPrison.jailed ? 1 : 0) +
    (eco.empire?.law.wantedLevel ? 1 : 0);

  const ogreAlertCount =
    (hud.ogreVillageState?.warActive ? 1 : 0) +
    (hud.ogreVillageState?.activeRivalryWar ? 1 : 0);

  const tabs: { id: EcoTab; label: string; badge?: number }[] = [
    { id: 'events', label: 'Events' },
    { id: 'worldlife', label: 'Dunia & Faksi' },
    { id: 'goblins', label: 'Goblins', badge: activeCaptives.length || undefined },
    { id: 'elves', label: 'Elves', badge: activeElfCaptives.length || (elfCiv?.activeRaidSettlementId ? 1 : undefined) },
    { id: 'market', label: 'Pasar Gelap', badge: bmAlertCount || undefined },
    { id: 'empire', label: 'Kekaisaran', badge: empireAlertCount || undefined },
    { id: 'ogres', label: 'Ogres', badge: ogreAlertCount || undefined },
    { id: 'threats', label: 'Mythic', badge: eco.panicMode ? 1 : undefined },
    { id: 'dragons', label: 'Dragons', badge: eco.activeDragonDisasterId ? 1 : undefined },
  ];

  return (
    <div className="flex flex-col gap-3">
      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSub(t.id)}
            className={`relative rounded-md border px-2.5 py-1 text-[11px] font-bold transition-colors ${
              sub === t.id
                ? 'border-[#2f1c10] bg-[#4f8c46] text-white'
                : 'border-[#4a311f]/25 bg-[#f7ebd1] text-[#3a2415] hover:bg-[#efe0bb]'
            }`}
          >
            {t.label}
            {t.badge ? (
              <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#d94d48] px-1 text-[9px] text-white">
                {t.badge}
              </span>
            ) : null}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2 text-[10px] font-semibold text-[#63452c]">
          <span>{landmarks.filter((l) => l.discovered).length}/{landmarks.length} Landmarks</span>
          <span>·</span>
          <span>{aliveDragons.length}/6 Dragons</span>
        </div>
      </div>

      {/* Active Alerts */}
      {(eco.panicMode || eco.panicPhase === 'recovering' || eco.activeRaidTribeId || eco.activeDragonDisasterId || activeCaptives.length > 0 || activeElfCaptives.length > 0 || elfCiv?.activeRaidSettlementId) && (
        <div className="flex flex-col gap-1.5 rounded-lg border-2 border-[#c4453c] bg-[#fde8e6] p-2.5 text-[11px] text-[#5c1814]">
          {(eco.panicMode || eco.panicPhase === 'recovering') && (
            <div className="flex items-center gap-1.5 font-bold text-[#9c1610]">
              <Skull className="h-3.5 w-3.5 shrink-0 text-[#c4453c]" />
              <span>{eco.panicReason || 'Ancaman terdeteksi di sekitar desa!'}</span>
            </div>
          )}
          {eco.activeDragonDisasterId && (
            <div className="flex items-center gap-1.5 font-bold">
              <Flame className="h-3.5 w-3.5 shrink-0 text-[#c4453c]" />
              <span>
                Active Dragon Attack:{' '}
                {eco.dragons.find((d) => d.id === eco.activeDragonDisasterId)?.name ?? 'Dragon'}!
              </span>
            </div>
          )}
          {eco.activeRaidTribeId && (
            <div className="flex items-center gap-1.5 font-bold">
              <Swords className="h-3.5 w-3.5 shrink-0 text-[#c4453c]" />
              <span>
                Goblin Raid Underway:{' '}
                {eco.goblinTribes.find((t) => t.id === eco.activeRaidTribeId)?.name ?? 'Raiders'}!
              </span>
            </div>
          )}
          {elfCiv?.activeRaidSettlementId && (
            <div className="flex items-center gap-1.5 font-bold text-[#5e1770]">
              <Swords className="h-3.5 w-3.5 shrink-0 text-[#9e47e6]" />
              <span>
                Serangan Penculikan Dark Elf dari{' '}
                {elfCiv.settlements.find((s) => s.id === elfCiv.activeRaidSettlementId)?.name ?? 'Dark Elf'}!
              </span>
            </div>
          )}
          {activeCaptives.length > 0 && (
            <div className="flex items-center gap-1.5 font-bold">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#c4453c]" />
              <span>
                {activeCaptives.length} villager{activeCaptives.length > 1 ? 's' : ''} held captive — check Goblins tab!
              </span>
            </div>
          )}
          {activeElfCaptives.length > 0 && (
            <div className="flex items-center gap-1.5 font-bold text-[#5e1770]">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#9e47e6]" />
              <span>
                {activeElfCaptives.length} tahanan dewasa di penjara / pasar gelap Dark Elf — cek tab Elves!
              </span>
            </div>
          )}
        </div>
      )}

      {/* EVENTS & LANDMARKS */}
      {sub === 'events' && (
        <div className="flex flex-col gap-3">
          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/80 p-3">
            <div className="mb-2 flex items-center gap-1.5 font-pixel text-[11px] text-[#3a2415]">
              <Sparkles className="h-3.5 w-3.5 text-[#c28b29]" />
              <span>World Chronicle & Rumors</span>
            </div>
            <div className="flex max-h-56 flex-col gap-1.5 overflow-y-auto pr-1">
              {eco.events.length === 0 ? (
                <p className="text-[11px] text-[#7a5b40]">The realm is quiet for now.</p>
              ) : (
                eco.events.map((ev, idx) => (
                  <div
                    key={ev.id ? `${ev.id}-${idx}` : `ev-${ev.day}-${idx}`}
                    className="flex items-start justify-between gap-2 rounded-md border border-[#4a311f]/15 bg-[#f7ebd1]/70 px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#2f1c10]">
                        <span>{ev.title}</span>
                        <span className="text-[9px] font-semibold text-[#7a5b40]">Day {ev.day}</span>
                      </div>
                      <p className="text-[10px] leading-snug text-[#543a24]">{ev.detail}</p>
                    </div>
                    {ev.tx !== undefined && ev.ty !== undefined && (
                      <button
                        type="button"
                        onClick={() => engine?.pinWorldLocation(ev.tx!, ev.ty!, ev.title.slice(0, 18), '#e67e22')}
                        className="shrink-0 rounded border border-[#4a311f]/30 bg-[#e6cea0] px-1.5 py-0.5 text-[10px] font-bold text-[#3a2415] hover:bg-[#d9bd88]"
                      >
                        <MapPin className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/80 p-3">
            <div className="mb-2 flex items-center gap-1.5 font-pixel text-[11px] text-[#3a2415]">
              <Compass className="h-3.5 w-3.5 text-[#4f8c46]" />
              <span>Discovered Landmarks</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {landmarks.map((lm, idx) => (
                <div
                  key={lm.id ? `${lm.id}-${idx}` : `lm-${lm.label}-${lm.tx}-${lm.ty}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-md border border-[#4a311f]/15 bg-[#f7ebd1]/65 px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#2f1c10]">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: lm.discovered ? lm.color : '#a69882' }}
                      />
                      <span className="truncate">{lm.discovered ? lm.label : 'Uncharted Landmark'}</span>
                    </div>
                    <div className="text-[9px] text-[#6e5238]">
                      {lm.discovered ? `${(lm.biome ?? 'wilds').replace(/_/g, ' ')} (${lm.tx}, ${lm.ty})` : 'Explore further to discover'}
                    </div>
                  </div>
                  {lm.discovered && (
                    <button
                      type="button"
                      onClick={() => engine?.pinWorldLocation(lm.tx, lm.ty, lm.label, lm.color)}
                      className="shrink-0 rounded border border-[#4a311f]/30 bg-[#e6cea0] px-1.5 py-0.5 text-[10px] font-bold text-[#3a2415] hover:bg-[#d9bd88]"
                    >
                      Pin
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* GOBLINS & CAPTIVES */}
      {sub === 'goblins' && (
        <div className="flex flex-col gap-3">
          {activeCaptives.length > 0 && (
            <div className="rounded-lg border-2 border-[#c4453c] bg-[#fff0ee] p-3">
              <div className="mb-2 flex items-center gap-1.5 font-pixel text-[11px] text-[#6e1c16]">
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Abducted Villagers</span>
              </div>
              <div className="flex flex-col gap-2">
                {activeCaptives.map((cap, idx) => {
                  const tribe = eco.goblinTribes.find((t) => t.id === cap.tribeId);
                  return (
                    <div key={cap.id || `gcap-${idx}`} className="rounded-md border border-[#c4453c]/40 bg-white/80 p-2.5">
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-bold text-[#4d1410]">{cap.villagerName}</div>
                        <span className="text-[10px] font-semibold text-[#8c322c]">
                          Day {cap.dayCaptured} · {tribe?.name ?? 'Unknown Camp'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] text-[#69302c]">{cap.familyNote}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {!cap.clueFound && (
                          <button
                            type="button"
                            onClick={() => engine?.discoverCaptiveClue(cap.id)}
                            className="rounded border border-[#4a311f]/30 bg-[#e6cea0] px-2 py-1 text-[10px] font-bold text-[#3a2415] hover:bg-[#d9bd88]"
                          >
                            Scout Clues (15g)
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => engine?.rescueCaptive(cap.id)}
                          className="rounded border border-[#2f1c10] bg-[#4f8c46] px-2 py-1 text-[10px] font-bold text-white hover:bg-[#43783b]"
                        >
                          Rescue Infiltrate
                        </button>
                        <button
                          type="button"
                          onClick={() => engine?.payGoblinRansom(cap.id)}
                          className="rounded border border-[#7d5a12] bg-[#d49d35] px-2 py-1 text-[10px] font-bold text-[#2b1a06] hover:bg-[#c28e29]"
                        >
                          Pay Ransom ({cap.ransomGold}g)
                        </button>
                        <button
                          type="button"
                          onClick={() => engine?.requestVillageAlliesForCaptive(cap.id)}
                          className="rounded border border-[#264b6e] bg-[#3b72a6] px-2 py-1 text-[10px] font-bold text-white hover:bg-[#31608c]"
                        >
                          Send Guards (40g)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            {eco.goblinTribes.map((t, idx) => {
              const badgeClass =
                t.disposition === 'friendly'
                  ? 'bg-[#d4f2d4] text-[#1f5e24] border-[#51a357]'
                  : t.disposition === 'neutral'
                    ? 'bg-[#f7ebc1] text-[#6e5010] border-[#c99e32]'
                    : 'bg-[#fad4d2] text-[#7a1e18] border-[#c4453c]';
              const relPct = Math.round(((t.relationScore + 100) / 200) * 100);
              return (
                <div key={t.id || `tribe-${idx}`} className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/85 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-pixel text-[11px] text-[#2f1c10]">{t.name}</span>
                        <span className={`rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase ${badgeClass}`}>
                          {t.disposition}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-[#664930]">
                        Chief: <b>{t.chiefName}</b> · {t.biome.replace(/_/g, ' ')} · ({t.mapTx}, {t.mapTy})
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => engine?.pinWorldLocation(t.mapTx, t.mapTy, t.name, t.disposition === 'aggressive' ? '#e85648' : '#62d16b')}
                      className="flex items-center gap-1 rounded border border-[#4a311f]/30 bg-[#e6cea0] px-2 py-1 text-[10px] font-bold text-[#3a2415] hover:bg-[#d9bd88]"
                    >
                      <MapPin className="h-3 w-3" /> Pin
                    </button>
                  </div>

                  <div className="mt-2 grid grid-cols-3 gap-1 text-[10px] text-[#4d3520] sm:grid-cols-6">
                    <span>Pop: <b>{t.population}</b></span>
                    <span>War: <b>{t.warriors}</b></span>
                    <span>Sct: <b>{t.scouts}</b></span>
                    <span>Bld: <b>{t.buildings}</b></span>
                    <span>Food: <b>{t.food}</b></span>
                    <span>Def: <b>{t.defense}</b></span>
                  </div>

                  <div className="mt-2 flex items-center gap-2 text-[10px] text-[#5c3e26]">
                    <span>Relation: {t.relationScore}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#3a2415]/20">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${relPct}%`,
                          backgroundColor:
                            t.disposition === 'friendly'
                              ? '#4f8c46'
                              : t.disposition === 'neutral'
                                ? '#d49d35'
                                : '#c4453c',
                        }}
                      />
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => engine?.giftGoblinTribe(t.id)}
                      className="flex items-center gap-1 rounded border border-[#4a311f]/30 bg-[#f0dfb8] px-2 py-1 text-[10px] font-bold text-[#3a2415] hover:bg-[#e5cfa0]"
                    >
                      <HandCoins className="h-3 w-3" /> Gift Food
                    </button>
                    <button
                      type="button"
                      onClick={() => engine?.negotiateGoblinTribe(t.id)}
                      className="flex items-center gap-1 rounded border border-[#4a311f]/30 bg-[#e6cea0] px-2 py-1 text-[10px] font-bold text-[#3a2415] hover:bg-[#d9bd88]"
                    >
                      <Handshake className="h-3 w-3" /> Negotiate (30g)
                    </button>
                    <button
                      type="button"
                      disabled={t.disposition === 'aggressive'}
                      onClick={() => engine?.tradeWithGoblinTribe(t.id)}
                      className="rounded border border-[#2f1c10] bg-[#4f8c46] px-2 py-1 text-[10px] font-bold text-white hover:bg-[#43783b] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Trade Ore (26g)
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MYTHIC THREATS & VILLAGE DEFENSE */}
      {sub === 'threats' && (() => {
        const isOddDay = hud.day % 2 === 1;
        const defenseScore = eco.villageDefenseScore ?? 0;
        const slainCount = eco.mythicSlainCount ?? 0;
        const lostCount = eco.villagersLostToMythic ?? 0;
        const mythicDefs: {
          id: MythicThreatKind;
          name: string;
          color: string;
          tag: string;
          behavior: string;
          weakness: string;
        }[] = [
          {
            id: 'wendigo',
            name: 'Wendigo',
            color: '#c7dce8',
            tag: 'Odd Night Stalker',
            behavior: 'Hunts exposed villagers from forest edges in the dark. Retreats at dawn.',
            weakness: 'Fire, Torch, Bonfire',
          },
          {
            id: 'ghoul',
            name: 'Ghoul',
            color: '#88a878',
            tag: 'Night Scavenger',
            behavior: 'Prowls near village outskirts and lunges at isolated travelers.',
            weakness: 'Iron Blade, Watchtower',
          },
          {
            id: 'shadow_beast',
            name: 'Shadow Beast',
            color: '#6b4fa8',
            tag: 'Void Ambush',
            behavior: 'Rapid shadow predator weak against strong village lights and charms.',
            weakness: 'Bonfire, Torch, Shadow Charm',
          },
          {
            id: 'banshee',
            name: 'Banshee',
            color: '#7ed4e8',
            tag: 'Wailing Spirit',
            behavior: 'Unleashes eerie wails that trigger village panic mode from afar.',
            weakness: 'Iron Blade, Shadow Charm',
          },
          {
            id: 'ancient_demon',
            name: 'Ancient Demon',
            color: '#e05638',
            tag: 'Rare Boss (Day 5+)',
            behavior: 'Towering apex terror with heavy strikes; slaying grants huge Hero reputation.',
            weakness: 'Guards, Watchtowers, Fire',
          },
        ];
        return (
          <div className="flex flex-col gap-3">
            <div
              className={`rounded-lg border-2 p-3 text-[11px] ${
                eco.panicMode
                  ? 'border-[#c4453c] bg-[#fde8e6] text-[#5c1814]'
                  : isOddDay
                    ? 'border-[#b86d24] bg-[#fff2dc] text-[#5c3610]'
                    : 'border-[#4f8c46] bg-[#e9f5e6] text-[#1f4d1a]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-pixel text-[11px]">
                  {eco.panicMode ? (
                    <ShieldAlert className="h-4 w-4 text-[#c4453c]" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  <span>
                    Day {hud.day} · {eco.panicMode ? 'PANIC MODE' : isOddDay ? 'Odd Day (High Risk)' : 'Even Day (Safe / Market)'}
                  </span>
                </div>
                <span className="rounded border border-current/25 bg-white/50 px-1.5 py-0.5 text-[10px] font-bold">
                  Def {defenseScore}
                </span>
              </div>
              <p className="mt-1 text-[10px] leading-snug opacity-90">
                {eco.panicMode
                  ? eco.panicReason || 'PERINGATAN! Makhluk kuno terdeteksi di sekitar desa!'
                  : isOddDay
                    ? 'Mythological creatures may prowl near the village tonight. Light bonfires, stay alert, and keep watchtowers manned.'
                    : 'Calm day for trade, building defenses, and occasional village festivals.'}
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2 text-[10px]">
                <div className="rounded bg-white/55 px-2 py-1">
                  Defense: <b>{defenseScore}</b>
                </div>
                <div className="rounded bg-white/55 px-2 py-1">
                  Slain: <b>{slainCount}</b>
                </div>
                <div className="rounded bg-white/55 px-2 py-1">
                  Lost: <b>{lostCount}</b>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {mythicDefs.map((m) => {
                const isActive = eco.activeMythicKinds?.includes(m.id);
                return (
                  <div
                    key={m.id}
                    className={`rounded-lg border p-2.5 ${
                      isActive
                        ? 'border-[#c4453c] bg-[#fff0ee]'
                        : 'border-[#4a311f]/25 bg-[#fff9eb]/85'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full border border-[#2f1c10]"
                          style={{ backgroundColor: m.color }}
                        />
                        <span className="font-pixel text-[10px] text-[#2f1c10]">{m.name}</span>
                      </div>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          isActive
                            ? 'border-[#c4453c] bg-[#fad4d2] text-[#7a1e18]'
                            : 'border-[#4a311f]/20 bg-[#efe2c4] text-[#5c3e26]'
                        }`}
                      >
                        {isActive ? 'ACTIVE' : m.tag}
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] leading-snug text-[#543a24]">{m.behavior}</p>
                    <div className="mt-1.5 text-[10px] font-bold text-[#3d2614]">
                      Weakness: <span className="font-semibold text-[#8a3a18]">{m.weakness}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* DRAGONS */}
      {sub === 'dragons' && (
        <div className="flex flex-col gap-2">
          {eco.dragons.map((d, idx) => {
            const dead = d.state === 'dead';
            const hpPct = Math.max(0, Math.min(100, Math.round((d.hp / d.maxHp) * 100)));
            return (
              <div key={d.id || `dragon-${idx}`} className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/85 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full border border-[#2f1c10]"
                        style={{ backgroundColor: d.accentColor }}
                      />
                      <span className="font-pixel text-[11px] text-[#2f1c10]">{d.name}</span>
                      <span className="rounded border border-[#4a311f]/20 bg-[#efe2c4] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#5c3e26]">
                        Gen {d.generation} · {dead ? `Respawns Day ${d.respawnDay}` : d.state}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-[#664930]">
                      {d.kind.toUpperCase()} Dragon · {d.biome.replace(/_/g, ' ')} · Nest ({d.nestTx}, {d.nestTy})
                      {d.hasEgg ? ' · Egg Present' : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => engine?.pinWorldLocation(d.nestTx, d.nestTy, d.name.split(' ')[0], d.accentColor)}
                    className="flex shrink-0 items-center gap-1 rounded border border-[#4a311f]/30 bg-[#e6cea0] px-2 py-1 text-[10px] font-bold text-[#3a2415] hover:bg-[#d9bd88]"
                  >
                    <MapPin className="h-3 w-3" /> Pin
                  </button>
                </div>

                {!dead && (
                  <div className="mt-2">
                    <div className="mb-0.5 flex justify-between text-[10px] font-semibold text-[#5c3e26]">
                      <span>HP {Math.round(d.hp)} / {d.maxHp}</span>
                      <span>Abilities: {d.abilities.map((a) => a.replace(/_/g, ' ')).join(', ')}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#3a2415]/20">
                      <div
                        className="h-full transition-all"
                        style={{ width: `${hpPct}%`, backgroundColor: d.color }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* HIGH ELF & DARK ELF CIVILIZATIONS */}
      {sub === 'elves' && elfCiv && (
        <div className="flex flex-col gap-3">
          {/* Dynamic Inter-Civilization Relations & World Reaction */}
          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/85 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="font-pixel text-[11px] text-[#3a2415]">Hubungan Antarperadaban &amp; Reaksi Dunia</span>
              <span className="rounded bg-[#ede1c7] px-2 py-0.5 text-[10px] font-bold text-[#4a311f]">
                Ancaman Dark Elf: {elfCiv.worldThreatLevel}/100 · Penculikan: {elfCiv.totalAbductions}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10px] sm:grid-cols-4">
              {([
                ['Dark Elf ↔ Desa', elfCiv.relations.darkElf_village],
                ['Dark Elf ↔ Goblin', elfCiv.relations.darkElf_goblin],
                ['Dark Elf ↔ High Elf', elfCiv.relations.darkElf_highElf],
                ['High Elf ↔ Desa', elfCiv.relations.highElf_village],
              ] as [string, string][]).map(([label, st]) => (
                <div key={label} className="rounded border border-[#4a311f]/15 bg-[#f7ebd1]/75 p-1.5 text-center">
                  <div className="font-semibold text-[#5c3e26]">{label}</div>
                  <div className="font-bold uppercase text-[#342115]">{st.replace('_', ' ')}</div>
                </div>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
              {elfCiv.coalitionFormed && (
                <span className="rounded bg-[#dff2dd] px-2 py-0.5 font-bold text-[#245920]">
                  Koalisi High Elf Aktif
                </span>
              )}
              {elfCiv.villageDefenseBoost > 0 && (
                <span className="rounded bg-[#e3f2fd] px-2 py-0.5 font-bold text-[#1565c0]">
                  Penjaga Tambahan +{elfCiv.villageDefenseBoost}
                </span>
              )}
              {elfCiv.evacuationActive && (
                <span className="rounded bg-[#fff3cf] px-2 py-0.5 font-bold text-[#8a5d10]">
                  Evakuasi Dini Aktif
                </span>
              )}
              <button
                type="button"
                onClick={() => engine?.requestHighElfAid()}
                className="ml-auto rounded border border-[#1f6e5c]/40 bg-[#d7f5ee] px-2 py-0.5 font-bold text-[#155748] hover:bg-[#bceee3]"
              >
                Panggil Bantuan High Elf
              </button>
            </div>
          </div>

          {/* Dark Elf Black Market & Prison (Adults Only) */}
          <div className="rounded-lg border border-[#7c2da8]/40 bg-[#f6ecfc] p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="font-pixel text-[11px] text-[#451361]">
                Pasar Gelap &amp; Penjara Dark Elf ({activeElfCaptives.length} Tahanan Dewasa)
              </span>
              <div className="flex items-center gap-1 text-[10px]">
                <button
                  type="button"
                  onClick={() => setRescueDest('return_village')}
                  className={`rounded px-2 py-0.5 font-bold ${
                    rescueDest === 'return_village' ? 'bg-[#4f8c46] text-white' : 'bg-white/80 text-[#3a2415]'
                  }`}
                >
                  Kembali ke Desa
                </button>
                <button
                  type="button"
                  onClick={() => setRescueDest('join_party')}
                  className={`rounded px-2 py-0.5 font-bold ${
                    rescueDest === 'join_party' ? 'bg-[#6f359c] text-white' : 'bg-white/80 text-[#3a2415]'
                  }`}
                >
                  Gabung Kelompok
                </button>
              </div>
            </div>
            {activeElfCaptives.length === 0 ? (
              <p className="text-[11px] text-[#5e3a73]">Tidak ada tahanan dewasa saat ini.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {activeElfCaptives.map((cap, idx) => {
                  const s = elfCiv.settlements.find((x) => x.id === cap.elfSettlementId);
                  return (
                    <div key={cap.id || `ecap-${idx}`} className="rounded border border-[#7c2da8]/30 bg-white/85 p-2 text-[11px]">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-bold text-[#341047]">
                          {cap.villagerName} ({cap.ageStage}) · dari {cap.fromSettlement}
                        </span>
                        <span className="text-[10px] font-semibold text-[#6e3a8c]">
                          {s?.name ?? 'Dark Elf'} · Tebusan {cap.marketPrice}g
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] text-[#5c3c6e]">{cap.familyNote}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {!cap.clueFound && (
                          <button
                            type="button"
                            onClick={() => engine?.discoverElfCaptiveClue(cap.id)}
                            className="rounded bg-[#e6cea0] px-2 py-0.5 text-[10px] font-bold text-[#3a2415]"
                          >
                            Lacak (15g)
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => engine?.rescueElfPrisoner(cap.id, 'infiltrate', rescueDest)}
                          className="rounded bg-[#4a2b69] px-2 py-0.5 text-[10px] font-bold text-white"
                        >
                          Infiltrasi
                        </button>
                        <button
                          type="button"
                          onClick={() => engine?.rescueElfPrisoner(cap.id, 'negotiate', rescueDest)}
                          className="rounded bg-[#2e7d63] px-2 py-0.5 text-[10px] font-bold text-white"
                        >
                          Negosiasi / Tebus
                        </button>
                        <button
                          type="button"
                          onClick={() => engine?.rescueElfPrisoner(cap.id, 'assault', rescueDest)}
                          className="rounded bg-[#b8324b] px-2 py-0.5 text-[10px] font-bold text-white"
                        >
                          Serang &amp; Bebaskan
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Rescued Companions */}
          {elfCiv.companions.length > 0 && (
            <div className="rounded-lg border border-[#1f6e5c]/35 bg-[#ebf7f5] p-2.5 text-[11px]">
              <div className="mb-1 font-bold text-[#155748]">Kelompokmu (Penyelamatan Tahanan)</div>
              <div className="flex flex-wrap gap-1.5">
                {elfCiv.companions.map((c, idx) => (
                  <span key={c.id || `comp-${idx}`} className="rounded border border-[#1f6e5c]/30 bg-white px-2 py-0.5 text-[10px] font-bold text-[#1f5448]">
                    {c.name} · {c.role} ({c.fromSettlement})
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* High Elf & Dark Elf Settlements */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {elfCiv.settlements.map((s, idx) => {
              const isDark = s.faction === 'dark_elf';
              return (
                <div
                  key={s.id || `elf-s-${idx}`}
                  className={`rounded-lg border p-2.5 text-[11px] ${
                    isDark ? 'border-[#7c2da8]/35 bg-[#f2e8f7]' : 'border-[#2e7d63]/35 bg-[#e8f6f1]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#2b1836]">
                        {s.name} ({isDark ? 'Dark Elf' : 'High Elf'})
                      </div>
                      <div className="text-[10px] text-[#593c66]">
                        {s.leaderTitle}: {s.leaderName} · ({s.mapTx}, {s.mapTy})
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => engine?.pinWorldLocation(s.mapTx, s.mapTy, s.name, isDark ? '#9e47e6' : '#52d6b6')}
                      className="flex shrink-0 items-center gap-1 rounded border border-[#4a311f]/25 bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-[#3a2415]"
                    >
                      <MapPin className="h-3 w-3" /> Pin
                    </button>
                  </div>
                  <div className="mt-1 text-[10px] text-[#4a3454]">
                    Pop {s.population} · Tentara {s.soldiers} · Status:{' '}
                    <span className="font-bold uppercase">{s.diplomacy.replace('_', ' ')}</span> ({s.relationScore})
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => engine?.runElfDiplomacyAction(s.id, 'trade')}
                      className="rounded bg-[#e3f2fd] px-1.5 py-0.5 text-[9px] font-bold text-[#1565c0]"
                    >
                      Trade (25g)
                    </button>
                    <button
                      type="button"
                      onClick={() => engine?.runElfDiplomacyAction(s.id, 'aid')}
                      className="rounded bg-[#e8f5de] px-1.5 py-0.5 text-[9px] font-bold text-[#2c6628]"
                    >
                      Aid (40g)
                    </button>
                    {s.diplomacy !== 'allied' && (
                      <button
                        type="button"
                        onClick={() => engine?.runElfDiplomacyAction(s.id, 'alliance')}
                        className="rounded bg-[#fff3cf] px-1.5 py-0.5 text-[9px] font-bold text-[#8a5d10]"
                      >
                        Ally (60g)
                      </button>
                    )}
                    {s.diplomacy === 'at_war' || s.diplomacy === 'hostile' ? (
                      <button
                        type="button"
                        onClick={() => engine?.runElfDiplomacyAction(s.id, 'peace')}
                        className="rounded bg-[#e6f7f5] px-1.5 py-0.5 text-[9px] font-bold text-[#1c5450]"
                      >
                        Peace (50g)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => engine?.runElfDiplomacyAction(s.id, 'war')}
                        className="rounded bg-[#fde8e6] px-1.5 py-0.5 text-[9px] font-bold text-[#8c231c]"
                      >
                        War
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {sub === 'worldlife' && <WorldLifePanel hud={hud} engine={engine} />}
      {sub === 'market' && <BlackMarketPanel hud={hud} engine={engine} />}
      {sub === 'empire' && <EmpirePanel hud={hud} engine={engine} />}
      {sub === 'ogres' && <OgrePanel hud={hud} engine={engine} />}
    </div>
  );
}
