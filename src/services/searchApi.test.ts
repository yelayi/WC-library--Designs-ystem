import { describe, it, expect, vi, beforeEach, Mock } from "vitest";
import apiClient from "./api";
import { searchBackend, SearchApiError } from "./searchApi";
import {
  cleanSearchQuery,
  isValidSearchQuery,
  formatGroupTypeToCategory,
  getIconNameForGroupType,
  transformApiGroupToSearchItems,
  transformApiResponseToSearchItems,
  SearchApiResponse,
} from "../data/searchData";

vi.mock("./api", () => ({
  default: {
    get: vi.fn(),
  },
}));

describe("searchApi and searchData helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  describe("query helper utilities", () => {
    it("cleanSearchQuery removes duplicate and outer whitespace", () => {
      expect(cleanSearchQuery("  acme   corp  ")).toBe("acme corp");
      expect(cleanSearchQuery("")).toBe("");
      expect(cleanSearchQuery("   ")).toBe("");
    });

    it("isValidSearchQuery correctly validates length between 2 and 100", () => {
      expect(isValidSearchQuery("a")).toBe(false);
      expect(isValidSearchQuery("ac")).toBe(true);
      expect(isValidSearchQuery("acme corp")).toBe(true);
      expect(isValidSearchQuery("a".repeat(100))).toBe(true);
      expect(isValidSearchQuery("a".repeat(101))).toBe(false);
    });

    it("maps group types to category names and icons", () => {
      expect(formatGroupTypeToCategory("company")).toBe("Companies");
      expect(formatGroupTypeToCategory("transaction")).toBe("Transactions");
      expect(formatGroupTypeToCategory("file")).toBe("Files");
      expect(formatGroupTypeToCategory("custom_type")).toBe("Custom_type");

      expect(getIconNameForGroupType("company")).toBe("Building");
      expect(getIconNameForGroupType("transaction")).toBe("FileText");
      expect(getIconNameForGroupType("file")).toBe("Archive");
      expect(getIconNameForGroupType("other")).toBe("Search");
    });
  });

  describe("transformApiResponseToSearchItems", () => {
    it("transforms groups and items into SearchItem format", () => {
      const mockResponse: SearchApiResponse = {
        query: "acme",
        partial: false,
        took_ms: 32,
        groups: [
          {
            type: "company",
            status: "ok",
            items: [
              {
                id: "1001",
                title: "Acme Corp Ltd",
                subtitle: "CHE-123.456.789 · Zurich · Active",
                url: "/companies/1001",
              },
            ],
            took_ms: 28,
          },
          {
            type: "transaction",
            status: "ok",
            items: [
              {
                id: "tx-123",
                title: "INV-2024-001 · Acme Corp Ltd",
                subtitle: "1500.00 CHF · ebill · completed",
                url: "/transactions/tx-123",
              },
            ],
            took_ms: 14,
          },
        ],
      };

      const items = transformApiResponseToSearchItems(mockResponse);
      expect(items).toHaveLength(2);

      expect(items[0]).toEqual({
        id: "api-company-1001",
        title: "Acme Corp Ltd",
        subtitle: "CHE-123.456.789 · Zurich · Active",
        category: "Companies",
        path: "/companies/1001",
        keywords: [],
        iconName: "Building",
        isApiResult: true,
        type: "company",
        groupStatus: "ok",
        metadata: {
          id: "1001",
          title: "Acme Corp Ltd",
          subtitle: "CHE-123.456.789 · Zurich · Active",
          url: "/companies/1001",
        },
      });

      expect(items[1].category).toBe("Transactions");
      expect(items[1].iconName).toBe("FileText");
    });

    it("ignores groups with timeout status in partial responses", () => {
      const mockResponse: SearchApiResponse = {
        query: "acme",
        partial: true,
        took_ms: 612,
        groups: [
          {
            type: "company",
            status: "timeout",
            items: [],
            took_ms: 601,
          },
          {
            type: "transaction",
            status: "ok",
            items: [
              {
                id: "tx-1",
                title: "Transaction 1",
                url: "/transactions/tx-1",
              },
            ],
            took_ms: 12,
          },
        ],
      };

      const items = transformApiResponseToSearchItems(mockResponse);
      expect(items).toHaveLength(1);
      expect(items[0].type).toBe("transaction");
    });
  });

  describe("searchBackend", () => {
    it("throws validation error if query is too short (< 2 chars)", async () => {
      await expect(searchBackend({ q: "a" })).rejects.toThrow(
        "Query too short",
      );
    });

    it("throws validation error if query is too long (> 100 chars)", async () => {
      await expect(searchBackend({ q: "a".repeat(101) })).rejects.toThrow(
        "Query too long",
      );
    });

    it("calls GET /txn/search with trimmed query, default scope and limit", async () => {
      const mockData: SearchApiResponse = {
        query: "acme",
        partial: false,
        took_ms: 20,
        groups: [],
      };
      (apiClient.get as Mock).mockResolvedValue({ data: mockData });

      const result = await searchBackend({ q: "  acme  " });

      expect(apiClient.get).toHaveBeenCalledWith(
        "/txn/search",
        expect.objectContaining({
          params: {
            q: "acme",
            scope: "all",
            limit: 5,
          },
        }),
      );
      expect(result).toEqual(mockData);
    });

    it("respects scope and limit parameters", async () => {
      (apiClient.get as Mock).mockResolvedValue({
        data: { query: "test", groups: [] },
      });

      await searchBackend({ q: "test", scope: "companies", limit: 10 });

      expect(apiClient.get).toHaveBeenCalledWith(
        "/txn/search",
        expect.objectContaining({
          params: {
            q: "test",
            scope: "companies",
            limit: 10,
          },
        }),
      );
    });

    it("attaches token from options or localStorage and sets X-Request-ID", async () => {
      (apiClient.get as Mock).mockResolvedValue({
        data: { query: "test", groups: [] },
      });

      await searchBackend(
        { q: "test" },
        { authToken: "my-jwt-token", requestId: "test-req-id" },
      );

      expect(apiClient.get).toHaveBeenCalledWith(
        "/txn/search",
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: "Bearer my-jwt-token",
            "X-Request-ID": "test-req-id",
          }),
        }),
      );
    });

    it("maps 503 load shedding to SearchApiError with isLoadShedding flag", async () => {
      (apiClient.get as Mock).mockRejectedValue({
        response: { status: 503 },
      });

      try {
        await searchBackend({ q: "acme" });
        expect.unreachable("Should have thrown error");
      } catch (err: any) {
        expect(err).toBeInstanceOf(SearchApiError);
        expect(err.statusCode).toBe(503);
        expect(err.isLoadShedding).toBe(true);
        expect(err.message).toContain("Server busy");
      }
    });

    it("maps 401 Unauthorized to SearchApiError", async () => {
      (apiClient.get as Mock).mockRejectedValue({
        response: { status: 401 },
      });

      await expect(searchBackend({ q: "acme" })).rejects.toThrow(
        "Unauthorized",
      );
    });

    it("maps 403 Forbidden to SearchApiError", async () => {
      (apiClient.get as Mock).mockRejectedValue({
        response: { status: 403 },
      });

      await expect(searchBackend({ q: "acme" })).rejects.toThrow("Forbidden");
    });
  });
});
