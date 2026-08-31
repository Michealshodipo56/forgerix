import { Spinner } from "@/components/foundation/Spinner";

import styles from "./layout.module.css";

export default function DashboardLoading() {
  return (
    <div className={styles.loadingContainer}>
      <Spinner size="lg" label="Loading..." />
    </div>
  );
}
