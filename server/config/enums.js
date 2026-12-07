/*
 * The key catalogue (BACKEND_PLAN §4.1, M-142): the only place enum keys are defined.
 * Keys are stored in the database and translated by the client; GET /meta/config serves them.
 */

/** Email type → class (§2.8, §3.17). */
export const EMAIL_TYPES = {
  verify_email: 'critical',
  already_registered: 'critical',
  recruiter_email_code: 'critical',
  password_reset: 'critical',
  admin_invite: 'critical',
  // 2026-11-18: a sign-in from a device the account has not used before
  new_device_sign_in: 'critical',
  // 2026-11-18: the sign-in code for a browser the account has not verified
  login_code: 'critical',
  recruiter_approved: 'decision',
  recruiter_rejected: 'decision',
  recruiter_suspended: 'decision',
  verification_approved: 'decision',
  verification_rejected: 'decision',
  content_restricted: 'decision',
  content_restriction_lifted: 'decision',
  certificate_issued: 'decision',
  renewal_failed: 'decision',
  plan_ended: 'decision',
  recruiter_plan_ended: 'decision',
  // 2026-11-13: the plan's lifecycle (welcome, receipts, cancellation, switches, the yearly reminder)
  plan_started: 'decision',
  renewal_receipt: 'decision',
  payment_recovered: 'decision',
  plan_cancel_scheduled: 'decision',
  plan_resumed: 'decision',
  plan_changed: 'decision',
  plan_change_scheduled: 'decision',
  renewal_reminder: 'decision',
  alert_instant: 'non_critical',
  alert_daily: 'non_critical',
  alert_weekly: 'non_critical',
  application_status: 'non_critical',
  application_rejected: 'non_critical',
  new_message: 'non_critical',
  new_applications: 'non_critical',
  cv_request: 'non_critical',
  admin_account_review: 'non_critical',
  admin_verification_submitted: 'non_critical',
  admin_content_report: 'non_critical',
  admin_renewal_failed: 'non_critical',
  admin_joined: 'non_critical',
  // 2026-11-17: an OpenAI or Places budget alert (80 %, 100 %) always goes out
  admin_ai_budget: 'decision',
  // §3.23: invitations and changes are always sent; reminders and "documents received" follow the Interviews switch
  interview_invitation: 'decision',
  interview_rescheduled: 'decision',
  interview_confirmed: 'decision',
  interview_cancelled: 'decision',
  // P12-Q9: the recruiter's notice that an open interview ended with the candidate's erasure
  interview_candidate_deleted: 'decision',
  interview_other_times: 'decision',
  interview_reschedule_request: 'decision',
  interview_reminder: 'non_critical',
  // 2026-12-02 (owner): the call is starting, the other side is waiting in it, or someone never joined
  interview_starting: 'non_critical',
  interview_waiting: 'non_critical',
  interview_missed: 'non_critical',
  interview_finished: 'non_critical',
  interview_notes: 'non_critical',
  document_request: 'decision',
  documents_received: 'non_critical',
  // 2026-11-13: the newsletter's double opt-in (EU), sent to an address that may have no account
  newsletter_confirm: 'critical',
  // 2026-12-07: the form was filled in with an address that is already confirmed (so "check your inbox" is never a lie)
  newsletter_already: 'critical',
  // 2026-11-19: a newsletter issue to the confirmed subscribers; own class, so the daily cap of account mail never blocks it
  newsletter_issue: 'newsletter',
  // 2026-11-20: what happens on an agency's books and placements (one email per event, with its summary)
  agency_update: 'non_critical',
}

/** The email switch (category) of each non-critical type (P11b-Q12); critical and decision emails have none. */
export const EMAIL_CATEGORY = {
  application_status: 'applications',
  application_rejected: 'applications',
  new_message: 'messages',
  cv_request: 'cv_requests',
  alert_instant: 'job_alerts',
  alert_daily: 'job_alerts',
  alert_weekly: 'job_alerts',
  new_applications: 'new_applications',
  admin_account_review: 'account_reviews',
  admin_verification_submitted: 'verification',
  admin_content_report: 'content_reports',
  admin_renewal_failed: 'failed_renewals',
  admin_joined: 'admin_joined',
  interview_reminder: 'interviews',
  interview_starting: 'interviews',
  interview_waiting: 'interviews',
  interview_missed: 'interviews',
  interview_finished: 'interviews',
  interview_notes: 'interviews',
  documents_received: 'interviews',
  agency_update: 'agency_updates',
}

/** The email switches each role sees in Settings → Notifications, in this order (P11b-Q3, Q12). */
export const EMAIL_CATEGORIES = {
  candidate: ['applications', 'messages', 'cv_requests', 'job_alerts', 'interviews', 'agency_updates'],
  recruiter: ['new_applications', 'messages', 'interviews'],
  agency: ['new_applications', 'messages', 'interviews', 'agency_updates'],
  admin: ['account_reviews', 'verification', 'content_reports', 'failed_renewals', 'admin_joined'],
}

/**
 * In-app notification types (P11b-Q1): the sidebar item (nav key) that counts them, per role (null: the bell only),
 * and for admin types the permission that sees them (P11b-Q12) and the email they send at once (P11b-Q4).
 */
export const NOTIFICATION_TYPES = {
  application_status: { sections: { candidate: 'applications' } },
  message: { sections: { candidate: 'messages', recruiter: 'messages' } },
  cv_request: { sections: { candidate: 'cvVersions' } },
  verification_decided: { sections: { candidate: 'verification' } },
  job_alert: { sections: { candidate: 'jobAlerts' } },
  payment_paid: { sections: { candidate: null, recruiter: null } },
  renewal_failed: { sections: { candidate: null, recruiter: null } },
  plan_ended: { sections: { candidate: null, recruiter: null } },
  // 2026-11-13: plan lifecycle (Billing)
  payment_recovered: { sections: { candidate: null, recruiter: null } },
  plan_cancel_scheduled: { sections: { candidate: null, recruiter: null } },
  plan_resumed: { sections: { candidate: null, recruiter: null } },
  plan_changed: { sections: { candidate: null, recruiter: null } },
  plan_change_scheduled: { sections: { candidate: null, recruiter: null } },
  renewal_reminder: { sections: { candidate: null, recruiter: null } },
  course_purchased: { sections: { candidate: 'learning' } },
  certificate_issued: { sections: { candidate: 'learning', recruiter: 'recruiterLearning' } },
  content_restricted: { sections: { candidate: 'myProfile', recruiter: 'jobs' } },
  content_lifted: { sections: { candidate: 'myProfile', recruiter: 'jobs' } },
  account_decided: { sections: { recruiter: 'overview' } },
  application_new: { sections: { recruiter: 'applications' } },
  application_withdrawn: { sections: { recruiter: 'applications' } },
  cv_request_decided: { sections: { recruiter: 'findCandidates' } },
  // §3.23: interviews and document requests open their card in the thread
  interview_offered: { sections: { candidate: 'applications' } },
  interview_confirmed: { sections: { candidate: 'applications', recruiter: 'applications' } },
  interview_cancelled: { sections: { candidate: 'applications' } },
  interview_candidate_deleted: { sections: { recruiter: 'applications' } },
  interview_other_times: { sections: { recruiter: 'applications' } },
  interview_reschedule_requested: { sections: { recruiter: 'applications' } },
  interview_expired: { sections: { recruiter: 'applications' } },
  interview_reminder: { sections: { candidate: 'applications', recruiter: 'applications' } },
  interview_notes_ready: { sections: { candidate: 'applications', recruiter: 'applications' } },
  interview_starting: { sections: { candidate: 'applications', recruiter: 'applications' } },
  interview_waiting: { sections: { candidate: 'applications', recruiter: 'applications' } },
  interview_missed: { sections: { candidate: 'applications', recruiter: 'applications' } },
  interview_finished: { sections: { candidate: 'applications', recruiter: 'applications' } },
  document_requested: { sections: { candidate: 'applications' } },
  document_answered: { sections: { recruiter: 'applications' } },
  documents_received: { sections: { recruiter: 'applications' } },
  admin_account_review: { sections: { admin: 'moderation' }, permission: 'moderation.manage', email: 'admin_account_review' },
  admin_verification_submitted: { sections: { admin: 'moderation' }, permission: 'moderation.manage', email: 'admin_verification_submitted' },
  admin_content_report: { sections: { admin: 'moderation' }, permission: 'moderation.manage', email: 'admin_content_report' },
  admin_renewal_failed: { sections: { admin: 'payments' }, permission: 'finance.view', email: 'admin_renewal_failed' },
  admin_joined: { sections: { admin: 'accessManagement' }, permission: 'roles.view', email: 'admin_joined' },
  admin_ai_budget: { sections: { admin: 'aiMatching' }, permission: 'ai.manage', email: 'admin_ai_budget' },
  // 2026-11-20: agencies (the hiring side's sections; only agencies get these)
  agency_join_requested: { sections: { recruiter: 'talent' } },
  agency_member_agreed: { sections: { recruiter: 'talent' } },
  agency_member_left: { sections: { recruiter: 'talent' } },
  placement_offer_answered: { sections: { recruiter: 'placements' } },
  placement_notice_given: { sections: { recruiter: 'placements' } },
  // 2026-12-04: the candidate withdrew from a placement before it started
  placement_withdrawn: { sections: { recruiter: 'placements' } },
  // Phase 6 (2026-11-23): 7 days before a placement ends, with the jobs that fit the person next
  placement_ending_soon: { sections: { recruiter: 'placements' } },
  // 2026-11-20 (phase 5): the candidate's agencies and placements (sidebar Agencies)
  agency_invited: { sections: { candidate: 'agencies' } },
  agency_request_accepted: { sections: { candidate: 'agencies' } },
  agency_membership_declined: { sections: { candidate: 'agencies' } },
  agency_removed: { sections: { candidate: 'agencies' } },
  agency_agreement_updated: { sections: { candidate: 'agencies' } },
  placement_confirmed: { sections: { candidate: 'agencies' } },
  placement_ended_early: { sections: { candidate: 'agencies' } },
  placement_offered: { sections: { candidate: 'agencies' } },
  placement_offer_withdrawn: { sections: { candidate: 'agencies' } },
  placement_starts_soon: { sections: { candidate: 'agencies' } },
  placement_ends_soon: { sections: { candidate: 'agencies' } },
}

/** Admin permission catalogue (§3.13, M-156) in matrix order; groups follow Figma (owner answer P1-Q1). */
export const PERMISSIONS = [
  { id: 'users.view', group: 'people' },
  { id: 'users.add', group: 'people' },
  { id: 'users.deactivate', group: 'people' },
  { id: 'roles.view', group: 'roles' },
  { id: 'roles.create', group: 'roles' },
  { id: 'roles.edit', group: 'roles' },
  { id: 'roles.archive', group: 'roles' },
  { id: 'roles.assign', group: 'roles' },
  { id: 'candidates.view', group: 'recruitment' },
  { id: 'jobs.view', group: 'recruitment' },
  { id: 'finance.view', group: 'finance' },
  // 2026-11-13: plan names, features and prices (admin › Payments › Plans)
  { id: 'finance.manage', group: 'finance' },
  { id: 'reports.view', group: 'finance' },
  { id: 'reports.export', group: 'finance' },
  { id: 'dashboard.view', group: 'finance' },
  { id: 'moderation.manage', group: 'governance' },
  { id: 'audit.view', group: 'governance' },
  { id: 'learning.manage', group: 'governance' },
  { id: 'documents.view', group: 'governance' },
  { id: 'learning.view', group: 'governance' },
  { id: 'ai.view', group: 'governance' },
  { id: 'ai.manage', group: 'governance' },
  // 2026-11-13: the public website's blog and newsletter subscribers (admin › Website)
  { id: 'content.view', group: 'governance' },
  { id: 'content.manage', group: 'governance' },
]

/*
 * 2026-11-20: agencies (their own role) use every hiring tool recruiters have. Records shared by both keep 'recruiter'
 * as the hiring side's key (conversation sides, interview consent, notification sections, course audience).
 */
export const HIRING_ROLES = ['recruiter', 'agency']
export const isHiring = (role) => HIRING_ROLES.includes(role)
export const sideOf = (role) => (isHiring(role) ? 'recruiter' : role)

/*
 * 2026-11-30 (owner): the languages the public site offers (picker, landing, CMS, blog, legal, plans): the 24 official EU
 * languages and the major world ones, most used first. Only these can be AI-translated, which caps the cost.
 */
export const SITE_LANGUAGES = [
  'en', 'es', 'fr', 'de', 'it', 'pt', 'nl', 'pl', 'ro', 'uk', 'ar', 'zh', 'hi', 'tr', 'ru', 'ja', 'ko', 'id', 'vi', 'bn', 'ur', 'th', 'ms', 'sw',
  'bg', 'cs', 'da', 'el', 'et', 'fi', 'ga', 'hr', 'hu', 'lt', 'lv', 'mt', 'sk', 'sl', 'sv',
]

export const ENUMS = {
  role: ['candidate', 'recruiter', 'admin', 'agency'],
  userStatus: ['unverified', 'onboarding', 'pending_review', 'active', 'rejected', 'suspended', 'invited'],
  language: ['en', 'es', 'fr'],
  // Owner 2026-11-16: the colour theme an account picked (light is the default when none is saved).
  theme: ['light', 'dark'],
  workPreference: ['remote', 'hybrid', 'on_site'],
  // 2026-11-24: 'volunteer' (unpaid, no salary; company jobs only).
  employmentType: ['full_time', 'part_time', 'contract', 'internship', 'volunteer'],
  jobLevel: ['junior', 'mid', 'senior', 'lead'],
  // M-040: also the tab and sort order
  jobStatus: ['published', 'paused', 'draft', 'closed'],
  salaryPeriod: ['year', 'month'],
  // 2026-11-20: an agency job's pay rate
  ratePeriod: ['hour', 'day'],
  // 2026-11-20 (agencies): what a contract allows during an assignment, an agreement's state and a candidate's place on
  // an agency's books
  exclusivity: ['no_other_work', 'no_other_agency_work', 'no_same_client', 'free'],
  agreementStatus: ['draft', 'published'],
  membershipStatus: ['requested', 'awaiting_agreement', 'active', 'declined', 'ended'],
  // A placement: a re-hire offer waiting for the candidate, or confirmed (its dates say upcoming, running or over)
  placementStatus: ['offered', 'confirmed', 'declined', 'withdrawn', 'cancelled'],
  // Where a placement rule comes from: the job's contract, the agreement the candidate agreed to, or the default
  ruleSource: ['contract', 'agreement', 'default'],
  companySize: ['1_10', '11_50', '51_200', '201_500', '501_1000', '1000_plus'],
  availability: ['available_now', 'within_2_weeks', 'within_1_month', 'open_to_opportunities', 'not_looking'],
  languageLevel: ['a1', 'a2', 'b1', 'b2', 'c1', 'c2', 'native'],
  // Right-to-work groups (worldwide since 2026-11-16): an entry is one of these or a country code (config/regions.js).
  rtwRegion: ['EU'],
  rtwStatus: ['citizen_settled', 'visa_permit', 'needs_sponsorship'],
  verificationCategory: ['identity', 'academic', 'employment', 'right_to_work', 'certificate'],
  evidenceType: [
    'passport',
    'driving_licence',
    'national_id',
    'degree_certificate',
    'diploma',
    'transcript',
    'employment_letter',
    'contract_page',
    'verified_reference',
  ],
  verificationStatus: ['in_review', 'approved', 'rejected'],
  kycDocType: ['identity', 'registration', 'authorization'],
  applicationStatus: ['applied', 'under_review', 'interview', 'offer', 'hired', 'not_selected', 'withdrawn'],
  stageCategory: ['applied', 'screening', 'shortlisted', 'interview', 'offer', 'hired'],
  stageTone: ['neutral', 'primary', 'success'],
  alertFrequency: ['instant', 'daily', 'weekly'],
  cvRequestReason: ['verify_employment', 'earlier_role_cv', 'compliance', 'other'],
  cvRequestStatus: ['pending', 'approved', 'declined'],
  activityType: [
    'applied',
    'withdrawn',
    'stage_changed',
    'rejected',
    'shortlisted',
    'unshortlisted',
    'note_added',
    'note_updated',
    'outreach',
    'message_reply',
    'cv_request',
    'cv_request_decided',
    'cv_updated',
    'cv_download',
    'interview_confirmed',
    'interview_cancelled',
    'interview_outcome',
    'document_request',
    'documents_received',
  ],
  // §3.23
  interviewMode: ['video', 'phone', 'in_person', 'link'],
  interviewStatus: ['offered', 'other_times', 'confirmed', 'cancelled', 'expired', 'completed'],
  interviewOutcome: ['offer', 'another_round', 'not_selected', 'did_not_attend'],
  recordingStatus: ['off', 'recording', 'processing', 'ready', 'failed'],
  documentKind: ['id', 'right_to_work', 'degree', 'references', 'signed_offer', 'other'],
  documentRequestStatus: ['open', 'complete'],
  messageKind: ['text', 'interview', 'document_request'],
  planKey: ['free', 'plus', 'recruiter_free', 'recruiter_plus', 'agency_free', 'agency_plus'],
  // 2026-11-13: paid plans bill monthly or yearly
  billingInterval: ['month', 'year'],
  // Plus (candidates): apply, message_send, job_alerts, ai. Recruiter Plus (§3.22): jobs_unlimited, discovery, outreach, ai,
  // interviews (§3.23: scheduling, AI interview notes, document requests).
  entitlement: ['apply', 'message_send', 'job_alerts', 'ai', 'jobs_unlimited', 'discovery', 'outreach', 'interviews'],
  paymentKind: ['course', 'subscription'],
  paymentStatus: ['paid', 'failed', 'refunded'],
  paymentSource: ['stripe', 'seed'],
  courseAudience: ['candidate', 'recruiter'],
  courseLevel: ['foundation', 'intermediate', 'advanced'],
  courseStatus: ['draft', 'published', 'unpublished'],
  lessonType: ['video', 'text', 'document', 'link'],
  questionType: ['single', 'multiple'],
  certificateStatus: ['valid', 'revoked', 'no_longer_valid'],
  reportTargetType: ['job', 'candidate_profile', 'company', 'message'],
  reportReason: ['spam', 'scam_or_fraud', 'discriminatory', 'offensive', 'misleading', 'other'],
  caseStatus: ['open', 'dismissed', 'restricted'],
  accountDecision: ['approved', 'rejected', 'suspended'],
  auditCategory: ['workspace', 'policy', 'moderation', 'reports', 'access', 'learning', 'payments', 'jobs', 'content'],
  actorType: ['admin', 'user', 'system'],
  roleScope: ['organization', 'department', 'finance_department', 'team'],
  roleStatus: ['active', 'archived'],
  policySignal: ['skills', 'experience', 'location'],
  policyStatus: ['draft', 'active', 'archived'],
  matchLabel: ['strong', 'good'],
  aiKind: [
    'job_summary',
    'match_explanation',
    'insights',
    'translation',
    'profile_summary',
    'cv_snapshot',
    'cv_draft',
    'policy_suggestion',
    'report_summary',
    'skill_name',
    'reply_suggestions',
    'interview_notes',
    // 2026-11-17 (phase 2): recruiter drafts
    'job_draft',
    'company_description',
    'applicant_shortlist',
    'message_draft',
    // 2026-11-17 (phase 3): candidate drafts
    'cover_note',
    'job_alert_draft',
    'profile_text',
    'interview_prep',
    'voice_profile',
    // 2026-11-17 (phase 4): admin helpers (never counted toward credits)
    'course_details',
    'quiz_questions',
    'report_triage',
    'blog_draft',
    'account_review_summary',
    // 2026-11-20: an agency contract's rules
    'contract_rules',
    // 2026-11-23 (phase 6): the reasons beside an agency's on-books talent ranked for a job
    'talent_ranking',
    // Homepage CMS translations (cached per key & source hash)
    'homepage_translation',
  ],
  emailType: Object.keys(EMAIL_TYPES),
  emailCategory: [...new Set(Object.values(EMAIL_CATEGORY))],
  notificationType: Object.keys(NOTIFICATION_TYPES),
  emailClass: ['critical', 'decision', 'non_critical', 'newsletter'],
  emailStatus: ['sent', 'failed', 'suppressed_reserved', 'skipped_toggle', 'skipped_cap'],
  filePurpose: [
    'photo',
    'cv',
    'evidence',
    'kyc',
    'certificate_file',
    'company_logo',
    'course_cover',
    'lesson_video',
    'lesson_document',
    'report_voice',
    'certificate_pdf',
    'report_csv',
    'export_zip',
    'interview_audio',
    'document_request',
    'document_attachment',
    'blog_cover',
    // 2026-11-20: an agency's client logos and the contract PDF of an agency job
    'client_logo',
    'agency_contract',
    'agency_agreement',
  ],
  reportType: ['marketplace_summary', 'skills_demand', 'platform_activity'],
  reportPeriod: ['this_week', 'last_week', 'last_month'],
  // 2026-11-30: Admin › Dashboard, compared with the period of the same length before
  dashboardPeriod: ['7d', '30d', '90d', '12m'],
  legalDoc: ['terms', 'privacy', 'imprint'],
  faqAudience: ['candidate', 'recruiter', 'admin'],
  // 2026-11-13: landing page reviews (moderated), blog posts and newsletter subscribers
  reviewStatus: ['pending', 'approved', 'rejected'],
  blogStatus: ['draft', 'published'],
  subscriberStatus: ['pending', 'confirmed', 'unsubscribed'],
  taskType: ['email.message', 'email.stage', 'email.new-applications', 'alerts.instant', 'matching.recompute', 'interview.reminder', 'interview.expire', 'interview.close', 'interview.finished', 'interview.notes', 'newsletter.send'],
  permission: PERMISSIONS.map((permission) => permission.id),
  permissionGroup: ['people', 'roles', 'recruitment', 'finance', 'governance'],
}

/** 2026-11-20: the job type filter: the employment types and "agency" (every agency job, whatever its hours). */
export const JOB_TYPES = [...ENUMS.employmentType, 'agency']
