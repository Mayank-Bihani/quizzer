import type { OptionLetter, QuestionFull } from "../../../src/core/contracts";

const FOUR: readonly OptionLetter[] = ["A", "B", "C", "D"];
const FIVE: readonly OptionLetter[] = ["A", "B", "C", "D", "E"];

/** The option letters a question actually has: A-D, plus E on 5-option (XAT-style) questions. */
export function mcqLetters(question: Pick<QuestionFull, "optionE">): readonly OptionLetter[] {
  return question.optionE !== null && question.optionE !== undefined ? FIVE : FOUR;
}

/** Option letters for a served unit's `options` array (4 or 5 entries). */
export function lettersForCount(count: number): readonly OptionLetter[] {
  return count >= 5 ? FIVE : FOUR;
}

export function optionText(
  question: Pick<QuestionFull, "optionA" | "optionB" | "optionC" | "optionD" | "optionE">,
  letter: OptionLetter,
): string | null {
  return {
    A: question.optionA,
    B: question.optionB,
    C: question.optionC,
    D: question.optionD,
    E: question.optionE,
  }[letter];
}
