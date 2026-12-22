import {
  EBillData,
  BillerApiResponse,
  BillerApiLanguageCode,
  LangType,
  BillerApiLocalizedEntry,
  BillerApiLocalizedData,
  BillerApiPayload,
} from "../types/ebill.types";
import {
  languageTabs,
  langToApiCode,
  LANGUAGE_LABELS,
} from "../constants/ebill.constants";
import { mapLanguageLabelToTab, hasLocalizedData } from "./ebillValidation";
import {
  createEmptyAccount,
  cloneLocalizedEntry,
  createEmptyLocalizedEntry,
  createEmptyFormData,
  normalizeEnterpriseId,
  formatEnterpriseIdForDisplay,
} from "../hooks/useEBillForm";

export const mapLanguageCodeToLabel = (
  languageCode?: BillerApiLanguageCode,
): string => {
  switch (languageCode) {
    case "ger":
      return LANGUAGE_LABELS.GERMAN;
    case "fre":
      return LANGUAGE_LABELS.FRENCH;
    case "ita":
      return LANGUAGE_LABELS.ITALIAN;
    case "eng":
    default:
      return LANGUAGE_LABELS.ENGLISH;
  }
};

export const mapLangLabelToApiCode = (
  languageLabel: string,
): BillerApiLanguageCode => {
  switch (languageLabel) {
    case LANGUAGE_LABELS.GERMAN:
      return "ger";
    case LANGUAGE_LABELS.FRENCH:
      return "fre";
    case LANGUAGE_LABELS.ITALIAN:
      return "ita";
    case LANGUAGE_LABELS.ENGLISH:
      return "eng";
    default:
      return "eng"; // Default to English
  }
};

export const extractLogoAssetId = (logo: unknown): string => {
  if (!logo) return "";
  if (typeof logo === "string") {
    const trimmed = logo.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      return "";
    }
    return trimmed;
  }
  if (typeof logo !== "object") return "";

  const candidate = logo as Record<string, unknown>;
  const possibleAssetId =
    candidate.assetId || candidate.asset_id || candidate.id;
  return typeof possibleAssetId === "string" ? possibleAssetId : "";
};

export const getLocalizedEntry = (
  localizedData: BillerApiLocalizedData | undefined,
  lang: LangType,
): Partial<BillerApiLocalizedEntry> => {
  const entry = localizedData?.[langToApiCode[lang]];
  return entry && typeof entry === "object" ? cloneLocalizedEntry(entry) : {};
};

export const mergeLocalizedEntry = (
  latestEntry: Partial<BillerApiLocalizedEntry>,
  billerEntry: Partial<BillerApiLocalizedEntry>,
): Partial<BillerApiLocalizedEntry> => {
  const assetId =
    latestEntry.assetId ||
    billerEntry.assetId ||
    extractLogoAssetId(latestEntry.logo) ||
    extractLogoAssetId(billerEntry.logo);
  const mergedPhone = { ...billerEntry.phone, ...latestEntry.phone };
  const mergedAddress = { ...billerEntry.address, ...latestEntry.address };
  const mergedEntry = {
    ...createEmptyLocalizedEntry(),
    ...billerEntry,
    ...latestEntry,
  };

  return {
    ...mergedEntry,
    displayName: mergedEntry.displayName || "",
    emailAddress: mergedEntry.emailAddress || "",
    website: mergedEntry.website || "",
    phone: {
      countryCode: mergedPhone.countryCode ?? undefined,
      nationalNumber: mergedPhone.nationalNumber ?? undefined,
    },
    address: {
      streetName: mergedAddress.streetName || "",
      buildingNumber: mergedAddress.buildingNumber || "",
      postalCode: mergedAddress.postalCode || "",
      city: mergedAddress.city || "",
      countryCode: mergedAddress.countryCode || "",
    },
    logo: assetId ? { assetId } : undefined,
    assetId: assetId || undefined,
  };
};

export const mapBillerResponseToFormData = (
  data?: Partial<EBillData> | BillerApiResponse | Record<string, any> | null,
  isActive?: boolean,
): EBillData => {
  const apiData = (data || {}) as Partial<EBillData> &
    BillerApiResponse & { is_active?: boolean };
  const apiAccounts = Array.isArray(apiData.accounts) ? apiData.accounts : [];
  const formAccounts = Array.isArray((data as Partial<EBillData>)?.accounts)
    ? (data as Partial<EBillData>).accounts
    : [];
  let accounts;
  if (apiAccounts.length > 0) {
    accounts = apiAccounts.map((account) => {
      const iban = account.accountNumber?.iban || "";
      return {
        id: crypto.randomUUID(),
        iban,
        accountNumber: { iban },
        iid: account.iid || "00000",
        currencyCode: account.currencyCode || "CHF",
        currency: account.currencyCode || "CHF",
        sampleFilePath: apiData.sample_file_paths?.[iban],
      };
    });
  } else if (formAccounts && formAccounts.length > 0) {
    accounts = formAccounts.map((account) => ({
      id: account.id || crypto.randomUUID(),
      iban: account.iban || "",
      accountNumber: account.accountNumber || { iban: "" },
      iid: account.iid || "00000",
      currencyCode: account.currencyCode || account.currency || "CHF",
      currency: account.currency || account.currencyCode || "CHF",
    }));
  } else {
    accounts = [createEmptyAccount()];
  }

  const localizedData = languageTabs.reduce(
    (acc, lang) => {
      acc[lang] = mergeLocalizedEntry(
        getLocalizedEntry(apiData.localizedData, lang),
        {},
      );
      return acc;
    },
    {} as Record<LangType, Partial<BillerApiLocalizedEntry>>,
  );
  const defaultLanguage = apiData.localizedData?.defaultLanguage;

  const resolvedActive =
    isActive !== undefined
      ? Boolean(isActive)
      : typeof apiData.is_active === "boolean"
        ? apiData.is_active
        : apiData.status === "ACTIVE";

  return {
    ...createEmptyFormData(),
    legalName: apiData.legalName || "",
    enterpriseId: formatEnterpriseIdForDisplay(
      apiData.enterpriseIdentificationNumber || apiData.enterpriseId || "",
    ),
    language: defaultLanguage
      ? mapLanguageCodeToLabel(defaultLanguage)
      : apiData.language || "English",
    sector: apiData.sectorIds?.[0] || "",
    accounts: accounts.length > 0 ? accounts : [createEmptyAccount()],
    localizedData,
    billRecipientSubscriptionStatus:
      apiData.billRecipientSubscriptionStatus || "ALLOWED",
    monthlySubmissionLimit:
      apiData.anomalyConfiguration?.monthlySubmissionLimit || 100,
    billerId: (apiData as any).id,
    create_pdf_a3: apiData.create_pdf_a3 || "yes",
    status: resolvedActive ? "ACTIVE" : "INACTIVE",
    ebillDirectDebitSupport: apiData.ebillDirectDebitSupport || "ENABLED",
    pending_approval: apiData.pending_approval,
    sample_file_paths: apiData.sample_file_paths,
  };
};

export const mapFormDataToPayload = (
  formData: EBillData,
  isAdmin?: boolean,
): BillerApiPayload => {
  const mapEntry = (
    entry: Partial<BillerApiLocalizedEntry>,
  ): BillerApiLocalizedEntry => {
    const payloadEntry: BillerApiLocalizedEntry = {};

    if (entry.displayName?.trim()) {
      payloadEntry.displayName = entry.displayName.trim();
    }
    if (entry.emailAddress?.trim()) {
      payloadEntry.emailAddress = entry.emailAddress.trim();
    }
    if (entry.website?.trim()) {
      payloadEntry.website = entry.website.trim();
    }

    // Phone: only if both parts are present and non-empty
    if (entry.phone?.countryCode && entry.phone.nationalNumber) {
      payloadEntry.phone = {
        countryCode: entry.phone.countryCode,
        nationalNumber: entry.phone.nationalNumber,
      };
    }

    // Address: build conditionally, only including fields with values
    const address: Partial<NonNullable<BillerApiLocalizedEntry["address"]>> =
      {};
    if (entry.address?.streetName?.trim())
      address.streetName = entry.address.streetName.trim();
    if (entry.address?.buildingNumber?.trim())
      address.buildingNumber = entry.address.buildingNumber.trim();
    if (entry.address?.postalCode?.trim())
      address.postalCode = entry.address.postalCode.trim();
    if (entry.address?.city?.trim()) address.city = entry.address.city.trim();
    if (entry.address?.countryCode?.trim())
      address.countryCode = entry.address.countryCode.trim();

    if (Object.keys(address).length > 0) {
      payloadEntry.address = address;
    }

    // Logo
    const logoAssetId = entry.assetId || extractLogoAssetId(entry.logo);
    if (logoAssetId) {
      payloadEntry.logo = { assetId: logoAssetId };
    }

    return payloadEntry;
  };
  const normalizedId = normalizeEnterpriseId(formData.enterpriseId);
  const payload: any = {
    status: formData.status || "INACTIVE",
    legalName: formData.legalName,
    billRecipientSubscriptionStatus:
      formData.billRecipientSubscriptionStatus || "ALLOWED",
    localizedData: {
      defaultLanguage: mapLangLabelToApiCode(formData.language),
    },
    sectorIds: [formData.sector],
    allowedToSubmitDonationInquiries: false,
    ebillDirectDebitSupport: formData.ebillDirectDebitSupport || "ENABLED",
    billerDirectSubscriptionSupport: "DISABLED",
    certificationIds: [],
    accounts: formData.accounts.map((account) => ({
      accountNumber: {
        iban: account.iban || account.accountNumber?.iban || "",
      },
      iid: account.iid,
      currencyCode: account.currencyCode || account.currency || "CHF",
      ...(account.fileBase64 && { fileBase64: account.fileBase64 }),
    })),
    anomalyConfiguration: {
      monthlySubmissionLimit: formData.monthlySubmissionLimit,
    },
    create_pdf_a3: formData.create_pdf_a3 || "yes",
    is_admin:
      isAdmin !== undefined ? Boolean(isAdmin) : Boolean(formData.is_admin),
  };

  // Add billerId to the payload for update operations, if available
  if (formData.billerId) {
    payload.id = formData.billerId;
  }

  // Only include enterpriseIdentificationNumber if it has a value
  if (normalizedId) {
    payload.enterpriseIdentificationNumber = normalizedId;
  }

  // Only include localized data for languages that have displayName, but always include the default language
  const defaultLang = mapLanguageLabelToTab(formData.language);
  languageTabs.forEach((lang) => {
    const entry = formData.localizedData[lang];
    const shouldInclude = lang === defaultLang || hasLocalizedData(entry);
    if (shouldInclude) {
      payload.localizedData[langToApiCode[lang]] = mapEntry(entry);
    }
  });

  return payload as BillerApiPayload;
};
