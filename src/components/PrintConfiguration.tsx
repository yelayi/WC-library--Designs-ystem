import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";
import { fetchPartners } from "../services/endpoints/settings";
import {
  fetchPrintConfig,
  updatePrintConfig,
  createPrintConfig,
} from "../services/printApi";
import {
  TranslationKeys,
  useTranslation,
} from "../language/LanguageContext";
import { get, set, cloneDeep, merge, isEqual } from "lodash";
import FieldRenderer from "./FormFileRender";
import {
  ValidationRule,
  rules,
  validateField,
} from "../utils/validation";
import { Card, Button } from "./UI";
import { toast } from "./ToastContext";
import { FileText, Printer, Settings } from "./Icons";
import { useThemeStore } from "../theme/useTheme";
import { useAuth } from "../contexts/AuthContext";
import useUnsavedChanges from "../hooks/useUnsavedChanges";
import UnsavedChangesModal from "./UnsavedChangesModal";

export interface PrintConfigurationProps {
  mdm_entity_id?: string;
  mdm_service_id?: number;
  view?: "selection" | "form";
  setView?: (v: "selection" | "form") => void;
  onCancel?: () => void;
  onFinish?: () => void;
  isAdmin: boolean;
  adminTemplateData: any;
  selectedCompnay?: { template: string; company_name: string };
  initialApiData?: any;
  onDirtyChange?: (isDirty: boolean) => void;
}
export type TemplateField = {
  key: string;
  is_optional: boolean;
  readonly?: boolean;
  show_when?: { field: string; value: any };
  json_path: string;
  templateOptions: {
    label: string;
    input: "text" | "number" | "checkbox" | "select" | "radio" | "switch";
    validation?: any;
    info?: string;
    append?: string;
  };
};

export type SectionConfig = {
  sectionKey: string;
  is_optional: boolean;
  ui_title: string;
  fields: TemplateField[];
};

const parseTemplateToArray = (
  template: Record<string, any>,
  isDmh?: boolean,
): SectionConfig[] => {
  return Object.entries(template).map(([sectionKey, sectionData]) => {
    const { ui_data, ...backendMappings } = sectionData;

    const fields: TemplateField[] = ui_data?.fields?.flatMap(
      (fieldGroup: Record<string, any>) =>
        Object.entries(fieldGroup)
          .map(([fieldKey, fieldConfig]: [string, any]) => {
            const backend = backendMappings[fieldKey];

            if (!backend || backend.type === "loop") return null;

            const json_path =
              backend.type === "json"
                ? backend.path.replaceAll(/->/g, ".")
                : fieldKey;

            let show_when = fieldConfig.show_when ?? null;
            if (!show_when && backend.required_if) {
              const reqFieldPath = (
                backend.required_if.field ||
                backend.required_if.path ||
                ""
              ).replaceAll(/->/g, ".");
              show_when = {
                field: reqFieldPath,
                value: backend.required_if.value,
              };
            }

            console.log(
              "fieldConfig.templateOptions",
              fieldConfig.templateOptions,
            );

            const isEnvelopeItemNumber =
              fieldKey.toLowerCase() === "envelopeitemnumber";
            const readonly =
              isDmh && isEnvelopeItemNumber
                ? true
                : (fieldConfig.readonly ?? false);

            return {
              key: fieldKey,
              is_optional: fieldConfig.is_optional,
              readonly,
              show_when,
              json_path,
              templateOptions: {
                ...(fieldConfig.templateOptions || {}),
                info: fieldConfig.templateOptions?.info || fieldConfig.info,
              },
            };
          })
          .filter(Boolean) as TemplateField[],
    );

    return {
      sectionKey,
      is_optional: ui_data?.is_optional,
      ui_title: ui_data?.ui_title,
      fields: fields || [],
    };
  });
};

const buildInitialFormData = (
  sections: SectionConfig[],
): Record<string, any> => {
  const initial: Record<string, any> = {};

  for (const section of sections) {
    for (const field of section?.fields || []) {
      const defaultValue =
        field?.templateOptions?.input === "checkbox" ? false : "";
      set(initial, field?.json_path, defaultValue);
    }
  }

  return initial;
};

const checkFieldVisible = (
  field: TemplateField,
  allSections: SectionConfig[],
  data: any,
): boolean => {
  if (!field.show_when) return true;
  let siblingField: TemplateField | undefined;
  for (const section of allSections) {
    siblingField = section.fields.find(
      (f) =>
        f.key === field.show_when!.field ||
        f.json_path === field.show_when!.field,
    );
    if (siblingField) break;
  }

  const pathToCheck = siblingField
    ? siblingField.json_path
    : field.show_when.field;
  const currentValue = get(data, pathToCheck);

  if (currentValue === undefined && !siblingField) return false;

  return (
    String(currentValue).toLowerCase() ===
      String(field.show_when.value).toLowerCase() ||
    currentValue === field.show_when.value
  );
};

const FormSection: React.FC<{
  section: SectionConfig;
  allSections: SectionConfig[];
  data: any;
  errors: Record<string, string>;
  touched: Record<string, boolean>;
  onChange: (path: string, value: any) => void;
  onBlur: (path: string) => void;
  disabled?: boolean;
  isDmh?: boolean;
}> = ({
  section,
  allSections,
  data,
  errors,
  touched,
  onChange,
  onBlur,
  disabled,
  isDmh,
}) => {
  const { t } = useTranslation();

  if (
    section.ui_title === "job_info" ||
    section.ui_title === "document_details"
  )
    return null;

  const visibleFields = section.fields.filter((field) =>
    checkFieldVisible(field, allSections, data),
  );

  const rows: TemplateField[][] = [];
  for (let i = 0; i < visibleFields.length; i += 3) {
    rows.push(visibleFields.slice(i, i + 3));
  }

  console.log("rows", rows);

  return (
    <div className="my-5">
      <h3 className="text-lg font-bold text-brand-dark dark:text-white border-b border-gray-200 dark:border-brand-secondary-dark pb-2">
        {t(section.ui_title as TranslationKeys)}
      </h3>
      <div className="my-3">
        {rows.map((rowFields, index) => (
          <div key={index} className="grid grid-cols-3 gap-6 mb-3">
            {rowFields.map((field) => {
              const isFieldReadonly =
                field.readonly ||
                (isDmh && field.key?.toLowerCase() === "envelopeitemnumber");
              const config =
                isFieldReadonly !== field.readonly
                  ? { ...field, readonly: isFieldReadonly }
                  : field;
              return (
                <FieldRenderer
                  key={field.key}
                  fieldKey={field.key}
                  config={config}
                  value={get(
                    data,
                    field.json_path,
                    field.templateOptions.input === "checkbox" ? false : "",
                  )}
                  error={
                    touched[field.json_path]
                      ? errors[field.json_path]
                      : undefined
                  }
                  onChange={onChange}
                  onBlur={onBlur}
                  disabled={disabled}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
export const PrintConfiguration: React.FC<PrintConfigurationProps> = ({
  mdm_entity_id,
  mdm_service_id,
  view: propView,
  setView: propSetView,
  onCancel,
  onFinish,
  isAdmin,
  adminTemplateData,
  selectedCompnay,
  initialApiData,
  onDirtyChange,
}) => {
  const { themeConfig } = useThemeStore();
  const [internalView, setInternalView] = useState<"selection" | "form">(
    "selection",
  );
  const view = propView ?? internalView;
  const { t } = useTranslation();
  const setView = propSetView || setInternalView;
  const [printConfigId, setPrintConfigId] = useState<string | number | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [sections, setSections] = useState<SectionConfig[]>([]);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>(
    {},
  );
  const [printTemplate, setPrintTemplate] = useState<string | null>(
    themeConfig?.partner_name || null,
  );
  const hasFetchedApi = useRef(false);
  const initialDataRef = useRef<Record<string, any> | null>(null);
  const { can, loginType } = useAuth();

  const isDirty = useMemo(() => {
    if (!initialDataRef.current || loading) return false;
    return !isEqual(formData, initialDataRef.current);
  }, [formData, loading]);

  useEffect(() => {
    if (onDirtyChange) {
      onDirtyChange(isDirty);
    }
  }, [isDirty, onDirtyChange]);

  const { showModal, requestLeave, handleCancel, handleConfirm } =
    useUnsavedChanges(isDirty);

  const activePartner =
    (isAdmin
      ? selectedCompnay?.template ||
        initialApiData?.settings?.company?.printer_code ||
        printTemplate
      : printTemplate || themeConfig?.partner_name) || "";
  const isDmh = activePartner.toLowerCase() === "dmh";

  useEffect(() => {
    if (
      isAdmin &&
      selectedCompnay?.template &&
      selectedCompnay.template !== printTemplate
    ) {
      setPrintTemplate(selectedCompnay.template);
    }
  }, [isAdmin, selectedCompnay?.template, printTemplate]);

  const requiredPermission =
    printConfigId !== null
      ? loginType === "admin"
        ? "admin.companies.outbound.print.edit"
        : "octosuite.settings.outbound.print.edit"
      : loginType === "admin"
        ? "admin.companies.outbound.print.create"
        : "octosuite.settings.outbound.print.create";

  const isEditPrintDisabled = !can(requiredPermission);
  const isInputDisabled = loading || isEditPrintDisabled;

  useEffect(() => {
    if (isAdmin) {
      if (adminTemplateData) {
        if (hasFetchedApi.current) {
          setFormData({});
          setErrors({});
          setTouchedFields({});
        }
        const parsedSections = parseTemplateToArray(adminTemplateData, isDmh);
        setSections(parsedSections);
      } else {
        setIsLoading(false);
      }
      return;
    }
  }, [isAdmin, adminTemplateData, isDmh]);

  const handleFinish = async () => {
    // 1. touch all visible, non-readonly fields
    const allTouched = sections.reduce(
      (acc, section) => {
        if (
          section.ui_title === "job_info" ||
          section.ui_title === "document_details"
        )
          return acc;
        section.fields.forEach((field) => {
          if (
            field.readonly ||
            (isDmh && field.key?.toLowerCase() === "envelopeitemnumber")
          )
            return;
          if (!checkFieldVisible(field, sections, formData)) return;
          acc[field.json_path] = true;
        });
        return acc;
      },
      {} as Record<string, boolean>,
    );

    setTouchedFields(allTouched);

    // 2. validate all
    const allErrors = validateAllFields();

    // console.log("allErrors",allErrors);

    // 3. block if errors exist
    if (Object.keys(allErrors).length > 0) {
      console.log("Validation failed!", allErrors);
      // toast.error(t('please_fix_validation_errors') || 'Please fix the validation errors before submitting', { position: 'bottom' });
      setErrors(allErrors);
      return; // ← stop here, don't call API
    }

    // 4. no errors → submit
    setLoading(true);

    const removeEmptyFields = (obj: any): any => {
      if (Array.isArray(obj)) {
        return obj
          .map(removeEmptyFields)
          .filter((v: any) => v !== null && v !== undefined && v !== "");
      } else if (obj !== null && typeof obj === "object") {
        const newObj: any = {};
        Object.keys(obj).forEach((key) => {
          const val = removeEmptyFields(obj[key]);
          if (val !== null && val !== undefined && val !== "") {
            if (
              typeof val === "object" &&
              !Array.isArray(val) &&
              Object.keys(val).length === 0
            ) {
              return;
            }
            newObj[key] = val;
          }
        });
        return newObj;
      }
      return obj;
    };

    let cleanedFormData = cloneDeep(formData);

    for (const section of sections) {
      for (const field of section.fields) {
        if (!checkFieldVisible(field, sections, cleanedFormData)) {
          set(cleanedFormData, field.json_path, null);
        }
      }
    }

    const documentID = cleanedFormData.DocumentID;
    const envelopeID = cleanedFormData.envelope?.envelopeID;

    cleanedFormData.documentDetails = {
      documentID,
      envelopeID,
    };

    delete cleanedFormData.DocumentID;
    if (cleanedFormData.envelope) {
      delete cleanedFormData.envelope.envelopeID;
    }

    cleanedFormData = removeEmptyFields(cleanedFormData);

    const payload = {
      mdm_service_id,
      mdm_entity_id,
      settings: {
        ...cleanedFormData,
        company: {
          company_name: isAdmin
            ? selectedCompnay?.company_name
            : themeConfig?.companyName, // chnage to login company name (in admin selected company  )
          template: "TEMPLATE", // defaul
          printer_code: isAdmin
            ? selectedCompnay?.template
            : themeConfig?.partner_name, // partner code
          year_period: new Date().getFullYear().toString(), //current year
        },
        jobInfo: {
          jobID: "",
          netcomID: mdm_entity_id,
          companyName: isAdmin
            ? selectedCompnay?.company_name
            : themeConfig?.companyName, // chnage to login company name (in admin selected company  )
          fileName: "",
          numberOfPages: "",
          duplexTruePages: "",
        },
      },
      is_active: true,
    };

    try {
      if (printConfigId) {
        const editPerm =
          loginType === "admin"
            ? "admin.companies.outbound.print.edit"
            : "octosuite.settings.outbound.print.edit";
        if (!can(editPerm)) {
          toast.error(
            t("permission_denied") ||
              "You do not have permission to edit print settings.",
            { position: "bottom" },
          );
          setLoading(false);
          return;
        }
        await updatePrintConfig(String(printConfigId), payload);
        toast.success(
          t("configuration_updated_successfully") ||
            "Configuration updated successfully",
          { position: "bottom" },
        );
        initialDataRef.current = cloneDeep(formData);
        if (onFinish) onFinish();
      } else {
        const createPerm =
          loginType === "admin"
            ? "admin.companies.outbound.print.create"
            : "octosuite.settings.outbound.print.create";
        if (!can(createPerm)) {
          toast.error(
            t("permission_denied") ||
              "You do not have permission to create print settings.",
            { position: "bottom" },
          );
          setLoading(false);
          return;
        }
        await createPrintConfig(payload);
        toast.success(
          t("configuration_added_successfully") ||
            "Configuration added successfully",
          { position: "bottom" },
        );
        initialDataRef.current = cloneDeep(formData);
        if (onFinish) onFinish();
      }
    } catch (error: any) {
      const errorMessage =
        error?.response?.data?.detail?.message ||
        error.message ||
        t("failed_to_save_print_configuration") ||
        "Failed to save print configuration";
      console.error("Failed to save Print settings:", error);
      toast.error(errorMessage, { position: "bottom" });
    } finally {
      setLoading(false);
    }
  };

  // ── Fetch initial data from API
  useEffect(() => {
    const fetchInitialData = async () => {
      if (!mdm_entity_id || !mdm_service_id) {
        setLoading(false);
        setIsLoading(false);
        return;
      }
      setLoading(true);
      setIsLoading(true);

      // 1. seed all fields with defaults first
      const defaults = buildInitialFormData(sections);

      if (isAdmin && hasFetchedApi.current) {
        setFormData(defaults);
        initialDataRef.current = cloneDeep(defaults);
        setLoading(false);
        setIsLoading(false);
        return;
      }

      try {
        let responseData: any = null;

        if (isAdmin && initialApiData !== undefined) {
          responseData = initialApiData ? [initialApiData] : [];
        } else {
          const response = await fetchPrintConfig(
            mdm_entity_id,
            String(mdm_service_id),
          );
          responseData = response?.data?.data;

          console.log("response", response.data);

          setPrintTemplate(
            response?.data?.data?.[0]?.settings?.company?.printer_code,
          );
        }
        if (responseData && responseData.length > 0) {
          const configItem = responseData[0];
          setPrintConfigId(configItem.id);

          const fetchedSettings = cloneDeep(configItem.settings);

          if (fetchedSettings.documentDetails) {
            if (fetchedSettings.documentDetails.documentID) {
              fetchedSettings.DocumentID =
                fetchedSettings.documentDetails.documentID;
            }
            if (fetchedSettings.documentDetails.envelopeID) {
              if (!fetchedSettings.envelope) fetchedSettings.envelope = {};
              fetchedSettings.envelope.envelopeID =
                fetchedSettings.documentDetails.envelopeID;
            }
            delete fetchedSettings.documentDetails;
          }

          // 2. merge API data on top of defaults
          const merged = merge({}, defaults, fetchedSettings);
          setFormData(merged);
          initialDataRef.current = cloneDeep(merged);
        } else {
          setFormData(defaults);
          initialDataRef.current = cloneDeep(defaults);
        }
        hasFetchedApi.current = true;
      } catch (error: any) {
        console.error("Failed to fetch print config", error);
        setFormData(defaults);
        initialDataRef.current = cloneDeep(defaults);
      } finally {
        setLoading(false);
        setIsLoading(false);
      }
    };

    if (sections.length > 0) {
      // ← wait until sections are parsed
      fetchInitialData();
    }
  }, [mdm_entity_id, mdm_service_id, sections, initialApiData, isAdmin]);

  useEffect(() => {
    const fetchPrintTemplate = async () => {
      try {
        setLoading(true);
        if (!printTemplate) return;
        const response = await fetchPartners({
          partnerName: printTemplate,
          limit: 1,
          page: 1,
        });
        const fetchedTemplate = response?.data?.data?.[0]?.base_settings;

        // log

        if (fetchedTemplate) {
          const rootKey = "PRINT-XML-TEMPLATE";
          console.log("rootKey", rootKey);

          const formTemplate = fetchedTemplate[rootKey]["TEMPLATE"] || {};
          const parsedSections = parseTemplateToArray(formTemplate, isDmh);
          setSections(parsedSections);
        } else {
          setIsLoading(false);
        }
      } catch (error) {
        console.error("Error fetching print template:", error);
        setIsLoading(false);
      } finally {
        setLoading(false);
        setIsLoading(false);
      }
    };
    if (!isAdmin) {
      fetchPrintTemplate();
    }
  }, [printTemplate, isAdmin,isDmh]);

  console.log("sections", sections);

  const getValidationRulesForPath = useCallback(
    (path: string): ValidationRule[] => {
      const fieldRules: ValidationRule[] = [];

      for (const section of sections) {
        const field = section.fields.find((f) => f.json_path === path);
        if (field) {
          const v = field.templateOptions.validation;
          if (v?.required) fieldRules.push(rules.required());
          if (v?.input_regex)
            fieldRules.push(
              rules.pattern(new RegExp(v.input_regex), "invalid_format"),
            );
          if (field.templateOptions.input === "number")
            fieldRules.push(rules.numeric());
          break;
        }
      }

      return fieldRules;
    },
    [sections],
  );

  const validateAllFields = useCallback((): Record<string, string> => {
    const allErrors: Record<string, string> = {};

    for (const section of sections) {
      if (
        section.ui_title === "job_info" ||
        section.ui_title === "document_details"
      )
        continue;
      for (const field of section.fields) {
        if (
          field.readonly ||
          (isDmh && field.key?.toLowerCase() === "envelopeitemnumber")
        )
          continue;

        if (!checkFieldVisible(field, sections, formData)) continue;

        const value = get(formData, field.json_path, "");
        const fieldRules = getValidationRulesForPath(field.json_path);
        const error = validateField(value, fieldRules, t as any);
        if (error) allErrors[field.json_path] = error;
      }
    }

    return allErrors;
  }, [sections, formData, getValidationRulesForPath, t,isDmh]);

  const runFieldValidation = useCallback(
    (path: string, data: any) => {
      const fieldRules = getValidationRulesForPath(path);
      if (fieldRules.length === 0) return;

      const value = get(data, path, "");
      const fieldError = validateField(value, fieldRules, t as any);

      setErrors((prev) => {
        const next = { ...prev };
        if (fieldError) next[path] = fieldError;
        else delete next[path];
        return next;
      });
    },
    [getValidationRulesForPath, t],
  );

  const handleChange = useCallback(
    (path: string, value: any) => {
      const updatedFormData = set(cloneDeep(formData), path, value);
      setFormData(updatedFormData);
      setTouchedFields((prev) => ({ ...prev, [path]: true }));
      runFieldValidation(path, updatedFormData);
    },
    [formData, runFieldValidation],
  );

  const handleBlur = useCallback(
    (path: string) => {
      setTouchedFields((prev) => ({ ...prev, [path]: true }));
      runFieldValidation(path, formData);
    },
    [formData, runFieldValidation],
  );

  console.log("printTemplate", printTemplate);

  console.log("adminTemplateData", adminTemplateData);

  useEffect(() => {
    if (isDmh) {
      // Find the envelope section and its fields to get the correct json_paths
      const envelopeSection = sections?.find(
        (section) => section.sectionKey?.toLowerCase() === "envelope",
      );
      const itemNumberField = envelopeSection?.fields?.find(
        (item: any) => item.key?.toLowerCase() === "envelopeitemnumber",
      );

      const typePath =
        envelopeSection?.fields?.find(
          (item: any) => item.key?.toLowerCase() === "envelopetype",
        )?.json_path || "envelope.envelopeType";
      const windowPath =
        envelopeSection?.fields?.find(
          (item: any) => item.key?.toLowerCase() === "envelopewindow",
        )?.json_path || "envelope.envelopeWindow";
      const itemNumberPath =
        itemNumberField?.json_path || "envelope.envelopeItemNumber";

      const envType = get(formData, typePath);
      const envWindow = get(formData, windowPath);
      const windowInitial =
        typeof envWindow === "string"
          ? envWindow.charAt(0)
          : envWindow?.at?.(0) || "";

      let newValue = "";

      console.log("DEBUG PrintConfig:", {
        typePath,
        windowPath,
        itemNumberPath,
        envType,
        envWindow,
        formData,
      });

      if (envType && envWindow) {
        const adminAppend =
          adminTemplateData?.Envelope?.ui_data?.fields?.[0]?.EnvelopeItemNumber
            ?.templateOptions?.append ||
          adminTemplateData?.envelope?.ui_data?.fields?.[0]?.EnvelopeItemNumber
            ?.templateOptions?.append ||
          adminTemplateData?.envelope?.ui_data?.fields?.[0]?.envelopeItemNumber
            ?.templateOptions?.append;
        const envItemCode =
          (isAdmin ? adminAppend : null) ||
          itemNumberField?.templateOptions?.append ||
          "";
        newValue = `${envType}-${windowInitial}${envItemCode}`;
      }

      // console.log("newValue", newValue);

      const currentItemNumber = get(formData, itemNumberPath);
      if (currentItemNumber !== newValue) {
        setFormData((prev: any) => {
          const prevItemNumber = get(prev, itemNumberPath);
          if (prevItemNumber === newValue) {
            return prev;
          }
          const updated = cloneDeep(prev);
          set(updated, itemNumberPath, newValue);
          return updated;
        });
      }
    }
  }, [isDmh, isAdmin, formData, adminTemplateData, sections]);

  const renderForm = () => {
    if (sections.length === 0) {
      return (
        <div className="p-8 text-red-500">
          Error: Template not found or is empty.
        </div>
      );
    }

    return (
      <div className="p-8 space-y-12 animate-in fade-in duration-500">
        {sections.map((section) => (
          <FormSection
            key={section.sectionKey}
            section={section}
            allSections={sections}
            data={formData}
            errors={errors}
            touched={touchedFields}
            onChange={handleChange}
            onBlur={handleBlur}
            disabled={isInputDisabled}
            isDmh={isDmh}
          />
        ))}
      </div>
    );
  };

  if (view === "selection") {
    return (
      <div className={` ${isLoading ? "skeleton-active" : ""}`}>
        <div className="space-y-8 animate-in fade-in duration-500">
          <div className="space-y-6">
            <h4 className="w-fit text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-4">
              {t("available_document_layouts")}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <div
                onClick={() => setView("form")}
                className="aspect-[1.1/1] bg-white dark:bg-brand-text border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col items-center justify-center gap-6 cursor-pointer hover:border-brand-dark transition-all group"
              >
                <div className="flex flex-col items-center gap-3">
                  <div className="w-16 h-16 bg-gray-100 dark:bg-brand-border-dark flex items-center justify-center mb-1 group-hover:bg-brand-dark group-hover:text-white transition-colors duration-200">
                    <FileText
                      size={32}
                      className="text-gray-600 group-hover:text-white transition-colors"
                    />
                  </div>
                  <span className="text-sm font-bold text-brand-dark dark:text-white uppercase tracking-widest">
                    {t("invoice")}
                  </span>
                </div>
                <button
                  type="button"
                  className="flex items-center gap-2 px-4 py-1.5 bg-brand-dark text-white text-[9px] font-bold uppercase tracking-widest cursor-pointer"
                >
                  <Settings size={12} strokeWidth={3} /> {t("configure_output")}
                </button>
              </div>

              <div className="aspect-[1.1/1] bg-brand-light dark:bg-brand-text border border-dashed border-gray-300 dark:border-gray-700 flex flex-col items-center justify-center gap-3 opacity-50 cursor-not-allowed">
                <div className="w-16 h-16 bg-white dark:bg-brand-border-dark shadow-sm border border-gray-200 dark:border-gray-700 flex items-center justify-center">
                  <Printer
                    size={32}
                    className="text-gray-400"
                    strokeWidth={1.5}
                  />
                </div>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                  {t("add_template")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={` ${isLoading ? "skeleton-active" : ""}`}>
      <Card className="p-0 border-gray-200 dark:border-brand-secondary-dark shadow-none">
        {loading && (
          <div className="text-xs text-brand-dark font-bold uppercase animate-pulse p-4 border-b border-gray-200 dark:border-brand-secondary-dark">
            {t("loading_data")}
          </div>
        )}

        <div className="p-6 bg-brand-light dark:bg-brand-border-dark border-b border-gray-200 dark:border-brand-secondary-dark">
          <h2 className="text-lg font-bold text-brand-dark dark:text-white">
            {t("print_configuration")}
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {t("configure_print_output_settings")}
          </p>
        </div>

        <div className="min-h-[600px] bg-white dark:bg-brand-text">
          {renderForm()}
        </div>

        <div className="p-8 border-t border-gray-200 dark:border-brand-secondary-dark flex justify-end gap-0 bg-brand-light dark:bg-brand-border-dark">
          <Button
            variant="ghost"
            disabled={loading}
            onClick={() => {
              requestLeave(() => {
                if (onCancel) onCancel();
                else setView("selection");
              });
            }}
            className="w-40 border border-gray-300 dark:border-gray-600 bg-white dark:bg-brand-text px-10 hover:bg-gray-50 dark:hover:bg-brand-hover-dark mr-4"
          >
            {t("cancel")}
          </Button>
          {!isEditPrintDisabled && (
            <Button
              onClick={handleFinish}
              disabled={isInputDisabled}
              className="w-44 px-16"
            >
              {loading
                ? t("saving")
                : printConfigId
                  ? t("update") || "Update"
                  : t("save_changes")}
            </Button>
          )}
        </div>
      </Card>

      {/* Unsaved changes confirmation modal */}
      <UnsavedChangesModal
        open={showModal}
        onCancel={handleCancel}
        onConfirm={handleConfirm}
      />
    </div>
  );
};
export default PrintConfiguration;
