import apiClient from "../api";

export interface FetchPartnersParams {
  partnerName?: string;
  page?: number;
  limit?: number;
}

export const fetchPartners = async (params?: FetchPartnersParams) => {
  return await apiClient.get(`/settings/print/partners`, {
    params: {
      partner_name: params?.partnerName,
      page: params?.page,
      limit: params?.limit,
    },
  });
};
