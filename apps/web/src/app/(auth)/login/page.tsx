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
import { useAuth } from "@/lib/auth";

import styles from "./page.module.css";

export default function LoginPage() {
  const { login, loading, error, clearError } = useAuth();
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
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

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
          <form className={styles.form} onSubmit={handleSubmit}>
            {error && (
              <div className={styles.error}>
                {error}
              </div>
            )}
            
            <Input
              label="Email address"
              type="email"
              name="email"
              placeholder="name@example.com"
              value={formData.email}
              onChange={handleChange}
              required
            />
            <Input
              label="Password"
              type="password"
              name="password"
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              required
            />
            <Link href="/forgot-password" className={styles.forgotPassword}>
              Forgot password?
            </Link>

            <Button
              type="submit"
              size="lg"
              disabled={loading}
              style={{ marginTop: "var(--spacing-2)" }}
            >
              {loading ? "Signing in..." : "Sign in"}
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
