import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ArrowLeftRight, ArrowUpRight, BriefcaseBusiness, Check, Search, SquarePen } from 'lucide-react'
import { Avatar, Button, CompanyLogo, Dropdown, Icon, Panel, Skeleton, SkeletonRegion } from '@/components/ui'
import EmptyState from '@/components/common/EmptyState.jsx'
import { useJobText } from '@/lib/jobText.js'
import { usePreferences } from '@/lib/preferences.js'
import styles from './RolePicker.module.css'

/**
 * M-063 (option A, 2026-12-07): "Your profile vs <role>" with the role's full title, and a Change role menu
 * (top 10 + saved + applied, searchable). Shared by Skill gap, Job match and Why recommended.
 */
export default function RolePicker({ roles, jobId, onChange, loading }) {
  const { t } = useTranslation('aiInsights')
  const jobText = useJobText()
  const { me } = usePreferences()
  const job = roles.find((role) => role.id === jobId)
  if (loading) {
    return (
      <Panel className={styles.picker} padding={20}>
        <span className={styles.label}>{t('picker.comparing')}</span>
        <SkeletonRegion className={styles.row}>
          <div className={styles.side}>
            <Skeleton shape="circle" width={44} height={44} />
            <div className={styles.skeletonText}>
              <Skeleton width={100} height={14} />
              <Skeleton width={160} />
            </div>
          </div>
          <div className={styles.role}>
            <Skeleton shape="circle" width={44} height={44} />
            <div className={styles.skeletonText}>
              <Skeleton width="70%" height={14} />
              <Skeleton width="50%" />
            </div>
          </div>
        </SkeletonRegion>
      </Panel>
    )
  }
  if (!roles.length) {
    return (
      <EmptyState
        size="lg"
        icon={BriefcaseBusiness}
        title={t('picker.noneTitle')}
        description={t('picker.noneText')}
        action={
          <div className={styles.emptyActions}>
            <Button as={Link} to="/candidate/jobs" leftIcon={<Icon as={Search} size={14} />}>
              {t('shell:nav.findJobs')}
            </Button>
            <Button as={Link} to="/candidate/profile" variant="outline" leftIcon={<Icon as={SquarePen} size={14} />}>
              {t('profile:edit')}
            </Button>
          </div>
        }
      />
    )
  }
  return (
    <Panel className={styles.picker} padding={20}>
      <span className={styles.label}>{t('picker.comparing')}</span>
      <div className={styles.row}>
        <div className={styles.side}>
          <Avatar name={me?.fullName ?? ''} src={me?.photoUrl ?? undefined} size={44} />
          <div className={styles.text}>
            <p className={styles.title}>{t('picker.you')}</p>
            <p className={styles.meta}>{t('picker.youCaption')}</p>
          </div>
        </div>

        <div className={styles.vs} aria-hidden="true">
          <span className={styles.line} />
          <span className={styles.vsBadge}>{t('picker.vs')}</span>
          <span className={styles.line} />
        </div>

        {job && (
          <div className={styles.role}>
            <CompanyLogo name={job.company.displayName} id={job.company.id} src={job.company.logoUrl ?? undefined} size={44} />
            <div className={styles.text}>
              <p className={styles.title} data-role-title>
                {job.title}
              </p>
              <p className={styles.meta}>
                {[t('picker.meta', { company: job.company.displayName, mode: t(`enums:workPreference.${job.workPreference}`) }), job.salary && jobText.salary(job)].filter(Boolean).join(' · ')}
                {' · '}
                <Link to={`/candidate/jobs/${job.id}`} className={styles.viewJob}>
                  {t('picker.viewJob')}
                  <Icon as={ArrowUpRight} size={12} strokeWidth={2} />
                </Link>
              </p>
            </div>
          </div>
        )}

        <Dropdown
          className={styles.change}
          panelClassName={styles.panel}
          trigger={(props) => (
            <Button variant="outline" leftIcon={<Icon as={ArrowLeftRight} size={14} />} data-role-picker={jobId ?? ''} {...props}>
              {t('picker.change')}
            </Button>
          )}
        >
          {({ close }) => (
            <RoleList
              roles={roles}
              jobId={jobId}
              onPick={(id) => {
                onChange(id)
                close()
              }}
            />
          )}
        </Dropdown>
      </div>
    </Panel>
  )
}

/** The Change role menu: a search box, then each role with its full title (wraps, never cut off). */
function RoleList({ roles, jobId, onPick }) {
  const { t } = useTranslation('aiInsights')
  const jobText = useJobText()
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const shown = needle ? roles.filter((role) => `${role.title} ${role.company.displayName}`.toLowerCase().includes(needle)) : roles
  return (
    <>
      <p className={styles.panelTitle}>{t('picker.label')}</p>
      <input
        className={styles.search}
        type="search"
        aria-label={t('picker.search')}
        placeholder={t('picker.search')}
        value={query}
        autoFocus
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => event.key === 'Enter' && shown[0] && onPick(shown[0].id)}
      />
      <ul className={styles.options} aria-label={t('picker.label')}>
        {shown.map((role) => {
          const current = role.id === jobId
          return (
            <li key={role.id}>
              <button type="button" className={styles.option} aria-current={current || undefined} data-role-option={role.id} onClick={() => onPick(role.id)}>
                <CompanyLogo name={role.company.displayName} id={role.company.id} src={role.company.logoUrl ?? undefined} size={36} />
                <span className={styles.optionText}>
                  <span className={styles.optionTitle}>{role.title}</span>
                  <span className={styles.optionMeta}>{[role.company.displayName, jobText.place(role)].filter(Boolean).join(' · ')}</span>
                  {current && <span className={styles.optionNow}>{t('picker.current')}</span>}
                </span>
                <span className={styles.optionCheck}>{current && <Icon as={Check} size={16} strokeWidth={2.2} />}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {shown.length === 0 && <p className={styles.noMatch}>{t('picker.noMatch', { query: query.trim() })}</p>}
    </>
  )
}
