-- Project memory (Ted/Entity-inspired facts + constraints for generation continuity)
ALTER TABLE "projects"
ADD COLUMN IF NOT EXISTS "memory" jsonb DEFAULT '{"schema":1,"facts":[],"constraints":[],"stack":[],"preferences":{}}'::jsonb;
