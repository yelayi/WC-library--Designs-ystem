// SPDX-License-Identifier: MIT
/*
 * Copyright (c) 2024, iO-Market
 */
import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { Search, Filter, ArrowUpRight, RefreshCw } from "lucide-react";
import {
  Card,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Button,
} from "./UI";
import { Pagination } from "./Pagination";
import { useTranslation } from "../language/LanguageContext";
import { fetchCompanies } from "../services/endpoints/cdm";

export interface CompanyItem {
  id: string;
  name: string;
  customerName1?: string;
  customerName2?: string;
  taxNumber?: string;
  streetName?: string;
  streetPostalCode?: string;
  ordinalNumber?: number;
  email?: string;
  contactEmail?: string;
  phoneNumber?: string;
  contactPhone?: string;
  website?: string;
  uid?: string;
  sector?: string;
  location?: string;
  city?: string;
  country?: string;
  logo?: string;
  initials?: string;
  status?: string;
  plan?: string;
  raw?: Record<string, any>;
}

export interface OrganisationListProps {
  companies?: CompanyItem[];
  isLoading?: boolean;
  onManage?: (company: CompanyItem) => void;
  onRowClick?: (company: CompanyItem) => void;
  searchTerm?: string;
  onSearchChange?: (term: string) => void;
  companyName?: string;
  onCompanyNameChange?: (name: string) => void;
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  pageSize?: number;
  limit?: number;
  onLimitChange?: (limit: number) => void;
  className?: string;
  autoFetch?: boolean;
  onFetchSuccess?: (companies: CompanyItem[]) => void;
  refreshKey?: number | string;
  onRefetch?: (refetch: () => void) => void;
}

const formatTaxNumber = (taxNumber?: string | null) => {
  if (!taxNumber) return "";
  if (!taxNumber.startsWith("CHE") || taxNumber.length !== 12) {
    return taxNumber;
  }
  const numbers = taxNumber.substring(3);
  return `CHE-${numbers.substring(0, 3)}.${numbers.substring(3, 6)}.${numbers.substring(6, 9)}`;
};

export const OrganisationList: React.FC<OrganisationListProps> = ({
  companies,
  isLoading,
  onManage,
  onRowClick,
  searchTerm: controlledSearchTerm,
  onSearchChange,
  companyName: controlledCompanyName,
  onCompanyNameChange,
  currentPage: controlledPage,
  totalPages: controlledTotalPages,
  onPageChange: controlledPageChange,
  pageSize: initialPageSize = 10,
  limit: controlledLimit,
  onLimitChange: controlledLimitChange,
  className = "",
  autoFetch,
  onFetchSuccess,
  refreshKey,
  onRefetch,
}) => {
  const { t } = useTranslation();

  // Limit / PageSize State
  const [internalLimit, setInternalLimit] = useState(
    controlledLimit !== undefined ? controlledLimit : initialPageSize
  );

  const effectiveLimit =
    controlledLimit !== undefined ? controlledLimit : internalLimit;

  // Internal fetch state
  const [internalCompanies, setInternalCompanies] = useState<CompanyItem[]>([]);
  const [internalLoading, setInternalLoading] = useState<boolean>(false);
  const [serverTotalCount, setServerTotalCount] = useState<number>(0);

  // Search & Filter State
  const [internalSearchTerm, setInternalSearchTerm] = useState("");
  const [internalNameFilter, setInternalNameFilter] = useState("");
  const [uidFilter, setUidFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [showFilters, setShowFilters] = useState(true);
  const [internalPage, setInternalPage] = useState(1);

  const shouldAutoFetch =
    autoFetch !== undefined ? autoFetch : !companies || companies.length === 0;

  const effectiveSearchTerm =
    controlledSearchTerm !== undefined
      ? controlledSearchTerm
      : internalSearchTerm;

  const effectiveNameFilter =
    controlledCompanyName !== undefined
      ? controlledCompanyName
      : internalNameFilter;

  // Debounce search term and company name filter by 300ms
  const [debouncedSearch, setDebouncedSearch] = useState(effectiveSearchTerm);
  const [debouncedNameFilter, setDebouncedNameFilter] =
    useState(effectiveNameFilter);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(effectiveSearchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [effectiveSearchTerm]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedNameFilter(effectiveNameFilter);
    }, 300);
    return () => clearTimeout(timer);
  }, [effectiveNameFilter]);

  // Reset page when debounced search or name filter changes
  useEffect(() => {
    if (!controlledPage) {
      setInternalPage(1);
    }
  }, [debouncedSearch, debouncedNameFilter,controlledPage]);

  const activePage =
    controlledPage !== undefined ? controlledPage : internalPage;

  const handlePageChange = (newPage: number) => {
    if (controlledPageChange) {
      controlledPageChange(newPage);
    } else {
      setInternalPage(newPage);
    }
  };

  const handleLimitChange = (newLimit: number) => {
    if (controlledLimitChange) {
      controlledLimitChange(newLimit);
    } else {
      setInternalLimit(newLimit);
    }
    handlePageChange(1);
  };

  const [internalRefreshCount, setInternalRefreshCount] = useState(0);

  const refetch = useCallback(() => {
    setInternalRefreshCount((c) => c + 1);
  }, []);

  useEffect(() => {
    onRefetch?.(refetch);
  }, [onRefetch, refetch]);

    const onFetchSuccessRef = useRef(onFetchSuccess);
  useEffect(() => {
    onFetchSuccessRef.current = onFetchSuccess;
  }, [onFetchSuccess]);

  useEffect(() => {
    if (!shouldAutoFetch) {
      return;
    }

    let mounted = true;
    const loadCompanies = async () => {
      try {
        setInternalLoading(true);
        const offset = (activePage - 1) * effectiveLimit;
        const res = await fetchCompanies({
          limit: effectiveLimit,
          offset,
          search: debouncedSearch.trim() || undefined,
          customer_name: debouncedNameFilter.trim() || undefined,
        });

        const rawItems =
          res?.data?.data ||
          res?.data?.items ||
          (Array.isArray(res?.data) ? res.data : []);

        const total =
          typeof res?.data?.total === "number"
            ? res.data.total
            : typeof res?.data?.count === "number"
              ? res.data.count
              : rawItems.length;

        if (mounted) {
          setServerTotalCount(total);
          const mapped: CompanyItem[] = rawItems.map(
            (item: any, idx: number) => {
              const primaryAddress =
                item.addresses?.find((a: any) => a.is_primary) ||
                item.addresses?.[0] ||
                item.customer_address?.find((a: any) => a.is_primary) ||
                item.customer_address?.[0];

              const addressParts = [
                primaryAddress?.CityName,
                primaryAddress?.StreetName,
                primaryAddress?.StreetPostalCode,
                primaryAddress?.CountryCode,
              ].filter(Boolean);
              const address = addressParts.join(", ");

              const name =
                item.name ||
                item.customer_name ||
                item.CustomerFullName ||
                item.CustomerName1 ||
                item.customerName1 ||
                "Unnamed Company";
              const initials =
                name
                  .split(" ")
                  .filter(Boolean)
                  .map((w: string) => w[0])
                  .join("")
                  .substring(0, 2)
                  .toUpperCase() || "CO";

              const email =
                item.customer_mail?.[0]?.EmailAddress ||
                item.emailAddress ||
                item.email ||
                item.contactEmail ||
                "";

              const phoneNumber =
                item.customer_phone?.[0]?.PhoneNumber ||
                item.phoneNumber ||
                item.phone ||
                item.contactPhone ||
                "";

              const rawTax =
                item.TaxNumber1 ||
                item.taxNumber ||
                item.tax_number ||
                item.registration_number ||
                item.uid ||
                "";
              const taxNumber = formatTaxNumber(rawTax);

              const uid =
                item.registration_number ||
                formatTaxNumber(item.TaxNumber1) ||
                item.taxNumber ||
                item.uid ||
                "N/A";

              const location = primaryAddress?.CityName
                ? `${primaryAddress.CityName}, ${primaryAddress.CountryCode || ""}`
                : primaryAddress?.CountryCode || address || "Switzerland";

              return {
                id: String(item.id || item.customer_id || `c-${idx}`),
                name,
                customerName1: item.CustomerName1 || item.customerName1 || name,
                customerName2:
                  item.CustomerName2 ||
                  item.customerName2 ||
                  item.legal_form ||
                  "",
                taxNumber,
                streetName:
                  primaryAddress?.StreetName ||
                  item.streetName ||
                  item.address ||
                  "",
                streetPostalCode:
                  primaryAddress?.StreetPostalCode ||
                  item.streetPostalCode ||
                  item.zip ||
                  "",
                ordinalNumber:
                  item.customer_mail?.[0]?.OrdinalNumber ??
                  item.customer_phone?.[0]?.OrdinalNumber ??
                  item.ordinalNumber ??
                  1,
                email,
                contactEmail: email,
                phoneNumber,
                contactPhone: phoneNumber,
                uid,
                location,
                city: primaryAddress?.CityName || "",
                country: primaryAddress?.CountryCode || "CH",
                initials,
                logo: item.name ? item.name.charAt(0).toUpperCase() : initials,
                status: item.is_active === false ? "Inactive" : "Active",
                raw: item,
              };
            }
          );

          setInternalCompanies(mapped);
                 onFetchSuccessRef.current?.(mapped);
        }
      } catch (error) {
        console.warn("Failed to fetch companies in OrganisationList:", error);
      } finally {
        if (mounted) {
          setInternalLoading(false);
        }
      }
    };

    loadCompanies();

    return () => {
      mounted = false;
    };
  }, [
    shouldAutoFetch,
    debouncedSearch,
    debouncedNameFilter,
    activePage,
    effectiveLimit,
    refreshKey,
    internalRefreshCount,
  ]);

  const effectiveCompanies = useMemo(() => {
    if (companies && companies.length > 0) {
      return companies;
    }
    return internalCompanies;
  }, [companies, internalCompanies]);

  const effectiveIsLoading =
    isLoading !== undefined ? isLoading : internalLoading;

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

  const handleNameFilterChange = (val: string) => {
    if (onCompanyNameChange) {
      onCompanyNameChange(val);
    } else {
      setInternalNameFilter(val);
    }
    if (!controlledPage) {
      setInternalPage(1);
    }
  };

  const locations = useMemo(() => {
    const set = new Set<string>();
    effectiveCompanies.forEach((c) => {
      const loc =
        c.location ||
        (c.city ? `${c.city}, ${c.country || ""}` : c.country);
      if (loc) set.add(loc);
    });
    if (set.size === 0) {
      return ["Jona, CH", "Zürich, CH", "Basel, CH", "Bern, CH"];
    }
    return Array.from(set);
  }, [effectiveCompanies]);

  // Client-side filtering when autoFetch is false (e.g. static companies prop provided)
  const filteredCompanies = useMemo(() => {
    if (shouldAutoFetch) {
      // When autoFetch is active, search and name filtering are handled by the API
      if (!uidFilter && !locationFilter) {
        return effectiveCompanies;
      }
      return effectiveCompanies.filter((company) => {
        const matchesUid =
          !uidFilter ||
          (company.uid &&
            company.uid.toLowerCase().includes(uidFilter.toLowerCase()));

        const companyLoc =
          company.location ||
          (company.city
            ? `${company.city}, ${company.country || ""}`
            : company.country || "");

        const matchesLocation =
          !locationFilter ||
          companyLoc.toLowerCase().includes(locationFilter.toLowerCase());

        return matchesUid && matchesLocation;
      });
    }

    return effectiveCompanies.filter((company) => {
      const matchesSearch =
        !effectiveSearchTerm ||
        [
          company.name,
          company.location,
          company.city,
          company.country,
          company.email,
          company.contactEmail,
          company.uid,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(effectiveSearchTerm.toLowerCase());

      const matchesName =
        !effectiveNameFilter ||
        company.name.toLowerCase().includes(effectiveNameFilter.toLowerCase());

      const matchesUid =
        !uidFilter ||
        (company.uid &&
          company.uid.toLowerCase().includes(uidFilter.toLowerCase()));

      const companyLoc =
        company.location ||
        (company.city
          ? `${company.city}, ${company.country || ""}`
          : company.country || "");

      const matchesLocation =
        !locationFilter ||
        companyLoc.toLowerCase().includes(locationFilter.toLowerCase());

      return matchesSearch && matchesName && matchesUid && matchesLocation;
    });
  }, [
    effectiveCompanies,
    effectiveSearchTerm,
    effectiveNameFilter,
    shouldAutoFetch,
    uidFilter,
    locationFilter,
  ]);

  // Pagination calculation
  const totalItems = shouldAutoFetch
    ? serverTotalCount
    : filteredCompanies.length;
  const calculatedTotalPages = Math.max(1, Math.ceil(totalItems / effectiveLimit));
  const totalPages =
    controlledTotalPages !== undefined
      ? controlledTotalPages
      : calculatedTotalPages;

  const displayedCompanies = useMemo(() => {
    if (shouldAutoFetch) {
      return filteredCompanies;
    }
    const start = (activePage - 1) * effectiveLimit;
    return filteredCompanies.slice(start, start + effectiveLimit);
  }, [shouldAutoFetch, filteredCompanies, activePage, effectiveLimit]);

  return (
    <Card
      className={`overflow-hidden border-t-4 border-t-brand-dark p-0 dark:bg-[#161616] ${className}`}
    >
      {/* Top Search and Filter Bar */}
      <div className="p-6 border-b border-gray-200 dark:border-[#393939] bg-white dark:bg-[#161616] flex justify-between items-center gap-4 flex-wrap">
        <div className="relative group w-full md:w-80">
          {effectiveIsLoading ? (
            <RefreshCw
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-dark animate-spin"
            />
          ) : (
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand-dark"
            />
          )}
          <input
            type="text"
            placeholder={t("search_companies_placeholder")}
            value={effectiveSearchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="h-9 pl-9 pr-4 bg-[#F5F7FA] dark:bg-[#262626] border border-transparent focus:border-brand-dark focus:bg-white dark:focus:bg-[#1F1F1F] rounded-sm text-xs w-full outline-none text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="flex items-center justify-center h-9 w-9 bg-transparent border border-brand-dark text-brand-dark hover:bg-brand-dark/5 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-brand-border-dark dark:hover:border-gray-400 rounded-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={() => refetch()}
            disabled={effectiveIsLoading}
            title={t("refresh") || "Refresh"}
          >
            <RefreshCw
              size={14}
              className={`shrink-0 ${
                effectiveIsLoading ? "animate-spin text-brand-dark" : "text-brand-dark dark:text-gray-200"
              }`}
            />
          </button>

          <Button
            variant="outline"
            className="flex items-center gap-2 h-9 text-xs"
            onClick={() => setShowFilters((prev) => !prev)}
          >
            <Filter size={14} /> {t("filter")}
          </Button>
        </div>
      </div>

      {/* Main Table */}
      <Table>
        <Thead>
          <Tr isHeader>
            <Th>
              <div className="flex flex-col gap-1.5 pb-1">
                <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
                  {t("company_name")}
                </span>
                {showFilters && (
                  <input
                    type="text"
                    className="w-full bg-white dark:bg-[#1F1F1F] border border-gray-200 dark:border-gray-700 rounded-sm h-7 text-[10px] px-2 focus:outline-none focus:border-brand-dark text-gray-900 dark:text-gray-100"
                    placeholder={t("filter_placeholder")}
                    value={effectiveNameFilter}
                    onChange={(e) => handleNameFilterChange(e.target.value)}
                  />
                )}
              </div>
            </Th>
            <Th>
              <div className="flex flex-col gap-1.5 pb-1">
                <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
                  UID
                </span>
                {showFilters && (
                  <input
                    type="text"
                    className="w-full bg-white dark:bg-[#1F1F1F] border border-gray-200 dark:border-gray-700 rounded-sm h-7 text-[10px] px-2 focus:outline-none focus:border-brand-dark text-gray-900 dark:text-gray-100"
                    placeholder={t("filter_placeholder")}
                    value={uidFilter}
                    onChange={(e) => setUidFilter(e.target.value)}
                  />
                )}
              </div>
            </Th>
            <Th>
              <div className="flex flex-col gap-1.5 pb-1">
                <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
                  {t("location")}
                </span>
                {showFilters && (
                  <select
                    className="w-full bg-white dark:bg-[#1F1F1F] border border-gray-200 dark:border-gray-700 rounded-sm h-7 text-[10px] px-1 focus:outline-none focus:border-brand-dark cursor-pointer text-gray-600 dark:text-gray-300"
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                  >
                    <option value="">{t("all")}</option>
                    {locations.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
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
          {effectiveIsLoading ? (
            <Tr>
              <Td colSpan={4} className="text-center py-10 text-gray-500">
                {t("loading_organizations")}
              </Td>
            </Tr>
          ) : displayedCompanies.length === 0 ? (
            <Tr>
              <Td colSpan={4} className="text-center py-10 text-gray-500">
                {t("no_companies_found")}
              </Td>
            </Tr>
          ) : (
            displayedCompanies.map((company) => {
              const initials =
                company.logo ||
                company.initials ||
                company.name
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .substring(0, 2)
                  .toUpperCase() ||
                "CO";

              const email =
                company.contactEmail ||
                company.email ||
                (company.website ? `contact@${company.website}` : "");

              const locationText =
                company.location ||
                (company.city
                  ? `${company.city}, ${company.country || ""}`
                  : company.country || "-");

              return (
                <Tr
                  key={company.id}
                  className="cursor-pointer hover:bg-gray-50 dark:hover:bg-[#1A1A1A]"
                  onClick={() =>
                    onRowClick ? onRowClick(company) : onManage?.(company)
                  }
                >
                  <Td>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-gray-100 dark:bg-[#262626] border border-gray-200 dark:border-[#333] flex items-center justify-center font-bold text-xs text-brand-dark dark:text-white shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-brand-dark dark:text-white truncate">
                          {company.name}
                        </p>
                        {email && (
                          <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
                            {email}
                          </p>
                        )}
                      </div>
                    </div>
                  </Td>
                  <Td className="font-mono text-xs font-medium text-gray-600 dark:text-gray-300">
                    {company.uid || "-"}
                  </Td>
                  <Td className="text-xs text-gray-600 dark:text-gray-300">
                    {locationText}
                  </Td>
                  <Td className="text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onManage) onManage(company);
                        else onRowClick?.(company);
                      }}
                      className="text-brand-dark hover:text-brand-dark dark:hover:text-brand-hover-green inline-flex items-center gap-1 text-[10px] font-bold cursor-pointer"
                    >
                      {t("manage")} <ArrowUpRight size={12} />
                    </button>
                  </Td>
                </Tr>
              );
            })
          )}
        </Tbody>
      </Table>

      {/* Card Footer */}
      <div className="px-6 py-4 border-t border-gray-200 dark:border-[#393939] flex items-center justify-between gap-2 bg-gray-50/50 dark:bg-[#161616]">
        <div className="text-[10px] font-bold text-gray-400 tracking-widest">
          {totalItems > 0
            ? `${t("showing")} ${(activePage - 1) * effectiveLimit + 1}-${Math.min(activePage * effectiveLimit, totalItems)} ${t("of")} ${totalItems} ${t("entries")}`
            : t("showing_entries", { count: 0 })}
        </div>
        <Pagination
          currentPage={activePage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          limit={effectiveLimit}
          onLimitChange={handleLimitChange}
        />
      </div>
    </Card>
  );
};

export default OrganisationList;
