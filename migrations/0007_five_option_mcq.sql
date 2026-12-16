-- 5-option MCQs (XAT papers, and CAT 2006/2007, use options A-E).
--
-- Adds `questions.option_e` and widens two CHECK constraints from A-D to A-E:
-- `questions.correct_option` and `answers.chosen_option`. A 4-option question simply keeps
-- option_e NULL, so every existing row is unchanged.
--
-- SQLite cannot alter a CHECK constraint in place, so both tables are rebuilt. D1 enforces foreign
-- keys on every statement (PRAGMA foreign_keys=OFF is not honored, see 0004's comment), and
-- `questions` is the parent of quiz_questions/answers rows. The order below is what keeps that
-- legal inside D1's single migration transaction:
--
--   1. PRAGMA defer_foreign_keys = on, so FK checks run once, at commit.
--   2. Copy the rows to a plain backup table.
--   3. DROP the original. With deferred FKs, the implicit DELETE records one pending violation
--      per child row that pointed at it.
--   4. CREATE the new table under the SAME name (child tables reference it by name, so their FK
--      definitions are untouched) and INSERT the rows back. Each re-inserted parent row clears
--      the pending violations of the children that point at it.
--   5. DROP the backup and recreate the indexes.
--
-- If any row failed to come back, its children's violations would still be pending and the whole
-- migration would roll back with "FOREIGN KEY constraint failed": a partial copy cannot commit.
-- (Renaming a new table into place does not work: a rename does not clear pending violations,
-- and renaming the OLD table away would rewrite the children's FK targets to the old name.)
--
-- Every other column, default and constraint is copied verbatim from migrations/0001_init.sql.

PRAGMA defer_foreign_keys = on;

-- ============================================================================
-- questions
-- ============================================================================

CREATE TABLE questions_backup_0007 AS SELECT * FROM questions;

DROP TABLE questions;

CREATE TABLE questions (
  id                   TEXT PRIMARY KEY,
  type                 TEXT NOT NULL CHECK (type IN ('verbal', 'quant', 'lr')),
  topic                TEXT NOT NULL,
  subtopic             TEXT,
  difficulty           TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  format               TEXT NOT NULL CHECK (format IN ('mcq', 'tita')),
  passage_id           TEXT REFERENCES passages(id),   -- NULL = standalone question
  group_position       INTEGER,         -- 1..n within its passage group
  body_md              TEXT NOT NULL,   -- supports $LaTeX$
  image_key            TEXT,            -- R2 object key
  option_a             TEXT,
  option_b             TEXT,
  option_c             TEXT,
  option_d             TEXT,
  option_e             TEXT,            -- NULL on 4-option questions
  correct_option       TEXT CHECK (correct_option IN ('A', 'B', 'C', 'D', 'E')),
                                          -- 'E' only where option_e is set — excluded from student
                                          -- run payloads
  numeric_answer       REAL,             -- for tita
  numeric_tolerance    REAL,
  explanation_md       TEXT NOT NULL,    -- only in admin content or unlocked student review
  source               TEXT,
  used_in_quiz_id      TEXT REFERENCES quizzes(id),   -- NULL = unused. Never repeats
  used_in_quiz_number  INTEGER,
  import_id            TEXT,             -- BANK.md §3.3: chunked-import atomicity
  created_by           TEXT NOT NULL REFERENCES users(id),
  created_at           INTEGER NOT NULL,
  CHECK (correct_option IS NOT 'E' OR option_e IS NOT NULL)
);

INSERT INTO questions (
  id, type, topic, subtopic, difficulty, format, passage_id, group_position, body_md, image_key,
  option_a, option_b, option_c, option_d, option_e, correct_option, numeric_answer,
  numeric_tolerance, explanation_md, source, used_in_quiz_id, used_in_quiz_number, import_id,
  created_by, created_at
)
SELECT
  id, type, topic, subtopic, difficulty, format, passage_id, group_position, body_md, image_key,
  option_a, option_b, option_c, option_d, NULL, correct_option, numeric_answer,
  numeric_tolerance, explanation_md, source, used_in_quiz_id, used_in_quiz_number, import_id,
  created_by, created_at
FROM questions_backup_0007;

DROP TABLE questions_backup_0007;

CREATE INDEX idx_questions_passage_id ON questions(passage_id);
CREATE INDEX idx_questions_used_in_quiz_id ON questions(used_in_quiz_id);
-- the auto-pick hot path: WHERE used_in_quiz_id IS NULL AND type = ? AND difficulty = ?
CREATE INDEX idx_questions_unused ON questions(type, difficulty)
  WHERE used_in_quiz_id IS NULL;
CREATE INDEX idx_questions_import_id ON questions(import_id);

-- ============================================================================
-- answers (a child only: nothing references it)
-- ============================================================================

CREATE TABLE answers_backup_0007 AS SELECT * FROM answers;

DROP TABLE answers;

CREATE TABLE answers (
  quiz_id        TEXT NOT NULL,
  user_id        TEXT NOT NULL,
  question_id    TEXT NOT NULL,
  position       INTEGER NOT NULL,
  unit_position  INTEGER NOT NULL,
  status         TEXT NOT NULL CHECK (status IN ('answered', 'skipped', 'unanswered')),
  chosen_option  TEXT CHECK (chosen_option IN ('A', 'B', 'C', 'D', 'E')),
  numeric_value  REAL,
  is_correct     INTEGER CHECK (is_correct IN (0, 1)),
  marks          REAL NOT NULL DEFAULT 0,
  PRIMARY KEY (quiz_id, user_id, position),
  FOREIGN KEY (quiz_id, user_id, unit_position)
    REFERENCES participant_units(quiz_id, user_id, unit_position),
  FOREIGN KEY (quiz_id, position, question_id, unit_position)
    REFERENCES quiz_questions(quiz_id, position, question_id, unit_position),
  CHECK ((status = 'answered' AND is_correct IS NOT NULL AND
          ((chosen_option IS NOT NULL AND numeric_value IS NULL) OR
           (chosen_option IS NULL AND numeric_value IS NOT NULL))) OR
         (status IN ('skipped', 'unanswered') AND chosen_option IS NULL AND
          numeric_value IS NULL AND is_correct IS NULL AND marks = 0))
);

INSERT INTO answers (
  quiz_id, user_id, question_id, position, unit_position, status, chosen_option, numeric_value,
  is_correct, marks
)
SELECT
  quiz_id, user_id, question_id, position, unit_position, status, chosen_option, numeric_value,
  is_correct, marks
FROM answers_backup_0007;

DROP TABLE answers_backup_0007;

CREATE INDEX idx_answers_question_id ON answers(question_id);
