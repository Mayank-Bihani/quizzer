-- Multi-exam tenancy and recoverable account access controls.
-- Existing content and accounts pre-date multi-exam support, so they are assigned to CAT.

ALTER TABLE users ADD COLUMN active_exam TEXT;
ALTER TABLE users ADD COLUMN blocked_at INTEGER;
ALTER TABLE users ADD COLUMN blocked_by TEXT;

ALTER TABLE quiz_templates ADD COLUMN exam_id TEXT NOT NULL DEFAULT 'cat';
ALTER TABLE quizzes ADD COLUMN exam_id TEXT NOT NULL DEFAULT 'cat';
ALTER TABLE passages ADD COLUMN exam_id TEXT NOT NULL DEFAULT 'cat';
ALTER TABLE questions ADD COLUMN exam_id TEXT NOT NULL DEFAULT 'cat';

CREATE TABLE user_exam_memberships (
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exam_id       TEXT NOT NULL,
  registered_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, exam_id)
);

INSERT INTO user_exam_memberships (user_id, exam_id, registered_at)
SELECT id, 'cat', created_at FROM users;

CREATE TABLE admin_scopes (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exam_id     TEXT NOT NULL,
  subject_key TEXT NOT NULL,
  PRIMARY KEY (user_id, exam_id, subject_key)
);

INSERT INTO admin_scopes (user_id, exam_id, subject_key)
SELECT id, 'cat', '*' FROM users WHERE role IN ('admin', 'superadmin');

CREATE INDEX idx_admin_scopes_exam ON admin_scopes(exam_id, subject_key);
CREATE INDEX idx_quiz_templates_exam ON quiz_templates(exam_id, type);
CREATE INDEX idx_quizzes_exam ON quizzes(exam_id, status);
CREATE INDEX idx_passages_exam ON passages(exam_id, type);
CREATE INDEX idx_questions_exam_unused ON questions(exam_id, type, difficulty)
  WHERE used_in_quiz_id IS NULL;
