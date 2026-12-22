// 1. Common & OctoSuite translations
import commonEn from "./locales/common/en.json";
import commonDe from "./locales/common/de.json";
import octoEn from "./locales/octosuite/en.json";
import octoDe from "./locales/octosuite/de.json";
// Helper to handle any module-loader differences
const resolve = (mod: any) => mod?.default || mod;

// 2. Base translations containing common and octosuite keys
export const appTranslations: Record<
  string,
  Record<string, Record<string, string>>
> = {
  octosuite: {
    en: { ...resolve(commonEn), ...resolve(octoEn) },
    de: { ...resolve(commonDe), ...resolve(octoDe) },
  },
  smartdoc: {
    en: { ...resolve(commonEn) },
    de: { ...resolve(commonDe) },
  },
};

// 3. Dynamic loader for OctoSuite (already bundled and ready)
// let octosuiteLoaded = true;
export const loadOctosuiteTranslations = async () => {
  return appTranslations.octosuite;
};

// 4. Dynamic loader for SmartDocs (loaded ONLY when SmartDocs app runs)
let smartdocLoaded = false;
export const loadSmartdocTranslations = async () => {
  if (smartdocLoaded) return appTranslations.smartdoc;

  const [smartdocEn, smartdocDe] = await Promise.all([
    import("./locales/smartdoc/en.json"),
    import("./locales/smartdoc/de.json"),
  ]);

  appTranslations.smartdoc.en = {
    ...resolve(commonEn),
    ...resolve(smartdocEn),
  };
  appTranslations.smartdoc.de = {
    ...resolve(commonDe),
    ...resolve(smartdocDe),
  };

  smartdocLoaded = true;
  return appTranslations.smartdoc;
};

// 5. Unified loader function
export const loadAppTranslations = async (app: "octosuite" | "smartdoc") => {
  if (app === "smartdoc") {
    return loadSmartdocTranslations();
  }
  return loadOctosuiteTranslations();
};

// For backward compatibility with any legacy imports
export const translations = appTranslations.octosuite;
