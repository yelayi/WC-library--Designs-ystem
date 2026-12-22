import React, { useState } from "react";
import { HistoryRecord } from "./types";
import {
  Clock,
  User,
  CheckCircle2,
  XCircle,
  Edit3,
} from "lucide-react";
import { useTranslation } from "../../language/LanguageContext";
import { formatDateTime } from "../../utils/dateUtils";
import { Pagination } from "./DocumentTable";

export interface HistoryTableProps {
  historyRecords: HistoryRecord[];
  isLoading?: boolean;
  onSelectRecord?: (record: HistoryRecord) => void;
  currentPage?: number;
  totalPages?: number;
  totalRecords?: number;
  onPageChange?: (page: number) => void;
}

export const HistoryTable: React.FC<HistoryTableProps> = ({
  historyRecords = [],
  isLoading = false,
  onSelectRecord,
  currentPage: externalCurrentPage,
  totalPages: externalTotalPages,
  totalRecords: externalTotalRecords,
  onPageChange: onExternalPageChange,
}) => {
  const { t, language } = useTranslation();
  const [searchTerm, setSearchTerm] = useState("");
  const [actionFilter, setActionFilter] = useState("");

  const filteredRecords = historyRecords.filter((rec) => {
    const term = searchTerm.toLowerCase();
    const docMatch =
      rec.documentNumber.toLowerCase().includes(term) ||
      rec.documentId.toLowerCase().includes(term) ||
      rec.performedBy.toLowerCase().includes(term);
    const actionMatch = !actionFilter || rec.action === actionFilter;

    return docMatch && actionMatch;
  });

  const [internalCurrentPage, setInternalCurrentPage] =
    React.useState<number>(1);
  const pageSize = 10;

  const isExternalPagination =
    typeof externalCurrentPage !== "undefined" &&
    typeof externalTotalPages !== "undefined";
  const currentPage = isExternalPagination
    ? externalCurrentPage!
    : internalCurrentPage;
  const totalPages = isExternalPagination
    ? externalTotalPages!
    : Math.ceil(filteredRecords.length / pageSize);
  const totalRecords =
    isExternalPagination && typeof externalTotalRecords !== "undefined"
      ? externalTotalRecords
      : filteredRecords.length;

  const handlePageChange = (page: number) => {
    if (onExternalPageChange) {
      onExternalPageChange(page);
    }
    if (!isExternalPagination) {
      setInternalCurrentPage(page);
    }
  };

  React.useEffect(() => {
    if (!isExternalPagination) {
      setInternalCurrentPage(1);
    }
  }, [searchTerm, actionFilter, isExternalPagination, filteredRecords.length]);

  const paginatedRecords = isExternalPagination
    ? filteredRecords
    : filteredRecords.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
      );

  const getActionBadge = (action: string) => {
    switch (action) {
      case "APPROVED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 size={12} /> {t("smartdocs_audit_approved")}
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800">
            <XCircle size={12} /> {t("smartdocs_audit_rejected")}
          </span>
        );
      case "EDITED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
            <Edit3 size={12} /> {t("smartdocs_audit_field_edited")}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            <Clock size={12} /> {action}
          </span>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center text-slate-500 dark:text-slate-400">
        <div className="w-8 h-8 border-4 border-[#474D22] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        {t("smartdocs_loading_history")}
      </div>
    );
  }

  return (
    <div className="w-full bg-white dark:bg-[#111111] border border-gray-200 dark:border-[#262626] rounded-xl shadow-sm overflow-hidden font-sans">
      {/* Header Filters Bar */}
      <div className="p-4 border-b border-gray-200 dark:border-[#262626] bg-gray-50/50 dark:bg-[#161616]/50 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder={t("smartdocs_search_history_ph")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-72 px-3 py-1.5 text-xs border border-gray-200 dark:border-[#333] rounded-lg bg-white dark:bg-[#0A0A0A] text-slate-900 dark:text-white focus:outline-none focus:border-[#474D22]"
          />
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-gray-200 dark:border-[#333] rounded-lg bg-white dark:bg-[#0A0A0A] text-slate-900 dark:text-white focus:outline-none focus:border-[#474D22]"
          >
            <option value="">{t("smartdocs_all_audit_actions")}</option>
            <option value="APPROVED">{t("smartdocs_audit_approved")}</option>
            <option value="REJECTED">{t("smartdocs_audit_rejected")}</option>
            <option value="EDITED">{t("smartdocs_audit_field_edited")}</option>
            <option value="STATUS_CHANGE">
              {t("smartdocs_audit_status_change")}
            </option>
          </select>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
          {t("smartdocs_showing_x_audit_records", { count: totalRecords })}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-gray-200 dark:border-[#262626] bg-gray-50/50 dark:bg-[#161616]/50 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="px-6 py-4">{t("smartdocs_col_doc_num")}</th>
              <th className="px-6 py-4">{t("smartdocs_col_type")}</th>
              <th className="px-6 py-4">{t("smartdocs_col_action")}</th>
              <th className="px-6 py-4">{t("smartdocs_col_user")}</th>
              <th className="px-6 py-4">{t("smartdocs_col_role")}</th>
              <th className="px-6 py-4">{t("smartdocs_col_timestamp")}</th>
              <th className="px-6 py-4">{t("smartdocs_col_details")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-[#262626] text-sm text-slate-700 dark:text-slate-300">
            {filteredRecords.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-6 py-12 text-center text-slate-400 dark:text-slate-500"
                >
                  {t("smartdocs_no_history_records")}
                </td>
              </tr>
            ) : (
              paginatedRecords.map((record) => (
                <tr
                  key={record.id}
                  onClick={() => onSelectRecord && onSelectRecord(record)}
                  className="hover:bg-gray-50/80 dark:hover:bg-[#1A1A1A]/80 transition-colors cursor-pointer"
                >
                  <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">
                    {record.documentNumber || record.documentId}
                  </td>
                  <td className="px-6 py-4 text-xs font-medium text-slate-600 dark:text-slate-400">
                    {record.docType || "Invoice"}
                  </td>
                  <td className="px-6 py-4">{getActionBadge(record.action)}</td>
                  <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <User size={14} className="text-slate-400" />
                    <span>{record.performedBy}</span>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-500">
                    {record.userRole}
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
                    {formatDateTime(record.timestamp, language)}
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600 dark:text-slate-400 max-w-xs truncate">
                    {record.details}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {totalRecords > 0 && (
        <div className="px-6 py-4 border-t border-gray-200 dark:border-[#262626] bg-gray-50/50 dark:bg-[#161616]/50 text-xs text-slate-500 dark:text-slate-400 flex flex-col sm:flex-row justify-between items-center gap-3">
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
