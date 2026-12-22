import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "../../../language/LanguageContext";
import { useToast } from "../../ToastContext";
import { ebillService } from "../services/ebill.service";
import { Sector, EBillAssetUploadResponse } from "../../../services/ebill";
import {
  EBillData,
  TabType,
  LangType,
  BillerApiPayload,
  EBillSettingsResponseItem,
} from "../types/ebill.types";
import {
  EBILL_TABS,
  languageTabs,
  langToApiCode,
  EBILL_CHANNEL_TYPE,
  DEFAULT_UPLOAD_LOGO_ERROR,
  DEFAULT_SAVE_EBILL_SETTINGS_ERROR,
  brandingFieldPaths,
  BASE_DETAIL_FIELD_KEYS,
  ADMIN_DETAIL_FIELD_KEYS,
  FINANCIAL_INTERFACE_FIELD_KEYS,
} from "../constants/ebill.constants";
import {
  mapLanguageLabelToTab,
  getValidationErrors,
  getBrandingFieldKey,
  hasLocalizedData,
} from "../utils/ebillValidation";
import { cloneLocalizedEntry } from "./useEBillForm";
import {
  mapBillerResponseToFormData,
  mapFormDataToPayload,
  extractLogoAssetId,
} from "../utils/ebillPayloadMapper";

const extractAssetIdFromUploadResponse = (
  response: EBillAssetUploadResponse,
): string =>
  response.assetId ||
  response.id ||
  response.data?.assetId ||
  response.data?.id ||
  "";

const extractSettingsItems = (
  responseData: any,
): EBillSettingsResponseItem[] => {
  const data = responseData as { data?: any };
  const items = data?.data ?? responseData;

  if (Array.isArray(items)) {
    return items;
  }

  return items ? [items] : [];
};

const hasNonEmptySettings = (settings: unknown): boolean => {
  if (!settings || typeof settings !== "object") {
    return false;
  }

  return Object.keys(settings).length > 0;
};

const getCurrentSettingsFromResponse = (
  responseData: unknown,
): {
  currentSettings?: EBillSettingsResponseItem;
  loadedSettings?:
    EBillSettingsResponseItem["settings"] | EBillSettingsResponseItem;
} => {
  const settingsItems = extractSettingsItems(responseData);
  const currentSettings = settingsItems[0];
  const hasSettingsWrapper = Boolean(
    currentSettings && Object.hasOwn(currentSettings, "settings"),
  );

  return {
    currentSettings,
    loadedSettings: hasSettingsWrapper
      ? {
          ...(currentSettings?.settings as any),
          is_active: currentSettings?.is_active,
        }
      : currentSettings,
  };
};

const getTranslatedProblemDetailMessage = (
  error: any,
  translate: (key: any, variables?: any) => string,
  defaultMessage: string = "Failed to save eBill settings",
): string => {
  const { type, detail, title, technicalReason } =
    ebillService.getProblemDetails(error);

  if (type) {
    const translatedMessage = translate(type, {
      detail: detail || "",
      reason: technicalReason || "",
      title: title || "",
    });

    if (translatedMessage && translatedMessage !== type) {
      return translatedMessage;
    }
  }

  return (
    detail ||
    title ||
    error?.response?.data?.detail?.message ||
    error?.message ||
    defaultMessage
  );
};

export interface UseEBillApiProps {
  entityId?: string;
  mdm_service_id?: number;
  isAdmin: boolean;
  initialData?: Record<string, any>;
  formData: EBillData;
  setFormData: React.Dispatch<React.SetStateAction<EBillData>>;
  touchedFields: Record<string, boolean>;
  setTouchedFields: React.Dispatch<
    React.SetStateAction<Record<string, boolean>>
  >;
  dirtyFields: Record<string, boolean>;
  setDirtyFields: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  errors: Record<string, string>;
  setErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  activeLang: LangType;
  setActiveLang: (lang: LangType) => void;
  submitAttempted: boolean;
  setSubmitAttempted: (attempted: boolean) => void;
  onSubmit?: (data: EBillData) => void;
  onFinish?: () => void;
}

export const useEBillApi = ({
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
  // errors,
  setErrors,
  // activeTab,
  setActiveTab,
  activeLang,
  setActiveLang,
  // submitAttempted,
  setSubmitAttempted,
  onSubmit,
  onFinish,
}: UseEBillApiProps) => {
  const { t } = useTranslation();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [initialLoading, setInitialLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [settingsId, setSettingsId] = useState<number | string | null>(null);
  const [hasExistingSettings, setHasExistingSettings] = useState(false);
  const [uploadingLogoLang, setUploadingLogoLang] = useState<LangType | null>(
    null,
  );
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [sectorsLoading, setSectorsLoading] = useState(false);

  const type = EBILL_CHANNEL_TYPE;

  useEffect(() => {
    const loadSectorsData = async () => {
      setSectorsLoading(true);
      try {
        const sectorsData = await ebillService.fetchSectors();
        setSectors(sectorsData);
      } catch (error) {
        console.error("Failed to load sectors:", error);
        setSectors([]);
      } finally {
        setSectorsLoading(false);
      }
    };
    loadSectorsData();
  }, []);

  const resetFormStateFromResponse = useCallback(
    (responseData: unknown): EBillData | null => {
      const { currentSettings, loadedSettings } =
        getCurrentSettingsFromResponse(responseData);
      const hasLoadedSettings = hasNonEmptySettings(loadedSettings);

      if (hasLoadedSettings) {
        const loadedFormData = mapBillerResponseToFormData(
          loadedSettings as any,
          currentSettings?.is_active,
        );
        setFormData(loadedFormData);
        setActiveLang(mapLanguageLabelToTab(loadedFormData.language));
        setSettingsId(currentSettings?.id ?? null);
        setHasExistingSettings(true);
        setIsEditMode(Boolean(currentSettings?.id));
        setTouchedFields({});
        setDirtyFields({});
        setSubmitAttempted(false);
        setErrors({});
        return loadedFormData;
      }

      const emptyFormData = mapBillerResponseToFormData(null); // uses the defaults from mapping helper
      setFormData(emptyFormData);
      setActiveLang(mapLanguageLabelToTab(emptyFormData.language));
      setSettingsId(currentSettings?.id ?? null);
      setHasExistingSettings(false);
      setIsEditMode(false);
      setTouchedFields({});
      setDirtyFields({});
      setSubmitAttempted(false);
      setErrors({});
      return null;
    },
    [
      setFormData,
      setActiveLang,
      setTouchedFields,
      setDirtyFields,
      setSubmitAttempted,
      setErrors,
    ],
  );

  const reloadEBillSettings = useCallback(
    async (showInitialLoader = true): Promise<EBillData | null> => {
      if (
        (/^BIID/i.test(entityId || "") || !entityId || !mdm_service_id) &&
        initialData
      ) {
        setLoading(false);
        return resetFormStateFromResponse(initialData);
      }

      if (!entityId || !mdm_service_id) {
        setLoading(false);
        return resetFormStateFromResponse(null);
      }

      if (showInitialLoader) {
        setInitialLoading(true);
        setLoading(true);
      }
      setApiError(null);

      try {
        const responseData = await ebillService.fetchEBillSettings(
          entityId,
          mdm_service_id,
        );

        if (responseData?.detail?.code === "no_settings_for_entity") {
          return resetFormStateFromResponse(initialData ?? null);
        }

        return resetFormStateFromResponse(responseData);
      } catch (error: any) {
        if (
          error.response?.status === 404 ||
          error.response?.data?.detail?.code === "no_settings_for_entity"
        ) {
          return resetFormStateFromResponse(initialData ?? null);
        }

        if (initialData) {
          return resetFormStateFromResponse(initialData);
        }

        console.error("Failed to fetch eBill settings:", error);
        const message = getTranslatedProblemDetailMessage(
          error,
          t as any,
          "Failed to fetch eBill settings",
        );
        toast.error(message);
        resetFormStateFromResponse(null);
        return null;
      } finally {
        if (showInitialLoader) {
          setInitialLoading(false);
          setLoading(false);
        }
      }
    },
    [
      entityId,
      mdm_service_id,
      initialData,
      resetFormStateFromResponse,
      toast,
      t,
    ],
  );

  useEffect(() => {
    reloadEBillSettings();
  }, [reloadEBillSettings]);

  const handleLogoFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error(t("please_select_valid_image_file"), { position: "bottom" });
      return;
    }

    if (!formData.billerId) {
      toast.error(t("biller_id_missing_save_before_uploading_logo"), {
        position: "bottom",
      });
      return;
    }

    const uploadLang = activeLang;
    const currentLocalizedEntry = formData.localizedData[uploadLang];
    const currentAssetId =
      currentLocalizedEntry.assetId ||
      extractLogoAssetId(currentLocalizedEntry.logo);

    if (!currentAssetId) {
      toast.error(t("logo_asset_id_missing_for_language"), {
        position: "bottom",
      });
      return;
    }

    const originalLocalizedEntry = cloneLocalizedEntry(currentLocalizedEntry);

    setUploadingLogoLang(uploadLang);

    try {
      const uploadResponse = await ebillService.uploadLogo(
        formData.billerId,
        currentAssetId,
        file,
        { language: langToApiCode[uploadLang] },
      );
      const uploadedAssetId =
        extractAssetIdFromUploadResponse(uploadResponse) || currentAssetId;

      setFormData((prev) => ({
        ...prev,
        localizedData: {
          ...prev.localizedData,
          [uploadLang]: {
            ...cloneLocalizedEntry(prev.localizedData[uploadLang]),
            logo: { assetId: uploadedAssetId },
            assetId: uploadedAssetId,
          },
        },
      }));

      toast.success(t("logo_uploaded_successfully"), { position: "bottom" });
      window.dispatchEvent(
        new CustomEvent("ebill-logo-uploaded", {
          detail: { lang: uploadLang },
        }),
      );
    } catch (error: any) {
      console.error("Failed to upload eBill logo:", error);
      const message = getTranslatedProblemDetailMessage(
        error,
        t as any,
        DEFAULT_UPLOAD_LOGO_ERROR,
      );
      toast.error(message, { position: "bottom" });
      setFormData((prev) => ({
        ...prev,
        localizedData: {
          ...prev.localizedData,
          [uploadLang]: originalLocalizedEntry,
        },
      }));
    } finally {
      setUploadingLogoLang(null);
    }
  };

  const submitForm = async () => {
    if (!mdm_service_id || !entityId) {
      toast.error(
        t("missing_required_entity_or_service_id") ||
          "Missing required entity or service ID",
      );
      return;
    }
    setSubmitAttempted(true);

    const newTouchedState: Record<string, boolean> = {};

    // For simplicity, recreate the field validation touched states
    // Details fields
    const baseDetailsFields = [...BASE_DETAIL_FIELD_KEYS];
    const adminFields = isAdmin ? [...ADMIN_DETAIL_FIELD_KEYS] : [];
    const allDetailsFields = [...baseDetailsFields, ...adminFields];

    for (const field of allDetailsFields) {
      newTouchedState[field] = true;
    }
    for (let index = 0; index < formData.accounts.length; index++) {
      for (const key of FINANCIAL_INTERFACE_FIELD_KEYS) {
        newTouchedState[`${key}_${index}`] = true;
      }
    }

    // Branding fields
    const defaultLang = mapLanguageLabelToTab(formData.language);
    const languagesToValidate = languageTabs.filter((lang) => {
      const entry = formData.localizedData[lang];
      return lang === defaultLang || hasLocalizedData(entry);
    });

    for (const lang of languagesToValidate) {
      for (const field of brandingFieldPaths) {
        newTouchedState[getBrandingFieldKey(lang, field)] = true;
      }
    }

    setTouchedFields((prev) => ({ ...prev, ...newTouchedState }));
    const validationTouched = { ...touchedFields, ...newTouchedState };

    const detailsErrors = getValidationErrors({
      data: formData,
      t: t as any,
      activeTab: EBILL_TABS.DETAILS,
      activeLang,
      isAdmin,
      touchedFields: validationTouched,
      dirtyFields,
      submitAttempted: true,
    });

    let allBrandingErrors: Record<string, string> = {};
    let firstErrorLang: LangType | null = null;

    for (const lang of languagesToValidate) {
      const langErrors = getValidationErrors({
        data: formData,
        t: t as any,
        activeTab: EBILL_TABS.BRANDING,
        activeLang: lang,
        isAdmin,
        touchedFields: validationTouched,
        dirtyFields,
        submitAttempted: true,
      });
      if (Object.keys(langErrors).length > 0 && !firstErrorLang) {
        firstErrorLang = lang;
      }
      allBrandingErrors = { ...allBrandingErrors, ...langErrors };
    }

    const allErrors = { ...detailsErrors, ...allBrandingErrors };
    setErrors(allErrors);

    if (Object.keys(detailsErrors).length > 0) {
      setActiveTab(EBILL_TABS.DETAILS);
      return;
    }

    if (Object.keys(allBrandingErrors).length > 0) {
      if (firstErrorLang && activeLang !== firstErrorLang) {
        setActiveLang(firstErrorLang);
      }
      return;
    }

    const billerData: BillerApiPayload = mapFormDataToPayload(
      formData,
      isAdmin,
    );

    setLoading(true);
    setApiError(null);

    try {
      if (settingsId && hasExistingSettings) {
        await ebillService.updateSettings(
          settingsId,
          billerData,
          mdm_service_id,
          entityId,
          isAdmin,
        );
        toast.success(t("ebill_settings_updated_successfully"));
      } else {
        await ebillService.createSettings(
          billerData,
          mdm_service_id,
          entityId,
          type,
          isAdmin,
        );
        toast.success(t("ebill_settings_added_successfully"));
      }
      const refreshedFormData = await reloadEBillSettings(false);
      onSubmit?.(refreshedFormData || formData);
      onFinish?.();
    } catch (error: any) {
      const message = getTranslatedProblemDetailMessage(
        error,
        t as any,
        DEFAULT_SAVE_EBILL_SETTINGS_ERROR,
      );
      console.error("Failed to save eBill settings:", error);
      toast.error(message, { position: "bottom", duration: 7000 });
      setApiError(message);
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    initialLoading,
    apiError,
    isEditMode,
    settingsId,
    hasExistingSettings,
    uploadingLogoLang,
    sectors,
    sectorsLoading,
    reloadEBillSettings,
    handleLogoFileChange,
    submitForm,
  };
};
