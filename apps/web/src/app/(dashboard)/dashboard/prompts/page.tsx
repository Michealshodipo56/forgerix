"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  FileText,
  Trash2,
  RotateCw,
  ChevronDown,
  Copy,
  Check,
  Bookmark,
  Share2,
  Lightbulb,
  CheckCircle2,
  Wand2,
  Loader2,
  X,
  Download,
} from "lucide-react";
import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";

import { useToast } from "@/components/feedback/Toast";
import { useUsage } from "@/context/UsageContext";
import { modelsApi } from "@/lib/api/models";
import { promptsApi } from "@/lib/api/prompts";
import { estimateTokensFromText } from "@/lib/usageStats";

import styles from "./page.module.css";

// Persisted store of saved (bookmarked) enhanced prompts
const SAVED_PROMPTS_KEY = "promptforge_saved_prompts";
const KEYS_STORAGE_KEY = "promptforge_api_keys";
const AVAILABLE_MODELS_STORAGE_KEY = "promptforge_available_models";

interface SavedPrompt {
  id: string;
  original: string;
  enhanced: string;
  model: string;
  level: string;
  creativity: number;
  qualityScore: number;
  createdAt: string;
}

/** Load saved prompts from localStorage (safe against missing/corrupt data). */
function loadSavedPrompts(): SavedPrompt[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SAVED_PROMPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedPrompt[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Persist saved prompts to localStorage. */
function persistSavedPrompts(prompts: SavedPrompt[]) {
  try {
    localStorage.setItem(SAVED_PROMPTS_KEY, JSON.stringify(prompts));
  } catch {
    /* storage unavailable — skip */
  }
}

/** Read the user's pasted API key from Agents page storage. */
function loadUserApiKey(): { key: string; provider?: string } | null {
  try {
    const raw = localStorage.getItem(KEYS_STORAGE_KEY);
    if (!raw) return null;
    const keys = JSON.parse(raw) as Array<{ provider: string; key?: string; providerHint?: string; detectedProvider?: string }>;
    if (!Array.isArray(keys)) return null;
    const general = keys.find((k) => k.provider === "general" && (k.key?.length ?? 0) > 0);
    const other = keys.find((k) => k.provider !== "general" && (k.key?.length ?? 0) > 0);
    const selected = general || other;
    return selected?.key
      ? { key: selected.key, provider: selected.provider === "general" ? selected.providerHint || selected.detectedProvider : selected.provider }
      : null;
  } catch {
    return null;
  }
}

function loadCachedModels(): string[] {
  try {
    const raw = localStorage.getItem(AVAILABLE_MODELS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((m): m is string => typeof m === "string") : [];
  } catch {
    return [];
  }
}

function persistAvailableModels(models: string[]) {
  try {
    localStorage.setItem(AVAILABLE_MODELS_STORAGE_KEY, JSON.stringify(models));
  } catch {
    /* ignore */
  }
}

// Example prompt batches for rotation
const EXAMPLE_BATCHES = [
  [
    "Write a blog post about AI",
    "Create a product description",
    "Generate email copy for newsletter",
  ],
  [
    "Design a REST API schema for e-commerce",
    "Write a system prompt for a coding assistant",
    "Create a pitch deck structure for SaaS",
  ],
  [
    "Summarize technical whitepaper for executives",
    "Generate SQL query for cohort retention",
    "Draft user onboarding email sequence",
  ],
];

const DEFAULT_CHECKLIST = [
  "Clarifying intent",
  "Adding context",
  "Structuring output",
  "Improving clarity",
  "Optimizing for models",
];

export default function PromptsPage() {
  const { recordUsage } = useUsage();
  const { showToast } = useToast();

  const [promptInput, setPromptInput] = useState("");
  const [currentBatchIdx, setCurrentBatchIdx] = useState(0);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [selectedModel, setSelectedModel] = useState("");
  const [modelsLoading, setModelsLoading] = useState(true);
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  const [enhancementLevel, setEnhancementLevel] = useState<"Standard" | "Detailed" | "Advanced">("Standard");
  const [creativity, setCreativity] = useState(40);
  
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [enhancedOutput, setEnhancedOutput] = useState<string | null>(null);
  const [qualityScore, setQualityScore] = useState<number | null>(null);
  const [improvementsApplied, setImprovementsApplied] = useState<string[]>([]);
  const [assumptions, setAssumptions] = useState<string[]>([]);

  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [tipsModalOpen, setTipsModalOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const modelRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  // Close the model dropdown and export menu on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!modelRef.current?.contains(e.target as Node)) setModelDropdownOpen(false);
      if (!exportRef.current?.contains(e.target as Node)) setExportMenuOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // Load models from the user's pasted API key (same source as Agents page)
  useEffect(() => {
    let cancelled = false;

    const hydrateModels = async () => {
      setModelsLoading(true);

      const cached = loadCachedModels();
      if (cached.length > 0 && !cancelled) {
        setAvailableModels(cached);
        setSelectedModel((prev) => (prev && cached.includes(prev) ? prev : cached[0]));
      }

      const apiKey = loadUserApiKey();
      if (!apiKey) {
        if (!cancelled) {
          setAvailableModels([]);
          setSelectedModel("");
          persistAvailableModels([]);
          setModelsLoading(false);
        }
        return;
      }

      try {
        const result = await modelsApi.detect(apiKey.key, apiKey.provider);
        const models = (result.models ?? [])
          .map((m) => m.name || m.id)
          .filter((name): name is string => Boolean(name));

        if (cancelled) return;

        setAvailableModels(models);
        persistAvailableModels(models);
        setSelectedModel((prev) => (prev && models.includes(prev) ? prev : models[0] || ""));
      } catch {
        if (!cancelled && cached.length === 0) {
          setAvailableModels([]);
          setSelectedModel("");
        }
      } finally {
        if (!cancelled) setModelsLoading(false);
      }
    };

    void hydrateModels();
    return () => {
      cancelled = true;
    };
  }, []);

  // Cycle inspiration examples
  const handleRefreshExamples = () => {
    setCurrentBatchIdx((prev) => (prev + 1) % EXAMPLE_BATCHES.length);
  };

  // Click inspiration chip
  const handleSelectExample = (text: string) => {
    setPromptInput(text);
  };

  // Enhance prompt function — calls the Prompt Enhancer agent on the API.
  const handleEnhancePrompt = async () => {
    if (!promptInput.trim() || isEnhancing) return;

    if (!selectedModel) {
      showToast("Add an API key on Agents / API to load available models.", "error");
      return;
    }

    const rawText = promptInput.trim();

    setIsEnhancing(true);
    setEnhancedOutput(null);
    setQualityScore(null);
    setImprovementsApplied([]);
    setAssumptions([]);

    try {
      const { data } = await promptsApi.enhance({
        prompt: rawText,
        level: enhancementLevel,
        creativity,
        targetModel: selectedModel,
      });

      setEnhancedOutput(data.enhancedPrompt);
      setQualityScore(data.qualityScore);
      setImprovementsApplied(data.improvementsApplied);
      setAssumptions(data.assumptions);
      setSaved(false);

      // Reflect the "1 credit" cost in the account usage stats.
      recordUsage({
        tokens: estimateTokensFromText(rawText + data.enhancedPrompt),
        tasks: 1,
      });
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Failed to enhance prompt. Please try again.",
        "error",
      );
    } finally {
      setIsEnhancing(false);
    }
  };

  // Copy output to clipboard
  const handleCopyOutput = async () => {
    if (!enhancedOutput) return;
    try {
      await navigator.clipboard.writeText(enhancedOutput);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast("Couldn't copy to clipboard. Try selecting and copying manually.", "error");
    }
  };

  // Save (bookmark) the enhanced prompt to localStorage
  const handleSaveOutput = () => {
    if (!enhancedOutput || saved) return;

    const entry: SavedPrompt = {
      id: `${promptInput.length}-${enhancedOutput.length}-${qualityScore ?? 0}`,
      original: promptInput.trim(),
      enhanced: enhancedOutput,
      model: selectedModel,
      level: enhancementLevel,
      creativity,
      qualityScore: qualityScore ?? 0,
      createdAt: new Date().toISOString(),
    };

    const existing = loadSavedPrompts();
    // Avoid duplicating the exact same enhanced result.
    const deduped = existing.filter((p) => p.enhanced !== entry.enhanced);
    persistSavedPrompts([entry, ...deduped].slice(0, 100));

    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  // Export the enhanced prompt as a downloadable file
  const handleExport = (format: "markdown" | "text" | "json") => {
    if (!enhancedOutput) return;
    setExportMenuOpen(false);

    const stamp = new Date().toISOString().split("T")[0];
    let content = "";
    let mime = "text/plain";
    let ext = "txt";

    if (format === "json") {
      content = JSON.stringify(
        {
          original: promptInput.trim(),
          enhanced: enhancedOutput,
          model: selectedModel,
          level: enhancementLevel,
          creativity,
          qualityScore,
          exportedAt: new Date().toISOString(),
        },
        null,
        2,
      );
      mime = "application/json";
      ext = "json";
    } else if (format === "markdown") {
      content = `# Enhanced Prompt\n\n> Model: ${selectedModel} · Level: ${enhancementLevel} · Creativity: ${creativity}%\n\n## Original\n\n${promptInput.trim()}\n\n## Enhanced\n\n${enhancedOutput}\n`;
      mime = "text/markdown";
      ext = "md";
    } else {
      content = enhancedOutput;
      mime = "text/plain";
      ext = "txt";
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `promptforge-enhanced-${stamp}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className={styles.container}>

      {/* ── 1. Hero Header Banner Card ── */}
      <motion.div
        className={styles.heroBanner}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className={styles.heroContent}>
          <h1 className={styles.heroHeadline}>
            AI Prompt <span className={styles.highlightText}>Enhancer</span>
          </h1>
          <p className={styles.heroSubtitle}>
            Refine your ideas into clear, structured prompts that deliver better
            results from any AI model.
          </p>
        </div>

        <div className={styles.heroGraphicWrapper} aria-hidden>
          <svg
            viewBox="0 0 340 150"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={styles.heroSvgBg}
          >
            <defs>
              <radialGradient id="wandHaloGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#a855f7" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#5b42f3" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="wandPedestalGlass" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#e8e0ff" stopOpacity="0.4" />
              </linearGradient>
              <linearGradient id="wandBodyGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#7c3aed" />
                <stop offset="100%" stopColor="#5b42f3" />
              </linearGradient>
              <filter
                id="wandShadow"
                x="-40%"
                y="-40%"
                width="180%"
                height="180%"
              >
                <feDropShadow
                  dx="0"
                  dy="10"
                  stdDeviation="12"
                  floodColor="#5b42f3"
                  floodOpacity="0.35"
                />
              </filter>
            </defs>

            {/* Soft orbital rings */}
            <g className={styles.orbitRings} opacity="0.35">
              <ellipse
                cx="240"
                cy="72"
                rx="58"
                ry="22"
                stroke="rgba(91,66,243,0.45)"
                strokeWidth="1.25"
                fill="none"
              />
              <ellipse
                cx="240"
                cy="72"
                rx="72"
                ry="30"
                stroke="rgba(168,85,247,0.3)"
                strokeWidth="1"
                fill="none"
                strokeDasharray="4 6"
              />
            </g>

            {/* Glow + glass pedestal */}
            <ellipse
              cx="240"
              cy="110"
              rx="80"
              ry="16"
              fill="url(#wandHaloGlow)"
              filter="blur(8px)"
            />
            <ellipse
              cx="240"
              cy="104"
              rx="60"
              ry="12"
              fill="url(#wandPedestalGlass)"
              stroke="rgba(91,66,243,0.3)"
              strokeWidth="1.5"
            />
            <ellipse
              cx="240"
              cy="94"
              rx="42"
              ry="8"
              fill="#ffffff"
              fillOpacity="0.7"
              stroke="rgba(168,85,247,0.4)"
              strokeWidth="1.5"
            />

            {/* Floating wand */}
            <g className={styles.floatObject} filter="url(#wandShadow)">
              <g transform="translate(240, 62) rotate(-35)">
                <rect
                  x="-4"
                  y="-28"
                  width="8"
                  height="56"
                  rx="4"
                  fill="url(#wandBodyGrad)"
                />
                <circle cx="0" cy="-32" r="10" fill="#5b42f3" />
                <circle cx="0" cy="-32" r="5" fill="#ffffff" fillOpacity="0.95" />
                <rect
                  x="-3"
                  y="20"
                  width="6"
                  height="10"
                  rx="2"
                  fill="#312e81"
                  fillOpacity="0.55"
                />
              </g>
            </g>

            {/* Sparkles */}
            <g className={styles.sparkleA} fill="#7c3aed">
              <path d="M170 28 L171.5 32.5 L176 34 L171.5 35.5 L170 40 L168.5 35.5 L164 34 L168.5 32.5 Z" />
            </g>
            <g className={styles.sparkleB} fill="#a855f7">
              <path d="M308 42 L309.2 45.5 L312.5 46.8 L309.2 48 L308 51.5 L306.8 48 L303.5 46.8 L306.8 45.5 Z" />
            </g>
            <g className={styles.sparkleC} fill="#5b42f3">
              <path d="M286 88 L286.8 90.2 L289 91 L286.8 91.8 L286 94 L285.2 91.8 L283 91 L285.2 90.2 Z" />
            </g>
            <g className={styles.sparkleD} fill="#c4b5fd">
              <path d="M198 78 L198.7 80 L200.8 80.7 L198.7 81.4 L198 83.5 L197.3 81.4 L195.2 80.7 L197.3 80 Z" />
            </g>
          </svg>
        </div>
      </motion.div>

      {/* ── 2. "Your Original Prompt" Card ── */}
      <motion.div
        className={styles.originalPromptCard}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <div className={styles.cardHeaderRow}>
          <div className={styles.cardTitleBox}>
            <div className={styles.titleIconBadge}>
              <FileText size={16} />
            </div>
            <h2 className={styles.cardTitle}>Your Original Prompt</h2>
          </div>

          <button
            type="button"
            className={styles.tipsLinkBtn}
            onClick={() => setTipsModalOpen(true)}
          >
            <Lightbulb size={14} />
            <span>Tips for better prompts →</span>
          </button>
        </div>

        {/* Textarea Box */}
        <div className={styles.textareaBox}>
          <textarea
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder="Paste your rough prompt here... The more details you provide, the better we can enhance it."
            className={styles.mainTextarea}
            maxLength={4000}
          />

          <div className={styles.textareaFooter}>
            <span className={styles.charCounter}>{promptInput.length} / 4000</span>

            {promptInput.length > 0 && (
              <button
                type="button"
                className={styles.clearBtn}
                onClick={() => setPromptInput("")}
              >
                <Trash2 size={13} />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Need inspiration? Row */}
        <div className={styles.inspirationRow}>
          <span className={styles.inspirationLabel}>Need inspiration? Try an example</span>

          <div className={styles.chipsContainer}>
            {EXAMPLE_BATCHES[currentBatchIdx].map((ex) => (
              <button
                key={ex}
                type="button"
                className={styles.exampleChip}
                onClick={() => handleSelectExample(ex)}
              >
                <Sparkles size={13} style={{ color: "#5b42f3" }} />
                <span>{ex}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            className={styles.refreshChipsBtn}
            onClick={handleRefreshExamples}
          >
            <RotateCw size={13} />
            <span>Refresh examples</span>
          </button>
        </div>
      </motion.div>

      {/* ── 3. Controls Row (AI Model, Enhancement Level, Creativity, Action) ── */}
      <motion.div
        className={styles.controlsCard}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.15 }}
      >
        {/* Control 1: AI Model Selector */}
        <div className={styles.controlGroup}>
          <label className={styles.controlLabel}>AI Model</label>
          <div className={styles.selectWrapper} ref={modelRef}>
            <button
              type="button"
              className={styles.modelSelectBtn}
              onClick={() => {
                if (modelsLoading || availableModels.length === 0) return;
                setModelDropdownOpen(!modelDropdownOpen);
              }}
              disabled={modelsLoading || availableModels.length === 0}
              aria-haspopup="listbox"
              aria-expanded={modelDropdownOpen}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Wand2 size={14} color="#5b42f3" />
                <span>
                  {modelsLoading
                    ? "Loading models…"
                    : selectedModel || "No models available"}
                </span>
              </div>
              <ChevronDown size={14} color="#64748b" />
            </button>

            {!modelsLoading && availableModels.length === 0 && (
              <p className={styles.modelHint}>
                Paste an API key on{" "}
                <Link href="/dashboard/agents">Agents / API</Link> to load your models.
              </p>
            )}

            {modelDropdownOpen && availableModels.length > 0 && (
              <div className={styles.dropdownMenu} role="listbox">
                {availableModels.map((model) => (
                  <button
                    key={model}
                    type="button"
                    className={`${styles.dropdownOption} ${selectedModel === model ? styles.dropdownOptionActive : ""}`}
                    onClick={() => {
                      setSelectedModel(model);
                      setModelDropdownOpen(false);
                    }}
                  >
                    <span>{model}</span>
                    {selectedModel === model && <Check size={13} />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Control 2: Enhancement Level */}
        <div className={styles.controlGroup}>
          <label className={styles.controlLabel}>Enhancement Level</label>
          <div className={styles.levelPills}>
            {(["Standard", "Detailed", "Advanced"] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                className={`${styles.levelPill} ${enhancementLevel === lvl ? styles.levelPillActive : ""}`}
                onClick={() => setEnhancementLevel(lvl)}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Control 3: Creativity Slider */}
        <div className={styles.controlGroup}>
          <div className={styles.sliderHeaderRow}>
            <label className={styles.controlLabel}>Creativity</label>
            <span>{creativity}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={creativity}
            onChange={(e) => setCreativity(Number(e.target.value))}
            className={styles.rangeInput}
          />
          <div className={styles.sliderHeaderRow} style={{ marginTop: 2 }}>
            <span style={{ fontSize: 10 }}>Focused</span>
            <span style={{ fontSize: 10 }}>Creative</span>
          </div>
        </div>

        {/* Control 4: Primary Action Button */}
        <div className={styles.actionBtnBox}>
          <button
            type="button"
            className={styles.enhancePrimaryBtn}
            onClick={handleEnhancePrompt}
            disabled={!promptInput.trim() || isEnhancing || !selectedModel}
          >
            {isEnhancing ? (
              <>
                <Loader2 size={16} className={styles.spin} />
                <span>Enhancing...</span>
              </>
            ) : (
              <>
                <Sparkles size={16} />
                <span>Enhance Prompt</span>
              </>
            )}
          </button>
          <span className={styles.creditHint}>This will use 1 credit</span>
        </div>
      </motion.div>

      {/* ── 4. Main Two-Column Output Grid ── */}
      <div className={styles.outputGrid}>

        {/* Left Column: Enhanced Prompt */}
        <motion.div
          className={styles.enhancedPromptCard}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <div className={styles.cardHeaderRow}>
            <div className={styles.cardTitleBox}>
              <div className={styles.titleIconBadge}>
                <Sparkles size={16} />
              </div>
              <h2 className={styles.cardTitle}>Enhanced Prompt</h2>
            </div>

            {enhancedOutput && (
              <div className={styles.actionRowRight}>
                <button
                  type="button"
                  className={styles.actionChipBtn}
                  onClick={handleCopyOutput}
                >
                  {copied ? <Check size={13} color="#059669" /> : <Copy size={13} />}
                  <span>{copied ? "Copied!" : "Copy"}</span>
                </button>

                <button
                  type="button"
                  className={styles.actionChipBtn}
                  onClick={handleSaveOutput}
                >
                  {saved ? <Check size={13} color="#059669" /> : <Bookmark size={13} />}
                  <span>{saved ? "Saved!" : "Save"}</span>
                </button>

                <div style={{ position: "relative" }} ref={exportRef}>
                  <button
                    type="button"
                    className={styles.actionChipBtn}
                    onClick={() => setExportMenuOpen((o) => !o)}
                    aria-haspopup="menu"
                    aria-expanded={exportMenuOpen}
                  >
                    <Share2 size={13} />
                    <span>Export</span>
                    <ChevronDown size={12} />
                  </button>

                  {exportMenuOpen && (
                    <div className={styles.dropdownMenu} role="menu">
                      <button
                        type="button"
                        role="menuitem"
                        className={styles.dropdownOption}
                        onClick={() => handleExport("markdown")}
                      >
                        <span>Markdown (.md)</span>
                        <Download size={13} />
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        className={styles.dropdownOption}
                        onClick={() => handleExport("text")}
                      >
                        <span>Plain Text (.txt)</span>
                        <Download size={13} />
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        className={styles.dropdownOption}
                        onClick={() => handleExport("json")}
                      >
                        <span>JSON (.json)</span>
                        <Download size={13} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Body Content */}
          {isEnhancing ? (
            <div className={styles.emptyOutputBox}>
              <Loader2 size={36} color="#5b42f3" className={styles.spin} />
              <h3 className={styles.emptyOutputTitle}>Transforming your prompt...</h3>
              <p className={styles.emptyOutputSub}>
                Applying {enhancementLevel} AI architecture rules and model optimization.
              </p>
            </div>
          ) : enhancedOutput ? (
            <div className={styles.outputContentBox}>{enhancedOutput}</div>
          ) : (
            <div className={styles.emptyOutputBox}>
              <div className={styles.emptyOutputIconCircle}>
                <FileText size={24} />
              </div>
              <h3 className={styles.emptyOutputTitle}>Your enhanced prompt will appear here</h3>
              <p className={styles.emptyOutputSub}>
                We&apos;ll transform your input into a clear, effective, and structured prompt.
              </p>
            </div>
          )}
        </motion.div>

        {/* Right Column: Prompt Quality Score & Checklist */}
        <motion.div
          className={styles.qualityCard}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
        >
          <div className={styles.cardTitleBox}>
            <div className={styles.titleIconBadge}>
              <FileText size={16} />
            </div>
            <h2 className={styles.cardTitle}>Prompt Quality</h2>
          </div>

          {/* Circular Score Gauge Meter */}
          <div className={styles.qualityScoreBox}>
            <div className={styles.meterSvgWrapper}>
              <svg viewBox="0 0 100 100" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="rgba(91,66,243,0.12)"
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke={qualityScore ? "#059669" : "#e2e8f0"}
                  strokeWidth="8"
                  strokeDasharray="251.2"
                  strokeDashoffset={qualityScore ? 251.2 * (1 - qualityScore / 100) : 251.2}
                  strokeLinecap="round"
                  style={{ transition: "stroke-dashoffset 0.8s ease" }}
                />
              </svg>

              <div className={styles.meterCenterText}>
                {qualityScore !== null ? `${qualityScore}/100` : "-- /100"}
              </div>
            </div>

            <p className={styles.qualityHintText}>
              {qualityScore === null
                ? "Quality score will appear here after enhancement."
                : qualityScore >= 85
                  ? "Excellent prompt structure and model optimization!"
                  : qualityScore >= 65
                    ? "Solid prompt — clear and well-structured."
                    : "Usable, but the original prompt left little to work with."}
            </p>
          </div>

          {/* Checklist */}
          <div className={styles.checklistSection}>
            <h3 className={styles.checklistTitle}>
              {improvementsApplied.length > 0 ? "We improved your prompt by:" : "We improve your prompt by:"}
            </h3>

            {(improvementsApplied.length > 0 ? improvementsApplied : DEFAULT_CHECKLIST).map((item) => (
              <div key={item} className={styles.checkItem}>
                <CheckCircle2 size={15} className={styles.checkIcon} />
                <span>{item}</span>
              </div>
            ))}

            {assumptions.length > 0 && (
              <div className={styles.assumptionsBox}>
                <h3 className={styles.checklistTitle}>Assumptions made:</h3>
                {assumptions.map((item) => (
                  <p key={item} className={styles.assumptionItem}>
                    {item}
                  </p>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Tips Modal */}
      <AnimatePresence>
        {tipsModalOpen && (
          <motion.div
            className={styles.modalOverlay}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setTipsModalOpen(false)}
          >
            <motion.div
              className={styles.modalCard}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.modalHeader}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Lightbulb size={20} color="#5b42f3" />
                  <h3 className={styles.modalTitle}>Prompt Engineering Tips</h3>
                </div>
                <button
                  type="button"
                  className={styles.closeModalBtn}
                  onClick={() => setTipsModalOpen(false)}
                >
                  <X size={18} />
                </button>
              </div>

              <div className={styles.modalList}>
                {[
                  {
                    title: "Define a Clear System Persona",
                    desc: "Assign a specific role (e.g., 'Senior React Developer' or 'SaaS Copywriter') to guide tone and expertise.",
                  },
                  {
                    title: "State Constraints Upfront",
                    desc: "Mention word limits, required technologies, or things the model should explicitly avoid.",
                  },
                  {
                    title: "Specify Output Structure",
                    desc: "Ask for bullet points, Markdown headings, JSON, or step-by-step numbered instructions.",
                  },
                  {
                    title: "Provide Context & Examples",
                    desc: "Give 1-2 few-shot examples of desired input/output pairs for higher fidelity results.",
                  },
                ].map((tip) => (
                  <div key={tip.title} className={styles.modalTipItem}>
                    <CheckCircle2 size={16} color="#5b42f3" style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong style={{ color: "#0a0a0a", display: "block" }}>{tip.title}</strong>
                      <span style={{ fontSize: 12, color: "#64748b" }}>{tip.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
