"use client";

import Link from "next/link";
import React from "react";

import { Button } from "@/components/foundation/Button";

import { AuthPasswordInput } from "../AuthPasswordInput";
import styles from "../login/page.module.css";

export default function ResetPasswordPage() {
  return (
    <>
      <Link href="/" className={styles.logo}>
        <img src="/landing/logo.png" alt="" className={styles.logoMark} />
        PromptForge
      </Link>

      <div className={styles.body}>
        <h1 className={styles.heading}>Set a new password</h1>
        <p className={styles.subheading}>
          Please enter your new password below.
        </p>

        <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
          <AuthPasswordInput
            label="New password"
            placeholder="New password"
            required
          />
          <AuthPasswordInput
            label="Confirm password"
            placeholder="Confirm password"
            required
          />

          <div className={styles.submitRow}>
            <Button type="submit" className={styles.primaryBtn}>
              Update password
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
