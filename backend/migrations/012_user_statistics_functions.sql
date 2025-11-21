-- 012_user_statistics_functions.sql
-- Create trigger functions that keep `user_statistics` updated on future changes
-- to quiz_attempts, quiz_attempt_answers and trial_attempts.
-- This script should be executed AFTER the tables migration that created user_statistics.

BEGIN;

-- Function: handle changes in quiz_attempt_answers (per-answer level)
DO $$
BEGIN
	CREATE OR REPLACE FUNCTION user_stats_on_qaa_change()
	RETURNS trigger AS $fn$
	DECLARE
		uid INTEGER;
		delta_q INTEGER := 0;
		-- note: cumulative points and time are handled at quiz_attempt level to avoid double-counting
		attempt_user INTEGER;
		attempt_id INTEGER;
	BEGIN
		IF TG_OP = 'INSERT' THEN
			attempt_id := NEW.attempt_id;
			IF NEW.selected_answer_id IS NOT NULL THEN
				delta_q := 1;
			END IF;
			-- no-op for points/time here; quiz_attempts will aggregate total_score/time
		ELSIF TG_OP = 'UPDATE' THEN
			attempt_id := COALESCE(NEW.attempt_id, OLD.attempt_id);
			delta_q := (CASE WHEN NEW.selected_answer_id IS NOT NULL THEN 1 ELSE 0 END) - (CASE WHEN OLD.selected_answer_id IS NOT NULL THEN 1 ELSE 0 END);
			-- on update, only adjust questions count delta; points/time are ignored here
		ELSIF TG_OP = 'DELETE' THEN
			attempt_id := OLD.attempt_id;
			IF OLD.selected_answer_id IS NOT NULL THEN
				delta_q := -1;
			END IF;
			-- on delete, only adjust questions count delta
		ELSE
			RETURN NULL;
		END IF;

		-- Resolve user_id from attempt
		SELECT user_id INTO uid FROM quiz_attempts WHERE id = attempt_id;
		IF uid IS NULL THEN
			-- nothing to do
			IF TG_OP = 'DELETE' THEN
				RETURN OLD;
			ELSE
				RETURN NEW;
			END IF;
		END IF;

		-- Apply deltas: only questions_answered is adjusted here. Create row if missing.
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

	-- Create trigger if privileges allow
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


-- Function: handle changes in quiz_attempts (counts quizzes answered when status -> finished)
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
		-- If delete, we may not find the row; use OLD.user_id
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


-- Function: handle changes in trial_attempts (counts trials answered and time)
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

COMMIT;
