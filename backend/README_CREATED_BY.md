Migration note: created_by column

I added a new nullable column `created_by` (String) to the `users` table in `models.py`.

Because this project does not appear to use Alembic migrations, you must update your database schema manually or with your preferred migration tool.

Possible SQL commands (for PostgreSQL):

ALTER TABLE users ADD COLUMN created_by VARCHAR;

For SQLite (if using a simple file):
- SQLite doesn't support ADD COLUMN with NOT NULL easily; since this is nullable it should work:

ALTER TABLE users ADD COLUMN created_by TEXT;

After adding the column, restart the backend. The application will automatically start writing the creator's email when an admin registers a new user via `/admin/register-user`.

If you use Alembic, create a migration that adds a nullable `created_by` column and run `alembic upgrade head`.

If you want me to generate an Alembic migration file, tell me which DB and migration setup you use and I can scaffold one.
