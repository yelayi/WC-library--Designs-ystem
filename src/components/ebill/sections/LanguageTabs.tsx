import React from "react";
import { useTranslation } from "../../../language/LanguageContext";
import { LangType } from "../types/ebill.types";
import {
  languageTabs,
  languageToTranslationKey,
} from "../constants/ebill.constants";
import { Tabs } from "../../../design-system";

interface LanguageTabsProps {
  activeLang: LangType;
  onTabChange: (lang: LangType) => void;
}

export const LanguageTabs: React.FC<LanguageTabsProps> = ({
  activeLang,
  onTabChange,
}) => {
  const { t } = useTranslation();
  return (
    <Tabs
      variant="segmented"
      aria-label={t("branding")}
      value={activeLang}
      onChange={onTabChange}
      items={languageTabs.map((lang) => ({
        id: lang,
        label: t(languageToTranslationKey[lang]),
      }))}
    />
  );
};

export default LanguageTabs;
