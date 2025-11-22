# --- Inicialização da Aplicação ---
from dotenv import load_dotenv
load_dotenv(dotenv_path="backend/.env")

from fastapi import FastAPI
from .database import engine
from . import models
# Importa os roteadores do novo diretório `routers`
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


# Cria todas as tabelas no banco de dados somente quando explicitamente permitido
# Para evitar divergências entre migrations e create_all em produção, controlamos
# essa ação por variável de ambiente `ENABLE_SQL_CREATE_ALL` (false por padrão).
if os.getenv("ENABLE_SQL_CREATE_ALL", "false").lower() in ("1", "true", "yes"):
    # útil em ambientes de desenvolvimento rápidos; em produção use migrations.
    models.Base.metadata.create_all(bind=engine)

# Cria a instância principal da aplicação FastAPI.
app = FastAPI()

# Garante que o diretório de arquivos estáticos exista (onde salvamos avatares)
os.makedirs(os.path.join(os.getcwd(), 'backend', 'static'), exist_ok=True)

# Monta o diretório static para servir arquivos (ex: /static/avatars/...)
app.mount('/static', StaticFiles(directory=os.path.join(os.getcwd(), 'backend', 'static')), name='static')

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Ou especifique o domínio do frontend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Inclui os roteadores na aplicação.
app.include_router(router_auth.router)
app.include_router(router_users.router)
app.include_router(router_notifications.router)
app.include_router(router_quiz.router)
app.include_router(router_trials.router)
app.include_router(router_infer.router)
app.include_router(router_scans.router)
app.include_router(router_instruments.router)

@app.get("/")
def read_root():
    """Endpoint de teste para verificar se a API está online."""
    return {"message": "Bem-vindo à API de Cirurgia!"}