import React from 'react';
import { Flag, GripVertical, Minus, Moon, Sun, X } from 'lucide-react';
import type { Language, TranslationDictionary } from '../core/i18n';
import type { ThemeMode } from '../utils/windowStorage';
import { Tooltip } from './Tooltip';

interface TitleBarProps {
  t: TranslationDictionary;
  theme: ThemeMode;
  language: Language;
  isMinimized: boolean;
  onToggleTheme: (next: ThemeMode) => void;
  onToggleLanguage: () => void;
  onToggleMinimize: () => void;
  onClose: () => void;
  onDragStart: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export function TitleBar({
  t,
  theme,
  language,
  isMinimized,
  onToggleTheme,
  onToggleLanguage,
  onToggleMinimize,
  onClose,
  onDragStart,
}: TitleBarProps) {
  return (
    <header
      onMouseDown={onDragStart}
      className="relative z-20 flex items-center justify-between h-11 px-3 border-b border-white/50 dark:border-white/10 liquid-glass-chrome select-none cursor-grab active:cursor-grabbing shrink-0"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Tooltip text={t.hintDragWindow} preferredSide="bottom">
          <span className="inline-flex items-center">
            <GripVertical
              className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0"
              aria-hidden="true"
            />
          </span>
        </Tooltip>

        <Tooltip text={t.hintBrandBadge} preferredSide="bottom" className="inline-flex items-center gap-2 min-w-0">
          <span
            className="flex items-center justify-center w-6 h-6 rounded-md bg-[#F2CB05] text-[#0B101B] shrink-0 shadow-xs"
            aria-hidden="true"
          >
            <Flag className="w-3.5 h-3.5 fill-[#0B101B]" />
          </span>
          <div className="flex flex-col min-w-0 leading-none">
            <div className="flex items-center gap-1.5">
              <span className="text-[12.5px] font-bold tracking-normal text-slate-900 dark:text-white whitespace-nowrap">
                SST Ξ NITOKIN
              </span>
              <span className="text-[10px] font-mono font-semibold text-amber-600 dark:text-[#F2CB05] whitespace-nowrap">
                v1.0.4
              </span>
            </div>
            <span className="text-[10px] font-medium text-emerald-700 dark:text-[#4AE3B5] truncate mt-0.5">
              {t.appTitle}
            </span>
          </div>
        </Tooltip>
      </div>

      <div
        className="flex items-center gap-1.5 shrink-0"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <Tooltip text={t.hintLangButton} preferredSide="bottom">
          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={t.switchLang}
            className="h-6 px-2 text-[10.5px] font-semibold rounded-md border border-slate-300/90 dark:border-white/12 bg-white/90 dark:bg-[#131C30]/90 text-slate-700 dark:text-slate-200 hover:border-amber-500/60 dark:hover:border-[#F2CB05]/50 transition-colors cursor-pointer whitespace-nowrap"
          >
            {language.toUpperCase()}
          </button>
        </Tooltip>

        <div
          role="group"
          aria-label={theme === 'dark' ? t.themeDark : t.themeLight}
          className="flex items-center p-0.5 rounded-full border border-slate-300/90 dark:border-white/12 bg-white/90 dark:bg-[#131C30]/90"
        >
          <Tooltip text={t.hintThemeLight} preferredSide="bottom">
            <button
              type="button"
              onClick={() => onToggleTheme('light')}
              aria-label={t.themeLight}
              aria-pressed={theme === 'light'}
              className={`flex items-center justify-center w-5 h-5 rounded-full transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'bg-[#F2CB05] text-[#0B101B]'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Sun className="w-3 h-3" />
            </button>
          </Tooltip>
          <Tooltip text={t.hintThemeDark} preferredSide="bottom">
            <button
              type="button"
              onClick={() => onToggleTheme('dark')}
              aria-label={t.themeDark}
              aria-pressed={theme === 'dark'}
              className={`flex items-center justify-center w-5 h-5 rounded-full transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Moon className="w-3 h-3" />
            </button>
          </Tooltip>
        </div>

        <Tooltip text={t.hintMinimize} preferredSide="bottom">
          <button
            type="button"
            onClick={onToggleMinimize}
            aria-label={isMinimized ? t.restoreWindow : t.minimize}
            className="flex items-center justify-center w-6 h-6 rounded-md border border-slate-300/80 dark:border-white/10 bg-white/80 dark:bg-[#131C30]/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1C2842] transition-colors cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </Tooltip>

        <Tooltip text={t.hintClose} preferredSide="bottom">
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeWindow}
            className="flex items-center justify-center w-6 h-6 rounded-md border border-slate-300/80 dark:border-white/10 bg-white/80 dark:bg-[#131C30]/80 text-slate-600 dark:text-slate-300 hover:bg-red-500 hover:text-white hover:border-red-500 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </Tooltip>
      </div>
    </header>
  );
}
