"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type AppLang = "en" | "ne";

export const LANG_STORAGE_KEY = "aagami_home_lang_v1";

interface LanguageContextValue {
  lang: AppLang;
  isNe: boolean;
  setLang: (next: AppLang) => void;
  toggleLang: () => void;
  tr: (en: string, ne: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  isNe: false,
  setLang: () => {},
  toggleLang: () => {},
  tr: (en) => en,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLang>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === "ne" || saved === "en") {
        setLangState(saved);
      }
    } catch {
      // ignore storage access issues
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key === LANG_STORAGE_KEY && (event.newValue === "ne" || event.newValue === "en")) {
        setLangState(event.newValue);
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const setLang = useCallback((next: AppLang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore storage access issues
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: AppLang = prev === "ne" ? "en" : "ne";
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, next);
      } catch {
        // ignore storage access issues
      }
      return next;
    });
  }, []);

  const tr = useCallback((en: string, ne: string) => (lang === "ne" ? ne : en), [lang]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      isNe: lang === "ne",
      setLang,
      toggleLang,
      tr,
    }),
    [lang, setLang, toggleLang, tr]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
