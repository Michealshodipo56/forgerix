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
  Trash2,
} from "lucide-react";
import React, { useState, useCallback, useMemo, useEffect, useRef } from "react";

import { useToast } from "@/components/feedback/Toast";
import { useProjects } from "@/context/ProjectsContext";
import { useUsage } from "@/context/UsageContext";
import {
  providerForModel,
  type ModelProvider,
} from "@/lib/agentModels";
import { modelsApi } from "@/lib/api/models";
import { settingsApi } from "@/lib/api/settings";
import {
  activityPercent,
  buildActivitySlices,
  formatActivityCount,
} from "@/lib/activityStats";
import { CHART_PERIOD_LABELS, type ChartPeriod } from "@/lib/tier";
import {
  buildChartSvg,
  buildPerformanceSeries,
  formatTokenCount,
} from "@/lib/usageStats";

import styles from "./page.module.css";

// ── Types ─────────────────────────────────────────────────────────────────────
type KeyProvider = Exclude<ModelProvider, "evomap"> | "general";
type ConnectionStatus = "checking" | "verified" | "connected" | "save_failed" | "invalid" | "unverified" | "unset";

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
  key: string;
  status: ConnectionStatus;
  lastTested?: string;
  providerHint?: string;
  detectedProvider?: string;
}

const AGENTS_STORAGE_KEY = "promptforge_agent_configs";
const KEYS_STORAGE_KEY = "promptforge_api_keys";
const AVAILABLE_MODELS_STORAGE_KEY = "promptforge_available_models";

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

const INITIAL_KEYS: ApiKey[] = [
  {
    provider: "general",
    name: "General Key",
    logoColor: "#f43f5e",
    description: "Use a supported provider's API key. Choose its provider below if the key format cannot be detected safely.",
    key: "",
    status: "unset",
  },
  {
    provider: "openai",
    name: "OpenAI",
    logoColor: "#10a37f",
    description: "Unlocks GPT models in agent selects when connected.",
    key: "",
    status: "unset",
  },
  {
    provider: "anthropic",
    name: "Anthropic",
    logoColor: "#d97706",
    description: "Unlocks Claude models in agent selects when connected.",
    key: "",
    status: "unset",
  },
  {
    provider: "google",
    name: "Google AI",
    logoColor: "#4285f4",
    description: "Unlocks Gemini models in agent selects when connected.",
    key: "",
    status: "unset",
  },
];

const CATEGORIES = ["Planning", "Architecture", "Implementation", "Quality", "Infrastructure"];
const PERIODS: ChartPeriod[] = ["week", "month", "year"];

function loadPersistedAgents(): AgentConfig[] {
  try {
    const raw = localStorage.getItem(AGENTS_STORAGE_KEY);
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

function persistAgents(agents: AgentConfig[]) {
  try {
    localStorage.setItem(
      AGENTS_STORAGE_KEY,
      JSON.stringify(
        agents.map(({ id, model, active, provider }) => ({ id, model, active, provider })),
      ),
    );
  } catch {
    /* ignore */
  }
}

function loadPersistedKeys(): ApiKey[] {
  try {
    const raw = localStorage.getItem(KEYS_STORAGE_KEY);
    if (!raw) return INITIAL_KEYS;
    const saved = JSON.parse(raw) as Partial<ApiKey>[];
    return INITIAL_KEYS.map((key) => {
      const match = saved.find((s) => s.provider === key.provider);
      if (!match) return key;
      const value = match.key ?? "";
      return {
        ...key,
        key: value,
        status: value.length > 0 ? match.status || "connected" : "unset",
        lastTested: match.lastTested,
        providerHint: match.providerHint,
        detectedProvider: match.detectedProvider,
      };
    });
  } catch {
    return INITIAL_KEYS;
  }
}

function persistKeys(keys: ApiKey[]) {
  try {
    localStorage.setItem(KEYS_STORAGE_KEY, JSON.stringify(keys));
  } catch {
    /* ignore */
  }
}

function persistAvailableModels(models: string[]) {
  try {
    localStorage.setItem(AVAILABLE_MODELS_STORAGE_KEY, JSON.stringify(models));
  } catch { /* ignore */ }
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
function StatusPill({ status }: { status: ConnectionStatus }) {
  const map = {
    checking: { label: "Checking key…", className: styles.statusChecking, Icon: RefreshCcw },
    verified: { label: "Key verified", className: styles.statusVerified, Icon: CheckCircle2 },
    connected: { label: "Connected", className: styles.statusConnected, Icon: CheckCircle2 },
    save_failed: { label: "Not saved", className: styles.statusInvalid, Icon: XCircle },
    invalid: { label: "Invalid key", className: styles.statusInvalid, Icon: XCircle },
    unverified: { label: "Not verified", className: styles.statusUnset, Icon: AlertCircle },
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
  const { toast } = useToast();
  const { projects, isLoaded } = useProjects();
  const {
    tokensUsed,
    tokensLimit,
    tokensRemaining,
    usagePercent,
    planName,
    resetDateLabel,
    daily,
    isLoaded: usageLoaded,
  } = useUsage();

  const [agents, setAgents] = useState<AgentConfig[]>(INITIAL_AGENTS);
  const [apiKeys, setApiKeys] = useState<ApiKey[]>(INITIAL_KEYS);
  const [hydrated, setHydrated] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [expandedKey, setExpandedKey] = useState<KeyProvider | null>(null);
  const [visibleKeys, setVisibleKeys] = useState<Set<KeyProvider>>(new Set());
  const [editingKey, setEditingKey] = useState<Partial<Record<KeyProvider, string>>>({});
  const [chartPeriod, setChartPeriod] = useState<ChartPeriod>("week");
  const [periodOpen, setPeriodOpen] = useState(false);
  const periodRef = useRef<HTMLDivElement>(null);
  const [savedKeys, setSavedKeys] = useState<Set<KeyProvider>>(new Set());
  const [activeSlice, setActiveSlice] = useState<string | null>(null);
  const [dynamicModels, setDynamicModels] = useState<string[]>([]);
  const [savingKeys, setSavingKeys] = useState<Set<KeyProvider>>(new Set());

  const fetchDynamicModels = useCallback(async (
    key: string,
    provider?: string,
  ): Promise<{ validation: "valid" | "invalid" | "unverified"; provider?: string; message?: string }> => {
    try {
      const data = await modelsApi.detect(key, provider);
      if (data.validation === "valid") {
        const fetchedModels = data.models.map((m) => m.id);
        setDynamicModels(fetchedModels);
        persistAvailableModels(fetchedModels);
      }
      return { validation: data.validation || "unverified", provider: data.provider, message: data.message };
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : "Could not verify this key right now. Check your connection or API server.";
      return { validation: "unverified", message: msg };
    }
  }, []);

  /**
   * Push a saved Agents-page key into the backend user_ai_providers table,
   * which is what resolveAiProvider() (naming/prompts routes) actually
   * reads — the Agents page previously only wrote to localStorage, so a
   * key saved here never powered those AI features. Non-fatal: the local
   * key still works for model detection here even if this sync fails.
   */
  const syncKeyToBackend = useCallback(
    async (provider: KeyProvider, apiKey: string, detectedProvider?: string) => {
      const providerId = provider === "general" ? detectedProvider : provider;
      if (!providerId || providerId === "unknown") {
        if (apiKey.length > 0) {
          toast({
            title: "Could not detect provider for this key — not saved for use elsewhere",
            variant: "error",
          });
        }
        return false;
      }

      try {
        const { data: existing } = await settingsApi.getAIProviders();
        const match = existing.filter((p) => p.providerId === providerId);

        if (apiKey.length === 0) {
          for (const m of match) {
            await settingsApi.deleteAIProvider(m.id);
          }
          return;
        }

        const providerName =
          apiKeys.find((k) => k.provider === provider)?.name || providerId;

        if (match.length > 0) {
          for (const m of match) {
            await settingsApi.updateAIProvider(m.id, {
              apiKey,
              isEnabled: true,
              isDefault: true,
              configuration: {
                ...m.configuration,
                source: provider,
                detectedProvider: providerId,
              },
            });
          }
        } else {
          await settingsApi.createAIProvider({
            providerId,
            providerName,
            apiKey,
            isEnabled: true,
            isDefault: true,
            configuration: { source: provider, detectedProvider: providerId },
          });
        }
        return true;
      } catch (syncErr) {
        console.warn("Backend provider sync error:", syncErr);
        toast({
          title: "Failed to sync key to your account. Check connection to server.",
          variant: "error",
        });
        return false;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [apiKeys],
  );

  const generalProviderHint = apiKeys.find((item) => item.provider === "general")?.providerHint;

  useEffect(() => {
    const hydrate = async () => {
      let keys = loadPersistedKeys();
      setAgents(loadPersistedAgents());

      // The encrypted backend record is the account-wide source of truth. Local
      // storage is retained only as a fast same-browser fallback while offline.
      try {
        const { data: providers } = await settingsApi.getAIProviders();
        const enabled = providers.filter((item) => item.isEnabled && item.apiKey);
        keys = INITIAL_KEYS.map((entry) => {
            const match = enabled.find((item) =>
              entry.provider === "general"
                ? item.configuration?.source === "general" ||
                  (!enabled.some((candidate) => candidate.configuration?.source === "general") && item.isDefault)
                : item.providerId === entry.provider && item.configuration?.source !== "general",
            );
            if (!match?.apiKey) return entry;
            return {
              ...entry,
              key: match.apiKey,
              status: "checking" as ConnectionStatus,
              providerHint: entry.provider === "general" ? match.providerId : undefined,
              detectedProvider: match.providerId,
            };
          });
        // This also clears a stale browser copy when the user removed the key
        // from their account on another device.
        persistKeys(keys);
      } catch {
        // Offline startup can still use the last locally cached account state.
      }
      setApiKeys(keys);

      // Only models from the user's saved API key — never free-tier / server templates
      const generalKey = keys.find((k) => k.provider === "general" && k.key.length > 0);
      const providerKey = keys.find(
        (k) => k.provider !== "general" && k.key.length > 0,
      );
      const keyToDetect = generalKey || providerKey;

      if (keyToDetect) {
        const result = await fetchDynamicModels(keyToDetect.key, keyToDetect.providerHint || (keyToDetect.provider === "general" ? undefined : keyToDetect.provider));
        setApiKeys((prev) => prev.map((item) => item.provider === keyToDetect.provider
          ? { ...item, status: result.validation === "valid" ? "connected" : result.validation, detectedProvider: result.provider }
          : item));
        if (result.validation !== "valid") {
          setDynamicModels([]);
          persistAvailableModels([]);
        }
      } else {
        setDynamicModels([]);
        persistAvailableModels([]);
      }

      setHydrated(true);
    };
    void hydrate();
  }, [fetchDynamicModels]);

  // Give immediate, honest feedback after a General Key is pasted. Detection is
  // debounced so typing never flashes an "Invalid" state between keystrokes.
  useEffect(() => {
    if (!hydrated) return;
    const draft = editingKey.general?.trim();
    if (!draft) return;
    setApiKeys((prev) => prev.map((item) => item.provider === "general"
      ? { ...item, status: "checking" }
      : item));
    const timeout = window.setTimeout(() => {
      void (async () => {
        const result = await fetchDynamicModels(draft, generalProviderHint);
        setApiKeys((prev) => prev.map((item) => item.provider === "general"
          ? { ...item, status: result.validation === "valid" ? "verified" : result.validation, detectedProvider: result.provider }
          : item));
      })();
    }, 650);
    return () => window.clearTimeout(timeout);
  }, [editingKey.general, hydrated, fetchDynamicModels, generalProviderHint]);

  useEffect(() => {
    if (!hydrated) return;
    persistAgents(agents);
  }, [agents, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    persistKeys(apiKeys);
  }, [apiKeys, hydrated]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!periodRef.current?.contains(e.target as Node)) setPeriodOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const availableModels = useMemo(() => dynamicModels, [dynamicModels]);

  // Clamp agent models to detected key models only
  useEffect(() => {
    if (!hydrated) return;
    setAgents((prev) => {
      let changed = false;
      const fallback = availableModels[0] ?? "";
      const next = prev.map((a) => {
        if (!a.model && !fallback) return a;
        if (availableModels.length === 0) {
          if (!a.model) return a;
          changed = true;
          return { ...a, model: "", provider: "evomap" as ModelProvider };
        }
        if (availableModels.includes(a.model)) return a;
        changed = true;
        return {
          ...a,
          model: fallback,
          provider: providerForModel(fallback),
        };
      });
      return changed ? next : prev;
    });
  }, [availableModels, hydrated]);

  const { slices: activitySlices, total: activityTotal } = useMemo(
    () => buildActivitySlices(projects),
    [projects],
  );

  const donutGeometry = useMemo(() => {
    const radius = 60;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    return activitySlices.map((slice) => {
      const fraction = activityTotal > 0 ? slice.count / activityTotal : 0;
      const length = fraction * circumference;
      const segment = {
        ...slice,
        percent: activityPercent(slice.count, activityTotal),
        dashArray: `${length} ${circumference}`,
        dashOffset: -offset,
        circumference,
      };
      offset += length;
      return segment;
    });
  }, [activitySlices, activityTotal]);

  const chartPoints = useMemo(
    () => buildPerformanceSeries(daily, chartPeriod),
    [daily, chartPeriod],
  );
  const chartSvg = useMemo(
    () => buildChartSvg(chartPoints, chartPeriod),
    [chartPoints, chartPeriod],
  );

  const pct = usagePercent;
  const activeAgents = agents.filter((a) => a.active).length;
  const resetDate = resetDateLabel;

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
        a.id === id ? { ...a, model, provider: providerForModel(model) } : a,
      ),
    );
  }, []);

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
    const providerId = provider === "general" ? existingEntry?.detectedProvider : provider;

    setEditingKey((prev) => {
      const copy = { ...prev };
      delete copy[provider];
      return copy;
    });

    const updatedKeys = apiKeys.map((k) =>
      k.provider === provider
        ? {
            ...k,
            key: "",
            status: "unset" as ConnectionStatus,
            lastTested: undefined,
            detectedProvider: undefined,
            providerHint: undefined,
          }
        : k,
    );
    setApiKeys(updatedKeys);
    persistKeys(updatedKeys);

    const remainingKey = updatedKeys.find((k) => k.key.length > 0);
    if (remainingKey) {
      const result = await fetchDynamicModels(
        remainingKey.key,
        remainingKey.providerHint || (remainingKey.provider === "general" ? undefined : remainingKey.provider)
      );
      setApiKeys((prev) =>
        prev.map((item) =>
          item.provider === remainingKey.provider
            ? { ...item, status: result.validation === "valid" ? "connected" : result.validation, detectedProvider: result.provider }
            : item
        )
      );
    } else {
      setDynamicModels([]);
      persistAvailableModels([]);
    }

    if (providerId && providerId !== "unknown") {
      try {
        const { data: existing } = await settingsApi.getAIProviders();
        const matches = existing.filter((p) => p.providerId === providerId);
        for (const match of matches) {
          await settingsApi.deleteAIProvider(match.id);
        }
      } catch {
        /* ignore non-fatal backend sync errors */
      }
    }

    toast({ title: `${existingEntry?.name || "API"} key removed`, variant: "success" });
  };

  const handleKeySave = async (provider: KeyProvider) => {
    const draftKey = editingKey[provider];
    const existingKey = apiKeys.find((key) => key.provider === provider)?.key ?? "";

    // If user explicitly cleared out the input box:
    if (draftKey !== undefined && draftKey.trim() === "") {
      if (existingKey) {
        await handleKeyRemove(provider);
        return;
      } else {
        toast({ title: "Enter an API key before saving", variant: "error" });
        return;
      }
    }

    const newKey = (draftKey ?? existingKey).trim();
    if (!newKey) {
      toast({ title: "Enter an API key before saving", variant: "error" });
      return;
    }
    
    setSavingKeys((prev) => new Set(prev).add(provider));
    // Never claim success until provider validation and account persistence finish.
    setApiKeys((prev) =>
      prev.map((k) =>
        k.provider === provider
          ? {
              ...k,
              key: newKey,
              status: "checking",
            }
          : k,
      ),
    );

    const selected = apiKeys.find((item) => item.provider === provider);
    const result = await fetchDynamicModels(newKey, selected?.providerHint || (provider === "general" ? undefined : provider));
    setApiKeys((prev) => prev.map((item) => item.provider === provider
      ? { ...item, status: result.validation === "valid" ? "checking" : result.validation, detectedProvider: result.provider }
      : item));
    if (result.validation !== "valid") {
      setDynamicModels([]);
      persistAvailableModels([]);
      toast({ title: result.message || "Could not verify this key", variant: result.validation === "invalid" ? "error" : "default" });
    }
    let synced = false;
    if (result.validation === "valid" && result.provider && result.provider !== "unknown") {
      synced = await syncKeyToBackend(provider, newKey, result.provider);
    }

    if (synced) {
      setApiKeys((prev) => prev.map((item) => item.provider === provider
        ? { ...item, key: newKey, status: "connected", lastTested: new Date().toLocaleTimeString() }
        : item));
      setEditingKey((prev) => ({ ...prev, [provider]: newKey }));
      setSavedKeys((prev) => new Set([...prev, provider]));
      toast({ title: "API key verified and saved to your account", variant: "success" });
      setTimeout(() => {
        setSavedKeys((prev) => {
          const s = new Set(prev);
          s.delete(provider);
          return s;
        });
      }, 2000);
    } else if (result.validation === "valid") {
      setApiKeys((prev) => prev.map((item) => item.provider === provider
        ? { ...item, status: "save_failed" }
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

      {/* ── Top Charts Grid ────────────────────────────────────────────── */}
      <motion.div
        className={styles.topChartsGrid}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Card 1: Performance Overview */}
        <motion.div className={styles.performanceCard} variants={itemVariants}>
          <div className={styles.perfHeader}>
            <p className={styles.perfLabel}>Performance Overview</p>
            <div className={styles.perfPeriodWrap} ref={periodRef}>
              <button
                type="button"
                className={styles.perfPeriodPicker}
                onClick={() => setPeriodOpen((o) => !o)}
                aria-haspopup="listbox"
                aria-expanded={periodOpen}
              >
                <span>{CHART_PERIOD_LABELS[chartPeriod]}</span>
                <ChevronDown size={14} />
              </button>
              {periodOpen && (
                <ul className={styles.perfPeriodMenu} role="listbox">
                  {PERIODS.map((p) => (
                    <li key={p}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={chartPeriod === p}
                        className={`${styles.perfPeriodOption} ${
                          chartPeriod === p ? styles.perfPeriodOptionActive : ""
                        }`}
                        onClick={() => {
                          setChartPeriod(p);
                          setPeriodOpen(false);
                        }}
                      >
                        {CHART_PERIOD_LABELS[p]}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div className={styles.perfLegends}>
            <div className={styles.perfLegendItem}>
              <span className={styles.perfDotGreen} />
              <span className={styles.perfLegendLabel}>Tasks Completed</span>
            </div>
            <div className={styles.perfLegendItem}>
              <span className={styles.perfDotBlue} />
              <span className={styles.perfLegendLabel}>Token Consumption</span>
            </div>
          </div>

          <div className={styles.perfChartSvgWrap}>
            <svg viewBox="0 0 1000 240" preserveAspectRatio="none" className={styles.perfChartSvg}>
              <defs>
                <linearGradient id="blueAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="greenAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.15" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {[40, 90, 140, 190, 240].map((y) => (
                <line key={y} x1="50" y1={y} x2="950" y2={y} stroke="rgba(10,10,10,0.05)" strokeWidth="1" />
              ))}

              {/* Left axis = tokens */}
              {chartSvg.leftAxis.map((label, i) => (
                <text
                  key={`l-${i}`}
                  x="40"
                  y={[45, 95, 145, 195, 240][i]}
                  textAnchor="end"
                  className={styles.axisLabel}
                >
                  {label}
                </text>
              ))}

              {/* Right axis = tasks */}
              {chartSvg.rightAxis.map((label, i) => (
                <text
                  key={`r-${i}`}
                  x="960"
                  y={[45, 95, 145, 195, 240][i]}
                  textAnchor="start"
                  className={styles.axisLabel}
                >
                  {label}
                </text>
              ))}

              {chartSvg.taskArea && (
                <path
                  d={chartSvg.taskArea}
                  fill="url(#greenAreaGrad)"
                  className={styles.perfAreaGreen}
                />
              )}
              <path
                d={chartSvg.taskPath}
                fill="none"
                stroke="#10b981"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.perfLineGreen}
              />
              {chartSvg.taskDots.map((pt, i) => (
                <circle
                  key={`tg-${i}`}
                  cx={pt.x}
                  cy={pt.y}
                  r="5"
                  fill="#10b981"
                  stroke="#ffffff"
                  strokeWidth="2"
                  className={styles.perfDot}
                  style={{ animationDelay: `${i * 0.1 + 0.5}s` }}
                />
              ))}

              {chartSvg.tokenArea && (
                <path
                  d={chartSvg.tokenArea}
                  fill="url(#blueAreaGrad)"
                  className={styles.perfAreaBlue}
                />
              )}
              <path
                d={chartSvg.tokenPath}
                fill="none"
                stroke="#4f46e5"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.perfLineBlue}
              />
              {chartSvg.tokenDots.map((pt, i) => (
                <circle
                  key={`tb-${i}`}
                  cx={pt.x}
                  cy={pt.y}
                  r="5"
                  fill="#4f46e5"
                  stroke="#ffffff"
                  strokeWidth="2"
                  className={styles.perfDot}
                  style={{ animationDelay: `${i * 0.1 + 0.5}s` }}
                />
              ))}
            </svg>
          </div>

          <div className={styles.perfXAxis}>
            {chartSvg.labels.map((l, i) => (
              <span key={`${l}-${i}`} className={styles.perfXLabel}>{l}</span>
            ))}
          </div>
        </motion.div>

        {/* Card 2: Workspace activity (Donut) */}
        <motion.div className={styles.donutCard} variants={itemVariants}>
          <div className={styles.perfHeader}>
            <p className={styles.perfLabel}>Workspace activity</p>
          </div>

          <div className={styles.donutContent}>
            <div className={styles.donutChartWrap}>
              <svg
                viewBox="0 0 160 160"
                className={styles.donutSvg}
                role="img"
                aria-label={`Workspace activity total ${formatActivityCount(activityTotal)}`}
              >
                {/* Default track — always visible */}
                <circle
                  cx="80"
                  cy="80"
                  r="60"
                  fill="none"
                  stroke="#c7d2fe"
                  strokeWidth="24"
                  className={styles.donutTrack}
                />
                {isLoaded && activityTotal === 0 && (
                  <circle
                    cx="80"
                    cy="80"
                    r="60"
                    fill="none"
                    stroke="#818cf8"
                    strokeWidth="24"
                    className={styles.donutDefaultRing}
                  />
                )}
                {isLoaded &&
                  activityTotal > 0 &&
                  donutGeometry.map((seg) => (
                    <circle
                      key={seg.id}
                      cx="80"
                      cy="80"
                      r="60"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={activeSlice === seg.id ? 28 : 24}
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      strokeLinecap="butt"
                      className={`${styles.donutSegment} ${
                        activeSlice && activeSlice !== seg.id
                          ? styles.donutSegmentDim
                          : ""
                      }`}
                      onMouseEnter={() => setActiveSlice(seg.id)}
                      onMouseLeave={() => setActiveSlice(null)}
                      onFocus={() => setActiveSlice(seg.id)}
                      onBlur={() => setActiveSlice(null)}
                      tabIndex={0}
                      aria-label={`${seg.label}: ${formatActivityCount(seg.count)} (${seg.percent}%)`}
                    />
                  ))}
              </svg>
              <div className={styles.donutCenterLabel}>
                <span className={styles.donutTotal}>
                  {isLoaded ? formatActivityCount(activityTotal) : "—"}
                </span>
                <span className={styles.donutTotalLabel}>Total</span>
              </div>
            </div>

            <div className={styles.donutLegend}>
              {donutGeometry.map((item) => (
                <div
                  key={item.id}
                  className={`${styles.donutLegendItem} ${
                    activeSlice === item.id ? styles.donutLegendItemActive : ""
                  }`}
                  onMouseEnter={() => setActiveSlice(item.id)}
                  onMouseLeave={() => setActiveSlice(null)}
                >
                  <div className={styles.donutLegendLeft}>
                    <span
                      className={styles.donutLegendDot}
                      style={{ background: item.color }}
                    />
                    <span className={styles.donutLegendLabel}>{item.label}</span>
                  </div>
                  <span className={styles.donutLegendVal}>
                    {isLoaded
                      ? activityTotal > 0
                        ? `${item.percent}%`
                        : "0%"
                      : "—"}
                    <span className={styles.donutLegendCount}>
                      {isLoaded ? formatActivityCount(item.count) : ""}
                    </span>
                  </span>
                </div>
              ))}
              {isLoaded && activityTotal === 0 && (
                <p className={styles.donutEmptyHint}>
                  Create a project to see live activity here.
                </p>
              )}
            </div>
          </div>
        </motion.div>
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
              <span className={styles.statBadge}>
                {usageLoaded ? `${pct}% of plan` : "…"}
              </span>
            </div>
            <div className={styles.statValueRow}>
              <span className={styles.statValue}>
                {usageLoaded ? formatTokenCount(tokensUsed) : "—"}
              </span>
              <span className={styles.statMeta}>
                of {formatTokenCount(tokensLimit)} tokens
              </span>
            </div>
            <div className={styles.usageBar}>
              <motion.div
                className={styles.usageBarFill}
                initial={{ width: 0 }}
                animate={{ width: `${usageLoaded ? pct : 0}%` }}
                transition={{ duration: 1.2, ease: "easeOut", delay: 0.3 }}
              />
            </div>
            <div className={styles.usageBarLabels}>
              <span>0</span>
              <span>{formatTokenCount(tokensLimit)}</span>
            </div>
          </motion.div>

          <motion.div className={styles.statCard} variants={itemVariants}>
            <div className={styles.statHeader}>
              <span className={styles.statLabel}>Remaining</span>
            </div>
            <span className={styles.statValue}>
              {usageLoaded ? formatTokenCount(tokensRemaining) : "—"}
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
            <span className={styles.statValue} style={{ fontSize: 18 }}>{planName}</span>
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

        <motion.div className={styles.agentGrid} variants={containerVariants}>
          <AnimatePresence>
            {filtered.map((agent) => {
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
                        disabled={!agent.active || models.length === 0}
                      >
                        {models.length === 0 ? (
                          <option value="">Add an API key to load models</option>
                        ) : (
                          models.map((m) => (
                            <option key={m} value={m}>{m}</option>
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
            Add an API key below to detect available models. Agent dropdowns only show
            models returned for that key — no built-in templates. Saved keys are encrypted
            on your account, restored on your other devices, and never logged.
          </p>
        </div>

        <div className={styles.keysList}>
          {apiKeys.map((keyEntry) => {
            const isExpanded = expandedKey === keyEntry.provider;
            const isVisible = visibleKeys.has(keyEntry.provider);
            const draft = editingKey[keyEntry.provider] ?? keyEntry.key;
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
                        <select
                          className={styles.keyInput}
                          aria-label="API key provider"
                          value={keyEntry.providerHint || ""}
                          onChange={(event) => setApiKeys((prev) => prev.map((item) => item.provider === "general"
                            ? { ...item, providerHint: event.target.value || undefined, status: item.key ? "unverified" : "unset" }
                            : item))}
                        >
                          <option value="">Auto-detect provider</option>
                          <option value="openrouter">OpenRouter</option>
                          <option value="openai">OpenAI</option>
                          <option value="anthropic">Anthropic</option>
                          <option value="google">Google Gemini</option>
                          <option value="groq">Groq</option>
                          <option value="deepseek">DeepSeek</option>
                          <option value="agentrouter">AgentRouter (.org)</option>
                          <option value="evomap">EvoMap</option>
                        </select>
                      )}

                      <div className={styles.keyInputRow}>
                        <div className={styles.keyInputWrap}>
                          <Key size={14} className={styles.keyInputIcon} />
                          <input
                            type={isVisible ? "text" : "password"}
                            className={styles.keyInput}
                            placeholder={
                              keyEntry.provider === "general"
                                ? "Paste a key from the selected provider"
                                : `sk-... (${keyEntry.name} API key)`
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
                            <><Save size={14} /> Save</>
                          )}
                        </button>
                      </div>

                      <div className={styles.keyActions}>
                        {(keyEntry.key.length > 0 || draft.length > 0) && (
                          <button
                            type="button"
                            className={`${styles.keySecAction} ${styles.keyRemoveAction}`}
                            onClick={() => void handleKeyRemove(keyEntry.provider)}
                          >
                            <Trash2 size={12} /> Remove key
                          </button>
                        )}
                        {draft && (
                          <button
                            type="button"
                            className={styles.keySecAction}
                            onClick={() => {
                              void navigator.clipboard.writeText(draft);
                              toast({ title: "API key copied to clipboard", variant: "success" });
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
                              : keyEntry.provider === "google"
                              ? "https://aistudio.google.com/app/apikey"
                              : "https://openrouter.ai/keys"
                          }
                          className={styles.keySecAction}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink size={12} />
                          {keyEntry.provider === "general" ? "Get a key" : "Get key"}
                        </a>
                      </div>

                      {/* Models detected feedback — only for general key */}
                      {keyEntry.provider === "general" && dynamicModels.length > 0 && (
                        <p style={{ margin: "8px 0 0", fontSize: 12, color: "#10b981" }}>
                          ✓ {dynamicModels.length} models detected — available in all agent dropdowns
                        </p>
                      )}
                      {keyEntry.provider === "general" && keyEntry.status === "connected" && dynamicModels.length === 0 && (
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
    </div>
  );
}
