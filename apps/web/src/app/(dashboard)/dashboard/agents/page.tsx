"use client";

import { motion, AnimatePresence } from "framer-motion";
import type { Variants } from "framer-motion";
import {
  Bot,
  Sparkles,
  Eye,
  EyeOff,
  ToggleLeft,
  ToggleRight,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Key,
  Zap,
  RefreshCcw,
  Save,
  Copy,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  BrainCircuit,
  Layers,
  Database,
  Code2,
  Server,
  FileText,
  Shield,
  BarChart3,
  TestTube2,
  GitBranch,
  Cpu,
} from "lucide-react";
import React, { useState, useCallback } from "react";

import styles from "./page.module.css";

// ── Types ─────────────────────────────────────────────────────────────────────
type ModelProvider = "openai" | "anthropic" | "google";
type ConnectionStatus = "connected" | "invalid" | "unset";

interface AgentConfig {
  id: string;
  name: string;
  description: string;
  icon: React.ElementType;
  model: string;
  provider: ModelProvider;
  active: boolean;
  category: string;
}

interface ApiKey {
  provider: ModelProvider;
  name: string;
  logoColor: string;
  description: string;
  key: string;
  status: ConnectionStatus;
  lastTested?: string;
}

// ── Static Data ───────────────────────────────────────────────────────────────
const INITIAL_AGENTS: AgentConfig[] = [
  {
    id: "biz-analysis",
    name: "Business Analysis",
    description: "Translates requirements into structured business models and use cases.",
    icon: BrainCircuit,
    model: "gpt-4o",
    provider: "openai",
    active: true,
    category: "Planning",
  },
  {
    id: "prd",
    name: "PRD Writer",
    description: "Generates product requirement documents from high-level briefs.",
    icon: FileText,
    model: "claude-3-5-sonnet",
    provider: "anthropic",
    active: true,
    category: "Planning",
  },
  {
    id: "sys-arch",
    name: "System Architecture",
    description: "Designs scalable system topologies and component diagrams.",
    icon: Layers,
    model: "gpt-4o",
    provider: "openai",
    active: true,
    category: "Architecture",
  },
  {
    id: "db-design",
    name: "Database Design",
    description: "Creates ER diagrams, schema definitions, and migration scripts.",
    icon: Database,
    model: "gpt-4o",
    provider: "openai",
    active: false,
    category: "Architecture",
  },
  {
    id: "frontend-bp",
    name: "Frontend Blueprint",
    description: "Plans component trees, routing, and state management strategies.",
    icon: Code2,
    model: "gemini-1.5-pro",
    provider: "google",
    active: true,
    category: "Implementation",
  },
  {
    id: "backend-bp",
    name: "Backend Blueprint",
    description: "Designs service layers, middleware, and business logic structures.",
    icon: Server,
    model: "gpt-4o",
    provider: "openai",
    active: true,
    category: "Implementation",
  },
  {
    id: "api-spec",
    name: "API Specification",
    description: "Generates OpenAPI / REST / GraphQL specs from requirements.",
    icon: Cpu,
    model: "claude-3-5-sonnet",
    provider: "anthropic",
    active: true,
    category: "Implementation",
  },
  {
    id: "security",
    name: "Security Review",
    description: "Identifies threat vectors, auth patterns, and compliance gaps.",
    icon: Shield,
    model: "gpt-4o",
    provider: "openai",
    active: false,
    category: "Quality",
  },
  {
    id: "scalability",
    name: "Scalability Analysis",
    description: "Evaluates bottlenecks and designs for traffic growth.",
    icon: BarChart3,
    model: "gpt-4o",
    provider: "openai",
    active: true,
    category: "Quality",
  },
  {
    id: "testing",
    name: "Testing Strategy",
    description: "Creates test plans, coverage matrices, and QA pipelines.",
    icon: TestTube2,
    model: "claude-3-5-sonnet",
    provider: "anthropic",
    active: false,
    category: "Quality",
  },
  {
    id: "devops",
    name: "DevOps Pipeline",
    description: "Generates CI/CD configs, infrastructure as code, and deployment guides.",
    icon: GitBranch,
    model: "gemini-1.5-pro",
    provider: "google",
    active: true,
    category: "Infrastructure",
  },
];

const INITIAL_KEYS: ApiKey[] = [
  {
    provider: "openai",
    name: "OpenAI",
    logoColor: "#10a37f",
    description: "Used by GPT-4o agents — Business Analysis, Architecture, Backend, Security, Scalability.",
    key: "",
    status: "unset",
  },
  {
    provider: "anthropic",
    name: "Anthropic",
    logoColor: "#d97706",
    description: "Used by Claude 3.5 Sonnet agents — PRD Writer, API Spec, Testing Strategy.",
    key: "",
    status: "unset",
  },
  {
    provider: "google",
    name: "Google AI",
    logoColor: "#4285f4",
    description: "Used by Gemini 1.5 Pro agents — Frontend Blueprint, DevOps Pipeline.",
    key: "",
    status: "unset",
  },
];

const MODEL_OPTIONS: Record<ModelProvider, string[]> = {
  openai: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-3.5-turbo"],
  anthropic: ["claude-3-5-sonnet", "claude-3-opus", "claude-3-haiku"],
  google: ["gemini-1.5-pro", "gemini-1.5-flash", "gemini-pro"],
};

const CATEGORIES = ["Planning", "Architecture", "Implementation", "Quality", "Infrastructure"];

// ── Variants ──────────────────────────────────────────────────────────────────
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.32, ease: "easeOut" } },
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function StatusPill({ status }: { status: ConnectionStatus }) {
  const map = {
    connected: { label: "Connected", className: styles.statusConnected, Icon: CheckCircle2 },
    invalid: { label: "Invalid key", className: styles.statusInvalid, Icon: XCircle },
    unset: { label: "Not configured", className: styles.statusUnset, Icon: AlertCircle },
  };
  const { label, className, Icon } = map[status];
  return (
    <span className={`${styles.statusPill} ${className}`}>
      <Icon size={11} /> {label}
    </span>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function AgentsPage() {
  const [agents, setAgents] = useState<AgentConfig[]>(INITIAL_AGENTS);
  const [apiKeys, setApiKeys] = useState<ApiKey[]>(INITIAL_KEYS);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [expandedKey, setExpandedKey] = useState<ModelProvider | null>(null);
  const [visibleKeys, setVisibleKeys] = useState<Set<ModelProvider>>(new Set());
  const [editingKey, setEditingKey] = useState<Partial<Record<ModelProvider, string>>>({});
  const [chartPeriod, setChartPeriod] = useState<"Daily" | "Monthly" | "Yearly">("Monthly");
  const [savedKeys, setSavedKeys] = useState<Set<ModelProvider>>(new Set());

  // Usage mock data
  const tokensUsed = 1_842_300;
  const tokensLimit = 5_000_000;
  const pct = Math.round((tokensUsed / tokensLimit) * 100);
  const activeAgents = agents.filter((a) => a.active).length;
  const resetDate = "Aug 1, 2026";

  // Agent toggle
  const toggleAgent = useCallback((id: string) => {
    setAgents((prev) =>
      prev.map((a) => (a.id === id ? { ...a, active: !a.active } : a))
    );
  }, []);

  // Agent model change
  const changeModel = useCallback((id: string, model: string) => {
    setAgents((prev) =>
      prev.map((a) => (a.id === id ? { ...a, model } : a))
    );
  }, []);

  // API key handlers
  const toggleKeyVisibility = (provider: ModelProvider) => {
    setVisibleKeys((prev) => {
      const next = new Set(prev);
      next.has(provider) ? next.delete(provider) : next.add(provider);
      return next;
    });
  };

  const handleKeySave = (provider: ModelProvider) => {
    const newKey = editingKey[provider] ?? "";
    setApiKeys((prev) =>
      prev.map((k) =>
        k.provider === provider
          ? { ...k, key: newKey, status: newKey.length > 0 ? "connected" : "unset", lastTested: new Date().toLocaleTimeString() }
          : k
      )
    );
    setSavedKeys((prev) => new Set([...prev, provider]));
    setTimeout(() => setSavedKeys((prev) => { const s = new Set(prev); s.delete(provider); return s; }), 2000);
  };

  const filtered = selectedCategory === "All"
    ? agents
    : agents.filter((a) => a.category === selectedCategory);

  return (
    <div className={styles.page}>
      {/* ── Page Header ─────────────────────────────────────── */}
      <motion.div
        className={styles.pageHeader}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <div className={styles.pageHeaderLeft}>
          <div className={styles.pageBadge}>
            <Bot size={13} />
            <span>Agents & API</span>
          </div>
          <h1 className={styles.pageTitle}>Agent Management</h1>
          <p className={styles.pageSubtitle}>
            Configure AI agents, manage model assignments, API credentials, and monitor quota usage.
          </p>
        </div>
      </motion.div>

      {/* ── Agent Activity Overview Chart ──────────────────────── */}
      <motion.div
        className={styles.overviewChartCard}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <div className={styles.overviewChartHeader}>
          <div>
            <p className={styles.overviewChartLabel}>Agent Activity Overview</p>
            <div className={styles.overviewChartValueRow}>
              <span className={styles.overviewChartValue}>+24%</span>
              <span className={styles.overviewChartVsLabel}>vs. last month</span>
              <span className={styles.overviewChartBadge}>+4%</span>
            </div>
          </div>
          <div className={styles.overviewPeriodPicker}>
            {(["Daily", "Monthly", "Yearly"] as const).map((p) => (
              <button
                key={p}
                type="button"
                className={`${styles.periodBtn} ${chartPeriod === p ? styles.periodBtnActive : ""}`}
                onClick={() => setChartPeriod(p)}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Full-width SVG area chart */}
        <div className={styles.overviewChartSvgWrap}>
          <svg
            viewBox="0 0 1000 160"
            preserveAspectRatio="none"
            className={styles.overviewChartSvg}
          >
            <defs>
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5b42f3" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#5b42f3" stopOpacity="0.0" />
              </linearGradient>
              <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#5b42f3" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
            {[20, 55, 90, 125].map((y) => (
              <line
                key={y}
                x1="0" y1={y} x2="1000" y2={y}
                stroke="rgba(10,10,10,0.06)"
                strokeWidth="1"
              />
            ))}

            {/* Area fill */}
            <path
              d="M0,125 C60,110 90,105 125,108 C160,112 185,100 220,95 C255,90 275,102 310,98 C345,94 370,88 410,82 C450,76 480,84 520,78 C560,72 590,65 630,58 C670,51 700,60 740,52 C780,44 820,48 860,42 C900,36 940,30 1000,24 L1000,160 L0,160 Z"
              fill="url(#areaGrad)"
              className={styles.overviewAreaPath}
            />

            {/* Main line */}
            <path
              d="M0,125 C60,110 90,105 125,108 C160,112 185,100 220,95 C255,90 275,102 310,98 C345,94 370,88 410,82 C450,76 480,84 520,78 C560,72 590,65 630,58 C670,51 700,60 740,52 C780,44 820,48 860,42 C900,36 940,30 1000,24"
              fill="none"
              stroke="url(#lineGrad)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={styles.overviewLinePath}
            />

            {/* Data point dots at key peaks */}
            {[
              [125, 108], [220, 95], [310, 98], [410, 82],
              [520, 78], [630, 58], [740, 52], [860, 42], [1000, 24],
            ].map(([cx, cy], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r="4"
                fill="#5b42f3"
                stroke="#ffffff"
                strokeWidth="2"
                className={styles.overviewDot}
              />
            ))}
          </svg>
        </div>

        {/* X-axis month labels */}
        <div className={styles.overviewXAxis}>
          {(chartPeriod === "Monthly"
            ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug"]
            : chartPeriod === "Daily"
            ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Today"]
            : ["2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"]
          ).map((label) => (
            <span key={label} className={styles.overviewXLabel}>{label}</span>
          ))}
        </div>
      </motion.div>

      {/* ── Usage Section ────────────────────────────────────── */}
      <motion.section
        className={styles.section}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <div className={styles.sectionTitleRow}>
          <h2 className={styles.sectionTitle}>
            <Zap size={15} className={styles.sectionIcon} /> Quota & Usage
          </h2>
          <span className={styles.sectionMeta}>Resets {resetDate}</span>
        </div>

        <div className={styles.usageGrid}>
          <motion.div className={`${styles.statCard} ${styles.statCardWide}`} variants={itemVariants}>
            <div className={styles.statHeader}>
              <span className={styles.statLabel}>Tokens Used</span>
              <span className={styles.statBadge}>{pct}% of plan</span>
            </div>
            <div className={styles.statValueRow}>
              <span className={styles.statValue}>{(tokensUsed / 1_000_000).toFixed(2)}M</span>
              <span className={styles.statMeta}>of {(tokensLimit / 1_000_000).toFixed(0)}M tokens</span>
            </div>
            <div className={styles.usageBar}>
              <motion.div
                className={styles.usageBarFill}
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 1.2, ease: "easeOut", delay: 0.3 }}
              />
            </div>
            <div className={styles.usageBarLabels}>
              <span>0</span>
              <span>{(tokensLimit / 1_000_000).toFixed(0)}M</span>
            </div>
          </motion.div>

          <motion.div className={styles.statCard} variants={itemVariants}>
            <div className={styles.statHeader}>
              <span className={styles.statLabel}>Remaining</span>
            </div>
            <span className={styles.statValue}>
              {((tokensLimit - tokensUsed) / 1_000_000).toFixed(2)}M
            </span>
            <span className={styles.statMeta}>Tokens left this cycle</span>
          </motion.div>

          <motion.div className={styles.statCard} variants={itemVariants}>
            <div className={styles.statHeader}>
              <span className={styles.statLabel}>Active Agents</span>
            </div>
            <span className={styles.statValue}>{activeAgents}</span>
            <span className={styles.statMeta}>of {agents.length} total agents</span>
          </motion.div>

          <motion.div className={styles.statCard} variants={itemVariants}>
            <div className={styles.statHeader}>
              <span className={styles.statLabel}>Billing Cycle</span>
            </div>
            <span className={styles.statValue} style={{ fontSize: 18 }}>Professional</span>
            <span className={`${styles.statMeta} ${styles.statReset}`}>
              <RefreshCcw size={11} /> Resets {resetDate}
            </span>
          </motion.div>
        </div>
      </motion.section>

      {/* ── Agents List ──────────────────────────────────────── */}
      <motion.section
        className={styles.section}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <div className={styles.sectionTitleRow}>
          <h2 className={styles.sectionTitle}>
            <BrainCircuit size={15} className={styles.sectionIcon} /> Available Agents
          </h2>
          <div className={styles.categoryChips}>
            {["All", ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                className={`${styles.catChip} ${selectedCategory === cat ? styles.catChipActive : ""}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <motion.div className={styles.agentGrid} variants={containerVariants}>
          <AnimatePresence>
            {filtered.map((agent) => {
              const Icon = agent.icon;
              const models = MODEL_OPTIONS[agent.provider];
              return (
                <motion.div
                  key={agent.id}
                  className={`${styles.agentCard} ${!agent.active ? styles.agentCardInactive : ""}`}
                  variants={itemVariants}
                  layout
                >
                  <div className={styles.agentCardTop}>
                    <div className={styles.agentIconWrap}>
                      <Icon size={18} />
                    </div>
                    <div className={styles.agentMeta}>
                      <span className={styles.agentName}>{agent.name}</span>
                      <span className={styles.agentCategory}>{agent.category}</span>
                    </div>
                    <button
                      type="button"
                      className={`${styles.toggleBtn} ${agent.active ? styles.toggleBtnOn : ""}`}
                      onClick={() => toggleAgent(agent.id)}
                      aria-label={`${agent.active ? "Disable" : "Enable"} ${agent.name}`}
                      title={agent.active ? "Click to disable" : "Click to enable"}
                    >
                      {agent.active ? <ToggleRight size={22} /> : <ToggleLeft size={22} />}
                    </button>
                  </div>
                  <p className={styles.agentDesc}>{agent.description}</p>
                  <div className={styles.agentFooter}>
                    <div className={styles.modelSelector}>
                      <Sparkles size={11} className={styles.modelIcon} />
                      <select
                        className={styles.modelSelect}
                        value={agent.model}
                        onChange={(e) => changeModel(agent.id, e.target.value)}
                        disabled={!agent.active}
                      >
                        {models.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                    <span className={`${styles.agentStatus} ${agent.active ? styles.agentStatusOn : styles.agentStatusOff}`}>
                      {agent.active ? "Active" : "Inactive"}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </motion.section>

      {/* ── API Keys Section ──────────────────────────────────── */}
      <motion.section
        className={styles.section}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <div className={styles.sectionTitleRow}>
          <h2 className={styles.sectionTitle}>
            <Key size={15} className={styles.sectionIcon} /> API Keys
          </h2>
        </div>
        <div className={styles.byokNotice}>
          <AlertCircle size={14} className={styles.byokIcon} />
          <p className={styles.byokText}>
            PromptForge uses a <strong>bring-your-own-key</strong> model. Your keys are encrypted at rest and never
            logged. Each provider's agents only run when a valid key is present.
          </p>
        </div>

        <div className={styles.keysList}>
          {apiKeys.map((keyEntry) => {
            const isExpanded = expandedKey === keyEntry.provider;
            const isVisible = visibleKeys.has(keyEntry.provider);
            const draft = editingKey[keyEntry.provider] ?? keyEntry.key;
            const isSaved = savedKeys.has(keyEntry.provider);

            return (
              <motion.div
                key={keyEntry.provider}
                className={styles.keyCard}
                variants={itemVariants}
              >
                {/* Key card header (always visible) */}
                <button
                  type="button"
                  className={styles.keyCardHeader}
                  onClick={() => setExpandedKey(isExpanded ? null : keyEntry.provider)}
                >
                  <div className={styles.keyCardHeaderLeft}>
                    <div
                      className={styles.keyProviderDot}
                      style={{ background: keyEntry.logoColor }}
                    />
                    <div>
                      <span className={styles.keyProviderName}>{keyEntry.name}</span>
                      <StatusPill status={keyEntry.status} />
                    </div>
                  </div>
                  <div className={styles.keyCardHeaderRight}>
                    {keyEntry.status === "connected" && keyEntry.lastTested && (
                      <span className={styles.keyLastTested}>Tested {keyEntry.lastTested}</span>
                    )}
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </div>
                </button>

                {/* Expanded form */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      className={styles.keyCardBody}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: "easeOut" }}
                    >
                      <p className={styles.keyDescription}>{keyEntry.description}</p>

                      <div className={styles.keyInputRow}>
                        <div className={styles.keyInputWrap}>
                          <Key size={14} className={styles.keyInputIcon} />
                          <input
                            type={isVisible ? "text" : "password"}
                            className={styles.keyInput}
                            placeholder={`sk-... (${keyEntry.name} API key)`}
                            value={draft}
                            onChange={(e) =>
                              setEditingKey((prev) => ({ ...prev, [keyEntry.provider]: e.target.value }))
                            }
                            autoComplete="off"
                          />
                          <button
                            type="button"
                            className={styles.keyVisibilityBtn}
                            onClick={() => toggleKeyVisibility(keyEntry.provider)}
                            aria-label={isVisible ? "Hide key" : "Show key"}
                          >
                            {isVisible ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </div>

                        <button
                          type="button"
                          className={`${styles.keySaveBtn} ${isSaved ? styles.keySaveBtnSaved : ""}`}
                          onClick={() => handleKeySave(keyEntry.provider)}
                        >
                          {isSaved ? (
                            <><CheckCircle2 size={14} /> Saved</>
                          ) : (
                            <><Save size={14} /> Save</>
                          )}
                        </button>
                      </div>

                      <div className={styles.keyActions}>
                        {draft && (
                          <button
                            type="button"
                            className={styles.keySecAction}
                            onClick={() => {
                              void navigator.clipboard.writeText(draft);
                            }}
                          >
                            <Copy size={12} /> Copy
                          </button>
                        )}
                        <a
                          href={
                            keyEntry.provider === "openai"
                              ? "https://platform.openai.com/api-keys"
                              : keyEntry.provider === "anthropic"
                              ? "https://console.anthropic.com/keys"
                              : "https://aistudio.google.com/app/apikey"
                          }
                          className={styles.keySecAction}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink size={12} /> Get key
                        </a>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </motion.section>
    </div>
  );
}
