from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os

# --- Configuração do Banco de Dados ---

# Carrega a URL de conexão do banco de dados a partir das variáveis de ambiente.
# Isso garante que a URL de conexão não fique exposta no código-fonte,
# o que é uma prática essencial de segurança.
DATABASE_URL = os.getenv("DB_URL")

# Cria o "motor" do banco de dados (engine).
# A engine é o ponto de partida para todas as interações do SQLAlchemy com o banco de dados.
engine = create_engine(DATABASE_URL)

# Cria uma "sessão local" do banco de dados.
# A sessão é a interface principal que você usará para interagir com o banco de dados,
# como adicionar, consultar ou deletar dados.
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Cria a "base declarativa".
# Essa classe base será herdada por todos os seus modelos de dados
# (por exemplo, a classe 'User' em models.py) para que o SQLAlchemy saiba
# como mapeá-los para as tabelas do banco de dados.
Base = declarative_base()