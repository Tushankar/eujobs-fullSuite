import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronDown, ChevronRight, MailCheck } from 'lucide-react'
import { BRAND } from '@/app/brand.js'
import careerGlass from '@/assets/landing/career-glass.webp'
import careerPhoto from '@/assets/landing/career-photo.webp'
import ctaGlass from '@/assets/landing/cta-glass.webp'
import ctaPhoto from '@/assets/landing/cta-photo.webp'
import faqGlowRed from '@/assets/landing/faq-glow-2.svg'
import faqGlowViolet from '@/assets/landing/faq-glow-1.svg'
import iconBriefcase from '@/assets/landing/icon-briefcase.svg?raw'
import iconClock from '@/assets/landing/icon-clock.svg?raw'
import iconHybrid from '@/assets/landing/icon-hybrid.svg?raw'
import iconOffice from '@/assets/landing/icon-office.svg?raw'
import iconRemote from '@/assets/landing/icon-remote.svg?raw'
import iconNote from '@/assets/landing/icon-note-text.svg?raw'
import iconAdd from '@/assets/landing/icon-add.svg'
import iconClipboard from '@/assets/landing/icon-clipboard-tick.svg?raw'
import iconClose from '@/assets/landing/icon-close.svg'
import iconCloud from '@/assets/landing/icon-document-cloud.svg?raw'
import iconDocument from '@/assets/landing/icon-document-text.svg?raw'
import iconUserSearch from '@/assets/landing/icon-user-search.svg?raw'
import abx from '@/assets/landing/logo-abx.svg'
import aces from '@/assets/landing/logo-aces.svg'
import ataMask from '@/assets/landing/logo-ata-mask.svg'
import ata from '@/assets/landing/logo-ata.svg'
import cubana from '@/assets/landing/logo-cubana.svg'
import delta from '@/assets/landing/logo-delta.svg'
import egyptair from '@/assets/landing/logo-egyptair.svg'
import viking from '@/assets/landing/logo-viking.svg'
import westjet from '@/assets/landing/logo-westjet.svg'
import jobsGlowBlue from '@/assets/landing/jobs-glow-blue.svg'
import jobsGlowGreen from '@/assets/landing/jobs-glow-green.svg'
import cardLines from '@/assets/landing/category-card-lines.svg'
import circuit from '@/assets/landing/category-circuit.svg?raw'
import contours from '@/assets/landing/pattern-contours.svg?raw'
import stepsGlass from '@/assets/landing/steps-glass.webp'
import stepsPhoto from '@/assets/landing/steps-photo.webp'
import BrandLogo from '@/components/layout/BrandLogo.jsx'
import { DeveloperCredit } from '@/components/layout/Copyright.jsx'
import { CompanyLogo, Skeleton, SkeletonRegion } from '@/components/ui'
import { check, useCooldown, useErrorText, useFormState } from '@/lib/forms.js'
import { useJobText } from '@/lib/jobText.js'
import { useFormat } from '@/lib/preferences.js'
import { sectorIcon, useSectors } from '@/lib/sectors.js'
import { useSubscribeNewsletterMutation } from '../../api.js'
import { ArrowPill, AvatarStack } from './LandingHero.jsx'
import InlineSvg from './InlineSvg.jsx'
import { motionLevel } from './motionSupport.js'
import SocialLinks from './SocialLinks.jsx'
import { useCountUp } from './useLandingMotion.js'
import styles from './Landing.module.css'

/** A section title whose last words are in the brand blue. */
function Title({ lead, accent, as: Tag = 'h2', id }) {
  return (
    <Tag id={id} className={styles.sectionTitle}>
      {lead} <span className={styles.accent}>{accent}</span>
    </Tag>
  )
}

/** Figma 396:798 — the owner kept the airline logos of the design (2026-11-11). */
export function TrustedStrip() {
  const { t } = useTranslation()
  return (
    <section className={styles.trusted} aria-labelledby="trusted-title">
      <h2 id="trusted-title" className={styles.trustedTitle}>
        {t('landing:trusted.title')}
      </h2>
      <div className={styles.trustedLogos}>
        <div className={styles.marquee} data-marquee>
          {[false, true].map((copy) => (
            <div key={String(copy)} className={styles.marqueeSet} aria-hidden={copy || undefined}>
              <img src={egyptair} alt="EgyptAir" />
              <img src={cubana} alt="Cubana" />
              <img src={delta} alt="Delta" />
              <span role="img" aria-label="ATA Airlines" className={styles.ata} style={{ backgroundImage: `url("${ata}")`, maskImage: `url("${ataMask}")`, WebkitMaskImage: `url("${ataMask}")`, maskPosition: 'center', WebkitMaskPosition: 'center', maskSize: '84px 25.6px', WebkitMaskSize: '84px 25.6px' }} />
              <img src={westjet} alt="WestJet" />
              <img src={abx} alt="ABX Air" />
              <img src={viking} alt="Viking" />
              <img src={aces} alt="ACES" />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* The six cards: the three work modes and three employment types, with live open-job counts. The work-mode icons are
   Figma 478:7735 / 478:7760 / 478:7748 (filled); the employment ones are the file's vuesax/linear set (D S › Outlined),
   like the steps section. All are tinted through currentColor. */
const CATEGORIES = [
  { group: 'workPreference', value: 'remote', icon: iconRemote },
  { group: 'workPreference', value: 'hybrid', icon: iconHybrid },
  { group: 'workPreference', value: 'on_site', icon: iconOffice },
  { group: 'employmentType', value: 'full_time', icon: iconBriefcase },
  { group: 'employmentType', value: 'part_time', icon: iconClock },
  { group: 'employmentType', value: 'contract', icon: iconNote },
]

/** Figma 396:887. Every card opens the public job list on its own tab (/jobs, owner 2026-11-16). */
export function Categories({ counts }) {
  const { t } = useTranslation()
  return (
    <section className={`${styles.card} ${styles.section}`} aria-labelledby="categories-title">
      <InlineSvg svg={circuit} className={styles.circuit} motion="circuit" />
      <div className={styles.sectionHead} data-reveal>
        <h2 id="categories-title" className={styles.sectionTitle}>
          {t('landing:categories.titleLead')} <span className={styles.accent}>{t('landing:categories.titleAccent')}</span>
        </h2>
        <p className={styles.sectionText}>{t('landing:categories.text')}</p>
      </div>
      <div className={styles.categories} data-stagger>
        {CATEGORIES.map(({ group, value, icon }, index) => (
          <Link key={value} to={`/jobs?${group}=${value}`} className={index === 0 ? `${styles.category} ${styles.categoryActive}` : styles.category}>
            <img src={cardLines} alt="" className={styles.categoryLines} aria-hidden="true" data-lines />
            <InlineSvg svg={icon} className={styles.categoryIcon} motion="icon" currentColor />
            <span>
              <h3 className={styles.categoryName}>{t(`enums:${group}.${value}`)}</h3>
              <p className={styles.categoryText}>{t(`landing:categories.${value}`)}</p>
              {counts && <CategoryCount value={counts[group][value]} />}
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

const MOBILE_SECTORS = 6

/**
 * 2026-11-24: "Browse by sector": the sectors that have open jobs right now, most jobs first, each opening /jobs on that
 * sector. Hidden while no job has a sector.
 */
export function Sectors({ counts, sectorNames }) {
  const { t } = useTranslation()
  const sectors = useSectors()
  const listRef = useRef(null)
  const [expanded, setExpanded] = useState(false)
  const rows = Object.entries(counts ?? {})
    .map(([key, count]) => ({ key, count, name: sectorNames?.[key] ?? sectors.name(key), Icon: sectorIcon(key) }))
    .filter((row) => row.name && row.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  if (!rows.length) return null
  const toggle = () => {
    // Rows that were hidden on a phone may still carry the scroll-in animation's start state: show them as they are.
    if (!expanded) {
      listRef.current?.querySelectorAll('[data-more]').forEach((item) => {
        item.style.removeProperty('opacity')
        item.style.removeProperty('transform')
      })
    }
    setExpanded(!expanded)
  }
  return (
    <section className={`${styles.card} ${styles.section} ${styles.sectors}`} aria-labelledby="sectors-title" data-landing-sectors>
      {/* Same decor as Categories (owner 2026-11-26): circuit lines top right, soft blue glow behind the heading. */}
      <InlineSvg svg={circuit} className={styles.circuit} motion="circuit" />
      <div className={styles.sectionHead} data-reveal>
        <Title id="sectors-title" lead={t('landing:sectors.titleLead')} accent={t('landing:sectors.titleAccent')} />
        <p className={styles.sectionText}>{t('landing:sectors.text')}</p>
        <Link to="/jobs" className={styles.sectorAll}>
          {t('landing:sectors.viewAll')}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
      {/* Directory rows (owner 2026-11-26): blue line icon, name, live count and a chevron, hairline dividers; a hovered
          row becomes a small Categories card (light blue, curved lines, blue border). */}
      {/* Phones (owner 2026-11-26): the top MOBILE_SECTORS rows, then "Show all sectors" opens the rest. */}
      <ul ref={listRef} id="sector-list" className={styles.sectorList} data-expanded={expanded || undefined} data-stagger>
        {rows.map((row, index) => (
          <li key={row.key} data-more={index >= MOBILE_SECTORS || undefined}>
            <Link
              to={`/jobs?sector=${row.key}`}
              className={styles.sectorLink}
              data-sector-link={row.key}
              aria-label={`${row.name}, ${t('landing:categories.jobs', { count: row.count })}`}
            >
              <img src={cardLines} alt="" className={styles.sectorLines} aria-hidden="true" />
              <row.Icon size={18} strokeWidth={1.75} className={styles.sectorIcon} aria-hidden="true" />
              <span className={styles.sectorName}>{row.name}</span>
              <span className={styles.sectorCount}>{row.count}</span>
              <ChevronRight size={16} className={styles.sectorChevron} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      {rows.length > MOBILE_SECTORS && (
        <button type="button" className={styles.sectorMore} aria-expanded={expanded} aria-controls="sector-list" onClick={toggle}>
          {expanded ? t('landing:sectors.showFewer') : t('landing:sectors.showAll', { count: rows.length })}
          <ChevronDown size={16} aria-hidden="true" className={expanded ? styles.sectorMoreOpen : undefined} />
        </button>
      )}
    </section>
  )
}

/** "7 open jobs", counting up when it scrolls into view. */
function CategoryCount({ value }) {
  const { t } = useTranslation()
  const ref = useRef(null)
  useCountUp(ref, value, (count) => t('landing:categories.jobs', { count }))
  return (
    <p ref={ref} className={styles.categoryCount}>
      {t('landing:categories.jobs', { count: value })}
    </p>
  )
}

const STEPS = [
  { key: 'register', icon: iconDocument },
  { key: 'search', icon: iconUserSearch },
  { key: 'resume', icon: iconCloud },
  { key: 'apply', icon: iconClipboard },
]

/** Figma 396:14249 ("About Us" in the nav). */
export function Steps() {
  const { t } = useTranslation()
  return (
    <section id="about" className={`${styles.steps} ${styles.anchor}`} aria-labelledby="steps-title">
      <img src={stepsGlass} alt="" className={styles.stepsGlass} aria-hidden="true" data-float />
      <div data-reveal>
        <h2 id="steps-title" className={styles.stepsTitle}>
          {t('landing:steps.titleLead')} <strong>{t('landing:steps.titleAccent')}</strong>
        </h2>
        <p className={styles.stepsText}>{t('landing:steps.text')}</p>
      </div>
      <div className={styles.stepsBody}>
        <img src={stepsPhoto} alt={t('landing:steps.imageAlt')} className={styles.stepsPhoto} data-wipe />
        <ol className={styles.stepList} data-stagger>
          {STEPS.map(({ key, icon }) => (
            <li key={key} className={styles.step}>
              <InlineSvg svg={icon} className={styles.stepIcon} motion="icon" />
              <div>
                <h3 className={styles.stepTitle}>{t(`landing:steps.${key}Title`)}</h3>
                <p className={styles.stepText}>{t(`landing:steps.${key}Text`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/**
 * One job of Figma 396:14338 with live data (company logo, place, type, mode, years, salary, age). An agency job
 * (2026-11-23) adds its client, an Agency tag and its dates, and shows its pay rate instead of a salary, as on /jobs.
 */
function JobRow({ job }) {
  const { t } = useTranslation()
  const format = useFormat()
  const text = useJobText()
  const place = text.place(job)
  const salary = job.agency ? job.agency.rate && text.rate(job.agency) : text.salary(job)
  return (
    <article className={styles.job}>
      <div className={styles.jobTop}>
        <CompanyLogo name={job.company.name} src={job.company.logoUrl} size={34} />
        <div className={styles.jobHead}>
          <h3 className={styles.jobTitle}>
            <Link to={`/jobs?job=${job.id}`}>{job.title}</Link>
          </h3>
          <p className={styles.jobCompany}>{[job.company.name, job.agency && text.client(job), place].filter(Boolean).join(' • ')}</p>
        </div>
        {job.publishedAt && <time className={styles.jobAgo} dateTime={job.publishedAt}>{format.relative(job.publishedAt)}</time>}
      </div>
      <ul className={styles.jobTags}>
        {job.agency && <li data-agency-tag>{t('agency:candidate.agencyTag')}</li>}
        {job.agency?.startDate && <li>{text.dates(job.agency)}</li>}
        {job.employmentType && <li>{t(`enums:employmentType.${job.employmentType}`)}</li>}
        {job.workPreference && <li>{t(`enums:workPreference.${job.workPreference}`)}</li>}
        {job.experienceYears != null && <li>{t('landing:vacancies.years', { count: job.experienceYears })}</li>}
        {job.visaSponsorship && <li data-visa-sponsorship>{t('common:visaSponsorship')}</li>}
      </ul>
      <div className={styles.jobBottom}>
        <AvatarStack to={`/jobs?job=${job.id}`} label={t('landing:vacancies.apply')} />
        <div className={styles.jobPay}>
          {salary && <span className={styles.jobSalary}>{salary}</span>}
          <Link to={`/jobs?job=${job.id}`} className={styles.jobApply}>
            {t('landing:vacancies.apply')} ↗
          </Link>
        </div>
      </div>
    </article>
  )
}

/** Figma 396:14290: the newest published jobs; `jobs` is null while they load (skeleton rows). */
export function Vacancies({ jobs }) {
  const { t } = useTranslation()
  return (
    <section id="jobs" className={`${styles.card} ${styles.section} ${styles.anchor}`} aria-labelledby="jobs-title">
      <InlineSvg svg={contours} className={styles.contours} motion="pattern" />
      <img src={jobsGlowGreen} alt="" className={styles.glow} style={{ left: -58, bottom: -472, width: 1113 }} aria-hidden="true" data-glow />
      <img src={jobsGlowBlue} alt="" className={styles.glow} style={{ left: 218, bottom: -459, width: 1049 }} aria-hidden="true" data-glow />
      <div className={styles.sectionHead} data-reveal>
        <Title lead={t('landing:vacancies.titleLead')} accent={t('landing:vacancies.titleAccent')} />
        <p className={styles.sectionText}>{t('landing:vacancies.text')}</p>
      </div>
      {!jobs ? (
        <SkeletonRegion className={styles.jobs}>
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className={styles.job}>
              <Skeleton width="60%" />
              <Skeleton width="40%" />
              <Skeleton width="30%" />
            </div>
          ))}
        </SkeletonRegion>
      ) : jobs.length ? (
        <div className={styles.jobs} data-stagger>
          {jobs.map((job) => (
            <JobRow key={job.id} job={job} />
          ))}
        </div>
      ) : (
        <p className={styles.empty}>{t('landing:vacancies.empty')}</p>
      )}
      {jobs?.length > 0 && (
        <div className={styles.jobsMore}>
          <ArrowPill to="/jobs">{t('landing:vacancies.all')}</ArrowPill>
        </div>
      )}
    </section>
  )
}

/**
 * Phase 7 (owner 2026-11-23): the newest agency jobs in the job rows' look, right after the latest jobs, with a link
 * to the Agency tab of /jobs. Left out while there are none.
 */
export function AgencyJobs({ jobs }) {
  const { t } = useTranslation()
  if (!jobs?.length) return null
  return (
    <section id="agency-jobs" className={`${styles.card} ${styles.section} ${styles.anchor}`} aria-labelledby="agency-jobs-title">
      <InlineSvg svg={contours} className={styles.contours} motion="pattern" />
      <div className={styles.sectionHead} data-reveal>
        <Title id="agency-jobs-title" lead={t('landing:agencyJobs.titleLead')} accent={t('landing:agencyJobs.titleAccent')} />
        <p className={styles.sectionText}>{t('landing:agencyJobs.text')}</p>
      </div>
      <div className={styles.jobs} data-stagger>
        {jobs.map((job) => (
          <JobRow key={job.id} job={job} />
        ))}
      </div>
      <div className={styles.jobsMore}>
        <ArrowPill to="/jobs?employmentType=agency">{t('landing:agencyJobs.all')}</ArrowPill>
      </div>
    </section>
  )
}

/** Phase 7 (owner 2026-11-23): the "For agencies" band, a navy text band (no photo) to /agencies and agency sign-up. */
export function AgencyBand() {
  const { t } = useTranslation()
  return (
    <section className={styles.agencyBand} aria-labelledby="agency-band-title" data-agency-band>
      <div className={styles.agencyBandCopy} data-reveal>
        <h2 id="agency-band-title" className={styles.ctaTitle}>
          {t('landing:agencyBand.title')}
        </h2>
        <p className={styles.agencyBandText}>{t('landing:agencyBand.text')}</p>
      </div>
      <div className={styles.agencyBandActions}>
        <ArrowPill to="/agencies" white>
          {t('landing:agencyBand.learnMore')}
        </ArrowPill>
        <Link to="/agencies/signup" className={styles.agencyBandLink}>
          {t('landing:agencyBand.signUp')}
        </Link>
      </div>
    </section>
  )
}

/** Figma 396:14642. */
export function CareerBanner() {
  const { t } = useTranslation()
  return (
    <section className={`${styles.card} ${styles.career}`} aria-labelledby="career-title">
      <img src={careerPhoto} alt={t('landing:career.imageAlt')} className={styles.careerPhoto} data-zoom />
      <div className={styles.careerPanel}>
        <img src={careerGlass} alt="" className={styles.careerGlass} aria-hidden="true" data-float />
        <div data-reveal>
          <h2 id="career-title" className={styles.careerTitle}>
            {t('landing:career.title')}
          </h2>
          <p className={styles.careerText}>{t('landing:career.text')}</p>
        </div>
      </div>
    </section>
  )
}

/** Figma 396:14767: the candidate help FAQs, all closed until one is opened (owner 2026-11-16). */
export function Faq({ faqs }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(-1)
  if (!faqs.length) return null
  return (
    <section id="faq" className={`${styles.card} ${styles.section} ${styles.anchor}`} aria-labelledby="faq-title">
      <img src={faqGlowViolet} alt="" className={styles.glow} style={{ left: -59, bottom: -458, width: 1062 }} aria-hidden="true" data-glow />
      <img src={faqGlowRed} alt="" className={styles.glow} style={{ left: 106, bottom: -458, width: 1062 }} aria-hidden="true" data-glow />
      <div className={styles.sectionHead} data-reveal>
        <Title lead={t('landing:faq.titleLead')} accent={t('landing:faq.titleAccent')} />
        <p className={styles.sectionText}>{t('landing:faq.text')}</p>
      </div>
      <div className={styles.faqList} data-stagger>
        {faqs.map((faq, index) => {
          const expanded = open === index
          return (
            <div key={faq.id} className={expanded ? `${styles.faqItem} ${styles.faqOpen}` : styles.faqItem}>
              <button type="button" className={styles.faqButton} aria-expanded={expanded} aria-controls={`faq-${faq.id}`} onClick={() => setOpen(expanded ? -1 : index)}>
                <span className={styles.faqNumber}>{String(index + 1).padStart(2, '0')}</span>
                <span className={styles.faqQuestion}>{faq.question}</span>
                <img src={expanded ? iconClose : iconAdd} alt="" className={styles.faqIcon} />
              </button>
              {expanded && (
                <p id={`faq-${faq.id}`} className={styles.faqAnswer}>
                  {faq.answer}
                </p>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}

/** Figma 396:14853. */
export function CallToAction() {
  const { t } = useTranslation()
  return (
    <section className={styles.cta} aria-labelledby="cta-title">
      <div className={styles.ctaBody}>
        <img src={ctaGlass} alt="" className={styles.ctaGlass} aria-hidden="true" data-float />
        <div className={styles.ctaCopy} data-reveal>
          <h2 id="cta-title" className={styles.ctaTitle}>
            {t('landing:cta.title')}
          </h2>
          <p className={styles.ctaText}>{t('landing:cta.text')}</p>
          <ArrowPill to="/sign-up" white>
            {t('landing:cta.join')}
          </ArrowPill>
        </div>
      </div>
      {/* Figma 457:23291: mirrored, 508 × 959 cover-fit, shifted up 229px in the 360px band. */}
      <div className={styles.ctaMedia}>
        <img src={ctaPhoto} alt={t('landing:cta.imageAlt')} className={styles.ctaPhoto} data-zoom />
      </div>
    </section>
  )
}

const FOOTER_GROUPS = [
  { title: 'explore', links: [['/#about', 'about'], ['/#jobs', 'jobs'], ['/agencies', 'agencies'], ['/blog', 'blog'], ['/#pricing', 'pricing'], ['/#faq', 'faq']] },
  { title: 'account', links: [['/sign-in', 'signIn'], ['/sign-up', 'signUp'], ['/recruiter/sign-in', 'hiringSignIn']] },
  { title: 'legal', links: [['/legal/privacy', 'privacy'], ['/legal/terms', 'terms'], ['/legal/imprint', 'imprint']] },
]
const toTop = () => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })

/** Figma 396:14866: the newsletter double opt-in (2026-11-13); the answer never says whether the address was listed. */
// The panel's Resend link (2026-12-07): a minute apart, twice at most (the server sends an address 3 emails a day).
const RESEND_SECONDS = 60
const MAX_RESENDS = 2
// The envelope the field folds into, in px (the SVG's viewBox is the same size).
const LETTER = { width: 64, height: 44 }

const FLAP = 'M1 7 Q1 1 7 1 H57 Q63 1 63 7 L32 26 Z'

/**
 * The envelope (owner 2026-12-07): back, the letter, the front pocket and the flap. The open flap stands behind the
 * letter; while closing it folds down to its edge there and comes on top as the front flap.
 */
function Envelope() {
  return (
    <svg viewBox="0 0 64 44" width={LETTER.width} height={LETTER.height} overflow="visible" aria-hidden="true">
      <rect x="1" y="1" width="62" height="42" rx="6" className={styles.letterBack} />
      <path d={FLAP} className={styles.letterFlap} data-letter-flap-open />
      <g data-letter-paper>
        <rect x="10" y="5" width="44" height="30" rx="2.5" className={styles.letterPaper} />
        <path d="M17 13h30M17 19h22" className={styles.letterLines} />
      </g>
      <path d="M1 9 L32 28 L63 9 V37 Q63 43 57 43 H7 Q1 43 1 37 Z" className={styles.letterPocket} />
      <path d={FLAP} className={styles.letterFlap} data-letter-flap />
    </svg>
  )
}

/**
 * Figma 396:14866: the newsletter double opt-in (2026-11-13); the answer never says whether the address was listed.
 * On success (owner 2026-12-07, "letter flies out") the field folds into an envelope, the letter slides in, the flap
 * shuts and it flies off with a short trail; then the inbox panel rises and its check draws itself. Phones, weak
 * devices and reduced motion only fade the panel in (motionLevel).
 */
function Newsletter() {
  const { t, i18n } = useTranslation()
  const errorText = useErrorText()
  const [subscribe] = useSubscribeNewsletterMutation()
  const [resendMail, resendState] = useSubscribeNewsletterMutation()
  const form = useFormState({ email: '' })
  const cooldown = useCooldown()
  // form → sending (the letter is flying) → done
  const [phase, setPhase] = useState('form')
  const [resends, setResends] = useState(0)
  const stage = useRef(null)
  const entrance = useRef(null)
  const timeline = useRef(null)
  const email = form.values.email.trim()

  useEffect(() => () => timeline.current?.kill(), [])

  // The panel's entrance: after the flight it rises and the check draws; otherwise it only fades.
  useLayoutEffect(() => {
    const panel = stage.current?.querySelector('[data-newsletter-done]')
    if (phase !== 'done' || !panel || !entrance.current) return undefined
    const flew = entrance.current === 'fly'
    entrance.current = null
    const check = panel.querySelector('svg path:last-of-type')
    const tween = gsap.timeline({ defaults: { ease: 'power3.out' } })
    tween.fromTo(panel, { opacity: 0, y: flew ? 14 : 0 }, { opacity: 1, y: 0, duration: flew ? 0.45 : 0.3, clearProps: 'opacity,transform' })
    if (flew && check) tween.fromTo(check, { strokeDasharray: 10, strokeDashoffset: 10 }, { strokeDashoffset: 0, duration: 0.35, ease: 'power2.out', clearProps: 'all' }, 0.2)
    return () => tween.kill()
  }, [phase])

  /** Plays the flight and answers true, or false where only the fade runs. */
  function fly() {
    const root = stage.current
    if (!root || motionLevel() === 'lite' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    const field = root.querySelector('[data-letter-field]')
    const letter = root.querySelector('[data-letter]')
    const dots = root.querySelectorAll('[data-letter-dot]')
    const left = (field.offsetWidth - LETTER.width) / 2
    const top = (field.offsetHeight - LETTER.height) / 2
    const path = { x: Math.min(260, window.innerWidth - field.getBoundingClientRect().right + 40), y: -150 }

    gsap.set(letter, { left, top, display: 'block', opacity: 0, x: 0, y: 0, rotate: 0, scale: 1 })
    gsap.set(dots, { left: left + LETTER.width / 2 - 3, top: top + LETTER.height / 2 - 3, display: 'block', opacity: 0, x: 0, y: 0 })
    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      onComplete: () => {
        gsap.set([letter, ...dots], { clearProps: 'all' })
        entrance.current = 'fly'
        setPhase('done')
      },
    })
    tl.to(field.children, { opacity: 0, duration: 0.18 })
      .to(field, { width: LETTER.width + 8, x: left - 4, borderRadius: 14, duration: 0.4 }, 0.06)
      .to(letter, { opacity: 1, duration: 0.16 }, 0.34)
      .to(field, { opacity: 0, duration: 0.16 }, 0.34)
      .fromTo(letter.querySelector('[data-letter-paper]'), { y: -24 }, { y: 0, duration: 0.3, ease: 'power2.out' }, 0.4)
      .fromTo(letter.querySelector('[data-letter-flap-open]'), { scaleY: -1, svgOrigin: '32 1' }, { scaleY: 0, svgOrigin: '32 1', duration: 0.13, ease: 'power2.in' }, 0.66)
      .fromTo(letter.querySelector('[data-letter-flap]'), { scaleY: 0, svgOrigin: '32 1' }, { scaleY: 1, svgOrigin: '32 1', duration: 0.13, ease: 'power2.out' }, 0.79)
      .to(letter, { scale: 0.9, duration: 0.12, ease: 'power1.out' }, 0.92)
      .addLabel('fly', 1.04)
      .to(letter, { x: path.x, duration: 0.62, ease: 'power1.in' }, 'fly')
      .to(letter, { y: path.y, rotate: -16, scale: 0.45, duration: 0.62, ease: 'back.in(1.4)' }, 'fly')
      .to(letter, { opacity: 0, duration: 0.18 }, 'fly+=0.46')
    dots.forEach((dot, index) => {
      const at = `fly+=${0.08 * (index + 1)}`
      tl.to(dot, { x: path.x * 0.85, duration: 0.56, ease: 'power1.in' }, at)
        .to(dot, { y: path.y * 0.85, duration: 0.56, ease: 'back.in(1.4)' }, at)
        .to(dot, { keyframes: [{ opacity: 0.55, duration: 0.12 }, { opacity: 0, duration: 0.44 }] }, at)
    })
    timeline.current = tl
    setPhase('sending')
    return true
  }

  async function submit(event) {
    event.preventDefault()
    if (phase !== 'form') return
    const done = await form.run({ email: check.email(form.values.email) }, () => subscribe({ email, language: i18n.language }).unwrap())
    if (!done) return
    setResends(0)
    resendState.reset()
    cooldown.start(RESEND_SECONDS)
    if (!fly()) {
      entrance.current = 'fade'
      setPhase('done')
    }
  }

  async function resend() {
    try {
      await resendMail({ email, language: i18n.language, resend: true }).unwrap()
      setResends((count) => count + 1)
      cooldown.start(RESEND_SECONDS)
    } catch {
      // Shown from resendState.error below.
    }
  }

  function changeEmail() {
    form.set('email', '')
    resendState.reset()
    setPhase('form')
  }

  const error = form.errors.email ? errorText.field('email', form.errors.email) : form.failure && errorText.code(form.failure)
  return (
    <div className={styles.newsletter} data-reveal>
      <h2 className={styles.sectionTitle}>
        {t('landing:newsletter.titleLead')}
        <br />
        {t('landing:newsletter.titleRest')} <span className={styles.accent}>{t('landing:newsletter.titleAccent')}</span>
      </h2>
      <div ref={stage} className={styles.newsletterStage}>
        {phase === 'done' ? (
          <div className={styles.newsletterDone} role="status" data-newsletter-done>
            <MailCheck className={styles.newsletterDoneIcon} size={20} strokeWidth={1.75} aria-hidden="true" />
            <div className={styles.newsletterDoneText}>
              <p className={styles.newsletterDoneTitle}>{t('landing:newsletter.sentTitle')}</p>
              <p className={styles.newsletterDoneBody}>{t('landing:newsletter.sentBody', { email })}</p>
              {resendState.isSuccess && !resendState.isLoading && <p className={styles.newsletterDoneHint}>{t('landing:newsletter.resent')}</p>}
              {resendState.error && (
                <p className={styles.newsletterDoneError} role="alert">
                  {errorText.code(resendState.error)}
                </p>
              )}
              <div className={styles.newsletterDoneActions}>
                {resends >= MAX_RESENDS ? (
                  <span className={styles.newsletterDoneHint}>{t('landing:newsletter.spamHint')}</span>
                ) : (
                  <button type="button" className={styles.newsletterDoneLink} onClick={resend} disabled={cooldown.remaining > 0 || resendState.isLoading}>
                    {cooldown.remaining > 0 ? t('landing:newsletter.resendIn', { seconds: cooldown.remaining }) : t('landing:newsletter.resend')}
                  </button>
                )}
                <button type="button" className={styles.newsletterDoneLink} onClick={changeEmail}>
                  {t('landing:newsletter.changeEmail')}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form className={styles.newsletterForm} onSubmit={submit} noValidate>
            <div className={styles.newsletterField} data-letter-field>
              <input
                type="email"
                autoComplete="email"
                value={form.values.email}
                onChange={(event) => form.set('email', event.target.value)}
                placeholder={t('landing:newsletter.email')}
                aria-label={t('landing:newsletter.email')}
                aria-invalid={Boolean(error) || undefined}
                aria-describedby={error ? 'newsletter-error' : 'newsletter-note'}
                readOnly={phase === 'sending'}
              />
              <button type="submit" className={styles.pill} disabled={form.submitting || phase === 'sending'}>
                {t('landing:newsletter.subscribe')}
                <span className={styles.arrow} aria-hidden="true">
                  ↗
                </span>
              </button>
            </div>
            {error ? (
              <p id="newsletter-error" className={styles.newsletterError} role="alert">
                {error}
              </p>
            ) : (
              <p id="newsletter-note" className={styles.newsletterNote} style={phase === 'sending' ? { visibility: 'hidden' } : undefined}>
                {t('landing:newsletter.note')}
              </p>
            )}
          </form>
        )}
        <span className={styles.letter} data-letter aria-hidden="true">
          <Envelope />
        </span>
        {[0, 1, 2].map((index) => (
          <span key={index} className={styles.letterDot} data-letter-dot aria-hidden="true" />
        ))}
      </div>
    </div>
  )
}

/**
 * Figma 396:14865, filled out (owner 2026-11-11: no bare lists or empty space): the newsletter, then a brand column
 * with the live open-job count, the contact details and a sign-up pill, three labelled link groups, copyright, social
 * logos and back-to-top. Contact details come from the server config, social links from the Homepage CMS; each stays out while empty.
 */
export function Footer({ total, contact }) {
  const { t } = useTranslation()
  const [year] = useState(() => new Date().getFullYear())
  return (
    <footer id="contact" className={`${styles.card} ${styles.footer} ${styles.anchor}`}>
      <Newsletter />
      <div className={styles.footerTop} data-reveal>
        <div className={styles.footerBrand}>
          <BrandLogo height={35} />
          <p className={styles.footerBlurb}>{t('landing:footer.blurb')}</p>
          {total != null && (
            <p className={styles.footerLive}>
              <span className={styles.liveDot} aria-hidden="true" />
              {t('landing:footer.openJobs', { count: total })}
            </p>
          )}
          {(contact?.email || contact?.phone) && (
            <dl className={styles.footerContact}>
              {contact.email && (
                <div>
                  <dt>{t('landing:footer.email')}</dt>
                  <dd>
                    <a href={`mailto:${contact.email}`}>{contact.email}</a>
                  </dd>
                </div>
              )}
              {contact.phone && (
                <div>
                  <dt>{t('landing:footer.phone')}</dt>
                  <dd>
                    <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}>{contact.phone}</a>
                  </dd>
                </div>
              )}
            </dl>
          )}
          <ArrowPill to="/sign-up">{t('landing:footer.signUp')}</ArrowPill>
        </div>
        <nav className={styles.footerLinks} aria-label={t('landing:nav.label')}>
          {FOOTER_GROUPS.map((group) => (
            <div key={group.title}>
              <h3 className={styles.footerHeading}>{t(`landing:footer.${group.title}`)}</h3>
              <ul className={styles.footerColumn}>
                {group.links.map(([to, key]) => (
                  <li key={key}>
                    <Link to={to}>{t(`landing:footer.${key}`)}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className={styles.footerBottom}>
        <div className={styles.footerLegal}>
          <span>{t('landing:footer.copyright', { year, brand: BRAND.name })}</span>
          <span className={styles.footerSep} aria-hidden="true">·</span>
          <DeveloperCredit linkClassName={styles.creditLink} />
        </div>
        <SocialLinks links={contact?.social} />
        <button type="button" className={styles.backToTop} onClick={toTop}>
          {t('landing:footer.backToTop')} ↑
        </button>
      </div>
    </footer>
  )
}
