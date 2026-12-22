import {
  fetchApi,
  ApiResponse,
  resolveApiUrl,
  resolveServiceApiUrl,
} from "./apiClient";

const emailEndpointUrl = (
  apiUrl: string | undefined,
  path: string,
): string | undefined => resolveServiceApiUrl("email", path, apiUrl);

export interface EmailConfigData {
  deliveryMethod: "EXCHANGE" | "SMTP";
  exchangeHost: string;
  exchangePort: string;
  exchangeLoginEmail: string;
  tenantId: string;
  clientId: string;
  clientSecret: string;

  smtpHost: string;
  smtpPort: string;
  smtpLoginEmail: string;
  password?: string;
  securityProtocol?: "TLS" | "SSL";

  emailsPerDay: string;
  senderEmail: string;
  fileType: "pdf" | "zugferd";
  subject: string;
  emailContent: string;
}

export const getEmailConfig = async (
  apiUrl?: string,
): Promise<ApiResponse<EmailConfigData>> => {
  const resolvedApiUrl = resolveApiUrl(apiUrl);
  if (!resolvedApiUrl) {
    return new Promise((resolve) =>
      setTimeout(
        () =>
          resolve({
            data: {
              deliveryMethod: "EXCHANGE",
              exchangeHost: "mail.enterprise-gateway.com",
              exchangePort: "587",
              exchangeLoginEmail: "iomarket@octosuite.com",
              tenantId: "88a5b2c1-dd44-5e15-88df-f373bdb20e47",
              clientId: "9c68g2g3-1c61-52e3-b799-9f34ce94e8b5",
              clientSecret: "xk9#mP2$vL5@nQ8",

              smtpHost: "",
              smtpPort: "",
              smtpLoginEmail: "",
              password: "",
              securityProtocol: "TLS",

              emailsPerDay: "2000",
              senderEmail: "iomarket@octosuite.com",
              fileType: "pdf",
              emailContent: "",
              subject: "",
            },
            error: null,
          }),
        600,
      ),
    );
  }
  return fetchApi<EmailConfigData>(emailEndpointUrl(resolvedApiUrl, "config")!);
};

export const updateEmailConfig = async (
  payload: EmailConfigData,
  apiUrl?: string,
): Promise<ApiResponse<EmailConfigData>> => {
  const resolvedApiUrl = resolveApiUrl(apiUrl);
  if (!resolvedApiUrl) {
    return new Promise((resolve) =>
      setTimeout(() => resolve({ data: payload, error: null }), 800),
    );
  }
  return fetchApi<EmailConfigData>(
    emailEndpointUrl(resolvedApiUrl, "config")!,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
  );
};

export interface VerificationResponse {
  status: string;
  message?: string;
}

export const verifyEmailConfig = async (
  endpoint: "smtp_check" | "exchange_check",
  payload: any,
  apiUrl?: string,
): Promise<ApiResponse<VerificationResponse>> => {
  const resolvedApiUrl = resolveApiUrl(apiUrl);
  if (!resolvedApiUrl) {
    return new Promise((resolve) =>
      setTimeout(
        () =>
          resolve({
            data: { status: "success", message: "Email verified successfully" },
            error: null,
          }),
        1000,
      ),
    );
  }
  return fetchApi<VerificationResponse>(
    emailEndpointUrl(resolvedApiUrl, endpoint)!,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
};
