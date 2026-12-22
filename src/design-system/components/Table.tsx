import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Archive,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  Send,
  SlidersHorizontal,
} from "lucide-react";
import { cn } from "../utils/cn";
import { table } from "../tokens";
import { normalizeOptions, type SelectOptionInput } from "../utils/options";
import { Tabs, type TabItem } from "./Tabs";

/* ------------------------------------------------------------- primitives */

/** `<table>` in the OctoSuite style. Wrap it in a `Card`/`Panel` (or use `DataTable`) for the frame. */
export function Table({
  className,
  containerClassName,
  ...rest
}: React.ComponentProps<"table"> & { containerClassName?: string }) {
  return (
    <div
      className={cn(
        "w-full overflow-x-auto custom-scrollbar",
        containerClassName,
      )}
    >
      <table
        className={cn("w-full text-left border-collapse", className)}
        {...rest}
      />
    </div>
  );
}

export function Thead({ className, ...rest }: React.ComponentProps<"thead">) {
  return <thead className={cn(table.head, className)} {...rest} />;
}

export function Tbody({ className, ...rest }: React.ComponentProps<"tbody">) {
  return <tbody className={cn(table.body, className)} {...rest} />;
}

export function Tr({
  selected,
  interactive,
  className,
  ...rest
}: React.ComponentProps<"tr"> & { selected?: boolean; interactive?: boolean }) {
  return (
    <tr
      aria-selected={selected || undefined}
      className={cn(
        table.row,
        selected ? table.rowSelected : table.rowHover,
        interactive && "cursor-pointer",
        className,
      )}
      {...rest}
    />
  );
}

export function Th({ className, ...rest }: React.ComponentProps<"th">) {
  return <th scope="col" className={cn(table.th, className)} {...rest} />;
}

export function Td({ className, ...rest }: React.ComponentProps<"td">) {
  return <td className={cn(table.td, className)} {...rest} />;
}

/* ---------------------------------------------------------- cell helpers */

/** Name + secondary line (id, e-mail, date …), as in the admin's tables. */
export function StackedCell({
  primary,
  secondary,
  initials,
  onPrimaryClick,
  primaryClassName,
}: {
  primary: React.ReactNode;
  secondary?: React.ReactNode;
  /** Small prefix before the secondary line, e.g. the user's initials. */
  initials?: string;
  /** Makes the primary text a link-style button (the row click is not triggered). */
  onPrimaryClick?: (e: React.MouseEvent) => void;
  primaryClassName?: string;
}) {
  const primaryCls = cn(
    "text-[13px] font-medium text-brand-text dark:text-white",
    primaryClassName,
  );
  return (
    <div className="flex flex-col">
      {onPrimaryClick ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPrimaryClick(e);
          }}
          className={cn(
            primaryCls,
            "text-left hover:text-brand-medium dark:hover:text-brand-light-green cursor-pointer transition-colors",
          )}
        >
          {primary}
        </button>
      ) : (
        <span className={primaryCls}>{primary}</span>
      )}
      {secondary !== undefined && secondary !== null && (
        <div className="flex items-center gap-1.5 mt-0.5">
          {initials && (
            <span className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 tabular-nums">
              {initials}
            </span>
          )}
          <span className="text-[11px] text-gray-500 dark:text-gray-400 tabular-nums">
            {secondary}
          </span>
        </div>
      )}
    </div>
  );
}

/** Icon + small label, e.g. a channel (`<IconCell icon={<BrandLogo …/>} label="eBill" />`). */
export function IconCell({
  icon,
  label,
}: {
  icon: React.ReactNode;
  label: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      {icon}
      <span className="text-[11px] font-medium text-gray-600 dark:text-gray-300">
        {label}
      </span>
    </span>
  );
}

export type StatusCellVariant = "success" | "error" | "warning" | "neutral";

/** Status text with icon, as in the admin's tables. `neutral` renders a small tag. */
export function StatusCell({
  variant,
  label,
}: {
  variant: StatusCellVariant;
  label: React.ReactNode;
}) {
  if (variant === "neutral") {
    return (
      <span className="inline-block text-[10px] font-semibold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-[#222222] border border-gray-200/70 dark:border-[#2E2E2E] px-2 py-0.5 rounded-[3px] whitespace-nowrap">
        {label}
      </span>
    );
  }
  const styles = {
    success: "text-emerald-700 dark:text-emerald-400",
    error: "text-red-600 dark:text-red-400",
    warning: "text-amber-600 dark:text-amber-400",
  }[variant];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-[11px] font-semibold whitespace-nowrap",
        styles,
      )}
    >
      {variant === "success" ? (
        <Check size={12} strokeWidth={3} aria-hidden />
      ) : (
        <AlertCircle size={12} strokeWidth={2.5} aria-hidden />
      )}
      {label}
    </span>
  );
}

/* -------------------------------------------------------------- EmptyState */

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  /** `compact` for inside tables/cards, `full` for a whole page area. */
  size?: "compact" | "full";
  className?: string;
}

/** Same look as the library EmptyTableState that the admin tables show. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  size = "compact",
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center px-8",
        size === "full" ? "min-h-[400px] h-full py-16" : "py-16",
        className,
      )}
    >
      <div className="mb-6 flex items-center justify-center text-brand-dark dark:text-brand-bright">
        {icon ?? <Archive size={40} strokeWidth={1.5} aria-hidden />}
      </div>
      <p className="text-lg font-bold text-brand-text dark:text-white tracking-tight">
        {title}
      </p>
      {description && (
        <p className="mt-3 text-xs text-gray-500 dark:text-gray-400 max-w-sm leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-8">{action}</div>}
    </div>
  );
}

/* -------------------------------------------------------------- Pagination */

export interface PaginationLabels {
  rows?: string;
  previous?: string;
  next?: string;
  goTo?: string;
  go?: string;
  /** Footer text of DataTable. Receives from, to, total. */
  range?: (from: number, to: number, total: number) => string;
}

export interface PaginationProps {
  /** 1-based current page. */
  page: number;
  onPageChange: (page: number) => void;
  /** Either `totalPages`, or `total` + `pageSize`. */
  totalPages?: number;
  total?: number;
  pageSize?: number;
  /** Shows the rows-per-page select when given. */
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  /** Shows a "Go to page" box. */
  showGoTo?: boolean;
  /** Called when "Go to page" gets a page that does not exist. */
  onInvalidPage?: (value: string) => void;
  labels?: PaginationLabels;
  className?: string;
}

/** Same page list as the library's components/Pagination: at most 5 numbers plus ends. */
const pageList = (page: number, pages: number): (number | "…")[] => {
  if (pages <= 5) return Array.from({ length: pages }, (_, i) => i + 1);
  if (page <= 3) return [1, 2, 3, 4, "…", pages];
  if (page >= pages - 2)
    return [1, "…", pages - 3, pages - 2, pages - 1, pages];
  return [1, "…", page - 1, page, page + 1, "…", pages];
};

/** Page controls, styled like the library's components/Pagination. */
export function Pagination({
  page,
  onPageChange,
  totalPages,
  total,
  pageSize = 10,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50, 100],
  showGoTo,
  onInvalidPage,
  labels = {},
  className,
}: PaginationProps) {
  const [goTo, setGoTo] = useState("");
  const pages = Math.max(1, totalPages ?? Math.ceil((total ?? 0) / pageSize));
  const l = {
    rows: "Rows",
    previous: "Previous",
    next: "Next",
    goTo: "Go to page",
    go: "Go",
    ...labels,
  };

  const submitGoTo = () => {
    const n = Number.parseInt(goTo, 10);
    if (Number.isNaN(n) || n < 1 || n > pages) onInvalidPage?.(goTo);
    else {
      onPageChange(n);
      setGoTo("");
    }
  };

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-1 text-sm select-none",
        className,
      )}
    >
      {onPageSizeChange && (
        <label className="flex items-center gap-2 border-r border-gray-200 dark:border-gray-700 pr-3 mr-1 text-xs text-gray-500 whitespace-nowrap">
          {l.rows}
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className={cn(table.pageField, "px-1.5 cursor-pointer")}
          >
            {pageSizeOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      )}
      <nav aria-label="Pagination" className="flex items-center gap-1">
        <button
          type="button"
          className={table.pageNav}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={12} aria-hidden /> {l.previous}
        </button>
        <div className="flex items-center gap-1 mx-2">
          {pageList(page, pages).map((p, i) =>
            p === "…" ? (
              <span
                key={`gap-${i}`}
                aria-hidden
                className="px-1 text-gray-400 text-xs tracking-widest leading-none"
              >
                ···
              </span>
            ) : (
              <button
                key={p}
                type="button"
                aria-current={p === page ? "page" : undefined}
                onClick={() => onPageChange(p)}
                className={cn(
                  table.pageNumber,
                  p === page ? table.pageActive : table.pageIdle,
                )}
              >
                {p}
              </button>
            ),
          )}
        </div>
        <button
          type="button"
          className={table.pageNav}
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
        >
          {l.next} <ChevronRight size={12} aria-hidden />
        </button>
      </nav>
      {showGoTo && (
        <form
          className="flex items-center gap-1 ml-2 pl-2 border-l border-gray-200 dark:border-gray-700"
          onSubmit={(e) => {
            e.preventDefault();
            submitGoTo();
          }}
        >
          <input
            inputMode="numeric"
            aria-label={l.goTo}
            placeholder={l.goTo}
            value={goTo}
            onChange={(e) => setGoTo(e.target.value.replace(/\D/g, ""))}
            className={cn(table.pageField, "w-[100px]")}
          />
          <button
            type="submit"
            aria-label={l.go}
            disabled={!goTo}
            className={cn(
              table.pageField,
              "w-7 px-0 flex items-center justify-center cursor-pointer text-gray-500 hover:text-brand-dark dark:text-gray-400 disabled:opacity-40 disabled:cursor-not-allowed",
            )}
          >
            <Send size={12} aria-hidden />
          </button>
        </form>
      )}
    </div>
  );
}

/* --------------------------------------------------------------- DataTable */

export type SortDirection = "asc" | "desc";
export interface SortState {
  key: string;
  direction: SortDirection;
}

/** Filter shown under a column header (the admin's filter row). */
export type ColumnFilter =
  | { type: "text"; placeholder?: string; ariaLabel?: string }
  | {
      type: "select";
      options: SelectOptionInput[];
      /** Label of the empty option. Default "All". */
      allLabel?: string;
      ariaLabel?: string;
    }
  | {
      type: "custom";
      render: (
        value: string,
        onChange: (value: string) => void,
      ) => React.ReactNode;
    };

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  /** Cell content. Defaults to `row[key]`. */
  cell?: (row: T, index: number) => React.ReactNode;
  sortable?: boolean;
  /** Value used for client-side sorting. Defaults to `row[key]`. */
  sortValue?: (row: T) => string | number | null | undefined;
  /** Filter control under the header. */
  filter?: ColumnFilter;
  /** Key in `filters` for this column. Defaults to `key`. */
  filterKey?: string;
  /** Text used for client-side filtering and search. Defaults to `sortValue`, then `row[key]`. */
  filterValue?: (row: T) => string | number | null | undefined;
  align?: "left" | "center" | "right";
  width?: string | number;
  /** Numbers with equal widths (amounts, ids, dates). */
  tabular?: boolean;
  /** Classes for the cells. */
  className?: string;
  headerClassName?: string;
}

export interface DataTableTab {
  id: string;
  label: React.ReactNode;
  count?: number;
}

/** What to show when there are no rows: a node, or the parts of the default empty state. */
export type DataTableEmpty =
  | React.ReactNode
  | {
      title?: React.ReactNode;
      description?: React.ReactNode;
      action?: React.ReactNode;
    };

export interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  /** Unique row id. Defaults to `row.id`. */
  getRowId?: (row: T) => string;
  loading?: boolean;
  /** Number of skeleton rows while loading. Default 6. */
  loadingRows?: number;
  /** Shown when there are no rows. */
  empty?: DataTableEmpty;
  onRowClick?: (row: T) => void;
  rowClassName?: (row: T, index: number) => string | undefined;

  /* toolbar */
  /** Segmented tabs on the left of the toolbar (status filters, views). */
  tabs?: DataTableTab[];
  activeTab?: string;
  onTabChange?: (id: string) => void;
  /** Free content on the left of the toolbar (when there are no tabs). */
  toolbar?: React.ReactNode;
  /** Buttons on the right of the toolbar (Export, Add …). */
  toolbarActions?: React.ReactNode;
  /** Show the search box. Controlled with `search` + `onSearchChange`, otherwise searched in the browser. */
  searchable?: boolean;
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  /** Refresh button. */
  onRefresh?: () => void;
  refreshing?: boolean;

  /* column filters — controlled when `filters` is passed (server-side), otherwise filtered in the browser */
  filters?: Record<string, string>;
  onFilterChange?: (key: string, value: string) => void;
  /** Filter row visibility. Controlled with `onShowFiltersChange`; default visible. */
  showFilters?: boolean;
  onShowFiltersChange?: (visible: boolean) => void;

  /* selection */
  selectable?: boolean;
  selectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  isRowSelectable?: (row: T) => boolean;

  /* sorting — controlled when `sort` is passed (server-side), otherwise sorted in the browser */
  sort?: SortState | null;
  onSortChange?: (sort: SortState | null) => void;
  defaultSort?: SortState | null;

  /* paging — server-side when `total` is passed (rows = current page), otherwise paged in the browser */
  page?: number;
  pageSize?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  defaultPageSize?: number;
  pageSizeOptions?: number[];
  /** Shows "Go to page" in the footer. */
  showGoTo?: boolean;
  onInvalidPage?: (value: string) => void;
  /** Hide the footer (range text + pagination). */
  hidePagination?: boolean;
  paginationLabels?: PaginationLabels;
  /** Word after the count in the footer: "Showing 1 to 10 of 42 {itemLabel}". Default "entries". */
  itemLabel?: string;

  /** Tighter rows. */
  dense?: boolean;
  /** Draw the outer border and radius (default true). Set false when inside a Panel. */
  bordered?: boolean;
  className?: string;
  /** Classes for the scroll area around the table, e.g. "min-h-[400px]" as on admin list pages. */
  bodyClassName?: string;
  "aria-label"?: string;
}

const alignClass = (a?: "left" | "center" | "right") =>
  a === "right" ? "text-right" : a === "center" ? "text-center" : "text-left";

/** Text of a cell for search/filters: filterValue, then sortValue, then row[key]. */
function valueOf<T>(c: Column<T> | undefined, r: T, key: string): unknown {
  if (c?.filterValue) return c.filterValue(r);
  if (c?.sortValue) return c.sortValue(r);
  return (r as Record<string, unknown>)[key];
}

const textOf = (v: unknown) =>
  v === null || v === undefined ? "" : String(v).toLowerCase();

function TableCheckbox({
  indeterminate,
  ...rest
}: React.ComponentProps<"input"> & { indeterminate?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = !!indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-checked={indeterminate ? "mixed" : undefined}
      className={table.checkbox}
      {...rest}
    />
  );
}

const isEmptyParts = (
  v: DataTableEmpty,
): v is {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
} =>
  !!v &&
  typeof v === "object" &&
  !React.isValidElement(v) &&
  !Array.isArray(v) &&
  ("title" in v || "description" in v || "action" in v);

/**
 * The OctoSuite list table: toolbar (tabs, search, filter toggle, refresh, actions),
 * column filters, sorting, selection, loading skeleton, empty state and a
 * "Showing x to y of n" footer with pagination.
 *
 * Works fully in the browser, or server-side: pass `total` (paging), `sort` (sorting),
 * `filters` and `search` (filtering) and the matching handlers.
 */
export function DataTable<T>({
  columns,
  rows,
  getRowId = (row) => String((row as { id?: unknown }).id),
  loading,
  loadingRows = 6,
  empty,
  onRowClick,
  rowClassName,
  tabs,
  activeTab,
  onTabChange,
  toolbar,
  toolbarActions,
  searchable,
  search: searchProp,
  onSearchChange,
  searchPlaceholder = "Search...",
  onRefresh,
  refreshing,
  filters: filtersProp,
  onFilterChange,
  showFilters: showFiltersProp,
  onShowFiltersChange,
  selectable,
  selectedIds = [],
  onSelectionChange,
  isRowSelectable = () => true,
  sort: sortProp,
  onSortChange,
  defaultSort = null,
  page: pageProp,
  pageSize: pageSizeProp,
  total,
  onPageChange,
  onPageSizeChange,
  defaultPageSize = 10,
  pageSizeOptions,
  showGoTo,
  onInvalidPage,
  hidePagination,
  paginationLabels,
  itemLabel = "entries",
  dense,
  bordered = true,
  className,
  bodyClassName,
  "aria-label": ariaLabel,
}: DataTableProps<T>) {
  const serverPaged = total !== undefined;
  const [innerSort, setInnerSort] = useState<SortState | null>(defaultSort);
  const [innerPage, setInnerPage] = useState(1);
  const [innerPageSize, setInnerPageSize] = useState(defaultPageSize);
  const [innerSearch, setInnerSearch] = useState("");
  const [innerFilters, setInnerFilters] = useState<Record<string, string>>({});
  const [innerShowFilters, setInnerShowFilters] = useState(true);

  const sort = sortProp !== undefined ? sortProp : innerSort;
  const search = searchProp ?? innerSearch;
  const filters = filtersProp ?? innerFilters;
  const showFilters = showFiltersProp ?? innerShowFilters;
  const hasFilters = columns.some((c) => c.filter);
  const pageSize = pageSizeProp ?? innerPageSize;

  // Browser-side search and column filters (skipped when the server filters).
  const filtered = useMemo(() => {
    if (serverPaged) return rows;
    const q = searchProp === undefined ? innerSearch.trim().toLowerCase() : "";
    const active =
      filtersProp === undefined
        ? Object.entries(innerFilters).filter(([, v]) => v !== "")
        : [];
    if (!q && active.length === 0) return rows;
    return rows.filter((r) => {
      if (q && !columns.some((c) => textOf(valueOf(c, r, c.key)).includes(q)))
        return false;
      return active.every(([key, v]) => {
        const c = columns.find((col) => (col.filterKey ?? col.key) === key);
        const cell = textOf(valueOf(c, r, c?.key ?? key));
        return c?.filter?.type === "select"
          ? cell === v.toLowerCase()
          : cell.includes(v.toLowerCase());
      });
    });
  }, [
    rows,
    columns,
    serverPaged,
    searchProp,
    innerSearch,
    filtersProp,
    innerFilters,
  ]);

  const sorted = useMemo(() => {
    if (!sort || sortProp !== undefined) return filtered; // controlled sort: rows come sorted from the server
    const col = columns.find((c) => c.key === sort.key);
    const get = (r: T) =>
      col?.sortValue
        ? col.sortValue(r)
        : (r as Record<string, unknown>)[sort.key];
    return [...filtered].sort((a, b) => {
      const x = get(a) as string | number | null | undefined;
      const y = get(b) as string | number | null | undefined;
      if (x == null && y == null) return 0;
      if (x == null) return 1;
      if (y == null) return -1;
      const cmp =
        typeof x === "number" && typeof y === "number"
          ? x - y
          : String(x).localeCompare(String(y), undefined, { numeric: true });
      return sort.direction === "asc" ? cmp : -cmp;
    });
  }, [filtered, sort, sortProp, columns]);

  const totalRows = serverPaged ? total! : sorted.length;
  const pages = Math.max(1, Math.ceil(totalRows / pageSize));
  const page = Math.min(pageProp ?? innerPage, pages);
  const visible = serverPaged
    ? sorted
    : sorted.slice((page - 1) * pageSize, page * pageSize);
  const selectableIds = visible.filter(isRowSelectable).map(getRowId);
  const allSelected =
    selectableIds.length > 0 &&
    selectableIds.every((id) => selectedIds.includes(id));
  const someSelected = selectableIds.some((id) => selectedIds.includes(id));

  const changeSort = (key: string) => {
    const next: SortState | null =
      sort?.key !== key
        ? { key, direction: "asc" }
        : sort.direction === "asc"
          ? { key, direction: "desc" }
          : null;
    if (sortProp === undefined) setInnerSort(next);
    onSortChange?.(next);
  };
  const changePage = (p: number) => {
    if (pageProp === undefined) setInnerPage(p);
    onPageChange?.(p);
  };
  const changePageSize = (s: number) => {
    if (pageSizeProp === undefined) setInnerPageSize(s);
    changePage(1);
    onPageSizeChange?.(s);
  };
  const changeSearch = (v: string) => {
    if (searchProp === undefined) setInnerSearch(v);
    if (!serverPaged && pageProp === undefined) setInnerPage(1);
    onSearchChange?.(v);
  };
  const changeFilter = (key: string, v: string) => {
    if (filtersProp === undefined) setInnerFilters((f) => ({ ...f, [key]: v }));
    if (!serverPaged && pageProp === undefined) setInnerPage(1);
    onFilterChange?.(key, v);
  };
  const toggleFilters = () => {
    if (showFiltersProp === undefined) setInnerShowFilters((s) => !s);
    onShowFiltersChange?.(!showFilters);
  };
  const toggleAll = () =>
    onSelectionChange?.(
      allSelected
        ? selectedIds.filter((id) => !selectableIds.includes(id))
        : Array.from(new Set([...selectedIds, ...selectableIds])),
    );
  const toggleRow = (id: string) =>
    onSelectionChange?.(
      selectedIds.includes(id)
        ? selectedIds.filter((x) => x !== id)
        : [...selectedIds, id],
    );

  const tdPad = dense ? table.tdDense : undefined;
  const colSpan = columns.length + (selectable ? 1 : 0);
  const showSearch = searchable || onSearchChange !== undefined;
  const hasToolbar =
    !!tabs?.length ||
    !!toolbar ||
    !!toolbarActions ||
    showSearch ||
    hasFilters ||
    !!onRefresh;
  const from = totalRows === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(totalRows, page * pageSize);
  const range =
    paginationLabels?.range ??
    ((f: number, t: number, n: number) =>
      `Showing ${f} to ${t} of ${n} ${itemLabel}`);

  const renderFilter = (c: Column<T>) => {
    const key = c.filterKey ?? c.key;
    const value = filters[key] ?? "";
    const label =
      typeof c.header === "string" ? `Filter ${c.header}` : `Filter ${c.key}`;
    const f = c.filter!;
    if (f.type === "custom")
      return f.render(value, (v) => changeFilter(key, v));
    if (f.type === "select")
      return (
        <select
          value={value}
          aria-label={f.ariaLabel ?? label}
          onChange={(e) => changeFilter(key, e.target.value)}
          className={cn(table.filterInput, "px-2 cursor-pointer")}
        >
          <option value="">{f.allLabel ?? "All"}</option>
          {normalizeOptions(f.options).map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </select>
      );
    return (
      <input
        type="text"
        value={value}
        aria-label={f.ariaLabel ?? label}
        placeholder={f.placeholder ?? "Filter..."}
        onChange={(e) => changeFilter(key, e.target.value)}
        className={table.filterInput}
      />
    );
  };

  return (
    <div
      className={cn(bordered ? table.container : "overflow-hidden", className)}
    >
      {hasToolbar && (
        <div className={table.toolbar}>
          {tabs?.length ? (
            <Tabs
              variant="segmented"
              items={tabs.map((t): TabItem => ({
                id: t.id,
                label: t.label,
                count: t.count,
              }))}
              value={activeTab ?? tabs[0].id}
              onChange={(id) => onTabChange?.(id)}
              aria-label={ariaLabel ? `${ariaLabel} views` : undefined}
            />
          ) : (
            <div className="min-w-0">{toolbar}</div>
          )}
          <div className="flex items-center gap-2.5 flex-wrap">
            {showSearch && (
              <div className="relative group">
                <Search
                  size={14}
                  aria-hidden
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 group-focus-within:text-brand-medium transition-colors pointer-events-none"
                />
                <input
                  type="search"
                  aria-label={searchPlaceholder}
                  placeholder={searchPlaceholder}
                  value={search}
                  onChange={(e) => changeSearch(e.target.value)}
                  className={table.search}
                />
              </div>
            )}
            {hasFilters && (
              <button
                type="button"
                onClick={toggleFilters}
                aria-pressed={showFilters}
                aria-label="Toggle column filters"
                title="Toggle column filters"
                className={cn(
                  table.toolbarButton,
                  !showFilters && "bg-white dark:bg-[#151515] text-gray-400",
                )}
              >
                <SlidersHorizontal size={14} aria-hidden />
              </button>
            )}
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                aria-label="Refresh table"
                title="Refresh"
                className={table.toolbarButton}
              >
                <RefreshCw
                  size={14}
                  aria-hidden
                  className={refreshing ? "animate-spin" : undefined}
                />
              </button>
            )}
            {toolbarActions && (
              <>
                {(showSearch || hasFilters || onRefresh) && (
                  <div className="h-5 w-px bg-gray-200 dark:bg-[#2A2A2A] mx-0.5" />
                )}
                {toolbarActions}
              </>
            )}
          </div>
        </div>
      )}
      <Table
        aria-label={ariaLabel}
        aria-busy={loading || undefined}
        containerClassName={bodyClassName}
      >
        <Thead>
          <tr>
            {selectable && (
              <Th className="w-12 text-center align-middle">
                <TableCheckbox
                  aria-label="Select all rows"
                  checked={allSelected}
                  indeterminate={!allSelected && someSelected}
                  disabled={selectableIds.length === 0}
                  onChange={toggleAll}
                />
              </Th>
            )}
            {columns.map((c) => {
              const active = sort?.key === c.key;
              const head = c.sortable ? (
                <button
                  type="button"
                  onClick={() => changeSort(c.key)}
                  className={cn(
                    "inline-flex items-center gap-1 cursor-pointer hover:text-brand-text dark:hover:text-white",
                    active && "text-brand-text dark:text-white",
                  )}
                >
                  {c.header}
                  {active ? (
                    sort!.direction === "asc" ? (
                      <ArrowUp size={12} aria-hidden />
                    ) : (
                      <ArrowDown size={12} aria-hidden />
                    )
                  ) : (
                    <ArrowUpDown size={12} aria-hidden className="opacity-40" />
                  )}
                </button>
              ) : (
                c.header
              );
              return (
                <Th
                  key={c.key}
                  className={cn(alignClass(c.align), c.headerClassName)}
                  style={c.width !== undefined ? { width: c.width } : undefined}
                  aria-sort={
                    active
                      ? sort!.direction === "asc"
                        ? "ascending"
                        : "descending"
                      : c.sortable
                        ? "none"
                        : undefined
                  }
                >
                  {c.filter && showFilters ? (
                    <div className="flex flex-col gap-1.5 pb-0.5">
                      <span>{head}</span>
                      {renderFilter(c)}
                    </div>
                  ) : (
                    <span className="inline-block pb-1">{head}</span>
                  )}
                </Th>
              );
            })}
          </tr>
        </Thead>
        <Tbody>
          {loading ? (
            Array.from({ length: loadingRows }).map((_, i) => (
              <tr key={`loading-${i}`} className="animate-pulse">
                {selectable && (
                  <Td className={cn("text-center", tdPad)}>
                    <div className="w-4 h-4 mx-auto rounded-[2px] bg-gray-100 dark:bg-[#202020]" />
                  </Td>
                )}
                {columns.map((c) => (
                  <Td key={c.key} className={tdPad}>
                    <div className={table.skeleton} />
                  </Td>
                ))}
              </tr>
            ))
          ) : visible.length === 0 ? (
            <tr>
              <td
                colSpan={colSpan}
                className="bg-gray-50/40 dark:bg-brand-card-dark"
              >
                {empty === undefined || isEmptyParts(empty) ? (
                  <EmptyState
                    className="py-24"
                    title={
                      (isEmptyParts(empty) && empty.title) || "No records found"
                    }
                    description={
                      (isEmptyParts(empty) && empty.description) ||
                      "No matching entries were found for the current filters."
                    }
                    action={isEmptyParts(empty) ? empty.action : undefined}
                  />
                ) : (
                  empty
                )}
              </td>
            </tr>
          ) : (
            visible.map((row, index) => {
              const id = getRowId(row);
              const isSelected = selectedIds.includes(id);
              const canSelect = isRowSelectable(row);
              return (
                <Tr
                  key={id}
                  selected={isSelected}
                  interactive={!!onRowClick}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={rowClassName?.(row, index)}
                >
                  {selectable && (
                    <Td
                      className={cn("text-center", tdPad)}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <TableCheckbox
                        aria-label={`Select row ${id}`}
                        checked={isSelected}
                        disabled={!canSelect}
                        onChange={() => toggleRow(id)}
                      />
                    </Td>
                  )}
                  {columns.map((c) => (
                    <Td
                      key={c.key}
                      className={cn(
                        alignClass(c.align),
                        c.tabular && "tabular-nums",
                        tdPad,
                        c.className,
                      )}
                    >
                      {c.cell
                        ? c.cell(row, index)
                        : String((row as Record<string, unknown>)[c.key] ?? "")}
                    </Td>
                  ))}
                </Tr>
              );
            })
          )}
        </Tbody>
      </Table>
      {!hidePagination && (
        <div className={table.footer}>
          <div className={table.footerText}>{range(from, to, totalRows)}</div>
          <Pagination
            page={page}
            total={totalRows}
            pageSize={pageSize}
            onPageChange={changePage}
            onPageSizeChange={onPageSizeChange ? changePageSize : undefined}
            pageSizeOptions={pageSizeOptions}
            showGoTo={showGoTo}
            onInvalidPage={onInvalidPage}
            labels={paginationLabels}
          />
        </div>
      )}
    </div>
  );
}
