import {
  getEdiConnections,
  createEdiConnection,
  updateEdiConnection,
  deleteEdiConnection,
  CreateEdiPayload,
} from "./ediApi";
import { fetchApi, resolveApiUrl } from "./apiClient";

vi.mock("./apiClient", () => ({
  fetchApi: vi.fn(),
  resolveApiUrl: vi.fn(),
}));

const mockedFetchApi = fetchApi as vi.Mock;
const mockedResolveApiUrl = resolveApiUrl as vi.Mock;

const mockApiUrl = "http://test.api.com";

const mockCreatePayload: CreateEdiPayload = {
  direction: "SEND",
  docType: "INVOICE",
  contact: "Test Contact",
  gateway: "test@gateway.com",
};

const mockEdiConnection = {
  id: "EDI-1234",
  name: "Test Contact",
  email: "test@gateway.com",
  direction: "SEND",
  type: "INVOICE",
};

describe("ediApi", () => {
  beforeEach(() => {
    mockedFetchApi.mockClear();
    mockedResolveApiUrl.mockClear();
  });

  vi.useFakeTimers();

  describe("getEdiConnections", () => {
    it("should return mock data when apiUrl is not provided", async () => {
      mockedResolveApiUrl.mockReturnValue(undefined);
      const promise = getEdiConnections();
      vi.runAllTimers();
      const result = await promise;

      expect(result.error).toBeNull();
      expect(result.data).toBeDefined();
      expect(result.data?.length).toBeGreaterThan(0);
      expect(mockedFetchApi).not.toHaveBeenCalled();
    });

    it("should call fetchApi with the correct URL when apiUrl is provided", async () => {
      mockedResolveApiUrl.mockReturnValue(mockApiUrl);
      mockedFetchApi.mockResolvedValue({
        data: [mockEdiConnection],
        error: null,
      });

      const result = await getEdiConnections(mockApiUrl);

      expect(mockedResolveApiUrl).toHaveBeenCalledWith(mockApiUrl);
      expect(mockedFetchApi).toHaveBeenCalledWith(
        `${mockApiUrl}/edi/connections`,
      );
      expect(result.data).toEqual([mockEdiConnection]);
      expect(result.error).toBeNull();
    });
  });

  describe("createEdiConnection", () => {
    it("should return simulated data when apiUrl is not provided", async () => {
      mockedResolveApiUrl.mockReturnValue(undefined);
      const promise = createEdiConnection(mockCreatePayload);
      vi.runAllTimers();
      const result = await promise;

      expect(result.error).toBeNull();
      expect(result.data).toBeDefined();
      expect(result.data?.email).toBe(mockCreatePayload.gateway);
      expect(mockedFetchApi).not.toHaveBeenCalled();
    });

    it("should call fetchApi with POST method and payload", async () => {
      mockedResolveApiUrl.mockReturnValue(mockApiUrl);
      mockedFetchApi.mockResolvedValue({
        data: mockEdiConnection,
        error: null,
      });

      const result = await createEdiConnection(mockCreatePayload, mockApiUrl);

      expect(mockedResolveApiUrl).toHaveBeenCalledWith(mockApiUrl);
      expect(mockedFetchApi).toHaveBeenCalledWith(
        `${mockApiUrl}/edi/connections`,
        {
          method: "POST",
          body: JSON.stringify(mockCreatePayload),
        },
      );
      expect(result.data).toEqual(mockEdiConnection);
    });
  });

  describe("updateEdiConnection", () => {
    it("should return simulated data when apiUrl is not provided", async () => {
      mockedResolveApiUrl.mockReturnValue(undefined);
      const payload = { name: "Updated Contact" };
      const promise = updateEdiConnection("EDI-1234", payload);
      vi.runAllTimers();
      const result = await promise;

      expect(result.error).toBeNull();
      expect(result.data).toEqual({ id: "EDI-1234", ...payload });
      expect(mockedFetchApi).not.toHaveBeenCalled();
    });

    it("should call fetchApi with PUT method and payload", async () => {
      mockedResolveApiUrl.mockReturnValue(mockApiUrl);
      mockedFetchApi.mockResolvedValue({
        data: mockEdiConnection,
        error: null,
      });

      const result = await updateEdiConnection(
        "EDI-1234",
        { name: "Updated Contact" },
        mockApiUrl,
      );

      expect(mockedResolveApiUrl).toHaveBeenCalledWith(mockApiUrl);
      expect(mockedFetchApi).toHaveBeenCalledWith(
        `${mockApiUrl}/edi/connections/EDI-1234`,
        {
          method: "PUT",
          body: JSON.stringify({ name: "Updated Contact" }),
        },
      );
      expect(result.data).toEqual(mockEdiConnection);
    });
  });

  describe("deleteEdiConnection", () => {
    it("should return successful response when apiUrl is not provided", async () => {
      mockedResolveApiUrl.mockReturnValue(undefined);
      const promise = deleteEdiConnection("EDI-1234");
      vi.runAllTimers();
      const result = await promise;

      expect(result.error).toBeNull();
      expect(result.data).toBe(true);
      expect(mockedFetchApi).not.toHaveBeenCalled();
    });

    it("should call fetchApi with DELETE method", async () => {
      mockedResolveApiUrl.mockReturnValue(mockApiUrl);
      mockedFetchApi.mockResolvedValue({ data: true, error: null });

      const result = await deleteEdiConnection("EDI-1234", mockApiUrl);

      expect(mockedResolveApiUrl).toHaveBeenCalledWith(mockApiUrl);
      expect(mockedFetchApi).toHaveBeenCalledWith(
        `${mockApiUrl}/edi/connections/EDI-1234`,
        {
          method: "DELETE",
        },
      );
      expect(result.data).toBe(true);
    });
  });
});
