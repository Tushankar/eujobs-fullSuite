import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronDown, Clock, Globe, Mail, MapPin, MoreHorizontal, Tag, Trash2 } from 'lucide-react'
import { cx } from '@/utils/cx.js'
import { Dropdown, Icon, IconButton, Switch } from '@/components/ui'
import { useFormat } from '@/lib/preferences.js'
import { useSectors } from '@/lib/sectors.js'
import AlertRecentJobs from './AlertRecentJobs.jsx'
import styles from './AlertCard.module.css'

/** Find jobs with the alert's keywords, sectors and city filled in (the jobs page keeps its header country). */
export function alertSearchLink(alert) {
  const params = new URLSearchParams()
  if (alert.keywords) params.set('q', alert.keywords)
  if (alert.sectors.length) params.set('sector', alert.sectors.join(','))
  if (alert.location) params.set('place', JSON.stringify(alert.location))
  const query = params.toString()
  return `/candidate/jobs${query ? `?${query}` : ''}`
}

/**
 * One job alert (2026-12-07 redesign, canvas "A · Alert cards" mixed with B's sent jobs): name (opens the edit dialog),
 * status, on/off switch and a ⋯ menu; keywords and sectors as pills; where, how often and what it sent; "See matching
 * jobs" and "Recent jobs", which opens the latest jobs it emailed. `planPaused`: read and delete only (M-119).
 */
export default function AlertCard({ alert, planPaused, days, onEdit, onToggle, onDelete }) {
  const { t } = useTranslation()
  const format = useFormat()
  const sectors = useSectors()
  const [open, setOpen] = useState(false)
  const recentId = useId()
  const active = alert.active && !planPaused
  const words = alert.keywords.split(/\s+/).filter(Boolean)
  const sectorNames = alert.sectors.map((key) => sectors.name(key)).filter(Boolean)
  const anywhere = ['REMOTE', 'WORLDWIDE'].includes(alert.country) && !alert.location
  const where = alert.location ? t('common:city.value', { city: alert.location.city, country: format.country(alert.location.countryCode) }) : format.country(alert.country)

  let sent
  if (!active) sent = alert.pausedAt && !planPaused ? t('jobAlerts:card.pausedOn', { date: format.date(alert.pausedAt) }) : t('jobAlerts:card.pausedNoDate')
  else if (alert.lastSentAt) sent = `${t('jobAlerts:card.lastSent', { time: format.relative(alert.lastSentAt) })} · ${t('jobAlerts:card.sentCount', { count: alert.sentRecently, days })}`
  else sent = t('jobAlerts:card.noneYet')

  return (
    <li className={styles.card} data-alert={alert.id} data-alert-name={alert.name}>
      <div className={styles.top}>
        <div className={styles.text}>
          <div className={styles.titleRow}>
            <h2 className={styles.name}>
              {planPaused ? (
                alert.name
              ) : (
                <button type="button" className={styles.nameButton} onClick={onEdit} aria-label={t('jobAlerts:edit', { name: alert.name })}>
                  {alert.name}
                </button>
              )}
            </h2>
            <span className={cx(styles.status, active && styles.statusOn)}>
              <span className={styles.dot} aria-hidden="true" />
              {t(active ? 'jobAlerts:active' : 'jobAlerts:paused')}
            </span>
          </div>

          {(words.length > 0 || sectorNames.length > 0) && (
            <ul className={styles.pills} data-alert-criteria>
              {words.map((word, index) => (
                <li key={`${word}-${index}`} className={styles.pill}>
                  {word}
                </li>
              ))}
              {sectorNames.map((name) => (
                <li key={name} className={cx(styles.pill, styles.sector)}>
                  <Icon as={Tag} size={12} />
                  {name}
                </li>
              ))}
            </ul>
          )}

          <p className={styles.meta}>
            <span className={styles.metaItem}>
              <Icon as={anywhere ? Globe : MapPin} size={14} />
              {where}
            </span>
            <span className={styles.metaItem}>
              <Icon as={Clock} size={14} />
              {t(`jobAlerts:frequency.${alert.frequency}`)}
            </span>
            <span className={styles.metaItem} data-alert-sent>
              <Icon as={Mail} size={14} />
              {sent}
            </span>
          </p>
        </div>

        <div className={styles.actions}>
          {planPaused ? (
            <IconButton icon={Trash2} label={t('jobAlerts:delete', { name: alert.name })} onClick={onDelete} />
          ) : (
            <>
              <span className={styles.switchHit}>
                <Switch size="lg" checked={alert.active} onChange={onToggle} label={t('jobAlerts:card.switch', { name: alert.name })} />
              </span>
              <Dropdown panelClassName={styles.menuPanel} trigger={(props) => <IconButton icon={MoreHorizontal} label={t('jobAlerts:card.more', { name: alert.name })} {...props} />}>
                {({ close }) => (
                  <div className={styles.menu} role="menu">
                    <button
                      type="button"
                      role="menuitem"
                      className={styles.menuItem}
                      onClick={() => {
                        close()
                        onEdit()
                      }}
                    >
                      {t('jobAlerts:card.edit')}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className={cx(styles.menuItem, styles.menuDanger)}
                      onClick={() => {
                        close()
                        onDelete()
                      }}
                    >
                      {t('jobAlerts:card.delete')}
                    </button>
                  </div>
                )}
              </Dropdown>
            </>
          )}
        </div>
      </div>

      <div className={styles.footer}>
        <Link to={alertSearchLink(alert)} className={styles.link}>
          {t('jobAlerts:card.seeMatching')}
          <Icon as={ArrowRight} size={14} />
        </Link>
        <button type="button" className={styles.recentToggle} aria-expanded={open} aria-controls={recentId} onClick={() => setOpen((value) => !value)} data-alert-recent>
          {t('jobAlerts:card.recent')}
          <Icon as={ChevronDown} size={14} className={cx(styles.chevron, open && styles.chevronOpen)} />
        </button>
      </div>
      <div id={recentId} hidden={!open}>
        {open && <AlertRecentJobs alertId={alert.id} />}
      </div>
    </li>
  )
}
