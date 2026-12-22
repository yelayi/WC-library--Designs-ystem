import { describe, it, expect, vi, beforeEach } from "vitest";
import { updateTenantUser, getMe, deleteUser, deleteEntityUser } from "./userService";
import apiClient from "./api";

vi.mock("./api", () => ({
  default: {
    put: vi.fn(),
    get: vi.fn(),
    delete: vi.fn(),
  },
}));

const mockedApiClient = apiClient as vi.Mocked<typeof apiClient>;

describe("userService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("updateTenantUser", () => {
    it("calls apiClient.put with correct URL and formatted payload", async () => {
      mockedApiClient.put.mockResolvedValue({ data: { success: true } });

      const user = {
        firstName: "Jane",
        lastName: "Doe",
        email: "jane@example.com",
        role: "Admin",
        language: "de",
        status: "Active",
      };

      const result = await updateTenantUser("user-123", user);

      expect(mockedApiClient.put).toHaveBeenCalledWith(
        "/cdm/tenant-user-identity/user-123",
        expect.objectContaining({
          TenantUserIdentity: [
            expect.objectContaining({
              extra_attributes: expect.objectContaining({
                firstName: "Jane",
                lastName: "Doe",
                email: "jane@example.com",
                role: "Admin",
                language: "de",
                avatarInitials: "JD",
              }),
            }),
          ],
        }),
      );
      expect(result).toEqual({ data: { success: true } });
    });
  });

  describe("getMe", () => {
    it("calls apiClient.get with /cdm/me and optional params", async () => {
      mockedApiClient.get.mockResolvedValue({ data: { id: "user-1" } });

      const result = await getMe({ invalidate: true });

      expect(mockedApiClient.get).toHaveBeenCalledWith("/cdm/me", {
        params: { invalidate: true },
      });
      expect(result).toEqual({ data: { id: "user-1" } });
    });
  });

  describe("deleteUser & deleteEntityUser", () => {
    it("calls apiClient.delete with identityId", async () => {
      mockedApiClient.delete.mockResolvedValue({ data: { deleted: true } });

      const result = await deleteUser("identity-1");

      expect(mockedApiClient.delete).toHaveBeenCalledWith(
        "/cdm/entity-user-identity/identity-1",
      );
      expect(result).toEqual({ data: { deleted: true } });
    });

    it("deleteEntityUser delegates to deleteUser", async () => {
      mockedApiClient.delete.mockResolvedValue({ data: { success: true } });

      const result = await deleteEntityUser("identity-2");

      expect(mockedApiClient.delete).toHaveBeenCalledWith(
        "/cdm/entity-user-identity/identity-2",
      );
      expect(result).toEqual({ data: { success: true } });
    });

    it("deleteEntityUser throws error when api fails", async () => {
      mockedApiClient.delete.mockRejectedValue(new Error("Network failed"));

      await expect(deleteEntityUser("identity-3")).rejects.toThrow("Network failed");
    });
  });
});
