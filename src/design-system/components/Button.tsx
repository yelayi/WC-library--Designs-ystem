import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../utils/cn";
import { radius, tw, type ControlSize } from "../tokens";

export type ButtonVariant =
  "primary" | "secondary" | "outline" | "ghost" | "danger" | "link";

const variantClass: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-dark text-white border border-transparent hover:bg-brand-dark/90",
  secondary:
    "bg-brand-secondary-dark text-white border border-transparent hover:bg-brand-secondary-hover-dark",
  outline:
    "bg-white text-brand-text border border-gray-300 hover:bg-gray-50 hover:border-gray-400 " +
    "dark:bg-transparent dark:text-gray-100 dark:border-brand-border-gray dark:hover:bg-brand-hover-dark dark:hover:border-gray-500",
  ghost:
    "bg-transparent text-gray-600 border border-transparent hover:bg-gray-100 hover:text-brand-text " +
    "dark:text-gray-300 dark:hover:bg-brand-hover-dark dark:hover:text-white",
  danger:
    "bg-[#DA1E28] text-white border border-transparent hover:bg-[#B81922]",
  link: "bg-transparent border-0 text-brand-dark dark:text-brand-light-green underline-offset-4 hover:underline !h-auto !px-0",
};

const sizeClass: Record<ControlSize, string> = {
  sm: "h-8 px-4 text-xs gap-1.5",
  md: "h-10 px-5 text-sm gap-2",
  lg: "h-12 px-8 text-base gap-2",
};

const iconOnlySize: Record<ControlSize, string> = {
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-12 w-12",
};
const spinnerSize: Record<ControlSize, number> = { sm: 14, md: 16, lg: 18 };

export interface ButtonProps extends React.ComponentProps<"button"> {
  variant?: ButtonVariant;
  size?: ControlSize;
  /** Shows a spinner, keeps the width, and disables the button. */
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

/**
 * Action button. Defaults to `type="button"` so it never submits a form by accident;
 * pass `type="submit"` explicitly inside forms.
 */
export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  leftIcon,
  rightIcon,
  fullWidth,
  disabled,
  type = "button",
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex items-center justify-center font-bold whitespace-nowrap select-none cursor-pointer transition-colors",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        radius.standard,
        tw.focusRing,
        sizeClass[size],
        variantClass[variant],
        fullWidth && "w-full",
        className,
      )}
      {...rest}
    >
      {loading ? (
        <Loader2
          size={spinnerSize[size]}
          className="animate-spin shrink-0"
          aria-hidden
        />
      ) : (
        leftIcon
      )}
      {children}
      {!loading && rightIcon}
    </button>
  );
}

export interface IconButtonProps extends Omit<
  ButtonProps,
  "leftIcon" | "rightIcon" | "fullWidth"
> {
  /** Required: icon-only buttons need an accessible name. */
  "aria-label": string;
  /** Round shape, used for "back" buttons in page headers. */
  round?: boolean;
}

export function IconButton({
  variant = "ghost",
  size = "md",
  round,
  loading,
  className,
  children,
  ...rest
}: IconButtonProps) {
  return (
    <Button
      variant={variant}
      size={size}
      loading={loading}
      className={cn(
        "!px-0",
        iconOnlySize[size],
        round && radius.full,
        className,
      )}
      {...rest}
    >
      {!loading && children}
    </Button>
  );
}

/** Buttons joined into one control (Day / Week / Month). */
export function ButtonGroup({
  className,
  ...rest
}: React.ComponentProps<"div">) {
  return (
    <div
      role="group"
      className={cn(
        "inline-flex [&>button]:rounded-none [&>button:first-child]:rounded-l-[6px] [&>button:last-child]:rounded-r-[6px] [&>button+button]:-ml-px",
        className,
      )}
      {...rest}
    />
  );
}
