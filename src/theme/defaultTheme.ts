import { ThemeConfig } from "./useTheme";

const defaultTheme: ThemeConfig = {
  companyName: "iomarket AG",
  tenantId: "default",
  partner_name: "default",
  theme: {
    light: {
      ui: {
        primary: "#474D22",
        secondary: "#FCFCEB",
        background: "#FCFCEB",
      },
      status: {
        error: "#DA1E28",
        info: "#0043CE",
        success: "#198038",
        warning: "#F1C21B",
      },
      logo: {
        faviconUrl: "",
        logoCollapsedUrl: "",
        logoUrl: "",
        width: "140px",
      },
    },
    dark: {
      ui: {
        primary: "#717C26",
        secondary: "#0A0A0A",
        background: "#050505",
      },
      status: {
        error: "#DA1E28",
        info: "#0043CE",
        success: "#198038",
        warning: "#F1C21B",
      },
      logo: {
        faviconUrl: "",
        logoCollapsedUrl: "",
        logoUrl: "",
        width: "140px",
      },
    },
  },
  fonts: {
    family: "'Inter', sans-serif",
    "size-base": "14px",
  },
  borderRadius: "4px",
};

export default defaultTheme;

// IO-market theme

// const defaultTheme: ThemeConfig = {
//   companyName: "IO-Market",
//   tenantId: "ORG1",
//   theme: {
//     dark: {
//       logo: {
//         faviconUrl: "https://cdn.example.com/tenants/org_12345/favicon.ico",
//         logoCollapsedUrl: "https://cdn.example.com/tenants/org_12345/logo-icon.png",
//         logoUrl: "https://portal.netgate.io-procurement.com/ngtFiles/netgate05/ngtSysImages/instance/logo-iomarket.png",
//         width: "140px"
//       },
//       ui: {
//         background: "#161616",
//         primary: "#474D22",
//         secondary: "#FCFCEB"
//       },
//       status: {
//         error: "#EF4444",
//         info: "#3B82F6",
//         success: "#10B981",
//         warning: "#F59E0B"
//       }
//     },
//     light: {
//       logo: {
//         faviconUrl: "https://cdn.example.com/tenants/org_12345/favicon.ico",
//         logoCollapsedUrl: "https://cdn.example.com/tenants/org_12345/logo-icon.png",
//         logoUrl: "https://portal.netgate.io-procurement.com/ngtFiles/netgate05/ngtSysImages/instance/logo-iomarket-white.png",
//         width: "140px"
//       },
//       ui: {
//         background: "#F8FAFC",
//         primary: "#2563EB",
//         secondary: "#475569"
//       },
//       status: {
//         error: "#EF4444",
//         info: "#3B82F6",
//         success: "#10B981",
//         warning: "#F59E0B"
//       }
//     }
//   },
//   fonts: {
//     family: "'Inter', sans-serif",
//     'size-base': '14px',
//   },
//   borderRadius: '8px',
// }

// const defaultTheme: ThemeConfig = {
//   tenant: 'default',
//   colors: {
//     light: {
//       primary: '#2563EB',
//       secondary: '#475569',
//       background:"#F8FAFC"
//       // accent: '#F59E0B',
//       // 'brand-bright': '#57B5AB',
//       // 'brand-medium': '#717C26',
//       // 'brand-dark': '#474D22',
//       // background: '#FCFCEB',
//       // surface: '#FFFFFF',
//       // 'text-primary': '#161616',
//       // 'text-secondary': '#718096',
//       // border: '#E5E7EB',
//       // hover: '#F3F4F6',
//       // // ui colours (overridden by tenant API / dummyJson)
//       // 'brand-background': '#FCFCEB',
//       // 'brand-primary': '#4F46E5',
//       // 'brand-secondary': '#06B6D4',
//       // // status colours
//       // 'status-error': '#EF4444',
//       // 'status-info': '#3B82F6',
//       // 'status-success': '#10B981',
//       // 'status-warning': '#F59E0B',
//     },
//     dark: {
//       primary: '#2563EB',
//       secondary: '#475569',
//       background:"#F8FAFC"
//       // 'primary-light': '#6366F1',
//       // secondary: '#0891B2',
//       // accent: '#D97706',
//       // 'brand-bright': '#4D9A92',
//       // 'brand-medium': '#606A1D',
//       // 'brand-dark': '#363A19',
//       // background: '#050505',
//       // surface: '#111111',
//       // 'text-primary': '#EDEDED',
//       // 'text-secondary': '#A0AEC0',
//       // border: '#262626',
//       // hover: '#1A1A1A',
//       // // ui colours (overridden by tenant API / dummyJson)
//       // 'brand-background': '#050505',
//       // 'brand-primary': '#4338CA',
//       // 'brand-secondary': '#0891B2',
//       // // status colours
//       // 'status-error': '#EF4444',
//       // 'status-info': '#3B82F6',
//       // 'status-success': '#10B981',
//       // 'status-warning': '#F59E0B',
//     },
//   },
//   fonts: {
//     family: "'Inter', sans-serif",
//     'size-base': '14px',
//   },
//   borderRadius: '8px',
//   logo: '',
// };
