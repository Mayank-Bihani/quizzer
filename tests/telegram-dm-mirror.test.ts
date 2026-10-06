import { describe, expect, it, vi } from "vitest"
import { createDmMirroringBotClient, parseDmChatIds } from "../src/services/telegram"
import type { BotApiClient, SendResult } from "../src/services/telegram"

function stubClient(results: Record<string, SendResult> = {}, fallback: SendResult = { ok: true, messageId: "1" }) {
  const sent: { chatId: string; text: string }[] = []
  const client: BotApiClient = {
    async sendMessage(chatId, text) {
      sent.push({ chatId, text })
      return results[chatId] ?? fallback
    },
    async getMe() {
      return { ok: true }
    },
  }
  return { client, sent }
}

describe("parseDmChatIds", () => {
  it("treats an unset or blank var as no recipients", () => {
    expect(parseDmChatIds(undefined)).toEqual([])
    expect(parseDmChatIds("")).toEqual([])
    expect(parseDmChatIds("   ")).toEqual([])
  })

  it("splits a comma-separated list and trims surrounding whitespace", () => {
    expect(parseDmChatIds("1041738235, 1473152368")).toEqual(["1041738235", "1473152368"])
  })

  it("drops empty entries from trailing or doubled commas", () => {
    expect(parseDmChatIds("111,,222,")).toEqual(["111", "222"])
  })

  it("dedupes a repeated id so nobody is messaged twice", () => {
    expect(parseDmChatIds("111,222,111")).toEqual(["111", "222"])
  })
})

describe("createDmMirroringBotClient", () => {
  it("sends to the primary chat first, then mirrors the same text to each DM recipient", async () => {
    const { client, sent } = stubClient()
    const mirrored = createDmMirroringBotClient(client, ["111", "222"])

    await mirrored.sendMessage("-100", "quiz starting soon")

    expect(sent).toEqual([
      { chatId: "-100", text: "quiz starting soon" },
      { chatId: "111", text: "quiz starting soon" },
      { chatId: "222", text: "quiz starting soon" },
    ])
  })

  it("returns the primary chat's result verbatim, not a DM's", async () => {
    const { client } = stubClient({ "-100": { ok: true, messageId: "group-42" }, "111": { ok: true, messageId: "dm-99" } })
    const mirrored = createDmMirroringBotClient(client, ["111"])

    const result = await mirrored.sendMessage("-100", "hello")

    expect(result).toEqual({ ok: true, messageId: "group-42" })
  })

  it("still reports success when a DM recipient has blocked the bot", async () => {
    const { client, sent } = stubClient({ "111": { ok: false, permanent: true, error: "forbidden: bot blocked by user" } })
    const mirrored = createDmMirroringBotClient(client, ["111", "222"])

    const result = await mirrored.sendMessage("-100", "hello")

    expect(result.ok).toBe(true)
    // A blocked recipient must not stop the remaining recipients.
    expect(sent.map((s) => s.chatId)).toEqual(["-100", "111", "222"])
  })

  it("skips the DM fan-out entirely when the primary send fails, so a retry cannot double-send", async () => {
    const { client, sent } = stubClient({ "-100": { ok: false, permanent: false, error: "server error 502" } })
    const mirrored = createDmMirroringBotClient(client, ["111", "222"])

    const result = await mirrored.sendMessage("-100", "hello")

    expect(result.ok).toBe(false)
    expect(sent.map((s) => s.chatId)).toEqual(["-100"])
  })

  it("never double-posts when a DM id is also the primary chat id", async () => {
    const { client, sent } = stubClient()
    const mirrored = createDmMirroringBotClient(client, ["-100", "111"])

    await mirrored.sendMessage("-100", "hello")

    expect(sent.map((s) => s.chatId)).toEqual(["-100", "111"])
  })

  it("adds no sends at all when the recipient list is empty", async () => {
    const { client, sent } = stubClient()
    const mirrored = createDmMirroringBotClient(client, [])

    const result = await mirrored.sendMessage("-100", "hello")

    expect(result.ok).toBe(true)
    expect(sent).toEqual([{ chatId: "-100", text: "hello" }])
  })

  it("mirrors every section of a multi-message post, not just the first", async () => {
    const { client, sent } = stubClient()
    const mirrored = createDmMirroringBotClient(client, ["111"])

    await mirrored.sendMessage("-100", "verbal board")
    await mirrored.sendMessage("-100", "quant board")

    expect(sent.filter((s) => s.chatId === "111").map((s) => s.text)).toEqual(["verbal board", "quant board"])
  })

  it("delegates getMe to the wrapped client", async () => {
    const getMe = vi.fn(async () => ({ ok: true }))
    const mirrored = createDmMirroringBotClient({ async sendMessage() { return { ok: true, messageId: "1" } }, getMe }, ["111"])

    await expect(mirrored.getMe()).resolves.toEqual({ ok: true })
    expect(getMe).toHaveBeenCalledTimes(1)
  })

  it("does not log a recipient's chat id when a DM fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined)
    const { client } = stubClient({ "1041738235": { ok: false, permanent: true, error: "forbidden" } })
    const mirrored = createDmMirroringBotClient(client, ["1041738235"])

    await mirrored.sendMessage("-100", "hello")

    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0]?.[0])).not.toContain("1041738235")
    warn.mockRestore()
  })
})
