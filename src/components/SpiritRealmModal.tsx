import React from 'react';
import { ITEMS, formatGameTime } from '../game/constants';
import {
  SPIRIT_GATE_RITUAL,
  SPIRIT_NPC_META,
  SPIRIT_REGION_LABELS,
  SPIRIT_SHOP_ITEMS,
  type SpiritNpcId,
} from '../game/spiritRealm';
import type { ElariaEngine } from '../game/engine';
import type { ActiveWorldNpcSnapshot, HudSnapshot, ItemId } from '../game/types';
import { WorldNpcModal } from './WorldNpcModal';

interface Props {
  hud: HudSnapshot;
  engine: ElariaEngine | null;
  onClose: (fromBackdrop?: boolean) => void;
}

function countItemInHud(hud: HudSnapshot, item: ItemId): number {
  let total = 0;
  for (let i = 0; i < hud.inventory.length; i++) {
    const sl = hud.inventory[i];
    if (sl && sl.item === item) total += sl.count;
  }
  return total;
}

export const SpiritRealmModal: React.FC<Props> = ({ hud, engine, onClose }) => {
  const sr = hud.spiritRealm;
  const openedAtRef = React.useRef<number>(0);
  const lastModeRef = React.useRef<string>('none');

  const curMode = sr?.modalMode ?? 'none';
  React.useEffect(() => {
    if (curMode !== 'none' && lastModeRef.current === 'none') {
      openedAtRef.current = performance.now();
    } else if (curMode !== lastModeRef.current && curMode !== 'none') {
      openedAtRef.current = performance.now();
    }
    lastModeRef.current = curMode;
  }, [curMode]);

  if (!sr || sr.modalMode === 'none') return null;

  // Guard: never cancel due to a worldId field mismatch across arrays; route Spirit NPC dialog/trade to WorldNpcModal
  const inSpiritRealm =
    sr.worldId === 'spirit_realm' || Boolean(sr.active) || hud.worldId === 'spirit_realm';
  if (inSpiritRealm && (sr.modalMode === 'npc_dialog' || sr.modalMode === 'shop')) {
    const resolvedNpcId = (sr.activeNpcId ?? (sr.modalMode === 'shop' ? 'spirit_merchant' : 'forgotten_elder')) as SpiritNpcId;
    const meta = SPIRIT_NPC_META[resolvedNpcId] ?? {
      name: 'Roh Penunggu',
      role: 'Penghuni Alam Arwah',
      color: 'text-teal-200',
      greeting: 'Kabut arwah menyapamu dalam diam.',
    };
    const safeQuests = Array.isArray(sr.quests)
      ? sr.quests.filter((q) => q.npcId === resolvedNpcId)
      : [];
    const isMerchant = resolvedNpcId === 'spirit_merchant' || sr.modalMode === 'shop';
    const placeholderData = {
      npc: { id: resolvedNpcId, name: meta.name, age: 0, activity: 'idle', role: 'merchant' },
      roleLabel: meta.role,
      factionLabel: 'Alam Arwah',
      settlementName: sr.regionName || 'Hutan Roh',
      canTrade: isMerchant,
      tradeLockReason: null,
      diplomacyRelation: Number.isFinite(sr.reputation) ? sr.reputation : 0,
      discountPct: 0,
      greeting: meta.greeting,
      familyNames: [],
      shopEntries: [],
    } as unknown as ActiveWorldNpcSnapshot;

    return (
      <WorldNpcModal
        data={placeholderData}
        playerCoins={0}
        inventory={hud.inventory}
        engine={engine}
        onClose={() => onClose(false)}
        spiritMode={{
          npcId: resolvedNpcId,
          npcName: meta.name,
          roleLabel: meta.role,
          regionName: sr.regionName || 'Hutan Roh',
          greeting: meta.greeting,
          spiritEssence: Number.isFinite(sr.spiritEssence) ? sr.spiritEssence : 0,
          reputation: Number.isFinite(sr.reputation) ? sr.reputation : 0,
          isMerchant,
          initialTab: sr.modalMode === 'shop' ? 'trade' : 'social',
          shopItems: isMerchant && Array.isArray(SPIRIT_SHOP_ITEMS) ? SPIRIT_SHOP_ITEMS : [],
          quests: safeQuests,
          onClose,
          onBuy: (item) => engine?.buySpiritShopItem(item),
          onSell: (item) => engine?.sellSpiritShopItem(item),
          onClaimQuest: (questId) => engine?.claimSpiritQuest(questId),
        }}
      />
    );
  }

  const handleBackdropClose = (e: React.MouseEvent | React.PointerEvent) => {
    if (e.target !== e.currentTarget) return;
    if (performance.now() - openedAtRef.current < 320) return;
    onClose(true);
  };

  const isDay = !sr.isNight;
  const canPerformRitual =
    !sr.spiritGateUnlocked &&
    sr.isNight &&
    SPIRIT_GATE_RITUAL.every((r) => countItemInHud(hud, r.item) >= r.count);

  const npcInfo = sr.activeNpcId ? SPIRIT_NPC_META[sr.activeNpcId as SpiritNpcId] ?? null : null;
  const npcQuests = sr.activeNpcId && Array.isArray(sr.quests)
    ? sr.quests.filter((q) => q.npcId === sr.activeNpcId)
    : [];

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-[65] flex items-center justify-center bg-black/75 p-3 backdrop-blur-xs"
      onClick={handleBackdropClose}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget && performance.now() - openedAtRef.current < 320) {
          e.stopPropagation();
          e.preventDefault();
        }
      }}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-xl border-2 border-teal-500/70 bg-[#0d1821] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-teal-500/40 bg-gradient-to-r from-[#0a232b] via-[#10303a] to-[#1b1f33] px-4 py-2.5">
          <div>
            <div className="font-pixel text-[11px] tracking-wider text-teal-200">
              {sr.modalMode === 'gate_ritual' && 'GAPURA ALAM ARWAH'}
              {sr.modalMode === 'npc_dialog' && (npcInfo?.name ?? 'Roh Penunggu')}
              {sr.modalMode === 'shop' && 'TOKO PEDAGANG ROH'}
              {sr.modalMode === 'boss' && 'SANG PRABU TANPA NAMA'}
              {sr.modalMode === 'journal' && 'JURNAL ALAM ARWAH'}
            </div>
            <div className="mt-0.5 text-[10px] text-teal-300/80">
              {sr.regionName} • Essence: <span className="font-bold text-amber-200">{sr.spiritEssence}</span> • Rep:{' '}
              <span className={sr.reputation >= 0 ? 'font-bold text-emerald-300' : 'font-bold text-rose-300'}>
                {sr.reputation}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose(false);
            }}
            className="cursor-pointer rounded border border-teal-400/50 bg-slate-900/70 px-2 py-1 font-pixel text-[9px] text-teal-100 hover:bg-teal-900/60"
          >
            TUTUP
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[72vh] overflow-y-auto p-3.5 text-xs">
          {/* 1. SPIRIT GATE RITUAL */}
          {sr.modalMode === 'gate_ritual' && (
            <div className="flex flex-col gap-3">
              <p className="text-[11px] leading-relaxed text-slate-300">
                Gapura candi bentar kuno di Hutan Kuno memancarkan getaran dunia lain.
                {sr.spiritGateUnlocked
                  ? ' Segel telah terbuka permanen — kamu bebas masuk dan keluar kapan saja.'
                  : ' Ritual pembukaan pertama hanya dapat dilakukan pada malam hari.'}
              </p>

              {!sr.spiritGateUnlocked && (
                <>
                  <div
                    className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold ${
                      isDay
                        ? 'border-amber-500/60 bg-amber-950/50 text-amber-200'
                        : 'border-teal-400/60 bg-teal-950/50 text-teal-200'
                    }`}
                  >
                    {isDay
                      ? 'Status: Siang Hari — Tunggu malam tiba untuk memulai ritual.'
                      : 'Status: Malam Hari — Gerbang siap menerima persembahan.'}
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {SPIRIT_GATE_RITUAL.map((req) => {
                      const have = countItemInHud(hud, req.item);
                      const ok = have >= req.count;
                      return (
                        <div
                          key={req.item}
                          className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 ${
                            ok
                              ? 'border-emerald-500/50 bg-emerald-950/30 text-emerald-100'
                              : 'border-slate-700 bg-slate-900/60 text-slate-300'
                          }`}
                        >
                          <span>{req.label}</span>
                          <span className="font-mono text-[11px] font-bold">
                            {have}/{req.count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    disabled={!canPerformRitual}
                    onClick={() => engine?.performSpiritGateRitual()}
                    className={`cursor-pointer rounded-lg border px-3 py-2 font-pixel text-[10px] transition ${
                      canPerformRitual
                        ? 'border-teal-300 bg-teal-600 text-white hover:bg-teal-500'
                        : 'cursor-not-allowed border-slate-700 bg-slate-800 text-slate-500'
                    }`}
                  >
                    MULAI RITUAL GERBANG ROH
                  </button>
                </>
              )}

              {sr.spiritGateUnlocked && (
                <button
                  type="button"
                  onClick={() => engine?.enterSpiritRealm()}
                  className="cursor-pointer rounded-lg border border-teal-300 bg-gradient-to-r from-teal-700 to-cyan-700 px-3 py-2.5 font-pixel text-[10px] text-white hover:from-teal-600 hover:to-cyan-600"
                >
                  MASUK ALAM ARWAH
                </button>
              )}
            </div>
          )}

          {/* 2. NPC DIALOG & QUESTS */}
          {sr.modalMode === 'npc_dialog' && npcInfo && (
            <div className="flex flex-col gap-3">
              <div className="rounded-lg border border-teal-500/30 bg-slate-900/70 p-2.5">
                <div className={`text-[10px] font-semibold ${npcInfo.color}`}>{npcInfo.role}</div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-200">{npcInfo.greeting}</p>
              </div>

              {sr.activeNpcId === 'spirit_merchant' && (
                <button
                  type="button"
                  onClick={() => engine?.openSpiritShop()}
                  className="cursor-pointer rounded-lg border border-amber-400/70 bg-amber-700/80 px-3 py-2 font-pixel text-[10px] text-amber-50 hover:bg-amber-600"
                >
                  BUKA TOKO SPIRIT ESSENCE
                </button>
              )}

              <div className="flex flex-col gap-2">
                <div className="font-pixel text-[9px] tracking-wider text-teal-300">QUEST & MISI</div>
                {npcQuests.length === 0 ? (
                  <div className="rounded-lg border border-slate-700 bg-slate-900/50 p-2 text-[10px] text-slate-400">
                    Tidak ada misi khusus dari NPC ini. Jelajahi wilayah lain di Alam Arwah!
                  </div>
                ) : (
                  npcQuests.map((q) => (
                    <div
                      key={q.id}
                      className="rounded-lg border border-slate-700 bg-slate-900/80 p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-teal-100">{q.title}</span>
                        <span className="font-mono text-[10px] text-amber-200">
                          {Math.min(q.progress, q.target)}/{q.target}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] text-slate-300">{q.desc}</p>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-[9px] text-emerald-300">Hadiah: {q.rewardText}</span>
                        {q.rewarded ? (
                          <span className="rounded bg-emerald-950 px-1.5 py-0.5 text-[9px] text-emerald-300">
                            Selesai
                          </span>
                        ) : q.completed ? (
                          <button
                            type="button"
                            onClick={() => engine?.claimSpiritQuest(q.id)}
                            className="cursor-pointer rounded border border-emerald-400 bg-emerald-700 px-2 py-0.5 font-pixel text-[8px] text-white hover:bg-emerald-600"
                          >
                            KLAIM
                          </button>
                        ) : (
                          <span className="text-[9px] text-slate-400">Aktif</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 3. SPIRIT MERCHANT SHOP */}
          {sr.modalMode === 'shop' && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between rounded-lg border border-amber-500/40 bg-amber-950/30 px-2.5 py-1.5 text-[11px]">
                <span className="text-amber-100">Spirit Essence Kamu</span>
                <span className="font-pixel text-[11px] text-amber-300">{sr.spiritEssence}</span>
              </div>
              {SPIRIT_SHOP_ITEMS.map((entry) => {
                const def = ITEMS[entry.item];
                const have = countItemInHud(hud, entry.item);
                const canBuy = entry.buyEssence !== undefined && sr.spiritEssence >= entry.buyEssence;
                return (
                  <div
                    key={entry.item}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-700 bg-slate-900/75 px-2.5 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold text-teal-100">
                        {def?.name ?? entry.item}{' '}
                        <span className="text-[10px] font-normal text-slate-400">(punya {have})</span>
                      </div>
                      <div className="truncate text-[10px] text-slate-400">{entry.desc}</div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {entry.buyEssence !== undefined && (
                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => engine?.buySpiritShopItem(entry.item)}
                          className={`cursor-pointer rounded border px-2 py-1 text-[9px] font-semibold ${
                            canBuy
                              ? 'border-teal-400 bg-teal-800 text-teal-50 hover:bg-teal-700'
                              : 'cursor-not-allowed border-slate-700 bg-slate-800 text-slate-500'
                          }`}
                        >
                          Beli {entry.buyEssence}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={have <= 0}
                        onClick={() => engine?.sellSpiritShopItem(entry.item)}
                        className={`cursor-pointer rounded border px-2 py-1 text-[9px] font-semibold ${
                          have > 0
                            ? 'border-amber-400/70 bg-amber-800/80 text-amber-50 hover:bg-amber-700'
                            : 'cursor-not-allowed border-slate-700 bg-slate-800 text-slate-500'
                        }`}
                      >
                        Jual +{entry.sellEssence}
                      </button>
                    </div>
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() => engine?.talkSpiritNpc('spirit_merchant')}
                className="mt-1 cursor-pointer rounded border border-slate-600 bg-slate-800 px-3 py-1.5 text-[10px] text-slate-200 hover:bg-slate-700"
              >
                Kembali ke Dialog
              </button>
            </div>
          )}

          {/* 4. BOSS: SANG PRABU TANPA NAMA */}
          {sr.modalMode === 'boss' && (
            <div className="flex flex-col gap-3">
              <div className="rounded-lg border border-rose-500/40 bg-slate-900/80 p-2.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-semibold text-amber-200">HP: {Math.round(sr.bossHp)}/{sr.bossMaxHp}</span>
                  <span className="text-teal-200">Fase {sr.bossPhase}</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded bg-slate-800">
                  <div
                    className={`h-full transition-all ${sr.bossPhase === 3 ? 'bg-rose-500' : 'bg-teal-400'}`}
                    style={{ width: `${Math.max(0, Math.min(100, (sr.bossHp / Math.max(1, sr.bossMaxHp)) * 100))}%` }}
                  />
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-200">
                  &ldquo;Manusia fana berani menginjak Istana Sunyi... Apakah kau datang untuk membebaskan kami, melawan tahtaku, atau mengikat sumpah aliansi?&rdquo;
                </p>
              </div>

              {sr.bossEnding ? (
                <div className="rounded-lg border border-emerald-400/50 bg-emerald-950/40 p-2.5 text-center text-[11px] text-emerald-200">
                  Takdir telah ditetapkan:{' '}
                  <span className="font-bold uppercase">
                    {sr.bossEnding === 'peace'
                      ? 'Ending A — Berdamai'
                      : sr.bossEnding === 'ally'
                        ? 'Ending C — Bersekutu'
                        : 'Ending B — Bermusuhan'}
                  </span>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={sr.reputation < 25}
                    onClick={() => engine?.resolveSpiritBossEnding('peace')}
                    className={`cursor-pointer rounded-lg border p-2.5 text-left transition ${
                      sr.reputation >= 25
                        ? 'border-emerald-400 bg-emerald-950/60 hover:bg-emerald-900/70'
                        : 'cursor-not-allowed border-slate-700 bg-slate-900/60 opacity-60'
                    }`}
                  >
                    <div className="font-pixel text-[9px] text-emerald-200">A. BERDAMAI (Butuh Rep ≥ 25)</div>
                    <div className="mt-0.5 text-[10px] text-slate-300">
                      Tenangkan arwah Istana Sunyi. Hadiah: Mahkota Prabu & +120 Spirit Essence.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => engine?.resolveSpiritBossEnding('hostile')}
                    className="cursor-pointer rounded-lg border border-rose-500/80 bg-rose-950/60 p-2.5 text-left transition hover:bg-rose-900/70"
                  >
                    <div className="font-pixel text-[9px] text-rose-200">B. BERMUSUHAN (BERTARUNG 3 FASE)</div>
                    <div className="mt-0.5 text-[10px] text-slate-300">
                      Lawan langsung Sang Prabu dengan pedang & mantra. Kalahkan untuk merebut Mahkota Prabu.
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={sr.reputation < 40 || !sr.tigerAllyUnlocked}
                    onClick={() => engine?.resolveSpiritBossEnding('ally')}
                    className={`cursor-pointer rounded-lg border p-2.5 text-left transition ${
                      sr.reputation >= 40 && sr.tigerAllyUnlocked
                        ? 'border-amber-400 bg-amber-950/60 hover:bg-amber-900/70'
                        : 'cursor-not-allowed border-slate-700 bg-slate-900/60 opacity-60'
                    }`}
                  >
                    <div className="font-pixel text-[9px] text-amber-200">
                      C. BERSEKUTU (Rep ≥ 40 & Sekutu Harimau)
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-300">
                      Ikat sumpah dua alam bersama Sang Prabu. Hadiah: Mahkota Prabu, +180 Essence & perlindungan roh.
                    </div>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 5. JOURNAL & STATUS */}
          {sr.modalMode === 'journal' && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <div className="rounded-lg border border-slate-700 bg-slate-900/70 p-2">
                  <div className="text-slate-400">Waktu Alam Arwah (3×)</div>
                  <div className="mt-0.5 font-mono text-xs font-bold text-teal-200">
                    Hari {sr.spiritDay} • {formatGameTime(sr.spiritMinute)}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-700 bg-slate-900/70 p-2">
                  <div className="text-slate-400">Ending Sang Prabu</div>
                  <div className="mt-0.5 font-bold text-amber-200">
                    {sr.bossEnding === 'peace'
                      ? 'Berdamai'
                      : sr.bossEnding === 'ally'
                        ? 'Bersekutu'
                        : sr.bossEnding === 'hostile'
                          ? 'Bermusuhan'
                          : 'Belum Ditentukan'}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1 font-pixel text-[9px] text-teal-300">
                  WILAYAH DITEMUKAN ({sr.discoveredZones.length}/6)
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                  {Object.entries(SPIRIT_REGION_LABELS).map(([id, label]) => {
                    const found = sr.discoveredZones.includes(id);
                    return (
                      <div
                        key={id}
                        className={`rounded border px-2 py-1 ${
                          found
                            ? 'border-teal-500/40 bg-teal-950/40 text-teal-100'
                            : 'border-slate-800 bg-slate-900/40 text-slate-500'
                        }`}
                      >
                        {found ? label : '???'}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1 font-pixel text-[9px] text-teal-300">DAFTAR QUEST</div>
                <div className="flex flex-col gap-1.5">
                  {sr.quests.map((q) => (
                    <div
                      key={q.id}
                      className="flex items-center justify-between rounded border border-slate-700 bg-slate-900/70 px-2 py-1.5 text-[10px]"
                    >
                      <span className={q.rewarded ? 'text-emerald-300 line-through' : 'text-slate-200'}>
                        {q.title}
                      </span>
                      <span className="font-mono text-amber-200">
                        {Math.min(q.progress, q.target)}/{q.target}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {sr.active && (
                <button
                  type="button"
                  onClick={() => engine?.exitSpiritRealm()}
                  className="cursor-pointer rounded-lg border border-cyan-400 bg-cyan-900/70 px-3 py-2 font-pixel text-[10px] text-cyan-100 hover:bg-cyan-800"
                >
                  KEMBALI KE DUNIA MANUSIA
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
