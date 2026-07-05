-- Add billing and subscription tables

-- Subscription plans table
CREATE TABLE IF NOT EXISTS "subscription_plans" (
	"id" varchar(50) PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"price_monthly" integer NOT NULL, -- Price in cents
	"price_yearly" integer NOT NULL, -- Price in cents
	"stripe_price_monthly" varchar(255),
	"stripe_price_yearly" varchar(255),
	"features" jsonb DEFAULT '{}' NOT NULL,
	"limits" jsonb DEFAULT '{}' NOT NULL, -- Usage limits
	"is_active" boolean DEFAULT true,
	"sort_order" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);

-- User subscriptions table
CREATE TABLE IF NOT EXISTS "user_subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"plan_id" varchar(50) NOT NULL,
	"stripe_subscription_id" varchar(255),
	"stripe_customer_id" varchar(255),
	"status" varchar(20) DEFAULT 'active' NOT NULL, -- active, canceled, past_due, unpaid
	"billing_cycle" varchar(10) DEFAULT 'monthly' NOT NULL, -- monthly, yearly
	"current_period_start" timestamp with time zone,
	"current_period_end" timestamp with time zone,
	"cancel_at_period_end" boolean DEFAULT false,
	"canceled_at" timestamp with time zone,
	"trial_start" timestamp with time zone,
	"trial_end" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);

-- User payment methods table
CREATE TABLE IF NOT EXISTS "user_payment_methods" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"stripe_payment_method_id" varchar(255) NOT NULL,
	"type" varchar(20) NOT NULL, -- card, bank_account, etc.
	"brand" varchar(50), -- visa, mastercard, etc.
	"last4" varchar(4),
	"exp_month" integer,
	"exp_year" integer,
	"is_default" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);

-- Usage tracking table for billing periods
CREATE TABLE IF NOT EXISTS "user_usage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"billing_period" varchar(7) NOT NULL, -- YYYY-MM format
	"tokens_used" bigint DEFAULT 0,
	"generations_count" integer DEFAULT 0,
	"projects_count" integer DEFAULT 0,
	"api_calls_count" integer DEFAULT 0,
	"total_cost" integer DEFAULT 0, -- Cost in cents
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	UNIQUE("user_id", "billing_period")
);

-- Invoices table
CREATE TABLE IF NOT EXISTS "invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"stripe_invoice_id" varchar(255),
	"subscription_id" uuid,
	"amount_due" integer NOT NULL, -- Amount in cents
	"amount_paid" integer DEFAULT 0,
	"currency" varchar(3) DEFAULT 'usd',
	"status" varchar(20) DEFAULT 'draft' NOT NULL, -- draft, open, paid, void, uncollectible
	"billing_period_start" timestamp with time zone,
	"billing_period_end" timestamp with time zone,
	"due_date" timestamp with time zone,
	"paid_at" timestamp with time zone,
	"invoice_pdf" text, -- URL to PDF
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);

-- Payment transactions table
CREATE TABLE IF NOT EXISTS "payment_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"invoice_id" uuid,
	"stripe_payment_intent_id" varchar(255),
	"stripe_charge_id" varchar(255),
	"amount" integer NOT NULL, -- Amount in cents
	"currency" varchar(3) DEFAULT 'usd',
	"status" varchar(20) NOT NULL, -- succeeded, pending, failed, canceled, requires_action
	"payment_method_id" uuid,
	"failure_reason" text,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);

-- Add foreign key constraints
ALTER TABLE "user_subscriptions" ADD CONSTRAINT "user_subscriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE cascade;
ALTER TABLE "user_subscriptions" ADD CONSTRAINT "user_subscriptions_plan_id_subscription_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "subscription_plans"("id");

ALTER TABLE "user_payment_methods" ADD CONSTRAINT "user_payment_methods_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE cascade;

ALTER TABLE "user_usage" ADD CONSTRAINT "user_usage_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE cascade;

ALTER TABLE "invoices" ADD CONSTRAINT "invoices_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE cascade;
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_subscription_id_user_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "user_subscriptions"("id");

ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE cascade;
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id");
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_payment_method_id_user_payment_methods_id_fk" FOREIGN KEY ("payment_method_id") REFERENCES "user_payment_methods"("id");

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS "idx_user_subscriptions_user_id" ON "user_subscriptions" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_user_subscriptions_status" ON "user_subscriptions" ("status");
CREATE INDEX IF NOT EXISTS "idx_user_subscriptions_stripe_subscription_id" ON "user_subscriptions" ("stripe_subscription_id");
CREATE INDEX IF NOT EXISTS "idx_user_subscriptions_stripe_customer_id" ON "user_subscriptions" ("stripe_customer_id");

CREATE INDEX IF NOT EXISTS "idx_user_payment_methods_user_id" ON "user_payment_methods" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_user_payment_methods_stripe_payment_method_id" ON "user_payment_methods" ("stripe_payment_method_id");

CREATE INDEX IF NOT EXISTS "idx_user_usage_user_id_billing_period" ON "user_usage" ("user_id", "billing_period");

CREATE INDEX IF NOT EXISTS "idx_invoices_user_id" ON "invoices" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_invoices_status" ON "invoices" ("status");
CREATE INDEX IF NOT EXISTS "idx_invoices_stripe_invoice_id" ON "invoices" ("stripe_invoice_id");

CREATE INDEX IF NOT EXISTS "idx_payment_transactions_user_id" ON "payment_transactions" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_payment_transactions_status" ON "payment_transactions" ("status");
CREATE INDEX IF NOT EXISTS "idx_payment_transactions_stripe_payment_intent_id" ON "payment_transactions" ("stripe_payment_intent_id");

-- Insert default subscription plans
INSERT INTO "subscription_plans" ("id", "name", "description", "price_monthly", "price_yearly", "features", "limits", "sort_order") VALUES
('free', 'Free', 'Perfect for getting started with AI-powered project planning', 0, 0, 
 '{"generations": 5, "projects": 3, "agents": ["analyzer", "business_analysis"], "export_formats": ["markdown"], "support": "community"}',
 '{"monthly_tokens": 50000, "monthly_generations": 5, "max_projects": 3, "max_team_members": 1}',
 1),
 
('starter', 'Starter', 'Ideal for individuals and small teams building projects', 1900, 19000,
 '{"generations": 50, "projects": 15, "agents": ["analyzer", "business_analysis", "prd", "user_stories", "architecture"], "export_formats": ["markdown", "pdf"], "support": "email"}',
 '{"monthly_tokens": 500000, "monthly_generations": 50, "max_projects": 15, "max_team_members": 3}',
 2),
 
('professional', 'Professional', 'Advanced features for growing teams and complex projects', 4900, 49000,
 '{"generations": 200, "projects": 50, "agents": "all", "export_formats": ["markdown", "pdf", "json"], "support": "priority", "api_access": true}',
 '{"monthly_tokens": 2000000, "monthly_generations": 200, "max_projects": 50, "max_team_members": 10}',
 3),
 
('enterprise', 'Enterprise', 'Custom solutions for large organizations with dedicated support', 9900, 99000,
 '{"generations": "unlimited", "projects": "unlimited", "agents": "all", "export_formats": "all", "support": "dedicated", "api_access": true, "sso": true, "custom_agents": true}',
 '{"monthly_tokens": 10000000, "monthly_generations": 1000, "max_projects": 200, "max_team_members": 50}',
 4);