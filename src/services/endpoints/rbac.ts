import apiClient from "../api";

export interface TenantRole {
  role_id: string;
  role_name: string;
  role_type?: string;
  description?: string;
  id?: string;
  name?: string;
}

export interface RolesResponse {
  roles: TenantRole[];
  data?: TenantRole[];
  count?: number;
  total?: number;
}

export const getRolesList = async () => {
  return apiClient.get<RolesResponse>("/rbac/roles");
};

export const getRolesListWithPolicy = async () => {
    return apiClient.get<RolesResponse>("/rbac/roles/with-policy-bundles");
};