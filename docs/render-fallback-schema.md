## Render fallback compatibility

The production schema repair is additive; it does not create unused feature tables, backfill rows, delete records, or change Neon Auth. Only run with explicit approval after checking the target database. The applied SQL is:

```sql
BEGIN;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace WHERE n.nspname='public' AND t.typname='provider_connection_status') THEN
    CREATE TYPE public.provider_connection_status AS ENUM ('connected','invalid','unset');
  END IF;
END $$;
ALTER TABLE public.user_ai_providers ADD COLUMN IF NOT EXISTS connection_status public.provider_connection_status DEFAULT 'unset', ADD COLUMN IF NOT EXISTS last_tested_at timestamptz;
ALTER TABLE public.user_model_preferences ADD COLUMN IF NOT EXISTS system_prompt text;
COMMIT;
```

The three columns support existing unrestricted settings queries. Do not run a broad Drizzle schema push to fix this discrepancy. Unused template, daily usage, prompt history, domain history and integration tables remain deferred.

Oracle remains the primary API. `NEXT_PUBLIC_FALLBACK_API_URL` must point to the verified Render origin, not a suspended historical alias. Do not send credentials to liveness/readiness probes or install an external keepalive. A cold Render instance may take up to the bounded readiness window to wake.
