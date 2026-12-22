import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Send } from "./Icons";
import { useTranslation } from "../language/LanguageContext";
import { useToast } from "./ToastContext";

const LIMIT_OPTIONS = [10, 20, 50, 100] as const;

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** Items per page. If provided, the limit dropdown is shown. */
  limit?: number;
  /** Called when the user changes the items-per-page value. */
  onLimitChange?: (limit: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  limit,
  onLimitChange,
}) => {
  const { t } = useTranslation();
  const toast = useToast();
  const [gotoPage, setGotoPage] = useState<string>("");

  const handleGotoPage = () => {
    const pageNum = parseInt(gotoPage, 10);
    if (Number.isNaN(pageNum) || pageNum < 1 || pageNum > totalPages) {
      toast.error(t("no_page_available") || "No page available");
    } else {
      onPageChange(pageNum);
      setGotoPage("");
    }
  };

  const getPageNumbers = (): (number | "...")[] => {
    const pages: (number | "...")[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else if (currentPage <= 3) {
      pages.push(1, 2, 3, 4, "...", totalPages);
    } else if (currentPage >= totalPages - 2) {
      pages.push(
        1,
        "...",
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      );
    } else {
      pages.push(
        1,
        "...",
        currentPage - 1,
        currentPage,
        currentPage + 1,
        "...",
        totalPages,
      );
    }

    return pages;
  };

  if (totalPages <= 0) return null;

  const prev = () => onPageChange(Math.max(1, currentPage - 1));
  const next = () => onPageChange(Math.min(totalPages, currentPage + 1));

  return (
    <div className="flex items-center gap-1 text-sm select-none">
      {/* Rows per page */}
      {limit !== undefined && onLimitChange && (
        <div className="flex items-center gap-2 border-r border-gray-200 dark:border-gray-700 pr-3 mr-1">
          <span className="text-xs text-gray-500 whitespace-nowrap">
            {t("rows")}
          </span>
          <select
            value={limit}
            onChange={(e) => {
              onLimitChange(Number(e.target.value));
              onPageChange(1); // reset to first page on limit change
            }}
            aria-label={t("rows_per_page")}
            className="h-7 px-1.5 bg-white dark:bg-brand-hover-dark border border-gray-200 dark:border-brand-border-gray rounded-[6px] text-xs text-gray-600 dark:text-gray-300 focus:outline-none focus:border-brand-dark cursor-pointer"
          >
            {LIMIT_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      )}
      <button
        onClick={prev}
        disabled={currentPage === 1}
        aria-label={t("previous_page")}
        className="cursor-pointer px-3 h-7 text-xs font-medium text-gray-600 dark:text-gray-300 bg-white dark:bg-brand-hover-dark border border-gray-200 dark:border-brand-border-gray rounded-[6px] hover:bg-gray-50 dark:hover:bg-brand-border-dark disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
      >
        <ChevronLeft size={12} />
        {t("previous")}
      </button>
      <div className="flex items-center gap-1 mx-2">
        {getPageNumbers().map((page, index) =>
          page === "..." ? (
            <span
              key={`ellipsis-${index}`}
              className="px-1 text-gray-400 text-xs tracking-widest leading-none"
            >
              ···
            </span>
          ) : (
            <button
              key={page}
              onClick={() => onPageChange(page)}
              aria-label={`Page ${page}`}
              aria-current={currentPage === page ? "page" : undefined}
              className={`cursor-pointer min-w-[28px] h-7 px-1.5 text-xs font-medium rounded ${
                currentPage === page
                  ? "bg-brand-dark text-white hover:bg-brand-dark/90"
                  : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-brand-border-dark hover:text-brand-dark dark:hover:text-white"
              }`}
            >
              {page}
            </button>
          ),
        )}
      </div>
      <button
        onClick={next}
        disabled={currentPage === totalPages}
        aria-label={t("next_page")}
        className="cursor-pointer px-3 h-7 text-xs font-medium text-gray-600 dark:text-gray-300 bg-white dark:bg-brand-hover-dark border border-gray-200 dark:border-brand-border-gray rounded-[6px] hover:bg-gray-50 dark:hover:bg-brand-border-dark disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
      >
        {t("next")}
        <ChevronRight size={12} />
      </button>

      {/* Goto Page */}
      <div className="flex items-center gap-1 ml-2 pl-2 border-l border-gray-200 dark:border-gray-700">
        <input
          type="number"
          min={1}
          max={totalPages}
          value={gotoPage}
          onChange={(e) => setGotoPage(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleGotoPage()}
          placeholder={t("goto_page") || "Go to"}
          className="h-7 w-[100px] px-2 bg-white dark:bg-brand-hover-dark border border-gray-200 dark:border-brand-border-gray rounded-[6px] text-xs text-gray-600 dark:text-gray-300 focus:outline-none focus:border-brand-dark [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button
          onClick={handleGotoPage}
          disabled={!gotoPage}
          aria-label={t("go")}
          className="cursor-pointer h-7 w-7 flex items-center justify-center text-gray-500 hover:text-brand-dark dark:text-gray-400 dark:hover:text-brand-dark disabled:opacity-40 disabled:cursor-not-allowed bg-white dark:bg-brand-hover-dark border border-gray-200 dark:border-brand-border-gray rounded-[6px]"
        >
          <Send size={12} />
        </button>
      </div>
    </div>
  );
};
