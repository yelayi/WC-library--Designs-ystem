import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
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
import { AlertCircle, Info, RefreshCw } from "lucide-react";
import { DateRangeFilter } from "./DateRangeFilter";
import {
  fetchGrafanaLogs,
  GrafanaLogEntry,
  GrafanaPagination,
} from "../services/grafanaApi";
import { fetchCompanies } from "../services/endpoints/cdm";
import { toast } from "./ToastContext";
import { AxiosError } from "axios";
import useFormatTimestamp from "../hooks/useFormatTimestamp";
import { convertLocalToUtc } from "../utils/dateUtils";

// const GRAFANA_LIMIT = 1000;
const GRAFANA_PAGE_SIZE = 15;
/** Debounce delay (ms) for free-text filter inputs */
const DEBOUNCE_MS = 300;

// ---------------------------------------------------------------------------
// Filter state shape — keys map 1-to-1 to API params
// ---------------------------------------------------------------------------
interface FilterState {
  from_date: string;
  to_date: string;
  user: string;
  process: string;
  action: string;
  messagetype: string;
  message: string;
  tenant: string;
  status: string;
  sub_tenant: string;
}

// ---------------------------------------------------------------------------
// Default date range for the initial page-load fetch:
//   from = today − 7 days @ current time   (120 days exceeds Loki's max_query_length)
//   to   = today           @ current time
// Produces the API format: "YYYY-MM-DD HH:mm:ss.000000"
// ---------------------------------------------------------------------------
const toApiDateStr = (d: Date): string => {
  const pad = (n: number, l = 2) => String(n).padStart(l, "0");
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  );
};

// ---------------------------------------------------------------------------
// Static filter options
// ---------------------------------------------------------------------------
export interface FilterOption {
  value: string;
  labelKey: TranslationKeys;
}

 const SERVICE_OPTIONS: FilterOption[] = [
  { value: "channel-configuration", labelKey: "channel_configuration" },
  {
    value: "outbound_channel_configuration",
    labelKey: "outbound_channel_configuration",
  },
  { value: "toggle-entity-status", labelKey: "toggle-entity-status" },
  { value: "process-configuration", labelKey: "process_configuration" },
  { value: "entity-user-identity", labelKey: "entity-user-identity" },
  { value: "customer", labelKey: "customer" },
  { value: "automation-configuration", labelKey: "automation_configuration" },
];

 const ACTION_OPTIONS: FilterOption[] = [
  { value: "CREATE", labelKey: "action_create" },
  { value: "DELETE", labelKey: "action_delete" },
  { value: "UPDATE", labelKey: "action_update" },
];

/** Status values as returned by the API `status` field */
 const STATUS_OPTIONS: FilterOption[] = [
  { value: "INFORMATION", labelKey: "status_information" },
  { value: "SUCCESS", labelKey: "status_success" },
  { value: "REDIRECTION", labelKey: "status_redirection" },
  { value: "CLIENT_ERROR", labelKey: "status_client_error" },
  { value: "TECHNICAL_ERROR", labelKey: "status_technical_error" },
];

const INITIAL_FILTERS: FilterState = {
  from_date: "",
  to_date: "",
  user: "",
  process: "",
  action: "",
  messagetype: "",
  message: "",
  tenant: "",
  status: "",
  sub_tenant: "",
};

// const getActionTranslationKey = (action: string): string =>
//   action.trim() ? `action_${action.trim().toLowerCase()}` : action;
const getStatusTranslationKey = (status: string): string =>
  status.trim() ? `status_${status.trim().toLowerCase()}` : status;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
interface SettingsLogsProps {
  isAdmin?: boolean;
  entityId?: string;
}

const SettingsLogs: React.FC<SettingsLogsProps> = ({
  isAdmin = true,
  entityId,
}) => {
  const { t } = useTranslation();
  // ── Filter state ──────────────────────────────────────────────────────────
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);

  // ── API state ─────────────────────────────────────────────────────────────
  const [logs, setLogs] = useState<GrafanaLogEntry[]>([]);
  const [pagination, setPagination] = useState<GrafanaPagination | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [companiesMap, setCompaniesMap] = useState<Record<string, string>>({});
  const [limit, setLimit] = useState<number>(10);
  const [detailsList, setDetailsList] = useState<string[]>([]);

  const companiesList = useMemo(
    () =>
      Object.entries(companiesMap).map(([id, name]) => ({ id, name })) || [],
    [companiesMap],
  );

  const limitRef = useRef(limit);

  useEffect(() => {
    let isMounted = true;
    const loadAllCompanies = async () => {
      try {
        const response = await fetchCompanies({ limit: 500 });

        if (!isMounted) return;

        const items: any[] = response.data?.data || [];
        const map: Record<string, string> = {};
        items.forEach((c: any) => {
          const name = c.customer_name1 || c.customerName1 || c.name;
          const id = c.id || c.customer_id;
          if (id && name) {
            map[id] = name;
          }
        });
        setCompaniesMap(map);
      } catch (err) {
        console.error("Failed to fetch companies for mapping:", err);
      }
    };
    loadAllCompanies();

    return () => {
      isMounted = false;
    };
  }, []);

  // Ref to track in-flight cancellation
  const cancelledRef = useRef(false);

  // ── Fetch function ────────────────────────────────────────────────────────
  const loadLogs = useCallback(
    async (activeFilters: FilterState, page: number) => {
      cancelledRef.current = false;
      setIsLoading(true);
      setFetchError(null);

      try {
        const response = await fetchGrafanaLogs({
          limit: limitRef.current,
          page,
          page_size: GRAFANA_PAGE_SIZE,
          ...Object.fromEntries(
            Object.entries(activeFilters).filter(([, v]) => v),
          ),
          ...(activeFilters.from_date
            ? { from_date: convertLocalToUtc(activeFilters.from_date) }
            : {}),
          ...(activeFilters.to_date
            ? { to_date: convertLocalToUtc(activeFilters.to_date) }
            : {}),
          ...(!isAdmin && entityId ? { sub_tenant: entityId } : {}),
        });

        if (!cancelledRef.current) {
          const allDetails = (response.results ?? [])
            .map((log) => log.message)
            .filter((msg): msg is string => Boolean(msg && msg.trim() !== ""));
          const uniqueDetails = [...new Set(allDetails)];
          setDetailsList(uniqueDetails);
          setLogs(response.results ?? []);
          setPagination(response.pagination ?? null);
        }
      } catch (err: any) {
        if (!cancelledRef.current) {
          console.error("[SettingsLogs] Failed to fetch Grafana logs:", err);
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

  // ── Initial load ──────────────────────────────────────────────────────────
  useEffect(() => {
    loadLogs(INITIAL_FILTERS, 1);
    return () => {
      cancelledRef.current = true;
    };
  }, [loadLogs]);

  // ── Debounced re-fetch on filter/page change ──────────────────────────────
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
    [loadLogs],
  );

  // ── Page change (re-fetch immediately with current filters) ───────────────
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    triggerFetch(filters, page, true);
  };

  // ── Text filter change (debounced) ────────────────────────────────────────
  const handleTextFilter = (key: keyof FilterState, value: string) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    setCurrentPage(1);
    triggerFetch(next, 1, false);
  };

  // ── Select filter change (immediate) ─────────────────────────────────────
  const handleSelectFilter = (key: keyof FilterState, value: string) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    setCurrentPage(1);
    triggerFetch(next, 1, true);
  };

  // ── Date-range filter (immediate — user clicks Apply in the picker) ───────
  const handleDateRangeFilter = (jsonValue: string) => {
    let from_date = "";
    let to_date = "";
    if (jsonValue) {
      try {
        const parsed = JSON.parse(jsonValue);
        from_date = parsed?.from ? toApiDateStr(new Date(parsed.from)) : "";
        to_date = parsed?.to ? toApiDateStr(new Date(parsed.to)) : "";
      } catch {
        /* ignore */
      }
    }
    const next = { ...filters, from_date, to_date };
    setFilters(next);
    setCurrentPage(1);
    triggerFetch(next, 1, true);
  };

  // ── Server-side pagination ────────────────────────────────────────────────
  const totalPages = pagination
    ? pagination.total_pages
    : Math.ceil(logs.length / GRAFANA_PAGE_SIZE);

  const formatTimestamp = useFormatTimestamp();

  // ── Status badge — driven by the `status` string field from the API ────────
  //   SUCCESS / INFORMATION → green
  //   REDIRECTION           → blue
  //   CLIENT_ERROR          → amber
  //   TECHNICAL_ERROR       → red
  //   Falls back to numeric messagetype colouring when status is absent.
  const getStatusBadge = (status: string | null, code: number | null) => {
    let text = "—";
    let classes =
      "bg-gray-50 text-gray-500 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700";

    if (status) {
      const s = status.toUpperCase();
      text = String(t(getStatusTranslationKey(s) as TranslationKeys) || status);
      if (s === "SUCCESS" || s === "INFORMATION") {
        classes =
          "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800";
      } else if (s === "REDIRECTION") {
        classes =
          "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800";
      } else if (s === "CLIENT_ERROR") {
        classes =
          "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800";
      } else if (s === "TECHNICAL_ERROR") {
        classes =
          "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800";
      }
    } else if (code != null) {
      text = String(code);
      if (code >= 200 && code < 300) {
        classes =
          "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800";
      } else if (code >= 400) {
        classes =
          "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800";
      } else {
        classes =
          "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800";
      }
    }

    return text.trim() && text !== "—" ? (
      <span
        className={`px-2 py-1 rounded text-[10px] font-bold tracking-widest border ${classes}`}
      >
        {text}
      </span>
    ) : (
      <span className="text-gray-400">—</span>
    );
  };

  const handleLogMessgae = (message: string) => {
    const messageContentList = message.split(":");

    if (messageContentList.length > 1) {
      const messageContent = messageContentList[1].trim().toLowerCase();
      return `${t(messageContentList[0].toLowerCase())} : ${t(messageContent as TranslationKeys)}`;
    } else {
      return t(message as TranslationKeys);
    }
  };
  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <Card
      className={`p-0 overflow-hidden border-t-4 border-t-brand-dark tour-system-logs ${isLoading ? "skeleton-active" : ""}`}
    >
      <div className="px-6 py-4 border-b border-gray-200 dark:border-brand-secondary-dark bg-white dark:bg-brand-text flex items-center justify-between gap-3">
        <div className="flex justify-between items-center w-full">
          <h3 className="font-bold text-brand-dark dark:text-white text-sm  tracking-widest">
            {t("settings_logs")}
          </h3>

          <button
            className={`h-9 w-9 flex items-center justify-center bg-brand-lightest dark:bg-brand-border-dark hover:text-brand-dark dark:hover:text-white text-gray-500 dark:text-gray-400 rounded-sm hover:transition-colors ${isLoading ? "cursor-not-allowed" : "cursor-pointer"}`}
            title={t("refresh_list") || "Refresh"}
            onClick={() => loadLogs(INITIAL_FILTERS, 1)}
            disabled={isLoading}
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>
      {/* {isLoading && (
          <span className="flex items-center gap-1.5 text-[10px] font-semibold text-brand-dark  tracking-widest">
            <Loader2 size={13} className="animate-spin" />
            {t('loading') || 'Loading…'}
          </span>
        )}
      </div>

      {/* Error banner */}
      {fetchError && (
        <div className="mx-6 mt-4 flex items-center gap-2 px-3 py-2 rounded border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 text-xs text-red-700 dark:text-red-400">
          <AlertCircle size={14} className="shrink-0" />
          <span>{fetchError}</span>
        </div>
      )}

      <div className="overflow-x-auto">
        <Table>
          <Thead>
            <Tr isHeader>
              {/* Timestamp */}
              <Th className="py-2 w-[15%]">
                <div className="flex flex-col gap-1.5 pb-1">
                  <span className="text-[10px] font-bold  text-gray-500">
                    {t("timestamp")}
                  </span>
                  <DateRangeFilter
                    onFilterChange={handleDateRangeFilter}
                    className="bg-white dark:bg-brand-darkest border border-gray-200 dark:border-gray-700 rounded-[1px] h-7 text-[10px] px-2 text-gray-600 dark:text-gray-300"
                  />
                </div>
              </Th>

              {/* User */}
              <Th className="py-2">
                <div className="flex flex-col gap-1.5 pb-1">
                  <span className="text-[10px] font-bold  text-gray-500">
                    {t("user")}
                  </span>
                  <input
                    className="w-full bg-white dark:bg-brand-darkest border border-gray-200 dark:border-gray-700 rounded-[1px] h-7 text-[10px] px-2 focus:outline-none focus:border-brand-dark"
                    placeholder={t("filter_placeholder_admin") || "Filter..."}
                    onChange={(e) => handleTextFilter("user", e.target.value)}
                  />
                </div>
              </Th>

              {/* Company */}
              {isAdmin && (
                <Th className="py-2">
                  <div className="flex flex-col gap-1.5 pb-1 relative">
                    <span className="text-[10px] font-bold text-gray-500">
                      {t("company") || "Company"}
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
                      onSelect={(val) => handleSelectFilter("sub_tenant", val)}
                    />
                  </div>
                </Th>
              )}

              {/* Service */}
              <Th className="py-2">
                <div className="flex flex-col gap-1.5 pb-1 relative">
                  <span className="text-[10px] font-bold text-gray-500">
                    {t("service") || "Service"}
                  </span>
                  <CustomSelect
                    size="sm"
                    className="w-full min-w-[120px]"
                    value={filters.process || ""}
                    placeholder={t("all") || "All"}
                    options={[
                      { label: t("all") || "All", value: "" },
                      ...SERVICE_OPTIONS.map((opt) => ({
                        label: t(opt.labelKey) || opt.value,
                        value: opt.value,
                      })),
                    ]}
                    onSelect={(val) => handleSelectFilter("process", val)}
                  />
                </div>
              </Th>

              {/* Action (was Process — now sourced from log.action) */}
              <Th className="py-2">
                <div className="flex flex-col gap-1.5 pb-1 relative">
                  <span className="text-[10px] font-bold text-gray-500">
                    {t("action") || "Action"}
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

              {/* Status — status select filter */}
              <Th className="py-2">
                <div className="flex flex-col gap-1.5 pb-1 relative">
                  <span className="text-[10px] font-bold text-gray-500">
                    {t("status") || "Status"}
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

              {/* Details */}
              <Th className="py-2">
                <div className="flex flex-col gap-1.5 pb-1 relative">
                  <span className="text-[10px] font-bold text-gray-500">
                    {t("details")}
                  </span>
                  <CustomSelect
                    size="sm"
                    className="w-full max-w-[280px]"
                    value={filters.message || ""}
                    placeholder={t("all") || "All"}
                    options={[
                      { label: t("all") || "All", value: "" },
                      ...(detailsList || []).map((item) => ({
                        label: t(item as TranslationKeys) || item,
                        value: item,
                      })),
                    ]}
                    onSelect={(val) => handleSelectFilter("message", val)}
                  />
                </div>
                {/* <div className="flex flex-col gap-1.5 pb-1">
                  <span className="text-[10px] font-bold  text-gray-500">{t('details') || 'Details'}</span>
                  <input
                    className="w-full bg-white dark:bg-brand-darkest border border-gray-200 dark:border-gray-700 rounded-[1px] h-7 text-[10px] px-2 focus:outline-none focus:border-brand-dark transition-colors"
                    placeholder={t('filter_placeholder_admin') || 'Filter...'}
                    onChange={(e) => handleTextFilter('message', e.target.value)}
                  />
                </div> */}
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {logs.map((log, idx) => (
              <Tr
                key={log.guid || log.uniqueid || idx}
                className="hover:bg-gray-50 dark:hover:bg-brand-card-dark transition-colors"
              >
                <Td className="whitespace-nowrap text-xs text-gray-500 w-[15%]">
                  {formatTimestamp(log.timestamp)}
                </Td>
                <Td className="font-medium">{log.user?.name ?? "—"}</Td>
                {isAdmin && (
                  <Td className="text-gray-600 dark:text-gray-400 font-medium">
                    {log.sub_tenant
                      ? companiesMap[log.sub_tenant] || log.sub_tenant
                      : "—"}
                  </Td>
                )}
                {/* Service = log.process (e.g. "channel-configuration") */}
                <Td className="text-gray-600 dark:text-gray-400">
                  {log.process ? t(log.process as TranslationKeys) : "—"}
                </Td>
                {/* Action = log.action (e.g. "GET") */}
                <Td className="text-gray-600 dark:text-gray-400">
                  {log.action
                    ? t(
                        (log.action?.toLowerCase() ?? "") as TranslationKeys,
                      ).toUpperCase()
                    : "—"}
                </Td>
                {/* Type badge = log.status string, falls back to messagetype */}
                <Td>{getStatusBadge(log.status, log.messagetype)}</Td>
                <Td className="text-gray-600 dark:text-gray-400 max-w-[200px] xl:max-w-xs relative group">
                  {log.message && log.message.length > 25 ? (
                    <PortalTooltip
                      content={
                        <>
                          <div className="flex items-center gap-2 mb-0.5">
                            <div className="w-6 h-6 rounded-md bg-gray-50 dark:bg-brand-border-dark border border-gray-100 dark:border-[#333] flex items-center justify-center text-brand-dark shrink-0">
                              <Info size={12} />
                            </div>
                            <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300 tracking-widest drop-shadow-sm">
                              {t("details") || "Details"}
                            </span>
                          </div>
                          <p className="text-brand-text dark:text-gray-400 text-xs leading-relaxed whitespace-pre-wrap">
                            {handleLogMessgae(log.message)}
                          </p>
                        </>
                      }
                    >
                      <div className="truncate w-full block cursor-pointer">
                        {log.message ? handleLogMessgae(log.message) : "—"}
                      </div>
                    </PortalTooltip>
                  ) : (
                    <div className="truncate w-full block">
                      {log.message ? handleLogMessgae(log.message) : "—"}
                    </div>
                  )}
                </Td>
              </Tr>
            ))}
            {logs.length === 0 && !isLoading && (
              <Tr className="hover:bg-transparent dark:hover:bg-transparent">
                <Td colSpan={8} className="bg-white dark:bg-brand-card-dark">
                  <EmptyTableState
                    title={
                      t("no_records_matching_filters") ||
                      "No logs found matching your filters."
                    }
                  />
                </Td>
              </Tr>
            )}
          </Tbody>
        </Table>
      </div>

      <div className="px-6 py-4 border-t border-gray-200 dark:border-brand-secondary-dark flex items-center justify-between gap-2 bg-gray-50/50 dark:bg-brand-text">
        <div className="text-[10px] font-bold text-gray-400  tracking-widest">
          {pagination ? (
            <>
              {t("showing")}{" "}
              {pagination.total_entries > 0 ? (currentPage - 1) * limit + 1 : 0}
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
          totalPages={totalPages}
          onPageChange={handlePageChange}
          limit={limit}
          onLimitChange={(v: number) => {
            limitRef.current = v;
            setLimit(v);
          }}
        />
      </div>
    </Card>
  );
};

export default SettingsLogs;
