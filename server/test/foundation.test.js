import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import mongoose from 'mongoose'
import { ENUMS } from '../config/enums.js'
import { ERROR_STATUS } from '../lib/errors.js'
import { dictionaries } from '../lib/i18n.js'
import { renderEmail } from '../lib/mail/templates.js'
import { api, useTestDb } from './helpers/index.js'

useTestDb()

// BACKEND_PLAN §4.1: every enum and its number of keys.
const CATALOGUE = {
  role: 4, userStatus: 7, language: 3, workPreference: 3, employmentType: 5, jobLevel: 4, jobStatus: 4,
  salaryPeriod: 2, companySize: 6, availability: 5, languageLevel: 7, rtwRegion: 1, rtwStatus: 3,
  verificationCategory: 5, evidenceType: 9, verificationStatus: 3, kycDocType: 3, applicationStatus: 7,
  stageCategory: 6, stageTone: 3, alertFrequency: 3, cvRequestReason: 4, cvRequestStatus: 3, activityType: 19,
  planKey: 6, entitlement: 8, paymentKind: 2, paymentStatus: 3, paymentSource: 2, courseAudience: 2,
  courseLevel: 3, courseStatus: 3, lessonType: 4, questionType: 2, certificateStatus: 3, reportTargetType: 4,
  reportReason: 6, caseStatus: 3, accountDecision: 3, auditCategory: 9, actorType: 3, roleScope: 4,
  roleStatus: 2, policySignal: 3, policyStatus: 3, matchLabel: 2, aiKind: 29, emailType: 54, emailCategory: 12, notificationType: 57, emailClass: 4,
  emailStatus: 5, filePurpose: 20, reportType: 3, reportPeriod: 3, legalDoc: 3, faqAudience: 3, taskType: 10,
  permission: 24, permissionGroup: 5,
  // Phase 11d (§3.23)
  interviewMode: 4, interviewStatus: 6, interviewOutcome: 4, recordingStatus: 5, documentKind: 6, documentRequestStatus: 2, messageKind: 3,
  // 2026-11-13 … 16: yearly billing, reviews, the blog, the newsletter and dark mode
  billingInterval: 2, reviewStatus: 3, blogStatus: 2, subscriberStatus: 3, theme: 2,
  // 2026-11-20: agencies
  ratePeriod: 2, exclusivity: 4, agreementStatus: 2, membershipStatus: 5, placementStatus: 5, ruleSource: 3,
}

describe('conventions', () => {
  it('reports health with the database up', async () => {
    const res = await api().get('/api/v1/health')
    assert.equal(res.status, 200)
    assert.deepEqual(res.body, { status: 'ok', db: 'up' })
  })

  it('answers unknown routes with a JSON 404', async () => {
    const res = await api().get('/api/v1/no-such-route')
    assert.equal(res.status, 404)
    assert.deepEqual(res.body, { error: { code: 'NOT_FOUND' } })
  })

  it('answers malformed JSON with VALIDATION_FAILED and no stack', async () => {
    const res = await api().post('/api/v1/auth/login').set('Content-Type', 'application/json').send('{"email":')
    assert.equal(res.status, 422)
    assert.deepEqual(res.body, { error: { code: 'VALIDATION_FAILED' } })
  })

  it('maps zod issues to field keys', async () => {
    const res = await api().post('/api/v1/auth/login').send({ email: 'not-an-email', portal: 'nowhere' })
    assert.equal(res.status, 422)
    assert.deepEqual(res.body.error.fields, { email: 'invalid', password: 'required', portal: 'invalid' })
  })
})

describe('GET /meta/config', () => {
  it('serves every §4.1 enum and the limits', async () => {
    const res = await api().get('/api/v1/meta/config')
    assert.equal(res.status, 200)
    for (const [name, count] of Object.entries(CATALOGUE)) {
      assert.equal(res.body.enums[name]?.length, count, `enum ${name}`)
    }
    assert.deepEqual(Object.keys(res.body.enums).sort(), Object.keys(CATALOGUE).sort())
    assert.deepEqual(res.body.limits.password, { min: 8, max: 128, maxBytes: 72 })
    assert.equal(res.body.limits.code.length, 6)
  })
})

// §1.3: the 23 server variables.
const SERVER_VARIABLES = [
  'NODE_ENV', 'PORT', 'CLIENT_ORIGIN', 'MONGODB_URI', 'JWT_SECRET', 'JWT_EXPIRES_IN', 'SMTP_HOST', 'SMTP_PORT',
  'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM', 'SEED_PASSWORD', 'SEED_ADMIN_EMAIL', 'UPLOAD_DIR', 'FILE_URL_SECRET',
  'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'OPENAI_API_KEY', 'OPENAI_MODEL', 'OPENAI_FAST_MODEL',
  'OPENAI_EMBEDDING_MODEL', 'OPENAI_TRANSCRIBE_MODEL', 'GOOGLE_PLACES_API_KEY',
]

describe('config/env.js', () => {
  for (const name of ['JWT_SECRET', 'GOOGLE_PLACES_API_KEY']) {
    it(`fails startup naming only the missing variable (${name})`, () => {
      const env = { ...process.env }
      delete env[name]
      const result = spawnSync(process.execPath, ['--input-type=module', '-e', "await import('./config/env.js')"], {
        cwd: new URL('..', import.meta.url),
        env,
        encoding: 'utf8',
      })
      assert.notEqual(result.status, 0)
      assert.ok(result.stderr.includes(`Missing or invalid environment variables: ${name}`), 'names the variable')
      const values = SERVER_VARIABLES.map((variable) => process.env[variable]).filter((value) => value && value.length >= 8)
      assert.ok(!values.some((value) => result.stderr.includes(value)), 'no environment value is printed')
    })
  }
})

describe('indexes (§4.3)', () => {
  const indexes = async (collection) => mongoose.connection.collection(collection).indexes()
  const find = (list, key) => list.find((index) => JSON.stringify(index.key) === JSON.stringify(key))

  it('creates the unique indexes', async () => {
    const unique = {
      users: { email: 1 },
      emailtokens: { tokenHash: 1 },
      countries: { code: 1 },
      plans: { key: 1 },
      permissions: { id: 1 },
      adminroles: { nameLower: 1 },
      jobruns: { name: 1 },
      legaldocuments: { doc: 1, version: 1, language: 1 },
      appconfigs: { key: 1 },
    }
    for (const [collection, key] of Object.entries(unique)) {
      assert.equal(find(await indexes(collection), key)?.unique, true, `${collection} ${JSON.stringify(key)}`)
    }
    const pendingKey = find(await indexes('scheduledtasks'), { key: 1 })
    assert.equal(pendingKey.unique, true)
    assert.deepEqual(pendingKey.partialFilterExpression, { status: 'pending' })
  })

  it('creates the TTL indexes on email tokens and codes', async () => {
    assert.equal(find(await indexes('emailtokens'), { expiresAt: 1 }).expireAfterSeconds, 7 * 24 * 3600)
    assert.equal(find(await indexes('verificationcodes'), { expiresAt: 1 }).expireAfterSeconds, 3600)
  })

  it('has no phone uniqueness (OD3)', async () => {
    assert.equal(find(await indexes('users'), { 'phone.e164': 1 }), undefined)
  })
})

describe('server i18n (§2.11)', () => {
  const shape = (node, prefix = '') =>
    Object.entries(node).flatMap(([key, value]) => {
      const path = `${prefix}${key}`
      if (Array.isArray(value)) return [`${path}[${value.length}]`]
      return typeof value === 'object' ? shape(value, `${path}.`) : [path]
    })

  for (const language of ['es', 'fr']) {
    it(`${language} has every en key`, () => {
      assert.deepEqual(shape(dictionaries[language]), shape(dictionaries.en))
    })
  }

  // Phase 11: the same {{placeholders}} in every language, so no parameter is lost in translation.
  const placeholders = (node, prefix = '') =>
    Object.entries(node).flatMap(([key, value]) => {
      if (value && typeof value === 'object') return placeholders(value, `${prefix}${key}.`)
      return [`${prefix}${key}:${[...String(value).matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1]).sort().join(',')}`]
    })
  for (const language of ['es', 'fr']) {
    it(`${language} keeps every en placeholder`, () => {
      assert.deepEqual(placeholders(dictionaries[language]), placeholders(dictionaries.en))
    })
  }

  // 2026-11-25: the audit CSV writes each event with these server texts; one missing key failed the whole export.
  it('has the audit sentence of every event type the admin screen shows, and a label for every audit category', () => {
    const keys = (node, prefix = '') => Object.entries(node).flatMap(([key, value]) => (value && typeof value === 'object' ? keys(value, `${prefix}${key}.`) : [`${prefix}${key}`]))
    for (const language of ENUMS.language) {
      const screen = JSON.parse(readFileSync(new URL(`../../client/src/i18n/locales/${language}/audit.json`, import.meta.url), 'utf8')).types
      const server = new Set(keys(dictionaries[language].audit))
      assert.deepEqual(keys(screen).filter((key) => !server.has(key)), [], `${language}: audit types without a server sentence`)
      for (const name of ['auditCategory', 'actorType']) assert.deepEqual(ENUMS[name].filter((value) => !dictionaries[language].labels[name]?.[value]), [], `${language}: labels.${name}`)
    }
  })

  it('renders every email type in every language, translated and with every parameter filled', () => {
    for (const type of ENUMS.emailType) {
      const names = new Set(JSON.stringify(dictionaries.en.email[type]).match(/\{\{\w+\}\}/g)?.map((name) => name.slice(2, -2)) ?? [])
      const params = { link: 'http://localhost/link', secondaryLink: 'http://localhost/second', ...(dictionaries.en.email[type].more && { moreLink: 'http://localhost/more' }), ...Object.fromEntries([...names].map((name) => [name, `[${name}]`])) }
      const english = renderEmail(type, 'en', params)
      for (const language of ENUMS.language) {
        const email = renderEmail(type, language, params)
        assert.ok(email.subject && email.html.includes(`lang="${language}"`), `${type} ${language}`)
        assert.ok(!/\{\{/.test(email.subject + email.text), `${type} ${language}: an unfilled placeholder`)
        for (const name of names) assert.ok(`${email.subject}\n${email.text}`.includes(`[${name}]`), `${type} ${language}: {{${name}}} is not shown`)
        if (language !== 'en') assert.notEqual(email.text, english.text, `${type} ${language} is not translated`)
      }
    }
  })

  it('has a client label for every enum key in en, es and fr (M-142)', () => {
    for (const language of ENUMS.language) {
      const labels = JSON.parse(readFileSync(new URL(`../../client/src/i18n/locales/${language}/enums.json`, import.meta.url), 'utf8'))
      const missing = Object.entries(ENUMS).flatMap(([name, keys]) =>
        keys.filter((key) => typeof key.split('.').reduce((node, part) => node?.[part], labels[name]) !== 'string').map((key) => `${name}.${key}`),
      )
      assert.deepEqual(missing, [], `${language} enums`)
    }
  })

  it('has a client message for every server error code in en, es and fr (M-143)', () => {
    for (const language of ENUMS.language) {
      const messages = JSON.parse(readFileSync(new URL(`../../client/src/i18n/locales/${language}/errors.json`, import.meta.url), 'utf8'))
      for (const code of Object.keys(ERROR_STATUS)) assert.equal(typeof messages[code], 'string', `${language} errors:${code}`)
    }
  })

  it('renders every Phase 1 template in every language', () => {
    const params = { name: 'Ana', link: 'http://localhost/x', secondaryLink: 'http://localhost/y', code: '123456' }
    for (const type of ['verify_email', 'already_registered', 'recruiter_email_code', 'password_reset']) {
      for (const language of ENUMS.language) {
        const email = renderEmail(type, language, params)
        assert.ok(email.subject && email.text.includes('Ana') && email.html.includes(`lang="${language}"`), `${type} ${language}`)
      }
    }
  })
})
