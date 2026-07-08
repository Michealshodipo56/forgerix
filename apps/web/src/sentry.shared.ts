export const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

export const sentryInitOptions = {
  dsn: SENTRY_DSN,
  enabled: Boolean(SENTRY_DSN),
  environment: process.env.NODE_ENV ?? "development",
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,
};
