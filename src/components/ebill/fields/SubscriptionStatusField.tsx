import React from "react";
import { useTranslation } from "../../../language/LanguageContext";
import { Select } from "../../../design-system";
import { BILL_RECIPIENT_SUBSCRIPTION_STATUSES } from "../constants/ebill.constants";

interface SubscriptionStatusFieldProps {
  value: string;
  onChange: (value: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  disabled?: boolean;
  error?: string;
  showError?: boolean;
}

export const SubscriptionStatusField: React.FC<
  SubscriptionStatusFieldProps
> = ({ value, onChange, onFocus, onBlur, disabled, error, showError }) => {
  const { t } = useTranslation();
  return (
    <Select
      label={t("subscription_status")}
      required
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onFocus={onFocus}
      onBlur={onBlur}
      disabled={disabled}
      error={showError ? error : undefined}
      tooltip={t("info_subscription_status")}
    >
      <option value={BILL_RECIPIENT_SUBSCRIPTION_STATUSES.ALLOWED}>
        {t("allowed")}
      </option>
      <option value={BILL_RECIPIENT_SUBSCRIPTION_STATUSES.NOT_ALLOWED}>
        {t("not_allowed")}
      </option>
    </Select>
  );
};

export default SubscriptionStatusField;
