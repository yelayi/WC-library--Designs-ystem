// import { translations } from '../data/locales';

// export const useTranslation = (providedT?: (key: string) => string, language: string = 'en') => {
//   const t = providedT || ((key: string) => {
//     // Cast language to keyof typeof translations, defaulting to 'en' if invalid
//     const langDict = translations[language as keyof typeof translations] || translations['en'];
//     // Return translation if exists, otherwise fallback to key
//     return (langDict as Record<string, string>)[key] || key;
//   });

//   return { t, language };
// };
