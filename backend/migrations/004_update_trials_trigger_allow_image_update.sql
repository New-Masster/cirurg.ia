-- 004_update_trials_trigger_allow_image_update.sql
-- Replace trials_prevent_update() to allow updates to "image" and/or "is_active"
-- This migration should be run on existing databases where the original trigger
-- blocked legitimate updates to the "image" column (for example, when the
-- application writes the image path after creating the trial).

BEGIN;

-- Create or replace the trigger function so that updates are allowed only
-- when the only changed columns are `image` and/or `is_active`.
DO $$
BEGIN
    -- Always replace the function so this migration is idempotent and will
    -- update existing installations.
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
END$$;

-- Ensure the trigger exists (attempt to create it if absent).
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
    ELSE
        -- If trigger already exists, leave it; function was already replaced above.
        RAISE NOTICE 'trg_trials_prevent_update already exists; function replaced.';
    END IF;
END$$;

COMMIT;
