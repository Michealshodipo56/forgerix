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

// User settings and preferences
export const userSettings = pgTable("user_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id).notNull(),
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
  preferences: jsonb("preferences").default({
    autoSave: true,
    defaultProjectVisibility: "private",
    compactMode: false,
    showTutorials: true,
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// AI provider configurations for users
export const userAIProviders = pgTable("user_ai_providers", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id).notNull(),
  providerId: varchar("provider_id", { length: 50 }).notNull(), // openai, anthropic, openrouter, etc.
  providerName: varchar("provider_name", { length: 100 }).notNull(),
  apiKey: text("api_key"), // Encrypted
  baseUrl: text("base_url"),
  isEnabled: boolean("is_enabled").default(false),
  isDefault: boolean("is_default").default(false),
  configuration: jsonb("configuration").default({}), // Provider-specific config
  rateLimits: jsonb("rate_limits").default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// AI model preferences for users
export const userModelPreferences = pgTable("user_model_preferences", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id).notNull(),
  agentType: agentTypeEnum("agent_type").notNull(),
  modelId: varchar("model_id", { length: 100 }),
  providerId: varchar("provider_id", { length: 50 }),
  temperature: real("temperature").default(0.7),
  maxTokens: integer("max_tokens").default(4000),
  customInstructions: text("custom_instructions"),
  retryAttempts: integer("retry_attempts").default(3),
  timeout: integer("timeout").default(120),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// Billing and subscription tables

// Subscription plans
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
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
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
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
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

// User usage tracking
export const userUsage = pgTable("user_usage", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  billingPeriod: varchar("billing_period", { length: 7 }).notNull(), // YYYY-MM
  tokensUsed: bigint("tokens_used", { mode: "bigint" }).default(BigInt(0)),
  generationsCount: integer("generations_count").default(0),
  projectsCount: integer("projects_count").default(0),
  apiCallsCount: integer("api_calls_count").default(0),
  totalCost: integer("total_cost").default(0), // Cost in cents
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  uniqueUserPeriod: unique().on(table.userId, table.billingPeriod),
}));

// Invoices
export const invoices = pgTable("invoices", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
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
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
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

// Add indexes for billing tables
export const billingIndexes = {
  userSubscriptionsUserId: index("idx_user_subscriptions_user_id").on(userSubscriptions.userId),
  userSubscriptionsStatus: index("idx_user_subscriptions_status").on(userSubscriptions.status),
  userSubscriptionsStripeId: index("idx_user_subscriptions_stripe_subscription_id").on(userSubscriptions.stripeSubscriptionId),
  userSubscriptionsStripeCustomerId: index("idx_user_subscriptions_stripe_customer_id").on(userSubscriptions.stripeCustomerId),
  userPaymentMethodsUserId: index("idx_user_payment_methods_user_id").on(userPaymentMethods.userId),
  userPaymentMethodsStripeId: index("idx_user_payment_methods_stripe_payment_method_id").on(userPaymentMethods.stripePaymentMethodId),
  userUsageUserIdPeriod: index("idx_user_usage_user_id_billing_period").on(userUsage.userId, userUsage.billingPeriod),
  invoicesUserId: index("idx_invoices_user_id").on(invoices.userId),
  invoicesStatus: index("idx_invoices_status").on(invoices.status),
  invoicesStripeId: index("idx_invoices_stripe_invoice_id").on(invoices.stripeInvoiceId),
  paymentTransactionsUserId: index("idx_payment_transactions_user_id").on(paymentTransactions.userId),
  paymentTransactionsStatus: index("idx_payment_transactions_status").on(paymentTransactions.status),
  paymentTransactionsStripeId: index("idx_payment_transactions_stripe_payment_intent_id").on(paymentTransactions.stripePaymentIntentId),
};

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

// Sharing functionality tables
export const shareAccessEnum = pgEnum("share_access", [
  "view",
  "comment",
  "edit"
]);

export const shareLinks = pgTable("share_links", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id")
    .references(() => projects.id)
    .notNull(),
  createdBy: uuid("created_by")
    .references(() => users.id)
    .notNull(),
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
    .references(() => shareLinks.id)
    .notNull(),
  email: varchar("email", { length: 255 }),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  accessedAt: timestamp("accessed_at", { withTimezone: true }).defaultNow(),
});

// Export jobs table for tracking export operations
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
    .references(() => projects.id)
    .notNull(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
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
// Audit logs for security and compliance
export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id),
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