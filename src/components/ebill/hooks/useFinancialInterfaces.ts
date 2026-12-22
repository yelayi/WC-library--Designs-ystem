import { useCallback } from "react";
import {
  EBillData,
  FinancialFormField,
  DynamicAccountFieldKey,
  // EBillErrorField,
  LangType,
  TabType,
} from "../types/ebill.types";
import { FINANCIAL_FIELD_KEY_PATTERN } from "../constants/ebill.constants";
import { createEmptyAccount } from "./useEBillForm";

export const reindexFinancialFieldState = <T extends string | boolean>(
  state: Partial<Record<string, T>>,
  removedIndex: number,
): Record<string, T> => {
  const regex = FINANCIAL_FIELD_KEY_PATTERN;
  return Object.entries(state).reduce(
    (acc, [key, value]) => {
      const match = regex.exec(key);

      if (!match) {
        acc[key] = value as T;
        return acc;
      }

      const currentIndex = Number(match[2]);

      if (currentIndex === removedIndex) {
        return acc;
      }

      const nextKey =
        currentIndex > removedIndex ? `${match[1]}_${currentIndex - 1}` : key;

      acc[nextKey] = value as T;
      return acc;
    },
    {} as Record<string, T>,
  );
};

export const useFinancialInterfaces = (
  formData: EBillData,
  setFormData: React.Dispatch<React.SetStateAction<EBillData>>,
  touchedFields: Record<string, boolean>,
  setTouchedFields: React.Dispatch<
    React.SetStateAction<Record<string, boolean>>
  >,
  dirtyFields: Record<string, boolean>,
  setDirtyFields: React.Dispatch<React.SetStateAction<Record<string, boolean>>>,
  setErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>,
  getFieldError: (
    data: EBillData,
    field: string,
    lang?: LangType,
    touched?: Record<string, boolean>,
    dirty?: Record<string, boolean>,
    submit?: boolean,
  ) => string | undefined,
  runValidation: (
    data: EBillData,
    tab?: TabType,
    lang?: LangType,
    touched?: Record<string, boolean>,
    dirty?: Record<string, boolean>,
    submit?: boolean,
  ) => boolean,
) => {
  const handleFinancialFocus = useCallback(
    (_index: number, _field: FinancialFormField) => {
      // Intentionally no-op
    },
    [],
  );

  const handleFinancialBlur = useCallback(
    (index: number, field: FinancialFormField) => {
      const fieldKey: DynamicAccountFieldKey = `${field}_${index}`;
      const iidFieldKey: DynamicAccountFieldKey = `iid_${index}`;

      const updatedTouchedFields = { ...touchedFields, [fieldKey]: true };
      if (field === "iban") {
        updatedTouchedFields[iidFieldKey] = true;
      }

      setTouchedFields((prev) => {
        const next = { ...prev, [fieldKey]: true };
        if (field === "iban") {
          next[iidFieldKey] = true;
        }
        return next;
      });

      const fieldError = getFieldError(
        formData,
        fieldKey,
        undefined,
        updatedTouchedFields,
        dirtyFields,
      );

      const iidError =
        field === "iban"
          ? getFieldError(
              formData,
              iidFieldKey,
              undefined,
              updatedTouchedFields,
              dirtyFields,
            )
          : undefined;

      setErrors((prev) => {
        const nextErrors = { ...prev };
        if (fieldError) nextErrors[fieldKey] = fieldError;
        else delete nextErrors[fieldKey];

        if (field === "iban") {
          if (iidError) nextErrors[iidFieldKey] = iidError;
          else delete nextErrors[iidFieldKey];
        }

        return nextErrors;
      });
    },
    [
      formData,
      touchedFields,
      dirtyFields,
      getFieldError,
      setTouchedFields,
      setErrors,
    ],
  );

  const handleFinancialInterfaceChange = useCallback(
    (index: number, field: FinancialFormField, value: string) => {
      setFormData((prevFormData) => {
        const newAccounts = [...prevFormData.accounts];
        const updatedAccount = {
          ...newAccounts[index],
          [field]: value,
        };

        if (field === "iban") {
          updatedAccount.accountNumber = { iban: value };
          updatedAccount.iid = value.length >= 9 ? value.substring(4, 9) : "";
        } else if (field === "currency") {
          updatedAccount.currencyCode = value;
        } else if (field === "fileBase64") {
          updatedAccount.sampleFilePath = undefined;
        }

        newAccounts[index] = updatedAccount;
        return { ...prevFormData, accounts: newAccounts };
      });

      // Compute synchronous local state for validation
      const syncAccounts = [...formData.accounts];
      const syncAccount = { ...syncAccounts[index], [field]: value };
      if (field === "iban") {
        syncAccount.accountNumber = { iban: value };
        syncAccount.iid = value.length >= 9 ? value.substring(4, 9) : "";
      } else if (field === "currency") {
        syncAccount.currencyCode = value;
      } else if (field === "fileBase64") {
        syncAccount.sampleFilePath = undefined;
      }
      syncAccounts[index] = syncAccount;
      const updatedFormDataForValidation: EBillData = {
        ...formData,
        accounts: syncAccounts,
      };

      const fieldKey: DynamicAccountFieldKey = `${field}_${index}`;
      const iidFieldKey: DynamicAccountFieldKey = `iid_${index}`;

      const updatedDirtyFields = { ...dirtyFields, [fieldKey]: true };
      if (field === "iban") {
        updatedDirtyFields[iidFieldKey] = true;
      }

      setDirtyFields((prev) => {
        const next = { ...prev, [fieldKey]: true };
        if (field === "iban") {
          next[iidFieldKey] = true;
        }
        return next;
      });

      const fieldError = getFieldError(
        updatedFormDataForValidation,
        fieldKey,
        undefined,
        touchedFields,
        updatedDirtyFields,
      );

      const iidError =
        field === "iban"
          ? getFieldError(
              updatedFormDataForValidation,
              iidFieldKey,
              undefined,
              touchedFields,
              updatedDirtyFields,
            )
          : undefined;

      setErrors((prev) => {
        const nextErrors = { ...prev };
        if (fieldError) nextErrors[fieldKey] = fieldError;
        else delete nextErrors[fieldKey];

        if (field === "iban") {
          if (iidError) nextErrors[iidFieldKey] = iidError;
          else delete nextErrors[iidFieldKey];
        }

        return nextErrors;
      });
    },
    [
      formData,
      dirtyFields,
      touchedFields,
      getFieldError,
      setFormData,
      setDirtyFields,
      setErrors,
    ],
  );

  const addFinancialInterface = useCallback(() => {
    const newAccounts = [...formData.accounts, createEmptyAccount()];
    const updatedFormData = { ...formData, accounts: newAccounts };
    setFormData(updatedFormData);
    setTouchedFields((prev) => ({
      ...prev,
      [`iban_${newAccounts.length - 1}`]: true,
      [`iid_${newAccounts.length - 1}`]: true,
      [`currency_${newAccounts.length - 1}`]: true,
      [`fileBase64_${newAccounts.length - 1}`]: true,
    }));
    runValidation(updatedFormData);
  }, [formData, runValidation, setFormData, setTouchedFields]);

  const removeFinancialInterface = useCallback(
    (index: number) => {
      const newAccounts = formData.accounts.filter((_, i) => i !== index);
      const updatedFormData = { ...formData, accounts: newAccounts };
      setFormData(updatedFormData);
      setTouchedFields((prev) => reindexFinancialFieldState(prev, index));
      setErrors((prev) => reindexFinancialFieldState(prev, index));
      runValidation(updatedFormData);
    },
    [formData, runValidation, setFormData, setTouchedFields, setErrors],
  );

  return {
    handleFinancialFocus,
    handleFinancialBlur,
    handleFinancialInterfaceChange,
    addFinancialInterface,
    removeFinancialInterface,
  };
};
