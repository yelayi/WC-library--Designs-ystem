import React from "react";
import { render, screen } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import "@testing-library/jest-dom";
import {
  ThemeProvider,
  getActiveTenant,
  applyThemeToDom,
  isDarkmode,
} from "./ThemeProvider";
import { useThemeStore } from "./useTheme";

vi.mock("./useTheme", async (importOriginal) => {
  const actual = await importOriginal<any>();
  return {
    ...actual,
    useThemeStore: Object.assign(vi.fn(), {
      getState: vi.fn(),
      setState: vi.fn(),
    }),
  };
});

describe("ThemeProvider & Theme Utilities", () => {
  const mockTheme = {
    theme: {
      light: {
        ui: { primary: "#123456" },
        status: { error: "#ff0000" },
        logo: { faviconUrl: "light-fav.ico" },
      },
      dark: {
        ui: { primary: "#654321" },
        status: { error: "#aa0000" },
        logo: { faviconUrl: "dark-fav.ico" },
      },
    },
    fonts: {
      family: "Inter",
      "size-base": "14px",
    },
    borderRadius: "10px",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    document.documentElement.className = "";
    document.documentElement.style.cssText = "";
    document.head.innerHTML = "";
  });

  describe("isDarkmode", () => {
    it("returns true if html element has dark class", () => {
      document.documentElement.classList.add("dark");
      expect(isDarkmode()).toBe(true);
    });

    it("returns false if html element does not have dark class", () => {
      expect(isDarkmode()).toBe(false);
    });
  });

  describe("applyThemeToDom", () => {
    it("applies light theme tokens to DOM", () => {
      applyThemeToDom(mockTheme as any, false);
      const style = document.documentElement.style;

      expect(style.getPropertyValue("--color-primary")).toBe("#123456");
      expect(style.getPropertyValue("--color-status-error")).toBe("#ff0000");
      expect(style.getPropertyValue("--font-family")).toBe("Inter");
      expect(style.getPropertyValue("--font-size-base")).toBe("14px");
      expect(style.getPropertyValue("--border-radius")).toBe("10px");

      const link = document.querySelector(
        'link[rel~="icon"]',
      ) as HTMLLinkElement;
      expect(link.href).toContain("light-fav.ico");
    });

    it("applies dark theme tokens to DOM", () => {
      applyThemeToDom(mockTheme as any, true);
      const style = document.documentElement.style;

      expect(style.getPropertyValue("--color-primary")).toBe("#654321");
      expect(style.getPropertyValue("--color-status-error")).toBe("#aa0000");

      const link = document.querySelector(
        'link[rel~="icon"]',
      ) as HTMLLinkElement;
      expect(link.href).toContain("dark-fav.ico");
    });
  });

  describe("getActiveTenant", () => {
    it("returns explicitly provided tenantName", () => {
      expect(getActiveTenant("explicit-tenant")).toBe("explicit-tenant");
    });

    it("returns subdomain from window.location.hostname if no explicit name", () => {
      // JSDOM defaults to 'localhost'
      expect(getActiveTenant()).toBe("localhost");
    });
  });

  describe("ThemeProvider Component", () => {
    const mockFetchTheme = vi.fn();
    const mockResetTheme = vi.fn();

    beforeEach(() => {
      (useThemeStore as unknown as vi.Mock).mockReturnValue({
        themeConfig: null,
        fetchTheme: mockFetchTheme,
        resetTheme: mockResetTheme,
        error: null,
      });
    });

    it("returns null (blocks render) when theme is not loaded and allowFOUC is false", () => {
      const { container } = render(
        <ThemeProvider>
          <div>App Content</div>
        </ThemeProvider>,
      );

      expect(container).toBeEmptyDOMElement();
      expect(mockResetTheme).toHaveBeenCalled();
      expect(mockFetchTheme).toHaveBeenCalled();
    });

    it("renders children when allowFOUC is true even if theme is not loaded", () => {
      render(
        <ThemeProvider allowFOUC={true}>
          <div>App Content</div>
        </ThemeProvider>,
      );

      expect(screen.getByText("App Content")).toBeInTheDocument();
    });

    it("renders children when themeConfig is loaded", () => {
      (useThemeStore as unknown as vi.Mock).mockReturnValue({
        themeConfig: mockTheme,
        fetchTheme: mockFetchTheme,
        resetTheme: mockResetTheme,
        error: null,
      });

      render(
        <ThemeProvider>
          <div>App Content</div>
        </ThemeProvider>,
      );

      expect(screen.getByText("App Content")).toBeInTheDocument();
      // Should also apply css vars to DOM
      expect(
        document.documentElement.style.getPropertyValue("--color-primary"),
      ).toBeTruthy();
    });

    it("renders children when error is present (fallback)", () => {
      (useThemeStore as unknown as vi.Mock).mockReturnValue({
        themeConfig: null,
        fetchTheme: mockFetchTheme,
        resetTheme: mockResetTheme,
        error: "Fetch failed",
      });

      render(
        <ThemeProvider>
          <div>App Content</div>
        </ThemeProvider>,
      );

      expect(screen.getByText("App Content")).toBeInTheDocument();
    });
  });
});
