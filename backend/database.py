from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os

# --- Configuração do Banco de Dados ---

DATABASE_URL = os.getenv("DB_URL") or os.getenv("DATABASE_URL") or "sqlite:///./dev.db"

# Use connect_args for SQLite to avoid thread errors when using the default SQLite engine
if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
else:
    engine = create_engine(DATABASE_URL)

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