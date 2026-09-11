"use client";

import {
  HelpCircle,
  Bot,
  MessageSquareText,
  Globe,
  FolderKanban,
  Settings,
  LayoutTemplate,
  ChevronDown,
  Mail,
} from "lucide-react";
import Link from "next/link";
import React, { useState } from "react";

import styles from "./page.module.css";

const QUICK_LINKS = [
  {
    icon: FolderKanban,
    title: "Projects",
    description: "Generate a full set of planning documents (PRD, architecture, backend, frontend, and more) from an idea.",
    href: "/dashboard/projects",
  },
  {
    icon: Bot,
    title: "Agents & API Keys",
    description: "Connect your own AI provider key and it's used across the app — project generation, prompts, and domain brainstorming.",
    href: "/dashboard/agents",
  },
  {
    icon: MessageSquareText,
    title: "Prompts",
    description: "Turn a rough prompt into a clear, structured, model-ready prompt.",
    href: "/dashboard/prompts",
  },
  {
    icon: Globe,
    title: "Domains",
    description: "Brainstorm brandable project names and check real domain availability.",
    href: "/dashboard/domains",
  },
  {
    icon: LayoutTemplate,
    title: "Templates",
    description: "Start a new project from a pre-built template instead of a blank idea.",
    href: "/templates",
  },
  {
    icon: Settings,
    title: "Settings",
    description: "Manage your profile, default AI model, notifications, workspace members, and account.",
    href: "/settings",
  },
];

const FAQS = [
  {
    q: "How do I use my own AI provider key instead of the shared one?",
    a: "Go to Agents & API Keys, paste your OpenAI, Anthropic, Google, or OpenRouter key, and save it. Once it's saved, it's used for project generation, the Prompt Enhancer, and the domain name brainstorm — you can set which model is the default under Settings > Workspace Preferences.",
  },
  {
    q: "Why does a feature say no AI key is available?",
    a: "That means neither you nor the server has a working AI provider key configured. Add your own key on the Agents page, or check with whoever runs your workspace's server about the shared key.",
  },
  {
    q: "Is domain availability real, or an estimate?",
    a: "It's checked live via RDAP (the public domain registry lookup protocol) wherever a TLD supports it. If a TLD has no public RDAP service (like some .io/.co registries), we say so honestly instead of guessing — we never fabricate an availability result.",
  },
  {
    q: "How do I invite someone to my workspace?",
    a: "On the Settings page, under Workspace Settings, click \"+ Invite Member\" to generate a shareable invite link. Anyone who opens that link while logged in can join — no email is sent automatically, so share the link yourself.",
  },
  {
    q: "Can I change my default export format?",
    a: "Yes — Settings > Workspace Preferences > Default Export Format. It's used to pre-select a format whenever you export a project's documents.",
  },
  {
    q: "How do I delete my account?",
    a: "Settings > Danger Zone > Delete Account. This is permanent and requires typing \"DELETE\" to confirm.",
  },
];

export default function HelpPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerIcon}>
          <HelpCircle size={22} />
        </div>
        <div>
          <h1 className={styles.title}>Help & Support</h1>
          <p className={styles.subtitle}>
            Guides for every part of PromptForge, plus answers to common questions.
          </p>
        </div>
      </div>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Feature guides</h2>
        <div className={styles.linksGrid}>
          {QUICK_LINKS.map(({ icon: Icon, title, description, href }) => (
            <Link key={href} href={href} className={styles.linkCard}>
              <div className={styles.linkIcon}>
                <Icon size={18} />
              </div>
              <div>
                <div className={styles.linkTitle}>{title}</div>
                <div className={styles.linkDescription}>{description}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Frequently asked questions</h2>
        <div className={styles.faqList}>
          {FAQS.map((faq, i) => {
            const isOpen = openFaq === i;
            return (
              <div key={faq.q} className={styles.faqItem}>
                <button
                  className={styles.faqQuestion}
                  onClick={() => setOpenFaq(isOpen ? null : i)}
                  aria-expanded={isOpen}
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    size={16}
                    className={`${styles.faqChevron} ${isOpen ? styles.faqChevronOpen : ""}`}
                  />
                </button>
                {isOpen && <p className={styles.faqAnswer}>{faq.a}</p>}
              </div>
            );
          })}
        </div>
      </section>

      <section className={`${styles.section} ${styles.contactSection}`}>
        <div className={styles.contactIcon}>
          <Mail size={20} />
        </div>
        <div>
          <h2 className={styles.contactTitle}>Still need help?</h2>
          <p className={styles.contactSubtitle}>
            Can&apos;t find what you&apos;re looking for? Reach out and we&apos;ll get back to you.
          </p>
        </div>
        <a href="mailto:support@promptforge.ai" className={styles.contactBtn}>
          Contact Support
        </a>
      </section>
    </div>
  );
}
