import React from "react";
import { Search, X } from "lucide-react";
import { cn } from "../utils/cn";
import { fieldSize, radius, tw, type ControlSize } from "../tokens";
import { Field, type FieldProps } from "./Field";
import { useFieldIds } from "../utils/useFieldIds";

export interface InputProps
  extends Omit<React.ComponentProps<"input">, "size">, FieldProps {
  size?: ControlSize;
  /** Icon inside the field on the left. */
  leftIcon?: React.ReactNode;
  /** Anything inside the field on the right (icon, unit, clear button). */
  rightSlot?: React.ReactNode;
  /** Class for the outer wrapper (label + field + message). `className` styles the <input> itself. */
  containerClassName?: string;
}

/** Text input with label, hint, error and tooltip. All native input props pass through (incl. `ref`). */
export function Input({
  label,
  hint,
  error,
  required,
  tooltip,
  size = "md",
  leftIcon,
  rightSlot,
  id,
  className,
  containerClassName,
  ...rest
}: InputProps) {
  const { controlId, messageId, describedBy } = useFieldIds(
    id,
    !!(error || hint),
  );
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
        {leftIcon && (
          <span className="absolute inset-y-0 left-3 flex items-center text-gray-400 pointer-events-none">
            {leftIcon}
          </span>
        )}
        <input
          id={controlId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            tw.field,
            radius.standard,
            fieldSize[size],
            "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
            leftIcon && (size === "sm" ? "pl-9" : "pl-10"),
            rightSlot && "pr-10",
            error && tw.fieldInvalid,
            className,
          )}
          {...rest}
        />
        {rightSlot && (
          <span className="absolute inset-y-0 right-3 flex items-center text-gray-400">
            {rightSlot}
          </span>
        )}
      </div>
    </Field>
  );
}

export interface SearchInputProps extends Omit<
  InputProps,
  "leftIcon" | "rightSlot" | "type"
> {
  /** Shows a clear (×) button while there is a value. */
  onClear?: () => void;
}

/** Search field for toolbars (small by default). */
export function SearchInput({
  onClear,
  value,
  size = "sm",
  ...rest
}: SearchInputProps) {
  const hasValue =
    value !== undefined && value !== null && String(value) !== "";
  return (
    <Input
      type="search"
      size={size}
      value={value}
      leftIcon={<Search size={14} aria-hidden />}
      rightSlot={
        hasValue && onClear ? (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="flex items-center hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
          >
            <X size={14} />
          </button>
        ) : undefined
      }
      className="[&::-webkit-search-cancel-button]:appearance-none"
      {...rest}
    />
  );
}

export interface TextareaProps
  extends React.ComponentProps<"textarea">, FieldProps {
  containerClassName?: string;
}

export function Textarea({
  label,
  hint,
  error,
  required,
  tooltip,
  id,
  className,
  containerClassName,
  ...rest
}: TextareaProps) {
  const { controlId, messageId, describedBy } = useFieldIds(
    id,
    !!(error || hint),
  );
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
      <textarea
        id={controlId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          tw.field,
          radius.standard,
          "min-h-[96px] px-4 py-3 text-sm resize-y",
          error && tw.fieldInvalid,
          className,
        )}
        {...rest}
      />
    </Field>
  );
}
