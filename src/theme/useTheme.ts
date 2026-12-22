import { create } from "zustand";
// import defaultTheme from "./defaultTheme";
import apiClient from "../services/api";

// export interface ThemeColors {
//   primary: string;
//   'primary-light': string;
//   secondary: string;
//   accent: string;
//   'brand-bright'?: string;
//   'brand-medium'?: string;
//   'brand-dark'?: string;
//   background: string;
//   surface: string;
//   'text-primary': string;
//   'text-secondary': string;
//   border?: string;
//   hover?: string;

//   // Keys sourced from the tenant API / dummyJson ui block
//   'brand-background'?: string;
//   'brand-primary'?: string;
//   'brand-secondary'?: string;

//   // Keys sourced from the tenant API / dummyJson status block
//   'status-error'?: string;
//   'status-info'?: string;
//   'status-success'?: string;
//   'status-warning'?: string;
// }

// export interface ThemeConfig {
//   companyName:string;
//   tenantId:string;
//   colors: BothColorTheme;
//   fonts: {
//     family: string;
//     'size-base': string;
//   };
//     borderRadius: string;
//     logo: string;
// }

export interface ThemeColors {
  primary: string;
  secondary: string;
  background: string;
}

export interface LogoProps {
  faviconUrl: string;
  logoCollapsedUrl: string;
  logoUrl: string;
  width: string;
}

export interface StatusColours {
  error: string;
  info: string;
  success: string;
  warning: string;
}

export interface BothColorTheme {
  light: {
    ui: ThemeColors;
    status: StatusColours;
    logo: LogoProps;
  };
  dark: {
    ui: ThemeColors;
    status: StatusColours;
    logo: LogoProps;
  };
}

export interface ThemeConfig {
  companyName: string;
  tenantId: string;
  partner_name: string;
  tenant_name?: string;
  theme: BothColorTheme;
  fonts: {
    family: string;
    "size-base": string;
  };
  borderRadius: string;
}

export interface ThemeStore {
  themeConfig: ThemeConfig | null;
  isLoading: boolean;
  error: string | null;
  setThemeConfig: (theme: ThemeConfig) => void;
  resetTheme: () => void;
  fetchTheme: (tenantId: string) => Promise<void>;
  postTheme: (
    theme: ThemeConfig,
    tenantName?: string,
  ) => Promise<ThemeConfig | void>;
  saveTheme?: (
    theme: ThemeConfig,
    tenantName?: string,
  ) => Promise<ThemeConfig | void>;
  updateTheme?: (
    theme: ThemeConfig,
    tenantName?: string,
  ) => Promise<ThemeConfig | void>;
}

export const useThemeStore = create<ThemeStore>((set, get) => ({
  themeConfig: null,
  isLoading: false,
  error: null,
  setThemeConfig: (theme) => set({ themeConfig: theme }),
  resetTheme: () => set({ themeConfig: null, error: null }),
  fetchTheme: async (tenantName?: string) => {
    // Set loading state before starting the fetch
    set({ isLoading: true, error: null });
    try {
      const env = (typeof window !== "undefined" && (window as any)._env_) || {};
      const targetTenant =
        tenantName ||
        env.VITE_THEME_TENANT_NAME ||
        (import.meta as any).env?.VITE_THEME_TENANT_NAME ||
        env.VITE_TENANT_NAME ||
        (import.meta as any).env?.VITE_TENANT_NAME ||
        (typeof window !== "undefined"
          ? window.location.hostname.split(".")[0]
          : "");

      const queryParams = new URLSearchParams();
      if (targetTenant) {
        queryParams.append('tenant_name', String(targetTenant));
      }
      const response = await apiClient.get(
        `/whitelabel/tenant-themes/config?${queryParams.toString()}`,
      );
      // const response = await axios.get(endpoint);
      console.log("response---------------------------", response);

      if (!response) {
        throw new Error(`Failed to fetch theme: ${response}`);
      }

      // Check if response is HTML (happens if API proxy fails and SPA serves index.html)
      if (
        typeof response.data === "string" &&
        response.data.toLowerCase().includes("<!doctype html>")
      ) {
        throw new Error(
          "API returned HTML instead of JSON. Endpoint might be missing or proxy misconfigured.",
        );
      }

      const data: ThemeConfig = response.data?.data;

      console.log("data-----------", data);

      if (!data) {
        throw new Error("Invalid theme data structure or data is undefined");
      }

      // Update store with the fetched theme
      set({ themeConfig: data, isLoading: false });
    } catch (err: any) {
      // Handle errors appropriately and fallback to defaultTheme
      set({
        themeConfig: null,
        error: err.message || "An unknown error occurred",
        isLoading: false,
      });
    }
  },

  postTheme: async (theme: ThemeConfig, tenantName?: string) => {
    // Set loading state before starting the post
    set({ isLoading: true, error: null });
    try {
      const env = (typeof window !== "undefined" && (window as any)._env_) || {};
      const targetTenant =
        tenantName ||
        theme.tenant_name ||
        env.VITE_THEME_TENANT_NAME ||
        (import.meta as any).env?.VITE_THEME_TENANT_NAME ||
        env.VITE_TENANT_NAME ||
        (import.meta as any).env?.VITE_TENANT_NAME ||
        (typeof window !== "undefined"
          ? window.location.hostname.split(".")[0]
          : "");

      const payload: any = {
        config:theme,
        tenant_name: targetTenant,
        // config: "theme"
      };

      const endpoint = `/whitelabel/tenant-themes/config`;

      const response = await apiClient.post(endpoint, payload);
      console.log("postTheme response---------------------------", response);

      if (!response) {
        throw new Error(`Failed to post theme: ${response}`);
      }

      // Check if response is HTML (happens if API proxy fails and SPA serves index.html)
      if (
        typeof response.data === "string" &&
        response.data.toLowerCase().includes("<!doctype html>")
      ) {
        throw new Error(
          "API returned HTML instead of JSON. Endpoint might be missing or proxy misconfigured.",
        );
      }

      const data: ThemeConfig = response.data?.data || payload;

      // Update store state with the posted theme configuration
      set({ themeConfig: data, isLoading: false, error: null });
      return data;
    } catch (err: any) {
      set({
        error: err.message || "An unknown error occurred while posting theme",
        isLoading: false,
      });
    }
  },

  saveTheme: async (theme: ThemeConfig, tenantName?: string) => {
    return get().postTheme(theme, tenantName);
  },

  updateTheme: async (theme: ThemeConfig, tenantName?: string) => {
    return get().postTheme(theme, tenantName);
  },
}));
