import { twMerge } from "tailwind-merge";

/**
 * Join class names and resolve Tailwind conflicts, so a consumer's `className`
 * always wins over the component's defaults (`cn("h-11 px-4", "h-9")` → `"px-4 h-9"`).
 * Falsy values (false, null, undefined, 0, "") are skipped.
 */
export function cn(...inputs: unknown[]): string {
  return twMerge(
    inputs
      .filter((x): x is string => typeof x === "string" && x.length > 0)
      .join(" "),
  );
}
