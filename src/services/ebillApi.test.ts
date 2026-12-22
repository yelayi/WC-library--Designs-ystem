import {
  getBillerDetails,
  createBiller,
  updateBiller,
  updateAsset,
  BillerApiPayload,
} from "./ebillApi";
import { fetchApi, resolveApiUrl } from "./apiClient";
import { EBillData } from "../components/ebill/types/ebill.types";

// Mock the apiClient module
vi.mock("./apiClient", () => ({
  fetchApi: vi.fn(),
  resolveApiUrl: vi.fn(),
}));

// Type-cast the mocked functions to make TypeScript happy
const mockedFetchApi = fetchApi as vi.Mock;
const mockedResolveApiUrl = resolveApiUrl as vi.Mock;

const mockApiUrl = "http://test.api.com";
const mockBillerId = "test-biller-id-123"; // Add a mock ID for update tests

const mockEBillData: EBillData = {
  legalName: "Test Corp",
  enterpriseId: "CHE-111.222.333",
  language: "German",
  sector: "Retail",
  accounts: [
    {
      id: "1",
      iban: "CH5604835012345678901",
      iid: "12345",
      currencyCode: "CHF",
      currency: "CHF", // Keep currency for internal form state
      accountNumber: { iban: "CH5604835012345678901" },
    },
  ],
  branding: {
    GERMAN: "Test Corp DE",
    FRENCH: "Test Corp FR",
    ITALIAN: "Test Corp IT",
    ENGLISH: "Test Corp EN",
  },
  logoUrls: {
    GERMAN: "",
    FRENCH: "",
    ITALIAN: "",
    ENGLISH: "",
  },
  billRecipientSubscriptionStatus: "NOT_ALLOWED",
};

const mockBillerApiPayload: BillerApiPayload = {
  status: "ACTIVE",
  legalName: mockEBillData.legalName,
  enterpriseIdentificationNumber: mockEBillData.enterpriseId.replaceAll(
    /[^A-Za-z0-9]/g,
    "",
  ),
  billRecipientSubscriptionStatus:
    mockEBillData.billRecipientSubscriptionStatus,
  localizedData: {
    defaultLanguage: "ger",
    ger: { displayName: mockEBillData.branding.GERMAN, logo: {} },
    fre: { displayName: mockEBillData.branding.FRENCH, logo: {} },
    ita: { displayName: mockEBillData.branding.ITALIAN, logo: {} },
    eng: { displayName: mockEBillData.branding.ENGLISH, logo: {} },
  },
  sectorIds: [mockEBillData.sector],
  allowedToSubmitDonationInquiries: false,
  ebillDirectDebitSupport: "ENABLED",
  billerDirectSubscriptionSupport: "DISABLED",
  certificationIds: [],
  accounts: mockEBillData.accounts.map((acc) => ({
    accountNumber: { iban: acc.iban },
    iid: acc.iid,
    qrIbanAccountSupplement: "string",
    currencyCode: acc.currencyCode,
  })),
  anomalyConfiguration: {},
};

describe("ebillApi", () => {
  beforeEach(() => {
    // Reset mocks before each test
    mockedFetchApi.mockClear();
    mockedResolveApiUrl.mockClear();
    // Mock global fetch
    global.fetch = vi.fn();
  });

  // Mock the apiClient.get for getBillerDetails to return a BillerApiResponse
  // that can be mapped back to mockEBillData by the component.
  const mockBillerApiResponse: BillerApiResponse = {
    legalName: mockEBillData.legalName,
    enterpriseIdentificationNumber: mockEBillData.enterpriseId.replaceAll(
      /[^A-Za-z0-9]/g,
      "",
    ),
    billRecipientSubscriptionStatus:
      mockEBillData.billRecipientSubscriptionStatus,
    sectorIds: [mockEBillData.sector],
    localizedData: {
      defaultLanguage: "ger",
      ger: { displayName: mockEBillData.branding.GERMAN, logo: {} },
      fre: { displayName: mockEBillData.branding.FRENCH, logo: {} },
      ita: { displayName: mockEBillData.branding.ITALIAN, logo: {} },
      eng: { displayName: mockEBillData.branding.ENGLISH, logo: {} },
    },
    accounts: mockEBillData.accounts.map((acc) => ({
      iid: acc.iid,
      currencyCode: acc.currencyCode, // Corrected to use currencyCode
      accountNumber: { iban: acc.iban },
    })),
  };

  // Use fake timers to control setTimeout
  vi.useFakeTimers();

  describe("getBillerDetails", () => {
    it("should return mock data when apiUrl is not provided", async () => {
      mockedResolveApiUrl.mockReturnValue(undefined);
      const promise = getBillerDetails();
      vi.runAllTimers();
      const result = await promise;

      expect(result.error).toBeNull();
      expect(result.data).toBeDefined();
      expect(result.data?.legalName).toBe("BX-IOM-01 AG");
      expect(mockedFetchApi).not.toHaveBeenCalled();
    });

    it("should call fetchApi with the correct URL when apiUrl is provided", async () => {
      mockedResolveApiUrl.mockReturnValue(mockApiUrl);
      mockedFetchApi.mockResolvedValue({
        data: mockBillerApiResponse,
        error: null,
      });

      const result = await getBillerDetails(mockApiUrl);

      expect(mockedResolveApiUrl).toHaveBeenCalledWith(mockApiUrl);
      expect(mockedFetchApi).toHaveBeenCalledWith(`${mockApiUrl}/ebill/biller`);
      expect(result.data).toEqual(mockBillerApiResponse);
      expect(result.error).toBeNull();
    });
  });

  describe("createBiller", () => {
    it("should return the payload as mock data when apiUrl is not provided", async () => {
      mockedResolveApiUrl.mockReturnValue(undefined);
      const promise = createBiller(mockBillerApiPayload);
      vi.runAllTimers();
      const result = await promise;

      expect(result.error).toBeNull();
      expect(result.success).toBe(true); // Mock returns success: true
    });

    it("should call fetchApi with POST method and payload to /entity-services/settings", async () => {
      mockedResolveApiUrl.mockReturnValue(mockApiUrl);
      mockedFetchApi.mockResolvedValue({
        data: { success: true },
        error: null,
      }); // Mock API response for success

      const result = await createBiller(mockBillerApiPayload, mockApiUrl);

      expect(mockedResolveApiUrl).toHaveBeenCalledWith(mockApiUrl);
      expect(mockedFetchApi).toHaveBeenCalledWith(
        `${mockApiUrl}/entity-services/settings`,
        {
          method: "POST",
          body: JSON.stringify(mockBillerApiPayload),
        },
      );
      expect(result.success).toBe(true);
    });
  });

  describe("updateBiller", () => {
    it("should return the payload as mock data when apiUrl is not provided", async () => {
      mockedResolveApiUrl.mockReturnValue(undefined);
      const promise = updateBiller(mockBillerApiPayload, mockBillerId); // Pass mockBillerId
      vi.runAllTimers();
      const result = await promise;

      expect(result.error).toBeNull();
      expect(result.success).toBe(true); // Mock returns success: true
      expect(mockedFetchApi).not.toHaveBeenCalled();
    });

    it("should call fetchApi with PUT method and payload to /entity-services/settings/{id}", async () => {
      mockedResolveApiUrl.mockReturnValue(mockApiUrl);
      mockedFetchApi.mockResolvedValue({
        data: { success: true },
        error: null,
      }); // Mock API response for success

      const result = await updateBiller(
        mockBillerApiPayload,
        mockBillerId,
        mockApiUrl,
      ); // Pass mockBillerId

      expect(mockedResolveApiUrl).toHaveBeenCalledWith(mockApiUrl);
      expect(mockedFetchApi).toHaveBeenCalledWith(
        `${mockApiUrl}/entity-services/settings/${mockBillerId}`,
        {
          // Updated endpoint with ID
          method: "PUT",
          body: JSON.stringify(mockBillerApiPayload),
        },
      );
      expect(result.success).toBe(true);
    });
  });
});
