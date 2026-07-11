import styles from "./sections.module.css";

const capabilities = [
  "BUSINESS ANALYSIS",
  "PRD",
  "SYSTEM ARCHITECTURE",
  "DATABASE DESIGN",
  "FRONTEND BLUEPRINT",
  "BACKEND BLUEPRINT",
  "API SPECIFICATION",
  "SECURITY REVIEW",
  "SCALABILITY",
  "TESTING STRATEGY",
  "DEPLOYMENT PLAN",
  "DEVOPS PIPELINE",
  "CURSOR PROMPTS",
  "AI AGENT PIPELINE",
  "TECH DOCS",
];

export function LandingMarquee() {
  return (
    <div className={styles.marquee} aria-hidden>
      <div className={styles.marqueeFade} />
      <div className={styles.marqueeTrack}>
        {[0, 1].map((dup) => (
          <div key={dup} className={styles.marqueeGroup}>
            {capabilities.map((item) => (
              <span key={`${dup}-${item}`} className={styles.marqueeItem}>
                <span className={styles.marqueeStar}>✦</span>
                {item}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
