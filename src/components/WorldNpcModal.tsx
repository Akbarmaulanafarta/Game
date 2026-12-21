import { useState } from 'react';
import {
  Coins,
  Gift,
  Heart,
  MessageSquare,
  ScrollText,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { ITEMS, getRarityColor } from '../game/constants';
import type { ElariaEngine } from '../game/engine';
import type { ActiveWorldNpcSnapshot, InventorySlot } from '../game/types';
import { ItemIcon } from './PixelSprite';

interface WorldNpcModalProps {
  data: ActiveWorldNpcSnapshot;
  playerCoins: number;
  inventory: (InventorySlot | null)[];
  engine: ElariaEngine | null;
  onClose: () => void;
}

type NpcTab = 'social' | 'trade' | 'quest';

export function WorldNpcModal({ data, playerCoins, inventory, engine, onClose }: WorldNpcModalProps) {
  const [tab, setTab] = useState<NpcTab>(data.canTrade ? 'trade' : 'social');
  const [tradeSide, setTradeSide] = useState<'buy' | 'sell'>('buy');

  const { npc } = data;
  const quest = npc.activeQuest ?? null;
  const haveQuestItem = quest
    ? inventory.reduce((sum, s) => (s && s.item === quest.itemId ? sum + s.count : sum), 0)
    : 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="parchment-panel flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#4a311f]/25 bg-[#e5cfa3]/60 px-4 py-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-pixel truncate text-sm text-[#2e1c10]">{npc.name}</h2>
              <span className="rounded bg-[#4a311f] px-1.5 py-0.5 text-[10px] font-bold text-[#fdf3dc]">
                {data.roleLabel}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] font-semibold text-[#68482d]">
              {data.factionLabel} · {data.settlementName} · {npc.age} thn
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-[10px] font-bold text-[#4a311f]">
              <span className="flex items-center gap-1">
                <Heart className="h-3 w-3 text-[#b83b4a]" />
                Pertemanan: {npc.friendship ?? 0}
              </span>
              <span>Diplomasi: {data.diplomacyRelation >= 0 ? `+${data.diplomacyRelation}` : data.diplomacyRelation}</span>
              {npc.personality && <span className="capitalize">Sifat: {npc.personality}</span>}
              <span className="capitalize">Aktivitas: {npc.activity}</span>
              {(npc.grudgeAgainstPlayer ?? 0) >= 20 && (
                <span className="rounded bg-[#9c231c] px-1.5 py-0.5 text-[9px] font-bold text-white">
                  Dendam {npc.grudgeAgainstPlayer}%
                </span>
              )}
              {npc.supplyRunItem && (
                <span className="rounded bg-[#b45309] px-1.5 py-0.5 text-[9px] font-bold text-white">
                  Cari Suplai: {ITEMS[npc.supplyRunItem]?.name ?? npc.supplyRunItem}
                </span>
              )}
            </div>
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

        {/* Greeting */}
        <div className="border-b border-[#4a311f]/15 bg-[#fff8e8] px-4 py-2.5 text-xs italic text-[#3a2415]">
          “{data.greeting}”
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#4a311f]/20 bg-[#ead6ad]/50 px-3 pt-2">
          <button
            type="button"
            onClick={() => setTab('social')}
            className={`mr-1 flex items-center gap-1 rounded-t-lg px-3 py-1.5 text-xs font-bold ${
              tab === 'social' ? 'bg-[#fbf1da] text-[#2e1c10] border border-b-0 border-[#4a311f]/25' : 'text-[#6e4c30]'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Sosial
          </button>
          <button
            type="button"
            onClick={() => setTab('trade')}
            className={`mr-1 flex items-center gap-1 rounded-t-lg px-3 py-1.5 text-xs font-bold ${
              tab === 'trade' ? 'bg-[#fbf1da] text-[#2e1c10] border border-b-0 border-[#4a311f]/25' : 'text-[#6e4c30]'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Dagang
          </button>
          <button
            type="button"
            onClick={() => setTab('quest')}
            className={`flex items-center gap-1 rounded-t-lg px-3 py-1.5 text-xs font-bold ${
              tab === 'quest' ? 'bg-[#fbf1da] text-[#2e1c10] border border-b-0 border-[#4a311f]/25' : 'text-[#6e4c30]'
            }`}
          >
            <ScrollText className="h-3.5 w-3.5" />
            Misi{quest && !quest.done ? ' •' : ''}
          </button>
          <div className="ml-auto flex items-center gap-1 pb-1.5 pr-1 text-xs font-bold text-[#6e4c30]">
            <Coins className="h-3.5 w-3.5 text-[#c78c20]" />
            {playerCoins}g
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto bg-[#fbf1da] p-4">
          {tab === 'social' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => engine?.talkWorldNpc(npc.id)}
                  className="leaf-button flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Ajak Ngobrol (+4)
                </button>
                {data.canBuyAsSlave && typeof data.slaveBuyPrice === 'number' && (
                  <button
                    type="button"
                    onClick={() => engine?.buyWorldNpcAsSlave(npc.id)}
                    className="flex items-center gap-1.5 rounded-lg border border-[#6b21a8] bg-[#f3e8ff] px-3 py-1.5 text-xs font-bold text-[#581c87] hover:bg-[#e9d5ff]"
                  >
                    <Coins className="h-3.5 w-3.5" />
                    Beli Budak ({data.slaveBuyPrice}g)
                  </button>
                )}
              </div>

              {/* Memory */}
              <div className="rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-3 text-xs text-[#3a2415]">
                <div className="mb-1 font-bold text-[#5c3d24]">Memori tentang Pemain</div>
                <div className="grid grid-cols-2 gap-1 text-[11px] text-[#5e442c]">
                  <span>Ngobrol: {npc.memory?.timesTalked ?? 0}×</span>
                  <span>Dagang: {npc.memory?.tradesDone ?? 0}×</span>
                  <span>Dibantu: {npc.memory?.helpedCount ?? 0}×</span>
                  <span>Hadiah: {npc.memory?.giftsReceived ?? 0}×</span>
                </div>
                {npc.memory?.lastAction && (
                  <p className="mt-1.5 text-[11px] italic text-[#7a5838]">Terakhir: {npc.memory.lastAction}</p>
                )}
                {npc.memory?.witnessedTrespass && (
                  <p className="mt-1.5 flex items-center gap-1 text-[11px] font-bold text-[#a63029]">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Mengingat kamu pernah masuk ke rumahnya malam-malam.
                  </p>
                )}
              </div>

              {/* Family */}
              <div className="rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-3 text-xs text-[#3a2415]">
                <div className="mb-1 flex items-center gap-1 font-bold text-[#5c3d24]">
                  <Users className="h-3.5 w-3.5" />
                  Keluarga
                </div>
                {data.familyNames.length > 0 ? (
                  <ul className="list-inside list-disc text-[11px] text-[#5e442c]">
                    {data.familyNames.map((fn) => (
                      <li key={fn}>{fn}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-[#7a5838]">Tinggal sendiri di {data.settlementName}.</p>
                )}
              </div>

              {/* Gift item */}
              <div className="rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-3">
                <div className="mb-2 flex items-center gap-1 text-xs font-bold text-[#5c3d24]">
                  <Gift className="h-3.5 w-3.5" />
                  Beri Hadiah (Meningkatkan Pertemanan & Diplomasi)
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {inventory.map((slot, idx) => {
                    if (!slot) return null;
                    const def = ITEMS[slot.item];
                    if (!def || def.category === 'tool' || def.category === 'weapon') return null;
                    return (
                      <button
                        key={`${slot.item}_${idx}`}
                        type="button"
                        onClick={() => engine?.giftWorldNpc(npc.id, idx)}
                        className="flex items-center gap-1.5 rounded border border-[#4a311f]/20 bg-[#fbf1da] p-1.5 text-left text-[10px] hover:bg-[#f2e2bd]"
                      >
                        <ItemIcon atlas={engine?.atlas ?? null} item={slot.item} size={22} />
                        <span className="truncate font-semibold text-[#2e1c10]">
                          {def.name} ({slot.count})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'trade' && (
            <div className="flex flex-col gap-3">
              {!data.canTrade ? (
                <div className="flex items-start gap-2 rounded-lg border border-[#b04b3b]/40 bg-[#fbe8e3] p-3 text-xs text-[#6e241b]">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{data.tradeLockReason ?? 'Perdagangan tidak tersedia.'}</span>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTradeSide('buy')}
                        className={`rounded-lg px-3 py-1 text-xs font-bold ${
                          tradeSide === 'buy' ? 'wood-button' : 'border border-[#4a311f]/25 bg-[#fff9eb] text-[#4a311f]'
                        }`}
                      >
                        Beli Barang
                      </button>
                      <button
                        type="button"
                        onClick={() => setTradeSide('sell')}
                        className={`rounded-lg px-3 py-1 text-xs font-bold ${
                          tradeSide === 'sell' ? 'wood-button' : 'border border-[#4a311f]/25 bg-[#fff9eb] text-[#4a311f]'
                        }`}
                      >
                        Jual Barangmu
                      </button>
                    </div>
                    <span className="text-[10px] font-bold text-[#5c3d24]">
                      {data.discountPct >= 0 ? `Diskon +${data.discountPct}%` : `Markup ${Math.abs(data.discountPct)}%`}
                    </span>
                  </div>

                  {tradeSide === 'buy' ? (
                    <div className="flex flex-col gap-1.5">
                      {data.shopEntries.map((entry) => {
                        const def = ITEMS[entry.item];
                        if (!def) return null;
                        return (
                          <div
                            key={entry.item}
                            className="flex items-center gap-2.5 rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-2"
                          >
                            <ItemIcon atlas={engine?.atlas ?? null} item={entry.item} size={30} />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-bold text-[#2e1c10]">{def.name}</span>
                                <span className="text-[9px] font-bold uppercase" style={{ color: getRarityColor(def.rarity) }}>
                                  {def.rarity}
                                </span>
                                {entry.isSpecialty && (
                                  <span className="inline-flex items-center gap-0.5 rounded bg-[#4a6b4e] px-1 text-[9px] font-bold text-white">
                                    <Sparkles className="h-2.5 w-2.5" /> Khas
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-[#664930]">Stok: {entry.count}</div>
                            </div>
                            <button
                              type="button"
                              disabled={entry.count <= 0}
                              onClick={() => engine?.requestBuyWorldNpcItem(npc.id, entry.item, 1)}
                              className="leaf-button flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold disabled:opacity-40"
                            >
                              <Coins className="h-3 w-3" />
                              {entry.buyPrice}g
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      {inventory.map((slot, idx) => {
                        if (!slot) return null;
                        const def = ITEMS[slot.item];
                        if (!def) return null;
                        const approxSell = Math.max(2, Math.round((def.sellPrice || 4) * (1 + Math.max(-0.2, data.discountPct * 0.004))));
                        return (
                          <div
                            key={`${slot.item}_${idx}`}
                            className="flex items-center gap-2.5 rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-2"
                          >
                            <ItemIcon atlas={engine?.atlas ?? null} item={slot.item} size={28} />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-[#2e1c10]">
                                {def.name} ×{slot.count}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => engine?.requestSellToWorldNpc(npc.id, idx, 1)}
                              className="wood-button flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold"
                            >
                              Jual (~{approxSell}g)
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {tab === 'quest' && (
            <div className="flex flex-col gap-3">
              {!quest ? (
                <p className="rounded-lg border border-[#4a311f]/20 bg-[#fff9eb] p-4 text-center text-xs text-[#6e4c30]">
                  Tidak ada misi yang tersedia saat ini.
                </p>
              ) : (
                <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#2e1c10]">{quest.title}</h3>
                    {quest.done && (
                      <span className="rounded bg-[#3c7338] px-2 py-0.5 text-[10px] font-bold text-white">Selesai</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#543a24]">{quest.desc}</p>
                  <div className="mt-2 flex items-center gap-2 text-xs text-[#3a2415]">
                    <ItemIcon atlas={engine?.atlas ?? null} item={quest.itemId} size={24} />
                    <span className="font-bold">
                      {ITEMS[quest.itemId]?.name ?? quest.itemId}: {haveQuestItem}/{quest.needed}
                    </span>
                  </div>
                  <div className="mt-2 text-[11px] font-semibold text-[#6e4c30]">
                    Hadiah: +{quest.rewardGold}g · +{quest.rewardRep} Reputasi · +18 Pertemanan
                  </div>
                  {!quest.done && (
                    <div className="mt-3 flex gap-2">
                      {!quest.accepted ? (
                        <button
                          type="button"
                          onClick={() => engine?.acceptWorldNpcQuest(npc.id)}
                          className="wood-button rounded-lg px-3 py-1.5 text-xs font-bold"
                        >
                          Terima Misi
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={haveQuestItem < quest.needed}
                          onClick={() => engine?.completeWorldNpcQuest(npc.id)}
                          className="leaf-button rounded-lg px-3 py-1.5 text-xs font-bold disabled:opacity-45"
                        >
                          Serahkan Barang
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
