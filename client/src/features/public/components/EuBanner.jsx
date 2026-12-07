import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import { BRAND } from '@/app/brand.js'
import euFlag from '@/assets/eu-flag.svg'
import { useLanding } from '../api.js'
import styles from './EuBanner.module.css'

const DISMISSED = 'eujobs.euBannerDismissed'
// Perf 2026-12-07: the last setting this browser saw ({ enabled, url }), so the band is in place on the first paint.
const LAST_SEEN = 'eujobs.euBanner'

function readLastSeen() {
  try {
    return JSON.parse(window.localStorage.getItem(LAST_SEEN)) ?? {}
  } catch {
    return {}
  }
}

function readDismissed() {
  try {
    return window.localStorage.getItem(DISMISSED) === '1'
  } catch {
    return false
  }
}

/**
 * The EU flag band under the public pages' nav (owner 2026-11-30): links to the EU institutions' jobs site in a new tab,
 * with a note that it is not ours. Admin › Website › Homepage turns it on or off, sets the link and edits its words. A
 * visitor can close it; that choice stays in this browser.
 * Perf 2026-12-07: shown from the first paint (the setting this browser saw last, else the server's default: on); it
 * used to appear when GET /landing answered and push the whole page down (CLS 0.10 on PageSpeed). The link is live
 * once its address is known.
 */
export default function EuBanner() {
  const { t } = useTranslation()
  const { data } = useLanding()
  const [dismissed, setDismissed] = useState(readDismissed)
  const [lastSeen] = useState(readLastSeen)
  const setting = data?.euBanner
  useEffect(() => {
    if (!setting) return
    try {
      window.localStorage.setItem(LAST_SEEN, JSON.stringify(setting))
    } catch {
      // Private window or blocked storage: the band waits for the answer next time too.
    }
  }, [setting])
  const { enabled = true, url } = setting ?? lastSeen
  if (!enabled || dismissed) return null

  function dismiss() {
    setDismissed(true)
    try {
      window.localStorage.setItem(DISMISSED, '1')
    } catch {
      // Private window or blocked storage: hidden until the next visit.
    }
  }

  const note = t('landing:euBanner.note', { brand: BRAND.name })
  return (
    <aside className={styles.band} aria-label={t('landing:euBanner.label')}>
      <img className={styles.flag} src={euFlag} alt="" width="72" height="48" />
      <a className={styles.link} href={url} target="_blank" rel="noopener noreferrer external" title={note}>
        <span className={styles.text}>{t('landing:euBanner.text')}</span>
        <span className={styles.cta}>
          {t('landing:euBanner.link')}
          <span aria-hidden="true"> ↗</span>
        </span>
        <span className="sr-only">{note}</span>
      </a>
      <button type="button" className={styles.close} onClick={dismiss} aria-label={t('landing:euBanner.close')} title={t('landing:euBanner.close')}>
        <X size={16} aria-hidden="true" />
      </button>
    </aside>
  )
}
