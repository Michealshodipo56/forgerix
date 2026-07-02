"use client";

import { ArrowLeft, ArrowRight, Check, Zap } from "lucide-react";
import Link from "next/link";
import React, { useState } from "react";

import { Card, CardContent } from "@/components/data-display/Card";
import { Input } from "@/components/forms/Input";
import { Button } from "@/components/foundation/Button";

import styles from "./page.module.css";

// ── Types ─────────────────────────────────────────────────────────────────────
interface ProjectForm {
  title: string;
  description: string;
  scaleTarget: "small" | "medium" | "large" | "enterprise";
  techPreferences: {
    frontend: string;
    backend: string;
    database: string;
  };
  isPublic: boolean;
}

const INITIAL_FORM: ProjectForm = {
  title: "",
  description: "",
  scaleTarget: "medium",
  techPreferences: {
    frontend: "",
    backend: "",
    database: "",
  },
  isPublic: false,
};

const STEPS = ["Basics", "Scale & Preferences", "Review & Generate"];

const SCALE_OPTIONS: {
  value: ProjectForm["scaleTarget"];
  label: string;
  sub: string;
}[] = [
  {
    value: "small",
    label: "Small",
    sub: "Personal project or MVP, single region, <1k users",
  },
  {
    value: "medium",
    label: "Medium",
    sub: "Early-stage startup, auto-scaling, up to 50k users",
  },
  {
    value: "large",
    label: "Large",
    sub: "Growth-stage product, multi-region, up to 500k users",
  },
  {
    value: "enterprise",
    label: "Enterprise",
    sub: "High-availability, global CDN, 1M+ users",
  },
];

const FRONTEND_OPTIONS = [
  "Next.js",
  "React + Vite",
  "Nuxt.js",
  "SvelteKit",
  "Remix",
  "Angular",
];
const BACKEND_OPTIONS = [
  "Node.js / Fastify",
  "Node.js / Express",
  "Go / Fiber",
  "Python / FastAPI",
  "Rust / Axum",
  "Java / Spring Boot",
];
const DATABASE_OPTIONS = [
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "SQLite",
  "PlanetScale",
  "Supabase",
];

// ── Step 1: Basics ─────────────────────────────────────────────────────────────
function StepBasics({
  form,
  onChange,
}: {
  form: ProjectForm;
  onChange: (patch: Partial<ProjectForm>) => void;
}) {
  return (
    <div className={styles.stepContent}>
      <h2 className="heading-2" style={{ marginBottom: "var(--spacing-1)" }}>
        Tell us about your project
      </h2>
      <p
        className="body"
        style={{
          color: "var(--text-secondary)",
          marginBottom: "var(--spacing-6)",
        }}
      >
        Give your blueprint a name and describe what you&apos;re building. The
        more detail, the better the output.
      </p>

      <div className={styles.fieldStack}>
        <Input
          label="Project name"
          placeholder="e.g. AI-Powered E-Commerce Platform"
          value={form.title}
          onChange={(e) => onChange({ title: e.target.value })}
          required
        />
        <div className={styles.textareaWrap}>
          <label className={styles.label} htmlFor="desc">
            Description <span className={styles.required}>*</span>
          </label>
          <textarea
            id="desc"
            className={styles.textarea}
            placeholder="Describe the product you want to build. Include target audience, key features, integrations (e.g. Stripe, SendGrid), and any technical constraints…"
            value={form.description}
            onChange={(e) => onChange({ description: e.target.value })}
            rows={6}
          />
          <p className={styles.helper}>
            {form.description.length} / 2000 characters
          </p>
        </div>

        <div className={styles.toggleRow}>
          <div>
            <p
              className={styles.label}
              style={{ marginBottom: "var(--spacing-0-5)" }}
            >
              Public project
            </p>
            <p className="body-small" style={{ color: "var(--text-muted)" }}>
              Allow anyone with the link to view this blueprint.
            </p>
          </div>
          <button
            type="button"
            className={`${styles.toggle} ${form.isPublic ? styles.toggleOn : ""}`}
            onClick={() => onChange({ isPublic: !form.isPublic })}
            role="switch"
            aria-checked={form.isPublic}
          >
            <span className={styles.toggleThumb} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Step 2: Scale & Preferences ────────────────────────────────────────────────
function StepScale({
  form,
  onChange,
}: {
  form: ProjectForm;
  onChange: (patch: Partial<ProjectForm>) => void;
}) {
  return (
    <div className={styles.stepContent}>
      <h2 className="heading-2" style={{ marginBottom: "var(--spacing-1)" }}>
        Scale &amp; tech preferences
      </h2>
      <p
        className="body"
        style={{
          color: "var(--text-secondary)",
          marginBottom: "var(--spacing-6)",
        }}
      >
        Choose how large your system needs to be and any technology preferences.
      </p>

      <div className={styles.fieldStack}>
        {/* Scale selector */}
        <div>
          <p
            className={styles.label}
            style={{ marginBottom: "var(--spacing-3)" }}
          >
            Target scale
          </p>
          <div className={styles.scaleGrid}>
            {SCALE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`${styles.scaleCard} ${form.scaleTarget === opt.value ? styles.scaleCardActive : ""}`}
                onClick={() => onChange({ scaleTarget: opt.value })}
              >
                {form.scaleTarget === opt.value && (
                  <span className={styles.scaleCheck}>
                    <Check size={12} />
                  </span>
                )}
                <p className={styles.scaleLabel}>{opt.label}</p>
                <p className={styles.scaleSub}>{opt.sub}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Tech prefs */}
        <div>
          <p
            className={styles.label}
            style={{ marginBottom: "var(--spacing-1)" }}
          >
            Tech preferences <span className={styles.optional}>(optional)</span>
          </p>
          <p
            className="body-small"
            style={{
              color: "var(--text-muted)",
              marginBottom: "var(--spacing-3)",
            }}
          >
            Leave blank and the AI will choose the best stack for your scale.
          </p>
          <div className={styles.techGrid}>
            <div>
              <p className={styles.labelSm}>Frontend</p>
              <select
                className={styles.select}
                value={form.techPreferences.frontend}
                onChange={(e) =>
                  onChange({
                    techPreferences: {
                      ...form.techPreferences,
                      frontend: e.target.value,
                    },
                  })
                }
              >
                <option value="">AI decides</option>
                {FRONTEND_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <p className={styles.labelSm}>Backend</p>
              <select
                className={styles.select}
                value={form.techPreferences.backend}
                onChange={(e) =>
                  onChange({
                    techPreferences: {
                      ...form.techPreferences,
                      backend: e.target.value,
                    },
                  })
                }
              >
                <option value="">AI decides</option>
                {BACKEND_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <p className={styles.labelSm}>Database</p>
              <select
                className={styles.select}
                value={form.techPreferences.database}
                onChange={(e) =>
                  onChange({
                    techPreferences: {
                      ...form.techPreferences,
                      database: e.target.value,
                    },
                  })
                }
              >
                <option value="">AI decides</option>
                {DATABASE_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Step 3: Review ─────────────────────────────────────────────────────────────
function StepReview({ form }: { form: ProjectForm }) {
  const prefs = form.techPreferences;
  const hasPrefs = prefs.frontend || prefs.backend || prefs.database;

  return (
    <div className={styles.stepContent}>
      <h2 className="heading-2" style={{ marginBottom: "var(--spacing-1)" }}>
        Review &amp; generate
      </h2>
      <p
        className="body"
        style={{
          color: "var(--text-secondary)",
          marginBottom: "var(--spacing-6)",
        }}
      >
        Confirm your settings and let the AI generate your architecture
        specification.
      </p>

      <div className={styles.reviewGrid}>
        <Card>
          <CardContent style={{ paddingTop: "var(--spacing-4)" }}>
            <p className={styles.reviewLabel}>Project name</p>
            <p className={styles.reviewValue}>
              {form.title || (
                <span style={{ color: "var(--text-muted)" }}>—</span>
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent style={{ paddingTop: "var(--spacing-4)" }}>
            <p className={styles.reviewLabel}>Scale target</p>
            <p
              className={styles.reviewValue}
              style={{ textTransform: "capitalize" }}
            >
              {form.scaleTarget}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent style={{ paddingTop: "var(--spacing-4)" }}>
            <p className={styles.reviewLabel}>Visibility</p>
            <p className={styles.reviewValue}>
              {form.isPublic ? "Public" : "Private"}
            </p>
          </CardContent>
        </Card>

        <div style={{ gridColumn: "1 / -1" }}>
          <Card>
            <CardContent style={{ paddingTop: "var(--spacing-4)" }}>
              <p className={styles.reviewLabel}>Description</p>
              <p
                className={styles.reviewValue}
                style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}
              >
                {form.description || (
                  <span style={{ color: "var(--text-muted)" }}>—</span>
                )}
              </p>
            </CardContent>
          </Card>
        </div>

        {hasPrefs && (
          <div style={{ gridColumn: "1 / -1" }}>
            <Card>
              <CardContent style={{ paddingTop: "var(--spacing-4)" }}>
                <p className={styles.reviewLabel}>Tech preferences</p>
                <div className={styles.reviewTechRow}>
                  {prefs.frontend && (
                    <span className={styles.reviewTag}>
                      Frontend: {prefs.frontend}
                    </span>
                  )}
                  {prefs.backend && (
                    <span className={styles.reviewTag}>
                      Backend: {prefs.backend}
                    </span>
                  )}
                  {prefs.database && (
                    <span className={styles.reviewTag}>
                      Database: {prefs.database}
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      <div className={styles.generateNotice}>
        <Zap size={16} style={{ color: "var(--primary-500)", flexShrink: 0 }} />
        <p className="body-small" style={{ color: "var(--text-secondary)" }}>
          Generation takes 15–30 seconds. You&apos;ll be taken to the project
          page where you can track progress in real time.
        </p>
      </div>
    </div>
  );
}

// ── Stepper indicator ──────────────────────────────────────────────────────────
function Stepper({ current, total }: { current: number; total: number }) {
  return (
    <div className={styles.stepper}>
      {Array.from({ length: total }, (_, i) => (
        <React.Fragment key={i}>
          <div
            className={`${styles.stepDot} ${i < current ? styles.stepDone : ""} ${i === current ? styles.stepActive : ""}`}
          >
            {i < current ? <Check size={12} /> : <span>{i + 1}</span>}
          </div>
          {i < total - 1 && (
            <div
              className={`${styles.stepLine} ${i < current ? styles.stepLineDone : ""}`}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function NewProjectPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<ProjectForm>(INITIAL_FORM);

  const patch = (p: Partial<ProjectForm>) => setForm((f) => ({ ...f, ...p }));

  const canAdvance =
    step === 0
      ? form.title.trim().length > 0 && form.description.trim().length > 0
      : step === 1
        ? true
        : true;

  const handleSubmit = () => {
    // TODO: wire to POST /api/v1/projects then redirect
    alert("Project creation triggered! (API wiring coming in Phase 4)");
  };

  return (
    <div className={styles.page}>
      <Link href="/dashboard/projects" className={styles.back}>
        <ArrowLeft size={16} />
        Back to Projects
      </Link>

      <div className={styles.wizard}>
        {/* Wizard header */}
        <div className={styles.wizardHeader}>
          <p className={styles.wizardMeta}>
            Step {step + 1} of {STEPS.length} — {STEPS[step]}
          </p>
          <Stepper current={step} total={STEPS.length} />
        </div>

        {/* Step content */}
        {step === 0 && <StepBasics form={form} onChange={patch} />}
        {step === 1 && <StepScale form={form} onChange={patch} />}
        {step === 2 && <StepReview form={form} />}

        {/* Navigation */}
        <div className={styles.nav}>
          <Button
            variant="outline"
            onClick={() => setStep((s) => s - 1)}
            disabled={step === 0}
          >
            <ArrowLeft size={16} style={{ marginRight: "var(--spacing-2)" }} />
            Previous
          </Button>

          {step < STEPS.length - 1 ? (
            <Button
              onClick={() => setStep((s) => s + 1)}
              disabled={!canAdvance}
            >
              Next
              <ArrowRight
                size={16}
                style={{ marginLeft: "var(--spacing-2)" }}
              />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={!canAdvance}>
              <Zap size={16} style={{ marginRight: "var(--spacing-2)" }} />
              Generate Specification
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
