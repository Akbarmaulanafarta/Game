import { useState } from 'react';
import {
  AlertTriangle,
  Coins,
  Crosshair,
  Flame,
  Heart,
  HeartPulse,
  Leaf,
  Maximize2,
  Plus,
  Shield,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { ITEMS } from '../game/constants';
import type { ElariaEngine } from '../game/engine';
import {
  BARN_EXOTIC_PRICES,
  BARN_FEED_META,
  BARN_GUARD_COSTS,
  BARN_MAX_CAPACITY_BONUS,
  BARN_RAW_MEAT_IDS,
  BARN_SNARE_PRICE,
  BARN_SPECIES_LIST,
  BARN_SPECIES_META,
  BARN_WORKER_COST,
  computeBarnAnimalYield,
} from '../game/livestockBarn';
import type {
  ActiveBarnSnapshot,
  BarnAnimalSpecies,
  BarnRawMeatId,
  BarnTradeChannel,
  BarnTradeItemId,
  HudSnapshot,
} from '../game/types';

type BarnTab = 'barn' | 'acquire' | 'process' | 'market';

type SeedItemId =
  | 'livestock_chicken_seed'
  | 'livestock_cow_seed'
  | 'livestock_sheep_seed'
  | 'exotic_chicken_seed'
  | 'exotic_cow_seed'
  | 'exotic_sheep_seed';

const SEED_ENTRIES: { id: SeedItemId; key: keyof ActiveBarnSnapshot['seedCounts']; exotic: boolean }[] = [
  { id: 'livestock_chicken_seed', key: 'chicken', exotic: false },
  { id: 'livestock_cow_seed', key: 'cow', exotic: false },
  { id: 'livestock_sheep_seed', key: 'sheep', exotic: false },
  { id: 'exotic_chicken_seed', key: 'exoticChicken', exotic: true },
  { id: 'exotic_cow_seed', key: 'exoticCow', exotic: true },
  { id: 'exotic_sheep_seed', key: 'exoticSheep', exotic: true },
];

const EXOTIC_LABELS: Record<BarnAnimalSpecies, string> = {
  chicken: 'Ayam Emas',
  cow: 'Sapi Hitam Rawa',
  sheep: 'Domba Perak',
};

const MARKET_ITEMS: BarnTradeItemId[] = [
  'chicken_meat',
  'beef',
  'mutton',
  'raw_meat',
  'salted_meat',
  'smoked_meat',
  'cured_hide',
  'wool',
  'egg',
  'milk',
  'human_flesh',
];

function countInv(hud: HudSnapshot, itemId: string): number {
  let total = 0;
  for (const slot of hud.inventory) {
    if (slot && slot.item === itemId) total += slot.count;
  }
  return total;
}

export function LivestockBarnModal({
  barn,
  hud,
  engine,
  onClose,
  initialTab = 'barn',
}: {
  barn: ActiveBarnSnapshot;
  hud: HudSnapshot;
  engine: ElariaEngine | null;
  onClose: () => void;
  initialTab?: BarnTab;
}) {
  const [tab, setTab] = useState<BarnTab>(initialTab);
  const [channel, setChannel] = useState<BarnTradeChannel>('empire');

  const meta = barn.meta;
  const sickCount = barn.animals.filter((a) => a.sick).length;
  const totalBagSeeds =
    barn.seedCounts.chicken +
    barn.seedCounts.cow +
    barn.seedCounts.sheep +
    barn.seedCounts.exoticChicken +
    barn.seedCounts.exoticCow +
    barn.seedCounts.exoticSheep;
  const guardNextCost = meta.guardLevel < 2 ? BARN_GUARD_COSTS[meta.guardLevel + 1] : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="parchment-panel flex max-h-[88vh] w-full max-w-xl flex-col gap-2.5 overflow-y-auto rounded-xl p-3.5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-pixel text-xs text-[#2f1c10]">{barn.name}</h2>
            <p className="mt-0.5 text-[10px] text-[#664930]">
              Siklus hidup, kesehatan, pengawetan hasil &amp; perdagangan faksi.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="flex items-center gap-1 rounded border border-[#4a311f]/25 bg-[#f7ebd1] px-2 py-1 text-[10px] font-bold text-[#3a2415]">
              <Coins className="h-3 w-3 text-[#c28b29]" /> {hud.coins}g
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#4a311f]/25 bg-[#f7ebd1] p-1 text-[#3a2415] hover:bg-[#e6cea0]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Compact Tabs */}
        <div className="grid grid-cols-4 gap-1 rounded-lg border border-[#4a311f]/25 bg-[#efe0bb]/80 p-1 text-[10px] font-bold">
          <button
            type="button"
            onClick={() => setTab('barn')}
            className={`rounded-md py-1.5 transition ${
              tab === 'barn' ? 'bg-[#6e472b] text-[#fff8e7] shadow-sm' : 'text-[#4a311f] hover:bg-[#e4cea0]'
            }`}
          >
            Ternak ({barn.animals.length}){sickCount > 0 ? ` ⚠${sickCount}` : ''}
          </button>
          <button
            type="button"
            onClick={() => setTab('acquire')}
            className={`rounded-md py-1.5 transition ${
              tab === 'acquire' ? 'bg-[#6e472b] text-[#fff8e7] shadow-sm' : 'text-[#4a311f] hover:bg-[#e4cea0]'
            }`}
          >
            Beli/Bibit{totalBagSeeds > 0 ? ` (${totalBagSeeds})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setTab('process')}
            className={`rounded-md py-1.5 transition ${
              tab === 'process' ? 'bg-[#6e472b] text-[#fff8e7] shadow-sm' : 'text-[#4a311f] hover:bg-[#e4cea0]'
            }`}
          >
            Olah
          </button>
          <button
            type="button"
            onClick={() => setTab('market')}
            className={`rounded-md py-1.5 transition ${
              tab === 'market' ? 'bg-[#6e472b] text-[#fff8e7] shadow-sm' : 'text-[#4a311f] hover:bg-[#e4cea0]'
            }`}
          >
            Pasar
          </button>
        </div>

        {/* ==================== TAB: TERNAK ==================== */}
        {tab === 'barn' && (
          <div className="flex flex-col gap-2.5">
            {/* Compact Status & Security Strip */}
            <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/90 p-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] text-[#3a2415]">
                <span>
                  Kebersihan:{' '}
                  <b className={meta.cleanliness < 40 ? 'text-[#b91c1c]' : meta.cleanliness < 70 ? 'text-[#b45309]' : 'text-[#15803d]'}>
                    {Math.round(meta.cleanliness)}%
                  </b>
                </span>
                <span>
                  <Shield className="mr-0.5 inline h-3 w-3 text-[#4b5563]" />
                  Jaga: <b>Lv.{meta.guardLevel}/2</b>
                </span>
                <span>
                  Risiko Rampok:{' '}
                  <b className={barn.raidRiskPct >= 35 ? 'text-[#b91c1c]' : 'text-[#543a24]'}>{barn.raidRiskPct}%</b>
                </span>
                <span>Cuaca: <b>{barn.weatherLabel}</b></span>
              </div>
              {meta.lastEventNote && (
                <div className="mt-1 text-[9.5px] italic text-[#664930]">{meta.lastEventNote}</div>
              )}
              <div className="mt-1.5 flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => engine?.cleanLivestockBarn()}
                  className="rounded border border-[#2f5e28]/40 bg-[#e4f2de] px-2 py-0.5 text-[9.5px] font-bold text-[#1f4d1a] hover:bg-[#d3eaca]"
                >
                  Bersihkan (-12 Stamina / 8g)
                </button>
                <button
                  type="button"
                  disabled={meta.workerAutoCare || hud.coins < BARN_WORKER_COST}
                  onClick={() => engine?.toggleBarnWorkerCare()}
                  className="rounded border border-[#1d4ed8]/35 bg-[#dbeafe] px-2 py-0.5 text-[9.5px] font-bold text-[#1e3a8a] disabled:opacity-50"
                >
                  <Users className="mr-0.5 inline h-2.5 w-2.5" />
                  {meta.workerAutoCare ? 'Perawat NPC Aktif ✓' : `Sewa Perawat (${BARN_WORKER_COST}g)`}
                </button>
                <button
                  type="button"
                  disabled={meta.guardLevel >= 2 || hud.coins < guardNextCost}
                  onClick={() => engine?.upgradeBarnSecurity()}
                  className="rounded border border-[#4b5563]/40 bg-[#f1f5f9] px-2 py-0.5 text-[9.5px] font-bold text-[#1e293b] disabled:opacity-50"
                >
                  <Shield className="mr-0.5 inline h-2.5 w-2.5" />
                  {meta.guardLevel >= 2 ? 'Penjaga Maks Lv.2' : `Naikkan Jaga Lv.${meta.guardLevel + 1} (${guardNextCost}g)`}
                </button>
              </div>
            </div>

            {/* Feed Stock & NPC Shop */}
            <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/85 p-2">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-1 text-[10px] font-bold text-[#3a2415]">
                <span className="flex items-center gap-1">
                  <Leaf className="h-3.5 w-3.5 text-[#22c55e]" /> Stok &amp; Toko NPC Peternak
                </span>
                <div className="flex flex-wrap items-center gap-1.5 text-[9.5px] text-[#543a24]">
                  <span>🍃 <b>{barn.leafCount}</b></span>
                  <span>🌸 <b>{barn.flowerCount}</b></span>
                  <span>🌾 <b>{barn.feedCount}</b></span>
                  <span>⭐ <b>{barn.premiumFeedCount}</b></span>
                  <span>🧪 <b>{barn.tonicCount}</b></span>
                  <span>🧂 <b>{barn.saltCount}</b></span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  disabled={hud.coins < 10}
                  onClick={() => engine?.buyBarnFeedFromNpc(1, 'animal_feed')}
                  className="flex items-center gap-1 rounded border border-[#2f5e28] bg-[#4f8c46] px-1.5 py-1 text-[9.5px] font-bold text-white hover:bg-[#43783b] disabled:opacity-45"
                >
                  <ShoppingBag className="h-2.5 w-2.5" /> Pakan 10g
                </button>
                <button
                  type="button"
                  disabled={hud.coins < 24}
                  onClick={() => engine?.buyBarnFeedFromNpc(1, 'premium_feed')}
                  className="flex items-center gap-1 rounded border border-[#a16207] bg-[#ca8a04] px-1.5 py-1 text-[9.5px] font-bold text-white hover:bg-[#a16207] disabled:opacity-45"
                >
                  <Sparkles className="h-2.5 w-2.5" /> Pakan Prima 24g
                </button>
                <button
                  type="button"
                  disabled={hud.coins < 30}
                  onClick={() => engine?.buyBarnFeedFromNpc(1, 'livestock_tonic')}
                  className="flex items-center gap-1 rounded border border-[#15803d] bg-[#16a34a] px-1.5 py-1 text-[9.5px] font-bold text-white hover:bg-[#15803d] disabled:opacity-45"
                >
                  <HeartPulse className="h-2.5 w-2.5" /> Obat 30g
                </button>
                <button
                  type="button"
                  disabled={hud.coins < 12}
                  onClick={() => engine?.buyBarnFeedFromNpc(1, 'sea_salt')}
                  className="rounded border border-[#475569] bg-[#e2e8f0] px-1.5 py-1 text-[9.5px] font-bold text-[#1e293b] hover:bg-[#cbd5e1] disabled:opacity-45"
                >
                  Garam 12g
                </button>
              </div>
              {barn.animals.some((a) => !a.ready) && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  <button
                    type="button"
                    disabled={barn.leafCount <= 0}
                    onClick={() => engine?.feedAllBarnAnimals('leaf')}
                    className="rounded border border-[#166534]/40 bg-[#dcfce7] px-1.5 py-0.5 text-[9px] font-bold text-[#166534] disabled:opacity-40"
                  >
                    Semua: Daun (Hemat)
                  </button>
                  <button
                    type="button"
                    disabled={barn.flowerCount <= 0}
                    onClick={() => engine?.feedAllBarnAnimals('wildflower')}
                    className="rounded border border-[#9d174d]/40 bg-[#fce7f3] px-1.5 py-0.5 text-[9px] font-bold text-[#9d174d] disabled:opacity-40"
                  >
                    Semua: Bunga
                  </button>
                  <button
                    type="button"
                    disabled={barn.feedCount <= 0}
                    onClick={() => engine?.feedAllBarnAnimals('animal_feed')}
                    className="rounded border border-[#92400e]/40 bg-[#fef3c7] px-1.5 py-0.5 text-[9px] font-bold text-[#92400e] disabled:opacity-40"
                  >
                    Semua: Pakan
                  </button>
                  <button
                    type="button"
                    disabled={barn.premiumFeedCount <= 0}
                    onClick={() => engine?.feedAllBarnAnimals('premium_feed')}
                    className="rounded border border-[#854d0e]/50 bg-[#fde047] px-1.5 py-0.5 text-[9px] font-bold text-[#422006] disabled:opacity-40"
                  >
                    Semua: Prima
                  </button>
                </div>
              )}
            </div>

            {/* Buy & Breed Per Species */}
            <div className="grid grid-cols-3 gap-1.5">
              {BARN_SPECIES_LIST.map((sp) => {
                const sm = BARN_SPECIES_META[sp];
                const same = barn.animals.filter((a) => a.species === sp);
                const maxCap = barn.barnCapacityPerSpecies[sp];
                const full = same.length >= maxCap;
                const hasM = same.some((a) => a.sex === 'M' && !a.sick && (a.breedCooldownDay ?? 0) <= hud.day);
                const hasF = same.some((a) => a.sex === 'F' && !a.sick && (a.breedCooldownDay ?? 0) <= hud.day);
                const canBreed = !full && hasM && hasF;
                return (
                  <div
                    key={sp}
                    className="flex flex-col gap-1 rounded-lg border border-[#4a311f]/30 bg-[#f7ebd1] p-1.5 text-center"
                  >
                    <button
                      type="button"
                      disabled={full || hud.coins < sm.buyPrice}
                      onClick={() => engine?.addBarnAnimal(sp)}
                      className="flex flex-col items-center gap-0.5 rounded px-1 py-0.5 transition hover:bg-[#efe0bb] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <span className="text-base leading-none">{sm.emoji}</span>
                      <span className="text-[10px] font-bold text-[#2f1c10]">
                        <Plus className="mr-0.5 inline h-2.5 w-2.5" />
                        {sm.label} ({same.length}/{maxCap})
                      </span>
                      <span className="text-[9px] font-semibold text-[#7c2d12]">
                        {full ? 'Penuh' : `${sm.buyPrice}g`}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={!canBreed}
                      onClick={() => engine?.breedBarnAnimals(sp)}
                      className="rounded border border-[#be185d]/35 bg-[#fce7f3] py-0.5 text-[9px] font-bold text-[#9d174d] hover:bg-[#fbcfe8] disabled:opacity-40"
                    >
                      <Heart className="mr-0.5 inline h-2.5 w-2.5" /> Biakkan ♂+♀
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Animals List with Lifecycle, Health, Quality & Actions */}
            <div className="flex flex-col gap-1.5">
              <div className="text-[10px] font-bold text-[#3a2415]">
                Ternak di Dalam Kandang ({barn.animals.length})
              </div>
              {barn.animals.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#4a311f]/30 bg-[#fff9eb]/70 p-4 text-center text-[11px] text-[#664930]">
                  Kandang kosong. Tambah Ayam, Sapi, atau Domba di atas!
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {barn.animals.map((a) => {
                    const sm = BARN_SPECIES_META[a.species];
                    const pct = Math.min(100, Math.round((a.fed / Math.max(1, a.feedsNeeded)) * 100));
                    const ageDays = Math.max(0, hud.day - a.addedDay);
                    const stageLabel =
                      a.growthStage === 'young' ? 'Muda' : a.growthStage === 'adult' ? 'Dewasa' : 'Tumbuh';
                    const qual = a.quality ?? 'normal';
                    const qualColor =
                      qual === 'prima'
                        ? 'bg-[#fef08a] text-[#713f12] border-[#ca8a04]'
                        : qual === 'rendah'
                          ? 'bg-[#fee2e2] text-[#991b1b] border-[#dc2626]'
                          : 'bg-[#e0f2fe] text-[#075985] border-[#0284c7]';
                    const yieldEst = computeBarnAnimalYield(a);
                    const health = Math.round(a.health ?? 86);
                    return (
                      <div
                        key={a.id}
                        className={`rounded-lg border p-2 ${
                          a.sick
                            ? 'border-[#dc2626]/70 bg-[#fff1f2]'
                            : a.ready
                              ? 'border-[#c99e32] bg-[#fff8dc]'
                              : 'border-[#4a311f]/25 bg-[#fff9eb]/85'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10.5px] font-bold text-[#2f1c10]">
                            {sm.emoji} {a.name} {a.sex === 'F' ? '♀' : '♂'}
                            {a.variant === 'exotic' && (
                              <span className="ml-1 rounded bg-[#f59e0b]/25 px-1 text-[8px] font-bold text-[#92400e]">
                                LANGKA
                              </span>
                            )}
                            {a.variant === 'swamp' && (
                              <span className="ml-1 rounded bg-[#166534]/20 px-1 text-[8px] font-bold text-[#14532d]">
                                RAWA
                              </span>
                            )}
                          </span>
                          <span className={`rounded border px-1 py-0.2 text-[8.5px] font-bold uppercase ${qualColor}`}>
                            {qual}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center justify-between gap-1 text-[9px] text-[#5c3e26]">
                          <span>
                            {stageLabel} · {ageDays}h · <b>{a.weightKg ?? sm.baseWeightKg}kg</b>
                          </span>
                          <span className={a.sick ? 'font-bold text-[#b91c1c]' : ''}>
                            HP {health}% {a.sick ? '· SAKIT!' : ''}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#3a2415]/15">
                          <div
                            className="h-full transition-all"
                            style={{ width: `${pct}%`, backgroundColor: a.ready ? '#eab308' : '#4f8c46' }}
                          />
                        </div>

                        {a.sick && (
                          <button
                            type="button"
                            onClick={() => engine?.treatBarnAnimal(a.id)}
                            className="mt-1 flex w-full items-center justify-center gap-1 rounded border border-[#dc2626] bg-[#ef4444] py-0.5 text-[9.5px] font-bold text-white hover:bg-[#dc2626]"
                          >
                            <HeartPulse className="h-3 w-3" /> Obati (Obat / Herbal / 22g)
                          </button>
                        )}

                        {a.ready ? (
                          <button
                            type="button"
                            onClick={() => engine?.harvestBarnAnimal(a.id)}
                            className="mt-1.5 flex w-full items-center justify-center gap-1 rounded border border-[#a16207] bg-[#facc15] px-1.5 py-1 text-[9.5px] font-bold text-[#422006] hover:bg-[#eab308]"
                          >
                            <Sparkles className="h-3 w-3" />
                            Panen {yieldEst.meatCount}× {ITEMS[sm.meatItem].name}, {yieldEst.bonusCount}× {ITEMS[sm.bonusItem].name}
                            {yieldEst.hideCount > 0 ? ' +Kulit' : ''}
                          </button>
                        ) : (
                          <div className="mt-1.5 grid grid-cols-4 gap-1">
                            {(['leaf', 'wildflower', 'animal_feed', 'premium_feed'] as const).map((fid) => {
                              const fm = BARN_FEED_META[fid];
                              const avail =
                                fid === 'leaf'
                                  ? barn.leafCount
                                  : fid === 'wildflower'
                                    ? barn.flowerCount
                                    : fid === 'animal_feed'
                                      ? barn.feedCount
                                      : barn.premiumFeedCount;
                              return (
                                <button
                                  key={fid}
                                  type="button"
                                  disabled={avail <= 0}
                                  onClick={() => engine?.feedBarnAnimal(a.id, fid)}
                                  className="rounded border border-[#4a311f]/25 bg-[#f7ebd1] py-0.5 text-[8.5px] font-bold text-[#3a2415] hover:bg-[#e8d5ad] disabled:opacity-40"
                                  title={fm.desc}
                                >
                                  {fid === 'leaf'
                                    ? 'Daun'
                                    : fid === 'wildflower'
                                      ? 'Bunga'
                                      : fid === 'animal_feed'
                                        ? 'Pakan'
                                        : 'Prima'}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB: BELI / BIBIT & TANGKAP ==================== */}
        {tab === 'acquire' && (
          <div className="flex flex-col gap-2.5 text-[10px]">
            {/* Village Stock */}
            <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/90 p-2.5">
              <div className="mb-1.5 flex items-center justify-between font-bold text-[#2f1c10]">
                <span className="flex items-center gap-1">
                  <ShoppingBag className="h-3.5 w-3.5 text-[#4f8c46]" /> Stok Bibit Pasar Desa
                </span>
                <span className="text-[9px] font-normal text-[#664930]">Restok harian</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {BARN_SPECIES_LIST.map((sp) => {
                  const sm = BARN_SPECIES_META[sp];
                  const stockLeft = barn.livestockStock[sp];
                  const sameCount = barn.animals.filter((a) => a.species === sp).length;
                  const maxCap = barn.barnCapacityPerSpecies[sp];
                  const disabled = stockLeft <= 0 || hud.coins < sm.buyPrice;
                  return (
                    <button
                      key={sp}
                      type="button"
                      disabled={disabled}
                      onClick={() => engine?.buyLivestockSeed(sp, false)}
                      className="flex flex-col items-center gap-0.5 rounded-lg border border-[#4a311f]/25 bg-[#f7ebd1] p-2 text-center transition hover:bg-[#efe0bb] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <span className="text-lg leading-none">{sm.emoji}</span>
                      <span className="font-bold text-[#2f1c10]">{sm.label}</span>
                      <span className="text-[9px] text-[#5c3e26]">
                        Stok: <b>{stockLeft}</b> · Isi {sameCount}/{maxCap}
                      </span>
                      <span className="mt-0.5 rounded bg-[#4f8c46] px-2 py-0.5 text-[9px] font-bold text-white">
                        {stockLeft <= 0 ? 'Habis' : `${sm.buyPrice}g`}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-1.5 text-[9px] text-[#664930]">
                Jika kandang penuh, bibit otomatis disimpan ke tas dan dapat dimasukkan lewat bagian di bawah atau tombol USE.
              </div>
            </div>

            {/* Black Market Exotic Stock */}
            <div className="rounded-lg border border-[#5c2c8c]/35 bg-[#f5ecff]/90 p-2.5">
              <div className="mb-1.5 flex items-center justify-between font-bold text-[#3b1d5e]">
                <span className="flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-[#7c3aed]" /> Stok Ternak Langka (Pasar Gelap)
                </span>
                <span className="text-[9px] font-normal text-[#5b3b82]">Restok tiap 2 hari</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {BARN_SPECIES_LIST.map((sp) => {
                  const sm = BARN_SPECIES_META[sp];
                  const stockLeft = barn.livestockStock.exoticStock[sp];
                  const price = BARN_EXOTIC_PRICES[sp];
                  const disabled = stockLeft <= 0 || hud.coins < price;
                  return (
                    <button
                      key={`exo_${sp}`}
                      type="button"
                      disabled={disabled}
                      onClick={() => engine?.buyLivestockSeed(sp, true)}
                      className="flex flex-col items-center gap-0.5 rounded-lg border border-[#6d28d9]/30 bg-white/80 p-2 text-center transition hover:bg-[#ede9fe] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <span className="text-lg leading-none">{sm.emoji}</span>
                      <span className="text-[9.5px] font-bold text-[#3b1d5e]">{EXOTIC_LABELS[sp]}</span>
                      <span className="text-[9px] text-[#5b3b82]">
                        Stok: <b>{stockLeft}</b> · Prima+
                      </span>
                      <span className="mt-0.5 rounded bg-[#5c2c8c] px-2 py-0.5 text-[9px] font-bold text-white">
                        {stockLeft <= 0 ? 'Habis' : `${price}g`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Seeds Currently in Player Bag */}
            <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/90 p-2.5">
              <div className="mb-1.5 font-bold text-[#2f1c10]">Bibit Ternak di Tas (Masukkan ke Kandang)</div>
              {SEED_ENTRIES.every((e) => barn.seedCounts[e.key] <= 0) ? (
                <div className="rounded border border-dashed border-[#4a311f]/25 bg-[#f7ebd1]/60 p-2 text-center text-[9.5px] text-[#664930]">
                  Belum ada bibit di tas. Beli di atas, di Pasar Gelap, atau tangkap hewan liar.
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {SEED_ENTRIES.filter((e) => barn.seedCounts[e.key] > 0).map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => engine?.depositBarnSeed(e.id)}
                      className={`rounded-md border px-2 py-1 text-[9.5px] font-bold transition ${
                        e.exotic
                          ? 'border-[#6d28d9]/45 bg-[#ede9fe] text-[#4c1d95] hover:bg-[#ddd6fe]'
                          : 'border-[#2f5e28]/45 bg-[#dcfce7] text-[#14532d] hover:bg-[#bbf7d0]'
                      }`}
                    >
                      <Plus className="mr-0.5 inline h-2.5 w-2.5" />
                      {ITEMS[e.id].name} ({barn.seedCounts[e.key]})
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Wild Capture & Barn Capacity */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex flex-col justify-between gap-2 rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/90 p-2.5">
                <div>
                  <div className="flex items-center justify-between font-bold text-[#2f1c10]">
                    <span className="flex items-center gap-1">
                      <Crosshair className="h-3.5 w-3.5 text-[#b45309]" /> Jerat Ternak Liar
                    </span>
                    <span className="rounded bg-[#f7ebd1] px-1.5 py-0.5 text-[9px] text-[#4a311f]">
                      Stok: {barn.snareCount}
                    </span>
                  </div>
                  <p className="mt-1 text-[9px] text-[#5c3e26]">
                    Gunakan <b>Jerat Ternak</b> (tombol USE) dekat ayam hutan, sapi liar, atau domba liar di hutan/padang rumput. Varian tahan penyakit muncul di sekitar <b>Rawa Becek</b>.
                  </p>
                  {barn.wildCaptureCooldownSec > 0 && (
                    <div className="mt-1 text-[9px] font-bold text-[#b45309]">
                      Cooldown tangkap: {Math.ceil(barn.wildCaptureCooldownSec)} dtk
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  disabled={hud.coins < BARN_SNARE_PRICE}
                  onClick={() => engine?.buyLivestockSnare(1)}
                  className="w-full rounded border border-[#92400e] bg-[#d97706] py-1.5 text-[9.5px] font-bold text-white hover:bg-[#b45309] disabled:opacity-45"
                >
                  Beli 1× Jerat Ternak ({BARN_SNARE_PRICE}g)
                </button>
              </div>

              <div className="flex flex-col justify-between gap-2 rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/90 p-2.5">
                <div>
                  <div className="flex items-center justify-between font-bold text-[#2f1c10]">
                    <span className="flex items-center gap-1">
                      <Maximize2 className="h-3.5 w-3.5 text-[#15803d]" /> Kapasitas Kandang
                    </span>
                    <span className="rounded bg-[#dcfce7] px-1.5 py-0.5 text-[9px] text-[#14532d]">
                      +{barn.barnCapacityBonus}/{BARN_MAX_CAPACITY_BONUS}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-[9px] text-[#4a311f]">
                    {BARN_SPECIES_LIST.map((sp) => (
                      <span key={`cap_${sp}`} className="rounded border border-[#4a311f]/20 bg-[#f7ebd1] px-1.5 py-0.5 font-semibold">
                        {BARN_SPECIES_META[sp].emoji} Maks {barn.barnCapacityPerSpecies[sp]}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={barn.barnExpandCost <= 0 || hud.coins < barn.barnExpandCost}
                  onClick={() => engine?.expandBarnCapacity()}
                  className="w-full rounded border border-[#2f5e28] bg-[#4f8c46] py-1.5 text-[9.5px] font-bold text-white hover:bg-[#43783b] disabled:opacity-45"
                >
                  {barn.barnExpandCost <= 0
                    ? 'Kapasitas Maksimal'
                    : `Perluas +1 Tiap Jenis (${barn.barnExpandCost}g)`}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB: OLAH & AWET ==================== */}
        {tab === 'process' && (
          <div className="flex flex-col gap-2.5 text-[10px]">
            <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/90 p-2.5">
              <div className="mb-1.5 font-bold text-[#2f1c10]">
                Kesegaran Daging Mentah (Asinkan/Asap agar tidak busuk!)
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {BARN_RAW_MEAT_IDS.map((rid) => {
                  const pct = Math.round(meta.freshness[rid] ?? 100);
                  const cnt = countInv(hud, rid);
                  return (
                    <div key={rid} className="rounded border border-[#4a311f]/20 bg-[#f7ebd1] p-1.5">
                      <div className="font-bold text-[#2f1c10]">{ITEMS[rid].name}</div>
                      <div className="text-[9px] text-[#664930]">Stok: <b>{cnt}</b></div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#3a2415]/15">
                        <div
                          className="h-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: pct < 35 ? '#dc2626' : pct < 65 ? '#d97706' : '#16a34a',
                          }}
                        />
                      </div>
                      <div className="mt-0.5 text-[8.5px] font-bold text-[#4a311f]">{pct}% segar</div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/90 p-2.5">
              <div className="mb-1.5 font-bold text-[#2f1c10]">
                Pengasinan &amp; Pengasapan (Bahan: Garam {barn.saltCount} · Kayu {barn.woodCount})
              </div>
              <div className="flex flex-col gap-1.5">
                {BARN_RAW_MEAT_IDS.map((rid: BarnRawMeatId) => {
                  const cnt = countInv(hud, rid);
                  return (
                    <div
                      key={rid}
                      className="flex flex-wrap items-center justify-between gap-1.5 rounded border border-[#4a311f]/20 bg-[#f7ebd1]/80 px-2 py-1.5"
                    >
                      <span className="font-bold text-[#2f1c10]">
                        {ITEMS[rid].name} ({cnt})
                      </span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          disabled={cnt <= 0 || barn.saltCount <= 0}
                          onClick={() => engine?.processBarnProduct('salt_meat', rid)}
                          className="rounded border border-[#475569]/40 bg-[#e2e8f0] px-2 py-0.5 text-[9.5px] font-bold text-[#1e293b] hover:bg-[#cbd5e1] disabled:opacity-40"
                        >
                          🧂 Asinkan → Daging Asin
                        </button>
                        <button
                          type="button"
                          disabled={cnt <= 0 || barn.woodCount < 2}
                          onClick={() => engine?.processBarnProduct('smoke_meat', rid)}
                          className="flex items-center gap-0.5 rounded border border-[#9a3412]/40 bg-[#ffedd5] px-2 py-0.5 text-[9.5px] font-bold text-[#7c2d12] hover:bg-[#fed7aa] disabled:opacity-40"
                        >
                          <Flame className="h-2.5 w-2.5" /> Asap (2 Kayu)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/90 p-2.5">
              <div className="mb-1 flex items-center justify-between font-bold text-[#2f1c10]">
                <span>Samak Kulit &amp; Wol Olahan</span>
                <span className="text-[9px] text-[#664930]">
                  Kulit: {barn.leatherCount} · Wol: {barn.woolCount} · Garam: {barn.saltCount}
                </span>
              </div>
              <button
                type="button"
                disabled={(barn.leatherCount <= 0 && barn.woolCount < 2) || barn.saltCount <= 0}
                onClick={() => engine?.processBarnProduct('cure_hide')}
                className="w-full rounded border border-[#78350f] bg-[#b45309] py-1.5 font-bold text-[#fffbeb] hover:bg-[#92400e] disabled:opacity-45"
              >
                Olah 1 Kulit / 2 Wol + 1 Garam → 1× Kulit Olahan (Bernilai Tinggi)
              </button>
              <div className="mt-1.5 flex items-center justify-between text-[9.5px] text-[#543a24]">
                <span>Stok Awetan:</span>
                <span>
                  Daging Asin: <b>{countInv(hud, 'salted_meat')}</b> · Daging Asap: <b>{countInv(hud, 'smoked_meat')}</b> · Kulit Olahan: <b>{countInv(hud, 'cured_hide')}</b>
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB: PASAR & POLITIK ==================== */}
        {tab === 'market' && (
          <div className="flex flex-col gap-2 text-[10px]">
            {/* Channel Picker */}
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {([
                {
                  id: 'empire',
                  label: 'Kekaisaran',
                  sub: `Kuota ${barn.empireQuotaLeft}/${barn.empireQuotaMax} · Rep+`,
                  style: 'border-[#1d4ed8]/40 bg-[#dbeafe] text-[#1e3a8a]',
                },
                {
                  id: 'black_market',
                  label: 'Pasar Gelap',
                  sub: `Mahal · Razia ${barn.blackMarketHeat}%`,
                  style: 'border-[#6d28d9]/40 bg-[#ede9fe] text-[#4c1d95]',
                },
                {
                  id: 'ogre',
                  label: 'Desa Ogre',
                  sub: barn.warActive ? 'PERANG! Harga+' : 'Daging Tinggi',
                  style: 'border-[#9a3412]/40 bg-[#ffedd5] text-[#7c2d12]',
                },
                {
                  id: 'villager',
                  label: 'Desa (Aman)',
                  sub: `Rep ${barn.villageReputation}`,
                  style: 'border-[#15803d]/40 bg-[#dcfce7] text-[#14532d]',
                },
              ] as const).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setChannel(c.id)}
                  className={`rounded-lg border p-1.5 text-left transition ${c.style} ${
                    channel === c.id ? 'ring-2 ring-[#4a311f]/70' : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className="font-bold">{c.label}</div>
                  <div className="text-[8.5px] opacity-90">{c.sub}</div>
                </button>
              ))}
            </div>

            {channel === 'ogre' && barn.humanFleshCount > 0 && (
              <div className="flex items-start gap-1.5 rounded-lg border border-[#b91c1c]/45 bg-[#fee2e2] p-2 text-[9.5px] text-[#7f1d1d]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  <b>Kontrabando Daging Manusia:</b> Menyuplai ke Ogre/Pasar Gelap menghasilkan gold besar, tetapi menurunkan reputasi Desa &amp; Kekaisaran serta meningkatkan agresi faksi.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {MARKET_ITEMS.map((itemId) => {
                const cnt = countInv(hud, itemId);
                const q = barn.prices[itemId];
                const price =
                  channel === 'empire'
                    ? q.empire
                    : channel === 'black_market'
                      ? q.blackMarket
                      : channel === 'ogre'
                        ? q.ogre
                        : q.villager;
                const blocked =
                  price <= 0 ||
                  cnt <= 0 ||
                  (channel === 'empire' && barn.empireQuotaLeft <= 0 && itemId !== 'human_flesh');
                const isContraband = itemId === 'human_flesh';
                return (
                  <button
                    key={itemId}
                    type="button"
                    disabled={blocked}
                    onClick={() => engine?.sellLivestockGoods(channel, itemId)}
                    className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
                      isContraband
                        ? 'border-[#b91c1c]/50 bg-[#fff1f2] text-[#7f1d1d] hover:bg-[#ffe4e6]'
                        : 'border-[#4a311f]/25 bg-[#f7ebd1] text-[#2f1c10] hover:bg-[#e6cea0]'
                    }`}
                  >
                    <div>
                      <div className="font-bold">
                        {ITEMS[itemId].name} ({cnt})
                        {isContraband ? ' · ILEGAL' : ''}
                      </div>
                      <div className="text-[8.5px] opacity-75">
                        {price <= 0
                          ? 'Ditolak faksi ini'
                          : `Kekaisaran ${q.empire}g · Gelap ${q.blackMarket}g · Ogre ${q.ogre}g`}
                      </div>
                    </div>
                    <span className="shrink-0 font-bold text-[#7c2d12]">
                      {price > 0 ? `+${price}g` : '—'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
