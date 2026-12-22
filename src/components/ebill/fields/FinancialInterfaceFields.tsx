import React, { useState, useEffect } from "react";
import { useTranslation } from "../../../language/LanguageContext";
import {
  Alert,
  EmptyState,
  Field,
  FileItem,
  FileUpload,
  IconButton,
  Input,
  Modal,
  Spinner,
} from "../../../design-system";
import { Plus, Minus, Eye, Trash2, Download } from "../../Icons";
import { Account, FinancialFormField } from "../types/ebill.types";
import { fetchPdfFile } from "../../../services/endpoints/file-service";

interface FinancialInterfaceFieldsProps {
  account: Account;
  index: number;
  totalAccounts: number;
  ibanError?: string;
  iidError?: string;
  currencyError?: string;
  fileError?: string;
  showIbanError?: boolean;
  showIidError?: boolean;
  showCurrencyError?: boolean;
  showFileError?: boolean;
  handleFinancialInterfaceChange: (
    index: number,
    field: FinancialFormField,
    value: string,
  ) => void;
  handleFinancialFocus: (index: number, field: FinancialFormField) => void;
  handleFinancialBlur: (index: number, field: FinancialFormField) => void;
  addFinancialInterface: () => void;
  removeFinancialInterface: (index: number) => void;
  loading: boolean;
  isEditEbillDisabled: boolean;
  isAdmin?: boolean;
}

export const FinancialInterfaceFields: React.FC<
  FinancialInterfaceFieldsProps
> = ({
  account,
  index,
  totalAccounts,
  ibanError,
  iidError,
  currencyError,
  fileError,
  showIbanError,
  showIidError,
  showCurrencyError,
  showFileError,
  handleFinancialInterfaceChange,
  handleFinancialFocus,
  handleFinancialBlur,
  addFinancialInterface,
  removeFinancialInterface,
  loading,
  isEditEbillDisabled,
  isAdmin,
}) => {
  const { t } = useTranslation();
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    account.fileBase64 || null,
  );
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const hasFile = Boolean(account.fileBase64 || account.sampleFilePath?.key);
  const fileName = account.sampleFilePath?.key
    ? account.sampleFilePath.key.split("/").pop() || "PDF"
    : "PDF";

  useEffect(() => {
    if (account.fileBase64) {
      setPreviewUrl(account.fileBase64);
    }
  }, [account.fileBase64]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const triggerBrowserDownload = (url: string, downloadName: string) => {
    const link = document.createElement("a");
    link.href = url;
    link.download = downloadName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadPdf = async () => {
    const downloadFileName = `${account.iban || index + 1}.pdf`;

    // 1. If local base64 exists, download directly
    if (account.fileBase64) {
      triggerBrowserDownload(account.fileBase64, downloadFileName);
      return;
    }

    // 2. If previewUrl already exists, download from it
    if (previewUrl) {
      triggerBrowserDownload(previewUrl, downloadFileName);
      return;
    }

    // 3. Otherwise fetch from server
    if (account.sampleFilePath?.bucket && account.sampleFilePath?.key) {
      try {
        setIsDownloading(true);
        const res = await fetchPdfFile(
          account.sampleFilePath.bucket,
          account.sampleFilePath.key,
        );

        let url = "";
        let shouldRevoke = false;

        if (res.data instanceof Blob) {
          url = URL.createObjectURL(res.data);
          shouldRevoke = true;
        } else if (typeof res.data === "string") {
          url =
            res.data.startsWith("data:") || res.data.startsWith("http")
              ? res.data
              : `data:application/pdf;base64,${res.data}`;
        } else if (res.data?.url) {
          url = res.data.url;
        }

        if (url) {
          triggerBrowserDownload(url, downloadFileName);
          if (shouldRevoke) {
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }
        }
      } catch (error) {
        console.error("Failed to download PDF:", error);
      } finally {
        setIsDownloading(false);
      }
    }
  };

  const handleOpenPreview = async () => {
    setIsPdfModalOpen(true);
    setPreviewError(null);

    // 1. If local base64 is present, use directly
    if (account.fileBase64) {
      setPreviewUrl(account.fileBase64);
      setIsPreviewLoading(false);
      return;
    }

    // 2. If already fetched as blob URL, reuse it
    if (previewUrl) {
      setIsPreviewLoading(false);
      return;
    }

    // 3. Otherwise fetch from S3 / server via bucket and key
    if (account.sampleFilePath?.bucket && account.sampleFilePath?.key) {
      try {
        setIsPreviewLoading(true);
        const res = await fetchPdfFile(
          account.sampleFilePath.bucket,
          account.sampleFilePath.key,
        );

        let url = "";
        if (res.data instanceof Blob) {
          if (res.data.type === "application/json") {
            const text = await res.data.text();
            try {
              const json = JSON.parse(text);
              url = json.url || json.data || "";
            } catch {
              // fallback
            }
          } else {
            url = URL.createObjectURL(res.data);
          }
        } else if (typeof res.data === "string") {
          url =
            res.data.startsWith("data:") || res.data.startsWith("http")
              ? res.data
              : `data:application/pdf;base64,${res.data}`;
        } else if (res.data?.url) {
          url = res.data.url;
        }

        if (url) {
          setPreviewUrl(url);
        } else {
          setPreviewError("Unable to generate preview");
        }
      } catch (error) {
        console.error("Failed to fetch PDF for preview:", error);
        setPreviewError("Failed to load PDF preview");
      } finally {
        setIsPreviewLoading(false);
      }
    } else {
      setPreviewError("No preview available");
    }
  };

  const handleFileUpload = (files: File[]) => {
    if (files.length > 0) {
      const file = files[0];
      if (
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
      ) {
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const base64String = event.target?.result as string;
        if (previewUrl && previewUrl.startsWith("blob:")) {
          URL.revokeObjectURL(previewUrl);
        }
        setPreviewUrl(base64String);
        handleFinancialInterfaceChange(index, "fileBase64", base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveFile = () => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    handleFinancialInterfaceChange(index, "fileBase64", "");
  };

  const disabled = loading || isEditEbillDisabled;
  const proofLabel = t("proof_of_authorization");
  const proofTooltip = t("info_proof_of_authorisation");

  return (
    // One line from lg: IBAN (wide) · IID · currency (narrow) · proof · add/remove.
    // Plain "sm:grid-cols-2" is avoided on purpose: src/index.css forces it outside the
    // Tailwind layers, so it would override the lg layout at every width.
    <div className="grid grid-cols-1 sm:grid-cols-[repeat(2,minmax(0,1fr))] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,0.6fr)_minmax(0,1.4fr)_auto] gap-x-5 gap-y-4 items-start">
      <Input
        label={t("iban")}
        required
        tooltip={t("info_iban")}
        placeholder={t("iban_placeholder")}
        value={account.iban}
        onChange={(e) =>
          handleFinancialInterfaceChange(index, "iban", e.target.value)
        }
        onFocus={() => handleFinancialFocus(index, "iban")}
        onBlur={() => handleFinancialBlur(index, "iban")}
        disabled={disabled}
        error={showIbanError ? ibanError : undefined}
      />

      <Input
        label={t("iid_clearing")}
        required
        tooltip={t("info_iid_clearing")}
        value={account.iid}
        onFocus={() => handleFinancialFocus(index, "iid")}
        onBlur={() => handleFinancialBlur(index, "iid")}
        disabled={disabled}
        readOnly
        error={showIidError ? iidError : undefined}
      />

      <Input
        label={t("currency")}
        required
        tooltip={t("info_currency")}
        value={account.currency}
        onChange={(e) =>
          handleFinancialInterfaceChange(
            index,
            "currency",
            e.target.value.toUpperCase(),
          )
        }
        onFocus={() => handleFinancialFocus(index, "currency")}
        onBlur={() => handleFinancialBlur(index, "currency")}
        disabled={disabled}
        error={showCurrencyError ? currencyError : undefined}
      />

      {/* Proof of authorization */}
      {hasFile ? (
        <Field label={proofLabel} required={!isAdmin} tooltip={proofTooltip}>
          <FileItem
            name={fileName}
            actions={
              <>
                <IconButton
                  size="sm"
                  aria-label={t("download") || "Download"}
                  title={t("download") || "Download"}
                  onClick={handleDownloadPdf}
                  loading={isDownloading}
                  disabled={loading || isDownloading || isEditEbillDisabled}
                  className="h-7 w-7 text-brand-medium"
                >
                  <Download size={14} />
                </IconButton>
                <IconButton
                  size="sm"
                  aria-label={t("preview") || "Preview"}
                  title={t("preview") || "Preview"}
                  onClick={handleOpenPreview}
                  disabled={loading}
                  className="h-7 w-7 text-brand-medium"
                >
                  <Eye size={14} />
                </IconButton>
                {!isAdmin && (
                  <IconButton
                    size="sm"
                    aria-label={t("delete") || "Delete"}
                    title={t("delete") || "Delete"}
                    onClick={handleRemoveFile}
                    disabled={disabled}
                    className="h-7 w-7 text-red-600 hover:text-red-700 dark:text-red-400"
                  >
                    <Trash2 size={14} />
                  </IconButton>
                )}
              </>
            }
          />
        </Field>
      ) : isAdmin ? (
        <Field label={proofLabel} tooltip={proofTooltip}>
          <div className="flex items-center justify-center h-11 px-4 rounded-[6px] border border-gray-200 bg-gray-50 dark:border-brand-border-gray dark:bg-brand-hover-dark text-xs text-gray-400 dark:text-gray-500">
            {t("no_file_uploaded") || "No file uploaded"}
          </div>
        </Field>
      ) : (
        <FileUpload
          id={`file-upload-${account.id}`}
          label={proofLabel}
          required
          tooltip={proofTooltip}
          accept=".pdf"
          buttonLabel={t("upload_file")}
          disabled={disabled}
          error={showFileError ? fileError : undefined}
          onFiles={handleFileUpload}
        />
      )}

      {/* Add / remove interface — aligned with the fields (label row height) */}
      <div className="flex items-center gap-2 lg:pt-[22px]">
        <IconButton
          variant="primary"
          aria-label={t("add")}
          title={t("add")}
          onClick={addFinancialInterface}
          disabled={disabled}
          className="h-11 w-11"
        >
          <Plus size={20} />
        </IconButton>
        {totalAccounts > 1 && index > 0 && (
          <IconButton
            variant="danger"
            aria-label={t("delete")}
            title={t("delete")}
            onClick={() => removeFinancialInterface(index)}
            disabled={disabled}
            className="h-11 w-11"
          >
            <Minus size={20} />
          </IconButton>
        )}
      </div>

      <Modal
        open={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        title={t("pdf_preview") || "PDF Preview"}
        closeLabel={t("close")}
        size="xl"
        bodyClassName="p-4"
      >
        <div className="w-full h-[600px] flex items-center justify-center">
          {isPreviewLoading ? (
            <div className="flex flex-col items-center gap-2">
              <Spinner size="lg" />
              <span className="text-xs text-gray-400">Loading preview...</span>
            </div>
          ) : previewError ? (
            <Alert tone="danger">{previewError}</Alert>
          ) : previewUrl ? (
            <iframe
              src={`${previewUrl}#toolbar=0&navpanes=0`}
              className="w-full h-full border-0 rounded"
              title="PDF Preview"
            />
          ) : (
            <EmptyState
              title={t("no_preview_available") || "No preview available"}
            />
          )}
        </div>
      </Modal>
    </div>
  );
};

export default FinancialInterfaceFields;
