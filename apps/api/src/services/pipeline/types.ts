import type { ProjectMemory } from "../memory/project-memory";

export type AgentType =
  | "analyzer"
  | "business_analysis"
  | "prd"
  | "user_stories"
  | "architecture"
  | "database"
  | "backend"
  | "frontend"
  | "api"
  | "security"
  | "scalability"
  | "testing"
  | "devops"
  | "roadmap"
  | "prompt_generator"
  | "validation";

export type JobStatus = "queued" | "running" | "completed" | "failed" | "cancelled";

export type AgentStatus =
  | "waiting"
  | "scheduled"
  | "running"
  | "generating"
  | "validating"
  | "completed"
  | "failed";

export interface ProjectContext {
  projectId: string;
  userId: string;
  projectName: string;
  projectDescription: string;
  techPreferences: Record<string, any>;
  /** Prior decisions injected into every agent prompt */
  memory?: ProjectMemory;
  scaleTarget: string;
  aiProvider: string;
  aiModel?: string;
  generationOptions?: Record<string, any>;
  /** Which agents to run — if empty/undefined, ALL agents run */
  enabledAgents?: AgentType[];
  /** Per-agent model overrides: { business_analysis: "Claude Opus 4.8", ... } */
  agentModels?: Partial<Record<AgentType, string>>;
  documents: Record<AgentType, any>;
  metadata: Record<string, any>;
}

export interface AgentInput {
  context: ProjectContext;
  agentType: AgentType;
  retryCount: number;
}

export interface AgentOutput {
  success: boolean;
  data?: any;
  errors?: string[];
  tokensUsed?: number;
  /** Validated execution; only finalized when the document and context commit. */
  executionId?: string;
  validationErrors?: string[];
}

export interface GenerationJobData {
  id: string;
  projectId: string;
  status: JobStatus;
  currentAgent?: AgentType;
  completedAgents: AgentType[];
  failedAgents: AgentType[];
  context: ProjectContext;
  aiProvider: string;
  aiModel?: string;
  totalTokens: number;
  retryCount: number;
  errorMessage?: string;
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface AgentExecutionData {
  id: string;
  jobId: string;
  agentType: AgentType;
  status: AgentStatus;
  aiProvider: string;
  aiModel?: string;
  tokensUsed: number;
  retryCount: number;
  errorMessage?: string;
  validationErrors?: string[];
  output?: any;
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export const AGENT_EXECUTION_ORDER: AgentType[] = [
  "analyzer",
  "business_analysis",
  "prd",
  "user_stories",
  "architecture",
  "database",
  "backend",
  "frontend",
  "api",
  "security",
  "scalability",
  "testing",
  "devops",
  "roadmap",
  "prompt_generator",
  "validation",
];

export function isAgentType(value: unknown): value is AgentType {
  return typeof value === "string" && AGENT_EXECUTION_ORDER.includes(value as AgentType);
}

export const AGENT_DEPENDENCIES: Record<AgentType, AgentType[]> = {
  analyzer: [],
  business_analysis: ["analyzer"],
  prd: ["business_analysis"],
  user_stories: ["prd"],
  // Architecture prompt consumes Business Analysis + PRD, not User Stories.
  architecture: ["prd"],
  database: ["architecture", "user_stories"],
  backend: ["architecture", "database"],
  frontend: ["architecture", "backend"],
  // API prompt consumes database/backend, while frontend consumes backend.
  api: ["backend", "database"],
  security: ["api", "frontend", "user_stories"],
  scalability: ["security"],
  testing: ["scalability"],
  devops: ["testing"],
  roadmap: ["devops"],
  // Roadmap and prompt handoff both consume the completed review plans.
  prompt_generator: ["devops"],
  validation: ["roadmap", "prompt_generator"],
};

export const MAX_RETRY_COUNT = 2;
export const RETRY_DELAY_MS = 2000; // 2 seconds
