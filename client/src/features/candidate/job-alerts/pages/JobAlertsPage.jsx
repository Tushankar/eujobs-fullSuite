import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDispatch } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { openUpgrade } from '@/app/upgrade.js'
import { Button, Icon, Panel, Skeleton, SkeletonRegion } from '@/components/ui'
import ConfirmDialog from '@/components/common/ConfirmDialog.jsx'
import GetStartedCard from '@/components/common/GetStartedCard.jsx'
import LoadError from '@/components/common/LoadError.jsx'
import PageTitle from '@/components/common/PageTitle.jsx'
import SegmentedTabs from '@/components/common/SegmentedTabs.jsx'
import { PlanGate } from '@/features/candidate/billing/components/RequirePlan.jsx'
import { useFormat } from '@/lib/preferences.js'
import { useDeleteJobAlertMutation, useGetJobAlertsQuery, useUpdateJobAlertMutation } from '../api.js'
import AlertCard from '../components/AlertCard.jsx'
import JobAlertModal from '../components/JobAlertModal.jsx'
import styles from './JobAlertsPage.module.css'

const SHOW = ['all', 'active', 'paused']

/**
 * Job alerts (§3.6). 2026-12-07 redesign (canvas options A + B + C mixed): totals on top (active alerts, jobs sent in
 * the last 30 days, alerts left), All / Active / Paused tabs kept in the URL (`?show=`), and one card per alert with
 * an on/off switch, a ⋯ menu and its recent jobs. Without the plan the alerts are kept but paused (M-119): read and
 * delete only, with the upgrade notice; a Free candidate without alerts sees the gate (M-118, P7-Q2).
 */
export default function JobAlertsPage() {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const format = useFormat()
  const [params, setParams] = useSearchParams()
  const { data, isLoading, isError, isFetching, refetch } = useGetJobAlertsQuery()
  const [updateAlert] = useUpdateJobAlertMutation()
  const [deleteAlert] = useDeleteJobAlertMutation()
  const [editing, setEditing] = useState(null) // null | 'new' | alert
  const [deleting, setDeleting] = useState(null)

  if (isLoading) return <JobAlertsSkeleton />
  if (isError && !data) {
    return (
      <div>
        <PageTitle title={t('jobAlerts:title')} description={t('jobAlerts:description')} />
        <LoadError onRetry={refetch} retrying={isFetching} />
      </div>
    )
  }
  if (!data) return null
  const alerts = data.items
  const paused = data.planPaused
  if (paused && alerts.length === 0) return <PlanGate entitlement="job_alerts" />

  // 2026-12-07 (owner: "this button is so big"): the small size beside the title; the get-started card keeps the full one.
  const createButton = (size) =>
    !paused && (
      <Button size={size} leftIcon={<Icon as={Plus} size={14} />} data-create-alert onClick={() => setEditing('new')}>
        {t('jobAlerts:create')}
      </Button>
    )

  // No alerts yet: the get-started card holds the only Create action.
  const noAlerts = alerts.length === 0
  const activeCount = alerts.filter((alert) => alert.active).length
  const counts = { all: alerts.length, active: activeCount, paused: alerts.length - activeCount }
  const show = SHOW.includes(params.get('show')) && !paused ? params.get('show') : 'all'
  const shown = alerts.filter((alert) => show === 'all' || alert.active === (show === 'active'))
  const { summary } = data
  const left = Math.max(0, summary.max - alerts.length)

  return (
    <div>
      <PageTitle title={t('jobAlerts:title')} description={t('jobAlerts:description')} actions={!noAlerts && createButton('sm')} />

      {paused && (
        <Panel padding={20} className={styles.paused} data-alerts-paused>
          <div>
            <h2 className={styles.pausedTitle}>{t('jobAlerts:planPaused.title')}</h2>
            <p className={styles.pausedText}>{t('jobAlerts:planPaused.text')}</p>
          </div>
          <Button onClick={() => dispatch(openUpgrade('job_alerts'))}>{t('jobAlerts:planPaused.upgrade')}</Button>
        </Panel>
      )}

      {noAlerts ? (
        <div className={styles.list}>
          <GetStartedCard
            id="alerts-start-title"
            title={t('jobAlerts:start.title')}
            text={t('jobAlerts:start.text')}
            steps={t('jobAlerts:start.steps', { returnObjects: true })}
            action={createButton('md')}
          />
        </div>
      ) : (
        <>
          {/* 2026-12-07 (owner: "these cards are so big"): one slim bar instead of three KPI cards. The limit is alerts
              held at once (active and paused), not a monthly allowance; at the limit, what to do. */}
          {!paused && (
            <dl className={styles.summary} data-alert-stats>
              {[
                { key: 'active', value: activeCount, caption: t('jobAlerts:stats.activeCaption', { total: alerts.length }) },
                { key: 'sent', value: summary.sentRecently, caption: t('jobAlerts:stats.sentCaption', { days: summary.days }) },
                { key: 'left', value: left, caption: left > 0 ? t('jobAlerts:stats.leftCaption', { max: summary.max }) : t('jobAlerts:stats.leftFull') },
              ].map((item) => (
                <div key={item.key} className={styles.summaryItem} data-alert-stat={item.key}>
                  <dt className={styles.summaryLabel}>{t(`jobAlerts:stats.${item.key}`)}</dt>
                  <dd className={styles.summaryValue}>{format.number(item.value)}</dd>
                  <dd className={styles.summaryCaption}>{item.caption}</dd>
                </div>
              ))}
            </dl>
          )}
          {!paused && (
            <SegmentedTabs
              className={styles.tabs}
              label={t('jobAlerts:tabs.label')}
              value={show}
              onChange={(next) => setParams((current) => {
                const updated = new URLSearchParams(current)
                if (next === 'all') updated.delete('show')
                else updated.set('show', next)
                return updated
              }, { replace: true })}
              tabs={SHOW.map((id) => ({ id, label: t(`jobAlerts:tabs.${id}`, { count: counts[id] }) }))}
            />
          )}
          {shown.length ? (
            <ul className={styles.items}>
              {shown.map((alert) => (
                <AlertCard
                  key={alert.id}
                  alert={alert}
                  planPaused={paused}
                  days={summary.days}
                  onEdit={() => setEditing(alert)}
                  onToggle={(active) => updateAlert({ id: alert.id, active })}
                  onDelete={() => setDeleting(alert)}
                />
              ))}
            </ul>
          ) : (
            <p className={styles.noneInTab}>{t('jobAlerts:card.noneInTab')}</p>
          )}
          <p className={styles.footnote}>{t('jobAlerts:footnote')}</p>
        </>
      )}

      <JobAlertModal open={editing !== null} alert={editing && editing !== 'new' ? editing : null} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={deleting !== null}
        title={t('jobAlerts:deleteDialog.title')}
        description={deleting ? t('jobAlerts:deleteDialog.description', { name: deleting.name }) : undefined}
        confirmLabel={t('jobAlerts:deleteDialog.confirm')}
        tone="danger"
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          deleteAlert(deleting.id)
          setDeleting(null)
        }}
      />
    </div>
  )
}

/** The page while the alerts load: the real title, placeholders shaped like the totals bar and three alert cards. */
function JobAlertsSkeleton() {
  const { t } = useTranslation()
  return (
    <div>
      <PageTitle title={t('jobAlerts:title')} description={t('jobAlerts:description')} />
      <SkeletonRegion className={styles.summary}>
        {[0, 1, 2].map((key) => (
          <div key={key} className={styles.summaryItem}>
            <Skeleton width={90} height={10} />
            <Skeleton width={40} height={18} />
          </div>
        ))}
      </SkeletonRegion>
      <SkeletonRegion className={styles.items}>
        {[160, 120, 200].map((width) => (
          <div key={width} className={styles.skeletonCard}>
            <div className={styles.skeletonText}>
              <Skeleton width={width} height={14} />
              <Skeleton width={width + 80} height={10} />
              <Skeleton width={width + 140} height={10} />
            </div>
            <Skeleton shape="pill" width={40} height={24} />
          </div>
        ))}
      </SkeletonRegion>
    </div>
  )
}
