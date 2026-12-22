import React from "react";
import { useTranslation } from "../../../language/LanguageContext";
import { TabType } from "../types/ebill.types";
import { EBILL_TABS } from "../constants/ebill.constants";
import { Button } from "../../../design-system";

interface FooterActionsProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  loading: boolean;
  isEditMode: boolean;
  goBack: () => void;
  handleSaveDetailsNext: () => void;
  submitForm: () => void;
  isEditEbillDisabled?: boolean;
  isAdmin?: boolean;
}

export const FooterActions: React.FC<FooterActionsProps> = ({
  activeTab,
  setActiveTab,
  loading,
  isEditMode,
  goBack,
  handleSaveDetailsNext,
  submitForm,
  isEditEbillDisabled = false,
  // isAdmin,
}) => {
  const { t } = useTranslation();

  const getButtonText = (): string => {
    if (loading) return t("saving");
    if (isEditMode) return t("update");
    return t("create");
  };

  return (
    <div className="px-6 lg:px-10 py-5 border-t border-gray-100 dark:border-brand-border-dark flex flex-wrap items-center justify-end gap-3 bg-gray-50/60 dark:bg-brand-hover-dark">
      {activeTab === EBILL_TABS.DETAILS ? (
        <>
          <Button
            variant="outline"
            onClick={goBack}
            disabled={loading}
            className="min-w-32"
          >
            {t("cancel")}
          </Button>
          <Button
            onClick={
              isEditEbillDisabled
                ? () => setActiveTab(EBILL_TABS.BRANDING)
                : handleSaveDetailsNext
            }
            disabled={loading}
            className="min-w-40"
          >
            {isEditEbillDisabled ? t("next") : t("save_next")}
          </Button>
        </>
      ) : (
        <>
          <Button
            variant="outline"
            onClick={() => setActiveTab(EBILL_TABS.DETAILS)}
            disabled={loading}
            className="min-w-32"
          >
            {t("back")}
          </Button>
          {!isEditEbillDisabled && (
            <Button onClick={submitForm} loading={loading} className="min-w-40">
              {getButtonText()}
            </Button>
          )}
        </>
      )}
    </div>
  );
};

export default FooterActions;
