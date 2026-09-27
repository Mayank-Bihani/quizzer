import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { EXAMS, ExamSelectionProvider, useExamSelection } from "./exam-context";

function SelectionProbe() {
  const { selectedExam, selectExam } = useExamSelection();
  return (
    <div>
      <span>{selectedExam?.name ?? "No exam"}</span>
      <button type="button" onClick={() => selectExam("gmat")}>
        Choose GMAT
      </button>
    </div>
  );
}

describe("exam catalogue", () => {
  it("stores only the identity needed by the compact exam picker", () => {
    expect(Object.values(EXAMS).map((exam) => exam.name)).toEqual([
      "CAT",
      "CUET UG",
      "CLAT",
      "GMAT Focus",
    ]);
    expect(Object.keys(EXAMS.gmat)).toEqual(["id", "name"]);
  });
});

describe("ExamSelectionProvider", () => {
  beforeEach(() => {
    const values = new Map<string, string>();
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        clear: () => values.clear(),
        getItem: (key: string) => values.get(key) ?? null,
        removeItem: (key: string) => values.delete(key),
        setItem: (key: string, value: string) => values.set(key, value),
      },
    });
  });

  it("starts without an exam for a student who has not chosen one", () => {
    render(
      <ExamSelectionProvider userId="student-1">
        <SelectionProbe />
      </ExamSelectionProvider>,
    );

    expect(screen.getByText("No exam")).toBeInTheDocument();
  });

  it("persists the chosen exam for only the signed-in user", async () => {
    const user = userEvent.setup();
    const view = render(
      <ExamSelectionProvider userId="student-1">
        <SelectionProbe />
      </ExamSelectionProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Choose GMAT" }));
    expect(screen.getByText("GMAT Focus")).toBeInTheDocument();

    view.unmount();
    render(
      <ExamSelectionProvider userId="student-2">
        <SelectionProbe />
      </ExamSelectionProvider>,
    );
    expect(screen.getByText("No exam")).toBeInTheDocument();
  });

  it("ignores a stale or tampered stored exam id", () => {
    localStorage.setItem("quizzer:selected-exam:student-1", "made-up-exam");

    render(
      <ExamSelectionProvider userId="student-1">
        <SelectionProbe />
      </ExamSelectionProvider>,
    );

    expect(screen.getByText("No exam")).toBeInTheDocument();
  });

  it("uses the server-side active exam instead of stale browser state", () => {
    localStorage.setItem("quizzer:selected-exam:student-1", "gmat");

    render(
      <ExamSelectionProvider userId="student-1" initialExamId="clat">
        <SelectionProbe />
      </ExamSelectionProvider>,
    );

    expect(screen.getByText("CLAT")).toBeInTheDocument();
  });

  it("does not revive browser state when the authenticated account has no active exam", () => {
    localStorage.setItem("quizzer:selected-exam:student-1", "gmat");

    render(
      <ExamSelectionProvider
        userId="student-1"
        persistExam={async () => undefined}
      >
        <SelectionProbe />
      </ExamSelectionProvider>,
    );

    expect(screen.getByText("No exam")).toBeInTheDocument();
  });
});
