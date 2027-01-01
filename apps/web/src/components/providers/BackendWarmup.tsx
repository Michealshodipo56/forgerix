"use client";

import { useEffect } from "react";

import { getApiOrigin } from "@/lib/api/base-url";
import { warmRenderOrigin } from "@/lib/api/render-warmup";

/**
 * Start a configured primary Render backend after real client hydration.
 * A Render fallback is warmed separately, only on the API failover path.
 */
export function BackendWarmup(): null {
  useEffect(() => {
    const warm = () => {
      warmRenderOrigin(getApiOrigin());
    };
    document.addEventListener("visibilitychange", warm);
    document.addEventListener("prerenderingchange", warm);
    warm();
    return () => {
      document.removeEventListener("visibilitychange", warm);
      document.removeEventListener("prerenderingchange", warm);
    };
  }, []);

  return null;
}
