// Hono mounting and SCHEDULER orchestration: minute prepare/posts/safe close/alerts, hourly materialization and deferred weekly retry, Monday-IST weekly publication. No individual set timers — SCHEDULER.md.
//
// Later sprints add their own guarded route groups here and the scheduled handler; this file
// keeps a clear composition seam for both without implementing them ahead of their own packets.
import { Hono } from "hono"
import type { MiddlewareHandler } from "hono"
import type { Bindings, Variables } from "./core/config"
import auth from "./routes/auth"
import { adminRoleMutation, adminRoster } from "./routes/admins"
import bank from "./routes/bank"
import { boards } from "./routes/boards"
import images from "./routes/images"
import quizzes from "./routes/quizzes"
import templates from "./routes/templates"
import { play, quizzesPublic } from "./routes/play"
import { reports } from "./routes/reports"
import { resultsQuizRoutes, studentsRoutes } from "./routes/results"
import { apiHardeningHeaders, redactedErrorBody } from "./middleware/security"
import { assertProductionConfig, ProductionConfigError } from "./core/config"
import { createBankContract } from "./db/bank"
import { listDueAnnounce, listDueCancelledNotifications } from "./db/quizzes"
import { createTelegramContract, listFailedPosts } from "./db/telegram"
import { createEmailSender, createTelegramSender } from "./services/observability"
import { listDueCloseQuizzes, listDuePrepareIds, openRoom, type RunDeps } from "./services/quiz-run"
import { createCloseQuiz } from "./services/quiz-results"
import { materializeTemplates } from "./services/quiz-materializer"
import { computeWeeklyBoards } from "./services/quiz-boards"
import { computeMonthlyBoards } from "./services/monthly-boards"
import { mostRecentlyElapsedMonthStart, mostRecentlyElapsedWeekStart } from "./core/schedule"
import {
  createOnQuizClosed,
  runAnnouncePass,
  runCancelledNotifyPass,
  runClosePass,
  runFailureAlertsPass,
  runMaterializePass,
  runMonthlyRetrySweep,
  runPreparePass,
  runWeeklyPass,
  runWeeklyRetrySweep,
  type SchedulerDeps,
} from "./services/scheduler"
import { createDmMirroringBotClient, createNoOpBotClient, createTelegramBotClient, parseDmChatIds, type BotApiClient } from "./services/telegram"

type Env = { Bindings: Bindings; Variables: Variables }

const app = new Hono<Env>()

app.onError((err, c) => {
  // ProductionConfigError's own message names only the missing binding key, never a secret value
  // (AC-9) — safe to log in full; every other error is logged by class name only (AC-8), never
  // its message, since an arbitrary caught exception's message is not vetted for secret-safety.
  console.error("unhandled error", err instanceof ProductionConfigError ? err.message : err instanceof Error ? err.name : typeof err)
  return c.json(redactedErrorBody(), 500)
})

app.use("/api/*", apiHardeningHeaders)

const withProductionConfigGate: MiddlewareHandler<Env> = async (c, next) => {
  assertProductionConfig(c.env)
  await next()
}
app.use("/api/*", withProductionConfigGate)

app.route("/api/auth", auth)
app.route("/api/admin/users", adminRoster)
app.route("/api/admin/users", adminRoleMutation)
app.route("/api/bank", bank)
app.route("/api/images", images)

const withBankContract: MiddlewareHandler<Env> = async (c, next) => {
  c.set("bank", createBankContract(c.env.DB))
  await next()
}
app.use("/api/admin/quizzes/*", withBankContract)
app.use("/api/quizzes/*", withBankContract)
app.use("/api/play/*", withBankContract)
app.use("/api/students/*", withBankContract)

// TELEGRAM_ENABLED gates the real client at composition time, never inside claimAndSend itself, so
// local/test runs exercise full claim-then-send idempotency without ever reaching
// api.telegram.org — TELEGRAM.md §8. The DM mirror wraps either client (the no-op one included, so
// the fan-out path is exercised locally too) and is a no-op itself when no recipients are
// configured. Alert posts deliberately do not go through here — they use createTelegramSender with
// TELEGRAM_ALERT_CHAT_ID, so ops failures stay off students' DMs.
function createStudentBotClient(env: Bindings): BotApiClient {
  const bot = env.TELEGRAM_ENABLED === "true" && env.TELEGRAM_BOT_TOKEN ? createTelegramBotClient(env.TELEGRAM_BOT_TOKEN) : createNoOpBotClient()
  return createDmMirroringBotClient(bot, parseDmChatIds(env.TELEGRAM_DM_CHAT_IDS))
}

// Lets routes/results.ts's lazy-close path fire the same post-commit hook the scheduler's close
// pass uses, without that route file importing anything Telegram-shaped (AC-13) — it only ever
// sees the locally-typed callback via c.get.
const withTelegramCloseHook: MiddlewareHandler<Env> = async (c, next) => {
  const telegram = createTelegramContract(c.env.DB, createStudentBotClient(c.env), c.env.TELEGRAM_CHAT_ID ?? "")
  c.set("onQuizClosed", createOnQuizClosed(telegram))
  await next()
}
app.use("/api/quizzes/*", withTelegramCloseHook)

app.route("/api/admin/quizzes", quizzes)
app.route("/api/admin/quizzes", reports)
app.route("/api/admin/templates", templates)
app.route("/api/quizzes", quizzesPublic)
app.route("/api/quizzes", resultsQuizRoutes)
app.route("/api/play", play)
app.route("/api/students", studentsRoutes)
app.route("/api/boards", boards)

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("")
}

const MINUTE_TICK_CRON = "* * * * *"
const HOURLY_CRON = "0 * * * *"
const WEEKLY_CRON = "0 19 * * SUN"

async function scheduled(controller: ScheduledController, env: Bindings): Promise<void> {
  try {
    assertProductionConfig(env)
  } catch (err) {
    // Fail closed: no pass below runs (no write, no send) until configuration is fixed. Name only
    // the missing binding, exactly like the HTTP path's onError — never a value.
    console.error("scheduled tick aborted", err instanceof ProductionConfigError ? err.message : err instanceof Error ? err.name : typeof err)
    return
  }

  const telegram = createTelegramContract(env.DB, createStudentBotClient(env), env.TELEGRAM_CHAT_ID ?? "")
  // The monthly leaderboard post is switched off separately from the rest (TELEGRAM.md §8), gated
  // the same way TELEGRAM_ENABLED is: at composition time, by handing the monthly sweep a contract
  // over the no-op client. The board still computes, publishes and serves in-app — only the post
  // is suppressed. It still claims and records its telegram_posts row, exactly as the globally
  // disabled path does, so switching monthly back on cannot backfill a burst of past months.
  const monthlyTelegram =
    env.TELEGRAM_MONTHLY_ENABLED === "true"
      ? telegram
      : createTelegramContract(env.DB, createNoOpBotClient(), env.TELEGRAM_CHAT_ID ?? "")

  if (controller.cron === HOURLY_CRON) {
    const now = Date.now()
    await runMaterializePass({
      materializeTemplates: (days, materializeNow) =>
        materializeTemplates({ db: env.DB, bank: createBankContract(env.DB), random: () => Math.random() }, days, materializeNow),
      now: () => now,
      telegram: env.TELEGRAM_ENABLED === "true" && env.TELEGRAM_BOT_TOKEN ? createTelegramSender(env.TELEGRAM_BOT_TOKEN) : null,
      email: env.ALERT_EMAIL && env.EMAIL_ALERT_ADDRESS ? createEmailSender(env.ALERT_EMAIL, env.EMAIL_ALERT_ADDRESS) : null,
      alertChatId: env.TELEGRAM_ALERT_CHAT_ID ?? null,
      alertEmailAddress: env.EMAIL_ALERT_ADDRESS ?? null,
    })
    await runWeeklyRetrySweep((weekStart) => computeWeeklyBoards({ db: env.DB, kv: env.CACHE }, weekStart), mostRecentlyElapsedWeekStart(now), telegram)
    await runMonthlyRetrySweep((monthStart) => computeMonthlyBoards({ db: env.DB, kv: env.CACHE }, monthStart), mostRecentlyElapsedMonthStart(now), monthlyTelegram)
    return
  }

  if (controller.cron === WEEKLY_CRON) {
    const now = Date.now()
    await runWeeklyPass((weekStart) => computeWeeklyBoards({ db: env.DB, kv: env.CACHE }, weekStart), mostRecentlyElapsedWeekStart(now), telegram)
    return
  }

  if (controller.cron !== MINUTE_TICK_CRON) return

  const runDeps: RunDeps = { db: env.DB, kv: env.CACHE, bank: createBankContract(env.DB), now: () => Date.now(), hash: sha256Hex }
  const fixedNow = (now: number): RunDeps => ({ ...runDeps, now: () => now })

  const schedulerDeps: SchedulerDeps = {
    listDuePrepare: (now, limit) => listDuePrepareIds(fixedNow(now), now, limit),
    openRoom: (quizId, now) => openRoom(fixedNow(now), quizId),
    listDueClose: (now, limit) => listDueCloseQuizzes(fixedNow(now), now, limit),
    listFailedPosts: (limit) => listFailedPosts(env.DB, limit),
    telegram: env.TELEGRAM_BOT_TOKEN ? createTelegramSender(env.TELEGRAM_BOT_TOKEN) : null,
    email: env.ALERT_EMAIL && env.EMAIL_ALERT_ADDRESS ? createEmailSender(env.ALERT_EMAIL, env.EMAIL_ALERT_ADDRESS) : null,
    alertChatId: env.TELEGRAM_ALERT_CHAT_ID ?? null,
    alertEmailAddress: env.EMAIL_ALERT_ADDRESS ?? null,
    now: () => Date.now(),
  }

  await runPreparePass(schedulerDeps)
  await runFailureAlertsPass(schedulerDeps)
  await runClosePass(schedulerDeps, createCloseQuiz(env.DB, env.CACHE, createOnQuizClosed(telegram)))
  await runAnnouncePass({ listDueAnnounce: (now, limit) => listDueAnnounce(env.DB, now, limit), now: () => Date.now() }, telegram)
  await runCancelledNotifyPass({ listDueCancelledNotifications: (limit) => listDueCancelledNotifications(env.DB, limit) }, telegram)
}

export default Object.assign(app, { scheduled })
