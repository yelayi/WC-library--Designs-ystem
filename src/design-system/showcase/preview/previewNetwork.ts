/**
 * Dev-preview network layer (only loaded by design-system.html, never by the library build).
 *
 * - GET requests go to the configured dev API as usual, so forms load real data.
 * - The permission lookup is answered locally with full access, so forms are editable.
 * - Every write (POST / PUT / PATCH / DELETE) is captured, NOT sent, and shown in the
 *   preview's request panel. Developers see the exact payload a form would send.
 */
import type { AxiosResponse, InternalAxiosRequestConfig } from "axios";
import apiClient from "../../../services/api";

/** Every permission the library checks, so the preview user can do everything. */
export const PREVIEW_PERMISSIONS = [
  "admin.companies.inbound.email.create",
  "admin.companies.inbound.email.edit",
  "admin.companies.inbound.sftp.create",
  "admin.companies.inbound.sftp.edit",
  "admin.companies.outbound.ebill.create",
  "admin.companies.outbound.ebill.edit",
  "admin.companies.outbound.email.create",
  "admin.companies.outbound.email.edit",
  "admin.companies.outbound.print.create",
  "admin.companies.outbound.print.edit",
  "admin.companies.processconfig.create",
  "admin.companies.processconfig.edit",
  "admin.companies.users.create",
  "admin.companies.users.edit",
  "admin.dashboard.view",
  "admin.settings.profile.edit",
  "admin.settings.profile.view",
  "admin.transaction.send",
  "octosuite.dashboard.view",
  "octosuite.settings.inbound.email.create",
  "octosuite.settings.inbound.email.edit",
  "octosuite.settings.inbound.sftp.create",
  "octosuite.settings.inbound.sftp.edit",
  "octosuite.settings.outbound.ebill.create",
  "octosuite.settings.outbound.ebill.edit",
  "octosuite.settings.outbound.email.create",
  "octosuite.settings.outbound.email.edit",
  "octosuite.settings.outbound.print.create",
  "octosuite.settings.outbound.print.edit",
  "octosuite.settings.processconfig.create",
  "octosuite.settings.processconfig.edit",
  "octosuite.settings.profile.edit",
  "octosuite.settings.user.create",
  "octosuite.settings.user.edit",
  "octosuite.transaction.list",
  "octosuite.transaction.send",
  "octosuite.user.edit",
];

export interface CapturedRequest {
  id: number;
  time: string;
  method: string;
  url: string;
  body: unknown;
  kind: "request" | "callback";
}

let nextId = 1;
let entries: CapturedRequest[] = [];
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

export const capturedRequests = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot: () => entries,
  clear() {
    entries = [];
    emit();
  },
};

const parseBody = (body: unknown): unknown => {
  if (typeof body !== "string") return body ?? null;
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
};

export const recordEntry = (
  method: string,
  url: string,
  body: unknown,
  kind: CapturedRequest["kind"] = "request",
) => {
  entries = [
    {
      id: nextId++,
      time: new Date().toLocaleTimeString(),
      method: method.toUpperCase(),
      url,
      body: parseBody(body),
      kind,
    },
    ...entries,
  ].slice(0, 50);
  emit();
};

/** A component callback such as onFinish / onCancel, shown in the same panel. */
export const recordCallback = (name: string, payload?: unknown) =>
  recordEntry("CALL", name, payload ?? null, "callback");

const isWrite = (method?: string) =>
  !!method && !["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase());

let installed = false;

export function installPreviewNetwork() {
  if (installed) return;
  installed = true;

  // axios client used by most services
  apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const url = `${config.baseURL ?? ""}${config.url ?? ""}`;
    const fake = (data: unknown) => {
      config.adapter = async () =>
        ({
          data,
          status: 200,
          statusText: "OK (preview)",
          headers: {},
          config,
        }) as AxiosResponse;
    };
    if (/\/permission-categories/.test(url)) {
      fake({ permission_categories: PREVIEW_PERMISSIONS });
    } else if (isWrite(config.method)) {
      recordEntry(config.method ?? "POST", url, config.data);
      fake({ success: true, preview: true });
    }
    return config;
  });

  // fetch() used by services/apiClient.ts
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const method =
      init?.method ?? (input instanceof Request ? input.method : "GET");
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
    if (isWrite(method)) {
      recordEntry(method, url, init?.body);
      return new Response(JSON.stringify({ success: true, preview: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return realFetch(input, init);
  };
}
