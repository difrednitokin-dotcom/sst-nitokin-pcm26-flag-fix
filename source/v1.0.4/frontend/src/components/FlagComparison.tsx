import { ArrowRight } from 'lucide-react';
import type { TranslationDictionary } from '../core/i18n';
import { Tooltip } from './Tooltip';

interface FlagComparisonProps {
  t: TranslationDictionary;
  isPatched: boolean;
}

export function FlagComparison({ t, isPatched }: FlagComparisonProps) {
  return (
    <section className="rounded-2xl liquid-glass-card px-3.5 py-2 flex items-center justify-between gap-3">
      <Tooltip text={t.hintFlagArrow} className="block min-w-0 flex-1 cursor-default">
        <div className="text-[11.5px] font-semibold text-slate-800 dark:text-slate-100">
          {t.flagSectionTitle}
        </div>
        <div className="text-[10.5px] leading-snug text-slate-500 dark:text-slate-400 mt-0.5">
          {t.flagSubSwap}
        </div>
      </Tooltip>

      <div className="flex items-center gap-3 shrink-0">
        <Tooltip text={t.hintFlagOriginal} className="flex flex-col items-center gap-0.5 cursor-default">
          <div
            className={`rounded border border-slate-300 dark:border-white/20 overflow-hidden shadow-xs transition-opacity duration-200 ${
              isPatched ? 'opacity-60' : 'opacity-100'
            }`}
          >
            <svg
              width="42"
              height="28"
              viewBox="0 0 42 28"
              aria-label={t.flagOriginal}
              className="block"
            >
              <rect width="42" height="28" fill="#FFFFFF" />
            </svg>
          </div>
          <span className="text-[9.5px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {t.flagOriginal}
          </span>
        </Tooltip>

        <Tooltip text={t.hintFlagArrow} className="inline-flex cursor-default">
          <ArrowRight
            className={`w-3.5 h-3.5 transition-transform duration-200 shrink-0 ${
              isPatched
                ? 'text-[#2DD4BF] translate-x-0.5'
                : 'text-[#F2CB05]'
            }`}
            aria-hidden="true"
          />
        </Tooltip>

        <Tooltip text={t.hintFlagRestored} className="flex flex-col items-center gap-0.5 cursor-default">
          <div
            className={`rounded border overflow-hidden shadow-xs transition-all duration-200 ${
              isPatched
                ? 'border-[#2DD4BF] ring-2 ring-[#2DD4BF]/25'
                : 'border-slate-300 dark:border-white/20'
            }`}
          >
            <svg
              width="42"
              height="28"
              viewBox="0 0 42 28"
              aria-label={t.flagRestored}
              className="block"
            >
              <rect y="0" width="42" height="9.34" fill="#FFFFFF" />
              <rect y="9.33" width="42" height="9.34" fill="#0039A6" />
              <rect y="18.66" width="42" height="9.34" fill="#D52B1E" />
            </svg>
          </div>
          <span className="text-[9.5px] font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
            {t.flagRestored}
          </span>
        </Tooltip>
      </div>
    </section>
  );
}
