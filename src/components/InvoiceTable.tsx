import React, { useState, useEffect, useCallback } from "react";
import {
  Send,
  RefreshCw,
  AlertCircle,
  Check,
  Search,
  ArrowUpRight,
} from "./Icons";
import { BrandLogo } from "./BrandLogo";
import { Card, Table, Thead, Tbody, Tr, Th, Td, Modal, Button } from "./UI";
import { Pagination } from "./Pagination";
import { useTranslation } from "../language/LanguageContext";
import { ChannelType } from "../types";
import apiClient from "../services/api";
import { EmptyTableState } from "./EmptyTableState";
import { useAuth } from "../contexts/AuthContext";
import { sendFileForTransaction } from "../services/filegrab";
import { toast } from "./ToastContext";
import "react-datepicker/dist/react-datepicker.css";
import { DateRangeFilter } from "./DateRangeFilter";
import {
  getTransactionStatus,
  ServiceTypes,
} from "../services/endpoints/txn";
import useFormatTimestamp from "../hooks/useFormatTimestamp";
import { convertLocalToUtc } from "../utils/dateUtils";

export type InvoiceStatus =
  | "processing"
  | "open"
  | "approved"
  | "rejected"
  | "completed"
  | "returned"
  | "sent"
  | "error"
  | "incorrect"
  | "draft";

// eslint-disable-next-line react-refresh/only-export-components
export const mapTransactionStatus = (txStatus: string): InvoiceStatus => {
  const s = (txStatus || "").toLowerCase();
  switch (s) {
    case "sending":
    case "processing":
      return "processing";
    case "open":
      return "open";
    case "approved":
      return "approved";
    case "rejected":
      return "rejected";
    case "success":
    case "completed":
      return "completed";
    case "returned":
      return "returned";
    case "sent":
      return "sent";
    case "failed":
    case "error":
      return "error";
    case "incorrect":
      return "incorrect";
    case "draft":
    default:
      return "draft";
  }
};
const tabs = ["All", "eBill", "Email", "Print"];

const DOCUMENT_TYPE_CANONICAL: Record<
  string,
  { key: string; fallback: string }
> = {
  invoice: { key: "bill", fallback: "Bill" },
  bill: { key: "bill", fallback: "Bill" },
  instalmentbill: { key: "instalmentbill", fallback: "InstalmentBill" },
  advice: { key: "advice", fallback: "Advice" },
  creditnote: { key: "creditnote", fallback: "CreditNote" },
  reminder: { key: "reminder", fallback: "Reminder" },
  donationinquiry: { key: "donationinquiry", fallback: "DonationInquiry" },
};

// eslint-disable-next-line react-refresh/only-export-components
export const renderStatusBadge = (status: InvoiceStatus | string, t: any) => {
  const s = (status || "").toLowerCase();
  if (s === "completed" || s === "sent") {
    return (
      <div className="flex items-center gap-1.5 text-green-700 dark:text-green-400 text-[11px] font-bold  tracking-wider">
        <Check size={12} strokeWidth={4} /> <span>{t(s) || s}</span>
      </div>
    );
  }
  if (s === "error" || s === "rejected" || s === "incorrect") {
    return (
      <div className="flex items-center gap-1.5 text-red-600 dark:text-red-400 text-[11px] font-bold  tracking-wider">
        <AlertCircle size={12} strokeWidth={4} /> <span>{t(s) || s}</span>
      </div>
    );
  }
  if (s === "processing" || s === "open") {
    return (
      <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 text-[11px] font-bold  tracking-wider">
        <RefreshCw
          size={12}
          strokeWidth={4}
          className={s === "processing" ? "animate-spin" : ""}
        />{" "}
        <span>{t(s) || s}</span>
      </div>
    );
  }
  if (s === "approved" || s === "returned") {
    return (
      <div className="flex items-center gap-1.5 text-yellow-600 dark:text-yellow-400 text-[11px] font-bold  tracking-wider">
        <Check size={12} strokeWidth={4} /> <span>{t(s) || s}</span>
      </div>
    );
  }
  return (
    <span className="text-gray-400 text-[11px] font-bold  tracking-wider bg-gray-100 dark:bg-brand-border-dark px-2 py-0.5 rounded-sm">
      {t(s) || s}
    </span>
  );
};

export interface InvoiceData {
  id: string;
  number: string;
  docType: string;
  customer: string;
  assignedTo?: string;
  date: string;
  dueBy?: string;
  net: number;
  service: string;
  logoName?: string;
  status: InvoiceStatus;
  title?: string;
}

// export interface UserData {
//   id: string;
//   firstName?: string;
//   lastName?: string;
//   name?: string;
//   avatarInitials?: string;
// }

export interface InvoiceTableProps {
  /** Optional ID to fetch invoices internally instead of relying on props */
  entityId?: string;
  // users?: UserData[];
  onInvoiceSelect: (invoice: InvoiceData | null) => void;
  isAdmin?: boolean;
  searchQuery?: string;
}

const FILTER_INPUT_BASE_CLASS =
  "w-full bg-white dark:bg-brand-darkest border border-gray-200 dark:border-gray-700 rounded-sm h-7 text-[10px] focus:outline-none focus:border-brand-dark ";

export const InvoiceTable: React.FC<InvoiceTableProps> = ({
  entityId,
  // users,
  onInvoiceSelect,
  isAdmin = false,
  searchQuery,
}) => {
  const { t } = useTranslation();
  const { loginType, can } = useAuth();
  const showDocumentTypeColumn = loginType !== "platform";

  const isSendPermission =
    loginType === "admin"
      ? can("admin.transaction.send")
      : can("octosuite.transaction.send");

  // --- API Data Fetching Structure ---
  const [internalInvoices, setInternalInvoices] = useState<InvoiceData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("All");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [globalSearch, setGlobalSearch] = useState("");
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  const [internalPage, setInternalPage] = useState(1);
  const [internalLimit, setInternalLimit] = useState(20);
  const [internalTotalPages, setInternalTotalPages] = useState(1);
  const [internalTotalCount, setInternalTotalCount] = useState(0);
  const [transactionStatus, setTransactionStatus] = useState<string[]>([]);

  const [showSendModal, setShowSendModal] = useState(false);
  const [idsToSend, setIdsToSend] = useState<string[]>([]);

  const formatBaseDate = useFormatTimestamp();
  const fetchInternalData = useCallback(async (
    isCancelled?: () => boolean,
    signal?: AbortSignal,
  ) => {
    setIsLoading(true);
    try {
      const queryParams = new URLSearchParams();
      queryParams.append("limit", String(internalLimit));
      queryParams.append("page", String(internalPage));

      if (!isAdmin && entityId) {
        queryParams.append("entity_id", entityId);
      }

      if (globalSearch) queryParams.append("search", globalSearch);
      if (filters.status) queryParams.append("status", filters.status);

      if (activeTab && activeTab !== "All") {
        queryParams.append("service_name", activeTab.toLowerCase());
      }
      if (filters.customer) queryParams.append("company", filters.customer);
      if (filters.number) queryParams.append("document_id", filters.number);
      if (filters.assignedTo)
        queryParams.append("customer_name", filters.assignedTo);
      const utcStartDate = filters.start_date
        ? convertLocalToUtc(filters.start_date)
        : "";
      const utcEndDate = filters.end_date
        ? convertLocalToUtc(filters.end_date)
        : "";
      if (utcStartDate) queryParams.append("start_date", utcStartDate);
      if (utcEndDate) queryParams.append("end_date", utcEndDate);
      if (filters.net) queryParams.append("amount", filters.net);
      if (showDocumentTypeColumn && filters.documentType)
        queryParams.append("documentType", filters.documentType);
      if (filters.service_name && filters.service_name.toLowerCase() !== "all")
        queryParams.append("service_name", filters.service_name);

      console.log("start date (UTC)", utcStartDate);
      console.log("end date (UTC)", utcEndDate);

      const txRes = await apiClient.get(
        `/txn/transactions?${queryParams.toString()}`,
        { signal },
      );

      if (isCancelled && isCancelled()) return;

      const txList = txRes.data?.data || [];
      const pagination = txRes.data?.pagination || txRes.data?.meta || {};
      const mappedInvoices = txList.map((tx: any) => {
        // const entId = tx.payload_reference?.entityId || tx.sender_info?.entity_id;
        // const companyName = compList.find((c: any) => c.id === entId)?.name || '---';
        const docNum =
          tx.payload_reference?.fileMetadata?.documentNumber || "---";
        const docType = tx.payload_reference?.fileMetadata?.documentType || "---";

        let service = tx?.service_name;
        let logoName = "emailinbound";
        const serviceName = (tx.service_name || "").toLowerCase();
        const matchedService = tabs.find((c) =>
          serviceName.includes(c.toLowerCase()),
        );
        if (matchedService) {
          service = matchedService;
          logoName = serviceName;
        }

        const txStatus = (tx.status || "").toLowerCase();
        const status = mapTransactionStatus(txStatus);

        return {
          id: tx.id,
          number: docNum,
          docType: docType,
          date: tx.created_at,
          customer: tx?.sender_info?.company_name || "-",
          title:
            tx.payload_reference?.fileMetadata?.fileName || `Invoice ${docNum}`,
          dueBy: tx.created_at,
          net: tx.payload_reference?.amount ?? 0,
          gross: (tx.payload_reference?.amount ?? 0) * 1.081,
          service: service,
          status: status,
          assignedTo: "49",
          logoName: logoName,
          transaction_logs: tx.transaction_logs,
        };
      });
      setInternalInvoices(mappedInvoices);
      setInternalTotalPages(pagination.total_pages || 1);
      setInternalTotalCount(pagination.total || txList.length);
    } catch (err: any) {
      if (isCancelled && isCancelled()) return;
      if (err.name === "CanceledError" || err.name === "AbortError") return;
      setInternalInvoices([]);
    } finally {
      if (!isCancelled || !isCancelled()) {
        setIsLoading(false);
      }
    }
  }, [
    internalLimit,
    internalPage,
    isAdmin,
    entityId,
    globalSearch,
    filters,
    activeTab,
    showDocumentTypeColumn,
  ],
  )

  useEffect(() => {
    setFilters({});
    setGlobalSearch("");
    setSelectedIds(new Set());
    setSelectedItems([]);
    setInternalPage(1);

    const fetchTransactionStatus = async () => {
      try {
        let res;
        if (activeTab && activeTab != "All") {
          res = await getTransactionStatus(
            activeTab.toLowerCase() as ServiceTypes,
          );
        } else {
          res = await getTransactionStatus();
        }

        if (res.data.length > 0) {
          setTransactionStatus(res.data);
        }
      } catch (e) {
        console.log(e);
      }
    };
    fetchTransactionStatus();
  }, [activeTab]);

  useEffect(() => {
    if (searchQuery) {
      setGlobalSearch(searchQuery);
    }
  }, [searchQuery]);

  useEffect(() => {
    let ignore = false;
    const isCancelled = () => ignore;
    const controller = new AbortController();

    const timeoutId = setTimeout(() => {
      fetchInternalData(isCancelled, controller.signal);
    }, 300);

    return () => {
      ignore = true;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [
    fetchInternalData
  ]);

  useEffect(() => {
    const handleTourNextClick = () => {
      const firstDoc = internalInvoices.length > 0 ? internalInvoices[0] : null;
      if (firstDoc) {
        onInvoiceSelect(firstDoc);
      }
    };
    window.addEventListener("tour-invoice-open-details", handleTourNextClick);
    // Cleanup
    return () =>
      window.removeEventListener(
        "tour-invoice-open-details",
        handleTourNextClick,
      );
  }, [internalInvoices, onInvoiceSelect]); // Added dependencies to prevent stale closures

  const getTabLabel = (tab: string): string =>
    tab === "All" ? t("all") || "ALL" : t(tab.toLowerCase() as any);

  const getDocumentTypeLabel = (docType: string): string => {
    if (!docType || docType === "---") return "---";
    const normalized = docType.trim().toLowerCase().replace(/[\s_-]+/g, "");
    const mapped = DOCUMENT_TYPE_CANONICAL[normalized];
    const translationKey = mapped ? mapped.key : normalized;
    const fallbackLabel = mapped ? mapped.fallback : docType;
    const translated = t(translationKey as any);
    return translated && translated !== translationKey
      ? translated
      : fallbackLabel;
  };

  const formatSwissCurrency = (val: number) => {
    return (
      new Intl.NumberFormat("de-CH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(val) + " CHF"
    );
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev: any) => ({ ...prev, [key]: value }));
    setInternalPage(1);
  };

  const handleDateRangeChange = (value: string) => {
    setInternalPage(1);
    if (!value) {
      setFilters((prev: any) => ({ ...prev, start_date: "", end_date: "" }));
      return;
    }
    try {
      const parsedValue = JSON.parse(value);
      setFilters((prev: any) => ({
        ...prev,
        start_date: parsedValue.from,
        end_date: parsedValue.to,
      }));
    } catch (e) {
      console.log(e);
    }
  };

  const selectableItems = internalInvoices.filter((i) => i.status === "draft");

  const toggleSelectAll = () => {
    if (
      selectedIds.size === selectableItems.length &&
      selectableItems.length > 0
    ) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(selectableItems.map((i) => i.id)));
    }
  };

  const toggleSelectRow = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleInitiateSend = (ids: string[]) => {
    setIdsToSend(ids);
    setShowSendModal(true);
  };

  const handleConfirmSend = async () => {
    setShowSendModal(false);

    try {
      const res = await sendFileForTransaction(idsToSend);
      if (res.status === 200) {
        toast.success(t("file_send"));
        setSelectedIds((prev) => {
          const newSet = new Set(prev);
          idsToSend.forEach((id) => newSet.delete(id));
          return newSet;
        });

        setSelectedItems((prev) => [...prev, ...idsToSend]);
        setTimeout(() => {
          setSelectedItems((prev) =>
            prev.filter((id) => !idsToSend.includes(id)),
          );
          fetchInternalData();
        }, 5000);
      } else {
        toast.error(t("file_error"));
      }
    } catch (err) {
      console.error(err);
      toast.error(t("file_error"));
    }
  };

  console.log("filters", filters);

  return (
    <Card
      className={`overflow-hidden border-t-4 border-t-brand-dark p-0 animate-in fade-in duration-300 tour-invoice-table ${isLoading ? "skeleton-active" : ""}`}
    >
      <div className="px-6 py-4 border-b border-gray-200 dark:border-brand-secondary-dark bg-white dark:bg-brand-text flex flex-wrap items-center justify-between gap-4">
        {
          <div className="flex items-center gap-1 bg-brand-lightest dark:bg-brand-border-dark p-1 rounded-md tour-step-invoice-tabs">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => {
                  setActiveTab(tab);
                }}
                className={`h-8 px-4 text-[10px] font-bold  tracking-widest rounded-sm cursor-pointer ${activeTab === tab
                  ? "bg-white dark:bg-brand-darkest text-brand-dark dark:text-white shadow-sm"
                  : "text-gray-500 hover:text-brand-dark dark:hover:text-white"
                  }`}
              >
                {getTabLabel(tab)}
              </button>
            ))}
          </div>
        }

        <div className="flex items-center gap-3 flex-end">
          <div className="relative group tour-step-invoice-search">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand-dark "
            />
            <input
              type="text"
              placeholder={t("search") || "Search..."}
              value={globalSearch}
              onChange={(e) => {
                setGlobalSearch(e.target.value);
              }}
              className="h-9 pl-9 pr-4 bg-brand-lightest dark:bg-brand-border-dark text-brand-dark dark:text-white border border-transparent focus:border-brand-dark focus:bg-white dark:focus:bg-brand-darkest rounded-sm text-xs w-64 outline-none"
            />
          </div>

          {/* <button className="h-9 w-9 flex items-center justify-center bg-brand-lightest dark:bg-brand-border-dark hover:bg-brand-dark hover:text-white text-gray-500 dark:text-gray-400 rounded-sm  cursor-pointer" title={t('advanced_search') || 'Advanced Search'}>
            <SlidersHorizontal size={14} />
          </button> */}

          <button
            className={`h-9 w-9 flex items-center justify-center bg-brand-lightest dark:bg-brand-border-dark hover:text-brand-dark dark:hover:text-white text-gray-500 dark:text-gray-400 rounded-sm  ${isLoading ? "cursor-not-allowed" : "cursor-pointer"}`}
            title={t("refresh_list") || "Refresh"}
            onClick={() => {
              if (activeTab !== "All") {
                setActiveTab("All");
              } else {
                fetchInternalData();
              }
            }}
            disabled={isLoading}
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
          </button>

          {isSendPermission && (
            <>
              <div className="h-4 w-px bg-gray-300 dark:bg-gray-700 mx-1"></div>
              <button
                disabled={selectedIds.size === 0}
                onClick={() => handleInitiateSend(Array.from(selectedIds))}
                className={`h-9 px-6 flex items-center gap-2 text-[10px] font-bold  tracking-widest rounded-sm ${selectedIds.size > 0
                  ? "bg-brand-dark text-white hover:bg-brand-dark shadow-md cursor-pointer"
                  : "bg-gray-100 dark:bg-brand-border-dark text-gray-400 cursor-not-allowed"
                  }`}
              >
                <Send size={12} /> {t("send") || "Send"}{" "}
                {selectedIds.size > 0 && `(${selectedIds.size})`}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="tour-step-invoice-table w-full overflow-x-auto">
        <Table>
          <Thead>
            <Tr isHeader>
              <Th className="w-12 !px-6 text-center align-bottom pb-3">
                <input
                  type="checkbox"
                  checked={
                    selectedIds.size === selectableItems.length &&
                    selectableItems.length > 0
                  }
                  onChange={toggleSelectAll}
                  className="w-4 h-4 rounded-sm border-gray-300 text-brand-dark focus:ring-0 cursor-pointer accent-brand-dark"
                />
              </Th>

              <Th className="py-2">
                <div className="flex flex-col gap-1.5 pb-1">
                  <span className="text-[10px] font-bold  text-gray-500">
                    {t("doc_number") || "Doc Number"}
                  </span>
                  <input
                    className={`${FILTER_INPUT_BASE_CLASS} px-2`}
                    placeholder={`${t("filter") || "Filter"}...`}
                    value={filters.number || ""}
                    onChange={(e) =>
                      handleFilterChange("number", e.target.value)
                    }
                  />
                </div>
              </Th>
              {showDocumentTypeColumn && (
                <Th className="py-2">
                  <div className="flex flex-col gap-1.5 pb-1.5">
                    <span className="text-[10px] font-bold  text-gray-500">
                      {t("document_type") || "Document Type"}
                    </span>
                    <select
                      aria-label={t("document_type") || "Document Type"}
                      className={`${FILTER_INPUT_BASE_CLASS} px-1 cursor-pointer text-gray-600 dark:text-gray-300`}
                      onChange={(e) =>
                        handleFilterChange("documentType", e.target.value)
                      }
                      value={filters.documentType || ""}
                    >
                      <option value="">{t("all") || "All"}</option>
                      {["Bill", "InstalmentBill", "Advice", "CreditNote", "Reminder", "DonationInquiry"].map((docType) => (
                        <option key={docType} value={docType}>
                          {getDocumentTypeLabel(docType)}
                        </option>
                      ))}
                    </select>
                  </div>
                </Th>
              )}
              {isAdmin && (
                <Th className="py-2">
                  <div className="flex flex-col gap-1.5 pb-1">
                    <span className="text-[10px] font-bold  text-gray-500">
                      {t("customer_name") || "Customer"}
                    </span>
                    <input
                      className={`${FILTER_INPUT_BASE_CLASS} px-2`}
                      placeholder={`${t("filter") || "Filter"}...`}
                      value={filters.customer || ""}
                      onChange={(e) =>
                        handleFilterChange("customer", e.target.value)
                      }
                    />
                  </div>
                </Th>
              )}
              {/* <Th>
              <div className="flex flex-col gap-1.5 pb-1">
                <span className="text-[10px] font-bold  text-gray-500">{t('assigned_to') || 'Assigned To'}</span>
                <input
                  className={`${FILTER_INPUT_BASE_CLASS} px-2`}
                  placeholder={`${t('filter') || 'Filter'}...`}
                  onChange={(e) => handleFilterChange('assignedTo', e.target.value)}
                />
              </div>
            </Th> */}
              <Th className="py-2 w-[15%]">
                <div className="flex flex-col gap-1.5 pb-1 w-full">
                  <span className="text-[10px] font-bold  text-gray-500">
                    {t("date") || "Date"}
                  </span>

                  <DateRangeFilter
                    onFilterChange={handleDateRangeChange}
                    className="w-full bg-white dark:bg-brand-darkest border border-gray-200 dark:border-gray-700 rounded-[1px] h-7 text-[10px] tracking-wide px-2 text-gray-600 dark:text-gray-400"
                  />
                </div>
              </Th>
              <Th className="py-2">
                <div className="flex flex-col gap-1.5 pb-1">
                  <span className="text-[10px] font-bold  text-gray-500">
                    {t("amount") || "Amount"}
                  </span>
                  <input
                    className={`${FILTER_INPUT_BASE_CLASS} px-2`}
                    placeholder={`${t("filter") || "Filter"}...`}
                    value={filters.net || ""}
                    onChange={(e) => handleFilterChange("net", e.target.value)}
                  />
                </div>
              </Th>
              <Th className="py-2">
                <div className="flex flex-col gap-1.5 pb-1.5">
                  <span className="text-[10px] font-bold  text-gray-500">
                    {t("service") || "Service"}
                  </span>
                  <select
                    className={`${FILTER_INPUT_BASE_CLASS} px-1 cursor-pointer text-gray-600 dark:text-gray-300 disabled:bg-gray-100 dark:disabled:bg-brand-darkest disabled:text-gray-400 dark:disabled:text-gray-600`}
                    onChange={(e) => {
                      const val = e.target.value.toLowerCase();
                      handleFilterChange(
                        "service_name",
                        val === "all" ? "" : val,
                      );
                    }}
                    value={(
                      filters.service_name ||
                      (activeTab.toLowerCase() !== "all" ? activeTab : "") ||
                      "all"
                    ).toLowerCase()}
                    disabled={activeTab.toLowerCase() !== "all"}
                  >
                    {tabs.map((c) => (
                      <option key={c} value={c.toLowerCase()} className="">
                        {getTabLabel(c)}
                      </option>
                    ))}
                  </select>
                </div>
              </Th>
              <Th className="py-2">
                <div className="flex flex-col gap-1.5 pb-1.5">
                  <span className="text-[10px] font-bold  text-gray-500">
                    {t("status") || "Status"}
                  </span>
                  <select
                    className={`${FILTER_INPUT_BASE_CLASS}  px-1 cursor-pointer text-gray-600 dark:text-gray-300`}
                    value={filters.status || ""}
                    onChange={(e) =>
                      handleFilterChange("status", e.target.value)
                    }
                  >
                    <option value="">{t("all") || "All"}</option>
                    {transactionStatus.map((status: string, index: number) => (
                      <option key={index} value={status}>
                        {t(status as any) || status}
                      </option>
                    ))}
                    {/* <option value="completed">{t('completed') || 'Completed'}</option>
                  <option value="sendable">{t('sendable') || 'Sendable'}</option>
                  <option value="failed">{t('failed') || 'Failed'}</option>
                  <option value="rejected">{t('rejected') || 'Rejected'}</option> */}
                  </select>
                </div>
              </Th>
              {/* {isAdmin && <Th className='text-right align-bottom pb-3'>
              {t('last_updated') || 'Last Updated'}
            </Th>} */}
              {isSendPermission && (
                <Th className="text-right align-middle pb-3">
                  {t("actions") || "Actions"}
                </Th>
              )}
            </Tr>
          </Thead>
          <Tbody>
            {internalInvoices.length > 0 ? (
              internalInvoices.map((row, index) => {
                // const assignedUser = row.assignedTo ? getUserDetails(row.assignedTo) : null;

                return (
                  <Tr
                    key={row.id}
                    onClick={() => {
                      if (!window.getSelection()?.toString().length)
                        onInvoiceSelect(row);
                    }}
                    className={isAdmin ? "cursor-pointer" : ""}
                  >
                    <Td
                      className={`!px-6 text-center ${row.status === "draft" && !selectedItems.includes(row.id) ? "cursor-pointer" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (
                          row.status === "draft" &&
                          !selectedItems.includes(row.id)
                        ) {
                          toggleSelectRow(e as any, row.id);
                        }
                      }}
                    >
                      <input
                        type="checkbox"
                        disabled={
                          row.status !== "draft" ||
                          selectedItems.includes(row.id)
                        }
                        checked={selectedIds.has(row.id)}
                        onChange={(e) => toggleSelectRow(e as any, row.id)}
                        onClick={(e) => e.stopPropagation()}
                        className={`w-4 h-4 rounded-sm border-gray-300 text-brand-dark focus:ring-0 accent-brand-dark ${row.status !== "draft" || selectedItems.includes(row.id) ? "opacity-30 cursor-not-allowed" : "cursor-pointer"}`}
                      />
                    </Td>
                    <Td>
                      <div className="flex flex-col">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onInvoiceSelect(row);
                          }}
                          className={`text-left font-bold text-brand-dark dark:text-white hover:text-brand-dark cursor-pointer ${index === 0 ? "tour-step-invoice-open" : ""}`}
                        >
                          {row.number}
                        </button>
                        {/* {!isAdmin && (
                      <span className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">{row.date}</span>
                    )} */}
                      </div>
                    </Td>

                    {showDocumentTypeColumn && (
                      <Td className="text-sm font-medium text-brand-text dark:text-brand-white">
                        {getDocumentTypeLabel(row.docType)}
                      </Td>
                    )}
                    {isAdmin && (
                      <Td className="text-sm font-medium text-brand-text dark:text-brand-white">
                        {row.customer}
                      </Td>
                    )}

                    <Td className="text-gray-500 dark:text-gray-400">
                      {isAdmin
                        ? formatBaseDate(row.date as string)
                        : formatBaseDate(row.dueBy as string)}
                    </Td>
                    <Td className="font-medium text-brand-text dark:text-white">
                      {formatSwissCurrency(row.net)}
                    </Td>
                    <Td>
                      {row.service && (
                        <div className="flex items-center gap-2">
                          <BrandLogo
                            type={row.service as ChannelType}
                            size={20}
                            logoName={row.logoName}
                          />
                          <span className="text-[11px] font-bold  text-gray-500">
                            {t(row.service.toLowerCase() as any)}
                          </span>
                        </div>
                      )}
                    </Td>
                    <Td>{renderStatusBadge(row.status, t)}</Td>
                    {isSendPermission && (
                      <Td onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end">
                          {row.status === "draft" ? (
                            <button
                              className={`p-1.5 rounded-sm  ${selectedItems.includes(row.id)
                                ? "text-gray-300 cursor-not-allowed"
                                : "hover:bg-brand-dark hover:text-white text-gray-400 cursor-pointer"
                                }`}
                              disabled={selectedItems.includes(row.id)}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!selectedItems.includes(row.id)) {
                                  handleInitiateSend([row.id]);
                                }
                              }}
                            >
                              {selectedItems.includes(row.id) ? (
                                <div className="w-3.5 h-3.5 border-2 border-gray-300 border-t-gray-500 rounded-full animate-spin" />
                              ) : (
                                <Send size={14} />
                              )}
                            </button>
                          ) : (
                            <button
                              className="text-brand-dark hover:text-brand-dark  cursor-pointer"
                              onClick={(e) => {
                                e.stopPropagation();
                                onInvoiceSelect(row);
                              }}
                              title={t("transaction_overview")}
                            >
                              <ArrowUpRight size={16} />
                            </button>
                          )}
                        </div>
                      </Td>
                    )}
                  </Tr>
                );
              })
            ) : (
              <Tr className="hover:bg-transparent dark:hover:bg-transparent">
                <Td
                  colSpan={
                    6 +
                    (showDocumentTypeColumn ? 1 : 0) +
                    (isAdmin ? 1 : 0) +
                    (isSendPermission ? 1 : 0)
                  }
                  className="bg-white dark:bg-brand-card-dark"
                >
                  <EmptyTableState />
                </Td>
              </Tr>
            )}
          </Tbody>
        </Table>
      </div>

      <div className="px-6 py-3 border-t border-gray-200 dark:border-brand-secondary-dark flex items-center justify-between gap-2 bg-gray-50/50 dark:bg-brand-text">
        <div className="text-[10px] font-bold text-gray-400  tracking-widest">
          {t("showing")}{" "}
          {internalInvoices.length > 0
            ? (internalPage - 1) * internalLimit + 1
            : 0}
          -
          {internalInvoices.length > 0
            ? (internalPage - 1) * internalLimit + internalInvoices.length
            : 0}{" "}
          {t("of") || "of"} {internalTotalCount || 0} {t("entries")}
        </div>
        <Pagination
          currentPage={internalPage}
          totalPages={internalTotalPages}
          onPageChange={setInternalPage}
          limit={internalLimit}
          onLimitChange={setInternalLimit}
        />
      </div>

      <Modal
        isOpen={showSendModal}
        onClose={() => setShowSendModal(false)}
        title={t("confirm_send") || "Confirm Send"}
      >
        <div className="flex flex-col gap-6">
          <p className="text-sm text-brand-text dark:text-gray-300">
            {t("are_you_sure_want_to_send")} {idsToSend.length}{" "}
            {t(idsToSend.length === 1 ? "document" : "documents").toLowerCase()}
            ?
          </p>
          <div className="flex items-center justify-end gap-3">
            <Button variant="ghost" onClick={() => setShowSendModal(false)}>
              {t("cancel") || "Cancel"}
            </Button>
            <Button variant="primary" onClick={handleConfirmSend}>
              {t("send") || "Send"}
            </Button>
          </div>
        </div>
      </Modal>
    </Card>
  );
};

export default InvoiceTable;
