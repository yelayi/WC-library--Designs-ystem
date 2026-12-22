import { translations } from "./locales";

/**
 * Normalizes search text by converting to lowercase and stripping diacritics/accents.
 */
export const normalizeSearchText = (value: string): string => {
  if (!value) return "";
  return value
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
};

/**
 * Represents a single searchable navigation item in the Topbar global search dialog.
 */
export interface SearchItem {
  id: string;
  title: string;
  titleKey?: keyof typeof translations.en;
  category:
    | "Main Menu"
    | "Transactions"
    | "Settings"
    | "Company Navigation"
    | "Companies"
    | "Files"
    | string;
  categoryKey?: keyof typeof translations.en;
  path: string;
  keywords?: string[];
  keywordsDe?: string[];
  iconName?: string;
  subtitle?: string;
  isApiResult?: boolean;
  type?: string;
  groupStatus?: string;
  metadata?: Record<string, any>;
}

/**
 * Backend Search API types corresponding to GET /search endpoint
 */
export interface SearchApiItem {
  id: string;
  title: string;
  subtitle?: string;
  url: string;
  [key: string]: any;
}

export interface SearchApiGroup {
  type: string;
  status: "ok" | "timeout" | string;
  items: SearchApiItem[];
  took_ms?: number;
}

export interface SearchApiResponse {
  query: string;
  partial: boolean;
  took_ms: number;
  groups: SearchApiGroup[];
}

export interface SearchApiParams {
  q: string;
  scope?: "all" | "transactions" | "companies" | string;
  limit?: number;
}

/**
 * Standard search items for Octosuite client application.
 */
export const OCTOSUITE_SEARCH_ITEMS: SearchItem[] = [
  // Main Menu
  {
    id: "octosuite-dashboard",
    title: "Dashboard",
    titleKey: "dashboard",
    category: "Main Menu",
    path: "/dashboard",
    keywords: [
      "dashboard",
      "home",
      "overview",
      "metrics",
      "stats",
      "main",
      "analytics",
    ],
    keywordsDe: [
      "dashboard",
      "übersicht",
      "startseite",
      "kennzahlen",
      "statistiken",
      "hauptseite",
    ],
    iconName: "LayoutDashboard",
  },
  {
    id: "octosuite-transactions",
    title: "Transactions",
    titleKey: "invoices",
    category: "Transactions",
    path: "/debtors/invoice",
    keywords: [
      "transactions",
      "invoices",
      "customer invoices",
      "receivables",
      "sales",
      "billing",
    ],
    keywordsDe: [
      "transaktione",
      "transaktion",
      "kundenrechnungen",
      "rechnungen",
      "rechnung",
      "faktura",
    ],
    iconName: "FileText",
  },
  {
    id: "octosuite-logs",
    title: "System Logs",
    titleKey: "logs",
    category: "Main Menu",
    path: "/logs",
    keywords: [
      "logs",
      "activity logs",
      "audit trail",
      "events",
      "system logs",
      "history",
    ],
    keywordsDe: [
      "logs",
      "protokoll",
      "protokolle",
      "systemprotokoll",
      "ereignisse",
      "historie",
      "aktivität",
    ],
    iconName: "Activity",
  },
  // {
  //   id: 'octosuite-onboarding',
  //   title: 'Onboarding & Product Tour',
  //   titleKey: 'onboarding',
  //   category: 'Main Menu',
  //   path: '/onboarding',
  //   keywords: ['onboarding', 'tour', 'product tour', 'help', 'guide', 'getting started', 'setup'],
  //   keywordsDe: ['einarbeitung', 'rundgang', 'produkt-tour', 'hilfe', 'anleitung', 'erste schritte'],
  //   iconName: 'PlayCircle'
  // },

  // Settings
  {
    id: "octosuite-settings-profile",
    title: "My Profile",
    titleKey: "profile",
    category: "Settings",
    path: "/settings/profile",
    keywords: [
      "my profile",
      "profile",
      "account",
      "password",
      "user info",
      "me",
      "personal",
    ],
    keywordsDe: [
      "mein profil",
      "profil",
      "konto",
      "passwort",
      "benutzerdaten",
      "persönlich",
    ],
    iconName: "User",
  },
  {
    id: "octosuite-settings-users",
    title: "User Management",
    titleKey: "users",
    category: "Settings",
    path: "/settings/users",
    keywords: [
      "user management",
      "users",
      "permissions",
      "roles",
      "team",
      "accounts",
      "members",
    ],
    keywordsDe: [
      "benutzerverwaltung",
      "benutzer",
      "nutzer",
      "mitarbeiter",
      "rollen",
      "rechte",
      "mitglieder",
    ],
    iconName: "User",
  },
  {
    id: "octosuite-settings-users-activity",
    title: "User Activity Dashboard",
    titleKey: "activity",
    category: "Settings",
    path: "/settings/users/activity",
    keywords: [
      "user activity",
      "activity dashboard",
      "user logs",
      "user stats",
      "audit",
    ],
    keywordsDe: [
      "nutzeraktivität",
      "benutzeraktivität",
      "aktivitäts-dashboard",
      "benutzerprotokoll",
    ],
    iconName: "Activity",
  },
  {
    id: "octosuite-settings-users-create",
    title: "Create User",
    titleKey: "create_user",
    category: "Settings",
    path: "/settings/users/create",
    keywords: ["create user", "new user", "add user", "register user"],
    keywordsDe: [
      "benutzer erstellen",
      "neuer benutzer",
      "benutzer hinzufügen",
      "nutzer anlegen",
    ],
    iconName: "User",
  },
  {
    id: "octosuite-settings-outbound-overview",
    title: "Outbound Channel Overview",
    titleKey: "channel_settings",
    category: "Settings",
    path: "/settings/outbound/overview",
    keywords: [
      "outbound",
      "outbound overview",
      "email outbound",
      "ebill",
      "print",
    ],
    keywordsDe: [
      "ausgehende kanäle",
      "ausgangskanäle",
      "kanäle übersicht",
      "ebill",
      "druck",
    ],
    iconName: "Settings",
  },
  // {
  //   id: 'octosuite-settings-outbound-priority',
  //   title: 'Outbound Priority',
  //   titleKey: 'channel_priority',
  //   category: 'Settings',
  //   path: '/settings/outbound/priority',
  //   keywords: ['outbound priority', 'priority', 'routing'],
  //   keywordsDe: ['ausgangspriorität', 'kanalpriorität', 'priorität'],
  //   iconName: 'Settings'
  // },
  {
    id: "octosuite-outbound-ebill-config",
    title: "eBill Outbound Configuration",
    titleKey: "ebill_configuration",
    category: "Settings",
    path: "/settings/outbound/ebill",
    keywords: [
      "ebill configuration",
      "outbound ebill",
      "ebill settings",
      "electronic billing",
    ],
    keywordsDe: [
      "ebill konfiguration",
      "ebill einstellungen",
      "elektronische rechnung",
    ],
    iconName: "Settings",
  },
  {
    id: "octosuite-outbound-email-config",
    title: "Email Outbound Configuration",
    titleKey: "email_configuration",
    category: "Settings",
    path: "/settings/outbound/email",
    keywords: [
      "email configuration",
      "outbound email",
      "email settings",
      "smtp",
    ],
    keywordsDe: [
      "e-mail konfiguration",
      "e-mail einstellungen",
      "ausgehende e-mail",
    ],
    iconName: "Settings",
  },
  {
    id: "octosuite-outbound-print-config",
    title: "Print Outbound Configuration",
    titleKey: "print_settings",
    category: "Settings",
    path: "/settings/outbound/print",
    keywords: [
      "print configuration",
      "outbound print",
      "print settings",
      "postal mail",
    ],
    keywordsDe: ["druck konfiguration", "druckeinstellungen", "postversand"],
    iconName: "Settings",
  },
  {
    id: "octosuite-settings-inbound-overview",
    title: "Inbound Channel Overview",
    titleKey: "inbound_communication",
    category: "Settings",
    path: "/settings/inbound/overview",
    keywords: ["inbound", "inbound overview", "sftp", "api", "email inbound"],
    keywordsDe: [
      "eingehende kanäle",
      "eingangskanäle",
      "sftp",
      "api",
      "e-mail eingang",
    ],
    iconName: "Settings",
  },
  {
    id: "octosuite-inbound-sftp-config",
    title: "SFTP Inbound Configuration",
    titleKey: "sftp_configuration",
    category: "Settings",
    path: "/settings/inbound/sftp",
    keywords: [
      "sftp configuration",
      "inbound sftp",
      "sftp settings",
      "file transfer",
    ],
    keywordsDe: [
      "sftp konfiguration",
      "sftp einstellungen",
      "dateiübertragung",
    ],
    iconName: "Settings",
  },
  {
    id: "octosuite-inbound-email-config",
    title: "Email Inbound Configuration",
    titleKey: "email_inbound_configuration",
    category: "Settings",
    path: "/settings/inbound/email",
    keywords: ["email inbound configuration", "inbound email", "email parser"],
    keywordsDe: [
      "e-mail eingangskonfiguration",
      "e-mail parser",
      "posteingang",
    ],
    iconName: "Settings",
  },
  // {
  //   id: 'octosuite-inbound-api-config',
  //   title: 'API Inbound Configuration',
  //   titleKey: 'api_config_title',
  //   category: 'Settings',
  //   path: '/settings/inbound/api',
  //   keywords: ['api inbound configuration', 'inbound api', 'api settings', 'webhook'],
  //   keywordsDe: ['api konfiguration', 'api schnittstelle', 'schnittstelle', 'webhook'],
  //   iconName: 'Settings'
  // },
  {
    id: "octosuite-settings-process-config",
    title: "Process Configuration",
    titleKey: "process_configuration",
    category: "Settings",
    path: "/settings/process-config",
    keywords: [
      "process configuration",
      "process config",
      "workflows",
      "rules",
      "automation",
    ],
    keywordsDe: [
      "prozesskonfiguration",
      "prozesse",
      "abläufe",
      "regeln",
      "automatisierung",
    ],
    iconName: "Settings",
  },
  // {
  //   id: 'octosuite-settings-plans',
  //   title: 'Plans & Billing',
  //   titleKey: 'plans',
  //   category: 'Settings',
  //   path: '/settings/plans',
  //   keywords: ['plans', 'billing', 'subscription', 'pricing', 'plan settings'],
  //   keywordsDe: ['pläne', 'rechnungsstellung', 'abonnenten', 'preise', 'tarif'],
  //   iconName: 'CreditCard'
  // },
  {
    id: "octosuite-settings-logs",
    title: "Settings Audit Logs",
    titleKey: "settings_logs",
    category: "Settings",
    path: "/settings/logs",
    keywords: [
      "settings logs",
      "settings audit",
      "configuration logs",
      "audit history",
    ],
    keywordsDe: [
      "einstellungsprotokoll",
      "audit log",
      "konfigurationsprotokoll",
      "historie",
    ],
    iconName: "Activity",
  },
];

export const OCTOSUITE_ADMIN_SEARCH_ITEMS: SearchItem[] = [
  // Main Menu & Top Navigation
  {
    id: "admin-dashboard",
    title: "Admin Dashboard",
    titleKey: "dashboard",
    category: "Main Menu",
    path: "/dashboard",
    keywords: [
      "dashboard",
      "admin dashboard",
      "home",
      "overview",
      "metrics",
      "stats",
      "main",
      "analytics",
    ],
    keywordsDe: [
      "admin dashboard",
      "dashboard",
      "übersicht",
      "startseite",
      "kennzahlen",
      "hauptseite",
    ],
    iconName: "LayoutDashboard",
  },
  {
    id: "admin-companies",
    title: "Companies",
    titleKey: "companies_admin",
    category: "Main Menu",
    path: "/companies",
    keywords: [
      "companies",
      "company",
      "tenants",
      "clients",
      "enterprises",
      "organizations",
      "list",
    ],
    keywordsDe: [
      "firmen",
      "firma",
      "unternehmen",
      "mandanten",
      "kunden",
      "betriebe",
      "organisationen",
      "liste",
    ],
    iconName: "Building",
  },
  {
    id: "admin-transactions",
    title: "Transactions",
    titleKey: "transactions",
    category: "Transactions",
    path: "/debtors/invoice",
    keywords: [
      "transactions",
      "invoices",
      "customer invoices",
      "receivables",
      "sales",
      "billing",
    ],
    keywordsDe: [
      "schuldner",
      "debitoren",
      "debitore",
      "rechnungen",
      "rechnung",
      "faktura",
    ],
    iconName: "FileText",
  },
  {
    id: "admin-logs",
    title: "System Logs",
    titleKey: "logs",
    category: "Main Menu",
    path: "/logs",
    keywords: [
      "logs",
      "activity logs",
      "audit trail",
      "events",
      "system logs",
      "history",
    ],
    keywordsDe: [
      "logs",
      "protokoll",
      "protokolle",
      "systemprotokoll",
      "ereignisse",
      "historie",
    ],
    iconName: "Activity",
  },
  // {
  //   id: 'admin-onboarding',
  //   title: 'Onboarding & Product Tour',
  //   titleKey: 'onboarding',
  //   category: 'Main Menu',
  //   path: '/onboarding',
  //   keywords: ['onboarding', 'tour', 'product tour', 'help', 'guide', 'getting started', 'setup'],
  //   keywordsDe: ['einarbeitung', 'rundgang', 'produkt-tour', 'hilfe', 'anleitung'],
  //   iconName: 'PlayCircle'
  // },

  // Settings
  {
    id: "admin-settings-profile",
    title: "My Profile",
    titleKey: "profile",
    category: "Settings",
    path: "/settings/profile",
    keywords: [
      "my profile",
      "profile",
      "account",
      "password",
      "user info",
      "me",
      "personal",
    ],
    keywordsDe: ["mein profil", "profil", "konto", "passwort", "benutzerdaten"],
    iconName: "User",
  },
  {
    id: "admin-settings-organization",
    title: "Organization Profile",
    titleKey: "organization",
    category: "Settings",
    path: "/settings/organization",
    keywords: [
      "organization",
      "general settings",
      "company profile",
      "organization profile",
      "org",
    ],
    keywordsDe: [
      "organisation",
      "organisationsprofil",
      "firmendaten",
      "allgemeine einstellungen",
    ],
    iconName: "Building",
  },
  // {
  //   id: 'admin-settings-channels',
  //   title: 'Channel Settings',
  //   titleKey: 'channel_settings',
  //   category: 'Settings',
  //   path: '/settings/channels',
  //   keywords: ['channel settings', 'channels', 'ebill', 'edi', 'email', 'print', 'sftp', 'api'],
  //   keywordsDe: ['kanalverwaltung', 'kanaleinstellungen', 'kommunikationskanäle', 'kanäle'],
  //   iconName: 'Settings'
  // },
  // {
  //   id: 'admin-settings-channels-priority',
  //   title: 'Channel Priority',
  //   titleKey: 'channel_priority',
  //   category: 'Settings',
  //   path: '/settings/channels/priority',
  //   keywords: ['channel priority', 'priority', 'outbound priority', 'routing'],
  //   keywordsDe: ['kanalpriorität', 'priorität', 'ausgangspriorität'],
  //   iconName: 'Settings'
  // },
  // {
  //   id: 'admin-settings-plans',
  //   title: 'Plans & Billing',
  //   titleKey: 'plans',
  //   category: 'Settings',
  //   path: '/settings/plans',
  //   keywords: ['plans', 'billing', 'subscription', 'pricing', 'plan settings'],
  //   keywordsDe: ['pläne', 'rechnungsstellung', 'abonnenten', 'preise'],
  //   iconName: 'CreditCard'
  // },
  {
    id: "admin-settings-logs",
    title: "Settings Audit Logs",
    titleKey: "settings_logs",
    category: "Settings",
    path: "/settings/logs",
    keywords: [
      "settings logs",
      "settings audit",
      "configuration logs",
      "audit history",
    ],
    keywordsDe: [
      "einstellungsprotokoll",
      "audit log",
      "konfigurationsprotokoll",
    ],
    iconName: "Activity",
  },

  // Company Navigation & Tabs
  {
    id: "admin-company-overview-tab",
    title: "Company Overview Tab",
    titleKey: "company_details",
    category: "Company Navigation",
    path: "/companies?tab=OVERVIEW",
    keywords: [
      "company overview",
      "company detail",
      "entity overview",
      "company tab",
      "overview",
    ],
    keywordsDe: [
      "firmenübersicht",
      "firmendetails",
      "unternehmensübersicht",
      "übersicht tab",
      "firma",
    ],
    iconName: "Building",
  },
  {
    id: "admin-company-transactions-tab",
    title: "Company Transactions Tab",
    titleKey: "transactions",
    category: "Company Navigation",
    path: "/companies?tab=TRANSACTIONS",
    keywords: [
      "company transactions",
      "company invoices",
      "entity invoices",
      "transactions tab",
    ],
    keywordsDe: [
      "firmen transaktionen",
      "transaktionen",
      "transaktion",
      "unternehmenskäufe",
      "rechnungen tab",
    ],
    iconName: "FileText",
  },
  {
    id: "admin-company-users-tab",
    title: "Company Users Tab",
    titleKey: "users",
    category: "Company Navigation",
    path: "/companies?tab=USERS",
    keywords: ["company users", "entity users", "company team", "users tab"],
    keywordsDe: [
      "firmenbenutzer",
      "benutzer",
      "nutzer",
      "unternehmensbenutzer",
      "benutzer tab",
    ],
    iconName: "User",
  },
  {
    id: "admin-company-channels-tab",
    title: "Company Channels Tab",
    titleKey: "channels",
    category: "Company Navigation",
    path: "/companies?tab=CHANNELS",
    keywords: [
      "company channels",
      "entity channels",
      "channels tab",
      "sftp",
      "ebill",
      "email",
      "print",
    ],
    keywordsDe: [
      "firmenkanäle",
      "kanäle",
      "unternehmenskanäle",
      "kanäle tab",
      "sftp",
      "ebill",
      "email",
      "print",
    ],
    iconName: "Settings",
  },
  {
    id: "admin-company-process-config-tab",
    title: "Company Process Configuration Tab",
    titleKey: "process_configuration",
    category: "Company Navigation",
    path: "/companies?tab=PROCESS_CONFIGURATION",
    keywords: [
      "company process configuration",
      "company process config",
      "process tab",
      "automation rules",
    ],
    keywordsDe: [
      "firmen prozesskonfiguration",
      "prozesse",
      "automatisierungsregeln",
      "prozess tab",
    ],
    iconName: "Settings",
  },
  {
    id: "admin-company-transaction-logs-tab",
    title: "Company Transaction Logs Tab",
    titleKey: "logs",
    category: "Company Navigation",
    path: "/companies?tab=TRANSACTION_LOGS",
    keywords: ["company transaction logs", "transaction audit", "company logs"],
    keywordsDe: ["transaktionsprotokoll", "transaktions-logs", "protokolle"],
    iconName: "Activity",
  },
  {
    id: "admin-company-system-logs-tab",
    title: "Company System Logs Tab",
    titleKey: "logs",
    category: "Company Navigation",
    path: "/companies?tab=SYSTEM_LOGS",
    keywords: ["company system logs", "company logs", "system logs tab"],
    keywordsDe: ["systemprotokoll", "system-logs", "protokolle"],
    iconName: "Activity",
  },
];

/**
 * Global search items for SmartDoc Admin application shell.
 * Defines main menu routes and settings workspace pages with multi-language keywords for global search.
 */
export const SMARTDOC_ADMIN_SEARCH_ITEMS: SearchItem[] = [
  // Main Menu
  {
    id: "smartdoc-dashboard",
    title: "Dashboard",
    titleKey: "dashboard",
    category: "Main Menu",
    path: "/dashboard",
    keywords: [
      "dashboard",
      "home",
      "overview",
      "metrics",
      "stats",
      "clerk dashboard",
      "analytics",
    ],
    keywordsDe: ["dashboard", "übersicht", "startseite", "hauptseite"],
    iconName: "LayoutDashboard",
  },
  {
    id: "smartdoc-queue",
    title: "Queue Management",
    titleKey: "queue_management",
    category: "Main Menu",
    path: "/queue",
    keywords: [
      "queue",
      "queue management",
      "pending documents",
      "workflow queue",
      "documents queue",
      "processing",
    ],
    keywordsDe: [
      "warteschlange",
      "warteschlangenverwaltung",
      "dokumente",
      "ausstehend",
    ],
    iconName: "Activity",
  },
  {
    id: "smartdoc-batches",
    title: "Batches",
    titleKey: "smartdocs_col_batch",
    category: "Main Menu",
    path: "/batches",
    keywords: [
      "batches",
      "batch dashboard",
      "document batches",
      "batch management",
      "groups",
    ],
    keywordsDe: ["stapel", "stapelverarbeitung", "chargen", "stapelverwaltung"],
    iconName: "Archive",
  },
  {
    id: "smartdoc-review",
    title: "Invoice Workflow",
    titleKey: "smartdocs_invoice_workflow",
    category: "Main Menu",
    path: "/review",
    keywords: [
      "review",
      "review workspace",
      "invoice workflow",
      "ocr validation",
      "document review",
      "invoices",
      "verification",
    ],
    keywordsDe: [
      "prüfung",
      "prüfungsbereich",
      "rechnungs-workflow",
      "ocr-prüfung",
      "validierung",
      "rechnungen",
    ],
    iconName: "FileText",
  },
  {
    id: "smartdoc-history",
    title: "Audit Trail",
    titleKey: "smartdocs_audit_trail",
    category: "Main Menu",
    path: "/history",
    keywords: [
      "history",
      "audit trail",
      "activity log",
      "document history",
      "logs",
      "audit",
    ],
    keywordsDe: [
      "historie",
      "verlauf",
      "audit-trail",
      "protokoll",
      "dokumentenverlauf",
    ],
    iconName: "Activity",
  },
  {
    id: "smartdoc-archive",
    title: "Archive",
    titleKey: "archive",
    category: "Main Menu",
    path: "/archive",
    keywords: [
      "archive",
      "archived documents",
      "document archive",
      "storage",
      "saved",
    ],
    keywordsDe: [
      "archiv",
      "archivierte dokumente",
      "dokumentenarchiv",
      "speicher",
    ],
    iconName: "Archive",
  },
  {
    id: "smartdoc-admin-dashboard",
    title: "Admin Dashboard",
    titleKey: "dashboard",
    category: "Main Menu",
    path: "/admin",
    keywords: [
      "admin",
      "admin dashboard",
      "system admin",
      "administration",
      "metrics",
    ],
    keywordsDe: ["admin", "verwaltung", "systemadministrator", "übersicht"],
    iconName: "LayoutDashboard",
  },

  // Settings
  {
    id: "smartdoc-settings-validation",
    title: "Routing & Validation Engine",
    titleKey: "smartdocs_routing_validation",
    category: "Settings",
    path: "/settings/validation",
    keywords: [
      "validation",
      "validation engine",
      "routing",
      "rules",
      "ocr validation",
      "processing rules",
    ],
    keywordsDe: [
      "validierung",
      "routing",
      "validierungsmodul",
      "regeln",
      "prozessregeln",
    ],
    iconName: "Settings",
  },
  {
    id: "smartdoc-settings-workflow",
    title: "Workflow Settings",
    titleKey: "smartdocs_workflow_settings",
    category: "Settings",
    path: "/settings/workflow",
    keywords: [
      "workflow settings",
      "workflow configuration",
      "approval rules",
      "process flow",
    ],
    keywordsDe: [
      "workflow-einstellungen",
      "ablaufkonfiguration",
      "genehmigungsregeln",
      "prozessfluss",
    ],
    iconName: "Settings",
  },
  {
    id: "smartdoc-settings-general",
    title: "General Settings",
    titleKey: "general_settings",
    category: "Settings",
    path: "/settings/general",
    keywords: [
      "general settings",
      "system settings",
      "configuration",
      "general",
    ],
    keywordsDe: ["allgemeine einstellungen", "einstellungen", "konfiguration"],
    iconName: "Settings",
  },
  {
    id: "smartdoc-settings-users",
    title: "User Management",
    titleKey: "user_management",
    category: "Settings",
    path: "/settings/users",
    keywords: [
      "user management",
      "users",
      "permissions",
      "roles",
      "team",
      "accounts",
      "members",
    ],
    keywordsDe: [
      "benutzerverwaltung",
      "benutzer",
      "nutzer",
      "mitarbeiter",
      "rollen",
      "rechte",
    ],
    iconName: "User",
  },
  {
    id: "smartdoc-settings-batches",
    title: "Batch Configuration",
    titleKey: "smartdocs_batch_config",
    category: "Settings",
    path: "/settings/batches",
    keywords: [
      "batch configuration",
      "batch settings",
      "batch rules",
      "batch setup",
    ],
    keywordsDe: ["stapelkonfiguration", "stapeleinstellungen", "stapelregeln"],
    iconName: "Settings",
  },
];

export const DEFAULT_SEARCH_ITEMS = OCTOSUITE_ADMIN_SEARCH_ITEMS;

/**
 * Trims leading/trailing and duplicate whitespace from search string.
 */
export const cleanSearchQuery = (query: string): string => {
  return (query || "").trim().replace(/\s+/g, " ");
};

/**
 * Validates search query according to API specification:
 * - Minimum 2 characters
 * - Maximum 100 characters
 */
export const isValidSearchQuery = (query: string): boolean => {
  const cleaned = cleanSearchQuery(query);
  return cleaned.length >= 2 && cleaned.length <= 100;
};

/**
 * Maps backend API group types (e.g. 'company', 'transaction', 'file') to human-readable category labels.
 */
export const formatGroupTypeToCategory = (type: string): string => {
  if (!type) return "Results";
  switch (type.toLowerCase()) {
    case "company":
    case "companies":
      return "Companies";
    case "transaction":
    case "transactions":
      return "Transactions";
    case "file":
    case "files":
      return "Files";
    case "document":
    case "documents":
      return "Documents";
    default:
      return type.charAt(0).toUpperCase() + type.slice(1);
  }
};

/**
 * Maps backend API group types to UI icon names.
 */
export const getIconNameForGroupType = (type: string): string => {
  if (!type) return "Search";
  switch (type.toLowerCase()) {
    case "company":
    case "companies":
      return "Building";
    case "transaction":
    case "transactions":
      return "FileText";
    case "file":
    case "files":
    case "document":
    case "documents":
      return "Archive";
    default:
      return "Search";
  }
};

/**
 * Converts a backend API group into an array of SearchItem objects compatible with Topbar.
 */
export const transformApiGroupToSearchItems = (
  group: SearchApiGroup,
): SearchItem[] => {
  if (!group || !Array.isArray(group.items) || group.status === "timeout") {
    return [];
  }
  const category = formatGroupTypeToCategory(group.type);
  const iconName = getIconNameForGroupType(group.type);

  return group.items.map((item) => {
    let itemPath = item.url;
    const groupTypeLower = (group.type || "").toLowerCase();
    if (groupTypeLower === "transaction" || groupTypeLower === "transactions") {
      const searchParam = encodeURIComponent(item.title || item.id);
      itemPath = `/debtors/invoice?search=${searchParam}`;
    }

    return {
      id: `api-${group.type}-${item.id}`,
      title: item.title,
      subtitle: item.subtitle,
      category,
      path: itemPath,
      keywords: [],
      iconName,
      isApiResult: true,
      type: group.type,
      groupStatus: group.status,
      metadata: item,
    };
  });
};

/**
 * Transforms an entire backend SearchApiResponse into a flattened array of SearchItem objects.
 */
export const transformApiResponseToSearchItems = (
  response: SearchApiResponse,
): SearchItem[] => {
  if (!response || !Array.isArray(response.groups)) {
    return [];
  }
  const items: SearchItem[] = [];
  for (const group of response.groups) {
    items.push(...transformApiGroupToSearchItems(group));
  }
  return items;
};
