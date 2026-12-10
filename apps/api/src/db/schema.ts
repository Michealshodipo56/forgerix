import { sql } from "drizzle-orm";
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
  real,
  bigint,
  date,
  numeric,
  primaryKey,
  unique,
} from "drizzle-orm/pg-core";

/**
 * IDENTITY MODEL — Neon Auth is the single source of user identity.
 *
 * Neon Auth provisions and continuously syncs the `neon_auth.users_sync` table
 * (columns: id text PK, name, email, created_at, updated_at, deleted_at,
 * raw_json jsonb) into THIS database. We do NOT own or write to it, and there is
 * no parallel `users` table.
 *
 * All user-scoped tables key off `user_id text` = `neon_auth.users_sync.id`.
 * We use a SOFT reference (a plain text column, no hard cross-schema FK) because:
 *   1. drizzle-kit then only ever manages the `public` schema (never neon_auth), and
 *   2. rows in users_sync arrive asynchronously — a hard FK could reject an insert
 *      that races the sync.
 * Account-deletion cascade is therefore handled in application code
 * (see deleteAllUserData()), not by ON DELETE CASCADE from users_sync.
 */

export const roleEnum = pgEnum("role", ["user", "admin"]);
export const planEnum = pgEnum("plan", ["free", "pro"]);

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
  "scalability",
  "testing",
  "devops",
]);

/**
 * App-specific extension of the Neon Auth identity. One row per user, created
 * lazily on first authenticated request. Holds only what Neon Auth does not.
 */
export const userProfiles = pgTable("user_profiles", {
  userId: text("user_id").primaryKey(), // = neon_auth.users_sync.id
  plan: planEnum("plan").default("free").notNull(),
  freeProjectsCompleted: integer("free_projects_completed").default(0).notNull(),
  role: roleEnum("role").default("user").notNull(),
  title: varchar("title", { length: 128 }), // e.g. "Senior AI Architect"
  avatarUrl: text("avatar_url"), // app-uploaded avatar (Neon Auth holds none)
  twoFactorEnabled: boolean("two_factor_enabled").default(false).notNull(),
  twoFactorSecret: text("two_factor_secret"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// User settings and preferences
export const userSettings = pgTable("user_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().unique(), // -> neon_auth.users_sync.id
  theme: varchar("theme", { length: 20 }).default("system"), // light, dark, system
  language: varchar("language", { length: 10 }).default("en"),
  timezone: varchar("timezone", { length: 50 }).default("UTC"),
  dateFormat: varchar("date_format", { length: 20 }).default("MM/dd/yyyy"),
  timeFormat: varchar("time_format", { length: 10 }).default("12h"), // 12h, 24h
  notifications: jsonb("notifications").default({
    email: true,
    push: true,
    generationComplete: true,
    weeklyReport: false,
    newFeatures: true,
    marketing: false,
  }),
  privacy: jsonb("privacy").default({
    profilePublic: false,
    shareUsageData: true,
    allowAnalytics: true,
  }),
  // defaultExportFormat (markdown|json|yaml) and defaultAiModel live here.
  preferences: jsonb("preferences").default({
    autoSave: true,
    defaultProjectVisibility: "private",
    compactMode: false,
    showTutorials: true,
    defaultExportFormat: "markdown",
    defaultAiModel: null,
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const providerConnectionStatusEnum = pgEnum("provider_connection_status", [
  "connected",
  "invalid",
  "unset",
]);

// AI provider configurations for users (BYOK). Also backs the Agents/API + AI Config pages.
export const userAIProviders = pgTable("user_ai_providers", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(), // -> neon_auth.users_sync.id
  providerId: varchar("provider_id", { length: 50 }).notNull(), // openai, anthropic, google, openrouter, custom
  providerName: varchar("provider_name", { length: 100 }).notNull(),
  apiKey: text("api_key"), // Encrypted
  baseUrl: text("base_url"),
  isEnabled: boolean("is_enabled").default(false),
  isDefault: boolean("is_default").default(false),
  connectionStatus: providerConnectionStatusEnum("connection_status").default("unset"),
  lastTestedAt: timestamp("last_tested_at", { withTimezone: true }),
  configuration: jsonb("configuration").default({}), // Provider-specific config
  rateLimits: jsonb("rate_limits").default({}), // { requestsPerMinute, tokensPerMinute }
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  uniqueUserProvider: unique().on(table.userId, table.providerId),
}));

// Per-agent model preferences for users
export const userModelPreferences = pgTable("user_model_preferences", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(), // -> neon_auth.users_sync.id
  agentType: agentTypeEnum("agent_type").notNull(),
  modelId: varchar("model_id", { length: 100 }),
  providerId: varchar("provider_id", { length: 50 }),
  temperature: real("temperature").default(0.7),
  maxTokens: integer("max_tokens").default(4000),
  systemPrompt: text("system_prompt"),
  customInstructions: text("custom_instructions"),
  retryAttempts: integer("retry_attempts").default(3),
  timeout: integer("timeout").default(120),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  uniqueUserAgent: unique().on(table.userId, table.agentType),
}));

// ─── Billing and subscription ──────────────────────────────────────────────────

// Subscription plans. `limits` jsonb is the SOURCE OF TRUTH for tier caps
// (e.g. free { maxProjects: 2, monthlyTokens: 5_000_000 }).
export const subscriptionPlans = pgTable("subscription_plans", {
  id: varchar("id", { length: 50 }).primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  priceMonthly: integer("price_monthly").notNull(), // Price in cents
  priceYearly: integer("price_yearly").notNull(), // Price in cents
  stripePriceMonthly: varchar("stripe_price_monthly", { length: 255 }),
  stripePriceYearly: varchar("stripe_price_yearly", { length: 255 }),
  features: jsonb("features").default({}).notNull(),
  limits: jsonb("limits").default({}).notNull(),
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// User subscriptions
export const userSubscriptions = pgTable("user_subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(), // -> neon_auth.users_sync.id
  planId: varchar("plan_id", { length: 50 }).references(() => subscriptionPlans.id).notNull(),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 255 }),
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }),
  status: varchar("status", { length: 20 }).default("active").notNull(),
  billingCycle: varchar("billing_cycle", { length: 10 }).default("monthly").notNull(),
  currentPeriodStart: timestamp("current_period_start", { withTimezone: true }),
  currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false),
  canceledAt: timestamp("canceled_at", { withTimezone: true }),
  trialStart: timestamp("trial_start", { withTimezone: true }),
  trialEnd: timestamp("trial_end", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// User payment methods
export const userPaymentMethods = pgTable("user_payment_methods", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(), // -> neon_auth.users_sync.id
  stripePaymentMethodId: varchar("stripe_payment_method_id", { length: 255 }).notNull(),
  type: varchar("type", { length: 20 }).notNull(),
  brand: varchar("brand", { length: 50 }),
  last4: varchar("last4", { length: 4 }),
  expMonth: integer("exp_month"),
  expYear: integer("exp_year"),
  isDefault: boolean("is_default").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// User usage tracking — per-billing-period aggregate (billing/quota).
export const userUsage = pgTable("user_usage", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(), // -> neon_auth.users_sync.id
  billingPeriod: varchar("billing_period", { length: 7 }).notNull(), // YYYY-MM
  tokensUsed: bigint("tokens_used", { mode: "bigint" }).default(sql`0`),
  generationsCount: integer("generations_count").default(0),
  projectsCount: integer("projects_count").default(0),
  apiCallsCount: integer("api_calls_count").default(0),
  totalCost: integer("total_cost").default(0), // Cost in cents
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  uniqueUserPeriod: unique().on(table.userId, table.billingPeriod),
}));

// Daily usage — per-day granularity for the dashboard/agents/analytics charts
// (week/month/year rollups). Complements the per-period userUsage aggregate.
export const usageDaily = pgTable("usage_daily", {
  userId: text("user_id").notNull(), // -> neon_auth.users_sync.id
  date: date("date").notNull(), // YYYY-MM-DD (UTC)
  tokens: bigint("tokens", { mode: "bigint" }).default(sql`0`).notNull(),
  generations: integer("generations").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  pk: primaryKey({ columns: [table.userId, table.date] }),
}));

// Invoices
export const invoices = pgTable("invoices", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(), // -> neon_auth.users_sync.id
  stripeInvoiceId: varchar("stripe_invoice_id", { length: 255 }),
  subscriptionId: uuid("subscription_id").references(() => userSubscriptions.id),
  amountDue: integer("amount_due").notNull(),
  amountPaid: integer("amount_paid").default(0),
  currency: varchar("currency", { length: 3 }).default("usd"),
  status: varchar("status", { length: 20 }).default("draft").notNull(),
  billingPeriodStart: timestamp("billing_period_start", { withTimezone: true }),
  billingPeriodEnd: timestamp("billing_period_end", { withTimezone: true }),
  dueDate: timestamp("due_date", { withTimezone: true }),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  invoicePdf: text("invoice_pdf"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// Payment transactions
export const paymentTransactions = pgTable("payment_transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(), // -> neon_auth.users_sync.id
  invoiceId: uuid("invoice_id").references(() => invoices.id),
  stripePaymentIntentId: varchar("stripe_payment_intent_id", { length: 255 }),
  stripeChargeId: varchar("stripe_charge_id", { length: 255 }),
  amount: integer("amount").notNull(),
  currency: varchar("currency", { length: 3 }).default("usd"),
  status: varchar("status", { length: 20 }).notNull(),
  paymentMethodId: uuid("payment_method_id").references(() => userPaymentMethods.id),
  failureReason: text("failure_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// ─── Workspaces / teams ──────────────────────────────────────────────────────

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
  name: varchar("name", { length: 128 }).notNull(), // workspace name
  ownerId: text("owner_id").notNull(), // -> neon_auth.users_sync.id
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const teamRoleEnum = pgEnum("team_role", ["owner", "editor", "viewer"]);
export const teamMemberStatusEnum = pgEnum("team_member_status", ["invited", "active"]);

// Workspace members + email invitations (Settings > Workspace).
export const teamMembers = pgTable("team_members", {
  id: uuid("id").primaryKey().defaultRandom(),
  teamId: uuid("team_id").references(() => teams.id, { onDelete: "cascade" }).notNull(),
  userId: text("user_id"), // -> neon_auth.users_sync.id; null until invite accepted
  invitedEmail: varchar("invited_email", { length: 255 }),
  role: teamRoleEnum("role").default("editor").notNull(),
  status: teamMemberStatusEnum("status").default("invited").notNull(),
  invitedAt: timestamp("invited_at", { withTimezone: true }).defaultNow(),
  joinedAt: timestamp("joined_at", { withTimezone: true }),
}, (table) => ({
  uniqueTeamMember: unique().on(table.teamId, table.userId),
}));

// ─── Templates ───────────────────────────────────────────────────────────────

export const templateComplexityEnum = pgEnum("template_complexity", [
  "beginner",
  "intermediate",
  "advanced",
]);

export const templates = pgTable("templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 200 }).notNull(),
  description: text("description").notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  tags: jsonb("tags").default([]), // string[]
  techStack: jsonb("tech_stack").default([]), // string[]
  complexity: templateComplexityEnum("complexity").default("intermediate").notNull(),
  authorId: text("author_id"), // -> neon_auth.users_sync.id; null = official/PromptForge
  authorName: varchar("author_name", { length: 128 }),
  thumbnailUrl: text("thumbnail_url"),
  isOfficial: boolean("is_official").default(false).notNull(),
  isFeatured: boolean("is_featured").default(false).notNull(),
  downloadsCount: integer("downloads_count").default(0).notNull(),
  ratingAvg: numeric("rating_avg", { precision: 3, scale: 2 }).default("0"),
  ratingCount: integer("rating_count").default(0).notNull(),
  sourceProjectId: uuid("source_project_id"), // set when a user publishes a project as a template
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// Per-user rating (drives templates.ratingAvg / ratingCount honestly).
export const templateRatings = pgTable("template_ratings", {
  id: uuid("id").primaryKey().defaultRandom(),
  templateId: uuid("template_id").references(() => templates.id, { onDelete: "cascade" }).notNull(),
  userId: text("user_id").notNull(), // -> neon_auth.users_sync.id
  rating: integer("rating").notNull(), // 1-5
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  uniqueUserTemplate: unique().on(table.templateId, table.userId),
}));

// "Use Template" installs (drives downloadsCount + links to the created project).
export const templateInstalls = pgTable("template_installs", {
  id: uuid("id").primaryKey().defaultRandom(),
  templateId: uuid("template_id").references(() => templates.id, { onDelete: "cascade" }).notNull(),
  userId: text("user_id").notNull(), // -> neon_auth.users_sync.id
  projectId: uuid("project_id"), // the project created from this template
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ─── Projects & generation ───────────────────────────────────────────────────

export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(), // -> neon_auth.users_sync.id
  teamId: uuid("team_id").references(() => teams.id),
  title: varchar("title", { length: 256 }).notNull(),
  description: text("description").notNull(),
  /** Full original idea/brief used as AI context. `description` may later be
   *  shortened (by the analyzer agent, or a user edit) without losing this. */
  prompt: text("prompt"),
  techPreferences: jsonb("tech_preferences").default({}),
  /** Ted-style project memory: facts, constraints, stack, preferences. Also
   *  holds the domains captured at creation (DomainItem[]). */
  memory: jsonb("memory").default({
    schema: 1,
    facts: [],
    constraints: [],
    stack: [],
    preferences: {},
    domains: [],
  }),
  scaleTarget: scaleTargetEnum("scale_target").default("medium"),
  status: projectStatusEnum("status").default("draft"),
  generationCount: integer("generation_count").default(0),
  isPublic: boolean("is_public").default(false),
  createdFromTemplateId: uuid("created_from_template_id").references(() => templates.id),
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
    .references(() => projects.id, { onDelete: "cascade" })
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
    .references(() => generationJobs.id, { onDelete: "cascade" })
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
  "scalability_analysis",
  "testing_strategy",
  "devops_pipeline",
]);

export const documents = pgTable("documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id")
    .references(() => projects.id, { onDelete: "cascade" })
    .notNull(),
  jobId: uuid("job_id").references(() => generationJobs.id, { onDelete: "cascade" }),
  agentExecutionId: uuid("agent_execution_id").references(
    () => agentExecutions.id,
    { onDelete: "cascade" }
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

// ─── Prompt enhancer (flat — single-shot original→enhanced, no threads) ──────

export const enhancementLevelEnum = pgEnum("enhancement_level", [
  "standard",
  "detailed",
  "advanced",
]);

export const promptEnhancements = pgTable("prompt_enhancements", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(), // -> neon_auth.users_sync.id
  originalPrompt: text("original_prompt").notNull(),
  enhancedPrompt: text("enhanced_prompt").notNull(),
  model: varchar("model", { length: 100 }),
  level: enhancementLevelEnum("level").default("standard").notNull(),
  creativity: integer("creativity").default(50), // 0-100
  qualityScore: integer("quality_score"), // 0-100
  isSaved: boolean("is_saved").default(false).notNull(), // bookmarked vs. ephemeral run
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ─── Domains ─────────────────────────────────────────────────────────────────

export const domainSearchModeEnum = pgEnum("domain_search_mode", [
  "direct",
  "idea_based",
]);
export const domainWatchlistTypeEnum = pgEnum("domain_watchlist_type", [
  "buy",
  "offer",
  "premium",
]);

export const domainSearches = pgTable("domain_searches", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(), // -> neon_auth.users_sync.id
  query: text("query").notNull(),
  mode: domainSearchModeEnum("mode").default("direct").notNull(),
  category: varchar("category", { length: 100 }),
  tld: varchar("tld", { length: 20 }),
  results: jsonb("results").default([]), // DomainResult[]
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const domainWatchlist = pgTable("domain_watchlist", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(), // -> neon_auth.users_sync.id
  domain: varchar("domain", { length: 255 }).notNull(),
  tld: varchar("tld", { length: 20 }),
  priceLabel: varchar("price_label", { length: 50 }),
  type: domainWatchlistTypeEnum("type").default("buy").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  uniqueUserDomain: unique().on(table.userId, table.domain),
}));

// ─── Notifications ───────────────────────────────────────────────────────────

export const notificationTypeEnum = pgEnum("notification_type", [
  "project",
  "domain",
  "system",
  "mail",
]);

export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(), // -> neon_auth.users_sync.id
  title: varchar("title", { length: 256 }).notNull(),
  sub: text("sub"),
  type: notificationTypeEnum("type").default("system").notNull(),
  link: text("link"),
  read: boolean("read").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ─── Integrations (catalog stays static in code; we persist per-user state) ──

export const integrationStatusEnum = pgEnum("integration_status", [
  "connected",
  "disconnected",
  "error",
  "configuring",
]);

export const userIntegrations = pgTable("user_integrations", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(), // -> neon_auth.users_sync.id
  integrationKey: varchar("integration_key", { length: 100 }).notNull(), // 'vercel','github',...
  status: integrationStatusEnum("status").default("disconnected").notNull(),
  config: jsonb("config").default({}),
  connectedAt: timestamp("connected_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  uniqueUserIntegration: unique().on(table.userId, table.integrationKey),
}));

/** Encrypted PATs for repository exports. Never return ciphertext through the API. */
export const repositoryCredentials = pgTable("repository_credentials", {
  userId: text("user_id").notNull(),
  provider: varchar("provider", { length: 16 }).notNull(),
  ciphertext: text("ciphertext").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  ownerProvider: primaryKey({ columns: [table.userId, table.provider] }),
}));

// ─── Sharing ─────────────────────────────────────────────────────────────────

export const shareAccessEnum = pgEnum("share_access_level", [
  "view",
  "comment",
  "edit"
]);

export const shareLinks = pgTable("share_links", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id")
    .references(() => projects.id, { onDelete: "cascade" })
    .notNull(),
  createdBy: text("created_by").notNull(), // -> neon_auth.users_sync.id
  shareToken: varchar("share_token", { length: 128 }).unique().notNull(),
  access: shareAccessEnum("access").default("view").notNull(),
  password: varchar("password", { length: 255 }), // Hashed password for protected links
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  isActive: boolean("is_active").default(true),
  allowedEmails: jsonb("allowed_emails").default([]), // Array of allowed email addresses
  clickCount: integer("click_count").default(0),
  lastAccessedAt: timestamp("last_accessed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const shareAccess = pgTable("share_access", {
  id: uuid("id").primaryKey().defaultRandom(),
  shareLinkId: uuid("share_link_id")
    .references(() => shareLinks.id, { onDelete: "cascade" })
    .notNull(),
  email: varchar("email", { length: 255 }),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  accessedAt: timestamp("accessed_at", { withTimezone: true }).defaultNow(),
});

// ─── Export ──────────────────────────────────────────────────────────────────

export const exportStatusEnum = pgEnum("export_status", [
  "pending",
  "processing",
  "completed",
  "failed"
]);

export const exportFormatEnum = pgEnum("export_format", [
  "markdown",
  "pdf",
  "json",
  "zip"
]);

export const exportJobs = pgTable("export_jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id")
    .references(() => projects.id, { onDelete: "cascade" })
    .notNull(),
  userId: text("user_id").notNull(), // -> neon_auth.users_sync.id
  format: exportFormatEnum("format").notNull(),
  status: exportStatusEnum("status").default("pending").notNull(),
  filePath: text("file_path"),
  downloadUrl: text("download_url"),
  options: jsonb("options").default({}), // Include specific documents, formatting options, etc.
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }), // Download link expiration
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// ─── Audit logs ──────────────────────────────────────────────────────────────

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id"), // -> neon_auth.users_sync.id (nullable for anonymous/system)
  action: varchar("action", { length: 50 }).notNull(),
  resource: varchar("resource", { length: 100 }).notNull(),
  resourceId: varchar("resource_id", { length: 255 }),
  ipAddress: varchar("ip_address", { length: 45 }).notNull(),
  userAgent: text("user_agent"),
  metadata: jsonb("metadata").default({}),
  status: varchar("status", { length: 20 }).notNull(), // success, failure, error
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});
