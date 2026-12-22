import React, { useState, useEffect, useRef, useMemo } from "react";
import { useTranslation } from "../language/LanguageContext";
import { Card, Button, Input, Modal, InfoTooltip } from "./UI";
import { Info, Mail, Plus, Minus } from "./Icons";
import { validateField } from "../utils/validation";
import {
  updateChannelSettings,
  createChannelSettings,
  loadChannelSettings,
} from "../services/services";
import { emailInboundValidationSchema } from "../utils/validationSchemas";
import { useToast } from "./ToastContext";
import { useAuth } from "../contexts/AuthContext";
import useUnsavedChanges from "../hooks/useUnsavedChanges";
import { isEqual } from "lodash";
import UnsavedChangesModal from "./UnsavedChangesModal";

export interface EmailInboundData {
  senderEmails: string[];
}

export interface EmailInboundConfigurationProps {
  settings: Partial<EmailInboundData>;
  t?: (key: string) => string;
  entityId?: string; // New prop
  type?: string; // New prop
  onCancel?: () => void;
  onSave?: (settings: EmailInboundData) => void;
  mdm_channel_id?: number;
  onFinish?: () => void;
  onDirtyChange?: (isDirty: boolean) => void;
}

export const EmailInboundConfiguration: React.FC<
  EmailInboundConfigurationProps
> = ({
  settings,
  entityId, // Use new prop
  type, // Use new prop
  onCancel,
  onSave,
  mdm_channel_id,
  onFinish,
  onDirtyChange,
}) => {
    const { t } = useTranslation();
    const toast = useToast();
    const { can, loginType } = useAuth();
    // State
    const [loading, setLoading] = useState(true);
    const [isLoading, setIsLoading] = useState(true);
    const [apiError, setApiError] = useState<string | null>(null);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>(
      {},
    );
    const [internalChannelId, setInternalChannelId] = useState<number | null>(
      null,
    ); // Internal ID for PUT/POST
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [emailIndexToRemove, setEmailIndexToRemove] = useState<number | null>(
      null,
    );
    // const [internalMdmChannelId, setInternalMdmChannelId] = useState<number | null>(null); // mdm_channel_id
    const [formData, setFormData] = useState<EmailInboundData>({
      senderEmails:
        settings?.senderEmails && settings?.senderEmails.length > 0
          ? settings?.senderEmails
          : [""],
    });
    const [fieldKeys, setFieldKeys] = useState<string[]>(() => {
      const initial =
        settings?.senderEmails && settings?.senderEmails.length > 0
          ? settings?.senderEmails
          : [""];
      return initial.map(
        (_, idx: number) => `${Date.now()}-${idx}-${Math.random()}`,
      );
    });

    const initialStateref = useRef<EmailInboundData | null>(null);
    const isDirty = useMemo(() => {
      if (!initialStateref.current || loading) return false;
      return !isEqual(formData, initialStateref.current);
    }, [formData, loading]);

    const { requestLeave, showModal, handleCancel, handleConfirm } =
      useUnsavedChanges(isDirty);
    useEffect(() => {
      if (onDirtyChange) {
        onDirtyChange(isDirty);
      }
    }, [isDirty, onDirtyChange]);

    useEffect(() => {
      const loadSettings = async () => {
        if (!entityId || !type) {
          setLoading(false);
          setIsLoading(false);
          console.warn(
            "EmailInboundConfiguration: Missing entityId or type. Cannot fetch settings.",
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
              const emails =
                currentChannel.settings.senderEmails &&
                  currentChannel.settings.senderEmails.length > 0
                  ? currentChannel.settings.senderEmails
                  : [""];
              setFormData((prev) => ({
                ...prev,
                senderEmails: emails,
              }));
              setFieldKeys(
                emails.map(
                  (_: any, idx: number) =>
                    `${Date.now()}-${idx}-${Math.random()}`,
                ),
              );

              initialStateref.current = {
                senderEmails: emails,
              };
            } else {
              // Channel exists but no settings, initialize with defaults
              setFormData({ senderEmails: [""] });
              setFieldKeys([`${Date.now()}-${Math.random()}`]);
              initialStateref.current = {
                senderEmails: [""],
              };
            }
          } else {
            console.warn(
              `EmailInboundConfiguration: No channel of type '${type}' found for entityId '${entityId}'. Initializing with defaults.`,
            );
            setFormData({ senderEmails: [""] });
            setFieldKeys([`${Date.now()}-${Math.random()}`]);
            setInternalChannelId(null); // Ensure it's null for new creation
            // setInternalMdmChannelId(null); // Ensure it's null for new creation
            initialStateref.current = {
              senderEmails: [""],
            };
          }
        } catch (error: any) {
          console.error("Failed to fetch Email Inbound settings:", error);
          // setApiError(errorMessage);
          if (error?.response?.status === 404) {
            toast.error(t("no_records_found") || "No service details found");
          } else {
            toast.error(
              t("failed_to_load_inbound_channels") ||
              "Failed to fetch Email Inbound settings",
            );
          }
          setFormData({ senderEmails: [""] }); // Initialize with defaults on error
          setFieldKeys([`${Date.now()}-${Math.random()}`]);
          setInternalChannelId(null);
        } finally {
          setLoading(false);
          setIsLoading(false);
        }
      };

      loadSettings();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [entityId, type]); // Depend on entityId and type

    const requiredPermission =
      internalChannelId !== null
        ? loginType === "admin"
          ? "admin.companies.inbound.email.edit"
          : "octosuite.settings.inbound.email.edit"
        : loginType === "admin"
          ? "admin.companies.inbound.email.create"
          : "octosuite.settings.inbound.email.create";

    const isEditEmailDisabled = !can(requiredPermission);
    const isInputDisabled = loading || isEditEmailDisabled;

    const goBack = () => {
      requestLeave(() => {
        if (onCancel) onCancel();
      });
    };

    const reindexFieldState = (
      state: Record<string, string | boolean>,
      removedIndex: number,
    ) => {
      return Object.entries(state).reduce(
        (acc: Record<string, string | boolean>, [key, value]) => {
          const match = new RegExp(/^senderEmails_(\d+)$/).exec(key);
          if (!match) {
            acc[key] = value;
            return acc;
          }

          const currentIndex = Number(match[1]);
          if (currentIndex === removedIndex) {
            return acc;
          }

          const nextKey =
            currentIndex > removedIndex
              ? `senderEmails_${currentIndex - 1}`
              : key;
          acc[nextKey] = value; // Ensure value type is compatible with acc's type
          return acc;
        },
        {} as Record<string, string | boolean>,
      );
    };

    const handleAddEmail = () => {
      setFormData({ ...formData, senderEmails: [...formData.senderEmails, ""] });
      setFieldKeys((prev) => [...prev, `${Date.now()}-${Math.random()}`]);
    };

    const executeRemoveEmail = (index: number) => {
      const newEmails = formData.senderEmails.filter((_, i) => i !== index);
      setFormData({
        ...formData,
        senderEmails: newEmails.length ? newEmails : [""],
      });
      setTouchedFields(
        (prev) => reindexFieldState(prev, index) as Record<string, boolean>,
      );
      setErrors(
        (prev) => reindexFieldState(prev, index) as Record<string, string>,
      );
      setFieldKeys((prev) => {
        const next = prev.filter((_, i) => i !== index);
        return next.length ? next : [`${Date.now()}-${Math.random()}`];
      });
    };

    const handleRemoveEmail = (index: number) => {
      const emailVal = formData.senderEmails[index];
      const isEmailValid =
        emailVal && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal.trim());
      if (isEmailValid) {
        setEmailIndexToRemove(index);
        setShowConfirmModal(true);
      } else {
        executeRemoveEmail(index);
      }
    };

    const handleConfirmRemove = () => {
      if (emailIndexToRemove !== null) {
        executeRemoveEmail(emailIndexToRemove);
      }
      setShowConfirmModal(false);
      setEmailIndexToRemove(null);
    };

    const handleCancelRemove = () => {
      setShowConfirmModal(false);
      setEmailIndexToRemove(null);
    };

    const handleChangeEmail = (index: number, val: string) => {
      const newEmails = [...formData.senderEmails];
      newEmails[index] = val;
      setFormData({ ...formData, senderEmails: newEmails });
      setTouchedFields((prev) => ({ ...prev, [`senderEmails_${index}`]: true }));

      let fieldError = validateField(
        val,
        emailInboundValidationSchema.senderEmails || [],
        t as any,
      );
      if (
        !fieldError &&
        val &&
        newEmails.findIndex(
          (e, i) =>
            i !== index && e.trim().toLowerCase() === val.trim().toLowerCase(),
        ) !== -1
      ) {
        fieldError =
          t("email_already_exists") || "Email already exists in the list";
      }

      setErrors((prev) => {
        const nextErrors = { ...prev };
        if (fieldError) nextErrors[`senderEmails_${index}`] = fieldError;
        else delete nextErrors[`senderEmails_${index}`];
        return nextErrors;
      });
    };

    const handleEmailBlur = (index: number) => {
      const fieldKey = `senderEmails_${index}`;
      const val = formData.senderEmails[index];
      let fieldError = validateField(
        val,
        emailInboundValidationSchema.senderEmails || [],
        t as any,
      );
      if (
        !fieldError &&
        val &&
        formData.senderEmails.findIndex(
          (e, i) =>
            i !== index && e.trim().toLowerCase() === val.trim().toLowerCase(),
        ) !== -1
      ) {
        fieldError =
          t("email_already_exists") || "Email already exists in the list";
      }

      setTouchedFields((prev) => ({ ...prev, [fieldKey]: true }));
      setErrors((prev) => {
        const nextErrors = { ...prev };
        if (fieldError) nextErrors[fieldKey] = fieldError;
        else delete nextErrors[fieldKey];
        return nextErrors;
      });
    };

    const handleSubmit = async () => {
      if (internalChannelId !== null) {
        const editPerm =
          loginType === "admin"
            ? "admin.companies.inbound.email.edit"
            : "octosuite.settings.inbound.email.edit";
        if (!can(editPerm)) {
          toast.error(
            t("permission_denied") ||
            "You do not have permission to edit Email Inbound settings.",
          );
          return;
        }
      } else {
        const createPerm =
          loginType === "admin"
            ? "admin.companies.inbound.email.create"
            : "octosuite.settings.inbound.email.create";
        if (!can(createPerm)) {
          toast.error(
            t("permission_denied") ||
            "You do not have permission to create Email Inbound settings.",
          );
          return;
        }
      }

      const nextTouched = formData.senderEmails.reduce(
        (acc, _, index) => ({
          ...acc,
          [`senderEmails_${index}`]: true,
        }),
        {} as Record<string, boolean>,
      );

      const nextErrors = formData.senderEmails.reduce(
        (acc, email, index) => {
          let fieldError = validateField(
            email,
            emailInboundValidationSchema.senderEmails || [],
            t as any,
          );
          if (
            !fieldError &&
            email &&
            formData.senderEmails.findIndex(
              (e, i) =>
                i !== index &&
                e.trim().toLowerCase() === email.trim().toLowerCase(),
            ) !== -1
          ) {
            fieldError =
              t("email_already_exists") || "Email already exists in the list";
          }
          if (fieldError) {
            acc[`senderEmails_${index}`] = fieldError;
          }
          return acc;
        },
        {} as Record<string, string>,
      );

      setTouchedFields((prev) => ({ ...prev, ...nextTouched }));
      setErrors(nextErrors);

      if (Object.keys(nextErrors).length > 0) {
        return;
      }

      setLoading(true);
      setApiError(null);
      try {
        console.log({
          settings: formData,
          mdm_channel_id: internalChannelId,
          mdm_entity_id: entityId,
        });

        if (internalChannelId) {
          await updateChannelSettings(
            internalChannelId,
            formData,
            mdm_channel_id,
            entityId,
          );
          toast.success(
            t("email_inbound_settings_updated_successfully") ||
            "Email Inbound settings updated successfully",
          );
        } else {
          // For new channel creation, we need to send entity_id and type. mdm_channel_id might be null or derived.
          await createChannelSettings(
            formData,
            mdm_channel_id,
            entityId,
            type,
            true,
          );
          toast.success(
            t("email_inbound_settings_added_successfully") ||
            "Email Inbound settings added successfully",
          );
        }
        if (onSave) onSave(formData);
        initialStateref.current = { senderEmails: [...formData.senderEmails] };
        onFinish?.();
      } catch (error: any) {
        console.error("Failed to save Email Inbound settings:", error);
        toast.error(
          error?.response?.data?.detail?.message ||
          t("failed_to_save_email_inbound_settings") ||
          "Failed to save Email Inbound settings",
        );
      } finally {
        setLoading(false);
      }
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
            {loading && (
              <div className="text-xs text-brand-dark font-bold uppercase animate-pulse">
                {t("loading_data")}
              </div>
            )}

            {/* Top Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-end">
              {/* Communication */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-400 dark:text-brand-bright/40 ml-1 flex items-center">
                  {t("communication")} *{" "}
                  <InfoTooltip text={t("info_communication")} />
                </label>
                <div className="relative">
                  <div className="w-full bg-gray-50 dark:bg-brand-black border border-gray-200 dark:border-brand-border-dark rounded-[2px] h-10 px-3 text-sm font-medium flex items-center text-brand-dark dark:text-brand-white cursor-not-allowed opacity-80">
                    {t("email").toUpperCase()}
                  </div>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                    <Mail size={16} />
                  </div>
                </div>
              </div>
            </div>

            {/* Sender Email List & Info Box */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 pt-4 border-t border-gray-100 dark:border-white/5">
              <div className="space-y-4">
                {formData.senderEmails.map((email, index) => {
                  const emailFieldKey = `senderEmails_${index}`;
                  const emailError = errors[emailFieldKey];
                  const isTouched = touchedFields[emailFieldKey];

                  return (
                    <div key={fieldKeys[index] || index} className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 dark:text-brand-bright/40 ml-1 flex items-center">
                        {t("sender_email")} *{" "}
                        <InfoTooltip text={t("info_sender_email")} />
                      </label>
                      <div className="flex gap-2">
                        <div className="flex-1 relative">
                          <Input
                            type="email"
                            value={email}
                            onChange={(e) =>
                              handleChangeEmail(index, e.target.value)
                            }
                            onBlur={() => handleEmailBlur(index)}
                            placeholder={t("sender_email")}
                            className={
                              emailError && isTouched ? "!border-red-500" : ""
                            }
                            disabled={isInputDisabled}
                          />
                          {emailError && isTouched && (
                            <p className="text-[10px] text-red-500 mt-1">
                              {emailError}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={handleAddEmail}
                          disabled={isInputDisabled}
                          className={`w-11 h-11 cursor-pointer rounded-[2px] bg-brand-light dark:bg-brand-darkest border border-brand-dark text-brand-dark flex items-center justify-center hover:transition-colors shrink-0 ${isInputDisabled ? "opacity-50 cursor-not-allowed" : "hover:bg-brand-dark hover:text-white"}`}
                        >
                          <Plus size={18} />
                        </button>
                        <button
                          onClick={() => handleRemoveEmail(index)}
                          disabled={
                            isInputDisabled || formData.senderEmails.length === 1
                          }
                          className={`w-11 h-11 cursor-pointer rounded-[2px] bg-brand-light dark:bg-brand-darkest border border-brand-dark text-brand-dark flex items-center justify-center hover:transition-colors shrink-0 ${formData.senderEmails.length === 1 ? "invisible pointer-events-none" : isInputDisabled ? "opacity-50 cursor-not-allowed" : "hover:bg-brand-dark hover:text-white"}`}
                        >
                          <Minus size={18} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="bg-gray-50 dark:bg-brand-text border border-gray-200 dark:border-brand-border-dark rounded-[2px] p-6 flex flex-col justify-center h-fit mt-6">
                <div className="flex w-fit gap-3 mb-2">
                  <Info size={16} className="text-brand-dark shrink-0 mt-0.5" />
                  <span className="text-xs w-fit text-gray-500 dark:text-gray-400 leading-relaxed">
                    {t("sender_email_info_title")}
                  </span>
                </div>
                <ul className="list-disc w-fit pl-10 space-y-1">
                  <span>
                    <li className="skeleton-ignore text-xs text-gray-600 dark:text-gray-300">
                      {t("sender_email_info_bullet")} <br />
                      <span className="text-brand-dark w-fit font-bold">
                        {(typeof window !== "undefined" &&
                          (window as any)._env_?.VITE_GATEWAY_INBOUND_EMAIL) ||
                          import.meta.env?.VITE_GATEWAY_INBOUND_EMAIL ||
                          ""}
                      </span>
                    </li>
                  </span>
                </ul>
              </div>
            </div>
          </div>

          <div className="flex justify-end items-center gap-4 px-8 py-6 border-t border-gray-200 dark:border-brand-border-dark  bg-brand-light dark:bg-brand-border-dark">
            <Button
              variant="ghost"
              onClick={goBack}
              disabled={loading}
              className="w-40 border border-gray-300 dark:border-gray-600 bg-white dark:bg-brand-text px-10 hover:bg-gray-50 dark:hover:bg-brand-hover-dark"
            >
              {t("cancel")}
            </Button>
            {!isEditEmailDisabled && (
              <Button
                onClick={handleSubmit}
                disabled={isInputDisabled}
                className="w-44 px-10"
              >
                {loading ? t("saving") : t("save_changes")}
              </Button>
            )}
          </div>
        </Card>

        <Modal
          isOpen={showConfirmModal}
          onClose={handleCancelRemove}
          title={t("confirm") || "Confirm"}
        >
          <div className="flex flex-col gap-6">
            <p className="text-sm text-brand-text dark:text-gray-300">
              {t("confirm_remove_email") ||
                "Are you sure you want to remove this email?"}
            </p>
            <div className="flex items-center justify-end gap-3">
              <Button variant="ghost" onClick={handleCancelRemove}>
                {t("cancel") || "Cancel"}
              </Button>
              <Button variant="primary" onClick={handleConfirmRemove}>
                {t("delete") || "Delete"}
              </Button>
            </div>
          </div>
        </Modal>
        {/* Unsaved changes confirmation modal */}
        <UnsavedChangesModal
          open={showModal}
          onCancel={handleCancel}
          onConfirm={handleConfirm}
        />
      </div>
    );
  };

export default EmailInboundConfiguration;
