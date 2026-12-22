import apiClient from "../services/api";

export const getPermissionsResponse = async (
  role: string,
): Promise<string[]> => {
  try {
    const res = await apiClient.get(
      `/rbac/roles/${role}/permission-categories`,
    );
    // const res = await axios.get(`https://lukb.gate2b.net/api/v1/rbac/roles/${role}/permission-categories`)
    return res.data?.permission_categories || [];
  } catch (error) {
    console.error("Failed to fetch permissions:", error);
    return []; // Always return an array to prevent crashes
  }
};

export const getPermissionsForRole = async (
  role?: string | null,
): Promise<string[]> => {
  // Prevent bad API calls if role is missing
  if (!role) {
    return [];
  }

  return await getPermissionsResponse(role);
  // return permissions
};

export const hasPermission = (
  permissionsList: string[] = [],
  permission: string,
) => permissionsList.includes(permission);
