-- 007_create_trial_attempts.sql
-- Create tables for trial attempts and per-quiz reports inside a trial attempt.

BEGIN;

CREATE TABLE IF NOT EXISTS trial_attempts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trial_id INTEGER NOT NULL REFERENCES trials(id) ON DELETE CASCADE,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  finished_at TIMESTAMP WITH TIME ZONE,
  time_spent_ms BIGINT,
  total_score INTEGER,
  status VARCHAR(50) NOT NULL DEFAULT 'in_progress',
  report_json JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_trial_attempts_user_trial ON trial_attempts(user_id, trial_id);

CREATE TABLE IF NOT EXISTS trial_attempt_quizzes (
  id SERIAL PRIMARY KEY,
  trial_attempt_id INTEGER NOT NULL REFERENCES trial_attempts(id) ON DELETE CASCADE,
  quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  display_order INTEGER NOT NULL DEFAULT 0,
  report_json JSONB,
  score INTEGER
);

CREATE INDEX IF NOT EXISTS ix_trial_attempt_quizzes_trial_attempt ON trial_attempt_quizzes(trial_attempt_id);

COMMIT;
