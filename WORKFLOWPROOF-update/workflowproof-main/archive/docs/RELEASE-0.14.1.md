# WFP 0.14.1 — agency launch corrections

Current prices: Handoff Sprint USD 149 one-time; planned Agency Pro USD 59/month; planned Team & CI USD 199/month.

Implemented: coherent landing/sample/docs, social metadata and PNG preview, branded free reports, handoff date, native booking and waitlist forms, Supabase migration for protected subscription fields and consent-based leads, private CI gate template, event-name-only opt-in analytics hooks, report preview, five FAQs, draft legal/refund pages and historical archive.

Pending external setup: seller identity/country, transfer alias/beneficiary/provider/scope or a real checkout link, Supabase migration deployment, analytics provider provisioning, verified payment webhook, recurring billing and enforceable commercial licensing. No field in a client redirect, uploaded receipt or user-editable auth metadata grants a plan.

The provided SQL enforces paid cloud-save access using service-owned plan/status/expiry values. These values cannot be written by public clients. A billing webhook has not been deployed or implemented because payment-provider provisioning is unresolved and the owner is considering manual USD transfers.
