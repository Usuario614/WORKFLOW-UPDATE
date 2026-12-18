# CI and release verification

The standalone project includes .github/workflows/workflowproof.yml. In the original nested repository a root workflow must set working-directory to WORKFLOWPROOF-update/workflowproof-main. CI runs on pushes and pull requests: npm ci → npm run verify → install pinned Chromium → npm run test:browser → aggregate workflow gate. Node 22, read-only repository permission and no persisted checkout credentials.

Require the workflow check through repository branch protection/rulesets before release tags; a YAML file alone does not enforce required status checks. Remote run evidence and enforcement status are recorded in ESTADO-FINAL.md. Do not claim them from local tests.

For consumer projects use scripts/audit-workflow.cjs DIRECTORY --summary-only. Commercial use adds --commercial --license PRIVATE_FILE. Do not echo source JSON, full findings, paths, customer license or secrets in logs. Synthetic fixtures under workflows/ are CI samples, not customer evidence. No release tag is created by this package.

Verified remote run: https://github.com/Usuario614/WORKFLOW-UPDATE/actions/runs/49990159929 (commit 5f228fa0567f2e85465bca181bd4899e58088452). All steps succeeded. Required branch protection remains an administrative activation, not a tested YAML property. Action versions were checked against https://github.com/actions/checkout/releases/tag/v7.0.1 and https://github.com/actions/setup-node/releases/tag/v7.2.0.
