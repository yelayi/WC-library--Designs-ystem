import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  MoreVertical,
  Eye,
  Settings2,
  Trash2,
  FileText,
  ChevronDown,
  Sparkles,
  Archive,
} from "lucide-react";
import { EmptyTableState } from "../EmptyTableState";
import { useTranslation } from "../../language/LanguageContext";
import InitialsAvatar from "../InitialsAvatar";
import { Pagination, StyledDropdown } from "./DocumentTable";
import { Batch } from "./types";

export interface BatchColumnFilters {
  name: string;
  documentType: string;
  priority: string;
  status: string;
  /** Holds the user/group ID when external (server-side) pagination is active — sent as assigned_to to the API */
  assignedTo: string;
}

export type BatchSortField =
  "name" | "status" | "document_type" | "created_at" | "updated_at";
export type BatchSortOrder = "asc" | "desc";

export interface BatchSortState {
  sortBy: BatchSortField;
  sortOrder: BatchSortOrder;
}

export interface BatchTableProps {
  batches: Batch[];
  currentUser?: any;
  isLoading?: boolean;
  error?: string | null;
  onSelectBatch?: (batchId: string) => void;
  onAssignBatch?: (
    batchId: string,
    assignedToVal: string,
    oldName?: string,
    newName?: string,
  ) => void;
  onDeleteBatch?: (batchId: string) => void;
  onEditBatch?: (batchId: string) => void;
  onChangePriority?: (batchId: string) => void;
  onRetry?: () => void;
  users?: { id: string; name: string; avatar?: string }[];
  groups?: { id: string; name: string }[];
  AssignmentDropdown?: React.ComponentType<any>;
  addBatch: () => void;
  currentPage?: number;
  totalPages?: number;
  totalRecords?: number;
  onPageChange?: (page: number) => void;
  serverSideFiltering?: boolean;
  // onFilterChange?: (filters: Record<string, string>) => void;
  /** Called whenever a column filter changes; use this for server-side filtering when external pagination is active */
  onFilterChange?: (filters: BatchColumnFilters) => void;
  /** Called when the user clicks a sortable column header; use this for server-side sorting when external pagination is active */
  onSortChange?: (sort: BatchSortState) => void;
  onReviewBatch?: (batchId: string) => void;
  onAskAIBatch?: (batchId: string) => void;
  onArchiveBatch?: (batchId: string) => void;
}

export const BatchTable: React.FC<BatchTableProps> = ({
  batches = [],
  currentUser,
  isLoading = false,
  error = null,
  onSelectBatch,
  onAssignBatch,
  onDeleteBatch,
  onEditBatch,
  onChangePriority,
  onRetry,
  users = [],
  groups = [],
  AssignmentDropdown,
  addBatch,
  currentPage: externalCurrentPage,
  totalPages: externalTotalPages,
  totalRecords: externalTotalRecords,
  onPageChange,
  serverSideFiltering = false,
  onFilterChange,
  onSortChange,
  onReviewBatch,
  onAskAIBatch,
  onArchiveBatch,
}) => {
  const { t } = useTranslation();
  const [openActionMenuId, setOpenActionMenuId] = useState<string | null>(null);
  const [columnFilters, setColumnFilters] = useState<BatchColumnFilters>({
    name: "",
    documentType: "",
    priority: "",
    status: "",
    assignedTo: "",
  });

  const [sortState, setSortState] = useState<BatchSortState>({
    sortBy: "created_at",
    sortOrder: "desc",
  });

  const handleSort = useCallback(
    (field: BatchSortField) => {
      setSortState((prev) => {
        const nextOrder: BatchSortOrder =
          prev.sortBy === field && prev.sortOrder === "asc" ? "desc" : "asc";
        const nextSort: BatchSortState = {
          sortBy: field,
          sortOrder: nextOrder,
        };
        onSortChange?.(nextSort);
        return nextSort;
      });
    },
    [onSortChange],
  );

  /** Update a single filter key and notify the parent (for server-side filtering). */
  const updateFilter = useCallback(
    <K extends keyof BatchColumnFilters>(
      key: K,
      value: BatchColumnFilters[K],
    ) => {
      setColumnFilters((prev) => {
        const next = { ...prev, [key]: value };
        onFilterChange?.(next);
        return next;
      });
    },
    [onFilterChange],
  );

  useEffect(() => {
    if (serverSideFiltering && onFilterChange) {
      const timeoutId = setTimeout(() => {
        onFilterChange(columnFilters);
      }, 500);
      return () => clearTimeout(timeoutId);
    }
  }, [columnFilters, serverSideFiltering, onFilterChange]);

  const getBatchAssignedUser = (batch: Batch) => {
    return batch.assignedTo || null;
  };

  // const getPriorityBadgeClass = (priority: string) => {
  //   switch (priority) {
  //     case "High":
  //       return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
  //     case "Medium":
  //       return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
  //     case "Low":
  //       return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
  //     default:
  //       return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400";
  //   }
  // };

  // const getStatusBadgeClass = (status: string) => {
  //   switch (status) {
  //     case "Completed":
  //       return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400";
  //     case "In Progress":
  //       return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
  //     case "Pending":
  //       return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
  //     default:
  //       return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400";
  //   }
  // };

  // /**
  //  * Resolves localized priority label for batch (e.g. High -> Hoch, Medium -> Mittel, Low -> Niedrig, Urgent -> Dringend).
  //  */
  // const getTranslatedPriority = (priority: string | undefined): string => {
  //   const raw = priority || "Medium";
  //   const norm = raw.toLowerCase();
  //   const key = `smartdocs_priority_${norm}`;
  //   const translated = t(key);
  //   if (translated && translated !== key) return translated;
  //   const fallback = t(norm);
  //   if (fallback && fallback !== norm) return fallback;
  //   return raw;
  // };

  // /**
  //  * Resolves localized status label for batch (e.g. Completed -> Abgeschlossen, In Progress -> In Bearbeitung, Pending -> Ausstehend).
  //  */
  // const getStatusLabel = (status: string | undefined): string => {
  //   if (!status) return "";
  //   const norm = status.toLowerCase().replace(/[\s-]+/g, "_");
  //   const key = `smartdocs_status_${norm}`;
  //   const translated = t(key);
  //   if (translated && translated !== key) return translated;
  //   const fallback = t(norm);
  //   if (fallback && fallback !== norm) return fallback;
  //   return status;
  // };

  /**
   * Translates document type values from API (e.g. ORDER, INVOICE, ORDER RESPONSE) using smartdocs_ prefix key resolution.
   */
  const translateApiValue = (val: string | null | undefined): string => {
    if (!val) return "";
    const key = `smartdocs_${String(val)
      .toLowerCase()
      .trim()
      .replace(/[\s-]+/g, "_")}`;
    const translated = t(key);
    return translated !== key ? translated : String(val);
  };

  const [internalCurrentPage, setInternalCurrentPage] = useState<number>(1);
  const pageSize = 10;

  const isExternalPagination =
    typeof externalCurrentPage !== "undefined" &&
    typeof externalTotalPages !== "undefined";

  /**
   * Client-side filtered list — only applied when NOT using external (server-side) pagination.
   * When external pagination is active, the server already applied the filters, so we use `batches` directly.
   */
  const filteredBatches = isExternalPagination
    ? batches
    : serverSideFiltering
      ? batches
      : batches.filter((batch) => {
          const assignedUser = getBatchAssignedUser(batch);
          const assignedName = assignedUser ? assignedUser.name : "";
          const isUnassigned = !assignedUser || !assignedName;

          let matchesUser = true;
          if (columnFilters.assignedTo) {
            if (columnFilters.assignedTo === "UNASSIGNED") {
              matchesUser = isUnassigned;
            } else {
              matchesUser =
                String(assignedName || "")
                  .toLowerCase()
                  .includes(columnFilters.assignedTo.toLowerCase()) ||
                String(assignedUser?.id || "").toLowerCase() ===
                  columnFilters.assignedTo.toLowerCase();
            }
          }

          return (
            (String(batch.name || "")
              .toLowerCase()
              .includes(columnFilters.name.toLowerCase()) ||
              String(batch.id || "")
                .toLowerCase()
                .includes(columnFilters.name.toLowerCase())) &&
            (String(batch.documentType || "")
              .toLowerCase()
              .includes(columnFilters.documentType.toLowerCase()) ||
              String(translateApiValue(batch.documentType))
                .toLowerCase()
                .includes(columnFilters.documentType.toLowerCase())) &&
            String(batch.priority || "")
              .toLowerCase()
              .includes(columnFilters.priority.toLowerCase()) &&
            String(batch.status || "")
              .toLowerCase()
              .includes(columnFilters.status.toLowerCase()) &&
            matchesUser
          );
        });

  const currentPage = isExternalPagination
    ? externalCurrentPage!
    : internalCurrentPage;
  const totalPages = isExternalPagination
    ? externalTotalPages!
    : Math.ceil(filteredBatches.length / pageSize);
  const totalRecords =
    isExternalPagination && typeof externalTotalRecords !== "undefined"
      ? externalTotalRecords
      : filteredBatches.length;

  const handlePageChange = (page: number) => {
    if (onPageChange) {
      onPageChange(page);
    }
    if (!isExternalPagination) {
      setInternalCurrentPage(page);
    }
  };

  useEffect(() => {
    if (!isExternalPagination) {
      setInternalCurrentPage(1);
    }
  }, [columnFilters, isExternalPagination, filteredBatches.length]);

  const paginatedBatches = isExternalPagination
    ? filteredBatches
    : filteredBatches.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
      );

  return (
    <div className="overflow-x-auto rounded-md text-left text-sm whitespace-nowrap w-full min-h-[300px] flex flex-col">
      <div className="flex-1">
        <table className="w-full text-left text-sm whitespace-nowrap border-collapse">
          <thead className="bg-gray-50 dark:bg-[#1A1A1A] border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400 uppercase text-xs font-semibold">
            <tr>
              <th
                className="px-6 py-4 font-semibold rounded-tl-md cursor-pointer select-none hover:text-gray-700 dark:hover:text-gray-200"
                onClick={() => handleSort("name")}
              >
                <div className="flex items-center gap-1">
                  {t("smartdocs_batch_name")}
                  {sortState.sortBy === "name" && (
                    <span>{sortState.sortOrder === "asc" ? "↑" : "↓"}</span>
                  )}
                </div>
              </th>
              <th
                className="px-6 py-4 font-semibold cursor-pointer select-none hover:text-gray-700 dark:hover:text-gray-200"
                onClick={() => handleSort("document_type")}
              >
                <div className="flex items-center gap-1">
                  {t("smartdocs_document_type")}
                  {sortState.sortBy === "document_type" && (
                    <span>{sortState.sortOrder === "asc" ? "↑" : "↓"}</span>
                  )}
                </div>
              </th>
              <th className="px-6 py-4 font-semibold">
                {t("smartdocs_documents")}
              </th>
              <th className="px-6 py-4 font-semibold">
                {t("smartdocs_assigned_to")}
              </th>
              <th className="px-6 py-4 font-semibold text-right rounded-tr-md">
                {t("smartdocs_actions")}
              </th>
            </tr>
            <tr className="bg-white dark:bg-[#111] border-t border-gray-200 dark:border-gray-800">
              <th
                className="px-4 py-2 border-r border-gray-100 dark:border-gray-900 last:border-0"
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="text"
                  placeholder={t("smartdocs_filter_name")}
                  className="w-full bg-gray-50 dark:bg-[#1A1A1A] border border-gray-200 dark:border-gray-800 rounded px-2 py-1.5 text-xs font-normal text-gray-700 dark:text-gray-300 focus:outline-none focus:border-[#474D22]"
                  value={columnFilters.name}
                  onChange={(e) => updateFilter("name", e.target.value)}
                />
              </th>
              <th
                className="px-4 py-2 border-r border-gray-100 dark:border-gray-900 last:border-0"
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="text"
                  placeholder={t("smartdocs_filter_type")}
                  className="w-full bg-gray-50 dark:bg-[#1A1A1A] border border-gray-200 dark:border-gray-800 rounded px-2 py-1.5 text-xs font-normal text-gray-700 dark:text-gray-300 focus:outline-none focus:border-[#474D22]"
                  value={columnFilters.documentType}
                  onChange={(e) => updateFilter("documentType", e.target.value)}
                />
              </th>
              <th className="px-4 py-2 border-r border-gray-100 dark:border-gray-900 last:border-0"></th>
              <th
                className="px-4 py-2 border-r border-gray-100 dark:border-gray-900 last:border-0"
                onClick={(e) => e.stopPropagation()}
              >
                <StyledDropdown
                  value={columnFilters.assignedTo}
                  onChange={(val) => updateFilter("assignedTo", val)}
                  options={[
                    {
                      value: "",
                      label: t("smartdocs_all_users") || "All Users",
                    },
                    {
                      value: "UNASSIGNED",
                      label: t("smartdocs_unassigned") || "Unassigned",
                    },
                    ...users.map((u) => ({
                      // Use u.id so the parent receives the user ID as assignee_id for the API
                      value: u.id,
                      label: u.name,
                    })),
                  ]}
                  placeholder={t("smartdocs_assigned_ph") || "Assigned..."}
                  buttonClassName="w-full bg-gray-50 dark:bg-[#1A1A1A] border border-gray-200 dark:border-gray-800 rounded px-2 py-1.5 text-xs font-normal text-gray-700 dark:text-gray-300"
                />
              </th>
              <th className="px-4 py-2 border-r border-gray-100 dark:border-gray-900 last:border-0"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-800 bg-white dark:bg-[#111]">
            {isLoading ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-12 text-center text-gray-500"
                >
                  <div className="flex flex-col items-center justify-center space-y-3">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 dark:border-indigo-400"></div>
                    <span>{t("smartdocs_loading_batches")}</span>
                  </div>
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-red-500">
                  <div className="flex flex-col items-center justify-center space-y-3">
                    <div className="bg-red-50 dark:bg-red-900/30 p-3 rounded-full">
                      <Trash2 className="w-6 h-6 text-red-500" />
                    </div>
                    <span>{error}</span>
                    {onRetry && (
                      <button
                        onClick={onRetry}
                        className="mt-2 text-indigo-600 hover:text-indigo-700 font-medium text-sm border-0 bg-transparent cursor-pointer"
                      >
                        {t("smartdocs_retry")}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : filteredBatches.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-0 py-0 text-center">
                  <EmptyTableState
                    title={t("smartdocs_no_batches_found")}
                    description={
                      columnFilters.name ||
                      columnFilters.documentType ||
                      columnFilters.assignedTo
                        ? t("smartdocs_no_batches_match_filters")
                        : t("smartdocs_no_batches_yet_desc")
                    }
                    actionLabel={t("smartdocs_add_batch")}
                    onAction={() => addBatch()}
                  />
                </td>
              </tr>
            ) : (
              (() => {
                return paginatedBatches.map((batch) => {
                  const assignedUser = getBatchAssignedUser(batch);
                  const isLockedByMe =
                    batch.assignedTo &&
                    currentUser &&
                    (assignedUser?.name === currentUser.name ||
                      assignedUser?.id === currentUser.id ||
                      (currentUser.groups || []).includes(
                        assignedUser?.name || "",
                      ));
                  const isAdmin =
                    currentUser?.role?.toLowerCase().includes("admin") ||
                    (currentUser?.groups || []).some((g: string) =>
                      g.toLowerCase().includes("admin"),
                    );
                  const canEdit = !batch.assignedTo || isLockedByMe || isAdmin;

                  return (
                    <tr
                      key={batch.id}
                      onClick={() => onSelectBatch && onSelectBatch(batch.id)}
                      className="hover:bg-indigo-50/30 dark:hover:bg-[#1A1A1A] transition-colors group cursor-pointer"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="text-gray-400 dark:text-gray-500">
                            <FileText size={18} />
                          </div>
                          <div>
                            <div className="font-bold text-gray-900 dark:text-gray-100">
                              {batch.name}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {batch.documentType ? (
                          <span className="font-bold text-gray-900 dark:text-gray-100">
                            {/* Localized document type (e.g. ORDER, INVOICE, ORDER RESPONSE) from API with smartdocs_ prefix lookup */}
                            {translateApiValue(batch.documentType)}
                          </span>
                        ) : (
                          <span className="text-gray-400 dark:text-gray-500 italic text-sm">
                            {t("smartdocs_mixed_types")}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300">
                          <span className="font-bold text-gray-900 dark:text-gray-100">
                            {batch.documentCount}
                          </span>
                          <span className="text-gray-500 text-xs">
                            {t("smartdocs_docs") || "docs"}{" "}
                            {batch.pageCount &&
                              `(${batch.pageCount} ${t("smartdocs_pages")})`}
                          </span>
                        </div>
                      </td>

                      <td
                        className="px-6 py-4"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {onAssignBatch && canEdit ? (
                          <BatchAssigneeDropdown
                            batch={batch}
                            assignedUser={assignedUser}
                            onAssign={(id, oldName, newName) =>
                              onAssignBatch(batch.id, id, oldName, newName)
                            }
                            users={users}
                            groups={groups}
                            AssignmentDropdown={AssignmentDropdown}
                          />
                        ) : assignedUser ? (
                          <div className="flex items-center gap-2">
                            <InitialsAvatar
                              name={assignedUser.name}
                              avatarUrl={assignedUser.avatar}
                              className="w-5 h-5 rounded-full border border-gray-300 dark:border-gray-700"
                            />
                            <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {assignedUser.name}
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-400 dark:text-gray-600 italic">
                            {t("smartdocs_unassigned")}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <BatchActionMenu
                          batch={batch}
                          canEdit={canEdit}
                          isOpen={openActionMenuId === batch.id}
                          onToggle={() =>
                            setOpenActionMenuId(
                              openActionMenuId === batch.id ? null : batch.id,
                            )
                          }
                          onClose={() => setOpenActionMenuId(null)}
                          onReviewBatch={onReviewBatch || onSelectBatch}
                          onAskAIBatch={onAskAIBatch}
                          onChangePriority={onChangePriority}
                          onEditBatch={onEditBatch}
                          onDeleteBatch={onDeleteBatch}
                          onArchiveBatch={onArchiveBatch}
                        />
                      </td>
                    </tr>
                  );
                });
              })()
            )}
          </tbody>
        </table>
      </div>
      {totalRecords > 0 && (
        <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#1A1A1A] text-xs text-gray-500 dark:text-gray-400 flex flex-col sm:flex-row justify-between items-center gap-3 mt-auto">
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
      )}
    </div>
  );
};

const BatchActionMenu: React.FC<{
  batch: Batch;
  canEdit: boolean;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onReviewBatch?: (batchId: string) => void;
  onAskAIBatch?: (batchId: string) => void;
  onArchiveBatch?: (batchId: string) => void;
  onChangePriority?: (batchId: string) => void;
  onEditBatch?: (batchId: string) => void;
  onDeleteBatch?: (batchId: string) => void;
}> = ({
  batch,
  canEdit,
  isOpen,
  onToggle,
  onClose,
  onReviewBatch,
  onAskAIBatch,
  onArchiveBatch,
  // onChangePriority,
  onEditBatch,
  onDeleteBatch,
}) => {
  const { t } = useTranslation();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const menuWidth = 192;
    const menuHeight = 160;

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
      role="none"
      onClick={(e) => {
        if (!canEdit) return;
        e.stopPropagation();
      }}
    >
      <button
        ref={triggerRef}
        disabled={!canEdit}
        className={`p-1 rounded-sm transition-colors border-0 ${canEdit ? "text-gray-400 hover:bg-gray-200 dark:hover:bg-[#222] group-hover:text-[#474D22] dark:group-hover:text-white bg-transparent cursor-pointer" : "text-gray-300 dark:text-gray-700 cursor-not-allowed bg-transparent"}`}
        onClick={(e) => {
          e.stopPropagation();
          if (canEdit) onToggle();
        }}
      >
        <MoreVertical size={16} />
      </button>
      {isOpen &&
        canEdit &&
        createPortal(
          <div
            ref={dropdownRef}
            role="none"
            style={dropdownStyle}
            className="fixed bg-white dark:bg-[#1A1A1A] rounded-md shadow-xl z-[9999] py-1 border border-gray-200 dark:border-gray-800 text-left animate-in fade-in slide-in-from-top-2 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400">
              {t("smartdocs_actions")}
            </div>
            {onReviewBatch && (
              <button
                onClick={() => {
                  onReviewBatch(batch.id);
                  onClose();
                }}
                className="w-full flex items-center gap-2 text-left px-4 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#262626] transition-colors cursor-pointer border-0 bg-transparent"
              >
                <Eye size={14} /> Review Batch
              </button>
            )}
            {onAskAIBatch && (
              <button
                onClick={() => {
                  onAskAIBatch(batch.id);
                  onClose();
                }}
                className="w-full flex items-center gap-2 text-left px-4 py-1.5 text-sm font-medium text-[#474D22] dark:text-[#C5CE68] hover:bg-gray-100 dark:hover:bg-[#262626] transition-colors cursor-pointer border-0 bg-transparent"
              >
                <Sparkles size={14} /> Ask AI...
              </button>
            )}
            {onEditBatch && (
              <button
                onClick={() => {
                  onEditBatch(batch.id);
                  onClose();
                }}
                className="w-full flex items-center gap-2 text-left px-4 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#262626] transition-colors cursor-pointer border-0 bg-transparent"
              >
                <Settings2 size={14} />{" "}
                {t("smartdocs_edit_batch") || "Edit Batch"}
              </button>
            )}
            {onDeleteBatch && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteBatch(batch.id);
                  onClose();
                }}
                className="w-full flex items-center gap-2 text-left px-4 py-1.5 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-[#262626] transition-colors cursor-pointer border-0 bg-transparent"
              >
                <Trash2 size={14} />{" "}
                {t("smartdocs_delete_batch") || "Delete Batch"}
              </button>
            )}
            {onArchiveBatch && (
              <button
                onClick={() => {
                  onArchiveBatch(batch.id);
                  onClose();
                }}
                className="w-full flex items-center gap-2 text-left px-4 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#262626] transition-colors cursor-pointer border-0 bg-transparent"
              >
                <Archive size={14} /> Archive Batch
              </button>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
};

const BatchAssigneeDropdown: React.FC<{
  batch: Batch;
  assignedUser: { id: string; name: string; avatar?: string } | null;
  onAssign: (id: string, oldName?: string, newName?: string) => void;
  users: { id: string; name: string; avatar?: string }[];
  groups?: { id: string; name: string }[];
  AssignmentDropdown?: React.ComponentType<any>;
}> = ({  assignedUser, onAssign, users, groups, AssignmentDropdown }) => {
  const { t } = useTranslation();
  const DropdownComponent = AssignmentDropdown || UserGroupDropdown;

  const handleAssignSelect = (val: string) => {
    let oldName = assignedUser?.name || "Unassigned";

    // Resolve oldName from users/groups list if assignedUser holds a raw ID or sub
    const foundOldUser = users?.find(
      (u) =>
        u.id === oldName ||
        (u as any).entityuser_identity_id === oldName ||
        (u as any).sub === oldName,
    );
    if (foundOldUser) {
      oldName = foundOldUser.name;
    } else if (groups) {
      const foundOldGroup = groups.find(
        (g) => String(g.id) === oldName || g.name === oldName,
      );
      if (foundOldGroup) {
        oldName = foundOldGroup.name;
      }
    }

    let newName: string;
    if (val.startsWith("GROUP-")) {
      const gId = val.replace("GROUP-", "");
      const grp = groups?.find((g) => String(g.id) === gId);
      newName = grp?.name || gId + " Team";
    } else {
      const usr = users.find(
        (u) =>
          u.id === val ||
          (u as any).entityuser_identity_id === val ||
          (u as any).sub === val,
      );
      newName = usr?.name || "User";
    }
    onAssign(val, oldName, newName);
  };

  if (assignedUser) {
    return (
      <DropdownComponent
        onAssign={handleAssignSelect}
        users={users}
        placeholder={
          <div className="flex items-center gap-2">
            <InitialsAvatar
              name={assignedUser.name}
              avatarUrl={assignedUser.avatar}
              className="w-5 h-5 rounded-full border border-gray-300 dark:border-gray-700"
            />
            <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate max-w-[120px]">
              {assignedUser.name}
            </span>
          </div>
        }
        buttonClassName="w-[180px] bg-transparent border-0 px-2 py-1 hover:bg-gray-100 dark:hover:bg-[#222] cursor-pointer"
      />
    );
  }

  return (
    <DropdownComponent
      onAssign={handleAssignSelect}
      users={users}
      groups={groups}
      placeholder={
        <span className="text-sm text-gray-400 dark:text-gray-600 italic">
          {t("smartdocs_unassigned")}
        </span>
      }
      buttonClassName="w-[180px] bg-transparent border-0 px-2 py-1 hover:bg-gray-100 dark:hover:bg-[#222] cursor-pointer"
    />
  );
};

const UserGroupDropdown: React.FC<{
  onAssign: (id: string) => void;
  placeholder?: React.ReactNode;
  buttonClassName?: string;
  disabled?: boolean;
  users?: { id: string; name: string; avatar?: string }[];
}> = ({ onAssign, placeholder, buttonClassName, disabled, users = [] }) => {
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
    if (!isOpen) return;
    updatePosition();

    const handleScrollOrResize = () => updatePosition();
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

    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
      document.removeEventListener("mousedown", handleClickOutside);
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
        <span className="text-gray-500 dark:text-gray-400 truncate pr-2 flex items-center">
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
                {[
                  { id: "GROUP-Accounting", name: "Accounting Team" },
                  { id: "GROUP-HR", name: "HR Team" },
                  { id: "GROUP-Reviewers", name: "Reviewers Team" },
                  { id: "GROUP-Managers", name: "Managers Team" },
                ].map((group) => (
                  <button
                    key={group.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAssign(group.id, assignedUser?.name, group.name);
                      setIsOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors cursor-pointer border-0 bg-transparent"
                  >
                    {group.name}
                  </button>
                ))}
              </div>
              <div className="px-3 py-2 text-xs font-bold text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-[#111] border-y border-gray-100 dark:border-gray-800 uppercase tracking-wider">
                {t("smartdocs_users")}
              </div>
              <div className="py-1">
                {users.map((user) => (
                  <button
                    key={user.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAssign(user.id, assignedUser?.name, user.name);
                      setIsOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors cursor-pointer border-0 bg-transparent"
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
