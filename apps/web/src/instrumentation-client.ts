import * as Sentry from "@sentry/nextjs";

import { sentryInitOptions } from "./sentry.shared";

Sentry.init({
  ...sentryInitOptions,
  integrations: [Sentry.replayIntegration({ maskAllText: true, maskAllInputs: true })],
  replaysSessionSampleRate: 0.05,
  replaysOnErrorSampleRate: 1.0,
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
