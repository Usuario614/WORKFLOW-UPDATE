import { Modal } from './Modal';
import { readLogoFile } from '../utils/logo';
import { currentLocalLicense, installLocalLicense } from '../lib/licenses';
import { supabase } from '../lib/supabase';
import { hasCurrentPaidPlan } from '../lib/entitlements';
import { useState } from 'react';
import type { AuditReport, ComparisonResult, N8nWorkflow } from '../types/workflow';
import { handoffToHtml } from '../utils/handoff';
import { downloadText } from '../utils/download';

export function AgencyHandoff({ report, workflow, comparison }: { report: AuditReport; workflow: N8nWorkflow; comparison: ComparisonResult | null }) {
  const [open, setOpen] = useState(false);
  const [whiteLabel, setWhiteLabel] = useState(false);
  const [agency, setAgency] = useState('');
  const [client, setClient] = useState('');
  const [reviewer, setReviewer] = useState('');
  const [handoffDate, setHandoffDate] = useState('');
  const [logo, setLogo] = useState('');
  const [shareSafe, setShareSafe] = useState(true);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function readLogo(file?: File) {
    setLogo(''); setMessage('');
    if (!file) return;
    try { setLogo(await readLogoFile(file)); } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not read logo.'); }
  }

  async function exportReport() {
    setBusy(true); setMessage('');
    try {
      let allowedWhiteLabel = false;
      if (whiteLabel && await currentLocalLicense()) allowedWhiteLabel = true;
      if (whiteLabel && !allowedWhiteLabel) {
        if (!supabase) throw new Error('PAID_PLAN_REQUIRED');
        const { data, error } = await supabase.rpc('get_my_entitlements');
        if (error || !hasCurrentPaidPlan(data)) throw new Error('PAID_PLAN_REQUIRED');
        allowedWhiteLabel = true;
      }
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(workflow)));
      const workflowSha256 = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
      downloadText('workflowproof-agency-handoff.html', handoffToHtml(report, { agency, client, reviewer, logo, handoffDate, whiteLabel: allowedWhiteLabel, shareSafe, workflowSha256, comparison }), 'text/html;charset=utf-8');
      setMessage('Report downloaded. Open the HTML and use Print → Save as PDF. Review redactions before sharing.');
    } catch (error) { setMessage(error instanceof Error && error.message === 'PAID_PLAN_REQUIRED' ? 'Attribution removal needs a valid signed license or a signed-in, active and unexpired Agency Pro / Team plan. You can still export with WorkflowProof attribution.' : 'Could not export the report. Please try again.'); }
    finally { setBusy(false); }
  }
  return <section className="panel agency-handoff" aria-labelledby="handoff-title">
    <div className="eyebrow">AGENCY HANDOFF</div><h2 id="handoff-title">Create your client delivery report</h2>
    <p>Executive summary, priority actions, accepted risks and a delivery checklist. Agency branding is available locally. Attribution stays by default; removal requires a valid signed license or active cloud entitlement.</p>
    <button onClick={() => setOpen(true)}>Customize report / Export</button>
    {open && <Modal title="Export agency handoff report" onClose={() => setOpen(false)}>
    <div className="proposal-input-grid">
      <label>Agency name<input maxLength={120} value={agency} onChange={e => setAgency(e.target.value)} /></label>
      <label>Client / project<input maxLength={120} value={client} onChange={e => setClient(e.target.value)} /></label>
      <label>Prepared by<input maxLength={120} value={reviewer} onChange={e => setReviewer(e.target.value)} /></label>
      <label>Handoff date<input type="date" value={handoffDate} onChange={e => setHandoffDate(e.target.value)} /></label>
      <label>Agency logo (optional)<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={e => readLogo(e.target.files?.[0])} /></label>
    </div>
    <label>Import signed Agency / Team license<input type="file" accept="application/json,.json" onChange={async e => { const file=e.target.files?.[0]; if (!file) return; try { await installLocalLicense(await file.text()); setMessage('License verified and installed on this browser.'); } catch { setMessage('License signature or expiry is invalid.'); } }} /></label>
    <label className="handoff-privacy"><input type="checkbox" checked={whiteLabel} onChange={e => setWhiteLabel(e.target.checked)} /> Remove WorkflowProof attribution (requires signed license or active Agency Pro / Team entitlement)</label>
    <label className="handoff-privacy"><input type="checkbox" checked={shareSafe} onChange={e => setShareSafe(e.target.checked)} /> Redact report details before export (recommended)</label>
    <p>Names entered above remain in the export. Preparing a report does not certify security or record client approval. Everything is generated locally.</p>
    <button className="primary" disabled={busy} onClick={exportReport}>{busy ? 'Preparing report…' : 'Export executive report / PDF'}</button>
    {message && <p role="status">{message}</p>}
    </Modal>}
  </section>;
}
