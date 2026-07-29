"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import styles from "../../login/page.module.css";

import { setAuthToken } from "@/lib/api/client";
import { authClient } from "@/lib/auth";

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [message, setMessage] = useState("Signing you in...");

  useEffect(() => {
    const finish = async () => {
      const error = searchParams.get("error");
      if (error) {
        router.replace(`/login?error=${encodeURIComponent(error)}`);
        return;
      }

      const accessToken = searchParams.get("accessToken");
      const returnTo = searchParams.get("returnTo") || "/dashboard";

      if (!accessToken) {
        router.replace("/login?error=Missing%20access%20token");
        return;
      }

      try {
        setAuthToken(accessToken);
        const sessionRes = await authClient.getSession();
        if (!sessionRes || sessionRes.error) {
          throw new Error(sessionRes?.error?.message || "Not authenticated");
        }
        router.replace(returnTo.startsWith("/") ? returnTo : "/dashboard");
      } catch {
        setMessage("Sign-in failed. Redirecting...");
        router.replace("/login?error=OAuth%20sign-in%20failed");
      }
    };

    void finish();
  }, [router, searchParams]);

  return (
    <div className={styles.body}>
      <h1 className={styles.heading}>Almost there</h1>
      <p className={styles.subheading}>{message}</p>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<div className={styles.body}>Signing you in...</div>}>
      <AuthCallbackContent />
    </Suspense>
  );
}
