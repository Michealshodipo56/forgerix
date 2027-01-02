import type { ProjectDocument as ApiProjectDocument } from "@/lib/projects";

export type DocStatus = "ready" | "generating" | "pending" | "failed";

export interface GenerationDoc {
  id: string;
  agentType: string;
  documentType: string;
  title: string;
  iconColor: string;
  status: DocStatus;
  content: string;
  aiModel?: string;
}

export const CONTENT_AGENT_DOCS: {
  agentType: string;
  documentType: string;
  title: string;
  color: string;
}[] = [
  { agentType: "analyzer", documentType: "business_analysis", title: "Project Analysis", color: "#5b42f3" },
  { agentType: "business_analysis", documentType: "business_analysis", title: "Business Analysis Document", color: "#059669" },
  { agentType: "prd", documentType: "prd", title: "Product Requirements Document", color: "#5b42f3" },
  { agentType: "user_stories", documentType: "user_stories", title: "User Stories", color: "#6366f1" },
  { agentType: "architecture", documentType: "architecture", title: "System Architecture", color: "#0891b2" },
  { agentType: "database", documentType: "database_schema", title: "Database Schema", color: "#4f46e5" },
  { agentType: "backend", documentType: "backend_spec", title: "Backend Architecture", color: "#0284c7" },
  { agentType: "frontend", documentType: "frontend_spec", title: "Frontend Architecture", color: "#7c3aed" },
  { agentType: "api", documentType: "api_spec", title: "API Specification", color: "#d97706" },
  { agentType: "security", documentType: "security_spec", title: "Security Review", color: "#dc2626" },
  { agentType: "scalability", documentType: "scalability_analysis", title: "Scalability Analysis", color: "#0891b2" },
  { agentType: "testing", documentType: "testing_strategy", title: "Testing Strategy", color: "#059669" },
  { agentType: "devops", documentType: "devops_pipeline", title: "DevOps Pipeline", color: "#e11d48" },
  { agentType: "roadmap", documentType: "roadmap", title: "Implementation Roadmap", color: "#e11d48" },
  { agentType: "prompt_generator", documentType: "cursor_prompt", title: "AI Coding Prompts", color: "#ec4899" },
  { agentType: "validation", documentType: "business_analysis", title: "Validation Report", color: "#7c3aed" },
];

const AGENT_META = Object.fromEntries(CONTENT_AGENT_DOCS.map((d) => [d.agentType, d]));

function matchApiDoc(spec: (typeof CONTENT_AGENT_DOCS)[number], apiDocs: ApiProjectDocument[]) {
  if (spec.agentType === "analyzer") return apiDocs.find((doc) => doc.title === "Project Analysis");
  if (spec.agentType === "business_analysis") return apiDocs.find((doc) => doc.title === "Business Analysis");
  if (spec.agentType === "validation") return apiDocs.find((doc) => doc.title === "Validation Report");
  return apiDocs.find(
    (doc) =>
      doc.documentType === spec.documentType ||
      doc.title === spec.title ||
      doc.title === spec.title.replace(/ Document$/, ""),
  );
}

/**
 * Build the visible document list: completed docs first, then currently generating documents. Upcoming agents stay hidden.
 */
export function buildGenerationDocs(input: {
  enabledAgents: string[];
  completedAgents: string[];
  failedAgents: string[];
  currentAgent?: string;
  activeAgents?: string[];
  apiDocs: ApiProjectDocument[];
  agentModels?: Record<string, string>;
  jobComplete?: boolean;
  jobFailed?: boolean;
}): GenerationDoc[] {
  const enabled = CONTENT_AGENT_DOCS.filter(
    (spec) => input.enabledAgents.length === 0 || input.enabledAgents.includes(spec.agentType) || Boolean(matchApiDoc(spec, input.apiDocs)?.content?.trim()),
  );

  const docs: GenerationDoc[] = [];

  for (const spec of enabled) {
    const apiDoc = matchApiDoc(spec, input.apiDocs);
    // Scheduler prerequisites can be marked completed without ever creating a
    // document. A card is only ready when a real stored document has content.
    const hasContent = Boolean(apiDoc?.content?.trim());
    const failed = input.failedAgents.includes(spec.agentType);
    const current = (input.activeAgents ?? [input.currentAgent]).includes(spec.agentType);

    if (hasContent || failed) {
      docs.push({
        id: apiDoc?.id || spec.agentType,
        agentType: spec.agentType,
        documentType: spec.documentType,
        title: apiDoc?.title || spec.title,
        iconColor: spec.color,
        status: hasContent ? "ready" : "failed",
        content: apiDoc?.content || "",
        aiModel: input.agentModels?.[spec.agentType],
      });
      continue;
    }

    if (current && !input.jobComplete && !input.jobFailed && !failed) {
      docs.push({
        id: spec.agentType,
        agentType: spec.agentType,
        documentType: spec.documentType,
        title: spec.title,
        iconColor: spec.color,
        status: "generating",
        content: "",
        aiModel: input.agentModels?.[spec.agentType],
      });
    }
  }

  const hasGenerating = docs.some((d) => d.status === "generating");
  if (!input.jobComplete && !input.jobFailed && input.failedAgents.length === 0 && !hasGenerating) {
    const next = enabled.find(
      (spec) =>
        !input.completedAgents.includes(spec.agentType) &&
        !input.failedAgents.includes(spec.agentType) &&
        !docs.some((d) => d.agentType === spec.agentType),
    );
    if (next) {
      docs.push({
        id: next.agentType,
        agentType: next.agentType,
        documentType: next.documentType,
        title: next.title,
        iconColor: next.color,
        status: "generating",
        content: "",
        aiModel: input.agentModels?.[next.agentType],
      });
    }
  }

  return docs.sort((a, b) => {
    const rank = { ready: 0, generating: 1, pending: 2, failed: 3 };
    return rank[a.status] - rank[b.status];
  });
}

export function colorForDocumentType(documentType: string): string {
  return CONTENT_AGENT_DOCS.find((d) => d.documentType === documentType)?.color || "#5b42f3";
}

export { AGENT_META };
