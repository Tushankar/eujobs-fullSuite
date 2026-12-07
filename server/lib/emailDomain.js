import { Resolver } from 'node:dns/promises'
import { LIMITS } from '../config/limits.js'

/*
 * Can this email domain receive mail? (2026-12-07, the newsletter form.) A domain that does not exist, or that
 * publishes a "null MX" (RFC 7505), cannot. A domain without MX records falls back to its A/AAAA address
 * (RFC 5321 §5.1). Any other DNS trouble (timeout, server failure) answers true: a slow resolver must never
 * turn a real reader away; the double opt-in still keeps bad addresses off the list.
 */
const GONE = new Set(['ENOTFOUND', 'ENODATA', 'NXDOMAIN'])

function makeResolver() {
  return new Resolver({ timeout: LIMITS.newsletter.dnsTimeoutMs, tries: 1 })
}

async function hasAddress(resolver, domain) {
  for (const lookup of ['resolve4', 'resolve6']) {
    try {
      if ((await resolver[lookup](domain)).length > 0) return true
    } catch (error) {
      if (!GONE.has(error.code)) return true
    }
  }
  return false
}

/** `resolver` is for tests: any object with resolveMx, resolve4 and resolve6. */
export async function canReceiveMail(domain, resolver = makeResolver()) {
  try {
    const records = await resolver.resolveMx(domain)
    if (records.length === 0) return hasAddress(resolver, domain)
    return !records.every((record) => record.exchange === '' || record.exchange === '.')
  } catch (error) {
    if (error.code === 'ENODATA') return hasAddress(resolver, domain)
    return !GONE.has(error.code)
  }
}
