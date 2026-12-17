import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  let origin = '';
  const configuredSite = env.VITE_PUBLIC_SITE_URL || process.env.RENDER_EXTERNAL_URL;
  if (configuredSite) {
    const site = new URL(configuredSite);
    if (site.protocol !== 'https:' || site.username || site.password) throw new Error('VITE_PUBLIC_SITE_URL must be a public HTTPS origin.');
    origin = site.origin;
  }
  return { plugins: [react(), { name: 'workflowproof-social-origin', transformIndexHtml(html: string) {
    if (!origin) return html;
    return html.replaceAll('content="/social-preview.png"', `content="${origin}/social-preview.png"`).replace('</head>', `<link rel="canonical" href="${origin}/" /><meta property="og:url" content="${origin}/" /></head>`);
  } }], server: { port: 5173 } };
});
