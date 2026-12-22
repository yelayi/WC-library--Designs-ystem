import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useTranslation } from "../language/LanguageContext";
import {
  getEdiConnections,
  createEdiConnection,
} from "../services/ediApi";
import {
  Card,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Input,
  Button,
} from "./UI";
import { EmptyTableState } from "./EmptyTableState";
import {
  Search,
  Plus,
  ArrowUpRight,
  RefreshCw,
  ChevronDown,
  ArrowDownLeft,
  SlidersHorizontal,
} from "./Icons"; // Removed unused import 'validateSchema' and 'validateSchemaField'
import { validateSchema, validateSchemaField } from "../utils/validation";
import { ediValidationSchema } from "../utils/validationSchemas";

export interface EdiConnection {
  id: string;
  name: string;
  email: string;
  direction: string;
  type: string;
}

export interface EdiConfigurationProps {
  t?: (key: string) => string;
  language?: string;
  apiUrl?: string; // Add apiUrl prop to route components individually to backend endpoints
  connections?: EdiConnection[];
  onCancel?: () => void;
  onFinish?: () => void;
  onConnect?: (data: {
    direction: string;
    docType: string;
    contact: string;
    gateway: string;
  }) => void;
  view?: "LIST" | "FORM";
  onViewChange?: (view: "LIST" | "FORM") => void;
}

type EdiFormData = {
  contact: string;
  gateway: string;
};

type EdiField = keyof EdiFormData;

export const EdiConfiguration: React.FC<EdiConfigurationProps> = ({
  apiUrl,
  onCancel,
  // onFinish,
  onConnect,
  view: providedView,
  onViewChange,
}) => {
  const { t } = useTranslation();

  const [connections, setConnections] = useState<EdiConnection[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [internalView, setInternalView] = useState<"LIST" | "FORM">("LIST");
  const view = providedView || internalView;
  const setView = (v: "LIST" | "FORM") => {
    setInternalView(v);
    onViewChange?.(v);
  };
  const [activeTab, setActiveTab] = useState("ALL");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [globalSearch, setGlobalSearch] = useState("");

  const [direction, setDirection] = useState<"SEND" | "RECEIVE">("SEND");
  const [docType, setDocType] = useState<
    "INVOICE" | "ORDER" | "DELIVERY NOTES"
  >("INVOICE");
  const [contact, setContact] = useState("");
  const [gateway, setGateway] = useState("");
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<EdiField, string>>
  >({});
  const [touchedFields, setTouchedFields] = useState<
    Partial<Record<EdiField, boolean>>
  >({});

  const tabs = ["ALL", "INVOICE", "ORDER", "DELIVERY NOTES"];

  // FETCH DATA ON MOUNT
  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const { data, error } = await getEdiConnections(apiUrl);
    if (data) setConnections(data);
    if (error) setError(error);
    setIsLoading(false);
  }, [apiUrl]);

  useEffect(() => {
    loadData();
  }, [apiUrl, loadData]); // Re-fetch occasionally depending on needs

  const goBack = () => {
    if (view === "FORM") {
      setView("LIST");
    } else {
      if (onCancel) onCancel();
    }
  };

  // const handleFinish = () => {
  //   if (onFinish) onFinish();
  // };

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const getFormValues = (): EdiFormData => ({ contact, gateway });

  const handleFieldChange = (field: EdiField, value: string) => {
    if (field === "contact") setContact(value);
    if (field === "gateway") setGateway(value);

    const updatedValues = { ...getFormValues(), [field]: value };
    setTouchedFields((prev) => ({ ...prev, [field]: true }));
    const fieldError = validateSchemaField(
      updatedValues,
      field,
      ediValidationSchema,
      t as any,
    );
    setFieldErrors((prev) => {
      const nextErrors = { ...prev };
      if (fieldError) nextErrors[field] = fieldError;
      else delete nextErrors[field];
      return nextErrors;
    });
  };

  const handleFieldBlur = (field: EdiField) => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }));
    const fieldError = validateSchemaField(
      getFormValues(),
      field,
      ediValidationSchema,
      t as any,
    );
    setFieldErrors((prev) => {
      const nextErrors = { ...prev };
      if (fieldError) nextErrors[field] = fieldError;
      else delete nextErrors[field];
      return nextErrors;
    });
  };

  const filteredData = useMemo(() => {
    return connections.filter((item) => {
      if (activeTab !== "ALL" && item.type !== activeTab) return false;

      if (globalSearch) {
        const searchLower = globalSearch.toLowerCase();
        const matchesGlobal =
          item.name.toLowerCase().includes(searchLower) ||
          item.email.toLowerCase().includes(searchLower) ||
          item.id.toLowerCase().includes(searchLower);
        if (!matchesGlobal) return false;
      }

      return Object.entries(filters).every(([key, value]) => {
        if (!value) return true;
        const itemValue = String(
          item[key as keyof typeof item] || "",
        ).toLowerCase();
        return itemValue.includes(String(value).toLowerCase());
      });
    });
  }, [activeTab, filters, globalSearch, connections]);

  const renderListView = () => (
    <div className={`space-y-6 animate-in fade-in duration-500`}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button
          onClick={() => setView("FORM")}
          className="flex items-center gap-3 bg-brand-dark text-white px-6 h-10 text-[11px]"
        >
          <Plus size={16} strokeWidth={4} /> {t("new_connection")}
        </Button>
      </div>

      <Card className="shadow-sm border-gray-200 dark:border-brand-secondary-dark overflow-hidden border-t-4 border-t-brand-medium">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-brand-secondary-dark bg-white dark:bg-brand-text flex items-center justify-between">
          <div className="flex items-center gap-1 bg-brand-lightest dark:bg-brand-border-dark p-1 rounded-md">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`h-8 px-4 text-[10px] font-bold uppercase tracking-widest transition-all rounded-sm ${
                  activeTab === tab
                    ? "bg-white dark:bg-brand-text text-brand-dark dark:text-white shadow-sm"
                    : "text-gray-500 hover:text-brand-dark dark:hover:text-white"
                }`}
              >
                {t(tab.toLowerCase().replace(" ", "_") as any)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative group">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand-medium transition-colors"
              />
              <input
                type="text"
                placeholder={t("search_connections")}
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                className="h-9 pl-9 pr-4 bg-brand-lightest dark:bg-brand-border-dark border border-transparent focus:border-brand-medium focus:bg-white dark:focus:bg-brand-darkest rounded-sm text-xs w-64 outline-none transition-all"
              />
            </div>
            <button className="h-9 w-9 flex items-center justify-center bg-brand-lightest dark:bg-brand-border-dark hover:bg-brand-medium hover:text-white text-gray-500 dark:text-gray-400 rounded-sm transition-colors">
              <SlidersHorizontal size={14} />
            </button>
            <button
              onClick={loadData}
              className="h-9 w-9 flex items-center justify-center bg-brand-lightest dark:bg-brand-border-dark hover:text-brand-dark dark:hover:text-white text-gray-500 dark:text-gray-400 rounded-sm transition-colors"
            >
              <RefreshCw
                size={14}
                strokeWidth={2.5}
                className={isLoading ? "animate-spin" : ""}
              />
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-50 text-red-600 text-xs border-b border-red-200">
            {error}
          </div>
        )}

        <Table>
          <Thead>
            <Tr isHeader>
              <Th className="w-32">
                <div className="flex flex-col gap-1.5 pb-1">
                  <span className="text-[10px] font-bold uppercase text-gray-500">
                    {t("id")}
                  </span>
                  <input
                    className="w-full bg-white dark:bg-brand-darkest border border-gray-200 dark:border-gray-700 rounded-sm h-7 text-[10px] px-2 focus:outline-none focus:border-brand-medium transition-colors"
                    placeholder={t("filter") + "..."}
                    onChange={(e) => handleFilterChange("id", e.target.value)}
                  />
                </div>
              </Th>
              <Th>
                <div className="flex flex-col gap-1.5 pb-1">
                  <span className="text-[10px] font-bold uppercase text-gray-500">
                    {t("partner_name")}
                  </span>
                  <input
                    className="w-full bg-white dark:bg-brand-darkest border border-gray-200 dark:border-gray-700 rounded-sm h-7 text-[10px] px-2 focus:outline-none focus:border-brand-medium transition-colors"
                    placeholder={t("filter") + "..."}
                    onChange={(e) => handleFilterChange("name", e.target.value)}
                  />
                </div>
              </Th>
              <Th>
                <div className="flex flex-col gap-1.5 pb-1">
                  <span className="text-[10px] font-bold uppercase text-gray-500">
                    {t("email_gateway")}
                  </span>
                  <input
                    className="w-full bg-white dark:bg-brand-darkest border border-gray-200 dark:border-gray-700 rounded-sm h-7 text-[10px] px-2 focus:outline-none focus:border-brand-medium transition-colors"
                    placeholder={t("filter") + "..."}
                    onChange={(e) =>
                      handleFilterChange("email", e.target.value)
                    }
                  />
                </div>
              </Th>
              <Th>
                <div className="flex flex-col gap-1.5 pb-1">
                  <span className="text-[10px] font-bold uppercase text-gray-500">
                    {t("direction")}
                  </span>
                  <select
                    className="w-full bg-white dark:bg-brand-darkest border border-gray-200 dark:border-gray-700 rounded-sm h-7 text-[10px] px-1 focus:outline-none focus:border-brand-medium transition-colors cursor-pointer text-gray-600 dark:text-gray-300"
                    onChange={(e) =>
                      handleFilterChange("direction", e.target.value)
                    }
                  >
                    <option value="">{t("all")}</option>
                    <option value="SEND">{t("send")}</option>
                    <option value="RECEIVE">{t("receive")}</option>
                  </select>
                </div>
              </Th>
              <Th className="text-right">
                <div className="flex flex-col gap-1.5 pb-1 items-end">
                  <span className="text-[10px] font-bold uppercase text-gray-500">
                    {t("document_type")}
                  </span>
                  <select
                    className="w-40 bg-white dark:bg-brand-darkest border border-gray-200 dark:border-gray-700 rounded-sm h-7 text-[10px] px-1 focus:outline-none focus:border-brand-medium transition-colors cursor-pointer text-gray-600 dark:text-gray-300"
                    onChange={(e) => handleFilterChange("type", e.target.value)}
                  >
                    <option value="">{t("all")}</option>
                    <option value="INVOICE">{t("invoice")}</option>
                    <option value="ORDER">{t("order")}</option>
                    <option value="DISPATCHNOTIFICATION">
                      {t("dispatch")}
                    </option>
                  </select>
                </div>
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {isLoading ? (
              <Tr>
                <Td
                  colSpan={5}
                  className="text-center py-12 text-xs text-brand-medium font-bold uppercase tracking-widest animate-pulse"
                >
                  {t("loading_connections") || "Loading Connections..."}
                </Td>
              </Tr>
            ) : filteredData.length > 0 ? (
              filteredData.map((conn) => (
                <Tr key={conn.id}>
                  <Td className="text-gray-500 dark:text-gray-400 font-mono">
                    {conn.id}
                  </Td>
                  <Td className="text-brand-text dark:text-white">
                    {conn.name}
                  </Td>
                  <Td className="text-gray-500 dark:text-gray-400">
                    {conn.email}
                  </Td>
                  <Td>
                    <div className="flex items-center gap-2">
                      <div
                        className={`p-1 rounded-sm ${conn.direction === "SEND" ? "bg-brand-medium text-white" : "bg-brand-bright text-white"}`}
                      >
                        {conn.direction === "SEND" ? (
                          <ArrowUpRight size={10} strokeWidth={3} />
                        ) : (
                          <ArrowDownLeft size={10} strokeWidth={3} />
                        )}
                      </div>
                      <span className="text-[10px] font-medium uppercase tracking-widest text-brand-text dark:text-white">
                        {conn.direction}
                      </span>
                    </div>
                  </Td>
                  <Td className="text-right">
                    <span className="inline-block text-[9px] font-medium uppercase tracking-widest text-brand-dark bg-gray-100 dark:bg-white/10 px-2 py-1 rounded-sm">
                      {conn.type}
                    </span>
                  </Td>
                </Tr>
              ))
            ) : (
              <Tr className="hover:bg-transparent dark:hover:bg-transparent">
                <Td colSpan={5} className="bg-white dark:bg-brand-card-dark">
                  <EmptyTableState title={t("no_edi_connections")} />
                </Td>
              </Tr>
            )}
          </Tbody>
        </Table>
      </Card>
    </div>
  );

  const renderFormView = () => (
    <div className={`space-y-6 animate-in fade-in zoom-in-95 duration-500`}>
      <Card className="max-w-4xl mx-auto p-12 bg-white dark:bg-brand-text border border-gray-200 dark:border-brand-secondary-dark shadow-md mt-8">
        <div className="space-y-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <label className="text-sm font-bold text-brand-dark dark:text-gray-300">
              {t("direction_prompt") ||
                "Do you want to send or receive documents?"}
            </label>
            <div className="flex bg-brand-light dark:bg-brand-border-dark border-b border-gray-300 dark:border-gray-600 w-fit">
              <button
                onClick={() => setDirection("SEND")}
                className={`flex items-center gap-3 px-8 h-12 text-[11px] font-bold uppercase tracking-wider transition-all ${
                  direction === "SEND"
                    ? "bg-brand-dark text-white"
                    : "text-gray-500 hover:bg-gray-200 dark:hover:bg-border-gray"
                }`}
              >
                <ArrowUpRight size={14} /> SEND
              </button>
              <button
                onClick={() => setDirection("RECEIVE")}
                className={`flex items-center gap-3 px-8 h-12 text-[11px] font-bold uppercase tracking-wider transition-all ${
                  direction === "RECEIVE"
                    ? "bg-brand-dark text-white"
                    : "text-gray-500 hover:bg-gray-200 dark:hover:bg-border-gray"
                }`}
              >
                <ArrowDownLeft size={14} /> RECEIVE
              </button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <label className="text-sm font-bold text-brand-dark dark:text-gray-300">
              {t("doc_type_prompt") || "Select the document type"}
            </label>
            <div className="flex flex-wrap gap-2">
              {["INVOICE", "ORDER", "DELIVERY NOTES"].map((type) => (
                <button
                  key={type}
                  onClick={() => setDocType(type as any)}
                  className={`px-6 py-2 border text-[10px] font-bold uppercase tracking-widest transition-all ${
                    docType === type
                      ? "bg-brand-medium text-white border-brand-medium"
                      : "bg-transparent text-gray-500 border-gray-300 dark:border-gray-600 hover:border-brand-medium"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <label className="text-sm font-bold text-brand-dark dark:text-gray-300">
              {t("select_contact") || "Select contact"}
            </label>
            <div className="relative w-full max-w-lg">
              <select
                value={contact}
                onChange={(e) => handleFieldChange("contact", e.target.value)}
                onBlur={() => handleFieldBlur("contact")}
                className={`w-full bg-brand-light dark:bg-brand-border-dark border-b-2 h-12 px-4 text-sm font-medium text-brand-dark dark:text-white focus:outline-none focus:border-brand-medium appearance-none cursor-pointer rounded-none ${fieldErrors.contact && touchedFields.contact ? "border-red-500" : "border-gray-300 dark:border-gray-600"}`}
              >
                <option value="">
                  {t("select_partner") || "Select Registered Partner"}
                </option>
                {connections.map((conn) => (
                  <option key={conn.id} value={conn.id}>
                    {conn.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={16}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
              />
              {fieldErrors.contact && touchedFields.contact && (
                <p className="text-[10px] text-red-500 mt-1">
                  {fieldErrors.contact}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <label className="text-sm font-bold text-brand-dark dark:text-gray-300">
              {t("gateway_address") || "Email Gateway Address"}
            </label>
            <div className="w-full max-w-lg">
              <Input
                placeholder="e.g., gateway@partner.com"
                value={gateway}
                onChange={(e) => handleFieldChange("gateway", e.target.value)}
                onBlur={() => handleFieldBlur("gateway")}
                className={
                  fieldErrors.gateway && touchedFields.gateway
                    ? "!border-red-500"
                    : ""
                }
                disabled={isLoading}
              />
              {fieldErrors.gateway && touchedFields.gateway && (
                <p className="text-[10px] text-red-500 mt-1">
                  {fieldErrors.gateway}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-8 border-t border-gray-200 dark:border-brand-secondary-dark gap-4">
            {error && (
              <span className="text-xs text-red-500 self-center">{error}</span>
            )}
            <Button
              variant="ghost"
              onClick={goBack}
              disabled={isLoading}
              className="min-w-40 border border-gray-300 dark:border-gray-600 bg-white dark:bg-brand-text px-6 hover:bg-gray-50 dark:hover:bg-brand-hover-dark"
            >
              {t("cancel") || "Cancel"}
            </Button>
            <Button
              onClick={async () => {
                const formValues = getFormValues();
                const nextErrors = validateSchema(
                  formValues,
                  ediValidationSchema,
                  t as any,
                );
                setTouchedFields({ contact: true, gateway: true });
                setFieldErrors(nextErrors);
                if (Object.keys(nextErrors).length > 0) {
                  return;
                }

                setIsLoading(true);
                setError(null);
                const { data: newConn, error } = await createEdiConnection(
                  { direction, docType, contact, gateway },
                  apiUrl,
                );
                setIsLoading(false);
                if (error) {
                  setError(error);
                } else if (newConn) {
                  setConnections((prev) => [...prev, newConn]);
                  if (onConnect)
                    onConnect({ direction, docType, contact, gateway });
                  else setView("LIST");
                }
              }}
              className="px-10"
              disabled={isLoading}
            >
              {isLoading
                ? t("saving")
                : t("establish_connection") || "Establish Connection"}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );

  return <>{view === "LIST" ? renderListView() : renderFormView()}</>;
};

export default EdiConfiguration;
