import {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
} from "react";
import { getPermissionsForRole, hasPermission } from "../auth/permissions";

export interface User {
  id: string; // Unified: can be tenantuser_identity_id or entityuser_identity_id
  companyId: string; // Unified: fk_mdm_entity_id or companyId
  email: string;
  firstName: string;
  lastName: string;
  role?: string;
  role_name?: string;
  groups?: string[];
  language?: string;
  avatarInitials?: string;
  // Legacy mapping properties for backwards compatibility
  entityuser_identity_id?: string | null;
  fk_mdm_entity_id?: string | null;
}

export interface AuthState {
  user: User | null;
  ssoLogoutUrl: string | null;
  loginType: string | null;
  authenticated: boolean;
  isLoading: boolean;
  permissions: string[];
  can: (permission: string) => boolean;
  channelList: any[] | null;
  serviceList: any[] | null;
  fk_mdm_entity_id?: string | null;
  refetchAuth: () => Promise<void>;
}

const defaultState: AuthState = {
  user: null,
  ssoLogoutUrl: null,
  loginType: null,
  authenticated: false,
  isLoading: true,
  permissions: [],
  can: () => false,
  channelList: null,
  serviceList: null,
  refetchAuth: async () => {},
};

const AuthContext = createContext<AuthState>(defaultState);

export interface AuthProviderProps {
  children: ReactNode;
  // Pass fetching logic via props to decouple library from specific axios configurations
  fetchUser: () => Promise<{
    user: User;
    ssoLogoutUrl: string | null;
    loginType: string | null;
    authenticated: boolean;
  }>;
  fetchChannels?: () => Promise<any[]>;
  fetchServices?: () => Promise<any[]>;
}

export const AuthProvider = ({
  children,
  fetchUser,
  fetchChannels,
  fetchServices,
}: AuthProviderProps) => {
  const [auth, setAuth] = useState<AuthState>(defaultState);

  const fetchInitialData = async () => {
    try {
      const userData = await fetchUser();
      if (!userData?.loginType) return;
      const permissions = await getPermissionsForRole(userData.user.role);

      let channelsData = [];
      let servicesData = [];

      try {
        const promises = [];
        // Add individual catch blocks so one failure doesn't reject the whole Promise.all
        if (fetchChannels)
          promises.push(
            fetchChannels().catch((err) => {
              console.error("Failed to fetch channels:", err);
              return [];
            }),
          );
        if (fetchServices)
          promises.push(
            fetchServices().catch((err) => {
              console.error("Failed to fetch services:", err);
              return [];
            }),
          );

        const results = await Promise.all(promises);
        if (fetchChannels) channelsData = results[0] || [];
        if (fetchServices) servicesData = results[fetchChannels ? 1 : 0] || [];
      } catch (err) {
        console.error("Failed to fetch channels or services during load:", err);
      }

      setAuth((prev) => ({
        ...prev,
        user: userData.user,
        loginType: userData.loginType,
        ssoLogoutUrl: userData.ssoLogoutUrl,
        authenticated: userData.authenticated,
        isLoading: false,
        permissions,
        can: (permission) => hasPermission(permissions, permission),
        channelList: channelsData,
        serviceList: servicesData,
        fk_mdm_entity_id:
          userData.user.fk_mdm_entity_id || userData.user.companyId || null,
      }));
    } catch (error) {
      console.log("error", error);

      setAuth((prev) => ({
        ...defaultState,
        refetchAuth: prev.refetchAuth,
        isLoading: false,
      }));
    }
  };

  useEffect(() => {
    fetchInitialData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = { ...auth, refetchAuth: fetchInitialData };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
