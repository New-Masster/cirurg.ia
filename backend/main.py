"""
main.py - Ponto de entrada principal da aplicação FastAPI do sistema CirurgIA.

Este módulo configura e inicializa a aplicação web, incluindo:
- Carregamento de variáveis de ambiente
- Configuração do FastAPI com middleware CORS
- Montagem de diretórios estáticos para arquivos (avatares, imagens, etc)
- Inclusão de todos os roteadores de endpoints
- Criação opcional de tabelas do banco de dados

Estrutura de roteadores:
- router_auth: Autenticação e gerenciamento de tokens
- router_users: CRUD e gerenciamento de usuários
- router_notifications: Sistema de notificações
- router_quiz: Criação e gerenciamento de quizzes
- router_trials: Criação e gerenciamento de trilhas
- router_infer: Inferência de reconhecimento de imagens
- router_scans: Histórico de buscas por imagem
- router_instruments: Catálogo de instrumentos cirúrgicos

Variáveis de ambiente importantes:
- ENABLE_SQL_CREATE_ALL: Habilita create_all() do SQLAlchemy (default: false)
                         Útil em desenvolvimento, use migrations em produção

Diretórios servidos:
- /static: Arquivos estáticos (avatares, imagens de quizzes, etc)
"""

# -----------------------------
# Inicialização da Aplicação
# -----------------------------
from dotenv import load_dotenv
load_dotenv(dotenv_path="backend/.env")

from fastapi import FastAPI
from .database import engine
from . import models
# Importa os roteadores do diretório `routers`
from .routers import (
    router_auth,
    router_users,
    router_notifications,
    router_quiz,
    router_trials,
    router_infer,
    router_scans,
    router_instruments,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os


# -----------------------------
# Configuração do Banco de Dados
# -----------------------------

# Cria todas as tabelas no banco de dados somente quando explicitamente permitido.
# 
# NOTA IMPORTANTE: Para evitar divergências entre migrations e create_all em produção,
# essa ação é controlada pela variável de ambiente `ENABLE_SQL_CREATE_ALL` (false por padrão).
# 
# Uso recomendado:
# - Desenvolvimento: ENABLE_SQL_CREATE_ALL=true para criação rápida de tabelas
# - Produção: ENABLE_SQL_CREATE_ALL=false e use migrations SQL no diretório backend/migrations/
if os.getenv("ENABLE_SQL_CREATE_ALL", "false").lower() in ("1", "true", "yes"):
    models.Base.metadata.create_all(bind=engine)


# -----------------------------
# Configuração da Aplicação FastAPI
# -----------------------------

# Cria a instância principal da aplicação FastAPI.
# A documentação interativa estará disponível em:
# - Swagger UI: http://localhost:8000/docs
# - ReDoc: http://localhost:8000/redoc
app = FastAPI(
    title="CirurgIA API",
    description="API para sistema de ensino de instrumentos cirúrgicos com quizzes e reconhecimento de imagem",
    version="1.0.0"
)

# Garante que o diretório de arquivos estáticos exista.
# Usado para armazenar avatares de usuários, imagens de quizzes, trilhas e questões.
os.makedirs(os.path.join(os.getcwd(), 'backend', 'static'), exist_ok=True)

# Monta o diretório static para servir arquivos via HTTP.
# Arquivos estarão acessíveis em: http://localhost:8000/static/...
# Exemplos:
# - Avatares: /static/avatars/user_123.jpg
# - Quizzes: /static/quizzes/quiz_456.png
# - Trilhas: /static/trials/trial_789.jpg
app.mount('/static', StaticFiles(directory=os.path.join(os.getcwd(), 'backend', 'static')), name='static')


# -----------------------------
# Configuração de Middleware
# -----------------------------

# Configura CORS (Cross-Origin Resource Sharing) para permitir requisições do frontend.
# 
# ⚠️ SEGURANÇA: Em produção, NUNCA usar allow_origins=["*"]
# Substitua por domínios específicos do seu frontend:
# 
# Exemplo para produção:
#   allow_origins=[
#       "https://cirurgia.seudominio.com",
#       "https://www.cirurgia.seudominio.com"
#   ]
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # TODO: ALTERAR PARA PRODUÇÃO - especificar domínios permitidos
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Inclui os roteadores na aplicação.
# Autenticação e gerenciamento de sessão
app.include_router(router_auth.router)

# CRUD e administração de usuários
app.include_router(router_users.router)

# Sistema de notificações
app.include_router(router_notifications.router)

# Criação e gerenciamento de quizzes
app.include_router(router_quiz.router)

# Criação e gerenciamento de trilhas de avaliação
app.include_router(router_trials.router)

# Inferência de reconhecimento de imagens (IA)
app.include_router(router_infer.router)

# Histórico de buscas por imagem
app.include_router(router_scans.router)

# Catálogo de instrumentos cirúrgicos
app.include_router(router_instruments.router)

@app.get("/")
def read_root():
    """
    Endpoint raiz de verificação de saúde da API.
    
    Retorna uma mensagem simples confirmando que a API está online e respondendo.
    Útil para health checks e testes de conectividade.
    
    Returns:
        dict: Mensagem de boas-vindas
        
    Exemplo de resposta:
        {
            "message": "Bem-vindo à API de Cirurgia!"
        }
    """
    return {"message": "Bem-vindo à API de Cirurgia!"}