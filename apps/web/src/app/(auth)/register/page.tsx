"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";

import { Input } from "@/components/forms/Input";
import { Button } from "@/components/foundation/Button";
import { useAuth } from "@/lib/auth";

import { AuthPasswordInput } from "../AuthPasswordInput";
import { AuthSocialButtons } from "../AuthSocialButtons";
import styles from "../login/page.module.css";

export default function RegisterPage() {
  const router = useRouter();
  const { register, submitting, error, clearError, user, loading } = useAuth();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    if (formData.password.length < 8) {
      return; // Let browser validation handle this
    }

    try {
      await register(formData.email, formData.password, formData.name);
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

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);

  if (loading || user) {
    return <div className={styles.body}>Checking your session...</div>;
  }

  return (
    <>
      <Link href="/" className={styles.logo}>
        <Image
          src="/landing/logo.webp"
          alt=""
          width={32}
          height={32}
          className={styles.logoMark}
        />
        PROMPTFORGE®
      </Link>

      <div className={styles.body}>
        <span className={styles.eyebrow}>YOUR FIRST BLUEPRINT / 01</span>
        <h1 className={`${styles.heading} ${styles.singleLineHeading}`}>
          Let&apos;s get <em>building.</em>
        </h1>
        <p className={styles.subheading}>
          Create your workspace and turn your next idea into a plan.
        </p>
        <nav className={styles.modeNav} aria-label="Account access">
          <Link href="/login">Sign in ↗</Link>
          <span aria-current="page">Create account</span>
        </nav>

        <form className={styles.form} onSubmit={handleSubmit}>
          {error && <div role="alert" className={styles.error}>{error}</div>}

          <Input
            label="Full name"
            type="text"
            name="name"
            placeholder="Your full name"
            autoComplete="name"
            value={formData.name}
            onChange={handleChange}
            required
          />
          <Input
            label="Email address"
            type="email"
            name="email"
            placeholder="you@example.com"
            autoComplete="email"
            value={formData.email}
            onChange={handleChange}
            required
          />
          <AuthPasswordInput
            label="Password"
            name="password"
            placeholder="Create a password"
            value={formData.password}
            onChange={handleChange}
            minLength={8}
            required
            helperText="Must be at least 8 characters."
          />

          <div className={styles.submitRow}>
            <Button
              type="submit"
              className={styles.primaryBtn}
              disabled={submitting}
            >
              {submitting ? "Creating account..." : "Create account"}
            </Button>
          </div>
        </form>

        <AuthSocialButtons />

        <div className={styles.footer}>
          Already have an account?{" "}
          <Link href="/login" className={styles.link}>
            Sign in
          </Link>
        </div>
      </div>
    </>
  );
}
