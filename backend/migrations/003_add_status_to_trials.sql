-- 003_add_status_to_trials.sql
-- Adiciona a coluna `status` na tabela `trials` para suportar estados: draft, published, archived
-- Idempotente: só adiciona a coluna/índice/constraint se não existirem

BEGIN;

-- 1) adicionar coluna status se não existir
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='trials' AND column_name='status'
    ) THEN
        ALTER TABLE trials ADD COLUMN status VARCHAR(32) NOT NULL DEFAULT 'draft';
    END IF;
END$$;

-- 2) criar índice em status se não existir
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relname = 'ix_trials_status') THEN
        CREATE INDEX ix_trials_status ON trials(status);
    END IF;
END$$;

-- 3) adicionar constraint CHECK para valores permitidos
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_trials_status') THEN
        ALTER TABLE trials ADD CONSTRAINT chk_trials_status CHECK (status IN ('draft','published','archived'));
    END IF;
END$$;

COMMIT;
