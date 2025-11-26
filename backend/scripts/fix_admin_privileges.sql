-- fix_admin_privileges.sql
-- Instruções: abra este arquivo no pgAdmin, conecte-se ao banco 'postgres' como superuser
-- e execute os blocos de verificação/ criação. Em seguida, conecte-se ao banco 'cirurgia_db'
-- e execute os blocos que alteram owners / concedem privilégios.

-- 1) Verificar se as roles existem
SELECT rolname FROM pg_roles WHERE rolname IN ('admin', 'postgres');

-- 2) Criar ou atualizar a role 'admin' com senha 'admin' (execute como superuser)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'admin') THEN
    CREATE ROLE admin WITH LOGIN PASSWORD 'admin';
  ELSE
    ALTER ROLE admin WITH LOGIN PASSWORD 'admin';
  END IF;
END$$;

-- 3) (Opcional) criar o banco 'cirurgia_db' caso não exista (execute como superuser)
-- Observação: no pgAdmin você pode criar o DB via UI; a criação automática abaixo
-- pode não funcionar dependendo das extensões/habilidades do ambiente.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'cirurgia_db') THEN
    PERFORM pg_sleep(0); -- não cria automaticamente via SQL simples aqui; criar pelo UI se necessário
  END IF;
END$$;

-- 4) Conectar-se a 'cirurgia_db' no pgAdmin e executar as verificações e correções abaixo.
-- (No pgAdmin: selecione o database 'cirurgia_db' no menu da esquerda e abra o Query Tool.)

-- 4.a) Listar tabelas e owner atuais
SELECT schemaname, tablename, tableowner
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 4.b) Conceder privilégios ao role 'admin' (Opção segura)
GRANT CONNECT ON DATABASE cirurgia_db TO admin;
-- As próximas linhas devem ser executadas quando você estiver conectado ao banco 'cirurgia_db'
GRANT USAGE ON SCHEMA public TO admin;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO admin;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO admin;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO admin;

-- 4.c) (Opcional) Tornar 'admin' o owner de todas as tabelas e sequences
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I OWNER TO admin;', r.tablename);
  END LOOP;
  FOR r IN SELECT sequence_name FROM information_schema.sequences WHERE sequence_schema = 'public' LOOP
    EXECUTE format('ALTER SEQUENCE public.%I OWNER TO admin;', r.sequence_name);
  END LOOP;
END$$;

-- 4.d) Verifique novamente os owners
SELECT schemaname, tablename, tableowner
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 5) Se as tabelas não existirem, rode a migration SQL:
-- Abra e execute o arquivo: backend/migrations/001_create_full_schema.sql
-- ou backend/migrations/001_create_tables.sql conectado ao 'cirurgia_db' como superuser,
-- e depois repita os blocos de concessão acima.

-- FIM
