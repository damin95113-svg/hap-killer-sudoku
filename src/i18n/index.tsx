import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import en from './ui/en';
import ko from './ui/ko';
import ja from './ui/ja';
import de from './ui/de';
import fr from './ui/fr';
import es from './ui/es';
import type { Dict } from './ui/en';
import { en as hEn } from './hints/en';
import { ko as hKo } from './hints/ko';
import { ja as hJa } from './hints/ja';
import { de as hDe } from './hints/de';
import { fr as hFr } from './hints/fr';
import { es as hEs } from './hints/es';
import type { HintLang } from './hints/common';
import { load, save } from '../state/storage';

export const LANGS = [
  { code: 'en', label: 'English' },
  { code: 'ko', label: '한국어' },
  { code: 'ja', label: '日本語' },
  { code: 'de', label: 'Deutsch' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
] as const;
export type Lang = (typeof LANGS)[number]['code'];

const DICTS: Record<Lang, Dict> = { en, ko, ja, de, fr, es };
const HINTS: Record<Lang, HintLang> = { en: hEn, ko: hKo, ja: hJa, de: hDe, fr: hFr, es: hEs };

export function detectLang(): Lang {
  const saved = load<Lang | null>('lang', null);
  if (saved && saved in DICTS) return saved;
  // landing pages link with ?lang=xx; it beats the browser's language, a choice made in settings beats it
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q && q in DICTS) return q as Lang;
  } catch { /* no location */ }
  const prefs = (typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : []) as readonly string[];
  for (const p of prefs) {
    const c = p.toLowerCase().slice(0, 2);
    if (c in DICTS) return c as Lang;
  }
  return 'en';
}

interface Ctx { lang: Lang; t: Dict; h: HintLang; setLang: (l: Lang) => void }
const I18n = createContext<Ctx>({ lang: 'en', t: en, h: hEn, setLang: () => {} });

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang);
  const value = useMemo<Ctx>(() => ({
    lang, t: DICTS[lang], h: HINTS[lang],
    setLang: (l) => { save('lang', l); setLangState(l); },
  }), [lang]);
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
    document.title = DICTS[lang].appTitle;
  }
  return <I18n.Provider value={value}>{children}</I18n.Provider>;
}
export const useI18n = () => useContext(I18n);
