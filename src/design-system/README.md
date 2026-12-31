# Design system

One place for the look and behaviour of every Octosuite screen: tokens, form controls,
layout, feedback, tables and navigation. Everything is in this folder; nothing here
calls an API or reads app state.

## Folder

```
design-system/
  index.ts              ← the only import path: "…/design-system"
  tokens.ts             colours, type scale, radius, elevation, motion, control sizes, tones
  styles.css            fallback CSS variables + keyframes (imported once by src/index.css)
  utils/                cn() (tailwind-merge), option helpers, status → tone map, field ids
  components/
    Button.tsx          Button, IconButton, ButtonGroup
    Field.tsx           Field, FieldLabel, FieldMessage, InfoTooltip
    Input.tsx           Input, SearchInput, Textarea
    Select.tsx          Select (native), Combobox (searchable dropdown)
    Choice.tsx          Checkbox, Radio, RadioGroup, Switch, SelectionCard
    FileUpload.tsx      FileUpload, FileItem
    Tabs.tsx            Tabs (underline | enclosed | segmented | pill), TabPanel;
                        an item's `className` lands on its tab (product-tour hooks)
    Sidebar.tsx         nested navigation, collapsible
    Layout.tsx          Card, Panel, FormSection, StatCard, PageHeader, Breadcrumbs, Divider
    Modal.tsx           Modal, ConfirmDialog
    Menu.tsx            dropdown menu of actions or choices (status pickers, row actions)
    Feedback.tsx        Badge, StatusBadge, Alert, ProgressBar, SegmentedProgress,
                        CircularProgress, Steps, Spinner, Skeleton, Avatar
    Table.tsx           Table primitives, DataTable, Pagination, EmptyState
  showcase/             living documentation page (exposed as "./DesignSystemShowcase")
  design-system.test.tsx
```

## Principles

1. **Presentation only.** Components never fetch, never translate, never know about
   tenants. Pass already-translated text (`label={t("legal_name")}`).
2. **Native first.** `Input`, `Select`, `Textarea`, `Checkbox`, `Radio` and `Button` take every native
   prop (`name`, `ref`, `maxLength`, `onBlur`, `aria-*`, …) and fire native events. Forms
   and validation libraries keep working unchanged.
3. **Field props are the same everywhere:** `label`, `hint`, `error`, `required`,
   `tooltip`, `size` (`sm | md | lg`). Label, hint and error are wired to the control with
   `aria-describedby`/`aria-invalid` for you.
4. **Overridable.** `className` is merged with `cn()` (tailwind-merge), so
   `className="h-14"` replaces the default height instead of fighting it.
   `containerClassName` styles the wrapper.
5. **Theme aware.** Brand colours come from CSS variables (`--color-primary`,
   `--color-secondary`) set by `ThemeProvider`, so tenant themes and dark mode just work.
   Use `brand-dark`; don't hard-code `#474D22`.
6. **Controlled or uncontrolled.** Values plus `onChange` when you need them, defaults when
   you don't (`Tabs`, `DataTable`, `Combobox`).

## Using it

Inside the library:

```tsx
import { Button, Input, FormSection, Select, Switch } from "../design-system";
```

From a host app through Module Federation (exposed as `web_component_library/design-system`):

```tsx
const ds = await import("web_component_library/design-system");
```

The OctoSuite admin loads it once at startup, next to `core` (`src/wc/core.ts`), and
draws its own screens with it:

- `src/components/UI.tsx` keeps the admin's old component API (Button, Card, Input, Select,
  Toggle, Modal, PageHeader, table parts …) and renders these components.
- `src/wc/ds.tsx` exposes the rest (Tabs, Menu, StatusBadge, IconButton, Alert, SearchInput,
  FileUpload, ProgressBar, Tooltip …) with the library API.
- The sidebar and the order lists use `Sidebar` and `DataTable` directly.

Each admin export falls back to a plain local version when the library is offline, so a
change here shows up in the admin after a reload, without a release of the admin.

See every component live: run `npm run dev` here and open
http://localhost:3003/wc/design-system.html (dev-only, not in the build). The page has four views:

- **Design system**: every component with usage snippets (also the `DesignSystemShowcase` remote,
  shown at `/design-system` in the admin).
- **eBill form**: the real `EBillConfiguration`, with admin/read-only switches.
- **Channel & inbound forms**: eMail, Print, EDI, SFTP, eMail inbound, API, Process, Debit direct.
- **Common components**: Topbar, Pagination, DateRangeFilter, EmptyTableState, the modals and UserForm.

In the preview, GET requests go to the dev API. The permission lookup is answered locally with
full access, and every save (POST/PUT/PATCH/DELETE) is **captured, not sent**: the Requests panel
shows the exact payload. See `showcase/preview/previewNetwork.ts`.

### A typical form

```tsx
<FormSection title={t("biller_details")} columns={3}>
  <Input
    label={t("legal_name")}
    required
    tooltip={t("info_legal_name")}
    value={form.legalName}
    onChange={(e) => handleInputChange("legalName", e.target.value)}
    onBlur={() => handleBlur("legalName")}
    error={showError("legalName") ? errors.legalName : undefined}
    disabled={readOnly}
  />
  <Select
    label={t("default_language")}
    options={[{ value: "German", label: t("german") }, …]}
    value={form.language}
    onChange={(e) => handleInputChange("language", e.target.value)}
  />
  <Switch
    layout="field"
    label={t("status")}
    checked={form.status === "ACTIVE"}
    onCheckedChange={(on) => handleInputChange("status", on ? "ACTIVE" : "INACTIVE")}
  />
  <FormSection.Full>…spans every column…</FormSection.Full>
</FormSection>
```

### A table

`DataTable` is the OctoSuite list table, styled like the admin's tables: a toolbar with
segmented tabs, search, column-filter toggle, refresh and actions; 11px grey headers with
an optional filter row; 13px cells; and a "Showing 1 to 10 of 42 entries" footer with pagination.
The primitives (`Table`, `Thead`, `Th`, `Tr`, `Td`) use the same style, so hand-built tables match.

```tsx
<DataTable
  columns={[
    {
      key: "company",
      header: t("company"),
      sortable: true,
      filter: { type: "text" },
      cell: (r) => (
        <StackedCell
          primary={r.name}
          secondary={r.email}
          onPrimaryClick={() => open(r)}
        />
      ),
    },
    {
      key: "channel",
      header: t("channel"),
      filter: { type: "select", options: channels },
      cell: (r) => (
        <IconCell
          icon={<BrandLogo type={r.channel} size={18} />}
          label={r.channel}
        />
      ),
    },
    { key: "amount", header: t("amount"), align: "right", tabular: true },
    {
      key: "status",
      header: t("status"),
      cell: (r) => <StatusCell variant="success" label={t(r.status)} />,
    },
  ]}
  rows={rows}
  tabs={[
    { id: "all", label: t("all") },
    { id: "active", label: t("active") },
  ]}
  activeTab={tab}
  onTabChange={setTab}
  searchable
  onRefresh={reload}
  toolbarActions={<Button size="sm">{t("export")}</Button>}
  selectable
  selectedIds={ids}
  onSelectionChange={setIds}
  itemLabel={t("entries")}
  loading={isLoading}
/>
```

- **In the browser** (default): search, column filters, sorting and paging run locally.
- **Server-side**: pass `total` + `page`/`onPageChange` (paging), `sort`/`onSortChange`,
  `filters`/`onFilterChange` and `search`/`onSearchChange`. The table then shows the rows as
  given and only reports changes.
- **Cells**: `StackedCell` (name + secondary line), `IconCell` (icon + label, e.g. a channel),
  `StatusCell` (`success | error | warning | neutral`).
- **Empty**: `empty={{ title, description, action }}` or any node.
- Use `bodyClassName="min-h-[400px]"` on full list pages, as in the admin.

## Migrating an existing screen

The old `components/UI.tsx` exports (`Input`, `Toggle`, `CustomSelect`, `Modal`, `Radio`,
`PageHeader`, `Table`, …) still exist with the **same props**. They are now thin adapters over
this design system, so untouched screens already get the new look. Move a screen over
when you work on it:

| Old (`components/UI`)                   | New (`design-system`)                                                 |
| --------------------------------------- | --------------------------------------------------------------------- |
| `<Input tooltip="info_key" />` (key)    | `<Input tooltip={t("info_key")} />` (text)                            |
| `<Toggle checked onChange={() => …} />` | `<Switch checked onCheckedChange={(on) => …} />`                      |
| `<CustomSelect onSelect={v => …} />`    | `<Combobox onChange={v => …} />` or native `<Select />`               |
| `<Radio.Group>` + `<Radio onClick>`     | `<RadioGroup value onChange={v => …} options={…} />`                  |
| `<Modal isOpen onClose maxWidth>`       | `<Modal open onClose size="md \| lg \| xl" footer={…}>`               |
| hand-built confirm modal                | `<ConfirmDialog open tone="warning" onConfirm onCancel />`            |
| "switch to X?" question with a bold line | `<ConfirmDialog tone="brand" heading="Switch?" description="…" />` |
| `<Button>` (default `type="submit"`)    | `<Button>` defaults to `type="button"`; pass `type="submit"` in forms |
| `<Table><Thead>…` hand-built paging     | `<DataTable>` or the primitives + `<Pagination>`                      |
| hand-built tab bars                     | `<Tabs variant="enclosed \| underline \| segmented \| pill">`         |
| hand-built dropdown (open state, click outside) | `<Menu trigger={<Button …/>} items={…} onSelect={id => …} />`  |
| `<input type="file">` + label           | `<FileUpload onFiles={(files) => …} />` + `<FileItem>`                |

**Rules for a safe migration:**

- Change JSX only. Don't touch hooks, services, mappers or validation.
- Every handler must get **exactly the same arguments** as before (field name and value).
  Pin that with a contract test like
  `components/ebill/sections/EBillFormContract.test.tsx`.
- Keep option values identical (for example `"NOT ALLOWED"` with a space). Import the
  constants; don't retype them.
- Run `npx vitest run` and compare the network calls before and after.

**Reference migration:** the eBill configuration (`components/EBillConfiguration.tsx` and
`components/ebill/**`) uses `Card`, `Tabs`, `Alert`, `FormSection`, `Input`, `Select`, `Switch`,
`FileUpload`, `FileItem`, `IconButton`, `Modal` and `ConfirmDialog`, with its API layer unchanged.

Search & Switch (opt-in): pass `onSearchBillers` (and `onSwitchBiller` to allow switching) to `EBillConfiguration`. A found biller is shown read-only with Back / Set as Active Biller; Back restores the form as it was. `searchOpen` + `onSearchOpenChange` let a page-header button open the search; without them the component shows its own button. Without these props the form behaves exactly as before.

## Adding a component

1. Put it in `components/`. Use tokens from `tokens.ts` and merge classes with `cn()`.
2. If it's a form control, accept `FieldProps` and use `useFieldIds`.
3. Export it, and its props type, from `index.ts`.
4. Add a section to `showcase/DesignSystemShowcase.tsx` and a test to `design-system.test.tsx`.
5. Never make an existing prop required, and never rename or change what it means. Add
   optional props instead.
