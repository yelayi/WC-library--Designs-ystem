import React, { useId } from "react";
import { Check, Minus } from "lucide-react";
import { cn } from "../utils/cn";
import { radius, tw, type } from "../tokens";
import {
  FieldLabel,
  FieldMessage,
  InfoTooltip,
  type FieldProps,
} from "./Field";

const choiceText = (label?: React.ReactNode, description?: React.ReactNode) =>
  label || description ? (
    <span className="flex flex-col min-w-0">
      {label && (
        <span className="text-sm font-medium text-brand-text dark:text-gray-100">
          {label}
        </span>
      )}
      {description && <span className={type.caption}>{description}</span>}
    </span>
  ) : null;

/* ---------------------------------------------------------------- Checkbox */

export interface CheckboxProps extends Omit<
  React.ComponentProps<"input">,
  "type"
> {
  label?: React.ReactNode;
  description?: React.ReactNode;
  /** Shows a dash: some, but not all, children are selected. */
  indeterminate?: boolean;
  invalid?: boolean;
}

export function Checkbox({
  label,
  description,
  indeterminate,
  invalid,
  checked,
  disabled,
  className,
  ...rest
}: CheckboxProps) {
  const on = !!checked || !!indeterminate;
  return (
    <label
      className={cn(
        "inline-flex items-start gap-3 select-none",
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
        className,
      )}
    >
      <span className="relative mt-0.5 shrink-0 flex">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={!!checked}
          disabled={disabled}
          aria-checked={indeterminate ? "mixed" : undefined}
          aria-invalid={invalid || undefined}
          {...rest}
        />
        <span
          aria-hidden
          className={cn(
            "flex w-4 h-4 items-center justify-center border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand-dark/40",
            radius.tiny,
            on
              ? "bg-brand-dark border-brand-dark text-white"
              : "bg-white border-gray-300 dark:bg-[#1B1B1B] dark:border-[#3E3E3E]",
            invalid && !on && "border-red-500",
          )}
        >
          {indeterminate ? (
            <Minus size={12} strokeWidth={3} />
          ) : checked ? (
            <Check size={12} strokeWidth={3} />
          ) : null}
        </span>
      </span>
      {choiceText(label, description)}
    </label>
  );
}

/* ------------------------------------------------------------------- Radio */

export interface RadioProps extends Omit<
  React.ComponentProps<"input">,
  "type"
> {
  label?: React.ReactNode;
  description?: React.ReactNode;
}

export function Radio({
  label,
  description,
  checked,
  disabled,
  className,
  ...rest
}: RadioProps) {
  return (
    <label
      className={cn(
        "inline-flex items-start gap-3 select-none",
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
        className,
      )}
    >
      <span className="relative mt-0.5 shrink-0 flex">
        <input
          type="radio"
          className="peer sr-only"
          checked={!!checked}
          disabled={disabled}
          {...rest}
        />
        <span
          aria-hidden
          className={cn(
            "flex w-4 h-4 items-center justify-center rounded-full border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand-dark/40",
            checked
              ? "border-brand-dark"
              : "border-gray-300 bg-white dark:border-[#3E3E3E] dark:bg-[#1B1B1B]",
          )}
        >
          {checked && <span className="w-2 h-2 rounded-full bg-brand-dark" />}
        </span>
      </span>
      {choiceText(label, description)}
    </label>
  );
}

export interface RadioGroupProps extends FieldProps {
  value?: string;
  onChange?: (value: string) => void;
  options: {
    value: string;
    label: React.ReactNode;
    description?: React.ReactNode;
    disabled?: boolean;
  }[];
  /** Shared `name` for the inputs. Generated if omitted. */
  name?: string;
  orientation?: "horizontal" | "vertical";
  /** `boxed` puts the options in a tinted box (the look of the current settings forms). */
  variant?: "plain" | "boxed";
  disabled?: boolean;
  className?: string;
}

export function RadioGroup({
  label,
  hint,
  error,
  required,
  tooltip,
  value,
  onChange,
  options,
  name,
  orientation = "horizontal",
  variant = "plain",
  disabled,
  className,
}: RadioGroupProps) {
  const autoName = useId();
  const groupName = name ?? `ds-radio-${autoName.replace(/:/g, "")}`;
  const labelId = `${groupName}-label`;
  const messageId = `${groupName}-message`;
  return (
    <div className={cn("flex flex-col gap-1.5 min-w-0", className)}>
      {label && (
        <FieldLabel
          id={labelId}
          required={required}
          tooltip={tooltip}
          invalid={!!error}
        >
          {label}
        </FieldLabel>
      )}
      <div
        role="radiogroup"
        aria-labelledby={label ? labelId : undefined}
        aria-describedby={error || hint ? messageId : undefined}
        aria-invalid={error ? true : undefined}
        className={cn(
          "flex",
          orientation === "horizontal"
            ? "flex-wrap gap-x-6 gap-y-3"
            : "flex-col gap-3",
          variant === "boxed" &&
            cn(
              "p-4 border bg-brand-light dark:bg-brand-hover-dark",
              radius.standard,
              error
                ? "border-red-500"
                : "border-gray-200 dark:border-brand-border-dark",
            ),
        )}
      >
        {options.map((o) => (
          <Radio
            key={o.value}
            name={groupName}
            value={o.value}
            label={o.label}
            description={o.description}
            checked={value === o.value}
            disabled={disabled || o.disabled}
            onChange={() => onChange?.(o.value)}
          />
        ))}
      </div>
      <FieldMessage id={messageId} error={error} hint={hint} />
    </div>
  );
}

/* ------------------------------------------------------------------ Switch */

export interface SwitchProps extends Omit<
  React.ComponentProps<"button">,
  "onChange" | "value"
> {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: React.ReactNode;
  tooltip?: React.ReactNode;
  required?: boolean;
  error?: React.ReactNode;
  size?: "sm" | "md";
  /** `inline` (default): switch then text. `field`: label above, like other form fields. */
  layout?: "inline" | "field";
  /** Use `role="button"` + aria-pressed instead of `role="switch"` (only for legacy markup). */
  legacyButtonRole?: boolean;
}

/** On/off control for settings that apply immediately. */
export function Switch({
  checked,
  onCheckedChange,
  label,
  description,
  tooltip,
  required,
  error,
  size = "md",
  layout = "inline",
  disabled,
  id,
  className,
  legacyButtonRole,
  onClick,
  ...rest
}: SwitchProps) {
  const autoId = useId();
  const controlId = id ?? `ds-switch-${autoId.replace(/:/g, "")}`;
  const track = size === "md" ? "w-11 h-6" : "w-8 h-[18px]";
  const knob = size === "md" ? "w-5 h-5" : "w-3.5 h-3.5";
  const shift = size === "md" ? "translate-x-5" : "translate-x-3.5";

  const button = (
    <button
      id={controlId}
      type="button"
      role={legacyButtonRole ? undefined : "switch"}
      aria-checked={legacyButtonRole ? undefined : checked}
      aria-pressed={legacyButtonRole ? checked : undefined}
      aria-invalid={error ? true : undefined}
      disabled={disabled}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented && !disabled) onCheckedChange?.(!checked);
      }}
      className={cn(
        "relative inline-flex shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
        tw.focusRing,
        track,
        checked ? "bg-brand-dark" : "bg-gray-200 dark:bg-brand-border-gray",
        error && !checked && "ring-1 ring-red-500",
      )}
      {...rest}
    >
      <span
        aria-hidden
        className={cn(
          "rounded-full bg-white shadow-sm transition-transform duration-200",
          knob,
          checked ? shift : "translate-x-0",
        )}
      />
    </button>
  );

  if (layout === "field") {
    return (
      <div className={cn("flex flex-col gap-1.5 min-w-0", className)}>
        {label && (
          <FieldLabel
            htmlFor={controlId}
            required={required}
            tooltip={tooltip}
            invalid={!!error}
          >
            {label}
          </FieldLabel>
        )}
        <div className="flex items-center gap-3 min-h-11">
          {button}
          {description && <span className={type.caption}>{description}</span>}
        </div>
        <FieldMessage error={error} />
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="inline-flex items-center gap-3">
        {button}
        {(label || description) && (
          <span className="flex flex-col min-w-0">
            {label && (
              <label
                htmlFor={controlId}
                className={cn(
                  "text-sm font-medium text-brand-text dark:text-gray-100 inline-flex items-center",
                  disabled ? "cursor-not-allowed" : "cursor-pointer",
                )}
              >
                {label}
                {required && <span className="text-red-500 ml-0.5">*</span>}
                {tooltip && <InfoTooltip content={tooltip} />}
              </label>
            )}
            {description && <span className={type.caption}>{description}</span>}
          </span>
        )}
      </div>
      <FieldMessage error={error} />
    </div>
  );
}

/* ----------------------------------------------------------- SelectionCard */

export interface SelectionCardProps extends Omit<
  React.ComponentProps<"button">,
  "title"
> {
  selected: boolean;
  icon?: React.ReactNode;
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** `check` (default): tick badge in the corner. `radio`: radio dot before the text. */
  indicator?: "check" | "radio" | "none";
  /** `stacked`: icon on top (cards in a grid). `inline`: everything in one row. */
  layout?: "stacked" | "inline";
}

/** Large clickable option (channel, plan, output format…). */
export function SelectionCard({
  selected,
  icon,
  title,
  description,
  indicator = "check",
  layout = "stacked",
  className,
  children,
  ...rest
}: SelectionCardProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "relative text-left border transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
        radius.standard,
        tw.focusRing,
        layout === "stacked"
          ? "w-full p-5"
          : "flex items-center gap-3 px-5 py-4",
        selected
          ? "border-brand-dark bg-brand-secondary/60 dark:bg-brand-medium/10"
          : "border-gray-200 bg-white hover:border-gray-300 dark:border-brand-border-dark dark:bg-brand-card-dark dark:hover:border-brand-border-gray",
        className,
      )}
      {...rest}
    >
      {indicator === "check" && selected && (
        <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-brand-dark text-white flex items-center justify-center">
          <Check size={12} strokeWidth={3} aria-hidden />
        </span>
      )}
      {indicator === "radio" && (
        <span
          aria-hidden
          className={cn(
            "w-4 h-4 rounded-full border flex items-center justify-center shrink-0",
            layout === "stacked" && "mb-3",
            selected
              ? "border-brand-dark"
              : "border-gray-300 dark:border-brand-secondary-medium-dark",
          )}
        >
          {selected && <span className="w-2 h-2 rounded-full bg-brand-dark" />}
        </span>
      )}
      {icon && (
        <span
          className={cn(
            "flex text-brand-dark dark:text-brand-light-green",
            layout === "stacked" && "mb-3",
          )}
        >
          {icon}
        </span>
      )}
      <span className="min-w-0">
        {title && (
          <span className="block text-sm font-bold text-brand-text dark:text-white">
            {title}
          </span>
        )}
        {description && (
          <span className={cn(type.caption, "block mt-1")}>{description}</span>
        )}
        {children}
      </span>
    </button>
  );
}
