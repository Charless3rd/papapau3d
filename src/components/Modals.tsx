import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Backpack,
  Bomb,
  Check,
  Crosshair,
  Crown,
  Flame,
  Gift,
  HeartPulse,
  Magnet,
  Megaphone,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldCheck,
  Skull,
  Snowflake,
  Sparkles,
  Swords,
  Trash2,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
  UserX,
  X,
  Zap,
} from 'lucide-react';
import {
  AdminMpAction,
  GamePhase,
  HudSnapshot,
  ITEM_CATALOG,
  PHASE_META,
  RankEntry,
  SKIN_CATALOG,
  SkinDef,
  SkinId,
} from '../game/types';

interface InventoryModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onUseItem: (index: number) => void;
  onDropItem: (index: number) => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  hud,
  onClose,
  onUseItem,
  onDropItem,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const current = hud.inventory[selectedIdx] ?? null;
  const relicDef = hud.equippedRelic ? ITEM_CATALOG[hud.equippedRelic] : null;

  return (
    <div className="fixed inset-0 bg-zinc-950/80 flex items-center justify-center p-4 z-40">
      <div className="max-w-lg w-full bg-zinc-900 border-2 border-amber-400/80 rounded-3xl p-5 sm:p-6 text-white shadow-2xl">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2.5">
            <Backpack className="w-6 h-6 text-amber-300" />
            <div>
              <h2 className="font-game text-xl sm:text-2xl text-amber-300 leading-none">
                Mochila do Papa-Pau
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Selecione um item para usar ou equipar (Atalho: I)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 rounded-xl px-3 py-1.5 text-sm font-medium flex items-center gap-1"
          >
            <X className="w-4 h-4" />
            <span>Fechar</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 mb-4 text-xs">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3">
            <div className="text-zinc-400 font-semibold">Relíquia Equipada</div>
            <div className="font-game text-sm text-emerald-300 mt-0.5">
              {relicDef ? relicDef.name : 'Nenhuma'}
            </div>
          </div>
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3">
            <div className="text-zinc-400 font-semibold">Capacidade</div>
            <div className="font-num text-sm font-bold text-amber-300 mt-0.5">
              {hud.inventory.length} / 12 Slots
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-56 overflow-y-auto pr-1 mb-4">
          {Array.from({ length: 12 }).map((_, i) => {
            const slot = hud.inventory[i];
            const isSelected = i === selectedIdx && Boolean(slot);
            const isEq = slot && hud.equippedRelic === slot.id;
            return (
              <button
                key={i}
                disabled={!slot}
                onClick={() => setSelectedIdx(i)}
                className={`relative h-20 rounded-2xl border-2 flex flex-col items-center justify-center p-2 transition ${
                  slot
                    ? isSelected
                      ? 'bg-amber-950/60 border-amber-400'
                      : 'bg-zinc-950 border-zinc-700 hover:border-zinc-500'
                    : 'bg-zinc-950/40 border-zinc-800/60 cursor-default'
                }`}
              >
                {slot ? (
                  <>
                    <div
                      className="w-3.5 h-3.5 rounded-sm mb-1"
                      style={{ backgroundColor: slot.accent }}
                    />
                    <span className="text-[11px] font-semibold text-zinc-100 truncate w-full text-center">
                      {slot.name}
                    </span>
                    <span className="absolute top-1.5 right-2 text-[10px] font-num font-bold text-amber-300">
                      x{slot.qty}
                    </span>
                    {isEq && (
                      <span className="absolute top-1.5 left-2 text-[9px] bg-emerald-500 text-zinc-950 font-bold px-1 rounded">
                        EQ
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-zinc-700 text-xs">Vazio</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-center sm:text-left">
            <div className="font-game text-base text-amber-300">
              {current ? `${current.name} (x${current.qty})` : 'Nenhum item selecionado'}
            </div>
            <div className="text-xs text-zinc-300 mt-0.5">
              {current
                ? current.desc
                : 'Colete caixas brilhantes no mapa ao derrotar inimigos.'}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              disabled={!current}
              onClick={() => onUseItem(selectedIdx)}
              className="bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 hover:bg-emerald-400 text-zinc-950 font-game font-bold text-xs sm:text-sm px-4 py-2 rounded-xl transition"
            >
              {current?.type === 'relic' ? 'Equipar' : 'Usar'}
            </button>
            <button
              disabled={!current}
              onClick={() => onDropItem(selectedIdx)}
              className="bg-red-900/80 disabled:bg-zinc-800 disabled:text-zinc-500 hover:bg-red-800 text-red-100 font-game font-bold text-xs sm:text-sm px-3 py-2 rounded-xl transition"
            >
              Descartar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface AdminModalProps {
  unlocked: boolean;
  hud: HudSnapshot;
  playerNick: string;
  serverBase: string;
  onClaimAdmin: (password: string) => Promise<{ ok: boolean; error?: string }>;
  onAdminListChanged: () => Promise<void>;
  onClose: () => void;
  onSetSize: (meters: number) => void;
  onToggleGodMode: () => void;
  onToggleSpeedBoost: () => void;
  onHeal: () => void;
  onGiveAllItems: () => void;
  onClearEnemies: () => void;
  onJumpPhase: (phase: GamePhase) => void;
  onEquipAdminMinigun: () => void;
  onResetCooldowns: () => void;
  onToggleSkillsAllUnlocked: () => void;
  onToggleSuperDamage: () => void;
  onToggleMegaMagnet: () => void;
  onToggleInfiniteFury: () => void;
  onToggleInfiniteShield: () => void;
  onDemolishAll: () => void;
  onMeteorShower: () => void;
  onFreezeEnemies: () => void;
  onSpawnPhaseBoss: () => void;
  onDoubleSize: () => void;
  onTitanHp: () => void;
  onSpawnCrowBoss: () => void;
  onSpawnExuBoss: () => void;
  onMpAction: (action: AdminMpAction) => void;
}

const ALL_PHASES: GamePhase[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
];

export const AdminModal: React.FC<AdminModalProps> = ({
  unlocked,
  hud,
  playerNick,
  serverBase,
  onClaimAdmin,
  onAdminListChanged,
  onClose,
  onSetSize,
  onToggleGodMode,
  onToggleSpeedBoost,
  onHeal,
  onGiveAllItems,
  onClearEnemies,
  onJumpPhase,
  onEquipAdminMinigun,
  onResetCooldowns,
  onToggleSkillsAllUnlocked,
  onToggleSuperDamage,
  onToggleMegaMagnet,
  onToggleInfiniteFury,
  onToggleInfiniteShield,
  onDemolishAll,
  onMeteorShower,
  onFreezeEnemies,
  onSpawnPhaseBoss,
  onDoubleSize,
  onTitanHp,
  onSpawnCrowBoss,
  onSpawnExuBoss,
  onMpAction,
}) => {
  const isMp = hud.multiplayer.mode === 'multiplayer';
  const isAdminReady = unlocked || hud.adminUnlocked;
  const [pwd, setPwd] = useState('');
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimBusy, setClaimBusy] = useState(false);

  const [sizeInput, setSizeInput] = useState(hud.meters.toFixed(1));
  const [selectedPhase, setSelectedPhase] = useState<GamePhase>(hud.phase);
  const [tab, setTab] = useState<'self' | 'multiplayer'>(isMp ? 'multiplayer' : 'self');
  const [announceText, setAnnounceText] = useState('');

  const [adminNicks, setAdminNicks] = useState<string[]>([]);
  const [newAdminNick, setNewAdminNick] = useState('');
  const [adminListMsg, setAdminListMsg] = useState<string | null>(null);

  const loadAdminList = useCallback(async () => {
    if (!isAdminReady) return;
    try {
      const res = await fetch(`${serverBase}/api/admin/list`, {
        credentials: 'include',
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.adminNicks)) {
        setAdminNicks(data.adminNicks);
      }
    } catch {
      // Ignore network hiccup
    }
  }, [isAdminReady, serverBase]);

  useEffect(() => {
    loadAdminList();
  }, [loadAdminList]);

  const tryClaim = async () => {
    setClaimBusy(true);
    setClaimError(null);
    const result = await onClaimAdmin(pwd);
    setClaimBusy(false);
    if (!result.ok) {
      setClaimError(result.error || 'Acesso negado.');
    } else {
      setPwd('');
    }
  };

  const handleAdminListAction = async (action: 'add' | 'remove', nick: string) => {
    const clean = nick.trim();
    if (!clean) return;
    setAdminListMsg(null);
    try {
      const res = await fetch(`${serverBase}/api/admin/list`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ action, nick: clean }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminListMsg(data.error || 'Falha ao atualizar lista de admins.');
        return;
      }
      if (Array.isArray(data.adminNicks)) {
        setAdminNicks(data.adminNicks);
      }
      if (action === 'add') setNewAdminNick('');
      await onAdminListChanged();
    } catch {
      setAdminListMsg('Erro de conexão com o servidor.');
    }
  };

  const sendAnnounce = () => {
    const clean = announceText.trim();
    if (!clean) return;
    onMpAction({ action: 'announce', text: clean });
    setAnnounceText('');
  };

  return (
    <div className="fixed inset-0 bg-zinc-950/85 flex items-center justify-center p-4 z-40">
      <div className="max-w-xl w-full max-h-[90vh] flex flex-col bg-zinc-900 border-2 border-rose-500/80 rounded-3xl p-5 sm:p-6 text-white shadow-2xl">
        <div className="flex justify-between items-center mb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <Crown className="w-6 h-6 text-rose-400" />
            <div>
              <h2 className="font-game text-xl sm:text-2xl text-rose-400 leading-none">
                Painel Admin
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                {isMp
                  ? `Sala Online: ${hud.multiplayer.roomCode} · ${playerNick}`
                  : `Conta: ${playerNick || 'Papa-Pau'} ${isAdminReady ? '(Admin Liberado)' : ''}`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 rounded-xl px-3 py-1.5 text-sm font-medium flex items-center gap-1"
          >
            <X className="w-4 h-4" />
            <span>Fechar</span>
          </button>
        </div>

        {!isAdminReady ? (
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
            <div className="text-xs text-zinc-300 leading-relaxed">
              O nick <span className="font-bold text-amber-300">{playerNick || 'atual'}</span> ainda não está na lista automática de Admin. Peça a um admin para adicionar seu nick ou insira a chave de servidor abaixo.
            </div>
            <input
              type="password"
              value={pwd}
              onChange={(e) => setPwd(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') tryClaim();
              }}
              placeholder="Chave Admin (ou vazio se 1º admin)"
              className="w-full bg-zinc-900 border border-zinc-600 rounded-xl px-3 py-2.5 text-center text-sm tracking-wide text-amber-300 font-bold focus:outline-none focus:border-rose-400"
            />
            {claimError && (
              <div className="text-xs text-red-400 font-bold text-center">{claimError}</div>
            )}
            <button
              onClick={tryClaim}
              disabled={claimBusy}
              className="btn-arcade w-full py-2.5 rounded-xl font-game text-base text-zinc-950 font-bold disabled:opacity-60"
            >
              {claimBusy ? 'Verificando...' : 'Reivindicar Admin para este Nick'}
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 mb-3 shrink-0">
              <button
                onClick={() => setTab('self')}
                className={`py-2 rounded-xl font-game text-xs sm:text-sm flex items-center justify-center gap-1.5 transition ${
                  tab === 'self'
                    ? 'bg-rose-500 text-white shadow'
                    : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                }`}
              >
                <Crown className="w-4 h-4" />
                <span>15 Poderes &amp; Mundo</span>
              </button>
              <button
                onClick={() => setTab('multiplayer')}
                className={`py-2 rounded-xl font-game text-xs sm:text-sm flex items-center justify-center gap-1.5 transition ${
                  tab === 'multiplayer'
                    ? 'bg-emerald-500 text-zinc-950 font-bold shadow'
                    : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Multiplayer ({isMp ? hud.multiplayer.playersOnline : 'Solo'})</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 space-y-3">
              {tab === 'self' ? (
                <>
                  {/* Option 1: Admin Minigun */}
                  <button
                    onClick={() => {
                      onEquipAdminMinigun();
                      onClose();
                    }}
                    className="w-full bg-gradient-to-r from-rose-600 via-red-600 to-amber-500 hover:brightness-110 border-2 border-amber-300 rounded-2xl p-3 font-game text-sm sm:text-base text-white shadow-lg flex items-center justify-center gap-2 transition active:scale-98"
                  >
                    <Crosshair className="w-5 h-5" />
                    <span>1. Equipar MINIGUN ADMIN (Exclusiva)</span>
                  </button>

                  {/* Option 2: Jump to Any Phase 1-20 */}
                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3.5 space-y-2">
                    <label className="block text-xs font-semibold text-emerald-300">
                      2. Saltar Direto para Qualquer Fase (1 a 20)
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={selectedPhase}
                        onChange={(e) => setSelectedPhase(Number(e.target.value) as GamePhase)}
                        className="flex-1 bg-zinc-900 border border-zinc-600 rounded-xl px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-emerald-400"
                      >
                        {ALL_PHASES.map((ph) => (
                          <option key={ph} value={ph}>
                            Fase {ph}: {PHASE_META[ph].title} ({PHASE_META[ph].metersLabel})
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => {
                          onJumpPhase(selectedPhase);
                          onClose();
                        }}
                        className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-game font-bold text-xs sm:text-sm px-3.5 py-2 rounded-xl flex items-center gap-1 shrink-0"
                      >
                        <span>Ir</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Size Editor up to 500,000m */}
                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3.5 space-y-2.5">
                    <label className="block text-xs font-semibold text-amber-300">
                      Alterar Tamanho do Papa-Pau (1m até 500.000m)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        step="1"
                        min="0.5"
                        max="500000"
                        value={sizeInput}
                        onChange={(e) => setSizeInput(e.target.value)}
                        className="flex-1 bg-zinc-900 border border-zinc-600 rounded-xl px-3 py-2 text-base font-num font-bold text-amber-300 focus:outline-none focus:border-amber-400"
                      />
                      <button
                        onClick={() => onSetSize(parseFloat(sizeInput))}
                        className="bg-amber-400 hover:bg-amber-300 text-zinc-950 font-game font-bold text-sm px-4 py-2 rounded-xl"
                      >
                        Aplicar
                      </button>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 pt-1">
                      {[1, 100, 1000, 25000, 180000, 500000].map((val) => (
                        <button
                          key={val}
                          onClick={() => {
                            setSizeInput(String(val));
                            onSetSize(val);
                          }}
                          className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 rounded-lg py-1.5 font-num text-[11px] text-zinc-200"
                        >
                          {val >= 1000 ? `${val / 1000}km` : `${val}m`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Options 3-14 + Classic Cheats */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={onResetCooldowns}
                      className="bg-cyan-950 hover:bg-cyan-900 border-2 border-cyan-400/75 rounded-2xl p-2.5 font-game text-xs text-cyan-200 flex items-center justify-center gap-1.5"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>3. Zerar Cooldowns</span>
                    </button>

                    <button
                      onClick={onToggleSkillsAllUnlocked}
                      className={`border-2 rounded-2xl p-2.5 font-game text-xs transition flex items-center justify-center gap-1.5 ${
                        hud.skillsAllUnlocked
                          ? 'bg-emerald-950 border-emerald-400 text-emerald-300'
                          : 'bg-zinc-800 border-zinc-600 text-zinc-200'
                      }`}
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>4. 10 Skills: {hud.skillsAllUnlocked ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      onClick={onToggleSuperDamage}
                      className={`border-2 rounded-2xl p-2.5 font-game text-xs transition flex items-center justify-center gap-1.5 ${
                        hud.superDamage
                          ? 'bg-red-950 border-red-400 text-red-200'
                          : 'bg-zinc-800 border-zinc-600 text-zinc-200'
                      }`}
                    >
                      <Swords className="w-4 h-4" />
                      <span>5. Super Dano 5x: {hud.superDamage ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      onClick={onToggleMegaMagnet}
                      className={`border-2 rounded-2xl p-2.5 font-game text-xs transition flex items-center justify-center gap-1.5 ${
                        hud.megaMagnet
                          ? 'bg-teal-950 border-teal-400 text-teal-200'
                          : 'bg-zinc-800 border-zinc-600 text-zinc-200'
                      }`}
                    >
                      <Magnet className="w-4 h-4" />
                      <span>6. Ímã Global: {hud.megaMagnet ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      onClick={onToggleInfiniteFury}
                      className={`border-2 rounded-2xl p-2.5 font-game text-xs transition flex items-center justify-center gap-1.5 ${
                        hud.infiniteFury
                          ? 'bg-orange-950 border-orange-400 text-orange-200'
                          : 'bg-zinc-800 border-zinc-600 text-zinc-200'
                      }`}
                    >
                      <Flame className="w-4 h-4" />
                      <span>7. Fúria Inf.: {hud.infiniteFury ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      onClick={onToggleInfiniteShield}
                      className={`border-2 rounded-2xl p-2.5 font-game text-xs transition flex items-center justify-center gap-1.5 ${
                        hud.infiniteShield
                          ? 'bg-sky-950 border-sky-400 text-sky-200'
                          : 'bg-zinc-800 border-zinc-600 text-zinc-200'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>8. Escudo Inf.: {hud.infiniteShield ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      onClick={onDemolishAll}
                      className="bg-purple-950 hover:bg-purple-900 border-2 border-purple-400/75 rounded-2xl p-2.5 font-game text-xs text-purple-200 flex items-center justify-center gap-1.5"
                    >
                      <Bomb className="w-4 h-4" />
                      <span>9. Demolir Tudo</span>
                    </button>

                    <button
                      onClick={() => {
                        onMeteorShower();
                        onClose();
                      }}
                      className="bg-amber-950 hover:bg-amber-900 border-2 border-amber-500/80 rounded-2xl p-2.5 font-game text-xs text-amber-200 flex items-center justify-center gap-1.5"
                    >
                      <Flame className="w-4 h-4" />
                      <span>10. Meteoros</span>
                    </button>

                    <button
                      onClick={onFreezeEnemies}
                      className="bg-sky-950 hover:bg-sky-900 border-2 border-cyan-400/75 rounded-2xl p-2.5 font-game text-xs text-cyan-200 flex items-center justify-center gap-1.5"
                    >
                      <Snowflake className="w-4 h-4" />
                      <span>11. Congelar 10s</span>
                    </button>

                    <button
                      onClick={() => {
                        onSpawnPhaseBoss();
                        onClose();
                      }}
                      className="bg-red-950 hover:bg-red-900 border-2 border-red-500/80 rounded-2xl p-2.5 font-game text-xs text-red-200 flex items-center justify-center gap-1.5"
                    >
                      <Skull className="w-4 h-4" />
                      <span>12. Chefão da Fase</span>
                    </button>

                    <button
                      onClick={onDoubleSize}
                      className="bg-lime-950 hover:bg-lime-900 border-2 border-lime-400/75 rounded-2xl p-2.5 font-game text-xs text-lime-200 flex items-center justify-center gap-1.5"
                    >
                      <TrendingUp className="w-4 h-4" />
                      <span>13. Dobrar Tamanho 2x</span>
                    </button>

                    <button
                      onClick={onTitanHp}
                      className="bg-emerald-950 hover:bg-emerald-900 border-2 border-emerald-400/75 rounded-2xl p-2.5 font-game text-xs text-emerald-200 flex items-center justify-center gap-1.5"
                    >
                      <HeartPulse className="w-4 h-4" />
                      <span>14. 100.000 HP Titã</span>
                    </button>

                    <button
                      onClick={onToggleGodMode}
                      className={`border-2 rounded-2xl p-2.5 font-game text-xs transition flex items-center justify-center gap-1.5 ${
                        hud.godMode
                          ? 'bg-emerald-950 border-emerald-400 text-emerald-300'
                          : 'bg-zinc-800 border-zinc-600 text-zinc-200'
                      }`}
                    >
                      <Shield className="w-4 h-4" />
                      <span>Modo Deus: {hud.godMode ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      onClick={onToggleSpeedBoost}
                      className={`border-2 rounded-2xl p-2.5 font-game text-xs transition flex items-center justify-center gap-1.5 ${
                        hud.speedBoost
                          ? 'bg-sky-950 border-sky-400 text-sky-300'
                          : 'bg-zinc-800 border-zinc-600 text-zinc-200'
                      }`}
                    >
                      <Zap className="w-4 h-4" />
                      <span>Turbo 2x: {hud.speedBoost ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      onClick={onHeal}
                      className="bg-emerald-950 hover:bg-emerald-900 border-2 border-emerald-500/70 rounded-2xl p-2.5 font-game text-xs text-emerald-300"
                    >
                      Vida Máx + Recarga
                    </button>

                    <button
                      onClick={onGiveAllItems}
                      className="bg-amber-950/80 hover:bg-amber-900 border-2 border-amber-400/70 rounded-2xl p-2.5 font-game text-xs text-amber-200 flex items-center justify-center gap-1.5"
                    >
                      <Gift className="w-4 h-4" />
                      <span>Kit + Relíquias</span>
                    </button>

                    <button
                      onClick={() => {
                        onSpawnCrowBoss();
                        onClose();
                      }}
                      className="bg-amber-950/70 hover:bg-amber-900 border-2 border-amber-500/70 rounded-2xl p-2.5 font-game text-xs text-amber-200"
                    >
                      Invocar Corvo #67
                    </button>

                    <button
                      onClick={() => {
                        onSpawnExuBoss();
                        onClose();
                      }}
                      className="bg-red-950/90 hover:bg-red-900 border-2 border-red-600/80 rounded-2xl p-2.5 font-game text-xs text-red-200"
                    >
                      Invocar Exu Bolinha
                    </button>

                    <button
                      onClick={onClearEnemies}
                      className="col-span-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 rounded-2xl p-2.5 font-game text-xs text-zinc-200 flex items-center justify-center gap-1.5"
                    >
                      <Trash2 className="w-4 h-4 text-rose-400" />
                      <span>Limpar Inimigos &amp; Chefões da Arena</span>
                    </button>
                  </div>

                  {/* Option 15: Admin Nick Whitelist Management */}
                  <div className="bg-zinc-950 border border-rose-500/40 rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-rose-300">
                      <span className="flex items-center gap-1.5">
                        <UserPlus className="w-4 h-4" />
                        <span>15. Lista de Admins (Desbloqueio Automático no Login)</span>
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={18}
                        value={newAdminNick}
                        onChange={(e) => setNewAdminNick(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAdminListAction('add', newAdminNick);
                        }}
                        placeholder="Adicionar nick de admin..."
                        className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs sm:text-sm text-white focus:outline-none focus:border-rose-400"
                      />
                      <button
                        onClick={() => handleAdminListAction('add', newAdminNick)}
                        className="bg-rose-500 hover:bg-rose-400 text-white font-game text-xs px-3 py-1.5 rounded-xl flex items-center gap-1 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Adicionar</span>
                      </button>
                    </div>
                    {adminListMsg && (
                      <div className="text-[11px] text-amber-300 font-semibold">{adminListMsg}</div>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {adminNicks.map((nick) => (
                        <div
                          key={nick}
                          className="bg-zinc-900 border border-rose-400/50 rounded-lg px-2.5 py-1 text-xs text-rose-200 flex items-center gap-1.5"
                        >
                          <span className="font-semibold">{nick}</span>
                          <button
                            onClick={() => handleAdminListAction('remove', nick)}
                            className="text-zinc-400 hover:text-red-400"
                            title={`Remover ${nick}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : !isMp ? (
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 text-center space-y-2">
                  <Users className="w-8 h-8 text-emerald-400 mx-auto" />
                  <div className="font-game text-base text-amber-300">
                    Exclusivo do Modo Multiplayer
                  </div>
                  <p className="text-xs text-zinc-400">
                    Entre em uma sala online pelo menu principal para liberar anúncios globais,
                    trégua de PvP, chuva de loot, eventos na sala e controle dos jogadores.
                  </p>
                </div>
              ) : (
                <>
                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                      <Megaphone className="w-4 h-4" />
                      <span>Anúncio Global na Tela da Sala</span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={90}
                        value={announceText}
                        onChange={(e) => setAnnounceText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') sendAnnounce();
                        }}
                        placeholder="Ex: Evento começando agora!"
                        className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs sm:text-sm text-white focus:outline-none focus:border-rose-400"
                      />
                      <button
                        onClick={sendAnnounce}
                        className="bg-rose-500 hover:bg-rose-400 text-white font-game text-xs px-3 py-1.5 rounded-xl shrink-0"
                      >
                        Enviar
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => onMpAction({ action: 'toggle_pvp' })}
                      className={`border-2 rounded-2xl p-2.5 font-game text-xs transition flex items-center justify-center gap-1.5 ${
                        hud.multiplayer.pvpEnabled
                          ? 'bg-red-950/75 border-red-400/80 text-red-200'
                          : 'bg-sky-950/85 border-sky-400 text-sky-200'
                      }`}
                    >
                      <Swords className="w-4 h-4" />
                      <span>{hud.multiplayer.pvpEnabled ? 'PvP: ATIVO' : 'TRÉGUA (Sem PvP)'}</span>
                    </button>
                    <button
                      onClick={() => onMpAction({ action: 'toggle_damage_mult' })}
                      className={`border-2 rounded-2xl p-2.5 font-game text-xs transition flex items-center justify-center gap-1.5 ${
                        hud.multiplayer.damageMult > 1
                          ? 'bg-amber-950 border-amber-400 text-amber-200'
                          : 'bg-zinc-800 border-zinc-600 text-zinc-200'
                      }`}
                    >
                      <Zap className="w-4 h-4" />
                      <span>Dano PvP: {hud.multiplayer.damageMult}x</span>
                    </button>
                    <button
                      onClick={() => onMpAction({ action: 'loot_rain' })}
                      className="bg-amber-950/75 hover:bg-amber-900 border-2 border-amber-500/70 rounded-2xl p-2.5 font-game text-xs text-amber-200 flex items-center justify-center gap-1.5"
                    >
                      <Gift className="w-4 h-4" />
                      <span>Chuva de Loot (+12)</span>
                    </button>
                    <button
                      onClick={() => onMpAction({ action: 'global_boost' })}
                      className="bg-emerald-950/80 hover:bg-emerald-900 border-2 border-emerald-500/70 rounded-2xl p-2.5 font-game text-xs text-emerald-200 flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Bênção (+15m Todos)</span>
                    </button>
                    <button
                      onClick={() => onMpAction({ action: 'gather_all' })}
                      className="bg-purple-950/80 hover:bg-purple-900 border-2 border-purple-500/70 rounded-2xl p-2.5 font-game text-xs text-purple-200 flex items-center justify-center gap-1.5"
                    >
                      <Users className="w-4 h-4" />
                      <span>Reunir Todos</span>
                    </button>
                    <button
                      onClick={() => onMpAction({ action: 'reset_room' })}
                      className="bg-rose-950/80 hover:bg-rose-900 border-2 border-rose-500/70 rounded-2xl p-2.5 font-game text-xs text-rose-200 flex items-center justify-center gap-1.5"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Reiniciar Arena</span>
                    </button>
                  </div>

                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-emerald-300">
                      <span>Jogadores na Sala ({hud.multiplayer.leaderboard.length})</span>
                      <span className="text-[10px] text-zinc-400">Ações ao vivo</span>
                    </div>
                    <div className="space-y-1.5">
                      {hud.multiplayer.leaderboard.map((p) => {
                        const isMe = p.id === hud.multiplayer.playerId;
                        return (
                          <div
                            key={p.id}
                            className="bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0 flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: p.colorCss }}
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-white truncate">
                                  {p.name}
                                  {isMe ? ' (você)' : ''}
                                </div>
                                <div className="text-[10px] font-num text-zinc-400">
                                  {p.meters.toFixed(1)}m · F{p.phase} · {p.kills}k
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() =>
                                  onMpAction({
                                    action: 'set_size',
                                    targetId: p.id,
                                    meters: Math.min(500000, p.meters + 20),
                                  })
                                }
                                className="bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 text-[10px] font-num font-bold px-2 py-1 rounded-lg"
                                title="Dar +20m"
                              >
                                +20m
                              </button>
                              <button
                                onClick={() => onMpAction({ action: 'heal', targetId: p.id })}
                                className="bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 text-[10px] font-bold px-2 py-1 rounded-lg"
                                title="Curar 100%"
                              >
                                Curar
                              </button>
                              <button
                                onClick={() => onMpAction({ action: 'smite_player', targetId: p.id })}
                                className="bg-red-500/20 hover:bg-red-500/35 border border-red-400/50 text-red-200 text-[10px] font-bold px-2 py-1 rounded-lg"
                                title="Fulminar com Raio"
                              >
                                Raio
                              </button>
                              {!isMe && (
                                <button
                                  onClick={() => onMpAction({ action: 'kick_player', targetId: p.id })}
                                  className="bg-rose-500/25 hover:bg-rose-500/45 border border-rose-400/60 text-rose-200 p-1 rounded-lg"
                                  title="Expulsar da Sala"
                                >
                                  <UserX className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

interface RankingModalProps {
  entries: RankEntry[];
  playerName: string;
  onSaveName: (name: string) => void;
  onClose: () => void;
}

export const RankingModal: React.FC<RankingModalProps> = ({
  entries,
  playerName,
  onSaveName,
  onClose,
}) => {
  const [tab, setTab] = useState<'alto' | 'jogado'>('alto');
  const [draftName, setDraftName] = useState(playerName);

  const fmtTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return h > 0 ? `${h}h ${m}min` : m > 0 ? `${m}min` : `${s}s`;
  };

  const rows =
    tab === 'alto'
      ? entries
          .filter((p) => p.bestMeters > 0)
          .sort((a, b) => b.bestMeters - a.bestMeters || b.bestKills - a.bestKills)
      : entries
          .filter((p) => p.games > 0)
          .sort((a, b) => b.games - a.games || b.seconds - a.seconds);

  return (
    <div className="fixed inset-0 bg-zinc-950/85 flex items-center justify-center p-4 z-50">
      <div className="max-w-md w-full max-h-[88vh] flex flex-col bg-zinc-900 border-2 border-amber-400/80 rounded-3xl p-5 text-white shadow-2xl">
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-amber-300" />
            <h2 className="font-game text-2xl text-amber-300 leading-none">Ranking</h2>
          </div>
          <button
            onClick={onClose}
            className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 rounded-xl px-3 py-1.5 text-sm font-medium flex items-center gap-1"
          >
            <X className="w-4 h-4" />
            <span>Fechar</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-3">
          <button
            onClick={() => setTab('alto')}
            className={`py-2 rounded-xl font-game text-sm ${
              tab === 'alto' ? 'bg-amber-400 text-zinc-950' : 'bg-zinc-800 text-zinc-300'
            }`}
          >
            Mais Alto
          </button>
          <button
            onClick={() => setTab('jogado')}
            className={`py-2 rounded-xl font-game text-sm ${
              tab === 'jogado' ? 'bg-amber-400 text-zinc-950' : 'bg-zinc-800 text-zinc-300'
            }`}
          >
            Mais Jogado
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 min-h-[140px]">
          {rows.length === 0 ? (
            <div className="text-center text-zinc-500 text-sm py-10">
              Ninguém no ranking ainda. Jogue uma partida!
            </div>
          ) : (
            rows.slice(0, 30).map((p, i) => {
              const isMe = p.name === playerName;
              return (
                <div
                  key={p.name}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl border ${
                    isMe
                      ? 'bg-amber-400/15 border-amber-400/70'
                      : 'bg-zinc-950 border-zinc-800'
                  }`}
                >
                  <div className="w-8 text-center font-num font-bold text-amber-300">
                    {i + 1}º
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-white truncate">
                      {p.name}
                      {isMe ? ' (você)' : ''}
                    </div>
                    <div className="text-[11px] text-zinc-400 font-num">
                      {tab === 'alto'
                        ? `${p.bestKills} eliminados`
                        : `${fmtTime(p.seconds)} jogados`}
                    </div>
                  </div>
                  <div className="font-num font-bold text-amber-300 text-base">
                    {tab === 'alto'
                      ? `${p.bestMeters.toFixed(1)}m`
                      : `${p.games} partida${p.games > 1 ? 's' : ''}`}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="mt-3 pt-3 border-t border-zinc-800 flex items-center gap-2">
          <input
            type="text"
            maxLength={18}
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            placeholder="Seu apelido"
            className="flex-1 bg-zinc-950 border border-zinc-600 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
          />
          <button
            onClick={() => onSaveName(draftName.trim().slice(0, 18) || 'Papa-Pau')}
            className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-game font-bold text-sm px-4 py-2 rounded-xl"
          >
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
};

interface SkinsModalProps {
  currentSkinId: SkinId;
  onSelectSkin: (skinId: SkinId) => void;
  onClose: () => void;
}

const SkinAvatarPreview: React.FC<{ skin: SkinDef }> = ({ skin }) => {
  const hasHat = skin.id === 'exu_bolinha' || skin.id === 'exu_caveira' || skin.id === 'ze_pilintra';
  const hasShades = skin.id === 'el_rubio' || skin.id === 'suit_black' || skin.id === 'suit_white';
  const hasSuit =
    hasHat || hasShades || skin.id === 'corvo_67';
  const isBlonde = skin.id === 'el_rubio';
  const isCrow = skin.id === 'corvo_67';
  const isPapa = skin.category === 'papa';

  return (
    <svg viewBox="0 0 64 64" className="w-14 h-14 shrink-0" aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="14" fill="#09090b" stroke="#27272a" strokeWidth="2" />
      {/* Torso / Suit */}
      <path
        d="M16 56 C16 42, 48 42, 48 56 Z"
        fill={hasSuit ? skin.secondaryCss : skin.primaryCss}
      />
      {hasSuit && (
        <>
          <polygon points="28,44 36,44 32,56" fill="#f8fafc" />
          <polygon points="30,45 34,45 32,55" fill={skin.accentCss} />
        </>
      )}
      {isBlonde && (
        <path d="M23 44 Q32 50 41 44" fill="none" stroke="#facc15" strokeWidth="2.5" />
      )}
      {/* Head */}
      <rect x="21" y="18" width="22" height="22" rx="6" fill={skin.primaryCss} />
      {/* Papa-Pau hair spikes */}
      {isPapa && (
        <g fill={skin.secondaryCss}>
          <polygon points="24,18 27,10 30,18" />
          <polygon points="30,18 32,8 34,18" />
          <polygon points="34,18 37,10 40,18" />
        </g>
      )}
      {/* El Rubio hair */}
      {isBlonde && (
        <rect x="20" y="14" width="24" height="7" rx="3" fill="#fde047" />
      )}
      {/* Fedora / Cartola / Panamá */}
      {hasHat && (
        <g>
          <rect x="13" y="17" width="38" height="4" rx="2" fill={skin.secondaryCss} stroke="#18181b" strokeWidth="0.8" />
          <rect x="20" y="8" width="24" height="10" rx="2" fill={skin.secondaryCss} stroke="#18181b" strokeWidth="0.8" />
          <rect x="20" y="14" width="24" height="3" fill={skin.accentCss} />
        </g>
      )}
      {/* Eyes or Shades */}
      {hasShades ? (
        <g>
          <rect x="22" y="25" width="9" height="6" rx="1.5" fill="#09090b" stroke={skin.accentCss} strokeWidth="0.9" />
          <rect x="33" y="25" width="9" height="6" rx="1.5" fill="#09090b" stroke={skin.accentCss} strokeWidth="0.9" />
          <line x1="31" y1="27" x2="33" y2="27" stroke="#facc15" strokeWidth="1.5" />
        </g>
      ) : (
        <g>
          <circle cx="27" cy="28" r="2.7" fill={skin.eyeCss} />
          <circle cx="37" cy="28" r="2.7" fill={skin.eyeCss} />
        </g>
      )}
      {/* Crow Beak */}
      {isCrow && (
        <polygon points="29,31 35,31 32,37" fill="#facc15" />
      )}
    </svg>
  );
};

export const SkinsModal: React.FC<SkinsModalProps> = ({
  currentSkinId,
  onSelectSkin,
  onClose,
}) => {
  const [filter, setFilter] = useState<'all' | 'papa' | 'chefes' | 'terno'>('all');

  const items =
    filter === 'all' ? SKIN_CATALOG : SKIN_CATALOG.filter((s) => s.category === filter);

  return (
    <div className="fixed inset-0 bg-zinc-950/85 flex items-center justify-center p-4 z-50">
      <div className="max-w-2xl w-full max-h-[90vh] flex flex-col bg-zinc-900 border-2 border-amber-400/80 rounded-3xl p-5 sm:p-6 text-white shadow-2xl">
        <div className="flex justify-between items-center mb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <Palette className="w-6 h-6 text-amber-300" />
            <div>
              <h2 className="font-game text-xl sm:text-2xl text-amber-300 leading-none">
                Menu de Skins 3D
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Escolha o visual do seu personagem (visível no Solo e Multiplayer)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 rounded-xl px-3 py-1.5 text-sm font-medium flex items-center gap-1"
          >
            <X className="w-4 h-4" />
            <span>Fechar</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3 shrink-0">
          {[
            { id: 'all' as const, label: `Todas (${SKIN_CATALOG.length})` },
            { id: 'papa' as const, label: 'Paletas Papa-Pau' },
            { id: 'terno' as const, label: 'Terno & Exus' },
            { id: 'chefes' as const, label: 'El Rubio & Chefes' },
          ].map((tabItem) => (
            <button
              key={tabItem.id}
              onClick={() => setFilter(tabItem.id)}
              className={`py-2 px-2 rounded-xl font-game text-xs transition ${
                filter === tabItem.id
                  ? 'bg-amber-400 text-zinc-950 font-bold'
                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              {tabItem.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {items.map((skin) => {
            const equipped = skin.id === currentSkinId;
            return (
              <button
                key={skin.id}
                onClick={() => onSelectSkin(skin.id)}
                className={`text-left rounded-2xl border-2 p-3 flex items-center gap-3 transition cursor-pointer ${
                  equipped
                    ? 'bg-amber-950/50 border-amber-400 shadow-lg'
                    : 'bg-zinc-950 border-zinc-800 hover:border-zinc-500'
                }`}
              >
                <SkinAvatarPreview skin={skin} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-game text-sm sm:text-base text-white truncate">
                      {skin.name}
                    </span>
                    {equipped && (
                      <span className="bg-emerald-500 text-zinc-950 text-[10px] font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 shrink-0">
                        <Check className="w-3 h-3" />
                        <span>EQUIPADA</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2">{skin.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
