"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { Suspense, useEffect, useState } from "react";

import { Input } from "@/components/forms/Input";
import { Button } from "@/components/foundation/Button";
import { useAuth } from "@/lib/auth";

import { AuthPasswordInput } from "../AuthPasswordInput";
import { AuthSocialButtons } from "../AuthSocialButtons";

import styles from "./page.module.css";

function LoginForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { login, submitting, error, clearError, user, loading } = useAuth();
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  useEffect(() => {
    const errorParam = searchParams.get("error");
    if (errorParam) {
      setOauthError(errorParam);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setOauthError(null);

    try {
      await login(formData.email, formData.password);
    } catch {
      // Error is handled by the AuthProvider
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  if (loading || user) {
    return <div className={styles.body}>Checking your session...</div>;
  }

  return (
    <>
      <Link href="/" className={styles.logo}>
        <img src="landing/logo.webp" alt="" className={styles.logoMark} />
        PromptForge
      </Link>

      <div className={styles.body}>
        <h1 className={styles.heading}>Hello again!</h1>
        <p className={styles.subheading}>
          Sign in to pick up your blueprints where you left off.
        </p>

        <form className={styles.form} onSubmit={handleSubmit}>
          {(error || oauthError) && (
            <div className={styles.error}>{error || oauthError}</div>
          )}

          <Input
            label="Email address"
            type="email"
            name="email"
            placeholder="Email"
            value={formData.email}
            onChange={handleChange}
            required
          />
          <AuthPasswordInput
            label="Password"
            name="password"
            placeholder="Password"
            value={formData.password}
            onChange={handleChange}
            required
          />

          <div className={styles.forgotRow}>
            <Link href="/forgot-password" className={styles.forgotPassword}>
              Forgot password?
            </Link>
          </div>

          <div className={styles.submitRow}>
            <Button type="submit" className={styles.primaryBtn} disabled={submitting}>
              {submitting ? "Signing in..." : "Sign in"}
            </Button>
          </div>
        </form>

        <AuthSocialButtons />

        <div className={styles.footer}>
          Don&apos;t have an account?{" "}
          <Link href="/register" className={styles.link}>
            Sign up
          </Link>
        </div>
      </div>
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className={styles.body}>Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
