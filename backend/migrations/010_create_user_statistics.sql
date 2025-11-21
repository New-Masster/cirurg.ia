-- 010_create_user_statistics.sql
-- Migration standalone para criar a tabela `user_statistics` (idempotente).
-- Execução recomendada:
-- psql "$DB_URL" -v ON_ERROR_STOP=1 -f backend/migrations/010_create_user_statistics.sql

BEGIN;

-- Cria tabela (idempotente)
CREATE TABLE IF NOT EXISTS user_statistics (
    user_id INTEGER PRIMARY KEY,
    time_active_ms BIGINT NOT NULL DEFAULT 0,
    questions_answered INTEGER NOT NULL DEFAULT 0,
    cumulative_points NUMERIC NOT NULL DEFAULT 0,
    quizzes_answered INTEGER NOT NULL DEFAULT 0,
    trials_answered INTEGER NOT NULL DEFAULT 0,
    updated_at timestamptz DEFAULT now()
);

-- Adiciona FK idempotente para users
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_user_statistics_user') THEN
        ALTER TABLE user_statistics ADD CONSTRAINT fk_user_statistics_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
END$$;

COMMIT;
