import {
  getEmailInboundConfig,
  updateEmailInboundConfig,
  EmailInboundData,
} from "./emailInboundApi";
import { fetchApi, resolveApiUrl } from "./apiClient";

vi.mock("./apiClient", () => ({
  fetchApi: vi.fn(),
  resolveApiUrl: vi.fn(),
}));

const mockedFetchApi = fetchApi as vi.Mock;
const mockedResolveApiUrl = resolveApiUrl as vi.Mock;

const mockApiUrl = "http://test.api.com";

const mockEmailInboundConfig: EmailInboundData = {
  isActive: true,
  senderEmails: ["test1@domain.com", "test2@domain.com"],
};

describe("emailInboundApi", () => {
  beforeEach(() => {
    mockedFetchApi.mockClear();
    mockedResolveApiUrl.mockClear();
  });

  vi.useFakeTimers();

  describe("getEmailInboundConfig", () => {
    it("should return mock data when apiUrl is not provided", async () => {
      mockedResolveApiUrl.mockReturnValue(undefined);
      const promise = getEmailInboundConfig();
      vi.runAllTimers();
      const result = await promise;

      expect(result.error).toBeNull();
      expect(result.data).toBeDefined();
      expect(result.data?.isActive).toBe(true);
      expect(mockedFetchApi).not.toHaveBeenCalled();
    });

    it("should call fetchApi with the correct URL when apiUrl is provided", async () => {
      mockedResolveApiUrl.mockReturnValue(mockApiUrl);
      mockedFetchApi.mockResolvedValue({
        data: mockEmailInboundConfig,
        error: null,
      });

      const result = await getEmailInboundConfig(mockApiUrl);

      expect(mockedResolveApiUrl).toHaveBeenCalledWith(mockApiUrl);
      expect(mockedFetchApi).toHaveBeenCalledWith(
        `${mockApiUrl}/email-inbound/config`,
      );
      expect(result.data).toEqual(mockEmailInboundConfig);
      expect(result.error).toBeNull();
    });
  });

  describe("updateEmailInboundConfig", () => {
    it("should return the payload as mock data when apiUrl is not provided", async () => {
      mockedResolveApiUrl.mockReturnValue(undefined);
      const promise = updateEmailInboundConfig(mockEmailInboundConfig);
      vi.runAllTimers();
      const result = await promise;

      expect(result.error).toBeNull();
      expect(result.data).toEqual(mockEmailInboundConfig);
      expect(mockedFetchApi).not.toHaveBeenCalled();
    });

    it("should call fetchApi with PUT method and payload", async () => {
      mockedResolveApiUrl.mockReturnValue(mockApiUrl);
      mockedFetchApi.mockResolvedValue({
        data: mockEmailInboundConfig,
        error: null,
      });

      const result = await updateEmailInboundConfig(
        mockEmailInboundConfig,
        mockApiUrl,
      );

      expect(mockedResolveApiUrl).toHaveBeenCalledWith(mockApiUrl);
      expect(mockedFetchApi).toHaveBeenCalledWith(
        `${mockApiUrl}/email-inbound/config`,
        {
          method: "PUT",
          body: JSON.stringify(mockEmailInboundConfig),
        },
      );
      expect(result.data).toEqual(mockEmailInboundConfig);
    });
  });
});
