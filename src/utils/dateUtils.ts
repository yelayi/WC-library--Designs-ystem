/**
 * Utility functions for locale-aware date and datetime formatting in SmartDocs components,
 * matching OctoSuite's date/datetime Intl formatting standards.
 */

const getLocale = (lang: string = "de"): string => {
  return lang === "de" || lang === "de-DE" ? "de-DE" : "en-US";
};

const parseInputDate = (raw: any): Date | null => {
  if (!raw && raw !== 0) return null;
  if (raw instanceof Date) return isNaN(raw.getTime()) ? null : raw;

  const str = String(raw).trim();
  if (!str) return null;

  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    const parsed = Date.parse(str);
    if (!isNaN(parsed)) return new Date(parsed);
    const parts = str.slice(0, 10).split("-");
    const d = new Date(
      Number(parts[0]),
      Number(parts[1]) - 1,
      Number(parts[2]),
    );
    return isNaN(d.getTime()) ? null : d;
  }

  if (/^\d{2}\.\d{2}\.\d{4}/.test(str)) {
    const [dd, mm, yyyy] = str.split(".");
    const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    return isNaN(d.getTime()) ? null : d;
  }

  if (/^\d{2}-\d{2}-\d{4}/.test(str)) {
    const [dd, mm, yyyy] = str.split("-");
    const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    return isNaN(d.getTime()) ? null : d;
  }

  const n = Number(raw);
  if (!isNaN(n) && str !== "") {
    const d = new Date(n);
    return isNaN(d.getTime()) ? null : d;
  }

  const parsed = Date.parse(str);
  if (!isNaN(parsed)) return new Date(parsed);

  return null;
};

/**
 * Formats date only (e.g. 20.07.2026 for German 'de', 07/20/2026 for English 'en')
 */
export const formatDate = (raw: any, lang: string = "de"): string => {
  if (!raw && raw !== 0) return "";
  const d = parseInputDate(raw);
  if (!d) return String(raw);

  const locale = getLocale(lang);
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
};

/**
 * Formats date and time (datetime, e.g. 20.07.2026, 09:30 for German 'de')
 */
export const formatDateTime = (
  raw: any,
  lang: string = "de",
  includeSeconds: boolean = false,
): string => {
  if (!raw && raw !== 0) return "";
  const d = parseInputDate(raw);
  if (!d) return String(raw);

  const locale = getLocale(lang);
  const options: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    ...(includeSeconds ? { second: "2-digit" } : {}),
    hour12: !(lang === "de" || lang === "de-DE"),
  };

  return new Intl.DateTimeFormat(locale, options).format(d);
};

/**
 * Unified date/datetime formatter for locale support
 */
export const formatDateForLocale = (
  raw: any,
  lang: string = "de",
  includeTime: boolean = true,
  options?: Intl.DateTimeFormatOptions,
): string => {
  if (!raw && raw !== 0) return "";
  const d = parseInputDate(raw);
  if (!d) return String(raw);

  const locale = getLocale(lang);
  if (options) {
    return new Intl.DateTimeFormat(locale, options).format(d);
  }

  if (!includeTime) {
    return formatDate(raw, lang);
  }

  const strRaw = String(raw);
  const hasTime =
    strRaw.includes(":") ||
    (strRaw.includes("T") && strRaw.length > 10) ||
    raw instanceof Date ||
    typeof raw === "number";

  return hasTime ? formatDateTime(raw, lang) : formatDate(raw, lang);
};

/**
 * Formats an ISO string, Date, or timestamp into a locale-aware date-time string in the user's browser local time zone.
 *
 * @param raw - The date string, Date object, or timestamp number.
 * @param lang - Target locale (defaults to 'en').
 * @param options - `false` for date only, `true` or omitted for full date-time with seconds, or a custom `Intl.DateTimeFormatOptions` object.
 *
 * @example
 * formatTimestamp('2026-09-08T14:30:00Z', 'en') // Formatted in browser local time
 * formatTimestamp('2026-09-08T14:30:00Z', 'en', false) // "09/08/2026" (date only)
 */
export const formatTimestamp = (
  raw?: string | Date | number | null,
  lang: string = "en",
  options?: boolean | Intl.DateTimeFormatOptions,
): string => {
  if (!raw && raw !== 0) return "";
  try {
    let normalized = raw;
    if (typeof raw === "string") {
      let str = raw.trim();
      if (!str) return "";
      if (str.includes(" ") && !str.includes("T")) {
        str = str.replace(" ", "T");
      }
      // If ISO datetime string lacks timezone offset (e.g. "2026-09-08T14:30:00"), treat as UTC
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(str)) {
        str = `${str}Z`;
      }
      normalized = str;
    }

    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) {
      return String(raw);
    }

    const dateOnlyOptions: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    };

    const dateTimeOptions: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    };

    let resolvedOptions: Intl.DateTimeFormatOptions;
    if (typeof options === "boolean") {
      resolvedOptions = options ? dateTimeOptions : dateOnlyOptions;
    } else if (options) {
      resolvedOptions = { ...dateTimeOptions, ...options };
    } else {
      resolvedOptions = dateTimeOptions;
    }

    return new Intl.DateTimeFormat(lang || "en", resolvedOptions).format(date);
  } catch {
    return String(raw ?? "");
  }
};

/**
 * Converts a browser local date/datetime string or Date object into a UTC ISO string
 * formatted as "YYYY-MM-DDTHH:mm" for backend API query filtering.
 *
 * @param dateInput - The date string (e.g. "2026-10-15T10:00" or "2026-10-15") or Date in browser local time.
 * @returns UTC formatted string "YYYY-MM-DDTHH:mm" (e.g. "2026-10-15T04:30")
 */
export const convertLocalToUtc = (
  dateInput?: string | Date | number | null,
): string => {
  if (!dateInput && dateInput !== 0) return "";
  if (dateInput instanceof Date) {
    if (isNaN(dateInput.getTime())) return "";
    return dateInput.toISOString().slice(0, 16);
  }

  const str = String(dateInput).trim();
  if (!str) return "";

  // If string has explicit timezone indicator after time (e.g. Z or +02:00 or -05:00), parse directly
  if (
    /T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}(?::?\d{2})?)$/.test(str)
  ) {
    const d = new Date(str);
    return isNaN(d.getTime()) ? str : d.toISOString().slice(0, 16);
  }

  // Parse local datetime components
  const match = str.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2}))?)?$/,
  );
  if (match) {
    const [_, y, m, d, hh = "00", mm = "00", ss = "00"] = match;
    const localDate = new Date(
      parseInt(y, 10),
      parseInt(m, 10) - 1,
      parseInt(d, 10),
      parseInt(hh || "00", 10),
      parseInt(mm || "00", 10),
      parseInt(ss || "00", 10),
    );
    return isNaN(localDate.getTime())
      ? str
      : localDate.toISOString().slice(0, 16);
  }

  const d = new Date(str);
  return isNaN(d.getTime()) ? str : d.toISOString().slice(0, 16);
};

export const convertCetToUtc = convertLocalToUtc;
