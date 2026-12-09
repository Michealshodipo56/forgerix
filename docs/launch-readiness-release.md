# Forgerix launch fixes: release and acceptance

This change updates both the web app and the Oracle API. The inbox uses the existing `notifications` table and does not add a schema migration. Check that the table exists in the target database before deploying if the Oracle database predates the current schema. Deploy the API first so the new authenticated inbox and current generation progress are available before the web app switches to them.

## Verify before deploying

- Run `npm run lint:regressions`, `npm run typecheck`, `npm test`, and `npm run build`.
- `npm run lint` still shows existing lint debt. The baseline is a temporary regression gate. Don't refresh it to suppress new diagnostics.
- Use the current Oracle release procedure and keep the previous known-good API and Vercel deployments available. This change does not configure payments or reactivate the suspended Render service.

## Verify after deploying

1. Run `SMOKE_ATTEMPTS=1 npm run smoke:production` to check the web app, the primary API, PostgreSQL and Redis. Set `PRODUCTION_FALLBACK_API_URL` only for an active backup that should take traffic.
2. Sign in with a disposable test account. Confirm there is no Workspace placeholder and the previous Workspace URL goes to settings. Existing workspace settings and team management remain available.
3. Start Quick plan and reopen it from the dashboard after signing out and back in. Verify the current agent, elapsed time and progress match the running job. Then test a Full blueprint, including the state after the tab is closed, and verify the completion notification after reopening the app. All AI operations can still depend on the selected provider's availability.
4. Run AI Brainstorm with a normal short product brief on a built-in model. Verify actual name suggestions and separately checked domain statuses. If the provider is unavailable, verify that retry guidance refers to names, not documents.
5. Open a project containing more than one completed document. Test the project and header ZIP downloads and open the archive. Confirm repository export is presented separately. Create a test workspace invitation without an email and confirm that a link is created; don't share it outside the test. Invitation acceptance and revocation still need a collaboration test before public launch.
6. Sign in to another disposable user in the same browser. Verify the inbox, mark-as-read and clear actions remain isolated. Review mobile layout, controlled password recovery, and OAuth round trips before public launch.

Public share links and paid plans are not enabled by this release. Generated document ZIP files can still be shared by the user outside the app.
