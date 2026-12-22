import apiClient from "./api";
import {
  BillerApiPayload,
  BillerApiResponse,
} from "../components/ebill/types/ebill.types";

const serviceBase = "/settings";
const mdmSettingsBase = "/mdm-services/settings";

const mdmSettingsEndpoint = `${serviceBase}${mdmSettingsBase}`;
const channelsSettingsEndpoint = `${serviceBase}/channels/settings`;
const channelsByEntityEndpoint = `${serviceBase}/channels/by-entity`;

export interface EBillSettingsResponse {
  id?: number | string;
  settings?: BillerApiResponse | Partial<any>;
}

export interface EBillSettingsListResponse {
  data?: EBillSettingsResponse[];
  detail?: {
    code?: string;
    message?: string;
  };
  code?: number;
}

/**
 * Load eBill settings for a specific entity and service
 */
export const loadEBillSettings = async (
  entityId: string,
  mdm_service_id: number,
): Promise<EBillSettingsListResponse> => {
  const response = await apiClient.get(
    `${mdmSettingsEndpoint}/by-entity/${entityId}/service/${mdm_service_id}`,
  );
  return response.data;
};
/**
 * Update existing eBill settings
 */
export const updateEBillSettings = async (
  settingsId: string | number,
  billerData: BillerApiPayload,
  mdm_service_id: number,
  entityId: string,
  isAdmin?: boolean,
): Promise<void> => {
  const adminFlag =
    isAdmin !== undefined ? Boolean(isAdmin) : Boolean(billerData.is_admin);
  await apiClient.put(`${mdmSettingsEndpoint}/${settingsId}`, {
    settings: {
      ...billerData,
      is_admin: adminFlag,
    },
    mdm_service_id,
    mdm_entity_id: entityId,
    is_admin: adminFlag,
    is_active: billerData.status === "ACTIVE",
  });
};

/**
 * Create new eBill settings
 */
export const createEBillSettings = async (
  billerData: BillerApiPayload,
  mdm_service_id: number,
  entityId: string,
  type: string,
  isAdmin: boolean = false,
): Promise<void> => {
  const adminFlag =
    isAdmin !== undefined ? Boolean(isAdmin) : Boolean(billerData.is_admin);
  await apiClient.post(`${mdmSettingsEndpoint}`, {
    settings: {
      ...billerData,
      is_admin: adminFlag,
    },
    mdm_service_id,
    mdm_entity_id: entityId,
    type,
    is_active: adminFlag ? billerData.status === "ACTIVE" : false,
    is_admin: adminFlag,
  });
};

export const updateChannelSettings = async (
  internalChannelId: number | string,
  settings: any,
  mdm_channel_id: number | string | undefined,
  entityId: string | undefined,
  isActive?: boolean,
): Promise<void> => {
  await apiClient.put(`${channelsSettingsEndpoint}/${internalChannelId}`, {
    settings,
    mdm_channel_id,
    mdm_entity_id: entityId,
    ...(isActive !== undefined && { is_active: isActive }),
  });
};

export const createChannelSettings = async (
  settings: any,
  mdm_channel_id: number | string | undefined,
  entityId: string | undefined,
  type: string | undefined,
  isActive: boolean,
): Promise<void> => {
  await apiClient.post(`${channelsSettingsEndpoint}`, {
    settings,
    mdm_channel_id,
    mdm_entity_id: entityId,
    type,
    is_active: isActive,
  });
};

export const loadChannelSettings = async (entityId: string): Promise<any> => {
  const response = await apiClient.get(
    `${channelsByEntityEndpoint}/${entityId}/settings`,
  );
  return response.data;
};
export const loadMDMSettings = async (
  entityId: string,
  serviceId?: string,
): Promise<any> => {
  const url = serviceId
    ? `${mdmSettingsEndpoint}/by-entity/${entityId}/service/${serviceId}`
    : `${mdmSettingsEndpoint}/by-entity/${entityId}`;
  const response = await apiClient.get(url);
  return response.data;
};

export const updateMDMSettings = async (
  settingsId: string | number,
  payload: any,
  mdm_service_id: string | number | undefined,
  entityId: string | undefined,
): Promise<void> => {
  await apiClient.put(`${mdmSettingsEndpoint}/${settingsId}`, {
    settings: payload,
    mdm_service_id,
    mdm_entity_id: entityId,
  });
};

export const createMDMSettings = async (
  payload: any,
  mdm_service_id: string | number | undefined,
  entityId: string | undefined,
  type: string | undefined,
): Promise<void> => {
  await apiClient.post(`${mdmSettingsEndpoint}`, {
    settings: payload,
    mdm_service_id,
    mdm_entity_id: entityId,
    type,
  });
};
