import { rules } from "../../../utils/validation";

export const EBILL_TABS = {
  DETAILS: "DETAILS",
  BRANDING: "BRANDING",
} as const;

export const LANGUAGE_LABELS = {
  GERMAN: "German",
  FRENCH: "French",
  ITALIAN: "Italian",
  ENGLISH: "English",
} as const;

export const languageToTranslationKey = {
  GERMAN: "german",
  FRENCH: "french",
  ITALIAN: "italian",
  ENGLISH: "english",
} as const;

export const languageTabs = ["GERMAN", "FRENCH", "ITALIAN", "ENGLISH"] as const;

export const langToApiCode = {
  GERMAN: "ger",
  FRENCH: "fre",
  ITALIAN: "ita",
  ENGLISH: "eng",
} as const;

export const DEFAULT_EBILL_LANGUAGE = LANGUAGE_LABELS.ENGLISH;
export const DEFAULT_ACTIVE_LANG = "ENGLISH";
export const DEFAULT_EBILL_SECTOR = "";
export const DEFAULT_ACCOUNT_IID = "00000";
export const DEFAULT_CURRENCY_CODE = "CHF";
export const DEFAULT_BILL_RECIPIENT_SUBSCRIPTION_STATUS = "ALLOWED";
export const DEFAULT_MONTHLY_SUBMISSION_LIMIT = 100;
export const EBILL_CHANNEL_TYPE = "ebill";
export const EBILL_STATUS_ACTIVE = "ACTIVE";
export const EBILL_DIRECT_DEBIT_SUPPORT_ENABLED = "ENABLED";
export const EBILL_DIRECT_DEBIT_SUPPORT_DISABLED = "DISABLED";
export const DEFAULT_EBILL_DIRECT_DEBIT_SUPPORT =
  EBILL_DIRECT_DEBIT_SUPPORT_ENABLED;
export const BILLER_DIRECT_SUBSCRIPTION_SUPPORT_DISABLED = "DISABLED";
export const ALLOWED_TO_SUBMIT_DONATION_INQUIRIES_DEFAULT = false;
export const DEFAULT_CERTIFICATION_IDS = [] as const;

export const BILL_RECIPIENT_SUBSCRIPTION_STATUSES = {
  ALLOWED: "ALLOWED",
  NOT_ALLOWED: "NOT ALLOWED",
} as const;

export const DEFAULT_LOGO_PREVIEW_URLS = {
  GERMAN: "",
  FRENCH: "",
  ITALIAN: "",
  ENGLISH: "",
} as const;

export const SUPPORTED_BRANDING_COUNTRIES = ["LI", "CH"] as const;
export const EBILL_LOGO_FILE_ACCEPT = "image/png,image/jpeg,image/jpg";
export const NUMERIC_INPUT_PATTERN = "[0-9]*";
export const BASE_DETAIL_FIELD_KEYS = [
  "legalName",
  "enterpriseId",
  "language",
  "sector",
  "ebillDirectDebitSupport",
] as const;
export const ADMIN_DETAIL_FIELD_KEYS = [
  "billRecipientSubscriptionStatus",
  "monthlySubmissionLimit",
] as const;
export const FINANCIAL_INTERFACE_FIELD_KEYS = [
  "iban",
  "iid",
  "currency",
  "fileBase64",
] as const;

export const DEFAULT_SAVE_EBILL_SETTINGS_ERROR =
  "failed_to_save_ebill_settings";
export const DEFAULT_UPLOAD_LOGO_ERROR = "failed_to_upload_logo";

export const ENTERPRISE_ID_PREFIX = "CHE";
export const ENTERPRISE_ID_MAX_LENGTH = 12;
export const ENTERPRISE_ID_DIGIT_LENGTH = 9;
export const MIN_PHONE_NUMBER_DIGITS = 8;
export const ENTERPRISE_ID_NON_ALPHANUMERIC_PATTERN = /[^A-Za-z0-9]/g;
export const NON_DIGIT_PATTERN = /\D/g;
export const HTTP_URL_PATTERN = /^https?:\/\//i;
export const HTTPS_URL_PATTERN = /^https:\/\/.+$/;
export const WEBSITE_PATTERN = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;
export const PHONE_COUNTRY_CODE_PATTERN = /^(?:41|423)$/;
export const PHONE_NUMBER_PATTERN = /^(?=.*\d)[-+()0-9]+$/;
export const POSTAL_CODE_PATTERN = /^([1-9]\d{3}|\d{5}|[1-9]\d{5})$/;
export const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/;
export const EBILL_TEXT_PATTERN =
  /^[\u0020-\u007E\u0085\u00A0-\uD7FF\uE000-\uFDCF\uFDF0-\uFFFD]*$/;
export const CITY_PATTERN = EBILL_TEXT_PATTERN;
export const STREET_NAME_PATTERN = EBILL_TEXT_PATTERN;
export const DISPLAY_NAME_PATTERN = EBILL_TEXT_PATTERN;
export const BUILDING_NUMBER_PATTERN = /^[\w/ -]*$/;
export const FINANCIAL_FIELD_KEY_PATTERN =
  /^(iban|iid|currency|fileBase64)_(\d+)$/;
export const MAX_INT32 = 2147483647;

export const brandingValidationSchema = {
  displayName: [
    rules.required(),
    rules.maxLength(100),
    rules.pattern(
      DISPLAY_NAME_PATTERN,
      "invalid_format",
      "Invalid characters in display name",
    ),
  ],
  emailAddress: [rules.email(), rules.maxLength(256)],
  website: [
    rules.maxLength(1000),
    rules.pattern(
      WEBSITE_PATTERN,
      "invalid_format",
      "Invalid website URL format",
    ),
  ],
  "phone.countryCode": [
    rules.pattern(
      PHONE_COUNTRY_CODE_PATTERN,
      "invalid_format",
      "Must be 41 or 423",
    ),
  ],
  "phone.nationalNumber": [
    rules.pattern(PHONE_NUMBER_PATTERN, "invalid_phone_number_format"),
    rules.minDigits(
      MIN_PHONE_NUMBER_DIGITS,
      "phone_number_min_length",
      "Phone number must be at least 8 digits",
    ),
  ],
  "address.streetName": [
    rules.required(),
    rules.maxLength(70),
    rules.pattern(
      STREET_NAME_PATTERN,
      "invalid_format",
      "Invalid characters in street name",
    ),
  ],
  "address.buildingNumber": [
    rules.maxLength(16),
    rules.pattern(
      BUILDING_NUMBER_PATTERN,
      "invalid_format",
      "Invalid building number format",
    ),
  ],
  "address.postalCode": [
    rules.required(),
    rules.maxLength(9),
    rules.pattern(POSTAL_CODE_PATTERN, "invalid_format"),
  ],
  "address.city": [
    rules.required(),
    rules.maxLength(35),
    rules.pattern(CITY_PATTERN, "invalid_format", "Invalid characters in city"),
  ],
  "address.countryCode": [
    rules.required(),
    rules.pattern(
      COUNTRY_CODE_PATTERN,
      "invalid_format",
      "Must be 2-letter country code",
    ),
  ],
};

export const brandingFieldPaths = [
  "displayName",
  "emailAddress",
  "website",
  "phone.countryCode",
  "phone.nationalNumber",
  "address.streetName",
  "address.buildingNumber",
  "address.postalCode",
  "address.city",
  "address.countryCode",
] as const;
