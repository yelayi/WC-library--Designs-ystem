import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Building2,
  Check,
  Clock,
  Loader2,
  Plus,
  Search,
  Send,
  User,
  X,
} from "lucide-react";
import { useTranslation } from "../language/LanguageContext";
import { Input } from "./UI";
import { toast } from "./ToastContext";
import { Pagination } from "./Pagination";
import {
  DirectDebitPayload,
  getDirectDebitSearchList,
  getDirectDebitSubscribeData,
  postDirectDebitRequest,
} from "../services/ebill";
import { VALIDATION_PATTERNS } from "../utils/validation";
import { AxiosError } from "axios";

const DIRECT_DEBIT_UID_PATTERN = /^CHE[0-9]{9}$/;
const PREFILLED_DISABLED_INPUT_CLASS =
  "disabled:bg-gray-100 dark:disabled:bg-[#1C1C1C] disabled:text-gray-500 dark:disabled:text-gray-400 disabled:border-gray-200 dark:disabled:border-[#2A2A2A] disabled:cursor-not-allowed select-none";

type DirectDebitSearchTokenKey =
  | "emailAddress"
  | "billRecipientId"
  | "enterpriseIdentificationNumber";

interface ParsedSearchToken {
  key: DirectDebitSearchTokenKey;
  value: string;
  segmentIndex: number;
  payload: DirectDebitPayload;
}

const parseDirectDebitSearchTokens = (query: string): ParsedSearchToken[] =>
  query
    .split(",")
    .map((raw, segmentIndex) => ({ value: raw.trim(), segmentIndex }))
    .filter(({ value }) => Boolean(value))
    .map(({ value, segmentIndex }): ParsedSearchToken | null => {
      const isNumber = /^\d+$/.test(value);
      const isUid =
        value.length <= 12 && DIRECT_DEBIT_UID_PATTERN.test(value);
      const isEmail = VALIDATION_PATTERNS.EMAIL.test(value);

      if (isUid) {
        return {
          key: "enterpriseIdentificationNumber",
          value,
          segmentIndex,
          payload: { enterpriseIdentificationNumber: value },
        };
      }
      if (isNumber) {
        return {
          key: "billRecipientId",
          value,
          segmentIndex,
          payload: { billRecipientId: value },
        };
      }
      if (isEmail) {
        return {
          key: "emailAddress",
          value,
          segmentIndex,
          payload: { emailAddress: value },
        };
      }
      return null;
    })
    .filter((entry): entry is ParsedSearchToken => entry !== null);

export type RecipientType = "Company" | "Individual";

export interface DebitDirectItem {
  billRecipientId: string;
  emailAddress?: string | null;
  enterpriseIdentificationNumber?: string | null;
  birthDate?: string | null;
  postalCode?: string | null;
  ebillSubmissionStatus?: string | null;
  ebillDirectDebitProposalStatus?: string | null;
  ebillDirectDebitCreditNoteProposalStatus?: string | null;
  status?: string | null;
  name?: string | null;
  type?: string;
  authorization?: string | null;
  mandateRef?: string | null;
  maxAmount?: string | null;
  lastUpdated?: string | null;
  allowedEbillDirectDebitSubmissions?:
  | {
    currencyCode?: string;
    chargebackMode?: string;
  }[]
  | null;
}

export type DebitDirectRecipient = DebitDirectItem;

export interface DebitDirectApiResponse {
  items: DebitDirectItem[];
}

export interface DebitDirectTabProps {
  className?: string;
  billerId?: string;
}

export type FilterTab = "all" | "active" | "eligible";

const isCompanyRecipient = (item: DebitDirectItem) =>
  Boolean(item.enterpriseIdentificationNumber);

const getDisplayName = (item: DebitDirectItem) => {
  if (item.name?.trim()) return item.name;
  if (item.enterpriseIdentificationNumber?.trim())
    return item.enterpriseIdentificationNumber;
  if (item.emailAddress?.includes("@"))
    return item.emailAddress.split("@")[0];
  return item.billRecipientId;
};

const normalizeDeliveryStatus = (val?: string | null) =>
  (val || "").trim().toUpperCase().replace(/\s+/g, "_");

const isDeliveryAllowed = (item: DebitDirectItem) => {
  const status = normalizeDeliveryStatus(item.ebillSubmissionStatus);
  return status === "ALLOWED" || status === "ACTIVE";
};

const isDeliveryRequested = (item: DebitDirectItem) =>
  normalizeDeliveryStatus(item.ebillSubmissionStatus) === "REQUESTED";

const hasAllowedSubmissions = (item: DebitDirectItem) =>
  Array.isArray(item.allowedEbillDirectDebitSubmissions) &&
  item.allowedEbillDirectDebitSubmissions.length > 0;

const isMandateAuthorized = (item: DebitDirectItem) =>
  (isDeliveryAllowed(item) && hasAllowedSubmissions(item)) ||
  // item.ebillDirectDebitProposalStatus === "ALLOWED" ||
  item.status === "Authorized" ||
  item.status === "DD allowed" ||
  item.status === "ALLOWED" ||
  item.status === "ACTIVE";

const isMandateEligible = (item: DebitDirectItem) =>
  isDeliveryAllowed(item) &&
  item.ebillDirectDebitProposalStatus === "ALLOWED" &&
  !hasAllowedSubmissions(item);

const isMandateInactive = (item: DebitDirectItem) =>
  isDeliveryAllowed(item) &&
  item.ebillDirectDebitProposalStatus === "NOT_ALLOWED" &&
  !hasAllowedSubmissions(item);

const isMandateRequested = (item: DebitDirectItem) =>
  item.ebillDirectDebitProposalStatus === "REQUESTED" ||
  item.ebillDirectDebitProposalStatus === "PENDING" ||
  item.status === "Requested" ||
  item.status === "REQUESTED" ||
  item.status === "PENDING";

const isDeliveryNotAllowed = (item: DebitDirectItem) => {
  const status = normalizeDeliveryStatus(item.ebillSubmissionStatus);
  return status === "NOT_ALLOWED" || status === "NOT_REGISTERED";
};

const getAuthorizationSummary = (item: DebitDirectItem) => {
  if (
    Array.isArray(item.allowedEbillDirectDebitSubmissions) &&
    item.allowedEbillDirectDebitSubmissions.length > 0
  ) {
    const formatted = item.allowedEbillDirectDebitSubmissions
      .map((entry) =>
        [entry.currencyCode, entry.chargebackMode]
          .filter(Boolean)
          .join(" / "),
      )
      .filter(Boolean)
      .join(", ");
    if (formatted) return formatted;
  }

  if (item.authorization) {
    return isMandateAuthorized(item)
      ? `${item.authorization} / SUPPORTED`
      : `${item.authorization} / PENDING`;
  }

  return null;
};

export const DebitDirectTab: React.FC<DebitDirectTabProps> = ({
  // className = "",
  billerId,
}) => {
  const { t } = useTranslation();
  const tRef = useRef(t);
  tRef.current = t;
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [initialList, setInitialList] = useState<DebitDirectItem[]>([]);
  const [directDebitList, setDirectDebitList] = useState<DebitDirectItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);
  const [totalCount, setTotalCount] = useState<number>(0);

  // Request Direct Debit Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isRecipientPrefilled, setIsRecipientPrefilled] =
    useState<boolean>(false);
  // const [selectedRecipientId, setSelectedRecipientId] = useState<string | null>(
  //   null,
  // );
  const [recipientType, setRecipientType] = useState<RecipientType>("Company");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [ebillId, setEbillId] = useState("");
  // const [currency, setCurrency] = useState("CHF");
  const [formError, setFormError] = useState("");
  const [formErrors, setFormErrors] = useState<{
    name?: string;
    ebillId?: string;
    email?: string;
    currency?: string;
  }>({});
  const [touched, setTouched] = useState<{
    name?: boolean;
    ebillId?: boolean;
    email?: boolean;
  }>({});

  // Invite to eBill Modal State
  const [isInviteModalOpen, setIsInviteModalOpen] = useState<boolean>(false);
  const [inviteName, setInviteName] = useState<string>("");
  const [inviteEmail, setInviteEmail] = useState<string>("");
  const [inviteType, setInviteType] = useState<RecipientType>("Individual");
  const [inviteNote, setInviteNote] = useState<string>("");

  // Details Modal State
  const [detailRecipient, setDetailRecipient] =
    useState<DebitDirectItem | null>(null);

  const filteredRecipients = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const hasSearch = normalizedQuery.length > 0;
    return directDebitList.filter((recipient) => {
      const matchesFilter =
        activeTab === "all" ||
        (activeTab === "active" && isMandateAuthorized(recipient)) ||
        (activeTab === "eligible" &&
          !isMandateAuthorized(recipient) &&
          (isMandateRequested(recipient) || isMandateEligible(recipient)));
      const matchesQuery =
        hasSearch ||
        !normalizedQuery ||
        [
          recipient.billRecipientId,
          recipient.name,
          recipient.emailAddress,
          recipient.enterpriseIdentificationNumber,
          recipient.postalCode,
          recipient.authorization,
        ].some((value) => value?.toLowerCase().includes(normalizedQuery));
      return matchesFilter && matchesQuery;
    });
  }, [activeTab, searchQuery, directDebitList]);

  const parsedSearchTokens = useMemo(
    () => parseDirectDebitSearchTokens(searchQuery),
    [searchQuery],
  );

  const payloadSearchQuery = useMemo(
    () => parsedSearchTokens.map((token) => token.value).join(", "),
    [parsedSearchTokens],
  );

  const handleRemoveSearchToken = (segmentIndexToRemove: number) => {
    const remainingSegments = searchQuery
      .split(",")
      .map((item) => item.trim())
      .filter((_, index) => index !== segmentIndexToRemove)
      .filter(Boolean);
    setSearchQuery(remainingSegments.join(", "));
  };

  const getSearchTokenLabel = (key: DirectDebitSearchTokenKey) => {
    switch (key) {
      case "enterpriseIdentificationNumber":
        return t("ebill_dd_search_key_uid") || "UID";
      case "billRecipientId":
        return t("ebill_dd_search_key_recipient_id") || "Bill Recipient ID";
      case "emailAddress":
      default:
        return t("ebill_dd_search_key_email") || "Email";
    }
  };

  const isSearching = parsedSearchTokens.length > 0;
  const displayTotal = isSearching ? filteredRecipients.length : totalCount;
  const totalPages = Math.ceil(displayTotal / limit) || 0;

  const displayedRecipients = useMemo(() => {
    if (isSearching) {
      const start = (currentPage - 1) * limit;
      return filteredRecipients.slice(start, start + limit);
    }
    return filteredRecipients;
  }, [isSearching, filteredRecipients, currentPage, limit]);

  // Auto-focus search input when component mounts
  useEffect(() => {
    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  // 1. Initial / paginated data loading from subscriptions API
  useEffect(() => {
    if (searchQuery.trim().length > 0) return;

    let isCancelled = false;
    setIsLoading(true);

    const fetchList = async () => {
      try {
        const skip = (currentPage - 1) * limit;
        const res = await getDirectDebitSubscribeData(
          billerId || "",
          skip,
          limit,
        );

        if (!isCancelled && res) {
          const rawItems =
            res?.data?.data?.items ||
            res?.data?.items ||
            (Array.isArray(res?.data) ? res.data : []);

          const total =
            res?.data?.data?.total ??
            res?.data?.total ??
            (Array.isArray(rawItems) ? rawItems.length : 0);
          setTotalCount(total);

          const mapped: DebitDirectItem[] = (
            Array.isArray(rawItems) ? rawItems : []
          ).map((item: any) => {
            const firstName = item.recipient_details?.first_name || "";
            const lastName = item.recipient_details?.name || "";
            const fullName =
              [firstName, lastName].filter(Boolean).join(" ") ||
              item.name ||
              "";

            return {
              ...item,
              billRecipientId:
                item.recipient_details?.recipient_id ||
                item.billRecipientId ||
                item.id ||
                "",
              name: fullName,
              emailAddress: item.emailAddress || "",
              type: item.recipient_details?.type || item.type || null,
              status: item.status || null,
              ebillSubmissionStatus:
                item.subscription || item.ebillSubmissionStatus || null,
            };
          });

          setInitialList(mapped);
          setDirectDebitList(mapped);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error("Error fetching direct debit subscriptions:", err);
          setInitialList([]);
          setDirectDebitList([]);
          setTotalCount(0);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchList();

    return () => {
      isCancelled = true;
    };
  }, [billerId, currentPage, limit, searchQuery]);

  useEffect(() => {
    if (!searchQuery?.trim()) {
      setDirectDebitList(initialList);
      setIsLoading(false);
      return;
    }

    setCurrentPage(1);
    setIsLoading(true);
    let isCancelled = false;

    // setDirectDebitList([
    //     {
    //         "billRecipientId": "41012105345252294",
    //         "emailAddress": null,
    //         "enterpriseIdentificationNumber": null,
    //         "birthDate": null,
    //         "postalCode": null,
    //         "ebillSubmissionStatus": "ALLOWED",
    //         "ebillDirectDebitProposalStatus": "ALLOWED",
    //         "ebillDirectDebitCreditNoteProposalStatus": null,
    //         "status": null,
    //         "allowedEbillDirectDebitSubmissions": [
    //         ]}]);
    // setTotalCount(1);

    const timer = setTimeout(async () => {
      try {
        const payloadValues: DirectDebitPayload[] = parseDirectDebitSearchTokens(
          searchQuery,
        ).map((token) => token.payload);

        if (payloadValues.length === 0) {
          if (!isCancelled) {
            setDirectDebitList(initialList);
            setIsLoading(false);
          }
          return;
        }

        if (payloadValues.length > 100) {
          if (!isCancelled) {
            toast.error(
              tRef.current("ebill_dd_search_max_items") ||
                "You can search a maximum of 100 items at a time.",
            );
            setDirectDebitList(initialList);
            setIsLoading(false);
          }
          return;
        }

        const res = await getDirectDebitSearchList(billerId || "", payloadValues);

        if (!isCancelled) {
          const rawItems =
            res?.data?.data?.items ||
            res?.data?.items ||
            (Array.isArray(res?.data?.data)
              ? res.data.data
              : Array.isArray(res?.data)
                ? res.data
                : []);
          const fetchedItems = Array.isArray(rawItems) ? rawItems : [];
          setDirectDebitList(fetchedItems);
        }
      } catch (error) {
        if (!isCancelled) {
          console.error("Error searching direct debit recipients:", error);
          setDirectDebitList([]);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }, 500);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, billerId, initialList]);

  const validatereciptform = (values = { name, email, ebillId }) => {
    const error: { name?: string; email?: string; ebillId?: string } = {};

    // Recipient Name validation
    if (!values.name?.trim()) {
      error.name =
        t("ebill_dd_err_recipient_required") ||
        "Please enter the recipient or company name.";
    } else if (values.name.trim().length < 2) {
      error.name =
        t("ebill_dd_err_recipient_min_length") ||
        "Please enter at least 2 characters.";
    }

    // Email vs eBill ID validation
    const hasEmail = Boolean(values.email?.trim());
    const hasId = Boolean(values.ebillId?.trim());

    if (!hasEmail && !hasId) {
      error.email =
        t("ebill_dd_err_recipient_or_id_required") ||
        "Please enter either an email address or an e-bill ID.";
    }

    if (hasEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(values.email.trim())) {
        error.email =
          t("ebill_dd_err_email_invalid") ||
          "Please enter a valid email address.";
      }
    }

    return error;
  };

  type FormKey = "name" | "email" | "ebillId";

  const handleFieldChange = (key: FormKey, value: string) => {
    const setters = {
      name: setName,
      email: setEmail,
      ebillId: setEbillId,
    };
    setters[key](value);

    const updatedValues = { name, email, ebillId, [key]: value };

    const isInterdependent = key === "email" || key === "ebillId";
    const shouldRevalidate =
      touched[key] || (isInterdependent && (touched.email || touched.ebillId));

    if (shouldRevalidate) {
      const errors = validatereciptform(updatedValues);
      setFormErrors(errors);
      if (formError && Object.keys(errors).length === 0) {
        setFormError("");
      }
    }
  };

  const handleBlur = (key: FormKey) => {
    setTouched((prev) => ({ ...prev, [key]: true }));
    const errors = validatereciptform();
    setFormErrors(errors);
  };

  const handleRequestForRecipient = (r: DebitDirectItem) => {
    // setSelectedRecipientId(r.billRecipientId);
    setName(r.name || getDisplayName(r));
    setEbillId(r.billRecipientId || "");
    setEmail(r.emailAddress || "");
    setRecipientType(isCompanyRecipient(r) ? "Company" : "Individual");
    // setCurrency(r.authorization || "CHF");
    setFormError("");
    setFormErrors({});
    setTouched({});
    setIsRecipientPrefilled(true);
    setIsModalOpen(true);
  };

  const handleOpenRequestModal = () => {
    // setSelectedRecipientId(null);
    setName("");
    setEbillId("");
    setEmail("");
    setRecipientType("Company");
    // setCurrency("CHF");
    setFormError("");
    setFormErrors({});
    setTouched({});
    setIsRecipientPrefilled(false);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    // setSelectedRecipientId(null);
    setIsRecipientPrefilled(false);
    setFormError("");
    setFormErrors({});
    setTouched({});
  };

  // const handleOpenInviteModal = (
  //   recipient?: DebitDirectItem,
  //   queryFallback?: string,
  // ) => {
  //   const trimmedFallback = queryFallback?.trim() || "";
  //   const emailValue =
  //     recipient?.emailAddress ||
  //     (trimmedFallback.includes("@") ? trimmedFallback : "");
  //   const rawDisplayName = recipient ? getDisplayName(recipient) : "";
  //   const nameValue =
  //     recipient && rawDisplayName !== recipient.billRecipientId
  //       ? rawDisplayName
  //       : "";

  //   setInviteName(nameValue);
  //   setInviteEmail(emailValue);
  //   setInviteType(
  //     recipient &&
  //       (isCompanyRecipient(recipient) ||
  //         recipient.type?.toUpperCase() === "COMPANY")
  //       ? "Company"
  //       : "Individual",
  //   );
  //   setInviteNote("");
  //   setIsInviteModalOpen(true);
  // };

  const handleCloseInviteModal = () => {
    setIsInviteModalOpen(false);
  };

  const handleSaveRecipient = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    setTouched({ name: true, email: true, ebillId: true });

    const error = validatereciptform();
    if (Object.keys(error).length > 0) {
      setFormErrors(error);
      setFormError(
        t("ebill_dd_form_error_title") || "Please correct the errors below.",
      );
      return;
    } else {
      setFormErrors({});
      setFormError("");
    }

    if (!billerId) return;

    const payload = {
      // id: name,
      billRecipientIdentification: {
        ...(email && { emailAddress: email }),
        ...(ebillId && { billRecipientId: ebillId }),
      },
      currencyCode: "CHF",
      chargebackMode: "SUPPORTED",
    };

    try {
      const res = await postDirectDebitRequest(billerId, payload);

      console.log("res-------------", res);

      setFormError("");
      toast.success(t("ebill_dd_request_success", { name: name.trim() }));
      handleCloseModal();
    } catch (error: any) {
      if (error instanceof AxiosError) {
        const errorResponse = error.response?.data;
        toast.error(t(errorResponse?.detail?.type?.toLowerCase() || ""));
        console.log("errorResponse", errorResponse);
      }
    }
  };

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !inviteName.trim() ||
      !inviteEmail.trim() ||
      !inviteEmail.includes("@")
    ) {
      return;
    }

    const today = new Date();
    const formattedDate = `${String(today.getDate()).padStart(2, "0")}/${String(today.getMonth() + 1).padStart(2, "0")}/${today.getFullYear()}`;
    const generatedId =
      inviteType === "Company"
        ? `CHE-${Math.floor(100 + Math.random() * 899)}.${Math.floor(100 + Math.random() * 899)}.${Math.floor(100 + Math.random() * 899)}`
        : `41101000000${Math.floor(10000 + Math.random() * 90000)}`;

    const newItem: DebitDirectItem = {
      billRecipientId: generatedId,
      name: inviteName.trim(),
      emailAddress: inviteEmail.trim(),
      enterpriseIdentificationNumber:
        inviteType === "Company" ? generatedId : null,
      birthDate: null,
      postalCode: null,
      ebillSubmissionStatus: "ALLOWED",
      ebillDirectDebitProposalStatus: null,
      ebillDirectDebitCreditNoteProposalStatus: null,
      status: "Request",
      authorization: "CHF",
      lastUpdated: formattedDate,
    };

    setDirectDebitList((current) => [newItem, ...current]);
    setIsInviteModalOpen(false);
    toast.success(t("ebill_dd_invite_success", { email: inviteEmail.trim() }));
  };

  const getInitials = (nameStr: string) => {
    if (!nameStr) return "EB";
    const parts = nameStr.trim().split(/[\s._-]+/);
    if (parts.length >= 2 && parts[0] && parts[1]) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return nameStr.slice(0, 2).toUpperCase();
  };

  return (
    <div className={`space-y-6 animate-in fade-in duration-300`}>
      <header className="flex flex-col gap-4 border-b border-gray-100 pb-5 dark:border-brand-border-dark sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-brand-text dark:text-white lg:text-2xl">
              {t("ebill_dd_title")}
            </h2>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {t("ebill_dd_desc")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleOpenRequestModal}
            className="inline-flex items-center gap-2 rounded-md bg-brand-dark px-4 py-2 text-xs font-semibold text-white hover:bg-brand-dark/90 cursor-pointer"
          >
            <Plus size={14} />
            {t("ebill_dd_add_button")}
          </button>
        </div>
      </header>

      {/* 2. Hero Search Card */}
      <div className="bg-white dark:bg-[#141414] border border-gray-200 dark:border-brand-border-dark rounded-[10px] p-6 sm:p-7 shadow-xs">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-base sm:text-lg font-bold text-brand-text dark:text-white mb-1.5 tracking-tight">
            {t("ebill_dd_search_network_title")}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-5 leading-relaxed">
            {t("ebill_dd_search_network_desc")}
          </p>

          <div className="relative w-full">
            {isLoading ? (
              <Loader2
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 animate-spin"
              />
            ) : (
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
            )}
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("ebill_dd_network_placeholder")}
              className="w-full h-11 pl-10 pr-9 text-xs sm:text-[13px] bg-gray-50/70 dark:bg-[#181818] border border-gray-300 dark:border-[#333] focus:border-brand-dark dark:focus:border-brand-dark rounded-[6px] focus:outline-none focus:ring-1 focus:ring-brand-dark/50 dark:focus:ring-brand-light-green/50 text-brand-text dark:text-white transition-all shadow-2xs placeholder-gray-400"
            />
            {searchQuery && (
              <span
                // variant="primary"
                onClick={() => {
                  setSearchQuery("");
                  searchInputRef.current?.focus();
                }}
                className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors bg-none"
                title={t("ebill_dd_clear_search")}
              >
                <X size={15} />
              </span>
            )}
          </div>

          {parsedSearchTokens.length > 0 && (
            <div
              data-testid="search-payload-box"
              className="mt-3 p-2.5 rounded-[6px] border border-gray-200 dark:border-[#2A2A2A] bg-gray-50/70 dark:bg-[#181818] flex flex-wrap items-center gap-2 text-left max-h-32 overflow-y-auto custom-scrollbar"
            >
              {parsedSearchTokens.map((token) => (
                <span
                  key={`${token.key}-${token.value}-${token.segmentIndex}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-white dark:bg-[#222222] border border-gray-200 dark:border-[#333333] text-[11px] shadow-2xs"
                >
                  <span className="font-semibold text-gray-500 dark:text-gray-400">
                    {getSearchTokenLabel(token.key)}:
                  </span>
                  <span className="font-mono text-[#161616] dark:text-white break-all">
                    {token.value}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSearchToken(token.segmentIndex)}
                    aria-label={t("ebill_dd_remove_search_item", {
                      value: token.value,
                    })}
                    className="ml-0.5 p-0.5 rounded text-gray-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-gray-100 dark:hover:bg-[#2E2E2E] transition-colors cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 3. Segmented Navigation Tabs */}
      <div className="border-b border-gray-200 dark:border-[#262626]">
        <div className="flex items-center gap-6 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setActiveTab("all");
              setCurrentPage(1);
            }}
            className={`pb-3 text-xs sm:text-sm font-semibold transition-all relative whitespace-nowrap cursor-pointer ${activeTab === "all"
              ? "text-[#161616] dark:text-white"
              : "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
              }`}
          >
            <span>{t("ebill_dd_tab_all")}</span>
            {activeTab === "all" && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-brand-dark dark:bg-white rounded-t-full" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("active");
              setCurrentPage(1);
            }}
            className={`pb-3 text-xs sm:text-sm font-semibold transition-all relative whitespace-nowrap cursor-pointer ${activeTab === "active"
              ? "text-[#161616] dark:text-white"
              : "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
              }`}
          >
            <span>{t("ebill_dd_tab_active")}</span>
            {activeTab === "active" && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-brand-dark dark:bg-white rounded-t-full" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("eligible");
              setCurrentPage(1);
            }}
            className={`pb-3 text-xs sm:text-sm font-semibold transition-all relative whitespace-nowrap cursor-pointer ${activeTab === "eligible"
              ? "text-[#161616] dark:text-white"
              : "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
              }`}
          >
            <span>{t("ebill_dd_tab_pending")}</span>
            {activeTab === "eligible" && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-brand-dark dark:bg-white rounded-t-full" />
            )}
          </button>
        </div>
      </div>

      {/* 4. Results counter string */}
      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 px-1">
        <span>
          {isLoading ? (
            <span className="text-gray-400">
              {t("loading") || "Searching..."}
            </span>
          ) : isSearching ? (
            t("ebill_dd_search_count", {
              count: filteredRecipients.length,
              query: payloadSearchQuery,
            })
          ) : (
            t("ebill_dd_showing_count", { count: totalCount })
          )}
        </span>

        {searchQuery.trim().length > 0 && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setCurrentPage(1);
              searchInputRef.current?.focus();
            }}
            className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 underline cursor-pointer"
          >
            {t("ebill_dd_reset_search")}
          </button>
        )}
      </div>

      {/* 5. 5-Minute Sync Delay Note above Table */}
      <div className="flex items-center gap-2.5 px-3.5 py-2.5 text-xs rounded-[6px] bg-gray-50/90 dark:bg-[#181818] border border-gray-200/80 dark:border-[#262626] text-gray-600 dark:text-gray-300">
        <Clock
          size={14}
          className="text-brand-dark dark:text-[#A4AA72] shrink-0"
        />
        <p className="text-[11px] sm:text-xs leading-relaxed">
          <strong className="font-semibold text-[#161616] dark:text-gray-200">
            {t("ebill_dd_sync_notice_title")}
          </strong>{" "}
          {t("ebill_dd_sync_notice")}
        </p>
      </div>

      {/* 6. Recipients Table */}
      <div
        className={`bg-white dark:bg-[#141414] border border-gray-200 dark:border-[#262626] rounded-[8px] overflow-hidden shadow-xs ${isLoading ? "skeleton-active" : ""}`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="skeleton-ignore">
              <tr className="border-b border-gray-100 dark:border-[#262626] bg-gray-50/60 dark:bg-[#181818] text-gray-500 dark:text-gray-400 font-semibold select-none">
                <th className="py-3.5 px-4 font-semibold">
                  {t("ebill_dd_col_recipient")}
                </th>
                <th className="py-3.5 px-4 font-semibold">
                  {t("ebill_dd_col_email_uid")}
                </th>
                <th className="py-3.5 px-4 font-semibold">
                  {t("ebill_dd_col_type")}
                </th>
                <th className="py-3.5 px-4 font-semibold">
                  {t("ebill_dd_col_delivery")}
                </th>
                <th className="py-3.5 px-4 font-semibold">
                  {t("ebill_dd_col_status")}
                </th>
                <th className="py-3.5 px-4 font-semibold text-right">
                  {t("ebill_dd_col_actions")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-[#202020]">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={`skeleton-${idx}`}>
                    {/* 1. Recipient / ID */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full skeleton-icon shrink-0" />
                        <div>
                          <span className="font-semibold block text-xs">
                            Recipient Name Placeholder
                          </span>
                          <span className="font-mono text-[11px] block mt-0.5">
                            ID: 41012227968507969
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* 2. Email / UID */}
                    <td className="py-3.5 px-4">
                      <span className="text-xs font-medium block">
                        recipient@ebill.ch
                      </span>
                      <span className="text-[10px] font-mono block mt-0.5">
                        CHE-123.456.789
                      </span>
                    </td>

                    {/* 3. Type */}
                    <td className="py-3.5 px-4">
                      <span className="inline-block px-2.5 py-0.5 rounded text-[11px] font-medium">
                        Company
                      </span>
                    </td>

                    {/* 4. eBill Delivery */}
                    <td className="py-3.5 px-4">
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold">
                        Allowed
                      </span>
                    </td>

                    {/* 5. Direct Debit Status */}
                    <td className="py-3.5 px-4">
                      <div className="space-y-1">
                        <span className="inline-block px-2.5 py-0.5 rounded text-[11px] font-medium">
                          Authorized
                        </span>
                        <span className="block text-[10px]">
                          Since 01.01.2026
                        </span>
                      </div>
                    </td>

                    {/* 6. Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        className="px-3 py-1.5 rounded-[5px] text-xs font-medium"
                      >
                        {t("ebill_dd_action_details")}
                      </button>
                    </td>
                  </tr>
                ))
              ) : displayedRecipients.length === 0 ? (
                isSearching && directDebitList.length === 0 ? (
                  <tr className="hover:bg-gray-50/70 dark:hover:bg-[#1A1A1A] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-[#242424] text-gray-500 dark:text-gray-400 font-bold text-[11px] flex items-center justify-center shrink-0 border border-gray-200/80 dark:border-gray-700">
                          {getInitials(searchQuery.trim())}
                        </div>
                        <div>
                          <span className="font-semibold text-[#161616] dark:text-white block text-xs">
                            {searchQuery.trim()}
                          </span>
                          <span className="font-mono text-[11px] text-gray-400 dark:text-gray-400 block mt-0.5">
                            —
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {searchQuery.includes("@") ? (
                        <span className="text-xs text-gray-700 dark:text-gray-300 font-medium block">
                          {searchQuery.trim()}
                        </span>
                      ) : (
                        <span className="text-gray-400 dark:text-gray-400">
                          —
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-gray-400 dark:text-gray-400">
                        —
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold bg-rose-500/10 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/25 shadow-2xs whitespace-nowrap">
                        <X size={12} className="stroke-[2.5]" />
                        <span>{t("ebill_dd_not_registered")}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold bg-gray-100 dark:bg-[#202020] text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700 whitespace-nowrap">
                        <span>{t("ebill_dd_unavailable")}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {/* <button
                        type="button"
                        onClick={() =>
                          handleOpenInviteModal(undefined, searchQuery)
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-white bg-brand-dark hover:bg-brand-dark/90 active:scale-95 rounded-[5px] transition-all cursor-pointer shadow-2xs whitespace-nowrap"
                      >
                        <Send size={12} className="stroke-[2.2]" />
                        <span>{t("ebill_dd_invite_button")}</span>
                      </button> */}
                    </td>
                  </tr>
                ) : (
                  <tr>
                    <td colSpan={6} className="py-14 text-center text-gray-400">
                      <div className="space-y-3 max-w-sm mx-auto">
                        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                          {t("ebill_dd_no_recipients_found")}
                        </p>
                        <div className="flex items-center justify-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery("");
                              setActiveTab("all");
                              setCurrentPage(1);
                            }}
                            className="px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-[#202020] hover:bg-gray-200 dark:hover:bg-[#282828] rounded-[5px] cursor-pointer"
                          >
                            {t("ebill_dd_reset_filters")}
                          </button>
                          <button
                            type="button"
                            onClick={handleOpenRequestModal}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-brand-dark hover:bg-brand-dark/90 rounded-[5px] cursor-pointer shadow-xs"
                          >
                            {t("ebill_dd_add_button")}
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                )
              ) : (
                displayedRecipients.map((r, idx) => {
                  // const isCompany = isCompanyRecipient(r);
                  const displayName = getDisplayName(r);
                  const rowKey = `${
                    r.billRecipientId ||
                    r.emailAddress ||
                    r.enterpriseIdentificationNumber ||
                    "recipient"
                  }-${idx}`;
                  const isAuthorized = isMandateAuthorized(r);
                  const isRequested = isMandateRequested(r);
                  const isEligible = !isAuthorized && !isRequested && isMandateEligible(r);
                  const isAllowedDelivery = isDeliveryAllowed(r);
                  const isRequestedDelivery = isDeliveryRequested(r);
                  const isDeliveryActiveLiteral =
                    normalizeDeliveryStatus(r.ebillSubmissionStatus) ===
                    "ACTIVE";
                  const isNotRegistered = !isAuthorized && isDeliveryNotAllowed(r);
                  const isInactive =
                    !isAuthorized && !isRequested && !isEligible && isMandateInactive(r);

                  return (
                    <tr
                      key={rowKey}
                      className="hover:bg-gray-50/70 dark:hover:bg-[#1A1A1A] transition-colors group"
                    >
                      {/* 1. Recipient / ID */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-[#242424] text-gray-800 dark:text-gray-200 font-bold text-[11px] flex items-center justify-center shrink-0 border border-gray-200/80 dark:border-gray-700">
                            {getInitials(displayName)}
                          </div>
                          <div>
                            <span className="font-semibold text-[#161616] dark:text-white block text-xs">
                              {displayName}
                            </span>
                            <span className="font-mono text-[11px] text-gray-400 dark:text-gray-400 block mt-0.5">
                              {r.billRecipientId
                                ? `ID: ${r.billRecipientId}`
                                : "—"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* 2. Email / UID */}
                      <td className="py-3.5 px-4">
                        {r.emailAddress ? (
                          <span className="text-xs text-gray-700 dark:text-gray-300 font-medium block">
                            {r.emailAddress}
                          </span>
                        ) : (
                          <span className="text-gray-400 dark:text-gray-400">
                            —
                          </span>
                        )}
                        {r.enterpriseIdentificationNumber && (
                          <span className="text-[10px] font-mono text-gray-400 block mt-0.5">
                            {r.enterpriseIdentificationNumber}
                          </span>
                        )}
                      </td>

                      {/* 3. Type */}
                      <td className="py-3.5 px-4">
                        {r.type ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-medium bg-gray-100 dark:bg-[#202020] text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-[#2E2E2E]">
                            {r.type.toUpperCase() === "COMPANY" ? (
                              <Building2
                                size={12}
                                className="text-gray-500 dark:text-gray-400 shrink-0"
                              />
                            ) : (
                              <User
                                size={12}
                                className="text-gray-500 dark:text-gray-400 shrink-0"
                              />
                            )}
                            <span>{r.type}</span>
                          </div>
                        ) : (
                          <span className="text-gray-400 dark:text-gray-400">
                            —
                          </span>
                        )}
                      </td>

                      {/* 4. eBill Delivery */}
                      <td className="py-3.5 px-4">
                        {r.ebillSubmissionStatus ? (
                          isAllowedDelivery ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 shadow-2xs whitespace-nowrap">
                              <Check size={12} className="stroke-[2.5]" />
                              <span>
                                {isDeliveryActiveLiteral
                                  ? t("active")
                                  : t("ebill_dd_delivery_allowed")}
                              </span>
                            </span>
                          ) : isRequestedDelivery ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/25 shadow-2xs whitespace-nowrap">
                              <Clock size={11} className="stroke-[2.2]" />
                              <span>{t("ebill_dd_status_requested")}</span>
                            </span>
                          ) : isDeliveryNotAllowed(r) ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold bg-rose-500/10 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/25 shadow-2xs whitespace-nowrap">
                              <X size={12} className="stroke-[2.5]" />
                              <span>{t("ebill_dd_not_registered")}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold bg-gray-100 dark:bg-[#202020] text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 whitespace-nowrap">
                              <span>{r.ebillSubmissionStatus}</span>
                            </span>
                          )
                        ) : (
                          <span className="text-gray-400 dark:text-gray-400">
                            —
                          </span>
                        )}
                      </td>

                      {/* 5. Direct Debit Status */}
                      <td className="py-3.5 px-4">
                        {isAuthorized ||
                        isRequested ||
                        isEligible ||
                        isInactive ||
                        isNotRegistered ? (
                          <div>
                            {isAuthorized && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 shadow-2xs whitespace-nowrap">
                                <span>{t("ebill_dd_mandate_active")}</span>
                              </span>
                            )}

                            {isRequested && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/25 shadow-2xs whitespace-nowrap">
                                <Clock size={11} className="stroke-[2.2]" />
                                <span>{t("ebill_dd_status_requested")}</span>
                              </span>
                            )}

                            {isEligible && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold bg-sky-500/10 dark:bg-sky-500/15 text-sky-700 dark:text-sky-400 border border-sky-500/25 shadow-2xs whitespace-nowrap">
                                <span>{t("ebill_dd_eligible")}</span>
                              </span>
                            )}

                            {isInactive && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold bg-gray-100 dark:bg-[#202020] text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 whitespace-nowrap">
                                <span>{t("ebill_dd_status_inactive")}</span>
                              </span>
                            )}

                            {isNotRegistered && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold bg-gray-100 dark:bg-[#202020] text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700 whitespace-nowrap">
                                <span>{t("ebill_dd_unavailable")}</span>
                              </span>
                            )}
                          </div>
                        ) : r.status ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold bg-gray-100 dark:bg-[#202020] text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 whitespace-nowrap">
                            <span>{r.status}</span>
                          </span>
                        ) : (
                          <span className="text-gray-400 dark:text-gray-400">
                            —
                          </span>
                        )}
                      </td>

                      {/* 6. Actions: View Details / Request Direct Debit / Invite */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {isEligible && (
                            <button
                              type="button"
                              onClick={() => handleRequestForRecipient(r)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-brand-dark hover:bg-brand-dark/90 active:scale-95 rounded-[5px] transition-all cursor-pointer shadow-2xs whitespace-nowrap"
                            >
                              <Plus size={12} className="stroke-[2.5]" />
                              <span>{t("ebill_dd_add_button")}</span>
                            </button>
                          )}

                          {/* {isNotRegistered && (
                            // <button
                            //   type="button"
                            //   onClick={() =>
                            //     handleOpenInviteModal(r, searchQuery)
                            //   }
                            //   className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-white bg-brand-dark hover:bg-brand-hover-green active:scale-95 rounded-[5px] transition-all cursor-pointer shadow-2xs whitespace-nowrap"
                            // >
                            //   <Send size={12} className="stroke-[2.2]" />
                            //   <span>{t("ebill_dd_invite_button")}</span>
                            // </button>
                          )} */}

                          {!isEligible && !isInactive && !isNotRegistered && (
                            <button
                              type="button"
                              onClick={() => setDetailRecipient(r)}
                              className="px-3 py-1.5 text-xs font-semibold text-gray-800 dark:text-gray-200 bg-white dark:bg-[#1E1E1E] hover:bg-gray-50 dark:hover:bg-[#262626] border border-gray-300 dark:border-[#333] rounded-[6px] transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                            >
                              {t("ebill_dd_view_details")}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {displayTotal > 0 && (
          <div className="px-6 py-3 border-t border-gray-200 dark:border-[#262626] flex items-center justify-between gap-2 bg-gray-50/50 dark:bg-[#181818] select-none">
            <div className="text-[10px] font-bold text-gray-400 tracking-widest uppercase">
              {t("showing") || "Showing"}{" "}
              {displayTotal > 0 ? (currentPage - 1) * limit + 1 : 0}-
              {Math.min(currentPage * limit, displayTotal)} {t("of") || "of"}{" "}
              {displayTotal} {t("entries") || "entries"}
            </div>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              limit={limit}
              onLimitChange={(newLimit) => {
                setLimit(newLimit);
                setCurrentPage(1);
              }}
            />
          </div>
        )}
      </div>

      {/* ================= MODAL: VIEW DETAILS ================= */}
      {detailRecipient &&
        (() => {
          const isCompany = isCompanyRecipient(detailRecipient);
          const displayName = getDisplayName(detailRecipient);
          const isAuthorized = isMandateAuthorized(detailRecipient);
          const isRequested = isMandateRequested(detailRecipient);
          const isAllowedDelivery = isDeliveryAllowed(detailRecipient);
          const isRequestedDelivery = isDeliveryRequested(detailRecipient);
          const isNotRegisteredDelivery =
            isDeliveryNotAllowed(detailRecipient);

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
              <div className="bg-white dark:bg-[#141414] border border-gray-200 dark:border-[#262626] rounded-[10px] w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                {/* Modal Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-[#222]">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-[#222] text-gray-800 dark:text-gray-200 font-bold text-sm flex items-center justify-center border border-gray-200 dark:border-gray-700">
                      {getInitials(displayName)}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#161616] dark:text-white">
                        {displayName}
                      </h3>
                      <p className="text-xs font-mono text-gray-400 dark:text-gray-400 mt-0.5">
                        {detailRecipient.billRecipientId}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDetailRecipient(null)}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#202020] transition-colors cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Modal Content */}
                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-[6px] bg-gray-50 dark:bg-[#1A1A1A] border border-gray-100 dark:border-[#262626]">
                      <span className="text-[11px] font-medium text-gray-400 block mb-1">
                        {t("ebill_dd_recipient_type")}
                      </span>
                      <span className="text-xs font-semibold text-[#161616] dark:text-white">
                        {isCompany
                          ? t("ebill_dd_type_company")
                          : t("ebill_dd_individual_person")}
                      </span>
                    </div>

                    <div className="p-3 rounded-[6px] bg-gray-50 dark:bg-[#1A1A1A] border border-gray-100 dark:border-[#262626]">
                      <span className="text-[11px] font-medium text-gray-400 block mb-1">
                        {t("ebill_dd_delivery_status")}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          isAllowedDelivery
                            ? "text-emerald-600 dark:text-emerald-400"
                            : isRequestedDelivery
                              ? "text-amber-600 dark:text-amber-400"
                              : isNotRegisteredDelivery
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-gray-500 dark:text-gray-400"
                        }`}
                      >
                        {isAllowedDelivery ? (
                          <>
                            <Check size={13} className="stroke-[2.5]" />
                            {normalizeDeliveryStatus(
                              detailRecipient.ebillSubmissionStatus,
                            ) === "ACTIVE"
                              ? t("active")
                              : t("ebill_dd_active_six_clearing")}
                          </>
                        ) : isRequestedDelivery ? (
                          <span>{t("ebill_dd_status_requested")}</span>
                        ) : isNotRegisteredDelivery ? (
                          <span>{t("ebill_dd_not_registered")}</span>
                        ) : (
                          <span>
                            {detailRecipient.ebillSubmissionStatus || "—"}
                          </span>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-[6px] bg-gray-50 dark:bg-[#1A1A1A] border border-gray-100 dark:border-[#262626] space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-500 dark:text-gray-400 font-medium">
                        {t("ebill_dd_modal_label_email")}
                      </span>
                      <span className="font-semibold text-[#161616] dark:text-white">
                        {detailRecipient.emailAddress}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-500 dark:text-gray-400 font-medium">
                        {t("ebill_dd_col_status")}
                      </span>
                      <span className="font-semibold">
                        {isAuthorized && (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {t("ebill_dd_mandate_active")}
                          </span>
                        )}
                        {isRequested && (
                          <span className="text-amber-600 dark:text-amber-400">
                            {t("ebill_dd_mandate_request_pending")}
                          </span>
                        )}
                        {!isAuthorized && !isRequested && (
                          <span className="text-gray-500 dark:text-gray-400">
                            {t("ebill_dd_status_no_mandate_active")}
                          </span>
                        )}
                      </span>
                    </div>

                    {detailRecipient.enterpriseIdentificationNumber && (
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500 dark:text-gray-400 font-medium">
                          UID
                        </span>
                        <span className="font-mono text-gray-700 dark:text-gray-300 font-medium">
                          {detailRecipient.enterpriseIdentificationNumber}
                        </span>
                      </div>
                    )}

                    {detailRecipient.postalCode && (
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500 dark:text-gray-400 font-medium">
                          Postal Code
                        </span>
                        <span className="font-mono text-gray-700 dark:text-gray-300 font-medium">
                          {detailRecipient.postalCode}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-500 dark:text-gray-400 font-medium">
                        {t("ebill_dd_mandate_reference")}
                      </span>
                      <span className="font-mono text-gray-700 dark:text-gray-300 font-medium">
                        {detailRecipient.mandateRef || "MND-CH-UNASSIGNED"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-500 dark:text-gray-400 font-medium">
                        {t("ebill_dd_currency_authorization")}
                      </span>
                      <span className="font-semibold text-[#161616] dark:text-white">
                        {getAuthorizationSummary(detailRecipient) ||
                          detailRecipient.authorization ||
                          "CHF"}{" "}
                        (Swiss Clearing)
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-500 dark:text-gray-400 font-medium">
                        {t("ebill_dd_maximum_limit")}
                      </span>
                      <span className="font-semibold text-[#161616] dark:text-white">
                        {detailRecipient.maxAmount ||
                          t("ebill_dd_max_amount_default")}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-500 dark:text-gray-400 font-medium">
                        {t("ebill_dd_last_updated")}
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {detailRecipient.lastUpdated || "—"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Modal Actions */}
                <div className="flex items-center justify-end gap-3 p-4 px-6 border-t border-gray-100 dark:border-[#222] bg-gray-50/50 dark:bg-[#161616]">
                  {!isAuthorized && (
                    <button
                      type="button"
                      onClick={() => {
                        const r = detailRecipient;
                        setDetailRecipient(null);
                        handleRequestForRecipient(r);
                      }}
                      className="px-4 py-2 text-xs font-semibold text-white bg-brand-dark hover:bg-brand-dark/90 rounded-[6px] transition-colors cursor-pointer"
                    >
                      {t("ebill_dd_add_button")}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setDetailRecipient(null)}
                    className="px-4 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 bg-white dark:bg-[#202020] border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-[#282828] rounded-[6px] transition-colors cursor-pointer"
                  >
                    {t("ebill_dd_close")}
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {/* ================= MODAL: INVITE TO EBILL ================= */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#141414] border border-gray-200 dark:border-[#262626] rounded-[10px] w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-[#222]">
              <div>
                <h3 className="text-base font-bold text-[#161616] dark:text-white">
                  {t("ebill_dd_invite_title")}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {t("ebill_dd_invite_desc")}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCloseInviteModal}
                className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#202020] transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSendInvite} className="p-6 space-y-4">
              {/* Radio: Individual or Company */}
              <div className="flex items-center gap-6 py-1">
                <label
                  onClick={() => setInviteType("Individual")}
                  className="flex items-center gap-2 cursor-pointer select-none"
                >
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${inviteType === "Individual"
                      ? "border-brand-dark dark:border-[#8E9362]"
                      : "border-gray-400 dark:border-gray-600"
                      }`}
                  >
                    {inviteType === "Individual" && (
                      <div className="w-2 h-2 rounded-full bg-brand-dark dark:bg-[#8E9362]" />
                    )}
                  </div>
                  <span className="text-xs font-semibold text-[#161616] dark:text-gray-200">
                    {t("ebill_dd_individual_person")}
                  </span>
                </label>

                <label
                  onClick={() => setInviteType("Company")}
                  className="flex items-center gap-2 cursor-pointer select-none"
                >
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${inviteType === "Company"
                      ? "border-brand-dark dark:border-[#8E9362]"
                      : "border-gray-400 dark:border-gray-600"
                      }`}
                  >
                    {inviteType === "Company" && (
                      <div className="w-2 h-2 rounded-full bg-brand-dark dark:bg-[#8E9362]" />
                    )}
                  </div>
                  <span className="text-xs font-semibold text-[#161616] dark:text-gray-200">
                    {t("ebill_dd_type_company")}
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  {t("ebill_dd_invite_name")} *
                </label>
                <input
                  type="text"
                  required
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder={
                    inviteType === "Company"
                      ? "e.g. Novartis AG"
                      : "e.g. Anna Keller"
                  }
                  className=""
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  {t("ebill_dd_invite_email")} *
                </label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="anna.keller@quicknet.ch"
                  className=""
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  {t("ebill_dd_invite_note")}
                </label>
                <textarea
                  rows={2}
                  value={inviteNote}
                  onChange={(e) => setInviteNote(e.target.value)}
                  placeholder={t("ebill_dd_invite_note_placeholder")}
                  className="w-full p-2.5 text-xs bg-white dark:bg-[#1A1A1A] border border-gray-300 dark:border-[#333] rounded-[6px] focus:outline-none focus:border-brand-dark dark:focus:border-[#8E9362] text-[#161616] dark:text-white resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-[#222]">
                <button
                  type="button"
                  onClick={handleCloseInviteModal}
                  className="px-4 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 bg-white dark:bg-[#202020] border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-[#282828] rounded-[6px] cursor-pointer"
                >
                  {t("ebill_dd_cancel")}
                </button>

                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-brand-dark hover:bg-brand-dark/90 active:scale-[0.98] rounded-[6px] transition-all shadow-xs cursor-pointer"
                >
                  <Send size={13} />
                  <span>{t("ebill_dd_send_invite")}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: REQUEST DIRECT DEBIT ================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#141414] border border-gray-200 dark:border-[#262626] rounded-[10px] w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-[#222]">
              <div>
                <h3 className="text-base font-bold text-[#161616] dark:text-white">
                  {t("ebill_dd_add_button")}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {t("ebill_dd_modal_desc")}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCloseModal}
                className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#202020] transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              <form onSubmit={handleSaveRecipient} className="space-y-4">
                {/* Radio buttons: Company vs Individual */}
                <div className="flex items-center gap-8 py-1">
                  <label
                    onClick={() => setRecipientType("Company")}
                    className="flex items-center gap-2.5 cursor-pointer select-none group"
                  >
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${recipientType === "Company"
                        ? "border-brand-dark dark:border-[#8E9362]"
                        : "border-gray-400 dark:border-gray-600"
                        }`}
                    >
                      {recipientType === "Company" && (
                        <div className="w-2 h-2 rounded-full bg-brand-dark dark:bg-[#8E9362]" />
                      )}
                    </div>
                    <span className="text-xs font-semibold text-[#161616] dark:text-gray-200">
                      {t("ebill_dd_type_company")}
                    </span>
                  </label>

                  <label
                    onClick={() => setRecipientType("Individual")}
                    className="flex items-center gap-2.5 cursor-pointer select-none group"
                  >
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${recipientType === "Individual"
                        ? "border-brand-dark dark:border-[#8E9362]"
                        : "border-gray-400 dark:border-gray-600"
                        }`}
                    >
                      {recipientType === "Individual" && (
                        <div className="w-2 h-2 rounded-full bg-brand-dark dark:bg-[#8E9362]" />
                      )}
                    </div>
                    <span className="text-xs font-semibold text-[#161616] dark:text-gray-200">
                      {t("ebill_dd_individual_person")}
                    </span>
                  </label>
                </div>

                {/* Form Inputs */}
                <div className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                      {t("ebill_dd_modal_label_recipient")} *
                    </label>
                    <Input
                      required={!isRecipientPrefilled}
                      value={name}
                      readOnly={isRecipientPrefilled}
                      disabled={isRecipientPrefilled}
                      onChange={(e) =>
                        handleFieldChange("name", e.target.value)
                      }
                      onBlur={() => handleBlur("name")}
                      placeholder={
                        recipientType === "Company"
                          ? "e.g. iomarket AG"
                          : "e.g. John Adams"
                      }
                      className={
                        isRecipientPrefilled ? PREFILLED_DISABLED_INPUT_CLASS : ""
                      }
                      error={touched.name ? formErrors?.name : undefined}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                      {t("ebill_dd_recipient_id_label")}
                    </label>
                    <Input
                      value={ebillId}
                      readOnly={isRecipientPrefilled}
                      disabled={isRecipientPrefilled}
                      onChange={(e) =>
                        handleFieldChange("ebillId", e.target.value)
                      }
                      onBlur={() => handleBlur("ebillId")}
                      placeholder={
                        recipientType === "Company"
                          ? "e.g. CHE-109.842.128"
                          : "e.g. 41101000000142981"
                      }
                      className={`w-full h-10 px-3 text-xs font-mono bg-white dark:bg-[#1A1A1A] border border-gray-300 dark:border-[#333] rounded-[6px] focus:outline-none focus:border-brand-dark dark:focus:border-[#8E9362] text-[#161616] dark:text-white ${
                        isRecipientPrefilled ? PREFILLED_DISABLED_INPUT_CLASS : ""
                      }`}
                      error={touched.ebillId ? formErrors?.ebillId : undefined}
                      type="number"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                      {t("ebill_dd_modal_label_email")} *
                    </label>
                    <Input
                      type="text"
                      required={!isRecipientPrefilled}
                      value={email}
                      readOnly={isRecipientPrefilled}
                      disabled={isRecipientPrefilled}
                      onChange={(e) =>
                        handleFieldChange("email", e.target.value)
                      }
                      onBlur={() => handleBlur("email")}
                      placeholder="support@io-market.com"
                      className={
                        isRecipientPrefilled ? PREFILLED_DISABLED_INPUT_CLASS : ""
                      }
                      error={touched.email ? formErrors?.email : undefined}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                      {t("ebill_dd_modal_label_currency")}
                    </label>
                    <Input
                      value="CHF"
                      readOnly
                      disabled
                      className="w-full h-10 px-3 text-xs bg-gray-100 dark:bg-[#1C1C1C] text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-[#2A2A2A] rounded-[6px] cursor-not-allowed select-none font-medium"
                    />
                  </div>
                </div>

                {formError && (
                  <div className="flex items-center gap-1.5 p-2.5 rounded bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 text-xs font-medium">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Modal Form Actions */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-[#222]">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="px-5 py-2 text-xs font-semibold text-[#161616] dark:text-gray-200 bg-white dark:bg-[#202020] border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-[#282828] rounded-[6px] transition-all cursor-pointer"
                  >
                    {t("ebill_dd_cancel")}
                  </button>

                  <button
                    type="submit"
                    className="px-6 py-2 text-xs font-semibold text-white bg-brand-dark hover:bg-brand-dark/90 active:scale-[0.98] rounded-[6px] transition-all shadow-md cursor-pointer"
                  >
                    {t("ebill_dd_modal_btn_request")}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
