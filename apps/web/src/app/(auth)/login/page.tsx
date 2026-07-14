"use client";

import Link from "next/link";
import React, { useState } from "react";

import { Input } from "@/components/forms/Input";
import { Button } from "@/components/foundation/Button";
import { useAuth } from "@/lib/auth";

import { AuthPasswordInput } from "../AuthPasswordInput";
import { AuthSocialButtons } from "../AuthSocialButtons";

import styles from "./page.module.css";

export default function LoginPage() {
  const { login, submitting, error, clearError } = useAuth();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    try {
      await login(formData.email, formData.password);
    } catch (err) {
      // Error is handled by the AuthProvider
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  return (
    <>
      <Link href="/" className={styles.logo}>
        <img src="/landing/logo.png" alt="" className={styles.logoMark} />
        PromptForge
      </Link>

      <div className={styles.body}>
        <h1 className={styles.heading}>Hello again!</h1>
        <p className={styles.subheading}>
          Sign in to pick up your blueprints where you left off.
        </p>

        <form className={styles.form} onSubmit={handleSubmit}>
          {error && <div className={styles.error}>{error}</div>}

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
