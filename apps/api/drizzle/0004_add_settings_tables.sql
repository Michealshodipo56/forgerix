-- Create user_settings table
CREATE TABLE IF NOT EXISTS "user_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"theme" varchar(20) DEFAULT 'system',
	"language" varchar(10) DEFAULT 'en',
	"timezone" varchar(50) DEFAULT 'UTC',
	"date_format" varchar(20) DEFAULT 'MM/dd/yyyy',
	"time_format" varchar(10) DEFAULT '12h',
	"notifications" jsonb DEFAULT '{"email":true,"push":true,"generationComplete":true,"weeklyReport":false,"newFeatures":true,"marketing":false}',
	"privacy" jsonb DEFAULT '{"profilePublic":false,"shareUsageData":true,"allowAnalytics":true}',
	"preferences" jsonb DEFAULT '{"autoSave":true,"defaultProjectVisibility":"private","compactMode":false,"showTutorials":true}',
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);

-- Create user_ai_providers table
CREATE TABLE IF NOT EXISTS "user_ai_providers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"provider_id" varchar(50) NOT NULL,
	"provider_name" varchar(100) NOT NULL,
	"api_key" text,
	"base_url" text,
	"is_enabled" boolean DEFAULT false,
	"is_default" boolean DEFAULT false,
	"configuration" jsonb DEFAULT '{}',
	"rate_limits" jsonb DEFAULT '{}',
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);

-- Create user_model_preferences table  
CREATE TABLE IF NOT EXISTS "user_model_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"agent_type" "agent_type" NOT NULL,
	"model_id" varchar(100),
	"provider_id" varchar(50),
	"temperature" real DEFAULT 0.7,
	"max_tokens" integer DEFAULT 4000,
	"custom_instructions" text,
	"retry_attempts" integer DEFAULT 3,
	"timeout" integer DEFAULT 120,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);

-- Add foreign key constraints
DO $$ BEGIN
 ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "user_ai_providers" ADD CONSTRAINT "user_ai_providers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "user_model_preferences" ADD CONSTRAINT "user_model_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS "user_settings_user_id_idx" ON "user_settings"("user_id");
CREATE INDEX IF NOT EXISTS "user_ai_providers_user_id_idx" ON "user_ai_providers"("user_id");
CREATE INDEX IF NOT EXISTS "user_ai_providers_user_id_provider_id_idx" ON "user_ai_providers"("user_id", "provider_id");
CREATE INDEX IF NOT EXISTS "user_model_preferences_user_id_idx" ON "user_model_preferences"("user_id");
CREATE INDEX IF NOT EXISTS "user_model_preferences_user_id_agent_type_idx" ON "user_model_preferences"("user_id", "agent_type");