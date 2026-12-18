# WFP 0.14.2 — verified release-kit corrections

## Corrected

- Fixed the supplied report renderer's broken Markdown string and comparisons against optional openCritical/openHigh counts; integrated its report header/KPI design into the maintained app.
- Kept logos local and reports escaped/redacted. Added server-checked expiry-aware attribution removal while preserving free exports.
- Added billing provider/subscription metadata, a service-only billing update RPC, a bounded branding RPC and owner-only entitlement reads. Paid saves enforce status and expiry in SQL.
- Added an atomic upgrade compatible with original v0.13.1, v0.14.1 and the Gemini kit. Legacy waitlist data is retained privately rather than silently enrolled as consenting leads.
- Replaced permissive shell CI with a recursively scanning Node gate: missing/empty input fails, parser errors do not expose content, and only aggregate results are published.

## Verified

`npm run verify` passes locally: TypeScript, the 16 engine scenarios, 7 CLI/graph regressions, report/redaction/injection tests, synthetic 64-node import/CLI/report, React rendering of three plans, consent-only telemetry, entitlement/attribution/CI edge cases, four PostgreSQL installation/upgrade routes and the production build. The corrected source extracted from the uploaded ZIP also has zero TypeScript diagnostics.

Database tests run in a real PostgreSQL-compatible PGlite engine with isolated synthetic users. No live customer data is read or changed. This does not assert deployed Supabase or remote GitHub CI has been tested.

## External activation still required

Apply the tested migration to the actual Supabase project and deploy the matching build through the existing host. The local environment has no Supabase administrative connection; Render/Supabase connectors are available but not installed. Manual USD alias instructions remain configured for Argentine accounts. No transfer, provider account, automatic billing/webhook or paid subscription has been activated by this release.

Terms/refund drafts still require confirmed seller details. Browser/mobile visual checks remain unverified because the available browser could not be opened during earlier attempts; local code/SQL checks are not presented as visual QA.
