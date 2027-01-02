# Forgerix launch fixes: release and acceptance

This change updates both the web app and the Oracle API. The inbox uses the existing `notifications` table. Apply the additive `apps/api/drizzle/0011_add_repository_credentials.sql` migration to enable saved repository tokens. On Oracle, create a dedicated API-only `REPOSITORY_TOKEN_ENCRYPTION_KEY` (64 hex characters from `openssl rand -hex 32`) and store it with the existing service secrets. Without a valid key the app explicitly permits only one-time exports; ciphertext is never returned to the browser. Keep the key stable across releases or users will need to replace saved tokens. Check that the table exists in the target database before deploying if the Oracle database predates the current schema. Deploy the API first so the new authenticated inbox and current generation progress are available before the web app switches to them.

## Verify before deploying

- Run `npm run lint:regressions`, `npm run typecheck`, `npm test`, and `npm run build`.
- `npm run lint` still shows existing lint debt. The baseline is a temporary regression gate. Don't refresh it to suppress new diagnostics.
- Use the current Oracle release procedure and keep the previous known-good API and Vercel deployments available. This change does not configure payments or reactivate the suspended Render service.

## Verify after deploying

1. Run `SMOKE_ATTEMPTS=1 npm run smoke:production` to check the web app, the primary API, PostgreSQL and Redis. Set `PRODUCTION_FALLBACK_API_URL` only for an active backup that should take traffic.
2. Sign in with a disposable test account. Confirm there is no Workspace placeholder and the previous Workspace URL goes to settings. Existing workspace settings and team management remain available.
3. Start Quick plan and reopen it from the dashboard after signing out and back in. Verify the current agent, elapsed time and progress match the running job. Then test a Full blueprint, including the state after the tab is closed, and verify the completion notification after reopening the app. All AI operations can still depend on the selected provider's availability.
4. Run AI Brainstorm with a normal short product brief on a built-in model. Verify actual name suggestions and separately checked domain statuses. If the provider is unavailable, verify that retry guidance refers to names, not documents.
5. Open a project containing more than one completed document. Test Share, inspect the single ZIP, and check an installed share target on a phone and the Download ZIP fallback on desktop. Test GitHub Export twice with a disposable account and different test repository names. Save the token on the first export, verify the next uses it without showing or sending it from the browser, and then forget it. Confirm another user has no access to the saved token. Check the separate dashboard Download ZIP action. Create a test workspace invitation without an email and confirm that a link is created; don't share it outside the test. Invitation acceptance and revocation still need a collaboration test before public launch.
6. Sign in to another disposable user in the same browser. Verify the inbox, mark-as-read and clear actions remain isolated. Review mobile layout, controlled password recovery, and OAuth round trips before public launch.

Public share links and paid plans are not enabled by this release. Generated document ZIP files go directly to the device share sheet (or download for manual sharing); no public share link is created.

## Provider-key protection (January QA)

Provider metadata APIs return a `hasKey` indicator instead of any raw saved key. Saved-key verification calls the selected provider's model-list endpoint and does not generate text. Public project-link API routes now explicitly return HTTP 410; local ZIP/text sharing remains supported.

**Existing deployments:** `user_ai_providers.api_key` historically contained base64, not authenticated encryption. A shared, stable 32-byte key encoded as exactly 64 hex characters is required for new AES-256-GCM writes. Configure `SETTINGS_ENCRYPTION_KEY` with the **same** securely generated value on every API host sharing the database (Render and Oracle), and ensure all hosts have this release before enabling SETTINGS_ENCRYPTION_WRITE_V1=true or migrating any legacy records. Never put that value into Git, client variables, logs, or reports. Without it, legacy credential reads/writes remain compatible; do not describe them as encrypted.

Create a database backup and verify it can be restored before running the migration. Disable key changes during the maintenance window. From `apps/api`, using the existing secure database connection and configured shared key, run:

```bash
npx tsx src/scripts/migrate-provider-keys.ts
# After reviewing the counts, explicitly apply:
npx tsx src/scripts/migrate-provider-keys.ts --apply
# Re-run dry-run: legacyRows should be zero.
npx tsx src/scripts/migrate-provider-keys.ts
```

Only row counts are printed. Each write is authenticated to the account and provider; a concurrent edit aborts the transaction. Confirm an existing test credential still lists its intended provider's models after migrating. Do not deploy a pre-encryption API against migrated rows; rollback requires an encryption-aware release or coordinated restore. Repository export has its own distinct `REPOSITORY_TOKEN_ENCRYPTION_KEY` requirement.

## Browser-free PDF exports

PDF exports use PDFKit with embedded DejaVu and Noto fonts instead of launching Chromium, so the free Render Node fallback does not need a downloaded browser or sandbox exception. Markdown headings, lists, tables, code, and source links/images as literal text are rendered offline; no external resource requests or executable HTML. Source is bounded to 750 kB and 64 documents; page/output limits prevent an oversized export from exhausting a small host. If a limit is exceeded or a script is not covered by the bundled fonts, the job fails explicitly and directs users to Markdown or ZIP for exact source. Common Latin/Greek/Cyrillic, Nigerian currency, technical symbols and common emoji are verified; not every Unicode script is covered. Fonts are redistributed by their npm packages under their accompanying licenses.
