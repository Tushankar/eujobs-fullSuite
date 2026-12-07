import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { canReceiveMail } from '../lib/emailDomain.js'

/* The newsletter form's mail-domain check (2026-12-07), against a fake resolver: no real DNS in tests. */
const fail = (code) => () => Promise.reject(Object.assign(new Error(code), { code }))
const ok = (records) => () => Promise.resolve(records)
const resolver = ({ mx = fail('ENODATA'), a = fail('ENODATA'), aaaa = fail('ENODATA') }) => ({ resolveMx: mx, resolve4: a, resolve6: aaaa })

describe('canReceiveMail', () => {
  it('accepts a domain with MX records', async () => {
    assert.equal(await canReceiveMail('mail.eu', resolver({ mx: ok([{ exchange: 'mx1.mail.eu', priority: 10 }]) })), true)
  })

  it('refuses a domain that does not exist', async () => {
    assert.equal(await canReceiveMail('gmial.con', resolver({ mx: fail('ENOTFOUND') })), false)
  })

  it('refuses a null MX (RFC 7505)', async () => {
    assert.equal(await canReceiveMail('nomail.eu', resolver({ mx: ok([{ exchange: '', priority: 0 }]) })), false)
  })

  it('falls back to the A or AAAA address when there is no MX', async () => {
    assert.equal(await canReceiveMail('a-only.eu', resolver({ a: ok(['203.0.113.5']) })), true)
    assert.equal(await canReceiveMail('v6-only.eu', resolver({ aaaa: ok(['2001:db8::1']) })), true)
    assert.equal(await canReceiveMail('nothing.eu', resolver({})), false)
  })

  it('lets the address through when DNS itself fails', async () => {
    assert.equal(await canReceiveMail('slow.eu', resolver({ mx: fail('ETIMEOUT') })), true)
    assert.equal(await canReceiveMail('broken.eu', resolver({ mx: fail('ESERVFAIL') })), true)
    assert.equal(await canReceiveMail('half.eu', resolver({ a: fail('ETIMEOUT') })), true)
  })
})
