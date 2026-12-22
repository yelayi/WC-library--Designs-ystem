import { fetchApi, ApiResponse, resolveApiUrl } from "./apiClient";

export interface SftpConfigData {
  isActive: boolean;
  sftpUser: string;
  sftpPass: string;
  sftpKey: string;
}

export const getSftpConfig = async (
  apiUrl?: string,
): Promise<ApiResponse<SftpConfigData>> => {
  const resolvedApiUrl = resolveApiUrl(apiUrl);
  if (!resolvedApiUrl) {
    return new Promise((resolve) =>
      setTimeout(
        () =>
          resolve({
            data: {
              isActive: true,
              sftpUser: "sftp_41420-0000411462-84",
              sftpPass: "",
              sftpKey: "",
            },
            error: null,
          }),
        600,
      ),
    );
  }
  return fetchApi<SftpConfigData>(`${resolvedApiUrl}/sftp/config`);
};

export const updateSftpConfig = async (
  payload: SftpConfigData,
  apiUrl?: string,
): Promise<ApiResponse<SftpConfigData>> => {
  const resolvedApiUrl = resolveApiUrl(apiUrl);
  if (!resolvedApiUrl) {
    return new Promise((resolve) =>
      setTimeout(() => resolve({ data: payload, error: null }), 800),
    );
  }
  return fetchApi<SftpConfigData>(`${resolvedApiUrl}/sftp/config`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
};
