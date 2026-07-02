"use client";

import Link from "next/link";
import React from "react";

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

export default function ResetPasswordPage() {
  return (
    <>
      <Link href="/" className={styles.logo}>
        PromptForge
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>Set new password</CardTitle>
          <CardDescription>
            Please enter your new password below
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
            <Input
              label="New Password"
              type="password"
              placeholder="Enter new password"
              required
            />
            <Input
              label="Confirm Password"
              type="password"
              placeholder="Confirm new password"
              required
            />

            <Button
              type="submit"
              size="lg"
              style={{ marginTop: "var(--spacing-2)" }}
            >
              Update password
            </Button>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
