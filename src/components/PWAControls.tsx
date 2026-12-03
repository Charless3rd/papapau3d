import React, { useState } from 'react';
import { Download, Share2, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ accentHex?: string }> = ({ accentHex }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="theme-surface hover:brightness-110 border rounded-xl px-2.5 py-1 sm:px-3 sm:py-1.5 font-game text-xs sm:text-sm flex items-center gap-1 shadow-lg transition active:scale-95 cursor-pointer text-sky-300"
        style={
          accentHex
            ? { borderColor: accentHex, color: accentHex }
            : { borderColor: 'rgba(56, 189, 248, 0.75)' }
        }
        title="Instalar Papa-Pau 3D como aplicativo"
      >
        <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        <span>Instalar App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="theme-surface hover:brightness-110 border rounded-xl px-2.5 py-1 sm:px-3 sm:py-1.5 font-game text-xs sm:text-sm flex items-center gap-1 shadow-lg transition active:scale-95 cursor-pointer text-sky-300"
          style={
            accentHex
              ? { borderColor: accentHex, color: accentHex }
              : { borderColor: 'rgba(56, 189, 248, 0.75)' }
          }
        >
          <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Instalar App</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 pointer-events-auto">
            <div className="theme-surface w-full max-w-sm rounded-2xl border border-zinc-700 p-5 shadow-2xl text-left">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="font-game text-lg text-amber-300">Instalar no iPhone / iPad</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="text-zinc-400 hover:text-white p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-xs sm:text-sm text-zinc-200 list-decimal list-inside">
                <li>
                  Toque no botão <span className="inline-flex items-center gap-1 font-bold text-sky-300"><Share2 className="w-3.5 h-3.5" /> Compartilhar</span> na barra do Safari.
                </li>
                <li>
                  Role para baixo e toque em <strong className="text-white">Adicionar à Tela de Início</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="btn-arcade mt-4 w-full py-2 rounded-xl font-game text-sm font-bold cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-500/95 border border-amber-300 px-3 py-1.5 text-xs font-bold text-zinc-950 shadow-xl pointer-events-none">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Sem conexão — Modo Solo disponível em cache</span>
    </div>
  );
};
