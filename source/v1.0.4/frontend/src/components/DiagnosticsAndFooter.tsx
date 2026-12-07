import { ChevronDown, ChevronUp, Github, Globe, HelpCircle, Send, Terminal } from 'lucide-react';
import type { TranslationDictionary } from '../core/i18n';
import type { GameInspectionResult, IndicatorTone } from '../core/patchEngine';
import { Tooltip } from './Tooltip';

interface DiagnosticsPanelProps {
  t: TranslationDictionary;
  inspection: GameInspectionResult;
}

function getDetectionLabel(t: TranslationDictionary, src: GameInspectionResult['detectionSource']): string {
  switch (src) {
    case 'steam_library':
      return t.detectSteam;
    case 'windows_registry':
      return t.detectRegistry;
    case 'standard_path':
      return t.detectStandard;
    case 'manual_browse':
      return t.detectManual;
    case 'saved_path':
      return t.detectSaved;
    default:
      return t.detectNone;
  }
}

export function TipsPanel({ t }: { t: TranslationDictionary }) {
  return (
    <div className="relative z-10 border-t border-white/40 dark:border-white/10 liquid-glass-chrome px-3.5 py-2.5 text-[10.5px] space-y-1.5">
      <div className="font-semibold text-slate-800 dark:text-slate-100">
        {t.tipsToggle}
      </div>
      <ul className="space-y-1 text-slate-600 dark:text-slate-300 leading-snug list-disc pl-4">
        <li>{t.tipPath}</li>
        <li>{t.tipCompat}</li>
        <li>{t.tipSafety}</li>
        <li>{t.tipRollback}</li>
      </ul>
    </div>
  );
}

export function DiagnosticsPanel({ t, inspection }: DiagnosticsPanelProps) {
  const distLabel =
    inspection.distribution === 'steam'
      ? t.distSteam
      : inspection.distribution === 'standalone'
        ? t.distStandalone
        : t.distUnknown;

  return (
    <div className="relative z-10 border-t border-white/40 dark:border-white/10 liquid-glass-chrome px-3.5 py-2.5 text-[10.5px] space-y-2">
      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
        <div className="flex justify-between gap-2">
          <span className="text-slate-500 dark:text-slate-400">{t.diagEnvironment}:</span>
          <span className="font-mono text-slate-800 dark:text-slate-200">{inspection.environment}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500 dark:text-slate-400">{t.diagDistribution}:</span>
          <span className="font-mono text-slate-800 dark:text-slate-200">{distLabel}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500 dark:text-slate-400">{t.diagDetection}:</span>
          <span className="text-slate-800 dark:text-slate-200 truncate">
            {getDetectionLabel(t, inspection.detectionSource)}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500 dark:text-slate-400">{t.diagTargetFile}:</span>
          <span className="font-mono text-slate-800 dark:text-slate-200 truncate">
            {inspection.targetRelativePath ?? '—'}
          </span>
        </div>
        <div className="flex justify-between gap-2 col-span-2">
          <span className="text-slate-500 dark:text-slate-400 shrink-0">{t.diagOriginalSha}:</span>
          <span className="font-mono text-slate-700 dark:text-slate-300 truncate">
            {inspection.originalSha256 ?? '—'}
          </span>
        </div>
        <div className="flex justify-between gap-2 col-span-2">
          <span className="text-slate-500 dark:text-slate-400 shrink-0">{t.diagCurrentSha}:</span>
          <span className="font-mono text-slate-700 dark:text-slate-300 truncate">
            {inspection.currentSha256 ?? '—'}
          </span>
        </div>
        <div className="flex justify-between gap-2 col-span-2">
          <span className="text-slate-500 dark:text-slate-400 shrink-0">{t.diagBackupSha}:</span>
          <span className="font-mono text-slate-700 dark:text-slate-300 truncate">
            {inspection.backupSha256 ?? '—'}
          </span>
        </div>
      </div>

      {inspection.diagnostics.length > 0 && (
        <div className="pt-1.5 border-t border-slate-200 dark:border-white/10">
          <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-1">
            {t.diagLogTitle}
          </div>
          <ul className="space-y-0.5 max-h-20 overflow-y-auto font-mono text-[10px] text-slate-600 dark:text-slate-400">
            {inspection.diagnostics.map((line, idx) => (
              <li key={`${idx}-${line.slice(0, 12)}`} className="leading-snug break-all">
                {line}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

interface FooterBarProps {
  t: TranslationDictionary;
  statusTone: IndicatorTone;
  statusText: string;
  tipsOpen: boolean;
  diagnosticsOpen: boolean;
  onToggleTips: () => void;
  onToggleDiagnostics: () => void;
}

export function FooterBar({
  t,
  statusTone,
  statusText,
  tipsOpen,
  diagnosticsOpen,
  onToggleTips,
  onToggleDiagnostics,
}: FooterBarProps) {
  const dotClass =
    statusTone === 'green'
      ? 'bg-[#2DD4BF]'
      : statusTone === 'yellow'
        ? 'bg-[#F2CB05]'
        : 'bg-red-500';

  return (
    <footer className="relative z-10 border-t border-white/40 dark:border-white/10 liquid-glass-chrome text-[11px] shrink-0">
      {/* Compact Status + Tips/Diagnostics Toggles */}
      <div className="flex items-center justify-between gap-2 h-8 px-3.5 border-b border-slate-200/60 dark:border-white/8">
        <Tooltip text={t.hintStatusLine} className="flex items-center gap-1.5 min-w-0 cursor-default">
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`} aria-hidden="true" />
          <span className="text-slate-600 dark:text-slate-300 truncate">{statusText}</span>
        </Tooltip>

        <div className="flex items-center gap-2.5 shrink-0">
          <Tooltip text={t.hintTipsButton}>
            <button
              type="button"
              onClick={onToggleTips}
              aria-expanded={tipsOpen}
              className={`inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                tipsOpen
                  ? 'text-[#1D4ED8] dark:text-[#4AE3B5] font-medium'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#4AE3B5]'
              }`}
            >
              <HelpCircle className="w-3 h-3" />
              <span>{t.tipsToggle}</span>
              {tipsOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          </Tooltip>

          <Tooltip text={t.hintDiagnosticsButton}>
            <button
              type="button"
              onClick={onToggleDiagnostics}
              aria-expanded={diagnosticsOpen}
              className={`inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                diagnosticsOpen
                  ? 'text-amber-700 dark:text-[#F2CB05] font-medium'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#F2CB05]'
              }`}
            >
              <Terminal className="w-3 h-3" />
              <span>{t.diagnosticsToggle}</span>
              {diagnosticsOpen ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Author Row with Website, Telegram, and GitHub icons matching reference */}
      <div className="flex items-center justify-between gap-2 h-9 px-3.5">
        <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
          <span>{t.authorLabel}</span>
          <span className="font-semibold text-slate-800 dark:text-slate-100">
            {t.authorName}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Tooltip text={t.authorWebsiteTitle}>
            <a
              href="https://difrednitokin-dotcom.github.io/nitokin-pcm26/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.authorWebsiteTitle}
              className="flex items-center justify-center w-6 h-6 rounded-md border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#131C30] text-slate-600 dark:text-slate-300 hover:text-[#1D4ED8] dark:hover:text-[#F2CB05] hover:border-slate-300 dark:hover:border-[#F2CB05]/40 transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
            </a>
          </Tooltip>

          <Tooltip text={t.authorTelegramTitle}>
            <a
              href="https://t.me/nitokin"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.authorTelegramTitle}
              className="flex items-center justify-center w-6 h-6 rounded-md border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#131C30] text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-[#4AE3B5] hover:border-slate-300 dark:hover:border-[#4AE3B5]/40 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
            </a>
          </Tooltip>

          <Tooltip text={t.authorGithubTitle}>
            <a
              href="https://github.com/difrednitokin-dotcom"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.authorGithubTitle}
              className="flex items-center justify-center w-6 h-6 rounded-md border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#131C30] text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:border-slate-300 dark:hover:border-white/30 transition-colors"
            >
              <Github className="w-3.5 h-3.5" />
            </a>
          </Tooltip>
        </div>
      </div>
    </footer>
  );
}
