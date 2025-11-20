-- 009_add_types_and_expand_resume.sql
-- Idempotent migration: adiciona coluna `types` se não existir e aumenta `resume` para varchar(2048)

BEGIN;

-- 1) Adiciona coluna `types` se não existir
ALTER TABLE instruments ADD COLUMN IF NOT EXISTS types text;

-- 1.b) Adiciona coluna `main_functions` se não existir
ALTER TABLE instruments ADD COLUMN IF NOT EXISTS main_functions text;

-- 1.c) Adiciona coluna `blade_and_usage` se não existir
ALTER TABLE instruments ADD COLUMN IF NOT EXISTS blade_and_usage text;

-- 2) Aumenta o tamanho de `resume` para varchar(2048) de forma resiliente:
DO $$
DECLARE
    col_type text;
    char_max int;
BEGIN
    SELECT data_type, character_maximum_length
    INTO col_type, char_max
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'instruments'
      AND column_name = 'resume';

    IF col_type IS NULL THEN
        -- coluna não existe (improvável), cria como varchar(2048)
        EXECUTE 'ALTER TABLE instruments ADD COLUMN resume varchar(2048)';
    ELSE
        -- se for character varying e tamanho menor que 2048, aumenta
        IF col_type = 'character varying' AND (char_max IS NOT NULL AND char_max < 2048) THEN
            EXECUTE 'ALTER TABLE instruments ALTER COLUMN resume TYPE varchar(2048)';
        END IF;
        -- se já for text ou >=2048, nada a fazer
    END IF;
END$$;

COMMIT;
