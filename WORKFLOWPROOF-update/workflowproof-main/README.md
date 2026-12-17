# WorkflowProof — AI & Automation Governance Gate

Version 0.15.0. Local static governance for n8n agency handoffs: 60 deterministic rules, production gates, safe remediation, version comparison, accepted risks, share-safe evidence and executive reports.

Start with `LEEME-PRIMERO.md` (Spanish seller guide), `sales/EMPEZAR-A-VENDER.md`, `operator/README.md` and `docs/ESTADO-FINAL.md`.

```sh
npm ci
# Copy .env.example to .env.local if needed
npm run dev
npm run verify
npx playwright install chromium --only-shell
npm run test:browser
```

Node >=22 required. `dist/` is the production static site; serve it over HTTP(S), not file://. Only public configuration belongs in VITE_* variables. Cloud is optional. Supabase setup is in `supabase/README.md`.

Free Local $0; Handoff Sprint $149 once / up to three workflows; Agency Pro $59 / 30 days; Team & CI $199 / 30 days. Paid licenses are issued after manual settlement verification and manually renewed. No automatic recurring checkout is active. No minimum finding count or certification is promised.

`docs/CONTROL_MAPPING.md` classifies all rules against contextual OWASP references where relevant. `scripts/audit-workflow.cjs <file|directory> --summary-only` emits aggregate CI evidence without filenames. Exit codes: 0 clear of High/Critical, 1 blocked, 2 invalid input/license/error. Commercial CLI usage requires a valid Team & CI license under LICENSE.md; `--commercial --license FILE` verifies it.

Publish only dist/. Keep operator private keys, licenses, customer records and the internal data room private. See LICENSE.md and THIRD_PARTY_NOTICES.md. Archived documents are history, not current commercial terms.

The seller-only sales/ and operator/ folders are retained in the private merchant ZIP and excluded from the public repository together with data-room/. They are not required to build or test the local scanner. Removing current files from Git does not erase prior commits. Public legal pages intentionally identify the confirmed seller. .env.example contains public transfer setup, not access credentials.
