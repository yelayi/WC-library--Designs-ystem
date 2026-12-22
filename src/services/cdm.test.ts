import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  addEntityUser,
  updateEntityUser,
  getDeliveryRouting,
  updateDeliveryRouting,
  deleteUser,
  deleteEntityUser,
} from "./cdm";
import apiClient from "./api";

vi.mock("./api", () => ({
  default: {
    post: vi.fn(),
    put: vi.fn(),
    get: vi.fn(),
    delete: vi.fn(),
  },
}));

const mockedApiClient = apiClient as vi.Mocked<typeof apiClient>;

describe("cdm service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("addEntityUser", () => {
    it("calls apiClient.post with entity user payload", async () => {
      mockedApiClient.post.mockResolvedValue({ data: { id: "new-user" } });

      const newUser = {
        firstName: "Alice",
        lastName: "Wonder",
        email: "alice@example.com",
        role: "Manager",
        language: "en",
      };

      const result = await addEntityUser("ent-1", newUser);

      expect(mockedApiClient.post).toHaveBeenCalledWith(
        "/cdm/entity-user-identity",
        expect.objectContaining({
          EntityUserIdentity: [
            expect.objectContaining({
              fk_mdm_entity_id: "ent-1",
              extra_attributes: expect.objectContaining({
                firstName: "Alice",
                lastName: "Wonder",
                avatarInitials: "AW",
                email: "alice@example.com",
              }),
            }),
          ],
        }),
      );
      expect(result).toEqual({ data: { id: "new-user" } });
    });
  });

  describe("updateEntityUser", () => {
    it("calls apiClient.put with entity user payload and user id", async () => {
      mockedApiClient.put.mockResolvedValue({ data: { success: true } });

      const updateUser = {
        firstName: "Bob",
        lastName: "Builder",
        email: "bob@example.com",
      };

      const result = await updateEntityUser("ent-1", "eu-123", updateUser);

      expect(mockedApiClient.put).toHaveBeenCalledWith(
        "/cdm/entity-user-identity/eu-123",
        expect.objectContaining({
          EntityUserIdentity: [
            expect.objectContaining({
              fk_mdm_entity_id: "ent-1",
              extra_attributes: expect.objectContaining({
                firstName: "Bob",
                lastName: "Builder",
                avatarInitials: "BB",
              }),
            }),
          ],
        }),
      );
      expect(result).toEqual({ data: { success: true } });
    });
  });

  describe("getDeliveryRouting", () => {
    it("calls apiClient.get with entity id", async () => {
      mockedApiClient.get.mockResolvedValue({ data: { routing: [] } });

      const result = await getDeliveryRouting("ent-1");

      expect(mockedApiClient.get).toHaveBeenCalledWith(
        "/cdm/delivery-routing/ent-1",
      );
      expect(result).toEqual({ data: { routing: [] } });
    });
  });

  describe("deleteUser & deleteEntityUser", () => {
    it("calls apiClient.delete with identityId", async () => {
      mockedApiClient.delete.mockResolvedValue({ data: { success: true } });

      const result = await deleteUser("user-456");

      expect(mockedApiClient.delete).toHaveBeenCalledWith(
        "/cdm/entity-user-identity/user-456",
      );
      expect(result).toEqual({ data: { success: true } });
    });

    it("deleteEntityUser delegates to deleteUser and returns result", async () => {
      mockedApiClient.delete.mockResolvedValue({ data: { deleted: true } });

      const result = await deleteEntityUser("user-789");

      expect(mockedApiClient.delete).toHaveBeenCalledWith(
        "/cdm/entity-user-identity/user-789",
      );
      expect(result).toEqual({ data: { deleted: true } });
    });

    it("deleteEntityUser throws error when api call fails", async () => {
      mockedApiClient.delete.mockRejectedValue(new Error("Delete failed"));

      await expect(deleteEntityUser("user-999")).rejects.toThrow("Delete failed");
    });
  });
});
