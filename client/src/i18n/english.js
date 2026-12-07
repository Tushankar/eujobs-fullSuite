/*
 * All of English in one chunk (perf 2026-12-07), loaded by i18n/index.js after the first paint of the landing page and
 * before any other page. Namespace name → its texts.
 */
const files = import.meta.glob('./locales/en/*.json', { eager: true, import: 'default' })

export default Object.fromEntries(Object.entries(files).map(([path, data]) => [path.match(/(\w+)\.json$/)[1], data]))
