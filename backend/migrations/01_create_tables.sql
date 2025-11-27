-- 01_create_tables.sql
-- Unified create-only migration containing all tables and columns
-- Generated: 2025-11-26

BEGIN;

-- Ensure pgcrypto
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1) users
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
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz
);

-- 2) categories
CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz
);

-- 3) quizzes
CREATE TABLE IF NOT EXISTS quizzes (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    image TEXT,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    resume TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'draft',
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz,
    CONSTRAINT chk_quizzes_status CHECK (status IN ('draft','published','archived'))
);
CREATE INDEX IF NOT EXISTS ix_quizzes_status ON quizzes(status);

-- 4) questions
CREATE TABLE IF NOT EXISTS questions (
    id SERIAL PRIMARY KEY,
    text TEXT NOT NULL,
    photo VARCHAR(1024),
    base_points INTEGER NOT NULL DEFAULT 1,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz
);
CREATE INDEX IF NOT EXISTS ix_questions_created_by ON questions(created_by);

-- 5) quiz_questions
CREATE TABLE IF NOT EXISTS quiz_questions (
    quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    display_order INTEGER NOT NULL DEFAULT 0,
    shuffle_answers BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (quiz_id, question_id),
    CONSTRAINT uq_quiz_questions_display_order UNIQUE (quiz_id, display_order)
);

-- 6) answers
CREATE TABLE IF NOT EXISTS answers (
    id SERIAL PRIMARY KEY,
    question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    photo VARCHAR(1024),
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    explanation TEXT,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at timestamptz DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_question_display_order ON answers (question_id, display_order);
CREATE INDEX IF NOT EXISTS ix_answers_question_id ON answers (question_id);
CREATE UNIQUE INDEX IF NOT EXISTS ux_one_correct_answer_per_question ON answers (question_id) WHERE is_correct = TRUE;

-- 7) quiz_attempts
CREATE TABLE IF NOT EXISTS quiz_attempts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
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
CREATE INDEX IF NOT EXISTS ix_quiz_attempts_user_quiz ON quiz_attempts (user_id, quiz_id);
CREATE INDEX IF NOT EXISTS ix_quiz_attempts_status ON quiz_attempts (status);

-- 8) quiz_attempt_answers
CREATE TABLE IF NOT EXISTS quiz_attempt_answers (
    id SERIAL PRIMARY KEY,
    attempt_id INTEGER NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
    quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    selected_answer_id INTEGER REFERENCES answers(id) ON DELETE SET NULL,
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    points_awarded INTEGER,
    time_spent_ms BIGINT,
    created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_attempt_answer_attempt_question ON quiz_attempt_answers (attempt_id, question_id);

-- 9) trials
CREATE TABLE IF NOT EXISTS trials (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    resume TEXT,
    image TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'draft',
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at timestamptz DEFAULT now(),
    CONSTRAINT chk_trials_status CHECK (status IN ('draft','published','archived'))
);
CREATE INDEX IF NOT EXISTS ix_trials_status ON trials(status);

CREATE TABLE IF NOT EXISTS trial_quizzes (
    trial_id INTEGER NOT NULL REFERENCES trials(id) ON DELETE CASCADE,
    quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    display_order INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (trial_id, quiz_id),
    CONSTRAINT uq_trial_display_order UNIQUE (trial_id, display_order)
);

-- 10) notifications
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

-- 11) instruments
CREATE TABLE IF NOT EXISTS instruments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    RBid integer UNIQUE,
    name varchar(255) NOT NULL,
    photo varchar(1024),
    description text,
    resume varchar(2048),
    main_functions text,
    application text,
    types text,
    blade_and_usage text,
    similars varchar(1024),
    created_at timestamptz DEFAULT now()
);

-- 12) scans
CREATE TABLE IF NOT EXISTS scans (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    photo varchar(1024) NOT NULL,
    was_detected boolean NOT NULL,
    statistics jsonb,
    result_label text,
    result_confidence double precision,
    user_id integer REFERENCES users(id) ON DELETE SET NULL,
    photo_taken_at timestamptz,
    requested_at timestamptz DEFAULT now(),
    created_at timestamptz DEFAULT now()
);

-- 13) trial_attempts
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

-- 14) user_statistics
CREATE TABLE IF NOT EXISTS user_statistics (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    time_active_ms BIGINT NOT NULL DEFAULT 0,
    questions_answered INTEGER NOT NULL DEFAULT 0,
    cumulative_points NUMERIC NOT NULL DEFAULT 0,
    quizzes_answered INTEGER NOT NULL DEFAULT 0,
    trials_answered INTEGER NOT NULL DEFAULT 0,
    updated_at timestamptz DEFAULT now()
);

-- Optional: insert a default admin user if not present (idempotent)
DO $$
BEGIN
    PERFORM 1 FROM users WHERE email = 'admin@cirurgia.com';
    IF NOT FOUND THEN
        INSERT INTO users (email, matricula, name, hashed_password, role, created_by, created_at)
        VALUES (
            'admin@cirurgia.com',
            '0000000',
            'Super Admin',
            crypt('admin123', gen_salt('bf')),
            'super_admin',
            'migration',
            now()
        );
    END IF;
END$$;

-- --------------------------------------------------
-- Trigger functions and triggers consolidated here
-- These are wrapped in DO blocks and privilege-checked so the migration
-- remains idempotent and safe to run as a non-superuser when possible.
-- --------------------------------------------------

-- Ensure at-most/at-least one correct answer: per-row function + trigger
DO $$
BEGIN
    -- Create or replace a per-row trigger function that validates a question
    -- always has at least one correct answer after any change to answers.
    CREATE OR REPLACE FUNCTION ensure_one_correct_answer_per_question()
    RETURNS trigger AS $fn$
    DECLARE
        qid integer;
        cnt integer;
    BEGIN
        IF TG_OP = 'INSERT' THEN
            qid := NEW.question_id;
        ELSIF TG_OP = 'UPDATE' THEN
            qid := COALESCE(NEW.question_id, OLD.question_id);
        ELSIF TG_OP = 'DELETE' THEN
            qid := OLD.question_id;
        ELSE
            RETURN NULL;
        END IF;

        IF qid IS NULL THEN
            RETURN NULL;
        END IF;

        SELECT COUNT(*) INTO cnt FROM answers WHERE question_id = qid AND is_correct = TRUE;
        IF cnt = 0 THEN
            RAISE EXCEPTION 'Question % must have at least one correct answer', qid;
        END IF;

        IF TG_OP = 'DELETE' THEN
            RETURN OLD;
        ELSE
            RETURN NEW;
        END IF;
    END;
    $fn$ LANGUAGE plpgsql;

    -- Create the trigger if not exists (privilege-checked)
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_answers_ensure_one_correct') THEN
        IF has_table_privilege('answers', 'TRIGGER') THEN
            EXECUTE 'CREATE TRIGGER trg_answers_ensure_one_correct
            AFTER INSERT OR UPDATE OR DELETE ON answers
            FOR EACH ROW
            EXECUTE PROCEDURE ensure_one_correct_answer_per_question()';
        ELSE
            RAISE NOTICE 'Skipping creation of trg_answers_ensure_one_correct: current role % lacks TRIGGER privilege on table answers', current_user;
        END IF;
    END IF;
END$$;


-- trials_prevent_update: allow updates to image and/or is_active only
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'trials_prevent_update') THEN
        CREATE OR REPLACE FUNCTION trials_prevent_update()
        RETURNS trigger AS $fn$
        BEGIN
            -- Allow update only when the following columns remain unchanged:
            -- name, category_id, resume, created_by, created_at
            -- Any other differences are limited to image and/or is_active.
            IF (OLD.name IS NOT DISTINCT FROM NEW.name
                AND OLD.category_id IS NOT DISTINCT FROM NEW.category_id
                AND OLD.resume IS NOT DISTINCT FROM NEW.resume
                AND OLD.created_by IS NOT DISTINCT FROM NEW.created_by
                AND OLD.created_at IS NOT DISTINCT FROM NEW.created_at
            ) THEN
                RETURN NEW;
            ELSE
                RAISE EXCEPTION 'Trials are immutable: only is_active and image may be changed.';
            END IF;
            RETURN NULL;
        END;
        $fn$ LANGUAGE plpgsql;
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_trials_prevent_update') THEN
        IF has_table_privilege('trials', 'TRIGGER') THEN
            EXECUTE 'CREATE TRIGGER trg_trials_prevent_update
            BEFORE UPDATE ON trials
            FOR EACH ROW
            EXECUTE PROCEDURE trials_prevent_update()';
        ELSE
            RAISE NOTICE 'Skipping creation of trg_trials_prevent_update: current role % lacks TRIGGER privilege on table trials', current_user;
        END IF;
    END IF;
END$$;


-- User statistics: trigger functions to keep aggregates up-to-date
DO $$
BEGIN
    CREATE OR REPLACE FUNCTION user_stats_on_qaa_change()
    RETURNS trigger AS $fn$
    DECLARE
        uid INTEGER;
        delta_q INTEGER := 0;
        attempt_user INTEGER;
        attempt_id INTEGER;
    BEGIN
        IF TG_OP = 'INSERT' THEN
            attempt_id := NEW.attempt_id;
            IF NEW.selected_answer_id IS NOT NULL THEN
                delta_q := 1;
            END IF;
        ELSIF TG_OP = 'UPDATE' THEN
            attempt_id := COALESCE(NEW.attempt_id, OLD.attempt_id);
            delta_q := (CASE WHEN NEW.selected_answer_id IS NOT NULL THEN 1 ELSE 0 END) - (CASE WHEN OLD.selected_answer_id IS NOT NULL THEN 1 ELSE 0 END);
        ELSIF TG_OP = 'DELETE' THEN
            attempt_id := OLD.attempt_id;
            IF OLD.selected_answer_id IS NOT NULL THEN
                delta_q := -1;
            END IF;
        ELSE
            RETURN NULL;
        END IF;

        SELECT user_id INTO uid FROM quiz_attempts WHERE id = attempt_id;
        IF uid IS NULL THEN
            IF TG_OP = 'DELETE' THEN
                RETURN OLD;
            ELSE
                RETURN NEW;
            END IF;
        END IF;

        INSERT INTO user_statistics (user_id, time_active_ms, questions_answered, cumulative_points, quizzes_answered, trials_answered, updated_at)
        VALUES (uid, 0, delta_q, 0, 0, 0, now())
        ON CONFLICT (user_id) DO UPDATE
        SET
            questions_answered = GREATEST(0, user_statistics.questions_answered + EXCLUDED.questions_answered),
            updated_at = now();

        IF TG_OP = 'DELETE' THEN
            RETURN OLD;
        ELSE
            RETURN NEW;
        END IF;
    END;
    $fn$ LANGUAGE plpgsql;

    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_user_stats_on_qaa_change') THEN
        IF has_table_privilege('quiz_attempt_answers', 'TRIGGER') THEN
            EXECUTE 'CREATE TRIGGER trg_user_stats_on_qaa_change
            AFTER INSERT OR UPDATE OR DELETE ON quiz_attempt_answers
            FOR EACH ROW EXECUTE PROCEDURE user_stats_on_qaa_change()';
        ELSE
            RAISE NOTICE 'Skipping creation of trg_user_stats_on_qaa_change: current role % lacks TRIGGER privilege on table quiz_attempt_answers', current_user;
        END IF;
    END IF;
END$$;


DO $$
BEGIN
    CREATE OR REPLACE FUNCTION user_stats_on_quiz_attempt_change()
    RETURNS trigger AS $fn$
    DECLARE
        uid INTEGER;
        delta_qz INTEGER := 0;
        delta_time BIGINT := 0;
        delta_points NUMERIC := 0;
        was_finished BOOLEAN;
        now_finished BOOLEAN;
        aid INTEGER;
    BEGIN
        IF TG_OP = 'INSERT' THEN
            aid := NEW.id;
            now_finished := (NEW.status = 'finished');
            IF now_finished THEN
                delta_qz := 1;
                delta_time := COALESCE(NEW.time_spent_ms,0);
                delta_points := COALESCE(NEW.total_score,0);
            END IF;
        ELSIF TG_OP = 'UPDATE' THEN
            aid := COALESCE(NEW.id, OLD.id);
            was_finished := (OLD.status = 'finished');
            now_finished := (NEW.status = 'finished');
            delta_qz := (CASE WHEN now_finished THEN 1 ELSE 0 END) - (CASE WHEN was_finished THEN 1 ELSE 0 END);
            delta_time := COALESCE(NEW.time_spent_ms,0) - COALESCE(OLD.time_spent_ms,0);
            delta_points := COALESCE(NEW.total_score,0) - COALESCE(OLD.total_score,0);
        ELSIF TG_OP = 'DELETE' THEN
            aid := OLD.id;
            IF OLD.status = 'finished' THEN
                delta_qz := -1;
                delta_time := -COALESCE(OLD.time_spent_ms,0);
                delta_points := -COALESCE(OLD.total_score,0);
            END IF;
        ELSE
            RETURN NULL;
        END IF;

        SELECT user_id INTO uid FROM quiz_attempts WHERE id = aid;
        IF uid IS NULL AND TG_OP = 'DELETE' THEN
            uid := OLD.user_id;
        END IF;
        IF uid IS NULL THEN
            IF TG_OP = 'DELETE' THEN
                RETURN OLD;
            ELSE
                RETURN NEW;
            END IF;
        END IF;

        INSERT INTO user_statistics (user_id, time_active_ms, questions_answered, cumulative_points, quizzes_answered, trials_answered, updated_at)
        VALUES (uid, delta_time, 0, delta_points, delta_qz, 0, now())
        ON CONFLICT (user_id) DO UPDATE
        SET
            time_active_ms = GREATEST(0, user_statistics.time_active_ms + EXCLUDED.time_active_ms),
            quizzes_answered = GREATEST(0, user_statistics.quizzes_answered + EXCLUDED.quizzes_answered),
            cumulative_points = user_statistics.cumulative_points + EXCLUDED.cumulative_points,
            updated_at = now();

        IF TG_OP = 'DELETE' THEN
            RETURN OLD;
        ELSE
            RETURN NEW;
        END IF;
    END;
    $fn$ LANGUAGE plpgsql;

    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_user_stats_on_quiz_attempt_change') THEN
        IF has_table_privilege('quiz_attempts', 'TRIGGER') THEN
            EXECUTE 'CREATE TRIGGER trg_user_stats_on_quiz_attempt_change
            AFTER INSERT OR UPDATE OR DELETE ON quiz_attempts
            FOR EACH ROW EXECUTE PROCEDURE user_stats_on_quiz_attempt_change()';
        ELSE
            RAISE NOTICE 'Skipping creation of trg_user_stats_on_quiz_attempt_change: current role % lacks TRIGGER privilege on table quiz_attempts', current_user;
        END IF;
    END IF;
END$$;


DO $$
BEGIN
    CREATE OR REPLACE FUNCTION user_stats_on_trial_attempt_change()
    RETURNS trigger AS $fn$
    DECLARE
        uid INTEGER;
        delta_tr INTEGER := 0;
        delta_time BIGINT := 0;
        was_finished BOOLEAN;
        now_finished BOOLEAN;
        aid INTEGER;
    BEGIN
        IF TG_OP = 'INSERT' THEN
            aid := NEW.id;
            now_finished := (NEW.status = 'finished');
            IF now_finished THEN
                delta_tr := 1;
                delta_time := COALESCE(NEW.time_spent_ms,0);
            END IF;
        ELSIF TG_OP = 'UPDATE' THEN
            aid := COALESCE(NEW.id, OLD.id);
            was_finished := (OLD.status = 'finished');
            now_finished := (NEW.status = 'finished');
            delta_tr := (CASE WHEN now_finished THEN 1 ELSE 0 END) - (CASE WHEN was_finished THEN 1 ELSE 0 END);
            delta_time := COALESCE(NEW.time_spent_ms,0) - COALESCE(OLD.time_spent_ms,0);
        ELSIF TG_OP = 'DELETE' THEN
            aid := OLD.id;
            IF OLD.status = 'finished' THEN
                delta_tr := -1;
                delta_time := -COALESCE(OLD.time_spent_ms,0);
            END IF;
        ELSE
            RETURN NULL;
        END IF;

        SELECT user_id INTO uid FROM trial_attempts WHERE id = aid;
        IF uid IS NULL AND TG_OP = 'DELETE' THEN
            uid := OLD.user_id;
        END IF;
        IF uid IS NULL THEN
            IF TG_OP = 'DELETE' THEN
                RETURN OLD;
            ELSE
                RETURN NEW;
            END IF;
        END IF;

        INSERT INTO user_statistics (user_id, time_active_ms, questions_answered, cumulative_points, quizzes_answered, trials_answered, updated_at)
        VALUES (uid, delta_time, 0, 0, 0, delta_tr, now())
        ON CONFLICT (user_id) DO UPDATE
        SET
            time_active_ms = GREATEST(0, user_statistics.time_active_ms + EXCLUDED.time_active_ms),
            trials_answered = GREATEST(0, user_statistics.trials_answered + EXCLUDED.trials_answered),
            updated_at = now();

        IF TG_OP = 'DELETE' THEN
            RETURN OLD;
        ELSE
            RETURN NEW;
        END IF;
    END;
    $fn$ LANGUAGE plpgsql;

    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_user_stats_on_trial_attempt_change') THEN
        IF has_table_privilege('trial_attempts', 'TRIGGER') THEN
            EXECUTE 'CREATE TRIGGER trg_user_stats_on_trial_attempt_change
            AFTER INSERT OR UPDATE OR DELETE ON trial_attempts
            FOR EACH ROW EXECUTE PROCEDURE user_stats_on_trial_attempt_change()';
        ELSE
            RAISE NOTICE 'Skipping creation of trg_user_stats_on_trial_attempt_change: current role % lacks TRIGGER privilege on table trial_attempts', current_user;
        END IF;
    END IF;
END$$;

    -- --------------------------------------------------
    -- Ensure missing columns exist (idempotent)
    -- Adds columns that may exist in some DBs but not in this unified create script.
    -- --------------------------------------------------
    DO $$
    BEGIN
        -- notifications: status, visibility
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'notifications' AND column_name = 'status'
        ) THEN
            ALTER TABLE notifications ADD COLUMN status VARCHAR(32) NOT NULL DEFAULT 'open';
        END IF;
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'notifications' AND column_name = 'visibility'
        ) THEN
            ALTER TABLE notifications ADD COLUMN visibility VARCHAR(64) NOT NULL DEFAULT 'admin';
        END IF;

        -- quizzes: status (and check constraint)
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'quizzes' AND column_name = 'status'
        ) THEN
            ALTER TABLE quizzes ADD COLUMN status VARCHAR(32) NOT NULL DEFAULT 'draft';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_quizzes_status') THEN
            ALTER TABLE quizzes ADD CONSTRAINT chk_quizzes_status CHECK (status IN ('draft','published','archived'));
        END IF;

        -- quiz_attempts: status + check
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'quiz_attempts' AND column_name = 'status'
        ) THEN
            ALTER TABLE quiz_attempts ADD COLUMN status VARCHAR(32) NOT NULL DEFAULT 'in_progress';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_quiz_attempts_status') THEN
            ALTER TABLE quiz_attempts ADD CONSTRAINT chk_quiz_attempts_status CHECK (status IN ('in_progress','finished','aborted'));
        END IF;

        -- trial_attempts: status
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'trial_attempts' AND column_name = 'status'
        ) THEN
            ALTER TABLE trial_attempts ADD COLUMN status VARCHAR(50) NOT NULL DEFAULT 'in_progress';
        END IF;

        -- trials: status + check
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'trials' AND column_name = 'status'
        ) THEN
            ALTER TABLE trials ADD COLUMN status VARCHAR(32) NOT NULL DEFAULT 'draft';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_trials_status') THEN
            ALTER TABLE trials ADD CONSTRAINT chk_trials_status CHECK (status IN ('draft','published','archived'));
        END IF;

        -- users: role
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'users' AND column_name = 'role'
        ) THEN
            ALTER TABLE users ADD COLUMN role VARCHAR(64) NOT NULL DEFAULT 'estudante';
        END IF;
    END$$;

    COMMIT;
