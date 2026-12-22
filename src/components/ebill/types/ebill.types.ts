export type LangType = "GERMAN" | "FRENCH" | "ITALIAN" | "ENGLISH";

export type TabType = "DETAILS" | "BRANDING";

export type FinancialFormField = "iban" | "iid" | "currency" | "fileBase64";

export type BillerApiLanguageCode = "ger" | "fre" | "ita" | "eng";

export type BrandingFieldKey =
  | "displayName"
  | "emailAddress"
  | "website"
  | "phone.countryCode"
  | "phone.nationalNumber"
  | "address.streetName"
  | "address.buildingNumber"
  | "address.postalCode"
  | "address.city"
  | "address.countryCode";

export type DynamicAccountFieldKey =
  | `iban_${number}`
  | `iid_${number}`
  | `currency_${number}`
  | `fileBase64_${number}`;

export type BillerApiLocalizedEntry = {
  displayName?: string | null;
  emailAddress?: string | null;
  phone?: {
    countryCode?: number | string | null;
    nationalNumber?: number | string | null;
  } | null;
  website?: string | null;
  address?: {
    streetName?: string | null;
    buildingNumber?: string | null;
    postalCode?: string | null;
    city?: string | null;
    countryCode?: string | null;
  } | null;
  logo?: { url?: string; assetId?: string } | string | null;
  assetId?: string;
};

export type BillerApiLocalizedData = {
  defaultLanguage?: BillerApiLanguageCode;
  ger?: BillerApiLocalizedEntry | null;
  fre?: BillerApiLocalizedEntry | null;
  ita?: BillerApiLocalizedEntry | null;
  eng?: BillerApiLocalizedEntry | null;
};

export interface SampleFilePath {
  bucket: string;
  key: string;
}

export type SampleFilePaths = Record<string, SampleFilePath>;

export type FinancialInterface = {
  accountNumber: any;
  id: string;
  iban: string;
  iid: string;
  currencyCode: string;
  currency: string;
  fileBase64?: string;
  sampleFilePath?: SampleFilePath;
};

export type Account = FinancialInterface;

export type EBillData = {
  legalName: string;
  enterpriseId: string;
  language: string;
  sector: string;
  accounts: Account[];
  localizedData: Record<LangType, Partial<BillerApiLocalizedEntry>>;
  billRecipientSubscriptionStatus: string;
  monthlySubmissionLimit: number;
  billerId?: string | number;
  create_pdf_a3?: string;
  status?: string;
  ebillDirectDebitSupport?: string;
  is_admin?: boolean;
  pending_approval?: boolean;
  sample_file_paths?: SampleFilePaths;
};

export interface EBillConfigurationProps {
  isAdmin?: boolean;
  readOnly?: boolean;
  initialData?: Record<string, any>;
  entityId: string;
  mdm_service_id: number;
  onCancel?: () => void;
  onSubmit?: (data: any) => void;
  onFinish?: () => void;
  onDirtyChange?: (isDirty: boolean) => void;
}

export type EBillStaticField = keyof Pick<
  EBillData,
  | "legalName"
  | "enterpriseId"
  | "language"
  | "sector"
  | "billRecipientSubscriptionStatus"
  | "monthlySubmissionLimit"
  | "create_pdf_a3"
  | "status"
  | "ebillDirectDebitSupport"
>;

export type EBillErrorField =
  EBillStaticField | BrandingFieldKey | DynamicAccountFieldKey;

export type BillerApiResponse = {
  id?: string | number;
  status?: string;
  legalName?: string;
  enterpriseIdentificationNumber?: string;
  enterpriseId?: string;
  billRecipientSubscriptionStatus?: string;
  sectorIds?: string[];
  localizedData?: BillerApiLocalizedData;
  biller_details?: BillerApiResponse & { id?: string | number };
  anomalyConfiguration?: {
    monthlySubmissionLimit?: number;
    [key: string]: any;
  };
  accounts?: Array<{
    iid?: string;
    currencyCode?: string;
    fileBase64?: string;
    accountNumber?: {
      iban?: string;
    };
  }>;
  create_pdf_a3?: string;
  ebillDirectDebitSupport?: string;
  pending_approval?: boolean;
  sample_file_paths?: SampleFilePaths;
};

export type BillerApiPayload = {
  status: string;
  legalName: string;
  enterpriseIdentificationNumber: string;
  billRecipientSubscriptionStatus: string;
  localizedData: {
    defaultLanguage: BillerApiLanguageCode;
    ger: BillerApiLocalizedEntry;
    fre: BillerApiLocalizedEntry;
    ita: BillerApiLocalizedEntry;
    eng: BillerApiLocalizedEntry;
  };
  sectorIds: string[];
  allowedToSubmitDonationInquiries: boolean;
  ebillDirectDebitSupport: string;
  billerDirectSubscriptionSupport: string;
  certificationIds: string[];
  accounts: Array<{
    accountNumber: { iban: string };
    iid: string;
    currencyCode: string;
    fileBase64?: string;
  }>;
  anomalyConfiguration: Record<string, any>;
  create_pdf_a3?: string;
  is_admin?: boolean;
};

export type EBillSettingsResponseItem = {
  id?: number | string;
  settings?: BillerApiResponse | Partial<EBillData>;
  is_active?: boolean;
};
