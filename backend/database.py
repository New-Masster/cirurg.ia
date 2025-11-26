"""
database.py - Configuração de conexão e sessão do banco de dados.

Este módulo gerencia a conexão com o banco de dados PostgreSQL usando SQLAlchemy,
incluindo:
- Configuração do engine de conexão
- Factory de sessões de banco de dados
- Classe base declarativa para modelos ORM
- Dependência de injeção de sessão para FastAPI

Componentes principais:
- engine: Engine SQLAlchemy configurada com pool de conexões
- SessionLocal: Factory para criar sessões de banco de dados
- Base: Classe base declarativa para todos os modelos
- get_db(): Dependência FastAPI para gerenciamento de sessões

Variáveis de ambiente:
- DB_URL: String de conexão PostgreSQL (formato: postgresql://user:pass@host:port/db)
          Se não definida, usa fallback para desenvolvimento local

Exemplo de DB_URL:
    postgresql://admin:admin@localhost:5434/cirurgia_db
"""

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os
import sys


# -----------------------------
# Configuração do Banco de Dados
# -----------------------------

# Lê a variável de ambiente DB_URL para conexão com PostgreSQL.
# Em desenvolvimento, usa fallback para conexão local na porta 5434.
# Em produção, DB_URL deve ser obrigatoriamente definida.
DATABASE_URL = os.getenv("DB_URL") or "postgresql://admin:admin@localhost:5434/cirurgia_db"

if not DATABASE_URL:
    print("ERRO: variável DB_URL não definida e nenhum fallback disponível.", file=sys.stderr)
    raise RuntimeError("DB_URL não configurada")

# Cria o engine SQLAlchemy com configurações otimizadas:
# - pool_pre_ping=True: Testa conexões antes de usar, reconectando se necessário
#   (útil para lidar com timeouts e conexões perdidas)
engine = create_engine(DATABASE_URL, pool_pre_ping=True)

# Factory para criar sessões de banco de dados.
# - autocommit=False: Transações devem ser explicitamente commitadas
# - autoflush=False: Flush manual para melhor controle de quando dados são enviados ao banco
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Classe base declarativa para todos os modelos ORM.
# Todos os modelos em models.py herdam desta classe.
Base = declarative_base()


# -----------------------------
# Dependências FastAPI
# -----------------------------

def get_db():
    """
    Dependência FastAPI para gerenciamento de sessões de banco de dados.
    
    Esta função é usada como dependência em endpoints para fornecer uma sessão
    de banco de dados que é automaticamente aberta no início da requisição e
    fechada ao final, garantindo limpeza adequada de recursos.
    
    Yields:
        Session: Sessão SQLAlchemy conectada ao banco de dados
        
    Exemplo de uso:
        @app.get("/usuarios")
        async def listar_usuarios(db: Session = Depends(get_db)):
            usuarios = db.query(User).all()
            return usuarios
            
    Notas:
        - A sessão é criada no início da requisição (yield)
        - A sessão é sempre fechada ao final (finally), mesmo em caso de exceção
        - Cada requisição recebe sua própria sessão independente
        - Não é thread-safe: cada thread/requisição deve ter sua própria sessão
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()