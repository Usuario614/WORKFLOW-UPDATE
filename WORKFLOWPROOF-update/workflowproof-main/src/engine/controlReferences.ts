// Review references only; no certification or complete OWASP coverage.
export const controlReferences: Record<string,string[]> = {
  "GRAPH_INTEGRITY": [],
  "HTTP_NO_RETRY": [],
  "HTTP_CONTINUE_ON_FAIL": [
    "API10:2023"
  ],
  "HTTP_NO_TIMEOUT_HINT": [
    "API4:2023"
  ],
  "HTTP_STATIC_BEARER": [
    "API2:2023"
  ],
  "GENERIC_SECRET_LITERAL": [
    "API2:2023"
  ],
  "WEBHOOK_NO_AUTH_HINT": [
    "API2:2023"
  ],
  "WEBHOOK_SIDE_EFFECT_NO_DEDUP": [
    "API6:2023"
  ],
  "PAYMENT_NO_DEDUP_HINT": [
    "API6:2023"
  ],
  "AI_NO_STRUCTURED_OUTPUT_HINT": [
    "LLM05:2025"
  ],
  "AI_DIRECT_SIDE_EFFECT": [
    "LLM05:2025",
    "LLM06:2025"
  ],
  "AI_PROMPT_INJECTION_SURFACE": [
    "LLM01:2025"
  ],
  "CODE_WITHOUT_ERROR_PATH": [],
  "CODE_DYNAMIC_EVAL": [],
  "DB_WRITE_NO_GUARD": [],
  "DESTRUCTIVE_OPERATION": [
    "API6:2023"
  ],
  "IF_SINGLE_BRANCH": [],
  "ORPHAN_NODE": [],
  "DISABLED_NODE": [],
  "NODE_WITHOUT_NOTES_CRITICAL": [],
  "NO_ERROR_WORKFLOW": [],
  "NO_TRIGGER": [],
  "MULTIPLE_TRIGGER_COMPLEXITY": [],
  "LARGE_WORKFLOW": [],
  "NO_PINNED_TEST_DATA": [],
  "NO_VALIDATION_NODES": [
    "API10:2023"
  ],
  "PII_TO_EXTERNAL_AI": [
    "LLM02:2025"
  ],
  "LOGGING_SENSITIVE_DATA_HINT": [
    "API8:2023"
  ],
  "RAW_EXPRESSION_URL": [
    "API7:2023"
  ],
  "BATCHLESS_BULK_HINT": [
    "API4:2023"
  ],
  "SIDE_EFFECT_WITHOUT_RECOVERY": [],
  "NO_ALERTING_HINT": [],
  "NO_WAIT_AROUND_RATE_LIMITED_APIS": [
    "API4:2023"
  ],
  "HARDCODED_ENV_URL": [],
  "EXPRESSION_DEFAULT_MISSING": [
    "API10:2023"
  ],
  "PUBLIC_WEBHOOK_SENSITIVE_ACTION": [
    "API2:2023",
    "API6:2023"
  ],
  "ALL_SIDE_EFFECTS_AFTER_TRIGGER": [],
  "NO_EXPLICIT_ACTIVE_SETTING": [],
  "CREDENTIAL_REFERENCE_MISSING": [
    "API2:2023"
  ],
  "FIXED_EMAIL_RECIPIENT": [],
  "NO_TERMINAL_CHECKPOINT": [],
  "NO_VERSION_NOTE": [],
  "GOOGLE_SHEETS_AS_CRITICAL_STATE": [],
  "UNBOUNDED_AI_AGENT_TOOLS": [
    "LLM06:2025",
    "LLM10:2025"
  ],
  "NO_REPLAY_HINT": [],
  "DIRECT_TRIGGER_TO_SIDE_EFFECT": [
    "API6:2023"
  ],
  "UNSAFE_CONTINUE_ON_FAIL_SIDE_EFFECT": [],
  "DUPLICATE_NODE_NAMES_CASE": [],
  "HTTP_PLAINTEXT_REMOTE_URL": [
    "API8:2023"
  ],
  "HTTP_SENSITIVE_QUERY_PARAM": [
    "API8:2023"
  ],
  "MUTATING_HTTP_RETRY_NO_IDEMPOTENCY": [
    "API6:2023"
  ],
  "GET_WEBHOOK_TO_SIDE_EFFECT": [
    "API6:2023"
  ],
  "EXECUTE_COMMAND_NODE": [],
  "SSH_MUTATING_COMMAND": [],
  "PINNED_SECRET_DATA": [
    "API8:2023"
  ],
  "PINNED_PII_DATA": [
    "LLM02:2025"
  ],
  "ERROR_WORKFLOW_SELF_REFERENCE": [],
  "EXCESSIVE_RETRY_COUNT": [
    "API4:2023"
  ],
  "VERY_LONG_HTTP_TIMEOUT": [
    "API4:2023"
  ],
  "EMPTY_WORKFLOW": []
};
export function controlReferenceLabel(id:string) { const refs=controlReferences[id]||[]; return refs.length?refs.join(" · "):"Operational review — no direct OWASP mapping"; }
