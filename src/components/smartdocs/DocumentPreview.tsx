import React from "react";
import { Download, Printer, ArrowLeft } from "lucide-react";
import { OCRDocument } from "./types";
import { useTranslation } from "../../language/LanguageContext";
import { formatDate } from "../../utils/dateUtils";

export interface DocumentPreviewProps {
  document: OCRDocument;
  type?: "INVOICE" | "ORDER" | string;
  onBack?: () => void;
  onDownload?: () => void;
  onPrint?: () => void;
}

export const DocumentPreview: React.FC<DocumentPreviewProps> = ({
  document: doc,
  type = "INVOICE",
  onBack,
  onDownload,
  onPrint,
}) => {
  const { t, language } = useTranslation();
  if (!doc) return null;

  const docNumber = doc.number || doc.displayId || doc.id;
  const docDate = doc.date || doc.uploadDate;

  const parseAmount = (val: any) => {
    if (typeof val === "number") return val;
    if (typeof val === "string") {
      const clean = val.replace(/[^0-9.-]/g, "");
      return parseFloat(clean) || 0;
    }
    return 0;
  };

  const amountNet = parseAmount(doc.net);
  const amountGross = parseAmount(doc.gross);
  const amountVat =
    parseAmount(doc.vat) ||
    (amountGross > amountNet ? amountGross - amountNet : 0);

  const formatSwiss = (val: number) => {
    return new Intl.NumberFormat("de-CH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#F4F4F4] dark:bg-black font-sans select-none">
      {/* Action Header */}
      <div className="h-14 border-b border-[#393939] flex items-center justify-between px-0 shrink-0 bg-[#161616] text-white shadow-md z-30">
        <div className="flex items-center h-full">
          {onBack && (
            <button
              onClick={onBack}
              className="h-full px-6 flex items-center gap-3 hover:bg-[#262626] border-r border-[#393939] transition-colors group"
            >
              <ArrowLeft
                size={16}
                className="text-gray-400 group-hover:text-white transition-colors"
              />
              <span className="text-xs font-bold uppercase tracking-widest text-white">
                {t("smartdocs_back_to_list")}
              </span>
            </button>
          )}

          <div className="px-6 flex items-center gap-4">
            <h2 className="text-xl font-bold text-white tracking-tight">
              {docNumber}
            </h2>
            <span
              className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-widest rounded-[2px] ${
                doc.status === "Completed" ||
                doc.status === "Approved" ||
                doc.status === "Sent"
                  ? "bg-[#198038] text-white"
                  : doc.status === "Rejected" ||
                      doc.status === "ERROR" ||
                      doc.status === "FAILED"
                    ? "bg-[#DA1E28] text-white"
                    : "bg-[#F1C21B] text-[#161616]"
              }`}
            >
              {doc.status || "Draft"}
            </span>
          </div>
        </div>

        <div className="flex items-center h-full">
          <button
            onClick={onDownload}
            className="h-full px-6 flex items-center gap-2 hover:bg-[#262626] border-l border-[#393939] text-xs font-bold uppercase tracking-wider transition-colors text-white"
          >
            <Download size={16} /> {t("smartdocs_download")}
          </button>
          <button
            onClick={onPrint}
            className="h-full px-6 flex items-center gap-2 hover:bg-[#262626] border-l border-[#393939] text-xs font-bold uppercase tracking-wider transition-colors text-white"
          >
            <Printer size={16} /> {t("smartdocs_print")}
          </button>
        </div>
      </div>

      {/* Paper View Workspace */}
      <div className="flex-1 overflow-y-auto p-8 lg:p-12 flex justify-center bg-[#F2F4F8] dark:bg-[#000000]">
        <div className="w-[850px] bg-white dark:bg-[#161616] shadow-sm p-12 lg:p-16 min-h-[1000px] border border-gray-200 dark:border-[#333] relative">
          {/* Header & Logo */}
          <div className="flex justify-between items-start mb-16 relative z-10">
            <div className="space-y-6">
              <div className="w-12 h-12 bg-[#474D22] text-white flex items-center justify-center font-bold text-lg rounded">
                IO
              </div>
              <div className="text-xs text-[#161616] dark:text-gray-300 leading-relaxed font-medium">
                <p className="text-base font-bold tracking-tight mb-1 text-[#161616] dark:text-white">
                  OctoSuite Enterprise AG
                </p>
                <p>Bahnhofstrasse 22, 9470 Buchs SG</p>
                <p>Switzerland • UID: CHE-112.334.556</p>
              </div>
            </div>
            <div className="text-right">
              <h3 className="text-4xl font-light text-gray-300 dark:text-gray-700 uppercase mb-4 tracking-tighter">
                {type}
              </h3>
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                  {t("smartdocs_label_date")}{" "}
                  <span className="text-[#161616] dark:text-white">
                    {formatDate(docDate, language)}
                  </span>
                </p>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                  {t("smartdocs_label_vendor")}{" "}
                  <span className="text-[#161616] dark:text-white">
                    {doc.vendorName}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="mb-16">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-300 dark:border-gray-700 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3">{t("smartdocs_col_description")}</th>
                  <th className="py-3 text-center">{t("smartdocs_col_qty")}</th>
                  <th className="py-3 text-right">
                    {t("smartdocs_col_unit_price")}
                  </th>
                  <th className="py-3 text-right">
                    {t("smartdocs_col_total_chf")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800 text-sm">
                {doc.lineItems && doc.lineItems.length > 0 ? (
                  doc.lineItems.map((item, idx) => (
                    <tr
                      key={item.id || idx}
                      className="hover:bg-gray-50 dark:hover:bg-[#1C1C1C]"
                    >
                      <td className="py-4 font-medium text-slate-900 dark:text-slate-100">
                        {item.description}
                      </td>
                      <td className="py-4 text-center text-slate-600 dark:text-slate-400">
                        {item.quantity}
                      </td>
                      <td className="py-4 text-right text-slate-600 dark:text-slate-400">
                        {formatSwiss(item.unitPrice)}
                      </td>
                      <td className="py-4 text-right font-semibold text-slate-900 dark:text-white">
                        {formatSwiss(item.total)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="py-4 font-medium text-slate-900 dark:text-slate-100">
                      {t("smartdocs_default_line_item")}
                    </td>
                    <td className="py-4 text-center text-slate-600 dark:text-slate-400">
                      1
                    </td>
                    <td className="py-4 text-right text-slate-600 dark:text-slate-400">
                      {formatSwiss(amountNet || 100)}
                    </td>
                    <td className="py-4 text-right font-semibold text-slate-900 dark:text-white">
                      {formatSwiss(amountNet || 100)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Totals Summary */}
          <div className="flex justify-end">
            <div className="w-72 space-y-3 pt-4 border-t border-gray-300 dark:border-gray-700 text-sm">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>{t("smartdocs_net_amount")}</span>
                <span className="font-medium">
                  CHF {formatSwiss(amountNet || 100)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>{t("smartdocs_vat")}</span>
                <span className="font-medium">
                  CHF {formatSwiss(amountVat || 8.1)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 dark:text-white pt-2 border-t border-gray-200 dark:border-gray-800">
                <span>{t("smartdocs_gross_total")}</span>
                <span className="text-[#474D22] dark:text-[#B5BF50]">
                  CHF {formatSwiss(amountGross || 108.1)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
