import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Info,
  Loader2,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "../utils/cn";
import { motion, radius, tone as toneMap, type, type Tone } from "../tokens";
import { STATUS_TONE, initialsOf } from "../utils/status";

/* ------------------------------------------------------------------ Badge */

export interface BadgeProps extends React.ComponentProps<"span"> {
  tone?: Tone;
  /** `soft` (default): tinted with border. `solid`: filled. `outline`: border only. */
  variant?: "soft" | "solid" | "outline";
  /** Coloured dot before the text. */
  dot?: boolean;
  size?: "sm" | "md";
}

export function Badge({
  tone = "neutral",
  variant = "soft",
  dot,
  size = "md",
  className,
  children,
  ...rest
}: BadgeProps) {
  const t = toneMap[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 border font-bold whitespace-nowrap",
        radius.tiny,
        size === "md" ? "px-2.5 py-1 text-[10px]" : "px-1.5 py-0.5 text-[9px]",
        variant === "soft" && t.soft,
        variant === "solid" && cn(t.solid, "border-transparent"),
        variant === "outline" && cn("bg-transparent border-current", t.text),
        className,
      )}
      {...rest}
    >
      {dot && (
        <span
          aria-hidden
          className={cn(
            "w-1.5 h-1.5 rounded-full shrink-0",
            variant === "solid" ? "bg-white/80" : t.dot,
          )}
        />
      )}
      {children}
    </span>
  );
}

export interface StatusBadgeProps extends Omit<BadgeProps, "tone"> {
  status: string;
  /** Text to show instead of the raw status (e.g. a translation). */
  label?: React.ReactNode;
  /** Extra/override status → tone entries. */
  toneMap?: Record<string, Tone>;
}

export function StatusBadge({
  status,
  label,
  toneMap: extra,
  dot = true,
  ...rest
}: StatusBadgeProps) {
  const key = status.toLowerCase().replace(/_/g, " ");
  const t = extra?.[status] ?? extra?.[key] ?? STATUS_TONE[key] ?? "neutral";
  return (
    <Badge tone={t} dot={dot} {...rest}>
      {label ?? status}
    </Badge>
  );
}

/* ------------------------------------------------------------------ Alert */

const alertIcon: Record<Tone, React.ReactNode> = {
  neutral: <Info size={16} />,
  brand: <Info size={16} />,
  info: <Info size={16} />,
  success: <CheckCircle2 size={16} />,
  warning: <AlertTriangle size={16} />,
  danger: <XCircle size={16} />,
};

export interface AlertProps extends Omit<React.ComponentProps<"div">, "title"> {
  tone?: Tone;
  title?: React.ReactNode;
  /** Replace the default icon, or `false` for none. */
  icon?: React.ReactNode | false;
  /** Buttons/links under the text. */
  action?: React.ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
}

/** Inline message. Danger alerts are announced immediately (role="alert"). */
export function Alert({
  tone = "info",
  title,
  icon,
  action,
  onDismiss,
  dismissLabel = "Dismiss",
  className,
  children,
  ...rest
}: AlertProps) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "flex gap-3 p-4 border",
        radius.standard,
        toneMap[tone].soft,
        className,
      )}
      {...rest}
    >
      {icon !== false && (
        <span className="mt-0.5 shrink-0" aria-hidden>
          {icon ?? alertIcon[tone]}
        </span>
      )}
      <div className="flex-1 min-w-0">
        {title && <p className="text-sm font-bold">{title}</p>}
        {children && (
          <div
            className={cn("text-xs font-medium opacity-90", title && "mt-0.5")}
          >
            {children}
          </div>
        )}
        {action && <div className="mt-3 flex flex-wrap gap-2">{action}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={dismissLabel}
          className="shrink-0 self-start opacity-60 hover:opacity-100 cursor-pointer"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ ProgressBar */

export interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: Tone;
  size?: "xs" | "sm" | "md";
  label?: React.ReactNode;
  /** Text at the right of the label, e.g. "8,450 / 10,000". Defaults to the percentage. */
  valueLabel?: React.ReactNode;
  showValue?: boolean;
  /** Usage meters: amber from `warnAt` %, red from `dangerAt` %. */
  thresholds?: boolean | { warnAt?: number; dangerAt?: number };
  /** Unknown duration: animated bar, value ignored. */
  indeterminate?: boolean;
  className?: string;
}

export function ProgressBar({
  value,
  max = 100,
  tone = "brand",
  size = "sm",
  label,
  valueLabel,
  showValue = true,
  thresholds,
  indeterminate,
  className,
}: ProgressBarProps) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const limits = typeof thresholds === "object" ? thresholds : {};
  const warnAt = limits.warnAt ?? 80;
  const dangerAt = limits.dangerAt ?? 95;
  const shown: Tone = thresholds
    ? pct >= dangerAt
      ? "danger"
      : pct >= warnAt
        ? "warning"
        : tone
    : tone;
  const height = { xs: "h-1", sm: "h-2", md: "h-3" }[size];
  return (
    <div className={cn("w-full", className)}>
      {(label || (showValue && !indeterminate)) && (
        <div className="flex items-baseline justify-between gap-3 mb-2">
          {label && <span className={type.label}>{label}</span>}
          {showValue && !indeterminate && (
            <span className="text-[10px] font-bold text-gray-400 ml-auto">
              {valueLabel ?? `${Math.round(pct)}%`}
            </span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={indeterminate ? undefined : value}
        aria-label={typeof label === "string" ? label : undefined}
        className={cn(
          "relative w-full overflow-hidden rounded-full bg-gray-200 dark:bg-brand-border-gray",
          height,
        )}
      >
        {indeterminate ? (
          <div
            className={cn(
              "absolute inset-y-0 w-1/3 rounded-full ds-progress-indeterminate",
              toneMap[tone].solid,
            )}
          />
        ) : (
          <div
            className={cn(
              "h-full rounded-full",
              motion.progress,
              toneMap[shown].solid,
            )}
            style={{ width: `${pct}%` }}
          />
        )}
      </div>
    </div>
  );
}

/** Several parts of one total in a single bar, with a legend. */
export function SegmentedProgress({
  segments,
  showLegend = true,
  className,
}: {
  segments: { label: string; value: number; color: string }[];
  showLegend?: boolean;
  className?: string;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  return (
    <div className={cn("w-full", className)}>
      <div
        className="flex h-2 w-full gap-px overflow-hidden rounded-full bg-gray-200 dark:bg-brand-border-gray"
        role="img"
        aria-label={segments
          .map((s) => `${s.label} ${Math.round((s.value / total) * 100)}%`)
          .join(", ")}
      >
        {segments.map((s) => (
          <div
            key={s.label}
            title={`${s.label}: ${s.value}`}
            style={{
              width: `${(s.value / total) * 100}%`,
              background: s.color,
            }}
          />
        ))}
      </div>
      {showLegend && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3">
          {segments.map((s) => (
            <span
              key={s.label}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-gray-600 dark:text-gray-400"
            >
              <span
                aria-hidden
                className="w-2 h-2 rounded-full"
                style={{ background: s.color }}
              />
              {s.label}
              <span className="font-bold text-brand-text dark:text-white">
                {Math.round((s.value / total) * 100)}%
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function CircularProgress({
  value,
  size = 72,
  strokeWidth = 6,
  tone = "brand",
  label,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  tone?: Tone;
  label?: React.ReactNode;
}) {
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="inline-flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          className="-rotate-90"
          role="img"
          aria-label={`${typeof label === "string" ? label : "Progress"} ${pct}%`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            strokeWidth={strokeWidth}
            className="stroke-gray-200 dark:stroke-brand-border-gray"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c - (pct / 100) * c}
            className={cn(toneMap[tone].stroke, motion.progress)}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-brand-text dark:text-white">
          {Math.round(pct)}%
        </span>
      </div>
      {label && <span className={type.label}>{label}</span>}
    </div>
  );
}

/** Wizard progress (onboarding, channel setup). `current` is the 0-based active step. */
export function Steps({
  steps,
  current,
  className,
}: {
  steps: React.ReactNode[];
  current: number;
  className?: string;
}) {
  return (
    <ol className={cn("flex items-center w-full", className)}>
      {steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li
            key={i}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex items-center",
              i < steps.length - 1 && "flex-1",
            )}
          >
            <span className="flex items-center gap-2 shrink-0">
              <span
                className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold border-2",
                  done && "bg-brand-dark border-brand-dark text-white",
                  active && "border-brand-dark text-brand-dark dark:text-white",
                  !done &&
                    !active &&
                    "border-gray-200 text-gray-400 dark:border-brand-border-gray",
                )}
              >
                {done ? <Check size={14} strokeWidth={3} aria-hidden /> : i + 1}
              </span>
              <span
                className={cn(
                  "text-xs font-bold",
                  active || done
                    ? "text-brand-text dark:text-white"
                    : "text-gray-400",
                )}
              >
                {s}
              </span>
            </span>
            {i < steps.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  "flex-1 h-0.5 mx-3",
                  done
                    ? "bg-brand-dark"
                    : "bg-gray-200 dark:bg-brand-border-gray",
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* ---------------------------------------------------------------- Spinner */

const spinnerPx = { sm: 16, md: 24, lg: 32, xl: 48 };

export function Spinner({
  size = "md",
  label = "Loading",
  className,
}: {
  size?: keyof typeof spinnerPx | number;
  label?: string;
  className?: string;
}) {
  const px = typeof size === "number" ? size : spinnerPx[size];
  return (
    <span
      role="status"
      aria-label={label}
      className={cn("inline-flex text-brand-dark dark:text-white", className)}
    >
      <Loader2 size={px} className="animate-spin" aria-hidden />
    </span>
  );
}

/* --------------------------------------------------------------- Skeleton */

export function Skeleton({
  className,
  circle,
}: {
  className?: string;
  circle?: boolean;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "animate-pulse bg-gray-200 dark:bg-brand-hover-dark",
        circle ? "rounded-full" : "rounded",
        className,
      )}
    />
  );
}

/* ----------------------------------------------------------------- Avatar */

const avatarSize = {
  xs: "w-6 h-6 text-[9px]",
  sm: "w-7 h-7 text-[10px]",
  md: "w-9 h-9 text-xs",
  lg: "w-12 h-12 text-sm",
  xl: "w-16 h-16 text-base",
};

/** Picture, or initials when there is no picture or it fails to load. */
export function Avatar({
  name,
  src,
  size = "md",
  className,
}: {
  name?: string;
  src?: string | null;
  size?: keyof typeof avatarSize;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const dim = avatarSize[size];
  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name ?? ""}
        onError={() => setFailed(true)}
        className={cn("rounded-full object-cover shrink-0", dim, className)}
      />
    );
  }
  return (
    <span
      role="img"
      aria-label={name ?? "User"}
      title={name}
      className={cn(
        "rounded-full inline-flex items-center justify-center font-bold bg-brand-dark text-white shrink-0",
        dim,
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  );
}
