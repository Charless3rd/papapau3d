import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Backpack,
  Bomb,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Crown,
  Droplets,
  EyeOff,
  Feather,
  Flame,
  Gauge,
  Gift,
  Globe,
  HeartPulse,
  Lock,
  Magnet,
  Megaphone,
  MessageSquareOff,
  Palette,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Shield,
  ShieldCheck,
  ShieldOff,
  Shuffle,
  Skull,
  Snowflake,
  Sparkles,
  Swords,
  Target,
  Timer,
  Trash2,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
  UserX,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  AdminMpAction,
  GamePhase,
  HudSnapshot,
  ITEM_CATALOG,
  PHASE_META,
  PublicRoomInfo,
  RankEntry,
  SKIN_CATALOG,
  SkinCategory,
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
  onToggleOneHitKill: () => void;
  onToggleAutoAim: () => void;
  onToggleVampireMode: () => void;
  onToggleSoloLowGravity: () => void;
  onToggleGiantBite: () => void;
  onSoloTimeSlow: () => void;
  onSoloInvisibility: () => void;
  onToggleUnlimitedDash: () => void;
  onToggleWeaponsPhase1: () => void;
  onSpawnPreyHorde: () => void;
  onNukeArena: () => void;
  onRainRelics: () => void;
  onEarthquake: () => void;
  onMaxFuryInstant: () => void;
  onCompletePhaseObjective: () => void;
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
  onToggleOneHitKill,
  onToggleAutoAim,
  onToggleVampireMode,
  onToggleSoloLowGravity,
  onToggleGiantBite,
  onSoloTimeSlow,
  onSoloInvisibility,
  onToggleUnlimitedDash,
  onToggleWeaponsPhase1,
  onSpawnPreyHorde,
  onNukeArena,
  onRainRelics,
  onEarthquake,
  onMaxFuryInstant,
  onCompletePhaseObjective,
  onMpAction,
}) => {
  const isMp = hud.multiplayer.mode === 'multiplayer';
  const isAdminReady = unlocked || hud.adminUnlocked;
  const [pwd, setPwd] = useState('');
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimBusy, setClaimBusy] = useState(false);

  const [sizeInput, setSizeInput] = useState(hud.meters.toFixed(1));
  const [selectedPhase, setSelectedPhase] = useState<GamePhase>(hud.phase);
  const [tab, setTab] = useState<'self' | 'multiplayer' | 'global'>(isMp ? 'multiplayer' : 'self');
  const [announceText, setAnnounceText] = useState('');

  const [globalTitle, setGlobalTitle] = useState('ANÚNCIO GLOBAL');
  const [globalText, setGlobalText] = useState('');
  const [globalBusy, setGlobalBusy] = useState(false);
  const [globalFeedback, setGlobalFeedback] = useState<{ ok: boolean; text: string } | null>(null);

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

  const sendGlobalAnnouncement = async () => {
    const clean = globalText.trim();
    if (!clean || globalBusy) return;
    const title = globalTitle.trim() || 'ANÚNCIO GLOBAL';
    setGlobalBusy(true);
    setGlobalFeedback(null);
    try {
      const res = await fetch(`${serverBase}/api/admin/global-announce`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ title, text: clean }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGlobalFeedback({
          ok: false,
          text: data.error || 'Falha ao enviar anúncio global.',
        });
        return;
      }
      setGlobalText('');
      setGlobalFeedback({
        ok: true,
        text: `Enviado para ${data.delivered ?? 0} jogador(es) em ${data.roomsCount ?? 0} sala(s) ativa(s)!`,
      });
    } catch {
      setGlobalFeedback({
        ok: false,
        text: 'Erro de conexão com o servidor.',
      });
    } finally {
      setGlobalBusy(false);
    }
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
            <div className="grid grid-cols-3 gap-1.5 mb-3 shrink-0">
              <button
                onClick={() => setTab('self')}
                className={`py-2 px-1.5 rounded-xl font-game text-[11px] sm:text-xs flex items-center justify-center gap-1 transition ${
                  tab === 'self'
                    ? 'bg-rose-500 text-white shadow'
                    : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                }`}
              >
                <Crown className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Poderes</span>
              </button>
              <button
                onClick={() => setTab('multiplayer')}
                className={`py-2 px-1.5 rounded-xl font-game text-[11px] sm:text-xs flex items-center justify-center gap-1 transition ${
                  tab === 'multiplayer'
                    ? 'bg-emerald-500 text-zinc-950 font-bold shadow'
                    : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Sala ({isMp ? hud.multiplayer.playersOnline : 'Solo'})</span>
              </button>
              <button
                onClick={() => setTab('global')}
                className={`py-2 px-1.5 rounded-xl font-game text-[11px] sm:text-xs flex items-center justify-center gap-1 transition ${
                  tab === 'global'
                    ? 'bg-amber-400 text-zinc-950 font-bold shadow'
                    : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                }`}
              >
                <Radio className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Global</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 space-y-3">
              {tab === 'global' ? (
                <div className="space-y-3">
                  <div className="bg-zinc-950 border border-amber-400/50 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center gap-2 text-amber-300">
                      <Radio className="w-5 h-5 shrink-0" />
                      <div>
                        <div className="font-game text-base leading-none">
                          Anúncio Global em Todas as Salas
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-1">
                          Aparece imediatamente na tela e no chat de todos os jogadores conectados em qualquer sala (pública ou privada).
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                        Título do Banner
                      </label>
                      <input
                        type="text"
                        maxLength={36}
                        value={globalTitle}
                        onChange={(e) => setGlobalTitle(e.target.value)}
                        placeholder="ANÚNCIO GLOBAL"
                        className="w-full bg-zinc-900 border border-zinc-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs sm:text-sm text-amber-300 font-game outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                        Mensagem Global ({globalText.length}/140)
                      </label>
                      <textarea
                        rows={3}
                        maxLength={140}
                        value={globalText}
                        onChange={(e) => setGlobalText(e.target.value)}
                        placeholder="Ex: Evento especial começando agora na sala ARENA1!"
                        className="w-full bg-zinc-900 border border-zinc-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs sm:text-sm text-white outline-none resize-none"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'Evento especial começando agora!',
                        'Torneio na Arena! Entrem na sala pública!',
                        'Chuva de loot e bênçãos liberadas!',
                        'Manutenção rápida em 5 minutos.',
                      ].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setGlobalText(preset)}
                          className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1 text-[11px] text-zinc-300 cursor-pointer transition"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>

                    {globalFeedback && (
                      <div
                        className={`rounded-xl px-3 py-2 text-xs font-semibold border ${
                          globalFeedback.ok
                            ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
                            : 'bg-red-950/70 border-red-500/60 text-red-200'
                        }`}
                      >
                        {globalFeedback.text}
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={globalBusy || !globalText.trim()}
                      onClick={sendGlobalAnnouncement}
                      className="w-full bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-zinc-950 font-game font-bold text-sm py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition"
                    >
                      <Send className="w-4 h-4" />
                      <span>{globalBusy ? 'Disparando...' : 'Enviar para Todas as Salas'}</span>
                    </button>
                  </div>
                </div>
              ) : tab === 'self' ? (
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

                  {/* Option 2: Jump to Any Phase 1-20 (Solo Only) */}
                  {!isMp ? (
                    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3.5 space-y-2">
                      <label className="block text-xs font-semibold text-emerald-300">
                        2. Saltar Direto para Qualquer Fase (1 a 20 · Modo Solo)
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
                  ) : (
                    <div className="bg-zinc-950 border border-emerald-500/35 rounded-2xl p-3 text-xs text-emerald-300 font-semibold">
                      Modo Multiplayer usa Arena Aberta Única (sem sistema de fases). Use a aba Multiplayer para controlar a sala.
                    </div>
                  )}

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

                  {/* 15 Novas Funções Exclusivas do Modo Solo */}
                  <div className="bg-zinc-950 border border-amber-500/40 rounded-2xl p-3.5 space-y-2.5">
                    <div className="text-xs font-semibold text-amber-300 flex items-center justify-between">
                      <span>15 Novas Funções — Modo Solo</span>
                      {isMp && <span className="text-[10px] text-zinc-500">Disponível no Solo</span>}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        disabled={isMp}
                        onClick={onToggleOneHitKill}
                        className={`border-2 rounded-2xl p-2 font-game text-[11px] transition flex items-center justify-center gap-1.5 disabled:opacity-40 ${
                          hud.oneHitKill
                            ? 'bg-red-950 border-red-400 text-red-200'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-200'
                        }`}
                      >
                        <Skull className="w-3.5 h-3.5" />
                        <span>1. Hit-Kill 999K: {hud.oneHitKill ? 'ON' : 'OFF'}</span>
                      </button>

                      <button
                        disabled={isMp}
                        onClick={onToggleAutoAim}
                        className={`border-2 rounded-2xl p-2 font-game text-[11px] transition flex items-center justify-center gap-1.5 disabled:opacity-40 ${
                          hud.autoAim
                            ? 'bg-cyan-950 border-cyan-400 text-cyan-200'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-200'
                        }`}
                      >
                        <Target className="w-3.5 h-3.5" />
                        <span>2. Mira Automática: {hud.autoAim ? 'ON' : 'OFF'}</span>
                      </button>

                      <button
                        disabled={isMp}
                        onClick={onToggleVampireMode}
                        className={`border-2 rounded-2xl p-2 font-game text-[11px] transition flex items-center justify-center gap-1.5 disabled:opacity-40 ${
                          hud.vampireMode
                            ? 'bg-rose-950 border-rose-400 text-rose-200'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-200'
                        }`}
                      >
                        <Droplets className="w-3.5 h-3.5" />
                        <span>3. Modo Vampiro: {hud.vampireMode ? 'ON' : 'OFF'}</span>
                      </button>

                      <button
                        disabled={isMp}
                        onClick={onToggleSoloLowGravity}
                        className={`border-2 rounded-2xl p-2 font-game text-[11px] transition flex items-center justify-center gap-1.5 disabled:opacity-40 ${
                          hud.lowGravity
                            ? 'bg-indigo-950 border-indigo-400 text-indigo-200'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-200'
                        }`}
                      >
                        <Feather className="w-3.5 h-3.5" />
                        <span>4. Gravidade Lunar: {hud.lowGravity ? 'ON' : 'OFF'}</span>
                      </button>

                      <button
                        disabled={isMp}
                        onClick={onToggleGiantBite}
                        className={`border-2 rounded-2xl p-2 font-game text-[11px] transition flex items-center justify-center gap-1.5 disabled:opacity-40 ${
                          hud.giantBite
                            ? 'bg-lime-950 border-lime-400 text-lime-200'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-200'
                        }`}
                      >
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span>5. Mordida 3x: {hud.giantBite ? 'ON' : 'OFF'}</span>
                      </button>

                      <button
                        disabled={isMp}
                        onClick={onSoloTimeSlow}
                        className="bg-cyan-950/75 hover:bg-cyan-900 border-2 border-cyan-500/70 rounded-2xl p-2 font-game text-[11px] text-cyan-200 flex items-center justify-center gap-1.5 disabled:opacity-40"
                      >
                        <Timer className="w-3.5 h-3.5" />
                        <span>
                          6. Câmera Lenta {hud.timeSlowLeft > 0 ? `(${hud.timeSlowLeft.toFixed(0)}s)` : '15s'}
                        </span>
                      </button>

                      <button
                        disabled={isMp}
                        onClick={onSoloInvisibility}
                        className="bg-purple-950/75 hover:bg-purple-900 border-2 border-purple-500/70 rounded-2xl p-2 font-game text-[11px] text-purple-200 flex items-center justify-center gap-1.5 disabled:opacity-40"
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>
                          7. Invisível {hud.invisibleLeft > 0 ? `(${hud.invisibleLeft.toFixed(0)}s)` : '15s'}
                        </span>
                      </button>

                      <button
                        disabled={isMp}
                        onClick={onToggleUnlimitedDash}
                        className={`border-2 rounded-2xl p-2 font-game text-[11px] transition flex items-center justify-center gap-1.5 disabled:opacity-40 ${
                          hud.unlimitedDash
                            ? 'bg-amber-950 border-amber-400 text-amber-200'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-200'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>8. Tiro/Bote Turbo: {hud.unlimitedDash ? 'ON' : 'OFF'}</span>
                      </button>

                      <button
                        disabled={isMp}
                        onClick={onToggleWeaponsPhase1}
                        className={`border-2 rounded-2xl p-2 font-game text-[11px] transition flex items-center justify-center gap-1.5 disabled:opacity-40 ${
                          hud.weaponsPhase1
                            ? 'bg-sky-950 border-sky-400 text-sky-200'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-200'
                        }`}
                      >
                        <Crosshair className="w-3.5 h-3.5" />
                        <span>9. 59 Armas Fase 1: {hud.weaponsPhase1 ? 'ON' : 'OFF'}</span>
                      </button>

                      <button
                        disabled={isMp}
                        onClick={onSpawnPreyHorde}
                        className="bg-emerald-950/75 hover:bg-emerald-900 border-2 border-emerald-500/70 rounded-2xl p-2 font-game text-[11px] text-emerald-200 flex items-center justify-center gap-1.5 disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>10. Horda +30 Presas</span>
                      </button>

                      <button
                        disabled={isMp}
                        onClick={() => {
                          onNukeArena();
                          onClose();
                        }}
                        className="bg-red-950/85 hover:bg-red-900 border-2 border-red-500/80 rounded-2xl p-2 font-game text-[11px] text-red-200 flex items-center justify-center gap-1.5 disabled:opacity-40"
                      >
                        <Bomb className="w-3.5 h-3.5" />
                        <span>11. Bomba Nuclear</span>
                      </button>

                      <button
                        disabled={isMp}
                        onClick={() => {
                          onRainRelics();
                          onClose();
                        }}
                        className="bg-amber-950/75 hover:bg-amber-900 border-2 border-amber-500/70 rounded-2xl p-2 font-game text-[11px] text-amber-200 flex items-center justify-center gap-1.5 disabled:opacity-40"
                      >
                        <Gift className="w-3.5 h-3.5" />
                        <span>12. Chuva Relíquias (12)</span>
                      </button>

                      <button
                        disabled={isMp}
                        onClick={() => {
                          onEarthquake();
                          onClose();
                        }}
                        className="bg-orange-950/75 hover:bg-orange-900 border-2 border-orange-500/70 rounded-2xl p-2 font-game text-[11px] text-orange-200 flex items-center justify-center gap-1.5 disabled:opacity-40"
                      >
                        <Flame className="w-3.5 h-3.5" />
                        <span>13. Terremoto Global</span>
                      </button>

                      <button
                        disabled={isMp}
                        onClick={onMaxFuryInstant}
                        className="bg-rose-950/75 hover:bg-rose-900 border-2 border-rose-500/70 rounded-2xl p-2 font-game text-[11px] text-rose-200 flex items-center justify-center gap-1.5 disabled:opacity-40"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>14. Fúria Máxima 10x</span>
                      </button>

                      <button
                        disabled={isMp}
                        onClick={() => {
                          onCompletePhaseObjective();
                          onClose();
                        }}
                        className="col-span-2 bg-emerald-600/30 hover:bg-emerald-600/45 border-2 border-emerald-400 rounded-2xl p-2 font-game text-xs text-emerald-200 flex items-center justify-center gap-1.5 disabled:opacity-40"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>15. Concluir Objetivo da Fase Atual</span>
                      </button>
                    </div>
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
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                        <Megaphone className="w-4 h-4" />
                        <span>Aviso nesta Sala ({hud.multiplayer.roomCode})</span>
                      </div>
                      <button
                        onClick={() =>
                          onMpAction({
                            action: 'set_visibility',
                            visibility:
                              hud.multiplayer.visibility === 'public' ? 'private' : 'public',
                          })
                        }
                        className={`border rounded-lg px-2.5 py-1 text-[11px] font-game flex items-center gap-1 cursor-pointer transition ${
                          hud.multiplayer.visibility === 'public'
                            ? 'bg-emerald-950/80 border-emerald-400/70 text-emerald-200'
                            : 'bg-amber-950/80 border-amber-400/70 text-amber-200'
                        }`}
                        title="Alternar visibilidade da sala na lista pública"
                      >
                        {hud.multiplayer.visibility === 'public' ? (
                          <>
                            <Globe className="w-3.5 h-3.5" />
                            <span>Sala Pública</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>Sala Privada</span>
                          </>
                        )}
                      </button>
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

                  {/* 15 Novas Funções Exclusivas do Modo Multiplayer */}
                  <div className="bg-zinc-950 border border-emerald-500/40 rounded-2xl p-3 space-y-2">
                    <div className="text-xs font-semibold text-emerald-300">
                      15 Novas Funções — Arena Multiplayer
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={() => onMpAction({ action: 'mp_heal_all' })}
                        className="bg-emerald-950/75 hover:bg-emerald-900 border border-emerald-500/70 rounded-xl p-2 font-game text-[11px] text-emerald-200 flex items-center justify-center gap-1"
                      >
                        <HeartPulse className="w-3.5 h-3.5" />
                        <span>1. Curar Todos</span>
                      </button>
                      <button
                        onClick={() => onMpAction({ action: 'mp_smite_all' })}
                        className="bg-red-950/75 hover:bg-red-900 border border-red-500/70 rounded-xl p-2 font-game text-[11px] text-red-200 flex items-center justify-center gap-1"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>2. Raio em Todos</span>
                      </button>
                      <button
                        onClick={() => onMpAction({ action: 'mp_freeze_all' })}
                        className="bg-cyan-950/75 hover:bg-cyan-900 border border-cyan-500/70 rounded-xl p-2 font-game text-[11px] text-cyan-200 flex items-center justify-center gap-1"
                      >
                        <Snowflake className="w-3.5 h-3.5" />
                        <span>3. Congelar Sala 6s</span>
                      </button>
                      <button
                        onClick={() => onMpAction({ action: 'mp_speed_arena' })}
                        className={`border rounded-xl p-2 font-game text-[11px] flex items-center justify-center gap-1 ${
                          hud.multiplayer.speedArena
                            ? 'bg-amber-950 border-amber-400 text-amber-200'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-200'
                        }`}
                      >
                        <Gauge className="w-3.5 h-3.5" />
                        <span>4. Turbo 2x: {hud.multiplayer.speedArena ? 'ON' : 'OFF'}</span>
                      </button>
                      <button
                        onClick={() => onMpAction({ action: 'mp_low_gravity' })}
                        className={`border rounded-xl p-2 font-game text-[11px] flex items-center justify-center gap-1 ${
                          hud.multiplayer.lowGravity
                            ? 'bg-indigo-950 border-indigo-400 text-indigo-200'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-200'
                        }`}
                      >
                        <Feather className="w-3.5 h-3.5" />
                        <span>5. Baixa Grav.: {hud.multiplayer.lowGravity ? 'ON' : 'OFF'}</span>
                      </button>
                      <button
                        onClick={() => onMpAction({ action: 'mp_vampire_pvp' })}
                        className={`border rounded-xl p-2 font-game text-[11px] flex items-center justify-center gap-1 ${
                          hud.multiplayer.vampirePvp
                            ? 'bg-rose-950 border-rose-400 text-rose-200'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-200'
                        }`}
                      >
                        <Droplets className="w-3.5 h-3.5" />
                        <span>6. Vampiro PvP: {hud.multiplayer.vampirePvp ? 'ON' : 'OFF'}</span>
                      </button>
                      <button
                        onClick={() => onMpAction({ action: 'mp_giant_all' })}
                        className="bg-lime-950/75 hover:bg-lime-900 border border-lime-500/70 rounded-xl p-2 font-game text-[11px] text-lime-200 flex items-center justify-center gap-1"
                      >
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span>7. Gigantes (+25m)</span>
                      </button>
                      <button
                        onClick={() => onMpAction({ action: 'mp_shrink_all' })}
                        className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 rounded-xl p-2 font-game text-[11px] text-zinc-200 flex items-center justify-center gap-1"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>8. Encolher Todos (1m)</span>
                      </button>
                      <button
                        onClick={() => onMpAction({ action: 'mp_scramble_positions' })}
                        className="bg-purple-950/75 hover:bg-purple-900 border border-purple-500/70 rounded-xl p-2 font-game text-[11px] text-purple-200 flex items-center justify-center gap-1"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        <span>9. Embaralhar Posições</span>
                      </button>
                      <button
                        onClick={() => onMpAction({ action: 'mp_shield_all' })}
                        className="bg-sky-950/75 hover:bg-sky-900 border border-sky-500/70 rounded-xl p-2 font-game text-[11px] text-sky-200 flex items-center justify-center gap-1"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>10. Escudo Global</span>
                      </button>
                      <button
                        onClick={() => onMpAction({ action: 'mp_strip_shields' })}
                        className="bg-orange-950/75 hover:bg-orange-900 border border-orange-500/70 rounded-xl p-2 font-game text-[11px] text-orange-200 flex items-center justify-center gap-1"
                      >
                        <ShieldOff className="w-3.5 h-3.5" />
                        <span>11. Quebrar Escudos</span>
                      </button>
                      <button
                        onClick={() => onMpAction({ action: 'mp_meteor_storm' })}
                        className="bg-amber-950/75 hover:bg-amber-900 border border-amber-500/70 rounded-xl p-2 font-game text-[11px] text-amber-200 flex items-center justify-center gap-1"
                      >
                        <Flame className="w-3.5 h-3.5" />
                        <span>12. Meteoros na Sala</span>
                      </button>
                      <button
                        onClick={() => onMpAction({ action: 'mp_random_weapons' })}
                        className="bg-fuchsia-950/75 hover:bg-fuchsia-900 border border-fuchsia-500/70 rounded-xl p-2 font-game text-[11px] text-fuchsia-200 flex items-center justify-center gap-1"
                      >
                        <Crosshair className="w-3.5 h-3.5" />
                        <span>13. Armas Aleatórias</span>
                      </button>
                      <button
                        onClick={() => onMpAction({ action: 'mp_clear_chat' })}
                        className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 rounded-xl p-2 font-game text-[11px] text-zinc-200 flex items-center justify-center gap-1"
                      >
                        <MessageSquareOff className="w-3.5 h-3.5" />
                        <span>14. Limpar Chat</span>
                      </button>
                      <button
                        onClick={() => onMpAction({ action: 'mp_toggle_mute' })}
                        className={`col-span-2 border rounded-xl p-2 font-game text-[11px] flex items-center justify-center gap-1.5 ${
                          hud.multiplayer.chatMutedAll
                            ? 'bg-red-950 border-red-400 text-red-200'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-200'
                        }`}
                      >
                        {hud.multiplayer.chatMutedAll ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                        <span>15. Silenciar Chat da Sala: {hud.multiplayer.chatMutedAll ? 'ATIVADO' : 'LIVRE'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-emerald-300">
                      <span>Jogadores na Sala ({hud.multiplayer.leaderboard.length})</span>
                      <span className="text-[10px] text-zinc-400">Arena Aberta Única</span>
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
                                  {p.meters.toFixed(1)}m · {p.kills}k
                                  {p.chatMuted ? ' · Mudo' : ''}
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
                                <>
                                  <button
                                    onClick={() => onMpAction({ action: 'mp_toggle_mute', targetId: p.id })}
                                    className={`border text-[10px] font-bold px-1.5 py-1 rounded-lg ${
                                      p.chatMuted
                                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                        : 'bg-zinc-800 border-zinc-600 text-zinc-300'
                                    }`}
                                    title={p.chatMuted ? 'Desmutar no Chat' : 'Mutar no Chat'}
                                  >
                                    {p.chatMuted ? 'Falar' : 'Mutar'}
                                  </button>
                                  <button
                                    onClick={() => onMpAction({ action: 'kick_player', targetId: p.id })}
                                    className="bg-rose-500/25 hover:bg-rose-500/45 border border-rose-400/60 text-rose-200 px-2 py-1 rounded-lg flex items-center gap-1 text-[10px] font-bold cursor-pointer"
                                    title="Expulsar da Sala"
                                  >
                                    <UserX className="w-3.5 h-3.5" />
                                    <span>Expulsar</span>
                                  </button>
                                </>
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
  currentNick: string | null;
  isAdmin: boolean;
  loading?: boolean;
  onRefresh: () => void;
  onClose: () => void;
}

function formatRankMeters(m: number): string {
  if (m >= 1000) return `${Math.round(m).toLocaleString('pt-BR')}m`;
  return `${m.toFixed(1)}m`;
}

export const RankingModal: React.FC<RankingModalProps> = ({
  entries,
  currentNick,
  isAdmin,
  loading = false,
  onRefresh,
  onClose,
}) => {
  const [tab, setTab] = useState<'alto' | 'jogado'>('alto');

  const fmtTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return h > 0 ? `${h}h ${m}min` : m > 0 ? `${m}min` : `${s}s`;
  };

  const rows =
    tab === 'alto'
      ? [...entries]
          .filter((p) => p.bestMeters > 0)
          .sort((a, b) => b.bestMeters - a.bestMeters || b.bestKills - a.bestKills)
      : [...entries]
          .filter((p) => p.games > 0 || p.seconds > 0)
          .sort((a, b) => b.games - a.games || b.seconds - a.seconds);

  return (
    <div className="fixed inset-0 bg-zinc-950/85 flex items-center justify-center p-4 z-50">
      <div className="max-w-md w-full max-h-[88vh] flex flex-col bg-zinc-900 border-2 border-amber-400/80 rounded-3xl p-5 text-white shadow-2xl">
        <div className="flex justify-between items-center mb-3 gap-2">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-amber-300" />
            <div>
              <h2 className="font-game text-xl sm:text-2xl text-amber-300 leading-none">
                Ranking Automático
              </h2>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Apenas jogadores normais contam
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={onRefresh}
              disabled={loading}
              className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 border border-zinc-600 rounded-xl p-2 text-amber-300 transition"
              title="Atualizar Ranking"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 rounded-xl px-3 py-1.5 text-sm font-medium flex items-center gap-1"
            >
              <X className="w-4 h-4" />
              <span>Fechar</span>
            </button>
          </div>
        </div>

        {isAdmin && (
          <div className="mb-3 bg-rose-950/50 border border-rose-500/60 rounded-2xl px-3 py-2 text-xs text-rose-200 flex items-center gap-2">
            <Crown className="w-4 h-4 text-rose-400 shrink-0" />
            <span>
              Conta Admin: suas partidas não são registradas e admins nunca aparecem no ranking.
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 mb-3">
          <button
            onClick={() => setTab('alto')}
            className={`py-2 rounded-xl font-game text-sm ${
              tab === 'alto' ? 'bg-amber-400 text-zinc-950 font-bold' : 'bg-zinc-800 text-zinc-300'
            }`}
          >
            Mais Alto
          </button>
          <button
            onClick={() => setTab('jogado')}
            className={`py-2 rounded-xl font-game text-sm ${
              tab === 'jogado' ? 'bg-amber-400 text-zinc-950 font-bold' : 'bg-zinc-800 text-zinc-300'
            }`}
          >
            Mais Jogado
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 min-h-[160px]">
          {loading && rows.length === 0 ? (
            <div className="text-center text-zinc-400 text-sm py-10">
              Carregando ranking...
            </div>
          ) : rows.length === 0 ? (
            <div className="text-center text-zinc-500 text-sm py-10">
              Nenhum jogador normal no ranking ainda. Jogue uma partida sem usar admin!
            </div>
          ) : (
            rows.slice(0, 50).map((p, i) => {
              const isMe =
                !isAdmin &&
                Boolean(currentNick) &&
                p.name.toLowerCase() === currentNick!.toLowerCase();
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
                      ? formatRankMeters(p.bestMeters)
                      : `${p.games} partida${p.games !== 1 ? 's' : ''}`}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="mt-3 pt-2.5 border-t border-zinc-800 text-[11px] text-zinc-400 text-center">
          Pontuações salvas automaticamente pela sua conta ao jogar.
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
  const arch = skin.archetype;
  const isSuited =
    arch === 'suit' ||
    arch === 'fedora' ||
    arch === 'cape_skull' ||
    arch === 'blonde_boss' ||
    arch === 'crow' ||
    arch === 'general' ||
    arch === 'zeus';

  const hatStyle =
    skin.hatStyle ??
    (arch === 'fedora' || arch === 'cape_skull'
      ? 'fedora'
      : arch === 'general'
        ? 'cap'
        : 'none');
  const eyewear =
    skin.eyewear ??
    (arch === 'suit' || arch === 'blonde_boss' || arch === 'general' ? 'shades' : 'none');
  const backAcc = skin.backAccessory ?? (arch === 'cape_skull' ? 'cape' : arch === 'angel' ? 'wings' : 'none');
  const headgearExtra =
    skin.headgearExtra ??
    (arch === 'horned'
      ? 'horns'
      : arch === 'king' || arch === 'zeus'
        ? 'crown'
        : arch === 'angel'
          ? 'halo'
          : 'none');
  const facialHair = skin.facialHair ?? (arch === 'zeus' ? 'full_beard' : 'none');
  const pattern = skin.pattern ?? 'solid';

  return (
    <svg viewBox="0 0 64 64" className="w-14 h-14 shrink-0" aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="14" fill="#09090b" stroke="#27272a" strokeWidth="2" />

      {/* Back accessories behind torso/head */}
      {backAcc === 'wings' && (
        <g fill={skin.accentCss} opacity="0.85">
          <path d="M18 46 Q6 32 10 20 Q20 26 22 42 Z" />
          <path d="M46 46 Q58 32 54 20 Q44 26 42 42 Z" />
        </g>
      )}
      {backAcc === 'cape' && (
        <path d="M13 58 L20 39 H44 L51 58 Z" fill={skin.accentCss} opacity="0.88" />
      )}
      {backAcc === 'jetpack' && (
        <g fill={skin.accentCss}>
          <rect x="13" y="38" width="5" height="14" rx="2" />
          <rect x="46" y="38" width="5" height="14" rx="2" />
        </g>
      )}
      {backAcc === 'spikes_back' && (
        <g fill={skin.accentCss}>
          <polygon points="15,48 9,41 18,42" />
          <polygon points="49,48 55,41 46,42" />
        </g>
      )}

      {/* Halo / Laurel / Antenna above head */}
      {headgearExtra === 'halo' && (
        <ellipse
          cx="32"
          cy="10"
          rx="11"
          ry="3"
          fill="none"
          stroke={skin.accentCss}
          strokeWidth="2.2"
        />
      )}
      {headgearExtra === 'antenna' && (
        <g>
          <line x1="32" y1="18" x2="32" y2="8" stroke={skin.accentCss} strokeWidth="2" />
          <circle cx="32" cy="7.5" r="2.6" fill={skin.accentCss} />
        </g>
      )}
      {headgearExtra === 'laurel' && (
        <path
          d="M19 23 Q17 13 28 13 M45 23 Q47 13 36 13"
          fill="none"
          stroke={skin.accentCss}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}

      {/* Torso / Suit */}
      <path
        d="M16 56 C16 42, 48 42, 48 56 Z"
        fill={isSuited ? skin.secondaryCss : skin.primaryCss}
      />
      {pattern === 'striped' && (
        <g stroke={skin.accentCss} strokeWidth="1.4" opacity="0.7">
          <line x1="22" y1="45" x2="22" y2="56" />
          <line x1="27" y1="44" x2="27" y2="56" />
          <line x1="37" y1="44" x2="37" y2="56" />
          <line x1="42" y1="45" x2="42" y2="56" />
        </g>
      )}
      {pattern === 'camo' && (
        <g fill={skin.accentCss} opacity="0.55">
          <circle cx="22" cy="50" r="2.8" />
          <circle cx="39" cy="49" r="3" />
          <circle cx="31" cy="53" r="2.4" />
        </g>
      )}
      {pattern === 'neon_trim' && (
        <path d="M18 55 C19 44, 45 44, 46 55" fill="none" stroke={skin.accentCss} strokeWidth="1.8" />
      )}
      {isSuited ? (
        <>
          <polygon points="28,44 36,44 32,56" fill={skin.shirtCss || '#f8fafc'} />
          <polygon points="30,45 34,45 32,55" fill={skin.accentCss} />
        </>
      ) : (
        <path d="M24 47 H40 M26 51 H38" stroke={skin.accentCss} strokeWidth="2" strokeLinecap="round" />
      )}
      {backAcc === 'scarf' && (
        <rect x="21" y="40" width="22" height="4.5" rx="2" fill={skin.accentCss} />
      )}
      {arch === 'blonde_boss' && (
        <path d="M23 44 Q32 50 41 44" fill="none" stroke="#facc15" strokeWidth="2.5" />
      )}

      {/* Head */}
      <rect x="21" y="18" width="22" height="22" rx="6" fill={skin.primaryCss} />

      {/* Monster / Cyber Hair Spikes */}
      {(arch === 'monster' || arch === 'cyber') && hatStyle === 'none' && (
        <g fill={arch === 'cyber' ? skin.accentCss : skin.secondaryCss}>
          <polygon points="24,18 27,10 30,18" />
          <polygon points="30,18 32,8 34,18" />
          <polygon points="34,18 37,10 40,18" />
        </g>
      )}
      {headgearExtra === 'horns' && (
        <g fill={skin.accentCss}>
          <polygon points="21,21 14,9 26,18" />
          <polygon points="43,21 50,9 38,18" />
        </g>
      )}
      {headgearExtra === 'crown' && (
        <polygon
          points="21,19 23,11 28,16 32,9 36,16 41,11 43,19"
          fill={skin.accentCss}
        />
      )}
      {arch === 'blonde_boss' && hatStyle === 'none' && (
        <rect x="20" y="14" width="24" height="7" rx="3" fill="#fde047" />
      )}

      {/* Hats & Helmets */}
      {(hatStyle === 'fedora' || hatStyle === 'panama' || hatStyle === 'cowboy_hat') && (
        <g>
          <rect
            x={hatStyle === 'cowboy_hat' ? 11 : 13}
            y="17"
            width={hatStyle === 'cowboy_hat' ? 42 : 38}
            height="4"
            rx="2"
            fill={hatStyle === 'panama' ? '#fafaf9' : skin.secondaryCss}
            stroke="#18181b"
            strokeWidth="0.8"
          />
          <rect
            x="20"
            y="8"
            width="24"
            height="10"
            rx="2"
            fill={hatStyle === 'panama' ? '#fafaf9' : skin.secondaryCss}
            stroke="#18181b"
            strokeWidth="0.8"
          />
          <rect x="20" y="14" width="24" height="3" fill={skin.accentCss} />
        </g>
      )}
      {hatStyle === 'top_hat' && (
        <g>
          <rect x="14" y="17" width="36" height="3.5" rx="1.5" fill={skin.secondaryCss} stroke="#18181b" strokeWidth="0.8" />
          <rect x="21" y="5" width="22" height="13" rx="1.5" fill={skin.secondaryCss} stroke="#18181b" strokeWidth="0.8" />
          <rect x="21" y="14" width="22" height="3" fill={skin.accentCss} />
        </g>
      )}
      {hatStyle === 'straw_hat' && (
        <g>
          <rect x="12" y="17" width="40" height="3.5" rx="2" fill="#fde68a" stroke="#78350f" strokeWidth="0.8" />
          <rect x="21" y="11" width="22" height="6.5" rx="1.5" fill="#fde68a" stroke="#78350f" strokeWidth="0.8" />
          <rect x="21" y="14.5" width="22" height="2.5" fill={skin.accentCss} />
        </g>
      )}
      {hatStyle === 'wizard_hat' && (
        <g>
          <ellipse cx="32" cy="19" rx="17" ry="3.2" fill={skin.secondaryCss} />
          <polygon points="21,19 33,4 43,19" fill={skin.secondaryCss} />
          <circle cx="32" cy="13" r="2" fill={skin.accentCss} />
        </g>
      )}
      {hatStyle === 'viking_helm' && (
        <g>
          <path d="M20 20 C20 11, 44 11, 44 20 Z" fill="#94a3b8" />
          <path d="M20 16 Q11 10 15 6 Q18 11 22 14 Z" fill="#fef3c7" />
          <path d="M44 16 Q53 10 49 6 Q46 11 42 14 Z" fill="#fef3c7" />
        </g>
      )}
      {hatStyle === 'samurai_helm' && (
        <g>
          <path d="M16 20 L21 11 H43 L48 20 Z" fill={skin.secondaryCss} />
          <polygon points="32,12 24,5 29,12 32,7 35,12 40,5" fill={skin.accentCss} />
        </g>
      )}
      {hatStyle === 'cap' && (
        <g>
          <rect x="19" y="11" width="26" height="8" rx="3" fill={skin.secondaryCss} />
          <rect x="18" y="17" width="28" height="3" rx="1" fill="#09090b" />
          <circle cx="32" cy="14" r="2.2" fill={skin.accentCss} />
        </g>
      )}
      {hatStyle === 'beret' && (
        <g>
          <ellipse cx="34" cy="15" rx="13" ry="5" fill={skin.secondaryCss} />
          <rect x="20" y="17" width="24" height="2.5" fill={skin.accentCss} />
        </g>
      )}

      {/* Eyewear */}
      {eyewear === 'neon_visor' ? (
        <rect x="22" y="25" width="20" height="5.5" rx="2.5" fill={skin.accentCss} />
      ) : eyewear === 'shades' || eyewear === 'gold_shades' ? (
        <g>
          <rect
            x="22"
            y="25"
            width="9"
            height="6"
            rx="1.5"
            fill={eyewear === 'gold_shades' ? '#f59e0b' : '#09090b'}
            stroke={skin.accentCss}
            strokeWidth="0.9"
          />
          <rect
            x="33"
            y="25"
            width="9"
            height="6"
            rx="1.5"
            fill={eyewear === 'gold_shades' ? '#f59e0b' : '#09090b'}
            stroke={skin.accentCss}
            strokeWidth="0.9"
          />
          <line x1="31" y1="27" x2="33" y2="27" stroke={skin.accentCss} strokeWidth="1.5" />
        </g>
      ) : (
        <g>
          <circle cx="27" cy="28" r="2.7" fill={skin.eyeCss} />
          <circle cx="37" cy="28" r="2.7" fill={skin.eyeCss} />
          {eyewear === 'monocle' && (
            <circle cx="37" cy="28" r="4.4" fill="none" stroke={skin.accentCss} strokeWidth="1.4" />
          )}
        </g>
      )}

      {/* Facial hair */}
      {facialHair === 'mustache' && (
        <path d="M25 34 Q28.5 32 32 34 Q35.5 32 39 34" fill="none" stroke="#18181b" strokeWidth="2.3" strokeLinecap="round" />
      )}
      {facialHair === 'goatee' && (
        <polygon points="29,35 35,35 32,41" fill="#18181b" />
      )}
      {facialHair === 'full_beard' && (
        <polygon points="24,33 40,33 32,45" fill="#f8fafc" />
      )}

      {/* Crow Beak */}
      {arch === 'crow' && (
        <polygon points="29,31 35,31 32,37" fill="#facc15" />
      )}
    </svg>
  );
};

const SKINS_PER_PAGE = 24;

export const SkinsModal: React.FC<SkinsModalProps> = ({
  currentSkinId,
  onSelectSkin,
  onClose,
}) => {
  const [filter, setFilter] = useState<'all' | SkinCategory>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const gridScrollRef = useRef<HTMLDivElement | null>(null);

  const categoryCounts = useMemo(() => {
    const counts: Record<SkinCategory, number> = {
      papa: 0,
      terno: 0,
      chefes: 0,
      militar: 0,
      cosmico: 0,
    };
    for (const s of SKIN_CATALOG) {
      counts[s.category] += 1;
    }
    return counts;
  }, []);

  const query = search.trim().toLowerCase();
  const items = useMemo(() => {
    return SKIN_CATALOG.filter((s) => {
      if (filter !== 'all' && s.category !== filter) return false;
      if (!query) return true;
      return s.name.toLowerCase().includes(query) || s.desc.toLowerCase().includes(query);
    });
  }, [filter, query]);

  const totalPages = Math.max(1, Math.ceil(items.length / SKINS_PER_PAGE));
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    setPage(1);
  }, [filter, query]);

  useEffect(() => {
    if (gridScrollRef.current) {
      gridScrollRef.current.scrollTop = 0;
    }
  }, [safePage]);

  const pageItems = useMemo(() => {
    const start = (safePage - 1) * SKINS_PER_PAGE;
    return items.slice(start, start + SKINS_PER_PAGE);
  }, [items, safePage]);

  const jumpToEquipped = () => {
    setFilter('all');
    setSearch('');
    const idx = SKIN_CATALOG.findIndex((s) => s.id === currentSkinId);
    if (idx >= 0) {
      setPage(Math.floor(idx / SKINS_PER_PAGE) + 1);
    } else {
      setPage(1);
    }
  };

  const equippedSkin = useMemo(
    () => SKIN_CATALOG.find((s) => s.id === currentSkinId),
    [currentSkinId],
  );

  const tabs: Array<{ id: 'all' | SkinCategory; label: string }> = [
    { id: 'all', label: `Todas (${SKIN_CATALOG.length})` },
    { id: 'papa', label: `Papa-Pau (${categoryCounts.papa})` },
    { id: 'terno', label: `Terno & Exus (${categoryCounts.terno})` },
    { id: 'chefes', label: `Chefes & Deuses (${categoryCounts.chefes})` },
    { id: 'militar', label: `Militar & Cyber (${categoryCounts.militar})` },
    { id: 'cosmico', label: `Cósmico (${categoryCounts.cosmico})` },
  ];

  return (
    <div className="fixed inset-0 bg-zinc-950/85 flex items-center justify-center p-3 sm:p-4 z-50">
      <div className="max-w-4xl w-full max-h-[92dvh] flex flex-col bg-zinc-900 border-2 border-amber-400/80 rounded-3xl p-4 sm:p-5 text-white shadow-2xl">
        <div className="flex justify-between items-center mb-2.5 shrink-0 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Palette className="w-6 h-6 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-game text-lg sm:text-2xl text-amber-300 leading-none truncate">
                Menu de Skins 3D ({SKIN_CATALOG.length} Skins)
              </h2>
              <p className="text-[11px] sm:text-xs text-zinc-400 mt-1 truncate">
                Todas as {SKIN_CATALOG.length} skins liberadas · Equipada:{' '}
                <span className="text-emerald-300 font-semibold">{equippedSkin?.name ?? 'Clássico'}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={jumpToEquipped}
              className="bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/60 text-emerald-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold cursor-pointer hidden sm:inline-flex items-center gap-1"
              title="Localizar skin equipada"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Equipada</span>
            </button>
            <button
              onClick={onClose}
              className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 rounded-xl px-3 py-1.5 text-sm font-medium flex items-center gap-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Fechar</span>
            </button>
          </div>
        </div>

        <div className="relative mb-2 shrink-0">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar entre as 600 skins (ex: Zé Pilintra, Malandro, Zeus, Samurai, Faraó...)"
            className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-white outline-none"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 mb-2.5 shrink-0">
          {tabs.map((tabItem) => (
            <button
              key={tabItem.id}
              onClick={() => setFilter(tabItem.id)}
              className={`py-1.5 px-2 rounded-xl font-game text-xs transition cursor-pointer ${
                filter === tabItem.id
                  ? 'bg-amber-400 text-zinc-950 font-bold'
                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              {tabItem.label}
            </button>
          ))}
        </div>

        <div
          ref={gridScrollRef}
          className="flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 content-start"
        >
          {pageItems.length === 0 ? (
            <div className="col-span-full text-center text-zinc-500 text-sm py-10">
              Nenhuma skin encontrada para &ldquo;{search}&rdquo;.
            </div>
          ) : (
            pageItems.map((skin) => {
              const equipped = skin.id === currentSkinId;
              return (
                <button
                  key={skin.id}
                  onClick={() => onSelectSkin(skin.id)}
                  className={`text-left rounded-2xl border-2 p-2.5 flex items-center gap-2.5 transition cursor-pointer ${
                    equipped
                      ? 'bg-amber-950/50 border-amber-400 shadow-lg'
                      : 'bg-zinc-950 border-zinc-800 hover:border-zinc-500'
                  }`}
                >
                  <SkinAvatarPreview skin={skin} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-game text-xs sm:text-sm text-white truncate">
                        {skin.name}
                      </span>
                      {equipped && (
                        <span className="bg-emerald-500 text-zinc-950 text-[9px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-0.5 shrink-0">
                          <Check className="w-2.5 h-2.5" />
                          <span>USO</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-2">{skin.desc}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Pagination Footer */}
        <div className="mt-2.5 pt-2.5 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
          <span className="text-zinc-400 font-num">
            {items.length} skin{items.length !== 1 ? 's' : ''} · Página {safePage} de {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 border border-zinc-600 rounded-xl px-2.5 py-1.5 text-zinc-200 font-game flex items-center gap-1 cursor-pointer disabled:cursor-default"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Anterior</span>
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 border border-zinc-600 rounded-xl px-2.5 py-1.5 text-zinc-200 font-game flex items-center gap-1 cursor-pointer disabled:cursor-default"
            >
              <span>Próxima</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PublicRoomsModalProps {
  rooms: PublicRoomInfo[];
  loading?: boolean;
  onRefresh: () => void;
  onJoinRoom: (code: string) => void;
  onCreatePublicRoom: () => void;
  onClose: () => void;
}

export const PublicRoomsModal: React.FC<PublicRoomsModalProps> = ({
  rooms,
  loading = false,
  onRefresh,
  onJoinRoom,
  onCreatePublicRoom,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const q = search.trim().toLowerCase();
  const filtered = rooms.filter((r) => {
    if (!q) return true;
    return (
      r.code.toLowerCase().includes(q) ||
      r.title.toLowerCase().includes(q) ||
      r.hostName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 bg-zinc-950/85 flex items-center justify-center p-3 sm:p-4 z-50">
      <div className="max-w-2xl w-full max-h-[90dvh] flex flex-col bg-zinc-900 border-2 border-emerald-400/80 rounded-3xl p-4 sm:p-6 text-white shadow-2xl">
        <div className="flex justify-between items-center mb-3 gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <Globe className="w-6 h-6 text-emerald-400 shrink-0" />
            <div>
              <h2 className="font-game text-xl sm:text-2xl text-emerald-300 leading-none">
                Salas Públicas ({rooms.length})
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Salas privadas com código não aparecem aqui
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={onRefresh}
              disabled={loading}
              className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 border border-zinc-600 rounded-xl p-2 text-emerald-300 transition cursor-pointer"
              title="Atualizar Lista"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 rounded-xl px-3 py-1.5 text-sm font-medium flex items-center gap-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Fechar</span>
            </button>
          </div>
        </div>

        <div className="relative mb-3 shrink-0">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar sala por nome, código ou anfitrião..."
            className="w-full bg-zinc-950 border border-zinc-700 focus:border-emerald-400 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-white outline-none"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[180px]">
          {loading && rooms.length === 0 ? (
            <div className="text-center text-zinc-400 text-sm py-12">
              Buscando salas públicas...
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-10 space-y-3 bg-zinc-950/60 border border-zinc-800 rounded-2xl px-4">
              <Globe className="w-8 h-8 text-zinc-500 mx-auto" />
              <div className="text-sm font-semibold text-zinc-300">
                {rooms.length === 0
                  ? 'Nenhuma sala pública ativa no momento.'
                  : `Nenhuma sala encontrada para "${search}".`}
              </div>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onRefresh}
                  className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 rounded-xl px-3 py-2 text-xs font-game text-zinc-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Atualizar</span>
                </button>
                <button
                  type="button"
                  onClick={onCreatePublicRoom}
                  className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 rounded-xl px-3.5 py-2 text-xs font-game font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Criar Sala Pública</span>
                </button>
              </div>
            </div>
          ) : (
            filtered.map((rm) => {
              const full = rm.players >= rm.maxPlayers;
              return (
                <div
                  key={rm.code}
                  className="bg-zinc-950 border border-zinc-800 hover:border-emerald-500/60 rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-game text-sm sm:text-base text-white truncate">
                        {rm.title || `Arena ${rm.code}`}
                      </span>
                      <span className="bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 font-num text-[10px] font-bold px-2 py-0.5 rounded-md">
                        {rm.code}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap text-[11px] text-zinc-400">
                      <span>Anfitrião: <strong className="text-zinc-200">{rm.hostName || 'Jogador'}</strong></span>
                      <span>·</span>
                      <span className="font-num text-emerald-300 font-bold">
                        {rm.players}/{rm.maxPlayers} jogadores
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {!rm.pvpEnabled && (
                        <span className="bg-sky-500/20 border border-sky-400/40 text-sky-300 text-[10px] font-bold px-1.5 py-0.5 rounded">
                          Trégua
                        </span>
                      )}
                      {rm.damageMult > 1 && (
                        <span className="bg-red-500/20 border border-red-400/40 text-red-300 text-[10px] font-bold px-1.5 py-0.5 rounded">
                          Dano {rm.damageMult}x
                        </span>
                      )}
                      {rm.speedArena && (
                        <span className="bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-bold px-1.5 py-0.5 rounded">
                          Turbo
                        </span>
                      )}
                      {rm.lowGravity && (
                        <span className="bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 text-[10px] font-bold px-1.5 py-0.5 rounded">
                          Baixa Grav.
                        </span>
                      )}
                      {rm.vampirePvp && (
                        <span className="bg-rose-500/20 border border-rose-400/40 text-rose-300 text-[10px] font-bold px-1.5 py-0.5 rounded">
                          Vampiro
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={full}
                    onClick={() => onJoinRoom(rm.code)}
                    className="bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-game font-bold text-xs sm:text-sm px-4 py-2 rounded-xl flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition"
                  >
                    <span>{full ? 'Lotada' : 'Entrar'}</span>
                    {!full && <ArrowRight className="w-4 h-4" />}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

