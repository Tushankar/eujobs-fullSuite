import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Bookmark, BriefcaseBusiness, Eye, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { MoonIcon, SunIcon, SunriseIcon } from '@/components/layout/ShellIcons.jsx'
import { useGetMeQuery } from '@/app/api.js'
import { Button, Icon, SkeletonRegion } from '@/components/ui'
import EmptyState from '@/components/common/EmptyState.jsx'
import ShowMore from '@/components/common/ShowMore.jsx'
import SegmentedTabs from '@/components/common/SegmentedTabs.jsx'
import StatCard from '@/components/common/StatCard.jsx'
import aiGlyph from '@/assets/icons/ai-glyph-blue.svg'
import aiNavGlyph from '@/assets/icons/ai-nav.svg'
import { useFormat } from '@/lib/preferences.js'
import { useGetCandidateOverviewQuery, useGetRecommendedJobsQuery, useGetSavedJobsInfiniteQuery, useSaveToggle, useSearchJobsQuery } from '@/features/candidate/jobs/api.js'
import JobCard, { JobCardSkeleton } from '@/features/candidate/jobs/components/JobCard.jsx'
import { useCounters } from '@/app/counters.js'
import ApplicationActivityCard from '../components/ApplicationActivityCard.jsx'
import ForYouEmpty from '../components/ForYouEmpty.jsx'
import InsightCard from '../components/InsightCard.jsx'
import ProfileStrengthCard from '../components/ProfileStrengthCard.jsx'
import VerificationCard from '../components/VerificationCard.jsx'
import styles from './OverviewPage.module.css'

const TABS = ['for-you', 'recent', 'saved']
const SHOWN = 3
// 2026-12-03: the Saved tab is the whole saved list (the avatar menu's Saved jobs), nine at a time with "Show more".
const SAVED_PAGE = 9
const EMPTY_ICONS = { recent: Search, saved: Bookmark }

const partOfDay = (hour) => (hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening')
// Owner 2026-12-04: the greeting's icon follows the time of day too (it was always a sun).
const DAY_ICONS = { morning: SunriseIcon, afternoon: SunIcon, evening: MoonIcon }

/** Profile views over the last 30 days against the 30 before (M-184), as "↑ 12%"; nothing when there is no base. */
function viewsDelta(views, format) {
  if (!views?.previous30) return undefined
  const change = (views.last30 - views.previous30) / views.previous30
  return `${change >= 0 ? '↑' : '↓'} ${format.number(Math.abs(change), { style: 'percent', maximumFractionDigits: 0 })}`
}

/**
 * Candidate Overview: KPIs (Recommended jobs by score for Plus, else U8; saved jobs and profile views from the server),
 * active applications from the counters (M-094), the For you / Recently added / Saved lists and the profile rail with
 * the AI insights teaser for Plus.
 */
export default function OverviewPage() {
  const { t } = useTranslation()
  const format = useFormat()
  // The tab lives in the URL (?tab=saved) so the avatar menu can open Saved jobs; #jobs scrolls to the list.
  const [params, setParams] = useSearchParams()
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'for-you'
  const setTab = (next) => setParams(next === 'for-you' ? {} : { tab: next }, { replace: true })
  const { key: locationKey, hash } = useLocation()
  const jobsRef = useRef(null)
  useEffect(() => {
    if (hash === '#jobs') jobsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [locationKey, hash])
  const [now] = useState(() => new Date())
  const dayPart = partOfDay(now.getHours())
  const { data: me } = useGetMeQuery()
  const { data: overview, isLoading: overviewLoading } = useGetCandidateOverviewQuery()
  // 2026-12-03: For you and Recently added ask the server for the three they show.
  const { data: recommended, isLoading: recommendedLoading } = useGetRecommendedJobsQuery({ pageSize: SHOWN }, { skip: tab !== 'for-you' })
  const { data: recent, isLoading: recentLoading } = useSearchJobsQuery({ sort: 'newest', pageSize: SHOWN }, { skip: tab !== 'recent' })
  const savedFeed = useGetSavedJobsInfiniteQuery({ pageSize: SAVED_PAGE }, { skip: tab !== 'saved' })
  const savedLoading = savedFeed.isLoading
  const saved = savedFeed.data && { items: savedFeed.data.pages.flatMap((page) => page.items), total: savedFeed.data.pages[0].total }
  const toggleSave = useSaveToggle()
  const counters = useCounters()
  const lists = { 'for-you': recommended, recent, saved }
  const jobs = tab === 'saved' ? saved?.items : lists[tab]?.items.slice(0, SHOWN)
  const jobsLoading = { 'for-you': recommendedLoading, recent: recentLoading, saved: savedLoading }[tab]
  const firstName = me?.fullName.split(/\s+/)[0] ?? ''

  return (
    <div>
      <div className={styles.dateRow}>
        <p className={styles.date}>
          {format.date(now, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </div>

      <section className={styles.hero}>
        <div>
          <p className={styles.greeting}>
            {t(`findJobs:overview.${dayPart}`, { name: firstName })} <Icon as={DAY_ICONS[dayPart]} size={15} data-day-icon={dayPart} />
          </p>
          <h1 className={styles.title}>
            {t('findJobs:overview.title')}
            <br />
            <span className={styles.titleMuted}>{t('findJobs:overview.titleMuted')}</span>
          </h1>
          <p className={styles.lead}>{t('findJobs:overview.lead')}</p>
        </div>
        {/* 2026-12-07 (owner: "this button also" was too big): the small size, like the Job alerts header button. */}
        <Button as={Link} to="/candidate/jobs" size="sm" leftIcon={<Icon as={Search} size={14} />} rightIcon={<Icon as={ArrowUpRight} size={13} />}>
          {t('findJobs:overview.explore')}
        </Button>
      </section>

      <div className={styles.stats}>
        <Link to="/candidate/jobs" className={styles.statLink} data-stat="recommended">
          <StatCard
            label={t('findJobs:overview.stats.recommended')}
            value={overview?.recommended.count ?? 0}
            delta={overview?.recommended.newThisWeek ? t('findJobs:overview.stats.recommendedDelta', { count: overview.recommended.newThisWeek }) : undefined}
            caption={t(overview?.recommended.byScore ? 'findJobs:overview.stats.recommendedCaptionScore' : 'findJobs:overview.stats.recommendedCaption')}
            iconSrc={aiNavGlyph}
            loading={overviewLoading}
          />
        </Link>
        <Link to="/candidate/applications" className={styles.statLink}>
          <StatCard label={t('findJobs:overview.stats.applications')} value={counters?.activeApplications ?? 0} caption={t('findJobs:overview.stats.applicationsCaption')} icon={BriefcaseBusiness} loading={!counters} />
        </Link>
        <Link to="/candidate/jobs" className={styles.statLink} data-stat="saved">
          <StatCard label={t('findJobs:overview.stats.saved')} value={overview?.savedJobs ?? 0} caption={t('findJobs:overview.stats.savedCaption')} icon={Bookmark} loading={overviewLoading} />
        </Link>
        <Link to="/candidate/profile" className={styles.statLink} data-stat="views">
          <StatCard
            label={t('findJobs:overview.stats.views')}
            value={overview?.profileViews.last30 ?? 0}
            delta={viewsDelta(overview?.profileViews, format)}
            caption={t('findJobs:overview.stats.viewsCaption')}
            icon={Eye}
            loading={overviewLoading}
          />
        </Link>
      </div>

      <div className={styles.columns}>
        <section ref={jobsRef} id="jobs" className={`${styles.main} sticky-side`}>
          <div className={styles.sectionHead}>
            <div>
              <h2 className={styles.sectionTitle}>{t('findJobs:overview.opportunities')}</h2>
              <p className={styles.sectionText}>{t('findJobs:overview.opportunitiesText')}</p>
            </div>
            <Link to="/candidate/jobs" className={styles.viewAll}>
              {t('findJobs:overview.viewAll')}
              <Icon as={ArrowRight} size={12} />
            </Link>
          </div>

          <div className={styles.tabsRow}>
            <SegmentedTabs
              label={t('findJobs:overview.tabsLabel')}
              tabs={TABS.map((id) => ({ id, label: t(`findJobs:overview.tabs.${id}`), ...(id === 'for-you' && { iconSrc: aiGlyph }) }))}
              value={tab}
              onChange={setTab}
            />
            <Link to="/candidate/profile" className={styles.preferences}>
              <Icon as={SlidersHorizontal} size={12} />
              {t('findJobs:overview.preferences')}
            </Link>
          </div>

          <div className={styles.list} role="tabpanel">
            {jobsLoading ? (
              <SkeletonRegion className={styles.skeletonList}>
                {Array.from({ length: SHOWN }, (_, index) => (
                  <JobCardSkeleton key={index} />
                ))}
              </SkeletonRegion>
            ) : jobs?.length === 0 && tab === 'for-you' ? (
              <ForYouEmpty onToggleSave={toggleSave} />
            ) : jobs?.length === 0 ? (
              <EmptyState
                icon={EMPTY_ICONS[tab]}
                title={t(`findJobs:overview.empty.${tab}`)}
                description={t(`findJobs:overview.empty.${tab}Text`)}
                action={
                  <Button as={Link} to="/candidate/jobs" variant="secondary">
                    {t('findJobs:overview.browse')}
                  </Button>
                }
              />
            ) : (
              jobs?.map((job) => <JobCard key={job.id} job={job} onToggleSave={toggleSave} />)
            )}
          </div>
          {tab === 'saved' && saved && <ShowMore shown={saved.items.length} total={saved.total} loading={savedFeed.isFetchingNextPage} onMore={() => savedFeed.fetchNextPage()} />}
          <p className={styles.caption}>
            <Icon as={ShieldCheck} size={13} />
            {t('findJobs:overview.caption')}
          </p>
        </section>

        <aside className={`${styles.rail} sticky-side`} aria-label={t('findJobs:overview.rail')}>
          <InsightCard />
          <ProfileStrengthCard />
          <VerificationCard />
          <ApplicationActivityCard />
        </aside>
      </div>
    </div>
  )
}
