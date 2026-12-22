import React, { useState, useEffect, useRef, useMemo } from "react";
import { useTranslation } from "../language/LanguageContext";
import { EmailConfigData, verifyEmailConfig } from "../services/emailApi";
import { Card, Button, Input, SelectionCard, InfoTooltip } from "./UI";
import { AlertCircle, Eye, EyeOff, Check } from "./Icons";
import { validateSchema, validateSchemaField } from "../utils/validation";
import {
  emailExchangeValidationSchema,
  emailSmtpValidationSchema,
} from "../utils/validationSchemas";
import {
  loadMDMSettings,
  updateMDMSettings,
  createMDMSettings,
} from "../services/services";
import { toast } from "./ToastContext";
import { useAuth } from "../contexts/AuthContext";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import { Code, PenLine } from "lucide-react";
import { isEqual } from "lodash";
import useUnsavedChanges from "../hooks/useUnsavedChanges";
import UnsavedChangesModal from "./UnsavedChangesModal";

export interface EmailConfigurationProps {
  serviceId?: string;
  entityId?: string;
  type?: string;
  onCancel?: () => void;
  onFinish?: () => void;
  onDirtyChange?: (isDirty: boolean) => void;
}

type EmailField = Extract<keyof EmailConfigData, string>;

// Safe Base64 helpers for unicode characters
const safeEncodeBase64 = (str: string) => {
  try {
    const bytes = new TextEncoder().encode(str || "");
    const binString = Array.from(bytes, (byte) =>
      String.fromCodePoint(byte),
    ).join("");
    return btoa(binString);
  } catch (error) {
    console.log("error",error);
    return btoa(str || "");
  }
};

const safeDecodeBase64 = (str: string) => {
  if (!str) return "";
  try {
    const binString = atob(str);
    const bytes = Uint8Array.from(binString, (m) => m.codePointAt(0)!);
    return new TextDecoder().decode(bytes);
  } catch (error) {
    console.log("error", error);
    // Fallback if not encoded or invalid base64
    return str;
  }
};

 const isHtmlEmpty = (html: string) => {
  if (!html) return true;
  if (/<(img|svg|iframe|video|audio|input|hr)[^>]*>/i.test(html)) return false;
  return (
    html
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/gi, " ")
      .trim().length === 0
  );
};

const defaultFormData: EmailConfigData = {
  deliveryMethod: "EXCHANGE",
  exchangeHost: "",
  exchangePort: "",
  exchangeLoginEmail: "",
  tenantId: "",
  clientId: "",
  clientSecret: "",
  smtpHost: "",
  smtpPort: "",
  smtpLoginEmail: "",
  password: "",
  securityProtocol: "TLS",
  emailsPerDay: "",
  senderEmail: "",
  fileType: "pdf",
  subject: "",
  emailContent: "",
};

export const EmailConfiguration: React.FC<EmailConfigurationProps> = ({
  serviceId,
  entityId,
  type,
  onCancel,
  onFinish,
  onDirtyChange,
}) => {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const { can, loginType } = useAuth();

  const initialStateref = useRef<EmailConfigData>({ ...defaultFormData });

  const [loading, setLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<EmailField, string>>>({});
  const [touchedFields, setTouchedFields] = useState<
    Partial<Record<EmailField, boolean>>
  >({});
  const [internalServiceId, setInternalServiceId] = useState<
    string | number | null
  >(null);

  const [formData, setFormData] = useState<EmailConfigData>({
    ...defaultFormData,
  });

  const [showSecret, setShowSecret] = useState(false);
  const [editorMode, setEditorMode] = useState<"visual" | "html">("visual");

  const requiredPermission =
    internalServiceId !== null
      ? loginType === "admin"
        ? "admin.companies.outbound.email.edit"
        : "octosuite.settings.outbound.email.edit"
      : loginType === "admin"
        ? "admin.companies.outbound.email.create"
        : "octosuite.settings.outbound.email.create";

  const isEditEmailDisabled = !can(requiredPermission);
  const isInputDisabled = loading || isEditEmailDisabled;

  useEffect(() => {
    const loadSettings = async () => {
      if (!entityId || !type) {
        setLoading(false);
        setIsLoading(false);
        console.warn(
          "EmailConfiguration: Missing entityId or type. Cannot fetch settings.",
        );
        initialStateref.current = { ...defaultFormData };
        return;
      }

      setLoading(true);
      setIsLoading(true);
      try {
        const responseData = await loadMDMSettings(entityId, serviceId);
        const allServiceSettings = Array.isArray(responseData?.data)
          ? responseData.data
          : Array.isArray(responseData)
            ? responseData
            : [];

        const currentService = allServiceSettings.find(
          (service: any) =>
            service.service_type?.toLowerCase() === type.toLowerCase(),
        );
        console.log("currentService", currentService);

        if (currentService) {
          setInternalServiceId(currentService.id);
          const { settings } = currentService;

          const loadedData: EmailConfigData = {
            deliveryMethod: settings?.delivery_method || "EXCHANGE",
            exchangeHost: settings?.exchange_config?.host || "",
            exchangePort: String(settings?.exchange_config?.port ?? ""),
            exchangeLoginEmail: settings?.exchange_config?.from_email || "",
            tenantId: settings?.exchange_config?.tenant_id || "",
            clientId: settings?.exchange_config?.client_id || "",
            clientSecret: "",
            // clientSecret: settings?.exchange_config?.client_secret,
            smtpHost: settings?.smtp_config?.host || "",
            smtpPort: String(settings?.smtp_config?.port ?? ""),
            smtpLoginEmail: settings?.smtp_config?.login_email || "",
            // password: settings?.smtp_config?.password,
            password: "",
            securityProtocol: settings?.smtp_config?.security_protocol || "TLS",
            emailsPerDay: String(settings?.rate_per_day ?? ""),
            senderEmail: settings?.additional_email || "",
            fileType: settings?.file_type || "pdf",
            emailContent: isHtmlEmpty(
              safeDecodeBase64(settings?.template_content),
            )
              ? ""
              : safeDecodeBase64(settings?.template_content),
            subject: settings?.email_subject || "",
          };

          setFormData(loadedData);
          initialStateref.current = { ...loadedData };
        } else {
          setInternalServiceId(null);
          setFormData({ ...defaultFormData });
          initialStateref.current = { ...defaultFormData };
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "An unknown error occurred";
        console.error("Failed to fetch Email settings:", errorMessage);
        setInternalServiceId(null);
        setFormData({ ...defaultFormData });
        initialStateref.current = { ...defaultFormData };
      } finally {
        setLoading(false);
        setIsLoading(false);
      }
    };
    loadSettings();
  }, [entityId, type, serviceId]);

  const isDirty = useMemo(() => {
    if (!initialStateref.current || loading) {
      return false;
    }
    return !isEqual(formData, initialStateref.current);
  }, [formData, loading]);

  useEffect(() => {
    if (onDirtyChange) {
      onDirtyChange(isDirty);
    }
  }, [isDirty, onDirtyChange]);

  const { requestLeave, showModal, handleCancel, handleConfirm } =
    useUnsavedChanges(isDirty);

  const goBack = () => {
    requestLeave(() => {
      if (initialStateref.current) {
        setFormData({ ...initialStateref.current });
      }
      if (onCancel) onCancel();
    });
  };

  const handleEstablishGateway = async () => {
    const currentSchema =
      formData.deliveryMethod === "EXCHANGE"
        ? emailExchangeValidationSchema
        : emailSmtpValidationSchema;
    const nextErrors = validateSchema(formData, currentSchema, t as any);
    const touchedState = Object.keys(currentSchema).reduce(
      (acc, field) => ({
        ...acc,
        [field]: true,
      }),
      {} as Partial<Record<EmailField, boolean>>,
    );

    setTouchedFields((prev) => ({ ...prev, ...touchedState }));
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setLoading(true);
    const isExchange = formData.deliveryMethod === "EXCHANGE";
    const payload = {
      entity_id: entityId,
      delivery_method: isExchange ? "EXCHANGE" : "SMTP",
      active: true,
      rate_per_day: formData.emailsPerDay,
      start_time: "00:00:00",
      end_time: "23:59:00",
      frequency: 300,
      additional_email: formData.senderEmail,
      file_type: formData.fileType,
      email_subject: formData.subject,
      template_content: safeEncodeBase64(formData.emailContent),
      ...(isExchange
        ? {
            exchange_config: {
              host: "smtp.office365.com",
              port: 25,
              tenant_id: formData.tenantId,
              client_id: formData.clientId,
              client_secret: formData.clientSecret,
              from_email: formData.senderEmail,
            },
          }
        : {
            smtp_config: {
              host: formData.smtpHost,
              port: formData.smtpPort,
              login_email: formData.smtpLoginEmail,
              password: formData.password,
              security_protocol: formData.securityProtocol,
              sender_email: formData.senderEmail,
            },
          }),
    };

    try {
      console.log("internalServiceId", internalServiceId);
      if (internalServiceId !== null) {
        const editPerm =
          loginType === "admin"
            ? "admin.companies.outbound.email.edit"
            : "octosuite.settings.outbound.email.edit";
        if (!can(editPerm)) {
          toast.error(
            t("permission_denied") ||
              "You do not have permission to edit email settings.",
          );
          setLoading(false);
          return;
        }

        await updateMDMSettings(
          internalServiceId,
          payload,
          serviceId,
          entityId,
        );
      } else {
        const createPerm =
          loginType === "admin"
            ? "admin.companies.outbound.email.create"
            : "octosuite.settings.outbound.email.create";
        if (!can(createPerm)) {
          toast.error(
            t("permission_denied") ||
              "You do not have permission to create email settings.",
          );
          setLoading(false);
          return;
        }

        await createMDMSettings(payload, serviceId, entityId, type);
      }
      containerRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      toast.success(
        t("gateway_established") || "Email settings saved successfully",
      );
      initialStateref.current = { ...formData };
      handleFinish();
    } catch (error: any) {
      let message = t("something_went_wrong") || "Something went wrong";
      const response = error?.response?.data as any;
      if (response) {
        const detail = response?.detail;
        if (detail?.code) {
          message = t(detail.code);
        } else if (detail?.message) {
          try {
            // Check if message is stringified JSON
            const parsedMessage = JSON.parse(detail.message);
            message = t(
              parsedMessage.message || parsedMessage.code || detail.message,
            );
          } catch (error) {
            console.log("error", error);
            // Not JSON, just use the string
            message = t(detail.message);
          }
        } else if (response?.message) {
          message = t(response.message);
        } else if (typeof detail === "string") {
          message = t(detail as any);
        }
      }
      toast.error(message, { position: "bottom" });
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = () => {
    if (onFinish) onFinish();
  };

  const handleChange = (key: keyof EmailConfigData, value: string) => {
    const connectionFields = [
      "exchangeHost",
      "exchangePort",
      "exchangeLoginEmail",
      "tenantId",
      "clientId",
      "clientSecret",
      "smtpHost",
      "smtpPort",
      "smtpLoginEmail",
      "password",
      "senderEmail",
      "deliveryMethod",
    ];
    if (connectionFields.includes(key)) {
      setIsVerified(false);
    }

    const updatedFormData = { ...formData, [key]: value };
    setFormData(updatedFormData);
    setTouchedFields((prev) => ({ ...prev, [key]: true }));

    const currentSchema =
      updatedFormData.deliveryMethod === "EXCHANGE"
        ? emailExchangeValidationSchema
        : emailSmtpValidationSchema;
    const fieldError = validateSchemaField(
      updatedFormData,
      key as EmailField,
      currentSchema,
      t as any,
    );
    setErrors((prev) => {
      const nextErrors = { ...prev };
      if (fieldError) nextErrors[key as EmailField] = fieldError;
      else delete nextErrors[key as EmailField];
      return nextErrors;
    });
  };

  const handleBlur = (key: EmailField) => {
    setTouchedFields((prev) => ({ ...prev, [key]: true }));
    const currentSchema =
      formData.deliveryMethod === "EXCHANGE"
        ? emailExchangeValidationSchema
        : emailSmtpValidationSchema;
    const fieldError = validateSchemaField(
      formData,
      key,
      currentSchema,
      t as any,
    );
    setErrors((prev) => {
      const nextErrors = { ...prev };
      if (fieldError) nextErrors[key] = fieldError;
      else delete nextErrors[key];
      return nextErrors;
    });
  };

  const handleEmailVerify = async () => {
    const currentSchema =
      formData.deliveryMethod === "EXCHANGE"
        ? emailExchangeValidationSchema
        : emailSmtpValidationSchema;
    // Validate only connection fields, ignoring general fields like emailsPerDay and senderEmail
    const connectionFields =
      formData.deliveryMethod === "EXCHANGE"
        ? [
            "exchangeHost",
            "exchangePort",
            "exchangeLoginEmail",
            "tenantId",
            "clientId",
            "clientSecret",
            "senderEmail",
          ]
        : ["smtpHost", "smtpPort", "smtpLoginEmail", "password"];

    const connectionSchema = Object.keys(currentSchema)
      .filter((key) => connectionFields.includes(key))
      .reduce(
        (acc, key) => ({
          ...acc,
          [key]: currentSchema[key as keyof typeof currentSchema],
        }),
        {},
      );

    const nextErrors = validateSchema(formData, connectionSchema, t as any);

    if (Object.keys(nextErrors).length > 0) {
      const touchedState = Object.keys(connectionSchema).reduce(
        (acc, field) => ({
          ...acc,
          [field]: true,
        }),
        {} as Partial<Record<EmailField, boolean>>,
      );

      setTouchedFields((prev) => ({ ...prev, ...touchedState }));
      setErrors((prev) => ({ ...prev, ...nextErrors }));
      toast.error(
        t("please_fill_required_fields") ||
          "Please fill all required connection fields.",
      );
      return;
    }

    setVerificationLoading(true);
    try {
      const payload: any = {};

      if (formData.deliveryMethod === "SMTP") {
        // payload.delivery_method = formData.deliveryMethod
        payload.host = formData.smtpHost;
        payload.port = formData.smtpPort;
        payload.login_email = formData.smtpLoginEmail;
        payload.password = formData.password || "";
        payload.security_protocol = formData.securityProtocol || "TLS";
        payload.sender_email = formData.senderEmail;
      } else {
        // payload.delivery_method = formData.deliveryMethod
        payload.host = "smtp.office365.com";
        payload.port = 25;
        payload.tenant_id = formData.tenantId;
        payload.client_id = formData.clientId;
        payload.client_secret = formData.clientSecret;
        payload.from_email = formData.senderEmail;
      }
      const endpoint =
        formData.deliveryMethod === "SMTP" ? "smtp_check" : "exchange_check";
      const { data, error, errorData } = await verifyEmailConfig(
        endpoint,
        payload,
      );

      console.log("error", error);

      if (error) {
        setIsVerified(false);
        // Throw an object matching the AxiosError structure the catch block expects
        throw { response: { data: errorData }, message: error };
        // toast.error(error);
      } else if (data?.status === "success") {
        setIsVerified(true);
        toast.success(
          data.message ||
            t("email_verified_successfully") ||
            "Email verified successfully",
        );
      } else {
        setIsVerified(false);
        toast.error(
          data?.message ||
            t("email_verification_failed") ||
            "Email verification failed",
        );
      }
    } catch (error: any) {
      setIsVerified(false);
      console.error("Error verifying email", error);
      const response = error?.response?.data as any;
      let message = t("something_went_wrong") || "Something went wrong";

      if (response) {
        const detail = response?.detail;
        if (typeof detail === "string") {
          message = t(detail as any);
        } else if (detail?.code) {
          message = t(detail.code);
        } else if (detail?.message) {
          try {
            const parsedMessage = JSON.parse(detail.message);
            console.log("parsedMessage", parsedMessage);

            message = t(
              parsedMessage.message || parsedMessage.code || detail.message,
            );
          } catch (error) {
            console.log("error", error);
            message = t(detail.message);
          }
        } else if (response?.message) {
          message = t(response?.message);
        }
      }
      toast.error(message);
    } finally {
      setVerificationLoading(false);
    }
  };

  return (
    <>
      <div
        ref={containerRef}
        className={` ${isLoading ? "skeleton-active" : ""}`}
      >
        <Card className="p-8 my-10 border border-gray-200 dark:border-brand-secondary-dark shadow-none">
          {/* {apiError && <div className="p-4 bg-red-50 text-red-600 border border-red-200 text-xs rounded-sm">{apiError}</div>} */}
          {loading && !isLoading && (
            <div className="text-xs text-brand-dark font-bold uppercase animate-pulse">
              {t("loading_data")}
            </div>
          )}

          {/* Delivery Method Section */}
          <div>
            <span className="w-fit text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">
              {t("delivery_method")}{" "}
              <InfoTooltip text={t("info_delivery_method")} />
            </span>
            <div className="flex flex-wrap gap-6 pt-2">
              <SelectionCard
                selected={formData.deliveryMethod === "EXCHANGE"}
                onClick={() => {
                  if (!loading) handleChange("deliveryMethod", "EXCHANGE");
                }}
              >
                {t("exchange_server")}
              </SelectionCard>
              <SelectionCard
                selected={formData.deliveryMethod === "SMTP"}
                onClick={() => {
                  if (!loading) handleChange("deliveryMethod", "SMTP");
                }}
              >
                {t("smtp_server")}
              </SelectionCard>
            </div>
          </div>

          {/* Server Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-8">
            {formData.deliveryMethod === "EXCHANGE" && (
              <>
                {/* <div >
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 ml-1">{t('host')} * <InfoTooltip text={t('host')} /></label>
                  <Input type="text" value={formData.exchangeHost} onChange={(e) => handleChange('exchangeHost', e.target.value)} onBlur={() => handleBlur('exchangeHost')} className={errors.exchangeHost && touchedFields.exchangeHost ? '!border-red-500' : ''} disabled={isInputDisabled} />
                  {errors.exchangeHost && touchedFields.exchangeHost && <p className="text-[10px] text-red-500">{errors.exchangeHost}</p>}
                </div>
                <div >
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 ml-1">{t('port')} * <InfoTooltip text={t('port')} /></label>
                  <Input type="text" value={formData.exchangePort} onChange={(e) => handleChange('exchangePort', e.target.value)} onBlur={() => handleBlur('exchangePort')} className={errors.exchangePort && touchedFields.exchangePort ? '!border-red-500' : ''} disabled={isInputDisabled} />
                  {errors.exchangePort && touchedFields.exchangePort && <p className="text-[10px] text-red-500">{errors.exchangePort}</p>}
                </div>
                <div >
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 ml-1">{t('login_email')} * <InfoTooltip text={t('login_email')} /></label>
                  <Input type="email" value={formData.exchangeLoginEmail} onChange={(e) => handleChange('exchangeLoginEmail', e.target.value)} onBlur={() => handleBlur('exchangeLoginEmail')} className={errors.exchangeLoginEmail && touchedFields.exchangeLoginEmail ? '!border-red-500' : ''} disabled={isInputDisabled} />
                  {errors.exchangeLoginEmail && touchedFields.exchangeLoginEmail && <p className="text-[10px] text-red-500">{errors.exchangeLoginEmail}</p>}
                </div> */}
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 ml-1">
                    {t("tenant_id")} *{" "}
                    <InfoTooltip text={t("info_tenant_id")} />
                  </label>
                  <Input
                    type="text"
                    value={formData.tenantId}
                    onChange={(e) => handleChange("tenantId", e.target.value)}
                    onBlur={() => handleBlur("tenantId")}
                    className={
                      errors.tenantId && touchedFields.tenantId
                        ? "!border-red-500"
                        : ""
                    }
                    disabled={isInputDisabled}
                  />
                  {errors.tenantId && touchedFields.tenantId && (
                    <p className="text-[10px] text-red-500">
                      {errors.tenantId}
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 ml-1">
                    {t("client_id")} *{" "}
                    <InfoTooltip text={t("info_client_id")} />
                  </label>
                  <Input
                    type="text"
                    value={formData.clientId}
                    onChange={(e) => handleChange("clientId", e.target.value)}
                    onBlur={() => handleBlur("clientId")}
                    className={
                      errors.clientId && touchedFields.clientId
                        ? "!border-red-500"
                        : ""
                    }
                    disabled={isInputDisabled}
                  />
                  {errors.clientId && touchedFields.clientId && (
                    <p className="text-[10px] text-red-500">
                      {errors.clientId}
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 ml-1">
                    {t("client_secret")} *{" "}
                    <InfoTooltip text={t("info_client_secret")} />
                  </label>
                  <div className="relative">
                    <Input
                      type={showSecret ? "text" : "password"}
                      value={formData.clientSecret}
                      onChange={(e) =>
                        handleChange("clientSecret", e.target.value)
                      }
                      onBlur={() => handleBlur("clientSecret")}
                      disabled={isInputDisabled}
                      className={`pr-12 ${
                        errors.clientSecret && touchedFields.clientSecret
                          ? "!border-red-500"
                          : ""
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSecret(!showSecret)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-brand-dark transition-colors p-2"
                    >
                      {showSecret ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {errors.clientSecret && touchedFields.clientSecret && (
                    <p className="text-[10px] text-red-500">
                      {errors.clientSecret}
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 ml-1">
                    {t("sender_email")} *{" "}
                    <InfoTooltip text={t("info_sender_email")} />
                  </label>

                  <Input
                    type="email"
                    value={formData.senderEmail}
                    onChange={(e) =>
                      handleChange("senderEmail", e.target.value)
                    }
                    onBlur={() => handleBlur("senderEmail")}
                    className={
                      errors.senderEmail && touchedFields.senderEmail
                        ? "!border-red-500"
                        : ""
                    }
                    disabled={isInputDisabled}
                  />
                  {errors.senderEmail && touchedFields.senderEmail && (
                    <p className="text-[10px] text-red-500">
                      {errors.senderEmail}
                    </p>
                  )}
                </div>
              </>
            )}

            {formData.deliveryMethod === "SMTP" && (
              <>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 ml-1">
                    {t("host")} * <InfoTooltip text={t("info_host")} />
                  </label>
                  <Input
                    type="text"
                    value={formData.smtpHost}
                    onChange={(e) => handleChange("smtpHost", e.target.value)}
                    onBlur={() => handleBlur("smtpHost")}
                    className={
                      errors.smtpHost && touchedFields.smtpHost
                        ? "!border-red-500"
                        : ""
                    }
                    disabled={isInputDisabled}
                  />
                  {errors.smtpHost && touchedFields.smtpHost && (
                    <p className="text-[10px] text-red-500">
                      {errors.smtpHost}
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 ml-1">
                    {t("port")} * <InfoTooltip text={t("info_port")} />
                  </label>
                  <Input
                    type="text"
                    value={formData.smtpPort}
                    onChange={(e) => handleChange("smtpPort", e.target.value)}
                    onBlur={() => handleBlur("smtpPort")}
                    className={
                      errors.smtpPort && touchedFields.smtpPort
                        ? "!border-red-500"
                        : ""
                    }
                    disabled={isInputDisabled}
                  />
                  {errors.smtpPort && touchedFields.smtpPort && (
                    <p className="text-[10px] text-red-500">
                      {errors.smtpPort}
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 ml-1">
                    {t("login_email")} *{" "}
                    <InfoTooltip text={t("info_login_email")} />
                  </label>
                  <Input
                    type="email"
                    value={formData.smtpLoginEmail}
                    onChange={(e) =>
                      handleChange("smtpLoginEmail", e.target.value)
                    }
                    onBlur={() => handleBlur("smtpLoginEmail")}
                    className={
                      errors.smtpLoginEmail && touchedFields.smtpLoginEmail
                        ? "!border-red-500"
                        : ""
                    }
                    disabled={isInputDisabled}
                  />
                  {errors.smtpLoginEmail && touchedFields.smtpLoginEmail && (
                    <p className="text-[10px] text-red-500">
                      {errors.smtpLoginEmail}
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 ml-1">
                    {t("sender_email")} *{" "}
                    <InfoTooltip text={t("info_sender_email")} />
                  </label>

                  <Input
                    type="email"
                    value={formData.senderEmail}
                    onChange={(e) =>
                      handleChange("senderEmail", e.target.value)
                    }
                    onBlur={() => handleBlur("senderEmail")}
                    className={
                      errors.senderEmail && touchedFields.senderEmail
                        ? "!border-red-500"
                        : ""
                    }
                    disabled={isInputDisabled}
                  />
                  {errors.senderEmail && touchedFields.senderEmail && (
                    <p className="text-[10px] text-red-500">
                      {errors.senderEmail}
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 ml-1">
                    {t("password")} * <InfoTooltip text={t("info_password")} />
                  </label>
                  <div className="relative">
                    <Input
                      type={showSecret ? "text" : "password"}
                      value={formData.password}
                      onChange={(e) => handleChange("password", e.target.value)}
                      onBlur={() => handleBlur("password")}
                      disabled={isInputDisabled}
                      className={`pr-12 ${errors.password && touchedFields.password ? "!border-red-500" : ""}`}
                    />
                    <button
                      onClick={() => setShowSecret(!showSecret)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-brand-dark transition-colors p-2"
                    >
                      {showSecret ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {errors.password && touchedFields.password && (
                    <p className="text-[10px] text-red-500">
                      {errors.password}
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 ml-1 mb-2 block">
                    {t("security_protocol")} *{" "}
                    <InfoTooltip text={t("security_protocol")} />
                  </label>
                  <div className="flex items-center gap-6 mt-3">
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <div
                        className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${formData.securityProtocol === "TLS" ? "border-brand-dark" : "border-gray-300 dark:border-gray-600 group-hover:border-brand-dark"}`}
                      >
                        {formData.securityProtocol === "TLS" && (
                          <div className="w-2 h-2 rounded-full bg-brand-dark" />
                        )}
                      </div>
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        TLS
                      </span>
                      <input
                        type="radio"
                        name="securityProtocol"
                        value="TLS"
                        checked={formData.securityProtocol === "TLS"}
                        onChange={(e) =>
                          handleChange(
                            "securityProtocol",
                            e.target.value as any,
                          )
                        }
                        className="hidden"
                      />
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <div
                        className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${formData.securityProtocol === "SSL" ? "border-brand-dark" : "border-gray-300 dark:border-gray-600 group-hover:border-brand-dark"}`}
                      >
                        {formData.securityProtocol === "SSL" && (
                          <div className="w-2 h-2 rounded-full bg-brand-dark" />
                        )}
                      </div>
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        SSL
                      </span>
                      <input
                        type="radio"
                        name="securityProtocol"
                        value="SSL"
                        checked={formData.securityProtocol === "SSL"}
                        onChange={(e) =>
                          handleChange(
                            "securityProtocol",
                            e.target.value as any,
                          )
                        }
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Verification Message */}
          <div className="flex items-center gap-6 pt-2 mb-5">
            <Button
              onClick={handleEmailVerify}
              variant="outline"
              className="px-10"
              disabled={verificationLoading}
            >
              {verificationLoading
                ? t("verifying") || "Verifying..."
                : t("verify_connection")}
            </Button>
            {isVerified ? (
              <div className="flex items-center gap-3 text-green-500 bg-green-500/5 dark:bg-green-500/10 px-4 py-2 rounded-lg border border-green-500/10 dark:border-green-500/20">
                <Check size={18} />
                <span className="text-[11px] font-black uppercase tracking-widest">
                  {t("verified") || "VERIFIED"}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-orange-500 animate-pulse bg-orange-500/5 dark:bg-orange-500/10 px-4 py-2 rounded-lg border border-orange-500/10 dark:border-orange-500/20">
                <AlertCircle size={18} />
                <span className="text-[11px] font-black uppercase tracking-widest">
                  {t("verification_pending")}
                </span>
              </div>
            )}
          </div>

          {/* Delivery Config Section */}
          <div className="pt-6 border-t border-gray-100 dark:border-brand-secondary-dark ">
            <h3 className="text-[11px] w-fit font-black uppercase tracking-[0.2em] text-brand-dark dark:text-white">
              {t("email_delivery_config")}
            </h3>
            <div className="grid grid-cols-1 gap-4 pt-2 ">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 ml-1">
                  {t("emails_per_day")} *{" "}
                  <InfoTooltip text={t("info_emails_per_day")} />
                </label>
                <Input
                  type="number"
                  min={1}
                  value={formData.emailsPerDay}
                  onChange={(e) => handleChange("emailsPerDay", e.target.value)}
                  onBlur={() => handleBlur("emailsPerDay")}
                  className={
                    errors.emailsPerDay && touchedFields.emailsPerDay
                      ? "!border-red-500"
                      : ""
                  }
                  disabled={isInputDisabled}
                />
                {errors.emailsPerDay && touchedFields.emailsPerDay && (
                  <p className="text-[10px] text-red-500">
                    {errors.emailsPerDay}
                  </p>
                )}
              </div>
              {/* <div >

                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 ml-1">{t('sender_email')} * <InfoTooltip text={t('sender_email')} /></label>

                <Input
                  type="email"
                  value={formData.senderEmail}
                  onChange={(e) => handleChange('senderEmail', e.target.value)}
                  onBlur={() => handleBlur('senderEmail')}
                  className={errors.senderEmail && touchedFields.senderEmail ? '!border-red-500' : ''}
                  disabled={isInputDisabled}
                />
                {errors.senderEmail && touchedFields.senderEmail && <p className="text-[10px] text-red-500">{errors.senderEmail}</p>}
              </div> */}
            </div>
          </div>

          {/* Attachment Section */}
          <div
            style={{ paddingBlock: "30px" }}
            className="pt-6 border-t border-gray-100 dark:border-brand-secondary-dark my-8"
          >
            <h3 className="text-[11px]  w-fit  font-black uppercase tracking-[0.2em] text-brand-dark dark:text-white">
              {t("attachment_standard")}
            </h3>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => {
                  if (!loading) handleChange("fileType", "pdf");
                }}
                disabled={isInputDisabled}
                className="flex items-center gap-4 group cursor-pointer"
              >
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center hover:transition-all  ${formData.fileType === "pdf" ? "border-brand-dark" : "border-gray-300 dark:border-white/20 group-hover:border-brand-dark"}`}
                >
                  {formData.fileType === "pdf" && (
                    <div className="w-3 h-3 rounded-full bg-brand-dark animate-in zoom-in-50" />
                  )}
                </div>
                <span className="text-sm font-black uppercase tracking-widest text-brand-dark dark:text-white">
                  {t("standard_pdf")}
                </span>
              </button>

              <button
                onClick={() => {
                  if (!loading) handleChange("fileType", "zugferd");
                }}
                disabled={isInputDisabled}
                className="flex items-center gap-4 group cursor-pointer"
              >
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center hover:transition-all  ${formData.fileType === "zugferd" ? "border-brand-dark" : "border-gray-300 dark:border-white/20 group-hover:border-brand-dark"}`}
                >
                  {formData.fileType === "zugferd" && (
                    <div className="w-3 h-3 rounded-full bg-brand-dark animate-in zoom-in-50" />
                  )}
                </div>
                <div
                  className={`flex items-center gap-4 px-6 py-3 rounded-[6px] border  ${
                    formData.fileType === "zugferd"
                      ? "bg-brand-light/20 border-brand-dark/50"
                      : "bg-gray-50/50 dark:bg-white/5 border-gray-200 dark:border-white/10 group-hover:border-gray-300"
                  }`}
                >
                  <span className="text-xl font-black text-brand-dark dark:text-white tracking-tighter">
                    ZUGFeRD
                  </span>
                  <div className="w-1.5 h-6 bg-brand-dark rounded-full" />
                  <p className="max-w-xs text-[10px] text-gray-500 dark:text-gray-400 font-bold leading-relaxed italic uppercase tracking-wider">
                    {t("hybrid_pdf_xml")}
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Template Settings Section */}
          <div className="pt-10 border-t border-gray-100 dark:border-white/5 space-y-8">
            <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-brand-dark dark:text-white">
              {t("template_settings")}
            </h3>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 ml-1">
                    Subject *
                  </label>
                </div>
                <Input
                  type="text"
                  maxLength={250}
                  value={formData.subject}
                  onChange={(e) => handleChange("subject", e.target.value)}
                  disabled={isInputDisabled}
                  className={
                    errors.subject && touchedFields.subject
                      ? "!border-red-500"
                      : ""
                  }
                  onBlur={() => handleBlur("subject")}
                />
                {errors.subject && touchedFields.subject && (
                  <p className="text-[10px] text-red-500">{errors.subject}</p>
                )}
              </div>

              {/* Editor Mode Toggle */}
              <div className="flex items-center mb-1.5">
                <div className="flex items-center bg-gray-100 dark:bg-[#1A1A1A] p-0.5 rounded-[6px] border border-gray-200 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      if (isHtmlEmpty(formData.emailContent)) {
                        handleChange("emailContent", "");
                      }
                      setEditorMode("visual");
                    }}
                    disabled={isInputDisabled}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[13px] font-medium transition-colors cursor-pointer ${
                      editorMode === "visual"
                        ? "bg-brand-dark text-white shadow-sm"
                        : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                    }`}
                  >
                    <PenLine size={14} /> {t("visual_editor")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (isHtmlEmpty(formData.emailContent)) {
                        handleChange("emailContent", "");
                      }
                      setEditorMode("html");
                    }}
                    disabled={isInputDisabled}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[13px] font-medium transition-colors cursor-pointer ${
                      editorMode === "html"
                        ? "bg-brand-dark text-white shadow-sm"
                        : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                    }`}
                  >
                    <Code size={14} /> {t("html_code")}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="h-64">
                  {editorMode === "visual" ? (
                    <ReactQuill
                      readOnly={isInputDisabled}
                      theme="snow"
                      value={formData.emailContent}
                      onChange={(value) =>
                        handleChange(
                          "emailContent",
                          isHtmlEmpty(value) ? "" : value,
                        )
                      }
                      onBlur={() => handleBlur("emailContent")}
                      className={`h-full flex flex-col [&_.ql-toolbar]:bg-gray-100 [&_.ql-toolbar]:dark:bg-[#1A1A1A] [&_.ql-toolbar]:border-gray-300 [&_.ql-toolbar]:dark:border-white/10 [&_.ql-container]:flex-1 [&_.ql-container]:overflow-y-auto [&_.ql-container]:border-gray-300 [&_.ql-container]:dark:border-white/10 [&_.ql-editor]:text-gray-900 [&_.ql-editor]:dark:text-gray-100 [&_.ql-stroke]:dark:stroke-gray-300 [&_.ql-fill]:dark:fill-gray-300 [&_.ql-picker]:dark:text-gray-300 ${errors.emailContent && touchedFields.emailContent ? "[&_.ql-container]:!border-red-500 [&_.ql-toolbar]:!border-red-500" : ""}`}
                    />
                  ) : (
                    <textarea
                      value={formData.emailContent}
                      onChange={(e) =>
                        handleChange("emailContent", e.target.value)
                      }
                      onBlur={() => handleBlur("emailContent")}
                      disabled={isInputDisabled}
                      placeholder="<h1>Enter HTML content here...</h1>"
                      className={`w-full h-full p-4 text-[13.5px] leading-[1.6] font-mono bg-gray-50 dark:bg-[#1e1e1e] text-gray-800 dark:text-[#d4d4d4] border rounded-sm focus:outline-none focus:border-brand-dark focus:ring-1 focus:ring-brand-dark resize-none disabled:opacity-50 disabled:cursor-not-allowed ${errors.emailContent && touchedFields.emailContent ? "border-red-500" : "border-gray-300 dark:border-white/10"}`}
                    />
                  )}
                </div>
                {errors.emailContent && touchedFields.emailContent && (
                  <p className="text-[10px] text-red-500">
                    {errors.emailContent}
                  </p>
                )}
              </div>
            </div>
          </div>

          {!isEditEmailDisabled && (
            <div
              style={{ paddingBlock: "20px" }}
              className="flex justify-end gap-4 pt-10 border-t border-gray-100 dark:border-brand-secondary-dark"
            >
              <Button
                variant="ghost"
                onClick={goBack}
                disabled={loading}
                className="min-w-40 border border-gray-300 dark:border-gray-600 bg-white dark:bg-brand-text px-6 hover:bg-gray-50 dark:hover:bg-brand-hover-dark"
              >
                {t("discard_changes")}
              </Button>
              <Button
                onClick={handleEstablishGateway}
                disabled={isInputDisabled || !isVerified}
                className="px-10"
              >
                {loading ? t("establishing_gateway") : t("establish_gateway")}
              </Button>
            </div>
          )}
        </Card>
      </div>
      {/* Unsaved changes confirmation modal */}
      <UnsavedChangesModal
        open={showModal}
        onCancel={handleCancel}
        onConfirm={handleConfirm}
      />
    </>
  );
};

export default EmailConfiguration;
