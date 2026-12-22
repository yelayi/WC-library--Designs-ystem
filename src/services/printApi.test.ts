import { getPrintConfig, updatePrintConfig, PrintConfigData } from "./printApi";
import { fetchApi, resolveApiUrl } from "./apiClient";
import apiClient from "./api";

vi.mock("./apiClient", () => ({
  fetchApi: vi.fn(),
  resolveApiUrl: vi.fn(),
}));

vi.mock("./api", () => ({
  default: {
    put: vi.fn(),
    post: vi.fn(),
    get: vi.fn(),
  },
}));

const mockedFetchApi = fetchApi as vi.Mock;
const mockedResolveApiUrl = resolveApiUrl as vi.Mock;
const mockedApiClient = apiClient as vi.Mocked<typeof apiClient>;

const mockApiUrl = "http://test.api.com";

const mockPrintConfig: PrintConfigData = {
  paperSize: "A4",
  paperWeight: "100",
  paperType: "Recycled",
  colorEnabled: true,
  doubleSided: true,
  orientation: "Portrait",
  envelopeType: "C4",
  windowPos: "Left",
  customWindow: false,
  prePrintedLogo: false,
  insertAddDocs: true,
  postageService: "A",
  rrn: "123456",
  addressLine1: "Line 1",
  addressLine2: "Line 2",
  streetName: "Test St",
  streetNumber: "1",
  postalCode: "12345",
  countryCode: "US",
  city: "Test City",
};

describe("printApi", () => {
  beforeEach(() => {
    mockedFetchApi.mockClear();
    mockedResolveApiUrl.mockClear();
    mockedApiClient.put.mockClear();
  });

  vi.useFakeTimers();

  describe("getPrintConfig", () => {
    it("should return mock data when apiUrl is not provided", async () => {
      mockedResolveApiUrl.mockReturnValue(undefined);
      const promise = getPrintConfig();
      vi.runAllTimers();
      const result = await promise;

      expect(result.error).toBeNull();
      expect(result.data).toBeDefined();
      expect(result.data?.paperSize).toBe("Letter");
      expect(mockedFetchApi).not.toHaveBeenCalled();
    });

    it("should call fetchApi with the correct URL when apiUrl is provided", async () => {
      mockedResolveApiUrl.mockReturnValue(mockApiUrl);
      mockedFetchApi.mockResolvedValue({ data: mockPrintConfig, error: null });

      const result = await getPrintConfig(mockApiUrl);

      expect(mockedResolveApiUrl).toHaveBeenCalledWith(mockApiUrl);
      expect(mockedFetchApi).toHaveBeenCalledWith(`${mockApiUrl}/print/config`);
      expect(result.data).toEqual(mockPrintConfig);
      expect(result.error).toBeNull();
    });
  });

  describe("updatePrintConfig", () => {
    it("should call apiClient.put with correct URL and payload", async () => {
      (mockedApiClient.put as vi.Mock).mockResolvedValue({
        data: mockPrintConfig,
      });

      const result = await updatePrintConfig("settings-123", mockPrintConfig);

      expect(mockedApiClient.put).toHaveBeenCalledWith(
        `/settings/mdm-services/settings/settings-123`,
        mockPrintConfig,
      );
      expect(result.data).toEqual(mockPrintConfig);
    });
  });
});
