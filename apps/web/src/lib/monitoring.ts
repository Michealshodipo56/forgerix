/**
 * Monitoring and error tracking utilities
 */

import * as Sentry from "@sentry/nextjs";

import { SENTRY_DSN } from "@/sentry.shared";

const MONITORING_CONFIG = {
  sentry: {
    dsn: SENTRY_DSN,
    environment: process.env.NODE_ENV,
    tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,
  },
  logLevel: process.env.NODE_ENV === "production" ? "error" : "debug",
};

export enum ErrorSeverity {
  LOW = "low",
  MEDIUM = "medium",
  HIGH = "high",
  CRITICAL = "critical",
}

export class AppError extends Error {
  public readonly severity: ErrorSeverity;
  public readonly context?: Record<string, unknown>;
  public readonly userId?: string;

  constructor(
    message: string,
    severity: ErrorSeverity = ErrorSeverity.MEDIUM,
    context?: Record<string, unknown>,
    userId?: string,
  ) {
    super(message);
    this.name = "AppError";
    this.severity = severity;
    this.context = context;
    this.userId = userId;
  }
}

export const initMonitoring = () => {
  if (typeof window === "undefined") return;
  initRUM();
};

export const trackError = (
  error: Error | string,
  context?: Record<string, unknown>,
  severity: ErrorSeverity = ErrorSeverity.MEDIUM,
) => {
  const errorObj = typeof error === "string" ? new Error(error) : error;

  const enhancedContext = {
    ...context,
    timestamp: new Date().toISOString(),
    userAgent:
      typeof window !== "undefined" ? window.navigator.userAgent : "server",
    url: typeof window !== "undefined" ? window.location.href : "server",
    severity,
  };

  if (
    MONITORING_CONFIG.logLevel === "debug" ||
    severity === ErrorSeverity.CRITICAL
  ) {
    console.error("Error tracked:", errorObj.message, enhancedContext);
  }

  if (MONITORING_CONFIG.sentry.dsn) {
    Sentry.captureException(errorObj, {
      extra: enhancedContext,
      level:
        severity === ErrorSeverity.CRITICAL
          ? "fatal"
          : severity === ErrorSeverity.LOW
            ? "warning"
            : "error",
    });
  }

  if (process.env.NODE_ENV === "production") {
    sendToMonitoring("error", {
      message: errorObj.message,
      stack: errorObj.stack,
      ...enhancedContext,
    });
  }
};

export const trackPerformance = (
  name: string,
  value: number,
  unit: string = "ms",
) => {
  const metric = {
    name,
    value,
    unit,
    timestamp: Date.now(),
    url: typeof window !== "undefined" ? window.location.pathname : "server",
  };

  if (process.env.NODE_ENV === "development") {
    console.log("Performance metric:", metric);
  }

  if (process.env.NODE_ENV === "production") {
    sendToMonitoring("performance", metric);
  }
};

export const trackUserActivity = (
  activity: string,
  metadata?: Record<string, unknown>,
) => {
  sendToMonitoring("activity", {
    activity,
    metadata,
    timestamp: new Date().toISOString(),
    sessionId: getSessionId(),
  });
};

export const trackSystemHealth = (
  component: string,
  status: "healthy" | "degraded" | "down",
  details?: unknown,
) => {
  const healthEvent = {
    component,
    status,
    details,
    timestamp: new Date().toISOString(),
  };

  if (status !== "healthy") {
    trackError(
      `System component ${component} is ${status}`,
      details as Record<string, unknown>,
      ErrorSeverity.HIGH,
    );
  }

  sendToMonitoring("health", healthEvent);
};

export const monitorApiCall = async <T>(
  endpoint: string,
  apiCall: () => Promise<T>,
  metadata?: Record<string, unknown>,
): Promise<T> => {
  const startTime = performance.now();
  const callId = generateCallId();

  try {
    const result = await apiCall();
    const duration = performance.now() - startTime;

    trackPerformance(`api_${endpoint}`, Math.round(duration));

    sendToMonitoring("api_success", {
      endpoint,
      duration: Math.round(duration),
      callId,
      metadata,
    });

    return result;
  } catch (error) {
    const duration = performance.now() - startTime;

    trackError(
      error as Error,
      {
        endpoint,
        duration: Math.round(duration),
        callId,
        metadata,
      },
      ErrorSeverity.MEDIUM,
    );

    throw error;
  }
};

export const initRUM = () => {
  if (typeof window === "undefined") return;

  window.addEventListener("load", () => {
    const perfData = performance.getEntriesByType(
      "navigation",
    )[0] as PerformanceNavigationTiming;

    if (!perfData) return;

    trackPerformance(
      "page_load_time",
      Math.round(perfData.loadEventEnd - perfData.fetchStart),
    );
    trackPerformance(
      "dom_content_loaded",
      Math.round(perfData.domContentLoadedEventEnd - perfData.fetchStart),
    );
    trackPerformance(
      "first_byte",
      Math.round(perfData.responseStart - perfData.fetchStart),
    );
  });

  window.addEventListener("error", (event) => {
    trackError(
      event.error || new Error(event.message),
      {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      },
      ErrorSeverity.HIGH,
    );
  });

  window.addEventListener("unhandledrejection", (event) => {
    trackError(
      new Error(`Unhandled promise rejection: ${event.reason}`),
      {
        reason: event.reason,
      },
      ErrorSeverity.HIGH,
    );
  });

  window.addEventListener(
    "error",
    (event) => {
      const target = event.target as HTMLElement;
      if (target?.tagName) {
        trackError(new Error(`Resource loading failed: ${target.tagName}`), {
          tagName: target.tagName,
          src: (target as HTMLImageElement).src || (target as HTMLLinkElement).href,
        }, ErrorSeverity.LOW);
      }
    },
    true,
  );
};

const sendToMonitoring = (type: string, data: Record<string, unknown>) => {
  if (process.env.NODE_ENV === "development") {
    console.log(`Monitoring [${type}]:`, data);
    return;
  }

  fetch("/api/monitoring", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, data }),
  }).catch((error) => {
    console.error("Failed to send monitoring data:", error);
  });
};

const getSessionId = (): string => {
  if (typeof window === "undefined") return "server";

  let sessionId = sessionStorage.getItem("monitoring_session_id");
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
    sessionStorage.setItem("monitoring_session_id", sessionId);
  }
  return sessionId;
};

const generateCallId = (): string => {
  return `call_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
};

export const healthCheck = {
  database: async (): Promise<boolean> => {
    try {
      const response = await fetch("/api/health/database");
      return response.ok;
    } catch {
      return false;
    }
  },

  redis: async (): Promise<boolean> => {
    try {
      const response = await fetch("/api/health/redis");
      return response.ok;
    } catch {
      return false;
    }
  },

  ai: async (): Promise<boolean> => {
    try {
      const response = await fetch("/api/health/ai");
      return response.ok;
    } catch {
      return false;
    }
  },
};

export const getMonitoringConfig = () => MONITORING_CONFIG;

export const setMonitoringUser = (
  user: { id: string; email?: string } | null,
) => {
  if (!MONITORING_CONFIG.sentry.dsn) return;

  if (user) {
    Sentry.setUser({ id: user.id, email: user.email });
  } else {
    Sentry.setUser(null);
  }
};
