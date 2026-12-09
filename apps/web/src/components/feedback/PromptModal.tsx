"use client";

import React, { useState } from "react";

import { Input } from "@/components/forms/Input";
import { Button } from "@/components/foundation/Button";

import { Modal } from "./Modal";
import styles from "./PromptModal.module.css";

interface PromptModalProps {
  isOpen: boolean;
  title: string;
  description?: string;
  label: string;
  placeholder?: string;
  type?: string;
  required?: boolean;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: "danger" | "default";
  /** Return an error message to block submission, or null/undefined if valid. */
  validate?: (value: string) => string | null | undefined;
  onConfirm: (value: string) => void | Promise<void>;
  onCancel: () => void;
}

export function PromptModal({
  isOpen,
  title,
  description,
  label,
  placeholder,
  type = "text",
  required = true,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  confirmVariant = "default",
  validate,
  onConfirm,
  onCancel,
}: PromptModalProps) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const close = () => {
    if (submitting) return;
    setValue("");
    setError(null);
    onCancel();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validate?.(value);
    if (validationError) {
      setError(validationError);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(value);
      setValue("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      title={title}
      description={description}
      className={styles.modal}
    >
      <form className={styles.form} onSubmit={(e) => void handleSubmit(e)}>
        <Input
          type={type}
          label={label}
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          disabled={submitting}
          autoFocus
          required={required}
        />
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <div className={styles.actions}>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={close}
            disabled={submitting}
          >
            {cancelLabel}
          </Button>
          <Button
            type="submit"
            variant={confirmVariant === "danger" ? "destructive" : "primary"}
            size="sm"
            isLoading={submitting}
          >
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
