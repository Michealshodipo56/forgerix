"use client";

import Link from "next/link";
import React, { useState } from "react";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/data-display/Card";
import { Input } from "@/components/forms/Input";
import { Button } from "@/components/foundation/Button";

import styles from "../login/page.module.css";

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <>
      <Link href="/" className={styles.logo}>
        PromptForge
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>Reset your password</CardTitle>
          <CardDescription>
            {submitted
              ? "Check your email for a reset link."
              : "Enter your email address and we'll send you a link to reset your password."}
          </CardDescription>
        </CardHeader>
        <CardContent>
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
                placeholder="name@example.com"
                required
              />

              <Button
                type="submit"
                size="lg"
                style={{ marginTop: "var(--spacing-2)" }}
              >
                Send reset link
              </Button>
            </form>
          ) : (
            <Button
              variant="outline"
              size="lg"
              className="w-full mt-4"
              onClick={() => setSubmitted(false)}
            >
              Try another email
            </Button>
          )}

          <div className={styles.footer}>
            Remember your password?{" "}
            <Link href="/login" className={styles.link}>
              Back to sign in
            </Link>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
