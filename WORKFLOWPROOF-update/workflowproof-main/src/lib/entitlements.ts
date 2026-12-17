export interface EntitlementProfile { plan?: string; subscription_status?: string; subscription_expires_at?: string | null; current_period_end?: string | null; }
export function hasCurrentPaidPlan(profile: EntitlementProfile | null, now = Date.now()) {
  if (!profile || !['agency_pro','team_ci'].includes(profile.plan || '') || profile.subscription_status !== 'active') return false;
  const dates = [profile.subscription_expires_at, profile.current_period_end].filter((value): value is string => value != null);
  return dates.length > 0 && dates.every(value => Number.isFinite(Date.parse(value)) && Date.parse(value) > now);
}
