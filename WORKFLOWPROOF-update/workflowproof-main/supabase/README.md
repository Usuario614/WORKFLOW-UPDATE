# Optional Supabase cloud

Local analysis, reports and signed offline licenses work without Supabase. The visible project wxsuzahuefguiraotbda was INACTIVE on the review date; no live installation is asserted.

For a new database run schema.sql; for an existing supported v0.13/v0.14 or monetization-kit schema, back up first and apply migrations/20261217_release_hardening.sql as the compatibility installer. It is reapplication-safe and tested against four schema paths. schema.sql already contains analytics/manual billing additions; do not create duplicates manually. Review historical leads kept privately by migration.

Configure auth site/redirect URLs, then VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY and rebuild. Anonymous/authenticated clients access private intake and waitlist through bounded RPCs; no public lead reads. Billing fields are protected; only service role can update entitlements. Test two separate users, trial limits, expiration/cancellation and report ownership in the live project before selling cloud history.

Funnel counters store UTC day, whitelisted event name and aggregate count; no content or identity. They are opt-in at the client and not unique-user/revenue metrics. Endpoint abuse is possible; enable host rate limits/retention and monitor quota. Raw database reads are private. No analytics provider subscription is required.

Manual cloud billing is optional: operator/README.md documents deploying functions/manual-billing with HMAC authentication and server secrets. Its atomic RPC rejects duplicate conflicts and stale events. This is not an automatic bank/PSP webhook. Provision an actual payment provider before adding international checkout/automatic recurring billing. Service-role keys must never enter the client build.
