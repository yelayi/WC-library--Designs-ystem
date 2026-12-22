import React from "react";
import { useTranslation } from "../../../language/LanguageContext";
import { EBillData, LangType } from "../types/ebill.types";

import { getBrandingFieldKey } from "../utils/ebillValidation";
import { extractLogoAssetId } from "../utils/ebillPayloadMapper";
import { get } from "lodash";
import { Divider, FormSection, Input, Select } from "../../../design-system";
import { LanguageTabs } from "./LanguageTabs";
import { LogoUploader } from "./LogoUploader";

import { DisplayNameField } from "../fields/DisplayNameField";

interface BrandingSectionProps {
  formData: EBillData;
  activeLang: LangType;
  handleBrandingTabChange: (lang: LangType) => void;
  uploadingLogoLang: LangType | null;
  handleLogoFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  handleBrandingChange: (
    lang: LangType,
    fieldPath: string,
    value: string,
  ) => void;
  handleBrandingBlur: (lang: LangType, fieldPath: string) => void;
  errors: Record<string, string>;
  shouldShowFieldError: (fieldKey: string) => boolean;
  loading: boolean;
  isEditEbillDisabled: boolean;
}

export const BrandingSection: React.FC<BrandingSectionProps> = ({
  formData,
  activeLang,
  handleBrandingTabChange,
  uploadingLogoLang,
  handleLogoFileChange,
  handleBrandingChange,
  handleBrandingBlur,
  errors,
  shouldShowFieldError,
  loading,
  isEditEbillDisabled,
}) => {
  const { t } = useTranslation();
  const activeLocalizedEntry = formData.localizedData[activeLang] || {};
  const activeAssetId =
    activeLocalizedEntry.assetId ||
    extractLogoAssetId(activeLocalizedEntry.logo);
  const canEditLogo = !!activeAssetId && !isEditEbillDisabled;
  const isUploadingActiveLogo = uploadingLogoLang === activeLang;

  const getBrandingError = (fieldPath: string): string | undefined => {
    const fieldKey = getBrandingFieldKey(activeLang, fieldPath);
    return shouldShowFieldError(fieldKey) ? errors[fieldKey] : undefined;
  };

  const disabled = loading || isEditEbillDisabled;
  const entry = formData.localizedData[activeLang];
  const valueOf = (path: string): string => get(entry, path, "") ?? "";
  /** Props shared by every branding text field: value, change, blur and error for one field path. */
  const bind = (path: string) => ({
    value: valueOf(path),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      handleBrandingChange(activeLang, path, e.target.value),
    onBlur: () => handleBrandingBlur(activeLang, path),
    error: getBrandingError(path),
    disabled,
  });

  return (
    <div className="space-y-8 animate-in slide-in-from-right-2 duration-300">
      <LanguageTabs
        activeLang={activeLang}
        onTabChange={handleBrandingTabChange}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
        <LogoUploader
          activeLang={activeLang}
          billerId={formData.billerId}
          activeAssetId={activeAssetId}
          canEditLogo={canEditLogo}
          isUploadingActiveLogo={isUploadingActiveLogo}
          handleLogoFileChange={handleLogoFileChange}
        />

        <div className="md:col-span-2 space-y-8">
          <FormSection columns={2}>
            <FormSection.Full>
              <DisplayNameField
                value={valueOf("displayName")}
                activeLang={activeLang}
                onChange={(value) =>
                  handleBrandingChange(activeLang, "displayName", value)
                }
                onBlur={() => handleBrandingBlur(activeLang, "displayName")}
                error={getBrandingError("displayName")}
                disabled={disabled}
              />
            </FormSection.Full>
            <Input
              type="email"
              label={t("email_address")}
              {...bind("emailAddress")}
            />
            <Input label={t("website")} {...bind("website")} />
            <Input
              label={t("phone_country_code")}
              {...bind("phone.countryCode")}
            />
            <Input
              label={t("phone_number")}
              {...bind("phone.nationalNumber")}
              required={!!get(entry, "phone.countryCode")}
              maxLength={18}
              minLength={8}
            />
          </FormSection>

          <Divider />

          <FormSection title={t("physical_address")} columns={2}>
            <Input
              label={t("street")}
              required
              {...bind("address.streetName")}
            />
            <Input
              label={t("building_number")}
              {...bind("address.buildingNumber")}
            />
            <Input
              label={t("postal_code")}
              required
              {...bind("address.postalCode")}
            />
            <Input label={t("city")} required {...bind("address.city")} />
            <FormSection.Full>
              <Select
                label={t("country")}
                required
                placeholder={t("select_country")}
                options={["LI", "CH"]}
                {...bind("address.countryCode")}
              />
            </FormSection.Full>
          </FormSection>
        </div>
      </div>
    </div>
  );
};

export default BrandingSection;
