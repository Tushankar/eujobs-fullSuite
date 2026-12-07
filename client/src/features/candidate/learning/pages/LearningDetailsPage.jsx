import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, CirclePlay, GraduationCap, ShieldCheck } from 'lucide-react'
import { Button, Icon, Panel, Skeleton, SkeletonRegion } from '@/components/ui'
import EmptyState from '@/components/common/EmptyState.jsx'
import PillBadge from '@/components/common/PillBadge.jsx'
import { cx } from '@/utils/cx.js'
import { useFormat } from '@/lib/preferences.js'
import { useGetCourseQuery } from '@/features/learning/api.js'
import CourseAction from '@/features/learning/components/CourseAction.jsx'
import QuizCard from '@/features/learning/components/QuizCard.jsx'
import { useCourseText } from '@/features/learning/useCourseText.js'
import Translatable from '@/features/ai/components/Translatable.jsx'
import LessonRow from '../components/LessonRow.jsx'
import styles from './LearningDetailsPage.module.css'
import { useMarkSeen } from '@/features/notifications/api.js'

const BASE = '/candidate/learning'
const SECTIONS = [
  { id: 'course-overview', key: 'sectionOverview' },
  { id: 'course-curriculum', key: 'sectionCurriculum' },
  { id: 'course-finish', key: 'sectionFinish' },
]

/** The section in view, for the section bar: the last one whose top has passed the upper third of the window. */
function useActiveSection(ready) {
  const [active, setActive] = useState(SECTIONS[0].id)
  useEffect(() => {
    if (!ready) return undefined
    const elements = SECTIONS.map(({ id }) => document.getElementById(id)).filter(Boolean)
    const observer = new IntersectionObserver(
      () => {
        const line = window.innerHeight / 3
        const passed = elements.filter((element) => element.getBoundingClientRect().top <= line)
        setActive((passed.at(-1) ?? elements[0])?.id ?? SECTIONS[0].id)
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1], rootMargin: '0px 0px -40% 0px' },
    )
    elements.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [ready])
  return active
}

/**
 * Course details, 2026-12-07 redesign (canvas option C): a hero with the course, its cover, the price or progress and
 * the main action; a sticky bar for the Overview, Curriculum and Quiz & certificate sections below. Keeps the free
 * preview lesson (M-106), curriculum states, price or enrolment and progress.
 */
export default function LearningDetailsPage() {
  const { t } = useTranslation('learning')
  const format = useFormat()
  const text = useCourseText()
  const { courseId } = useParams()
  // P11b-Q10: opening this item marks its notifications read.
  useMarkSeen('course', courseId)
  const { data: course, isError, isLoading } = useGetCourseQuery(courseId)
  const active = useActiveSection(Boolean(course))

  const back = (
    <Link to={BASE} className={styles.back}>
      <Icon as={ArrowLeft} size={14} />
      {t('details.back')}
    </Link>
  )
  if (isError) {
    return (
      <EmptyState
        icon={GraduationCap}
        title={t('details.missingTitle')}
        description={t('details.missingText')}
        action={
          <Button as={Link} to={BASE}>
            {t('details.back')}
          </Button>
        }
      />
    )
  }
  if (!course) {
    return (
      <>
        {back}
        {isLoading && <CourseSkeleton />}
      </>
    )
  }

  const { enrollment } = course
  const preview = !enrollment && course.curriculum.find((lesson) => lesson.isPreview)
  const percent = text.progress(course)
  const lessonPath = (lesson) => `${BASE}/${course.id}/lessons/${lesson.id}`
  const passMark = format.number(course.quiz.passMark / 100, { style: 'percent' })
  const lessonMeta = (lesson) =>
    [t(`enums:lessonType.${lesson.type}`), lesson.durationSec && format.duration(lesson.durationSec), lesson.contentLanguage && format.languageName(lesson.contentLanguage)]
      .filter(Boolean)
      .join(' · ')

  return (
    <>
      {back}

      <section className={styles.hero} aria-labelledby="course-title">
        <div className={styles.heroText}>
          <p className={styles.kicker}>{[course.category, text.level(course)].filter(Boolean).join(' · ')}</p>
          <div className={styles.titleRow}>
            <h1 className={styles.title} id="course-title">
              {course.title}
            </h1>
            {enrollment?.completedAt ? <PillBadge tone="success">{t('details.completed')}</PillBadge> : enrollment ? <PillBadge tone="warning">{t('card.enrolled')}</PillBadge> : null}
          </div>
          {course.summary && <p className={styles.summary}>{course.summary}</p>}
          <ul className={styles.included}>
            {text.included(course).map((item) => (
              <li key={item}>
                <Icon as={Check} size={13} />
                {item}
              </li>
            ))}
          </ul>

          {enrollment ? (
            <div className={styles.progress}>
              <div className={styles.progressHead}>
                <span className={styles.progressTitle}>{t('details.progressTitle')}</span>
                <span className={styles.percent}>{format.number(percent / 100, { style: 'percent' })}</span>
              </div>
              <div className={styles.track} role="progressbar" aria-label={t('details.progressLabel')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
                <span className={styles.fill} style={{ width: `${percent}%` }} />
              </div>
              <p className={styles.progressText} aria-live="polite">
                {t('details.progressText', { done: enrollment.lessonsDone, total: course.lessons })}
              </p>
            </div>
          ) : (
            <div className={styles.priceRow}>
              <span className={styles.priceLabel}>{text.priceLabel(course)}</span>
              <span className={styles.price} data-course-price>
                {text.price(course)}
              </span>
              <span className={styles.access}>{text.access(course)}</span>
            </div>
          )}

          <div className={styles.actions}>
            <CourseAction course={course} fullWidth={false} />
            {preview && (
              <Button as={Link} to={lessonPath(preview)} variant="secondary" leftIcon={<Icon as={CirclePlay} size={15} />} data-open-preview>
                {t('details.previewButton')}
              </Button>
            )}
            <Button as="a" href="#course-curriculum" variant="ghost">
              {t('details.seeCurriculum')}
            </Button>
          </div>
          {preview && <p className={styles.note}>{t('details.noPreviewNeeded')}</p>}
        </div>

        <div className={styles.cover}>
          {course.coverUrl ? <img src={course.coverUrl} alt="" className={styles.coverImage} /> : <Icon as={GraduationCap} size={40} className={styles.coverIcon} />}
          {preview?.type === 'video' && (
            <Link to={lessonPath(preview)} className={styles.play} aria-label={t('details.playPreview')}>
              <Icon as={CirclePlay} size={26} />
            </Link>
          )}
        </div>
      </section>

      <nav className={styles.sections} aria-label={t('details.sectionsLabel')}>
        {SECTIONS.map((section) => (
          <a key={section.id} href={`#${section.id}`} className={cx(styles.sectionLink, active === section.id && styles.sectionActive)} aria-current={active === section.id ? 'true' : undefined}>
            {t(`details.${section.key}`)}
          </a>
        ))}
      </nav>

      <section id="course-overview" className={styles.section} aria-labelledby="course-outcomes">
        <h2 className={styles.sectionTitle} id="course-outcomes">
          {t('details.outcomesTitle')}
        </h2>
        <p className={styles.sectionLead}>{t('details.outcomesLead')}</p>
        <ol className={styles.outcomes}>
          {course.outcomes.map((outcome, index) => (
            <li key={outcome} className={styles.outcome}>
              <span className={styles.outcomeNumber}>{String(index + 1).padStart(2, '0')}</span>
              <p>{outcome}</p>
            </li>
          ))}
        </ol>
        {course.about && (
          <Panel padding={24} className={styles.aboutPanel}>
            <h3 className={styles.subTitle}>{t('details.aboutTitle')}</h3>
            <Translatable source={{ entity: 'course', id: course.id, field: 'about' }} texts={[course.about]}>
              {([about]) => <p className={styles.about}>{about}</p>}
            </Translatable>
            {course.skillTags.length > 0 && (
              <ul className={styles.tags}>
                {course.skillTags.map((skill) => (
                  <li key={skill}>
                    <PillBadge>{skill}</PillBadge>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}
      </section>

      <section id="course-curriculum" className={styles.section} aria-labelledby="course-curriculum-title">
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle} id="course-curriculum-title">
            {t('details.curriculumTitle')}
          </h2>
          <p className={styles.sectionLead}>{t('details.curriculumLead', { count: course.lessons, duration: text.duration(course) })}</p>
        </div>
        <div className={styles.lessons}>
          {course.curriculum.map((lesson, index) => (
            <LessonRow key={lesson.id} lesson={lesson} to={lessonPath(lesson)} title={`${index + 1}. ${lesson.title}`} subtitle={lessonMeta(lesson)} />
          ))}
        </div>
      </section>

      <section id="course-finish" className={cx(styles.section, styles.finish)} aria-label={t('details.sectionFinish')}>
        {enrollment ? (
          <QuizCard course={course} />
        ) : (
          <Panel padding={24}>
            <h2 className={styles.subTitle}>{t('quiz.title')}</h2>
            <p className={styles.cardText}>{t('quiz.description', { count: course.quiz.questions, passMark })}</p>
            <p className={styles.cardText}>{t('quiz.lockedText')}</p>
          </Panel>
        )}
        <section className={styles.evidence}>
          <Icon as={ShieldCheck} size={21} className={styles.evidenceIcon} />
          <h2 className={styles.subTitle}>{t('details.evidenceTitle')}</h2>
          <p className={styles.cardText}>{t('details.evidenceText')}</p>
        </section>
      </section>
    </>
  )
}

/** The course page while it loads: the hero and section shapes, the real section headings. */
function CourseSkeleton() {
  const { t } = useTranslation('learning')
  return (
    <>
      <SkeletonRegion className={styles.hero}>
        <div className={styles.heroText}>
          <Skeleton width={160} height={10} />
          <Skeleton width="80%" height={28} />
          <Skeleton width="90%" />
          <Skeleton width="60%" />
          <Skeleton shape="pill" width={150} height={40} />
        </div>
        <div className={styles.cover} />
      </SkeletonRegion>
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t('details.outcomesTitle')}</h2>
        <SkeletonRegion className={styles.outcomes}>
          {[0, 1, 2].map((index) => (
            <div key={index} className={styles.outcome}>
              <Skeleton width={24} height={12} />
              <Skeleton />
              <Skeleton width="70%" />
            </div>
          ))}
        </SkeletonRegion>
      </section>
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t('details.curriculumTitle')}</h2>
        <SkeletonRegion className={styles.lessons}>
          {[220, 200, 240].map((width) => (
            <div key={width} className={styles.lessonSkeleton}>
              <Skeleton shape="circle" width={36} height={36} />
              <Skeleton width={width} height={12} />
            </div>
          ))}
        </SkeletonRegion>
      </section>
    </>
  )
}
