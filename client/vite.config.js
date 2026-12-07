import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * Perf 2026-12-07: a brotli (.br) and gzip (.gz) copy of every text file next to it in dist, so whatever serves the
 * frontend (nginx gzip_static/brotli_static, Caddy `precompressed`, Apache, a CDN) can send the small file without
 * compressing on each request. Files under 1 KB are left alone.
 */
function precompress() {
  let outDir
  const TEXT = /\.(js|css|html|svg|json|txt|xml|webmanifest)$/
  const files = (dir) => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? files(join(dir, name)) : [join(dir, name)]))
  return {
    name: 'precompress',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      for (const file of files(outDir).filter((name) => TEXT.test(name))) {
        const data = readFileSync(file)
        if (data.length < 1024) continue
        writeFileSync(`${file}.br`, brotliCompressSync(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: data.length } }))
        writeFileSync(`${file}.gz`, gzipSync(data, { level: 9 }))
      }
    },
  }
}

/** Signed-in areas, sign-in flows and one-time links: nothing for a search engine there. */
const NO_CRAWL = ['/candidate', '/recruiter', '/agency', '/admin', '/agencies/login', '/agencies/signup', '/sign-in', '/sign-up', '/verify-email', '/forgot-password', '/reset-password', '/newsletter/']
/** Public pages listed in sitemap.xml. */
const SITEMAP_PATHS = ['/', '/jobs', '/pricing', '/agencies', '/blog', '/legal/terms', '/legal/privacy', '/legal/imprint']

/**
 * SEO 2026-12-07. VITE_SITE_URL is the final public domain (e.g. https://eujobs.careers). Until it is set (the temporary
 * Vercel URL) robots.txt has no Sitemap line, sitemap.xml is not built and no page names a canonical address.
 * VITE_API_URL on another origin gets a preconnect, so the landing page's API calls skip the connection setup.
 */
function seoFiles() {
  let siteUrl = ''
  let apiOrigin = ''
  return {
    name: 'seo-files',
    apply: 'build',
    configResolved(config) {
      siteUrl = (config.env.VITE_SITE_URL ?? '').replace(/\/+$/, '')
      try {
        apiOrigin = config.env.VITE_API_URL ? new URL(config.env.VITE_API_URL).origin : ''
      } catch {
        apiOrigin = ''
      }
    },
    transformIndexHtml() {
      return apiOrigin ? [{ tag: 'link', attrs: { rel: 'preconnect', href: apiOrigin, crossorigin: '' }, injectTo: 'head-prepend' }] : []
    },
    generateBundle() {
      const robots = ['User-agent: *', 'Allow: /', ...NO_CRAWL.map((path) => `Disallow: ${path}`)]
      if (siteUrl) robots.push('', `Sitemap: ${siteUrl}/sitemap.xml`)
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `${robots.join('\n')}\n` })
      if (!siteUrl) return
      const urls = SITEMAP_PATHS.map((path) => `  <url><loc>${siteUrl}${path}</loc></url>`)
      const sitemap = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, '</urlset>']
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `${sitemap.join('\n')}\n` })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), precompress(), seoFiles()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // The API runs locally; the e2e harness points the proxy at its own server (M-204).
  server: {
    proxy: {
      // ws: the interview signaling WebSocket (§3.23) shares the API's port.
      '/api': { target: process.env.VITE_API_PROXY ?? 'http://localhost:5000', ws: true },
    },
  },
})
