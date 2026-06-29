import React, { forwardRef } from "react";

import { cn } from "@/lib/utils";

import styles from "./Input.module.css";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, ...props }, ref) => {
    return (
      <div className={styles.container}>
        {label && <label className={styles.label}>{label}</label>}
        <input
          ref={ref}
          className={cn(
            styles.input,
            error && styles["input-error"],
            className,
          )}
          {...props}
        />
        {error && <p className={styles["error-text"]}>{error}</p>}
        {!error && helperText && (
          <p className={styles["helper-text"]}>{helperText}</p>
        )}
      </div>
    );
  },
);
Input.displayName = "Input";
