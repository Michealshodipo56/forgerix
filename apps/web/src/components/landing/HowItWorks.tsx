import {
  MessageSquare,
  Brain,
  FileText,
  Pencil,
  Rocket,
  ChevronRight,
} from "lucide-react";
import styles from "./landing.module.css";

const steps = [
  {
    icon: MessageSquare,
    title: "1. Describe Your Idea",
    description:
      "Tell us what you're building. The more detail, the better the output.",
  },
  {
    icon: Brain,
    title: "2. AI Analyzes",
    description:
      "Our AI agents break down requirements, tech stack, and architecture.",
  },
  {
    icon: FileText,
    title: "3. Blueprint Generated",
    description:
      "Get detailed agent reports covering everything from PRD to security.",
  },
  {
    icon: Pencil,
    title: "4. Review & Refine",
    description: "Review, edit, and iterate. Export your blueprint anywhere.",
  },
  {
    icon: Rocket,
    title: "5. Export & Build",
    description:
      "Export your work and go. Already prepped to start development.",
  },
];

export function HowItWorks() {
  return (
    <section className={styles.howItWorks}>
      <div className={styles.container}>
        <h2 className={styles.sectionTitle}>How PromptForge works</h2>
        <p className={styles.sectionSubtitle}>
          From idea to organized blueprint in five simple steps.
        </p>

        <div className={styles.stepsRow}>
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className={styles.stepItem}>
                <div className={styles.stepIcon}>
                  <Icon size={28} />
                </div>
                {index < steps.length - 1 && (
                  <ChevronRight
                    size={20}
                    className={styles.stepArrow}
                  />
                )}
                <h3 className={styles.stepTitle}>{step.title}</h3>
                <p className={styles.stepDesc}>{step.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
