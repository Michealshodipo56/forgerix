import React from "react";

import { cn } from "@/lib/utils";

import styles from "./Tooltip.module.css";

export interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}
export function Tooltip({ content, children, className }: TooltipProps) {
  return (
    <div className={cn(styles.group, className)}>
      {children}
      <div className={styles.tooltip}>{content}</div>
    </div>
  );
}
