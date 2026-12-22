/**
 * Dev-only preview of the WC library: the design system plus the real library screens
 * (eBill, channel and inbound forms, shared components), rendered exactly as hosts use them.
 * Writes are captured by previewNetwork.ts, never sent.
 */
import React, { useEffect, useState, useSyncExternalStore } from "react";
import { Moon, Network, Sun, Trash2, X } from "lucide-react";
import {
  Badge,
  Button,
  IconButton,
  Panel,
  Switch,
  Tabs,
  cn,
} from "../../index";
import { DesignSystemShowcase } from "../DesignSystemShowcase";
import { useTranslation } from "../../../language/LanguageContext";
import { AuthProvider } from "../../../contexts/AuthContext";
import { Toaster } from "../../../components/ToastContext";
import { EBillConfiguration } from "../../../components/EBillConfiguration";
import { EmailConfiguration } from "../../../components/EmailConfiguration";
import { PrintConfiguration } from "../../../components/PrintConfiguration";
import { EdiConfiguration } from "../../../components/EdiConfiguration";
import { SftpConfiguration } from "../../../components/SftpConfiguration";
import { EmailInboundConfiguration } from "../../../components/EmailInboundConfiguration";
import { ApiConfiguration } from "../../../components/ApiConfiguration";
import { ProcessConfiguration } from "../../../components/ProcessConfiguration";
import { DebitDirectTab } from "../../../components/DebitDirectTab";
import { Topbar } from "../../../components/Topbar";
import { Pagination } from "../../../components/Pagination";
import { DateRangeFilter } from "../../../components/DateRangeFilter";
import { EmptyTableState } from "../../../components/EmptyTableState";
import { UnsavedChangesModal } from "../../../components/UnsavedChangesModal";
import { CreateCompanyModal } from "../../../components/CreateCompanyModal";
import { AddUserModal } from "../../../components/AddUserModal";
import UserForm from "../../../components/UserForm";
import {
  capturedRequests,
  recordCallback,
  type CapturedRequest,
} from "./previewNetwork";

const ENTITY_ID = "preview-entity";

type View = "design-system" | "ebill" | "channels" | "common";
const VIEWS: { id: View; label: string }[] = [
  { id: "design-system", label: "Design system" },
  { id: "ebill", label: "eBill form" },
  { id: "channels", label: "Channel & inbound forms" },
  { id: "common", label: "Common components" },
];

const readView = (): View => {
  const hash = window.location.hash.replace("#", "");
  return (VIEWS.find((v) => v.id === hash)?.id ?? "design-system") as View;
};

const previewUser = {
  id: "preview-user",
  companyId: ENTITY_ID,
  email: "preview@octosuite.dev",
  firstName: "Preview",
  lastName: "User",
  role: "Administrator",
};

const fetchPreviewUser = async () => ({
  user: previewUser,
  ssoLogoutUrl: null,
  loginType: "admin",
  authenticated: true,
});

/* ------------------------------------------------------------------ helpers */

function PageShell({
  title,
  description,
  controls,
  children,
}: {
  title: string;
  description: string;
  controls?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="max-w-[1400px] mx-auto px-6 lg:px-10 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-brand-text dark:text-white">
            {title}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-3xl">
            {description}
          </p>
        </div>
        {controls && (
          <div className="flex flex-wrap items-center gap-4">{controls}</div>
        )}
      </div>
      {children}
    </div>
  );
}

function RequestsPanel({ onClose }: { onClose: () => void }) {
  const entries = useSyncExternalStore(
    capturedRequests.subscribe,
    capturedRequests.getSnapshot,
  );
  return (
    <aside
      aria-label="Captured requests"
      className="fixed right-4 bottom-4 z-[200] w-[min(560px,calc(100vw-2rem))] max-h-[70vh] flex flex-col bg-white dark:bg-brand-card-dark border border-gray-200 dark:border-brand-border-dark rounded-[10px] shadow-2xl"
    >
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-gray-200 dark:border-brand-border-dark">
        <div>
          <div className="text-sm font-semibold text-brand-text dark:text-white">
            Captured requests
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            Saves are not sent in the preview. This is exactly what the API
            would receive.
          </div>
        </div>
        <div className="flex gap-1">
          <IconButton
            aria-label="Clear"
            variant="ghost"
            onClick={capturedRequests.clear}
          >
            <Trash2 size={16} />
          </IconButton>
          <IconButton aria-label="Close" variant="ghost" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>
      </div>
      <div className="overflow-y-auto p-3 space-y-2">
        {entries.length === 0 && (
          <p className="text-sm text-gray-500 dark:text-gray-400 p-4 text-center">
            Nothing yet. Fill in a form and press save.
          </p>
        )}
        {entries.map((e: CapturedRequest) => (
          <div
            key={e.id}
            className="border border-gray-200 dark:border-brand-border-dark rounded-[6px] p-3"
          >
            <div className="flex items-center gap-2 text-xs">
              <Badge tone={e.kind === "callback" ? "info" : "brand"} size="sm">
                {e.method}
              </Badge>
              <span className="font-mono break-all text-brand-text dark:text-gray-200">
                {e.url}
              </span>
              <span className="ml-auto text-gray-400 shrink-0">{e.time}</span>
            </div>
            {e.body !== null && e.body !== undefined && (
              <pre className="mt-2 max-h-60 overflow-auto text-[11px] leading-relaxed font-mono bg-brand-lightest dark:bg-brand-surface-dark rounded-[4px] p-2 text-gray-700 dark:text-gray-300">
                {JSON.stringify(e.body, null, 2)}
              </pre>
            )}
          </div>
        ))}
      </div>
    </aside>
  );
}

/* -------------------------------------------------------------------- views */

function EBillView() {
  const [isAdmin, setIsAdmin] = useState(true);
  const [readOnly, setReadOnly] = useState(false);
  return (
    <PageShell
      title="eBill configuration"
      description="The real EBillConfiguration component, migrated to the design system. Sectors and health check load from the dev API; saving is captured in the requests panel."
      controls={
        <>
          <Switch
            label="Admin view"
            checked={isAdmin}
            onCheckedChange={setIsAdmin}
          />
          <Switch
            label="Read-only"
            checked={readOnly}
            onCheckedChange={setReadOnly}
          />
        </>
      }
    >
      <EBillConfiguration
        key={`${isAdmin}-${readOnly}`}
        isAdmin={isAdmin}
        readOnly={readOnly}
        entityId={ENTITY_ID}
        mdm_service_id={0}
        onCancel={() => recordCallback("onCancel")}
        onSubmit={(data) => recordCallback("onSubmit", data)}
        onFinish={() => recordCallback("onFinish")}
      />
    </PageShell>
  );
}

const EDI_CONNECTIONS = [
  {
    id: "17298",
    name: "Logistics Hub Zurich AG",
    email: "edi-gateway@logistics-hub.ch",
    direction: "SEND",
    type: "INVOICE",
  },
  {
    id: "15939",
    name: "Swiss Retail Solutions",
    email: "-",
    direction: "SEND",
    type: "DISPATCHNOTIFICATION",
  },
];

type ChannelId =
  | "email"
  | "print"
  | "edi"
  | "sftp"
  | "inbound-email"
  | "api"
  | "process"
  | "debit-direct";

const CHANNELS: { id: ChannelId; label: string; note: string }[] = [
  { id: "email", label: "eMail", note: "EmailConfiguration" },
  { id: "print", label: "Print", note: "PrintConfiguration" },
  { id: "edi", label: "EDI", note: "EdiConfiguration (sample connections)" },
  { id: "sftp", label: "SFTP inbound", note: "SftpConfiguration" },
  {
    id: "inbound-email",
    label: "eMail inbound",
    note: "EmailInboundConfiguration",
  },
  { id: "api", label: "API inbound", note: "ApiConfiguration" },
  { id: "process", label: "Process", note: "ProcessConfiguration" },
  { id: "debit-direct", label: "Debit direct", note: "DebitDirectTab" },
];

function ChannelsView() {
  const [channel, setChannel] = useState<ChannelId>("email");
  const current = CHANNELS.find((c) => c.id === channel)!;
  const callbacks = {
    onCancel: () => recordCallback(`${current.note} onCancel`),
    onFinish: () => recordCallback(`${current.note} onFinish`),
  };
  return (
    <PageShell
      title="Channel & inbound forms"
      description="The existing library forms. They still use components/UI.tsx, which now renders through the design system, so they already match the new look without any code change."
    >
      <Tabs
        variant="pill"
        items={CHANNELS.map((c) => ({ id: c.id, label: c.label }))}
        value={channel}
        onChange={(id) => setChannel(id as ChannelId)}
        aria-label="Library forms"
      />
      <p className="text-xs font-mono text-gray-500 dark:text-gray-400">
        &lt;{current.note.split(" ")[0]} /&gt;
      </p>
      <div key={channel}>
        {channel === "email" && (
          <EmailConfiguration entityId={ENTITY_ID} {...callbacks} />
        )}
        {channel === "print" && (
          <PrintConfiguration
            isAdmin
            mdm_entity_id={ENTITY_ID}
            adminTemplateData={null}
            {...callbacks}
          />
        )}
        {channel === "edi" && (
          <EdiConfiguration connections={EDI_CONNECTIONS} {...callbacks} />
        )}
        {channel === "sftp" && (
          <SftpConfiguration
            entityId={ENTITY_ID}
            onCancel={callbacks.onCancel}
            onSave={(settings) =>
              recordCallback("SftpConfiguration onSave", settings)
            }
          />
        )}
        {channel === "inbound-email" && (
          <EmailInboundConfiguration
            settings={{}}
            entityId={ENTITY_ID}
            onSave={(settings) =>
              recordCallback("EmailInboundConfiguration onSave", settings)
            }
            onCancel={callbacks.onCancel}
          />
        )}
        {channel === "api" && (
          <ApiConfiguration
            onSave={() => recordCallback("ApiConfiguration onSave")}
            {...callbacks}
          />
        )}
        {channel === "process" && (
          <ProcessConfiguration entityId={ENTITY_ID} {...callbacks} />
        )}
        {channel === "debit-direct" && <DebitDirectTab />}
      </div>
    </PageShell>
  );
}

function CommonView() {
  const { t } = useTranslation();
  const [page, setPage] = useState(3);
  const [range, setRange] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [modal, setModal] = useState<null | "unsaved" | "company" | "user">(
    null,
  );
  const tr = (key: string) => t(key as never);

  return (
    <PageShell
      title="Common components"
      description="Shared library components every module uses. Same props as before; the look comes from the design system."
    >
      <Panel title="Topbar" description="<Topbar /> as the hosts render it.">
        <div className="relative border border-gray-200 dark:border-brand-border-dark rounded-[6px] overflow-visible">
          <Topbar
            toggleSidebar={() => setCollapsed((c) => !c)}
            collapsed={collapsed}
            user={{
              firstName: previewUser.firstName,
              lastName: previewUser.lastName,
              email: previewUser.email,
            }}
            loginType="admin"
            onSignOut={() => recordCallback("Topbar onSignOut")}
            onNavigateProfile={() => recordCallback("Topbar onNavigateProfile")}
            enableApiSearch={false}
          />
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Pagination" description="<Pagination />">
          <Pagination
            currentPage={page}
            totalPages={12}
            onPageChange={setPage}
          />
        </Panel>
        <Panel title="Date range filter" description="<DateRangeFilter />">
          <div className="flex flex-wrap items-center gap-4">
            <DateRangeFilter onFilterChange={setRange} />
            <span className="text-xs font-mono text-gray-500">
              value: {range || "—"}
            </span>
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Empty state (table)"
          description="<EmptyTableState variant='table' />"
        >
          <EmptyTableState
            variant="table"
            title="No records found"
            description="No matching entries were found for the current filters."
          />
        </Panel>
        <Panel
          title="Empty state (card)"
          description="<EmptyTableState variant='card' />"
        >
          <EmptyTableState
            variant="card"
            title="No users yet"
            description="Invite the first user to this company."
            actionLabel="Add user"
            onAction={() => setModal("user")}
          />
        </Panel>
      </div>

      <Panel
        title="Modals"
        description="UnsavedChangesModal, CreateCompanyModal and AddUserModal. Saving is captured, not sent."
      >
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => setModal("unsaved")}>
            Unsaved changes
          </Button>
          <Button variant="outline" onClick={() => setModal("company")}>
            Create company
          </Button>
          <Button onClick={() => setModal("user")}>Add user</Button>
        </div>
      </Panel>

      <Panel
        title="User form"
        description="<UserForm isUserEditMode={false} />"
      >
        <UserForm
          isUserEditMode={false}
          companyId={ENTITY_ID}
          t={tr}
          onSuccess={() => recordCallback("UserForm onSuccess")}
          onCancel={() => recordCallback("UserForm onCancel")}
        />
      </Panel>

      <UnsavedChangesModal
        open={modal === "unsaved"}
        onCancel={() => setModal(null)}
        onConfirm={() => {
          recordCallback("UnsavedChangesModal onConfirm");
          setModal(null);
        }}
      />
      <CreateCompanyModal
        isOpen={modal === "company"}
        onClose={() => setModal(null)}
        title={tr("new_company")}
        onSuccess={(company) =>
          recordCallback("CreateCompanyModal onSuccess", company)
        }
      />
      <AddUserModal
        isOpen={modal === "user"}
        onClose={() => setModal(null)}
        entityId={ENTITY_ID}
        companyId={ENTITY_ID}
        onSuccess={(user) => recordCallback("AddUserModal onSuccess", user)}
      />
    </PageShell>
  );
}

/* ---------------------------------------------------------------------- app */

function useThemeToggle() {
  const [dark, setDark] = useState(() => {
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
  return [dark, () => setDark((d) => !d)] as const;
}

export function PreviewApp() {
  const [view, setView] = useState<View>(readView);
  const [showRequests, setShowRequests] = useState(false);
  const [dark, toggleDark] = useThemeToggle();
  const language = useTranslation((s) => s.language);
  const setLanguage = useTranslation((s) => s.setLanguage);
  const entries = useSyncExternalStore(
    capturedRequests.subscribe,
    capturedRequests.getSnapshot,
  );

  useEffect(() => {
    const onHash = () => setView(readView());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // Open the panel when a save is captured.
  useEffect(() => {
    if (entries.length) setShowRequests(true);
  }, [entries.length]);

  const go = (id: string) => {
    window.location.hash = id;
    setView(id as View);
  };

  return (
    <AuthProvider fetchUser={fetchPreviewUser}>
      <div className="flex flex-col h-screen bg-brand-lightest dark:bg-brand-surface-dark font-sans">
        <header className="shrink-0 flex items-center gap-6 px-5 h-14 bg-white dark:bg-brand-black border-b border-gray-200 dark:border-brand-border-dark">
          <div className="flex items-center gap-2 shrink-0">
            <span className="w-7 h-7 rounded-[6px] bg-brand-dark text-white text-[11px] font-bold flex items-center justify-center">
              WC
            </span>
            <span className="text-sm font-semibold text-brand-text dark:text-white">
              Library preview
            </span>
          </div>
          <Tabs
            variant="segmented"
            size="sm"
            items={VIEWS}
            value={view}
            onChange={go}
            aria-label="Preview sections"
          />
          <div className="ml-auto flex items-center gap-2">
            <Tabs
              variant="segmented"
              size="sm"
              items={[
                { id: "en", label: "EN" },
                { id: "de", label: "DE" },
              ]}
              value={language}
              onChange={(lang) => setLanguage(lang as "en" | "de")}
              aria-label="Language"
            />
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Network size={14} />}
              onClick={() => setShowRequests((s) => !s)}
            >
              Requests{entries.length ? ` (${entries.length})` : ""}
            </Button>
            {view !== "design-system" && (
              <IconButton
                aria-label={dark ? "Light mode" : "Dark mode"}
                variant="outline"
                onClick={toggleDark}
              >
                {dark ? <Sun size={16} /> : <Moon size={16} />}
              </IconButton>
            )}
          </div>
        </header>

        <main
          className={cn(
            "flex-1 min-h-0",
            view === "design-system" ? "overflow-hidden" : "overflow-y-auto",
          )}
        >
          {view === "design-system" && (
            <DesignSystemShowcase className="h-full" />
          )}
          {view === "ebill" && <EBillView />}
          {view === "channels" && <ChannelsView />}
          {view === "common" && <CommonView />}
        </main>
      </div>
      {showRequests && <RequestsPanel onClose={() => setShowRequests(false)} />}
      <Toaster />
    </AuthProvider>
  );
}

export default PreviewApp;
