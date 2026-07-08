import * as Sentry from "@sentry/nextjs";

import { sentryInitOptions } from "./sentry.shared";

Sentry.init(sentryInitOptions);
