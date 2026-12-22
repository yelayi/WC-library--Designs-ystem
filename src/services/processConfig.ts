import apiClient from "./api";

interface ProcessConfigPayload {
  mdm_entity_id: string;
  mdm_document_type_id: number;
  direction: "inbound" | "outbound";
  is_active: boolean;
  extra_config: ExtraConfig[];
}

export interface ExtraConfig {
  mdm_document_format_id: number;
  mdm_encoding_id: number;
  pdf_handling: PdfHandling;
  additionalProp1?: Record<string, unknown>;
}

export interface PdfHandling {
  system_generated: {
    enabled: boolean;
  };
  pdf_embeded: {
    enabled: boolean;
  };
  pdf_normal: {
    enabled: boolean;
  };
}

export const createProcessConfig = async (data: ProcessConfigPayload) => {
  return await apiClient.post("/settings/process-configurations", data);
};

export const updateProcessConfig = async (
  configId: string,
  data: ProcessConfigPayload,
) => {
  return await apiClient.put(
    `/settings/process-configurations/${configId}`,
    data,
  );
};

export const getProcessConfigs = async (entityId: string) => {
  return await apiClient.get(
    `/settings/process-configurations?mdm_entity_id=${entityId}`,
  );
};

export const getDocumentTypes = async () => {
  return await apiClient.get("/settings/document-types");
};

export const getDocumentFormats = async () => {
  return await apiClient.get("/settings/document-formats");
};

export const getEncodings = async () => {
  return await apiClient.get("/settings/encodings");
};
