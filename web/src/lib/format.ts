import type {
  OptionLetter,
  QuestionFull,
  QuizType,
} from "../../../src/core/contracts";

const OPTION_LETTERS: readonly OptionLetter[] = ["A", "B", "C", "D", "E"];

export const quizTypeLabels: Record<QuizType, string> = {
  verbal: "Verbal",
  quant: "Quant",
  lr: "Logical Reasoning",
};

export function formatDateTime(timestamp: number): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(timestamp);
}

export function formatDuration(milliseconds: number): string {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`
    : `${minutes}:${String(rest).padStart(2, "0")}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

// An MCQ carries 4 options (CAT) or 5 (XAT past-year QA/VA, where optionE is non-null) —
// migrations/0007_five_option_mcq.sql. Every option list in the UI letters by index off this, so
// a four-option question never renders a blank fifth row.
export function mcqOptionEntries(
  question: Pick<
    QuestionFull,
    "optionA" | "optionB" | "optionC" | "optionD" | "optionE"
  >,
): { letter: OptionLetter; text: string }[] {
  const texts = [
    question.optionA,
    question.optionB,
    question.optionC,
    question.optionD,
    question.optionE,
  ];
  return texts.flatMap((text, index) =>
    text === null
      ? []
      : [{ letter: OPTION_LETTERS[index] as OptionLetter, text }],
  );
}
