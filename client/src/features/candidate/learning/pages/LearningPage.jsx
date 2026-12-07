import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { GraduationCap, Search, SlidersHorizontal, X } from 'lucide-react'
import EmptyState from '@/components/common/EmptyState.jsx'
import ShowMore from '@/components/common/ShowMore.jsx'
import PageTitle from '@/components/common/PageTitle.jsx'
import { useGetConfigQuery } from '@/app/api.js'
import { Icon, Skeleton, SkeletonRegion, TextField } from '@/components/ui'
import { useFormat } from '@/lib/preferences.js'
import { useUrlFilters } from '@/lib/useUrlFilters.js'
import { cx } from '@/utils/cx.js'
import { useGetCoursesInfiniteQuery, useGetSuggestionsQuery, useMyCourses } from '@/features/learning/api.js'
import MyCourses from '@/features/learning/components/MyCourses.jsx'
import ContinueCard from '../components/ContinueCard.jsx'
import CourseCard, { CourseCardSkeleton } from '../components/CourseCard.jsx'
import CourseFiltersModal from '../components/CourseFiltersModal.jsx'
import styles from './LearningPage.module.css'

const FILTERS = ['level', 'stream', 'suggested']

/**
 * "Learning" (§3.9; owner 2026-12-07, canvas option A): the progress figures beside the title, a search bar with the
 * Filters dialog (level, topic, suggested only), "Continue learning" (a card per course not finished yet) and My
 * courses (the finished ones), "Suggested for you" (M-114,
 * OQ-3: courses tagged with the gap skills of saved, applied and For-you jobs; Free and Plus alike) and the catalogue,
 * with prices in the header country's currency (M-130). In progress = at least one lesson done and not completed
 * (M-110). A search or a filter shows the matching courses only. The server searches and filters (kept in the URL)
 * and sends the catalogue a page at a time ("Show more", 2026-12-03).
 */
export default function LearningPage() {
  const { t } = useTranslation('learning')
  const { data: config } = useGetConfigQuery()
  const urlFilters = useUrlFilters()
  const q = urlFilters.params.get('q') ?? ''
  const filters = Object.fromEntries(FILTERS.map((name) => [name, urlFilters.params.get(name) ?? '']))
  const catalogue = useGetCoursesInfiniteQuery(Object.fromEntries(Object.entries({ q, ...filters }).filter(([, value]) => value)))
  // Stats and topics cover the whole catalogue, so the previous search's answer still holds them while a new one loads.
  const first = catalogue.data?.pages[0]
  const coursesLoading = !catalogue.currentData && catalogue.isFetching
  const courses = catalogue.currentData?.pages.flatMap((page) => page.items) ?? []
  const total = catalogue.currentData?.pages[0].total ?? 0
  const { data: suggestions, isLoading: suggestionsLoading } = useGetSuggestionsQuery()
  const myCourses = useMyCourses()
  const enrollments = myCourses.items
  const enrollmentsLoading = myCourses.isLoading
  const format = useFormat()
  const [filtersOpen, setFiltersOpen] = useState(false)
  // The avatar menu links to #my-courses: scroll there once the enrolments have loaded.
  const { key: locationKey, hash } = useLocation()
  const myCoursesRef = useRef(null)
  useEffect(() => {
    if (hash === '#my-courses' && !enrollmentsLoading) myCoursesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [locationKey, hash, enrollmentsLoading])

  const chips = [
    filters.level && { name: 'level', label: t(`enums:courseLevel.${filters.level}`) },
    filters.stream && { name: 'stream', label: filters.stream },
    filters.suggested && { name: 'suggested', label: t('filters.suggestedChip') },
  ].filter(Boolean)
  const browsing = !q && chips.length === 0
  // Owner 2026-12-07: every course not finished yet gets a card (the started ones first); the finished ones list below.
  const running = enrollments.filter((item) => !item.completedAt).sort((a, b) => (b.lessonsDone > 0) - (a.lessonsDone > 0))
  const finished = enrollments.filter((item) => item.completedAt)
  const stats = [
    { id: 'inProgress', label: t('stats.inProgress'), value: first?.stats.inProgress, loading: !first },
    { id: 'badges', label: t('stats.badges'), value: first?.stats.completed, loading: !first },
    { id: 'skills', label: t('stats.skills'), value: suggestions?.gapSkills.length, loading: suggestionsLoading },
  ]

  return (
    <>
      <div className={styles.head}>
        <PageTitle className={styles.title} title={t('catalogue.title')} description={t('catalogue.description')} />
        <dl className={styles.stats}>
          {stats.map((stat) => (
            <div key={stat.id} className={styles.stat}>
              <dt>{stat.label}</dt>
              <dd data-stat={stat.id}>{stat.loading ? <Skeleton width={20} height={18} /> : format.number(stat.value ?? 0)}</dd>
            </div>
          ))}
        </dl>
      </div>

      <TextField
        variant="filter"
        className={styles.search}
        type="search"
        aria-label={t('catalogue.searchLabel')}
        placeholder={t('catalogue.searchPlaceholder')}
        value={urlFilters.search}
        onChange={(event) => urlFilters.setSearch(event.target.value)}
        rightSlot={
          <button type="button" className={cx(styles.filtersButton, chips.length > 0 && styles.filtersActive)} onClick={() => setFiltersOpen(true)} data-course-filters>
            <Icon as={SlidersHorizontal} size={15} />
            <span className={styles.filtersLabel}>{t('filters.button')}</span>
            {chips.length > 0 && <span className={styles.filtersCount}>{chips.length}</span>}
          </button>
        }
      />

      {browsing && (enrollmentsLoading || enrollments.length > 0) && (
        <div ref={myCoursesRef} id="my-courses" data-my-courses>
          {running.length > 0 && (
            <section className={styles.section} aria-labelledby="continue-heading">
              <h2 className={styles.sectionTitle} id="continue-heading">
                {t('continue.title')}
              </h2>
              <div className={styles.grid}>
                {running.map((item) => (
                  <ContinueCard key={item.courseId} item={item} />
                ))}
              </div>
            </section>
          )}
          {(enrollmentsLoading || finished.length > 0) && (
            <section className={styles.section} aria-labelledby="my-courses-heading">
              <h2 className={styles.sectionTitle} id="my-courses-heading">
                {t('myCourses.title')}
              </h2>
              <div className={styles.myCourses}>
                <MyCourses items={finished} loading={enrollmentsLoading} />
              </div>
            </section>
          )}
          <ShowMore {...myCourses.more} />
        </div>
      )}

      {browsing && (
        <section className={styles.section} aria-labelledby="suggested-heading" data-suggestions>
          <h2 className={styles.sectionTitle} id="suggested-heading">
            {t('suggestions.title')}
          </h2>
          <p className={styles.sectionLead}>
            {suggestionsLoading ? (
              <Skeleton width={260} height={8} />
            ) : suggestions?.gapSkills.length ? (
              t('suggestions.lead', { skills: format.list(suggestions.gapSkills) })
            ) : (
              t('suggestions.noGaps')
            )}
          </p>
          {suggestions?.planSkills.length > 0 && (
            <p className={styles.sectionLead} data-plan-lead>
              {t('suggestions.plan', { skills: format.list(suggestions.planSkills) })}
            </p>
          )}
          {suggestionsLoading ? (
            <SkeletonRegion className={styles.grid}>
              <CourseCardSkeleton />
              <CourseCardSkeleton />
              <CourseCardSkeleton />
            </SkeletonRegion>
          ) : suggestions?.items.length > 0 ? (
            <div className={styles.grid}>
              {suggestions.items.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          ) : (
            (suggestions?.gapSkills.length > 0 || suggestions?.planSkills.length > 0) && <p className={styles.sectionLead}>{t('suggestions.empty')}</p>
          )}
        </section>
      )}

      <section className={styles.section} aria-labelledby="all-courses-heading" data-catalogue>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle} id="all-courses-heading">
            {t(browsing ? 'catalogue.allTitle' : 'catalogue.results')}
          </h2>
          <p className={styles.count}>{coursesLoading ? <Skeleton width={64} /> : t('catalogue.count', { count: total })}</p>
        </div>
        {chips.length > 0 && (
          <div className={styles.chips} data-filter-chips>
            {chips.map((chip) => (
              <button key={chip.name} type="button" className={styles.chip} aria-label={t('catalogue.removeFilter', { name: chip.label })} onClick={() => urlFilters.setFilter(chip.name, '')}>
                {chip.label}
                <Icon as={X} size={13} />
              </button>
            ))}
            <button type="button" className={styles.clearAll} onClick={urlFilters.clearFilters}>
              {t('catalogue.clearAll')}
            </button>
          </div>
        )}
        {coursesLoading ? (
          <SkeletonRegion className={styles.grid}>
            <CourseCardSkeleton />
            <CourseCardSkeleton />
            <CourseCardSkeleton />
          </SkeletonRegion>
        ) : courses.length > 0 ? (
          <>
            <div className={styles.grid}>
              {courses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
            <ShowMore shown={courses.length} total={total} loading={catalogue.isFetchingNextPage} onMore={() => catalogue.fetchNextPage()} />
          </>
        ) : browsing ? (
          <EmptyState icon={GraduationCap} title={t('catalogue.emptyTitle')} description={t('catalogue.emptyText')} />
        ) : (
          <EmptyState icon={Search} title={t('library.emptyTitle')} description={t('catalogue.noMatchText')} />
        )}
      </section>

      <p className={styles.note}>{t('catalogue.note')}</p>

      <CourseFiltersModal
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        levels={config?.enums.courseLevel ?? []}
        topics={first?.streams ?? []}
        filters={filters}
        onChange={urlFilters.setFilter}
        onClear={() => FILTERS.forEach((name) => urlFilters.setFilter(name, ''))}
        resultCount={catalogue.data?.pages[0].total ?? 0}
      />
    </>
  )
}
