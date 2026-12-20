import { env } from "cloudflare:test"
import { describe, expect, it } from "vitest"
import { parseBankCsv } from "../src/core/csv"
import { commitImport } from "../src/db/bank"
import csvText from "../fixtures/bank/xat-pyq/xat-pyq.csv?raw"

// The XAT past-year set is the bank's five-option content (XAT ships 5 options where CAT ships 4)
// and the first to use `option_e` — fixtures/bank/xat-pyq/README.md records its provenance.
describe("fixtures/bank/xat-pyq", () => {
  it("parses with zero errors and is shaped the way the README claims", () => {
    const result = parseBankCsv(csvText)
    expect(result.errors).toEqual([])
    expect(result.questions).toHaveLength(981)
    expect(result.passages).toHaveLength(24)
    expect(result.questions.filter((q) => q.optionE !== null)).toHaveLength(978)
    expect(result.questions.filter((q) => q.correctOption === "E")).toHaveLength(194)
    expect([...new Set(result.questions.map((q) => q.topic))].sort()).toEqual([
      "XAT Quantitative Ability",
      "XAT Verbal Ability",
    ])
    // Every row carries the XAT topic prefix and a per-row provenance URL back to its source page.
    expect(result.questions.every((q) => q.topic.startsWith("XAT "))).toBe(true)
    expect(result.questions.every((q) => (q.source ?? "").includes("https://cracku.in/"))).toBe(true)
    // A five-option question must really have five non-empty options.
    expect(
      result.questions.every((q) => q.optionE === null || [q.optionA, q.optionB, q.optionC, q.optionD, q.optionE].every((o) => (o ?? "").length > 0))
    ).toBe(true)
  })


  it("commits through the real import path and comes back correct", async () => {
    const parsed = parseBankCsv(csvText)
    expect(parsed.errors).toEqual([])

    await env.DB.prepare("INSERT INTO users (id, google_sub, email, name, role, created_at) VALUES ('admin-x','sx','x@y.z','X','admin',1)").run()

    const passages = parsed.passages.map((p) => ({
      passageRef: p.passageRef, type: p.type, topic: p.topic, title: null,
      bodyMd: p.bodyMd, imageKey: p.imageFilename, source: p.source,
    }))
    const questions = parsed.questions.map((q) => ({
      type: q.type, topic: q.topic, subtopic: q.subtopic, difficulty: q.difficulty,
      format: q.format, passageRef: q.passageRef, groupPosition: q.groupPosition,
      bodyMd: q.bodyMd, imageKey: q.imageFilename,
      optionA: q.optionA, optionB: q.optionB, optionC: q.optionC, optionD: q.optionD,
      optionE: q.optionE, correctOption: q.correctOption,
      numericAnswer: q.numericAnswer, numericTolerance: q.numericTolerance,
      explanationMd: q.explanationMd, source: q.source,
    }))

    const { importId, counts: committed } = await commitImport(env.DB, "xat-pyq-test-import", { passages, questions }, "admin-x", () => Date.now())
    console.log("commit counts:", JSON.stringify(committed))
    expect(importId).toBeTruthy()

    const counts = await env.DB.prepare(
      `SELECT (SELECT COUNT(*) FROM questions) AS q,
              (SELECT COUNT(*) FROM passages) AS p,
              (SELECT COUNT(*) FROM questions WHERE option_e IS NOT NULL) AS five,
              (SELECT COUNT(*) FROM questions WHERE correct_option = 'E') AS e_ans,
              (SELECT COUNT(*) FROM questions WHERE passage_id IS NOT NULL) AS grouped,
              (SELECT COUNT(*) FROM questions WHERE topic LIKE 'XAT %') AS tagged`
    ).first<Record<string, number>>()
    console.log("after import:", JSON.stringify(counts))
    expect(counts?.q).toBe(parsed.questions.length)
    expect(counts?.p).toBe(parsed.passages.length)
    expect(counts?.five).toBe(978)
    expect(counts?.e_ans).toBe(194)
    expect(counts?.grouped).toBe(100)
    expect(counts?.tagged).toBe(parsed.questions.length)

    const sizes = await env.DB.prepare(
      "SELECT passage_id, COUNT(*) AS n FROM questions WHERE passage_id IS NOT NULL GROUP BY passage_id"
    ).all<{ passage_id: string; n: number }>()
    expect(sizes.results.every((r) => r.n >= 4 && r.n <= 8)).toBe(true)

    const sample = await env.DB.prepare(
      "SELECT option_a, option_b, option_c, option_d, option_e, correct_option, topic, subtopic FROM questions WHERE correct_option = 'E' AND option_e IS NOT NULL LIMIT 1"
    ).first<Record<string, string>>()
    console.log("sample E-answer row:", JSON.stringify(sample))
    expect(sample?.option_e).toBeTruthy()
    expect(sample?.topic?.startsWith("XAT ")).toBe(true)
  })
})
