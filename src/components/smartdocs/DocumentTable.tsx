import React, { useState, useRef, useEffect, useCallback } from "react";
import InitialsAvatar from "../InitialsAvatar";
import { createPortal } from "react-dom";
import { DateRangeFilter } from "../DateRangeFilter";
import {
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  Eye,
  Lock,
  Archive,
  Trash2,
  MoreVertical,
  ArrowLeft,
  XCircle,
  Sparkles,
} from "lucide-react";
import { OCRDocument, Batch, WorkflowStatus } from "./types";
import { useTranslation } from "../../language/LanguageContext";
import {
  formatDate,
  formatDateTime,
} from "../../utils/dateUtils";
import { EmptyTableState } from "../EmptyTableState";

export interface DocumentTableProps {
  documents: OCRDocument[];
  currentUser?: { id: string; name: string; sub?: string; groups?: string[] };
  batch?: Batch | null;
  isLoading?: boolean;
  showBatchColumn?: boolean;
  error?: string | null;
  onRetry?: () => void;
  showConfidenceScore?: boolean;
  showAssignment?: boolean;
  title?: string;
  onBack?: () => void;
  onSelectDocument?: (doc: OCRDocument) => void;
  onReviewDocument?: (docId: string) => void;
  onDeleteDocument?: (docId: string) => void;
  onArchiveDocument?: (docId: string) => void;
  onAssignDocument?: (docId: string, assignedVal: string) => void;
  onInlineAssignBatch?: (docId: string, batchId: string) => void;
  onBulkAssignBatch?: (docIds: string[], batchId: string) => void;
  onBulkAssignUser?: (
    docIds: string[],
    targetId: string,
    targetName: string,
  ) => void;
  onBulkArchive?: (docIds: string[]) => void;
  onBulkDelete?: (docIds: string[]) => void;
  onAskAI?: (docId: string, customPrompt: string) => void;
  users?: { id: string; name: string; avatar?: string }[];
  groups?: { id: string; name: string }[];
  batchOptions?: { value: string; label: string }[];
  onFilterChange?: (filters: Record<string, string>) => void;
  onSortChange?: (sortField: SortField, sortDirection: "asc" | "desc") => void;
  isRowEnabled?: (doc: any) => boolean;
  currentPage?: number;
  totalPages?: number;
  totalRecords?: number;
  onPageChange?: (page: number) => void;
}

type SortField =
  | "id"
  | "docType"
  | "vendorName"
  | "uploadDate"
  | "pageCount"
  | "aiConfidenceScore"
  | "status"
  | "assignedUser"
  | "batchName";

const DEFAULT_MOCK_USERS = [
  {
    id: "USR-001",
    name: "Alex Morgan",
    avatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop&crop=faces",
  },
  {
    id: "USR-002",
    name: "Sarah Jenkins",
    avatar:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces",
  },
  {
    id: "USR-003",
    name: "Michael Chen",
    avatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=faces",
  },
  {
    id: "USR-004",
    name: "Emma Watson",
    avatar:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop&crop=faces",
  },
];

const DEFAULT_BATCH_OPTIONS = [
  { value: "Batch_Customer_Acme", label: "Batch_Customer_Acme" },
  { value: "Batch_Europe", label: "Batch_Europe" },
  { value: "Batch_Kappeli_Q3", label: "Batch_Kappeli_Q3" },
];

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
}) => {
  const { t } = useTranslation();
  const [gotoPage, setGotoPage] = useState<string>("");
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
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
    }
    return pages;
  };

  if (totalPages <= 0) return null;

  return (
    <div className="flex items-center gap-1 text-sm select-none">
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        disabled={currentPage === 1}
        className="p-1.5 text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#262626] rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
        title={t("smartdocs_prev_page")}
      >
        <ChevronLeft size={16} />
      </button>

      <div className="flex items-center gap-1 mx-1">
        {getPageNumbers().map((page, index) => (
          <React.Fragment key={index}>
            {page === "..." ? (
              <span className="px-1 text-gray-400 text-xs tracking-widest leading-none">
                ...
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onPageChange(page as number)}
                className={`min-w-[28px] h-7 px-1.5 text-xs font-medium rounded transition-colors ${
                  currentPage === page
                    ? "bg-[#474D22] text-white font-semibold shadow-sm"
                    : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-[#262626] hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                {page}
              </button>
            )}
          </React.Fragment>
        ))}
      </div>

      <button
        type="button"
        onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
        disabled={currentPage === totalPages}
        className="p-1.5 text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#262626] rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center mr-2"
        title={t("smartdocs_next_page")}
      >
        <ChevronRight size={16} />
      </button>

      <div className="flex items-center gap-2 border-l border-gray-200 dark:border-gray-700 pl-3 ml-1">
        <span className="text-xs text-gray-500 whitespace-nowrap">
          {t("smartdocs_go_to_page")}
        </span>
        <input
          type="number"
          min={1}
          max={totalPages}
          value={gotoPage}
          onChange={(e) => setGotoPage(e.target.value)}
          className="w-12 h-7 bg-white dark:bg-[#1F1F1F] border border-gray-200 dark:border-gray-700 rounded text-xs text-center focus:outline-none focus:border-[#474D22] text-[#161616] dark:text-gray-300 dark:[color-scheme:dark] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              const val = parseInt(gotoPage);
              if (!isNaN(val) && val >= 1 && val <= totalPages) {
                onPageChange(val);
                setGotoPage("");
              }
            }
          }}
          onBlur={() => {
            const val = parseInt(gotoPage);
            if (!isNaN(val) && val >= 1 && val <= totalPages) {
              onPageChange(val);
            }
            setGotoPage("");
          }}
        />
      </div>
    </div>
  );
};

export const StyledDropdown: React.FC<{
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  className?: string;
  buttonClassName?: string;
  dropdownClassName?: string;
  disabled?: boolean;
}> = ({
  value,
  onChange,
  options,
  placeholder,
  className,
  buttonClassName,
  dropdownClassName,
  disabled,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const updatePosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const menuWidth = Math.max(160, rect.width);
    const menuHeight = dropdownRef.current?.offsetHeight || 240;

    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    let top: number;
    if (spaceBelow < menuHeight + 8 && spaceAbove > spaceBelow) {
      top = Math.max(8, rect.top - menuHeight - 4);
    } else {
      top = rect.bottom + 4;
    }

    let left = rect.left;
    if (left + menuWidth > window.innerWidth - 8) {
      left = window.innerWidth - menuWidth - 8;
    }
    if (left < 8) {
      left = 8;
    }

    setDropdownStyle({
      position: "fixed",
      top: `${top}px`,
      left: `${left}px`,
      width: `${rect.width}px`,
      minWidth: "160px",
      zIndex: 9999,
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleScrollOrResize = () => updatePosition();
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);

    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isOpen, updatePosition]);

  const selectedOption = options.find((o) => o.value === value);

  return (
    <div
      className={`relative ${className || ""}`}
      ref={containerRef}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) setIsOpen(!isOpen);
        }}
        className={`flex items-center justify-between outline-none transition-colors ${buttonClassName || ""} ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        <span className="truncate mr-2">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen &&
        !disabled &&
        createPortal(
          <div
            ref={dropdownRef}
            style={dropdownStyle}
            className={`fixed bg-white dark:bg-[#1A1A1A] border border-gray-200 dark:border-gray-800 rounded-md shadow-xl z-[9999] overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 ${dropdownClassName || ""}`}
          >
            <div className="max-h-60 overflow-y-auto overflow-x-hidden py-1">
              {options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange(option.value);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left truncate px-3 py-1.5 text-sm transition-colors ${
                    value === option.value
                      ? "bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-medium"
                      : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#262626]"
                  }`}
                  title={option.label}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};

export const UserGroupDropdown: React.FC<{
  onAssign: (id: string) => void;
  placeholder?: React.ReactNode;
  buttonClassName?: string;
  disabled?: boolean;
  users?: { id: string; name: string; avatar?: string }[];
  groups?: { id: string; name: string }[];
}> = ({
  onAssign,
  placeholder,
  buttonClassName,
  disabled,
  users = DEFAULT_MOCK_USERS,
  groups = [],
}) => {
  const { t } = useTranslation();
  const defaultPlaceholder = t("smartdocs_bulk_assign");
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});

  const updatePosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const menuWidth = Math.max(180, rect.width);
    const menuHeight = dropdownRef.current?.offsetHeight || 240;

    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    let top: number;
    if (spaceBelow < menuHeight + 8 && spaceAbove > spaceBelow) {
      top = Math.max(8, rect.top - menuHeight - 4);
    } else {
      top = rect.bottom + 4;
    }

    let left = rect.left;
    if (left + menuWidth > window.innerWidth - 8) {
      left = window.innerWidth - menuWidth - 8;
    }
    if (left < 8) {
      left = 8;
    }

    setDropdownStyle({
      position: "fixed",
      top: `${top}px`,
      left: `${left}px`,
      width: `${rect.width}px`,
      minWidth: "180px",
      zIndex: 9999,
    });
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleScrollOrResize = () => updatePosition();
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);

    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isOpen, updatePosition]);

  return (
    <div
      className="relative"
      ref={containerRef}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) setIsOpen(!isOpen);
        }}
        className={`flex items-center justify-between text-sm rounded outline-none transition-colors ${buttonClassName ? buttonClassName : "w-[220px] bg-white dark:bg-[#111] border border-indigo-200 dark:border-indigo-800 px-3 py-1.5 text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-[#1A1A1A]"} ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        <span className="text-gray-500 dark:text-gray-400 truncate pr-2">
          {placeholder || defaultPlaceholder}
        </span>
        <ChevronDown
          size={14}
          className={`text-gray-400 transition-transform duration-200 shrink-0 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen &&
        !disabled &&
        createPortal(
          <div
            ref={dropdownRef}
            style={dropdownStyle}
            className="fixed bg-white dark:bg-[#1A1A1A] border border-gray-200 dark:border-gray-800 rounded-md shadow-xl z-[9999] overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200"
          >
            <div className="max-h-60 overflow-y-auto">
              <div className="px-3 py-2 text-xs font-bold text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-[#111] border-b border-gray-100 dark:border-gray-800 uppercase tracking-wider">
                {t("smartdocs_groups")}
              </div>
              <div className="py-1">
                {groups.map((group) => (
                  <button
                    key={group.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAssign(`GROUP-${group.id}`);
                      setIsOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                  >
                    {group.name}
                  </button>
                ))}
                {groups.length === 0 && (
                  <div className="px-4 py-2 text-xs text-gray-400 italic">
                    {t("smartdocs_no_groups_found")}
                  </div>
                )}
              </div>
              <div className="px-3 py-2 text-xs font-bold text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-[#111] border-y border-gray-100 dark:border-gray-800 uppercase tracking-wider">
                {t("smartdocs_users")}
              </div>
              <div className="py-1">
                {users.map((user) => (
                  <button
                    key={user.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAssign(user.id);
                      setIsOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                  >
                    {user.name}
                  </button>
                ))}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};

const getDocumentDisplayId = (doc: OCRDocument): string => {
  let displayValue :string;
  const docTypeStr = doc.docType || "";

  const normalizedType = docTypeStr.toLowerCase().trim().replace(/\s+/g, "_");

  // Helper to get from fields
  const getFromFields = (keys: string[]) => {
    if (!doc.fields) return "";
    for (const key of keys) {
      if (doc.fields[key]?.value) {
        return String(doc.fields[key].value);
      }
    }
    return "";
  };

  // Helper to get from extracted_data
  let extJson = doc.extracted_data || doc.extracted_json || {};
  if (typeof extJson === "string") {
    try {
      extJson = JSON.parse(extJson);
    } catch {
      extJson = {};
    }
  }
  const getFromExtracted = (keys: string[]) => {
    const infoKey = `${normalizedType}_info`;
    const headerKey = `${normalizedType}_header`;
    for (const key of keys) {
      const valInfo = extJson?.[infoKey]?.[key];
      if (valInfo) return String(valInfo);
      const valHeader = extJson?.[headerKey]?.[key];
      if (valHeader) return String(valHeader);
    }
    return "";
  };

  if (normalizedType === "order_response") {
    displayValue =
      getFromFields(["response_number", "order_response_number"]) ||
      getFromExtracted(["response_number", `${normalizedType}_number`]) ||
      getFromFields([
        "order_number",
        "orderNumber",
        "orderNo",
        "invoice_number",
        "invoiceNumber",
        "invoiceNo",
        "invoice_no",
      ]) ||
      getFromExtracted(["order_number"]);
    console.log("getDocumentDisplayId DEBUG:", {
      docId: doc.id,
      docTypeStr,
      normalizedType,
      fields: doc.fields,
      extJson,
      displayValue,
    });
  } else {
    displayValue =
      getFromFields([
        "invoice_number",
        "invoiceNumber",
        "invoiceNo",
        "invoice_no",
        "order_number",
        "orderNumber",
        "orderNo",
        "response_number",
      ]) || getFromExtracted([`${normalizedType}_number`, "response_number"]);
  }

  // If the extracted value is just the database ID (ignoring any 'DOC-' prefix), return empty as per user request
  const safeDisplayValue = String(displayValue || "");
  const cleanDisplayValue = safeDisplayValue.replace(/^DOC-/i, "");
  const cleanId = String(doc.id || "").replace(/^DOC-/i, "");

  if (cleanDisplayValue && cleanDisplayValue === cleanId) {
    return "";
  }

  return safeDisplayValue;
};

const PortalTooltip: React.FC<{
  content: React.ReactNode;
  children: React.ReactElement;
}> = ({ content, children }) => {
  const [show, setShow] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLElement>(null);

  const handleMouseEnter = () => {
    if (triggerRef.current) {
      // Only show tooltip if the text is actually truncated via CSS
      if (triggerRef.current.scrollWidth <= triggerRef.current.clientWidth) {
        return;
      }
      const rect = triggerRef.current.getBoundingClientRect();
      setCoords({ top: rect.top - 10, left: rect.left + rect.width / 2 });
    }
    setShow(true);
  };

  const handleMouseLeave = () => {
    setShow(false);
  };

  const child = React.Children.only(children) as React.ReactElement<any>;
  const clonedChild = React.cloneElement(child, {
    ref: triggerRef,
    onMouseEnter: (e: React.MouseEvent) => {
      if (child.props.onMouseEnter) child.props.onMouseEnter(e);
      handleMouseEnter();
    },
    onMouseLeave: (e: React.MouseEvent) => {
      if (child.props.onMouseLeave) child.props.onMouseLeave(e);
      handleMouseLeave();
    },
  });

  return (
    <>
      {clonedChild}
      {show &&
        createPortal(
          <div
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              transform: "translate(-50%, -100%)",
              zIndex: 99999,
            }}
            className="w-max max-w-[250px] bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-3 py-2 rounded-md shadow-2xl animate-in fade-in zoom-in-95 duration-200 text-center pointer-events-none break-words whitespace-normal text-xs font-semibold"
          >
            {content}
            <div className="absolute bottom-[-4px] left-1/2 -translate-x-1/2 w-2 h-2 bg-gray-900 dark:bg-white rotate-45" />
          </div>,
          document.body,
        )}
    </>
  );
};

export const DocumentTable: React.FC<DocumentTableProps> = ({
  documents = [],
  currentUser,
  batch = null,
  isLoading = false,
  error = null,
  onRetry,
  showBatchColumn = true,
  showConfidenceScore = true,
  showAssignment = true,
  title,
  onBack,
  onSelectDocument,
  onReviewDocument,
  onDeleteDocument,
  onArchiveDocument,
  onAssignDocument,
  onInlineAssignBatch,
  onBulkAssignBatch,
  onBulkAssignUser,
  onBulkArchive,
  onBulkDelete,
  onAskAI,
  users = [],
  groups = [],
  batchOptions = DEFAULT_BATCH_OPTIONS,
  onFilterChange,
  onSortChange,
  isRowEnabled,
  currentPage: externalCurrentPage,
  totalPages: externalTotalPages,
  totalRecords: externalTotalRecords,
  onPageChange: onExternalPageChange,
}) => {
  const { t, language } = useTranslation();
  const [selectedDocIds, setSelectedDocIds] = useState<Set<string>>(new Set());
  const [columnFilters, setColumnFilters] = useState({
    id: "",
    docType: "",
    vendorName: "",
    uploadDate: "",
    pageCount: "",
    aiConfidenceScore: "",
    assignedUser: "",
    batchName: "",
  });

  const [sortField, setSortField] = useState<SortField>("uploadDate");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const [internalCurrentPage, setInternalCurrentPage] = useState<number>(1);
  const pageSize = 10;
  const [confirmBatchTarget, setConfirmBatchTarget] = useState<string | null>(
    null,
  );
  const [confirmUserTarget, setConfirmUserTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [openActionMenuId, setOpenActionMenuId] = useState<string | null>(null);
  const [askAIModalDocId, setAskAIModalDocId] = useState<string | null>(null);
  const [askAIPrompt, setAskAIPrompt] = useState<string>("");

  useEffect(() => {
    const handleClickOutside = () => setOpenActionMenuId(null);
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  useEffect(() => {
    if (onFilterChange) {
      const timeoutId = setTimeout(() => {
        onFilterChange(columnFilters);
      }, 500);
      return () => clearTimeout(timeoutId);
    }
  }, [columnFilters, onFilterChange]);

  useEffect(() => {
    if (onSortChange) {
      onSortChange(sortField, sortDirection);
    }
  }, [sortField, sortDirection,onSortChange]);

  const checkIsRowEditable = (doc: any): boolean => {
    if (!doc) return false;
    if (typeof isRowEnabled === "function") {
      return isRowEnabled(doc);
    }
    const statusUpper = String(doc.status || "").toUpperCase();
    const rawStatusUpper = String(doc.rawStatus || "").toUpperCase();
    const disabledStatuses = [
      "OCR PROCESSED",
      "OCR_PROCESSED",
      "PROCESSING",
      "INGESTED",
    ];
    if (
      disabledStatuses.includes(statusUpper) ||
      disabledStatuses.includes(rawStatusUpper)
    ) {
      return false;
    }
    const isLockedByMe =
      doc.lockedBy &&
      currentUser &&
      (doc.lockedBy.name === currentUser.name ||
        doc.lockedBy.name === currentUser.id ||
        doc.lockedBy.name === currentUser.sub ||
        (currentUser.groups || []).includes(doc.lockedBy.name));
    const isLocked =
      "isOpen" in doc ? !doc.isOpen : !!doc.lockedBy && !isLockedByMe;
    return !isLocked;
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortDirection === "asc" ? (
      <ChevronUp size={14} className="inline ml-1" />
    ) : (
      <ChevronDown size={14} className="inline ml-1" />
    );
  };

  const isExternalPagination =
    typeof externalCurrentPage !== "undefined" &&
    typeof externalTotalPages !== "undefined";

  const filteredDocs = isExternalPagination
    ? documents
    : documents.filter((doc) => {
        const docIdStr = getDocumentDisplayId(doc);
        const matchesId = docIdStr
          .toLowerCase()
          .includes(columnFilters.id.toLowerCase());
        const matchesDocType = (doc.docType || "Invoice")
          .toLowerCase()
          .includes(columnFilters.docType.toLowerCase());
        const matchesVendor = (doc.vendorName || "")
          .toLowerCase()
          .includes(columnFilters.vendorName.toLowerCase());
        const filterDateStr = columnFilters.uploadDate
          ? formatDate(columnFilters.uploadDate, language)
          : "";
        const matchesUploadDate = doc.uploadDate
          ? formatDateTime(doc.uploadDate, language)
              .toLowerCase()
              .includes(filterDateStr.toLowerCase())
          : true;
        const matchesPageCount = (doc.pageCount ?? "")
          .toString()
          .includes(columnFilters.pageCount);
        const matchesConfidence = (doc.aiConfidenceScore ?? "")
          .toString()
          .includes(columnFilters.aiConfidenceScore);
        const matchesAssignedUser =
          !columnFilters.assignedUser ||
          doc.userId === columnFilters.assignedUser ||
          doc.lockedBy?.id === columnFilters.assignedUser ||
          (doc.lockedBy?.name || "Unassigned")
            .toLowerCase()
            .includes(columnFilters.assignedUser.toLowerCase());
        const matchesBatchName = (doc.batchName || doc.batchId || "")
          .toLowerCase()
          .includes(columnFilters.batchName.toLowerCase());

        return (
          matchesId &&
          matchesDocType &&
          matchesVendor &&
          matchesUploadDate &&
          matchesPageCount &&
          matchesConfidence &&
          matchesAssignedUser &&
          matchesBatchName
        );
      });

  const parseDateToTimestamp = (dateVal: any): number => {
    if (!dateVal) return 0;
    if (typeof dateVal === "number") return dateVal;
    if (dateVal instanceof Date) return dateVal.getTime();
    const str = String(dateVal).trim();
    const t = new Date(str).getTime();
    if (!isNaN(t)) return t;

    const germanMatch = str.match(
      /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:[,\s]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/,
    );
    if (germanMatch) {
      const day = parseInt(germanMatch[1], 10);
      const month = parseInt(germanMatch[2], 10) - 1;
      const year = parseInt(germanMatch[3], 10);
      const hours = germanMatch[4] ? parseInt(germanMatch[4], 10) : 0;
      const minutes = germanMatch[5] ? parseInt(germanMatch[5], 10) : 0;
      const seconds = germanMatch[6] ? parseInt(germanMatch[6], 10) : 0;
      return new Date(year, month, day, hours, minutes, seconds).getTime();
    }
    return 0;
  };

  const sortedDocs = isExternalPagination
    ? filteredDocs
    : [...filteredDocs].sort((a, b) => {
        const dir = sortDirection === "asc" ? 1 : -1;
        let aVal: any = a[sortField as keyof OCRDocument];
        let bVal: any = b[sortField as keyof OCRDocument];

        if (sortField === "id") {
          aVal = getDocumentDisplayId(a);
          bVal = getDocumentDisplayId(b);
        } else if (sortField === "assignedUser") {
          aVal = a.lockedBy?.name || "Unassigned";
          bVal = b.lockedBy?.name || "Unassigned";
        } else if (sortField === "batchName") {
          aVal = a.batchName || a.batchId || "";
          bVal = b.batchName || b.batchId || "";
        } else if (sortField === "docType") {
          aVal = a.docType || "Invoice";
          bVal = b.docType || "Invoice";
        } else if (sortField === "uploadDate") {
          aVal = parseDateToTimestamp((a as any).rawUploadDate || a.uploadDate);
          bVal = parseDateToTimestamp((b as any).rawUploadDate || b.uploadDate);
        }

        if (aVal < bVal) return -1 * dir;
        if (aVal > bVal) return 1 * dir;
        return 0;
      });

  const currentPage = isExternalPagination
    ? externalCurrentPage!
    : internalCurrentPage;
  const totalPages = isExternalPagination
    ? externalTotalPages!
    : Math.ceil(filteredDocs.length / pageSize);
  const totalRecords =
    isExternalPagination && typeof externalTotalRecords !== "undefined"
      ? externalTotalRecords
      : filteredDocs.length;

  const handlePageChange = (page: number) => {
    if (onExternalPageChange) {
      onExternalPageChange(page);
    }
    if (!isExternalPagination) {
      setInternalCurrentPage(page);
    }
  };

  // Reset pagination to page 1 whenever filters, search, or sorting changes
  useEffect(() => {
    if (!isExternalPagination) {
      setInternalCurrentPage(1);
    }
  }, [columnFilters, sortedDocs.length, sortField, sortDirection,isExternalPagination]);

  const paginatedDocs = isExternalPagination
    ? sortedDocs
    : sortedDocs.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Reset selection when page changes (unchecks select all checkbox on page navigation)
  useEffect(() => {
    setSelectedDocIds(new Set());
  }, [currentPage]);

  // Selectable documents (unlocked & enabled rows on CURRENT PAGE ONLY)
  const currentPageSelectableDocs = paginatedDocs.filter((doc) =>
    checkIsRowEditable(doc),
  );
  const currentPageSelectableDocIds = currentPageSelectableDocs.map(
    (doc) => doc.id,
  );

  const isAllSelected =
    currentPageSelectableDocs.length > 0 &&
    currentPageSelectableDocs.every((doc) => selectedDocIds.has(doc.id));

  const isIndeterminate =
    !isAllSelected &&
    currentPageSelectableDocs.some((doc) => selectedDocIds.has(doc.id));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedDocIds((prev) => {
        const next = new Set(prev);
        currentPageSelectableDocIds.forEach((id) => next.delete(id));
        return next;
      });
    } else {
      setSelectedDocIds((prev) => {
        const next = new Set(prev);
        currentPageSelectableDocIds.forEach((id) => next.add(id));
        return next;
      });
    }
  };

  const toggleSelectDoc = (
    e: React.MouseEvent | React.ChangeEvent,
    id: string,
  ) => {
    e.stopPropagation();
    const targetDoc = documents.find((d) => d.id === id);
    if (targetDoc && !checkIsRowEditable(targetDoc)) return;

    const newSet = new Set(selectedDocIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedDocIds(newSet);
  };

  const getTranslatedDocType = (docType?: string) => {
    if (!docType) return t("smartdocs_invoice") || t("invoice") || "Invoice";
    const normalized = docType
      .trim()
      .toLowerCase()
      .replace(/[\s_-]+/g, "_");
    if (normalized === "invoice")
      return t("smartdocs_invoice") || t("invoice") || "Invoice";
    if (normalized === "order")
      return t("smartdocs_order") || t("order") || "Order";
    if (normalized === "credit_note" || normalized === "creditnote")
      return t("smartdocs_credit_note") || t("credit_note") || "Credit Note";
    if (normalized === "receipt")
      return t("smartdocs_receipt") || t("receipt") || "Receipt";
    if (normalized === "delivery_note" || normalized === "deliverynote")
      return (
        t("smartdocs_delivery_note") || t("delivery_note") || "Delivery Note"
      );
    const key = `smartdocs_${normalized}`;
    const lookup = t(key);
    if (lookup && lookup !== key) return lookup;
    return docType;
  };

  const getStatusBadge = (
    status: WorkflowStatus | string,
    rawStatus?: string,
  ) => {
    const statusStr = String(status || "").toUpperCase();
    const displayStatus = rawStatus || String(status || "");
    const formattedDisplay = displayStatus
      .split(/[\s_-]+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");

    const getT = (key: string, fallback: string) => {
      const res = t(key);
      return res && res !== key ? res : fallback;
    };

    const translatedDisplay = (() => {
      const s = (rawStatus || statusStr || "")
        .toUpperCase()
        .replace(/[\s_-]+/g, "_");
      if (s === "NEEDS_REVIEW")
        return getT(
          "smartdocs_status_needs_review",
          getT("smartdocs_status_manual_review", "Needs Review"),
        );
      if (s === "IN_REVIEW" || s === "REVIEW")
        return getT("smartdocs_status_in_review", "In Review");
      if (s === "VALIDATED")
        return getT(
          "smartdocs_status_validated",
          getT("smartdocs_status_completed", "Validated"),
        );
      if (s === "APPROVED")
        return getT("smartdocs_status_approved", "Approved");
      if (s === "COMPLETED" || s === "DONE")
        return getT("smartdocs_status_completed", "Completed");
      if (s === "REJECTED")
        return getT("smartdocs_status_rejected", "Rejected");
      if (s === "FAILED" || s === "ERROR" || s === "EXCEPTION")
        return getT("smartdocs_status_failed", "Failed");
      if (s === "PENDING") return getT("smartdocs_status_pending", "Pending");
      if (s === "PROCESSING")
        return getT("smartdocs_status_processing", "Processing");
      if (s === "DRAFT") return getT("smartdocs_status_draft", "Draft");
      if (s === "STP_PROCESSED")
        return getT("smartdocs_status_stp_processed", "STP Processed");
      const key = `smartdocs_status_${s.toLowerCase()}`;
      const lookup = t(key);
      if (lookup && lookup !== key) return lookup;
      return formattedDisplay;
    })();

    if (
      statusStr === "APPROVED" ||
      statusStr === "COMPLETED" ||
      statusStr === "DONE"
    ) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border border-emerald-500/50 bg-emerald-500/10 text-emerald-500">
          <CheckCircle2 size={12} className="mr-1.5" /> {translatedDisplay}
        </span>
      );
    }
    if (
      statusStr === "IN_REVIEW" ||
      statusStr === "IN REVIEW" ||
      statusStr === "REVIEW" ||
      statusStr === "NEEDS_REVIEW" ||
      statusStr === "NEEDS REVIEW"
    ) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border border-blue-500/50 bg-blue-500/10 text-blue-500">
          <Eye size={12} className="mr-1.5" /> {translatedDisplay}
        </span>
      );
    }
    if (
      statusStr === "REJECTED" ||
      statusStr === "ERROR" ||
      statusStr === "FAILED" ||
      statusStr === "EXCEPTION"
    ) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border border-red-500/50 bg-red-500/10 text-red-500">
          <AlertCircle size={12} className="mr-1.5" /> {translatedDisplay}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border border-amber-500/50 bg-amber-500/10 text-amber-500">
        <Clock size={12} className="mr-1.5" /> {translatedDisplay}
      </span>
    );
  };

  const getConfidenceBar = (score?: number | null) => {
    if (score === null || score === undefined) {
      return <span className="text-gray-400 dark:text-gray-600">-</span>;
    }
    const pct = score <= 1 ? Math.round(score * 100) : Math.round(score);
    let strokeColorClass = "text-emerald-500";
    if (pct < 70) strokeColorClass = "text-red-500";
    else if (pct < 90) strokeColorClass = "text-amber-500";

    const radius = 7;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (pct / 100) * circumference;

    return (
      <div className="flex items-center gap-1.5" title={`Confidence: ${pct}%`}>
        <span className={`text-xs font-bold ${strokeColorClass}`}>{pct}%</span>
        <div className="relative flex items-center justify-center">
          <svg className="w-4 h-4 transform -rotate-90" viewBox="0 0 20 20">
            <circle
              cx="10"
              cy="10"
              r={radius}
              stroke="currentColor"
              strokeWidth="3"
              fill="transparent"
              className="text-gray-200 dark:text-gray-700"
            />
            <circle
              cx="10"
              cy="10"
              r={radius}
              stroke="currentColor"
              strokeWidth="3"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className={strokeColorClass}
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    );
  };

  const handleBulkAssignClick = (batchName: string) => {
    if (batchName) {
      setConfirmBatchTarget(batchName);
    }
  };

  const handleBulkAssignUserClick = (targetId: string) => {
    if (targetId) {
      if (targetId.startsWith("GROUP-")) {
        const groupName = targetId.replace("GROUP-", "");
        setConfirmUserTarget({ id: targetId, name: `${groupName} Team` });
      } else {
        const user = users.find((u) => u.id === targetId);
        if (user) {
          setConfirmUserTarget({ id: user.id, name: user.name });
        } else {
          setConfirmUserTarget({ id: targetId, name: targetId });
        }
      }
    }
  };

  const confirmBulkAssign = () => {
    if (confirmBatchTarget) {
      if (onBulkAssignBatch) {
        onBulkAssignBatch(Array.from(selectedDocIds), confirmBatchTarget);
      }
      setSelectedDocIds(new Set());
      setConfirmBatchTarget(null);
    }
  };

  const confirmBulkAssignUser = () => {
    if (confirmUserTarget) {
      if (onBulkAssignUser) {
        onBulkAssignUser(
          Array.from(selectedDocIds),
          confirmUserTarget.id,
          confirmUserTarget.name,
        );
      }
      setSelectedDocIds(new Set());
      setConfirmUserTarget(null);
    }
  };

  const handleBulkArchiveClick = () => {
    if (onBulkArchive) {
      onBulkArchive(Array.from(selectedDocIds));
    }
    setSelectedDocIds(new Set());
  };

  const handleBulkDeleteClick = () => {
    if (onBulkDelete) {
      onBulkDelete(Array.from(selectedDocIds));
    }
    setSelectedDocIds(new Set());
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center text-slate-500 dark:text-slate-400">
        <div className="w-8 h-8 border-4 border-[#474D22] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        {t("smartdocs_loading_documents")}
      </div>
    );
  }
  if (error) {
    return (
      <div className="p-8 text-center text-red-500">
        <div className="flex flex-col items-center justify-center space-y-3">
          <div className="bg-red-50 dark:bg-red-900/30 p-3 rounded-full">
            <Trash2 className="w-6 h-6 text-red-500" />
          </div>
          <span>{error}</span>
          {onRetry && (
            <button
              onClick={onRetry}
              className="mt-2 text-[#474D22] dark:text-[#C5CE68] hover:underline font-medium text-sm border-0 bg-transparent cursor-pointer"
            >
              {t("smartdocs_retry")}
            </button>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="w-full">
      {/* Header bar if in batch detail view or title supplied */}
      {(batch || onBack || title) && (
        <div className="mb-4 p-4 border border-gray-200 dark:border-gray-800 rounded-md flex items-center justify-between bg-white dark:bg-[#111]">
          <div className="flex items-center gap-3">
            {onBack && (
              <button
                onClick={onBack}
                className="p-1.5 hover:bg-gray-200 dark:hover:bg-[#262626] rounded text-slate-700 dark:text-slate-200 transition-colors"
                title={t("smartdocs_back")}
              >
                <ArrowLeft size={18} />
              </button>
            )}
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {title || batch?.name || t("smartdocs_documents")}
              </h2>
              {batch && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t("smartdocs_document_count", { count: documents.length })} •{" "}
                  {t("smartdocs_priority")}: {batch.priority}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bulk Actions Bar */}
      {selectedDocIds.size > 0 && (
        <div className="mb-4 flex items-center justify-between bg-indigo-50 dark:bg-indigo-900/20 px-4 py-3 rounded-md border border-indigo-100 dark:border-indigo-800/30 animate-in fade-in zoom-in-95">
          <div className="flex flex-col md:flex-row md:items-center gap-4 w-full justify-between">
            <div className="flex items-center gap-4">
              <span className="text-sm font-bold text-indigo-700 dark:text-indigo-400">
                {t("smartdocs_selected_docs_count", {
                  count: selectedDocIds.size,
                })}
              </span>
              <div className="hidden md:block h-4 w-px bg-indigo-200 dark:bg-indigo-800"></div>
              <div className="flex items-center gap-2">
                <StyledDropdown
                  value=""
                  onChange={handleBulkAssignClick}
                  placeholder={t("smartdocs_bulk_assign_batch")}
                  options={batchOptions}
                  buttonClassName="bg-white dark:bg-[#111] border border-indigo-200 dark:border-indigo-800 text-sm rounded px-3 py-1.5 focus:ring-1 focus:ring-indigo-500 w-[220px] text-gray-900 dark:text-gray-100"
                />
                <UserGroupDropdown
                  onAssign={handleBulkAssignUserClick}
                  users={users}
                  groups={groups}
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={handleBulkArchiveClick}
                className="flex items-center gap-1.5 text-sm font-bold text-indigo-700 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
              >
                <Archive size={16} />
                {t("smartdocs_bulk_archive")}
              </button>
              <button
                onClick={handleBulkDeleteClick}
                className="flex items-center gap-1.5 text-sm font-bold text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors ml-2"
              >
                <Trash2 size={16} />
                {t("smartdocs_bulk_delete")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Table Container */}
      <div className="bg-white dark:bg-[#111] border border-gray-200 dark:border-gray-800 rounded-md shadow-sm">
        <div className="overflow-x-auto rounded-md text-left text-sm whitespace-nowrap w-full min-h-[300px]">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-gray-50 dark:bg-[#1A1A1A] border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400 uppercase text-xs font-semibold">
              <tr>
                <th className="px-6 py-4 w-12 text-center rounded-tl-md">
                  <input
                    type="checkbox"
                    className="rounded border-gray-300 bg-gray-50 dark:bg-[#111] text-[#474D22] focus:ring-[#474D22] cursor-pointer"
                    checked={isAllSelected}
                    ref={(input) => {
                      if (input) {
                        input.indeterminate = isIndeterminate;
                      }
                    }}
                    onChange={toggleSelectAll}
                  />
                </th>
                <th
                  className="px-6 py-4 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none"
                  onClick={() => handleSort("id")}
                >
                  {t("smartdocs_col_doc_id")} {getSortIcon("id")}
                </th>
                <th
                  className="px-6 py-4 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none min-w-[150px]"
                  onClick={() => handleSort("docType")}
                >
                  {t("smartdocs_col_type")} {getSortIcon("docType")}
                </th>
                <th
                  className="px-6 py-4 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none"
                  onClick={() => handleSort("vendorName")}
                >
                  {t("smartdocs_col_vendor")} {getSortIcon("vendorName")}
                </th>
                <th
                  className="px-6 py-4 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none"
                  onClick={() => handleSort("uploadDate")}
                >
                  {t("smartdocs_col_upload_date")} {getSortIcon("uploadDate")}
                </th>
                <th
                  className="px-6 py-4 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none w-24"
                  onClick={() => handleSort("pageCount")}
                >
                  {t("smartdocs_col_pages")} {getSortIcon("pageCount")}
                </th>
                {showConfidenceScore && (
                  <th
                    className="px-6 py-4 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none min-w-[150px]"
                    onClick={() => handleSort("aiConfidenceScore")}
                  >
                    {t("smartdocs_col_confidence")}{" "}
                    {getSortIcon("aiConfidenceScore")}
                  </th>
                )}
                <th
                  className="px-6 py-4 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none"
                  onClick={() => handleSort("status")}
                >
                  {t("smartdocs_col_status")} {getSortIcon("status")}
                </th>
                {showAssignment && (
                  <th
                    className="px-6 py-4 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none"
                    onClick={() => handleSort("assignedUser")}
                  >
                    {t("smartdocs_assigned_to")} {getSortIcon("assignedUser")}
                  </th>
                )}
                {showBatchColumn && (
                  <th
                    className="px-6 py-4 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none"
                    onClick={() => handleSort("batchName")}
                  >
                    {t("smartdocs_col_batch")} {getSortIcon("batchName")}
                  </th>
                )}
                <th className="px-6 py-4 text-right rounded-tr-md">
                  {t("smartdocs_actions")}
                </th>
              </tr>
              <tr className="bg-white dark:bg-[#111] border-t border-gray-200 dark:border-gray-800">
                <th
                  className="px-4 py-2 border-r border-gray-100 dark:border-gray-900 last:border-0"
                  onClick={(e) => e.stopPropagation()}
                ></th>
                <th
                  className="px-4 py-2 border-r border-gray-100 dark:border-gray-900 last:border-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="text"
                    placeholder={t("smartdocs_filter_id")}
                    className="w-full bg-gray-50 dark:bg-[#1A1A1A] border border-gray-200 dark:border-gray-800 rounded px-2 py-1.5 text-xs font-normal text-gray-700 dark:text-gray-300 focus:outline-none focus:border-[#474D22]"
                    value={columnFilters.id}
                    onChange={(e) =>
                      setColumnFilters((f) => ({ ...f, id: e.target.value }))
                    }
                  />
                </th>
                <th
                  className="px-4 py-2 border-r border-gray-100 dark:border-gray-900 last:border-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="text"
                    placeholder={t("smartdocs_filter_doc_type")}
                    className="w-full bg-gray-50 dark:bg-[#1A1A1A] border border-gray-200 dark:border-gray-800 rounded px-2 py-1.5 text-xs font-normal text-gray-700 dark:text-gray-300 focus:outline-none focus:border-[#474D22]"
                    value={columnFilters.docType}
                    onChange={(e) =>
                      setColumnFilters((f) => ({
                        ...f,
                        docType: e.target.value,
                      }))
                    }
                  />
                </th>
                <th
                  className="px-4 py-2 border-r border-gray-100 dark:border-gray-900 last:border-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="text"
                    placeholder={t("smartdocs_filter_vendor")}
                    className="w-full bg-gray-50 dark:bg-[#1A1A1A] border border-gray-200 dark:border-gray-800 rounded px-2 py-1.5 text-xs font-normal text-gray-700 dark:text-gray-300 focus:outline-none focus:border-[#474D22]"
                    value={columnFilters.vendorName}
                    onChange={(e) =>
                      setColumnFilters((f) => ({
                        ...f,
                        vendorName: e.target.value,
                      }))
                    }
                  />
                </th>
                <th
                  className="px-4 py-2 border-r border-gray-100 dark:border-gray-900 last:border-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <DateRangeFilter
                    onFilterChange={(val: string) => {
                      setColumnFilters((f) => ({
                        ...f,
                        uploadDate: val,
                      }));
                    }}
                    className="w-full bg-gray-50 dark:bg-[#1A1A1A] border border-gray-200 dark:border-gray-800 rounded px-2 py-1.5 text-xs font-normal text-gray-700 dark:text-gray-300"
                  />
                </th>
                <th
                  className="px-4 py-2 border-r border-gray-100 dark:border-gray-900 last:border-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="text"
                    placeholder={t("smartdocs_filter_pages")}
                    className="w-full bg-gray-50 dark:bg-[#1A1A1A] border border-gray-200 dark:border-gray-800 rounded px-2 py-1.5 text-xs font-normal text-gray-700 dark:text-gray-300 focus:outline-none focus:border-[#474D22]"
                    value={columnFilters.pageCount}
                    onChange={(e) =>
                      setColumnFilters((f) => ({
                        ...f,
                        pageCount: e.target.value,
                      }))
                    }
                  />
                </th>
                {showConfidenceScore && (
                  <th
                    className="px-4 py-2 border-r border-gray-100 dark:border-gray-900 last:border-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="text"
                      placeholder={t("smartdocs_filter_confidence")}
                      className="w-full bg-gray-50 dark:bg-[#1A1A1A] border border-gray-200 dark:border-gray-800 rounded px-2 py-1.5 text-xs font-normal text-gray-700 dark:text-gray-300 focus:outline-none focus:border-[#474D22]"
                      value={columnFilters.aiConfidenceScore}
                      onChange={(e) =>
                        setColumnFilters((f) => ({
                          ...f,
                          aiConfidenceScore: e.target.value,
                        }))
                      }
                    />
                  </th>
                )}
                <th
                  className="px-4 py-2 border-r border-gray-100 dark:border-gray-900 last:border-0"
                  onClick={(e) => e.stopPropagation()}
                ></th>
                {showAssignment && (
                  <th
                    className="px-4 py-2 border-r border-gray-100 dark:border-gray-900 last:border-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <StyledDropdown
                      value={columnFilters.assignedUser}
                      onChange={(val) =>
                        setColumnFilters((f) => ({
                          ...f,
                          assignedUser: val,
                        }))
                      }
                      options={[
                        {
                          value: "",
                          label: t("smartdocs_all_users") || "All Users",
                        },
                        ...users.map((u) => ({ value: u.id, label: u.name })),
                      ]}
                      placeholder={t("smartdocs_filter_user")}
                      buttonClassName="w-full bg-gray-50 dark:bg-[#1A1A1A] border border-gray-200 dark:border-gray-800 rounded px-2 py-1.5 text-xs font-normal text-gray-700 dark:text-gray-300 focus:outline-none focus:border-[#474D22]"
                      dropdownClassName="w-[200px]"
                    />
                  </th>
                )}
                {showBatchColumn && (
                  <th
                    className="px-4 py-2 border-r border-gray-100 dark:border-gray-900 last:border-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <StyledDropdown
                      value={columnFilters.batchName}
                      onChange={(val) =>
                        setColumnFilters((f) => ({
                          ...f,
                          batchName: val,
                        }))
                      }
                      options={[
                        {
                          value: "",
                          label: t("smartdocs_all_batches") || "All Batches",
                        },
                        ...batchOptions,
                      ]}
                      placeholder={t("smartdocs_filter_batch")}
                      buttonClassName="w-full bg-gray-50 dark:bg-[#1A1A1A] border border-gray-200 dark:border-gray-800 rounded px-2 py-1.5 text-xs font-normal text-gray-700 dark:text-gray-300 focus:outline-none focus:border-[#474D22]"
                      dropdownClassName="w-[200px]"
                    />
                  </th>
                )}
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {paginatedDocs.map((doc) => {
                const isEditable = checkIsRowEditable(doc);
                const isLocked = !isEditable;
                const isLockedByMe =
                  doc.lockedBy &&
                  currentUser &&
                  (doc.lockedBy.name === currentUser.name ||
                    doc.lockedBy.name === currentUser.id ||
                    doc.lockedBy.name === currentUser.sub ||
                    (currentUser.groups || []).includes(doc.lockedBy.name));
                const docIdDisplay = getDocumentDisplayId(doc);
                const isException =
                  String(doc.status).toUpperCase() === "EXCEPTION";

                return (
                  <tr
                    key={doc.id}
                    onClick={() =>
                      isEditable && onSelectDocument && onSelectDocument(doc)
                    }
                    className={`relative hover:z-50 ${isException ? "bg-red-950/20 border-l-2 border-red-500" : ""} ${isLocked ? "bg-gray-100/50 dark:bg-[#111]/50 cursor-not-allowed opacity-75" : "hover:bg-gray-50 dark:hover:bg-[#1A1A1A] cursor-pointer"} transition-colors group ${selectedDocIds.has(doc.id) ? "bg-indigo-50/50 dark:bg-indigo-900/10" : ""}`}
                  >
                    <td
                      className="px-6 py-4 text-center"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isEditable) {
                          toggleSelectDoc(e, doc.id);
                        }
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedDocIds.has(doc.id)}
                        disabled={!isEditable}
                        onChange={(e) => {
                          e.stopPropagation();
                          if (isEditable) {
                            toggleSelectDoc(e, doc.id);
                          }
                        }}
                        className="rounded border-gray-300 bg-gray-50 dark:bg-[#111] text-[#474D22] focus:ring-[#474D22] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="px-6 py-4 font-medium text-gray-900 dark:text-gray-100">
                      <div className="flex items-center gap-2">
                        {docIdDisplay}
                        {(!!doc.lockedBy || isLocked) && (
                          <Lock
                            size={14}
                            className={
                              isLockedByMe
                                ? "text-emerald-500"
                                : "text-gray-400"
                            }
                            title={
                              doc.lockedBy?.name
                                ? `Locked by ${doc.lockedBy.name}`
                                : "Locked (Restricted Access)"
                            }
                          />
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-700 dark:text-gray-300">
                      {getTranslatedDocType(doc.docType || "Invoice")}
                    </td>
                    <td className="px-6 py-4 text-gray-700 dark:text-gray-300 min-w-0 max-w-[220px]">
                      {doc.vendorName ? (
                        <PortalTooltip content={doc.vendorName}>
                          {/* Vendor name tooltip span with standard cursor (removed hover:cursor-help) */}
                          <span className="truncate block hover:underline decoration-dotted underline-offset-4 decoration-gray-400">
                            {doc.vendorName}
                          </span>
                        </PortalTooltip>
                      ) : (
                        <span className="truncate block">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-gray-500 dark:text-gray-400">
                      {doc.uploadDate
                        ? formatDateTime(doc.uploadDate, language)
                        : "-"}
                    </td>
                    <td className="px-6 py-4 text-gray-700 dark:text-gray-300">
                      {doc.pageCount}
                    </td>
                    {showConfidenceScore && (
                      <td className="px-6 py-4">
                        {getConfidenceBar(doc.aiConfidenceScore)}
                      </td>
                    )}
                    <td className="px-6 py-4">
                      {getStatusBadge(doc.status, doc.rawStatus)}
                    </td>
                    {showAssignment && (
                      <td
                        className="px-6 py-4"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {doc.lockedBy ? (
                          <UserGroupDropdown
                            onAssign={(val) =>
                              onAssignDocument && onAssignDocument(doc.id, val)
                            }
                            users={users}
                            groups={groups}
                            disabled={isLocked}
                            placeholder={
                              <div className="flex items-center gap-2">
                                <InitialsAvatar
                                  name={doc.lockedBy.name}
                                  avatarUrl={doc.lockedBy.avatar}
                                  className="w-5 h-5 rounded-full border border-gray-300 dark:border-gray-700"
                                />
                                <span className="text-sm text-gray-700 dark:text-gray-300 truncate max-w-[120px] flex items-center justify-between">
                                  {doc.lockedBy.name}
                                </span>
                              </div>
                            }
                            buttonClassName="w-[140px] bg-transparent border-0 px-2 py-1 hover:bg-gray-100 dark:hover:bg-[#222]"
                          />
                        ) : (
                          <UserGroupDropdown
                            onAssign={(val) =>
                              onAssignDocument && onAssignDocument(doc.id, val)
                            }
                            users={users}
                            groups={groups}
                            disabled={isLocked}
                            placeholder={
                              <span className="text-sm text-gray-400 dark:text-gray-500 italic flex items-center justify-between">
                                {t("smartdocs_unassigned")}
                              </span>
                            }
                            buttonClassName="w-[140px] bg-transparent border-0 px-2 py-1 hover:bg-gray-100 dark:hover:bg-[#222]"
                          />
                        )}
                      </td>
                    )}
                    {showBatchColumn && (
                      <td
                        className="px-6 py-4"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <StyledDropdown
                          value={
                            doc.batchId === "UNASSIGNED"
                              ? ""
                              : doc.batchId || ""
                          }
                          onChange={(val) =>
                            onInlineAssignBatch &&
                            onInlineAssignBatch(doc.id, val)
                          }
                          placeholder={
                            doc.batchId && doc.batchId !== "UNASSIGNED"
                              ? doc.batchName || doc.batchId
                              : t("smartdocs_bulk_assign_batch")
                          }
                          options={batchOptions}
                          disabled={isLocked}
                          buttonClassName={
                            !doc.batchId || doc.batchId === "UNASSIGNED"
                              ? "bg-transparent text-amber-500 text-xs font-medium px-2.5 py-1 rounded w-36 border border-amber-600/60 hover:bg-amber-500/10 flex items-center justify-between transition-colors"
                              : "bg-transparent text-gray-700 dark:text-gray-300 text-xs font-medium px-2.5 py-1 rounded w-36 border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center justify-between transition-colors"
                          }
                        />
                      </td>
                    )}
                    <td className="px-6 py-4 text-right">
                      {isLocked && doc.lockedBy ? (
                        <div className="flex justify-end pr-2">
                          <InitialsAvatar
                            name={doc.lockedBy.name}
                            avatarUrl={doc.lockedBy.avatar}
                            className="w-6 h-6 rounded-full border border-gray-300 dark:border-gray-700"
                          />
                        </div>
                      ) : (
                        <DocumentActionMenu
                          doc={doc}
                          isOpen={openActionMenuId === doc.id}
                          onToggle={() =>
                            setOpenActionMenuId(
                              openActionMenuId === doc.id ? null : doc.id,
                            )
                          }
                          onClose={() => setOpenActionMenuId(null)}
                          onReviewDocument={onReviewDocument}
                          onSelectDocument={onSelectDocument}
                          onAskAI={(docId) => setAskAIModalDocId(docId)}
                          onDeleteDocument={onDeleteDocument}
                          onArchiveDocument={onArchiveDocument}
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
              {sortedDocs.length === 0 && (
                <tr>
                  <td colSpan={11} className="p-0 text-center">
                    {/* Standardized empty state component with localized title and description matching WC Library table pattern */}
                    <EmptyTableState
                      title={t("smartdocs_no_documents_found")}
                      description={t("smartdocs_no_documents_desc")}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#1A1A1A] text-xs text-gray-500 dark:text-gray-400 flex flex-col sm:flex-row justify-between items-center gap-3">
          <span>
            {t("smartdocs_showing_pagination", {
              start: totalRecords > 0 ? (currentPage - 1) * pageSize + 1 : 0,
              end: Math.min(currentPage * pageSize, totalRecords),
              total: totalRecords,
            })}
          </span>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        </div>
      </div>

      {/* Confirm Batch Target Modal */}
      {confirmBatchTarget &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-[#111] border border-gray-200 dark:border-gray-800 rounded-lg p-6 max-w-sm w-full mx-4 shadow-xl">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                {t("smartdocs_confirm_batch_assign")}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                {t("smartdocs_confirm_batch_assign_desc", {
                  count: selectedDocIds.size,
                  target: confirmBatchTarget,
                })}
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setConfirmBatchTarget(null)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
                >
                  {t("smartdocs_cancel")}
                </button>
                <button
                  onClick={confirmBulkAssign}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#474D22] hover:bg-[#383C1D] rounded transition-colors"
                >
                  {t("smartdocs_confirm_assignment")}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Confirm User Target Modal */}
      {confirmUserTarget &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-[#111] border border-gray-200 dark:border-gray-800 rounded-lg p-6 max-w-sm w-full mx-4 shadow-xl">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                {t("smartdocs_confirm_user_assign")}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                {t("smartdocs_confirm_user_assign_desc", {
                  count: selectedDocIds.size,
                  target: confirmUserTarget.name,
                })}
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setConfirmUserTarget(null)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
                >
                  {t("smartdocs_cancel")}
                </button>
                <button
                  onClick={confirmBulkAssignUser}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#474D22] hover:bg-[#383C1D] rounded transition-colors"
                >
                  {t("smartdocs_confirm_assignment")}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Ask AI Modal */}
      {askAIModalDocId &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white dark:bg-[#1A1A1A] w-full max-w-md rounded-lg shadow-xl overflow-hidden border border-gray-200 dark:border-gray-800 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-800">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Sparkles
                    size={18}
                    className="text-[#474D22] dark:text-[#C5CE68]"
                  />
                  {t("smartdocs_ai_modal_title")}
                </h3>
                <button
                  onClick={() => {
                    setAskAIModalDocId(null);
                    setAskAIPrompt("");
                  }}
                  className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300 transition-colors"
                >
                  <XCircle size={20} />
                </button>
              </div>
              <div className="p-4">
                <textarea
                  value={askAIPrompt}
                  onChange={(e) => setAskAIPrompt(e.target.value)}
                  placeholder={t("smartdocs_ai_modal_ph")}
                  className="w-full h-24 px-3 py-2 text-sm bg-gray-50 dark:bg-[#111] border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-[#474D22] focus:border-transparent resize-none text-gray-900 dark:text-gray-100 placeholder-gray-400"
                />
              </div>
              <div className="px-4 py-3 bg-gray-50 dark:bg-[#111] border-t border-gray-200 dark:border-gray-800 flex justify-end gap-2">
                <button
                  onClick={() => {
                    setAskAIModalDocId(null);
                    setAskAIPrompt("");
                  }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-[#1A1A1A] border border-gray-300 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-[#262626] transition-colors"
                >
                  {t("smartdocs_cancel")}
                </button>
                <button
                  onClick={() => {
                    if (onAskAI && askAIModalDocId) {
                      onAskAI(askAIModalDocId, askAIPrompt);
                    }
                    setAskAIModalDocId(null);
                    setAskAIPrompt("");
                  }}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#474D22] border border-transparent rounded-md hover:bg-[#3A3F1A] transition-colors flex items-center gap-2"
                >
                  <Sparkles size={16} />
                  {t("smartdocs_ai_send")}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};

const DocumentActionMenu: React.FC<{
  doc: OCRDocument;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onReviewDocument?: (docId: string) => void;
  onSelectDocument?: (doc: OCRDocument) => void;
  onAskAI: (docId: string) => void;
  onDeleteDocument?: (docId: string) => void;
  onArchiveDocument?: (docId: string) => void;
}> = ({
  doc,
  isOpen,
  onToggle,
  onClose,
  onReviewDocument,
  onSelectDocument,
  onAskAI,
  onDeleteDocument,
  onArchiveDocument,
}) => {
  const { t } = useTranslation();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const menuWidth = 192;
    const menuHeight = 180;

    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    let top: number;
    if (spaceBelow < menuHeight + 8 && spaceAbove > spaceBelow) {
      top = Math.max(8, rect.top - menuHeight - 4);
    } else {
      top = rect.bottom + 4;
    }

    let left = rect.right - menuWidth;
    if (left + menuWidth > window.innerWidth - 8) {
      left = window.innerWidth - menuWidth - 8;
    }
    if (left < 8) {
      left = 8;
    }

    setDropdownStyle({
      position: "fixed",
      top: `${top}px`,
      left: `${left}px`,
      width: `${menuWidth}px`,
      zIndex: 9999,
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleScrollOrResize = () => updatePosition();
    const handleClickOutside = (e: MouseEvent) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };

    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, updatePosition, onClose]);

  return (
    <div
      className="relative inline-block text-left"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        ref={triggerRef}
        className="p-1 rounded-sm text-gray-400 hover:bg-gray-200 dark:hover:bg-[#222] group-hover:text-[#474D22] dark:group-hover:text-white transition-colors border-0 bg-transparent cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
      >
        <MoreVertical size={18} />
      </button>
      {isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            style={dropdownStyle}
            className="fixed bg-white dark:bg-[#1A1A1A] rounded-md shadow-xl z-[9999] py-1 border border-gray-200 dark:border-gray-800 text-left animate-in fade-in slide-in-from-top-2 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400">
              {t("smartdocs_actions")}
            </div>
            <button
              className="w-full flex items-center gap-2 text-left px-4 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#262626] transition-colors border-0 bg-transparent cursor-pointer"
              onClick={() => {
                onClose();
                if (onReviewDocument) onReviewDocument(doc.id);
                else if (onSelectDocument) onSelectDocument(doc);
              }}
            >
              <Eye size={14} /> {t("smartdocs_action_review")}
            </button>
            <button
              className="w-full flex items-center gap-2 text-left px-4 py-1.5 text-sm font-medium text-[#474D22] dark:text-[#C5CE68] hover:bg-gray-100 dark:hover:bg-[#262626] transition-colors border-0 bg-transparent cursor-pointer"
              onClick={() => {
                onClose();
                onAskAI(doc.id);
              }}
            >
              <Sparkles size={14} /> {t("smartdocs_action_ask_ai")}
            </button>
            <button
              className="w-full flex items-center gap-2 text-left px-4 py-1.5 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-[#262626] transition-colors border-0 bg-transparent cursor-pointer"
              onClick={() => {
                onClose();
                if (onDeleteDocument) onDeleteDocument(doc.id);
              }}
            >
              <Trash2 size={14} /> {t("smartdocs_action_delete")}
            </button>
            <button
              className="w-full flex items-center gap-2 text-left px-4 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#262626] transition-colors border-0 bg-transparent cursor-pointer"
              onClick={() => {
                onClose();
                if (onArchiveDocument) onArchiveDocument(doc.id);
              }}
            >
              <Archive size={14} /> {t("smartdocs_action_archive")}
            </button>
          </div>,
          document.body,
        )}
    </div>
  );
};
