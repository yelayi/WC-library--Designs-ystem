import React, { useRef, useState } from "react";
import { FileText, Upload } from "lucide-react";
import { cn } from "../utils/cn";
import { radius, type } from "../tokens";
import { Field, type FieldProps } from "./Field";
import { useFieldIds } from "../utils/useFieldIds";

export interface FileUploadProps extends FieldProps {
  /** Called with the chosen files. Validate type/size here; the component does not read files. */
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  /** Text inside the drop area. */
  buttonLabel?: React.ReactNode;
  /** Compact (44 px, fits a form row) or a tall drop zone. */
  variant?: "compact" | "dropzone";
  id?: string;
  className?: string;
}

/** File picker with drag & drop. Fits a form grid in `compact` mode. */
export function FileUpload({
  label,
  hint,
  error,
  required,
  tooltip,
  onFiles,
  accept,
  multiple,
  disabled,
  buttonLabel = "Upload file",
  variant = "compact",
  id,
  className,
}: FileUploadProps) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { controlId, messageId, describedBy } = useFieldIds(
    id,
    !!(error || hint),
  );

  const emit = (list: FileList | null) => {
    if (list && list.length) onFiles(Array.from(list));
  };

  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      tooltip={tooltip}
      htmlFor={controlId}
      messageId={messageId}
      className={className}
    >
      <div
        onDragOver={(e) => {
          if (disabled) return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) emit(e.dataTransfer.files);
        }}
        className={cn(
          "relative flex items-center justify-center gap-2 border border-dashed transition-colors text-gray-600 dark:text-gray-300",
          radius.standard,
          variant === "compact"
            ? "h-11 px-4 text-xs font-bold"
            : "flex-col py-10 px-6 text-sm font-medium text-center",
          dragging
            ? "border-brand-dark bg-brand-secondary/60 dark:bg-brand-medium/10"
            : "border-gray-300 bg-gray-50 hover:bg-gray-100 dark:border-brand-border-gray dark:bg-brand-hover-dark dark:hover:bg-[#222]",
          error && "border-red-500 dark:border-red-500",
          disabled && "opacity-50",
        )}
      >
        <input
          ref={input}
          id={controlId}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => {
            emit(e.target.files);
            e.target.value = "";
          }}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
        />
        <Upload
          size={variant === "compact" ? 14 : 22}
          aria-hidden
          className={variant === "dropzone" ? "text-gray-400 mb-1" : ""}
        />
        <span>{buttonLabel}</span>
        {variant === "dropzone" && accept && (
          <span className={type.caption}>{accept}</span>
        )}
      </div>
    </Field>
  );
}

export interface FileItemProps {
  name: React.ReactNode;
  /** Extra line under the name (size, date…). */
  meta?: React.ReactNode;
  /** Action buttons (use IconButton size="sm"). */
  actions?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

/** A chosen / stored file with its actions (download, preview, delete). Same height as a field. */
export function FileItem({
  name,
  meta,
  actions,
  icon,
  className,
}: FileItemProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 min-h-11 px-3 border bg-brand-secondary/50 border-brand-dark/20 text-brand-dark dark:bg-brand-medium/10 dark:border-brand-medium/30 dark:text-brand-light-green",
        radius.standard,
        className,
      )}
    >
      <span className="flex items-center gap-2 min-w-0">
        {icon ?? <FileText size={14} aria-hidden className="shrink-0" />}
        <span className="min-w-0">
          <span
            className="block text-xs font-bold truncate"
            title={typeof name === "string" ? name : undefined}
          >
            {name}
          </span>
          {meta && (
            <span className={cn(type.caption, "block truncate")}>{meta}</span>
          )}
        </span>
      </span>
      {actions && (
        <span className="flex items-center gap-0.5 shrink-0">{actions}</span>
      )}
    </div>
  );
}
