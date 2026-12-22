import React from "react";
import { useTranslation } from "../../../language/LanguageContext";
import { EBillData, FinancialFormField } from "../types/ebill.types";
import { FinancialInterfaceFields } from "../fields/FinancialInterfaceFields";
import { type } from "../../../design-system";

interface FinancialInterfacesSectionProps {
  formData: EBillData;
  errors: Record<string, string>;
  shouldShowFieldError: (fieldKey: string) => boolean;
  handleFinancialInterfaceChange: (
    index: number,
    field: FinancialFormField,
    value: string,
  ) => void;
  handleFinancialFocus: (index: number, field: FinancialFormField) => void;
  handleFinancialBlur: (index: number, field: FinancialFormField) => void;
  addFinancialInterface: () => void;
  removeFinancialInterface: (index: number) => void;
  loading: boolean;
  isEditEbillDisabled: boolean;
  isAdmin?: boolean;
}

export const FinancialInterfacesSection: React.FC<
  FinancialInterfacesSectionProps
> = ({
  formData,
  errors,
  shouldShowFieldError,
  handleFinancialInterfaceChange,
  handleFinancialFocus,
  handleFinancialBlur,
  addFinancialInterface,
  removeFinancialInterface,
  loading,
  isEditEbillDisabled,
  isAdmin,
}) => {
  const { t } = useTranslation();

  return (
    <section className="space-y-5 pb-4">
      <h3 className={type.overline}>{t("financial_interface")}</h3>
      <div className="space-y-6">
        {formData.accounts.map((fi, index) => {
          // Precompute keys
          const ibanKey = `iban_${index}`;
          const iidKey = `iid_${index}`;
          const currencyKey = `currency_${index}`;
          const fileKey = `fileBase64_${index}`;

          return (
            <FinancialInterfaceFields
              key={fi.id}
              account={fi}
              index={index}
              totalAccounts={formData.accounts.length}
              ibanError={errors[ibanKey]}
              iidError={errors[iidKey]}
              currencyError={errors[currencyKey]}
              fileError={errors[fileKey]}
              showIbanError={shouldShowFieldError(ibanKey)}
              showIidError={shouldShowFieldError(iidKey)}
              showCurrencyError={shouldShowFieldError(currencyKey)}
              showFileError={shouldShowFieldError(fileKey)}
              handleFinancialInterfaceChange={handleFinancialInterfaceChange}
              handleFinancialFocus={handleFinancialFocus}
              handleFinancialBlur={handleFinancialBlur}
              addFinancialInterface={addFinancialInterface}
              removeFinancialInterface={removeFinancialInterface}
              loading={loading}
              isEditEbillDisabled={isEditEbillDisabled}
              isAdmin={isAdmin}
            />
          );
        })}
      </div>
    </section>
  );
};

export default FinancialInterfacesSection;
