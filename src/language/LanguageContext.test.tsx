import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import "@testing-library/jest-dom";
import { useTranslation, LanguageProvider } from "./LanguageContext";

vi.mock("../data/locales", () => ({
  appTranslations: {
    octosuite: {
      en: {
        hello: "Hello",
        welcome: "Welcome {name}",
        missing_in_de: "Only in English",
      },
      de: {
        hello: "Hallo",
        welcome: "Willkommen {name}",
      },
    },
    smartdoc: {
      en: {},
      de: {},
    },
  },
  loadAppTranslations: vi.fn().mockResolvedValue(undefined),
}));

describe("LanguageContext", () => {
  let originalLocalStorage: Storage;

  beforeEach(() => {
    originalLocalStorage = window.localStorage;
    const localStorageMock = (function () {
      let store: Record<string, string> = {};
      return {
        getItem(key: string) {
          return store[key] || null;
        },
        setItem(key: string, value: string) {
          store[key] = value.toString();
        },
        clear() {
          store = {};
        },
        removeItem(key: string) {
          delete store[key];
        },
        length: 0,
        key: (index: number) => null,
      };
    })();

    Object.defineProperty(window, "localStorage", {
      value: localStorageMock,
    });

    window.localStorage.clear();
    // Reset zustand store state
    useTranslation.setState({ language: "de", app: "octosuite" });
  });

  afterEach(() => {
    Object.defineProperty(window, "localStorage", {
      value: originalLocalStorage,
    });
  });

  describe("useTranslation Store", () => {
    it("initializes with default language de when localStorage is empty", () => {
      expect(useTranslation.getState().language).toBe("de");
    });

    it("sets language and updates localStorage", () => {
      const { setLanguage } = useTranslation.getState();

      setLanguage("en");

      expect(useTranslation.getState().language).toBe("en");
      expect(window.localStorage.getItem("octosuite_lang")).toBe("en");
    });

    it("translates correctly based on current language", () => {
      useTranslation.setState({ language: "en" });
      expect(useTranslation.getState().t("hello" as any)).toBe("Hello");

      useTranslation.setState({ language: "de" });
      expect(useTranslation.getState().t("hello" as any)).toBe("Hallo");
    });

    it("replaces variables in translations", () => {
      useTranslation.setState({ language: "en" });
      expect(
        useTranslation.getState().t("welcome" as any, { name: "John" }),
      ).toBe("Welcome John");

      useTranslation.setState({ language: "de" });
      expect(
        useTranslation.getState().t("welcome" as any, { name: "Jane" }),
      ).toBe("Willkommen Jane");
    });

    it("falls back to English if translation is missing in current language", () => {
      useTranslation.setState({ language: "de" });
      expect(useTranslation.getState().t("missing_in_de" as any)).toBe(
        "Only in English",
      );
    });

    it("returns the key if translation is missing in both current language and English", () => {
      useTranslation.setState({ language: "de" });
      expect(useTranslation.getState().t("does_not_exist" as any)).toBe(
        "does_not_exist",
      );
    });
  });

  describe("LanguageProvider", () => {
    it("renders children correctly after ready", async () => {
      render(
        <LanguageProvider>
          <div data-testid="child">Test Child</div>
        </LanguageProvider>,
      );

      await waitFor(() => {
        expect(screen.getByTestId("child")).toBeInTheDocument();
        expect(screen.getByText("Test Child")).toBeInTheDocument();
      });
    });
  });
});
