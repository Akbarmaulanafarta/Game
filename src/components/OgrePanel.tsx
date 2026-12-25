import { Crown, Flame, MapPin, Shield, Swords, Users } from 'lucide-react';
import {
  OGRE_TARGET_DEFENSE,
  OGRE_WAR_TARGETS,
  computeOgreVillagePower,
  computeTotalPlayerOgrePower,
} from '../game/ogreAndDemonRealm';
import type { ElariaEngine } from '../game/engine';
import type { HudSnapshot } from '../game/types';

export function OgrePanel({ hud, engine }: { hud: HudSnapshot; engine: ElariaEngine | null }) {
  const ov = hud.ogreVillageState;
  if (!ov) {
    return (
      <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/70 p-4 text-center text-xs text-[#63452c]">
        Data Desa Ogre sedang dimuat...
      </div>
    );
  }

  const villages = ov.villages ?? [];
  const selected = villages.find((v) => v.id === ov.selectedVillageId) ?? villages[0];
  const playerArmyPower = computeTotalPlayerOgrePower(ov);
  const empireDefense = ov.empireDefensePower ?? OGRE_TARGET_DEFENSE['Kekaisaran Pusat'];
  const anyKing = Boolean(ov.playerIsKing || villages.some((v) => v.playerIsKing));
  const powerPct = Math.min(100, Math.round((playerArmyPower / Math.max(1, empireDefense)) * 100));

  const rw = ov.activeRivalryWar;
  const rwAtt = rw ? villages.find((v) => v.id === rw.attackerId) : null;
  const rwDef = rw ? villages.find((v) => v.id === rw.defenderId) : null;

  return (
    <div className="flex flex-col gap-3">
      {/* Power Balance Overview vs Empire */}
      <div className="rounded-lg border-2 border-[#7c2d12]/50 bg-[#fff5eb] p-3">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-pixel text-[11px] text-[#5c1d0a]">
            <Shield className="h-3.5 w-3.5 text-[#b45309]" />
            <span>Kekuatan Militer Ogre vs Kekaisaran</span>
          </div>
          <span className="rounded bg-[#fde6d2] px-2 py-0.5 text-[10px] font-bold text-[#7c2d12]">
            {playerArmyPower} vs {empireDefense}
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#3a2415]/20">
          <div
            className="h-full transition-all"
            style={{
              width: `${powerPct}%`,
              backgroundColor: playerArmyPower >= empireDefense ? '#4f8c46' : playerArmyPower >= 520 ? '#d97706' : '#c4453c',
            }}
          />
        </div>
        <p className="mt-1.5 text-[10px] leading-snug text-[#63321d]">
          {playerArmyPower >= empireDefense
            ? 'Pasukan Ogre Terlatih cukup kuat untuk menyerbu dan menaklukkan Kekaisaran Pusat!'
            : 'Kekaisaran jauh lebih kuat daripada Ogre biasa. Bangun Barak/Arena Latihan, rekrut lebih banyak pasukan, dan latih Tentara Ogre Terlatih sebelum menyerbu!'}
        </p>
        {ov.lastWarResult && (
          <div className="mt-2 rounded border border-[#9a3412]/35 bg-[#fff0e1] px-2.5 py-1.5 text-[10px] font-bold text-[#7c2d12]">
            {ov.lastWarResult}
          </div>
        )}
      </div>

      {/* Active Rivalry War Alert */}
      {rw && rwAtt && rwDef && (
        <div className="rounded-lg border-2 border-[#c4453c] bg-[#fde8e6] p-2.5 text-[11px] text-[#5c1814]">
          <div className="flex items-center justify-between gap-2 font-bold">
            <span className="flex items-center gap-1.5">
              <Swords className="h-3.5 w-3.5 text-[#c4453c]" />
              Perang Rival Ogre: {rwAtt.name} vs {rwDef.name}
            </span>
            <span>{Math.round(rw.progress)}%</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#5c1814]/20">
            <div className="h-full bg-[#c4453c] transition-all" style={{ width: `${Math.min(100, rw.progress)}%` }} />
          </div>
        </div>
      )}

      {/* Multi-Village Selector Cards */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {villages.map((v) => {
          const isSel = selected?.id === v.id;
          const vPow = computeOgreVillagePower(v);
          const statusLabel = v.defeated
            ? 'Runtuh'
            : v.playerIsKing
              ? 'Takhtamu'
              : v.coalitionActive
                ? 'Sekutu'
                : 'Rival / Liar';
          const badgeClass = v.defeated
            ? 'border-[#6b7280] bg-[#e5e7eb] text-[#374151]'
            : v.playerIsKing
              ? 'border-[#b45309] bg-[#fef3c7] text-[#92400e]'
              : v.coalitionActive
                ? 'border-[#4f8c46] bg-[#dcfce7] text-[#166534]'
                : 'border-[#c4453c] bg-[#fee2e2] text-[#991b1b]';
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => engine?.selectOgreVillage(v.id)}
              className={`flex flex-col gap-1 rounded-lg border p-2.5 text-left transition ${
                isSel
                  ? 'border-2 border-[#7c2d12] bg-[#fff1df]'
                  : 'border-[#4a311f]/25 bg-[#fff9eb]/85 hover:bg-[#f7ebd1]'
              }`}
            >
              <div className="flex items-start justify-between gap-1">
                <span className="font-pixel text-[10px] leading-tight text-[#2f1c10]">{v.name}</span>
                <span className={`shrink-0 rounded border px-1 py-0.5 text-[8px] font-bold uppercase ${badgeClass}`}>
                  {statusLabel}
                </span>
              </div>
              <div className="text-[10px] text-[#664930]">{v.chiefName}</div>
              <div className="mt-0.5 flex items-center justify-between text-[10px] font-semibold text-[#4d3520]">
                <span>Kekuatan: {vPow}</span>
                <span>{v.barracksBuilt ? `Barak Lv.${v.trainingLevel}` : 'Tanpa Barak'}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Village Details & Management */}
      {selected && (
        <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/90 p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 font-pixel text-[11px] text-[#2f1c10]">
                {selected.playerIsKing && <Crown className="h-3.5 w-3.5 text-[#c28b29]" />}
                <span>{selected.name}</span>
              </div>
              <div className="text-[10px] text-[#664930]">
                Pemimpin: <b>{selected.chiefName}</b> ({selected.kingAlive ? 'Hidup' : 'Tumbang'}) · Moral: <b>{selected.morale}%</b> · Menang: <b>{selected.warWins}</b>
              </div>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() =>
                  engine?.pinWorldLocation(
                    Math.floor(selected.x / 32),
                    Math.floor(selected.y / 32),
                    selected.name,
                    '#f97316'
                  )
                }
                className="flex items-center gap-1 rounded border border-[#4a311f]/30 bg-[#e6cea0] px-2 py-1 text-[10px] font-bold text-[#3a2415] hover:bg-[#d9bd88]"
              >
                <MapPin className="h-3 w-3" /> Pin
              </button>
              <button
                type="button"
                disabled={selected.defeated}
                onClick={() => engine?.visitOgreVillage(selected.id)}
                className="rounded border border-[#7c2d12] bg-[#9a3412] px-2 py-1 text-[10px] font-bold text-white hover:bg-[#7c2d12] disabled:opacity-40"
              >
                Kunjungi
              </button>
            </div>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px] text-[#4d3520] sm:grid-cols-4">
            <div className="rounded bg-[#f7ebd1] px-2 py-1">Ogre Biasa: <b>{selected.regularTroops}</b></div>
            <div className="rounded bg-[#f7ebd1] px-2 py-1">Terlatih: <b>{selected.trainedTroops}</b></div>
            <div className="rounded bg-[#f7ebd1] px-2 py-1">Tawanan: <b>{selected.captives}</b></div>
            <div className="rounded bg-[#f7ebd1] px-2 py-1">Daging: <b>{selected.fleshStock}</b></div>
          </div>

          {/* Diplomacy & Throne */}
          {!selected.defeated && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {!selected.coalitionActive && !selected.playerIsKing && (
                <>
                  <button
                    type="button"
                    onClick={() => engine?.giftRoyalSummitLeader(`ogre:${selected.id}`)}
                    className="rounded border border-[#b45309] bg-[#fef3c7] px-2.5 py-1 text-[10px] font-bold text-[#78350f] hover:bg-[#fde68a]"
                  >
                    Upeti Diplo +12 (30g)
                  </button>
                  <span
                    className={`rounded border px-2.5 py-1 text-[9.5px] font-bold ${
                      !selected.hostileToEmpire && selected.morale > 50
                        ? 'border-[#0f766e]/40 bg-[#ccfbf1] text-[#115e59]'
                        : 'border-[#4a311f]/25 bg-[#efe3c8] text-[#6b4e32]'
                    }`}
                  >
                    {!selected.hostileToEmpire && selected.morale > 50
                      ? 'Siap Koalisi · Temui Kepala Ogre di desa/Hari 10'
                      : `Koalisi: Diplo > 50 & temui langsung (kini ${Math.round(selected.hostileToEmpire ? Math.min(20, selected.morale - 40) : selected.morale)})`}
                  </span>
                </>
              )}
              {selected.kingAlive && !selected.playerIsKing && (
                <button
                  type="button"
                  onClick={() => engine?.attackOgreKing(selected.id)}
                  className="rounded border border-[#7f1d1d] bg-[#c4453c] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#991b1b]"
                >
                  Tantang {selected.chiefName}
                </button>
              )}
              {!selected.kingAlive && !selected.playerIsKing && (
                <button
                  type="button"
                  onClick={() => engine?.claimOgreThrone(selected.id)}
                  className="rounded border border-[#7d5a12] bg-[#d49d35] px-2.5 py-1 text-[10px] font-bold text-[#2b1a06] hover:bg-[#c28e29]"
                >
                  Klaim Takhta Raja Ogre
                </button>
              )}
            </div>
          )}

          {/* Barracks, Recruitment & Training */}
          {!selected.defeated && (selected.coalitionActive || selected.playerIsKing) && (
            <div className="mt-2.5 rounded-md border border-[#4a311f]/20 bg-[#f7ebd1]/70 p-2.5">
              <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold text-[#3a2415]">
                <Users className="h-3.5 w-3.5 text-[#7c2d12]" />
                <span>Barak & Pelatihan Pasukan ({selected.barracksBuilt ? `Arena Lv.${selected.trainingLevel}` : 'Belum Dibangun'})</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {!selected.barracksBuilt && (
                  <button
                    type="button"
                    onClick={() => engine?.buildOgreBarracks(selected.id)}
                    className="rounded border border-[#7c2d12] bg-[#b45309] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#92400e]"
                  >
                    Bangun Barak (220g, 12 Wood, 8 Stone)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => engine?.recruitOgreTroops(selected.id)}
                  className="rounded border border-[#4a311f]/30 bg-[#e6cea0] px-2.5 py-1 text-[10px] font-bold text-[#3a2415] hover:bg-[#d9bd88]"
                >
                  Rekrut +4 Ogre (120g)
                </button>
                <button
                  type="button"
                  disabled={!selected.barracksBuilt || selected.regularTroops < 3}
                  onClick={() => engine?.trainOgreTroops(selected.id)}
                  className="rounded border border-[#2f1c10] bg-[#4f8c46] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#43783b] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Latih 3 → Terlatih (160g)
                </button>
              </div>
            </div>
          )}

          {/* Rivalry Attacks vs Other Ogre Villages */}
          {!selected.defeated && (selected.coalitionActive || selected.playerIsKing) && (
            <div className="mt-2.5">
              <div className="mb-1 text-[10px] font-bold text-[#5c3e26]">Perang Rivalitas Antar-Desa Ogre:</div>
              <div className="flex flex-wrap gap-1.5">
                {villages
                  .filter((other) => other.id !== selected.id && !other.defeated)
                  .map((other) => (
                    <button
                      key={other.id}
                      type="button"
                      disabled={Boolean(rw)}
                      onClick={() => engine?.launchOgreRivalryWar(selected.id, other.id)}
                      className="rounded border border-[#991b1b]/50 bg-[#fee2e2] px-2 py-1 text-[10px] font-bold text-[#7f1d1d] hover:bg-[#fecaca] disabled:opacity-40"
                    >
                      Serbu {other.name.replace('Desa Ogre ', '')} (Pow {computeOgreVillagePower(other)})
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Empire Conquest Commands */}
      <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/85 p-3">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-pixel text-[11px] text-[#3a2415]">
            <Flame className="h-3.5 w-3.5 text-[#c4453c]" />
            <span>Perintah Perang Melawan Kekaisaran</span>
          </div>
          {!anyKing && (
            <span className="text-[10px] font-semibold text-[#8c322c]">Klaim takhta Raja Ogre dulu</span>
          )}
        </div>
        {ov.warActive && ov.warTarget && (
          <div className="mb-2 rounded border border-[#b45309]/40 bg-[#fff2dc] px-2.5 py-1.5 text-[10px] font-bold text-[#7c2d12]">
            Pasukan sedang menyerbu {ov.warTarget} ({Math.round(ov.warProgress)}%)
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#7c2d12]/20">
              <div className="h-full bg-[#d97706] transition-all" style={{ width: `${Math.min(100, ov.warProgress)}%` }} />
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
          {OGRE_WAR_TARGETS.map((target) => {
            const done = (hud.conqueredTerritories ?? ov.conqueredTerritories ?? []).includes(target);
            const defVal = target === 'Kekaisaran Pusat' ? empireDefense : OGRE_TARGET_DEFENSE[target] ?? 480;
            return (
              <button
                key={target}
                type="button"
                disabled={!anyKing || done || ov.warActive}
                onClick={() => engine?.launchOgreWar(target)}
                className={`rounded border px-2.5 py-1.5 text-[10px] font-bold transition ${
                  done
                    ? 'border-[#4f8c46] bg-[#dcfce7] text-[#166534]'
                    : 'border-[#7c2d12] bg-[#9a3412] text-white hover:bg-[#7c2d12] disabled:cursor-not-allowed disabled:opacity-45'
                }`}
              >
                {done ? `✓ ${target}` : `Serbu ${target} (Def ${defVal})`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ogre Market & Barter */}
      <div className="rounded-lg border border-[#4a311f]/25 bg-[#fff9eb]/85 p-3">
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-[#3a2415]">
          <span>Pasar & Barter Desa Ogre</span>
          <span className="text-[10px] text-[#7a5b40]">Gold: {hud.coins}g</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-[10px] sm:grid-cols-3">
          <button
            type="button"
            onClick={() => engine?.sellHumanFlesh()}
            className="rounded border border-[#991b1b]/50 bg-[#fde8e6] px-2 py-1.5 font-bold text-[#7a1e18] hover:bg-[#f9d3cf]"
          >
            Jual Daging (+85g)
          </button>
          <button
            type="button"
            onClick={() => engine?.buyOgreItem('human_flesh', 95)}
            className="rounded border border-[#4a311f]/25 bg-[#f7ebd1] px-2 py-1.5 font-bold text-[#3a2415] hover:bg-[#efe0bb]"
          >
            Daging Manusia (95g)
          </button>
          <button
            type="button"
            onClick={() => engine?.buyOgreItem('ogre_warhorn', 520)}
            className="rounded border border-[#b45309]/50 bg-[#fef3c7] px-2 py-1.5 font-bold text-[#78350f] hover:bg-[#fde68a]"
          >
            Terompet Perang (520g)
          </button>
          <button
            type="button"
            onClick={() => engine?.buyOgreItem('abyssal_elixir', 420)}
            className="rounded border border-[#7c2da8]/40 bg-[#f6ecfc] px-2 py-1.5 font-bold text-[#451361] hover:bg-[#ecdaf7]"
          >
            Eliksir Jurang (420g)
          </button>
          <button
            type="button"
            onClick={() => engine?.buyOgreItem('blood_totem', 640)}
            className="rounded border border-[#991b1b]/50 bg-[#fde8e6] px-2 py-1.5 font-bold text-[#7a1e18] hover:bg-[#f9d3cf]"
          >
            Totem Darah (640g)
          </button>
        </div>
        <div className="mt-2 border-t border-[#4a311f]/15 pt-2">
          <div className="mb-1 text-[10px] font-bold text-[#5c1d0a]">Jual Daging Ternak ke Desa Ogre:</div>
          <div className="grid grid-cols-2 gap-1.5 text-[10px] sm:grid-cols-4">
            {([
              ['chicken_meat', 'Daging Ayam', 28],
              ['mutton', 'Daging Domba', 42],
              ['beef', 'Daging Sapi', 58],
              ['raw_meat', 'Daging Mentah', 30],
            ] as const).map(([id, label, price]) => {
              const cnt = hud.inventory.reduce((sum, s) => sum + (s && s.item === id ? s.count : 0), 0);
              return (
                <button
                  key={id}
                  type="button"
                  disabled={cnt <= 0}
                  onClick={() => engine?.sellMeatToOgre(id)}
                  className="rounded border border-[#7c2d12]/40 bg-[#ffedd5] px-2 py-1 font-bold text-[#7c2d12] hover:bg-[#fed7aa] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {label} ({cnt}) +{price}g
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
