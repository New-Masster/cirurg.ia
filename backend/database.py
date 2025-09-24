from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os

# --- Configuração do Banco de Dados ---

DATABASE_URL = os.getenv("DB_URL")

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