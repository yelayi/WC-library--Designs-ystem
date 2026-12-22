// SPDX-License-Identifier: MIT
/*
 * Copyright (c) 2024, iO-Market
 */

/**
 * Legacy UI primitives — kept for backwards compatibility.
 *
 * Every export and prop here works exactly as before, but the look now comes from
 * the design system (src/design-system). Existing modules get the new style without
 * code changes.
 *
 * For new code, import from "../design-system" instead. See src/design-system/README.md
 * for the mapping (e.g. Toggle → Switch, CustomSelect → Combobox, Modal isOpen → open).
 */
import React, { useState, useRef } from "react";
import { createPortal } from "react-dom";
import { TranslationKeys, useTranslation } from "../language/LanguageContext";
import {
  cn,
  radius,
  tw,
  Button as DsButton,
  Card as DsCard,
  Combobox,
  FieldLabel,
  FieldMessage,
  InfoTooltip as DsInfoTooltip,
  Input as DsInput,
  Modal as DsModal,
  PageHeader as DsPageHeader,
  Select as DsSelect,
  SelectionCard as DsSelectionCard,
  Spinner as DsSpinner,
  Switch,
  Table as DsTable,
  Tbody as DsTbody,
  Td as DsTd,
  Th as DsTh,
  Thead as DsThead,
  Tr as DsTr,
} from "../design-system";

/* -------------------------------------------------------------------- Card */

interface CardProps {
  children: React.ReactNode;
  className?: string;
  variant?: "white" | "dark" | "glass";
  onClick?: React.MouseEventHandler<HTMLDivElement>;
  overflowHidden?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = "",
  variant = "white",
  onClick,
  overflowHidden = false,
}) => {
  const variants = {
    white: "",
    dark: "bg-brand-card-dark text-white border-brand-border-dark",
    glass: "bg-white/90 backdrop-blur-md",
  };
  return (
    <DsCard
      padding="none"
      interactive={!!onClick}
      onClick={onClick}
      className={cn(
        variants[variant],
        overflowHidden && "overflow-hidden",
        className,
      )}
    >
      {children}
    </DsCard>
  );
};

/* ------------------------------------------------------------------ Button */

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
}

export const Button: React.FC<ButtonProps> = ({ type, ...props }) => (
  // Legacy buttons had no default type, i.e. the browser default "submit". Keep that.
  <DsButton type={type ?? "submit"} {...props} />
);

/* ------------------------------------------------------------------ Toggle */

export const Toggle: React.FC<{
  label: string;
  id: string;
  enabled: boolean;
  onChange: (id: string, v: boolean) => void;
  error?: string;
  className?: string;
  disabled?: boolean;
  required?: boolean;
  tooltip?: TranslationKeys;
}> = ({
  id,
  label,
  enabled,
  onChange,
  error,
  disabled,
  required,
  tooltip,
  className = "",
}) => {
  const { t } = useTranslation();
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="flex items-center gap-5">
        {label && (
          <FieldLabel
            htmlFor={`toggle-${id}`}
            required={required}
            invalid={!!error}
            tooltip={tooltip ? t(tooltip as TranslationKeys) : undefined}
          >
            {label}
          </FieldLabel>
        )}
        <Switch
          id={`toggle-${id}`}
          legacyButtonRole
          checked={enabled}
          disabled={disabled}
          error={undefined}
          onCheckedChange={(v) => onChange(id, v)}
        />
      </div>
      <FieldMessage error={error} />
    </div>
  );
};

/* ------------------------------------------------------------------- Radio */

interface RadioProps {
  label: string;
  checked: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
  disabled?: boolean;
}

interface RadioGroupProps {
  id: string;
  label: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (id: string, value: string) => void;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  align?: "horizontal" | "vertical";
  tooltip?: TranslationKeys;
}

/** Legacy group: options stay <button> elements (existing tests and callers rely on that). */
const RadioGroup: React.FC<RadioGroupProps> = ({
  id,
  label,
  value,
  options,
  onChange,
  error,
  disabled,
  required,
  tooltip,
  align = "horizontal",
}) => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel
        required={required}
        invalid={!!error}
        tooltip={tooltip ? t(tooltip as TranslationKeys) : undefined}
      >
        {label}
      </FieldLabel>
      <div
        className={cn(
          "flex p-4 border bg-brand-light dark:bg-brand-hover-dark",
          radius.standard,
          align === "horizontal"
            ? "flex-wrap items-center gap-x-6 gap-y-3"
            : "flex-col gap-3",
          error
            ? "border-red-500"
            : "border-gray-200 dark:border-brand-border-dark",
          disabled && "opacity-50 pointer-events-none",
        )}
      >
        {options.map((opt) => (
          <Radio
            key={opt.value}
            label={opt.label}
            checked={value === opt.value}
            onClick={() => onChange(id, opt.value)}
          />
        ))}
      </div>
      <FieldMessage error={error} />
    </div>
  );
};

/** Stand-alone radio rendered as a button (legacy API: onClick, not onChange). */
export const Radio: React.FC<RadioProps> & {
  Group: React.FC<RadioGroupProps>;
} = ({ label, checked, onClick, icon, disabled }) => (
  <button
    type="button"
    aria-pressed={checked}
    onClick={onClick}
    disabled={disabled}
    className={cn(
      "flex items-center gap-3 group cursor-pointer",
      tw.focusRing,
      disabled && "opacity-50 cursor-not-allowed pointer-events-none",
    )}
  >
    <span
      aria-hidden
      className={cn(
        "w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors",
        checked
          ? "border-brand-dark"
          : "border-gray-300 bg-white dark:border-[#3E3E3E] dark:bg-[#1B1B1B] group-hover:border-gray-400",
      )}
    >
      {checked && <span className="w-2 h-2 rounded-full bg-brand-dark" />}
    </span>
    <span
      className={cn(
        "text-sm font-medium flex items-center gap-2",
        checked
          ? "text-brand-text dark:text-white"
          : "text-gray-600 dark:text-gray-400",
      )}
    >
      {label}
      {icon}
    </span>
  </button>
);

Radio.Group = RadioGroup;

/* ----------------------------------------------------------- SelectionCard */

export const SelectionCard: React.FC<{
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}> = ({ selected, onClick, children, className = "" }) => (
  <DsSelectionCard
    selected={selected}
    onClick={onClick}
    indicator="radio"
    layout="inline"
    className={cn("min-w-[200px] justify-center", className)}
  >
    <span className="text-xs font-bold tracking-wider">{children}</span>
  </DsSelectionCard>
);

/* ------------------------------------------------------------ CustomSelect */

export type CustomSelectOption =
  string | { label: string; value: string | number };

export interface CustomSelectProps {
  label?: string;
  value?: string | number;
  options: CustomSelectOption[];
  onSelect: (val: string) => void;
  placeholder?: string;
  className?: string;
  size?: "sm" | "md";
  disabled?: boolean;
  rightElement?: React.ReactNode;
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  label,
  value,
  options,
  onSelect,
  placeholder,
  className = "",
  size = "md",
  disabled = false,
  rightElement,
}) => (
  <Combobox
    label={label}
    value={value}
    options={options || []}
    onChange={onSelect}
    placeholder={placeholder}
    disabled={disabled}
    rightElement={rightElement}
    size={size}
    className={className}
    // The small variant is used in dense toolbars: keep its original compact height.
    triggerClassName={size === "sm" ? "h-7 px-2 text-[10px]" : undefined}
  />
);

/* ------------------------------------------------------------------ Select */

export const Select: React.FC<
  React.SelectHTMLAttributes<HTMLSelectElement> & {
    label?: string;
    error?: string;
    required?: boolean;
    options?: { label: string; value: string }[];
    tooltip?: TranslationKeys;
  }
> = ({
  label,
  error,
  required,
  options,
  tooltip,
  className,
  size: _size,
  ...props
}) => {
  const { t } = useTranslation();
  return (
    <DsSelect
      label={label}
      error={error}
      required={required}
      options={options}
      tooltip={tooltip ? t(tooltip as TranslationKeys) : undefined}
      containerClassName="flex-1"
      className={cn("autofill-override", className)}
      {...props}
    />
  );
};

/* -------------------------------------------------------------- PageHeader */

interface BreadcrumbItem {
  label: string;
  path?: string;
  active?: boolean;
}

interface PageHeaderProps {
  title: string;
  breadcrumbs: BreadcrumbItem[];
  actions?: React.ReactNode;
  onBack?: () => void;
  onNavigate?: (path: string) => void;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  breadcrumbs,
  actions,
  onBack,
  onNavigate,
}) => {
  const { t } = useTranslation();
  return (
    <DsPageHeader
      className="mb-8"
      title={title}
      actions={actions}
      onBack={onBack}
      backLabel={t("go_back_admin")}
      breadcrumbs={breadcrumbs.map((c) => ({
        label: c.label,
        onClick: c.path && onNavigate ? () => onNavigate(c.path!) : undefined,
      }))}
    />
  );
};

/* ------------------------------------------------------------------ Table */

export const Table: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => (
  <DsTable className={className}>{children}</DsTable>
);

export const Thead: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => (
  <DsThead className={className}>{children}</DsThead>
);

export const Tbody: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => (
  <DsTbody className={className}>{children}</DsTbody>
);

export const Tr: React.FC<{
  children: React.ReactNode;
  className?: string;
  isHeader?: boolean;
  onClick?: React.MouseEventHandler<HTMLTableRowElement>;
}> = ({ children, className = "", isHeader = false, onClick }) => (
  <DsTr
    onClick={onClick}
    interactive={!!onClick}
    className={cn(
      isHeader && "hover:bg-transparent dark:hover:bg-transparent",
      className,
    )}
  >
    {children}
  </DsTr>
);

export const Th: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => (
  <DsTh className={className}>{children}</DsTh>
);

export const Td: React.FC<React.TdHTMLAttributes<HTMLTableDataCellElement>> = ({
  children,
  className = "",
  ...props
}) => (
  <DsTd className={className} {...props}>
    {children}
  </DsTd>
);

/* ------------------------------------------------------------------ Badge */

/** Styling shell: callers pass their own colour classes (or `color` for a solid fill). */
export const Badge: React.FC<{
  children: React.ReactNode;
  className?: string;
  color?: string;
}> = ({ children, className = "", color }) => (
  <div
    className={cn(
      "px-2.5 py-1 flex items-center justify-center shrink-0 text-[10px] font-bold tracking-wider",
      radius.tiny,
      className,
    )}
    style={color ? { backgroundColor: color, color: "white" } : {}}
  >
    {children}
  </div>
);

/* ------------------------------------------------------------------ Input */

export const Input: React.FC<
  React.InputHTMLAttributes<HTMLInputElement> & {
    label?: string;
    error?: string;
    required?: boolean;
    tooltip?: TranslationKeys;
  }
> = ({ label, error, required, tooltip, className, size: _size, ...props }) => {
  const { t } = useTranslation();
  return (
    <DsInput
      label={label}
      error={error}
      required={required}
      tooltip={tooltip ? t(tooltip as TranslationKeys) : undefined}
      containerClassName="flex-1"
      className={cn("autofill-override no-spin-button", className)}
      {...props}
    />
  );
};

/* ------------------------------------------------------------------ Modal */

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
  maxWidthClass?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  maxWidth,
  maxWidthClass = "max-w-lg",
}) => {
  const { t } = useTranslation();
  return (
    <DsModal
      open={isOpen}
      onClose={onClose}
      title={title}
      footer={footer}
      closeLabel={t("close")}
      portal={false}
      className={maxWidth || maxWidthClass}
      bodyClassName="p-6"
    >
      {children}
    </DsModal>
  );
};

/* ------------------------------------------------------------- InfoTooltip */

export const InfoTooltip = ({ text }: { text: string }) => (
  <DsInfoTooltip content={text} />
);

/* ---------------------------------------------------------------- Spinner */

export const Spinner: React.FC<{
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}> = ({ size = "md", className = "" }) => (
  <DsSpinner size={size} label="loading" className={className} />
);

/* ---------------------------------------------------------- PortalTooltip */

/** Rich tooltip (any content) rendered in a portal above the trigger. */
export const PortalTooltip: React.FC<{
  content: React.ReactNode;
  children: React.ReactElement;
}> = ({ content, children }) => {
  const [show, setShow] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLElement>(null);

  const handleMouseEnter = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setCoords({ top: rect.top - 10, left: rect.left + rect.width / 2 });
    }
    setShow(true);
  };

  const child = React.Children.only(children) as React.ReactElement<any>;
  const clonedChild = React.cloneElement(child, {
    ref: triggerRef,
    onMouseEnter: (e: React.MouseEvent) => {
      if (child.props.onMouseEnter) child.props.onMouseEnter(e);
      handleMouseEnter();
    },
    onMouseLeave: (e: React.MouseEvent) => {
      if (child.props.onMouseLeave) child.props.onMouseLeave(e);
      setShow(false);
    },
  });

  return (
    <>
      {clonedChild}
      {show &&
        createPortal(
          <div
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              transform: "translate(-50%, -100%)",
              zIndex: 99999,
            }}
            className={cn(
              "w-max max-w-[400px] p-4 text-left flex flex-col gap-2.5 pointer-events-none shadow-xl ds-pop",
              radius.standard,
              tw.surface,
              "dark:bg-brand-hover-dark dark:border-brand-border-gray",
            )}
          >
            {content}
          </div>,
          document.body,
        )}
    </>
  );
};
