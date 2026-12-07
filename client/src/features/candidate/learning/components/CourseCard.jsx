import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen } from 'lucide-react'
import { Button, Icon, Skeleton } from '@/components/ui'
import PillBadge from '@/components/common/PillBadge.jsx'
import { cx } from '@/utils/cx.js'
import { useFormat } from '@/lib/preferences.js'
import { useCourseText } from '@/features/learning/useCourseText.js'
import styles from './CourseCard.module.css'

/**
 * Catalogue card (owner 2026-12-07, canvas option A): cover on top, category, level and length, title, summary, then
 * "Free" or the price (M-100) with View; a course the user owns shows its progress with Continue or Review instead.
 * A suggested course (OQ-3) names the gap skills it covers.
 */
export default function CourseCard({ course }) {
  const { t } = useTranslation('learning')
  const text = useCourseText()
  const format = useFormat()
  const { enrollment } = course
  const action = enrollment?.completedAt ? 'review' : enrollment?.lessonsDone > 0 ? 'continue' : 'view'
  const percent = text.progress(course)
  return (
    <article className={styles.card} data-course-card={course.id}>
      <div className={styles.cover}>
        {course.coverUrl ? (
          <img src={course.coverUrl} alt="" className={styles.photo} width={323} height={132} />
        ) : (
          <span className={styles.noCover}>
            <Icon as={BookOpen} size={28} />
          </span>
        )}
        {enrollment && (
          <PillBadge tone="success" className={styles.badge}>
            {t(enrollment.completedAt ? 'price.completed' : 'card.enrolled')}
          </PillBadge>
        )}
      </div>

      <div className={styles.body}>
        <p className={styles.meta}>
          <span>{course.category}</span>
          <span aria-hidden="true">·</span>
          <span>{text.level(course)}</span>
          <span aria-hidden="true">·</span>
          <span>{text.duration(course)}</span>
        </p>
        <h3 className={styles.title}>{course.title}</h3>
        <p className={styles.summary}>{course.summary}</p>
        {course.matchedSkills && (
          <PillBadge tone="accent" className={styles.match}>
            {t('suggestions.matches', { skills: format.list(course.matchedSkills) })}
          </PillBadge>
        )}

        <div className={styles.footer}>
          {enrollment ? (
            <div className={styles.progress}>
              <span className={styles.track} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={t('myCourses.progressLabel', { title: course.title })}>
                <span className={cx(styles.fill, enrollment.completedAt && styles.fillDone, 'grow-x')} style={{ width: `${percent}%` }} />
              </span>
              <p className={styles.access}>{text.access(course)}</p>
            </div>
          ) : (
            <div>
              <p className={styles.price} data-course-price>
                {text.price(course)}
              </p>
              <p className={styles.access}>{text.access(course)}</p>
            </div>
          )}
          <Button
            as={Link}
            to={`/candidate/learning/${course.id}`}
            variant="outline"
            rightIcon={<Icon as={ArrowRight} size={13} />}
            aria-label={
              action === 'review'
                ? t('myCourses.actionLabel', { action: t('myCourses.review'), title: course.title })
                : t(action === 'continue' ? 'card.continueLabel' : 'card.viewLabel', { title: course.title })
            }
          >
            {action === 'review' ? t('myCourses.review') : t(action === 'continue' ? 'card.continue' : 'card.view')}
          </Button>
        </div>
      </div>
    </article>
  )
}

/** A course card's shape while the catalogue loads. Wrap the cards in one SkeletonRegion. */
export function CourseCardSkeleton() {
  return (
    <div className={styles.card}>
      <Skeleton shape="block" height={132} />
      <div className={styles.body}>
        <p className={styles.meta}>
          <Skeleton width={150} />
        </p>
        <div className={styles.title}>
          <Skeleton width="70%" height={16} />
        </div>
        <div className={styles.summarySkeleton}>
          <Skeleton />
          <Skeleton width="60%" />
        </div>
        <div className={styles.footer}>
          <Skeleton width={72} height={22} />
          <Skeleton shape="pill" width={120} height={40} />
        </div>
      </div>
    </div>
  )
}
