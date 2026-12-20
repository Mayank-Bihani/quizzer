-- Five-option MCQ support, for XAT past-year papers (XAT QA/VA ships 5 options, CAT ships 4).
--
-- `option_e` is nullable and the import layer accepts 4 OR 5 non-empty options, so every existing
-- 4-option row stays valid and untouched. Both `correct_option` and `answers.chosen_option` widen
-- from 'A'..'D' to 'A'..'E'. SQLite cannot alter a CHECK in place, so both tables are rebuilt,
-- preserving every column, constraint and index verbatim apart from the widened CHECK and the new
-- column. `answers` carries live quiz history: the copy is a straight 1:1 INSERT ... SELECT, no
-- row filtered, defaulted or rewritten.
--
-- `option_e` joins the freeze set described in 0001_init.sql: once `used_in_quiz_id` is stamped,
-- the PATCH handler rejects an edit to it exactly as it does option_a..d (BANK.md §7).
--
-- ORDERING IS LOAD-BEARING on `questions`, which is a parent — quiz_questions.question_id
-- references it. D1 always enforces foreign keys (PRAGMA foreign_keys = on, not changeable), and
-- `defer_foreign_keys` only moves the check to the end of the transaction: DROP TABLE questions
-- performs an implicit DELETE FROM that counts one outstanding violation per quiz_questions row,
-- and that tally is only decremented by re-inserting the parent rows *under the referenced name*.
-- Copying into a `questions_new` and renaming it in afterwards therefore commits with a non-zero
-- tally and fails with "FOREIGN KEY constraint failed". So: stage the rows aside, drop, recreate
-- under the same name, and insert the rows back. A rename is also not an option — with foreign
-- keys on, ALTER TABLE RENAME rewrites other tables' REFERENCES clauses to follow the old table.
--
-- `answers` has no dependents, so it takes the ordinary create/copy/drop/rename path.

PRAGMA defer_foreign_keys = true;

-- ---------------------------------------------------------------- questions
CREATE TABLE questions_backup AS SELECT * FROM questions;

DROP TABLE questions;

CREATE TABLE questions (
  id                   TEXT PRIMARY KEY,
  type                 TEXT NOT NULL CHECK (type IN ('verbal', 'quant', 'lr')),
  topic                TEXT NOT NULL,
  subtopic             TEXT,
  difficulty           TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  format               TEXT NOT NULL CHECK (format IN ('mcq', 'tita')),
  passage_id           TEXT REFERENCES passages(id),
  group_position       INTEGER,
  body_md              TEXT NOT NULL,
  image_key            TEXT,
  option_a             TEXT,
  option_b             TEXT,
  option_c             TEXT,
  option_d             TEXT,
  option_e             TEXT,             -- NULL on a 4-option MCQ, never set on tita
  correct_option       TEXT CHECK (correct_option IN ('A', 'B', 'C', 'D', 'E')),
  numeric_answer       REAL,
  numeric_tolerance    REAL,
  explanation_md       TEXT NOT NULL,
  source               TEXT,
  used_in_quiz_id      TEXT REFERENCES quizzes(id),
  used_in_quiz_number  INTEGER,
  import_id            TEXT,
  created_by           TEXT NOT NULL REFERENCES users(id),
  created_at           INTEGER NOT NULL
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
FROM questions_backup;

DROP TABLE questions_backup;

CREATE INDEX idx_questions_passage_id ON questions(passage_id);
CREATE INDEX idx_questions_used_in_quiz_id ON questions(used_in_quiz_id);
CREATE INDEX idx_questions_unused ON questions(type, difficulty)
  WHERE used_in_quiz_id IS NULL;
CREATE INDEX idx_questions_import_id ON questions(import_id);

-- ---------------------------------------------------------------- answers
CREATE TABLE answers_new (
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

INSERT INTO answers_new (
  quiz_id, user_id, question_id, position, unit_position, status, chosen_option, numeric_value,
  is_correct, marks
)
SELECT
  quiz_id, user_id, question_id, position, unit_position, status, chosen_option, numeric_value,
  is_correct, marks
FROM answers;

DROP TABLE answers;
ALTER TABLE answers_new RENAME TO answers;

CREATE INDEX idx_answers_question_id ON answers(question_id);
