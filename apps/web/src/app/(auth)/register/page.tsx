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
import styles from "../login/page.module.css";

export default function RegisterPage() {
  return (
    <>
      <Link href="/" className={styles.logo}>
        PromptForge
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>Create an account</CardTitle>
          <CardDescription>
            Get started with the AI project generator
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
            <Input
              label="Full name"
              type="text"
              placeholder="John Doe"
              required
            />
            <Input
              label="Email address"
              type="email"
              placeholder="name@example.com"
              required
            />
            <Input
              label="Password"
              type="password"
              placeholder="Create a strong password"
              required
              helperText="Must be at least 8 characters."
            />

            <Button
              type="submit"
              size="lg"
              style={{ marginTop: "var(--spacing-2)" }}
            >
              Create account
            </Button>
          </form>

          <div className={styles.footer}>
            Already have an account?{" "}
            <Link href="/login" className={styles.link}>
              Sign in
            </Link>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
