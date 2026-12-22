import React from "react";
import { useTranslation } from "../../../language/LanguageContext";
import { Input } from "../../../design-system";
import { LangType } from "../types/ebill.types";
import { languageToTranslationKey } from "../constants/ebill.constants";

interface DisplayNameFieldProps {
  value: string;
  activeLang: LangType;
  onChange: (value: string) => void;
  onBlur: () => void;
  disabled?: boolean;
  error?: string;
}

export const DisplayNameField: React.FC<DisplayNameFieldProps> = ({
  value,
  activeLang,
  onChange,
  onBlur,
  disabled,
  error,
}) => {
  const { t } = useTranslation();
  return (
    <Input
      label={`${t("display_name")} (${t(languageToTranslationKey[activeLang])})`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      error={error}
      disabled={disabled}
      required
      hint={t("ebill_display_name_desc")}
    />
  );
};

export default DisplayNameField;
