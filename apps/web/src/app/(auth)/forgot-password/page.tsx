"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";

import { Input } from "@/components/forms/Input";
import { Button } from "@/components/foundation/Button";
import { useAuth } from "@/lib/auth";

import styles from "../login/page.module.css";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { resetPassword, submitting, error, clearError } = useAuth();
  const [email, setEmail] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    try {
      // Ask Neon Auth to email a one-time verification code to this address.
      await resetPassword(email);
      // Code sent — continue to the reset page with the email prefilled so the
      // user only has to enter the code + a new password.
      router.push(`/reset-password?email=${encodeURIComponent(email)}`);
    } catch {
      // Error is surfaced via the AuthProvider `error` value.
    }
  };

  return (
    <>
      <Link href="/" className={styles.logo}>
        <img src="/landing/logo.webp" alt="" className={styles.logoMark} />
        PromptForge
      </Link>

      <div className={styles.body}>
        <span className={styles.eyebrow}>ACCOUNT RECOVERY / STEP 01</span>
        <h1 className={styles.heading}>Reset your password</h1>
        <p className={styles.subheading}>
          Enter your email address and we&apos;ll send you a verification code
          to reset your password.
        </p>

        <form className={styles.form} onSubmit={handleSubmit}>
          {error && <div role="alert" className={styles.error}>{error}</div>}

          <Input
            label="Email address"
            type="email"
            name="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />

          <div className={styles.submitRow}>
            <Button
              type="submit"
              className={styles.primaryBtn}
              disabled={submitting}
            >
              {submitting ? "Sending code..." : "Send reset code"}
            </Button>
          </div>
        </form>

        <div className={styles.footer}>
          Remember your password?{" "}
          <Link href="/login" className={styles.link}>
            Back to sign in
          </Link>
        </div>
      </div>
    </>
  );
}
