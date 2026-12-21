import { Coins, Leaf, Plus, ShoppingBag, Sparkles, X } from 'lucide-react';
import { ITEMS } from '../game/constants';
import type { ElariaEngine } from '../game/engine';
import { BARN_FEED_META, BARN_SPECIES_LIST, BARN_SPECIES_META } from '../game/livestockBarn';
import type { ActiveBarnSnapshot, BarnMeatItemId, HudSnapshot } from '../game/types';

const MEAT_IDS: BarnMeatItemId[] = ['chicken_meat', 'beef', 'mutton', 'raw_meat'];

export function LivestockBarnModal({
  barn,
  hud,
  engine,
  onClose,
}: {
  barn: ActiveBarnSnapshot;
  hud: HudSnapshot;
  engine: ElariaEngine | null;
  onClose: () => void;
}) {
  const meatCounts = new Map<BarnMeatItemId, number>();
  for (const id of MEAT_IDS) {
    let total = 0;
    for (const slot of hud.inventory) {
      if (slot && slot.item === id) total += slot.count;
    }
    meatCounts.set(id, total);
  }
  const hasAnyMeat = MEAT_IDS.some((id) => (meatCounts.get(id) ?? 0) > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="parchment-panel flex max-h-[88vh] w-full max-w-lg flex-col gap-3 overflow-y-auto rounded-xl p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-pixel text-xs text-[#2f1c10]">{barn.name}</h2>
            <p className="mt-0.5 text-[10px] text-[#664930]">
              Masukkan Ayam, Sapi, atau Domba. Beri makan dengan <b>Daun</b>, <b>Bunga</b>, atau <b>Pakan Ternak</b>.
            </p>
          </div>
          <div className="flex items-center gap-2">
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

        {/* Feed Stock & Buy Directly from NPC */}
        <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/85 p-2.5">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-[#3a2415]">
            <span className="flex items-center gap-1">
              <Leaf className="h-3.5 w-3.5 text-[#22c55e]" /> Stok Pakan &amp; NPC Peternak
            </span>
            <div className="flex items-center gap-2 text-[#543a24]">
              <span>🍃 Daun: <b>{barn.leafCount}</b></span>
              <span>🌸 Bunga: <b>{barn.flowerCount}</b></span>
              <span>🌾 Pakan: <b>{barn.feedCount}</b></span>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              disabled={hud.coins < 10}
              onClick={() => engine?.buyBarnFeedFromNpc(1)}
              className="flex items-center gap-1 rounded border border-[#2f5e28] bg-[#4f8c46] px-2 py-1 text-[10px] font-bold text-white hover:bg-[#43783b] disabled:opacity-45"
            >
              <ShoppingBag className="h-3 w-3" /> Beli Pakan ×1 (10g)
            </button>
            <button
              type="button"
              disabled={hud.coins < 50}
              onClick={() => engine?.buyBarnFeedFromNpc(5)}
              className="flex items-center gap-1 rounded border border-[#2f5e28] bg-[#4f8c46] px-2 py-1 text-[10px] font-bold text-white hover:bg-[#43783b] disabled:opacity-45"
            >
              <ShoppingBag className="h-3 w-3" /> Beli Pakan ×5 (50g)
            </button>
            {barn.animals.some((a) => !a.ready) && (
              <>
                <button
                  type="button"
                  disabled={barn.leafCount <= 0}
                  onClick={() => engine?.feedAllBarnAnimals('leaf')}
                  className="rounded border border-[#166534]/40 bg-[#dcfce7] px-2 py-1 text-[10px] font-bold text-[#166534] disabled:opacity-40"
                >
                  Pakan Semua (Daun)
                </button>
                <button
                  type="button"
                  disabled={barn.flowerCount <= 0}
                  onClick={() => engine?.feedAllBarnAnimals('wildflower')}
                  className="rounded border border-[#9d174d]/40 bg-[#fce7f3] px-2 py-1 text-[10px] font-bold text-[#9d174d] disabled:opacity-40"
                >
                  Pakan Semua (Bunga)
                </button>
                <button
                  type="button"
                  disabled={barn.feedCount <= 0}
                  onClick={() => engine?.feedAllBarnAnimals('animal_feed')}
                  className="rounded border border-[#92400e]/40 bg-[#fef3c7] px-2 py-1 text-[10px] font-bold text-[#92400e] disabled:opacity-40"
                >
                  Pakan Semua (Pakan)
                </button>
              </>
            )}
          </div>
          <div className="mt-1 text-[9px] text-[#6e5238]">
            Tips: <b>Daun</b> didapat saat menebang pohon · <b>Bunga</b> dari alam · <b>Pakan Ternak</b> langsung mengisi ×2 kenyang!
          </div>
        </div>

        {/* Add Animals (Ayam, Sapi, Domba) */}
        <div className="grid grid-cols-3 gap-1.5">
          {BARN_SPECIES_LIST.map((sp) => {
            const meta = BARN_SPECIES_META[sp];
            const count = barn.animals.filter((a) => a.species === sp).length;
            const full = count >= meta.maxPerBarn;
            return (
              <button
                key={sp}
                type="button"
                disabled={full || hud.coins < meta.buyPrice}
                onClick={() => engine?.addBarnAnimal(sp)}
                className="flex flex-col items-center gap-0.5 rounded-lg border border-[#4a311f]/30 bg-[#f7ebd1] px-2 py-2 text-center transition hover:bg-[#efe0bb] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span className="text-lg leading-none">{meta.emoji}</span>
                <span className="text-[10px] font-bold text-[#2f1c10]">
                  <Plus className="mr-0.5 inline h-2.5 w-2.5" />
                  {meta.label} ({count}/{meta.maxPerBarn})
                </span>
                <span className="text-[9px] font-semibold text-[#7c2d12]">{full ? 'Penuh' : `${meta.buyPrice}g`}</span>
              </button>
            );
          })}
        </div>

        {/* Animals inside the barn */}
        <div className="flex flex-col gap-1.5">
          <div className="text-[10px] font-bold text-[#3a2415]">
            Hewan di Dalam Kandang ({barn.animals.length})
          </div>
          {barn.animals.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#4a311f]/30 bg-[#fff9eb]/70 p-4 text-center text-[11px] text-[#664930]">
              Kandang masih kosong. Masukkan Ayam, Sapi, atau Domba dengan tombol di atas!
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {barn.animals.map((a) => {
                const meta = BARN_SPECIES_META[a.species];
                const pct = Math.min(100, Math.round((a.fed / Math.max(1, a.feedsNeeded)) * 100));
                return (
                  <div
                    key={a.id}
                    className={`rounded-lg border p-2 ${
                      a.ready ? 'border-[#c99e32] bg-[#fff8dc]' : 'border-[#4a311f]/25 bg-[#fff9eb]/85'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-[#2f1c10]">
                        {meta.emoji} {a.name}
                      </span>
                      <span className="text-[9px] font-bold text-[#5c3e26]">
                        {a.ready ? 'SIAP PANEN ★' : `${a.fed}/${a.feedsNeeded} pakan`}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#3a2415]/15">
                      <div
                        className="h-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: a.ready ? '#eab308' : '#4f8c46' }}
                      />
                    </div>
                    {a.ready ? (
                      <button
                        type="button"
                        onClick={() => engine?.harvestBarnAnimal(a.id)}
                        className="mt-1.5 flex w-full items-center justify-center gap-1 rounded border border-[#a16207] bg-[#facc15] px-2 py-1 text-[10px] font-bold text-[#422006] hover:bg-[#eab308]"
                      >
                        <Sparkles className="h-3 w-3" />
                        Ambil {meta.meatCount}× {ITEMS[meta.meatItem].name} &amp; {ITEMS[meta.bonusItem].name}
                      </button>
                    ) : (
                      <div className="mt-1.5 flex gap-1">
                        <button
                          type="button"
                          disabled={barn.leafCount <= 0}
                          onClick={() => engine?.feedBarnAnimal(a.id, 'leaf')}
                          className="flex-1 rounded border border-[#166534]/40 bg-[#dcfce7] py-0.5 text-[9px] font-bold text-[#166534] disabled:opacity-40"
                        >
                          Daun (+{BARN_FEED_META.leaf.feedPower})
                        </button>
                        <button
                          type="button"
                          disabled={barn.flowerCount <= 0}
                          onClick={() => engine?.feedBarnAnimal(a.id, 'wildflower')}
                          className="flex-1 rounded border border-[#9d174d]/40 bg-[#fce7f3] py-0.5 text-[9px] font-bold text-[#9d174d] disabled:opacity-40"
                        >
                          Bunga (+{BARN_FEED_META.wildflower.feedPower})
                        </button>
                        <button
                          type="button"
                          disabled={barn.feedCount <= 0}
                          onClick={() => engine?.feedBarnAnimal(a.id, 'animal_feed')}
                          className="flex-1 rounded border border-[#92400e]/40 bg-[#fef3c7] py-0.5 text-[9px] font-bold text-[#92400e] disabled:opacity-40"
                        >
                          Pakan (+{BARN_FEED_META.animal_feed.feedPower})
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sell Meat Hint / Quick Villager Sale */}
        {hasAnyMeat && (
          <div className="rounded-lg border border-[#7c2d12]/35 bg-[#fff2e6] p-2.5 text-[10px]">
            <div className="mb-1.5 font-bold text-[#5c1d0a]">
              Jual Daging Langsung (atau ke Desa Ogre di World → Ogres untuk harga lebih tinggi!)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {MEAT_IDS.map((id) => {
                const cnt = meatCounts.get(id) ?? 0;
                if (cnt <= 0) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => engine?.sellMeatToVillager(id)}
                    className="rounded border border-[#4a311f]/30 bg-[#f7ebd1] px-2 py-1 font-bold text-[#3a2415] hover:bg-[#e6cea0]"
                  >
                    Jual {ITEMS[id].name} ({cnt}) → +{ITEMS[id].sellPrice}g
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
