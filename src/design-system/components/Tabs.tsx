import React, { useId, useRef } from "react";
import { cn } from "../utils/cn";
import { tw } from "../tokens";

export interface TabItem<T extends string = string> {
  id: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  /** Number shown in a small bubble. */
  count?: number;
  disabled?: boolean;
  /** Extra class on this tab's button (e.g. a product-tour or test hook). */
  className?: string;
}

export type TabsVariant = "underline" | "segmented" | "pill" | "enclosed";

export interface TabsProps<T extends string = string> {
  items: TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  /**
   * - `underline`: page sections (company detail, settings)
   * - `enclosed`: full-width tab bar at the top of a card (eBill form)
   * - `segmented`: compact switch inside a card (Week / Month / Year)
   * - `pill`: list filters
   */
  variant?: TabsVariant;
  /** Stretch the tabs to the full width. (`enclosed` is always full width.) */
  fullWidth?: boolean;
  size?: "sm" | "md";
  /** Prefix for tab/panel ids; the panel should use `id={`${idPrefix}-panel-${value}`}`. */
  idPrefix?: string;
  className?: string;
  "aria-label"?: string;
}

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";

const variantClass: Record<
  TabsVariant,
  { list: string; tab: string; active: string; idle: string }
> = {
  underline: {
    list: "flex gap-6 border-b border-gray-200 dark:border-brand-border-dark overflow-x-auto custom-scrollbar",
    tab: "-mb-px pb-3 pt-1 border-b-2 text-xs",
    active:
      "border-brand-dark text-brand-dark dark:border-brand-light-green dark:text-brand-light-green",
    idle: "border-transparent text-gray-500 hover:text-brand-text hover:border-gray-300 dark:text-gray-400 dark:hover:text-white dark:hover:border-brand-border-gray",
  },
  enclosed: {
    list: "flex w-full bg-brand-light dark:bg-brand-hover-dark border-b border-gray-200 dark:border-brand-border-dark",
    tab: "flex-1 py-4 px-4 border-t-2 text-[10px] font-bold tracking-[0.2em]",
    active:
      "bg-white dark:bg-brand-card-dark text-brand-dark dark:text-white border-brand-dark",
    idle: "text-gray-400 border-transparent hover:text-brand-dark hover:bg-white/60 dark:hover:text-white dark:hover:bg-white/5",
  },
  // Same as the admin table toolbar tabs.
  segmented: {
    list: "inline-flex items-center gap-0.5 bg-brand-lightest dark:bg-[#181818] border border-gray-200/80 dark:border-[#262626] p-1 rounded-[4px]",
    tab: "h-8 px-4 rounded-[3px] text-[11px] shrink-0 duration-150",
    active:
      "bg-white dark:bg-[#2A2A2A] text-brand-text dark:text-white font-semibold shadow-sm",
    idle: "text-gray-500 dark:text-gray-400 hover:text-brand-text dark:hover:text-white font-medium",
  },
  pill: {
    list: "flex flex-wrap gap-2",
    tab: "h-8 px-4 rounded-full border text-xs",
    active: "bg-brand-dark border-brand-dark text-white",
    idle: "bg-white border-gray-200 text-gray-600 hover:border-gray-300 dark:bg-transparent dark:border-brand-border-gray dark:text-gray-300 dark:hover:bg-brand-hover-dark",
  },
};

/**
 * Tab list. Renders only the tabs; render the active panel yourself.
 * Keyboard: ←/→ move between enabled tabs, Home/End jump to the ends.
 */
export function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  variant = "underline",
  fullWidth,
  size = "md",
  idPrefix,
  className,
  "aria-label": ariaLabel,
}: TabsProps<T>) {
  const auto = useId();
  const prefix = idPrefix ?? `ds-tabs-${auto.replace(/:/g, "")}`;
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const v = variantClass[variant];

  const move = (e: React.KeyboardEvent, index: number) => {
    const enabled = items
      .map((it, i) => ({ it, i }))
      .filter(({ it }) => !it.disabled);
    const pos = enabled.findIndex(({ i }) => i === index);
    let target: TabItem<T> | undefined;
    if (e.key === "ArrowRight")
      target = enabled[(pos + 1) % enabled.length]?.it;
    else if (e.key === "ArrowLeft")
      target = enabled[(pos - 1 + enabled.length) % enabled.length]?.it;
    else if (e.key === "Home") target = enabled[0]?.it;
    else if (e.key === "End") target = enabled[enabled.length - 1]?.it;
    if (!target) return;
    e.preventDefault();
    onChange(target.id);
    refs.current[target.id]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(v.list, fullWidth && "flex w-full", className)}
    >
      {items.map((item, i) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              refs.current[item.id] = el;
            }}
            id={`${prefix}-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={`${prefix}-panel-${item.id}`}
            tabIndex={active ? 0 : -1}
            disabled={item.disabled}
            onKeyDown={(e) => move(e, i)}
            onClick={() => onChange(item.id)}
            className={cn(
              base,
              tw.focusRing,
              v.tab,
              size === "sm" && variant !== "enclosed" && "text-[10px]",
              fullWidth && "flex-1",
              active ? v.active : v.idle,
              item.className,
            )}
          >
            {item.icon}
            {item.label}
            {item.count !== undefined && (
              <span
                className={cn(
                  "px-1.5 min-w-[18px] h-[18px] inline-flex items-center justify-center rounded-full text-[10px] font-bold tracking-normal",
                  active && variant !== "pill"
                    ? "bg-brand-dark text-white"
                    : active
                      ? "bg-white/20 text-white"
                      : "bg-gray-100 text-gray-500 dark:bg-brand-hover-dark dark:text-gray-400",
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Optional wrapper for the active panel, wired to the tab for screen readers. */
export function TabPanel({
  idPrefix,
  value,
  className,
  children,
}: {
  idPrefix: string;
  value: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="tabpanel"
      id={`${idPrefix}-panel-${value}`}
      aria-labelledby={`${idPrefix}-tab-${value}`}
      className={className}
    >
      {children}
    </div>
  );
}
