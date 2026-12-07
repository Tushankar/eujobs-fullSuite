import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, LoaderCircle } from 'lucide-react'
import { LanguageIcon } from '@/components/layout/ShellIcons.jsx'
import { useTranslation } from 'react-i18next'
import { useGetConfigQuery } from '@/app/api.js'
import { Icon } from '@/components/ui'
import { LANGUAGES, languageLabels } from '@/i18n/index.js'
import { usePreferences } from '@/lib/preferences.js'
import { cx } from '@/utils/cx.js'
import { useLanding } from '../api.js'
import styles from './PublicLanguagePicker.module.css'

// 2026-11-30: the main languages lead the list; the rest of the site's languages follow alphabetically by their own name.
const POPULAR_CODES = ['en', 'es', 'fr', 'de', 'it', 'pt']
const fold = (text) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')

/**
 * Top-right homepage & public navbar language button with a searchable dropdown of the languages the site offers
 * (SITE_LANGUAGES on the server: the EU's and the major world languages, 2026-11-30). Portaled to body so `.hero` and `PublicShell` `overflow: hidden` never clip it.
 */
export default function PublicLanguagePicker({ compact = false, className }) {
  const { t } = useTranslation()
  const { language, setLanguage } = usePreferences()
  const { data: config } = useGetConfigQuery()
  const codes = config?.siteLanguages ?? LANGUAGES
  const landing = useLanding()
  const [switching, setSwitching] = useState(false)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [rect, setRect] = useState(null)
  const triggerRef = useRef(null)
  const panelRef = useRef(null)

  const options = useMemo(() => {
    const list = codes.map((code) => {
      const { nativeName, uiName } = languageLabels(code, language)
      const { uiName: enName } = language === 'en' ? { uiName } : languageLabels(code, 'en')
      return { code, nativeName, uiName, enName }
    })
    const rank = new Map(POPULAR_CODES.map((code, index) => [code, index]))
    return list.sort((a, b) => {
      if (a.code === language) return -1
      if (b.code === language) return 1
      const ra = rank.get(a.code)
      const rb = rank.get(b.code)
      if (ra !== undefined && rb !== undefined) return ra - rb
      if (ra !== undefined) return -1
      if (rb !== undefined) return 1
      return a.nativeName.localeCompare(b.nativeName, language)
    })
  }, [codes, language])

  const filtered = useMemo(() => {
    const q = fold(query.trim())
    if (!q) return options
    return options.filter(
      (item) => fold(item.nativeName).includes(q) || fold(item.uiName).includes(q) || fold(item.enName).includes(q) || item.code.includes(q),
    )
  }, [options, query])

  const current = useMemo(() => languageLabels(language, language), [language])

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return undefined
    const measure = () => setRect(triggerRef.current?.getBoundingClientRect() ?? null)
    measure()
    window.addEventListener('scroll', measure, true)
    window.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('scroll', measure, true)
      window.removeEventListener('resize', measure)
    }
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    function onPointerDown(event) {
      if (triggerRef.current?.contains(event.target) || panelRef.current?.contains(event.target)) return
      setOpen(false)
    }
    function onKeyDown(event) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  function pick(code) {
    setOpen(false)
    setQuery('')
    if (code === language) return
    setSwitching(true)
    Promise.resolve(setLanguage(code)).finally(() => setSwitching(false))
  }

  // 2026-11-30: the globe spins while the new language's words load or the server is still translating them.
  const busy = switching || !landing.currentData || Boolean(landing.currentData.translating)

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={cx(styles.trigger, compact && styles.compact, className)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-busy={busy}
        title={busy ? t('shell:language.translating') : undefined}
        data-public-language-picker
        onClick={() => {
          setQuery('')
          setOpen((prev) => !prev)
        }}
      >
        <Icon as={busy ? LoaderCircle : LanguageIcon} size={busy ? 15 : 18} className={cx(styles.globe, busy && styles.spinner)} />
        {/* 2026-12-07: the name is "Language" + the visible text ("English" / "EN"), so it matches what's on screen (WCAG 2.5.3). */}
        <span className="sr-only">{t('shell:language.label')} </span>
        <span className={styles.label}>{compact ? language.toUpperCase() : current.nativeName}</span>
        <span className={styles.codeBadge}>{language.toUpperCase()}</span>
        <Icon as={ChevronDown} size={13} className={cx(styles.chevron, open && styles.chevronOpen)} />
        <span className="sr-only" aria-live="polite">
          {busy ? t('shell:language.translating') : ''}
        </span>
      </button>

      {open &&
        rect &&
        createPortal(
          <div
            ref={panelRef}
            className={styles.panel}
            style={{
              top: rect.bottom + 8,
              left: Math.max(8, Math.min(rect.right - 296, window.innerWidth - 304)),
            }}
            role="dialog"
            aria-label={t('shell:language.label')}
          >
            <input
              className={styles.search}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && filtered[0] && pick(filtered[0].code)}
              placeholder={t('shell:language.search')}
              aria-label={t('shell:language.search')}
              autoFocus
            />
            <ul className={styles.list} role="listbox" aria-label={t('shell:language.label')}>
              {filtered.map((item) => {
                const selected = item.code === language
                const secondary = fold(item.uiName) !== fold(item.nativeName) ? item.uiName : fold(item.enName) !== fold(item.nativeName) ? item.enName : null
                return (
                  <li key={item.code}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      className={cx(styles.option, selected && styles.optionSelected)}
                      onClick={() => pick(item.code)}
                    >
                      <span className={styles.check}>{selected && <Icon as={Check} size={14} />}</span>
                      <span className={styles.names}>
                        <span className={styles.native} lang={item.code}>
                          {item.nativeName}
                        </span>
                        {secondary && <span className={styles.secondary}>{secondary}</span>}
                      </span>
                      <span className={styles.iso}>{item.code.toUpperCase()}</span>
                    </button>
                  </li>
                )
              })}
              {filtered.length === 0 && <li className={styles.empty}>{t('shell:language.none')}</li>}
            </ul>
          </div>,
          document.body,
        )}
    </>
  )
}
