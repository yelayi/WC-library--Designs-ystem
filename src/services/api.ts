import axios from "axios";
import { markUserActivity } from "../hooks/useSessionKeepAlive";

export const getEnvValue = (key: string, defaultValue: string = ""): string => {
  if (
    typeof window !== "undefined" &&
    (window as any)._env_ &&
    (window as any)._env_[key]
  ) {
    return (window as any)._env_[key];
  }
  return (import.meta.env as any)?.[key] || defaultValue;
};

const getApiUrl = (): string => {
  return getEnvValue("VITE_API_URL", "https://dummy.iomarket.in");
};

const apiClient = axios.create({
  baseURL: getApiUrl(),
});

const getServiceVersion = (serviceName: string) => {
  if (serviceName === "whitelabel") {
    return (
      getEnvValue("VITE_WHITELABEL_VERSION") ||
      getEnvValue("VITE_SERVICE_VERSION", "v1")
    );
  }
  if (serviceName === "octopus") {
    return (
      getEnvValue("VITE_SERVICE_VERSION", "") ||
      getEnvValue("VITE_OCTOPUS_VERSION", "")
    );
  }
  if (serviceName === 'docprocess') {
    return getEnvValue('VITE_FILEGRAB_VERSION', 'v1');
  }
  const key = `VITE_${serviceName.toUpperCase()}_VERSION`;
  return getEnvValue(key, "");
};

apiClient.interceptors.request.use(
  (config) => {
    markUserActivity();

    console.log("env mode in wc", getEnvValue("VITE_SERVER_MODE"));
    const serverMode = getEnvValue(
      "VITE_SERVER_MODE",
      "development",
    ).toLowerCase();
    if (serverMode === "development") {
      return config;
    }

    if (config.url) {
      const match = config.url.match(
        /^\/?(cdm|service|octopus|settings|txn|grafana|fabricdata|ebill|email|docprocess|storage|whitelabel|rbac|ebillregistry)(\/.*|$)/,
      );
      if (match) {
        const serviceName = match[1];
        const version = getServiceVersion(serviceName);
        if (version && version.trim() !== "") {
          const remainingPath = match[2] || "";
          config.url = `/${version}/${serviceName}${remainingPath}`;
        }
      }
    }
    return config;
  },
  (error) => Promise.reject(error),
);

/**
 * Interceptor to handle unauthorized responses.
 * If a 401 Unauthorized is received, it redirects to the login page.
 * This is a robust way to manage expired sessions globally.
 */
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.error(
        "Unauthorized API call in web component library, redirecting to login.",
      );
      // window.location.href = '/login'; // Redirect to login page
    }
    return Promise.reject(error);
  },
);

export default apiClient;
