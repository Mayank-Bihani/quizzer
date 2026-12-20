// V1 constants: seat cap 120, room-code format, UNIT_SUBMISSION_TRANSPORT_MS=5000; positive unit allowances and configurable transition slack — PRD.md; QUIZZING.md §4-5.

import type { BankContract, CloseResult, CurrentUser } from "./contracts"

// ============================================================================
// Worker environment — extended additively by later sprints.
// ============================================================================

export type Bindings = {
  DB: D1Database
  CACHE: KVNamespace
  IMAGES: R2Bucket
  GOOGLE_CLIENT_ID: string
  SESSION_SIGNING_KEY: string
  SUPERADMIN_EMAIL: string
  // Failure-alert channels — SCHEDULER.md §4.1. Unset locally/pre-launch; each channel is
  // attempted independently and a missing binding is just treated as that channel unavailable.
  TELEGRAM_BOT_TOKEN?: string
  TELEGRAM_ALERT_CHAT_ID?: string
  EMAIL_ALERT_ADDRESS?: string
  ALERT_EMAIL?: SendEmail
  // Student-facing announcement channel — TELEGRAM.md §8. TELEGRAM_ENABLED is the kill switch:
  // off (unset/not "true") in local dev so wrangler dev never posts to a real group.
  TELEGRAM_CHAT_ID?: string
  TELEGRAM_ENABLED?: string
  // Optional comma-separated numeric chat ids that receive the student-facing posts as DMs too,
  // for people outside the group. Not required when TELEGRAM_ENABLED is on: an empty list simply
  // means nobody is mirrored. Never @usernames — see parseDmChatIds in services/telegram.ts.
  TELEGRAM_DM_CHAT_IDS?: string
  // Per-kind switch for the monthly leaderboard post, independent of TELEGRAM_ENABLED: the
  // monthly board is still computed, published and served in-app when this is off, only its
  // Telegram post is suppressed. Off unless explicitly "true".
  TELEGRAM_MONTHLY_ENABLED?: string
}

export type Variables = {
  currentUser: CurrentUser
  bank: BankContract
  // Locally-typed callback, not Telegram-shaped itself (AC-13) — lets routes/results.ts's lazy
  // close path fire the same post-commit hook the scheduler's close pass uses, composed once in
  // index.ts rather than importing anything Telegram-owned into the route file.
  onQuizClosed?: (quizId: string, result: CloseResult) => Promise<void>
}

// ============================================================================
// AUTH — AUTH.md §3, §6
// ============================================================================

export const SESSION_COOKIE_NAME = "quizzer_session"
export const SESSION_TTL_SEC = 2_592_000 // 30 days — AUTH.md §6, resolved 2026-09-05
export const SESSION_JWT_ALGORITHM = "HS256"
export const MIN_SESSION_SIGNING_KEY_BYTES = 32

export const GOOGLE_JWT_ALGORITHM = "RS256"
export const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"] as const
export const GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs"
export const GOOGLE_JWKS_CACHE_KEY = "jwks:google"
// Used when Google's Cache-Control response header is missing or unparseable.
export const JWKS_FALLBACK_CACHE_TTL_SEC = 3600
export const JWT_CLOCK_TOLERANCE_SEC = 60

// A Google ID token is a few KB at most; this bounds the parsed request body defensively.
export const MAX_GOOGLE_SIGNIN_BODY_BYTES = 8192

// ============================================================================
// BANK — upload policy resolved 2026-09-10 (BANK.md §7); pagination is the global
// convention shared by every list route that can grow without bound (API.md).
// ============================================================================

export const MAX_CSV_BYTES = 5 * 1024 * 1024
export const MAX_ZIP_BYTES = 20 * 1024 * 1024 // as uploaded
export const MAX_ZIP_INFLATED_BYTES = 50 * 1024 * 1024 // after unzip
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024 // per image
export const ALLOWED_IMAGE_CONTENT_TYPES = ["image/jpeg", "image/png", "image/webp"] as const

// RC/LRDI group size — PRD.md BANK-6. Raised from 4-5 to 4-8 on 2026-10-07: older CAT papers
// (2000-2005) routinely attach 6-8 questions to one passage or DILR caselet, and a cap of 5
// excluded them wholesale rather than shipping a partial group (see
// fixtures/bank/cat-pyq-2000-2001-2003-2005/README.md's exclusion list). Note that unit time is
// set per *kind*, not per question count (services/quiz-materializer.ts's computeUnitTimeLimits),
// so a larger set does not automatically get more time — the admin sets it per quiz after seeing
// the set.
export const GROUP_MIN_SIZE = 4
export const GROUP_MAX_SIZE = 8

export const DEFAULT_PAGE_LIMIT = 50
export const MAX_PAGE_LIMIT = 100

// D1 batch() has undocumented statement/size limits; this keeps each chunk comfortably bounded.
export const IMPORT_BATCH_ROWS = 50

export const IMAGES_ROUTE_PREFIX = "/api/images"

// ============================================================================
// QUIZZING creation — PRD.md §"QUIZ-8"; QUIZZING.md §4.
// ============================================================================

export const MAX_GRADED_QUESTION_COUNT = 100
export const MAX_SEAT_CAP = 120

// Sanity bound on a quant auto-draw's topics array, not a product requirement — mirrors
// ID_CHUNK_SIZE's role in bank-contract.ts. Implementation bound, not a product setting.
export const MAX_TOPICS_PER_DRAW = 20

// Human-readable room code, e.g. "QNT-8417" (PRD.md QUIZ-8) — a section prefix plus random digits.
export const ROOM_CODE_PREFIX_BY_TYPE = { verbal: "VRB", quant: "QNT", lr: "LGR" } as const
export const ROOM_CODE_DIGIT_LENGTH = 4
export const ROOM_CODE_MAX_COLLISION_RETRIES = 10

export const QUIZ_NUMBER_MAX_COLLISION_RETRIES = 10

// ============================================================================
// QUIZZING run — PRD.md §5.4; QUIZZING.md §5.
// ============================================================================

// Delivery-only allowance after the edit deadline; never additional editing time.
export const UNIT_SUBMISSION_TRANSPORT_MS = 5000

// Implementation protection, not new product limits.
export const MAX_SUBMISSION_ID_BYTES = 128
// Derived, not a second copy: a unit's answer batch is exactly its question group, so this bound
// must track GROUP_MAX_SIZE or a legal group becomes unsubmittable at run time.
export const MAX_UNIT_ANSWERS = GROUP_MAX_SIZE
export const SEAT_PREP_CHUNK_SIZE = 50

export const SCHEDULER_DISCOVERY_LIMIT = 100
export const CLOSE_ALERT_DELAY_MS = 180_000 // three minutes after safeCloseAt — SCHEDULER.md §4.1

// A scheduled quiz becomes visible in GET /api/quizzes/upcoming this long before scheduledAt —
// a fallback for students who miss the Telegram announcement, not a reveal-timing mechanism.
export const UPCOMING_QUIZ_WINDOW_MS = 86_400_000 // T-24h

// ============================================================================
// Weekly boards + recurring materialization — SCHEDULER.md §4.2-4.3
// ============================================================================

export const MATERIALIZE_LOOKAHEAD_DAYS = 7
// The hourly HOURLY_CRON tick is the only automatic trigger for materialization (wrangler.toml).
// An occurrence created after one tick but due before the next (e.g. a template made at 21:55 IST
// for 22:05 IST, with the next tick not until 22:30 IST) would otherwise have already slipped
// into the past by the time expandRrule's `fromMs >= now` check runs, and — since a past occurrence
// never becomes "not past" — would be silently skipped forever. 65 minutes covers one full hourly
// gap plus jitter; occurrenceExists still dedupes so this never re-creates an already-materialized
// occurrence, and it never reaches back far enough to mass-revive a long-stale outage.
export const MATERIALIZE_LOOKBACK_MS = 65 * 60 * 1000
// Accepted V1 operational limit — the quiz season ends in the third week of November; a week
// that ages out of this window is not automatically recovered. Implementation bound, not a
// product setting.
export const WEEKLY_RETRY_LOOKBACK_WEEKS = 8

// Covers a missed month plus buffer without scanning arbitrarily far back. Implementation bound,
// not a product setting.
export const MONTHLY_RETRY_LOOKBACK_MONTHS = 3

// ============================================================================
// Production configuration gate — Sprint 8 AC-9. Names only the missing binding/var; never its
// value. Telegram pieces are conditionally required only when TELEGRAM_ENABLED === "true", so
// local/test runs (which always leave it "false") are never blocked by this check.
//
// Email alerting (EMAIL_ALERT_ADDRESS / ALERT_EMAIL) is deliberately NOT required here. It was
// originally coupled to TELEGRAM_ENABLED as a "dual-channel alerts fail closed together"
// guarantee, but that meant Telegram couldn't go live until a custom domain was attached to the
// Cloudflare zone for Email Routing (workers.dev can't send email) — an unrelated, larger
// prerequisite. Email alerting is best-effort wherever it's used (see observability composition
// in index.ts, which already no-ops when ALERT_EMAIL/EMAIL_ALERT_ADDRESS are absent); Telegram
// alerts alone are enough of a failure signal to ship with.
// ============================================================================

export class ProductionConfigError extends Error {
  readonly bindingName: string
  constructor(bindingName: string) {
    super(`Missing required configuration: ${bindingName}`)
    this.name = "ProductionConfigError"
    this.bindingName = bindingName
  }
}

const ALWAYS_REQUIRED_STRING_VARS: (keyof Bindings)[] = ["GOOGLE_CLIENT_ID", "SESSION_SIGNING_KEY", "SUPERADMIN_EMAIL"]
const TELEGRAM_ENABLED_REQUIRED_STRING_VARS: (keyof Bindings)[] = ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID", "TELEGRAM_ALERT_CHAT_ID"]

function assertNonEmptyString(env: Bindings, name: keyof Bindings): void {
  const value = env[name]
  if (typeof value !== "string" || value.length === 0) throw new ProductionConfigError(name)
}

export function assertProductionConfig(env: Bindings): void {
  if (!env.DB) throw new ProductionConfigError("DB")
  if (!env.CACHE) throw new ProductionConfigError("CACHE")
  if (!env.IMAGES) throw new ProductionConfigError("IMAGES")
  for (const name of ALWAYS_REQUIRED_STRING_VARS) assertNonEmptyString(env, name)

  if (env.TELEGRAM_ENABLED === "true") {
    for (const name of TELEGRAM_ENABLED_REQUIRED_STRING_VARS) assertNonEmptyString(env, name)
  }
}
