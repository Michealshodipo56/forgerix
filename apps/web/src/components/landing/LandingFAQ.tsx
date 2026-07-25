"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

import { Reveal } from "./Reveal";
import { RevealItem, RevealStagger } from "./RevealStagger";
import styles from "./sections.module.css";

const faqs = [
  {
    q: "Is PromptForge a code generator?",
    a: "No — it is a planning platform. You get PRDs, architecture, schemas, API specs, and Cursor prompts before writing code.",
  },
  {
    q: "How long does a full blueprint take?",
    a: "Most projects complete in under 5 minutes. Eleven specialized agents run in parallel where possible.",
  },
  {
    q: "Can I use my own AI provider?",
    a: "Yes. Connect OpenAI, Anthropic, or OpenRouter in settings. Your keys stay encrypted.",
  },
  {
    q: "What can I export?",
    a: "Markdown, PDF, JSON, and bundled ZIP exports — ready for Notion, GitHub, or your IDE.",
  },
  {
    q: "Do I need a credit card to start?",
    a: "No. The free tier includes 3 projects and core agents so you can validate the workflow first.",
  },
];

export function LandingFAQ() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className={styles.section} id="faq">
      <Reveal className={styles.faqHead}>
        <span className={styles.index}>◇ 05 — FAQ</span>
        <span className={styles.eyebrow}>Questions</span>
        <h2 className={styles.title}>
          Before you <span className={styles.titleAccent}>forge</span>
        </h2>
      </Reveal>

      <RevealStagger className={styles.faqList} stagger={0.07}>
        {faqs.map((item, i) => (
          <RevealItem key={item.q}>
            <div
              className={`${styles.faqItem} ${open === i ? styles.faqItemOpen : ""}`}
              data-cursor-hover
            >
              <button
                type="button"
                className={styles.faqQuestion}
                onClick={() => setOpen(open === i ? null : i)}
                aria-expanded={open === i}
              >
                {item.q}
                <ChevronDown size={18} className={styles.faqChevron} />
              </button>
              <div className={styles.faqAnswer}>
                <p>{item.a}</p>
              </div>
            </div>
          </RevealItem>
        ))}
      </RevealStagger>
    </section>
  );
}
