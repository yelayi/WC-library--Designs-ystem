import React from "react";
import {
  ArrowLeft,
  ChevronRight,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { cn } from "../utils/cn";
import { radius, tw, type } from "../tokens";
import { IconButton } from "./Button";

/* ------------------------------------------------------------------- Card */

export interface CardProps extends React.ComponentProps<"div"> {
  /** Adds hover feedback and a pointer cursor (pass onClick too). */
  interactive?: boolean;
  /** Inner padding. Use `none` when the card holds a table or tabs. */
  padding?: "none" | "sm" | "md" | "lg";
}

const paddingClass = { none: "", sm: "p-4", md: "p-6", lg: "p-8 xl:p-10" };

/** Plain bordered surface. */
export function Card({
  interactive,
  padding = "md",
  className,
  ...rest
}: CardProps) {
  return (
    <div
      className={cn(
        tw.surface,
        radius.standard,
        paddingClass[padding],
        interactive &&
          "cursor-pointer hover:border-gray-300 dark:hover:border-brand-border-gray transition-colors",
        className,
      )}
      {...rest}
    />
  );
}

/* ------------------------------------------------------------------ Panel */

export interface PanelProps extends Omit<
  React.ComponentProps<"section">,
  "title"
> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  /** Brand-coloured top border for highlighted cards. */
  accent?: boolean;
  /** Body padding. Use `none` for tables/tabs inside. */
  padding?: CardProps["padding"];
  bodyClassName?: string;
}

/** Card with optional header (title, description, actions) and footer (buttons). */
export function Panel({
  title,
  description,
  actions,
  footer,
  accent,
  padding = "md",
  className,
  bodyClassName,
  children,
  ...rest
}: PanelProps) {
  return (
    <section
      className={cn(
        tw.surface,
        radius.standard,
        "overflow-hidden",
        accent && "border-t-4 border-t-brand-medium",
        className,
      )}
      {...rest}
    >
      {(title || actions) && (
        <header
          className={cn(
            "flex items-start justify-between gap-4 px-6 py-4 border-b",
            tw.divider,
          )}
        >
          <div className="min-w-0">
            {title && <h3 className={type.title}>{title}</h3>}
            {description && (
              <p className={cn(type.caption, "mt-0.5")}>{description}</p>
            )}
          </div>
          {actions && (
            <div className="flex items-center gap-2 shrink-0">{actions}</div>
          )}
        </header>
      )}
      <div className={cn(paddingClass[padding], bodyClassName)}>{children}</div>
      {footer && (
        <footer
          className={cn(
            "flex flex-wrap items-center justify-end gap-3 px-6 py-4 border-t bg-gray-50/60 dark:bg-brand-hover-dark",
            tw.divider,
          )}
        >
          {footer}
        </footer>
      )}
    </section>
  );
}

/* ------------------------------------------------------------ FormSection */

export interface FormSectionProps extends Omit<
  React.ComponentProps<"section">,
  "title"
> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  /** Columns of the field grid on large screens (1 column on mobile, 2 from `sm`). */
  columns?: 1 | 2 | 3 | 4;
}

const gridCols = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
};

/** Titled group of form fields laid out in a responsive grid. Use `<FormSection.Full>` for a full-width row. */
export function FormSection({
  title,
  description,
  actions,
  columns = 2,
  className,
  children,
  ...rest
}: FormSectionProps) {
  return (
    <section className={cn("space-y-5", className)} {...rest}>
      {(title || actions) && (
        <div className="flex items-end justify-between gap-4">
          <div>
            {title && <h3 className={type.overline}>{title}</h3>}
            {description && (
              <p className={cn(type.caption, "mt-1")}>{description}</p>
            )}
          </div>
          {actions}
        </div>
      )}
      <div
        className={cn("grid gap-x-6 gap-y-5 items-start", gridCols[columns])}
      >
        {children}
      </div>
    </section>
  );
}

/** Spans all columns of the surrounding FormSection grid. */
FormSection.Full = function FormSectionFull({
  className,
  ...rest
}: React.ComponentProps<"div">) {
  return <div className={cn("col-span-full", className)} {...rest} />;
};

/* --------------------------------------------------------------- StatCard */

export interface StatCardProps {
  label: React.ReactNode;
  value: React.ReactNode;
  /** Change in percent; positive is green, negative red. */
  delta?: number;
  hint?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

export function StatCard({
  label,
  value,
  delta,
  hint,
  icon,
  className,
}: StatCardProps) {
  return (
    <Card className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-center justify-between">
        <span className={type.label}>{label}</span>
        {icon && <span className="text-gray-400">{icon}</span>}
      </div>
      <span className={type.kpi}>{value}</span>
      {(delta !== undefined || hint) && (
        <div className="flex items-center gap-2">
          {delta !== undefined && (
            <span
              className={cn(
                "inline-flex items-center gap-1 text-[11px] font-bold",
                delta >= 0
                  ? "text-green-700 dark:text-green-400"
                  : "text-red-600 dark:text-red-400",
              )}
            >
              {delta >= 0 ? (
                <TrendingUp size={12} aria-hidden />
              ) : (
                <TrendingDown size={12} aria-hidden />
              )}
              {delta >= 0 ? "+" : ""}
              {delta}%
            </span>
          )}
          {hint && <span className={type.caption}>{hint}</span>}
        </div>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------ Breadcrumbs */

export interface Crumb {
  label: React.ReactNode;
  href?: string;
  onClick?: (event: React.MouseEvent) => void;
}

export function Breadcrumbs({
  items,
  className,
}: {
  items: Crumb[];
  className?: string;
}) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex items-center flex-wrap gap-1.5 text-[10px] font-bold tracking-wider text-gray-400">
        {items.map((c, i) => {
          const last = i === items.length - 1;
          const linkClass =
            "hover:text-brand-dark dark:hover:text-white transition-colors cursor-pointer";
          return (
            <li key={i} className="inline-flex items-center gap-1.5">
              {last ? (
                <span
                  aria-current="page"
                  className="text-brand-dark dark:text-white"
                >
                  {c.label}
                </span>
              ) : c.href ? (
                <a href={c.href} onClick={c.onClick} className={linkClass}>
                  {c.label}
                </a>
              ) : c.onClick ? (
                <button type="button" onClick={c.onClick} className={linkClass}>
                  {c.label}
                </button>
              ) : (
                <span>{c.label}</span>
              )}
              {!last && (
                <ChevronRight
                  size={10}
                  aria-hidden
                  className="text-gray-300 dark:text-gray-600"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ------------------------------------------------------------- PageHeader */

export interface PageHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  breadcrumbs?: Crumb[];
  onBack?: () => void;
  backLabel?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  breadcrumbs,
  onBack,
  backLabel = "Back",
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn("flex flex-col gap-2", className)}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumbs items={breadcrumbs} />
      )}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4 min-w-0">
          {onBack && (
            <IconButton
              aria-label={backLabel}
              title={backLabel}
              variant="outline"
              round
              onClick={onBack}
              className="shrink-0 text-brand-dark dark:text-white"
            >
              <ArrowLeft size={18} strokeWidth={2.5} />
            </IconButton>
          )}
          <div className="min-w-0">
            <h1 className={cn(type.display, "truncate")}>{title}</h1>
            {subtitle && (
              <p className={cn(type.bodySmall, "mt-1")}>{subtitle}</p>
            )}
          </div>
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}

/* ---------------------------------------------------------------- Divider */

export function Divider({
  label,
  className,
}: {
  label?: React.ReactNode;
  className?: string;
}) {
  if (!label)
    return (
      <hr
        className={cn(
          "border-0 h-px bg-gray-200 dark:bg-brand-border-dark",
          className,
        )}
      />
    );
  return (
    <div role="separator" className={cn("flex items-center gap-3", className)}>
      <span className="flex-1 h-px bg-gray-200 dark:bg-brand-border-dark" />
      <span className={cn(type.label, "text-gray-400")}>{label}</span>
      <span className="flex-1 h-px bg-gray-200 dark:bg-brand-border-dark" />
    </div>
  );
}
