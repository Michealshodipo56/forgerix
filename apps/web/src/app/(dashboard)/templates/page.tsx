"use client";

import { useAuth } from "@/lib/auth";
import { readAccountValue, writeAccountValue } from "@/lib/accountStorage";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Plus,
  Eye,
  ChevronDown,
  Grid,
  List,
  Layers,
  Zap,
  Globe,
  Smartphone,
  Server,
  Gamepad2,
  Cpu,
  ShoppingBag,
  Terminal,
  Users,
  BarChart2,
  X,
  Trash2,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import React, { useEffect, useMemo, useRef, useState } from "react";

import { useToast } from "@/components/feedback/Toast";
import { useDebounce } from "@/hooks/useDebounce";

import styles from "./page.module.css";

// ── Types ─────────────────────────────────────────────────────────────────────
type Category =
  | "SaaS"
  | "Web App"
  | "Mobile"
  | "API"
  | "Game"
  | "AI"
  | "Ecommerce"
  | "Developer Tools";

type Complexity = "Beginner" | "Intermediate" | "Advanced";

interface Template {
  id: string;
  name: string;
  category: Category;
  description: string;
  techStack: string[];
  complexity: Complexity;
  uses: number;
  featured?: boolean;
  /** Prefills the idea textarea on the New Project page. */
  starterIdea: string;
  custom?: boolean;
}

const CATEGORIES: Category[] = [
  "SaaS",
  "Web App",
  "Mobile",
  "API",
  "Game",
  "AI",
  "Ecommerce",
  "Developer Tools",
];

const CATEGORY_META: Record<Category, { icon: React.ElementType; color: string }> = {
  SaaS: { icon: Zap, color: "#5b42f3" },
  "Web App": { icon: Globe, color: "#059669" },
  Mobile: { icon: Smartphone, color: "#0284c7" },
  API: { icon: Server, color: "#ea580c" },
  Game: { icon: Gamepad2, color: "#dc2626" },
  AI: { icon: Cpu, color: "#7c3aed" },
  Ecommerce: { icon: ShoppingBag, color: "#db2777" },
  "Developer Tools": { icon: Terminal, color: "#475569" },
};

// ── Built-in template catalog ───────────────────────────────────────────────
const TEMPLATES: Template[] = [
  {
    id: "saas-starter",
    name: "SaaS Starter",
    category: "SaaS",
    description: "Multi-tenant SaaS foundation with auth, billing, teams, and admin.",
    techStack: ["Next.js", "PostgreSQL", "Stripe"],
    complexity: "Intermediate",
    uses: 12400,
    featured: true,
    starterIdea:
      "A multi-tenant SaaS platform with team workspaces, role-based permissions, Stripe subscription billing, and an admin dashboard for managing customers.",
  },
  {
    id: "subscription-billing",
    name: "Subscription Billing Platform",
    category: "SaaS",
    description: "Usage-based billing engine with plans, metering, invoices, and dunning.",
    techStack: ["Next.js", "Stripe", "Supabase"],
    complexity: "Advanced",
    uses: 3200,
    starterIdea:
      "A subscription billing platform that meters usage per customer, supports tiered plans, generates invoices automatically, and handles failed-payment dunning flows.",
  },
  {
    id: "analytics-dashboard",
    name: "Analytics Dashboard",
    category: "SaaS",
    description: "Data dashboard with charts, filters, and export capabilities.",
    techStack: ["Next.js", "PostgreSQL", "Chart.js"],
    complexity: "Intermediate",
    uses: 3900,
    starterIdea:
      "An analytics dashboard that visualizes product usage metrics with interactive charts, date-range filters, saved views, and CSV/PDF export.",
  },
  {
    id: "portfolio-blog",
    name: "Portfolio & Blog Platform",
    category: "Web App",
    description: "Personal site with an MDX-powered blog, project gallery, and contact form.",
    techStack: ["Next.js", "MDX", "Tailwind CSS"],
    complexity: "Beginner",
    uses: 5400,
    starterIdea:
      "A personal portfolio website with an MDX-powered blog, a filterable project gallery, and a contact form that emails submissions.",
  },
  {
    id: "realtime-board",
    name: "Real-time Collaboration Board",
    category: "Web App",
    description: "Shared kanban/whiteboard with live cursors and presence.",
    techStack: ["React", "Socket.io", "Redis"],
    complexity: "Advanced",
    uses: 2600,
    starterIdea:
      "A real-time collaborative kanban board where teammates see each other's live cursors, drag cards together, and get instant presence indicators.",
  },
  {
    id: "booking-scheduling",
    name: "Booking & Scheduling App",
    category: "Web App",
    description: "Calendar-based booking flow with availability rules and reminders.",
    techStack: ["Next.js", "PostgreSQL", "FullCalendar"],
    complexity: "Intermediate",
    uses: 3100,
    starterIdea:
      "A booking and scheduling app where clients pick open time slots based on staff availability rules, with automated email/SMS reminders.",
  },
  {
    id: "mobile-app",
    name: "Mobile App",
    category: "Mobile",
    description: "Cross-platform mobile foundation with authentication and offline-ready data.",
    techStack: ["React Native", "Expo"],
    complexity: "Intermediate",
    uses: 5800,
    starterIdea:
      "A cross-platform mobile app with email/social authentication, offline-first data sync, and push notifications for key events.",
  },
  {
    id: "fitness-tracker",
    name: "Fitness Tracking App",
    category: "Mobile",
    description: "Workout logging with progress charts and device health sync.",
    techStack: ["React Native", "HealthKit", "Firebase"],
    complexity: "Intermediate",
    uses: 2900,
    starterIdea:
      "A fitness tracking app that logs workouts, charts progress over time, and syncs step/heart-rate data from the phone's health APIs.",
  },
  {
    id: "social-client",
    name: "Social Media Client",
    category: "Mobile",
    description: "Feed, profiles, likes/comments, and push notifications.",
    techStack: ["React Native", "GraphQL"],
    complexity: "Advanced",
    uses: 2100,
    starterIdea:
      "A social media client with an infinite-scroll feed, user profiles, likes and threaded comments, and real-time push notifications.",
  },
  {
    id: "rest-api",
    name: "REST API Service",
    category: "API",
    description: "Production-ready API foundation with authentication, validation, rate limits, and docs.",
    techStack: ["Node.js", "Express", "PostgreSQL"],
    complexity: "Intermediate",
    uses: 8700,
    starterIdea:
      "A production-ready REST API with JWT authentication, request validation, per-key rate limiting, and auto-generated OpenAPI documentation.",
  },
  {
    id: "graphql-backend",
    name: "GraphQL Backend",
    category: "API",
    description: "Schema-first GraphQL server with resolvers, caching, and subscriptions.",
    techStack: ["Node.js", "Apollo", "PostgreSQL"],
    complexity: "Advanced",
    uses: 3300,
    starterIdea:
      "A schema-first GraphQL backend with typed resolvers, query-level caching, and real-time subscriptions for live data updates.",
  },
  {
    id: "webhook-automation",
    name: "Webhook Automation Service",
    category: "API",
    description: "Reliable webhook ingestion, retries, and event routing.",
    techStack: ["Node.js", "Redis", "BullMQ"],
    complexity: "Intermediate",
    uses: 1800,
    starterIdea:
      "A webhook automation service that ingests events from third-party providers, retries failed deliveries, and routes events to configurable destinations.",
  },
  {
    id: "2d-game-starter",
    name: "2D Game Starter",
    category: "Game",
    description: "Clean foundation for a browser game with scenes, input, and game state.",
    techStack: ["TypeScript", "Phaser"],
    complexity: "Beginner",
    uses: 4200,
    starterIdea:
      "A 2D browser platformer game with multiple scenes, keyboard/touch input, collectibles, and a persistent high-score system.",
  },
  {
    id: "multiplayer-lobby",
    name: "Multiplayer Lobby System",
    category: "Game",
    description: "Matchmaking, room state, and reconnect handling for multiplayer games.",
    techStack: ["Node.js", "Socket.io", "Redis"],
    complexity: "Advanced",
    uses: 1500,
    starterIdea:
      "A multiplayer lobby system with matchmaking queues, shared room state, and graceful reconnect handling when a player's connection drops.",
  },
  {
    id: "idle-clicker",
    name: "Idle / Clicker Game",
    category: "Game",
    description: "Incremental game loop with upgrades, prestige, and offline progress.",
    techStack: ["TypeScript", "Canvas API"],
    complexity: "Beginner",
    uses: 2700,
    starterIdea:
      "An idle/clicker game with an incremental resource loop, purchasable upgrades, a prestige reset mechanic, and offline progress calculation.",
  },
  {
    id: "ai-workspace",
    name: "AI Workspace",
    category: "AI",
    description: "AI-powered workspace for structured generation and project workflows.",
    techStack: ["Next.js", "TypeScript", "AI SDK"],
    complexity: "Intermediate",
    uses: 7100,
    starterIdea:
      "An AI-powered workspace where users describe a task in plain language and get structured, editable output organized into a project workflow.",
  },
  {
    id: "rag-assistant",
    name: "RAG Knowledge Assistant",
    category: "AI",
    description: "Chat assistant grounded in your own documents via retrieval-augmented generation.",
    techStack: ["Python", "LangChain", "Pinecone"],
    complexity: "Advanced",
    uses: 3600,
    starterIdea:
      "A retrieval-augmented chat assistant that answers questions grounded in a company's uploaded documents, with citations back to the source pages.",
  },
  {
    id: "ai-content-generator",
    name: "AI Content Generator",
    category: "AI",
    description: "Templated content generation with brand voice, history, and export.",
    techStack: ["Next.js", "OpenAI API", "PostgreSQL"],
    complexity: "Intermediate",
    uses: 4400,
    starterIdea:
      "An AI content generator that produces on-brand marketing copy from reusable templates, keeps a version history, and exports to common formats.",
  },
  {
    id: "ecommerce-store",
    name: "E-commerce Store",
    category: "Ecommerce",
    description: "Modern storefront with catalog, cart, checkout, and inventory.",
    techStack: ["Next.js", "PostgreSQL", "Stripe"],
    complexity: "Advanced",
    uses: 6300,
    starterIdea:
      "A modern e-commerce storefront with a searchable product catalog, cart and checkout flow, Stripe payments, and inventory tracking.",
  },
  {
    id: "digital-marketplace",
    name: "Digital Marketplace",
    category: "Ecommerce",
    description: "Multi-vendor marketplace with split payments and seller dashboards.",
    techStack: ["Next.js", "Stripe Connect", "PostgreSQL"],
    complexity: "Advanced",
    uses: 2400,
    starterIdea:
      "A multi-vendor digital marketplace where sellers list products, payments split automatically between seller and platform, and each seller gets their own dashboard.",
  },
  {
    id: "subscription-box",
    name: "Subscription Box Service",
    category: "Ecommerce",
    description: "Recurring box orders with plan tiers, pause/skip, and shipment tracking.",
    techStack: ["Next.js", "Stripe", "PostgreSQL"],
    complexity: "Intermediate",
    uses: 1700,
    starterIdea:
      "A subscription box service with recurring monthly orders, plan tiers, the ability to pause or skip a shipment, and delivery tracking.",
  },
  {
    id: "cli-tool-starter",
    name: "CLI Tool Starter",
    category: "Developer Tools",
    description: "Command-line tool foundation with subcommands, config, and auto-updates.",
    techStack: ["Node.js", "TypeScript", "Commander.js"],
    complexity: "Beginner",
    uses: 3800,
    starterIdea:
      "A command-line developer tool with subcommands, a local config file, colored output, and a built-in self-update check.",
  },
  {
    id: "api-docs-portal",
    name: "API Documentation Portal",
    category: "Developer Tools",
    description: "Interactive API reference generated from an OpenAPI spec.",
    techStack: ["Next.js", "MDX", "OpenAPI"],
    complexity: "Intermediate",
    uses: 2200,
    starterIdea:
      "An interactive API documentation portal generated from an OpenAPI spec, with a live request tester and versioned reference pages.",
  },
  {
    id: "design-system",
    name: "Component Library / Design System",
    category: "Developer Tools",
    description: "Reusable component library with theming, docs, and visual tests.",
    techStack: ["React", "TypeScript", "Storybook"],
    complexity: "Intermediate",
    uses: 3000,
    starterIdea:
      "A reusable component library and design system with light/dark theming, interactive Storybook documentation, and visual regression tests.",
  },
];

const CUSTOM_TEMPLATES_KEY = "promptforge_custom_templates";

function loadCustomTemplates(accountId: string | undefined): Template[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = readAccountValue("local", CUSTOM_TEMPLATES_KEY, accountId);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Template[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistCustomTemplates(accountId: string | undefined, templates: Template[]) {
  try {
    writeAccountValue("local", CUSTOM_TEMPLATES_KEY, accountId, JSON.stringify(templates));
  } catch {
    /* storage unavailable — skip */
  }
}

// ── Small reusable filter dropdown ──────────────────────────────────────────
function FilterDropdown({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  return (
    <div className={styles.filterDropdown} ref={ref}>
      <button
        type="button"
        className={styles.filterBtn}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className={styles.filterLabel}>{label}:</span>
        <span className={styles.filterValue}>{value}</span>
        <ChevronDown size={14} className={open ? styles.chevronOpen : undefined} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            className={styles.filterMenu}
            role="listbox"
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.15 }}
          >
            {options.map((opt) => (
              <li
                key={opt}
                role="option"
                aria-selected={value === opt}
                className={`${styles.filterOption} ${value === opt ? styles.filterOptionActive : ""}`}
                onClick={() => {
                  onChange(opt);
                  setOpen(false);
                }}
              >
                {opt}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Template thumbnail (gradient + icon, no image assets needed) ───────────
function TemplateThumbnail({ template }: { template: Template }) {
  const meta = CATEGORY_META[template.category];
  const Icon = meta.icon;
  return (
    <div
      className={styles.thumbnail}
      style={{
        background: `linear-gradient(135deg, ${meta.color}1a 0%, ${meta.color}05 100%)`,
      }}
    >
      <div className={styles.thumbnailIcon} style={{ background: meta.color }}>
        <Icon size={22} color="#ffffff" />
      </div>
    </div>
  );
}

// ── Template Card ────────────────────────────────────────────────────────────
function TemplateCard({
  template,
  onPreview,
  onUse,
  onDelete,
}: {
  template: Template;
  onPreview: () => void;
  onUse: () => void;
  onDelete?: () => void;
}) {
  const meta = CATEGORY_META[template.category];

  return (
    <motion.div
      className={styles.templateCard}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.18 }}
    >
      <TemplateThumbnail template={template} />

      <div className={styles.cardBody}>
        <div className={styles.cardTopRow}>
          <span className={styles.categoryBadge} style={{ color: meta.color, background: `${meta.color}14` }}>
            {template.category}
          </span>
          {template.custom && <span className={styles.customBadge}>Custom</span>}
          {onDelete && (
            <button
              type="button"
              className={styles.deleteBtn}
              onClick={onDelete}
              title="Delete custom template"
              aria-label="Delete custom template"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>

        <h3 className={styles.cardTitle}>{template.name}</h3>
        <p className={styles.cardDesc}>{template.description}</p>

        <div className={styles.techStackRow}>
          {template.techStack.map((tech) => (
            <span key={tech} className={styles.techBadge}>
              {tech}
            </span>
          ))}
        </div>

        <div className={styles.cardStatsRow}>
          <span className={styles.statItem}>
            <BarChart2 size={12} />
            {template.complexity}
          </span>
          <span className={styles.statItem}>
            <Users size={12} />
            {template.uses.toLocaleString()} uses
          </span>
        </div>

        <div className={styles.cardActions}>
          <button type="button" className={styles.previewBtn} onClick={onPreview}>
            <Eye size={14} />
            <span>Preview</span>
          </button>
          <button type="button" className={styles.useBtn} onClick={onUse}>
            <span>Use Template</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ── Create Template Modal ────────────────────────────────────────────────────
function CreateTemplateModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (template: Template) => void;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>("SaaS");
  const [complexity, setComplexity] = useState<Complexity>("Intermediate");
  const [description, setDescription] = useState("");
  const [techStackInput, setTechStackInput] = useState("");
  const [starterIdea, setStarterIdea] = useState("");

  const canSubmit = name.trim().length > 0 && starterIdea.trim().length >= 10;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    const techStack = techStackInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 6);

    onCreate({
      id: `custom-${Date.now()}`,
      name: name.trim(),
      category,
      description: description.trim() || "A custom template you created.",
      techStack: techStack.length > 0 ? techStack : ["Custom"],
      complexity,
      uses: 0,
      starterIdea: starterIdea.trim(),
      custom: true,
    });
    onClose();
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <motion.div
        className={styles.modalCard}
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.modalHeader}>
          <h3 className={styles.modalTitle}>Create Template</h3>
          <button type="button" className={styles.closeModalBtn} onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form className={styles.modalForm} onSubmit={handleSubmit}>
          <label className={styles.formLabel}>
            Name
            <input
              className={styles.formInput}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Internal Tools Dashboard"
              maxLength={80}
              required
            />
          </label>

          <div className={styles.formRow}>
            <label className={styles.formLabel}>
              Category
              <select
                className={styles.formSelect}
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.formLabel}>
              Complexity
              <select
                className={styles.formSelect}
                value={complexity}
                onChange={(e) => setComplexity(e.target.value as Complexity)}
              >
                {(["Beginner", "Intermediate", "Advanced"] as Complexity[]).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className={styles.formLabel}>
            Description
            <textarea
              className={styles.formTextarea}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="One sentence describing what this template ships."
              rows={2}
              maxLength={200}
            />
          </label>

          <label className={styles.formLabel}>
            Tech stack (comma-separated)
            <input
              className={styles.formInput}
              value={techStackInput}
              onChange={(e) => setTechStackInput(e.target.value)}
              placeholder="Next.js, PostgreSQL, Stripe"
            />
          </label>

          <label className={styles.formLabel}>
            Starter idea
            <textarea
              className={styles.formTextarea}
              value={starterIdea}
              onChange={(e) => setStarterIdea(e.target.value)}
              placeholder="The prompt used to generate a project from this template — be specific."
              rows={3}
              maxLength={500}
              required
            />
          </label>

          <div className={styles.modalFooter}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={styles.submitBtn} disabled={!canSubmit}>
              <Plus size={15} />
              <span>Create Template</span>
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

// ── Preview Modal ─────────────────────────────────────────────────────────────
function PreviewModal({ template, onClose, onUse }: { template: Template; onClose: () => void; onUse: () => void }) {
  const meta = CATEGORY_META[template.category];
  const Icon = meta.icon;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <motion.div
        className={styles.modalCard}
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.modalHeader}>
          <div className={styles.previewHeaderLeft}>
            <div className={styles.previewIconCircle} style={{ background: meta.color }}>
              <Icon size={18} color="#ffffff" />
            </div>
            <div>
              <h3 className={styles.modalTitle}>{template.name}</h3>
              <span className={styles.categoryBadge} style={{ color: meta.color, background: `${meta.color}14` }}>
                {template.category}
              </span>
            </div>
          </div>
          <button type="button" className={styles.closeModalBtn} onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className={styles.previewBody}>
          <p className={styles.previewDesc}>{template.description}</p>

          <div className={styles.previewSection}>
            <h4 className={styles.previewSectionTitle}>Tech Stack</h4>
            <div className={styles.techStackRow}>
              {template.techStack.map((tech) => (
                <span key={tech} className={styles.techBadge}>
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div className={styles.previewSection}>
            <h4 className={styles.previewSectionTitle}>Starter Idea</h4>
            <p className={styles.previewIdea}>{template.starterIdea}</p>
          </div>

          <div className={styles.cardStatsRow}>
            <span className={styles.statItem}>
              <BarChart2 size={12} />
              {template.complexity}
            </span>
            <span className={styles.statItem}>
              <Users size={12} />
              {template.uses.toLocaleString()} uses
            </span>
          </div>
        </div>

        <div className={styles.modalFooter}>
          <button type="button" className={styles.cancelBtn} onClick={onClose}>
            Close
          </button>
          <button type="button" className={styles.submitBtn} onClick={onUse}>
            <span>Use Template</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function TemplatesPage() {
  const accountId = useAuth().user?.id;
  const { showToast } = useToast();

  const [customTemplates, setCustomTemplates] = useState<Template[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 250);
  const [selectedCategory, setSelectedCategory] = useState<"All" | Category>("All");
  const [selectedComplexity, setSelectedComplexity] = useState<"All" | Complexity>("All");
  const [selectedStack, setSelectedStack] = useState("All");
  const [sortBy, setSortBy] = useState<"Popular" | "Newest" | "A-Z">("Popular");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const [previewTemplate, setPreviewTemplate] = useState<Template | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    setCustomTemplates(loadCustomTemplates(accountId));
    setLoaded(true);
  }, []);

  const allTemplates = useMemo(() => [...customTemplates, ...TEMPLATES], [customTemplates]);

  const stackOptions = useMemo(() => {
    const stacks = new Set<string>();
    allTemplates.forEach((t) => t.techStack.forEach((s) => stacks.add(s)));
    return ["All", ...Array.from(stacks).sort()];
  }, [allTemplates]);

  const featured = useMemo(() => allTemplates.find((t) => t.featured) ?? null, [allTemplates]);

  const filtered = useMemo(() => {
    // When nothing is filtered/searched, keep the featured template out of the
    // grid below since it already has its own hero banner.
    const isUnfiltered =
      selectedCategory === "All" && !debouncedSearch && selectedComplexity === "All" && selectedStack === "All";
    let list = isUnfiltered ? allTemplates.filter((t) => !t.featured) : allTemplates;

    if (selectedCategory !== "All") {
      list = list.filter((t) => t.category === selectedCategory);
    }
    if (selectedComplexity !== "All") {
      list = list.filter((t) => t.complexity === selectedComplexity);
    }
    if (selectedStack !== "All") {
      list = list.filter((t) => t.techStack.includes(selectedStack));
    }
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase();
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.techStack.some((s) => s.toLowerCase().includes(q)),
      );
    }

    const sorted = [...list];
    if (sortBy === "Popular") {
      sorted.sort((a, b) => b.uses - a.uses);
    } else if (sortBy === "A-Z") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      // "Newest" — custom (user-created) templates first, then built-ins in catalog order.
      sorted.sort((a, b) => Number(b.custom) - Number(a.custom));
    }

    return sorted;
  }, [allTemplates, selectedCategory, selectedComplexity, selectedStack, debouncedSearch, sortBy]);

  const handleCreateTemplate = (template: Template) => {
    const updated = [template, ...customTemplates];
    setCustomTemplates(updated);
    persistCustomTemplates(accountId, updated);
    showToast(`"${template.name}" template created`, "success");
  };

  const handleDeleteTemplate = (id: string) => {
    const updated = customTemplates.filter((t) => t.id !== id);
    setCustomTemplates(updated);
    persistCustomTemplates(accountId, updated);
    showToast("Template deleted", "default");
  };

  const getTemplateHref = (template: Template) =>
    `/dashboard/projects/new?idea=${encodeURIComponent(template.starterIdea)}`;

  return (
    <div className={styles.container}>
      {/* ── Hero Banner ── */}
      <motion.div
        className={styles.heroBanner}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className={styles.heroLeft}>
          
          <div>
            <span className={styles.libraryKicker}>WORKSPACE / BLUEPRINTS</span>
            <h1 className={styles.heroTitle}>Template Library</h1>
            <p className={styles.heroSubtitle}>Start with a proven blueprint, then make it yours.</p>
          </div>
        </div>

        <button type="button" className={styles.createTemplateBtn} onClick={() => setCreateOpen(true)}>
          <Plus size={16} />
          <span>Create Template</span>
        </button>
      </motion.div>

      {/* ── Search + Filters ── */}
      <div className={styles.controlsRow}>
        <div className={styles.searchBox}>
          <Search size={16} className={styles.searchIcon} />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search templates"
            placeholder="Search templates..."
            className={styles.searchInput}
          />
        </div>

        <div className={styles.filtersGroup}>
          <FilterDropdown
            label="Category"
            value={selectedCategory}
            options={["All", ...CATEGORIES]}
            onChange={(v) => setSelectedCategory(v as "All" | Category)}
          />
          <FilterDropdown
            label="Complexity"
            value={selectedComplexity}
            options={["All", "Beginner", "Intermediate", "Advanced"]}
            onChange={(v) => setSelectedComplexity(v as "All" | Complexity)}
          />
          <FilterDropdown
            label="Stack"
            value={selectedStack}
            options={stackOptions}
            onChange={setSelectedStack}
          />
          <FilterDropdown
            label="Sort by"
            value={sortBy}
            options={["Popular", "Newest", "A-Z"]}
            onChange={(v) => setSortBy(v as "Popular" | "Newest" | "A-Z")}
          />
        </div>
      </div>

      <div className={styles.libraryLayout}>
      {/* ── Category navigation ── */}
      <nav className={styles.categoryPillsRow} aria-label="Template categories"><span className={styles.categoryHeading}>Browse categories</span>
        <button
          type="button"
          className={`${styles.categoryPill} ${selectedCategory === "All" ? styles.categoryPillActive : ""}`}
          aria-pressed={selectedCategory === "All"}
          onClick={() => setSelectedCategory("All")}
        >
          All
        </button>
        {CATEGORIES.map((cat) => {
          const Icon = CATEGORY_META[cat].icon;
          return (
            <button
              key={cat}
              type="button"
              className={`${styles.categoryPill} ${selectedCategory === cat ? styles.categoryPillActive : ""}`}
              aria-pressed={selectedCategory === cat}
              onClick={() => setSelectedCategory(cat)}
            >
              <Icon size={14} />
              <span>{cat}</span>
            </button>
          );
        })}
      </nav>
      <div className={styles.libraryContent}>

      {/* ── Featured Template ── */}
      {featured && selectedCategory === "All" && !debouncedSearch && selectedComplexity === "All" && selectedStack === "All" && (
        <motion.div
          className={styles.featuredCard}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <span className={styles.featuredTag}>★ Featured</span>
          <div className={styles.featuredContent}>
            <TemplateThumbnail template={featured} />
            <div className={styles.featuredInfo}>
              <span
                className={styles.categoryBadge}
                style={{ color: CATEGORY_META[featured.category].color, background: `${CATEGORY_META[featured.category].color}14` }}
              >
                {featured.category}
              </span>
              <h2 className={styles.featuredTitle}>{featured.name}</h2>
              <p className={styles.featuredDesc}>{featured.description}</p>
              <div className={styles.techStackRow}>
                {featured.techStack.map((tech) => (
                  <span key={tech} className={styles.techBadge}>
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className={styles.featuredRight}>
            <span className={styles.statItem}>
              <BarChart2 size={12} />
              {featured.complexity}
            </span>
            <span className={styles.statItem}>
              <Users size={12} />
              {featured.uses.toLocaleString()} uses
            </span>
            <div className={styles.featuredActions}>
              <button type="button" className={styles.previewBtn} onClick={() => setPreviewTemplate(featured)}>
                <Eye size={14} />
                <span>Preview</span>
              </button>
              <Link href={getTemplateHref(featured)} className={styles.useBtn}>
                <span>Use Template</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </motion.div>
      )}

      {/* ── Results Header ── */}
      <div className={styles.resultsHeader}>
        <span className={styles.resultsCount}>{filtered.length} templates</span>
        <div className={styles.viewToggle}>
          <button
            type="button"
            className={`${styles.viewBtn} ${viewMode === "grid" ? styles.viewBtnActive : ""}`}
            onClick={() => setViewMode("grid")}
            aria-label="Grid view"
            aria-pressed={viewMode === "grid"}
          >
            <Grid size={15} />
            <span>View as grid</span>
          </button>
          <button
            type="button"
            className={`${styles.viewBtn} ${viewMode === "list" ? styles.viewBtnActive : ""}`}
            onClick={() => setViewMode("list")}
            aria-label="List view"
            aria-pressed={viewMode === "list"}
          >
            <List size={15} />
            <span>View as list</span>
          </button>
        </div>
      </div>

      {/* ── Templates Grid/List ── */}
      {!loaded ? (
        <div className={styles.emptyState}>
          <div className={styles.loadingSpinner} />
        </div>
      ) : filtered.length === 0 ? (
        <div className={styles.emptyState}>
          <Search size={40} />
          <h3>No templates found</h3>
          <p>Try adjusting your search or filters.</p>
        </div>
      ) : (
        <div className={`${styles.templatesGrid} ${viewMode === "list" ? styles.listView : ""}`}>
          {filtered.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              onPreview={() => setPreviewTemplate(template)}
              onUse={() => {
                window.location.href = getTemplateHref(template);
              }}
              onDelete={template.custom ? () => handleDeleteTemplate(template.id) : undefined}
            />
          ))}
        </div>
      )}

      </div></div>
      {/* ── Modals ── */}
      <AnimatePresence>
        {previewTemplate && (
          <PreviewModal
            template={previewTemplate}
            onClose={() => setPreviewTemplate(null)}
            onUse={() => {
              window.location.href = getTemplateHref(previewTemplate);
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {createOpen && (
          <CreateTemplateModal onClose={() => setCreateOpen(false)} onCreate={handleCreateTemplate} />
        )}
      </AnimatePresence>
    </div>
  );
}
