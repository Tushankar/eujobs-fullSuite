import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { CompanyLogo, Skeleton, SkeletonRegion } from '@/components/ui'
import LoadError from '@/components/common/LoadError.jsx'
import { useFormat } from '@/lib/preferences.js'
import { useGetJobAlertJobsQuery } from '../api.js'
import styles from './AlertCard.module.css'

/** The jobs an alert emailed most recently (2026-12-07, canvas "B · List + detail"), loaded when the card opens them. */
export default function AlertRecentJobs({ alertId }) {
  const { t } = useTranslation()
  const format = useFormat()
  const { data, isLoading, isError, isFetching, refetch } = useGetJobAlertJobsQuery(alertId)

  if (isLoading) {
    return (
      <SkeletonRegion className={styles.recent}>
        {[180, 140].map((width) => (
          <div key={width} className={styles.job}>
            <Skeleton shape="circle" width={36} height={36} />
            <div className={styles.jobText}>
              <Skeleton width={width} height={12} />
              <Skeleton width={width + 40} height={10} />
            </div>
          </div>
        ))}
      </SkeletonRegion>
    )
  }
  if (isError && !data) return <LoadError onRetry={refetch} retrying={isFetching} />
  if (!data.items.length) return <p className={styles.recentEmpty}>{t('jobAlerts:card.recentEmpty')}</p>

  return (
    <ul className={styles.recent} data-alert-jobs>
      {data.items.map((job) => {
        const remote = job.country === 'REMOTE' || job.workPreference === 'remote'
        const where = remote ? t('common:remote') : (job.city ?? format.country(job.country))
        return (
          <li key={job.id}>
            <Link to={`/candidate/jobs/${job.id}`} className={styles.job}>
              <CompanyLogo name={job.company.displayName} id={job.company.id} src={job.company.logoUrl} size={36} />
              <span className={styles.jobText}>
                <span className={styles.jobTitle}>{job.title}</span>
                <span className={styles.jobMeta}>{[job.company.displayName, where].filter(Boolean).join(' · ')}</span>
              </span>
              <span className={styles.jobSent}>{job.open ? format.relative(job.sentAt) : t('jobAlerts:card.closed')}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
