import type { ExamId } from "./contracts"

export const EXAM_IDS: readonly ExamId[] = ["cat", "cuet", "clat", "gmat"]

export function isExamId(value: unknown): value is ExamId {
  return typeof value === "string" && (EXAM_IDS as readonly string[]).includes(value)
}
