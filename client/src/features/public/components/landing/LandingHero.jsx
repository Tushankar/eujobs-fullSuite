import { useRef } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { BRAND } from '@/app/brand.js'
import avatar1 from '@/assets/landing/avatar-1.webp'
import avatar2 from '@/assets/landing/avatar-2.webp'
import avatar3 from '@/assets/landing/avatar-3.webp'
import cardBottom from '@/assets/landing/hero-card-bottom.svg'
import cardMan from '@/assets/landing/hero-card-man.svg'
import cardTop from '@/assets/landing/hero-card-top.svg'
import cardWoman from '@/assets/landing/hero-card-woman.svg'
import maskWoman from '@/assets/landing/hero-mask-woman.svg'
import orbit1 from '@/assets/landing/hero-orbit-1.svg?raw'
import orbit2 from '@/assets/landing/hero-orbit-2.svg?raw'
import orbit3 from '@/assets/landing/hero-orbit-3.svg'
import sparkles from '@/assets/landing/hero-sparkles.svg'
import hexagons from '@/assets/landing/pattern-hexagons.svg?raw'
import BrandLogo from '@/components/layout/BrandLogo.jsx'
import ThemeToggle from '@/components/layout/ThemeToggle.jsx'
import { useMediaQuery } from '@/hooks/useMediaQuery.js'
import { cx } from '@/utils/cx.js'
import EuBanner from '../EuBanner.jsx'
import LoginMenu from '../LoginMenu.jsx'
import PublicLanguagePicker from '../PublicLanguagePicker.jsx'
import InlineSvg from './InlineSvg.jsx'
import JobSearchForm from './JobSearchForm.jsx'
import styles from './Landing.module.css'
import { NavMore, usePriorityNav } from './PriorityNav.jsx'
import SocialLinks from './SocialLinks.jsx'
import { NAV, navItemOf } from './siteNav.js'
import { useSite } from '@/app/site.js'

/** Pill with the round ↗ badge used across the Figma page. */
export function ArrowPill({ to, children, white = false }) {
  return (
    <Link to={to} className={cx(styles.pill, white && styles.pillWhite)}>
      {children}
      <span className={styles.arrow} aria-hidden="true">
        ↗
      </span>
    </Link>
  )
}

/** The overlapping people of the design with the round "+" (hero and job cards). */
export function AvatarStack({ to, label }) {
  return (
    <Link to={to} className={styles.avatars} aria-label={label}>
      {[avatar1, avatar2, avatar3, avatar1].map((src, index) => (
        <span key={index} className={styles.avatar}>
          <img src={src} alt="" className={src === avatar1 ? styles.avatarLarge : styles.avatarSmall} />
        </span>
      ))}
      <span className={styles.avatar}>
        <span className={styles.avatarMore} aria-hidden="true">
          +
        </span>
      </span>
    </Link>
  )
}

/** The pill nav and Login menu of every public page; the current page's item is filled. */
export function SiteHeader({ className = '' }) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const current = pathname === '/' ? '/' : navItemOf(pathname)
  // 2026-11-30: what does not fit beside the logo and buttons goes under "More".
  const navWrap = useRef(null)
  const navList = useRef(null)
  const shown = usePriorityNav(navList, NAV.map(([, key]) => t(`landing:nav.${key}`)), () => navWrap.current?.clientWidth ?? 0)
  return (
    <>
      <header className={`${styles.header} ${className}`} data-hero-header>
        <Link to="/" className={styles.brandLink} aria-label={t('landing:nav.home_aria', { brand: BRAND.name })}>
          <BrandLogo height={42} motion="intro" />
        </Link>
        <nav ref={navWrap} className={styles.navWrap} aria-label={t('landing:nav.label')}>
          <div ref={navList} className={styles.nav}>
            {NAV.slice(0, shown).map(([to, key]) => (
              <Link
                key={key}
                to={to}
                data-nav-item
                className={to === current ? `${styles.navItem} ${styles.navItemActive}` : styles.navItem}
                aria-current={to === current ? 'page' : undefined}
              >
                {t(`landing:nav.${key}`)}
              </Link>
            ))}
            <NavMore items={NAV.slice(shown)} current={current} hidden={shown === NAV.length} className={styles.navItem} activeClassName={styles.navItemActive} />
          </div>
        </nav>
        <span className={styles.headerActions}>
          <PublicLanguagePicker />
          <ThemeToggle className={styles.themeToggle} />
          <LoginMenu />
        </span>
      </header>
      {/* 2026-11-30: the EU flag band under the nav, linking to EU Careers. */}
      <EuBanner />
    </>
  )
}

// The page's LCP photos live in public/ with fixed names so index.html can preload them before any JS runs.
// Perf 2026-12-07: the photo cards show from this width (Landing.module.css hides them below it); narrower screens
// don't render or download them. index.html preloads the photos with the same query.
const ART_QUERY = '(min-width: 1200px)'
const photoMan = '/landing/hero-man.webp'
const photoWoman = '/landing/hero-woman.webp'
/** Fades the man photo's bottom (it ends mid-leg) into the card, inside the card's slanted bottom edge. */
const manFade = 'linear-gradient(to bottom, #000 68%, transparent 86%)'

/** A box placed at Figma coordinates inside the 468 × 445 art frame. */
const at = (left, top, width, height) => ({ left, top, width, height })

/** The two photo cards, quotes and orbit line on the right of the hero (Figma 396:711). */
function HeroArt() {
  const { t } = useTranslation()
  return (
    <div className={styles.art} aria-hidden="true" data-hero-art data-parallax="-70">
      <img src={cardWoman} alt="" style={{ ...at(0, 8, 261, 290.4) }} />
      {/* Figma 457:9050: the cut-out photo mirrored (laptop on the left), clipped by the card shape. */}
      <div className={styles.maskedPhoto} style={{ ...at(7, 8, 277, 277), maskImage: `url("${maskWoman}")`, WebkitMaskImage: `url("${maskWoman}")`, maskPosition: '-7px 0', WebkitMaskPosition: '-7px 0', maskSize: '261px 290.445px', WebkitMaskSize: '261px 290.445px' }}>
        <img src={photoWoman} alt="" fetchPriority="high" style={{ left: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
      </div>
      <div className={styles.flipY} style={at(277, 151.5, 191, 288.5)}>
        <img src={cardMan} alt="" style={{ width: '100%', height: '97.02%' }} />
      </div>
      <img src={sparkles} alt="" style={{ ...at(292, 187, 48, 45.5), opacity: 0.5 }} data-twinkle data-sparkle />
      {/* Figma 457:23289 clipped this photo by the card shape; the owner (2026-11-24) wants his body never cut, so it is not
          masked by the card. The photo itself stops at his shins, so its bottom fades out into the card instead. */}
      <img src={photoMan} alt="" fetchPriority="high" style={{ ...at(269, 155, 214, 323), maskImage: manFade, WebkitMaskImage: manFade }} />
      <div className={styles.flipY} style={at(277, 8, 190, 164)}>
        <img src={cardTop} alt="" style={{ position: 'absolute', top: 0, left: 0, width: '99.61%', height: '94.89%' }} />
      </div>
      {/* 2026-11-30: title and text flow in one block (a longer language's 3-line title pushed into the text), each clamped to
          the lines its card shape holds. */}
      <div className={styles.artCopy} style={{ left: 297, top: 28, width: 160 }}>
        <p className={styles.artQuote} style={{ width: 150, WebkitLineClamp: 3 }}>
          {t('landing:hero.talentTitle')}
        </p>
        <p className={styles.artText} style={{ WebkitLineClamp: 4 }}>
          {t('landing:hero.talentText')}
        </p>
      </div>
      <img src={cardBottom} alt="" style={at(0, 266.9, 261, 175)} />
      <div className={styles.artCopy} style={{ left: 20, top: 334, width: 227 }}>
        <p className={`${styles.artQuote} ${styles.artQuoteLarge}`} style={{ WebkitLineClamp: 2 }}>
          {t('landing:hero.remoteTitle')}
        </p>
        <p className={styles.artText} style={{ WebkitLineClamp: 3 }}>
          {t('landing:hero.remoteText')}
        </p>
      </div>
      <InlineSvg svg={orbit1} className={styles.inlineArt} style={at(-0.4, 186, 35.6, 32.7)} motion="orbit" />
      <InlineSvg svg={orbit2} className={styles.inlineArt} style={at(22.8, 138.6, 238.6, 85)} motion="orbit" />
      <img src={orbit3} alt="" style={at(3, 208.85, 19.8, 23.9)} data-sparkle />
    </div>
  )
}

/** Header, search and photo cards (Figma 396:549). The search opens the public job list (/jobs, owner 2026-11-16). */
export default function LandingHero({ siteCopy, social }) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const showArt = useMediaQuery(ART_QUERY)
  // 2026-11-24: a sector site has its own first line and intro (admin › Website › Sites).
  const { site } = useSite()
  const siteText = (field) => siteCopy?.[field] || (site && (site[field][i18n.language] ?? site[field].en))

  function search({ q, location }) {
    const query = new URLSearchParams(Object.entries({ q, location }).filter(([, value]) => value)).toString()
    navigate(query ? `/jobs?${query}` : '/jobs')
  }

  return (
    <section className={styles.hero} id="home">
      <InlineSvg svg={hexagons} className={styles.heroPattern} motion="pattern" data-parallax="90" />
      <SiteHeader />

      <div className={styles.heroBody}>
        <div className={styles.heroText}>
          <h1 className={styles.heroTitle}>
            <span className={styles.heroLine}>
              <span data-hero-line data-hero-title data-site-title={site?.host}>
                {siteText('title') || t('landing:hero.titleLead')}
              </span>
            </span>
            <span className={styles.heroLine}>
              <span data-hero-line>
                <Trans i18nKey="landing:hero.titleWith" values={{ brand: BRAND.name }} components={{ brand: <em className={styles.heroBrand} /> }} />
              </span>
            </span>
          </h1>

          <JobSearchForm onSearch={search} data-hero-fade />

          <p className={styles.heroCopy} data-hero-fade>
            {siteText('text') || t('landing:hero.text')}
          </p>

          <div className={styles.heroActions} data-hero-fade>
            <ArrowPill to="/sign-up">{t('landing:hero.start')}</ArrowPill>
            <AvatarStack to="/sign-up" label={t('landing:hero.join')} />
            {/* 2026-12-02: the brand logos on the same row (owner: the hero must not grow), links set in Admin › Website › Homepage. */}
            <SocialLinks links={social} className={styles.heroSocials} />
          </div>
        </div>
        {showArt && <HeroArt />}
      </div>
    </section>
  )
}
