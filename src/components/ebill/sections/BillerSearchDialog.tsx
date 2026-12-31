import React, { useEffect, useId, useState } from "react";
import { Search } from "lucide-react";
import { useTranslation } from "../../../language/LanguageContext";
import { Button, Input, Modal, cn, tw, type } from "../../../design-system";
import { BillerSearchResult } from "../types/ebill.types";

export interface BillerSearchDialogProps {
  open: boolean;
  onClose: () => void;
  /** Searches the eBill network by company name or biller id. */
  onSearch: (
    query: string,
  ) => Promise<BillerSearchResult[]> | BillerSearchResult[];
  /** The biller to show read-only. Called directly when the search finds exactly one. */
  onSelect: (biller: BillerSearchResult) => void;
}

/**
 * "Search Biller" dialog of the eBill Search & Switch flow.
 * One match opens straight away; several are listed to pick from.
 */
export const BillerSearchDialog: React.FC<BillerSearchDialogProps> = ({
  open,
  onClose,
  onSearch,
  onSelect,
}) => {
  const { t } = useTranslation();
  const formId = useId();
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<BillerSearchResult[] | null>(null);

  // Each opening starts with an empty search.
  useEffect(() => {
    if (open) {
      setQuery("");
      setError(null);
      setResults(null);
      setSearching(false);
    }
  }, [open]);

  const choose = (biller: BillerSearchResult) => {
    onSelect(biller);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setError(t("biller_search_query_required"));
      setResults(null);
      return;
    }
    setError(null);
    setSearching(true);
    try {
      const found = (await onSearch(trimmed)) ?? [];
      if (found.length === 1) {
        choose(found[0]);
        return;
      }
      setResults(found);
    } catch (err) {
      console.error("Biller search failed:", err);
      setError(t("biller_search_failed"));
      setResults(null);
    } finally {
      setSearching(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("search_biller")}
      closeOnOverlayClick={!searching}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={searching}>
            {t("cancel")}
          </Button>
          <Button
            type="submit"
            form={formId}
            loading={searching}
            leftIcon={<Search size={15} aria-hidden />}
          >
            {t("search")}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate>
        <Input
          label={t("company_name_or_biller_id")}
          required
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (error) setError(null);
          }}
          placeholder={t("enter_company_name_or_biller_id")}
          error={error ?? undefined}
          autoFocus
        />
      </form>

      {results && (
        <div className={cn("mt-5 pt-4 border-t", tw.divider)}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-brand-text dark:text-white">
              {t("biller_search_results")}
            </span>
            <span className={cn(type.caption, "tabular-nums")}>
              {t("billers_found", { count: results.length })}
            </span>
          </div>

          {results.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <p className={type.bodySmall}>{t("no_biller_found")}</p>
              <Button
                variant="link"
                size="sm"
                onClick={() => {
                  setQuery("");
                  setResults(null);
                }}
              >
                {t("clear_search")}
              </Button>
            </div>
          ) : (
            <ul
              className={cn("divide-y max-h-64 overflow-y-auto", tw.divider)}
              aria-label={t("biller_search_results")}
            >
              {results.map((biller) => (
                <li
                  key={biller.billerId}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-brand-text dark:text-white truncate">
                      {biller.legalName}
                    </p>
                    <p className={cn(type.caption, "flex flex-wrap gap-x-2")}>
                      <span className="font-mono tabular-nums text-brand-dark dark:text-brand-light-green">
                        {biller.billerId}
                      </span>
                      {[biller.enterpriseId, biller.city, biller.sector]
                        .filter(Boolean)
                        .map((part) => (
                          <span key={part}>· {part}</span>
                        ))}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => choose(biller)}>
                    {t("view")}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Modal>
  );
};

export default BillerSearchDialog;
