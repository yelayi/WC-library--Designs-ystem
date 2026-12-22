/**
 * OctoSuite design system — public API.
 *
 *   import { Button, Input, Select, Tabs, DataTable } from "../design-system";            // inside the library
 *   import { Button } from "web_component_library/design-system";                         // from a host app
 *
 * Global CSS (keyframes, theme fallbacks) is loaded once via src/index.css.
 */
export * from "./tokens";
export { cn } from "./utils/cn";

export { Button, IconButton, ButtonGroup } from "./components/Button";
export type {
  ButtonProps,
  ButtonVariant,
  IconButtonProps,
} from "./components/Button";

export {
  Field,
  FieldLabel,
  FieldMessage,
  InfoTooltip,
} from "./components/Field";
export { useFieldIds } from "./utils/useFieldIds";
export type {
  FieldProps,
  FieldLabelProps,
  FieldWrapperProps,
} from "./components/Field";

export { Input, SearchInput, Textarea } from "./components/Input";
export type {
  InputProps,
  SearchInputProps,
  TextareaProps,
} from "./components/Input";

export { Select, Combobox } from "./components/Select";
export type { SelectProps, ComboboxProps } from "./components/Select";
export { normalizeOptions } from "./utils/options";
export type { SelectOption, SelectOptionInput } from "./utils/options";

export {
  Checkbox,
  Radio,
  RadioGroup,
  Switch,
  SelectionCard,
} from "./components/Choice";
export type {
  CheckboxProps,
  RadioProps,
  RadioGroupProps,
  SwitchProps,
  SelectionCardProps,
} from "./components/Choice";

export { FileUpload, FileItem } from "./components/FileUpload";
export type { FileUploadProps, FileItemProps } from "./components/FileUpload";

export { Tabs, TabPanel } from "./components/Tabs";
export type { TabsProps, TabItem, TabsVariant } from "./components/Tabs";

export { Sidebar } from "./components/Sidebar";
export type { SidebarProps, NavItem, NavSection } from "./components/Sidebar";

export {
  Card,
  Panel,
  FormSection,
  StatCard,
  Breadcrumbs,
  PageHeader,
  Divider,
} from "./components/Layout";
export type {
  CardProps,
  PanelProps,
  FormSectionProps,
  StatCardProps,
  Crumb,
  PageHeaderProps,
} from "./components/Layout";

export { Modal, ConfirmDialog } from "./components/Modal";
export type {
  ModalProps,
  ModalSize,
  ConfirmDialogProps,
} from "./components/Modal";

export {
  Badge,
  StatusBadge,
  Alert,
  ProgressBar,
  SegmentedProgress,
  CircularProgress,
  Steps,
  Spinner,
  Skeleton,
  Avatar,
} from "./components/Feedback";
export type {
  BadgeProps,
  StatusBadgeProps,
  AlertProps,
  ProgressBarProps,
} from "./components/Feedback";

export { STATUS_TONE, initialsOf } from "./utils/status";

export { Tooltip } from "./components/Tooltip";
export type { TooltipProps } from "./components/Tooltip";

export {
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  DataTable,
  Pagination,
  EmptyState,
  StackedCell,
  IconCell,
  StatusCell,
} from "./components/Table";
export type {
  DataTableProps,
  Column,
  SortState,
  SortDirection,
  PaginationProps,
  PaginationLabels,
  EmptyStateProps,
  ColumnFilter,
  DataTableTab,
  DataTableEmpty,
  StatusCellVariant,
} from "./components/Table";

export { Menu } from "./components/Menu";
export type { MenuProps, MenuItem } from "./components/Menu";
