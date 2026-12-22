import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getPermissionsResponse,
  getPermissionsForRole,
  hasPermission,
} from "./permissions";
import apiClient from "../services/api";

vi.mock("../services/api", () => ({
  default: {
    get: vi.fn(),
  },
}));

const mockedApiClient = apiClient as vi.Mocked<typeof apiClient>;

describe("permissions auth helper", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getPermissionsResponse", () => {
    it("fetches permissions categories successfully", async () => {
      mockedApiClient.get.mockResolvedValue({
        data: {
          permission_categories: [
            "octosuite.dashboard.view",
            "octosuite.transaction.list",
          ],
        },
      });

      const result = await getPermissionsResponse("admin-role");

      expect(mockedApiClient.get).toHaveBeenCalledWith(
        "/rbac/roles/admin-role/permission-categories",
      );
      expect(result).toEqual([
        "octosuite.dashboard.view",
        "octosuite.transaction.list",
      ]);
    });

    it("returns empty array on error", async () => {
      mockedApiClient.get.mockRejectedValue(new Error("Network error"));

      const result = await getPermissionsResponse("invalid-role");

      expect(result).toEqual([]);
    });
  });

  describe("getPermissionsForRole", () => {
    it("returns empty array if role is null or empty", async () => {
      const resultNull = await getPermissionsForRole(null);
      const resultEmpty = await getPermissionsForRole("");

      expect(resultNull).toEqual([]);
      expect(resultEmpty).toEqual([]);
      expect(mockedApiClient.get).not.toHaveBeenCalled();
    });

    it("calls getPermissionsResponse if role is provided", async () => {
      mockedApiClient.get.mockResolvedValue({
        data: { permission_categories: ["admin.dashboard.view"] },
      });

      const result = await getPermissionsForRole("custom-role");

      expect(result).toEqual(["admin.dashboard.view"]);
    });
  });

  describe("hasPermission", () => {
    it("returns true if permission is in list", () => {
      const list = ["octosuite.dashboard.view", "octosuite.user.edit"];
      expect(hasPermission(list, "octosuite.dashboard.view")).toBe(true);
    });

    it("returns false if permission is not in list", () => {
      const list = ["octosuite.dashboard.view"];
      expect(hasPermission(list, "octosuite.user.edit")).toBe(false);
    });

    it("handles empty permissions list safely", () => {
      expect(hasPermission(undefined as any, "any.perm")).toBe(false);
    });
  });
});
