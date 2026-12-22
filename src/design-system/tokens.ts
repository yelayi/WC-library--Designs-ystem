/**
 * OctoSuite design system — tokens.
 *
 * Every value comes from the existing product (components/UI.tsx, constants/theme.ts,
 * theme/defaultTheme.ts, index.css). This file gives each one a single name.
 *
 * - `color`, `font`, … are raw values (for charts, canvas, inline styles).
 * - `type`, `radius`, `tw`, `tone` are Tailwind class recipes used by the components.
 *
 * Brand colours go through the theme variables (`brand-dark` = `--color-primary`),
 * so tenant themes from ThemeProvider apply automatically in light and dark mode.
 */

export const color = {
  brand: {
    primary: "#474D22", // brand-dark (light theme); dark theme uses #717C26
    accent: "#717C26", // brand-medium
    accentLight: "#B5BF50", // brand-light-green
    teal: "#57B5AB", // brand-bright
    cream: "#FCFCEB", // brand-secondary
  },
  light: {
    canvas: "#F5F7FA", // brand-lightest
    surface: "#FFFFFF",
    subtle: "#F4F4F4", // brand-light — table header, tab bar
    border: "#E5E7EB", // gray-200
    divider: "#F3F4F6", // gray-100
    text: "#161616", // brand-text
    textMuted: "#6B7280", // gray-500
  },
  dark: {
    canvas: "#050505", // brand-surface-dark
    sidebar: "#0A0A0A", // brand-black
    surface: "#111111", // brand-card-dark
    field: "#161616", // brand-text
    hover: "#1A1A1A", // brand-hover-dark
    border: "#262626", // brand-border-dark
    borderStrong: "#333333", // brand-border-gray
    secondary: "#393939", // brand-secondary-dark
  },
  status: {
    success: "#198038",
    danger: "#DA1E28",
    info: "#0043CE",
    warning: "#F1C21B",
  },
  channel: {
    edi: "#474D22",
    ebill: "#474D22",
    email: "#005D5D",
    print: "#8A3800",
  },
} as const;

export const font = {
  family: "'Inter', sans-serif",
  base: "14px",
} as const;

/** Type scale — the combinations used most in the product. */
export const type = {
  display: "text-3xl font-light tracking-tight text-brand-text dark:text-white",
  kpi: "text-3xl font-bold text-brand-text dark:text-white",
  h1: "text-2xl font-bold text-brand-text dark:text-white",
  h2: "text-xl font-bold text-brand-text dark:text-white",
  h3: "text-lg font-bold text-brand-text dark:text-white",
  title: "text-sm font-bold text-brand-text dark:text-white",
  body: "text-sm font-medium text-gray-700 dark:text-gray-300",
  bodySmall: "text-xs font-medium text-gray-600 dark:text-gray-400",
  caption: "text-[11px] font-medium text-gray-500 dark:text-gray-400",
  label:
    "text-[10px] font-bold tracking-wider text-gray-500 dark:text-gray-400",
  overline:
    "text-[10px] font-bold tracking-[0.2em] text-brand-dark dark:text-brand-light-green",
  mono: "font-mono text-xs text-gray-600 dark:text-gray-400",
} as const;

export const radius = {
  tiny: "rounded-[3px]",
  standard: "rounded-[6px]",
  modal: "rounded-lg",
  full: "rounded-full",
} as const;

export const elevation = {
  flat: "shadow-none",
  raised: "shadow-sm",
  overlay: "shadow-2xl",
} as const;

export const motion = {
  base: "transition-all duration-300 ease-out",
  colors: "transition-colors duration-200",
  progress: "transition-all duration-1000",
} as const;

export type ControlSize = "sm" | "md" | "lg";

/** Heights shared by buttons and fields so they line up in a row. */
export const controlHeight: Record<ControlSize, string> = {
  sm: "h-8",
  md: "h-10",
  lg: "h-12",
};

/** Field heights (inputs are 44 px by default, as in the current forms). */
export const fieldSize: Record<ControlSize, string> = {
  sm: "h-9 px-3 text-xs",
  md: "h-11 px-4 text-sm",
  lg: "h-12 px-4 text-base",
};

/** Reusable class recipes. */
export const tw = {
  surface:
    "bg-white dark:bg-brand-card-dark border border-gray-200 dark:border-brand-border-dark",
  field:
    "w-full bg-white dark:bg-brand-text border border-gray-200 dark:border-brand-border-gray font-medium text-brand-text dark:text-gray-100 " +
    "placeholder:text-gray-400 dark:placeholder:text-gray-600 outline-none transition-colors " +
    "hover:border-gray-300 dark:hover:border-brand-secondary-medium-dark " +
    "focus:border-brand-dark focus:ring-2 focus:ring-brand-dark/15 " +
    "disabled:bg-gray-50 disabled:text-gray-400 dark:disabled:bg-brand-hover-dark dark:disabled:text-gray-500 disabled:cursor-not-allowed " +
    "read-only:bg-gray-50 dark:read-only:bg-brand-hover-dark",
  fieldInvalid:
    "border-red-500 dark:border-red-500 hover:border-red-500 focus:border-red-500 focus:ring-red-500/15",
  focusRing:
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-dark/40",
  hoverRow: "hover:bg-gray-50/80 dark:hover:bg-[#171717]",
  divider: "border-gray-100 dark:border-brand-border-dark",
} as const;

/**
 * The OctoSuite table style (taken from the admin's DataTable): 11px grey headers,
 * 13px regular cells, light header band, subtle row hover, toolbar and footer bands.
 * Used by Table/Thead/Th/Tr/Td and DataTable, so every table looks the same.
 */
export const table = {
  container:
    "bg-white dark:bg-brand-card-dark border border-gray-200 dark:border-[#242424] rounded-[6px] overflow-hidden",
  toolbar:
    "px-6 py-4 border-b border-gray-200 dark:border-[#222222] bg-white dark:bg-brand-card-dark flex flex-wrap items-center justify-between gap-4",
  head: "bg-[#F9FAFB] dark:bg-[#141414] border-b border-gray-200 dark:border-[#242424]",
  th: "px-5 py-3 align-bottom text-left text-[11px] font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap",
  body: "divide-y divide-gray-100 dark:divide-[#1E1E1E] bg-white dark:bg-brand-card-dark",
  row: "transition-colors duration-150",
  rowHover: "hover:bg-gray-50/80 dark:hover:bg-[#171717]",
  rowSelected: "bg-brand-medium/[0.06] dark:bg-brand-medium/[0.08]",
  td: "px-5 py-3.5 align-middle text-[13px] text-brand-text dark:text-gray-200",
  tdDense: "py-2.5",
  footer:
    "px-6 py-3.5 border-t border-gray-200 dark:border-[#222222] flex flex-wrap items-center justify-between gap-4 bg-gray-50/50 dark:bg-brand-card-dark",
  footerText:
    "text-[11px] font-medium text-gray-500 dark:text-gray-400 tabular-nums",
  checkbox:
    "w-4 h-4 rounded-[2px] border border-gray-300 dark:border-[#3E3E3E] bg-white dark:bg-[#1B1B1B] accent-brand-medium cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed",
  search:
    "h-9 w-64 pl-9 pr-3.5 bg-brand-lightest dark:bg-[#1A1A1A] border border-gray-200/80 dark:border-[#282828] focus:border-brand-medium focus:bg-white dark:focus:bg-[#1E1E1E] rounded-[4px] text-xs text-brand-text dark:text-gray-200 placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none transition-colors",
  toolbarButton:
    "h-9 w-9 flex items-center justify-center border rounded-[4px] transition-colors cursor-pointer bg-brand-lightest dark:bg-[#1C1C1C] border-gray-200 dark:border-[#2C2C2C] text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-[#3A3A3A] hover:text-brand-text dark:hover:text-white",
  filterInput:
    "w-full min-w-[96px] h-7 px-2.5 bg-white dark:bg-[#1B1B1B] border border-gray-200 dark:border-[#2E2E2E] rounded-[3px] text-[11px] font-normal text-brand-text dark:text-gray-200 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:border-brand-medium transition-colors",
  skeleton: "h-4 w-3/4 rounded-[3px] bg-gray-100 dark:bg-[#202020]",
  /** Pagination controls (same as the library's components/Pagination). */
  pageNav:
    "cursor-pointer px-3 h-7 inline-flex items-center gap-1 text-xs font-medium text-gray-600 dark:text-gray-300 bg-white dark:bg-brand-hover-dark border border-gray-200 dark:border-brand-border-gray rounded-[6px] hover:bg-gray-50 dark:hover:bg-brand-border-dark disabled:opacity-40 disabled:cursor-not-allowed",
  pageNumber:
    "cursor-pointer min-w-[28px] h-7 px-1.5 text-xs font-medium rounded",
  pageActive: "bg-brand-dark text-white hover:bg-brand-dark/90",
  pageIdle:
    "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-brand-border-dark hover:text-brand-dark dark:hover:text-white",
  pageField:
    "h-7 px-2 bg-white dark:bg-brand-hover-dark border border-gray-200 dark:border-brand-border-gray rounded-[6px] text-xs text-gray-600 dark:text-gray-300 focus:outline-none focus:border-brand-dark",
} as const;

export type Tone =
  "neutral" | "brand" | "success" | "warning" | "danger" | "info";

export const tones: Tone[] = [
  "neutral",
  "brand",
  "success",
  "warning",
  "danger",
  "info",
];

/** Status palette shared by Badge, Alert, ProgressBar and friends. */
export const tone: Record<
  Tone,
  { soft: string; solid: string; text: string; dot: string; stroke: string }
> = {
  neutral: {
    soft: "bg-gray-100 text-gray-700 border-gray-200 dark:bg-white/5 dark:text-gray-300 dark:border-brand-border-dark",
    solid: "bg-gray-500 text-white",
    text: "text-gray-600 dark:text-gray-400",
    dot: "bg-gray-400",
    stroke: "stroke-gray-500",
  },
  brand: {
    soft: "bg-brand-secondary text-brand-dark border-brand-dark/20 dark:bg-brand-medium/15 dark:text-brand-light-green dark:border-brand-medium/30",
    solid: "bg-brand-dark text-white",
    text: "text-brand-dark dark:text-brand-light-green",
    dot: "bg-brand-medium",
    stroke: "stroke-brand-medium",
  },
  success: {
    soft: "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-900/40",
    solid: "bg-[#198038] text-white",
    text: "text-green-700 dark:text-green-400",
    dot: "bg-green-500",
    stroke: "stroke-[#198038]",
  },
  warning: {
    soft: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-900/40",
    solid: "bg-[#F1C21B] text-brand-text",
    text: "text-amber-700 dark:text-amber-400",
    dot: "bg-amber-500",
    stroke: "stroke-[#F1C21B]",
  },
  danger: {
    soft: "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900/40",
    solid: "bg-[#DA1E28] text-white",
    text: "text-red-700 dark:text-red-400",
    dot: "bg-red-500",
    stroke: "stroke-[#DA1E28]",
  },
  info: {
    soft: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-900/40",
    solid: "bg-[#0043CE] text-white",
    text: "text-blue-700 dark:text-blue-400",
    dot: "bg-blue-500",
    stroke: "stroke-[#0043CE]",
  },
};
