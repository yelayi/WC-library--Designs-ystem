import React, { useEffect, useState } from "react";
import { ChevronDown, ChevronsLeft, ChevronsRight } from "lucide-react";
import { cn } from "../utils/cn";
import { motion, type } from "../tokens";

export interface NavItem {
  id: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  /** Optional link target. Rendered as <a>; `onSelect` is still called (call preventDefault there for SPA routing). */
  href?: string;
  /** Nested items (up to two levels below the top level are styled). */
  children?: NavItem[];
  disabled?: boolean;
}

export interface NavSection {
  id?: string;
  title?: React.ReactNode;
  items: NavItem[];
}

export interface SidebarProps {
  sections: NavSection[];
  /** Id of the current page. Its parent groups open automatically. */
  activeId: string;
  onSelect: (id: string, item: NavItem, event: React.MouseEvent) => void;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  /** Top bar content (logo / product name), 48 px high. */
  header?: React.ReactNode;
  /** Bottom bar content, hidden when collapsed. */
  footer?: React.ReactNode;
  collapseLabel?: string;
  expandLabel?: string;
  className?: string;
  "aria-label"?: string;
}

const contains = (item: NavItem, id: string): boolean =>
  item.id === id || !!item.children?.some((c) => contains(c, id));

const ancestorsOf = (sections: NavSection[], id: string) => {
  const open: Record<string, boolean> = {};
  const walk = (items: NavItem[]) =>
    items.forEach((i) => {
      if (i.children?.length) {
        if (contains(i, id)) open[i.id] = true;
        walk(i.children);
      }
    });
  sections.forEach((s) => walk(s.items));
  return open;
};

const NavBadge = ({ children }: { children: React.ReactNode }) => (
  <span className="px-1.5 min-w-[18px] h-[18px] inline-flex items-center justify-center rounded-full bg-brand-dark text-white text-[10px] font-bold">
    {children}
  </span>
);

/**
 * Application sidebar with sections and nested groups.
 * Level 0: icon + label, 3 px brand bar when active. Level 1: indented, dot when active.
 * Level 2: guide line on the left. Collapsed mode shows icons only (label as native tooltip).
 */
export function Sidebar({
  sections,
  activeId,
  onSelect,
  collapsed = false,
  onToggleCollapsed,
  header,
  footer,
  collapseLabel = "Collapse",
  expandLabel = "Expand",
  className,
  "aria-label": ariaLabel = "Main navigation",
}: SidebarProps) {
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    ancestorsOf(sections, activeId),
  );

  useEffect(() => {
    const next = ancestorsOf(sections, activeId);
    if (Object.keys(next).length) setOpen((o) => ({ ...o, ...next }));
  }, [activeId, sections]);

  const renderItem = (item: NavItem, level: number): React.ReactNode => {
    const hasChildren = !!item.children?.length;
    const isOpen = !!open[item.id];
    const active = item.id === activeId;
    const inBranch = hasChildren && contains(item, activeId);
    const Tag: React.ElementType = item.href && !hasChildren ? "a" : "button";

    const handle = (e: React.MouseEvent) => {
      if (item.disabled) return;
      if (hasChildren && !collapsed)
        setOpen((o) => ({ ...o, [item.id]: !o[item.id] }));
      else if (hasChildren && collapsed)
        onSelect(item.children![0].id, item.children![0], e);
      else onSelect(item.id, item, e);
    };

    const common = {
      onClick: handle,
      "aria-expanded": hasChildren ? isOpen : undefined,
      "aria-current": active ? ("page" as const) : undefined,
      "aria-disabled": item.disabled || undefined,
      ...(Tag === "a"
        ? { href: item.href }
        : { type: "button" as const, disabled: item.disabled }),
    };

    if (level === 0) {
      return (
        <li key={item.id}>
          <Tag
            {...common}
            title={
              collapsed && typeof item.label === "string"
                ? item.label
                : undefined
            }
            className={cn(
              "w-full flex items-center h-10 border-l-[3px] cursor-pointer outline-none focus-visible:bg-gray-100 dark:focus-visible:bg-brand-hover-dark",
              motion.base,
              collapsed ? "justify-center px-0" : "justify-between pl-5 pr-4",
              item.disabled && "opacity-40 cursor-not-allowed",
              active
                ? "bg-gray-100 dark:bg-brand-text font-bold text-brand-text dark:text-white border-brand-dark"
                : cn(
                    "border-transparent hover:bg-gray-50 dark:hover:bg-brand-hover-dark hover:text-brand-text dark:hover:text-white",
                    inBranch
                      ? "text-brand-text dark:text-white font-bold"
                      : "text-gray-600 dark:text-gray-400",
                  ),
            )}
          >
            <span className="flex items-center min-w-0">
              {item.icon && (
                <span
                  className={cn(
                    "shrink-0 flex",
                    !collapsed && "mr-3",
                    (active || inBranch) && "text-brand-dark dark:text-white",
                  )}
                >
                  {item.icon}
                </span>
              )}
              {!collapsed && (
                <span className="text-sm font-medium truncate">
                  {item.label}
                </span>
              )}
            </span>
            {!collapsed && (
              <span className="flex items-center gap-2 shrink-0">
                {item.badge !== undefined && <NavBadge>{item.badge}</NavBadge>}
                {hasChildren && (
                  <ChevronDown
                    size={14}
                    aria-hidden
                    className={cn(
                      "text-gray-400 transition-transform",
                      isOpen && "rotate-180",
                    )}
                  />
                )}
              </span>
            )}
          </Tag>
          {hasChildren && isOpen && !collapsed && (
            <ul className="py-1 ds-fade-down">
              {item.children!.map((c) => renderItem(c, 1))}
            </ul>
          )}
        </li>
      );
    }

    return (
      <li key={item.id}>
        <Tag
          {...common}
          className={cn(
            "w-full flex items-center justify-between pr-4 transition-colors cursor-pointer outline-none focus-visible:bg-gray-100 dark:focus-visible:bg-brand-hover-dark",
            level === 1 ? "h-9 pl-[52px] text-[13px]" : "h-8 pl-[68px] text-xs",
            item.disabled && "opacity-40 cursor-not-allowed",
            active
              ? "text-brand-dark dark:text-brand-light-green font-bold"
              : inBranch
                ? "text-brand-text dark:text-white font-semibold"
                : "text-gray-500 dark:text-gray-400 font-medium hover:text-brand-text dark:hover:text-white hover:bg-gray-50 dark:hover:bg-brand-hover-dark",
          )}
        >
          <span className="relative flex items-center min-w-0">
            <span
              aria-hidden
              className={cn(
                "absolute -left-4 w-1.5 h-1.5 rounded-full",
                active
                  ? "bg-brand-dark dark:bg-brand-light-green"
                  : "bg-transparent",
              )}
            />
            <span className="truncate">{item.label}</span>
          </span>
          <span className="flex items-center gap-2 shrink-0">
            {item.badge !== undefined && <NavBadge>{item.badge}</NavBadge>}
            {hasChildren && (
              <ChevronDown
                size={12}
                aria-hidden
                className={cn(
                  "text-gray-400 transition-transform",
                  isOpen && "rotate-180",
                )}
              />
            )}
          </span>
        </Tag>
        {hasChildren && isOpen && (
          <ul className="relative before:absolute before:left-[56px] before:top-0 before:bottom-1 before:w-px before:bg-gray-200 dark:before:bg-brand-border-dark">
            {item.children!.map((c) => renderItem(c, level + 1))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <aside
      className={cn(
        "flex flex-col h-full bg-white dark:bg-brand-black border-r border-gray-200 dark:border-brand-border-dark text-brand-text dark:text-gray-200 overflow-hidden shrink-0",
        motion.base,
        collapsed ? "w-[3.5rem]" : "w-[17rem]",
        className,
      )}
    >
      {header && (
        <div
          className={cn(
            "h-12 shrink-0 flex items-center border-b border-gray-200 dark:border-brand-border-dark",
            collapsed ? "justify-center" : "px-5",
          )}
        >
          {header}
        </div>
      )}
      <nav
        aria-label={ariaLabel}
        className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar py-4 space-y-5"
      >
        {sections.map((section, i) => (
          <div key={section.id ?? i}>
            {section.title && !collapsed && (
              <p className={cn(type.label, "px-5 mb-2 text-gray-400")}>
                {section.title}
              </p>
            )}
            {section.title && collapsed && i > 0 && (
              <div className="mx-3 mb-3 h-px bg-gray-200 dark:bg-brand-border-dark" />
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => renderItem(item, 0))}
            </ul>
          </div>
        ))}
      </nav>
      {onToggleCollapsed && (
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? expandLabel : collapseLabel}
          className="h-10 shrink-0 flex items-center justify-center gap-2 border-t border-gray-200 dark:border-brand-border-dark text-gray-500 hover:text-brand-text dark:hover:text-white hover:bg-gray-50 dark:hover:bg-brand-hover-dark transition-colors cursor-pointer"
        >
          {collapsed ? (
            <ChevronsRight size={16} aria-hidden />
          ) : (
            <ChevronsLeft size={16} aria-hidden />
          )}
          {!collapsed && (
            <span className="text-[10px] font-bold">{collapseLabel}</span>
          )}
        </button>
      )}
      {footer && !collapsed && (
        <div className="h-12 shrink-0 border-t border-gray-200 dark:border-brand-border-dark flex items-center justify-center px-4">
          {footer}
        </div>
      )}
    </aside>
  );
}
