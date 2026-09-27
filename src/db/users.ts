// users table; AuthContract — requireAuth, requireRole, currentUser, getUserById; requireRole and currentUser both read the same role:<uid> KV cache with a D1 fallback — no separate D1-direct path for requireRole — AUTH.md §3.2-3.5, §4-5; CONTRACTS.md §2

import type { CurrentUser, ExamId, Role } from "../core/contracts"
import type { AdminScopeSummary, AdminUserSummary } from "../core/api"
import type { VerifiedGoogleIdentity } from "../services/jwt"

const ROLES: readonly Role[] = ["student", "admin", "superadmin"]

function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value)
}

function roleCacheKey(userId: string): string {
  return `role:${userId}`
}

type UserRow = {
  id: string
  name: string
  role: string
  picture_url: string | null
  email: string
  created_at: number
  active_exam: ExamId | null
  blocked_at: number | null
}

function toCurrentUser(row: Pick<UserRow, "id" | "name" | "role" | "picture_url" | "active_exam">): CurrentUser {
  return {
    id: row.id,
    name: row.name,
    role: row.role as Role,
    pictureUrl: row.picture_url,
    activeExam: row.active_exam,
  }
}

function toAdminUserSummary(row: UserRow, registeredExams: ExamId[] = [], adminScopes: AdminScopeSummary[] = []): AdminUserSummary {
  return {
    ...toCurrentUser(row),
    email: row.email,
    createdAt: row.created_at,
    registeredExams,
    adminScopes,
    blockedAt: row.blocked_at,
  }
}

export class UserPersistenceError extends Error {
  constructor() {
    super("user identity write failed")
    this.name = "UserPersistenceError"
  }
}

export class BlockedAccountError extends Error {
  constructor() {
    super("account blocked")
    this.name = "BlockedAccountError"
  }
}

export async function findOrCreateByGoogleIdentity(db: D1Database, identity: VerifiedGoogleIdentity, now: () => number): Promise<CurrentUser> {
  const candidateId = crypto.randomUUID()
  const existing = await db.prepare("SELECT blocked_at FROM users WHERE google_sub = ?").bind(identity.sub).first<{ blocked_at: number | null }>()
  if (existing?.blocked_at !== null && existing?.blocked_at !== undefined) {
    throw new BlockedAccountError()
  }
  let row: UserRow | null
  try {
    row = await db
      .prepare(
        `INSERT INTO users (id, google_sub, email, name, picture_url, role, created_at)
         VALUES (?, ?, ?, ?, ?, 'student', ?)
         ON CONFLICT(google_sub) DO UPDATE SET
           email = excluded.email,
           name = excluded.name,
           picture_url = excluded.picture_url
         RETURNING id, name, role, picture_url, email, created_at, active_exam, blocked_at`,
      )
      .bind(candidateId, identity.sub, identity.email, identity.name, identity.pictureUrl, now())
      .first<UserRow>()
  } catch {
    throw new UserPersistenceError()
  }
  if (!row) throw new UserPersistenceError()
  return toCurrentUser(row)
}

export async function getUserById(db: D1Database, id: string): Promise<CurrentUser | null> {
  const row = await db
    .prepare("SELECT id, name, role, picture_url, active_exam FROM users WHERE id = ? AND blocked_at IS NULL")
    .bind(id)
    .first<Pick<UserRow, "id" | "name" | "role" | "picture_url" | "active_exam">>()
  return row ? toCurrentUser(row) : null
}

export async function listUsers(db: D1Database): Promise<AdminUserSummary[]> {
  const [users, memberships, scopes] = await Promise.all([
    db.prepare("SELECT id, name, role, picture_url, email, created_at, active_exam, blocked_at FROM users ORDER BY created_at ASC, id ASC").all<UserRow>(),
    db.prepare("SELECT user_id, exam_id FROM user_exam_memberships ORDER BY registered_at ASC, exam_id ASC").all<{ user_id: string; exam_id: ExamId }>(),
    db.prepare("SELECT user_id, exam_id, subject_key FROM admin_scopes ORDER BY exam_id ASC, subject_key ASC").all<{ user_id: string; exam_id: ExamId; subject_key: string }>(),
  ])

  const examsByUser = new Map<string, ExamId[]>()
  for (const membership of memberships.results) {
    const list = examsByUser.get(membership.user_id) ?? []
    list.push(membership.exam_id)
    examsByUser.set(membership.user_id, list)
  }
  const scopeMap = new Map<string, Map<ExamId, string[]>>()
  for (const scope of scopes.results) {
    const byExam = scopeMap.get(scope.user_id) ?? new Map<ExamId, string[]>()
    const subjects = byExam.get(scope.exam_id) ?? []
    subjects.push(scope.subject_key)
    byExam.set(scope.exam_id, subjects)
    scopeMap.set(scope.user_id, byExam)
  }

  return users.results.map((row) =>
    toAdminUserSummary(
      row,
      examsByUser.get(row.id) ?? [],
      [...(scopeMap.get(row.id)?.entries() ?? [])].map(([examId, subjects]) => ({ examId, subjects })),
    ),
  )
}

export async function selectUserExam(db: D1Database, userId: string, examId: ExamId, now: number): Promise<CurrentUser | null> {
  await db.batch([
    db
      .prepare(
        `INSERT INTO user_exam_memberships (user_id, exam_id, registered_at)
         VALUES (?, ?, ?)
         ON CONFLICT(user_id, exam_id) DO NOTHING`,
      )
      .bind(userId, examId, now),
    db.prepare("UPDATE users SET active_exam = ? WHERE id = ? AND blocked_at IS NULL").bind(examId, userId),
  ])
  return getUserById(db, userId)
}

export type AdminAccessScope = { examId: ExamId; subjects: string[] }

export async function getAdminAccessScope(db: D1Database, user: CurrentUser): Promise<AdminAccessScope | null> {
  const examId = user.activeExam ?? "cat"
  if (user.role === "superadmin") return { examId, subjects: ["*"] }
  const { results } = await db.prepare("SELECT subject_key FROM admin_scopes WHERE user_id = ? AND exam_id = ? ORDER BY subject_key ASC").bind(user.id, examId).all<{ subject_key: string }>()
  if (results.length > 0) return { examId, subjects: results.map((row) => row.subject_key) }
  const assigned = await db.prepare("SELECT 1 AS found FROM admin_scopes WHERE user_id = ? LIMIT 1").bind(user.id).first<{ found: number }>()
  return assigned ? null : { examId: "cat", subjects: ["*"] }
}

export type SetUserAccessResult = { ok: true; user: AdminUserSummary } | { ok: false; reason: "not_found" | "not_registered" }

export async function setUserAccess(db: D1Database, kv: KVNamespace, targetId: string, role: "student" | "admin", scope?: AdminAccessScope): Promise<SetUserAccessResult> {
  const target = await db.prepare("SELECT id FROM users WHERE id = ?").bind(targetId).first()
  if (!target) return { ok: false, reason: "not_found" }
  if (role === "admin") {
    if (!scope) return { ok: false, reason: "not_registered" }
    const membership = await db.prepare("SELECT 1 AS found FROM user_exam_memberships WHERE user_id = ? AND exam_id = ?").bind(targetId, scope.examId).first<{ found: number }>()
    if (!membership) return { ok: false, reason: "not_registered" }
  }

  const statements = [
    db.prepare("UPDATE users SET role = ?, active_exam = COALESCE(?, active_exam) WHERE id = ?").bind(role, scope?.examId ?? null, targetId),
    db.prepare("DELETE FROM admin_scopes WHERE user_id = ?").bind(targetId),
  ]
  if (role === "admin" && scope) {
    for (const subject of scope.subjects) {
      statements.push(db.prepare("INSERT INTO admin_scopes (user_id, exam_id, subject_key) VALUES (?, ?, ?)").bind(targetId, scope.examId, subject))
    }
  }
  await db.batch(statements)
  try {
    await kv.delete(roleCacheKey(targetId))
  } catch {
    // D1 is authoritative; cache invalidation remains best effort.
  }
  const users = await listUsers(db)
  const user = users.find((candidate) => candidate.id === targetId)
  if (!user) throw new UserPersistenceError()
  return { ok: true, user }
}

export type SetUserBlockedResult = { ok: true; user: AdminUserSummary } | { ok: false; reason: "not_found" | "self" | "last_superadmin" }

export async function setUserBlocked(db: D1Database, actorId: string, targetId: string, blocked: boolean, now: number): Promise<SetUserBlockedResult> {
  if (actorId === targetId && blocked) return { ok: false, reason: "self" }
  const target = await db.prepare("SELECT role FROM users WHERE id = ?").bind(targetId).first<{ role: Role }>()
  if (!target) return { ok: false, reason: "not_found" }
  if (blocked && target.role === "superadmin") {
    const count = await db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'superadmin' AND blocked_at IS NULL").first<{ count: number }>()
    if ((count?.count ?? 0) <= 1) return { ok: false, reason: "last_superadmin" }
  }
  await db
    .prepare("UPDATE users SET blocked_at = ?, blocked_by = ? WHERE id = ?")
    .bind(blocked ? now : null, blocked ? actorId : null, targetId)
    .run()
  const users = await listUsers(db)
  const user = users.find((candidate) => candidate.id === targetId)
  if (!user) throw new UserPersistenceError()
  return { ok: true, user }
}

export async function getRole(db: D1Database, kv: KVNamespace, userId: string): Promise<Role | null> {
  let cached: string | null = null
  try {
    cached = await kv.get(roleCacheKey(userId))
  } catch {
    cached = null
  }
  if (isRole(cached)) return cached

  const row = await db.prepare("SELECT role FROM users WHERE id = ?").bind(userId).first<{ role: string }>()
  if (!row) return null
  const role = row.role as Role

  try {
    await kv.put(roleCacheKey(userId), role)
  } catch {
    // Cache-write failure never invalidates a correct D1 read.
  }
  return role
}

export async function bootstrapSuperadminIfNeeded(db: D1Database, userId: string, verifiedEmail: string, superadminEmail: string): Promise<void> {
  const normalizedVerified = verifiedEmail.trim().toLowerCase()
  const normalizedConfigured = superadminEmail.trim().toLowerCase()
  if (!normalizedConfigured || normalizedVerified !== normalizedConfigured) return

  await db
    .prepare(
      `UPDATE users
       SET role = 'superadmin'
       WHERE id = ?
         AND NOT EXISTS (SELECT 1 FROM users WHERE role = 'superadmin')`,
    )
    .bind(userId)
    .run()
}

export type SetUserRoleResult = { ok: true; user: AdminUserSummary } | { ok: false; reason: "not_found" | "last_superadmin" }

export async function setUserRole(db: D1Database, kv: KVNamespace, targetId: string, role: Role): Promise<SetUserRoleResult> {
  const result = await db
    .prepare(
      `UPDATE users
       SET role = ?
       WHERE id = ?
         AND NOT (
           role = 'superadmin'
           AND ? != 'superadmin'
           AND (SELECT COUNT(*) FROM users WHERE role = 'superadmin') <= 1
         )`,
    )
    .bind(role, targetId, role)
    .run()

  if (result.meta.changes !== 1) {
    const exists = await db.prepare("SELECT id FROM users WHERE id = ?").bind(targetId).first()
    return { ok: false, reason: exists ? "last_superadmin" : "not_found" }
  }

  try {
    await kv.delete(roleCacheKey(targetId))
  } catch {
    // A correct, durable D1 write must not be undone by a best-effort cache invalidation failure.
  }

  const row = await db.prepare("SELECT id, name, role, picture_url, email, created_at, active_exam, blocked_at FROM users WHERE id = ?").bind(targetId).first<UserRow>()
  if (!row) throw new UserPersistenceError()
  return { ok: true, user: toAdminUserSummary(row) }
}
