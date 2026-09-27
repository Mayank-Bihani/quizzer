import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it } from "vitest";
import { ExamSelectionProvider } from "../exams/exam-context";
import { AdminShell, StudentShell, SuperadminShell } from "./Shells";

beforeEach(() => {
  const values = new Map([["quizzer:selected-exam:student-1", "cat"]]);
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
  });
});

it("keeps people management out of an exam admin workspace", () => {
  render(
    <ExamSelectionProvider userId="admin-1" initialExamId="clat">
      <MemoryRouter initialEntries={["/admin"]}>
        <AdminShell
          user={{
            id: "admin-1",
            name: "CLAT Teacher",
            pictureUrl: null,
            role: "admin",
            activeExam: "clat",
          }}
        >
          Admin content
        </AdminShell>
      </MemoryRouter>
    </ExamSelectionProvider>,
  );

  expect(screen.getByText("CLAT workspace")).toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: "People & access" }),
  ).not.toBeInTheDocument();
});

it("gives superadmins a separate people and access console", () => {
  render(
    <MemoryRouter initialEntries={["/superadmin"]}>
      <SuperadminShell
        user={{
          id: "owner-1",
          name: "Owner",
          pictureUrl: null,
          role: "superadmin",
          activeExam: "cat",
        }}
      >
        Superadmin content
      </SuperadminShell>
    </MemoryRouter>,
  );

  expect(screen.getByText("Superadmin")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "People & access" })).toHaveAttribute(
    "href",
    "/superadmin/people",
  );
});

it("keeps exam switching out of the global student shell", () => {
  render(
    <ExamSelectionProvider userId="student-1">
      <MemoryRouter initialEntries={["/history?offset=20"]}>
        <StudentShell
          user={{
            id: "student-1",
            name: "Priya Shah",
            pictureUrl: null,
            role: "student",
            activeExam: null,
          }}
        >
          History content
        </StudentShell>
      </MemoryRouter>
    </ExamSelectionProvider>,
  );

  expect(
    screen.queryByRole("link", { name: /switch exam/i }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Priya Shah" })).toHaveAttribute(
    "href",
    "/profile",
  );
});
