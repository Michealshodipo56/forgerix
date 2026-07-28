import React from "react";

import styles from "./Spinner.module.css";

interface SpinnerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: "sm" | "md" | "lg";
}

export function Spinner({ size = "md", className, ...props }: SpinnerProps) {
  const sizeClass = styles[`spinner-${size}` as keyof typeof styles] ?? "";
  return (
    <div
      className={[styles.spinnerContainer, sizeClass, className ?? ""].join(" ")}
      {...props}
    >
      <div className={styles.spinner} />
    </div>
  );
}
