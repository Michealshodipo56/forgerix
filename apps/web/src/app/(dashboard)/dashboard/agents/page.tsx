"use client";

import { useAuth } from "@/lib/auth";
import { readAccountValue, writeAccountValue } from "@/lib/accountStorage";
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
  Trash2,
} from "lucide-react";
import React, { useState, useCallback, useMemo, useEffect, useRef } from "react";

import { useToast } from "@/components/feedback/Toast";
import {
  pickDefaultModel,
  providerForModel,
  type ModelProvider,
} from "@/lib/agentModels";
import { useAvailableModels } from "@/hooks/useAvailableModels";
import { sanitizeApiKey } from "@/lib/sanitizeApiKey";
import {
  deleteAccountApiKey,
  KEY_SLOTS,
  matchAccountProviderForSlot,
  migrateLegacyLocalKeyToAccount,
  upsertAccountApiKey,
  type KeySlot,
} from "@/lib/accountAiKey";
import { modelsApi } from "@/lib/api/models";
import { settingsApi } from "@/lib/api/settings";
import AgentActivity from "./AgentActivity";

import styles from "./page.module.css";

// ── Types ─────────────────────────────────────────────────────────────────────
type KeyProvider = KeySlot;
type ConnectionStatus = "checking" | "verified" | "connected" | "save_failed" | "invalid" | "unverified" | "unreachable" | "unset";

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
  provider: KeyProvider;
  name: string;
  logoColor: string;
  description: string;
  hasKey: boolean;
  accountProviderId?: string;
  status: ConnectionStatus;
  lastTested?: string;
  providerHint?: string;
  detectedProvider?: string;
}

const AGENTS_STORAGE_KEY = "promptforge_agent_configs";

// ── Static Data ───────────────────────────────────────────────────────────────
const INITIAL_AGENTS: AgentConfig[] = [
  {
    id: "biz-analysis",
    name: "Business Analysis",
    description: "Translates requirements into structured business models and use cases.",
    icon: BrainCircuit,
    model: "",
    provider: "evomap",
    active: true,
    category: "Planning",
  },
  {
    id: "prd",
    name: "PRD Writer",
    description: "Generates product requirement documents from high-level briefs.",
    icon: FileText,
    model: "",
    provider: "evomap",
    active: true,
    category: "Planning",
  },
  {
    id: "sys-arch",
    name: "System Architecture",
    description: "Designs scalable system topologies and component diagrams.",
    icon: Layers,
    model: "",
    provider: "evomap",
    active: true,
    category: "Architecture",
  },
  {
    id: "db-design",
    name: "Database Design",
    description: "Creates ER diagrams, schema definitions, and migration scripts.",
    icon: Database,
    model: "",
    provider: "evomap",
    active: false,
    category: "Architecture",
  },
  {
    id: "frontend-bp",
    name: "Frontend Blueprint",
    description: "Plans component trees, routing, and state management strategies.",
    icon: Code2,
    model: "",
    provider: "evomap",
    active: true,
    category: "Implementation",
  },
  {
    id: "backend-bp",
    name: "Backend Blueprint",
    description: "Designs service layers, middleware, and business logic structures.",
    icon: Server,
    model: "",
    provider: "evomap",
    active: true,
    category: "Implementation",
  },
  {
    id: "api-spec",
    name: "API Specification",
    description: "Generates OpenAPI / REST / GraphQL specs from requirements.",
    icon: Cpu,
    model: "",
    provider: "evomap",
    active: true,
    category: "Implementation",
  },
  {
    id: "security",
    name: "Security Review",
    description: "Identifies threat vectors, auth patterns, and compliance gaps.",
    icon: Shield,
    model: "",
    provider: "evomap",
    active: false,
    category: "Quality",
  },
  {
    id: "scalability",
    name: "Scalability Analysis",
    description: "Evaluates bottlenecks and designs for traffic growth.",
    icon: BarChart3,
    model: "",
    provider: "evomap",
    active: true,
    category: "Quality",
  },
  {
    id: "testing",
    name: "Testing Strategy",
    description: "Creates test plans, coverage matrices, and QA pipelines.",
    icon: TestTube2,
    model: "",
    provider: "evomap",
    active: false,
    category: "Quality",
  },
  {
    id: "devops",
    name: "DevOps Pipeline",
    description: "Generates CI/CD configs, infrastructure as code, and deployment guides.",
    icon: GitBranch,
    model: "",
    provider: "evomap",
    active: true,
    category: "Infrastructure",
  },
];

const ACCOUNT_KEY_BLURB =
  "Saved to your account, not this browser. Sign in on any device to use it.";

const INITIAL_KEYS: ApiKey[] = [
  {
    provider: "anthropic",
    name: "Claude Key",
    logoColor: "#d97757",
    description: ACCOUNT_KEY_BLURB,
    hasKey: false,
    status: "unset",
  },
  {
    provider: "google",
    name: "Google API Key",
    logoColor: "#4285f4",
    description: ACCOUNT_KEY_BLURB,
    hasKey: false,
    status: "unset",
  },
  {
    provider: "general",
    name: "Any Key",
    logoColor: "#8b5cf6",
    description: "Paste any supported provider key (OpenRouter, OpenAI, Groq, DeepSeek, and others). Saved to your account.",
    hasKey: false,
    status: "unset",
  },
];

const ANY_PROVIDER_OPTIONS: { id: string; label: string }[] = [
  { id: "", label: "Auto-detect provider" },
  { id: "openrouter", label: "OpenRouter" },
  { id: "openai", label: "OpenAI" },
  { id: "anthropic", label: "Anthropic (Claude)" },
  { id: "google", label: "Google" },
  { id: "groq", label: "Groq" },
  { id: "deepseek", label: "DeepSeek" },
  { id: "agentrouter", label: "AgentRouter" },
];

function providerLabel(providerId?: string): string {
  if (!providerId) return "Auto-detect provider";
  return ANY_PROVIDER_OPTIONS.find((option) => option.id === providerId)?.label || providerId;
}

const CATEGORIES = ["Planning", "Architecture", "Implementation", "Quality", "Infrastructure"];

function loadPersistedAgents(accountId: string | undefined): AgentConfig[] {
  try {
    const raw = readAccountValue("local", AGENTS_STORAGE_KEY, accountId);
    if (!raw) return INITIAL_AGENTS;
    const saved = JSON.parse(raw) as { id: string; model: string; active: boolean; provider?: ModelProvider }[];
    return INITIAL_AGENTS.map((agent) => {
      const match = saved.find((s) => s.id === agent.id);
      if (!match) return agent;
      return {
        ...agent,
        model: match.model || agent.model,
        active: typeof match.active === "boolean" ? match.active : agent.active,
        provider: match.provider || providerForModel(match.model || agent.model),
      };
    });
  } catch {
    return INITIAL_AGENTS;
  }
}

function persistAgents(accountId: string | undefined, agents: AgentConfig[]) {
  try {
    writeAccountValue("local",
      AGENTS_STORAGE_KEY, accountId,
      JSON.stringify(
        agents.map(({ id, model, active, provider }) => ({ id, model, active, provider })),
      ),
    );
  } catch {
    /* ignore */
  }
}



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
function providerKeyUrl(provider?: string): string {
  switch (provider) {
    case "openai":
      return "https://platform.openai.com/api-keys";
    case "anthropic":
      return "https://console.anthropic.com/keys";
    case "google":
      return "https://aistudio.google.com/app/apikey";
    case "groq":
      return "https://console.groq.com/keys";
    case "deepseek":
      return "https://platform.deepseek.com/api_keys";
    default:
      return "https://openrouter.ai/keys";
  }
}

function StatusPill({ status }: { status: ConnectionStatus }) {
  const map = {
    checking: { label: "Checking key…", className: styles.statusChecking, Icon: RefreshCcw },
    verified: { label: "Key verified", className: styles.statusVerified, Icon: CheckCircle2 },
    connected: { label: "Connected", className: styles.statusConnected, Icon: CheckCircle2 },
    save_failed: { label: "Not saved", className: styles.statusInvalid, Icon: XCircle },
    invalid: { label: "Invalid key", className: styles.statusInvalid, Icon: XCircle },
    unverified: { label: "Not verified", className: styles.statusUnset, Icon: AlertCircle },
    unreachable: { label: "API unreachable", className: styles.statusInvalid, Icon: AlertCircle },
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
  const accountId = useAuth().user?.id;
  const { toast } = useToast();

  const [agents, setAgents] = useState<AgentConfig[]>(INITIAL_AGENTS);
  const [apiKeys, setApiKeys] = useState<ApiKey[]>(INITIAL_KEYS);
  const [hydrated, setHydrated] = useState(false);
  const [sectionView, setSectionView] = useState<"agents" | "keys" | "usage">("agents");
  const [agentSearch, setAgentSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [expandedKey, setExpandedKey] = useState<KeyProvider | null>(null);
  const [visibleKeys, setVisibleKeys] = useState<Set<KeyProvider>>(new Set());
  const [editingKey, setEditingKey] = useState<Partial<Record<KeyProvider, string>>>({});
  const [savedKeys, setSavedKeys] = useState<Set<KeyProvider>>(new Set());
  const { models: dynamicModels, loading: catalogLoading, refresh: refreshCatalog } = useAvailableModels();
  const [savingKeys, setSavingKeys] = useState<Set<KeyProvider>>(new Set());
  const apiKeysRef = useRef(apiKeys);
  apiKeysRef.current = apiKeys;

  const fetchDynamicModels = useCallback(async (
    key: string,
    provider?: string,
  ): Promise<{ validation: "valid" | "invalid" | "unverified" | "unreachable"; provider?: string; message?: string }> => {
    try {
      const data = await modelsApi.detect(sanitizeApiKey(key), provider);

      return { validation: data.validation || "unverified", provider: data.provider, message: data.message };
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : "Could not verify this key right now. Check your connection or API server.";
      return { validation: "unreachable", message: msg };
    }
  }, []);

  const saveKeyToAccount = useCallback(
    async (slot: KeyProvider, apiKey: string, detectedProvider?: string) => {
      const dedicated = slot !== "general";
      const providerId = dedicated ? slot : detectedProvider;
      if (!providerId || providerId === "unknown") {
        toast({
          title: "Choose the provider that issued this key, then save again.",
          variant: "error",
        });
        return false;
      }

      const source: KeySlot =
        slot === "general" && KEY_SLOTS.includes(providerId as KeySlot) && providerId !== "general"
          ? (providerId as KeySlot)
          : slot;

      try {
        await upsertAccountApiKey({
          apiKey,
          providerId,
          source,
          providerName:
            apiKeys.find((item) => item.provider === source)?.name ||
            apiKeys.find((item) => item.provider === slot)?.name ||
            providerId,
        });
        return source;
      } catch (syncErr) {
        console.warn("Account key save error:", syncErr);
        toast({
          title: "Could not save this key to your account. Check your connection and try again.",
          variant: "error",
        });
        return false;
      }
    },
    [apiKeys, toast],
  );

  useEffect(() => {
    const hydrate = async () => {
      setAgents(loadPersistedAgents(accountId));

      let keys = INITIAL_KEYS;
      try {
        const providers = await migrateLegacyLocalKeyToAccount();
        keys = INITIAL_KEYS.map((entry) => {
          const match = matchAccountProviderForSlot(providers, entry.provider);
          if (!match || !(match.hasKey ?? Boolean(match.apiKey))) return entry;
          return {
            ...entry,
            hasKey: true,
            accountProviderId: match.id,
            status: "unverified" as ConnectionStatus,
            providerHint: entry.provider === "general" ? match.providerId : undefined,
            detectedProvider: match.providerId,
          };
        });
      } catch {
        toast({
          title: "Could not load the API keys saved on your account.",
          variant: "error",
        });
      }
      setApiKeys(keys);

      setHydrated(true);
      void refreshCatalog();
    };
    void hydrate();
  }, [refreshCatalog, toast, accountId]);

  useEffect(() => {
    if (!hydrated) return;
    const drafts = KEY_SLOTS
      .map((slot) => ({ slot, draft: editingKey[slot]?.trim() }))
      .filter((item): item is { slot: KeyProvider; draft: string } => Boolean(item.draft));
    if (drafts.length === 0) return;

    setApiKeys((prev) => prev.map((item) =>
      drafts.some((draft) => draft.slot === item.provider)
        ? { ...item, status: "checking" }
        : item,
    ));

    const timeout = window.setTimeout(() => {
      void (async () => {
        for (const { slot, draft } of drafts) {
          const cleaned = sanitizeApiKey(draft);
          const hint = apiKeysRef.current.find((item) => item.provider === slot)?.providerHint
            || (slot === "general" ? undefined : slot);
          const result = await fetchDynamicModels(cleaned, hint);
          setApiKeys((prev) => prev.map((item) => item.provider === slot
            ? {
                ...item,
                status: result.validation === "valid" ? "verified" : result.validation,
                detectedProvider: result.provider || item.detectedProvider,
                providerHint: item.provider === "general"
                  ? (result.provider || item.providerHint)
                  : item.providerHint,
              }
            : item));
        }
      })();
    }, 650);
    return () => window.clearTimeout(timeout);
  }, [editingKey, hydrated, fetchDynamicModels]);

  useEffect(() => {
    if (!hydrated) return;
    persistAgents(accountId, agents);
  }, [agents, hydrated, accountId]);


  const availableModels = useMemo(
    () => dynamicModels.map((model) => model.id),
    [dynamicModels],
  );

  // Preserve saved choices and use the authenticated catalog order for unassigned agents.
  useEffect(() => {
    if (!hydrated || catalogLoading) return;
    setAgents((prev) => {
      let changed = false;
      const fallback = pickDefaultModel(availableModels);
      const next = prev.map((a) => {
        if (availableModels.length === 0) {
          if (!a.model) return a;
          changed = true;
          return { ...a, model: "", provider: "evomap" as ModelProvider };
        }
        if (!a.model) {
          changed = true;
          return { ...a, model: fallback, provider: providerForModel(fallback, dynamicModels.find(model => model.id === fallback)?.provider) };
        }
        if (availableModels.includes(a.model)) {
          const provider = providerForModel(a.model, dynamicModels.find(model => model.id === a.model)?.provider);
          if (a.provider === provider) return a;
          changed = true;
          return { ...a, provider };
        }
        changed = true;
        return {
          ...a,
          model: fallback,
          provider: providerForModel(fallback, dynamicModels.find(model => model.id === fallback)?.provider),
        };
      });
      return changed ? next : prev;
    });
  }, [availableModels, dynamicModels, hydrated, catalogLoading]);

  const activeAgents = agents.filter(a => a.active).length;

  // Agent toggle
  const toggleAgent = useCallback((id: string) => {
    setAgents((prev) =>
      prev.map((a) => (a.id === id ? { ...a, active: !a.active } : a))
    );
  }, []);

  // Agent model change
  const changeModel = useCallback((id: string, model: string) => {
    setAgents((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, model, provider: providerForModel(model, dynamicModels.find(item => item.id === model)?.provider) } : a,
      ),
    );
  }, [dynamicModels]);

  // API key handlers
  const toggleKeyVisibility = (provider: KeyProvider) => {
    setVisibleKeys((prev) => {
      const next = new Set(prev);
      next.has(provider) ? next.delete(provider) : next.add(provider);
      return next;
    });
  };

  const handleKeyRemove = async (provider: KeyProvider) => {
    const existingEntry = apiKeys.find((k) => k.provider === provider);

    try {
      await deleteAccountApiKey(provider);
    } catch {
      toast({
        title: "Could not remove the key from your account. Check your connection and try again.",
        variant: "error",
      });
      return;
    }

    setEditingKey((prev) => {
      const copy = { ...prev };
      delete copy[provider];
      return copy;
    });

    setApiKeys((prev) =>
      prev.map((k) =>
        k.provider === provider
          ? {
              ...k,
              hasKey: false,
              status: "unset" as ConnectionStatus,
              lastTested: undefined,
              detectedProvider: undefined,
              providerHint: undefined,
            }
          : k,
      ),
    );

    await refreshCatalog();

    toast({ title: `${existingEntry?.name || "API"} key removed from your account`, variant: "success" });
  };

  const handleKeySave = async (provider: KeyProvider) => {
    const draftKey = editingKey[provider]?.trim();
    const existing = apiKeys.find((key) => key.provider === provider);

    if (!draftKey) {
      if (!existing?.hasKey) {
        toast({ title: "Enter an API key before saving", variant: "error" });
        return;
      }
      setSavingKeys((prev) => new Set(prev).add(provider));
      try {
        const { data: rows } = await settingsApi.getAIProviders();
        const row = matchAccountProviderForSlot(rows, provider);
        if (!row) throw new Error("Saved key is unavailable.");
        const { data: result } = await settingsApi.testAIProvider(row.id);
        setApiKeys((prev) => prev.map(item => item.provider === provider
          ? { ...item, status: result.success ? "connected" : "unverified", lastTested: new Date().toLocaleTimeString() }
          : item));
        toast({ title: result.success ? "Saved key verified" : (result.error || "Could not verify saved key"), variant: result.success ? "success" : "error" });
        await refreshCatalog();
      } catch {
        toast({ title: "Could not verify saved key", variant: "error" });
      } finally {
        setSavingKeys((prev) => { const next = new Set(prev); next.delete(provider); return next; });
      }
      return;
    }

    const newKey = sanitizeApiKey(draftKey);
    if (!newKey) {
      toast({ title: "Enter a valid API key", variant: "error" });
      return;
    }

    setSavingKeys((prev) => new Set(prev).add(provider));
    // Never claim success until provider validation and account persistence finish.
    setApiKeys((prev) =>
      prev.map((k) =>
        k.provider === provider
          ? {
              ...k,
              status: "checking",
            }
          : k,
      ),
    );

    const selected = apiKeys.find((item) => item.provider === provider);
    const hint = selected?.providerHint || (provider === "general" ? undefined : provider);
    const result = await fetchDynamicModels(newKey, hint);
    const providerId =
      (result.provider && result.provider !== "unknown" ? result.provider : hint) ||
      selected?.detectedProvider;
    setApiKeys((prev) => prev.map((item) => item.provider === provider
      ? {
          ...item,
          status: result.validation === "valid" ? "checking" : result.validation,
          detectedProvider: providerId,
          providerHint: item.provider === "general" ? providerId : item.providerHint,
        }
      : item));
    if (result.validation === "invalid") {

      toast({ title: result.message || "This key was rejected by the provider", variant: "error" });
      setSavingKeys((prev) => {
        const next = new Set(prev);
        next.delete(provider);
        return next;
      });
      return;
    }

    const savedSlot = await saveKeyToAccount(provider, newKey, providerId);

    if (savedSlot) {
      await refreshCatalog();
      setApiKeys((prev) => prev.map((item) => {
        if (item.provider === savedSlot) {
          return {
            ...item,
            hasKey: true,
            status: result.validation === "valid" ? "connected" : result.validation,
            lastTested: new Date().toLocaleTimeString(),
            detectedProvider: providerId,
            providerHint: item.provider === "general" ? providerId : item.providerHint,
          };
        }
        if (provider === "general" && savedSlot !== "general" && item.provider === "general") {
          return {
            ...item,
            hasKey: false,
            status: "unset" as ConnectionStatus,
            detectedProvider: undefined,
            providerHint: undefined,
          };
        }
        return item;
      }));
      setEditingKey((prev) => { const next = { ...prev }; delete next[provider]; return next; });
      setSavedKeys((prev) => new Set([...prev, savedSlot]));
      const slotName = INITIAL_KEYS.find((item) => item.provider === savedSlot)?.name || "API";
      toast({
        title: savedSlot !== provider
          ? `This key was saved under ${slotName}`
          : result.validation === "valid"
            ? "API key verified and saved to your account"
            : "API key saved to your account",
        variant: "success",
      });
      setTimeout(() => {
        setSavedKeys((prev) => {
          const s = new Set(prev);
          s.delete(savedSlot);
          return s;
        });
      }, 2000);
    } else {
      setApiKeys((prev) => prev.map((item) => item.provider === provider
        ? {
            ...item,
            hasKey: Boolean(existing?.hasKey),
            status: existing?.hasKey ? "save_failed" : "unset",
          }
        : item));
    }
    setSavingKeys((prev) => {
      const next = new Set(prev);
      next.delete(provider);
      return next;
    });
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

      <div className={styles.consoleTabs} aria-label="Agent management sections">{(["agents", "keys", "usage"] as const).map(view => <button type="button" key={view} aria-pressed={sectionView === view} onClick={() => setSectionView(view)}>{view === "agents" ? "Agent configuration" : view === "keys" ? "API credentials" : "Usage & activity"}</button>)}</div>
      {sectionView === "usage" && <AgentActivity activeAgents={activeAgents}/>}
      {sectionView === "agents" && <>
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
          <span className={styles.sectionMeta}>{activeAgents} selected for generation</span>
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

        <div className={styles.consoleSearch}><input aria-label="Search agents" placeholder="Search by agent name or category" value={agentSearch} onChange={e => setAgentSearch(e.target.value)}/><button type="button" onClick={() => void refreshCatalog()} disabled={catalogLoading}><RefreshCcw size={14}/> Refresh models</button></div>
        <motion.div className={styles.agentGrid} variants={containerVariants}>
          <AnimatePresence>
            {filtered.filter(agent => [agent.name, agent.category, agent.description].some(value => value.toLowerCase().includes(agentSearch.toLowerCase()))).map((agent) => {
              const Icon = agent.icon;
              const models = availableModels;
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
                        aria-label={`Model for ${agent.name}`}
                        disabled={!agent.active || models.length === 0}
                      >
                        {models.length === 0 ? (
                          <option value="">Add an API key to load models</option>
                        ) : (
                          dynamicModels.map((model) => (
                            <option key={model.id} value={model.id}>
                              {model.name || model.id}
                            </option>
                          ))
                        )}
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

      </>}
      {sectionView === "keys" && <>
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
            Add an API key below to detect available models. Saving stores it on your
            account, not in this browser, so you can use it on any device
            after signing in. Agent dropdowns combine available platform models and models from your enabled personal keys.
          </p>
        </div>

        <div className={styles.keysList}>
          {apiKeys.map((keyEntry) => {
            const isExpanded = expandedKey === keyEntry.provider;
            const isVisible = visibleKeys.has(keyEntry.provider);
            const draft = editingKey[keyEntry.provider] ?? "";
            const isSaved = savedKeys.has(keyEntry.provider);
            const isSaving = savingKeys.has(keyEntry.provider);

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

                      {keyEntry.provider === "general" && (
                        keyEntry.status === "connected" || keyEntry.status === "verified"
                          ? (
                            <div className={styles.keyInput} aria-label="Detected API key provider">
                              {providerLabel(keyEntry.detectedProvider || keyEntry.providerHint)}
                            </div>
                          )
                          : (
                            <select
                              className={styles.keyInput}
                              aria-label="API key provider"
                              value={keyEntry.providerHint || keyEntry.detectedProvider || ""}
                              onChange={(event) => setApiKeys((prev) => prev.map((item) => item.provider === "general"
                                ? { ...item, providerHint: event.target.value || undefined, status: item.hasKey ? "unverified" : "unset" }
                                : item))}
                            >
                              {ANY_PROVIDER_OPTIONS.map((option) => (
                                <option key={option.id || "auto"} value={option.id}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          )
                      )}

                      <div className={styles.keyInputRow}>
                        <div className={styles.keyInputWrap}>
                          <Key size={14} className={styles.keyInputIcon} />
                          <input
                            type={isVisible ? "text" : "password"}
                            className={styles.keyInput}
                            placeholder={
                              keyEntry.hasKey ? "Saved key — paste a replacement" :
                              keyEntry.provider === "general"
                                ? "Paste any supported API key"
                                : keyEntry.provider === "anthropic"
                                  ? "sk-ant-..."
                                  : "AIza..."
                            }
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
                          disabled={isSaving}
                        >
                          {isSaving ? (
                            <><RefreshCcw size={14} className={styles.spinIcon} /> Verifying…</>
                          ) : isSaved ? (
                            <><CheckCircle2 size={14} /> Saved</>
                          ) : (
                            <><Save size={14} /> {keyEntry.hasKey && !draft ? "Verify" : "Save"}</>
                          )}
                        </button>
                      </div>

                      <div className={styles.keyActions}>
                        {(keyEntry.hasKey || draft.length > 0) && (
                          <button
                            type="button"
                            className={`${styles.keySecAction} ${styles.keyRemoveAction}`}
                            onClick={() => void handleKeyRemove(keyEntry.provider)}
                          >
                            <Trash2 size={12} /> Remove key
                          </button>
                        )}
                        <a
                          href={providerKeyUrl(
                            keyEntry.provider === "general"
                              ? keyEntry.providerHint || keyEntry.detectedProvider
                              : keyEntry.provider,
                          )}
                          className={styles.keySecAction}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink size={12} />
                          Get a key
                        </a>
                      </div>

                      {/* Models detected feedback — only for general key */}
                      {keyEntry.status === "connected" && dynamicModels.length > 0 && (
                        <p style={{ margin: "8px 0 0", fontSize: 12, color: "#10b981" }}>
                          ✓ {dynamicModels.length} models detected — available in all agent dropdowns
                        </p>
                      )}
                      {keyEntry.status === "connected" && dynamicModels.length === 0 && (
                        <p style={{ margin: "8px 0 0", fontSize: 12, color: "#f59e0b" }}>
                          ⚠ Key verified, but this provider returned no compatible text models.
                        </p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </motion.section>
      </>}
    </div>
  );
}
