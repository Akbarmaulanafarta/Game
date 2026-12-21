import { useState } from 'react';
import {
  BookOpen,
  Crosshair,
  Footprints,
  Ghost,
  Lock,
  Shield,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { ElariaEngine } from '../game/engine';
import { GHOST_DEFS, GHOST_ORDER, xpForMagicLevel } from '../game/magic';
import type { GhostCommand, GhostKind, HudSnapshot } from '../game/types';

interface MagicModalProps {
  hud: HudSnapshot;
  engine: ElariaEngine | null;
  onClose: () => void;
}

export function MagicModal({ hud, engine, onClose }: MagicModalProps) {
  const [summoning, setSummoning] = useState<GhostKind | null>(null);
  const [confirmCancelContract, setConfirmCancelContract] = useState(false);
  const magic = hud.magic;
  const needXp = xpForMagicLevel(magic.level);
  const xpPct = Math.max(0, Math.min(100, Math.round((magic.xp / Math.max(1, needXp)) * 100)));
  const manaPct = Math.max(0, Math.min(100, Math.round((hud.mana / Math.max(1, hud.maxMana)) * 100)));
  const armyFull = hud.activeGhosts.length >= hud.maxActiveGhosts;

  const handleSummon = (kind: GhostKind) => {
    if (!engine || summoning) return;
    setSummoning(kind);
    engine.summonGhost(kind);
    // Short debounce prevents accidental double-summon on rapid touch taps
    window.setTimeout(() => setSummoning(null), 260);
  };

  const commands: { id: GhostCommand; label: string; desc: string; icon: React.ReactNode }[] = [
    { id: 'follow', label: 'Follow', desc: 'Ikuti pemain', icon: <Footprints className="h-4 w-4" /> },
    { id: 'defend', label: 'Defend', desc: 'Jaga area ini', icon: <Shield className="h-4 w-4" /> },
    { id: 'attack', label: 'Attack', desc: 'Kejar musuh', icon: <Crosshair className="h-4 w-4" /> },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-2.5 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="parchment-panel flex max-h-[93vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#3a285c]/30 bg-gradient-to-r from-[#2c2248] to-[#3f2c66] px-4 py-3 text-[#f3eaff]">
          <div className="flex items-center gap-2">
            <Ghost className="h-5 w-5 text-[#7de8ff]" />
            <div>
              <h2 className="font-pixel text-xs sm:text-sm">Ghost Army Summoning</h2>
              <p className="text-[10px] text-[#cfbff0]">
                Magic Lv.{magic.level} · Pasukan Aktif {hud.activeGhosts.length}/{hud.maxActiveGhosts}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white hover:bg-white/20"
            aria-label="Tutup menu Magic"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-3 sm:p-4">
          {/* Mana & Magic Level Bars */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-[#2d5885]/35 bg-[#eef5ff] p-2.5">
              <div className="mb-1 flex justify-between text-[11px] font-bold text-[#1c3d63] tabular-nums">
                <span>Mana</span>
                <span>{hud.mana} / {hud.maxMana}</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#1c3d63]/20">
                <div
                  className="h-full bg-gradient-to-r from-[#45b6fe] to-[#6875f5] transition-[width] duration-150"
                  style={{ width: `${manaPct}%` }}
                />
              </div>
            </div>

            <div className="rounded-lg border border-[#523385]/35 bg-[#f4efff] p-2.5">
              <div className="mb-1 flex justify-between text-[11px] font-bold text-[#3c1f6e] tabular-nums">
                <span className="flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-[#7c53d6]" />
                  Magic Level {magic.level}
                </span>
                <span>{magic.xp} / {needXp} XP</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#3c1f6e]/20">
                <div
                  className="h-full bg-gradient-to-r from-[#9e6eff] to-[#d97dff] transition-[width] duration-150"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Squad Commands */}
          <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff8e8] p-2.5">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-[#3a2415]">
              <span>Perintah Pasukan Hantu</span>
              <span className="text-[10px] font-semibold uppercase text-[#5c3e26]">
                Mode: {magic.command}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {commands.map((c) => {
                const active = magic.command === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => engine?.setGhostCommand(c.id)}
                    className={`flex min-h-11 flex-col items-center justify-center rounded-lg border-2 px-2 py-1.5 text-[11px] font-bold transition-colors active:scale-95 ${
                      active
                        ? 'border-[#254d6e] bg-[#3675a6] text-white'
                        : 'border-[#4a311f]/25 bg-[#f7ebd1] text-[#3a2415] hover:bg-[#ecdbb4]'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      {c.icon}
                      <span>{c.label}</span>
                    </div>
                    <span className="text-[9px] font-normal opacity-85">{c.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ghost Summon Cards */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {GHOST_ORDER.map((kind) => {
              const def = GHOST_DEFS[kind];
              const unlocked = magic.unlockedGhosts.includes(kind);
              const cd = Math.max(0, magic.cooldowns[kind] ?? 0);
              const gcd = Math.max(0, magic.globalCooldown ?? 0);
              const remainCd = Math.max(cd, gcd);
              const enoughMana = hud.mana >= def.manaCost;
              const disabledReason = !unlocked
                ? 'Terkunci'
                : armyFull
                  ? 'Pasukan Penuh'
                  : remainCd > 0.05
                    ? `Cooldown ${remainCd.toFixed(1)}s`
                    : !enoughMana
                      ? `Butuh ${def.manaCost} Mana`
                      : null;
              const canCast = !disabledReason && summoning === null;

              return (
                <div
                  key={kind}
                  className={`flex flex-col justify-between gap-2 rounded-lg border-2 p-3 ${
                    unlocked
                      ? 'border-[#3a2b57]/35 bg-[#faf6ff]'
                      : 'border-[#4a311f]/20 bg-[#e6dac4]/80 opacity-80'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#1f1633]/40"
                          style={{ backgroundColor: unlocked ? def.color : '#a69d91' }}
                        >
                          {unlocked ? (
                            <Ghost className="h-4 w-4 text-[#16212e]" />
                          ) : (
                            <Lock className="h-3.5 w-3.5 text-[#332d27]" />
                          )}
                        </span>
                        <div>
                          <div className="font-pixel text-[11px] text-[#241838]">{def.name}</div>
                          <div className="text-[10px] font-semibold text-[#5a467d]">{def.role}</div>
                        </div>
                      </div>
                      <span className="rounded bg-[#213a5e] px-1.5 py-0.5 text-[10px] font-bold text-[#9de3ff] tabular-nums">
                        {def.manaCost} MP
                      </span>
                    </div>

                    <p className="mt-1.5 text-[10px] leading-snug text-[#463659]">{def.description}</p>

                    <div className="mt-2 grid grid-cols-3 gap-1 text-[9px] font-semibold text-[#4d3c66] tabular-nums">
                      <span>HP {def.maxHp}</span>
                      <span>ATK {def.damage}</span>
                      <span>DEF {def.defense}</span>
                      <span>CD {def.cooldown}s</span>
                      <span>Dur {def.duration}s</span>
                      <span>Rng {def.range}px</span>
                    </div>

                    {!unlocked && (
                      <div className="mt-1.5 rounded bg-[#4a311f]/10 px-2 py-1 text-[10px] font-bold text-[#5e3e22]">
                        Syarat: {def.unlockHint}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!canCast}
                    onClick={() => handleSummon(kind)}
                    className={`min-h-11 w-full rounded-lg border-2 font-pixel text-[10px] transition-transform active:scale-95 ${
                      canCast
                        ? 'border-[#1d3a59] bg-gradient-to-b from-[#3f8ec4] to-[#2b5e8f] text-white shadow'
                        : 'cursor-not-allowed border-[#52495c]/30 bg-[#cfc7d6] text-[#4e4657]'
                    }`}
                  >
                    {disabledReason ?? `Panggil ${def.name.replace('Ghost ', '')}`}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Active Ghost Squad List */}
          <div className="rounded-lg border border-[#3a2b57]/30 bg-[#f6f1fc] p-3">
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#2f1e4f]">
              <span>Pasukan Aktif ({hud.activeGhosts.length}/{hud.maxActiveGhosts})</span>
              {hud.activeGhosts.length > 0 && (
                <button
                  type="button"
                  onClick={() => engine?.dismissGhost()}
                  className="flex items-center gap-1 rounded border border-[#c4453c]/50 bg-[#fde8e6] px-2 py-0.5 text-[10px] font-bold text-[#8c231c]"
                >
                  <Trash2 className="h-3 w-3" /> Pulangkan Semua
                </button>
              )}
            </div>
            {hud.activeGhosts.length === 0 ? (
              <p className="text-[11px] text-[#665480]">Belum ada hantu aktif. Panggil pasukan di atas untuk membantu bertarung.</p>
            ) : (
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {hud.activeGhosts.map((g) => {
                  const def = GHOST_DEFS[g.kind];
                  return (
                    <div
                      key={g.id}
                      className="flex items-center justify-between gap-2 rounded-md border border-[#3a2b57]/20 bg-white px-2.5 py-1.5 text-[10px]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between font-bold text-[#26193d]">
                          <span>{def.name}</span>
                          <span className="tabular-nums text-[#543b80]">{Math.ceil(g.remainingDuration)}s</span>
                        </div>
                        <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-black/15">
                          <div
                            className="h-full"
                            style={{ width: `${Math.max(0, (g.hp / g.maxHp) * 100)}%`, backgroundColor: def.color }}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => engine?.dismissGhost(g.id)}
                        className="rounded border border-[#c4453c]/40 bg-[#fde8e6] px-1.5 py-1 text-[9px] font-bold text-[#8c231c]"
                        aria-label="Pulangkan hantu"
                      >
                        ✕
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Dewa Iblis Manusia (Segitiga Mata 1) & Tembakan Sihir */}
          <div className="rounded-lg border border-[#7f1d1d]/35 bg-[#fff2f2] p-2.5 text-[10px] text-[#3a1515]">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
              <span className="font-pixel text-[10px] text-[#7f1d1d]">
                {hud.hasDemonGodContract || hud.isContractedWithDemonGod
                  ? 'DEWA IBLIS MANUSIA (Kontrak Aktif)'
                  : 'Dewa Iblis Manusia (▲ 👁)'}
              </span>
              <div className="flex flex-wrap items-center gap-1">
                {(hud.contractKillCount ?? 0) > 0 && (
                  <span className="rounded bg-[#7f1d1d] px-1.5 py-0.5 text-[8.5px] font-bold text-[#fecaca]">
                    Korban: {hud.contractKillCount}/20
                  </span>
                )}
                {(hud.contractCancelledCount ?? 0) > 0 && (
                  <span className="rounded bg-[#450a0a] px-1.5 py-0.5 text-[8.5px] font-bold text-[#fca5a5]">
                    Dibatalkan: {hud.contractCancelledCount}x
                  </span>
                )}
                <span className="rounded bg-[#2f1e14] px-1.5 py-0.5 text-[8.5px] font-bold text-[#fde68a]">
                  {hud.fiveGodsDuelState === 'active'
                    ? 'Duel 5 Dewa Aktif'
                    : hud.fiveGodsDuelState === 'won'
                      ? 'Ketakutan Global'
                      : hud.fiveGodsDuelState === 'lost'
                        ? 'Kutukan Terbuang'
                        : hud.hasDemonGodContract || hud.isContractedWithDemonGod
                          ? 'Kontrak Aktif'
                          : hud.demonGodContractState?.status === 'defeated'
                            ? 'Setara 5 Dewa Cahaya'
                            : hud.demonAbductionState === 'post_cancel_recovery' && hud.demonGodContractState?.bossActive
                              ? 'Fase Penebusan'
                              : hud.demonGodContractState?.bossActive
                                ? hud.demonGodContractState.state === 'awaiting_choice'
                                  ? 'Menunggu Pilihan'
                                  : 'Pertarungan Aktif'
                                : 'Belum Dihadapi'}
                </span>
              </div>
            </div>
            {(hud.hasDemonGodContract || hud.isContractedWithDemonGod) && (
              <p className="mb-1.5 text-[9.5px] font-semibold text-[#7f1d1d]">
                Tombol cepat &quot;Tembak Sihir&quot; &amp; &quot;Laser Iblis&quot; (1x tembak instan ke semua NPC &amp; mob; 20 korban memanggil 5 Dewa Cahaya) aktif di HUD utama dekat tombol ATK/USE.
              </p>
            )}
            {!(hud.hasDemonGodContract || hud.isContractedWithDemonGod) &&
              hud.demonAbductionState === 'post_cancel_recovery' &&
              hud.demonGodContractState?.bossActive && (
                <p className="mb-1.5 text-[9.5px] font-semibold text-[#991b1b]">
                  Kontrak telah dicabut! Kalahkan Dewa Iblis Manusia di arena untuk menebus dirimu.
                </p>
              )}
            <div className="flex flex-wrap gap-1.5">
              {(!hud.demonGodContractState || hud.demonGodContractState.status === 'none' || hud.demonGodContractState.status === 'encountered') && (
                <button
                  type="button"
                  onClick={() => {
                    engine?.summonDemonGodBoss();
                    onClose();
                  }}
                  className="rounded bg-[#991b1b] px-2.5 py-1 text-[9px] font-bold text-white"
                >
                  {hud.demonGodContractState?.bossActive
                    ? hud.demonGodContractState.state === 'combat'
                      ? 'Pertarungan Aktif'
                      : 'Buka Pilihan'
                    : 'Tantang / Panggil'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  engine?.shootMagicBolt(false);
                  onClose();
                }}
                className="rounded bg-[#1d4ed8] px-2.5 py-1 text-[9px] font-bold text-white"
              >
                Tembak Sihir
              </button>
              <button
                type="button"
                onClick={() => engine?.shootMagicBolt(true)}
                className={`rounded px-2.5 py-1 text-[9px] font-bold text-white ${
                  hud.hasDemonGodContract || hud.isContractedWithDemonGod ? 'bg-[#dc2626]' : 'bg-[#6b7280]'
                }`}
              >
                {hud.hasDemonGodContract || hud.isContractedWithDemonGod
                  ? 'Laser Iblis Instan (Terbuka)'
                  : 'Laser Iblis Instan (Terkunci)'}
              </button>
              {(hud.hasDemonGodContract || hud.isContractedWithDemonGod) && !confirmCancelContract && (
                <button
                  type="button"
                  onClick={() => setConfirmCancelContract(true)}
                  className="rounded border border-[#7f1d1d] bg-[#450a0a] px-2.5 py-1 text-[9px] font-bold text-[#fecaca] hover:bg-[#7f1d1d]"
                >
                  Batalkan Kontrak
                </button>
              )}
            </div>
            {(hud.hasDemonGodContract || hud.isContractedWithDemonGod) && confirmCancelContract && (
              <div className="mt-2 rounded-lg border-2 border-[#dc2626] bg-[#450a0a] p-2.5 text-[#fef2f2]">
                <div className="font-pixel text-[9px] text-[#fca5a5]">PERINGATAN PEMBATALAN KONTRAK!</div>
                <p className="mt-1 text-[9.5px] leading-snug text-[#fee2e2]">
                  Seluruh buff kontrak (tembak semua mob, bonus mana/sihir, tombol HUD dinamis) akan langsung dicabut. Dewa Iblis Manusia akan membuka portal dan menarikmu ke fase penebusan!
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmCancelContract(false);
                      engine?.cancelDemonGodContract();
                      onClose();
                    }}
                    className="rounded bg-[#dc2626] px-2.5 py-1 text-[9px] font-bold text-white hover:bg-[#b91c1c]"
                  >
                    Ya, Batalkan Kontrak
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmCancelContract(false)}
                    className="rounded border border-[#fca5a5]/50 bg-[#1f2937] px-2.5 py-1 text-[9px] font-bold text-[#f3f4f6] hover:bg-[#374151]"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Discovered Runes, Spellbooks & Artifacts */}
          {(magic.books.length > 0 || magic.runes.length > 0 || magic.artifacts.length > 0) && (
            <div className="rounded-lg border border-[#4a311f]/20 bg-[#fff8e8] p-2.5 text-[10px] text-[#4a311f]">
              <div className="mb-1 flex items-center gap-1.5 font-bold">
                <BookOpen className="h-3.5 w-3.5 text-[#6c4cd6]" />
                <span>Koleksi Buku Sihir, Rune & Artefak</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[...magic.books, ...magic.runes, ...magic.artifacts].map((item, idx) => (
                  <span key={`${item}-${idx}`} className="rounded border border-[#6c4cd6]/30 bg-[#efe8ff] px-2 py-0.5 font-bold text-[#3f267a]">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
