import apiClient from "./api";
import { fetchApi, ApiResponse, resolveApiUrl } from "./apiClient";

export interface PrintConfigData {
  paperSize: string;
  paperWeight: string;
  paperType: string;
  colorEnabled: boolean;
  doubleSided: boolean;
  orientation: string;
  envelopeType: string;
  windowPos: string;
  customWindow: boolean;
  prePrintedLogo: boolean;
  insertAddDocs: boolean;
  postageService: string;
  rrn: string;
  addressLine1: string;
  addressLine2: string;
  streetName: string;
  streetNumber: string;
  postalCode: string;
  countryCode: string;
  city: string;
}

export const getPrintConfig = async (
  apiUrl?: string,
): Promise<ApiResponse<PrintConfigData>> => {
  const resolvedApiUrl = resolveApiUrl(apiUrl);
  if (!resolvedApiUrl) {
    return new Promise((resolve) =>
      setTimeout(
        () =>
          resolve({
            data: {
              paperSize: "Letter",
              paperWeight: "80",
              paperType: "White",
              colorEnabled: false,
              doubleSided: false,
              orientation: "Landscape",
              envelopeType: "C5",
              windowPos: "Right",
              customWindow: true,
              prePrintedLogo: true,
              insertAddDocs: false,
              postageService: "B2",
              rrn: "234324345",
              addressLine1: "rfdfvbhfghfg",
              addressLine2: "weeeee",
              streetName: "teststreet",
              streetNumber: "1215",
              postalCode: "1221423",
              countryCode: "DE",
              city: "test city",
            },
            error: null,
          }),
        600,
      ),
    );
  }
  return fetchApi<PrintConfigData>(`${resolvedApiUrl}/print/config`);
};

export const createPrintConfig = async (data: any) => {
  return apiClient.post("/settings/mdm-services/settings", data);
};

export const fetchPrintConfig = (
  mdm_entity_id: string,
  mdm_service_id: string,
) => {
  return apiClient.get(
    `/settings/mdm-services/settings/by-entity/${mdm_entity_id}/service/${mdm_service_id}`,
  );
};

export const updatePrintConfig = (settings_id: string, payload: any) => {
  return apiClient.put(
    `/settings/mdm-services/settings/${settings_id}`,
    payload,
  );
};
