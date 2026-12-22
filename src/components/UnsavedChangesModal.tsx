import React, { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "./UI";
import { useTranslation } from "../language/LanguageContext";

export interface UnsavedChangesModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  title?: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
}

export const UnsavedChangesModal: React.FC<UnsavedChangesModalProps> = ({
  open,
  onCancel,
  onConfirm,
  title,
  description,
  confirmText,
  cancelText,
}) => {
  const { t } = useTranslation();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-brand-card-dark border border-gray-200 dark:border-brand-border-dark rounded-lg shadow-2xl p-6 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <AlertTriangle size={20} />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                {title || t("unsaved_changes" as any) || "Unsaved Changes"}
              </h3>
              <button
                type="button"
                onClick={onCancel}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
              {description ||
                t("unsaved_changes_desc" as any) ||
                "You have unsaved changes. Are you sure you want to leave this page? Any unsaved changes will be lost."}
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-brand-border-dark">
          <Button
            type="button"
            variant="ghost"
            onClick={onCancel}
            className="border border-gray-300 dark:border-gray-600 bg-white dark:bg-brand-text px-4 hover:bg-gray-50 dark:hover:bg-brand-hover-dark text-xs"
          >
            {cancelText ||
              t("keep_editing" as any) ||
              t("cancel" as any) ||
              "Cancel"}
          </Button>

          <button
            type="button"
            onClick={onConfirm}
            className="px-4 h-10 text-xs font-semibold tracking-wide rounded-[4px] bg-red-600 hover:bg-red-700 text-white transition-colors cursor-pointer"
          >
            {confirmText ||
              t("discard_and_leave" as any) ||
              t("discard_changes" as any) ||
              "Leave"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UnsavedChangesModal;
