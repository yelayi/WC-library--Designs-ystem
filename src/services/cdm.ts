import apiClient from "./api";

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

const buildUserPayload = (
  entityId: string,
  user: NewUserForm | UpdateUserForm,
) => ({
  fk_mdm_entity_id: entityId,
  extra_attributes: {
    firstName: user.firstName || "",
    lastName: user.lastName || "",
    email: user.email || "",
    role: user.role || "Viewer",
    status: user.status || "Active",
    avatarInitials: getAvatarInitials(
      `${user.firstName || ""} ${user.lastName || ""}`.trim(),
    ),
    authorizedChannels: user.authorizedChannels || [],
    language:
      user.language ||
      (typeof localStorage !== "undefined"
        ? localStorage.getItem("octosuite_lang")
        : null) ||
      "de",
  },
});

export const addEntityUser = async (
  entityId: string,
  newUser: NewUserForm,
): Promise<any> => {
  const payload = { EntityUserIdentity: [buildUserPayload(entityId, newUser)] };
  return await apiClient.post("/cdm/entity-user-identity", payload);
};

export const updateEntityUser = async (
  entityId: string,
  userId: string,
  user: UpdateUserForm,
): Promise<any> => {
  const payload = { EntityUserIdentity: [buildUserPayload(entityId, user)] };
  console.log("payload", payload);

  return await apiClient.put(`/cdm/entity-user-identity/${userId}`, payload);
};

export const getDeliveryRouting = async (entityId: string): Promise<any> => {
  return await apiClient.get(`/cdm/delivery-routing/${entityId}`);
};

export const updateDeliveryRouting = async (
  entityId: string,
  payload: any,
): Promise<any> => {
  return await apiClient.put(`/cdm/delivery-routing/${entityId}`, payload);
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
