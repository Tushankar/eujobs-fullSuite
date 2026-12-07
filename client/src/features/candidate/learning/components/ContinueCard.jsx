import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen } from 'lucide-react'
import { Button, Icon } from '@/components/ui'
import { useFormat } from '@/lib/preferences.js'
import styles from './ContinueCard.module.css'

/**
 * "Continue learning" (owner 2026-12-07, canvas option A): the enrolment to pick up next, as one wide card with its
 * cover, progress and Continue (or Start). `item` is a row of GET /learning/enrollments.
 */
export default function ContinueCard({ item }) {
  const { t } = useTranslation('learning')
  const format = useFormat()
  const { course } = item
  const percent = Math.round((item.lessonsDone / Math.max(1, item.lessonsTotal)) * 100)
  return (
    <article className={styles.card} data-continue-course={item.courseId}>
      <div className={styles.cover}>
        {course.coverUrl ? (
          <img src={course.coverUrl} alt="" className={styles.photo} />
        ) : (
          <span className={styles.noCover}>
            <Icon as={BookOpen} size={32} />
          </span>
        )}
      </div>
      <div className={styles.body}>
        <p className={styles.meta}>{[course.category, t(`enums:courseLevel.${course.level}`), format.duration(course.durationSec)].join(' · ')}</p>
        <h3 className={styles.title}>{course.title}</h3>
        <div className={styles.progress}>
          <span className={styles.track} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={t('myCourses.progressLabel', { title: course.title })}>
            <span className={`${styles.fill} grow-x`} style={{ width: `${percent}%` }} />
          </span>
          <span className={styles.progressText}>{t('myCourses.progress', { done: item.lessonsDone, total: item.lessonsTotal })}</span>
        </div>
        <Button as={Link} to={`/candidate/learning/${item.courseId}`} className={styles.action} rightIcon={<Icon as={ArrowRight} size={13} />}>
          {t(item.lessonsDone > 0 ? 'action.continue' : 'action.start')}
        </Button>
      </div>
    </article>
  )
}
