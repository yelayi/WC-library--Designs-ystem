import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { AxiosError } from "axios";
import {
  useTranslation,
  TranslationKeys,
} from "../language/LanguageContext";
import {
  Card,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  PortalTooltip,
  CustomSelect,
} from "./UI";
import { Pagination } from "./Pagination";
import { EmptyTableState } from "./EmptyTableState";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Info,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { DateRangeFilter } from "./DateRangeFilter";
import {
  fetchTransactionLogs,
  GrafanaLogEntry,
  GrafanaPagination,
} from "../services/grafanaApi";
import { fetchCompanies } from "../services/endpoints/cdm";
import { useToast } from "./ToastContext";
import { useFormatTimestamp } from "../hooks/useFormatTimestamp";
import { convertLocalToUtc } from "../utils/dateUtils";

// const GRAFANA_LIMIT = 1000;
const GRAFANA_PAGE_SIZE = 15;
const DEBOUNCE_MS = 300;

export interface FilterOption {
  value: string;
  labelKey: TranslationKeys;
}

const ACTION_OPTIONS: FilterOption[] = [
  { value: "Initiated", labelKey: "action_initiated" },
  { value: "Error", labelKey: "action_error" },
  { value: "Fallback", labelKey: "action_fallback" },
  // { value: "Channel_Change", labelKey: "action_channel_change" },
  { value: "Sent", labelKey: "action_sent" },
  { value: "Data_Extraction", labelKey: "data_extraction" },
];

const CHANNEL_OPTIONS: FilterOption[] = [
  { value: "EBILL", labelKey: "channel_ebill" },
  { value: "EMAIL", labelKey: "channel_email" },
  { value: "PRINT", labelKey: "channel_print" },
];

const STATUS_OPTIONS: FilterOption[] = [
  { value: "INFORMATION", labelKey: "status_information" },
  { value: "SUCCESS", labelKey: "status_success" },
  { value: "REDIRECTION", labelKey: "status_redirection" },
  { value: "CLIENT_ERROR", labelKey: "status_client_error" },
  { value: "TECHNICAL_ERROR", labelKey: "status_technical_error" },
];

interface FilterState {
  from_date: string;
  to_date: string;
  document_number: string;
  sub_tenant: string;
  customer: string;
  action: string;
  channel: string;
  status: string;
  details: string;
}

const toApiDateStr = (d: Date): string => {
  const pad = (n: number, l = 2) => String(n).padStart(l, "0");
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  );
};

const INITIAL_FILTERS: FilterState = {
  from_date: "",
  to_date: "",
  document_number: "",
  sub_tenant: "",
  customer: "",
  action: "",
  channel: "",
  status: "",
  details: "",
};

// Helper mappers to translate values back to translation keys
const getActionTranslationKey = (action: string): TranslationKeys | string => {
  switch (action) {
    case "Initiated":
      return "action_initiated";
    case "Error":
      return "action_error";
    case "Fallback":
      return "action_fallback";
    case "Channel Change":
      return "action_channel_change";
    case "Sent":
      return "action_sent";
    default:
      return action;
  }
};

const getChannelTranslationKey = (
  channel: string,
): TranslationKeys | string => {
  const upper = channel.toUpperCase();
  switch (upper) {
    case "EBILL":
      return "channel_ebill";
    case "EMAIL":
      return "channel_email";
    case "PRINT":
      return "channel_print";
    default:
      return channel;
  }
};

// const getStatusTranslationKey = (status: string): TranslationKeys | string => {
//   const lower = status.toLowerCase();
//   switch (lower) {
//     case "success":
//       return "status_success";
//     case "error":
//       return "status_error";
//     case "warning":
//       return "status_warning";
//     case "info":
//       return "status_info";
//     case "information":
//       return "status_information";
//     case "redirection":
//       return "status_redirection";
//     case "client_error":
//       return "status_client_error";
//     case "technical_error":
//       return "status_technical_error";
//     default:
//       return status;
//   }
// };

interface LogsProps {
  isAdmin?: boolean;
  entityId?: string;
}

const Logs: React.FC<LogsProps> = ({ isAdmin = true, entityId }) => {
  const { t } = useTranslation();

  // ── States ─────────────────────────────────────────────────────────────────
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);
  const [logs, setLogs] = useState<GrafanaLogEntry[]>([]);
  const [pagination, setPagination] = useState<GrafanaPagination | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [companyMap, setCompanyMap] = useState<Record<string, string>>({});
  const [limit, setLimit] = useState<number>(10);
  const [detailsList, setDetailsList] = useState<string[]>([]);
  const toast = useToast();

  const cancelledRef = useRef(false);
  const limitRef = useRef(limit);

  const companiesList = useMemo(
    () => Object.entries(companyMap).map(([id, name]) => ({ id, name })) || [],
    [companyMap],
  );

  // ── Fetching logic ─────────────────────────────────────────────────────────
  const loadLogs = useCallback(
    async (activeFilters: FilterState, page: number) => {
      cancelledRef.current = false;
      setIsLoading(true);

      try {
        const queryParams = {
          limit: limitRef.current,
          page,
          page_size: GRAFANA_PAGE_SIZE,
          ...(activeFilters.from_date
            ? { from_date: convertLocalToUtc(activeFilters.from_date) }
            : {}),
          ...(activeFilters.to_date
            ? { to_date: convertLocalToUtc(activeFilters.to_date) }
            : {}),
          ...(activeFilters.document_number
            ? { document_number: activeFilters.document_number }
            : {}),
          ...(activeFilters.sub_tenant
            ? { sub_tenant: activeFilters.sub_tenant }
            : {}),
          ...(!isAdmin && entityId
            ? { sub_tenant: entityId }
            : activeFilters.customer
              ? { sub_tenant: activeFilters.customer }
              : {}),
          ...(activeFilters.action ? { action: activeFilters.action } : {}),
          ...(activeFilters.status ? { status: activeFilters.status } : {}),
          ...(activeFilters.details ? { message: activeFilters.details } : {}),
          // Filter by channel
          ...(activeFilters.channel
            ? { outbound_service: activeFilters.channel }
            : {}),
        };
        const response = await fetchTransactionLogs(queryParams);
        if (!cancelledRef.current) {
          const details = response.results.map((log: any) => log.message);
          const removeDuplicate = [...new Set(details)];
          setDetailsList(removeDuplicate);
          setLogs(response.results ?? []);
          setPagination(response.pagination ?? null);
        }
      } catch (err: any) {
        if (!cancelledRef.current) {
          console.error("[Logs] Failed to fetch Grafana logs:", err);
          if (err instanceof AxiosError) {
            const response = err.response?.data as any;
            const detail = response?.detail;
           const defaultMessage =
              t("failed_to_fetch_loki_logs") ||
              "Failed to fetch logs from Loki.";

            const message = detail?.message
              ? t(detail.message as any)
              : response?.message
                ? t(response.message as any)
                : defaultMessage;
            toast.error(message as string);
          } else {
            toast.error(
              (t("failed_to_fetch_loki_logs") as string) ||
                err?.message ||
                "Failed to fetch logs from Loki.",
            );
          }
        }
      } finally {
        if (!cancelledRef.current) setIsLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isAdmin, entityId],
  );

  useEffect(() => {
    loadLogs(INITIAL_FILTERS, 1);
    return () => {
      cancelledRef.current = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Fetch companies for sub_tenant name resolution ─────────────────────────
  useEffect(() => {
    let isMounted = true;
    const loadAllCompanies = async () => {
      try {
        const res = await fetchCompanies();
        if (!isMounted) return;
        const list: any[] =
          res.data?.data || res.data?.results || res.data || [];
        const map: Record<string, string> = {};
        list.forEach((c: any) => {
          const name = c.customer_name1 || c.customerName1 || c.name;
          const id = c.id || c.customer_id;
          if (id && name) map[id] = name;
        });
        setCompanyMap(map);
      } catch {
        /* silently ignore — name resolution is best-effort */
      }
    };
    loadAllCompanies();
    return () => {
      isMounted = false;
    };
  }, []);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerFetch = useCallback(
    (nextFilters: FilterState, page: number, immediate = false) => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      if (immediate) {
        loadLogs(nextFilters, page);
      } else {
        debounceTimer.current = setTimeout(
          () => loadLogs(nextFilters, page),
          DEBOUNCE_MS,
        );
      }
    },
    [ loadLogs],
  );

  const handleTextFilter = (key: keyof FilterState, value: string) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    setCurrentPage(1);
    triggerFetch(next, 1, false);
  };

  const handleSelectFilter = (key: keyof FilterState, value: string) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    setCurrentPage(1);
    triggerFetch(next, 1, true);
  };

  const handleDateRangeChange = (rangeStr: string) => {
    try {
      const parsed = rangeStr ? JSON.parse(rangeStr) : null;
      const next = {
        ...filters,
        from_date: parsed?.from ? toApiDateStr(new Date(parsed.from)) : "",
        to_date: parsed?.to ? toApiDateStr(new Date(parsed.to)) : "",
      };
      setFilters(next);
      setCurrentPage(1);
      triggerFetch(next, 1, true);
    } catch {
      const next = {
        ...filters,
        from_date: "",
        to_date: "",
      };
      setFilters(next);
      setCurrentPage(1);
      triggerFetch(next, 1, true);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    loadLogs(filters, page);
  };

  const formatTimestamp = useFormatTimestamp();

  const getStatusIcon = (status: string | null) => {
    const s = status?.trim().toLowerCase() || "";
    if (!s) return <Activity size={16} className="text-gray-500" />;
    switch (s) {
      case "success":
        return <CheckCircle2 size={16} className="text-green-500" />;
      case "error":
      case "technical_error":
      case "client_error":
        return <AlertCircle size={16} className="text-red-500" />;
      case "warning":
      case "redirection":
        return <AlertTriangle size={16} className="text-yellow-500" />;
      case "info":
      case "information":
        return <Info size={16} className="text-blue-500" />;
      default:
        return <Activity size={16} className="text-gray-500" />;
    }
  };

  // ---------------------------------------------------------------------------
  // Log Status Badge — configuration-driven implementation
  // ---------------------------------------------------------------------------

  /** Shared structural Tailwind classes applied to every badge variant. */
  const LOG_BADGE_BASE_CLASSES =
    "px-2 py-1 rounded text-[10px] font-bold tracking-widest";

  /** All colour variants that a status badge can take. */
  type StatusVariant = "success" | "error" | "warning" | "info" | "default";

  /** Per-variant Tailwind colour classes (light + dark mode). */
  const STATUS_VARIANT_CLASSES: Record<StatusVariant, string> = {
    success:
      "bg-green-50  text-green-700  border border-green-200  dark:bg-green-900/20  dark:text-green-400  dark:border-green-800",
    error:
      "bg-red-50    text-red-700    border border-red-200    dark:bg-red-900/20    dark:text-red-400    dark:border-red-800",
    warning:
      "bg-yellow-50 text-yellow-700 border border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800",
    info: "bg-blue-50   text-blue-700   border border-blue-200   dark:bg-blue-900/20   dark:text-blue-400   dark:border-blue-800",
    default:
      "bg-gray-50   text-gray-700   border border-gray-200   dark:bg-gray-800      dark:text-gray-400   dark:border-gray-700",
  };

  /**
   * Maps every recognised normalised status key to:
   *  - `variant`  – which colour theme to apply
   *  - `label`    – human-readable display text shown in the badge
   *
   * To add a new status: add a single entry here — no logic changes required.
   */
  interface StatusConfig {
    variant: StatusVariant;
    /** Translation key resolved via `t()` — must exist in locales.ts. */
    labelKey: TranslationKeys;
  }

  const STATUS_CONFIG: Record<string, StatusConfig> = {
    // ── Success ──────────────────────────────────────────────────────────────
    success: { variant: "success", labelKey: "status_success" },
    // ── Error ────────────────────────────────────────────────────────────────
    error: { variant: "error", labelKey: "status_error" },
    technical_error: { variant: "error", labelKey: "status_technical_error" },
    client_error: { variant: "error", labelKey: "status_client_error" },
    // ── Warning ──────────────────────────────────────────────────────────────
    warning: { variant: "warning", labelKey: "status_warning" },
    redirection: { variant: "warning", labelKey: "status_redirection" },
    // ── Info ─────────────────────────────────────────────────────────────────
    info: { variant: "info", labelKey: "status_info" },
    information: { variant: "info", labelKey: "status_information" },
  };

  /**
   * Renders a single status badge `<span>` given a variant and a translation key.
   * Falls back to rendering `fallbackLabel` directly when no translation key is
   * available (e.g. for unknown statuses).
   * Kept private to this scope — callers use `getLogStatusBadge`.
   */
  const renderStatusBadge = (
    variant: StatusVariant,
    labelKey: TranslationKeys | null,
    fallbackLabel?: string,
  ) => (
    <span
      className={`${LOG_BADGE_BASE_CLASSES} ${STATUS_VARIANT_CLASSES[variant]}`}
    >
      {labelKey ? t(labelKey) : fallbackLabel}
    </span>
  );

  /**
   * Returns a colour-coded badge `<span>` for the supplied log status string.
   * Returns an em-dash placeholder when `status` is empty / null.
   *
   * External API is unchanged — only the implementation was refactored.
   */
  const getLogStatusBadge = (status: string | null) => {
    const normalised = status?.trim().toLowerCase() ?? "";
    if (!normalised) return <span className="text-gray-400">—</span>;

    const config = STATUS_CONFIG[normalised];
    if (config) return renderStatusBadge(config.variant, config.labelKey);

    // Unknown status — no translation key available; render raw value with default styling
    return renderStatusBadge("default", null, status ?? normalised);
  };

  return (
    <div className="p-0 space-y-6 max-w-[1920px] w-full mx-auto animate-in fade-in duration-500 ">
      <Card
        className={`p-0 overflow-hidden border-t-4 border-t-brand-dark tour-step-logs-overview tour-transactions-table ${isLoading ? "skeleton-active" : ""}`}
      >
        <div className="px-6 py-4 border-b border-gray-200 dark:border-brand-secondary-dark bg-white dark:bg-brand-text flex items-center justify-between gap-3">
          <div className="flex justify-between items-center w-full">
            <h3 className="font-bold text-brand-dark dark:text-white text-sm tracking-widest">
              {t("logs_overview")}
            </h3>
            <button
              className={`h-9 w-9 flex items-center justify-center bg-brand-lightest dark:bg-brand-border-dark hover:text-brand-dark dark:hover:text-white text-gray-500 dark:text-gray-400 rounded-sm  ${isLoading ? "cursor-not-allowed" : "cursor-pointer"}`}
              title={t("refresh_list") || "Refresh"}
              onClick={() => loadLogs(INITIAL_FILTERS, 1)}
              disabled={isLoading}
            >
              <RefreshCw
                size={14}
                className={isLoading ? "animate-spin" : ""}
              />
            </button>
          </div>
          {/* {isLoading && (
            <span className="skeleton-ignore flex items-center gap-1.5 text-[10px] font-semibold text-brand-dark tracking-widest">
              <Loader2 size={13} className="animate-spin" />
              {t("loading") || "Loading…"}
            </span>
          )} */}
        </div>

        <div className="overflow-x-auto">
          <Table>
            <Thead className="tour-step-logs-filters">
              <Tr isHeader>
                {/* Timestamp Column */}
                <Th className="py-2 w-[15%]">
                  <div className="flex flex-col gap-1.5 pb-1 relative">
                    <span className="text-[10px] font-bold text-gray-500">
                      {t("timestamp")}
                    </span>
                    <DateRangeFilter
                      onFilterChange={handleDateRangeChange}
                      className="bg-white dark:bg-brand-darkest border border-gray-200 dark:border-gray-700 rounded-[1px] h-7 text-[10px] tracking-wide px-2 text-gray-600 dark:text-gray-400"
                    />
                  </div>
                </Th>

                {/* Document Column */}
                <Th className="py-2">
                  <div className="flex flex-col gap-1.5 pb-1">
                    <span className="text-[10px] font-bold text-gray-500">
                      {t("document")}
                    </span>
                    <input
                      className="w-full min-w-0 bg-white dark:bg-brand-darkest border border-gray-200 dark:border-gray-700 rounded-[1px] h-7 text-[10px] px-2 focus:outline-none focus:border-brand-dark "
                      placeholder={t("filter_placeholder_admin") || "Filter..."}
                      onChange={(e) =>
                        handleTextFilter("document_number", e.target.value)
                      }
                    />
                  </div>
                </Th>

                {/* Company Column */}
                {isAdmin && (
                  <Th className="py-2">
                    <div className="flex flex-col gap-1.5 pb-1 relative">
                      <span className="text-[10px] font-bold text-gray-500">
                        {t("company")}
                      </span>
                      <CustomSelect
                        size="sm"
                        className="w-full min-w-[120px]"
                        value={filters.sub_tenant || ""}
                        placeholder={t("all") || "All"}
                        options={[
                          { label: t("all") || "All", value: "" },
                          ...companiesList.map((opt) => ({
                            label: opt.name,
                            value: opt.id,
                          })),
                        ]}
                        onSelect={(val) =>
                          handleSelectFilter("sub_tenant", val)
                        }
                      />
                    </div>
                  </Th>
                )}

                {/* Action Column */}
                <Th className="py-2">
                  <div className="flex flex-col gap-1.5 pb-1 relative">
                    <span className="text-[10px] font-bold text-gray-500">
                      {t("action")}
                    </span>
                    <CustomSelect
                      size="sm"
                      className="w-full min-w-[120px]"
                      value={filters.action || ""}
                      placeholder={t("all") || "All"}
                      options={[
                        { label: t("all") || "All", value: "" },
                        ...ACTION_OPTIONS.map((opt) => ({
                          label: t(opt.labelKey) || opt.value,
                          value: opt.value,
                        })),
                      ]}
                      onSelect={(val) => handleSelectFilter("action", val)}
                    />
                  </div>
                </Th>

                {/* Channel Column */}
                <Th className="py-2">
                  <div className="flex flex-col gap-1.5 pb-1 relative">
                    <span className="text-[10px] font-bold text-gray-500">
                      {t("channel")}
                    </span>
                    <CustomSelect
                      size="sm"
                      className="w-full min-w-[120px]"
                      value={filters.channel || ""}
                      placeholder={t("all") || "All"}
                      options={[
                        { label: t("all") || "All", value: "" },
                        ...CHANNEL_OPTIONS.map((opt) => ({
                          label: t(opt.labelKey) || opt.value,
                          value: opt.value,
                        })),
                      ]}
                      onSelect={(val) => handleSelectFilter("channel", val)}
                    />
                  </div>
                </Th>

                {/* Status Column */}
                <Th className="py-2">
                  <div className="flex flex-col gap-1.5 pb-1 relative">
                    <span className="text-[10px] font-bold text-gray-500">
                      {t("status")}
                    </span>
                    <CustomSelect
                      size="sm"
                      className="w-full min-w-[120px]"
                      value={filters.status || ""}
                      placeholder={t("all") || "All"}
                      options={[
                        { label: t("all") || "All", value: "" },
                        ...STATUS_OPTIONS.map((opt) => ({
                          label: t(opt.labelKey) || opt.value,
                          value: opt.value,
                        })),
                      ]}
                      onSelect={(val) => handleSelectFilter("status", val)}
                    />
                  </div>
                </Th>

                {/* Details Column */}
                <Th className="py-2 w-[20%]">
                  <div className="flex flex-col gap-1.5 pb-1 relative">
                    <span className="text-[10px] font-bold text-gray-500">
                      {t("details")}
                    </span>
                    <CustomSelect
                      size="sm"
                      className="w-full max-w-[280px]"
                      value={filters.details || ""}
                      placeholder={t("all") || "All"}
                      options={[
                        { label: t("all") || "All", value: "" },
                        ...(detailsList || []).map((item) => ({
                          label: t(item as TranslationKeys) || item,
                          value: item,
                        })),
                      ]}
                      onSelect={(val) => handleSelectFilter("details", val)}
                    />
                  </div>
                  {/* <div className="flex flex-col gap-1.5 pb-1">
                    <span className="text-[10px] font-bold text-gray-500">
                      {t("details")}
                    </span>
                    <input
                      className="w-full min-w-0 bg-white dark:bg-brand-darkest border border-gray-200 dark:border-gray-700 rounded-[1px] h-7 text-[10px] px-2 focus:outline-none focus:border-brand-dark "
                      placeholder={t("filter_placeholder_admin") || "Filter..."}
                      onChange={(e) => handleTextFilter("details", e.target.value)}
                    />
                  </div> */}
                </Th>
              </Tr>
            </Thead>
            <Tbody className="tour-step-logs-table">
              {isLoading &&
                logs.length === 0 &&
                Array(5)
                  .fill(null)
                  .map((_, idx) => (
                    <Tr key={`skeleton-row-${idx}`}>
                      <Td className="whitespace-nowrap text-xs text-gray-500 w-[15%]">
                        2026-06-18 18:00:00
                      </Td>
                      <Td>
                        <div>
                          <div className="font-medium">INV-2026-0001</div>
                          <div className="text-xs text-gray-500">
                            Invoice.pdf
                          </div>
                        </div>
                      </Td>
                      <Td className="font-medium">Company Name</Td>
                      <Td className="font-medium">Customer Name</Td>
                      <Td>
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded-full bg-gray-200" />
                          <span className="font-medium">Initiated</span>
                        </div>
                      </Td>
                      <Td>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-widest bg-gray-100 text-gray-600">
                          EMAIL
                        </span>
                      </Td>
                      <Td>
                        <span className="px-2 py-1 rounded text-[10px] font-bold tracking-widest bg-gray-50 text-gray-700">
                          Success
                        </span>
                      </Td>
                      <Td className="text-gray-600 dark:text-gray-400 max-w-md truncate">
                        Placeholder details about transaction log
                      </Td>
                    </Tr>
                  ))}
              {!isLoading && logs.length === 0 && (
                <Tr className="hover:bg-transparent dark:hover:bg-transparent">
                  <Td colSpan={8} className="bg-white dark:bg-brand-card-dark">
                    <EmptyTableState
                      title={t("no_records_found") || "No logs found"}
                    />
                  </Td>
                </Tr>
              )}
              {logs.map((log, idx) => {
                const channelValue = log.outbound_service || "-";
                const actionValue =
                  log.action?.trim() || log.process?.trim() || "";
                const detailsValue = log.details || log.message || "—";
                const formattedDetails = (() => {
                  if (!detailsValue || detailsValue === "—")
                    return detailsValue;
                  const key = detailsValue.toLowerCase();
                  const translated = t(key as any);
                  // t() returns the key itself when no translation is found
                  if (translated && translated !== key) return translated;
                  // Fallback: remove underscores, capitalize each word
                  return key
                    .split("_")
                    .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
                    .join(" ");
                })();
                return (
                  <Tr
                    key={log.guid || log.uniqueid || idx}
                    className="hover:bg-gray-50 dark:hover:bg-brand-card-dark "
                  >
                    {/* Timestamp */}
                    <Td className="whitespace-nowrap text-xs text-gray-500 w-[15%]">
                      {formatTimestamp(log.timestamp)}
                    </Td>

                    {/* Document */}
                    <Td>
                      <div className="w-full block">
                        <div className="font-medium break-all">
                          {log.document_number || "—"}
                        </div>
                        <div className="text-xs text-gray-500 break-words">
                          {log.filename || "Invoice"}
                        </div>
                      </div>
                    </Td>

                    {/* Company */}
                    {isAdmin && (
                      <Td className="font-medium max-w-[150px]">
                        {(() => {
                          const subTenantName = log.sub_tenant
                            ? (companyMap[log.sub_tenant] ?? log.sub_tenant)
                            : null;
                          return subTenantName && subTenantName.length > 20 ? (
                            <PortalTooltip
                              content={
                                <>
                                  <div className="flex items-center gap-2 mb-0.5">
                                    <div className="w-6 h-6 rounded-md bg-gray-50 dark:bg-brand-border-dark border border-gray-100 dark:border-brand-border-gray flex items-center justify-center text-brand-dark shrink-0">
                                      <Info size={12} />
                                    </div>
                                    <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300 tracking-widest drop-shadow-sm">
                                      {t("customer")}
                                    </span>
                                  </div>
                                  <p className="text-brand-text dark:text-gray-400 text-xs leading-relaxed whitespace-pre-wrap">
                                    {subTenantName}
                                  </p>
                                </>
                              }
                            >
                              <div className="truncate w-full block cursor-pointer">
                                {subTenantName}
                              </div>
                            </PortalTooltip>
                          ) : (
                            <div className="truncate w-full block">
                              {subTenantName || "—"}
                            </div>
                          );
                        })()}
                      </Td>
                    )}

                    {/* Action */}
                    <Td>
                      <div className="flex items-center gap-2">
                        {actionValue && getStatusIcon(log.status)}
                        <span className="font-medium">
                          {actionValue
                            ? t(
                                getActionTranslationKey(
                                  actionValue,
                                ) as TranslationKeys,
                              ) || actionValue
                            : "—"}
                        </span>
                      </div>
                    </Td>

                    {/* Channel */}
                    <Td>
                      {channelValue ? (
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-widest bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400`}
                        >
                          {t(
                            getChannelTranslationKey(
                              channelValue,
                            ) as TranslationKeys,
                          ) || channelValue}
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </Td>

                    {/* Status Badge */}
                    <Td>{getLogStatusBadge(log.status)}</Td>

                    {/* Details */}
                    <Td className="text-gray-600 dark:text-gray-400 max-w-[200px] xl:max-w-xs">
                      {detailsValue &&
                      detailsValue !== "—" &&
                      formattedDetails.length > 25 ? (
                        <PortalTooltip
                          content={
                            <>
                              <div className="flex items-center gap-2 mb-0.5">
                                <div className="w-6 h-6 rounded-md bg-gray-50 dark:bg-brand-border-dark border border-gray-100 dark:border-brand-border-gray flex items-center justify-center text-brand-dark shrink-0">
                                  <Info size={12} />
                                </div>
                                <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300 tracking-widest drop-shadow-sm">
                                  {t("details")}
                                </span>
                              </div>
                              <p className="text-brand-text dark:text-gray-400 text-xs leading-relaxed whitespace-pre-wrap">
                                {formattedDetails}
                              </p>
                            </>
                          }
                        >
                          <div className="truncate w-full block cursor-pointer">
                            {formattedDetails}
                          </div>
                        </PortalTooltip>
                      ) : (
                        <div className="truncate w-full block">
                          {formattedDetails}
                        </div>
                      )}
                    </Td>
                  </Tr>
                );
              })}
            </Tbody>
          </Table>
        </div>

        <div className="px-6 py-4 border-t border-gray-200 dark:border-brand-secondary-dark flex items-center justify-between gap-2 bg-gray-50/50 dark:bg-brand-text">
          <div className="text-[10px] font-bold text-gray-400 tracking-widest">
            {pagination ? (
              <>
                {t("showing")}{" "}
                {pagination.total_entries > 0
                  ? (currentPage - 1) * limit + 1
                  : 0}
                -{Math.min(currentPage * limit, pagination.total_entries)}{" "}
                {t("of")} {pagination.total_entries} {t("entries")}
              </>
            ) : (
              <>
                {t("showing")} {logs.length} {t("entries")}
              </>
            )}
          </div>
          <Pagination
            currentPage={currentPage}
            totalPages={pagination?.total_pages ?? 1}
            onPageChange={handlePageChange}
            limit={limit}
            onLimitChange={(v: number) => {
              limitRef.current = v;
              setLimit(v);
            }}
          />
        </div>
      </Card>
    </div>
  );
};

export default Logs;
