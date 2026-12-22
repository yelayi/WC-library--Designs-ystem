import { renderHook } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { useFormatTimestamp } from "./useFormatTimestamp";

vi.mock("../language/LanguageContext", () => ({
  useTranslation: () => ({
    language: "en",
  }),
}));

describe("useFormatTimestamp hook", () => {
  it("formats timestamp with default options in English", () => {
    const { result } = renderHook(() => useFormatTimestamp());
    const formatted = result.current("2026-08-09T12:30:00Z");
    expect(formatted).toBeDefined();
    expect(typeof formatted).toBe("string");
    expect(formatted).toContain("2026");
  });

  it("formats date only when false is passed as second argument", () => {
    const { result } = renderHook(() => useFormatTimestamp());
    const formatted = result.current("2026-08-09T12:30:00Z", false);
    expect(formatted).toBeDefined();
    expect(typeof formatted).toBe("string");
  });

  it("handles null and undefined gracefully", () => {
    const { result } = renderHook(() => useFormatTimestamp());
    expect(result.current(null)).toBe("");
    expect(result.current(undefined)).toBe("");
  });
});
