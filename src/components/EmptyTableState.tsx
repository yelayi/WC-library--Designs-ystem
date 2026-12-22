import React from "react";
import { Plus, Archive } from "lucide-react";
import { Button } from "../design-system";
import { useTranslation } from "../language/LanguageContext";

export interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  variant?: "table" | "card" | "full";
}

export const EmptyTableState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  variant = "card",
}) => {
  const { t } = useTranslation();
  const isFull = variant === "full";

  const displayTitle = title || t("no_data_found");
  const displayDescription = description || t("no_data_description");

  return (
    <div
      className={`flex flex-col items-center justify-center text-center p-8 bg-white dark:bg-brand-card-dark w-full ${isFull ? "min-h-[400px] h-full" : "py-24"}`}
    >
      <div className="mb-6 flex items-center justify-center text-brand-dark dark:text-brand-bright">
        {icon || <Archive size={40} strokeWidth={1.5} />}
      </div>

      <h3 className="text-lg font-bold text-brand-text dark:text-white mb-3 tracking-tight">
        {displayTitle}
      </h3>

      <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm mx-auto mb-8 leading-relaxed">
        {displayDescription}
      </p>

      {actionLabel && onAction && (
        <Button onClick={onAction} leftIcon={<Plus size={14} />}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
