import "./index.css";

import { useThemeStore } from "./theme/useTheme";
import { ThemeProvider, applyThemeToDom } from "./theme/ThemeProvider";
import defaultTheme from "./theme/defaultTheme";
import { LanguageProvider, useTranslation } from "./language/LanguageContext";
import { default as UserForm } from "./components/UserForm";
import { default as ProfilePage } from "./components/ProfilePage";
import { default as UserDetailPage } from "./components/UserDetailPage";
import {
  Toaster,
  useToast,
  toast,
} from "./components/ToastContext";
import { Pagination } from "./components/Pagination";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
export type { User as AuthUser, AuthState } from "./contexts/AuthContext";

import { DateRangeFilter } from "./components/DateRangeFilter";
import { EmptyTableState } from "./components/EmptyTableState";
import { translations } from "./data/locales";

import {
  useSessionKeepAlive,
  markUserActivity,
} from "./hooks/useSessionKeepAlive";
import { useFormatTimestamp } from "./hooks/useFormatTimestamp";
import {
  formatTimestamp,
  formatDate,
  formatDateTime,
  formatDateForLocale,
  convertLocalToUtc,
  convertCetToUtc,
} from "./utils/dateUtils";
import { DebitDirectTab } from "./components/DebitDirectTab";
export type {
  DebitDirectRecipient,
  DebitDirectTabProps,
} from "./components/DebitDirectTab";
import {
  useUnsavedChanges,
  setSuppressBeforeUnload,
} from "./hooks/useUnsavedChanges";
import { UnsavedChangesModal } from "./components/UnsavedChangesModal";
export type { UnsavedChangesModalProps } from "./components/UnsavedChangesModal";
export type {
  UseUnsavedChangesReturn,
  LeaveAction,
} from "./hooks/useUnsavedChanges";
import { OrganisationList } from "./components/OrganisationList";
export type {
  CompanyItem,
  OrganisationListProps,
} from "./components/OrganisationList";
import { DirectoryUserList } from "./components/DirectoryUserList";
export type {
  DirectoryUser,
  DirectoryUserListProps,
} from "./components/DirectoryUserList";
import { CreateCompanyModal } from "./components/CreateCompanyModal";
import { AddUserModal } from "./components/AddUserModal";
export type {
  CompanyOption,
  CompanyRoleOption,
} from "./components/AddUserModal";
export {
  createCompany,
  updateCompany,
  buildCompanyPayload,
} from "./services/endpoints/cdm";
import { deleteUser } from "./services/endpoints/cdm";
import { deleteEntityUser } from "./services/cdm";
export type { NewCompanyForm } from "./services/endpoints/cdm";

export {
  useThemeStore,
  ThemeProvider,
  applyThemeToDom,
  defaultTheme,
  LanguageProvider,
  useTranslation,
  UserForm,
  ProfilePage,
  UserDetailPage,
  Toaster,
  useToast,
  toast,
  Pagination,
  AuthProvider,
  useAuth,
  DateRangeFilter,
  EmptyTableState,
  useSessionKeepAlive,
  markUserActivity,
  translations,
  useFormatTimestamp,
  formatTimestamp,
  formatDate,
  formatDateTime,
  formatDateForLocale,
  convertLocalToUtc,
  convertCetToUtc,
  DebitDirectTab,
  useUnsavedChanges,
  setSuppressBeforeUnload,
  UnsavedChangesModal,
  OrganisationList,
  DirectoryUserList,
  CreateCompanyModal,
  AddUserModal,
  deleteUser,
  deleteEntityUser,
};
export * from "./auth/permissions";
export type {
  ProfileUser,
  ProfilePageProps,
} from "./components/ProfilePage";
export type {
  UserFormProps,
  UserType,
} from "./components/UserForm";
export type { ThemeConfig, ThemeColors, ThemeStore } from "./theme/useTheme";
export type { LanguageStore } from "./language/LanguageContext";
export type { PaginationProps } from "./components/Pagination";
export type { DateRangeFilterProps } from "./components/DateRangeFilter";
export type { EmptyStateProps } from "./components/EmptyTableState";
export type { CreateCompanyModalProps } from "./components/CreateCompanyModal";
export type { AddUserModalProps } from "./components/AddUserModal";
import { CHANNEL_LOGOS } from "./utils/logoPaths";

const core = {
  useThemeStore,
  ThemeProvider,
  applyThemeToDom,
  defaultTheme,
  LanguageProvider,
  useTranslation,
  UserForm,
  ProfilePage,
  UserDetailPage,
  Toaster,
  useToast,
  toast,
  Pagination,
  CHANNEL_LOGOS,
  AuthProvider,
  useAuth,
  DateRangeFilter,
  EmptyTableState,
  useSessionKeepAlive,
  markUserActivity,
  translations,
  useFormatTimestamp,
  formatTimestamp,
  formatDate,
  formatDateTime,
  formatDateForLocale,
  convertLocalToUtc,
  convertCetToUtc,
  DebitDirectTab,
  useUnsavedChanges,
  setSuppressBeforeUnload,
  UnsavedChangesModal,
  OrganisationList,
  DirectoryUserList,
  CreateCompanyModal,
  AddUserModal,
  deleteUser,
  deleteEntityUser,
};

export { BatchTable } from "./components/smartdocs/BatchTable";
export { DocumentTable } from "./components/smartdocs/DocumentTable";
export { DocumentPreview } from "./components/smartdocs/DocumentPreview";
export { DocumentPreviewForm } from "./components/smartdocs/DocumentPreviewForm";
export { HistoryTable } from "./components/smartdocs/HistoryTable";
export type * from "./components/smartdocs/types";
export * from "./data/searchData";
export * from "./services/searchApi";

export default core;
