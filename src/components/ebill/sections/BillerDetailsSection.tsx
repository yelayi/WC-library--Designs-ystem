import React from "react";
import { useTranslation } from "../../../language/LanguageContext";
import {
  EBillData,
  BillerApiLanguageCode,
  EBillStaticField,
  FinancialFormField,
} from "../types/ebill.types";
import { Sector } from "../../../services/ebill";
import {
  Alert,
  FormSection,
  Input,
  Select,
  Switch,
} from "../../../design-system";
import {
  NUMERIC_INPUT_PATTERN,
  NON_DIGIT_PATTERN,
} from "../constants/ebill.constants";
import { FinancialInterfacesSection } from "./FinancialInterfacesSection";

import { LegalNameField } from "../fields/LegalNameField";
import { EnterpriseIdField } from "../fields/EnterpriseIdField";
import { SubscriptionStatusField } from "../fields/SubscriptionStatusField";

interface BillerDetailsSectionProps {
  formData: EBillData;
  errors: Record<string, string>;
  shouldShowFieldError: (fieldKey: string) => boolean;
  handleInputChange: (field: EBillStaticField, value: any) => void;
  handleFocus: (field: string) => void;
  handleBlur: (field: string) => void;
  loading: boolean;
  isAdmin: boolean;
  sectors: Sector[];
  activeAppLanguage: string;
  // Financial interface props
  handleFinancialInterfaceChange: (
    index: number,
    field: FinancialFormField,
    value: string,
  ) => void;
  handleFinancialFocus: (index: number, field: FinancialFormField) => void;
  handleFinancialBlur: (index: number, field: FinancialFormField) => void;
  addFinancialInterface: () => void;
  removeFinancialInterface: (index: number) => void;
  isEditEbillDisabled: boolean;
}

const mapActiveLanguageToApiCode = (
  activeLanguage: string,
): BillerApiLanguageCode => {
  switch (activeLanguage.toLowerCase()) {
    case "en":
    case "eng":
    case "english":
      return "eng";
    case "de":
    case "ger":
    case "german":
      return "ger";
    case "fr":
    case "fre":
    case "french":
      return "fre";
    case "it":
    case "ita":
    case "italian":
      return "ita";
    default:
      return "eng"; // Default to English
  }
};

export const BillerDetailsSection: React.FC<BillerDetailsSectionProps> = ({
  formData,
  errors,
  shouldShowFieldError,
  handleInputChange,
  handleFocus,
  handleBlur,
  loading,
  isAdmin,
  sectors,
  activeAppLanguage,
  handleFinancialInterfaceChange,
  handleFinancialFocus,
  handleFinancialBlur,
  addFinancialInterface,
  removeFinancialInterface,
  isEditEbillDisabled,
}) => {
  const { t } = useTranslation();

  const fieldDisabled = loading || isEditEbillDisabled;
  const fieldError = (key: keyof typeof errors & string) =>
    shouldShowFieldError(key) ? errors[key] : undefined;
  const apiLanguage = mapActiveLanguageToApiCode(activeAppLanguage);

  return (
    <div className="space-y-10 animate-in fade-in duration-300">
      {loading && (
        <div
          role="status"
          className="text-xs text-brand-dark dark:text-brand-light-green font-bold animate-pulse"
        >
          {t("biller_loading")}
        </div>
      )}

      <Alert tone="brand" title={t("requirements")}>
        {t("ebill_image_requirements")}
      </Alert>

      <FormSection title={t("biller_details")} columns={3}>
        <LegalNameField
          value={formData.legalName}
          onChange={(value) => handleInputChange("legalName", value)}
          onFocus={() => handleFocus("legalName")}
          onBlur={() => handleBlur("legalName")}
          disabled={fieldDisabled}
          error={errors.legalName}
          showError={shouldShowFieldError("legalName")}
        />
        <EnterpriseIdField
          value={formData.enterpriseId}
          onChange={(value) => handleInputChange("enterpriseId", value)}
          onFocus={() => handleFocus("enterpriseId")}
          onBlur={() => handleBlur("enterpriseId")}
          disabled={fieldDisabled}
          error={errors.enterpriseId}
          showError={shouldShowFieldError("enterpriseId")}
        />
        <Select
          label={t("default_language")}
          required
          tooltip={t("info_default_language")}
          value={formData.language}
          onChange={(e) => handleInputChange("language", e.target.value)}
          onFocus={() => handleFocus("language")}
          onBlur={() => handleBlur("language")}
          disabled={fieldDisabled}
          error={fieldError("language")}
          options={[
            { value: "English", label: t("english") },
            { value: "German", label: t("german") },
            { value: "French", label: t("french") },
            { value: "Italian", label: t("italian") },
          ]}
        />
        <Select
          label={t("sector")}
          required
          tooltip={t("info_sector")}
          value={formData.sector}
          onChange={(e) => handleInputChange("sector", e.target.value)}
          onFocus={() => handleFocus("sector")}
          onBlur={() => handleBlur("sector")}
          disabled={fieldDisabled}
          error={fieldError("sector")}
          placeholder={t("select_sector")}
          options={[
            ...sectors.map((sector) => ({
              value: sector.id,
              label: sector.localizedData?.[apiLanguage]?.name || sector.id,
            })),
            // Keep a value the sector list does not hold (e.g. a biller from Search & Switch) visible.
            ...(formData.sector &&
            !sectors.some((sector) => sector.id === formData.sector)
              ? [{ value: formData.sector, label: formData.sector }]
              : []),
          ]}
        />
        <Select
          label={t("direct_debit_support")}
          tooltip={t("info_eBill_direct_debit")}
          value={formData.ebillDirectDebitSupport || "ENABLED"}
          onChange={(e) =>
            handleInputChange("ebillDirectDebitSupport", e.target.value)
          }
          onFocus={() => handleFocus("ebillDirectDebitSupport")}
          onBlur={() => handleBlur("ebillDirectDebitSupport")}
          disabled={fieldDisabled}
          error={fieldError("ebillDirectDebitSupport")}
          options={[
            { value: "ENABLED", label: t("enabled") || "Enabled" },
            { value: "DISABLED", label: t("disabled") || "Disabled" },
          ]}
        />
        {isAdmin && (
          <>
            <SubscriptionStatusField
              value={formData.billRecipientSubscriptionStatus}
              onChange={(value) =>
                handleInputChange("billRecipientSubscriptionStatus", value)
              }
              onFocus={() => handleFocus("billRecipientSubscriptionStatus")}
              onBlur={() => handleBlur("billRecipientSubscriptionStatus")}
              disabled={fieldDisabled}
              error={errors.billRecipientSubscriptionStatus}
              showError={shouldShowFieldError(
                "billRecipientSubscriptionStatus",
              )}
            />
            <Input
              label={t("monthly_submission_limit")}
              required
              tooltip={t("info_monthly_submission_limit")}
              type="text"
              inputMode="numeric"
              pattern={NUMERIC_INPUT_PATTERN}
              value={formData.monthlySubmissionLimit}
              onChange={(e) =>
                handleInputChange(
                  "monthlySubmissionLimit",
                  e.target.value.replaceAll(NON_DIGIT_PATTERN, ""),
                )
              }
              onFocus={() => handleFocus("monthlySubmissionLimit")}
              onBlur={() => handleBlur("monthlySubmissionLimit")}
              disabled={fieldDisabled}
              error={fieldError("monthlySubmissionLimit")}
            />
            <Switch
              layout="field"
              label={t("status") || "Active Status"}
              tooltip={t("info_status")}
              checked={formData.status === "ACTIVE"}
              onCheckedChange={(value) =>
                handleInputChange("status", value ? "ACTIVE" : "INACTIVE")
              }
              disabled={fieldDisabled}
            />
          </>
        )}
        <Switch
          layout="field"
          label={t("create_pdf_a3") || "Create PDF A3B"}
          tooltip={t("info_create_pdf_a3") || "Create PDF A3B"}
          checked={formData.create_pdf_a3 === "yes"}
          onCheckedChange={(value) =>
            handleInputChange("create_pdf_a3", value ? "yes" : "no")
          }
          disabled={fieldDisabled}
        />
      </FormSection>

      <FinancialInterfacesSection
        formData={formData}
        errors={errors}
        shouldShowFieldError={shouldShowFieldError}
        handleFinancialInterfaceChange={handleFinancialInterfaceChange}
        handleFinancialFocus={handleFinancialFocus}
        handleFinancialBlur={handleFinancialBlur}
        addFinancialInterface={addFinancialInterface}
        removeFinancialInterface={removeFinancialInterface}
        loading={loading}
        isEditEbillDisabled={isEditEbillDisabled}
        isAdmin={isAdmin}
      />
    </div>
  );
};

export default BillerDetailsSection;
