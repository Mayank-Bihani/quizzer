import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import { ExamSelectionProvider } from "./exam-context";
import { ExamChooserPage, RequireExamSelection } from "./ExamChooserPage";

function installStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      clear: () => values.clear(),
      getItem: (key: string) => values.get(key) ?? null,
      removeItem: (key: string) => values.delete(key),
      setItem: (key: string, value: string) => values.set(key, value),
    },
  });
}

function renderRoutes(initialEntry = "/choose-exam") {
  return render(
    <ExamSelectionProvider userId="student-1">
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/choose-exam" element={<ExamChooserPage />} />
          <Route element={<RequireExamSelection />}>
            <Route element={<Outlet />}>
              <Route path="/" element={<h1>Student home</h1>} />
              <Route path="/history" element={<h1>History</h1>} />
              <Route path="/join" element={<h1>Join a live quiz</h1>} />
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>
    </ExamSelectionProvider>,
  );
}

describe("ExamChooserPage", () => {
  beforeEach(() => installStorage());

  it("shows a compact choice without explaining or comparing exams", () => {
    renderRoutes();

    expect(
      screen.getByRole("heading", { name: "Choose your exam" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "CAT" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "CUET UG" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "CLAT" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "GMAT Focus" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Legal Reasoning")).not.toBeInTheDocument();
    expect(screen.queryByText("Data Insights")).not.toBeInTheDocument();
    expect(screen.queryByText("Programme preparing")).not.toBeInTheDocument();
  });

  it("selects an exam and continues to the student home", async () => {
    const user = userEvent.setup();
    renderRoutes();

    await user.click(screen.getByRole("button", { name: "Choose GMAT Focus" }));

    expect(
      await screen.findByRole("heading", { name: "Student home" }),
    ).toBeInTheDocument();
  });

  it("returns to the requested safe route after switching", async () => {
    const user = userEvent.setup();
    renderRoutes("/choose-exam?returnTo=%2Fhistory");

    await user.click(screen.getByRole("button", { name: "Choose CAT" }));

    expect(
      await screen.findByRole("heading", { name: "History" }),
    ).toBeInTheDocument();
  });
});

describe("RequireExamSelection", () => {
  it("sends a first-time student to exam choice", () => {
    installStorage();
    renderRoutes("/");

    expect(
      screen.getByRole("heading", { name: "Choose your exam" }),
    ).toBeInTheDocument();
  });

  it("lets a returning student continue with their remembered exam", () => {
    installStorage({ "quizzer:selected-exam:student-1": "cat" });
    renderRoutes("/");

    expect(
      screen.getByRole("heading", { name: "Student home" }),
    ).toBeInTheDocument();
  });
});
