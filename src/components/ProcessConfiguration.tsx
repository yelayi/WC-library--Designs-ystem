import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  TranslationKeys,
  useTranslation,
} from "../language/LanguageContext";
import { Button, Card, CustomSelect, InfoTooltip, Radio } from "./UI";
import {  Plus, Trash2, FilePlus, Download } from "lucide-react";
import { validateField, validateSchema } from "../utils/validation";
import { processFormatValidationSchema } from "../utils/validationSchemas";
import {
  getDocumentTypes,
  getDocumentFormats,
  createProcessConfig,
  getProcessConfigs,
  updateProcessConfig,
  getEncodings,
} from "../services/processConfig";
import { useToast } from "./ToastContext";
import { useAuth } from "../contexts/AuthContext";
// import { fetchPdfFile } from "../../../services/endpoints/file-service";
// import { getEnvValue } from "../../../services/api";
import { isEqual } from "lodash";
import { useUnsavedChanges } from "../hooks/useUnsavedChanges";
import { UnsavedChangesModal } from "./UnsavedChangesModal";

export type FormatConfig = {
  id: string;
  format: number | null;
  encoding: number | null;
  pdfHandling: string;
};

export interface ProcessConfigurationProps {
  t?: (key: string) => string;
  language?: string;
  entityId?: string;
  onCancel?: () => void;
  onFinish?: () => void;
  onDirtyChange?: (isDirty: boolean) => void;
}

const directionList = [
  { labelKey: "send", value: "inbound" },
  { labelKey: "receive", value: "outbound" },
];

const pdfHandlingOptions = [
  {
    labelKey: "customer_pdf_normal",
    value: "pdf_normal",
    descriptionKey: "customer_pdf_separate_attachment_desc",
  },
  {
    labelKey: "customer_pdf_embedded",
    value: "pdf_embeded",
    descriptionKey: "customer_pdf_embedded_desc",
  },
];

const SAMPLE_FILES: Record<string, { url: string; fileName: string }> = {
  cxml: {
    url: new URL("../assets/INVOICE_CXML.xml", import.meta.url).href,
    fileName: "INVOICE_CXML.xml",
  },
  sap: {
    url: new URL("../assets/INVOICE_SAP02.xml", import.meta.url).href,
    fileName: "INVOICE_SAP02.xml",
  },
  zugferd: {
    url: new URL("../assets/INVOICE_ZUGFERD1.0.PDF", import.meta.url).href,
    fileName: "INVOICE_ZUGFERD1.0.PDF",
  },
};

export const ProcessConfiguration: React.FC<ProcessConfigurationProps> = ({
  entityId = "",
  onCancel,
  onFinish,
  onDirtyChange,
}) => {
  const { t } = useTranslation();
  const toast = useToast();
  const { can, loginType } = useAuth();
  const [direction, setDirection] = useState<string>("inbound");
  const [documentType, setDocumentType] = useState("");
  const [documentTypes, setDocumentTypes] = useState<
    { id: number; code: string }[]
  >([]);
  const [documentFormats, setDocumentFormats] = useState<
    { id: number; code: string }[]
  >([]);
  const [encodings, setEncodings] = useState<{ id: number; code: string }[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [configId, setConfigId] = useState<string>("");
  const [formats, setFormats] = useState<FormatConfig[]>([
    { id: "1", format: null, encoding: null, pdfHandling: "" },
  ]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>(
    {},
  );
  const [isSaving, setIsSaving] = useState(false);
  // const [isDownloading, setIsDownloading] = useState(false);
  const formatsEndRef = useRef<HTMLDivElement>(null);
  const initialStateRef = useRef<{
    direction: string;
    documentType: string;
    formats: {
      format: number | null;
      encoding: number | null;
      pdfHandling: string;
    }[];
  } | null>(null);

  const requiredPermission = configId
    ? loginType === "admin"
      ? "admin.companies.processconfig.edit"
      : "octosuite.settings.processconfig.edit"
    : loginType === "admin"
      ? "admin.companies.processconfig.create"
      : "octosuite.settings.processconfig.create";

  const isEditDisabled = !can(requiredPermission);
  const isInputDisabled = isLoading || isEditDisabled;

  function getEnabledKey(obj: any) {
    return Object.keys(obj).find((key: string) => obj[key]?.enabled === true);
  }

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        setIsLoading(true);
        const [typesRes, formatsRes, encodingsRes] = await Promise.all([
          getDocumentTypes(),
          getDocumentFormats(),
          getEncodings(),
        ]);

        const types: { id: number; code: string }[] = typesRes.data?.data ?? [];
        const fmts: { id: number; code: string }[] =
          formatsRes.data?.data ?? [];
        const encodings: { id: number; code: string }[] =
          encodingsRes.data?.data ?? [];
        setDocumentTypes(types);
        setDocumentFormats(fmts);
        setEncodings(encodings);
        // console.log("types",typesRes);
        // console.log("formats",formatsRes);
        if (types.length > 0) {
          setDocumentType(types[0].code);
        }

        let initialDir = "inbound";
        let initialDocType = types.length > 0 ? types[0].code : "";
        let initialFmts: FormatConfig[] = [
          { id: "1", format: null, encoding: null, pdfHandling: "" },
        ];

        try {
          const configurationsRes = await getProcessConfigs(entityId as string);
          console.log("configurationsRes", configurationsRes);

          if (configurationsRes.data && configurationsRes.status === 200) {
            const configurations = configurationsRes.data.data[0];
            if (configurations) {
              const extraConfig = configurations.extra_config;
              console.log("configurations", extraConfig);
              initialDir = configurations.direction;
              setDirection(configurations.direction);
              const type = types.find(
                (t: any) => t.id === configurations.mdm_document_type_id,
              ) || { code: "" };
              if (type.code) {
                initialDocType = type.code as string;
                setDocumentType(type.code as string);
              }
              const format1 = extraConfig?.map((item: any, index: number) => {
                return {
                  id: String(index + 1),
                  format: item.mdm_document_format_id,
                  encoding: item.mdm_encoding_id,
                  pdfHandling: getEnabledKey(item.pdf_handling),
                };
              });

              console.log("updated Format", format1);
              if (format1 && format1.length > 0) {
                initialFmts = format1;
                setFormats(format1);
              }
              setConfigId(configurations.id);
            }
          }
        } catch (configError) {
          console.error("Failed to fetch process configurations:", configError);
        }

        initialStateRef.current = {
          direction: initialDir,
          documentType: initialDocType,
          formats: initialFmts.map((f) => ({
            format: f.format,
            encoding: f.encoding,
            pdfHandling: f.pdfHandling,
          })),
        };
      } catch (error) {
        console.error("Failed to fetch document types and formats:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchConfig();
  }, [entityId]);

  const isDirty = useMemo(() => {
    if (!initialStateRef.current || isLoading) return false;
    const currentSnapshot = {
      direction,
      documentType,
      formats: formats.map((f) => ({
        format: f.format,
        encoding: f.encoding,
        pdfHandling: f.pdfHandling,
      })),
    };
    return !isEqual(currentSnapshot, initialStateRef.current);
  }, [direction, documentType, formats, isLoading]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const { showModal, requestLeave, handleCancel, handleConfirm } =
    useUnsavedChanges(isDirty);

  const handleCancelClick = () => {
    requestLeave(() => {
      if (onCancel) onCancel();
    });
  };

  console.log(documentFormats);

  const addFormat = () => {
    setFormats([
      ...formats,
      {
        id: crypto.randomUUID(),
        format: null,
        encoding: null,
        pdfHandling: "",
      },
    ]);
    setTimeout(() => {
      formatsEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const removeFormat = (id: string) => {
    setFormats(formats.filter((f) => f.id !== id));
    setErrors((prev) => {
      const nextErrors = { ...prev };
      delete nextErrors[`format_${id}`];
      delete nextErrors[`encoding_${id}`];
      delete nextErrors[`pdfHandling_${id}`];
      return nextErrors;
    });
    setTouchedFields((prev) => {
      const nextTouched = { ...prev };
      delete nextTouched[`format_${id}`];
      delete nextTouched[`encoding_${id}`];
      delete nextTouched[`pdfHandling_${id}`];
      return nextTouched;
    });
  };

  const updateFormat = (
    id: string,
    field: keyof FormatConfig,
    value: string | number,
  ) => {
    setFormats((prev) =>
      prev.map((f) => {
        if (f.id !== id) return f;
        const updated = { ...f, [field]: value };
        // Auto-select 'pdf_embeded' when a ZUGFeRD format is chosen
        if (field === "format") {
          const selectedCode =
            documentFormats.find((df) => df.id === value)?.code ?? "";
          if (selectedCode.toLowerCase().includes("zugferd")) {
            updated.pdfHandling = "pdf_embeded";
          }
        }
        return updated;
      }),
    );
    const fieldKey = `${field}_${id}`;
    const fieldError = validateField(
      value,
      processFormatValidationSchema[field] || [],
      t as any,
    );
    setTouchedFields((prev) => ({ ...prev, [fieldKey]: true }));
    setErrors((prev) => {
      const nextErrors = { ...prev };
      if (fieldError) nextErrors[fieldKey] = fieldError;
      else delete nextErrors[fieldKey];
      return nextErrors;
    });
  };

  const renderLabel = (text: string, tooltipText?: TranslationKeys) => (
    <div className="flex items-center gap-1 mb-2">
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {text} <span className="text-red-500">*</span>
      </label>
      {tooltipText && (
        <InfoTooltip text={t(tooltipText as any) || tooltipText} />
      )}
    </div>
  );

  const handleSave = async () => {
    if (configId) {
      const editPerm =
        loginType === "admin"
          ? "admin.companies.processconfig.edit"
          : "octosuite.settings.processconfig.edit";
      if (!can(editPerm)) {
        toast.error(
          t("permission_denied") ||
            "You do not have permission to edit Process Configuration.",
        );
        return;
      }
    } else {
      const createPerm =
        loginType === "admin"
          ? "admin.companies.processconfig.create"
          : "octosuite.settings.processconfig.create";
      if (!can(createPerm)) {
        toast.error(
          t("permission_denied") ||
            "You do not have permission to create Process Configuration.",
        );
        return;
      }
    }

    const nextErrors = formats.reduce(
      (acc, format) => {
        const formatErrors = validateSchema(
          format,
          processFormatValidationSchema,
          t as any,
        );
        Object.entries(formatErrors).forEach(
          ([key, value]) => (acc[`${key}_${format.id}`] = value),
        );
        return acc;
      },
      {} as Record<string, string>,
    );

    const nextTouched = formats.reduce(
      (acc, format) => ({
        ...acc,
        [`format_${format.id}`]: true,
        [`encoding_${format.id}`]: true,
        [`pdfHandling_${format.id}`]: true,
      }),
      {} as Record<string, boolean>,
    );

    setErrors(nextErrors);
    setTouchedFields((prev) => ({ ...prev, ...nextTouched }));

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSaving(true);

    const combinations = formats.map((f) => `${f.format}_${f.encoding}`);
    const uniqueCombinations = new Set(combinations);

    if (combinations.length !== uniqueCombinations.size) {
      toast.error(
        t("duplicate_combinations_not_allowed") ||
          "Duplicate format and encoding combinations are not allowed.",
      );
      setIsSaving(false);
      return;
    }

    try {
      const payload = {
        mdm_entity_id: entityId,
        mdm_document_type_id:
          documentTypes.find((t) => t.code === documentType)?.id || 0,
        direction: direction as "inbound" | "outbound",
        is_active: true,
        extra_config: formats.map((f) => {
          const mdm_document_format_id = f.format || 0;
          const encodeId = f.encoding || 0;
          const formatCode =
            documentFormats.find((df) => df.id === f.format)?.code ?? "";
          const isZugferd = formatCode.toLowerCase().includes("zugferd");
          const effectivePdfHandling = isZugferd
            ? "pdf_embeded"
            : f.pdfHandling;
          return {
            mdm_document_format_id,
            mdm_encoding_id: encodeId,
            pdf_handling: {
              system_generated: {
                enabled: effectivePdfHandling === "system_generated",
              },
              pdf_embeded: { enabled: effectivePdfHandling === "pdf_embeded" },
              pdf_normal: { enabled: effectivePdfHandling === "pdf_normal" },
            },
          };
        }),
      };
      if (configId) {
        await updateProcessConfig(configId, payload);
        toast.success(
          t("process_config_updated_successfully") ||
            "Process configuration updated successfully",
        );
      } else {
        await createProcessConfig(payload);
        toast.success(
          t("process_config_created_successfully") ||
            "Process configuration created successfully",
        );
      }

      // Clear form and sync initial state so isDirty properly stays false
      const resetDir = "inbound";
      const resetDocType =
        documentTypes.length > 0 ? documentTypes[0].code : "";
      const resetFormatId =
        documentFormats.length > 0 ? documentFormats[0].id : 1;
      const resetFormats: FormatConfig[] = [
        {
          id: crypto.randomUUID(),
          format: resetFormatId,
          encoding: 1,
          pdfHandling: "pdf_normal",
        },
      ];

      setDirection(resetDir);
      setDocumentType(resetDocType);
      setFormats(resetFormats);
      setErrors({});
      setTouchedFields({});

      initialStateRef.current = {
        direction: resetDir,
        documentType: resetDocType,
        formats: [
          {
            format: resetFormatId,
            encoding: 1,
            pdfHandling: "pdf_normal",
          },
        ],
      };

      if (onFinish) onFinish();
    } catch (error: any) {
      console.error("Failed to create process config:", error);
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "An unknown error occurred",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const triggerBrowserDownload = (url: string, downloadName: string) => {
    const link = document.createElement("a");
    link.href = url;
    link.download = downloadName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadSample = async (formatId: number) => {
    try {
      // setIsDownloading(true);

      const format = documentFormats.find((f) => f.id === formatId);
      const formatCode = format?.code.toLowerCase();

      let sampleKey = "";

      if (formatCode?.includes("cxml")) sampleKey = "cxml";
      else if (formatCode?.includes("sap")) sampleKey = "sap";
      else if (formatCode?.includes("zugferd")) sampleKey = "zugferd";

      const sample = SAMPLE_FILES[sampleKey];

      if (!sample?.url) {
        toast.error(
          t("sample_file_not_found") ||
            "Sample file not available for this format",
        );
        return;
      }

      let blob: Blob;

      if (sample.url.startsWith("data:")) {
        // Decode data URLs locally; do not fetch them.
        const response = await fetchDataUrlAsBlob(sample.url);
        blob = response;
      } else {
        // Regular URLs, such as deployed static assets.
        const response = await fetch(sample.url);

        if (!response.ok) {
          throw new Error(`Download failed: HTTP ${response.status}`);
        }

        blob = await response.blob();
      }

      const blobUrl = URL.createObjectURL(blob);

      triggerBrowserDownload(blobUrl, sample.fileName);

      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch (error) {
      console.error("Failed to download sample file:", error);
      toast.error("Failed to download sample file");
    } finally {
      // setIsDownloading(false);
    }
  };

  const fetchDataUrlAsBlob = async (dataUrl: string): Promise<Blob> => {
    const commaIndex = dataUrl.indexOf(",");

    if (commaIndex === -1) {
      throw new Error("Invalid data URL");
    }

    const metadata = dataUrl.slice(0, commaIndex);
    const payload = dataUrl.slice(commaIndex + 1);
    const mimeType =
      metadata.match(/^data:([^;,]+)/)?.[1] || "application/octet-stream";

    if (/;base64/i.test(metadata)) {
      const binary = atob(payload);
      const bytes = new Uint8Array(binary.length);

      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }

      return new Blob([bytes], { type: mimeType });
    }

    return new Blob([decodeURIComponent(payload)], { type: mimeType });
  };

  // const handleDownloadSample=async (formatId:number)=>{
  //   try{
  //     setIsDownloading(true);
  //     const format=documentFormats.find(f=>f.id===formatId)
  //     const formatExt=format?.code.toLowerCase()=== "zugferd" ?"pdf" : "xml";
  //     const downloadFileName = format ? `${format.code.toLowerCase()}.${formatExt}` : "download";
  //     const formatName=format?.code.toLowerCase()==="cxml" ? 'CXML1.2' :format?.code.toUpperCase()
  //     const res=await fetchPdfFile(getEnvValue('VITE_BUCKET_NAME','octosuite-documents')  ,`sample-files/${documentType.toUpperCase()}_${formatName}.${formatExt}`)
  //     let url=''
  //     let shouldRevoke = false;
  //     if(res.data instanceof Blob){
  //         url=URL.createObjectURL(res.data)
  //         shouldRevoke = true;
  //       }else if(typeof res.data === 'string'){
  //       url=res.data.startsWith('data:')|| res.data.startsWith('http') ? res.data :`data:application/pdf;base64,${res.data}`;
  //     }else if(res.data?.url){
  //       url=res.data?.url
  //     }

  //     if(url){
  //       triggerBrowserDownload(url, downloadFileName);
  //         if (shouldRevoke) {
  //           setTimeout(() => URL.revokeObjectURL(url), 1000);
  //         }
  //     }
  //   }catch(error:any){
  //     console.log(error);
  //     console.error('Failed to download PDF:', error);
  //   }finally{
  //     setIsDownloading(false);
  //   }
  // }

  if (!entityId) {
    return (
      <div className="flex items-center justify-center h-full text-red-500">
        {t("failed_to_get_entity_id")}
      </div>
    );
  }

  return (
    <div className={` ${isLoading ? "skeleton-active" : ""}`}>
      <Card className="p-6">
        <div className={`space-y-6 `}>
          {/* Direction */}
          <div>
            {renderLabel(
              t("direction"),
              "info_do_you_want_to_send_or_receive_documents",
            )}
            <div className="flex items-center gap-6 mt-2">
              {directionList.map((dir) => {
                return (
                  <Radio
                    key={dir.value}
                    label={t(dir.labelKey as any) || dir.labelKey}
                    checked={dir.value === direction}
                    onClick={() => setDirection(dir.value)}
                    disabled={dir.labelKey === "receive" || isInputDisabled}
                  />
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Document-Type */}
            <div className="md:col-span-2">
              {renderLabel(t("document_type"), "info_select_the_document_type")}
              <div className="flex bg-gray-100 dark:bg-brand-text p-1 rounded-lg w-fit">
                {documentTypes.map((type) => {
                  const isSelected = documentType === type.code;

                  const stateClass = isSelected
                    ? "bg-white dark:bg-brand-border-dark text-brand-dark dark:text-white shadow-sm"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200";

                  return (
                    <button
                      key={type.id}
                      onClick={() => setDocumentType(type.code)}
                      disabled={isInputDisabled}
                      className={`px-6 py-2 text-sm font-medium rounded-md hover:transition-all ${stateClass} ${isInputDisabled ? "opacity-50 cursor-not-allowed" : ""}`}
                    >
                      {type.code}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Formats Section */}
          <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-gray-800">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                {t("document_formats")}
              </h3>
              <button
                onClick={addFormat}
                disabled={isInputDisabled}
                className={`flex cursor-pointer items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-brand-dark rounded-md hover:transition-colors ${isInputDisabled ? "opacity-50 cursor-not-allowed" : "hover:bg-brand-dark/90"}`}
              >
                <Plus size={16} />
                {t("add_format")}
              </button>
            </div>

            <div className="space-y-4 tour-process-formats">
              {formats.map((format, index) => (
                <div
                  key={format.id}
                  className="p-5 border border-gray-200 dark:border-brand-border-dark rounded-lg bg-gray-50 dark:bg-brand-card-dark relative"
                >
                  {(() => {
                    const formatError = errors[`format_${format.id}`];
                    const encodingError = errors[`encoding_${format.id}`];
                    const pdfHandlingError = errors[`pdfHandling_${format.id}`];
                    const isFormatTouched =
                      touchedFields[`format_${format.id}`];
                    const isEncodingTouched =
                      touchedFields[`encoding_${format.id}`];
                    const isPdfHandlingTouched =
                      touchedFields[`pdfHandling_${format.id}`];

                    return (
                      <>
                        {formats.length > 1 && (
                          <button
                            onClick={() => removeFormat(format.id)}
                            disabled={isInputDisabled}
                            className={`absolute top-4 right-4 text-gray-400 hover:transition-colors ${isInputDisabled ? "cursor-not-allowed opacity-50" : "hover:text-red-500"}`}
                            title={t("remove_format")}
                          >
                            <Trash2 size={18} />
                          </button>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                          {/* Document-Format */}
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              {renderLabel(
                                `${t("format_label")} ${index + 1}`,
                                "info_format",
                              )}
                              {/* {
                               format.format !== null && (
                              <button
                              type="button"
                              onClick={() => handleDownloadSample(format.format as any)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-[#474D22] dark:text-[#B5BF50] hover:text-[#3A3F1C] dark:hover:text-white bg-[#474D22]/10 dark:bg-[#B5BF50]/15 hover:bg-[#474D22]/20 dark:hover:bg-[#B5BF50]/25 rounded transition-all cursor-pointer"
                              title={`Download sample ${format.format} template`}
                              disabled={isDownloading}
                              >
                          {isDownloading ? <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-[#474D22] dark:border-[#B5BF50]"></div> : <Download size={12} />}
                          <span>{t('download_sample')}</span>
                            </button>
                              )
                            } */}
                            </div>
                            <CustomSelect
                              label=""
                              value={
                                documentFormats.find(
                                  (f) => f.id === format.format,
                                )?.code as string
                              }
                              options={documentFormats.map((f) => f.code)}
                              placeholder={t("select_format")}
                              disabled={isInputDisabled}
                              onSelect={(val) => {
                                updateFormat(
                                  format.id,
                                  "format",
                                  documentFormats.find((f) => f.code === val)
                                    ?.id as number,
                                );
                              }}
                              rightElement={
                                format.format !== null && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDownloadSample(
                                        format.format as any,
                                      );
                                    }}
                                    className="p-1 text-gray-400 hover:text-[#474D22] dark:hover:text-[#B5BF50] hover:bg-gray-100 dark:hover:bg-[#252525] rounded hover:transition-colors cursor-pointer"
                                    title={`${t("download_sample")} ${documentFormats.find((f) => f.id === format.format)?.code as string}`}
                                  >
                                    <Download size={15} />
                                  </button>
                                )
                              }
                            />
                            {formatError && isFormatTouched && (
                              <p className="text-[10px] text-red-500 mt-1">
                                {formatError}
                              </p>
                            )}
                          </div>

                          {/* Encoding */}
                          <div>
                            {renderLabel(t("encoding"), "info_encoding")}
                            <CustomSelect
                              label=""
                              value={
                                encodings.find((e) => e.id === format.encoding)
                                  ?.code as string
                              }
                              options={encodings.map((e) => e.code)}
                              placeholder={t("select_encoding")}
                              disabled={isInputDisabled}
                              onSelect={(val) =>
                                updateFormat(
                                  format.id,
                                  "encoding",
                                  encodings.find((e) => e.code === val)
                                    ?.id as number,
                                )
                              }
                            />
                            {encodingError && isEncodingTouched && (
                              <p className="text-[10px] text-red-500 mt-1">
                                {encodingError}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* PDF Handling */}
                        <div className="">
                          {renderLabel(
                            t("pdf_handling"),
                            "info_pdf_generation_strategy",
                          )}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-2">
                            {pdfHandlingOptions.map((option) => {
                              return (
                                <button
                                  key={option.value}
                                  onClick={() =>
                                    updateFormat(
                                      format.id,
                                      "pdfHandling",
                                      option.value,
                                    )
                                  }
                                  disabled={isInputDisabled}
                                  className={`flex flex-col items-start p-3 rounded-lg border text-left hover:transition-all ${isInputDisabled ? "opacity-70 cursor-not-allowed" : ""} ${
                                    format.pdfHandling === option.value
                                      ? "bg-brand-dark/10 dark:bg-brand-border-gray border-brand-dark ring-1 ring-brand-dark"
                                      : "bg-white dark:bg-brand-text border-gray-200 dark:border-brand-border-dark hover:border-brand-dark/50"
                                  }`}
                                >
                                  <div className="flex items-center gap-2 mb-1.5">
                                    <FilePlus
                                      size={16}
                                      className={
                                        format.pdfHandling === option.value
                                          ? "text-brand-dark"
                                          : "text-gray-400"
                                      }
                                    />
                                    <span
                                      className={`text-xs font-bold ${format.pdfHandling === option.value ? "text-brand-dark dark:text-white" : "text-gray-700 dark:text-gray-300"}`}
                                    >
                                      {t(option.labelKey as TranslationKeys) ||
                                        option.labelKey}
                                    </span>
                                  </div>
                                  <span className="text-[10px] text-gray-500 leading-tight">
                                    {t(
                                      option.descriptionKey as TranslationKeys,
                                    ) || option.descriptionKey}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                          {pdfHandlingError && isPdfHandlingTouched && (
                            <p className="text-[10px] text-red-500 mt-2">
                              {pdfHandlingError}
                            </p>
                          )}
                        </div>
                      </>
                    );
                  })()}
                </div>
              ))}
              <div ref={formatsEndRef} />
            </div>
          </div>
        </div>
      </Card>

      <div className="flex justify-end gap-4 mt-8">
        <Button
          variant="ghost"
          onClick={handleCancelClick}
          disabled={isSaving}
          className="min-w-40 border border-gray-300 dark:border-gray-600 bg-white dark:bg-brand-text px-6 hover:bg-gray-50 dark:hover:bg-brand-hover-dark"
        >
          {t("cancel")}
        </Button>
        {!isEditDisabled && (
          <Button
            variant="primary"
            onClick={handleSave}
            disabled={isSaving || isInputDisabled}
          >
            {isSaving
              ? t("saving")
              : configId
                ? t("update_changes")
                : t("save_changes")}
          </Button>
        )}
      </div>

      {/* Unsaved changes popup */}
      <UnsavedChangesModal
        open={showModal}
        onCancel={handleCancel}
        onConfirm={handleConfirm}
      />
    </div>
  );
};

export default ProcessConfiguration;
