"use client";

import { AnimatePresence, m, useInView, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCheck,
  ChevronRight,
  Code2,
  Copy,
  Database,
  Download,
  FileText,
  GitBranch,
  Github,
  Layers,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { AppEntryLink } from "./AppEntryLink";
import { LandingChapterNav } from "./LandingChapterNav";
import s from "./narrative.module.css";
import { Reveal } from "./Reveal";

const agents = [
  {
    name: "Project analysis",
    role: "Make the idea precise.",
    detail:
      "Identify the problem, audience, scope, and assumptions before the other agents begin.",
    output: "project-analysis.md",
    icon: Sparkles,
  },
  {
    name: "Product requirements",
    role: "Define what needs to exist.",
    detail:
      "Translate the project context into requirements, user journeys, and acceptance criteria.",
    output: "product-requirements.md",
    icon: FileText,
  },
  {
    name: "System architecture",
    role: "Connect the moving parts.",
    detail:
      "Describe service boundaries, technical decisions, and the flow of information through the system.",
    output: "system-architecture.md",
    icon: Layers,
  },
  {
    name: "Database design",
    role: "Give the data a structure.",
    detail:
      "Model entities, relationships, and constraints using the same requirements as the rest of the blueprint.",
    output: "database-schema.md",
    icon: Database,
  },
  {
    name: "Security architecture",
    role: "Design for the edge cases.",
    detail:
      "Map authentication, authorization, and data protection decisions to the proposed architecture.",
    output: "security-architecture.md",
    icon: ShieldCheck,
  },
  {
    name: "Implementation prompts",
    role: "Make the plan actionable.",
    detail:
      "Turn the engineering documents into structured instructions you can take into your coding workflow.",
    output: "coding-prompts.md",
    icon: Code2,
  },
];

const documents = [
  {
    label: "Requirements",
    file: "product-requirements.md",
    heading: "A focused workspace for teams.",
    caption: "01 / PRODUCT REQUIREMENTS",
    body: "Orbit gives small teams one place to plan projects, assign work, and keep delivery visible.",
    sections: [
      "Create a workspace and invite collaborators",
      "Organize tasks by project and delivery stage",
      "Assign ownership and track activity",
    ],
    code: "Acceptance criteria\n✓ Workspace access is restricted to members\n✓ Each task has an owner and a status\n✓ Changes appear in the project activity log",
  },
  {
    label: "Architecture",
    file: "system-architecture.md",
    heading: "A system with clear boundaries.",
    caption: "02 / SYSTEM ARCHITECTURE",
    body: "A React client communicates with the application API. The API verifies the session before reading or changing workspace data.",
    sections: [
      "Client → authenticated API → PostgreSQL",
      "Background jobs handle long-running operations",
      "Workspace membership controls data access",
    ],
    code: "web-client\n    ↓ HTTPS\napplication-api ──→ background-worker\n    ↓                   ↓\nPostgreSQL ←────── job-results",
  },
  {
    label: "Database",
    file: "database-schema.md",
    heading: "Structure before the first query.",
    caption: "03 / DATABASE DESIGN",
    body: "Workspace ownership is explicit. Projects and tasks share a consistent membership boundary.",
    sections: [
      "Users belong to workspaces through memberships",
      "Projects contain tasks with assigned owners",
      "Activity records provide a change timeline",
    ],
    code: "CREATE TABLE tasks (\n  id UUID PRIMARY KEY,\n  project_id UUID REFERENCES projects(id),\n  owner_id UUID REFERENCES users(id),\n  title TEXT NOT NULL,\n  status TEXT DEFAULT 'todo'\n);",
  },
  {
    label: "API specification",
    file: "api-specification.md",
    heading: "Every endpoint has a purpose.",
    caption: "04 / API SPECIFICATION",
    body: "The API follows the project structure. Each operation checks workspace membership and validates its input.",
    sections: [
      "GET /projects — list accessible projects",
      "POST /projects/:id/tasks — create a task",
      "PATCH /tasks/:id — update status or ownership",
    ],
    code: 'POST /projects/:id/tasks\nAuthorization: Bearer <session>\n\n{\n  "title": "Design onboarding",\n  "status": "todo"\n}\n\n201 Created',
  },
];

const questions = [
  [
    "What does Forgerix generate?",
    "Engineering planning documents: project analysis, product requirements, architecture, database design, frontend and backend specifications, API specifications, security architecture, roadmaps, and coding prompts. Select the agents you need in the application.",
  ],
  [
    "Can I choose just one document?",
    "Yes. Enable the document agents you want on the Agents / API page. An initial project analysis provides shared context for a new project; disabled document agents are not included.",
  ],
  [
    "Do I need my own AI provider?",
    "No. Start with any available platform model without adding a personal key. If you want to use your own provider, connect a supported key in Agents / API and select from its available models. Provider charges may apply.",
  ],
  [
    "Do I need to keep the generation page open?",
    "You can navigate elsewhere in the app while generation continues. Return through the project card to see current progress and open completed documents.",
  ],
  [
    "Can I edit my idea and regenerate?",
    "Yes. Update project details, facts, or constraints and regenerate documents. Document history lets you revisit previous generated versions.",
  ],
  [
    "Can I take the output into my development workflow?",
    "Use the generated documents and coding prompts in your editor. Export options include document downloads and creating a GitHub or GitLab repository from your project.",
  ],
];

function SectionLabel({
  number,
  children,
}: {
  number: string;
  children: React.ReactNode;
}) {
  return (
    <div className={s.sectionLabel}>
      <span>{number}</span>
      {children}
      <span className={s.labelLine} />
    </div>
  );
}

function Pipeline() {
  const ref = useRef<HTMLDivElement>(null);
  const entered = useInView(ref, { once: true, amount: 0.45 });
  const [active, setActive] = useState(0);
  const [running, setRunning] = useState(false);
  const [complete, setComplete] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (entered && !reduced) setRunning(true);
  }, [entered, reduced]);
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(
      () => {
        if (active < agents.length - 1) setActive(active + 1);
        else {
          setRunning(false);
          setComplete(true);
        }
      },
      reduced ? 200 : 1250,
    );
    return () => window.clearTimeout(timer);
  }, [active, running, reduced]);
  const agent = agents[active];
  const Icon = agent.icon;
  return (
    <div className={s.pipeline} ref={ref}>
      <div className={s.pipelineTop}>
        <span>
          <span className={s.statusDot} /> ORBIT / ENGINEERING PIPELINE
        </span>
        <span>Interactive example</span>
      </div>
      <div className={s.pipelineTrack} aria-hidden="true">
        {agents.map((item, index) => (
          <span
            key={item.name}
            data-state={
              complete || index < active
                ? "done"
                : index === active
                  ? "active"
                  : "waiting"
            }
          >
            <item.icon size={15} />
            <span>{index + 1}</span>
          </span>
        ))}
        <m.div
          className={s.pipelineTrackFill}
          animate={{ scaleX: complete ? 1 : active / (agents.length - 1) }}
          transition={{ duration: reduced ? 0 : 0.5 }}
        />
      </div>
      <div className={s.pipelineBody}>
        <div className={s.stages} aria-label="Explore pipeline agents">
          {agents.map((item, i) => (
            <button
              key={item.name}
              aria-pressed={active === i}
              onClick={() => {
                setActive(i);
                setRunning(false);
                setComplete(false);
              }}
              className={active === i ? s.stageActive : s.stage}
            >
              <span className={s.stageNumber}>
                {(running || complete) &&
                i < (complete ? agents.length : active) ? (
                  <Check size={15} />
                ) : (
                  String(i + 1).padStart(2, "0")
                )}
              </span>
              <span>{item.name}</span>
              <ChevronRight size={15} />
            </button>
          ))}
        </div>
        <div className={s.agentDetail} aria-live="polite">
          <AnimatePresence mode="wait">
            <m.div
              key={active}
              initial={{ opacity: 0, y: reduced ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <div className={s.agentIcon}>
                <Icon size={28} strokeWidth={1.4} />
              </div>
              <p className={s.mono}>
                AGENT {String(active + 1).padStart(2, "0")} /{" "}
                {complete ? "COMPLETE" : running ? "GENERATING" : "EXPLORE"}
              </p>
              <h3>{agent.role}</h3>
              <p>{agent.detail}</p>
              <div className={s.fileOutput}>
                <FileText size={17} />
                <span>{agent.output}</span>
                <CheckCheck size={17} />
              </div>
            </m.div>
          </AnimatePresence>
        </div>
      </div>
      <div className={s.pipelineBottom}>
        <span>
          {complete
            ? "Sample blueprint complete. Explore the documents below."
            : "One shared project context. Specialized outputs."}
        </span>
        <button
          className={s.smallButton}
          onClick={() => {
            if (running) {
              setRunning(false);
              return;
            }
            if (complete) setActive(0);
            setComplete(false);
            setRunning(true);
          }}
        >
          {running ? (
            <>Pause preview</>
          ) : complete ? (
            <>
              <RotateCcw size={14} /> Replay
            </>
          ) : (
            <>
              <Play size={14} /> Run preview
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function DocumentExplorer() {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const doc = documents[active];
  const text = `# ${doc.heading}\n\n${doc.body}\n\n${doc.sections.map((line) => `- ${line}`).join("\n")}\n\n${doc.code}`;
  const download = () => {
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/markdown" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = doc.file;
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className={s.workspace}>
      <div className={s.workspaceBar}>
        <span>
          <span className={s.orbitMark}>O</span> Orbit{" "}
          <span className={s.slash}>/</span> Project workspace
        </span>
        <span className={s.exampleLabel}>SAMPLE PROJECT</span>
      </div>
      <div
        className={s.documentTabs}
        role="tablist"
        aria-label="Sample project documents"
      >
        {documents.map((item, i) => (
          <button
            key={item.file}
            role="tab"
            id={`doc-tab-${i}`}
            aria-controls="document-preview"
            aria-selected={i === active}
            tabIndex={i === active ? 0 : -1}
            onClick={() => {
              setActive(i);
              setCopied(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                event.preventDefault();
                const next =
                  (i +
                    (event.key === "ArrowRight" ? 1 : -1) +
                    documents.length) %
                  documents.length;
                setActive(next);
                document.getElementById(`doc-tab-${next}`)?.focus();
              }
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div
        className={s.documentContent}
        role="tabpanel"
        id="document-preview"
        aria-labelledby={`doc-tab-${active}`}
      >
        <div className={s.documentHeading}>
          <span className={s.mono}>{doc.caption}</span>
          <div>
            <button
              aria-label="Copy sample document"
              onClick={() => {
                void navigator.clipboard
                  .writeText(text)
                  .then(() => {
                    setCopied(true);
                    setCopyError(false);
                  })
                  .catch(() => setCopyError(true));
              }}
            >
              {copied ? <Check size={17} /> : <Copy size={17} />}
            </button>
            <button aria-label="Download sample document" onClick={download}>
              <Download size={17} />
            </button>
          </div>
        </div>
        <m.div
          key={doc.file}
          className={s.documentGrid}
          initial={{ opacity: reduced ? 1 : 0, y: reduced ? 0 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <div>
            <h3>{doc.heading}</h3>
            <p>{doc.body}</p>
            <h4>Scope & decisions</h4>
            <ul>
              {doc.sections.map((line) => (
                <li key={line}>
                  <Check size={14} />
                  {line}
                </li>
              ))}
            </ul>
          </div>
          <pre>
            <code>{doc.code}</code>
          </pre>
        </m.div>
        <div className={s.documentFoot}>
          <span>
            Illustrative excerpt · review generated output before implementation
          </span>
          <span role="status">
            {copyError
              ? "Clipboard unavailable. Use download."
              : copied
                ? "Copied to clipboard"
                : "Markdown / v1"}
          </span>
        </div>
      </div>
    </div>
  );
}

function Configuration() {
  const providers = [
    "OpenRouter",
    "OpenAI",
    "Anthropic",
    "Google",
    "Groq",
    "DeepSeek",
  ];
  const [provider, setProvider] = useState("OpenRouter");
  const [enabled, setEnabled] = useState([true, true, true]);
  return (
    <div className={s.configuration}>
      <div className={s.configHeader}>
        <Workflow size={18} /> Agent configuration <span>PREVIEW</span>
      </div>
      <label className={s.configLabel} htmlFor="preview-provider">
        AI PROVIDER
      </label>
      <select
        id="preview-provider"
        value={provider}
        onChange={(e) => setProvider(e.target.value)}
      >
        {providers.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
      {["Requirements", "Architecture", "API specification"].map((name, i) => (
        <div className={s.configRow} key={name}>
          <div>
            <strong>{name}</strong>
            <span>
              {enabled[i]
                ? `${provider} · model of your choice`
                : "Excluded from generation"}
            </span>
          </div>
          <button
            role="switch"
            aria-checked={enabled[i]}
            aria-label={`Include ${name}`}
            className={enabled[i] ? s.toggleOn : s.toggle}
            onClick={() =>
              setEnabled((current) =>
                current.map((value, index) => (index === i ? !value : value)),
              )
            }
          >
            <span />
          </button>
        </div>
      ))}
      <div className={s.configSummary}>
        <Check size={15} /> {enabled.filter(Boolean).length} document agents
        selected
      </div>
      <p>
        Illustrative controls. The app shows available platform models and
        models supported by your saved provider keys.
      </p>
    </div>
  );
}

function Pricing() {
  const [yearly, setYearly] = useState(false);
  // Public starting plans match src/scripts/seed-billing.ts. Checkout remains
  // the source of truth for current account-specific pricing and availability.
  const plans = [
    {
      name: "Free",
      monthly: 0,
      annual: 0,
      description: "Explore your first ideas.",
      features: ["3 projects", "5 monthly generations", "Markdown export"],
    },
    {
      name: "Starter",
      monthly: 19,
      annual: 190,
      description: "A steady place to start building.",
      features: [
        "15 projects",
        "50 monthly generations",
        "Markdown & PDF export",
      ],
    },
    {
      name: "Professional",
      monthly: 49,
      annual: 490,
      description: "More room for complex projects.",
      features: [
        "50 projects",
        "200 monthly generations",
        "All document agents",
      ],
    },
  ];
  return (
    <section id="pricing" className={s.section}>
      <Reveal>
        <SectionLabel number="05">ROOM TO BUILD</SectionLabel>
        <div className={s.sectionHead}>
          <h2>
            Your next idea.
            <br />
            <em>Your starting point.</em>
          </h2>
          <p>
            Start with a project. Choose the plan that fits your workflow when
            you need more room.
          </p>
        </div>
      </Reveal>
      <div className={s.billingToggle} aria-label="Billing period">
        <button aria-pressed={!yearly} onClick={() => setYearly(false)}>
          Monthly
        </button>
        <button aria-pressed={yearly} onClick={() => setYearly(true)}>
          Yearly
        </button>
      </div>
      <div className={s.prices}>
        {plans.map((plan, i) => (
          <Reveal key={plan.name} delay={i * 60}>
            <article className={s.price}>
              <span className={s.mono}>{plan.name}</span>
              <h3>
                {plan.monthly === 0
                  ? "Free"
                  : `$${yearly ? plan.annual : plan.monthly}`}
                <small>
                  {plan.monthly > 0 ? (yearly ? "/ year" : "/ month") : ""}
                </small>
              </h3>
              <p>{plan.description}</p>
              <ul>
                {plan.features.map((feature) => (
                  <li key={feature}>
                    <Check size={15} />
                    {feature}
                  </li>
                ))}
              </ul>
              <AppEntryLink href="/register" className={s.button}>
                Explore {plan.name}
                <ArrowUpRight size={16} />
              </AppEntryLink>
            </article>
          </Reveal>
        ))}
      </div>
      <p className={s.priceNote}>
        Starting plans. Confirm current pricing and limits in the app. Your AI
        provider may charge separately for usage.
      </p>
    </section>
  );
}

function LandingQuestions() {
  const [active, setActive] = useState<number | null>(0);
  const reduced = useReducedMotion();
  const topics = [
    "THE OUTPUT",
    "THE PIPELINE",
    "YOUR MODELS",
    "BACKGROUND JOBS",
    "PROJECT MEMORY",
    "THE HANDOFF",
  ];
  const selected = active ?? 0;
  return (
    <section id="faq" className={`${s.section} ${s.faq}`}>
      <Reveal className={s.faqAside}>
        <div>
          <SectionLabel number="06">A LITTLE MORE CLARITY</SectionLabel>
          <h2>
            Good questions.
            <br />
            <em>Clear answers.</em>
          </h2>
        </div>
        <div className={s.faqField}>
          <div className={s.faqFieldMeta}>
            <span>PROMPTFORGE / FIELD NOTES</span>
            <span>0{selected + 1} — 06</span>
          </div>
          <svg
            className={s.faqSculpture}
            viewBox="0 0 360 220"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="faq-sheet"
                x1="40"
                y1="0"
                x2="300"
                y2="210"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#ddd0ff" stopOpacity=".6" />
                <stop offset="1" stopColor="#8b6fe8" stopOpacity=".03" />
              </linearGradient>
            </defs>
            <path
              d="M180 10V211M22 112H338"
              stroke="#cbb8ff"
              strokeOpacity=".13"
              strokeDasharray="3 5"
            />
            {[2, 1, 0].map((layer) => (
              <m.g
                key={layer}
                animate={{ y: reduced ? 0 : selected % 3 === layer ? -8 : 0 }}
                transition={{ duration: 0.4 }}
              >
                <path
                  d={`M58 ${90 + layer * 31}L180 ${32 + layer * 31}L302 ${90 + layer * 31}L180 ${148 + layer * 31}Z`}
                  fill="url(#faq-sheet)"
                  stroke={selected % 3 === layer ? "#cfbbff" : "#9b80db"}
                  strokeWidth={selected % 3 === layer ? 1.4 : 0.7}
                />
                <path
                  d={`M94 ${90 + layer * 31}L180 ${49 + layer * 31}L266 ${90 + layer * 31}L180 ${131 + layer * 31}Z`}
                  stroke="#d2bfff"
                  strokeOpacity=".25"
                  strokeDasharray="3 4"
                />
                <circle
                  cx="180"
                  cy={90 + layer * 31}
                  r={selected % 3 === layer ? 7 : 4}
                  fill={selected % 3 === layer ? "#d7c5ff" : "#9274cb"}
                />
                <path
                  d={`M180 ${90 + layer * 31}L222 ${70 + layer * 31}M180 ${90 + layer * 31}L138 ${110 + layer * 31}`}
                  stroke="#e3d5ff"
                  strokeOpacity=".45"
                />
              </m.g>
            ))}
            <circle cx="58" cy="90" r="3" fill="#cab4ff" />
            <circle cx="302" cy="152" r="3" fill="#cab4ff" />
          </svg>
          <div className={s.faqFieldCaption}>
            <div>
              <span>{topics[selected]}</span>
              <h3>Clarity at every layer.</h3>
            </div>
            <button
              aria-label="Explore the next question"
              onClick={() => setActive((selected + 1) % questions.length)}
            >
              <ArrowRight size={19} />
            </button>
          </div>
          <div className={s.faqFieldIndex}>
            {topics.map((topic, index) => (
              <button
                key={topic}
                aria-label={`Read ${topic.toLowerCase()} question`}
                aria-pressed={active === index}
                onClick={() => setActive(index)}
              >
                <span />
              </button>
            ))}
          </div>
        </div>
      </Reveal>
      <div className={s.faqAnswers}>
        {questions.map(([q, a], i) => {
          const open = active === i;
          return (
            <div
              key={q}
              className={`${s.question} ${open ? s.questionOpen : ""}`}
            >
              <button
                className={s.questionButton}
                id={`question-${i}`}
                aria-expanded={open}
                aria-controls={`answer-${i}`}
                onClick={() => setActive(open ? null : i)}
              >
                <span className={s.questionNumber}>0{i + 1}</span>
                <span>{q}</span>
                <span className={s.plus} aria-hidden="true">
                  {open ? "−" : "+"}
                </span>
              </button>
              <AnimatePresence initial={false}>
                {open && (
                  <m.div
                    id={`answer-${i}`}
                    role="region"
                    aria-labelledby={`question-${i}`}
                    initial={{
                      height: reduced ? "auto" : 0,
                      opacity: reduced ? 1 : 0,
                    }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: reduced ? "auto" : 0, opacity: 0 }}
                    transition={{ duration: reduced ? 0 : 0.25 }}
                    className={s.answerReveal}
                  >
                    <p>{a}</p>
                  </m.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function BlueprintAssembly() {
  const [selected, setSelected] = useState(1);
  const layers = [
    { title: "Product requirements", icon: FileText, description: "Define the product, constraints and acceptance criteria.", file: "requirements.md" },
    { title: "System architecture", icon: Layers, description: "Connect services and establish implementation boundaries.", file: "architecture.md" },
    { title: "Data model", icon: Database, description: "Establish entities, relationships and storage decisions.", file: "database.md" },
    { title: "Security review", icon: ShieldCheck, description: "Design access controls and identify risks.", file: "security.md" },
  ];
  const active = layers[selected];
  return (
    <section className={s.assembly} aria-label="Interactive blueprint assembly">
      <div className={s.assemblyCopy}>
        <span className={s.assemblyKicker}>ENGINEERING SYSTEM / 01</span>
        <h2>Designed as a system.<br />Not a pile of prompts.</h2>
        <p>Explore the layers of a software blueprint. Each document has a distinct responsibility, connected by the same project context.</p>
        <div className={s.assemblyOptions}>
          {layers.map((layer, index) => <button key={layer.file} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}><layer.icon size={17} /><span>{layer.title}</span><ChevronRight size={15} /></button>)}
        </div>
      </div>
      <div className={s.assemblyStage}>
        <div className={s.assemblyTop}><span>BLUEPRINT / EXPLODED VIEW</span><span>0{selected + 1} / 04</span></div>
        <div className={s.assemblyObject} aria-hidden="true">
          {layers.map((layer,index) => <div key={layer.file} className={s.assemblyLayer} data-active={selected === index} style={{ "--layer-index": index } as React.CSSProperties}><div className={s.assemblyCircuit}><layer.icon size={40} strokeWidth={1.4}/><i/><i/><i/></div><span>0{index + 1}</span></div>)}
        </div>
        <div className={s.assemblyReadout} aria-live="polite"><span>{active.file}</span><strong>{active.title}</strong><p>{active.description}</p></div>
      </div>
    </section>
  );
}

function HandoffPreview() {
  const formats = [
    {name:"Markdown", file:"blueprint.md", detail:"Readable, portable planning documents.", lines:["# Project blueprint","## Architecture","- API and service boundaries","- Data model and constraints"]},
    {name:"PDF", file:"blueprint.pdf", detail:"A shareable blueprint for stakeholder review.", lines:["PROJECT BLUEPRINT","01  Product requirements","02  System architecture","03  Implementation roadmap"]},
    {name:"JSON", file:"blueprint.json", detail:"Structured data for your own tooling.", lines:["{","  \"project\": \"Team workspace\",","  \"documents\": [\"prd\", \"api\"]","}"]},
    {name:"GitHub", file:"repository / docs", detail:"Keep your plan alongside your implementation.", lines:["project/","  docs/requirements.md","  docs/architecture.md","  docs/api.md"]},
    {name:"GitLab", file:"repository / docs", detail:"Carry the blueprint into your repository workflow.", lines:["project/","  docs/database.md","  docs/security.md","  docs/roadmap.md"]}
  ];
  const [active,setActive] = useState(0);
  const reduced = useReducedMotion();
  const format = formats[active];
  return <div className={s.handoffLab}>
    <div className={s.handoffCopy}><span className={s.mono}>FROM PLAN TO YOUR TOOLCHAIN</span><h3>Ready for the next step.</h3><p>Explore the formats that carry a software blueprint into your existing workflow.</p><div className={s.handoffChoices} aria-label="Export format preview">{formats.map((item,index)=><button key={item.name} type="button" aria-pressed={active===index} onClick={()=>setActive(index)}>{item.name}<ChevronRight size={14}/></button>)}</div></div>
    <div className={s.handoffScreen}><div className={s.handoffScreenBar}><span><FileText size={14}/>{format.file}</span><span>EXAMPLE / 0{active+1}</span></div><AnimatePresence mode="wait"><m.div key={format.name} initial={{opacity:0,y:reduced?0:8}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:reduced?0:.2}} className={s.handoffCode}><pre>{format.lines.join("\n")}</pre><p>{format.detail}</p></m.div></AnimatePresence><div className={s.handoffFoot}><span>Illustrative export preview</span><AppEntryLink href="/register">Create your blueprint <ArrowUpRight size={13}/></AppEntryLink></div></div>
  </div>;
}

export function LandingNarrative() {
  const [idea, setIdea] = useState(0);
  const reduced = useReducedMotion();
  const ideas = [
    {
      label: "Team workspace",
      brief:
        "A project management app for small teams. Tasks, shared workspaces, and a clear view of what’s next.",
      outputs: [
        "Workspace roles & task requirements",
        "Project, membership & task data models",
        "Authenticated collaboration API",
      ],
    },
    {
      label: "Learning app",
      brief:
        "A learning platform with short lessons, coding exercises, and a way for students to see their progress.",
      outputs: [
        "Lesson journeys & exercise requirements",
        "Course, enrollment & progress data models",
        "Student and instructor API boundaries",
      ],
    },
    {
      label: "Booking tool",
      brief:
        "A booking tool for independent studios. Available time slots, customer reservations, and a simple calendar.",
      outputs: [
        "Availability & reservation requirements",
        "Studio, schedule & booking data models",
        "Booking rules & conflict handling",
      ],
    },
  ];
  return (
    <div className={s.narrative}>
      <div className={s.bridge}>
        <span>THE IDEA IS JUST THE BEGINNING.</span>
        <a href="#platform">
          See what happens next <ArrowDown size={15} />
        </a>
      </div>
      <LandingChapterNav />
      <section id="platform" className={s.section}>
        <Reveal>
          <SectionLabel number="01">FROM POSSIBILITY TO A PLAN</SectionLabel>
          <div className={s.intro}>
            <h2>
              Big ideas deserve
              <br />
              <em>an engineering plan.</em>
            </h2>
            <p>
              The hard part is connecting the decisions. Forgerix turns your
              brief into a coordinated set of documents, so the product,
              architecture, and implementation start from the same place.
            </p>
          </div>
        </Reveal>
        <Reveal delay={100}>
          <div
            className={s.ideaChoices}
            aria-label="Choose an illustrative project idea"
          >
            <span>TRY AN IDEA</span>
            {ideas.map((example, index) => (
              <button
                key={example.label}
                aria-pressed={idea === index}
                onClick={() => setIdea(index)}
              >
                {example.label}
                <ArrowUpRight size={12} />
              </button>
            ))}
          </div>
          <div className={s.transformation}>
            <div className={s.idea}>
              <span className={s.mono}>YOUR STARTING POINT</span>
              <m.p
                key={idea}
                initial={{ opacity: reduced ? 1 : 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.25 }}
              >
                “{ideas[idea].brief}”
              </m.p>
              <span className={s.ideaCursor} aria-hidden="true">
                ↳
              </span>
            </div>
            <div className={s.transformArrow}>
              <ArrowRight size={28} />
            </div>
            <div className={s.deliverables}>
              <span className={s.mono}>A STRUCTURED DIRECTION</span>
              {ideas[idea].outputs.map((line, index) => (
                <m.div
                  key={line}
                  initial={{ opacity: reduced ? 1 : 0, x: reduced ? 0 : 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.25,
                    delay: reduced ? 0 : index * 0.08,
                  }}
                >
                  <Check size={16} />
                  {line}
                </m.div>
              ))}
            </div>
          </div>
          <p className={s.ideaExampleNote}>
            Illustrative examples · your own brief shapes the generated
            documents.
          </p>
        </Reveal>
      </section>
      <BlueprintAssembly />
      <section id="agents" className={`${s.section} ${s.pipelineSection}`}>
        <Reveal>
          <SectionLabel number="02">
            SPECIALISTS, WORKING IN CONTEXT
          </SectionLabel>
          <div className={s.sectionHead}>
            <h2>
              One idea.
              <br />
              <em>A coordinated pipeline.</em>
            </h2>
            <p>
              Explore how specialized agents contribute to the blueprint. Select
              a stage, or run the example to follow the handoff.
            </p>
          </div>
          <Pipeline />
        </Reveal>
        <div className={s.pipelineNote}>
          <GitBranch size={17} />
          <span>
            Analysis sets the context. Your selected agents build on it.
          </span>
          <a href="#product">
            Inspect the output <ArrowRight size={15} />
          </a>
        </div>
      </section>
      <section id="product" className={s.productSection}>
        <div className={s.section} id="docs">
          <Reveal>
            <SectionLabel number="03">THE OUTPUT IS THE PRODUCT</SectionLabel>
            <div className={s.sectionHead}>
              <h2>
                Less guesswork.
                <br />
                <em>More blueprint.</em>
              </h2>
              <p>
                Open a document. Follow the decisions. Take the plan into your
                next build. This sample shows the kind of structure your idea
                becomes.
              </p>
            </div>
            <DocumentExplorer />
          </Reveal>
          <div className={s.outputStrip}>
            <span>
              <FileText size={17} /> Readable documents
            </span>
            <span>
              <GitBranch size={17} /> Version history
            </span>
            <span>
              <Github size={17} /> Repository export
            </span>
            <span>
              <Code2 size={17} /> Coding prompts
            </span>
          </div>
        </div>
      </section>
      <section id="features" className={s.section}>
        <Reveal>
          <SectionLabel number="04">YOUR WORKFLOW, WITH CONTEXT</SectionLabel>
        </Reveal>
        <div className={s.featureSplit}>
          <Reveal className={s.featureCopy}>
            <h2>
              Your models.
              <br />
              Your agents.
              <br />
              <em>Your call.</em>
            </h2>
            <p>
              Choose an available platform model or bring a supported API key.
              Enable the document agents you need and follow their progress
              as the work runs.
            </p>
            <AppEntryLink href="/dashboard/agents" className={s.textLink}>
              Configure your pipeline <ArrowUpRight size={17} />
            </AppEntryLink>
          </Reveal>
          <Reveal variant="right">
            <Configuration />
          </Reveal>
        </div>
        <Reveal>
          <div className={s.memory}>
            <div>
              <span className={s.mono}>PROJECT MEMORY</span>
              <h3>
                The details shouldn’t
                <br />
                get lost between drafts.
              </h3>
              <p>
                Save project facts and constraints. Keep decisions available as
                you refine your idea and regenerate its documents.
              </p>
            </div>
            <div className={s.memoryVisual}>
              <div>
                <span>FACT / 001</span> Built for small teams{" "}
                <Check size={15} />
              </div>
              <div>
                <span>CONSTRAINT / 002</span> PostgreSQL database{" "}
                <Check size={15} />
              </div>
              <div>
                <span>DECISION / 003</span> Membership-based access{" "}
                <Check size={15} />
              </div>
              <p>
                <GitBranch size={15} /> Shared context → consistent starting
                point
              </p>
            </div>
          </div>
        </Reveal>
        <Reveal><HandoffPreview /></Reveal>
      </section>
      <Pricing />
      <LandingQuestions />
      <section className={s.closing}>
        <Reveal>
          <span className={s.mono}>WHERE IDEAS MEET ENGINEERING</span>
          <h2>
            You have the idea.
            <br />
            <em>Let’s give it structure.</em>
          </h2>
          <AppEntryLink href="/register" className={s.button}>
            Forge your first blueprint <ArrowUpRight size={19} />
          </AppEntryLink>
          <p>Start with your idea. Refine the details as you go.</p>
        </Reveal>
        <span className={s.closingStar} aria-hidden="true">
          ✦
        </span>
      </section>
      <footer className={s.footer}>
        <div className={s.footerTop}>
          <div>
            <a href="#" className={s.wordmark}>
              PROMPTFORGE®
            </a>
            <p>From raw ideas to engineering blueprints.</p>
          </div>
          <nav aria-label="Footer navigation">
            <a href="#platform">Platform</a>
            <a href="#product">Product preview</a>
            <a href="#features">Features</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
            <AppEntryLink href="/login">
              Sign in <ArrowUpRight size={13} />
            </AppEntryLink>
          </nav>
        </div>
        <div className={s.footerBottom}>
          <span>© {new Date().getFullYear()} Forgerix</span>
          <span>Think it through. Then build.</span>
          <a href="#">Back to top ↑</a>
        </div>
      </footer>
    </div>
  );
}
