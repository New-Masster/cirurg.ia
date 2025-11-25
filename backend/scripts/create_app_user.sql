-- create_app_user.sql
-- Insere um usuário na tabela 'users' da aplicação.
-- Edite NAME, EMAIL, PASSWORD e ROLE abaixo ou forneça como substituições na execução.
-- Executar após as migrations (ex: backend/migrations/001_create_tables.sql).

\
-- Exemplo de uso (no shell):
-- export DB_URL='postgresql://user:pass@host:5432/dbname'
-- psql "$DB_URL" -v ON_ERROR_STOP=1 -f backend/scripts/create_app_user.sql
\

DO $$
DECLARE
    v_name TEXT := coalesce(current_setting('app.create_user_name', true), 'Demo User');
    v_email TEXT := coalesce(current_setting('app.create_user_email', true), 'demo@cirurgia.com');
    v_password TEXT := coalesce(current_setting('app.create_user_password', true), 'demo12345');
    v_role TEXT := coalesce(current_setting('app.create_user_role', true), 'estudante');
    v_matricula TEXT := coalesce(current_setting('app.create_user_matricula', true), '0000002');
    v_id INTEGER;
BEGIN
    -- Verifica existência das tabelas
    IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'users') THEN
        RAISE EXCEPTION 'Tabela users nao encontrada. Rode primeiro backend/migrations/001_create_tables.sql';
    END IF;

    -- Garante extensão pgcrypto para crypt
    BEGIN
        CREATE EXTENSION IF NOT EXISTS pgcrypto;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'pgcrypto nao pode ser criada (sem privilegios): %', SQLERRM;
    END;

    -- Insere ou atualiza
    SELECT id INTO v_id FROM users WHERE lower(email) = lower(v_email) LIMIT 1;
    IF v_id IS NULL THEN
        INSERT INTO users (email, matricula, name, hashed_password, role, created_by, created_at, is_active)
        VALUES (
            v_email,
            v_matricula,
            v_name,
            crypt(v_password, gen_salt('bf')),
            v_role,
            'create_app_user.sql',
            now(),
            TRUE
        )
        RETURNING id INTO v_id;
        RAISE NOTICE 'Usuario criado: % (id=%)', v_email, v_id;
    ELSE
        UPDATE users
        SET name = v_name,
            matricula = v_matricula,
            hashed_password = crypt(v_password, gen_salt('bf')),
            role = v_role,
            updated_at = now()
        WHERE id = v_id;
        RAISE NOTICE 'Usuario existente atualizado: % (id=%)', v_email, v_id;
    END IF;
END$$;

-- Fim
