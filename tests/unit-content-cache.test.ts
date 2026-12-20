import { env } from "cloudflare:test"
import { describe, expect, it } from "vitest"
import type { UnitContent } from "../src/core/contracts"
import { getCachedUnitContent, putCachedUnitContent } from "../src/services/cache"

function unit(options: UnitContent["questions"][number]["options"]): UnitContent {
  return {
    unitPosition: 1,
    unitCount: 1,
    questionCount: 1,
    kind: "standalone",
    timeLimitSec: 60,
    passage: null,
    questions: [{ position: 1, subPosition: 1, format: "mcq", bodyMd: "Body", imageUrl: null, options }],
  }
}

// putCachedUnitContent rebuilds the payload field by field (so participant clocks can never leak
// into shared KV). That rebuild used to hardcode four options, which silently dropped option E on
// a five-option XAT question — invisible to the compiler behind a tuple cast, and invisible to the
// service tests, which only ever read the fresh in-memory value, never the cached one.
describe("unit content cache round-trip", () => {
  it("preserves all five options of a five-option MCQ", async () => {
    await putCachedUnitContent(env.CACHE, "quiz-5", 1, unit(["A1", "B1", "C1", "D1", "E1"]))
    const cached = await getCachedUnitContent(env.CACHE, "quiz-5", 1)
    expect(cached?.questions[0]?.options).toEqual(["A1", "B1", "C1", "D1", "E1"])
  })

  it("keeps a four-option MCQ at four — no empty fifth option", async () => {
    await putCachedUnitContent(env.CACHE, "quiz-4", 1, unit(["A1", "B1", "C1", "D1"]))
    const cached = await getCachedUnitContent(env.CACHE, "quiz-4", 1)
    expect(cached?.questions[0]?.options).toEqual(["A1", "B1", "C1", "D1"])
  })

  it("keeps tita questions optionless", async () => {
    await putCachedUnitContent(env.CACHE, "quiz-t", 1, unit(null))
    const cached = await getCachedUnitContent(env.CACHE, "quiz-t", 1)
    expect(cached?.questions[0]?.options).toBeNull()
  })

  it("still refuses to carry participant clocks into KV", async () => {
    const leaky = { ...unit(["A1", "B1", "C1", "D1", "E1"]), startedAt: 1, deadlineAt: 2, submitByAt: 3 }
    await putCachedUnitContent(env.CACHE, "quiz-leak", 1, leaky as UnitContent)
    const cached = await getCachedUnitContent(env.CACHE, "quiz-leak", 1)
    expect(cached).not.toHaveProperty("startedAt")
    expect(cached).not.toHaveProperty("deadlineAt")
    expect(cached).not.toHaveProperty("submitByAt")
  })
})
