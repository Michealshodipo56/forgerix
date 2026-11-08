ALTER TYPE "public"."agent_type" ADD VALUE IF NOT EXISTS 'scalability';
--> statement-breakpoint
ALTER TYPE "public"."agent_type" ADD VALUE IF NOT EXISTS 'testing';
--> statement-breakpoint
ALTER TYPE "public"."agent_type" ADD VALUE IF NOT EXISTS 'devops';
--> statement-breakpoint
ALTER TYPE "public"."document_type" ADD VALUE IF NOT EXISTS 'scalability_analysis';
--> statement-breakpoint
ALTER TYPE "public"."document_type" ADD VALUE IF NOT EXISTS 'testing_strategy';
--> statement-breakpoint
ALTER TYPE "public"."document_type" ADD VALUE IF NOT EXISTS 'devops_pipeline';
