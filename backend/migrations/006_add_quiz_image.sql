-- 006_add_quiz_image.sql
-- Add dedicated `image` column to quizzes and migrate values that currently store image paths in `resume`.

BEGIN;

ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS image TEXT;

-- Migrate rows where `resume` looks like a path/URL/data URL into `image`.
UPDATE quizzes
SET image = resume
WHERE resume IS NOT NULL
  AND (
    resume LIKE '/static/%' OR resume LIKE 'static/%' OR resume LIKE 'http%' OR resume LIKE 'data:%'
  );

-- Clear the resume column for migrated rows (avoid duplicate data).
UPDATE quizzes
SET resume = NULL
WHERE image IS NOT NULL;

COMMIT;
