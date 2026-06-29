import React from "react";

import { cn } from "@/lib/utils";

import styles from "./Badge.module.css";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "primary" | "success" | "warning" | "error" | "info";
}
export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <div
      className={cn(styles.badge, styles[`badge-${variant}`], className)}
      {...props}
    />
  );
}
