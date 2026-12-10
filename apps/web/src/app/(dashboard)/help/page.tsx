"use client";

import {
  HelpCircle,
  Search,
  Sparkles,
  FolderKanban,
  Bot,
  MessageSquareText,
  Globe,
  Settings,
  LayoutTemplate,
  ChevronDown,
  Mail,
  Zap,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  FileText,
  Workflow,
  CheckCircle2,
  Key,
  Download,
  Users,
  Layers,
  Code2,
  Compass,
} from "lucide-react";
import Link from "next/link";
import React, { useState, useMemo } from "react";

import styles from "./page.module.css";

interface GuideTopic {
  id: string;
  category: string;
  icon: React.ElementType;
  title: string;
  summary: string;
  href: string;
  steps: string[];
  tips: string[];
}

const WORKFLOW_STEPS = [
  {
    step: "01",
    icon: Sparkles,
    title: "1. Start with a Platform Model",
    desc: "Choose an available platform model and start without a personal API key. To use your own provider, add a supported key in Agents / API.",
  },
  {
    step: "02",
    icon: FolderKanban,
    title: "2. Create or Choose a Template",
    desc: "Click 'New Project' and enter your product idea, or start from a pre-configured architecture template tailored for SaaS, mobile apps, or AI agents.",
  },
  {
    step: "03",
    icon: Workflow,
    title: "3. Multi-Agent Orchestration",
    desc: "Enabled agents produce the requirements, architecture, and other documents you selected. Larger blueprints take longer; you can leave the page and reopen the project to check progress.",
  },
  {
    step: "04",
    icon: Download,
    title: "4. Export & Build",
    desc: "Review and download generated documents, or copy the prompts into your preferred coding tool.",
  },
];

const GUIDES: GuideTopic[] = [
  {
    id: "projects",
    category: "Core Features",
    icon: FolderKanban,
    title: "Projects & Spec Stack Generation",
    summary: "Turn an idea into engineering documents with the specialized agents you enable.",
    href: "/dashboard/projects",
    steps: [
      "Click 'New Project' on the main Dashboard or Projects tab.",
      "Enter your app title, target audience, primary technology stack, and core problem statement.",
      "Choose which document agents to enable in Agents / API.",
      "Click 'Generate Blueprint' and open documents as they become ready.",
    ],
    tips: [
      "You can re-generate individual documents or export the entire project as a ZIP bundle.",
      "Use the interactive editor to tweak generated specs before handing off to developers or AI coding assistants.",
    ],
  },
  {
    id: "agents",
    category: "AI & Security",
    icon: Bot,
    title: "Agents & Bring-Your-Own-Key (BYOK)",
    summary: "Use platform models without a personal key, or connect a supported provider to add your own models.",
    href: "/dashboard/agents",
    steps: [
      "Open 'Agents / API' from the dashboard.",
      "Expand your desired provider card (e.g. OpenAI or Anthropic).",
      "Enter and save a supported API key. When model discovery succeeds, the available models are added to your account.",
      "Select the model for each document agent you want to run.",
    ],
    tips: [
      "Keys are encrypted at rest and sent over TLS directly for your requests.",
      "You can remove or clear your API key anytime without losing your saved projects.",
    ],
  },
  {
    id: "prompts",
    category: "Prompt Engineering",
    icon: MessageSquareText,
    title: "Prompt Studio & Enhancer",
    summary: "Refine vague prompts into high-precision, structured system prompts optimized for modern LLMs.",
    href: "/dashboard/prompts",
    steps: [
      "Open 'Prompts' from the sidebar.",
      "Type a draft prompt or raw instruction set in the editor.",
      "Click 'Enhance Prompt' to let AI structure your request into system instructions, context, constraints, and XML tags.",
      "Test execution outputs live or save the enhanced prompt to your prompt library.",
    ],
    tips: [
      "Enhanced prompts support variables like {{user_input}} for repeatable workflow automation.",
    ],
  },
  {
    id: "domains",
    category: "Branding",
    icon: Globe,
    title: "Domain Brainstorming & Real RDAP Lookup",
    summary: "Discover available project names and verify real-time domain registry status without placeholder guesses.",
    href: "/dashboard/domains",
    steps: [
      "Open the 'Domains' generator page.",
      "Provide project keywords, industry focus, and preferred extension types (.com, .dev, .io, .ai).",
      "Click 'Brainstorm Names' to receive AI-curated brand names with rationale.",
      "Check live domain availability status verified in real time via registry RDAP protocols.",
    ],
    tips: [
      "RDAP checks direct registry records so you never purchase an already taken domain.",
    ],
  },
  {
    id: "templates",
    category: "Starter Packs",
    icon: LayoutTemplate,
    title: "Architecture & Industry Templates",
    summary: "Jumpstart development using battle-tested blueprints for SaaS, E-Commerce, Mobile Apps, and Web3.",
    href: "/templates",
    steps: [
      "Browse the 'Templates' library to view starter architectures.",
      "Preview template documentation, schema diagrams, and tech stack choices.",
      "Click 'Use Template' to spawn a customized project workspace pre-populated with baseline specs.",
    ],
    tips: [
      "Templates can be customized after creation just like any standard project.",
    ],
  },
  {
    id: "settings",
    category: "Workspace",
    icon: Settings,
    title: "Workspace & Account Preferences",
    summary: "Manage team member access, default AI model defaults, export formats, and security credentials.",
    href: "/settings",
    steps: [
      "Go to 'Settings' in the navigation bar.",
      "Under 'Workspace Preferences', choose your preferred default AI model and document export format.",
      "Manage active logged-in devices under 'Active Sessions'.",
      "Generate workspace invite links under 'Team Members' to collaborate with your team.",
    ],
    tips: [
      "Share an invite only with its intended recipient. Anyone with the link can accept it as an Editor.",
    ],
  },
];

const FAQS = [
  {
    q: "What is Forgerix and what does it do?",
    a: "Forgerix (also called PromptForge) turns project ideas into planning documents such as requirements, architecture, API and database designs, and coding prompts. Review them before treating them as implementation instructions.",
  },
  {
    q: "Do I need an API key, and can I use my own?",
    a: "No personal key is needed when you select an available platform model. If you prefer your own provider, save a supported key in Agents / API and choose the model you want. Provider charges may apply.",
  },
  {
    q: "Can I remove or clear my API key after adding it?",
    a: "Yes! On the Agents & API Keys page, expand your provider card and click the red 'Remove key' button or clear the field and save. The platform will immediately fall back to the default or server configuration.",
  },
  {
    q: "Is domain availability checked live or is it estimated?",
    a: "All domain availability checks are performed live via official RDAP (Registration Data Access Protocol) registry lookup servers. If a registry does not support public RDAP queries, we clearly indicate it as unverified rather than providing inaccurate estimates.",
  },
  {
    q: "How do I export my generated project specs?",
    a: "Open a generated document to download its Markdown. On the project details page, choose Download ZIP for all ready Markdown files, or Export to repository to create a GitHub or GitLab repository.",
  },
  {
    q: "How do workspace team invites work?",
    a: "In Settings > Workspace Settings, click '+ Invite Member' to create a secure invitation link. Share this link directly with your team member; anyone who accepts the link while signed in joins as an Editor.",
  },
  {
    q: "Are my API keys and project ideas kept private?",
    a: "Saved API keys are encrypted at rest. When you run a generation, the selected model provider receives the prompt and relevant project context. Check that provider’s data policy before submitting sensitive material.",
  },
  {
    q: "What should I do if a model generation request fails?",
    a: "If a document failed, reopen the project to see the error and retry the unfinished documents. If the model is unavailable, choose another in Agents / API. If you use your own key, also check its permissions and quota.",
  },
];

export default function HelpPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const categories = useMemo(() => {
    const set = new Set(GUIDES.map((g) => g.category));
    return ["All", ...Array.from(set)];
  }, []);

  const filteredGuides = useMemo(() => {
    return GUIDES.filter((guide) => {
      const matchesCategory = activeCategory === "All" || guide.category === activeCategory;
      const matchesSearch =
        searchQuery.trim() === "" ||
        guide.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        guide.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
        guide.steps.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  return (
    <div className={styles.container}>
      {/* Hero Header */}
      <header className={styles.hero}>
        <div className={styles.heroBadge}>
          <Compass size={14} /> Documentation & User Guide
        </div>
        <h1 className={styles.heroTitle}>How Forgerix Works</h1>
        <p className={styles.heroSubtitle}>
          Master full-stack project generation, AI agent orchestration, BYOK key management, and prompt engineering in one central platform.
        </p>

        {/* Search Bar */}
        <div className={styles.searchWrap}>
          <Search size={18} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search guides, feature docs, or keywords (e.g. BYOK, Export, RDAP, Agents)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button className={styles.clearSearch} onClick={() => setSearchQuery("")}>
              Clear
            </button>
          )}
        </div>
      </header>

      {/* Quick Start Workflow Banner */}
      <section className={styles.workflowSection}>
        <div className={styles.sectionHeaderRow}>
          <div>
            <span className={styles.tagLabel}>GET STARTED IN MINUTES</span>
            <h2 className={styles.sectionHeading}>Platform Workflow Overview</h2>
          </div>
          <Link href="/dashboard/projects/new" className={styles.primaryActionBtn}>
            Start a Project <ArrowRight size={14} />
          </Link>
        </div>

        <div className={styles.workflowGrid}>
          {WORKFLOW_STEPS.map((w) => (
            <div key={w.step} className={styles.workflowCard}>
              <div className={styles.workflowTop}>
                <span className={styles.stepNum}>{w.step}</span>
                <div className={styles.workflowIconWrap}>
                  <w.icon size={18} />
                </div>
              </div>
              <h3 className={styles.workflowTitle}>{w.title}</h3>
              <p className={styles.workflowDesc}>{w.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Detailed Feature Guides */}
      <section className={styles.guidesSection}>
        <div className={styles.sectionHeaderRow}>
          <div>
            <span className={styles.tagLabel}>COMPREHENSIVE GUIDES</span>
            <h2 className={styles.sectionHeading}>Platform Features & Modules</h2>
          </div>

          <div className={styles.categoryFilters}>
            {categories.map((cat) => (
              <button
                key={cat}
                className={`${styles.filterChip} ${activeCategory === cat ? styles.filterChipActive : ""}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.guidesGrid}>
          {filteredGuides.map((guide) => (
            <div key={guide.id} className={styles.guideCard}>
              <div className={styles.guideCardHeader}>
                <div className={styles.guideIconWrap}>
                  <guide.icon size={20} />
                </div>
                <div>
                  <span className={styles.guideCategory}>{guide.category}</span>
                  <h3 className={styles.guideTitle}>{guide.title}</h3>
                </div>
              </div>

              <p className={styles.guideSummary}>{guide.summary}</p>

              <div className={styles.guideStepsBox}>
                <h4 className={styles.stepsTitle}>
                  <Workflow size={13} /> Step-by-Step Instructions:
                </h4>
                <ol className={styles.stepsList}>
                  {guide.steps.map((step, idx) => (
                    <li key={idx}>
                      <span className={styles.stepBadge}>{idx + 1}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {guide.tips.length > 0 && (
                <div className={styles.tipsBox}>
                  <Zap size={13} className={styles.tipIcon} />
                  <div>
                    <strong>Pro Tip:</strong> {guide.tips.join(" ")}
                  </div>
                </div>
              )}

              <div className={styles.guideFooter}>
                <Link href={guide.href} className={styles.guideLink}>
                  Open {guide.title.split(" ")[0]} <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          ))}

          {filteredGuides.length === 0 && (
            <div className={styles.emptySearchState}>
              <BookOpen size={40} />
              <h3>No matching guides found</h3>
              <p>Try searching with different terms or select &quot;All&quot; categories above.</p>
            </div>
          )}
        </div>
      </section>

      {/* Key Architectural Concepts */}
      <section className={styles.conceptsSection}>
        <h2 className={styles.sectionHeading}>Key Architectural Concepts</h2>
        <div className={styles.conceptsGrid}>
          <div className={styles.conceptCard}>
            <div className={styles.conceptIcon}>
              <ShieldCheck size={20} />
            </div>
            <h3>BYOK Security Architecture</h3>
            <p>
              Your AI provider API keys are encrypted at rest with server-side keys. They are decrypted in-memory only during generation calls and are never exposed in client bundles or analytics logs.
            </p>
          </div>

          <div className={styles.conceptCard}>
            <div className={styles.conceptIcon}>
              <Layers size={20} />
            </div>
            <h3>Structured Spec Stack</h3>
            <p>
              Instead of single unstructured text outputs, PromptForge outputs decoupled spec artifacts: PRD, Architecture Specs, ERD Database Schema, REST API Contracts, and Frontend Component Blueprints.
            </p>
          </div>

          <div className={styles.conceptCard}>
            <div className={styles.conceptIcon}>
              <Code2 size={20} />
            </div>
            <h3>AI Coding Assistant Readiness</h3>
            <p>
              Every document generated by PromptForge is formatted cleanly for direct consumption by Cursor, GitHub Copilot, Claude Dev, or custom LLM pipelines.
            </p>
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className={styles.faqSection}>
        <div className={styles.sectionHeaderRow}>
          <div>
            <span className={styles.tagLabel}>GOT QUESTIONS?</span>
            <h2 className={styles.sectionHeading}>Frequently Asked Questions</h2>
          </div>
        </div>

        <div className={styles.faqAccordion}>
          {FAQS.map((faq, i) => {
            const isOpen = openFaq === i;
            return (
              <div key={faq.q} className={`${styles.faqCard} ${isOpen ? styles.faqCardOpen : ""}`}>
                <button
                  className={styles.faqQuestionBtn}
                  onClick={() => setOpenFaq(isOpen ? null : i)}
                  aria-expanded={isOpen}
                >
                  <span className={styles.faqQuestionText}>{faq.q}</span>
                  <ChevronDown
                    size={18}
                    className={`${styles.faqChevronIcon} ${isOpen ? styles.faqChevronOpen : ""}`}
                  />
                </button>
                {isOpen && (
                  <div className={styles.faqAnswerBody}>
                    <p>{faq.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Support & Contact Footer */}
      <section className={styles.contactBanner}>
        <div className={styles.contactIconWrap}>
          <Mail size={22} />
        </div>
        <div className={styles.contactContent}>
          <h3>Need direct assistance or custom onboarding?</h3>
          <p>Have questions about integrating your custom enterprise LLM, team seats, or API access? We&apos;re here to help.</p>
        </div>
        <a href="mailto:support@promptforge.ai" className={styles.contactButton}>
          Contact Technical Support
        </a>
      </section>
    </div>
  );
}
