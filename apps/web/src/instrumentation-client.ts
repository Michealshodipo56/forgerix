import { captureRouterTransitionStart, init } from "@sentry/nextjs";

import { sentryInitOptions } from "./sentry.shared";

init(sentryInitOptions);

export const onRouterTransitionStart = captureRouterTransitionStart;
