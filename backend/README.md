# Backend - Sistema CirurgIA

API REST construída com FastAPI para sistema de ensino de instrumentos cirúrgicos com quizzes e reconhecimento de imagem.

## 📋 Pré-requisitos

- Python 3.8+
- PostgreSQL 12+
- Conta Roboflow (para reconhecimento de imagem)

## 🚀 Instalação

### 1. Configurar Ambiente Virtual

```bash
# Criar ambiente virtual
python -m venv venv

# Ativar ambiente virtual
# Windows
venv\Scripts\activate
# Linux/Mac
source venv/bin/activate
```

### 2. Instalar Dependências

```bash
pip install -r requirements.txt
```

### 3. Configurar Variáveis de Ambiente

Copie o arquivo `.env.example` para `.env` e preencha com suas credenciais:

```bash
cp .env.example .env
```

Edite `.env` com suas configurações:

```properties
# Banco de Dados
DB_URL=postgresql://usuario:senha@localhost:5432/cirurgia_db

# Segurança (GERAR NOVA CHAVE PARA PRODUÇÃO!)
SECRET_KEY=$(python -c "import secrets; print(secrets.token_urlsafe(32))")
ALGORITHM=HS256

# Roboflow API
ROBOFLOW_API_KEY=sua_chave_aqui
ROBOFLOW_MODEL_ID=seu_modelo/versao
```

### 4. Executar Migrations

```bash
# Conectar ao PostgreSQL e executar migrations na ordem:
psql -U admin -d cirurgia_db -f migrations/001_create_full_schema.sql
psql -U admin -d cirurgia_db -f migrations/002_create_triggers.sql
# ... executar demais migrations conforme necessário
```

## 🏃 Executar Aplicação

### Desenvolvimento

```bash
uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000
```

### Produção

```bash
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --workers 4
```

## 📚 Documentação da API

Após iniciar a aplicação, acesse:

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## 🗂️ Estrutura do Projeto

```
backend/
├── routers/           # Endpoints organizados por funcionalidade
│   ├── router_auth.py          # Autenticação e login
│   ├── router_users.py         # Gerenciamento de usuários
│   ├── router_quiz.py          # Quizzes e questões
│   ├── router_trials.py        # Trilhas de avaliação
│   ├── router_instruments.py   # Catálogo de instrumentos
│   ├── router_scans.py         # Histórico de buscas
│   ├── router_infer.py         # IA/Reconhecimento
│   └── router_notifications.py # Notificações
├── migrations/        # Migrations SQL em ordem
├── scripts/          # Scripts utilitários
├── static/           # Arquivos estáticos (uploads)
├── tests/            # Testes automatizados
├── auth.py           # Autenticação e segurança
├── database.py       # Configuração do banco
├── models.py         # Modelos SQLAlchemy (ORM)
├── schemas.py        # Schemas Pydantic (validação)
└── main.py           # Ponto de entrada da aplicação
```

## 🔐 Segurança

### Antes de Produção:

1. ✅ **Gerar SECRET_KEY forte**:
   ```python
   import secrets
   print(secrets.token_urlsafe(32))
   ```

2. ✅ **Configurar CORS** em `main.py`:
   ```python
   allow_origins=["https://seudominio.com"]  # Nunca usar "*" em produção
   ```

3. ✅ **Usar HTTPS** (TLS/SSL)

4. ✅ **Configurar rate limiting** (ex: slowapi, fastapi-limiter)

5. ✅ **Storage externo** para arquivos (S3, Azure Blob, etc)

6. ✅ **Variáveis de ambiente** via servidor/container (não .env em produção)

## 🧪 Executar Testes

```bash
pytest backend/tests/
```

## 📦 Dependências Principais

- **FastAPI**: Framework web moderno
- **SQLAlchemy**: ORM para banco de dados
- **Pydantic**: Validação de dados
- **python-jose**: Tokens JWT
- **passlib**: Hash de senhas
- **psycopg2**: Driver PostgreSQL
- **uvicorn**: Servidor ASGI

## 🛠️ Scripts Úteis

### Verificar Instrumentos no Banco
```bash
python -m backend.scripts.check_instruments
```

### Atualizar Instrumento
```bash
python -m backend.scripts.update_instrument
```

### Criar Usuário Admin
```bash
psql -U admin -d cirurgia_db -f scripts/create_app_user.sql
```

## 📝 Variáveis de Ambiente

| Variável | Obrigatória | Descrição | Exemplo |
|----------|-------------|-----------|---------|
| `DB_URL` | ✅ Sim | String de conexão PostgreSQL | `postgresql://user:pass@host:5432/db` |
| `SECRET_KEY` | ✅ Sim | Chave para assinar JWT (mín. 32 chars) | `...` (gerar com secrets) |
| `ALGORITHM` | ✅ Sim | Algoritmo JWT | `HS256` |
| `ROBOFLOW_API_KEY` | ✅ Sim | Chave API Roboflow | Obter em roboflow.com |
| `ROBOFLOW_MODEL_ID` | ✅ Sim | ID do modelo treinado | `projeto/versao` |
| `ENABLE_SQL_CREATE_ALL` | ❌ Não | Criar tabelas via ORM (dev only) | `false` (padrão) |

## 🐛 Troubleshooting

### Erro de Conexão com Banco
```bash
# Verificar se PostgreSQL está rodando
sudo systemctl status postgresql

# Testar conexão
psql -U admin -d cirurgia_db
```

### Permissões no Banco
```bash
# Executar script de correção (se necessário)
psql -U postgres -f scripts/fix_admin_privileges.sql
```

## 📄 Licença

[Especificar licença do projeto]

## 👥 Contribuidores

[Lista de contribuidores]
