import React, { useState, useEffect } from "react";
import { Card, Button } from "./UI";
import { ChannelType } from "../types";
import { BrandLogo } from "./BrandLogo";
import { ListOrdered, ChevronUp, ChevronDown } from "./Icons";
import { useTranslation } from "../language/LanguageContext";
import { useToast } from "./ToastContext";
import {
  getDeliveryRouting,
  updateDeliveryRouting,
} from "../services/cdm";

export interface ChannelPriorityProps {
  initialChannels?: Array<{
    id: string;
    type: ChannelType | string;
    key: string;
    name: string;
  }>;
  onSave?: (
    channels: Array<{
      id: string;
      type: ChannelType | string;
      key: string;
      name: string;
    }>,
  ) => void;
  onCancel?: () => void;
  isEmbed?: boolean;
  entityId?: string;
}

const mapPreferencesToChannels = (
  preference: any[],
  defaultChannels: Array<{
    id: string;
    type: ChannelType | string;
    key: string;
    name: string;
  }>,
) => {
  const validPrefs = (preference || []).filter((pref) => pref && pref.channel);
  const sortedPref = [...validPrefs].sort(
    (a: any, b: any) => (a.priority || 0) - (b.priority || 0),
  );
  return sortedPref.map((pref: any) => {
    const channelStr = String(pref.channel);
    const channelUpper = channelStr.toUpperCase();
    const channelLower = channelStr.toLowerCase();
    const matched = defaultChannels.find(
      (c) => c.type.toUpperCase() === channelUpper,
    );
    if (matched) {
      return matched;
    }
    return {
      id: channelLower,
      type: pref.channel as ChannelType,
      key: `${channelLower}_gateway`,
      name: channelStr,
    };
  });
};

const defaultChannels = [
  { id: "ebill", type: ChannelType.EBILL, key: "ebill_network", name: "eBill" },
  { id: "email", type: ChannelType.EMAIL, key: "email_gateway", name: "eMail" },
  {
    id: "print",
    type: ChannelType.PRINT,
    key: "physical_print",
    name: "Print",
  },
];

export const ChannelPriority: React.FC<ChannelPriorityProps> = ({
  initialChannels,
  onSave,
  onCancel,
  isEmbed = false,
  entityId,
}) => {
  const { t } = useTranslation();
  const toast = useToast();

  const [channels, setChannels] = useState(initialChannels || defaultChannels);
  const [loading, setLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [noConfigError, setNoConfigError] = useState(false);

  useEffect(() => {
    if (initialChannels && !entityId) {
      setChannels(initialChannels);
    }
  }, [initialChannels, entityId]);

  useEffect(() => {
    const fetchPriority = async () => {
      if (!entityId) return;
      setLoading(true);
      try {
        const response = await getDeliveryRouting(entityId);
        const preference = response.data?.channel_preference;
        if (preference && Array.isArray(preference) && preference.length > 0) {
          const mappedChannels = mapPreferencesToChannels(
            preference,
            defaultChannels,
          );
          setChannels(mappedChannels);
          setNoConfigError(false);
        } else {
          setChannels(defaultChannels);
          setNoConfigError(false);
        }
      } catch (err: any) {
        console.error("Failed to fetch channel priority:", err);
        if (err.response?.status === 404 || err.message?.includes("404")) {
          setNoConfigError(true);
        } else {
          toast.error(err.message || t("something_went_wrong"));
          setChannels(initialChannels || defaultChannels);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchPriority();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entityId]);

  const handleMove = (index: number, direction: "up" | "down") => {
    const newOrder = [...channels];
    if (direction === "up" && index > 0) {
      [newOrder[index], newOrder[index - 1]] = [
        newOrder[index - 1],
        newOrder[index],
      ];
    } else if (direction === "down" && index < newOrder.length - 1) {
      [newOrder[index], newOrder[index + 1]] = [
        newOrder[index + 1],
        newOrder[index],
      ];
    }
    setChannels(newOrder);
  };

  const handleSave = async () => {
    if (entityId) {
      setSaveLoading(true);
      try {
        const payload = {
          DeliveryRouting: {
            channel_preference: channels.map((c, index) => ({
              priority: index + 1,
              channel: c.type.toLowerCase(),
            })),
          },
        };
        await updateDeliveryRouting(entityId, payload);
        toast.success(
          t("channel_priority_saved_successfully") ||
            "Channel priority saved successfully",
        );
        if (onSave) {
          onSave(channels);
        }
      } catch (error: any) {
        console.error("Failed to save channel priority:", error);
        toast.error(
          error.message ||
            t("failed_to_save_channel_priority") ||
            "Failed to save channel priority",
        );
      } finally {
        setSaveLoading(false);
      }
    } else if (onSave) {
      onSave(channels);
    }
  };

  if (loading) {
    return (
      <Card
        className={`${isEmbed ? "w-full" : "max-w-2xl mx-auto"} p-8 text-center`}
      >
        <div className="p-10 text-center text-gray-400 font-bold tracking-widest uppercase animate-pulse">
          {t("loading") || "Loading…"}
        </div>
      </Card>
    );
  }

  if (noConfigError) {
    return (
      <div
        className={`${isEmbed ? "w-full" : "max-w-2xl mx-auto"} p-8 text-center text-red-500 font-bold dark:text-red-400 animate-in fade-in duration-300`}
      >
        {t("no_service_configuration") || "No Service configuration"}
      </div>
    );
  }

  const content = (
    <Card
      className={`${isEmbed ? "w-full" : "max-w-2xl mx-auto"} p-0 overflow-hidden border-gray-200 dark:border-brand-secondary-dark shadow-lg`}
    >
      <div className="p-6 bg-gray-50 dark:bg-brand-hover-dark border-b border-gray-200 dark:border-brand-secondary-dark flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ListOrdered className="text-brand-medium" size={20} />
          <h3 className="text-sm font-bold text-brand-dark dark:text-white uppercase tracking-widest">
            {t("processing_order")}
          </h3>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
          {t("drag_to_reorder")}
        </p>
      </div>

      <div className="divide-y divide-gray-100 dark:divide-brand-border-dark bg-white dark:bg-brand-text">
        {channels.map((channel, index) => (
          <div
            key={channel.id}
            className="p-6 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-brand-darkest transition-colors group"
          >
            <div className="flex items-center gap-6">
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shadow-sm transition-colors ${index === 0 ? "bg-brand-dark text-white" : "bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-gray-400"}`}
              >
                {index + 1}
              </span>
              <div className="flex items-center gap-4">
                <BrandLogo
                  type={channel.type as ChannelType}
                  logoName={
                    channel.type.toLowerCase() === "email"
                      ? "emailoutbound"
                      : undefined
                  }
                  size={40}
                />
                <div>
                  <p className="text-sm font-bold text-brand-text dark:text-white">
                    {channel.name || channel.id}
                  </p>
                  <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">
                    {index === 0
                      ? t("primary_channel")
                      : `${t("fallback_priority")} ${index}`}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => handleMove(index, "up")}
                disabled={index === 0}
                className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-brand-border-dark transition-colors ${index === 0 ? "text-gray-200 dark:text-gray-700 cursor-not-allowed" : "cursor-pointer text-gray-500 dark:text-gray-400"}`}
              >
                <ChevronUp size={20} />
              </button>
              <button
                onClick={() => handleMove(index, "down")}
                disabled={index === channels.length - 1}
                className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-brand-border-dark transition-colors ${index === channels.length - 1 ? "text-gray-200 dark:text-gray-700 cursor-not-allowed" : "cursor-pointer text-gray-500 dark:text-gray-400"}`}
              >
                <ChevronDown size={20} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="p-6 bg-gray-50 dark:bg-brand-hover-dark border-t border-gray-200 dark:border-brand-secondary-dark flex justify-end gap-4">
        <Button
          variant="ghost"
          onClick={onCancel}
          className="w-40 border border-gray-300 dark:border-gray-600 bg-white dark:bg-brand-text px-10 hover:bg-gray-50 dark:hover:bg-brand-hover-dark"
        >
          {t("cancel")}
        </Button>
        <Button
          onClick={handleSave}
          className="px-8 shadow-lg"
          disabled={saveLoading}
        >
          {saveLoading ? "..." : t("save_order")}
        </Button>
      </div>
    </Card>
  );

  if (isEmbed) {
    return <div className="animate-in fade-in duration-300">{content}</div>;
  }

  return (
    <div className="p-6 space-y-8 max-w-[1200px] mx-auto animate-in fade-in duration-500">
      {content}
    </div>
  );
};

export default ChannelPriority;
