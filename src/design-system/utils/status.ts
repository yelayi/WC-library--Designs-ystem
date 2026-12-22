import type { Tone } from "../tokens";

/** Default mapping from status names (any case, `_` or space) to tones. Extend per feature via StatusBadge `toneMap`. */
export const STATUS_TONE: Record<string, Tone> = {
  active: "success",
  delivered: "success",
  processed: "success",
  success: "success",
  completed: "success",
  allowed: "success",
  enabled: "success",
  pending: "warning",
  warning: "warning",
  processing: "info",
  "in progress": "info",
  scheduled: "info",
  queued: "info",
  failed: "danger",
  error: "danger",
  rejected: "danger",
  "not allowed": "danger",
  inactive: "neutral",
  disabled: "neutral",
  draft: "neutral",
};

/** "Anna Keller" → "AK", "anna" → "AN", "" → "U". */
export function initialsOf(name?: string): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
