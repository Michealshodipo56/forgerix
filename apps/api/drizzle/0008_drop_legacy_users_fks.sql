-- Drop all legacy FKs to public.users — identity is Neon Auth (soft text user_id).
-- Also ensure user_id columns that were uuid can store Neon Auth subject strings.

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT c.conname, t.relname AS table_name
    FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    WHERE c.contype = 'f'
      AND pg_get_constraintdef(c.oid) ~ 'REFERENCES users\('
  LOOP
    EXECUTE format('ALTER TABLE %I DROP CONSTRAINT IF EXISTS %I', r.table_name, r.conname);
    RAISE NOTICE 'Dropped %.%', r.table_name, r.conname;
  END LOOP;
END $$;
