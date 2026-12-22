import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Calendar, X, Clock } from "lucide-react";
import { table } from "../design-system";
import { motion, AnimatePresence } from "motion/react";
import { useTranslation } from "../language/LanguageContext";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

export interface DateRangeFilterProps {
  onFilterChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

const getLocalYYYYMMDD = (d: Date) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getDefaultStates = () => {
  const now = new Date();
  const toDate = getLocalYYYYMMDD(now);
  const toTime = now.toTimeString().substring(0, 5); // HH:mm

  const past = new Date(now);
  past.setDate(past.getDate() - 120);
  const fromDate = getLocalYYYYMMDD(past);
  // Use the same current time as toTime so the default span is
  // exactly 120 days — not 120 days + N hours — avoiding a false
  // date_range_max_120_days error on first open.
  const fromTime = toTime;

  return { fromDate, fromTime, toDate, toTime, now };
};

export const DateRangeFilter: React.FC<DateRangeFilterProps> = ({
  onFilterChange,
  placeholder,
  className,
}) => {
  const { t, language } = useTranslation();
  const resolvedPlaceholder = placeholder ?? t("filter_placeholder_admin");
  const initial = getDefaultStates();

  const [isOpen, setIsOpen] = useState(false);
  const [isApplied, setIsApplied] = useState(false);

  const [fromDate, setFromDate] = useState(initial.fromDate);
  const [fromTime, setFromTime] = useState(initial.fromTime);
  const [toDate, setToDate] = useState(initial.toDate);
  const [toTime, setToTime] = useState(initial.toTime);
  const [error, setError] = useState<string | null>(null);

  const [todayStr, setTodayStr] = useState(initial.toDate);
  // const [currentTimeStr, setCurrentTimeStr] = useState(initial.toTime);

  // Fixed popup position (via portal)
  const [popupStyle, setPopupStyle] = useState<React.CSSProperties>({});

  const minFromDateStr = React.useMemo(() => {
    const parsed = new Date(toDate || todayStr);
    // Fall back to today if toDate is incomplete/invalid while typing
    const d = isNaN(parsed.getTime()) ? new Date(todayStr) : parsed;
    d.setDate(d.getDate() - 120);
    return getLocalYYYYMMDD(d);
  }, [toDate, todayStr]);

  const triggerRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Calculate fixed popup position based on trigger's bounding rect
  const calculatePopupPosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const POPUP_WIDTH = 320;
    const POPUP_HEIGHT = 300; // approximate
    const MARGIN = 6;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Horizontal: align left to trigger, clamp within viewport
    let left = rect.left;
    if (left + POPUP_WIDTH > viewportWidth - MARGIN) {
      left = Math.max(MARGIN, viewportWidth - POPUP_WIDTH - MARGIN);
    }

    // Vertical: prefer below, flip above if not enough space below
    const spaceBelow = viewportHeight - rect.bottom - MARGIN;
    const spaceAbove = rect.top - MARGIN;

    let top: number;
    let transformOriginY: string;

    if (spaceBelow >= POPUP_HEIGHT || spaceBelow >= spaceAbove) {
      // Open downward
      top = rect.bottom + MARGIN;
      transformOriginY = "top";
    } else {
      // Flip upward
      top = rect.top - POPUP_HEIGHT - MARGIN;
      transformOriginY = "bottom";
    }

    setPopupStyle({
      position: "fixed",
      top,
      left,
      width: POPUP_WIDTH,
      zIndex: 9999,
      transformOrigin: `left ${transformOriginY}`,
    });
  }, []);

  // Click-outside: close if click is outside both trigger and portal popup
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const clickedTrigger = triggerRef.current?.contains(target);
      const clickedPopup = containerRef.current?.contains(target);
      if (!clickedTrigger && !clickedPopup) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Reposition on scroll/resize while open
  useEffect(() => {
    if (!isOpen) return;
    const handleReposition = () => calculatePopupPosition();
    window.addEventListener("scroll", handleReposition, true);
    window.addEventListener("resize", handleReposition);
    return () => {
      window.removeEventListener("scroll", handleReposition, true);
      window.removeEventListener("resize", handleReposition);
    };
  }, [isOpen, calculatePopupPosition]);

  useEffect(() => {
    if (isOpen) {
      const current = getDefaultStates();
      setTodayStr(current.toDate);
      // setCurrentTimeStr(current.toTime);
      calculatePopupPosition();
    }
  }, [isOpen, calculatePopupPosition]);

  const handleToDateChange = (date: any) => {
    if (!date) {
      setToDate("");
      return;
    }
    let newDate = getLocalYYYYMMDD(date);
    const currentStates = getDefaultStates();
    if (newDate > currentStates.toDate) {
      newDate = currentStates.toDate;
    }
    setToDate(newDate);
    if (newDate === currentStates.toDate && toTime > currentStates.toTime) {
      setToTime(currentStates.toTime);
    }
  };

  const handleToTimeChange = (time: Date | null) => {
    if (!time) {
      setToTime("");
      return;
    }
    const hours = String(time.getHours()).padStart(2, "0");
    const minutes = String(time.getMinutes()).padStart(2, "0");
    let newTime = `${hours}:${minutes}`;
    const currentStates = getDefaultStates();
    if (toDate === currentStates.toDate && newTime > currentStates.toTime) {
      newTime = currentStates.toTime;
    }
    setToTime(newTime);
  };

  useEffect(() => {
    if (!fromDate || !toDate) {
      setError(null);
      return;
    }

    const start = new Date(`${fromDate}T${fromTime || "00:00"}`);
    const end = new Date(`${toDate}T${toTime || "23:59"}`);

    // Guard against invalid/incomplete date strings (e.g. while typing)
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      setError(t("date_range_invalid_date"));
      return;
    }

    if (start > end) {
      setError(t("date_range_time_conflict"));
      return;
    }

    const ms120Days = 120 * 24 * 60 * 60 * 1000;
    if (end.getTime() - start.getTime() > ms120Days) {
      setError(t("date_range_max_120_days"));
      return;
    }

    setError(null);
  }, [fromDate, fromTime, toDate, toTime,t]);

  const handleApply = () => {
    const fromStr = fromDate ? `${fromDate}T${fromTime || "00:00"}` : "";
    const toStr = toDate ? `${toDate}T${toTime || "23:59"}` : "";

    if (fromStr || toStr) {
      onFilterChange(JSON.stringify({ from: fromStr, to: toStr }));
      setIsApplied(true);
    } else {
      onFilterChange("");
      setIsApplied(false);
    }
    setIsOpen(false);
  };

  const handleClear = () => {
    const defaults = getDefaultStates();
    setFromDate(defaults.fromDate);
    setFromTime(defaults.fromTime);
    setToDate(defaults.toDate);
    setToTime(defaults.toTime);
    setError(null);
    setIsApplied(false);

    onFilterChange("");
    setIsOpen(false);
  };

  const isActive = isApplied;
  const hasTimeConflict =
    error !== null && error === t("date_range_time_conflict");

  const getDisplayText = () => {
    if (!isApplied) return resolvedPlaceholder;
    if (!fromDate && !toDate) return resolvedPlaceholder;

    const formatStr = (dateStr: string) => {
      if (!dateStr) return "";
      const [y, m, d] = dateStr.split("-");
      return language === "en" ? `${m}/${d}/${y}` : `${m}.${d}.${y}`;
    };

    return `${formatStr(fromDate)} - ${formatStr(toDate)}`;
  };

  return (
    <div className="relative">
      <style>{`
        .react-datepicker-wrapper,
        .react-datepicker__input-container,
        .react-datepicker__input-container input {
          width: 100% !important;
          display: block !important;
          box-sizing: border-box !important;
        }

        .react-datepicker__input-container input {
          padding-left: 2rem !important;
        }

        .react-datepicker__calendar-icon,
        input::-webkit-calendar-picker-indicator {
          display: none !important;
        }

        .react-datepicker-popper {
          z-index: 999999 !important;
        }

        .react-datepicker {
          font-family: inherit !important;
          border-radius: 0.25rem !important;
          border: 1px solid #E5E7EB !important;
          background-color: #FFFFFF !important;
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1) !important;
          overflow: hidden !important;
        }

        .react-datepicker__header {
          background-color: #F9FAFB !important;
          border-bottom: 1px solid #E5E7EB !important;
          padding-top: 8px !important;
        }

        .react-datepicker__current-month,
        .react-datepicker-time__header,
        .react-datepicker-year-header {
          color: #111827 !important;
          font-weight: 700 !important;
          font-size: 0.75rem !important;
        }

        .react-datepicker__day-name {
          color: #6B7280 !important;
          font-weight: 600 !important;
          font-size: 0.7rem !important;
        }

        .react-datepicker__day {
          color: #374151 !important;
          border-radius: 0.2rem !important;
        }

        .react-datepicker__day:hover {
          background-color: #F3F4F6 !important;
        }

        .react-datepicker__day--selected,
        .react-datepicker__day--keyboard-selected {
          background-color: #474D22 !important;
          color: #FFFFFF !important;
          font-weight: 600 !important;
        }

        .react-datepicker__triangle {
          display: none !important;
        }

        /* Dark Mode Overrides */
        .dark .react-datepicker,
        html.dark .react-datepicker,
        body.dark .react-datepicker {
          background-color: #1A1A1A !important;
          border-color: #262626 !important;
          color: #FFFFFF !important;
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5) !important;
        }

        .dark .react-datepicker__header,
        html.dark .react-datepicker__header,
        body.dark .react-datepicker__header {
          background-color: #111111 !important;
          border-bottom: 1px solid #262626 !important;
        }

        .dark .react-datepicker__current-month,
        .dark .react-datepicker-time__header,
        .dark .react-datepicker-year-header,
        html.dark .react-datepicker__current-month,
        html.dark .react-datepicker-time__header,
        html.dark .react-datepicker-year-header {
          color: #FFFFFF !important;
        }

        .dark .react-datepicker__day-name,
        html.dark .react-datepicker__day-name {
          color: #9CA3AF !important;
        }

        .dark .react-datepicker__day,
        html.dark .react-datepicker__day {
          color: #E5E7EB !important;
        }

        .dark .react-datepicker__day:hover,
        html.dark .react-datepicker__day:hover {
          background-color: #262626 !important;
          color: #FFFFFF !important;
        }

        .dark .react-datepicker__day--disabled,
        html.dark .react-datepicker__day--disabled {
          color: #4B5563 !important;
        }

        .dark .react-datepicker__day--selected,
        .dark .react-datepicker__day--keyboard-selected,
        html.dark .react-datepicker__day--selected,
        html.dark .react-datepicker__day--keyboard-selected {
          background-color: #474D22 !important;
          color: #FFFFFF !important;
        }

        .dark .react-datepicker__navigation-icon::before,
        html.dark .react-datepicker__navigation-icon::before {
          border-color: #9CA3AF !important;
        }

        .dark .react-datepicker__time-container,
        .dark .react-datepicker__time,
        .dark .react-datepicker__time-box,
        html.dark .react-datepicker__time-container,
        html.dark .react-datepicker__time,
        html.dark .react-datepicker__time-box {
          background-color: #1A1A1A !important;
          border-color: #262626 !important;
        }

        .dark .react-datepicker__time-list-item,
        html.dark .react-datepicker__time-list-item {
          background-color: #1A1A1A !important;
          color: #E5E7EB !important;
        }

        .dark .react-datepicker__time-list-item:hover,
        html.dark .react-datepicker__time-list-item:hover {
          background-color: #262626 !important;
          color: #FFFFFF !important;
        }

        .dark .react-datepicker__time-list-item--selected,
        html.dark .react-datepicker__time-list-item--selected {
          background-color: #474D22 !important;
          color: #FFFFFF !important;
        }
      `}</style>
      <div
        ref={triggerRef}
        className={`w-full flex items-center justify-between cursor-pointer date-range-trigger ${
          // Default: the table filter look; hosts may pass their own.
          className ?? `${table.filterInput} gap-2`
        } ${isActive ? "border-brand-dark text-brand-dark" : ""}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span
          className={`text-[11px] normal-case font-semibold tracking-wide ${isActive ? "text-gray-700 dark:text-gray-400" : "text-gray-400 dark:text-gray-500"}`}
        >
          {getDisplayText()}
        </span>
        {isActive ? (
          <X
            size={12}
            className="hover:text-red-500 transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              handleClear();
            }}
          />
        ) : (
          <Calendar size={12} className="text-gray-400" />
        )}
      </div>

      {createPortal(
        <AnimatePresence>
          {isOpen && (
            <motion.div
              ref={containerRef}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              style={popupStyle}
              className="p-4 bg-white dark:bg-[#1A1A1A] border border-gray-200 dark:border-gray-800 shadow-xl rounded-sm"
            >
              <h4 className="text-xs font-bold  tracking-widest text-gray-900 dark:text-white mb-4">
                {t("date_and_time")}
              </h4>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold  text-gray-500 mb-1.5 block">
                    {t("from_date")}
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1 group [&_.react-datepicker-wrapper]:w-full [&_.react-datepicker__input-container]:w-full">
                      <Calendar
                        size={12}
                        className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 z-10 pointer-events-none"
                      />
                      <DatePicker
                        selected={fromDate ? new Date(fromDate) : null}
                        onChange={(date: any) => {
                          if (date) {
                            setFromDate(getLocalYYYYMMDD(date));
                          } else {
                            setFromDate("");
                          }
                        }}
                        dateFormat={
                          language === "en" ? "MM/dd/yyyy" : "dd.MM.yyyy"
                        }
                        maxDate={new Date(toDate || todayStr)}
                        minDate={new Date(minFromDateStr)}
                        className="w-full bg-gray-50 dark:bg-[#111] border border-gray-200 dark:border-gray-800 rounded-sm h-8 text-xs !pl-8 pr-2 focus:outline-none focus:border-brand-dark text-gray-700 dark:text-gray-300 transition-colors"
                      />
                    </div>
                    <div className="relative w-24 [&_.react-datepicker-wrapper]:w-full [&_.react-datepicker__input-container]:w-full">
                      <Clock
                        size={12}
                        className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 z-10 pointer-events-none"
                      />
                      <DatePicker
                        selected={
                          fromTime ? new Date(`1970-01-01T${fromTime}`) : null
                        }
                        onChange={(time: Date | null) => {
                          if (time) {
                            const hours = String(time.getHours()).padStart(
                              2,
                              "0",
                            );
                            const minutes = String(time.getMinutes()).padStart(
                              2,
                              "0",
                            );
                            setFromTime(`${hours}:${minutes}`);
                          } else {
                            setFromTime("");
                          }
                        }}
                        showTimeSelect
                        showTimeSelectOnly
                        timeIntervals={15}
                        timeCaption={t("time") || "Time"}
                        dateFormat="HH:mm"
                        timeFormat="HH:mm"
                        className={`w-full bg-gray-50 dark:bg-[#111] rounded-sm h-8 text-xs !pl-8 pr-1 focus:outline-none transition-colors ${hasTimeConflict ? "border border-red-500 text-red-500 focus:border-red-500" : "border border-gray-200 dark:border-gray-800 focus:border-brand-dark text-gray-700 dark:text-gray-300"}`}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold  text-gray-500 mb-1.5 block">
                    {t("to_date")}
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1 [&_.react-datepicker-wrapper]:w-full [&_.react-datepicker__input-container]:w-full">
                      <Calendar
                        size={12}
                        className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 z-10 pointer-events-none"
                      />
                      <DatePicker
                        selected={toDate ? new Date(toDate) : null}
                        onChange={handleToDateChange}
                        dateFormat={
                          language === "en" ? "MM/dd/yyyy" : "dd.MM.yyyy"
                        }
                        maxDate={new Date(todayStr)}
                        minDate={fromDate ? new Date(fromDate) : undefined}
                        className="w-full bg-gray-50 dark:bg-[#111] border border-gray-200 dark:border-gray-800 rounded-sm h-8 text-xs !pl-8 pr-2 focus:outline-none focus:border-brand-dark text-gray-700 dark:text-gray-300 transition-colors"
                      />
                    </div>
                    <div className="relative w-24 [&_.react-datepicker-wrapper]:w-full [&_.react-datepicker__input-container]:w-full">
                      <Clock
                        size={12}
                        className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 z-10 pointer-events-none"
                      />
                      <DatePicker
                        selected={
                          toTime ? new Date(`1970-01-01T${toTime}`) : null
                        }
                        onChange={handleToTimeChange}
                        showTimeSelect
                        showTimeSelectOnly
                        timeIntervals={15}
                        timeCaption={t("time") || "Time"}
                        dateFormat="HH:mm"
                        timeFormat="HH:mm"
                        className={`w-full bg-gray-50 dark:bg-[#111] rounded-sm h-8 text-xs !pl-8 pr-1 focus:outline-none transition-colors ${hasTimeConflict ? "border border-red-500 text-red-500 focus:border-red-500" : "border border-gray-200 dark:border-gray-800 focus:border-brand-dark text-gray-700 dark:text-gray-300"}`}
                      />
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="bg-red-50 dark:bg-red-900/20 text-red-500 text-[10px] p-2 rounded-sm mb-1 font-medium">
                    {error}
                  </div>
                )}

                <div className="flex gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <button
                    onClick={handleClear}
                    className="flex-1 cursor-pointer py-2 text-xs font-bold  tracking-widest text-gray-500 hover:text-brand-dark dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#262626] border dark:border-gray-800 rounded-sm transition-colors"
                  >
                    {t("clear")}
                  </button>
                  <button
                    onClick={handleApply}
                    disabled={!!error}
                    className="flex-1 cursor-pointer py-2 bg-brand-dark hover:bg-brand-dark/90 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-sm text-xs font-bold  tracking-widest transition-colors"
                  >
                    {t("apply_filter")}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
};
