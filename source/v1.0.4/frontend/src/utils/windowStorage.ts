import type { Language } from '../core/i18n';

export type ThemeMode = 'dark' | 'light';

export interface WindowOffset {
  x: number;
  y: number;
}

const KEYS = {
  theme: 'sst_pcm26_flagfix_theme',
  lang: 'sst_pcm26_flagfix_lang',
  gamePath: 'sst_pcm26_flagfix_path',
  windowPos: 'sst_pcm26_flagfix_winpos',
};

export function loadSavedTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(KEYS.theme);
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // Ignore storage errors
  }
  return 'dark';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(KEYS.theme, theme);
  } catch {
    // Ignore
  }
}

export function loadSavedLanguage(): Language | null {
  try {
    const val = localStorage.getItem(KEYS.lang);
    if (val === 'ru' || val === 'en') return val;
  } catch {
    // Ignore
  }
  return null;
}

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(KEYS.lang, lang);
  } catch {
    // Ignore
  }
}

export function loadSavedGamePath(): string {
  try {
    return localStorage.getItem(KEYS.gamePath) || '';
  } catch {
    return '';
  }
}

export function saveGamePath(path: string): void {
  try {
    if (path.trim()) {
      localStorage.setItem(KEYS.gamePath, path.trim());
    }
  } catch {
    // Ignore
  }
}

export function loadSavedWindowOffset(): WindowOffset {
  try {
    const raw = localStorage.getItem(KEYS.windowPos);
    if (!raw) return { x: 0, y: 0 };
    const parsed = JSON.parse(raw) as Partial<WindowOffset>;
    if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
      return { x: parsed.x, y: parsed.y };
    }
  } catch {
    // Ignore
  }
  return { x: 0, y: 0 };
}

export function saveWindowOffset(offset: WindowOffset): void {
  try {
    localStorage.setItem(KEYS.windowPos, JSON.stringify(offset));
  } catch {
    // Ignore
  }
}
