// import { create } from "zustand";
// import { translations } from "../data/locales";

// export type Language = 'en' | 'de';

// export type TranslationKeys = keyof typeof translations.en;

// interface LanguageContextType {
//   language: Language;
//   setLanguage: (lang: Language) => void;
//   t: (key: TranslationKeys, variables?: Record<string, any>) => string;
// }

// export const useLanguageStore = create<LanguageContextType>((set) => ({
//   language: 'en',
//   setLanguage: (lang: Language) => set({ language: lang }),
//   t:(key:TranslationKeys,variables?:Record<string, any>)=>{
//     const langData=translations[language] as Record<string,string>;

//     return "hi"

//   }
// }))
