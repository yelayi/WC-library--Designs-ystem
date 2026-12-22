import type React from "react";

export interface SelectOption {
  value: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
}

/** Options may be plain strings/numbers or full option objects. */
export type SelectOptionInput =
  | string
  | number
  | {
      value: string | number;
      label: React.ReactNode;
      description?: React.ReactNode;
      disabled?: boolean;
    };

/** Turn any accepted option shape into `{ value: string, label, … }`. */
export function normalizeOptions(
  options: SelectOptionInput[] = [],
): SelectOption[] {
  return options.map((o) =>
    typeof o === "object" && o !== null
      ? {
          value: String(o.value),
          label: o.label,
          description: o.description,
          disabled: o.disabled,
        }
      : { value: String(o), label: String(o) },
  );
}
