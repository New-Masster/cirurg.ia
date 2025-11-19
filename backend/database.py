from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os
import sys

# --- Configuração do Banco de Dados ---

# Lê a variável de ambiente DB_URL. Se não existir, usamos um fallback
# compatível com o ambiente de desenvolvimento (porta 5434).
DATABASE_URL = os.getenv("DB_URL") or "postgresql://admin:admin@localhost:5434/cirurgia_db"

if not DATABASE_URL:
    print("ERRO: variável DB_URL não definida e nenhum fallback disponível.", file=sys.stderr)
    raise RuntimeError("DB_URL não configurada")

# Usa pool_pre_ping=True para detectar conexões mortas e reconectar automaticamente.
engine = create_engine(DATABASE_URL, pool_pre_ping=True)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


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