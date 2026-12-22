/* eslint-disable react-refresh/only-export-components */
import React, { useEffect } from "react";
import { useThemeStore, ThemeConfig } from "./useTheme";
import defaultTheme from "./defaultTheme";

/**
 * Converts a ThemeConfig object into CSS custom properties
 * applied directly to the document root (<html> element).
 * This allows every app in the micro frontend to react to theme changes.
 */

export function isDarkmode(): boolean {
  return document.documentElement.classList.contains("dark");
}
export function applyThemeToDom(
  theme: ThemeConfig | null,
  isDark: boolean,
): void {
  if (!theme) return;
  const root = document.documentElement;
  const activeColors = isDark ? theme.theme?.dark : theme.theme?.light;

  // Inject favicon
  const faviconUrl = activeColors?.logo?.faviconUrl;
  if (faviconUrl) {
    let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = faviconUrl;
  }

  // Inject UI color tokens
  if (activeColors?.ui) {
    Object.entries(activeColors.ui).forEach(([key, value]) => {
      if (!value) return;
      const cssVar = `--color-${key}`;
      if (root.style.getPropertyValue(cssVar) !== String(value)) {
        root.style.setProperty(cssVar, String(value));
      }
    });
  }

  // Inject Status color tokens
  if (activeColors?.status) {
    Object.entries(activeColors.status).forEach(([key, value]) => {
      if (!value) return;
      const cssVar = `--color-status-${key}`;
      if (root.style.getPropertyValue(cssVar) !== String(value)) {
        root.style.setProperty(cssVar, String(value));
      }
    });
  }

  // Inject typography tokens
  if (theme.fonts) {
    root.style.setProperty("--font-family", theme.fonts.family);
    root.style.setProperty("--font-size-base", theme.fonts["size-base"]);
  }

  // Inject border-radius token
  if (theme.borderRadius) {
    root.style.setProperty("--border-radius", theme.borderRadius);
  }
}

// https://iomarket.gate2b.net/
// https://demo-octosuite.iomarket.in/
/**
 * Resolves the active tenant name with the following priority:
 * 1. Explicitly provided tenantName
 * 2. Theme tenant name environment variable (runtime or build-time)
 * 3. Tenant name environment variable (runtime or build-time)
 * 4. Subdomain from window.location.hostname
 */
export function getActiveTenant(tenantName?: string): string {
  if (tenantName) return tenantName;

  const env = (typeof window !== "undefined" && (window as any)._env_) || {};
  const envTenant =
    env.VITE_THEME_TENANT_NAME ||
    import.meta.env?.VITE_THEME_TENANT_NAME ||
    env.VITE_TENANT_NAME ||
    import.meta.env?.VITE_TENANT_NAME;

  return (
    envTenant ||
    (typeof window !== "undefined"
      ? window.location.hostname.split(".")[0]
      : "") ||
    ""
  );
}

/**
 * Standalone hook — use this in any component that needs the theme to be loaded,
 * even if it lives outside a <ThemeProvider>.
 * Safe to call in multiple components; the fetch only runs once (guarded by isLoading).
 */
export function useEnsureTheme(tenantName?: string) {
  const { themeConfig, fetchTheme, isLoading } = useThemeStore();
  const activeTenant = getActiveTenant(tenantName);

  console.log("activeTenant", activeTenant);

  useEffect(() => {
    if (!themeConfig && !isLoading) {
      fetchTheme(activeTenant);
    }
  }, [activeTenant]); // eslint-disable-line react-hooks/exhaustive-deps

  return useThemeStore();
}

interface ThemeProviderProps {
  children: React.ReactNode;
  /**
   * When true, renders children even while theme is loading.
   * Set to false (default) to prevent Flash of Unstyled Content.
   */
  allowFOUC?: boolean;
  tenantName?: string;
}

export function ThemeProvider({
  children,
  allowFOUC = false,
  tenantName,
}: ThemeProviderProps) {
  const { themeConfig, fetchTheme, resetTheme, error } = useThemeStore();
  const activeTenant = getActiveTenant(tenantName);

  // Always re-fetch on every mount (i.e. every page refresh).
  // resetTheme sets themeConfig → null so the store is clean before the new fetch.
  useEffect(() => {
    resetTheme();
    fetchTheme(activeTenant);
  }, [activeTenant]); // eslint-disable-line react-hooks/exhaustive-deps

  // Apply theme to the DOM whenever themeConfig changes
  useEffect(() => {
    const activeTheme = themeConfig || defaultTheme;
    applyThemeToDom(activeTheme, isDarkmode());

    // React to dark-mode class toggles on <html>
    const observer = new MutationObserver(() => {
      applyThemeToDom(activeTheme, isDarkmode());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, [themeConfig, error]);

  // Block render until theme is ready (prevents FOUC).
  // Bypass if there's an error (renders with defaultTheme) or allowFOUC is true.
  if (!themeConfig && !error && !allowFOUC) {
    return null;
  }

  return <>{children}</>;
}
