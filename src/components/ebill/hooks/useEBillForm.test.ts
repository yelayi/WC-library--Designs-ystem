import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useEBillForm, formatEnterpriseIdForDisplay } from "./useEBillForm";
import { useTranslation } from "../../../language/LanguageContext";

vi.mock("../../../language/LanguageContext", () => ({
  useTranslation: vi.fn(),
}));

describe("useEBillForm Hook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useTranslation as any).mockReturnValue({ t: (key: string) => key });
  });

  describe("formatEnterpriseIdForDisplay", () => {
    it("formats enterprise ID correctly", () => {
      // It should prefix with CHE- and add dots between groups of 3
      expect(formatEnterpriseIdForDisplay("CHE123456789")).toBe(
        "CHE-123.456.789",
      );
      // Should handle non-alphanumeric correctly
      expect(formatEnterpriseIdForDisplay("CHE-123-456-789")).toBe(
        "CHE-123.456.789",
      );
      // Should handle if prefix is missing
      expect(formatEnterpriseIdForDisplay("123456789")).toBe("123456789"); // Normalizes it to max length if no CHE prefix
    });
  });

  it("initializes with default state", () => {
    const { result } = renderHook(() => useEBillForm(false));

    expect(result.current.activeTab).toBe("DETAILS");
    expect(result.current.activeLang).toBe("ENGLISH");
    expect(result.current.submitAttempted).toBe(false);
    expect(result.current.errors).toEqual({});
    expect(result.current.touchedFields).toEqual({});
    expect(result.current.dirtyFields).toEqual({});

    // Check initial form data
    expect(result.current.formData.legalName).toBe("");
    expect(result.current.formData.language).toBe("English");
  });

  it("handles input changes and tracks dirty state", () => {
    const { result } = renderHook(() => useEBillForm(false));

    act(() => {
      result.current.handleInputChange("legalName", "New Legal Name");
    });

    expect(result.current.formData.legalName).toBe("New Legal Name");
    expect(result.current.dirtyFields["legalName"]).toBe(true);
  });

  it("changes active tab when language changes", () => {
    const { result } = renderHook(() => useEBillForm(false));

    act(() => {
      // The select field uses English/German/French/Italian
      result.current.handleInputChange("language", "German");
    });

    expect(result.current.formData.language).toBe("German");
    // Active lang tab should automatically update to GERMAN
    expect(result.current.activeLang).toBe("GERMAN");
  });

  it("handles blur and tracks touched state", () => {
    const { result } = renderHook(() => useEBillForm(false));

    act(() => {
      result.current.handleBlur("sector");
    });

    expect(result.current.touchedFields["sector"]).toBe(true);
  });

  it("resets branding validation when changing default language", () => {
    const { result } = renderHook(() => useEBillForm(false));

    act(() => {
      // Change to German default
      result.current.handleInputChange("language", "German");
    });

    // Let's touch English branding fields
    act(() => {
      result.current.setTouchedFields({
        ...result.current.touchedFields,
        ENGLISH_displayName: true,
      });
      result.current.setErrors({
        ...result.current.errors,
        ENGLISH_displayName: "required_field",
      });
    });

    expect(result.current.touchedFields["ENGLISH_displayName"]).toBe(true);
    expect(result.current.errors["ENGLISH_displayName"]).toBe("required_field");

    act(() => {
      // When we change language default again (or trigger it), the hook's useEffect
      // should wipe branding validation for non-default inactive languages
      result.current.handleInputChange("language", "French");
      // Wait for useEffect to fire (in renderHook, effects fire synchronously in act)
    });

    // activeLang is now FRENCH, default is French. ENGLISH is non-default and inactive.
    // So ENGLISH validation errors and touched state should be wiped.
    expect(result.current.touchedFields["ENGLISH_displayName"]).toBeUndefined();
    expect(result.current.errors["ENGLISH_displayName"]).toBeUndefined();
  });

  it("runs manual full validation", () => {
    const { result } = renderHook(() => useEBillForm(false));

    let isValid = true;
    act(() => {
      isValid = result.current.runValidation(
        result.current.formData,
        "DETAILS",
        "ENGLISH",
        {},
        {},
        true,
      );
    });

    // Should fail because legalName is empty
    expect(isValid).toBe(false);
    expect(result.current.errors.legalName).toBeDefined();
  });
});
