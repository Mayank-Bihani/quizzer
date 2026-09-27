import { useEffect, useState } from "react";
import {
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  EXAM_LIST,
  useExamSelection,
  type ExamDefinition,
} from "./exam-context";

function safeInternalPath(value: string | null): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return "/";
  }
  return value;
}

function ExamCard({ exam }: { exam: ExamDefinition }) {
  const { selectedExam, selectExam } = useExamSelection();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const isCurrent = selectedExam?.id === exam.id;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const choose = async () => {
    setBusy(true);
    setError(null);
    try {
      await selectExam(exam.id);
      navigate(safeInternalPath(search.get("returnTo")), { replace: true });
    } catch {
      setError("The exam could not be changed. Try again.");
      setBusy(false);
    }
  };

  return (
    <article className={`exam-card exam-card--${exam.id}`}>
      <div className="exam-card__mast">
        <span className="exam-card__monogram" aria-hidden="true">
          {exam.name.slice(0, 2)}
        </span>
        <div className="grow min-zero">
          <div className="exam-card__title-row">
            <h2>{exam.name}</h2>
            {isCurrent && <span className="badge b-open">Current</span>}
          </div>
        </div>
      </div>
      <div className="exam-card__foot">
        <button
          className={isCurrent ? "btn sec" : "btn"}
          type="button"
          onClick={() => void choose()}
          disabled={busy}
        >
          {busy
            ? "Saving…"
            : isCurrent
              ? `Continue with ${exam.name}`
              : `Choose ${exam.name}`}
        </button>
      </div>
      {error && (
        <p className="tiny form-error" role="alert">
          {error}
        </p>
      )}
    </article>
  );
}

export function ExamChooserPage({
  userName,
  onSignOut,
}: {
  userName?: string;
  onSignOut?: () => void;
} = {}) {
  useEffect(() => {
    document.title = "Choose your exam · Quizzer";
  }, []);

  return (
    <main className="exam-choice">
      <header className="exam-choice__top">
        <img src="/assets/brand/quizzer-logo.png" alt="Quizzer" />
        {userName && (
          <div className="exam-choice__account">
            <span className="tiny truncate">Signed in as {userName}</span>
            {onSignOut && (
              <button className="link-button" type="button" onClick={onSignOut}>
                Sign out
              </button>
            )}
          </div>
        )}
      </header>
      <section
        className="exam-choice__intro"
        aria-labelledby="exam-choice-title"
      >
        <div className="eyebrow">Quizzer</div>
        <h1 id="exam-choice-title">Choose your exam</h1>
        <p>
          Select the exam you want to practise. You can change it later from
          Profile.
        </p>
      </section>
      <section className="exam-grid" aria-label="Available exams">
        {EXAM_LIST.map((exam) => (
          <ExamCard exam={exam} key={exam.id} />
        ))}
      </section>
      <p className="exam-choice__note tiny">
        Your account and progress remain available when you change exams.
      </p>
    </main>
  );
}

export function RequireExamSelection() {
  const { selectedExam } = useExamSelection();
  const location = useLocation();
  if (!selectedExam) {
    const returnTo = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to={`/choose-exam?returnTo=${encodeURIComponent(returnTo)}`}
        replace
      />
    );
  }
  return <Outlet />;
}
