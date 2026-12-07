import { LIMITS } from '../../config/limits.js'
import { AppError, fieldError } from '../../lib/errors.js'
import { planState } from '../payments/payments.service.js'
import { Company } from '../companies/companies.model.js'
import { logoUrls } from '../companies/companies.service.js'
import { Job } from '../jobs/jobs.model.js'
import { viewOf, visibleFilter } from '../jobs/jobs.search.js'
import { checkSectors } from '../meta/sectors.service.js'
import { resolvePlace } from '../places/places.service.js'
import { AlertMatch, JobAlert } from './alerts.model.js'

/*
 * Job alert CRUD (§3.6, M-031, M-119, P7-Q2). Every candidate can read and delete their alerts; creating and
 * changing them needs `job_alerts` (the route). Without the plan the alerts are kept but paused (`planPaused`).
 */
const A = LIMITS.jobAlert

const place = (location) => (location?.placeId ? { countryCode: location.countryCode, city: location.city, placeId: location.placeId } : null)

/* 2026-12-07 (alerts page redesign): the counts cover the last 30 days; `recentJobs` lists the latest sends. */
const STATS_DAYS = 30
const RECENT_JOBS = 5

// `sent`: what the alert has emailed, from its AlertMatch rows (none for a new alert).
const alertDto = (alert, sent = {}) => ({
  id: String(alert._id),
  name: alert.name,
  keywords: alert.keywords,
  sectors: alert.sectors ?? [],
  location: place(alert.location),
  country: alert.country,
  frequency: alert.frequency,
  active: alert.active,
  pausedAt: alert.pausedAt ?? null,
  lastSentAt: sent.lastSentAt ?? null,
  sentRecently: sent.recent ?? 0,
  createdAt: alert.createdAt,
})

/** Per alert: the last send and how many jobs went out in the last STATS_DAYS days, by alert id. */
async function sentStats(alerts) {
  if (!alerts.length) return new Map()
  const since = new Date(Date.now() - STATS_DAYS * 86_400_000)
  const rows = await AlertMatch.aggregate([
    { $match: { alertId: { $in: alerts.map((alert) => alert._id) } } },
    { $group: { _id: '$alertId', lastSentAt: { $max: '$sentAt' }, recent: { $sum: { $cond: [{ $gte: ['$sentAt', since] }, 1, 0] } } } },
  ])
  return new Map(rows.map((row) => [String(row._id), row]))
}

async function ownAlert(user, id) {
  const alert = await JobAlert.findOne({ _id: id, candidateId: user._id })
  if (!alert) throw new AppError('NOT_FOUND')
  return alert
}

/** G-1: an optional city inside the alert's country (any city for Worldwide); a Remote alert has none. An unchanged city keeps its name. */
async function alertLocation(user, placeId, country, existing) {
  if (!placeId) return null
  if (placeId === existing?.placeId) return existing
  if (country === 'REMOTE') throw fieldError({ placeId: 'invalid' })
  const location = await resolvePlace(placeId, user.language)
  if (country !== 'WORLDWIDE' && location.countryCode !== country) throw fieldError({ placeId: 'other_country' }, { country })
  return location
}

export async function listAlerts(user) {
  const alerts = await JobAlert.find({ candidateId: user._id }).sort({ createdAt: -1 })
  const [{ entitlements }, sent] = await Promise.all([planState(user._id), sentStats(alerts)])
  const items = alerts.map((alert) => alertDto(alert, sent.get(String(alert._id))))
  return {
    items,
    total: alerts.length,
    page: 1,
    pageSize: alerts.length,
    planPaused: !entitlements.includes('job_alerts'),
    // The page's totals: jobs sent by all alerts in the last STATS_DAYS days, and the alert limit.
    summary: { sentRecently: items.reduce((sum, item) => sum + item.sentRecently, 0), days: STATS_DAYS, max: A.max },
  }
}

/**
 * The jobs an alert sent most recently (2026-12-07), newest first, with the company logo. `open` is false for a job
 * since closed or removed from search; a deleted job is left out.
 */
export async function recentJobs(user, id) {
  const alert = await ownAlert(user, id)
  const matches = await AlertMatch.find({ alertId: alert._id }, 'jobId sentAt').sort({ sentAt: -1 }).limit(RECENT_JOBS)
  const jobIds = matches.map((match) => match.jobId)
  const [jobs, visible] = await Promise.all([
    Job.find({ _id: { $in: jobIds } }, 'title companyId country location workPreference'),
    visibleFilter().then((filter) => Job.find({ _id: { $in: jobIds }, ...filter }, '_id')),
  ])
  const companies = await Company.find({ _id: { $in: jobs.map((job) => job.companyId) } }, 'displayName logoFileId')
  const logos = await logoUrls(companies, user._id)
  const byId = (rows) => new Map(rows.map((row) => [String(row._id), row]))
  const [jobById, companyById, open] = [byId(jobs), byId(companies), new Set(visible.map((job) => String(job._id)))]
  const items = matches
    .filter((match) => jobById.has(String(match.jobId)))
    .map((match) => {
      const job = jobById.get(String(match.jobId))
      const company = companyById.get(String(job.companyId))
      return {
        id: String(job._id),
        title: job.title,
        company: { id: String(job.companyId), displayName: company?.displayName ?? '', logoUrl: logos.get(String(job.companyId)) ?? null },
        country: job.country,
        city: job.location?.city ?? null,
        workPreference: job.workPreference ?? null,
        sentAt: match.sentAt,
        open: open.has(String(job._id)),
      }
    })
  return { items }
}

/** 2026-11-24: an alert needs keywords or at least one sector. */
function assertCriteria(keywords, sectors) {
  if (!keywords && !sectors.length) throw fieldError({ keywords: 'required' })
}

/** U35: the alert keeps the candidate's view (Worldwide, Remote or a country) and the language it was created in. */
export async function createAlert(user, { name, keywords, sectors, placeId, frequency }) {
  if ((await JobAlert.countDocuments({ candidateId: user._id })) >= A.max) throw fieldError({ alerts: 'too_many' }, { max: A.max })
  assertCriteria(keywords, sectors)
  const country = viewOf(user)
  const location = await alertLocation(user, placeId, country)
  return alertDto(await JobAlert.create({ candidateId: user._id, name, keywords, sectors: await checkSectors(sectors, 'sectors'), location, country, language: user.language, frequency }))
}

export async function updateAlert(user, id, patch) {
  const alert = await ownAlert(user, id)
  if (patch.sectors !== undefined) alert.sectors = await checkSectors(patch.sectors, 'sectors', alert.sectors)
  if (patch.active !== undefined && patch.active !== alert.active) alert.pausedAt = patch.active ? null : new Date()
  for (const field of ['name', 'keywords', 'frequency', 'active']) if (patch[field] !== undefined) alert[field] = patch[field]
  assertCriteria(alert.keywords, alert.sectors)
  if (patch.placeId !== undefined) alert.location = await alertLocation(user, patch.placeId, alert.country, place(alert.location))
  await alert.save()
  return alertDto(alert, (await sentStats([alert])).get(String(alert._id)))
}

export async function deleteAlert(user, id) {
  const alert = await ownAlert(user, id)
  await Promise.all([alert.deleteOne(), AlertMatch.deleteMany({ alertId: alert._id })])
}
