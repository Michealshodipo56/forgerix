-- Store the full original idea/brief separately from the (short, user-facing) description.
ALTER TABLE "projects"
ADD COLUMN IF NOT EXISTS "prompt" text;
