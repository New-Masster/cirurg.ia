-- 002_create_triggers.sql
-- Cria funções PL/pgSQL e triggers. Deve ser executado APÓS o script de tabelas (001_create_tables.sql).
-- Em muitos ambientes a criação de triggers exige privilégios. Este script tenta criar as funções e apenas
-- cria triggers quando possível; caso não haja privilégios a criação do trigger é ignorada com NOTICE.
-- Execução recomendada (como superuser ou como owner das tabelas para garantir a criação dos triggers):
-- psql "$DB_URL" -v ON_ERROR_STOP=1 -f backend/migrations/002_create_triggers.sql

BEGIN;

-- Trigger function: ensure_one_correct_answer_per_question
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

-- Trigger function: trials_prevent_update (allow changes to image and/or is_active)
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

-- Create trigger on trials (privilege-checked)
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

COMMIT;
