import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  pgEnum,
  integer,
  jsonb,
} from "drizzle-orm/pg-core";

export const authProviderEnum = pgEnum("auth_provider", [
  "email",
  "github",
  "google",
]);
export const roleEnum = pgEnum("role", ["user", "admin"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).unique().notNull(),
  passwordHash: varchar("password_hash", { length: 255 }),
  name: varchar("name", { length: 128 }).notNull(),
  avatarUrl: text("avatar_url"),
  authProvider: authProviderEnum("auth_provider").default("email").notNull(),
  authProviderId: varchar("auth_provider_id", { length: 255 }),
  role: roleEnum("role").default("user"),
  emailVerified: boolean("email_verified").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
});

export const scaleTargetEnum = pgEnum("scale_target", [
  "small",
  "medium",
  "large",
  "enterprise",
]);
export const projectStatusEnum = pgEnum("project_status", [
  "draft",
  "generating",
  "completed",
  "failed",
]);

export const teams = pgTable("teams", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 128 }).notNull(),
  ownerId: uuid("owner_id").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id),
  teamId: uuid("team_id").references(() => teams.id),
  title: varchar("title", { length: 256 }).notNull(),
  description: text("description").notNull(),
  techPreferences: jsonb("tech_preferences").default({}),
  scaleTarget: scaleTargetEnum("scale_target").default("medium"),
  status: projectStatusEnum("status").default("draft"),
  generationCount: integer("generation_count").default(0),
  isPublic: boolean("is_public").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const jobStatusEnum = pgEnum("job_status", [
  "queued",
  "running",
  "completed",
  "failed",
  "cancelled",
]);

export const agentTypeEnum = pgEnum("agent_type", [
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
  "roadmap",
  "prompt_generator",
  "validation",
]);

export const agentStatusEnum = pgEnum("agent_status", [
  "waiting",
  "scheduled",
  "running",
  "generating",
  "validating",
  "completed",
  "failed",
]);

export const generationJobs = pgTable("generation_jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id")
    .references(() => projects.id)
    .notNull(),
  status: jobStatusEnum("status").default("queued").notNull(),
  currentAgent: agentTypeEnum("current_agent"),
  completedAgents: jsonb("completed_agents").default([]),
  failedAgents: jsonb("failed_agents").default([]),
  context: jsonb("context").default({}),
  aiProvider: varchar("ai_provider", { length: 64 }),
  aiModel: varchar("ai_model", { length: 128 }),
  totalTokens: integer("total_tokens").default(0),
  retryCount: integer("retry_count").default(0),
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const agentExecutions = pgTable("agent_executions", {
  id: uuid("id").primaryKey().defaultRandom(),
  jobId: uuid("job_id")
    .references(() => generationJobs.id)
    .notNull(),
  agentType: agentTypeEnum("agent_type").notNull(),
  status: agentStatusEnum("status").default("waiting").notNull(),
  aiProvider: varchar("ai_provider", { length: 64 }),
  aiModel: varchar("ai_model", { length: 128 }),
  tokensUsed: integer("tokens_used").default(0),
  retryCount: integer("retry_count").default(0),
  errorMessage: text("error_message"),
  validationErrors: jsonb("validation_errors").default([]),
  output: jsonb("output"),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const documentTypeEnum = pgEnum("document_type", [
  "business_analysis",
  "prd",
  "user_stories",
  "architecture",
  "database_schema",
  "backend_spec",
  "frontend_spec",
  "api_spec",
  "security_spec",
  "roadmap",
  "cursor_prompt",
  "claude_prompt",
  "copilot_prompt",
]);

export const documents = pgTable("documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id")
    .references(() => projects.id)
    .notNull(),
  jobId: uuid("job_id").references(() => generationJobs.id),
  agentExecutionId: uuid("agent_execution_id").references(
    () => agentExecutions.id
  ),
  documentType: documentTypeEnum("document_type").notNull(),
  version: integer("version").default(1).notNull(),
  title: varchar("title", { length: 256 }).notNull(),
  content: text("content").notNull(),
  metadata: jsonb("metadata").default({}),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
