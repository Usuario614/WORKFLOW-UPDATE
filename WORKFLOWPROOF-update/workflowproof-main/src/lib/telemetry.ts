export const funnelEvents = ['demo_loaded','workflow_scanned','sample_report_opened','release_pack_downloaded','handoff_cta_clicked','waitlist_submitted','pricing_cta_clicked'] as const;
export type FunnelEvent = typeof funnelEvents[number];
let sink: undefined | ((event: FunnelEvent) => Promise<void>);
export function setTelemetrySink(next: typeof sink) { sink = next; }
export function analyticsEnabled() { try { return localStorage.getItem('workflowproof:analytics-consent:v1') === 'yes' && navigator.doNotTrack !== '1'; } catch { return false; } }
export function setAnalyticsConsent(enabled: boolean) { try { localStorage.setItem('workflowproof:analytics-consent:v1', enabled ? 'yes' : 'no'); } catch {} }
export function track(event: FunnelEvent) {
  if (!funnelEvents.includes(event) || !analyticsEnabled()) return;
  try { const key='workflowproof:funnel-counts:v1'; const counts=JSON.parse(localStorage.getItem(key)||'{}'); counts[event]=(Number(counts[event])||0)+1; localStorage.setItem(key,JSON.stringify(counts)); } catch {}
  if (sink) { void sink(event).catch(() => {}); return; }
  const client=(window as Window & {plausible?: (name:string,options:{u:string})=>void}).plausible;
  try { client?.(event,{u:location.origin+location.pathname}); } catch {}
}
