import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import type { FormEvent } from 'react';
import { supabase } from './lib/supabase';
import { auditWorkflow, validateWorkflowShape } from './engine/audit';
import { applySafeFixes } from './engine/fixes';
import { buildRepairPlan } from './engine/repair';
import {
  buildCompanionArtifact,
  canGenerateGuidedProposal,
  createGuidedProposal,
  defaultProposalValues,
  materializeGuidedProposal,
  proposalReadyCount,
} from './engine/proposals';
import { generateAdversarialTests } from './engine/tests';
import { compareReports } from './engine/compare';
import { runSelfTest } from './engine/selftest';
import { sanitizeForSharingWithSummary } from './engine/sanitize';
import { DEMO_WORKFLOW } from './demo/workflow';
import type {
  AppliedFix,
  AuditReport,
  ComparisonResult,
  GuidedFixProposal,
  MaterializedProposal,
  N8nWorkflow,
  RepairPlanItem,
  RiskAcceptance,
  RuleIssue,
  SelfTestResult,
} from './types/workflow';
import { downloadJson, downloadText, reportToHtml, testsToMarkdown } from './utils/download';
import { AgencyHandoff } from './components/AgencyHandoff';
import { HandoffBooking, MarketingSections, MarketingFooter, ReportPreview, TelemetryConsent } from './components/AgencyMarketing';
import { track, setTelemetrySink } from './lib/telemetry';
import { hasCurrentPaidPlan, type EntitlementProfile } from './lib/entitlements';
import { DropZone } from './components/DropZone';
import { ScoreCard } from './components/ScoreCard';
import { Breakdown } from './components/Breakdown';
import { IssueList } from './components/IssueList';
import { TestPlan } from './components/TestPlan';
import { ProposalWorkbench } from './components/ProposalWorkbench';
import { RiskAcceptanceWorkbench } from './components/RiskAcceptanceWorkbench';
import { ComparisonPanel } from './components/ComparisonPanel';
import { SelfTestPanel } from './components/SelfTestPanel';

function safeName(name: string) { return name.replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'workflow'; }
function sameIssue(a: { ruleId: string; nodeName?: string }, b: { ruleId: string; nodeName?: string }) {
  return a.ruleId === b.ruleId && (a.nodeName || '') === (b.nodeName || '');
}

async function sha256Json(value: unknown) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

interface ProofState {
  fixed: N8nWorkflow;
  report: AuditReport;
  applied: AppliedFix[];
  resolved: AppliedFix[];
  plan: RepairPlanItem[];
}

interface ProposalSession {
  issue: RuleIssue;
  proposal: GuidedFixProposal;
  values: Record<string, string>;
  preview: MaterializedProposal;
  resolvedAfterApply?: boolean;
}

interface AcceptanceSession {
  issue: RuleIssue;
  owner: string;
  reason: string;
  expiresAt: string;
}

export default function App() {
  const [bookingOpen, setBookingOpen] = useState(() => new URLSearchParams(location.search).get('book') === 'handoff');
  const [workflow, setWorkflow] = useState<N8nWorkflow | null>(null);
  const [report, setReport] = useState<AuditReport | null>(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [proof, setProof] = useState<ProofState | null>(null);
  const [showTests, setShowTests] = useState(false);
  const [proposalSession, setProposalSession] = useState<ProposalSession | null>(null);
  const [acceptanceSession, setAcceptanceSession] = useState<AcceptanceSession | null>(null);
  const [acceptances, setAcceptances] = useState<RiskAcceptance[]>([]);
  const [workflowKey, setWorkflowKey] = useState('');
  const [comparison, setComparison] = useState<ComparisonResult | null>(null);
  const [selfTest, setSelfTest] = useState<SelfTestResult | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudMessage, setCloudMessage] = useState('');
  const [entitlement, setEntitlement] = useState<EntitlementProfile | null>(null);
  const paidCloud = hasCurrentPaidPlan(entitlement);
  const [credits, setCredits] = useState<number | null>(null);
  const [history, setHistory] = useState<Array<{ id: string; workflow_name: string; score: number; created_at: string }>>([]);
  const compareInputRef = useRef<HTMLInputElement | null>(null);
  const acceptanceInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const client = supabase;
    setTelemetrySink(client ? async (event) => { const { error } = await client.rpc('record_funnel_event', { p_event: event }); if (error) throw error; } : undefined);
    return () => setTelemetrySink(undefined);
  }, []);

  useEffect(() => {
    if (!supabase) { setAuthLoading(false); return; }
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (alive) { setUser(data.session?.user ?? null); setAuthLoading(false); }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      setUser(session?.user ?? null);
      setAuthMessage('');
      setAuthLoading(false);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!supabase || !user) { setCredits(null); setEntitlement(null); setHistory([]); return; }
    let alive = true;
    (async () => {
      const [{ data: profile, error: profileError }, { data: reports }] = await Promise.all([
        supabase.from('profiles').select('free_scans_remaining,plan,subscription_status,subscription_expires_at,current_period_end').eq('id', user.id).single(),
        supabase.from('scan_reports').select('id, workflow_name, score, created_at').order('created_at', { ascending: false }).limit(10),
      ]);
      if (!alive) return;
      if (profileError) setAuthMessage('Cloud history is temporarily unavailable. You can still scan locally.');
      else { setCredits(profile.free_scans_remaining); setEntitlement(profile); }
      setHistory(reports || []);
    })();
    return () => { alive = false; };
  }, [user]);

  const activeWorkflow = proof?.fixed || workflow;
  const activeReport = proof?.report || report;
  const tests = useMemo(() => activeWorkflow ? generateAdversarialTests(activeWorkflow) : [], [activeWorkflow]);
  const initialRepairPlan = useMemo(() => report ? buildRepairPlan(report.issues) : [], [report]);

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setAuthBusy(true); setAuthMessage('');
    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email: authEmail.trim(), password: authPassword });
        if (error) throw error;
        if (!data.session) setAuthMessage('Account created. Check your email to confirm registration, then sign in.');
        else setAuthMessage('Account created. You have two cloud report saves.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: authEmail.trim(), password: authPassword });
        if (error) throw error;
        setAuthMessage('Signed in successfully.');
      }
    } catch (e) {
      setAuthMessage(e instanceof Error ? e.message : 'Could not sign in. Please try again.');
    } finally { setAuthBusy(false); }
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    reset();
  }

  async function downloadSavedReport(id: string, name: string) {
    if (!supabase) return;
    const { data, error } = await supabase.from('scan_reports').select('report').eq('id', id).single();
    if (error || !data?.report) { setAuthMessage('Could not retrieve that report.'); return; }
    downloadJson(`${safeName(name)}-saved-report.json`, data.report);
  }

  function persistAcceptances(key: string, next: RiskAcceptance[]) {
    if (!key) return;
    try { localStorage.setItem(`workflowproof:acceptances:${key}`, JSON.stringify(next)); }
    catch { /* Local persistence is optional; export remains available. */ }
  }

  function reAuditWithAcceptances(nextAcceptances: RiskAcceptance[]) {
    if (workflow) setReport(auditWorkflow(workflow, nextAcceptances));
    if (proof) {
      const proofReport = auditWorkflow(proof.fixed, nextAcceptances);
      setProof({ ...proof, report: proofReport, plan: buildRepairPlan(proofReport.issues) });
    }
  }

  async function analyze(file: File) {
    setError('');
    setCloudMessage('');
    setProof(null); setShowTests(false); setProposalSession(null); setAcceptanceSession(null); setComparison(null); setAcceptances([]); setWorkflowKey('');
    try {
      const text = await file.text();
      const raw = JSON.parse(text);
      validateWorkflowShape(raw);
      const key = await sha256Json(raw);
      let restored: RiskAcceptance[] = [];
      try {
        const saved = JSON.parse(localStorage.getItem(`workflowproof:acceptances:${key}`) || '[]');
        if (Array.isArray(saved)) restored = saved.filter((item) => item && typeof item.issueId === 'string' && typeof item.ruleId === 'string' && typeof item.owner === 'string' && typeof item.reason === 'string');
      } catch { /* Corrupt local data must never prevent an audit. */ }
      const result = auditWorkflow(raw, restored);
      track('workflow_scanned');
      setWorkflow(raw); setReport(result); setFileName(file.name); setWorkflowKey(key); setAcceptances(restored);
    } catch (e) {
      setWorkflow(null); setReport(null);
      setError(e instanceof Error ? e.message : 'Could not analyze this file.');
    }
  }

  async function saveToAccount() {
    if (!supabase || !user || !activeReport || cloudBusy) return;
    setCloudBusy(true); setCloudMessage('');
    const result = activeReport;
    try {
      const { data: saved, error: saveError } = await supabase.rpc('save_scan_report', {
        p_workflow_name: result.workflowName || fileName,
        p_file_name: fileName,
        p_score: result.score,
        p_report: result,
      });
      if (saveError) throw new Error(saveError.message.includes('NO_FREE_SCANS') ? 'You have used your two cloud report saves.' : `Could not save the report: ${saveError.message}`);
      setCredits(typeof saved?.remaining === 'number' ? saved.remaining : Math.max(0, (credits ?? 2) - 1));
      setHistory((items) => [{ id: saved.report_id, workflow_name: result.workflowName || fileName, score: result.score, created_at: new Date().toISOString() }, ...items].slice(0, 10));

      setCloudMessage('Report saved to your account.');
    } catch (e) {
      setCloudMessage(e instanceof Error ? e.message : 'Could not save the report. Your local report is still available.');
    } finally { setCloudBusy(false); }
  }

  async function loadDemo(brokenRoute = false) {
    track('demo_loaded');
    setError(''); setProof(null); setShowTests(false); setProposalSession(null); setAcceptanceSession(null); setComparison(null); setAcceptances([]); setWorkflowKey('');
    const raw = structuredClone(DEMO_WORKFLOW);
    if (brokenRoute) {
      raw.name = 'Broken route demo';
      raw.connections['Manual trigger'].main[0][0].node = 'Removed catalog node';
    }
    const key = await sha256Json(raw);
    setWorkflow(raw);
    setReport(auditWorkflow(raw));
    setFileName(brokenRoute ? 'broken-route-demo.json' : 'workflowproof-safe-demo.json');
    setWorkflowKey(key);
  }

  function runFix() {
    if (!activeWorkflow || !activeReport) return;
    const fixed = applySafeFixes(activeWorkflow, activeReport);
    const fixedReport = auditWorkflow(fixed.workflow, acceptances);
    const justResolved = fixed.applied.filter((change) => !fixedReport.issues.some((issue) => sameIssue(change, issue)));
    setProof({
      fixed: fixed.workflow,
      report: fixedReport,
      applied: [...(proof?.applied || []), ...fixed.applied.map((x) => ({ ...x, source: 'auto' as const }))],
      resolved: [...(proof?.resolved || []), ...justResolved.map((x) => ({ ...x, source: 'auto' as const }))],
      plan: buildRepairPlan(fixedReport.issues),
    });
    setProposalSession(null);
  }

  function startProposal(issue: RuleIssue) {
    if (!activeWorkflow || !canGenerateGuidedProposal(issue)) return;
    const proposal = createGuidedProposal(issue, activeWorkflow);
    if (!proposal) return;
    const values = defaultProposalValues(proposal);
    const preview = materializeGuidedProposal(proposal, issue, activeWorkflow, values);
    setProposalSession({ issue, proposal, values, preview });
    setAcceptanceSession(null);
    window.setTimeout(() => document.getElementById('guided-fix-workbench')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  }

  function updateProposalValue(key: string, value: string) {
    if (!proposalSession || !activeWorkflow) return;
    const values = { ...proposalSession.values, [key]: value };
    const preview = materializeGuidedProposal(proposalSession.proposal, proposalSession.issue, activeWorkflow, values);
    setProposalSession({ ...proposalSession, values, preview, resolvedAfterApply: undefined });
  }

  function approveProposal() {
    if (!proposalSession?.preview.ready || !proposalSession.preview.workflow || !report) return;
    const patched = proposalSession.preview.workflow;
    const patchedReport = auditWorkflow(patched, acceptances);
    const resolved = !patchedReport.issues.some((issue) => sameIssue(issue, proposalSession.issue));
    const change: AppliedFix = {
      ruleId: proposalSession.issue.ruleId,
      nodeName: proposalSession.issue.nodeName,
      description: `${proposalSession.proposal.title}: ${proposalSession.preview.changes.map((item) => item.description).join(' ')}`,
      source: 'guided',
    };
    setProof({
      fixed: patched,
      report: patchedReport,
      applied: [...(proof?.applied || []), change],
      resolved: resolved ? [...(proof?.resolved || []), change] : [...(proof?.resolved || [])],
      plan: buildRepairPlan(patchedReport.issues),
    });
    setProposalSession({ ...proposalSession, resolvedAfterApply: resolved });
  }

  function downloadCompanion() {
    if (!proposalSession || !activeWorkflow || !proposalSession.proposal.companionArtifact) return;
    const artifact = buildCompanionArtifact(proposalSession.proposal.ruleId, activeWorkflow);
    if (artifact) downloadJson(proposalSession.proposal.companionArtifact.fileName, artifact);
  }

  function startAcceptance(issue: RuleIssue) {
    setProposalSession(null);
    setAcceptanceSession({ issue, owner: '', reason: '', expiresAt: '' });
    window.setTimeout(() => document.getElementById('risk-acceptance-workbench')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  }

  function acceptRisk() {
    if (!acceptanceSession || acceptanceSession.owner.trim().length < 2 || acceptanceSession.reason.trim().length < 8) return;
    const acceptance: RiskAcceptance = {
      issueId: acceptanceSession.issue.id,
      ruleId: acceptanceSession.issue.ruleId,
      nodeName: acceptanceSession.issue.nodeName,
      owner: acceptanceSession.owner.trim(),
      reason: acceptanceSession.reason.trim(),
      acceptedAt: new Date().toISOString(),
      expiresAt: acceptanceSession.expiresAt || undefined,
    };
    const next = [...acceptances.filter((item) => item.issueId !== acceptance.issueId), acceptance];
    setAcceptances(next);
    persistAcceptances(workflowKey, next);
    reAuditWithAcceptances(next);
    setAcceptanceSession(null);
  }

  function revokeAcceptance(issue: RuleIssue) {
    const next = acceptances.filter((item) => item.issueId !== issue.id);
    setAcceptances(next);
    persistAcceptances(workflowKey, next);
    reAuditWithAcceptances(next);
  }

  async function importAcceptances(file: File) {
    try {
      const parsed = JSON.parse(await file.text());
      const list = Array.isArray(parsed) ? parsed : parsed.acceptances;
      if (!Array.isArray(list)) throw new Error('Acceptance manifest must contain an acceptances array.');
      const clean = list.filter((item) => item && typeof item.issueId === 'string' && typeof item.ruleId === 'string' && typeof item.owner === 'string' && typeof item.reason === 'string') as RiskAcceptance[];
      setAcceptances(clean);
      persistAcceptances(workflowKey, clean);
      reAuditWithAcceptances(clean);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not import the risk acceptance manifest.');
    }
  }

  async function compareVersion(file: File) {
    if (!activeReport) return;
    try {
      const raw = JSON.parse(await file.text());
      validateWorkflowShape(raw);
      // Derive active acceptances from the audited baseline itself so Compare Version cannot
      // accidentally drop governance state even if UI/session state becomes stale.
      const baselineAcceptances = activeReport.issues.flatMap((issue) => issue.acceptance ? [issue.acceptance] : []);
      const candidate = auditWorkflow(raw, baselineAcceptances);
      const result = compareReports(activeReport, candidate);
      setComparison(result);
      window.setTimeout(() => document.getElementById('comparison-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not compare this file.');
    }
  }

  async function downloadReleasePack(sanitized = false) {
    track('release_pack_downloaded');
    if (!activeWorkflow || !activeReport) return;
    const workflowSha256 = await sha256Json(activeWorkflow);
    const selfTestEvidence = runSelfTest();
    const openBySeverity = {
      critical: activeReport.summary.openCritical ?? activeReport.summary.critical,
      high: activeReport.summary.openHigh ?? activeReport.summary.high,
      medium: activeReport.summary.openMedium ?? activeReport.summary.medium,
      low: activeReport.summary.openLow ?? activeReport.summary.low,
      info: activeReport.summary.openInfo ?? activeReport.summary.info,
    };
    const releasePack = {
      format: 'workflowproof-release-pack',
      schemaVersion: '1.0',
      version: activeReport.version,
      generatedAt: new Date().toISOString(),
      sourceFile: fileName,
      integrity: { algorithm: 'SHA-256', workflowSha256 },
      releaseDecision: {
        productionScore: activeReport.score,
        technicalWeightedScore: activeReport.scoring.weightedBaseScore,
        grade: activeReport.grade,
        gate: activeReport.scoring.gate,
        gateLabel: activeReport.scoring.gateLabel,
        cap: activeReport.scoring.appliedCap,
        capReason: activeReport.scoring.capReason || null,
        openFindings: activeReport.scoring.openRiskCount ?? activeReport.issues.length,
        acceptedFindings: activeReport.scoring.acceptedRiskCount || 0,
        openBySeverity,
      },
      workflow: activeWorkflow,
      audit: activeReport,
      repairPlan: buildRepairPlan(activeReport.issues),
      adversarialTests: tests,
      riskAcceptances: acceptances,
      proof: proof
        ? { status: 'changes-applied', reason: 'Approved fixes were re-audited.', applied: proof.applied, resolved: proof.resolved, hardenedScore: proof.report.score }
        : { status: 'not-run', reason: 'No auto-fix or guided-fix change has been approved for this release pack.', applied: [], resolved: [] },
      comparison: comparison || null,
      engineSelfTest: selfTestEvidence,
      evidencePolicy: {
        acceptedRisksRemainInTechnicalScore: true,
        compareCarriesMatchingAcceptances: true,
        localProcessing: true,
      },
    };
    if (sanitized) {
      const shareSafe = sanitizeForSharingWithSummary(releasePack);
      downloadJson(`${safeName(activeReport.workflowName)}-release-pack-share-safe.json`, {
        ...shareSafe.value,
        sanitization: {
          mode: 'share-safe',
          redactionsApplied: shareSafe.redactions,
          warning: 'Automated redaction reduces disclosure risk but is not a guarantee. Review this file before external sharing.',
        },
      });
      return;
    }
    downloadJson(`${safeName(activeReport.workflowName)}-release-pack.json`, releasePack);
  }

  function reset() {
    setWorkflow(null); setReport(null); setFileName(''); setError(''); setProof(null); setShowTests(false); setProposalSession(null); setAcceptanceSession(null); setAcceptances([]); setWorkflowKey(''); setComparison(null);
  }

  if (!report || !workflow) {
    return (
      <div className="app-shell">
        <header className="topbar">
          <div className="brand" onClick={reset}><div className="mark">W</div><span>WorkflowProof</span><em>v0.15.0</em></div>
          <div className="top-meta">AI & Automation Governance Gate</div>
          {user && <div className="account-chip"><span>{user.email}</span><b>{paidCloud ? 'Paid cloud history' : `${credits ?? '…'} cloud saves`}</b><button onClick={signOut}>Sign out</button></div>}
        </header>
        <main className="landing">
          <section className="hero">
            <div className="kicker">FOR N8N AGENCIES · LOCAL QA · CLIENT DELIVERY GOVERNANCE</div>
            <h1>Govern your next n8n handoff.<br/><span>Give clients evidence they can review.</span></h1>
            <p>WorkflowProof — AI & Automation Governance Gate provides local static review of n8n exports: actionable evidence for reliability, duplicate actions, security, data safety and AI risk—without uploading your workflow.</p>
          </section>
          <ReportPreview />
          <section className="panel local-intro" aria-labelledby="local-title">
            <div className="eyebrow">FREE LOCAL SCAN · NO SIGN-UP</div>
            <h2 id="local-title">Review your own workflow now</h2>
            <p>Select an n8n JSON export. The analysis and report stay in this browser unless you explicitly save a report to your account.</p>
            <DropZone onFile={analyze} error={error} />
          </section>
          {supabase && !user && <details className="optional-account"><summary>Optional: sign in to save reports in the cloud</summary>
            <section className="auth-card">
              <div className="eyebrow">OPTIONAL CLOUD HISTORY</div>
              <h2>{authMode === 'signup' ? 'Create your free account' : 'Welcome back'}</h2>
              <p>Local scans are free without an account. An account includes two cloud report saves.</p>
              <form onSubmit={submitAuth} className="auth-form">
                <label>Email<input type="email" autoComplete="email" required value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="you@example.com" /></label>
                <label>Password<input type="password" autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'} minLength={8} required value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="At least 8 characters" /></label>
                <button className="primary" type="submit" disabled={authBusy}>{authBusy ? 'Please wait…' : authMode === 'signup' ? 'Create free account' : 'Sign in'}</button>
              </form>
              <button className="auth-switch" onClick={() => { setAuthMode(authMode === 'signup' ? 'login' : 'signup'); setAuthMessage(''); }}>{authMode === 'signup' ? 'Already have an account? Sign in' : 'New here? Create a free account'}</button>
              {authMessage && <div className="auth-message">{authMessage}</div>}
              {authLoading && <div className="auth-message">Checking session…</div>}
            </section>

          </details>}
          {user && <p className="local-notice">Local scans are free. Cloud saves remaining: {paidCloud ? 'Active paid plan' : `${credits ?? '…'} / 2`}. Saving is optional.</p>}
          {user && history.length > 0 && <section className="history-card"><div className="eyebrow">YOUR RECENT REPORTS</div><h3>Scan history</h3>{history.map((item) => <div className="history-row" key={item.id}><span>{item.workflow_name}</span><b>Score {item.score}</b><time>{new Date(item.created_at).toLocaleDateString()}</time><button onClick={() => downloadSavedReport(item.id, item.workflow_name)}>Download report</button></div>)}</section>}
          <div className="landing-tools"><button className="primary" onClick={() => loadDemo()}>Run a safe demo</button><button onClick={() => loadDemo(true)}>Test a broken connection</button><button onClick={() => setSelfTest(runSelfTest())}>Run engine self-test</button><span>The demo is synthetic and never contacts a live system. Static analysis is evidence for review, never a security certification.</span></div>
          {selfTest && <SelfTestPanel result={selfTest} onClose={() => setSelfTest(null)} />}
          <div className="trust-row"><span>✓ Free local QA for agencies</span><span>✓ Workflow stays on your device</span><span>✓ No n8n API key</span><span>✓ Reviewable client handoff evidence</span></div>

          <MarketingSections onBook={() => { track('handoff_cta_clicked'); setBookingOpen(true); }} />
          <section className="feature-strip">
            <div><b>PRE-FLIGHT</b><span>60 deterministic rules inspect an n8n export before a deployment or handoff.</span></div>
            <div><b>REMEDIATE</b><span>Only clearly safe changes are automatic. Every guided change is previewed for approval.</span></div>
            <div><b>GOVERN</b><span>Accepted risks stay visible, retain technical penalties and require an owner and rationale.</span></div>
            <div><b>PROVE</b><span>Compare versions and attach a share-safe evidence pack to a client or release handoff.</span></div>
          </section>
          <section className="panel" style={{ margin: '36px auto 0', maxWidth: 960 }}>
            <div className="eyebrow">PRODUCT BOUNDARY</div>
            <h2>Evidence for a reviewer—not a substitute for one.</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
              <div><b>What it does</b><p>Locally inspects an n8n JSON export, explains deterministic findings and creates reviewable evidence.</p></div>
              <div><b>What it will not do</b><p>It does not execute workflows or access n8n. Local scans do not upload your file or report. Optional cloud saves send report contents to Supabase.</p></div>
              <div><b>What remains yours</b><p>Validate real-world behavior, approve every guided change and decide whether a release is safe for your operations.</p></div>
            </div>
          </section>
          <MarketingFooter /><TelemetryConsent />
        </main>
        {bookingOpen && <HandoffBooking onClose={() => setBookingOpen(false)} />}
      </div>
    );
  }

  const currentReport = activeReport as AuditReport;
  const activePlan = proof?.plan || initialRepairPlan;
  const currentIssues = currentReport.issues;
  const planCounts = {
    auto: activePlan.filter((p) => p.mode === 'auto').length,
    guided: activePlan.filter((p) => p.mode === 'guided').length,
    manual: activePlan.filter((p) => p.mode === 'manual').length,
    proposal: proposalReadyCount(currentIssues),
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand" onClick={reset}><div className="mark">W</div><span>WorkflowProof</span><em>v0.15.0</em></div>
        <div className="top-meta">AI & Automation Governance Gate</div>
        {user && <div className="account-chip"><span>{user.email}</span><b>{paidCloud ? 'Paid cloud history' : `${credits ?? '…'} cloud saves`}</b><button onClick={signOut}>Sign out</button></div>}
      </header>

      <main className="dashboard">
        <input ref={compareInputRef} type="file" accept="application/json,.json" hidden onChange={(e) => { const file = e.target.files?.[0]; if (file) compareVersion(file); e.currentTarget.value = ''; }} />
        <input ref={acceptanceInputRef} type="file" accept="application/json,.json" hidden onChange={(e) => { const file = e.target.files?.[0]; if (file) importAcceptances(file); e.currentTarget.value = ''; }} />
        <div className="scan-credit-banner"><span>Local analysis · report stays in this browser</span><button onClick={reset}>Scan another workflow</button></div>
        {supabase && user && <section className="panel" aria-label="Optional cloud save"><p>Saving sends the full report, including evidence and node names, workflow name and filename to Supabase. Review sensitive details first. Cloud saves left: {paidCloud ? 'Active paid plan' : `${credits ?? '…'} / 2`}.</p><button disabled={cloudBusy || (!paidCloud && credits === 0)} onClick={saveToAccount}>{cloudBusy ? 'Saving…' : 'Save this report to my account'}</button>{cloudMessage && <p role="status">{cloudMessage}</p>}</section>}
        <div className="report-head">
          <div><button className="link-button" onClick={reset}>← New scan</button><div className="eyebrow">WORKFLOW</div><h1>{report.workflowName}</h1><p>{fileName} · {report.summary.nodesAnalyzed} nodes · {report.summary.connectionsAnalyzed} connections · {report.summary.rulesRun} rules · engine {currentReport.version}</p></div>
          <div className="actions">
            <button onClick={() => compareInputRef.current?.click()}>Compare version</button>
            <button onClick={() => downloadJson(`${safeName(report.workflowName)}-report.json`, currentReport)}>Export JSON</button>
            <button onClick={() => downloadText(`${safeName(report.workflowName)}-report.html`, reportToHtml(currentReport), 'text/html;charset=utf-8')}>Export HTML/PDF</button>
          </div>
        </div>

        <section className="dashboard-offer" aria-label="Human-reviewed audit service">
          <div><b>{(currentReport.summary.openCritical ?? 0) + (currentReport.summary.openHigh ?? 0) > 0 ? 'Open High/Critical risks before client delivery?' : 'Prepare a documented client handoff'}</b><span>{(currentReport.summary.openCritical ?? 0) + (currentReport.summary.openHigh ?? 0) > 0 ? 'Get a prioritized review of the blocking findings, a hardening plan and one re-audit.' : 'Add human review, accepted-risk notes and a delivery checklist.'} Up to 3 workflows · $149 USD.</span></div>
          <button className="primary" onClick={() => { track('handoff_cta_clicked'); setBookingOpen(true); }}>Book a Handoff Sprint</button>
        </section>

        <ScoreCard report={currentReport} />
        <AgencyHandoff report={currentReport} workflow={activeWorkflow!} comparison={comparison} />
        <div className="governance-strip panel">
          <div><div className="eyebrow">GOVERNANCE</div><h3>Risk acceptance & release evidence</h3><p>Accepted risks remain visible and keep their technical penalties. They only change the production gate while the acceptance is active.</p></div>
          <div className="governance-actions">
            <button onClick={() => downloadJson(`${safeName(report.workflowName)}-risk-acceptances.json`, { workflowName: currentReport.workflowName, generatedAt: new Date().toISOString(), acceptances })} disabled={!acceptances.length}>Export acceptances ({acceptances.length})</button>
            <button onClick={() => acceptanceInputRef.current?.click()}>Import acceptances</button>
            <button className="primary" onClick={() => downloadReleasePack(false)}>Download release pack</button>
            <button onClick={() => downloadReleasePack(true)}>Download share-safe pack</button>
          </div>
        </div>

        <div className="two-col"><Breakdown data={currentReport.breakdown} />
          <section className="panel action-panel">
            <div className="eyebrow">HARDEN</div><h3>Safe remediation engine</h3>
            <p>Safe changes are automated. Guided fixes become explicit JSON proposals; webhook auth can reference existing credentials without exposing secrets.</p>
            <div className="repair-summary-grid">
              <div className="repair-auto-count"><span>Auto-fixable</span><b>{planCounts.auto}</b></div>
              <div className="repair-guided-count"><span>Guided</span><b>{planCounts.guided}</b></div>
              <div className="proposal-ready-count"><span>Proposal-ready</span><b>{planCounts.proposal}</b></div>
              <div className="repair-manual-count"><span>Manual</span><b>{planCounts.manual}</b></div>
            </div>
            <button className="primary" onClick={runFix}>FIX IT</button>
            <button onClick={() => setShowTests((v) => !v)}>BREAK IT</button>
            <button onClick={() => downloadJson(`${safeName(report.workflowName)}-repair-plan.json`, activePlan)}>Export repair plan</button>
            <button onClick={() => downloadText(`${safeName(report.workflowName)}-adversarial-tests.md`, testsToMarkdown(tests, report.workflowName), 'text/markdown;charset=utf-8')}>Export test plan</button>
          </section>
        </div>

        {comparison && <ComparisonPanel result={comparison} onClose={() => setComparison(null)} onExport={() => downloadJson(`${safeName(report.workflowName)}-comparison.json`, comparison)} />}

        {proof && (
          <section className="panel proof-panel">
            <div className="eyebrow">PROVE IT</div><h3>Verified before / after</h3>
            <div className="proof-grid">
              <div><span>Original</span><b>{report.score}</b><small>base {report.scoring.weightedBaseScore}</small></div>
              <div className="arrow">→</div>
              <div><span>Current hardened</span><b>{proof.report.score}</b><small>base {proof.report.scoring.weightedBaseScore}</small></div>
            </div>
            {proof.report.scoring.capReason && <p className="proof-cap">{proof.report.scoring.capReason}</p>}

            {proof.applied.length > 0 ? (
              <>
                <p><b>{proof.applied.length}</b> approved file change(s); <b>{proof.resolved.length}</b> targeted finding(s) verified resolved by re-audit.</p>
                <ul className="resolved-list">{proof.applied.map((x, idx) => <li key={`${x.ruleId}-${x.nodeName}-${idx}`}><span className={`change-source change-${x.source || 'auto'}`}>{x.source === 'guided' ? 'guided' : 'auto'}</span>{x.description}{proof.resolved.some((r) => r === x || (r.ruleId === x.ruleId && r.description === x.description)) ? ' ✓ resolved' : ' · still requires review'}</li>)}</ul>
              </>
            ) : (
              <div className="no-auto-fix"><b>No safe file changes were applicable.</b><br/>WorkflowProof did not alter the JSON just to improve the score. Use proposal-ready Guided Fixes below when available.</div>
            )}

            <div className="repair-summary-grid">
              <div className="repair-auto-count"><span>Auto remaining</span><b>{proof.plan.filter((p) => p.mode === 'auto').length}</b></div>
              <div className="repair-guided-count"><span>Guided remaining</span><b>{proof.plan.filter((p) => p.mode === 'guided').length}</b></div>
              <div className="proposal-ready-count"><span>Proposal-ready</span><b>{proposalReadyCount(proof.report.issues)}</b></div>
              <div className="repair-manual-count"><span>Manual review</span><b>{proof.plan.filter((p) => p.mode === 'manual').length}</b></div>
            </div>

            <div className="proof-summary">
              <span>Remaining: <b>{proof.report.issues.length}</b></span>
              <span>Critical: <b>{proof.report.summary.critical}</b></span>
              <span>High: <b>{proof.report.summary.high}</b></span>
              <span>Medium: <b>{proof.report.summary.medium}</b></span>
              <span>Low: <b>{proof.report.summary.low}</b></span>
              <span>Info: <b>{proof.report.summary.info}</b></span>
            </div>
            <div className="actions left">
              {proof.applied.length > 0 && <button className="primary" onClick={() => downloadJson(`${safeName(report.workflowName)}-hardened.json`, proof.fixed)}>Download current hardened workflow</button>}
              <button onClick={() => downloadJson(`${safeName(report.workflowName)}-proof-report.json`, proof.report)}>Download proof report</button>
              <button onClick={() => downloadJson(`${safeName(report.workflowName)}-repair-plan.json`, proof.plan)}>Download guided repair plan</button>
            </div>
          </section>
        )}

        {proposalSession && (
          <ProposalWorkbench
            proposal={proposalSession.proposal}
            values={proposalSession.values}
            preview={proposalSession.preview}
            onChange={updateProposalValue}
            onApprove={approveProposal}
            onReject={() => setProposalSession(null)}
            onDownloadCompanion={proposalSession.proposal.companionArtifact ? downloadCompanion : undefined}
            resolvedAfterApply={proposalSession.resolvedAfterApply}
          />
        )}

        {acceptanceSession && (
          <RiskAcceptanceWorkbench
            issue={acceptanceSession.issue}
            owner={acceptanceSession.owner}
            reason={acceptanceSession.reason}
            expiresAt={acceptanceSession.expiresAt}
            onOwner={(owner) => setAcceptanceSession({ ...acceptanceSession, owner })}
            onReason={(reason) => setAcceptanceSession({ ...acceptanceSession, reason })}
            onExpiresAt={(expiresAt) => setAcceptanceSession({ ...acceptanceSession, expiresAt })}
            onAccept={acceptRisk}
            onClose={() => setAcceptanceSession(null)}
          />
        )}

        {showTests && <TestPlan tests={tests} />}
        <IssueList
          issues={currentIssues}
          title={proof ? 'Remaining findings after hardening' : 'Findings'}
          eyebrow={proof ? 'REMAINING FINDINGS' : 'FINDINGS'}
          onGenerateFix={startProposal}
          onAcceptRisk={startAcceptance}
          onRevokeAcceptance={revokeAcceptance}
        />
        <MarketingFooter /><TelemetryConsent />
        <footer>WorkflowProof v0.15.0 · Static analysis provides evidence for review, not a guarantee or security certification. Preview changes, document accepted risks and review the resulting n8n workflow before production.</footer>
      </main>
      {bookingOpen && <HandoffBooking onClose={() => setBookingOpen(false)} />}
    </div>
  );
}
