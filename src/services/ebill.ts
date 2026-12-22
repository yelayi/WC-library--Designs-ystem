// import axios from "axios";
import apiClient from "./api";

const endpointBase = "/ebill/api";

export interface SectorLocalizedData {
  name: string;
}

export interface Sector {
  id: string;
  localizedData: {
    ger?: SectorLocalizedData;
    fre?: SectorLocalizedData;
    ita?: SectorLocalizedData;
    eng?: SectorLocalizedData;
  };
}

export interface EBillAssetUploadResponse {
  assetId?: string;
  id?: string;
  url?: string;
  href?: string;
  publicUrl?: string;
  downloadUrl?: string;
  signedUrl?: string;
  data?: EBillAssetUploadResponse;
}

export interface AttachBillerAssetOptions {
  language?: string;
}

const readProblemDetailField = (
  detail: unknown,
  field: string,
): string | undefined => {
  if (!detail) return undefined;

  if (typeof detail === "object" && detail !== null) {
    const value = (detail as Record<string, unknown>)[field];
    return typeof value === "string" ? value : undefined;
  }

  if (typeof detail !== "string") return undefined;

  const escapedField = field.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = detail.match(
    new RegExp(`['"]${escapedField}['"]\\s*:\\s*(['"])(.*?)\\1`, "s"),
  );
  return match?.[2];
};

export const getEBillProblemDetails = (
  error: any,
): {
  type?: string;
  detail?: string;
  title?: string;
  technicalReason?: string;
} => {
  const apiDetail = error?.response?.data?.detail;
  return {
    type: readProblemDetailField(apiDetail, "type"),
    detail: readProblemDetailField(apiDetail, "detail"),
    title: readProblemDetailField(apiDetail, "title"),
    technicalReason: readProblemDetailField(apiDetail, "technicalReason"),
  };
};

/**
 * Load available sectors for eBill configuration
 */
export const loadSectors = async (): Promise<Sector[]> => {
  const response = await apiClient.get(`${endpointBase}/sectors`);
  return Array.isArray(response.data)
    ? response.data
    : response.data?.data || [];
};

/**
 * Fetch a biller asset as binary content so it can be rendered locally in the UI.
 */
export const getBillerAsset = async (
  billerId: string | number,
  assetId: string,
): Promise<Blob> => {
  const response = await apiClient.get(
    `${endpointBase}/billers/${billerId}/assets/${assetId}`,
    {
      responseType: "blob",
    },
  );

  return response.data;
};

/**
 * Upload/replace an existing localized biller asset.
 */
export const attachBillerAsset = async (
  billerId: string | number,
  assetId: string,
  file: File,
  options: AttachBillerAssetOptions = {},
): Promise<EBillAssetUploadResponse> => {
  const formData = new FormData();
  formData.append("file", file);

  if (options.language) {
    formData.append("language", options.language);
  }

  const response = await apiClient.put(
    `${endpointBase}/billers/${billerId}/assets/${assetId}`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return response.data?.data || response.data || {};
};

export const deleteBillerAsset = async (
  billerId: string | number,
  assetId: string,
) => {
  return apiClient.delete(
    `${endpointBase}/billers/${billerId}/assets/${assetId}`,
  );
};

export interface DirectDebitPayload {
  emailAddress?: string;
  billRecipientId?: string;
  enterpriseIdentificationNumber?:string
}

export interface BillRecipientRequest {
  // id: string;
  billRecipientIdentification: {
    emailAddress?: string;
    billRecipientId?: string;
    // enterpriseIdentificationNumber: string;
    // birthDate: string;
    // postalCode: string;
  };
  currencyCode: string;
  chargebackMode: string;
  additionalProp1?: Record<string, unknown>;
}

export const getDirectDebitSearchList = async (
  biller_id: string,
  payload: DirectDebitPayload[],
) => {
  const updatedPayload = {
    items: payload
  };
  return apiClient.post(
    `/ebill/api/billers/${biller_id}/bill-recipients/search`,
    updatedPayload,
  );
};

export const postDirectDebitRequest = async (
  biller_id: string,
  payload: BillRecipientRequest,
) => {
  return apiClient.post(
    `/ebill/api/billers/${biller_id}/ebill-direct-debit-proposal`,
    payload,
  );
};

export const getDirectDebitSubscribeData = async (
  biller_id: string,
  skip: number = 0,
  limit: number = 10,
) => {
  const biller = biller_id || "BIID0000148356";
  // return axios.get(`http://192.168.2.64:8000/subscriptions/biller/${biller}?skip=${skip}&limit=${limit}`);
  return apiClient.get(
    `/ebillregistry/subscriptions/biller/${biller}?skip=${skip}&limit=${limit}`,
  );
};
