import { useCallback } from "react";
import { useTranslation } from "../language/LanguageContext";
import { formatTimestamp } from "../utils/dateUtils";

/**
 * Hook that returns a memoized formatTimestamp function bound to the active application language.
 * Formats timestamps in the user's browser local timezone.
 *
 * @example
 * const formatTimestamp = useFormatTimestamp();
 * formatTimestamp(log.timestamp);        // Date & Time in local timezone: e.g. "09/08/2026, 04:30:15 PM" (or "08.09.2026, 16:30:15" for German)
 * formatTimestamp(log.timestamp, false); // Date Only in local timezone:   e.g. "09/08/2026" (or "08.09.2026" for German)
 */
export const useFormatTimestamp = () => {
  const { language } = useTranslation();

  return useCallback(
    (
      raw?: string | Date | number | null,
      options?: boolean | Intl.DateTimeFormatOptions,
    ) => {
      return formatTimestamp(raw, language, options);
    },
    [language],
  );
};

export default useFormatTimestamp;
