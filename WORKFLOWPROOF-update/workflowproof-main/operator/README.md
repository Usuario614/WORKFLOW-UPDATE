# Merchant operations — private administration

These tools never verify a bank balance. Confirm actual received USD funds in the bank before issuing a license or synchronizing a paid plan. No screenshot, intake receipt or email alone proves settlement. Do not give customers operator access or upload this directory to the public website.

## License authority

The source and dist contain only a public Ed25519 verification key. A private authority was initialized on the original PC at:
`C:\Users\Soyse\Documents\Codex\2026-11-18\hay\work\wfp\WORKFLOWPROOF-update\workflowproof-main\operator\private\license-private.pem`

That key is deliberately excluded from Git and the ZIP. Preserve it securely if continuing to use the included build. On a new installation, initialize your own authority and rebuild BEFORE selling licenses:

```sh
node operator/license-authority.cjs init
npm run build
node operator/license-authority.cjs issue --plan agency_pro --subject CUSTOMER-001 --payment-reference VERIFIED-ORDER-001 --confirmed --days 30 --out customer-001.license.json
```

Use `--plan team_ci` for the Team tier. Send only the resulting signed license to that customer. They import it in the report export modal. The paid flag is verified cryptographically, with expiry; changing a local plan string does not activate it. The private ledger is `data-room/private/issued-licenses.jsonl`. Back up the key and ledger outside public hosting. A new authority invalidates old licenses unless you retain the old verification key/build. Never run init to rotate an established live authority without a migration plan.

Offline licenses cannot be remotely revoked before expiry; keep the default 30-day term. Cloud cancellation takes immediate effect for cloud entitlements. Client-side licensing is a commercial control, not DRM or a guarantee against source modification.

## Optional cloud billing receiver

Deploy the SQL compatibility installer first, then the Edge Function `manual-billing`. Set MANUAL_BILLING_WEBHOOK_SECRET (32+ random characters) in server secrets. SUPABASE_SERVICE_ROLE_KEY stays server-side. Deploy with `supabase functions deploy manual-billing --no-verify-jwt` because HMAC is validated inside the function. Do not disable HMAC validation. This is an operator webhook, not an Naranja X/Stripe integration.

The operator sends purchase, renewal or cancellation events after bank verification. Payload example (replace dates, IDs and reference; not a test to send unchanged):

```json
{"id":"ORDER-UNIQUE-0001","type":"purchase","userId":"AUTH-USER-UUID","plan":"agency_pro","occurredAt":"CURRENT-UTC-ISO","periodEnd":"UTC-ISO-30-DAYS-LATER","settlementReference":"VERIFIED-BANK-REFERENCE"}
```

Set WFP_BILLING_URL to the deployed HTTPS endpoint and WFP_BILLING_SECRET to the same secret, only in the operator environment. Then:

```sh
node operator/sync-cloud-billing.cjs order-event.json --confirmed
```

Events are HMAC-SHA256 signed with a five-minute transport timestamp. The server uses a private, atomic, service-role-only RPC: duplicates are idempotent, changed duplicate IDs and stale account events fail. Renewal uses a later event time and period end; cancellation disables cloud entitlement immediately. No secrets, payload or customer references are logged by the handler. Review platform logs/retention separately. Keep the endpoint and body out of public CI logs. This receiver is tested locally but is not deployed to a live project in this package.
