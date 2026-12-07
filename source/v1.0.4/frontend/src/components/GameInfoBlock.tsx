import { Folder, FolderOpen, RefreshCw, ShieldCheck } from 'lucide-react';
import type { TranslationDictionary } from '../core/i18n';
import type { GameInspectionResult, IndicatorTone } from '../core/patchEngine';
import { Tooltip } from './Tooltip';

interface GameInfoBlockProps {
  t: TranslationDictionary;
  inspection: GameInspectionResult;
  pathInput: string;
  isScanning: boolean;
  onPathInputChange: (val: string) => void;
  onPathCommit: () => void;
  onBrowseClick: () => void;
  onRescanClick: () => void;
}

function getToneDotClass(tone: IndicatorTone): string {
  switch (tone) {
    case 'green':
      return 'bg-[#2DD4BF]';
    case 'yellow':
      return 'bg-[#F2CB05]';
    case 'red':
      return 'bg-red-500';
  }
}

function getToneTextClass(tone: IndicatorTone): string {
  switch (tone) {
    case 'green':
      return 'text-emerald-700 dark:text-[#4AE3B5]';
    case 'yellow':
      return 'text-amber-700 dark:text-[#FACC15]';
    case 'red':
      return 'text-red-600 dark:text-red-400';
  }
}

export function GameInfoBlock({
  t,
  inspection,
  pathInput,
  isScanning,
  onPathInputChange,
  onPathCommit,
  onBrowseClick,
  onRescanClick,
}: GameInfoBlockProps) {
  const compatLabel =
    inspection.compatibility === 'compatible'
      ? t.compatCompatible
      : inspection.compatibility === 'game_running'
        ? t.compatGameRunning
        : inspection.compatibility === 'incompatible'
          ? t.compatIncompatible
          : t.compatNeedsFolder;

  const patchLabel =
    inspection.patchState === 'installed'
      ? t.patchInstalled
      : inspection.patchState === 'not_installed'
        ? t.patchNotInstalled
        : inspection.patchState === 'incompatible'
          ? t.patchIncompatible
          : t.patchNeedsFolder;

  return (
    <section className="space-y-2.5">
      {/* Top left-aligned hero card overlapping the PCM 26 cover artwork on the right */}
      <div className="w-[68%] rounded-2xl liquid-glass-card p-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-white/10">
          <div className="flex items-center gap-1.5 min-w-0">
            <ShieldCheck
              className="w-4 h-4 text-[#1D4ED8] dark:text-[#F2CB05] shrink-0"
              aria-hidden="true"
            />
            <h1 className="text-[13px] font-bold tracking-tight text-slate-900 dark:text-white truncate">
              Pro Cycling Manager 26
            </h1>
          </div>

          <Tooltip text={t.hintCompatibility}>
            <span
              className={`inline-flex items-center gap-1 text-[10.5px] font-semibold shrink-0 cursor-default ${getToneTextClass(
                inspection.compatibilityTone
              )}`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${getToneDotClass(
                  inspection.compatibilityTone
                )}`}
                aria-hidden="true"
              />
              <span>{compatLabel}</span>
            </span>
          </Tooltip>
        </div>

        {/* Compact 2x2 telemetry grid */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-2">
          <Tooltip text={t.hintGameVersion} className="block min-w-0 cursor-default">
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              {t.gameVersion}
            </div>
            <div className="text-[11.5px] font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 truncate">
              <span title={inspection.gameVersion?.endsWith('*') ? 'Version from folder / Версия из имени папки (не подтверждена)' : undefined}>{inspection.gameVersion ?? '—'}</span>
            </div>
          </Tooltip>

          <Tooltip text={t.hintBuildId} className="block min-w-0 cursor-default">
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              {t.buildId}
            </div>
            <div className="text-[11.5px] font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 truncate">
              {inspection.buildId ?? '—'}
            </div>
          </Tooltip>

          <Tooltip text={t.hintPatchStatus} className="block min-w-0 cursor-default">
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              {t.patchStatus}
            </div>
            <div
              className={`flex items-center gap-1 text-[11px] font-semibold truncate ${getToneTextClass(
                inspection.patchTone
              )}`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${getToneDotClass(
                  inspection.patchTone
                )}`}
                aria-hidden="true"
              />
              <span className="truncate">{patchLabel}</span>
            </div>
          </Tooltip>

          <Tooltip text={t.hintCompatibility} className="block min-w-0 cursor-default">
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              {t.compatibility}
            </div>
            <div
              className={`flex items-center gap-1 text-[11px] font-semibold truncate ${getToneTextClass(
                inspection.compatibilityTone
              )}`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${getToneDotClass(
                  inspection.compatibilityTone
                )}`}
                aria-hidden="true"
              />
              <span className="truncate">
                {inspection.gameRunning ? t.gameRunningBadge : compatLabel}
              </span>
            </div>
          </Tooltip>
        </div>
      </div>

      {/* Game folder card matching reference */}
      <div className="rounded-2xl liquid-glass-card p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Tooltip text={t.hintPathInput} className="inline-flex items-center gap-1.5 cursor-default">
            <Folder className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#4AE3B5]" aria-hidden="true" />
            <span className="text-[11.5px] font-semibold text-slate-800 dark:text-slate-200">
              {t.gamePathLabel}
            </span>
          </Tooltip>

          <Tooltip text={t.rescanTitle}>
            <button
              type="button"
              onClick={onRescanClick}
              disabled={isScanning}
              aria-label={t.rescanTitle}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] dark:text-[#4AE3B5] hover:text-[#1E40AF] dark:hover:text-[#7CF0CB] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3 h-3 ${isScanning ? 'animate-spin' : ''}`} />
              <span>{t.rescan}</span>
            </button>
          </Tooltip>
        </div>

        <div className="flex items-center gap-1.5">
          <label htmlFor="pcm26-game-path" className="sr-only">
            {t.gamePathLabel}
          </label>
          <Tooltip
            text={pathInput ? `${pathInput} — ${t.hintPathInput}` : t.hintPathInput}
            className="flex-1 min-w-0 flex"
          >
            <input
              id="pcm26-game-path"
              type="text"
              value={pathInput}
              onChange={(e) => onPathInputChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onPathCommit();
              }}
              onBlur={() => {
                if (pathInput.trim() && pathInput.trim() !== inspection.gamePath) {
                  onPathCommit();
                }
              }}
              placeholder={t.gamePathPlaceholder}
              className="w-full min-w-0 h-8 px-2.5 rounded-lg liquid-glass-input text-[11.5px] font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#F2CB05] transition-colors"
            />
          </Tooltip>

          <Tooltip text={t.hintBrowseButton}>
            <button
              type="button"
              onClick={onBrowseClick}
              className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#19243D] text-[11.5px] font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#223050] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#F2CB05]" />
              <span>{t.browse}</span>
            </button>
          </Tooltip>
        </div>
      </div>
    </section>
  );
}
