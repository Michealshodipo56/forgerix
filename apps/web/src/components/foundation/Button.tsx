import React from "react";

import { prefersReducedMotion } from "@/lib/accessibility";
import { cn } from "@/lib/utils";

import styles from "./Button.module.css";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "destructive";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  loadingText?: string;
}
export function Button({
  className,
  variant = "primary",
  size = "md",
  isLoading,
  loadingText = "Loading...",
  children,
  disabled,
  ...props
}: ButtonProps) {
  const reducedMotion = prefersReducedMotion();
  
  return (
    <button
      className={cn(
        styles.button,
        styles[`button-${variant}`],
        styles[`button-${size}`],
        reducedMotion && styles["reduced-motion"],
        className,
      )}
      disabled={disabled || isLoading}
      aria-disabled={disabled || isLoading}
      aria-busy={isLoading}
      {...props}
    >
      {isLoading ? (
        <span className={styles.loader} aria-live="polite">
          <span className="sr-only">{loadingText}</span>
          <span aria-hidden="true">Loading...</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
}
