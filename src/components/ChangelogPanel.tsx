import { useMemo, useState } from 'react';
import { History, Maximize2, X } from 'lucide-react';
import {
  CHANGELOG_CATEGORIES,
  ChangelogCategory,
  GAME_CHANGELOG,
} from '../game/changelog';
import { GlobalThemeDef } from '../game/types';

interface ChangelogTableCardProps {
  activeThemeDef: GlobalThemeDef | null;
  onExpand?: () => void;
  onClose?: () => void;
  compact?: boolean;
}

export function ChangelogTableCard({
  activeThemeDef,
  onExpand,
  onClose,
  compact = false,
}: ChangelogTableCardProps) {
  const [category, setCategory] = useState<ChangelogCategory>('Todas');

  const rows = useMemo(() => {
    if (category === 'Todas') return GAME_CHANGELOG;
    return GAME_CHANGELOG.filter((item) => item.area === category);
  }, [category]);

  return (
    <div className="w-full h-full theme-surface backdrop-blur-xl border rounded-2xl p-3.5 sm:p-4 flex flex-col min-h-0 text-left">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0"
            style={
              activeThemeDef
                ? { borderColor: `${activeThemeDef.ui.accentHex}55`, color: activeThemeDef.ui.accentHex }
                : { color: '#facc15' }
            }
          >
            <History className="w-3.5 h-3.5" />
          </div>
          <h2 className="font-game text-sm sm:text-base text-white truncate">
            Changelog · Atualizações
          </h2>
          <span
            className="font-num text-[11px] font-bold text-amber-300 shrink-0"
            style={activeThemeDef ? { color: activeThemeDef.ui.accentHex } : undefined}
          >
            v{GAME_CHANGELOG[0].version}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onExpand && (
            <button
              type="button"
              onClick={onExpand}
              className="theme-card hover:brightness-125 border rounded-lg px-2.5 py-1 text-[11px] font-semibold text-zinc-200 flex items-center gap-1 cursor-pointer transition whitespace-nowrap shrink-0"
              title="Expandir Changelog"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Expandir</span>
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="theme-card hover:brightness-125 border rounded-xl p-1.5 text-zinc-300 hover:text-white cursor-pointer transition shrink-0"
              title="Fechar Changelog"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 py-2.5 shrink-0">
        {CHANGELOG_CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'text-zinc-950 font-bold border-transparent shadow-sm'
                  : 'theme-card text-zinc-300 hover:text-white'
              }`}
              style={
                active
                  ? {
                      backgroundColor: activeThemeDef?.ui.accentHex ?? '#facc15',
                      color: '#09090b',
                    }
                  : undefined
              }
            >
              {cat}
            </button>
          );
        })}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto rounded-xl theme-card border">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 theme-surface backdrop-blur-md border-b border-white/10">
            <tr className="text-[10px] uppercase tracking-wider text-zinc-400">
              <th className="py-2 pl-3 pr-2 font-semibold w-[68px]">Versão</th>
              <th className="py-2 px-2 font-semibold w-[52px]">Data</th>
              <th className="py-2 px-2 font-semibold w-[78px]">Área</th>
              <th className="py-2 pl-2 pr-3 font-semibold">Novidades</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/8 text-xs">
            {rows.map((entry) => (
              <tr
                key={entry.version}
                className="hover:bg-white/[0.04] transition-colors align-top"
              >
                <td
                  className="py-2.5 pl-3 pr-2 font-num text-[11px] font-bold whitespace-nowrap text-amber-300"
                  style={activeThemeDef ? { color: activeThemeDef.ui.accentHex } : undefined}
                >
                  v{entry.version}
                </td>
                <td className="py-2.5 px-2 font-num text-[11px] text-zinc-400 whitespace-nowrap">
                  {entry.date}
                </td>
                <td
                  className="py-2.5 px-2 text-[10px] font-bold uppercase tracking-wide whitespace-nowrap text-emerald-300"
                  style={activeThemeDef ? { color: activeThemeDef.ui.secondaryHex } : undefined}
                >
                  {entry.area}
                </td>
                <td className="py-2.5 pl-2 pr-3 min-w-0">
                  <div className="font-semibold text-white leading-snug">
                    {entry.title}
                  </div>
                  <p
                    className={`text-zinc-300/85 leading-snug mt-0.5 ${
                      compact ? 'text-[11px] line-clamp-2' : 'text-[11px] sm:text-xs'
                    }`}
                  >
                    {entry.details}
                  </p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface ChangelogModalProps {
  activeThemeDef: GlobalThemeDef | null;
  onClose: () => void;
}

export function ChangelogModal({ activeThemeDef, onClose }: ChangelogModalProps) {
  return (
    <div className="fixed inset-0 bg-zinc-950/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 z-40">
      <div className="w-full max-w-3xl max-h-[86dvh] flex flex-col">
        <ChangelogTableCard activeThemeDef={activeThemeDef} onClose={onClose} />
      </div>
    </div>
  );
}
