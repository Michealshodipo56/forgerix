/**
 * Monitoring and error tracking utilities
 * Integrates with various monitoring services
 */

// Environment configuration
const MONITORING_CONFIG = {
  sentry: {
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment: process.env.NODE_ENV,
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
  },
  logLevel: process.env.NODE_ENV === 'production' ? 'error' : 'debug',
};

// Error severity levels
export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

// Custom error types
export class AppError extends Error {
  public readonly severity: ErrorSeverity;
  public readonly context?: Record<string, any>;
  public readonly userId?: string;

  constructor(
    message: string,
    severity: ErrorSeverity = ErrorSeverity.MEDIUM,
    context?: Record<string, any>,
    userId?: string
  ) {
    super(message);
    this.name = 'AppError';
    this.severity = severity;
    this.context = context;
    this.userId = userId;
  }
}

// Initialize monitoring (called in app startup)
export const initMonitoring = () => {
  if (MONITORING_CONFIG.sentry.dsn) {
    // Sentry initialization would go here
    console.log('🔍 Monitoring initialized');
  }
};

// Error tracking
export const trackError = (
  error: Error | string,
  context?: Record<string, any>,
  severity: ErrorSeverity = ErrorSeverity.MEDIUM
) => {
  const errorObj = typeof error === 'string' ? new Error(error) : error;
  
  // Enhanced error context
  const enhancedContext = {
    ...context,
    timestamp: new Date().toISOString(),
    userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : 'server',
    url: typeof window !== 'undefined' ? window.location.href : 'server',
    severity,
  };

  // Console logging
  if (MONITORING_CONFIG.logLevel === 'debug' || severity === ErrorSeverity.CRITICAL) {
    console.error('Error tracked:', errorObj.message, enhancedContext);
  }

  // Send to external monitoring service
  if (process.env.NODE_ENV === 'production') {
    // Sentry or other service integration would go here
    // For now, we'll use a simple endpoint
    sendToMonitoring('error', {
      message: errorObj.message,
      stack: errorObj.stack,
      ...enhancedContext,
    });
  }
};

// Performance monitoring
export const trackPerformance = (name: string, value: number, unit: string = 'ms') => {
  const metric = {
    name,
    value,
    unit,
    timestamp: Date.now(),
    url: typeof window !== 'undefined' ? window.location.pathname : 'server',
  };

  // Console logging for development
  if (process.env.NODE_ENV === 'development') {
    console.log('Performance metric:', metric);
  }

  // Send to monitoring service
  if (process.env.NODE_ENV === 'production') {
    sendToMonitoring('performance', metric);
  }
};

// User activity tracking
export const trackUserActivity = (activity: string, metadata?: Record<string, any>) => {
  const event = {
    activity,
    metadata,
    timestamp: new Date().toISOString(),
    sessionId: getSessionId(),
  };

  // Send to monitoring service
  sendToMonitoring('activity', event);
};

// System health monitoring
export const trackSystemHealth = (component: string, status: 'healthy' | 'degraded' | 'down', details?: any) => {
  const healthEvent = {
    component,
    status,
    details,
    timestamp: new Date().toISOString(),
  };

  if (status !== 'healthy') {
    trackError(`System component ${component} is ${status}`, details, ErrorSeverity.HIGH);
  }

  sendToMonitoring('health', healthEvent);
};

// API monitoring
export const monitorApiCall = async <T>(
  endpoint: string,
  apiCall: () => Promise<T>,
  metadata?: Record<string, any>
): Promise<T> => {
  const startTime = performance.now();
  const callId = generateCallId();

  try {
    const result = await apiCall();
    const duration = performance.now() - startTime;

    trackPerformance(`api_${endpoint}`, Math.round(duration));
    
    // Track successful API call
    sendToMonitoring('api_success', {
      endpoint,
      duration: Math.round(duration),
      callId,
      metadata,
    });

    return result;
  } catch (error) {
    const duration = performance.now() - startTime;
    
    trackError(error as Error, {
      endpoint,
      duration: Math.round(duration),
      callId,
      metadata,
    }, ErrorSeverity.MEDIUM);

    throw error;
  }
};

// Real User Monitoring (RUM)
export const initRUM = () => {
  if (typeof window === 'undefined') return;

  // Track page load performance
  window.addEventListener('load', () => {
    const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    
    trackPerformance('page_load_time', Math.round(perfData.loadEventEnd - perfData.fetchStart));
    trackPerformance('dom_content_loaded', Math.round(perfData.domContentLoadedEventEnd - perfData.fetchStart));
    trackPerformance('first_byte', Math.round(perfData.responseStart - perfData.fetchStart));
  });

  // Track unhandled errors
  window.addEventListener('error', (event) => {
    trackError(event.error || new Error(event.message), {
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
    }, ErrorSeverity.HIGH);
  });

  // Track unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    trackError(new Error(`Unhandled promise rejection: ${event.reason}`), {
      reason: event.reason,
    }, ErrorSeverity.HIGH);
  });

  // Track resource loading errors
  window.addEventListener('error', (event) => {
    const target = event.target as HTMLElement;
    if (target && target.tagName) {
      trackError(new Error(`Resource loading failed: ${target.tagName}`), {
        tagName: target.tagName,
        src: (target as any).src || (target as any).href,
      }, ErrorSeverity.LOW);
    }
  }, true);
};

// Utility functions
const sendToMonitoring = (type: string, data: any) => {
  // In a real implementation, this would send to your monitoring service
  // For now, we'll use console or a simple API endpoint
  if (process.env.NODE_ENV === 'development') {
    console.log(`Monitoring [${type}]:`, data);
    return;
  }

  // Send to monitoring API endpoint
  fetch('/api/monitoring', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, data }),
  }).catch((error) => {
    console.error('Failed to send monitoring data:', error);
  });
};

const getSessionId = (): string => {
  if (typeof window === 'undefined') return 'server';
  
  let sessionId = sessionStorage.getItem('monitoring_session_id');
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('monitoring_session_id', sessionId);
  }
  return sessionId;
};

const generateCallId = (): string => {
  return `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Health check utilities
export const healthCheck = {
  database: async (): Promise<boolean> => {
    try {
      const response = await fetch('/api/health/database');
      return response.ok;
    } catch {
      return false;
    }
  },

  redis: async (): Promise<boolean> => {
    try {
      const response = await fetch('/api/health/redis');
      return response.ok;
    } catch {
      return false;
    }
  },

  ai: async (): Promise<boolean> => {
    try {
      const response = await fetch('/api/health/ai');
      return response.ok;
    } catch {
      return false;
    }
  },
};

// Export configuration for external monitoring services
export const getMonitoringConfig = () => MONITORING_CONFIG;