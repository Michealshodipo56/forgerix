"use client";

import React, {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";

import { cn } from "@/lib/utils";

import styles from "./Toast.module.css";

interface ToastOptions {
  title: string;
  description?: string;
  variant?: "default" | "success" | "error";
}

interface ToastContextType {
  toast: (options: ToastOptions) => void;
  showToast: (title: string, variant?: ToastOptions["variant"]) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<(ToastOptions & { id: string })[]>([]);

  const addToast = (options: ToastOptions) => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts((prev) => [...prev, { ...options, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  };

  return (
    <ToastContext.Provider
      value={{
        toast: addToast,
        showToast: (title, variant = "default") => addToast({ title, variant }),
      }}
    >
      {children}
      <div className={styles.viewport}>
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              styles.toast,
              t.variant && styles[`toast-${t.variant}`],
            )}
          >
            <div className={styles.title}>{t.title}</div>
            {t.description && (
              <div className={styles.description}>{t.description}</div>
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within ToastProvider");
  return context;
}
