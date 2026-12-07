import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

/*
 * UI text (M-141, §2.15). English is bundled; Spanish and French load on demand. Other world languages
 * load their Homepage CMS and translated bundles dynamically from /landing and fall back to English
 * for secondary keys. In development and test, en/es/fr have no fallback so missing keys error loudly.
 * Perf 2026-12-07: only the English the public pages paint with is in the first download (~26 KB of ~91 KB gzipped).
 * The rest of English is one chunk (english.js): the signed-out landing page loads it once the page has loaded, every
 * other page waits for it (main.jsx, and the router's root loader for a page opened from the landing page).
 */
const firstPaint = import.meta.glob(
  [
    './locales/en/agency.json',
    './locales/en/billing.json',
    './locales/en/common.json',
    './locales/en/enums.json',
    './locales/en/errors.json',
    './locales/en/landing.json',
    './locales/en/shell.json',
    './locales/en/validation.json',
    './locales/en/website.json',
  ],
  { eager: true, import: 'default' },
)
const onDemand = import.meta.glob(['./locales/*/*.json', '!./locales/en/*.json'], { import: 'default' })
const loadEnglish = () => import('./english.js').then((module) => module.default)

const fileParts = (path) => path.match(/locales\/(\w+)\/(\w+)\.json$/).slice(1)

export const LANGUAGES = [...new Set(Object.keys({ ...firstPaint, ...onDemand }).map((path) => fileParts(path)[0]))].sort()
const FIRST_PAINT = Object.keys(firstPaint).map((path) => fileParts(path)[1])
const DEFAULT_LANGUAGE = 'en'
const RTL_LANGUAGES = new Set(['ar', 'dv', 'fa', 'he', 'ps', 'sd', 'ug', 'ur', 'yi'])
const appliedSignatures = new Map()

/** Whether `language` is written right-to-left (Urdu, Arabic, Persian, Hebrew, etc.). */
export const isRtlLanguage = (language) => RTL_LANGUAGES.has(String(language ?? '').slice(0, 2).toLowerCase())

const backend = {
  type: 'backend',
  init() {},
  read(language, namespace, callback) {
    const load = language === DEFAULT_LANGUAGE ? () => loadEnglish().then((english) => english[namespace] ?? {}) : onDemand[`./locales/${language}/${namespace}.json`]
    if (!load) {
      if (!LANGUAGES.includes(language)) return callback(null, {})
      return callback(new Error(`No ${language}/${namespace} translations`), false)
    }
    load().then(
      (data) => callback(null, data),
      (error) => callback(error, false),
    )
    return undefined
  },
}

/** The browser's language when it is one of ours (M-135), else English. */
export function browserLanguage() {
  const preferred = (navigator.languages ?? [navigator.language]).map((tag) => tag.slice(0, 2).toLowerCase())
  return preferred.find((language) => LANGUAGES.includes(language)) ?? DEFAULT_LANGUAGE
}

/** Endonym with a capital first letter ("Español", "Français", "日本語"). */
export function languageName(language) {
  try {
    const name = new Intl.DisplayNames([language], { type: 'language' }).of(language) ?? language
    return name.charAt(0).toLocaleUpperCase(language) + name.slice(1)
  } catch {
    try {
      const name = new Intl.DisplayNames(['en'], { type: 'language' }).of(language) ?? language
      return name.charAt(0).toUpperCase() + name.slice(1)
    } catch {
      return language.toUpperCase()
    }
  }
}

/** Endonym and UI-locale label for a language code (used by the searchable all-languages picker). */
export function languageLabels(code, uiLanguage = 'en') {
  const nativeName = languageName(code)
  let uiName = nativeName
  try {
    uiName = new Intl.DisplayNames([uiLanguage], { type: 'language' }).of(code) ?? nativeName
  } catch {
    uiName = nativeName
  }
  return { code, nativeName, uiName }
}

/** Applies Homepage CMS & translated resources from `GET /landing` into i18next without redundant re-writes. */
export function applyCmsResources(language, cms) {
  if (!cms || !language) return
  const signature = JSON.stringify(cms)
  if (appliedSignatures.get(language) === signature) return
  appliedSignatures.set(language, signature)
  for (const [namespace, data] of Object.entries(cms)) {
    if (data && typeof data === 'object') {
      i18n.addResourceBundle(language, namespace, data, true, true)
    }
  }
}

function applyDocumentLanguage(lng) {
  document.documentElement.lang = lng
  document.documentElement.dir = isRtlLanguage(lng) ? 'rtl' : 'ltr'
}

/**
 * Starts i18next with the namespaces the public pages paint with. `firstPaintOnly`: the signed-out landing page, which
 * mounts before the rest arrive (loaded once the page has loaded); anything else waits for every namespace.
 */
export async function initI18n(language, { firstPaintOnly = false } = {}) {
  i18n.on('languageChanged', applyDocumentLanguage)
  const initial = /^[a-z]{2}$/.test(language) ? language : DEFAULT_LANGUAGE
  applyDocumentLanguage(initial)
  await i18n
    .use(backend)
    .use(initReactI18next)
    .init({
      resources: { en: Object.fromEntries(Object.entries(firstPaint).map(([path, data]) => [fileParts(path)[1], data])) },
      partialBundledLanguages: true,
      lng: initial,
      load: 'languageOnly',
      fallbackLng: (code) => (LANGUAGES.includes(code) ? (import.meta.env.DEV ? [] : [DEFAULT_LANGUAGE]) : [DEFAULT_LANGUAGE]),
      ns: FIRST_PAINT,
      defaultNS: 'common',
      interpolation: { escapeValue: false },
      saveMissing: import.meta.env.DEV,
      saveMissingTo: 'current',
      missingKeyHandler: (languages, namespace, key) => {
        if (languages.some((lng) => LANGUAGES.includes(lng))) {
          console.error(`Missing i18n key ${namespace}:${key} (${languages.join(', ')})`)
        }
      },
      react: { useSuspense: false, bindI18nStore: 'added' },
    })
  if (!firstPaintOnly) await allNamespaces()
  else if (document.readyState === 'complete') allNamespaces()
  else window.addEventListener('load', allNamespaces, { once: true })
  return i18n
}

let everyNamespace = null
/** Every namespace, in English and the current language; the first call loads them, later ones wait for that. */
export function allNamespaces() {
  everyNamespace ??= loadEnglish().then((english) => {
    // English that is already there (the first-paint part, with the Homepage CMS text over it) stays as it is. Silent:
    // nothing on screen uses these yet, and an "added" event re-rendered the whole landing page (~0.9 s on a slow phone).
    for (const [namespace, data] of Object.entries(english)) {
      if (!i18n.hasResourceBundle(DEFAULT_LANGUAGE, namespace)) i18n.addResourceBundle(DEFAULT_LANGUAGE, namespace, data, false, false, { silent: true, skipCopy: true })
    }
    return i18n.loadNamespaces(Object.keys(english))
  })
  return everyNamespace
}

export default i18n
