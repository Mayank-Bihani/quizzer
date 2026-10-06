// Telegram Bot API client — sendMessage, getMe, editMessageText, pinChatMessage — TELEGRAM.md §3.2, §5

const FLOOD_CONTROL_MAX_RETRIES = 1 // one retry after a 429, using retry_after — never a tight loop
const SERVER_ERROR_MAX_ATTEMPTS = 3 // total attempts (initial + 2 retries) for 5xx/timeout
const DEFAULT_RETRY_AFTER_SEC = 1
const BACKOFF_BASE_MS = 500

export type SendResult = { ok: true; messageId: string } | { ok: false; permanent: boolean; error: string }
export type GetMeResult = { ok: boolean }

export type BotApiClient = {
  sendMessage(chatId: string, text: string): Promise<SendResult>
  getMe(): Promise<GetMeResult>
}

type FetchLike = typeof fetch
type SleepLike = (ms: number) => Promise<void>

async function realSleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

type TelegramResponseBody = {
  ok?: boolean
  result?: { message_id?: number; id?: number; is_bot?: boolean }
  parameters?: { retry_after?: number; migrate_to_chat_id?: number }
  description?: string
}

async function parseBody(res: Response): Promise<TelegramResponseBody> {
  try {
    return (await res.json()) as TelegramResponseBody
  } catch {
    return {}
  }
}

// Retry/backoff lives here, not in db/telegram.ts: the db layer only ever needs a final
// retryable/permanent classification and, on success, a message ID — TELEGRAM.md §5.
export function createTelegramBotClient(botToken: string, fetchImpl: FetchLike = fetch, sleep: SleepLike = realSleep): BotApiClient {
  const base = `https://api.telegram.org/bot${botToken}`

  async function sendMessage(chatId: string, text: string): Promise<SendResult> {
    let serverErrorAttempts = 0
    let floodRetries = 0

    for (;;) {
      let res: Response
      try {
        res = await fetchImpl(`${base}/sendMessage`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
        })
      } catch {
        serverErrorAttempts++
        if (serverErrorAttempts >= SERVER_ERROR_MAX_ATTEMPTS) return { ok: false, permanent: true, error: "network error: retries exhausted" }
        await sleep(BACKOFF_BASE_MS * serverErrorAttempts)
        continue
      }

      if (res.status === 200) {
        const body = await parseBody(res)
        return { ok: true, messageId: String(body.result?.message_id ?? "") }
      }

      if (res.status === 429) {
        if (floodRetries >= FLOOD_CONTROL_MAX_RETRIES) return { ok: false, permanent: true, error: "flood control: retries exhausted" }
        const body = await parseBody(res)
        floodRetries++
        await sleep((body.parameters?.retry_after ?? DEFAULT_RETRY_AFTER_SEC) * 1000)
        continue
      }

      if (res.status === 400) {
        const body = await parseBody(res)
        return { ok: false, permanent: true, error: `bad request: ${body.description ?? "malformed"}` }
      }

      if (res.status === 401) return { ok: false, permanent: true, error: "unauthorized: invalid or revoked token" }

      if (res.status === 403) {
        const body = await parseBody(res)
        const migrateTo = body.parameters?.migrate_to_chat_id
        return {
          ok: false,
          permanent: true,
          error: migrateTo !== undefined ? `forbidden: chat migrated to ${migrateTo}` : "forbidden: bot removed from group",
        }
      }

      if (res.status >= 500) {
        serverErrorAttempts++
        if (serverErrorAttempts >= SERVER_ERROR_MAX_ATTEMPTS) return { ok: false, permanent: true, error: `server error ${res.status}: retries exhausted` }
        await sleep(BACKOFF_BASE_MS * serverErrorAttempts)
        continue
      }

      return { ok: false, permanent: true, error: `unexpected status ${res.status}` }
    }
  }

  async function getMe(): Promise<GetMeResult> {
    try {
      const res = await fetchImpl(`${base}/getMe`)
      return { ok: res.status === 200 }
    } catch {
      return { ok: false }
    }
  }

  return { sendMessage, getMe }
}

// Extra DM recipients for the student-facing channel, read from TELEGRAM_DM_CHAT_IDS. These are
// numeric chat ids, never @usernames: the Bot API can only send to a chat_id, and there is no API
// to resolve a username to one. An id is obtained once, manually, from a getUpdates response after
// that person messages the bot — a bot cannot open a conversation itself (TELEGRAM.md §4.3), which
// is the same manual capture TELEGRAM_CHAT_ID itself needed.
export function parseDmChatIds(raw: string | undefined): string[] {
  if (!raw) return []
  const ids = raw
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id.length > 0)
  return [...new Set(ids)]
}

// Mirrors the group broadcast to individual DMs, so people outside the group get the same
// notifications without any change to what is sent or to claim-then-send idempotency: the claim
// row still covers the whole bundle, and the primary chat's result is what the db layer records.
//
// Mirroring is best-effort and deliberately subordinate to the group send:
//   - a failed DM never downgrades a successful group post (a recipient who blocks the bot returns
//     403, which must not mark the post failed and strand it for retry), and never stops the
//     remaining recipients;
//   - a failed group send skips the fan-out entirely, so the retry that follows re-sends to
//     everyone exactly once rather than DMing twice.
export function createDmMirroringBotClient(inner: BotApiClient, dmChatIds: string[]): BotApiClient {
  if (dmChatIds.length === 0) return inner

  return {
    async sendMessage(chatId: string, text: string): Promise<SendResult> {
      const primary = await inner.sendMessage(chatId, text)
      if (!primary.ok) return primary

      // Sequential, not parallel: Telegram's per-bot flood limits apply across chats, and the
      // client's own 429 handling is per-call.
      const targets = dmChatIds.filter((id) => id !== chatId)
      let failures = 0
      for (const target of targets) {
        const result = await inner.sendMessage(target, text)
        if (!result.ok) failures++
      }
      // Count only — a chat id identifies a person, and this layer follows listFailedPosts in
      // never logging a destination.
      if (failures > 0) console.warn(`telegram dm mirror: ${failures} of ${targets.length} recipients failed`)

      return primary
    },
    getMe: () => inner.getMe(),
  }
}

// TELEGRAM_ENABLED=false composition path — never calls fetch, so local/test runs exercise full
// claim-then-send idempotency without ever reaching api.telegram.org — TELEGRAM.md §8.
export function createNoOpBotClient(): BotApiClient {
  return {
    async sendMessage() {
      return { ok: true, messageId: "noop" }
    },
    async getMe() {
      return { ok: true }
    },
  }
}
