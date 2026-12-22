import { fetchApi, ApiResponse, resolveApiUrl } from "./apiClient";

export interface EmailInboundData {
  isActive: boolean;
  senderEmails: string[];
}

export const getEmailInboundConfig = async (
  apiUrl?: string,
): Promise<ApiResponse<EmailInboundData>> => {
  const resolvedApiUrl = resolveApiUrl(apiUrl);
  if (!resolvedApiUrl) {
    return new Promise((resolve) =>
      setTimeout(
        () =>
          resolve({
            data: {
              isActive: true,
              senderEmails: ["edigateway@io-market.com"],
            },
            error: null,
          }),
        600,
      ),
    );
  }
  return fetchApi<EmailInboundData>(`${resolvedApiUrl}/email-inbound/config`);
};

export const updateEmailInboundConfig = async (
  payload: EmailInboundData,
  apiUrl?: string,
): Promise<ApiResponse<EmailInboundData>> => {
  const resolvedApiUrl = resolveApiUrl(apiUrl);
  if (!resolvedApiUrl) {
    return new Promise((resolve) =>
      setTimeout(() => resolve({ data: payload, error: null }), 800),
    );
  }
  return fetchApi<EmailInboundData>(`${resolvedApiUrl}/email-inbound/config`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
};
