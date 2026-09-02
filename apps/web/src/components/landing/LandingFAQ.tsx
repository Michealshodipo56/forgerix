"use client";

import { m, AnimatePresence } from "framer-motion";
import { Plus, Minus, ArrowRight } from "lucide-react";
import { useState } from "react";

import { Reveal } from "./Reveal";
import styles from "./sections.module.css";

const faqs = [
  {
    q: "What is PromptForge?",
    a: "PromptForge is an AI-powered project planner that turns your idea into PRDs, architecture, database schemas, API specs, and Cursor-ready prompts in minutes.",
  },
  {
    q: "How does the AI pipeline work?",
    a: "Eleven specialized AI agents run in structured stages — analyzing requirements, creating architecture blueprints, modeling schemas, and exporting IDE-ready prompt packs.",
  },
  {
    q: "What documents can I export?",
    a: "You can export Markdown, PDF, JSON, and bundled ZIP packages containing all blueprints and Cursor task prompts.",
  },
  {
    q: "Can I use my own API keys?",
    a: "Yes! You can connect your OpenAI, Anthropic, Gemini, or OpenRouter keys in settings for full control.",
  },
  {
    q: "Is my data secure?",
    a: "Absolutely. All API keys and project drafts are encrypted at rest and in transit. Your prompts and code remain private.",
  },
  {
    q: "Do you offer refunds?",
    a: "Yes, we offer a 14-day money-back guarantee for all Pro and Team plans if you are not completely satisfied.",
  },
];

export function LandingFAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className={styles.section} id="faq">
      <Reveal className={styles.pricingHeadLeft}>
        <span className={styles.eyebrow}>FAQ</span>
      </Reveal>

      <Reveal delay={80} className={styles.faqListWrap}>
        <div className={styles.faqAccordionList}>
          {faqs.map((item, i) => {
            const isOpen = openIndex === i;
            return (
              <div
                key={item.q}
                className={`${styles.faqAccordionItem} ${isOpen ? styles.faqAccordionOpen : ""}`}
              >
                <button
                  type="button"
                  className={styles.faqAccordionQuestion}
                  onClick={() => setOpenIndex(isOpen ? null : i)}
                >
                  <span>{item.q}</span>
                  <span className={styles.faqToggleIcon}>
                    {isOpen ? <Minus size={14} /> : <Plus size={14} />}
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <m.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      style={{ overflow: "hidden" }}
                    >
                      <div className={styles.faqAccordionAnswer}>
                        <p>{item.a}</p>
                      </div>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        <div className={styles.faqBottomLinkRow}>
          <a href="#faq" className={styles.faqBottomLink}>
            View all FAQs <ArrowRight size={13} />
          </a>
        </div>
      </Reveal>
    </section>
  );
}
