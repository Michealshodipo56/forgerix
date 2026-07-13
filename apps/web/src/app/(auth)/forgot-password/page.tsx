"use client";

import Link from "next/link";
import React, { useState } from "react";

import { Input } from "@/components/forms/Input";
import { Button } from "@/components/foundation/Button";

import styles from "../login/page.module.css";

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <>
      <Link href="/" className={styles.logo}>
        <img src="/landing/logo.png" alt="" className={styles.logoMark} />
        PromptForge
      </Link>

      <div className={styles.body}>
        <h1 className={styles.heading}>Reset your password</h1>
        <p className={styles.subheading}>
          {submitted
            ? "Check your email for a reset link."
            : "Enter your email address and we'll send you a link to reset your password."}
        </p>

        {!submitted ? (
          <form
            className={styles.form}
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
          >
            <Input
              label="Email address"
              type="email"
              placeholder="Email"
              required
            />

            <div className={styles.submitRow}>
              <Button type="submit" className={styles.primaryBtn}>
                Send reset link
              </Button>
            </div>
          </form>
        ) : (
          <div className={styles.submitRow}>
            <Button
              type="button"
              variant="outline"
              onClick={() => setSubmitted(false)}
            >
              Try another email
            </Button>
          </div>
        )}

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
