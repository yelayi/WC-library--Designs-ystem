import React, { useState, useEffect } from "react";
import {
  Download,
  Printer,
  ArrowLeft,
  Check,
  FileText,
  Terminal,
} from "./Icons";
import { Spinner } from "./UI";
import {
  TranslationKeys,
  useTranslation,
} from "../language/LanguageContext";
import {
  getTransactionPdf,
  getTransactionXml,
} from "../services/endpoints/txn";
import useFormatTimestamp from "../hooks/useFormatTimestamp";

export interface DocumentPreviewProps {
  document: any;
  type: "INVOICE" | "ORDER";
  onBack: () => void;
}

interface XmlFileEntry {
  content: string;
  filename?: string;
  url: string;
}

const decodeBase64Xml = (
  base64Data: string,
): { content: string; blob: Blob } => {
  const byteCharacters = atob(base64Data);
  const byteArray = new Uint8Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteArray[i] = byteCharacters.charCodeAt(i);
  }
  const content =
    typeof TextDecoder !== "undefined"
      ? new TextDecoder("utf-8").decode(byteArray)
      : byteCharacters;
  const blob = new Blob([byteArray], { type: "application/xml" });
  return { content, blob };
};

const formatXml = (rawXml: string): string => {
  const trimmed = rawXml.trim();
  if (!trimmed) return "";
  if (/\n\s+</.test(trimmed)) {
    return trimmed;
  }

  const normalized = trimmed.replace(/>\s*</g, ">\n<");
  let indent = 0;
  return normalized
    .split("\n")
    .map((line) => {
      const part = line.trim();
      if (!part) return "";

      if (/^<\/[^>]+>/.test(part)) {
        indent = Math.max(0, indent - 1);
      }

      const padded = `${"  ".repeat(indent)}${part}`;

      const isOpeningTag =
        /^<[^/?!][^>]*>$/.test(part) &&
        !/\/>$/.test(part) &&
        !/<\/[^>]+>$/.test(part);
      if (isOpeningTag) {
        indent += 1;
      }

      return padded;
    })
    .filter(Boolean)
    .join("\n");
};

const renderHighlightedXmlLine = (line: string, lineIndex: number) => {
  const tokenPattern = /(<\/?[^>]+>|<\?[^?]+\?>|<!--[\s\S]*?-->)/g;
  const parts = line.split(tokenPattern);

  return (
    <div key={lineIndex} className="leading-6">
      {parts.map((part, idx) => {
        if (!part) return null;
        if (part.startsWith("<?") || part.startsWith("<!--")) {
          return (
            <span key={idx} className="text-emerald-600/80 dark:text-emerald-400/80">
              {part}
            </span>
          );
        }
        if (part.startsWith("<")) {
          return (
            <span key={idx} className="text-emerald-700 dark:text-[#4ade80]">
              {part}
            </span>
          );
        }
        return (
          <span key={idx} className="text-gray-800 dark:text-emerald-200">
            {part}
          </span>
        );
      })}
    </div>
  );
};

export const DocumentPreview: React.FC<DocumentPreviewProps> = ({
  document: doc,
  // type,
  onBack,
}) => {
  const { t } = useTranslation();
  const tRef = React.useRef(t);
  tRef.current = t;
  const formatDate = useFormatTimestamp();
  const [viewMode, setViewMode] = useState<"pdf" | "xml">("pdf");
  const [pdfUrls, setPdfUrls] = useState<{ url: string; dataUri: string }[]>(
    [],
  );
  const [selectedPdfIndex, setSelectedPdfIndex] = useState<number>(0);
  const [loadingPdf, setLoadingPdf] = useState<boolean>(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [xmlFiles, setXmlFiles] = useState<XmlFileEntry[]>([]);
  const [selectedXmlIndex, setSelectedXmlIndex] = useState<number>(0);
  const [loadingXml, setLoadingXml] = useState<boolean>(false);
  const [xmlError, setXmlError] = useState<string | null>(null);
  const [hasFetchedXml, setHasFetchedXml] = useState<boolean>(false);
  const [batchDownloadOpen, setBatchDownloadOpen] = useState(false);

  useEffect(() => {
    setViewMode("pdf");
    setXmlFiles([]);
    setSelectedXmlIndex(0);
    setXmlError(null);
    setHasFetchedXml(false);
    setLoadingXml(false);
  }, [doc?.id]);

  useEffect(() => {
    return () => {
      xmlFiles.forEach((file) => URL.revokeObjectURL(file.url));
    };
  }, [xmlFiles]);

  useEffect(() => {
    let isMounted = true;
    if (viewMode !== "xml" || !doc?.id || hasFetchedXml) {
      return;
    }

    const fetchXml = async () => {
      setLoadingXml(true);
      setXmlError(null);
      try {
        const res = await getTransactionXml(doc.id);
        if (!isMounted) return;

        if (res?.data?.xmls?.length) {
          const parsedXmls: XmlFileEntry[] = [];
          for (let index = 0; index < res.data.xmls.length; index++) {
            const entry = res.data.xmls[index];
            try {
              const { content, blob } = decodeBase64Xml(entry.base64);
              const url = URL.createObjectURL(blob);
              parsedXmls.push({
                content: formatXml(content),
                filename: entry.filename,
                url,
              });
            } catch (e) {
              console.error(`Error parsing XML entry ${index}:`, e);
            }
          }

          if (parsedXmls.length > 0) {
            setXmlFiles(parsedXmls);
            setSelectedXmlIndex(0);
          } else {
            setXmlError(
              tRef.current("failed_to_load_xml") || "Failed to parse XML data",
            );
          }
        } else {
          setXmlError(
            tRef.current("no_xml_files_found") || "No XML files found",
          );
        }
        setHasFetchedXml(true);
      } catch (err: any) {
        if (!isMounted) return;
        console.error("Error fetching XML:", err);
        setXmlError(
          err?.response?.data?.message ||
          err?.message ||
          tRef.current("failed_to_load_xml") ||
          "Failed to load XML",
        );
        setHasFetchedXml(true);
      } finally {
        if (isMounted) {
          setLoadingXml(false);
        }
      }
    };

    fetchXml();

    return () => {
      isMounted = false;
    };
  }, [viewMode, doc?.id, hasFetchedXml]);

  useEffect(() => {
    let isMounted = true;
    const currentUrls: string[] = [];

    if (doc && doc.id) {
      setLoadingPdf(true);
      setPdfError(null);
      setPdfUrls([]);

      // Fetch PDF base64 from /txn/transactions/{transaction_id}/pdf
      getTransactionPdf(doc.id)
        .then((res) => {
          if (!isMounted) return;

          if (res.data?.pdfs?.length) {
            const newUrls: { url: string; dataUri: string }[] = [];
            for (let index = 0; index < res.data.pdfs.length; index++) {
              const base64Data = res.data.pdfs[index].base64;
              try {
                const byteCharacters = atob(base64Data);
                const byteNumbers = new Array(byteCharacters.length);
                for (let i = 0; i < byteCharacters.length; i++) {
                  byteNumbers[i] = byteCharacters.charCodeAt(i);
                }
                const byteArray = new Uint8Array(byteNumbers);
                const blob = new Blob([byteArray], { type: "application/pdf" });
                const url = URL.createObjectURL(blob);
                newUrls.push({
                  url,
                  dataUri: `data:application/pdf;base64,${base64Data}`,
                });
                currentUrls.push(url);
              } catch (e) {
                console.error(`Error creating PDF blob for page ${index}:`, e);
              }
            }

            if (newUrls.length > 0) {
              setPdfUrls(newUrls);
              setSelectedPdfIndex(0);
            } else {
              setPdfError("Failed to parse PDF data");
            }
          } else {
            setPdfError("No PDF files found");
          }
        })
        .catch((err) => {
          if (!isMounted) return;
          console.error("Error fetching PDF:", err);
          setPdfError(
            err.response?.data?.message || err.message || "Failed to load PDF",
          );
        })
        .finally(() => {
          if (isMounted) {
            setLoadingPdf(false);
          }
        });
    }

    return () => {
      isMounted = false;
      currentUrls.forEach((url) => URL.revokeObjectURL(url));
      const printFrame = document.getElementById("pdf-print-frame");
      if (printFrame) {
        printFrame.remove();
      }
    };
  }, [doc]);

  if (!doc) return null;

  const docNumber = doc.number || doc.orderNumber;
  const docDate = doc.date || doc.orderDate;
  const docLogs = doc?.transaction_logs || [];

  const handleTitle = (title: string) => {
    if (!title) return "";
    if (title.toLowerCase().includes("imported_validated"))
      return t("imported_validated");
    if (title.toLowerCase().includes("parsing")) return t("parsing");
    if (title.toLowerCase().includes("process_email"))
      return t("process_email");
    if (title.toLowerCase().includes("email_sent")) return t("email_sent");
    if (title.toLowerCase().includes("process_ebill"))
      return t("process_ebill");
    if (title.toLowerCase().includes("ebill_sent")) return t("ebill_sent");
    if (title.toLowerCase().includes("g2b_ebill_error"))
      return t("g2b_ebill_error");
    if (title.toLowerCase().includes("g2b_ebill_due_date_invalid"))
      return t("g2b_ebill_due_date_invalid");
    if (title.toLowerCase().includes("ebill_open")) return t("ebill_open");
    if (title.toLowerCase().includes("approved_ebill"))
      return t("approved_EBILL");
    if (title.toLowerCase().includes("rejected_ebill"))
      return t("rejected_EBILL");
    if (title.toLowerCase().includes("process_print"))
      return t("process_print");
    if (title.toLowerCase().includes("print_sent")) return t("print_sent");
    if (title.toLowerCase().includes("print_error")) return t("print_error");
    return t(title.toLocaleLowerCase() as TranslationKeys);
  };

  const handleDownload = () => {
    if (pdfUrls.length > 0) {
      const downloadLink = document.createElement("a");
      const fileName = docNumber ? `${docNumber}.pdf` : "document.pdf";
      downloadLink.href = pdfUrls[selectedPdfIndex].url;
      downloadLink.download = fileName;
      downloadLink.click();
    } else {
      // Fallback to printing the page if no PDF is loaded
      window.print();
    }
  };

  const triggerXmlBlobDownload = (url: string, apiFileName?: string) => {
    const downloadLink = document.createElement("a");
    const fileName =
      apiFileName || (docNumber ? `${docNumber}.xml` : "document.xml");

    downloadLink.href = url;
    downloadLink.download = fileName;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
  };

  const handleDownloadXml = async () => {
    if (!doc?.id) return;
    const currentXml = xmlFiles[selectedXmlIndex];
    if (currentXml?.url) {
      triggerXmlBlobDownload(currentXml.url, currentXml.filename);
      return;
    }

    try {
      const res = await getTransactionXml(doc.id);
      if (res.data?.xmls?.length) {
        const entry = res.data.xmls[0];
        const { blob } = decodeBase64Xml(entry.base64);
        const url = URL.createObjectURL(blob);
        triggerXmlBlobDownload(url, entry.filename);
        URL.revokeObjectURL(url);
      } else {
        console.error("No XML files found in response");
      }
    } catch (err) {
      console.error("Error downloading XML:", err);
    }
  };

  const handlePrint = () => {
    if (pdfUrls.length > 0) {
      let printFrame = document.getElementById(
        "pdf-print-frame",
      ) as HTMLIFrameElement;
      if (!printFrame) {
        printFrame = document.createElement("iframe");
        printFrame.id = "pdf-print-frame";
        printFrame.style.position = "fixed";
        printFrame.style.right = "0";
        printFrame.style.bottom = "0";
        printFrame.style.width = "0";
        printFrame.style.height = "0";
        printFrame.style.border = "0";
        document.body.appendChild(printFrame);
      }
      printFrame.src = pdfUrls[selectedPdfIndex].url;
      printFrame.onload = () => {
        try {
          printFrame.contentWindow?.focus();
          printFrame.contentWindow?.print();
        } catch (e) {
          console.error("Failed to trigger print on iframe:", e);
          window.print();
        }
      };
    } else {
      window.print();
    }
  };

  const isCompleted =
    doc.status === "completed" ||
    doc.status === "DONE" ||
    doc.status === "Sent";
  const isFailed =
    doc.status === "failed" ||
    doc.status === "ERROR" ||
    doc.status === "Failed" ||
    doc.status === "FAILED";

  return (
    <div className="flex flex-col h-full w-full bg-brand-light dark:bg-black animate-in fade-in duration-300 tour-step-doc-preview-container">
      {/* Document Action Header */}
      <div className="h-14 border-b border-gray-200 dark:border-brand-secondary-dark flex items-center justify-between px-0 shrink-0 bg-white dark:bg-brand-black text-brand-text dark:text-brand-white shadow-sm z-30 transition-colors">
        <div className="flex items-center h-full">
          <button
            onClick={onBack}
            className="h-full px-6 flex items-center gap-3 hover:bg-gray-100 dark:hover:bg-brand-border-dark border-r border-gray-200 dark:border-brand-secondary-dark transition-colors group cursor-pointer text-brand-text dark:text-brand-white"
          >
            <ArrowLeft
              size={16}
              className="text-gray-500 dark:text-gray-400 group-hover:text-brand-text dark:group-hover:text-brand-white transition-colors"
            />
            <span className="text-xs font-bold tracking-widest text-brand-text dark:text-brand-white">
              {t("back_to_list")}
            </span>
          </button>

          <div className="px-6 flex items-center gap-4">
            <h2 className="text-xl font-bold text-brand-text dark:text-brand-white tracking-tight">
              {docNumber}
            </h2>
            {/* Status Badge */}
            <span
              className={`px-2.5 py-1 text-[10px] font-black tracking-widest rounded-[2px] ${isCompleted
                  ? "bg-[#198038] text-brand-white" // Success Green
                  : isFailed
                    ? "bg-[#DA1E28] text-brand-white" // Error Red
                    : "bg-[#F1C21B] text-brand-text" // Warning Yellow
                }`}
            >
              {doc.status ? t(doc.status.toLowerCase()) : t("draft")}
            </span>
          </div>
        </div>

        {/* Center PDF / XML Toggle */}


        <div className="flex items-center h-full border-l border-gray-200 dark:border-brand-secondary-dark pl-5">
          <div
            role="tablist"
            aria-label="Document preview mode"
            className="flex items-center border border-gray-200 dark:border-brand-secondary-dark rounded-sm bg-gray-100 dark:bg-[#1a1a1a] p-0.5 gap-0.5 mr-5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "pdf"}
              onClick={() => setViewMode("pdf")}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-[2px] transition-colors cursor-pointer ${viewMode === "pdf"
                  ? "bg-brand-dark text-brand-white shadow-sm"
                  : "text-gray-600 dark:text-gray-300 hover:text-brand-text dark:hover:text-brand-white"
                }`}
            >
              {"PDF"}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "xml"}
              onClick={() => setViewMode("xml")}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-[2px] transition-colors cursor-pointer ${viewMode === "xml"
                  ? "bg-brand-dark text-brand-white shadow-sm"
                  : "text-gray-600 dark:text-gray-300 hover:text-brand-text dark:hover:text-brand-white"
                }`}
            >
              {"XML"}
            </button>
          </div>
          {/* Download Button & Dropdown Group */}
          <div className="relative h-full flex tour-step-doc-preview-actions">
            <button
              onClick={() => setBatchDownloadOpen(!batchDownloadOpen)}
              className="cursor-pointer h-full px-6 flex items-center gap-2 hover:bg-gray-100 dark:hover:bg-brand-border-dark border-l border-gray-200 dark:border-brand-secondary-dark text-xs font-bold tracking-wider transition-colors text-brand-text dark:text-brand-white"
            >
              <Download size={16} /> {t("download")}
            </button>
            {batchDownloadOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setBatchDownloadOpen(false)}
                />
                <div className="absolute right-0 top-full mt-0 w-44 bg-white dark:bg-brand-hover-dark border border-gray-200 dark:border-brand-border-gray shadow-xl rounded-sm py-1 z-50 animate-in fade-in duration-150">
                  <button
                    onClick={() => {
                      handleDownload();
                      setBatchDownloadOpen(false);
                    }}
                    className="w-full px-3 py-2 flex items-center gap-2.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-brand-border-dark transition-colors cursor-pointer text-left"
                  >
                    <FileText size={14} className="text-red-500 shrink-0" />
                    <span>PDF Download</span>
                  </button>
                  <button
                    onClick={() => {
                      handleDownloadXml();
                      setBatchDownloadOpen(false);
                    }}
                    className="w-full px-3 py-2 flex items-center gap-2.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-brand-border-dark transition-colors cursor-pointer text-left border-t border-gray-100 dark:border-brand-border-dark"
                  >
                    <Terminal size={14} className="text-blue-500 shrink-0" />
                    <span>XML Download</span>
                  </button>
                </div>
              </>
            )}
          </div>

          <button
            onClick={handlePrint}
            className="h-full px-6 flex items-center gap-2 hover:bg-gray-100 dark:hover:bg-brand-border-dark border-l border-gray-200 dark:border-brand-secondary-dark text-xs font-bold tracking-wider transition-colors text-brand-text dark:text-brand-white"
          >
            <Printer size={16} /> {t("print")}
          </button>
        </div>

      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar for Pages (only if multiple) */}
        {viewMode === "pdf" && pdfUrls.length > 1 && (
          <div className="w-48 border-r border-gray-200 bg-brand-white dark:bg-brand-text flex flex-col shrink-0 z-20">
            <div className="h-14 border-b border-gray-200 px-4 flex items-center bg-gray-50 dark:bg-brand-hover-dark">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-gray-600 dark:text-gray-300">
                {t("pages") || "Pages"}
              </h3>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
              {pdfUrls.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedPdfIndex(index)}
                  className={`w-full p-3 text-left text-xs font-bold rounded-md transition-colors border ${selectedPdfIndex === index
                      ? "bg-brand-medium text-brand-white border-transparent shadow-sm"
                      : "bg-white dark:bg-black text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900"
                    }`}
                >
                  {t("page") || "Page"} {index + 1}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Document Area */}
        <div className="flex-1 overflow-y-auto p-8 lg:p-12 flex justify-center custom-scrollbar bg-brand-light dark:bg-brand-text">
          {viewMode === "xml" ? (
            loadingXml ? (
              <div className="flex flex-col items-center justify-center min-h-[500px] gap-3">
                <Spinner size="xl" className="text-brand-medium" />
                <span className="text-sm font-semibold text-gray-500 tracking-widest animate-pulse">
                  {t("loading_xml") || "Loading XML..."}
                </span>
              </div>
            ) : xmlFiles.length > 0 ? (
              <div className="w-full max-w-[850px] h-fit bg-white dark:bg-[#0D0D0D] shadow-sm border border-gray-200 dark:border-brand-border-gray rounded-sm overflow-hidden flex flex-col">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-[#242424] flex items-center justify-between gap-4 bg-gray-50 dark:bg-[#121212]">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-[11px] font-mono uppercase tracking-widest text-gray-500 dark:text-gray-400 truncate">
                      {xmlFiles[selectedXmlIndex]?.filename ||
                        t("xml_payload") ||
                        "XML PAYLOAD"}
                    </span>
                    {xmlFiles.length > 1 && (
                      <div className="flex items-center gap-1">
                        {xmlFiles.map((file, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedXmlIndex(idx)}
                            className={`px-2 py-0.5 text-[10px] font-mono rounded-sm cursor-pointer ${selectedXmlIndex === idx
                                ? "bg-brand-medium text-brand-white"
                                : "bg-gray-200 dark:bg-[#222222] text-gray-600 dark:text-gray-300"
                              }`}
                          >
                            {file.filename || `#${idx + 1}`}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadXml}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm bg-white hover:bg-gray-100 dark:bg-[#1F1F1F] dark:hover:bg-[#2A2A2A] text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-[#333333] transition-colors shrink-0 cursor-pointer"
                  >
                    <Download size={13} />
                    <span>{t("download_xml") || "Download XML"}</span>
                  </button>
                </div>
                <pre className="p-6 font-mono text-xs overflow-x-auto custom-scrollbar m-0">
                  <code>
                    {(xmlFiles[selectedXmlIndex]?.content || "")
                      .split("\n")
                      .map((line, idx) => renderHighlightedXmlLine(line, idx))}
                  </code>
                </pre>
              </div>
            ) : (
              <div className="flex items-center justify-center p-8 bg-brand-white dark:bg-brand-text shadow-sm border border-gray-200 dark:border-brand-border-gray rounded-md max-w-lg text-center animate-in fade-in duration-300 self-center">
                <div className="flex flex-col items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-yellow-50 dark:bg-yellow-950 flex items-center justify-center text-yellow-600 dark:text-yellow-400">
                    <span className="text-xl font-bold">!</span>
                  </div>
                  <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 leading-relaxed">
                    {xmlError || t("no_xml_files_found") || "No XML files found"}
                  </p>
                  <button
                    type="button"
                    onClick={() => setViewMode("pdf")}
                    className="mt-2 h-8 px-5 text-xs font-bold tracking-widest bg-brand-dark hover:bg-brand-dark/90 text-brand-white rounded-sm transition-colors shadow-sm cursor-pointer"
                  >
                    {t("pdf_view") || "PDF View"}
                  </button>
                </div>
              </div>
            )
          ) : loadingPdf ? (
            <div className="flex flex-col items-center justify-center min-h-[500px] gap-3">
              <Spinner size="xl" className="text-brand-medium" />
              <span className="text-sm font-semibold text-gray-500 tracking-widest animate-pulse">
                {t("loading_component") || "Loading PDF..."}
              </span>
            </div>
          ) : pdfUrls.length > 0 ? (
            <div className="w-[850px] min-h-[1150px] bg-brand-white dark:bg-brand-text shadow-sm border border-gray-200 dark:border-brand-border-gray relative flex flex-col">
              <iframe
                src={
                  pdfUrls[selectedPdfIndex].url
                    ? `${pdfUrls[selectedPdfIndex].url}#toolbar=0&navpanes=0`
                    : pdfUrls[selectedPdfIndex].dataUri
                }
                className="w-full h-[2200px] border-0"
                style={{ display: "block" }}
                title={`${t("pdf_document_preview")} - Page ${selectedPdfIndex + 1}`}
              />
            </div>
          ) : (
            /* Error Card - Rendered if loading is finished but pdfUrl is null */
            <div className="flex items-center justify-center p-8 bg-brand-white dark:bg-brand-text shadow-sm border border-gray-200 dark:border-brand-border-gray rounded-md max-w-lg text-center animate-in fade-in duration-300 self-center">
              <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-yellow-50 dark:bg-yellow-950 flex items-center justify-center text-yellow-600 dark:text-yellow-400">
                  <span className="text-xl font-bold">!</span>
                </div>
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 leading-relaxed">
                  {t("previewing_simulated_data_fallback", {
                    error: pdfError || "Failed to load PDF",
                  })}
                </p>
                <button
                  onClick={onBack}
                  className="mt-2 h-8 px-5 text-xs font-bold tracking-widest bg-brand-dark hover:bg-brand-dark/90 text-brand-white rounded-sm transition-colors shadow-sm"
                >
                  {t("back_to_list")}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Log */}
        <div className="w-80 border-l border-gray-200  dark:border-brand-border-dark bg-brand-white dark:bg-brand-text flex flex-col shrink-0 z-20 tour-step-doc-preview-audit">
          <div className="h-14 border-b border-gray-200 dark:border-brand-border-dark  px-6 flex items-center bg-gray-50 dark:bg-brand-hover-dark">
            <h3 className="text-[10px] font-bold tracking-widest text-gray-600 dark:text-gray-300">
              {t("audit_trail")}
            </h3>
          </div>
          <div
            className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar"
            style={{ overscrollBehavior: "contain" }}
          >
            {docLogs?.map((step: any, i: number) => {
              const lastIndex = docLogs.length - 1;
              return (
                <div key={i}>
                  <div className="flex gap-4 group relative">
                    {i !== lastIndex && (
                      <div className="absolute left-3 top-6 bottom-[-32px] w-px bg-gray-200 dark:bg-gray-800"></div>
                    )}
                    {step?.message || step?.error ? (
                      <>
                        <div className="w-6 h-6 rounded-full bg-[#DA1E28] flex items-center justify-center shrink-0 z-10">
                          <span className="text-brand-white font-bold text-[10px]">
                            !
                          </span>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#DA1E28]">
                            {t("status_failed")}
                          </p>
                          <p className="text-[10px] text-gray-500 mt-1 font-mono">
                            {formatDate(step.time)}
                          </p>
                          <p className="text-[10px] text-gray-500 mt-1 font-mono">
                            {step.message && step.message !== null
                              ? t(step?.message?.toLocaleLowerCase())
                              : step?.error}
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 z-10 bg-brand-medium">
                          <Check size={12} className="text-brand-white" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-brand-text dark:text-gray-200">
                            {handleTitle(step.process)}
                          </p>
                          <p className="text-[10px] text-gray-500 mt-1 font-mono">
                            {formatDate(step.time)}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            {doc?.error && (
              <div className="flex gap-4 group relative">
                <div className="w-6 h-6 rounded-full bg-[#DA1E28] flex items-center justify-center shrink-0 z-10">
                  <span className="text-brand-white font-bold text-[10px]">
                    !
                  </span>
                </div>
                <div>
                  <p className="text-xs font-bold text-[#DA1E28]">
                    {t("status_failed")}
                  </p>
                  <p className="text-[10px] text-gray-500 mt-1 font-mono">
                    {formatDate(docDate)}
                  </p>
                  <p className="text-[10px] text-red-700 bg-red-50 p-2 mt-2 rounded border border-red-100 leading-snug">
                    {typeof doc.error === "string" && doc.error
                      ? doc.error
                      : t("error_connection_timeout")}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentPreview;
