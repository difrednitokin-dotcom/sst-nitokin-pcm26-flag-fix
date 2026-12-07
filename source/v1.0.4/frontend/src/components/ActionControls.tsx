import { CheckCircle2, RotateCcw, ShieldAlert, X } from 'lucide-react';
import type { TranslationDictionary } from '../core/i18n';
import type { GameInspectionResult } from '../core/patchEngine';
import { Tooltip } from './Tooltip';

interface ActionControlsProps {
  t: TranslationDictionary;
  inspection: GameInspectionResult;
  isBusy: boolean;
  banner: { kind: 'success' | 'error'; text: string } | null;
  onDismissBanner: () => void;
  onInstall: () => void;
  onUninstall: () => void;
}

export function getCompatibilityReasonText(
  t: TranslationDictionary,
  inspection: GameInspectionResult
): string | null {
  switch (inspection.compatibilityReasonCode) {
    case 'missing_exe':
      return t.reasonMissingExe;
    case 'invalid_pe':
      return t.reasonInvalidPe;
    case 'game_running':
      return t.reasonGameRunning;
    case 'missing_patch_resource':
      return t.reasonMissingPatchResource;
    case 'hash_mismatch':
      return t.reasonHashMismatch;
    case 'corrupt_backup':
      return t.reasonCorruptBackup;
    default:
      return null;
  }
}

export function ActionControls({
  t,
  inspection,
  isBusy,
  banner,
  onDismissBanner,
  onInstall,
  onUninstall,
}: ActionControlsProps) {
  const blockReason = getCompatibilityReasonText(t, inspection);

  return (
    <section className="space-y-1.5">
      {banner && (
        <div
          role="status"
          className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg border text-[11px] font-medium ${
            banner.kind === 'success'
              ? 'border-[#2DD4BF]/40 bg-[#2DD4BF]/12 text-emerald-700 dark:text-[#5EEAD4]'
              : 'border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300'
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            {banner.kind === 'success' ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate" title={banner.text}>{banner.text}</span>
          </div>
          <Tooltip text={t.closeWindow}>
            <button
              type="button"
              onClick={onDismissBanner}
              aria-label={t.closeWindow}
              className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </Tooltip>
        </div>
      )}

      <div className="flex items-center gap-2">
        <Tooltip text={t.hintRestoreButton} className="flex-1 flex">
          <button
            type="button"
            onClick={onInstall}
            disabled={!inspection.canInstall || isBusy}
            className="w-full h-9 px-4 rounded-lg bg-[#F2CB05] hover:bg-[#FFD91A] disabled:bg-slate-200 dark:disabled:bg-white/10 disabled:text-slate-500 dark:disabled:text-slate-400 text-[#0B101B] text-[12.5px] font-bold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shadow-xs"
          >
            {t.restoreFlag}
          </button>
        </Tooltip>

        <Tooltip text={t.hintRemoveButton} className="inline-flex shrink-0">
          <button
            type="button"
            onClick={onUninstall}
            disabled={!inspection.canUninstall || isBusy}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-xl liquid-glass-card text-[12px] font-medium text-slate-700 dark:text-slate-200 hover:brightness-105 disabled:opacity-50 transition-all cursor-pointer disabled:cursor-not-allowed shrink-0 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.removePatch}</span>
          </button>
        </Tooltip>
      </div>

      {blockReason ? (
        <p
          className={`text-[10.5px] leading-snug ${
            inspection.compatibilityTone === 'red'
              ? 'text-red-600 dark:text-red-400'
              : 'text-amber-700 dark:text-[#FACC15]'
          }`}
        >
          {blockReason}
        </p>
      ) : (
        <p className="text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
          {t.safetyNote}
        </p>
      )}
    </section>
  );
}
