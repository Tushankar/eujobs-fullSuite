/*
 * Formatting rules (§2.15, §3.11): every number, amount and date goes through Intl with the
 * user's format locale. Pure functions; components use the bound versions from useFormat().
 */
const DEFAULT_REGION = { en: 'IE', es: 'ES', fr: 'FR' }

/**
 * Perf 2026-12-07: an Intl formatter is slow to build and the same few are asked for on every row of a list, so each
 * one (type, locale, options) is built once and reused. Same output as `new Intl[Type](locale, options)`.
 */
const formatters = new Map()
function intl(Type, locale, options) {
  const key = `${Type.name}|${JSON.stringify([locale, options])}`
  let formatter = formatters.get(key)
  if (!formatter) formatters.set(key, (formatter = new Type(locale, options)))
  return formatter
}

/** M-133, M-132, OQ-6b: `<language>-<country>`; Remote and admins (no country) use the language's default region when set. */
export function formatLocale(language, country) {
  const region = country && country !== 'REMOTE' ? country : DEFAULT_REGION[language]
  return region ? `${language}-${region}` : language
}

export function formatNumber(value, locale, options) {
  return intl(Intl.NumberFormat, locale, options).format(value)
}

/** U24: integer minor units (two decimals in all eight currencies, D2); whole amounts show no decimals. */
export function formatMoney(amountMinor, currency, locale, { cents = false } = {}) {
  const amount = amountMinor / 100
  // `cents`: always two decimals, so amounts stacked in a column line up (€30.00 under £1,056.73).
  const digits = cents || !Number.isInteger(amount) ? 2 : 0
  return intl(Intl.NumberFormat, locale, { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(amount)
}

/** The currency's symbol as the locale writes it (EUR, GBP and PLN each get their own sign), e.g. a price field's prefix. */
export function currencySymbol(currency, locale) {
  return intl(Intl.NumberFormat, locale, { style: 'currency', currency }).formatToParts(0).find((part) => part.type === 'currency').value
}

/** A salary in major units (M-131); the caller adds the translated period. */
export function formatSalary({ min, max, currency }, locale) {
  const format = intl(Intl.NumberFormat, locale, { style: 'currency', currency, maximumFractionDigits: 0 })
  return max == null || min === max ? format.format(min) : format.formatRange(min, max)
}

/** A date-only value ("YYYY-MM-DD") or an instant. Date-only values never move with the time zone (M-133). */
export function formatDate(value, locale, options = { dateStyle: 'medium' }) {
  const dateOnly = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  return intl(Intl.DateTimeFormat, locale, { ...options, ...(dateOnly && { timeZone: 'UTC' }) }).format(new Date(value))
}

/** 12 or 24 hours as the viewer's own browser/device uses, whatever the format locale (owner 2026-11-17). */
const DEVICE_HOUR12 = ['h11', 'h12'].includes(new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hourCycle)

/** `zone` adds the viewer's time zone ("10:00 am GMT+5:30"), for times two people in different places share. */
export function formatDateTime(value, locale, { zone = false } = {}) {
  // Explicit parts, not dateStyle/timeStyle: those pad 12-hour times in some locales ("02:30 pm").
  return intl(Intl.DateTimeFormat, locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: DEVICE_HOUR12,
    ...(zone && { timeZoneName: 'short' }),
  }).format(new Date(value))
}

/**
 * The time at `value` in another time zone ("9:30 AM GMT+5:30", with the day when it falls on another one), or null
 * when the clock there reads the same as the viewer's.
 */
export function formatOtherZone(value, locale, timeZone) {
  const date = new Date(value)
  const wall = (zone, options) => intl(Intl.DateTimeFormat, 'en-GB', { timeZone: zone, ...options }).format(date)
  if (wall(timeZone, { dateStyle: 'short', timeStyle: 'short' }) === wall(undefined, { dateStyle: 'short', timeStyle: 'short' })) return null
  const otherDay = wall(timeZone, { dateStyle: 'short' }) !== wall(undefined, { dateStyle: 'short' })
  return intl(Intl.DateTimeFormat, locale, {
    ...(otherDay && { weekday: 'short', day: 'numeric', month: 'short' }),
    hour: 'numeric',
    minute: '2-digit',
    hour12: DEVICE_HOUR12,
    timeZone,
    timeZoneName: 'short',
  }).format(date)
}

/** "YYYY-MM" (work history, education) as month and year. */
export function formatMonth(value, locale) {
  return intl(Intl.DateTimeFormat, locale, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}-01T00:00:00Z`))
}

const UNITS = [
  ['year', 365 * 86400],
  ['month', 30 * 86400],
  ['week', 7 * 86400],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
]

/** "3 days ago", "in 2 hours", "yesterday". */
export function formatRelative(value, locale, now = Date.now()) {
  const seconds = Math.round((new Date(value).getTime() - now) / 1000)
  const [unit, size] = UNITS.find(([, length]) => Math.abs(seconds) >= length) ?? UNITS.at(-1)
  return intl(Intl.RelativeTimeFormat, locale, { numeric: 'auto' }).format(Math.round(seconds / size), unit)
}

/** Short weekday names, Monday first. */
export function weekdayLabels(locale) {
  const format = intl(Intl.DateTimeFormat, locale, { weekday: 'short', timeZone: 'UTC' })
  // 1 January 2024 was a Monday.
  return Array.from({ length: 7 }, (_, index) => format.format(new Date(Date.UTC(2024, 0, 1 + index))))
}

/** A duration in seconds as hours and minutes ("2h 20m", "45 min"), at least one minute (course and lesson lengths). */
export function formatDuration(seconds, locale) {
  const minutes = Math.max(1, Math.round(seconds / 60))
  const hours = Math.floor(minutes / 60)
  return intl(Intl.DurationFormat, locale, { style: hours ? 'narrow' : 'short' }).format({ hours, minutes: minutes % 60 })
}

/** "84 kB", "2.4 MB" in the user's locale. */
export function formatFileSize(bytes, locale) {
  const megabytes = bytes / (1024 * 1024)
  if (megabytes >= 1) return intl(Intl.NumberFormat, locale, { style: 'unit', unit: 'megabyte', maximumFractionDigits: 1 }).format(megabytes)
  return intl(Intl.NumberFormat, locale, { style: 'unit', unit: 'kilobyte', maximumFractionDigits: 0 }).format(Math.max(1, bytes / 1024))
}

/** "PDF or DOCX" (`disjunction`) or "A, B and C" (`conjunction`). */
export function formatList(items, locale, type = 'conjunction') {
  return intl(Intl.ListFormat, locale, { type }).format(items)
}

/** An ISO 639-1 language's name in the UI language (M-020). */
export function languageNameIn(code, language) {
  return intl(Intl.DisplayNames, [language], { type: 'language' }).of(code)
}

/** A currency's name in the UI language, e.g. SEK → "Swedish krona". */
export function currencyName(code, language) {
  return intl(Intl.DisplayNames, [language], { type: 'currency' }).of(code)
}

/** A country's name in the UI language (M-139). REMOTE is not a region; callers translate it. */
export function countryName(code, language) {
  return intl(Intl.DisplayNames, [language], { type: 'region' }).of(code)
}
