/**
 * Living documentation for the design system. Exposed as `web_component_library/DesignSystemShowcase`.
 * Every demo uses the public API only, so it doubles as copy-paste examples.
 */
import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Bell,
  Building,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  Eye,
  FileText,
  Filter,
  LayoutDashboard,
  Mail,
  Moon,
  Palette,
  Plus,
  Printer,
  Send,
  Settings,
  Sun,
  Trash2,
  Truck,
  Type as TypeIcon,
  Users,
  Zap,
  Boxes,
} from "lucide-react";
import {
  Alert,
  Avatar,
  Badge,
  Breadcrumbs,
  Button,
  ButtonGroup,
  Card,
  Checkbox,
  CircularProgress,
  Combobox,
  ConfirmDialog,
  DataTable,
  Divider,
  EmptyState,
  FileItem,
  FileUpload,
  FormSection,
  IconButton,
  Input,
  Modal,
  PageHeader,
  Pagination,
  Panel,
  ProgressBar,
  Radio,
  RadioGroup,
  SearchInput,
  SegmentedProgress,
  Select,
  SelectionCard,
  Sidebar,
  Skeleton,
  Spinner,
  StatCard,
  StackedCell,
  StatusBadge,
  StatusCell,
  IconCell,
  Steps,
  Switch,
  Table,
  Tabs,
  Tbody,
  Td,
  Textarea,
  Th,
  Thead,
  Tooltip,
  Tr,
  color,
  cn,
  tones,
  type,
  tone,
  type Column,
  type NavSection,
  type SortState,
  type StatusCellVariant,
} from "../index";
import * as Legacy from "../../components/UI";

/* ----------------------------------------------------------------- helpers */

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6 space-y-5">
      <div>
        <h2 className={type.h2}>{title}</h2>
        <p className={cn(type.bodySmall, "mt-1 max-w-3xl")}>{description}</p>
      </div>
      {children}
    </section>
  );
}

function Specimen({
  title,
  code,
  className,
  children,
}: {
  title: string;
  code?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Panel title={title} padding="none" className="min-w-0">
      <div className={cn("p-6", className)}>{children}</div>
      {code && (
        <pre className="px-5 py-3 border-t border-gray-100 dark:border-brand-border-dark bg-brand-light dark:bg-brand-text text-[11px] leading-relaxed text-gray-600 dark:text-gray-400 overflow-x-auto custom-scrollbar">
          <code>{code}</code>
        </pre>
      )}
    </Panel>
  );
}

function Swatch({
  name,
  value,
  token,
  dark,
}: {
  name: string;
  value: string;
  token?: string;
  dark?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(value).catch(() => undefined);
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
      }}
      className="text-left group flex flex-col self-start cursor-pointer"
    >
      <span
        className={cn(
          "block h-16 rounded-[6px] border",
          dark ? "border-white/10" : "border-black/5",
        )}
        style={{ background: value }}
      />
      <span className="flex items-center justify-between mt-2">
        <span className="text-xs font-bold text-brand-text dark:text-white">
          {name}
        </span>
        {copied ? (
          <CheckCircle2 size={12} className="text-green-600" />
        ) : (
          <Copy
            size={12}
            className="text-gray-300 opacity-0 group-hover:opacity-100"
          />
        )}
      </span>
      <span className="block font-mono text-[10px] text-gray-500 dark:text-gray-400">
        {value}
      </span>
      {token && (
        <span className="block font-mono text-[10px] text-gray-400 dark:text-gray-500">
          {token}
        </span>
      )}
    </button>
  );
}

/* ------------------------------------------------------------- sample data */

interface InvoiceRow {
  id: string;
  number: string;
  company: string;
  channel: "eBill" | "Email" | "Print" | "EDI";
  amount: number;
  date: string;
  status: string;
}

const COMPANIES = [
  "Müller Logistik GmbH",
  "Alpine Retail AG",
  "Nordwind Energie",
  "Helvetia Foods",
  "Rhein Medical",
  "Lumen Systems",
];
const CHANNELS: InvoiceRow["channel"][] = ["eBill", "Email", "Print", "EDI"];
const STATUSES = [
  "Delivered",
  "Pending",
  "Processing",
  "Failed",
  "Delivered",
  "Delivered",
];
const INVOICES: InvoiceRow[] = Array.from({ length: 34 }, (_, i) => ({
  id: `inv-${i + 1}`,
  number: `INV-2026-${String(1040 + i).padStart(5, "0")}`,
  company: COMPANIES[i % COMPANIES.length],
  channel: CHANNELS[(i * 7) % CHANNELS.length],
  amount: ((i * 7919) % 9000) + 120,
  date: `2026-12-${String(16 - (i % 15)).padStart(2, "0")}`,
  status: STATUSES[(i * 5) % STATUSES.length],
}));

const channelIcon: Record<InvoiceRow["channel"], React.ReactNode> = {
  eBill: <Zap size={14} />,
  Email: <Mail size={14} />,
  Print: <Printer size={14} />,
  EDI: <Send size={14} />,
};

const statusVariant: Record<string, StatusCellVariant> = {
  Delivered: "success",
  Failed: "error",
  Pending: "warning",
  Processing: "neutral",
};

const invoiceColumns: Column<InvoiceRow>[] = [
  {
    key: "number",
    header: "Invoice",
    sortable: true,
    filter: { type: "text", placeholder: "Filter..." },
    cell: (r) => <StackedCell primary={r.number} secondary={r.date} />,
  },
  {
    key: "company",
    header: "Company",
    sortable: true,
    filter: { type: "text" },
  },
  {
    key: "channel",
    header: "Channel",
    sortable: true,
    filter: { type: "select", options: CHANNELS },
    cell: (r) => <IconCell icon={channelIcon[r.channel]} label={r.channel} />,
  },
  {
    key: "amount",
    header: "Amount",
    sortable: true,
    align: "right",
    tabular: true,
    cell: (r) =>
      `CHF ${r.amount.toLocaleString("de-CH", { minimumFractionDigits: 2 })}`,
  },
  {
    key: "status",
    header: "Status",
    sortable: true,
    filter: {
      type: "select",
      options: ["Delivered", "Pending", "Processing", "Failed"],
    },
    cell: (r) => (
      <StatusCell
        variant={statusVariant[r.status] ?? "neutral"}
        label={r.status}
      />
    ),
  },
];

const APP_NAV: NavSection[] = [
  {
    items: [
      {
        id: "dashboard",
        label: "Dashboard",
        icon: <LayoutDashboard size={20} />,
      },
      {
        id: "debtors",
        label: "Debtors",
        icon: <FileText size={20} />,
        children: [
          { id: "debtors-invoice", label: "Invoice", badge: 12 },
          { id: "debtors-orders", label: "Orders" },
          { id: "debtors-delivery", label: "Delivery notes" },
          { id: "debtors-credit", label: "Credit notes" },
        ],
      },
      {
        id: "creditors",
        label: "Creditors",
        icon: <Truck size={20} />,
        children: [
          { id: "creditors-invoice", label: "Invoice" },
          { id: "creditors-orders", label: "Orders" },
        ],
      },
      { id: "logs", label: "Logs", icon: <Activity size={20} /> },
      { id: "companies", label: "Companies", icon: <Building size={20} /> },
    ],
  },
  {
    title: "Settings",
    items: [
      {
        id: "settings",
        label: "Configuration",
        icon: <Settings size={20} />,
        children: [
          { id: "settings-org", label: "Organization" },
          {
            id: "settings-channels",
            label: "Channels",
            children: [
              { id: "ch-ebill", label: "eBill" },
              { id: "ch-email", label: "Email" },
              { id: "ch-print", label: "Print" },
              { id: "ch-edi", label: "EDI", badge: "New" },
            ],
          },
          { id: "settings-users", label: "Users" },
        ],
      },
      { id: "plans", label: "Plan & billing", icon: <CreditCard size={20} /> },
    ],
  },
];

const DOC_NAV: NavSection[] = [
  {
    items: [
      {
        id: "grp-foundations",
        label: "Foundations",
        icon: <Palette size={18} />,
        children: [
          { id: "colors", label: "Colours" },
          { id: "typography", label: "Typography" },
          { id: "shape", label: "Radius, spacing, elevation" },
        ],
      },
    ],
  },
  {
    title: "Components",
    items: [
      {
        id: "grp-forms",
        label: "Actions & forms",
        icon: <TypeIcon size={18} />,
        children: [
          { id: "buttons", label: "Buttons" },
          { id: "inputs", label: "Input fields" },
          { id: "selection", label: "Selection controls" },
          { id: "files", label: "File upload" },
          { id: "form-layout", label: "Form layout" },
        ],
      },
      {
        id: "grp-nav",
        label: "Navigation",
        icon: <LayoutDashboard size={18} />,
        children: [
          { id: "tabs", label: "Tabs" },
          { id: "sidebar", label: "Sidebar (nested)" },
          { id: "header", label: "Page header" },
        ],
      },
      {
        id: "grp-data",
        label: "Data display",
        icon: <FileText size={18} />,
        children: [
          { id: "panels", label: "Panels & cards" },
          { id: "badges", label: "Badges & status" },
          { id: "tables", label: "Tables" },
        ],
      },
      {
        id: "grp-feedback",
        label: "Feedback",
        icon: <Bell size={18} />,
        children: [
          { id: "progress", label: "Progress" },
          { id: "alerts", label: "Alerts" },
          { id: "loading", label: "Loading & tooltips" },
          { id: "dialogs", label: "Dialogs" },
        ],
      },
      { id: "legacy", label: "Existing components", icon: <Boxes size={18} /> },
    ],
  },
];

const DOC_IDS = DOC_NAV.flatMap((s) =>
  s.items.flatMap((i) => (i.children ?? [i]).map((c) => c.id)),
);

/* -------------------------------------------------------------------- page */

function useDarkMode() {
  // The saved preference wins: some hosts render <html class="dark"> before their topbar
  // applies the user's theme, and this page has no topbar.
  const [dark, setDark] = useState(() => {
    if (typeof document === "undefined") return false;
    try {
      const saved = localStorage.getItem("theme");
      if (saved) return saved === "dark";
    } catch {
      /* storage not available */
    }
    return document.documentElement.classList.contains("dark");
  });
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {
      /* storage not available */
    }
  }, [dark]);
  return [dark, setDark] as const;
}

export interface DesignSystemShowcaseProps {
  /** Called by the "OctoSuite" breadcrumb, e.g. to go back to the app. */
  onExit?: () => void;
  /** Extra classes for the root, e.g. "h-full" when embedded below a header (default: h-screen). */
  className?: string;
}

export function DesignSystemShowcase({
  onExit,
  className,
}: DesignSystemShowcaseProps) {
  const [dark, setDark] = useDarkMode();
  const [docActive, setDocActive] = useState("colors");

  const [tab1, setTab1] = useState("overview");
  const [tab2, setTab2] = useState("month");
  const [tab3, setTab3] = useState("all");
  const [tab4, setTab4] = useState("details");
  const [appActive, setAppActive] = useState("ch-email");
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState("");
  const [channel, setChannel] = useState("ebill");
  const [language, setLanguage] = useState("German");
  const [checks, setChecks] = useState({ a: true, b: false });
  const [frequency, setFrequency] = useState("daily");
  const [switches, setSwitches] = useState({ a: true, b: false });
  const [card, setCard] = useState("ebill");
  const [selected, setSelected] = useState<string[]>([]);
  const [tableLoading, setTableLoading] = useState(false);
  const [serverPage, setServerPage] = useState(1);
  const [serverSort, setServerSort] = useState<SortState | null>({
    key: "date",
    direction: "desc",
  });
  const [page, setPage] = useState(3);
  const [pageSize, setPageSize] = useState(10);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [usage, setUsage] = useState(84.5);
  const [file, setFile] = useState<string | null>("authorisation-letter.pdf");
  const [legacyToggle, setLegacyToggle] = useState(true);
  const [legacyRadio, setLegacyRadio] = useState("a");
  const [legacySelect, setLegacySelect] = useState("Monthly");

  const filtered = INVOICES.filter(
    (r) =>
      (tab3 === "all" || r.status.toLowerCase() === tab3) &&
      (r.number + r.company).toLowerCase().includes(search.toLowerCase()),
  );

  // Simulated server: sorts and pages the data like an API would.
  const serverRows = useMemo(() => {
    const rows = [...INVOICES];
    if (serverSort) {
      rows.sort((a, b) => {
        const x = a[serverSort.key as keyof InvoiceRow];
        const y = b[serverSort.key as keyof InvoiceRow];
        const cmp =
          typeof x === "number" && typeof y === "number"
            ? x - y
            : String(x).localeCompare(String(y));
        return serverSort.direction === "asc" ? cmp : -cmp;
      });
    }
    return rows.slice((serverPage - 1) * 5, serverPage * 5);
  }, [serverPage, serverSort]);

  useEffect(() => {
    const root = document.getElementById("ds-main");
    if (!root) return;
    const onScroll = () => {
      const top = root.getBoundingClientRect().top + 120;
      let current = DOC_IDS[0];
      for (const id of DOC_IDS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= top) current = id;
      }
      setDocActive(current);
    };
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => root.removeEventListener("scroll", onScroll);
  }, []);

  const goTo = (id: string) => {
    setDocActive(id);
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div
      className={cn(
        "flex h-screen bg-brand-lightest dark:bg-brand-surface-dark font-sans overflow-hidden",
        className,
      )}
    >
      <Sidebar
        sections={DOC_NAV}
        activeId={docActive}
        onSelect={(id) => goTo(id)}
        aria-label="Design system sections"
        header={
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-[6px] bg-brand-dark text-white flex items-center justify-center text-[10px] font-bold">
              OS
            </span>
            <span className="text-xs font-bold">OctoSuite Design System</span>
          </div>
        }
        footer={
          <span className="text-[10px] font-bold text-gray-500">
            web_component_library/design-system
          </span>
        }
      />

      <div className="flex-1 flex flex-col min-w-0">
        <div className="h-12 shrink-0 flex items-center justify-between px-6 bg-white dark:bg-brand-black border-b border-gray-200 dark:border-brand-border-dark">
          <Breadcrumbs
            items={[
              { label: "OctoSuite", onClick: onExit },
              { label: "Design system" },
            ]}
          />
          <Tooltip
            content={dark ? "Switch to light mode" : "Switch to dark mode"}
            side="bottom"
          >
            <IconButton
              aria-label="Toggle theme"
              variant="outline"
              size="sm"
              onClick={() => setDark((d) => !d)}
            >
              {dark ? <Sun size={14} /> : <Moon size={14} />}
            </IconButton>
          </Tooltip>
        </div>

        <main id="ds-main" className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="max-w-6xl mx-auto px-8 py-10 space-y-16">
            <PageHeader
              title="Design system"
              subtitle="Tokens and components for every OctoSuite module. Import from the library: import { Button } from 'web_component_library/design-system'."
              breadcrumbs={[{ label: "Foundations" }, { label: "Components" }]}
              actions={
                <Button
                  leftIcon={dark ? <Sun size={16} /> : <Moon size={16} />}
                  onClick={() => setDark((d) => !d)}
                >
                  {dark ? "Light mode" : "Dark mode"}
                </Button>
              }
            />

            {/* ------------------------------------------------------ colours */}
            <Section
              id="colors"
              title="Colours"
              description="Olive brand on light surfaces; near-black surfaces separated by borders in dark mode. Brand colours follow the tenant theme (--color-primary). Click a swatch to copy it."
            >
              <Specimen
                title="Brand"
                className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5"
              >
                <Swatch
                  name="Primary"
                  value={color.brand.primary}
                  token="brand-dark"
                />
                <Swatch
                  name="Accent"
                  value={color.brand.accent}
                  token="brand-medium"
                />
                <Swatch
                  name="Accent light"
                  value={color.brand.accentLight}
                  token="brand-light-green"
                />
                <Swatch
                  name="Teal"
                  value={color.brand.teal}
                  token="brand-bright"
                />
                <Swatch
                  name="Cream"
                  value={color.brand.cream}
                  token="brand-secondary"
                />
              </Specimen>
              <div className="grid lg:grid-cols-2 gap-5">
                <Specimen
                  title="Light surfaces"
                  className="grid grid-cols-3 gap-5"
                >
                  <Swatch
                    name="Canvas"
                    value={color.light.canvas}
                    token="brand-lightest"
                  />
                  <Swatch name="Surface" value={color.light.surface} />
                  <Swatch
                    name="Subtle"
                    value={color.light.subtle}
                    token="brand-light"
                  />
                  <Swatch
                    name="Border"
                    value={color.light.border}
                    token="gray-200"
                  />
                  <Swatch
                    name="Text"
                    value={color.light.text}
                    token="brand-text"
                  />
                  <Swatch
                    name="Muted text"
                    value={color.light.textMuted}
                    token="gray-500"
                  />
                </Specimen>
                <Specimen
                  title="Dark surfaces"
                  className="grid grid-cols-3 gap-5"
                >
                  <Swatch
                    dark
                    name="Canvas"
                    value={color.dark.canvas}
                    token="brand-surface-dark"
                  />
                  <Swatch
                    dark
                    name="Sidebar"
                    value={color.dark.sidebar}
                    token="brand-black"
                  />
                  <Swatch
                    dark
                    name="Surface"
                    value={color.dark.surface}
                    token="brand-card-dark"
                  />
                  <Swatch
                    dark
                    name="Field"
                    value={color.dark.field}
                    token="brand-text"
                  />
                  <Swatch
                    dark
                    name="Hover"
                    value={color.dark.hover}
                    token="brand-hover-dark"
                  />
                  <Swatch
                    dark
                    name="Border"
                    value={color.dark.border}
                    token="brand-border-dark"
                  />
                </Specimen>
              </div>
              <div className="grid lg:grid-cols-2 gap-5">
                <Specimen title="Status" className="grid grid-cols-4 gap-5">
                  <Swatch name="Success" value={color.status.success} />
                  <Swatch name="Danger" value={color.status.danger} />
                  <Swatch name="Info" value={color.status.info} />
                  <Swatch name="Warning" value={color.status.warning} />
                </Specimen>
                <Specimen title="Channels" className="grid grid-cols-4 gap-5">
                  <Swatch name="eBill / EDI" value={color.channel.ebill} />
                  <Swatch name="Email" value={color.channel.email} />
                  <Swatch name="Print" value={color.channel.print} />
                  <Swatch name="Light green" value={color.brand.accentLight} />
                </Specimen>
              </div>
            </Section>

            {/* --------------------------------------------------- typography */}
            <Section
              id="typography"
              title="Typography"
              description="Inter, 14 px base. Hierarchy comes from weight more than size. Use the `type` recipes instead of writing font classes by hand."
            >
              <Specimen
                title="Type scale — import { type } from the design system"
                className="divide-y divide-gray-100 dark:divide-brand-border-dark !p-0"
              >
                {(
                  [
                    ["display", "Invoices", "30 / light / tight"],
                    ["kpi", "12,480", "30 / black"],
                    ["h1", "Channel configuration", "24 / bold"],
                    ["h2", "Delivery settings", "20 / bold"],
                    ["h3", "Email templates", "18 / bold"],
                    ["title", "Monthly transactions", "14 / bold"],
                    [
                      "body",
                      "Invoices are sent through the preferred channel of each debtor.",
                      "14 / medium",
                    ],
                    [
                      "bodySmall",
                      "Last synchronised 5 minutes ago",
                      "12 / medium",
                    ],
                    ["caption", "Helper text under a field", "11 / medium"],
                    ["label", "Company name", "10 / bold"],
                    ["overline", "Biller details", "10 / black / brand"],
                    ["mono", "INV-2026-01040 · 7f3a9c", "12 / mono"],
                  ] as const
                ).map(([key, sample, spec]) => (
                  <div
                    key={key}
                    className="grid grid-cols-[120px_1fr_140px] items-baseline gap-6 px-6 py-4"
                  >
                    <code className="text-[11px] text-gray-500">
                      type.{key}
                    </code>
                    <span className={type[key]}>{sample}</span>
                    <span className="font-mono text-[10px] text-gray-400 text-right">
                      {spec}
                    </span>
                  </div>
                ))}
              </Specimen>
            </Section>

            {/* -------------------------------------------------------- shape */}
            <Section
              id="shape"
              title="Radius, spacing, elevation"
              description="Flat UI: 6 px radius, borders instead of shadows. Shadows only for things that float (menus, dialogs, tooltips)."
            >
              <div className="grid md:grid-cols-3 gap-5">
                <Specimen title="Radius" className="flex items-end gap-5">
                  {[
                    ["3px", "rounded-[3px]", "badge"],
                    ["6px", "rounded-[6px]", "card / field"],
                    ["8px", "rounded-lg", "dialog"],
                    ["full", "rounded-full", "pill"],
                  ].map(([n, cls, use]) => (
                    <div key={n} className="flex flex-col items-center gap-2">
                      <div
                        className={cn(
                          "w-12 h-12 bg-brand-secondary border-2 border-brand-dark dark:bg-brand-medium/20",
                          cls,
                        )}
                      />
                      <span className="text-[10px] font-bold text-brand-text dark:text-white">
                        {n}
                      </span>
                      <span className="text-[10px] text-gray-400">{use}</span>
                    </div>
                  ))}
                </Specimen>
                <Specimen title="Spacing (4 px grid)" className="space-y-2">
                  {[4, 8, 12, 16, 24, 32].map((s) => (
                    <div key={s} className="flex items-center gap-3">
                      <span className="w-8 font-mono text-[10px] text-gray-400">
                        {s}
                      </span>
                      <span
                        className="h-3 bg-brand-medium rounded-sm"
                        style={{ width: s * 4 }}
                      />
                    </div>
                  ))}
                </Specimen>
                <Specimen title="Elevation" className="grid grid-cols-3 gap-4">
                  {[
                    ["Flat", "shadow-none"],
                    ["Raised", "shadow-sm"],
                    ["Overlay", "shadow-2xl"],
                  ].map(([n, cls]) => (
                    <div
                      key={n}
                      className={cn(
                        "h-20 rounded-[6px] bg-white dark:bg-brand-card-dark border border-gray-200 dark:border-brand-border-dark flex items-center justify-center text-[10px] font-bold text-gray-500",
                        cls,
                      )}
                    >
                      {n}
                    </div>
                  ))}
                </Specimen>
              </div>
            </Section>

            {/* ------------------------------------------------------ buttons */}
            <Section
              id="buttons"
              title="Buttons"
              description='One primary action per view. Heights 32 / 40 / 48 match the field heights. Buttons default to type="button"; pass type="submit" inside forms.'
            >
              <Specimen
                title="Variants"
                className="flex flex-wrap items-center gap-3"
                code={`<Button>Save</Button>\n<Button variant="secondary | outline | ghost | danger | link" size="sm | md | lg" loading leftIcon={<Plus />} />`}
              >
                <Button>Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger" leftIcon={<Trash2 size={16} />}>
                  Delete
                </Button>
                <Button variant="link">Link button</Button>
              </Specimen>
              <div className="grid md:grid-cols-2 gap-5">
                <Specimen title="Sizes & states" className="space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <Button size="sm">Small</Button>
                    <Button size="md">Medium</Button>
                    <Button size="lg">Large</Button>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button loading>Saving</Button>
                    <Button disabled>Disabled</Button>
                    <Button variant="outline" leftIcon={<Plus size={16} />}>
                      Add company
                    </Button>
                  </div>
                </Specimen>
                <Specimen
                  title="Icon buttons & groups"
                  className="space-y-4"
                  code={`<IconButton aria-label="Filter" variant="outline"><Filter /></IconButton>`}
                >
                  <div className="flex items-center gap-3">
                    <IconButton aria-label="Back" variant="outline" round>
                      <LayoutDashboard size={16} />
                    </IconButton>
                    <IconButton aria-label="Filter" variant="outline">
                      <Filter size={16} />
                    </IconButton>
                    <IconButton aria-label="Download">
                      <Download size={16} />
                    </IconButton>
                    <IconButton aria-label="Add" variant="primary">
                      <Plus size={16} />
                    </IconButton>
                  </div>
                  <ButtonGroup>
                    {["Day", "Week", "Month"].map((l) => (
                      <Button key={l} variant="outline" size="sm">
                        {l}
                      </Button>
                    ))}
                  </ButtonGroup>
                </Specimen>
              </div>
            </Section>

            {/* ------------------------------------------------------- inputs */}
            <Section
              id="inputs"
              title="Input fields"
              description="Every field takes label, hint, error, required and tooltip, and passes all native props through (value, onChange, onBlur, ref…). So swapping a field never changes how its data reaches the API."
            >
              <Specimen
                title="Text fields & selects"
                className="grid md:grid-cols-2 gap-6"
                code={`<Input label="IBAN" required tooltip={t("info_iban")} value={v} onChange={(e) => set(e.target.value)} error={err} />\n<Select label="Language" options={[{ value: "German", label: t("german") }]} value={v} onChange={(e) => set(e.target.value)} />`}
              >
                <Input
                  label="Company name"
                  placeholder="e.g. Müller Logistik GmbH"
                  required
                  tooltip="Legal name as registered"
                />
                <Input
                  label="Email"
                  type="email"
                  defaultValue="billing@mueller.ch"
                  leftIcon={<Mail size={16} />}
                  hint="Invoices are sent from this address."
                />
                <Input
                  label="IBAN"
                  defaultValue="CH93 0076 2011 6238 5295"
                  error="IBAN check digit is invalid."
                />
                <Input label="Tenant ID" defaultValue="ORG1" disabled />
                <Select
                  label="Default language (native select)"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  options={[
                    { value: "English", label: "English" },
                    { value: "German", label: "German" },
                    { value: "French", label: "French" },
                  ]}
                />
                <Combobox
                  label="Default channel (combobox)"
                  value={channel}
                  onChange={setChannel}
                  searchable
                  options={[
                    {
                      value: "ebill",
                      label: "eBill",
                      description: "Swiss e-invoicing network",
                    },
                    {
                      value: "email",
                      label: "Email",
                      description: "PDF attachment",
                    },
                    {
                      value: "print",
                      label: "Print",
                      description: "Postal delivery",
                    },
                    {
                      value: "edi",
                      label: "EDI",
                      description: "Coming soon",
                      disabled: true,
                    },
                  ]}
                />
                <SearchInput
                  label="Search (toolbar size)"
                  placeholder="Search invoices…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onClear={() => setSearch("")}
                />
                <Input
                  label="Amount"
                  type="number"
                  rightSlot={<span className="text-xs font-bold">CHF</span>}
                  defaultValue={490}
                />
                <Textarea
                  label="Email footer"
                  containerClassName="md:col-span-2"
                  placeholder="Kind regards, …"
                  hint="Shown under every outgoing invoice email."
                />
              </Specimen>
            </Section>

            {/* ---------------------------------------------------- selection */}
            <Section
              id="selection"
              title="Selection controls"
              description="Checkbox for many-of, radio for one-of, switch for on/off settings, selection cards for big choices."
            >
              <div className="grid md:grid-cols-3 gap-5">
                <Specimen title="Checkbox" className="flex flex-col gap-4">
                  <Checkbox
                    label="Attach PDF"
                    checked={checks.a}
                    onChange={() => setChecks((c) => ({ ...c, a: !c.a }))}
                  />
                  <Checkbox
                    label="Send copy to me"
                    description="BCC on every invoice"
                    checked={checks.b}
                    onChange={() => setChecks((c) => ({ ...c, b: !c.b }))}
                  />
                  <Checkbox label="Partially selected" indeterminate readOnly />
                  <Checkbox label="Disabled" disabled />
                </Specimen>
                <Specimen title="Radio group" className="space-y-5">
                  <RadioGroup
                    label="Frequency"
                    orientation="vertical"
                    value={frequency}
                    onChange={setFrequency}
                    options={[
                      { value: "realtime", label: "Realtime" },
                      { value: "daily", label: "Daily" },
                      { value: "weekly", label: "Weekly" },
                      {
                        value: "monthly",
                        label: "Monthly (Pro plan)",
                        disabled: true,
                      },
                    ]}
                  />
                  <Radio label="Single radio" checked readOnly />
                </Specimen>
                <Specimen title="Switch" className="flex flex-col gap-4">
                  <Switch
                    checked={switches.a}
                    onCheckedChange={(v) =>
                      setSwitches((s) => ({ ...s, a: v }))
                    }
                    label="Channel active"
                    description="Accept new documents"
                  />
                  <Switch
                    checked={switches.b}
                    onCheckedChange={(v) =>
                      setSwitches((s) => ({ ...s, b: v }))
                    }
                    label="Retry failed deliveries"
                    tooltip="Retries 3 times within 24 h"
                  />
                  <Switch
                    size="sm"
                    checked
                    onCheckedChange={() => undefined}
                    label="Small"
                  />
                  <Switch
                    checked={false}
                    onCheckedChange={() => undefined}
                    label="Disabled"
                    disabled
                  />
                </Specimen>
              </div>
              <Specimen
                title="Radio group — boxed, with error"
                className="grid md:grid-cols-2 gap-6"
              >
                <RadioGroup
                  label="Output format"
                  required
                  variant="boxed"
                  value=""
                  error="Please choose a format."
                  options={[
                    { value: "pdf", label: "PDF" },
                    { value: "pdfa3", label: "PDF/A-3" },
                    { value: "xml", label: "XML" },
                  ]}
                />
                <Switch
                  layout="field"
                  label="Create PDF A3B"
                  tooltip="Embed the XML in the PDF"
                  checked={switches.a}
                  onCheckedChange={(v) => setSwitches((s) => ({ ...s, a: v }))}
                />
              </Specimen>
              <Specimen
                title="Selection cards"
                className="grid sm:grid-cols-3 gap-4"
              >
                <SelectionCard
                  selected={card === "ebill"}
                  onClick={() => setCard("ebill")}
                  icon={<Zap size={20} />}
                  title="eBill"
                  description="Straight into the debtor's e-banking."
                />
                <SelectionCard
                  selected={card === "email"}
                  onClick={() => setCard("email")}
                  icon={<Mail size={20} />}
                  title="Email"
                  description="PDF invoice with payment slip."
                />
                <SelectionCard
                  selected={card === "print"}
                  onClick={() => setCard("print")}
                  icon={<Printer size={20} />}
                  title="Print"
                  description="Printed and posted next business day."
                />
              </Specimen>
            </Section>

            {/* -------------------------------------------------------- files */}
            <Section
              id="files"
              title="File upload"
              description="FileUpload picks files (click or drag & drop) and hands you File objects; reading and validating stays in your feature code. FileItem shows a stored file with its actions."
            >
              <Specimen
                title="Compact (fits a form row), stored file, drop zone"
                className="grid md:grid-cols-3 gap-6 items-start"
              >
                <FileUpload
                  label="Proof of authorisation"
                  required
                  accept=".pdf"
                  tooltip="Signed PDF"
                  onFiles={(f) => setFile(f[0]?.name ?? null)}
                />
                <div className="flex flex-col gap-1.5">
                  <span className={cn(type.label, "ml-1")}>Stored file</span>
                  {file ? (
                    <FileItem
                      name={file}
                      meta="PDF · 214 KB"
                      actions={
                        <>
                          <IconButton
                            aria-label="Preview"
                            size="sm"
                            className="h-7 w-7"
                          >
                            <Eye size={14} />
                          </IconButton>
                          <IconButton
                            aria-label="Delete"
                            size="sm"
                            className="h-7 w-7 text-red-600"
                            onClick={() => setFile(null)}
                          >
                            <Trash2 size={14} />
                          </IconButton>
                        </>
                      }
                    />
                  ) : (
                    <span className={type.caption}>
                      Removed — upload again on the left.
                    </span>
                  )}
                </div>
                <FileUpload
                  variant="dropzone"
                  label="Logo"
                  accept=".png,.jpg"
                  buttonLabel="Drop a logo or click to browse"
                  onFiles={() => undefined}
                />
              </Specimen>
            </Section>

            {/* -------------------------------------------------- form layout */}
            <Section
              id="form-layout"
              title="Form layout"
              description="Card + enclosed Tabs + FormSection + footer actions: the structure of the eBill configuration form. FormSection gives the overline title and a responsive grid (1 → 2 → N columns)."
            >
              <Card padding="none" className="overflow-hidden">
                <Tabs
                  variant="enclosed"
                  value={tab4}
                  onChange={setTab4}
                  items={[
                    { id: "details", label: "Biller details" },
                    { id: "branding", label: "Branding" },
                  ]}
                />
                <div className="p-8 space-y-8">
                  <Alert tone="brand" title="Requirements">
                    Images must be JPEG/PNG, max 1024×1024 px and under 100 KB.
                  </Alert>
                  <FormSection title="Biller details" columns={3}>
                    <Input
                      label="Legal name"
                      required
                      tooltip="As in the commercial register"
                    />
                    <Input
                      label="Enterprise ID"
                      placeholder="CHE-123.456.789"
                    />
                    <Select
                      label="Sector"
                      required
                      placeholder="Select sector"
                      options={["Retail", "Energy", "Health"]}
                    />
                    <Switch
                      layout="field"
                      label="Status"
                      checked
                      onCheckedChange={() => undefined}
                    />
                    <FormSection.Full>
                      <Textarea label="Notes" />
                    </FormSection.Full>
                  </FormSection>
                </div>
                <div className="px-8 py-5 border-t border-gray-100 dark:border-brand-border-dark bg-gray-50/60 dark:bg-brand-hover-dark flex justify-end gap-3">
                  <Button variant="outline" className="min-w-32">
                    Cancel
                  </Button>
                  <Button className="min-w-40">Save & next</Button>
                </div>
              </Card>
            </Section>

            {/* --------------------------------------------------------- tabs */}
            <Section
              id="tabs"
              title="Tabs"
              description="underline for page sections, enclosed for a card's top bar, segmented for compact switches, pill for filters. ←/→/Home/End move between tabs."
            >
              <Specimen
                title="Underline — page sections"
                code={`<Tabs value={tab} onChange={setTab} items={[{ id: "users", label: "Users", count: 6 }]} />`}
              >
                <Tabs
                  value={tab1}
                  onChange={setTab1}
                  items={[
                    { id: "overview", label: "Overview" },
                    { id: "invoices", label: "Invoices", count: 128 },
                    { id: "users", label: "Users", count: 6 },
                    { id: "process", label: "Process configuration" },
                    { id: "logs", label: "Logs" },
                    { id: "debit", label: "Debit direct", disabled: true },
                  ]}
                />
              </Specimen>
              <div className="grid md:grid-cols-2 gap-5">
                <Specimen title="Segmented">
                  <Tabs
                    variant="segmented"
                    value={tab2}
                    onChange={setTab2}
                    items={[
                      { id: "week", label: "Week" },
                      { id: "month", label: "Month" },
                      { id: "year", label: "Year" },
                    ]}
                  />
                </Specimen>
                <Specimen title="Pill">
                  <Tabs
                    variant="pill"
                    value={tab3}
                    onChange={setTab3}
                    items={[
                      { id: "all", label: "All", count: INVOICES.length },
                      { id: "delivered", label: "Delivered" },
                      { id: "pending", label: "Pending" },
                      { id: "failed", label: "Failed" },
                    ]}
                  />
                </Specimen>
              </div>
            </Section>

            {/* ------------------------------------------------------ sidebar */}
            <Section
              id="sidebar"
              title="Sidebar with nested navigation"
              description="Sections, three levels, badges, collapsed mode. The parent groups of the active page open automatically. Items can carry an href for real links."
            >
              <Specimen title="Expanded and collapsed" className="!p-0">
                <div className="flex h-[680px] bg-brand-lightest dark:bg-brand-surface-dark">
                  <Sidebar
                    sections={APP_NAV}
                    activeId={appActive}
                    onSelect={(id) => setAppActive(id)}
                    collapsed={collapsed}
                    onToggleCollapsed={() => setCollapsed((c) => !c)}
                    header={
                      collapsed ? (
                        <span className="text-xs font-bold">OS</span>
                      ) : (
                        <span className="text-xs font-bold">
                          OctoSuite Admin
                        </span>
                      )
                    }
                    footer={
                      <span className="text-[10px] text-gray-500 font-bold">
                        © 2026 iomarket AG
                      </span>
                    }
                  />
                  <div className="flex-1 p-8 space-y-3">
                    <span className={type.label}>Selected page</span>
                    <p className={type.h3}>{appActive}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCollapsed((c) => !c)}
                    >
                      {collapsed ? "Expand" : "Collapse"} sidebar
                    </Button>
                  </div>
                </div>
              </Specimen>
            </Section>

            {/* ------------------------------------------------------- header */}
            <Section
              id="header"
              title="Page header & breadcrumbs"
              description="Breadcrumbs, light 30 px title, round back button, actions on the right."
            >
              <Specimen title="Detail page header">
                <PageHeader
                  title="Müller Logistik GmbH"
                  subtitle="Customer since March 2024 · 4 active channels"
                  breadcrumbs={[
                    { label: "Companies", onClick: () => undefined },
                    { label: "Müller Logistik GmbH" },
                  ]}
                  onBack={() => undefined}
                  actions={
                    <>
                      <Button variant="outline">Edit</Button>
                      <Button leftIcon={<Plus size={16} />}>Add user</Button>
                    </>
                  }
                />
              </Specimen>
            </Section>

            {/* ------------------------------------------------------- panels */}
            <Section
              id="panels"
              title="Panels & cards"
              description="Card is a bordered surface; Panel adds header, actions and footer; StatCard shows a KPI. accent marks a highlighted card."
            >
              <div className="grid md:grid-cols-4 gap-5">
                <StatCard
                  label="Invoices sent"
                  value="12,480"
                  delta={8.2}
                  hint="vs. last month"
                  icon={<FileText size={16} />}
                />
                <StatCard
                  label="eBill share"
                  value="64%"
                  delta={3.1}
                  icon={<Zap size={16} />}
                />
                <StatCard
                  label="Failed"
                  value="37"
                  delta={-12.5}
                  icon={<Bell size={16} />}
                />
                <StatCard
                  label="Companies"
                  value="214"
                  hint="6 pending"
                  icon={<Users size={16} />}
                />
              </div>
              <div className="grid md:grid-cols-3 gap-5">
                <Panel
                  title="Email channel"
                  description="SMTP relay · eu-central"
                  actions={
                    <Badge tone="success" dot>
                      Active
                    </Badge>
                  }
                  footer={
                    <>
                      <Button variant="ghost" size="sm">
                        Cancel
                      </Button>
                      <Button size="sm">Save</Button>
                    </>
                  }
                >
                  <div className="space-y-4">
                    <Input
                      label="Sender address"
                      defaultValue="invoices@octosuite.ch"
                    />
                    <Switch
                      checked
                      onCheckedChange={() => undefined}
                      label="Attach PDF"
                    />
                  </div>
                </Panel>
                <Panel
                  title="Professional plan"
                  description="Billed yearly"
                  accent
                >
                  <p className={type.kpi}>
                    CHF 490
                    <span className="text-sm font-medium text-gray-400">
                      {" "}
                      / month
                    </span>
                  </p>
                  <Divider className="my-5" />
                  <ProgressBar
                    label="Transactions"
                    value={8450}
                    max={10000}
                    valueLabel="8,450 / 10,000"
                    thresholds
                  />
                </Panel>
                <Card interactive className="flex flex-col justify-between">
                  <div>
                    <span className="w-10 h-10 rounded-[6px] bg-brand-secondary dark:bg-brand-medium/15 text-brand-dark dark:text-brand-light-green flex items-center justify-center mb-4">
                      <Mail size={20} />
                    </span>
                    <p className={type.title}>Clickable card</p>
                    <p className={cn(type.caption, "mt-1")}>
                      Hover changes only the border.
                    </p>
                  </div>
                  <Divider label="or" className="my-4" />
                  <Button variant="outline" size="sm" fullWidth>
                    Configure
                  </Button>
                </Card>
              </div>
            </Section>

            {/* ------------------------------------------------------- badges */}
            <Section
              id="badges"
              title="Badges & status"
              description="Six tones × soft/solid/outline. StatusBadge maps API status strings (any case, ACTIVE / not_allowed…) to tones in one place; pass toneMap to extend it."
            >
              <Specimen title="Tones and variants" className="space-y-3">
                {(["soft", "solid", "outline"] as const).map((v) => (
                  <div key={v} className="flex flex-wrap gap-3">
                    {tones.map((t) => (
                      <Badge key={t} tone={t} variant={v}>
                        {t}
                      </Badge>
                    ))}
                  </div>
                ))}
              </Specimen>
              <Specimen
                title="Status from the API"
                className="flex flex-wrap items-center gap-3"
                code={`<StatusBadge status={row.status} label={t(row.status.toLowerCase())} />`}
              >
                {[
                  "DELIVERED",
                  "Processing",
                  "pending",
                  "FAILED",
                  "INACTIVE",
                  "NOT_ALLOWED",
                ].map((s) => (
                  <StatusBadge key={s} status={s} />
                ))}
                <span className="w-px h-6 bg-gray-200 dark:bg-brand-border-dark mx-2" />
                <Avatar name="Anna Keller" size="sm" />
                <Avatar name="Marco Rossi" />
                <Avatar name="Lea Brunner" size="lg" />
              </Specimen>
            </Section>

            {/* ------------------------------------------------------- tables */}
            <Section
              id="tables"
              title="Tables"
              description="DataTable handles sorting, selection, loading, empty state and pagination. Browser mode (below) sorts and pages locally; server mode (pass sort + total) lets the API do it."
            >
              <DataTable
                aria-label="Invoices"
                columns={invoiceColumns}
                rows={filtered}
                loading={tableLoading}
                selectable
                selectedIds={selected}
                onSelectionChange={setSelected}
                tabs={[
                  { id: "all", label: "All" },
                  { id: "delivered", label: "Delivered" },
                  { id: "pending", label: "Pending" },
                  { id: "failed", label: "Failed" },
                ]}
                activeTab={tab3}
                onTabChange={setTab3}
                search={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search invoice or company..."
                onRefresh={() => {
                  setTableLoading(true);
                  setTimeout(() => setTableLoading(false), 1500);
                }}
                refreshing={tableLoading}
                toolbarActions={
                  <>
                    {selected.length > 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<Send size={14} />}
                      >
                        Resend ({selected.length})
                      </Button>
                    )}
                    <Button size="sm" leftIcon={<Download size={14} />}>
                      Export
                    </Button>
                  </>
                }
                itemLabel="invoices"
                showGoTo
                empty={{
                  title: "No invoices match",
                  description: "Try another search, tab or column filter.",
                }}
              />
              <pre className="px-5 py-3 rounded-[6px] border border-gray-100 dark:border-brand-border-dark bg-brand-light dark:bg-brand-text text-[11px] leading-relaxed text-gray-600 dark:text-gray-400 overflow-x-auto custom-scrollbar">
                <code>{`<DataTable columns={cols} rows={rows} tabs={tabs} activeTab={tab} onTabChange={setTab}
  search={q} onSearchChange={setQ} onRefresh={reload} toolbarActions={<Button size="sm">Export</Button>}
  selectable selectedIds={ids} onSelectionChange={setIds} itemLabel="invoices" />

// columns: { key, header, sortable, filter: { type: "text" | "select", options }, tabular,
//            cell: r => <StackedCell primary={r.number} secondary={r.date} /> }
// cells:   <StackedCell/>  <IconCell icon label/>  <StatusCell variant="success|error|warning|neutral" label/>`}</code>
              </pre>
              <Specimen
                title="Server mode — rows come from the API page by page"
                className="!p-0"
                code={`<DataTable columns={cols} rows={data.items} total={data.total} page={page} pageSize={20}\n  onPageChange={setPage} sort={sort} onSortChange={setSort} loading={isFetching} />`}
              >
                <DataTable
                  bordered={false}
                  dense
                  columns={invoiceColumns}
                  rows={serverRows}
                  total={INVOICES.length}
                  page={serverPage}
                  pageSize={5}
                  onPageChange={setServerPage}
                  sort={serverSort}
                  onSortChange={setServerSort}
                />
              </Specimen>
              <div className="grid lg:grid-cols-2 gap-5">
                <Specimen title="Table primitives" className="!p-0">
                  <Table>
                    <Thead>
                      <tr>
                        <Th>User</Th>
                        <Th>Role</Th>
                        <Th>Status</Th>
                      </tr>
                    </Thead>
                    <Tbody>
                      {[
                        ["Anna Keller", "Admin", "Active"],
                        ["Marco Rossi", "Accountant", "Active"],
                        ["Lea Brunner", "Viewer", "Inactive"],
                      ].map(([n, r, s]) => (
                        <Tr key={n}>
                          <Td>
                            <span className="flex items-center gap-3">
                              <Avatar name={n} size="sm" />
                              {n}
                            </span>
                          </Td>
                          <Td className="text-gray-500 dark:text-gray-400">
                            {r}
                          </Td>
                          <Td>
                            <StatusBadge status={s} />
                          </Td>
                        </Tr>
                      ))}
                    </Tbody>
                  </Table>
                </Specimen>
                <Specimen title="Empty state" className="!p-0">
                  <EmptyState
                    title="No credit notes yet"
                    description="Credit notes appear here once a debtor invoice is corrected or cancelled."
                    action={
                      <Button size="sm" leftIcon={<Plus size={14} />}>
                        Create credit note
                      </Button>
                    }
                  />
                </Specimen>
              </div>
              <Specimen
                title="Pagination (standalone, with go-to)"
                className="!p-0"
              >
                <Pagination
                  page={page}
                  pageSize={pageSize}
                  total={248}
                  onPageChange={setPage}
                  onPageSizeChange={setPageSize}
                  showGoTo
                />
              </Specimen>
            </Section>

            {/* ----------------------------------------------------- progress */}
            <Section
              id="progress"
              title="Progress"
              description="8 px track, brand fill. Usage meters (thresholds) turn amber at 80 % and red at 95 % — both configurable."
            >
              <div className="grid md:grid-cols-2 gap-5">
                <Specimen title="Linear" className="space-y-6">
                  <ProgressBar label="Upload" value={42} />
                  <ProgressBar
                    label="Usage meter (drag the slider)"
                    value={usage}
                    valueLabel={`${usage.toFixed(1)}%`}
                    thresholds
                  />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={0.5}
                    value={usage}
                    onChange={(e) => setUsage(Number(e.target.value))}
                    className="w-full accent-[#717C26]"
                    aria-label="Usage"
                  />
                  <ProgressBar
                    label="Success, extra small"
                    tone="success"
                    size="xs"
                    value={100}
                  />
                  <ProgressBar label="Indeterminate" indeterminate value={0} />
                </Specimen>
                <Specimen
                  title="Circular, segmented, steps"
                  className="space-y-8"
                >
                  <div className="flex items-center justify-around">
                    <CircularProgress value={64} label="eBill adoption" />
                    <CircularProgress
                      value={92}
                      tone="success"
                      label="Delivered"
                    />
                    <CircularProgress value={18} tone="danger" label="Bounce" />
                  </div>
                  <SegmentedProgress
                    segments={[
                      {
                        label: "eBill",
                        value: 6400,
                        color: color.channel.ebill,
                      },
                      {
                        label: "Email",
                        value: 2700,
                        color: color.channel.email,
                      },
                      {
                        label: "Print",
                        value: 900,
                        color: color.channel.print,
                      },
                      {
                        label: "EDI",
                        value: 400,
                        color: color.brand.accentLight,
                      },
                    ]}
                  />
                  <Steps
                    steps={["Company", "Channels", "Users", "Review"]}
                    current={2}
                  />
                </Specimen>
              </div>
            </Section>

            {/* ------------------------------------------------------- alerts */}
            <Section
              id="alerts"
              title="Alerts"
              description="Inline messages in the six tones. Danger alerts are announced to screen readers immediately. Toasts keep using the library's useToast()."
            >
              <Specimen
                title="Inline alerts"
                className="grid md:grid-cols-2 gap-3"
              >
                <Alert tone="info" title="Maintenance on 20 Dec">
                  eBill delivery pauses from 02:00 to 04:00 CET.
                </Alert>
                <Alert tone="success" title="Channel connected" />
                <Alert
                  tone="warning"
                  title="Certificate expires in 14 days"
                  action={
                    <Button size="sm" variant="outline">
                      Renew
                    </Button>
                  }
                />
                <Alert
                  tone="danger"
                  title="37 invoices failed"
                  onDismiss={() => undefined}
                >
                  The SMTP server rejected the sender address.
                </Alert>
                <Alert tone="brand" title="Requirements">
                  Images must be JPEG/PNG and under 100 KB.
                </Alert>
                <Alert tone="neutral">Neutral note without a title.</Alert>
              </Specimen>
            </Section>

            {/* ------------------------------------------------------ loading */}
            <Section
              id="loading"
              title="Loading & tooltips"
              description="Spinner for actions, Skeleton for loading content, Tooltip for short hints (rendered in a portal, never clipped)."
            >
              <div className="grid md:grid-cols-3 gap-5">
                <Specimen title="Spinner" className="flex items-center gap-6">
                  <Spinner size="sm" />
                  <Spinner />
                  <Spinner size="lg" />
                  <Button loading size="sm">
                    Loading
                  </Button>
                </Specimen>
                <Specimen title="Skeleton" className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Skeleton circle className="w-9 h-9" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3 w-2/3" />
                      <Skeleton className="h-3 w-1/3" />
                    </div>
                  </div>
                  <Skeleton className="h-20 w-full" />
                </Specimen>
                <Specimen title="Tooltip" className="flex items-center gap-4">
                  <Tooltip content="Download PDF">
                    <IconButton aria-label="Download PDF" variant="outline">
                      <Download size={16} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip content="Shown below" side="bottom">
                    <Button variant="outline" size="sm">
                      Hover me
                    </Button>
                  </Tooltip>
                </Specimen>
              </div>
            </Section>

            {/* ------------------------------------------------------ dialogs */}
            <Section
              id="dialogs"
              title="Dialogs"
              description="Modal (sizes sm–full, Esc and backdrop close, focus handling) and ConfirmDialog for “are you sure?” questions."
            >
              <Specimen title="Modal & ConfirmDialog" className="flex gap-3">
                <Button onClick={() => setModalOpen(true)}>Open modal</Button>
                <Button variant="outline" onClick={() => setConfirmOpen(true)}>
                  Open confirm dialog
                </Button>
              </Specimen>
              <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title="Add company"
                description="The company receives an invitation email."
                footer={
                  <>
                    <Button variant="ghost" onClick={() => setModalOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={() => setModalOpen(false)}>
                      Create company
                    </Button>
                  </>
                }
              >
                <div className="space-y-4">
                  <Input
                    label="Company name"
                    placeholder="e.g. Alpine Retail AG"
                    required
                  />
                  <Input
                    label="Admin email"
                    type="email"
                    placeholder="admin@company.ch"
                  />
                  <Checkbox
                    label="Activate eBill right away"
                    checked
                    readOnly
                  />
                </div>
              </Modal>
              <ConfirmDialog
                open={confirmOpen}
                title="Confirm updates"
                description="Changing the biller details affects all future eBill invoices of this company."
                confirmLabel="Save & finish"
                onCancel={() => setConfirmOpen(false)}
                onConfirm={() => setConfirmOpen(false)}
              />
            </Section>

            {/* ------------------------------------------------------- legacy */}
            <Section
              id="legacy"
              title="Existing components"
              description="The library's existing primitives (components/UI.tsx) keep their exact API and now render through the design system, so modules that are not migrated yet already look the same. New code should use the design-system names on the right."
            >
              <div className="grid md:grid-cols-2 gap-5">
                <Specimen
                  title="Toggle → Switch, Input → Input"
                  className="space-y-5"
                  code={`<Toggle id="x" enabled={v} onChange={(id, v) => …} />  →  <Switch checked={v} onCheckedChange={…} />`}
                >
                  <Legacy.Toggle
                    id="legacy"
                    label="Legacy toggle"
                    enabled={legacyToggle}
                    onChange={(_, v) => setLegacyToggle(v)}
                  />
                  <Legacy.Input
                    label="Legacy input"
                    placeholder="Same look as Input"
                  />
                </Specimen>
                <Specimen
                  title="CustomSelect → Combobox, Radio.Group → RadioGroup"
                  className="space-y-5"
                  code={`<CustomSelect onSelect={…} />  →  <Combobox onChange={…} />`}
                >
                  <Legacy.CustomSelect
                    label="Legacy custom select"
                    value={legacySelect}
                    options={["Daily", "Weekly", "Monthly"]}
                    onSelect={setLegacySelect}
                  />
                  <Legacy.Radio.Group
                    id="legacy-radio"
                    label="Legacy radio group"
                    value={legacyRadio}
                    onChange={(_, v) => setLegacyRadio(v)}
                    options={[
                      { label: "Option A", value: "a" },
                      { label: "Option B", value: "b" },
                    ]}
                  />
                </Specimen>
              </div>
              <Specimen
                title="Button, Badge, Spinner (legacy)"
                className="flex flex-wrap items-center gap-3"
              >
                <Legacy.Button type="button">Legacy primary</Legacy.Button>
                <Legacy.Button type="button" variant="outline">
                  Legacy outline
                </Legacy.Button>
                <Legacy.Badge className={tone.success.soft}>
                  Legacy badge
                </Legacy.Badge>
                <Legacy.Spinner size="sm" />
              </Specimen>
            </Section>

            <footer className="pt-8 pb-4 border-t border-gray-200 dark:border-brand-border-dark flex flex-wrap items-center justify-between gap-3">
              <span className={type.caption}>
                Source: src/design-system in the WC library — see its README for
                the API and migration guide.
              </span>
              <Avatar name="Octo Suite" size="xs" />
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}

export default DesignSystemShowcase;
