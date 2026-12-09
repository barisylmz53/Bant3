import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { DICTS, LangContext, STORAGE_KEY, detectLang, type Lang, type LangState } from './i18n';

function readStored(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // gizli mod vb.
  }
}

/** Dil seçimi: cihaz diline göre başlar, seçim localStorage'da hatırlanır. */
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() =>
    detectLang(
      readStored(),
      navigator.languages.length > 0 ? navigator.languages : [navigator.language],
    ),
  );
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const value = useMemo<LangState>(
    () => ({
      lang,
      t: DICTS[lang],
      setLang: (l) => {
        setLangState(l);
        try {
          window.localStorage.setItem(STORAGE_KEY, l);
        } catch {
          // kaydedilemezse yalnızca bu oturumda geçerli
        }
      },
    }),
    [lang],
  );
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}
