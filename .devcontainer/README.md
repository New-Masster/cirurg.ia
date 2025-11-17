Devcontainer for cirurg.ia

How it works:
- The devcontainer composes two files: the repo root `docker-compose.yml` (which defines a `postgres` service)
  and `.devcontainer/docker-compose.yml` (which defines a `workspace` service built from `.devcontainer/Dockerfile`).
- When opened in VS Code with Remote - Containers, the `workspace` service will start and VS Code will attach.
- The `workspace` service depends on `postgres`, so the DB will be available inside the devcontainer at host `postgres:5432`.

Notes:
- The devcontainer's `postCreateCommand` creates a `.venv` and installs `backend/requirements.txt`. This may take a few minutes.
- The `.env.docker` file in `backend/` contains a DB_URL that points to `localhost:5432`. When running inside the devcontainer use `postgres` as hostname (or copy `.env.docker` to `backend/.env` and edit the host accordingly).

To use:
1. Install Docker and the VS Code Remote - Containers extension.
2. Open the folder in VS Code and choose "Reopen in Container" when prompted.
