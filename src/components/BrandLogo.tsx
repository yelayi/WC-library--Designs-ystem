import React from "react";
import { ChannelType } from "../types"; // Assuming ChannelType is defined in ../types
import { Zap } from "lucide-react"; // Fallback icon from lucide-react

import { CHANNEL_LOGOS } from "../utils/logoPaths"; // Import the CHANNEL_LOGOS map from the utility file

// No longer need individual SVG imports or CHANNEL_LOGO_MAP as CHANNEL_LOGOS from logoPaths will be used directly.

interface BrandLogoProps {
  type: ChannelType;
  size?: number;
  className?: string;
  logoName?: string; // Added for more specific logo lookup
}

const normalizeLogoName = (value?: string) =>
  value?.toLowerCase().replaceAll(/[^a-z0-9]/g, "") || "";

export const BrandLogo: React.FC<BrandLogoProps> = ({
  type,
  size = 16,
  className = "",
  logoName,
}) => {
  const logoSrc = React.useMemo(() => {
    const normalizedLogoName = normalizeLogoName(logoName);
    if (normalizedLogoName && normalizedLogoName in CHANNEL_LOGOS) {
      return CHANNEL_LOGOS[normalizedLogoName as keyof typeof CHANNEL_LOGOS];
    }

    const normalizedType = normalizeLogoName(type);
    if (normalizedType in CHANNEL_LOGOS) {
      return CHANNEL_LOGOS[normalizedType as keyof typeof CHANNEL_LOGOS];
    }

    // Special handling for ChannelType.EMAIL if no specific logoName is provided
    if (type.toLocaleLowerCase() === ChannelType.EMAIL) {
      return CHANNEL_LOGOS.emailinbound;
    }

    return undefined;
  }, [type, logoName]);

  // Remove console.log as it's not needed in production
  if (logoSrc) {
    return (
      <img
        src={logoSrc}
        alt={`${logoName || type} logo`} // Use logoName for alt text if available, otherwise type
        width={size}
        height={size}
        className={`object-contain ${className}`}
      />
    );
  }

  // Fallback to a generic icon if no specific logo image is found for the type
  return (
    <Zap
      size={size}
      strokeWidth={1.5}
      className={`text-gray-300 ${className}`}
    />
  );
};
