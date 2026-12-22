import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { federation } from '@module-federation/vite';
// import fs from 'fs';

export default defineConfig({
  base: '/wc/',
  server: {
    port: 3003,
    strictPort: true,
    cors: true,
    headers: {
      'Access-Control-Allow-Origin': '*',
    }
  },
  optimizeDeps: {
    exclude: [
      '@module-federation/vite',
      '@module-federation/runtime',
      '@module-federation/sdk',
      'react',
      'react-dom',
      'react-dom/client',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      'zustand',
      'zustand/react',
      'zustand/middleware',
      'zustand/vanilla',
    ],
  },
  plugins: [
    react(),
    tailwindcss(),
    federation({
      dts: false,
      name: 'web_component_library',
      filename: 'remoteEntry.js',
      manifest: true,
      exposes: {
        './core': "./src/index.ts",
        // Theme Engine 
        './ThemeProvider': './src/theme/ThemeProvider.tsx',
        './useTheme': './src/theme/useTheme.ts',
        './defaultTheme': './src/theme/defaultTheme.ts',

        // Design System (tokens + components) and its living documentation
        './design-system': './src/design-system/index.ts',
        './DesignSystemShowcase': './src/design-system/showcase/DesignSystemShowcase.tsx',

        // Language Engine
        './LanguageContext': './src/language/LanguageContext.tsx',

        // Shared UI Components
        './Topbar': './src/components/Topbar.tsx',
        './Icons': './src/components/Icons.tsx',
        './UserForm': './src/components/UserForm.tsx',
        './ProfilePage': './src/components/ProfilePage.tsx',
        './FlowDiagram': './src/components/FlowDiagram.tsx',
        './Logs': './src/components/Logs.tsx',
        './SettingsLogs': './src/components/SettingsLogs.tsx',
        './DocumentPreview': './src/components/DocumentPreview.tsx',

        // Features
        './EBillConfiguration': './src/components/EBillConfiguration.tsx',
        './EdiConfiguration': './src/components/EdiConfiguration.tsx',
        './EmailConfiguration': './src/components/EmailConfiguration.tsx',
        './PrintConfiguration': './src/components/PrintConfiguration.tsx',
        './SftpConfiguration': './src/components/SftpConfiguration.tsx',
        './EmailInboundConfiguration': './src/components/EmailInboundConfiguration.tsx',
        './ProcessConfiguration': './src/components/ProcessConfiguration.tsx',
        './ApiConfiguration': './src/components/ApiConfiguration.tsx',
        './UserDetailPage': './src/components/UserDetailPage.tsx',
        './InvoiceTable': './src/components/InvoiceTable.tsx',
        './OrganisationList': './src/components/OrganisationList.tsx',
        './DirectoryUserList': './src/components/DirectoryUserList.tsx',
        './CreateCompanyModal': './src/components/CreateCompanyModal.tsx',
        './AddUserModal': './src/components/AddUserModal.tsx',
        './DigitalTransformationChart': './src/components/DigitalTransformationChart.tsx',
        './DebitDirectTab': './src/components/DebitDirectTab.tsx',
        // SMART-DOCS Shared Web Components
        './smartdocs/BatchTable': './src/components/smartdocs/BatchTable.tsx',
        './smartdocs/DocumentTable': './src/components/smartdocs/DocumentTable.tsx',
        './smartdocs/DocumentPreview': './src/components/smartdocs/DocumentPreview.tsx',
        './smartdocs/DocumentPreviewForm': './src/components/smartdocs/DocumentPreviewForm.tsx',
        './smartdocs/HistoryTable': './src/components/smartdocs/HistoryTable.tsx',
      },
      shared: {
        'react': { singleton: true },
        'react-dom': { singleton: true },
        'react-dom/client': { singleton: true },
        'react/jsx-runtime': { singleton: true },
        'react/jsx-dev-runtime': { singleton: true },
        'recharts': { singleton: true },
        'react-is': { singleton: true },
        'zustand': { singleton: true },
        'zustand/react': { singleton: true },
        'zustand/middleware': { singleton: true },
        'zustand/vanilla': { singleton: true }
      },
    }),
  ],
  build: {
    outDir: 'dist',
    sourcemap: false,
    target: 'esnext',
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        assetFileNames: (assetInfo) => {
          const names = assetInfo.names || (assetInfo.name ? [assetInfo.name] : []);
          if (names.some((n: string) => n.endsWith('.css'))) {
            return 'style.css';
          }
          return 'assets/[name]-[hash][extname]';
        },
      },
    },
  },
});

