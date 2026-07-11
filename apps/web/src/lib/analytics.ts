/**
 * Analytics and tracking utilities
 */

import * as Sentry from "@sentry/nextjs";

import { SENTRY_DSN } from "@/sentry.shared";
declare global {
  interface Window {
    gtag: (command: string, ...args: any[]) => void;
    dataLayer: any[];
  }
}

export const GA_TRACKING_ID = process.env.NEXT_PUBLIC_GA_ID;

// Initialize Google Analytics
export const initGA = () => {
  if (!GA_TRACKING_ID) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer.push(args);
  };

  window.gtag('js', new Date());
  window.gtag('config', GA_TRACKING_ID, {
    page_title: document.title,
    page_location: window.location.href,
  });
};

// Track page views
export const trackPageView = (url: string, title?: string) => {
  if (!GA_TRACKING_ID) return;

  window.gtag('config', GA_TRACKING_ID, {
    page_location: url,
    page_title: title,
  });
};

// Track events
export const trackEvent = (action: string, category: string, label?: string, value?: number) => {
  if (!GA_TRACKING_ID) return;

  window.gtag('event', action, {
    event_category: category,
    event_label: label,
    value: value,
  });
};

// Track user actions
export const trackUserAction = (action: string, details?: Record<string, any>) => {
  trackEvent(action, 'user_action', undefined, undefined);
  
  // Also track custom events
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('user_action', {
      detail: { action, ...details }
    }));
  }
};

// Predefined event trackers
export const analytics = {
  // Authentication events
  login: (method: string) => trackEvent('login', 'auth', method),
  register: (method: string) => trackEvent('register', 'auth', method),
  logout: () => trackEvent('logout', 'auth'),

  // Project events
  projectCreated: (projectId: string) => trackEvent('project_created', 'project', projectId),
  projectGenerated: (projectId: string, agentCount: number) => {
    trackEvent('project_generated', 'project', projectId, agentCount);
  },
  projectExported: (projectId: string, format: string) => {
    trackEvent('project_exported', 'project', `${projectId}_${format}`);
  },
  projectShared: (projectId: string, access: string) => {
    trackEvent('project_shared', 'project', `${projectId}_${access}`);
  },

  // Billing events
  subscriptionCreated: (planId: string) => trackEvent('subscription_created', 'billing', planId),
  subscriptionCanceled: (planId: string) => trackEvent('subscription_canceled', 'billing', planId),
  paymentFailed: (planId: string) => trackEvent('payment_failed', 'billing', planId),

  // Feature usage
  featureUsed: (feature: string, context?: string) => {
    trackEvent('feature_used', 'engagement', `${feature}_${context || 'general'}`);
  },

  // Performance tracking
  performanceMetric: (name: string, value: number) => {
    trackEvent('performance_metric', 'performance', name, value);
  },

  // Error tracking
  error: (error: string, context?: string) => {
    trackEvent('error', 'error', `${error}_${context || 'unknown'}`);
  },
};

// Performance monitoring
export const measurePerformance = (name: string, fn: (...args: unknown[]) => Promise<unknown>) => {
  return async (...args: unknown[]) => {
    const start = performance.now();
    try {
      const result = await fn(...args);
      const duration = performance.now() - start;
      analytics.performanceMetric(name, Math.round(duration));
      return result;
    } catch (error) {
      const duration = performance.now() - start;
      analytics.performanceMetric(`${name}_error`, Math.round(duration));
      analytics.error(name, 'performance');
      throw error;
    }
  };
};

// Web Vitals tracking
export const trackWebVitals = () => {
  if (typeof window === 'undefined') return;

  // Track Core Web Vitals
  import('web-vitals').then(({ getCLS, getFID, getFCP, getLCP, getTTFB }) => {
    getCLS((metric) => analytics.performanceMetric('CLS', metric.value));
    getFID((metric) => analytics.performanceMetric('FID', metric.value));
    getFCP((metric) => analytics.performanceMetric('FCP', metric.value));
    getLCP((metric) => analytics.performanceMetric('LCP', metric.value));
    getTTFB((metric) => analytics.performanceMetric('TTFB', metric.value));
  });
};

// Error boundary integration
export const trackErrorBoundary = (error: Error, errorInfo: { componentStack?: string | null }) => {
  analytics.error("react_error_boundary", error.message);

  if (SENTRY_DSN) {
    Sentry.captureException(error, {
      contexts: {
        react: {
          componentStack: errorInfo.componentStack ?? undefined,
        },
      },
    });
  }
};