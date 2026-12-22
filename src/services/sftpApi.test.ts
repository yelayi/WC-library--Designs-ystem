import { getSftpConfig, updateSftpConfig, SftpConfigData } from "./sftpApi";
import { fetchApi, resolveApiUrl } from "./apiClient";

vi.mock("./apiClient", () => ({
  fetchApi: vi.fn(),
  resolveApiUrl: vi.fn(),
}));

const mockedFetchApi = fetchApi as vi.Mock;
const mockedResolveApiUrl = resolveApiUrl as vi.Mock;

const mockApiUrl = "http://test.api.com";

const mockSftpConfig: SftpConfigData = {
  isActive: true,
  sftpUser: "testuser",
  sftpPass: "testpass",
  sftpKey: "testkey",
};

describe("sftpApi", () => {
  beforeEach(() => {
    mockedFetchApi.mockClear();
    mockedResolveApiUrl.mockClear();
  });

  vi.useFakeTimers();

  describe("getSftpConfig", () => {
    it("should return mock data when apiUrl is not provided", async () => {
      mockedResolveApiUrl.mockReturnValue(undefined);
      const promise = getSftpConfig();
      vi.runAllTimers();
      const result = await promise;

      expect(result.error).toBeNull();
      expect(result.data).toBeDefined();
      expect(result.data?.isActive).toBe(true);
      expect(mockedFetchApi).not.toHaveBeenCalled();
    });

    it("should call fetchApi with the correct URL when apiUrl is provided", async () => {
      mockedResolveApiUrl.mockReturnValue(mockApiUrl);
      mockedFetchApi.mockResolvedValue({ data: mockSftpConfig, error: null });

      const result = await getSftpConfig(mockApiUrl);

      expect(mockedResolveApiUrl).toHaveBeenCalledWith(mockApiUrl);
      expect(mockedFetchApi).toHaveBeenCalledWith(`${mockApiUrl}/sftp/config`);
      expect(result.data).toEqual(mockSftpConfig);
      expect(result.error).toBeNull();
    });
  });

  describe("updateSftpConfig", () => {
    it("should return the payload as mock data when apiUrl is not provided", async () => {
      mockedResolveApiUrl.mockReturnValue(undefined);
      const promise = updateSftpConfig(mockSftpConfig);
      vi.runAllTimers();
      const result = await promise;

      expect(result.error).toBeNull();
      expect(result.data).toEqual(mockSftpConfig);
      expect(mockedFetchApi).not.toHaveBeenCalled();
    });

    it("should call fetchApi with PUT method and payload", async () => {
      mockedResolveApiUrl.mockReturnValue(mockApiUrl);
      mockedFetchApi.mockResolvedValue({ data: mockSftpConfig, error: null });

      const result = await updateSftpConfig(mockSftpConfig, mockApiUrl);

      expect(mockedResolveApiUrl).toHaveBeenCalledWith(mockApiUrl);
      expect(mockedFetchApi).toHaveBeenCalledWith(`${mockApiUrl}/sftp/config`, {
        method: "PUT",
        body: JSON.stringify(mockSftpConfig),
      });
      expect(result.data).toEqual(mockSftpConfig);
    });
  });
});
