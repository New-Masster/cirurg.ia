from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os

# --- Configuração do Banco de Dados ---

DATABASE_URL = os.getenv("DB_URL")

if not DATABASE_URL:
    raise RuntimeError("DB_URL not set. Check backend/.env or environment variables.")

# Use pool_pre_ping to avoid errors with stale connections
engine = create_engine(DATABASE_URL, pool_pre_ping=True)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

# --- Função de Dependência ---

def get_db():
    """
    Função de dependência para gerenciar a sessão do banco de dados.
    Ela cria uma nova sessão para cada requisição e a fecha ao final,
    garantindo o gerenciamento correto dos recursos.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()