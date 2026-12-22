# OctoSuite Web Component Library (`Docker-wc-library`) - Technical & Architectural Documentation

Welcome to the comprehensive technical documentation for the **OctoSuite Web Component Library** (`Docker-wc-library`). This repository acts as the central **Micro-Frontend Remote** (`web_component_library`), providing shared UI components, data visualization grids, channel configuration wizards, theming engines, localization systems, and core utilities consumed by both the **OctoSuite Tenant Portal** (`Docker-iom-octosuite`) and the **OctoSuite Admin Portal** (`Docker-iom-octosuite-admin`).

---

## 1. System Overview & Technology Stack

The **OctoSuite Web Component Library** is a standalone, federated remote library designed to eliminate duplicate frontend code, ensure visual consistency, and enforce unified business rules (such as European timezone handling, authentication, and permission checks) across the OctoSuite ecosystem.

### Technology Stack

| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Framework** | React | `^19.0.0` | Declarative UI component tree and lifecycle |
| **Language** | TypeScript | `^5.0.0` | Strict type definitions, interfaces, and contracts |
| **Bundler / Dev Server** | Vite | `^8.0.0` | High-performance ESM bundler and development server |
| **Micro-Frontend** | `@module-federation/vite` | `^1.13.0` | Module Federation compiler exposing `remoteEntry.js` |
| **Styling** | Tailwind CSS | `^4.2.2` | Utility-first CSS engine with dynamic CSS variables |
| **Global Stores** | Zustand | `^5.0.11` | Lightweight client-side stores for theming and UI state |
| **Data Visualizations** | Recharts | `^2.15.1` | Adoption graphs, transaction charts, and timeline charts |
| **Icons & Visuals** | Lucide React | `^0.577.0` | Standardized modern iconography |
| **HTTP Client** | Axios | `^1.15.1` | REST API communication with interceptors |

---

## 2. Module Federation Architecture

The library runs on **Port 3003** with base path `/wc/`. When running locally or built for production, it compiles a federated manifest and entry script at:
`http://localhost:3003/wc/remoteEntry.js`

```
                      +---------------------------------------+
                      |      web_component_library            |
                      |        (Remote, Port 3003)            |
                      +-------------------+-------------------+
                                          |
                        Module Federation | remoteEntry.js
                                          |
                +-------------------------+-------------------------+
                |                                                   |
                v                                                   v
+-------------------------------+                   +-------------------------------+
|    Docker-iom-octosuite       |                   |  Docker-iom-octosuite-admin   |
|   (Tenant Host, Port 3001)    |                   |   (Admin Host, Port 3002)     |
+-------------------------------+                   +-------------------------------+
```

### 2.1 Shared Singletons
To prevent runtime duplication of libraries, the federation compiler shares the following dependencies as singletons:
- `react` & `react-dom` (`singleton: true`)
- `react/jsx-runtime` & `react/jsx-dev-runtime` (`singleton: true`)
- `zustand` (`singleton: true`)
- `recharts` (`singleton: true`)

---

## 3. Federated Exports & Component Catalog

All exposed components and utilities are declared in [`vite.config.ts`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/vite.config.ts) under the `federation.exposes` configuration:

```typescript
exposes: {
  './core': "./src/index.ts",
  // Theme Engine
  './ThemeProvider': './src/theme/ThemeProvider.tsx',
  './useTheme': './src/theme/useTheme.ts',
  './defaultTheme': './src/theme/defaultTheme.ts',

  // Language Engine
  './LanguageContext': './src/language/LanguageContext.tsx',

  // Shared UI Components
  './Topbar': './src/components/Topbar.tsx',
  './Icons': './src/components/Icons.tsx',
  './UserForm': './src/components/UserForm.tsx',
  './ProfilePage': './src/components/ProfilePage.tsx',
  './FlowDiagram': './src/components/FlowDiagram.tsx',
  './Logs': './src/components/Logs.tsx',
  './SettingsLogs': './src/components/SettingsLogs.tsx',
  './DocumentPreview': './src/components/DocumentPreview.tsx',

  // Features & Channel Wizards
  './EBillConfiguration': './src/components/EBillConfiguration.tsx',
  './EdiConfiguration': './src/components/EdiConfiguration.tsx',
  './EmailConfiguration': './src/components/EmailConfiguration.tsx',
  './PrintConfiguration': './src/components/PrintConfiguration.tsx',
  './SftpConfiguration': './src/components/SftpConfiguration.tsx',
  './EmailInboundConfiguration': './src/components/EmailInboundConfiguration.tsx',
  './ProcessConfiguration': './src/components/ProcessConfiguration.tsx',
  './ApiConfiguration': './src/components/ApiConfiguration.tsx',
  './UserDetailPage': './src/components/UserDetailPage.tsx',
  './InvoiceTable': './src/components/InvoiceTable.tsx',
  './DigitalTransformationChart': './src/components/DigitalTransformationChart.tsx',

  // SMART-DOCS Shared Components
  './smartdocs/BatchTable': './src/components/smartdocs/BatchTable.tsx',
  './smartdocs/DocumentTable': './src/components/smartdocs/DocumentTable.tsx',
  './smartdocs/DocumentPreview': './src/components/smartdocs/DocumentPreview.tsx',
  './smartdocs/DocumentPreviewForm': './src/components/smartdocs/DocumentPreviewForm.tsx',
  './smartdocs/HistoryTable': './src/components/smartdocs/HistoryTable.tsx',
}
```

---

## 4. Component Details & Functionality Breakdown

### 4.1 Core Infrastructure (`./core` $\rightarrow$ [`src/index.ts`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/index.ts))
The `./core` entry point provides a consolidated bundle of essential hooks, contexts, and helpers:
- **`AuthProvider` & `useAuth`**: Centralized authentication state manager, resolving user metadata and permissions via `/cdm/user/me` and `/rbac/roles/{role}/permission-categories`.
- **`useTranslation` & `LanguageProvider`**: Multi-language support (English and German).
- **`useThemeStore` & `ThemeProvider`**: Global theme store and DOM CSS variable applicator.
- **`useSessionKeepAlive`**: Automatic background token refresh (every 60s) with user activity tracking.
- **`Toaster`, `useToast`, `toast`**: Lightweight notification toast system (`toast.success()`, `toast.error()`, `toast.warning()`).
- **Date Utilities**: `formatDate`, `formatDateTime`, `formatTimestamp`, `formatDateForLocale`, and `useFormatTimestamp`.

---

### 4.2 Theme Engine (`./ThemeProvider`, `./useTheme`, `./defaultTheme`)
- **[`ThemeProvider.tsx`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/theme/ThemeProvider.tsx)**: Automatically injects CSS color variables into `:root` and `.dark` selectors upon mount or theme change. It applies tenant-specific primary/secondary shades, border styles, and dark mode overrides without CSS recompilation.
- **[`useTheme.ts`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/theme/useTheme.ts)**: A Zustand store that manages:
  - `isDark`: Boolean dark mode state.
  - `toggleDark()`: Flips dark mode and updates `localStorage` and `document.documentElement.classList`.
  - `theme`: Configurable theme colors (e.g. `brand-dark`, `brand-light`, `brand-green`, surface backgrounds).
- **[`defaultTheme.ts`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/theme/defaultTheme.ts)**: Defines the default OctoSuite brand palette.

---

### 4.3 Navigation & Shell Components

#### `Topbar` ([`src/components/Topbar.tsx`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/components/Topbar.tsx))
The universal header bar across all OctoSuite applications.
- **Props**:
  - `user`: Identity object (`firstName`, `lastName`, `email`, `role`).
  - `collapsed`: Sidebar collapsed status.
  - `toggleSidebar()`: Callback to toggle sidebar state.
  - `onSignOut()`: Callback to execute OIDC logout.
  - `onNavigateProfile()`: Callback to route to user profile.
  - `onStartTour()`: Launches path-aware guided product tour.
  - `loginType`: Distinguishes tenant users (`user`) from platform operators (`admin`).
- **Key Features**:
  - Displays user avatar with initials via `InitialsAvatar`.
  - Language switcher dropdown (DE / EN).
  - Dark / Light mode toggle button.
  - Search trigger and notification bell.

---

### 4.4 Data Visualization & Document Inspection

#### `FlowDiagram` ([`src/components/FlowDiagram.tsx`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/components/FlowDiagram.tsx))
An interactive, SVG-rendered pipeline visualization displaying real-time document volume and channel health.
- **Pipeline Stages**:
  1. **Inbound Intake**: SFTP, Inbound Email, REST API.
  2. **Processing & Transformation**: Format validation, extraction, and schema conversion (e.g. ZUGFeRD, XRechnung, EDIFACT).
  3. **Outbound Delivery**: Swiss eBill, SMTP/Email, Print & Post, EDI.
- **Features**:
  - Animated pulsing flow lines showing active data transmission.
  - Hover cards displaying total transaction count, success rate, and error count per stage.
  - Time-range filters (Today, Yesterday, Last 7 Days, Last 30 Days, Custom Range).
  - Automatically converts date range queries from **CET to UTC** (`convertCetToUtc`) when fetching telemetry data from backend APIs.

#### `InvoiceTable` ([`src/components/InvoiceTable.tsx`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/components/InvoiceTable.tsx))
High-performance transactional grid for viewing debtor and creditor invoices.
- **Props**:
  - `onInvoiceSelect(invoice)`: Callback fired when a user clicks an invoice row to open document preview.
  - `isAdmin?: boolean`: When `true`, enables multi-tenant company filters and administrative actions.
- **Features**:
  - Multi-attribute search (Invoice Number, Recipient, Amount, Currency, Channel).
  - Status badges (`Success`, `Pending`, `Failed`, `Delivered`).
  - Date range filtering: Converts CET date bounds to UTC (`YYYY-MM-DDTHH:mm`) before calling `/txn/transactions`.
  - Pagination controls and export options.

#### `DocumentPreview` ([`src/components/DocumentPreview.tsx`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/components/DocumentPreview.tsx))
Dual-pane document previewer and approval interface.
- **Features**:
  - Dual Tabs: **PDF View** (embedded interactive PDF renderer) and **XML View** (syntax-highlighted structured invoice XML tree).
  - Metadata Sidebar: Invoice number, issue date, due date, debtor/creditor tax IDs, payment details, line items.
  - Actions: Download PDF, Download XML, Re-trigger delivery, Back navigation button.

#### `DigitalTransformationChart` ([`src/components/DigitalTransformationChart.tsx`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/components/DigitalTransformationChart.tsx))
Visual analytics component powered by Recharts.
- **Purpose**: Tracks how effectively a tenant or organization is converting physical paper invoices into digital channels (Swiss eBill, Email, EDI).
- **Features**:
  - Dual metrics: Physical (Print) volume vs. Digital (eBill, Email, EDI) volume.
  - Toggle between monthly, quarterly, and annual aggregation.
  - Adaptive dark mode tooltips and legends.

#### `Logs` & `SettingsLogs` ([`src/components/Logs.tsx`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/components/Logs.tsx), [`src/components/SettingsLogs.tsx`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/components/SettingsLogs.tsx))
Structured Loki log query viewers for operational troubleshooting.
- **`Logs`**: Focuses on transactional processing logs (document intake, pipeline conversion, channel delivery).
- **`SettingsLogs`**: Focuses on system audit events (user changes, channel credentials updates, automation changes).
- **Features**:
  - Severity level filters: `ALL`, `INFO`, `WARN`, `ERROR`, `DEBUG`.
  - Real-time search query input.
  - Live auto-refresh polling with toggle.
  - Timezone Conversion: Date range filters (`from_date`, `to_date`) are converted from CET to UTC at API call time, while UI timestamps remain in CET for user readability.

---

### 4.5 Channel Configuration Wizards

| Component | Path | Description & Features |
| :--- | :--- | :--- |
| **`EBillConfiguration`** | [`EBillConfiguration.tsx`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/components/EBillConfiguration.tsx) | Swiss eBill B2B/B2C setup. Service Provider ID, Biller ID, test connection trigger, auto-routing rules. |
| **`EmailConfiguration`** | [`EmailConfiguration.tsx`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/components/EmailConfiguration.tsx) | Outbound SMTP settings: Host, Port, Encryption (TLS/SSL), Username, Password, Custom email templates, attachment settings. |
| **`PrintConfiguration`** | [`PrintConfiguration.tsx`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/components/PrintConfiguration.tsx) | Physical letter printing setup: Print provider routing, Color/Black-and-white, Duplex, Postage classes (A-Post, B-Post). |
| **`SftpConfiguration`** | [`SftpConfiguration.tsx`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/components/SftpConfiguration.tsx) | SFTP server configuration: Host, Port, SSH Username, Key/Password auth, Inbound/Outbound directories, polling frequency. |
| **`EmailInboundConfiguration`** | [`EmailInboundConfiguration.tsx`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/components/EmailInboundConfiguration.tsx) | Inbound email address provisioning, whitelist/blacklist sender filters, attachment parser settings. |
| **`EdiConfiguration`** | [`EdiConfiguration.tsx`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/components/EdiConfiguration.tsx) | Electronic Data Interchange (EDIFACT / ANSI X12) partner profiles, AS2 credentials, transmission schedules. |
| **`ProcessConfiguration`** | [`ProcessConfiguration.tsx`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/components/ProcessConfiguration.tsx) | Format conversion pipelines: Map incoming invoices to target standards (ZUGFeRD 2.2, XRechnung 3.0, Factur-X, UBL). |
| **`ApiConfiguration`** | [`ApiConfiguration.tsx`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/components/ApiConfiguration.tsx) | Webhook URLs, REST ingestion credentials, API key generation, retry backoff configuration. |

---

### 4.6 SMART-DOCS Suite (`src/components/smartdocs/`)

The SMART-DOCS sub-package contains components for intelligent document intake, optical character recognition (OCR), and structured data extraction:
- **`BatchTable`**: Monitored view of document batches undergoing background processing.
- **`DocumentTable`**: Searchable table of parsed documents with validation statuses.
- **`DocumentPreview` & `DocumentPreviewForm`**: Interactive side-by-side verification form to validate extracted header fields, amounts, tax rates, and line items.
- **`HistoryTable`**: Audit log of document transitions and approval history.

---

## 5. Core Services, Utilities & Timezone Architecture

### 5.1 Universal Timezone Standard: Browser Local Time $\leftrightarrow$ UTC
OctoSuite supports users and clients across global regions (India, Germany, Switzerland, England, France, etc.).
- **UI Display**: Timestamps are formatted in the user's browser local timezone using native `Intl.DateTimeFormat`:
  ```typescript
  formatDate(date, 'de'); // e.g. "20.07.2026"
  formatDateTime(date, 'de'); // e.g. "20.07.2026, 14:30"
  formatTimestamp(date, 'en'); // e.g. "10/15/2026, 10:00:00 AM" (browser local time)
  ```
- **API Payloads**: When querying backend databases (ElasticSearch, PostgreSQL, Loki) where timestamps are stored in UTC, query parameters (`start_date`, `end_date`, `from_date`, `to_date`) are converted from the user's browser local time to **UTC in `YYYY-MM-DDTHH:mm` format**:
  ```typescript
  import { convertLocalToUtc } from '../utils/dateUtils';

  // Example: Convert user-selected "2026-10-15T10:00" from browser local time to UTC
  const utcDate = convertLocalToUtc("2026-10-15T10:00");
  // For India (UTC+5:30): "2026-10-15T04:30"
  // For Germany/Switzerland/France (CEST, UTC+2): "2026-10-15T08:00"
  // For England (BST, UTC+1): "2026-10-15T09:00"
  ```
  [`convertLocalToUtc()`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/utils/dateUtils.ts) accurately handles any browser runtime timezone and daylight saving time transitions. (`convertCetToUtc` is maintained as a backward-compatible alias).

### 5.2 Role-Based Access Control (RBAC)
Located in [`src/auth/permissions.ts`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/auth/permissions.ts):
- `getPermissionsForRole(role)`: Queries `/rbac/roles/{role}/permission-categories` to fetch granted permission tokens.
- `hasPermission(permissionsList, permission)`: Checks if a permission string exists in the granted scope array.

### 5.3 Silent Session Keep-Alive
Located in [`src/hooks/useSessionKeepAlive.ts`](file:///home/mnz/IOM/Frontend%20/Octosuite/Docker-wc-library/Docker/files/src/hooks/useSessionKeepAlive.ts):
- Listens to user interactions (`mousemove`, `keydown`, `click`, `scroll`).
- Runs an interval timer (default 60 seconds) to invoke `renewTokens()` silently, ensuring OIDC access tokens never expire while the user is actively working.

---

## 6. How Host Applications Consume `web_component_library`

### 6.1 Host Vite Configuration
In the host application's `vite.config.ts`:

```typescript
federation({
  name: 'host_app',
  remotes: {
    web_component_library: {
      type: 'module',
      name: 'web_component_library',
      entry: env.VITE_WC_LIB_URL || 'http://localhost:3003/wc/remoteEntry.js',
    },
  },
  shared: {
    'react': { singleton: true },
    'react-dom': { singleton: true },
    'zustand': { singleton: true },
    'recharts': { singleton: true },
  },
})
```

### 6.2 Host Lazy Import Helper
Host applications use a resilient loading helper to handle network blips and cache differences:

```typescript
export const lazyRemote = <T extends React.ComponentType<any>>(
  factory: () => Promise<any>,
  exportName?: string
): React.LazyExoticComponent<T> => {
  return React.lazy(async () => {
    const mod = await retryLoad(factory);
    let resolved = mod.default ?? mod;
    if (exportName && resolved[exportName]) {
      resolved = resolved[exportName];
    }
    return { default: resolved };
  });
};
```

---

## 7. Development & Testing

### 7.1 Running Locally
```bash
# Navigate to web component library
cd Docker-wc-library/Docker/files

# Start dev server on port 3003
npm run dev
```

### 7.2 Running Tests & Quality Checks
```bash
# Run unit tests
npm test

# Type safety verification
npx tsc --noEmit

# Production bundle build
npm run build
```
