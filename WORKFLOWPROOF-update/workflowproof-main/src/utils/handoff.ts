import type { AuditReport, ComparisonResult } from '../types/workflow';
import { sanitizeForSharingWithSummary } from '../engine/sanitize';
import { reportToHtml } from './download';

export interface HandoffOptions {
  agency: string;
  client: string;
  reviewer: string;
  logo?: string;
  handoffDate?: string;
  whiteLabel?: boolean;
  workflowSha256: string;
  shareSafe: boolean;
  comparison?: ComparisonResult | null;
}
const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]!));
export function handoffToHtml(report: AuditReport, options: HandoffOptions) {
  const redacted = options.shareSafe ? sanitizeForSharingWithSummary(report) : { value: report, redactions: 0 };
  const source = redacted.value;
  const logo = options.logo && /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(options.logo) ? options.logo : '';
  const pending = source.issues.filter(i => !i.acceptance);
  const priorities = pending.slice().sort((a, b) => ['critical','high','medium','low','info'].indexOf(a.severity) - ['critical','high','medium','low','info'].indexOf(b.severity)).slice(0, 5);
  const comparison = options.comparison;
  const summary = `<section class="handoff-cover">${logo ? `<img class="agency-logo" src="${esc(logo)}" alt="Agency logo">` : ''}<p class="eyebrow">${esc(options.agency || 'WorkflowProof')} · CLIENT DELIVERY</p><h1>Workflow handoff review</h1><p>Prepared for ${esc(options.client || 'Client not specified')} · Prepared by ${esc(options.reviewer || 'Reviewer not specified')}</p><p>Handoff date: ${esc(options.handoffDate || 'Not specified')}</p><p class="status">${esc(source.scoring.gateLabel)} · ${source.score}/100</p><p>This automated static review identifies evidence to review before handoff. The preparer name is self-declared; this document does not attest that a human review or runtime test occurred.</p><h2>Executive summary</h2><p>${pending.length} open findings · ${source.issues.filter(i => i.acceptance).length} accepted risks · ${source.summary.rulesRun} deterministic rules.</p><h2>Priority actions</h2><ol>${priorities.map(i => `<li><b>${esc(i.severity.toUpperCase())}: ${esc(i.title)}</b><p>${esc(i.recommendation)}</p></li>`).join('') || '<li>No open static findings detected. Complete runtime validation before release.</li>'}</ol>${comparison ? `<h2>Version comparison</h2><p>Baseline ${comparison.baseline.score}/100 → candidate ${comparison.candidate.score}/100. Candidate gate: ${esc(comparison.candidate.scoring.gateLabel)}. This comparison is supplementary and may describe a different version from the report below.</p>` : ''}<h2>Delivery checklist</h2><ul><li>Review open findings and assign remediation owners.</li><li>Confirm accepted risks, rationale and expiry with the client.</li><li>Validate business behavior, permissions, retries and rollback in a test environment.</li><li>Obtain client release approval separately.</li></ul><p class="privacy">${options.shareSafe ? `Share-safe mode: ${redacted.redactions} automatic redactions. Review all content before sharing.` : 'Full-detail report: review confidential content before sharing.'} Agency, client and preparer fields are included as entered.</p><p class="fingerprint">Source workflow SHA-256: ${esc(options.workflowSha256)}</p><p>Scope: static export analysis only. No workflow execution, production access, security certification or guarantee of operational correctness.</p></section>`;
  const html = reportToHtml(source).replace('</style>', `.handoff-cover{border-top:8px solid #183b56;padding:28px 0;page-break-after:always}.handoff-cover h1{font-size:42px;line-height:1.1}.eyebrow{letter-spacing:.12em;font-size:12px;text-transform:uppercase}.status{background:#edf3f8;padding:18px;font-size:24px;font-weight:800}.agency-logo{max-width:180px;max-height:80px;object-fit:contain}.privacy{background:#fff5dc;padding:14px}.fingerprint{font:11px monospace;overflow-wrap:anywhere}.print-help{padding:12px;background:#edf3f8}.attribution{margin-top:24px;border-top:1px solid #ddd;padding:12px;font-size:12px}@media print{.print-help{display:none}.handoff-cover{padding-top:0}h2{break-after:avoid}} </style>`).replace('Print / Save as PDF</button></div>', `Print / Save as PDF</button></div><p class="print-help">Use the Print / Save as PDF button to save this report. Review redactions before sharing.</p>${summary}`).replace('</body>', '<footer class="attribution">Analysis powered by WorkflowProof · Static review evidence</footer></body>').replace(/[ \t]+$/gm, '');
  return options.whiteLabel ? html.replace(/<footer class="doc-footer workflowproof-free-badge">[\s\S]*?<\/footer>/, '').replace('<footer class="attribution">Analysis powered by WorkflowProof · Static review evidence</footer>', '<footer class="attribution">Prepared for client review. Static analysis is not certification.</footer>') : html;
}
