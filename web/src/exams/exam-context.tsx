import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type ExamId = "cat" | "cuet" | "clat" | "gmat";

export type ExamDefinition = {
  id: ExamId;
  name: string;
};

export const EXAMS: Record<ExamId, ExamDefinition> = {
  cat: {
    id: "cat",
    name: "CAT",
  },
  cuet: {
    id: "cuet",
    name: "CUET UG",
  },
  clat: {
    id: "clat",
    name: "CLAT",
  },
  gmat: {
    id: "gmat",
    name: "GMAT Focus",
  },
};

export const EXAM_LIST = Object.values(EXAMS);

function isExamId(value: string | null): value is ExamId {
  return value !== null && Object.hasOwn(EXAMS, value);
}

function storageKey(userId: string): string {
  return `quizzer:selected-exam:${userId}`;
}

type ExamSelectionState = {
  selectedExam: ExamDefinition | null;
  selectExam: (examId: ExamId) => Promise<void>;
};

const ExamSelectionContext = createContext<ExamSelectionState | null>(null);

export function ExamSelectionProvider({
  userId,
  initialExamId = null,
  persistExam,
  children,
}: {
  userId: string;
  initialExamId?: ExamId | null;
  persistExam?: (examId: ExamId) => Promise<void>;
  children: ReactNode;
}) {
  const [selectedExamId, setSelectedExamId] = useState<ExamId | null>(() => {
    if (persistExam || initialExamId) return initialExamId;
    const stored = localStorage.getItem(storageKey(userId));
    return isExamId(stored) ? stored : null;
  });

  const selectExam = useCallback(
    async (examId: ExamId) => {
      await persistExam?.(examId);
      localStorage.setItem(storageKey(userId), examId);
      setSelectedExamId(examId);
    },
    [persistExam, userId],
  );

  const value = useMemo<ExamSelectionState>(
    () => ({
      selectedExam: selectedExamId ? EXAMS[selectedExamId] : null,
      selectExam,
    }),
    [selectExam, selectedExamId],
  );

  return (
    <ExamSelectionContext.Provider value={value}>
      {children}
    </ExamSelectionContext.Provider>
  );
}

export function useExamSelection(): ExamSelectionState {
  const selection = useContext(ExamSelectionContext);
  if (!selection) {
    throw new Error(
      "useExamSelection must be used inside ExamSelectionProvider.",
    );
  }
  return selection;
}
