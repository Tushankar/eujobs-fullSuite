/*
 * Every field, size and count limit (§2.4). GET /meta/config serves this object, so client forms
 * never hard-code a limit. Later phases add their own entries.
 */
const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const MB = 1024 * 1024

export const LIMITS = {
  // M-006, U2
  password: { min: 8, max: 128, maxBytes: 72 },
  email: { max: 254 },
  // M-012, A: recruiter Part C
  fullName: { max: 100 },
  jobTitle: { max: 100 },
  // M-002 … M-004
  code: { length: 6, ttlMs: 10 * MINUTE, maxAttempts: 5, resendAfterMs: MINUTE, maxPerHour: 5 },
  // M-001, M-009, U21
  emailLink: { verifyTtlMs: 24 * HOUR, resetTtlMs: HOUR, inviteTtlMs: 72 * HOUR },
  // M-001, U36: verification and "already registered" emails per address
  verifyEmailSends: { perMinute: 1, perDay: 5 },
  // M-008, U1
  rateLimits: {
    failedLoginsPerEmail: { windowMs: 15 * MINUTE, limit: 5 },
    loginsPerIp: { windowMs: 15 * MINUTE, limit: 20 },
    forgotPasswordPerEmail: { windowMs: HOUR, limit: 5 },
    signUpsPerIp: { windowMs: HOUR, limit: 10 },
    // 2026-11-18: sign-in code, resend and 2FA setup requests
    loginStepsPerIp: { windowMs: 15 * MINUTE, limit: 30 },
    // perf 2026-11-24: the public verification-email resend (each address also has verifyEmailSends) and the landing reads
    verifyResendPerIp: { windowMs: 15 * MINUTE, limit: 20 },
    landingPerIp: { windowMs: MINUTE, limit: 120 },
  },
  // OD9, OQ-6c
  nonCriticalEmailsPer24h: 400,
  // §3.2, M-018 … M-025, M-031, P3-D3 … P3-D6
  profile: {
    headline: { max: 60 },
    about: { min: 20, max: 600 },
    yearsExperience: { min: 0, max: 50 },
    skills: { min: 1, max: 12, itemMax: 30 },
    entryText: { max: 100 },
    description: { max: 1000 },
    workHistory: { max: 20 },
    education: { max: 20 },
    languages: { max: 20 },
    certificates: { max: 20 },
    salary: { min: 1, max: 100_000_000 },
    url: { max: 300 },
    // One entry per country or the EU group (worldwide since 2026-11-16).
    rightToWork: { max: 10 },
  },
  // M-031, U18, P3-D7
  cv: { maxVersions: 20, minReadableChars: 50 },
  // M-166
  verificationReason: { max: 300 },
  // P4-Q3: onboarding step 2 and the Company page
  company: {
    name: { min: 2, max: 120 },
    industry: { min: 2, max: 80 },
    website: { max: 300 },
    businessEmail: { max: 254 },
    businessAddress: { min: 5, max: 300 },
    registrationDetails: { max: 200 },
    description: { min: 20, max: 3000 },
  },
  // M-165, P4-D4
  accountDecisionReason: { max: 300 },
  // M-033, U26, P4-D6
  job: {
    title: { min: 3, max: 120 },
    brief: { min: 40, max: 5000 },
    responsibilities: { max: 20, itemMax: 300 },
    requiredSkills: { min: 1, max: 20, itemMax: 50 },
    preferredSkills: { max: 20, itemMax: 50 },
    experienceYears: { min: 0, max: 50 },
    salary: { min: 0, max: 100_000_000 },
    languages: { max: 10 },
    // OQ-6i, worldwide since 2026-11-16: a remote job's eligible countries (none = open worldwide).
    remoteCountries: { max: 60 },
    // 2026-11-20: agency jobs (pay rate in minor units like salary; hours per week, empty = full time 40 / part time 20)
    agency: { rate: { min: 1, max: 100_000_000 }, hoursPerWeek: { min: 1, max: 80 }, defaultHours: { full_time: 40, part_time: 20, contract: 40, internship: 40 } },
  },
  // 2026-11-20: an agency's client list
  agencyClient: { max: 500 },
  // 2026-11-20: contract rules (days and hours) and the clause quoted for each; AI reads at most `textChars` of a contract
  contractRules: { noticeDays: { max: 365 }, coolingOffDays: { max: 730 }, maxWeeklyHours: { min: 1, max: 80 }, clause: { max: 1000 }, textChars: 60_000 },
  // M-073, M-072, M-091, OD14
  application: { coverNote: { max: 2000 } },
  pipeline: { stages: { min: 2, max: 12 }, stageName: { min: 1, max: 24 } },
  applicationEmail: { statusDelayMs: 10 * MINUTE, newApplicationsWindowMs: HOUR },
  // M-086, M-089, U13
  // replySuggestions: the latest messages (each cut to `chars`) the suggested replies read, how many come back, and how
  // much of the job (brief, responsibilities) or of the company's open roles goes with them.
  message: { body: { max: 2000 }, replySuggestions: { messages: 4, chars: 600, count: 3, briefChars: 400, responsibilities: 4, openRoles: 5 } },
  messageEmail: { unreadDelayMs: 15 * MINUTE, perConversationMs: HOUR },
  // P11b-Q2, Q5: the bell lists the latest 10; the Notifications page 20 a page; kept 90 days
  notifications: { latest: 10, pageSize: 20, retentionDays: 90 },
  // M-031, §3.6
  // digestItems: a digest lists at most this many jobs, then "See all" (owner change to P7-C4)
  jobAlert: { max: 10, name: { max: 80 }, keywords: { max: 120 }, digestItems: 20 },
  // M-080, M-029
  note: { max: 5000 },
  cvRequestDetails: { max: 1000 },
  // §3.9, M-102, M-104, U16, A: admin §9.1, P8-C1: the course builder. Lesson duration in seconds (1 s to 600 min).
  course: {
    title: { min: 3, max: 80 },
    category: { min: 2, max: 40 },
    summary: { min: 20, max: 300 },
    about: { min: 20, max: 1000 },
    tagline: { max: 120 },
    designedFor: { max: 200 },
    outcomes: { min: 1, max: 6, itemMax: 200 },
    skillTags: { min: 1, max: 10, itemMax: 50 },
    amountMinor: { min: 1, max: 99_999_999 },
    lessons: { min: 1, max: 60 },
    lessonTitle: { min: 3, max: 120 },
    lessonText: { max: 50_000 },
    lessonUrl: { max: 2048 },
    durationSec: { min: 1, max: 36_000 },
    quiz: { questions: { min: 1, max: 50 }, text: { min: 5, max: 500 }, options: { min: 2, max: 6 }, option: { max: 200 } },
    passMark: { min: 1, max: 100, default: 70 },
  },
  // U15: video heartbeats every 15 s; credit min(Δwall, 15 s) × min(rate, 2) when the position advanced without a
  // seek (the position may run ahead of the credit by `seekToleranceSec` for timer jitter); complete at 90 %.
  lessonProgress: { heartbeatSec: 15, maxRate: 2, seekToleranceSec: 2, completeShare: 0.9 },
  // M-105, U17, C18: the certificate code is EUJ- and 8 characters (old LWM- codes still verify); a revoke needs a reason (the moderation limit)
  certificate: { revokeReason: { min: 1, max: 300 }, verifyPerIp: { windowMs: MINUTE, limit: 30 } },
  // OQ-3: For-you jobs read for candidate gap skills; recruiter suggestions shown
  suggestions: { forYouJobs: 10, recruiterCourses: 3 },
  // M-185, §2.6: types are extensions; sizes in bytes. `toDisk` streams the upload to disk instead of memory.
  uploads: {
    photo: { types: ['jpg', 'png', 'webp'], maxBytes: 5 * MB },
    cv: { types: ['pdf', 'docx'], maxBytes: 10 * MB },
    evidence: { types: ['pdf', 'jpg', 'png'], maxBytes: 10 * MB },
    certificate_file: { types: ['pdf', 'jpg', 'png'], maxBytes: 10 * MB },
    kyc: { types: ['pdf', 'jpg', 'png'], maxBytes: 10 * MB },
    company_logo: { types: ['png', 'jpg', 'svg'], maxBytes: 2 * MB },
    // M-102, M-107
    course_cover: { types: ['jpg', 'png', 'webp'], maxBytes: 5 * MB },
    lesson_video: { types: ['mp4', 'webm'], maxBytes: 500 * MB, toDisk: true },
    lesson_document: { types: ['pdf'], maxBytes: 50 * MB, toDisk: true },
    // M-182
    report_voice: { types: ['mp3', 'm4a', 'wav', 'webm', 'ogg'], maxBytes: 25 * MB, toDisk: true },
    // 2026-11-17: the candidate's voice profile (up to 3 minutes), transcribed and deleted, never stored
    // 3 minutes at the recorder's 32 kb/s is about 0.7 MB (Safari's MP4 about 1.4 MB): the cap bounds the length server-side.
    voice_profile: { types: ['mp3', 'm4a', 'mp4', 'wav', 'webm', 'ogg'], maxBytes: 3 * MB, toDisk: true },
    // §3.23 (P11d-Q7): the candidate's files in a request card and the recruiter's attachment
    document_request: { types: ['pdf', 'jpg', 'png'], maxBytes: 10 * MB },
    document_attachment: { types: ['pdf', 'jpg', 'png'], maxBytes: 10 * MB },
    // 2026-11-13: blog post covers
    blog_cover: { types: ['jpg', 'png', 'webp'], maxBytes: 5 * MB },
    // 2026-11-20: agencies
    client_logo: { types: ['png', 'jpg', 'svg'], maxBytes: 2 * MB },
    agency_contract: { types: ['pdf'], maxBytes: 10 * MB },
    agency_agreement: { types: ['pdf'], maxBytes: 10 * MB },
  },
  // §3.23, P11d-Q3 … Q26: slots 2–3, each pickable until `pickCutoffMs` before its start; join from `joinEarlyMs` before
  // the start until `joinLateMs` after the end; reminders 24 h and 1 h before; signaling tickets live 2 minutes; the audio
  // of one interview stays under the transcription upload limit (25 MB); documents and notes go 6 months after the close.
  interviews: {
    slots: { min: 2, max: 3 },
    // P11d-Q3: the lengths a slot can have, in minutes
    minutes: [30, 45, 60],
    pickCutoffMs: HOUR,
    joinEarlyMs: 10 * MINUTE,
    joinLateMs: 30 * MINUTE,
    // 2026-12-02 (owner): and at the start time itself ("starting now", with Join now)
    reminderHours: [24, 1, 0],
    // "is waiting for you in the call" goes out again to the same person only after this long
    waitingRenotifyMs: 10 * MINUTE,
    // both left the call and nobody came back this long → "interview finished" (record the outcome / next step)
    finishedGraceMs: 2 * MINUTE,
    ticketTtlMs: 2 * MINUTE,
    connectTimeoutMs: 20_000,
    chunkMaxBytes: 2 * MB,
    audioMaxBytes: 24 * MB,
    note: { max: 500 },
    reason: { max: 500 },
    feedback: { max: 2000 },
    address: { max: 300 },
    link: { max: 300 },
    retentionMonths: 6,
    upcoming: 10,
  },
  documentRequest: { items: { min: 1, max: 6 }, otherLabel: { max: 60 }, note: { max: 500 }, declineNote: { max: 300 } },
  // M-164, U20, OQ-1: content reports; M-167: the decision reason uses the moderation limit
  report: { details: { max: 500 }, perDay: 10, excerptEarlier: 5 },
  moderationReason: { max: 300 },
  // M-181 … M-183: the report brief
  reportBrief: { max: 500 },
  // U39: images, PDFs and CVs; video 6 hours
  signedUrlTtlMs: 15 * MINUTE,
  videoUrlTtlMs: 6 * HOUR,
  // G-1, §2.16
  places: {
    input: { min: 2, max: 60 },
    perUser: { autocomplete: { windowMs: MINUTE, limit: 60 }, details: { windowMs: MINUTE, limit: 30 } },
    // The public "Use my current location" of the job search (owner 2026-11-16).
    nearPerIp: { windowMs: MINUTE, limit: 10 },
    cache: { autocompleteTtlMs: 10 * MINUTE, detailsTtlMs: 24 * HOUR, maxEntries: 1000 },
  },
  // OD13, U3: counted generations per user and UTC day. U6: embedding input ≈ 8,000 tokens at 4 characters a token.
  // skillNamesTimeoutMs: the standard-name lookup on a skills save (lib/ai.js addStandardNames) gives up after this.
  // 2026-11-17: `usage` holds the defaults of the admin's Usage settings (AppConfig 'aiUsage'): the daily cap per paid
  // plan and billing interval (yearly gets more), the per-minute burst, the daily new skill-name lookups, and the ranges
  // the admin may set. Budgets alert at `alertAt` shares and pause the provider at 100 %.
  ai: {
    // 2026-11-17 (phase 2): the AI shortlist reads at most `candidates` new applicants and returns `size`; the recruiter's
    // notes for a draft are at most `notes` characters.
    shortlist: { candidates: 30, size: 10 },
    notes: { max: 600 },
    // Phase 3: the voice profile records at most `maxSeconds`; a transcript shorter than `minTranscriptChars` is too short.
    voice: { maxSeconds: 180, minTranscriptChars: 40, maxTranscriptChars: 6000 },
    embeddingMaxChars: 32_000,
    skillNamesTimeoutMs: 8_000,
    usage: {
      caps: { plus: { month: 40, year: 60 }, recruiter_plus: { month: 80, year: 120 }, agency_plus: { month: 80, year: 120 } },
      // The expensive (main-model, often uncached) features also have their own daily limit per user; each use still
      // counts once toward the cap above.
      featureLimits: { cv_draft: 5, cv_snapshot: 5 },
      // Weighted credits (owner 2026-11-17): what one text of a kind takes from the daily credits; kinds not listed
      // take 1. The main-model features cost about 20× a fast one, the voice profile about 7×.
      creditCosts: { cv_snapshot: 5, cv_draft: 5, interview_notes: 5, voice_profile: 3, contract_rules: 5 },
      creditCostMax: 50,
      burstPerMinute: 10,
      skillNamesPerDay: 100,
      capRange: { min: 1, max: 10_000 },
      burstRange: { min: 1, max: 600 },
      budgetMax: 1_000_000,
      priceMax: 10_000,
      alertAt: [0.8, 1],
      topUsers: 20,
    },
  },
  // U5, M-047: the default policy; M-049 and A: admin §1.19: policy fields
  matching: {
    weights: { sim: 0.6, skill: 0.4 },
    thresholds: { strong: 75, good: 50 },
    cosFloor: 0.2,
    cosCeiling: 0.6,
    locationCap: 49,
    policyName: { min: 3, max: 60 },
    policyDescription: { min: 20, max: 500 },
    oversightCandidates: 4,
  },
  // M-157, M-158, A: admin §2.2; department is a descriptive label (P10-C1)
  adminRole: { name: { min: 2, max: 40 }, description: { max: 240 }, department: { max: 60 } },
  // 2026-11-13: the landing page's moderated reviews, the blog and the newsletter double opt-in
  review: { text: { min: 20, max: 400 }, landing: 6 },
  blog: { title: { min: 5, max: 120 }, excerpt: { min: 20, max: 300 }, body: { min: 50, max: 50_000 }, landing: 3, pageSize: 9 },
  // 2026-11-24: job sectors (admin › Website › Sectors): a name per language, at most `max` sectors.
  // `picks`: how many sectors a job alert or a candidate's preferred sectors hold.
  sector: { name: { min: 2, max: 60 }, max: 60, picks: 5 },
  // 2026-11-24: sector sites (admin › Website › Sites): the domain, the hero's first line and its intro per language.
  site: { host: { max: 100 }, title: { max: 60 }, text: { max: 300 } },
  // 2026-12-07: the form's emails (confirm, already subscribed) skip the non-critical cap, so they have their own: 3 a
  // day per address, 150 a day in all (Gmail SMTP allows about 500), and a DNS check that the domain takes mail. The
  // same address sent again gets nothing for 10 minutes; the Resend link waits 1 minute.
  newsletter: {
    perIp: { windowMs: HOUR, limit: 10 },
    confirmTtlMs: 7 * 24 * HOUR,
    mailsPerAddressPer24h: 3,
    mailsPer24h: 150,
    repeatQuietMs: 10 * MINUTE,
    resendQuietMs: MINUTE,
    tokensKept: 5,
    dnsTimeoutMs: 3000,
  },
  // 2026-11-19: newsletter issues. One batch of mail a minute (Gmail SMTP allows about 500 a day, Workspace 2000).
  newsletterIssue: {
    subject: { max: 120 },
    intro: { max: 1500 },
    maxJobs: 10,
    maxPosts: 5,
    defaultJobs: 5,
    defaultPosts: 3,
    optionJobs: 40,
    optionPosts: 20,
    batchSize: 100,
    batchPauseMs: MINUTE,
  },
  // 2026-12-03 (owner): every list pages. Tables offer `sizes` rows per page; feeds add `feed` per "Show more".
  // Rows that need joins to filter are cached `rowCacheMs` at most (writes clear them sooner).
  // Polled lists (inbox, chat thread) and the admin user page's sub-lists grow a `limit` instead, up to `maxLimit`;
  // a thread loads `thread` earlier messages at a time.
  pages: { pageSize: 20, sizes: [10, 20, 50, 100], maxPageSize: 100, feed: 12, thread: 50, maxLimit: 1000, rowCacheMs: 60_000 },
}
