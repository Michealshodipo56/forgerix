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

import styles from "../login/page.module.css";

export default function RegisterPage() {
  const { register, loading, error, clearError } = useAuth();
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
          <CardTitle>Create an account</CardTitle>
          <CardDescription>
            Get started with the AI project generator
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
              label="Full name"
              type="text"
              name="name"
              placeholder="John Doe"
              value={formData.name}
              onChange={handleChange}
              required
            />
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
              placeholder="Create a strong password"
              value={formData.password}
              onChange={handleChange}
              minLength={8}
              required
              helperText="Must be at least 8 characters."
            />

            <Button
              type="submit"
              size="lg"
              disabled={loading}
              style={{ marginTop: "var(--spacing-2)" }}
            >
              {loading ? "Creating account..." : "Create account"}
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
