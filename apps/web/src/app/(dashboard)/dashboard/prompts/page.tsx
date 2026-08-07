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
import React, { useEffect, useRef, useState } from "react";

import { useUsage } from "@/context/UsageContext";
import { estimateTokensFromText } from "@/lib/usageStats";

import styles from "./page.module.css";

// Persisted store of saved (bookmarked) enhanced prompts
const SAVED_PROMPTS_KEY = "promptforge_saved_prompts";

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

const AI_MODELS = [
  { id: "gpt-4o", label: "GPT-4o" },
  { id: "claude-35-sonnet", label: "Claude 3.5 Sonnet" },
  { id: "gemini-15-pro", label: "Gemini 1.5 Pro" },
  { id: "llama-31-70b", label: "Llama 3.1 70B" },
];

/**
 * Derive a quality score (0-100) from the raw prompt and the chosen
 * enhancement level. Longer, more detailed inputs and deeper enhancement
 * levels score higher, reflecting how much structure the output gains.
 */
function computeQualityScore(
  rawText: string,
  level: "Standard" | "Detailed" | "Advanced",
): number {
  const words = rawText.trim().split(/\s+/).filter(Boolean).length;

  // Base from input richness — rewards detail up to a soft ceiling.
  let score = 55 + Math.min(25, Math.round(words * 1.2));

  // Deeper enhancement levels add more structure to the final prompt.
  const levelBonus = { Standard: 6, Detailed: 12, Advanced: 18 }[level];
  score += levelBonus;

  // Signals that the input already carries useful intent.
  if (/\b(you are|act as|role|persona)\b/i.test(rawText)) score += 3;
  if (/[.!?]/.test(rawText)) score += 2;

  return Math.max(0, Math.min(100, score));
}

export default function PromptsPage() {
  const { recordUsage } = useUsage();

  const [promptInput, setPromptInput] = useState("");
  const [currentBatchIdx, setCurrentBatchIdx] = useState(0);
  const [selectedModel, setSelectedModel] = useState("GPT-4o");
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  const [enhancementLevel, setEnhancementLevel] = useState<"Standard" | "Detailed" | "Advanced">("Standard");
  const [creativity, setCreativity] = useState(40);
  
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [enhancedOutput, setEnhancedOutput] = useState<string | null>(null);
  const [qualityScore, setQualityScore] = useState<number | null>(null);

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

  // Cycle inspiration examples
  const handleRefreshExamples = () => {
    setCurrentBatchIdx((prev) => (prev + 1) % EXAMPLE_BATCHES.length);
  };

  // Click inspiration chip
  const handleSelectExample = (text: string) => {
    setPromptInput(text);
  };

  // Enhance prompt function
  const handleEnhancePrompt = () => {
    if (!promptInput.trim() || isEnhancing) return;

    setIsEnhancing(true);
    setEnhancedOutput(null);
    setQualityScore(null);

    setTimeout(() => {
      let output = "";
      const rawText = promptInput.trim();

      if (enhancementLevel === "Standard") {
        output = `### 🎯 System Role & Persona
You are an expert AI Assistant specialized in content creation and problem-solving. Your objective is to deliver precise, well-formatted, and high-impact responses.

### 📋 Objective
${rawText}

### 🔍 Context & Guidelines
- Tone: Professional, clear, and engaging.
- Target Audience: Developers, tech founders, and product creators.
- Output Format: Well-structured Markdown with descriptive headers, bullet points, and actionable takeaways.

### ⚡ Step-by-Step Instructions
1. Analyze the core topic and structure key arguments logically.
2. Provide concise, clear explanations supported by realistic examples.
3. Conclude with immediate actionable recommendations or next steps.`;
      } else if (enhancementLevel === "Detailed") {
        output = `### 🎯 Expert Persona
Act as a Senior AI Solutions Architect with deep domain expertise. You provide comprehensive, production-ready outputs with minimal fluff.

### 📌 Core Task
${rawText}

### 💡 Detailed Requirements
1. **Clarity & Structure:** Break complex concepts into easily digestible sections.
2. **Contextual Rigor:** Include real-world constraints, edge cases, and industry standards.
3. **Format Standards:**
   - Use clean Markdown syntax.
   - Include code snippets or JSON blocks where relevant.
   - Provide executive summaries upfront.

### 🚫 Constraints
- Do not make unverified assumptions.
- Avoid vague language; offer specific, executable instructions.`;
      } else {
        output = `### 🧠 Advanced Prompt Architecture (${selectedModel} Optimized)

[ROLE]
You are a World-Class Specialist operating under zero-shot precision parameters.

[PRIMARY PROMPT]
${rawText}

[EXECUTION PARAMETERS]
- Creativity Threshold: ${creativity}%
- Enhancement Profile: ${enhancementLevel} Level Architecture
- Optimization Target: ${selectedModel}

[EXPECTED OUTPUT FRAMEWORK]
1. Executive Abstract & High-Level Summary
2. Core Technical Architecture / In-Depth Content
3. Edge Cases, Failure Modes & Mitigation Strategies
4. Step-by-Step Execution Plan with Code/Data Blueprints`;
      }

      setEnhancedOutput(output);
      setQualityScore(computeQualityScore(rawText, enhancementLevel));
      setSaved(false);
      setIsEnhancing(false);

      // Reflect the "1 credit" cost in the account usage stats.
      recordUsage({
        tokens: estimateTokensFromText(rawText + output),
        tasks: 1,
      });
    }, 1200);
  };

  // Copy output to clipboard
  const handleCopyOutput = () => {
    if (!enhancedOutput) return;
    void navigator.clipboard.writeText(enhancedOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
            Refine your ideas into clear, structured prompts that deliver better results from any AI model.
          </p>
        </div>

        {/* Spacer to prevent text overlapping the background magic wand graphic */}
        <div className={styles.heroSpacer} />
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
              onClick={() => setModelDropdownOpen(!modelDropdownOpen)}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Wand2 size={14} color="#5b42f3" />
                <span>{selectedModel}</span>
              </div>
              <ChevronDown size={14} color="#64748b" />
            </button>

            {modelDropdownOpen && (
              <div className={styles.dropdownMenu}>
                {AI_MODELS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`${styles.dropdownOption} ${selectedModel === m.label ? styles.dropdownOptionActive : ""}`}
                    onClick={() => {
                      setSelectedModel(m.label);
                      setModelDropdownOpen(false);
                    }}
                  >
                    <span>{m.label}</span>
                    {selectedModel === m.label && <Check size={13} />}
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
            disabled={!promptInput.trim() || isEnhancing}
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
              {qualityScore !== null
                ? "Excellent prompt structure and model optimization!"
                : "Quality score will appear here after enhancement."}
            </p>
          </div>

          {/* Checklist */}
          <div className={styles.checklistSection}>
            <h3 className={styles.checklistTitle}>We improve your prompt by:</h3>

            {[
              "Clarifying intent",
              "Adding context",
              "Structuring output",
              "Improving clarity",
              "Optimizing for models",
            ].map((item) => (
              <div key={item} className={styles.checkItem}>
                <CheckCircle2 size={15} className={styles.checkIcon} />
                <span>{item}</span>
              </div>
            ))}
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
