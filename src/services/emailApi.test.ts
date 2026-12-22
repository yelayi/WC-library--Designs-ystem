import { describe, it, expect, vi, beforeEach } from "vitest";
import { getEmailConfig, updateEmailConfig, EmailConfigData } from "./emailApi";
import { fetchApi, resolveApiUrl } from "./apiClient";

vi.mock("./apiClient", () => ({
  fetchApi: vi.fn(),
  resolveApiUrl: vi.fn(),
  resolveServiceApiUrl: vi.fn(
    (_serviceName, path, apiUrl) => `${apiUrl}/${_serviceName}/${path}`,
  ),
}));

const mockedFetchApi = fetchApi as unknown as ReturnType<typeof vi.fn>;
const mockedResolveApiUrl = resolveApiUrl as unknown as ReturnType<
  typeof vi.fn
>;

const mockApiUrl = "http://test.api.com";

const mockEmailConfig: EmailConfigData = {
  deliveryMethod: "SMTP",
  exchangeHost: "",
  exchangePort: "",
  exchangeLoginEmail: "",
  smtpHost: "smtp.test.com",
  smtpPort: "465",
  smtpLoginEmail: "test@test.com",
  tenantId: "123",
  clientId: "456",
  clientSecret: "secret",
  emailsPerDay: "100",
  senderEmail: "sender@test.com",
  fileType: "pdf",
  subject: "Test Subject",
  emailContent: "Test Content",
};

describe("emailApi", () => {
  beforeEach(() => {
    mockedFetchApi.mockClear();
    mockedResolveApiUrl.mockClear();
  });

  vi.useFakeTimers();

  describe("getEmailConfig", () => {
    it("should return mock data when apiUrl is not provided", async () => {
      mockedResolveApiUrl.mockReturnValue(undefined);
      const promise = getEmailConfig();
      vi.runAllTimers();
      const result = await promise;

      expect(result.error).toBeNull();
      expect(result.data).toBeDefined();
      expect(result.data?.deliveryMethod).toBe("EXCHANGE");
      expect(mockedFetchApi).not.toHaveBeenCalled();
    });

    it("should call fetchApi with the correct URL when apiUrl is provided", async () => {
      mockedResolveApiUrl.mockReturnValue(mockApiUrl);
      mockedFetchApi.mockResolvedValue({ data: mockEmailConfig, error: null });

      const result = await getEmailConfig(mockApiUrl);

      expect(mockedResolveApiUrl).toHaveBeenCalledWith(mockApiUrl);
      expect(mockedFetchApi).toHaveBeenCalledWith(`${mockApiUrl}/email/config`);
      expect(result.data).toEqual(mockEmailConfig);
      expect(result.error).toBeNull();
    });
  });

  describe("updateEmailConfig", () => {
    it("should return the payload as mock data when apiUrl is not provided", async () => {
      mockedResolveApiUrl.mockReturnValue(undefined);
      const promise = updateEmailConfig(mockEmailConfig);
      vi.runAllTimers();
      const result = await promise;

      expect(result.error).toBeNull();
      expect(result.data).toEqual(mockEmailConfig);
      expect(mockedFetchApi).not.toHaveBeenCalled();
    });

    it("should call fetchApi with PUT method and payload", async () => {
      mockedResolveApiUrl.mockReturnValue(mockApiUrl);
      mockedFetchApi.mockResolvedValue({ data: mockEmailConfig, error: null });

      const result = await updateEmailConfig(mockEmailConfig, mockApiUrl);

      expect(mockedResolveApiUrl).toHaveBeenCalledWith(mockApiUrl);
      expect(mockedFetchApi).toHaveBeenCalledWith(
        `${mockApiUrl}/email/config`,
        {
          method: "PUT",
          body: JSON.stringify(mockEmailConfig),
        },
      );
      expect(result.data).toEqual(mockEmailConfig);
    });
  });
});
