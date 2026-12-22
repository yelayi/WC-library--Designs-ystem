import React, { useCallback, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "../utils/cn";

export interface TooltipProps {
  content: React.ReactNode;
  side?: "top" | "bottom";
  /** Delay before showing, in ms. */
  delay?: number;
  className?: string;
  children: React.ReactNode;
}

/**
 * Hover/focus tooltip. Rendered in a portal with fixed positioning, so it is never
 * clipped by `overflow: hidden` parents (tables, cards, sidebars).
 */
export function Tooltip({
  content,
  side = "top",
  delay = 120,
  className,
  children,
}: TooltipProps) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const tooltipId = useId();

  const show = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const r = anchor.current?.getBoundingClientRect();
      if (r)
        setPos({
          x: r.left + r.width / 2,
          y: side === "top" ? r.top - 8 : r.bottom + 8,
        });
    }, delay);
  }, [delay, side]);

  const hide = useCallback(() => {
    clearTimeout(timer.current);
    setPos(null);
  }, []);

  if (content === null || content === undefined || content === "")
    return <>{children}</>;

  return (
    <span
      ref={anchor}
      className="inline-flex"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      aria-describedby={pos ? tooltipId : undefined}
    >
      {children}
      {pos &&
        typeof document !== "undefined" &&
        createPortal(
          <span
            id={tooltipId}
            role="tooltip"
            style={{
              position: "fixed",
              left: pos.x,
              top: pos.y,
              transform:
                side === "top"
                  ? "translate(-50%, -100%)"
                  : "translate(-50%, 0)",
              zIndex: 100000,
            }}
            className={cn(
              "pointer-events-none max-w-[260px] w-max px-2.5 py-1.5 rounded-[4px] text-[11px] font-medium leading-snug whitespace-pre-wrap text-center",
              "bg-brand-text text-white dark:bg-white dark:text-brand-text shadow-lg",
              className,
            )}
          >
            {content}
          </span>,
          document.body,
        )}
    </span>
  );
}
