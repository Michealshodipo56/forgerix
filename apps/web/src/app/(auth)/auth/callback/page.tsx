"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import styles from "../../login/page.module.css";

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

      const returnTo = searchParams.get("returnTo") || "/dashboard";

      try {
        const sessionRes = await authClient.getSession();
        if (!sessionRes?.data?.user || sessionRes.error) {
          throw new Error(sessionRes?.error?.message || "Not authenticated");
        }
        const target = new URL(returnTo, window.location.origin);
        router.replace(target.origin === window.location.origin ? `${target.pathname}${target.search}${target.hash}` : "/dashboard");
      } catch {
        setMessage("Sign-in failed. Redirecting...");
        router.replace("/login?error=OAuth%20sign-in%20failed");
      }
    };

    void finish();
  }, [router, searchParams]);

  return (
    <div className={styles.body} role="status" aria-live="polite">
      <span className={styles.eyebrow}>SECURE ACCOUNT ACCESS</span>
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
