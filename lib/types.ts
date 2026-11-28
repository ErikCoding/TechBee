// ─────────────────────────────────────────────────────────────
// Runbee — shared domain types
// Single source of truth for shapes used across data/, services/
// and UI components. Kept framework-agnostic on purpose so the
// same types will work once services/ start reading from
// Firestore instead of local mock data.
// ─────────────────────────────────────────────────────────────

export type UserRole = 'student' | 'teacher' | 'admin' | 'parent'

/** Roles a visitor can pick at /register — admin accounts are provisioned separately, not self-served. */
export type PublicUserRole = 'student' | 'teacher' | 'parent'

export type AuthUser = {
  id: string
  name: string
  firstName: string
  email: string
  emailVerified?: boolean
  role: UserRole
  initials: string
  avatarColor: string
  photoUrl?: string
  verificationEmailSent?: boolean
}

export type Category = {
  id: string
  name: string
  icon: string
  description: string
  teacherCount: number
  lessonCount: number
  colorClass: string
}

export type WeekdayCode = 'Sun' | 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat'

export type AvailabilityInterval = { start: string; end: string }
/** start/end retain the first window for older readers; intervals is authoritative when present. */
export type AvailabilityHours = Partial<Record<WeekdayCode, AvailabilityInterval & { intervals?: AvailabilityInterval[] }>>

export type TeacherProfileSnapshot = {
  name: string
  initials: string
  avatarColor: string
  photoUrl?: string
  specialty: string
  categoryId: string
  categoryIds?: string[]
  customSubjects?: string[]
  teachingLevels?: string[]
  hourlyRate: number
  location: string
  experience: number
  bio: string
  shortBio: string
  skills: string[]
  languages: string[]
  lessonDurations?: number[]
  trialLessonEnabled?: boolean
  trialLessonDuration?: number
  trialLessonPriceGrosze?: number
  lessonPackageSizes?: LessonPackageSize[]
  availability: string[]
  availabilityStart?: string
  availabilityEnd?: string
  availabilityHours?: AvailabilityHours
  featured: boolean
  responseTime: string
  completionRate: number
}

export type CommissionSource = 'standard' | 'founding_teacher'

export type FoundingTeacherPromotion = {
  type: 'founding_teacher'
  rate: number
  startedAt: number
  endsAt: number
  assignedAt: number
  assignedBy?: string
  marketplaceHighlight?: boolean
}

export type ReviewItem = {
  /**
   * Deterministic for every review written under the one-review-per-pair
   * rule: `rev_{teacherId}__{authorId}` (see buildReviewId in
   * services/teachers.service.ts). Making the id a function of the
   * relationship — rather than a timestamp — is what makes the upsert
   * idempotent, so a student re-submitting replaces their own entry
   * instead of appending a second one.
   *
   * Reviews written before this rule existed keep their old `rev-<ts>`
   * ids and no `authorId`; they are preserved untouched (see the
   * migration note in submitTeacherReview).
   */
  id: string
  /**
   * The reviewing student's user id. Absent on legacy reviews written
   * before reviews were tied to an identity — those can no longer be
   * matched to an author, so they are never edited or de-duplicated
   * automatically.
   */
  authorId?: string
  author: string
  authorInitials: string
  authorColor: string
  authorPhotoUrl?: string
  rating: number
  /** Human-readable date, kept for display. `createdAt`/`updatedAt` below are the machine-readable ones. */
  date: string
  comment: string
  /** Epoch ms of the original submission. Absent on legacy reviews. */
  createdAt?: number
  /** Epoch ms of the most recent edit — only set once a review has actually been edited. */
  updatedAt?: number
}

export type Teacher = {
  id: string
  /** Akceptacja Warunków dla Nauczycieli (czas zapisu po stronie serwera + wersja treści). */
  teacherTermsAcceptedAt?: number
  teacherTermsVersion?: string
  name: string
  initials: string
  avatarColor: string
  photoUrl?: string
  specialty: string
  categoryId: string
  categoryIds?: string[]
  customSubjects?: string[]
  teachingLevels?: string[]
  rating: number
  reviewCount: number
  hourlyRate: number
  location: string
  experience: number
  students: number
  lessons: number
  bio: string
  shortBio: string
  skills: string[]
  languages: string[]
  education: { degree: string; institution: string; year: number }[]
  reviews: ReviewItem[]
  lessonDurations?: number[]
  trialLessonEnabled?: boolean
  trialLessonDuration?: number
  trialLessonPriceGrosze?: number
  lessonPackageSizes?: LessonPackageSize[]
  availability: string[]
  /** Daily working-hours window (e.g. "09:00"–"17:00") the booking calendar generates real time slots from. Optional so legacy demo teachers without it fall back to a default range. */
  availabilityStart?: string
  availabilityEnd?: string
  /** Optional per-weekday working windows. Missing days fall back to availabilityStart/availabilityEnd. */
  availabilityHours?: AvailabilityHours
  verified: boolean
  featured: boolean
  responseTime: string
  completionRate: number
  /** Missing/undefined = treated as 'approved' (covers the original static demo catalog). Real applications start at 'pending'. */
  status?: 'pending' | 'approved' | 'rejected'
  /** Firebase Auth uid of the teacher who submitted this profile — set for real applications, absent on legacy demo entries. */
  authUserId?: string
  submittedAt?: number
  /** `profile_update` means `previousProfile` can be shown in admin as "before" while this doc holds the requested "after". */
  verificationKind?: 'new_profile' | 'profile_update'
  previousProfile?: TeacherProfileSnapshot
  /** Stripe Connect Express account info — see TeacherStripeAccount below. */
  stripe?: TeacherStripeAccount
  /** First-50 launch-program fields. Written only by trusted admin endpoints. */
  foundingTeacher?: boolean
  foundingTeacherNumber?: number
  foundingTeacherPromotion?: FoundingTeacherPromotion
}

/** Fields a teacher fills in on the "become a teacher" application form — everything else on Teacher is derived/admin-controlled. */
export type TeacherApplicationInput = {
  photoUrl?: string
  categoryId: string
  categoryIds: string[]
  customSubjects: string[]
  teachingLevels?: string[]
  specialty: string
  hourlyRate: number
  location: string
  experience: number
  shortBio: string
  bio: string
  skills: string[]
  languages: string[]
  lessonDurations: number[]
  trialLessonEnabled?: boolean
  trialLessonDuration?: number
  trialLessonPriceGrosze?: number
  lessonPackageSizes?: LessonPackageSize[]
  availability: string[]
  availabilityStart: string
  availabilityEnd: string
  availabilityHours?: AvailabilityHours
}

export type Testimonial = {
  id: string
  name: string
  role: string
  initials: string
  avatarColor: string
  rating: number
  comment: string
  teacherName: string
  specialty: string
}

export type FaqItem = {
  question: string
  answer: string
}

export type SupportMessageStatus = 'unread' | 'read' | 'archived'

export type SupportMessage = {
  id: string
  name: string
  email: string
  subject: string
  message: string
  status: SupportMessageStatus
  createdAt: number
  updatedAt: number
  readAt?: number
  archivedAt?: number
  source: 'contact-page' | 'report-problem'
  /** Tylko dla zgłoszeń problemów (source = 'report-problem'). */
  category?: string
  target?: string
  priority?: boolean
}

/**
 * Lifecycle: `pending` (booked, escrow charge already held from the
 * payer's wallet — see holdLessonPayment in wallet.service.ts —
 * awaiting teacher confirmation) → `upcoming` (teacher confirmed) →
 * `completed` (call ended — the teacher still owes a report at this
 * point; payment stays held until the report is confirmed, see
 * LessonReport below) or `cancelled` (teacher rejected the booking,
 * or approved a cancel request — held funds are refunded).
 */
export type LessonStatus = 'pending' | 'upcoming' | 'completed' | 'cancelled'

export type LessonKind = 'regular' | 'trial'
export type LessonPackageSize = 5 | 10

/** A student- or teacher-initiated request to cancel or reschedule an already-confirmed lesson — sits on the lesson until the *other* party accepts/rejects it via a real notification. */
export type LessonChangeRequest = {
  type: 'cancel' | 'reschedule'
  requestedBy: 'student' | 'teacher'
  newDate?: string
  newDateIso?: string
  newTime?: string
  note?: string
  /** Set when the request is created — lets the server tell one request from the next (email idempotency). */
  requestedAt?: number
}

/** The tutor's required last step after a lesson — submitting one starts the 24h confirmation window that ultimately releases the held payment (see Lesson.confirmingPartyId below). */
export type LessonReport = {
  topic: string
  progressRating: number
  engagementRating: number
  homework?: string
  tutorNote?: string
  nextTopic?: string
}

export type LessonDisputeReason = 'tutor_no_show' | 'not_as_described' | 'quality_issue' | 'other'

/** Raised instead of confirming a report — parks the lesson's held payment until an admin resolves it. */
export type LessonDispute = {
  reason: LessonDisputeReason
  note: string
  raisedBy: 'student' | 'parent'
  raisedByUserId: string
  raisedAt: number
  status: 'open' | 'resolved_teacher' | 'resolved_payer'
  resolutionNote?: string
  resolvedAt?: number
  resolvedByAdminId?: string
}

export type Lesson = {
  id: string
  teacherId: string
  studentId: string
  teacherName: string
  studentName: string
  teacherInitials: string
  teacherColor: string
  teacherPhotoUrl?: string
  subjectCategoryId?: string
  specialty: string
  date: string
  /** Machine-readable local date (YYYY-MM-DD). New lessons use this for conflict checks and join windows; old docs fall back to parsing `date`. */
  dateIso?: string
  time: string
  /** Epoch ms for the scheduled local start time. New lessons set it explicitly so countdowns do not depend on display text. */
  scheduledStartAt?: number
  /** Set when an accepted reschedule moved the lesson — email idempotency + recency check. */
  rescheduledAt?: number
  duration: number
  /** Missing/undefined on legacy lessons means a regular paid lesson. */
  lessonKind?: LessonKind
  paymentSource?: 'stripe_checkout' | 'package'
  /** Zgoda na rozpoczęcie usługi przed upływem 14 dni (art. 38 pkt 1 ustawy o prawach konsumenta) — czas zapisu po stronie serwera i wersja treści. */
  withdrawalConsentAt?: number
  withdrawalConsentVersion?: string
  packageId?: string
  packageCreditState?: 'reserved' | 'used' | 'returned'
  recurringSeriesId?: string
  status: LessonStatus
  price: number
  topic: string
  pendingChange?: LessonChangeRequest
  /** Natychmiastowe odwołanie (≥5 h przed lekcją albo przez korepetytora) — kto, kiedy i dlaczego. */
  cancelledBy?: 'student' | 'teacher'
  cancelledAt?: number
  cancellationNote?: string
  /** Real timestamps (unlike `date`/`time`, which are display-only strings) — what monthly earnings/lesson-count stats actually filter on. */
  createdAt?: number
  completedAt?: number
  /** Set once the student has left a review for this completed lesson — hides the "Oceń lekcję" prompt afterwards. */
  reviewed?: boolean

  // ── Escrow / report / confirmation (parent-account model) ──
  /** Who is financially responsible for this lesson — usually the student, but a linked parent can book/pay on the student's behalf instead. Defaults to the student when absent (legacy lessons booked before this existed). */
  payerId?: string
  payerRole?: 'student' | 'parent'
  /** Firestore walletTransactions doc id of the held (pending) charge — lets the exact hold be finalized or refunded later without searching. */
  holdTransactionId?: string
  /** True once the held payment has actually moved to the teacher — on report confirmation, 24h auto-confirmation, or a dispute resolved in the teacher's favor. */
  paymentReleased?: boolean
  report?: LessonReport
  reportSubmittedAt?: number
  /** Whoever has confirmation authority for this lesson's report — the student's linked parent if one existed at the moment the report was submitted, otherwise the student themselves (see services/family-link.service.ts). Frozen at report-submission time so a parent linking later doesn't retroactively change who was responsible. */
  confirmingPartyId?: string
  confirmingPartyRole?: 'student' | 'parent'
  /** Snapshot, at report-submission time, of the linked parent's "Pozwól uczniowi samodzielnie akceptować i odrzucać raporty" setting (see getStudentCanManageReports in services/family-link.service.ts) — only meaningful when confirmingPartyRole is 'parent'. When true, the student can act on this report too, alongside the parent (see lib/report-permissions.ts). Absent/false (including on every lesson from before this setting existed) means only the parent can act — see lib/report-permissions.ts for the exact compatibility rule. */
  studentCanManageReport?: boolean
  reportConfirmedAt?: number
  dispute?: LessonDispute
  /** Which chat conversation/message the report was delivered to as an interactive card (see LessonReportCard below) — lets confirm/dispute/auto-confirm/admin-resolve flip that same card's status live instead of it living in a dashboard panel. */
  reportChatConversationId?: string
  reportChatMessageId?: string
  /** Every chat card copy for this report. The two legacy fields above are kept for older lesson docs; new parent+student delivery stores both copies here so status changes update everywhere. */
  reportChatDeliveries?: { conversationId: string; messageId: string }[]

  // ── Stripe payment (see lib/stripe-config.ts, services/stripe.service.ts) ──
  /**
   * The Stripe half of a lesson's lifecycle, tracked separately from
   * `status` (which stays the existing booking/teacher-decision
   * lifecycle unchanged): a lesson doc is only ever created by the
   * Stripe webhook once a real payment has actually succeeded (see
   * app/api/stripe/webhook/route.ts) — so `paymentStatus` starts at
   * `'paid'` the moment the lesson exists at all, never `'pending'`
   * sitting in Firestore. It only moves again on a refund (teacher
   * rejects the request, or a dispute resolves in the payer's favor).
   */
  paymentStatus?: 'paid' | 'refunded' | 'failed'
  /** Smallest-unit (grosze) amounts — the authoritative money values; `price` (PLN) stays for display, unchanged. */
  priceGrosze?: number
  /** New payments snapshot the lesson subtotal separately from the mandatory student service fee. Legacy docs may only have `priceGrosze`. */
  subtotalGrosze?: number
  /** Mandatory Runbee service fee charged to the student/payer for this Stripe Checkout purchase. Package-credit lessons do not charge it again. */
  studentServiceFeeGrosze?: number
  /** Total amount charged to the student/payer for this purchase: subtotal + studentServiceFeeGrosze. */
  studentTotalGrosze?: number
  /** Snapshot of the platform commission rate used when this specific payment was created. */
  commissionPercent?: number
  /** Commission rate that actually powered this payment. Kept separate from the legacy `commissionPercent` name for clearer future reporting. */
  effectiveCommissionPercent?: number
  /** Why the lesson used that commission rate. */
  commissionSource?: CommissionSource
  platformFeeGrosze?: number
  teacherAmountGrosze?: number
  /** Snapshot of Stripe's actual balance_transaction.fee for this payment, in grosze. Missing on older lessons until backfilled. */
  stripeFeeGrosze?: number
  stripeCheckoutSessionId?: string
  stripePaymentIntentId?: string
  /** Set once the teacher's share has actually been moved via a real Stripe Transfer (see finalizeReportConfirmation in lessons.service.ts) — this, not `paymentReleased` alone, is what "money genuinely reached the teacher" means now. */
  stripeTransferId?: string
  /** Server-only counter bumped after a `balance_insufficient` transfer failure so the next attempt uses a fresh Stripe idempotency key. */
  transferRetryCount?: number
  /** Set if this lesson's payment was refunded (booking rejected, or a dispute resolved for the payer). */
  stripeRefundId?: string
  /**
   * Copied straight from the Stripe Checkout Session's own `livemode` flag
   * at creation time (see ensureLessonForCheckoutSession) — `true` for a
   * real card charge, `false` for one made with sandbox/test-mode keys
   * (e.g. from `npm run dev` on localhost, which reads the `sk_test_...`
   * key in .env.local). Lets the admin platform-wallet panel show sandbox
   * activity while testing locally without ever mixing it into the
   * production dashboard's real revenue numbers — see
   * app/api/admin/platform-wallet/route.ts. Older lessons created before
   * this field existed are undefined, which the wallet route treats as
   * test-mode (they can only be pre-launch sandbox bookings anyway).
   */
  livemode?: boolean
}

/** Stripe Connect Express account info for a teacher — stored on `teachers/{authUserId}.stripe` (see services/teachers.service.ts). Synced from real Stripe account data by app/api/stripe/connect/* and the `account.updated` webhook event; never written from the client. */
export type TeacherStripeAccount = {
  accountId?: string
  onboardingComplete?: boolean
  detailsSubmitted?: boolean
  chargesEnabled?: boolean
  payoutsEnabled?: boolean
}

/** A single payout the teacher requested — Firestore only ever stores IDs/status/history metadata here; Stripe's own payout object is the source of truth for whether the money actually moved (see app/api/stripe/payout/route.ts + the payout.paid/payout.failed webhook handlers). */
export type PayoutRecord = {
  id: string
  teacherId: string
  amountGrosze: number
  status: 'pending' | 'in_transit' | 'paid' | 'failed' | 'canceled'
  stripePayoutId: string
  createdAt: number
  payoutAttemptId?: string
  failureMessage?: string
}

export type LessonPackageStatus = 'active' | 'exhausted' | 'cancelled' | 'refunded' | 'refund_review'
export type LessonPackagePurchaseMode = 'package_only' | 'package_and_book'
export type LessonPackageFirstBookingStatus = 'not_requested' | 'pending' | 'booked' | 'slot_conflict' | 'failed'

export type LessonPackage = {
  id: string
  withdrawalConsentAt?: number
  withdrawalConsentVersion?: string
  teacherId: string
  teacherName: string
  teacherInitials: string
  teacherColor: string
  teacherPhotoUrl?: string
  studentId: string
  studentName: string
  payerId: string
  payerRole: 'student' | 'parent'
  packageSize: 5 | 10
  remainingCredits: number
  reservedCredits: number
  usedCredits: number
  subjectKey: string
  subjectCategoryId?: string
  specialty: string
  duration: number
  totalPriceGrosze: number
  subtotalGrosze?: number
  studentServiceFeeGrosze?: number
  studentTotalGrosze?: number
  perLessonGrossGrosze: number
  platformFeePerLessonGrosze: number
  teacherAmountPerLessonGrosze: number
  effectiveCommissionPercent: number
  commissionSource: CommissionSource
  stripeCheckoutSessionId: string
  stripePaymentIntentId?: string
  purchaseMode?: LessonPackagePurchaseMode
  purchaseIntentId?: string
  firstLessonBookingStatus?: LessonPackageFirstBookingStatus
  firstLessonId?: string
  firstLessonIds?: string[]
  firstLessonBookingError?: string
  stripeFeeGrosze?: number
  stripeChargeId?: string
  stripeBalanceTransactionId?: string
  stripeRefundId?: string
  stripeRefundStatus?: string
  refundAmountGrosze?: number
  refundFull?: boolean
  refundRequiresAdminReview?: boolean
  refundedAt?: number
  livemode: boolean
  status: LessonPackageStatus
  createdAt: number
  updatedAt?: number
}

export type LessonPackagePurchaseIntentStatus = 'pending_payment' | 'package_created' | 'booked' | 'booking_failed'

export type LessonPackagePurchaseIntent = {
  id: string
  withdrawalConsentAt?: number
  withdrawalConsentVersion?: string
  purchaseMode: LessonPackagePurchaseMode
  status: LessonPackagePurchaseIntentStatus
  stripeCheckoutSessionId?: string
  stripePaymentIntentId?: string
  packageId?: string
  firstLessonId?: string
  firstLessonIds?: string[]
  firstLessonBookingStatus?: LessonPackageFirstBookingStatus
  firstLessonBookingError?: string
  teacherId: string
  teacherName: string
  teacherInitials: string
  teacherColor: string
  teacherPhotoUrl?: string
  studentId: string
  studentName: string
  payerId: string
  payerRole: 'student' | 'parent'
  packageSize: 5 | 10
  subjectKey: string
  subjectCategoryId?: string
  specialty: string
  duration: number
  totalPriceGrosze: number
  subtotalGrosze: number
  studentServiceFeeGrosze: number
  studentTotalGrosze: number
  perLessonGrossGrosze: number
  platformFeePerLessonGrosze: number
  teacherAmountPerLessonGrosze: number
  effectiveCommissionPercent: number
  commissionSource: CommissionSource
  booking?: {
    date: string
    dateIso: string
    time: string
    scheduledStartAt?: number
    topic: string
    bookingRequestId: string
  }
  livemode: boolean
  createdAt: number
  updatedAt?: number
}

/** The teacher wallet card's numbers — `availableGrosze`/`pendingGrosze` are read live from Stripe's own balance for the teacher's connected account (cache-for-UI only, see app/api/stripe/wallet/route.ts); the rest are computed from the teacher's own lesson docs, same as today's earnings chart. */
export type TeacherWalletSummary = {
  availableGrosze: number
  pendingGrosze: number
  monthlyEarningsGrosze: number
  platformFeesGrosze: number
}

/** One row in the teacher wallet's "Ostatnie transakcje" list — either a lesson payout share or a withdrawal, built from real Lesson/PayoutRecord docs (see services/stripe.service.ts: getTeacherWalletHistory). */
export type WalletHistoryEntry =
  | { kind: 'lesson'; lessonId: string; studentName: string; topic: string; grossGrosze: number; platformFeeGrosze: number; teacherAmountGrosze: number; createdAt: number }
  | { kind: 'payout'; amountGrosze: number; status: PayoutRecord['status']; createdAt: number }

export type PlatformPaymentSettings = {
  commissionPercent: number
  updatedAt?: number
  updatedBy?: string
}

export type FoundingTeacherProgramConfig = {
  enabled: boolean
  limit: number
  promoRate: number
  durationDays: number
  participantsCount: number
  marketplaceHighlightEnabled: boolean
  homepageBannerEnabled: boolean
  teachSectionEnabled: boolean
  initializedAt?: number
  initializedBy?: string
  updatedAt?: number
  updatedBy?: string
}

export type FoundingTeacherPublicProgram = {
  enabled: boolean
  activeForPublic: boolean
  limit: number
  promoRate: number
  durationDays: number
  participantsCount: number
  remaining: number
  marketplaceHighlightEnabled: boolean
  homepageBannerEnabled: boolean
  teachSectionEnabled: boolean
}

export type FoundingTeacherParticipantRow = {
  teacherId: string
  name: string
  email?: string
  specialty?: string
  hourlyRate?: number
  foundingTeacherNumber: number
  promotion: FoundingTeacherPromotion
  status: 'active' | 'expiring_soon' | 'ended'
  createdAt?: number
}

export type FoundingTeacherPreviewRow = {
  teacherId: string
  name: string
  specialty?: string
  approvedAt?: number
  submittedAt?: number
}

export type FoundingTeacherAuditEntry = {
  id: string
  type: 'init' | 'award' | 'config_change' | 'manual_edit'
  adminId?: string
  teacherId?: string
  teacherName?: string
  message: string
  createdAt: number
  before?: unknown
  after?: unknown
}

export type FoundingTeacherAdminDashboard = {
  config: FoundingTeacherProgramConfig
  participants: FoundingTeacherParticipantRow[]
  preview: FoundingTeacherPreviewRow[]
  audit: FoundingTeacherAuditEntry[]
}

export type PlatformWalletSummary = {
  commissionPercent: number
  paidVolumeGrosze: number
  studentServiceFeeGrosze?: number
  packagePurchaseVolumeGrosze?: number
  packageDeferredGrossGrosze?: number
  packageReservedGrossGrosze?: number
  packageUsedGrossGrosze?: number
  refundsGrosze: number
  refundAmountGrosze: number
  refundCostGrosze: number
  refundCount: number
  grossPlatformCommissionGrosze: number
  grossPlatformServiceFeeGrosze?: number
  knownPlatformCommissionGrosze: number
  knownPlatformServiceFeeGrosze?: number
  stripeProcessingFeesGrosze: number
  stripeFeesGrosze: number
  stripeFeesComplete: boolean
  stripeFeesMissingCount: number
  stripeAdjustmentsGrosze: number
  connectPayoutFeesGrosze: number
  otherStripeCostsGrosze: number
  otherStripeCreditsGrosze: number
  netPlatformRevenueGrosze: number
  netPlatformRevenuePartial: boolean
  /** Wynik Runbee w podziale na ostatnie 6 miesięcy (te same reguły co `netPlatformRevenueGrosze`; suma wszystkich miesięcy = ten wynik). */
  monthlyNet?: { month: string; netGrosze: number; partial: boolean }[]
  teacherAmountGrosze: number
  teacherPendingReleaseGrosze: number
  teacherReadyForTransferGrosze: number
  teacherTransferredGrosze: number
  stripeAvailableGrosze: number | null
  stripePendingGrosze: number | null
}

export type PlatformWalletEntry = {
  id: string
  transactionType: 'single_lesson' | 'trial_lesson' | 'package_purchase' | 'package_lesson' | 'refund'
  lessonId?: string
  packageId?: string
  stripeRefundId?: string
  packageSize?: LessonPackageSize
  usedCredits?: number
  reservedCredits?: number
  remainingCredits?: number
  deferredGrossGrosze?: number
  countsAsPaidVolume: boolean
  teacherName?: string
  studentName?: string
  topic: string
  date: string
  grossGrosze: number
  subtotalGrosze?: number
  studentServiceFeeGrosze?: number
  studentTotalGrosze?: number
  platformFeeGrosze: number
  effectiveCommissionPercent?: number
  commissionSource?: CommissionSource
  stripeFeeGrosze?: number
  netPlatformRevenueGrosze?: number
  teacherAmountGrosze: number
  status: Lesson['paymentStatus'] | LessonPackageStatus | 'posted'
  settlementStatus: 'waiting_teacher_acceptance' | 'waiting_lesson' | 'waiting_report' | 'waiting_confirmation' | 'ready_for_transfer' | 'release_inconsistent' | 'transferred' | 'refunded'
  transferStatus: 'pending' | 'ready' | 'sent' | 'refunded'
  createdAt: number
}

export type LessonPaymentSnapshot = {
  lessonId: string
  stripePaymentIntentId?: string
  stripeFeeGrosze: number
  stripeChargeId: string
  stripeBalanceTransactionId: string
  livemode: boolean
  createdAt: number
  updatedAt?: number
}

export type StripeFinancialEvent = {
  id: string
  type: 'refund' | 'adjustment' | 'transfer_reversal' | 'application_fee' | 'application_fee_refund' | 'other'
  amountGrosze: number
  feeGrosze: number
  netGrosze: number
  currency: string
  status?: string
  availableOn?: number
  createdAt: number
  stripeBalanceTransactionId: string
  financeCategory?: 'connect_payout_fee' | 'other_stripe_cost' | 'other_stripe_credit'
  stripeType?: string
  description?: string
  source?: string
  stripeRefundId?: string
  stripeChargeId?: string
  stripePaymentIntentId?: string
  chargeAmountGrosze?: number
  chargeFeeGrosze?: number
  chargeNetGrosze?: number
  refundAmountGrosze?: number
  fullRefund?: boolean
  lessonId?: string
  packageId?: string
  livemode: boolean
  recordedAt: number
}

export type LessonReportCardStatus = 'pending' | 'confirmed' | 'dispute_open' | 'dispute_resolved_teacher' | 'dispute_resolved_payer'

/**
 * A lesson report delivered as a rich, interactive chat message (see
 * components/chat/report-card-message.tsx) instead of a dashboard list —
 * a lightweight snapshot of the report + enough context to render and
 * act on it inline in the thread. The full Lesson doc (fetched by
 * `lessonId` when the viewer actually confirms/disputes) remains the
 * source of truth; this is display + a pointer.
 */
export type LessonReportCard = {
  lessonId: string
  teacherName: string
  studentName: string
  topic: string
  price: number
  progressRating: number
  engagementRating: number
  homework?: string
  tutorNote?: string
  nextTopic?: string
  status: LessonReportCardStatus
  /** The primary confirming party — the student's linked parent if one existed at report-submission time, otherwise the student themselves. Kept for display; use `managerIds` (below) to decide who sees the Confirm/Dispute buttons. */
  confirmingPartyId: string
  /** Every user id allowed to act on this report — normally just `confirmingPartyId`, plus the student too when their linked parent has enabled "Pozwól uczniowi samodzielnie akceptować i odrzucać raporty" (see lib/report-permissions.ts, the single place this list is computed both client- and server-side). */
  managerIds: string[]
}

export type StudentStats = {
  totalLessons: number
  hoursLearned: number
  teachersWorkedWith: number
  certificatesEarned: number
  currentStreak: number
  beePoints: number
  techCoins: number
  progressByCategory: { category: string; progress: number; color: string }[]
}

/** Rating/earnings summary shown on the teacher dashboard header + sidebar. The lesson list itself is fetched separately (see getTeacherLessons) since it's real per-teacher Firestore data, not part of this demo/rating bundle. */
export type TeacherDashboardData = {
  name: string
  initials: string
  avatarColor: string
  photoUrl?: string
  specialty: string
  rating: number
  reviewCount: number
  monthlyEarnings: number
  totalEarnings: number
  studentsThisMonth: number
  lessonsThisMonth: number
  completionRate: number
  responseRate: number
  earningsChart: { month: string; amount: number }[]
}

export type BeePointsEvent = {
  id: string
  description: string
  points: number
  date: string
  type: 'earned' | 'redeemed'
}

export type BeePointsTier = {
  name: string
  icon: string
  minPoints: number
  maxPoints: number
  colorClass: string
  badgeClass: string
  benefits: string[]
}

export type BeePointsRule = {
  icon: string
  title: string
  points: string
  description: string
}

export type BeePointsStats = {
  currentPoints: number
  lifetimePoints: number
  currentTier: string
  nextTier: string
  pointsToNextTier: number
}

export type NotificationType = 'lesson' | 'payment' | 'review' | 'system' | 'beepoints'

export type Notification = {
  id: string
  type: NotificationType
  title: string
  description: string
  date: string
  read: boolean
  actionHref?: string
}

export type AdminStats = {
  totalUsers: number
  totalTeachers: number
  totalStudents: number
  activeLessonsToday: number
  monthlyRevenue: number
  monthlyNetRevenue?: number | null
  monthlyNetRevenueComplete?: boolean
  revenueChange: number
  newSignupsThisWeek: number
  pendingVerifications: number
  revenueChart: { month: string; amount: number; platformFee?: number; teacherAmount?: number; netPlatformRevenue?: number | null; netPlatformRevenueComplete?: boolean }[]
  usersByRole: { role: string; count: number; color: string }[]
  /** Uczniowie wg oświadczenia o wieku z rejestracji ('unknown' = konta założone przed wprowadzeniem deklaracji). */
  studentAgeBands?: { band: 'adult' | 'teen_16_17' | 'child_under_16' | 'unknown'; label: string; count: number; color: string }[]
}

export type AdminUserRow = {
  id: string
  name: string
  initials: string
  avatarColor: string
  photoUrl?: string
  email: string
  emailVerified: boolean | null
  role: UserRole
  status: 'active' | 'pending' | 'suspended'
  disabled?: boolean
  accountStatus?: 'active' | 'deactivated'
  deactivatedAt?: number
  deactivatedBy?: string
  /** Uczeń → połączeni rodzice; rodzic → połączeni uczniowie. Puste dla innych ról. */
  linkedAccounts?: { id: string; name: string; email: string }[]
  joined: string
  createdAt?: number
  lessons: number
}

export type AdminAccountDeletionRequestStatus = 'pending_review' | 'needs_resolution' | 'access_closed' | 'finalizing' | 'completed' | 'rejected'

export type AdminAccountDeletionDependencySummary = {
  activeLessons: number
  activePackages: number
  pendingReports: number
  pendingPayouts: number
  openDisputes?: number
  familyLinks: number
  publicTeacherProfile: boolean
  conversations: number
  stripeConnectReviewRequired: boolean
  paymentRecordsReviewRequired?: boolean
  scanComplete?: boolean
  scanErrors?: string[]
}

export type AdminAccountDeletionHistoryEntry = {
  action: 'requested' | 'review' | 'mark_needs_resolution' | 'deactivate_access' | 'finalize' | 'finalize_failed' | 'finalize_completed' | 'reject'
  actorId: string
  actorRole: 'user' | 'admin' | 'system'
  note?: string
  createdAt: number
}

export type AdminAccountDeletionRequestRow = {
  id: string
  userId: string
  userName: string
  userEmail: string
  role: UserRole
  status: AdminAccountDeletionRequestStatus
  requestedAt: number
  updatedAt: number
  resolvedAt?: number
  resolvedBy?: string
  rejectionReason?: string
  adminNote?: string
  hasDependencies: boolean
  dependencySummary: AdminAccountDeletionDependencySummary
  accountStatus?: 'active' | 'deactivated' | 'deleted'
  authDisabled?: boolean
  accessClosureAuthError?: boolean
  /** Progress of the irreversible deletion; present once finalization was started. */
  finalization?: {
    state: 'in_progress' | 'failed' | 'completed'
    completedSteps: string[]
    totalSteps: number
    attempts: number
    lastErrorStep?: string
  }
  history: AdminAccountDeletionHistoryEntry[]
}

/** Minimal identity of one side of a conversation — enough to render an avatar/name without a extra lookup. */
export type ChatParticipant = {
  id: string
  name: string
  initials: string
  avatarColor: string
  photoUrl?: string
  role: UserRole
  specialty?: string
}

export type ChatMessage = {
  id: string
  senderId: string
  text: string
  time: string
  createdAt: number
  /** Set when the author edited the text within the edit window (see lib/chat-message-edit-core.ts). */
  editedAt?: number
  attachment?: { name: string; size: string; kind: 'pdf' | 'image' | 'zip' | 'doc'; url?: string; storagePath?: string; contentType?: string }
  /** Present instead of (rendered in place of) a normal text bubble — see components/chat/report-card-message.tsx. */
  reportCard?: LessonReportCard
}

/** A conversation summary from the current viewer's perspective — `participant` is always "the other person". */
export type ChatConversation = {
  id: string
  participant: ChatParticipant
  lastMessage: string
  lastMessageTime: string
  lastMessageAt: number
  unread: number
}

export type LessonBookingInput = {
  teacherId: string
  teacherName: string
  teacherInitials: string
  teacherColor: string
  teacherPhotoUrl?: string
  subjectCategoryId?: string
  specialty: string
  studentId: string
  studentName: string
  date: string
  dateIso?: string
  time: string
  scheduledStartAt?: number
  duration: number
  lessonKind?: LessonKind
  price: number
  topic: string
  /** Who's actually paying — omit for a student booking themselves; pass the parent's identity when a linked parent books/pays on the student's behalf (see components/parent/book-for-student-button.tsx). */
  payer?: { id: string; role: 'student' | 'parent' }
}

export type BookedLessonSlot = Pick<Lesson, 'id' | 'date' | 'dateIso' | 'time' | 'scheduledStartAt' | 'duration' | 'status'>

/** A short-lived, single-use code a student generates so a parent can link their own account as a supervising guardian (see services/family-link.service.ts). */
export type StudentLinkCode = {
  code: string
  studentId: string
  studentName: string
  createdAt: number
  expiresAt: number
  usedByParentId?: string
  usedAt?: number
}

/** One linked student's summary, shown on the parent dashboard. */
export type LinkedStudentSummary = {
  id: string
  name: string
  initials: string
  avatarColor: string
  upcomingLessonsCount: number
  pendingConfirmationsCount: number
}
