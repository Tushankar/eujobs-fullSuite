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

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), precompress()],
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
