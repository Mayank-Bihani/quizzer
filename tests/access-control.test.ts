import { env } from "cloudflare:test"
import { beforeEach, describe, expect, it, vi } from "vitest"
import app from "../src/index"
import { jwksResponse, makeGoogleKeyPair, signGoogleIdToken } from "./helpers/google"

function sessionCookie(response: Response): string {
  const match = (response.headers.get("set-cookie") ?? "").match(/quizzer_session=([^;]*)/)
  if (!match?.[1]) throw new Error("missing session cookie")
  return match[1]
}

async function signIn(email = `${crypto.randomUUID()}@example.com`) {
  const kid = crypto.randomUUID()
  const { privateKey, jwk } = await makeGoogleKeyPair(kid)
  const sub = crypto.randomUUID()
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => jwksResponse([jwk])),
  )
  const idToken = await signGoogleIdToken(privateKey, kid, env.GOOGLE_CLIENT_ID, {
    sub,
    email,
  })
  const response = await app.request(
    "/api/auth/google",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ idToken }),
    },
    env,
  )
  vi.unstubAllGlobals()
  return {
    cookie: sessionCookie(response),
    idToken,
    jwk,
    kid,
    privateKey,
    sub,
    email,
    user: await response.json<{ id: string; role: string }>(),
  }
}

function authed(path: string, cookie: string, init: RequestInit = {}) {
  return app.request(
    path,
    {
      ...init,
      headers: {
        ...(init.headers as Record<string, string> | undefined),
        cookie: `quizzer_session=${cookie}`,
      },
    },
    env,
  )
}

beforeEach(async () => {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM admin_scopes"),
    env.DB.prepare("DELETE FROM user_exam_memberships"),
    env.DB.prepare("DELETE FROM questions"),
    env.DB.prepare("DELETE FROM passages"),
    env.DB.prepare("DELETE FROM users"),
  ])
})

describe("exam registration and scoped administration", () => {
  it("records an authenticated student's selected exam", async () => {
    const student = await signIn()

    const response = await authed("/api/auth/exam", student.cookie, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ examId: "clat" }),
    })

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ activeExam: "clat" })
    const membership = await env.DB.prepare("SELECT exam_id FROM user_exam_memberships WHERE user_id = ?").bind(student.user.id).first<{ exam_id: string }>()
    expect(membership?.exam_id).toBe("clat")
  })

  it("keeps the people roster superadmin-only", async () => {
    const admin = await signIn()
    await env.DB.prepare("UPDATE users SET role = 'admin' WHERE id = ?").bind(admin.user.id).run()
    await env.CACHE.delete(`role:${admin.user.id}`)

    const response = await authed("/api/admin/users", admin.cookie)

    expect(response.status).toBe(403)
  })

  it("lets a superadmin assign only an exam the teacher registered for", async () => {
    const owner = await signIn(env.SUPERADMIN_EMAIL)
    const teacher = await signIn()
    await authed("/api/auth/exam", teacher.cookie, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ examId: "clat" }),
    })

    const rejected = await authed(`/api/admin/users/${teacher.user.id}/access`, owner.cookie, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        role: "admin",
        examId: "cat",
        subjects: ["verbal"],
      }),
    })
    expect(rejected.status).toBe(409)

    const assigned = await authed(`/api/admin/users/${teacher.user.id}/access`, owner.cookie, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        role: "admin",
        examId: "clat",
        subjects: ["verbal"],
      }),
    })

    expect(assigned.status).toBe(200)
    expect(await assigned.json()).toMatchObject({
      role: "admin",
      adminScopes: [{ examId: "clat", subjects: ["verbal"] }],
    })
  })

  it("shows an admin only questions in the assigned exam and subject", async () => {
    const teacher = await signIn()
    await env.DB.prepare("UPDATE users SET role = 'admin', active_exam = 'clat' WHERE id = ?").bind(teacher.user.id).run()
    await env.DB.prepare("INSERT INTO admin_scopes (user_id, exam_id, subject_key) VALUES (?, 'clat', 'verbal')").bind(teacher.user.id).run()
    await env.CACHE.delete(`role:${teacher.user.id}`)

    const creator = teacher.user.id
    for (const [id, examId, type] of [
      ["cat-verbal", "cat", "verbal"],
      ["clat-verbal", "clat", "verbal"],
      ["clat-quant", "clat", "quant"],
    ]) {
      await env.DB.prepare(
        `INSERT INTO questions
          (id, exam_id, type, topic, difficulty, format, body_md, explanation_md, created_by, created_at)
         VALUES (?, ?, ?, 'Topic', 'easy', 'tita', ?, 'Explanation', ?, ?)`,
      )
        .bind(id, examId, type, id, creator, Date.now())
        .run()
    }

    const response = await authed("/api/bank/questions", teacher.cookie)
    const body = await response.json<{ items: Array<{ id: string }> }>()

    expect(response.status).toBe(200)
    expect(body.items.map((question) => question.id)).toEqual(["clat-verbal"])
  })
})

describe("blocked accounts", () => {
  it("revokes an existing session and rejects repeat Google sign-in", async () => {
    const owner = await signIn(env.SUPERADMIN_EMAIL)
    const student = await signIn()

    const block = await authed(`/api/admin/users/${student.user.id}/block`, owner.cookie, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ blocked: true }),
    })
    expect(block.status).toBe(200)

    expect((await authed("/api/auth/me", student.cookie)).status).toBe(401)

    const repeatToken = await signGoogleIdToken(student.privateKey, student.kid, env.GOOGLE_CLIENT_ID, {
      sub: student.sub,
      email: student.email,
    })
    await env.CACHE.delete("jwks:google")
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jwksResponse([student.jwk])),
    )
    const repeat = await app.request(
      "/api/auth/google",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ idToken: repeatToken }),
      },
      env,
    )
    vi.unstubAllGlobals()
    expect(repeat.status).toBe(403)
  })
})
