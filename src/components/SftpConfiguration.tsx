import React, { useState, useEffect, useRef, useMemo } from "react";
import { useTranslation } from "../language/LanguageContext";
import { Card, Button, Input, InfoTooltip } from "./UI";
import { User, Eye, EyeOff, Key, Shield, X } from "./Icons";
import {
  loadChannelSettings,
  updateChannelSettings,
  createChannelSettings,
} from "../services/services";
import { validateSchema } from "../utils/validation";
import { sftpValidationSchema } from "../utils/validationSchemas";
import { useToast } from "./ToastContext";
import { useAuth } from "../contexts/AuthContext";
import { isEqual } from "lodash";
import useUnsavedChanges from "../hooks/useUnsavedChanges";
import UnsavedChangesModal from "./UnsavedChangesModal";

export interface SftpConfigData {
  sftp_status: boolean;
  sftp_username: string;
  sftp_old_password?: string;
  sftp_password: string;
  sftp_confirm_password?: string;
  sftp_public_key: string;
}

export interface SftpConfigurationProps {
  t?: (key: string) => string;
  entityId?: string; // New prop
  type?: string; // New prop
  onCancel?: () => void;
  onSave?: (settings: SftpConfigData) => void;
  mdm_channel_id?: number;
  onDirtyChange?: (isDirty: boolean) => void;
}

type SftpField = Extract<keyof SftpConfigData, string>;

export const SftpConfiguration: React.FC<SftpConfigurationProps> = ({
  entityId, // Use new prop
  type, // Use new prop
  onCancel,
  onSave,
  mdm_channel_id,
  onDirtyChange,
}) => {
  const { t } = useTranslation();
  const toast = useToast();
  const { can, loginType } = useAuth();
  const tenantName: string = (window as any)._env_?.VITE_TENANT_NAME;
  const productName: string = (window as any)._env_?.VITE_PRODUCT_NAME;

  const defaultUsername = [tenantName, productName, entityId]
    .filter(Boolean)
    .join("_");

  // State
  const [loading, setLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<SftpField, string>>>({});
  const [touchedFields, setTouchedFields] = useState<
    Partial<Record<SftpField, boolean>>
  >({});
  const [internalChannelId, setInternalChannelId] = useState<number | null>(
    null,
  ); // Internal ID for PUT/POST
  const [formData, setFormData] = useState<SftpConfigData>(() => ({
    sftp_status: true,
    sftp_username: defaultUsername,
    sftp_password: "",
    sftp_confirm_password: "",
    sftp_old_password: "",
    sftp_public_key: "",
  }));
  const initialDataRef = useRef<SftpConfigData | null>(null);

  const [showSftpPass, setShowSftpPass] = useState(false);
  const [showSftpConfirmPass, setShowSftpConfirmPass] = useState(false);
  const [showVerificationPass, setShowVerificationPass] = useState(false);
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [verificationPassword, setVerificationPassword] = useState("");
  const [verificationError, setVerificationError] = useState<string | null>(
    null,
  );
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      if (!entityId || !type) {
        setLoading(false);
        setIsLoading(false);
        console.warn(
          "SftpConfiguration: Missing entityId or type. Cannot fetch settings.",
        );
        return;
      }

      setLoading(true);
      setIsLoading(true);
      setApiError(null);
      try {
        const responseData = await loadChannelSettings(entityId);
        const allChannelSettings = responseData.data;

        const currentChannel = allChannelSettings.find(
          (c: any) => c.channel_name?.toLowerCase() === type.toLowerCase(),
        );

        if (currentChannel) {
          setInternalChannelId(currentChannel.id);
          if (currentChannel.settings) {
            const loadedData = {
              ...currentChannel.settings,
              sftp_status: currentChannel?.is_active,
              sftp_password: "",
              sftp_confirm_password: "",
              sftp_old_password: "",
            };
            setFormData((prev) => ({
              ...prev,
              ...loadedData,
            }));
            initialDataRef.current = {
              ...loadedData,
            };
          } else {
            const defaultData = {
              sftp_status: true,
              sftp_username: defaultUsername,
              sftp_password: "",
              sftp_confirm_password: "",
              sftp_old_password: "",
              sftp_public_key: "",
            };
            setFormData(defaultData);
            initialDataRef.current = defaultData;
          }
        } else {
          console.warn(
            `SftpConfiguration: No channel of type '${type}' found for entityId '${entityId}'. Initializing with defaults.`,
          );
          const defaultData = {
            sftp_status: true,
            sftp_username: defaultUsername,
            sftp_password: "",
            sftp_confirm_password: "",
            sftp_old_password: "",
            sftp_public_key: "",
          };
          setFormData(defaultData);
          initialDataRef.current = defaultData;
          setInternalChannelId(null);
        }
      } catch (error: any) {
        console.error("Failed to fetch SFTP settings:", error);
        toast.error(t("sftp_not_configured") || "SFTP is not configured.", {
          position: "bottom",
        });
        const defaultData = {
          sftp_status: true,
          sftp_username: defaultUsername,
          sftp_password: "",
          sftp_confirm_password: "",
          sftp_old_password: "",
          sftp_public_key: "",
        };
        setFormData(defaultData);
        initialDataRef.current = defaultData;
        setInternalChannelId(null);
      } finally {
        setLoading(false);
        setIsLoading(false);
      }
    };
    loadSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entityId, type, defaultUsername]);

  const isDirty = useMemo(() => {
    if (!initialDataRef.current || loading) return false;
    return !isEqual(formData, initialDataRef.current);
  }, [formData, loading]);

  useEffect(() => {
    if (onDirtyChange) {
      onDirtyChange(isDirty);
    }
  }, [isDirty, onDirtyChange]);

  const { showModal, requestLeave, handleCancel, handleConfirm } =
    useUnsavedChanges(isDirty);

  const requiredPermission =
    internalChannelId !== null
      ? loginType === "admin"
        ? "admin.companies.inbound.sftp.edit"
        : "octosuite.settings.inbound.sftp.edit"
      : loginType === "admin"
        ? "admin.companies.inbound.sftp.create"
        : "octosuite.settings.inbound.sftp.create";

  const isEditSftpDisabled = !can(requiredPermission);
  const isInputDisabled = loading || isEditSftpDisabled;

  const goBack = () => {
    requestLeave(() => {
      if (onCancel) onCancel();
    });
  };

  const validateSftpData = (data: SftpConfigData) => {
    const nextErrors = validateSchema(data, sftpValidationSchema, t as any);
    const isEditMode = internalChannelId !== null;

    const isPasswordComplex = (password: string) => {
      const hasMinLength = password.length >= 8;
      const hasNumber = /\d/.test(password);
      const hasSpecialChar = /[^A-Za-z0-9\s]/.test(password);
      return hasMinLength && hasNumber && hasSpecialChar;
    };

    if (isEditMode) {
      // In edit/update case:
      if (data.sftp_password) {
        if (!isPasswordComplex(data.sftp_password)) {
          nextErrors.sftp_password =
            t("password_requirements") ||
            "Password must contain at least 8 characters, one number, and one special character";
        } else {
          delete nextErrors.sftp_password;
        }

        if (!data.sftp_confirm_password) {
          nextErrors.sftp_confirm_password =
            t("confirm_password_required") || "Confirm password is required";
        } else if (data.sftp_password !== data.sftp_confirm_password) {
          nextErrors.sftp_confirm_password =
            t("passwords_do_not_match") || "Passwords do not match";
        } else {
          delete nextErrors.sftp_confirm_password;
        }
      } else if (data.sftp_confirm_password) {
        nextErrors.sftp_password =
          t("password_required") || "Password is required";
      } else {
        // Neither is provided in update mode: keeping existing credentials
        delete nextErrors.sftp_password;
        delete nextErrors.sftp_confirm_password;
        delete nextErrors.sftp_public_key;
      }
    } else {
      // In create case:
      if (!data.sftp_password && !data.sftp_public_key) {
        nextErrors.sftp_password =
          t("password_or_key_required") || "Password or private key required";
        nextErrors.sftp_public_key =
          t("password_or_key_required") || "Password or private key required";
      } else {
        delete nextErrors.sftp_password;
        delete nextErrors.sftp_public_key;
      }

      if (data.sftp_password) {
        if (!isPasswordComplex(data.sftp_password)) {
          nextErrors.sftp_password =
            t("password_requirements") ||
            "Password must contain at least 8 characters, one number, and one special character";
        }

        if (!data.sftp_confirm_password) {
          nextErrors.sftp_confirm_password =
            t("confirm_password_required") || "Confirm password is required";
        } else if (data.sftp_password !== data.sftp_confirm_password) {
          nextErrors.sftp_confirm_password =
            t("passwords_do_not_match") || "Passwords do not match";
        } else {
          delete nextErrors.sftp_confirm_password;
        }
      } else {
        delete nextErrors.sftp_confirm_password;
      }
    }

    delete nextErrors.sftp_old_password;
    return nextErrors;
  };

  const submitSettings = async (oldPassword?: string) => {
    setLoading(true);
    setApiError(null);
    const payloadSettings: any = { ...formData };
    delete payloadSettings.sftp_confirm_password;
    if (!payloadSettings.sftp_password) delete payloadSettings.sftp_password;
    if (!payloadSettings.sftp_public_key)
      delete payloadSettings.sftp_public_key;

    if (oldPassword) {
      payloadSettings.sftp_old_password = oldPassword;
    } else {
      delete payloadSettings.sftp_old_password;
    }

    try {
      if (internalChannelId !== null) {
        await updateChannelSettings(
          internalChannelId,
          payloadSettings,
          mdm_channel_id,
          entityId,
          formData.sftp_status,
        );
        toast.success(
          t("configuration_updated_successfully") ||
            "Configuration updated successfully",
          { position: "bottom" },
        );
      } else {
        await createChannelSettings(
          payloadSettings,
          mdm_channel_id,
          entityId,
          type,
          true,
        );
        toast.success(
          t("configuration_added_successfully") ||
            "Configuration added successfully",
          { position: "bottom" },
        );
      }
      if (onSave)
        onSave({
          ...formData,
          ...(oldPassword ? { sftp_old_password: oldPassword } : {}),
        });
      initialDataRef.current = {
        ...formData,
        sftp_password: "",
        sftp_confirm_password: "",
        sftp_old_password: "",
      };
      return true;
    } catch (error: any) {
      console.error("Failed to save SFTP settings:", error);
      const response = error?.response?.data as any;
      let message =
        t("failed_to_save_sftp_settings") || "Failed to save SFTP settings";

      if (response) {
        const detail = response?.detail;
        if (detail?.message) {
          message = t(detail.message);
        } else if (response?.message) {
          message = t(response.message);
        } else if (typeof detail === "string") {
          message = t(detail as any);
        }
      }
      toast.error(message, { position: "bottom" });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (internalChannelId !== null) {
      const editPerm =
        loginType === "admin"
          ? "admin.companies.inbound.sftp.edit"
          : "octosuite.settings.inbound.sftp.edit";
      if (!can(editPerm)) {
        toast.error(
          t("permission_denied") ||
            "You do not have permission to edit SFTP settings.",
          { position: "bottom" },
        );
        return;
      }
    } else {
      const createPerm =
        loginType === "admin"
          ? "admin.companies.inbound.sftp.create"
          : "octosuite.settings.inbound.sftp.create";
      if (!can(createPerm)) {
        toast.error(
          t("permission_denied") ||
            "You do not have permission to create SFTP settings.",
          { position: "bottom" },
        );
        return;
      }
    }

    const nextErrors = validateSftpData(formData);

    const nextTouched = Object.keys(formData).reduce(
      (acc, field) => ({
        ...acc,
        [field]: true,
      }),
      {} as Partial<Record<SftpField, boolean>>,
    );

    setTouchedFields((prev) => ({ ...prev, ...nextTouched }));
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    // If in edit mode and a new password was entered, prompt for old password in verification modal
    if (internalChannelId !== null && formData.sftp_password) {
      setVerificationPassword("");
      setVerificationError(null);
      setIsSecurityModalOpen(true);
      return;
    }

    try {
      await submitSettings();
    } catch (e) {
      // Error handled in submitSettings
      console.log("submitSetting error",e);
      
    }
  };

  const handleVerifyAndUpdate = async () => {
    if (!verificationPassword || !verificationPassword.trim()) {
      setVerificationError(t("password_required") || "Password is required");
      return;
    }

    setIsVerifying(true);
    setVerificationError(null);

    try {
      await submitSettings(verificationPassword);
      setIsSecurityModalOpen(false);
      setVerificationPassword("");
      setFormData((prev) => ({
        ...prev,
        sftp_password: "",
        sftp_confirm_password: "",
        sftp_old_password: "",
      }));
    } catch (error: any) {
      const response = error?.response?.data as any;
      let message =
        t("failed_to_save_sftp_settings") || "Failed to save SFTP settings";

      if (response) {
        const detail = response?.detail;
        if (detail?.message) {
          message = t(detail.message);
        } else if (response?.message) {
          message = t(response.message);
        } else if (typeof detail === "string") {
          message = t(detail as any);
        }
      }

      const detailKey = String(
        response?.detail?.message ||
          response?.detail ||
          response?.message ||
          "",
      );
      if (
        detailKey.includes("current_password_incorrect") ||
        detailKey.includes("old_password")
      ) {
        setVerificationError(message);
      } else {
        setVerificationError(message);
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleChange = (key: keyof SftpConfigData, value: string | boolean) => {
    const updatedFormData = { ...formData, [key]: value };
    setFormData(updatedFormData);
    setTouchedFields((prev) => ({ ...prev, [key]: true }));

    const nextErrors = validateSftpData(updatedFormData);
    setErrors(nextErrors);
  };

  const handleBlur = (key: SftpField) => {
    setTouchedFields((prev) => ({ ...prev, [key]: true }));
    const nextErrors = validateSftpData(formData);
    setErrors(nextErrors);
  };

  return (
    <div className={` ${isLoading ? "skeleton-active" : ""}`}>
      <Card className="p-0 overflow-visible border-gray-200 dark:border-brand-secondary-dark">
        <div className="p-8 space-y-10 bg-white dark:bg-brand-text">
          {apiError && (
            <div className="p-4 bg-red-50 text-red-600 border border-red-200 text-xs rounded-sm">
              {apiError}
            </div>
          )}

          {/* Credentials Section */}
          <div className="space-y-8">
            <h3 className="w-fit text-[11px] font-black tracking-[0.2em] text-brand-dark dark:text-brand-dark">
              {t("sftp_user_credentials")}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {/* Username */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-400 dark:text-brand-bright/40 ml-1 flex items-center">
                  {t("user_name")}* <InfoTooltip text={t("info_user_name")} />
                </label>
                <div className="relative">
                  <Input
                    type="text"
                    value={formData.sftp_username}
                    className="pr-10"
                    readOnly
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <User size={16} />
                  </div>
                </div>
                {errors.sftp_username && touchedFields.sftp_username && (
                  <p className="text-[10px] text-red-500">
                    {errors.sftp_username}
                  </p>
                )}
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-400 dark:text-brand-bright/40 ml-1 flex items-center">
                  {t("password")}
                  {internalChannelId === null &&
                    !formData.sftp_public_key &&
                    " *"}
                  <InfoTooltip text={t("info_password")} />
                </label>
                <div className="relative">
                  <Input
                    type={showSftpPass ? "text" : "password"}
                    value={formData.sftp_password || ""}
                    placeholder={t("password")}
                    onChange={(e) =>
                      handleChange("sftp_password", e.target.value)
                    }
                    onBlur={() => handleBlur("sftp_password")}
                    className={`pr-10 ${errors.sftp_password && touchedFields.sftp_password ? "!border-red-500" : ""}`}
                    disabled={isInputDisabled}
                  />
                  {!isLoading && (
                    <button
                      type="button"
                      onClick={() => setShowSftpPass(!showSftpPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-brand-medium transition-colors cursor-pointer"
                    >
                      {showSftpPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  )}
                </div>
                {errors.sftp_password && touchedFields.sftp_password && (
                  <p className="text-[10px] text-red-500">
                    {errors.sftp_password}
                  </p>
                )}
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-400 dark:text-brand-bright/40 ml-1 flex items-center">
                  {t("confirm_password") || "Confirm Password"}
                  {((internalChannelId === null && !formData.sftp_public_key) ||
                    Boolean(formData.sftp_password)) &&
                    " *"}
                  <InfoTooltip
                    text={t("info_confirm_password") || t("info_password")}
                  />
                </label>
                <div className="relative">
                  <Input
                    type={showSftpConfirmPass ? "text" : "password"}
                    value={formData.sftp_confirm_password || ""}
                    placeholder={t("confirm_password") || "Confirm Password"}
                    onChange={(e) =>
                      handleChange("sftp_confirm_password", e.target.value)
                    }
                    onBlur={() => handleBlur("sftp_confirm_password")}
                    className={`pr-10 ${errors.sftp_confirm_password && touchedFields.sftp_confirm_password ? "!border-red-500" : ""}`}
                    disabled={isInputDisabled}
                  />
                  {!isLoading && (
                    <button
                      type="button"
                      onClick={() =>
                        setShowSftpConfirmPass(!showSftpConfirmPass)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-brand-medium transition-colors cursor-pointer"
                    >
                      {showSftpConfirmPass ? (
                        <EyeOff size={16} />
                      ) : (
                        <Eye size={16} />
                      )}
                    </button>
                  )}
                </div>
                {errors.sftp_confirm_password &&
                  touchedFields.sftp_confirm_password && (
                    <p className="text-[10px] text-red-500">
                      {errors.sftp_confirm_password}
                    </p>
                  )}
              </div>

              {/* Public Key */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-400 dark:text-brand-bright/40 ml-1 flex items-center">
                  {t("public_key")}
                  {!formData.sftp_password && " *"}
                  <InfoTooltip text={t("info_public_key")} />
                </label>
                <div className="relative">
                  <Input
                    type="text"
                    value={formData.sftp_public_key}
                    placeholder={t("public_key")}
                    onChange={(e) =>
                      handleChange("sftp_public_key", e.target.value)
                    }
                    onBlur={() => handleBlur("sftp_public_key")}
                    className={`pr-10 ${errors.sftp_public_key && touchedFields.sftp_public_key ? "!border-red-500" : ""}`}
                    disabled={isInputDisabled}
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <Key size={16} />
                  </div>
                </div>
                {errors.sftp_public_key && touchedFields.sftp_public_key && (
                  <p className="text-[10px] text-red-500">
                    {errors.sftp_public_key}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-5 px-8 py-6 border-t border-gray-200 dark:border-brand-border-dark bg-brand-light dark:bg-brand-border-dark">
          <Button
            variant="ghost"
            onClick={goBack}
            disabled={loading}
            className="w-40 px-10 border border-gray-300 dark:border-gray-600 bg-white dark:bg-brand-text hover:bg-gray-50 dark:hover:bg-brand-hover-dark"
          >
            {t("cancel")}
          </Button>
          {!isEditSftpDisabled && (
            <Button
              onClick={handleSave}
              disabled={isInputDisabled}
              className="w-44 px-10"
            >
              {loading ? t("saving") : t("save_changes") || "Save Changes"}
            </Button>
          )}
        </div>
      </Card>

      {/* Security Verification Modal */}
      {isSecurityModalOpen && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-[#18181b] border border-gray-200 dark:border-[#27272a] rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-[#27272a]">
              <h3 className="text-base font-bold text-brand-dark dark:text-white">
                {t("security_verification") || "Security Verification"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  if (!isVerifying) {
                    setIsSecurityModalOpen(false);
                    setVerificationPassword("");
                    setVerificationError(null);
                  }
                }}
                disabled={isVerifying}
                className="p-1 rounded-md text-gray-400 hover:text-gray-600 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-brand-hover-dark transition-colors cursor-pointer"
                aria-label={t("close") || "Close"}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 flex flex-col items-center">
              {/* Center Shield Icon Badge */}
              <div className="w-16 h-16 rounded-full bg-brand-medium/10 dark:bg-[#2b2d16] border border-brand-medium/20 dark:border-[#4d5320] flex items-center justify-center mb-4 text-brand-dark dark:text-[#a0af41]">
                <Shield size={28} strokeWidth={1.75} />
              </div>

              <p className="text-xs sm:text-sm text-center text-gray-600 dark:text-gray-300 max-w-sm mb-6 leading-relaxed">
                {t("security_verification_desc") ||
                  "Please enter your SFTP password to authenticate and apply your configuration changes."}
              </p>

              <div className="w-full space-y-1.5 text-left">
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 ml-1">
                  {t("password") || "Password"} *
                </label>
                <div className="relative">
                  <Input
                    type={showVerificationPass ? "text" : "password"}
                    value={verificationPassword}
                    placeholder={t("enter_password") || "Enter password..."}
                    onChange={(e) => {
                      setVerificationPassword(e.target.value);
                      if (verificationError) setVerificationError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleVerifyAndUpdate();
                      }
                    }}
                    className={`pr-10 ${verificationError ? "!border-red-500" : ""}`}
                    disabled={isVerifying}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowVerificationPass(!showVerificationPass)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    {showVerificationPass ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                </div>
                {verificationError && (
                  <p className="text-xs text-red-500 mt-1 ml-1">
                    {verificationError}
                  </p>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 dark:border-[#27272a] bg-gray-50/50 dark:bg-[#141416]">
              <Button
                variant="ghost"
                type="button"
                onClick={() => {
                  setIsSecurityModalOpen(false);
                  setVerificationPassword("");
                  setVerificationError(null);
                }}
                disabled={isVerifying}
                className="px-5 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-brand-hover-dark"
              >
                {t("cancel") || "Cancel"}
              </Button>
              <Button
                onClick={handleVerifyAndUpdate}
                disabled={isVerifying}
                className="px-6"
              >
                {isVerifying
                  ? t("verifying") || "Verifying..."
                  : t("verify_and_update") || "Verify & Update"}
              </Button>
            </div>
          </div>
        </div>
      )}
      <UnsavedChangesModal
        open={showModal}
        onCancel={handleCancel}
        onConfirm={handleConfirm}
      />
    </div>
  );
};

export default SftpConfiguration;
