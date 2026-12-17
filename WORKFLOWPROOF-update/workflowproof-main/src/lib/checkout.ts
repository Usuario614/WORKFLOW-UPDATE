// Public payment links only. Never put provider secrets in VITE_* variables.
export function validateCheckoutUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    const hosts = ['buy.stripe.com', 'checkout.stripe.com', 'checkout.lemonsqueezy.com', 'checkout.paddle.com'];
    const allowed = hosts.includes(url.hostname) || url.hostname.endsWith('.lemonsqueezy.com');
    return url.protocol === 'https:' && !url.username && !url.password && !url.port && allowed ? url.href : null;
  } catch { return null; }
}
