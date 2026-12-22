import React, { ReactNode, useEffect } from "react";
import { create } from "zustand";
import { appTranslations, loadAppTranslations } from "../data/locales";

export type Language = "en" | "de";
export type AppScope = "octosuite" | "smartdoc";
export type TranslationKeys = string;

export interface LanguageStore {
  language: Language;
  app: AppScope;
  isLoaded: boolean;
  setLanguage: (lang: Language) => void;
  setApp: (app: AppScope) => Promise<void>;
  t: (key: string, variables?: Record<string, any>) => string;
}

export const useTranslation = create<LanguageStore>((set, get) => ({
  language:
    ((localStorage.getItem("octosuite_lang") ||
      localStorage.getItem("smartdoc_lang") ||
      localStorage.getItem("language")) as Language) || "de",
  app: "octosuite",
  isLoaded: true,
  setLanguage: (lang: Language) => {
    localStorage.setItem("octosuite_lang", lang);
    localStorage.setItem("smartdoc_lang", lang);
    localStorage.setItem("language", lang);
    set({ language: lang });
  },
  setApp: async (app: AppScope) => {
    await loadAppTranslations(app);
    set({ app, isLoaded: true });
  },
  t: (key: string, variables?: Record<string, any>) => {
    const { language, app } = get();

    // 1. Pick the dictionary for the active app & language
    const currentAppDicts = appTranslations[app] || appTranslations.octosuite;
    const langData = currentAppDicts[language] || currentAppDicts.de || {};
    const enData = currentAppDicts.en || {};
    // 2. Prefix & normalization resolution
    const findKey = (
      dict: Record<string, string>,
      k: string,
    ): string | null => {
      if (!dict) return null;
      const strK = String(k);

      if (dict[strK]) return dict[strK];

      const withPrefix = `smartdocs_${strK}`;
      if (dict[withPrefix]) return dict[withPrefix];

      const stripped = strK.replace(/^smartdocs_/, "");
      if (dict[stripped]) return dict[stripped];

      const clean = strK
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "_");
      if (dict[clean]) return dict[clean];

      const cleanWithPrefix = `smartdocs_${clean}`;
      if (dict[cleanWithPrefix]) return dict[cleanWithPrefix];

      return null;
    };

    // 3. Fallback: Active Language -> English -> raw key string
    let text = findKey(langData, key) || findKey(enData, key) || String(key);

    if (variables && text) {
      Object.entries(variables).forEach(([vKey, vVal]) => {
        text = text.replace(new RegExp(`\\{${vKey}\\}`, "g"), String(vVal));
      });
    }

    return text;
  },
}));

export const LanguageProvider: React.FC<{
  app?: AppScope;
  children: ReactNode;
}> = ({ app = "octosuite", children }) => {
  // const [ready, setReady] = useState(true);

  useEffect(() => {
    // let mounted = true;
    useTranslation
      .getState()
      .setApp(app)
      .then(() => {
        // if (mounted) setReady(true);
      })
      .catch((err) => {
        console.warn("LanguageProvider setApp warning:", err);
        // if (mounted) setReady(true);
      });
    return () => {
      // mounted = false;
    };
  }, [app]);

  return <>{children}</>;
};
