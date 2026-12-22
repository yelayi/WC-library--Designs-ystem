import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  Filter,
  X,
  ChevronDown,
  AlertCircle,
  Calendar,
  Search,
  Info,
} from "./Icons";
import {  ChannelType } from "../types";
import { useTranslation } from "../language/LanguageContext";
import { HOVERTRANSITIONS } from "../constants/theme";
import { BrandLogo } from "./BrandLogo";
import {
  getTransactionsDashboardSummary,
  getTransactionStatus,
} from "../services/endpoints/txn";
import { fetchCompanies } from "../services/endpoints/cdm";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { convertCetToUtc, convertLocalToUtc } from "../utils/dateUtils";

interface SourceNodeProps {
  label: string;
  icon: React.ReactNode;
  totalValue: string;
  effectiveValue: string;
  effectiveLabel?: string;
  breakdown?: { label: string; value: string }[];
  errorValue?: string;
  fallbackValue?: string;
  tooltip?: string;
}

const SourceNode: React.FC<SourceNodeProps> = ({
  label,
  icon,
  totalValue,
  effectiveValue,
  effectiveLabel = "EFFECTIVE",
  breakdown,
  errorValue,
  fallbackValue,
  tooltip,
}) => {
  const { t } = useTranslation();
  const isNegative =
    effectiveLabel.toLowerCase() === "rejected" ||
    effectiveLabel.toLowerCase() === "failed";
  const isPending = effectiveLabel.toLowerCase() === "pending";

  let textColorClass = "text-brand-dark";
  let valueColorClass = "text-brand-dark dark:text-white";

  if (isNegative) {
    textColorClass = "text-red-500";
    valueColorClass = "text-red-500";
  } else if (isPending) {
    textColorClass = "text-yellow-500";
    valueColorClass = "text-yellow-500";
  }

  return (
    <div
      className={`bg-white dark:bg-brand-hover-dark border border-gray-200 dark:border-brand-border-gray p-4 w-[280px] hover:border-brand-dark hover:-translate-y-1 hover:shadow-lg ${HOVERTRANSITIONS} relative z-20 hover:z-[130] group rounded-lg shadow-sm flex flex-col gap-3`}
    >
      {tooltip && (
        <div
          className={`absolute bottom-[calc(100%+12px)] left-0 w-[280px] bg-white dark:bg-brand-hover-dark border border-gray-200 dark:border-brand-border-gray p-4 rounded-xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.3)] opacity-0 group-hover:opacity-100 group-hover:-translate-y-1 ${HOVERTRANSITIONS} z-[120] pointer-events-none text-left flex flex-col gap-2.5`}
        >
          <div className="flex items-center gap-2 mb-0.5">
            <div className="w-6 h-6 rounded-md bg-gray-50 dark:bg-brand-border-dark border border-gray-100 dark:border-brand-border-gray flex items-center justify-center text-brand-dark shrink-0">
              <Info size={12} />
            </div>
            <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300 tracking-widest drop-shadow-sm">
              {label}
            </span>
          </div>
          <p className="text-brand-text dark:text-gray-400 text-xs leading-relaxed">
            {tooltip}
          </p>
          <div className="absolute bottom-[-5px] left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-white dark:bg-brand-hover-dark border-b border-r border-gray-200 dark:border-brand-border-gray rotate-45"></div>
        </div>
      )}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-gray-50 dark:bg-brand-border-dark flex items-center justify-center text-brand-dark group-hover:bg-brand-dark group-hover:text-white  shrink-0">
          {icon}
        </div>
        <p className="text-[10px] font-bold text-gray-500 dark:text-gray-400 tracking-widest leading-tight">
          {label}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 border-t border-gray-100 dark:border-brand-border-gray pt-3">
        <div className="flex flex-col">
          <p className="text-[9px] text-gray-400 font-bold tracking-wider mb-1">
            {t("incoming_files")}
          </p>
          <p className="text-lg font-medium text-brand-dark dark:text-white leading-none mb-2">
            {totalValue}
          </p>
          {breakdown && breakdown.length > 0 && (
            <div className="flex flex-col gap-1 mt-auto">
              {breakdown.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between bg-gray-50 dark:bg-brand-border-dark px-1.5 py-1 rounded"
                >
                  <span className="text-[9px] font-bold tracking-wider text-gray-500 dark:text-gray-400">
                    {item.label}
                  </span>
                  <span className="text-[10px] font-bold text-brand-dark dark:text-white leading-none">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="border-l border-gray-100 dark:border-brand-border-gray pl-4 flex flex-col">
          <p
            className={`text-[9px] font-bold tracking-wider mb-1 ${textColorClass}`}
          >
            {effectiveLabel === "EFFECTIVE" ? t("effective") : effectiveLabel}
          </p>
          <p
            className={`text-lg font-medium leading-none mb-2 ${valueColorClass}`}
          >
            {effectiveValue}
          </p>
          <div className="flex flex-col gap-1 mt-auto">
            <div className="flex items-center justify-between bg-red-50 dark:bg-red-900/10 px-1.5 py-1 rounded border border-red-100 dark:border-red-900/20">
              <span className="text-[9px] font-bold tracking-wider text-red-600 dark:text-red-400">
                {t("error")}
              </span>
              <span className="text-[10px] font-bold text-red-600 dark:text-red-400 leading-none">
                {errorValue || "0"}
              </span>
            </div>
            {fallbackValue && (
              <div className="flex items-center justify-between bg-orange-50 dark:bg-orange-900/10 px-1.5 py-1 rounded border border-orange-100 dark:border-orange-900/20">
                <span className="text-[9px] font-bold tracking-wider text-orange-600 dark:text-orange-400">
                  {t("fallback")}
                </span>
                <span className="text-[10px] font-bold text-orange-600 dark:text-orange-400 leading-none">
                  {fallbackValue}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="absolute right-[-5px] top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-white border-2 border-brand-dark rounded-full z-30 hidden lg:block" />
    </div>
  );
};

interface InboundNodeProps {
  label: string;
  incomingValue: string;
  incomingErrorValue?: string;
  incomingFallbackValue?: string;
  inProgressValue?: string;
  outgoingValue: string;
  outgoingErrorValue?: string;
  outgoingFallbackValue?: string;
  incomingErrorRate?: string;
  outgoingErrorRate?: string;
  effectiveLabel?: string;
  tooltip?: string;
}

const InboundNode: React.FC<InboundNodeProps> = ({
  label,
  incomingValue,
  incomingErrorValue,
  incomingFallbackValue,
  inProgressValue,
  outgoingValue,
  outgoingErrorValue,
  outgoingFallbackValue,
  incomingErrorRate,
  outgoingErrorRate,
  effectiveLabel = "Effective Count",
  tooltip,
}) => {
  const { t } = useTranslation();
  const isNegative =
    effectiveLabel.toLowerCase() === "rejected count" ||
    effectiveLabel.toLowerCase() === "failed count" ||
    effectiveLabel.toLowerCase() === "rejected" ||
    effectiveLabel.toLowerCase() === "failed";
  const isPending =
    effectiveLabel.toLowerCase() === "pending count" ||
    effectiveLabel.toLowerCase() === "pending";

  const dotColorClass = isNegative
    ? "bg-red-500"
    : isPending
      ? "bg-yellow-500"
      : "bg-green-500";
  const textColorClass = isNegative
    ? "text-red-500"
    : isPending
      ? "text-yellow-600 dark:text-yellow-500"
      : "text-gray-500 dark:text-gray-400";
  const valueColorClass = isNegative
    ? "text-red-500"
    : isPending
      ? "text-yellow-600 dark:text-yellow-500"
      : "text-brand-dark dark:text-white";

  return (
    <div className="flex flex-col items-center gap-4 relative group z-20 hover:z-[130]">
      {tooltip && (
        <div
          className={`absolute bottom-[calc(100%+12px)] left-1/2 -translate-x-1/2 w-max max-w-[280px] bg-white dark:bg-brand-hover-dark border border-gray-200 dark:border-brand-border-gray p-4 rounded-xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.3)] opacity-0 group-hover:opacity-100 group-hover:-translate-y-1 ${HOVERTRANSITIONS} z-[120] pointer-events-none text-left flex flex-col gap-2.5`}
        >
          <div className="flex items-center gap-2 mb-0.5">
            <div className="w-6 h-6 rounded-md bg-gray-50 dark:bg-brand-border-dark border border-gray-100 dark:border-brand-border-gray flex items-center justify-center text-brand-dark shrink-0">
              <Info size={12} />
            </div>
            <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300 tracking-widest drop-shadow-sm">
              {label}
            </span>
          </div>
          <p className="text-brand-text dark:text-gray-400 text-xs leading-relaxed">
            {tooltip}
          </p>
          <div className="absolute bottom-[-5px] left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-white dark:bg-brand-hover-dark border-b border-r border-gray-200 dark:border-brand-border-gray rotate-45"></div>
        </div>
      )}
      <div className="absolute left-[-5px] top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-white border-2 border-brand-dark rounded-full z-30 hidden lg:block" />
      <div className="absolute right-[-5px] top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-white border-2 border-brand-dark rounded-full z-30 hidden lg:block" />

      <div
        className={`bg-white dark:bg-brand-hover-dark border border-gray-200 dark:border-brand-border-gray rounded-lg flex hover:border-brand-dark hover:-translate-y-1 hover:shadow-lg ${HOVERTRANSITIONS} shadow-sm overflow-hidden`}
      >
        <div className="w-[180px] p-4 flex flex-col justify-start relative">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-1.5 h-1.5 rounded-full bg-brand-dark" />
            <p className="text-[10px] font-bold tracking-widest text-gray-500 dark:text-gray-400">
              {t("intake_volume")}
            </p>
          </div>
          <div className="flex flex-col justify-start">
            <div className="flex items-baseline justify-between mb-1">
              <p className="text-2xl font-medium tracking-tight text-brand-dark dark:text-white leading-none">
                {incomingValue}
              </p>
              <div className="flex items-center gap-1 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/10 px-1.5 py-0.5 rounded-[4px] border border-red-100 dark:border-red-900/20">
                <AlertCircle size={8} strokeWidth={3} />
                <span className="text-[8px] font-bold">
                  {incomingErrorRate || "0%"}
                </span>
              </div>
            </div>
            <p className="text-[9px] text-gray-400 tracking-wider font-bold mb-3">
              {t("raw_input")}
            </p>

            <div className="flex flex-col gap-1 mt-auto">
              <div className="flex items-center justify-between bg-red-50 dark:bg-red-900/10 px-1.5 py-1 rounded border border-red-100 dark:border-red-900/20">
                <span className="text-[9px] font-bold tracking-wider text-red-600 dark:text-red-400">
                  {t("error")}
                </span>
                <span className="text-[10px] font-bold text-red-600 dark:text-red-400 leading-none">
                  {incomingErrorValue || "0"}
                </span>
              </div>
              {incomingFallbackValue && (
                <div className="flex items-center justify-between bg-orange-50 dark:bg-orange-900/10 px-1.5 py-1 rounded border border-orange-100 dark:border-orange-900/20">
                  <span className="text-[9px] font-bold tracking-wider text-orange-600 dark:text-orange-400">
                    {t("fallback")}
                  </span>
                  <span className="text-[10px] font-bold text-orange-600 dark:text-orange-400 leading-none">
                    {incomingFallbackValue}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="w-px bg-gray-100 dark:bg-brand-border-gray"></div>

        {inProgressValue !== undefined && (
          <>
            <div className="w-[180px] p-4 flex flex-col justify-start relative">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-1.5 h-1.5 rounded-full bg-yellow-500" />
                <p className="text-[10px] font-bold tracking-widest text-yellow-600 dark:text-yellow-500">
                  {t("in_progress")}
                </p>
              </div>
              <div className="flex flex-col justify-start">
                <div className="flex items-baseline justify-between mb-1">
                  <p className="text-2xl font-medium tracking-tight text-brand-dark dark:text-white leading-none">
                    {inProgressValue}
                  </p>
                </div>
                <p className="text-[9px] text-gray-400 tracking-wider font-bold">
                  {t("processing_count")}
                </p>
              </div>
            </div>

            <div className="w-px bg-gray-100 dark:bg-brand-border-gray"></div>
          </>
        )}

        <div className="w-[180px] p-4 flex flex-col justify-start relative">
          <div className="flex items-center gap-2 mb-3">
            <div className={`w-1.5 h-1.5 rounded-full ${dotColorClass}`} />
            <p
              className={`text-[10px] font-bold tracking-widest ${textColorClass}`}
            >
              {effectiveLabel === "Effective Count"
                ? t("effective_count")
                : effectiveLabel}
            </p>
          </div>
          <div className="flex flex-col justify-start">
            <div className="flex items-baseline justify-between mb-1">
              <p
                className={`text-2xl font-medium tracking-tight leading-none ${valueColorClass}`}
              >
                {outgoingValue}
              </p>
              <div className="flex items-center gap-1 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/10 px-1.5 py-0.5 rounded-[4px] border border-red-100 dark:border-red-900/20">
                <AlertCircle size={8} strokeWidth={3} />
                <span className="text-[8px] font-bold">
                  {outgoingErrorRate || "0%"}
                </span>
              </div>
            </div>
            <p className="text-[9px] text-gray-400 tracking-wider font-bold mb-3">
              {t("net_processed")}
            </p>

            <div className="flex flex-col gap-1 mt-auto">
              <div className="flex items-center justify-between bg-red-50 dark:bg-red-900/10 px-1.5 py-1 rounded border border-red-100 dark:border-red-900/20">
                <span className="text-[9px] font-bold tracking-wider text-red-600 dark:text-red-400">
                  {t("error")}
                </span>
                <span className="text-[10px] font-bold text-red-600 dark:text-red-400 leading-none">
                  {outgoingErrorValue || "0"}
                </span>
              </div>
              {outgoingFallbackValue && (
                <div className="flex items-center justify-between bg-orange-50 dark:bg-orange-900/10 px-1.5 py-1 rounded border border-orange-100 dark:border-orange-900/20">
                  <span className="text-[9px] font-bold tracking-wider text-orange-600 dark:text-orange-400">
                    {t("fallback")}
                  </span>
                  <span className="text-[10px] font-bold text-orange-600 dark:text-orange-400 leading-none">
                    {outgoingFallbackValue}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 bg-green-50 dark:bg-green-900/10 px-3 py-1.5 rounded-full border border-green-100 dark:border-green-900/20">
        <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
        <span className="text-[9px] font-bold tracking-widest text-green-700 dark:text-green-400">
          {t("ready_to_route")}
        </span>
      </div>
    </div>
  );
};

interface OutboundNodeProps {
  label: string;
  totalValue: string;
  effectiveValue: string;
  effectiveLabel?: string;
  statusColor?: string;
  fallbackValue?: string;
  errorValue?: string;
  tooltip?: string;
  serviceName?: string;
}

const OutboundNode: React.FC<OutboundNodeProps> = ({
  label,
  totalValue,
  effectiveValue,
  effectiveLabel = "EFFECTIVE",
  statusColor = "#71CFC4",
  fallbackValue,
  errorValue,
  tooltip,
  serviceName,
}) => {
  const { t } = useTranslation();
  const isNegative =
    effectiveLabel.toLowerCase() === "rejected" ||
    effectiveLabel.toLowerCase() === "failed";
  const isPending = effectiveLabel.toLowerCase() === "pending";

  const textColorClass = isNegative
    ? "text-red-500"
    : isPending
      ? "text-yellow-600 dark:text-yellow-500"
      : "text-brand-dark";
  const valueColorClass = isNegative
    ? "text-red-500"
    : isPending
      ? "text-yellow-600 dark:text-yellow-500"
      : "text-brand-dark dark:text-white";

  return (
    <div
      className={`bg-white dark:bg-brand-hover-dark border border-gray-200 dark:border-brand-border-gray p-4 w-[280px] hover:border-brand-dark hover:-translate-y-1 hover:shadow-lg ${HOVERTRANSITIONS} relative group z-20 hover:z-[130] rounded-lg shadow-sm flex flex-col gap-3`}
    >
      {tooltip && (
        <div
          className={`absolute bottom-[calc(100%+12px)] left-0 w-[280px] bg-white dark:bg-brand-hover-dark border border-gray-200 dark:border-brand-border-gray p-4 rounded-xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.3)] opacity-0 group-hover:opacity-100 group-hover:-translate-y-1 ${HOVERTRANSITIONS} z-[120] pointer-events-none text-left flex flex-col gap-2.5`}
        >
          <div className="flex items-center gap-2 mb-0.5">
            <div className="w-6 h-6 rounded-md bg-gray-50 dark:bg-brand-border-dark border border-gray-100 dark:border-brand-border-gray flex items-center justify-center text-brand-dark shrink-0">
              <Info size={12} />
            </div>
            <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300 tracking-widest drop-shadow-sm">
              {label}
            </span>
          </div>
          <p className="text-brand-text dark:text-gray-400 text-xs leading-relaxed">
            {tooltip}
          </p>
          <div className="absolute bottom-[-5px] left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-white dark:bg-brand-hover-dark border-b border-r border-gray-200 dark:border-brand-border-gray rotate-45"></div>
        </div>
      )}
      <div className="absolute left-[-5px] top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-white border-2 border-brand-dark rounded-full z-30 hidden lg:block" />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          {serviceName && (
            <BrandLogo
              type={
                (serviceName === "email"
                  ? "EmailOutbound"
                  : serviceName) as ChannelType
              }
              size={14}
            />
          )}
          <p className="text-[10px] font-bold text-gray-500 dark:text-gray-400 tracking-widest">
            {label}
          </p>
        </div>
        <div
          className="w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: statusColor }}
        ></div>
      </div>

      <div className="flex flex-col gap-3 border-t border-gray-100 dark:border-brand-border-gray pt-3">
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col">
            <p className="text-[9px] text-gray-400 font-bold tracking-wider mb-1">
              {t("total")}
            </p>
            <p className="text-lg font-medium text-brand-dark dark:text-white leading-none">
              {totalValue}
            </p>
          </div>
          <div className="border-l border-gray-100 dark:border-brand-border-gray pl-4 flex flex-col">
            <p
              className={`text-[9px] font-bold tracking-wider mb-1 ${textColorClass}`}
            >
              {effectiveLabel === "EFFECTIVE" ? t("effective") : effectiveLabel}
            </p>
            <p
              className={`text-lg font-medium leading-none ${valueColorClass}`}
            >
              {effectiveValue}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <div className="flex-1 flex items-center justify-between bg-red-50 dark:bg-red-900/10 px-2 py-1.5 rounded border border-red-100 dark:border-red-900/20">
            <span className="text-[8px] font-bold tracking-wider text-red-600 dark:text-red-400">
              {t("error")}
            </span>
            <span className="text-[10px] font-bold text-red-600 dark:text-red-400 leading-none">
              {errorValue || "0"}
            </span>
          </div>
          {fallbackValue && (
            <div className="flex-1 flex items-center justify-between bg-orange-50 dark:bg-orange-900/10 px-2 py-1.5 rounded border border-orange-100 dark:border-orange-900/20">
              <span className="text-[8px] font-bold tracking-wider text-orange-600 dark:text-orange-400">
                {t("fallback")}
              </span>
              <span className="text-[10px] font-bold text-orange-600 dark:text-orange-400 leading-none">
                {fallbackValue}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

 const datePresets = [
  "Last 1 Hour",
  "Last 2 Hours",
  "Last 3 Hours",
  "Today",
  "Last 3 Days",
  "Last 7 Days",
  "Last 30 Days",
  "This Month",
  "Last Month",
];

const formatInUTC = (date: Date): string => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const m: Record<string, string> = {};
  for (const p of parts) m[p.type] = p.value;
  const hour = String(parseInt(m.hour, 10) % 24).padStart(2, "0");
  const berlinStr = `${m.year}-${m.month}-${m.day}T${hour}:${m.minute}`;
  return convertCetToUtc(berlinStr);
};

// eslint-disable-next-line react-refresh/only-export-components
 export const getPresetDateRange = (preset: string) => {
  const now = new Date();
  const to = formatInUTC(now);

  switch (preset) {
    case "Last 1 Hour": {
      const from = new Date(now.getTime() - 1 * 60 * 60 * 1000);
      return `${formatInUTC(from)} - ${to}`;
    }

    case "Last 2 Hours": {
      const from = new Date(now.getTime() - 2 * 60 * 60 * 1000);
      return `${formatInUTC(from)} - ${to}`;
    }

    case "Last 3 Hours": {
      const from = new Date(now.getTime() - 3 * 60 * 60 * 1000);
      return `${formatInUTC(from)} - ${to}`;
    }

    case "Today": {
      const from = new Date();
      from.setHours(0, 0, 0, 0);
      // const from = formatInUTC(`${b.year}-${String(b.month).padStart(2, '0')}-${String(b.day).padStart(2, '0')}T00:00`);
      return `${formatInUTC(from)} - ${to}`;
    }

    case "Last 3 Days": {
      const from = new Date(now);
      from.setDate(from.getDate() - 3);
      return `${formatInUTC(from)} - ${to}`;
    }

    case "Last 7 Days": {
      const from = new Date(now);
      from.setDate(from.getDate() - 7);
      return `${formatInUTC(from)} - ${to}`;
    }

    case "Last 30 Days": {
      const from = new Date(now);
      from.setDate(from.getDate() - 30);
      return `${formatInUTC(from)} - ${to}`;
    }

    case "This Month": {
      const from = new Date(now.getFullYear(), now.getMonth(), 1);
      return `${formatInUTC(from)} - ${to}`;
    }

    case "Last Month": {
      const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);

      const lastMonthEnd = new Date(
        now.getFullYear(),
        now.getMonth(),
        0,
        23,
        59,
        59,
        999,
      );

      return `${formatInUTC(from)} - ${formatInUTC(lastMonthEnd)}`;
    }
    default:
      return preset;
  }
};

// export const getPresetDateRange = (preset: string) => {
//   const now = new Date();
//   const to = formatInUTC(now);
//   switch (preset) {
//     case 'Last 1 Hour': {
//       const from = new Date(now.getTime() - 1 * 60 * 60 * 1000);
//       return `${formatInUTC(from)} - ${to}`;
//     }
//     case 'Last 2 Hours': {
//       const from = new Date(now.getTime() - 2 * 60 * 60 * 1000);
//       return `${formatInUTC(from)} - ${to}`;
//     }
//     case 'Last 3 Hours': {
//       const from = new Date(now.getTime() - 3 * 60 * 60 * 1000);
//       return `${formatInUTC(from)} - ${to}`;
//     }
//     case 'Today': {
//       const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0));
//       return `${formatInUTC(from)} - ${to}`;
//     }
//     case 'Last 3 Days': {
//       const from = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
//       return `${formatInUTC(from)} - ${to}`;
//     }
//     case 'Last 7 Days': {
//       const from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
//       return `${formatInUTC(from)} - ${to}`;
//     }
//     case 'Last 30 Days': {
//       const from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
//       return `${formatInUTC(from)} - ${to}`;
//     }
//     case 'This Month': {
//       const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0));
//       return `${formatInUTC(from)} - ${to}`;
//     }
//     case 'Last Month': {
//       const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 0, 0, 0));
//       const endOfLastMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0, 23, 59, 59));
//       return `${formatInUTC(from)} - ${formatInUTC(endOfLastMonth)}`;
//     }
//     default:
//       return preset;
//   }
// };

const Dropdown: React.FC<{
  label: string;
  value: string;
  options: { id: string; name: string }[];
  onSelect: (val: string) => void;
  className?: string;
  searchable?: boolean;
}> = ({ label, value, options, onSelect, className, searchable }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setSearchTerm("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && searchable) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  }, [isOpen, searchable]);

  const filteredOptions = searchable
    ? options.filter((opt) =>
        opt.name.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    : options;

  const displayValue = options.find((opt) => opt.id === value)?.name || value;

  return (
    <div
      className={`flex flex-col gap-1.5 flex-1 min-w-[200px] relative ${className}`}
      ref={dropdownRef}
    >
      <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 tracking-widest">
        {label}
      </label>
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-between border px-4 h-10 text-sm font-medium text-brand-text dark:text-white  cursor-pointer bg-white dark:bg-brand-border-dark rounded-[6px] ${
          isOpen
            ? "border-brand-dark ring-1 ring-brand-dark"
            : "border-gray-200 hover:border-gray-300 dark:border-gray-700"
        }`}
      >
        <span className="truncate">{displayValue}</span>
        <ChevronDown
          size={16}
          className={`text-gray-500 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        />
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 bg-white dark:bg-brand-border-dark shadow-lg z-[100] border border-gray-200 dark:border-gray-700 mt-1 rounded-[6px] overflow-hidden">
          {searchable && (
            <div className="p-2 border-b border-gray-100 dark:border-brand-border-gray">
              <div className="flex items-center bg-gray-50 dark:bg-brand-hover-dark rounded-[4px] px-2 h-8 border border-transparent focus-within:border-brand-dark">
                <Search size={14} className="text-gray-400 mr-2" />
                <input
                  ref={searchInputRef}
                  type="text"
                  className="bg-transparent border-none outline-none text-xs w-full text-brand-text dark:text-white placeholder-gray-400"
                  placeholder={`${t("search")}...`}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            </div>
          )}
          <div className="max-h-60 overflow-y-auto custom-scrollbar">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <div
                  key={option.id}
                  onClick={() => {
                    onSelect(option.id);
                    setIsOpen(false);
                    setSearchTerm("");
                  }}
                  className={`px-4 h-10 flex items-center text-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-brand-border-gray ${
                    value === option.id
                      ? "bg-brand-light dark:bg-brand-border-gray text-brand-dark dark:text-white font-bold"
                      : "text-gray-600 dark:text-gray-300"
                  }`}
                >
                  {option.name}
                </div>
              ))
            ) : (
              <div className="px-4 h-10 flex items-center text-xs text-gray-400 italic">
                {t("no_matches_found")}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const DateRangeSelector: React.FC<{
  label: string;
  value: string;
  onSelect: (val: string) => void;
  className?: string;
  isAdmin: boolean;
}> = ({ label, value, onSelect, className, isAdmin }) => {
  const { t, language } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const { toDate, fromDate } = useMemo(() => {
    const d = new Date();
    const offset = d.getTimezoneOffset() * 60000;
    const to = new Date(d.getTime() - offset).toISOString().slice(0, 16);
    const from = new Date(d.getTime() - 120 * 24 * 60 * 60 * 1000 - offset)
      .toISOString()
      .slice(0, 16);
    return { toDate: to, fromDate: from };
  }, []);

  const [customFrom, setCustomFrom] = useState(fromDate);
  const [customTo, setCustomTo] = useState(toDate);

  const [selectedPresetLabel, setSelectedPresetLabel] = useState<string | null>(
    datePresets.includes(value) ? value : null,
  );

  useEffect(() => {
    if (!value) setSelectedPresetLabel(null);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;

      if (!document.body.contains(target)) {
        return; // Ignore clicks on elements that have been removed from the DOM
      }

      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(target) &&
        !target.closest(".react-datepicker-popper")
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div
      className={`flex flex-col gap-1.5 w-full ${isAdmin ? "flex-1" : ""} md:w-[400px] relative ${className}`}
      ref={wrapperRef}
    >
      <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 tracking-widest">
        {label}
      </label>
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-between border px-4 h-10 text-sm font-medium text-brand-text dark:text-white  cursor-pointer bg-white dark:bg-brand-border-dark rounded-[6px] ${
          isOpen
            ? "border-brand-dark ring-1 ring-brand-dark"
            : "border-gray-200 hover:border-gray-300 dark:border-gray-700"
        }`}
      >
        <div className="flex items-center gap-2 truncate">
          <Calendar size={16} className="text-gray-500" />
          <span>
            {(() => {
              if (selectedPresetLabel)
                return t(
                  selectedPresetLabel.toLowerCase().replaceAll(" ", "_") as any,
                );
              if (value === "Custom Range") return t("custom_range");
              return value;
            })()}
          </span>
        </div>
        <ChevronDown
          size={16}
          className={`text-gray-500 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        />
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 bg-white dark:bg-brand-border-dark shadow-lg z-[100] border border-gray-200 dark:border-gray-700 mt-1 rounded-[6px] p-2 min-w-[280px]">
          <div className="text-[10px] font-bold text-gray-400 tracking-widest px-2 py-2">
            {t("presets")}
          </div>
          <div className="grid grid-cols-2 gap-1">
            {datePresets.map((p) => (
              <div
                key={p}
                onClick={() => {
                  setSelectedPresetLabel(p);
                  onSelect(p);
                  setIsOpen(false);
                }}
                className={`px-3 py-2 text-sm rounded-[4px] cursor-pointer hover:bg-gray-50 dark:hover:bg-brand-border-gray ${selectedPresetLabel === p ? "bg-brand-light dark:bg-brand-border-gray font-bold text-brand-dark dark:text-white" : "text-gray-600 dark:text-gray-300"}`}
              >
                {t(p.toLowerCase().replaceAll(" ", "_") as any)}
              </div>
            ))}
          </div>
          <div className="border-t border-gray-100 dark:border-brand-secondary-dark my-2"></div>
          <div className="text-[10px] font-bold text-gray-400 tracking-widest px-2 py-2">
            {t("custom_range")}
          </div>
          <div className="px-2 pb-2 space-y-3">
            <div className="flex flex-col gap-1 [&_.react-datepicker-wrapper]:w-full [&_.react-datepicker__input-container]:w-full">
              <label className="text-[9px] text-gray-400 font-bold">
                {t("from")}
              </label>
              <DatePicker
                selected={customFrom ? new Date(customFrom) : null}
                onChange={(date: any) => {
                  if (date) {
                    const year = date.getFullYear();
                    const month = String(date.getMonth() + 1).padStart(2, "0");
                    const day = String(date.getDate()).padStart(2, "0");
                    const hours = String(date.getHours()).padStart(2, "0");
                    const minutes = String(date.getMinutes()).padStart(2, "0");
                    setCustomFrom(
                      `${year}-${month}-${day}T${hours}:${minutes}`,
                    );
                  } else {
                    setCustomFrom("");
                  }
                }}
                showTimeSelect
                timeFormat="HH:mm"
                timeIntervals={15}
                timeCaption="time"
                dateFormat={
                  language === "en" ? "MM/dd/yyyy HH:mm" : "dd.MM.yyyy HH:mm"
                }
                portalId="root-portal"
                popperPlacement="bottom-start"
                className="w-full text-xs p-1.5 border border-gray-200 dark:border-gray-700 rounded bg-transparent dark:text-white dark:[color-scheme:dark]"
              />
            </div>
            <div className="flex flex-col gap-1 [&_.react-datepicker-wrapper]:w-full [&_.react-datepicker__input-container]:w-full">
              <label className="text-[9px] text-gray-400 font-bold">
                {t("to")}
              </label>
              <DatePicker
                selected={customTo ? new Date(customTo) : null}
                onChange={(date: any) => {
                  if (date) {
                    const year = date.getFullYear();
                    const month = String(date.getMonth() + 1).padStart(2, "0");
                    const day = String(date.getDate()).padStart(2, "0");
                    const hours = String(date.getHours()).padStart(2, "0");
                    const minutes = String(date.getMinutes()).padStart(2, "0");
                    setCustomTo(`${year}-${month}-${day}T${hours}:${minutes}`);
                  } else {
                    setCustomTo("");
                  }
                }}
                showTimeSelect
                timeFormat="HH:mm"
                timeIntervals={15}
                timeCaption="time"
                dateFormat={
                  language === "en" ? "MM/dd/yyyy HH:mm" : "dd.MM.yyyy HH:mm"
                }
                portalId="root-portal"
                popperPlacement="bottom-start"
                className="w-full text-xs p-1.5 border border-gray-200 dark:border-gray-700 rounded bg-transparent dark:text-white dark:[color-scheme:dark]"
              />
            </div>
            <button
              onClick={() => {
                setSelectedPresetLabel(null);
                onSelect(`${customFrom} - ${customTo}`);
                setIsOpen(false);
              }}
              className="w-full bg-brand-dark text-white text-xs font-bold py-2 rounded tracking-wider hover:bg-brand-dark mt-1 cursor-pointer"
            >
              {t("apply")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
interface FlowDiagramProps {
  isAdmin: boolean;
  entityId?: string;
  filters?: {
    company: string;
    view: "debitor" | "creditor";
    status: string;
    channel: string;
    dateRange?: string;
  };
  onFilterChange?: {
    setCompany: (v: string) => void;
    setView: (v: "debitor" | "creditor") => void;
    setStatus: (v: string) => void;
    setChannel: (v: string) => void;
    setDateRange?: (v: string) => void;
  };
}

export const FlowDiagram: React.FC<FlowDiagramProps> = ({
  filters,
  onFilterChange,
  isAdmin,
  entityId,
}) => {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<string>(
    filters?.channel || "All",
  );
  const [selectedStatus, setSelectedStatus] = useState<string>(
    filters?.status || "All",
  );
  const [transactionStatus, setTransactionStatus] = useState<string[]>([]);
  const [companyOptions, setCompanyOptions] = useState<
    { id: string; name: string }[]
  >([{ id: "All", name: "All" }]);
  const filterRef = useRef<HTMLDivElement>(null);
  const [summaryData, setSummaryData] = useState<{
    incoming?: any[];
    outbound?: any[];
  }>();
  const [isLoading, setIsLoading] = useState(true);

  const { t } = useTranslation();

  useEffect(() => {
    if (!isFilterOpen) {
      setSelectedChannel(filters?.channel || "All");
      setSelectedStatus(filters?.status || "All");
    }
  }, [filters?.channel, filters?.status, isFilterOpen]);

  useEffect(() => {
    const fetchTransactionStatus = async () => {
      try {
        let res;
        if (selectedChannel && selectedChannel !== "All") {
          res = await getTransactionStatus(
            selectedChannel.toLowerCase() as any,
          );
        } else {
          res = await getTransactionStatus();
        }
        if (res?.data && res.data.length > 0) {
          setTransactionStatus(res.data);
        } else {
          setTransactionStatus([]);
        }
      } catch (err) {
        console.log(err);
      }
    };
    fetchTransactionStatus();
  }, [selectedChannel]);

  useEffect(() => {
    const loadCompanies = async () => {
      if (!isAdmin) return;
      try {
        const response = await fetchCompanies();
        const items = response.data?.data || [];
        const uniqueCompanies = new Map();
        items.forEach((c: any) => {
          const name = c.customer_name1 || c.customerName1 || c.name;
          const id = c.id || c.customer_id || name;
          if (name && id && !uniqueCompanies.has(id)) {
            uniqueCompanies.set(id, name);
          }
        });
        const fetchedOptions = Array.from(uniqueCompanies.entries()).map(
          ([id, name]) => ({ id, name }),
        );
        setCompanyOptions([{ id: "All", name: "All" }, ...fetchedOptions]);
      } catch (error) {
        console.error("Failed to fetch companies for flow diagram:", error);
      }
    };
    loadCompanies();
  }, [isAdmin]);

  useEffect(() => {
    const fetchDashboardSummary = async () => {
      let entity_id: string | undefined = undefined;

      if (isAdmin && filters?.company && filters.company !== "All") {
        entity_id = filters.company;
      } else if (!isAdmin && entityId) {
        entity_id = entityId;
      }

      let start_date: string | undefined = undefined;
      let end_date: string | undefined = undefined;
      if (filters?.dateRange) {
        let rangeStr = filters.dateRange;

        const matchedPreset = datePresets.find(
          (p) =>
            p === rangeStr ||
            t(p.toLowerCase().replaceAll(" ", "_") as any) === rangeStr,
        );
        console.log(matchedPreset);

        if (matchedPreset) {
          rangeStr = getPresetDateRange(matchedPreset);
        }
        if (rangeStr.includes(" - ")) {
          const parts = rangeStr.split(" - ");
          const preset =
            matchedPreset ||
            datePresets.find((p) => getPresetDateRange(p) === rangeStr);

          if (preset) {
            start_date = parts[0];
            end_date = parts[1];
          } else {
            console.log("matchedPreset", rangeStr);
            start_date = parts[0] ? convertLocalToUtc(parts[0]) : undefined;
            end_date = parts[1] ? convertLocalToUtc(parts[1]) : undefined;
          }
        } else {
          start_date = rangeStr ? convertLocalToUtc(rangeStr) : undefined;
          end_date = rangeStr ? convertLocalToUtc(rangeStr) : undefined;
        }
      }
      let service: string | undefined;
      if (!filters?.channel || filters.channel === "All") {
        service = undefined;
      } else {
        service = filters.channel.toLowerCase();
      }

      let status: string | undefined;

      if (filters?.status && filters.status !== "All") {
        status = filters.status.toLowerCase();
      } else {
        status = undefined;
      }

      setIsLoading(true);
      try {
        const response = await getTransactionsDashboardSummary({
          entity_id,
          start_date,
          end_date,
          service,
          status,
        });
        // console.log("Dashboard Summary API Response:", response);
        setSummaryData(response.data);
      } catch (error) {
        console.error("Dashboard Summary API Error:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardSummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isAdmin,
    filters?.company,
    filters?.dateRange,
    entityId,
    filters?.status,
    filters?.channel,
  ]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        filterRef.current &&
        !filterRef.current.contains(event.target as Node)
      ) {
        setIsFilterOpen(false);
        setSelectedChannel(filters?.channel || "All");
        setSelectedStatus(filters?.status || "All");
      }
    };
    if (isFilterOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isFilterOpen, filters?.channel, filters?.status]);

  // Calculate Outgoing and Errors
  const {
    outgoingTotal,
    rawOutgoingTotal,
    nodesWithMetrics,
    outgoingErrorRate,
    totalOutgoingErrors,
    totalOutgoingFallbacks,
  } = useMemo(() => {
    const defaultNodes = [
      {
        label: t("ebill_network"),
        serviceName: "ebill",
        color: "#38BDF8",
        desc: t("ebill_flow_desc"),
      },
      {
        label: t("digital_email"),
        serviceName: "email",
        color: "#67E8F9",
        desc: t("email_out__flow_desc"),
      },
      {
        label: t("physical_print"),
        serviceName: "print",
        color: "#A5B4FC",
        desc: t("print_flow_desc"),
      },
    ];

    const withMetrics = defaultNodes.map((node) => {
      const d = summaryData?.outbound?.find((out: any) =>
        out.service_name?.toLowerCase().includes(node.serviceName),
      );
      if (d) {
        return {
          label: node.label,
          serviceName: node.serviceName,
          color: node.color,
          totalValue: Number(d.total || 0).toLocaleString("en-US"),
          effectiveValue: Number(d.effective || 0).toLocaleString("en-US"),
          errorValue:
            d.error > 0 ? Number(d.error).toLocaleString("en-US") : undefined,
          fallbackValue:
            d.fallback > 0
              ? Number(d.fallback).toLocaleString("en-US")
              : undefined,
          tooltip: `${node.desc}\n\n`,
        };
      }
      return {
        label: node.label,
        serviceName: node.serviceName,
        color: node.color,
        totalValue: "0",
        effectiveValue: "0",
        errorValue: undefined,
        fallbackValue: undefined,
        tooltip: `${node.desc}\n\n`,
      };
    });

    const totalOut = withMetrics.reduce(
      (acc, curr) =>
        acc + (parseInt(curr.effectiveValue.replaceAll(",", "")) || 0),
      0,
    );
    const totalOutgoingErrors = withMetrics.reduce(
      (acc, curr) =>
        acc +
        (curr.errorValue
          ? parseInt(curr.errorValue.replaceAll(",", "")) || 0
          : 0),
      0,
    );
    const totalOutgoingFallbacks = withMetrics.reduce(
      (acc, curr) =>
        acc +
        (curr.fallbackValue
          ? parseInt(curr.fallbackValue.replaceAll(",", "")) || 0
          : 0),
      0,
    );

    const totalAttempted = withMetrics.reduce(
      (acc, curr) => acc + (parseInt(curr.totalValue.replaceAll(",", "")) || 0),
      0,
    );
    const rate =
      totalAttempted > 0
        ? ((totalOutgoingErrors / totalAttempted) * 100).toFixed(1) + "%"
        : "0%";

    return {
      outgoingTotal: totalOut.toLocaleString("en-US"),
      rawOutgoingTotal: totalOut,
      nodesWithMetrics: withMetrics,
      outgoingErrorRate: rate,
      totalOutgoingErrors,
      totalOutgoingFallbacks,
    };
  }, [t, summaryData?.outbound]);

  const getIncomingMetrics = (channelName: string, tooltipDesc: string) => {
    let total = 0;
    let effective = 0;
    let errorValue = 0;
    let breakdown = [
      { label: "PDF", value: "0" },
      { label: "XML", value: "0" },
    ];

    if (summaryData?.incoming && summaryData.incoming.length > 0) {
      const data = summaryData.incoming.find(
        (d) => d.channel_name?.toUpperCase() === channelName.toUpperCase(),
      );
      if (data) {
        total = data.total || 0;
        effective = data.effective || 0;
        errorValue = data.error || 0;

        const fileTypes = Object.entries(data.file_types || {});
        if (fileTypes.length > 0) {
          breakdown = fileTypes.map(([label, value]) => ({
            label,
            value: Number(value).toLocaleString("en-US"),
          }));
        }
      }
    }

    return {
      effective: effective.toLocaleString("en-US"),
      total: total.toLocaleString("en-US"),
      errorValue:
        errorValue > 0 ? errorValue.toLocaleString("en-US") : undefined,
      breakdown,
      tooltip: `${tooltipDesc}\n\n`,
    };
  };

  const sftpMetrics = getIncomingMetrics("SFTP", t("sftp_flow_desc"));
  const emailMetrics = getIncomingMetrics("EMAIL", t("email_in_flow_desc"));
  // const apiMetrics = getIncomingMetrics('API', `API Interface. Real-time structured data exchange via secure web services.`);

  const incomingTotalAPI = summaryData?.incoming
    ? summaryData.incoming.reduce((acc, curr) => acc + (curr.effective || 0), 0)
    : 0;
  // const incomingEffectiveAPI = summaryData?.incoming
  //   ? summaryData.incoming.reduce((acc, curr) => acc + (curr.effective || 0), 0)
  //   : 0;

  const incomingErrNum = summaryData?.incoming
    ? summaryData.incoming.reduce((acc, curr) => acc + (curr.error || 0), 0)
    : 0;
  const rawInProgress = Math.max(
    0,
    incomingTotalAPI - rawOutgoingTotal - incomingErrNum - totalOutgoingErrors,
  );
  const inProgressNum = rawInProgress.toLocaleString("en-US");

  const ingestionVal = incomingTotalAPI.toLocaleString("en-US");

  return (
    <div
      className={`${isLoading ? "skeleton-active" : ""} w-full bg-white dark:bg-brand-text border border-gray-200 dark:border-brand-secondary-dark rounded-[6px] overflow-visible`}
    >
      {filters && onFilterChange && (
        <div className="p-8 border-b border-gray-200 dark:border-brand-secondary-dark bg-white dark:bg-brand-text">
          <div
            className={`flex  gap-6 ${isAdmin ? "" : "justify-end flex-wrap"}`}
          >
            {isAdmin && (
              <Dropdown
                label={t("company")}
                value={filters.company}
                options={companyOptions}
                onSelect={onFilterChange.setCompany}
                className="flex-[2] min-w-[240px]"
                searchable={true}
              />
            )}

            {filters.dateRange && onFilterChange.setDateRange && (
              <DateRangeSelector
                label={t("date_range")}
                value={filters.dateRange}
                onSelect={onFilterChange.setDateRange}
                isAdmin={isAdmin}
              />
            )}

            <div className="flex flex-col gap-1.5 relative" ref={filterRef}>
              <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 tracking-widest">
                {t("advanced_filter")}
              </label>
              <button
                onClick={() => {
                  if (isFilterOpen) {
                    setSelectedChannel(filters?.channel || "All");
                    setSelectedStatus(filters?.status || "All");
                  }
                  setIsFilterOpen(!isFilterOpen);
                }}
                className={`flex items-center gap-2 h-10 px-4 border text-sm font-medium  rounded-[6px] cursor-pointer ${
                  isFilterOpen
                    ? "bg-brand-dark text-white border-brand-dark"
                    : "bg-white dark:bg-brand-border-dark border-gray-200 dark:border-gray-700 text-brand-text dark:text-white hover:border-gray-400"
                }`}
              >
                <Filter size={16} />
                <span className="text-[10px] font-bold tracking-widest">
                  {t("advanced_filter")}
                </span>
              </button>

              {isFilterOpen && (
                <div className="absolute top-full right-0 mt-1 w-[360px] bg-white dark:bg-brand-border-dark border border-gray-200 dark:border-gray-700 shadow-xl z-[110] rounded-[6px]">
                  <div className="p-6 space-y-8">
                    <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 pb-4">
                      <div className="flex items-center gap-2">
                        <Filter
                          size={16}
                          className="text-brand-text dark:text-white"
                        />
                        <h4 className="text-xs font-bold tracking-widest text-brand-text dark:text-white">
                          {t("filter_parameters")}
                        </h4>
                      </div>
                      <button
                        onClick={() => {
                          setIsFilterOpen(false);
                          setSelectedChannel(filters?.channel || "All");
                          setSelectedStatus(filters?.status || "All");
                        }}
                        className="cursor-pointer hover:bg-gray-100 dark:hover:bg-brand-border-gray p-1 rounded-sm text-gray-500 dark:text-gray-400"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <label className="text-[10px] font-bold tracking-widest text-gray-500 dark:text-gray-400 mb-6 block">
                        {t("channels_and_statuses")}
                      </label>
                      <div className="flex flex-col gap-4">
                        <div className="space-y-4">
                          <div className="space-y-2 mb-2">
                            <label className="block text-[10px] tracking-widest font-bold text-gray-400">
                              {t("channel")}
                            </label>
                            <div className="flex bg-gray-100 dark:bg-brand-hover-dark rounded-[6px] p-1.5 border border-gray-200 dark:border-gray-700">
                              {["All", "eBill", "eMail", "Print"].map(
                                (channel) => (
                                  <button
                                    key={channel}
                                    onClick={() => {
                                      setSelectedChannel(channel);
                                      setSelectedStatus("All");
                                    }}
                                    className={`cursor-pointer flex-1 text-xs py-1.5 rounded-[4px] font-medium transition-all duration-200 ${
                                      selectedChannel === channel
                                        ? "bg-white dark:bg-brand-border-dark text-brand-dark dark:text-white shadow-sm"
                                        : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                                    }`}
                                  >
                                    {channel === "All"
                                      ? t("all")
                                      : t(channel.toLowerCase() as any)}
                                  </button>
                                ),
                              )}
                            </div>
                          </div>

                          {selectedChannel !== "All" && (
                            <div className="space-y-1.5">
                              <label className="block text-[10px] tracking-widest font-bold text-gray-400">
                                {t("status")}
                              </label>
                              <select
                                value={selectedStatus}
                                onChange={(e) =>
                                  setSelectedStatus(e.target.value)
                                }
                                className="cursor-pointer w-full text-xs p-2 border border-gray-200 dark:border-gray-700 rounded-[6px] bg-white dark:bg-brand-hover-dark text-brand-text dark:text-white h-10 outline-none focus:border-brand-dark transition-colors"
                              >
                                <option value="All">
                                  {String(t("all_statuses"))}
                                </option>
                                {transactionStatus.map((status, index) => (
                                  <option key={index} value={status}>
                                    {t(status.toLowerCase() as any)}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                      <button
                        onClick={() => {
                          setSelectedChannel("All");
                          setSelectedStatus("All");
                        }}
                        className="cursor-pointer flex-1 border border-gray-300 dark:border-gray-600 py-3 text-[11px] font-bold hover:bg-gray-100 dark:hover:bg-brand-border-gray text-gray-600 dark:text-white rounded-[6px]"
                      >
                        {t("reset")}
                      </button>
                      <button
                        onClick={() => {
                          onFilterChange?.setChannel(selectedChannel);
                          onFilterChange?.setStatus(selectedStatus);
                          setIsFilterOpen(false);
                        }}
                        className="cursor-pointer flex-[2] bg-brand-dark text-white py-3 text-[11px] font-bold hover:bg-brand-dark transition-colors rounded-[6px]"
                      >
                        {t("update")}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Graph Area */}
      <div
        className="px-8 pt-32 pb-16 lg:px-12 lg:pt-40 lg:pb-24 min-h-[500px] flex items-center justify-center relative overflow-x-auto"
        id="graph-section"
      >
        <div className="relative w-full flex flex-col xl:flex-row items-center justify-between gap-6 max-w-[1600px]">
          {/* Column 1: Inbound Sources */}
          <div className="flex flex-col gap-4 flex-shrink-0 z-10 justify-center h-[480px]">
            <SourceNode
              label={t("sftp_upload")}
              totalValue={sftpMetrics.total}
              effectiveValue={sftpMetrics.effective}
              errorValue={sftpMetrics.errorValue}
              breakdown={sftpMetrics.breakdown}
              tooltip={sftpMetrics.tooltip}
              icon={<BrandLogo type={ChannelType.SFTP} size={16} />}
            />
            <SourceNode
              label={t("email_gateway")}
              totalValue={emailMetrics.total}
              effectiveValue={emailMetrics.effective}
              errorValue={emailMetrics.errorValue}
              breakdown={emailMetrics.breakdown}
              tooltip={emailMetrics.tooltip}
              icon={
                <BrandLogo
                  type={ChannelType.EMAIL}
                  size={16}
                  logoName="emailinbound"
                />
              }
            />
            {/* <SourceNode
              label={t('api_interface')}
              totalValue={apiMetrics.total}
              effectiveValue={apiMetrics.effective}
              errorValue={apiMetrics.errorValue}
              breakdown={apiMetrics.breakdown}
              tooltip={apiMetrics.tooltip}
              icon={<BrandLogo type={ChannelType.API} size={16} />}
            /> */}
          </div>

          {/* Lines: Sources -> Total Files */}
          <div className="hidden lg:block flex-1 h-[480px] relative -mx-2">
            <svg
              className="w-full h-full absolute inset-0 pointer-events-none"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              {/* Converging lines from left 2 nodes to middle center */}
              <path
                d="M 0 34 C 50 34, 50 50, 100 50"
                fill="none"
                stroke="#717C26"
                strokeWidth="0.2"
                className="opacity-40"
              />
              <path
                d="M 0 66 C 50 66, 50 50, 100 50"
                fill="none"
                stroke="#717C26"
                strokeWidth="0.2"
                className="opacity-40"
              />
            </svg>
          </div>

          {/* Column 2: Total Files (Middle) - Now Split */}
          <div className="flex-shrink-0 z-10 relative">
            <InboundNode
              label="Files ingested"
              incomingValue={ingestionVal}
              incomingErrorValue={
                incomingErrNum > 0
                  ? incomingErrNum.toLocaleString("en-US")
                  : undefined
              }
              inProgressValue={inProgressNum.toString()}
              outgoingValue={outgoingTotal}
              outgoingErrorValue={
                totalOutgoingErrors > 0
                  ? totalOutgoingErrors.toLocaleString("en-US")
                  : undefined
              }
              outgoingFallbackValue={
                totalOutgoingFallbacks > 0
                  ? totalOutgoingFallbacks.toLocaleString("en-US")
                  : undefined
              }
              incomingErrorRate="0.4%"
              outgoingErrorRate={outgoingErrorRate}
              // tooltip={`Processing Volume: ${ingestionVal} intake, ${inProgressNum.toLocaleString().replaceAll(',', '.')} in progress, ${outgoingTotal} effective.`}
              tooltip={t("core_processing_engine")}
            />
          </div>

          {/* Lines: Total Files -> Outbound */}
          <div className="hidden lg:block flex-1 h-[480px] relative -mx-2">
            <svg
              className="w-full h-full absolute inset-0 pointer-events-none"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              {/* Diverging lines from middle (Y=50) to right 3 nodes */}
              <path
                d="M 0 50 C 50 50, 50 22, 100 22"
                fill="none"
                stroke="#717C26"
                strokeWidth="0.2"
                className="opacity-40"
              />
              <path
                d="M 0 50 C 50 50, 50 50, 100 50"
                fill="none"
                stroke="#717C26"
                strokeWidth="0.2"
                className="opacity-40"
              />
              <path
                d="M 0 50 C 50 50, 50 78, 100 78"
                fill="none"
                stroke="#717C26"
                strokeWidth="0.2"
                className="opacity-40"
              />
            </svg>
          </div>

          {/* Column 3: Outbound Insights with Split Metrics */}
          <div className="flex flex-col gap-4 flex-shrink-0 z-10 h-[480px] justify-center lg:pr-10">
            {nodesWithMetrics.map((node: any, i) => (
              <OutboundNode
                key={i}
                label={node.label}
                totalValue={node.totalValue}
                effectiveValue={node.effectiveValue}
                statusColor={node.color}
                fallbackValue={node.fallbackValue}
                errorValue={node.errorValue}
                tooltip={node.tooltip}
                serviceName={node.serviceName}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FlowDiagram;
