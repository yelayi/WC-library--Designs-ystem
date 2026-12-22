import "@testing-library/jest-dom";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

afterEach(() => {
  cleanup();
});

(globalThis as any).jest = vi;

// Polyfill localStorage and sessionStorage for Node 26+ JSDOM environment
const jsdomStorage = (globalThis as any).jsdom?.window?.localStorage;
if (jsdomStorage) {
  Object.defineProperty(globalThis, "localStorage", {
    value: jsdomStorage,
    configurable: true,
    writable: true,
  });
  if (typeof window !== "undefined" && window !== globalThis) {
    Object.defineProperty(window, "localStorage", {
      value: jsdomStorage,
      configurable: true,
      writable: true,
    });
  }
}
const jsdomSessionStorage = (globalThis as any).jsdom?.window?.sessionStorage;
if (jsdomSessionStorage) {
  Object.defineProperty(globalThis, "sessionStorage", {
    value: jsdomSessionStorage,
    configurable: true,
    writable: true,
  });
  if (typeof window !== "undefined" && window !== globalThis) {
    Object.defineProperty(window, "sessionStorage", {
      value: jsdomSessionStorage,
      configurable: true,
      writable: true,
    });
  }
}

if (typeof window !== "undefined" && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = vi.fn();
}
