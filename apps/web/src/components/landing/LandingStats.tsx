import styles from "./landing.module.css";

const stats = [
  { value: "11", label: ["AI AGENTS", "PIPELINE"] },
  { value: "10+", label: ["DOCUMENT", "TYPES"] },
  { value: "5min", label: ["IDEA TO", "BLUEPRINT"] },
];

export function LandingStats() {
  return (
    <div className={styles.statsBar}>
      {stats.map((stat, index) => (
        <div key={stat.value} className={styles.statRow}>
          {index > 0 && <div className={styles.statDivider} />}
          <div className={styles.statItem}>
            <span className={styles.crosshair}>+</span>
            <div>
              <div className={styles.statValue}>{stat.value}</div>
              <div className={styles.statLabel}>
                {stat.label[0]}
                <br />
                {stat.label[1]}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
