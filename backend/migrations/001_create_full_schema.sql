-- 001_create_schema.sql
-- Cria o esquema completo necessário para a aplicação.
-- Idempotente quando executado em um banco novo (usa CREATE TABLE IF NOT EXISTS e CREATE INDEX IF NOT EXISTS).
-- Observação: este script NÃO cria triggers; regras de negócio (ex.: garantir exatamente 1 alternativa correta)
-- devem ser aplicadas pela aplicação. O DB contém um índice parcial para evitar >1 alternativa correta por pergunta.
--
-- Versão: 2025-11-10
-- Execução: psql -f 001_create_full_schema.sql

BEGIN;

-- 1) Users
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    matricula VARCHAR(255) UNIQUE,
    name VARCHAR(255) NOT NULL,
    hashed_password TEXT NOT NULL,
    role VARCHAR(64) NOT NULL DEFAULT 'estudante',
    reset_code VARCHAR(255),
    reset_code_expiry timestamptz,
    avatar TEXT,
    created_by VARCHAR(255),
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz
);

-- 2) Categories
CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz
);

-- 3) Quizzes
CREATE TABLE IF NOT EXISTS quizzes (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    category_id INTEGER,
    resume TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'draft',
    created_by INTEGER,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz,
    CONSTRAINT chk_quizzes_status CHECK (status IN ('draft','published','archived'))
);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_quizzes_category') THEN
        ALTER TABLE quizzes ADD CONSTRAINT fk_quizzes_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_quizzes_created_by') THEN
        ALTER TABLE quizzes ADD CONSTRAINT fk_quizzes_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
    END IF;
END$$;

CREATE INDEX IF NOT EXISTS ix_quizzes_status ON quizzes(status);

-- 4) Questions
CREATE TABLE IF NOT EXISTS questions (
    id SERIAL PRIMARY KEY,
    text TEXT NOT NULL,
    photo VARCHAR(1024),
    base_points INTEGER NOT NULL DEFAULT 1,
    created_by INTEGER,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz
);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_questions_created_by') THEN
        ALTER TABLE questions ADD CONSTRAINT fk_questions_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
    END IF;
END$$;

CREATE INDEX IF NOT EXISTS ix_questions_created_by ON questions(created_by);

-- 5) Quiz <-> Question association (quiz_questions)
CREATE TABLE IF NOT EXISTS quiz_questions (
    quiz_id INTEGER NOT NULL,
    question_id INTEGER NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    shuffle_answers BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (quiz_id, question_id)
);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_quiz_questions_quiz') THEN
        ALTER TABLE quiz_questions ADD CONSTRAINT fk_quiz_questions_quiz FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_quiz_questions_question') THEN
        ALTER TABLE quiz_questions ADD CONSTRAINT fk_quiz_questions_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE;
    END IF;
END$$;

-- Garantir display_order único por quiz (por opção)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_quiz_display_order') THEN
        ALTER TABLE quiz_questions ADD CONSTRAINT uq_quiz_display_order UNIQUE (quiz_id, display_order);
    END IF;
END$$;

-- 6) Answers
CREATE TABLE IF NOT EXISTS answers (
    id SERIAL PRIMARY KEY,
    question_id INTEGER NOT NULL,
    text TEXT NOT NULL,
    photo VARCHAR(1024),
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    explanation TEXT,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_by INTEGER,
    created_at timestamptz DEFAULT now()
);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_answers_question') THEN
        ALTER TABLE answers ADD CONSTRAINT fk_answers_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_answers_created_by') THEN
        ALTER TABLE answers ADD CONSTRAINT fk_answers_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
    END IF;
END$$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_question_display_order ON answers (question_id, display_order);
CREATE INDEX IF NOT EXISTS ix_answers_question_id ON answers (question_id);

-- Índice parcial que impede mais de uma alternativa correta por pergunta.
-- (garante "AT MOST ONE" correta); garantia "AT LEAST ONE" deve ser aplicada pela aplicação.
CREATE UNIQUE INDEX IF NOT EXISTS ux_one_correct_answer_per_question
ON answers (question_id)
WHERE is_correct = TRUE;

-- 7) Quiz Attempts
CREATE TABLE IF NOT EXISTS quiz_attempts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    quiz_id INTEGER NOT NULL,
    started_at timestamptz DEFAULT now(),
    finished_at timestamptz,
    time_spent_ms BIGINT,
    total_score INTEGER,
    status VARCHAR(32) NOT NULL DEFAULT 'in_progress',
    answers_json JSONB,
    report_json JSONB,
    created_at timestamptz DEFAULT now(),
    CONSTRAINT chk_quiz_attempts_status CHECK (status IN ('in_progress','finished','aborted'))
);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_quiz_attempts_user') THEN
        ALTER TABLE quiz_attempts ADD CONSTRAINT fk_quiz_attempts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_quiz_attempts_quiz') THEN
        ALTER TABLE quiz_attempts ADD CONSTRAINT fk_quiz_attempts_quiz FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE;
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_quiz_attempts_answers_json_maxsize') THEN
        ALTER TABLE quiz_attempts ADD CONSTRAINT ck_quiz_attempts_answers_json_maxsize CHECK (coalesce(octet_length(answers_json::text),0) <= 1048576);
    END IF;
END$$;

CREATE INDEX IF NOT EXISTS ix_quiz_attempts_user_quiz ON quiz_attempts (user_id, quiz_id);
CREATE INDEX IF NOT EXISTS ix_quiz_attempts_status ON quiz_attempts (status);

-- 8) Quiz Attempt Answers
CREATE TABLE IF NOT EXISTS quiz_attempt_answers (
    id SERIAL PRIMARY KEY,
    attempt_id INTEGER NOT NULL,
    quiz_id INTEGER NOT NULL,
    question_id INTEGER NOT NULL,
    selected_answer_id INTEGER,
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    points_awarded INTEGER,
    time_spent_ms BIGINT,
    created_at timestamptz DEFAULT now()
);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_qaa_attempt') THEN
        ALTER TABLE quiz_attempt_answers ADD CONSTRAINT fk_qaa_attempt FOREIGN KEY (attempt_id) REFERENCES quiz_attempts(id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_qaa_quiz') THEN
        ALTER TABLE quiz_attempt_answers ADD CONSTRAINT fk_qaa_quiz FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_qaa_question') THEN
        ALTER TABLE quiz_attempt_answers ADD CONSTRAINT fk_qaa_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_qaa_selected_answer') THEN
        ALTER TABLE quiz_attempt_answers ADD CONSTRAINT fk_qaa_selected_answer FOREIGN KEY (selected_answer_id) REFERENCES answers(id) ON DELETE SET NULL;
    END IF;
END$$;

CREATE INDEX IF NOT EXISTS ix_attempt_answer_attempt_question ON quiz_attempt_answers (attempt_id, question_id);

-- 9) Notifications
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    message TEXT NOT NULL,
    related_email VARCHAR(255),
    visibility VARCHAR(64) NOT NULL DEFAULT 'admin',
    created_at timestamptz DEFAULT now(),
    read_by TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'open',
    completed_by VARCHAR(255),
    completed_at timestamptz,
    payload TEXT
);

-- 10) Create a default super_admin user if not exists (email: admin@cirurgia.com / password: admin123)
-- Uses pgcrypto to generate a bcrypt hash; creation of the extension may require superuser privileges.
DO $$
BEGIN
    -- Try to create pgcrypto extension if possible; ignore errors (lack of privileges) but log.
    BEGIN
        CREATE EXTENSION IF NOT EXISTS pgcrypto;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'pgcrypto extension not created (may lack privileges): %', SQLERRM;
    END;

    -- Insert super admin only if not present
    PERFORM 1 FROM users WHERE email = 'admin@cirurgia.com';
    IF NOT FOUND THEN+++++++
        INSERT INTO users (email, matricula, name, hashed_password, role, created_by, created_at)
        VALUES (
            'admin@cirurgia.com',
            NULL,
            'Super Admin',
            crypt('admin123', gen_salt('bf')),
            'super_admin',
            'migration',
            now()
        );
    END IF;
END$$;

COMMIT;

-- End of 001_create_schema.sql