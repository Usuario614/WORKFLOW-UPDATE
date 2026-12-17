# Team & CI — planned USD 199/month

The included `.github/workflows/workflowproof.yml` runs package verification and `node scripts/ci-gate.cjs workflows`. The gate recursively scans exported JSON, rejects symbolic links, and fails when the folder is missing or empty. Exit 0 passes, 1 blocks on open High/Critical findings and 2 rejects invalid input or execution errors.

The script publishes aggregate score/severity counts indexed by workflow number. It does not print filenames, workflow/node names, raw parser errors or evidence, and it does not upload full reports. A malformed input therefore cannot echo its content into the CI log or summary.

Configure the job as a required branch-protection check and make deployment depend on the same successful job/commit. The example in workflows/example-local.json is synthetic; replace it with sanitized exports for your project. A local green check is not a claim that remote CI ran.

CLI licensing, custom policies and recurring subscription sales remain distinct commercial setup. Do not distribute service-role credentials to runners or users to verify a license. A successful static check does not certify runtime behavior.
