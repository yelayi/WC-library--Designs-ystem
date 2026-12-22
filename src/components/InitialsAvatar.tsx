import React from "react";

interface InitialsAvatarProps {
  name?: string;
  avatarUrl?: string | null;
  className?: string;
}

const InitialsAvatar: React.FC<InitialsAvatarProps> = ({
  name,
  avatarUrl,
  className = "",
}) => {
  // If an avatar URL exists and doesn't contain ui-avatars.com, display it as an image
  if (avatarUrl && !avatarUrl.includes("ui-avatars.com")) {
    return (
      <img
        src={avatarUrl}
        alt={name || "User"}
        className={`${className} object-cover`}
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.style.display = "none";
          if (e.currentTarget.nextElementSibling) {
            (e.currentTarget.nextElementSibling as HTMLElement).style.display =
              "flex";
          }
        }}
      />
    );
  }

  // Fallback to initials if no valid avatar URL
  const getInitials = (str: string) => {
    if (!str) return "U"; // Default 'U' for User
    const parts = str.trim().split(" ").filter(Boolean);
    if (parts.length === 0) return "U";
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const initials = getInitials(name || "User");

  return (
    <div
      className={`flex items-center justify-center bg-[#474D22] text-white font-medium ${className}`}
      style={{ minWidth: "1.5rem", minHeight: "1.5rem" }}
      title={name || "User"}
    >
      {initials}
    </div>
  );
};

export default InitialsAvatar;
