import { useState, useCallback, useEffect } from "react";
import { useTranslation } from "../../../language/LanguageContext";
import {
  Account,
  EBillData,
  TabType,
  LangType,
  EBillStaticField,
  EBillErrorField,
  BillerApiLocalizedEntry,
} from "../types/ebill.types";
import {
  EBILL_TABS,
  DEFAULT_ACTIVE_LANG,
  DEFAULT_EBILL_LANGUAGE,
  DEFAULT_EBILL_SECTOR,
  DEFAULT_ACCOUNT_IID,
  DEFAULT_CURRENCY_CODE,
  DEFAULT_BILL_RECIPIENT_SUBSCRIPTION_STATUS,
  DEFAULT_MONTHLY_SUBMISSION_LIMIT,
  DEFAULT_EBILL_DIRECT_DEBIT_SUPPORT,
  languageTabs,
  brandingFieldPaths,
  ENTERPRISE_ID_NON_ALPHANUMERIC_PATTERN,
  ENTERPRISE_ID_PREFIX,
  ENTERPRISE_ID_MAX_LENGTH,
  ENTERPRISE_ID_DIGIT_LENGTH,
  NON_DIGIT_PATTERN,
} from "../constants/ebill.constants";
import {
  normalizeFieldKey,
  getBrandingFieldKey,
  mapLanguageLabelToTab,
  getValidationErrors,
} from "../utils/ebillValidation";

export const createEmptyAccount = (): Account => ({
  id: crypto.randomUUID(),
  iban: "",
  accountNumber: { iban: "" },
  iid: DEFAULT_ACCOUNT_IID,
  currencyCode: DEFAULT_CURRENCY_CODE,
  currency: DEFAULT_CURRENCY_CODE,
});

export const normalizeEnterpriseId = (value: string): string =>
  value.replaceAll(ENTERPRISE_ID_NON_ALPHANUMERIC_PATTERN, "").toUpperCase();

export const formatEnterpriseIdForDisplay = (value: string): string => {
  const normalizedValue = normalizeEnterpriseId(value);
  if (!normalizedValue.startsWith(ENTERPRISE_ID_PREFIX)) {
    return normalizedValue.slice(0, ENTERPRISE_ID_MAX_LENGTH);
  }

  const digits = normalizedValue
    .slice(ENTERPRISE_ID_PREFIX.length)
    .replaceAll(NON_DIGIT_PATTERN, "")
    .slice(0, ENTERPRISE_ID_DIGIT_LENGTH);
  if (!digits) {
    return ENTERPRISE_ID_PREFIX;
  }

  const groups = [
    digits.slice(0, 3),
    digits.slice(3, 6),
    digits.slice(6, 9),
  ].filter(Boolean);

  return `${ENTERPRISE_ID_PREFIX}-${groups.join(".")}`;
};

export const createEmptyLocalizedEntry =
  (): Partial<BillerApiLocalizedEntry> => ({
    displayName: "",
    emailAddress: "",
    phone: { countryCode: undefined, nationalNumber: undefined },
    website: "",
    address: {
      streetName: "",
      buildingNumber: "",
      postalCode: "",
      city: "",
      countryCode: "",
    },
    logo: undefined,
  });

export const createEmptyLocalizedData = (): Record<
  LangType,
  Partial<BillerApiLocalizedEntry>
> => ({
  GERMAN: createEmptyLocalizedEntry(),
  FRENCH: createEmptyLocalizedEntry(),
  ITALIAN: createEmptyLocalizedEntry(),
  ENGLISH: createEmptyLocalizedEntry(),
});

export const createEmptyFormData = (): EBillData => ({
  legalName: "",
  enterpriseId: "",
  language: DEFAULT_EBILL_LANGUAGE,
  sector: DEFAULT_EBILL_SECTOR,
  accounts: [createEmptyAccount()],
  localizedData: createEmptyLocalizedData(),
  billRecipientSubscriptionStatus: DEFAULT_BILL_RECIPIENT_SUBSCRIPTION_STATUS,
  monthlySubmissionLimit: DEFAULT_MONTHLY_SUBMISSION_LIMIT,
  billerId: undefined,
  create_pdf_a3: "yes",
  ebillDirectDebitSupport: DEFAULT_EBILL_DIRECT_DEBIT_SUPPORT,
});

export const cloneLogo = (
  logo: BillerApiLocalizedEntry["logo"],
): BillerApiLocalizedEntry["logo"] | undefined => {
  if (logo === undefined || logo === null) return undefined;
  if (typeof logo === "string") return logo;
  return { ...logo };
};

export const cloneLocalizedEntry = (
  entry?: Partial<BillerApiLocalizedEntry> | null,
): Partial<BillerApiLocalizedEntry> => ({
  ...entry,
  phone: entry?.phone ? { ...entry.phone } : undefined,
  address: entry?.address ? { ...entry.address } : undefined,
  logo: cloneLogo(entry?.logo),
});

export const useEBillForm = (isAdmin: boolean) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabType>(EBILL_TABS.DETAILS);
  const [activeLang, setActiveLang] = useState<LangType>(DEFAULT_ACTIVE_LANG);
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>(
    {},
  );
  const [dirtyFields, setDirtyFields] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<EBillData>(createEmptyFormData());

  const runValidation = useCallback(
    (
      data: EBillData,
      tab: TabType = activeTab,
      lang: LangType = activeLang,
      touched: Record<string, boolean> = touchedFields,
      dirty: Record<string, boolean> = dirtyFields,
      submit = submitAttempted,
    ) => {
      const newErrors = getValidationErrors({
        data,
        t: t as any,
        activeTab: tab,
        activeLang: lang,
        isAdmin,
        touchedFields: touched,
        dirtyFields: dirty,
        submitAttempted: submit,
      });
      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    },
    [
      t,
      activeTab,
      activeLang,
      isAdmin,
      touchedFields,
      dirtyFields,
      submitAttempted,
    ],
  );

  const getFieldError = useCallback(
    (
      data: EBillData,
      field: string,
      lang?: LangType,
      touched: Record<string, boolean> = touchedFields,
      dirty: Record<string, boolean> = dirtyFields,
      submit = submitAttempted,
    ) => {
      const targetLang = lang ?? activeLang;
      const newErrors = getValidationErrors({
        data,
        t: t as any,
        activeTab,
        activeLang: targetLang,
        isAdmin,
        touchedFields: touched,
        dirtyFields: dirty,
        submitAttempted: submit,
      });
      if (lang) {
        return newErrors[getBrandingFieldKey(targetLang, field)];
      }
      return newErrors[normalizeFieldKey(field)];
    },
    [
      t,
      activeTab,
      activeLang,
      isAdmin,
      touchedFields,
      dirtyFields,
      submitAttempted,
    ],
  );

  const handleFocus = (_field: string) => {
    // Intentionally no-op
  };

  const handleInputChange = (field: EBillStaticField, value: string) => {
    let nextValue: any =
      field === "enterpriseId" ? formatEnterpriseIdForDisplay(value) : value;
    if (field === "monthlySubmissionLimit") {
      nextValue = Number.parseInt(value, 10) || 0;
    }
    const updatedFormData = { ...formData, [field]: nextValue } as EBillData;
    const updatedDirtyFields = { ...dirtyFields, [field]: true };
    setFormData(updatedFormData);
    setDirtyFields((prev) => ({ ...prev, [field]: true }));
    if (field === "language") {
      setActiveLang(mapLanguageLabelToTab(value));
    }
    const fieldError = getFieldError(
      updatedFormData,
      field,
      undefined,
      touchedFields,
      updatedDirtyFields,
    );
    setErrors((prev) => {
      const nextErrors = { ...prev };
      if (fieldError) nextErrors[field as EBillErrorField] = fieldError;
      else delete nextErrors[field as EBillErrorField];
      return nextErrors;
    });
  };

  const handleBlur = (field: string) => {
    const updatedTouchedFields = { ...touchedFields, [field]: true };
    setTouchedFields((prev) => ({ ...prev, [field]: true }));
    const fieldError = getFieldError(
      formData,
      field,
      undefined,
      updatedTouchedFields,
      dirtyFields,
    );
    setErrors((prev) => {
      const nextErrors = { ...prev };
      if (fieldError) nextErrors[field as EBillErrorField] = fieldError;
      else delete nextErrors[field as EBillErrorField];
      return nextErrors;
    });
  };

  const resetBrandingValidationForLanguage = useCallback((lang: LangType) => {
    const brandingKeys = brandingFieldPaths.map((path) =>
      getBrandingFieldKey(lang, path),
    );
    setTouchedFields((prev) => {
      const next = { ...prev };
      brandingKeys.forEach((key) => delete next[key]);
      return next;
    });
    setDirtyFields((prev) => {
      const next = { ...prev };
      brandingKeys.forEach((key) => delete next[key]);
      return next;
    });
    setErrors((prev) => {
      const next = { ...prev };
      brandingKeys.forEach((key) => delete next[key]);
      return next;
    });
  }, []);

  const handleBrandingTabChange = (lang: LangType) => {
    const defaultLang = mapLanguageLabelToTab(formData.language);
    if (lang !== activeLang && activeLang !== defaultLang) {
      resetBrandingValidationForLanguage(activeLang);
    }
    setActiveLang(lang);
  };

  useEffect(() => {
    const defaultLang = mapLanguageLabelToTab(formData.language);
    languageTabs
      .filter((lang) => lang !== defaultLang && lang !== activeLang)
      .forEach((lang) => resetBrandingValidationForLanguage(lang));
  }, [formData.language, activeLang, resetBrandingValidationForLanguage]);

  return {
    formData,
    setFormData,
    errors,
    setErrors,
    touchedFields,
    setTouchedFields,
    dirtyFields,
    setDirtyFields,
    activeTab,
    setActiveTab,
    activeLang,
    setActiveLang,
    submitAttempted,
    setSubmitAttempted,
    runValidation,
    getFieldError,
    handleFocus,
    handleInputChange,
    handleBlur,
    resetBrandingValidationForLanguage,
    handleBrandingTabChange,
  };
};
