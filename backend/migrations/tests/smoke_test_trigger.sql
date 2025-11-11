-- smoke_test_trigger.sql
-- Testa a trigger ensure_one_correct_answer em blocos DO (PL/pgSQL).
-- Nota: os DO blocks gravam dados; ao final há um bloco de limpeza que desabilita
-- a trigger temporariamente para remover linhas criadas por este teste.

-- 1) Teste que PASSA: cria pergunta + UMA resposta correta
DO $$
DECLARE
    qid INT;
BEGIN
    INSERT INTO questions (text) VALUES ('smoke test PASS') RETURNING id INTO qid;
    INSERT INTO answers (question_id, text, is_correct, display_order) VALUES (qid, 'Alt A', TRUE, 1);
    RAISE NOTICE 'PASS: created question % with one correct answer', qid;
END
$$;

-- 2) Teste que DEVE FALHAR: cria pergunta + DUAS respostas corretas (trigger dispara no commit do DO)
DO $$
DECLARE
    qid INT;
BEGIN
    INSERT INTO questions (text) VALUES ('smoke test FAIL') RETURNING id INTO qid;
    -- primeira correta
    INSERT INTO answers (question_id, text, is_correct, display_order) VALUES (qid, 'Alt A', TRUE, 1);
    -- segunda correta -> deve causar exceção ao finalizar o bloco
    INSERT INTO answers (question_id, text, is_correct, display_order) VALUES (qid, 'Alt B', TRUE, 2);
    RAISE NOTICE 'UNEXPECTED: two correct answers inserted for %', qid;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'EXPECTED FAILURE for question %: %', qid, SQLERRM;
END
$$;

-- 3) Teste de UPDATE que deve falhar: cria pergunta com 1 correta, depois tenta marcar outra como correta
DO $$
DECLARE
    qid INT;
    a1 INT;
    a2 INT;
BEGIN
    INSERT INTO questions (text) VALUES ('smoke test UPDATE') RETURNING id INTO qid;
    INSERT INTO answers (question_id, text, is_correct, display_order) VALUES (qid, 'Alt A', TRUE, 1) RETURNING id INTO a1;
    INSERT INTO answers (question_id, text, is_correct, display_order) VALUES (qid, 'Alt B', FALSE, 2) RETURNING id INTO a2;
    -- tenta marcar a2 como correta (deve falhar no commit do bloco)
    UPDATE answers SET is_correct = TRUE WHERE id = a2;
    RAISE NOTICE 'UNEXPECTED: updated answer % to TRUE for question %', a2, qid;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'EXPECTED FAILURE on UPDATE for question %: %', qid, SQLERRM;
END
$$;

-- 4) LIMPEZA: para remover os dados criados por este teste, desabilitamos o trigger,
-- removemos as linhas e reabilitamos o trigger. ALTER TABLE ... DISABLE TRIGGER exige superuser
-- a menos que você seja owner; se não tiver permissão, execute manualmente como superuser.

-- ATENÇÃO: execute apenas se quiser remover as linhas 'smoke test%'
-- (isso requer permissões adequadas)
-- Exemplo de execução manual:
-- BEGIN; ALTER TABLE answers DISABLE TRIGGER ck_one_correct_answer; DELETE FROM quiz_attempt_answers WHERE question_id IN (SELECT id FROM questions WHERE text LIKE 'smoke test%'); DELETE FROM answers WHERE question_id IN (SELECT id FROM questions WHERE text LIKE 'smoke test%'); DELETE FROM questions WHERE text LIKE 'smoke test%'; ALTER TABLE answers ENABLE TRIGGER ck_one_correct_answer; COMMIT;

-- Ou rode o bloco abaixo (pode falhar se você não tiver permissão para desabilitar triggers):
DO $$
BEGIN
    RAISE NOTICE 'Attempting to cleanup smoke test rows (may require superuser)';
    EXECUTE 'ALTER TABLE answers DISABLE TRIGGER ck_one_correct_answer';
    DELETE FROM quiz_attempt_answers WHERE question_id IN (SELECT id FROM questions WHERE text LIKE 'smoke test%' );
    DELETE FROM answers WHERE question_id IN (SELECT id FROM questions WHERE text LIKE 'smoke test%' );
    DELETE FROM questions WHERE text LIKE 'smoke test%';
    EXECUTE 'ALTER TABLE answers ENABLE TRIGGER ck_one_correct_answer';
    RAISE NOTICE 'Cleanup completed (if permitted)';
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Cleanup skipped/failed (likely missing privileges): %', SQLERRM;
END
$$;

-- Fim do teste
