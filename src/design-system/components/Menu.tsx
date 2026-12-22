import React, { useEffect, useId, useRef, useState } from "react";
import { cn } from "../utils/cn";
import { radius, tw } from "../tokens";

export interface MenuItem {
  id: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  /** Marks the current choice (a dot before the label; the item gets aria-checked). */
  selected?: boolean;
  disabled?: boolean;
  /** `danger` for destructive actions (red text). */
  tone?: "default" | "danger";
}

export interface MenuProps {
  /** The element that opens the menu, usually a Button. It receives onClick and aria props. */
  trigger: React.ReactElement;
  items: MenuItem[];
  onSelect: (id: string, item: MenuItem) => void;
  /** Which edge of the trigger the menu lines up with. */
  align?: "start" | "end";
  /** Menu width class, e.g. "w-48" (default). */
  widthClassName?: string;
  className?: string;
  "aria-label"?: string;
}

/**
 * Dropdown menu: a trigger and a list of actions or choices.
 * Closes on selection, outside click and Escape; arrow keys move between items.
 *
 *   <Menu
 *     trigger={<Button variant="outline" size="sm" rightIcon={<ChevronDown size={14} />}>Active</Button>}
 *     items={[{ id: "active", label: "Active", selected: true }, { id: "inactive", label: "Inactive" }]}
 *     onSelect={(id) => setStatus(id)}
 *   />
 */
export function Menu({
  trigger,
  items,
  onSelect,
  align = "end",
  widthClassName = "w-48",
  className,
  "aria-label": ariaLabel,
}: MenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = `ds-menu-${useId().replace(/:/g, "")}`;
  const hasChoices = items.some((i) => i.selected !== undefined);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    // Focus the current choice, or the first item.
    const start = Math.max(
      0,
      items.findIndex((i) => i.selected),
    );
    itemRefs.current[start]?.focus();
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, items]);

  const move = (e: React.KeyboardEvent, index: number) => {
    const step =
      e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const enabled = items
      .map((item, i) => (item.disabled ? -1 : i))
      .filter((i) => i >= 0);
    const at = enabled.indexOf(index);
    const next = enabled[(at + step + enabled.length) % enabled.length];
    itemRefs.current[next]?.focus();
  };

  const triggerProps = trigger.props as {
    onClick?: (e: React.MouseEvent) => void;
  };

  return (
    <div ref={rootRef} className={cn("relative inline-block", className)}>
      {React.cloneElement(trigger as React.ReactElement<any>, {
        "aria-haspopup": "menu",
        "aria-expanded": open,
        "aria-controls": open ? menuId : undefined,
        onClick: (e: React.MouseEvent) => {
          triggerProps.onClick?.(e);
          if (!e.defaultPrevented) setOpen((o) => !o);
        },
      })}
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={ariaLabel}
          className={cn(
            "absolute top-full mt-2 z-[100] p-1 shadow-lg ds-pop",
            align === "end" ? "right-0" : "left-0",
            widthClassName,
            radius.standard,
            tw.surface,
          )}
        >
          {items.map((item, i) => (
            <button
              key={item.id}
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              type="button"
              role={hasChoices ? "menuitemradio" : "menuitem"}
              aria-checked={hasChoices ? !!item.selected : undefined}
              disabled={item.disabled}
              onKeyDown={(e) => move(e, i)}
              onClick={() => {
                setOpen(false);
                onSelect(item.id, item);
              }}
              className={cn(
                "w-full flex items-center gap-2 px-3 py-2 text-left text-xs font-bold rounded-[4px] transition-colors cursor-pointer outline-none",
                "disabled:opacity-40 disabled:cursor-not-allowed",
                "focus-visible:bg-gray-50 dark:focus-visible:bg-brand-hover-dark",
                item.selected
                  ? "bg-brand-light/50 text-brand-dark dark:bg-brand-hover-dark dark:text-white"
                  : item.tone === "danger"
                    ? "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                    : "text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-brand-hover-dark",
              )}
            >
              {hasChoices && (
                <span
                  aria-hidden
                  className={cn(
                    "w-1.5 h-1.5 rounded-full shrink-0",
                    item.selected
                      ? "bg-brand-dark dark:bg-brand-light-green"
                      : "bg-transparent",
                  )}
                />
              )}
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
