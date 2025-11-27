-- 02_populate_tables.sql
-- Consolidated population migration: move all data INSERTs/DO blocks
-- from other migrations into a single idempotent population script.
-- Generated: 2025-11-26

BEGIN;

-- Ensure pgcrypto for gen_random_uuid() / crypt()
DO $$
BEGIN
    BEGIN
        CREATE EXTENSION IF NOT EXISTS pgcrypto;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'pgcrypto extension not created (may lack privileges): %', SQLERRM;
    END;
END$$;

-- 1) Default super_admin user (idempotent)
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

-- 2) Populate instruments (idempotent DO blocks)
-- Bisturi
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM instruments WHERE name = 'Bisturi') THEN
        INSERT INTO instruments (id, name, photo, description, resume, main_functions, application, types, blade_and_usage, similars)
        VALUES (
            gen_random_uuid(),
            'Bisturi',
            NULL,
            'O bisturi é essencial para incisões iniciais, dissecções superficiais e cortes que exigem alta precisão. Existem cabos de diferentes tamanhos (como nº 3 e nº 4) e lâminas variadas (como 10, 11, 12 e 15), cada uma indicada para tipos específicos de corte. Suas aplicações incluem cirurgias gerais, plásticas, dermatológicas e procedimentos ambulatoriais.',
            'Instrumento de diérese para incisões precisas.',
            'Realizar cortes limpos, controlados e precisos para acessar estruturas internas com o mínimo de trauma tecidual.',
            'Cirurgia geral; Cirurgia plástica; Cirurgia cardiovascular; Cirurgia ortopédica; Qualquer procedimento que exija incisão inicial ou cortes extremamente precisos.',
            NULL,
            'As lâminas variam em formato, curvatura e ângulo, permitindo cortes delicados, perfurações ou deslizamentos precisos. O uso correto envolve firmeza no cabo, ângulo adequado e troca frequente da lâmina.',
            'Tesoura Reta, Tesoura Curva'
        );
    END IF;
END$$;

-- Pinça de Dissecação Reta
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM instruments WHERE name = 'Pinça de Dissecação Reta') THEN
        INSERT INTO instruments (id, name, photo, description, resume, main_functions, application, types, blade_and_usage, similars)
        VALUES (
            gen_random_uuid(),
            'Pinça de Dissecação Reta',
            NULL,
            'Existem versões com e sem dente. As com dente são usadas para maior firmeza em pele e tecidos firmes; as sem dente evitam lesões em tecidos delicados. É amplamente utilizada em cirurgias gerais, plásticas, ginecológicas, suturas e manipulação de materiais.',
            'Pinça para manipulação e tração de tecidos.',
            'Manter firmeza e precisão ao segurar, afastar, estabilizar e manipular tecidos delicados durante o ato cirúrgico.',
            'Cirurgia geral; Cirurgia plástica; Cirurgia ginecológica; Cirurgia vascular; Procedimentos ambulatoriais.',
            NULL,
            'A ponta fina e alinhada permite pinçar estruturas delicadas. A versão reta oferece precisão para movimentos lineares e manipulação superficial.',
            'Pinça de dissecação curva'
        );
    END IF;
END$$;

-- Tesoura Curva
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM instruments WHERE name = 'Tesoura Curva') THEN
        INSERT INTO instruments (id, name, photo, description, resume, main_functions, application, types, blade_and_usage, similars)
        VALUES (
            gen_random_uuid(),
            'Tesoura Curva',
            NULL,
            'Disponível em diversos tamanhos e modelos, desde versões delicadas até robustas. Utilizada em cirurgia geral, ginecológica, plástica e procedimentos que exigem acesso profundo.',
            'Tesoura para dissecação e corte em áreas de difícil acesso.',
            'Realizar dissecção romba e cortes precisos em áreas de difícil acesso, seguindo planos anatômicos.',
            'Cirurgia geral; Cirurgia ginecológica; Cirurgia plástica; Cirurgia urológica; Procedimentos que exijam alcance angular ou corte em regiões profundas.',
            NULL,
            'As lâminas curvas facilitam cortes suaves em regiões profundas. Ideal para seguir a anatomia natural dos tecidos durante a dissecção.',
            'Tesoura Reta'
        );
    END IF;
END$$;

-- Tesoura Reta
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM instruments WHERE name = 'Tesoura Reta') THEN
        INSERT INTO instruments (id, name, photo, description, resume, main_functions, application, types, blade_and_usage, similars)
        VALUES (
            gen_random_uuid(),
            'Tesoura Reta',
            NULL,
            'Existem modelos delicados e robustos com diferentes tamanhos e lâminas. Utilizada em incisões superficiais, corte de fios, curativos e procedimentos que exigem precisão linear.',
            'Tesoura reta para cortes lineares e manipulação de suturas.',
            'Realizar cortes diretos e superficiais com precisão, além de cortar fios de sutura e materiais de curativo.',
            'Cirurgia geral; Cirurgias ambulatoriais; Suturas; Dissecções superficiais.',
            NULL,
            'As lâminas retas proporcionam cortes firmes e lineares, ideais para áreas superficiais onde não há necessidade de curvas anatômicas.',
            'Tesoura Curva'
        );
    END IF;
END$$;

-- 3) Populate user_statistics from historical attempts (idempotent upsert)
-- This aggregates existing quiz_attempts and trial_attempts into user_statistics.
INSERT INTO user_statistics (user_id, time_active_ms, questions_answered, cumulative_points, quizzes_answered, trials_answered, updated_at)
SELECT
    u.id AS user_id,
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
