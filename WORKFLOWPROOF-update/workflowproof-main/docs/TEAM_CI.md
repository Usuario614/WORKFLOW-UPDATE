# Team & CI

USD 199 per 30 days, manually renewed, for one purchasing organization. Includes Agency reporting and internal commercial CLI/CI use. Obtain an expiring signed team_ci license from the seller after verified payment. Store it as a private CI secret/file; never commit it.

`node scripts/audit-workflow.cjs workflows --summary-only --commercial --license /private/license.json`

Directories recurse through JSON exports and reject symlinks, empty inputs and files over 10MB. --summary-only emits indices, score, open counts and gates; no workflow/file names or raw parse errors. Exit 0 pass, 1 open High/Critical, 2 invalid input/license/analysis. The wrapper scripts/ci-gate.cjs provides an aggregate GitHub summary. Licensing is also contractual; editing an open client is not prevented by DRM.
