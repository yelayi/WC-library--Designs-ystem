import React, { useState, useEffect } from "react";
import { Check, X, AlertCircle } from "./Icons";

type ToastType = "success" | "error" | "info";
export type ToastPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right"
  | "top"
  | "bottom";

export interface ToastOptions {
  position?: ToastPosition;
  duration?: number;
}

interface Toast {
  id: string;
  type: ToastType;
  message: string;
  position: ToastPosition;
  duration: number;
}

let toasts: Toast[] = [];
let listeners: ((toasts: Toast[]) => void)[] = [];

const notifyListeners = () => {
  listeners.forEach((listener) => listener(toasts));
};

export const toast = {
  show: (message: string, type: ToastType, options?: ToastOptions) => {
    const id = Math.random().toString(36).substring(2, 9);
    const position = options?.position || "bottom";
    const duration = options?.duration || 3000;

    toasts = [...toasts, { id, type, message, position, duration }];
    notifyListeners();

    setTimeout(() => {
      toasts = toasts.filter((t) => t.id !== id);
      notifyListeners();
    }, duration);
  },
  success: (message: string, options?: ToastOptions) =>
    toast.show(message, "success", options),
  error: (message: string, options?: ToastOptions) =>
    toast.show(message, "error", options),
  info: (message: string, options?: ToastOptions) =>
    toast.show(message, "info", options),
  dismissAll: () => {
    toasts = [];
    notifyListeners();
  },
};

const positionClasses: Record<ToastPosition, string> = {
  "top-left": "fixed top-10 left-4 flex-col-reverse",
  "top-center": "fixed top-10 left-1/2 -translate-x-1/2 flex-col-reverse",
  top: "fixed top-10 left-1/2 -translate-x-1/2 flex-col-reverse",
  "top-right": "fixed top-10 right-4 flex-col-reverse",
  "bottom-left": "fixed bottom-10 left-4 flex-col",
  "bottom-center": "fixed bottom-10 left-1/2 -translate-x-1/2 flex-col",
  bottom: "fixed bottom-10 left-1/2 -translate-x-1/2 flex-col",
  "bottom-right": "fixed bottom-10 right-4 flex-col",
};

const getSlideAnimation = (position: ToastPosition) => {
  if (position.includes("top")) {
    return "slide-in-from-top-10";
  }
  return "slide-in-from-bottom-10";
};

export const Toaster: React.FC = () => {
  const [currentToasts, setCurrentToasts] = useState<Toast[]>(toasts);

  useEffect(() => {
    const listener = (newToasts: Toast[]) => {
      setCurrentToasts([...newToasts]);
    };
    listeners.push(listener);
    return () => {
      listeners = listeners.filter((l) => l !== listener);
    };
  }, []);

  if (currentToasts.length === 0) return null;

  const toastsByPosition = currentToasts.reduce(
    (acc, t) => {
      if (!acc[t.position]) acc[t.position] = [];
      acc[t.position].push(t);
      return acc;
    },
    {} as Record<string, Toast[]>,
  );

  return (
    <>
      {Object.entries(toastsByPosition).map(([pos, posToasts]) => {
        const position = pos as ToastPosition;
        return (
          <div
            key={position}
            className={`${positionClasses[position]} z-[9999] flex gap-2 pointer-events-none`}
          >
            {posToasts.map((t) => {
              console.log(
                "t.message.length>100",
                t.message.length,
                t.message.length > 100,
              );

              return (
                <div
                  key={t.id}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border animate-in fade-in ${getSlideAnimation(position)} duration-300 min-w-[280px] ${
                    t.message.length > 100 ? "w-[90vw] max-w-3xl" : "max-w-sm"
                  } pointer-events-auto ${
                    t.type === "success"
                      ? "bg-[#E8F5E9] border-[#A5D6A7] text-success dark:bg-[#1E3321] dark:border-[#2E4F33] dark:text-success"
                      : t.type === "error"
                        ? "bg-[#FDEDED] border-[#F4C7C7] text-danger dark:bg-[#3B2424] dark:border-[#5C3A3A] dark:text-danger"
                        : "bg-[#E5F6FD] border-[#B3E5FC] text-info dark:bg-[#182E3E] dark:border-[#264A63] dark:text-info"
                  }`}
                >
                  {t.type === "success" && <Check size={18} />}
                  {t.type === "error" && <AlertCircle size={18} />}
                  {t.type === "info" && <AlertCircle size={18} />}
                  <span className="text-sm font-medium">{t.message}</span>
                  <button
                    onClick={() => {
                      toasts = toasts.filter(
                        (toastItem) => toastItem.id !== t.id,
                      );
                      notifyListeners();
                    }}
                    className="ml-auto text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        );
      })}
    </>
  );
};

export const useToast = () => {
  return toast;
};
