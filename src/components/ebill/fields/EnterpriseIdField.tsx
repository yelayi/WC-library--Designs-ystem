import React from "react";
import { useTranslation } from "../../../language/LanguageContext";
import { Input } from "../../../design-system";

interface EnterpriseIdFieldProps {
  value: string;
  onChange: (value: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  disabled?: boolean;
  error?: string;
  showError?: boolean;
}

export const EnterpriseIdField: React.FC<EnterpriseIdFieldProps> = ({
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
      label={t("enterprise_id")}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onFocus={onFocus}
      onBlur={onBlur}
      disabled={disabled}
      placeholder={t("enter_enterprise_id")}
      error={showError ? error : undefined}
      tooltip={t("info_enterprise_id")}
    />
  );
};

export default EnterpriseIdField;
