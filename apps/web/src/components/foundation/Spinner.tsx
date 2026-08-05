import React from "react";

import styles from "./Spinner.module.css";

interface SpinnerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: "sm" | "md" | "lg" | "xl";
  label?: string;
}

export function Spinner({ size = "md", label, className, ...props }: SpinnerProps) {
  const sizeClass = styles[`spinner-${size}` as keyof typeof styles] ?? styles["spinner-md"];
  return (
    <div
      className={[styles.spinnerWrapper, className ?? ""].join(" ")}
      {...props}
    >
      <div className={[styles.spinnerContainer, sizeClass].join(" ")}>
        <div className={styles.outerRing} />
        <div className={styles.innerRing} />
        <div className={styles.aiCore} />
        <div className={styles.pulseOrb} />
      </div>
      {label && <span className={styles.spinnerLabel}>{label}</span>}
    </div>
  );
}
