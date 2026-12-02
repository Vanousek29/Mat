// Jednoduchá dvojjazyčnost: L('česky', 'English'). Texty jsou přímo v kódu, nic nechybí.
import { settingsStore, useStore, type Lang } from './store/storage';

export type Text = { cs: string; en: string };
export type TextList = { cs: string[]; en: string[] };

export function lang(): Lang {
  return settingsStore.get().lang;
}

/** Mimo React (např. v helperech). */
export const tr = (cs: string, en: string) => (lang() === 'en' ? en : cs);
export const pickText = (t: Text) => t[lang()];

/** Hook: const L = useL(); L('Hrát', 'Play') */
export function useL() {
  const s = useStore(settingsStore);
  const en = s.lang === 'en';
  return Object.assign((cs: string, enText: string) => (en ? enText : cs), { lang: s.lang, en });
}

/** Skloňování pro češtinu: plural(n, 'den', 'dny', 'dní') */
export function plural(n: number, one: string, few: string, many: string) {
  if (n === 1) return one;
  if (n >= 2 && n <= 4) return few;
  return many;
}
