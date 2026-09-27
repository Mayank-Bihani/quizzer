import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ExamSelectionProvider } from "../../exams/exam-context";
import {
  HistoryPage,
  HomePage,
  ProfilePage,
  WeeklyBoardPage,
} from "./StudentPages";

const { history, monthlyBoard, openQuizzes, upcomingQuizzes, weeklyBoard } =
  vi.hoisted(() => ({
    history: vi.fn(),
    monthlyBoard: vi.fn(),
    openQuizzes: vi.fn(),
    upcomingQuizzes: vi.fn(),
    weeklyBoard: vi.fn(),
  }));

vi.mock("../../auth/AuthProvider", () => ({
  useAuth: () => ({
    user: {
      id: "student-1",
      name: "Priya",
      pictureUrl: null,
      role: "student",
    },
  }),
}));

vi.mock("../../api/client", () => ({
  ApiRequestError: class ApiRequestError extends Error {
    constructor(
      public status: number,
      message: string,
    ) {
      super(message);
    }
  },
  api: {
    history,
    monthlyBoard,
    openQuizzes,
    upcomingQuizzes,
    weeklyBoard,
  },
}));

function renderForGmat(page: React.ReactNode) {
  localStorage.setItem("quizzer:selected-exam:student-1", "gmat");
  return render(
    <ExamSelectionProvider userId="student-1">
      <MemoryRouter>{page}</MemoryRouter>
    </ExamSelectionProvider>,
  );
}

describe("exam-specific student pages", () => {
  beforeEach(() => {
    const values = new Map<string, string>();
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
    });
    history.mockReset();
    monthlyBoard.mockReset();
    openQuizzes.mockReset();
    upcomingQuizzes.mockReset();
    weeklyBoard.mockReset();
  });

  it("loads the selected exam through the standard student home endpoints", async () => {
    openQuizzes.mockResolvedValue({ quizzes: [] });
    upcomingQuizzes.mockResolvedValue({ quizzes: [] });
    history.mockResolvedValue({ items: [], total: 0, limit: 3, offset: 0 });
    renderForGmat(<HomePage />);

    expect(
      await screen.findByRole("heading", { name: "Open now" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Upcoming" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Your recent quizzes" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Data Insights")).not.toBeInTheDocument();
    expect(openQuizzes).toHaveBeenCalledOnce();
    expect(upcomingQuizzes).toHaveBeenCalledOnce();
    expect(history).toHaveBeenCalledWith({ limit: 3 });
  });

  it("loads history using the exam stored on the authenticated account", async () => {
    history.mockResolvedValue({ items: [], total: 0, limit: 20, offset: 0 });
    renderForGmat(<HistoryPage />);

    expect(
      await screen.findByRole("heading", { name: "Your history" }),
    ).toBeInTheDocument();
    expect(history).toHaveBeenCalledWith({ limit: 20, offset: 0 });
  });

  it("uses the standard leaderboard structure without listing exam subjects", () => {
    renderForGmat(<WeeklyBoardPage />);

    expect(
      screen.getByRole("heading", { name: "Leaderboards" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Quantitative Reasoning"),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Data Insights")).not.toBeInTheDocument();
    expect(weeklyBoard).not.toHaveBeenCalled();
  });

  it("keeps exam switching inside the student profile", () => {
    renderForGmat(<ProfilePage />);

    expect(screen.getByText("GMAT Focus")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Change exam" })).toHaveAttribute(
      "href",
      "/choose-exam?returnTo=%2Fprofile",
    );
  });
});
