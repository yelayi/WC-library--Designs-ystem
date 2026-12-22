import React, { useMemo, useEffect } from "react";
import {
  TranslationKeys,
  useTranslation,
} from "../language/LanguageContext";
import { Input, Radio, Select, Toggle } from "./UI";
import { TemplateField } from "./PrintConfiguration";

interface FileRenderProps {
  fieldKey: string;
  config: TemplateField; // config already has json_path inside
  value: any;
  error?: string;
  onChange: (path: string, value: any) => void; // ← matches handleChange
  onBlur: (path: string) => void; // ← matches handleBlur
  disabled?: boolean; // ← needed so memo re-renders on language change
}
const FieldRenderer: React.FC<FileRenderProps> = React.memo(
  ({ fieldKey, config, value, error, onChange, onBlur, disabled }) => {
    const { t} = useTranslation();
    const templateOpts = config.templateOptions || ({} as any);
    const { label, input, validation } = templateOpts;
    const info = templateOpts.info || (config as any)?.info;
    const tooltip = (info as TranslationKeys) || undefined;
    const path = config.json_path;
    const isReadonly = config.readonly;
    const isRequired = validation?.required ?? false;

    const rawOptions = useMemo(()=>(validation?.allowed?.filter((opt: any) => opt.value !== "") ?? [])
      , [validation?.allowed]);
    const selectOptions = useMemo(() => {
      if (rawOptions.length === 1) {
        return rawOptions.map((opt: any) => ({
          label: t(opt.name as TranslationKeys),
          value: opt.value,
        }));
      } else {
        return [
          { label: t("please_select"), value: "" },
          ...rawOptions.map((opt: any) => ({
            label: t(opt.name as TranslationKeys),
            value: opt.value,
          })),
        ];
      }
    }, [rawOptions, t]);

    useEffect(() => {
      if (
        input === "select" &&
        rawOptions.length === 1 &&
        !value &&
        !isReadonly &&
        !disabled
      ) {
        onChange(path, rawOptions[0].value);
      }

      if (
        input === "switch" &&
        (value === undefined || value === "") &&
        !isReadonly &&
        !disabled
      ) {
        onChange(path, "False");
      }
    }, [input, rawOptions, value, isReadonly, disabled, onChange, path]);

    if (isReadonly) {
      let displayValue = value;
      if (input === "checkbox") {
        displayValue = value
          ? t("yes" as TranslationKeys) !== "yes"
            ? t("yes" as TranslationKeys)
            : "Yes"
          : t("no" as TranslationKeys) !== "no"
            ? t("no" as TranslationKeys)
            : "No";
      } else if (input === "select" || input === "radio") {
        const selectedOption = selectOptions.find(
          (opt: any) => String(opt.value) === String(value),
        );
        displayValue =
          selectedOption && selectedOption.value !== ""
            ? selectedOption.label
            : value;
      }

      return (
        <div className="space-y-1.5 flex-1">
          <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest ml-1">
            {t(label as TranslationKeys)}
          </label>
          <div className="w-full bg-gray-50/80 dark:bg-brand-text/30 border border-gray-200/60 dark:border-brand-border-dark/60 rounded-[6px] px-4 h-11 flex items-center text-sm font-medium text-gray-700 dark:text-gray-300 opacity-70 cursor-not-allowed">
            {displayValue !== undefined &&
            displayValue !== null &&
            displayValue !== ""
              ? String(displayValue)
              : "-"}
          </div>
        </div>
      );
    }

    switch (input) {
      case "checkbox":
        return (
          <div className="flex items-center h-full pt-6">
            <Toggle
              id={fieldKey}
              label={t(label as TranslationKeys)}
              enabled={!!value}
              onChange={(_, val) => onChange(path, val)}
              disabled={disabled || isReadonly} // ← readonly disables toggle
              required={isRequired}
              tooltip={tooltip}
            />
          </div>
        );

      case "select":
        return (
          <Select
            label={t(label as TranslationKeys)}
            value={value}
            options={selectOptions}
            onChange={(e) => onChange(path, e.target.value)}
            onBlur={() => onBlur(path)}
            disabled={disabled || isReadonly}
            required={isRequired}
            error={error}
            tooltip={tooltip}
          />
        );

      case "switch": {
        const validOptions = selectOptions.filter(
          (opt: any) => opt.value !== "",
        );
        const trueValue =
          validOptions.find(
            (opt: any) => String(opt.value).toLowerCase() === "true",
          )?.value || "True";
        const falseValue =
          validOptions.find(
            (opt: any) => String(opt.value).toLowerCase() === "false",
          )?.value || "False";

        return (
          <div className="flex items-center h-full pt-6">
            <Toggle
              id={fieldKey}
              label={t(label as TranslationKeys)}
              enabled={String(value) === String(trueValue)}
              onChange={(_, val) =>
                onChange(path, val ? trueValue : falseValue)
              }
              disabled={disabled || isReadonly}
              required={isRequired}
              error={error}
              tooltip={tooltip}
            />
          </div>
        );
        // }
      }
      case "radio": {
        const validOptions = selectOptions.filter(
          (opt: any) => opt.value !== "",
        );
        return (
          <Radio.Group
            id={fieldKey}
            label={t(label as TranslationKeys)}
            value={value}
            options={validOptions}
            onChange={(_, val) => onChange(path, val)}
            error={error}
            required={isRequired}
            disabled={disabled || isReadonly}
            align="horizontal"
            tooltip={tooltip}
          />
        );
      }

      case "number":
      case "text":
      default:
        return (
          <Input
            id={fieldKey}
            label={t(label as TranslationKeys)}
            value={value}
            onChange={(e) => onChange(path, e.target.value)}
            onBlur={() => onBlur(path)}
            error={error}
            disabled={disabled || isReadonly} // ← readonly disables input
            placeholder={
              isReadonly ? "" : `Enter ${t(label as TranslationKeys)}`
            }
            required={isRequired}
            tooltip={tooltip}
          />
        );
    }
  },
);

export default FieldRenderer;
