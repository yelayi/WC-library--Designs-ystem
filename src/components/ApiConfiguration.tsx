import React, { useEffect, useState } from "react";
import { Card, Button, Input } from "./UI";
import {
  Plus,
  Trash2,
  Copy,
  Check,
  Server,
  Terminal,
  ChevronDown,
  ArrowLeft,
  Lock,
  Globe,
  ExternalLink,
} from "./Icons";

type TranslateFn = (key: string, variables?: Record<string, any>) => string;

export interface ApiProject {
  id: string;
  name: string;
  clientId: string;
  created: string;
  lastUsed: string;
}

export interface ApiConfigurationProps {
  channelId?: string | number;
  mdmChannelId?: string | number;
  onSave?: () => void;
  onFinish?: () => void;
  onCancel?: () => void;
  t?: TranslateFn;
  language?: string;
  initialProjects?: ApiProject[];
}

const defaultProjects: ApiProject[] = [
  {
    id: "1",
    name: "test",
    clientId: "e6m7JTwvtTg0buBEufXp3sYcWAH5k6GB75pTRojM",
    created: "04/11/2025, 15:20:37",
    lastUsed: "04/11/2025, 15:20:37",
  },
  {
    id: "2",
    name: "test 2",
    clientId: "DT98kMMlbd6gr9pHP1whUb2Rez0OjpWtWRXDas1H",
    created: "11/02/2026, 18:26:14",
    lastUsed: "11/02/2026, 18:26:14",
  },
];

const fallbackT: TranslateFn = (key) => key;

const apiCopy: Record<string, string> = {
  projects: "Projects",
  manage_api_projects: "Manage your API access projects.",
  new_project: "New Project",
  api_client_id: "Client ID",
  copy_client_id: "Copy Client ID",
  created: "Created",
  last_used: "Last Used",
  no_projects_found: "No Projects Found",
  create_first_project_desc:
    "Create a new project to generate API credentials for your integration.",
  create_first_project: "Create First Project",
  api_reference: "API Reference",
  tech_docs: "Technical documentation and endpoints.",
  documentation: "Documentation",
  authentication: "Authentication",
  v1_0_0: "v1.0.0",
  oas_3_0: "OAS 3.0",
  auth_desc:
    "This API provides OAuth 2.0 token generation for gate2b services. Use the Client ID from your projects above to authenticate via the token endpoint.",
  env_servers: "Environment Servers",
  https_auth_io_market_net_oauth:
    "https://auth.io-market.net/oauth2 - Production Server",
  https_auth_test_io_market_net_:
    "https://auth-test.io-market.net/oauth2 - Test Server",
  available_endpoints: "Available Endpoints",
  endpoint_documentation_details:
    "Endpoint documentation details would appear here.",
  example_request: "// Example Request",
  curl_x: "curl -X ",
  https_auth_io_market_net_oauth_1: '"https://auth.io-market.net/oauth2',
  settings: "Settings",
  inbound_channels: "Inbound Channels",
  go_back: "Go Back",
  create_project: "Create Project",
  project_name: "Project Name",
  e_g_erp_integration_prod: "e.g. ERP Integration Prod",
  this_name_will_identity_your_project:
    "This name will be used to identify your project in the dashboard.",
  what_happens_next: "What happens next?",
  api_next_step:
    "Once created, we'll generate a unique Client ID and Client Secret for this project. You'll need these credentials to authenticate your API requests.",
  cancel: "Cancel",
};

const generateClientId = () =>
  Array(40)
    .fill(0)
    .map(() => Math.random().toString(36).charAt(2))
    .join("");

export const ApiConfiguration: React.FC<ApiConfigurationProps> = ({
  t = fallbackT,
  initialProjects = defaultProjects,
}) => {
  const [view, setView] = useState<"LIST" | "FORM">("LIST");
  const [projects, setProjects] = useState<ApiProject[]>(initialProjects);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [newProjectName, setNewProjectName] = useState("");
  const [expandedEndpoint, setExpandedEndpoint] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setIsLoading(true);
    const timeoutId = window.setTimeout(() => {
      setLoading(false);
      setIsLoading(false);
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, []);

  const tx = (key: string) => {
    const translated = t(key);
    if (translated !== key) return translated;

    const adminKey = `${key}_admin`;
    const adminTranslated = t(adminKey);
    if (adminTranslated !== adminKey) return adminTranslated;

    return apiCopy[key] || key;
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Are you sure you want to delete this project?")) {
      setProjects(projects.filter((project) => project.id !== id));
    }
  };

  const handleCreate = () => {
    if (!newProjectName.trim()) return;

    const createdAt = new Date().toLocaleString("en-GB");
    const newProject: ApiProject = {
      id: Date.now().toString(),
      name: newProjectName,
      clientId: generateClientId(),
      created: createdAt,
      lastUsed: createdAt,
    };

    setProjects([...projects, newProject]);
    setNewProjectName("");
    setView("LIST");
  };

  const endpoints = [
    {
      id: "token",
      method: "POST",
      path: "/token",
      desc: t("generate_access_token_desc"),
      color: "bg-blue-600",
    },
    {
      id: "validate",
      method: "GET",
      path: "/validate",
      desc: t("validate_token_validity_desc"),
      color: "bg-green-600",
    },
    {
      id: "refresh",
      method: "POST",
      path: "/refresh",
      desc: t("refresh_expired_token_desc"),
      color: "bg-orange-600",
    },
  ];

  const renderList = () => (
    <div className="space-y-12 animate-in fade-in duration-500">
      <section>
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-sm font-black text-brand-text dark:text-brand-white uppercase tracking-widest">
              {tx("projects")}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {tx("manage_api_projects")}
            </p>
          </div>
          <Button
            onClick={() => setView("FORM")}
            disabled={loading}
            className="flex items-center gap-2 bg-brand-dark text-brand-white px-4 h-9 text-[10px] uppercase font-bold tracking-wider shadow-lg hover:bg-brand-dark/90"
          >
            <Plus size={14} strokeWidth={4} /> {tx("new_project")}
          </Button>
        </div>

        {projects.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {projects.map((project) => (
              <Card
                key={project.id}
                className="p-6 border border-gray-200 dark:border-brand-border-gray bg-brand-white dark:bg-brand-card-dark"
              >
                <div className="flex items-center gap-3 mb-6">
                  {!isLoading && (
                    <div className="w-8 h-8 rounded border border-gray-200 dark:border-brand-border-gray flex items-center justify-center text-gray-400">
                      <Server size={16} />
                    </div>
                  )}
                  <h4 className="text-lg font-bold text-brand-text dark:text-brand-white">
                    {project.name}
                  </h4>
                  {!isLoading && (
                    <div className="ml-auto flex items-center gap-2">
                      <button
                        onClick={() => handleDelete(project.id)}
                        disabled={loading}
                        className="text-gray-400 hover:text-red-500 transition-colors disabled:cursor-not-allowed"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-2 mb-8">
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                    {tx("api_client_id")}
                  </label>
                  <div className="relative group">
                    <div className="w-full bg-gray-50 dark:bg-brand-black border border-gray-200 dark:border-brand-border-gray rounded-[4px] h-10 flex items-center px-3 text-xs font-mono text-gray-600 dark:text-gray-300 overflow-hidden text-ellipsis whitespace-nowrap pr-10">
                      {project.clientId}
                    </div>
                    {!isLoading && (
                      <button
                        onClick={() => handleCopy(project.id, project.clientId)}
                        disabled={loading}
                        className="skeleton-ignore absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-brand-white transition-colors"
                        title={tx("copy_client_id")}
                      >
                        {copiedId === project.id ? (
                          <Check size={14} className="text-green-500" />
                        ) : (
                          <Copy size={14} />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] text-gray-500 dark:text-gray-500 font-medium pt-4 border-t border-gray-100 dark:border-[#222]">
                  <span>
                    {tx("created")}: {project.created}
                  </span>
                  <span>
                    {tx("last_used")}: {project.lastUsed}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-12 flex flex-col items-center justify-center text-center border-dashed border-2 bg-gray-50/50 dark:bg-brand-card-dark">
            {!isLoading && (
              <div className="w-16 h-16 bg-gray-100 dark:bg-brand-hover-dark rounded-full flex items-center justify-center mb-4 text-gray-400">
                <Terminal size={32} />
              </div>
            )}
            <h3 className="text-lg font-bold text-brand-text dark:text-brand-white mb-2">
              {tx("no_projects_found")}
            </h3>
            <p className="text-sm text-gray-500 mb-6 max-w-sm">
              {tx("create_first_project_desc")}
            </p>
            <Button onClick={() => setView("FORM")} disabled={loading}>
              {tx("create_first_project")}
            </Button>
          </Card>
        )}
      </section>

      <section>
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-sm font-black text-brand-text dark:text-brand-white uppercase tracking-widest">
              {tx("api_reference")}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {tx("tech_docs")}
            </p>
          </div>
          <Button
            variant="outline"
            disabled={loading}
            className="flex items-center gap-2 h-9 text-[10px] uppercase font-bold tracking-wider border-gray-300 dark:border-gray-600 text-gray-600 dark:text-brand-white hover:bg-gray-50 dark:hover:bg-[#222]"
          >
            {!isLoading && <ExternalLink size={14} />} {tx("documentation")}
          </Button>
        </div>

        <Card className="p-8 border border-gray-200 dark:border-brand-border-gray bg-brand-white dark:bg-brand-card-dark mb-8">
          <div className="flex flex-col gap-6">
            <div className="flex items-start gap-6">
              <div className="skeleton-icon w-16 h-16 rounded-[12px] bg-brand-dark/10 border border-brand-dark/30 flex items-center justify-center shrink-0">
                <Lock
                  size={32}
                  className="skeleton-icon text-brand-dark dark:text-[#a3b04c]"
                />
              </div>
              <div className="space-y-3 flex-1">
                <div className="flex items-center gap-3">
                  <h3 className="text-2xl font-bold text-brand-text dark:text-brand-white">
                    {tx("authentication")}
                  </h3>
                  <span className="bg-gray-100 dark:bg-[#222] text-gray-600 dark:text-gray-400 px-2 py-0.5 rounded text-[10px] font-bold border border-gray-200 dark:border-brand-secondary-medium-dark">
                    {tx("v1_0_0")}
                  </span>
                  <span className="bg-[#85EA2D] text-[#1a3a00] px-2 py-0.5 rounded text-[10px] font-bold border border-[#72cf26]">
                    {tx("oas_3_0")}
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed max-w-3xl">
                  {tx("auth_desc")}
                </p>
              </div>
            </div>

            <div className="bg-[#f9fafb] dark:bg-brand-black p-4 rounded-[6px] border border-gray-200 dark:border-[#222]">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2 block">
                {tx("env_servers")}
              </label>
              <div className="relative">
                <select className="w-full bg-brand-white dark:bg-brand-text border border-gray-300 dark:border-brand-border-gray rounded-[4px] h-10 pl-4 pr-10 text-sm font-mono text-brand-text dark:text-brand-white appearance-none focus:border-brand-medium focus:outline-none transition-colors cursor-pointer">
                  <option>{tx("https_auth_io_market_net_oauth")}</option>
                  <option>{tx("https_auth_test_io_market_net_")}</option>
                </select>
                {!isLoading && (
                  <ChevronDown
                    size={16}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
                  />
                )}
              </div>
            </div>
          </div>
        </Card>

        <div>
          <div className="flex items-center gap-2 mb-4 text-gray-500">
            {!isLoading && <Globe size={16} />}
            <h4 className="text-[10px] font-bold uppercase tracking-widest">
              {tx("available_endpoints")}
            </h4>
          </div>

          <div className="border border-gray-200 dark:border-brand-border-gray rounded-[6px] overflow-hidden bg-brand-white dark:bg-brand-card-dark divide-y divide-gray-200 dark:divide-[#222]">
            {endpoints.map((ep) => (
              <div key={ep.id} className="group">
                <button
                  onClick={() =>
                    setExpandedEndpoint(
                      expandedEndpoint === ep.id ? null : ep.id,
                    )
                  }
                  disabled={loading}
                  className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-brand-hover-dark transition-colors text-left"
                >
                  <div className="flex items-center gap-4">
                    <span
                      className={`px-3 py-1 text-brand-white text-[10px] font-bold rounded uppercase tracking-wider w-16 text-center ${ep.color}`}
                    >
                      {ep.method}
                    </span>
                    <span className="font-mono text-sm font-bold text-brand-text dark:text-brand-white">
                      {ep.path}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      - {ep.desc}
                    </span>
                  </div>
                  {!isLoading && (
                    <ChevronDown
                      size={16}
                      className={`text-gray-400 transition-transform ${expandedEndpoint === ep.id ? "rotate-180" : ""}`}
                    />
                  )}
                </button>

                {expandedEndpoint === ep.id && (
                  <div className="p-6 border-t border-gray-200 dark:border-[#222] bg-[#f9fafb] dark:bg-brand-black">
                    <p className="text-xs text-gray-500 mb-4">
                      {tx("endpoint_documentation_details")}
                    </p>
                    <div className="text-xs font-mono bg-brand-white dark:bg-brand-text p-4 border border-gray-200 dark:border-brand-border-gray rounded text-gray-400">
                      {tx("example_request")}
                      <br />
                      {tx("curl_x")}
                      {ep.method} {tx("https_auth_io_market_net_oauth_1")}
                      {ep.path}"
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );

  const renderForm = () => (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300 pt-8">
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => setView("LIST")}
          className="w-10 h-10 flex items-center justify-center text-brand-dark dark:text-white bg-white dark:bg-brand-card-dark border border-gray-200 dark:border-brand-border-dark hover:border-gray-300 dark:hover:border-brand-secondary-medium-dark rounded-full transition-all"
          title={tx("go_back")}
        >
          {!isLoading && <ArrowLeft size={20} />}
        </button>
        <div>
          <div className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">
            {tx("settings")} / {tx("inbound_channels")} / API / New
          </div>
          <h2 className="text-3xl font-light text-brand-text dark:text-white tracking-tight">
            {tx("new_project")}
          </h2>
        </div>
      </div>

      <Card className="max-w-2xl mx-auto p-10 mt-8 bg-brand-white dark:bg-brand-text border-t-4 border-t-brand-medium">
        <div className="flex items-center gap-4 mb-8 pb-6 border-b border-gray-100 dark:border-brand-border-gray">
          {!isLoading && (
            <div className="w-12 h-12 bg-brand-light dark:bg-brand-border-dark rounded-full flex items-center justify-center text-brand-dark dark:text-brand-white">
              <Server size={24} />
            </div>
          )}
          <div>
            <h3 className="text-lg font-bold text-brand-text dark:text-brand-white">
              {tx("create_project")}
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              {tx("create_first_project_desc")}
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400">
              {tx("project_name")} *
            </label>
            <Input
              value={newProjectName}
              onChange={(event) => setNewProjectName(event.target.value)}
              placeholder={tx("e_g_erp_integration_prod")}
              autoFocus
            />
            <p className="text-[10px] text-gray-400">
              {tx("this_name_will_identity_your_project")}
            </p>
          </div>

          <div className="bg-gray-50 dark:bg-brand-hover-dark p-4 rounded-[4px] border border-gray-200 dark:border-brand-border-gray flex gap-3">
            {!isLoading && (
              <Terminal
                size={16}
                className="text-brand-medium shrink-0 mt-0.5"
              />
            )}
            <div className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
              <p className="font-bold mb-1">{tx("what_happens_next")}</p>
              <p>{tx("api_next_step")}</p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-4 mt-10 pt-6 border-t border-gray-100 dark:border-brand-border-gray">
          <Button
            variant="ghost"
            onClick={() => setView("LIST")}
            disabled={loading}
            className="min-w-40 border border-gray-300 dark:border-gray-600 bg-white dark:bg-brand-text px-6 hover:bg-gray-50 dark:hover:bg-brand-hover-dark"
          >
            {tx("cancel")}
          </Button>
          <Button
            onClick={handleCreate}
            disabled={loading || !newProjectName.trim()}
            className="px-8 shadow-lg"
          >
            {tx("create_project")}
          </Button>
        </div>
      </Card>
    </div>
  );

  return (
    <div className={`min-h-screen ${isLoading ? "skeleton-active" : ""}`}>
      {view === "LIST" ? renderList() : renderForm()}
    </div>
  );
};

export default ApiConfiguration;
