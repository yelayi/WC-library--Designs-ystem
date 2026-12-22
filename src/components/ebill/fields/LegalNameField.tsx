import React from "react";
import { useTranslation } from "../../../language/LanguageContext";
import { Input } from "../../../design-system";

interface LegalNameFieldProps {
  value: string;
  onChange: (value: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  disabled?: boolean;
  error?: string;
  showError?: boolean;
}

export const LegalNameField: React.FC<LegalNameFieldProps> = ({
  value,
  onChange,
  onFocus,
  onBlur,
  disabled,
  error,
  showError,
}) => {
  const { t } = useTranslation();
  return (
    <Input
      label={t("legal_name")}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onFocus={onFocus}
      onBlur={onBlur}
      disabled={disabled}
      required
      error={showError ? error : undefined}
      tooltip={t("info_legal_name")}
    />
  );
};

export default LegalNameField;
