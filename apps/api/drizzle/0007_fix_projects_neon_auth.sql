-- Align projects table with Neon Auth identity model (soft user_id refs).
-- Fixes: "Invalid project data" on create caused by FK to legacy public.users
-- and missing memory column.

ALTER TABLE "projects" DROP CONSTRAINT IF EXISTS "projects_user_id_users_id_fk";

-- Neon Auth subject IDs are text; keep UUID strings compatible via cast
ALTER TABLE "projects"
  ALTER COLUMN "user_id" TYPE text USING "user_id"::text;

ALTER TABLE "projects"
  ADD COLUMN IF NOT EXISTS "memory" jsonb
  DEFAULT '{"schema":1,"facts":[],"constraints":[],"stack":[],"preferences":{}}'::jsonb;
