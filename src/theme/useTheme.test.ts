import { describe, it, expect, vi, beforeEach } from "vitest";
import { useThemeStore, ThemeConfig } from "./useTheme";
import apiClient from "../services/api";

vi.mock("../services/api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe("useThemeStore", () => {
  const mockThemeData: ThemeConfig = {
    companyName: "Test Corp",
    tenantId: "t-123",
    partner_name: "Partner",
    theme: {
      light: {
        ui: { primary: "#fff", secondary: "#eee", background: "#000" },
        status: {
          error: "red",
          info: "blue",
          success: "green",
          warning: "yellow",
        },
        logo: {
          faviconUrl: "fav.ico",
          logoCollapsedUrl: "coll.png",
          logoUrl: "logo.png",
          width: "100",
        },
      },
      dark: {
        ui: { primary: "#000", secondary: "#111", background: "#fff" },
        status: {
          error: "red",
          info: "blue",
          success: "green",
          warning: "yellow",
        },
        logo: {
          faviconUrl: "fav-dark.ico",
          logoCollapsedUrl: "coll-dark.png",
          logoUrl: "logo-dark.png",
          width: "100",
        },
      },
    },
    fonts: {
      family: "Arial",
      "size-base": "16px",
    },
    borderRadius: "8px",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    useThemeStore.setState({
      themeConfig: null,
      isLoading: false,
      error: null,
    });
  });

  it("has correct initial state", () => {
    const state = useThemeStore.getState();
    expect(state.themeConfig).toBeNull();
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it("setThemeConfig updates the store", () => {
    useThemeStore.getState().setThemeConfig(mockThemeData);
    expect(useThemeStore.getState().themeConfig).toEqual(mockThemeData);
  });

  it("resetTheme clears the theme config and error", () => {
    useThemeStore.setState({ themeConfig: mockThemeData, error: "some error" });
    useThemeStore.getState().resetTheme();
    expect(useThemeStore.getState().themeConfig).toBeNull();
    expect(useThemeStore.getState().error).toBeNull();
  });

  it("fetchTheme correctly fetches and sets the theme config", async () => {
    (apiClient.get as vi.Mock).mockResolvedValue({
      data: { data: mockThemeData },
    });

    const promise = useThemeStore.getState().fetchTheme("test-tenant");

    // Check loading state while fetching
    expect(useThemeStore.getState().isLoading).toBe(true);

    await promise;

    expect(apiClient.get).toHaveBeenCalledWith(
      "/whitelabel/tenant-themes/config?tenant_name=test-tenant",
    );
    expect(useThemeStore.getState().isLoading).toBe(false);
    expect(useThemeStore.getState().themeConfig).toEqual(mockThemeData);
    expect(useThemeStore.getState().error).toBeNull();
  });

  it("fetchTheme sets error if API request fails", async () => {
    const errorMessage = "Network Error";
    (apiClient.get as vi.Mock).mockRejectedValue(new Error(errorMessage));

    await useThemeStore.getState().fetchTheme("test-tenant");

    expect(useThemeStore.getState().isLoading).toBe(false);
    expect(useThemeStore.getState().themeConfig).toBeNull();
    expect(useThemeStore.getState().error).toBe(errorMessage);
  });

  it("fetchTheme sets error if response is HTML (proxy misconfiguration)", async () => {
    (apiClient.get as vi.Mock).mockResolvedValue({
      data: "<!doctype html><html></html>",
    });

    await useThemeStore.getState().fetchTheme("test-tenant");

    expect(useThemeStore.getState().isLoading).toBe(false);
    expect(useThemeStore.getState().themeConfig).toBeNull();
    expect(useThemeStore.getState().error).toContain("API returned HTML");
  });

  it("fetchTheme sets error if response data is missing", async () => {
    (apiClient.get as vi.Mock).mockResolvedValue({ data: { data: undefined } });

    await useThemeStore.getState().fetchTheme("test-tenant");

    expect(useThemeStore.getState().error).toContain("Invalid theme data");
  });

  it("postTheme calls apiClient.post and updates state with the response", async () => {
    (apiClient.post as vi.Mock).mockResolvedValue({
      data: { data: mockThemeData },
    });
    useThemeStore.setState({ themeConfig: null });

    const promise = useThemeStore.getState().postTheme(mockThemeData, "test-tenant");

    expect(useThemeStore.getState().isLoading).toBe(true);

    await promise;

    expect(apiClient.post).toHaveBeenCalledWith(
      "/whitelabel/tenant-themes/config",
      { config: mockThemeData, tenant_name: "test-tenant" },
    );
    const state = useThemeStore.getState();
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.themeConfig).toEqual(mockThemeData);
  });

  it("postTheme sets error if API request fails", async () => {
    const errorMessage = "Server Error 500";
    (apiClient.post as vi.Mock).mockRejectedValue(new Error(errorMessage));

    await useThemeStore.getState().postTheme(mockThemeData, "test-tenant");

    expect(useThemeStore.getState().isLoading).toBe(false);
    expect(useThemeStore.getState().error).toBe(errorMessage);
  });

  it("postTheme sets error if response is HTML", async () => {
    (apiClient.post as vi.Mock).mockResolvedValue({
      data: "<!doctype html><html></html>",
    });

    await useThemeStore.getState().postTheme(mockThemeData, "test-tenant");

    expect(useThemeStore.getState().isLoading).toBe(false);
    expect(useThemeStore.getState().error).toContain("API returned HTML");
  });

  it("saveTheme and updateTheme aliases call postTheme as expected", async () => {
    (apiClient.post as vi.Mock).mockResolvedValue({
      data: { data: mockThemeData },
    });
    useThemeStore.setState({ themeConfig: null });

    const updatedData = { ...mockThemeData, companyName: "Updated Corp" };
    await useThemeStore.getState().saveTheme?.(updatedData);

    expect(apiClient.post).toHaveBeenCalled();
    expect(useThemeStore.getState().themeConfig).toBeDefined();

    const nextData = { ...mockThemeData, companyName: "Next Corp" };
    await useThemeStore.getState().updateTheme?.(nextData);

    expect(useThemeStore.getState().themeConfig).toBeDefined();
  });
});
