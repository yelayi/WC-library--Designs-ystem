// SPDX-License-Identifier: MIT
/*
 * Copyright (c) 2024, iO-Market
 */
import React, { useState, useMemo, useEffect } from "react";
import { Search, Filter, ArrowUpRight, Trash2 } from "lucide-react";
import { Card, Table, Thead, Tbody, Tr, Th, Td, Button, Modal } from "./UI";
import { Pagination } from "./Pagination";
import { useTranslation } from "../language/LanguageContext";
import { toast } from "./ToastContext";
import { getRolesList, TenantRole } from "../services/endpoints/rbac";
import { deleteEntityUser as defaultDeleteUser } from "../services/cdm";

export interface DirectoryUser {
  id: string;
  name: string;
  firstName?: string;
  lastName?: string;
  email: string;
  avatarInitials: string;
  companyId: string;
  companyName: string;
  companyLogo: string;
  role: string;
  roleLevel?: string;
  groups: string[];
  status: "Active" | "Pending" | "Inactive" | string;
  policyLevel?: string;
  lastActive?: string;
  language?: string;
}

export interface DirectoryUserListProps {
  users?: DirectoryUser[];
  isLoading?: boolean;
  onManage?: (user: DirectoryUser) => void;
  onRowClick?: (user: DirectoryUser) => void;
  onDelete?: (user: DirectoryUser) => Promise<void> | void;
  onDeleteSuccess?: (user: DirectoryUser) => void;
  deleteUserFn?: (identityId: string) => Promise<any>;
  canDelete?: boolean | ((user: DirectoryUser) => boolean);
  searchTerm?: string;
  onSearchChange?: (term: string) => void;
  currentPage?: number;
  totalPages?: number;
  totalItems?: number;
  onPageChange?: (page: number) => void;
  pageSize?: number;
  limit?: number;
  onLimitChange?: (limit: number) => void;
  className?: string;
  companiesList: Array<{ id: string; name: string }>;
  company: string | null;
  setCompany: React.Dispatch<React.SetStateAction<string | null>> | ((company: string | null) => void);
  rolesList?: Array<string | { id?: string; role_id?: string; name?: string; role_name?: string }>;
}

 const getRoleBadgeClass = (role: string): string => {
  if (role.includes("Super Admin")) {
    return "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30";
  }
  if (role.includes("Administrator") || role.includes("Admin")) {
    return "bg-brand-dark/10 text-brand-dark dark:text-brand-dark border-brand-dark/30";
  }
  if (role.includes("Financial") || role.includes("Accountant")) {
    return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
  }
  if (role.includes("Operator")) {
    return "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30";
  }
  if (role.includes("Compliance")) {
    return "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30";
  }
  return "bg-gray-100 dark:bg-[#262626] text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700";
};

export const DirectoryUserList: React.FC<DirectoryUserListProps> = ({
  users = [],
  isLoading = false,
  onManage,
  onRowClick,
  onDelete,
  onDeleteSuccess,
  deleteUserFn,
  canDelete = true,
  searchTerm: controlledSearchTerm,
  onSearchChange,
  currentPage: controlledPage,
  totalPages: controlledTotalPages,
  totalItems: controlledTotalItems,
  onPageChange: controlledPageChange,
  pageSize = 10,
  limit,
  onLimitChange,
  className = "",
  companiesList,
  company,
  setCompany,
  rolesList,
}) => {
  const { t } = useTranslation();

  // Search & Filter State
  const [internalSearchTerm, setInternalSearchTerm] = useState("");
  const [filterName, setFilterName] = useState("");
  const [filterRole, setFilterRole] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [showFilters, setShowFilters] = useState(true);
  const [internalPage, setInternalPage] = useState(1);
  const [apiRoles, setApiRoles] = useState<string[]>([]);

  // Delete User State
  const [userToDelete, setUserToDelete] = useState<DirectoryUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleOpenDelete = (user: DirectoryUser) => {
    setUserToDelete(user);
    setDeleteError(null);
  };

  const handleCloseDelete = () => {
    if (isDeleting) return;
    setUserToDelete(null);
    setDeleteError(null);
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      if (onDelete) {
        await onDelete(userToDelete);
      } else {
        const fn = deleteUserFn || defaultDeleteUser;
        await fn(userToDelete.id);
      }

      toast.success(
        t("user_deleted_successfully") || "User deleted successfully",
      );

      if (onDeleteSuccess) {
        onDeleteSuccess(userToDelete);
      }

      setUserToDelete(null);
    } catch (err: any) {
      console.error("Failed to delete user:", err);
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        t("failed_to_delete_user") ||
        "Failed to delete user";
      setDeleteError(errMsg);
      toast.error(errMsg);
    } finally {
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    if (rolesList && rolesList.length > 0) {
      const extracted = rolesList
        .map((r: any) =>
          typeof r === "string" ? r : r.role_name || r.name || "",
        )
        .filter(Boolean);
      setApiRoles(extracted);
      return;
    }

    let isMounted = true;
    const fetchRoles = async () => {
      try {
        const res = await getRolesList();
        const data = res.data;
        const roleItems: TenantRole[] =
          data?.roles || data?.data || (Array.isArray(data) ? data : []);
        const roleNames = roleItems
          .map((r) => r.role_name || r.name)
          .filter((name): name is string => Boolean(name));

        if (isMounted && roleNames.length > 0) {
          setApiRoles(roleNames);
        }
      } catch (err) {
        console.error("Failed to fetch roles in DirectoryUserList:", err);
      }
    };

    fetchRoles();

    return () => {
      isMounted = false;
    };
  }, [rolesList]);

  const effectiveSearchTerm =
    controlledSearchTerm !== undefined
      ? controlledSearchTerm
      : internalSearchTerm;

  const handleSearchChange = (val: string) => {
    if (onSearchChange) {
      onSearchChange(val);
    } else {
      setInternalSearchTerm(val);
    }
    if (!controlledPage) {
      setInternalPage(1);
    }
  };

  const translateUserStatus = (s: string) => {
    switch (s?.toLowerCase()) {
      case "active":
        return t("active");
      case "pending":
        return t("pending");
      case "inactive":
        return t("inactive");
      default:
        return s;
    }
  };

  const roles = useMemo(() => {
    const set = new Set<string>();
    apiRoles.forEach((r) => set.add(r));
    users.forEach((u) => {
      if (u.role) set.add(u.role);
    });
    return Array.from(set);
  }, [apiRoles, users]);

  // Client-side filtering
  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const searchTarget = [
        user.name,
        user.email,
        user.companyName,
        user.role,
        ...(user.groups || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !effectiveSearchTerm ||
        searchTarget.includes(effectiveSearchTerm.toLowerCase());

      const matchesName =
        !filterName ||
        user.name.toLowerCase().includes(filterName.toLowerCase()) ||
        user.email.toLowerCase().includes(filterName.toLowerCase());

      const matchesCompany =
        !company ||
        user.companyId === company ||
        user.companyName === company;

      const matchesRole = !filterRole || user.role === filterRole;

      const matchesStatus = !filterStatus || user.status === filterStatus;

      return (
        matchesSearch &&
        matchesName &&
        matchesCompany &&
        matchesRole &&
        matchesStatus
      );
    });
  }, [
    users,
    effectiveSearchTerm,
    filterName,
    company,
    filterRole,
    filterStatus,
  ]);

  // Check if client-side search or column filters are active
  const hasClientFilters = Boolean(
    effectiveSearchTerm || filterName || filterRole || filterStatus
  );

  // Pagination calculation
  const effectiveLimit = limit !== undefined ? limit : pageSize;
  const isServerPaginated =
    controlledPage !== undefined ||
    controlledPageChange !== undefined ||
    controlledTotalPages !== undefined ||
    controlledTotalItems !== undefined;

  const totalItems =
    controlledTotalItems !== undefined && !hasClientFilters
      ? controlledTotalItems
      : filteredUsers.length;

  const calculatedTotalPages = Math.max(1, Math.ceil(totalItems / effectiveLimit));
  const activePage = controlledPage !== undefined ? controlledPage : internalPage;
  const totalPages =
    controlledTotalPages !== undefined && !hasClientFilters
      ? controlledTotalPages
      : calculatedTotalPages;

  const handlePageChange = (newPage: number) => {
    if (controlledPageChange) {
      controlledPageChange(newPage);
    } else {
      setInternalPage(newPage);
    }
  };

  const handleLimitChange = (newLimit: number) => {
    if (onLimitChange) {
      onLimitChange(newLimit);
    }
  };

  const displayedUsers = useMemo(() => {
    if (isServerPaginated) {
      return filteredUsers;
    }
    const start = Math.max(0, (activePage - 1) * effectiveLimit);
    return filteredUsers.slice(start, start + effectiveLimit);
  }, [
    isServerPaginated,
    filteredUsers,
    activePage,
    effectiveLimit,
  ]);

  const uniqueCompaniesCount = companiesList.length;

  return (
    <Card
      className={`overflow-hidden border-t-4 border-t-brand-dark p-0 dark:bg-[#161616] ${className}`}
    >
      {/* Search and Filter Top Bar */}
      <div className="p-6 border-b border-gray-200 dark:border-[#393939] bg-white dark:bg-[#161616] flex justify-between items-center gap-4 flex-wrap">
        <div className="relative group w-full md:w-80">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand-dark"
          />
          <input
            type="text"
            placeholder={t("search_users_placeholder")}
            value={effectiveSearchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="h-9 pl-9 pr-4 bg-[#F5F7FA] dark:bg-[#262626] border border-transparent focus:border-brand-dark focus:bg-white dark:focus:bg-[#1F1F1F] rounded-sm text-xs w-full outline-none  text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
          />
        </div>

        <Button
          variant="outline"
          className="flex items-center gap-2 h-9 text-xs"
          onClick={() => setShowFilters((prev) => !prev)}
        >
          <Filter size={14} /> {t("filter")}
        </Button>
      </div>

      {/* Main Table */}
      <Table>
        <Thead>
          <Tr isHeader>
            <Th>
              <div className="flex flex-col gap-1.5 pb-1">
                <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
                  {t("user_identity")}
                </span>
                {showFilters && (
                  <input
                    type="text"
                    className="w-full bg-white dark:bg-[#1F1F1F] border border-gray-200 dark:border-gray-700 rounded-sm h-7 text-[10px] px-2 focus:outline-none focus:border-brand-dark text-gray-900 dark:text-gray-100"
                    placeholder={t("filter_placeholder")}
                    value={filterName}
                    onChange={(e) => setFilterName(e.target.value)}
                  />
                )}
              </div>
            </Th>
            <Th>
              <div className="flex flex-col gap-1.5 pb-1">
                <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
                  {t("company_tenant")}
                </span>
                {showFilters && (
                  <select
                    className="w-full bg-white dark:bg-[#1F1F1F] border border-gray-200 dark:border-gray-700 rounded-sm h-7 text-[10px] px-1 focus:outline-none focus:border-brand-dark cursor-pointer text-gray-600 dark:text-gray-300"
                    value={company ?? ""}
                    onChange={(e) => {
                      const val = e.target.value || null;
                      setCompany(val);
                      if (!controlledPage) {
                        setInternalPage(1);
                      }
                    }}
                  >
                    <option value="">
                      {t("all_companies")}
                    </option>
                    {companiesList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </Th>
            <Th>
              <div className="flex flex-col gap-1.5 pb-1">
                <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
                  {t("assigned_role")}
                </span>
                {showFilters && (
                  <select
                    className="w-full bg-white dark:bg-[#1F1F1F] border border-gray-200 dark:border-gray-700 rounded-sm h-7 text-[10px] px-1 focus:outline-none focus:border-brand-dark cursor-pointer text-gray-600 dark:text-gray-300"
                    value={filterRole}
                    onChange={(e) => setFilterRole(e.target.value)}
                  >
                    <option value="">{t("all_roles")}</option>
                    {roles.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </Th>
            <Th>
              <div className="flex flex-col gap-1.5 pb-1">
                <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
                  {t("groups_and_teams")}
                </span>
                <span className="text-[10px] text-gray-400 font-mono py-1">
                  {t("distribution")}
                </span>
              </div>
            </Th>
            <Th>
              <div className="flex flex-col gap-1.5 pb-1">
                <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
                  {t("status")}
                </span>
                {showFilters && (
                  <select
                    className="w-full bg-white dark:bg-[#1F1F1F] border border-gray-200 dark:border-gray-700 rounded-sm h-7 text-[10px] px-1 focus:outline-none focus:border-brand-dark cursor-pointer text-gray-600 dark:text-gray-300"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <option value="">{t("all")}</option>
                    <option value="Active">{t("active")}</option>
                    <option value="Pending">{t("pending")}</option>
                    <option value="Inactive">{t("inactive")}</option>
                  </select>
                )}
              </div>
            </Th>
            <Th className="text-right align-bottom pb-3">
              {t("action")}
            </Th>
          </Tr>
        </Thead>
        <Tbody>
          {isLoading ? (
            <Tr>
              <Td colSpan={6} className="text-center py-10 text-gray-500">
                {t("loading_users")}
              </Td>
            </Tr>
          ) : displayedUsers.length === 0 ? (
            <Tr>
              <Td colSpan={6} className="text-center py-10 text-gray-500">
                {t("no_users_found_criteria")}
              </Td>
            </Tr>
          ) : (
            displayedUsers.map((user) => {
              const initials =
                user.avatarInitials ||
                user.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .substring(0, 2)
                  .toUpperCase() ||
                "U";

              const logoBadge =
                user.companyLogo ||
                (user.companyName
                  ? user.companyName.substring(0, 2).toUpperCase()
                  : "CO");

              return (
                <Tr
                  key={user.id}
                  className="cursor-pointer hover:bg-gray-50 dark:hover:bg-[#1A1A1A]"
                  onClick={() =>
                    onRowClick ? onRowClick(user) : onManage?.(user)
                  }
                >
                  <Td>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-gray-100 dark:bg-[#262626] border border-gray-200 dark:border-[#333] flex items-center justify-center font-bold text-brand-dark dark:text-white font-mono text-xs shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-brand-dark dark:text-white truncate">
                          {user.name}
                        </p>
                        <p className="text-[10px] text-gray-500 font-mono truncate">
                          {user.email}
                        </p>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    {/* Distinct Company Badge */}
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-gray-100 dark:bg-[#222] border border-gray-200 dark:border-[#333]">
                      <span className="w-4 h-4 rounded-xs bg-brand-dark/15 text-brand-dark dark:text-brand-dark font-bold text-[9px] flex items-center justify-center font-mono">
                        {logoBadge}
                      </span>
                      <span className="font-semibold text-xs text-gray-800 dark:text-gray-200 truncate max-w-[140px]">
                        {user.companyName}
                      </span>
                    </div>
                  </Td>
                  <Td className="text-xs">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${getRoleBadgeClass(user.role)}`}
                    >
                      {user.role}
                    </span>
                  </Td>
                  <Td className="text-xs">
                    <div className="flex items-center gap-1 flex-wrap">
                      {user.groups && user.groups.length > 0 ? (
                        user.groups.map((grp, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] px-2 py-0.5 rounded bg-gray-50 dark:bg-[#1E1E1E] border border-gray-200 dark:border-[#2C2C2C] text-gray-600 dark:text-gray-300"
                          >
                            {grp}
                          </span>
                        ))
                      ) : (
                        <span className="text-[10px] text-gray-400">-</span>
                      )}
                    </div>
                  </Td>
                  <Td className="text-xs">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                        user.status === "Active"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : user.status === "Pending"
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-gray-400"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          user.status === "Active"
                            ? "bg-emerald-500"
                            : user.status === "Pending"
                            ? "bg-amber-500"
                            : "bg-gray-400"
                        }`}
                      />
                      <span>{translateUserStatus(user.status)}</span>
                    </span>
                  </Td>
                  <Td className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onManage) onManage(user);
                          else onRowClick?.(user);
                        }}
                        className="text-brand-dark hover:text-brand-hover-green dark:hover:text-brand-hover-green inline-flex items-center gap-1 text-[10px] font-bold cursor-pointer"
                      >
                        {t("manage")} <ArrowUpRight size={12} />
                      </button>
                      {(typeof canDelete === "function"
                        ? canDelete(user)
                        : canDelete !== false) && (
                        <button
                          type="button"
                          aria-label={`${t("delete")} ${user.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenDelete(user);
                          }}
                          className="text-gray-400 hover:text-red-600 dark:hover:text-red-400 p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                          title={t("delete_user")}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </Td>
                </Tr>
              );
            })
          )}
        </Tbody>
      </Table>

      {/* Card Footer */}
      <div className="px-6 py-4 border-t border-gray-200 dark:border-[#393939] flex items-center justify-between gap-2 bg-gray-50/50 dark:bg-[#161616]">
        <div className="text-[10px] font-bold text-gray-400">
          {totalItems > 0
            ? `${t("showing")} ${(activePage - 1) * effectiveLimit + 1}-${Math.min(activePage * effectiveLimit, totalItems)} ${t("of")} ${totalItems} ${t("entries")}`
            : t("showing_users_across_companies", {
                users: filteredUsers.length,
                companies: uniqueCompaniesCount,
              })}
        </div>
        <Pagination
          currentPage={activePage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          limit={effectiveLimit}
          onLimitChange={handleLimitChange}
        />
      </div>

      {/* Delete Confirmation Modal */}
      {userToDelete && (
        <Modal
          isOpen={!!userToDelete}
          onClose={handleCloseDelete}
          title={t("confirm_delete_user") || "Confirm Delete User"}
          maxWidthClass="max-w-md"
          footer={
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="outline"
                onClick={handleCloseDelete}
                disabled={isDeleting}
              >
                {t("cancel") || "Cancel"}
              </Button>
              <Button
                className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
              >
                {isDeleting
                  ? t("deleting") || "Deleting..."
                  : t("delete_user") || "Delete User"}
              </Button>
            </div>
          }
        >
          <div className="space-y-4 p-2 text-xs">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <Trash2 size={20} />
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-gray-900 dark:text-white text-sm">
                  {t("confirm_remove_user_desc") ||
                    "Are you sure you want to delete this user? This action cannot be undone."}
                </p>
                <p className="text-gray-500 text-xs">
                  {userToDelete.name} ({userToDelete.email})
                </p>
              </div>
            </div>

            {/* User Details Preview Box */}
            <div className="p-3 bg-gray-50 dark:bg-[#1E1E1E] border border-gray-200 dark:border-[#333] rounded space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-gray-500 font-medium">
                  {t("user_identity")}:
                </span>
                <span className="font-bold text-gray-800 dark:text-gray-200">
                  {userToDelete.name}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 font-medium">
                  {t("company_tenant")}:
                </span>
                <span className="text-gray-800 dark:text-gray-200">
                  {userToDelete.companyName}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 font-medium">
                  {t("assigned_role")}:
                </span>
                <span className="font-bold text-gray-800 dark:text-gray-200">
                  {userToDelete.role}
                </span>
              </div>
            </div>

            {deleteError && (
              <div className="p-3 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs">
                {deleteError}
              </div>
            )}
          </div>
        </Modal>
      )}
    </Card>
  );
};

export default DirectoryUserList;
