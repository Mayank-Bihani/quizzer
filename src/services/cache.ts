// KV: jwks:*, role:<uid>, unit:<quizId>:<unitPosition> as redacted UnitContent only, board:<quizId|weekStart>, monthboard:<monthStart>. Personal clocks/drafts never in shared content; use fresh values directly on cache miss — MODULES.md.

import type { BoardSummary, ServedQuestion, UnitContent } from "../core/contracts"
import type { FullRankedBoard } from "../db/results"

function unitCacheKey(quizId: string, unitPosition: number): string {
  return `unit:${quizId}:${unitPosition}`
}

function isUnitContentShape(value: unknown): value is UnitContent {
  if (typeof value !== "object" || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.unitPosition === "number" &&
    typeof v.unitCount === "number" &&
    typeof v.questionCount === "number" &&
    typeof v.kind === "string" &&
    typeof v.timeLimitSec === "number" &&
    Array.isArray(v.questions)
  )
}

// A miss, a KV outage, or a corrupt stored value are all treated the same way: the caller falls
// back to the freshly constructed value already in memory. KV is acceleration, never authority.
export async function getCachedUnitContent(
  kv: KVNamespace,
  quizId: string,
  unitPosition: number
): Promise<UnitContent | null> {
  let raw: string | null
  try {
    raw = await kv.get(unitCacheKey(quizId, unitPosition))
  } catch {
    return null
  }
  if (raw === null) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    return isUnitContentShape(parsed) ? parsed : null
  } catch {
    return null
  }
}

// Element-by-element copy that keeps the real option count: an MCQ carries 4 options (CAT) or 5
// (XAT past-year QA/VA). Rebuilding a fixed four here silently dropped option E on the way into
// KV, so the first cached read served a five-option question as four — and a tuple cast hid it
// from the compiler. Widen this if ServedQuestion["options"] ever grows another arity.
function copyOptions(options: ServedQuestion["options"]): ServedQuestion["options"] {
  if (options === null) return null
  return options.length === 5
    ? [options[0], options[1], options[2], options[3], options[4]]
    : [options[0], options[1], options[2], options[3]]
}

// Rebuilds the payload field by field. `content` is typed UnitContent, but TypeScript's
// structural typing would silently accept a ServedUnit here too (it has every UnitContent field
// plus participant clocks) — spreading it would leak those clocks into shared KV. Never spread.
export async function putCachedUnitContent(
  kv: KVNamespace,
  quizId: string,
  unitPosition: number,
  content: UnitContent
): Promise<void> {
  const safe: UnitContent = {
    unitPosition: content.unitPosition,
    unitCount: content.unitCount,
    questionCount: content.questionCount,
    kind: content.kind,
    timeLimitSec: content.timeLimitSec,
    passage:
      content.passage === null
        ? null
        : { title: content.passage.title, bodyMd: content.passage.bodyMd, imageUrl: content.passage.imageUrl },
    questions: content.questions.map((q) => ({
      position: q.position,
      subPosition: q.subPosition,
      format: q.format,
      bodyMd: q.bodyMd,
      imageUrl: q.imageUrl,
      options: copyOptions(q.options),
    })),
  }
  try {
    await kv.put(unitCacheKey(quizId, unitPosition), JSON.stringify(safe))
  } catch {
    // write failure is not fatal — caller already has `content` and serves it directly
  }
}

function boardCacheKey(quizId: string): string {
  return `board:${quizId}`
}

function isFullRankedBoardShape(value: unknown): value is FullRankedBoard {
  if (typeof value !== "object" || value === null) return false
  const v = value as Record<string, unknown>
  return typeof v.participantCount === "number" && typeof v.boardComputedAt === "number" && Array.isArray(v.ranked)
}

// Never the source of publication truth: only ever warmed from an already-committed D1 board
// (AC-7), and every read here still requires the caller to have independently checked
// board_computed_at against D1 — a stale or failed cache can never unlock or hide a real result.
export async function getCachedBoard(kv: KVNamespace, quizId: string): Promise<FullRankedBoard | null> {
  let raw: string | null
  try {
    raw = await kv.get(boardCacheKey(quizId))
  } catch {
    return null
  }
  if (raw === null) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    return isFullRankedBoardShape(parsed) ? parsed : null
  } catch {
    return null
  }
}

export async function putCachedBoard(kv: KVNamespace, quizId: string, board: FullRankedBoard): Promise<void> {
  const safe: FullRankedBoard = {
    participantCount: board.participantCount,
    boardComputedAt: board.boardComputedAt,
    ranked: board.ranked.map((r) => ({ userId: r.userId, name: r.name, totalScore: r.totalScore, totalTimeMs: r.totalTimeMs, rank: r.rank })),
  }
  try {
    await kv.put(boardCacheKey(quizId), JSON.stringify(safe))
  } catch {
    // write failure is not fatal — the committed D1 write already succeeded independently
  }
}

function weeklyBoardCacheKey(weekStart: string): string {
  return `board:${weekStart}`
}

function isBoardSummaryArrayShape(value: unknown): value is BoardSummary[] {
  if (!Array.isArray(value)) return false
  return value.every((entry) => {
    if (typeof entry !== "object" || entry === null) return false
    const v = entry as Record<string, unknown>
    return typeof v.type === "string" && typeof v.weekStart === "string" && Array.isArray(v.top10)
  })
}

// A warm-only projection of an already-committed weekly publish — never consulted by the paginated
// read path (which needs an authoritative row count top10 alone cannot provide), only written here
// so the key exists for other/future consumers without risking a stale or truncated total.
export async function getCachedWeeklyBoard(kv: KVNamespace, weekStart: string): Promise<BoardSummary[] | null> {
  let raw: string | null
  try {
    raw = await kv.get(weeklyBoardCacheKey(weekStart))
  } catch {
    return null
  }
  if (raw === null) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    return isBoardSummaryArrayShape(parsed) ? parsed : null
  } catch {
    return null
  }
}

export async function putCachedWeeklyBoard(kv: KVNamespace, weekStart: string, boards: BoardSummary[]): Promise<void> {
  const safe: BoardSummary[] = boards.map((b) => ({
    type: b.type,
    weekStart: b.weekStart,
    top10: b.top10.map((r) => ({ rank: r.rank, userId: r.userId, name: r.name, totalScore: r.totalScore, quizzesTaken: r.quizzesTaken })),
  }))
  try {
    await kv.put(weeklyBoardCacheKey(weekStart), JSON.stringify(safe))
  } catch {
    // write failure is not fatal — the committed D1 publish already succeeded independently
  }
}

// Deliberately NOT `board:${monthStart}` — a month-start date is exactly as "YYYY-MM-DD"-shaped
// as a week-start date and would silently collide with weeklyBoardCacheKey's entry for the same
// calendar date. A distinct prefix is required, not stylistic.
function monthlyBoardCacheKey(monthStart: string): string {
  return `monthboard:${monthStart}`
}

export async function getCachedMonthlyBoard(kv: KVNamespace, monthStart: string): Promise<BoardSummary[] | null> {
  let raw: string | null
  try {
    raw = await kv.get(monthlyBoardCacheKey(monthStart))
  } catch {
    return null
  }
  if (raw === null) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    return isBoardSummaryArrayShape(parsed) ? parsed : null
  } catch {
    return null
  }
}

export async function putCachedMonthlyBoard(kv: KVNamespace, monthStart: string, boards: BoardSummary[]): Promise<void> {
  const safe: BoardSummary[] = boards.map((b) => ({
    type: b.type,
    weekStart: b.weekStart,
    top10: b.top10.map((r) => ({ rank: r.rank, userId: r.userId, name: r.name, totalScore: r.totalScore, quizzesTaken: r.quizzesTaken })),
  }))
  try {
    await kv.put(monthlyBoardCacheKey(monthStart), JSON.stringify(safe))
  } catch {
    // write failure is not fatal — the committed D1 publish already succeeded independently
  }
}
