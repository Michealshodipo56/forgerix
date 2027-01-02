import type { Metadata } from "next";
import Link from "next/link";
import { FileText } from "lucide-react";

import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Shared project unavailable",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function SharedProjectPage() {
  return (
    <main className={styles.container}>
      <div className={styles.errorState}>
        <FileText size={48} aria-hidden="true" />
        <h1>Public project links aren&apos;t available</h1>
        <p>Ask the project owner to share the generated documents as a ZIP file or text attachment instead.</p>
        <Link href="/">Return to Forgerix</Link>
      </div>
    </main>
  );
}
