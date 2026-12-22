import React from "react";
import {
  Mail,
  Printer,
  FileText,
  Send,
  Zap,
  Globe,
  Settings,
  LayoutGrid,
  LayoutDashboard,
  CreditCard,
  Users,
  Box,
  Package,
  MapPin,
  Tag,
  Bell,
  HelpCircle,
  PlayCircle,
  Search,
  ChevronDown,
  ChevronUp,
  Check,
  Plus,
  Minus,
  ExternalLink,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowRight,
  ArrowLeft,
  Menu,
  Grid3x3,
  RefreshCw,
  Monitor,
  ArrowRightLeft,
  Upload,
  ChevronRight,
  ChevronLeft,
  TrendingUp,
  Info,
  Shuffle,
  Shield,
  Calendar,
  X,
  Filter,
  Home,
  Archive,
  Layers,
  User,
  LogOut,
  SunMoon,
  Sun,
  Moon,
  AlertCircle,
  Camera,
  Eye,
  EyeOff,
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link,
  Image as ImageIcon,
  Trash2,
  Download,
  Share2,
  Lock,
  SlidersHorizontal,
  Key,
  Server,
  Activity,
  CircleDollarSign,
  DollarSign,
  Wallet,
  Banknote,
  Building,
  MoreHorizontal,
  Save,
  Edit,
  Copy,
  Terminal,
  Book,
  LucideProps,
} from "lucide-react";

 enum ChannelType {
  EMAIL = "email",
  EDI = "edi",
  EBILL = "ebill",
  PRINT = "print",
  EPOST = "epost",
  SFTP = "sftp",
  API = "api",
}

export const ChannelIcon: React.FC<{ type: ChannelType } & LucideProps> = ({
  type,
  ...props
}) => {
  switch (type) {
    case ChannelType.EMAIL:
      return <Mail {...props} style={{ color: "#57B5AB", ...props.style }} />;
    case ChannelType.EDI:
      return <Zap {...props} style={{ color: "#717C26", ...props.style }} />;
    case ChannelType.EBILL:
      return (
        <FileText {...props} style={{ color: "#474D22", ...props.style }} />
      );
    case ChannelType.PRINT:
      return (
        <Printer {...props} style={{ color: "#57B5AB", ...props.style }} />
      );
    case ChannelType.EPOST:
      return <Send {...props} style={{ color: "#717C26", ...props.style }} />;
    case ChannelType.SFTP:
      return <Archive {...props} />;
    case ChannelType.API:
      return <Server {...props} />;
    default:
      return <FileText {...props} />;
  }
};

export const BanknoteArrowUp: React.FC<{
  size?: number | string;
  className?: string;
  strokeWidth?: number;
}> = ({ size = 24, className, strokeWidth = 1.5 }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`lucide lucide-banknote-arrow-up-icon lucide-banknote-arrow-up ${className || ""}`}
  >
    <path d="M12 18H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5" />
    <path d="M18 12h.01" />
    <path d="M19 22v-6" />
    <path d="m22 19-3-3-3 3" />
    <path d="M6 12h.01" />
    <circle cx="12" cy="12" r="2" />
  </svg>
);

export const BanknoteArrowDown: React.FC<{
  size?: number | string;
  className?: string;
  strokeWidth?: number;
}> = ({ size = 24, className, strokeWidth = 1.5 }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`lucide lucide-banknote-arrow-down-icon lucide-banknote-arrow-down ${className || ""}`}
  >
    <path d="M12 18H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5" />
    <path d="m16 19 3 3 3-3" />
    <path d="M18 12h.01" />
    <path d="M19 16v6" />
    <path d="M6 12h.01" />
    <circle cx="12" cy="12" r="2" />
  </svg>
);

export {
  Mail,
  Printer,
  FileText,
  Send,
  Zap,
  Globe,
  Settings,
  LayoutGrid,
  LayoutDashboard,
  CreditCard,
  Users,
  Box,
  Package,
  MapPin,
  Tag,
  Bell,
  HelpCircle,
  PlayCircle,
  Search,
  ChevronDown,
  ChevronUp,
  Check,
  Plus,
  Minus,
  ExternalLink,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowRight,
  ArrowLeft,
  Menu,
  Grid3x3,
  RefreshCw,
  Monitor,
  ArrowRightLeft,
  Upload,
  ChevronRight,
  ChevronLeft,
  TrendingUp,
  Info,
  Shuffle,
  Shield,
  Calendar,
  X,
  Filter,
  Home,
  Archive,
  Layers,
  User,
  LogOut,
  SunMoon,
  Sun,
  Moon,
  AlertCircle,
  Camera,
  Eye,
  EyeOff,
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link,
  ImageIcon,
  Trash2,
  Download,
  Share2,
  Lock,
  SlidersHorizontal,
  Key,
  Server,
  Activity,
  CircleDollarSign,
  DollarSign,
  Wallet,
  Banknote,
  Building,
  MoreHorizontal,
  Save,
  Edit,
  Copy,
  Terminal,
  Book,
};
