# --- Inicialização da Aplicação ---
from dotenv import load_dotenv
load_dotenv(dotenv_path="backend/.env")

from fastapi import FastAPI
from .database import engine
from . import models
# Importa os roteadores do novo diretório `routers`
from .routers import router_auth, router_users

# Cria todas as tabelas no banco de dados.
models.Base.metadata.create_all(bind=engine)

# Cria a instância principal da aplicação FastAPI.
app = FastAPI()

# Inclui os roteadores na aplicação.
app.include_router(router_auth.router)
app.include_router(router_users.router)

@app.get("/")
def read_root():
    """Endpoint de teste para verificar se a API está online."""
    return {"message": "Bem-vindo à API de Cirurgia!"}