"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { Suspense, useState } from "react";

import { Input } from "@/components/forms/Input";
import { Button } from "@/components/foundation/Button";
import { useAuth } from "@/lib/auth";

import { AuthPasswordInput } from "../AuthPasswordInput";
import styles from "../login/page.module.css";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { confirmPasswordReset, submitting, error, clearError } = useAuth();

  const [formData, setFormData] = useState({
    email: searchParams.get("email") ?? "",
    otp: "",
    password: "",
    confirmPassword: "",
  });
  const [localError, setLocalError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setLocalError(null);

    if (formData.password.length < 8) {
      setLocalError("Password must be at least 8 characters.");
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setLocalError("Passwords do not match.");
      return;
    }

    try {
      await confirmPasswordReset(
        formData.email,
        formData.otp.trim(),
        formData.password,
      );
      setDone(true);
    } catch {
      // Error is surfaced via the AuthProvider `error` value.
    }
  };

  if (done) {
    return (
      <>
        <Link href="/" className={styles.logo}>
          <img src="/landing/logo.webp" alt="" className={styles.logoMark} />
          PromptForge
        </Link>

        <div className={styles.body}>
          <h1 className={styles.heading}>Password updated</h1>
          <div role="status" className={styles.success}>
            Your password has been reset. You can now sign in with your new
            password.
          </div>
          <div className={styles.submitRow}>
            <Button
              type="button"
              className={styles.primaryBtn}
              onClick={() => router.push("/login")}
            >
              Continue to sign in
            </Button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Link href="/" className={styles.logo}>
        <img src="/landing/logo.webp" alt="" className={styles.logoMark} />
        PromptForge
      </Link>

      <div className={styles.body}>
        <span className={styles.eyebrow}>ACCOUNT RECOVERY / STEP 02</span>
        <h1 className={styles.heading}>Set a new password</h1>
        <p className={styles.subheading}>
          Enter the verification code we emailed you, then choose a new
          password.
        </p>

        <form className={styles.form} onSubmit={handleSubmit}>
          {(localError || error) && (
            <div role="alert" className={styles.error}>{localError || error}</div>
          )}

          <Input
            label="Email address"
            type="email"
            name="email"
            placeholder="Email"
            value={formData.email}
            onChange={handleChange}
            autoComplete="email"
            required
          />
          <Input
            label="Verification code"
            type="text"
            name="otp"
            placeholder="Verification code"
            value={formData.otp}
            onChange={handleChange}
            inputMode="numeric"
            autoComplete="one-time-code"
            required
          />
          <AuthPasswordInput
            label="New password"
            name="password"
            placeholder="New password"
            value={formData.password}
            onChange={handleChange}
            minLength={8}
            required
            helperText="Must be at least 8 characters."
          />
          <AuthPasswordInput
            label="Confirm password"
            name="confirmPassword"
            placeholder="Confirm password"
            value={formData.confirmPassword}
            onChange={handleChange}
            minLength={8}
            required
          />

          <div className={styles.submitRow}>
            <Button
              type="submit"
              className={styles.primaryBtn}
              disabled={submitting}
            >
              {submitting ? "Updating password..." : "Update password"}
            </Button>
          </div>
        </form>

        <div className={styles.footer}>
          Didn&apos;t get a code?{" "}
          <Link href="/forgot-password" className={styles.link}>
            Request a new one
          </Link>
        </div>
      </div>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className={styles.body}>Loading...</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
