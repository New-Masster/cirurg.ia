# Contributing — Instruções de setup rápido

Este documento descreve como clonar o repositório, preparar um ambiente de desenvolvimento e executar o backend e o frontend mobile.

Pré-requisitos
- Python 3.10–3.12 (ou versão compatível com dependências); `python` no PATH
- Node.js + npm (para frontends)
- `npx` (vem com npm)
- Git

Clonar o repositório

```powershell
git clone <REPO_URL> cirurg.ia
cd cirurg.ia
```

Automático (recomendado)

Use o script PowerShell que já está em `scripts/setup-dev.ps1`:

```powershell
# Roda criação do venv e instala dependências
# Use -IncludeOptional para instalar também os extras (ex: inference-sdk)
# Use -ForceEnv para sobrescrever backend/.env
.\scripts\setup-dev.ps1 -IncludeOptional
```

Manual

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r backend/requirements.txt
# opcional
python -m pip install -r backend/requirements-optional.txt
```

Copiar e preencher variáveis de ambiente

```powershell
# Cria backend/.env a partir do exemplo (se não existir)
Copy-Item backend\.env.example backend\.env
# Edite backend/.env e preencha:
# - DB_URL
# - ROBOFLOW_API_KEY
# - ROBOFLOW_MODEL_ID
# - ROBOFLOW_BASE_URL (opcional)
# - ROBOFLOW_THRESHOLD
# - ROBOFLOW_AUTH_METHOD (opcional) -> valores: query|form|header
```

Executar o Backend

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

Executar o Frontend Mobile (desenvolvimento)

```bash
# na pasta raiz ou em frontend-mobile
npx expo start -c
```

Opções adicionais sugeridas (posso implementar):
- Adicionar `ROBOFLOW_AUTH_METHOD` para forçar `query|form|header` (já adicionado ao `.env.example`).
- Adicionar `scripts/setup-dev.ps1` (já incluído) e/ou `Makefile` para suportar macOS/Linux.
- Manter `backend/requirements-optional.txt` com o `inference-sdk` para quem desejar instalar o SDK explicitamente.
- Criar um `CONTRIBUTING.md` (este arquivo) com instruções de contribuição.

Se quiser que eu execute o backend e/ou o frontend aqui, diga qual opção prefere (executar backend agora, executar frontend mobile agora, ou apenas adicionar/remanejar arquivos).
 
Usando Docker para o Postgres (opcional)
 - Um `docker-compose.yml` foi adicionado ao repositório para subir um container PostgreSQL:
	 - Serviço: `postgres` (imagem `postgres:15`).
	 - Usuário: `cirurgia_ia`, DB: `cirurgia_db`, senha padrão `change_me` (mude antes de usar em produção).
 - Arquivo `backend/.env.docker` foi adicionado com uma `DB_URL` pronta para uso local (conectando ao `localhost:5432`).
 - Arquivo `backend/.env.docker` foi adicionado com uma `DB_URL` pronta para uso local (conectando ao `localhost:5432`).
	 - Observação: quando usado dentro do VS Code DevContainer, `backend/.env.docker` foi ajustado para apontar ao host `postgres` (nome do serviço no `docker-compose`) e o devcontainer executa um `postCreateCommand` que copiará `backend/.env.docker` para `backend/.env` automaticamente se `backend/.env` não existir. Isso evita sobrescrever uma `.env` já existente e fornece valores padrão para novos ambientes de desenvolvimento.
 - Scripts helper em `scripts/docker/`:
	 - `start-postgres.ps1` — sobe o serviço (usa `docker compose up -d`).
	 - `stop-postgres.ps1` — derruba os containers (`docker compose down`).

Como usar (exemplo):
```powershell
# suba o Postgres
.\scripts\docker\start-postgres.ps1

# copie as configurações para o backend (apenas se quiser sobrescrever .env local)
Copy-Item backend\.env.docker backend\.env -Force

# depois de subir, verifique o status
docker compose ps

# quando terminar
.\scripts\docker\stop-postgres.ps1
```

Observação: eu apenas preparei os arquivos; não rodei o `docker compose up` aqui. Quando quiser, execute o `start-postgres.ps1` para subir o banco e depois rode suas migrations em `backend/migrations`.