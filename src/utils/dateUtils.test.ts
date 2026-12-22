import { describe, it, expect } from "vitest";
import {
  formatDate,
  formatDateTime,
  formatDateForLocale,
  formatTimestamp,
  convertLocalToUtc,
  convertCetToUtc,
} from "./dateUtils";

describe("dateUtils - Date and DateTime localization", () => {
  it("should return empty string when input is empty or null", () => {
    expect(formatDate(null)).toBe("");
    expect(formatDateTime(undefined)).toBe("");
    expect(formatDateForLocale("")).toBe("");
    expect(formatTimestamp(null)).toBe("");
    expect(formatTimestamp(undefined)).toBe("");
    expect(formatTimestamp("")).toBe("");
    expect(convertLocalToUtc(null)).toBe("");
    expect(convertLocalToUtc(undefined)).toBe("");
    expect(convertLocalToUtc("")).toBe("");
  });

  describe("formatDate (date only)", () => {
    it("should format date for German (de) as DD.MM.YYYY", () => {
      const formatted = formatDate("2026-07-20T09:30:00", "de");
      expect(formatted).toBe("20.07.2026");
    });

    it("should format date for English (en) as MM/DD/YYYY", () => {
      const formatted = formatDate("2026-07-20T09:30:00", "en");
      expect(formatted).toBe("07/20/2026");
    });
  });

  describe("formatDateTime (date and time)", () => {
    it("should format datetime for German (de)", () => {
      const formatted = formatDateTime("2026-07-20T09:30:00", "de");
      expect(formatted).toContain("20.07.2026");
    });

    it("should format datetime for English (en)", () => {
      const formatted = formatDateTime("2026-07-20T09:30:00", "en");
      expect(formatted).toContain("07/20/2026");
    });
  });

  describe("formatDateForLocale", () => {
    it("should auto-detect date vs datetime based on includeTime flag", () => {
      const dateOnly = formatDateForLocale("2026-07-20T09:30:00", "de", false);
      expect(dateOnly).toBe("20.07.2026");

      const dateTime = formatDateForLocale("2026-07-20T09:30:00", "de", true);
      expect(dateTime).toContain("20.07.2026");
    });

    it("should handle Date objects", () => {
      const dateObj = new Date(2026, 6, 20, 14, 15);
      const formattedDe = formatDateForLocale(dateObj, "de", false);
      const formattedEn = formatDateForLocale(dateObj, "en", false);

      expect(formattedDe).toBe("20.07.2026");
      expect(formattedEn).toBe("07/20/2026");
    });

    it("should fallback to raw string if unparseable", () => {
      expect(formatDateForLocale("invalid-date-string", "de")).toBe(
        "invalid-date-string",
      );
    });
  });

  describe("formatTimestamp (browser local timezone)", () => {
    it("should format UTC timestamp using browser runtime local time like new Date()", () => {
      const utcIso = "2026-07-20T09:30:00Z";
      const expected = new Intl.DateTimeFormat("en", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }).format(new Date(utcIso));

      expect(formatTimestamp(utcIso, "en")).toBe(expected);
    });

    it("should format date only when options is false", () => {
      const utcIso = "2026-07-20T09:30:00Z";
      const expected = new Intl.DateTimeFormat("en", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date(utcIso));

      expect(formatTimestamp(utcIso, "en", false)).toBe(expected);
    });

    it("should handle space-separated datetime strings without T treating them as UTC", () => {
      const formatted = formatTimestamp("2026-07-20 09:30:00", "en");
      const expected = formatTimestamp("2026-07-20T09:30:00Z", "en");
      expect(formatted).toBe(expected);
    });

    it("should allow custom timezone override via options object", () => {
      const formattedBerlin = formatTimestamp("2026-07-20T09:30:00Z", "de", {
        timeZone: "Europe/Berlin",
      });
      // 09:30:00 UTC in July -> 11:30:00 CEST
      expect(formattedBerlin).toBe("20.07.2026, 11:30:00");

      const formattedKolkata = formatTimestamp("2026-07-20T09:30:00Z", "en", {
        timeZone: "Asia/Kolkata",
      });
      // 09:30:00 UTC -> 15:00:00 IST (03:00:00 PM)
      expect(formattedKolkata).toBe("07/20/2026, 03:00:00 PM");

      const formattedUtc = formatTimestamp("2026-07-20T09:30:00Z", "de", {
        timeZone: "UTC",
      });
      expect(formattedUtc).toBe("20.07.2026, 09:30:00");
    });

    it("should return raw string when date is invalid", () => {
      expect(formatTimestamp("not-a-date", "en")).toBe("not-a-date");
    });
  });

  describe("convertLocalToUtc (Browser Local to UTC for API queries)", () => {
    it("should convert local datetime string into UTC YYYY-MM-DDTHH:mm format", () => {
      const localStr = "2026-10-15T10:00";
      const result = convertLocalToUtc(localStr);

      // Verify it matches the browser local Date converted to ISO UTC
      const [y, m, d, hh, mm] = [2026, 10, 15, 10, 0];
      const expectedDate = new Date(y, m - 1, d, hh, mm, 0);
      expect(result).toBe(expectedDate.toISOString().slice(0, 16));
    });

    it("should convert Date objects to UTC format", () => {
      const date = new Date(2026, 9, 15, 14, 30);
      expect(convertLocalToUtc(date)).toBe(date.toISOString().slice(0, 16));
    });

    it("should parse datetime strings that already contain timezone indicators", () => {
      expect(convertLocalToUtc("2026-10-15T10:00:00Z")).toBe(
        "2026-10-15T10:00",
      );
      expect(convertLocalToUtc("2026-10-15T10:00:00+02:00")).toBe(
        "2026-10-15T08:00",
      );
    });

    it("convertCetToUtc should be a backward-compatible alias of convertLocalToUtc", () => {
      expect(convertCetToUtc).toBe(convertLocalToUtc);
      expect(convertCetToUtc("2026-10-15T10:00")).toBe(
        convertLocalToUtc("2026-10-15T10:00"),
      );
    });
  });
});
