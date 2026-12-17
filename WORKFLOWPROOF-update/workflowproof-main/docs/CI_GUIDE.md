# CI and release verification

The standalone project includes .github/workflows/workflowproof.yml. In the original nested repository a root workflow must set working-directory to WORKFLOWPROOF-update/workflowproof-main. CI runs on pushes and pull requests: npm ci → npm run verify → install pinned Chromium → npm run test:browser → aggregate workflow gate. Node 22, read-only repository permission and no persisted checkout credentials.

Require the workflow check through repository branch protection/rulesets before release tags; a YAML file alone does not enforce required status checks. Remote run evidence and enforcement status are recorded in ESTADO-FINAL.md. Do not claim them from local tests.

For consumer projects use scripts/audit-workflow.cjs DIRECTORY --summary-only. Commercial use adds --commercial --license PRIVATE_FILE. Do not echo source JSON, full findings, paths, customer license or secrets in logs. Synthetic fixtures under workflows/ are CI samples, not customer evidence. No release tag is created by this package.
