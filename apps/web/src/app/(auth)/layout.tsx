import React from "react";

import styles from "./layout.module.css";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={styles.container}>
      <div className={styles.decorativeBlob} />
      <div className={styles.cardWrapper}>{children}</div>
    </div>
  );
}
