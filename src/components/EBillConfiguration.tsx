import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../language/LanguageContext";
import { Search } from "lucide-react";
import { Alert, Button, Card, ConfirmDialog, Tabs, cn } from "../design-system";
import { set } from "lodash";
import { useEBillApi } from "./ebill/hooks/useEBillApi";
import {
  BillerSearchResult,
  EBillConfigurationProps,
  EBillData,
  LangType,
  TabType,
} from "./ebill/types/ebill.types";
import {
  EBILL_TABS,
  BASE_DETAIL_FIELD_KEYS,
  ADMIN_DETAIL_FIELD_KEYS,
  FINANCIAL_INTERFACE_FIELD_KEYS,
} from "./ebill/constants/ebill.constants";
import { getBrandingFieldKey } from "./ebill/utils/ebillValidation";
import { useEBillForm, cloneLocalizedEntry } from "./ebill/hooks/useEBillForm";
import { useFinancialInterfaces } from "./ebill/hooks/useFinancialInterfaces";
import { BillerDetailsSection } from "./ebill/sections/BillerDetailsSection";
import { BrandingSection } from "./ebill/sections/BrandingSection";
import { FooterActions } from "./ebill/sections/FooterActions";
import { BillerSearchDialog } from "./ebill/sections/BillerSearchDialog";
import { mapBillerResponseToFormData } from "./ebill/utils/ebillPayloadMapper";
import { useToast } from "./ToastContext";
import { useAuth } from "../contexts/AuthContext";
import useUnsavedChanges from "../hooks/useUnsavedChanges";
import UnsavedChangesModal from "./UnsavedChangesModal";
import { ebillHealthCheck } from "../services/ebillApi";

export const EBillConfiguration: React.FC<EBillConfigurationProps> = ({
  entityId,
  isAdmin = false,
  readOnly = false,
  initialData,
  onCancel,
  onSubmit,
  onFinish,
  mdm_service_id,
  onDirtyChange,
  onSearchBillers,
  onSwitchBiller,
  searchOpen,
  onSearchOpenChange,
}) => {
  const { t, language: activeAppLanguage } = useTranslation();
  const toast = useToast();

  const {
    formData,
    setFormData,
    errors,
    setErrors,
    touchedFields,
    setTouchedFields,
    dirtyFields,
    setDirtyFields,
    activeTab,
    setActiveTab,
    activeLang,
    setActiveLang,
    submitAttempted,
    setSubmitAttempted,
    runValidation,
    getFieldError,
    handleFocus,
    handleInputChange,
    handleBlur,
    handleBrandingTabChange,
  } = useEBillForm(isAdmin);

  const {
    handleFinancialFocus,
    handleFinancialBlur,
    handleFinancialInterfaceChange,
    addFinancialInterface,
    removeFinancialInterface,
  } = useFinancialInterfaces(
    formData,
    setFormData,
    touchedFields,
    setTouchedFields,
    dirtyFields,
    setDirtyFields,
    setErrors,
    getFieldError,
    runValidation,
  );

  const {
    loading,
    initialLoading,
    isEditMode,
    uploadingLogoLang,
    sectors,
    handleLogoFileChange,
    submitForm,
    reloadEBillSettings,
  } = useEBillApi({
    entityId,
    mdm_service_id,
    isAdmin,
    initialData,
    formData,
    setFormData,
    touchedFields,
    setTouchedFields,
    dirtyFields,
    setDirtyFields,
    errors,
    setErrors,
    activeTab,
    setActiveTab,
    activeLang,
    setActiveLang,
    submitAttempted,
    setSubmitAttempted,
    onSubmit,
    onFinish,
  });

  // ─── Search & Switch ──────────────────────────────────────────────────────
  // A biller found by the search is shown read-only in the form. The form state it
  // replaced is kept, so Back restores it (unsaved edits included).
  type FormSnapshot = {
    formData: EBillData;
    errors: typeof errors;
    touchedFields: typeof touchedFields;
    dirtyFields: typeof dirtyFields;
    submitAttempted: boolean;
    activeTab: TabType;
  };
  const [previewBiller, setPreviewBiller] = useState<BillerSearchResult | null>(null);
  const [snapshot, setSnapshot] = useState<FormSnapshot | null>(null);
  const [showSwitchConfirm, setShowSwitchConfirm] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [internalSearchOpen, setInternalSearchOpen] = useState(false);
  const isSearchControlled = searchOpen !== undefined;
  const isSearchOpen = isSearchControlled ? searchOpen : internalSearchOpen;
  const setSearchOpen = (open: boolean) => {
    if (!isSearchControlled) setInternalSearchOpen(open);
    onSearchOpenChange?.(open);
  };

  const clearFormFeedback = () => {
    setErrors({});
    setTouchedFields({});
    setDirtyFields({});
    setSubmitAttempted(false);
  };

  const toFormData = (biller: BillerSearchResult): EBillData => {
    const details = (biller.details ?? {}) as Record<string, any>;
    const mapped = mapBillerResponseToFormData({
      legalName: biller.legalName,
      enterpriseId: biller.enterpriseId,
      sectorIds: biller.sector ? [biller.sector] : undefined,
      ...details,
    });
    return {
      ...mapped,
      sector: mapped.sector || details.sector || biller.sector || "",
      billerId: mapped.billerId ?? biller.billerId,
    };
  };

  const showBiller = (biller: BillerSearchResult) => {
    // Keep the original form only once, even when searching again from a preview.
    if (!previewBiller) {
      setSnapshot({ formData, errors, touchedFields, dirtyFields, submitAttempted, activeTab });
    }
    setFormData(toFormData(biller));
    clearFormFeedback();
    setActiveTab(EBILL_TABS.DETAILS);
    setPreviewBiller(biller);
  };

  const leavePreview = () => {
    if (snapshot) {
      setFormData(snapshot.formData);
      setErrors(snapshot.errors);
      setTouchedFields(snapshot.touchedFields);
      setDirtyFields(snapshot.dirtyFields);
      setSubmitAttempted(snapshot.submitAttempted);
      setActiveTab(snapshot.activeTab);
    }
    setSnapshot(null);
    setPreviewBiller(null);
  };

  const confirmSwitch = async () => {
    if (!previewBiller || !onSwitchBiller) return;
    const biller = previewBiller;
    setSwitching(true);
    try {
      const result = await onSwitchBiller(biller);
      setShowSwitchConfirm(false);
      setSnapshot(null);
      setPreviewBiller(null);
      if (result && typeof result === "object") {
        // The host returned the new active settings: show them as the current biller.
        setFormData(mapBillerResponseToFormData(result, true));
        clearFormFeedback();
      } else {
        await reloadEBillSettings();
      }
      toast.success(t("biller_switched_successfully", { name: biller.legalName }));
    } catch (error) {
      console.error("Failed to switch biller:", error);
      toast.error(t("biller_switch_failed"));
    } finally {
      setSwitching(false);
    }
  };

  const isDirty = useMemo(() => {
    // While a searched biller is shown, the edits waiting behind it still count.
    const fields = previewBiller && snapshot ? snapshot.dirtyFields : dirtyFields;
    return Object.values(fields).some(Boolean);
  }, [dirtyFields, previewBiller, snapshot]);

  useEffect(() => {
    if (onDirtyChange) {
      onDirtyChange(isDirty);
    }
  }, [isDirty, onDirtyChange]);

  const { handleCancel, handleConfirm, requestLeave, showModal } =
    useUnsavedChanges(readOnly ? false : isDirty);
  const { can, loginType } = useAuth();
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isHealth, setIsHealth] = useState<boolean>(false);
  const requiredPermission = isEditMode
    ? loginType === "admin"
      ? "admin.companies.outbound.ebill.edit"
      : "octosuite.settings.outbound.ebill.edit"
    : loginType === "admin"
      ? "admin.companies.outbound.ebill.create"
      : "octosuite.settings.outbound.ebill.create";
  const isEditEbillDisabled =
    readOnly || !can(requiredPermission) || Boolean(previewBiller);

  const handleSubmitClick = () => {
    if (isEditEbillDisabled) return;
    const isError = Object.keys(errors).length > 0;
    if (!isAdmin && isEditMode) {
      if (!isError) {
        setShowConfirmModal(true);
      }
    } else {
      submitForm();
    }
  };

  const handleFinish = () => {
    setShowConfirmModal(false);
    submitForm();
  };

  const healthCheck = async () => {
    try {
      const res = await ebillHealthCheck();
      console.log("health res", res);
      if (res?.status === 200) {
        setIsHealth(false);
      } else {
        setIsHealth(true);
      }
    } catch (error) {
      console.error("health check error", error);
      setIsHealth(true);
    }
  };

  useEffect(() => {
    healthCheck();
  }, []);

  const isFieldInteracted = (fieldKey: string) =>
    Boolean(
      touchedFields[fieldKey] || dirtyFields[fieldKey] || submitAttempted,
    );

  const shouldShowFieldError = (fieldKey: string) =>
    Boolean(errors[fieldKey] && isFieldInteracted(fieldKey));

  // Handles updates to branding fields and specifically validates them based on language
  const handleBrandingChange = (
    lang: LangType,
    fieldPath: string,
    value: string,
  ) => {
    // Deep clone the existing localized data and update the specific field
    const updatedLocalizedData = {
      ...formData.localizedData,
      [lang]: set(
        cloneLocalizedEntry(formData.localizedData[lang]),
        fieldPath,
        value,
      ),
    };
    const updatedFormData = {
      ...formData,
      localizedData: updatedLocalizedData,
    };
    const fieldKey = getBrandingFieldKey(lang, fieldPath);
    const updatedDirtyFields = { ...dirtyFields, [fieldKey]: true };

    setFormData(updatedFormData);
    setDirtyFields((prev) => ({ ...prev, [fieldKey]: true }));
    const fieldError = getFieldError(
      updatedFormData,
      fieldPath,
      lang,
      touchedFields,
      updatedDirtyFields,
    );
    setErrors((prev) => {
      const nextErrors = { ...prev };
      if (fieldError) nextErrors[fieldKey] = fieldError;
      else delete nextErrors[fieldKey];
      return nextErrors;
    });
  };

  const handleBrandingBlur = (lang: LangType, fieldPath: string) => {
    const fieldKey = getBrandingFieldKey(lang, fieldPath);
    const updatedTouchedFields = { ...touchedFields, [fieldKey]: true };
    setTouchedFields((prev) => ({ ...prev, [fieldKey]: true }));
    const fieldError = getFieldError(
      formData,
      fieldPath,
      lang,
      updatedTouchedFields,
      dirtyFields,
    );
    setErrors((prev) => {
      const nextErrors = { ...prev };
      if (fieldError) nextErrors[fieldKey] = fieldError;
      else delete nextErrors[fieldKey];
      return nextErrors;
    });
  };

  // Proceeds to next tab (branding) after fully validating the current details tab
  const handleSaveDetailsNext = () => {
    // Gather all fields that need to be touched for validation on this tab
    const adminFields = isAdmin ? [...ADMIN_DETAIL_FIELD_KEYS] : [];
    const allFieldsInDetailsTab = [...BASE_DETAIL_FIELD_KEYS, ...adminFields];
    const accountFields = formData.accounts.flatMap((_, index) =>
      FINANCIAL_INTERFACE_FIELD_KEYS.map((key) => `${key}_${index}`),
    );
    const allFieldsToTouch = [...allFieldsInDetailsTab, ...accountFields];
    const newTouchedState = allFieldsToTouch.reduce(
      (acc, field) => {
        acc[field] = true;
        return acc;
      },
      {} as Record<string, boolean>,
    );
    setTouchedFields((prev) => ({ ...prev, ...newTouchedState }));
    setSubmitAttempted(true);

    // Temporarily set activeTab to DETAILS for full validation of this tab
    const isValid = runValidation(
      formData,
      EBILL_TABS.DETAILS,
      activeLang,
      { ...touchedFields, ...newTouchedState },
      dirtyFields,
      true,
    );

    if (isValid) {
      setActiveTab(EBILL_TABS.BRANDING);
    }
  };

  const goBack = () => {
    requestLeave(() => {
      if (onCancel) onCancel();
    });
  };

  // const onUploadLogo = async () => {
  //   // Logo upload is now handled inside LogoUploader component
  // };

  const tabs = [
    { id: EBILL_TABS.DETAILS, label: t("biller_details") },
    { id: EBILL_TABS.BRANDING, label: t("branding") },
  ];

  return (
    // Capped and centred so the form stays readable on wide screens (the financial row stays on one line).
    <div className={cn("w-full max-w-[1200px] mx-auto", initialLoading && "skeleton-active")}>
      {onSearchBillers && !isSearchControlled && (
        <div className="flex justify-end mb-4">
          <Button
            leftIcon={<Search size={15} aria-hidden />}
            onClick={() => setSearchOpen(true)}
          >
            {t("search_and_switch")}
          </Button>
        </div>
      )}
      {isHealth && (
        <Alert tone="danger" className="my-5">
          {t("health_message")}
        </Alert>
      )}
      <Card padding="none" className="overflow-hidden">
        <Tabs
          variant="enclosed"
          items={tabs}
          value={activeTab}
          onChange={(tab) => setActiveTab(tab as TabType)}
          aria-label={t("ebill_configuration")}
        />

        <div className="xl:p-10 lg:p-8 p-5 min-h-[500px]">
          {activeTab === EBILL_TABS.DETAILS ? (
            <BillerDetailsSection
              formData={formData}
              errors={errors}
              shouldShowFieldError={shouldShowFieldError}
              handleInputChange={handleInputChange}
              handleFocus={handleFocus}
              handleBlur={handleBlur}
              loading={loading}
              isAdmin={isAdmin}
              sectors={sectors}
              activeAppLanguage={activeAppLanguage}
              handleFinancialInterfaceChange={handleFinancialInterfaceChange}
              handleFinancialFocus={handleFinancialFocus}
              handleFinancialBlur={handleFinancialBlur}
              addFinancialInterface={addFinancialInterface}
              removeFinancialInterface={removeFinancialInterface}
              isEditEbillDisabled={isEditEbillDisabled}
            />
          ) : (
            <BrandingSection
              formData={formData}
              activeLang={activeLang}
              handleBrandingTabChange={handleBrandingTabChange}
              uploadingLogoLang={uploadingLogoLang}
              handleLogoFileChange={handleLogoFileChange}
              handleBrandingChange={handleBrandingChange}
              handleBrandingBlur={handleBrandingBlur}
              errors={errors}
              shouldShowFieldError={shouldShowFieldError}
              loading={loading}
              isEditEbillDisabled={isEditEbillDisabled}
            />
          )}
        </div>
        <FooterActions
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          loading={loading}
          isEditMode={isEditMode}
          goBack={goBack}
          isAdmin={isAdmin}
          handleSaveDetailsNext={handleSaveDetailsNext}
          submitForm={handleSubmitClick}
          isEditEbillDisabled={isEditEbillDisabled}
          preview={
            previewBiller
              ? {
                  onBack: leavePreview,
                  onActivate: onSwitchBiller
                    ? () => setShowSwitchConfirm(true)
                    : undefined,
                  busy: switching,
                }
              : undefined
          }
        />
      </Card>

      {onSearchBillers && (
        <BillerSearchDialog
          open={isSearchOpen}
          onClose={() => setSearchOpen(false)}
          onSearch={onSearchBillers}
          onSelect={showBiller}
        />
      )}
      <ConfirmDialog
        open={showSwitchConfirm}
        tone="brand"
        title={t("switch_active_biller_title")}
        heading={t("switch_active_biller_title")}
        description={t("switch_active_biller_message", {
          name: previewBiller?.legalName ?? "",
        })}
        cancelLabel={t("cancel")}
        confirmLabel={t("yes_switch")}
        loading={switching}
        onCancel={() => setShowSwitchConfirm(false)}
        onConfirm={confirmSwitch}
      />

      <ConfirmDialog
        open={showConfirmModal}
        tone="warning"
        title={t("confirm_updates")}
        description={t("ebill_user_warning")}
        cancelLabel={t("cancel")}
        confirmLabel={t("save_and_finish")}
        loading={loading}
        onCancel={() => setShowConfirmModal(false)}
        onConfirm={handleFinish}
      />
      <UnsavedChangesModal
        open={showModal}
        onCancel={handleCancel}
        onConfirm={handleConfirm}
      />
    </div>
  );
};

export default EBillConfiguration;
