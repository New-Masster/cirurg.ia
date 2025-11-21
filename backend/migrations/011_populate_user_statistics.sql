-- 011_populate_user_statistics.sql
-- Popula a tabela user_statistics a partir dos dados históricos de tentativas.
-- Idempotente: insere/atualiza uma linha por usuário com os agregados calculados.
-- Execução recomendada:
-- psql "$DB_URL" -v ON_ERROR_STOP=1 -f backend/migrations/011_populate_user_statistics.sql

BEGIN;

INSERT INTO user_statistics (user_id, time_active_ms, questions_answered, cumulative_points, quizzes_answered, trials_answered, updated_at)
SELECT
	u.id AS user_id,
	-- sum time from quiz attempts and trial attempts
	COALESCE(qa_time.total_quiz_time_ms, 0) + COALESCE(tt_time.total_trial_time_ms, 0) AS time_active_ms,
	COALESCE(q_answers.questions_answered, 0) AS questions_answered,
	COALESCE(qat.cumulative_points, 0) AS cumulative_points,
	COALESCE(qat.quizzes_answered, 0) AS quizzes_answered,
	COALESCE(tt.trials_answered, 0) AS trials_answered,
	now() AS updated_at
FROM users u
LEFT JOIN (
	SELECT user_id, SUM(COALESCE(time_spent_ms,0)) AS total_quiz_time_ms
	FROM quiz_attempts
	GROUP BY user_id
) qa_time ON qa_time.user_id = u.id
LEFT JOIN (
	SELECT user_id, SUM(COALESCE(time_spent_ms,0)) AS total_trial_time_ms
	FROM trial_attempts
	GROUP BY user_id
) tt_time ON tt_time.user_id = u.id
LEFT JOIN (
	SELECT qa.user_id,
		   COUNT(*) FILTER (WHERE qaa.selected_answer_id IS NOT NULL) AS questions_answered
	FROM quiz_attempts qa
	JOIN quiz_attempt_answers qaa ON qaa.attempt_id = qa.id
	GROUP BY qa.user_id
) q_answers ON q_answers.user_id = u.id
LEFT JOIN (
	SELECT user_id,
		   COUNT(*) FILTER (WHERE status = 'finished' OR finished_at IS NOT NULL) AS quizzes_answered,
		   COALESCE(SUM(COALESCE(total_score,0)),0) AS cumulative_points
	FROM quiz_attempts
	GROUP BY user_id
) qat ON qat.user_id = u.id
LEFT JOIN (
	SELECT user_id, COUNT(*) FILTER (WHERE status = 'finished' OR finished_at IS NOT NULL) AS trials_answered
	FROM trial_attempts
	GROUP BY user_id
) tt ON tt.user_id = u.id
ON CONFLICT (user_id) DO UPDATE
SET time_active_ms = EXCLUDED.time_active_ms,
	questions_answered = EXCLUDED.questions_answered,
	cumulative_points = EXCLUDED.cumulative_points,
	quizzes_answered = EXCLUDED.quizzes_answered,
	trials_answered = EXCLUDED.trials_answered,
	updated_at = now();

COMMIT;
