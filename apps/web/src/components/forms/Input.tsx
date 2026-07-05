import React, { forwardRef, useId } from "react";

import { cn } from "@/lib/utils";
import { ariaUtils } from "@/lib/accessibility";

import styles from "./Input.module.css";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    const inputId = useId();
    const finalId = id || inputId;
    const errorId = error ? ariaUtils.generateId('error') : undefined;
    const helperTextId = helperText ? ariaUtils.generateId('helper') : undefined;
    
    const describedBy = [
      error ? errorId : undefined,
      helperText && !error ? helperTextId : undefined
    ].filter(Boolean).join(' ') || undefined;

    return (
      <div className={styles.container}>
        {label && (
          <label className={styles.label} htmlFor={finalId}>
            {label}
            {props.required && (
              <span className={styles.required} aria-label="required">
                *
              </span>
            )}
          </label>
        )}
        <input
          ref={ref}
          id={finalId}
          className={cn(
            styles.input,
            error && styles["input-error"],
            className,
          )}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          {...props}
        />
        {error && (
          <p id={errorId} className={styles["error-text"]} role="alert" aria-live="polite">
            {error}
          </p>
        )}
        {!error && helperText && (
          <p id={helperTextId} className={styles["helper-text"]}>
            {helperText}
          </p>
        )}
      </div>
    );
  },
);
Input.displayName = "Input";
