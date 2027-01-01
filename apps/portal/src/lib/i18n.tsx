import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "en" | "sw";
/** One piece of visitor-facing text in both site languages. */
export type Text = { en: string; sw: string };

const STORAGE_KEY = "juviki-lang";

const LanguageContext = createContext<{ lang: Lang; setLang: (lang: Lang) => void }>({
  lang: "en",
  setLang: () => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Starts in English on the server and the first client render; the saved choice is applied after.
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    if (window.localStorage.getItem(STORAGE_KEY) === "sw") setLangState("sw");
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  return <LanguageContext.Provider value={{ lang, setLang }}>{children}</LanguageContext.Provider>;
}

export function useLang() {
  const { lang, setLang } = useContext(LanguageContext);
  const tr = useCallback((text: Text) => text[lang], [lang]);
  return { lang, setLang, tr };
}
