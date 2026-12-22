import apiClient from "./api";

export interface RawApiUser {
  entityuser_identity_id: number | string;
  fk_mdm_entity_id: string;
  immutable_sub: string | null;
  last_login_sync: string | null;
  extra_attributes: {
    firstName: string;
    lastName: string;
    role: string;
    email: string;
    avatarInitials: string;
    status?: string;
    authorizedChannels?: string[];
    language?: string;
  };
}

export interface NewUserForm {
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  status?: string;
  authorizedChannels?: string[];
  language?: string;
}

export type UpdateUserForm = Partial<NewUserForm>;

const getAvatarInitials = (name?: string) =>
  (name || "User")
    .split(" ")
    .filter(Boolean)
    .map((part: string) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "U";

const buildTenantUserPayload = (user: UpdateUserForm) => ({
  extra_attributes: {
    firstName: user.firstName || "",
    lastName: user.lastName || "",
    email: user.email || "",
    role: user.role || "Viewer",
    status: user.status || "Active",
    avatarInitials: getAvatarInitials(
      `${user.firstName || ""} ${user.lastName || ""}`.trim(),
    ),
    language: user.language || "en",
  },
});

export const updateTenantUser = async (
  userId: string,
  user: UpdateUserForm,
): Promise<any> => {
  const payload = { TenantUserIdentity: [buildTenantUserPayload(user)] };
  console.log("payload", payload);

  return await apiClient.put(`/cdm/tenant-user-identity/${userId}`, payload);
};

export const getMe = async (params?: Record<string, any>): Promise<any> => {
  return await apiClient.get("/cdm/me", { params });
};

export const deleteUser = async (identityId: string): Promise<any> => {
  return await apiClient.delete(`/cdm/entity-user-identity/${identityId}`);
};

export const deleteEntityUser = async (identityId: string): Promise<any> => {
  try {
    return await deleteUser(identityId);
  } catch (error) {
    console.error(`Failed to delete entity user ${identityId}:`, error);
    throw error;
  }
};
