import React, { useState, useEffect, useMemo, useRef } from "react";
import { Card, Button, Input, Select, Toggle } from "./UI";
import { User } from "./Icons";
import {
  addEntityUser,
  updateEntityUser,
  NewUserForm,
} from "../services/cdm";
import { validateSchema, validateSchemaField } from "../utils/validation";
import { userValidationSchema } from "../utils/validationSchemas";
import { useToast } from "./ToastContext";
import { useAuth } from "../contexts/AuthContext";
import { AxiosError } from "axios";
import { isEqual } from "lodash";
import useUnsavedChanges from "../hooks/useUnsavedChanges";
import UnsavedChangesModal from "./UnsavedChangesModal";

enum ChannelType {
  EBILL = "EBILL",
  EMAIL = "EMAIL",
  PRINT = "PRINT",
  API = "API",
  SFTP = "SFTP",
}

export interface UserType {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: "Administrator" | "Accountant" | "Viewer";
  status: "Active" | "Inactive";
  avatarInitials: string;
  authorizedChannels: ChannelType[];
}

export interface UserFormProps {
  isUserEditMode: boolean;
  userId?: string;
  companyId?: string;
  initialData?: Partial<UserType>;
  onSuccess?: () => void;
  onCancel?: () => void;
  onDirtyChange?: (isDirty: boolean) => void;
  t: (key: string, options?: any) => string;
}

const UserForm: React.FC<UserFormProps> = ({
  isUserEditMode,
  userId,
  companyId,
  initialData,
  onSuccess,
  onCancel,
  onDirtyChange,
  t,
}) => {
  const toast = useToast();
  const { can, loginType } = useAuth();
  const defaultFormData: Partial<UserType> = {
    firstName: "",
    lastName: "",
    email: "",
    role: "Viewer",
    status: "Active",
    authorizedChannels: [],
  };
  const [userFormData, setUserFormData] =
    useState<Partial<UserType>>(defaultFormData);
  const initialDataRef = useRef<Partial<UserType> | null>(null);
  const [loading, setLoading] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{
    firstName?: string;
    lastName?: string;
    email?: string;
    role?: string;
  }>({});

  const requiredPermission = isUserEditMode
    ? loginType === "admin"
      ? "admin.companies.users.edit"
      : "octosuite.settings.user.edit"
    : loginType === "admin"
      ? "admin.companies.users.create"
      : "octosuite.settings.user.create";

  const isEditDisabled = !can(requiredPermission);
  const isInputDisabled = loading || isEditDisabled;

  useEffect(() => {
    const base: Partial<UserType> = {
      firstName: "",
      lastName: "",
      email: "",
      role: "Viewer",
      status: "Active",
      authorizedChannels: [],
    };
    const merged =
      initialData && Object.keys(initialData).length > 0
        ? { ...base, ...initialData }
        : base;
    setUserFormData(merged);
    initialDataRef.current = merged;
  }, [initialData]);

  const isDirty = useMemo(() => {
    if (!initialDataRef.current || loading) return false;
    return !isEqual(userFormData, initialDataRef.current);
  }, [userFormData, loading]);

  useEffect(() => {
    if (onDirtyChange) {
      onDirtyChange(isDirty);
    }
  }, [isDirty, onDirtyChange]);

  const { showModal, requestLeave, handleCancel, handleConfirm } =
    useUnsavedChanges(isDirty);

  const handleFieldChange = (field: keyof typeof userFormData, value: any) => {
    setUserFormData((prev) => ({ ...prev, [field]: value }));
    const error = validateSchemaField(
      { ...userFormData, [field]: value },
      field,
      userValidationSchema,
      t,
    );
    setValidationErrors((prev) => ({ ...prev, [field]: error || undefined }));
  };

  const handleFieldBlur = (field: keyof typeof userFormData) => {
    const error = validateSchemaField(
      userFormData,
      field,
      userValidationSchema,
      t,
    );
    setValidationErrors((prev) => ({ ...prev, [field]: error || undefined }));
  };

  const handleUserSave = async () => {
    if (isUserEditMode) {
      const editPerm =
        loginType === "admin"
          ? "admin.companies.users.edit"
          : "octosuite.settings.user.edit";
      if (!can(editPerm)) {
        toast.error(
          t("permission_denied") || "You do not have permission to edit users.",
        );
        return;
      }
    } else {
      const createPerm =
        loginType === "admin"
          ? "admin.companies.users.create"
          : "octosuite.settings.user.create";
      if (!can(createPerm)) {
        toast.error(
          t("permission_denied") ||
            "You do not have permission to create users.",
        );
        return;
      }
    }
    setValidationErrors({});

    const errors = validateSchema(userFormData, userValidationSchema, t);

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setLoading(true);
    try {
      if (isUserEditMode) {
        if (!userId || !companyId) {
          toast.error(t("user_or_company_id_missing"));
          setLoading(false);
          return;
        }

        const { id: _id, avatarInitials: _ai, ...updatePayload } = userFormData;
        await updateEntityUser(companyId, userId, updatePayload).then(() => {
          toast.success(t("user_updated_successfully"));
          initialDataRef.current = { ...userFormData };
          onSuccess?.();
        });
      } else {
        if (!companyId) {
          toast.error(t("company_id_missing"));
          setLoading(false);
          return;
        }
        const newUser: NewUserForm = {
          firstName: userFormData.firstName || "",
          lastName: userFormData.lastName || "",
          email: userFormData.email || "",
          role: userFormData.role || "Viewer",
          authorizedChannels: (userFormData.authorizedChannels as any) || [],
        };

        await addEntityUser(companyId, newUser);
        toast.success(
          t("user_created_successfully", "User created successfully"),
        );
        initialDataRef.current = { ...userFormData };
        onSuccess?.();
      }
    } catch (apiError: any) {
      console.error("Failed to save user:", apiError);
      if (apiError instanceof AxiosError) {
        const responseData = apiError.response?.data as any;
        const detail = responseData?.detail;
        let message = t("failed_to_save_user");
        if (detail?.message) {
          message = t(detail.message);
        } else if (responseData?.message) {
          message = t(responseData.message);
        }

        toast.error(t(message));
      } else {
        toast.error(t("failed_to_save_user"));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUserCancel = () => {
    requestLeave(() => {
      onCancel?.();
    });
  };

  const userActionText = isUserEditMode ? "update_user" : "invite_user";
  const submitButtonText = loading ? t("saving") : t(userActionText);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-8">
        <Card className="p-8 space-y-8">
          <div className="flex items-center gap-3 pb-4 border-b border-gray-100 dark:border-brand-border-gray">
            <User size={20} className="text-brand-dark" />
            <h3 className="text-sm font-bold text-brand-dark dark:text-brand-white tracking-widest">
              {t("user_details")}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label={t("first_name")}
              value={userFormData.firstName}
              onChange={(e) => handleFieldChange("firstName", e.target.value)}
              onBlur={() => handleFieldBlur("firstName")}
              placeholder={t("first_name")}
              required
              error={validationErrors.firstName}
              disabled={isInputDisabled}
              maxLength={20}
            />
            <Input
              label={t("last_name")}
              value={userFormData.lastName}
              onChange={(e) => handleFieldChange("lastName", e.target.value)}
              onBlur={() => handleFieldBlur("lastName")}
              placeholder={t("last_name")}
              required
              error={validationErrors.lastName}
              disabled={isInputDisabled}
              maxLength={20}
            />
            <Input
              label={t("email_address")}
              value={userFormData.email}
              onChange={(e) => {
                if (!isUserEditMode) {
                  handleFieldChange("email", e.target.value);
                }
              }}
              onBlur={() => handleFieldBlur("email")}
              placeholder={t("email_address")}
              required
              error={validationErrors.email}
              readOnly={isUserEditMode}
              disabled={isInputDisabled}
            />
            <Select
              label={t("role")}
              value={userFormData.role || "Viewer"}
              onChange={(e) => handleFieldChange("role", e.target.value)}
              onBlur={() => handleFieldBlur("role")}
              options={[
                {
                  label: t("administrator", "Administrator"),
                  value: "Administrator",
                },
                { label: t("accountant", "Accountant"), value: "Accountant" },
                { label: t("viewer", "Viewer"), value: "Viewer" },
              ]}
              required
              error={validationErrors.role}
              disabled={isInputDisabled}
            />
            <div className="space-y-2 flex flex-col justify-end pb-2">
              <Toggle
                id="account-status-toggle"
                label={t("account_active")}
                enabled={userFormData.status === "Active"}
                onChange={(_, enabled) =>
                  setUserFormData({
                    ...userFormData,
                    status: enabled ? "Active" : "Inactive",
                  })
                }
                disabled={isInputDisabled || !isUserEditMode}
              />
            </div>
          </div>
        </Card>
      </div>

      <div className="space-y-6">
        <Card className="p-6 bg-brand-light/30 dark:bg-brand-white/5 border-none">
          <h4 className="text-xs font-bold tracking-widest text-brand-dark dark:text-brand-white mb-4">
            {t("summary")}
          </h4>
          <div className="space-y-4 text-sm">
            <div className="flex justify-between gap-1">
              <span className="text-gray-500">{t("name")}:</span>
              <span className="font-medium text-brand-dark dark:text-brand-white">
                {`${userFormData.firstName || ""} ${userFormData.lastName || ""}`.trim() ||
                  "-"}
              </span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-gray-500">{t("role")}:</span>
              <span className="font-medium text-brand-dark dark:text-brand-white">
                {t(userFormData.role?.toLowerCase() ?? "")}
              </span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-gray-500">{t("status")}:</span>
              <span
                className={`font-bold ${userFormData.status === "Active" ? "text-green-600" : "text-gray-400"}`}
              >
                {t(userFormData.status?.toLowerCase() ?? "")}
              </span>
            </div>
          </div>
        </Card>

        <div className="flex flex-col gap-3">
          {!isEditDisabled && (
            <Button
              onClick={handleUserSave}
              className="w-full shadow-lg"
              disabled={isInputDisabled}
            >
              {submitButtonText}
            </Button>
          )}
          <Button
            variant="ghost"
            onClick={handleUserCancel}
            disabled={loading}
            className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-brand-text px-6 hover:bg-gray-50 dark:hover:bg-brand-hover-dark"
          >
            {t("cancel")}
          </Button>
        </div>
      </div>

      {/* Unsaved changes confirmation modal */}
      <UnsavedChangesModal
        open={showModal}
        onCancel={handleCancel}
        onConfirm={handleConfirm}
      />
    </div>
  );
};

export default UserForm;
