# WorkflowProof — AI & Automation Governance Gate

All 60 deterministic rules have a review classification below. These references describe related risk themes, not test equivalence, complete OWASP coverage or certification. A finding requires human review of the actual environment. Operational rules without a direct security mapping are identified explicitly.

References: [OWASP API Security Top 10 2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/) and [OWASP LLM Top 10 2025](https://genai.owasp.org/llm-top-10/).

| Rule | Contextual review references |
|---|---|
| GRAPH_INTEGRITY | Operational review; no direct OWASP mapping |
| HTTP_NO_RETRY | Operational review; no direct OWASP mapping |
| HTTP_CONTINUE_ON_FAIL | API10:2023 |
| HTTP_NO_TIMEOUT_HINT | API4:2023 |
| HTTP_STATIC_BEARER | API2:2023 |
| GENERIC_SECRET_LITERAL | API2:2023 |
| WEBHOOK_NO_AUTH_HINT | API2:2023 |
| WEBHOOK_SIDE_EFFECT_NO_DEDUP | API6:2023 |
| PAYMENT_NO_DEDUP_HINT | API6:2023 |
| AI_NO_STRUCTURED_OUTPUT_HINT | LLM05:2025 |
| AI_DIRECT_SIDE_EFFECT | LLM05:2025, LLM06:2025 |
| AI_PROMPT_INJECTION_SURFACE | LLM01:2025 |
| CODE_WITHOUT_ERROR_PATH | Operational review; no direct OWASP mapping |
| CODE_DYNAMIC_EVAL | Operational review; no direct OWASP mapping |
| DB_WRITE_NO_GUARD | Operational review; no direct OWASP mapping |
| DESTRUCTIVE_OPERATION | API6:2023 |
| IF_SINGLE_BRANCH | Operational review; no direct OWASP mapping |
| ORPHAN_NODE | Operational review; no direct OWASP mapping |
| DISABLED_NODE | Operational review; no direct OWASP mapping |
| NODE_WITHOUT_NOTES_CRITICAL | Operational review; no direct OWASP mapping |
| NO_ERROR_WORKFLOW | Operational review; no direct OWASP mapping |
| NO_TRIGGER | Operational review; no direct OWASP mapping |
| MULTIPLE_TRIGGER_COMPLEXITY | Operational review; no direct OWASP mapping |
| LARGE_WORKFLOW | Operational review; no direct OWASP mapping |
| NO_PINNED_TEST_DATA | Operational review; no direct OWASP mapping |
| NO_VALIDATION_NODES | API10:2023 |
| PII_TO_EXTERNAL_AI | LLM02:2025 |
| LOGGING_SENSITIVE_DATA_HINT | API8:2023 |
| RAW_EXPRESSION_URL | API7:2023 |
| BATCHLESS_BULK_HINT | API4:2023 |
| SIDE_EFFECT_WITHOUT_RECOVERY | Operational review; no direct OWASP mapping |
| NO_ALERTING_HINT | Operational review; no direct OWASP mapping |
| NO_WAIT_AROUND_RATE_LIMITED_APIS | API4:2023 |
| HARDCODED_ENV_URL | Operational review; no direct OWASP mapping |
| EXPRESSION_DEFAULT_MISSING | API10:2023 |
| PUBLIC_WEBHOOK_SENSITIVE_ACTION | API2:2023, API6:2023 |
| ALL_SIDE_EFFECTS_AFTER_TRIGGER | Operational review; no direct OWASP mapping |
| NO_EXPLICIT_ACTIVE_SETTING | Operational review; no direct OWASP mapping |
| CREDENTIAL_REFERENCE_MISSING | API2:2023 |
| FIXED_EMAIL_RECIPIENT | Operational review; no direct OWASP mapping |
| NO_TERMINAL_CHECKPOINT | Operational review; no direct OWASP mapping |
| NO_VERSION_NOTE | Operational review; no direct OWASP mapping |
| GOOGLE_SHEETS_AS_CRITICAL_STATE | Operational review; no direct OWASP mapping |
| UNBOUNDED_AI_AGENT_TOOLS | LLM06:2025, LLM10:2025 |
| NO_REPLAY_HINT | Operational review; no direct OWASP mapping |
| DIRECT_TRIGGER_TO_SIDE_EFFECT | API6:2023 |
| UNSAFE_CONTINUE_ON_FAIL_SIDE_EFFECT | Operational review; no direct OWASP mapping |
| DUPLICATE_NODE_NAMES_CASE | Operational review; no direct OWASP mapping |
| HTTP_PLAINTEXT_REMOTE_URL | API8:2023 |
| HTTP_SENSITIVE_QUERY_PARAM | API8:2023 |
| MUTATING_HTTP_RETRY_NO_IDEMPOTENCY | API6:2023 |
| GET_WEBHOOK_TO_SIDE_EFFECT | API6:2023 |
| EXECUTE_COMMAND_NODE | Operational review; no direct OWASP mapping |
| SSH_MUTATING_COMMAND | Operational review; no direct OWASP mapping |
| PINNED_SECRET_DATA | API8:2023 |
| PINNED_PII_DATA | LLM02:2025 |
| ERROR_WORKFLOW_SELF_REFERENCE | Operational review; no direct OWASP mapping |
| EXCESSIVE_RETRY_COUNT | API4:2023 |
| VERY_LONG_HTTP_TIMEOUT | API4:2023 |
| EMPTY_WORKFLOW | Operational review; no direct OWASP mapping |
