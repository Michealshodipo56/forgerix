"use client";

import { AlertCircle } from "lucide-react";
import { useEffect } from "react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard error:", error);
  }, [error]);

  return (
    <div
      style={{
        minHeight: "400px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem",
      }}
    >
      <div
        style={{
          maxWidth: "28rem",
          textAlign: "center",
          background: "rgba(255, 255, 255, 0.75)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          border: "1px solid rgba(255, 255, 255, 0.85)",
          borderRadius: "24px",
          padding: "32px",
          boxShadow: "0 14px 40px rgba(91, 66, 243, 0.08)",
        }}
      >
        <AlertCircle
          size={48}
          color="#dc2626"
          style={{ margin: "0 auto 16px" }}
        />
        <h2
          style={{
            fontSize: "20px",
            fontWeight: "700",
            color: "#0a0a0a",
            marginBottom: "12px",
            fontFamily: "var(--landing-unbounded, var(--auth-unbounded, sans-serif))",
          }}
        >
          Something went wrong
        </h2>
        <p
          style={{
            fontSize: "14px",
            color: "#64748b",
            marginBottom: "24px",
            lineHeight: "1.5",
          }}
        >
          An unexpected error occurred while loading this page. Please try again.
        </p>
        <button
          type="button"
          onClick={reset}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "12px 24px",
            borderRadius: "9999px",
            background: "#5b42f3",
            color: "#ffffff",
            fontSize: "14px",
            fontWeight: "700",
            border: "none",
            cursor: "pointer",
            boxShadow: "0 10px 28px rgba(91, 66, 243, 0.35)",
            transition: "all 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.background = "#4a33e0";
            e.currentTarget.style.transform = "translateY(-2px)";
            e.currentTarget.style.boxShadow = "0 14px 34px rgba(91, 66, 243, 0.45)";
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.background = "#5b42f3";
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.boxShadow = "0 10px 28px rgba(91, 66, 243, 0.35)";
          }}
        >
          Try again
        </button>
      </div>
    </div>
  );
}
