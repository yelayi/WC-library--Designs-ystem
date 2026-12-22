import React, { useRef, useState, useEffect } from "react";
import { useTranslation } from "../../../language/LanguageContext";
import { useToast } from "../../ToastContext";
import { Camera, Trash2 } from "../../Icons";
import { EBILL_LOGO_FILE_ACCEPT } from "../constants/ebill.constants";
import { LangType } from "../types/ebill.types";
import {
  deleteBillerAsset,
  getBillerAsset,
  getEBillProblemDetails,
} from "../../../services/ebill";

interface LogoUploaderProps {
  activeLang: LangType;
  billerId?: string | number;
  activeAssetId?: string;
  canEditLogo: boolean;
  isUploadingActiveLogo: boolean;
  handleLogoFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

const logoCache = new Map<string, string>();

export const LogoUploader: React.FC<LogoUploaderProps> = ({
  activeLang,
  billerId,
  activeAssetId,
  canEditLogo,
  isUploadingActiveLogo,
  handleLogoFileChange,
}) => {
  const { t } = useTranslation();
  const toast = useToast();
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>();
  const [isDeletingLogo, setIsDeletingLogo] = useState(false);

  useEffect(() => {
    const handleUpload = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail?.lang === activeLang) {
        if (billerId && activeAssetId) {
          getBillerAsset(billerId, activeAssetId)
            .then((blob) => {
              const reader = new FileReader();
              reader.onloadend = () => {
                const dataUrl = reader.result as string;
                logoCache.set(`${billerId}_${activeAssetId}`, dataUrl);
                setLogoDataUrl(dataUrl);
              };
              reader.readAsDataURL(blob);
            })
            .catch(() => {
              setLogoDataUrl(undefined);
              if (billerId && activeAssetId) {
                logoCache.delete(`${billerId}_${activeAssetId}`);
              }
              toast.error(
                t("failed_to_refresh_logo") ||
                  "Failed to refresh logo after upload",
                { position: "bottom" },
              );
            });
        }
      }
    };
    window.addEventListener("ebill-logo-uploaded", handleUpload);
    return () =>
      window.removeEventListener("ebill-logo-uploaded", handleUpload);
  }, [activeLang, billerId, activeAssetId, t, toast]);

  useEffect(() => {
    let active = true;
    if (billerId && activeAssetId) {
      const cacheKey = `${billerId}_${activeAssetId}`;
      if (logoCache.has(cacheKey)) {
        setLogoDataUrl(logoCache.get(cacheKey));
        return;
      }
      setLogoDataUrl(undefined);
      getBillerAsset(billerId, activeAssetId)
        .then((blob) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            if (active) {
              const dataUrl = reader.result as string;
              logoCache.set(cacheKey, dataUrl);
              setLogoDataUrl(dataUrl);
            }
          };
          reader.readAsDataURL(blob);
        })
        .catch(() => {
          // Initial load failure shouldn't show toast, per previous behavior
          if (active) {
            setLogoDataUrl(undefined);
            logoCache.delete(cacheKey);
          }
        });
    } else {
      setLogoDataUrl(undefined);
    }
    return () => {
      active = false;
    };
  }, [billerId, activeAssetId, activeLang]);

  const triggerUpload = () => {
    logoInputRef.current?.click();
  };

  const handleDeleteLogo = async (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    event.preventDefault();
    event.stopPropagation();

    if (
      !canEditLogo ||
      !billerId ||
      !activeAssetId ||
      isDeletingLogo ||
      isUploadingActiveLogo
    ) {
      return;
    }

    setIsDeletingLogo(true);
    try {
      await deleteBillerAsset(billerId, activeAssetId);
      logoCache.delete(`${billerId}_${activeAssetId}`);
      setLogoDataUrl(undefined);
      if (logoInputRef.current) {
        logoInputRef.current.value = "";
      }
      toast.success(
        t("logo_deleted_successfully") || "Logo deleted successfully",
        { position: "bottom" },
      );
    } catch (error: any) {
      const details = getEBillProblemDetails(error);
      const errorMessage =
        details.detail ||
        details.title ||
        error?.response?.data?.message ||
        error?.message ||
        t("failed_to_delete_logo") ||
        "Failed to delete logo";
      toast.error(errorMessage, { position: "bottom" });
    } finally {
      setIsDeletingLogo(false);
    }
  };

  return (
    <div className="md:col-span-1">
      <input
        ref={logoInputRef}
        type="file"
        accept={EBILL_LOGO_FILE_ACCEPT}
        className="hidden"
        onChange={handleLogoFileChange}
        disabled={isUploadingActiveLogo || isDeletingLogo}
      />
      <div className="relative w-full aspect-square">
        <button
          type="button"
          className={`relative w-full h-full rounded-[6px] border-2 bg-gray-50/60 dark:bg-brand-hover-dark ${
            canEditLogo ? "border-dashed" : "border-solid"
          } border-gray-200 dark:border-brand-border-gray flex flex-col items-center justify-center gap-4 text-center p-8 group overflow-hidden ${
            canEditLogo
              ? "hover:border-brand-dark transition-colors cursor-pointer"
              : "cursor-not-allowed opacity-75"
          }`}
          onClick={() => canEditLogo && triggerUpload()}
          disabled={!canEditLogo || isUploadingActiveLogo || isDeletingLogo}
        >
          {logoDataUrl && (
            <>
              <img
                src={logoDataUrl}
                alt={`${activeLang.toLowerCase()} logo`}
                className={`max-h-full max-w-full object-contain transition-all ${
                  canEditLogo ? "group-hover:blur-[2px]" : ""
                }`}
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                  if (billerId && activeAssetId) {
                    logoCache.delete(`${billerId}_${activeAssetId}`);
                  }
                  setLogoDataUrl(undefined);
                  toast.error(
                    t("failed_to_load_branding_logo") ||
                      "Failed to load branding logo",
                    { position: "bottom" },
                  );
                }}
              />
              {canEditLogo && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/20 backdrop-blur-[1px] dark:bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="px-5 h-10 inline-flex items-center bg-brand-dark text-white text-sm font-bold rounded-[6px] shadow-lg">
                    {isUploadingActiveLogo ? t("uploading") : t("edit")}
                  </span>
                </div>
              )}
            </>
          )}
          {!logoDataUrl && canEditLogo && (
            <>
              <div className="w-12 h-12 flex items-center justify-center text-gray-400 group-hover:text-brand-dark transition-colors">
                <Camera size={32} strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-[10px] font-bold tracking-wider text-gray-500 dark:text-gray-400">
                  {t("company_logo")}
                </p>
                <p className="text-[9px] text-gray-400 font-bold uppercase mt-1">
                  {isUploadingActiveLogo
                    ? t("uploading")
                    : activeAssetId || t("png_jpg")}
                </p>
              </div>
            </>
          )}
          {!logoDataUrl && !canEditLogo && (
            <div className="text-center">
              <p className="text-[10px] font-bold text-gray-400 uppercase">
                {t("company_logo")}
              </p>
              <p className="text-[9px] text-gray-500 mt-2">
                {t("logo_asset_not_available_for_language")}
              </p>
            </div>
          )}
        </button>

        {logoDataUrl && canEditLogo && (
          <button
            type="button"
            onClick={handleDeleteLogo}
            disabled={isDeletingLogo || isUploadingActiveLogo}
            title={t("delete_logo") || "Delete logo"}
            aria-label={t("delete_logo") || "Delete logo"}
            className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isDeletingLogo ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Trash2 size={15} />
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default LogoUploader;
