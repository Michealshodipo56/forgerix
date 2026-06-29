"use client";

import React from "react";
import Link from "next/link";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/data-display/Card";
import { Input } from "@/components/forms/Input";
import { Button } from "@/components/foundation/Button";
import styles from "./page.module.css";

export default function LoginPage() {
  return (
    <>
      <Link href="/" className={styles.logo}>
        PromptForge
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>Welcome back</CardTitle>
          <CardDescription>
            Enter your credentials to access your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
            <Input
              label="Email address"
              type="email"
              placeholder="name@example.com"
              required
            />
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              required
            />
            <Link href="/forgot-password" className={styles.forgotPassword}>
              Forgot password?
            </Link>

            <Button
              type="submit"
              size="lg"
              style={{ marginTop: "var(--spacing-2)" }}
            >
              Sign in
            </Button>
          </form>

          <div className={styles.footer}>
            Don&apos;t have an account?{" "}
            <Link href="/register" className={styles.link}>
              Sign up
            </Link>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
