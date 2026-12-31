import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, HelpCircle, Info, Trash2, X } from "lucide-react";
import { cn } from "../utils/cn";
import { radius, tone as toneMap, tw, type } from "../tokens";
import { Button, IconButton } from "./Button";

export type ModalSize = "sm" | "md" | "lg" | "xl" | "full";

const sizeClass: Record<ModalSize, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
  full: "max-w-[calc(100vw-2rem)]",
};

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  footer?: React.ReactNode;
  size?: ModalSize;
  /** Close when clicking the backdrop (default true). */
  closeOnOverlayClick?: boolean;
  /** Close on Escape (default true). */
  closeOnEscape?: boolean;
  hideCloseButton?: boolean;
  closeLabel?: string;
  /** Render into document.body (default true). Set false to keep it in place in the tree. */
  portal?: boolean;
  /** Class for the dialog box (e.g. a custom max width). */
  className?: string;
  bodyClassName?: string;
  children?: React.ReactNode;
}

/** Dialog with header, scrollable body and footer. Focus moves into the dialog and returns on close. */
export function Modal({
  open,
  onClose,
  title,
  description,
  footer,
  size = "md",
  closeOnOverlayClick = true,
  closeOnEscape = true,
  hideCloseButton,
  closeLabel = "Close",
  portal = true,
  className,
  bodyClassName,
  children,
}: ModalProps) {
  const dialog = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && closeOnEscape) onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [open, closeOnEscape]);

  if (!open) return null;

  const node = (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
      <div
        aria-hidden
        className="absolute inset-0 bg-black/40 dark:bg-black/70 backdrop-blur-[2px]"
        onClick={closeOnOverlayClick ? onClose : undefined}
      />
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          "relative w-full max-h-[calc(100vh-2rem)] flex flex-col outline-none ds-pop",
          "bg-white dark:bg-brand-card-dark border border-gray-200 dark:border-brand-border-dark shadow-2xl",
          radius.modal,
          sizeClass[size],
          className,
        )}
      >
        {(title || !hideCloseButton) && (
          <header
            className={cn(
              "flex items-start justify-between gap-4 px-6 py-4 border-b shrink-0",
              tw.divider,
            )}
          >
            <div className="min-w-0">
              {title && (
                <h2
                  id={titleId}
                  className="text-base font-bold text-brand-text dark:text-white"
                >
                  {title}
                </h2>
              )}
              {description && (
                <p id={descId} className={cn(type.caption, "mt-0.5")}>
                  {description}
                </p>
              )}
            </div>
            {!hideCloseButton && (
              <IconButton
                aria-label={closeLabel}
                size="sm"
                onClick={onClose}
                className="-mr-2 shrink-0"
              >
                <X size={16} />
              </IconButton>
            )}
          </header>
        )}
        <div
          className={cn(
            "px-6 py-5 overflow-y-auto custom-scrollbar",
            bodyClassName,
          )}
        >
          {children}
        </div>
        {footer && (
          <footer
            className={cn(
              "flex flex-wrap justify-end gap-3 px-6 py-4 border-t bg-gray-50/60 dark:bg-brand-hover-dark rounded-b-lg shrink-0",
              tw.divider,
            )}
          >
            {footer}
          </footer>
        )}
      </div>
    </div>
  );

  return portal && typeof document !== "undefined"
    ? createPortal(node, document.body)
    : node;
}

export interface ConfirmDialogProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  confirmLabel?: React.ReactNode;
  cancelLabel?: React.ReactNode;
  /** `danger` uses a red confirm button; `brand` is for a neutral choice such as switching. */
  tone?: "warning" | "danger" | "info" | "brand";
  /** Bold line above the description inside the body (e.g. the question repeated). */
  heading?: React.ReactNode;
  /** Disables the buttons and shows a spinner on confirm. */
  loading?: boolean;
  icon?: React.ReactNode;
  portal?: boolean;
}

const confirmIcon = {
  warning: <AlertTriangle size={24} />,
  danger: <Trash2 size={24} />,
  info: <Info size={24} />,
  brand: <HelpCircle size={24} />,
};

/** "Are you sure?" dialog with a centred icon, message and two buttons. */
export function ConfirmDialog({
  open,
  onConfirm,
  onCancel,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "warning",
  loading,
  icon,
  heading,
  portal,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      portal={portal}
      closeOnOverlayClick={!loading}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center text-center py-2">
        <span
          className={cn(
            "w-14 h-14 mb-4 rounded-full border flex items-center justify-center",
            toneMap[tone].soft,
          )}
        >
          {icon ?? confirmIcon[tone]}
        </span>
        {heading && (
          <p className="mb-3 text-base font-bold text-brand-text dark:text-white">
            {heading}
          </p>
        )}
        {description && (
          <p className={cn(type.bodySmall, "max-w-sm leading-relaxed")}>
            {description}
          </p>
        )}
      </div>
    </Modal>
  );
}
