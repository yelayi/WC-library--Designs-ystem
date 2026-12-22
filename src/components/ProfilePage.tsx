import React, { useEffect, useState, useRef, useMemo } from "react";
import { PageHeader, Card, Button, Input, Select } from "./UI";
import { User, Globe } from "./Icons";
import { useTranslation } from "../language/LanguageContext";
import { updateTenantUser } from "../services/userService";
import { useToast } from "./ToastContext";
import { updateEntityUser } from "../services/cdm";
import { useAuth } from "../contexts/AuthContext";
import { isEqual } from "lodash";
import useUnsavedChanges from "../hooks/useUnsavedChanges";
import UnsavedChangesModal from "./UnsavedChangesModal";

export interface ProfileUser {
  id?: string;
  entityuser_identity_id?: string;
  tenantuser_identity_id?: string;
  fk_mdm_entity_id?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  role?: string;
  avatarInitials?: string;
  language?: string;
  role_name: string;
}

export interface ProfilePageProps {
  user?: ProfileUser | null;
  loginType: string;
  onBack: () => void;
  onNavigate?: (path: string) => void;
  onDirtyChange?: (isDirty: boolean) => void;
}

const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  loginType,
  onBack,
  onNavigate,
  onDirtyChange,
}) => {
  const { t, setLanguage, language: activeLang } = useTranslation();
  const toast = useToast();
  const { can, refetchAuth } = useAuth();
  const canEditProfile =
    loginType === "admin"
      ? can("admin.settings.profile.view")
      : loginType === "platform"
        ? true
        : can("octosuite.settings.profile.edit");

  const initialDataRef = useRef<{
    firstName: string;
    lastName: string;
    email: string;
    language: string;
  } | null>(null);

  const [formData, setFormData] = useState({
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    email: user?.email || "",
    language: user?.language || activeLang || "en",
  });
  const [loading, setLoading] = useState(false);
  const [formErrors, setFormErrors] = useState<{
    firstName?: string;
    lastName?: string;
  }>({});
  const [touchedFields, setTouchedFields] = useState<{
    firstName?: boolean;
    lastName?: boolean;
  }>({});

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

  const handleBackClick = () => {
    requestLeave(() => {
      onBack();
    });
  };

  const handleBlur = (field: "firstName" | "lastName") => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }));
    if (!formData[field]?.trim()) {
      setFormErrors((prev) => ({
        ...prev,
        [field]: t("required_field") || "This field is required",
      }));
    }
  };

  const handleChange = (field: "firstName" | "lastName", value: string) => {
    // Prevent typing numbers and special characters
    if (value !== "" && !/^[\p{L}\s]*$/u.test(value)) {
      return;
    }

    setFormData((prev) => ({ ...prev, [field]: value }));
    if (touchedFields[field]) {
      if (!value.trim()) {
        setFormErrors((prev) => ({
          ...prev,
          [field]: t("required_field") || "This field is required",
        }));
      } else {
        setFormErrors((prev) => ({ ...prev, [field]: undefined }));
      }
    } else {
      setFormErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  // Re-initialize form if a new user is loaded
  useEffect(() => {
    if (user) {
      const initial = {
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        email: user.email || "",
        language: user.language || activeLang || "en",
      };
      setFormData(initial);
      initialDataRef.current = initial;
    } else {
      initialDataRef.current = {
        firstName: "",
        lastName: "",
        email: "",
        language: activeLang || "en",
      };
    }
  }, [user,
    activeLang,
  ]);

  const handleSave = async () => {
    console.log("test");

    if ((loginType === "admin" || loginType === "platform") && !user?.id) {
      toast.error(t("user_or_company_id_missing"));
      return;
    } else if (
      loginType !== "admin" &&
      loginType !== "platform" &&
      (!user?.entityuser_identity_id || !user?.fk_mdm_entity_id)
    ) {
      toast.error(t("user_or_company_id_missing"));
      return;
    }

    setFormErrors({});
    const errors: { firstName?: string; lastName?: string } = {};
    const missingFields: string[] = [];
    const invalidFields: string[] = [];

    if (!formData.firstName?.trim()) {
      missingFields.push(t("first_name") || "First Name");
      errors.firstName = t("required_field") || "This field is required";
    } else if (!/^[\p{L}\s]*$/u.test(formData.firstName)) {
      invalidFields.push(t("first_name") || "First Name");
      errors.firstName =
        t("invalid_characters") || "Only alphabetic characters are allowed";
    }

    if (!formData.lastName?.trim()) {
      missingFields.push(t("last_name") || "Last Name");
      errors.lastName = t("required_field") || "This field is required";
    } else if (!/^[\p{L}\s]*$/u.test(formData.lastName)) {
      invalidFields.push(t("last_name") || "Last Name");
      errors.lastName =
        t("invalid_characters") || "Only alphabetic characters are allowed";
    }

    if (!formData.email?.trim()) missingFields.push(t("email") || "Email");

    if (missingFields.length > 0 || invalidFields.length > 0) {
      setFormErrors(errors);
      setTouchedFields({ firstName: true, lastName: true });
      if (missingFields.length > 0) {
        toast.error(
          `${t("please_fill_required_fields") || "Please fill required fields"}: ${missingFields.join(", ")}`,
        );
      }
      if (invalidFields.length > 0) {
        toast.error(
          `${t("invalid_characters") || "Only alphabetic characters are allowed"}: ${invalidFields.join(", ")}`,
        );
      }
      return;
    }

    setLoading(true);
    try {
      const languageCode = formData.language;

      if ((loginType === "admin" || loginType === "platform") && user?.id) {
        await updateTenantUser(user.id, {
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          language: languageCode,
          role: "admin",
        });
      } else if (
        loginType !== "admin" &&
        loginType !== "platform" &&
        user?.entityuser_identity_id &&
        user?.fk_mdm_entity_id
      ) {
        await updateEntityUser(
          user.fk_mdm_entity_id,
          user.entityuser_identity_id,
          {
            firstName: formData.firstName,
            lastName: formData.lastName,
            email: formData.email,
            language: languageCode,
            role: user?.role_name,
          },
        );
      }

      setLanguage(languageCode as "en" | "de");

      // Invalidate session to fetch fresh data
      try {
        await refetchAuth();
      } catch (refreshError) {
        console.error("Failed to refresh user data:", refreshError);
      }

      toast.success(t("profile_updated_successfully"));
      initialDataRef.current = { ...formData };
    } catch (error: any) {
      const apiMessage =
        error.response?.data?.detail?.error_message ||
        error.response?.data?.detail?.message ||
        (typeof error.response?.data?.detail === "string"
          ? error.response.data.detail
          : null) ||
        error.response?.data?.message;

      toast.error(apiMessage || error.message || t("failed_to_update_profile"));
    } finally {
      setLoading(false);
    }
  };

  // Derive initials from name (up to 2 chars)
  const fName = formData.firstName?.trim() || "";
  const lName = formData.lastName?.trim() || "";
  const initials =
    fName && lName
      ? (fName[0] + lName[0]).toUpperCase()
      : fName?.[0]?.toUpperCase() || lName?.[0]?.toUpperCase() || "?";

  return (
    <div className="p-6 space-y-6 max-w-[1800px] mx-auto animate-in fade-in duration-500">
      <PageHeader
        title={t("my_profile")}
        breadcrumbs={[
          { label: t("settings"), path: "/settings" },
          { label: t("my_profile") },
        ]}
        onBack={handleBackClick}
        onNavigate={onNavigate}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Avatar Card */}
        <div className="md:col-span-1">
          <Card className="p-6 text-center flex flex-col items-center border-brand-light">
            <div className="w-24 h-24 rounded-full bg-[#00A3C4] flex items-center justify-center text-white font-black text-4xl shadow-md mb-6">
              {initials}
            </div>
            <h3 className="text-xl font-bold text-brand-dark dark:text-brand-white mb-1">
              {formData.firstName || formData.lastName
                ? `${formData.firstName} ${formData.lastName}`
                : "—"}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 font-medium">
              {loginType === "user"
                ? t(user?.role_name?.toLowerCase() as any) || user?.role_name
                : t(loginType)}
            </p>
            {/* <Button size="sm" variant="primary" className="w-full mb-2">
              {t('change_avatar')}
            </Button>
            <Button size="sm" variant="ghost" className="w-full">
              {t('delete_photo')}
            </Button> */}
          </Card>
        </div>

        {/* Right Column: Form Sections */}
        <div className="md:col-span-2 space-y-6">
          {/* Personal Information */}
          <Card className="p-6 space-y-6 tour-step-profile-info tour-settings-personal">
            <div className="flex items-center gap-3 mb-2">
              <User className="text-brand-dark" size={20} />
              <h4 className="text-sm font-black tracking-widest text-brand-dark dark:text-brand-white">
                {t("personal_information")}
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <Input
                  label={t("first_name")}
                  disabled={!canEditProfile}
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => handleChange("firstName", e.target.value)}
                  onBlur={() => handleBlur("firstName")}
                  maxLength={20}
                  error={
                    touchedFields.firstName ? formErrors.firstName : undefined
                  }
                  required
                  tooltip="info_first_name"
                />
              </div>
              <div className="space-y-1.5">
                <Input
                  label={t("last_name")}
                  type="text"
                  value={formData.lastName}
                  disabled={!canEditProfile}
                  onChange={(e) => handleChange("lastName", e.target.value)}
                  onBlur={() => handleBlur("lastName")}
                  maxLength={20}
                  error={
                    touchedFields.lastName ? formErrors.lastName : undefined
                  }
                  required
                  tooltip="info_last_name"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Input
                  label={t("email_address")}
                  type="email"
                  value={formData.email}
                  disabled
                  tooltip="info_email_address"
                />
              </div>
            </div>
          </Card>

          {/* Interface Preferences */}
          <Card className="p-6 space-y-6 tour-step-profile-lang tour-settings-preferences">
            <div className="flex items-center gap-3 mb-2">
              <Globe className="text-brand-dark" size={20} />
              <h4 className="text-sm font-black tracking-widest text-brand-dark dark:text-brand-white">
                {t("interface_preferences")}
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <Select
                disabled={!canEditProfile}
                label={t("language")}
                value={formData.language}
                onChange={(e) =>
                  setFormData({ ...formData, language: e.target.value })
                }
                required
                tooltip="info_language"
              >
                <option value="en" className="dark:bg-brand-card-dark">
                  {t("english_us")}
                </option>
                <option value="de" className="dark:bg-brand-card-dark">
                  {t("german_ch")}
                </option>
              </Select>
            </div>
          </Card>

          {(can("octosuite.settings.profile.edit") ||
            can("admin.settings.profile.edit") ||
            loginType === "platform") && (
            <div className="flex justify-end gap-3 pt-4">
              <Button
                variant="ghost"
                onClick={handleBackClick}
                disabled={loading}
                className="min-w-40 border border-gray-300 dark:border-gray-600 bg-white dark:bg-brand-text px-6 hover:bg-gray-50 dark:hover:bg-brand-hover-dark"
              >
                {t("discard_changes")}
              </Button>
              <Button
                variant="primary"
                className="px-10 tour-step-profile-save"
                onClick={handleSave}
                disabled={loading}
              >
                {loading ? t("saving") : t("save_changes")}
              </Button>
            </div>
          )}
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

export default ProfilePage;
