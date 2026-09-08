-- Add missing template reference column expected by Drizzle schema
ALTER TABLE "projects"
  ADD COLUMN IF NOT EXISTS "created_from_template_id" uuid;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'templates'
  ) THEN
    BEGIN
      ALTER TABLE "projects"
        ADD CONSTRAINT "projects_created_from_template_id_templates_id_fk"
        FOREIGN KEY ("created_from_template_id") REFERENCES "templates"("id");
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
