import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen } from 'lucide-react'
import { Button, Icon } from '@/components/ui'
import { useFormat } from '@/lib/preferences.js'
import styles from './CourseCard.module.css'

/**
 * "Continue learning" (owner 2026-12-07): one course the user has not finished, drawn as a catalogue card (same
 * styles and grid as CourseCard, so every card on the page lines up) with its progress and Continue (or Start).
 * `item` is a row of GET /learning/enrollments.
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
          <img src={course.coverUrl} alt="" className={styles.photo} width={323} height={132} />
        ) : (
          <span className={styles.noCover}>
            <Icon as={BookOpen} size={28} />
          </span>
        )}
      </div>
      <div className={styles.body}>
        <p className={styles.meta}>
          <span>{course.category}</span>
          <span aria-hidden="true">·</span>
          <span>{t(`enums:courseLevel.${course.level}`)}</span>
          <span aria-hidden="true">·</span>
          <span>{format.duration(course.durationSec)}</span>
        </p>
        <h3 className={styles.title}>{course.title}</h3>
        <div className={styles.footer}>
          <div className={styles.progress}>
            <span className={styles.track} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={t('myCourses.progressLabel', { title: course.title })}>
              <span className={`${styles.fill} grow-x`} style={{ width: `${percent}%` }} />
            </span>
            <p className={styles.access}>{t('myCourses.progress', { done: item.lessonsDone, total: item.lessonsTotal })}</p>
          </div>
          <Button as={Link} to={`/candidate/learning/${item.courseId}`} rightIcon={<Icon as={ArrowRight} size={13} />}>
            {t(item.lessonsDone > 0 ? 'action.continue' : 'action.start')}
          </Button>
        </div>
      </div>
    </article>
  )
}
