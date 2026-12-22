import React, { useEffect, useRef, useState } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Bar,
  Line,
} from "recharts";

import { ChevronDown, Search } from "./Icons";
import { useTranslation } from "../language/LanguageContext";

export type ChartPeriod = "Week" | "Month" | "Year";

export interface ChartDataPoint {
  label: string;
  print: number;
  ebill: number;
  email: number;
  total: number;
  adoptionRate: number;
}

export interface DigitalTransformationChartProps {
  data: ChartDataPoint[];

  companyOptions?: Array<{
    name: string;
    id: string;
  }>;

  selectedCompany?: {
    name: string;
    id: string;
  } | null;

  onCompanyChange?: (company: { name: string; id: string }) => void;

  period: ChartPeriod;
  onPeriodChange: (period: ChartPeriod) => void;

  title?: string;
  subtitle?: string;

  isAdmin?: boolean;
  isLoading?: boolean;
}

const COLORS = {
  ebill: "#5abdeb",
  email: "#a7dde4",
  print: "#b1bbeb",
  line: "#E5A8A0",
};

// Reusable Searchable Dropdown
const SearchableDropdown: React.FC<{
  value: string;
  options: Array<{ name: string; id: string }>;
  onSelect: (val: { name: string; id: string }) => void;
  className?: string;
  placeholder?: string;
}> = ({ value, options, onSelect, className, placeholder }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { t } = useTranslation();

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
    if (isOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const filteredOptions =
    options.filter((opt: { name: string; id: string }) => {
      const nameStr = opt?.name || "";
      const searchStr = searchTerm || "";
      return nameStr.toLowerCase().includes(searchStr.toLowerCase());
    }) || [];
  // const filteredOptions=[{name:"hfkjagasdfgkasf sdkgsadfgsdakhfgasdkhf skdfgskafhsdkjfg sakfgskdsdjkafgsdlhf sdfhgsdfhsdlf",id:"1234564"}]

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-between border px-3 h-8 text-[10px] font-bold  tracking-wider cursor-pointer bg-white dark:bg-brand-border-dark rounded-md  ${
          isOpen
            ? "border-brand-dark ring-1 ring-brand-dark/20"
            : "border-gray-200 hover:border-gray-300 dark:border-brand-border-gray"
        } text-brand-text dark:text-white min-w-[200px] shadow-sm`}
      >
        <span className="truncate mr-2">{value || placeholder}</span>
        <ChevronDown
          size={14}
          className={`text-gray-500 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        />
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 w-80 max-w-[calc(100vw-2rem)] bg-white dark:bg-brand-border-dark shadow-xl z-[100] border border-gray-200 dark:border-brand-border-gray mt-1 rounded-md overflow-hidden">
          <div className="p-2 border-b border-gray-100 dark:border-brand-border-gray">
            <div className="flex items-center bg-gray-50 dark:bg-brand-hover-dark rounded-[4px] px-2 h-7 border border-transparent focus-within:border-brand-medium ">
              <Search size={12} className="text-gray-400 mr-2" />
              <input
                ref={searchInputRef}
                type="text"
                className="bg-transparent border-none outline-none text-[10px] w-full text-brand-text dark:text-white placeholder-gray-400  tracking-wider font-bold"
                placeholder={(t("search") as string) || "Search..."}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto custom-scrollbar">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option: { name: string; id: string }) => (
                <div
                  key={option.id}
                  onClick={() => {
                    onSelect(option);
                    setIsOpen(false);
                    setSearchTerm("");
                  }}
                  className={`block truncate px-3 py-2 text-[10px] font-bold tracking-wider cursor-pointer hover:bg-gray-50 dark:hover:bg-brand-border-gray ${
                    value === option?.name
                      ? "bg-brand-light dark:bg-brand-border-gray text-brand-dark dark:text-white"
                      : "text-gray-600 dark:text-gray-400"
                  }`}
                >
                  {option?.name}
                </div>
              ))
            ) : (
              <div className="px-3 py-2 text-[10px] text-gray-400 italic">
                {t("no_matches") || "No matches found"}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const CustomTooltip = ({ active, payload, label }: any) => {
  const { t } = useTranslation();

  if (!active || !payload?.length) return null;

  const chart = payload[0].payload;

  return (
    <div className="bg-[#161616] border border-[#333] rounded-md shadow-xl p-3 min-w-[170px]">
      <div className="text-white text-[11px] font-bold  tracking-wide mb-2">
        {label}
      </div>

      <div className="text-red-400 text-[10px] font-bold mb-3">
        {t("adoption_rate") || "Adoption"} : {chart.adoptionRate.toFixed(1)}%
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-sm"
            style={{ background: COLORS.print }}
          />
          <span className="text-[10px] text-gray-300">
            {t("print_legacy") || "Print"} : {chart.print}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-sm"
            style={{ background: COLORS.ebill }}
          />
          <span className="text-[10px] text-gray-300">
            {t("ebill_label") || "eBill"} : {chart.ebill}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-sm"
            style={{ background: COLORS.email }}
          />
          <span className="text-[10px] text-gray-300">
            {t("email_label") || "Email"} : {chart.email}
          </span>
        </div>
      </div>
    </div>
  );
};

export const DigitalTransformationChart: React.FC<
  DigitalTransformationChartProps
> = ({
  data,
  companyOptions,
  selectedCompany,
  onCompanyChange,
  period,
  onPeriodChange,
  title,
  subtitle,
  isAdmin = false,
  isLoading = false,
}) => {
  const { t } = useTranslation();

  const displayTitle =
    title ??
    t("digital_transformation_journey") ??
    "Digital Transformation Journey";

  const displaySubtitle =
    subtitle ?? t("physical_vs_digital_volume") ?? "Physical vs Digital Volume";

  return (
    <div
      className={`p-6 h-full flex flex-col bg-white dark:bg-brand-text rounded-[6px]
      text-brand-text dark:text-white 
      ${isLoading ? "skeleton-active" : ""}`}
    >
      {/* Header */}

      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-lg font-bold  tracking-tight">{displayTitle}</h3>

          <p className="text-[10px]  tracking-widest text-gray-500 font-bold">
            {displaySubtitle}
          </p>
        </div>

        <div className="flex items-center gap-4">
          {isAdmin && companyOptions && onCompanyChange && (
            <SearchableDropdown
              value={selectedCompany?.name || ""}
              options={companyOptions}
              onSelect={onCompanyChange}
              placeholder={t("select_company") || "Select Company"}
            />
          )}

          <div className="flex bg-gray-100 dark:bg-brand-border-dark rounded-lg p-1">
            {(["Week", "Month", "Year"] as ChartPeriod[]).map((item) => (
              <button
                key={item}
                onClick={() => onPeriodChange(item)}
                className={`px-3 py-1 rounded-md text-[10px]
                  font-bold  cursor-pointer ${
                    period === item
                      ? "bg-brand-dark text-white shadow-sm"
                      : "text-gray-500 hover:text-brand-text dark:hover:text-white"
                  }`}
              >
                {t(item.toLowerCase() as any) || item}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart starts here */}
      <div className="flex-1 min-h-[260px]">
        <ResponsiveContainer width="100%" height={320}>
          <ComposedChart
            data={data}
            margin={{
              top: 20,
              right: 20,
              left: -20,
              bottom: 5,
            }}
          >
            <CartesianGrid
              vertical={false}
              strokeDasharray="4 4"
              stroke="#E5E7EB"
              className="dark:stroke-brand-border-gray"
            />

            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              interval={period === "Month" ? 3 : 0}
              tick={{
                fontSize: 10,
                fontWeight: 700,
                fill: "#9CA3AF",
              }}
            />

            {/* Left Axis (Volume) */}

            <YAxis
              yAxisId="left"
              axisLine={false}
              tickLine={false}
              tick={{
                fontSize: 10,
                fill: "#9CA3AF",
              }}
              tickFormatter={(value) =>
                value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value
              }
            />

            {/* Right Axis (Adoption %) */}

            <YAxis
              yAxisId="right"
              orientation="right"
              domain={[0, 100]}
              axisLine={false}
              tickLine={false}
              tick={{
                fontSize: 10,
                fill: "#E5A8A0",
              }}
              tickFormatter={(value) => `${value}%`}
            />

            <Tooltip
              cursor={{
                fill: "rgba(90,189,235,.08)",
              }}
              content={<CustomTooltip />}
            />

            {/* eBill */}

            <Bar
              yAxisId="left"
              dataKey="ebill"
              stackId="documents"
              fill={COLORS.ebill}
              radius={[0, 0, 0, 0]}
              animationDuration={600}
              maxBarSize={28}
            />

            {/* Email */}

            <Bar
              yAxisId="left"
              dataKey="email"
              stackId="documents"
              fill={COLORS.email}
              radius={[0, 0, 0, 0]}
              animationDuration={600}
              maxBarSize={28}
            />

            {/* Print */}

            <Bar
              yAxisId="left"
              dataKey="print"
              stackId="documents"
              fill={COLORS.print}
              radius={[2, 2, 0, 0]}
              animationDuration={600}
              maxBarSize={28}
            />

            {/* Adoption Rate */}

            <Line
              yAxisId="right"
              type="monotone"
              dataKey="adoptionRate"
              stroke={COLORS.line}
              strokeWidth={3}
              dot={false}
              activeDot={{
                r: 5,
                fill: "#fff",
                stroke: COLORS.line,
                strokeWidth: 2,
              }}
              animationDuration={700}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}

      <div className="flex flex-wrap justify-center gap-6 mt-4 pt-3 border-t border-gray-200 dark:border-brand-border-gray">
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-sm"
            style={{ background: COLORS.ebill }}
          />

          <span className="text-[10px] font-bold  tracking-wider text-gray-500 dark:text-gray-400">
            {t("ebill_label") || "eBill"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-sm"
            style={{ background: COLORS.email }}
          />

          <span className="text-[10px] font-bold  tracking-wider text-gray-500 dark:text-gray-400">
            {t("email_label") || "Email"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-sm"
            style={{ background: COLORS.print }}
          />

          <span className="text-[10px] font-bold  tracking-wider text-gray-500 dark:text-gray-400">
            {t("print_legacy") || "Print"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-5 h-[2px] bg-transparent">
            <div
              className="absolute inset-0"
              style={{
                backgroundColor: COLORS.line,
              }}
            />

            <div
              className="absolute left-1/2 top-1/2 w-2 h-2 rounded-full -translate-x-1/2 -translate-y-1/2 border-2 bg-white"
              style={{
                borderColor: COLORS.line,
              }}
            />
          </div>

          <span className="text-[10px] font-bold  tracking-wider text-gray-500 dark:text-gray-400">
            {t("adoption_rate") || "Adoption %"}
          </span>
        </div>
      </div>
    </div>
  );
};

export default DigitalTransformationChart;
