import React from "react";
import { Info } from "lucide-react";
import { cn } from "../utils/cn";
import { type } from "../tokens";
import { Tooltip } from "./Tooltip";

/** Props every form control accepts — label, help text, error, required marker, info tooltip. */
export interface FieldProps {
  label?: React.ReactNode;
  /** Help text under the control. Hidden while an error is shown. */
  hint?: React.ReactNode;
  /** Error message. Also marks the control invalid (red border, aria-invalid). */
  error?: React.ReactNode;
  required?: boolean;
  /** Text for the (i) icon next to the label. */
  tooltip?: React.ReactNode;
}

/** The (i) icon with a hover/focus tooltip used next to labels. */
export function InfoTooltip({
  content,
  className,
}: {
  content: React.ReactNode;
  className?: string;
}) {
  return (
    <Tooltip content={content}>
      <span
        tabIndex={0}
        aria-label={typeof content === "string" ? content : "More information"}
        className={cn(
          "inline-flex items-center align-middle ml-1 text-gray-400 hover:text-brand-dark dark:hover:text-white cursor-help rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand-dark/40",
          className,
        )}
      >
        <Info size={13} aria-hidden />
      </span>
    </Tooltip>
  );
}

export interface FieldLabelProps extends React.ComponentProps<"label"> {
  required?: boolean;
  tooltip?: React.ReactNode;
  invalid?: boolean;
}

export function FieldLabel({
  required,
  tooltip,
  invalid,
  className,
  children,
  ...rest
}: FieldLabelProps) {
  return (
    <label
      className={cn(
        type.label,
        "ml-1 inline-flex items-center",
        invalid && "text-red-600 dark:text-red-400",
        className,
      )}
      {...rest}
    >
      <span>
        {children}
        {required && (
          <span className="text-red-500 ml-0.5" aria-hidden>
            *
          </span>
        )}
      </span>
      {tooltip && <InfoTooltip content={tooltip} />}
    </label>
  );
}

export function FieldMessage({
  id,
  error,
  hint,
}: {
  id?: string;
  error?: React.ReactNode;
  hint?: React.ReactNode;
}) {
  if (error) {
    return (
      <p
        id={id}
        role="alert"
        className="text-[11px] font-medium text-red-600 dark:text-red-400 ml-1"
      >
        {error}
      </p>
    );
  }
  if (hint) {
    return (
      <p id={id} className={cn(type.caption, "ml-1")}>
        {hint}
      </p>
    );
  }
  return null;
}

export interface FieldWrapperProps extends FieldProps {
  htmlFor?: string;
  messageId?: string;
  className?: string;
  children: React.ReactNode;
}

/** Label + control + hint/error. Use it to wrap custom controls so they match the built-in ones. */
export function Field({
  label,
  hint,
  error,
  required,
  tooltip,
  htmlFor,
  messageId,
  className,
  children,
}: FieldWrapperProps) {
  return (
    <div className={cn("flex flex-col gap-1.5 min-w-0", className)}>
      {label && (
        <FieldLabel
          htmlFor={htmlFor}
          required={required}
          tooltip={tooltip}
          invalid={!!error}
        >
          {label}
        </FieldLabel>
      )}
      {children}
      <FieldMessage id={messageId} error={error} hint={hint} />
    </div>
  );
}
