import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { Pencil } from 'lucide-react'
import { Icon } from '@/components/ui'
import { useDocumentTitle } from '@/components/layout/useDocumentTitle.js'
import { useSite } from '@/app/site.js'
import { applyCmsResources } from '@/i18n/index.js'
import { useCanonical } from '@/lib/canonical.js'
import { applyTheme } from '@/lib/theme.js'
import { cx } from '@/utils/cx.js'
import { useLanding } from '../api.js'
import LandingHero from '../components/landing/LandingHero.jsx'
import { AgencyBand, AgencyJobs, CallToAction, CareerBanner, Categories, Faq, Footer, Sectors, Steps, TrustedStrip, Vacancies } from '../components/landing/LandingSections.jsx'
import LandingPricing from '../components/landing/LandingPricing.jsx'
import { Blogs, Testimonials } from '../components/landing/LandingStories.jsx'
import styles from '../components/landing/Landing.module.css'
import StickyNav from '../components/StickyNav.jsx'
import { useHiddenScrollbar } from '../components/useHiddenScrollbar.js'
import { scrollToSection, useLandingMotion } from '../components/landing/useLandingMotion.js'
import previewStyles from './LandingPagePreview.module.css'

function unflattenCms(flat) {
  const out = {}
  for (const [fullKey, value] of Object.entries(flat ?? {})) {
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

function mergeCmsDeep(base, overlay) {
  const out = { ...base }
  for (const [key, value] of Object.entries(overlay ?? {})) {
    if (value && typeof value === 'object' && !Array.isArray(value) && out[key] && typeof out[key] === 'object' && !Array.isArray(out[key])) {
      out[key] = mergeCmsDeep(out[key], value)
    } else {
      out[key] = value
    }
  }
  return out
}

function PreviewBlock({ enabled, id, label, selected, onSelect, children }) {
  if (!enabled) return children
  const active = selected === id
  return (
    <div
      className={cx(previewStyles.block, active && previewStyles.blockActive)}
      data-cms-block={id}
      onClick={(event) => {
        event.stopPropagation()
        onSelect(id)
      }}
    >
      <button
        type="button"
        data-cms-badge
        className={cx(previewStyles.badge, active && previewStyles.badgeActive)}
        onClick={(event) => {
          event.stopPropagation()
          onSelect(id)
        }}
      >
        <Icon as={Pencil} size={11} />
        {label}
      </button>
      {children}
    </div>
  )
}

/**
 * The public home page at / for signed-out visitors (Figma 396:546, owner decisions 2026-11-11 and 2026-11-13): live
 * jobs, counts, approved reviews, FAQs, the newest blog posts and the footer contact from GET /landing. A link such as
 * /#jobs from another public page scrolls to its section once the data is in.
 * Also supports `?cmsPreview=1` inside the Admin › Website › Homepage iframe so Desktop and Mobile previews render
 * genuine viewport media queries at full height with live draft text overlays.
 */
export default function LandingPage() {
  const { t, i18n } = useTranslation()
  const { data: liveData, isError, refetch } = useLanding()
  // Perf 2026-12-07: the store hands new data over in one synchronous render (~0.35 s on a slow phone); deferred, React
  // renders the sections in short slices instead. What shows, and when the animations start, is the same.
  const data = useDeferredValue(liveData)
  const { hash, search } = useLocation()
  const cmsPreview = useMemo(() => new URLSearchParams(search).get('cmsPreview') === '1', [search])
  const [selectedSection, setSelectedSection] = useState('hero')
  const [previewDraft, setPreviewDraft] = useState(null)
  const [previewLang, setPreviewLang] = useState(null)

  useDocumentTitle(null)
  // SEO 2026-12-07: the main site's home names the final domain (VITE_SITE_URL) as canonical, so a copy on another
  // host (the temporary Vercel URL) never becomes the indexed one. Unset: no canonical. Sector sites keep their own.
  const { site } = useSite()
  const siteUrl = import.meta.env.VITE_SITE_URL?.replace(/\/+$/, '')
  useCanonical(siteUrl && !site && !cmsPreview ? `${siteUrl}/` : null)
  useHiddenScrollbar()
  const root = useRef(null)
  const ready = Boolean(data) || isError
  // Admin preview: the saved settings this page shows (EU banner, social links), to refetch when the admin saves new ones.
  const settingsRef = useRef(null)
  useEffect(() => {
    settingsRef.current = data ? JSON.stringify({ euBanner: data.euBanner, socialLinks: data.contact?.social }) : null
  }, [data])
  useLandingMotion(root, !cmsPreview && ready)

  useEffect(() => {
    if (cmsPreview) return
    const target = ready && hash && document.querySelector(hash)
    if (target) scrollToSection(target)
  }, [cmsPreview, ready, hash])

  // Admin CMS preview bridge: receive live language + unsaved edits from parent, report full height & clicks.
  useEffect(() => {
    if (!cmsPreview) return undefined
    const origin = window.location.origin
    const onMessage = (event) => {
      if (event.origin !== origin) return
      if (event.data?.type !== 'cms-sync') return
      if (event.data.selectedSection) setSelectedSection(event.data.selectedSection)
      if (event.data.theme) applyTheme(event.data.theme)
      if (event.data.language) setPreviewLang(event.data.language)
      if (event.data.draftValues) setPreviewDraft(event.data.draftValues)
      if (event.data.euBanner && event.data.socialLinks && settingsRef.current) {
        const next = JSON.stringify({ euBanner: event.data.euBanner, socialLinks: event.data.socialLinks })
        if (next !== settingsRef.current) refetch()
      }
    }
    window.addEventListener('message', onMessage)
    window.parent?.postMessage({ type: 'cms-ready' }, origin)
    return () => window.removeEventListener('message', onMessage)
  }, [cmsPreview, refetch])

  useLayoutEffect(() => {
    if (!cmsPreview || !previewLang) return
    const merged = previewDraft ? mergeCmsDeep(data?.cms ?? {}, unflattenCms(previewDraft)) : { ...data?.cms }
    if (Object.keys(merged).length) applyCmsResources(previewLang, merged)
    if (i18n.language !== previewLang) i18n.changeLanguage(previewLang)
  }, [cmsPreview, previewLang, previewDraft, data?.cms, i18n])

  useLayoutEffect(() => {
    if (!cmsPreview || !root.current) return undefined
    const origin = window.location.origin
    const el = root.current
    const main = el.firstElementChild
    const report = () => {
      const height = main ? Math.ceil(main.offsetTop + main.offsetHeight + 24) : Math.ceil(el.getBoundingClientRect().height)
      window.parent?.postMessage({ type: 'cms-height', height }, origin)
    }
    report()
    const observer = new ResizeObserver(report)
    observer.observe(el)
    if (main) observer.observe(main)
    window.addEventListener('resize', report)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', report)
    }
  }, [cmsPreview, data, previewLang, previewDraft])

  function selectPreviewSection(id) {
    setSelectedSection(id)
    window.parent?.postMessage({ type: 'cms-select', section: id }, window.location.origin)
  }

  function interceptPreviewClick(event) {
    if (!cmsPreview || event.target.closest('[data-cms-badge]')) return
    const block = event.target.closest('[data-cms-block]')
    if (!block) return
    if (event.target.closest('a, button, input, select, textarea, label')) {
      event.preventDefault()
      event.stopPropagation()
      selectPreviewSection(block.dataset.cmsBlock)
    }
  }

  const labelOf = (id) => (cmsPreview ? t(`website:admin.homepage.sections.${id}`) : '')

  return (
    <div
      ref={root}
      className={cx(styles.page, cmsPreview && previewStyles.previewPage)}
      onClickCapture={cmsPreview ? interceptPreviewClick : undefined}
      onSubmitCapture={cmsPreview ? (event) => event.preventDefault() : undefined}
    >
      {!cmsPreview && <StickyNav />}
      <main className={styles.column}>
        <PreviewBlock enabled={cmsPreview} id="hero" label={labelOf('hero')} selected={selectedSection === 'nav' ? 'hero' : selectedSection} onSelect={selectPreviewSection}>
          <LandingHero siteCopy={data?.siteCopy} social={data?.contact?.social} />
        </PreviewBlock>
        <PreviewBlock enabled={cmsPreview} id="trusted" label={labelOf('trusted')} selected={selectedSection} onSelect={selectPreviewSection}>
          <TrustedStrip />
        </PreviewBlock>
        <PreviewBlock enabled={cmsPreview} id="categories" label={labelOf('categories')} selected={selectedSection} onSelect={selectPreviewSection}>
          <Categories counts={data?.counts} />
        </PreviewBlock>
        <PreviewBlock enabled={cmsPreview} id="sectors" label={labelOf('sectors')} selected={selectedSection} onSelect={selectPreviewSection}>
          <Sectors counts={data?.counts.sector} sectorNames={data?.sectorNames} />
        </PreviewBlock>
        <PreviewBlock enabled={cmsPreview} id="steps" label={labelOf('steps')} selected={selectedSection} onSelect={selectPreviewSection}>
          <Steps />
        </PreviewBlock>
        <PreviewBlock enabled={cmsPreview} id="vacancies" label={labelOf('vacancies')} selected={selectedSection} onSelect={selectPreviewSection}>
          {isError ? <p className={`${styles.card} ${styles.empty}`}>{t('landing:loadError')}</p> : <Vacancies jobs={data?.jobs ?? null} />}
        </PreviewBlock>
        {/* Phase 7 (2026-11-23): agency jobs (only when there are some), then the "For agencies" band. */}
        <PreviewBlock enabled={cmsPreview} id="agency" label={labelOf('agency')} selected={selectedSection} onSelect={selectPreviewSection}>
          <AgencyJobs jobs={data?.agencyJobs} />
        </PreviewBlock>
        <PreviewBlock enabled={cmsPreview} id="agency" label={labelOf('agency')} selected={selectedSection} onSelect={selectPreviewSection}>
          <AgencyBand />
        </PreviewBlock>
        <PreviewBlock enabled={cmsPreview} id="career" label={labelOf('career')} selected={selectedSection} onSelect={selectPreviewSection}>
          <CareerBanner />
        </PreviewBlock>
        <PreviewBlock enabled={cmsPreview} id="reviews" label={labelOf('reviews')} selected={selectedSection} onSelect={selectPreviewSection}>
          <Testimonials reviews={data?.reviews} />
        </PreviewBlock>
        <PreviewBlock enabled={cmsPreview} id="pricing" label={labelOf('pricing')} selected={selectedSection} onSelect={selectPreviewSection}>
          <LandingPricing animate={!cmsPreview} />
        </PreviewBlock>
        <PreviewBlock enabled={cmsPreview} id="faq" label={labelOf('faq')} selected={selectedSection} onSelect={selectPreviewSection}>
          {data && <Faq faqs={data.faqs} />}
        </PreviewBlock>
        <PreviewBlock enabled={cmsPreview} id="blog" label={labelOf('blog')} selected={selectedSection} onSelect={selectPreviewSection}>
          <Blogs posts={data?.posts} />
        </PreviewBlock>
        <PreviewBlock enabled={cmsPreview} id="cta" label={labelOf('cta')} selected={selectedSection} onSelect={selectPreviewSection}>
          <CallToAction />
        </PreviewBlock>
        <PreviewBlock enabled={cmsPreview} id="footer" label={labelOf('footer')} selected={selectedSection} onSelect={selectPreviewSection}>
          <Footer total={data?.total} contact={data?.contact} />
        </PreviewBlock>
      </main>
    </div>
  )
}
