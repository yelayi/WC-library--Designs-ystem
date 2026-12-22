import React, { useState, useEffect } from "react";
import { Save, Check, X } from "lucide-react";
import { OCRDocument } from "./types";
import { useTranslation } from "../../language/LanguageContext";

export interface DocumentPreviewFormProps {
  document: OCRDocument;
  onSave?: (updatedFields: Record<string, any>) => void;
  onApprove?: (docId: string) => void;
  onReject?: (docId: string) => void;
  isReadOnly?: boolean;
}

export const DocumentPreviewForm: React.FC<DocumentPreviewFormProps> = ({
  document: doc,
  onSave,
  onApprove,
  onReject,
  isReadOnly = false,
}) => {
  const { t } = useTranslation();
  const [fields, setFields] = useState<Record<string, any>>(
    () => doc.fields || {},
  );
  const [templateSchema, setTemplateSchema] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    if (doc.fields) {
      setFields(doc.fields);
    }
  }, [doc]);

  useEffect(() => {
    const fetchSchema = async () => {
      setIsLoading(true);
      try {
        const rawDocType = doc.document_type || doc.docType || "invoice";
        const normalizedDocType = rawDocType
          .toLowerCase()
          .trim()
          .replace(/\s+/g, "_");
        const baseUrl =
          import.meta.env.VITE_API_BASE_URL || "http://localhost:8003/api/v1";
        const res = await fetch(
          `${baseUrl}/templates/schema/dynamic/${normalizedDocType}`,
        );
        if (res.ok) {
          const data = await res.json();
          setTemplateSchema(data);
        }
      } catch (e) {
        console.error(
          "Error fetching template schema in DocumentPreviewForm:",
          e,
        );
      } finally {
        setIsLoading(false);
      }
    };
    if (doc) {
      fetchSchema();
    }
  }, [doc]);

  const findNestedValue = (obj: any, key: string): any => {
    if (!obj || typeof obj !== "object") return undefined;
    if (key in obj) return obj[key];
    for (const k in obj) {
      if (typeof obj[k] === "object") {
        const val = findNestedValue(obj[k], key);
        if (val !== undefined) return val;
      }
    }
    return undefined;
  };

  const getFieldValue = (fieldId: string) => {
    if (fields[fieldId]?.value !== undefined) return fields[fieldId].value;
    const camel = fieldId.replace(/_([a-z])/g, (_, letter) =>
      letter.toUpperCase(),
    );
    if (fields[camel]?.value !== undefined) return fields[camel].value;
    if ((doc as any)?.[fieldId] !== undefined)
      return String((doc as any)[fieldId]);
    if ((doc as any)?.[camel] !== undefined) return String((doc as any)[camel]);

    let extData = doc.extracted_data || doc.extracted_json;
    if (typeof extData === "string") {
      try {
        extData = JSON.parse(extData);
      } catch (e) {
        console.log("error",e);
        
      }
    }

    if (extData) {
      const val1 = findNestedValue(extData, fieldId);
      if (val1 !== undefined && val1 !== null) return String(val1);
      const val2 = findNestedValue(extData, camel);
      if (val2 !== undefined && val2 !== null) return String(val2);
    }

    return "";
  };

  const handleFieldChange = (key: string, value: string) => {
    setFields((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || {
          id: key,
          label: key,
          confidence: 95,
          isEdited: true,
          type: "text",
        }),
        value,
        isEdited: true,
      },
    }));
    setIsSaved(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSave) {
      onSave({
        ...doc,
        fields: fields,
      });
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2000);
    }
  };

  return (
    <div className="w-full bg-white dark:bg-[#111111] border border-gray-200 dark:border-[#262626] rounded-xl shadow-sm p-6 flex flex-col font-sans">
      <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-[#262626] mb-6">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {t("smartdocs_document_fields")}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t("smartdocs_review_edit_metadata")}
          </p>
        </div>
        {isSaved && (
          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-semibold bg-emerald-50 dark:bg-emerald-950/40 px-2 py-1 rounded">
            <Check size={14} /> {t("smartdocs_saved")}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-slate-500">
          <div className="w-6 h-6 border-2 border-[#474D22] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          {t("smartdocs_loading_schema")}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6 pr-1">
          <div className="space-y-6">
            {templateSchema?.categories?.map((cat: any) => {
              if (
                cat.name.toLowerCase().includes("line item") ||
                cat.name.toLowerCase().includes("validation")
              ) {
                return null;
              }
              if (!cat.fields || cat.fields.length === 0) return null;

              return (
                <div
                  key={cat.name}
                  className="space-y-4 pt-4 border-t border-gray-100 dark:border-[#262626] first:border-0 first:pt-0"
                >
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-left border-b border-gray-50 dark:border-gray-900 pb-1.5">
                    {cat.name}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                    {cat.fields.map((field: any) => {
                      const val = getFieldValue(field.id);
                      const fieldConf = fields[field.id]?.confidence || 95;
                      return (
                        <div
                          key={field.id}
                          className="relative group text-left"
                        >
                          <div className="flex justify-between items-center text-[10px] mb-1">
                            <label className="font-bold tracking-wider uppercase text-gray-600 dark:text-gray-400">
                              {field.label || field.id}
                            </label>
                            <span
                              className={`text-[9px] px-1 py-0.2 rounded font-mono ${fieldConf >= 90 ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400" : "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"}`}
                            >
                              {fieldConf}%
                            </span>
                          </div>
                          <input
                            type={field.type === "date" ? "date" : "text"}
                            value={val}
                            disabled={isReadOnly}
                            onChange={(e) =>
                              handleFieldChange(field.id, e.target.value)
                            }
                            className="w-full px-3 py-1.5 text-sm border border-gray-200 dark:border-[#262626] rounded-sm bg-gray-50 dark:bg-[#1A1A1A] text-slate-900 dark:text-white focus:outline-none focus:border-[#474D22] transition-colors"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Action Buttons */}
          {!isReadOnly && (
            <div className="pt-6 border-t border-gray-200 dark:border-[#262626] space-y-3">
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#474D22] hover:bg-[#3A3F1C] text-white font-bold text-xs uppercase tracking-wider rounded-lg transition-colors shadow cursor-pointer border-0"
              >
                <Save size={16} /> {t("smartdocs_save_field_changes")}
              </button>

              <div className="grid grid-cols-2 gap-3">
                {onApprove && (
                  <button
                    type="button"
                    onClick={() => onApprove(doc.id)}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider rounded-lg transition-colors cursor-pointer border-0"
                  >
                    <Check size={14} /> {t("smartdocs_approve")}
                  </button>
                )}
                {onReject && (
                  <button
                    type="button"
                    onClick={() => onReject(doc.id)}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider rounded-lg transition-colors cursor-pointer border-0"
                  >
                    <X size={14} /> {t("smartdocs_reject")}
                  </button>
                )}
              </div>
            </div>
          )}
        </form>
      )}
    </div>
  );
};
