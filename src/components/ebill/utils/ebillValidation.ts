import { get } from "lodash";
import { validateField, validateSchema } from "../../../utils/validation";
import {
  eBillBaseSchema,
  eBillAccountSchema,
} from "../../../utils/validationSchemas";
import { EBillData, TabType, LangType } from "../types/ebill.types";
import {
  EBILL_TABS,
  DEFAULT_CURRENCY_CODE,
  brandingValidationSchema,
  LANGUAGE_LABELS,
  MAX_INT32,
} from "../constants/ebill.constants";
import { BillerApiLocalizedEntry } from "../types/ebill.types";

export const hasLocalizedData = (
  entry: Partial<BillerApiLocalizedEntry>,
): boolean => {
  return Boolean(
    entry.displayName?.trim() ||
    entry.emailAddress?.trim() ||
    entry.website?.trim() ||
    String(entry.phone?.countryCode || "").trim() ||
    String(entry.phone?.nationalNumber || "").trim() ||
    entry.address?.streetName?.trim() ||
    entry.address?.buildingNumber?.trim() ||
    entry.address?.postalCode?.trim() ||
    entry.address?.city?.trim() ||
    entry.address?.countryCode?.trim() ||
    entry.logo ||
    entry.assetId,
  );
};

export const normalizeFieldKey = (fieldPath: string): string =>
  fieldPath.replaceAll(".", "_");

export const getBrandingFieldKey = (
  lang: LangType,
  fieldPath: string,
): string => `${lang}_${normalizeFieldKey(fieldPath)}`;

export const mapLanguageLabelToTab = (languageLabel?: string): LangType => {
  switch (languageLabel) {
    case LANGUAGE_LABELS.GERMAN:
      return "GERMAN";
    case LANGUAGE_LABELS.FRENCH:
      return "FRENCH";
    case LANGUAGE_LABELS.ITALIAN:
      return "ITALIAN";
    case LANGUAGE_LABELS.ENGLISH:
    default:
      return "ENGLISH";
  }
};

export interface ValidationOptions {
  data: EBillData;
  t: (key: string, variables?: any) => string;
  activeTab: TabType;
  activeLang: LangType;
  isAdmin: boolean;
  touchedFields?: Record<string, boolean>;
  dirtyFields?: Record<string, boolean>;
  submitAttempted?: boolean;
}

export const getValidationErrors = ({
  data,
  t,
  activeTab,
  activeLang,
  isAdmin,
  touchedFields = {},
  dirtyFields = {},
  submitAttempted = false,
}: ValidationOptions): Record<string, string> => {
  const newErrors: Record<string, string> = {};

  // DETAILS tab validations
  if (activeTab === EBILL_TABS.DETAILS) {
    Object.assign(
      newErrors,
      validateSchema(
        data,
        {
          legalName: eBillBaseSchema.legalName,
          language: eBillBaseSchema.language,
          sector: eBillBaseSchema.sector,
        },
        t,
      ),
    );

    if (data.enterpriseId) {
      // Enterprise ID is optional, but if provided, it must be valid
      const enterpriseError = validateField(
        data.enterpriseId,
        eBillBaseSchema.enterpriseId || [],
        t,
      );
      if (enterpriseError) {
        newErrors.enterpriseId = enterpriseError;
      }
    }

    data.accounts.forEach((fi, index) => {
      const accountErrors = validateSchema(fi, eBillAccountSchema, t);
      Object.entries(accountErrors).forEach(([key, value]) => {
        newErrors[`${key}_${index}`] = value;
      });

      // Custom validation not in schema for currencyCode
      if (fi.currencyCode.toUpperCase() !== DEFAULT_CURRENCY_CODE) {
        // Validate currencyCode
        newErrors[`currency_${index}`] = t("only_chf_allowed");
      }

      // User-side validation: Proof of Authorization file upload is required
      if (!isAdmin) {
        const hasFile = Boolean(fi.fileBase64 || fi.sampleFilePath?.key);
        if (!hasFile) {
          newErrors[`fileBase64_${index}`] =
            t("proof_of_authorization_required") ||
            "Proof of Authorization is required";
        }
      }
    });

    if (isAdmin && !data.billRecipientSubscriptionStatus) {
      const statusError = validateField(
        data.billRecipientSubscriptionStatus,
        eBillBaseSchema.billRecipientSubscriptionStatus || [],
        t,
      );
      if (statusError) {
        newErrors.billRecipientSubscriptionStatus = statusError;
      }
    }

    if (isAdmin) {
      // Validate monthlySubmissionLimit
      const limitNum = data.monthlySubmissionLimit;
      if (typeof limitNum !== "number" || Number.isNaN(limitNum)) {
        newErrors.monthlySubmissionLimit = t("invalid_integer");
      } else if (limitNum < 0) {
        newErrors.monthlySubmissionLimit = t("min_value_0");
      } else if (limitNum > MAX_INT32) {
        newErrors.monthlySubmissionLimit = t("max_value_exceeded");
      }
    }
  }

  // BRANDING tab validations
  if (activeTab === EBILL_TABS.BRANDING) {
    const dataForLang = data.localizedData[activeLang] || {};
    const schema = brandingValidationSchema;
    const defaultLang = mapLanguageLabelToTab(data.language);
    const isDefaultLang = activeLang === defaultLang;

    Object.keys(schema).forEach((fieldPath) => {
      const fieldKey = getBrandingFieldKey(activeLang, fieldPath);
      const rawValue = get(dataForLang, fieldPath);
      const hasInteracted = touchedFields[fieldKey] || dirtyFields[fieldKey];
      const shouldValidate = isDefaultLang || hasInteracted || submitAttempted;

      if (!shouldValidate) {
        return;
      }

      const error = validateField(rawValue, (schema as any)[fieldPath], t);
      if (error) {
        newErrors[fieldKey] = error;
      }
    });

    const phoneCountryCode = get(dataForLang, "phone.countryCode");
    const phoneNumberKey = getBrandingFieldKey(
      activeLang,
      "phone.nationalNumber",
    );
    const phoneHasInteracted =
      touchedFields[phoneNumberKey] || dirtyFields[phoneNumberKey];
    const validatePhoneNumber = isDefaultLang || phoneHasInteracted;

    if (
      phoneCountryCode &&
      !get(dataForLang, "phone.nationalNumber") &&
      validatePhoneNumber
    ) {
      newErrors[phoneNumberKey] = t("required_field");
    }
  }

  return newErrors;
};
