import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import {
  PlayCircle,
  Search,
  ChevronDown,
  Menu,
  Grid3x3,
  Settings,
  FileText,
  CreditCard,
  User,
  LogOut,
  Sun,
  Moon,
  Globe,
  ChevronUp,
  X,
  ChevronRight,
  AlertCircle,
  Building,
  Activity,
  LayoutDashboard,
  RefreshCw,
} from "./Icons";
import { useTranslation } from "../language/LanguageContext";
import apiClient from "../services/api";

import {
  normalizeSearchText,
  SearchItem,
  OCTOSUITE_SEARCH_ITEMS,
  OCTOSUITE_ADMIN_SEARCH_ITEMS,
  SMARTDOC_ADMIN_SEARCH_ITEMS,
  DEFAULT_SEARCH_ITEMS,
  cleanSearchQuery,
  isValidSearchQuery,
  transformApiResponseToSearchItems,
} from "../data/searchData";
import { searchBackend } from "../services/searchApi";

/* eslint-disable react-refresh/only-export-components */
export {
  normalizeSearchText,
  OCTOSUITE_SEARCH_ITEMS,
  OCTOSUITE_ADMIN_SEARCH_ITEMS,
  SMARTDOC_ADMIN_SEARCH_ITEMS,
  DEFAULT_SEARCH_ITEMS,
  cleanSearchQuery,
  isValidSearchQuery,
  transformApiResponseToSearchItems,
};
/* eslint-enable react-refresh/only-export-components */
export type { SearchItem };

export interface TopbarProps {
  toggleSidebar: () => void;
  collapsed: boolean;
  user: { firstName: string; lastName: string; email: string } | null;
  onSignOut: () => void | Promise<void>;
  onNavigateProfile: () => void;
  onNavigateAdmin?: () => void;
  onSearchChange?: (query: string) => void;
  entityId?: string;
  loginType?: string;
  onStartTour?: () => void;
  searchItems?: SearchItem[];
  basePath?: string;
  enableApiSearch?: boolean;
  apiSearchScope?: "all" | "transactions" | "companies" | string;
  apiSearchLimit?: number;
  authToken?: string;
  onSelectSearchItem?: (item: SearchItem) => void;
  onApiSearchError?: (error: Error | string) => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  toggleSidebar,
  collapsed,
  user,
  onSignOut,
  onNavigateProfile,
  // onNavigateAdmin,
  onSearchChange,
  entityId,
  loginType,
  onStartTour,
  searchItems: customSearchItems,
  basePath,
  enableApiSearch = true,
  apiSearchScope = "all",
  apiSearchLimit = 5,
  authToken,
  onSelectSearchItem,
  onApiSearchError,
}) => {
  const { language, setLanguage, t } = useTranslation();
  const [isAppSwitcherOpen, setIsAppSwitcherOpen] = useState(false);
  const [isTenantDropdownOpen, setIsTenantDropdownOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    // This check ensures localStorage is only accessed in a client-side environment.
    // It prevents errors during server-side rendering (SSR) if the component is used in such a context.
    if (typeof window !== "undefined") {
      const savedTheme = localStorage.getItem("theme");
      return savedTheme ? savedTheme === "dark" : true; // Default to dark mode
    }
    return true;
  });

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [tenantLoading, setTenantLoading] = useState(false);

  // Search State & Refs
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [apiResults, setApiResults] = useState<SearchItem[]>([]);
  const [isSearchingApi, setIsSearchingApi] = useState<boolean>(false);
  const [apiSearchError, setApiSearchError] = useState<string | null>(null);
  const [hasPartialResults, setHasPartialResults] = useState<boolean>(false);
  const [activeScope, setActiveScope] = useState<string>(
    apiSearchScope || "all",
  );

  const switcherRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const resultsListRef = useRef<HTMLDivElement>(null);

  // App Detection & Routing Base Prefix
  // Detects whether the hosting app is OctoSuite Client, OctoSuite Admin, or SmartDoc Admin based on basePath prop or window.location.pathname.
  const { basePrefix, isAdmin, isSmartDoc } = useMemo(() => {
    if (basePath) {
      const cleanBase = basePath.endsWith("/")
        ? basePath.slice(0, -1)
        : basePath;
      return {
        basePrefix: cleanBase,
        isAdmin: cleanBase.includes("admin"),
        isSmartDoc: cleanBase.includes("smartdoc"),
      };
    }
    const currentPath =
      typeof window !== "undefined" ? window.location.pathname : "";
    const smartDocMode = currentPath.includes("smartdoc");
    const adminMode = currentPath.includes("/octosuite-admin");
    const prefix = smartDocMode
      ? "/smartdoc"
      : adminMode
        ? "/octosuite-admin"
        : "/octosuite";
    return { basePrefix: prefix, isAdmin: adminMode, isSmartDoc: smartDocMode };
  }, [basePath]);

  // Select Search Items based on Active Application context
  // Priority: 1. Passed customSearchItems prop, 2. SmartDoc items if in SmartDoc mode, 3. Admin vs Standard OctoSuite items.
  const activeSearchItems = useMemo(() => {
    if (customSearchItems) return customSearchItems;
    if (isSmartDoc) return SMARTDOC_ADMIN_SEARCH_ITEMS;
    return isAdmin ? OCTOSUITE_ADMIN_SEARCH_ITEMS : OCTOSUITE_SEARCH_ITEMS;
  }, [customSearchItems, isSmartDoc, isAdmin]);

  // Format Path with Active Application Prefix and Company ID (if on company detail page)
  const getFormattedPath = useCallback(
    (itemPath: string) => {
      let cleanPath = itemPath;
      const currentPath =
        typeof window !== "undefined" ? window.location.pathname : "";

      // Check if on a specific company detail page /companies/:companyId
      const companyIdMatch = currentPath.match(/\/companies\/([a-zA-Z0-9-]+)/);
      if (
        companyIdMatch &&
        companyIdMatch[1] &&
        cleanPath.startsWith("/companies?tab=")
      ) {
        const tabParam = cleanPath.split("?tab=")[1];
        cleanPath = `/companies/${companyIdMatch[1]}?tab=${tabParam}`;
      }

      // Return path directly if it already includes application root prefix
      if (
        cleanPath.startsWith("/octosuite-admin") ||
        cleanPath.startsWith("/octosuite") ||
        cleanPath.startsWith("/smartdoc-admin") ||
        cleanPath.startsWith("/smartdoc")
      ) {
        return cleanPath;
      }

      const prefix = basePrefix.endsWith("/")
        ? basePrefix.slice(0, -1)
        : basePrefix;
      return `${prefix}${cleanPath.startsWith("/") ? cleanPath : "/" + cleanPath}`;
    },
    [basePrefix],
  );

  useEffect(() => {
    const newTheme = isDarkMode ? "dark" : "light";
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("theme", newTheme);
    // Dispatch a custom event so other hooks (like useDarkMode) in the same window
    // can react immediately, ensuring a smooth synchronized re-render.
    window.dispatchEvent(
      new CustomEvent("theme-change", {
        detail: { theme: newTheme },
      }),
    );
  }, [isDarkMode]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        switcherRef.current &&
        !switcherRef.current.contains(event.target as Node)
      ) {
        setIsAppSwitcherOpen(false);
        setIsTenantDropdownOpen(false);
      }
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setIsProfileOpen(false);
      }
      if (langRef.current && !langRef.current.contains(event.target as Node)) {
        setIsLangOpen(false);
      }
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside, true);
    return () =>
      document.removeEventListener("mousedown", handleClickOutside, true);
  }, []);

  // Filtered & Grouped Search Results with generic partial/substring and localized keyword matching
  const queryRaw = searchQuery.trim();
  const queryLower = queryRaw.toLowerCase();
  const queryNormalized = normalizeSearchText(queryLower);

  const filteredItems = useMemo(() => {
    if (!queryLower) return [];
    return activeSearchItems.filter((item) => {
      const formattedPath = getFormattedPath(item.path);

      // 1. English Title Match
      const titleLower = item.title.toLowerCase();
      const titleMatch =
        titleLower.includes(queryLower) ||
        normalizeSearchText(titleLower).includes(queryNormalized);

      // 2. Translated Title Match (e.g., 'Warteschlangenverwaltung' for Queue Management)
      let translatedTitleMatch = false;
      if (item.titleKey) {
        const translatedTitle = t(item.titleKey as any);
        if (translatedTitle && typeof translatedTitle === "string") {
          const transLower = translatedTitle.toLowerCase();
          translatedTitleMatch =
            transLower.includes(queryLower) ||
            normalizeSearchText(transLower).includes(queryNormalized);
        }
      }

      // 3. Category Match (English & Translated)
      const categoryLower = item.category.toLowerCase();
      const categoryMatch =
        categoryLower.includes(queryLower) ||
        normalizeSearchText(categoryLower).includes(queryNormalized);

      let translatedCategoryMatch = false;
      if (item.categoryKey) {
        const translatedCategory = t(item.categoryKey as any);
        if (translatedCategory && typeof translatedCategory === "string") {
          const transCatLower = translatedCategory.toLowerCase();
          translatedCategoryMatch =
            transCatLower.includes(queryLower) ||
            normalizeSearchText(transCatLower).includes(queryNormalized);
        }
      }

      // 4. Path Match
      const pathMatch =
        formattedPath.toLowerCase().includes(queryLower) ||
        item.path.toLowerCase().includes(queryLower);

      // 5. English Keywords Match
      const keywordMatch = (item.keywords || []).some((k) => {
        const kLower = k.toLowerCase();
        return (
          kLower.includes(queryLower) ||
          normalizeSearchText(kLower).includes(queryNormalized)
        );
      });

      // 6. German Keywords Match (keywordsDe)
      const keywordDeMatch = (item.keywordsDe || []).some((k) => {
        const kLower = k.toLowerCase();
        return (
          kLower.includes(queryLower) ||
          normalizeSearchText(kLower).includes(queryNormalized)
        );
      });

      return (
        titleMatch ||
        translatedTitleMatch ||
        categoryMatch ||
        translatedCategoryMatch ||
        pathMatch ||
        keywordMatch ||
        keywordDeMatch
      );
    });
  }, [queryLower, queryNormalized, activeSearchItems, getFormattedPath, t]);

  // Keep activeScope synced when prop changes
  useEffect(() => {
    setActiveScope(apiSearchScope || "all");
  }, [apiSearchScope]);

  // Debounced API Search for Backend Records (Companies, Transactions, Files, etc.)
  useEffect(() => {
    if (!enableApiSearch) {
      setApiResults([]);
      setIsSearchingApi(false);
      setApiSearchError(null);
      setHasPartialResults(false);
      return;
    }

    const cleaned = cleanSearchQuery(searchQuery);
    if (cleaned.length < 2) {
      setApiResults([]);
      setIsSearchingApi(false);
      setApiSearchError(null);
      setHasPartialResults(false);
      return;
    }

    if (activeScope === "pages") {
      setApiResults([]);
      setIsSearchingApi(false);
      setApiSearchError(null);
      setHasPartialResults(false);
      return;
    }

    const controller = new AbortController();
    setApiSearchError(null);

    const timer = setTimeout(async () => {
      setIsSearchingApi(true);
      try {
        const data = await searchBackend(
          {
            q: cleaned,
            scope: activeScope === "pages" ? "all" : activeScope,
            limit: apiSearchLimit ?? 5,
          },
          { signal: controller.signal, authToken },
        );
        const transformedItems = transformApiResponseToSearchItems(data);
        setApiResults(transformedItems);
        setHasPartialResults(data.partial === true);
        setIsSearchingApi(false);
      } catch (err: any) {
        if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
          return;
        }
        setIsSearchingApi(false);
        if (err?.isLoadShedding || err?.statusCode === 503) {
          setApiSearchError(
            t("server_busy_retry") || "Server busy, please try again.",
          );
        } else if (err?.statusCode === 403) {
          setApiResults([]);
        } else if (err?.statusCode !== 400) {
          setApiSearchError(err?.message || "Search request failed");
        }
        onApiSearchError?.(err);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    searchQuery,
    activeScope,
    enableApiSearch,
    apiSearchLimit,
    authToken,
    t,
    onApiSearchError,
  ]);

  // Combined Results (Frontend Pages + Backend API Records)
  const flatResults = useMemo(() => {
    if (activeScope === "pages") {
      return filteredItems;
    }
    if (activeScope !== "all") {
      return apiResults;
    }
    return [...filteredItems, ...apiResults];
  }, [filteredItems, apiResults, activeScope]);

  const groupedResults = useMemo(() => {
    const groups: Record<string, SearchItem[]> = {};
    flatResults.forEach((item) => {
      const cat = item.category || "Other";
      if (!groups[cat]) {
        groups[cat] = [];
      }
      groups[cat].push(item);
    });
    return groups;
  }, [flatResults]);

  useEffect(() => {
    setSelectedIndex(-1);
  }, [searchQuery, activeScope]);

  useEffect(() => {
    if (selectedIndex >= 0 && resultsListRef.current) {
      const selectedElem = resultsListRef.current.querySelector(
        `[data-flat-index="${selectedIndex}"]`,
      );
      if (selectedElem && typeof selectedElem.scrollIntoView === "function") {
        selectedElem.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    }
  }, [selectedIndex]);

  const handleSelectResult = (item: SearchItem) => {
    setIsSearchOpen(false);
    setSearchQuery("");
    onSearchChange?.("");
    onSelectSearchItem?.(item);

    let itemPath = item.path;
    if (
      item.type?.toLowerCase() === "transaction" &&
      !itemPath.includes("/debtors/invoice")
    ) {
      const searchParam = encodeURIComponent(item.title || item.id);
      itemPath = `/debtors/invoice?search=${searchParam}`;
    }

    if (itemPath) {
      if (itemPath.startsWith("http://") || itemPath.startsWith("https://")) {
        window.location.href = itemPath;
        return;
      }
      const finalPath = getFormattedPath(itemPath);
      try {
        window.history.pushState({}, "", finalPath);
        window.dispatchEvent(new PopStateEvent("popstate"));
      } catch {
        window.location.href = finalPath;
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      setIsSearchOpen(false);
      setSearchQuery("");
      onSearchChange?.("");
      return;
    }

    if (!isSearchOpen || flatResults.length === 0) {
      if (e.key === "ArrowDown" && flatResults.length > 0) {
        setIsSearchOpen(true);
        setSelectedIndex(0);
        e.preventDefault();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev < flatResults.length - 1 ? prev + 1 : 0,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev > 0 ? prev - 1 : flatResults.length - 1,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const targetIndex =
        selectedIndex >= 0 && selectedIndex < flatResults.length
          ? selectedIndex
          : 0;
      if (flatResults[targetIndex]) {
        handleSelectResult(flatResults[targetIndex]);
      }
    }
  };

  const renderItemIcon = (iconName?: string) => {
    switch (iconName) {
      case "LayoutDashboard":
        return (
          <LayoutDashboard
            size={16}
            className="text-brand-medium dark:text-brand-bright"
          />
        );
      case "Building":
        return <Building size={16} className="text-blue-500" />;
      case "Activity":
        return <Activity size={16} className="text-emerald-500" />;
      case "PlayCircle":
        return <PlayCircle size={16} className="text-purple-500" />;
      case "FileText":
        return <FileText size={16} className="text-amber-500" />;
      case "CreditCard":
        return <CreditCard size={16} className="text-indigo-500" />;
      case "User":
        return <User size={16} className="text-teal-500" />;
      case "Settings":
        return <Settings size={16} className="text-gray-500" />;
      default:
        return <Search size={16} className="text-gray-400" />;
    }
  };

  // const apps = [
  //   {
  //     name: t("invoice_workflow") || "Invoice Workflow",
  //     icon: FileText,
  //     color: "bg-brand-medium",
  //     iconColor: "text-white",
  //   },
  //   {
  //     name: t("purchase_to_pay") || "Purchase-to-Pay",
  //     icon: CreditCard,
  //     color: "bg-teal-600",
  //     iconColor: "text-white",
  //   },
  //   {
  //     name: t("archive") || "Archive",
  //     icon: Archive,
  //     color: "bg-amber-700",
  //     iconColor: "text-white",
  //   },
  //   {
  //     name: t("compare") || "Compare",
  //     icon: ArrowRightLeft,
  //     color: "bg-indigo-600",
  //     iconColor: "text-white",
  //   },
  // ];
  const [displayedTenantName, setDisplayedTenantName] = useState("");

  useEffect(() => {
    if (loginType === "user" && entityId) {
      setTenantLoading(true);
      apiClient
        .get(`/cdm/customer?customer_id=${entityId}`)
        .then((response) => {
          if (response.data?.name) {
            setDisplayedTenantName(response.data.name);
          }
        })
        .catch((error) => {
          console.error("Failed to fetch tenant details:", error);
        })
        .finally(() => {
          setTenantLoading(false);
        });
    }
  }, [loginType,entityId]);

  const handleSignOut = async () => {
    setIsLoggingOut(true);
    try {
      await onSignOut();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="h-12 bg-brand-white dark:bg-brand-black border-b border-gray-200 dark:border-brand-border-dark flex items-center justify-between px-0 sticky top-0 z-[60] text-brand-text dark:text-white">
      <div className="flex items-center flex-1 h-full">
        <button
          onClick={toggleSidebar}
          className="h-full w-12 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-brand-hover-dark text-gray-600 dark:text-white border-r border-gray-200 dark:border-brand-border-dark cursor-pointer"
        >
          <Menu size={20} />
        </button>

        <div
          ref={searchContainerRef}
          className="relative w-full max-w-lg h-full hidden md:block border-r border-gray-200 dark:border-brand-border-dark tour-step-search tour-global-search"
        >
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
            <Search size={16} />
          </div>
          <input
            ref={searchInputRef}
            type="text"
            placeholder={t("search_resources_admin")}
            value={searchQuery}
            onFocus={() => {
              if (searchQuery.trim()) setIsSearchOpen(true);
            }}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsSearchOpen(true);
              onSearchChange?.(e.target.value);
            }}
            onKeyDown={handleKeyDown}
            className="w-full h-full pl-12 pr-16 bg-brand-white dark:bg-brand-black text-sm text-brand-text dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:bg-gray-50 dark:focus:bg-brand-card-dark"
          />

          {/* In-flight backend API search spinner */}
          {isSearchingApi && (
            <div
              className={`absolute ${searchQuery ? "right-9" : "right-4"} top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none`}
            >
              <RefreshCw
                size={13}
                className="animate-spin text-brand-medium dark:text-brand-bright"
              />
            </div>
          )}

          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              data-testid="clear-search-btn"
              onClick={() => {
                setSearchQuery("");
                setIsSearchOpen(false);
                onSearchChange?.("");
                searchInputRef.current?.focus();
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-white cursor-pointer"
            >
              <X size={14} />
            </button>
          )}

          {/* Search Dropdown */}
          {isSearchOpen && searchQuery.trim() !== "" && (
            <div
              ref={resultsListRef}
              className="absolute top-full left-0 w-full mt-1.5 bg-brand-white dark:bg-brand-card-dark border border-gray-200 dark:border-brand-border-dark shadow-2xl rounded-lg overflow-hidden z-[100] max-h-96 overflow-y-auto custom-scrollbar"
            >
              {/* Scope filter selector bar */}
              {enableApiSearch && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 dark:bg-[#121212] border-b border-gray-200 dark:border-brand-border-dark text-[11px]">
                  {[
                    { key: "all", label: t("all") || "All" },
                    { key: "pages", label: t("pages") || "Pages" },
                    { key: "companies", label: t("companies") || "Companies" },
                    {
                      key: "transactions",
                      label: t("transactions") || "Transactions",
                    },
                  ].map((scope) => (
                    <button
                      key={scope.key}
                      type="button"
                      data-testid={`search-scope-${scope.key}`}
                      onClick={() => setActiveScope(scope.key)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition-colors cursor-pointer ${
                        activeScope === scope.key
                          ? "bg-brand-medium text-white dark:bg-brand-bright dark:text-brand-black font-semibold"
                          : "text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-800"
                      }`}
                    >
                      {scope.label}
                    </button>
                  ))}
                  {isSearchingApi && (
                    <div className="ml-auto flex items-center gap-1 text-[10px] text-gray-400">
                      <RefreshCw
                        size={10}
                        className="animate-spin text-brand-medium dark:text-brand-bright"
                      />
                      <span>{t("searching") || "Searching..."}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Length hint if single character */}
              {enableApiSearch &&
                cleanSearchQuery(searchQuery).length === 1 && (
                  <div className="px-3 py-1 text-[10px] text-gray-400 dark:text-gray-500 bg-gray-50/50 dark:bg-[#141414] border-b border-gray-200 dark:border-gray-800">
                    {t("type_more_chars_to_search_records") ||
                      "Type at least 2 characters to search live records"}
                  </div>
                )}

              {/* Partial results warning */}
              {hasPartialResults && (
                <div className="px-3 py-1 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800 text-[10px] text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <AlertCircle size={12} className="shrink-0" />
                  <span>
                    {t("partial_search_results") ||
                      "Some sources timed out; showing partial results."}
                  </span>
                </div>
              )}

              {/* API Error notice */}
              {apiSearchError && (
                <div className="px-3 py-1.5 bg-red-50 dark:bg-red-950/30 border-b border-red-200 dark:border-red-800 text-[10px] text-red-600 dark:text-red-400 flex items-center gap-1.5">
                  <AlertCircle size={12} className="shrink-0" />
                  <span>{apiSearchError}</span>
                </div>
              )}

              {flatResults.length === 0 ? (
                <div className="p-5 text-center text-xs text-gray-500 dark:text-gray-400 flex flex-col items-center justify-center gap-2">
                  <AlertCircle
                    size={22}
                    className="text-gray-400 dark:text-gray-500"
                  />
                  {/* Render translated no_results_found string with dynamic query substitution */}
                  <span>{t("no_results_found", { query: searchQuery })}</span>
                </div>
              ) : (
                <div className="py-2">
                  {Object.entries(groupedResults).map(([category, items]) => (
                    <div key={category} className="mb-2 last:mb-0">
                      <div className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-[#161616] border-y border-gray-200 dark:border-gray-800">
                        {category}
                      </div>
                      {items.map((item) => {
                        const flatIndex = flatResults.findIndex(
                          (r) => r.id === item.id,
                        );
                        const isSelected = flatIndex === selectedIndex;
                        const formattedPath = getFormattedPath(item.path);
                        return (
                          <div
                            key={item.id}
                            data-flat-index={flatIndex}
                            onClick={() => handleSelectResult(item)}
                            onMouseEnter={() => setSelectedIndex(flatIndex)}
                            className={`px-4 py-2.5 flex items-center justify-between cursor-pointer ${
                              isSelected
                                ? "bg-gray-100 dark:bg-[#1A1A1A] text-brand-text dark:text-white font-medium"
                                : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#161616]"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="p-1.5 rounded-md bg-gray-100 dark:bg-gray-800 shrink-0">
                                {renderItemIcon(item.iconName)}
                              </div>
                              <div className="truncate">
                                <div className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate flex items-center gap-1.5">
                                  {/* Render localized title if titleKey translation exists, fallback to item.title */}
                                  <span>
                                    {item.titleKey
                                      ? t(item.titleKey as any) || item.title
                                      : item.title}
                                  </span>
                                  {item.isApiResult && item.type && (
                                    <span className="text-[9px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 font-normal">
                                      {item.type}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-gray-400 dark:text-gray-500 truncate">
                                  {item.subtitle || formattedPath}
                                </div>
                              </div>
                            </div>
                            <ChevronRight
                              size={14}
                              className={`shrink-0 ${isSelected ? "text-brand-medium dark:text-brand-bright" : "text-gray-400"}`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center h-full">
        <div className="hidden lg:flex items-center h-full border-l border-gray-200 dark:border-brand-border-dark">
          <button
            onClick={onStartTour}
            className="h-full px-6 flex items-center gap-2 text-xs font-bold uppercase tracking-wider hover:bg-gray-100 dark:hover:bg-brand-hover-dark text-gray-600 dark:text-white cursor-pointer"
          >
            <PlayCircle size={14} className="text-brand-bright" />
            {t("product_tour") || "Product Tour"}
          </button>
        </div>

        <button
          onClick={() => setIsDarkMode(!isDarkMode)}
          className="h-full w-12 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-brand-hover-dark border-l border-gray-200 dark:border-brand-border-dark cursor-pointer"
        >
          {isDarkMode ? (
            <Sun size={18} className="text-white" />
          ) : (
            <Moon size={18} className="text-gray-600" />
          )}
        </button>

        {/* Language Picker */}
        <div className="relative h-full" ref={langRef}>
          <div
            onClick={() => setIsLangOpen(!isLangOpen)}
            className="h-full px-4 flex items-center gap-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-brand-hover-dark border-l border-gray-200 dark:border-brand-border-dark text-gray-600 dark:text-white"
          >
            <span className="text-xs font-bold uppercase">{language}</span>
            <ChevronDown size={12} />
          </div>

          {isLangOpen && (
            <div className="absolute top-full right-0 bg-brand-white dark:bg-brand-card-dark border border-gray-200 dark:border-brand-border-dark shadow-lg z-[100] min-w-[150px]">
              <button
                onClick={() => {
                  setLanguage("en");
                  setIsLangOpen(false);
                }}
                className={`cursor-pointer w-full flex items-center gap-3 px-4 py-3 text-xs font-bold uppercase hover:bg-gray-100 dark:hover:bg-gray-700 ${language === "en" ? "bg-gray-100 dark:bg-gray-800" : ""} text-brand-text dark:text-white`}
              >
                {t("english") || "English"}
              </button>
              <button
                onClick={() => {
                  setLanguage("de");
                  setIsLangOpen(false);
                }}
                className={`cursor-pointer w-full flex items-center gap-3 px-4 py-3 text-xs font-bold uppercase hover:bg-gray-100 dark:hover:bg-gray-700 ${language === "de" ? "bg-gray-100 dark:bg-gray-800" : ""} text-brand-text dark:text-white`}
              >
                {t("german") || "Deutsch"}
              </button>
            </div>
          )}
        </div>

        <button
          onClick={() => onNavigateProfile()}
          className="h-full w-12 flex items-center justify-center cursor-pointer hover:bg-gray-100 dark:hover:bg-brand-hover-dark border-l border-gray-200 dark:border-brand-border-dark"
        >
          <Settings size={18} className="text-gray-600 dark:text-white" />
        </button>

        <div className="relative h-full" ref={switcherRef}>
          <button
            onClick={() => setIsAppSwitcherOpen(!isAppSwitcherOpen)}
            className={`h-full w-12 flex items-center justify-center cursor-pointer border-l border-gray-200 dark:border-brand-border-dark hover:bg-gray-100 dark:hover:bg-brand-hover-dark ${isAppSwitcherOpen ? "bg-gray-100 dark:bg-brand-hover-dark" : ""}`}
          >
            <Grid3x3 size={18} className="text-gray-600 dark:text-white" />
          </button>

          {isAppSwitcherOpen && (
            <div className="absolute top-full right-0 w-80 bg-white dark:bg-brand-card-dark border border-gray-200 dark:border-brand-border-dark shadow-xl z-[100]">
              <div
                onClick={() => setIsTenantDropdownOpen(!isTenantDropdownOpen)}
                className="px-4 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-brand-hover-dark cursor-pointer border-b border-gray-200 dark:border-brand-border-dark"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-brand-medium flex items-center justify-center text-xs font-bold text-white">
                    IO
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-brand-text dark:text-white">
                      {/* {tenantLoading ? t('loading_tenant_name') : (tenantError ? t('error_loading_tenant') : displayedTenantName)} */}
                      OCTOSUITE
                    </span>
                    {/* {tenantError && <span className="text-[10px] text-red-500">{tenantError}</span>}

                    <span className="text-[10px] uppercase tracking-wider text-gray-400">{t('enterprise') || 'Enterprise'}</span> */}
                  </div>
                </div>
                <ChevronUp
                  size={16}
                  className="text-gray-500 dark:text-white"
                  onClick={() => setIsAppSwitcherOpen(!isAppSwitcherOpen)}
                />
              </div>

              {/* <div className="p-0">
                {apps.map((app) => (
                  <button key={app.name} className="w-full flex items-center gap-4 px-4 py-3 hover:bg-gray-50 dark:hover:bg-brand-hover-dark border-b border-gray-200 dark:border-brand-border-dark last:border-0 group">
                    <div className={`w-8 h-8 flex items-center justify-center ${app.color} text-white`}>
                      <app.icon size={16} />
                    </div>
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-200 group-hover:text-brand-dark dark:group-hover:text-white">{app.name}</span>
                  </button>
                ))}
              </div> */}
            </div>
          )}
        </div>

        <div className="relative h-full" ref={profileRef}>
          <div
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className={`h-full flex items-center gap-3 px-4 cursor-pointer border-l border-gray-200 dark:border-brand-border-dark hover:bg-gray-100 dark:hover:bg-brand-hover-dark ${isProfileOpen ? "bg-gray-100 dark:bg-brand-hover-dark" : ""}`}
          >
            <div className="hidden md:flex flex-col items-end mr-1">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-text dark:text-white leading-tight">
                {displayedTenantName}
              </span>
              <span className="text-xs text-gray-500 leading-tight">
                {user?.firstName
                  ? `${user.firstName} ${user.lastName}`
                  : t("user")}
              </span>
            </div>
            <div className="w-6 h-6 bg-brand-bright flex items-center justify-center text-black font-bold text-[10px] rounded-full">
              {(user?.firstName?.[0] || "") + (user?.lastName?.[0] || "")}
            </div>
            {!collapsed && (
              <ChevronDown
                size={12}
                className="text-gray-600 dark:text-white"
              />
            )}
          </div>

          {isProfileOpen && (
            <div className="absolute top-full right-0 w-64 bg-white dark:bg-brand-card-dark border border-gray-200 dark:border-brand-border-dark shadow-xl z-[100]">
              <div className="px-4 py-4 border-b border-gray-200 dark:border-brand-border-dark">
                {loginType === "user" && (
                  <div className="inline-flex items-center gap-1.5 px-2 py-1 mb-3 bg-brand-medium/10 border border-brand-medium/20 text-brand-dark dark:text-brand-bright rounded text-[10px] font-bold uppercase tracking-wider">
                    <Globe size={12} />
                    {tenantLoading ? t("loading") : displayedTenantName}
                  </div>
                )}
                <p className="text-sm font-bold text-brand-text dark:text-white">
                  {user?.firstName
                    ? `${user.firstName} ${user.lastName}`
                    : t("user")}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {user?.email}
                </p>
              </div>
              <div>
                {(typeof window !== "undefined" &&
                  ["octosuite-admin", "smartdoc-admin"].includes(
                    window.location.pathname.split("/").filter(Boolean)[0] ||
                      "",
                  )) && (
                  <button
                    onClick={() => {
                      window.open("/platform-admin/", "_blank", "noopener,noreferrer");
                      setIsProfileOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-brand-hover-dark text-sm text-gray-700 dark:text-gray-200"
                  >
                    <LayoutDashboard size={16} />
                    {t("admin_console") || "Admin console"}
                  </button>
                )}
                <button
                  onClick={() => {
                    onNavigateProfile();
                    setIsProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-brand-hover-dark text-sm text-gray-700 dark:text-gray-200"
                >
                  <User size={16} />
                  {t("profile_settings") || "Profile Settings"}
                </button>
                {/* <button
                  onClick={() => {
                    onNavigateAdmin();
                    setIsProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-brand-hover-dark text-sm text-gray-700 dark:text-gray-200"
                >
                  <User size={16} />
                  {t('admin_settings') || 'Admin Settings'}
                </button> */}
                <button
                  disabled={isLoggingOut}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-brand-hover-dark text-sm text-red-600 dark:text-red-400 disabled:opacity-50"
                  onClick={handleSignOut}
                >
                  <LogOut
                    size={16}
                    className={isLoggingOut ? "animate-pulse" : ""}
                  />
                  {isLoggingOut
                    ? t("sign_out") || "Signing Out..."
                    : t("sign_out") || "Sign Out"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Topbar;
