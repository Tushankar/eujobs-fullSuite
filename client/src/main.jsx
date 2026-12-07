import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Self-hosted fonts (M-192): only the weights the stylesheets use.
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/manrope/700.css'
import '@fontsource/manrope/800.css'
import './styles/variables.css'
import './styles/globals.css'
import './styles/utilities.css'
import { loadMe } from './app/session.js'
import { getToken } from './app/token.js'
import { browserLanguage, initI18n } from './i18n/index.js'
import { readAnonymousPreference } from './lib/preferences.js'
import { startStickySide } from './lib/stickySide.js'
import App from './app/App.jsx'

// Anonymous language first (M-135); a signed-in account then switches to its own before the first paint.
// Perf 2026-12-07: the signed-out landing page paints with the first-paint translations; the rest follow (i18n/index.js).
await initI18n(readAnonymousPreference('language') ?? browserLanguage(), { firstPaintOnly: location.pathname === '/' && !getToken() })
// A failed /me is shown by the route's loader (RouteError), not here, so the app still mounts.
await loadMe().catch(() => {})
startStickySide()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
