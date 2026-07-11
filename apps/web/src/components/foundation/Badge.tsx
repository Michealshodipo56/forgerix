import React from "react";

import { cn } from "@/lib/utils";

import styles from "./Badge.module.css";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "primary" | "secondary" | "success" | "warning" | "error" | "info";
  size?: "sm" | "md";
}
export function Badge({
  className,
  variant = "default",
  size: _size,
  ...props
}: BadgeProps) {
  return (
    <div
      className={cn(styles.badge, styles[`badge-${variant}`], className)}
      {...props}
    />
  );
}
