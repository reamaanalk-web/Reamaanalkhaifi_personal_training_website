// App text, shared with the web app (generated from app/strings.js by `npm run sync-shared`).
import strings from './generated/strings.json';

type Lang = 'en' | 'ar';
const S = strings as Record<Lang, Record<string, string>>;
let lang: Lang = 'en'; // the web app is English only for now; Arabic text is ready when it's switched on

export function t(key: string, vars: Record<string, string | number> = {}): string {
  const raw = S[lang][key] ?? S.en[key] ?? key;
  return String(raw).replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
}
export const setLang = (l: Lang) => { lang = l; };
