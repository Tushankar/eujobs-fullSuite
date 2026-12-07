import { createHash, randomBytes } from 'node:crypto'
import { config } from '../../config/env.js'
import { LIMITS } from '../../config/limits.js'
import { canReceiveMail } from '../../lib/emailDomain.js'
import { AppError, fieldError } from '../../lib/errors.js'
import { EmailLog } from '../../lib/mail/emailLog.model.js'
import { sendEmail } from '../../lib/mailer.js'
import { findPage } from '../../lib/pages.js'
import { NewsletterSubscriber } from './newsletter.model.js'

/*
 * The newsletter double opt-in (2026-11-13, EU). Subscribing always answers the same way, so the form never tells
 * whether an address is on the list; a confirmed address gets no new email. Issues are composed and sent from
 * newsletter.issues.js; every issue carries the subscriber's own unsubscribe key.
 */
const MINUTE = 60 * 1000
const DAY = 24 * 60 * MINUTE
const hash = (token) => createHash('sha256').update(token).digest('hex')

const sentConfirms = (since, to) => ({ type: 'newsletter_confirm', status: 'sent', createdAt: { $gte: since }, ...(to && { to }) })

/**
 * 2026-12-07: confirmation emails are `critical`, so the mailer's daily cap does not hold them. A full day answers
 * RATE_LIMITED (it says nothing about the address) with reason newsletter_busy, which the client words as "try again
 * in a few hours", and the seconds until the oldest send leaves the window.
 */
async function assertDailyRoom() {
  const since = new Date(Date.now() - DAY)
  const { confirmsPer24h } = LIMITS.newsletter
  if ((await EmailLog.countDocuments(sentConfirms(since))) < confirmsPer24h) return
  const oldest = await EmailLog.findOne(sentConfirms(since), 'createdAt').sort({ createdAt: 1 })
  const retryAfter = Math.max(60, Math.ceil((oldest.createdAt.getTime() + DAY - Date.now()) / 1000))
  console.warn(`Newsletter: ${confirmsPer24h} confirmation emails in 24 h, new sign-ups paused for ${retryAfter}s`)
  throw new AppError('RATE_LIMITED', { params: { retryAfter, reason: 'newsletter_busy' } })
}

export async function subscribe({ email, language }) {
  const existing = await NewsletterSubscriber.findOne({ email })
  if (existing?.status === 'confirmed') return { ok: true }
  // One confirmation email a minute per address, and a few a day, so one inbox cannot be flooded from many IPs.
  if (existing?.status === 'pending' && Date.now() - existing.tokenSentAt < MINUTE) return { ok: true }
  const since = new Date(Date.now() - DAY)
  if ((await EmailLog.countDocuments(sentConfirms(since, email))) >= LIMITS.newsletter.confirmsPerAddressPer24h) return { ok: true }

  // Typos like gmial.com: a domain that cannot take mail is a field error (it says nothing about the list).
  if (!config.isTest && !(await canReceiveMail(email.split('@').pop()))) throw fieldError({ email: 'undeliverable' })
  await assertDailyRoom()

  const token = randomBytes(32).toString('hex')
  await NewsletterSubscriber.findOneAndUpdate(
    { email },
    { $set: { language, status: 'pending', tokenHash: hash(token), tokenSentAt: new Date() }, $unset: { unsubscribedAt: 1 } },
    { upsert: true },
  )
  const link = (action) => `${config.clientOrigin}/newsletter/${action}?token=${token}`
  await sendEmail({ type: 'newsletter_confirm', to: email, language, params: { link: link('confirm'), secondaryLink: link('unsubscribe') } })
  return { ok: true }
}

/** The mailed token (stored hashed); `orKey` also accepts the unsubscribe key printed in every issue. */
async function byToken(token, orKey = false) {
  const subscriber = await NewsletterSubscriber.findOne(orKey ? { $or: [{ tokenHash: hash(token) }, { unsubscribeKey: token }] } : { tokenHash: hash(token) })
  if (!subscriber) throw new AppError('TOKEN_INVALID')
  return subscriber
}

/** A pending address confirms within the link's lifetime; confirming twice is fine. */
export async function confirm(token) {
  const subscriber = await byToken(token)
  if (subscriber.status === 'unsubscribed') throw new AppError('TOKEN_INVALID')
  if (subscriber.status === 'pending') {
    if (Date.now() - subscriber.tokenSentAt > LIMITS.newsletter.confirmTtlMs) throw new AppError('TOKEN_EXPIRED')
    subscriber.status = 'confirmed'
    subscriber.confirmedAt = new Date()
    subscriber.unsubscribeKey ??= randomBytes(32).toString('hex')
    await subscriber.save()
  }
  return { status: subscriber.status }
}

export async function unsubscribe(token) {
  const subscriber = await byToken(token, true)
  if (subscriber.status !== 'unsubscribed') {
    subscriber.status = 'unsubscribed'
    subscriber.unsubscribedAt = new Date()
    await subscriber.save()
  }
  return { status: subscriber.status }
}

/** The unsubscribe key of a subscriber, made on first use for addresses confirmed before issues existed. */
export async function unsubscribeKeyOf(subscriber) {
  if (!subscriber.unsubscribeKey) {
    subscriber.unsubscribeKey = randomBytes(32).toString('hex')
    await subscriber.save()
  }
  return subscriber.unsubscribeKey
}

const adminDto = (subscriber) => ({
  id: String(subscriber._id),
  email: subscriber.email,
  language: subscriber.language,
  status: subscriber.status,
  createdAt: subscriber.createdAt,
  confirmedAt: subscriber.confirmedAt ?? null,
  unsubscribedAt: subscriber.unsubscribedAt ?? null,
})

/** admin › Website › Subscribers: one status, newest first, with every status's count. */
export async function adminList({ status, page, pageSize }) {
  const [result, grouped] = await Promise.all([
    findPage(NewsletterSubscriber, { status }, { sort: { createdAt: -1, _id: -1 }, page, pageSize }),
    NewsletterSubscriber.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ])
  const counts = { pending: 0, confirmed: 0, unsubscribed: 0 }
  for (const { _id, count } of grouped) counts[_id] = count
  return { ...result, items: result.items.map(adminDto), counts }
}

/** The confirmed addresses for the CSV export. */
export async function confirmedRows(headers) {
  const subscribers = await NewsletterSubscriber.find({ status: 'confirmed' }).sort({ confirmedAt: -1 })
  return [headers, ...subscribers.map((subscriber) => [subscriber.email, subscriber.language, subscriber.confirmedAt.toISOString()])]
}
