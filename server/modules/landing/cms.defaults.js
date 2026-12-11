import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const hashOf = (value) => createHash('sha256').update(String(value)).digest('hex')

const LOCALES = new URL('../../../client/src/i18n/locales/', import.meta.url)
const BUNDLED = ['en', 'es', 'fr']

function readLocale(language, ns) {
  return JSON.parse(readFileSync(new URL(`${language}/${ns}.json`, LOCALES), 'utf8'))
}

function flatten(node, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(node ?? {})) {
    const path = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object' && !Array.isArray(value)) flatten(value, path, out)
    else if (typeof value === 'string') out[path] = value
  }
  return out
}

function pickByPrefix(flat, prefixes) {
  const out = {}
  for (const [key, value] of Object.entries(flat)) {
    if (prefixes.some((prefix) => key === prefix || key.startsWith(`${prefix}.`))) out[key] = value
  }
  return out
}

const NAMESPACE_PICKS = [
  { ns: 'landing', prefixes: null },
  { ns: 'website', prefixes: ['pricing', 'loadError'] },
  { ns: 'enums', prefixes: ['workPreference', 'employmentType'] },
  { ns: 'common', prefixes: ['remote', 'visaSponsorship', 'city.value', 'theme', 'credit'] },
  { ns: 'agency', prefixes: ['candidate.agencyTag', 'candidate.forClient', 'candidate.confidentialClient', 'placements.range', 'placements.rate'] },
  { ns: 'shell', prefixes: ['language'] },
]

function loadLanguageDefaults(language) {
  const flat = {}
  for (const { ns, prefixes } of NAMESPACE_PICKS) {
    const raw = flatten(readLocale(language, ns))
    const picked = prefixes ? pickByPrefix(raw, prefixes) : raw
    for (const [key, value] of Object.entries(picked)) {
      flat[`${ns}:${key}`] = value
    }
  }
  return flat
}

const DEFAULTS = Object.fromEntries(BUNDLED.map((lang) => [lang, loadLanguageDefaults(lang)]))
const DEFAULT_HASHES = Object.fromEntries(Object.entries(DEFAULTS.en).map(([key, value]) => [key, hashOf(value)]))

/** Editable Homepage CMS sections shown in Admin › Website › Homepage (pure copy only; backend/template tokens stay automatic). */
export const CMS_SECTIONS = [
  {
    id: 'hero',
    fields: [
      { key: 'landing:hero.titleLead', label: 'Hero headline', multiline: false },
      { key: 'landing:hero.text', label: 'Hero intro paragraph', multiline: true },
      { key: 'landing:hero.start', label: 'Primary CTA button', multiline: false },
      { key: 'landing:hero.what', label: 'Search job placeholder', multiline: false },
      { key: 'landing:hero.where', label: 'Search location placeholder', multiline: false },
      { key: 'landing:hero.search', label: 'Search button label', multiline: false },
      { key: 'landing:hero.talentTitle', label: 'Top card quote', multiline: false },
      { key: 'landing:hero.talentText', label: 'Top card description', multiline: true },
      { key: 'landing:hero.remoteTitle', label: 'Bottom card quote', multiline: false },
      { key: 'landing:hero.remoteText', label: 'Bottom card description', multiline: true },
    ],
  },
  {
    id: 'nav',
    fields: [
      { key: 'landing:nav.home', label: 'Home link', multiline: false },
      { key: 'landing:nav.about', label: 'About link', multiline: false },
      { key: 'landing:nav.jobs', label: 'Jobs link', multiline: false },
      { key: 'landing:nav.agencies', label: 'Agencies link', multiline: false },
      { key: 'landing:nav.blog', label: 'Blog link', multiline: false },
      { key: 'landing:nav.pricing', label: 'Pricing link', multiline: false },
      { key: 'landing:nav.faq', label: 'FAQ link', multiline: false },
      { key: 'landing:nav.contact', label: 'Contact link', multiline: false },
      { key: 'landing:nav.signIn', label: 'Login button', multiline: false },
    ],
  },
  {
    id: 'trusted',
    fields: [{ key: 'landing:trusted.title', label: 'Trusted strip heading', multiline: false }],
  },
  {
    id: 'categories',
    backendNote: 'categories',
    fields: [
      { key: 'landing:categories.titleLead', label: 'Section heading', multiline: false },
      { key: 'landing:categories.titleAccent', label: 'Heading accent', multiline: false },
      { key: 'landing:categories.text', label: 'Section intro', multiline: true },
      { key: 'landing:categories.remote', label: 'Remote card description', multiline: true },
      { key: 'landing:categories.hybrid', label: 'Hybrid card description', multiline: true },
      { key: 'landing:categories.on_site', label: 'On-site card description', multiline: true },
      { key: 'landing:categories.full_time', label: 'Full-time card description', multiline: true },
      { key: 'landing:categories.part_time', label: 'Part-time card description', multiline: true },
      { key: 'landing:categories.contract', label: 'Contract card description', multiline: true },
    ],
  },
  {
    id: 'sectors',
    backendNote: 'sectors',
    fields: [
      { key: 'landing:sectors.titleLead', label: 'Section heading', multiline: false },
      { key: 'landing:sectors.titleAccent', label: 'Heading accent', multiline: false },
      { key: 'landing:sectors.text', label: 'Section intro', multiline: true },
      { key: 'landing:sectors.viewAll', label: 'View all jobs link', multiline: false },
    ],
  },
  {
    id: 'steps',
    fields: [
      { key: 'landing:steps.titleLead', label: 'Section heading', multiline: false },
      { key: 'landing:steps.titleAccent', label: 'Heading accent', multiline: false },
      { key: 'landing:steps.text', label: 'Section intro', multiline: true },
      { key: 'landing:steps.registerTitle', label: 'Step 1 title', multiline: false },
      { key: 'landing:steps.registerText', label: 'Step 1 description', multiline: true },
      { key: 'landing:steps.searchTitle', label: 'Step 2 title', multiline: false },
      { key: 'landing:steps.searchText', label: 'Step 2 description', multiline: true },
      { key: 'landing:steps.resumeTitle', label: 'Step 3 title', multiline: false },
      { key: 'landing:steps.resumeText', label: 'Step 3 description', multiline: true },
      { key: 'landing:steps.applyTitle', label: 'Step 4 title', multiline: false },
      { key: 'landing:steps.applyText', label: 'Step 4 description', multiline: true },
    ],
  },
  {
    id: 'vacancies',
    backendNote: 'vacancies',
    fields: [
      { key: 'landing:vacancies.titleLead', label: 'Section heading', multiline: false },
      { key: 'landing:vacancies.titleAccent', label: 'Heading accent', multiline: false },
      { key: 'landing:vacancies.text', label: 'Section intro', multiline: true },
      { key: 'landing:vacancies.apply', label: 'Apply button label', multiline: false },
      { key: 'landing:vacancies.all', label: 'See all jobs button', multiline: false },
    ],
  },
  {
    id: 'agency',
    backendNote: 'agency',
    fields: [
      { key: 'landing:agencyJobs.titleLead', label: 'Agency jobs heading', multiline: false },
      { key: 'landing:agencyJobs.titleAccent', label: 'Agency jobs accent', multiline: false },
      { key: 'landing:agencyJobs.text', label: 'Agency jobs intro', multiline: true },
      { key: 'landing:agencyJobs.all', label: 'See all agency jobs button', multiline: false },
      { key: 'landing:agencyBand.title', label: 'Agency banner title', multiline: false },
      { key: 'landing:agencyBand.text', label: 'Agency banner description', multiline: true },
      { key: 'landing:agencyBand.learnMore', label: 'Learn more button', multiline: false },
      { key: 'landing:agencyBand.signUp', label: 'Agency sign-up link', multiline: false },
    ],
  },
  {
    id: 'career',
    fields: [
      { key: 'landing:career.title', label: 'Career banner title', multiline: false },
      { key: 'landing:career.text', label: 'Career banner description', multiline: true },
    ],
  },
  {
    id: 'reviews',
    backendNote: 'reviews',
    fields: [
      { key: 'landing:reviews.titleLead', label: 'Section heading', multiline: false },
      { key: 'landing:reviews.titleAccent', label: 'Heading accent', multiline: false },
      { key: 'landing:reviews.text', label: 'Section intro', multiline: true },
    ],
  },
  {
    id: 'pricing',
    backendNote: 'pricing',
    fields: [
      { key: 'website:pricing.titleLead', label: 'Section heading', multiline: false },
      { key: 'website:pricing.titleAccent', label: 'Heading accent', multiline: false },
      { key: 'website:pricing.text', label: 'Section intro', multiline: true },
      { key: 'website:pricing.candidate', label: 'Job seekers tab', multiline: false },
      { key: 'website:pricing.recruiter', label: 'Recruiters tab', multiline: false },
      { key: 'website:pricing.agency', label: 'Agencies tab', multiline: false },
      { key: 'website:pricing.startFree', label: 'Free plan button', multiline: false },
      { key: 'website:pricing.startPaid', label: 'Paid plan button', multiline: false },
      { key: 'landing:pricing.details', label: 'Plan details button', multiline: false },
    ],
  },
  {
    id: 'faq',
    backendNote: 'faq',
    fields: [
      { key: 'landing:faq.titleLead', label: 'Section heading', multiline: false },
      { key: 'landing:faq.titleAccent', label: 'Heading accent', multiline: false },
      { key: 'landing:faq.text', label: 'Section intro', multiline: true },
    ],
  },
  {
    id: 'blog',
    backendNote: 'blog',
    fields: [
      { key: 'landing:blog.titleLead', label: 'Section heading', multiline: false },
      { key: 'landing:blog.titleAccent', label: 'Heading accent', multiline: false },
      { key: 'landing:blog.text', label: 'Section intro', multiline: true },
      { key: 'landing:blog.read', label: 'Read button label', multiline: false },
    ],
  },
  {
    id: 'cta',
    fields: [
      { key: 'landing:cta.title', label: 'CTA banner title', multiline: false },
      { key: 'landing:cta.text', label: 'CTA banner description', multiline: true },
      { key: 'landing:cta.join', label: 'CTA button', multiline: false },
    ],
  },
  {
    id: 'newsletter',
    fields: [
      { key: 'landing:newsletter.titleLead', label: 'Newsletter heading (line 1)', multiline: false },
      { key: 'landing:newsletter.titleRest', label: 'Newsletter heading (line 2)', multiline: false },
      { key: 'landing:newsletter.titleAccent', label: 'Newsletter heading accent', multiline: false },
      { key: 'landing:newsletter.subscribe', label: 'Subscribe button', multiline: false },
      { key: 'landing:newsletter.note', label: 'Newsletter note', multiline: true },
    ],
  },
  {
    id: 'footer',
    backendNote: 'footer',
    fields: [
      { key: 'landing:footer.blurb', label: 'Footer brand blurb', multiline: true },
      { key: 'landing:footer.signUp', label: 'Footer sign-up button', multiline: false },
    ],
  },
]

export const CMS_FIELD_KEYS = new Set(Object.keys(DEFAULTS.en))

/** 2026-11-30: where the EU banner points until an admin sets another link (EPSO's EU Careers, English home). */
export const EU_CAREERS_URL = 'https://eu-careers.europa.eu/en'

/** 2026-12-02: the social networks shown in the hero and footer, in display order, with placeholder links until an admin sets
 *  the real pages. */
export const SOCIAL_DEFAULTS = {
  facebook: 'https://www.facebook.com/',
  youtube: 'https://www.youtube.com/',
  instagram: 'https://www.instagram.com/',
  x: 'https://x.com/',
  linkedin: 'https://www.linkedin.com/',
}

export const defaultMasterFields = () => ({ ...DEFAULTS.en })
export const defaultTranslation = (language, key) => DEFAULTS[language]?.[key] ?? null
export const defaultHash = (key) => DEFAULT_HASHES[key] ?? null

/** Converts `{ 'landing:hero.titleLead': 'Find…' }` back into `{ landing: { hero: { titleLead: 'Find…' } } }`. */
export function unflattenCms(flat) {
  const out = {}
  for (const [fullKey, value] of Object.entries(flat)) {
    const colon = fullKey.indexOf(':')
    if (colon < 0) continue
    const ns = fullKey.slice(0, colon)
    const parts = fullKey.slice(colon + 1).split('.')
    let cursor = (out[ns] ??= {})
    for (let i = 0; i < parts.length - 1; i += 1) {
      const part = parts[i]
      if (!cursor[part] || typeof cursor[part] !== 'object') cursor[part] = {}
      cursor = cursor[part]
    }
    cursor[parts.at(-1)] = value
  }
  return out
}
