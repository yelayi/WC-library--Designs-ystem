import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { cn } from "../utils/cn";
import { fieldSize, radius, tw, type, type ControlSize } from "../tokens";
import { Field, type FieldProps } from "./Field";
import { useFieldIds } from "../utils/useFieldIds";
import {
  normalizeOptions,
  type SelectOption,
  type SelectOptionInput,
} from "../utils/options";

/* ------------------------------------------------------------------ Select (native) */

export interface SelectProps
  extends Omit<React.ComponentProps<"select">, "size">, FieldProps {
  /** Options to render. You can also pass <option> children instead. */
  options?: SelectOptionInput[];
  /** Adds a first, empty option with this text. */
  placeholder?: string;
  size?: ControlSize;
  containerClassName?: string;
}

/**
 * Native <select> styled like the other fields. Best choice for forms: keyboard, mobile
 * and screen readers work out of the box, and `onChange` receives the normal change event.
 */
export function Select({
  label,
  hint,
  error,
  required,
  tooltip,
  options,
  placeholder,
  size = "md",
  id,
  className,
  containerClassName,
  children,
  ...rest
}: SelectProps) {
  const { controlId, messageId, describedBy } = useFieldIds(
    id,
    !!(error || hint),
  );
  const items = options ? normalizeOptions(options) : null;
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      tooltip={tooltip}
      htmlFor={controlId}
      messageId={messageId}
      className={containerClassName}
    >
      <div className="relative">
        <select
          id={controlId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            tw.field,
            radius.standard,
            fieldSize[size],
            "appearance-none cursor-pointer pr-10",
            "[&>option]:bg-white [&>option]:text-brand-text dark:[&>option]:bg-brand-text dark:[&>option]:text-gray-100",
            error && tw.fieldInvalid,
            className,
          )}
          {...rest}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {items
            ? items.map((o) => (
                <option key={o.value} value={o.value} disabled={o.disabled}>
                  {typeof o.label === "string" || typeof o.label === "number"
                    ? o.label
                    : o.value}
                </option>
              ))
            : children}
        </select>
        <ChevronDown
          size={16}
          aria-hidden
          className="absolute right-3.5 top-0 bottom-0 my-auto text-gray-400 pointer-events-none"
        />
      </div>
    </Field>
  );
}

/* --------------------------------------------------------------- Combobox (custom) */

export interface ComboboxProps extends FieldProps {
  options: SelectOptionInput[];
  value?: string | number | null;
  /** Called with the selected option's value (always a string). */
  onChange?: (value: string) => void;
  placeholder?: React.ReactNode;
  size?: ControlSize;
  disabled?: boolean;
  /** Adds a filter box at the top of the list. */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Text when no option matches the filter. */
  emptyText?: React.ReactNode;
  /** Extra element shown at the right of the trigger (e.g. a count). */
  rightElement?: React.ReactNode;
  id?: string;
  className?: string;
  /** Class for the trigger button. */
  triggerClassName?: string;
  "aria-label"?: string;
}

/**
 * Custom dropdown for rich options (descriptions, disabled items, search).
 * Keyboard: ↑/↓ to move, Enter to pick, Esc to close, type to filter when `searchable`.
 */
export function Combobox({
  label,
  hint,
  error,
  required,
  tooltip,
  options,
  value,
  onChange,
  placeholder = "Select…",
  size = "md",
  disabled,
  searchable,
  searchPlaceholder = "Search…",
  emptyText = "No results",
  rightElement,
  id,
  className,
  triggerClassName,
  "aria-label": ariaLabel,
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();
  const { controlId, messageId, describedBy } = useFieldIds(
    id,
    !!(error || hint),
  );

  const all = useMemo(() => normalizeOptions(options), [options]);
  const current = value === undefined || value === null ? "" : String(value);
  const selected = all.find((o) => o.value === current);
  const visible = useMemo(() => {
    if (!searchable || !query) return all;
    const q = query.toLowerCase();
    return all.filter((o) =>
      String(typeof o.label === "string" ? o.label : o.value)
        .toLowerCase()
        .includes(q),
    );
  }, [all, query, searchable]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  useEffect(() => {
    if (open) {
      setActive(
        Math.max(
          0,
          visible.findIndex((o) => o.value === current),
        ),
      );
    } else {
      setQuery("");
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (o: SelectOption) => {
    if (o.disabled) return;
    onChange?.(o.value);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (
      !open &&
      (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ")
    ) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!open) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      let next = active;
      for (let i = 0; i < visible.length; i++) {
        next = (next + step + visible.length) % visible.length;
        if (!visible[next].disabled) break;
      }
      setActive(next);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (visible[active]) pick(visible[active]);
    }
  };

  const isSm = size === "sm";

  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      tooltip={tooltip}
      htmlFor={controlId}
      messageId={messageId}
      className={className}
    >
      <div ref={root} className="relative" onKeyDown={onKeyDown}>
        <button
          id={controlId}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          aria-label={ariaLabel}
          onClick={() => setOpen((o) => !o)}
          className={cn(
            tw.field,
            radius.standard,
            fieldSize[size],
            "flex items-center justify-between gap-2 text-left cursor-pointer",
            open && "border-brand-dark ring-2 ring-brand-dark/15",
            error && tw.fieldInvalid,
            triggerClassName,
          )}
        >
          <span
            className={cn(
              "truncate",
              !selected && !current && "text-gray-400 dark:text-gray-500",
            )}
          >
            {selected ? selected.label : current || placeholder}
          </span>
          <span className="flex items-center gap-2 shrink-0">
            {rightElement}
            <ChevronDown
              size={isSm ? 14 : 16}
              aria-hidden
              className={cn(
                "text-gray-400 transition-transform",
                open && "rotate-180",
              )}
            />
          </span>
        </button>

        {open && (
          <div
            className={cn(
              "absolute z-[1100] mt-1 min-w-full w-max max-w-[min(420px,90vw)] overflow-hidden shadow-lg ds-fade-down",
              radius.standard,
              tw.surface,
            )}
          >
            {searchable && (
              <div className="p-2 border-b border-gray-100 dark:border-brand-border-dark relative">
                <Search
                  size={14}
                  aria-hidden
                  className="absolute left-4 top-0 bottom-0 my-auto text-gray-400"
                />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                  }}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className={cn(
                    tw.field,
                    "h-8 pl-8 pr-2 text-xs",
                    radius.standard,
                  )}
                />
              </div>
            )}
            <ul
              id={listId}
              role="listbox"
              aria-labelledby={controlId}
              className="max-h-64 overflow-auto custom-scrollbar py-1"
            >
              {visible.length === 0 && (
                <li className={cn(type.caption, "px-4 py-3")}>{emptyText}</li>
              )}
              {visible.map((o, i) => {
                const isSelected = o.value === current;
                return (
                  <li
                    key={o.value}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={o.disabled || undefined}
                    onMouseEnter={() => setActive(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pick(o)}
                    className={cn(
                      "flex items-center justify-between gap-3 cursor-pointer",
                      isSm ? "px-3 py-1.5 text-xs" : "px-4 py-2.5 text-sm",
                      o.disabled && "opacity-40 cursor-not-allowed",
                      i === active &&
                        !o.disabled &&
                        "bg-gray-50 dark:bg-brand-hover-dark",
                      isSelected
                        ? "font-bold text-brand-dark dark:text-white"
                        : "font-medium text-gray-700 dark:text-gray-300",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{o.label}</span>
                      {o.description && (
                        <span
                          className={cn(
                            type.caption,
                            "block truncate font-normal",
                          )}
                        >
                          {o.description}
                        </span>
                      )}
                    </span>
                    {isSelected && (
                      <Check size={14} className="shrink-0" aria-hidden />
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </Field>
  );
}
