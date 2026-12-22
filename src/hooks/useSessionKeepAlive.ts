import { useEffect, useRef, useCallback } from "react";

// Global timestamp of last user interaction
let lastUserActivityTime = Date.now();
const ACTIVITY_THROTTLE_MS = 30000; // Throttled to at most once per 30 seconds
let lastEventDispatchTime = 0;

export const markUserActivity = () => {
  const now = Date.now();
  lastUserActivityTime = now;

  if (now - lastEventDispatchTime > ACTIVITY_THROTTLE_MS) {
    lastEventDispatchTime = now;
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("app_user_activity", { detail: { timestamp: now } }),
      );
    }
  }
};

// Global DOM event listener setup (attached once at module load)
if (typeof window !== "undefined") {
  const events = [
    "mousedown",
    "keydown",
    "touchstart",
    "pointerdown",
    "scroll",
  ];
  const handleActivity = () => {
    markUserActivity();
  };

  events.forEach((evt) => {
    window.addEventListener(evt, handleActivity, { passive: true });
  });
}

export interface UseSessionKeepAliveOptions {
  renewTokens?: () => Promise<any>;
  intervalMs?: number; // Check interval in milliseconds (default: 3 minutes = 180000ms)
}

export const useSessionKeepAlive = (options?: UseSessionKeepAliveOptions) => {
  const renewTokensRef = useRef(options?.renewTokens);
  renewTokensRef.current = options?.renewTokens;

  const intervalMs = options?.intervalMs ?? 180000; // Default check every 3 minutes
  const lastRenewTimeRef = useRef(Date.now());

  const triggerRenewalIfActive = useCallback(async () => {
    const now = Date.now();
    const timeSinceLastActivity = now - lastUserActivityTime;
    const timeSinceLastRenew = now - lastRenewTimeRef.current;

    // If user was active within the check interval AND we haven't renewed in intervalMs
    if (
      timeSinceLastActivity < intervalMs + 60000 &&
      timeSinceLastRenew >= intervalMs
    ) {
      if (renewTokensRef.current) {
        try {
          console.log(
            "[Session Keep-Alive] Active user activity detected. Proactively renewing OIDC tokens...",
          );
          lastRenewTimeRef.current = now;
          const res = await renewTokensRef.current();
          if (!res) {
            console.warn(
              "[Session Keep-Alive] renewTokens returned null/undefined (OIDC server may require refresh_token scope).",
            );
          }
        } catch (err) {
          console.warn(
            "[Session Keep-Alive] Background token renewal attempt encountered error:",
            err,
          );
        }
      }
    }
  }, [intervalMs]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Listen to activity events
    const handleUserActivityEvent = () => {
      // Check if we should trigger an immediate proactive renewal if approaching interval
      const now = Date.now();
      if (now - lastRenewTimeRef.current >= intervalMs) {
        triggerRenewalIfActive();
      }
    };

    window.addEventListener("app_user_activity", handleUserActivityEvent);

    // Periodic timer check
    const timer = setInterval(() => {
      triggerRenewalIfActive();
    }, intervalMs);

    return () => {
      window.removeEventListener("app_user_activity", handleUserActivityEvent);
      clearInterval(timer);
    };
  }, [intervalMs, triggerRenewalIfActive]);

  return {
    markUserActivity,
    getLastActivityTime: () => lastUserActivityTime,
  };
};
