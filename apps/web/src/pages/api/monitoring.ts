import * as Sentry from "@sentry/nextjs";
import type { NextApiRequest, NextApiResponse } from "next";

interface MonitoringData {
  type: string;
  data: Record<string, unknown>;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { type, data }: MonitoringData = req.body;

    if (!type || !data) {
      return res.status(400).json({ error: "Missing type or data" });
    }

    if (type === "error" && process.env.NEXT_PUBLIC_SENTRY_DSN) {
      Sentry.captureMessage(String(data.message ?? "Client error"), {
        level: data.severity === "critical" ? "fatal" : "error",
        extra: data,
      });
    }

    if (process.env.NODE_ENV !== "production") {
      console.log(`Monitoring [${type}]:`, {
        timestamp: new Date().toISOString(),
        type,
        data,
      });
    }

    switch (type) {
      case "error":
        if (data.severity === "critical") {
          console.error("CRITICAL ERROR:", data);
        }
        break;

      case "performance":
        if (
          typeof data.name === "string" &&
          data.name.includes("api_") &&
          typeof data.value === "number" &&
          data.value > 5000
        ) {
          console.warn("SLOW API CALL:", data);
        }
        break;

      case "health":
        if (data.status !== "healthy") {
          console.warn("SYSTEM HEALTH ISSUE:", data);
        }
        break;

      default:
        break;
    }

    res.status(200).json({ success: true });
  } catch (error) {
    console.error("Monitoring endpoint error:", error);
    if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
      Sentry.captureException(error);
    }
    res.status(500).json({ error: "Internal server error" });
  }
}
