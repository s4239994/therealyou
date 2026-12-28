import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/**
 * Content Security Policy for the public website: the browser may only load code from this site
 * and only talk to the services the app actually uses. Added to web builds with WEB_CSP=1
 * (not the Android build, whose native bridge injects its own script).
 */
function csp(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), '')
  const supabase = env.VITE_SUPABASE_URL ? new URL(env.VITE_SUPABASE_URL).host : ''
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob: https:",
    `connect-src 'self' https://api.audius.co https://api.mangadex.org${supabase ? ` https://${supabase} wss://${supabase}` : ''}`,
    'frame-src https://www.youtube.com https://www.youtube-nocookie.com https://www.instagram.com https://www.tiktok.com',
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
  return {
    name: 'therealyou-csp',
    apply: 'build',
    transformIndexHtml: () =>
      process.env.WEB_CSP === '1' ? [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' }] : [],
  }
}

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), tailwindcss(), csp(mode)],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
}))
