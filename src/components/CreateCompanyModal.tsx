// SPDX-License-Identifier: MIT
/*
 * Copyright (c) 2024, iO-Market
 */
import React, { useState, useMemo, useEffect } from "react";
import { Modal, Button, Input, Select } from "./UI";
import { UnsavedChangesModal } from "./UnsavedChangesModal";
import { useUnsavedChanges } from "../hooks/useUnsavedChanges";
import { useTranslation } from "../language/LanguageContext";
import { toast } from "./ToastContext";
import { AxiosError } from "axios";
import {
  createCompany as defaultCreateCompany,
  updateCompany as defaultUpdateCompany,
  NewCompanyForm,
} from "../services/endpoints/cdm";
import {
  required,
  email,
  minLength,
  maxLength,
  pattern,
  validate,
  validateField,
  ValidationSchema,
} from "../utils/validationRules";

export interface CreateCompanyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (newCompany: NewCompanyForm) => void;
  createCompanyFn?: (formData: NewCompanyForm) => Promise<any>;
  updateCompanyFn?: (
    formData: NewCompanyForm,
    companyId?: string,
  ) => Promise<any>;
  initialData?: Partial<NewCompanyForm> | null;
  companyId?: string;
  isEdit?: boolean;
  title?: string;
  t?: (key: string, variables?: any) => string;
  toast?: {
    success: (msg: string) => void;
    error: (msg: string) => void;
  };
}

const initialCompanyForm: NewCompanyForm = {
  customerName1: "",
  customerName2: "",
  taxNumber: "",
  streetName: "",
  ordinalNumber: 1,
  streetPostalCode: "",
  cityName: "",
  countryCode: "",
  emailAddress: "",
  phoneNumber: "",
};

export const CreateCompanyModal: React.FC<CreateCompanyModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  createCompanyFn,
  updateCompanyFn,
  initialData,
  companyId,
  isEdit,
  title,
  t: customT,
  toast: customToast,
}) => {
  const { t: defaultT } = useTranslation();
  const t = customT || defaultT;
  const activeToast = customToast || toast;
  const isEditMode = Boolean(isEdit || companyId || initialData);

  const validationSchema = useMemo<ValidationSchema<NewCompanyForm>>(
    () => ({
      customerName1: [required(t("company_name_required")), maxLength(255)],
      customerName2: [required(t("legal_form_required"))],
      taxNumber: [
        required(t("tax_number_required")),
        pattern(/^CHE-\d{3}\.\d{3}\.\d{3}$/, t("tax_number_format_invalid")),
      ],
      streetName: [required(t("street_name_required")), maxLength(255)],
      streetPostalCode: [
        required(t("postal_code_required")),
        pattern(/^[A-Za-z0-9 -]+$/, t("invalid_postal_code_format")),
        minLength(3),
        maxLength(10),
      ],
      cityName: [required(t("city_required"))],
      countryCode: [
        required(t("country_code_required")),
        pattern(/^[A-Z]{2}$/, t("country_code_format_invalid")),
      ],
      emailAddress: [
        required(t("email_required")),
        email(t("invalid_email_format")),
      ],
      phoneNumber: [
        required(t("phone_number_required")),
        pattern(/^\+?(?=.*[0-9])[- ()0-9]+$/, t("invalid_phone_number_format")),
        minLength(7),
        maxLength(30),
      ],
    }),
    [t],
  );

  const initialDataKey = JSON.stringify(initialData ?? null);
  const baseFormValues = useMemo<NewCompanyForm>(
    () => ({
      ...initialCompanyForm,
      ...(initialData || {}),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [initialDataKey],
  );

  const [newCompany, setNewCompany] =
    useState<NewCompanyForm>(baseFormValues);
  const [newCompanyErrors, setNewCompanyErrors] = useState<
    Partial<Record<keyof NewCompanyForm, string>>
  >({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setNewCompany(baseFormValues);
      setNewCompanyErrors({});
    }
  }, [isOpen, baseFormValues, companyId]);

  const isCompanyFormDirty = useMemo(() => {
    if (!isOpen) return false;
    return Object.keys(baseFormValues).some(
      (key) =>
        newCompany[key as keyof NewCompanyForm] !==
        baseFormValues[key as keyof NewCompanyForm],
    );
  }, [newCompany, isOpen, baseFormValues]);

  const {
    showModal: showUnsavedModal,
    requestLeave: requestCloseModal,
    handleCancel: handleKeepEditingCompany,
    handleConfirm: handleDiscardCompany,
  } = useUnsavedChanges(isCompanyFormDirty);

  const handleNewCompanyChange = <Field extends keyof NewCompanyForm>(
    field: Field,
    value: NewCompanyForm[Field],
  ) => {
    const updatedCompany: NewCompanyForm = { ...newCompany, [field]: value };
    setNewCompany(updatedCompany);
    setNewCompanyErrors((prev) => {
      const next = { ...prev };
      const error = validateField(field, updatedCompany, validationSchema);
      if (error) {
        next[field] = error;
      } else {
        delete next[field];
      }
      return next;
    });
  };

  const handleNewCompanyBlur = (field: keyof NewCompanyForm) => {
    const error = validateField(field, newCompany, validationSchema);
    setNewCompanyErrors((prev) => {
      const next = { ...prev };
      if (error) {
        next[field] = error;
      } else {
        delete next[field];
      }
      return next;
    });
  };

  const handleCloseAddModal = () => {
    requestCloseModal(() => {
      onClose();
      setNewCompanyErrors({});
      setNewCompany(initialCompanyForm);
    });
  };

  const getNewCompanyInputClassName = (
    field: keyof NewCompanyForm,
    className = "",
  ) => {
    const errorClassName = newCompanyErrors[field]
      ? "border-red-500 focus:border-red-500 focus:ring-red-500/10"
      : "";
    return `${errorClassName} ${className}`.trim();
  };

  const renderNewCompanyError = (field: keyof NewCompanyForm) => {
    if (newCompanyErrors[field]) {
      return (
        <div className="min-h-[16px]">
          <p className="text-[10px] font-semibold text-red-500 ml-1">
            {newCompanyErrors[field]}
          </p>
        </div>
      );
    }
    return null;
  };

  const handleAddCompany = async () => {
    const { errors, isValid } = validate(newCompany, validationSchema);
    if (!isValid) {
      setNewCompanyErrors(errors);
      return;
    }

    setIsSubmitting(true);
    try {
      if (isEditMode) {
        if (updateCompanyFn) {
          await updateCompanyFn(newCompany, companyId);
        } else {
          await defaultUpdateCompany(newCompany, companyId);
        }
      } else {
        if (createCompanyFn) {
          await createCompanyFn(newCompany);
        } else {
          await defaultCreateCompany(newCompany);
        }
      }

      onSuccess?.(newCompany);
      onClose();
      setNewCompany(initialCompanyForm);
      setNewCompanyErrors({});
      activeToast.success(
        isEditMode
          ? t("company_updated_successfully", {
              companyName: newCompany.customerName1,
            }) || "Company updated successfully"
          : t("company_created_successfully", {
              companyName: newCompany.customerName1,
            }),
      );
    } catch (err: any) {
      const defaultMessage = isEditMode
        ? t("failed_to_update_company") || "Failed to update company."
        : t("failed_to_create_company") || "Failed to create company.";

      if (err instanceof AxiosError) {
        const response = err.response?.data;
        const detail = response?.detail;

        const message = detail?.message
          ? t(detail.message as any)
          : response?.message
            ? t(response.message as any)
            : (Array.isArray(detail) && detail[0]?.msg) ? t(detail[0]?.msg as any) : defaultMessage;
        activeToast.error(message as string);
      } else {
        activeToast.error(err?.message || defaultMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleCloseAddModal}
        title={title}
        maxWidth="max-w-2xl"
        footer={
          <>
            <Button variant="outline" onClick={handleCloseAddModal}>
              {t("cancel")}
            </Button>
            <Button onClick={handleAddCompany} disabled={isSubmitting}>
              {isSubmitting ? `${t("saving")}` : t("save")}
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-8">
          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div className="space-y-1.5">
                  <label
                    htmlFor="customerName1"
                    className="text-[10px] font-bold text-gray-500 dark:text-gray-400 tracking-widest ml-1"
                  >
                    {t("customer_name_1")} *
                  </label>
                  <Input
                    id="customerName1"
                    value={newCompany.customerName1}
                    onChange={(e) =>
                      handleNewCompanyChange("customerName1", e.target.value)
                    }
                    onBlur={() => handleNewCompanyBlur("customerName1")}
                    className={getNewCompanyInputClassName("customerName1")}
                    placeholder="e.g. Acme"
                    maxLength={100}
                    required
                  />
                  {renderNewCompanyError("customerName1")}
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="customerName2"
                    className="text-[10px] font-bold text-gray-500 dark:text-gray-400 tracking-widest ml-1"
                  >
                    {t("customer_name_2")} *
                  </label>
                  <Select
                    id="customerName2"
                    value={newCompany.customerName2}
                    onChange={(e) =>
                      handleNewCompanyChange("customerName2", e.target.value)
                    }
                    onBlur={() => handleNewCompanyBlur("customerName2")}
                    className={getNewCompanyInputClassName("customerName2")}
                    required
                  >
                    <option value="" disabled>
                      {t("please_select")}
                    </option>
                    <option value="sole_proprietorship">
                      {t("sole_proprietorship")}
                    </option>
                    <option value="GmbH">{t("GmbH")}</option>
                    <option value="AG">{t("AG")}</option>
                    <option value="partnership">{t("partnership")}</option>
                    <option value="association">{t("association")}</option>
                    <option value="foundation">{t("foundation")}</option>
                  </Select>
                  {renderNewCompanyError("customerName2")}
                </div>
              </div>
              <div className="space-y-1.5 pt-1">
                <label
                  htmlFor="taxNumber"
                  className="text-[10px] font-bold text-gray-500 dark:text-gray-400 tracking-widest ml-1"
                >
                  {t("tax_number")} *
                </label>
                <Input
                  id="taxNumber"
                  value={newCompany.taxNumber}
                  onChange={(e) =>
                    handleNewCompanyChange("taxNumber", e.target.value)
                  }
                  onBlur={() => handleNewCompanyBlur("taxNumber")}
                  className={getNewCompanyInputClassName("taxNumber")}
                  placeholder={t("placeholder_tax_number")}
                  maxLength={15}
                  required
                />
                {renderNewCompanyError("taxNumber")}
              </div>
            </div>
            <div className="space-y-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div className="space-y-1">
                  <label
                    htmlFor="streetName"
                    className="text-[10px] font-bold text-gray-500 dark:text-gray-400 tracking-widest ml-1"
                  >
                    {t("street_name")} *
                  </label>
                  <Input
                    id="streetName"
                    value={newCompany.streetName}
                    onChange={(e) =>
                      handleNewCompanyChange("streetName", e.target.value)
                    }
                    onBlur={() => handleNewCompanyBlur("streetName")}
                    className={getNewCompanyInputClassName("streetName")}
                    placeholder={t("placeholder_street")}
                    maxLength={255}
                    required
                  />
                  {renderNewCompanyError("streetName")}
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="streetPostalCode"
                    className="text-[10px] font-bold text-gray-500 dark:text-gray-400 tracking-widest ml-1"
                  >
                    {t("postal_code")} *
                  </label>
                  <Input
                    id="streetPostalCode"
                    value={newCompany.streetPostalCode}
                    onChange={(e) =>
                      handleNewCompanyChange("streetPostalCode", e.target.value)
                    }
                    onBlur={() => handleNewCompanyBlur("streetPostalCode")}
                    className={getNewCompanyInputClassName("streetPostalCode")}
                    placeholder={t("placeholder_postal_code")}
                    minLength={3}
                    maxLength={10}
                    required
                  />
                  {renderNewCompanyError("streetPostalCode")}
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="cityName"
                    className="text-[10px] font-bold text-gray-500 dark:text-gray-400 tracking-widest ml-1"
                  >
                    {t("city_name")} *
                  </label>
                  <Input
                    id="cityName"
                    value={newCompany.cityName}
                    onChange={(e) =>
                      handleNewCompanyChange("cityName", e.target.value)
                    }
                    onBlur={() => handleNewCompanyBlur("cityName")}
                    className={getNewCompanyInputClassName("cityName")}
                    placeholder={t("city_name")}
                    required
                  />
                  {renderNewCompanyError("cityName")}
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="countryCode"
                    className="text-[10px] font-bold text-gray-500 dark:text-gray-400 tracking-widest ml-1"
                  >
                    {t("country_code")} *
                  </label>
                  <Input
                    id="countryCode"
                    value={newCompany.countryCode}
                    onChange={(e) =>
                      handleNewCompanyChange("countryCode", e.target.value)
                    }
                    onBlur={() => handleNewCompanyBlur("countryCode")}
                    className={getNewCompanyInputClassName("countryCode")}
                    placeholder={t("placeholder_country_code")}
                    minLength={2}
                    maxLength={2}
                    required
                  />
                  {renderNewCompanyError("countryCode")}
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div className="space-y-1">
                  <label
                    className="text-[10px] font-bold text-gray-500 dark:text-gray-400 tracking-widest ml-1"
                    htmlFor="emailAddress"
                  >
                    {t("email_address")} *
                  </label>
                  <Input
                    type="email"
                    id="emailAddress"
                    value={newCompany.emailAddress}
                    onChange={(e) =>
                      handleNewCompanyChange("emailAddress", e.target.value)
                    }
                    onBlur={() => handleNewCompanyBlur("emailAddress")}
                    className={getNewCompanyInputClassName("emailAddress")}
                    placeholder={t("placeholder_email")}
                    required
                  />
                  {renderNewCompanyError("emailAddress")}
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="phoneNumber"
                    className="text-[10px] font-bold text-gray-500 dark:text-gray-400 tracking-widest ml-1"
                  >
                    {t("phone_number")} *
                  </label>
                  <Input
                    type="tel"
                    id="phoneNumber"
                    value={newCompany.phoneNumber}
                    onChange={(e) =>
                      handleNewCompanyChange("phoneNumber", e.target.value)
                    }
                    onBlur={() => handleNewCompanyBlur("phoneNumber")}
                    className={getNewCompanyInputClassName("phoneNumber")}
                    placeholder={t("placeholder_phone")}
                    minLength={7}
                    maxLength={15}
                    required
                  />
                  {renderNewCompanyError("phoneNumber")}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {/* Unsaved changes confirmation modal for company creation */}
      <UnsavedChangesModal
        open={showUnsavedModal}
        onCancel={handleKeepEditingCompany}
        onConfirm={handleDiscardCompany}
      />
    </>
  );
};

export default CreateCompanyModal;
